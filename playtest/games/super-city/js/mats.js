// What the city is made of: colour, price and strength of every material. No three.js here, so the builders can use it too.
const lin = v => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; };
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
  M[name] = id; const n = parseInt(color.slice(1), 16), c = { r: lin(n >> 16), g: lin(n >> 8 & 255), b: lin(n & 255) };
  return { id, name, color, value, hard, rgb: [c.r, c.g, c.b], rgb8: [n >> 16, n >> 8 & 255, n & 255], s: f.includes('s'), x: f.includes('x'), g: f.includes('g'), o: f.includes('o') };
});
export const RUB = 64;                       // added to a voxel once it is rubble, so it pays almost nothing
export const STRUCT = new Uint8Array(256), HARD = new Float32Array(256), VALUE = new Float32Array(256), EXPL = new Uint8Array(256);
for (let i = 0; i < 256; i++) { const m = MAT[i & 63]; if (!m) continue; STRUCT[i] = m.s ? 1 : 0; HARD[i] = m.hard; VALUE[i] = i >= RUB ? m.value * 0.06 : m.value; EXPL[i] = m.x ? 1 : 0; }
