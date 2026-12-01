// Seeded randomness for PRISM DRIFT. Gameplay uses one stream seeded per run;
// screenshot staging passes a fixed seed so its scenes render identically.

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function next() {
    s |= 0; s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class Random {
  constructor(seed) { this.next = makeRng(seed); }
  range(lo, hi) { return lo + this.next() * (hi - lo); }
  int(lo, hi) { return Math.floor(this.range(lo, hi + 1)); }
  chance(p) { return this.next() < p; }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  angle() { return this.next() * Math.PI * 2; }
  sign() { return this.next() < 0.5 ? -1 : 1; }
}

export function seedFromUrl(fallback) {
  const raw = new URLSearchParams(location.search).get('seed');
  const n = raw === null ? NaN : Number(raw);
  return Number.isFinite(n) ? (n >>> 0) : fallback;
}
