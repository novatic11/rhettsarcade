// The people of Super City. Everyone has 15 joints. Alive, their feet really step and their knees bend to match; a knock turns them into a ragdoll that kicks, lands and gets back up.
import * as T from '../vendor/three.min.js';
import { S, get, groundBelow, SIZE, SEA, loadedAt } from './world.js';
import { bodies, bodyAt } from './bodies.js';

export const people = [];
export const say = { fn() { }, yell() { }, splash() { }, air() { } };
const J = 15, PARTS = 27, MAX = 150; // head neck pelvis | elbowL handL elbowR handR | kneeL footL kneeR footR | shL shR hipL hipR
const REST = [[0, 1.66, 0.01], [0, 1.47, 0], [0, 0.95, 0], [-0.27, 1.15, 0], [-0.28, 0.9, 0.05], [0.27, 1.15, 0], [0.28, 0.9, 0.05], [-0.1, 0.5, 0.02], [-0.1, 0.09, 0], [0.1, 0.5, 0.02], [0.1, 0.09, 0], [-0.22, 1.4, 0], [0.22, 1.4, 0], [-0.1, 0.92, 0], [0.1, 0.92, 0]];
const STICKS = [[0, 1], [1, 11], [1, 12], [11, 12], [13, 14], [2, 13], [2, 14], [11, 13], [12, 14], [11, 14], [12, 13], [1, 2], [11, 3], [3, 4], [12, 5], [5, 6], [13, 7], [7, 8], [14, 9], [9, 10], [0, 11], [0, 12]].map(([a, b]) => [a, b, Math.hypot(...REST[a].map((v, i) => v - REST[b][i]))]);
const MINS = [[13, 8, 0.45], [14, 10, 0.45], [7, 9, 0.16], [8, 10, 0.16], [0, 2, 0.6], [4, 2, 0.22], [6, 2, 0.22], [7, 11, 0.5], [9, 12, 0.5]];
const SKIN = ['#f2c9a5', '#e0a77c', '#c68958', '#9a6238', '#6e432a', '#fbd9bd'], HAIR = ['#2a1d17', '#5b3820', '#a8672c', '#e0b455', '#1a1a20', '#b8b4ae', '#a33b22'], TOP = ['#d6453d', '#2f6fc4', '#f0b52d', '#3b9a63', '#f4f1ea', '#2e3340', '#8a4fb0', '#ef8fa8', '#36a7ad', '#e57b31'], LEG = ['#2c3a5c', '#4a4f5c', '#8a7350', '#23252c', '#6c7f99', '#d8cdb5'];
const PANIC = ['AAAH!', 'RUN!', 'MY CAR!', 'NOT AGAIN!', 'I JUST PAID RENT!', 'NOPE NOPE NOPE', 'CALL SOMEBODY!', 'MY LUNCH!', 'WHY US?', 'TAXI! TAXI!'], UP = ['ow.', 'I\u2019m okay!', 'who did that?', 'my back...', 'again! again!', 'worst Monday', 'am I flying?'];
let mesh, t0 = 0, map; const c0 = new T.Color(), pick = a => a[Math.random() * a.length | 0], rn = (a, b) => a + Math.random() * (b - a);

