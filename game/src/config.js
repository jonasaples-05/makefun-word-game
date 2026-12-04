// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** How many rounds make one game, and how long each round lasts. */
export const ROUNDS = 8;
export const ROUND_SECONDS = 45;

/** Checks allowed per round: each check reveals only how many letters are right. */
export const CHECKS_PER_ROUND = 3;

/** A hint reveals one tile's true face and costs this many points. */
export const HINT_COST = 15;

/** Scoring: base points for solving a round, per letter, per unused check, per flip used. */
export const SCORE = {
  solveBase: 100,
  perLetter: 10,
  perCheckLeft: 20,
  perFlip: -5,
  streakBonus: 10,
  timeBonusMax: 30,
};

/** Tile look: size, gap and the flip animation's length in seconds. */
export const TILE = { size: 76, gap: 14, flipSeconds: 0.18 };

export const PALETTE = {
  backdrop: '#14101f',
  sky: '#1d1830',
  panel: '#262040',
  panelEdge: '#4a3f78',
  tile: '#f5efe0',
  tileEdge: '#c9bfa5',
  tileText: '#241d33',
  tileFlipped: '#ffe9a8',
  tileHinted: '#bfe8ff',
  correct: '#58d68d',
  wrong: '#e5534b',
  gold: '#f2c94c',
  text: '#f2eefc',
  muted: '#a89fc7',
  accent: '#8f7bff',
  timer: '#58d68d',
  timerLow: '#e5534b',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'flipword.best';
