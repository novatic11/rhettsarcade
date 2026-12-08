/* eslint-disable */
(() => {
const { W, H, TAU } = L;
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };

// Rocket in local coords: nose at y = -top, nozzle at y = +bot. Cylinder-shaded.
function rocket(c, r, { w = 70, top = 230, bot = 160, body = '#eef1f5', stripes = [], plates = null, fins = '#2a2f3a', nose = null, window = false, light = 0.35 } = {}) {
  const hw = w / 2;
  const hull = c2 => { c2.moveTo(0, -top); c2.bezierCurveTo(hw * 0.9, -top + w * 0.6, hw, -top + w * 1.4, hw, -top + w * 2.0); c2.lineTo(hw, bot); c2.lineTo(-hw, bot); c2.lineTo(-hw, -top + w * 2.0); c2.bezierCurveTo(-hw, -top + w * 1.4, -hw * 0.9, -top + w * 0.6, 0, -top); c2.closePath(); };
  for (const s of [-1, 1]) { c.beginPath(); L.poly(c, [[s * hw, bot - 90], [s * (hw + 44), bot + 10], [s * (hw + 44), bot + 40], [s * hw, bot + 14]]); c.fillStyle = L.lin(c, s * hw, 0, s * (hw + 44), 0, [fins, L.shade(fins, -0.5)]); c.fill(); }
  c.save(); c.beginPath(); hull(c); c.clip();
  c.fillStyle = body; c.fillRect(-hw, -top, w, top + bot);
  if (plates) plates(c, hw, top, bot);
  for (const [y0, y1, col] of stripes) { c.fillStyle = col; c.fillRect(-hw, y0, w, y1 - y0); }
  if (nose) { c.fillStyle = nose; c.fillRect(-hw, -top, w, w * 1.3); }
  c.fillStyle = L.lin(c, -hw, 0, hw, 0, [[0, 'rgba(0,0,0,0.55)'], [0.28, `rgba(255,255,255,${light})`], [0.45, 'rgba(255,255,255,0.05)'], [0.8, 'rgba(0,0,0,0.35)'], [1, 'rgba(0,0,0,0.7)']]);
  c.fillRect(-hw, -top, w, top + bot); c.restore();
  if (window) { c.beginPath(); c.arc(0, -top + w * 2.3, w * 0.18, 0, TAU); c.fillStyle = '#2a2a2a'; c.fill(); c.beginPath(); c.arc(0, -top + w * 2.3, w * 0.13, 0, TAU); c.fillStyle = L.rad(c, -3, -top + w * 2.25, w * 0.15, ['#fff6d0', '#ffb84a', '#a85a10']); c.fill(); }
  c.beginPath(); L.poly(c, [[-hw * 0.7, bot], [hw * 0.7, bot], [hw * 0.9, bot + 26], [-hw * 0.9, bot + 26]]); c.fillStyle = L.lin(c, -hw, 0, hw, 0, ['#1a1c22', '#6a6e78', '#1a1c22']); c.fill();
}
L.rocket = rocket;
function rusty(r) { return (c, hw, top, bot) => { for (let y = -top; y < bot; y += 34) for (let x = -hw; x < hw; x += r.range(22, 40)) { c.fillStyle = r.pick(['#b8673a', '#9a4f2c', '#c98352', '#7c3f24', '#8a8f86', '#a35a32']); c.fillRect(x, y, 40, 34); c.fillStyle = 'rgba(30,12,4,0.6)'; c.fillRect(x, y, 40, 2); c.fillStyle = 'rgba(255,210,170,0.6)'; for (let k = 4; k < 36; k += 10) c.fillRect(x + k, y + 5, 2, 2); } }; }
function smokeColumn(c, r, x, y, w, h, { light = '#ffe6cc', dark = '#7a5a5a', a = 0.9, spread = 1 } = {}) {
  for (let i = 0; i < 70; i++) { const t = r(), px = x + r.range(-1, 1) * w * (0.3 + t * spread), py = y - t * h * r.range(0.7, 1), rad = w * (0.25 + (1 - t) * 0.35) * r.range(0.6, 1.2); c.save(); c.globalAlpha = a * r.range(0.5, 1); c.fillStyle = L.rad(c, px - rad * 0.3, py - rad * 0.4, rad * 1.4, [light, L.mix(light, dark, 0.55), dark]); c.beginPath(); c.arc(px, py, rad, 0, TAU); c.fill(); c.restore(); }
}
L.smokeColumn = smokeColumn;
function groundSmoke(c, r, x, y, w, { light = '#ffe0c0', dark = '#6a4a4a', a = 0.95 } = {}) {
  for (let i = 0; i < 90; i++) { const t = r.range(-1, 1), px = x + t * w, py = y - r.range(0, 60) * (1 - Math.abs(t)) - 10, rad = r.range(30, 80) * (1 - Math.abs(t) * 0.5); c.save(); c.globalAlpha = a * r.range(0.6, 1); c.fillStyle = L.rad(c, px - rad * 0.3, py - rad * 0.5, rad * 1.4, [light, L.mix(light, dark, 0.5), dark]); c.beginPath(); c.arc(px, py, rad, 0, TAU); c.fill(); c.restore(); }
}

// ───────────────────────── Rustbound ─────────────────────────
ART['rustbound'] = (c, r) => {
  const hz = 540;
  L.fill(c, L.lin(c, 0, 0, 0, hz, ['#08131f', '#1b2c3c', '#5a4552', '#c8673a', '#f2a65e']));
  L.stars(c, r, 200, { h: 300 });
  L.sphere(c, 250, 190, 190, { base: '#d9a070', light: [0.75, -0.2], atmos: '#ffd2a0', atmosA: 0.4, detail: (c, x, y, rad) => { for (let k = -10; k < 10; k++) { c.fillStyle = k % 3 ? 'rgba(120,60,30,0.18)' : 'rgba(255,230,190,0.2)'; c.fillRect(x - rad, y + k * rad / 10 + Math.sin(k) * 6, rad * 2, rad / 14 + (k % 2) * 6); } } });
  c.save(); c.translate(250, 190); c.rotate(-0.35); c.scale(1, 0.22); c.beginPath(); c.arc(0, 0, 330, 0, TAU); c.arc(0, 0, 240, 0, TAU, true); c.fillStyle = 'rgba(255,215,170,0.45)'; c.fill('evenodd'); c.restore();
  L.sphere(c, 1110, 110, 34, { base: '#b5d1e5', light: [-0.8, 0.1] });
  L.glow(c, 900, hz, 520, '#ffb062', 0.55);
  L.ridge(c, r, hz - 10, 60, '#a8604a', { base: hz + 40 }); L.haze(c, hz, 40, '#f0a060', 0.4);
  L.ridge(c, r, hz + 20, 50, '#7a3d2c', { base: hz + 80 });
  c.fillStyle = L.lin(c, 0, hz + 20, 0, H, ['#8a4a30', '#5a2a1a', '#2a120a']); c.fillRect(0, hz + 30, W, H - hz);
  for (let i = 0; i < 40; i++) { const x = r() * W, y = r.range(hz + 50, H), s = (y - hz) / 6; c.fillStyle = L.rgba('#2a0f06', 0.45); c.beginPath(); c.ellipse(x, y, s * r.range(0.6, 1.6), s * 0.35, 0, 0, TAU); c.fill(); c.fillStyle = L.rgba('#d08a5a', 0.25); c.beginPath(); c.ellipse(x - s * 0.2, y - s * 0.1, s * 0.6, s * 0.15, 0, 0, TAU); c.fill(); }
  // colony on the left
  const factory = (x, y, w, h, col) => { c.beginPath(); c.rect(x, y - h, w, h); c.fillStyle = L.lin(c, x, 0, x + w, 0, [L.shade(col, 0.15), L.shade(col, -0.4)]); c.fill(); c.fillStyle = L.rgba('#000', 0.25); c.fillRect(x, y - h, w, 6); for (let k = 0; k < Math.floor(w / 26); k++) { c.fillStyle = r() < 0.7 ? '#ffc46a' : '#3a2a20'; c.fillRect(x + 8 + k * 26, y - h * 0.6, 14, 10); L.glow(c, x + 15 + k * 26, y - h * 0.6 + 5, 16, '#ffb24a', 0.4); } };
  L.smoke(c, r, [[110, 372], [130, 300], [190, 220], [300, 160]], { size: [12, 60], light: '#f0d4b8', dark: '#7a5a52', a: 0.42 }); L.smoke(c, r, [[220, 402], [240, 340], [300, 280], [400, 240]], { size: [10, 50], light: '#f0d4b8', dark: '#7a5a52', a: 0.38 });
  for (const [x, h] of [[110, 230], [220, 200]]) { c.fillStyle = L.lin(c, x - 14, 0, x + 14, 0, ['#4a3a34', '#8a6a5a', '#3a2a24']); c.fillRect(x - 14, 600 - h, 28, h); c.fillStyle = '#c86a3a'; c.fillRect(x - 14, 600 - h + 20, 28, 8); }
  factory(30, 620, 200, 120, '#6b5a52'); factory(170, 640, 180, 90, '#7a6256'); factory(320, 610, 120, 70, '#5a4a44');
  c.beginPath(); c.arc(470, 610, 70, Math.PI, 0); c.closePath(); c.fillStyle = L.rad(c, 450, 570, 90, ['rgba(255,240,210,0.7)', 'rgba(255,180,110,0.35)', 'rgba(120,170,200,0.25)']); c.fill(); c.strokeStyle = 'rgba(220,240,255,0.6)'; c.lineWidth = 2; c.stroke(); L.glow(c, 470, 590, 90, '#ffbe6a', 0.5);
  c.strokeStyle = '#3a2620'; c.lineWidth = 10; c.beginPath(); c.moveTo(340, 600); c.lineTo(560, 600); c.stroke(); for (let k = 0; k < 6; k++) { c.fillStyle = '#d89a5a'; c.fillRect(350 + k * 34, 584, 18, 14); }
  for (let k = 0; k < 5; k++) { c.save(); c.translate(40 + k * 70, 700); c.transform(1, 0, -0.5, 0.5, 0, 0); c.fillStyle = L.lin(c, 0, 0, 60, 60, ['#5a8ab8', '#1e3a5a']); c.fillRect(0, 0, 60, 60); c.strokeStyle = 'rgba(200,230,255,0.4)'; c.lineWidth = 1.5; c.strokeRect(0, 0, 60, 60); c.restore(); }
  // launch tower
  c.strokeStyle = '#3a2a26'; c.lineWidth = 6; c.beginPath(); for (let y = 640; y > 200; y -= 40) { c.moveTo(1010, y); c.lineTo(1060, y - 40); c.moveTo(1060, y); c.lineTo(1010, y - 40); } c.moveTo(1010, 640); c.lineTo(1010, 200); c.moveTo(1060, 640); c.lineTo(1060, 200); c.stroke();
  L.glow(c, 1035, 210, 20, '#ff4a2a', 1);
  // rocket lifting off
  const rx = 850, ry = 330;
  L.glow(c, rx, 600, 380, '#ffb04a', 0.6);
  groundSmoke(c, r, rx, 650, 420, { light: '#ffe2c4', dark: '#7a4a3a' });
  L.flame(c, rx, ry + 186, Math.PI / 2, 300, 40, { outer: '#ff5a1a', mid: '#ffcf5a' });
  L.glow(c, rx, ry + 230, 160, '#ffcf7a', 0.9);
  at(c, rx, ry, 0.04, 1.05, c => rocket(c, r, { w: 96, top: 250, bot: 170, plates: rusty(r), fins: '#7c3f24', nose: '#c98352', window: true }));
  L.sparks(c, r, 80, { x: 600, y: 420, w: 500, h: 300, color: '#ffb35a', size: [1, 2.6], len: 8, dir: -1.4 });
  L.finish(c, r, { bloom: 0.5, vignette: 0.55, grain: 5, saturate: 1.05 });
};

// ───────────────────────── Meridian Space Program ─────────────────────────
ART['meridian-space-program'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#010208', '#050a1c', '#0b1a3a']));
  L.stars(c, r, 420, { h: 560, size: 1.5 });
  L.sphere(c, 1140, 110, 46, { base: '#c8c8c0', light: [-0.9, 0.3], detail: (c, x, y, rad) => { for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(80,80,90,0.3)'; c.beginPath(); c.arc(x + r.range(-rad, rad), y + r.range(-rad, rad), r.range(4, 12), 0, TAU); c.fill(); } } });
  // Earth limb
  const ex = 560, ey = 2050, er = 1480;
  L.glow(c, 150, 620, 520, '#ffb26a', 0.5);
  c.save(); c.beginPath(); c.arc(ex, ey, er + 60, 0, TAU); c.fillStyle = L.rad(c, ex, ey, er + 60, [[0.95, 'rgba(90,170,255,0.5)'], [0.975, 'rgba(120,200,255,0.25)'], [1, 'rgba(80,160,255,0)']]); c.fill(); c.restore();
  L.sphere(c, ex, ey, er, { base: '#1d5fb8', dark: '#020a1a', light: [-0.55, -0.9], terminator: 0.55, detail: (c, x, y, rad) => {
    for (let i = 0; i < 70; i++) { const a = -Math.PI / 2 + r.range(-0.55, 0.55), d = rad * r.range(0.93, 1); const px = x + Math.cos(a) * d, py = y + Math.sin(a) * d; c.fillStyle = L.rgba('#ffffff', r.range(0.25, 0.7)); c.beginPath(); c.ellipse(px, py, r.range(20, 90), r.range(4, 12), a + Math.PI / 2, 0, TAU); c.fill(); }
    for (let i = 0; i < 9; i++) { const a = -Math.PI / 2 + r.range(-0.4, 0.4), d = rad * r.range(0.95, 0.99); c.fillStyle = L.rgba('#3f7a3a', 0.6); c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r.range(40, 120), r.range(8, 18), a + Math.PI / 2, 0, TAU); c.fill(); }
  } });
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 10; c.filter = 'blur(6px)'; c.strokeStyle = 'rgba(120,200,255,0.7)'; c.beginPath(); c.arc(ex, ey, er + 4, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); c.stroke(); c.restore();
  // sunrise flare on the limb
  L.glow(c, 120, 590, 300, '#ffd29a', 0.8); L.glow(c, 120, 590, 60, '#ffffff', 1);
  L.eglow(c, 120, 590, 700, 12, '#ffe8c8', 0.7);
  for (const [k, s] of [[0.35, 30], [0.55, 14], [0.8, 50]]) { const fx = L.lerp(120, 1100, k), fy = L.lerp(590, 200, k); L.glow(c, fx, fy, s, '#9fd0ff', 0.25); }
  // planned transfer orbit
  c.save(); c.setLineDash([3, 12]); c.strokeStyle = 'rgba(140,210,255,0.6)'; c.lineWidth = 3; c.beginPath(); c.ellipse(700, 520, 640, 300, -0.12, Math.PI * 1.05, Math.PI * 1.98); c.stroke(); c.restore();
  // spent first stage tumbling away
  const sx = 470, sy = 520;
  at(c, sx, sy, 0.9, 0.8, c => { rocket(c, r, { w: 90, top: -20, bot: 230, body: '#e9ecf0', stripes: [[60, 100, '#1a1c22'], [170, 186, '#1a1c22']], fins: '#1a1c22' }); c.fillStyle = '#1a1c22'; c.fillRect(-45, 0, 90, 14); });
  for (let k = 0; k < 8; k++) { c.fillStyle = '#c8ccd4'; c.save(); c.translate(560 + r.range(-60, 60), 450 + r.range(-50, 50)); c.rotate(r() * TAU); c.fillRect(-6, -2, 12, 4); c.restore(); }
  L.smoke(c, r, [[560, 420], [520, 470], [470, 520]], { size: [6, 26], light: '#e6f0ff', dark: '#5a6a8a', a: 0.4 });
  // upper stage burning
  const ux = 760, uy = 300, ua = 0.62;
  const nx = ux - Math.sin(ua) * 210, ny = uy + Math.cos(ua) * 210;
  L.glow(c, nx, ny, 260, '#8fd0ff', 0.6);
  L.flame(c, nx, ny, Math.PI / 2 + ua, 380, 70, { outer: '#4a7cff', mid: '#bfe6ff', core: '#ffffff' });
  at(c, ux, uy, ua, 1, c => rocket(c, r, { w: 84, top: 260, bot: 190, body: '#f2f4f7', stripes: [[-40, 20, '#d8a842'], [60, 76, '#1a1c22'], [120, 190, '#e8eaee']], nose: '#ffffff', fins: '#8a8e98', light: 0.5,
    plates: (c, hw) => { c.fillStyle = '#1a1c22'; c.fillRect(0, -120, hw, 60); c.fillRect(-hw, 0, hw, 50); } }));
  L.glow(c, ux - 140, uy - 20, 20, '#ffffff', 0.8);
  L.finish(c, r, { bloom: 0.5, vignette: 0.55, grain: 5 });
};

// ───────────────────────── Stellar Forge ─────────────────────────
ART['stellar-forge'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, W, H, ['#040818', '#0b1838', '#101a3a']));
  L.nebula(c, r, 20, { colors: ['#2a4cc8', '#7a3cc8', '#dfaa82'], a: 0.1 });
  L.stars(c, r, 380);
  L.sphere(c, 170, 860, 470, { base: '#3a7ad8', atmos: '#8fc8ff', light: [0.7, -0.6], detail: (c, x, y, rad) => { for (let i = 0; i < 40; i++) { c.fillStyle = L.rgba(r() < 0.5 ? '#ffffff' : '#2a8a5a', r.range(0.15, 0.45)); c.beginPath(); c.ellipse(x + r.range(-rad, rad), y + r.range(-rad, 0), r.range(30, 120), r.range(8, 30), r.range(-0.3, 0.3), 0, TAU); c.fill(); } } });
  // asteroids being mined
  const rocks = [[1150, 560, 70], [1060, 690, 46], [1210, 380, 40], [1000, 120, 52]];
  for (const [x, y, s] of rocks) { c.beginPath(); L.blob(c, Array.from({ length: 9 }, (_, k) => { const a = k / 9 * TAU, d = s * r.range(0.75, 1.1); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; })); c.fillStyle = L.rad(c, x - s * 0.4, y - s * 0.4, s * 1.6, ['#a89a8a', '#5a5048', '#1e1a18']); c.fill(); for (let k = 0; k < 4; k++) { L.glow(c, x + r.range(-s, s) * 0.5, y + r.range(-s, s) * 0.5, 14, '#ffb062', 0.8); } }
  // the forge: a ring around a molten core
  const fx = 700, fy = 330;
  L.glow(c, fx, fy, 420, '#ff9a4a', 0.45);
  const ring = (front) => { c.save(); c.translate(fx, fy); c.rotate(-0.18); c.scale(1, 0.32); c.lineWidth = 46; c.strokeStyle = L.lin(c, -360, 0, 360, 0, ['#4a5a7a', '#a7badb', '#5a6a8a', '#2a3450']); c.beginPath(); c.arc(0, 0, 360, front ? 0 : Math.PI, front ? Math.PI : TAU); c.stroke(); c.lineWidth = 6; c.strokeStyle = 'rgba(255,200,140,0.8)'; c.beginPath(); c.arc(0, 0, 340, front ? 0.1 : Math.PI + 0.1, front ? Math.PI - 0.1 : TAU - 0.1); c.stroke(); c.restore(); };
  ring(false);
  c.save(); c.translate(fx, fy); c.rotate(-0.18); c.strokeStyle = '#3a4866'; c.lineWidth = 10; for (let k = 0; k < 6; k++) { const a = k / 6 * TAU; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * 340, Math.sin(a) * 340 * 0.32); c.stroke(); } c.restore();
  L.sphere(c, fx, fy, 120, { base: '#ff9a3a', dark: '#7a1a08', light: [-0.3, -0.4], spec: 0.6, atmos: '#ffcf7a', atmosA: 0.8, detail: (c, x, y, rad) => { for (let i = 0; i < 30; i++) { c.fillStyle = L.rgba(r() < 0.5 ? '#fff3c0' : '#c2400a', 0.45); c.beginPath(); c.ellipse(x + r.range(-rad, rad), y + r.range(-rad, rad), r.range(10, 40), r.range(4, 10), r() * 3, 0, TAU); c.fill(); } } });
  L.glow(c, fx, fy, 160, '#ffe6a0', 0.6);
  for (const [a, d] of [[0.3, 1], [2.2, 1], [4.0, 1]]) { const mx = fx + Math.cos(a) * 160, my = fy + Math.sin(a) * 120; c.save(); c.translate(mx, my); c.rotate(a); c.fillStyle = L.lin(c, -30, -20, 30, 20, ['#c8d4ea', '#5a6a8a']); c.fillRect(-36, -18, 72, 36); c.fillStyle = '#ffd08a'; for (let k = 0; k < 4; k++) c.fillRect(-28 + k * 16, -6, 8, 6); c.restore(); }
  ring(true);
  // construction scaffold + weld sparks on an unfinished arm
  c.save(); c.strokeStyle = 'rgba(167,186,219,0.85)'; c.lineWidth = 3; for (let k = 0; k < 7; k++) { const x = 1000 + k * 30, y = 260 - k * 18; c.strokeRect(x, y, 30, 30); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 30, y + 30); c.stroke(); } c.restore();
  L.glow(c, 1210, 150, 50, '#fff2c0', 0.9); L.sparks(c, r, 40, { x: 1170, y: 110, w: 80, h: 80, color: '#ffd27a', size: [1, 2.5], len: 10, dir: 1.2 });
  // ore streams from the asteroids with little drones
  for (const [x, y] of rocks) {
    const cx1 = (x + fx) / 2 + r.range(-80, 80), cy1 = (y + fy) / 2 + r.range(-120, 120);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 120; k++) { const t = r(), it = 1 - t; const px = it * it * x + 2 * it * t * cx1 + t * t * (fx + 140), py = it * it * y + 2 * it * t * cy1 + t * t * fy; c.fillStyle = L.rgba(r.pick(['#ffcf8a', '#ffb062', '#fff0c8']), r.range(0.3, 0.9)); c.beginPath(); c.arc(px + r.range(-4, 4), py + r.range(-4, 4), r.range(0.8, 2.4), 0, TAU); c.fill(); }
    c.restore();
    for (const t of [0.3, 0.65]) { const it = 1 - t, px = it * it * x + 2 * it * t * cx1 + t * t * (fx + 140), py = it * it * y + 2 * it * t * cy1 + t * t * fy; const ang = Math.atan2(fy - py, fx - px); L.glow(c, px - Math.cos(ang) * 14, py - Math.sin(ang) * 14, 22, '#7fd0ff', 0.8); at(c, px, py, ang, 1, c => { c.beginPath(); L.poly(c, [[14, 0], [-10, -9], [-6, 0], [-10, 9]]); c.fillStyle = '#e8eef8'; c.fill(); }); }
  }
  L.finish(c, r, { bloom: 0.55, vignette: 0.55, grain: 5 });
};

