// Background worker: builds blocks, works out what can be seen from outside, and turns voxels into meshes near and far.
import { W, H, D, GY } from './size.js';
import { CITIES, buildBlock } from './cities.js';
import { meshVox } from './mesh.js';
import { MAT, STRUCT, RUB } from './mats.js';

const C = 32, CX = W / C, CZ = D / C, CY = H / C, SEC = 128, P = C + 2;
let city = null, gen = 0, told = new Set(), use = 0; const blocks = new Map(), over = new Map(), overCol = new Set();

/* ---------- blocks ---------- */
let stack = new Int32Array(1 << 18);
// Air that the outside cannot reach becomes 255, so nobody pays for drawing rooms behind closed walls.
function hollow(t) {
  const { a, w, d } = t, wd = w * d, n = a.length, h = n / wd; let sp = 0;
  const go = i => { if (a[i] === 0) { a[i] = 254; if (sp >= stack.length) { const s = new Int32Array(stack.length * 2); s.set(stack); stack = s; } stack[sp++] = i; } };
  for (let i = n - wd; i < n; i++) go(i);
  for (let y = 0; y < h; y++) { for (let x = 0; x < w; x++) { go(x + y * wd); go(x + (d - 1) * w + y * wd); } for (let z = 0; z < d; z++) { go(z * w + y * wd); go(w - 1 + z * w + y * wd); } }
  while (sp) { const i = stack[--sp], x = i % w, z = (i / w | 0) % d; if (x) go(i - 1); if (x < w - 1) go(i + 1); if (z) go(i - w); if (z < d - 1) go(i + w); if (i >= wd) go(i - wd); if (i + wd < n) go(i + wd); }
  for (let i = 0; i < n; i++) if (a[i] === 0) a[i] = 255; else if (a[i] === 254) a[i] = 0;
}
function patch(t) { // lay saved damage over a freshly built block
  const cx0 = t.x0 >> 5, cx1 = t.x0 + t.w - 1 >> 5, cz0 = t.z0 >> 5, cz1 = t.z0 + t.d - 1 >> 5, wd = t.w * t.d; let any = false;
  for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) if (overCol.has(cx + cz * CX)) any = true; if (!any) return;
  const b = new Uint8Array(wd * (H + 1)); b.set(t.a.subarray(0, Math.min(t.a.length, b.length))); t.a = b;
  for (let cz = cz0; cz <= cz1; cz++) for (let cx = cx0; cx <= cx1; cx++) for (let cy = 0; cy < CY; cy++) { const pg = over.get(cx + cz * CX + cy * CX * CZ); if (pg === undefined) continue; for (let y = 0; y < C; y++) for (let z = 0; z < C; z++) { const wz = cz * C + z - t.z0; if (wz < 0 || wz >= t.d) continue; for (let x = 0; x < C; x++) { const wx = cx * C + x - t.x0; if (wx >= 0 && wx < t.w) b[wx + wz * t.w + (cy * C + y) * wd] = pg ? pg[x | z << 5 | y << 10] : 0; } } }
}
function scan(t, b) { // how much stands on each level, and where its weight sits
  const n = b.y1 - b.y0 + 1, cnt = new Int32Array(n), bx = new Int32Array(n * 6), wd = t.w * t.d;
  for (let k = 0; k < n; k++) { const y = b.y0 + k; let c = 0, sx = 0, sz = 0, x0 = 1e9, x1 = -1, z0 = 1e9, z1 = -1; if ((y + 1) * wd <= t.a.length) for (let z = b.z0; z <= b.z1; z++) { let i = b.x0 - t.x0 + (z - t.z0) * t.w + y * wd; for (let x = b.x0; x <= b.x1; x++, i++) { const m = t.a[i]; if (m < RUB && STRUCT[m]) { c++; sx += x; sz += z; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; } } } cnt[k] = c; bx.set([x0, x1, z0, z1, sx, sz], k * 6); }
  return { ...b, cnt, bx };
}
function block(i, j) {
  const k = i + j * 64; let t = blocks.get(k); if (t) { t.use = ++use; return t; } t = buildBlock(city, i, j); t.use = ++use;
  if (!told.has(k)) { told.add(k); tell(t, k); } patch(t); hollow(t); blocks.set(k, t);
  if (blocks.size > 90) { const old = [...blocks.entries()].sort((a, b) => a[1].use - b[1].use); for (let q = 0; q < 25; q++) blocks.delete(old[q][0]); } return t;
}
// What the game needs to know about a block once: buildings, things on the pavement, lights and the view from above.
function tell(t, k) {
  const { a, w, d } = t, wd = w * d, n = a.length / wd | 0, cx0 = t.x0 >> 2, cz0 = t.z0 >> 2, cw = (t.x0 + w - 1 >> 2) - cx0 + 1, cd = (t.z0 + d - 1 >> 2) - cz0 + 1, light = new Float32Array(cw * cd * 3), map = new Uint8Array(cw * cd * 4), hi = new Int16Array(wd).fill(-1); let lit = 0;
  for (let y = n - 1; y >= 0; y--) { const f = Math.exp(-Math.max(0, y - GY) / 18); for (let i = 0; i < wd; i++) { const m = a[i + y * wd]; if (!m) continue; if (hi[i] < 0) hi[i] = y; const q = MAT[m & 63]; if (q.o && y > GY) { const c = ((t.x0 + i % w >> 2) - cx0 + ((t.z0 + (i / w | 0) >> 2) - cz0) * cw) * 3; for (let e = 0; e < 3; e++) light[c + e] += q.rgb[e] * f; lit++; } } }
  for (let z = 0; z < cd; z++) for (let x = 0; x < cw; x++) { const wx = Math.min(w - 1, Math.max(0, (cx0 + x) * 4 + 1 - t.x0)), wz = Math.min(d - 1, Math.max(0, (cz0 + z) * 4 + 1 - t.z0)), i = wx + wz * w, y = hi[i], m = MAT[a[i + Math.max(0, y) * wd] & 63], o = (x + z * cw) * 4; map[o] = m.rgb8[0]; map[o + 1] = m.rgb8[1]; map[o + 2] = m.rgb8[2]; map[o + 3] = Math.max(0, y); }
  const buildings = t.buildings.map(b => scan(t, b)); postMessage({ type: 'block', gen, k, i: t.i, j: t.j, buildings, props: t.props, parked: t.parked, cx0, cz0, cw, cd, light: lit ? light : null, map });
}

