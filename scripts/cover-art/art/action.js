/* eslint-disable */
(() => {
const { W, H, TAU } = L;
// Rounded square path centered at (x, y).
const sq = (x, y, s, a = 0, k = 0.2) => c => { const m = c.getTransform(); c.translate(x, y); c.rotate(a); c.roundRect(-s / 2, -s / 2, s, s, s * k); c.setTransform(m); };
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };

function floorGrid(c, P, { xs = [-30, 30, 2], zs = [1.3, 60], color = '#7ff0c8', a = 0.25, lw = 1.2 } = {}) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineWidth = lw;
  for (let X = xs[0]; X <= xs[1]; X += xs[2]) { const p0 = P(X, zs[0]), p1 = P(X, zs[1]); c.strokeStyle = L.lin(c, p0[0], p0[1], p1[0], p1[1], [[0, L.rgba(color, a)], [1, L.rgba(color, 0)]]); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
  for (let Z = zs[0]; Z < zs[1]; Z *= 1.22) { const p0 = P(xs[0] * 2, Z), p1 = P(xs[1] * 2, Z); c.strokeStyle = L.rgba(color, a * L.clamp(1.6 / Z)); c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke(); }
  c.restore();
}
function bolt(c, x0, y0, x1, y1, color, w = 10) {
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  c.strokeStyle = L.rgba(color, 0.35); c.lineWidth = w * 2.6; c.filter = 'blur(6px)'; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
  c.filter = 'none'; c.strokeStyle = L.rgba(color, 0.9); c.lineWidth = w; c.stroke();
  c.strokeStyle = '#ffffff'; c.lineWidth = w * 0.4; c.stroke(); c.restore();
}
function burst(c, r, x, y, size, colors, { rays = 18, sparks = 60 } = {}) {
  L.glow(c, x, y, size * 1.6, colors[0], 0.55);
  L.glow(c, x, y, size * 0.7, '#ffffff', 0.9);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < rays; i++) {
    const a = r() * TAU, l = size * r.range(0.5, 1.5), w = r.range(2, 7);
    c.strokeStyle = L.lin(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, [[0, 'rgba(255,255,255,0.9)'], [1, L.rgba(r.pick(colors), 0)]]);
    c.lineWidth = w; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  for (let i = 0; i < sparks; i++) {
    const a = r() * TAU, d = size * r.range(0.3, 2.4), l = r.range(8, 34), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, col = r.pick(colors);
    c.strokeStyle = L.rgba(L.shade(col, 0.4), r.range(0.5, 1)); c.lineWidth = r.range(1.5, 4);
    c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(a) * l, py - Math.sin(a) * l); c.stroke();
  }
  c.restore();
}
L.bolt = bolt; L.burst = burst; L.sq = sq; L.at = at; L.floorGrid = floorGrid;

// ───────────────────────── Square Off ─────────────────────────
ART['square-off'] = (c, r) => {
  const hz = 520, P = L.plane(hz, 640, 760, 1.7);
  L.fill(c, L.lin(c, 0, 0, 0, hz, ['#02050a', '#08111c', '#10202f']));
  for (let i = 0; i < 10; i++) {
    const x = -60 + i * 150;
    c.fillStyle = L.lin(c, 0, 150, 0, hz, ['#0a1520', '#13263a']); c.fillRect(x + 5, 150, 140, hz - 150);
    c.fillStyle = 'rgba(160,220,255,0.07)'; c.fillRect(x + 5, 150, 140, 2);
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x + 5, hz - 70, 140, 70);
    for (let k = 0; k < 7; k++) { c.fillStyle = k % 2 ? 'rgba(255,170,80,0.18)' : 'rgba(0,0,0,0.2)'; c.beginPath(); c.moveTo(x + 5 + k * 20, hz - 70); c.lineTo(x + 25 + k * 20, hz - 70); c.lineTo(x + 5 + k * 20, hz - 50); c.closePath(); c.fill(); }
    const col = i % 2 ? '#ffb070' : '#7ff0c8';
    L.glow(c, x + 75, 175, 90, col, 0.22); c.fillStyle = L.shade(col, 0.5); c.fillRect(x + 35, 171, 80, 4);
  }
  // floor
  c.fillStyle = L.lin(c, 0, hz, 0, H, ['#122230', '#070c13']); c.fillRect(0, hz, W, H - hz);
  L.eglow(c, 900, hz + 60, 420, 70, '#ff8a3d', 0.32);
  L.eglow(c, 290, 700, 220, 50, '#5df2be', 0.32);
  floorGrid(c, P, { color: '#8fd8ff', a: 0.22 });
  L.haze(c, hz, 70, '#5c8ea8', 0.18);
  // spotlights
  L.cone(c, 930, -60, 920, 700, 40, 330, '#ffb47a', 0.2, 24);
  L.cone(c, 260, -60, 300, 760, 30, 210, '#7ff0c8', 0.13, 24);

  // floating upgrade cards (choose for yourself… and for the boss)
  const card = (x, y, a, col, icon) => at(c, x, y, a, 1, c => {
    L.glow(c, 0, 0, 170, col, 0.25);
    c.beginPath(); c.roundRect(-70, -95, 140, 190, 14); c.fillStyle = L.lin(c, 0, -95, 0, 95, [L.rgba(col, 0.32), L.rgba('#0b1520', 0.75)]); c.fill();
    c.lineWidth = 3; c.strokeStyle = L.rgba(L.shade(col, 0.4), 0.95); c.shadowColor = col; c.shadowBlur = 18; c.stroke(); c.shadowBlur = 0;
    c.beginPath(); c.roundRect(-52, -76, 104, 92, 10); c.fillStyle = L.rgba(col, 0.18); c.fill();
    c.fillStyle = L.rgba('#ffffff', 0.55); c.fillRect(-48, 34, 96, 7); c.fillRect(-48, 50, 70, 7); c.fillRect(-48, 66, 84, 7);
    icon(c);
  });
  card(420, 210, -0.14, '#6ff3c4', c => { c.beginPath(); L.poly(c, [[8, -70], [-24, -26], [0, -26], [-10, 8], [26, -40], [2, -40]]); c.fillStyle = '#e8fff6'; c.shadowColor = '#6ff3c4'; c.shadowBlur = 16; c.fill(); });
  card(590, 170, 0.12, '#ff9a52', c => { c.fillStyle = '#fff0df'; c.shadowColor = '#ff8a3d'; c.shadowBlur = 16; c.beginPath(); c.arc(0, -36, 26, 0, TAU); c.fill(); c.fillRect(-16, -18, 32, 20); c.shadowBlur = 0; c.fillStyle = '#5a1d0b'; c.beginPath(); c.arc(-10, -38, 7, 0, TAU); c.arc(10, -38, 7, 0, TAU); c.fill(); c.fillRect(-9, -8, 4, 10); c.fillRect(-2, -8, 4, 10); c.fillRect(5, -8, 4, 10); });

  // boss cannons
  const barrel = (bx, by, len, wid) => {
    const ang = Math.atan2(560 - by, 470 - bx);
    at(c, bx, by, ang, 1, c => {
      c.beginPath(); c.roundRect(0, -wid / 2, len, wid, 10); c.fillStyle = L.lin(c, 0, -wid / 2, 0, wid / 2, ['#5d6b78', '#2a323b', '#0f1418']); c.fill();
      for (const k of [0.3, 0.55]) { c.fillStyle = '#e8763a'; c.fillRect(len * k, -wid / 2, 12, wid); }
      c.beginPath(); c.roundRect(len - 20, -wid / 2 - 8, 30, wid + 16, 6); c.fillStyle = '#1b2127'; c.fill();
      L.glow(c, len + 16, 0, 90, '#ff7a2a', 0.85); L.glow(c, len + 10, 0, 28, '#fff2c0', 1);
    });
  };
  barrel(760, 390, 210, 62); barrel(770, 500, 170, 52);

  // the boss
  const bx = 930, by = 330, bs = 450, ba = 0.07;
  const body = sq(bx, by, bs, ba, 0.15);
  at(c, bx, by, ba, 1, c => { // spikes / bolted-on upgrades
    for (const sx of [-150, -50, 50, 150]) { c.beginPath(); L.poly(c, [[sx - 34, -bs / 2 + 10], [sx, -bs / 2 - 70 - Math.abs(sx) * -0.1], [sx + 34, -bs / 2 + 10]]); c.fillStyle = L.lin(c, sx - 30, 0, sx + 30, 0, ['#cfd8df', '#6c7985', '#2b3540']); c.fill(); }
  });
  L.shape(c, body, L.lin(c, bx - 200, by - 240, bx + 120, by + 240, ['#ffd3a0', '#f59a52', '#c8532a', '#5a1d0e']), {
    shadow: [-50, -50, '#2a0904', 0.75, 26], rim: [16, 2, '#9fffe0', 0.9, 3], glow: ['rgba(255,120,50,0.45)', 60],
  });
  L.crescent(c, body, 0, 12, '#ffe7c8', 0.8, 2);
  at(c, bx, by, ba, 1, c => {
    c.strokeStyle = 'rgba(70,20,8,0.55)'; c.lineWidth = 4;
    c.beginPath(); c.roundRect(-bs / 2 + 26, -bs / 2 + 26, bs - 52, bs - 52, 40); c.stroke();
    c.fillStyle = 'rgba(60,18,6,0.6)'; for (const [x, y] of [[-190, -190], [190, -190], [-190, 190], [190, 190], [0, -195], [0, 195]]) { c.beginPath(); c.arc(x, y, 7, 0, TAU); c.fill(); }
    // brow plate
    c.beginPath(); L.poly(c, [[-200, -128], [-10, -40], [10, -40], [200, -128], [200, -92], [10, -6], [-10, -6], [-200, -92]]);
    c.fillStyle = L.lin(c, 0, -130, 0, 0, ['#3b4651', '#151b21']); c.fill();
    const eyeOpts = { lid: 0.55, lidY: -0.3, lidColor: '#e98446', look: [-0.9, 0.45], white: '#fff6e0', iris: '#ff5a1f', pr: 0.36 };
    L.eye(c, -98, 10, 64, 52, { ...eyeOpts, side: -1, glow: '#ff6a2a' });
    L.eye(c, 98, 10, 64, 52, { ...eyeOpts, side: 1, glow: '#ff6a2a' });
    // gritted teeth
    c.beginPath(); c.roundRect(-118, 92, 236, 74, 16); c.fillStyle = '#2b0b05'; c.fill();
    c.beginPath(); c.roundRect(-110, 98, 220, 62, 12); c.fillStyle = L.lin(c, 0, 98, 0, 160, ['#fff8ea', '#e8c9a6']); c.fill();
    c.strokeStyle = '#4a170a'; c.lineWidth = 4; c.beginPath(); c.moveTo(-110, 129); c.lineTo(110, 129); for (let k = -82; k <= 82; k += 27.5) { c.moveTo(k, 98); c.lineTo(k, 160); } c.stroke();
  });

  // hero dash
  const hx = 300, hy = 612, hs = 122, ha = -0.14;
  L.streaks(c, r, 40, 0, { x: -80, y: 540, w: 360, h: 150, len: [80, 260], color: '#8fffd6', a: 0.5, width: [1.5, 4] });
  for (let i = 5; i >= 1; i--) L.shape(c, sq(hx - i * 46, hy + i * 6, hs, ha, 0.22), L.rgba('#6ff3c4', 0.08 + (5 - i) * 0.03), {});
  // bolts and incoming fire
  for (let i = 0; i < 4; i++) { const t0 = 0.08 + i * 0.23, x0 = L.lerp(372, 598, t0), y0 = L.lerp(570, 486, t0); bolt(c, x0, y0, x0 + 46, y0 - 17, '#6ff3c4', 9); }
  for (const [ox, oy] of [[700, 480], [742, 530]]) { L.glow(c, ox - 40, oy, 70, '#ff8a3d', 0.75); L.glow(c, ox - 40, oy, 22, '#fff0c8', 1); }
  burst(c, r, 610, 484, 120, ['#ffb070', '#7ff0c8', '#fff2c8'], { rays: 22, sparks: 80 });
  const hero = sq(hx, hy, hs, ha, 0.22);
  at(c, hx, hy, ha, 1, c => { c.beginPath(); c.roundRect(40, -26, 70, 30, 8); c.fillStyle = L.lin(c, 0, -26, 0, 4, ['#d9e4ea', '#56636e']); c.fill(); L.glow(c, 116, -11, 50, '#9fffe0', 0.9); });
  L.shape(c, hero, L.lin(c, hx - 60, hy - 60, hx + 60, hy + 60, ['#e6fff3', '#7ee8bd', '#2a8f72', '#0f3d34']), {
    shadow: [-22, -22, '#06231c', 0.7, 10], rim: [-9, 3, '#ffb070', 0.95, 2.5], glow: ['rgba(110,243,196,0.55)', 40],
  });
  at(c, hx, hy, ha, 1, c => {
    const e = { lid: 0.42, lidY: -0.28, lidColor: '#6fdcb0', look: [0.85, -0.2], pr: 0.5 };
    L.eye(c, -22, -10, 17, 22, { ...e, side: -1 }); L.eye(c, 24, -10, 17, 22, { ...e, side: 1 });
  });

  L.sparks(c, r, 70, { y: 80, h: 560, color: '#ffb070', size: [1, 2.6], len: 10, dir: -1.2 });
  L.haze(c, 760, 80, '#0a1724', 0.6);
  L.finish(c, r, { bloom: 0.55, vignette: 0.6, grain: 5 });
};

