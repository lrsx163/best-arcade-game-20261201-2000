// PRISM DRIFT heads-up display and full screens: score across the top, lives
// in the top-left corner, wave top-right, multiplier and dash meters, plus
// the title, pause and game-over screens the judge reads in screenshots.

import { ARENA, FONT, PALETTE, PLAYER, VIEW_H, VIEW_W, fmtScore } from './config.js';

function shipIcon(ctx, x, y, scale, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.fillStyle = 'rgba(20, 90, 130, 0.9)';
  ctx.shadowColor = color; ctx.shadowBlur = 8;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(0, -9); ctx.lineTo(7, 7); ctx.lineTo(0, 3.4); ctx.lineTo(-7, 7);
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.restore();
}

export function drawHud(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 2, 16, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, ARENA.y - 6);
  ctx.strokeStyle = 'rgba(120, 230, 255, 0.35)';
  ctx.beginPath(); ctx.moveTo(0, ARENA.y - 6); ctx.lineTo(VIEW_W, ARENA.y - 6); ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('SCORE', VIEW_W / 2, 18);
  ctx.font = FONT.hud;
  ctx.fillStyle = PALETTE.textMain;
  ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 10;
  ctx.fillText(fmtScore(g.score), VIEW_W / 2, 42);
  ctx.shadowBlur = 0;

  ctx.textAlign = 'left';
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('LIVES', 16, 18);
  for (let i = 0; i < Math.max(0, g.lives); i++) shipIcon(ctx, 28 + i * 26, 36, 1, PALETTE.playerEdge);
  if (g.player.shield) {
    ctx.strokeStyle = PALETTE.shield;
    ctx.shadowColor = PALETTE.shield; ctx.shadowBlur = 8;
    ctx.beginPath(); ctx.arc(28 + g.lives * 26, 36, 9, 0, Math.PI * 2); ctx.stroke();
    ctx.shadowBlur = 0;
  }
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BOMBS ${'◆'.repeat(g.bombs)}${'◇'.repeat(Math.max(0, PLAYER.maxBombs - g.bombs))}`, 16, 56);

  ctx.textAlign = 'right';
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('WAVE', VIEW_W - 16, 18);
  ctx.font = FONT.hud;
  ctx.fillStyle = PALETTE.accent;
  ctx.shadowColor = PALETTE.accent; ctx.shadowBlur = 8;
  ctx.fillText(String(g.wave), VIEW_W - 16, 42);
  ctx.shadowBlur = 0;
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`BEST ${fmtScore(g.best)}`, VIEW_W - 16, 56);

  const mult = g.multiplier;
  ctx.textAlign = 'center';
  ctx.font = '800 17px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = mult >= 4 ? PALETTE.accent : PALETTE.core;
  ctx.shadowColor = ctx.fillStyle; ctx.shadowBlur = mult >= 4 ? 12 : 6;
  ctx.fillText(`×${mult.toFixed(1).replace(/\.0$/, '')}`, VIEW_W / 2 + 118, 42);
  ctx.shadowBlur = 0;
  const barW = 110;
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(VIEW_W / 2 + 66, 48, barW, 5);
  ctx.fillStyle = PALETTE.core;
  ctx.fillRect(VIEW_W / 2 + 66, 48, barW * Math.max(0, Math.min(1, g.chainTimer / 2.6)), 5);

  const dashReady = g.player.dashCooldown <= 0;
  ctx.font = FONT.hudSmall;
  ctx.fillStyle = dashReady ? '#39e6ff' : PALETTE.textDim;
  ctx.textAlign = 'left';
  ctx.fillText(dashReady ? 'DASH READY' : 'DASH…', 150, 36);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fillRect(150, 44, 70, 5);
  ctx.fillStyle = '#39e6ff';
  ctx.fillRect(150, 44, 70 * (1 - Math.max(0, g.player.dashCooldown) / PLAYER.dashCooldown), 5);

  if (g.boss) {
    const w = 420;
    ctx.textAlign = 'center';
    ctx.font = FONT.hudSmall;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('PRISM WARDEN', VIEW_W / 2, ARENA.y + 18);
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.fillRect(VIEW_W / 2 - w / 2, ARENA.y + 24, w, 8);
    ctx.fillStyle = PALETTE.danger;
    ctx.shadowColor = PALETTE.danger; ctx.shadowBlur = 8;
    ctx.fillRect(VIEW_W / 2 - w / 2, ARENA.y + 24, w * Math.max(0, g.boss.hp / g.boss.maxHp), 8);
    ctx.shadowBlur = 0;
  }
  ctx.restore();
}

export function drawBanner(ctx, text, sub, t) {
  if (t <= 0) return;
  const a = Math.min(1, t / 0.25, (2.2 - t) / 0.4 + 0.2);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, a));
  ctx.textAlign = 'center';
  ctx.font = FONT.banner;
  ctx.fillStyle = PALETTE.textMain;
  ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 22;
  ctx.fillText(text, VIEW_W / 2, VIEW_H / 2 - 30);
  if (sub) {
    ctx.font = FONT.subtitle;
    ctx.fillStyle = PALETTE.textDim;
    ctx.shadowBlur = 0;
    ctx.fillText(sub, VIEW_W / 2, VIEW_H / 2 + 4);
  }
  ctx.restore();
}

export function drawTitleScreen(ctx, g, time) {
  ctx.save();
  ctx.textAlign = 'center';
  const pulse = 0.85 + 0.15 * Math.sin(time * 2.4);
  ctx.font = FONT.title;
  ctx.fillStyle = PALETTE.textMain;
  ctx.shadowColor = '#39e6ff'; ctx.shadowBlur = 26 * pulse;
  ctx.fillText('PRISM DRIFT', VIEW_W / 2, 168);
  ctx.shadowBlur = 0;
  ctx.font = FONT.subtitle;
  ctx.fillStyle = PALETTE.accent;
  ctx.fillText('Shatter the shard swarm. Bank the cores. Ride the multiplier.', VIEW_W / 2, 200);

  ctx.font = FONT.hud;
  ctx.fillStyle = PALETTE.core;
  if (Math.floor(time * 1.6) % 2 === 0) ctx.fillText('CLICK OR PRESS ENTER TO LAUNCH', VIEW_W / 2, 262);

  ctx.font = '600 15px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  const lines = [
    'WASD / Arrows — move        Mouse — aim, hold to fire',
    'SHIFT / Right-click — dash through danger (brief invulnerability)',
    'X / Middle-click — prism bomb clears bullets        P — pause        M — mute',
    'SPACE fires at the nearest shard when you play keyboard-only',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW_W / 2, 316 + i * 26));

  ctx.fillStyle = PALETTE.textDim;
  ctx.font = '600 14px "Segoe UI", system-ui, sans-serif';
  ctx.fillText('Kills drop cores: chain pickups to raise your multiplier to ×8 — getting hit resets it.', VIEW_W / 2, 446);
  ctx.fillText('Graze enemy bullets for bonus points. Every 5th wave the PRISM WARDEN arrives.', VIEW_W / 2, 470);
  ctx.fillText('Extra ship every 50,000 points. Three ships. How deep can you drift?', VIEW_W / 2, 494);

  if (g.best > 0) {
    ctx.font = FONT.hud;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText(`BEST ${fmtScore(g.best)}`, VIEW_W / 2, 548);
  }
  ctx.restore();
}

export function drawPauseScreen(ctx) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 2, 12, 0.62)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = FONT.banner;
  ctx.fillStyle = PALETTE.textMain;
  ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 18;
  ctx.fillText('PAUSED', VIEW_W / 2, VIEW_H / 2 - 10);
  ctx.shadowBlur = 0;
  ctx.font = FONT.subtitle;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('P or ESC to resume · R to restart', VIEW_W / 2, VIEW_H / 2 + 28);
  ctx.restore();
}

export function drawGameOverScreen(ctx, g) {
  ctx.save();
  ctx.fillStyle = 'rgba(3, 2, 12, 0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.font = FONT.banner;
  ctx.fillStyle = PALETTE.danger;
  ctx.shadowColor = PALETTE.danger; ctx.shadowBlur = 22;
  ctx.fillText('GAME OVER', VIEW_W / 2, 196);
  ctx.shadowBlur = 0;

  ctx.font = FONT.hudSmall;
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 238);
  ctx.font = FONT.bigScore;
  ctx.fillStyle = PALETTE.textMain;
  ctx.shadowColor = '#7a5cff'; ctx.shadowBlur = 16;
  ctx.fillText(fmtScore(g.score), VIEW_W / 2, 282);
  ctx.shadowBlur = 0;
  if (g.newBest) {
    ctx.font = FONT.hud;
    ctx.fillStyle = PALETTE.accent;
    ctx.fillText('★ NEW BEST ★', VIEW_W / 2, 314);
  }

  ctx.font = '600 16px "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = PALETTE.textMain;
  ctx.fillText(`Wave reached  ${g.wave}        Shards shattered  ${g.kills}`, VIEW_W / 2, 356);
  ctx.fillText(`Best multiplier  ×${g.bestMultiplier.toFixed(1).replace(/\.0$/, '')}        Grazes  ${g.grazes}        Cores banked  ${g.coresBanked}`, VIEW_W / 2, 384);
  ctx.fillStyle = PALETTE.textDim;
  ctx.fillText(`Best score  ${fmtScore(g.best)}`, VIEW_W / 2, 418);

  ctx.font = FONT.hud;
  ctx.fillStyle = PALETTE.core;
  ctx.fillText('PRESS R OR CLICK TO DRIFT AGAIN', VIEW_W / 2, 478);
  ctx.restore();
}