export function initPeople(scene) {
  mesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), MAX * PARTS); mesh.frustumCulled = false; mesh.castShadow = true; mesh.receiveShadow = true; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  mesh.instanceMatrix.array.fill(0); for (let i = 0; i < MAX * PARTS; i++) mesh.setColorAt(i, c0.set('#fff')); scene.add(mesh);
}
function dress(p) {
  const skin = pick(SKIN), hair = pick(HAIR), top = pick(TOP), leg = pick(LEG), shoe = pick(['#26262b', '#f1f0ec', '#8c3b2a', '#4a3524']), job = Math.random();
  p.look = { kind: job < 0.1 ? 'builder' : job < 0.2 ? 'suit' : job < 0.27 ? 'cop' : job < 0.36 ? 'dress' : 'casual', long: Math.random() < 0.45, shorts: Math.random() < 0.25, sleeves: Math.random() < 0.5, pack: Math.random() < 0.22, hat: Math.random() < 0.18, beard: Math.random() < 0.14 };
  const k = p.look, c = { skin, hair, top, leg, shoe, extra: pick(TOP) };
  if (k.kind === 'builder') { c.top = '#f58a1f'; c.leg = '#3b4560'; c.extra = '#ffd027'; k.hat = true; k.sleeves = true; k.pack = false; k.shorts = false; } if (k.kind === 'suit') { c.top = pick(['#2b2f3a', '#3c4257', '#5a4a3c']); c.leg = c.top; c.shoe = '#1b1a1d'; c.extra = pick(['#c0392f', '#2f6fc4', '#e0b040']); k.sleeves = true; k.shorts = k.hat = k.pack = false; } if (k.kind === 'cop') { c.top = '#2f4a86'; c.leg = '#1f2b4c'; c.extra = '#1f2b4c'; k.hat = true; k.shorts = k.pack = false; } if (k.kind === 'dress') { c.leg = c.skin; k.long = true; k.shorts = false; k.pack = false; }
  p.c = c; const col = [skin, hair, hair, '#15151a', '#15151a', c.top, k.kind === 'dress' ? c.top : c.leg, k.sleeves ? c.top : skin, k.sleeves ? c.top : skin, k.sleeves ? c.top : skin, k.sleeves ? c.top : skin, skin, skin, c.leg, c.leg, k.shorts ? skin : c.leg, k.shorts ? skin : c.leg, c.shoe, c.shoe, c.extra, c.extra, k.kind === 'builder' ? '#f7f26a' : k.kind === 'cop' ? '#f2c43c' : k.kind === 'suit' ? '#f4f1ea' : new T.Color(c.extra).multiplyScalar(0.6).getStyle(), c.top, skin, '#1a1b22', '#5b1f1f', '#9fd8ff'];
  if (!k.sleeves) { col[7] = col[8] = c.top; } col.forEach((v, i) => mesh.setColorAt(p.i * PARTS + i, c0.set(v))); mesh.instanceColor.needsUpdate = true;
}
/* ---------- where they go: everybody lives within a few blocks of the player ---------- */
const focus = { x: 0, z: 0 }; export function setFocus(x, z) { focus.x = x; focus.z = z; }
function cellAt(x, z) { const { xs, zs } = map, i = Math.floor((x / S - xs[0]) / (xs[1] - xs[0])), j = Math.floor((z / S - zs[0]) / (zs[1] - zs[0])); return [Math.max(0, Math.min(xs.length - 2, i)), Math.max(0, Math.min(zs.length - 2, j))]; }
function ring(p) { const { xs, zs } = map, [i, j] = p.block, o = (9 + 2.5) * S + p.off, x0 = xs[i] * S + o, x1 = xs[i + 1] * S - o, z0 = zs[j] * S + o, z1 = zs[j + 1] * S - o; p.ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
function onPath(p, far = 0) { // a random place on the pavement around a nearby block
  const beach = map.sand && focus.z > map.sand[0] * S - 45 && Math.random() < 0.45; p.sand = beach; const [ci, cj] = cellAt(focus.x, focus.z);
  for (let k = 0; k < 14; k++) {
    if (beach) { p.x = focus.x + rn(-75, 75); p.z = rn(map.sand[0], map.sand[1]) * S; p.tx = p.x; p.tz = p.z; p.block = [ci, cj]; ring(p); }
    else { const i = ci + Math.round(rn(-2.4, 2.4)), j = cj + Math.round(rn(-2.4, 2.4)); if (!map.dry(i, j)) continue; p.block = [i, j]; ring(p); p.leg = Math.random() * 4 | 0; p.dir = Math.random() < 0.5 ? 1 : -1; const a = p.ring[p.leg], b = p.ring[(p.leg + 1) % 4], q = Math.random(); p.x = a[0] + (b[0] - a[0]) * q; p.z = a[1] + (b[1] - a[1]) * q; if (p.dir > 0) p.leg = (p.leg + 1) % 4; p.tx = p.ring[p.leg][0]; p.tz = p.ring[p.leg][1]; }
    const d = Math.hypot(p.x - focus.x, p.z - focus.z); if (p.x < 2 || p.x > SIZE - 2 || d > 105 || d < far || !loadedAt(p.x, p.z)) continue; place(p); if (!solid(p.x, p.y + 0.3, p.z) && !solid(p.x, p.y + 1.2, p.z)) return true;
  } return false;
}
function place(p) { const g = groundBelow(p.x, 7.4, p.z, 14); p.y = g < 0 ? 5 : g; }
const NEWP = i => ({ i, x: 0, y: -50, z: 0, yaw: rn(0, 6), off: rn(-0.3, 1.1), h: rn(0.9, 1.08), ph: Math.random(), sp: rn(1.15, 1.7), v: 0, mode: 'walk', panic: 0, t: 0, still: 0, P: new Float32Array(J * 3), O: new Float32Array(J * 3), L: new Float32Array(J * 3), L0: new Float32Array(J * 3), mix: 1, act: 'go', at: 0, seed: Math.random() * 99, hy: 0, hp: 0, air: 0, sand: false, stuck: 0, block: [0, 0], style: Math.random(), turn: 0 });
export function spawnPeople(m, n) {
  map = m; people.length = 0; mesh.instanceMatrix.array.fill(0); mesh.count = MAX * PARTS;
  for (let i = 0; i < Math.min(MAX, n); i++) { const p = NEWP(i); if (!onPath(p)) { p.x = focus.x; p.z = focus.z; p.lost = true; } people.push(p); dress(p); pose(p, 0, 0); }
}

/* ---------- poses ---------- */
const H = new Float32Array(J * 3), ease = k => k * k * (3 - 2 * k), TAU = Math.PI * 2;
const sj = (j, x, y, z) => { H[j * 3] = x; H[j * 3 + 1] = y; H[j * 3 + 2] = z; };
// Two bones from a to b: where the middle joint has to be. (fx, fz) is the way it bends.
function bend(a, mid, b, l1, l2, fx, fy, fz) { const A = a * 3, B = b * 3; let x = H[B] - H[A], y = H[B + 1] - H[A + 1], z = H[B + 2] - H[A + 2], d = Math.hypot(x, y, z) || 1e-4; const m = (l1 + l2) * 0.995; if (d > m) { const k = m / d; H[B] = H[A] + x * k; H[B + 1] = H[A + 1] + y * k; H[B + 2] = H[A + 2] + z * k; x *= k; y *= k; z *= k; d = m; } const q = (l1 * l1 - l2 * l2 + d * d) / (2 * d), r = Math.sqrt(Math.max(0, l1 * l1 - q * q)); x /= d; y /= d; z /= d; let k = fx * x + fy * y + fz * z, bx = fx - k * x, by = fy - k * y, bz = fz - k * z; const bl = Math.hypot(bx, by, bz) || 1; sj(mid, H[A] + x * q + bx / bl * r, H[A + 1] + y * q + by / bl * r, H[A + 2] + z * q + bz / bl * r); }
const arm = (side, sw, el, out = 0.05) => { const sh = side < 0 ? 11 : 12, e = side < 0 ? 3 : 5, h = e + 1, s = sh * 3, c = Math.cos(sw), n = Math.sin(sw); sj(e, H[s] + side * out, H[s + 1] - c * 0.26, H[s + 2] + n * 0.26); const a = sw + el; sj(h, H[e * 3] - side * out * 0.5, H[e * 3 + 1] - Math.cos(a) * 0.25, H[e * 3 + 2] + Math.sin(a) * 0.25); };
const reach = (side, x, y, z, fx = 0, fy = -0.7, fz = -0.5) => { const sh = side < 0 ? 11 : 12, e = side < 0 ? 3 : 5; sj(e + 1, x, y, z); bend(sh, e, e + 1, 0.27, 0.26, fx + side * 0.6, fy, fz); };
function body(px, py, pz, lean, twist, tilt, hipT) { // pelvis first, then the spine, shoulders and head on top of it
  const c = Math.cos(hipT), s = Math.sin(hipT); sj(2, px, py, pz); sj(13, px - 0.1 * c, py - 0.03 + tilt * 0.5, pz + 0.1 * s); sj(14, px + 0.1 * c, py - 0.03 - tilt * 0.5, pz - 0.1 * s);
  const nx = px - tilt * 0.6, ny = py + 0.52 * Math.cos(lean), nz = pz + 0.52 * Math.sin(lean), c2 = Math.cos(twist), s2 = Math.sin(twist); sj(1, nx, ny, nz); sj(11, nx - 0.22 * c2, ny - 0.06 - tilt * 0.4, nz + 0.22 * s2); sj(12, nx + 0.22 * c2, ny - 0.06 + tilt * 0.4, nz - 0.22 * s2); sj(0, nx * 0.7, ny + 0.19 * Math.cos(lean * 0.5), nz + 0.19 * Math.sin(lean * 0.5) + 0.02);
}
function foot(side, ph, stride, stance, lift, px, wide) { // one foot through its step: planted, peeling off, swinging, landing
  const f = (ph % 1 + 1) % 1; let z, y = 0.09; if (f < stance) { const k = f / stance; z = stride * (0.5 - k); if (k > 0.72) y += (k - 0.72) * 0.36 * (1 + lift); } else { const k = (f - stance) / (1 - stance), e = ease(k); z = stride * (e - 0.5); y += Math.sin(Math.PI * Math.min(1, k * 1.06)) * lift * (1.15 - 0.5 * k) + (1 - k) * (1 - k) * 0.1 * (1 + lift); } const j = side < 0 ? 8 : 10; sj(j, px * 0.4 + side * wide, Math.max(0.085, y), z); }
const legs = () => { bend(13, 7, 8, 0.43, 0.43, -0.1, 0, 1); bend(14, 9, 10, 0.43, 0.43, 0.1, 0, 1); };
function pose(p, sp, dt) { // fills p.P from whatever this person is doing
  const t = t0 + p.seed, run = ease(Math.max(0, Math.min(1, (sp - 2.1) / 1.6))), go = Math.min(1, sp / 0.9), a = p.ph * TAU;
  if (p.act === 'go' || sp > 0.25) {
    const stance = 0.62 - run * 0.27, stride = sp < 0.05 ? 0 : p.cyc * stance, bob = (Math.cos(a * 2 - 0.5) * (0.018 + run * 0.045)) * go, side = Math.sin(a) * 0.028 * go * (1 - run * 0.5), tw = Math.cos(a) * (0.13 + run * 0.2) * go;
    body(side, 0.93 - run * 0.05 + bob, run * 0.05, 0.035 + run * 0.3 + Math.max(0, p.acc || 0) * 0.02, tw, side * 0.9 - p.turn * 0.05 * (0.3 + run), -tw * 0.75); foot(-1, p.ph, stride, stance, (0.07 + run * 0.24) * go, side, 0.1 - run * 0.03); foot(1, p.ph + 0.5, stride, stance, (0.07 + run * 0.24) * go, side, 0.1 - run * 0.03); legs();
    const sw = Math.cos(a), w1 = (0.5 + run * 0.45) * go, el = 0.28 + run * 1.35; const wild = p.panic > 0 && run > 0.5 ? p.style : 1;
    if (wild < 0.3) { for (const s of [-1, 1]) { const q = t * 13 + s * 1.3; reach(s, s * (0.36 + Math.sin(q) * 0.16), 1.86 + Math.sin(q * 1.3) * 0.08, 0.1 + Math.cos(q) * 0.12, s * 0.6, 0, -0.3); } }
    else if (wild < 0.5) { for (const s of [-1, 1]) reach(s, s * 0.14, 1.72 + Math.sin(a * 2) * 0.02, H[2] - 0.02, s, -0.1, 0.3); }
    else { arm(-1, -sw * w1 - 0.05, el + Math.max(0, -sw) * 0.35 * go); arm(1, sw * w1 - 0.05, el + Math.max(0, sw) * 0.35 * go); if (p.panic <= 0 && p.style < 0.16) reach(1, 0.1, 1.28 + bob, 0.34, 0.4, -1, 0); else if (p.panic <= 0 && p.style > 0.9) reach(-1, -0.17, 1.58 + bob, 0.1, -1, -0.5, 0); }
  } else {
    const br = Math.sin(t * 1.9) * 0.006, wt = Math.sin(t * 0.55), q = p.at; let low = 0, lean = 0.02, tw = wt * 0.05, dance = 0; if (p.act === 'cower') { low = 0.42; lean = 0.85; } if (p.act === 'dance') { dance = 1; tw = Math.sin(t * 6.4) * 0.35; low = 0.05 + Math.abs(Math.sin(t * 6.4)) * 0.07; } if (p.act === 'stretch') lean = -0.12 * Math.sin(Math.min(1, q / 1.2) * Math.PI);
    if (p.act === 'cheer') low = 0.03 - Math.abs(Math.sin(t * 7)) * 0.09;
    body(wt * 0.035 * (1 - dance) + dance * Math.sin(t * 6.4) * 0.07, 0.93 - low + br, -lean * 0.12, lean, tw, wt * 0.03, -tw * 0.5); const up = p.act === 'cheer' ? Math.max(0, -low) : 0; sj(8, -0.12 - dance * 0.05, 0.09 + up + dance * Math.max(0, Math.sin(t * 6.4)) * 0.1, 0.03 + low * 0.3); sj(10, 0.12 + dance * 0.05, 0.09 + up + dance * Math.max(0, -Math.sin(t * 6.4)) * 0.1, -0.04 - low * 0.35); legs();
    const sh = H[34]; switch (p.act) {
      case 'phone': reach(1, 0.1, sh - 0.13 + br, 0.3, 0.3, -1, 0); reach(-1, -0.02, sh - 0.16 + Math.sin(t * 9) * 0.008, 0.28, -0.3, -1, 0); break;
      case 'call': reach(1, 0.15, 1.6, 0.06, 1, -0.5, 0.2); arm(-1, 0.25 + Math.max(0, Math.sin(t * 2.3)) * 0.7, 0.7 + Math.sin(t * 3.1) * 0.4, 0.1); break;
      case 'chat': { const g = Math.sin(t * 2.7) * Math.sin(t * 0.9), g2 = Math.sin(t * 3.3 + 2); reach(1, 0.24 + g * 0.1, sh - 0.2 + g2 * 0.11, 0.27 + g * 0.05); reach(-1, -0.22 + g2 * 0.06, sh - 0.3 + Math.max(0, g) * 0.16, 0.22); break; }
      case 'film': reach(1, 0.09, 1.56, 0.36, 0.5, -1, 0); reach(-1, -0.07, 1.55, 0.35, -0.5, -1, 0); break;
      case 'wave': arm(-1, 0.02, 0.2); reach(1, 0.38 + Math.sin(t * 9) * 0.13, 1.84, 0.08, 1, -0.3, 0); break;
      case 'stretch': { const k = Math.sin(Math.min(1, q / 1.2) * Math.PI * 0.5) * (q > 2 ? Math.max(0, 1 - (q - 2) * 2) : 1); for (const s of [-1, 1]) reach(s, s * (0.28 - k * 0.14), 0.92 + k * 1.02, 0.05 - k * 0.1, s, 0, -0.3); break; }
      case 'cheer': for (const s of [-1, 1]) reach(s, s * 0.3, 1.86 + up + Math.sin(t * 14 + s) * 0.05, 0.05, s, 0, 0); break;
      case 'cower': for (const s of [-1, 1]) reach(s, s * 0.1, H[1] + 0.1 + Math.sin(t * 26) * 0.006, H[2] + 0.02, s, -0.2, 0.4); break;
      case 'dance': for (const s of [-1, 1]) { const b = Math.sin(t * 6.4 + s * 0.6); reach(s, s * (0.3 + b * 0.05), 1.35 + s * b * 0.35, 0.25 + b * 0.08, s, -0.4, -0.2); } break;
      default: arm(-1, 0.03 + wt * 0.03, 0.18); if (p.style > 0.6) reach(1, 0.2, 1.0, 0.06, 0.9, 0, -0.9); else arm(1, 0.03 - wt * 0.03, 0.2);
    }
  }
  const L = p.L; if (p.mix < 1) { p.mix = Math.min(1, p.mix + dt * (p.fast || 4.5)); const e = ease(p.mix); for (let i = 0; i < J * 3; i++) L[i] = p.L0[i] + (H[i] - p.L0[i]) * e; } else L.set(H);
  toWorld(p, L, p.P);
}
function toWorld(p, L, out) { const s = Math.sin(p.yaw), c = Math.cos(p.yaw), h = p.h; for (let j = 0; j < J * 3; j += 3) { const x = L[j] * h, z = L[j + 2] * h; out[j] = p.x + c * x + s * z; out[j + 1] = p.y + L[j + 1] * h; out[j + 2] = p.z - s * x + c * z; } }
function act(p, a, secs = 0, fast = 4.5) { if (p.act === a) { p.hold = Math.max(p.hold || 0, secs); return; } p.L0.set(p.L); p.mix = 0; p.fast = fast; p.act = a; p.at = 0; p.hold = secs; }
/* ---------- ragdoll ---------- */
export function knock(p, vx, vy, vz, spin = 2) {
  const dt = 1 / 60, was = p.mode === 'rag'; if (!was) { p.mode = 'rag'; p.t = 0; p.air = 0; p.top = p.y; if (Math.random() < 0.35) say.yell(p); }
  p.still = 0; const k = new T.Vector3(rn(-spin, spin), rn(-spin, spin), rn(-spin, spin)), X = p.P[6], Y = p.P[7], Z = p.P[8];
  for (let j = 0; j < J; j++) { const a = j * 3, rx = p.P[a] - X, ry = p.P[a + 1] - Y, rz = p.P[a + 2] - Z, wx = vx + k.y * rz - k.z * ry, wy = vy + k.z * rx - k.x * rz, wz = vz + k.x * ry - k.y * rx; if (!was) { p.O[a] = p.P[a]; p.O[a + 1] = p.P[a + 1]; p.O[a + 2] = p.P[a + 2]; } p.O[a] -= wx * dt; p.O[a + 1] -= wy * dt; p.O[a + 2] -= wz * dt; }
}
const solid = (x, y, z) => get(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S));
function ragdoll(p, dt) {
  const { P, O } = p, g = 15 * dt * dt; let mv = 0, ground = false, sea = false;
  if (p.air > 0.18 && p.t < 6) { const q = p.t * 15 + p.seed, k = Math.min(1, p.air * 2) * 0.011; for (const [j, f, u] of [[4, 0, 1], [6, 2.2, 1], [8, 1, 0.7], [10, 3.6, 0.7]]) { const a = j * 3, x = Math.cos(q + f) * k * u, y = Math.sin(q + f) * k * u; O[a] -= x; O[a + 1] -= y; O[a + 2] -= Math.cos(q * 0.8 + f) * k * 0.7 * u; O[6] += x; O[7] += y; } } // arms and legs windmill in the air
  for (let j = 0; j < J; j++) { const a = j * 3; for (let c = 0; c < 3; c++) { let v = (P[a + c] - O[a + c]) * 0.998; v = Math.max(-0.7, Math.min(0.7, v)); O[a + c] = P[a + c]; P[a + c] += v - (c === 1 ? g : 0); mv += v * v; } }
  for (let it = 0; it < 5; it++) {
    for (const [a, b, l] of STICKS) { const A = a * 3, B = b * 3, x = P[B] - P[A], y = P[B + 1] - P[A + 1], z = P[B + 2] - P[A + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-4, k = (d - l * p.h) / d * 0.5; P[A] += x * k; P[A + 1] += y * k; P[A + 2] += z * k; P[B] -= x * k; P[B + 1] -= y * k; P[B + 2] -= z * k; }
    for (const [a, b, l] of MINS) { const A = a * 3, B = b * 3, x = P[B] - P[A], y = P[B + 1] - P[A + 1], z = P[B + 2] - P[A + 2], d = Math.sqrt(x * x + y * y + z * z) || 1e-4; if (d > l) continue; const k = (d - l) / d * 0.5; P[A] += x * k; P[A + 1] += y * k; P[A + 2] += z * k; P[B] -= x * k; P[B + 1] -= y * k; P[B + 2] -= z * k; }
    for (let j = 0; j < J; j++) {
      const a = j * 3, r = j === 0 ? 0.15 : j < 3 || j > 10 ? 0.12 : 0.06, x = P[a], y = P[a + 1], z = P[a + 2];
      if (solid(x, y - r, z)) { const top = (Math.floor((y - r) / S) + 1) * S + r; if (!solid(x, top + 0.02, z) && top - y < 0.5) { P[a + 1] = top; O[a] += (P[a] - O[a]) * 0.35; O[a + 2] += (P[a + 2] - O[a + 2]) * 0.35; if (O[a + 1] > P[a + 1]) O[a + 1] = P[a + 1] - (O[a + 1] - P[a + 1]) * 0.25; ground = true; }
        else if (solid(x, y, z)) { const ox = O[a], oz = O[a + 2]; if (!solid(ox, y, z)) { P[a] = ox; O[a] = ox + (x - ox) * 0.3; } else if (!solid(x, y, oz)) { P[a + 2] = oz; O[a + 2] = oz + (z - oz) * 0.3; } else if (!solid(ox, O[a + 1], oz)) { P[a] = ox; P[a + 1] = O[a + 1]; P[a + 2] = oz; } else P[a + 1] += 0.12; } }
      else if (solid(x, y + r, z) && P[a + 1] > O[a + 1]) P[a + 1] = O[a + 1];
      if (P[a + 1] < SEA && !solid(x, y, z)) { sea = true; P[a + 1] += (SEA - P[a + 1]) * 0.05; O[a] += (P[a] - O[a]) * 0.06; O[a + 1] += (P[a + 1] - O[a + 1]) * 0.1; O[a + 2] += (P[a + 2] - O[a + 2]) * 0.06; }
    }
  }
  p.x = P[6]; p.y = P[7]; p.z = P[8]; p.t += dt; if (ground || sea) { if (p.air > 1.1) { say.air(p, p.air); if (sea) say.splash(p.x, p.z); } p.air = 0; } else p.air += dt;
  if ((ground || sea) && mv < 0.004) p.still += dt; if (p.still > 1.6 || p.t > 14 || p.y < -6) getUp(p, sea || p.y < 0);
}
const KN = new Float32Array(J * 3);
function getUp(p, lost) { if (lost || p.x < 1 || p.z < 1 || p.x > SIZE - 1 || p.z > SIZE - 1) { respawn(p); return; } const g = groundBelow(p.x, p.y + 0.6, p.z, 8); if (g < 0) { respawn(p); return; } p.y = g; p.mode = 'up'; p.t = 0; p.F = p.P.slice(); p.yaw = Math.atan2(p.P[0] - p.P[6], p.P[2] - p.P[8]); if (Math.random() < 0.3) say.fn(p, pick(UP)); }
function rise(p, dt) { // roll onto hands and knees, one foot under, push up, dust off
  p.t += dt; const t = p.t, kneel = ease(Math.min(1, t / 0.55)), up = ease(Math.max(0, Math.min(1, (t - 0.6) / 0.75))), dust = Math.max(0, Math.sin(Math.max(0, t - 1.35) * 12)) * (t > 1.35 ? 1 : 0);
  body(0, 0.46 + up * 0.47, -0.12 + up * 0.12, 1.25 * (1 - up) + 0.03 + dust * 0.16, 0, Math.sin(t * 5) * 0.05 * (1 - up), 0); sj(8, -0.13, 0.09, -0.42 + up * 0.44); sj(10, 0.13, 0.09, 0.1 - up * 0.1); legs(); const lo = 0.08 + up * 0.75; reach(-1, -0.2, lo, 0.42 - up * 0.3, -1, 0.1, -0.4); reach(1, 0.2, lo + up * dust * 0.3, 0.44 - up * 0.3, 1, 0.1, -0.4); p.L.set(H); toWorld(p, H, KN); for (let i = 0; i < J * 3; i++) p.P[i] = p.F[i] + (KN[i] - p.F[i]) * kneel;
  if (t > 1.85) { p.mode = 'walk'; p.v = 0; p.act = 'up'; if (Math.random() < 0.25) { act(p, pick(['film', 'call', 'cheer']), rn(2, 4)); home(p); } else { act(p, 'go'); flee(p, p.x + rn(-3, 3), p.z + rn(-3, 3), rn(2, 5)); } }
}
function respawn(p) { p.sand = false; p.mode = 'walk'; p.panic = 0; p.v = 0; p.air = 0; p.act = 'go'; p.mix = 1; p.lost = !onPath(p, 42); if (p.lost) p.y = -50; pose(p, 0, 0); }

/* ---------- thinking ---------- */
function flee(p, x, z, secs) { p.panic = secs; const a = Math.atan2(p.x - x, p.z - z) + rn(-0.5, 0.5); p.tx = p.x + Math.sin(a) * 40; p.tz = p.z + Math.cos(a) * 40; }
export function scare(x, y, z, r) { for (const p of people) { const d = Math.hypot(p.x - x, p.z - z); if (d < r && p.mode === 'walk') { if (p.panic <= 0) { p.style = Math.random(); if (Math.random() < 0.16) say.fn(p, pick(PANIC)); if (Math.random() < 0.12) say.yell(p); if (d < r * 0.7 && Math.random() < 0.3) act(p, 'cower', rn(0.5, 1.4), 9); else if (d > r * 0.75 && Math.random() < 0.3) { act(p, pick(['film', 'film', 'cheer']), rn(2, 5)); p.gaze = [x, z]; continue; } else act(p, 'go', 0, 9); } flee(p, x, z, rn(5, 9)); } } }
export function blastPeople(x, y, z, r, force) { for (const p of people) { const dx = p.x - x, dy = p.y + (p.mode === 'rag' ? 0 : 0.9) - y, dz = p.z - z, d = Math.hypot(dx, dy, dz); if (d > r) continue; const k = force * (1 - d / r * 0.75), u = 1 / (d || 1); knock(p, dx * u * k, Math.max(2, dy * u * k * 0.6 + k * 0.55), dz * u * k, 7); } }
const IDLE = ['look', 'phone', 'call', 'chat', 'wave', 'stretch', 'look', 'phone', 'chat'];
function walk(p, dt) {
  p.at += dt; const fast = p.panic > 0; let want = p.act === 'go' ? fast ? 4.6 + p.sp * 0.6 : p.sp : 0;
  if (p.act !== 'go') { if ((p.hold -= dt) <= 0) act(p, 'go', 0, fast ? 9 : 4); } else if (fast) { p.panic -= dt; if (p.panic <= 0) home(p); else if (p.v > 4 && Math.random() < dt * 0.022) { knock(p, Math.sin(p.yaw) * 5, 1.5, Math.cos(p.yaw) * 5, 3); return; } } else if (Math.random() < dt * 0.03) { act(p, map.night && Math.random() < 0.35 ? 'dance' : pick(IDLE), rn(2.5, 7)); }
  const dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz); if (d < 0.7 && p.act === 'go') { if (fast) { p.tx += rn(-12, 12); p.tz += rn(-12, 12); } else if (p.sand) { act(p, pick(['look', 'stretch', 'phone', 'chat', 'wave', 'cheer']), rn(3, 9)); p.tx = p.x + rn(-25, 25); p.tz = rn(map.sand[0], map.sand[1]) * S; } else { next(p); if (Math.random() < 0.12) act(p, pick(IDLE), rn(2, 5)); } }
  let hy = 0, hp = 0, face = Math.atan2(dx, dz); if (p.act !== 'go' && p.gaze) face = Math.atan2(p.gaze[0] - p.x, p.gaze[1] - p.z); else if (p.act !== 'go') face = p.yaw; else p.gaze = null; if (p.act === 'phone') hp = 0.45; else if (p.act === 'look') { hy = Math.sin(p.at * 1.3) * 0.9; hp = Math.sin(p.at * 0.7) * -0.25; } else if (p.act === 'chat') { hy = Math.sin(p.at * 1.1) * 0.3; hp = Math.sin(p.at * 4) * 0.07; } else if (fast && p.act === 'go') hy = Math.sin(t0 * 2.2 + p.seed) > 0.72 ? (p.style > 0.5 ? 1.2 : -1.2) : 0; else if (p.panic <= 0) hy = Math.sin(t0 * 0.6 + p.seed) * 0.28; p.hy += (hy - p.hy) * Math.min(1, dt * 6); p.hp += (hp - p.hp) * Math.min(1, dt * 6);
  let da = face - p.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); const tr = da * Math.min(1, dt * (fast ? 8 : 5)); p.yaw += tr; p.turn += (Math.max(-1, Math.min(1, tr / dt * 0.3)) - p.turn) * Math.min(1, dt * 7); if (Math.abs(da) > 1.2) want *= 0.35; const ac = Math.max(-9, Math.min(7, (want - p.v) * 6)); p.acc = ac; p.v = Math.max(0, p.v + ac * dt); const sp = p.v; if (sp < 0.03) { pose(p, 0, dt); return; }
  const sn = Math.sin(p.yaw), cs = Math.cos(p.yaw), nx = p.x + sn * sp * dt, nz = p.z + cs * sp * dt, ax = nx + sn * 0.25, az = nz + cs * 0.25;
  if (ax < 1 || az < 1 || ax > SIZE - 1 || az > SIZE - 1) { p.tx = Math.max(20, Math.min(SIZE - 20, p.x)) + rn(-9, 9); p.tz = Math.max(20, Math.min(SIZE - 20, p.z)) + rn(-9, 9); p.yaw += 2; return; }
  let g = p.y; if (solid(ax, p.y + 0.1, az)) g = solid(ax, p.y + 0.6, az) ? solid(ax, p.y + 1.1, az) || !fast ? 99 : p.y + 1 : p.y + 0.5;
  if (g === 99 || solid(ax, g + 1.2, az)) { p.stuck += dt; p.v *= 0.8; const t = rn(0.6, 1.9) * (p.seed * 10 % 2 < 1 ? 1 : -1); p.tx = p.x + Math.sin(p.yaw + t) * 5; p.tz = p.z + Math.cos(p.yaw + t) * 5; p.detour = 1.5; if (p.stuck > 2.5) respawn(p); else pose(p, p.v, dt); return; }
  p.stuck = Math.max(0, p.stuck - dt * 0.3); p.x = nx; p.z = nz; if (g > p.y) p.y += Math.min(g - p.y, dt * 5); const low = groundBelow(p.x, p.y + 0.12, p.z, 40);
  if (low < p.y - 1.1) { knock(p, sn * sp, 0.5, cs * sp, 2); return; } if (low < p.y) p.y = Math.max(low, p.y - dt * 6); else if (low > p.y && low - p.y < 0.55) p.y = low;
  if (p.detour && (p.detour -= dt) <= 0) { p.detour = 0; if (!fast) home(p); } p.cyc = 1.05 + Math.min(sp, 6) * 0.33; p.ph = (p.ph + dt * sp / (p.cyc * p.h)) % 1; pose(p, sp, dt);
}
function home(p) { if (p.sand) { p.tx = p.x + rn(-20, 20); p.tz = rn(map.sand[0], map.sand[1]) * S; return; } p.block = cellAt(p.x, p.z); ring(p); let best = 1e9; p.ring.forEach(([x, z], k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; p.leg = k; } }); p.tx = p.ring[p.leg][0]; p.tz = p.ring[p.leg][1]; }
function next(p) { // carry on around the block, or cross the street at a corner
  if (Math.random() < 0.3) { const [i, j] = p.block, k = p.leg, o = [[[-1, 0, 1], [0, -1, 3]], [[1, 0, 0], [0, -1, 2]], [[1, 0, 3], [0, 1, 1]], [[-1, 0, 2], [0, 1, 0]]][k], [a, b, l] = o[Math.random() * 2 | 0], ni = i + a, nj = j + b; if (map.dry(ni, nj)) { p.block = [ni, nj]; ring(p); p.leg = l; p.tx = p.ring[l][0]; p.tz = p.ring[l][1]; return; } }
  p.leg = (p.leg + p.dir + 4) % 4; p.tx = p.ring[p.leg][0]; p.tz = p.ring[p.leg][1];
}
let turn = 0;
export function stepPeople(dt) {
  t0 += dt; for (let k = 0; k < 4 && people.length; k++) { const p = people[turn = (turn + 1) % people.length]; if (!p.held && (p.lost || p.mode === 'walk' && Math.hypot(p.x - focus.x, p.z - focus.z) > 118 || !loadedAt(p.x, p.z))) respawn(p); }
  for (const p of people) {
    if (p.lost) continue; if (p.held) { p.air = Math.max(p.air, 0.5); ragdoll(p, dt); p.still = 0; p.t = Math.min(p.t, 1); continue; }
    if (p.mode === 'rag') ragdoll(p, dt); else if (p.mode === 'up') rise(p, dt);
    else { walk(p, dt); if (p.mode === 'walk' && groundBelow(p.x, p.y + 0.12, p.z, 6) < p.y - 1.2) knock(p, 0, 0, 0, 2); }
    if (p.mode !== 'rag') for (const b of bodies) { if (b.asleep || b.v.lengthSq() < 5) continue; const d = b.rad + 0.8; if ((b.pos.x - p.x) ** 2 + (b.pos.y - p.y - 0.9) ** 2 + (b.pos.z - p.z) ** 2 > d * d) continue; const ux = b.v.x * 0.04, uz = b.v.z * 0.04; if (bodyAt(b, p.x - ux, p.y + 0.5, p.z - uz) || bodyAt(b, p.x - ux, p.y + 1.3, p.z - uz) || bodyAt(b, p.x + ux, p.y + 0.6, p.z + uz) || bodyAt(b, p.x, p.y + 1.9, p.z)) { knock(p, b.v.x * 1.1, Math.max(3, b.v.y * 0.3 + b.v.length() * 0.35), b.v.z * 1.1, 6); break; } }
  }
  draw();
}