// ───────────────────────── Square Off 2 ─────────────────────────
ART['square-off-2'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#12082e', '#3d1555', '#a3365f', '#f0715a', '#ffc27a']));
  L.glow(c, 640, 820, 700, '#ffb36b', 0.6);
  const hx = 320, hy = 430;
  c.save(); c.globalAlpha = 0.075; c.fillStyle = '#fff';
  for (let i = 0; i < 40; i += 2) { const a0 = i / 40 * TAU, a1 = (i + 1) / 40 * TAU; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + Math.cos(a0) * 1800, hy + Math.sin(a0) * 1800); c.lineTo(hx + Math.cos(a1) * 1800, hy + Math.sin(a1) * 1800); c.closePath(); c.fill(); }
  c.restore();
  c.save(); c.fillStyle = 'rgba(255,225,205,0.1)';
  for (let y = 8; y < 340; y += 15) for (let x = 8; x < 560; x += 15) { const k = 1 - Math.hypot(x, y) / 600; if (k > 0) { c.beginPath(); c.arc(x + ((y / 15) % 2) * 7.5, y, k * 6, 0, TAU); c.fill(); } }
  c.restore();
  for (let i = 0; i < 11; i++) L.cloud(c, r, r.range(-80, 1360), r.range(700, 800), r.range(240, 420), r.range(90, 150), { top: '#ffd9b4', bottom: '#8a3462', a: 0.95 });

  // missiles with smoke from the pod
  const missiles = [[[1150, 250], [1110, 120], [990, 50], [830, 60]], [[1190, 250], [1190, 110], [1090, 10], [930, -10]], [[1120, 250], [1020, 170], [860, 160], [700, 200]]];
  for (const m of missiles) L.smoke(c, r, m.slice().reverse(), { size: [10, 34], light: '#fff0e6', dark: '#9a5a7a', a: 0.55 });
  for (const m of missiles) {
    const [x, y] = m[m.length - 1], [px, py] = m[m.length - 2], ang = Math.atan2(y - py, x - px);
    L.flame(c, x - Math.cos(ang) * 20, y - Math.sin(ang) * 20, ang + Math.PI, 70, 9);
    at(c, x, y, ang, 1, c => { c.beginPath(); c.roundRect(-22, -8, 50, 16, 8); c.fillStyle = L.lin(c, 0, -8, 0, 8, ['#ffffff', '#b7bcd0']); c.fill(); c.fillStyle = '#ff3d5a'; c.fillRect(14, -8, 10, 16); c.beginPath(); L.poly(c, [[-22, -8], [-32, -16], [-14, -8]]); L.poly(c, [[-22, 8], [-32, 16], [-14, 8]]); c.fill(); });
  }
  // a near miss explosion
  L.glow(c, 170, 250, 230, '#ff8a3d', 0.7);
  L.smoke(c, r, [[170, 250], [140, 200], [120, 150]], { size: [50, 80], light: '#ffd9a0', dark: '#7a2a3a', a: 0.6 });
  burst(c, r, 175, 255, 90, ['#ffcf6a', '#ff6a3d', '#fff4d0'], { rays: 14, sparks: 50 });

  // the mech
  const coral = ['#ffd2c4', '#f39386', '#c7524d', '#5e1f2a'];
  const metal = ['#7b7f9c', '#3b3d58', '#191a2b'];
  // right arm + missile pod (behind)
  c.save(); c.lineCap = 'round'; c.strokeStyle = L.lin(c, 1150, 380, 1260, 200, metal); c.lineWidth = 70; c.beginPath(); c.moveTo(1160, 400); c.lineTo(1250, 330); c.lineTo(1270, 170); c.stroke(); c.restore();
  L.shape(c, c => c.roundRect(1060, 210, 200, 90, 18), L.lin(c, 0, 210, 0, 300, metal), { rim: [0, 6, '#ffb3a8', 0.6] });
  for (let k = 0; k < 4; k++) { c.beginPath(); c.arc(1100 + k * 42, 255, 15, 0, TAU); c.fillStyle = '#0d0d18'; c.fill(); L.glow(c, 1100 + k * 42, 255, 30, '#ff7a3d', k < 3 ? 0.2 : 0.6); }
  // torso
  const torso = c => L.poly(c, [[760, 360], [1170, 360], [1130, 820], [800, 820]]);
  L.shape(c, torso, L.lin(c, 760, 360, 1170, 820, coral), { shadow: [-30, -40, '#2d0d1a', 0.6, 20], rim: [14, 0, '#8ff3ea', 0.7, 3] });
  c.beginPath(); L.poly(c, [[850, 420], [1080, 420], [1060, 640], [870, 640]]); c.fillStyle = L.lin(c, 0, 420, 0, 640, metal); c.fill();
  L.glow(c, 965, 520, 190, '#ffb347', 0.8); c.beginPath(); c.arc(965, 520, 62, 0, TAU); c.fillStyle = L.rad(c, 965, 520, 62, ['#ffffff', '#ffe28a', '#ff8a3d', '#a3361f']); c.fill();
  c.strokeStyle = '#1a1424'; c.lineWidth = 8; c.beginPath(); c.arc(965, 520, 66, 0, TAU); c.stroke();
  for (let k = 0; k < 6; k++) { c.save(); c.translate(965, 520); c.rotate(k / 6 * TAU); c.fillStyle = '#1a1424'; c.fillRect(-4, -66, 8, 30); c.restore(); }
  for (let k = 0; k < 5; k++) { c.fillStyle = k % 2 ? '#1c1626' : '#ffd35a'; c.beginPath(); L.poly(c, [[820 + k * 60, 690], [870 + k * 60, 690], [850 + k * 60, 740], [800 + k * 60, 740]]); c.fill(); }
  // shoulders
  for (const sx of [705, 1075]) L.shape(c, c => c.roundRect(sx, 300, 170, 140, 34), L.lin(c, sx, 300, sx + 170, 440, coral), { shadow: [-20, -24, '#2d0d1a', 0.55, 12], rim: [0, 8, '#ffe3da', 0.7] });
  // head
  const head = sq(965, 205, 250, -0.05, 0.18);
  at(c, 965, 205, -0.05, 1, c => { for (const s of [-1, 1]) { c.beginPath(); L.poly(c, [[s * 80, -110], [s * 140, -190], [s * 112, -100]]); c.fillStyle = L.lin(c, 0, -190, 0, -100, ['#fff1ec', '#c7524d']); c.fill(); } });
  L.shape(c, head, L.lin(c, 840, 80, 1090, 330, coral), { shadow: [-26, -30, '#2d0d1a', 0.6, 14], rim: [12, 4, '#8ff3ea', 0.8, 2], glow: ['rgba(255,90,90,0.4)', 50] });
  at(c, 965, 205, -0.05, 1, c => {
    c.beginPath(); c.roundRect(-104, -42, 208, 84, 24); c.fillStyle = L.lin(c, 0, -42, 0, 42, ['#191a2b', '#2e2f48']); c.fill();
    for (const s of [-1, 1]) {
      c.save(); c.beginPath(); L.poly(c, [[s * 20, -6], [s * 88, -28], [s * 88, 18], [s * 20, 18]]); c.fillStyle = '#ff3b4d'; c.shadowColor = '#ff2a3a'; c.shadowBlur = 30; c.fill(); c.restore();
      L.glow(c, s * 56, 2, 90, '#ff3048', 0.6); c.fillStyle = '#ffe7e0'; c.fillRect(s * 54 - 10, -4, 20, 12);
    }
    c.fillStyle = '#5e1f2a'; for (let k = -3; k <= 3; k++) c.fillRect(k * 22 - 6, 62, 12, 34);
  });
  // cannon arm aimed at the hero
  c.save(); c.lineCap = 'round'; c.strokeStyle = L.lin(c, 780, 380, 650, 470, metal); c.lineWidth = 64; c.beginPath(); c.moveTo(780, 390); c.lineTo(670, 470); c.stroke(); c.restore();
  at(c, 670, 470, Math.atan2(hy - 470, hx - 670), 1, c => {
    c.beginPath(); c.roundRect(-30, -62, 190, 124, 30); c.fillStyle = L.lin(c, 0, -62, 0, 62, coral); c.fill();
    L.crescent(c, c2 => c2.roundRect(-30, -62, 190, 124, 30), 0, 10, '#ffe3da', 0.7, 2);
    c.beginPath(); c.roundRect(150, -46, 46, 92, 12); c.fillStyle = L.lin(c, 0, -46, 0, 46, metal); c.fill();
    for (const k of [40, 80, 120]) { c.fillStyle = 'rgba(46,10,24,0.5)'; c.fillRect(k, -62, 6, 124); }
    L.glow(c, 220, 0, 220, '#ff4f7a', 0.75); L.glow(c, 215, 0, 70, '#ffe0f0', 1);
    c.strokeStyle = 'rgba(255,220,240,0.9)'; c.lineWidth = 2.5;
    for (let k = 0; k < 7; k++) { c.beginPath(); let x = 215, y = 0; c.moveTo(x, y); const a = r() * TAU; for (let s = 0; s < 5; s++) { x += Math.cos(a) * 18 + r.range(-10, 10); y += Math.sin(a) * 18 + r.range(-10, 10); c.lineTo(x, y); } c.stroke(); }
  });

  // hero: jetpack square climbing hard
  const ha = -0.32, hs = 140;
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  c.strokeStyle = L.lin(c, -40, 860, hx, hy, [[0, 'rgba(121,214,206,0)'], [1, 'rgba(160,255,245,0.6)']]); c.lineWidth = 70; c.filter = 'blur(14px)';
  c.beginPath(); c.moveTo(-40, 880); c.quadraticCurveTo(60, 560, hx - 40, hy + 40); c.stroke(); c.restore();
  for (let i = 4; i >= 1; i--) L.shape(c, sq(hx - i * 26, hy + i * 46, hs, ha, 0.22), L.rgba('#79d6ce', 0.07 + (4 - i) * 0.03), {});
  const ja = ha + Math.PI * 0.62;
  for (const off of [-26, 26]) { const nx = hx + Math.cos(ha) * off - 48 * Math.sin(-ha) * 0, ny = hy + 78; L.flame(c, nx - 40 + off * 0.9, ny + off * 0.3, ja, 260, 26, { outer: '#ff5a3d', mid: '#ffd36a' }); }
  at(c, hx, hy, ha, 1, c => { c.beginPath(); c.roundRect(-92, -40, 50, 110, 14); c.fillStyle = L.lin(c, -92, 0, -42, 0, metal); c.fill(); c.fillStyle = '#ffd35a'; c.fillRect(-90, -10, 46, 8); });
  L.shape(c, sq(hx, hy, hs, ha, 0.22), L.lin(c, hx - 70, hy - 70, hx + 70, hy + 70, ['#e6fffb', '#8ee8de', '#2aa39a', '#0e3f45']), {
    shadow: [-22, -24, '#062226', 0.7, 10], rim: [-10, 4, '#ffb38a', 0.95, 2.5], glow: ['rgba(121,214,206,0.6)', 44],
  });
  at(c, hx, hy, ha, 1, c => {
    c.beginPath(); c.roundRect(-58, -40, 116, 22, 10); c.fillStyle = '#f39386'; c.fill();
    const e = { lid: 0.45, lidY: -0.3, lidColor: '#86e2d8', look: [0.9, -0.3], pr: 0.5 };
    L.eye(c, -26, 6, 20, 26, { ...e, side: -1 }); L.eye(c, 28, 6, 20, 26, { ...e, side: 1 });
    c.strokeStyle = '#0e3f45'; c.lineWidth = 5; c.lineCap = 'round'; c.beginPath(); c.moveTo(-14, 46); c.quadraticCurveTo(6, 54, 24, 42); c.stroke();
  });
  L.streaks(c, r, 50, -1.2, { x: 0, y: 200, w: 700, h: 600, len: [60, 200], color: '#fff2e0', a: 0.35 });
  L.sparks(c, r, 60, { color: '#ffd38a', size: [1, 2.5], len: 8, dir: -1.3 });
  L.finish(c, r, { bloom: 0.5, vignette: 0.45, grain: 5, saturate: 1.12 });
};

