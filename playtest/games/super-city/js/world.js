// The voxel city. Background workers build it; this file keeps what is near the player, and does ray casts, carving, loose-part search and collapse.
import * as T from '../vendor/three.min.js';
import { STRUCT, HARD, VALUE, EXPL, RUB, MAT } from './mats.js';
import { meshVox as mesher } from './mesh.js';
import { W, H, D, S, GY, SIZE, GROUND, SEA } from './size.js';
export { W, H, D, S, GY, SIZE, GROUND, SEA };

const C = 32, CX = W / C, CY = H / C, CZ = D / C, CXZ = CX * CZ, WD = W * D, SEC = 128, SN = Math.ceil(W / SEC), P = C + 2;
const pages = new Array(CXZ * CY).fill(null), ready = new Uint8Array(CXZ), EARTH = new Uint8Array(C * C * C), marks = new Map(), colB = new Uint16Array(WD);
for (let i = 0; i < GY * C * C; i++) EARTH[i] = i < C * C * (GY - 1) ? 1 : 6; // stands in for streets that have not loaded yet
export const buildings = [], stat = { total: 1, gone: 0 }, info = new Map();
const chunks = new Map(), dirty = new Set(), group = new T.Group(); let material; export const cityGroup = group;

export const get = (x, y, z) => { if (x < 0 || z < 0 || x >= W || z >= D || y >= H) return 0; if (y < 0) return 1; const p = pages[(x >> 5) + (z >> 5) * CX + (y >> 5) * CXZ]; return p === null ? 0 : p[x & 31 | (z & 31) << 5 | (y & 31) << 10]; };
export const solidAt = (x, y, z) => get(Math.floor(x / S), Math.floor(y / S), Math.floor(z / S)) !== 0;
export const loadedAt = (x, z) => { const a = x / S >> 5, b = z / S >> 5; return x >= 0 && z >= 0 && a < CX && b < CZ && ready[a + b * CX] === 1; };
const set = (x, y, z, m) => { const c = (x >> 5) + (z >> 5) * CX + (y >> 5) * CXZ; (pages[c] ||= new Uint8Array(C * C * C))[x & 31 | (z & 31) << 5 | (y & 31) << 10] = m; };

