// The thirteen worlds. Each has its own terrain rule, colours, plants, rocks and moving parts.
import * as T from '../vendor/three.js';
import {WORLD} from './data.js';
import {Builder, paint, model, shared} from './models.js';

// ───────── noise
const P = new Uint8Array(512); { let s = 1337; const a = Array.from({length: 256}, (_, i) => i); for (let i = 255; i > 0; i--) { s = s * 16807 % 2147483647; const j = s % (i + 1); [a[i], a[j]] = [a[j], a[i]]; } for (let i = 0; i < 512; i++) P[i] = a[i & 255]; }
const fade = t => t * t * t * (t * (t * 6 - 15) + 10), mix = (a, b, t) => a + (b - a) * t, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), smooth = (a, b, x) => { const t = clamp((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const grad = (h, x, y, z) => { h &= 15; const u = h < 8 ? x : y, v = h < 4 ? y : h === 12 || h === 14 ? x : z; return (h & 1 ? -u : u) + (h & 2 ? -v : v); };
function noise(x, y, z) {
  const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); x -= X; y -= Y; z -= Z; const u = fade(x), v = fade(y), w = fade(z), a = X & 255, b = Y & 255, c = Z & 255;
  const A = P[a] + b, AA = P[A] + c, AB = P[A + 1] + c, B = P[a + 1] + b, BA = P[B] + c, BB = P[B + 1] + c;
  return mix(mix(mix(grad(P[AA], x, y, z), grad(P[BA], x - 1, y, z), u), mix(grad(P[AB], x, y - 1, z), grad(P[BB], x - 1, y - 1, z), u), v), mix(mix(grad(P[AA + 1], x, y, z - 1), grad(P[BA + 1], x - 1, y, z - 1), u), mix(grad(P[AB + 1], x, y - 1, z - 1), grad(P[BB + 1], x - 1, y - 1, z - 1), u), v), w);
}
const fbm = (p, f, o = 4, s = 0) => { let a = 1, sum = 0, n = 0; for (let i = 0; i < o; i++) { sum += a * noise(p.x * f + s, p.y * f + s * 1.7, p.z * f - s); n += a; a *= .5; f *= 2.03; } return sum / n * 1.7; };
const ridge = (p, f, s = 0) => 1 - Math.abs(fbm(p, f, 3, s)) * 2.2;
const random = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const fib = (n, i) => { const y = 1 - 2 * (i + .5) / n, r = Math.sqrt(1 - y * y), a = i * 2.399963; return new T.Vector3(Math.cos(a) * r, y, Math.sin(a) * r); };
// Voronoi plates: which plate a point is on, and how close it is to the crack beside it.
const plates = (n, seed) => { const r = random(seed), c = Array.from({length: n}, (_, i) => { const v = fib(n, i); v.x += (r() - .5) * .5; v.y += (r() - .5) * .5; v.z += (r() - .5) * .5; v.normalize(); v.h = r(); return v; });
  return p => { let a = 9, b = 9, id = 0; const x = p.x + noise(p.x * 4, p.y * 4, p.z * 4) * .1, y = p.y + noise(p.y * 4, p.z * 4, 7) * .1; for (let i = 0; i < n; i++) { const v = c[i], d = (v.x - x) ** 2 + (v.y - y) ** 2 + (v.z - p.z) ** 2; if (d < a) { b = a; a = d; id = i; } else if (d < b) b = d; } return {edge: Math.sqrt(b) - Math.sqrt(a), h: c[id].h}; }; };
const step = (x, s) => { const k = Math.floor(x / s), f = x / s - k; return (k + smooth(.55, 1, f)) * s; };
const dir = (x, y, z) => new T.Vector3(x, y, z).normalize();

const ramp = (pal, x, cuts) => { for (let i = 0; i < cuts.length; i++) if (x < cuts[i]) return pal[i + 1]; return pal[cuts.length + 1]; };
const TREE = 'c .05 .08 .3 5 @0,.15,0 N; k .3 .5 6 @0,.5,0 #2f9a4c; k .22 .42 6 @0,.8,0 #4fbf57', PALM = 'c .04 .07 .6 5 @.05,.3,0 r0,0,-10 N; k .3 .14 5 @.12,.62,0 #6fd35a; k .2 .12 5 @.12,.7,0 #8fe56a', ROCK = 'o .3 @0,.12,0 x1.2,.8,1 ';
const CLOUD = 's .32 @0,0,0 x1.3,.6,1 W; s .24 @.34,-.02,.05 x1.2,.6,1 W; s .22 @-.34,-.02,-.05 x1.2,.6,1 W; s .2 @.05,.12,.02 W';
const volcanoes = [dir(.3, .5, .8), dir(-.8, .1, .5), dir(.7, -.6, .3), dir(-.2, .7, -.7), dir(-.5, -.75, -.3), dir(.9, .2, -.5)];
const EYE = dir(.35, -.18, .92), BITE = dir(.72, .42, .55);
const cryoPlates = plates(34, 5), voidPlates = plates(26, 11), manoPlates = plates(40, 21);

// h(p): height above radius 1 · paint(p, h, slope): [colour, glow]
const LAND = {
  home: {
    liquid: {r: 1.0, wave: .0032, rough: .3}, clouds: [16, 1.17, '#ffffff'], atmos: '#6cc4ff',
    h: p => { const c = fbm(p, 1.55, 5, 3) + .04; return c > 0 ? .012 + step(c * .28, .03) : c * .25; },
    paint: (p, h, pal) => h < .004 ? [pal[0]] : [ramp(pal, h + noise(p.x * 9, p.y * 9, p.z * 9) * .012, [.024, .062, .1, .145])],
    props: [[150, (h) => h > .024 && h < .1, TREE, .06, .1], [40, h => h > .008 && h < .024, PALM, .06, .09], [26, h => h > .1, ROCK + '#9a8a78', .08, .14], [9, h => h < -.02, 'b .5 .14 .2 @0,.05,0 R; k .1 .2 4 @.34,.06,0 r0,45,-90 R; b .02 .5 .02 @0,.3,0 N; b .02 .36 .3 @.02,.34,.0 W', .06, .08, 1.004]],
  },
  emberholt: {
    liquid: {r: .992, wave: .004, glow: 1.5, solid: 1}, atmos: '#ff7a3c', smoke: volcanoes,
    h: p => { let h = .03 + fbm(p, 2.2, 4, 8) * .05; const k = ridge(p, 1.5, 4); h -= smooth(.8, .97, k) * .12; for (const c of volcanoes) { const d = p.distanceTo(c); if (d < .36) h = Math.max(h, d < .075 ? .17 : .035 + .19 * (1 - (d - .075) / .285) ** 1.5); } return h; },
    paint: (p, h, pal) => { for (const c of volcanoes) if (p.distanceTo(c) < .085) return [pal[6], 1.4]; return h < .004 ? [pal[1], .5] : [ramp([pal[0], pal[2], pal[3], pal[4], pal[5]], h + noise(p.x * 8, p.y * 8, p.z * 8) * .02, [.032, .062, .13])]; },
    props: [[70, h => h > .02 && h < .1, 'k .16 .6 5 @0,.25,0 #3a2430; k .1 .36 5 @.18,.12,.06 r0,0,-16 #4c2e38', .08, .16], [40, h => h > .02 && h < .1, 'o .2 @0,.1,0 #5a3a40; o .08 @0,.22,.08 C!', .07, .12]],
  },
  cryovane: {
    liquid: null, clouds: [8, 1.2, '#e8f6ff'], atmos: '#a4e4ff', aurora: ['#6dffc8', '#7cc8ff', '#c08aff'],
    h: p => { const c = cryoPlates(p); return .01 + c.h * .1 - (1 - smooth(0, .06, c.edge)) * (.03 + c.h * .06) + fbm(p, 3, 2) * .012; },
    paint: (p, h, pal) => { const c = cryoPlates(p); return c.edge < .028 ? [pal[6], .55] : c.edge < .075 ? [pal[1]] : [ramp([0, pal[4], pal[2], pal[3], pal[5]], c.h + noise(p.x * 5, p.y * 5, p.z * 5) * .3, [.22, .6, .85])]; },
    props: [[60, h => h > .03, 'k .12 .8 5 @0,.35,0 #c8ecff; k .08 .5 5 @.16,.2,.04 r0,0,-20 #a8dcfa; k .07 .4 5 @-.12,.16,.06 r14,0,18 #e8f8ff', .1, .24], [60, h => h > .02, 'c .04 .06 .2 5 @0,.1,0 N; k .26 .4 6 @0,.34,0 #dff4ff; k .18 .34 6 @0,.6,0 W', .06, .1]],
  },
  thornreach: {
    liquid: {r: .995, wave: .003, glow: .7}, atmos: '#d07aff', motes: '#ff9aff',
    h: p => step((fbm(p, 1.9, 4, 14) + .22) * .16, .026),
    paint: (p, h, pal) => [ramp([0, pal[1], pal[2], pal[3], pal[4], pal[5]], h + noise(p.x * 7, p.y * 7, p.z * 7) * .016, [.008, .035, .06, .095])],
    props: [[90, h => h > .01, 'k .1 .8 5 @0,.36,0 C!; k .07 .5 5 @.14,.2,0 r0,0,-24 #b86af0; k .06 .4 5 @-.1,.16,.08 r20,0,20 #e0b0ff', .1, .2], [16, h => h > .02, 'k .16 1.5 6 @0,.7,0 #c878ff; k .12 1 6 @.24,.42,.04 r0,0,-20 C!; k .1 .8 6 @-.2,.32,.1 r14,0,22 #8a48d8; k .08 .6 6 @.02,.2,-.22 r-28,0,0 A!', .22, .38], [70, h => h > .01, 'c .03 .05 .2 4 @0,.1,0 #4a2080; s .14 @0,.26,0 #ff8ae0', .06, .1]],
  },
  voidmere: {
    liquid: {r: .83, wave: .006, glow: 1.5, solid: 1}, atmos: '#8a6bff', chunks: '#4c4568', motes: '#b89aff',
    h: p => { const c = voidPlates(p); return c.h * .15 - .02 + fbm(p, 3.2, 3) * .03 - (1 - smooth(.015, .06, c.edge)) * .3; },
    paint: (p, h, pal) => { const c = voidPlates(p); return c.edge < .034 ? [pal[1], .55] : c.edge < .062 ? [pal[0], .2] : [ramp([0, pal[2], pal[3], pal[4], pal[5]], c.h + noise(p.x * 6, p.y * 6, p.z * 6) * .35, [.3, .65, .95])]; },
    props: [[50, h => h > .03, 'b .16 .7 .16 @0,.3,0 r0,20,8 #58507a; b .1 .4 .1 @.18,.16,.05 r0,40,-10 #6e64a0', .08, .18], [40, h => h > .03, 'k .1 .5 4 @0,.22,0 C!; k .06 .3 4 @.1,.1,.04 r0,0,-20 C!', .07, .13]],
  },
  solace: {
    liquid: {r: .985, wave: .002, rough: .25}, atmos: '#ffc27a', clouds: [5, 1.18, '#fff0d8'],
    h: p => { const w = fbm(p, 1.2, 3, 9), m = fbm(p, 1.7, 3, 31), dune = Math.abs(Math.sin(p.y * 13 + w * 9 + p.x * 3)); return w < -.36 ? (w + .36) * .28 : .012 + (1 - dune) * .035 * smooth(-.36, -.1, w) + (m > .34 ? step((m - .34) * .5, .032) + .035 : 0); },
    paint: (p, h, pal) => h < .002 ? [pal[1]] : [ramp(pal, h + noise(p.x * 6, p.y * 6, p.z * 6) * .012, [.012, .036, .062, .13])],
    props: [[60, h => h > .01 && h < .05, 'c .07 .08 .6 6 @0,.3,0 #4fa860; c .05 .05 .2 5 @.14,.34,0 r0,0,90 #4fa860; c .05 .05 .2 5 @.22,.44,0 #5fbf6c; s .05 @0,.62,0 I', .07, .12], [12, h => h > .01 && h < .05, 'k .5 .6 4 @0,.26,0 r0,45,0 #e8b060; k .12 .15 4 @0,.52,0 r0,45,0 G!', .13, .24], [14, h => h > .01 && h < .05, 't .3 .1 @0,.1,0 #c87848', .16, .28], [44, h => h < .004 && h > -.02, PALM, .06, .1]],
  },
  brume: {
    liquid: {r: 1.035, wave: .006, opacity: .62, puffy: 1}, atmos: '#a8f0e4', clouds: [30, 1.075, '#e4fbf6', 1.3], fog: 1.11, motes: '#ffd9a0',
    h: p => { const c = fbm(p, 2, 4, 40); return .02 + c * .07 + smooth(.25, .5, ridge(p, 2.4, 3) - .4) * .05; },
    paint: (p, h, pal) => [ramp([0, pal[3], pal[2], pal[4], pal[5]], h, [.02, .055, .1])],
    props: [[56, () => true, 'c .06 .1 1.5 6 @0,.7,0 #356a70; c .3 .12 .16 7 @0,1.46,0 #4a9a92; k .3 .3 7 @0,1.68,0 #7ed8c0; s .06 @.22,1.36,0 A!; s .05 @-.18,1.36,.1 A!', .1, .2], [30, () => true, 'k .3 1.8 5 @0,.8,0 #2c5662; k .2 1.2 5 @.26,.5,.06 #386c74', .11, .2]],
  },
  halo: {
    liquid: {r: .99, wave: .004, puffy: 1, glow: .15}, atmos: '#ffc8f4', clouds: [20, 1.14, '#fff2ff'], bigRing: 1, islands: 9, motes: '#ffe9a0',
    h: p => { const c = fbm(p, 1.7, 4, 55); return c > -.06 ? .018 + step((c + .06) * .22, .03) : c * .2; },
    paint: (p, h, pal) => [ramp([0, pal[1], pal[2], pal[3], pal[4], pal[5]], h + noise(p.x * 8, p.y * 8, p.z * 8) * .012, [.012, .05, .085, .12])],
    props: [[70, h => h > .015 && h < .09, 'c .03 .05 .3 5 @0,.15,0 #fff0ff; s .2 @0,.42,0 #ff9ad8; s .14 @.12,.52,.04 #ffb8e8', .07, .12], [16, h => h > .015, 'c .05 .05 .5 6 @.2,.25,0 W; c .05 .05 .5 6 @-.2,.25,0 W; b .56 .08 .14 @0,.54,0 W; b .3 .06 .1 @0,.62,0 G', .1, .16]],
  },
  cinderfall: {
    liquid: {r: 1.0, wave: .004, swell: .17, rough: .25, solid: 1}, atmos: '#9ae0f4', clouds: [16, 1.27, '#e4f0f4'],
    h: p => { const c = fbm(p, 2.6, 3, 70); return c > .42 ? (c - .42) * .5 + .01 : -.1; },
    paint: (p, h, pal) => [h > .04 ? '#7a8890' : '#5c6a74'],
    props: [[7, h => h < 0, 'b .9 .18 .34 @0,.02,0 r0,0,16 W; k .17 .34 4 @.56,.2,0 r0,45,-74 W; b .3 .16 .36 @-.2,.1,0 r0,0,16 A; b .2 .02 .9 @-.1,-.02,0 r0,0,16 R', .12, .15, 1.0]],
  },
  vespera: {
    liquid: null, atmos: '#ff9ad8', clouds: [34, 1.05, '#ffe0ec', 1.1], bolts: EYE, float: 1.05,
    h: p => { const d = p.distanceTo(EYE), a = Math.sin(p.y * 15 + fbm(p, 2.2, 3, 5) * 1.6) * .008; return d < .42 ? mix(-.07 + .07 * Math.sin(d * 34 - Math.atan2(p.y - EYE.y, p.x - EYE.x) * 2) * .35, a, smooth(.05, .42, d)) : a; },
    paint: (p, h, pal) => { const d = p.distanceTo(EYE), w = fbm(p, 2.2, 3, 5); if (d < .4) { const s = Math.sin(d * 34 - Math.atan2(p.y - EYE.y, p.x - EYE.x) * 2); if (d < .07) return [pal[6], 1]; if (s > .1) return [d < .25 ? pal[4] : pal[3]]; if (d < .32) return [pal[0]]; } const y = p.y * 5.2 + w * .8; return [pal[[0, 1, 2, 3, 4, 3, 2, 5, 2, 1, 3, 1][((Math.floor(y * 1.9) % 12) + 12) % 12]]]; },
    props: [],
  },
  auric: {
    liquid: null, atmos: '#cfeaff', clouds: [10, 1.22, '#f0f8ff'], slabs: 26,
    h: p => { const c = manoPlates(p); return step(c.h * .16 + fbm(p, 2, 3, 9) * .06, .04) - (1 - smooth(0, .05, c.edge)) * .05 + .02; },
    paint: (p, h, pal) => { const c = manoPlates(p); return c.edge < .022 ? [pal[0]] : c.edge < .055 ? [pal[1]] : [ramp([0, pal[4], pal[2], pal[3], pal[5]], h, [.03, .085, .14])]; },
    props: [[46, h => h > .02, 'b .4 .3 .34 @0,.12,0 r0,20,6 #e4eef6; b .26 .24 .24 @.24,.1,.14 r0,50,0 #c4d8e6; b .2 .2 .2 @.02,.34,0 r0,40,8 W', .1, .22], [8, h => h > .02, 'c .03 .03 .8 4 @0,.4,0 M; s .1 @0,.84,0 R!; b .24 .1 .24 @0,.05,0 A', .1, .14]],
  },
  nyxara: {
    liquid: {r: .996, wave: .003, glow: .4}, atmos: '#3adfd0', motes: '#8affe0', moreMotes: 1,
    h: p => { const c = fbm(p, 1.8, 4, 90), r = ridge(p, 1.3, 60); return .02 + c * .1 - smooth(.86, .97, r) * .09; },
    paint: (p, h, pal) => h < .006 ? [pal[1], .7] : [ramp([0, pal[2], pal[3], pal[4], pal[5]], h + noise(p.x * 7, p.y * 7, p.z * 7) * .015, [.035, .07, .12])],
    props: [[110, h => h > .012, 'c .05 .09 .5 5 @0,.25,0 #223c60; s .22 @0,.6,0 x1.3,.7,1.3 C!; s .05 @.1,.4,.08 C!', .06, .13], [60, h => h > .012, 'c .02 .03 .3 4 @0,.15,0 #2c5070; k .1 .16 5 @0,.36,0 A!', .06, .11], [30, h => h > .03, 'c .06 .1 .6 5 @0,.3,0 #1a3050; k .3 .6 6 @0,.8,0 #1f5a70; k .2 .4 6 @0,1.15,0 #2c7c88', .08, .15]],
  },
  terminus: {
    liquid: {r: .74, wave: .008, glow: 1.4, solid: 1}, atmos: '#ffa060', stream: BITE, chunks: '#7c645e',
    h: p => { const d = p.dot(BITE) + noise(p.x * 3, p.y * 3, p.z * 3) * .16, b = smooth(.36, .7, d), k = ridge(p, 1.6, 12); return .03 + fbm(p, 2.2, 4, 4) * .07 - smooth(.86, .97, k) * .07 - b * (.3 + noise(p.x * 9, p.y * 9, p.z * 9) * .14); },
    paint: (p, h, pal) => h < -.24 ? [pal[0], .8] : h < -.05 ? [noise(p.x * 9, p.y * 9, p.z * 9) > .05 ? pal[2] : pal[1], .12] : h < -.012 ? [pal[0], .5] : [ramp([0, pal[2], pal[3], pal[4], pal[5]], h, [.02, .055, .1])],
    props: [[44, h => h > .01, 'c .05 .09 .6 5 @0,.3,0 r0,0,8 #4a3838; c .03 .04 .3 4 @.12,.5,0 r0,0,-50 #4a3838; c .03 .04 .24 4 @-.06,.56,0 r0,0,46 #4a3838', .08, .13], [14, h => h > .01, 'b .24 .6 .24 @0,.28,0 #8a7468; b .24 .3 .24 @.3,.13,.05 #8a7468; b .14 .16 .02 @0,.3,.13 A!', .08, .13]],
  },
};

const UP = new T.Vector3(0, 1, 0), M = new T.Matrix4(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), V = new T.Vector3(), S3 = new T.Vector3();
const stand = (p, r, scale, turn = 0) => M.clone().compose(p.clone().multiplyScalar(r), Q.setFromUnitVectors(UP, p).multiply(Q2.setFromAxisAngle(UP, turn)).clone(), S3.set(scale, scale, scale));

function terrain(L, pal, detail) {
  const g = new T.IcosahedronGeometry(1, detail), a = g.attributes.position, n = a.count, c = new Float32Array(n * 3), w = new Float32Array(n), col = new T.Color(), seen = new Map(), mid = new T.Vector3(), p = new T.Vector3();
  for (let i = 0; i < n; i += 3) {
    mid.set(0, 0, 0); for (let j = 0; j < 3; j++) mid.add(p.fromBufferAttribute(a, i + j)); mid.normalize();
    const [color, glow = 0] = L.paint(mid, L.h(mid), pal); col.set(color); const shade = 1 + (noise(mid.x * 23, mid.y * 23, mid.z * 23)) * .13;
    for (let j = 0; j < 3; j++) { c[(i + j) * 3] = col.r * shade; c[(i + j) * 3 + 1] = col.g * shade; c[(i + j) * 3 + 2] = col.b * shade; w[i + j] = glow; }
  }
  for (let i = 0; i < n; i++) { p.fromBufferAttribute(a, i).normalize(); const k = (p.x * 1e4 | 0) + ',' + (p.y * 1e4 | 0) + ',' + (p.z * 1e4 | 0); let h = seen.get(k); if (h === undefined) seen.set(k, h = L.h(p)); p.multiplyScalar(1 + h); a.setXYZ(i, p.x, p.y, p.z); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('aGlow', new T.BufferAttribute(w, 1)); g.computeVertexNormals(); return g;
}
function liquidBall(r, color, detail, glow) {
  const g = new T.IcosahedronGeometry(r, detail), n = g.attributes.position.count, c = new Float32Array(n * 3), a = new T.Color(color), p = new T.Vector3();
  for (let i = 0; i < n; i += 3) { p.fromBufferAttribute(g.attributes.position, i); const s = 1 + noise(p.x * 5, p.y * 5, p.z * 5) * .28; for (let j = 0; j < 3; j++) c.set([a.r * s, a.g * s, a.b * s], (i + j) * 3); }
  g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setAttribute('aGlow', new T.BufferAttribute(new Float32Array(n).fill(glow), 1)); return g;
}
export function atmosphere(color, size = 1.2, power = 1) {
  return new T.Mesh(new T.IcosahedronGeometry(size, 12), new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.BackSide, blending: T.AdditiveBlending, uniforms: {c: {value: new T.Color(color)}, sun: shared.sun, k: {value: power}},
    vertexShader: 'varying vec3 n; varying vec3 v; varying vec3 w; void main(){ n = normalize(normalMatrix*normal); w = normalize(mat3(modelMatrix)*normal); vec4 p = modelViewMatrix*vec4(position,1.); v = normalize(-p.xyz); gl_Position = projectionMatrix*p; }',
    fragmentShader: 'varying vec3 n; varying vec3 v; varying vec3 w; uniform vec3 c; uniform vec3 sun; uniform float k; void main(){ float d = clamp(-dot(n,v),0.,1.); float a = pow(smoothstep(0.,.62,d),2.2); float l = .35+.65*smoothstep(-.5,.7,dot(w,sun)); gl_FragColor = vec4(c*a*l*k*.85, 1.); }'}));
}
shared.sun = {value: new T.Vector3(-.6, .5, .6).normalize()};

function ringMesh(inner, outer, a, b, seed = 1) {
  const g = new T.RingGeometry(inner, outer, 120, 9).toNonIndexed(), p = g.attributes.position, c = new Float32Array(p.count * 4), A = new T.Color(a), B = new T.Color(b), r = random(seed), bands = Array.from({length: 9}, () => [r(), r() < .16 ? .05 : .55 + r() * .45]);
  for (let i = 0; i < p.count; i += 3) { let d = 0; for (let j = 0; j < 3; j++) d += Math.hypot(p.getX(i + j), p.getY(i + j)); const k = Math.min(8, Math.floor((d / 3 - inner) / (outer - inner) * 9)), [t, o] = bands[k]; for (let j = 0; j < 3; j++) c.set([mix(A.r, B.r, t), mix(A.g, B.g, t), mix(A.b, B.b, t), o], (i + j) * 4); }
  g.setAttribute('color', new T.BufferAttribute(c, 4));
  const m = new T.Mesh(g, new T.MeshBasicMaterial({vertexColors: true, transparent: true, side: T.DoubleSide, depthWrite: false})); m.rotation.x = -Math.PI / 2; return m;
}
const points = (n, color, size, place) => {
  const g = new T.BufferGeometry(), a = new Float32Array(n * 3), k = new Float32Array(n); for (let i = 0; i < n; i++) { place(V, i); a.set([V.x, V.y, V.z], i * 3); k[i] = Math.random(); }
  g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('k', new T.BufferAttribute(k, 1));
  return new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: shared.time, c: {value: new T.Color(color)}, s: {value: size}, px: shared.px},
    vertexShader: 'attribute float k; varying float a; uniform float t,s,px; void main(){ vec3 p = position*(1.+.03*sin(t*.7+k*40.)); p.x += .03*sin(t*.5+k*90.); a = .5+.5*sin(t*(1.+k*2.)+k*50.); vec4 m = modelViewMatrix*vec4(p,1.); gl_PointSize = s*px*(.6+k*.8)/-m.z; gl_Position = projectionMatrix*m; }',
    fragmentShader: 'varying float a; uniform vec3 c; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(c*1.4,smoothstep(.5,0.,d)*a); }'}));
};
shared.px = {value: 900};

