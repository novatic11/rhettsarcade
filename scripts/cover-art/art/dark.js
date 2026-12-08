/* eslint-disable */
(() => {
const { W, H, TAU } = L;
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };
const quad = (c, cam, pts, fill) => { const q = pts.map(cam.P); if (q.some(p => p[2] <= 0.05)) return; c.beginPath(); L.poly(c, q.map(p => [p[0], p[1]])); c.fillStyle = fill; c.fill(); };
const line3 = (c, cam, a, b) => { const p = cam.P(a), q = cam.P(b); if (p[2] <= 0.05 || q[2] <= 0.05) return; c.moveTo(p[0], p[1]); c.lineTo(q[0], q[1]); };

// ───────────────────────── Backrooms: For Science ─────────────────────────
ART['backrooms-for-science'] = (c, r) => {
  const cam = L.camera({ pos: [0.35, 1.55, -0.6], target: [-0.1, 1.45, 30], fov: 72 }), Z = 70;
  L.fill(c, '#3a3218');
  quad(c, cam, [[-2, 0, 0], [2, 0, 0], [2, 0, Z], [-2, 0, Z]], L.lin(c, 0, 800, 0, 380, ['#5a4a26', '#7a6834', '#8a7a46']));
  quad(c, cam, [[-2, 0, 0], [-2, 0, Z], [-2, 3, Z], [-2, 3, 0]], '#bfae5a');
  quad(c, cam, [[2, 0, 0], [2, 3, 0], [2, 3, Z], [2, 0, Z]], '#c8b864');
  quad(c, cam, [[-2, 3, 0], [-2, 3, Z], [2, 3, Z], [2, 3, 0]], '#d8d0a0');
  // wallpaper stripes, mould, skirting
  c.save(); c.lineWidth = 1;
  for (let z = 0.15; z < Z; z += 0.22) { c.strokeStyle = L.rgba('#6a5a24', L.clamp(0.4 - z / 120)); c.beginPath(); line3(c, cam, [-2, 0.1, z], [-2, 3, z]); line3(c, cam, [2, 0.1, z], [2, 3, z]); c.stroke(); }
  c.restore();
  for (const sx of [-2, 2]) { quad(c, cam, [[sx, 0, 0], [sx, 0.12, 0], [sx, 0.12, Z], [sx, 0, Z]], '#8a7a3a'); }
  for (let k = 0; k < 18; k++) { const sx = r.pick([-1.99, 1.99]), z = r.range(1, 20), y = r.range(0.1, 1.2), p = cam.P([sx, y, z]), s = cam.scale(p[2]) * r.range(0.15, 0.5); c.fillStyle = L.rgba('#4a3a14', 0.35); c.beginPath(); c.ellipse(p[0], p[1], s * 0.4, s, 0, 0, TAU); c.fill(); }
  for (let k = 0; k < 30; k++) { const p = cam.P([r.range(-1.8, 1.8), 0.01, r.range(0.5, 25)]), s = cam.scale(p[2]) * r.range(0.2, 0.6); c.fillStyle = L.rgba('#3a2e12', 0.3); c.beginPath(); c.ellipse(p[0], p[1], s, s * 0.3, 0, 0, TAU); c.fill(); }
  // ceiling tiles + fluorescent panels
  c.save(); c.strokeStyle = 'rgba(120,110,70,0.5)'; c.lineWidth = 1.2; c.beginPath();
  for (let x = -2; x <= 2.01; x += 0.6) line3(c, cam, [x, 3, 0], [x, 3, Z]);
  for (let z = 0.6; z < Z; z += 0.6) line3(c, cam, [-2, 3, z], [2, 3, z]);
  c.stroke(); c.restore();
  const panels = [];
  for (let z = 1.8; z < Z; z += 3.0) panels.push(z);
  panels.reverse().forEach((z, k) => { const dead = Math.abs(z - 10.8) < 0.1, flick = Math.abs(z - 16.8) < 0.1; quad(c, cam, [[-0.55, 2.99, z], [-0.55, 2.99, z + 1.2], [0.55, 2.99, z + 1.2], [0.55, 2.99, z]], dead ? '#6a6450' : flick ? '#e8f0d8' : '#fffbe8'); if (!dead) { const p = cam.P([0, 2.98, z + 0.6]); L.eglow(c, p[0], p[1], cam.scale(p[2]) * 1.2, cam.scale(p[2]) * 0.35, '#fff6c8', flick ? 0.35 : 0.6); const f = cam.P([0, 0, z + 0.6]); L.eglow(c, f[0], f[1], cam.scale(f[2]) * 1.6, cam.scale(f[2]) * 0.5, '#fff0b0', 0.15); } });
  // side openings into more rooms
  for (const [sx, z0, z1] of [[-2, 4.5, 6.3], [2, 9, 10.8], [-2, 14, 15.4], [2, 21, 22.2]]) { quad(c, cam, [[sx, 0, z0], [sx, 2.3, z0], [sx, 2.3, z1], [sx, 0, z1]], L.rgba('#2a2410', 0.85)); const p = cam.P([sx, 1.2, (z0 + z1) / 2]); L.glow(c, p[0], p[1], cam.scale(p[2]) * 0.8, '#fff0b0', 0.15); }
  // end of the corridor: a wall with a door, and the entity
  const far = 26;
  quad(c, cam, [[-2, 0, far], [2, 0, far], [2, 3, far], [-2, 3, far]], '#a89a52');
  quad(c, cam, [[-0.6, 0, far - 0.01], [0.6, 0, far - 0.01], [0.6, 2.2, far - 0.01], [-0.6, 2.2, far - 0.01]], '#0e0c06');
  L.haze(c, 400, 120, '#f0e0a0', 0.25);
  const ep = cam.P([0.05, 0, far - 0.5]), es = cam.scale(ep[2]);
  c.save(); c.translate(ep[0], ep[1]); c.filter = 'blur(1.2px)';
  c.fillStyle = '#0a0804';
  c.beginPath(); c.moveTo(-0.12 * es, 0); c.lineTo(-0.07 * es, -1.1 * es); c.lineTo(-0.28 * es, -1.25 * es); c.quadraticCurveTo(-0.45 * es, -1.0 * es, -0.5 * es, -0.4 * es); c.lineTo(-0.44 * es, -0.4 * es); c.quadraticCurveTo(-0.36 * es, -1.0 * es, -0.2 * es, -1.6 * es); c.quadraticCurveTo(-0.3 * es, -2.1 * es, 0, -2.25 * es); c.quadraticCurveTo(0.3 * es, -2.1 * es, 0.2 * es, -1.6 * es); c.quadraticCurveTo(0.36 * es, -1.0 * es, 0.46 * es, -0.3 * es); c.lineTo(0.52 * es, -0.3 * es); c.quadraticCurveTo(0.45 * es, -1.0 * es, 0.28 * es, -1.25 * es); c.lineTo(0.07 * es, -1.1 * es); c.lineTo(0.12 * es, 0); c.closePath(); c.fill();
  c.restore();
  for (const dx of [-0.06, 0.06]) { L.glow(c, ep[0] + dx * es, ep[1] - 1.98 * es, 10, '#ffffff', 1); }
  L.glow(c, ep[0], ep[1] - 1.98 * es, 40, '#fff8e0', 0.4);
  // humid haze + dust
  L.layer(c, o => { o.fillStyle = L.rad(o, 640, 420, 700, [[0, 'rgba(255,240,180,0.25)'], [1, 'rgba(255,240,180,0)']]); o.fillRect(0, 0, W, H); }, { a: 0.8 });
  L.sparks(c, r, 120, { color: '#fff4c8', size: [0.6, 1.6], glow: 2, a: 0.45 });
  // researcher's hand + scanner
  c.save(); c.translate(1010, 700); c.rotate(-0.12);
  c.fillStyle = L.lin(c, 0, 0, 0, 200, ['#e8eef0', '#9aa4ac']); c.beginPath(); c.roundRect(80, 30, 260, 200, 60); c.fill();
  c.beginPath(); c.roundRect(-150, -170, 260, 320, 26); c.fillStyle = L.lin(c, -150, -170, 110, 150, ['#3a3e44', '#1a1c20', '#0a0b0e']); c.fill(); c.strokeStyle = '#5a5e66'; c.lineWidth = 3; c.stroke();
  c.beginPath(); c.roundRect(-126, -146, 212, 150, 10); c.fillStyle = '#04140c'; c.fill();
  c.save(); c.beginPath(); c.roundRect(-126, -146, 212, 150, 10); c.clip();
  L.glow(c, -20, -70, 160, '#3aff8a', 0.35);
  c.strokeStyle = 'rgba(80,255,150,0.18)'; c.lineWidth = 1; for (let x = -126; x < 90; x += 18) { c.beginPath(); c.moveTo(x, -146); c.lineTo(x, 4); c.stroke(); } for (let y = -146; y < 4; y += 18) { c.beginPath(); c.moveTo(-126, y); c.lineTo(86, y); c.stroke(); }
  c.strokeStyle = '#5aff9a'; c.lineWidth = 3; c.shadowColor = '#3aff8a'; c.shadowBlur = 10; c.beginPath(); for (let x = -120; x < 84; x += 4) { const spike = Math.abs(x - 10) < 22 ? Math.sin((x - 10) * 0.5) * 50 : Math.sin(x * 0.2) * 6 + r.range(-3, 3); x === -120 ? c.moveTo(x, -60 + spike) : c.lineTo(x, -60 + spike); } c.stroke();
  c.fillStyle = '#ff3a3a'; c.shadowColor = '#ff3a3a'; c.beginPath(); L.poly(c, [[50, -136], [76, -96], [24, -96]]); c.fill(); c.fillStyle = '#1a0404'; c.fillRect(48, -126, 4, 16); c.fillRect(48, -106, 4, 4);
  c.restore();
  for (const [x, col] of [[-100, '#ff3a3a'], [-60, '#ffd34a'], [-20, '#3aff8a']]) { c.beginPath(); c.arc(x, 50, 12, 0, TAU); c.fillStyle = col; c.fill(); L.glow(c, x, 50, 22, col, 0.5); }
  c.fillStyle = L.lin(c, 0, 0, 0, 120, ['#e8eef0', '#aab4bc']); for (const [x, y] of [[96, -40], [104, 0], [100, 40]]) { c.beginPath(); c.roundRect(x, y, 80, 36, 18); c.fill(); }
  c.restore();
  // camcorder overlay
  c.save(); c.strokeStyle = 'rgba(255,255,255,0.7)'; c.lineWidth = 3; const m = 34, l = 44;
  for (const [x, y, sx, sy] of [[m, m, 1, 1], [W - m, m, -1, 1], [m, H - m, 1, -1], [W - m, H - m, -1, -1]]) { c.beginPath(); c.moveTo(x, y + sy * l); c.lineTo(x, y); c.lineTo(x + sx * l, y); c.stroke(); }
  c.beginPath(); c.arc(70, 72, 9, 0, TAU); c.fillStyle = '#ff3030'; c.fill(); L.glow(c, 70, 72, 24, '#ff3030', 0.6);
  c.strokeRect(W - 120, 60, 54, 24); c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(W - 66, 66, 5, 12); c.fillRect(W - 116, 64, 30, 16);
  c.restore();
  L.finish(c, r, { bloom: 0.45, vignette: 0.75, grain: 9, saturate: 0.95 });
};

// ───────────────────────── Deep Signal ─────────────────────────
ART['deep-signal'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#0c5a78', '#063448', '#031a26', '#010609']));
  L.rays(c, r, 560, -260, 18, { color: '#9fe6ff', a: 0.09, len: 1200, a0: 1.2, a1: 2.0 });
  // the leviathan
  L.layer(c, o => {
    o.fillStyle = '#05212c';
    o.beginPath(); o.moveTo(1400, 380); o.bezierCurveTo(1200, 300, 1000, 420, 880, 560); o.bezierCurveTo(800, 660, 860, 780, 1000, 820); o.lineTo(1400, 820); o.closePath(); o.fill();
    o.beginPath(); o.moveTo(1400, 300); o.bezierCurveTo(1150, 220, 900, 380, 830, 520); o.bezierCurveTo(780, 620, 700, 700, 560, 820); o.lineTo(1400, 820); o.closePath(); o.fill();
    o.beginPath(); o.ellipse(880, 520, 170, 110, -0.5, 0, TAU); o.fill();
    o.fillStyle = '#081c22'; for (let k = 0; k < 9; k++) { o.beginPath(); L.poly(o, [[760 + k * 26, 560 + k * 14], [740 + k * 26, 610 + k * 14], [780 + k * 26, 574 + k * 14]]); o.fill(); }
  }, { blur: 1.5, a: 0.95 });
  for (let k = 0; k < 22; k++) { const t = k / 22, x = L.lerp(1260, 880, t) + r.range(-10, 10), y = L.lerp(330, 470, t) + Math.sin(t * 6) * 30; L.glow(c, x, y, 12, '#5affe8', 0.7); }
  L.glow(c, 820, 470, 140, '#ffcf3a', 0.45); c.beginPath(); c.ellipse(820, 470, 40, 26, -0.4, 0, TAU); c.fillStyle = L.rad(c, 820, 470, 40, ['#fffbe0', '#ffcf3a', '#c86a0a']); c.fill(); c.beginPath(); c.ellipse(824, 470, 6, 22, -0.4, 0, TAU); c.fillStyle = '#100800'; c.fill();
  c.strokeStyle = '#0a2a34'; c.lineWidth = 6; c.beginPath(); c.moveTo(760, 420); c.quadraticCurveTo(690, 300, 610, 330); c.stroke(); L.glow(c, 606, 334, 60, '#8affea', 0.8); L.glow(c, 606, 334, 14, '#ffffff', 1);
  // marine snow
  L.sparks(c, r, 240, { color: '#cfefff', size: [0.6, 1.8], glow: 0, a: 0.5 });
  // jellyfish
  for (const [x, y, s, col] of [[180, 160, 40, '#ff7ad1'], [1120, 140, 30, '#7ad8ff'], [300, 640, 26, '#b07bff'], [1180, 640, 22, '#ff7ad1']]) {
    L.glow(c, x, y, s * 3, col, 0.4); c.beginPath(); c.arc(x, y, s, Math.PI, 0); c.quadraticCurveTo(x, y + s * 0.3, x - s, y); c.fillStyle = L.rgba(col, 0.6); c.fill();
    c.strokeStyle = L.rgba(col, 0.5); c.lineWidth = 2; for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * s * 0.3, y); c.bezierCurveTo(x + k * s * 0.3 + 10, y + s, x + k * s * 0.3 - 10, y + s * 2, x + k * s * 0.3, y + s * 3); c.stroke(); }
  }
  // the submarine
  const sx = 400, sy = 300;
  L.cone(c, sx + 150, sy + 20, 840, 470, 20, 150, '#dff8ff', 0.4, 18);
  for (let k = 0; k < 4; k++) { c.strokeStyle = L.rgba('#7affea', 0.4 - k * 0.08); c.lineWidth = 3; c.beginPath(); c.arc(sx, sy, 120 + k * 70, -0.6, 0.9); c.stroke(); }
  for (let k = 0; k < 40; k++) { const t = r(), x = sx - 170 - t * 220 + r.range(-20, 20), y = sy - t * 160 + r.range(-20, 20), s = r.range(2, 7) * (1 - t * 0.5); c.strokeStyle = 'rgba(200,240,255,0.6)'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, y, s, 0, TAU); c.stroke(); }
  c.save(); c.translate(sx, sy); c.rotate(0.12);
  c.beginPath(); c.ellipse(0, 0, 170, 62, 0, 0, TAU); c.fillStyle = L.lin(c, 0, -62, 0, 62, ['#ffe27a', '#e8a62a', '#7a4a0a']); c.fill();
  L.crescent(c, c2 => c2.ellipse(0, 0, 170, 62, 0, 0, TAU), 0, 12, '#fff6c8', 0.7, 2);
  c.beginPath(); c.roundRect(-40, -104, 90, 50, 14); c.fillStyle = L.lin(c, 0, -104, 0, -54, ['#ffe27a', '#c8861a']); c.fill();
  c.strokeStyle = '#5a3a0a'; c.lineWidth = 5; c.beginPath(); c.moveTo(10, -104); c.lineTo(10, -140); c.lineTo(30, -140); c.stroke();
  for (const x of [-70, -10, 50]) { c.beginPath(); c.arc(x, -4, 18, 0, TAU); c.fillStyle = '#3a2a0a'; c.fill(); c.beginPath(); c.arc(x, -4, 13, 0, TAU); c.fillStyle = L.rad(c, x - 3, -8, 14, ['#fffbe0', '#ffd36a', '#a8640a']); c.fill(); L.glow(c, x, -4, 30, '#ffd36a', 0.5); }
  c.fillStyle = '#5a3a0a'; c.beginPath(); L.poly(c, [[-170, 0], [-206, -40], [-206, 40]]); c.fill();
  c.beginPath(); c.ellipse(-210, 0, 10, 36, 0, 0, TAU); c.fillStyle = '#c8861a'; c.fill();
  c.beginPath(); c.arc(166, 10, 16, 0, TAU); c.fillStyle = '#e8f8ff'; c.fill(); L.glow(c, 166, 10, 50, '#ffffff', 0.9);
  c.strokeStyle = '#3a2a0a'; c.lineWidth = 4; c.beginPath(); c.moveTo(60, 50); c.lineTo(120, 120); c.lineTo(150, 110); c.stroke();
  c.restore();
  // salvage pod beacon on the seabed
  c.fillStyle = L.lin(c, 0, 700, 0, H, ['#04141c', '#010406']); c.beginPath(); c.moveTo(0, 740); c.quadraticCurveTo(300, 690, 620, 760); c.lineTo(620, 800); c.lineTo(0, 800); c.closePath(); c.fill();
  const bx = 250, by = 700; for (let k = 0; k < 3; k++) { c.save(); c.translate(bx, by); c.scale(1, 0.4); c.strokeStyle = L.rgba('#3affc8', 0.6 - k * 0.18); c.lineWidth = 3; c.beginPath(); c.arc(0, 0, 40 + k * 40, 0, TAU); c.stroke(); c.restore(); }
  c.beginPath(); c.roundRect(bx - 36, by - 40, 72, 44, 14); c.fillStyle = L.lin(c, 0, by - 40, 0, by, ['#c8d8e0', '#4a5a64']); c.fill(); L.glow(c, bx, by - 46, 60, '#3affc8', 0.9);
  L.finish(c, r, { bloom: 0.55, vignette: 0.7, grain: 6 });
};

