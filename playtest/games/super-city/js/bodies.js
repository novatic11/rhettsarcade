// Falling chunks, cars and small debris. Chunks are voxel grids of their own, so they can be broken again.
import * as T from '../vendor/three.min.js';
import { S, SEA, SIZE, get, meshVox, bake, carve, loadedAt } from './world.js';
import { MAT, STRUCT, EXPL, VALUE, RUB } from './tex.js';

export const bodies = [];
export const cb = { dust() { }, hit() { }, earn() { }, explode() { }, splash() { } };
let scene, mat; const MAXB = 46, G = 22;
const q0 = new T.Quaternion(), v0 = new T.Vector3();
export function initBodies(s, m) { scene = s; mat = m; initDebris(); }
export function clearBodies() { while (bodies.length) drop(bodies[0]); for (const d of deb) d.life = 0; }

function rot(b) { const { x, y, z, w } = b.q, r = b.R; r[0] = 1 - 2 * (y * y + z * z); r[1] = 2 * (x * y - w * z); r[2] = 2 * (x * z + w * y); r[3] = 2 * (x * y + w * z); r[4] = 1 - 2 * (x * x + z * z); r[5] = 2 * (y * z - w * x); r[6] = 2 * (x * z - w * y); r[7] = 2 * (y * z + w * x); r[8] = 1 - 2 * (x * x + y * y); }
export const toLocal = (b, x, y, z, o) => { const r = b.R; x -= b.pos.x; y -= b.pos.y; z -= b.pos.z; o[0] = r[0] * x + r[3] * y + r[6] * z; o[1] = r[1] * x + r[4] * y + r[7] * z; o[2] = r[2] * x + r[5] * y + r[8] * z; return o; };
const L = [0, 0, 0];
export function bodyAt(b, x, y, z) { toLocal(b, x, y, z, L); const i = Math.floor((L[0] + b.cx) / b.s), j = Math.floor((L[1] + b.cy) / b.s), k = Math.floor((L[2] + b.cz) / b.s); return i < 0 || j < 0 || k < 0 || i >= b.nx || j >= b.ny || k >= b.nz ? 0 : b.vox[i + k * b.nx + j * b.nx * b.nz]; }

