// The voxel city: storage, meshing, ray casts, carving, loose-part search and building collapse.
import * as T from '../vendor/three.min.js';
import { STRUCT, HARD, VALUE, EXPL, RUB, MAT, M } from './tex.js';

export const W = 384, H = 128, D = 384, S = 0.5, GY = 10;          // voxels across, up, deep; metres per voxel; street level
export const SIZE = W * S, GROUND = GY * S, SEA = 2.6;
const CH = 32, CX = W / CH, CY = H / CH, CZ = D / CH, WD = W * D;
export const grid = new Uint8Array(WD * H);
const mark = new Uint8Array(WD * H), colB = new Uint16Array(WD);
export const buildings = [];
export const stat = { total: 1, gone: 0 };
const chunks = [], dirty = new Set();
const group = new T.Group();
let material;

export const idx = (x, y, z) => x + z * W + y * WD;
export const get = (x, y, z) => x < 0 || z < 0 || x >= W || z >= D || y >= H ? 0 : y < 0 ? 1 : grid[x + z * W + y * WD];
export const solidAt = (x, y, z) => get(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S)) !== 0;
export const put = (x, y, z, m) => { if (x >= 0 && z >= 0 && y >= 0 && x < W && z < D && y < H) grid[x + z * W + y * WD] = m; };

/* ---------- meshing ---------- */
let cap = 60000, P = new Float32Array(cap * 3), Nn = new Int8Array(cap * 4), A = new Uint8Array(cap * 4), I = new Uint32Array(cap * 1.5 | 0);
function grow() { cap *= 2; const p = new Float32Array(cap * 3), n = new Int8Array(cap * 4), a = new Uint8Array(cap * 4), i = new Uint32Array(cap * 1.5 | 0); p.set(P); n.set(Nn); a.set(A); i.set(I); P = p; Nn = n; A = a; I = i; }
let mask = new Int32Array(4096);
const E = 0.004;
// g is a padded array: (nx+2) x (ny+2) x (nz+2), ordered x, then z, then y. Output positions start at ox, oy, oz.
export function meshVox(g, nx, ny, nz, ox, oy, oz) {
  const sx = nx + 2, sxz = sx * (nz + 2), n = [nx, ny, nz], str = [1, sxz, sx], o = [ox, oy, oz];
  let vc = 0, ic = 0; const q = [0, 0, 0];
  for (let a = 0; a < 3; a++) {
    const u = (a + 1) % 3, v = (a + 2) % 3, sa = str[a], su = str[u], sv = str[v], nu = n[u], nv = n[v], na = n[a];
    if (mask.length < nu * nv) mask = new Int32Array(nu * nv);
    for (let dir = -1; dir <= 1; dir += 2) for (let i = 0; i < na; i++) {
      let any = false, k = 0;
      for (let y = 0; y < nv; y++) {
        let b = (i + 1) * sa + (y + 1) * sv + su;
        for (let x = 0; x < nu; x++, b += su, k++) {
          const c = g[b]; if (!c) { mask[k] = 0; continue; }
          const f = b + dir * sa; if (g[f]) { mask[k] = 0; continue; }
          const l = g[f - su] ? 1 : 0, r = g[f + su] ? 1 : 0, d = g[f - sv] ? 1 : 0, t = g[f + sv] ? 1 : 0;
          const a0 = l && d ? 0 : 3 - l - d - (g[f - su - sv] ? 1 : 0), a1 = r && d ? 0 : 3 - r - d - (g[f + su - sv] ? 1 : 0), a2 = r && t ? 0 : 3 - r - t - (g[f + su + sv] ? 1 : 0), a3 = l && t ? 0 : 3 - l - t - (g[f - su + sv] ? 1 : 0);
          mask[k] = (c & 63) | a0 << 8 | a1 << 10 | a2 << 12 | a3 << 14; any = true;
        }
      }
      if (!any) continue;
      for (let y = 0; y < nv; y++) for (let x = 0; x < nu;) {
        const m = mask[y * nu + x]; if (!m) { x++; continue; }
        const a0 = m >> 8 & 3, a1 = m >> 10 & 3, a2 = m >> 12 & 3, a3 = m >> 14 & 3; let w = 1, h = 1;
        if (a0 === a1 && a3 === a2) while (x + w < nu && mask[y * nu + x + w] === m) w++;
        if (a0 === a3 && a1 === a2) grow: while (y + h < nv) { for (let j = 0; j < w; j++) if (mask[(y + h) * nu + x + j] !== m) break grow; h++; }
        for (let yy = 0; yy < h; yy++) mask.fill(0, (y + yy) * nu + x, (y + yy) * nu + x + w);
        if (vc + 4 > cap) grow();
        const layer = m & 63;
        for (let c = 0; c < 4; c++) {
          const cu = c === 1 || c === 2, cv = c > 1;
          q[a] = o[a] + i + (dir > 0 ? 1 : 0); q[u] = o[u] + x + (cu ? w + E : -E); q[v] = o[v] + y + (cv ? h + E : -E);
          P[vc * 3] = q[0]; P[vc * 3 + 1] = q[1]; P[vc * 3 + 2] = q[2];
          const e = vc * 4; Nn[e] = Nn[e + 1] = Nn[e + 2] = 0; Nn[e + a] = dir * 127; A[e] = layer; A[e + 1] = c === 0 ? a0 : c === 1 ? a1 : c === 2 ? a2 : a3; vc++;
        }
        const b = vc - 4, fl = a0 + a2 < a1 + a3, t = fl ? [1, 2, 3, 1, 3, 0] : [0, 1, 2, 0, 2, 3];
        if (dir > 0) for (let j = 0; j < 6; j++) I[ic++] = b + t[j]; else for (let j = 5; j >= 0; j--) I[ic++] = b + t[j];
        x += w;
      }
    }
  }
  if (!ic) return null;
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.BufferAttribute(P.slice(0, vc * 3), 3));
  geo.setAttribute('normal', new T.BufferAttribute(Nn.slice(0, vc * 4), 4, true));
  geo.setAttribute('aData', new T.BufferAttribute(A.slice(0, vc * 4), 4));
  geo.setIndex(new T.BufferAttribute(vc < 65536 ? new Uint16Array(I.subarray(0, ic)) : I.slice(0, ic), 1));
  return geo;
}

