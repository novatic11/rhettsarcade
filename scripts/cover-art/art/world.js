/* eslint-disable */
(() => {
const { W, H, TAU } = L;
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };

// ── characters ──
function duck(c, x, y, s, { dir = 1, body = '#ffe27a', beak = '#ff9a2a', hat = null, look = [1, 0], lid = 0.35, rim = '#fff3c0', shadowCol = '#a86a10', tilt = 0, quack = false } = {}) {
  c.save(); c.translate(x, y); c.scale(s * dir, s); c.rotate(tilt);
  c.beginPath(); c.ellipse(0, 46, 66, 12, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.28)'; c.filter = 'blur(4px)'; c.fill(); c.filter = 'none';
  const bodyP = c2 => { c2.ellipse(0, 6, 62, 42, 0, 0, TAU); c2.moveTo(-50, -10); c2.quadraticCurveTo(-82, -34, -74, -2); c2.quadraticCurveTo(-66, 10, -50, 10); };
  L.shape(c, bodyP, L.lin(c, 0, -36, 0, 48, [L.shade(body, 0.35), body, L.shade(body, -0.35)]), { shadow: [10, -12, shadowCol, 0.45, 8], rim: [6, 6, rim, 0.8, 2] });
  L.shape(c, c2 => c2.ellipse(-8, 10, 34, 20, -0.25, 0, TAU), L.lin(c, 0, -10, 0, 30, [L.shade(body, 0.1), L.shade(body, -0.3)]), {});
  const headP = c2 => c2.arc(34, -48, 34, 0, TAU);
  L.shape(c, headP, L.rad(c, 24, -62, 50, [L.shade(body, 0.45), body, L.shade(body, -0.3)]), { shadow: [8, -8, shadowCol, 0.4, 6], rim: [6, 6, rim, 0.8, 2] });
  c.beginPath(); c.moveTo(58, -52); c.quadraticCurveTo(96, quack ? -70 : -54, 100, quack ? -64 : -44); c.quadraticCurveTo(84, -38, 60, -38); c.closePath(); c.fillStyle = L.lin(c, 60, -54, 100, -40, [L.shade(beak, 0.3), beak]); c.fill();
  c.beginPath(); c.moveTo(60, -38); c.quadraticCurveTo(90, quack ? -22 : -36, 94, quack ? -18 : -34); c.quadraticCurveTo(76, -26, 58, -30); c.closePath(); c.fillStyle = L.shade(beak, -0.25); c.fill();
  L.eye(c, 44, -58, 9, 12, { look, lid, lidY: -0.35, side: 1, lidColor: body, pr: 0.6 });
  if (hat) hat(c);
  c.restore();
}
function dog(c, x, y, s, { dir = -1, fur = '#b9834f', belly = '#f2d6ae', ear = '#6a4020', stride = 0.5, angry = true, spot = null } = {}) {
  c.save(); c.translate(x, y); c.scale(s * dir, s);
  c.beginPath(); c.ellipse(0, 70, 90, 14, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.3)'; c.filter = 'blur(5px)'; c.fill(); c.filter = 'none';
  c.lineCap = 'round'; c.strokeStyle = L.shade(fur, -0.25); c.lineWidth = 20;
  const leg = (x0, y0, a1, a2) => { c.beginPath(); c.moveTo(x0, y0); const kx = x0 + Math.cos(a1) * 34, ky = y0 + Math.sin(a1) * 34; c.lineTo(kx, ky); c.lineTo(kx + Math.cos(a2) * 30, ky + Math.sin(a2) * 30); c.stroke(); };
  leg(-46, 14, 2.2 + stride * 0.4, 1.4); leg(-34, 16, 1.9 - stride * 0.3, 2.4); leg(44, 14, 0.9 - stride * 0.3, 1.6); leg(54, 10, 0.5 + stride * 0.3, 1.2);
  c.beginPath(); c.moveTo(-64, -4); c.quadraticCurveTo(-110, -40, -96, -70); c.lineWidth = 14; c.strokeStyle = fur; c.stroke();
  L.shape(c, c2 => c2.ellipse(0, 0, 74, 38, -0.08, 0, TAU), L.lin(c, 0, -38, 0, 38, [L.shade(fur, 0.25), fur, L.shade(fur, -0.4)]), { shadow: [-10, -12, L.shade(fur, -0.7), 0.4, 8], rim: [-6, 6, '#ffe2b0', 0.6, 2] });
  if (spot) { c.beginPath(); c.ellipse(-20, -10, 26, 18, 0.3, 0, TAU); c.fillStyle = spot; c.fill(); }
  c.beginPath(); c.ellipse(16, 18, 40, 16, -0.08, 0, TAU); c.fillStyle = L.rgba(belly, 0.8); c.fill();
  L.shape(c, c2 => c2.arc(78, -34, 36, 0, TAU), L.rad(c, 70, -50, 50, [L.shade(fur, 0.35), fur, L.shade(fur, -0.35)]), { rim: [-6, 6, '#ffe2b0', 0.6, 2] });
  L.shape(c, c2 => c2.ellipse(108, -22, 28, 18, 0.15, 0, TAU), L.lin(c, 108, -40, 108, -4, [belly, L.shade(belly, -0.25)]), {});
  c.beginPath(); c.ellipse(132, -28, 9, 7, 0, 0, TAU); c.fillStyle = '#1a1010'; c.fill();
  c.beginPath(); c.moveTo(96, -10); c.quadraticCurveTo(116, 14, 134, -8); c.closePath(); c.fillStyle = '#3a0a10'; c.fill();
  c.beginPath(); c.ellipse(112, 4, 9, 13, 0.3, 0, TAU); c.fillStyle = '#ff6a8a'; c.fill();
  c.fillStyle = '#fff'; c.beginPath(); L.poly(c, [[102, -8], [106, 0], [110, -8]]); L.poly(c, [[122, -8], [125, -1], [129, -8]]); c.fill();
  L.eye(c, 90, -46, 10, 12, { look: [1, 0.2], lid: angry ? 0.6 : 0, lidY: -0.2, side: -1, lidColor: fur, pr: 0.55 });
  c.beginPath(); c.moveTo(62, -64); c.quadraticCurveTo(34, -60, 40, -10); c.quadraticCurveTo(58, -26, 70, -50); c.closePath(); c.fillStyle = ear; c.fill();
  c.restore();
}
L.duck = duck; L.dog = dog;

// ───────────────────────── Ducks vs Dogs ─────────────────────────
ART['ducks-vs-dogs'] = (c, r) => {
  const hz = 330;
  L.fill(c, L.lin(c, 0, 0, 0, hz, ['#5a8ad8', '#9ac0f0', '#ffd8a8', '#ffb880']));
  L.glow(c, 900, hz - 20, 360, '#fff0c8', 0.6);
  for (let i = 0; i < 6; i++) L.cloud(c, r, r.range(0, W), r.range(60, 200), r.range(180, 320), r.range(50, 80), { top: '#ffffff', bottom: '#f0c8b0', a: 0.85 });
  L.ridge(c, r, hz, 40, '#6a9a6a', { base: hz + 30 });
  for (let i = 0; i < 22; i++) { const x = r() * W, s = r.range(24, 50); c.beginPath(); c.arc(x, hz - s * 0.4, s, 0, TAU); c.fillStyle = L.rad(c, x - s * 0.3, hz - s, s * 1.4, ['#9ad07a', '#4a8a4a', '#2a5a3a']); c.fill(); }
  // lawn in perspective with mowed lane stripes
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#7ab85a', '#4a9a3a', '#2a6a2a']); c.fillRect(0, hz, W, H - hz);
  const P = L.plane(hz, 760, 520, 1.2);
  for (let k = -12; k < 12; k++) { if (k % 2) continue; const a = P(k * 1.1, 1), b = P((k + 1) * 1.1, 1), cc = P((k + 1) * 1.1, 60), d = P(k * 1.1, 60); c.beginPath(); L.poly(c, [a, b, cc, d]); c.fillStyle = 'rgba(255,255,200,0.07)'; c.fill(); }
  // white picket fence far
  for (let x = 0; x < W; x += 22) { c.fillStyle = '#f4f0e6'; c.fillRect(x, hz - 18, 12, 30); c.beginPath(); L.poly(c, [[x, hz - 18], [x + 6, hz - 26], [x + 12, hz - 18]]); c.fill(); }
  c.fillRect(0, hz - 6, W, 5);
  // pond on the left
  c.save(); c.beginPath(); c.ellipse(120, 600, 300, 150, 0.1, 0, TAU); c.fillStyle = L.lin(c, 0, 450, 0, 750, ['#8ad8ff', '#3a9ad8', '#1a5a9a']); c.fill(); c.clip();
  for (let k = 0; k < 14; k++) { c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 2; c.beginPath(); c.ellipse(r.range(-100, 380), r.range(480, 720), r.range(20, 60), r.range(4, 9), 0, 0, TAU); c.stroke(); }
  c.restore();
  for (const [x, y] of [[200, 520], [60, 650], [300, 690]]) { c.beginPath(); c.ellipse(x, y, 34, 14, 0, 0.3, TAU); c.lineTo(x, y); c.fillStyle = '#4ab84a'; c.fill(); }
  for (let k = 0; k < 7; k++) { const x = 330 + k * 10; c.strokeStyle = '#3a7a2a'; c.lineWidth = 4; c.beginPath(); c.moveTo(x, 560); c.lineTo(x + r.range(-10, 10), 470); c.stroke(); c.fillStyle = '#7a4a2a'; c.beginPath(); c.ellipse(x + 2, 476, 5, 14, 0, 0, TAU); c.fill(); }
  // dust from the charging pack
  L.smoke(c, r, [[1100, 560], [1200, 500], [1300, 470]], { size: [40, 90], light: '#fff0d0', dark: '#b08a5a', a: 0.45 });
  // dogs charging (far to near)
  dog(c, 1040, 400, 0.45, { fur: '#8a6a4a', stride: 0.2 }); dog(c, 1180, 430, 0.55, { fur: '#e8d0a8', ear: '#a87a4a', stride: 0.8 });
  dog(c, 930, 470, 0.7, { fur: '#3a3030', belly: '#c8b8a8', ear: '#1a1414', stride: 0.4 });
  dog(c, 1090, 590, 1.05, { fur: '#c88a4a', stride: 0.9, spot: '#8a5a2a' });
  // water squirts and bread flying from the ducks
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (const [x0, y0, x1, y1] of [[560, 470, 900, 430], [620, 600, 1000, 560]]) { c.strokeStyle = 'rgba(150,220,255,0.55)'; c.lineWidth = 16; c.filter = 'blur(4px)'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2, y0 - 70, x1, y1); c.stroke(); c.filter = 'none'; c.strokeStyle = 'rgba(230,250,255,0.9)'; c.lineWidth = 5; c.stroke(); }
  c.restore();
  for (let k = 0; k < 24; k++) { const t = r(), x = L.lerp(1000, 1060, t) + r.range(-30, 30), y = 560 + r.range(-40, 40); c.fillStyle = 'rgba(200,240,255,0.8)'; c.beginPath(); c.arc(x, y, r.range(2, 6), 0, TAU); c.fill(); }
  for (const [x, y, a] of [[760, 380, 0.4], [800, 330, -0.3]]) at(c, x, y, a, 1, c => { c.beginPath(); c.roundRect(-18, -12, 36, 24, 8); c.fillStyle = '#e8b86a'; c.fill(); c.fillStyle = '#fff2d8'; c.beginPath(); c.roundRect(-12, -6, 24, 12, 4); c.fill(); });
  // the flock
  duck(c, 520, 420, 0.75, { body: '#f4f4f0', rim: '#ffffff', shadowCol: '#8a8a9a', look: [1, 0.1], hat: c => { c.fillStyle = '#3a6ad8'; c.beginPath(); c.arc(34, -70, 30, Math.PI, 0); c.fill(); c.fillRect(30, -74, 46, 8); } });
  duck(c, 610, 560, 1.0, { look: [1, 0.2], quack: true, hat: c => { c.fillStyle = '#e83a3a'; c.beginPath(); c.roundRect(10, -96, 50, 22, 8); c.fill(); c.fillStyle = '#fff'; c.fillRect(10, -84, 50, 5); } });
  at(c, 690, 520, -0.15, 1, c => { c.beginPath(); c.roundRect(0, -14, 70, 28, 10); c.fillStyle = L.lin(c, 0, -14, 0, 14, ['#7ae0ff', '#2a8ad8']); c.fill(); c.fillStyle = '#ffd23f'; c.fillRect(-14, -20, 22, 40); });
  duck(c, 430, 690, 1.25, { body: '#8a6a4a', beak: '#e8a040', rim: '#ffd8a8', shadowCol: '#4a2a1a', look: [1, -0.1] });
  L.sparks(c, r, 40, { y: 300, h: 500, color: '#fff4c0', size: [1, 2.2], glow: 3, a: 0.5 });
  L.finish(c, r, { bloom: 0.35, vignette: 0.45, grain: 4, saturate: 1.08 });
};