// ───────────────────────── Rustbound Legacy ─────────────────────────
ART['rustbound-2'] = (c, r) => {
  const hz = 500;
  L.fill(c, L.lin(c, 0, 0, 0, hz, ['#0a1418', '#1d3436', '#5a7464', '#c4c8a4']));
  L.stars(c, r, 160, { h: 260 });
  // gas giant rising
  L.sphere(c, 860, 470, 330, { base: '#c49a6a', light: [-0.75, -0.5], atmos: '#f0d6a8', atmosA: 0.45, detail: (c, x, y, rad) => { for (let k = -14; k < 14; k++) { c.fillStyle = k % 3 ? 'rgba(110,70,40,0.2)' : 'rgba(255,240,210,0.22)'; c.beginPath(); c.ellipse(x, y + k * rad / 14, rad * 1.1, rad / 22 + (k % 2) * 4, 0.12, 0, TAU); c.fill(); } c.fillStyle = 'rgba(160,80,50,0.5)'; c.beginPath(); c.ellipse(x - rad * 0.3, y + rad * 0.2, 50, 24, 0.12, 0, TAU); c.fill(); } });
  c.save(); c.translate(860, 470); c.rotate(0.12); c.scale(1, 0.16); c.beginPath(); c.arc(0, 0, 560, 0, TAU); c.arc(0, 0, 400, 0, TAU, true); c.fillStyle = L.lin(c, -560, 0, 560, 0, ['rgba(230,220,190,0.15)', 'rgba(240,230,200,0.6)', 'rgba(200,190,160,0.2)']); c.fill('evenodd'); c.restore();
  // modular space station overhead
  c.save(); c.translate(380, 120); c.rotate(-0.08);
  c.strokeStyle = '#8a9a92'; c.lineWidth = 4; c.strokeRect(-300, -6, 600, 12); for (let x = -300; x < 300; x += 24) { c.beginPath(); c.moveTo(x, -6); c.lineTo(x + 24, 6); c.stroke(); }
  for (const x of [-280, -200, 200, 280]) { c.save(); c.translate(x, 0); c.fillStyle = L.lin(c, -30, -90, 30, 90, ['#3a5a8a', '#1a2a4a']); c.fillRect(-30, -95, 60, 80); c.fillRect(-30, 15, 60, 80); c.strokeStyle = 'rgba(180,210,255,0.5)'; c.lineWidth = 1; for (let k = -95; k < 95; k += 10) { c.beginPath(); c.moveTo(-30, k); c.lineTo(30, k); c.stroke(); } c.restore(); }
  for (const [x, w, col] of [[-110, 90, '#d8dcd0'], [0, 70, '#c4d1b4'], [90, 80, '#e6e2d8'], [-40, 30, '#b98c65']]) { c.beginPath(); c.roundRect(x - w / 2, -24, w, 48, 20); c.fillStyle = L.lin(c, 0, -24, 0, 24, [L.shade(col, 0.3), col, L.shade(col, -0.5)]); c.fill(); }
  c.fillStyle = '#ffd38a'; for (let k = 0; k < 8; k++) c.fillRect(-150 + k * 34, -4, 6, 4);
  c.restore();
  L.glow(c, 520, 110, 10, '#ff4a3a', 1);
  // terrain
  L.ridge(c, r, hz + 10, 50, '#8c7a5a', { base: hz + 60 }); L.haze(c, hz + 10, 40, '#c4c8a4', 0.5);
  L.ridge(c, r, hz + 70, 60, '#6a5438', { base: H });
  c.fillStyle = L.lin(c, 0, hz + 60, 0, H, ['#7a5e3e', '#4a3624', '#22180e']); c.fillRect(0, hz + 110, W, H);
  // colony lights in the valley
  for (let k = 0; k < 6; k++) { const x = 300 + k * 60, y = 600 + (k % 2) * 8; c.beginPath(); c.arc(x, y, 18, Math.PI, 0); c.fillStyle = 'rgba(230,240,230,0.8)'; c.fill(); L.glow(c, x, y - 6, 40, '#ffcf8a', 0.6); }
  // lander descending
  const lx = 620, ly = 300;
  L.cone(c, lx, ly + 40, lx, ly + 300, 20, 80, '#bfe0ff', 0.25, 12);
  at(c, lx, ly, 0.05, 1, c => { c.beginPath(); c.roundRect(-40, -40, 80, 60, 14); c.fillStyle = L.lin(c, -40, -40, 40, 20, ['#f2f2ea', '#9aa090', '#4a4e44']); c.fill(); c.fillStyle = '#d8a842'; c.fillRect(-46, 18, 92, 16); c.strokeStyle = '#6a6e64'; c.lineWidth = 5; c.beginPath(); c.moveTo(-36, 30); c.lineTo(-60, 70); c.moveTo(36, 30); c.lineTo(60, 70); c.stroke(); c.fillStyle = '#1a2a3a'; c.beginPath(); c.arc(0, -14, 12, 0, TAU); c.fill(); L.glow(c, 0, -14, 20, '#7fd0ff', 0.5); });
  for (const dx of [-24, 24]) L.flame(c, lx + dx, ly + 40, Math.PI / 2, 80, 10, { outer: '#7fb0ff', mid: '#d0e6ff' });
  // rover on the left
  const vx = 220, vy = 700;
  L.cone(c, vx + 110, vy - 30, vx + 520, vy - 10, 10, 90, '#fff0c8', 0.3, 10);
  at(c, vx, vy, -0.04, 1, c => { c.fillStyle = L.lin(c, -110, -70, 110, -10, ['#e8e4d8', '#9a9484', '#4a4638']); c.beginPath(); c.roundRect(-110, -70, 220, 50, 10); c.fill(); c.fillStyle = '#c4d1b4'; c.fillRect(-90, -100, 100, 32); c.fillStyle = '#1a2a30'; c.fillRect(-80, -94, 40, 20); c.fillStyle = '#2a2a2a'; for (const x of [-80, 0, 80]) { c.beginPath(); c.arc(x, -10, 28, 0, TAU); c.fill(); c.strokeStyle = '#6a6a6a'; c.lineWidth = 4; c.beginPath(); c.arc(x, -10, 16, 0, TAU); c.stroke(); } c.strokeStyle = '#d8d8c8'; c.lineWidth = 3; c.beginPath(); c.moveTo(40, -70); c.lineTo(60, -130); c.stroke(); L.glow(c, 60, -132, 10, '#ff5a3a', 1); });
  L.glow(c, vx + 112, vy - 44, 30, '#fff4d0', 1);
  // astronaut on a rock, foreground right
  c.beginPath(); L.blob(c, [[900, 820], [940, 690], [1040, 650], [1160, 660], [1300, 720], [1300, 820]]); c.fillStyle = L.lin(c, 0, 650, 0, 820, ['#5a4630', '#1e140a']); c.fill();
  L.crescent(c, cc => L.blob(cc, [[900, 820], [940, 690], [1040, 650], [1160, 660], [1300, 720], [1300, 820]]), 10, 14, '#e8c08a', 0.6, 3);
  at(c, 1080, 560, 0, 1, c => {
    c.fillStyle = '#d8d4c8'; c.lineCap = 'round';
    c.strokeStyle = '#cfcabd'; c.lineWidth = 30; c.beginPath(); c.moveTo(-14, 40); c.lineTo(-26, 96); c.moveTo(14, 40); c.lineTo(22, 96); c.stroke();
    c.beginPath(); c.roundRect(-46, -40, 92, 90, 26); c.fillStyle = L.lin(c, -46, -40, 46, 50, ['#ffffff', '#d4d0c4', '#7a766a']); c.fill();
    c.beginPath(); c.roundRect(-58, -36, 22, 70, 8); c.fillStyle = '#8a8676'; c.fill();
    c.fillStyle = '#b98c65'; c.fillRect(-10, -10, 28, 16);
    c.strokeStyle = '#d8d4c8'; c.lineWidth = 22; c.beginPath(); c.moveTo(34, -20); c.lineTo(70, -60); c.lineTo(84, -100); c.stroke();
    c.beginPath(); c.arc(0, -76, 40, 0, TAU); c.fillStyle = L.lin(c, -40, -116, 40, -36, ['#ffffff', '#cfcabd', '#6a665a']); c.fill();
    c.beginPath(); c.ellipse(-10, -76, 28, 24, -0.2, 0, TAU); c.fillStyle = L.lin(c, -38, -100, 18, -52, ['#ffd9a0', '#c46a3a', '#2a1a2a']); c.fill();
    L.glow(c, -18, -86, 16, '#ffffff', 0.7);
  });
  L.sparks(c, r, 60, { color: '#f0e0b0', size: [0.8, 1.8], glow: 3, a: 0.5 });
  L.finish(c, r, { bloom: 0.45, vignette: 0.55, grain: 5 });
};

