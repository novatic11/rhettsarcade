/* eslint-disable */
(() => {
const { W, H, TAU } = L;
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };

// ───────────────────────── Rustbound 2: Helios ─────────────────────────
ART['rustbound-2-helios'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, W, H, ['#1a0e06', '#0a0a14', '#04060e']));
  L.nebula(c, r, 12, { colors: ['#ff8a3a', '#7a3cc8', '#2a6ad8'], a: 0.08, x: 300, w: 980 });
  L.stars(c, r, 360);
  // Helios
  const sx = 150, sy = 140, sr = 230;
  L.glow(c, sx, sy, 900, '#ff9a3a', 0.55); L.glow(c, sx, sy, 520, '#ffcf6a', 0.6);
  L.rays(c, r, sx, sy, 40, { color: '#ffd08a', a: 0.12, len: 1400, width: [0.005, 0.03] });
  L.sphere(c, sx, sy, sr, { base: '#ffd768', dark: '#e2581a', light: [0.15, 0.2], terminator: 1.25, spec: 0.9, detail: (c, x, y, rad) => {
    c.save(); c.filter = 'blur(5px)'; c.globalCompositeOperation = 'lighter';
    for (let k = 0; k < 420; k++) { c.fillStyle = L.rgba('#fff2c0', r.range(0.08, 0.22)); c.beginPath(); c.arc(x + r.range(-rad, rad), y + r.range(-rad, rad), r.range(3, 11), 0, TAU); c.fill(); }
    c.globalCompositeOperation = 'multiply';
    for (let k = 0; k < 60; k++) { c.fillStyle = L.rgba('#f0a040', r.range(0.25, 0.5)); c.beginPath(); c.ellipse(x + r.range(-rad, rad), y + r.range(-rad, rad), r.range(20, 60), r.range(6, 16), r.range(0, TAU), 0, TAU); c.fill(); }
    c.filter = 'blur(2px)';
    for (const [dx, dy, s] of [[0.25, 0.45, 16], [0.38, 0.38, 9], [-0.1, 0.62, 11]]) { c.fillStyle = 'rgba(200,90,20,0.8)'; c.beginPath(); c.arc(x + dx * rad, y + dy * rad, s * 1.8, 0, TAU); c.fill(); c.fillStyle = 'rgba(90,30,10,0.9)'; c.beginPath(); c.arc(x + dx * rad, y + dy * rad, s, 0, TAU); c.fill(); }
    c.restore();
  } });
  for (let k = 0; k < 7; k++) { const a = r.range(-0.3, 1.9), x0 = sx + Math.cos(a) * sr * 0.97, y0 = sy + Math.sin(a) * sr * 0.97; L.flame(c, x0, y0, a + r.range(-0.3, 0.3), r.range(50, 130), r.range(10, 22), { outer: '#ff3a12', mid: '#ff9a3a', core: '#ffe8b0', a: 0.75 }); }
  L.eglow(c, sx, sy, 1300, 14, '#ffe8c0', 0.55);
  for (const [k, s, col] of [[0.35, 40, '#7ad8ff'], [0.5, 18, '#ffb36a'], [0.72, 70, '#8a7aff'], [0.9, 28, '#7affd8']]) L.glow(c, L.lerp(sx, 1200, k), L.lerp(sy, 760, k), s, col, 0.25);
  // moon
  L.sphere(c, 1140, 190, 46, { base: '#b8b0a8', light: [-0.9, -0.4], detail: (c, x, y, rad) => { for (let k = 0; k < 8; k++) { c.fillStyle = 'rgba(70,60,60,0.35)'; c.beginPath(); c.arc(x + r.range(-rad, rad), y + r.range(-rad, rad), r.range(3, 9), 0, TAU); c.fill(); } } });
  // planet with an outpost on the night side
  const px = 1020, py = 1060, pr = 560;
  c.save(); c.setLineDash([4, 12]); c.strokeStyle = 'rgba(160,220,255,0.55)'; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, pr + 150, pr + 60, -0.3, Math.PI * 1.0, Math.PI * 1.7); c.stroke(); c.restore();
  L.sphere(c, px, py, pr, { base: '#c8744a', dark: '#07040a', light: [-0.95, -0.3], terminator: 0.62, atmos: '#ffb88a', atmosA: 0.6, detail: (c, x, y, rad) => { c.save(); c.filter = 'blur(7px)'; for (let k = 0; k < 70; k++) { c.fillStyle = L.rgba(r.pick(['#8a4a2a', '#e8a070', '#a8603a', '#5a7a7a']), r.range(0.2, 0.45)); c.beginPath(); c.ellipse(x + r.range(-rad, rad), y + r.range(-rad, 0), r.range(40, 200), r.range(6, 22), r.range(-0.15, 0.15), 0, TAU); c.fill(); } c.restore(); } });
  for (let k = 0; k < 70; k++) { const a = -Math.PI / 2 + r.range(0.05, 0.75), d = pr * r.range(0.9, 0.995); const x = px + Math.cos(a) * d, y = py + Math.sin(a) * d; if (x > W) continue; L.glow(c, x, y, r.range(3, 8), '#ffcf7a', 0.9); }
  L.glow(c, px + 150, py - pr + 30, 50, '#ffcf7a', 0.6);
  // the rocket on its burn
  const rx = 620, ry = 380, ra = 2.05;
  const nx = rx - Math.sin(ra) * 175, ny = ry + Math.cos(ra) * 175;
  L.glow(c, nx, ny, 200, '#7ab8ff', 0.6);
  L.flame(c, nx, ny, ra + Math.PI / 2, 320, 40, { outer: '#3a8aff', mid: '#bfe6ff', core: '#ffffff' });
  at(c, rx, ry, ra, 0.85, c => L.rocket(c, r, { w: 96, top: 230, bot: 190, plates: (c2, hw, top, bot) => { for (let y = -top; y < bot; y += 32) for (let x = -hw; x < hw; x += 32) { c2.fillStyle = r.pick(['#b8673a', '#9a4f2c', '#8a8f86', '#c98352', '#6a7a7a']); c2.fillRect(x, y, 32, 32); c2.fillStyle = 'rgba(30,12,4,0.5)'; c2.fillRect(x, y, 32, 2); } }, fins: '#5a6a6a', nose: '#c4d1b4', window: true }));
  for (const [ox, oy, a] of [[-60, -120, -0.6], [64, -110, 0.9]]) { const p = [rx + Math.cos(ra) * ox - Math.sin(ra) * oy, ry + Math.sin(ra) * ox + Math.cos(ra) * oy]; L.smoke(c, r, [[p[0], p[1]], [p[0] + Math.cos(ra + a) * 50, p[1] + Math.sin(ra + a) * 50]], { size: [4, 14], light: '#ffffff', dark: '#8a9ab8', a: 0.5 }); }
  L.finish(c, r, { bloom: 0.55, vignette: 0.55, grain: 5 });
};