// ───────────────────────── Ducks vs Dogs 2 ─────────────────────────
ART['ducks-vs-dogs-2'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#3a6ae8', '#6aa8ff', '#a8e0ff', '#d8f4ff']));
  L.rays(c, r, 640, -100, 20, { color: '#ffffff', a: 0.1, len: 1200, a0: 0.3, a1: Math.PI - 0.3 });
  // six floating worlds
  const isle = (x, y, s, top, extra) => { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-90, 0); c.quadraticCurveTo(0, 150, 90, 0); c.closePath(); c.fillStyle = L.lin(c, 0, 0, 0, 120, ['#a8784a', '#5a3a20']); c.fill(); c.beginPath(); c.ellipse(0, 0, 92, 26, 0, 0, TAU); c.fillStyle = top; c.fill(); if (extra) extra(c); c.restore(); };
  isle(140, 140, 0.8, '#f0e0a0', c => { c.fillStyle = '#5ab84a'; c.fillRect(-6, -60, 12, 50); c.beginPath(); c.arc(0, -66, 22, 0, TAU); c.fill(); });
  isle(380, 90, 0.55, '#ffffff', c => { c.fillStyle = '#e8f4ff'; c.beginPath(); L.poly(c, [[-40, -6], [0, -70], [40, -6]]); c.fill(); });
  isle(1130, 120, 0.75, '#ff7a4a', c => { L.glow(c, 0, -20, 60, '#ff8a2a', 0.7); c.fillStyle = '#4a2a2a'; c.beginPath(); L.poly(c, [[-40, -4], [-10, -60], [10, -60], [40, -4]]); c.fill(); });
  isle(900, 70, 0.5, '#ff9ad0', c => { c.fillStyle = '#ffffff'; c.beginPath(); c.arc(-20, -30, 16, 0, TAU); c.arc(16, -24, 12, 0, TAU); c.fill(); });
  isle(1210, 330, 0.45, '#7ad07a'); isle(60, 330, 0.5, '#7ad0e0');
  for (let i = 0; i < 9; i++) L.cloud(c, r, r.range(-60, 1340), r.range(560, 720), r.range(200, 380), r.range(60, 110), { top: '#ffffff', bottom: '#a8c8f0', a: 0.9 });
  // pond arena
  c.beginPath(); c.ellipse(640, 760, 820, 220, 0, 0, TAU); c.fillStyle = L.lin(c, 0, 540, 0, 900, ['#7ad85a', '#3a9a3a']); c.fill();
  c.save(); c.beginPath(); c.ellipse(560, 760, 560, 140, 0, 0, TAU); c.fillStyle = L.lin(c, 0, 620, 0, 900, ['#9ae8ff', '#3aa8e8', '#1a6ab8']); c.fill(); c.clip(); for (let k = 0; k < 16; k++) { c.strokeStyle = 'rgba(255,255,255,0.4)'; c.lineWidth = 3; c.beginPath(); c.ellipse(r.range(80, 1100), r.range(640, 800), r.range(30, 90), r.range(6, 14), 0, 0, TAU); c.stroke(); } c.restore();
  // boss dog looming
  L.glow(c, 1000, 380, 380, '#ff5a3a', 0.35);
  c.save(); c.translate(1010, 470);
  L.shape(c, c2 => c2.ellipse(0, 60, 230, 170, 0, 0, TAU), L.lin(c, -200, -100, 200, 220, ['#e0a870', '#a86a3a', '#4a2a14']), { shadow: [40, -30, '#2a1408', 0.6, 20], rim: [-12, 8, '#fff0c0', 0.7, 3] });
  L.shape(c, c2 => c2.ellipse(-10, -90, 190, 150, 0, 0, TAU), L.rad(c, -60, -160, 260, ['#f0c088', '#b87a42', '#5a3418']), { shadow: [30, -24, '#2a1408', 0.5, 16], rim: [-12, 8, '#fff0c0', 0.8, 3] });
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(s * 120, -190); c.quadraticCurveTo(s * 230, -170, s * 200, -40); c.quadraticCurveTo(s * 160, -90, s * 110, -120); c.closePath(); c.fillStyle = '#5a3418'; c.fill(); }
  c.beginPath(); c.ellipse(-10, -30, 120, 70, 0, 0, TAU); c.fillStyle = L.lin(c, 0, -100, 0, 40, ['#f8e0c0', '#c8a078']); c.fill();
  c.beginPath(); c.ellipse(-10, -78, 40, 26, 0, 0, TAU); c.fillStyle = '#1a1010'; c.fill(); L.glow(c, -24, -86, 14, '#ffffff', 0.6);
  c.beginPath(); c.moveTo(-100, -20); c.quadraticCurveTo(-10, 60, 80, -20); c.quadraticCurveTo(-10, 20, -100, -20); c.fillStyle = '#3a0a10'; c.fill();
  c.fillStyle = '#ffffff'; for (const fx of [-70, 50]) { c.beginPath(); L.poly(c, [[fx - 12, -14], [fx + 12, -14], [fx, 26]]); c.fill(); }
  for (const s of [-1, 1]) L.eye(c, s * 70 - 10, -140, 28, 26, { look: [-0.7, 0.5], lid: 0.6, lidY: -0.15, side: s, lidColor: '#c88a4e', pr: 0.42, iris: '#3a1a08', glow: '#ff6a3a', brow: ['#3a1a08', 12] });
  c.beginPath(); c.ellipse(0, 70, 210, 40, 0, 0, Math.PI); c.lineWidth = 34; c.strokeStyle = '#2a2a3a'; c.stroke();
  for (let k = -4; k <= 4; k++) { const x = k * 46, y = 70 + Math.sqrt(Math.max(0, 1 - (x / 210) ** 2)) * 40; c.beginPath(); L.poly(c, [[x - 14, y - 4], [x, y + 34], [x + 14, y - 4]]); c.fillStyle = '#d8dce8'; c.fill(); }
  c.beginPath(); L.poly(c, [[-80, -230], [-60, -300], [-20, -250], [0, -320], [20, -250], [60, -300], [80, -230]]); c.fillStyle = L.lin(c, 0, -320, 0, -230, ['#fff2a0', '#ffc23a', '#c87a10']); c.fill(); c.strokeStyle = '#8a4a08'; c.lineWidth = 4; c.stroke();
  c.restore();
  // Quack Power shockwave
  const qx = 420, qy = 520;
  for (let k = 0; k < 4; k++) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = L.rgba('#ffe86a', 0.75 - k * 0.15); c.lineWidth = 10 - k * 2; c.shadowColor = '#ffd23f'; c.shadowBlur = 24; c.beginPath(); c.arc(qx + 70, qy - 60, 90 + k * 70, -0.9, 0.7); c.stroke(); c.restore(); }
  L.glow(c, qx + 120, qy - 60, 200, '#ffe86a', 0.4);
  // the flock
  duck(c, 180, 600, 0.65, { body: '#ffffff', rim: '#ffffff', shadowCol: '#7a8aa8', hat: c => { c.fillStyle = '#7a3ad8'; c.beginPath(); L.poly(c, [[6, -70], [34, -150], [62, -70]]); c.fill(); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(34, -110, 6, 0, TAU); c.fill(); } });
  duck(c, 300, 690, 0.8, { body: '#2a2a3a', beak: '#ffb040', rim: '#8ab0ff', shadowCol: '#000', hat: c => { c.fillStyle = '#e83a3a'; c.fillRect(0, -66, 70, 10); c.beginPath(); L.poly(c, [[0, -66], [-30, -80], [-26, -56]]); c.fill(); } });
  duck(c, 640, 660, 0.7, { body: '#a8b8c8', rim: '#e0f0ff', shadowCol: '#3a4a5a', hat: c => { c.fillStyle = '#5a6a7a'; c.beginPath(); c.roundRect(10, -98, 48, 26, 6); c.fill(); L.glow(c, 34, -90, 14, '#7ae0ff', 1); } });
  duck(c, qx, qy, 1.45, { look: [1, -0.3], quack: true, lid: 0.45, hat: c => { c.fillStyle = '#1a2a6a'; c.beginPath(); c.roundRect(4, -102, 64, 26, 6); c.fill(); c.fillRect(-6, -82, 84, 10); c.fillStyle = '#ffd23f'; c.beginPath(); c.arc(36, -90, 7, 0, TAU); c.fill(); } });
  L.sparks(c, r, 50, { color: '#fff8c0', size: [1, 2.5], glow: 4, a: 0.6 });
  L.finish(c, r, { bloom: 0.35, vignette: 0.4, grain: 4, saturate: 1.12 });
};

