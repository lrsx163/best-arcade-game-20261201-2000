// PRISM DRIFT entities: the prism ship, six shard enemy kinds, bullets and
// the score cores they drop. Each kind has one readable behaviour; the wave
// director in waves.js decides when each appears.

import { ARENA, ENEMY_STATS, PLAYER, SCORING, angleTo, clamp } from './config.js';

export function makePlayer() {
  return {
    x: ARENA.x + ARENA.w / 2, y: ARENA.y + ARENA.h / 2,
    vx: 0, vy: 0, angle: -Math.PI / 2, radius: PLAYER.radius,
    fireTimer: 0, dashTimer: 0, dashCooldown: 0, dashDx: 0, dashDy: -1,
    invuln: 0, shield: false, alive: true, thrust: 0,
  };
}

export function makeEnemy(kind, x, y, rng, wave) {
  const s = ENEMY_STATS[kind];
  const hpScale = kind === 'warden' ? 1 + (wave / 5 - 1) * 0.55 : 1 + Math.max(0, wave - 6) * 0.06;
  return {
    kind, x, y, vx: 0, vy: 0,
    hp: Math.round(s.hp * hpScale), maxHp: Math.round(s.hp * hpScale),
    radius: s.radius, speed: s.speed * (1 + Math.max(0, wave - 4) * 0.02),
    score: s.score, cores: s.cores, color: s.color,
    age: 0, phase: rng.angle(), state: 'enter', stateTimer: 0,
    flash: 0, fireTimer: rng.range(1.2, 2.4), telegraph: 0, grazed: false,
    orbitDir: rng.sign(), spawnFx: 0.35,
  };
}

export function makeBullet(x, y, angle, speed, friendly) {
  return {
    x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed,
    radius: friendly ? 4 : 5, life: friendly ? PLAYER.bulletLife : 6,
    friendly, grazed: false,
  };
}

export function makeCore(x, y, rng) {
  const a = rng.angle();
  const v = rng.range(40, 150);
  return {
    x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
    radius: 6, life: SCORING.coreLife, phase: rng.angle(),
  };
}

export function updatePlayer(p, input, dt, fx, sound) {
  const mv = input.moveVector();
  p.dashCooldown = Math.max(0, p.dashCooldown - dt);
  p.invuln = Math.max(0, p.invuln - dt);
  p.fireTimer -= dt;

  if (p.dashTimer > 0) {
    p.dashTimer -= dt;
    p.vx = p.dashDx * PLAYER.dashSpeed;
    p.vy = p.dashDy * PLAYER.dashSpeed;
    fx.trail(p.x, p.y, -p.vx * 0.12, -p.vy * 0.12, '#39e6ff', 5);
  } else {
    const accel = 2400;
    p.vx += mv.x * accel * dt;
    p.vy += mv.y * accel * dt;
    const damp = Math.max(0, 1 - 7.5 * dt);
    p.vx *= damp; p.vy *= damp;
    const sp = Math.hypot(p.vx, p.vy);
    if (sp > PLAYER.speed) { p.vx = (p.vx / sp) * PLAYER.speed; p.vy = (p.vy / sp) * PLAYER.speed; }
    p.thrust = Math.hypot(mv.x, mv.y);
    if (p.thrust > 0.1) {
      fx.trail(p.x - Math.cos(p.angle) * 12, p.y - Math.sin(p.angle) * 12, -p.vx * 0.25, -p.vy * 0.25, '#2fb9ff', 3.2);
    }
  }
  p.x = clamp(p.x + p.vx * dt, ARENA.x + p.radius, ARENA.x + ARENA.w - p.radius);
  p.y = clamp(p.y + p.vy * dt, ARENA.y + p.radius, ARENA.y + ARENA.h - p.radius);
}

export function tryDash(p, input, sound) {
  if (p.dashCooldown > 0 || p.dashTimer > 0) return false;
  const mv = input.moveVector();
  let dx = mv.x, dy = mv.y;
  if (Math.hypot(dx, dy) < 0.1) { dx = Math.cos(p.angle); dy = Math.sin(p.angle); }
  const m = Math.hypot(dx, dy) || 1;
  p.dashDx = dx / m; p.dashDy = dy / m;
  p.dashTimer = PLAYER.dashTime;
  p.dashCooldown = PLAYER.dashCooldown;
  p.invuln = Math.max(p.invuln, PLAYER.dashTime + 0.06);
  sound.dash();
  return true;
}