// ───────────────────────── The Undercroft ─────────────────────────
function bricks(c, r, { base = '#2b3354', mortar = '#0b0e1a', bw = 64, bh = 30, vary = 0.18, light = null } = {}) {
  c.fillStyle = mortar; c.fillRect(0, 0, W, H);
  for (let row = 0, y = 0; y < H; row++, y += bh) {
    for (let x = (row % 2 ? -bw / 2 : 0); x < W; x += bw) {
      let col = L.shade(base, r.range(-vary, vary * 0.6));
      if (light) { const d = Math.hypot(x + bw / 2 - light[0], y - light[1]); col = L.mix(col, light[3], L.clamp(1 - d / light[2]) * 0.55); }
      c.fillStyle = col; c.fillRect(x + 2, y + 2, bw - 4, bh - 4);
      c.fillStyle = 'rgba(255,255,255,0.06)'; c.fillRect(x + 2, y + 2, bw - 4, 2);
    }
  }
}
function archHole(c, cx, cy, w, h) {
  c.beginPath(); c.moveTo(cx - w / 2, H + 50); c.lineTo(cx - w / 2, cy - h + w / 2); c.arc(cx, cy - h + w / 2, w / 2, Math.PI, 0); c.lineTo(cx + w / 2, H + 50); c.closePath();
}
L.bricks = bricks; L.archHole = archHole;