// ───────────────────────── Rustbound 2 (colonies) ─────────────────────────
ART['rustbound-2-colonies'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, W, H, ['#160b10', '#0b0d1c', '#05060f']));
  L.nebula(c, r, 14, { colors: ['#ff7a3a', '#8a3cc8', '#2a5ad8'], a: 0.08, x: 200, w: 1080, h: 460 });
  L.stars(c, r, 360, { h: 480 });
  // Helios, top left
  const sx = 40, sy = 40;
  L.glow(c, sx, sy, 640, '#ff9a3a', 0.45); L.glow(c, sx, sy, 240, '#ffe2a0', 0.7);
  L.rays(c, r, sx, sy, 30, { color: '#ffd08a', a: 0.08, len: 1200, a0: -0.1, a1: 1.7, width: [0.004, 0.022] });
  L.sphere(c, sx, sy, 58, { base: '#fff0b8', dark: '#ffb04a', light: [0.2, 0.3], terminator: 1.6 });
  // Brontes and its moons, top right
  const bx = 1150, by = 170, br = 150;
  L.sphere(c, bx, by, br, { base: '#d8a46a', dark: '#140a10', light: [-0.85, -0.35], terminator: 0.75, atmos: '#ffc890', atmosA: 0.35, detail: (c, x, y, rad) => {
    for (let k = -12; k < 12; k++) { c.fillStyle = r.pick(['rgba(150,80,40,0.35)', 'rgba(255,225,180,0.3)', 'rgba(190,110,60,0.3)', 'rgba(110,60,40,0.3)']); c.fillRect(x - rad, y + k * rad / 12 + Math.sin(k * 1.7) * 5, rad * 2, rad / 16 + (k % 3) * 4); }
    c.fillStyle = 'rgba(160,60,30,0.55)'; c.beginPath(); c.ellipse(x - rad * 0.25, y + rad * 0.32, rad * 0.18, rad * 0.08, 0, 0, TAU); c.fill();
  } });
  L.sphere(c, 960, 90, 32, { base: '#cfe8f6', dark: '#0e1a2a', light: [-0.9, -0.1], terminator: 0.8, atmos: '#9fe4ff', atmosA: 0.45, detail: (c, x, y, rad) => { for (let k = 0; k < 10; k++) { c.strokeStyle = 'rgba(70,120,160,0.55)'; c.lineWidth = 1.5; c.beginPath(); const a = r.range(0, TAU); c.moveTo(x + Math.cos(a) * rad * 0.2, y + Math.sin(a) * rad * 0.2); c.lineTo(x + Math.cos(a + 0.4) * rad, y + Math.sin(a + 0.4) * rad); c.stroke(); } } });
  L.sphere(c, 1225, 360, 26, { base: '#3a2420', dark: '#080404', light: [-0.9, -0.2], terminator: 0.8, detail: (c, x, y, rad) => { for (let k = 0; k < 6; k++) L.glow(c, x + r.range(-rad, rad * 0.5), y + r.range(-rad, rad), r.range(3, 7), '#ff6a2a', 0.9); } });
  // Shard: a lumpy metal moonlet with an outpost light
  const shx = 800, shy = 120;
  c.save(); c.beginPath(); L.blob(c, Array.from({ length: 9 }, (_, i) => { const a = i / 9 * TAU, rr = 30 * r.range(0.75, 1.15); return [shx + Math.cos(a) * rr * 1.2, shy + Math.sin(a) * rr]; })); c.clip();
  c.fillStyle = L.rad(c, shx - 20, shy - 14, 64, ['#b4a9c4', '#6d6478', '#241f2a']); c.fillRect(shx - 60, shy - 50, 120, 100);
  for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(30,25,40,0.5)'; c.beginPath(); c.arc(shx + r.range(-28, 28), shy + r.range(-18, 18), r.range(3, 7), 0, TAU); c.fill(); }
  c.restore(); L.glow(c, shx + 8, shy - 4, 9, '#ffcf7a', 1);
  // Cinder: its curved surface fills the bottom of the picture
  const px = 640, py = 2000, pr = 1440;
  c.save(); c.globalCompositeOperation = 'lighter'; c.beginPath(); c.arc(px, py, pr + 70, 0, TAU); c.fillStyle = L.rad(c, px, py, pr + 70, [[0.955, 'rgba(255,150,100,0.5)'], [0.978, 'rgba(255,170,120,0.18)'], [1, 'rgba(255,150,100,0)']]); c.fill(); c.restore();
  L.sphere(c, px, py, pr, { base: '#c0603e', dark: '#1a0a08', light: [-0.45, -0.95], terminator: 0.6, detail: (c, x, y, rad) => {
    c.save(); c.filter = 'blur(6px)';
    for (let k = 0; k < 170; k++) { const a = -Math.PI / 2 + r.range(-0.5, 0.5), d = rad * r.range(0.86, 0.998); c.fillStyle = L.rgba(r.pick(['#8a3e26', '#e08e62', '#a84e32', '#d07a52', '#6a2e22']), r.range(0.25, 0.55)); c.beginPath(); c.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, r.range(30, 140), r.range(5, 18), a + Math.PI / 2, 0, TAU); c.fill(); }
    c.restore();
    for (let k = 0; k < 26; k++) { const a = -Math.PI / 2 + r.range(-0.46, 0.46), d = rad * r.range(0.88, 0.99), cx = x + Math.cos(a) * d, cy = y + Math.sin(a) * d, s = r.range(10, 40); c.fillStyle = 'rgba(70,24,16,0.5)'; c.beginPath(); c.ellipse(cx, cy, s, s * 0.32, a + Math.PI / 2, 0, TAU); c.fill(); c.fillStyle = 'rgba(240,150,100,0.35)'; c.beginPath(); c.ellipse(cx, cy - s * 0.12, s * 0.8, s * 0.16, a + Math.PI / 2, Math.PI, TAU); c.fill(); }
  } });
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = 8; c.filter = 'blur(5px)'; c.strokeStyle = 'rgba(255,190,140,0.7)'; c.beginPath(); c.arc(px, py, pr + 3, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.2); c.stroke(); c.restore();
  // Things standing on the surface at angle th (0 = top of the planet).
  const onSurf = (th, sink, s, fn) => at(c, px + Math.sin(th) * (pr - sink), py - Math.cos(th) * (pr - sink), th, s, fn);
  const box = (c, x, y, w, h, col, rim = 0.22) => { c.fillStyle = L.lin(c, x, 0, x + w, 0, [L.shade(col, rim), col, L.shade(col, -0.45)]); c.fillRect(x, y, w, h); c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, y + h - 4, w, 4); c.fillStyle = 'rgba(255,255,255,0.18)'; c.fillRect(x, y, w, 3); };
  const lamp = (c, x, y, col = '#ffcf7a', s = 18) => { L.glow(c, x, y, s, col, 0.9); c.fillStyle = col; c.beginPath(); c.arc(x, y, 2.5, 0, TAU); c.fill(); };
  const S = 1.25;
  // teal ore deposits
  for (const th of [0.26, 0.3, -0.25, -0.29]) onSurf(th, 4, S, c => {
    L.glow(c, 0, -10, 70, '#5adcc0', 0.25);
    for (let k = 0; k < 7; k++) { const x = r.range(-50, 50), s = r.range(10, 24); c.beginPath(); L.poly(c, [[x - s * 0.6, 0], [x - s * 0.3, -s * 1.2], [x + s * 0.4, -s * 1.4], [x + s * 0.7, 0]]); c.fillStyle = L.lin(c, x - s, 0, x + s, 0, ['#9af0dc', '#3aa594', '#17584e']); c.fill(); }
  });
  // conveyors carrying crates and cables hugging the ground
  const belt = (th0, th1, col, lift, w) => { c.save(); c.lineCap = 'round'; c.strokeStyle = '#2a1a16'; c.lineWidth = w + 5; c.beginPath(); c.arc(px, py, pr + lift, -Math.PI / 2 + th0, -Math.PI / 2 + th1); c.stroke(); c.setLineDash([12, 9]); c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.arc(px, py, pr + lift, -Math.PI / 2 + th0, -Math.PI / 2 + th1); c.stroke(); c.restore(); };
  belt(0.1, 0.25, '#e7c24a', 5, 8); belt(0.03, 0.12, '#e7c24a', 5, 8); belt(-0.24, -0.1, '#e7c24a', 5, 8); belt(-0.38, -0.27, '#f7c967', 8, 3); belt(0.31, 0.4, '#f7c967', 8, 3);
  for (let k = 0; k < 16; k++) { const th = r.pick([r.range(0.04, 0.24), r.range(-0.23, -0.11)]); onSurf(th, -14, 1, c => { c.fillStyle = r.pick(['#c9cfca', '#84b5ac', '#e7a94c']); c.fillRect(-6, -7, 12, 9); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fillRect(-6, 0, 12, 2); }); }
  // solar fields on both flanks
  for (const th of [-0.43, -0.4, -0.37, 0.35, 0.38, 0.41]) onSurf(th, 2, S, c => {
    c.fillStyle = '#5a4a44'; c.fillRect(-3, -34, 6, 34);
    c.save(); c.translate(0, -36); c.rotate(-0.3); c.fillStyle = L.lin(c, -40, 0, 40, 0, ['#3a6aa8', '#1c3260', '#16264a']); c.fillRect(-40, -8, 80, 16);
    c.strokeStyle = 'rgba(190,220,255,0.45)'; c.lineWidth = 1; for (let i = -40; i <= 40; i += 16) { c.beginPath(); c.moveTo(i, -8); c.lineTo(i, 8); c.stroke(); } c.restore();
    lamp(c, 0, -6, '#8affc8', 10);
  });
  // drill derricks on the ore
  for (const th of [-0.27, 0.28]) onSurf(th, 0, S, c => {
    c.strokeStyle = '#8a3e22'; c.lineWidth = 4; c.beginPath();
    for (let y = 0; y > -140; y -= 25) { const w0 = 26 - (-y) * 0.1, w1 = 26 - (-y + 25) * 0.1; c.moveTo(-w0, y); c.lineTo(w1, y - 25); c.moveTo(w0, y); c.lineTo(-w1, y - 25); }
    c.moveTo(-26, 0); c.lineTo(-12, -140); c.moveTo(26, 0); c.lineTo(12, -140); c.stroke();
    box(c, -34, -26, 68, 26, '#8a8f86'); c.fillStyle = '#d88a3a'; c.fillRect(-14, -160, 28, 22); lamp(c, 0, -166, '#ff5a3a', 22);
  });
  // refinery with a glowing furnace, and a fabricator dome
  onSurf(0.09, 0, S, c => {
    box(c, -60, -70, 120, 70, '#7a6256'); c.fillStyle = '#5a4a44'; c.fillRect(26, -140, 20, 72); c.fillStyle = '#c86a3a'; c.fillRect(26, -124, 20, 8);
    for (let k = 0; k < 3; k++) { c.fillStyle = '#ffc46a'; c.fillRect(-50 + k * 28, -52, 16, 13); L.glow(c, -42 + k * 28, -46, 22, '#ffb24a', 0.55); }
    L.smoke(c, r, [[36, -146], [44, -185], [70, -215]], { size: [7, 28], light: '#f0d4b8', dark: '#7a5a52', a: 0.5 });
  });
  onSurf(0.19, 0, S, c => {
    box(c, -56, -56, 112, 56, '#6b5a52'); c.beginPath(); c.arc(0, -56, 40, Math.PI, 0); c.fillStyle = L.lin(c, -40, 0, 40, 0, ['#c8ced2', '#6a7078']); c.fill();
    c.fillStyle = '#e7a94c'; c.fillRect(-44, -36, 88, 9); lamp(c, -36, -12, '#8affc8', 12); lamp(c, 36, -12, '#8affc8', 12);
  });
  // research lab with a dish
  onSurf(-0.17, 0, S, c => {
    box(c, -44, -48, 88, 48, '#e3d6c2', 0.1); c.fillStyle = '#4f8f8c'; c.fillRect(-44, -30, 88, 8);
    c.save(); c.translate(10, -60); c.rotate(-0.5); c.beginPath(); c.ellipse(0, 0, 26, 10, 0, 0, Math.PI); c.fillStyle = '#d8dde2'; c.fill(); c.restore();
    c.fillStyle = '#5a4a44'; c.fillRect(8, -60, 4, 14); lamp(c, 14, -74, '#7ad8ff', 14);
  });
  // the launchpad with its service tower, slightly left of centre
  const th0 = -0.06;
  onSurf(th0, 0, S, c => {
    c.beginPath(); L.poly(c, [[-112, 0], [-90, -24], [90, -24], [112, 0]]); c.fillStyle = L.lin(c, 0, -24, 0, 0, ['#d8cdb8', '#8a7e6c']); c.fill();
    c.fillStyle = '#e7c24a'; c.fillRect(-84, -26, 168, 4);
    c.strokeStyle = '#a8432c'; c.lineWidth = 5; c.beginPath();
    for (let y = -24; y > -264; y -= 24) { c.moveTo(-96, y); c.lineTo(-70, y - 24); c.moveTo(-70, y); c.lineTo(-96, y - 24); }
    c.moveTo(-96, -24); c.lineTo(-96, -264); c.moveTo(-70, -24); c.lineTo(-70, -264); c.stroke();
    c.fillStyle = '#c0562f'; c.fillRect(-102, -278, 38, 16); lamp(c, -83, -286, '#ff4a2a', 24);
    lamp(c, -104, -30); lamp(c, 104, -30);
  });
  // the rocket clearing the tower
  const bxp = px + Math.sin(th0) * pr, byp = py - Math.cos(th0) * pr;
  const rx = bxp + 6, ry = byp - 290;
  L.glow(c, bxp, byp - 20, 260, '#ffb04a', 0.55);
  L.smoke(c, r, [[bxp - 10, byp - 18], [bxp - 90, byp - 22], [bxp - 190, byp - 30]], { size: [18, 56], light: '#ffe6cc', dark: '#7a4a3a', a: 0.8, lightDir: [0.2, -0.9] });
  L.smoke(c, r, [[bxp + 10, byp - 18], [bxp + 90, byp - 26], [bxp + 180, byp - 40]], { size: [18, 56], light: '#ffe6cc', dark: '#7a4a3a', a: 0.8, lightDir: [-0.2, -0.9] });
  L.flame(c, rx - Math.sin(th0) * 120, ry + 120, Math.PI / 2 + th0, 220, 26, { outer: '#ff5a1a', mid: '#ffcf5a' });
  L.glow(c, rx, ry + 160, 110, '#ffcf7a', 0.85);
  at(c, rx, ry, th0 * 0.5, 0.56, c => L.rocket(c, r, { w: 92, top: 240, bot: 190, body: '#efe4d0', stripes: [[-60, -40, '#bd5a3a'], [20, 34, '#2f4a63'], [110, 124, '#bd5a3a']], fins: '#b5533a', nose: '#bd5a3a', window: true }));
  // the planned flight to Shard
  c.save(); c.setLineDash([3, 11]); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,220,150,0.75)'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx + 4, ry - 150); c.bezierCurveTo(rx + 30, ry - 250, shx - 200, shy + 40, shx - 44, shy + 8); c.stroke(); c.restore();
  L.sparks(c, r, 50, { x: bxp - 200, y: byp - 120, w: 400, h: 120, color: '#ffb35a', size: [1, 2.4], len: 6, dir: -1.3 });
  L.finish(c, r, { bloom: 0.45, vignette: 0.5, grain: 5 });
};