/* ---------- reading any box of voxels ---------- */
function region(out, x0, y0, z0, nx, ny, nz) {
  out.fill(0, 0, nx * ny * nz); const { ix, iz } = city; let top = 0;
  for (let z = 0; z < nz; z++) { const wz = z0 + z; if (wz < 0 || wz >= D) continue; const j = iz[wz];
    for (let x = Math.max(0, -x0); x < nx;) { const wx = x0 + x; if (wx >= W) break; const t = block(ix[wx], j), run = Math.min(nx - x, t.x0 + t.w - wx), wd = t.w * t.d, n = t.a.length / wd | 0; top = Math.max(top, t.top); let s = wx - t.x0 + (wz - t.z0) * t.w; const y1 = Math.min(ny, n - y0);
      for (let y = Math.max(0, -y0); y < y1; y++) { const q = s + (y0 + y) * wd; out.set(t.a.subarray(q, q + run), x + z * nx + y * nx * nz); } x += run; } }
  for (let y = 0; y < -y0; y++) out.fill(1, y * nx * nz, (y + 1) * nx * nz); return top;
}
const col = new Uint8Array(P * P * (H + 2)), view = (g, list) => { if (g) list.push(g.p.buffer, g.n.buffer, g.a.buffer, g.i.buffer); return g; };
function column(cx, cz, list) {
  region(col, cx * C - 1, -1, cz * C - 1, P, H + 2, P); const out = { cx, cz, pages: [], geo: [] };
  for (let cy = 0; cy < CY; cy++) { let any = false; const pg = new Uint8Array(C * C * C); for (let y = 0; y < C; y++) for (let z = 0; z < C; z++) { const s = 1 + (z + 1) * P + (cy * C + y + 1) * P * P, o = z << 5 | y << 10; for (let x = 0; x < C; x++) { const v = col[s + x]; if (v && v !== 255) { pg[o + x] = v; any = true; } } } if (any) list.push(pg.buffer); out.pages.push(any ? pg : null); out.geo.push(any ? view(meshVox(col.subarray(cy * C * P * P, (cy * C + P) * P * P), C, C, C, cx * C, cy * C, cz * C), list) : null); }
  return out;
}
const pad = new Uint8Array(P * P * P);
function whole(ci, list) { const cx = ci % CX, cz = (ci / CX | 0) % CZ, cy = ci / (CX * CZ) | 0; region(pad, cx * C - 1, cy * C - 1, cz * C - 1, P, P, P); for (let i = 0; i < pad.length; i++) if (pad[i] === 255) pad[i] = 0; return { ci, geo: view(meshVox(pad, C, C, C, cx * C, cy * C, cz * C), list) }; }