/* ---------- drawing: each body part is a box set between joints ---------- */
const X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3(), RT = new T.Vector3();
let arr; const J3 = (p, j, o) => o.set(p.P[j * 3], p.P[j * 3 + 1], p.P[j * 3 + 2]);
function put(k, cx, cy, cz, w, h, d) { const e = k * 16; arr[e] = X.x * w; arr[e + 1] = X.y * w; arr[e + 2] = X.z * w; arr[e + 3] = 0; arr[e + 4] = Y.x * h; arr[e + 5] = Y.y * h; arr[e + 6] = Y.z * h; arr[e + 7] = 0; arr[e + 8] = Z.x * d; arr[e + 9] = Z.y * d; arr[e + 10] = Z.z * d; arr[e + 11] = 0; arr[e + 12] = cx; arr[e + 13] = cy; arr[e + 14] = cz; arr[e + 15] = 1; }
const off = (k, o, x, y, z, w, h, d) => put(k, o.x + X.x * x + Y.x * y + Z.x * z, o.y + X.y * x + Y.y * y + Z.y * z, o.z + X.z * x + Y.z * y + Z.z * z, w, h, d);
function frame(up, right) { Y.copy(up).normalize(); Z.crossVectors(right, Y).normalize(); X.crossVectors(Y, Z); }
function limb(k, a, b, w, d, ext) { Y.subVectors(a, b); const l = Y.length(); Y.multiplyScalar(1 / (l || 1)); Z.crossVectors(RT, Y); if (Z.lengthSq() < 0.01) Z.set(0, 0, 1); Z.normalize(); X.crossVectors(Y, Z); put(k, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2, w, l + ext, d); }
const hide = k => { const e = k * 16; for (let i = 0; i < 12; i++) arr[e + i] = 0; };
function draw() {
  arr = mesh.instanceMatrix.array;
  for (const p of people) {
    const k = p.i * PARTS, h = p.h, L = p.look; if (p.lost) { for (let i = 0; i < PARTS; i++) hide(k + i); continue; } const alive = p.mode === 'walk'; J3(p, 12, A); J3(p, 11, B); RT.subVectors(A, B).normalize();
    // head, hair, eyes
    J3(p, 0, C); J3(p, 1, A); Y.subVectors(C, A); frame(Y.clone(), RT); if (alive && (p.hy || p.hp)) { const c = Math.cos(p.hy), s = Math.sin(p.hy), q = Z.clone(); X.multiplyScalar(c).addScaledVector(q, -s); Z.crossVectors(X, Y); const c2 = Math.cos(p.hp), s2 = Math.sin(p.hp), y0 = Y.clone(); Y.multiplyScalar(c2).addScaledVector(Z, s2); Z.multiplyScalar(c2).addScaledVector(y0, -s2); } const blink = (t0 * 0.9 + p.seed) % 3.4 < 0.1 || p.act === 'cower' ? 0.15 : p.panic > 0 || p.mode === 'rag' ? 1.35 : 1, yell = p.panic > 0 || p.mode === 'rag' ? 0.05 + 0.03 * Math.sin(t0 * 11 + p.seed) : p.act === 'chat' || p.act === 'call' ? 0.012 + 0.02 * Math.max(0, Math.sin(t0 * 13 + p.seed)) : 0.01; off(k + 25, C, 0, -0.072, 0.126, 0.07, yell, 0.014); off(k, C, 0, 0.02, 0.01, 0.23 * h, 0.27 * h, 0.24 * h);
    const capped = L.hat && L.kind !== 'casual'; off(k + 1, C, 0, capped ? 0.1 : 0.145, -0.012, 0.255 * h, capped ? 0.1 : 0.085, 0.262 * h); off(k + 2, C, 0, L.long ? -0.05 : 0.04, -0.118, 0.25 * h, L.long ? 0.34 : 0.16, 0.05); off(k + 3, C, -0.055, 0.035, 0.125, 0.032, 0.046 * blink, 0.016); off(k + 4, C, 0.055, 0.035, 0.125, 0.032, 0.046 * blink, 0.016);
    if (L.hat) { off(k + 19, C, 0, 0.19, -0.005, 0.275 * h, 0.1, 0.285 * h); off(k + 20, C, 0, 0.145, L.kind === 'builder' ? 0.01 : 0.15, L.kind === 'builder' ? 0.34 : 0.24, 0.025, L.kind === 'builder' ? 0.38 : 0.12); } else { hide(k + 19); hide(k + 20); }
    off(k + 23, C, 0, -0.15, -0.01, 0.1, 0.12, 0.1);
    if (alive && (p.act === 'phone' || p.act === 'film' || p.act === 'call' || p.act === 'go' && p.panic <= 0 && p.style < 0.16)) { J3(p, 6, A); off(k + 24, A, 0, 0.02, 0.05, 0.075, 0.14, 0.018); off(k + 26, A, 0, 0.02, p.act === 'film' ? 0.038 : 0.038, 0.062, 0.12, 0.006); } else { hide(k + 24); hide(k + 26); }
    // torso and hips
    J3(p, 1, A); J3(p, 2, B); Y.subVectors(A, B); frame(Y.clone(), RT); C.addVectors(A, B).multiplyScalar(0.5); off(k + 5, C, 0, 0.04, 0, 0.37 * h, 0.47 * h, 0.215 * h); off(k + 6, B, 0, L.kind === 'dress' ? -0.1 : 0.01, 0, (L.kind === 'dress' ? 0.42 : 0.33) * h, (L.kind === 'dress' ? 0.34 : 0.17) * h, (L.kind === 'dress' ? 0.32 : 0.225) * h);
    if (L.kind === 'suit') { off(k + 21, C, 0, 0.14, 0.104, 0.12, 0.24, 0.016); off(k + 22, C, 0, 0.09, 0.112, 0.045, 0.3, 0.016); } else if (L.kind === 'builder') { off(k + 21, C, 0, 0.0, 0, 0.385, 0.07, 0.235); hide(k + 22); } else if (L.kind === 'cop') { off(k + 21, C, 0.09, 0.13, 0.11, 0.06, 0.07, 0.014); hide(k + 22); } else if (L.pack) { off(k + 21, C, 0, 0.05, -0.175, 0.27, 0.36, 0.13); hide(k + 22); } else { hide(k + 21); hide(k + 22); }
    // arms, hands, legs, shoes
    const arm = (s, e, hd, u, f, w) => { J3(p, s, A); J3(p, e, B); J3(p, hd, C); limb(u, A, B, 0.115 * h, 0.125 * h, 0.06); limb(f, B, C, 0.095 * h, 0.1 * h, 0.02); off(w, C, 0, -0.045, 0.005, 0.085, 0.1, 0.1); };
    arm(11, 3, 4, k + 7, k + 9, k + 11); arm(12, 5, 6, k + 8, k + 10, k + 12);
    const leg = (hp, kn, ft, u, f, w) => { J3(p, hp, A); J3(p, kn, B); J3(p, ft, C); limb(u, A, B, 0.155 * h, 0.17 * h, 0.05); limb(f, B, C, 0.13 * h, 0.14 * h, 0.03); off(w, C, 0, -0.035, 0.045, 0.125, 0.09, 0.25); };
    leg(13, 7, 8, k + 13, k + 15, k + 17); leg(14, 9, 10, k + 14, k + 16, k + 18);
  }
  mesh.instanceMatrix.needsUpdate = true;
}
export function rayPeople(o, d, max) { let best = null; for (const p of people) { const rx = p.x - o.x, ry = p.y + (p.mode === 'rag' ? 0 : 0.9) - o.y, rz = p.z - o.z, t = rx * d.x + ry * d.y + rz * d.z; if (t < 0 || t > max) continue; const ex = rx - d.x * t, ey = ry - d.y * t, ez = rz - d.z * t; if (ex * ex + ez * ez < 0.2 && Math.abs(ey) < 0.95 && (!best || t < best.t)) best = { p, t }; } return best; }
