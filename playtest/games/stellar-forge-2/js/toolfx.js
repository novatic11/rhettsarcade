// How each tool behaves when you tap. Every tool is a small rig: a root sitting on the spot you hit, with X pointing
// away from the planet and Y pointing towards your hand, and named parts that move on their own.
import * as T from '../vendor/three.js';
import {model, paint} from './models.js';
import {TOOLS} from './data.js';
import {NODE} from './galaxy-data.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = u => { u = clamp(u); return u * u * (3 - 2 * u); }, rand = (a = 1, b = 0) => b + Math.random() * (a - b), {sin, cos, exp, PI, abs, max, min} = Math;
const HAMMER = 'c .06 .07 1 6 @0,.5,0 N; b .5 .3 .3 @0,1.05,0 M; b .06 .34 .34 @.22,1.05,0 G; b .06 .34 .34 @-.22,1.05,0 G; c .08 .08 .12 6 @0,.06,0 R';
const recipe = id => id === 'hammer' ? HAMMER : id === 'swing' ? NODE.swing.m : TOOLS.find(t => t.id === id).m;

// Raised, then down hard on the beat, a small bounce, and back up ready for the next one.
const swing = (t, H, up, rest, stick = 0) => { if (t < H) { const u = clamp((t / H - .3) / .7); return up * (1 - u * u); } const q = max(0, t - H - stick); return rest * ease(q / .2) + (stick ? 0 : .16 * sin(min(1, q / .12) * PI)); };
const thrust = (t, H, far, rest, stick = 0) => { if (t < H) { const u = clamp((t / H - .25) / .75); return far * (1 - u * u * u); } return rest * ease((t - H - stick) / .22); };