// ───────────────────────── The Undercroft II ─────────────────────────
ART['the-undercroft-2'] = (c, r) => {
  // crypt wall of stone blocks
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#160f24', '#0e0a18', '#07050b']));
  for (let row = 0, y = 0; y < 660; row++, y += 46) for (let x = -(row % 2) * 44; x < W; x += 88) { c.fillStyle = L.shade('#21182e', r.range(-0.3, 0.06)); c.fillRect(x + 2, y + 2, 84, 42); }
  const wx = 690, wy = 300, wr = 250;
  L.glow(c, wx, wy, 820, '#ffcf9a', 0.3); L.glow(c, wx, wy, 520, '#b884ff', 0.32);
  // rose window: jewel glass, lit from behind
  const glass = ['#b3122c', '#1b3fc0', '#e39a1c', '#14904c', '#6c1cb4', '#cf5418'];
  c.save(); c.beginPath(); c.arc(wx, wy, wr, 0, TAU); c.clip();
  c.fillStyle = '#120a14'; c.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
  const rings = [[0, 0.3, 6, 0], [0.3, 0.62, 12, 0.26], [0.62, 1, 24, 0.13]];
  rings.forEach(([a, b, n, off], ri) => { for (let k = 0; k < n; k++) { const a0 = k / n * TAU + off, a1 = (k + 1) / n * TAU + off; c.beginPath(); c.arc(wx, wy, b * wr, a0, a1); c.arc(wx, wy, a * wr, a1, a0, true); c.closePath(); c.fillStyle = L.shade(glass[(k * (ri + 1) + ri * 2) % glass.length], r.range(-0.2, 0.22)); c.fill(); } });
  c.globalCompositeOperation = 'lighter';
  c.fillStyle = L.rad(c, wx - 30, wy - 40, wr * 1.1, [[0, 'rgba(255,240,210,0.75)'], [0.35, 'rgba(255,220,170,0.3)'], [1, 'rgba(255,200,150,0)']]); c.fillRect(wx - wr, wy - wr, wr * 2, wr * 2);
  c.globalCompositeOperation = 'source-over';
  c.strokeStyle = '#0c070e'; c.lineWidth = 6;
  for (const [a, b, n, off] of rings) for (let k = 0; k < n; k++) { const t = k / n * TAU + off; c.beginPath(); c.moveTo(wx + Math.cos(t) * a * wr, wy + Math.sin(t) * a * wr); c.lineTo(wx + Math.cos(t) * b * wr, wy + Math.sin(t) * b * wr); c.stroke(); }
  for (let k = 0; k < 40; k++) { const t = r() * TAU, d = r.range(0.05, 0.98) * wr; c.lineWidth = 3; c.beginPath(); c.moveTo(wx + Math.cos(t) * d, wy + Math.sin(t) * d); c.lineTo(wx + Math.cos(t + 0.08) * d, wy + Math.sin(t + 0.08) * d); c.stroke(); }
  c.restore();
  const stone = L.lin(c, wx - wr, wy - wr, wx + wr, wy + wr, ['#4a3c58', '#2a2034', '#3a2e46']);
  c.strokeStyle = stone; c.lineWidth = 14;
  for (const k of [0.3, 0.62]) { c.beginPath(); c.arc(wx, wy, k * wr, 0, TAU); c.stroke(); }
  for (let k = 0; k < 12; k++) { const t = k / 12 * TAU + 0.26; c.beginPath(); c.moveTo(wx + Math.cos(t) * 0.3 * wr, wy + Math.sin(t) * 0.3 * wr); c.lineTo(wx + Math.cos(t) * wr, wy + Math.sin(t) * wr); c.stroke(); }
  for (let k = 0; k < 12; k++) { const t = k / 12 * TAU + 0.52, d = 0.81 * wr; c.lineWidth = 9; c.beginPath(); c.arc(wx + Math.cos(t) * d, wy + Math.sin(t) * d, 0.13 * wr, 0, TAU); c.stroke(); }
  c.lineWidth = 34; c.beginPath(); c.arc(wx, wy, wr + 15, 0, TAU); c.stroke();
  c.lineWidth = 3; c.strokeStyle = 'rgba(255,214,160,0.35)'; c.beginPath(); c.arc(wx, wy, wr + 31, Math.PI * 0.9, Math.PI * 1.6); c.stroke();
  L.glow(c, wx - 20, wy - 30, 260, '#fff0d0', 0.28);
  // coloured shafts falling to the floor
  const shafts = [['#ff3050', -150, -30], ['#4a7cff', -70, 40], ['#ffc43a', 10, 80], ['#3ae08a', 90, 30], ['#b24aff', 160, -20]];
  for (const [col, dx, dy] of shafts) L.cone(c, wx + dx * 0.9, wy + dy, wx + dx * 2.2 - 160, 820, 26, 120, col, 0.2, 22);
  L.sparks(c, r, 140, { x: 260, y: 300, w: 700, h: 420, color: '#ffe0b0', size: [0.6, 1.6], glow: 2, a: 0.55 });
  // floor
  c.fillStyle = L.lin(c, 0, 640, 0, H, ['#16101e', '#07050a']); c.fillRect(0, 640, W, H - 640);
  c.strokeStyle = 'rgba(150,120,190,0.14)'; c.lineWidth = 2;
  for (let k = 1; k < 8; k++) { const y = 640 + k * k * 3.4; c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  for (let k = -12; k <= 12; k++) { c.beginPath(); c.moveTo(wx + k * 40, 640); c.lineTo(wx + k * 260, H); c.stroke(); }
  for (const [col, dx] of shafts) L.eglow(c, wx + dx * 2.2 - 160, 742, 150, 28, col, 0.3);
  // foreground pillar on the left
  c.fillStyle = L.lin(c, 0, 0, 130, 0, ['#05040a', '#120c1c', '#08060e']); c.fillRect(0, 0, 120, H);
  c.fillStyle = 'rgba(200,160,255,0.25)'; c.fillRect(116, 0, 3, H);
  c.fillStyle = '#0a0812'; c.fillRect(0, 610, 150, 40); c.fillRect(0, 80, 150, 34);
  // lanterns = grapple points
  const lantern = (x, y, s = 1) => {
    c.strokeStyle = '#2a2018'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - 30 * s); c.stroke();
    L.glow(c, x, y, 120 * s, '#ffbe4a', 0.55);
    c.fillStyle = '#1a120c'; c.beginPath(); L.poly(c, [[x - 20 * s, y - 20 * s], [x + 20 * s, y - 20 * s], [x + 8 * s, y - 32 * s], [x - 8 * s, y - 32 * s]]); c.fill();
    c.fillStyle = L.rad(c, x, y, 26 * s, ['#fff8d8', '#ffbe3a', '#9a4a0a']); c.fillRect(x - 15 * s, y - 20 * s, 30 * s, 40 * s);
    c.strokeStyle = '#1a120c'; c.lineWidth = 3 * s; c.strokeRect(x - 15 * s, y - 20 * s, 30 * s, 40 * s); c.beginPath(); c.moveTo(x, y - 20 * s); c.lineTo(x, y + 20 * s); c.stroke();
    c.fillStyle = '#1a120c'; c.fillRect(x - 19 * s, y + 20 * s, 38 * s, 6 * s);
  };
  const anchor = [360, 150];
  lantern(...anchor); lantern(1040, 120, 0.9); lantern(230, 430, 0.8);
  // wraiths
  const wraith = (x, y, s, flip = 1) => {
    c.save(); c.translate(x, y); c.scale(s * flip, s);
    L.glow(c, 0, 0, 120, '#5affd0', 0.25);
    const body = c2 => L.blob(c2, [[0, -70], [40, -40], [46, 20], [70, 70], [30, 50], [10, 90], [-14, 50], [-50, 80], [-40, 10], [-36, -40]]);
    L.shape(c, body, L.lin(c, 0, -70, 0, 90, ['rgba(160,255,230,0.75)', 'rgba(60,200,170,0.35)', 'rgba(20,120,110,0)']), { rim: [-6, 4, '#e8fff8', 0.6, 2] });
    c.fillStyle = '#04120e'; c.beginPath(); c.ellipse(2, -28, 26, 30, 0, 0, TAU); c.fill();
    for (const ex of [-9, 12]) { L.glow(c, ex, -30, 14, '#7affd8', 1); c.fillStyle = '#e8fffa'; c.beginPath(); c.arc(ex, -30, 3, 0, TAU); c.fill(); }
    c.restore();
  };
  wraith(950, 500, 0.9, -1); wraith(420, 560, 0.7); wraith(1010, 270, 0.6, -1);
  // the warden
  c.save(); c.translate(1110, 812);
  L.glow(c, 0, -420, 360, '#ff2a4a', 0.22);
  const wbody = c2 => { L.poly(c2, [[-230, 0], [-205, -190], [-175, -300], [-215, -330], [-200, -380], [-125, -405], [-62, -412], [62, -412], [125, -405], [200, -380], [215, -330], [175, -300], [205, -190], [230, 0]]); };
  const helm = c2 => { L.poly(c2, [[-60, -402], [-64, -470], [-42, -514], [0, -530], [42, -514], [64, -470], [60, -402]]); };
  const horn = (c2, s) => { c2.moveTo(s * 52, -478); c2.quadraticCurveTo(s * 150, -500, s * 160, -610); c2.quadraticCurveTo(s * 115, -530, s * 44, -506); c2.closePath(); };
  const all = c2 => { wbody(c2); helm(c2); horn(c2, -1); horn(c2, 1); };
  L.shape(c, all, '#08060d', { rim: [10, 6, '#b47aff', 0.85, 2] });
  L.crescent(c, all, -10, 6, '#ff4a6a', 0.35, 3);
  c.fillStyle = 'rgba(140,100,200,0.2)'; for (const y of [-380, -330]) { c.beginPath(); c.ellipse(-150, y + 20, 60, 14, -0.2, 0, TAU); c.ellipse(150, y + 20, 60, 14, 0.2, 0, TAU); c.fill(); }
  L.glow(c, 0, -466, 70, '#ff2a40', 0.9); c.fillStyle = '#ffd0d8'; c.fillRect(-36, -469, 72, 6); c.fillRect(-3, -469, 6, 30);
  // greatsword planted in front
  c.beginPath(); L.poly(c, [[-22, -320], [22, -320], [16, 0], [0, 30], [-16, 0]]); c.fillStyle = L.lin(c, -22, 0, 22, 0, ['#c8c4d8', '#5a5670', '#2a2838']); c.fill();
  c.strokeStyle = 'rgba(220,200,255,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -310); c.lineTo(0, 10); c.stroke();
  for (let k = 0; k < 6; k++) L.glow(c, 0, -280 + k * 46, 14, '#c07aff', 0.8);
  c.fillStyle = '#2a2234'; c.fillRect(-80, -334, 160, 18); c.fillStyle = '#1a1424'; c.fillRect(-9, -392, 18, 60);
  c.beginPath(); c.arc(0, -400, 16, 0, TAU); c.fillStyle = '#3a2e48'; c.fill(); L.glow(c, 0, -400, 26, '#ff2a40', 0.8);
  for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * 20, -372, 26, 20, 0, 0, TAU); c.fillStyle = '#100c16'; c.fill(); }
  c.restore();
  // the pilgrim, swinging on the golden chain, silhouetted against the glass
  const hand = [575, 270], ang = Math.atan2(hand[1] - anchor[1], hand[0] - anchor[0]);
  const chain = (x0, y0, x1, y1) => { const n = Math.floor(Math.hypot(x1 - x0, y1 - y0) / 13), a = Math.atan2(y1 - y0, x1 - x0); c.save(); c.shadowColor = '#ffb83a'; c.shadowBlur = 14; for (let k = 0; k <= n; k++) { const t = k / n; c.save(); c.translate(L.lerp(x0, x1, t), L.lerp(y0, y1, t)); c.rotate(a); if (k % 2) c.scale(1, 0.35); c.beginPath(); c.ellipse(0, 0, 9, 5.5, 0, 0, TAU); c.strokeStyle = k % 2 ? '#a8701a' : '#ffd66a'; c.lineWidth = 3.4; c.stroke(); c.restore(); } c.restore(); };
  chain(anchor[0], anchor[1] + 20, hand[0], hand[1]);
  const R = Math.hypot(hand[0] - anchor[0], hand[1] - anchor[1]) + 120;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let k = 0; k < 18; k++) { c.strokeStyle = L.rgba('#ffd36a', 0.28 * (1 - k / 18)); c.lineWidth = 22 - k * 0.8; c.beginPath(); c.arc(anchor[0], anchor[1], R, ang + 0.05 + k * 0.03, ang + 0.08 + k * 0.03); c.stroke(); }
  c.restore();
  c.save(); c.translate(hand[0], hand[1]); c.rotate(ang - Math.PI / 2);
  L.glow(c, 0, 120, 190, '#ffe6b8', 0.35);
  const pil = c2 => {
    L.blob(c2, [[-62, 40], [-30, 30], [-4, 30], [24, 46], [28, 78], [10, 96], [-24, 94], [-40, 70]]);
    L.blob(c2, [[-32, 86], [24, 84], [44, 140], [36, 200], [12, 222], [-30, 206], [-80, 238], [-140, 226], [-96, 186], [-70, 128]]);
  };
  L.shape(c, pil, '#0a0711', { rim: [7, -5, '#ffd29a', 0.95, 1.5] });
  L.crescent(c, pil, -6, -4, '#c890ff', 0.6, 1.5);
  c.strokeStyle = '#0a0711'; c.lineCap = 'round'; c.lineWidth = 15; c.beginPath(); c.moveTo(14, 92); c.lineTo(4, 40); c.lineTo(0, 2); c.stroke();
  c.lineWidth = 17; c.beginPath(); c.moveTo(14, 206); c.lineTo(46, 244); c.lineTo(26, 286); c.moveTo(-12, 212); c.lineTo(-18, 262); c.lineTo(-52, 278); c.stroke();
  c.beginPath(); c.ellipse(-4, 64, 18, 21, 0, 0, TAU); c.fillStyle = '#020104'; c.fill();
  for (const ex of [-12, 4]) { L.glow(c, ex, 64, 12, '#ffd66a', 1); c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(ex, 64, 2.4, 0, TAU); c.fill(); }
  c.restore();
  const body = [hand[0] + Math.cos(ang) * 130, hand[1] + Math.sin(ang) * 130];
  // orbiting spectral blades, auto-firing
  for (let k = 0; k < 4; k++) {
    const a = k / 4 * TAU + 0.5, ox = body[0] + Math.cos(a) * 165, oy = body[1] + Math.sin(a) * 92;
    c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(150,215,255,0.45)'; c.lineWidth = 8; c.filter = 'blur(3px)'; c.beginPath(); c.ellipse(body[0], body[1], 165, 92, 0, a - 0.75, a); c.stroke(); c.restore();
    at(c, ox, oy, a + Math.PI, 1, c => { L.glow(c, 0, 0, 60, '#8ad0ff', 0.7); c.beginPath(); L.poly(c, [[0, -42], [9, -8], [4, 26], [-4, 26], [-9, -8]]); c.fillStyle = L.lin(c, -9, 0, 9, 0, ['#ffffff', '#a8e0ff', '#3a6ad8']); c.fill(); c.fillStyle = '#ffc24a'; c.fillRect(-13, 22, 26, 6); c.fillRect(-3, 28, 6, 14); });
  }
  // bolts striking the wraiths
  for (const [x1, y1] of [[950, 480], [1010, 255]]) { const x0 = body[0] + 150, y0 = body[1] - 10; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.shadowColor = '#8ad0ff'; c.shadowBlur = 22; c.strokeStyle = L.lin(c, x0, y0, x1, y1, [[0, 'rgba(160,220,255,0)'], [1, 'rgba(220,245,255,0.95)']]); c.lineWidth = 5; c.beginPath(); c.moveTo(L.lerp(x0, x1, 0.25), L.lerp(y0, y1, 0.25)); c.lineTo(L.lerp(x0, x1, 0.92), L.lerp(y0, y1, 0.92)); c.stroke(); c.restore(); }
  L.burst(c, r, 950, 478, 46, ['#a8e0ff', '#ffffff'], { rays: 10, sparks: 26 });
  // treasure chest on the floor
  c.save(); c.translate(300, 724);
  L.glow(c, 0, -30, 180, '#ffbe3a', 0.55); L.cone(c, 0, -40, -10, -300, 50, 130, '#ffd36a', 0.25, 14);
  c.beginPath(); L.poly(c, [[-78, -36], [78, -36], [92, -100], [-62, -118]]); c.fillStyle = L.lin(c, 0, -118, 0, -36, ['#6a3818', '#3a1c0a']); c.fill(); c.strokeStyle = '#e8b040'; c.lineWidth = 5; c.stroke();
  for (let k = 0; k < 14; k++) { L.glow(c, r.range(-60, 60), r.range(-60, -36), 14, '#ffd66a', 0.8); }
  c.beginPath(); c.roundRect(-82, -42, 164, 80, 8); c.fillStyle = L.lin(c, 0, -42, 0, 38, ['#8a4a22', '#30160a']); c.fill();
  c.fillStyle = '#e8b040'; c.fillRect(-82, -42, 164, 8); c.fillRect(-60, -42, 10, 80); c.fillRect(50, -42, 10, 80); c.fillRect(-11, -14, 22, 22);
  c.restore();
  L.sparks(c, r, 70, { color: '#ffd8a0', size: [0.7, 2], glow: 3, a: 0.45 });
  L.sparks(c, r, 40, { color: '#c8a0ff', size: [0.7, 1.8], glow: 3, a: 0.35 });
  L.finish(c, r, { bloom: 0.5, vignette: 0.62, grain: 5, saturate: 1.05 });
};
})();
