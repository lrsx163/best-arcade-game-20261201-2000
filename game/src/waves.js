// PRISM DRIFT wave director: each wave is a queue of spawn groups with a
// formation (stream, ring, corners, spiral). Kinds unlock over the first
// waves, counts and tempo escalate, and every fifth wave is a Warden boss.

import { ARENA } from './config.js';
import { makeEnemy } from './entities.js';

export function isBossWave(wave) { return wave % 5 === 0; }

export function buildWave(wave, rng) {
  if (isBossWave(wave)) {
    return [{ at: 0.6, kind: 'warden', count: 1, formation: 'center' }];
  }
  const groups = [];
  const budget = 6 + wave * 3;
  const kinds = ['drifter'];
  if (wave >= 2) kinds.push('weaver');
  if (wave >= 3) kinds.push('charger');
  if (wave >= 4) kinds.push('splitter');
  if (wave >= 6) kinds.push('orbiter');
  const formations = ['stream', 'ring', 'corners', 'spiral', 'edges'];
  let left = budget;
  let t = 0.4;
  while (left > 0) {
    const kind = kinds[Math.floor(rng.next() * kinds.length)];
    const count = Math.min(left, kind === 'drifter' ? rng.int(4, 8) : rng.int(2, 5));
    groups.push({ at: t, kind, count, formation: rng.pick(formations) });
    left -= count;
    t += rng.range(1.6, 3.4) * Math.max(0.55, 1 - wave * 0.03);
  }
  return groups;
}

function edgePoint(rng, side) {
  const m = 26;
  if (side === 0) return { x: rng.range(ARENA.x + m, ARENA.x + ARENA.w - m), y: ARENA.y + m };
  if (side === 1) return { x: ARENA.x + ARENA.w - m, y: rng.range(ARENA.y + m, ARENA.y + ARENA.h - m) };
  if (side === 2) return { x: rng.range(ARENA.x + m, ARENA.x + ARENA.w - m), y: ARENA.y + ARENA.h - m };
  return { x: ARENA.x + m, y: rng.range(ARENA.y + m, ARENA.y + ARENA.h - m) };
}

export function spawnGroup(group, wave, rng, player, out) {
  const cx = ARENA.x + ARENA.w / 2, cy = ARENA.y + ARENA.h / 2;
  for (let i = 0; i < group.count; i++) {
    let p;
    if (group.formation === 'ring') {
      const a = (i / group.count) * Math.PI * 2 + rng.range(-0.1, 0.1);
      const r = Math.min(ARENA.w, ARENA.h) * 0.42;
      p = { x: player.x + Math.cos(a) * r, y: player.y + Math.sin(a) * r };
      p.x = Math.max(ARENA.x + 20, Math.min(ARENA.x + ARENA.w - 20, p.x));
      p.y = Math.max(ARENA.y + 20, Math.min(ARENA.y + ARENA.h - 20, p.y));
    } else if (group.formation === 'corners') {
      const corners = [
        { x: ARENA.x + 30, y: ARENA.y + 30 }, { x: ARENA.x + ARENA.w - 30, y: ARENA.y + 30 },
        { x: ARENA.x + 30, y: ARENA.y + ARENA.h - 30 }, { x: ARENA.x + ARENA.w - 30, y: ARENA.y + ARENA.h - 30 },
      ];
      const c = corners[i % 4];
      p = { x: c.x + rng.range(-16, 16), y: c.y + rng.range(-16, 16) };
    } else if (group.formation === 'spiral') {
      const a = i * 0.9 + rng.range(-0.05, 0.05);
      const r = 120 + i * 26;
      p = { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r * 0.72 };
    } else if (group.formation === 'stream') {
      const side = rng.int(0, 3);
      const base = edgePoint(rng, side);
      p = { x: base.x + rng.range(-8, 8) + i * 4, y: base.y + rng.range(-8, 8) };
    } else {
      p = edgePoint(rng, rng.int(0, 3));
    }
    if (group.kind === 'warden') p = { x: cx, y: ARENA.y + 90 };
    out.push(makeEnemy(group.kind, p.x, p.y, rng, wave));
  }
}

export class WaveDirector {
  constructor() {
    this.wave = 0;
    this.queue = [];
    this.timer = 0;
    this.active = false;
  }

  startWave(wave, rng) {
    this.wave = wave;
    this.queue = buildWave(wave, rng);
    this.timer = 0;
    this.active = true;
  }

  update(dt, rng, player, enemies) {
    if (!this.active) return;
    this.timer += dt;
    while (this.queue.length && this.queue[0].at <= this.timer) {
      spawnGroup(this.queue.shift(), this.wave, rng, player, enemies);
    }
  }

  get pending() { return this.queue.length; }
}