// Work out weight, balance, contact points and mesh from the voxels.
function build(b) {
  const { vox, nx, ny, nz, s } = b, nxz = nx * nz; let n = 0, sx = 0, sy = 0, sz = 0;
  for (let y = 0, i = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++, i++) if (vox[i]) { n++; sx += x; sy += y; sz += z; }
  b.n = n; if (!n) return false;
  const old = b.cx === undefined ? null : [b.cx, b.cy, b.cz];
  b.cx = (sx / n + 0.5) * s; b.cy = (sy / n + 0.5) * s; b.cz = (sz / n + 0.5) * s;
  if (old) { const r = b.R, dx = b.cx - old[0], dy = b.cy - old[1], dz = b.cz - old[2]; b.pos.x += r[0] * dx + r[1] * dy + r[2] * dz; b.pos.y += r[3] * dx + r[4] * dy + r[5] * dz; b.pos.z += r[6] * dx + r[7] * dy + r[8] * dz; }
  const a = nx * s, h = ny * s, c = nz * s; b.m = n * s * s * s; b.im = 1 / b.m; b.ii = [b.im * 12 / (h * h + c * c), b.im * 12 / (a * a + c * c), b.im * 12 / (a * a + h * h)]; b.rad = 0;
  // extremes in 26 directions, then a random spread of exposed corners
  const ex = []; const at = (x, y, z) => x < 0 || y < 0 || z < 0 || x >= nx || y >= ny || z >= nz ? 0 : vox[x + z * nx + y * nxz];
  const step = n > 20000 ? 3 : n > 4000 ? 2 : 1;
  for (let y = 0, i = 0; y < ny; y++) for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++, i++) if (vox[i] && ((x + y + z) % step === 0)) { const k = (at(x - 1, y, z) ? 0 : 1) + (at(x + 1, y, z) ? 0 : 1) + (at(x, y - 1, z) ? 0 : 1) + (at(x, y + 1, z) ? 0 : 1) + (at(x, y, z - 1) ? 0 : 1) + (at(x, y, z + 1) ? 0 : 1); if (k > 1 || (k && Math.random() < 0.1)) ex.push((x + 0.5) * s - b.cx, (y + 0.5) * s - b.cy, (z + 0.5) * s - b.cz); }
  const pick = new Set();
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { if (!i && !j && !k) continue; let best = -1e9, w = -1; for (let e = 0; e < ex.length; e += 3) { const d = ex[e] * i * 1.01 + ex[e + 1] * j + ex[e + 2] * k * 0.99; if (d > best) { best = d; w = e; } } if (w >= 0) pick.add(w); }
  for (let t = 0; t < 26 && ex.length; t++) pick.add((Math.random() * (ex.length / 3) | 0) * 3);
  b.pts = new Float32Array(pick.size * 3); let o = 0; for (const e of pick) { b.pts[o++] = ex[e]; b.pts[o++] = ex[e + 1]; b.pts[o++] = ex[e + 2]; b.rad = Math.max(b.rad, Math.hypot(ex[e], ex[e + 1], ex[e + 2])); } b.rad += s;
  // mesh
  const px = nx + 2, pxz = px * (nz + 2), g = new Uint8Array(pxz * (ny + 2));
  for (let y = 0; y < ny; y++) for (let z = 0; z < nz; z++) g.set(vox.subarray(z * nx + y * nxz, (z + 1) * nx + y * nxz), 1 + (z + 1) * px + (y + 1) * pxz);
  const geo = meshVox(g, nx, ny, nz, b.ox, b.oy, b.oz);
  if (!b.mesh) { b.mesh = new T.Mesh(geo, mat); b.mesh.castShadow = b.mesh.receiveShadow = true; b.mesh.matrixAutoUpdate = false; scene.add(b.mesh); } else { b.mesh.geometry.dispose(); b.mesh.geometry = geo; }
  geo.boundingSphere = new T.Sphere(new T.Vector3(b.ox + b.cx / s, b.oy + b.cy / s, b.oz + b.cz / s), b.rad / s + 1); place(b); return true;
}
function place(b) { const r = b.R, s = b.s, e = b.mesh.matrix.elements, x = -b.cx - b.ox * s, y = -b.cy - b.oy * s, z = -b.cz - b.oz * s; e[0] = r[0] * s; e[1] = r[3] * s; e[2] = r[6] * s; e[4] = r[1] * s; e[5] = r[4] * s; e[6] = r[7] * s; e[8] = r[2] * s; e[9] = r[5] * s; e[10] = r[8] * s; e[12] = b.pos.x + r[0] * x + r[1] * y + r[2] * z; e[13] = b.pos.y + r[3] * x + r[4] * y + r[5] * z; e[14] = b.pos.z + r[6] * x + r[7] * y + r[8] * z; b.mesh.matrixWorldNeedsUpdate = true; }