// tip: the recipe point that touches the planet. out / hand: recipe directions that point away from the planet and to your hand.
// pivot: what it turns around. hit: seconds until contact. parts: pieces that move alone, by their place in the recipe.
const RIG = {
  hammer: {tip: [-.25, 1.05, 0], out: [1, 0, 0], hand: [0, -1, 0], pivot: [0, 0, 0], hit: .07, pose: (t, H, o) => { o.rz = -swing(t, H, 1.25, .55); }},
  drill: {drop: [1], scale: 1.12, tip: [.303, -.082, 0], out: [-.342, .94, 0], hand: [-.94, -.342, 0], hit: .05, life: .5, lean: [1, .6, .15, .4], parts: {bit: {i: [], more: 'k .15 .8 7 @.166,.294,0 r0,0,200 M; b .42 .08 .08 @.1,.48,0 r0,0,20 G; b .33 .08 .08 @.14,.36,0 r0,60,20 G; b .24 .07 .07 @.18,.24,0 r0,120,20 G; b .15 .06 .06 @.22,.13,0 r0,0,20 G', at: [.303, -.082, 0]}},
    pose: (t, H, o, k) => { const on = clamp(1 - (t - .26) / .2); o.x = thrust(t, H, .5, .45, .24) - .1 * ease(t / H) * on + sin(k.time * 95) * .018 * on; o.z = sin(k.time * 121) * .016 * on; k.part.bit.rotation.x += k.dt * (12 + 60 * on); },
    tick: (k, fx) => { if (k.t > k.H && k.t < .27) for (let i = 0; i < 2; i++) { const a = k.time * 40 + i * PI; fx.spark(k.world(.05, 0, 0), k.dir(.9, cos(a) * 1.5, sin(a) * 1.5), i ? '#ffd27a' : fx.color(), .32, .045, 3); } }},
  shovel: {tip: [.23, -.05, 0], out: [-.242, .97, 0], hand: [.2, 0, 1], hit: .06, life: .5, lean: [.45, .6, .1, .75], pose: (t, H, o) => { const q = t - H - .03; o.x = t < H ? thrust(t, H, .6, 0) - .14 * ease(t / H) : -.14 + .5 * ease((q - .1) / .16); o.rz = q > 0 ? -.75 * sin(ease(q / .15) * PI * .5) * (1 - ease((q - .2) / .2)) : 0; },
    late: [.09, (k, fx) => fx.burst(k.world(.1, 0, 0), k.dir(.8, -1.1, 0).normalize(), 7, 1.9)]},
  chisel: {tip: [.31, .12, 0], out: [-.42, .9, 0], hand: [.9, .42, 0], hit: .05, life: .46, lean: [.5, .5, .1, .75], drop: [3], parts: {mallet: {i: [], more: 'c .05 .05 .62 6 @.38,1.24,0 r0,0,-65 N; c .15 .15 .36 8 @.02,1.42,0 r0,0,25 R; c .165 .165 .06 8 @-.04,1.55,0 r0,0,25 G; c .165 .165 .06 8 @.08,1.29,0 r0,0,25 G', at: [.68, 1.11, 0]}},
    pose: (t, H, o, k) => { const b = t < H ? swing(t, H, .8, 0) : t < H + .1 ? .42 * sin((t - H) / .1 * PI) : .7 * ease((t - H - .1) / .16); k.part.mallet.rotation.z = -b; o.x = -.06 * exp(-max(0, t - H) * 14) * (t > H) - .04 * exp(-abs(t - H - .1) * 40); },
    late: [.1, (k, fx) => { fx.spray(k.world(0, 0, 0), k.dir(1, 0, 0), '#ffe04f', 12, 2.6, .045); fx.tick(); }]},
  laser: {tip: [.9, .7, 0], out: [-1, 0, 0], hand: [0, -1, 0], hit: .02, life: .55, lean: [1.1, .42, .5, .5], pose: (t, H, o) => { o.x = 1.15 + .34 * exp(-t * 16) * clamp(t / .015); o.rz = .16 * exp(-t * 13); o.z = .02 * sin(t * 9); },
    tick: (k, fx) => { const u = clamp(1 - k.t / .17); if (u > 0) { const a = k.world(k.o.x, 0, 0), b = k.world(-.1, 0, 0), f = .75 + .25 * sin(k.time * 160); k.beam(0, a, b, .013 + .035 * u * f, '#ff5a48', u); k.beam(1, a, b, .012 * u, '#ffffff', u); if (k.t < .12) { fx.spark(b, k.dir(rand(2, .5), rand(1.6, -1.6), rand(1.6, -1.6)), '#ff9a7a', .35, .05, 3); fx.spark(a, k.dir(0, 0, 0), '#ffb0a0', .08, .22); } } }},
  whisk: {tip: [0, .1, 0], out: [0, 1, 0], hand: [1, 0, 0], hit: .04, life: .55, lean: [.4, .7, .1, .7], parts: {loops: {i: [2, 3, 4, 5], at: [0, .1, 0]}},
    pose: (t, H, o, k) => { const on = clamp(1 - (t - .3) / .2), r = .24 * ease(t / .06), a = k.time * 17; k.part.loops.rotation.x += k.dt * (8 + 34 * on); o.x = thrust(t, H, .5, .5, .3) + .03; o.y = cos(a) * r; o.z = sin(a) * r; o.ry = -sin(a) * .3 * on; o.rz = cos(a) * .3 * on; },
    tick: (k, fx) => { if (k.t < .32) { const p = k.world(.06, k.o.y, k.o.z); fx.spark(p, k.dir(1, -sin(k.time * 17) * 1.4, cos(k.time * 17) * 1.4), Math.random() < .5 ? '#8fe4ff' : '#ffffff', .45, .055, 2.4); } }},
  ion: {tip: [.36, 1.46, 0], out: [-.342, -.94, 0], hand: [.94, -.342, 0], pivot: [-.2, -.08, 0], hit: .045, life: .4, lean: [.3, .35, .35, .75], pose: (t, H, o, k) => { const d = k.n % 2 ? 1 : -1, u = t < H ? -1.25 * (1 - (t / H) ** 2) : 1.1 * (1 - exp(-(t - H) * 26)); o.rz = d * u; o.x = .06; k.slash = d; },
    tick: (k, fx) => { const u = clamp(1 - (k.t - k.H * .5) / .2); if (k.t > k.H * .5 && u > 0) k.trail('#6ad8ff', u, k.slash); else k.arc.visible = false; }},
  drum: {tip: [0, .14, 0], out: [0, 1, 0], hand: [1, 0, 0], hit: .05, life: .6, lean: [.25, .75, .2, .7], scale: .92, parts: {a: {i: [4], at: [.51, 1.225, .1]}, b: {i: [5], at: [-.51, 1.225, .1]}},
    pose: (t, H, o, k) => { const beat = q => q < 0 ? .75 : q < H ? .75 * (1 - (q / H) ** 2) : .75 * ease((q - H) / .13), f = k.n % 2; k.part.a.rotation.z = -beat(f ? t : t - .085); k.part.b.rotation.z = beat(f ? t - .085 : t); const j = exp(-max(0, t - H) * 16) * (t > H); o.x = .04 + .02 * sin(t * 80) * j; o.s = 1 + .1 * j; },
    land: (k, fx) => { const n = k.dir(1, 0, 0).normalize(); fx.ring(k.world(.68, 0, 0), n, '#ffe04f', .34, .3); fx.ring(k.world(0, 0, 0), n, '#c79aff', .75, .45); }, late: [.085, (k, fx) => { fx.ring(k.world(0, 0, 0), k.dir(1, 0, 0).normalize(), '#ffffff', .6, .4); fx.tick(); }]},
  plasma: {tip: [.62, 1.43, 0], out: [-.643, -.766, 0], hand: [.766, -.643, 0], hit: .03, life: .55, lean: [.6, .5, .3, .65], parts: {jet: {i: [2], at: [.3, 1.05, 0]}},
    pose: (t, H, o, k) => { const on = clamp(1 - (t - .28) / .12), d = k.n % 2 ? 1 : -1; o.x = .1 + .5 * ease((t - .3) / .2); o.z = d * (.42 - .84 * ease(t / .28)); o.ry = d * .22; const f = on * (.95 + .25 * sin(k.time * 130)); k.part.jet.scale.set(max(.05, f * 1.25), max(.05, f * .8), max(.05, f * .8)); },
    tick: (k, fx) => { if (k.t < .29) { const p = k.world(0, 0, k.o.z); fx.spark(p, k.dir(0, 0, 0), '#ff5a9c', .6, .2); fx.spark(p, k.dir(0, 0, 0), '#ffe0f0', .3, .13); for (let i = 0; i < 2; i++) fx.spark(p, k.dir(rand(1.5, .4), rand(1.4, -.4), rand(1, -1)), '#ffc08a', .5, .04, 1.4, 4); } }},
  bell: {tip: [0, .24, 0], out: [0, 1, 0], hand: [1, 0, 0], pivot: [0, 1.15, 0], hit: .06, life: .75, lean: [.2, .8, .15, .7], drop: [5], parts: {clap: {i: [4], more: 'c .025 .025 .55 5 @0,.52,0 D', at: [0, .85, 0]}},
    pose: (t, H, o, k) => { const d = k.n % 2 ? 1 : -1, a = t < H ? -.75 + 1.4 * ease(t / H) : .65 * cos((t - H) * 15) * exp(-(t - H) * 4.5); o.rz = d * a; o.x = .22; k.part.clap.rotation.z = -d * (t < H ? -.4 : .5 * cos((t - H) * 21) * exp(-(t - H) * 4)); },
    land: (k, fx) => { const n = k.dir(1, 0, 0).normalize(); fx.ring(k.world(.2, 0, 0), n, '#c79aff', .5, .4); fx.pull(k.world(0, 0, 0), '#c79aff', 12, .7); }, late: [.1, (k, fx) => fx.ring(k.world(.1, 0, 0), k.dir(1, 0, 0).normalize(), '#ffd873', .95, .6)]},
  pick: {tip: [.43, 1.19, 0], out: [-1, 0, 0], hand: [0, -1, 0], pivot: [.13, .02, 0], hit: .085, life: .5, pose: (t, H, o) => { const q = t - H; o.rz = t < H ? -swing(t, H, 1.75, 0) : q < .13 ? .1 + .05 * sin(q * 90) * exp(-q * 16) : .1 - 1 * ease((q - .13) / .16); }, land: (k, fx) => fx.shards(k.world(0, 0, 0), k.dir(1, 0, 0).normalize(), ['#8fe4ff', '#ffffff', '#4cc0ff'], 6)},
  quill: {tip: [-.29, .03, 0], out: [.407, .914, 0], hand: [.914, -.407, 0], hit: .03, life: .62, lean: [.5, .6, .2, .6], drop: [5, 6, 7],
    pose: (t, H, o, k) => { const a = ease(t / .34) * PI * 2, r = .3; o.y = sin(a) * r * 1.25; o.z = sin(a * 2) * r * .8; o.x = .02 + .5 * ease((t - .36) / .2); o.rz = -cos(a) * .3; o.ry = sin(a) * .25; },
    tick: (k, fx) => { if (k.t < .36) { const p = k.world(.02, k.o.y, k.o.z); fx.spark(p, k.dir(0, 0, 0), '#c46bff', .75, .1); fx.spark(p, k.dir(0, 0, 0), '#ffffff', .4, .05); } }, late: [.32, (k, fx) => { fx.spray(k.world(.05, 0, 0), k.dir(1, 0, 0), '#e0a8ff', 12, 1.6, .05); fx.tick(); }]},
  gaunt: {tip: [0, 1.25, 0], out: [0, -1, 0], hand: [1, 0, 0], hit: .06, life: .42, lean: [.55, .3, .2, .8], pose: (t, H, o, k) => { const d = k.n % 2 ? 1 : -1; o.x = thrust(t, H, 1.1, .75, .04); o.y = d * .25 * clamp(o.x); o.rx = d * (1.1 * clamp(1 - t / H) - .1); o.sx = 1 + .22 * exp(-abs(t - H * .8) * 50); },
    land: (k, fx) => { const n = k.dir(1, 0, 0).normalize(); fx.ring(k.world(0, 0, 0), n, '#c79aff', .8, .35); fx.ring(k.world(.25, 0, 0), n, '#ffd873', .4, .25); }},
  trident: {tip: [0, 1.5, 0], out: [0, -1, 0], hand: [1, 0, 0], hit: .07, life: .5, lean: [.75, .75, .2, .5], pose: (t, H, o) => { const q = t - H; if (t < H) { o.x = 2.6 * (1 - t / H); o.rx = 5 * (1 - t / H); } else { o.x = -.16 + 1.5 * ease((q - .22) / .22); o.rz = .16 * sin(q * 75) * exp(-q * 13); } },
    tick: (k, fx) => { if (k.t < k.H) for (const y of [-.28, 0, .28]) fx.spark(k.world(k.o.x, y, 0), k.dir(0, 0, 0), '#ffb03c', .22, .1); else if (k.t < k.H + .2) fx.spark(k.world(0, [-.28, 0, .28][k.n++ % 3], 0), k.dir(rand(2, 1), rand(.4, -.4), rand(.4, -.4)), Math.random() < .5 ? '#ff7a2c' : '#ffe04f', .4, .09, 2.4); }},
  nova: {tip: [-.46, 1.1, 0], out: [1, 0, 0], hand: [0, -1, 0], pivot: [0, 0, 0], hit: .1, life: .55, scale: 1.18, pose: (t, H, o) => { o.rz = -swing(t, H, 2.7, .8, .07); if (t < H) o.x = .35 * sin(t / H * PI); },
    tick: (k, fx) => { if (k.t < k.H) fx.spark(k.head(), k.dir(0, 0, 0), '#ff9a3c', .28, .16); }, land: (k, fx) => { const p = k.world(0, 0, 0), n = k.dir(1, 0, 0).normalize(); fx.ring(p, n, '#ff9a3c', 1.1, .5); fx.ring(p, n, '#fff0b0', .6, .35); fx.spray(p, n, '#ffb04c', 18, 3.4, .07); fx.shake(.16); }},
  antimatter: {tip: [0, .02, 0], out: [0, 1, 0], hand: [1, 0, 0], hit: .06, life: .46, lean: [.35, .6, .2, .7], parts: {orb: {i: [2, 3], at: [0, .42, 0]}}, // it isn't there, and then it is
    pose: (t, H, o, k) => { const q = t - H; o.s = t < H ? (t < H * .55 ? max(.01, 1 - t / (H * .55)) : 1.3 * ease((t / H - .55) / .45)) : 1 + .3 * exp(-q * 18); o.x = t < H * .55 ? .5 : -.05 + .5 * ease((q - .14) / .2); k.part.orb.rotation.x += k.dt * 16; const g = 1 + .5 * exp(-max(0, q) * 9) * (q > 0); k.part.orb.scale.setScalar(g); },
    start: (k, fx) => fx.pull(k.world(0, 0, 0), '#c46bff', 16, .75), land: (k, fx) => { const n = k.dir(1, 0, 0).normalize(); fx.ring(k.world(0, 0, 0), n, '#c46bff', .7, .3); fx.pull(k.world(.05, 0, 0), '#ff9ae0', 10, .5); }, late: [.13, (k, fx) => fx.spray(k.world(.05, 0, 0), k.dir(1, 0, 0), '#ffffff', 12, 3, .05)]},
  omega: {tip: [0, 1.4, 0], out: [0, -1, 0], hand: [1, 0, 0], hit: .06, life: .75, lean: [.5, .6, .25, .6], parts: {halo: {i: [6, 7], at: [0, 1.28, 0]}}, // the lightest touch in the shop
    pose: (t, H, o, k) => { const q = t - H; o.x = t < H ? .4 * (1 - ease(t / H)) : .55 * ease((q - .1) / .45); o.rz = .12 * sin(min(1, max(0, q) / .5) * PI); k.part.halo.rotation.x += k.dt * 5; k.part.halo.scale.set(1, 1 + .9 * ease(q / .3), 1 + .9 * ease(q / .3)); },
    tick: (k, fx) => { const u = clamp(1 - (k.t - k.H) / .4); if (k.t > k.H && u > 0) { const b = k.world(0, 0, 0), a = k.world(6, 0, 0); k.beam(0, a, b, .09 * u, '#ffd23d', u * .55); k.beam(1, a, b, .025 * u, '#ffffff', u); } }, land: (k, fx) => { const p = k.world(0, 0, 0), n = k.dir(1, 0, 0).normalize(); fx.ring(p, n, '#ffe04f', .5, .45); fx.ring(p, n, '#ffffff', 1, .7); }, late: [.12, (k, fx) => fx.ring(k.world(0, 0, 0), k.dir(1, 0, 0).normalize(), '#ffb13c', 1.5, .85)]},
  swing: {tip: [-.12, 1.26, 0], out: [.91, -.41, 0], hand: [-.41, -.91, 0], pivot: [-.12, 0, 0], hit: .15, life: .7, scale: 2.3, lean: [.3, .8, .2, .55], pose: (t, H, o) => { o.rz = -swing(t, H, 2.3, .7, .16); }, land: (k, fx) => { const p = k.world(0, 0, 0), n = k.dir(1, 0, 0).normalize(); fx.ring(p, n, '#ffd23d', 2, .7); fx.ring(p, n, '#ffffff', 1.3, .5); fx.spray(p, n, '#ffe8b0', 34, 4, .08); fx.shake(1); }},
  // These four boost your taps instead of hitting, so they join in on critical hits.
  amp: {tip: [0, -.1, 0], out: [0, 1, 0], hand: [1, 0, 0], hit: .1, life: .75, lean: [-.5, .7, .2, .6], parts: {r1: {i: [1], at: [0, .65, 0]}, r2: {i: [2], at: [0, .65, 0]}, r3: {i: [3], at: [0, .65, 0]}, orb: {i: [0], at: [0, .65, 0]}}, drop: [4],
    pose: (t, H, o, k) => { const p = k.part, w = k.dt * (6 + 40 * exp(-abs(t - H) * 7)); p.r1.rotation.y += w; p.r2.rotation.x += w * 1.2; p.r3.rotation.z += w * .8; p.orb.scale.setScalar(t < H ? .5 + 1.2 * ease(t / H) : 1 + .7 * exp(-(t - H) * 8)); o.x = .35 + .04 * sin(t * 12); },
    tick: (k, fx) => { const u = clamp(1 - (k.t - k.H) / .25); if (k.t > k.H && u > 0) { const a = k.world(1.1, 0, 0), b = k.world(0, 0, 0); k.beam(0, a, b, .06 * u, '#ffb13c', u); k.beam(1, a, b, .02 * u, '#fff', u); } }},
  lens: {tip: [0, .74, 0], out: [0, 0, 1], hand: [0, -1, 0], hit: .08, life: .75, lean: [-.35, .8, .3, .6], pose: (t, H, o) => { o.x = 1.1; o.ry = 1.3 * exp(-t * 12); o.rx = .5 * exp(-t * 9); o.s = 1.15; }, // sunlight in wide, out narrow
    tick: (k, fx) => { const u = clamp(1 - (k.t - .05) / .4); if (k.t > .05 && u > 0) { const c = k.world(1.1, 0, 0), b = k.world(0, 0, 0); k.beam(0, k.world(7, 0, 0), c, .11, '#ffe9a0', u * .4); k.beam(1, c, b, .11, '#ffd23d', u, .008); if (k.t < .3) fx.spark(b, k.dir(rand(2, .6), rand(1, -1), rand(1, -1)), '#ffe04f', .4, .06, 2.5); } }},
  core: {tip: [0, .1, 0], out: [0, 1, 0], hand: [1, 0, 0], hit: .12, life: .75, lean: [-.5, .7, .2, .6], drop: [3, 4], parts: {disc: {i: [1, 2], at: [0, .65, 0]}, hole: {i: [0], at: [0, .65, 0]}}, pose: (t, H, o, k) => { k.part.disc.rotation.x += k.dt * 14; o.x = .25; const s = t < H ? .3 + 1.3 * ease(t / H) : 1 + .6 * exp(-(t - H) * 7); k.part.hole.scale.setScalar(s); k.part.disc.scale.setScalar(t < H ? 2 - ease(t / H) : 1); },
    start: (k, fx) => fx.pull(k.world(.9, 0, 0), '#ffb13c', 26, 1.1), tick: (k, fx) => { if (k.t > k.H && k.t < .4) fx.pull(k.world(.8, 0, 0), '#ff8a3c', 1, .9); }},
  crown: {tip: [0, .16, 0], out: [0, 1, 0], hand: [1, 0, 0], hit: .1, life: .85, scale: 1.25, lean: [0, .7, .2, .8], pose: (t, H, o) => { o.x = t < H ? 1.5 * (1 - (t / H) ** 2) : .25 * sin(min(1, (t - H) / .2) * PI) * .6 + .8 * ease((t - .5) / .3); o.rx = 7 * (1 - exp(-t * 5)); }, // it bows to nobody
    land: (k, fx) => { const p = k.world(0, 0, 0), n = k.dir(1, 0, 0).normalize(); fx.ring(p, n, '#ffd23d', 1.2, .6); for (let i = 0; i < 5; i++) { const a = i / 5 * 2 * PI; for (let j = 0; j < 4; j++) fx.spark(k.world(.3, cos(a) * .42, sin(a) * .42), k.dir(1.2 + j * .7, cos(a) * .5, sin(a) * .5), j % 2 ? '#ffe04f' : '#ff6a5a', .7, .08, 2); } }},
};
export const BOOSTERS = ['amp', 'lens', 'core', 'crown'];