const PAD = CH + 2, pad = new Uint8Array(PAD * PAD * PAD);
function meshChunk(ci) {
  const c = chunks[ci], x0 = c.x * CH, y0 = c.y * CH, z0 = c.z * CH; let any = 0;
  for (let y = -1; y <= CH; y++) for (let z = -1; z <= CH; z++) {
    const o = (y + 1) * PAD * PAD + (z + 1) * PAD, wy = y0 + y, wz = z0 + z;
    if (wy < 0) { pad.fill(1, o, o + PAD); continue; }
    if (wy >= H || wz < 0 || wz >= D) { pad.fill(0, o, o + PAD); continue; }
    const b = wz * W + wy * WD;
    for (let x = -1; x <= CH; x++) { const wx = x0 + x, v = wx < 0 || wx >= W ? 0 : grid[b + wx]; pad[o + x + 1] = v; any |= v; }
  }
  const geo = any ? meshVox(pad, CH, CH, CH, x0, y0, z0) : null;
  if (c.mesh.geometry) c.mesh.geometry.dispose();
  c.mesh.visible = !!geo;
  if (geo) { geo.boundingSphere = new T.Sphere(new T.Vector3(x0 + CH / 2, y0 + CH / 2, z0 + CH / 2), CH * 0.87); c.mesh.geometry = geo; } else c.mesh.geometry = new T.BufferGeometry();
}
const touch = (x, y, z) => {
  const cx = x >> 5, cy = y >> 5, cz = z >> 5, lx = x & 31, ly = y & 31, lz = z & 31;
  const x0 = lx === 0 && cx > 0 ? -1 : 0, x1 = lx === 31 && cx < CX - 1 ? 1 : 0, y0 = ly === 0 && cy > 0 ? -1 : 0, y1 = ly === 31 && cy < CY - 1 ? 1 : 0, z0 = lz === 0 && cz > 0 ? -1 : 0, z1 = lz === 31 && cz < CZ - 1 ? 1 : 0;
  for (let a = y0; a <= y1; a++) for (let b = z0; b <= z1; b++) for (let c = x0; c <= x1; c++) dirty.add((cy + a) * CX * CZ + (cz + b) * CX + cx + c);
};

