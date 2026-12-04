// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Flat
// colours, rounded tiles with a flip animation, canvas text for the HUD, the clue and the panels.
// The layout helpers are exported too, so the loop can turn a canvas tap into a tile or a button.

import { FIELD, FONT, PALETTE, ROUND_SECONDS, TILE } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_ROUND = 'round';
export const SCREEN_OVER = 'over';

const TILE_Y = 300;
const BUTTONS_Y = 486;
const BUTTON_HEIGHT = 56;
const BUTTON_WIDTH = 180;

/** Where the tile row starts, for a word of `count` letters. */
export function tileRowX(count) {
  return (FIELD.width - (count * TILE.size + (count - 1) * TILE.gap)) / 2;
}

export function tileRect(index, count) {
  return {
    x: tileRowX(count) + index * (TILE.size + TILE.gap),
    y: TILE_Y - TILE.size / 2,
    width: TILE.size,
    height: TILE.size,
  };
}

export const BUTTON_CHECK = { x: FIELD.width / 2 - BUTTON_WIDTH - 14, y: BUTTONS_Y, width: BUTTON_WIDTH, height: BUTTON_HEIGHT };
export const BUTTON_HINT = { x: FIELD.width / 2 + 14, y: BUTTONS_Y, width: BUTTON_WIDTH, height: BUTTON_HEIGHT };

export function pointInRect(point, rect) {
  return point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
}

/** A word of praise for the final score, so the game-over screen says something personal. */
export function rankTitle(score) {
  if (score >= 1600) return 'Word Wizard!';
  if (score >= 1200) return 'Letter Legend!';
  if (score >= 800) return 'Word Weaver!';
  if (score >= 400) return 'Tile Turner!';
  return 'Apprentice Flipper';
}