/* ---------- meshes ---------- */
function toGeo(g) { const q = new T.BufferGeometry(); q.setAttribute('position', new T.BufferAttribute(g.p, 3)); q.setAttribute('normal', new T.BufferAttribute(g.n, 4, true)); q.setAttribute('aData', new T.BufferAttribute(g.a, 4)); q.setIndex(new T.BufferAttribute(g.i, 1)); return q; }
export function meshVox(...a) { const g = mesher(...a); return g && toGeo(g); }
function show(geo, x, y, z, r) { const m = new T.Mesh(geo, material); geo.boundingSphere = new T.Sphere(new T.Vector3(x, y, z), r); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = m.matrixWorldAutoUpdate = false; m.matrixWorld.copy(group.matrixWorld); group.add(m); return m; }
const drop = m => { if (m) { group.remove(m); m.geometry.dispose(); } };
function setChunk(ci, geo) { const c = chunks.get(ci); if (!c) { geo?.dispose(); return; } drop(c.mesh); c.mesh = null; if (geo) { const x = ci % CX, z = (ci / CX | 0) % CZ, y = ci / CXZ | 0; c.mesh = show(geo, x * C + 16, y * C + 16, z * C + 16, 28); } }
const pad = new Uint8Array(P * P * P);
function meshChunk(ci) {
  const cx = ci % CX, cz = (ci / CX | 0) % CZ, cy = ci / CXZ | 0, c = chunks.get(ci); if (!c) return; c.full = c.edited = true; pad.fill(0); if (cy === 0) pad.fill(1, 0, P * P);
  for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) for (let e = -1; e < 2; e++) { const x = cx + e, z = cz + a, y = cy + b; if (x < 0 || z < 0 || y < 0 || x >= CX || z >= CZ || y >= CY) continue; const pg = pages[x + z * CX + y * CXZ]; if (!pg) continue;
    const r = k => k < 0 ? [31, 32, -31] : k > 0 ? [0, 1, 33] : [0, 32, 1], [y0, y1, oy] = r(b), [z0, z1, oz] = r(a), [x0, x1, ox] = r(e);
    for (let j = y0; j < y1; j++) for (let k = z0; k < z1; k++) { const s = k << 5 | j << 10, o = (k + oz) * P + (j + oy) * P * P + ox; if (e) pad[o + x0] = pg[s + x0]; else pad.set(pg.subarray(s, s + 32), o); } }
  setChunk(ci, meshVox(pad, C, C, C, cx * C, cy * C, cz * C));
}
const touch = (x, y, z) => {
  const cx = x >> 5, cy = y >> 5, cz = z >> 5, lx = x & 31, ly = y & 31, lz = z & 31, ci = cx + cz * CX + cy * CXZ, s = secs[(cx >> 2) + (cz >> 2) * SN]; s.edits++; if (!s.changed.has(ci)) { s.changed.add(ci); reveal(cx - 1, cy - 1, cz - 1, cx + 1, cy + 1, cz + 1); const b = colB[x + z * W]; if (b) { const q = buildings[b - 1]; if (!q.open) { q.open = true; reveal(q.x0 >> 5, q.y0 >> 5, q.z0 >> 5, q.x1 >> 5, q.y1 >> 5, q.z1 >> 5); } } }
  const x0 = lx === 0 ? -1 : 0, x1 = lx === 31 ? 1 : 0, y0 = ly === 0 ? -1 : 0, y1 = ly === 31 ? 1 : 0, z0 = lz === 0 ? -1 : 0, z1 = lz === 31 ? 1 : 0;
  for (let a = y0; a <= y1; a++) for (let b = z0; b <= z1; b++) for (let c = x0; c <= x1; c++) { const q = cx + c + (cz + b) * CX + (cy + a) * CXZ; if (cx + c >= 0 && cx + c < CX && chunks.has(q)) dirty.add(q); }
};
// Once a wall is broken the rooms behind it need drawing. A worker does that, so the blow itself stays quick.
const wanted = []; function reveal(x0, y0, z0, x1, y1, z1) { for (let y = Math.max(0, y0); y <= Math.min(CY - 1, y1); y++) for (let z = Math.max(0, z0); z <= z1; z++) for (let x = Math.max(0, x0); x <= Math.min(CX - 1, x1); x++) { const ci = x + z * CX + y * CXZ, c = chunks.get(ci); if (c && !c.full) { c.full = true; wanted.push(ci); } } }
export function remesh(budget, px, pz) {
  if (wanted.length) { const l = wanted.splice(0), n = Math.ceil(l.length / workers.length); workers.forEach((w, i) => { const q = l.slice(i * n, i * n + n); if (q.length) w.postMessage({ type: 'whole', gen, list: q }); }); }
  if (!dirty.size) return 0; const t0 = performance.now(), list = [...dirty], dist = i => (i % CX * 16 + 8 - px) ** 2 + ((i / CX | 0) % CZ * 16 + 8 - pz) ** 2; if (list.length > 3) list.sort((a, b) => dist(a) - dist(b));
  for (const i of list) { dirty.delete(i); meshChunk(i); if (performance.now() - t0 > budget) break; } return dirty.size;
}

