// All sound is synthesised here: no audio files. Taps climb a scale as you keep a streak going.
let ctx, master, sfxBus, musicBus, noiseBuf, verb; const vol = {sfx: .7, music: .4};
const SCALE = [0, 2, 4, 7, 9], note = (deg, base = 60) => 440 * 2 ** ((base + Math.floor(deg / 5) * 12 + SCALE[((deg % 5) + 5) % 5] - 69) / 12);
export function wake() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; } const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ctx = new AC();
  const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 5; comp.connect(ctx.destination); master = ctx.createGain(); master.gain.value = .85; master.connect(comp); sfxBus = ctx.createGain(); musicBus = ctx.createGain(); sfxBus.connect(master); musicBus.connect(master);
  noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  verb = ctx.createConvolver(); const len = ctx.sampleRate * 1.9, ir = ctx.createBuffer(2, len, ctx.sampleRate); for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); for (let i = 0; i < len; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; } verb.buffer = ir; const vg = ctx.createGain(); vg.gain.value = .32; verb.connect(vg); vg.connect(master); setVolume(vol); nextBar = ctx.currentTime + .2;
}
export function setVolume(v) { Object.assign(vol, v); if (!ctx) return; sfxBus.gain.setTargetAtTime(vol.sfx ** 1.5, ctx.currentTime, .03); musicBus.gain.setTargetAtTime(vol.music ** 1.5 * .8, ctx.currentTime, .1); }
export const hush = on => { if (ctx) on ? ctx.suspend() : ctx.resume(); };
function tone(f, at = 0, d = .12, {type = 'sine', g = .2, to = f, a = .003, wet = 0, bus = sfxBus} = {}) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + at, o = ctx.createOscillator(), v = ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0004, t + d); o.connect(v); v.connect(bus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; v.connect(w); w.connect(verb); } o.start(t); o.stop(t + d + .02);
}
function hiss(at = 0, d = .1, {g = .15, f = 2000, to = f, q = 1, type = 'bandpass', wet = 0, a = .002, bus = sfxBus} = {}) {
  if (!ctx || ctx.state !== 'running') return; const t = ctx.currentTime + at, s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), v = ctx.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); b.frequency.exponentialRampToValueAtTime(Math.max(30, to), t + d); v.gain.setValueAtTime(0, t); v.gain.linearRampToValueAtTime(g, t + a); v.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(b); b.connect(v); v.connect(bus); if (wet) { const w = ctx.createGain(); w.gain.value = wet; v.connect(w); w.connect(verb); } s.start(t, Math.random() * .5); s.stop(t + d + .02);
}
let streak = 0, lastTap = 0, lastTick = 0, buyRun = 0, lastBuy = 0;
export const sfx = {
  tap(crit, over) {
    const n = performance.now(); streak = n - lastTap < 420 ? streak + 1 : 0; lastTap = n; const deg = Math.min(15, Math.floor(streak / 3)) + (streak % 3 === 1 ? 1 : streak % 3 === 2 ? 2 : 0);
    tone(150, 0, .09, {g: .34, to: 58}); hiss(0, .035, {g: .16, f: 3400, q: .8}); tone(note(deg, 60), 0, .13, {type: 'triangle', g: .15, wet: .25}); tone(note(deg, 72), 0, .07, {g: .05});
    if (over) { tone(note(deg, 48), 0, .12, {type: 'square', g: .05}); hiss(0, .07, {g: .1, f: 900, to: 300}); }
    if (crit) { tone(95, 0, .3, {g: .5, to: 34}); hiss(0, .25, {g: .24, f: 5200, to: 700, q: .5, wet: .5}); [0, 2, 4].forEach((k, i) => tone(note(deg + 5 + k, 72), .02 + i * .045, .34, {type: 'triangle', g: .13, wet: .7})); }
  },
  auto() { tone(note(Math.floor(Math.random() * 5), 72), 0, .06, {g: .025}); },
  coin() { const n = performance.now(); if (n - lastTick < 34) return; lastTick = n; tone(1500 + Math.random() * 900, 0, .035, {type: 'triangle', g: .03}); },
  hover() { tone(900, 0, .02, {g: .012}); }, click() { tone(520, 0, .05, {type: 'triangle', g: .12, to: 760}); hiss(0, .02, {g: .06, f: 4000}); },
  deny() { tone(190, 0, .09, {type: 'triangle', g: .14, to: 150}); tone(150, .07, .12, {type: 'triangle', g: .12, to: 118}); },
  buy(n = 1) { const t = performance.now(); buyRun = t - lastBuy < 650 ? buyRun + 1 : 0; lastBuy = t; const d = Math.min(14, buyRun); tone(170, 0, .1, {g: .3, to: 70}); hiss(0, .05, {g: .14, f: 1600}); tone(note(d, 67), .005, .1, {type: 'square', g: .045, wet: .2}); tone(note(d + 2, 67), .06, .18, {type: 'triangle', g: .15, wet: .35}); if (n > 1) tone(note(d + 4, 67), .12, .22, {type: 'triangle', g: .14, wet: .4}); },
  land() { tone(110, 0, .16, {g: .32, to: 42}); hiss(0, .1, {g: .13, f: 500, to: 160, q: .5}); },
  mile() { [0, 2, 4, 5, 7, 9].forEach((d, i) => tone(note(d, 67), i * .055, .4, {type: 'triangle', g: .17, wet: .6})); tone(70, 0, .45, {g: .45, to: 34}); hiss(.02, .8, {g: .09, f: 7000, to: 3000, q: .4, wet: .6}); },
  goal() { [4, 5, 7].forEach((d, i) => tone(note(d, 67), i * .08, .3, {type: 'triangle', g: .17, wet: .5})); hiss(.16, .3, {g: .05, f: 8000}); },
  level() { [0, 2, 4, 7].forEach((d, i) => { tone(note(d, 60), i * .09, .5, {type: 'sawtooth', g: .05, wet: .6}); tone(note(d, 72), i * .09, .5, {type: 'triangle', g: .15, wet: .6}); }); tone(65, .27, .6, {g: .4, to: 36}); },
  over() { hiss(0, .5, {g: .22, f: 300, to: 5000, q: .7, a: .3}); tone(110, 0, .5, {type: 'sawtooth', g: .11, to: 440}); [0, 4, 7].forEach(d => tone(note(d, 60), .46, .9, {type: 'sawtooth', g: .055, wet: .8})); tone(60, .46, .7, {g: .55, to: 32}); hiss(.46, .5, {g: .2, f: 2400, to: 300, q: .4, wet: .5}); }, cool() { tone(420, 0, .5, {type: 'triangle', g: .1, to: 110}); hiss(0, .6, {g: .07, f: 4000, to: 500}); },
  comet(gold) { tone(70, 0, .35, {g: .45, to: 34}); hiss(0, .35, {g: .24, f: 3000, to: 400, q: .5, wet: .5}); (gold ? [0, 2, 4, 5, 7, 9, 10, 12] : [2, 4, 7]).forEach((d, i) => tone(note(d, 72), .03 + i * .05, .4, {type: 'triangle', g: .15, wet: .7})); }, appear(gold) { [0, 1].forEach(i => tone(gold ? 1320 + i * 440 : 980 + i * 200, i * .1, .35, {g: .07, wet: .8})); },
  crystal(k) { tone(1050 + k * 350, 0, .3, {type: 'triangle', g: .16, wet: .6}); tone(2200 + k * 500, 0, .2, {g: .07, wet: .5}); hiss(0, .05, {g: .12, f: 6000}); if (k >= 3) for (let i = 0; i < 8; i++) tone(1400 + Math.random() * 2600, .02 + i * .03, .3, {g: .07, wet: .8}); },
  shake(k) { tone(200 + k * 70, 0, .1, {type: 'triangle', g: .22, to: 90}); hiss(0, .08, {g: .16, f: 1200 + k * 500}); }, reveal(tier) { const n = {common: 3, rare: 5, epic: 7, legend: 10}[tier]; tone(75, 0, .5, {g: .5, to: 32}); hiss(0, .6, {g: .2, f: 6000, to: 800, q: .4, wet: .8}); for (let i = 0; i < n; i++) tone(note([0, 2, 4, 5, 7, 9, 10, 12, 14, 15][i], 65), .04 + i * .065, .6, {type: 'triangle', g: .16, wet: .8}); if (tier === 'legend' || tier === 'epic') [0, 4, 7, 9].forEach(d => tone(note(d, 53), .1, 1.8, {type: 'sawtooth', g: .035, a: .1, wet: 1})); },
  star(k, step = 0) { const b = Math.min(7, step); tone(62, 0, .7, {g: .5, to: 30}); hiss(0, .5 + k * .3, {g: .12, f: 9000, to: 1800, q: .4, wet: .8}); const n = k > 2 ? [0, 2, 4, 5, 7, 9, 10, 12, 14] : k > 1 ? [0, 2, 4, 7, 9, 12] : [0, 2, 4, 7]; n.forEach((d, i) => { tone(note(d + b, 60), i * .06, .9, {type: 'triangle', g: .15, wet: .9}); tone(note(d + b, 72), i * .06 + .02, .7, {g: .06, wet: 1}); }); [0, 2, 4].forEach(d => tone(note(d + b, 48), .05, 1.4 + k * .7, {type: 'sawtooth', g: .03, a: .12, wet: 1})); if (k > 2) tone(45, .1, 2, {g: .6, to: 24}); },
  warp(long) { hiss(0, long ? 2 : .7, {g: .2, f: 200, to: 3800, q: .8, a: long ? .7 : .3, wet: .4}); tone(55, 0, long ? 2.2 : .8, {type: 'sawtooth', g: .09, to: long ? 330 : 160, a: .2}); }, world() { [0, 4, 7, 9, 12].forEach((d, i) => { tone(note(d, 48), i * .13, 1.6, {type: 'sawtooth', g: .04, a: .04, wet: 1}); tone(note(d, 60), i * .13, 1.4, {type: 'triangle', g: .13, wet: .9}); }); tone(50, 0, 1, {g: .5, to: 30}); },
  collapse() { tone(40, 0, 3.1, {type: 'sawtooth', g: .16, to: 520, a: .6}); hiss(0, 3.1, {g: .25, f: 100, to: 6000, q: .6, a: 2.4}); }, nova() { tone(90, 0, 2.4, {g: .8, to: 22}); hiss(0, 2.6, {g: .42, f: 5000, to: 90, q: .3, type: 'lowpass', wet: .9}); [0, 4, 7, 12].forEach((d, i) => tone(note(d, 60), .5 + i * .14, 2.2, {type: 'triangle', g: .12, a: .05, wet: 1})); }, feed(k) { tone(60 + k * 6, 0, .2, {type: 'sawtooth', g: .09, to: 40}); }, offline() { for (let i = 0; i < 12; i++) tone(note(i, 60), i * .05, .25, {type: 'triangle', g: .1, wet: .5}); },
};

