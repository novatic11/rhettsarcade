// Cars that follow the streets, parked cars and street furniture. All are small voxel bodies, so they break like the city does.
import * as T from '../vendor/three.min.js';
import { S, get, groundBelow } from './world.js';
import { addBody, bodies, setPose, wake } from './bodies.js';
import { people, knock } from './people.js';
import { M } from './tex.js';

const pick = a => a[Math.random() * a.length | 0];
function grid(nx, ny, nz, fn) { const v = new Uint8Array(nx * ny * nz); fn((x0, y0, z0, x1, y1, z1, m) => { for (let y = Math.max(0, y0); y <= Math.min(ny - 1, y1); y++) for (let z = Math.max(0, z0); z <= Math.min(nz - 1, z1); z++) for (let x = Math.max(0, x0); x <= Math.min(nx - 1, x1); x++) v[x + z * nx + y * nx * nz] = m; }); return { vox: v, nx, ny, nz }; }
const wheels = (b, L, w, at) => { for (const x of at) for (const z of [0, w - 2]) { b(x, 0, z, x + 3, 2, z + 1, M.tire); b(x - 0, 3, z, x + 3, 3, z + 1, 0); b(x + 1, 1, z ? w - 1 : 0, x + 2, 1, z ? w - 1 : 0, M.steel); } };
// Front faces +x. One voxel is 0.2 m.
function carModel(kind) {
  const col = pick([M.redpaint, M.bluepaint, M.whitepaint, M.blackpaint, M.greenpaint, M.steel, M.yellowpaint, M.mint]);
  const lights = (b, L, w, y = 4) => { b(L - 1, y, 1, L - 1, y, 2, M.lamp); b(L - 1, y, w - 3, L - 1, y, w - 2, M.lamp); b(0, y, 1, 0, y, 2, M.taillight); b(0, y, w - 3, 0, y, w - 2, M.taillight); };
  if (kind === 'bus') return grid(44, 15, 12, b => { b(0, 1, 0, 43, 13, 11, M.bluepaint); b(0, 2, 0, 43, 4, 11, M.whitepaint); b(1, 2, 1, 42, 12, 10, 0); b(1, 1, 1, 42, 2, 10, M.darkconcrete); for (let x = 3; x < 42; x += 6) b(x, 7, 0, x + 4, 11, 11, M.darkglass); b(1, 3, 2, 42, 12, 9, 0); b(43, 6, 1, 43, 12, 10, M.darkglass); b(0, 7, 2, 0, 11, 9, M.darkglass); b(43, 13, 2, 43, 13, 9, M.lamp); for (let x = 4; x < 38; x += 5) { b(x, 3, 1, x + 1, 5, 3, M.sofa); b(x, 3, 8, x + 1, 5, 10, M.sofa); } b(12, 14, 3, 20, 14, 8, M.steel); wheels(b, 44, 12, [6, 33]); lights(b, 44, 12, 3); });
  if (kind === 'van') return grid(25, 13, 10, b => { b(0, 1, 0, 24, 5, 9, M.whitepaint); b(0, 6, 0, 18, 11, 9, M.whitepaint); b(1, 3, 1, 17, 10, 8, 0); b(19, 6, 0, 22, 9, 9, M.darkglass); b(19, 10, 0, 21, 10, 9, M.whitepaint); b(0, 5, 0, 24, 5, 9, pick([M.pink, M.mint, M.redpaint])); b(4, 7, 0, 13, 10, 0, pick([M.pink, M.yellowpaint])); b(4, 7, 9, 13, 10, 9, M.yellowpaint); b(8, 12, 3, 11, 12, 6, M.pink); wheels(b, 25, 10, [3, 18]); lights(b, 25, 10, 3); });
  if (kind === 'pickup') return grid(25, 9, 10, b => { b(0, 1, 0, 24, 4, 9, col); b(1, 3, 1, 10, 4, 8, 0); b(1, 3, 1, 10, 3, 8, M.darkconcrete); b(12, 5, 1, 18, 7, 8, M.darkglass); b(12, 8, 1, 17, 8, 8, col); b(15, 5, 1, 15, 7, 8, col); b(12, 5, 1, 12, 5, 8, col); if (Math.random() < 0.6) b(2, 4, 2, 7, 6, 7, pick([M.planks, M.steel])); wheels(b, 25, 10, [3, 18]); lights(b, 25, 10, 3); });
  const c = kind === 'taxi' ? M.yellowpaint : kind === 'police' ? M.whitepaint : col, sport = kind === 'sport', L = 22, w = 9;
  return grid(L, 9, w, b => { b(0, 1, 0, L - 1, 4, w - 1, c); if (sport) b(15, 4, 0, L - 1, 4, w - 1, 0); b(3, 5, 1, 15, 6, w - 2, M.darkglass); b(4, 7, 1, 13, 7, w - 2, c); b(3, 5, 1, 3, 5, w - 2, c); b(9, 5, 1, 9, 6, 1, c); b(9, 5, w - 2, 9, 6, w - 2, c); b(5, 4, 2, 13, 6, w - 3, 0); b(1, 2, 2, 4, 3, 5, M.explosive); if (kind === 'taxi') { b(7, 8, 3, 10, 8, 5, M.lamp); for (let x = 2; x < 20; x += 2) { b(x, 3, 0, x, 3, 0, M.blackpaint); b(x, 3, w - 1, x, 3, w - 1, M.blackpaint); } } if (kind === 'police') { b(6, 2, 0, 15, 4, 0, M.blackpaint); b(6, 2, w - 1, 15, 4, w - 1, M.blackpaint); b(8, 8, 1, 9, 8, 3, M.taillight); b(8, 8, 5, 9, 8, 7, M.neonblue); } if (sport) { b(0, 5, 0, 1, 6, 0, c); b(0, 5, w - 1, 1, 6, w - 1, c); b(0, 6, 0, 1, 6, w - 1, c); b(0, 4, 3, L - 1, 4, 5, M.whitepaint); b(4, 7, 3, 13, 7, 5, M.whitepaint); } wheels(b, L, w, [3, 15]); lights(b, L, w, 3); });
}
const PROP = {
  hydrant: () => grid(3, 6, 3, b => { b(1, 0, 1, 1, 5, 1, M.redpaint); b(0, 0, 0, 2, 0, 2, M.redpaint); b(0, 3, 1, 2, 3, 1, M.redpaint); b(0, 4, 0, 2, 4, 2, M.redpaint); b(1, 3, 0, 1, 3, 2, M.steel); }),
  bin: () => grid(4, 7, 4, b => { b(0, 0, 0, 3, 5, 3, M.greenpaint); b(1, 1, 1, 2, 5, 2, 0); b(0, 6, 0, 3, 6, 3, M.blackpaint); b(1, 6, 1, 2, 6, 2, 0); }),
  mail: () => grid(4, 8, 4, b => { for (const [x, z] of [[0, 0], [3, 0], [0, 3], [3, 3]]) b(x, 0, z, x, 1, z, M.bluepaint); b(0, 2, 0, 3, 6, 3, M.bluepaint); b(0, 7, 1, 3, 7, 2, M.bluepaint); b(1, 5, 0, 2, 5, 0, M.whitepaint); }),
  bench: () => grid(11, 6, 4, b => { b(0, 2, 0, 10, 2, 3, M.planks); b(0, 3, 0, 10, 5, 0, M.planks); b(0, 4, 0, 10, 4, 0, 0); for (const x of [1, 9]) { b(x, 0, 0, x, 5, 0, M.steel); b(x, 0, 3, x, 1, 3, M.steel); } }),
};
function add(model, s, kind, x, y, z, yaw) { const b = addBody({ ...model, s, kind, pos: new T.Vector3(x, y, z) }); setPose(b, x, y + b.cy, z, yaw); return b; }
let map, cars = []; export const horn = { fn() { } };
const DX = [1, 0, -1, 0], DZ = [0, 1, 0, -1], LANE = 2.15, HALF = 4.5;
export function spawnTraffic(m, n) {
  map = m; cars = []; const X = m.xs.map(v => v * S), Z = m.zs.map(v => v * S); m.X = X; m.Z = Z;
  for (const p of m.props) { const g = groundBelow(p.x, 6, p.z, 8); if (g > 4 && !get(Math.floor(p.x / S), 11, Math.floor(p.z / S))) add(PROP[p.kind](), 0.18, 'prop', p.x, g, p.z, p.yaw).asleep = true; }
  for (const p of m.parked) add(carModel(pick(['sedan', 'sport', 'pickup', 'van', 'sedan'])), 0.2, 'car', p.x, 5, p.z, p.yaw + (Math.random() < 0.5 ? Math.PI : 0)).asleep = true;
  const kinds = ['sedan', 'taxi', 'bus', 'van', 'taxi', 'police', 'pickup', 'sport', 'sedan', 'sedan', 'bus', 'taxi', 'sport', 'van'];
  for (let i = 0; i < n; i++) spawnCar(kinds[i % kinds.length]);
}
function spawnCar(kind, far) {
  const { X, Z } = map; for (let k = 0; k < 20; k++) {
    const d = Math.random() * 4 | 0, i = Math.random() * X.length | 0, j = Math.random() * Z.length | 0, ni = i + DX[d], nj = j + DZ[d]; if (ni < 0 || nj < 0 || ni >= X.length || nj >= Z.length) continue;
    const t = 0.25 + Math.random() * 0.4, c = { i, j, d, v: 0, wait: 0, t: 0, curve: null, kind }; const x = X[i] + (X[ni] - X[i]) * t - DZ[d] * LANE, z = Z[j] + (Z[nj] - Z[j]) * t + DX[d] * LANE;
    if (cars.some(o => Math.hypot(o.x - x, o.z - z) < 12) || far && Math.hypot(x - far.x, z - far.z) < 60 || groundBelow(x, 6, z, 6) !== 5) continue; c.x = x; c.z = z; c.yaw = Math.atan2(-DZ[d], DX[d]); c.b = add(carModel(kind), 0.2, 'car', x, 5, z, c.yaw); c.b.drive = c; cars.push(c); return;
  }
}
let respawn = 0;
export function stepTraffic(dt, player) {
  const { X, Z } = map; cars = cars.filter(c => !c.b.dead && c.b.drive === c);
  if (cars.length < map.cars * 0.6 && (respawn += dt) > 9) { respawn = 0; spawnCar(pick(['sedan', 'taxi', 'van', 'pickup', 'sport']), player); }
  for (const c of cars) {
    const fx = Math.cos(c.yaw), fz = -Math.sin(c.yaw), len = c.b.nx * 0.1, max = c.scared > 0 ? 15 : c.kind === 'bus' ? 6.5 : 8.5; c.scared = Math.max(0, (c.scared || 0) - dt);
    let stop = false; const hx = c.x + fx * (len + 1.5), hz = c.z + fz * (len + 1.5);
    for (const o of cars) if (o !== c) { const dx = o.x - c.x, dz = o.z - c.z, a = dx * fx + dz * fz, s = Math.abs(-dx * fz + dz * fx); if (a > 0 && a < len + o.b.nx * 0.1 + 3.2 && s < 2) stop = true; }
    if (!c.scared) { for (const p of people) { const dx = p.x - c.x, dz = p.z - c.z, a = dx * fx + dz * fz; if (a > 0 && a < len + 4.5 && Math.abs(-dx * fz + dz * fx) < 1.5 && Math.abs(p.y - 5) < 2) stop = true; } const a = (player.x - c.x) * fx + (player.z - c.z) * fz; if (a > 0 && a < len + 5 && Math.abs(-(player.x - c.x) * fz + (player.z - c.z) * fx) < 1.8 && Math.abs(player.y - 5) < 2) { stop = true; if (Math.random() < dt * 0.6) horn.fn(c.x, c.z); } }
    let wall = false; for (const y of [5.3, 6]) if (get(Math.floor(hx / S), Math.floor(y / S), Math.floor(hz / S))) wall = true; for (const b of bodies) if (!b.drive && b.n > 60 && (b.pos.x - hx) ** 2 + (b.pos.z - hz) ** 2 < 4 && b.pos.y < 8) wall = true;
    if (wall) { stop = true; if (c.v > 5 && c.scared) { c.b.drive = null; wake(c.b); c.b.v.set(fx * c.v, 1, fz * c.v); continue; } }
    c.wait = stop ? c.wait + dt : 0; if (c.wait > 5 && !wall) stop = false; if (c.wait > 7 && wall) { c.d = (c.d + 2) % 4; c.curve = null; const ni = c.i + DX[(c.d + 2) % 4], nj = c.j + DZ[(c.d + 2) % 4]; c.i = ni; c.j = nj; c.x = DX[c.d] ? c.x : X[c.i] - DZ[c.d] * LANE; c.z = DZ[c.d] ? c.z : Z[c.j] + DX[c.d] * LANE; c.yaw = Math.atan2(-DZ[c.d], DX[c.d]); c.wait = 0; }
    c.v += Math.max(-22 * dt, Math.min(7 * dt, (stop ? 0 : c.curve ? max * 0.6 : max) - c.v));
    if (c.curve) { const q = c.curve; c.t += c.v * dt / q.len; const t = Math.min(1, c.t), u = 1 - t; c.x = u * u * q.a[0] + 2 * u * t * q.b[0] + t * t * q.c[0]; c.z = u * u * q.a[1] + 2 * u * t * q.b[1] + t * t * q.c[1]; const gx = u * (q.b[0] - q.a[0]) + t * (q.c[0] - q.b[0]), gz = u * (q.b[1] - q.a[1]) + t * (q.c[1] - q.b[1]); if (gx || gz) c.yaw = Math.atan2(-gz, gx); if (t >= 1) { c.curve = null; c.d = q.d; c.yaw = Math.atan2(-DZ[c.d], DX[c.d]); } }
    else {
      c.x += DX[c.d] * c.v * dt; c.z += DZ[c.d] * c.v * dt; const ni = c.i + DX[c.d], nj = c.j + DZ[c.d], left = (X[ni] - c.x) * DX[c.d] + (Z[nj] - c.z) * DZ[c.d];
      if (left < HALF + 0.5) { const o = [0, 1, 3].map(k => (c.d + k) % 4).filter(d => { const a = ni + DX[d], b = nj + DZ[d]; return a >= 0 && b >= 0 && a < X.length && b < Z.length; }), d = pick(o.length ? o : [(c.d + 2) % 4]); c.i = ni; c.j = nj; c.t = 0; const a = [c.x, c.z], e = [X[ni] - DZ[d] * LANE + DX[d] * (HALF + 0.5), Z[nj] + DX[d] * LANE + DZ[d] * (HALF + 0.5)], m = d === c.d ? [(a[0] + e[0]) / 2, (a[1] + e[1]) / 2] : DX[c.d] ? [e[0], a[1]] : [a[0], e[1]]; c.curve = { a, b: m, c: e, d, len: Math.hypot(a[0] - m[0], a[1] - m[1]) + Math.hypot(e[0] - m[0], e[1] - m[1]) + 0.01 }; }
    }
    const g = groundBelow(c.x, 5.4, c.z, 6); if (g < 4.4) { c.b.drive = null; wake(c.b); c.b.v.set(fx * c.v, 0, fz * c.v); continue; }
    setPose(c.b, c.x, 5 + c.b.cy, c.z, c.yaw); c.b.v.set(fx * c.v, 0, fz * c.v);
    if (c.v > 5) for (const p of people) if (p.mode !== 'rag' && Math.abs(p.y - 5) < 1) { const dx = p.x - c.x, dz = p.z - c.z, a = dx * fx + dz * fz, s = -dx * fz + dz * fx; if (Math.abs(a) < len + 0.3 && Math.abs(s) < 1.1) knock(p, fx * c.v * 1.1, 4, fz * c.v * 1.1, 6); }
  }
}
export function scareCars(x, z, r) { for (const c of cars) if (Math.hypot(c.x - x, c.z - z) < r) c.scared = 6; }