// ───────────────────────── Stardust Foundry ─────────────────────────
ART['stardust-foundry'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, W, H, ['#060312', '#140a2e', '#0a1430']));
  L.nebula(c, r, 26, { colors: ['#ff4fa8', '#7a3cff', '#2ad0ff', '#ffb84a'], a: 0.13 });
  L.stars(c, r, 420);
  const fx = 660, fy = 400;
  // dust streams spiralling into the foundry intake
  c.save(); c.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 7; s++) {
    const a0 = s / 7 * TAU + 0.3, R0 = 760, col = ['#ffd27a', '#ff7ad1', '#7ae0ff', '#c8a0ff'][s % 4];
    for (let k = 0; k < 340; k++) { const t = Math.pow(r(), 0.7), ang = a0 + t * 2.6, rad = R0 * (1 - t) + 90; const px = fx + Math.cos(ang) * rad + r.range(-1, 1) * 30 * (1 - t), py = fy + Math.sin(ang) * rad * 0.55 + r.range(-1, 1) * 30 * (1 - t); c.fillStyle = L.rgba(col, r.range(0.2, 0.9) * (0.4 + t * 0.6)); c.beginPath(); c.arc(px, py, r.range(0.6, 2.6), 0, TAU); c.fill(); }
  }
  c.restore();
  // harvester drones along the streams
  for (let s = 0; s < 7; s++) for (const t of [0.25, 0.55]) {
    const a0 = s / 7 * TAU + 0.3, ang = a0 + t * 2.6, rad = 760 * (1 - t) + 90, px = fx + Math.cos(ang) * rad, py = fy + Math.sin(ang) * rad * 0.55;
    const dir = Math.atan2(fy - py, fx - px); const sz = 0.6 + (1 - t) * 0.8;
    L.glow(c, px - Math.cos(dir) * 20 * sz, py - Math.sin(dir) * 20 * sz, 26 * sz, '#7ae0ff', 0.8);
    at(c, px, py, dir, sz, c => { c.beginPath(); L.poly(c, [[22, 0], [6, -14], [-16, -10], [-12, 0], [-16, 10], [6, 14]]); c.fillStyle = L.lin(c, 0, -14, 0, 14, ['#f0f4ff', '#8a94b8', '#3a4260']); c.fill(); c.beginPath(); c.arc(28, 0, 9, -1.2, 1.2); c.strokeStyle = '#ffd27a'; c.lineWidth = 3; c.stroke(); });
  }
  // the foundry: a hex hull with a blazing furnace core
  L.glow(c, fx, fy, 380, '#ffb84a', 0.55);
  const hex = (R, rot = 0) => c2 => { for (let k = 0; k < 6; k++) { const a = rot + k / 6 * TAU; const x = fx + Math.cos(a) * R, y = fy + Math.sin(a) * R; k ? c2.lineTo(x, y) : c2.moveTo(x, y); } c2.closePath(); };
  for (let k = 0; k < 6; k++) { const a = k / 6 * TAU + Math.PI / 6; at(c, fx + Math.cos(a) * 190, fy + Math.sin(a) * 190, a, 1, c => { c.beginPath(); c.roundRect(-20, -34, 90, 68, 14); c.fillStyle = L.lin(c, 0, -34, 0, 34, ['#d8dcef', '#6a7094', '#2a2e48']); c.fill(); c.fillStyle = '#ffcf7a'; c.fillRect(56, -20, 10, 40); L.glow(c, 66, 0, 30, '#ffcf7a', 0.6); }); }
  L.shape(c, hex(190), L.lin(c, fx - 190, fy - 190, fx + 190, fy + 190, ['#e6e8f6', '#8a90b8', '#3a3f62', '#15182a']), { shadow: [-30, -30, '#0a0c18', 0.6, 16], rim: [10, 10, '#ff9ad8', 0.7, 3] });
  L.shape(c, hex(138, Math.PI / 6), L.lin(c, 0, fy - 140, 0, fy + 140, ['#2a2e48', '#11131f']), {});
  L.sphere(c, fx, fy, 104, { base: '#ffb84a', dark: '#8a2a0a', light: [0, 0], spec: 0.9, atmos: '#fff0b0', atmosA: 0.9, terminator: 1.4 });
  L.glow(c, fx, fy, 150, '#fff4d0', 0.8);
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(255,240,200,0.7)'; c.lineWidth = 2; for (let k = 0; k < 3; k++) { c.beginPath(); c.ellipse(fx, fy, 70 + k * 12, 26 + k * 6, k * 1.05, 0, TAU); c.stroke(); } c.restore();
  L.sparks(c, r, 120, { color: '#ffe0a0', size: [0.8, 2.2], glow: 3, a: 0.8 });
  L.finish(c, r, { bloom: 0.6, vignette: 0.55, grain: 5, saturate: 1.1 });
};

