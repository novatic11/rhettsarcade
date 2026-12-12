// Procedural sound effects and a gentle generative soundtrack. Music and effects have separate volumes.
export class Audio {
  constructor() {
    this.ctx = null;
    this.musicVol = 0.5;
    this.sfxVol = 0.7;
    this.musicOn = true;
    this.last = {};
  }

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = this.ctx = new AC();
    this.master = ctx.createGain(); this.master.gain.value = 0.9; this.master.connect(ctx.destination);
    this.comp = ctx.createDynamicsCompressor(); this.comp.threshold.value = -16; this.comp.ratio.value = 4;
    this.comp.connect(this.master);
    this.music = ctx.createGain(); this.music.connect(this.comp);
    this.sfx = ctx.createGain(); this.sfx.connect(this.comp);
    this.setVolumes(this.musicVol, this.sfxVol);
    // Echo for the music.
    this.delay = ctx.createDelay(1.5); this.delay.delayTime.value = 0.42;
    this.fb = ctx.createGain(); this.fb.gain.value = 0.32;
    this.dlp = ctx.createBiquadFilter(); this.dlp.type = 'lowpass'; this.dlp.frequency.value = 2200;
    this.delay.connect(this.dlp); this.dlp.connect(this.fb); this.fb.connect(this.delay); this.dlp.connect(this.music);
    const len = ctx.sampleRate * 1.5;
    this.noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = this.noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    this.startMusic();
  }

  setVolumes(m, s) {
    this.musicVol = m; this.sfxVol = s;
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.music.gain.setTargetAtTime(m * 0.55, t, 0.1);
    this.sfx.gain.setTargetAtTime(s * 0.8, t, 0.05);
  }

  tone(freq, dur, { type = 'sine', vol = 0.3, at = 0, attack = 0.005, slide = 0, dest = null, filter = 0 } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + at;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    let node = o;
    if (filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f); node = f; }
    node.connect(g); g.connect(dest || this.sfx);
    o.start(t); o.stop(t + dur + 0.05);
  }
  noise(dur, { vol = 0.3, at = 0, freq = 800, q = 0.7, type = 'lowpass', attack = 0.01, sweep = 0 } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t = ctx.currentTime + at;
    const s = ctx.createBufferSource(); s.buffer = this.noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, t); f.Q.value = q;
    if (sweep) f.frequency.exponentialRampToValueAtTime(Math.max(40, freq * sweep), t + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(this.sfx);
    s.start(t); s.stop(t + dur + 0.05);
  }

  play(name) {
    if (!this.ctx || this.sfxVol <= 0) return;
    const now = performance.now();
    if (this.last[name] && now - this.last[name] < 60) return;
    this.last[name] = now;
    switch (name) {
      case 'click': this.tone(880, 0.05, { type: 'triangle', vol: 0.12 }); break;
      case 'hover': this.tone(1200, 0.03, { type: 'sine', vol: 0.04 }); break;
      case 'place': this.tone(140, 0.18, { type: 'triangle', vol: 0.35, slide: 0.6 }); this.noise(0.15, { vol: 0.18, freq: 500 }); break;
      case 'built': this.tone(523, 0.18, { type: 'triangle', vol: 0.18 }); this.tone(784, 0.3, { type: 'triangle', vol: 0.16, at: 0.09 }); break;
      case 'wire': this.tone(600, 0.12, { type: 'square', vol: 0.06, slide: 1.8, filter: 2000 }); break;
      case 'remove': this.tone(400, 0.2, { type: 'triangle', vol: 0.2, slide: 0.45 }); this.noise(0.2, { vol: 0.12, freq: 900, sweep: 0.3 }); break;
      case 'error': this.tone(150, 0.16, { type: 'square', vol: 0.12, filter: 900 }); this.tone(120, 0.2, { type: 'square', vol: 0.1, at: 0.08, filter: 900 }); break;
      case 'coin': this.tone(1318, 0.09, { type: 'square', vol: 0.05, filter: 4000 }); this.tone(1760, 0.18, { type: 'square', vol: 0.05, at: 0.06, filter: 4000 }); break;
      case 'research': [523, 659, 784, 1046].forEach((f, i) => this.tone(f, 0.35, { type: 'triangle', vol: 0.14, at: i * 0.08 })); break;
      case 'discover': [392, 523, 659, 880, 1175].forEach((f, i) => this.tone(f, 0.6, { type: 'sine', vol: 0.12, at: i * 0.11 })); this.noise(1.2, { vol: 0.05, freq: 6000, type: 'highpass', attack: 0.3 }); break;
      case 'objective': [523, 659, 784].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', vol: 0.16, at: i * 0.1 })); this.tone(1046, 0.6, { type: 'triangle', vol: 0.18, at: 0.32 }); break;
      case 'launch': this.noise(5.5, { vol: 0.5, freq: 180, attack: 1.2, q: 0.5 }); this.noise(4, { vol: 0.15, freq: 1400, attack: 1.5, sweep: 0.4 }); this.tone(55, 4, { type: 'sawtooth', vol: 0.12, attack: 1, filter: 200 }); break;
      case 'land': this.noise(2.5, { vol: 0.3, freq: 300, attack: 0.2, sweep: 0.5 }); this.tone(70, 0.4, { type: 'sine', vol: 0.3, at: 2.2, slide: 0.5 }); break;
      case 'colony': [392, 494, 587, 784, 988].forEach((f, i) => this.tone(f, 0.7, { type: 'triangle', vol: 0.14, at: i * 0.12 })); break;
      case 'print': this.tone(330, 0.1, { type: 'square', vol: 0.05, filter: 1500 }); this.tone(440, 0.1, { type: 'square', vol: 0.05, at: 0.1, filter: 1500 }); break;
      case 'alert': this.tone(660, 0.12, { type: 'triangle', vol: 0.12 }); this.tone(440, 0.2, { type: 'triangle', vol: 0.12, at: 0.12 }); break;
    }
  }

  // Generative ambient: slow pads and sparse pentatonic plucks through an echo.
  startMusic() {
    const ctx = this.ctx;
    const prog = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 55, 59], [45, 52, 57, 61], [50, 57, 62, 69], [55, 62, 67, 71], [52, 59, 64, 67], [45, 52, 57, 64]];
    const scale = [62, 64, 66, 69, 71, 74, 76, 78, 81, 83];
    const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
    let step = 0;
    const chordLen = 9;
    const pad = (notes, t) => {
      for (const n of notes) {
        for (const det of [-4, 4]) {
          const o = ctx.createOscillator(); o.type = n < 50 ? 'triangle' : 'sine';
          o.frequency.value = mtof(n); o.detune.value = det;
          const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.035, t + 3); g.gain.linearRampToValueAtTime(0.03, t + chordLen - 2); g.gain.linearRampToValueAtTime(0.0001, t + chordLen + 1.5);
          o.connect(f); f.connect(g); g.connect(this.music);
          o.start(t); o.stop(t + chordLen + 2);
        }
      }
    };
    const pluck = (n, t, v = 0.06) => {
      const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.value = mtof(n);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o.connect(g); g.connect(this.music); g.connect(this.delay);
      o.start(t); o.stop(t + 1.7);
    };
    const schedule = () => {
      if (!this.ctx) return;
      const t = ctx.currentTime + 0.1;
      if (this.musicVol > 0) {
        const ch = prog[step % prog.length];
        pad(ch, t);
        const count = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < count; i++) {
          const n = scale[Math.floor(Math.random() * scale.length)];
          pluck(n, t + 1 + Math.random() * (chordLen - 2), 0.035 + Math.random() * 0.03);
        }
        if (step % 2 === 0) pluck(ch[0] + 12, t + 0.2, 0.05);
      }
      step++;
      this.musicTimer = setTimeout(schedule, chordLen * 1000);
    };
    schedule();
  }
}