// ───────────────────────── Cargo Swing ─────────────────────────
ART['cargo-swing'] = (c, r) => {
  const hz = 470;
  L.fill(c, L.lin(c, 0, 0, 0, hz, ['#151a30', '#3a2a4a', '#a8485a', '#ff8a5a', '#ffc27a']));
  L.glow(c, 860, hz, 420, '#ffb06a', 0.6); L.glow(c, 860, hz - 10, 60, '#fff4d8', 1);
  L.layer(c, o => { for (let i = 0; i < 9; i++) L.cloud(o, r, r.range(-100, W + 100), r.range(30, 250), r.range(320, 560), r.range(50, 90), { top: '#e8857a', bottom: '#2a2244', puffs: 18, light: [0.4, 1] }); }, { blur: 6, a: 0.85 });
  c.strokeStyle = 'rgba(255,240,255,0.85)'; c.lineWidth = 3; c.shadowColor = '#c8b0ff'; c.shadowBlur = 18; c.beginPath(); c.moveTo(1100, 0); c.lineTo(1080, 80); c.lineTo(1110, 110); c.lineTo(1070, 220); c.stroke(); c.shadowBlur = 0;
  for (let k = 0; k < 9; k++) { c.fillStyle = '#1a1424'; const x = 200 + k * 70, h = r.range(30, 90); c.fillRect(x, hz - h, 50, h); }
  // sea
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#c8685a', '#3a3a6a', '#141a34']); c.fillRect(0, hz, W, H - hz);
  for (let k = 0; k < 60; k++) { const y = hz + Math.pow(r(), 1.5) * (H - hz), w = 20 + (y - hz) * 0.8; c.strokeStyle = L.rgba(y < 560 ? '#ffd0a0' : '#8ab0e0', 0.25); c.lineWidth = 1 + (y - hz) / 140; c.beginPath(); c.moveTo(r() * W, y); c.lineTo(r() * W + w, y); c.stroke(); }
  // the listing ship
  c.save(); c.translate(720, 640); c.rotate(-0.12);
  c.beginPath(); L.poly(c, [[-430, -40], [400, -40], [470, -100], [440, 60], [-400, 70], [-450, -10]]); c.fillStyle = L.lin(c, 0, -100, 0, 70, ['#e84a3a', '#a8282a', '#4a0e14']); c.fill();
  c.fillStyle = '#1a1a2a'; c.fillRect(-430, 20, 860, 30);
  c.fillStyle = '#f0f0f0'; c.fillRect(320, -150, 90, 110); c.fillStyle = '#2a3a5a'; for (let k = 0; k < 3; k++) c.fillRect(330 + k * 26, -130, 18, 14); L.glow(c, 365, -150, 30, '#ffe08a', 0.6);
  const colors = ['#2a7ad8', '#e8b23a', '#3aa85a', '#d84a7a', '#e86a3a', '#8a5ad8'];
  const box = (x, y, w, col, a = 0) => { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = L.lin(c, 0, -46, 0, 0, [L.shade(col, 0.2), L.shade(col, -0.3)]); c.fillRect(-w / 2, -46, w, 46); c.strokeStyle = L.rgba('#000', 0.3); c.lineWidth = 2; for (let k = -w / 2 + 8; k < w / 2; k += 10) { c.beginPath(); c.moveTo(k, -44); c.lineTo(k, -2); c.stroke(); } c.restore(); };
  for (let row = 0; row < 3; row++) for (let k = 0; k < 6 - row * 2; k++) box(-330 + k * 110 + row * 30, -40 - row * 46, 104, colors[(k + row * 2) % 6]);
  box(-60, -178, 104, '#e8b23a', 0.25);
  c.restore();
  // sliding container + splash
  at(c, 250, 620, 0.5, 1, c => { c.fillStyle = L.lin(c, 0, -46, 0, 0, ['#4ab06a', '#2a6a3a']); c.fillRect(-52, -46, 104, 46); });
  for (let k = 0; k < 30; k++) { const a = r.range(-2.6, -0.5), d = r.range(10, 80); c.fillStyle = 'rgba(230,240,255,0.7)'; c.beginPath(); c.arc(200 + Math.cos(a) * d, 680 + Math.sin(a) * d, r.range(2, 7), 0, TAU); c.fill(); }
  // waves in front
  for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(0, 740 + k * 26); for (let x = 0; x <= W; x += 40) c.quadraticCurveTo(x + 20, 720 + k * 26 + Math.sin(x * 0.03 + k) * 18, x + 40, 740 + k * 26); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fillStyle = L.rgba(['#2a3a6a', '#1e2a54', '#141c3a'][k], 0.9); c.fill(); }
  // giant crane on the left
  const crane = '#ffb23a';
  c.save(); c.strokeStyle = crane; c.lineWidth = 8;
  c.beginPath(); c.moveTo(90, 800); c.lineTo(110, 60); c.moveTo(190, 800); c.lineTo(170, 60); for (let y = 760; y > 80; y -= 50) { c.moveTo(92 + (800 - y) * 0.026, y); c.lineTo(188 - (800 - y) * 0.026, y - 50); } c.stroke();
  c.lineWidth = 10; c.beginPath(); c.moveTo(80, 70); c.lineTo(980, 40); c.moveTo(80, 110); c.lineTo(980, 64); c.stroke(); c.lineWidth = 5; for (let x = 100; x < 980; x += 40) { c.beginPath(); c.moveTo(x, 70 - x * 0.033); c.lineTo(x + 20, 108 - (x + 20) * 0.051); c.lineTo(x + 40, 70 - (x + 40) * 0.033); c.stroke(); }
  c.restore();
  c.fillStyle = '#2a2a3a'; c.fillRect(30, 60, 70, 70);
  // swinging container on cables
  const tx = 700, ty = 56, cx = 600, cy = 330, sw = -0.32;
  c.fillStyle = '#3a3a4a'; c.fillRect(tx - 30, ty - 6, 60, 26);
  c.strokeStyle = '#e8e8f0'; c.lineWidth = 3; c.beginPath(); c.moveTo(tx - 10, ty + 20); c.lineTo(cx - 60, cy - 50); c.moveTo(tx + 10, ty + 20); c.lineTo(cx + 60, cy - 70); c.stroke();
  c.save(); c.globalCompositeOperation = 'lighter'; for (let k = 1; k < 7; k++) { c.strokeStyle = L.rgba('#ffd0a0', 0.12 - k * 0.015); c.lineWidth = 18; c.beginPath(); c.arc(tx, ty, Math.hypot(cx - tx, cy - ty), Math.atan2(cy - ty, cx - tx) - k * 0.05, Math.atan2(cy - ty, cx - tx) - (k - 1) * 0.05); c.stroke(); } c.restore();
  at(c, cx, cy, sw, 1, c => { c.fillStyle = L.lin(c, 0, -70, 0, 70, ['#ff6a8a', '#c82a4a', '#5a0a1e']); c.fillRect(-140, -60, 280, 110); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 3; for (let k = -130; k < 140; k += 14) { c.beginPath(); c.moveTo(k, -58); c.lineTo(k, 48); c.stroke(); } c.strokeStyle = '#ffd0a0'; c.lineWidth = 4; c.strokeRect(-140, -60, 280, 110); });
  L.cone(c, 860, 470, 600, 330, 30, 120, '#ffe0b0', 0.15, 20);
  for (let k = 0; k < 160; k++) { const x = r() * W, y = r() * H; c.strokeStyle = 'rgba(200,210,255,0.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 8, y + 26); c.stroke(); }
  L.finish(c, r, { bloom: 0.45, vignette: 0.6, grain: 5 });
};

// ───────────────────────── Arcade Tycoon ─────────────────────────
function person(c, x, y, h, col, { rim = '#ff7ad1', a = 1 } = {}) {
  c.save(); c.globalAlpha = a; c.translate(x, y); const s = h / 100;
  c.scale(s, s);
  c.fillStyle = '#14101e'; c.fillRect(-14, -44, 11, 44); c.fillRect(3, -44, 11, 44);
  c.beginPath(); c.roundRect(-20, -86, 40, 48, 12); c.fillStyle = col; c.fill();
  c.beginPath(); c.arc(0, -98, 14, 0, TAU); c.fillStyle = '#2a2030'; c.fill();
  L.crescent(c, c2 => { c2.roundRect(-20, -86, 40, 48, 12); c2.arc(0, -98, 14, 0, TAU); }, -5, 0, rim, 0.8, 1);
  c.restore();
}
L.person = person;
ART['arcade-tycoon'] = (c, r) => {
  L.fill(c, '#0a0614');
  const V = L.v, cam = L.camera({ pos: [0, 1.8, -3], target: [0, 1.7, 20], fov: 70 });
  const vp = cam.P([0, 1.7, 400]);
  // ceiling + floor planes
  c.fillStyle = L.lin(c, 0, 0, 0, vp[1], ['#05030a', '#1a0e2a']); c.fillRect(0, 0, W, vp[1]);
  c.fillStyle = L.lin(c, 0, vp[1], 0, H, ['#2a1040', '#3a0e3a', '#1a0620']); c.fillRect(0, vp[1], W, H - vp[1]);
  // carpet confetti pattern
  for (let k = 0; k < 500; k++) { const x = r.range(-6, 6), z = r.range(-1, 40), p = cam.P([x, 0, z]); if (p[2] <= 0) continue; const s = cam.scale(p[2]) * 0.06; c.fillStyle = L.rgba(r.pick(['#ff4fa8', '#36d0ff', '#ffd34a', '#7a5aff']), 0.55); c.save(); c.translate(p[0], p[1]); c.scale(1, 0.35); c.rotate(r() * TAU); c.fillRect(-s, -s / 3, s * 2, s * 0.66); c.restore(); }
  // ceiling neon tubes
  for (const x of [-2.2, 0, 2.2]) { const a = cam.P([x, 4.2, 0.5]), b = cam.P([x, 4.2, 60]); c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; const col = x ? '#ff4fa8' : '#36d0ff'; c.strokeStyle = col; c.shadowColor = col; c.shadowBlur = 20; c.lineWidth = 6; c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke(); c.restore(); }
  // the far prize counter wall
  const fz = 34, fw = cam.P([-6.5, 4.4, fz]), fe = cam.P([6.5, 0, fz]);
  c.fillStyle = L.lin(c, 0, fw[1], 0, fe[1], ['#3a1a5a', '#1a0a2a']); c.fillRect(fw[0], fw[1], fe[0] - fw[0], fe[1] - fw[1]);
  L.glow(c, vp[0], vp[1] + 10, 260, '#ffd34a', 0.45);
  for (let row = 0; row < 3; row++) for (let k = 0; k < 14; k++) { const p = cam.P([-5 + k * 0.77, 1.2 + row * 0.8, fz - 0.1]); c.beginPath(); c.arc(p[0], p[1], 7, 0, TAU); c.fillStyle = r.pick(['#ff7ad1', '#7ae0ff', '#ffd34a', '#9aff7a', '#ff9a4a', '#c8a0ff']); c.fill(); }
  const star = cam.P([0, 3.6, fz - 0.2]); c.save(); c.translate(star[0], star[1]); c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 14 : 34; k ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.lineWidth = 5; c.strokeStyle = '#ffe86a'; c.shadowColor = '#ffd34a'; c.shadowBlur = 30; c.stroke(); c.restore();
  // cabinets lining the hall
  const S = L.scene(cam, { light: [0, 0.6, -0.8], ambient: 0.3 });
  const screens = [];
  for (const side of [-1, 1]) for (let k = 0; k < 13; k++) {
    const z = 0.5 + k * 2.3, x = side * 3.3, yaw = side > 0 ? -Math.PI / 2 : Math.PI / 2, col = r.pick(['#ff4fa8', '#36d0ff', '#ffd34a', '#7a5aff', '#3fe07a', '#ff7a3a']);
    const part = (off, size, color, o) => S.rbox(V.add([x, 0, z], V.rotY(off, yaw)), size, [0, yaw, 0], color, o);
    part([0, 1.0, 0], [1.3, 2.0, 0.9], { side: L.shade(col, -0.55), front: L.shade(col, -0.3), back: '#120a1a', top: L.shade(col, -0.4) });
    part([0, 2.15, 0.08], [1.3, 0.35, 0.8], { side: L.shade(col, -0.5), front: L.shade(col, 0.4), back: '#120a1a', top: L.shade(col, -0.4) }, { emissive: false });
    const sc = V.add([x, 1.45, z], V.rotY([0, 0, 0.47], yaw)); screens.push([sc, col]);
    part([0, 1.45, 0.46], [0.95, 0.6, 0.02], { front: L.shade(col, 0.55), side: '#000', back: '#000', top: '#000' }, { emissive: true, bias: -0.2 });
    part([0, 0.95, 0.55], [1.2, 0.12, 0.3], { top: '#2a2a3a', side: '#1a1a24', front: '#1a1a24' });
  }
  S.draw(c);
  for (const [p, col] of screens) { const q = cam.P(p); if (q[2] > 0) L.glow(c, q[0], q[1], 1200 / q[2], col, 0.55); }
  // visitors
  const crowd = [];
  for (let k = 0; k < 26; k++) crowd.push([r.range(-2.4, 2.4), r.range(2, 30)]);
  crowd.sort((a, b) => b[1] - a[1]);
  for (const [x, z] of crowd) { const p = cam.P([x, 0, z]); person(c, p[0], p[1], cam.scale(p[2]) * 1.75, r.pick(['#ff4fa8', '#36d0ff', '#ffd34a', '#7a5aff', '#3fe07a', '#e8e8f0']), { rim: r.pick(['#ff7ad1', '#7ae0ff']) }); }
  // foreground claw machine
  c.save(); c.translate(1080, 360);
  c.beginPath(); c.roundRect(-150, -340, 300, 820, 20); c.fillStyle = L.lin(c, -150, 0, 150, 0, ['#ff4fa8', '#8a1a5a']); c.fill();
  c.beginPath(); c.roundRect(-120, -250, 240, 300, 10); c.fillStyle = 'rgba(160,220,255,0.18)'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 3; c.stroke();
  for (let k = 0; k < 14; k++) { c.beginPath(); c.arc(r.range(-100, 100), r.range(-10, 40), r.range(16, 24), 0, TAU); c.fillStyle = r.pick(['#ffd34a', '#7ae0ff', '#9aff7a', '#ffffff', '#c8a0ff']); c.fill(); }
  c.strokeStyle = '#d8d8e8'; c.lineWidth = 3; c.beginPath(); c.moveTo(-20, -250); c.lineTo(-20, -150); c.moveTo(-40, -150); c.lineTo(0, -150); c.moveTo(-40, -150); c.lineTo(-48, -120); c.moveTo(0, -150); c.lineTo(8, -120); c.stroke();
  L.glow(c, 0, -300, 120, '#ffd34a', 0.5); c.fillStyle = '#ffe86a'; c.beginPath(); c.roundRect(-110, -320, 220, 46, 23); c.fill();
  for (let k = 0; k < 8; k++) { L.glow(c, -105 + k * 30, -297, 10, '#ff4fa8', 0.9); }
  c.restore();
  c.save(); c.translate(0, 0);
  c.beginPath(); L.poly(c, [[-20, 120], [230, 170], [250, 820], [-20, 820]]); c.fillStyle = L.lin(c, 0, 0, 250, 0, ['#1a0a2a', '#3a1a5a']); c.fill(); c.strokeStyle = '#36d0ff'; c.lineWidth = 5; c.shadowColor = '#36d0ff'; c.shadowBlur = 20; c.stroke(); c.shadowBlur = 0;
  c.beginPath(); L.poly(c, [[10, 250], [200, 280], [205, 480], [10, 470]]); c.fillStyle = L.lin(c, 0, 250, 0, 480, ['#0a2a5a', '#1a0a3a']); c.fill(); L.glow(c, 110, 370, 180, '#36d0ff', 0.5);
  c.fillStyle = '#7affc8'; for (let k = 0; k < 6; k++) c.fillRect(40 + k * 24, 300 + (k % 2) * 30, 10, 10); c.fillStyle = '#ffd34a'; c.beginPath(); L.poly(c, [[100, 440], [124, 400], [148, 440]]); c.fill(); c.fillStyle = '#ff4fa8'; c.fillRect(150, 320, 22, 14);
  c.beginPath(); L.poly(c, [[-20, 520], [240, 540], [260, 600], [-20, 600]]); c.fillStyle = '#2a1040'; c.fill();
  c.fillStyle = '#1a1a22'; c.fillRect(56, 470, 10, 62); c.beginPath(); c.arc(61, 466, 16, 0, TAU); c.fillStyle = '#e83a3a'; c.fill();
  for (const [x, col] of [[130, '#ffd34a'], [170, '#36d0ff'], [210, '#ff4fa8']]) { c.beginPath(); c.ellipse(x, 556, 14, 7, 0, 0, TAU); c.fillStyle = col; c.fill(); L.glow(c, x, 556, 22, col, 0.7); }
  c.restore();
  L.sparks(c, r, 70, { color: '#ffe0f0', size: [0.8, 2], glow: 3, a: 0.5 });
  L.finish(c, r, { bloom: 0.6, vignette: 0.6, grain: 5, saturate: 1.12 });
};