// ───────────────────────── Pocket Heist ─────────────────────────
ART['pocket-heist'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#060a18', '#0c1428', '#0a0e1c']));
  const hz = 560;
  for (let x = 0; x < W; x += 160) { c.fillStyle = L.lin(c, x, 0, x + 160, 0, ['#0e1830', '#152240', '#0e1830']); c.fillRect(x + 3, 0, 154, hz); }
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#1a2440', '#0a0e1a']); c.fillRect(0, hz, W, H - hz);
  for (let k = 0; k < 14; k++) { c.strokeStyle = 'rgba(120,150,220,0.12)'; c.lineWidth = 1; c.beginPath(); c.moveTo(640 + (k - 7) * 30, hz); c.lineTo(640 + (k - 7) * 260, H); c.stroke(); }
  // open vault door with gold glow
  const vx = 900, vy = 330;
  L.glow(c, vx, vy, 420, '#ffc23a', 0.55);
  c.beginPath(); c.arc(vx, vy, 210, 0, TAU); c.fillStyle = '#0a0806'; c.fill();
  c.save(); c.beginPath(); c.arc(vx, vy, 200, 0, TAU); c.clip();
  c.fillStyle = L.rad(c, vx, vy, 220, ['#fff2b0', '#ffc23a', '#a86a0a', '#3a2006']); c.fillRect(vx - 220, vy - 220, 440, 440);
  for (let row = 0; row < 4; row++) for (let k = 0; k < 6 - row; k++) { const x = vx - 150 + k * 60 + row * 30, y = vy + 120 - row * 34; c.beginPath(); L.poly(c, [[x, y], [x + 52, y], [x + 44, y - 26], [x + 8, y - 26]]); c.fillStyle = L.lin(c, x, y - 26, x, y, ['#fff6c0', '#e8a82a', '#8a5a0a']); c.fill(); c.strokeStyle = '#6a4006'; c.lineWidth = 1.5; c.stroke(); }
  c.beginPath(); c.roundRect(vx - 24, vy - 30, 48, 70, 6); c.fillStyle = '#2a1a0a'; c.fill();
  L.glow(c, vx, vy - 70, 90, '#c8f4ff', 0.9); c.beginPath(); L.poly(c, [[vx, vy - 112], [vx + 34, vy - 82], [vx, vy - 38], [vx - 34, vy - 82]]); c.fillStyle = L.lin(c, vx - 34, vy - 112, vx + 34, vy - 38, ['#ffffff', '#9ae0ff', '#3a8ad8']); c.fill();
  c.restore();
  c.lineWidth = 26; c.strokeStyle = L.lin(c, vx - 220, 0, vx + 220, 0, ['#5a6274', '#c8ccd8', '#3a4050']); c.beginPath(); c.arc(vx, vy, 222, 0, TAU); c.stroke();
  c.save(); c.translate(vx + 330, vy); c.transform(0.42, -0.08, 0, 1, 0, 0);
  c.beginPath(); c.arc(0, 0, 210, 0, TAU); c.fillStyle = L.lin(c, -210, 0, 210, 0, ['#8a92a4', '#d8dce8', '#5a6274']); c.fill(); c.lineWidth = 16; c.strokeStyle = '#3a4050'; c.stroke();
  for (let k = 0; k < 8; k++) { c.save(); c.rotate(k / 8 * TAU); c.fillStyle = '#5a6274'; c.fillRect(-12, -200, 24, 60); c.restore(); }
  c.beginPath(); c.arc(0, 0, 60, 0, TAU); c.fillStyle = '#4a5262'; c.fill(); for (let k = 0; k < 3; k++) { c.save(); c.rotate(k / 3 * TAU + 0.3); c.fillStyle = '#c8ccd8'; c.fillRect(-8, -120, 16, 120); c.restore(); }
  c.restore();
  // security camera with view cone
  c.fillStyle = '#2a3040'; c.fillRect(80, 40, 20, 50); at(c, 110, 100, 0.5, 1, c => { c.beginPath(); c.roundRect(-20, -18, 90, 36, 8); c.fillStyle = L.lin(c, 0, -18, 0, 18, ['#c8ccd8', '#5a6274']); c.fill(); c.fillStyle = '#0a0a10'; c.fillRect(66, -12, 10, 24); });
  L.glow(c, 116, 96, 14, '#ff2a2a', 1);
  c.save(); c.globalCompositeOperation = 'lighter'; c.filter = 'blur(10px)'; c.beginPath(); c.moveTo(180, 140); c.lineTo(360, 800); c.lineTo(760, 800); c.closePath(); c.fillStyle = L.lin(c, 180, 140, 500, 800, ['rgba(255,240,170,0.35)', 'rgba(255,240,170,0.05)']); c.fill(); c.restore();
  // guard + dog silhouettes in the doorway with flashlight
  c.fillStyle = '#04060c'; c.fillRect(20, 250, 150, 310); L.glow(c, 95, 300, 120, '#3a5aa8', 0.25);
  c.fillStyle = '#0a0e18'; c.beginPath(); c.arc(90, 330, 26, 0, TAU); c.fill(); c.beginPath(); c.roundRect(56, 356, 68, 120, 18); c.fill(); c.fillRect(62, 470, 22, 90); c.fillRect(96, 470, 22, 90);
  c.beginPath(); c.ellipse(160, 540, 34, 16, 0, 0, TAU); c.fill(); c.beginPath(); c.arc(190, 526, 13, 0, TAU); c.fill(); c.beginPath(); L.poly(c, [[186, 512], [194, 496], [198, 516]]); c.fill();
  L.cone(c, 124, 400, 560, 560, 6, 120, '#fff4d0', 0.3, 14); L.glow(c, 124, 400, 20, '#ffffff', 0.9);
  // laser tripwires
  const lasers = [[0, 420, 1280, 610], [0, 640, 1280, 450], [180, 800, 900, 260], [300, 260, 1100, 800], [0, 520, 1280, 520]];
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (const [x0, y0, x1, y1] of lasers) { for (const [w, a, b] of [[24, 0.18, 10], [6, 0.7, 2], [2, 1, 0]]) { c.filter = b ? `blur(${b}px)` : 'none'; c.strokeStyle = w === 2 ? '#ffd0d0' : L.rgba('#ff2a3a', a); c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); } }
  c.restore();
  L.haze(c, 520, 160, '#ff2a3a', 0.06);
  // the thief threading the gap
  c.save(); c.translate(560, 470); c.rotate(-0.55);
  c.fillStyle = '#10121a'; c.lineCap = 'round'; c.strokeStyle = '#10121a'; c.lineWidth = 26;
  c.beginPath(); c.moveTo(-60, 10); c.lineTo(-140, -30); c.lineTo(-200, 10); c.moveTo(-60, 30); c.lineTo(-130, 70); c.lineTo(-200, 60); c.stroke();
  c.beginPath(); c.moveTo(50, -10); c.lineTo(110, -70); c.lineTo(150, -60); c.moveTo(50, 20); c.lineTo(120, 60); c.stroke();
  c.beginPath(); c.roundRect(-80, -34, 150, 70, 30); c.fill();
  c.beginPath(); c.arc(110, 0, 38, 0, TAU); c.fill();
  c.fillStyle = '#e83a3a'; c.beginPath(); c.roundRect(84, -14, 54, 14, 6); c.fill();
  c.fillStyle = '#f0f0f0'; for (const ex of [98, 122]) { c.beginPath(); c.ellipse(ex, -7, 6, 4, 0, 0, TAU); c.fill(); }
  c.beginPath(); c.arc(-40, -44, 46, 0, TAU); c.fillStyle = '#4a3a2a'; c.fill(); c.fillStyle = '#ffd34a'; c.beginPath(); c.arc(-40, -44, 12, 0, TAU); c.fill();
  L.crescent(c, c2 => { c2.roundRect(-80, -34, 150, 70, 30); c2.arc(110, 0, 38, 0, TAU); }, -6, 8, '#ff5a6a', 0.9, 2);
  L.crescent(c, c2 => { c2.roundRect(-80, -34, 150, 70, 30); c2.arc(110, 0, 38, 0, TAU); }, 6, -6, '#ffc23a', 0.6, 2);
  c.restore();
  L.sparks(c, r, 70, { color: '#ffc8a0', size: [0.6, 1.8], glow: 2, a: 0.4 });
  L.finish(c, r, { bloom: 0.55, vignette: 0.65, grain: 6 });
};