ART['the-undercroft'] = (c, r) => {
  L.fill(c, L.rad(c, 640, 470, 520, ['#6d86d8', '#25336e', '#090c1c']));
  L.glow(c, 640, 520, 260, '#bcd0ff', 0.6);
  const layers = [[0.26, '#3a4a86', 0.35], [0.42, '#2c3a6e', 0.3], [0.64, '#222c55', 0.25], [1.0, '#1b2240', 0.18]];
  layers.forEach(([s, base, fogA], i) => {
    const cx = 640, cy = 560 + (1 - s) * -60, w = 860 * s, h = 980 * s;
    L.layer(c, o => {
      const torch = i === 3 ? null : [640, 300, 400, '#5f78c8'];
      o.save(); o.translate(cx, cy); o.scale(s, s); o.translate(-cx, -cy);
      bricks(o, r, { base, bw: 70, bh: 32, light: torch });
      o.restore();
      o.globalCompositeOperation = 'destination-out'; archHole(o, cx, cy, w, h); o.fill();
      o.globalCompositeOperation = 'source-atop'; o.fillStyle = L.rgba('#8fa6ff', fogA); o.fillRect(0, 0, W, H);
      o.globalCompositeOperation = 'source-atop'; o.fillStyle = L.rad(o, cx, cy - h * 0.35, w * 0.9, [[0, 'rgba(160,180,255,0.25)'], [1, 'rgba(0,0,0,0.0)']]); o.fillRect(0, 0, W, H);
      o.globalCompositeOperation = 'source-over'; o.strokeStyle = 'rgba(190,205,255,0.25)'; o.lineWidth = 6 * s; archHole(o, cx, cy, w, h); o.stroke();
    }, { blur: i < 2 ? 1.2 : 0 });
    if (i < 3) L.haze(c, 640, 400, '#4a5fa8', 0.12);
  });
  // light shafts from a grate above
  for (const [x, w] of [[560, 40], [650, 60], [740, 34]]) L.cone(c, x, -20, x + 120, 820, w, w * 3.2, '#c8d6ff', 0.16, 16);
  // torches on the near pillars
  for (const tx of [120, 1160]) {
    L.glow(c, tx, 330, 360, '#ff9a3d', 0.42); L.glow(c, tx, 300, 120, '#ffd08a', 0.6);
    c.fillStyle = '#1a1210'; c.beginPath(); L.poly(c, [[tx - 16, 340], [tx + 16, 340], [tx + 8, 400], [tx - 8, 400]]); c.fill();
    c.fillStyle = '#3a2a20'; c.fillRect(tx - 22, 328, 44, 14);
    L.flame(c, tx, 330, -Math.PI / 2, 90, 22);
  }
  // pit glow below
  L.eglow(c, 1000, 820, 520, 160, '#2f6bff', 0.6);
  // Blue Rival rising
  const bx = 1010, by = 700, br = 200;
  L.glow(c, bx, by - 60, 420, '#3a7bff', 0.5);
  const rival = c => L.blob(c, [[bx - br, by + 140], [bx - br * 1.02, by - 20], [bx - br * 0.7, by - br * 0.92], [bx - br * 0.2, by - br * 1.12], [bx + br * 0.35, by - br * 1.08], [bx + br * 0.85, by - br * 0.75], [bx + br * 1.02, by + 10], [bx + br, by + 140]]);
  at(c, bx, by - br * 0.95, 0, 1, c => { for (const s of [-1, 1]) { c.beginPath(); L.poly(c, [[s * 50, 10], [s * 120, -110], [s * 130, 30]]); c.fillStyle = L.lin(c, 0, -110, 0, 30, ['#e6f0ff', '#4c6cd8']); c.fill(); } });
  L.shape(c, rival, L.rad(c, bx - 60, by - 120, br * 1.8, ['#8fb6ff', '#3f73f2', '#1b2f9a', '#0a1240']), { shadow: [40, -30, '#050a2a', 0.6, 20], rim: [-12, 10, '#ffb070', 0.75, 3], gloss: [bx - 70, by - 130, 70, 40, 0.35] });
  const e = { lid: 0.6, lidY: -0.2, lidColor: '#3a6ae8', look: [-0.8, -0.6], white: '#f2f7ff', pr: 0.42, glow: '#9fc2ff' };
  L.eye(c, bx - 70, by - 60, 46, 40, { ...e, side: -1 }); L.eye(c, bx + 50, by - 64, 46, 40, { ...e, side: 1 });
  c.beginPath(); c.moveTo(bx - 80, by + 40); c.quadraticCurveTo(bx - 10, by - 10, bx + 70, by + 36); c.quadraticCurveTo(bx - 6, by + 80, bx - 80, by + 40); c.fillStyle = '#081038'; c.fill();
  c.fillStyle = '#eef3ff'; for (const fx of [-50, 40]) { c.beginPath(); L.poly(c, [[bx + fx - 10, by + 22], [bx + fx + 10, by + 22], [bx + fx, by + 48]]); c.fill(); }
  // lurking eyes
  for (let i = 0; i < 9; i++) { const x = r.range(40, 700), y = r.range(640, 780); for (const dx of [-7, 7]) { L.glow(c, x + dx, y, 14, '#ff3a3a', 0.6); c.fillStyle = '#ffb0a0'; c.beginPath(); c.ellipse(x + dx, y, 3.5, 2, 0, 0, TAU); c.fill(); } }
  // ledge + treasure chest
  c.beginPath(); L.poly(c, [[-20, 720], [420, 700], [460, 820], [-20, 820]]); c.fillStyle = L.lin(c, 0, 700, 0, 800, ['#2d3558', '#0a0c18']); c.fill();
  const cx2 = 250, cy2 = 670;
  L.cone(c, cx2, cy2 - 20, cx2 - 30, cy2 - 330, 50, 150, '#ffd36a', 0.35, 14);
  L.glow(c, cx2, cy2 - 20, 200, '#ffc24a', 0.7);
  c.save(); c.translate(cx2, cy2);
  c.beginPath(); L.poly(c, [[-80, -40], [80, -40], [96, -120], [-64, -140]]); c.fillStyle = L.lin(c, 0, -140, 0, -40, ['#9a5a2a', '#5a3018']); c.fill(); c.strokeStyle = '#ffcf5a'; c.lineWidth = 6; c.stroke();
  c.fillStyle = '#c0c8d8'; c.save(); c.translate(-10, -60); c.rotate(-0.5); c.fillRect(-6, -110, 12, 110); c.fillStyle = '#ffcf5a'; c.fillRect(-22, -8, 44, 10); c.restore();
  L.glow(c, 0, -50, 90, '#fff2b0', 0.9);
  c.beginPath(); c.roundRect(-84, -46, 168, 90, 10); c.fillStyle = L.lin(c, 0, -46, 0, 44, ['#a8622c', '#4a2410']); c.fill();
  c.fillStyle = '#ffcf5a'; c.fillRect(-84, -46, 168, 10); c.fillRect(-50, -46, 12, 90); c.fillRect(38, -46, 12, 90); c.fillRect(-12, -10, 24, 26);
  c.restore();

  // grapple anchor and chain
  const ax = 540, ay = 70, hx = 770, hy = 380;
  L.glow(c, ax, ay, 120, '#ffd36a', 0.7);
  c.beginPath(); c.arc(ax, ay, 18, 0, TAU); c.lineWidth = 7; c.strokeStyle = '#ffe08a'; c.stroke();
  const rad = Math.hypot(hx - ax, hy - ay), a0 = Math.atan2(hy - ay, hx - ax);
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let k = 0; k < 18; k++) { const t0 = a0 + 0.02 + k * 0.04; c.strokeStyle = L.rgba('#a9c8ff', 0.5 * (1 - k / 18)); c.lineWidth = 16 * (1 - k / 20); c.beginPath(); c.arc(ax, ay, rad, t0, t0 + 0.035); c.stroke(); }
  c.restore();
  const n = 26; for (let k = 0; k < n; k++) { const t = k / n, x = L.lerp(ax, hx - 30, t), y = L.lerp(ay, hy - 60, t); c.save(); c.translate(x, y); c.rotate(a0 + (k % 2) * Math.PI / 2); c.beginPath(); c.ellipse(0, 0, 9, 5, 0, 0, TAU); c.lineWidth = 3.5; c.strokeStyle = k % 2 ? '#d8a842' : '#ffe28a'; c.stroke(); c.restore(); }
  // hero
  c.save(); c.translate(hx, hy); c.rotate(-0.25); c.scale(1.5, 1.5);
  const cape = c2 => L.blob(c2, [[-12, -44], [-70, -60], [-150, -40], [-190, 10], [-120, 6], [-160, 46], [-60, 26], [-8, 18]]);
  L.shape(c, cape, L.lin(c, -190, 0, 0, 0, ['#5a0814', '#c4202f', '#ff5a4a']), { rim: [0, 6, '#ffb08a', 0.7, 2], shadow: [0, -10, '#2a0008', 0.5, 6] });
  c.strokeStyle = '#151a2e'; c.lineCap = 'round'; c.lineWidth = 13;
  c.beginPath(); c.moveTo(-4, 12); c.lineTo(-24, 40); c.lineTo(-10, 64); c.moveTo(8, 12); c.lineTo(30, 30); c.lineTo(44, 54); c.stroke();
  c.beginPath(); c.roundRect(-18, -44, 36, 60, 12); c.fillStyle = L.lin(c, -18, -44, 18, 16, ['#5a6a9a', '#2a3355', '#121628']); c.fill();
  c.lineWidth = 11; c.strokeStyle = '#2a3355'; c.beginPath(); c.moveTo(-8, -36); c.lineTo(-24, -62); c.lineTo(-30, -88); c.stroke();
  c.beginPath(); c.moveTo(10, -30); c.lineTo(34, -18); c.lineTo(52, -26); c.stroke();
  c.save(); c.translate(54, -28); c.rotate(-0.35); L.glow(c, 50, 0, 70, '#a9c8ff', 0.6); c.fillStyle = L.lin(c, 0, -5, 0, 5, ['#ffffff', '#9fb4e8']); c.beginPath(); L.poly(c, [[6, -5], [104, -2], [116, 0], [104, 2], [6, 5]]); c.fill(); c.fillStyle = '#ffcf5a'; c.fillRect(-2, -14, 8, 28); c.restore();
  c.beginPath(); c.arc(0, -60, 18, 0, TAU); c.fillStyle = L.lin(c, -18, -78, 18, -42, ['#6a78a8', '#1a2038']); c.fill();
  c.beginPath(); c.moveTo(-14, -66); c.quadraticCurveTo(0, -96, 18, -68); c.fillStyle = '#c4202f'; c.fill();
  c.fillStyle = '#d8e6ff'; c.shadowColor = '#a9c8ff'; c.shadowBlur = 14; c.fillRect(2, -63, 16, 5);
  c.restore();
  L.sparks(c, r, 90, { color: '#ffb35a', size: [1, 2.6], len: 6, dir: -1.6, glow: 3 });
  L.sparks(c, r, 70, { color: '#bcd0ff', size: [0.8, 1.8], x: 500, w: 360, y: 0, h: 600, glow: 2, a: 0.6 });
  L.finish(c, r, { bloom: 0.55, vignette: 0.6, grain: 5 });
};

