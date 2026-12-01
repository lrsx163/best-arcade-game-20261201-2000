// PRISM DRIFT sound: every effect is synthesized with WebAudio, no audio
// files. A tiny bass sequencer runs under the action; M toggles mute.

export class SoundBank {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.muted = false;
    this.musicTimer = 0;
    this.musicStep = 0;
    this.musicOn = false;
  }

  ensure() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return true; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = 0.5;
    this.master.connect(this.ctx.destination);
    return true;
  }

  toggleMute() {
    this.muted = !this.muted;
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(freqA, freqB, dur, type, vol, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqA, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, freqB), t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(this.master);
    osc.start(t); osc.stop(t + dur + 0.02);
  }

  noise(dur, vol, filterFreq, when = 0) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + when;
    const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
    const buffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass'; filter.frequency.value = filterFreq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(this.master);
    src.start(t);
  }

  shoot() { this.tone(880, 240, 0.07, 'square', 0.05); }
  enemyHit() { this.tone(300, 140, 0.05, 'triangle', 0.08); }
  explosion(big) {
    this.noise(big ? 0.5 : 0.22, big ? 0.5 : 0.28, big ? 900 : 1600);
    this.tone(big ? 160 : 220, 40, big ? 0.45 : 0.2, 'sawtooth', 0.18);
  }
  pickup(chain) { const f = 520 + Math.min(chain, 24) * 36; this.tone(f, f * 1.5, 0.09, 'sine', 0.14); }
  graze() { this.tone(1400, 1900, 0.05, 'sine', 0.05); }
  dash() { this.noise(0.16, 0.2, 3200); this.tone(240, 720, 0.14, 'sine', 0.1); }
  playerHit() { this.noise(0.4, 0.5, 700); this.tone(320, 50, 0.4, 'sawtooth', 0.3); }
  shieldUp() { this.tone(440, 880, 0.18, 'sine', 0.16); this.tone(660, 1320, 0.2, 'sine', 0.1, 0.06); }
  shieldBreak() { this.tone(1200, 200, 0.22, 'square', 0.16); this.noise(0.18, 0.25, 2400); }
  bomb() { this.noise(0.8, 0.6, 500); this.tone(90, 30, 0.7, 'sine', 0.5); }
  waveClear() { [523, 659, 784, 1046].forEach((f, i) => this.tone(f, f, 0.16, 'triangle', 0.16, i * 0.09)); }
  waveStart() { this.tone(392, 392, 0.12, 'triangle', 0.14); this.tone(587, 587, 0.16, 'triangle', 0.14, 0.1); }
  bossAlarm() { for (let i = 0; i < 3; i++) { this.tone(196, 196, 0.16, 'square', 0.16, i * 0.24); this.tone(147, 147, 0.16, 'square', 0.16, i * 0.24 + 0.12); } }
  gameOver() { [440, 349, 262, 196].forEach((f, i) => this.tone(f, f * 0.97, 0.3, 'triangle', 0.2, i * 0.22)); }
  extraLife() { [659, 784, 988, 1318].forEach((f, i) => this.tone(f, f, 0.14, 'sine', 0.16, i * 0.08)); }

  startMusic() { this.musicOn = true; }
  stopMusic() { this.musicOn = false; }

  updateMusic(dt, intensity) {
    if (!this.ctx || this.muted || !this.musicOn) return;
    this.musicTimer -= dt;
    if (this.musicTimer > 0) return;
    this.musicTimer = 0.21;
    const bassLine = [55, 55, 82.4, 55, 65.4, 55, 98, 73.4];
    const step = this.musicStep++ % 16;
    this.tone(bassLine[step % 8], bassLine[step % 8], 0.18, 'triangle', 0.12);
    if (intensity > 0.4 && step % 2 === 0) this.noise(0.03, 0.05, 6000);
    if (intensity > 0.7 && step % 4 === 2) this.tone(220, 220, 0.08, 'square', 0.04);
  }
}