// o: {vox,nx,ny,nz,s,pos (world place of the grid corner), q, v, w, kind}
export function addBody(o) {
  const b = { kind: 'chunk', s: S, ox: 0, oy: 0, oz: 0, v: new T.Vector3(), w: new T.Vector3(), q: new T.Quaternion(), still: 0, cool: 0, age: 0, asleep: false, ...o, R: new Float32Array(9) };
  const corner = b.pos; b.pos = new T.Vector3(); b.cx = undefined; rot(b); if (!build(b)) return null;
  const r = b.R; b.pos.set(corner.x + r[0] * b.cx + r[1] * b.cy + r[2] * b.cz, corner.y + r[3] * b.cx + r[4] * b.cy + r[5] * b.cz, corner.z + r[6] * b.cx + r[7] * b.cy + r[8] * b.cz); place(b);
  bodies.push(b);
  let dyn = 0, small = null; for (const c of bodies) if (c.kind === 'chunk' && !c.held) { dyn++; if (c !== b && (!small || c.n < small.n)) small = c; }
  if (dyn > MAXB && small) crumble(small);
  return b;
}
export function pieceFromWorld(vox, nx, ny, nz, x, y, z, v, w) { return addBody({ vox, nx, ny, nz, ox: x & 3, oy: y & 3, oz: z & 3, pos: new T.Vector3(x * S, y * S, z * S), v: v || new T.Vector3(), w: w || new T.Vector3() }); }
export function drop(b) { const i = bodies.indexOf(b); if (i >= 0) bodies.splice(i, 1); if (b.mesh) { scene.remove(b.mesh); b.mesh.geometry.dispose(); b.mesh = null; } b.dead = true; }
const cell = (b, i, out) => { const x = (i % b.nx + 0.5) * b.s - b.cx, z = ((i / b.nx | 0) % b.nz + 0.5) * b.s - b.cz, y = ((i / (b.nx * b.nz) | 0) + 0.5) * b.s - b.cy, r = b.R; out.x = b.pos.x + r[0] * x + r[1] * y + r[2] * z; out.y = b.pos.y + r[3] * x + r[4] * y + r[5] * z; out.z = b.pos.z + r[6] * x + r[7] * y + r[8] * z; return out; };
export function velAt(b, p, o) { const x = p.x - b.pos.x, y = p.y - b.pos.y, z = p.z - b.pos.z; return o.set(b.v.x + b.w.y * z - b.w.z * y, b.v.y + b.w.z * x - b.w.x * z, b.v.z + b.w.x * y - b.w.y * x); }
// Turn a chunk into loose cubes.
export function crumble(b, share = 1) {
  const keep = Math.min(70, b.n * 0.5) * share, p = new T.Vector3(), v = new T.Vector3(); let pay = 0;
  for (let i = 0; i < b.vox.length; i++) if (b.vox[i]) { pay += VALUE[b.vox[i]]; if (EXPL[b.vox[i]] && Math.random() < 0.3) cb.explode(cell(b, i, p).x, p.y, p.z); if (Math.random() < keep / b.n) { cell(b, i, p); velAt(b, p, v); debris(p.x, p.y, p.z, v.x + (Math.random() - 0.5) * 3, v.y + Math.random() * 2, v.z + (Math.random() - 0.5) * 3, b.vox[i], b.s * (0.6 + Math.random() * 0.5)); } }
  cb.earn(pay); cb.dust(b.pos.x, b.pos.y, b.pos.z, Math.min(5, b.rad), Math.min(14, 2 + b.n / 60)); drop(b);
}
// After voxels are gone: split into connected parts, each a body of its own.
function split(b, labels) {
  const { vox, nx, ny, nz } = b, nxz = nx * nz, N = vox.length, lab = new Int32Array(N), parts = []; const st = [];
  for (let i = 0; i < N; i++) {
    if (!vox[i] || lab[i]) continue; const id = parts.length + 1, p = { n: 0, x0: 1e9, x1: 0, y0: 1e9, y1: 0, z0: 1e9, z1: 0, id }; parts.push(p); st.push(i); lab[i] = id; const g = labels ? labels[i] : 0;
    while (st.length) { const j = st.pop(), x = j % nx, z = (j / nx | 0) % nz, y = j / nxz | 0; p.n++; if (x < p.x0) p.x0 = x; if (x > p.x1) p.x1 = x; if (y < p.y0) p.y0 = y; if (y > p.y1) p.y1 = y; if (z < p.z0) p.z0 = z; if (z > p.z1) p.z1 = z;
      const go = k => { if (vox[k] && !lab[k] && (!labels || labels[k] === g)) { lab[k] = id; st.push(k); } };
      if (x) go(j - 1); if (x < nx - 1) go(j + 1); if (z) go(j - nx); if (z < nz - 1) go(j + nx); if (y) go(j - nxz); if (y < ny - 1) go(j + nxz); }
  }
  if (!parts.length) { drop(b); return; }
  if (parts.length === 1 && parts[0].n >= 14) { if (!build(b)) drop(b); return; }
  const p0 = new T.Vector3(), v = new T.Vector3(), minN = b.s < 0.4 ? 30 : 16;
  for (const p of parts) {
    if (p.n < minN) { let c = 0; for (let y = p.y0; y <= p.y1; y++) for (let z = p.z0; z <= p.z1; z++) for (let x = p.x0; x <= p.x1; x++) { const i = x + z * nx + y * nxz; if (lab[i] === p.id && c++ < 5) { cell(b, i, p0); velAt(b, p0, v); debris(p0.x, p0.y, p0.z, v.x, v.y, v.z, vox[i], b.s * 0.9); } } continue; }
    const ax = p.x1 - p.x0 + 1, ay = p.y1 - p.y0 + 1, az = p.z1 - p.z0 + 1, nv = new Uint8Array(ax * ay * az);
    for (let y = p.y0; y <= p.y1; y++) for (let z = p.z0; z <= p.z1; z++) for (let x = p.x0; x <= p.x1; x++) { const i = x + z * nx + y * nxz; if (lab[i] === p.id) nv[x - p.x0 + (z - p.z0) * ax + (y - p.y0) * ax * az] = vox[i]; }
    const r = b.R, lx = p.x0 * b.s - b.cx, ly = p.y0 * b.s - b.cy, lz = p.z0 * b.s - b.cz;
    const c = addBody({ vox: nv, nx: ax, ny: ay, nz: az, s: b.s, ox: b.ox + p.x0 & 3, oy: b.oy + p.y0 & 3, oz: b.oz + p.z0 & 3, kind: 'chunk', pos: new T.Vector3(b.pos.x + r[0] * lx + r[1] * ly + r[2] * lz, b.pos.y + r[3] * lx + r[4] * ly + r[5] * lz, b.pos.z + r[6] * lx + r[7] * ly + r[8] * lz), q: b.q.clone(), cool: 0.12 });
    if (c) { velAt(b, c.pos, c.v); c.w.copy(b.w).multiplyScalar(0.8); }
  }
  drop(b);
}
export function shatter(b, k) {
  const N = b.vox.length, nxz = b.nx * b.nz, lab = new Uint8Array(N), sd = []; for (let i = 0; i < k; i++) sd.push([Math.random() * b.nx, Math.random() * b.ny, Math.random() * b.nz]);
  for (let i = 0; i < N; i++) if (b.vox[i]) { const x = i % b.nx, z = (i / b.nx | 0) % b.nz, y = i / nxz | 0; let bd = 1e9; for (let s = 0; s < k; s++) { const d = (x - sd[s][0]) ** 2 + (y - sd[s][1]) ** 2 * 1.6 + (z - sd[s][2]) ** 2; if (d < bd) { bd = d; lab[i] = s + 1; } } }
  split(b, lab);
}
// Bite a hole out of a body. Returns the number of voxels lost.
export function carveBody(b, x, y, z, r, chance = 1) {
  const o = toLocal(b, x, y, z, [0, 0, 0]), s = b.s, cx = (o[0] + b.cx) / s, cy = (o[1] + b.cy) / s, cz = (o[2] + b.cz) / s, R = r / s, p = new T.Vector3(); let n = 0, pay = 0;
  for (let j = Math.max(0, Math.floor(cy - R)); j < Math.min(b.ny, cy + R); j++) for (let k = Math.max(0, Math.floor(cz - R)); k < Math.min(b.nz, cz + R); k++) for (let i = Math.max(0, Math.floor(cx - R)); i < Math.min(b.nx, cx + R); i++) {
    const d = (i + 0.5 - cx) ** 2 + (j + 0.5 - cy) ** 2 + (k + 0.5 - cz) ** 2; if (d > R * R) continue; const q = i + k * b.nx + j * b.nx * b.nz, m = b.vox[q]; if (!m || Math.random() > chance) continue;
    b.vox[q] = 0; n++; pay += VALUE[m] * (s < 0.4 ? 0.9 : 1); if (Math.random() < 0.12) { cell(b, q, p); debris(p.x, p.y, p.z, b.v.x + (p.x - x) * 3, b.v.y + 2 + Math.random() * 4, b.v.z + (p.z - z) * 3, m, s); } if (EXPL[m]) cb.explode(x, y, z);
  }
  if (n) { cb.earn(pay, n); b.hurt = (b.hurt || 0) + n; }
  return n;
}
export function wake(b) { b.asleep = false; b.still = 0; }
export function push(b, x, y, z, px, py, pz) { wake(b); b.v.x += x * b.im; b.v.y += y * b.im; b.v.z += z * b.im; spin(b, px - b.pos.x, py - b.pos.y, pz - b.pos.z, x, y, z); }
function spin(b, rx, ry, rz, jx, jy, jz) { const tx = ry * jz - rz * jy, ty = rz * jx - rx * jz, tz = rx * jy - ry * jx, r = b.R, i = b.ii, a = (r[0] * tx + r[3] * ty + r[6] * tz) * i[0], c = (r[1] * tx + r[4] * ty + r[7] * tz) * i[1], d = (r[2] * tx + r[5] * ty + r[8] * tz) * i[2]; b.w.x += r[0] * a + r[1] * c + r[2] * d; b.w.y += r[3] * a + r[4] * c + r[5] * d; b.w.z += r[6] * a + r[7] * c + r[8] * d; }
export function blastBodies(x, y, z, r, force, bite = 0.6) {
  for (const b of [...bodies]) {
    if (b.dead) continue; const dx = b.pos.x - x, dy = b.pos.y - y, dz = b.pos.z - z, d = Math.hypot(dx, dy, dz); if (d > r * 1.7 + b.rad) continue;
    b.drive = null; wake(b); const near = Math.max(0, 1 - Math.max(0, d - b.rad * 0.6) / (r * 1.7)), k = force * near / Math.cbrt(Math.max(1, b.m)) * 1.6, u = 1 / (d || 1);
    b.v.x += dx * u * k; b.v.y += (dy * u + 0.55) * k; b.v.z += dz * u * k; b.w.x += (Math.random() - 0.5) * k * 0.5; b.w.y += (Math.random() - 0.5) * k * 0.3; b.w.z += (Math.random() - 0.5) * k * 0.5;
    if (bite && d < r + b.rad) { const n = carveBody(b, x, y, z, r * bite + 0.4, 0.9); if (n) { if (b.n - n < 20) crumble(b); else split(b); } }
  }
}

