// Materials and their hand-drawn textures. Every texture is painted here in code and covers 4 x 4 voxels (2 m).
import * as T from '../vendor/three.min.js';

// name, colour, price per voxel, strength (0 soft to 1 tough), flags: s structural, x explosive, g ground, o glows
const DEF = [
  ['air', '#000000', 0, 0, ''],
  ['bedrock', '#4a4650', 0, 99, 'g'],
  ['dirt', '#7a5a3c', 0.1, 0.3, 'g'],
  ['grass', '#5fa344', 0.1, 0.25, 'g'],
  ['asphalt', '#62636a', 0.4, 0.5, 'g'],
  ['roadline', '#62636a', 0.4, 0.5, 'g'],
  ['sidewalk', '#b3afa6', 0.4, 0.5, 'g'],
  ['sand', '#ecd59a', 0.1, 0.15, 'g'],
  ['concrete', '#b9b6ae', 1.6, 0.6, 's'],
  ['darkconcrete', '#77777c', 1.6, 0.6, 's'],
  ['brick', '#a9523c', 1.4, 0.45, 's'],
  ['tanbrick', '#cda574', 1.4, 0.45, 's'],
  ['whitewall', '#efe9dc', 1.3, 0.35, 's'],
  ['steel', '#7f8b99', 3.5, 0.85, 's'],
  ['glass', '#7fb0c6', 2.2, 0.05, ''],
  ['darkglass', '#41607a', 2.4, 0.05, ''],
  ['wood', '#a8743f', 0.9, 0.2, 's'],
  ['leaf', '#4f9a3b', 0.3, 0.05, ''],
  ['leaf2', '#7bb83c', 0.3, 0.05, ''],
  ['trunk', '#6d4a2c', 0.5, 0.2, 's'],
  ['rooftile', '#c0563c', 1.2, 0.3, 's'],
  ['roofgravel', '#8d8880', 1.1, 0.5, 's'],
  ['marble', '#e6e3e6', 2.6, 0.65, 's'],
  ['gold', '#f2bf3a', 24, 0.5, 's'],
  ['redpaint', '#d33a34', 1.6, 0.35, 's'],
  ['bluepaint', '#2f6fd0', 1.6, 0.35, 's'],
  ['yellowpaint', '#f2b824', 1.8, 0.6, 's'],
  ['whitepaint', '#f3f3ef', 1.6, 0.35, 's'],
  ['blackpaint', '#25262c', 1.6, 0.35, 's'],
  ['greenpaint', '#2f9c62', 1.6, 0.35, 's'],
  ['pink', '#f2a0b0', 1.4, 0.35, 's'],
  ['mint', '#9ad9c0', 1.4, 0.35, 's'],
  ['lemon', '#f4dd8b', 1.4, 0.35, 's'],
  ['sky', '#93c6e8', 1.4, 0.35, 's'],
  ['explosive', '#e0301e', 6, 0.1, 'x'],
  ['lamp', '#fff0c0', 2, 0.1, 'o'],
  ['neonpink', '#ff2492', 6, 0.1, 'o'],
  ['neonblue', '#12b4ff', 6, 0.1, 'o'],
  ['neongreen', '#2cf06a', 6, 0.1, 'o'],
  ['neonyellow', '#ffb81c', 6, 0.1, 'o'],
  ['tire', '#1d1e22', 1, 0.3, ''],
  ['office', '#8fa0a8', 1, 0.1, ''],
  ['sofa', '#c9614e', 1.2, 0.1, ''],
  ['water', '#3d9fd0', 0.1, 0.02, ''],
  ['planks', '#b98d5c', 0.9, 0.25, 's'],
  ['crosswalk', '#62636a', 0.4, 0.5, 'g'],
  ['purplewall', '#57467f', 1.6, 0.5, 's'],
  ['tealwall', '#27616b', 1.6, 0.5, 's'],
  ['screen', '#58e6ff', 9, 0.05, 'o'],
  ['taillight', '#ff3528', 1, 0.1, 'o'],
  ['shutter', '#9aa0a6', 1.4, 0.3, 's'],
  ['carpet', '#7f4a55', 0.6, 0.3, 's'],
];
export const M = {}, MAT = DEF.map(([name, color, value, hard, f], id) => {
  M[name] = id; const c = new T.Color(color);
  return { id, name, color, value, hard, rgb: [c.r, c.g, c.b], s: f.includes('s'), x: f.includes('x'), g: f.includes('g'), o: f.includes('o') };
});
export const RUB = 64;                       // added to a voxel once it is rubble, so it pays almost nothing
export const STRUCT = new Uint8Array(256), HARD = new Float32Array(256), VALUE = new Float32Array(256), EXPL = new Uint8Array(256);
for (let i = 0; i < 256; i++) { const m = MAT[i & 63]; if (!m) continue; STRUCT[i] = m.s ? 1 : 0; HARD[i] = m.hard; VALUE[i] = i >= RUB ? m.value * 0.06 : m.value; EXPL[i] = m.x ? 1 : 0; }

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

