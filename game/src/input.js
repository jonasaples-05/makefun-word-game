// Keyboard and pointer input. Held keys are not needed here: every press is a one-shot action
// queued as bit flags and taken once by the loop, so a press between two frames is never lost
// and never counted twice. Pointer taps on the canvas are reported with their position, so the
// loop can tell a tile tap from a button tap.

export const ACTION_CONFIRM = 1;
export const ACTION_CHECK = 2;
export const ACTION_HINT = 4;
export const ACTION_PAUSE = 8;
export const ACTION_MUTE = 16;
export const ACTION_LEFT = 32;
export const ACTION_RIGHT = 64;
export const ACTION_FLIP = 128;

const CONFIRM = new Set(['Space', 'Enter']);
const CHECK = new Set(['Enter']);
const HINT = new Set(['KeyH']);
const PAUSE = new Set(['KeyP', 'Escape']);
const MUTE = new Set(['KeyM']);
const LEFT = new Set(['ArrowLeft', 'KeyA']);
const RIGHT = new Set(['ArrowRight', 'KeyD']);
const FLIP = new Set(['ArrowUp', 'KeyW']);

export function createInput(target) {
  let actions = 0;
  const taps = [];

  window.addEventListener('keydown', (event) => {
    if (LEFT.has(event.code)) actions |= ACTION_LEFT;
    else if (RIGHT.has(event.code)) actions |= ACTION_RIGHT;
    else if (FLIP.has(event.code)) actions |= ACTION_FLIP;
    else if (HINT.has(event.code)) actions |= ACTION_HINT;
    else if (PAUSE.has(event.code)) actions |= ACTION_PAUSE;
    else if (MUTE.has(event.code)) actions |= ACTION_MUTE;
    else if (CHECK.has(event.code)) actions |= ACTION_CHECK;
    else if (CONFIRM.has(event.code)) actions |= ACTION_CONFIRM;
    else return;
    event.preventDefault();
  });
  // Space both confirms (title, round end, game over) and flips the selected tile in play:
  // the loop decides which, by the screen it is on.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    taps.push({
      x: ((event.clientX - rect.left) / rect.width) * 1280,
      y: ((event.clientY - rect.top) / rect.height) * 720,
    });
  });

  return {
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The canvas taps since the last call, in 1280x720 field coordinates. */
    takeTaps() {
      return taps.splice(0, taps.length);
    },
  };
}
