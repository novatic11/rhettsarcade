// Mech Frontlines VR: the same fight as the Mech Frontlines cover, seen from the pilot's seat.
ART['mech-frontlines-vr'] = (c, r) => {
  const o = document.createElement('canvas'); o.width = 1280; o.height = 800;
  ART['mech-frontlines'](o.getContext('2d'), r);
  c.drawImage(o, 540, 0, 740, 462, 0, -20, 1280, 800);
  const poly = (p, f, s = '#16131c', w = 6) => { c.beginPath(); p.forEach(([x, y], i) => i ? c.lineTo(x, y) : c.moveTo(x, y)); c.closePath(); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = w; c.lineJoin = 'round'; c.stroke(); } };
  const grad = (x0, y0, x1, y1, ...s) => { const g = c.createLinearGradient(x0, y0, x1, y1); s.forEach((k, i) => g.addColorStop(i / (s.length - 1), k)); return g; };
  const glow = (col, b, fn) => { c.save(); c.shadowColor = col; c.shadowBlur = b; fn(); c.restore(); };
  const box = (x, y, w, h, q, f, s, lw) => { c.beginPath(); c.roundRect(x, y, w, h, q); c.fillStyle = f; c.fill(); if (s) { c.strokeStyle = s; c.lineWidth = lw || 6; c.stroke(); } };
  // windscreen frame
  for (const m of [0, 1]) { c.save(); if (m) { c.translate(1280, 0); c.scale(-1, 1); }
    poly([[-10, -10], [190, -10], [70, 560], [-10, 620]], grad(0, 0, 180, 60, '#1c2a55', '#3b5596'));
    poly([[190, -10], [226, -10], [104, 560], [70, 560]], grad(150, 200, 200, 210, '#ffb02e', '#c97410'));
    c.restore(); }
  poly([[-10, -10], [1290, -10], [1290, 34], [1020, 62], [260, 62], [-10, 34]], grad(0, 0, 0, 62, '#1c2a55', '#3b5596'));
  // dashboard
  poly([[-10, 590], [180, 530], [1100, 530], [1290, 590], [1290, 810], [-10, 810]], grad(0, 530, 0, 800, '#3b5596', '#131a33'));
  c.save(); c.beginPath(); c.rect(190, 540, 900, 18); c.clip(); for (let x = 150; x < 1120; x += 44) poly([[x, 560], [x + 22, 560], [x + 44, 538], [x + 22, 538]], '#ffc93c', null); c.restore();
  // health: solid blocks
  box(400, 444, 480, 92, 14, grad(0, 444, 0, 536, '#39404c', '#1b1f29'), '#16131c');
  for (let i = 0; i < 12; i++) { const on = i < 9; glow('#7dff9a', on ? 16 : 0, () => box(424 + i * 36, 462, 28, 32, 4, on ? '#7dff9a' : '#26352f')); if (i < 7) glow('#58b8ff', 12, () => box(424 + i * 36, 506, 28, 14, 3, '#58b8ff')); }
  // radar
  c.save(); c.translate(640, 690); c.scale(1, .56);
  c.beginPath(); c.arc(0, 12, 214, 0, 7); c.fillStyle = '#16131c'; c.fill(); c.beginPath(); c.arc(0, 0, 202, 0, 7); c.fillStyle = '#4a5468'; c.fill(); c.beginPath(); c.arc(0, 0, 180, 0, 7); c.fillStyle = '#07191d'; c.fill();
  glow('#4de8cf', 18, () => { c.strokeStyle = '#4de8cf'; c.lineWidth = 5; for (const k of [60, 118, 174]) { c.beginPath(); c.arc(0, 0, k, 0, 7); c.stroke(); } }); c.restore();
  for (const [x, y, h] of [[540, 690, 34], [590, 740, 24], [716, 744, 28], [750, 680, 40]]) { box(x, y - h, 34, h, 2, '#4de8cf66'); box(x, y - h, 34, 8, 2, '#4de8cfaa'); }
  glow('#ff4a30', 26, () => box(640, 612, 30, 34, 4, '#ff5a3c')); glow('#fff', 14, () => poly([[640, 664], [658, 706], [622, 706]], '#fff', null));
  // keys you push
  const key = (x, y, w, h, top, side, down, draw) => { box(x - 12, y - 12, w + 24, h + 40, 14, '#191d27', '#0d0f16'); glow(top, 26, () => box(x, y + (down ? 16 : 10), w, h, 14, side)); box(x, y + (down ? 8 : -12), w, h, 14, top); c.save(); c.translate(x + w / 2, y + h / 2 + (down ? 8 : -12)); draw(); c.restore(); };
  const ink = '#1a120a';
  key(120, 634, 110, 84, '#ffb02e', '#a8650a', 0, () => poly([[10, -34], [-26, 8], [-2, 8], [-12, 36], [26, -8], [2, -8]], ink, null));
  key(280, 634, 110, 84, '#58b8ff', '#1f63a0', 0, () => { c.strokeStyle = ink; c.lineWidth = 9; c.beginPath(); c.arc(0, 0, 24, 0, 7); c.moveTo(0, -36); c.lineTo(0, 36); c.moveTo(-36, 0); c.lineTo(36, 0); c.stroke(); });
  key(930, 612, 170, 130, '#ff4a30', '#9c1c10', 1, () => { c.fillStyle = '#fff2d8'; for (const [x, y, w, h] of [[-15, -50, 30, 20], [-52, -28, 104, 24], [-52, -4, 20, 30], [32, -4, 20, 30], [-26, -4, 52, 24], [-26, 20, 20, 32], [6, 20, 20, 32]]) c.fillRect(x, y, w, h); });
  // your hand, pushing the big one
  c.save(); c.translate(1090, 690); c.rotate(-.42);
  const m1 = grad(0, -60, 0, 110, '#ffcf5a', '#d47c12'), dk = grad(0, -40, 0, 60, '#4b5362', '#1d222c');
  poly([[150, -50], [330, -70], [330, 150], [150, 120]], grad(0, -60, 0, 150, '#3b5596', '#16203f')); box(120, -56, 46, 184, 12, dk, '#16131c');
  box(-10, -48, 146, 166, 20, m1, '#16131c'); for (let i = 0; i < 3; i++) box(-46, -2 + i * 40, 70, 36, 12, dk, '#16131c');
  box(-118, -50, 78, 38, 12, dk, '#16131c'); box(-52, -52, 66, 42, 12, m1, '#16131c'); c.restore();
  glow('#ffd28a', 30, () => { c.strokeStyle = '#ffe7bd'; c.lineWidth = 5; c.lineCap = 'round'; for (let i = 0; i < 7; i++) { const a = -2.9 + i * .33; c.beginPath(); c.moveTo(1000 + Math.cos(a) * 118, 680 + Math.sin(a) * 96); c.lineTo(1000 + Math.cos(a) * 150, 680 + Math.sin(a) * 124); c.stroke(); } });
  const v = c.createRadialGradient(640, 380, 420, 640, 400, 860); v.addColorStop(0, '#0000'); v.addColorStop(1, '#06040ccc'); c.fillStyle = v; c.fillRect(0, 0, 1280, 800);
};