// ───────────────────────── Switchyard ─────────────────────────
ART['switchyard'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#060a18', '#0e1a34', '#1c2a4a', '#2a3050']));
  L.stars(c, r, 120, { h: 220 });
  const V = L.v, cam = L.camera({ pos: [2.6, 3.0, -3.5], target: [-0.6, 1.3, 22], fov: 60 });
  const hzP = cam.P([0, 0, 400]);
  for (let k = 0; k < 40; k++) { const x = r.range(-80, 80), p = cam.P([x, r.range(0, 3), 200]); c.fillStyle = L.rgba(r.pick(['#ffcf7a', '#ffffff', '#ff9a4a']), r.range(0.4, 0.9)); c.fillRect(p[0], p[1], 2, 2); }
  for (let k = 0; k < 14; k++) { const x = r.range(-90, 90), w = r.range(4, 10), h = r.range(4, 16), a = cam.P([x, h, 180]), b = cam.P([x + w, 0, 180]); c.fillStyle = '#0a1020'; c.fillRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
  c.fillStyle = L.lin(c, 0, hzP[1], 0, H, ['#1a2030', '#0e121c']); c.fillRect(0, hzP[1], W, H - hzP[1]);
  for (let k = 0; k < 1600; k++) { const p = cam.P([r.range(-20, 20), 0, r.range(-4, 90)]); if (p[2] > 0) { c.fillStyle = L.rgba(r.pick(['#3a4050', '#2a2e38', '#4a4a50']), 0.8); const s = Math.max(1, cam.scale(p[2]) * 0.04); c.fillRect(p[0], p[1], s, s * 0.6); } }
  // sodium lamp pools on the ground
  const lamps = [[-7.5, 4], [5.5, 10], [-7.5, 22], [5.5, 34], [-7.5, 50]];
  for (const [x, z] of lamps) { const p = cam.P([x + (x < 0 ? 2 : -2), 0, z]), s = cam.scale(p[2]); L.eglow(c, p[0], p[1], s * 5, s * 1.6, '#ff9a3a', 0.4); }
  // tracks: polyline in world space → ballast, ties, rails
  const smooth = pts => { const out = []; for (let i = 0; i < pts.length - 1; i++) for (let t = 0; t < 1; t += 0.05) out.push(pts[i].map((v, k) => L.lerp(v, pts[i + 1][k], t * t * (3 - 2 * t)))); out.push(pts[pts.length - 1]); return out; };
  const frame = (sm, i) => { const q = sm[Math.min(sm.length - 1, i + 1)], o = sm[Math.max(0, i - 1)], d = V.norm(V.sub(q, o)); return [d, [d[2], 0, -d[0]]]; };
  const strip = (sm, w, color) => { for (let i = 0; i < sm.length - 1; i++) { const [, n0] = frame(sm, i), [, n1] = frame(sm, i + 1); const q = [V.add(sm[i], V.mul(n0, w)), V.add(sm[i + 1], V.mul(n1, w)), V.add(sm[i + 1], V.mul(n1, -w)), V.add(sm[i], V.mul(n0, -w))].map(cam.P); if (q.some(p => p[2] <= 0.1)) continue; c.beginPath(); L.poly(c, q.map(p => [p[0], p[1]])); c.fillStyle = color; c.fill(); } };
  const track = (pts, lit = null) => {
    const sm = smooth(pts);
    strip(sm, 1.5, '#262a34');
    let acc = 0; for (let i = 1; i < sm.length; i++) { acc += Math.hypot(...V.sub(sm[i], sm[i - 1])); if (acc < 0.7) continue; acc = 0; const [d, n] = frame(sm, i); const q = [V.add(V.add(sm[i], V.mul(n, 1.25)), V.mul(d, -0.12)), V.add(V.add(sm[i], V.mul(n, 1.25)), V.mul(d, 0.12)), V.add(V.add(sm[i], V.mul(n, -1.25)), V.mul(d, 0.12)), V.add(V.add(sm[i], V.mul(n, -1.25)), V.mul(d, -0.12))].map(cam.P); if (q.some(p => p[2] <= 0.1)) continue; c.beginPath(); L.poly(c, q.map(p => [p[0], p[1]])); c.fillStyle = '#4a3a30'; c.fill(); }
    if (lit) { c.save(); c.globalCompositeOperation = 'lighter'; c.filter = 'blur(6px)'; strip(sm, 1.0, L.rgba(lit, 0.35)); c.restore(); }
    for (const off of [-0.72, 0.72]) { c.beginPath(); let first = true; for (let i = 0; i < sm.length; i++) { const [, n] = frame(sm, i), p = cam.P(V.add(V.add(sm[i], V.mul(n, off)), [0, 0.12, 0])); if (p[2] <= 0.1) { first = true; continue; } first ? c.moveTo(p[0], p[1]) : c.lineTo(p[0], p[1]); first = false; } c.strokeStyle = lit ? L.shade(lit, 0.5) : '#b8c0d0'; c.lineWidth = 3; c.stroke(); }
    return sm;
  };
  track([[6, 0, -8], [6, 0, 90]]);
  track([[2.5, 0, -8], [2.5, 0, 90]]);
  track([[-1.2, 0, -8], [-1.2, 0, 90]]);
  track([[-4.8, 0, -8], [-4.8, 0, 90]]);
  const route = track([[-1.2, 0, -2], [-1.2, 0, 1], [1.0, 0, 7], [2.5, 0, 12], [2.5, 0, 26]], '#7affc8');
  track([[-30, 0, 30], [30, 0, 30]]);
  // trains
  const S = L.scene(cam, { light: [-0.4, 0.8, -0.5], ambient: 0.42, fog: '#1a2440', fogNear: 20, fogFar: 90 });
  const car = (x, z, col, { loco = false, windows = true } = {}) => {
    S.rbox([x, 1.55, z], [2.6, 2.5, 6.6], [0, 0, 0], { top: L.shade(col, -0.25), side: col, front: L.shade(col, -0.1), back: L.shade(col, -0.35), bottom: '#000' });
    S.rbox([x, 2.95, z], [2.2, 0.3, 6.2], [0, 0, 0], { top: L.shade(col, -0.45), side: L.shade(col, -0.35), bottom: '#000' });
    S.rbox([x, 0.55, z], [2.0, 0.6, 5.6], [0, 0, 0], '#14161c');
    S.rbox([x, 1.0, z], [2.7, 0.18, 6.7], [0, 0, 0], '#ffd34a');
    if (windows) for (let k = -2; k <= 2; k++) for (const sx of [-1, 1]) S.face([[x + sx * 1.31, 1.7, z + k * 1.2 - 0.4], [x + sx * 1.31, 2.3, z + k * 1.2 - 0.4], [x + sx * 1.31, 2.3, z + k * 1.2 + 0.4], [x + sx * 1.31, 1.7, z + k * 1.2 + 0.4]], '#ffe6a0', { emissive: true, flat: true, bias: -0.3 });
    if (loco) S.face([[x - 1, 1.6, z - 3.31], [x + 1, 1.6, z - 3.31], [x + 1, 2.5, z - 3.31], [x - 1, 2.5, z - 3.31]], '#9fd8ff', { emissive: true, flat: true, bias: -0.5 });
  };
  for (let k = 0; k < 5; k++) car(-1.2, 8 + k * 7, '#36c8b8', { loco: k === 0 });
  for (let k = 0; k < 6; k++) car(6, 14 + k * 7, '#e86a3a', { windows: false });
  for (let k = 0; k < 4; k++) car(-4.8, 44 + k * 7, '#8a5ad8');
  S.draw(c);
  // locomotive headlights
  for (const sx of [-0.7, 0.7]) { const p = cam.P([-1.2 + sx, 1.0, 4.6]); L.glow(c, p[0], p[1], 90, '#fff4d8', 0.9); L.glow(c, p[0], p[1], 22, '#ffffff', 1); }
  const hp = cam.P([-1.2, 1.0, 4.6]); L.cone(c, hp[0], hp[1], hp[0] + 120, H + 60, 20, 260, '#fff2d0', 0.25, 16);
  L.eglow(c, hp[0], hp[1], 520, 18, '#fff4e0', 0.5);
  // switch point + lever, glowing the chosen route
  const sp = cam.P([-1.2, 0.2, 1.2]); L.glow(c, sp[0], sp[1], 90, '#7affc8', 0.7);
  c.save(); c.translate(sp[0], sp[1]); c.scale(1, 0.35); c.strokeStyle = '#c8fff0'; c.lineWidth = 5; c.shadowColor = '#7affc8'; c.shadowBlur = 20; c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.stroke(); c.restore();
  const lv = cam.P([0.9, 0, 0.6]), lt = cam.P([1.3, 1.1, 0.5]); c.strokeStyle = '#3a3e48'; c.lineWidth = 16; c.lineCap = 'round'; c.beginPath(); c.moveTo(lv[0], lv[1]); c.lineTo(lt[0], lt[1]); c.stroke(); c.beginPath(); c.arc(lt[0], lt[1], 18, 0, TAU); c.fillStyle = '#e83a3a'; c.fill(); c.fillStyle = '#2a2e38'; c.fillRect(lv[0] - 50, lv[1] - 10, 100, 24);
  // signals
  for (const [x, z, col] of [[0.3, 4, '#3fff7a'], [4.3, 8, '#ff3a3a'], [-3, 16, '#ffcf3a'], [7.8, 26, '#3fff7a']]) { const top = cam.P([x, 4.2, z]), base = cam.P([x, 0, z]), s = cam.scale(top[2]); c.strokeStyle = '#1a1e28'; c.lineWidth = Math.max(2, s * 0.18); c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(top[0], top[1]); c.stroke(); c.fillStyle = '#10131a'; c.fillRect(top[0] - s * 0.3, top[1] - s * 0.7, s * 0.6, s * 1.0); L.glow(c, top[0], top[1] - s * 0.4, s * 1.6, col, 0.9); c.beginPath(); c.arc(top[0], top[1] - s * 0.4, s * 0.16, 0, TAU); c.fillStyle = '#ffffff'; c.fill(); }
  // lamp posts
  for (const [x, z] of lamps) { const top = cam.P([x, 7, z]), base = cam.P([x, 0, z]), arm = cam.P([x + (x < 0 ? 1.6 : -1.6), 7, z]), s = cam.scale(top[2]); if (top[2] <= 0) continue; c.strokeStyle = '#1a1e28'; c.lineWidth = Math.max(2, s * 0.16); c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(top[0], top[1]); c.lineTo(arm[0], arm[1]); c.stroke(); L.glow(c, arm[0], arm[1], s * 2.4, '#ffae4a', 0.8); L.cone(c, arm[0], arm[1], arm[0], base[1], s * 0.2, s * 2.4, '#ffae4a', 0.12, 8); }
  // level crossing
  for (const x of [-9, 10]) { const top = cam.P([x, 2.4, 29]), base = cam.P([x, 0, 29]), s = cam.scale(top[2]); c.strokeStyle = '#2a2e38'; c.lineWidth = Math.max(2, s * 0.15); c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(top[0], top[1]); c.stroke(); for (const dx of [-0.35, 0.35]) { const q = cam.P([x + dx, 2.4, 29]); L.glow(c, q[0], q[1], s * 1.4, '#ff2a2a', dx < 0 ? 1 : 0.35); } const tip = cam.P([x + (x < 0 ? 6 : -6), 1.4, 29]), pivot = cam.P([x, 1.4, 29]); for (let k = 0; k < 8; k++) { c.strokeStyle = k % 2 ? '#e82a2a' : '#f4f4f4'; c.lineWidth = Math.max(2, s * 0.14); c.beginPath(); c.moveTo(L.lerp(pivot[0], tip[0], k / 8), L.lerp(pivot[1], tip[1], k / 8)); c.lineTo(L.lerp(pivot[0], tip[0], (k + 1) / 8), L.lerp(pivot[1], tip[1], (k + 1) / 8)); c.stroke(); } }
  L.haze(c, hzP[1] + 10, 80, '#3a4a7a', 0.35);
  // medal
  c.save(); c.translate(1150, 110); L.glow(c, 0, 0, 90, '#ffd34a', 0.6); c.fillStyle = '#e83a3a'; c.beginPath(); L.poly(c, [[-30, -40], [-6, -40], [10, 0], [-14, 0]]); L.poly(c, [[30, -40], [6, -40], [-10, 0], [14, 0]]); c.fill(); c.translate(0, 20); c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.fillStyle = L.rad(c, -12, -12, 56, ['#fff6c0', '#ffc23a', '#a8640a']); c.fill(); c.strokeStyle = '#7a4a08'; c.lineWidth = 4; c.stroke(); c.beginPath(); for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + k * Math.PI / 5, rr = k % 2 ? 9 : 22; k ? c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr) : c.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fillStyle = '#fff8d8'; c.fill(); c.restore();
  L.finish(c, r, { bloom: 0.55, vignette: 0.6, grain: 5 });
};

