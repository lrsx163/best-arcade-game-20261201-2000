// PRISM DRIFT tuning constants: arena size, palette, and every gameplay knob
// in one place so waves, entities and rendering all read the same numbers.

export const VIEW_W = 960;
export const VIEW_H = 640;
export const ARENA = { x: 24, y: 64, w: VIEW_W - 48, h: VIEW_H - 88 };

export const PLAYER = {
  radius: 11,
  speed: 265,
  fireInterval: 0.115,
  bulletSpeed: 640,
  bulletLife: 0.9,
  dashTime: 0.16,
  dashSpeed: 880,
  dashCooldown: 1.1,
  invulnAfterHit: 2.2,
  startLives: 3,
  startBombs: 1,
  maxBombs: 3,
  extraLifeEvery: 50000,
};

export const SCORING = {
  grazePoints: 25,
  grazeRadius: 30,
  coreLife: 6.5,
  coreMagnetRadius: 120,
  chainWindow: 2.6,
  multiplierMax: 8,
  multiplierDecayAfter: 4.5,
  waveClearBonus: 500,
};

export const ENEMY_STATS = {
  drifter: { hp: 1, radius: 13, speed: 74, score: 100, cores: 1, color: '#ff5d8f' },
  weaver: { hp: 2, radius: 12, speed: 128, score: 150, cores: 1, color: '#ffb84d' },
  charger: { hp: 3, radius: 13, speed: 96, score: 250, cores: 2, color: '#ff4040' },
  splitter: { hp: 4, radius: 19, speed: 58, score: 300, cores: 3, color: '#b06bff' },
  mini: { hp: 1, radius: 8, speed: 172, score: 60, cores: 0, color: '#d9a5ff' },
  orbiter: { hp: 5, radius: 15, speed: 104, score: 400, cores: 3, color: '#4dd8ff' },
  warden: { hp: 220, radius: 46, speed: 42, score: 5000, cores: 12, color: '#ffe14d' },
};

export const PALETTE = {
  bgDeep: '#070418',
  bgGrid: 'rgba(110, 90, 230, 0.13)',
  playerCore: '#eaffff',
  playerEdge: '#39e6ff',
  bullet: '#aefcff',
  enemyBullet: '#ff7ab0',
  core: '#7dffb2',
  shield: '#6be8ff',
  textMain: '#f2efff',
  textDim: '#a99fe0',
  accent: '#ffd94d',
  danger: '#ff5470',
};

export const FONT = {
  hud: '700 20px "Segoe UI", system-ui, sans-serif',
  hudSmall: '600 13px "Segoe UI", system-ui, sans-serif',
  title: '800 64px "Segoe UI", system-ui, sans-serif',
  subtitle: '600 17px "Segoe UI", system-ui, sans-serif',
  banner: '800 44px "Segoe UI", system-ui, sans-serif',
  bigScore: '800 40px "Segoe UI", system-ui, sans-serif',
};

export function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
export function lerp(a, b, t) { return a + (b - a) * t; }
export function dist2(ax, ay, bx, by) { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; }
export function angleTo(ax, ay, bx, by) { return Math.atan2(by - ay, bx - ax); }
export function fmtScore(n) { return Math.floor(n).toLocaleString('en-US'); }
