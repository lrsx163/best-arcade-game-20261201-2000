// PRISM DRIFT rendering: a neon vector look drawn with plain canvas paths —
// parallax starfield, glowing geometric shards, the prism ship, bullets,
// cores and screen effects. No images; every sprite is code.

import { ARENA, PALETTE, VIEW_H, VIEW_W } from './config.js';

export class Starfield {
  constructor(rng) {
    this.stars = [];
    for (let i = 0; i < 150; i++) {
      this.stars.push({
        x: rng.next() * VIEW_W, y: rng.next() * VIEW_H,
        z: 0.25 + rng.next() * 0.75, tw: rng.next() * Math.PI * 2,
      });
    }
    this.scroll = 0;
  }

  draw(ctx, time, player) {
    const grad = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 80, VIEW_W / 2, VIEW_H / 2, 640);
    grad.addColorStop(0, '#0d0730');
    grad.addColorStop(0.55, '#070418');
    grad.addColorStop(1, '#03020a');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);

    ctx.save();
    ctx.strokeStyle = PALETTE.bgGrid;
    ctx.lineWidth = 1;
    const cell = 48;
    const ox = -((player.x * 0.04) % cell), oy = -((player.y * 0.04) % cell);
    ctx.beginPath();
    for (let x = ARENA.x + ox; x < ARENA.x + ARENA.w; x += cell) { ctx.moveTo(x, ARENA.y); ctx.lineTo(x, ARENA.y + ARENA.h); }
    for (let y = ARENA.y + oy; y < ARENA.y + ARENA.h; y += cell) { ctx.moveTo(ARENA.x, y); ctx.lineTo(ARENA.x + ARENA.w, y); }
    ctx.stroke();
    ctx.restore();

    for (const s of this.stars) {
      const px = s.x - player.x * 0.03 * s.z;
      const py = s.y - player.y * 0.03 * s.z;
      const a = 0.25 + 0.55 * s.z * (0.6 + 0.4 * Math.sin(time * 2 + s.tw));
      ctx.globalAlpha = a;
      ctx.fillStyle = s.z > 0.8 ? '#cfe9ff' : '#8f86d8';
      ctx.fillRect(px, py, s.z * 2.2, s.z * 2.2);
    }
    ctx.globalAlpha = 1;

    ctx.save();
    ctx.strokeStyle = 'rgba(120, 230, 255, 0.55)';
    ctx.lineWidth = 2;
    ctx.shadowColor = '#39e6ff'; ctx.shadowBlur = 12;
    ctx.strokeRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
    ctx.restore();
  }
}

function glowPath(ctx, color, blur, draw) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.shadowColor = color;
  ctx.shadowBlur = blur;
  ctx.lineWidth = 2.4;
  draw();
  ctx.restore();
}