// ───────────────────────── Neon Slip ─────────────────────────
ART['neon-slip'] = (c, r) => {
  const vx = 640, vy = 320;
  L.fill(c, L.rad(c, vx, vy, 900, ['#2c0b52', '#0e0428', '#030109']));
  L.nebula(c, r, 16, { colors: ['#7a2cff', '#ff2fa8', '#19d3ff'], a: 0.1 });
  L.stars(c, r, 300, { size: 1.6 });
  c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
  for (let i = 0; i < 320; i++) {
    const a = r() * TAU, d0 = r.range(40, 700), d1 = d0 * r.range(1.12, 1.5), col = r.pick(['#ffffff', '#8be0dd', '#c5a6f3', '#ff7ad1']);
    c.strokeStyle = L.rgba(col, L.clamp(d0 / 700) * 0.8); c.lineWidth = 0.6 + d0 / 320;
    c.beginPath(); c.moveTo(vx + Math.cos(a) * d0, vy + Math.sin(a) * d0 * 0.72); c.lineTo(vx + Math.cos(a) * d1, vy + Math.sin(a) * d1 * 0.72); c.stroke();
  }
  c.restore();
  // comets
  for (const [x, y, l] of [[1050, 90, 260], [260, 140, 200], [1180, 260, 160]]) { L.streaks(c, r, 1, 2.5, { x, y, w: 1, h: 1, len: [l, l], color: '#ffd1f0', a: 0.9, width: [3, 3] }); L.glow(c, x, y, 40, '#ffe0f7', 0.9); }
  // gates
  const oct = (cx, cy, rx, ry) => c => { for (let k = 0; k < 8; k++) { const a = (k + 0.5) / 8 * TAU; const x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry; k ? c.lineTo(x, y) : c.moveTo(x, y); } c.closePath(); };
  for (let k = 10; k >= 0; k--) {
    const s = 26 * Math.pow(1.38, k), cx = vx + Math.sin(k * 0.55) * k * 9, cy = vy + k * k * 0.9, col = k % 2 ? '#ff3fb4' : '#39f0ff';
    c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = L.clamp(0.25 + k * 0.09);
    c.shadowColor = col; c.shadowBlur = 10 + k * 3; c.strokeStyle = L.shade(col, 0.35); c.lineWidth = 1.5 + s * 0.022;
    c.beginPath(); oct(cx, cy, s * 1.65, s)(c); c.stroke(); c.restore();
    if (k === 4) {
      // crushing jaws closing across this gate
      const jw = s * 1.45, gap = s * 0.42;
      for (const sgn of [-1, 1]) {
        c.save(); c.translate(cx, cy);
        const y0 = sgn * gap, y1 = sgn * s * 1.05;
        c.beginPath(); c.moveTo(-jw, y1); c.lineTo(jw, y1); c.lineTo(jw, y0); for (let t = 7; t >= 0; t--) { const x = -jw + (t + 0.5) * jw * 2 / 8; c.lineTo(x + jw / 8, y0); c.lineTo(x, y0 - sgn * s * 0.18); c.lineTo(x - jw / 8, y0); } c.closePath();
        c.fillStyle = L.lin(c, 0, y1, 0, y0, ['#120a24', '#3a2357']); c.fill();
        c.strokeStyle = '#ff3b6b'; c.lineWidth = 3; c.shadowColor = '#ff2050'; c.shadowBlur = 22; c.stroke();
        c.restore();
      }
      L.eglow(c, cx, cy, s * 1.4, s * 0.25, '#ff3060', 0.5);
    }
  }
  // spark pickups
  for (const [x, y, s] of [[560, 300, 10], [700, 380, 16], [600, 460, 24], [760, 470, 30]]) {
    L.glow(c, x, y, s * 4, '#ffd34a', 0.7);
    c.beginPath(); L.poly(c, [[x, y - s], [x + s * 0.7, y], [x, y + s], [x - s * 0.7, y]]); c.fillStyle = '#fff2b0'; c.fill(); c.strokeStyle = '#ffb000'; c.lineWidth = 2; c.stroke();
  }
  // proximity mine near miss
  const mx = 930, my = 520;
  L.glow(c, mx, my, 160, '#ff2a4a', 0.55);
  for (let k = 0; k < 10; k++) { const a = k / 10 * TAU; c.beginPath(); L.poly(c, [[mx + Math.cos(a - 0.15) * 46, my + Math.sin(a - 0.15) * 46], [mx + Math.cos(a) * 82, my + Math.sin(a) * 82], [mx + Math.cos(a + 0.15) * 46, my + Math.sin(a + 0.15) * 46]]); c.fillStyle = '#5a1630'; c.fill(); }
  L.sphere(c, mx, my, 54, { base: '#7a1f3d', spec: 0.4 });
  L.glow(c, mx, my, 40, '#ff6080', 1);
  // the ship
  const sx = 610, sy = 610, bank = -0.34;
  for (const k of [0, 1, 2]) { c.save(); c.globalCompositeOperation = 'lighter'; c.translate(sx, sy + 70 + k * 46); c.rotate(bank); c.strokeStyle = L.rgba('#8be0dd', 0.55 - k * 0.15); c.lineWidth = 4 - k; c.shadowColor = '#39f0ff'; c.shadowBlur = 16; c.beginPath(); c.ellipse(0, 0, 90 + k * 40, 30 + k * 14, 0, 0, TAU); c.stroke(); c.restore(); }
  c.save(); c.translate(sx, sy); c.rotate(bank);
  for (const ex of [-34, 34]) { L.flame(c, ex, 46, Math.PI / 2 + 0.05, 230, 20, { outer: '#2fd8ff', mid: '#b8f6ff', core: '#ffffff' }); }
  for (const wx of [-182, 182]) { c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = L.lin(c, wx, 60, wx, 420, ['rgba(255,80,200,0.9)', 'rgba(255,80,200,0)']); c.lineWidth = 6; c.beginPath(); c.moveTo(wx, 60); c.quadraticCurveTo(wx + 10, 220, wx + 60 * Math.sign(wx), 420); c.stroke(); c.restore(); }
  const hullPath = c => L.poly(c, [[0, -120], [34, -20], [186, 52], [180, 66], [40, 50], [0, 64], [-40, 50], [-180, 66], [-186, 52], [-34, -20]]);
  L.shape(c, hullPath, L.lin(c, -180, -120, 180, 66, ['#f4edff', '#b9a2f0', '#5a3fa8', '#1d1240']), { shadow: [0, -16, '#120a2c', 0.6, 8], rim: [10, 8, '#8be0dd', 0.9, 2], stroke: 'rgba(160,255,250,0.9)', lw: 2.5, glow: ['rgba(140,224,221,0.8)', 30] });
  c.strokeStyle = '#ff5ad1'; c.lineWidth = 3; c.shadowColor = '#ff5ad1'; c.shadowBlur = 12; c.beginPath(); c.moveTo(-170, 58); c.lineTo(-44, 38); c.moveTo(170, 58); c.lineTo(44, 38); c.stroke(); c.shadowBlur = 0;
  c.beginPath(); c.ellipse(0, -30, 14, 36, 0, 0, TAU); c.fillStyle = L.lin(c, 0, -66, 0, 6, ['#e8ffff', '#39d0ff', '#0a3a6a']); c.fill();
  for (const ex of [-34, 34]) { c.beginPath(); c.ellipse(ex, 48, 15, 10, 0, 0, TAU); c.fillStyle = '#0d1a3a'; c.fill(); L.glow(c, ex, 50, 34, '#9ff6ff', 1); }
  for (const wx of [-184, 184]) L.glow(c, wx, 58, 30, '#ff7ad1', 1);
  c.restore();
  // close-call streaks off the right wing
  L.streaks(c, r, 14, 2.3, { x: 760, y: 520, w: 120, h: 60, len: [40, 120], color: '#ffd0e0', a: 0.9, width: [2, 3] });
  L.finish(c, r, { bloom: 0.65, vignette: 0.55, grain: 5, saturate: 1.15 });
};

// ───────────────────────── Car Spleef ─────────────────────────
function bumperCar(c, x, y, s, rot, color, { squash = 0.82, driver = '#ffe0c0' } = {}) {
  c.save(); c.translate(x, y); c.scale(s, s * squash); c.rotate(rot);
  c.beginPath(); c.ellipse(4, 10, 62, 48, 0, 0, TAU); c.fillStyle = 'rgba(0,0,0,0.45)'; c.filter = 'blur(6px)'; c.fill(); c.filter = 'none';
  c.beginPath(); c.roundRect(-62, -44, 124, 88, 40); c.fillStyle = '#1b1d26'; c.fill();
  c.beginPath(); c.roundRect(-52, -36, 104, 72, 30); c.fillStyle = L.lin(c, -52, -36, 52, 36, [L.shade(color, 0.45), color, L.shade(color, -0.45)]); c.fill();
  c.beginPath(); c.roundRect(-46, -32, 50, 64, 22); c.fillStyle = L.rgba('#ffffff', 0.16); c.fill();
  c.beginPath(); c.roundRect(-18, -26, 44, 52, 14); c.fillStyle = '#20232e'; c.fill();
  c.beginPath(); c.arc(4, 0, 17, 0, TAU); c.fillStyle = L.rad(c, -2, -6, 20, ['#ffffff', color, L.shade(color, -0.5)]); c.fill();
  c.fillStyle = 'rgba(20,30,50,0.85)'; c.beginPath(); c.ellipse(14, 0, 6, 12, 0, 0, TAU); c.fill();
  c.fillStyle = '#fff8d0'; for (const hy of [-24, 24]) { c.beginPath(); c.arc(52, hy, 6, 0, TAU); c.fill(); }
  c.restore();
  for (const hy of [-24, 24]) { const px = x + (Math.cos(rot) * 52 - Math.sin(rot) * hy) * s, py = y + (Math.sin(rot) * 52 + Math.cos(rot) * hy) * s * squash; L.glow(c, px, py, 30 * s, '#fff1b0', 0.7); }
}
L.bumperCar = bumperCar;

