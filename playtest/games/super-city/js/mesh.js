// Turns voxels into triangles: big flat faces, with soft corner shading baked in. 255 means air nobody can see from outside: it hides the faces next to it.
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
          const c = g[b]; if (!c || c === 255) { mask[k] = 0; continue; }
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
  return { p: P.slice(0, vc * 3), n: Nn.slice(0, vc * 4), a: A.slice(0, vc * 4), i: vc < 65536 ? new Uint16Array(I.subarray(0, ic)) : I.slice(0, ic) };
}