export function drawPlayer(ctx, p, time) {
  if (!p.alive) return;
  if (p.invuln > 0 && p.dashTimer <= 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.rotate(p.angle);
  glowPath(ctx, PALETTE.playerEdge, 16, () => {
    ctx.beginPath();
    ctx.moveTo(16, 0); ctx.lineTo(-10, 10); ctx.lineTo(-5, 0); ctx.lineTo(-10, -10);
    ctx.closePath();
    ctx.fillStyle = 'rgba(20, 90, 130, 0.85)';
    ctx.fill(); ctx.stroke();
  });
  ctx.fillStyle = PALETTE.playerCore;
  ctx.shadowColor = PALETTE.playerCore; ctx.shadowBlur = 12;
  ctx.beginPath(); ctx.arc(2, 0, 3.6, 0, Math.PI * 2); ctx.fill();
  if (p.thrust > 0.1) {
    const flick = 8 + Math.random() * 7;
    ctx.fillStyle = '#ffb84d';
    ctx.shadowColor = '#ffb84d'; ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.moveTo(-8, 4); ctx.lineTo(-8 - flick, 0); ctx.lineTo(-8, -4);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();
  if (p.shield) {
    ctx.save();
    ctx.strokeStyle = PALETTE.shield;
    ctx.shadowColor = PALETTE.shield; ctx.shadowBlur = 14;
    ctx.lineWidth = 2;
    ctx.globalAlpha = 0.75 + 0.25 * Math.sin(time * 6);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.radius + 9, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

function poly(ctx, x, y, r, sides, rot) {
  ctx.beginPath();
  for (let i = 0; i < sides; i++) {
    const a = rot + (i / sides) * Math.PI * 2;
    const px = x + Math.cos(a) * r, py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

export function drawEnemy(ctx, e, time) {
  const spawnScale = e.spawnFx > 0 ? 1 - e.spawnFx / 0.35 : 1;
  const r = e.radius * (0.4 + 0.6 * spawnScale);
  const color = e.flash > 0.4 ? '#ffffff' : e.color;
  ctx.save();
  if (e.spawnFx > 0) {
    ctx.strokeStyle = e.color; ctx.globalAlpha = 0.5;
    ctx.beginPath(); ctx.arc(e.x, e.y, e.radius + 14 * (e.spawnFx / 0.35), 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (e.kind === 'charger' && e.state === 'aim') {
    ctx.strokeStyle = 'rgba(255, 64, 64, 0.55)';
    ctx.setLineDash([6, 6]); ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(e.x, e.y);
    ctx.lineTo(e.x + Math.cos(e.aimAngle) * 340, e.y + Math.sin(e.aimAngle) * 340);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  glowPath(ctx, color, 14, () => {
    if (e.kind === 'drifter') poly(ctx, e.x, e.y, r, 3, e.age * 2.2 + e.phase);
    else if (e.kind === 'weaver') poly(ctx, e.x, e.y, r, 4, e.age * 3.4 + e.phase);
    else if (e.kind === 'charger') poly(ctx, e.x, e.y, r, 3, (e.aimAngle ?? Math.atan2(e.vy, e.vx)));
    else if (e.kind === 'splitter') poly(ctx, e.x, e.y, r, 6, e.age * 1.2 + e.phase);
    else if (e.kind === 'mini') poly(ctx, e.x, e.y, r, 3, e.age * 6 + e.phase);
    else if (e.kind === 'orbiter') {
      ctx.beginPath(); ctx.arc(e.x, e.y, r, 0, Math.PI * 2);
      ctx.moveTo(e.x + r * 0.45, e.y); ctx.arc(e.x, e.y, r * 0.45, 0, Math.PI * 2);
    } else if (e.kind === 'warden') {
      poly(ctx, e.x, e.y, r, 5, e.age * 0.6);
      ctx.fillStyle = 'rgba(10, 6, 30, 0.72)';
      ctx.fill(); ctx.stroke();
      poly(ctx, e.x, e.y, r * 0.62, 5, -e.age * 0.9);
      ctx.stroke();
      for (let i = 0; i < 5; i++) {
        const a = e.age * 1.4 + (i / 5) * Math.PI * 2;
        const sx = e.x + Math.cos(a) * (r + 13), sy = e.y + Math.sin(a) * (r + 13);
        poly(ctx, sx, sy, 7, 3, a + e.age * 3);
        ctx.fill(); ctx.stroke();
      }
    }
    if (e.kind !== 'warden') {
      ctx.fillStyle = 'rgba(10, 6, 30, 0.72)';
      ctx.fill(); ctx.stroke();
    }
  });
  ctx.fillStyle = color;
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.beginPath(); ctx.arc(e.x, e.y, Math.max(2.4, r * 0.22), 0, Math.PI * 2); ctx.fill();
  if (e.maxHp > 3 && e.kind !== 'warden') {
    const w = e.radius * 2;
    ctx.shadowBlur = 0;
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w, 3.5);
    ctx.fillStyle = e.color;
    ctx.fillRect(e.x - w / 2, e.y - e.radius - 10, w * Math.max(0, e.hp / e.maxHp), 3.5);
  }
  ctx.restore();
}

export function drawBullets(ctx, bullets) {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const b of bullets) {
    if (b.friendly) {
      ctx.strokeStyle = PALETTE.bullet;
      ctx.shadowColor = PALETTE.bullet; ctx.shadowBlur = 10;
      ctx.lineWidth = 4; ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(b.x - b.vx * 0.032, b.y - b.vy * 0.032);
      ctx.lineTo(b.x, b.y);
      ctx.stroke();
    } else {
      ctx.fillStyle = PALETTE.enemyBullet;
      ctx.shadowColor = PALETTE.enemyBullet; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.radius, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#ffe3ef';
      ctx.beginPath(); ctx.arc(b.x, b.y, 2, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawCores(ctx, cores, time) {
  ctx.save();
  for (const c of cores) {
    const blink = c.life < 1.6 ? (Math.floor(time * 10) % 2 === 0 ? 0.3 : 1) : 1;
    ctx.globalAlpha = blink;
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(time * 4 + c.phase);
    ctx.fillStyle = PALETTE.core;
    ctx.shadowColor = PALETTE.core; ctx.shadowBlur = 12;
    ctx.beginPath();
    ctx.moveTo(0, -6.5); ctx.lineTo(4.5, 0); ctx.lineTo(0, 6.5); ctx.lineTo(-4.5, 0);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawPickups(ctx, pickups, time) {
  ctx.save();
  for (const pk of pickups) {
    const blink = pk.life < 2 ? (Math.floor(time * 9) % 2 === 0 ? 0.35 : 1) : 1;
    ctx.globalAlpha = blink;
    ctx.save();
    ctx.translate(pk.x, pk.y + Math.sin(time * 3 + pk.phase) * 4);
    ctx.strokeStyle = PALETTE.shield;
    ctx.fillStyle = 'rgba(20, 80, 110, 0.8)';
    ctx.shadowColor = PALETTE.shield; ctx.shadowBlur = 14;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(0, -13); ctx.lineTo(10, -5); ctx.lineTo(8, 8); ctx.lineTo(0, 13); ctx.lineTo(-8, 8); ctx.lineTo(-10, -5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = PALETTE.shield;
    ctx.beginPath(); ctx.arc(0, 0, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

export function drawBombFlash(ctx, t) {
  if (t <= 0) return;
  ctx.save();
  ctx.globalAlpha = Math.min(0.55, t);
  ctx.fillStyle = '#cfe9ff';
  ctx.fillRect(ARENA.x, ARENA.y, ARENA.w, ARENA.h);
  ctx.restore();
}

export function drawDamageVignette(ctx, t) {
  if (t <= 0) return;
  ctx.save();
  const g = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 240, VIEW_W / 2, VIEW_H / 2, 620);
  g.addColorStop(0, 'rgba(255, 40, 80, 0)');
  g.addColorStop(1, `rgba(255, 40, 80, ${0.5 * Math.min(1, t)})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.restore();
}