// ───────────────────────── Squircle Siege ─────────────────────────
function squircle(c, x, y, s, col, { angry = true, look = [-0.6, 0.3], tilt = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(tilt); c.scale(s, s);
  c.beginPath(); c.ellipse(0, 52, 52, 12, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
  const p = c2 => c2.roundRect(-50, -50, 100, 100, 38);
  L.shape(c, p, L.lin(c, -50, -50, 50, 50, [L.shade(col, 0.4), col, L.shade(col, -0.45)]), { shadow: [-10, -12, L.shade(col, -0.7), 0.5, 8], rim: [8, 8, '#fff6d8', 0.7, 2], stroke: L.shade(col, -0.6), lw: 4 });
  for (const sd of [-1, 1]) L.eye(c, sd * 20, -6, 13, 16, { look, lid: angry ? 0.55 : 0, lidY: -0.25, side: sd, lidColor: col, pr: 0.5 });
  c.beginPath(); c.moveTo(-16, 26); c.quadraticCurveTo(0, 16, 16, 26); c.lineWidth = 5; c.strokeStyle = L.shade(col, -0.7); c.lineCap = 'round'; c.stroke();
  c.restore();
}
L.squircle = squircle;
ART['squircle-siege'] = (c, r) => {
  const hz = 250;
  L.fill(c, L.lin(c, 0, 0, 0, hz, ['#4a6ad8', '#8ab8f0', '#ffe0b0']));
  L.glow(c, 300, hz, 300, '#fff0c8', 0.6);
  for (let i = 0; i < 5; i++) L.cloud(c, r, r.range(0, W), r.range(40, 160), r.range(160, 300), r.range(40, 70), { top: '#ffffff', bottom: '#d8c0d8', a: 0.85 });
  L.ridge(c, r, hz, 50, '#7aa0c8', { base: hz + 30 }); L.ridge(c, r, hz + 20, 30, '#5a9a6a', { base: hz + 60 });
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#7ac85a', '#4aa04a', '#2a7a3a']); c.fillRect(0, hz + 40, W, H);
  const P = L.plane(hz + 30, 560, 640, 1.6);
  for (let k = 0; k < 140; k++) { const X = r.range(-30, 30), Z = r.range(1.2, 40), [x, y] = P(X, Z), s = 640 / Z * 0.25; c.fillStyle = L.rgba(r.pick(['#3a8a3a', '#8ad86a', '#ffffff', '#ffd34a', '#ff7ad1']), 0.7); c.beginPath(); c.arc(x, y, Math.max(1, s * 0.5), 0, TAU); c.fill(); }
  // winding path
  const path = Z => 1.6 * Math.sin(0.55 * Z + 0.289);
  c.beginPath(); for (let Z = 2.0; Z < 45; Z *= 1.03) { const [x, y] = P(path(Z) - 0.8, Z); c.lineTo(x, y); } for (let Z = 45; Z > 2.0; Z /= 1.03) { const [x, y] = P(path(Z) + 0.8, Z); c.lineTo(x, y); } c.closePath();
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#e8c89a', '#c89a6a', '#a87a4a']); c.fill(); c.strokeStyle = 'rgba(90,60,30,0.4)'; c.lineWidth = 3; c.stroke();
  // towers
  const tower = (X, Z, kind) => { const [x, y] = P(X, Z), s = 640 / Z * 0.012; c.save(); c.translate(x, y); c.scale(s, s);
    c.beginPath(); c.ellipse(0, 0, 70, 20, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.3)'; c.fill();
    c.beginPath(); L.poly(c, [[-56, 0], [-46, -170], [46, -170], [56, 0]]); c.fillStyle = L.lin(c, -56, 0, 56, 0, ['#c8c0b0', '#8a8278', '#4a443e']); c.fill();
    for (let y = -20; y > -170; y -= 30) { c.strokeStyle = 'rgba(40,30,20,0.35)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-54, y); c.lineTo(54, y); c.stroke(); }
    for (let k = -2; k <= 2; k++) { c.fillStyle = '#a8a098'; c.fillRect(k * 22 - 9, -196, 18, 28); }
    if (kind === 'crystal') { L.glow(c, 0, -240, 90, '#7ae0ff', 0.8); c.beginPath(); L.poly(c, [[0, -300], [26, -240], [0, -190], [-26, -240]]); c.fillStyle = L.lin(c, -26, 0, 26, 0, ['#e8ffff', '#5ad0ff', '#2a6ad8']); c.fill(); }
    if (kind === 'cannon') { c.save(); c.translate(0, -200); c.rotate(-0.35); c.fillStyle = '#2a2a34'; c.beginPath(); c.roundRect(-10, -18, 90, 36, 12); c.fill(); c.restore(); }
    if (kind === 'frost') { L.glow(c, 0, -230, 80, '#c8f0ff', 0.7); for (let k = 0; k < 6; k++) { c.save(); c.translate(0, -230); c.rotate(k / 6 * TAU); c.strokeStyle = '#e8faff'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -40); c.stroke(); c.restore(); } }
    c.restore(); return [x, y - 230 * s]; };
  const t4 = tower(3.6, 22, 'crystal'), t3 = tower(-3.4, 15, 'frost'), t1 = tower(-3.2, 7, 'crystal'), t2 = tower(2.6, 4.6, 'cannon');
  // squircles marching (far to near)
  const cols = ['#ff6a6a', '#ffb83a', '#a86aff', '#5ad06a', '#4aa8ff'];
  const marchers = [];
  for (let k = 0; k < 18; k++) { const Z = 34 / Math.pow(1.16, k); if (Z < 2.9) break; marchers.push([path(Z) + r.range(-0.35, 0.35), Z, cols[k % 5]]); }
  const hits = [];
  for (const [X, Z, col] of marchers) { const [x, y] = P(X, Z); squircle(c, x, y - 640 / Z * 0.6, 640 / Z * 0.012, col, { tilt: r.range(-0.15, 0.15) }); hits.push([x, y - 640 / Z * 0.6, Z]); }
  // projectiles and hits
  const [ax, ay] = hits[hits.length - 2]; c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.strokeStyle = '#7ae0ff'; c.shadowColor = '#5ad0ff'; c.shadowBlur = 20; c.lineWidth = 8; c.beginPath(); c.moveTo(t1[0], t1[1]); c.lineTo(ax, ay); c.stroke(); c.lineWidth = 3; c.strokeStyle = '#ffffff'; c.stroke(); c.restore();
  burst(c, r, ax, ay, 60, ['#7ae0ff', '#ffffff'], { rays: 12, sparks: 30 });
  const [bx, by] = hits[hits.length - 4]; L.glow(c, bx, by, 120, '#ff8a2a', 0.8); burst(c, r, bx, by, 70, ['#ffcf6a', '#ff6a2a', '#fff4d0'], { rays: 14, sparks: 40 });
  L.smoke(c, r, [[bx, by], [bx + 30, by - 60]], { size: [20, 50], light: '#fff0e0', dark: '#8a7a6a', a: 0.5 });
  c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = 'rgba(200,240,255,0.7)'; c.lineWidth = 3; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(t3[0], t3[1]); c.lineTo(hits[3][0], hits[3][1]); c.stroke(); c.restore();
  for (const [x, y] of [[t2[0] - 60, t2[1] - 30]]) { L.glow(c, x, y, 40, '#ffd08a', 0.9); c.beginPath(); c.arc(x - 100, y - 40, 12, 0, TAU); c.fillStyle = '#2a2a34'; c.fill(); }
  // castle gate in the foreground right
  c.save(); c.translate(1130, 830); c.scale(0.8, 0.8);
  c.beginPath(); L.poly(c, [[-260, 0], [-240, -380], [240, -380], [260, 0]]); c.fillStyle = L.lin(c, -260, 0, 260, 0, ['#9a9288', '#d8d0c4', '#6a645c']); c.fill();
  for (let y = -40; y > -380; y -= 44) for (let x = -250 + ((y / 44) % 2 ? 0 : 30); x < 250; x += 60) { c.strokeStyle = 'rgba(40,30,20,0.25)'; c.lineWidth = 3; c.strokeRect(x, y, 60, 44); }
  for (let k = -3; k <= 3; k++) { c.fillStyle = '#b8b0a4'; c.fillRect(k * 70 - 24, -430, 48, 54); }
  c.beginPath(); c.moveTo(-90, 0); c.lineTo(-90, -160); c.arc(0, -160, 90, Math.PI, 0); c.lineTo(90, 0); c.closePath(); c.fillStyle = '#2a1a10'; c.fill();
  c.strokeStyle = '#4a3a2a'; c.lineWidth = 8; for (let x = -70; x <= 70; x += 28) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, -230); c.stroke(); }
  c.fillStyle = '#e83a3a'; c.beginPath(); L.poly(c, [[0, -430], [0, -560], [90, -530], [0, -500]]); c.fill(); c.strokeStyle = '#4a3a2a'; c.lineWidth = 6; c.beginPath(); c.moveTo(0, -430); c.lineTo(0, -560); c.stroke();
  c.restore();
  L.finish(c, r, { bloom: 0.35, vignette: 0.45, grain: 4, saturate: 1.1 });
};
const burst = (...a) => L.burst(...a);