export const SLOTS = 12, MACHINE_SIZE = .155;
export function surfaceAt(id, p) { const L = LAND[id]; return Math.max(1 + L.h(p), L.float || (L.liquid ? L.liquid.r + (L.liquid.swell || 0) * .25 : 0)); }
export const shownFor = n => n <= 0 ? 0 : n <= 5 ? n : Math.min(SLOTS, 5 + Math.floor(Math.log2(n / 5) * 1.6));

// Slots are shared out so each kind of machine is spread evenly around the globe.
const slotCache = {};
function slots(id) {
  if (slotCache[id]) return slotCache[id]; const w = WORLD[id], r = random(id.length * 77 + w.c0), out = w.machines.map(() => []), N = 96;
  const pts = Array.from({length: N}, (_, i) => fib(N, i)).filter(p => Math.abs(p.y) < .86 && !(id === 'terminus' && p.dot(BITE) > .3) && !(id === 'vespera' && p.distanceTo(EYE) < .3) && !(id === 'emberholt' && volcanoes.some(c => p.distanceTo(c) < .2))); const ground = w.machines.map((m, i) => i).filter(i => !w.machines[i].orbit);
  for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
  pts.forEach((p, i) => { const t = ground[i % ground.length]; if (out[t].length < SLOTS) out[t].push(p); }); return slotCache[id] = out;
}