/* ---------- streaming ---------- */
const secs = [], workers = []; let gen = 0, near = 170, mid = 430, tick = 0, arriving = []; export const view = { near: 170 };
for (let z = 0; z < SN; z++) for (let x = 0; x < SN; x++) secs.push({ x, z, want: 0, near: false, shown: 0, lod: { 2: null, 4: null }, ask: {}, edits: 0, sent: 0, stamp: 0, changed: new Set(), todo: 0 });
export function initWorld(scene, mat) { material = mat; scene.add(group); group.scale.setScalar(S); group.updateMatrixWorld(true); group.matrixWorldAutoUpdate = false; const n = Math.max(1, Math.min(3, (navigator.hardwareConcurrency || 4) - 2)); for (let i = 0; i < n; i++) { const w = new Worker(new URL('./builder.js', import.meta.url), { type: 'module' }); w.load = 0; w.onmessage = e => receive(e.data, w); w.onerror = e => { console.error('builder', e.message); hooks.broken(); }; workers.push(w); } }
export function setRange(a, b) { near = view.near = a; mid = b; }
export function clearWorld() { gen++; pages.fill(null); for (let i = 0; i < CXZ; i++) pages[i] = EARTH; ready.fill(0); colB.fill(0); marks.clear(); info.clear(); for (const c of chunks.values()) drop(c.mesh); chunks.clear(); for (const s of secs) { drop(s.lod[2]); drop(s.lod[4]); Object.assign(s, { want: 0, near: false, shown: 0, lod: { 2: null, 4: null }, ask: {}, edits: 0, sent: 0, stamp: 0, changed: new Set(), todo: 0 }); } buildings.length = 0; dirty.clear(); wanted.length = failing.length = seeds.length = arriving.length = 0; touched.clear(); stat.gone = 0; lightRaw.fill(0); light.fill(0); lightBox = null; lightMap.needsUpdate = true; }
export function openCity(id, total) { stat.total = total; for (const w of workers) { w.load = 0; w.postMessage({ type: 'city', id, gen }); } }
const gap = (s, x, z) => Math.hypot(Math.max(s.x * 64 - x, 0, x - s.x * 64 - 64), Math.max(s.z * 64 - z, 0, z - s.z * 64 - 64));
export function stream(px, pz, rush = false) {
  for (let n = rush ? 1e9 : 20; n > 0 && arriving.length; n--) { const a = arriving.shift(); if (a.geo) setChunk(a.ci, toGeo(a.geo)); if (--a.s.todo === 0) settle(a.s); }
  if (!rush && tick++ % 6) return; const jobs = [];
  for (const s of secs) {
    const d = gap(s, px, pz), want = d < near + (s.near ? 26 : 0) ? 1 : d < mid + (s.shown === 2 ? 40 : 0) ? 2 : 4; s.want = want;
    if (want === 1) { if (!s.near && !s.ask[1]) jobs.push([d, s, 1]); } else { if (s.near && s.edits !== s.sent) { { s.sent = s.edits; s.stamp++; drop(s.lod[2]); drop(s.lod[4]); s.lod[2] = s.lod[4] = null; s.ask[2] = s.ask[4] = 0; const list = [...s.changed].map(ci => [ci, pages[ci]]); for (const w of workers) w.postMessage({ type: 'over', gen, pages: list }); } } if (!s.lod[want] && !s.ask[want]) jobs.push([d + (want === 4 ? 200 : 60), s, want]); else settle(s); }
  }
  jobs.sort((a, b) => a[0] - b[0]); for (const [, s, k] of jobs) { const w = workers.reduce((a, b) => b.load < a.load ? b : a); if (w.load > 2) break; w.load++; s.ask[k] = 1; w.postMessage(k === 1 ? { type: 'near', gen, sx: s.x, sz: s.z } : { type: 'lod', gen, sx: s.x, sz: s.z, k, stamp: s.stamp }); }
  if (lightBox) paintLight();
}
// Show the best version we have of a square, and put away what is no longer needed.
function settle(s) {
  let now = s.near && !s.todo && (s.want === 1 || !s.lod[s.want]) ? 1 : s.lod[s.want] ? s.want : s.lod[2] ? 2 : s.lod[4] ? 4 : s.near ? 1 : 0; if (s.want === 1 && !(s.near && !s.todo)) now = s.lod[2] ? 2 : s.lod[4] ? 4 : 0;
  for (const k of [2, 4]) if (s.lod[k]) s.lod[k].visible = now === k; s.shown = now; if (s.near && s.want !== 1 && now !== 1 && !s.todo && s.edits === s.sent) leave(s);
}
function leave(s) { s.near = false; s.ask[1] = 0; for (let z = s.z * 4; z < Math.min(CZ, s.z * 4 + 4); z++) for (let x = s.x * 4; x < Math.min(CX, s.x * 4 + 4); x++) { const q = x + z * CX; ready[q] = 0; for (let y = 0; y < CY; y++) { const ci = q + y * CXZ, c = chunks.get(ci); if (c) { drop(c.mesh); chunks.delete(ci); } dirty.delete(ci); marks.delete(ci); pages[ci] = y ? null : EARTH; } } hooks.left(s.x * 64, s.z * 64, s.x * 64 + 64, s.z * 64 + 64); }
function receive(m, w) {
  if (m.type !== 'block' && m.type !== 'whole' && m.gen === gen) w.load = Math.max(0, w.load - 1); if (m.gen !== gen) return; const s = m.sx === undefined ? null : secs[m.sx + m.sz * SN];
  if (m.type === 'block') { if (info.has(m.k)) return; info.set(m.k, m); for (const b of m.buildings) { const n = b.cnt.length; buildings.push(b); b.id = buildings.length; b.orig = b.cnt.slice(); b.mass0 = b.cnt.reduce((a, c) => a + c, 0); b.dirtyLevels = new Set(); b.failing = 0; b.n = n; for (let z = b.z0; z <= b.z1; z++) colB.fill(b.id, b.x0 + z * W, b.x1 + 1 + z * W); } addLight(m); hooks.block(m); }
  else if (m.type === 'near') { s.near = true; s.ask[1] = 0; s.todo = 1; for (const c of m.cols) { const q = c.cx + c.cz * CX; ready[q] = 1; for (let y = 0; y < CY; y++) { const ci = q + y * CXZ; pages[ci] = c.pages[y]; chunks.set(ci, { mesh: null, full: false, edited: false }); if (c.geo[y]) { s.todo++; arriving.push({ s, ci, geo: c.geo[y] }); } } } arriving.push({ s, geo: null }); }
  else if (m.type === 'lod') { if (m.stamp !== s.stamp) return; s.ask[m.k] = 0; if (!m.geo) return; drop(s.lod[m.k]); const o = s.lod[m.k] = show(toGeo(m.geo), s.x * SEC + 64, m.geo.top / 2, s.z * SEC + 64, Math.hypot(92, m.geo.top / 2 + 4)); o.visible = false; settle(s); }
  else for (const { ci, geo } of m.out) { const c = chunks.get(ci); if (c && !c.edited && geo) setChunk(ci, toGeo(geo)); }
}
// How much of the full-detail city around a point has arrived, 0 to 1.
export function around(x, z, r = 110) { let n = 0, k = 0; for (const s of secs) if (gap(s, x, z) < r) { n++; if (s.near && !s.todo) k++; } return n ? k / n : 1; }
export const skyline = () => secs.filter(s => s.shown).length / secs.length;

