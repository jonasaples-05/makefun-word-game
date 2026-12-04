// Boot and the one loop: input is read every frame, the world advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The game
// moves between five screens: title, play, paused, round end and game over.
//
// ?seed=N fixes the word draw and the tile faces. ?shot=start|play|feedback|round|end (with
// &seed=N) stages that scene instead of running the loop, paints it twice and sets
// window.__shotReady for a screenshot.
import { BEST_KEY, STEP } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CHECKED, EVENT_FAILED, EVENT_FLIPPED, EVENT_GAME_OVER, EVENT_HINTED, EVENT_SOLVED, EVENT_TIMEOUT } from './world.js';
import { ACTION_CHECK, ACTION_CONFIRM, ACTION_FLIP, ACTION_HINT, ACTION_LEFT, ACTION_MUTE, ACTION_PAUSE, ACTION_RIGHT, createInput } from './input.js';
import { BUTTON_CHECK, BUTTON_HINT, createRenderer, pointInRect, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_ROUND, SCREEN_TITLE, tileRect } from './render.js';
import { createSound } from './sound.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const world = createWorld(createRandom(seed));
const renderer = createRenderer(canvas);
const sound = createSound();

/** The screen the game is on, shared by the shot stager and the live loop. */
let currentScreen = SCREEN_TITLE;

/** A small read-only handle for automated testing: the screen, the round and the score. */
window.__flipword = {
  get screen() {
    return currentScreen;
  },
  get state() {
    return world.state;
  },
  get seed() {
    return seed;
  },
};

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best score then lasts this visit only.
  }
}

function runShot(name) {
  const scene = stageShot(name, world);
  currentScreen = scene.screen;
  let painted = 0;
  function paint() {
    renderer.draw(world.state, currentScreen, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  currentScreen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes and the checks.
  function announce(message) {
    status.textContent = message;
  }

  function startGame() {
    world.reset();
    accumulator = 0;
    currentScreen = SCREEN_PLAY;
    announce(`Round 1 of ${world.state.totalRounds}. Clue: ${world.state.clue}`);
  }

  function endGame() {
    currentScreen = SCREEN_OVER;
    if (world.state.score > best) {
      best = world.state.score;
      saveBest(best);
    }
    announce(`Game over. Score ${world.state.score}. Best ${best}.`);
  }

  function react(events) {
    if (events & EVENT_SOLVED) {
      sound.solve();
      currentScreen = SCREEN_ROUND;
      announce(`Solved! The word was ${world.state.answer}. ${world.state.roundScore} points.`);
    } else if (events & (EVENT_FAILED | EVENT_TIMEOUT)) {
      sound.fail();
      currentScreen = SCREEN_ROUND;
      announce(`Round over. The word was ${world.state.answer}.`);
    } else if (events & EVENT_CHECKED) {
      if (world.state.lastCheck === 0) sound.checkNone();
      else sound.checkSome();
      announce(world.state.message);
    } else if (events & EVENT_HINTED) {
      sound.hint();
      announce(world.state.message);
    } else if (events & EVENT_FLIPPED) {
      sound.flip();
    }
  }

  function handleActions() {
    const actions = input.takeActions();
    if (actions & ACTION_MUTE) {
      const muted = sound.toggleMute();
      announce(muted ? 'Sound off.' : 'Sound on.');
    }
    if (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_OVER) {
      if (actions & (ACTION_CONFIRM | ACTION_CHECK)) startGame();
      return;
    }
    if (currentScreen === SCREEN_ROUND) {
      if (actions & (ACTION_CONFIRM | ACTION_CHECK)) {
        if (world.nextRound() & EVENT_GAME_OVER) endGame();
        else {
          currentScreen = SCREEN_PLAY;
          announce(`Round ${world.state.round + 1}. Clue: ${world.state.clue}`);
        }
      }
      return;
    }
    if (actions & ACTION_PAUSE && currentScreen === SCREEN_PLAY) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
      return;
    }
    if (actions & ACTION_PAUSE && currentScreen === SCREEN_PAUSED) {
      currentScreen = SCREEN_PLAY;
      announce('Playing.');
      return;
    }
    if (currentScreen !== SCREEN_PLAY) return;
    if (actions & ACTION_LEFT) world.selectTile(world.state.selected - 1);
    if (actions & ACTION_RIGHT) world.selectTile(world.state.selected + 1);
    if (actions & (ACTION_FLIP | ACTION_CONFIRM)) react(world.flipTile(world.state.selected));
    if (actions & ACTION_CHECK) react(world.check());
    if (actions & ACTION_HINT) react(world.hint());
  }

  function handleTaps() {
    for (const tap of input.takeTaps()) {
      if (currentScreen === SCREEN_TITLE || currentScreen === SCREEN_OVER) {
        startGame();
        continue;
      }
      if (currentScreen === SCREEN_ROUND) {
        if (world.nextRound() & EVENT_GAME_OVER) endGame();
        else {
          currentScreen = SCREEN_PLAY;
          announce(`Round ${world.state.round + 1}. Clue: ${world.state.clue}`);
        }
        continue;
      }
      if (currentScreen !== SCREEN_PLAY) continue;
      const state = world.state;
      let hit = false;
      for (let index = 0; index < state.tileCount; index += 1) {
        if (pointInRect(tap, tileRect(index, state.tileCount))) {
          react(world.flipTile(index));
          hit = true;
          break;
        }
      }
      if (hit) continue;
      if (pointInRect(tap, BUTTON_CHECK)) react(world.check());
      else if (pointInRect(tap, BUTTON_HINT)) react(world.hint());
    }
  }

  function step() {
    if (currentScreen !== SCREEN_PLAY) return;
    const events = world.step(STEP);
    if (events & EVENT_GAME_OVER) endGame();
    else react(events);
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    handleTaps();
    if (currentScreen === SCREEN_PLAY) {
      while (accumulator >= STEP && currentScreen === SCREEN_PLAY) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    renderer.draw(world.state, currentScreen, best);
  }

  // Leaving the tab pauses a running game rather than letting the timer run down unseen.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && currentScreen === SCREEN_PLAY) {
      currentScreen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Flipword. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