ART['car-spleef'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#071026', '#0d2a5e', '#0a1a40']));
  L.glow(c, 640, 980, 900, '#38c6ff', 0.4);
  L.nebula(c, r, 8, { colors: ['#2a5cff', '#00c8ff'], a: 0.1 });
  const cam = L.camera({ pos: [0, 8.2, -6.4], target: [0, -0.9, 0.7], fov: 54 });
  const S = L.scene(cam, { light: [-0.5, 0.9, -0.35], ambient: 0.42, fog: '#0f2f6a', fogNear: 14, fogFar: 42 });
  const tileC = { top: '#78b2ff', side: '#2d63c6', bottom: '#152f6a' }, warnC = { top: '#ffb07a', side: '#c0562e', bottom: '#5a2410' };
  for (let i = 0; i < 46; i++) { const x = r.range(-13, 13), y = r.range(-22, -3), z = r.range(-7, 16); S.rbox([x, y, z], [0.95, 0.36, 0.95], [r() * 3, r() * 3, r() * 3], r() < 0.2 ? warnC : tileC); }
  const N = 9, holes = new Set(), falling = new Map(), warn = new Set();
  const sym = (i, j, set, v = true) => { for (const [a, b] of [[i, j], [N - 1 - i, j], [i, N - 1 - j], [N - 1 - i, N - 1 - j]]) set instanceof Map ? set.set(a + ',' + b, v) : set.add(a + ',' + b); };
  sym(0, 0, holes); sym(1, 0, holes); sym(0, 1, holes); sym(2, 2, holes); sym(4, 0, holes); sym(0, 4, holes); sym(3, 1, falling, 1); sym(1, 3, warn); sym(4, 2, warn);
  holes.add('4,4');
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const k = i + ',' + j, x = (i - 4) * 1.02, z = (j - 4) * 1.02;
    if (holes.has(k)) continue;
    if (falling.has(k)) { S.rbox([x + r.range(-0.2, 0.2), -r.range(0.8, 2.6), z], [0.95, 0.36, 0.95], [r.range(-0.6, 0.6), r.range(-0.3, 0.3), r.range(-0.6, 0.6)], tileC); continue; }
    S.rbox([x, -0.18, z], [0.95, 0.36, 0.95], [0, 0, 0], warn.has(k) ? warnC : tileC, { stroke: 'rgba(200,230,255,0.35)', lw: 1 });
  }
  S.draw(c);
  // cracks
  c.save(); c.strokeStyle = 'rgba(40,20,10,0.65)'; c.lineWidth = 2;
  for (const k of warn) { const [i, j] = k.split(',').map(Number); const [x, y] = cam.P([(i - 4) * 1.02, 0, (j - 4) * 1.02]); c.beginPath(); c.moveTo(x - 20, y - 6); c.lineTo(x - 4, y + 2); c.lineTo(x + 6, y - 8); c.lineTo(x + 22, y + 6); c.moveTo(x - 4, y + 2); c.lineTo(x, y + 14); c.stroke(); }
  c.restore();
  // hole glow from below
  const [hx, hy] = cam.P([0, 0, 0]); L.glow(c, hx, hy, 80, '#38c6ff', 0.45);
  // skid marks
  c.save(); c.strokeStyle = 'rgba(10,20,40,0.45)'; c.lineWidth = 7; c.lineCap = 'round';
  for (const off of [-0.25, 0.25]) { c.beginPath(); for (let t = 0; t <= 1; t += 0.1) { const [x, y] = cam.P([-3.6 + t * 2.4, 0.01, -2.4 + Math.sin(t * 2.2) * 1.4 + off]); t ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  c.restore();
  const car = (wx, wz, rot, col, wy = 0) => { const [x, y, d] = cam.P([wx, wy + 0.2, wz]); bumperCar(c, x, y, cam.scale(d) * 0.0148, rot, col); return [x, y]; };
  car(3.2, 2.6, 2.6, '#ffd23f');
  const a = car(-1.1, -0.6, -0.15, '#3fe07a');
  const b = car(0.5, -0.2, 3.3, '#ff4d6a');
  car(2.6, -3.0, 2.0, '#b07bff', -0.1);
  burst(c, r, (a[0] + b[0]) / 2 + 6, (a[1] + b[1]) / 2 - 10, 80, ['#fff2a0', '#ffffff', '#7ad8ff'], { rays: 16, sparks: 50 });
  for (let k = 0; k < 6; k++) { const ang = k / 6 * TAU + 0.3, x = (a[0] + b[0]) / 2 + Math.cos(ang) * 70, y = (a[1] + b[1]) / 2 - 10 + Math.sin(ang) * 60; c.save(); c.translate(x, y); c.rotate(ang); c.fillStyle = '#fff6c0'; c.beginPath(); L.poly(c, [[0, -6], [18, 0], [0, 6]]); c.fill(); c.restore(); }
  L.sparks(c, r, 60, { color: '#9fdcff', size: [1, 2.2], glow: 3, a: 0.7 });
  L.finish(c, r, { bloom: 0.45, vignette: 0.6, grain: 5, saturate: 1.1 });
};

// ───────────────────────── Car Spleef 3D ─────────────────────────
function lowCar(S, pos, yw, col, sc = 1) {
  const V = L.v, T = p => V.add(pos, V.rotY(p.map(v => v * sc), yw));
  const quad = (pts, color, o = {}) => S.face(pts.map(T), color, { flat: true, ...o });
  const prism = (b, t, cols, o) => {
    quad(t, cols.top, o); quad([b[3], b[2], b[1], b[0]], cols.bottom || '#0c0d12', o);
    for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; quad([b[i], b[j], t[j], t[i]], cols.sides[i], o); }
  };
  const y = z => 0.85 - 0.075 * (z + 2);
  prism([[-1, .25, -2], [1, .25, -2], [.95, .25, 2.1], [-.95, .25, 2.1]], [[-1, .85, -2], [1, .85, -2], [.92, .55, 2.05], [-.92, .55, 2.05]], { top: L.shade(col, 0.12), sides: [L.shade(col, -0.35), col, L.shade(col, -0.15), col] });
  prism([[-.86, y(-1.3), -1.3], [.86, y(-1.3), -1.3], [.84, y(.7), .7], [-.84, y(.7), .7]], [[-.66, 1.32, -1.0], [.66, 1.32, -1.0], [.64, 1.24, 0], [-.64, 1.24, 0]], { top: L.shade(col, -0.1), sides: ['#1a2440', '#4f86d8', '#9fd2ff', '#4f86d8'] });
  prism([[-1.06, 1.12, -2.1], [1.06, 1.12, -2.1], [1.06, 1.12, -1.68], [-1.06, 1.12, -1.68]], [[-1.06, 1.2, -2.1], [1.06, 1.2, -2.1], [1.06, 1.2, -1.68], [-1.06, 1.2, -1.68]], { top: '#20222c', sides: ['#15161c', '#2a2d38', '#15161c', '#2a2d38'] });
  for (const sx of [-0.6, 0.6]) prism([[sx - .05, .82, -1.95], [sx + .05, .82, -1.95], [sx + .05, .82, -1.85], [sx - .05, .82, -1.85]], [[sx - .05, 1.13, -1.95], [sx + .05, 1.13, -1.95], [sx + .05, 1.13, -1.85], [sx - .05, 1.13, -1.85]], { top: '#222', sides: ['#222', '#333', '#222', '#333'] });
  for (const [wx, wz] of [[-1.02, 1.3], [1.02, 1.3], [-1.02, -1.3], [1.02, -1.3]]) prism([[wx - .17, 0, wz - .36], [wx + .17, 0, wz - .36], [wx + .17, 0, wz + .36], [wx - .17, 0, wz + .36]], [[wx - .17, .72, wz - .36], [wx + .17, .72, wz - .36], [wx + .17, .72, wz + .36], [wx - .17, .72, wz + .36]], { top: '#24262e', sides: ['#14151a', '#1c1d24', '#14151a', '#1c1d24'] });
  for (const sx of [-1, 1]) quad([[sx * .88, .58, -2.02], [sx * .35, .58, -2.02], [sx * .35, .74, -2.02], [sx * .88, .74, -2.02]], '#ff2f4f', { emissive: true, bias: -0.6 });
  return { tail: [-0.62, 0.66].map(sx => T([sx, .66, -2.05])), rear: [-1.05, 1.05].map(sx => T([sx, 0.1, -1.3])), exhaust: T([0.5, 0.4, -2.1]) };
}
L.lowCar = lowCar;

ART['car-spleef-3d'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#03050f', '#0a1238', '#1b1d5c', '#2a2a78']));
  L.nebula(c, r, 14, { colors: ['#5a3cff', '#ff4fa8', '#2ac8ff'], a: 0.12, y: 0, h: 420 });
  L.stars(c, r, 380, { h: 460 });
  L.sphere(c, 1060, 140, 110, { base: '#c46a9a', atmos: '#ff9ad0', light: [-0.8, 0.2], detail: (c, x, y, rad) => { for (let k = -6; k < 6; k++) { c.fillStyle = k % 2 ? 'rgba(255,220,240,0.15)' : 'rgba(80,20,60,0.2)'; c.fillRect(x - rad, y + k * rad / 6, rad * 2, rad / 8); } } });
  c.save(); c.translate(1060, 140); c.rotate(-0.3); c.scale(1, 0.24); c.beginPath(); c.arc(0, 0, 215, 0, TAU); c.arc(0, 0, 160, 0, TAU, true); c.fillStyle = 'rgba(255,200,230,0.35)'; c.fill('evenodd'); c.restore();
  const V = L.v, yaw = 0.78, carPos = [0.4, 0, 0.6];
  const cam = L.camera({ pos: [-3.4, 1.75, -4.9], target: [1.3, 0.55, 5], fov: 58, roll: 0.05 });
  const S = L.scene(cam, { light: [0.4, 0.85, -0.4], ambient: 0.5, fog: '#20256a', fogNear: 10, fogFar: 48 });
  const tileC = { top: '#4f8cff', side: '#1f3f9c', bottom: '#0f1d55' }, hot = { top: '#ff8a5a', side: '#a33a2a', bottom: '#40100a' }, edge = { stroke: 'rgba(170,215,255,0.55)', lw: 1.3 };
  const holes = new Set(['5,15', '4,15', '5,14', '0,7', '2,9', '5,4', '3,12', '1,13']);
  for (let i = -6; i <= 6; i++) for (let j = -4; j <= 16; j++) {
    const x = i * 2, z = j * 2;
    if (holes.has(Math.abs(i) + ',' + j)) continue;
    const crumble = j <= -1 && x > -6 && x < 3;
    if (crumble) { S.rbox([x + r.range(-0.3, 0.3), -r.range(1.2, 4.5) + j * 0.4, z], [1.9, 0.6, 1.9], [r.range(-0.7, 0.7), r.range(-0.4, 0.4), r.range(-0.7, 0.7)], tileC); continue; }
    S.rbox([x, -0.3, z], [1.9, 0.6, 1.9], [0, 0, 0], (j === 0 && x > -6 && x < 3) ? hot : tileC, edge);
  }
  for (let i = 0; i < 30; i++) S.rbox([r.range(-16, 16), r.range(-20, -4), r.range(-2, 36)], [1.9, 0.6, 1.9], [r() * 3, r() * 3, r() * 3], tileC);
  lowCar(S, [5.2, 0, 11], -0.15, '#ffd23f');
  lowCar(S, [-4.6, 0, 16], 0.3, '#3fe07a');
  lowCar(S, [1.6, 0, 21], -0.45, '#b07bff');
  const me = lowCar(S, carPos, yaw, '#ff2d55');
  S.draw(c);
  for (const p of me.tail) { const [x, y] = cam.P(p); L.glow(c, x, y, 50, '#ff2f4f', 0.9); L.eglow(c, x - 40, y + 8, 70, 10, '#ff2f4f', 0.5, 0.1); }
  for (const p of me.rear) {
    const [x, y] = cam.P(p);
    L.smoke(c, r, [[x, y], [x - 120, y + 30], [x - 280, y + 80]], { size: [16, 70], light: '#c8d0ff', dark: '#3a3f7a', a: 0.32 });
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let k = 0; k < 46; k++) { const ang = Math.PI * r.range(0.7, 1.15), l = r.range(30, 150); c.strokeStyle = L.rgba(r.pick(['#ffd36a', '#ff9a3d', '#fff4c0']), r.range(0.5, 1)); c.lineWidth = r.range(1.5, 3.5); const sx = x + Math.cos(ang) * r.range(0, 30), sy = y + Math.sin(ang) * r.range(0, 30); c.beginPath(); c.moveTo(sx, sy); c.quadraticCurveTo(sx + Math.cos(ang) * l * 0.6, sy + Math.sin(ang) * l * 0.6 - 10, sx + Math.cos(ang) * l, sy + Math.sin(ang) * l + 16); c.stroke(); }
    c.restore(); L.glow(c, x, y, 70, '#ffb347', 0.8);
  }
  const [ex, ey] = cam.P(me.exhaust); L.flame(c, ex, ey, Math.PI * 1.05, 190, 22, { outer: '#3f8cff', mid: '#9fe0ff' });
  L.streaks(c, r, 60, Math.PI * 0.97, { x: 0, y: 380, w: 1280, h: 420, len: [80, 300], color: '#bcd6ff', a: 0.25 });
  L.finish(c, r, { bloom: 0.55, vignette: 0.55, grain: 5, saturate: 1.12 });
};