export function buildPlanet(id, look = {skin: 0, ring: 0, moon: 0}, {detail = 30, mini = false, shadows = false} = {}) {
  const w = WORLD[id], L = LAND[id], pal = w.skins[look.skin].pal, rnd = random(w.name.length * 991), acc = {C: look.skin ? pal[6] : w.C, A: w.A}, trash = [];
  const group = new T.Group(), spin = new T.Group(), sky = new T.Group(), flash = {value: 0}, updates = []; group.add(spin, sky);
  const solid = paint({flash}), add = (parent, geo, mat) => { const m = new T.Mesh(geo, mat); parent.add(m); trash.push(geo); return m; };
  const land = add(spin, terrain(L, pal, detail), solid); land.receiveShadow = shadows; land.castShadow = false;
  if (L.liquid) { const q = L.liquid, m = add(spin, liquidBall(q.r, pal[0], mini ? 10 : 26, q.glow ? 1 : 0), paint({wave: q.wave, glow: q.glow || 0, opacity: q.opacity || 1, rough: q.rough || .8, swell: q.swell || 0, flash})); m.receiveShadow = shadows; }
  if (L.fog && !mini) { const m = add(spin, liquidBall(L.fog, pal[0], 18, 0), paint({wave: .008, opacity: .2, rough: 1})); updates.push(dt => { m.rotation.y += dt * .03; }); }

  // plants, rocks and buildings that grow here
  const mySlots = slots(id), taken = mySlots.flat(), b = new Builder();
  for (const [count, where, text, lo, hi, fixed] of L.props) for (let i = 0; i < (mini ? count * .35 : count); i++) {
    for (let k = 0; k < 14; k++) { const p = V.set(rnd() * 2 - 1, rnd() * 2 - 1, rnd() * 2 - 1); if (p.lengthSq() > 1 || p.lengthSq() < .01) continue; const at = p.clone().normalize(), h = L.h(at); if (!where(h) || (!mini && taken.some(s => s.distanceToSquared(at) < .012))) continue; b.recipe(text, acc, stand(at, fixed || 1 + h - .004, (lo + rnd() * (hi - lo)) * (mini ? 1.3 : 1), rnd() * 7)); break; }
  }
  if (b.p.length) { const m = add(spin, b.build(), solid); m.castShadow = m.receiveShadow = shadows; }
  if (L.clouds) {
    const [count, r, color, big = 1] = L.clouds, puffs = [new Builder(), new Builder()];
    for (let i = 0; i < count; i++) { const p = fib(count, i), y = p.y * .8 + (rnd() - .5) * .2; p.set(p.x, y, p.z).normalize(); puffs[i % 2].recipe(CLOUD.replaceAll('W', color), {}, stand(p, r + rnd() * .05, (.2 + rnd() * .16) * big, rnd() * 7)); }
    const mat = paint({rough: 1, opacity: id === 'brume' || id === 'vespera' ? .85 : 1}); puffs.forEach((q, i) => { const m = add(sky, q.build(), mat); m.castShadow = shadows; updates.push(dt => { m.rotation.y += dt * (i ? .035 : .022); }); });
  }
  const air = atmosphere(look.skin ? pal[6] : L.atmos, 1.22, mini ? .8 : 1); group.add(air);

  if (L.bigRing) { const g = new Builder(); for (let i = 0; i < 48; i++) { const a = i / 48 * Math.PI * 2, base = new T.Matrix4().makeRotationY(a).multiply(new T.Matrix4().makeTranslation(1.62, 0, 0)); g.recipe(i % 4 ? 'b .2 .035 .2 G; b .06 .05 .2 @.1,0,0 #fff2c8' : 'b .26 .06 .2 #fff2c8; b .1 .12 .1 @0,.06,0 G; s .03 @0,.15,0 C!', acc, base); } const m = add(sky, g.build(), solid); m.rotation.set(.42, 0, .2); updates.push(dt => m.rotateY(dt * .04)); m.castShadow = shadows; }
  if (L.islands) { const g = new Builder(); for (let i = 0; i < L.islands; i++) { const p = fib(L.islands, i); g.recipe('k .5 .7 7 @0,-.3,0 r180,0,0 #8a68c8; c .5 .5 .1 7 @0,.08,0 #b8f0a0; c .03 .05 .3 5 @.1,.26,0 #fff0ff; s .2 @.1,.5,0 #ff9ad8; b .16 .2 .16 @-.18,.2,.1 W; k .14 .14 4 @-.18,.36,.1 r0,45,0 G', acc, stand(p, 1.24 + rnd() * .1, .14 + rnd() * .1, rnd() * 7)); } const m = add(sky, g.build(), solid); updates.push((dt, t) => { m.rotation.y += dt * .05; m.scale.setScalar(1 + Math.sin(t * .8) * .006); }); }
  if (L.slabs) { const g = new Builder(); for (let i = 0; i < L.slabs; i++) { const p = fib(L.slabs, i); g.recipe('b 1 .16 .7 r0,20,0 W; b .6 .14 .5 @.2,.12,.1 r0,50,0 #dcebf5; b .5 .12 .4 @-.24,-.1,-.1 r0,10,0 #b4cee0; k .08 .3 4 @.2,-.2,.1 r180,0,0 #c4ecff', acc, stand(p, 1.21 + rnd() * .06, .13 + rnd() * .12, rnd() * 7)); } const m = add(sky, g.build(), solid); m.castShadow = shadows; updates.push(dt => { m.rotation.y -= dt * .015; }); }
  if (L.chunks) { const g = new Builder(); for (let i = 0; i < 46; i++) { const a = rnd() * 7, r = 1.34 + rnd() * .3, s = .012 + rnd() ** 3 * .07; M.compose(V.set(Math.cos(a) * r, (rnd() - .5) * .3, Math.sin(a) * r), Q.setFromAxisAngle(dir(rnd(), rnd(), rnd()), rnd() * 6), S3.set(s, s * (.6 + rnd() * .6), s)); g.recipe('o 1 ' + (rnd() < .2 ? 'C!' : L.chunks), acc, M.clone()); } const m = add(sky, g.build(), solid); m.rotation.z = .3; updates.push(dt => m.rotateY(dt * .07)); }
  if (L.aurora && !mini) L.aurora.forEach((c, i) => {
    const g = new T.CylinderGeometry(1.05 - i * .13, .98 - i * .13, .3, 80, 1, true), m = new T.Mesh(g, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: {t: shared.time, c: {value: new T.Color(c)}, k: {value: i * 2.1}},
      vertexShader: 'varying vec2 u; uniform float t,k; void main(){ u = uv; vec3 p = position; float w = sin(uv.x*25.+t*.8+k)*.06+sin(uv.x*44.-t*1.1)*.03; p.xz *= 1.+w; p.y += w*.6; gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.); }',
      fragmentShader: 'varying vec2 u; uniform float t,k; uniform vec3 c; void main(){ float a = pow(1.-u.y,1.6)*smoothstep(0.,.12,u.y)*(.45+.55*sin(u.x*63.+t*.6+k)*sin(u.x*19.-t*.3)); gl_FragColor = vec4(c*max(a,0.)*.9,1.); }'})); m.position.y = .78 + i * .13; sky.add(m); trash.push(g); });
  if (L.motes && !mini) spin.add(points(L.moreMotes ? 220 : 90, L.motes, .05, v => { v.set(rnd() - .5, rnd() - .5, rnd() - .5).normalize().multiplyScalar(1.06 + rnd() * .25); }));
  if (L.stream) { // rubble pulled off toward the black hole
    const n = mini ? 30 : 110, m = new T.InstancedMesh(model('o 1 ' + L.chunks, acc), solid, n), k = Array.from({length: n}, () => [rnd(), rnd(), rnd(), .006 + rnd() ** 3 * .04]); spin.add(m); const side = new T.Vector3().crossVectors(BITE, UP).normalize(), up = new T.Vector3().crossVectors(side, BITE);
    updates.push((dt, t) => { k.forEach(([a, b, c, s], i) => { const u = (a + t * .028) % 1, spread = .34 * (1 - u * .75); V.copy(BITE).multiplyScalar(.8 + u * 1.7).addScaledVector(side, (b - .5) * spread + u * u * 1.0).addScaledVector(up, (c - .5) * spread - u * u * .3); Q.setFromAxisAngle(side, t * (.4 + b) + a * 9); const z = s * Math.min(1, u * 8) * (1 - u * u); m.setMatrixAt(i, M.compose(V, Q, S3.set(z, z, z))); }); m.instanceMatrix.needsUpdate = true; });
  }
  const smoke = []; if (L.smoke && !mini) { const m = new T.InstancedMesh(model('s 1 #6a4a50'), paint({rough: 1}), L.smoke.length * 5); spin.add(m); updates.push((dt, t) => { let i = 0; for (const c of L.smoke) for (let j = 0; j < 5; j++) { const u = (t * .16 + j / 5 + c.x) % 1, s = .014 + u * .045 * (1 - u * .4); V.copy(c).multiplyScalar(1.17 + u * .22); V.x += Math.sin(u * 5 + c.y * 9) * .02; const z = s * Math.min(1, (1 - u) * 3); m.setMatrixAt(i++, M.compose(V, Q.identity(), S3.set(z, z, z))); } m.instanceMatrix.needsUpdate = true; }); }
  if (L.bolts && !mini) { const l = new T.PointLight('#ffd0ff', 0, 1.4, 1.5); l.position.copy(L.bolts).multiplyScalar(1.15); spin.add(l); let next = 2; updates.push((dt, t) => { l.intensity = Math.max(0, l.intensity - dt * 22); if ((next -= dt) < 0) { l.intensity = 5 + Math.random() * 4; next = Math.random() < .4 ? .12 : 1.5 + Math.random() * 4; } }); }

  // looks the player bought
  if (look.ring) { const [, a, c] = w.rings[look.ring - 1], m = ringMesh(L.bigRing ? 1.86 : 1.5, L.bigRing ? 2.3 : 2.05, a, c, look.ring * 7); const holder = new T.Group(); holder.add(m); holder.rotation.set(.34, 0, -.16); group.add(holder); trash.push(m.geometry); updates.push(dt => { m.rotation.z += dt * .03; }); }
  if (look.moon) { const [, n, c] = w.moons[look.moon - 1], hue = new T.Color(c).multiplyScalar(.72), g = new T.IcosahedronGeometry(1, 4), a = g.attributes.position, cc = new Float32Array(a.count * 3), full = new T.Color(c);
    for (let i = 0; i < a.count; i += 3) { V.set(0, 0, 0); for (let j = 0; j < 3; j++) V.add(S3.fromBufferAttribute(a, i + j)); V.normalize(); const k = noise(V.x * 2.6, V.y * 2.6, V.z * 2.6) > .16 ? hue : full; for (let j = 0; j < 3; j++) cc.set([k.r, k.g, k.b], (i + j) * 3); }
    g.setAttribute('color', new T.BufferAttribute(cc, 3)); g.setAttribute('aGlow', new T.BufferAttribute(new Float32Array(a.count), 1)); trash.push(g);
    for (let i = 0; i < n; i++) { const m = new T.Mesh(g, solid); m.scale.setScalar([.15, .1, .07][i]); group.add(m); updates.push((dt, t) => { const a2 = t * (.2 - i * .04) + i * 2.4 + 1, r = 2.02 + i * .24; m.position.set(Math.cos(a2) * r, Math.sin(a2) * (.5 - i * .5), Math.sin(a2) * r); m.rotation.y = t * .3; }); } }

  // machines
  const machines = [], anims = [];
  if (!mini) w.machines.forEach((m, i) => {
    const mesh = new T.InstancedMesh(model(m.m, {C: w.C, A: w.A}), solid, SLOTS); mesh.count = 0; mesh.castShadow = shadows; mesh.frustumCulled = false; (m.orbit ? sky : spin).add(mesh);
    const pts = m.orbit ? null : mySlots[i], turn = Array.from({length: SLOTS}, () => rnd() * 6.28), rs = pts?.map(p => surfaceAt(id, p) - .006); machines.push({mesh, pts, rs, turn, orbit: m.orbit, pop: new Float32Array(SLOTS).fill(1), drop: new Float32Array(SLOTS), size: 1, bump: 0, dirty: true});
  });
  const place = (k, t) => {
    const mesh = k.mesh; for (let i = 0; i < mesh.count; i++) {
      const pop = k.pop[i], s = MACHINE_SIZE * k.size * Math.max(.001, pop) * (1 + k.bump * .35 * Math.sin((1 - k.bump) * 9));
      if (k.orbit) { const a = t * (.16 + i % 3 * .03) + i * 2.399, tilt = .5 * Math.sin(i * 1.7), r = 1.36 + (i % 4) * .055 + k.drop[i] * .6; V.set(Math.cos(a) * r, Math.sin(a) * r * Math.sin(tilt), Math.sin(a) * r * Math.cos(tilt)); const nx = V.clone().normalize(); Q.setFromUnitVectors(UP, nx).multiply(Q2.setFromAxisAngle(UP, -a + k.turn[0])); mesh.setMatrixAt(i, M.compose(V, Q, S3.set(s, s, s))); }
      else { const p = k.pts[i]; if (!p) continue; Q.setFromUnitVectors(UP, p).multiply(Q2.setFromAxisAngle(UP, k.turn[i] + (w.id === 'cinderfall' || w.id === 'vespera' ? Math.sin(t + i) * .15 : 0))); const bob = L.float || L.liquid?.swell ? Math.sin(t * .9 + i * 2) * .012 : 0; V.copy(p).multiplyScalar(k.rs[i] + k.drop[i] * .9 + bob); const sq = k.drop[i] ? 1.25 : 1; mesh.setMatrixAt(i, M.compose(V, Q, S3.set(s, s * sq * (.6 + .4 * Math.min(pop, 1.6)), s))); }
    } mesh.instanceMatrix.needsUpdate = true;
  };
  // Returns the spot where a newly bought machine lands, so the camera and effects can follow it.
  const setCount = (i, owned, level, animate, landed) => {
    const k = machines[i], n = Math.min(shownFor(owned), k.pts ? k.pts.length : SLOTS), old = k.mesh.count; k.mesh.count = n; k.size = 1 + Math.min(10, level) * .045; k.dirty = true; if (animate) k.bump = 1;
    if (!animate) return null; const fresh = []; for (let j = old; j < n; j++) { k.drop[j] = 1; k.pop[j] = .2; fresh.push(j); anims.push({k, j, t: -(j - old) * .09, landed}); }
    const j = fresh.length ? fresh[0] : Math.floor(Math.random() * n); return {p: k.pts?.[j] || null, r: k.pts ? k.rs[j] : 0, fresh: fresh.length > 0};
  };
  let time = 0;
  const update = (dt, t) => {
    time = t; for (const u of updates) u(dt, t); flash.value = Math.max(0, flash.value - dt * 3.2);
    for (let i = anims.length - 1; i >= 0; i--) { const a = anims[i], {k, j} = a; a.t += dt; const u = a.t / .42; if (u < 0) continue; if (u < 1) { k.drop[j] = 1 - u * u; k.pop[j] = .6 + u * .5; } else { if (!a.hit) { a.hit = true; k.drop[j] = 0; a.landed?.(k.pts?.[j] || null, k.pts ? k.rs[j] : 0); } const s = a.t - .42; k.pop[j] = 1 + Math.exp(-s * 7) * Math.sin(s * 26) * .55; if (s > .9) { k.pop[j] = 1; anims.splice(i, 1); } } k.dirty = true; }
    for (const k of machines) { if (k.bump > 0) { k.bump = Math.max(0, k.bump - dt * 2.2); k.dirty = true; } if (k.mesh.count && (k.dirty || k.orbit || L.float || L.liquid?.swell)) { place(k, t); k.dirty = false; } }
  };
  const dispose = () => { trash.forEach(g => g.dispose()); machines.forEach(k => k.mesh.dispose()); };
  return {id, group, spin, sky, air, flash, update, setCount, dispose, world: w, glow: look.skin ? pal[6] : w.C, atmos: L.atmos};
}

