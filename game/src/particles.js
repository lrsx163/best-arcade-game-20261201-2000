// PRISM DRIFT particles and floating score text: explosion shards, engine
// trails, pickup sparks and the rising "+250" labels that sell every kill.

export class Particles {
  constructor() {
    this.list = [];
    this.texts = [];
  }

  burst(x, y, color, count, speed, life, size) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = speed * (0.3 + Math.random() * 0.9);
      this.list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: life * (0.5 + Math.random() * 0.8), maxLife: life,
        size: size * (0.5 + Math.random()), color, drag: 2.4, glow: true,
      });
    }
  }

  trail(x, y, vx, vy, color, size) {
    this.list.push({
      x, y, vx: vx + (Math.random() - 0.5) * 30, vy: vy + (Math.random() - 0.5) * 30,
      life: 0.32, maxLife: 0.32, size, color, drag: 1.2, glow: true,
    });
  }

  ring(x, y, color, radius) {
    this.list.push({ x, y, vx: 0, vy: 0, life: 0.4, maxLife: 0.4, size: radius, color, drag: 0, glow: true, ring: true });
  }

  sparks(x, y, color, count) {
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const v = 60 + Math.random() * 140;
      this.list.push({
        x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
        life: 0.3 + Math.random() * 0.25, maxLife: 0.5, size: 2.2, color, drag: 3, glow: true,
      });
    }
  }

  floatText(x, y, text, color, size = 15) {
    const jitter = (Math.random() - 0.5) * 44;
    this.texts.push({ x: x + jitter, y, text, color, size, life: 0.9, maxLife: 0.9, vy: -46 });
    if (this.texts.length > 14) this.texts.splice(0, this.texts.length - 14);
  }

  update(dt) {
    for (const p of this.list) {
      p.life -= dt;
      const d = Math.max(0, 1 - p.drag * dt);
      p.vx *= d; p.vy *= d;
      p.x += p.vx * dt; p.y += p.vy * dt;
      if (p.ring) p.size += 260 * dt;
    }
    this.list = this.list.filter((p) => p.life > 0);
    if (this.list.length > 900) this.list.splice(0, this.list.length - 900);
    for (const t of this.texts) { t.life -= dt; t.y += t.vy * dt; t.vy *= 0.94; }
    this.texts = this.texts.filter((t) => t.life > 0);
  }

  draw(ctx) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const p of this.list) {
      const a = Math.max(0, p.life / p.maxLife);
      ctx.globalAlpha = a;
      ctx.fillStyle = p.color;
      ctx.strokeStyle = p.color;
      if (p.ring) {
        ctx.lineWidth = 3 * a + 0.5;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2); ctx.stroke();
      } else {
        const s = p.size * (0.4 + a * 0.6);
        ctx.beginPath(); ctx.arc(p.x, p.y, s, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
    ctx.save();
    ctx.textAlign = 'center';
    for (const t of this.texts) {
      const a = Math.max(0, Math.min(1, t.life / 0.35));
      ctx.globalAlpha = a;
      ctx.font = `800 ${t.size}px "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = t.color;
      ctx.shadowColor = t.color; ctx.shadowBlur = 8;
      ctx.fillText(t.text, t.x, t.y);
    }
    ctx.restore();
  }

  clear() { this.list = []; this.texts = []; }
}
