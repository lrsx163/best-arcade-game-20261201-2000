// PRISM DRIFT main: the game state machine and fixed-step loop. Title,
// playing, pause and game-over states; wave flow with banners; collisions,
// the core-chain multiplier, graze scoring, bombs and extra lives.

import { ARENA, PLAYER, SCORING, VIEW_H, VIEW_W, angleTo, clamp, dist2 } from './config.js';
import { Random, seedFromUrl } from './random.js';
import { SoundBank } from './audio.js';
import { InputState } from './input.js';
import { Particles } from './particles.js';
import { makeBullet, makeCore, makeEnemy, makePlayer, tryDash, updateBullet, updateCore, updateEnemy, updatePlayer } from './entities.js';
import { WaveDirector, isBossWave } from './waves.js';
import { Starfield, drawBombFlash, drawBullets, drawCores, drawDamageVignette, drawEnemy, drawPickups, drawPlayer } from './render.js';
import { drawBanner, drawGameOverScreen, drawHud, drawPauseScreen, drawTitleScreen } from './hud.js';
import { setupShot } from './shots.js';

const BEST_KEY = 'prism-drift-best';

function loadBest() {
  try { return Number(localStorage.getItem(BEST_KEY)) || 0; } catch { return 0; }
}
function saveBest(v) {
  try { localStorage.setItem(BEST_KEY, String(Math.floor(v))); } catch { /* private mode */ }
}

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new InputState(canvas);
    this.sound = new SoundBank();
    this.fx = new Particles();
    this.rng = new Random(seedFromUrl((Date.now() % 2147483647) >>> 0));
    this.stars = new Starfield(new Random(1234));
    this.director = new WaveDirector();
    this.state = 'title';
    this.time = 0;
    this.shake = 0;
    this.hitStop = 0;
    this.damageFlash = 0;
    this.bombFlash = 0;
    this.bannerText = '';
    this.bannerSub = '';
    this.bannerTimer = 0;
    this.best = loadBest();
    this.newBest = false;
    this.scripted = null;
    this.resetRun();
    this.demoTimer = 0;
  }

  resetRun() {
    this.player = makePlayer();
    this.enemies = [];
    this.bullets = [];
    this.cores = [];
    this.pickups = [];
    this.score = 0;
    this.lives = PLAYER.startLives;
    this.bombs = PLAYER.startBombs;
    this.wave = 0;
    this.kills = 0;
    this.grazes = 0;
    this.coresBanked = 0;
    this.multiplier = 1;
    this.bestMultiplier = 1;
    this.chain = 0;
    this.chainTimer = 0;
    this.sinceScore = 0;
    this.nextExtraLife = PLAYER.extraLifeEvery;
    this.killsSinceShield = 0;
    this.boss = null;
    this.waveState = 'idle';
    this.waveTimer = 0;
    this.fx.clear();
  }

  startRun() {
    this.resetRun();
    this.state = 'playing';
    this.sound.ensure();
    this.sound.startMusic();
    this.beginWave(1);
  }

  beginWave(n) {
    this.wave = n;
    this.director.startWave(n, this.rng);
    this.waveState = 'fighting';
    if (isBossWave(n)) {
      this.banner('⚠ PRISM WARDEN ⚠', `Wave ${n} — break the Warden`);
      this.sound.bossAlarm();
    } else {
      this.banner(`WAVE ${n}`, n === 1 ? 'Shatter every shard' : '');
      this.sound.waveStart();
    }
    if (n > 1 && n % 3 === 1 && this.bombs < PLAYER.maxBombs) this.bombs += 1;
  }

  banner(text, sub) {
    this.bannerText = text;
    this.bannerSub = sub;
    this.bannerTimer = 2.2;
  }

  addScore(base, x, y, label) {
    const gained = Math.round(base * this.multiplier);
    this.score += gained;
    this.sinceScore = 0;
    if (x !== undefined) this.fx.floatText(x, y, label ?? `+${gained}`, this.multiplier >= 4 ? '#ffd94d' : '#bffcff', this.multiplier >= 4 ? 17 : 14);
    if (this.score >= this.nextExtraLife) {
      this.nextExtraLife += PLAYER.extraLifeEvery;
      this.lives += 1;
      this.fx.floatText(this.player.x, this.player.y - 30, 'EXTRA SHIP', '#7dffb2', 19);
      this.sound.extraLife();
    }
    return gained;
  }

  bumpMultiplier() {
    this.chain += 1;
    this.chainTimer = SCORING.chainWindow;
    this.multiplier = Math.min(SCORING.multiplierMax, 1 + this.chain * 0.25);
    this.bestMultiplier = Math.max(this.bestMultiplier, this.multiplier);
  }

  killEnemy(e) {
    this.kills += 1;
    this.addScore(e.score, e.x, e.y);
    const big = e.kind === 'splitter' || e.kind === 'warden' || e.kind === 'orbiter';
    this.fx.burst(e.x, e.y, e.color, big ? 42 : 18, big ? 320 : 220, 0.7, big ? 4 : 3);
    this.fx.ring(e.x, e.y, e.color, 8);
    this.sound.explosion(big);
    this.shake = Math.min(14, this.shake + (big ? 7 : 2.5));
    if (big) this.hitStop = Math.max(this.hitStop, 0.045);
    for (let i = 0; i < e.cores; i++) this.cores.push(makeCore(e.x, e.y, this.rng));
    if (e.kind === 'splitter') {
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + this.rng.range(-0.3, 0.3);
        const m = makeEnemy('mini', e.x + Math.cos(a) * 14, e.y + Math.sin(a) * 14, this.rng, this.wave);
        m.vx = Math.cos(a) * 200; m.vy = Math.sin(a) * 200;
        this.enemies.push(m);
      }
    }
    if (e.kind === 'warden') {
      this.boss = null;
      this.fx.burst(e.x, e.y, '#ffe14d', 90, 420, 1.1, 5);
      this.shake = 18;
      this.hitStop = 0.09;
    }
    this.killsSinceShield += 1;
    if (this.killsSinceShield >= 28 && !this.player.shield) {
      this.killsSinceShield = 0;
      this.pickups.push({ x: e.x, y: e.y, kind: 'shield', life: 9, phase: this.rng.angle() });
    }
  }

  hurtPlayer(sourceX, sourceY) {
    const p = this.player;
    if (!p.alive || p.invuln > 0) return;
    if (p.shield) {
      p.shield = false;
      p.invuln = 1.4;
      this.fx.ring(p.x, p.y, '#6be8ff', 10);
      this.fx.sparks(p.x, p.y, '#6be8ff', 16);
      this.sound.shieldBreak();
      this.fx.floatText(p.x, p.y - 26, 'SHIELD DOWN', '#6be8ff', 16);
      return;
    }
    this.lives -= 1;
    this.multiplier = 1;
    this.chain = 0;
    this.chainTimer = 0;
    this.damageFlash = 1;
    this.shake = 16;
    this.hitStop = 0.07;
    this.fx.burst(p.x, p.y, '#39e6ff', 46, 340, 0.9, 4);
    this.fx.ring(p.x, p.y, '#ff5470', 10);
    this.sound.playerHit();
    if (this.lives < 0) {
      p.alive = false;
      this.gameOver();
    } else {
      p.x = ARENA.x + ARENA.w / 2;
      p.y = ARENA.y + ARENA.h / 2;
      p.vx = 0; p.vy = 0;
      p.invuln = PLAYER.invulnAfterHit;
      this.fx.floatText(p.x, p.y - 30, this.lives === 0 ? 'LAST SHIP' : `${this.lives + 1} SHIPS LEFT`, '#ff5470', 17);
    }
  }

  gameOver() {
    this.state = 'gameover';
    this.sound.stopMusic();
    this.sound.gameOver();
    this.newBest = this.score > this.best;
    if (this.newBest) { this.best = Math.floor(this.score); saveBest(this.best); }
  }

  useBomb() {
    if (this.bombs <= 0 || this.state !== 'playing') return;
    this.bombs -= 1;
    this.bombFlash = 0.6;
    this.shake = 12;
    this.sound.bomb();
    this.bullets = this.bullets.filter((b) => b.friendly);
    for (const e of this.enemies) {
      e.hp -= e.kind === 'warden' ? 25 : 6;
      e.flash = 1;
    }
    this.fx.ring(this.player.x, this.player.y, '#cfe9ff', 20);
  }

  aimAngle() {
    const p = this.player;
    if (this.scripted) return this.scripted.aimAngle;
    if (this.input.touchAim.active) return Math.atan2(this.input.touchAim.y, this.input.touchAim.x);
    if (this.input.mouse.seen && (this.input.mouse.down || this.input.keys.has(' '))) {
      if (this.input.mouse.down) return angleTo(p.x, p.y, this.input.mouse.x, this.input.mouse.y);
    }
    if (this.input.mouse.seen && this.input.mouse.down) return angleTo(p.x, p.y, this.input.mouse.x, this.input.mouse.y);
    let best = null, bestD = Infinity;
    for (const e of this.enemies) {
      const d = dist2(p.x, p.y, e.x, e.y);
      if (d < bestD) { bestD = d; best = e; }
    }
    if (best) return angleTo(p.x, p.y, best.x, best.y);
    return p.angle;
  }

  step(dt) {
    this.time += dt;
    this.bannerTimer = Math.max(0, this.bannerTimer - dt);
    this.damageFlash = Math.max(0, this.damageFlash - dt * 1.6);
    this.bombFlash = Math.max(0, this.bombFlash - dt * 1.8);
    this.shake = Math.max(0, this.shake - dt * 46);
    this.fx.update(dt);

    if (this.state === 'title') {
      this.demoTimer -= dt;
      if (this.demoTimer <= 0) {
        this.demoTimer = 0.5;
        this.fx.burst(this.rng.range(ARENA.x + 60, ARENA.x + ARENA.w - 60), this.rng.range(ARENA.y + 60, ARENA.y + ARENA.h - 60), this.rng.pick(['#ff5d8f', '#4dd8ff', '#b06bff', '#ffd94d']), 10, 130, 0.8, 3);
      }
      return;
    }
    if (this.state !== 'playing') return;

    const p = this.player;
    const input = this.scripted ? this.scriptedInput() : this.input;

    if (input.consumeAny(['shift', 'dash', 'k'])) tryDash(p, input, this.sound);
    if (input.consumeAny(['x', 'bomb'])) this.useBomb();

    p.angle = this.aimAngle();
    updatePlayer(p, input, dt, this.fx, this.sound);

    if (input.firing() && p.fireTimer <= 0 && p.alive) {
      p.fireTimer = PLAYER.fireInterval;
      const spread = (this.rng.next() - 0.5) * 0.035;
      this.bullets.push(makeBullet(p.x + Math.cos(p.angle) * 16, p.y + Math.sin(p.angle) * 16, p.angle + spread, PLAYER.bulletSpeed, true));
      this.sound.shoot();
    }

    this.director.update(dt, this.rng, p, this.enemies);
    for (const e of this.enemies) {
      updateEnemy(e, p, dt, this.bullets, this.rng, this.sound);
      if (e.kind === 'warden') {
        this.boss = e;
        if (e.summon) {
          e.summon = false;
          for (let i = 0; i < 3; i++) this.enemies.push(makeEnemy('mini', e.x + this.rng.range(-60, 60), e.y + this.rng.range(20, 60), this.rng, this.wave));
        }
      }
    }

    this.bullets = this.bullets.filter((b) => updateBullet(b, dt));
    this.cores = this.cores.filter((c) => updateCore(c, p, dt));
    for (const pk of this.pickups) pk.life -= dt;
    this.pickups = this.pickups.filter((pk) => pk.life > 0);

    this.collide(dt);

    this.chainTimer -= dt;
    this.sinceScore += dt;
    if (this.chainTimer <= 0 && this.chain > 0) {
      this.chain = 0;
      this.multiplier = 1;
    }

    if (this.waveState === 'fighting' && this.director.pending === 0 && this.enemies.length === 0 && p.alive) {
      this.waveState = 'cleared';
      this.waveTimer = 1.6;
      const bonus = SCORING.waveClearBonus * this.wave;
      this.addScore(bonus, VIEW_W / 2, VIEW_H / 2 - 70, `WAVE BONUS +${Math.round(bonus * this.multiplier)}`);
      this.banner('WAVE CLEAR', `Bonus banked — Wave ${this.wave + 1} incoming`);
      this.sound.waveClear();
    } else if (this.waveState === 'cleared') {
      this.waveTimer -= dt;
      if (this.waveTimer <= 0) this.beginWave(this.wave + 1);
    }

    const intensity = clamp(this.enemies.length / 14, 0, 1);
    this.sound.updateMusic(dt, intensity);
  }

  scriptedInput() {
    const s = this.scripted;
    return {
      moveVector: () => s.move,
      firing: () => s.firing,
      consumeAny: (names) => names.some((n) => s.consume && s.consume(n)),
      mouse: { seen: false, down: false },
      touchAim: { active: false },
      keys: new Set(),
    };
  }

  collide(dt) {
    const p = this.player;
    const deadEnemies = new Set();
    const deadBullets = new Set();

    for (const b of this.bullets) {
      if (!b.friendly) continue;
      for (const e of this.enemies) {
        if (deadEnemies.has(e)) continue;
        const rr = e.radius + b.radius;
        if (dist2(b.x, b.y, e.x, e.y) < rr * rr) {
          deadBullets.add(b);
          e.hp -= 1;
          e.flash = 1;
          this.fx.sparks(b.x, b.y, e.color, 3);
          this.sound.enemyHit();
          if (e.hp <= 0) deadEnemies.add(e);
          break;
        }
      }
    }
    for (const e of deadEnemies) this.killEnemy(e);
    this.enemies = this.enemies.filter((e) => !deadEnemies.has(e) && e.hp > 0);
    this.bullets = this.bullets.filter((b) => !deadBullets.has(b));

    if (!p.alive) return;

    for (const b of this.bullets) {
      if (b.friendly) continue;
      const d2 = dist2(b.x, b.y, p.x, p.y);
      const hitR = p.radius + b.radius - 2;
      if (d2 < hitR * hitR) {
        b.life = 0;
        this.hurtPlayer(b.x, b.y);
      } else if (!b.grazed && d2 < SCORING.grazeRadius * SCORING.grazeRadius && p.invuln <= 0) {
        b.grazed = true;
        this.grazes += 1;
        this.addScore(SCORING.grazePoints, p.x, p.y - 22, 'GRAZE +25');
        this.sound.graze();
        this.fx.sparks(p.x, p.y, '#ffd94d', 2);
      }
    }
    this.bullets = this.bullets.filter((b) => b.life > 0);

    for (const e of this.enemies) {
      const rr = e.radius + p.radius - 3;
      if (dist2(e.x, e.y, p.x, p.y) < rr * rr && e.spawnFx <= 0) {
        this.hurtPlayer(e.x, e.y);
        e.hp -= 2;
        e.flash = 1;
        if (e.hp <= 0 && !deadEnemies.has(e)) { this.killEnemy(e); }
      }
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);

    const gotCores = [];
    for (const c of this.cores) {
      const rr = c.radius + p.radius + 4;
      if (dist2(c.x, c.y, p.x, p.y) < rr * rr) {
        gotCores.push(c);
        this.coresBanked += 1;
        this.bumpMultiplier();
        this.addScore(50, c.x, c.y - 8, `+${Math.round(50 * this.multiplier)}`);
        this.sound.pickup(this.chain);
        this.fx.sparks(c.x, c.y, '#7dffb2', 5);
      }
    }
    this.cores = this.cores.filter((c) => !gotCores.includes(c));

    const gotPickups = [];
    for (const pk of this.pickups) {
      const rr = 13 + p.radius;
      if (dist2(pk.x, pk.y, p.x, p.y) < rr * rr) {
        gotPickups.push(pk);
        if (pk.kind === 'shield') {
          p.shield = true;
          this.sound.shieldUp();
          this.fx.floatText(p.x, p.y - 28, 'SHIELD UP', '#6be8ff', 17);
          this.fx.ring(p.x, p.y, '#6be8ff', 8);
        }
      }
    }
    this.pickups = this.pickups.filter((pk) => !gotPickups.includes(pk));
  }

  handleUiKeys() {
    const input = this.input;
    if (input.consume('m')) this.sound.toggleMute();
    if (this.state === 'title') {
      if (input.consumeAny(['enter', ' ', 'mousefire'])) { this.sound.ensure(); this.startRun(); }
    } else if (this.state === 'playing') {
      if (input.consumeAny(['p', 'escape'])) { this.state = 'paused'; this.sound.stopMusic(); }
    } else if (this.state === 'paused') {
      if (input.consumeAny(['p', 'escape'])) { this.state = 'playing'; this.sound.startMusic(); }
      if (input.consume('r')) this.startRun();
    } else if (this.state === 'gameover') {
      if (input.consumeAny(['r', 'enter', 'mousefire'])) this.startRun();
    }
    input.endFrame();
  }

  render() {
    const ctx = this.ctx;
    ctx.save();
    if (this.shake > 0) {
      ctx.translate((Math.random() - 0.5) * this.shake, (Math.random() - 0.5) * this.shake);
    }
    this.stars.draw(ctx, this.time, this.player);
    if (this.state !== 'title') {
      drawCores(ctx, this.cores, this.time);
      drawPickups(ctx, this.pickups, this.time);
      for (const e of this.enemies) drawEnemy(ctx, e, this.time);
      drawBullets(ctx, this.bullets);
      drawPlayer(ctx, this.player, this.time);
    }
    this.fx.draw(ctx);
    drawBombFlash(ctx, this.bombFlash);
    ctx.restore();

    drawDamageVignette(ctx, this.damageFlash);
    if (this.state === 'title') {
      drawTitleScreen(ctx, this, this.time);
    } else {
      drawHud(ctx, this);
      drawBanner(ctx, this.bannerText, this.bannerSub, this.bannerTimer);
      if (this.state === 'paused') drawPauseScreen(ctx);
      if (this.state === 'gameover') drawGameOverScreen(ctx, this);
    }
  }
}

function boot() {
  const canvas = document.getElementById('game');
  const game = new Game(canvas);
  window.__game = game;

  const shot = new URLSearchParams(location.search).get('shot');
  if (shot) {
    setupShot(game, shot);
    game.render();
    window.__shotReady = true;
    return;
  }

  let last = performance.now();
  let acc = 0;
  const STEP = 1 / 60;
  function frame(now) {
    requestAnimationFrame(frame);
    let dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (game.hitStop > 0) { game.hitStop -= dt; dt *= 0.12; }
    acc += dt;
    let steps = 0;
    while (acc >= STEP && steps < 5) {
      game.handleUiKeys();
      game.step(STEP);
      acc -= STEP;
      steps += 1;
    }
    if (steps === 5) acc = 0;
    game.render();
  }
  requestAnimationFrame(frame);
}

boot();
