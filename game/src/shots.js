// PRISM DRIFT screenshot staging: ?shot=<scene>&seed=<n> builds a fixed,
// seeded moment of real gameplay and steps the simulation with scripted
// input, so screenshots/ are honest renders of the game's own code.

import { ARENA, angleTo } from './config.js';
import { makeBullet, makeCore, makeEnemy } from './entities.js';

function scriptedOrbit(game, frames, opts = {}) {
  game.scripted = { move: { x: 0, y: 0 }, aimAngle: -Math.PI / 2, firing: true, consume: () => false };
  for (let i = 0; i < frames; i++) {
    const t = i / 60;
    game.scripted.move = { x: Math.cos(t * 1.7) * 0.75, y: Math.sin(t * 2.3) * 0.75 };
    let best = null, bestD = Infinity;
    for (const e of game.enemies) {
      const d = (e.x - game.player.x) ** 2 + (e.y - game.player.y) ** 2;
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) game.scripted.aimAngle = angleTo(game.player.x, game.player.y, best.x, best.y);
    if (opts.topUp && game.enemies.length < 6) opts.topUp();
    game.step(1 / 60);
  }
}

function stageAction(game) {
  game.startRun();
  game.wave = 4;
  game.director.queue = [];
  game.director.active = false;
  game.waveState = 'fighting';
  game.score = 84250;
  game.best = 96400;
  game.lives = 3;
  game.bombs = 2;
  game.multiplier = 5.5;
  game.bestMultiplier = 6.5;
  game.chain = 18;
  game.chainTimer = 2.2;
  game.kills = 96;
  game.player.invuln = 999;
  game.player.shield = true;
  game.player.x = ARENA.x + ARENA.w * 0.46;
  game.player.y = ARENA.y + ARENA.h * 0.58;

  const spawn = (kind, fx, fy) => {
    const e = makeEnemy(kind, ARENA.x + ARENA.w * fx, ARENA.y + ARENA.h * fy, game.rng, 4);
    e.spawnFx = 0;
    game.enemies.push(e);
    return e;
  };
  spawn('drifter', 0.18, 0.16); spawn('drifter', 0.3, 0.1); spawn('drifter', 0.72, 0.14);
  spawn('weaver', 0.12, 0.5); spawn('weaver', 0.86, 0.34);
  const charger = spawn('charger', 0.8, 0.66);
  charger.state = 'aim'; charger.stateTimer = 0.3;
  spawn('splitter', 0.6, 0.2);
  spawn('orbiter', 0.24, 0.78);
  spawn('mini', 0.55, 0.4); spawn('mini', 0.4, 0.3);
  for (let i = 0; i < 9; i++) {
    const c = makeCore(game.player.x + game.rng.range(-170, 170), game.player.y + game.rng.range(-130, 130), game.rng);
    c.vx = 0; c.vy = 0;
    game.cores.push(c);
  }
  for (let i = 0; i < 6; i++) {
    game.bullets.push(makeBullet(ARENA.x + ARENA.w * 0.2 + i * 90, ARENA.y + 130 + (i % 3) * 60, 1.9, 200, false));
  }
  scriptedOrbit(game, 150, { topUp: () => { spawn('drifter', game.rng.range(0.1, 0.9), 0.12); spawn('weaver', game.rng.range(0.1, 0.9), 0.85); spawn('drifter', game.rng.range(0.1, 0.9), 0.5); } });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.4;
    game.bullets.push(makeBullet(game.player.x + Math.cos(a) * 210, game.player.y + Math.sin(a) * 150, a + Math.PI, 190, false));
  }
  scriptedOrbit(game, 26);
  game.player.invuln = 0;
  game.player.shield = true;
  game.lives = 3;
  game.multiplier = 5.5;
  game.chainTimer = 2.2;
  game.shake = 0;
  game.bannerTimer = 0;
}