// ───────────────────────── Cloudkeeper ─────────────────────────
ART['cloudkeeper'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#4a7ad8', '#8ab8f0', '#ffd8c8', '#ffe8c8']));
  L.glow(c, 1050, 160, 360, '#fff4d0', 0.7); L.glow(c, 1050, 160, 60, '#ffffff', 1);
  L.rays(c, r, 1050, 160, 22, { color: '#fff4d8', a: 0.12, len: 1300 });
  for (let i = 0; i < 10; i++) L.cloud(c, r, r.range(-100, 1380), r.range(600, 820), r.range(260, 460), r.range(80, 140), { top: '#ffffff', bottom: '#c0b0e0', a: 0.85 });
  // distant islets
  for (const [x, y, s] of [[180, 220, 0.4], [1180, 420, 0.32], [300, 520, 0.28]]) { c.save(); c.translate(x, y); c.scale(s, s); c.beginPath(); c.moveTo(-160, 0); c.quadraticCurveTo(-60, 260, 0, 300); c.quadraticCurveTo(60, 260, 160, 0); c.closePath(); c.fillStyle = 'rgba(140,110,140,0.6)'; c.fill(); c.beginPath(); c.ellipse(0, 0, 162, 40, 0, 0, TAU); c.fillStyle = 'rgba(120,180,120,0.6)'; c.fill(); c.restore(); }
  // main floating island
  const ix = 600, iy = 470;
  c.beginPath(); c.moveTo(ix - 330, iy); c.quadraticCurveTo(ix - 220, iy + 200, ix - 60, iy + 290); c.lineTo(ix - 20, iy + 340); c.lineTo(ix + 10, iy + 290); c.quadraticCurveTo(ix + 240, iy + 190, ix + 340, iy); c.closePath();
  c.fillStyle = L.lin(c, ix - 330, iy, ix + 340, iy + 300, ['#c89a6a', '#8a5a3a', '#4a2a1a']); c.fill();
  for (let k = 0; k < 12; k++) { c.strokeStyle = 'rgba(60,30,10,0.3)'; c.lineWidth = 3; c.beginPath(); const y = iy + 30 + k * 22; c.moveTo(ix - 300 + k * 22, y); c.lineTo(ix + 300 - k * 22, y + r.range(-6, 6)); c.stroke(); }
  for (let k = 0; k < 6; k++) { const x = ix + r.range(-200, 200); c.strokeStyle = '#6a8a4a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, iy + 40); c.quadraticCurveTo(x + 10, iy + 140, x - 6, iy + r.range(160, 260)); c.stroke(); }
  c.beginPath(); c.ellipse(ix, iy, 342, 80, 0, 0, TAU); c.fillStyle = L.lin(c, 0, iy - 80, 0, iy + 80, ['#a8e07a', '#5aa84a', '#3a7a3a']); c.fill();
  c.beginPath(); c.moveTo(ix - 300, iy + 20); c.quadraticCurveTo(ix - 80, iy - 200, ix + 120, iy - 60); c.quadraticCurveTo(ix + 260, iy - 10, ix + 320, iy + 20); c.closePath(); c.fillStyle = L.lin(c, 0, iy - 160, 0, iy + 20, ['#c8f08a', '#6ab84a']); c.fill();
  // garden rows + flowers
  for (let row = 0; row < 4; row++) for (let k = 0; k < 9; k++) { const x = ix - 200 + k * 46 + row * 12, y = iy - 10 + row * 22; c.fillStyle = '#7a4a2a'; c.beginPath(); c.ellipse(x, y, 18, 6, 0, 0, TAU); c.fill(); c.strokeStyle = '#3a8a2a'; c.lineWidth = 3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 18); c.stroke(); c.beginPath(); c.arc(x, y - 22, 7, 0, TAU); c.fillStyle = r.pick(['#ff6a8a', '#ffd34a', '#ffffff', '#c86aff', '#ff9a3a']); c.fill(); }
  // cottage
  c.save(); c.translate(ix + 160, iy - 70); c.fillStyle = L.lin(c, -50, 0, 50, 0, ['#fff4e0', '#d8c8b0']); c.fillRect(-50, -60, 100, 70); c.beginPath(); L.poly(c, [[-66, -56], [0, -120], [66, -56]]); c.fillStyle = '#d85a4a'; c.fill(); c.fillStyle = '#6a3a2a'; c.fillRect(-12, -30, 24, 40); c.fillStyle = '#ffe08a'; c.fillRect(20, -40, 20, 18); L.glow(c, 30, -32, 30, '#ffd08a', 0.5); c.restore();
  // tree
  c.fillStyle = '#6a4a2a'; c.fillRect(ix - 230, iy - 120, 16, 100); for (const [dx, dy, rr] of [[0, -140, 50], [-30, -120, 36], [30, -116, 40]]) { c.beginPath(); c.arc(ix - 222 + dx, iy + dy, rr, 0, TAU); c.fillStyle = L.rad(c, ix - 236 + dx, iy + dy - 20, rr * 1.4, ['#b8f07a', '#5aa84a', '#2a6a2a']); c.fill(); }
  // rainbow
  c.save(); c.globalCompositeOperation = 'screen'; c.globalAlpha = 0.5; ['#ff4a4a', '#ff9a3a', '#ffe84a', '#5ae06a', '#4aa8ff', '#8a5aff'].forEach((col, k) => { c.strokeStyle = col; c.lineWidth = 12; c.beginPath(); c.arc(ix - 40, iy + 40, 420 - k * 12, Math.PI * 1.08, Math.PI * 1.55); c.stroke(); }); c.restore();
  // the keeper's rain cloud, guided by a glowing gust
  const cx = 420, cy = 190;
  L.glow(c, cx, cy, 260, '#bfe0ff', 0.4);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; for (let k = 0; k < 5; k++) { c.strokeStyle = L.rgba('#e8f8ff', 0.5 - k * 0.06); c.lineWidth = 6 - k; c.beginPath(); c.moveTo(cx - 420 + k * 20, cy + 40 + k * 26); c.bezierCurveTo(cx - 300, cy - 40 + k * 20, cx - 220, cy + 120 + k * 10, cx - 120, cy + 20 + k * 16); c.stroke(); } c.restore();
  for (let k = 0; k < 120; k++) { const x = cx + r.range(-150, 150), y = cy + r.range(40, 300); if (y > iy + 30) continue; c.strokeStyle = 'rgba(180,220,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - 6, y + 22); c.stroke(); }
  L.cloud(c, r, cx, cy + 40, 360, 140, { top: '#ffffff', bottom: '#7a8ab8', puffs: 16 });
  for (let k = 0; k < 10; k++) { const x = cx + r.range(-150, 150), y = iy - 10 + r.range(-10, 30); c.strokeStyle = 'rgba(220,240,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 10, 3, 0, 0, TAU); c.stroke(); }
  L.sparks(c, r, 60, { color: '#ffffff', size: [1, 2.2], glow: 3, a: 0.6 });
  L.finish(c, r, { bloom: 0.35, vignette: 0.35, grain: 4, saturate: 1.08 });
};

// ───────────────────────── Bridgewright ─────────────────────────
ART['bridgewright'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#1a2a5a', '#4a5a9a', '#e88a6a', '#ffc88a']));
  L.glow(c, 640, 560, 420, '#ffcf8a', 0.6);
  // blueprint grid hint
  c.save(); c.strokeStyle = 'rgba(170,210,255,0.12)'; c.lineWidth = 1; for (let x = 0; x < W; x += 32) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, 360); c.stroke(); } for (let y = 0; y < 360; y += 32) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); } c.restore();
  c.fillStyle = L.lin(c, 0, 0, 0, 400, ['rgba(26,42,90,0)', 'rgba(26,42,90,0)']);
  // far canyon walls
  L.ridge(c, r, 520, 80, '#9a5a4a', { base: H }); L.haze(c, 520, 60, '#ffb88a', 0.35);
  // river far below
  c.beginPath(); c.moveTo(470, 800); c.bezierCurveTo(560, 720, 700, 700, 640, 600); c.bezierCurveTo(720, 660, 760, 720, 820, 800); c.closePath(); c.fillStyle = L.lin(c, 0, 620, 0, 800, ['#ffd8a8', '#4a8ad8']); c.fill();
  L.haze(c, 650, 60, '#ffe8d0', 0.4);
  // near cliffs
  const cliff = (pts, light) => { c.beginPath(); L.poly(c, pts); c.fillStyle = L.lin(c, pts[0][0], 0, pts[2][0], 0, light ? ['#d87a4a', '#8a3a2a', '#3a1410'] : ['#3a1410', '#8a3a2a', '#c86a3a']); c.fill(); for (let k = 0; k < 14; k++) { c.strokeStyle = 'rgba(40,10,5,0.35)'; c.lineWidth = 3; const y = 440 + k * 26; c.beginPath(); c.moveTo(pts[0][0], y); c.lineTo(pts[1][0] + (light ? -20 : 20), y + 10); c.stroke(); } };
  cliff([[-20, 460], [150, 460], [230, 800], [-20, 800]], false);
  cliff([[1130, 460], [1300, 460], [1300, 800], [1050, 800]], true);
  // the truss bridge (stress coloured)
  const x0 = 150, x1 = 1130, deckY = 470, n = 8, seg = (x1 - x0) / n, sag = k => Math.sin(k / n * Math.PI) * 14, topY = 300;
  const stress = t => t < 0.5 ? L.mix('#3fe07a', '#ffd34a', t * 2) : L.mix('#ffd34a', '#ff3a3a', (t - 0.5) * 2);
  const beam = (ax, ay, bx, by, t, w = 9) => { c.save(); c.lineCap = 'round'; c.strokeStyle = stress(t); c.lineWidth = w; c.shadowColor = stress(t); c.shadowBlur = t > 0.8 ? 24 : 10; c.beginPath(); c.moveTo(ax, ay); c.lineTo(bx, by); c.stroke(); c.restore(); };
  for (let k = 0; k < n; k++) {
    const ax = x0 + k * seg, bx = ax + seg, ay = deckY + sag(k), by = deckY + sag(k + 1), mid = Math.abs(k + 0.5 - n / 2) / (n / 2), t = 1 - mid;
    beam(ax, ay, bx, by, t * 0.7, 12);
    if (k > 0) beam(ax, topY + sag(k) * 0.5, bx, topY + sag(k + 1) * 0.5, t * 0.6);
    beam(ax, ay, ax, k === 0 ? ay : topY + sag(k) * 0.5, t * 0.5);
    beam(k % 2 ? ax : bx, k % 2 ? ay : by, k % 2 ? bx : ax, (k % 2 ? topY + sag(k + 1) * 0.5 : topY + sag(k) * 0.5), k === 5 ? 1 : t * 0.9);
  }
  beam(x0, deckY, x0 + seg, topY, 0.3); beam(x1, deckY, x1 - seg, topY, 0.3);
  for (let k = 0; k <= n; k++) { const x = x0 + k * seg, y = deckY + sag(k); c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fillStyle = '#e8e8f0'; c.fill(); c.strokeStyle = '#3a3a4a'; c.lineWidth = 3; c.stroke(); }
  // the about-to-snap member
  const sx = x0 + 5.5 * seg, sy = (deckY + topY) / 2 + 6;
  L.glow(c, sx, sy, 90, '#ff3a3a', 0.6); burst(c, r, sx, sy, 40, ['#ffd34a', '#ff6a3a', '#ffffff'], { rays: 10, sparks: 30 });
  // the loaded truck
  const tx = 640, ty = deckY + sag(4) - 4;
  c.save(); c.translate(tx, ty); c.scale(1.2, 1.2);
  c.fillStyle = L.lin(c, 0, -110, 0, 0, ['#ffb23a', '#c86a10']); c.beginPath(); c.roundRect(-170, -110, 230, 90, 8); c.fill();
  for (let k = 0; k < 4; k++) { c.fillStyle = ['#8a5a3a', '#a86a3a', '#7a4a2a', '#9a6a3a'][k]; c.fillRect(-160 + k * 54, -150, 48, 42); c.strokeStyle = 'rgba(0,0,0,0.3)'; c.strokeRect(-160 + k * 54, -150, 48, 42); }
  c.fillStyle = L.lin(c, 60, -100, 140, 0, ['#e8443a', '#8a1a1a']); c.beginPath(); c.moveTo(64, -20); c.lineTo(64, -96); c.lineTo(120, -96); c.lineTo(146, -56); c.lineTo(146, -20); c.closePath(); c.fill();
  c.fillStyle = '#9ad0ff'; c.beginPath(); c.moveTo(78, -88); c.lineTo(114, -88); c.lineTo(134, -58); c.lineTo(78, -58); c.closePath(); c.fill();
  c.fillStyle = '#1a1a22'; for (const x of [-130, -70, 100]) { c.beginPath(); c.arc(x, -12, 22, 0, TAU); c.fill(); c.fillStyle = '#8a8a9a'; c.beginPath(); c.arc(x, -12, 9, 0, TAU); c.fill(); c.fillStyle = '#1a1a22'; }
  L.glow(c, 148, -40, 50, '#fff0c0', 0.8);
  c.restore();
  // birds
  for (let k = 0; k < 6; k++) { const x = r.range(800, 1200), y = r.range(80, 220), s = r.range(6, 12); c.strokeStyle = '#2a2040'; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - s, y); c.quadraticCurveTo(x - s / 2, y - s * 0.6, x, y); c.quadraticCurveTo(x + s / 2, y - s * 0.6, x + s, y); c.stroke(); }
  L.finish(c, r, { bloom: 0.45, vignette: 0.5, grain: 5 });
};