// ───────────────────────── Frontier ─────────────────────────
ART['frontier'] = (c, r) => {
  const hz = 360;
  L.fill(c, L.lin(c, 0, 0, 0, hz + 40, ['#1a1838', '#4a3a6a', '#c87a8a', '#ffc49a']));
  L.glow(c, 330, hz, 300, '#ffd8a8', 0.7); L.glow(c, 330, hz - 10, 50, '#ffffff', 1); L.glow(c, 420, hz - 40, 26, '#fff0d8', 1);
  L.sphere(c, 1030, 110, 70, { base: '#c8b8d8', light: [-0.8, 0.4], atmos: '#e6d8ff', atmosA: 0.3 });
  L.stars(c, r, 80, { h: 200 });
  L.ridge(c, r, hz, 40, '#7a6a8a', { base: hz + 60 }); L.haze(c, hz + 10, 40, '#ffc4a0', 0.4);
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#9ab8a0', '#5a8a78', '#2a4a44']); c.fillRect(0, hz + 30, W, H);
  const cam = L.camera({ pos: [0, 9, -13], target: [0, 0, 4], fov: 55 });
  const S = L.scene(cam, { light: [-0.7, 0.6, 0.3], ambient: 0.5, fog: '#c8a8a8', fogNear: 18, fogFar: 46 });
  const V = L.v, hexes = [];
  const hexPrism = (cx, cz, R, h, col) => { const ring = y => Array.from({ length: 6 }, (_, k) => { const a = k / 6 * TAU; return [cx + Math.cos(a) * R, y, cz + Math.sin(a) * R]; }); const b = ring(0), t = ring(h); S.face(t.slice().reverse(), col.top, { stroke: 'rgba(230,255,240,0.35)', lw: 1.2 }); for (let k = 0; k < 6; k++) { const j = (k + 1) % 6; S.face([b[k], b[j], t[j], t[k]], col.side); } };
  const R = 1.7, dx = R * 1.5, dz = R * Math.sqrt(3);
  for (let q = -5; q <= 5; q++) for (let s = -3; s <= 6; s++) {
    const x = q * dx, z = s * dz + (q % 2 ? dz / 2 : 0); if (Math.hypot(x, z - 3) > 10.5) continue;
    const kind = Math.hypot(x, z) < 0.5 ? 'pad' : r.pick(['farm', 'dome', 'mine', 'solar', 'water', 'land', 'land']);
    const col = { pad: { top: '#8a8e98', side: '#4a4e58' }, farm: { top: '#7ad07a', side: '#3a6a3a' }, dome: { top: '#c8d8d0', side: '#6a7a74' }, mine: { top: '#b89a7a', side: '#6a5040' }, solar: { top: '#4a6aa8', side: '#2a3a5a' }, water: { top: '#7ac8e8', side: '#2a6a8a' }, land: { top: '#a8c8a8', side: '#5a7a68' } }[kind];
    hexPrism(x, z, R * 0.94, kind === 'land' ? 0.25 : 0.45, col); hexes.push([x, z, kind]);
  }
  S.draw(c);
  hexes.sort((a, b) => b[1] - a[1]);
  for (const [x, z, kind] of hexes) {
    const [px, py, d] = cam.P([x, 0.45, z]), s = cam.scale(d) * 0.01;
    if (kind === 'dome' || kind === 'farm') { c.beginPath(); c.ellipse(px, py, 80 * s, 70 * s, 0, Math.PI, 0); c.closePath(); c.fillStyle = kind === 'farm' ? L.rad(c, px, py - 30 * s, 80 * s, ['rgba(200,255,190,0.9)', 'rgba(90,200,110,0.6)']) : L.rad(c, px - 20 * s, py - 40 * s, 90 * s, ['#ffffff', '#b8d0d8', '#6a8a94']); c.fill(); if (kind === 'farm') L.glow(c, px, py - 20 * s, 70 * s, '#9aff9a', 0.4); else L.glow(c, px, py - 10 * s, 50 * s, '#ffd08a', 0.35); }
    if (kind === 'mine') { c.fillStyle = '#4a3a30'; c.fillRect(px - 10 * s, py - 90 * s, 20 * s, 90 * s); c.fillStyle = '#d8a842'; c.fillRect(px - 30 * s, py - 30 * s, 60 * s, 30 * s); }
    if (kind === 'water') { c.fillStyle = L.lin(c, px - 30 * s, 0, px + 30 * s, 0, ['#e8f4ff', '#7a9ab8']); c.beginPath(); c.roundRect(px - 30 * s, py - 70 * s, 60 * s, 70 * s, 10 * s); c.fill(); }
    if (kind === 'solar') { c.save(); c.translate(px, py - 20 * s); c.transform(1, 0, -0.4, 0.5, 0, 0); c.fillStyle = '#3a6ad8'; c.fillRect(-60 * s, -40 * s, 120 * s, 80 * s); c.restore(); }
  }
  // the orbital launch from the central pad
  const [lx, ly, ld] = cam.P([0, 0.45, 0]), ls = cam.scale(ld) * 0.01;
  groundSmoke(c, r, lx, ly + 10, 260, { light: '#fff0e6', dark: '#9a8a9a' });
  const rx = lx + 10, ry = ly - 300;
  smokeColumn(c, r, lx, ly - 20, 50, 200, { light: '#fff4ec', dark: '#a898a8', a: 0.8, spread: 0.6 });
  L.flame(c, rx, ry + 150, Math.PI / 2, 220, 26);
  L.glow(c, rx, ry + 170, 140, '#ffcf7a', 0.8);
  at(c, rx, ry, 0, 0.62, c => rocket(c, r, { w: 90, top: 250, bot: 230, body: '#f4f1ea', stripes: [[-60, -30, '#e86a4a'], [100, 120, '#2a2f3a']], fins: '#e86a4a', nose: '#e86a4a' }));
  L.sparks(c, r, 50, { y: 0, h: 400, color: '#ffe0c0', size: [0.8, 2], glow: 3, a: 0.6 });
  L.finish(c, r, { bloom: 0.45, vignette: 0.5, grain: 5 });
};