// ───────────────────────── Odd Hours ─────────────────────────
ART['odd-hours'] = (c, r) => {
  L.fill(c, '#04060a');
  // monitor bank
  const cols = 3, rows = 3, mw = 330, mh = 210, ox = 640 - (cols * mw + (cols - 1) * 22) / 2, oy = 60;
  const feeds = ['hall', 'vase', 'statue', 'armor', 'painting', 'dino', 'stairs', 'gallery', 'door'];
  const feed = (kind, x, y, w, h, red) => {
    c.save(); c.beginPath(); c.roundRect(x, y, w, h, 18); c.clip();
    const base = red ? '#2a0806' : '#0a1a16', ink = red ? '#ff6a5a' : '#8affd0';
    c.fillStyle = L.rad(c, x + w / 2, y + h / 2, w * 0.7, [L.shade(base, 0.25), base]); c.fillRect(x, y, w, h);
    c.strokeStyle = L.rgba(ink, 0.35); c.fillStyle = L.rgba(ink, 0.25); c.lineWidth = 2;
    const cx = x + w / 2, by = y + h * 0.82;
    c.beginPath(); c.moveTo(x, by); c.lineTo(x + w, by); c.moveTo(cx, y + h * 0.4); c.lineTo(x, y + h); c.moveTo(cx, y + h * 0.4); c.lineTo(x + w, y + h); c.stroke();
    if (kind === 'hall' || kind === 'gallery') for (let k = 0; k < 3; k++) { c.strokeRect(x + 20 + k * 95, y + 40, 60, 46); }
    if (kind === 'vase') { c.fillRect(cx - 20, by - 70, 40, 70); c.beginPath(); c.ellipse(cx, by - 100, 26, 34, 0, 0, TAU); c.fill(); }
    if (kind === 'armor') { c.beginPath(); c.arc(cx, by - 120, 20, 0, TAU); c.fill(); c.fillRect(cx - 26, by - 100, 52, 70); c.fillRect(cx - 20, by - 30, 14, 30); c.fillRect(cx + 6, by - 30, 14, 30); }
    if (kind === 'painting') { c.strokeRect(cx - 70, y + 30, 140, 100); c.beginPath(); c.arc(cx, y + 80, 24, 0, TAU); c.stroke(); }
    if (kind === 'dino') { c.beginPath(); c.moveTo(cx - 110, by - 40); c.quadraticCurveTo(cx - 40, by - 140, cx + 40, by - 90); c.lineTo(cx + 100, by - 120); c.stroke(); for (let k = 0; k < 8; k++) { c.beginPath(); c.moveTo(cx - 80 + k * 18, by - 80 - Math.sin(k / 8 * Math.PI) * 40); c.lineTo(cx - 80 + k * 18, by - 40); c.stroke(); } }
    if (kind === 'stairs') for (let k = 0; k < 6; k++) c.strokeRect(cx - 90 + k * 20, by - 20 - k * 22, 180 - k * 40, 22);
    if (kind === 'door') { c.strokeRect(cx - 40, by - 140, 80, 140); c.fillStyle = L.rgba(ink, 0.12); c.fillRect(cx - 40, by - 140, 80, 140); }
    if (kind === 'statue') {
      c.fillStyle = L.rgba(ink, 0.5); c.fillRect(cx - 50, by - 40, 100, 40);
      c.fillStyle = L.rgba('#ffb0a0', 0.55); c.beginPath(); c.roundRect(cx - 36, by - 150, 72, 112, 20); c.fill(); c.beginPath(); c.arc(cx + 6, by - 172, 30, 0, TAU); c.fill();
      L.glow(c, cx - 4, by - 176, 30, '#ff2a2a', 1); L.glow(c, cx + 18, by - 176, 30, '#ff2a2a', 1); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(cx - 4, by - 176, 4, 0, TAU); c.arc(cx + 18, by - 176, 4, 0, TAU); c.fill();
    }
    for (let yy = y; yy < y + h; yy += 4) { c.fillStyle = 'rgba(0,0,0,0.25)'; c.fillRect(x, yy, w, 2); }
    c.fillStyle = L.rgba(ink, 0.8); c.fillRect(x + 14, y + 14, 60, 8); c.fillRect(x + w - 54, y + 14, 40, 8);
    if (red) { c.beginPath(); c.arc(x + w - 24, y + h - 24, 8, 0, TAU); c.fillStyle = '#ff2a2a'; c.fill(); }
    c.restore();
    c.beginPath(); c.roundRect(x - 10, y - 10, w + 20, h + 20, 24); c.lineWidth = 14; c.strokeStyle = '#16181e'; c.stroke();
    L.glow(c, x + w / 2, y + h / 2, w * 0.7, red ? '#ff3a2a' : '#3affc8', red ? 0.35 : 0.12);
  };
  c.fillStyle = '#0c0e14'; c.fillRect(ox - 40, oy - 30, cols * mw + 2 * 22 + 80, rows * mh + 2 * 22 + 60);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) { const k = j * cols + i; feed(feeds[k], ox + i * (mw + 22), oy + j * (mh + 22), mw, mh, feeds[k] === 'statue'); }
  // red alert frame on the anomaly feed
  const ax = ox + 2 * (mw + 22), ay = oy; c.save(); c.strokeStyle = '#ff3a2a'; c.lineWidth = 5; c.shadowColor = '#ff2a2a'; c.shadowBlur = 30; c.setLineDash([22, 10]); c.strokeRect(ax - 18, ay - 18, mw + 36, mh + 36); c.restore();
  // desk in front of the bank
  c.fillStyle = L.lin(c, 0, 620, 0, H, ['#1a1c24', '#08090c']); c.beginPath(); L.poly(c, [[0, 640], [W, 640], [W, H], [0, H]]); c.fill();
  L.eglow(c, 640, 650, 600, 60, '#3affc8', 0.15);
  c.fillStyle = '#22252e'; c.beginPath(); c.roundRect(470, 680, 340, 60, 8); c.fill(); c.fillStyle = '#2e323c'; for (let k = 0; k < 13; k++) for (let j = 0; j < 3; j++) c.fillRect(482 + k * 25, 690 + j * 16, 20, 12);
  c.beginPath(); c.roundRect(200, 650, 180, 150, 10); c.fillStyle = '#c8b890'; c.fill(); c.fillStyle = '#3a3a3a'; c.fillRect(250, 640, 80, 20); c.fillStyle = 'rgba(40,40,40,0.6)'; for (let k = 0; k < 5; k++) c.fillRect(220, 680 + k * 20, 120 - (k % 2) * 30, 6); c.strokeStyle = '#e83a3a'; c.lineWidth = 4; c.beginPath(); c.moveTo(224, 760); c.lineTo(236, 772); c.lineTo(258, 748); c.stroke();
  c.beginPath(); c.roundRect(920, 660, 70, 90, 10); c.fillStyle = L.lin(c, 920, 0, 990, 0, ['#e8e4dc', '#9a968c']); c.fill(); c.beginPath(); c.ellipse(955, 662, 35, 9, 0, 0, TAU); c.fillStyle = '#2a1a10'; c.fill();
  L.smoke(c, r, [[955, 650], [965, 600], [945, 550]], { size: [8, 26], light: '#e8eef8', dark: '#5a6a7a', a: 0.25 });
  at(c, 1110, 720, -0.25, 1, c => { c.beginPath(); c.roundRect(-90, -18, 150, 36, 12); c.fillStyle = L.lin(c, 0, -18, 0, 18, ['#3a3e48', '#14161c']); c.fill(); c.beginPath(); c.roundRect(60, -26, 40, 52, 8); c.fillStyle = '#2a2e38'; c.fill(); L.glow(c, 104, 0, 30, '#fff4d0', 0.5); });
  L.finish(c, r, { bloom: 0.55, vignette: 0.7, grain: 9 });
};