// ───────────────────────── Midnight Kitchen ─────────────────────────
ART['midnight-kitchen'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#0a1424', '#122238', '#1a2234']));
  for (let y = 0; y < 600; y += 40) for (let x = 0; x < W; x += 40) { c.fillStyle = L.shade('#1c3644', r.range(-0.18, 0.04)); c.fillRect(x + 1, y + 1, 38, 38); }
  c.fillStyle = '#04070f'; c.fillRect(60, 60, 230, 210); L.glow(c, 220, 120, 80, '#dfe8ff', 0.6); c.beginPath(); c.arc(220, 120, 32, 0, TAU); c.fillStyle = '#f0f4ff'; c.fill(); L.stars(c, r, 30, { x: 60, y: 60, w: 230, h: 210 });
  c.strokeStyle = '#3a4a5a'; c.lineWidth = 10; c.strokeRect(60, 60, 230, 210); c.beginPath(); c.moveTo(175, 60); c.lineTo(175, 270); c.moveTo(60, 165); c.lineTo(290, 165); c.stroke();
  L.cone(c, 200, 140, 380, 760, 60, 240, '#b8c8ff', 0.07, 20);
  // ticket rail
  c.fillStyle = '#9aa0aa'; c.fillRect(380, 40, 560, 10);
  for (let k = 0; k < 7; k++) { c.save(); c.translate(400 + k * 78, 46); c.rotate(r.range(-0.08, 0.08)); c.fillStyle = k > 4 ? '#fff0d0' : '#ffffff'; c.fillRect(0, 0, 64, 100 + (k % 2) * 16); c.fillStyle = k >= 5 ? '#e83a3a' : '#3a3a4a'; c.fillRect(7, 10, 50, 8); c.fillStyle = 'rgba(40,40,60,0.6)'; for (let j = 0; j < 4; j++) c.fillRect(7, 28 + j * 15, 36 + (j % 2) * 12, 5); c.restore(); }
  L.glow(c, 860, 100, 70, '#ff3a3a', 0.35);
  // clock at 11:59
  c.save(); c.translate(1120, 130); L.glow(c, 0, 0, 120, '#ff5a4a', 0.25); c.beginPath(); c.arc(0, 0, 70, 0, TAU); c.fillStyle = '#f4efe6'; c.fill(); c.lineWidth = 8; c.strokeStyle = '#2a2a34'; c.stroke(); for (let k = 0; k < 12; k++) { c.save(); c.rotate(k / 12 * TAU); c.fillStyle = '#2a2a34'; c.fillRect(-2, -62, 4, 12); c.restore(); }
  c.strokeStyle = '#1a1a22'; c.lineCap = 'round'; c.lineWidth = 7; c.beginPath(); c.moveTo(0, 0); c.lineTo(-3, -38); c.stroke(); c.lineWidth = 5; c.beginPath(); c.moveTo(0, 0); c.lineTo(-5, -56); c.stroke(); c.strokeStyle = '#e83a3a'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(50, -30); c.stroke(); c.restore();
  // heat lamps over the pass with plated dishes
  for (const x of [1000, 1150]) { c.fillStyle = '#2a2a30'; c.fillRect(x - 50, 300, 100, 18); L.cone(c, x, 318, x, 560, 40, 90, '#ffb050', 0.35, 10); L.glow(c, x, 320, 50, '#ff9a3a', 0.7); }
  c.fillStyle = L.lin(c, 0, 560, 0, 600, ['#7a7a86', '#4a4a54']); c.fillRect(900, 556, 380, 24);
  for (const [x, col] of [[990, '#e8a03a'], [1110, '#e85a3a'], [1220, '#7ad06a']]) { c.beginPath(); c.ellipse(x, 548, 56, 14, 0, 0, TAU); c.fillStyle = '#f4f4f0'; c.fill(); c.beginPath(); c.ellipse(x, 540, 30, 12, 0, 0, TAU); c.fillStyle = col; c.fill(); L.smoke(c, r, [[x, 520], [x + 10, 460], [x - 10, 400]], { size: [8, 26], light: '#f0f4fa', dark: '#7a8aa0', a: 0.25 }); }
  // counter + stove
  c.fillStyle = L.lin(c, 0, 600, 0, H, ['#3a3a44', '#121216']); c.fillRect(0, 600, W, H);
  c.fillStyle = '#6a6a76'; c.fillRect(0, 596, W, 8);
  for (const x of [180, 620]) { L.eglow(c, x, 614, 80, 14, '#3a7aff', 0.7); }
  c.fillStyle = L.lin(c, 80, 0, 280, 0, ['#5a5a66', '#c8c8d4', '#4a4a54']); c.beginPath(); c.roundRect(100, 500, 170, 100, 10); c.fill(); c.fillStyle = '#1a1a20'; c.beginPath(); c.ellipse(185, 500, 85, 18, 0, 0, TAU); c.fill();
  L.smoke(c, r, [[185, 490], [200, 400], [170, 300]], { size: [24, 70], light: '#e8eef8', dark: '#5a6a80', a: 0.25 });
  // the chef
  const ox = 450, oy = 560;
  L.glow(c, 820, 360, 420, '#ff8a2a', 0.45);
  c.save(); c.translate(ox, oy);
  L.shape(c, c2 => c2.roundRect(-140, -70, 280, 330, 80), L.lin(c, -140, -70, 140, 260, ['#ffffff', '#e6e4ea', '#9a98a8']), { shadow: [24, -20, '#5a5a78', 0.5, 16], rim: [-14, 4, '#ffb060', 0.95, 3] });
  L.crescent(c, c2 => c2.roundRect(-140, -70, 280, 330, 80), 12, 0, '#9fb8ff', 0.5, 3);
  c.fillStyle = '#c8c6d2'; for (const y of [-10, 50, 110, 170]) { c.beginPath(); c.arc(-34, y, 8, 0, TAU); c.arc(34, y, 8, 0, TAU); c.fill(); }
  c.beginPath(); L.poly(c, [[-60, -74], [60, -74], [0, -10]]); c.fillStyle = '#e83a3a'; c.fill();
  L.shape(c, c2 => c2.arc(0, -160, 88, 0, TAU), L.rad(c, 30, -190, 120, ['#ffd8b0', '#e0a070', '#8a4a28']), { rim: [-10, 4, '#ffcf90', 0.9, 3], shadow: [14, -6, '#5a2a14', 0.4, 10] });
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(-84, -290, 168, 70, 16); c.fill();
  for (const [x, y, rr] of [[-56, -310, 44], [-6, -330, 52], [46, -312, 46], [16, -296, 40]]) { c.beginPath(); c.arc(x, y, rr, 0, TAU); c.fill(); }
  L.crescent(c, c2 => { c2.roundRect(-84, -290, 168, 70, 16); c2.arc(-56, -310, 44, 0, TAU); c2.arc(-6, -330, 52, 0, TAU); c2.arc(46, -312, 46, 0, TAU); }, -12, 0, '#ffb060', 0.9, 3);
  c.fillStyle = 'rgba(0,0,0,0.12)'; c.fillRect(-84, -238, 168, 14);
  for (const s of [-1, 1]) L.eye(c, s * 32 + 12, -178, 15, 17, { look: [1, 0.4], lid: 0.5, lidY: -0.2, side: s, lidColor: '#e0a070', pr: 0.55, brow: ['#3a2010', 7] });
  c.beginPath(); c.ellipse(26, -146, 22, 18, 0, 0, TAU); c.fillStyle = '#e89a6a'; c.fill();
  c.fillStyle = '#3a2010'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(26, -126); c.quadraticCurveTo(26 + s * 40, -136, 26 + s * 62, -112); c.quadraticCurveTo(26 + s * 36, -116, 26, -116); c.fill(); }
  c.strokeStyle = '#ffffff'; c.lineWidth = 46; c.lineCap = 'round'; c.beginPath(); c.moveTo(110, -20); c.lineTo(220, 20); c.lineTo(300, -30); c.stroke();
  L.crescent(c, c2 => { c2.moveTo(110, -43); c2.lineTo(220, -3); c2.lineTo(300, -53); c2.lineTo(300, -7); c2.lineTo(220, 43); c2.lineTo(110, 3); c2.closePath(); }, 0, 12, '#ffb060', 0.6, 3);
  c.beginPath(); c.arc(300, -30, 26, 0, TAU); c.fillStyle = '#e0a070'; c.fill();
  c.strokeStyle = '#2a2a30'; c.lineWidth = 16; c.beginPath(); c.moveTo(300, -30); c.lineTo(370, -54); c.stroke();
  c.restore();
  const px = ox + 470, py = oy - 100;
  c.save(); c.translate(px, py); c.rotate(-0.18); c.beginPath(); c.ellipse(0, 0, 130, 34, 0, 0, TAU); c.fillStyle = L.lin(c, 0, -34, 0, 34, ['#6a6a76', '#1a1a20']); c.fill(); c.beginPath(); c.ellipse(0, -6, 118, 24, 0, 0, TAU); c.fillStyle = '#2a2a30'; c.fill(); c.restore();
  L.flame(c, px, py - 20, -Math.PI / 2 - 0.15, 330, 90, { outer: '#ff4a10', mid: '#ffb03a', core: '#fff6d0' });
  L.flame(c, px - 60, py - 10, -Math.PI / 2 - 0.45, 220, 50, { outer: '#ff5a10', mid: '#ffc04a' });
  L.flame(c, px + 60, py - 14, -Math.PI / 2 + 0.3, 240, 54, { outer: '#ff5a10', mid: '#ffc04a' });
  L.glow(c, px, py - 60, 200, '#ffcf7a', 0.6);
  for (const [x, y, s, col] of [[px - 40, py - 260, 24, '#e83a3a'], [px + 70, py - 300, 18, '#ffd34a'], [px - 120, py - 200, 16, '#5ad06a'], [px + 140, py - 200, 20, '#ff9a6a'], [px + 20, py - 380, 15, '#fff4e0']]) { L.glow(c, x, y, s * 2.5, '#ffb050', 0.4); L.sphere(c, x, y, s, { base: col, spec: 0.5 }); }
  L.sparks(c, r, 110, { x: px - 260, y: 40, w: 520, h: 420, color: '#ffb35a', size: [1, 2.8], len: 12, dir: -1.6 });
  L.finish(c, r, { bloom: 0.55, vignette: 0.6, grain: 5 });
};