export function initWorld(scene, mat) {
  material = mat; scene.add(group); group.scale.setScalar(S); group.updateMatrixWorld(true);
  for (let y = 0; y < CY; y++) for (let z = 0; z < CZ; z++) for (let x = 0; x < CX; x++) {
    const mesh = new T.Mesh(new T.BufferGeometry(), material); mesh.castShadow = mesh.receiveShadow = true; mesh.matrixAutoUpdate = false; mesh.visible = false; group.add(mesh); mesh.updateMatrixWorld(true);
    chunks.push({ x, y, z, mesh });
  }
}
export function clearWorld() { grid.fill(0); mark.fill(0); colB.fill(0); buildings.length = 0; dirty.clear(); failing.length = 0; seeds.length = 0; stat.gone = 0; stat.total = 1; }
// Called once a map has been drawn into the grid.
export async function finishWorld(progress) {
  let total = 0; for (let i = GY * WD; i < grid.length; i++) if (STRUCT[grid[i]]) total++;
  stat.total = total; stat.gone = 0;
  for (const b of buildings) { scanBuilding(b); b.orig = b.cnt.slice(); b.mass0 = b.cnt.reduce((a, c) => a + c, 0); }
  for (let i = 0; i < chunks.length; i++) { meshChunk(i); if (i % 24 === 23) { progress(i / chunks.length); await new Promise(r => setTimeout(r)); } }
}
export function remesh(budget, px, pz) {
  if (!dirty.size) return 0;
  const t0 = performance.now(), list = [...dirty];
  if (list.length > 3) list.sort((a, b) => dist(a) - dist(b));
  function dist(i) { const c = chunks[i]; return (c.x * 16 + 8 - px) ** 2 + (c.z * 16 + 8 - pz) ** 2; }
  for (const i of list) { dirty.delete(i); meshChunk(i); if (performance.now() - t0 > budget) break; }
  return dirty.size;
}

/* ---------- ray cast ---------- */
export function raycast(ox, oy, oz, dx, dy, dz, max) {
  let x = Math.floor(ox / S), y = Math.floor(oy / S), z = Math.floor(oz / S);
  const sx = Math.sign(dx), sy = Math.sign(dy), sz = Math.sign(dz), ix = Math.abs(S / dx), iy = Math.abs(S / dy), iz = Math.abs(S / dz);
  const f = (o, c, s, i) => s === 0 ? Infinity : (s > 0 ? (c + 1) * S - o : o - c * S) / S * i;
  let tx = f(ox, x, sx, ix), ty = f(oy, y, sy, iy), tz = f(oz, z, sz, iz), t = 0, nx = 0, ny = 0, nz = 0;
  for (let k = 0; k < 900 && t <= max; k++) {
    const m = get(x, y, z); if (m) return { t, x, y, z, m, nx, ny, nz, p: new T.Vector3(ox + dx * t, oy + dy * t, oz + dz * t) };
    if (tx < ty && tx < tz) { x += sx; t = tx; tx += ix; nx = -sx; ny = nz = 0; } else if (ty < tz) { y += sy; t = ty; ty += iy; ny = -sy; nx = nz = 0; } else { z += sz; t = tz; tz += iz; nz = -sz; nx = ny = 0; }
  }
  return null;
}
export function groundBelow(x, y, z, max = 80) { const vx = Math.floor(x / S), vz = Math.floor(z / S); for (let v = Math.floor(y / S), e = v - max; v >= e; v--) if (get(vx, v, vz)) return (v + 1) * S; return -99; }