/* ---------- lamps and neon light the streets; a small map of the whole city says how much ---------- */
const LN = W / 4, lightRaw = new Float32Array(LN * LN * 3), light = new Uint8Array(LN * LN * 4); let lightBox = null;
export const lightMap = new T.DataTexture(light, LN, LN); lightMap.magFilter = lightMap.minFilter = T.LinearFilter; lightMap.generateMipmaps = false;
const KER = []; for (let z = -4; z <= 4; z++) for (let x = -4; x <= 4; x++) { const d = Math.hypot(x, z); if (d < 4.6) KER.push([x, z, Math.exp(-d * d / 5.5)]); }
function addLight(m) { if (!m.light) return; for (let z = 0; z < m.cd; z++) for (let x = 0; x < m.cw; x++) { const a = (x + z * m.cw) * 3, b = (m.cx0 + x + (m.cz0 + z) * LN) * 3; for (let k = 0; k < 3; k++) lightRaw[b + k] += m.light[a + k]; } glowQ.push([m.cx0 - 4, m.cz0 - 4, m.cx0 + m.cw + 4, m.cz0 + m.cd + 4]); lightBox ||= true; }
const glowQ = []; function paintLight() { let n = 3, any = false; while (glowQ.length && n--) { const [x0, z0, x1, z1] = glowQ.shift(); any = true; for (let z = Math.max(0, z0); z < Math.min(LN, z1); z++) for (let x = Math.max(0, x0); x < Math.min(LN, x1); x++) { let r = 0, g = 0, b = 0; for (const [i, j, k] of KER) { const u = x + i, v = z + j; if (u < 0 || v < 0 || u >= LN || v >= LN) continue; const q = (u + v * LN) * 3; r += lightRaw[q] * k; g += lightRaw[q + 1] * k; b += lightRaw[q + 2] * k; } const o = (x + z * LN) * 4, f = v => 255 * (1 - Math.exp(-v * 0.05)); light[o] = f(r); light[o + 1] = f(g); light[o + 2] = f(b); light[o + 3] = 255; } } if (any) lightMap.needsUpdate = true; if (!glowQ.length) lightBox = null; }
function douse(x, y, z, m) { const q = (x >> 2) + (z >> 2) * LN, c = MAT[m & 63].rgb, f = Math.exp(-Math.max(0, y - GY) / 18); for (let k = 0; k < 3; k++) lightRaw[q * 3 + k] = Math.max(0, lightRaw[q * 3 + k] - c[k] * f); const X = x >> 2, Z = z >> 2; if (!glowQ.some(g => X >= g[0] + 4 && X < g[2] - 4 && Z >= g[1] + 4 && Z < g[3] - 4)) glowQ.push([X - 6, Z - 6, X + 7, Z + 7]); lightBox ||= true; }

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
function scanLevel(b, y) {
  let n = 0, sx = 0, sz = 0, x0 = 1e9, x1 = -1, z0 = 1e9, z1 = -1;
  for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) { const m = get(x, y, z); if (STRUCT[m] && m < RUB) { n++; sx += x; sz += z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } }
  const k = y - b.y0; b.cnt[k] = n; b.bx.set([x0, x1, z0, z1, sx, sz], k * 6);
}
const here = b => { for (let z = b.z0 >> 5; z <= b.z1 >> 5; z++) for (let x = b.x0 >> 5; x <= b.x1 >> 5; x++) if (!ready[x + z * CX]) return false; return true; };
const failing = [];
function checkBuilding(b) {
  if (!here(b)) return;
  for (const k of b.dirtyLevels) scanLevel(b, b.y0 + k); b.dirtyLevels.clear();
  if (b.failing) return;
  let mass = 0, mx = 0, mz = 0, worst = -1, wk = 0;
  for (let k = b.cnt.length - 1; k >= 0; k--) {
    const c = b.cnt[k], o = b.orig[k], bx = b.bx.subarray(k * 6, k * 6 + 6);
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
  const { b, y } = f; b.failing = 0; if (!here(b)) return; const pts = [];
  for (let yy = y; yy <= Math.min(y + 1, b.y1); yy++) for (let z = b.z0; z <= b.z1; z++) for (let x = b.x0; x <= b.x1; x++) { const m = get(x, yy, z); if (m) { removeAt(x, yy, z, m); hooks.earn(VALUE[m]); if (Math.random() < 0.06) pts.push(x * S, yy * S, z * S, m); } }
  for (let k = y - b.y0; k <= y + 1 - b.y0 && k < b.cnt.length; k++) { b.cnt[k] = 0; b.dirtyLevels.add(k); }
  touched.add(b); hooks.crush(pts);
}

/* ---------- carving ---------- */
export const hooks = { piece() { }, earn() { }, creak() { }, crush() { }, explode() { }, loose() { }, block() { }, left() { }, broken() { } };
const seeds = [], touched = new Set();
function removeAt(x, y, z, m) {
  set(x, y, z, 0); touch(x, y, z); if (MAT[m & 63].o) douse(x, y, z, m);
  if (y >= GY && STRUCT[m] && m < RUB) stat.gone++;
  const b = colB[x + z * W]; if (b) { const B = buildings[b - 1]; if (y >= B.y0 && y <= B.y1) { B.dirtyLevels.add(y - B.y0); touched.add(B); } }
  seeds.push(x + z * W + y * WD);
}
const rndAt = (x, y, z) => { let h = x * 374761393 + y * 668265263 + z * 2147483647 | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
// Blow a ragged hole. Returns what was removed: {n, value, pts:[x,y,z,mat...]}. keep is the share of voxels reported for debris.
export function carve(px, py, pz, r, power = 1, keep = 60, inner = 0, filter = null) {
  const R = r / S, cx = px / S, cy = py / S, cz = pz / S, out = { n: 0, value: 0, pts: [], mats: {} }, r2 = R * R, in2 = (inner / S) ** 2;
  const y0 = Math.max(1, Math.floor(cy - R)), y1 = Math.min(H - 1, Math.ceil(cy + R));
  for (let y = y0; y <= y1; y++) { const dy = (y + 0.5 - cy) ** 2; if (dy > r2) continue; const rz = Math.sqrt(r2 - dy), z0 = Math.max(0, Math.floor(cz - rz)), z1 = Math.min(D - 1, Math.ceil(cz + rz));
    for (let z = z0; z <= z1; z++) { const dz = dy + (z + 0.5 - cz) ** 2; if (dz > r2) continue; const rx = Math.sqrt(r2 - dz), x0 = Math.max(0, Math.floor(cx - rx)), x1 = Math.min(W - 1, Math.ceil(cx + rx));
      for (let x = x0; x <= x1; x++) {
        const pg = pages[(x >> 5) + (z >> 5) * CX + (y >> 5) * CXZ]; if (pg === null || !ready[(x >> 5) + (z >> 5) * CX]) { x |= 31; continue; }
        const m = pg[x & 31 | (z & 31) << 5 | (y & 31) << 10]; if (!m) continue; const d2 = dz + (x + 0.5 - cx) ** 2; if (d2 > r2 || d2 < in2) continue;
        if (filter && !filter(x, y, z, m)) continue;
        const f = 1 - Math.sqrt(d2) / R; if (f * 1.6 * power + 0.25 * power < HARD[m] * (0.55 + 0.9 * rndAt(x, y, z))) continue;
        removeAt(x, y, z, m); out.n++; out.value += VALUE[m]; if (EXPL[m]) hooks.explode((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S);
        if (out.pts.length < keep * 4) out.pts.push((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S, m); else if (Math.random() < keep / out.n) { const k = (Math.random() * keep | 0) * 4; out.pts[k] = (x + 0.5) * S; out.pts[k + 1] = (y + 0.5) * S; out.pts[k + 2] = (z + 0.5) * S; out.pts[k + 3] = m; }
      } } }
  return out;
}

/* ---------- loose parts: whatever no longer reaches bedrock falls ---------- */
const NX = [-1, 1, 0, 0, 0, 0], NZ = [0, 0, -1, 1, 0, 0], NY = [0, 0, 0, 0, 1, -1], NB = [-1, 1, -W, W, WD, -WD]; let stack = new Int32Array(1 << 20); // down goes last, so the search heads for the ground first
const at = i => { const y = i / WD | 0, r = i - y * WD, z = r / W | 0, x = r - z * W, p = pages[(x >> 5) + (z >> 5) * CX + (y >> 5) * CXZ]; return p === null ? 0 : p[x & 31 | (z & 31) << 5 | (y & 31) << 10]; };
const markOf = (x, y, z) => { const p = marks.get((x >> 5) + (z >> 5) * CX + (y >> 5) * CXZ); return p ? p[x & 31 | (z & 31) << 5 | (y & 31) << 10] : 0; };
const setMark = (x, y, z, v) => { const c = (x >> 5) + (z >> 5) * CX + (y >> 5) * CXZ; let p = marks.get(c); if (!p) { if (!v) return; marks.set(c, p = new Uint8Array(C * C * C)); } p[x & 31 | (z & 31) << 5 | (y & 31) << 10] = v; };
const un = (i, o) => { o[1] = i / WD | 0; const r = i - o[1] * WD; o[2] = r / W | 0; o[0] = r - o[2] * W; return o; }, q3 = [0, 0, 0];
export function settleWorld(dt) {
  for (let i = failing.length - 1; i >= 0; i--) { const f = failing[i]; f.t -= dt; if (f.t <= 0) { failing.splice(i, 1); failLevel(f); } }
  if (touched.size) { for (const b of touched) checkBuilding(b); touched.clear(); }
  if (!seeds.length) return; const seen = [], list = seeds.splice(0), t0 = performance.now();
  for (let s = 0; s < list.length; s++) {
    if ((s & 255) === 255 && performance.now() - t0 > 12) { for (let k = s; k < list.length; k++) seeds.push(list[k]); break; }
    const [x, y, z] = un(list[s], [0, 0, 0]); for (let k = 0; k < 6; k++) { const a = x + NX[k], b = y + NY[k], c = z + NZ[k]; if (a < 0 || c < 0 || a >= W || c >= D || b < 1 || b >= H) continue; if (get(a, b, c) && !markOf(a, b, c)) flood(a, b, c, seen); }
  }
  for (const i of seen) { un(i, q3); setMark(q3[0], q3[1], q3[2], 0); }
}
function flood(X, Y, Z, seen) {
  let sp = 0, anchored = false; const head = seen.length, s0 = X + Z * W + Y * WD; stack[sp++] = s0; setMark(X, Y, Z, 1); seen.push(s0);
  while (sp) {
    un(stack[--sp], q3); const x = q3[0], y = q3[1], z = q3[2], i = x + z * W + y * WD; if (y === 0 || !ready[(x >> 5) + (z >> 5) * CX]) { anchored = true; break; } if (sp + 8 > stack.length) { const s = new Int32Array(stack.length * 2); s.set(stack); stack = s; }
    for (let k = 0; k < 6; k++) { const a = x + NX[k], b = y + NY[k], c = z + NZ[k]; if (a < 0 || c < 0 || a >= W || c >= D || b >= H || !get(a, b, c)) continue; const q = markOf(a, b, c); if (q === 2) { anchored = true; sp = 0; break; } if (!q) { setMark(a, b, c, 1); seen.push(i + NB[k]); stack[sp++] = i + NB[k]; } }
  }
  if (anchored) { for (let k = head; k < seen.length; k++) { un(seen[k], q3); setMark(q3[0], q3[1], q3[2], 2); } return; }
  const n = seen.length - head; let x0 = 1e9, x1 = 0, y0 = 1e9, y1 = 0, z0 = 1e9, z1 = 0;
  for (let k = head; k < seen.length; k++) { const [x, y, z] = un(seen[k], q3); if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
  const nx = x1 - x0 + 1, ny = y1 - y0 + 1, nz = z1 - z0 + 1, vox = n >= 24 ? new Uint8Array(nx * ny * nz) : null, pts = []; let value = 0;
  for (let k = head; k < seen.length; k++) {
    const i = seen[k], [x, y, z] = un(i, q3), m = at(i); value += VALUE[m]; set(x, y, z, 0); touch(x, y, z); setMark(x, y, z, 0); if (MAT[m & 63].o) douse(x, y, z, m);
    if (y >= GY && STRUCT[m] && m < RUB) stat.gone++;
    const b = colB[x + z * W]; if (b) { const B = buildings[b - 1]; if (y >= B.y0 && y <= B.y1) { B.dirtyLevels.add(y - B.y0); touched.add(B); } }
    if (vox) vox[x - x0 + (z - z0) * nx + (y - y0) * nx * nz] = (m & 63) + RUB; else pts.push((x + 0.5) * S, (y + 0.5) * S, (z + 0.5) * S, m);
  }
  seen.length = head; hooks.earn(value * (n > 400 ? 0.28 : 0.6), n);
  if (vox) hooks.piece(vox, nx, ny, nz, x0, y0, z0, n); else hooks.loose(pts);
}
// Put one resting voxel back into the city.
export function bake(x, y, z, m) { if (x < 0 || z < 0 || y < 1 || x >= W || z >= D || y >= H || !ready[(x >> 5) + (z >> 5) * CX] || get(x, y, z)) return; set(x, y, z, (m & 63) + RUB); touch(x, y, z); }
export const pending = () => dirty.size + seeds.length + failing.length;
