// Boarded Up: the dead climbing in through a broken window, and one survivor with a pistol.
/* eslint-disable */
(() => {
  const jag = (r, x0, y0, x1, y1, n, amp) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, k = i && i < n ? (i % 2 ? 1 : -0.35) * r.range(0.5, 1) * amp : 0; const l = Math.hypot(x1 - x0, y1 - y0); return [x0 + (x1 - x0) * t - (y1 - y0) / l * k, y0 + (y1 - y0) * t + (x1 - x0) / l * k]; });
  // A tapered limb through points [x, y, half width].
  const limb = pts => c => {
    const a = [], b = [];
    pts.forEach((p, i) => { const q = pts[Math.max(0, i - 1)], s = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(s[0] - q[0], s[1] - q[1]) || 1, nx = -(s[1] - q[1]) / l, ny = (s[0] - q[0]) / l; a.push([p[0] + nx * p[2], p[1] + ny * p[2]]); b.unshift([p[0] - nx * p[2], p[1] - ny * p[2]]); });
    L.poly(c, [...a, ...b]);
  };
  const OUT = '#0b0f0e';
  // A clawed hand, fingers toward -y. curl bends the fingertips over.
  function hand(c, x, y, s, rot, skin, { curl = 0.4, flip = 1, rim = '#ff9a4a', spread = 1 } = {}) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s * flip, s);
    const dark = L.shade(skin, -0.45), lit = L.shade(skin, 0.14);
    const finger = (x0, y0, a, l, w, k) => {
      const p = [[x0, y0, w]]; let px = x0, py = y0, g = a;
      for (const [q, ww] of [[0.44, 1.05], [0.34, 0.82], [0.24, 0.52]]) { px += Math.sin(g) * l * q; py -= Math.cos(g) * l * q; p.push([px, py, w * ww]); g += k; }
      L.shape(c, limb(p), L.lin(c, x0 - w, y0, x0 + w, y0 - l, [lit, skin, dark]), { rim: [3, 2, rim, 0.55, 1.5], stroke: OUT, lw: 4 });
      L.shape(c, limb([[p[3][0], p[3][1], w * 0.5], [px + Math.sin(g) * l * 0.16, py - Math.cos(g) * l * 0.16, 0.8]]), '#2b2a22', { stroke: OUT, lw: 2.5 });
      for (const q of [p[1], p[2]]) { c.strokeStyle = L.rgba(dark, 0.9); c.lineWidth = 3; c.beginPath(); c.moveTo(q[0] - w * 0.6, q[1] - 2); c.quadraticCurveTo(q[0], q[1] + 5, q[0] + w * 0.6, q[1] - 2); c.stroke(); }
    };
    finger(-36, -34, -0.5 * spread, 92, 13, curl); finger(-13, -50, -0.16 * spread, 112, 14, curl * 0.8); finger(12, -50, 0.14 * spread, 108, 14, -curl * 0.5); finger(34, -36, 0.46 * spread, 88, 12, -curl * 0.8);
    L.shape(c, q => L.poly(q, [[-50, -30], [-26, -56], [22, -58], [48, -38], [46, 10], [30, 46], [-28, 46], [-46, 14]]), L.lin(c, -50, -50, 40, 50, [lit, skin, dark]), { rim: [5, 3, rim, 0.6, 2], stroke: OUT, lw: 4 });
    finger(-42, 8, -1.15, 78, 15, curl * 1.5);
    c.strokeStyle = L.rgba(dark, 0.8); c.lineWidth = 3.5; for (const q of [-26, -4, 18]) { c.beginPath(); c.moveTo(q, -44); c.lineTo(q * 0.7, 10); c.stroke(); }
    c.restore();
  }
  // Head facing the viewer, about 200 wide at s = 1.
  function head(c, r, x, y, s, rot, skin, { hair = '#2b231d', eye = '#e8d26a', rim = '#ff9a4a', back = '#c9d6a0', jaw = 0, look = [0, 0.2], bald = false } = {}) {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    const dark = L.shade(skin, -0.5), mid = L.shade(skin, -0.22), lit = L.shade(skin, 0.18);
    for (const k of [-1, 1]) L.shape(c, q => L.poly(q, [[k * 84, -12], [k * 108, -26], [k * 110, 8], [k * 94, 34], [k * 80, 26]]), L.shade(skin, k < 0 ? -0.1 : -0.35), { stroke: OUT, lw: 5 });
    // hanging jaw behind the skull
    c.save(); c.translate(jaw, 0); c.rotate(jaw * 0.004);
    L.shape(c, q => L.poly(q, [[-66, 58], [-58, 118], [-30, 148], [26, 150], [56, 120], [64, 56]]), L.lin(c, -60, 60, 50, 150, [skin, mid, dark]), { rim: [7, -3, rim, 0.7, 3], stroke: OUT, lw: 5 });
    L.shape(c, q => L.poly(q, [[-46, 50], [-42, 104], [-22, 124], [20, 126], [42, 106], [46, 50]]), '#170d0c');
    L.shape(c, q => L.poly(q, [[-26, 110], [0, 88], [24, 112], [14, 124], [-18, 122]]), '#4a2f2c');
    for (const [a, h] of [[-34, 15], [-20, 20], [-4, 17], [24, 21], [36, 14]]) L.shape(c, q => L.poly(q, [[a - 7, 118 - Math.abs(a) * 0.3], [a - 5, 118 - h - Math.abs(a) * 0.3], [a + 4, 119 - h - Math.abs(a) * 0.3], [a + 7, 119 - Math.abs(a) * 0.3]]), '#c9bd92', { stroke: '#3a2f22', lw: 2 });
    c.restore();
    L.shape(c, q => L.poly(q, [[-94, -40], [-86, -92], [-48, -128], [10, -136], [64, -114], [92, -68], [94, -16], [78, 30], [60, 66], [30, 76], [-34, 74], [-64, 60], [-84, 22]]), L.lin(c, -80, -120, 70, 80, [lit, skin, mid]), { rim: [10, 2, rim, 0.75, 4], stroke: OUT, lw: 6 });
    L.shape(c, q => L.poly(q, [[92, -70], [94, -16], [78, 30], [60, 66], [34, 74], [58, 20], [62, -40]]), L.rgba(dark, 0.55));
    for (const k of [-1, 1]) { L.shape(c, q => L.poly(q, [[k * 76, 6], [k * 60, 20], [k * 44, 62], [k * 62, 54], [k * 76, 26]]), L.rgba(dark, 0.6)); L.shape(c, q => L.poly(q, [[k * 30, 4], [k * 62, -4], [k * 78, 6], [k * 52, 18]]), L.rgba(lit, k < 0 ? 0.75 : 0.3)); }
    // sockets
    for (const k of [-1, 1]) {
      const ex = k * 42, ey = -20 + k * 3;
      L.shape(c, q => L.poly(q, [[ex - 30, ey - 8], [ex - 16, ey - 26], [ex + 16, ey - 26], [ex + 30, ey - 6], [ex + 20, ey + 20], [ex - 18, ey + 22]]), L.rad(c, ex, ey, 34, [[0, '#15110e'], [0.7, '#231b16'], [1, L.shade(skin, -0.62)]]));
      c.beginPath(); c.arc(ex, ey, 14, 0, TAU); c.fillStyle = L.rad(c, ex - 4, ey - 4, 15, [L.shade(eye, 0.5), eye, L.shade(eye, -0.45)]); c.fill();
      c.beginPath(); c.arc(ex + look[0] * 6, ey + look[1] * 6, 4.6, 0, TAU); c.fillStyle = '#17130c'; c.fill();
      L.glow(c, ex, ey, 46, eye, 0.4);
      L.shape(c, q => L.poly(q, [[ex - k * 36, ey - 10 + 6], [ex - k * 30, ey - 22], [ex + k * 30, ey - 38], [ex + k * 36, ey - 18], [ex + k * 6, ey - 16]]), L.lin(c, ex, ey - 38, ex, ey - 8, [lit, mid]), { stroke: L.rgba(OUT, 0.8), lw: 3 });
    }
    L.shape(c, q => L.poly(q, [[-9, 2], [7, 0], [16, 30], [3, 24], [-3, 32], [-15, 28]]), '#1b1411', { stroke: L.rgba(dark, 0.9), lw: 3 });
    // upper teeth and gum
    L.shape(c, q => L.poly(q, [[-50, 50], [-20, 46], [22, 46], [48, 50], [40, 66], [-42, 66]]), '#3a2320', { stroke: OUT, lw: 4 });
    for (const [a, h, w] of [[-36, 20, 7], [-21, 23, 8], [-5, 19, 8], [11, 24, 8], [38, 17, 6]]) L.shape(c, q => L.poly(q, [[a - w, 54], [a + w, 54], [a + w * 0.8, 54 + h], [a - w * 0.7, 52 + h]]), '#d8cba0', { stroke: '#3a2f22', lw: 2 });
    // a split in the brow, stitched shut long ago
    c.strokeStyle = L.rgba(dark, 0.95); c.lineWidth = 5; c.lineJoin = 'round'; c.beginPath(); c.moveTo(18, -112); c.lineTo(28, -84); c.lineTo(20, -66); c.stroke(); c.lineWidth = 3; for (const q of [-104, -90, -76]) { c.beginPath(); c.moveTo(12, q); c.lineTo(36, q + 4); c.stroke(); }
    if (!bald) for (const [a, b, l, g] of [[-82, -70, 64, -0.55], [-62, -104, 76, -0.3], [-36, -124, 64, -0.12], [-8, -134, 52, 0.1], [44, -124, 46, 0.5], [72, -98, 70, 0.3], [88, -66, 52, 0.15]]) L.shape(c, q => L.poly(q, [[a - 17, b + 6], [a - 6, b - 20], [a + 18, b - 14], [a + 20, b + 10], [a + Math.sin(g) * l * 0.6 + 4, b + l * 0.9], [a + Math.sin(g) * l * 0.3 - 5, b + l * 0.5]]), L.lin(c, a, b - 20, a, b + l, [L.shade(hair, 0.16), hair]), { stroke: OUT, lw: 4 });
    c.restore();
  }

  ART['boarded-up'] = (c, r) => {
    const WX0 = 214, WX1 = 1006, WY0 = 74, WY1 = 560;
    // ---- outside: a dead town under a sick moon, something burning down the street
    c.save(); c.beginPath(); c.rect(WX0, WY0, WX1 - WX0, WY1 - WY0); c.clip();
    L.fill(c, L.lin(c, 0, 60, 0, 560, [[0, '#1b2a2c'], [0.45, '#3c4a3e'], [0.75, '#9a5a30'], [1, '#d9702c']]));
    L.glow(c, 640, 250, 420, '#d8dca0', 0.5);
    L.sphere(c, 672, 236, 168, { base: '#dcdcae', dark: '#7d8a62', light: [-0.35, -0.3], terminator: 1.5 });
    for (const [x, y, q] of [[610, 170, 26], [742, 214, 34], [706, 320, 20], [586, 268, 16]]) L.with(c, { a: 0.28 }, () => { c.fillStyle = '#8f9468'; c.beginPath(); c.ellipse(x, y, q, q * 0.8, 0.3, 0, TAU); c.fill(); });
    for (let i = 0; i < 9; i++) L.with(c, { a: 0.35, blur: 14 }, () => { c.fillStyle = '#26302c'; c.beginPath(); c.ellipse(r.range(200, 1020), r.range(90, 300), r.range(90, 200), r.range(10, 24), -0.05, 0, TAU); c.fill(); });
    const town = (base, col, n, hi) => { for (let i = 0; i < n; i++) { const w = r.range(54, 110), x = WX0 - 30 + i * (WX1 - WX0 + 60) / n, h = r.range(hi * 0.45, hi), t = base - h; c.fillStyle = col; c.beginPath(); L.poly(c, [[x, base + 90], [x, t + r.range(0, 30)], [x + w * 0.3, t], [x + w * 0.45, t + r.range(14, 46)], [x + w * 0.7, t + r.range(4, 20)], [x + w, t + r.range(20, 60)], [x + w, base + 90]]); c.fill(); } };
    town(470, '#33403a', 11, 190); L.haze(c, 430, 110, '#e08a44', 0.5); town(520, '#1e2826', 9, 170);
    L.glow(c, 300, 500, 260, '#ff7a28', 0.8); L.glow(c, 930, 520, 220, '#ff7a28', 0.55);
    for (const [x, h] of [[250, 250], [962, 300]]) { c.strokeStyle = '#111917'; c.lineCap = 'round'; const br = (x0, y0, a, l, w) => { const x1 = x0 + Math.cos(a) * l, y1 = y0 + Math.sin(a) * l; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); if (w > 2) { br(x1, y1, a - r.range(0.25, 0.6), l * 0.7, w * 0.62); br(x1, y1, a + r.range(0.2, 0.6), l * 0.72, w * 0.6); } }; br(x, 560, -Math.PI / 2 + (x < 600 ? 0.08 : -0.1), h * 0.5, 16); }
    // the crowd behind
    const crowd = (x, y, s, lean) => { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(lean); L.shape(c, q => L.poly(q, [[-26, -58], [-10, -74], [16, -72], [28, -54], [24, -24], [12, -12], [50, 2], [78, 40], [84, 220], [-84, 220], [-76, 40], [-48, 4], [-12, -12], [-24, -28]]), '#151e1c', { rim: [6, 4, '#ff9a4a', 0.8, 3] }); for (const k of [-1, 1]) { c.fillStyle = '#f0d86e'; c.beginPath(); c.arc(k * 10 + 1, -44, 3.6, 0, TAU); c.fill(); L.glow(c, k * 10 + 1, -44, 20, '#f0d86e', 0.6); } c.restore(); };
    crowd(504, 430, 0.8, -0.08); crowd(846, 420, 0.72, 0.1); crowd(420, 470, 0.9, 0.1); crowd(756, 460, 0.7, -0.05);
    c.restore();

    // ---- the room: dark plaster, lit round the window
    L.layer(c, o => {
      o.fillStyle = L.lin(o, 0, 0, 0, 800, ['#26332f', '#1c2724', '#0f1614']); o.fillRect(0, 0, W, H);
      o.fillStyle = L.lin(o, 0, 430, 0, 800, ['#233c3a', '#0f1b1a']); o.fillRect(0, 430, W, 370); o.fillStyle = '#121b19'; o.fillRect(0, 420, W, 14); o.fillStyle = '#35504b'; o.fillRect(0, 416, W, 4);
      for (const [x, y, w, h] of [[36, 120, 130, 92], [1092, 236, 150, 112]]) { o.save(); o.translate(x, y); L.shape(o, q => L.poly(q, [[0, h * 0.4], [w * 0.2, 0], [w * 0.55, h * 0.1], [w * 0.9, h * 0.05], [w, h * 0.55], [w * 0.75, h], [w * 0.3, h * 0.9]]), '#3b231c', { stroke: '#5c6a5c', lw: 7 }); o.beginPath(); L.poly(o, [[0, h * 0.4], [w * 0.2, 0], [w * 0.55, h * 0.1], [w * 0.9, h * 0.05], [w, h * 0.55], [w * 0.75, h], [w * 0.3, h * 0.9]]); o.clip(); for (let j = 0; j < 7; j++) for (let i = -1; i < 5; i++) { o.fillStyle = r.pick(['#7a4030', '#8c4c37', '#693628']); o.fillRect(i * 44 + (j % 2) * 22, j * 18, 40, 14); } o.restore(); }
      o.strokeStyle = '#0d1412'; o.lineWidth = 4; o.lineJoin = 'round'; for (const p of [[[150, 60], [110, 30], [84, 0]], [[1060, 110], [1100, 84], [1120, 40], [1168, 0]], [[1120, 520], [1156, 470], [1150, 430]]]) { o.beginPath(); p.forEach((q, i) => o[i ? 'lineTo' : 'moveTo'](q[0], q[1])); o.stroke(); }
      o.globalCompositeOperation = 'lighter'; L.eglow(o, 610, 330, 720, 480, '#c8703a', 0.34); L.eglow(o, 610, 690, 640, 170, '#e0803a', 0.28);
      o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; o.fillRect(WX0, WY0, WX1 - WX0, WY1 - WY0);
    });
    // window frame
    const wood = (pts, a, b) => L.shape(c, q => L.poly(q, pts), L.lin(c, pts[0][0], pts[0][1], pts[2][0], pts[2][1], [a, b]), { stroke: OUT, lw: 6 });
    wood([[WX0 - 40, WY0 - 42], [WX1 + 46, WY0 - 34], [WX1 + 40, WY0 + 10], [WX0 - 34, WY0 + 6]], '#7c5a3a', '#4b3424');
    wood([[WX0 - 34, WY0], [WX0 + 10, WY0], [WX0 + 6, WY1 + 6], [WX0 - 38, WY1 + 6]], '#8a6340', '#4b3424'); wood([[WX1 - 8, WY0], [WX1 + 38, WY0], [WX1 + 42, WY1 + 6], [WX1 - 4, WY1 + 6]], '#5a4029', '#7c5636');
    for (const [x0, y0, x1, y1] of [[WX0 - 20, 130, WX0 - 16, 400], [WX1 + 16, 180, WX1 + 20, 470], [360, WY0 - 18, 700, WY0 - 14]]) { c.strokeStyle = 'rgba(30,18,10,.55)'; c.lineWidth = 4; c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0 + 6, y0 + (y1 - y0) * 0.3, x1 - 6, y0 + (y1 - y0) * 0.6, x1, y1); c.stroke(); }
    // teeth of glass
    for (const p of [[[224, 80], [330, 80], [262, 190], [224, 250]], [[420, 80], [520, 80], [466, 142]], [[880, 80], [998, 80], [998, 260], [944, 168]], [[224, 400], [286, 470], [300, 560], [224, 560]], [[998, 380], [998, 560], [904, 560], [950, 470]], [[720, 80], [790, 80], [764, 120]]]) { L.with(c, { a: 0.5 }, () => L.shape(c, q => L.poly(q, p), L.lin(c, p[0][0], p[0][1], p[2][0], p[2][1], ['#cfe0cf', '#4e6a66']))); c.strokeStyle = 'rgba(240,250,225,.85)'; c.lineWidth = 3; c.beginPath(); c.moveTo(p[1][0], p[1][1]); for (const q of p.slice(2)) c.lineTo(q[0], q[1]); c.stroke(); }

    // ---- left zombie, one arm over the sill
    const SK2 = '#7d8d78', SK = '#93a284';
    L.shape(c, q => L.poly(q, [[250, 560], [262, 440], [310, 398], [372, 396], [424, 440], [440, 560]]), L.lin(c, 250, 400, 440, 560, ['#4b5f66', '#26343a']), { rim: [8, 4, '#ff9a4a', 0.6, 3], stroke: OUT, lw: 6 });
    head(c, r, 344, 348, 0.62, -0.16, SK2, { hair: '#3a3a38', jaw: -5, look: [0.5, 0.3], eye: '#e6cf70' });
    // ---- right zombie, ducking under the frame
    L.shape(c, q => L.poly(q, [[790, 560], [806, 430], [862, 392], [930, 404], [974, 470], [984, 560]]), L.lin(c, 790, 400, 980, 560, ['#6a5a3e', '#332a1f']), { rim: [-8, 4, '#ff9a4a', 0.55, 3], stroke: OUT, lw: 6 });
    head(c, r, 884, 352, 0.6, 0.2, '#87927c', { bald: true, jaw: 6, look: [-0.6, 0.3] });

    // sill
    wood([[WX0 - 62, WY1 - 2], [WX1 + 66, WY1 - 2], [WX1 + 84, WY1 + 44], [WX0 - 78, WY1 + 44]], '#a5784a', '#6b4a2e'); c.fillStyle = 'rgba(0,0,0,.45)'; c.fillRect(WX0 - 70, WY1 + 46, WX1 - WX0 + 146, 16);

    // ---- the one in front, already halfway in
    L.shape(c, q => L.poly(q, [[430, 606], [440, 486], [486, 420], [560, 394], [690, 394], [772, 424], [812, 496], [806, 606], ...jag(r, 806, 606, 430, 606, 12, -16).slice(1, -1)]), L.lin(c, 440, 400, 800, 610, ['#8a4a34', '#673628', '#33201b']), { rim: [14, 4, '#ffad5c', 0.7, 5], stroke: OUT, lw: 7 });
    L.shape(c, q => L.poly(q, [[560, 396], [690, 396], [672, 470], [650, 606], [596, 606], [582, 470]]), L.lin(c, 560, 400, 680, 600, ['#77806a', '#454c40']), { stroke: OUT, lw: 5 });
    for (let i = 0; i < 4; i++) { c.strokeStyle = 'rgba(30,26,20,.75)'; c.lineWidth = 5; c.beginPath(); c.moveTo(590 + i * 3, 476 + i * 28); c.quadraticCurveTo(624, 492 + i * 28, 660 - i * 3, 474 + i * 28); c.stroke(); }
    L.shape(c, q => L.poly(q, [[532, 408], [584, 392], [600, 486], [548, 470]]), '#74402f', { stroke: OUT, lw: 5 }); L.shape(c, q => L.poly(q, [[718, 410], [668, 392], [650, 486], [706, 468]]), '#4c2a21', { stroke: OUT, lw: 5 });
    L.shape(c, q => L.poly(q, [[576, 330], [674, 330], [682, 408], [624, 448], [568, 408]]), L.lin(c, 570, 330, 690, 430, [L.shade(SK, -0.2), L.shade(SK, -0.5)]), { stroke: OUT, lw: 5 });
    head(c, r, 622, 266, 1.02, 0.07, SK, { jaw: 8, hair: '#3a2b20', eye: '#f2dc6c' });
    // far arm braced on the sill
    L.shape(c, limb([[724, 424, 14], [776, 466, 44], [838, 540, 36], [806, 604, 27]]), L.lin(c, 770, 440, 850, 610, ['#673628', '#2c1a15']), { rim: [-7, 2, '#ffad5c', 0.45, 3], stroke: OUT, lw: 7 }); hand(c, 790, 632, 0.78, Math.PI + 0.12, SK, { curl: 0.14, flip: -1 });
    // near arm, reaching out of the picture
    L.shape(c, limb([[534, 424, 16], [478, 462, 46], [412, 546, 50], [366, 612, 46]]), L.lin(c, 500, 440, 340, 630, ['#8a4a34', '#552c21']), { rim: [9, 4, '#ffad5c', 0.7, 4], stroke: OUT, lw: 7 });
    L.shape(c, q => L.poly(q, [[322, 566], [420, 600], [410, 652], ...jag(r, 410, 652, 296, 612, 7, 16).slice(1, -1), [296, 612]]), '#683526', { stroke: OUT, lw: 6 });
    L.shape(c, limb([[360, 620, 32], [326, 674, 34]]), L.lin(c, 300, 620, 380, 690, [SK, L.shade(SK, -0.45)]), { stroke: OUT, lw: 6 });
    hand(c, 300, 694, 1.42, -0.5, SK, { curl: 0.55, spread: 1.35 });

    // ---- your pistol
    const gx = 1010, gy = 664, ga = 0.3, pt = (x, y) => [gx + Math.cos(ga) * x - Math.sin(ga) * y, gy + Math.sin(ga) * x + Math.cos(ga) * y], [mx, my] = pt(-262, -76);
    L.glow(c, mx, my, 330, '#ffb347', 0.75);
    c.save(); c.translate(gx, gy); c.rotate(ga);
    L.shape(c, limb([[150, 64, 62], [290, 150, 84], [420, 240, 104]]), L.lin(c, 120, 0, 260, 260, ['#64705a', '#39432f', '#1c231a']), { rim: [8, 8, '#ffc070', 0.7, 4], stroke: OUT, lw: 8 });
    L.shape(c, q => L.poly(q, [[104, 4], [176, 8], [206, 62], [150, 140], [96, 112]]), L.lin(c, 100, 0, 190, 140, ['#7b5836', '#3c2a1b']), { stroke: OUT, lw: 7 });
    L.shape(c, q => L.poly(q, [[14, -36], [96, -36], [128, 118], [44, 132]]), '#2b2320', { stroke: OUT, lw: 7 });
    L.shape(c, q => L.poly(q, [[-226, -66], [110, -66], [122, -34], [40, -18], [-44, -18], [-60, -34], [-226, -34]]), L.lin(c, 0, -66, 0, -18, ['#4a4f50', '#25292b']), { rim: [8, 0, '#ffce86', 0.9, 3], stroke: OUT, lw: 6 });
    L.shape(c, q => L.poly(q, [[-252, -104], [96, -104], [112, -92], [112, -58], [-252, -58]]), L.lin(c, 0, -104, 0, -58, ['#a9aca4', '#6c7272', '#3b4143']), { rim: [12, 3, '#ffd79a', 0.9, 4], stroke: OUT, lw: 6 });
    for (let i = 0; i < 7; i++) { c.fillStyle = 'rgba(20,24,25,.75)'; c.fillRect(38 + i * 9, -98, 4, 34); } L.shape(c, q => L.poly(q, [[-104, -104], [-34, -104], [-34, -82], [-104, -82]]), '#1d2022', { stroke: '#8d918b', lw: 3 }); L.shape(c, q => L.poly(q, [[-238, -104], [-224, -120], [-212, -104]]), '#25292b', { stroke: OUT, lw: 4 }); L.shape(c, q => L.poly(q, [[76, -104], [78, -120], [98, -120], [100, -104]]), '#25292b', { stroke: OUT, lw: 4 });
    c.strokeStyle = OUT; c.lineWidth = 17; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-48, -22); c.lineTo(-44, 24); c.lineTo(20, 30); c.stroke(); c.strokeStyle = '#3c4243'; c.lineWidth = 9; c.stroke();
    // gloved fingers round the grip
    const glove = '#8a6038'; L.shape(c, limb([[92, -24, 22], [30, -34, 19], [-22, -40, 13]]), L.lin(c, 0, -60, 0, -10, [L.shade(glove, 0.2), L.shade(glove, -0.3)]), { stroke: OUT, lw: 6 });
    for (const [y, l, w] of [[22, 92, 19], [58, 96, 20], [94, 84, 18]]) { L.shape(c, limb([[122, y + 6, w], [64, y, w * 1.05], [122 - l, y + 6, w * 0.82]]), L.lin(c, 20, y - 18, 110, y + 22, [L.shade(glove, 0.22), glove, L.shade(glove, -0.4)]), { rim: [6, 3, '#ffc98a', 0.8, 2], stroke: OUT, lw: 6 }); }
    L.shape(c, limb([[112, 10, 24], [10, 6, 15], [-16, 4, 11]]), L.lin(c, -20, -16, 110, 30, [L.shade(glove, 0.24), L.shade(glove, -0.25)]), { rim: [6, 3, '#ffc98a', 0.8, 2], stroke: OUT, lw: 6 });
    c.restore();
    // the shot
    c.save(); c.translate(mx, my); c.rotate(ga); const star = (n, a, b, col, bl) => L.with(c, { gco: 'lighter', blur: bl }, () => { c.fillStyle = col; c.beginPath(); for (let i = 0; i < n * 2; i++) { const t = i / (n * 2) * TAU + Math.PI, k = (i % 2 ? b : a) * (i === 0 ? 1.7 : i % 2 ? 1 : r.range(0.6, 1)); c[i ? 'lineTo' : 'moveTo'](Math.cos(t) * k, Math.sin(t) * k); } c.closePath(); c.fill(); });
    star(7, 130, 40, '#ff8a2a', 10); star(7, 96, 28, '#ffd070', 3); star(6, 54, 20, '#fffbe2', 1); c.restore();
    L.sparks(c, r, 30, { x: mx - 190, y: my - 150, w: 240, h: 200, color: '#ffb35a', size: [1, 2.6], len: 22, dir: Math.PI + ga, glow: 3 });
    { c.save(); c.translate(1106, 452); c.rotate(0.7); L.shape(c, q => L.rr(q, -18, -8, 36, 16, 3), L.lin(c, 0, -8, 0, 8, ['#ffe29a', '#b07a2c']), { stroke: OUT, lw: 4 }); c.restore(); }
    L.sparks(c, r, 46, { y: 60, h: 640, color: '#ff9a4a', size: [0.8, 2.2], glow: 3, a: 0.7 });
    L.cone(c, 600, 120, 560, 900, 200, 520, '#e6c890', 0.13, 30);
    L.finish(c, r, { bloom: 0.34, vignette: 0.6, grain: 6, tint: '#c98a4a', tintA: 0.14, contrast: 1.08, saturate: 1.02 });
  };
})();
