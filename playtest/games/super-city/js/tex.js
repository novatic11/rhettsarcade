// Materials and their hand-drawn textures. Every texture is painted here in code and covers 4 x 4 voxels (2 m).
import * as T from '../vendor/three.min.js';
import { M, MAT } from './mats.js';
export * from './mats.js';

const N = 128;
function rnd(seed) { let s = seed * 7919 + 17; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822519) + 0x9e3779b9 | 0) >>> 0) / 4294967296; }
const mix = (hex, k) => { const c = new T.Color(hex), t = k > 0 ? 1 : 0, a = Math.abs(k); return '#' + c.lerp(new T.Color(t, t, t), a).getHexString(); };

function paint(c, m, glow) {
  const r = rnd(m.id + 3), col = m.color;
  const fill = (k, x, y, w, h) => { c.fillStyle = mix(col, k); c.fillRect(x, y, w, h); };
  const speck = (n, k, s = 3) => { for (let i = 0; i < n; i++) fill((r() - 0.5) * k, r() * N | 0, r() * N | 0, 1 + r() * s | 0, 1 + r() * s | 0); };
  const line = (color, x, y, w, h) => { c.fillStyle = color; c.fillRect(x, y, w, h); };
  fill(0, 0, 0, N, N);
  switch (m.name) {
    case 'grass': speck(900, 0.3, 3); for (let i = 0; i < 90; i++) fill(r() * 0.22, r() * N | 0, r() * N | 0, 1, 5); break;
    case 'dirt': case 'sand': speck(700, m.name === 'dirt' ? 0.35 : 0.2, 4); break;
    case 'bedrock': speck(300, 0.4, 16); break;
    case 'asphalt': speck(900, 0.22, 2); break;
    case 'roadline': speck(900, 0.22, 2); line('#f0c23c', 0, 0, N, N); speck(160, 0.1, 2); break;
    case 'crosswalk': speck(600, 0.2, 2); line('#e9e7df', 0, 0, N, N); for (let i = 0; i < 120; i++) line('rgba(70,70,76,.35)', r() * N | 0, r() * N | 0, 3, 2); break;
    case 'sidewalk': speck(500, 0.16, 3); for (const p of [0, 64]) { fill(-0.28, p, 0, 2, N); fill(-0.28, 0, p, N, 2); fill(0.18, p + 2, 0, 1, N); fill(0.18, 0, p + 2, N, 1); } break;
    case 'brick': case 'tanbrick': {
      fill(0.35, 0, 0, N, N);
      for (let y = 0; y < 12; y++) for (let x = -1; x < 5; x++) { const bx = x * 32 + (y % 2) * 16, by = y * N / 12; fill((r() - 0.55) * 0.28, bx + 1, by + 1, 30, N / 12 - 2); fill(0.12, bx + 1, by + 1, 30, 1); }
    } break;
    case 'concrete': case 'darkconcrete': case 'whitewall': case 'pink': case 'mint': case 'lemon': case 'sky': case 'purplewall': case 'tealwall': case 'marble': {
      speck(520, m.name === 'marble' ? 0.08 : 0.13, 4);
      if (/concrete|wall$/.test(m.name) && m.name !== 'whitewall') { fill(-0.22, 0, 0, N, 2); fill(0.14, 0, 2, N, 1); fill(-0.16, 0, 0, 1, N); for (const [x, y] of [[14, 14], [112, 14], [14, 112], [112, 112]]) fill(-0.25, x, y, 3, 3); }
      else if (m.name === 'marble') { c.strokeStyle = 'rgba(130,130,150,.16)'; for (let i = 0; i < 2; i++) { c.beginPath(); let x = r() * N, y = 0; c.moveTo(x, y); while (y < N) { x += (r() - 0.5) * 30; y += 14; c.lineTo(x, y); } c.stroke(); } fill(-0.14, 0, 0, N, 2); }
      else for (let y = 0; y < N; y += 16) { fill(-0.1, 0, y, N, 2); fill(0.2, 0, y + 2, N, 1); }
    } break;
    case 'steel': case 'shutter': speck(200, 0.1, 8); for (let y = 0; y < N; y += m.name === 'steel' ? 32 : 11) { fill(-0.25, 0, y, N, 2); fill(0.2, 0, y + 2, N, 1); } if (m.name === 'steel') for (let y = 8; y < N; y += 32) for (let x = 8; x < N; x += 32) fill(0.35, x, y, 3, 3); break;
    case 'glass': case 'darkglass': {
      for (const x of [0, 64]) for (const y of [0, 64]) {
        const g = c.createLinearGradient(x, y, x + 50, y + 64); g.addColorStop(0, mix(col, 0.35)); g.addColorStop(0.5, mix(col, 0)); g.addColorStop(1, mix(col, -0.25)); c.fillStyle = g; c.fillRect(x, y, 64, 64);
        c.fillStyle = 'rgba(255,255,255,.16)'; c.beginPath(); c.moveTo(x + 12, y + 60); c.lineTo(x + 42, y + 4); c.lineTo(x + 54, y + 4); c.lineTo(x + 24, y + 60); c.fill();
        c.strokeStyle = m.name === 'glass' ? '#dfe6e8' : '#1b2632'; c.lineWidth = 5; c.strokeRect(x + 1, y + 1, 62, 62);
      }
    } break;
    case 'wood': case 'planks': case 'trunk': for (let i = 0; i < 4; i++) { const v = m.name === 'trunk', k = (r() - 0.5) * 0.2; v ? fill(k, i * 32, 0, 32, N) : fill(k, 0, i * 32, N, 32); for (let j = 0; j < 9; j++) { const a = r() * 30 + i * 32, b = r() * N, l = 20 + r() * 60; v ? fill(-0.18, a, b, 1, l) : fill(-0.18, b, a, l, 1); } v ? fill(-0.4, i * 32, 0, 2, N) : fill(-0.4, 0, i * 32, N, 2); } break;
    case 'leaf': case 'leaf2': for (let i = 0; i < 420; i++) fill((r() - 0.5) * 0.45, r() * N | 0, r() * N | 0, 4 + r() * 7, 4 + r() * 6); break;
    case 'rooftile': for (let y = 0; y < 8; y++) for (let x = -1; x < 8; x++) { const bx = x * 16 + (y % 2) * 8; fill((r() - 0.5) * 0.22, bx, y * 16, 16, 16); fill(-0.35, bx, y * 16 + 13, 16, 3); fill(-0.2, bx, y * 16, 1, 16); } break;
    case 'roofgravel': speck(1100, 0.35, 3); break;
    case 'gold': for (let y = 0; y < 4; y++) for (let x = 0; x < 2; x++) { const X = x * 64 + (y % 2) * 32; for (const q of [X, X - N]) { fill(0.1, q, y * 32, 64, 32); fill(0.55, q + 3, y * 32 + 3, 58, 4); fill(-0.3, q, y * 32 + 28, 64, 4); fill(-0.3, q + 61, y * 32, 3, 32); } } break;
    case 'explosive': for (const y of [0, 64]) { fill(0.2, 0, y + 6, N, 4); fill(-0.3, 0, y + 54, N, 5); line('#ffe9a8', 0, y + 22, N, 18); for (let x = 0; x < N; x += 32) line('#2b1512', x, y + 22, 14, 18); } break;
    case 'office': for (const y of [0, 64]) { line('#d9cdb7', 0, y, N, 12); line('#50616c', 0, y + 12, N, 52); for (const x of [6, 70]) { line('#6d818d', x, y + 18, 52, 18); line('#6d818d', x, y + 40, 52, 18); line('#cfd8dc', x + 20, y + 25, 12, 3); line('#cfd8dc', x + 20, y + 47, 12, 3); } } break;
    case 'sofa': case 'carpet': speck(700, 0.14, 2); fill(-0.2, 0, 62, N, 3); break;
    case 'water': for (let i = 0; i < 46; i++) fill(r() * 0.35, r() * N, r() * N, 10 + r() * 26, 2); break;
    case 'screen': { const cs = ['#58e6ff', '#ff5fb7', '#ffe45c', '#7dff9a', '#b47bff']; for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) line(cs[r() * 5 | 0], x * 16, y * 16, 15, 15); } break;
    case 'neonpink': case 'neonblue': case 'neongreen': case 'neonyellow': for (let y = 0; y < N; y += 32) { fill(0.35, 0, y + 11, N, 10); fill(-0.25, 0, y, N, 3); fill(-0.25, 0, y + 29, N, 3); } break;
    case 'lamp': fill(0.3, 0, 0, N, N); break;
    default: speck(120, 0.06, 6);
  }
  glow.a = m.o ? 255 : 0;
}

