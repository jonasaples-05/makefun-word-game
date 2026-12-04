// The game's rules and state, with no drawing and no browser in it: the rounds, the two-faced
// tiles, the flips, the checks, the hints, the timer and the score. step() advances one fixed
// step and returns what happened as bit flags, so the caller can react without the world knowing
// about screens or sound. Nothing here allocates after createWorld returns.
//
// The twist: every tile has two faces. One face is the answer's letter at that spot; the other
// is a decoy, hidden until the tile is flipped. A check never names a wrong tile: it only says
// how many letters are right, so the player must deduce which tiles to flip from the clue and
// the count. Flipping is free, but each flip trims the round's points, so a sharp player flips
// little and checks rarely.

import { CHECKS_PER_ROUND, HINT_COST, ROUNDS, ROUND_SECONDS, SCORE, STEP, TILE } from './config.js';
import { WORDS_BY_LENGTH } from './words.js';

export const EVENT_SOLVED = 1;
export const EVENT_FAILED = 2;
export const EVENT_CHECKED = 4;
export const EVENT_HINTED = 8;
export const EVENT_FLIPPED = 16;
export const EVENT_TIMEOUT = 32;
export const EVENT_GAME_OVER = 64;

/** The lengths of the game's rounds, shortest first: the game ramps up. */
const ROUND_LENGTHS = [4, 4, 5, 5, 6, 6, 7, 8];

const VOWELS = 'AEIOU';
const CONSONANTS = 'BCDFGHJKLMNPQRSTVWXYZ';

/** A decoy letter of the same kind (vowel for vowel, consonant for consonant), never the answer. */
function decoyLetter(answer, random) {
  const pool = VOWELS.includes(answer) ? VOWELS : CONSONANTS;
  let letter = answer;
  while (letter === answer) letter = pool[Math.floor(random() * pool.length)];
  return letter;
}

/** Pick a word of `length` the game has not used yet; fall back to any unused word. */
function pickWord(length, used, random) {
  const bucket = WORDS_BY_LENGTH.get(length) ?? [];
  const fresh = bucket.filter((entry) => !used.has(entry.word));
  const pool = fresh.length > 0 ? fresh : bucket;
  if (pool.length === 0) return { clue: 'A word to guess', word: 'WORD' };
  return pool[Math.floor(random() * pool.length)];
}

