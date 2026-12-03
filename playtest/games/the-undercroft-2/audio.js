/* The Undercroft 2 — original procedural score and sound design, voiced low and soft. Everything is synthesised at runtime. */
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
// Voice every song low and soft: arpeggios and melodies sit an octave down, music boxes become harps, nothing bright on top.
for (const s of Object.values(SONGS)) {
  s.arpOct = 0; s.melOct = Math.max(0, s.melOct - 1);
  if (s.arp === 'musicbox') s.arp = 'harp';
  s.arpVol *= .8; s.melVol *= .85; s.padVol *= .9; s.bassVol *= .85;
}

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
    // Everything passes through a dark master: a gentle low-pass and a soft compressor, so nothing can get shrill or spiky.
    this.master = c.createGain(); this.master.gain.value = this.muted ? 0 : .85;
    const tone = c.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 3800; tone.Q.value = .5;
    const shelf = c.createBiquadFilter(); shelf.type = 'highshelf'; shelf.frequency.value = 2000; shelf.gain.value = -6;
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -22; comp.knee.value = 18; comp.ratio.value = 3; comp.attack.value = .012; comp.release.value = .3;
    this.master.connect(tone); tone.connect(shelf); shelf.connect(comp); comp.connect(c.destination);
    this.musicBus = c.createGain(); this.musicBus.gain.value = this.musicVol * .9;
    const musicLp = c.createBiquadFilter(); musicLp.type = 'lowpass'; musicLp.frequency.value = 2800; musicLp.Q.value = .4;
    this.musicBus.connect(musicLp); musicLp.connect(this.master);
    this.sfxBus = c.createGain(); this.sfxBus.gain.value = this.sfxVol * .8;
    const sfxLp = c.createBiquadFilter(); sfxLp.type = 'lowpass'; sfxLp.frequency.value = 2400; sfxLp.Q.value = .4;
    this.sfxBus.connect(sfxLp); sfxLp.connect(this.master);
    // Crypt reverb: long, dark, stereo impulse.
    this.reverb = c.createConvolver(); this.reverb.buffer = this.makeImpulse(3.8, 2.4);
    const verbOut = c.createGain(); verbOut.gain.value = .8; const verbLp = c.createBiquadFilter(); verbLp.type = 'lowpass'; verbLp.frequency.value = 1600;
    this.reverb.connect(verbLp); verbLp.connect(verbOut); verbOut.connect(this.master);
    this.musicVerb = c.createGain(); this.musicVerb.gain.value = .34; this.musicVerb.connect(this.reverb);
    this.sfxVerb = c.createGain(); this.sfxVerb.gain.value = .22; this.sfxVerb.connect(this.reverb);
    musicLp.connect(this.musicVerb); sfxLp.connect(this.sfxVerb);
    this.noise = this.makeNoise(2);
    this.buffers = { pluck: this.makePluck(110, 2.4, .995, .32), harp: this.makePluck(220, 2.6, .997, .22), bell: this.makeBell(261.63, 3.4, 'dark'), musicbox: this.makeBell(523.25, 1.8, 'chime'), glass: this.makeBell(659.26, 1.1, 'soft') };
    this.bufferRoot = { pluck: 45, harp: 57, bell: 60, musicbox: 72, glass: 76 };
    this.waves = {
      organ: c.createPeriodicWave(new Float32Array([0, 1, .45, .22, .2, 0, .08, 0, .04]), new Float32Array(9)),
      choir: c.createPeriodicWave(new Float32Array([0, 1, .3, .32, .08, .12, .03, .03]), new Float32Array(8)),
      pad: c.createPeriodicWave(new Float32Array([0, 1, .35, .18, .1, .06, .03]), new Float32Array(7))
    };
    c.resume().catch(() => {});
    this.nextTime = c.currentTime + .1;
    this.timer = setInterval(() => this.tick(), 25);
    if (this.pendingSong) this.play(this.pendingSong, true);
  }
  makeNoise(sec) { const c = this.ctx, b = c.createBuffer(1, c.sampleRate * sec, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; }
  makeImpulse(sec, decay) {
    const c = this.ctx, len = Math.floor(c.sampleRate * sec), b = c.createBuffer(2, len, c.sampleRate);
    for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let lp = 0; for (let i = 0; i < len; i++) { const t = i / len; lp = lp * .82 + (Math.random() * 2 - 1) * .18; d[i] = lp * 2.2 * Math.pow(1 - t, decay) * (i < c.sampleRate * .02 ? i / (c.sampleRate * .02) : 1); } }
    return b;
  }
  makePluck(freq, sec, damp, bright) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec), b = c.createBuffer(1, len, sr), d = b.getChannelData(0), p = Math.max(2, Math.round(sr / freq));
    const line = new Float32Array(p); let lp = 0; for (let i = 0; i < p; i++) { lp = lp * (1 - bright) + (Math.random() * 2 - 1) * bright; line[i] = lp; }
    let idx = 0; for (let i = 0; i < len; i++) { const next = (idx + 1) % p, v = line[idx]; d[i] = v; line[idx] = damp * .5 * (v + line[next]); idx = next; }
    let peak = 0; for (let i = 0; i < len; i++) peak = Math.max(peak, Math.abs(d[i])); for (let i = 0; i < len; i++) d[i] = d[i] / (peak || 1) * Math.min(1, i / (sr * .003));
    return b;
  }
  makeBell(freq, sec, kind) {
    const c = this.ctx, sr = c.sampleRate, len = Math.floor(sr * sec), b = c.createBuffer(1, len, sr), d = b.getChannelData(0);
    const parts = kind === 'chime' ? [[1, 1, 1.4], [2, .18, .6], [3.01, .05, .35]] : kind === 'soft' ? [[1, 1, .9], [2.01, .12, .4]] : [[1, 1, 2.6], [2, .32, 1.5], [2.76, .16, .9], [4.07, .06, .5], [.5, .34, 3.2]];
    for (let i = 0; i < len; i++) { const t = i / sr; let v = 0; for (const [m, a, dec] of parts) v += Math.sin(2 * Math.PI * freq * m * t) * a * Math.exp(-t / dec * 1.6); d[i] = v * Math.min(1, t / .008) * .5; }
    return b;
  }
  setVolumes(music, sfx) { this.musicVol = music; this.sfxVol = sfx; if (!this.ctx) return; const t = this.ctx.currentTime; this.musicBus.gain.setTargetAtTime(music * .9 * this.duck, t, .05); this.sfxBus.gain.setTargetAtTime(sfx * .8, t, .05); }
  setMuted(m) { this.muted = m; if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : .85, this.ctx.currentTime, .05); }
  setDuck(d) { this.duck = d; if (this.ctx) this.musicBus.gain.setTargetAtTime(this.musicVol * .9 * d, this.ctx.currentTime, .15); }
  setIntensity(x) { this.targetIntensity = x; }
  play(id, force) {
    this.pendingSong = id;
    if (!this.ctx) return;
    if (this.songId === id && !force) return;
    const c = this.ctx, t = c.currentTime;
    if (this.songGain) { const old = this.songGain; old.gain.cancelScheduledValues(t); old.gain.setValueAtTime(old.gain.value, t); old.gain.linearRampToValueAtTime(0, t + 1.6); setTimeout(() => { try { old.disconnect(); } catch {} }, 2000); }
    this.songId = id; this.song = SONGS[id]; this.step = 0; this.nextTime = t + .15;
    this.songGain = c.createGain(); this.songGain.gain.setValueAtTime(0, t); this.songGain.gain.linearRampToValueAtTime(1, t + 1.4); this.songGain.connect(this.musicBus);
    this.layers = {}; for (const k of ['pad', 'arp', 'bass', 'drum', 'mel']) { const g = c.createGain(); g.gain.value = 1; g.connect(this.songGain); this.layers[k] = g; }
    this.applyIntensity(true);
  }
  applyIntensity(now) {
    if (!this.layers) return; const c = this.ctx, t = c.currentTime, i = this.intensity, k = now ? .01 : .8;
    this.layers.drum.gain.setTargetAtTime(Math.max(0, (i - .3) / .7) * .85, t, k);
    this.layers.bass.gain.setTargetAtTime(.45 + .55 * i, t, k);
    this.layers.arp.gain.setTargetAtTime(.5 + .4 * i, t, k);
    this.layers.mel.gain.setTargetAtTime(.75 + .2 * i, t, k);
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
      if (s.pad) this.sustain('pad', chord[0] - 12, at, sd * 16 * .98, s.padVol * .9, this.layers.pad);
      if (s.stabs && bar % 2 === 0) for (const m of chord) this.sustain('choir', m + 12, at, sd * 3, s.padVol * 1.1, this.layers.drum);
    }
    if (s.arp) { const idx = s.arpPat[beat]; if (idx !== null && idx !== undefined) { const m = note(deg + idx) + 12 * s.arpOct; this.sample(s.arp, m, at, s.arpVol * (beat % 4 === 0 ? 1 : .7), this.layers.arp, (beat % 2 ? .3 : -.3)); } }
    if (s.bass) { const b = s.bassPat[beat]; if (b) { const m = note(deg) - 12 + (b === 5 ? scale[4] : b === 8 ? 12 : 0); this.sample(s.bass, m, at, s.bassVol, this.layers.bass, 0, sd * 3.5); this.tone(mtof(m), mtof(m), sd * 3, 'sine', s.bassVol * .5, at, this.layers.bass); } }
    const playMel = cycle % 3 !== 2;
    if (s.mel && playMel) { const n = s.melody[(bar * 16 + beat) % s.melody.length]; if (n) { if (['organ', 'choir', 'pad'].includes(s.mel)) this.sustain(s.mel, n.midi, at, sd * n.len * 1.4, s.melVol, this.layers.mel, true); else this.sample(s.mel, n.midi, at, s.melVol * 1.3, this.layers.mel, .15); } }
    else if (s.mel && !playMel && beat % 4 === 0 && s.arp) this.sample('bell', note(deg + 4) + 12, at, s.arpVol * .35, this.layers.mel, -.2);
    if (s.drums) { const d = s.drums; for (const k of Object.keys(d)) if (d[k][beat] === 'x') this.drum(k, at, beat); }
  }
  sample(name, midi, at, vol, dest, pan = 0, maxLen) {
    const c = this.ctx, src = c.createBufferSource(), g = c.createGain(); src.buffer = this.buffers[name];
    src.playbackRate.value = Math.pow(2, (midi - this.bufferRoot[name]) / 12);
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .006); if (maxLen) { g.gain.setTargetAtTime(0, at + maxLen, .06); }
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    src.connect(g); node.connect(dest); src.start(at); src.stop(at + Math.min(src.buffer.duration / src.playbackRate.value, maxLen ? maxLen + .4 : 99));
    src.onended = () => { src.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  sustain(wave, midi, at, dur, vol, dest, vibrato) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.setPeriodicWave(this.waves[wave]); o.frequency.value = mtof(midi); o.detune.value = (Math.random() - .5) * 8;
    f.type = 'lowpass'; f.frequency.value = wave === 'organ' ? 1500 : wave === 'choir' ? 1100 : 850; f.Q.value = wave === 'choir' ? 1.2 : .5;
    const atk = wave === 'organ' ? .06 : .45, rel = wave === 'organ' ? .25 : .8;
    g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + Math.min(atk, dur * .4)); g.gain.setValueAtTime(vol, at + Math.max(atk, dur - rel)); g.gain.linearRampToValueAtTime(0, at + dur + rel * .5);
    if (vibrato || wave === 'choir') { const lfo = c.createOscillator(), lg = c.createGain(); lfo.frequency.value = 4.6; lg.gain.value = 5; lfo.connect(lg); lg.connect(o.detune); lfo.start(at); lfo.stop(at + dur + rel); lfo.onended = () => { lfo.disconnect(); lg.disconnect(); }; }
    o.connect(f); f.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + rel);
    o.onended = () => { o.disconnect(); f.disconnect(); g.disconnect(); };
  }
  // Drums are felt more than heard: low thumps, muffled snares, and only the faintest brushed hats.
  drum(kind, at, beat) {
    const dest = this.layers.drum;
    if (kind === 'kick') { this.tone(95, 38, .22, 'sine', .42, at, dest); this.noiseAt(.03, .05, 180, at, dest, 'lowpass', .7); }
    else if (kind === 'snare') { this.noiseAt(.18, .09, 650, at, dest, 'bandpass', .6); this.tone(150, 95, .1, 'sine', .1, at, dest); }
    else if (kind === 'clap') { for (let i = 0; i < 2; i++) this.noiseAt(.06, .04, 800, at + i * .014, dest, 'bandpass', .9); }
    else if (kind === 'hat') this.noiseAt(.03, beat % 4 === 2 ? .014 : .009, 2200, at, dest, 'bandpass', .8);
    else if (kind === 'shaker') this.noiseAt(.05, .008, 1600, at, dest, 'bandpass', 1);
    else if (kind === 'tick') this.tone(520, 380, .025, 'triangle', beat % 4 === 0 ? .03 : .015, at, dest);
    else if (kind === 'timp') { this.tone(73, 46, .9, 'sine', .3, at, dest); this.noiseAt(.1, .04, 250, at, dest, 'lowpass'); }
  }
  // Square and saw waves are always filtered so they growl instead of buzz.
  tone(f0, f1, dur, type, vol, at, dest, pan = 0) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type;
    o.frequency.setValueAtTime(Math.max(20, f0), at); o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + dur);
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), at + Math.min(.012, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    let src = o, f = null; if (type === 'sawtooth' || type === 'square') { f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = Math.min(900, Math.max(f0, f1) * 2.5); f.Q.value = .5; o.connect(f); src = f; }
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    src.connect(g); node.connect(dest); o.start(at); o.stop(at + dur + .02); o.onended = () => { o.disconnect(); f?.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  noiseAt(dur, vol, freq, at, dest, type = 'bandpass', q = .8, pan = 0, sweepTo) {
    const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    n.buffer = this.noise; f.type = type; f.frequency.setValueAtTime(freq, at); if (sweepTo) f.frequency.exponentialRampToValueAtTime(sweepTo, at + dur); f.Q.value = q;
    g.gain.setValueAtTime(.0001, at); g.gain.exponentialRampToValueAtTime(Math.max(.0002, vol), at + Math.min(.01, dur * .3)); g.gain.exponentialRampToValueAtTime(.0001, at + dur);
    let node = g; if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); node = p; }
    n.connect(f); f.connect(g); node.connect(dest); n.start(at, Math.random() * 1.5); n.stop(at + dur + .02); n.onended = () => { n.disconnect(); f.disconnect(); g.disconnect(); if (node !== g) node.disconnect(); };
  }
  ping(name, midi, vol, at, pan = 0, dest) { this.sample(name, midi, at, vol, dest || this.sfxBus, pan); }
  // ------------------------------------------------------------ Sound effects: low, rounded and quiet. Thuds, murmurs and low bells.
  sfx(kind, o = {}) {
    const c = this.ctx; if (!c || c.state !== 'running' || this.muted) return;
    const t = c.currentTime, pan = o.x === undefined ? 0 : UC.clamp(o.x / 640 - 1, -.7, .7), d = this.sfxBus, rnd = (a = .05) => 1 + (Math.random() * 2 - 1) * a;
    const lim = { hit: .045, shot: .06, eshot: .08, coin: .035, tele: .15, graze: .08, land: .1, shatter: .05, burn: .2, chain: .08, block: .08, explode: .08, orbit: .14, hover: .06, crit: .06 }[kind];
    if (lim) { const last = this.limits.get(kind) ?? -9; if (t - last < lim) return; this.limits.set(kind, t); }
    switch (kind) {
      case 'grapple': for (let i = 0; i < 3; i++) this.noiseAt(.03, .02, 1000 + i * 120, t + i * .03, d, 'bandpass', 2, pan); this.noiseAt(.24, .05, 260, t, d, 'bandpass', .9, pan, 700); break;
      case 'attach': this.ping('bell', 55 + Math.floor(Math.random() * 3) * 2, .09, t, pan); this.tone(160, 85, .1, 'sine', .1, t, d, pan); break;
      case 'flick': this.noiseAt(.28, .07, 240, t, d, 'bandpass', .8, pan, 800); this.ping('pluck', 40 + (o.power || 0) * 7, .14, t, pan); break;
      case 'land': this.tone(80, 36, .14, 'sine', .18 * (o.v || 1), t, d, pan); this.noiseAt(.09, .05 * (o.v || 1), 220, t, d, 'lowpass', .6, pan); break;
      case 'shot': {
        const m = o.mode || 'single', w = o.weapon || '';
        if (w === 'nail') { this.noiseAt(.04, .025, 1100, t, d, 'bandpass', 1.5, pan); this.tone(240 * rnd(), 150, .04, 'triangle', .02, t, d, pan); }
        else if (m === 'spread') { this.noiseAt(.16, .07, 500, t, d, 'bandpass', .7, pan); this.tone(110, 42, .14, 'sine', .13, t, d, pan); }
        else if (o.explode) { this.tone(95 * rnd(), 42, .16, 'sine', .11, t, d, pan); this.noiseAt(.1, .05, 450, t, d, 'bandpass', .8, pan); }
        else if (o.chain) { this.noiseAt(.08, .035, 1100, t, d, 'bandpass', 1, pan); this.tone(380 * rnd(), 190, .07, 'triangle', .02, t, d, pan); }
        else if (o.pierce > 5) { this.tone(300 * rnd(), 85, .14, 'triangle', .05, t, d, pan); this.noiseAt(.12, .05, 800, t, d, 'bandpass', 1, pan, 260); }
        else if (m === 'lob') { this.ping('bell', 60 + Math.floor(Math.random() * 4), .045, t, pan); this.tone(150, 100, .09, 'sine', .05, t, d, pan); }
        else if (m === 'return') { this.noiseAt(.22, .04, 380, t, d, 'bandpass', 2, pan, 850); }
        else if (o.homing) { this.tone(280 * rnd(), 400, .09, 'sine', .03, t, d, pan); }
        else { this.tone(280 * rnd(.08), 130, .07, 'triangle', .028, t, d, pan); this.noiseAt(.05, .025, 800, t, d, 'bandpass', 1, pan); }
        break;
      }
      case 'nova': this.tone(110, 210, .3, 'sine', .1, t, d, pan); this.ping('bell', 52, .08, t, pan); this.noiseAt(.32, .04, 380, t, d, 'bandpass', .9, pan, 900); break;
      case 'orbit': this.ping('glass', 69 + Math.floor(Math.random() * 4), .025, t, pan); this.tone(100, 60, .07, 'triangle', .05, t, d, pan); break;
      case 'hit': {
        if (t - this.hitTime > .6) this.hitCombo = 0; this.hitTime = t; this.hitCombo = Math.min(this.hitCombo + 1, 14);
        this.noiseAt(.05, .05, 600 + this.hitCombo * 18, t, d, 'bandpass', .9, pan); this.tone(200 + this.hitCombo * 5, 100, .06, 'triangle', .045, t, d, pan); break;
      }
      case 'crit': this.ping('glass', 71 + Math.floor(Math.random() * 3), .06, t, pan); this.noiseAt(.07, .06, 1000, t, d, 'bandpass', 1, pan); this.tone(260, 130, .08, 'triangle', .04, t, d, pan); break;
      case 'block': this.ping('bell', 64, .045, t, pan); this.noiseAt(.05, .03, 1400, t, d, 'bandpass', 1, pan); break;
      case 'shatter': {
        const big = o.big ? 1.6 : 1, penta = [0, 2, 4, 7, 9];
        this.tone(110, 34, .24 * big, 'sine', .22 * big, t, d, pan); this.noiseAt(.2 * big, .09, 1200, t, d, 'lowpass', .6, pan, 300);
        for (let i = 0; i < (o.big ? 7 : 4); i++) this.ping('glass', 62 + penta[Math.floor(Math.random() * 5)] + 12 * Math.floor(Math.random() * 2), .03 + Math.random() * .025, t + .01 + Math.random() * .14 * big, pan + (Math.random() - .5) * .3);
        break;
      }
      case 'coin': {
        if (t - this.coinTime > .45) this.coinCombo = 0; this.coinTime = t;
        const penta = [0, 2, 4, 7, 9, 12, 14, 16], m = 64 + penta[Math.min(this.coinCombo, penta.length - 1)]; this.coinCombo++;
        this.ping('musicbox', m, .05, t, pan); break;
      }
      case 'graze': this.ping('glass', 74 + Math.floor(Math.random() * 3), .04, t, pan); this.noiseAt(.09, .02, 1500, t, d, 'bandpass', 1, pan); break;
      case 'eshot': this.tone(o.low ? 85 : 170 * rnd(), o.low ? 40 : 85, .12, 'triangle', .045, t, d, pan); this.noiseAt(.07, .025, 450, t, d, 'bandpass', .8, pan); break;
      case 'tele': this.tone(o.high ? 330 : 220, o.high ? 520 : 330, .26, 'sine', .025, t, d, pan); break;
      case 'beam': this.tone(70, 48, .4, 'sawtooth', .09, t, d, pan); this.noiseAt(.38, .06, 600, t, d, 'bandpass', 1.5, pan); break;
      case 'lunge': this.noiseAt(.2, .05, 320, t, d, 'bandpass', .9, pan, 750); break;
      case 'explode': this.tone(70, 24, .6, 'sine', .34, t, d, pan); this.noiseAt(.5, .2, 600, t, d, 'lowpass', .6, pan, 140); break;
      case 'burn': this.noiseAt(.14, .025, 550, t, d, 'bandpass', 1.2, pan); break;
      case 'chain': this.noiseAt(.1, .035, 1200, t, d, 'bandpass', .9, pan); this.tone(460, 230, .07, 'triangle', .02, t, d, pan); break;
      case 'hurt': this.tone(140, 45, .32, 'triangle', .15, t, d); this.noiseAt(.26, .15, 480, t, d, 'lowpass', .6); this.tone(117, 110, .34, 'sine', .05, t, d); this.tone(124, 116, .34, 'sine', .05, t, d); break;
      case 'ward': this.ping('bell', 60, .12, t); this.ping('glass', 76, .04, t + .04); this.noiseAt(.24, .04, 1200, t, d, 'bandpass', .8); break;
      case 'heal': [60, 64, 67].forEach((m, i) => this.ping('musicbox', m, .045, t + i * .08)); break;
      case 'chest': this.noiseAt(.34, .1, 260, t, d, 'lowpass', .8, pan); [55, 59, 62, 67].forEach((m, i) => this.ping('bell', m, .07, t + .12 + i * .08, pan)); break;
      case 'pick': [60, 67, 72].forEach((m, i) => this.ping('bell', m, .07, t + i * .06)); this.sustain('choir', 48, t, .7, .045, d); this.sustain('choir', 55, t, .7, .035, d); break;
      case 'relic': [48, 52, 55, 60].forEach(m => this.sustain('choir', m, t, 1.3, .04, d)); [67, 72, 76, 79].forEach((m, i) => this.ping('bell', m, .055, t + i * .09)); break;
      case 'legend': [45, 52, 57, 61, 64].forEach(m => this.sustain('choir', m, t, 1.9, .04, d)); [69, 73, 76, 81].forEach((m, i) => this.ping('bell', m, .065, t + i * .11)); this.tone(55, 55, 1.3, 'sine', .13, t, d); break;
      case 'clear': [38, 45, 50, 54, 57].forEach(m => this.sustain('organ', m, t, 1.6, .042, d)); [74, 69, 66, 62].forEach((m, i) => this.ping('musicbox', m, .045, t + .12 + i * .1)); break;
      case 'door': this.noiseAt(.7, .1, 220, t, d, 'lowpass', .8, pan, 90); this.ping('bell', 52, .08, t + .25, pan); break;
      case 'descend': this.tone(160, 45, 1.1, 'sine', .18, t, d); this.noiseAt(.9, .06, 500, t, d, 'bandpass', .8, 0, 120); this.ping('bell', 50, .08, t + .2); break;
      case 'roar': this.tone(90, 32, 1.5, 'sawtooth', .18, t, d); this.tone(95, 34, 1.5, 'sawtooth', .13, t, d); this.noiseAt(1.3, .16, 380, t, d, 'lowpass', .9, 0, 100); this.drumTo('timp', t, d); this.drumTo('timp', t + .45, d); break;
      case 'bosskill': this.sfx('shatter', { big: true, x: o.x }); this.tone(60, 22, 1.8, 'sine', .4, t, d); [45, 52, 57, 61, 64].forEach(m => this.sustain('choir', m, t + .2, 2.6, .042, d)); break;
      case 'death': [45, 44, 41, 38, 33].forEach((m, i) => this.sustain('organ', m, t + i * .3, 1, .055, d)); this.noiseAt(1.5, .08, 400, t, d, 'lowpass', .8, 0, 80); break;
      case 'victory': [50, 54, 57, 62, 66, 69].forEach((m, i) => this.sustain('organ', m, t + i * .06, 2.6, .04, d)); [74, 78, 81, 86].forEach((m, i) => this.ping('bell', m, .065, t + .3 + i * .14)); break;
      case 'buy': this.ping('musicbox', 67, .06, t); this.ping('musicbox', 74, .045, t + .08); break;
      case 'deny': this.tone(130, 100, .14, 'triangle', .09, t, d); this.tone(110, 80, .16, 'triangle', .08, t + .11, d); break;
      case 'hover': this.ping('glass', 72, .01, t); break;
      case 'click': this.ping('bell', 64, .04, t); this.tone(260, 140, .05, 'triangle', .03, t, d); break;
      case 'heartbeat': this.tone(62, 40, .16, 'sine', .26, t, d); this.tone(58, 38, .16, 'sine', .19, t + .2, d); break;
      case 'revive': [48, 55, 60, 64, 67, 72].forEach((m, i) => this.ping('bell', m, .065, t + i * .08)); this.sustain('choir', 60, t, 1.6, .05, d); break;
      case 'splash': this.noiseAt(.34, .08, 550, t, d, 'bandpass', .7, pan, 180); break;
      case 'boing': this.tone(110, 260, .24, 'sine', .14, t, d, pan); this.ping('pluck', 52, .1, t, pan); break;
      case 'mine': this.tone(440, 440, .06, 'triangle', .02, t, d, pan); break;
      case 'warn': this.tone(330, 330, .1, 'triangle', .03, t, d); this.tone(330, 330, .1, 'triangle', .03, t + .16, d); break;
    }
  }
  drumTo(kind, at, dest) { if (kind === 'timp') { this.tone(73, 44, 1, 'sine', .32, at, dest); this.noiseAt(.12, .04, 250, at, dest, 'lowpass'); } }
}
UC.Audio = UCAudio;
UC.SONGS = SONGS;
})();
