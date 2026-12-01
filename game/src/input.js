// PRISM DRIFT input: keyboard movement, mouse aim and fire, plus touch
// sticks. Everything lands in one InputState the game reads each frame;
// edge-triggered actions (dash, bomb, pause, restart) are consumed once.

export class InputState {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.mouse = { x: 480, y: 320, down: false, seen: false };
    this.touchMove = { x: 0, y: 0, active: false };
    this.touchAim = { x: 0, y: 0, active: false };
    this.pressed = new Set();
    this.anyKey = false;
    this.bind();
  }

  bind() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
      if (!this.keys.has(k)) this.pressed.add(k);
      this.keys.add(k);
      this.anyKey = true;
    });
    window.addEventListener('keyup', (e) => this.keys.delete(e.key.toLowerCase()));
    window.addEventListener('blur', () => { this.keys.clear(); this.mouse.down = false; });

    const toGame = (clientX, clientY) => {
      const r = this.canvas.getBoundingClientRect();
      return {
        x: ((clientX - r.left) / r.width) * this.canvas.width,
        y: ((clientY - r.top) / r.height) * this.canvas.height,
      };
    };
    this.canvas.addEventListener('mousemove', (e) => {
      const p = toGame(e.clientX, e.clientY);
      this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.seen = true;
    });
    this.canvas.addEventListener('mousedown', (e) => {
      if (e.button === 0) { this.mouse.down = true; this.pressed.add('mousefire'); }
      if (e.button === 2) this.pressed.add('dash');
      if (e.button === 1) { this.pressed.add('bomb'); e.preventDefault(); }
      const p = toGame(e.clientX, e.clientY);
      this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.seen = true;
      this.anyKey = true;
    });
    window.addEventListener('mouseup', (e) => { if (e.button === 0) this.mouse.down = false; });
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.bindStick('stick-move', this.touchMove);
    this.bindStick('stick-aim', this.touchAim);
    const dashBtn = document.getElementById('dash-btn');
    if (dashBtn) {
      dashBtn.addEventListener('touchstart', (e) => { e.preventDefault(); this.pressed.add('dash'); }, { passive: false });
    }
    window.addEventListener('touchstart', () => document.body.classList.add('touch'), { once: true, passive: true });
  }

  bindStick(id, target) {
    const el = document.getElementById(id);
    if (!el) return;
    const nub = el.querySelector('.nub');
    let id0 = null;
    const setFrom = (t) => {
      const r = el.getBoundingClientRect();
      let dx = (t.clientX - (r.left + r.width / 2)) / (r.width / 2);
      let dy = (t.clientY - (r.top + r.height / 2)) / (r.height / 2);
      const m = Math.hypot(dx, dy);
      if (m > 1) { dx /= m; dy /= m; }
      target.x = dx; target.y = dy; target.active = m > 0.18;
      if (nub) nub.style.transform = `translate(${dx * 30}px, ${dy * 30}px)`;
    };
    el.addEventListener('touchstart', (e) => { e.preventDefault(); id0 = e.changedTouches[0].identifier; setFrom(e.changedTouches[0]); this.anyKey = true; }, { passive: false });
    el.addEventListener('touchmove', (e) => {
      e.preventDefault();
      for (const t of e.changedTouches) if (t.identifier === id0) setFrom(t);
    }, { passive: false });
    const end = (e) => {
      for (const t of e.changedTouches) if (t.identifier === id0) {
        id0 = null; target.x = 0; target.y = 0; target.active = false;
        if (nub) nub.style.transform = '';
      }
    };
    el.addEventListener('touchend', end);
    el.addEventListener('touchcancel', end);
  }

  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (this.touchMove.active) { x = this.touchMove.x; y = this.touchMove.y; }
    const m = Math.hypot(x, y);
    if (m > 1) { x /= m; y /= m; }
    return { x, y };
  }

  firing() {
    return this.mouse.down || this.keys.has(' ') || this.keys.has('j') || this.touchAim.active;
  }

  consume(name) {
    if (this.pressed.has(name)) { this.pressed.delete(name); return true; }
    return false;
  }

  consumeAny(names) { return names.some((n) => this.consume(n)); }

  endFrame() { this.pressed.clear(); }
}