// ───────────────────────── Slide Between ─────────────────────────
ART['slide-between'] = (c, r) => {
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#2f3794', '#6c6ed0', '#b49ce0', '#f5b8c8', '#ffdcc0']));
  L.glow(c, 1020, 250, 380, '#fff0d8', 0.5); L.glow(c, 1020, 250, 70, '#ffffff', 0.9);
  L.rays(c, r, 1020, 250, 24, { color: '#fff2e0', a: 0.07, len: 1100 });
  for (let i = 0; i < 6; i++) L.cloud(c, r, r.range(-100, 1380), r.range(360, 430), r.range(160, 280), r.range(40, 70), { top: '#ffe8ec', bottom: '#b9a0dc', a: 0.6 });
  for (let i = 0; i < 13; i++) L.cloud(c, r, r.range(-120, 1400), r.range(600, 840), r.range(280, 520), r.range(90, 160), { top: '#fff4f4', bottom: '#a58cd0', a: 0.92 });
  const V = L.v, cam = L.camera({ pos: [3, 7, -13], target: [0, -2.5, 14], fov: 64 });
  const S = L.scene(cam, { light: [0.4, 0.85, -0.35], ambient: 0.5, fog: '#c6b0e6', fogNear: 24, fogFar: 70 });
  const pt = t => { const th = -0.62 * Math.PI + t * 4.2 * Math.PI, rad = 10.5 - t * 3, cx = Math.sin(t * 3) * 2; return [cx + Math.cos(th) * rad, 9 - t * 21, 16 + Math.sin(th) * rad]; };
  const N = 220, R = 1.7, M = 10, rings = [];
  for (let i = 0; i <= N; i++) {
    const t = i / N, p = pt(t), T = V.norm(V.sub(pt(Math.min(1, t + 0.002)), pt(Math.max(0, t - 0.002)))), Nn = V.norm(V.cross(T, [0, 1, 0])), U = V.cross(Nn, T);
    rings.push(Array.from({ length: M + 1 }, (_, k) => { const th = Math.PI * (1.05 + 0.9 * k / M); return V.add(p, V.add(V.mul(Nn, Math.cos(th) * R), V.mul(U, Math.sin(th) * R))); }));
  }
  for (let i = 0; i < N; i++) for (let k = 0; k < M; k++) {
    const rim = k === 0 || k === M - 1, col = rim ? '#ff86b8' : (Math.floor(i / 4) % 2 ? '#ffffff' : '#86b6ee');
    S.face([rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k]], col, { flat: true, backColor: rim ? '#d0569a' : '#6a64b8' });
  }
  const door = (pos, yaw, col, open = 0.95) => {
    const part = (off, size, color, o = {}) => S.rbox(V.add(pos, V.rotY(off, yaw)), size, [0, yaw, 0], color, o);
    part([-1.15, 1.7, 0], [0.3, 3.6, 0.35], '#fbf7ff'); part([1.15, 1.7, 0], [0.3, 3.6, 0.35], '#fbf7ff'); part([0, 3.55, 0], [2.6, 0.3, 0.35], '#fbf7ff');
    part([0, 1.7, 0.04], [2.0, 3.3, 0.05], '#ffe9a8', { emissive: true });
    const hinge = V.add(pos, V.rotY([-1.0, 1.7, 0], yaw)); S.rbox(V.add(hinge, V.rotY([Math.cos(open) * 1.0, 0, -Math.sin(open) * 1.0], yaw)), [2.0, 3.3, 0.14], [0, yaw + open, 0], col);
    return cam.P(V.add(pos, [0, 1.7, 0]));
  };
  const glows = [door([-12, 6, 8], 0.5, '#86b6ee'), door([13, 3, 12], -0.6, '#c4b0e5'), door([-6, 9, 30], 0.1, '#f7a6b8'), door([10, -4, 26], -0.7, '#ffd27a'), door([-15, -6, 18], 0.8, '#8fd6c4'), door([3, 12, 24], 0, '#c4b0e5')];
  const tPad = 0.1, pad = pt(tPad);
  S.rbox(V.add(pad, [0, -1.45, 0]), [1.8, 0.14, 1.8], [0, 0.4, 0], '#ffd34a', { emissive: true, bias: -1 });
  S.draw(c);
  for (const [x, y, d] of glows) { L.glow(c, x, y, 1800 / d, '#ffe8b0', 0.35); }
  const pp = cam.P(V.add(pad, [0, -1.3, 0])); L.glow(c, pp[0], pp[1], 130, '#ffd34a', 0.9); L.cone(c, pp[0], pp[1], pp[0] - 30, pp[1] - 260, 34, 70, '#ffe07a', 0.4, 10);
  const land = pt(0.47), lp0 = cam.P(V.add(land, [0, -1.2, 0]));
  const rx = 470, ry = 300, s = 0.95;
  c.save(); c.setLineDash([4, 16]); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 6; c.beginPath();
  c.moveTo(pp[0], pp[1]); c.quadraticCurveTo((pp[0] + rx) / 2 + 40, ry - 160, rx, ry + 40); c.quadraticCurveTo(rx - 60, (ry + lp0[1]) / 2 + 40, lp0[0], lp0[1]); c.stroke(); c.restore();
  const lp = cam.P(V.add(land, [0, -1.2, 0])); c.save(); c.translate(lp[0], lp[1]); c.scale(1, 0.38); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 5; c.shadowColor = '#fff'; c.shadowBlur = 12; c.beginPath(); c.arc(0, 0, 54, 0, TAU); c.stroke(); c.restore();
  L.streaks(c, r, 26, 2.5, { x: rx - 40, y: ry - 20, w: 160, h: 140, len: [60, 180], color: '#ffffff', a: 0.6, width: [2, 4] });
  c.save(); c.translate(rx, ry); c.scale(s, s); c.rotate(0.25);
  L.flame(c, -22, 112, 1.95, 130, 18, { outer: '#7ab8ff', mid: '#cfe6ff' }); L.flame(c, 22, 112, 1.65, 130, 18, { outer: '#7ab8ff', mid: '#cfe6ff' });
  c.lineCap = 'round'; c.strokeStyle = '#d8deef'; c.lineWidth = 22; c.beginPath(); c.moveTo(-50, -10); c.lineTo(-104, -66); c.moveTo(50, -10); c.lineTo(98, -82); c.moveTo(-22, 80); c.lineTo(-40, 122); c.moveTo(22, 80); c.lineTo(38, 126); c.stroke();
  for (const [hx, hy] of [[-104, -66], [98, -82]]) { c.beginPath(); c.arc(hx, hy, 17, 0, TAU); c.fillStyle = '#86b6ee'; c.fill(); }
  L.shape(c, c => c.roundRect(-60, -40, 120, 130, 40), L.lin(c, -60, -40, 60, 90, ['#ffffff', '#d6dcf0', '#7d86b0']), { rim: [-6, 6, '#fff0c8', 0.9], shadow: [10, -12, '#3a3f6a', 0.5, 8] });
  c.beginPath(); c.roundRect(-34, 6, 68, 30, 10); c.fillStyle = '#c4b0e5'; c.fill();
  L.shape(c, c => c.arc(0, -86, 62, 0, TAU), L.rad(c, -20, -110, 90, ['#ffffff', '#dfe4f5', '#8a92ba']), { rim: [-6, 6, '#fff0c8', 0.9] });
  c.beginPath(); c.roundRect(-46, -110, 92, 46, 20); c.fillStyle = '#1b1f3a'; c.fill();
  for (const ex of [-18, 18]) { c.beginPath(); c.ellipse(ex, -88, 8, 12, 0, 0, TAU); c.fillStyle = '#7ff6ff'; c.shadowColor = '#5ff0ff'; c.shadowBlur = 16; c.fill(); }
  c.shadowBlur = 0; c.strokeStyle = '#86b6ee'; c.lineWidth = 5; c.beginPath(); c.moveTo(0, -148); c.lineTo(0, -170); c.stroke(); c.beginPath(); c.arc(0, -176, 8, 0, TAU); c.fillStyle = '#ffd34a'; c.fill();
  c.restore();
  L.sparks(c, r, 50, { color: '#fff4d0', size: [1, 2.4], glow: 4, a: 0.7 });
  L.finish(c, r, { bloom: 0.4, vignette: 0.35, grain: 4, saturate: 1.1 });
};