/* ---------- motion ---------- */
const P = [0, 0, 0], NM = [0, 0, 0];
function worldContact(x, y, z) {
  const i = Math.floor(x / S), j = Math.floor(y / S), k = Math.floor(z / S); if (!get(i, j, k)) return 0;
  let nx = (get(i - 1, j, k) ? 1 : 0) - (get(i + 1, j, k) ? 1 : 0), ny = (get(i, j - 1, k) ? 1 : 0) - (get(i, j + 1, k) ? 1 : 0), nz = (get(i, j, k - 1) ? 1 : 0) - (get(i, j, k + 1) ? 1 : 0), l = Math.hypot(nx, ny, nz);
  if (!l) { nx = 0; ny = 1; nz = 0; l = 1; } NM[0] = nx / l; NM[1] = ny / l; NM[2] = nz / l;
  const f = (n, o, c) => n > 0 ? ((c + 1) * S - o) / n : n < 0 ? (c * S - o) / n : 1e9; return Math.min(S, f(NM[0], x, i), f(NM[1], y, j), f(NM[2], z, k)) + 1e-4;
}
function impulse(b, rx, ry, rz, n, dep, dt, other) {
  let vx = b.v.x + b.w.y * rz - b.w.z * ry, vy = b.v.y + b.w.z * rx - b.w.x * rz, vz = b.v.z + b.w.x * ry - b.w.y * rx;
  if (other) { vx -= other.v.x; vy -= other.v.y; vz -= other.v.z; }
  const vn = vx * n[0] + vy * n[1] + vz * n[2]; if (vn >= 0) return 0;
  const k = (ax, ay, az) => { const tx = ry * az - rz * ay, ty = rz * ax - rx * az, tz = rx * ay - ry * ax, r = b.R, i = b.ii, A = r[0] * tx + r[3] * ty + r[6] * tz, B = r[1] * tx + r[4] * ty + r[7] * tz, C = r[2] * tx + r[5] * ty + r[8] * tz; return b.im + A * A * i[0] + B * B * i[1] + C * C * i[2]; };
  const e = vn < -3 ? 0.18 : 0, j = -(1 + e) * vn / k(n[0], n[1], n[2]) * (other ? 0.5 : 0.62);
  let jx = n[0] * j, jy = n[1] * j, jz = n[2] * j, tx = vx - vn * n[0], ty = vy - vn * n[1], tz = vz - vn * n[2]; const tl = Math.hypot(tx, ty, tz);
  if (tl > 1e-4) { tx /= tl; ty /= tl; tz /= tl; const jt = Math.min(tl / k(tx, ty, tz) * 0.5, j * 0.65); jx -= tx * jt; jy -= ty * jt; jz -= tz * jt; }
  b.v.x += jx * b.im; b.v.y += jy * b.im; b.v.z += jz * b.im; spin(b, rx, ry, rz, jx, jy, jz);
  if (other && !other.drive) { const s = Math.min(1, b.m / other.m); other.v.x -= jx * other.im * s * 0.6; other.v.y -= jy * other.im * s * 0.6; other.v.z -= jz * other.im * s * 0.6; if (-vn > 2) wake(other); }
  return -vn;
}
export function stepBodies(dt) {
  for (const b of [...bodies]) {
    if (b.dead || b.asleep || b.drive) continue; if (!loadedAt(b.pos.x, b.pos.z) && b.pos.x > 0 && b.pos.z > 0 && b.pos.x < SIZE && b.pos.z < SIZE) { b.gone = true; drop(b); continue; } b.age += dt; b.cool -= dt;
    if (!b.held) b.v.y -= G * dt; const sp = b.v.length(); if (sp > 60) b.v.multiplyScalar(60 / sp); const wl = b.w.length(), wm = 9; if (wl > wm) b.w.multiplyScalar(wm / wl); b.w.multiplyScalar(1 - 0.25 * dt);
    b.pos.addScaledVector(b.v, dt); q0.set(b.w.x * dt * 0.5, b.w.y * dt * 0.5, b.w.z * dt * 0.5, 0).multiply(b.q); b.q.x += q0.x; b.q.y += q0.y; b.q.z += q0.z; b.q.w += q0.w; b.q.normalize(); rot(b);
    let deep = 0, dx = 0, dy = 0, dz = 0, hitV = 0, hx = 0, hy = 0, hz = 0, hits = 0; const r = b.R, pt = b.pts;
    for (let i = 0; i < pt.length; i += 3) {
      const rx = r[0] * pt[i] + r[1] * pt[i + 1] + r[2] * pt[i + 2], ry = r[3] * pt[i] + r[4] * pt[i + 1] + r[5] * pt[i + 2], rz = r[6] * pt[i] + r[7] * pt[i + 1] + r[8] * pt[i + 2];
      const x = b.pos.x + rx, y = b.pos.y + ry, z = b.pos.z + rz, dep = worldContact(x, y, z); if (!dep) continue; hits++;
      const vn = impulse(b, rx, ry, rz, NM, dep, dt); if (vn > hitV) { hitV = vn; hx = x; hy = y; hz = z; }
      if (dep > deep) { deep = dep; dx = NM[0]; dy = NM[1]; dz = NM[2]; }
    }
    if (deep > 0.03) { const k = Math.min(0.2, deep * 0.45); b.pos.x += dx * k; b.pos.y += dy * k; b.pos.z += dz * k; }
    for (const o of bodies) { if (o === b || o.dead || o.held) continue; const d = o.pos.distanceToSquared(b.pos), R = o.rad + b.rad; if (d > R * R) continue; if (b.n > o.n * 6 && !o.drive && !o.asleep) continue; let c = 0;
      for (let i = 0; i < pt.length && c < 6; i += 3) { const rx = r[0] * pt[i] + r[1] * pt[i + 1] + r[2] * pt[i + 2], ry = r[3] * pt[i] + r[4] * pt[i + 1] + r[5] * pt[i + 2], rz = r[6] * pt[i] + r[7] * pt[i + 1] + r[8] * pt[i + 2], x = b.pos.x + rx, y = b.pos.y + ry, z = b.pos.z + rz;
        if (!bodyAt(o, x, y, z)) continue; c++; const s = o.s; const gx = (bodyAt(o, x - s, y, z) ? 1 : 0) - (bodyAt(o, x + s, y, z) ? 1 : 0), gy = (bodyAt(o, x, y - s, z) ? 1 : 0) - (bodyAt(o, x, y + s, z) ? 1 : 0), gz = (bodyAt(o, x, y, z - s) ? 1 : 0) - (bodyAt(o, x, y, z + s) ? 1 : 0), l = Math.hypot(gx, gy, gz); if (l) { NM[0] = gx / l; NM[1] = gy / l; NM[2] = gz / l; } else { const q = Math.hypot(rx, ry, rz) || 1; NM[0] = -rx / q; NM[1] = -ry / q; NM[2] = -rz / q; }
        const vn = impulse(b, rx, ry, rz, NM, s, dt, o); b.pos.x += NM[0] * 0.03; b.pos.y += NM[1] * 0.03; b.pos.z += NM[2] * 0.03; if (vn > 5 && (o.drive || o.kind === 'car')) { o.drive = null; wake(o); if (b.m > 8 && o.cool <= 0) { o.cool = 0.3; const k = carveBody(o, x, y, z, 0.9); if (k) { if (o.n - k < 40) crumble(o); else split(o); break; } } } } }
    place(b);
    if (hitV > 4.5 && b.cool <= 0 && !b.dead && !b.held) { b.cool = 0.14; smash(b, hx, hy, hz, hitV); if (b.dead) continue; }
    if (b.pos.y < SEA - b.rad * 0.4 && (b.pos.x < 0 || b.pos.z < 0 || b.pos.x > SIZE || b.pos.z > SIZE) || b.pos.y < -4) { cb.splash(b.pos.x, b.pos.z, b.rad); drop(b); continue; }
    if (hits && b.v.lengthSq() < 0.5 && b.w.lengthSq() < 0.35) b.still += dt; else b.still = Math.max(0, b.still - dt * 0.5);
    if (b.held) b.still = 0;
    if (b.still > 0.7 || (b.age > 22 && hits && b.kind === 'chunk')) { if (b.s === S && b.kind === 'chunk') rest(b); else { b.asleep = true; b.v.set(0, 0, 0); b.w.set(0, 0, 0); } }
  }
  // old small scraps make room
  let sl = 0; for (const b of bodies) if (b.asleep && b.kind === 'chunk') sl++; if (sl > 18) { const b = bodies.find(b => b.asleep && b.kind === 'chunk'); if (b) crumble(b, 0.5); }
}
function smash(b, x, y, z, v) {
  const big = Math.cbrt(b.m), r = Math.min(3.4, 0.35 + big * 0.055 * v); cb.hit(x, y, z, v, b);
  if (r > 0.6 && v > 5.5) { const ground = y < 5.6, o = carve(x, y, z, ground ? r * 0.55 : r, 0.5 + v * 0.05, 14); if (o.n) { cb.earn(o.value, o.n); spray(o.pts, x, y, z, 3); b.v.multiplyScalar(0.93); } }
  if (b.kind === 'car' && v < 9) return;
  const n = carveBody(b, x, y, z, Math.min(r, b.rad * 0.5) * 0.8, 0.8); if (b.n - n < 20) { crumble(b); return; }
  if (v > 7 && b.n > 220 && b.kind === 'chunk') { const k = b.n > 9000 ? 5 : b.n > 2500 ? 4 : b.n > 700 ? 3 : 2; cb.dust(x, y, z, Math.min(7, b.rad), 16); shatter(b, k); }
  else if (v > 10 && b.n < 90 && b.kind === 'chunk') crumble(b); else if (n) split(b);
}
function rest(b) {
  const r = b.R, s = b.s, ex = b.rad, x0 = Math.floor((b.pos.x - ex) / S), x1 = Math.ceil((b.pos.x + ex) / S), y0 = Math.max(1, Math.floor((b.pos.y - ex) / S)), y1 = Math.ceil((b.pos.y + ex) / S), z0 = Math.floor((b.pos.z - ex) / S), z1 = Math.ceil((b.pos.z + ex) / S);
  for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) { const m = bodyAt(b, (x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S); if (m) bake(x, y, z, m); }
  cb.dust(b.pos.x, b.pos.y, b.pos.z, Math.min(3, b.rad), 3); drop(b);
}