/* ---------- far away: 2 or 4 voxels become one ---------- */
let big = new Uint8Array(1), small = new Uint8Array(1); const votes = new Uint16Array(64);
function lod(sx, sz, k, list) {
  const n = SEC / k, N = n + 2, oy = k === 4 ? -2 : 0, bw = N * k; let th = 0; for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) { const x = Math.min(W - 1, sx * SEC + i * 127), z = Math.min(D - 1, sz * SEC + j * 127); for (let b = city.iz[Math.max(0, z - j * 60)]; b <= city.iz[z]; b++) for (let a = city.ix[Math.max(0, x - i * 60)]; a <= city.ix[x]; a++) th = Math.max(th, block(a, b).top); } th = Math.min(H, th + 3);
  const ny = Math.ceil((th - oy) / k) + 1, by = ny * k, need = bw * bw * by; if (big.length < need) big = new Uint8Array(need); region(big, sx * SEC - k, oy, sz * SEC - k, bw, by, bw);
  const sn = N * N * (ny + 2); if (small.length < sn) small = new Uint8Array(sn); small.fill(0, 0, sn); small.fill(1, 0, N * N); const bb = bw * bw, half = k * k * k / 2;
  for (let y = 0; y < ny; y++) for (let z = 0; z < N; z++) for (let x = 0; x < N; x++) {
    let solid = 0, seen = 0, best = 0, bv = 0; const b0 = x * k + z * k * bw + y * k * bb;
    for (let c = 0; c < k; c++) for (let b = 0; b < k; b++) for (let a = 0; a < k; a++) { const i = b0 + a + b * bw + c * bb, v = big[i]; if (!v) continue; solid++; if (v === 255) continue; if (!big[i + 1] || !big[i - 1] || !big[i + bw] || !big[i - bw] || !big[i + bb]) { const m = v & 63, q = ++votes[m]; seen++; if (q > bv) { bv = q; best = m; } } else if (!best) best = v & 63; }
    if (seen) votes.fill(0); small[x + z * N + (y + 1) * N * N] = solid >= half ? best || 255 : 0;
  }
  const g = meshVox(small, n, ny, n, 0, 0, 0); if (!g) return null; const p = g.p; for (let i = 0; i < p.length; i += 3) { p[i] = p[i] * k + sx * SEC; p[i + 1] = p[i + 1] * k + oy; p[i + 2] = p[i + 2] * k + sz * SEC; } g.top = th; return view(g, list);
}

/* ---------- jobs ---------- */
globalThis.onmessage = ({ data: m }) => {
  if (m.type === 'city') { city = CITIES[m.id]; gen = m.gen; blocks.clear(); over.clear(); overCol.clear(); told = new Set(); return; }
  if (m.gen !== gen) return; const list = [];
  if (m.type === 'over') { for (const [ci, pg] of m.pages) { over.set(ci, pg); overCol.add(ci % (CX * CZ)); const x = (ci % CX) * C, z = (ci / CX | 0) % CZ * C; for (let j = city.iz[z]; j <= city.iz[z + C - 1]; j++) for (let i = city.ix[x]; i <= city.ix[x + C - 1]; i++) blocks.delete(i + j * 64); } }
  else if (m.type === 'near') { const cols = []; for (let z = 0; z < 4; z++) for (let x = 0; x < 4; x++) { const cx = m.sx * 4 + x, cz = m.sz * 4 + z; if (cx < CX && cz < CZ) cols.push(column(cx, cz, list)); } postMessage({ type: 'near', gen, sx: m.sx, sz: m.sz, cols }, list); }
  else if (m.type === 'lod') { const geo = lod(m.sx, m.sz, m.k, list); postMessage({ type: 'lod', gen, sx: m.sx, sz: m.sz, k: m.k, stamp: m.stamp, geo }, list); }
  else if (m.type === 'whole') { const out = m.list.map(ci => whole(ci, list)); postMessage({ type: 'whole', gen, out }, list); }
};
