// The people of Super City. Everyone has 15 joints: walking poses them, and a knock turns them into a ragdoll that gets back up.
import * as T from '../vendor/three.min.js';
import { S, get, groundBelow, SIZE, SEA } from './world.js';
import { bodies, bodyAt } from './bodies.js';

export const people = [];
export const say = { fn() { }, yell() { }, splash() { }, air() { } };
const J = 15, PARTS = 24, MAX = 130; // head neck pelvis | elbowL handL elbowR handR | kneeL footL kneeR footR | shL shR hipL hipR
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
  p.c = c; const col = [skin, hair, hair, '#15151a', '#15151a', c.top, k.kind === 'dress' ? c.top : c.leg, k.sleeves ? c.top : skin, k.sleeves ? c.top : skin, k.sleeves ? c.top : skin, k.sleeves ? c.top : skin, skin, skin, c.leg, c.leg, k.shorts ? skin : c.leg, k.shorts ? skin : c.leg, c.shoe, c.shoe, c.extra, c.extra, k.kind === 'builder' ? '#f7f26a' : k.kind === 'cop' ? '#f2c43c' : k.kind === 'suit' ? '#f4f1ea' : new T.Color(c.extra).multiplyScalar(0.6).getStyle(), c.top, skin];
  if (!k.sleeves) { col[7] = col[8] = c.top; } col.forEach((v, i) => mesh.setColorAt(p.i * PARTS + i, c0.set(v))); mesh.instanceColor.needsUpdate = true;
}
function onPath(p) { // a random place on the pavement ring around a city block
  const { xs, zs } = map, i = Math.random() * (xs.length - 1) | 0, j = Math.random() * (zs.length - 1) | 0; p.block = [i, j]; ring(p); p.leg = Math.random() * 4 | 0; p.dir = Math.random() < 0.5 ? 1 : -1; const a = p.ring[p.leg], b = p.ring[(p.leg + 1) % 4], k = Math.random(); p.x = a[0] + (b[0] - a[0]) * k; p.z = a[1] + (b[1] - a[1]) * k; if (p.dir > 0) p.leg = (p.leg + 1) % 4; p.tx = p.ring[p.leg][0]; p.tz = p.ring[p.leg][1];
}
function ring(p) { const { xs, zs } = map, [i, j] = p.block, o = (9 + 2.5) * S + p.off, x0 = xs[i] * S + o, x1 = xs[i + 1] * S - o, z0 = zs[j] * S + o, z1 = zs[j + 1] * S - o; p.ring = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]; }
function place(p) { const g = groundBelow(p.x, 7.4, p.z, 14); p.y = g < 0 ? 5 : g; }
export function spawnPeople(m, n) {
  map = m; people.length = 0; mesh.instanceMatrix.array.fill(0);
  for (let i = 0; i < Math.min(MAX, n); i++) {
    const p = { i, x: 0, y: 0, z: 0, yaw: 0, off: rn(-0.3, 1.1), h: rn(0.9, 1.08), ph: Math.random() * 9, sp: rn(1.1, 1.7), mode: 'walk', panic: 0, t: 0, still: 0, P: new Float32Array(J * 3), O: new Float32Array(J * 3), air: 0, sand: false, vy: 0, stuck: 0 };
    if (m.beach && i % 4 === 0) { p.sand = true; p.x = rn(m.beach[0], m.beach[2]); p.z = rn(m.beach[1], m.beach[3]); p.tx = p.x; p.tz = p.z; ring0(p); } else for (let k = 0; k < 12; k++) { onPath(p); place(p); if (!get(Math.floor(p.x / S), Math.floor((p.y + 0.8) / S), Math.floor(p.z / S))) break; } place(p); people.push(p); dress(p); pose(p, 0);
  }
}
function ring0(p) { p.block = [0, 0]; ring(p); }