/* ---------- small cubes ---------- */
const MAXD = 2200, deb = []; let dMesh, di = 0; const m4 = new T.Matrix4(), col = new T.Color(), e0 = new T.Euler();
function initDebris() {
  dMesh = new T.InstancedMesh(new T.BoxGeometry(1, 1, 1), new T.MeshLambertMaterial(), MAXD); dMesh.frustumCulled = false; dMesh.castShadow = true; dMesh.receiveShadow = true; dMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
  for (let i = 0; i < MAXD; i++) { deb.push({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, a: 0, b: 0, wa: 0, wb: 0, s: 0, rest: false, pull: 0 }); dMesh.setColorAt(i, col.set('#fff')); }
  m4.makeScale(0, 0, 0); for (let i = 0; i < MAXD; i++) dMesh.setMatrixAt(i, m4); scene.add(dMesh);
}
export const debrisList = deb;
export function debris(x, y, z, vx, vy, vz, m, size = 0.35) { const d = deb[di], M0 = MAT[m & 63] || MAT[8]; d.x = x; d.y = y; d.z = z; d.vx = vx; d.vy = vy; d.vz = vz; d.a = Math.random() * 6; d.b = Math.random() * 6; d.wa = (Math.random() - 0.5) * 16; d.wb = (Math.random() - 0.5) * 16; d.s = size; d.life = 7 + Math.random() * 7; d.rest = false; const k = 0.8 + Math.random() * 0.35; col.setRGB(M0.rgb[0] * k, M0.rgb[1] * k, M0.rgb[2] * k); dMesh.setColorAt(di, col); dMesh.instanceColor.needsUpdate = true; di = (di + 1) % MAXD; }
export function spray(pts, x, y, z, force, size = 0.5) { for (let i = 0; i < pts.length; i += 4) { const a = pts[i] - x, b = pts[i + 1] - y, c = pts[i + 2] - z, l = Math.hypot(a, b, c) || 1, f = force * (0.4 + Math.random()); debris(pts[i], pts[i + 1], pts[i + 2], a / l * f + (Math.random() - 0.5) * 3, b / l * f + force * 0.35 * Math.random() + 1, c / l * f + (Math.random() - 0.5) * 3, pts[i + 3], size * (0.45 + Math.random() * 0.6)); } }
export function stepDebris(dt) {
  for (let i = 0; i < MAXD; i++) {
    const d = deb[i]; if (d.life <= 0) { if (d.s) { d.s = 0; m4.makeScale(0, 0, 0); dMesh.setMatrixAt(i, m4); } continue; } d.life -= dt;
    if (d.rest) { if (!get(Math.floor(d.x / S), Math.floor((d.y - d.s * 0.5 - 0.08) / S), Math.floor(d.z / S))) d.rest = false; else if (d.life > 0.6) continue; }
    if (!d.rest) {
      d.vy -= G * dt; const nx = d.x + d.vx * dt, ny = d.y + d.vy * dt, nz = d.z + d.vz * dt, h = d.s * 0.5, at = (x, y, z) => get(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S));
      if (at(nx, d.y, d.z)) { d.vx *= -0.35; } else d.x = nx; if (at(d.x, d.y, nz)) { d.vz *= -0.35; } else d.z = nz;
      if (d.vy < 0 && at(d.x, ny - h, d.z)) { if (d.vy > -1.6) { d.rest = true; d.a = Math.round(d.a / 1.5708) * 1.5708; d.vx = d.vy = d.vz = 0; d.y = (Math.floor((ny - h) / S) + 1) * S + h; } else { d.vy *= -0.32; d.vx *= 0.6; d.vz *= 0.6; d.wa *= 0.5; d.wb *= 0.5; } } else if (d.vy > 0 && at(d.x, ny + h, d.z)) d.vy = 0; else d.y = ny;
      d.a += d.wa * dt; d.b += d.wb * dt; if (d.y < SEA - 0.3 && !at(d.x, d.y, d.z)) { d.vy *= 0.8; d.life -= dt * 4; }
    }
    const s = d.s * Math.min(1, d.life * 1.7); e0.set(d.a, d.b, 0); m4.makeRotationFromEuler(e0); const e = m4.elements; for (let k = 0; k < 11; k++) e[k] *= s; e[12] = d.x; e[13] = d.y; e[14] = d.z; dMesh.setMatrixAt(i, m4);
  }
  dMesh.instanceMatrix.needsUpdate = true;
}
// Nearest body along a ray.
export function rayBodies(o, d, max) {
  let best = null; for (const b of bodies) { const rx = b.pos.x - o.x, ry = b.pos.y - o.y, rz = b.pos.z - o.z, t = rx * d.x + ry * d.y + rz * d.z; if (t < -b.rad || t - b.rad > max) continue; const c = rx * rx + ry * ry + rz * rz - t * t; if (c > b.rad * b.rad) continue;
    for (let k = Math.max(0, t - b.rad), e = Math.min(max, t + b.rad); k < e; k += b.s * 0.45) if (bodyAt(b, o.x + d.x * k, o.y + d.y * k, o.z + d.z * k)) { if (!best || k < best.t) best = { b, t: k, p: new T.Vector3(o.x + d.x * k, o.y + d.y * k, o.z + d.z * k) }; break; } }
  return best;
}
export function refresh(b) { split(b); }
const e9 = new T.Euler(); export function setPose(b, x, y, z, yaw, pitch = 0, roll = 0) { b.q.setFromEuler(e9.set(roll, yaw, pitch, 'YZX')); b.pos.set(x, y, z); rot(b); place(b); }