// ───────── music: slow chords, a wandering melody, and drums that join in during Overdrive
const SONG = {galaxy: {root: 48, chords: [[0, 7, 11, 14], [-3, 4, 7, 12], [-7, 0, 4, 9], [-5, 2, 7, 9]], beat: 1.05}, ignis: {root: 50, chords: [[0, 4, 7, 11], [9, 12, 16, 19], [5, 9, 12, 16], [7, 11, 14, 17]], beat: .72}, vigil: {root: 53, chords: [[0, 3, 7, 10], [8, 12, 15, 19], [3, 7, 10, 14], [10, 14, 17, 20]], beat: .82}, ton: {root: 45, chords: [[0, 7, 12, 15], [-4, 3, 8, 12], [-7, 5, 8, 12], [-5, 2, 7, 11]], beat: .95}};
let nextBar = 0, bar = 0, seed = 5; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
export function music(sys, over) {
  if (!ctx || ctx.state !== 'running' || vol.music <= 0) return; const s = SONG[sys]; if (nextBar < ctx.currentTime - 1) nextBar = ctx.currentTime + .1; if (ctx.currentTime < nextBar - .35) return; const at = nextBar - ctx.currentTime, chord = s.chords[bar % 4], f = n => 440 * 2 ** ((s.root + n - 69) / 12), B = s.beat, opt = {bus: musicBus};
  chord.forEach((n, i) => { tone(f(n), at, B * 4.6, {...opt, type: 'triangle', g: .055, a: 1.1, wet: .7}); tone(f(n) * 1.004, at, B * 4.6, {...opt, type: 'sine', g: .05, a: 1.4}); if (i === 0) tone(f(n - 12), at, B * 4, {...opt, g: .14, a: .08}); });
  if (bar % 8 > 1) for (let i = 0; i < 8; i++) if (r() < .5) { const n = chord[Math.floor(r() * 4)] + 12 + (r() < .25 ? 12 : 0); tone(f(n), at + i * B / 2, .9, {...opt, type: 'triangle', g: .05 + r() * .025, wet: .9}); }
  if (over) for (let i = 0; i < 8; i++) { const t = at + i * B / 2; if (i % 2 === 0) tone(130, t, .16, {...opt, g: .4, to: 42}); hiss(t + B / 4, .04, {...opt, g: .07, f: 8000}); if (i % 4 === 2) hiss(t, .12, {...opt, g: .14, f: 1900, q: .6}); tone(f(chord[0]), t, .14, {...opt, type: 'square', g: .05}); }
  nextBar += B * 4; bar++;
}