// ───────────────────────── The Rooms Between ─────────────────────────
ART['the-rooms-between'] = (c, r) => {
  const tones = ['#a3b49a', '#d8cc94', '#7a9a92', '#b8b09a', '#8aa48a', '#c8be8a', '#6a8a84', '#a8a088'];
  const N = 8, rects = [];
  let cx = 640, cy = 420, w = 1500, h = 1000, rot = 0;
  for (let k = 0; k <= N; k++) { rects.push({ cx, cy, w, h, rot }); cx += (k % 2 ? 26 : -18) * Math.pow(0.66, k) * 2; cy += 8 * Math.pow(0.66, k); w *= 0.6; h *= 0.6; rot += 0.07 * (k % 3 === 2 ? -1 : 1); }
  const corners = (q, sx = 1, sy = 1, dy = 0) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => { const x = a * q.w / 2 * sx, y = b * q.h / 2 * sy + dy; return [q.cx + x * Math.cos(q.rot) - y * Math.sin(q.rot), q.cy + x * Math.sin(q.rot) + y * Math.cos(q.rot)]; });
  L.fill(c, '#0a0c08');
  const deep = rects[N]; L.glow(c, deep.cx, deep.cy, 160, '#fff2c0', 0.9);
  for (let k = N - 1; k >= 0; k--) {
    const F = corners(rects[k]), B = corners(rects[k + 1], 1.7, 1.45, rects[k + 1].h * 0.05), D = corners(rects[k + 1]);
    const tone = tones[k % tones.length], dark = L.clamp(0.25 + (N - k) * 0.06, 0, 0.7);
    L.layer(c, o => {
      const wall = (pts, k2) => { o.beginPath(); L.poly(o, pts); o.fillStyle = L.mix(L.shade(tone, k2), '#0a0c08', dark); o.fill(); };
      wall([F[0], F[1], B[1], B[0]], 0.15); wall([F[3], F[2], B[2], B[3]], -0.45); wall([F[0], B[0], B[3], F[3]], -0.15); wall([F[1], B[1], B[2], F[2]], -0.25);
      o.beginPath(); L.poly(o, B); o.fillStyle = L.mix(tone, '#0a0c08', dark * 0.8); o.fill();
      o.strokeStyle = L.rgba('#000000', 0.25); o.lineWidth = 2; for (let t = 0.1; t < 1; t += 0.12) { o.beginPath(); o.moveTo(L.lerp(F[3][0], F[2][0], t), L.lerp(F[3][1], F[2][1], t)); o.lineTo(L.lerp(B[3][0], B[2][0], t), L.lerp(B[3][1], B[2][1], t)); o.stroke(); }
      o.globalCompositeOperation = 'destination-out'; o.beginPath(); L.poly(o, D); o.fill();
      o.globalCompositeOperation = 'source-over'; o.strokeStyle = L.mix('#e0d29a', '#0a0c08', dark); o.lineWidth = Math.max(2, rects[k + 1].w * 0.025); o.beginPath(); L.poly(o, D); o.stroke();
      o.globalCompositeOperation = 'source-atop'; o.fillStyle = L.rad(o, rects[k + 1].cx, rects[k + 1].cy, rects[k].w * 0.7, [[0, 'rgba(255,240,190,0.28)'], [1, 'rgba(0,0,0,0.35)']]); o.fillRect(0, 0, W, H);
    });
    if (k === 0) { const lp = corners(rects[0], 0.5, 0.92, 0)[0]; }
  }
  // the figure in a far doorway
  const fd = rects[3], fx = fd.cx + fd.w * 0.12, fy = fd.cy + fd.h * 0.5, fh = fd.h * 0.82;
  c.save(); c.translate(fx, fy); c.rotate(fd.rot); c.fillStyle = '#050604';
  c.beginPath(); c.arc(0, -fh * 0.9, fh * 0.07, 0, TAU); c.fill(); c.beginPath(); c.roundRect(-fh * 0.08, -fh * 0.82, fh * 0.16, fh * 0.48, fh * 0.05); c.fill(); c.fillRect(-fh * 0.07, -fh * 0.36, fh * 0.05, fh * 0.36); c.fillRect(fh * 0.02, -fh * 0.36, fh * 0.05, fh * 0.36);
  c.restore();
  L.glow(c, fx - 2, fy - fh * 0.9, 8, '#ffffff', 0.9);
  // flashlight sweeping in from below left
  L.cone(c, 140, 900, 700, 420, 30, 260, '#fff4d0', 0.28, 22);
  L.eglow(c, 640, 430, 260, 160, '#fff4d0', 0.18);
  // supply crate in the foreground
  c.save(); c.translate(1010, 640); c.rotate(-0.06);
  c.beginPath(); L.poly(c, [[-150, -60], [130, -60], [190, -110], [-90, -110]]); c.fillStyle = '#5a6a52'; c.fill();
  c.beginPath(); c.roundRect(-150, -60, 280, 190, 6); c.fillStyle = L.lin(c, -150, -60, 130, 130, ['#6a7a60', '#3a4636', '#1e241c']); c.fill();
  c.beginPath(); L.poly(c, [[130, -60], [190, -110], [190, 80], [130, 130]]); c.fillStyle = '#2a3226'; c.fill();
  c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 4; c.strokeRect(-140, -50, 260, 170);
  L.glow(c, -10, 34, 80, '#9aff8a', 0.6); c.fillStyle = '#c8ffb8'; c.fillRect(-34, 22, 48, 16); c.fillRect(-18, 6, 16, 48);
  c.restore();
  L.sparks(c, r, 120, { color: '#fff4d0', size: [0.6, 1.6], glow: 2, a: 0.45 });
  L.finish(c, r, { bloom: 0.45, vignette: 0.75, grain: 8, saturate: 0.95 });
};
})();