// The station grows part by part with its modules.
export function stationRecipe(l) {
  let s = 'c .26 .26 .9 8 @0,.6,0 W; c .3 .3 .12 8 @0,.6,0 C; k .26 .3 8 @0,1.2,0 M; c .2 .1 .2 8 @0,.06,0 D; b .14 .14 .04 @0,.8,.25 B!; b .14 .14 .04 @0,.4,.25 B!; b 1.2 .06 .08 @0,.6,0 M';
  for (let i = 0; i < l.prod; i++) { const x = .62 + Math.floor(i / 2) * .3; s += `; b .26 .02 .62 @${i % 2 ? -x : x},.6,0 #2f5fc8; b .27 .03 .04 @${i % 2 ? -x : x},.6,0 G; b .3 .05 .05 @${i % 2 ? -x : x},.6,0 M`; }
  for (let i = 0; i < l.click; i++) s += `; c ${.2 - i * .012} ${.2 - i * .012} .08 6 @0,${1.36 + i * .1},0 ${i % 2 ? 'O' : 'G'}`; if (l.click) s += `; s .07 @0,${1.44 + l.click * .1},0 Y!`;
  for (let i = 0; i < l.salvage; i++) { const a = i * 72; s += `; c .02 .02 .4 4 @${(Math.cos(a / 57.3) * .42).toFixed(2)},1,${(Math.sin(a / 57.3) * .42).toFixed(2)} M; c .16 .03 .08 7 @${(Math.cos(a / 57.3) * .42).toFixed(2)},1.22,${(Math.sin(a / 57.3) * .42).toFixed(2)} P; s .04 @${(Math.cos(a / 57.3) * .42).toFixed(2)},1.3,${(Math.sin(a / 57.3) * .42).toFixed(2)} I!`; }
  for (let i = 0; i < l.fab; i++) s += `; c ${.26 + i * .04} ${.26 + i * .04} .1 8 @0,${-.1 - i * .15},0 T; c ${.28 + i * .04} ${.28 + i * .04} .03 8 @0,${-.1 - i * .15},0 E!`;
  return s;
}