// ───────────────────────── Starball ─────────────────────────
ART['starball'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#05030f', '#140830', '#1d0a3a']));
  L.nebula(c, r, 14, { colors: ['#7a3cff', '#ff4fa8', '#2a7aff'], a: 0.12 });
  L.stars(c, r, 300);
  // table in perspective
  const T = [[430, 40], [850, 40], [1200, 820], [80, 820]];
  c.save(); c.beginPath(); L.poly(c, T); c.clip();
  c.fillStyle = L.lin(c, 0, 40, 0, 820, ['#1a0a40', '#2a0f5a', '#120626']); c.fillRect(0, 0, W, H);
  L.nebula(c, r, 10, { x: 200, y: 60, w: 900, h: 700, colors: ['#ff4fa8', '#7a3cff', '#36d0ff'], a: 0.16 });
  L.stars(c, r, 200, { x: 100, y: 40, w: 1100, h: 780 });
  const P = (u, v) => { const y = L.lerp(40, 820, Math.pow(v, 1.25)), xl = L.lerp(430, 80, Math.pow(v, 1.25)), xr = L.lerp(850, 1200, Math.pow(v, 1.25)); return [L.lerp(xl, xr, u), y]; };
  c.strokeStyle = 'rgba(160,120,255,0.18)'; c.lineWidth = 1;
  for (let u = 0; u <= 1.001; u += 0.1) { const a = P(u, 0), b = P(u, 1); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  for (let v = 0; v <= 1.001; v += 0.1) { const a = P(0, v), b = P(1, v); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  // lit lane arrows
  for (const [u, col] of [[0.18, '#ffd34a'], [0.5, '#36d0ff'], [0.82, '#ff4fa8']]) for (let k = 0; k < 4; k++) { const v = 0.36 + k * 0.08, [x, y] = P(u, v), s = 0.6 + v; c.save(); c.translate(x, y); c.scale(s, s * 0.7); c.beginPath(); L.poly(c, [[0, -20], [22, 4], [10, 4], [0, -6], [-10, 4], [-22, 4]]); c.fillStyle = L.rgba(col, k < 3 ? 0.95 : 0.3); c.shadowColor = col; c.shadowBlur = 16; c.fill(); c.restore(); }
  c.restore();
  // chrome rails
  c.save(); c.lineWidth = 14; c.lineCap = 'round'; c.strokeStyle = L.lin(c, 0, 0, W, 0, ['#5a5a7a', '#e8e8ff', '#7a7a9a', '#e8e8ff', '#5a5a7a']);
  c.beginPath(); c.moveTo(80, 820); c.lineTo(430, 40); c.lineTo(850, 40); c.lineTo(1200, 820); c.stroke();
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,120,220,0.8)'; c.shadowColor = '#ff4fa8'; c.shadowBlur = 20; c.beginPath(); c.moveTo(96, 812); c.lineTo(440, 52); c.lineTo(840, 52); c.lineTo(1184, 812); c.stroke(); c.restore();
  // planet bumpers
  const bump = (x, y, rad, base, ringCol) => {
    L.glow(c, x, y, rad * 2.6, ringCol, 0.55);
    c.save(); c.translate(x, y + rad * 0.55); c.scale(1, 0.32); c.beginPath(); c.arc(0, 0, rad * 1.25, 0, TAU); c.fillStyle = L.rgba(ringCol, 0.35); c.fill(); c.lineWidth = 6; c.strokeStyle = L.shade(ringCol, 0.4); c.shadowColor = ringCol; c.shadowBlur = 20; c.stroke(); c.restore();
    L.sphere(c, x, y, rad, { base, spec: 0.45, atmos: ringCol, atmosA: 0.6, detail: (c, px, py, pr) => { for (let k = -4; k < 4; k++) { c.fillStyle = k % 2 ? 'rgba(255,255,255,0.18)' : 'rgba(0,0,0,0.15)'; c.fillRect(px - pr, py + k * pr / 4, pr * 2, pr / 7); } } });
    c.save(); c.translate(x, y); c.rotate(-0.35); c.scale(1, 0.26); c.beginPath(); c.arc(0, 0, rad * 1.7, Math.PI, TAU); c.lineWidth = 10; c.strokeStyle = L.rgba(L.shade(ringCol, 0.5), 0.9); c.stroke(); c.restore();
  };
  bump(520, 250, 62, '#ff6a9a', '#ff4fa8'); bump(780, 230, 54, '#5ab8ff', '#36d0ff'); bump(650, 390, 74, '#ffb84a', '#ffd34a');
  // slingshots + flippers
  for (const s of [-1, 1]) {
    const bx = 640 + s * 330;
    c.beginPath(); L.poly(c, [[bx, 520], [bx + s * 10, 700], [bx - s * 110, 690]]); c.fillStyle = L.lin(c, bx, 520, bx, 700, ['#ff7ad1', '#7a2a8a']); c.fill(); c.lineWidth = 5; c.strokeStyle = '#ffd0f0'; c.shadowColor = '#ff4fa8'; c.shadowBlur = 20; c.stroke(); c.shadowBlur = 0;
    at(c, 640 + s * 230, 745, s > 0 ? Math.PI + 0.42 : -0.42, 1, c => { c.beginPath(); c.moveTo(0, -22); c.lineTo(170, -8); c.arc(170, 0, 8, -Math.PI / 2, Math.PI / 2); c.lineTo(0, 22); c.arc(0, 0, 22, Math.PI / 2, -Math.PI / 2); c.fillStyle = L.lin(c, 0, -22, 0, 22, ['#ffffff', '#d0c8ff', '#6a5aa8']); c.fill(); c.lineWidth = 4; c.strokeStyle = '#36d0ff'; c.shadowColor = '#36d0ff'; c.shadowBlur = 18; c.stroke(); });
  }
  L.eglow(c, 640, 810, 90, 30, '#ff2a4a', 0.6);
  // the ball, streaking up the middle
  const bx = 690, by = 540;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  c.strokeStyle = L.lin(c, 600, 760, bx, by, ['rgba(120,200,255,0)', 'rgba(200,240,255,0.8)']); c.lineWidth = 34; c.filter = 'blur(8px)'; c.beginPath(); c.moveTo(560, 790); c.quadraticCurveTo(600, 650, bx, by); c.stroke(); c.restore();
  L.glow(c, bx, by, 110, '#bfe6ff', 0.7);
  L.sphere(c, bx, by, 30, { base: '#b8c0d8', dark: '#1a1a2a', spec: 1, detail: (c, x, y, rad) => { c.fillStyle = L.lin(c, 0, y - rad, 0, y + rad, ['#ffffff', '#8a90b0', '#ff8ad0', '#2a1a4a']); c.fillRect(x - rad, y - rad, rad * 2, rad * 2); } });
  burst(c, r, 662, 450, 50, ['#ffd34a', '#ffffff', '#ffb84a'], { rays: 10, sparks: 30 });
  L.sparks(c, r, 60, { color: '#ffd0f0', size: [0.8, 2], glow: 3, a: 0.6 });
  L.finish(c, r, { bloom: 0.6, vignette: 0.55, grain: 5, saturate: 1.12 });
};
const burst = (...a) => L.burst(...a);
})();