export function makeTextures(aniso) {
  const n = DEF.length, data = new Uint8Array(N * N * 4 * n), cv = document.createElement('canvas'); cv.width = cv.height = N;
  const c = cv.getContext('2d', { willReadFrequently: true });
  for (let i = 1; i < n; i++) {
    const glow = {}; paint(c, MAT[i], glow); const px = c.getImageData(0, 0, N, N).data;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const a = (y * N + x) * 4, b = (i * N * N + (N - 1 - y) * N + x) * 4; data[b] = px[a]; data[b + 1] = px[a + 1]; data[b + 2] = px[a + 2]; data[b + 3] = glow.a; }
  }
  const t = new T.DataArrayTexture(data, N, N, n); t.format = T.RGBAFormat; t.type = T.UnsignedByteType; t.colorSpace = T.SRGBColorSpace;
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true;
  return t;
}

export const shared = { uMap: { value: null }, uNight: { value: 0 }, uSky: { value: new T.Color('#bfe2ff') } };
// One material draws the whole city and everything broken off it.
export function voxelMaterial() {
  const m = new T.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, shared);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 aData; flat varying float vLayer; varying float vAo; varying vec3 vVox; flat varying vec3 vN0; varying vec3 vWorld;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer=aData.x; vAo=aData.y; vVox=position; vN0=normal; vWorld=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uMap; uniform float uNight; uniform vec3 uSky;
      flat varying float vLayer; varying float vAo; varying vec3 vVox; flat varying vec3 vN0; varying vec3 vWorld;
      float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 an=abs(vN0); vec2 tuv=an.y>.5?vVox.xz:(an.x>.5?vVox.zy:vVox.xy);
      vec4 tx=texture(uMap,vec3(tuv*.25,vLayer+.5-.5)); vec3 glowC=vec3(0.);
      float grime=.93+.14*h13(floor((vVox-vN0*.5)));
      diffuseColor.rgb=tx.rgb*grime*mix(.5,1.,vAo/3.);
      bool isGlass=vLayer>${M.glass - 0.5}&&vLayer<${M.darkglass + 0.5};
      if(isGlass){ vec3 V=normalize(cameraPosition-vWorld); float f=pow(1.-abs(dot(V,normalize(cross(dFdx(vWorld),dFdy(vWorld))))),2.); diffuseColor.rgb=mix(diffuseColor.rgb,uSky,.18+.5*f);
        vec3 cell=floor((vVox-vN0*.5)/vec3(4.,7.,4.)); float h=h13(cell+.5); if(h>.56) glowC=mix(vec3(1.,.72,.36),vec3(.75,.9,1.),step(.86,h))*(.35+.75*tx.g)*uNight*.95; }
      if(tx.a>.5){ glowC=pow(tx.rgb,vec3(1.25))*mix(.35,.95,uNight); diffuseColor.rgb*=mix(.75,.12,uNight); }`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glowC;');
  };
  return m;
}
