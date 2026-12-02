/* The Undercroft 2 — original procedural score and sound design. Everything is synthesised at runtime. */
'use strict';
(() => {
const UC = window.UC;
const mtof = m => 440 * Math.pow(2, (m - 69) / 12);

// ------------------------------------------------------------ Songs (all original compositions, generated from seeds)
const SCALES = {
  aeolian: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], ionian: [0, 2, 4, 5, 7, 9, 11], harmonic: [0, 2, 3, 5, 7, 8, 11],
  phrygian: [0, 1, 3, 5, 7, 8, 10], phrygdom: [0, 1, 4, 5, 7, 8, 10], lydian: [0, 2, 4, 6, 7, 9, 11]
};
const SONGS = {
  menu: { bpm: 64, root: 50, scale: 'dorian', prog: [0, 2, 6, 3, 0, 5, 3, 4], pad: 'organ', padVol: .085, arp: 'bell', arpVol: .05, arpPat: [0, null, null, null, 2, null, null, null, 4, null, null, null, 2, null, null, null], arpOct: 1, bass: 'pluck', bassVol: .16, bassPat: [1, null, null, null, null, null, null, null, 5, null, null, null, null, null, null, null], mel: 'choir', melVol: .05, melOct: 1, melDensity: .32, drums: null, seed: 11 },
  calm: { bpm: 88, root: 53, scale: 'ionian', prog: [0, 4, 5, 3], pad: 'pad', padVol: .05, arp: 'musicbox', arpVol: .055, arpPat: [0, 2, 4, 2, 7, 4, 2, 4, 0, 2, 4, 2, 7, 4, 9, 7], arpOct: 1, bass: 'pluck', bassVol: .13, bassPat: [1, null, null, null, null, null, 5, null, 1, null, null, null, 8, null, null, null], mel: 'harp', melVol: .06, melOct: 1, melDensity: .4, drums: null, seed: 23 },
  ossuary: { bpm: 96, root: 45, scale: 'aeolian', prog: [0, 5, 2, 6, 0, 5, 3, 4], pad: 'organ', padVol: .06, arp: 'harp', arpVol: .06, arpPat: [0, 2, 4, 7, 4, 2, 0, 2, 0, 2, 4, 7, 9, 7, 4, 2], arpOct: 1, bass: 'pluck', bassVol: .2, bassPat: [1, null, null, 1, null, null, 1, null, 1, null, null, 1, null, 5, null, null], mel: 'bell', melVol: .055, melOct: 1, melDensity: .45, drums: { kick: 'x.......x.x.....', snare: '....x.......x...', hat: '..x...x...x...xx', timp: 'x...............' }, seed: 31 },
  drowned: { bpm: 80, root: 42, scale: 'dorian', prog: [0, 3, 5, 4, 0, 3, 6, 4], pad: 'choir', padVol: .055, arp: 'bell', arpVol: .045, arpPat: [0, null, 4, null, 7, null, 4, null, 2, null, 4, null, 9, null, 7, null], arpOct: 1, bass: 'pluck', bassVol: .17, bassPat: [1, null, null, null, null, null, 5, null, null, null, 1, null, null, null, null, null], mel: 'harp', melVol: .065, melOct: 1, melDensity: .35, drums: { kick: 'x.........x.....', snare: '........x.......', hat: '....x.......x...', shaker: 'x.xxx.xxx.xxx.xx' }, seed: 47 },
  clockwork: { bpm: 116, root: 48, scale: 'harmonic', prog: [0, 5, 3, 4, 0, 5, 1, 4], pad: 'organ', padVol: .06, arp: 'pluck', arpVol: .085, arpPat: [0, 4, 2, 4, 7, 4, 2, 4, 0, 4, 2, 4, 9, 7, 4, 2], arpOct: 1, bass: 'pluck', bassVol: .24, bassPat: [1, null, 8, null, 1, null, 8, null, 1, null, 8, null, 5, null, 8, null], mel: 'bell', melVol: .07, melOct: 1, melDensity: .4, drums: { kick: 'x.......x.......', snare: '....x.......x...', tick: 'xxxxxxxxxxxxxxxx', hat: '..x...x...x...x.' }, seed: 59 },
  mycelium: { bpm: 86, root: 52, scale: 'phrygian', prog: [0, 1, 0, 6, 0, 1, 5, 6], pad: 'choir', padVol: .06, arp: 'bell', arpVol: .045, arpPat: [0, null, null, 4, null, null, 7, null, null, 4, null, null, 2, null, 1, null], arpOct: 1, bass: 'pluck', bassVol: .17, bassPat: [1, null, null, null, null, null, 1, null, null, null, 5, null, null, null, null, null], mel: 'harp', melVol: .06, melOct: 1, melDensity: .38, drums: { kick: 'x.....x.........', snare: '........x.......', clap: '............x...', hat: '.x.x.x.x.x.x.x.x' }, seed: 67 },
  ember: { bpm: 128, root: 50, scale: 'phrygdom', prog: [0, 1, 6, 0, 0, 1, 5, 4], pad: 'choir', padVol: .05, arp: 'pluck', arpVol: .055, arpPat: [0, 0, 7, 0, 4, 0, 7, 0, 1, 1, 7, 1, 4, 1, 7, 1], arpOct: 1, bass: 'pluck', bassVol: .21, bassPat: [1, null, 1, null, 1, null, 1, 8, 1, null, 1, null, 1, null, 5, null], mel: 'organ', melVol: .045, melOct: 1, melDensity: .42, drums: { kick: 'x...x...x...x...', snare: '....x.......x...', hat: '..x...x...x...x.', timp: 'x.......x.......' }, seed: 79 },
  boss: { bpm: 150, root: 45, scale: 'harmonic', prog: [0, 5, 3, 4, 0, 5, 6, 4], pad: 'choir', padVol: .065, arp: 'pluck', arpVol: .06, arpPat: [0, 7, 4, 7, 0, 7, 4, 7, 2, 7, 4, 7, 2, 9, 7, 4], arpOct: 1, bass: 'pluck', bassVol: .22, bassPat: [1, 1, null, 1, 1, null, 1, null, 1, 1, null, 1, 5, null, 8, null], mel: 'bell', melVol: .06, melOct: 1, melDensity: .5, stabs: true, drums: { kick: 'x..x..x.x..x..x.', snare: '....x.......x..x', hat: 'xxxxxxxxxxxxxxxx', timp: 'x.......x.....x.' }, seed: 97 },
  finale: { bpm: 156, root: 50, scale: 'phrygdom', prog: [0, 1, 0, 6, 5, 4, 1, 0], pad: 'choir', padVol: .07, arp: 'pluck', arpVol: .06, arpPat: [0, 4, 7, 4, 1, 4, 7, 4, 0, 4, 7, 9, 7, 4, 1, 4], arpOct: 1, bass: 'pluck', bassVol: .23, bassPat: [1, null, 1, 1, null, 1, 1, null, 1, null, 1, 1, 5, null, 8, 8], mel: 'organ', melVol: .055, melOct: 1, melDensity: .55, stabs: true, drums: { kick: 'x.x...x.x.x...x.', snare: '....x.......x.x.', hat: 'x.xxx.xxx.xxx.xx', timp: 'x...x...x...x...' }, seed: 113 },
  rival: { bpm: 164, root: 38, scale: 'aeolian', prog: [0, 2, 6, 4, 0, 5, 6, 4], pad: 'pad', padVol: .05, arp: 'pluck', arpVol: .06, arpPat: [0, null, 0, 7, null, 0, 9, 7, 0, null, 11, 7, null, 2, 1, 0], arpOct: 1, bass: 'pluck', bassVol: .22, bassPat: [1, null, 1, null, 1, null, 1, null, 1, null, 1, null, 5, null, 8, null], mel: 'bell', melVol: .055, melOct: 2, melDensity: .45, drums: { kick: 'x.....x.x..x....', snare: '....x.......x...', hat: 'x.x.x.x.x.x.x.x.' }, seed: 131 }
};

function makeMelody(song) {
  const r = UC.mulberry(song.seed * 7919 + 3), scale = SCALES[song.scale], bars = song.prog.length;
  const rhythms = ['x..x..x.x...x...', 'x.x.x...x..xx...', 'x...x.x.x...x.x.', 'x..x.x..x.x.x...', 'x.....x.x.x.x...', 'x.x...x...x.x...'];
  const motif = rhythms[Math.floor(r() * rhythms.length)], alt = rhythms[Math.floor(r() * rhythms.length)];
  const out = [];
  let deg = 7 + Math.floor(r() * 3);
  for (let bar = 0; bar < bars; bar++) {
    const chord = song.prog[bar], cadence = bar % 4 === 3;
    const rhythm = cadence ? 'x...x.......x...' : (bar % 2 === 0 ? motif : alt);
    for (let step = 0; step < 16; step++) {
      if (rhythm[step] !== 'x' || r() > song.melDensity + .5) { out.push(null); continue; }
      if (step === 0 || step === 8 || cadence) {
        const tones = [chord, chord + 2, chord + 4, chord + 7];
        let best = tones[0] + 7, bestD = 99;
        for (const t of tones) for (const o of [0, 7, 14]) { const d = Math.abs(t + o - deg); if (d < bestD) { bestD = d; best = t + o; } }
        deg = best;
      } else deg += [-2, -1, -1, 1, 1, 2, 0][Math.floor(r() * 7)];
      deg = UC.clamp(deg, 3, 16);
      const oct = Math.floor(deg / 7), note = song.root + 12 * (song.melOct + oct) + scale[((deg % 7) + 7) % 7];
      out.push({ midi: note, len: cadence && step >= 8 ? 6 : 2 });
    }
  }
  return out;
}
for (const s of Object.values(SONGS)) s.melody = makeMelody(s);

class UCAudio {
  constructor() {
    this.ctx = null; this.musicVol = .7; this.sfxVol = .8; this.muted = false; this.song = null; this.songId = null;
    this.intensity = 1; this.targetIntensity = 1; this.step = 0; this.nextTime = 0; this.timer = null; this.limits = new Map();
    this.coinCombo = 0; this.coinTime = 0; this.hitCombo = 0; this.hitTime = 0; this.pendingSong = 'menu'; this.duck = 1;
  }
  unlock() {
    if (this.ctx) { if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {}); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    try { this.ctx = new AC({ latencyHint: 'interactive' }); } catch { return; }
    const c = this.ctx;
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : 1;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 4; comp.attack.value = .004; comp.release.value = .18;
    this.master.connect(comp); comp.connect(c.destination);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.musicVol * .9; this.musicBus.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.sfxVol; this.sfxBus.connect(this.master);
    // Cathedral reverb: long, dark, stereo impulse.
    this.reverb = c.createConvolver(); this.reverb.buffer = this.makeImpulse(3.4, 2.6);
    const verbOut = c.createGain(); verbOut.gain.value = .9; this.reverb.connect(verbOut); verbOut.connect(this.master);
    this.musicVerb = c.createGain(); this.musicVerb.gain.value = .32; this.musicVerb.connect(this.reverb);
    this.sfxVerb = c.createGain(); this.sfxVerb.gain.value = .2; this.sfxVerb.connect(this.reverb);
    this.musicBus.connect(this.musicVerb); this.sfxBus.connect(this.sfxVerb);
    this.noise = this.makeNoise(2);
    this.buffers = { pluck: this.makePluck(110, 2.4, .996, .6), harp: this.makePluck(220, 2.6, .998, .35), bell: this.makeBell(523.25, 3.2), musicbox: this.makeBell(1046.5, 1.6, true), glass: this.makeBell(1567.98, .9, true) };
    this.bufferRoot = { pluck: 45, harp: 57, bell: 72, musicbox: 84, glass: 91 };
    this.waves = {
      organ: c.createPeriodicWave(new Float32Array([0, 1, .6, .35, .45, 0, .25, 0, .18]), new Float32Array(9)),
      choir: c.createPeriodicWave(new Float32Array([0, 1, .35, .5, .12, .3, .08, .1, .04, .05, .02]), new Float32Array(11)),
      pad: c.createPeriodicWave(new Float32Array([0, 1, .5, .33, .25, .2, .16, .14, .12]), new Float32Array(9))
    };
    c.resume().catch(() => {});
    this.nextTime = c.currentTime + .1;
    this.timer = setInterval(() => this.tick(), 25);
    if (this.pendingSong) this.play(this.pendingSong, true);
  }
  makeNoise(sec) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  makeImpulse(sec, decay) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp = lp * .55 + (Math.random() * 2 - 1) * .45; d[i] = lp * Math.pow(1 - t, decay) * (i < c.sampleRate * .012 ? i / (c.sampleRate * .012) : 1); } }
    return b;
  }
  makePluck(freq, sec, damp, bright) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), p = Math.max(2, Math.round(sr / freq));
    const line = new Float32Array(p); let lp = 0; for (let i = 0; i < p; i++) { lp = lp * (1 - bright) + (Math.random() * 2 - 1) * bright; line[i] = lp; }
    let idx = 0; for (let i = 0; i < len; i++) { const next = (idx + 1) % p, v = line[idx]; d[i] = v; line[idx] = damp * .5 * (v + line[next]); idx = next; }
    let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] /= peak || 1;
    return b;
  }
  makeBell(freq, sec, bright) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    const parts = bright ? [[1, 1, 1.2], [2, .45, .8], [3.01, .25, .5], [4.2, .14, .3]] : [[1, 1, 2.4], [2, .55, 1.6], [2.76, .38, 1.1], [4.07, .22, .7], [5.4, .14, .5], [.5, .2, 3]];
    for (let i = 0; i < len; i++) { const t = i / sr; let v = 0; for (const [m, a, dec] of parts) v += Math.sin(2 * Math.PI * freq * m * t) * a * Math.exp(-t / dec * 1.6); d[i] = v * Math.min(1, t / .002) * .5; }
    return b;
  }
  setVolumes(music, sfx) { this.musicVol = music; this.sfxVol = sfx; if (!this.ctx) return; const t = this.ctx.currentTime; this.musicBus.gain.setTargetAtTime(music * .9 * this.duck, t, .05); this.sfxBus.gain.setTargetAtTime(sfx, t, .05); }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : 1, this.ctx.currentTime, .05); }
  setDuck(d) { this.duck = d; if (this.ctx) this.musicBus.gain.setTargetAtTime(this.musicVol * .9 * d, this.ctx.currentTime, .15); }
  setIntensity(x) { this.targetIntensity = x; }
  play(id, force) {
    this.pendingSong = id;
    if (!this.ctx) return;
    if (this.songId === id && !force) return;
    const c = this.ctx, t = c.currentTime;
    if (this.songGain) { const old = this.songGain; old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 1.1); setTimeout(() => { try { old.disconnect(); } catch {} }, 1500); }
    this.songId = id; this.song = SONGS[id]; this.step = 0; this.nextTime = t + .15;
    this.songGain = c.createGain(); this.songGain.gain.setValueAtTime(0, t); this.songGain.gain.linearRampToValueAtTime(1, t + .9); this.songGain.connect(this.musicBus);
    this.layers = {}; for (const k of ['pad', 'arp', 'bass', 'drum', 'mel']) { const g = c.createGain(); g.gain.value = 1; g.connect(this.songGain); this.layers[k] = g; }
    this.applyIntensity(true);
  }
  applyIntensity(now) {
    if (!this.layers) return; const c = this.ctx, t = c.currentTime, i = this.intensity, k = now ? .01 : .8;
    this.layers.drum.gain.setTargetAtTime(Math.max(0, (i - .3) / .7), t, k);
    this.layers.bass.gain.setTargetAtTime(.35 + .65 * i, t, k);
    this.layers.arp.gain.setTargetAtTime(.55 + .45 * i, t, k);
    this.layers.mel.gain.setTargetAtTime(.8 + .2 * i, t, k);
  }
  tick() {
    const c = this.ctx; if (!c || c.state !== 'running' || !this.song) return;
    if (Math.abs(this.intensity - this.targetIntensity) > .01) { this.intensity = this.targetIntensity; this.applyIntensity(); }
    const s = this.song, stepDur = 60 / s.bpm / 4;
    if (this.nextTime < c.currentTime - .3) this.nextTime = c.currentTime + .05;
    while (this.nextTime < c.currentTime + .14) { this.scheduleStep(this.step, this.nextTime, stepDur); this.nextTime += stepDur; this.step++; }
  }
  scheduleStep(step, at, sd) {
    const s = this.song, scale = SCALES[s.scale], bars = s.prog.length, bar = Math.floor(step / 16) % bars, beat = step % 16, cycle = Math.floor(step / 16 / bars);
    const deg = s.prog[bar], note = d => s.root + 12 * Math.floor(d / 7) + scale[((d % 7) + 7) % 7];
    const chord = [note(deg), note(deg + 2), note(deg + 4)];
    if (beat === 0) {
      if (s.pad) for (const m of chord) this.sustain(s.pad, m + 12, at, sd * 16 * .98, s.padVol, this.layers.pad);
      if (s.stabs && bar % 2 === 0) for (const m of chord) this.sustain('choir', m + 24, at, sd * 3, s.padVol * 1.3, this.layers.drum);
    }
    if (s.arp) { const idx = s.arpPat[beat]; if (idx !== null && idx !== undefined) { const m = note(deg + idx) + 12 * s.arpOct; this.sample(s.arp, m, at, s.arpVol * (beat % 4 === 0 ? 1 : .75), this.layers.arp, (beat % 2 ? .35 : -.35)); } }
    if (s.bass) { const b = s.bassPat[beat]; if (b) { const m = note(deg) - 12 + (b === 5 ? scale[4] : b === 8 ? 12 : 0); this.sample(s.bass, m, at, s.bassVol, this.layers.bass, 0, sd * 3.5); } }
    const playMel = cycle % 3 !== 2;
    if (s.mel && playMel) { const n = s.melody[(bar * 16 + beat) % s.melody.length]; if (n) { if (['organ', 'choir', 'pad'].includes(s.mel)) this.sustain(s.mel, n.midi, at, sd * n.len * 1.4, s.melVol, this.layers.mel, true); else this.sample(s.mel, n.midi, at, s.melVol * 1.4, this.layers.mel, .15); } }
    else if (s.mel && !playMel && beat % 4 === 0 && s.arp) this.sample('bell', note(deg + 4) + 24, at, s.arpVol * .4, this.layers.mel, -.2);
    if (s.drums) { const d = s.drums; for (const k of Object.keys(d)) if (d[k][beat] === 'x') this.drum(k, at, beat); }
  }
  sample(name, midi, at, vol, dest, pan = 0, maxLen) {
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(); src.buffer = this.buffers[name];
    src.playbackRate.value = Math.pow(2, (midi - this.bufferRoot[name]) / 12);
    g.gain.setValueAtTime(vol, at); if (maxLen) { g.gain.setTargetAtTime(0, at + maxLen, .05); }
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    src.connect(g); node.connect(dest); src.start(at); src.stop(at + Math.min(src.buffer.duration / src.playbackRate.value, maxLen ? maxLen + .3 : 99));
    src.onended = () => { src.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  sustain(wave, midi, at, dur, vol, dest, vibrato) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.setPeriodicWave(this.waves[wave]); o.frequency.value = mtof(midi); o.detune.value = (Math.random() - .5) * 8;
    f.type = 'lowpass'; f.frequency.value = wave === 'organ' ? 2600 : wave === 'choir' ? 1800 : 1200; f.Q.value = wave === 'choir' ? 2.2 : .7;
    const atk = wave === 'organ' ? .03 : .35, rel = wave === 'organ' ? .12 : .6;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(atk, dur * .4)); g.gain.setValueAtTime(vol, at + Math.max(atk, dur - rel)); g.gain.linearRampToValueAtTime(0, at + dur + rel * .5);
    if (vibrato || wave === 'choir') { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 5.2; lg.gain.value = 6; lfo.connect(lg); lg.connect(o.detune); lfo.start(at); lfo.stop(at + dur + rel); lfo.onended = () => { lfo.disconnect(); lg.disconnect(); }; }
    o.connect(f); f.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + rel);
    o.onended = () => { o.disconnect(); f.disconnect(); g.disconnect(); };
  }
  drum(kind, at, beat) {
    const c = this.ctx, dest = this.layers.drum;
    if (kind === 'kick') { this.tone(150, 42, .16, 'sine', .55, at, dest); this.noiseAt(.012, .12, 3000, at, dest, 'highpass'); }
    else if (kind === 'snare') { this.noiseAt(.16, .22, 1800, at, dest, 'bandpass', .8); this.tone(220, 160, .08, 'triangle', .12, at, dest); }
    else if (kind === 'clap') { for (let i = 0; i < 3; i++) this.noiseAt(.05, .12, 1400, at + i * .012, dest, 'bandpass', 1.4); }
    else if (kind === 'hat') this.noiseAt(.035, beat % 4 === 2 ? .07 : .045, 8000, at, dest, 'highpass');
    else if (kind === 'shaker') this.noiseAt(.05, .03, 6000, at, dest, 'bandpass', 2);
    else if (kind === 'tick') this.noiseAt(.015, beat % 4 === 0 ? .08 : .04, 4200, at, dest, 'bandpass', 6);
    else if (kind === 'timp') { this.tone(98, 70, .7, 'sine', .32, at, dest); this.noiseAt(.08, .05, 400, at, dest, 'lowpass'); }
  }
  tone(f0, f1, dur, type, vol, at, dest, pan = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), at + .004); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    o.connect(g); node.connect(dest); o.start(at); o.stop(at + dur + .02); o.onended = () => { o.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  noiseAt(dur, vol, freq, at, dest, type = 'bandpass', q = .8, pan = 0, sweepTo) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, at); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, at + dur); f.Q.value = q;
    g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    n.connect(f); f.connect(g); node.connect(dest); n.start(at, Math.random() * 1.5); n.stop(at + dur + .02); n.onended = () => { n.disconnect(); f.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  ping(name, midi, vol, at, pan = 0, dest) { this.sample(name, midi, at, vol, dest || this.sfxBus, pan); }
  // ------------------------------------------------------------ Sound effects
  sfx(kind, o = {}) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.muted) return;
    const t = c.currentTime, pan = o.x === undefined ? 0 : UC.clamp(o.x / 640 - 1, -.85, .85), d = this.sfxBus, rnd = (a = .05) => 1 + (Math.random() * 2 - 1) * a;
    const lim = { hit: .028, shot: .04, eshot: .06, coin: .025, tele: .12, graze: .05, land: .08, shatter: .03, burn: .15, chain: .05, block: .05, explode: .05, orbit: .1 }[kind];
    if (lim) { const last = this.limits.get(kind) ?? -9; if (t - last < lim) return; this.limits.set(kind, t); }
    switch (kind) {
      case 'grapple': for (let i = 0; i < 5; i++) this.noiseAt(.025, .07, 3200 + i * 300, t + i * .018, d, 'bandpass', 4, pan); this.noiseAt(.22, .1, 600, t, d, 'bandpass', 1, pan, 2400); break;
      case 'attach': this.ping('bell', 79 + Math.floor(Math.random() * 3) * 2, .16, t, pan); this.tone(320, 140, .07, 'triangle', .14, t, d, pan); break;
      case 'flick': this.noiseAt(.28, .2, 500, t, d, 'bandpass', 1.2, pan, 3400); this.ping('pluck', 52 + (o.power || 0) * 12, .22, t, pan); break;
      case 'land': this.tone(110, 45, .1, 'sine', .22 * (o.v || 1), t, d, pan); this.noiseAt(.08, .08 * (o.v || 1), 380, t, d, 'lowpass', .7, pan); break;
      case 'shot': {
        const m = o.mode || 'single', w = o.weapon || '';
        if (w === 'nail') { this.noiseAt(.03, .07, 5200, t, d, 'bandpass', 3, pan); this.tone(900 * rnd(), 500, .03, 'square', .025, t, d, pan); }
        else if (m === 'spread') { this.noiseAt(.14, .2, 1500, t, d, 'bandpass', .8, pan); this.tone(160, 50, .12, 'triangle', .2, t, d, pan); }
        else if (o.explode) { this.tone(140 * rnd(), 60, .14, 'triangle', .16, t, d, pan); this.noiseAt(.08, .1, 900, t, d, 'bandpass', 1, pan); }
        else if (o.chain) { this.noiseAt(.08, .09, 4200, t, d, 'highpass', 1, pan); this.tone(1400 * rnd(), 300, .07, 'sawtooth', .04, t, d, pan); }
        else if (o.pierce > 5) { this.tone(1800 * rnd(), 220, .12, 'sawtooth', .05, t, d, pan); this.noiseAt(.1, .1, 2400, t, d, 'bandpass', 1.4, pan, 600); }
        else if (m === 'lob') { this.ping('bell', 84 + Math.floor(Math.random() * 4), .07, t, pan); this.tone(300, 200, .08, 'sine', .08, t, d, pan); }
        else if (m === 'return') { this.noiseAt(.2, .07, 900, t, d, 'bandpass', 3, pan, 2200); }
        else if (o.homing) { this.tone(900 * rnd(), 1400, .08, 'sine', .05, t, d, pan); }
        else { this.tone(760 * rnd(.08), 260, .06, 'square', .035, t, d, pan); this.noiseAt(.04, .06, 2600, t, d, 'bandpass', 1.5, pan); this.ping('glass', 79 + Math.floor(Math.random() * 5), .025, t, pan); }
        break;
      }
      case 'nova': this.tone(220, 880, .25, 'sine', .14, t, d, pan); this.ping('bell', 76, .12, t, pan); this.noiseAt(.3, .08, 1200, t, d, 'bandpass', 1, pan, 4000); break;
      case 'orbit': this.ping('glass', 86 + Math.floor(Math.random() * 6), .05, t, pan); this.tone(180, 90, .06, 'triangle', .1, t, d, pan); break;
      case 'hit': {
        if (t - this.hitTime > .6) this.hitCombo = 0; this.hitTime = t; this.hitCombo = Math.min(this.hitCombo + 1, 14);
        this.noiseAt(.035, .12, 2400 + this.hitCombo * 60, t, d, 'bandpass', 1.2, pan); this.tone(520 + this.hitCombo * 18, 180, .045, 'triangle', .07, t, d, pan); break;
      }
      case 'crit': this.ping('glass', 88 + Math.floor(Math.random() * 3), .14, t, pan); this.noiseAt(.06, .16, 3400, t, d, 'bandpass', 1.6, pan); this.tone(1200, 400, .06, 'square', .04, t, d, pan); break;
      case 'block': this.ping('bell', 88, .06, t, pan); this.noiseAt(.04, .08, 5000, t, d, 'highpass', 1, pan); break;
      case 'shatter': {
        const big = o.big ? 1.6 : 1, penta = [0, 2, 4, 7, 9];
        this.tone(160, 40, .18 * big, 'sine', .26 * big, t, d, pan); this.noiseAt(.16 * big, .22, 3200, t, d, 'highpass', .8, pan);
        for (let i = 0; i < (o.big ? 9 : 5); i++) this.ping('glass', 84 + penta[Math.floor(Math.random() * 5)] + 12 * Math.floor(Math.random() * 2), .06 + Math.random() * .05, t + .01 + Math.random() * .12 * big, pan + (Math.random() - .5) * .4);
        break;
      }
      case 'coin': {
        if (t - this.coinTime > .45) this.coinCombo = 0; this.coinTime = t;
        const penta = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24], m = 79 + penta[Math.min(this.coinCombo, penta.length - 1)]; this.coinCombo++;
        this.ping('musicbox', m, .09, t, pan); this.ping('glass', m + 12, .03, t + .02, pan); break;
      }
      case 'graze': this.ping('glass', 93 + Math.floor(Math.random() * 3), .09, t, pan); this.noiseAt(.08, .05, 7000, t, d, 'highpass', 1, pan); break;
      case 'eshot': this.tone(o.low ? 140 : 300 * rnd(), o.low ? 60 : 120, .1, 'triangle', .07, t, d, pan); this.noiseAt(.06, .05, 900, t, d, 'bandpass', 1, pan); break;
      case 'tele': this.tone(o.high ? 900 : 500, o.high ? 1700 : 1100, .22, 'sine', .035, t, d, pan); break;
      case 'beam': this.tone(90, 60, .35, 'sawtooth', .1, t, d, pan); this.noiseAt(.35, .14, 1800, t, d, 'bandpass', 2, pan); break;
      case 'lunge': this.noiseAt(.18, .1, 700, t, d, 'bandpass', 1, pan, 1800); break;
      case 'explode': this.tone(90, 28, .5, 'sine', .4, t, d, pan); this.noiseAt(.45, .32, 900, t, d, 'lowpass', .7, pan, 200); this.noiseAt(.12, .12, 3000, t, d, 'highpass', .6, pan); break;
      case 'burn': this.noiseAt(.12, .05, 1300, t, d, 'bandpass', 2, pan); break;
      case 'chain': this.noiseAt(.1, .08, 5000, t, d, 'highpass', .8, pan); this.tone(2200, 800, .06, 'sawtooth', .025, t, d, pan); break;
      case 'hurt': this.tone(180, 50, .28, 'sawtooth', .16, t, d); this.noiseAt(.22, .28, 700, t, d, 'lowpass', .7); this.tone(233, 220, .3, 'triangle', .07, t, d); this.tone(247, 240, .3, 'triangle', .07, t, d); break;
      case 'ward': this.ping('bell', 72, .2, t); this.ping('glass', 91, .1, t + .03); this.noiseAt(.2, .15, 4000, t, d, 'highpass', .8); break;
      case 'heal': [72, 76, 79].forEach((m, i) => this.ping('musicbox', m, .06, t + i * .06)); break;
      case 'chest': this.noiseAt(.3, .14, 400, t, d, 'lowpass', 1, pan); [67, 71, 74, 79].forEach((m, i) => this.ping('bell', m, .1, t + .12 + i * .07, pan)); break;
      case 'pick': [72, 79, 84].forEach((m, i) => this.ping('bell', m, .1, t + i * .05)); this.sustain('choir', 60, t, .6, .05, d); this.sustain('choir', 67, t, .6, .04, d); break;
      case 'relic': [60, 64, 67, 72].forEach(m => this.sustain('choir', m, t, 1.2, .045, d)); [79, 84, 88, 91].forEach((m, i) => this.ping('bell', m, .08, t + i * .08)); break;
      case 'legend': [57, 64, 69, 73, 76].forEach(m => this.sustain('choir', m, t, 1.8, .045, d)); [81, 85, 88, 93].forEach((m, i) => this.ping('bell', m, .1, t + i * .1)); this.tone(55, 55, 1.2, 'sine', .15, t, d); break;
      case 'clear': [50, 57, 62, 66, 69].forEach(m => this.sustain('organ', m, t, 1.4, .05, d)); [86, 81, 78, 74].forEach((m, i) => this.ping('musicbox', m, .07, t + .1 + i * .09)); break;
      case 'door': this.noiseAt(.6, .12, 300, t, d, 'lowpass', 1, pan, 120); this.ping('bell', 64, .1, t + .25, pan); break;
      case 'descend': this.tone(220, 55, 1, 'sine', .22, t, d); this.noiseAt(.8, .1, 900, t, d, 'bandpass', 1, 0, 150); this.ping('bell', 62, .1, t + .2); break;
      case 'roar': this.tone(110, 38, 1.4, 'sawtooth', .22, t, d); this.tone(116, 41, 1.4, 'sawtooth', .18, t, d); this.noiseAt(1.2, .25, 500, t, d, 'lowpass', 1.5, 0, 120); this.drumTo('timp', t, d); this.drumTo('timp', t + .45, d); break;
      case 'bosskill': this.sfx('shatter', { big: true, x: o.x }); this.tone(70, 25, 1.6, 'sine', .5, t, d); [45, 52, 57, 61, 64].forEach(m => this.sustain('choir', m + 12, t + .2, 2.4, .05, d)); break;
      case 'death': [57, 56, 53, 50, 45].forEach((m, i) => this.sustain('organ', m, t + i * .28, .9, .06, d)); this.noiseAt(1.4, .12, 600, t, d, 'lowpass', 1, 0, 100); break;
      case 'victory': [62, 66, 69, 74, 78, 81].forEach((m, i) => this.sustain('organ', m, t + i * .05, 2.4, .045, d)); [86, 90, 93, 98].forEach((m, i) => this.ping('bell', m, .1, t + .3 + i * .12)); break;
      case 'buy': this.ping('musicbox', 84, .1, t); this.ping('musicbox', 91, .08, t + .07); this.noiseAt(.08, .05, 6000, t, d, 'highpass'); break;
      case 'deny': this.tone(180, 140, .12, 'triangle', .14, t, d); this.tone(150, 110, .14, 'triangle', .12, t + .1, d); break;
      case 'hover': this.ping('glass', 98, .025, t); break;
      case 'click': this.ping('bell', 84, .06, t); this.tone(600, 300, .04, 'triangle', .05, t, d); break;
      case 'heartbeat': this.tone(70, 45, .14, 'sine', .3, t, d); this.tone(66, 42, .14, 'sine', .22, t + .2, d); break;
      case 'revive': [60, 67, 72, 76, 79, 84].forEach((m, i) => this.ping('bell', m, .1, t + i * .07)); this.sustain('choir', 72, t, 1.5, .06, d); break;
      case 'splash': this.noiseAt(.3, .14, 1200, t, d, 'bandpass', .8, pan, 300); break;
      case 'boing': this.tone(180, 520, .22, 'sine', .2, t, d, pan); this.ping('pluck', 64, .14, t, pan); break;
      case 'mine': this.tone(1200, 1200, .05, 'square', .03, t, d, pan); break;
      case 'warn': this.tone(880, 880, .08, 'square', .04, t, d); this.tone(880, 880, .08, 'square', .04, t + .14, d); break;
    }
  }
  drumTo(kind, at, dest) { if (kind === 'timp') { this.tone(98, 60, .9, 'sine', .4, at, dest); this.noiseAt(.1, .06, 400, at, dest, 'lowpass'); } }
}
UC.Audio = UCAudio;
UC.SONGS = SONGS;
})();