function roundRect(context, x, y, width, height, radius) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.arcTo(x + width, y, x + width, y + height, radius);
  context.arcTo(x + width, y + height, x, y + height, radius);
  context.arcTo(x, y + height, x, y, radius);
  context.arcTo(x, y, x + width, y, radius);
  context.closePath();
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, weight) {
    const key = `${weight ?? ''}${size}`;
    if (!fonts.has(key)) fonts.set(key, `${weight ?? ''} ${size}px ${FONT}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align ?? 'left';
    context.fillText(value, x, y);
  }

  // Faint giant letters drifting over the backdrop, placed by a fixed hash so the title screen
  // looks the same every time it is drawn.
  function drawBackdrop() {
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    const letters = 'FLIPWORD';
    for (let index = 0; index < 14; index += 1) {
      const hash = ((index + 1) * 2654435761) % 1000 / 1000;
      const hash2 = ((index + 7) * 40503) % 1000 / 1000;
      const x = 40 + hash * (FIELD.width - 120);
      const y = 60 + hash2 * (FIELD.height - 120);
      context.globalAlpha = 0.05;
      text(letters[index % letters.length], x, y, 64 + hash * 60, PALETTE.accent, 'center', 'bold');
    }
    context.globalAlpha = 1;
  }

  function drawTimer(state) {
    const fraction = Math.max(0, state.timeLeft / ROUND_SECONDS);
    const barWidth = 560;
    const x = (FIELD.width - barWidth) / 2;
    const y = 58;
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, barWidth, 12, 6);
    context.fill();
    context.fillStyle = fraction < 0.25 ? PALETTE.timerLow : PALETTE.timer;
    if (fraction > 0) {
      roundRect(context, x, y, Math.max(12, barWidth * fraction), 12, 6);
      context.fill();
    }
    text(`${Math.ceil(state.timeLeft - 1e-9)}s`, x + barWidth + 14, y + 11, 18, fraction < 0.25 ? PALETTE.timerLow : PALETTE.muted, 'left');
  }

  function drawHud(state, best) {
    context.textBaseline = 'top';
    text(`Round ${state.round + 1} / ${state.totalRounds}`, 24, 20, 24, PALETTE.text, 'left', 'bold');
    text(`Score ${state.score}`, FIELD.width / 2, 20, 24, PALETTE.gold, 'center', 'bold');
    text(`Best ${best}`, FIELD.width - 24, 20, 24, PALETTE.muted, 'right');
    text(`${state.streak > 1 ? `Streak ×${state.streak}  •  ` : ''}Checks ${'●'.repeat(state.checksLeft)}${'○'.repeat(3 - state.checksLeft)}`, 24, 54, 20, PALETTE.muted, 'left');
    drawTimer(state);
  }

  function drawClue(state) {
    const panelX = 140;
    const panelY = 88;
    const panelWidth = FIELD.width - 2 * panelX;
    context.fillStyle = PALETTE.panel;
    roundRect(context, panelX, panelY, panelWidth, 84, 14);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text('CLUE', FIELD.width / 2, panelY + 30, 16, PALETTE.accent, 'center', 'bold');
    text(state.clue, FIELD.width / 2, panelY + 62, 26, PALETTE.text, 'center');
  }

  function drawTiles(state) {
    const count = state.tileCount;
    context.textBaseline = 'middle';
    for (let index = 0; index < count; index += 1) {
      const tile = state.tiles[index];
      const rect = tileRect(index, count);
      const centreX = rect.x + rect.width / 2;
      const centreY = rect.y + rect.height / 2;
      // The flip animation: the tile squashes edge-on halfway through, and the letter changes
      // at that moment, so it reads as one tile turning over.
      let scaleX = 1;
      let letter = tile.faces[tile.shown];
      if (tile.flip > 0) {
        const progress = 1 - tile.flip / TILE.flipSeconds;
        scaleX = Math.max(0.02, Math.abs(Math.cos(progress * Math.PI)));
        if (progress < 0.5) letter = tile.faces[1 - tile.shown];
      }
      context.save();
      context.translate(centreX, centreY);
      context.scale(scaleX, 1);
      context.fillStyle = tile.hinted ? PALETTE.tileHinted : tile.shown === 1 ? PALETTE.tileFlipped : PALETTE.tile;
      roundRect(context, -rect.width / 2, -rect.height / 2, rect.width, rect.height, 12);
      context.fill();
      context.strokeStyle = PALETTE.tileEdge;
      context.lineWidth = 2;
      context.stroke();
      text(letter, 0, 4, 44, PALETTE.tileText, 'center', 'bold');
      context.restore();
      if (index === state.selected) {
        context.strokeStyle = PALETTE.gold;
        context.lineWidth = 3;
        roundRect(context, rect.x - 3, rect.y - 3, rect.width + 6, rect.height + 6, 14);
        context.stroke();
      }
      text(String(index + 1), centreX, rect.y + rect.height + 18, 14, PALETTE.muted, 'center');
    }
    context.textBaseline = 'alphabetic';
  }

  function drawFeedback(state) {
    if (state.lastCheck >= 0 && !state.roundDone) {
      const correct = state.lastCheck;
      const total = state.tileCount;
      const label = `${correct} / ${total} letters right`;
      const width = 300;
      const x = (FIELD.width - width) / 2;
      const y = 404;
      context.fillStyle = correct === total ? PALETTE.correct : PALETTE.panel;
      roundRect(context, x, y, width, 40, 20);
      context.fill();
      text(label, FIELD.width / 2, y + 28, 22, correct === total ? PALETTE.tileText : PALETTE.gold, 'center', 'bold');
    }
  }

  function drawButtons(state) {
    const checkDisabled = state.roundDone || state.checksLeft <= 0;
    context.fillStyle = checkDisabled ? PALETTE.panel : PALETTE.correct;
    roundRect(context, BUTTON_CHECK.x, BUTTON_CHECK.y, BUTTON_CHECK.width, BUTTON_CHECK.height, 12);
    context.fill();
    text('CHECK  ⏎', BUTTON_CHECK.x + BUTTON_CHECK.width / 2, BUTTON_CHECK.y + 37, 22, checkDisabled ? PALETTE.muted : '#12351f', 'center', 'bold');
    context.fillStyle = PALETTE.panel;
    roundRect(context, BUTTON_HINT.x, BUTTON_HINT.y, BUTTON_HINT.width, BUTTON_HINT.height, 12);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    text(`HINT  (H)  −${15}`, BUTTON_HINT.x + BUTTON_HINT.width / 2, BUTTON_HINT.y + 37, 20, PALETTE.text, 'center', 'bold');
    text(`Flips used: ${state.flips}`, FIELD.width / 2, BUTTONS_Y + BUTTON_HEIGHT + 28, 16, PALETTE.muted, 'center');
  }

  function drawPanel(title, lines, prompt, accent) {
    const lineHeight = 32;
    const height = 120 + lines.length * lineHeight + 64;
    const width = 720;
    const x = (FIELD.width - width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = 'rgba(10, 8, 18, 0.72)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
    context.fillStyle = PALETTE.panel;
    roundRect(context, x, y, width, height, 16);
    context.fill();
    context.strokeStyle = PALETTE.panelEdge;
    context.lineWidth = 2;
    context.stroke();
    context.textBaseline = 'alphabetic';
    text(title, FIELD.width / 2, y + 72, 46, accent ?? PALETTE.text, 'center', 'bold');
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 122 + index * lineHeight, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 30, 22, PALETTE.gold, 'center');
  }

  const TITLE_LINES = [
    'The two-faced letter game',
    '',
    'Every tile has TWO faces. One spells the word — the other is a decoy.',
    'Flip tiles to spell the word the clue describes.',
    'Press CHECK: the game only tells you HOW MANY letters are right.',
    '3 checks and 45 seconds per round. 8 rounds. Fewer flips = more points.',
    '',
    'Click a tile, or ← → to pick one and Space to flip it. Enter checks. H hints.',
  ];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    drawBackdrop();
    if (screen === SCREEN_TITLE) {
      drawPanel('FLIPWORD', TITLE_LINES, `Best ${best}  •  Press Space or click to start`, PALETTE.gold);
      return;
    }
    drawHud(state, best);
    drawClue(state);
    drawTiles(state);
    drawFeedback(state);
    drawButtons(state);
    context.textBaseline = 'alphabetic';
    text('Click a tile to flip it  •  ← → pick a tile, Space flips  •  Enter checks  •  H hints  •  P pauses  •  M mutes', FIELD.width / 2, FIELD.height - 18, 16, PALETTE.muted, 'center');
    if (screen === SCREEN_PAUSED) {
      drawPanel('Paused', ['The tiles will wait for you.'], 'Press P to resume');
    } else if (screen === SCREEN_ROUND) {
      const lines = state.roundWon
        ? [`The word was ${state.answer}.`, `Round points: +${state.roundScore}`, `Solved ${state.solved} of ${state.round + 1} so far.`]
        : [`The word was ${state.answer}.`, 'No points this round — the next word is waiting.'];
      drawPanel(state.roundWon ? 'Solved!' : 'Round over', lines, state.round >= state.totalRounds - 1 ? 'Press Space for your final score' : 'Press Space for the next round', state.roundWon ? PALETTE.correct : PALETTE.wrong);
    } else if (screen === SCREEN_OVER) {
      const lines = [
        `${rankTitle(state.score)}`,
        `Words solved: ${state.solved} of ${state.totalRounds}   •   Best streak: ${state.bestStreak}`,
        `Hints used: ${state.hintsUsed}   •   Total flips: ${state.totalFlips} (fewer is sharper)`,
        `Best score: ${best}`,
      ];
      drawPanel(`Game over — ${state.score} points`, lines, 'Press Space or click to play again', PALETTE.gold);
    } else {
      // The live message line (feedback, hints, warnings) sits above the buttons.
      text(state.message, FIELD.width / 2, 452, 20, PALETTE.text, 'center');
    }
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw };
}