function stageBoss(game) {
  game.startRun();
  game.wave = 5;
  game.director.queue = [];
  game.director.active = false;
  game.waveState = 'fighting';
  game.score = 121800;
  game.best = 96400;
  game.lives = 2;
  game.bombs = 1;
  game.multiplier = 3.5;
  game.chain = 10;
  game.chainTimer = 1.8;
  game.kills = 164;
  game.player.invuln = 999;
  game.player.x = ARENA.x + ARENA.w * 0.5;
  game.player.y = ARENA.y + ARENA.h * 0.78;

  const warden = makeEnemy('warden', ARENA.x + ARENA.w / 2, ARENA.y + 120, game.rng, 5);
  warden.spawnFx = 0;
  warden.hp = Math.round(warden.maxHp * 0.62);
  warden.fireTimer = 0.4;
  game.enemies.push(warden);
  game.boss = warden;
  for (let i = 0; i < 4; i++) {
    const m = makeEnemy('mini', warden.x + game.rng.range(-140, 140), warden.y + game.rng.range(40, 110), game.rng, 5);
    m.spawnFx = 0;
    game.enemies.push(m);
  }
  const orb = makeEnemy('orbiter', ARENA.x + 90, ARENA.y + ARENA.h * 0.4, game.rng, 5);
  orb.spawnFx = 0;
  game.enemies.push(orb);
  for (let i = 0; i < 7; i++) {
    const c = makeCore(game.player.x + game.rng.range(-200, 200), game.player.y + game.rng.range(-90, 60), game.rng);
    c.vx = 0; c.vy = 0;
    game.cores.push(c);
  }
  game.banner('⚠ PRISM WARDEN ⚠', 'Wave 5 — break the Warden');
  scriptedOrbit(game, 190, { topUp: () => {
    const m = makeEnemy('mini', warden.x + game.rng.range(-130, 130), warden.y + game.rng.range(30, 100), game.rng, 5);
    m.spawnFx = 0;
    game.enemies.push(m);
    const d = makeEnemy('drifter', game.rng.range(ARENA.x + 40, ARENA.x + ARENA.w - 40), ARENA.y + 40, game.rng, 5);
    d.spawnFx = 0;
    game.enemies.push(d);
  } });
  game.player.invuln = 0;
  game.lives = 2;
  game.multiplier = 3.5;
  game.chainTimer = 1.8;
  game.shake = 0;
  game.bannerTimer = 0;
}

function stageGameOver(game) {
  game.startRun();
  game.wave = 7;
  game.director.queue = [];
  game.director.active = false;
  game.score = 128400;
  game.best = 96400;
  game.kills = 213;
  game.grazes = 48;
  game.coresBanked = 96;
  game.bestMultiplier = 6.5;
  game.lives = -1;
  game.player.alive = false;
  const kinds = ['drifter', 'weaver', 'splitter', 'orbiter', 'charger', 'drifter', 'mini', 'weaver'];
  kinds.forEach((kind, i) => {
    const e = makeEnemy(kind, ARENA.x + 90 + i * 105, ARENA.y + 110 + (i % 3) * 130, game.rng, 7);
    e.spawnFx = 0;
    game.enemies.push(e);
  });
  for (let i = 0; i < 8; i++) {
    const c = makeCore(ARENA.x + game.rng.range(80, ARENA.w - 80), ARENA.y + game.rng.range(80, ARENA.h - 80), game.rng);
    c.vx = 0; c.vy = 0;
    game.cores.push(c);
  }
  game.fx.burst(game.player.x, game.player.y, '#39e6ff', 40, 300, 1.2, 4);
  game.state = 'gameover';
  game.newBest = true;
  for (let i = 0; i < 40; i++) game.step(1 / 60);
  game.bannerTimer = 0;
}

function stageTitle(game) {
  game.state = 'title';
  game.best = 96400;
  for (let i = 0; i < 110; i++) game.step(1 / 60);
}

export function setupShot(game, name) {
  game.sound.muted = true;
  if (name === 'action') stageAction(game);
  else if (name === 'boss') stageBoss(game);
  else if (name === 'gameover') stageGameOver(game);
  else stageTitle(game);
  game.scripted = null;
}
