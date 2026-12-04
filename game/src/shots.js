// The screenshot scenes behind ?shot=start|play|feedback|end. Each one plays the real rules
// forward from a fresh world, steered by a simple autopilot that flips tiles toward the answer
// and checks when it believes the word is right, so every frame is what a short game really
// looks like and the same seed always gives the same frame.
import { STEP } from './config.js';
import { EVENT_GAME_OVER, EVENT_SOLVED } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE } from './render.js';

/** Flip the tiles, one step at a time, until the word the tiles spell is the answer. */
function solveRound(world, maxSeconds) {
  const limit = Math.floor(maxSeconds / STEP);
  for (let index = 0; index < limit; index += 1) {
    const state = world.state;
    if (state.roundDone || state.over) break;
    // Flip one wrong tile per step (the animation needs a step to finish first).
    let flipped = false;
    for (let tile = 0; tile < state.tileCount; tile += 1) {
      if (state.tiles[tile].flip > 0) continue;
      if (state.tiles[tile].faces[state.tiles[tile].shown] !== state.answer[tile]) {
        world.flipTile(tile);
        flipped = true;
        break;
      }
    }
    if (!flipped && world.currentWord() === state.answer) world.check();
    world.step(STEP);
  }
}

function playSeconds(world, seconds) {
  const limit = Math.floor(seconds / STEP);
  for (let index = 0; index < limit; index += 1) {
    if (world.state.roundDone || world.state.over) break;
    world.step(STEP);
  }
}

/**
 * Set `world` to the named scene (start, play, feedback or end; any other name is start) and
 * return the screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  world.reset();
  if (name === 'play') {
    // Mid-round: flip two tiles and let the clock run, so the tiles, the timer and the clue
    // are all visible in action — and make sure the word stays unsolved, so the puzzle
    // itself is what the screenshot shows.
    for (let index = 0; index < 2; index += 1) {
      world.flipTile(index);
      playSeconds(world, 0.5);
    }
    if (world.currentWord() === world.state.answer) {
      world.flipTile(world.state.tileCount - 1);
      playSeconds(world, 0.5);
    }
    playSeconds(world, 6);
    return { screen: SCREEN_PLAY, best: 0 };
  }
  if (name === 'feedback') {
    // After a check: flip every tile but one to the answer, make sure the last tile is
    // wrong (so the check does not solve the round), check, and keep the count on screen —
    // the game's signature feedback, readable at a glance.
    const state = world.state;
    for (let tile = 0; tile < state.tileCount - 1; tile += 1) {
      if (state.tiles[tile].faces[state.tiles[tile].shown] !== state.answer[tile]) world.flipTile(tile);
      playSeconds(world, 0.25);
    }
    playSeconds(world, 0.5);
    const last = state.tileCount - 1;
    if (state.tiles[last].faces[state.tiles[last].shown] === state.answer[last]) {
      world.flipTile(last);
      playSeconds(world, 0.5);
    }
    world.check();
    playSeconds(world, 0.5);
    return { screen: SCREEN_PLAY, best: 120 };
  }
  if (name === 'end') {
    // Play the whole game through: solve every round, then step to the game-over screen.
    for (let round = 0; round < world.state.totalRounds; round += 1) {
      solveRound(world, 40);
      if (world.state.roundDone) {
        if (world.nextRound() & EVENT_GAME_OVER) break;
      }
    }
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  if (name === 'round') {
    solveRound(world, 40);
    return { screen: SCREEN_ROUND, best: world.state.score };
  }
  playSeconds(world, 3);
  return { screen: SCREEN_TITLE, best: 0 };
}