// ───────────────────────── Parcel Panic ─────────────────────────
function parcel(c, x, y, s, col, { tape = '#e8d2a0', stamp = null, a = 0 } = {}) {
  c.save(); c.translate(x, y); c.rotate(a);
  c.fillStyle = L.lin(c, -s / 2, -s / 2, s / 2, s / 2, [L.shade(col, 0.25), col, L.shade(col, -0.35)]); c.fillRect(-s / 2, -s / 2, s, s);
  c.fillStyle = L.rgba(tape, 0.85); c.fillRect(-s * 0.08, -s / 2, s * 0.16, s);
  c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 2; c.strokeRect(-s / 2, -s / 2, s, s);
  if (stamp) { c.fillStyle = stamp; c.beginPath(); c.arc(s * 0.22, s * 0.22, s * 0.14, 0, TAU); c.fill(); }
  c.restore();
}
ART['parcel-panic'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#1a1420', '#2a2030', '#3a2a2a']));
  // warehouse shelving
  for (let x = -40; x < W; x += 220) { c.fillStyle = '#3a3038'; c.fillRect(x, 60, 12, 600); c.fillRect(x + 200, 60, 12, 600); for (let y = 120; y < 600; y += 120) { c.fillStyle = '#4a3a40'; c.fillRect(x, y, 212, 10); for (let k = 0; k < 4; k++) { c.fillStyle = L.shade(r.pick(['#c89a6a', '#a87a4a', '#d8aa7a']), -0.3); c.fillRect(x + 16 + k * 46, y - 40, 40, 40); } } }
  for (const x of [200, 640, 1080]) { L.cone(c, x, 0, x, 700, 30, 260, '#ffd8a0', 0.15, 20); L.glow(c, x, 10, 60, '#fff0c8', 0.9); }
  c.fillStyle = 'rgba(10,6,14,0.55)'; c.fillRect(0, 0, W, H);
  c.fillStyle = L.lin(c, 0, 620, 0, H, ['#4a3a34', '#1a1410']); c.fillRect(0, 640, W, H);
  // the van, rear doors flung open
  const vx = 640, vy = 400, vw = 520, vh = 420;
  c.fillStyle = L.lin(c, 0, vy - vh / 2, 0, vy + vh / 2, ['#f4f4f8', '#c8c8d4']); c.beginPath(); c.roundRect(vx - vw / 2 - 40, vy - vh / 2 - 40, vw + 80, vh + 110, 30); c.fill();
  for (const s of [-1, 1]) { c.save(); c.translate(vx + s * (vw / 2 + 40), vy - vh / 2 - 30); c.transform(1, s * -0.12, 0, 1, 0, 0); c.fillStyle = L.lin(c, 0, 0, s * 200, 0, ['#e8e8f0', '#9a9aa8']); c.fillRect(0, 0, s * 200, vh + 60); c.fillStyle = '#e8443a'; c.fillRect(0, vh * 0.55, s * 200, 30); c.fillStyle = 'rgba(160,200,255,0.5)'; c.fillRect(s * 30, 30, s * 140, 120); c.restore(); }
  c.fillStyle = '#e8443a'; c.fillRect(vx - vw / 2 - 40, vy + vh / 2 + 20, vw + 80, 26);
  for (const s of [-1, 1]) { L.glow(c, vx + s * (vw / 2 + 20), vy + vh / 2 + 34, 40, '#ff3a3a', 0.9); }
  // cargo grid
  const cols = 8, rows = 6, cs = vw / cols, gx = vx - vw / 2, gy = vy - vh / 2;
  c.fillStyle = '#2a2430'; c.fillRect(gx, gy, vw, vh);
  c.strokeStyle = 'rgba(255,255,255,0.08)'; c.lineWidth = 1; for (let i = 0; i <= cols; i++) { c.beginPath(); c.moveTo(gx + i * cs, gy); c.lineTo(gx + i * cs, gy + vh); c.stroke(); } for (let j = 0; j <= rows; j++) { c.beginPath(); c.moveTo(gx, gy + j * (vh / rows)); c.lineTo(gx + vw, gy + j * (vh / rows)); c.stroke(); }
  const rh = vh / rows, palette = ['#c89a6a', '#d8aa7a', '#b8864e', '#e8443a', '#4a8ad8', '#e8b23a'];
  const filled = [[1, 1, 1, 0, 1, 1, 0, 1], [1, 1, 1, 1, 1, 1, 1, 1], [1, 0, 1, 1, 1, 0, 1, 1], [1, 1, 1, 1, 1, 1, 1, 1], [0, 0, 1, 1, 0, 1, 1, 0], [0, 0, 0, 1, 0, 0, 1, 0]];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) if (filled[rows - 1 - j][i]) parcel(c, gx + i * cs + cs / 2, gy + vh - j * rh - rh / 2, Math.min(cs, rh) - 6, palette[(i * 3 + j * 5) % 6], { stamp: (i + j) % 5 === 0 ? '#e83a3a' : null });
  // rows clearing (dispatch flash)
  for (const j of [1, 3]) { const y = gy + j * rh; c.save(); c.globalCompositeOperation = 'lighter'; c.fillStyle = L.lin(c, gx, 0, gx + vw, 0, ['rgba(255,220,120,0.1)', 'rgba(255,250,220,0.75)', 'rgba(255,220,120,0.1)']); c.fillRect(gx, y, vw, rh); c.restore(); L.eglow(c, vx, y + rh / 2, vw * 0.7, rh * 0.8, '#ffd36a', 0.6); }
  burst(c, r, gx + vw + 10, gy + 1.5 * rh, 60, ['#ffd36a', '#ffffff'], { rays: 10, sparks: 30 }); burst(c, r, gx - 10, gy + 3.5 * rh, 60, ['#ffd36a', '#ffffff'], { rays: 10, sparks: 30 });
  // incoming parcels (tetromino-shaped), big and blurred toward the camera
  const tet = (x, y, s, shape, col, a, blur = 0) => { c.save(); if (blur) c.filter = `blur(${blur}px)`; c.translate(x, y); c.rotate(a); for (const [i, j] of shape) parcel(c, i * s, j * s, s - 4, col); c.restore(); };
  L.streaks(c, r, 30, -0.9, { x: 900, y: 500, w: 380, h: 300, len: [80, 240], color: '#ffe8c0', a: 0.4 });
  tet(1030, 620, 96, [[0, 0], [1, 0], [2, 0], [1, -1]], '#4a8ad8', -0.35, 2);
  tet(250, 640, 84, [[0, 0], [0, -1], [1, 0], [2, 0]], '#e8b23a', 0.3, 1.5);
  tet(760, 230, 54, [[0, 0], [1, 0], [0, 1], [1, 1]], '#e8443a', 0.12);
  c.save(); c.setLineDash([3, 12]); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 4; c.beginPath(); c.moveTo(800, 270); c.quadraticCurveTo(830, 330, 790, 380); c.stroke(); c.restore();
  L.sparks(c, r, 60, { color: '#ffe0a0', size: [1, 2.4], glow: 3, a: 0.6 });
  L.finish(c, r, { bloom: 0.5, vignette: 0.55, grain: 5 });
};
})();