// ───────────────────────── Crazy Sort ─────────────────────────
function boomkin(c, r, x, y, rad, color, { face = 'grin', rot = 0, fuse = 1, look = [0, 0], blur = 0 } = {}) {
  c.save(); if (blur) c.filter = `blur(${blur}px)`; c.translate(x, y); c.rotate(rot);
  c.beginPath(); c.roundRect(-rad * 0.22, -rad * 1.12, rad * 0.44, rad * 0.3, rad * 0.06); c.fillStyle = L.lin(c, -rad * 0.22, 0, rad * 0.22, 0, ['#c9ced8', '#6b7280', '#3a3f4a']); c.fill();
  c.strokeStyle = '#3a2a1a'; c.lineWidth = rad * 0.07; c.lineCap = 'round';
  const fx = rad * 0.35 * fuse, fy = -rad * (1.12 + 0.45 * fuse);
  c.beginPath(); c.moveTo(0, -rad * 1.1); c.quadraticCurveTo(rad * 0.05, -rad * 1.45, fx, fy); c.stroke();
  c.restore();
  const sx = x + Math.cos(rot) * fx - Math.sin(rot) * fy, sy = y + Math.sin(rot) * fx + Math.cos(rot) * fy;
  if (!blur) { L.glow(c, sx, sy, rad * 0.9, '#ffb347', 0.9); L.glow(c, sx, sy, rad * 0.25, '#ffffff', 1); c.save(); c.globalCompositeOperation = 'lighter'; c.strokeStyle = '#ffe9a0'; c.lineWidth = 2.5; for (let k = 0; k < 12; k++) { const a = r() * TAU, l = rad * r.range(0.2, 0.6); c.beginPath(); c.moveTo(sx, sy); c.lineTo(sx + Math.cos(a) * l, sy + Math.sin(a) * l); c.stroke(); } c.restore(); }
  c.save(); if (blur) c.filter = `blur(${blur}px)`;
  L.sphere(c, x, y, rad, { base: color, dark: L.shade(color, -0.7), spec: 0.5, light: [-0.5, -0.6] });
  c.beginPath(); c.arc(x, y, rad, 0, TAU); c.lineWidth = Math.max(2, rad * 0.05); c.strokeStyle = L.shade(color, -0.75); c.stroke();
  c.translate(x, y); c.rotate(rot);
  const ex = rad * 0.34, ey = -rad * 0.08, er = rad * 0.24;
  const lids = { angry: { lid: 0.55, lidY: -0.2 }, panic: { lid: -0.35, lidY: -0.9 }, grin: { lid: 0, lidY: -1.2 }, dizzy: { lid: 0, lidY: -1.2 } }[face];
  for (const s of [-1, 1]) L.eye(c, s * ex, ey, er * (face === 'panic' ? 1.1 : 0.9), er * (face === 'panic' ? 1.3 : 1.05), { ...lids, side: s, lidColor: color, look, pr: face === 'panic' ? 0.32 : 0.48 });
  c.fillStyle = L.rgba('#ff7a9a', 0.45); for (const s of [-1, 1]) { c.beginPath(); c.ellipse(s * rad * 0.55, rad * 0.24, rad * 0.14, rad * 0.08, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#2a0f18';
  if (face === 'panic') { c.beginPath(); c.ellipse(0, rad * 0.42, rad * 0.2, rad * 0.26, 0, 0, TAU); c.fill(); c.fillStyle = '#ff6a8a'; c.beginPath(); c.ellipse(0, rad * 0.56, rad * 0.12, rad * 0.08, 0, 0, TAU); c.fill(); }
  else if (face === 'grin') { c.beginPath(); c.moveTo(-rad * 0.38, rad * 0.25); c.quadraticCurveTo(0, rad * 0.75, rad * 0.38, rad * 0.25); c.closePath(); c.fill(); c.fillStyle = '#fff'; c.fillRect(-rad * 0.3, rad * 0.26, rad * 0.6, rad * 0.1); }
  else if (face === 'angry') { c.beginPath(); c.moveTo(-rad * 0.3, rad * 0.45); c.quadraticCurveTo(0, rad * 0.25, rad * 0.3, rad * 0.45); c.lineWidth = rad * 0.09; c.strokeStyle = '#2a0f18'; c.stroke(); }
  else { c.beginPath(); c.arc(0, rad * 0.4, rad * 0.14, 0, TAU); c.fill(); }
  c.restore();
}
L.boomkin = boomkin;

ART['crazy-sort'] = (c, r) => {
  L.fill(c, L.rad(c, 640, 330, 900, ['#b04cff', '#6a1fd0', '#2c0a74', '#12042e']));
  c.save(); c.globalAlpha = 0.09; c.fillStyle = '#ffffff';
  for (let i = 0; i < 32; i += 2) { const a0 = i / 32 * TAU + 0.1, a1 = (i + 1) / 32 * TAU + 0.1; c.beginPath(); c.moveTo(640, 330); c.lineTo(640 + Math.cos(a0) * 1600, 330 + Math.sin(a0) * 1600); c.lineTo(640 + Math.cos(a1) * 1600, 330 + Math.sin(a1) * 1600); c.closePath(); c.fill(); }
  c.restore();
  // cartoon explosion upper left
  const ex = 200, ey = 160;
  L.glow(c, ex, ey, 300, '#ff9a3d', 0.7);
  for (let k = 0; k < 12; k++) { const a = k / 12 * TAU, d = r.range(50, 90); c.beginPath(); c.arc(ex + Math.cos(a) * d, ey + Math.sin(a) * d * 0.8, r.range(50, 75), 0, TAU); c.fillStyle = L.rad(c, ex, ey, 170, ['#fff8c0', '#ffc23a', '#ff6a1a', '#b0281a']); c.fill(); }
  c.beginPath(); c.arc(ex, ey, 80, 0, TAU); c.fillStyle = L.rad(c, ex, ey, 80, ['#ffffff', '#fff6c0', 'rgba(255,220,120,0)']); c.fill();
  c.fillStyle = '#ffe06a'; for (let k = 0; k < 10; k++) { const a = k / 10 * TAU + 0.2; c.save(); c.translate(ex + Math.cos(a) * 170, ey + Math.sin(a) * 150); c.rotate(a); c.beginPath(); L.poly(c, [[0, -10], [44, 0], [0, 10]]); c.fill(); c.restore(); }
  // background boomkins (blurred)
  for (const [x, y, s, col] of [[1180, 90, 40, '#ff7ad1'], [430, 80, 34, '#4fe3ff'], [1130, 460, 46, '#7dff7a'], [80, 420, 38, '#ffd84a']]) boomkin(c, r, x, y, s, col, { face: 'dizzy', rot: r.range(-1, 1), blur: 3 });
  // pens
  const pens = [[170, '#ff4d5a'], [480, '#3f8cff'], [800, '#36d96a'], [1110, '#ffd23f']];
  for (const [px, col] of pens) {
    const py = 720;
    L.glow(c, px, py - 20, 190, col, 0.45);
    c.beginPath(); c.ellipse(px, py, 140, 50, 0, 0, TAU); c.fillStyle = L.rad(c, px, py, 140, [L.shade(col, 0.3), L.shade(col, -0.5)]); c.fill();
    c.save(); c.strokeStyle = L.rgba('#ffffff', 0.85); c.lineWidth = 4; c.setLineDash([12, 10]); c.beginPath(); c.ellipse(px, py, 90, 30, 0, 0, TAU); c.stroke(); c.restore();
    c.fillStyle = L.shade(col, -0.25); c.strokeStyle = L.shade(col, -0.6); c.lineWidth = 3;
    for (let k = 0; k <= 8; k++) { const a = Math.PI * (k / 8), fx = px - Math.cos(a) * 140, fy = py + Math.sin(a) * 50; c.beginPath(); c.roundRect(fx - 8, fy - 46, 16, 54, 6); c.fill(); c.stroke(); }
    c.beginPath(); c.ellipse(px, py - 26, 142, 52, 0, 0.15, Math.PI - 0.15); c.lineWidth = 10; c.strokeStyle = L.shade(col, 0.2); c.stroke();
  }
  // drag path into the blue pen
  c.save(); c.setLineDash([2, 16]); c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.lineWidth = 7; c.beginPath(); c.moveTo(520, 360); c.quadraticCurveTo(560, 560, 480, 680); c.stroke(); c.restore();
  boomkin(c, r, 280, 470, 82, '#36d96a', { face: 'angry', rot: 0.25, look: [0.6, 0.2] });
  boomkin(c, r, 730, 170, 62, '#ffd23f', { face: 'grin', rot: -0.5, look: [-0.5, 0.3] });
  boomkin(c, r, 520, 330, 98, '#3f8cff', { face: 'grin', rot: -0.15, look: [0.2, 0.7] });
  // glove grabbing the blue one
  c.save(); c.translate(600, 250); c.rotate(0.6);
  L.shape(c, c => { c.roundRect(-34, -30, 76, 64, 26); c.roundRect(-30, -64, 20, 44, 10); c.roundRect(-8, -70, 20, 50, 10); c.roundRect(14, -66, 20, 46, 10); c.roundRect(36, -16, 34, 18, 9); }, L.lin(c, -30, -70, 40, 34, ['#ffffff', '#dfe4f2']), { stroke: '#2a1a4a', lw: 5 });
  c.fillStyle = '#2a1a4a'; for (const fx of [-20, 2, 24]) c.fillRect(fx - 1.5, 6, 3, 18);
  c.restore();
  // hero boomkin in foreground
  L.glow(c, 950, 380, 340, '#ff5a6a', 0.35);
  boomkin(c, r, 950, 380, 180, '#ff4d5a', { face: 'panic', rot: 0.18, fuse: 0.55, look: [-0.4, -0.2] });
  for (const [x, y, a] of [[1150, 260, -0.4], [1170, 330, 0], [1150, 400, 0.4]]) { c.save(); c.translate(x, y); c.rotate(a); c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(0, -5, 40, 10, 5); c.fill(); c.restore(); }
  for (let i = 0; i < 90; i++) { c.save(); c.translate(r() * W, r() * H); c.rotate(r() * TAU); c.fillStyle = r.pick(['#ff4d5a', '#3f8cff', '#36d96a', '#ffd23f', '#ffffff', '#ff7ad1']); c.fillRect(-5, -2.5, 10, 5); c.restore(); }
  L.finish(c, r, { bloom: 0.35, vignette: 0.45, grain: 4, saturate: 1.1 });
};
})();