export function createTools({world, st, ring, spark, spray, burst, shards, shake, colors, tick}) {
  const rigs = new Map(), solid = paint({glow: 1.2}), ghostMat = paint({glow: 1.2, opacity: .4}), X = V(), Y = V(), Z = V(), a3 = V(), tubeGeo = new T.CylinderGeometry(1, 1, 1, 10, 1, true), UP = V(0, 1, 0), all = [], waiting = []; let side = 1, clock = 0;
  const glow = c => new T.MeshBasicMaterial({color: c, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide});
  const fx = {ring, spray, shake, shards, tick: () => tick?.(), color: () => colors()[0], burst: (p, n, c, s) => burst(p, n, colors(), c, s), spark: (p, v, c, life, size, drag = 2.5, grav = 0) => { if (!st.low || Math.random() < .5) spark(p, v, c, life, size, drag, -grav); },
    pull: (p, c, n, r) => { for (let i = 0; i < n; i++) { const d = V(rand(1, -1), rand(1, -1), rand(1, -1)).normalize(), L = r * rand(.6, .35); spark(a3.copy(p).addScaledVector(d, L), d.multiplyScalar(-L / .26), c, .26, .06, 0); } }};
  function build(id, ghost) {
    const d = RIG[id], root = new T.Group(), arm = new T.Group(), pivot = d.pivot || d.tip, e1 = V(...d.out).normalize(), e2 = V(...d.hand); e2.addScaledVector(e1, -e2.dot(e1)).normalize(); const e3 = V().crossVectors(e1, e2), B = new T.Matrix4().set(e1.x, e1.y, e1.z, 0, e2.x, e2.y, e2.z, 0, e3.x, e3.y, e3.z, 0, 0, 0, 0, 1), to = p => V(...p).applyMatrix4(B), P = to(pivot), text = recipe(id).split(';'), used = new Set(d.drop || []), part = {}, mat = ghost ? ghostMat : solid;
    const mesh = (t, at) => { const g = new T.Group(), m = new T.Mesh(model(t), mat), c = to(at); m.matrixAutoUpdate = false; m.matrix.copy(B).setPosition(-c.x, -c.y, -c.z); g.position.copy(c).sub(P); g.add(m); arm.add(g); return g; };
    for (const n in d.parts || {}) { const p = d.parts[n]; p.i.forEach(i => used.add(i)); part[n] = mesh([...p.i.map(i => text[i]), ...(p.more ? [p.more] : [])].join(';'), p.at); }
    mesh(text.filter((_, i) => !used.has(i)).join(';') || 'o .001', pivot); root.add(arm); root.visible = false; world.add(root);
    const beams = ghost ? [] : [0, 1].map(() => { const m = new T.Mesh(tubeGeo, glow('#fff')); m.visible = false; m.frustumCulled = false; world.add(m); return m; }), reach = to(d.tip).sub(P).length(), arc = new T.Mesh(new T.RingGeometry(reach * .5, reach * 1.02, 28, 1, 0, 1.5), glow('#fff')); arc.visible = false; root.add(arc);
    const k = {id, d, root, arm, part, beams, arc, rest: P.clone().sub(to(d.tip)), t: 9, H: d.hit, n: 0, time: 0, dt: 0, on: false, late: false, landed: true, from: [0, 0, 0, 0, 0, 0], o: {x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, s: 1, sx: 1}, pos: V(), aim: V(), q: new T.Quaternion(), blend: false, grow: 0, size: .36 * (d.scale || 1), big: 1, ghost,
      world: (x, y, z) => root.localToWorld(V(x, y, z)), dir: (x, y, z) => V(x, y, z).applyQuaternion(root.quaternion), head: () => arm.localToWorld(to(d.tip).sub(P)),
      beam(i, a, b, w, c, o) { const m = beams[i]; if (!m) return; const L = a.distanceTo(b); m.visible = true; m.position.copy(a).lerp(b, .5); m.quaternion.setFromUnitVectors(UP, a3.copy(a).sub(b).normalize()); m.scale.set(w, L, w); m.material.color.set(c); m.material.opacity = o; },
      trail(c, o, dir) { arc.visible = true; arc.position.copy(k.rest); arc.rotation.z = PI + k.o.rz + (dir > 0 ? -1.5 : 0); arc.material.color.set(c); arc.material.opacity = o * .7; }};
    all.push(k); return k;
  }
  // Put a tool to work at p. land() runs at the moment it touches down.
  function use(id, p, n, {big = 1, ghost = false, land = null} = {}) {
    const key = id + (ghost ? '~' : ''); let k = rigs.get(key); if (!k) rigs.set(key, k = build(id, ghost)); const d = k.d, [lx, ly, lz, ln] = d.lean || [.35, .6, .2, .7];
    if (abs(p.x) > .22) side = p.x < 0 ? -1 : 1;
    X.copy(n).multiplyScalar(ln).add(a3.set(lx * side, ly, lz)).normalize(); Y.set(.8 * side, -.45, .35); Y.addScaledVector(X, -Y.dot(X)).normalize(); Z.crossVectors(X, Y); k.q.setFromRotationMatrix(new T.Matrix4().makeBasis(X, Y, Z)); k.aim.copy(p).addScaledVector(n, .03);
    if (!ghost && !BOOSTERS.includes(id) && id !== 'swing') for (const r of all) if (r !== k && r.on && !r.ghost && !BOOSTERS.includes(r.id) && r.id !== 'swing') r.t = max(r.t, r.d.life || .42);
    const gap = k.on ? k.t : 9; k.H = min(d.hit, max(.03, gap * .6)); if (k.on) { const o = k.o; k.from = [o.x, o.y, o.z, o.rx, o.ry, o.rz]; k.blend = true; } else { k.pos.copy(k.aim); k.root.quaternion.copy(k.q); k.blend = false; k.grow = 0; }
    k.on = true; k.t = 0; k.n++; k.big = big; k.late = false; k.landed = false; k.root.visible = true; k.root.position.copy(k.aim); k.root.scale.setScalar(k.size * big); k.root.updateMatrixWorld(true); if (!st.low) d.start?.(k, fx);
    waiting.push({t: k.H, land}); return k.H;
  }
  function update(dt) {
    clock += dt; for (let i = waiting.length - 1; i >= 0; i--) if ((waiting[i].t -= dt) <= 0) waiting.splice(i, 1)[0].land?.();
    for (const k of all) {
      if (!k.on) continue; const d = k.d, o = k.o, life = d.life || .42; k.t += dt; k.dt = dt; k.time = clock; k.grow = min(1, k.grow + dt / .045); k.beams.forEach(b => { b.visible = false; });
      const gone = clamp((k.t - life) / .14); if (gone >= 1) { k.on = k.root.visible = k.arc.visible = false; continue; }
      o.x = o.y = o.z = o.rx = o.ry = o.rz = 0; o.s = o.sx = 1; d.pose(k.t, k.H, o, k); if (k.blend) { const u = ease(k.t / (k.H * .55)); if (u >= 1) k.blend = false; else ['x', 'y', 'z', 'rx', 'ry', 'rz'].forEach((c, i) => { o[c] = k.from[i] + (o[c] - k.from[i]) * u; }); }
      k.pos.lerp(k.aim, 1 - exp(-dt * 55)); k.root.quaternion.slerp(k.q, 1 - exp(-dt * 40)); k.root.position.copy(k.pos); k.root.scale.setScalar(k.size * k.big);
      k.arm.position.copy(k.rest); k.arm.position.x += o.x + gone * .3; k.arm.position.y += o.y; k.arm.position.z += o.z; k.arm.rotation.set(o.rx, o.ry, o.rz); const s = max(.001, o.s * ease(k.grow) * (1 - gone * gone)); k.arm.scale.set(s * o.sx, s, s); k.root.updateMatrixWorld(true);
      if (!k.landed && k.t >= k.H) { k.landed = true; d.land?.(k, fx); } if (d.late && !k.late && k.t >= k.H + d.late[0]) { k.late = true; if (!k.ghost) d.late[1](k, fx); } d.tick?.(k, fx);
    }
  }
  const clear = () => { waiting.length = 0; for (const k of all) { k.on = k.root.visible = false; k.beams.forEach(b => { b.visible = false; }); } };
  return {use, update, clear, all};
}