/* ---------- buildings: each level must still carry what stands on it ---------- */
export function addBuilding(x0, z0, x1, z1, y0, y1) {
  const b = { x0, z0, x1, z1, y0, y1, id: buildings.length + 1, cnt: null, orig: null, box: null, dirtyLevels: new Set(), failing: 0 };
  buildings.push(b); for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) if (x >= 0 && z >= 0 && x < W && z < D) colB[x + z * W] = b.id;
  return b;
}
function scanLevel(b, y) {
  let n = 0, sx = 0, sz = 0, x0 = 1e9, x1 = -1, z0 = 1e9, z1 = -1;
  for (let z = b.z0; z <= b.z1; z++) { let i = b.x0 + z * W + y * WD; for (let x = b.x0; x <= b.x1; x++, i++) if (STRUCT[grid[i]] && grid[i] < RUB) { n++; sx += x; sz += z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
  const k = y - b.y0; b.cnt[k] = n; b.box[k] = [x0, x1, z0, z1, sx, sz];
}
function scanBuilding(b) { const n = b.y1 - b.y0 + 1; b.cnt = new Int32Array(n); b.box = new Array(n); for (let y = b.y0; y <= b.y1; y++) scanLevel(b, y); }
const failing = [];
function checkBuilding(b) {
  for (const k of b.dirtyLevels) scanLevel(b, b.y0 + k); b.dirtyLevels.clear();
  if (b.failing) return;
  let mass = 0, mx = 0, mz = 0, worst = -1, wk = 0;
  for (let k = b.cnt.length - 1; k >= 0; k--) {
    const c = b.cnt[k], o = b.orig[k], bx = b.box[k];
    if (mass > 60 && o > 0 && c > 0) {
      const cx = mx / mass, cz = mz / mass, ix = (bx[1] - bx[0]) * 0.1, iz = (bx[3] - bx[2]) * 0.1;
      const ecc = Math.hypot((cx - bx[4] / c) / (b.x1 - b.x0), (cz - bx[5] / c) / (b.z1 - b.z0)) * 2; const need = 0.26 + 0.28 * Math.min(1, mass / (b.mass0 * 0.8)), r = c / o / (1 + 1.6 * ecc); let bad = r < need ? need - r + 0.1 : 0;
      if (r < 0.9) { if (cx < bx[0] + ix || cx > bx[1] - ix || cz < bx[2] + iz || cz > bx[3] - iz) bad += 1; }
      if (bad > wk) { wk = bad; worst = k; }
    }
    mass += c; mx += bx[4]; mz += bx[5];
  }
  if (worst >= 0) { b.failing = 1; failing.push({ b, y: b.y0 + worst, t: 0.35 + Math.random() * 0.5 }); hooks.creak(b, (b.y0 + worst) * S); }
}
function failLevel(f) {
  const { b, y } = f; b.failing = 0; const pts = [];
  for (let yy = y; yy <= Math.min(y + 1, b.y1); yy++) for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) { const i = idx(x, yy, z); if (grid[i]) { const m = grid[i]; removeAt(x, yy, z, i, m); hooks.earn(VALUE[m]); if (Math.random() < 0.06) pts.push(x * S, yy * S, z * S, m); } }
  for (let k = y - b.y0; k <= y + 1 - b.y0 && k < b.cnt.length; k++) { b.cnt[k] = 0; b.dirtyLevels.add(k); }
  touched.add(b); hooks.crush(pts);
}

/* ---------- carving ---------- */
export const hooks = { piece() { }, earn() { }, creak() { }, crush() { }, explode() { }, loose() { } };
const seeds = [], touched = new Set();
function removeAt(x, y, z, i, m) {
  grid[i] = 0; touch(x, y, z);
  if (y >= GY && STRUCT[m] && m < RUB) stat.gone++;
  const b = colB[x + z * W]; if (b) { const B = buildings[b - 1]; if (y >= B.y0 && y <= B.y1) { B.dirtyLevels.add(y - B.y0); touched.add(B); } }
  seeds.push(i);
}
const rndAt = (x, y, z) => { let h = x * 374761393 + y * 668265263 + z * 2147483647 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Blow a ragged hole. Returns what was removed: {n, value, pts:[x,y,z,mat...]}. keep is the share of voxels reported for debris.
export function carve(px, py, pz, r, power = 1, keep = 60, inner = 0, filter = null) {
  const R = r / S, cx = px / S, cy = py / S, cz = pz / S, out = { n: 0, value: 0, pts: [], mats: {} }, r2 = R * R, in2 = (inner / S) ** 2;
  const y0 = Math.max(1, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
  for (let y = y0; y <= y1; y++) { const dy = (y + 0.5 - cy) ** 2; if (dy > r2) continue; const rz = Math.sqrt(r2 - dy), z0 = Math.max(0, Math.floor(cz - rz)), z1 = Math.min(D - 1, Math.ceil(cz + rz));
    for (let z = z0; z <= z1; z++) { const dz = dy + (z + 0.5 - cz) ** 2; if (dz > r2) continue; const rx = Math.sqrt(r2 - dz), x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(W - 1, Math.ceil(cx + rx));
      for (let x = x0, i = x0 + z * W + y * WD; x <= x1; x++, i++) {
        const m = grid[i]; if (!m) continue; const d2 = dz + (x + 0.5 - cx) ** 2; if (d2 > r2 || d2 < in2) continue;
        if (filter && !filter(x, y, z, m)) continue;
        const f = 1 - Math.sqrt(d2) / R; if (f * 1.6 * power + 0.25 * power < HARD[m] * (0.55 + 0.9 * rndAt(x, y, z))) continue;
        removeAt(x, y, z, i, m); out.n++; out.value += VALUE[m]; if (EXPL[m]) hooks.explode((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S);
        if (out.pts.length < keep * 4) out.pts.push((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S, m); else if (Math.random() < keep / out.n) { const k = (Math.random() * keep | 0) * 4; out.pts[k] = (x + 0.5) * S; out.pts[k + 1] = (y + 0.5) * S; out.pts[k + 2] = (z + 0.5) * S; out.pts[k + 3] = m; }
      } } }
  return out;
}

/* ---------- loose parts: whatever no longer reaches bedrock falls ---------- */
const NB = [-1, 1, -W, W, WD, -WD]; let stack = new Int32Array(1 << 20);
export function settleWorld(dt) {
  for (let i = failing.length - 1; i >= 0; i--) { const f = failing[i]; f.t -= dt; if (f.t <= 0) { failing.splice(i, 1); failLevel(f); } }
  if (touched.size) { for (const b of touched) checkBuilding(b); touched.clear(); }
  if (!seeds.length) return;
  const seen = [], list = seeds.splice(0), t0 = performance.now();
  for (let s = 0; s < list.length; s++) {
    if ((s & 255) === 255 && performance.now() - t0 > 14) { for (let k = s; k < list.length; k++) seeds.push(list[k]); break; }
    for (let k = 0; k < 6; k++) { const a = list[s] + NB[k]; if (a >= WD && a < grid.length && grid[a] && !mark[a]) flood(a, seen); }
  }
  for (const i of seen) mark[i] = 0;
}
function flood(start, seen) {
  let sp = 0, head = seen.length, anchored = false; stack[sp++] = start; mark[start] = 1; seen.push(start);
  while (sp) {
    const i = stack[--sp]; if (i < WD) { anchored = true; break; }
    const x = i % W, z = (i / W | 0) % D; if (sp + 8 > stack.length) { const s = new Int32Array(stack.length * 2); s.set(stack); stack = s; }
    for (let k = 0; k < 6; k++) {
      if (k === 0 && x === 0 || k === 1 && x === W - 1 || k === 2 && z === 0 || k === 3 && z === D - 1) continue;
      const a = i + NB[k]; if (a >= grid.length || !grid[a]) continue;
      if (mark[a] === 2) { anchored = true; sp = 0; break; }
      if (!mark[a]) { mark[a] = 1; seen.push(a); stack[sp++] = a; }
    }
  }
  if (anchored) { for (let k = head; k < seen.length; k++) mark[seen[k]] = 2; return; }
  const n = seen.length - head; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0, z0 = 1e9, z1 = 0;
  for (let k = head; k < seen.length; k++) { const i = seen[k], x = i % W, y = i / WD | 0, z = (i / W | 0) % D; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1, vox = n >= 24 ? new Uint8Array(nx * ny * nz) : null, pts = []; let value = 0;
  for (let k = head; k < seen.length; k++) {
    const i = seen[k], x = i % W, y = i / WD | 0, z = (i / W | 0) % D, m = grid[i]; value += VALUE[m]; grid[i] = 0; touch(x, y, z); mark[i] = 0;
    if (y >= GY && STRUCT[m] && m < RUB) stat.gone++;
    const b = colB[x + z * W]; if (b) { const B = buildings[b - 1]; if (y >= B.y0 && y <= B.y1) { B.dirtyLevels.add(y - B.y0); touched.add(B); } }
    if (vox) vox[x - x0 + (z - z0) * nx + (y - y0) * nx * nz] = (m & 63) + RUB; else pts.push((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S, m);
  }
  seen.length = head; hooks.earn(value * (n > 400 ? 0.28 : 0.6), n);
  if (vox) hooks.piece(vox, nx, ny, nz, x0, y0, z0, n); else hooks.loose(pts);
}
// Put one resting voxel back into the city.
export function bake(x, y, z, m) { if (x < 0 || z < 0 || y < 1 || x >= W || z >= D || y >= H) return; const i = idx(x, y, z); if (!grid[i]) { grid[i] = (m & 63) + RUB; touch(x, y, z); } }
export const pending = () => dirty.size + seeds.length + failing.length;