export function updateEnemy(e, player, dt, bullets, rng, sound) {
  e.age += dt;
  e.flash = Math.max(0, e.flash - dt * 6);
  e.spawnFx = Math.max(0, e.spawnFx - dt);
  const toPlayer = angleTo(e.x, e.y, player.x, player.y);
  const d = Math.hypot(player.x - e.x, player.y - e.y);

  if (e.kind === 'drifter' || e.kind === 'mini') {
    const wob = Math.sin(e.age * 3 + e.phase) * 0.35;
    e.vx = Math.cos(toPlayer + wob) * e.speed;
    e.vy = Math.sin(toPlayer + wob) * e.speed;
  } else if (e.kind === 'weaver') {
    const weave = Math.sin(e.age * 5.2 + e.phase) * 1.15;
    e.vx = Math.cos(toPlayer + weave) * e.speed;
    e.vy = Math.sin(toPlayer + weave) * e.speed;
  } else if (e.kind === 'splitter') {
    e.vx = Math.cos(toPlayer) * e.speed;
    e.vy = Math.sin(toPlayer) * e.speed;
  } else if (e.kind === 'charger') {
    e.stateTimer -= dt;
    if (e.state === 'enter') {
      e.vx = Math.cos(toPlayer) * e.speed; e.vy = Math.sin(toPlayer) * e.speed;
      if (d < 300) { e.state = 'aim'; e.stateTimer = 0.65; }
    } else if (e.state === 'aim') {
      e.vx *= 0.86; e.vy *= 0.86;
      e.telegraph = 1 - Math.max(0, e.stateTimer) / 0.65;
      e.aimAngle = toPlayer;
      if (e.stateTimer <= 0) {
        e.state = 'dash'; e.stateTimer = 0.5; e.telegraph = 0;
        e.vx = Math.cos(e.aimAngle) * 560; e.vy = Math.sin(e.aimAngle) * 560;
      }
    } else if (e.state === 'dash') {
      if (e.stateTimer <= 0) { e.state = 'enter'; }
    }
  } else if (e.kind === 'orbiter') {
    const want = 210;
    const radial = d > want ? 1 : d < want - 40 ? -0.7 : 0;
    const tang = e.orbitDir;
    e.vx = (Math.cos(toPlayer) * radial - Math.sin(toPlayer) * tang) * e.speed;
    e.vy = (Math.sin(toPlayer) * radial + Math.cos(toPlayer) * tang) * e.speed;
    e.fireTimer -= dt;
    if (e.fireTimer <= 0 && d < 460) {
      e.fireTimer = 2.3;
      bullets.push(makeBullet(e.x, e.y, toPlayer, 215, false));
      sound.enemyHit();
    }
  } else if (e.kind === 'warden') {
    updateWarden(e, player, dt, bullets, rng, sound);
  }

  e.x += e.vx * dt;
  e.y += e.vy * dt;
  e.x = clamp(e.x, ARENA.x + e.radius * 0.4, ARENA.x + ARENA.w - e.radius * 0.4);
  e.y = clamp(e.y, ARENA.y + e.radius * 0.4, ARENA.y + ARENA.h - e.radius * 0.4);
}

function updateWarden(e, player, dt, bullets, rng, sound) {
  const cx = ARENA.x + ARENA.w / 2, cy = ARENA.y + ARENA.h / 2 - 40;
  const sway = Math.sin(e.age * 0.5) * 150;
  const tx = cx + sway, ty = cy + Math.cos(e.age * 0.34) * 36;
  e.vx = (tx - e.x) * 0.7;
  e.vy = (ty - e.y) * 0.7;
  e.fireTimer -= dt;
  const hpFrac = e.hp / e.maxHp;
  if (e.fireTimer <= 0) {
    const mode = Math.floor(e.age / 4) % 3;
    if (mode === 0) {
      const n = hpFrac < 0.4 ? 18 : 12;
      const off = e.age * 0.7;
      for (let i = 0; i < n; i++) bullets.push(makeBullet(e.x, e.y, off + (i / n) * Math.PI * 2, 165, false));
      e.fireTimer = 1.7;
    } else if (mode === 1) {
      const base = angleTo(e.x, e.y, player.x, player.y);
      for (let i = -2; i <= 2; i++) bullets.push(makeBullet(e.x, e.y, base + i * 0.16, 255, false));
      e.fireTimer = 1.15;
    } else {
      e.fireTimer = 2.4;
      e.summon = true;
    }
    sound.enemyHit();
  }
}

export function updateBullet(b, dt) {
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  b.life -= dt;
  return b.life > 0 && b.x > ARENA.x - 30 && b.x < ARENA.x + ARENA.w + 30 && b.y > ARENA.y - 30 && b.y < ARENA.y + ARENA.h + 30;
}

export function updateCore(c, player, dt) {
  c.life -= dt;
  const d = Math.hypot(player.x - c.x, player.y - c.y);
  if (d < SCORING.coreMagnetRadius && player.alive) {
    const pull = 900 * (1 - d / SCORING.coreMagnetRadius) + 160;
    c.vx += ((player.x - c.x) / (d || 1)) * pull * dt * 3.2;
    c.vy += ((player.y - c.y) / (d || 1)) * pull * dt * 3.2;
  } else {
    c.vx *= Math.max(0, 1 - 2.2 * dt);
    c.vy *= Math.max(0, 1 - 2.2 * dt);
  }
  c.x += c.vx * dt;
  c.y += c.vy * dt;
  return c.life > 0;
}