// How shiny each thing is, 0 to 1, and how deep its surface looks.
const GLOSS = { steel: 0.55, gold: 0.9, marble: 0.6, water: 1, glass: 1, darkglass: 1, explosive: 0.45, tire: 0.15, screen: 0.6, asphalt: 0.12, roadline: 0.15, rooftile: 0.25, shutter: 0.4, planks: 0.12, sidewalk: 0.1, leaf: 0.12, leaf2: 0.12 }, DEEP = { brick: 2.2, tanbrick: 2.2, rooftile: 3, roofgravel: 2, asphalt: 1.1, grass: 2.2, dirt: 2, sand: 1, leaf: 3, leaf2: 3, trunk: 2.4, planks: 1.8, wood: 1.6, gold: 2, sidewalk: 1.6, concrete: 1.3, darkconcrete: 1.3, glass: 0, darkglass: 0, water: 1 };
// Colour textures and, beside them, bump and shine: red and green tilt the surface, blue is gloss, alpha marks window panes.
export function makeTextures(aniso) {
  const n = MAT.length, Q = N * 2, data = new Uint8Array(Q * Q * 4 * n), bump = new Uint8Array(Q * Q * 4 * n), cv = document.createElement('canvas'); cv.width = cv.height = Q; const c = cv.getContext('2d', { willReadFrequently: true }), hgt = new Float32Array(Q * Q);
  const soft = new Float32Array(Q * Q), r0 = rnd(99), G = 8, lat = Array.from({ length: G * G }, () => r0()); for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const u = x / Q * G, v = y / Q * G, i = u | 0, j = v | 0, f = u - i, g = v - j, s = f * f * (3 - 2 * f), w = g * g * (3 - 2 * g), L = (a, b) => lat[a % G + b % G * G]; soft[y * Q + x] = (L(i, j) * (1 - s) + L(i + 1, j) * s) * (1 - w) + (L(i, j + 1) * (1 - s) + L(i + 1, j + 1) * s) * w; }
  for (let i = 1; i < n; i++) {
    const m = MAT[i], glow = {}, r = rnd(i + 50), flat = m.o || /glass|screen/.test(m.name), gl = (GLOSS[m.name] ?? (/paint|pink|mint|lemon|sky/.test(m.name) ? 0.28 : 0.05)) * 255, deep = DEEP[m.name] ?? 0.8, pane = /glass/.test(m.name); c.setTransform(2, 0, 0, 2, 0, 0); paint(c, m, glow); const px = c.getImageData(0, 0, Q, Q).data;
    for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const s = (y * Q + x) * 4, q = (Q - 1 - y) * Q + x, b = (i * Q * Q + q) * 4, k = flat ? 1 : (0.95 + r() * 0.1) * (0.9 + 0.2 * soft[y * Q + x]); for (let e = 0; e < 3; e++) data[b + e] = Math.min(255, px[s + e] * k); data[b + 3] = glow.a; hgt[q] = (data[b] * 0.3 + data[b + 1] * 0.6 + data[b + 2] * 0.1) / 255; }
    for (let y = 0; y < Q; y++) for (let x = 0; x < Q; x++) { const q = y * Q + x, b = (i * Q * Q + q) * 4, dx = hgt[y * Q + (x + 1) % Q] - hgt[y * Q + (x + Q - 1) % Q], dy = hgt[((y + 1) % Q) * Q + x] - hgt[((y + Q - 1) % Q) * Q + x]; bump[b] = Math.max(0, Math.min(255, 128 - dx * deep * 200)); bump[b + 1] = Math.max(0, Math.min(255, 128 - dy * deep * 200)); bump[b + 2] = gl; const u = x % 128, v = y % 128; bump[b + 3] = pane && u > 6 && u < 121 && v > 6 && v < 121 ? 255 : 0; }
  }
  const make = (d, srgb) => { const t = new T.DataArrayTexture(d, Q, Q, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; if (srgb) t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t; };
  return [make(data, true), make(bump, false)];
}