export function createWorld(random) {
  const tiles = [];
  for (let index = 0; index < 8; index += 1) {
    tiles.push({ faces: ['A', 'A'], shown: 0, flip: 0, hinted: false });
  }
  const state = {
    round: 0,
    totalRounds: ROUNDS,
    clue: '',
    answer: '',
    tiles,
    tileCount: 0,
    selected: 0,
    flips: 0,
    checksLeft: CHECKS_PER_ROUND,
    lastCheck: -1,
    message: '',
    timeLeft: ROUND_SECONDS,
    score: 0,
    roundScore: 0,
    solved: 0,
    streak: 0,
    bestStreak: 0,
    totalFlips: 0,
    hintsUsed: 0,
    over: false,
    roundDone: false,
    roundWon: false,
  };
  const usedWords = new Set();

  function buildRound(roundIndex) {
    const length = ROUND_LENGTHS[roundIndex] ?? 8;
    const entry = pickWord(length, usedWords, random);
    usedWords.add(entry.word);
    state.answer = entry.word;
    state.clue = entry.clue;
    state.tileCount = entry.word.length;
    state.selected = 0;
    state.flips = 0;
    state.checksLeft = CHECKS_PER_ROUND;
    state.lastCheck = -1;
    state.timeLeft = ROUND_SECONDS;
    state.roundScore = 0;
    state.roundDone = false;
    state.roundWon = false;
    state.message = 'Flip tiles to spell the word, then press Enter to check.';
    // Each tile starts on a random face, with at least one tile wrong and one tile right,
    // so the first check's count always means something.
    let wrong = 0;
    for (let index = 0; index < state.tileCount; index += 1) {
      const answer = entry.word[index];
      const tile = state.tiles[index];
      tile.faces[0] = answer;
      tile.faces[1] = decoyLetter(answer, random);
      tile.shown = random() < 0.5 ? 0 : 1;
      tile.flip = 0;
      tile.hinted = false;
      if (tile.shown === 1) wrong += 1;
    }
    if (wrong === 0) state.tiles[0].shown = 1;
    else if (wrong === state.tileCount) state.tiles[0].shown = 0;
  }

  function reset() {
    usedWords.clear();
    state.round = 0;
    state.score = 0;
    state.solved = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.totalFlips = 0;
    state.hintsUsed = 0;
    state.over = false;
    buildRound(0);
  }

  /** The word the tiles spell right now. */
  function currentWord() {
    let word = '';
    for (let index = 0; index < state.tileCount; index += 1) {
      word += state.tiles[index].faces[state.tiles[index].shown];
    }
    return word;
  }

  /** How many tiles show the answer's letter at their spot. */
  function correctCount() {
    let count = 0;
    for (let index = 0; index < state.tileCount; index += 1) {
      if (state.tiles[index].faces[state.tiles[index].shown] === state.answer[index]) count += 1;
    }
    return count;
  }

  function finishRound(won, timedOut) {
    state.roundDone = true;
    state.roundWon = won;
    if (won) {
      const timeBonus = Math.round((state.timeLeft / ROUND_SECONDS) * SCORE.timeBonusMax);
      state.roundScore =
        SCORE.solveBase +
        SCORE.perLetter * state.tileCount +
        SCORE.perCheckLeft * state.checksLeft +
        timeBonus +
        SCORE.perFlip * state.flips +
        SCORE.streakBonus * state.streak;
      if (state.roundScore < 10) state.roundScore = 10;
      state.score += state.roundScore;
      state.solved += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      state.message = `Solved! +${state.roundScore} points.`;
    } else {
      state.streak = 0;
      state.roundScore = 0;
      state.message = timedOut
        ? `Time ran out — the word was ${state.answer}.`
        : `Out of checks — the word was ${state.answer}.`;
    }
    return won ? EVENT_SOLVED : EVENT_FAILED;
  }

  /** Flip the tile at `index` (0-based). Returns EVENT_FLIPPED, or 0 when it cannot flip. */
  function flipTile(index) {
    if (state.roundDone || state.over) return 0;
    if (index < 0 || index >= state.tileCount) return 0;
    const tile = state.tiles[index];
    if (tile.flip > 0) return 0;
    tile.shown = 1 - tile.shown;
    tile.flip = TILE.flipSeconds;
    state.flips += 1;
    state.totalFlips += 1;
    state.selected = index;
    return EVENT_FLIPPED;
  }

  function selectTile(index) {
    if (index < 0 || index >= state.tileCount) return;
    state.selected = index;
  }

  /** Check the word the tiles spell. Costs one check; a solve ends the round. */
  function check() {
    if (state.roundDone || state.over) return 0;
    if (state.checksLeft <= 0) return 0;
    state.checksLeft -= 1;
    const correct = correctCount();
    state.lastCheck = correct;
    if (correct === state.tileCount) return finishRound(true, false) | EVENT_CHECKED;
    if (state.checksLeft === 0) return finishRound(false, false) | EVENT_CHECKED;
    state.message =
      correct === 0
        ? 'None right yet — flip more tiles!'
        : `${correct} of ${state.tileCount} letters right. Which ones?`;
    return EVENT_CHECKED;
  }

  /** Reveal one wrong tile's true face. Costs points at the end of the round. */
  function hint() {
    if (state.roundDone || state.over) return 0;
    for (let index = 0; index < state.tileCount; index += 1) {
      const tile = state.tiles[index];
      if (!tile.hinted && tile.faces[tile.shown] !== state.answer[index]) {
        tile.shown = 0;
        tile.hinted = true;
        state.hintsUsed += 1;
        state.score -= HINT_COST;
        if (state.score < 0) state.score = 0;
        state.message = `Hint: tile ${index + 1} is ${state.answer[index]}. (−${HINT_COST} points)`;
        return EVENT_HINTED;
      }
    }
    state.message = 'No wrong tile left to hint — you already have it!';
    return EVENT_HINTED;
  }

  /** Move to the next round, or end the game after the last one. Returns EVENT_GAME_OVER at the end. */
  function nextRound() {
    if (!state.roundDone) return 0;
    if (state.round >= state.totalRounds - 1) {
      state.over = true;
      return EVENT_GAME_OVER;
    }
    state.round += 1;
    buildRound(state.round);
    return 0;
  }

  /**
   * One fixed step. The round timer runs down and the flip animations advance; a timeout
   * ends the round unsolved. Returns what happened as bit flags.
   */
  function step(dt) {
    if (state.roundDone || state.over) return 0;
    state.timeLeft -= dt;
    for (let index = 0; index < state.tileCount; index += 1) {
      const tile = state.tiles[index];
      if (tile.flip > 0) tile.flip = Math.max(0, tile.flip - dt);
    }
    if (state.timeLeft <= 0) {
      state.timeLeft = 0;
      return finishRound(false, true) | EVENT_TIMEOUT;
    }
    return 0;
  }

  reset();
  return { state, reset, step, flipTile, selectTile, check, hint, nextRound, currentWord, correctCount };
}