/* ---------- poses ---------- */
const H = new Float32Array(J * 3);
function pose(p, sp) { // fills p.P from a walk or run cycle
  const run = sp > 2.4, a = Math.sin(p.ph), b = Math.sin(p.ph + Math.PI), am = sp < 0.1 ? 0 : run ? 0.55 : 0.34, bob = sp < 0.1 ? 0 : Math.abs(Math.cos(p.ph)) * (run ? 0.06 : 0.025), lean = run ? 0.12 : 0;
  for (let j = 0; j < J; j++) { H[j * 3] = REST[j][0]; H[j * 3 + 1] = REST[j][1] + bob; H[j * 3 + 2] = REST[j][2] + lean * Math.max(0, REST[j][1] - 0.9); }
  const leg = (hip, k, f, s, c) => { const th = s * am * 1.25, kn = Math.max(0, c) * am * 1.9, hy = H[hip * 3 + 1], hz = H[hip * 3 + 2]; H[k * 3 + 1] = hy - Math.cos(th) * 0.42; H[k * 3 + 2] = hz + Math.sin(th) * 0.42; H[f * 3 + 1] = Math.max(0.08, H[k * 3 + 1] - Math.cos(th - kn) * 0.41); H[f * 3 + 2] = H[k * 3 + 2] + Math.sin(th - kn) * 0.41; };
  leg(13, 7, 8, a, Math.cos(p.ph)); leg(14, 9, 10, b, -Math.cos(p.ph));
  const arm = (sh, e, h, s, side) => { const wave = p.panic > 0 && run && p.wave; if (wave) { H[e * 3] = side * 0.4; H[e * 3 + 1] = 1.6; H[h * 3] = side * (0.36 + Math.sin(p.ph * 1.7 + side) * 0.14); H[h * 3 + 1] = 1.88; H[h * 3 + 2] = 0.05; return; } const th = s * am * 1.1, bend = run ? 1.5 : 0.25, sy = H[sh * 3 + 1], sz = H[sh * 3 + 2]; H[e * 3 + 1] = sy - Math.cos(th) * 0.26; H[e * 3 + 2] = sz + Math.sin(th) * 0.26; H[h * 3 + 1] = H[e * 3 + 1] - Math.cos(th + bend) * 0.25; H[h * 3 + 2] = H[e * 3 + 2] + Math.sin(th + bend) * 0.25; };
  arm(11, 3, 4, b, -1); arm(12, 5, 6, a, 1);
  const s = Math.sin(p.yaw), c = Math.cos(p.yaw); for (let j = 0; j < J; j++) { const x = H[j * 3] * p.h, z = H[j * 3 + 2] * p.h; p.P[j * 3] = p.x + c * x + s * z; p.P[j * 3 + 1] = p.y + H[j * 3 + 1] * p.h; p.P[j * 3 + 2] = p.z - s * x + c * z; }
}
/* ---------- ragdoll ---------- */
export function knock(p, vx, vy, vz, spin = 2) {
  const dt = 1 / 60, was = p.mode === 'rag'; if (!was) { p.mode = 'rag'; p.t = 0; p.air = 0; p.top = p.y; if (Math.random() < 0.35) say.yell(p); }
  p.still = 0; const k = new T.Vector3(rn(-spin, spin), rn(-spin, spin), rn(-spin, spin)), X = p.P[6], Y = p.P[7], Z = p.P[8];
  for (let j = 0; j < J; j++) { const a = j * 3, rx = p.P[a] - X, ry = p.P[a + 1] - Y, rz = p.P[a + 2] - Z, wx = vx + k.y * rz - k.z * ry, wy = vy + k.z * rx - k.x * rz, wz = vz + k.x * ry - k.y * rx; if (!was) { p.O[a] = p.P[a]; p.O[a + 1] = p.P[a + 1]; p.O[a + 2] = p.P[a + 2]; } p.O[a] -= wx * dt; p.O[a + 1] -= wy * dt; p.O[a + 2] -= wz * dt; }
}
const solid = (x, y, z) => get(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S));
function ragdoll(p, dt) {
  const { P, O } = p, g = 15 * dt * dt; let mv = 0, ground = false, sea = false;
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
function getUp(p, lost) { if (lost || p.x < 1 || p.z < 1 || p.x > SIZE - 1 || p.z > SIZE - 1) { respawn(p); return; } const g = groundBelow(p.x, p.y + 0.6, p.z, 8); if (g < 0) { respawn(p); return; } p.y = g; p.mode = 'up'; p.t = 0; p.F = p.P.slice(); p.yaw = Math.atan2(p.P[24] - p.P[6], p.P[26] - p.P[8]); if (Math.random() < 0.3) say.fn(p, pick(UP)); }
function respawn(p) { p.sand = false; for (let k = 0; k < 20; k++) { onPath(p); place(p); if (!solid(p.x, p.y + 0.3, p.z) && !solid(p.x, p.y + 1.2, p.z)) break; } p.mode = 'walk'; p.panic = 0; pose(p, 0); }

/* ---------- thinking ---------- */
export function scare(x, y, z, r) { for (const p of people) { const d = Math.hypot(p.x - x, p.z - z); if (d < r && p.mode === 'walk') { if (p.panic <= 0) { p.wave = Math.random() < 0.5; if (Math.random() < 0.16) say.fn(p, pick(PANIC)); if (Math.random() < 0.12) say.yell(p); } p.panic = rn(5, 9); const a = Math.atan2(p.x - x, p.z - z) + rn(-0.5, 0.5); p.tx = p.x + Math.sin(a) * 40; p.tz = p.z + Math.cos(a) * 40; } } }
export function blastPeople(x, y, z, r, force) { for (const p of people) { const dx = p.x - x, dy = p.y + (p.mode === 'rag' ? 0 : 0.9) - y, dz = p.z - z, d = Math.hypot(dx, dy, dz); if (d > r) continue; const k = force * (1 - d / r * 0.75), u = 1 / (d || 1); knock(p, dx * u * k, Math.max(2, dy * u * k * 0.6 + k * 0.55), dz * u * k, 7); } }
function walk(p, dt) {
  const fast = p.panic > 0; if (fast) { p.panic -= dt; if (p.panic <= 0) home(p); } let dx = p.tx - p.x, dz = p.tz - p.z, d = Math.hypot(dx, dz);
  if (d < 0.7) { if (fast) { p.tx += rn(-12, 12); p.tz += rn(-12, 12); } else if (p.sand) { if ((p.wait = (p.wait ?? rn(0, 8)) - dt) < 0) { p.wait = undefined; p.tx = rn(map.beach[0], map.beach[2]); p.tz = rn(map.beach[1], map.beach[3]); } pose(p, 0); return; } else next(p); return; }
  const want = Math.atan2(dx, dz); let da = want - p.yaw; da = Math.atan2(Math.sin(da), Math.cos(da)); p.yaw += da * Math.min(1, dt * 7); const sp = fast ? 4.6 + p.sp * 0.6 : p.sp, nx = p.x + Math.sin(p.yaw) * sp * dt, nz = p.z + Math.cos(p.yaw) * sp * dt, ax = nx + Math.sin(p.yaw) * 0.25, az = nz + Math.cos(p.yaw) * 0.25;
  if (ax < 1 || az < 1 || ax > SIZE - 1 || az > SIZE - 1) { p.tx = SIZE / 2 + rn(-40, 40); p.tz = SIZE / 2 + rn(-40, 40); p.yaw += 2; return; }
  let g = p.y; if (solid(ax, p.y + 0.1, az)) g = solid(ax, p.y + 0.6, az) ? solid(ax, p.y + 1.1, az) || !fast ? 99 : p.y + 1 : p.y + 0.5;
  if (g === 99 || solid(ax, g + 1.2, az)) { p.stuck += dt; const t = rn(0.6, 1.9) * (p.ph * 10 % 2 < 1 ? 1 : -1); p.tx = p.x + Math.sin(p.yaw + t) * 5; p.tz = p.z + Math.cos(p.yaw + t) * 5; p.detour = 1.5; if (p.stuck > 2.5) respawn(p); return; }
  p.stuck = Math.max(0, p.stuck - dt * 0.3); p.x = nx; p.z = nz; if (g > p.y) p.y += Math.min(g - p.y, dt * 5); const low = groundBelow(p.x, p.y + 0.12, p.z, 40);
  if (low < p.y - 1.1) { knock(p, Math.sin(p.yaw) * sp, 0.5, Math.cos(p.yaw) * sp, 2); return; } if (low < p.y) p.y = Math.max(low, p.y - dt * 6); else if (low > p.y && low - p.y < 0.55) p.y = low;
  if (p.detour && (p.detour -= dt) <= 0) { p.detour = 0; if (!fast) home(p); } p.ph += dt * (fast ? 13 : 4.6 * p.sp); pose(p, sp);
}
function home(p) { if (p.sand) { p.tx = rn(map.beach[0], map.beach[2]); p.tz = rn(map.beach[1], map.beach[3]); return; } let best = 1e9; for (let j = 0; j < map.zs.length - 1; j++) for (let i = 0; i < map.xs.length - 1; i++) { const cx = (map.xs[i] + map.xs[i + 1]) * S / 2, cz = (map.zs[j] + map.zs[j + 1]) * S / 2, d = Math.max(Math.abs(p.x - cx), Math.abs(p.z - cz)); if (d < best) { best = d; p.block = [i, j]; } } ring(p); best = 1e9; p.ring.forEach(([x, z], k) => { const d = Math.hypot(p.x - x, p.z - z); if (d < best) { best = d; p.leg = k; } }); p.tx = p.ring[p.leg][0]; p.tz = p.ring[p.leg][1]; }
function next(p) { // carry on around the block, or cross the street at a corner
  if (Math.random() < 0.3) { const [i, j] = p.block, k = p.leg, o = [[[-1, 0, 1], [0, -1, 3]], [[1, 0, 0], [0, -1, 2]], [[1, 0, 3], [0, 1, 1]], [[-1, 0, 2], [0, 1, 0]]][k], [a, b, l] = o[Math.random() * 2 | 0], ni = i + a, nj = j + b; if (ni >= 0 && nj >= 0 && ni < map.xs.length - 1 && nj < map.zs.length - 1) { p.block = [ni, nj]; ring(p); p.leg = l; p.tx = p.ring[l][0]; p.tz = p.ring[l][1]; return; } }
  p.leg = (p.leg + p.dir + 4) % 4; p.tx = p.ring[p.leg][0]; p.tz = p.ring[p.leg][1];
}
export function stepPeople(dt) {
  t0 += dt;
  for (const p of people) {
    if (p.held) { ragdoll(p, dt); p.still = 0; p.t = 0; continue; }
    if (p.mode === 'rag') ragdoll(p, dt);
    else if (p.mode === 'up') { p.t += dt; const k = Math.min(1, p.t / 0.8), e = k * k * (3 - 2 * k); pose(p, 0); for (let i = 0; i < J * 3; i++) p.P[i] = p.F[i] + (p.P[i] - p.F[i]) * e; if (k >= 1) { p.mode = 'walk'; p.panic = rn(2, 5); p.wave = false; p.tx = p.x + rn(-15, 15); p.tz = p.z + rn(-15, 15); } }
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
    const k = p.i * PARTS, h = p.h, L = p.look; J3(p, 12, A); J3(p, 11, B); RT.subVectors(A, B).normalize();
    // head, hair, eyes
    J3(p, 0, C); J3(p, 1, A); Y.subVectors(C, A); frame(Y.clone(), RT); off(k, C, 0, 0.02, 0.01, 0.23 * h, 0.27 * h, 0.24 * h);
    const capped = L.hat && L.kind !== 'casual'; off(k + 1, C, 0, capped ? 0.1 : 0.145, -0.012, 0.255 * h, capped ? 0.1 : 0.085, 0.262 * h); off(k + 2, C, 0, L.long ? -0.05 : 0.04, -0.118, 0.25 * h, L.long ? 0.34 : 0.16, 0.05); off(k + 3, C, -0.055, 0.035, 0.125, 0.032, 0.046, 0.016); off(k + 4, C, 0.055, 0.035, 0.125, 0.032, 0.046, 0.016);
    if (L.hat) { off(k + 19, C, 0, 0.19, -0.005, 0.275 * h, 0.1, 0.285 * h); off(k + 20, C, 0, 0.145, L.kind === 'builder' ? 0.01 : 0.15, L.kind === 'builder' ? 0.34 : 0.24, 0.025, L.kind === 'builder' ? 0.38 : 0.12); } else { hide(k + 19); hide(k + 20); }
    off(k + 23, C, 0, -0.15, -0.01, 0.1, 0.12, 0.1);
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
