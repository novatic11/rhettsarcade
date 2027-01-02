'use strict';
// Real recordings (keyboard, mouse, floppy, modem, printer) plus chimes written for this game in the style of an old OS.
const SND = (() => {
  let ac, out, sfxG; const buf = {}, vol = {music: .55, sfx: .8}; let voices = true;
  const FILES = {down: 'down.wav', down2: 'down2.wav', up: 'up.wav', up2: 'up2.wav', floppy: 'floppy.mp3', insert: 'insert.mp3', eject: 'eject.mp3', modem: 'modem.mp3', printer: 'printer.mp3'};
  for (let i = 1; i <= 10; i++) FILES['key' + i] = `key${i}.wav`;
  const music = {};
  function start() {
    if (ac) { ac.resume(); return; }
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); out.connect(ac.destination);
    sfxG = ac.createGain(); sfxG.gain.value = vol.sfx; sfxG.connect(out);
    for (const k in FILES) fetch('snd/' + FILES[k]).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).then(b => { buf[k] = b; }).catch(() => {});
  }
  // The songs are loaded whole, so they can loop and restart without asking the server again.
  const wanted = {name: null};
  for (const k of ['menu', 'round']) {
    const a = new Audio(); a.preload = 'auto'; a.loop = k === 'menu'; music[k] = a;
    a.ready = fetch(`snd/${k}.mp3`).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => { a.src = URL.createObjectURL(b); }).catch(() => { a.src = `snd/${k}.mp3`; });
  }
  function play(name, from = 0) {
    wanted.name = name; for (const k in music) if (k !== name) music[k].pause();
    if (!name) return; const a = music[name]; a.volume = vol.music;
    a.ready.then(() => { if (wanted.name !== name) return; try { a.currentTime = from; } catch {} a.play().catch(() => {}); });
  }
  const pause = on => { const a = music[wanted.name]; if (!a) return; if (on) a.pause(); else a.play().catch(() => {}); };
  const sample = (k, v = 1, rate = 1) => { if (!ac || !buf[k]) return null; const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = buf[k]; s.playbackRate.value = rate; g.gain.value = v; s.connect(g); g.connect(sfxG); s.start(); return s; };
  // One struck bell or piano style note.
  function note(f, t = 0, d = .5, v = .2, kind = 'bell') {
    if (!ac) return; const T = ac.currentTime + t, g = ac.createGain(); g.connect(sfxG); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(v, T + .006); g.gain.exponentialRampToValueAtTime(.0004, T + d);
    const parts = kind === 'bell' ? [[1, 1, 'sine'], [2.01, .35, 'sine'], [3.98, .14, 'sine']] : kind === 'piano' ? [[1, .8, 'triangle'], [2, .3, 'sine'], [3, .12, 'sine'], [.5, .3, 'sine']] : [[1, 1, kind]];
    for (const [m, a, type] of parts) { const o = ac.createOscillator(), h = ac.createGain(); o.type = type; o.frequency.value = f * m; h.gain.value = a; o.connect(h); h.connect(g); o.start(T); o.stop(T + d + .05); }
  }
  function slide(f0, f1, d, v = .12, type = 'square', t = 0) { if (!ac) return; const T = ac.currentTime + t, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, T); o.frequency.exponentialRampToValueAtTime(f1, T + d); g.gain.setValueAtTime(v, T); g.gain.exponentialRampToValueAtTime(.0005, T + d); o.connect(g); g.connect(sfxG); o.start(T); o.stop(T + d); }
  function noise(d, v = .15, f = 1200, t = 0) { if (!ac) return; const T = ac.currentTime + t, n = ac.sampleRate * d | 0, b = ac.createBuffer(1, n, ac.sampleRate), x = b.getChannelData(0); for (let i = 0; i < n; i++) x[i] = (Math.random() * 2 - 1) * (1 - i / n); const s = ac.createBufferSource(), q = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; g.gain.value = v; s.connect(q); q.connect(g); g.connect(sfxG); s.start(T); }
  const FX = {
    boot() { [[311, 0], [466, .18], [622, .42], [932, .75], [698, 1.15], [784, 1.5], [1175, 1.5]].forEach(([f, t], i) => note(f, t, i > 4 ? 3 : 1.9, .16, 'piano')); note(155, 0, 3.4, .14, 'sine'); note(233, .75, 3, .1, 'sine'); },
    off() { [[932, 0], [698, .22], [466, .44], [349, .7]].forEach(([f, t]) => note(f, t, 1.7, .16, 'piano')); },
    ding() { note(880, 0, .7, .2); note(1318, .02, .5, .08); },
    chord() { [330, 415, 494].forEach(f => note(f, 0, .6, .13, 'piano')); },
    error() { [196, 233, 147].forEach((f, i) => note(f, i * .02, .7, .2, 'piano')); },
    warn() { note(523, 0, .35, .18, 'piano'); note(392, .1, .6, .18, 'piano'); },
    balloon() { note(1046, 0, .16, .12); note(1568, .06, .25, .1); },
    mail() { note(784, 0, .2, .14); note(1046, .11, .2, .14); note(1318, .22, .5, .14); },
    good() { note(659, 0, .25, .16, 'piano'); note(880, .09, .3, .16, 'piano'); note(1108, .18, .6, .16, 'piano'); },
    bad() { slide(300, 90, .35, .14, 'sawtooth'); note(110, 0, .8, .25, 'piano'); note(116, 0, .8, .2, 'piano'); },
    nav() { noise(.03, .25, 2600); }, bin() { noise(.25, .3, 1800); noise(.2, .25, 900, .13); },
    hit() { slide(520, 160, .09, .1); }, kill() { slide(700, 60, .25, .1); noise(.15, .2, 900); },
    boing() { slide(160, 520, .16, .09, 'triangle'); }, zap() { slide(1800, 120, .22, .09, 'sawtooth'); }, thunder() { noise(.9, .7, 160); },
    tick() { noise(.02, .2, 3500); }, pop() { slide(900, 200, .07, .14, 'sine'); }, shot() { noise(.18, .6, 700); slide(300, 50, .12, .1); },
    siren() { for (let i = 0; i < 4; i++) { note(880, i * .4, .2, .07, 'square'); note(660, i * .4 + .2, .2, .07, 'square'); } },
    laugh() { for (let i = 0; i < 6; i++) slide(520 + i * 20, 330, .09, .09, 'square', i * .12); },
    jingle() { [523, 587, 659, 523, 659, 587, 392].forEach((f, i) => note(f, i * .13, .14, .06, 'square')); },
    squeak() { for (let i = 0; i < 4; i++) slide(1200 + Math.random() * 600, 1900, .06, .06, 'sine', i * .09); },
    baa() { for (let i = 0; i < 6; i++) slide(330, 300, .05, .07, 'sawtooth', i * .06); }, meow() { slide(500, 950, .15, .07, 'triangle'); slide(950, 420, .3, .07, 'triangle', .15); },
    key() { const k = Math.random() * 8 | 0; sample('key' + (k + 1), .75, .94 + Math.random() * .12); }, space() { sample(Math.random() < .5 ? 'key9' : 'key10', .7, .95 + Math.random() * .1); },
    down() { sample(Math.random() < .6 ? 'down' : 'down2', 2.4); }, up() { sample(Math.random() < .6 ? 'up' : 'up2', 2); },
    floppy() { return sample('floppy', .6); }, insert() { sample('insert', .7); }, eject() { sample('eject', .7); }, modem() { return sample('modem', .45); }, printer() { return sample('printer', .5); },
    dial(n) { const r = [697, 770, 852, 941], c = [1209, 1336, 1477], i = '123456789*0#'.indexOf(n); if (i < 0) return; note(r[i / 3 | 0], 0, .18, .1, 'sine'); note(c[i % 3], 0, .18, .1, 'sine'); },
  };
  function say(text, pitch = .7, rate = 1) { if (!voices || !window.speechSynthesis || vol.sfx < .02) return; try { speechSynthesis.cancel(); const u = new SpeechSynthesisUtterance(text); u.pitch = pitch; u.rate = rate; u.volume = Math.min(1, vol.sfx); speechSynthesis.speak(u); } catch {} }
  const api = {start, play, pause, say, note, hush: () => { try { speechSynthesis.cancel(); } catch {} }, music, duration: () => music.round.duration > 1 ? music.round.duration : 188.03,
    set(m, s, v) { vol.music = m; vol.sfx = s; voices = v; for (const k in music) music[k].volume = m; if (sfxG) sfxG.gain.value = s; }};
  for (const k in FX) api[k] = a => { try { if (ac) return FX[k](a); } catch {} };
  return api;
})();
