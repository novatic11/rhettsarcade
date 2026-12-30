// Mech Frontlines and Backrooms: For Survival.
(() => {
const { W, H, TAU } = L;
const at = (c, x, y, a, s, fn) => { c.save(); c.translate(x, y); c.rotate(a || 0); if (s) c.scale(s, s); fn(c); c.restore(); };
// An armor plate: a polygon with a top-left light, a shaded far side and a bright edge.
const plate = (c, pts, cols, { rim = '#ffd9a0', ra = 0.75, dark = '#0a0810', dx = 10, dy = 9, dir = -1 } = {}) => {
  const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  L.shape(c, k => L.poly(k, pts), L.lin(c, dir < 0 ? x1 : x0, y0, dir < 0 ? x0 : x1, y1, cols), { shadow: [-dir * -dx, -dy, dark, 0.5, 9], rim: [dir * 5, 5, rim, ra, 1.2], stroke: 'rgba(10,8,16,0.75)', lw: 3 });
};
const box = (x, y, w, h, k = 14) => [[x + k, y], [x + w - k, y], [x + w, y + k], [x + w, y + h - k], [x + w - k, y + h], [x + k, y + h], [x, y + h - k], [x, y + k]];
const limb = (c, pts, w, cols) => { c.save(); c.lineCap = c.lineJoin = 'round'; c.beginPath(); c.moveTo(...pts[0]); for (const p of pts.slice(1)) c.lineTo(...p); c.strokeStyle = '#0c0a14'; c.lineWidth = w + 7; c.stroke(); c.strokeStyle = L.lin(c, pts[0][0] - w, pts[0][1], pts[0][0] + w, pts[0][1] + w, cols); c.lineWidth = w; c.stroke(); c.restore(); };
const joint = (c, x, y, rad, hot = '#ffb12e') => { c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fillStyle = L.rad(c, x, y, rad, ['#6d7184', '#3a3d4f', '#14151f'], 0, x + rad * .3, y - rad * .4); c.fill(); c.strokeStyle = '#0c0a14'; c.lineWidth = 4; c.stroke(); c.beginPath(); c.arc(x, y, rad * .38, 0, TAU); c.fillStyle = hot; c.fill(); L.glow(c, x, y, rad * 1.3, hot, .45); };
const hazard = (c, x, y, w, h, n = 6) => { c.save(); c.beginPath(); c.rect(x, y, w, h); c.clip(); c.fillStyle = '#1a1622'; c.fillRect(x, y, w, h); c.fillStyle = '#ffcb3d'; const s = w / n; for (let k = -1; k <= n; k++) { c.beginPath(); L.poly(c, [[x + k * s, y + h], [x + k * s + s * .5, y + h], [x + k * s + s, y], [x + k * s + s * .5, y]]); c.fill(); } c.restore(); };

// ───────────────────────── Mech Frontlines: fist against cleaver ─────────────────────────
ART['mech-frontlines'] = (c, r) => {
  const ix = 640, iy = 292; // where the blow lands
  L.fill(c, L.lin(c, 0, 0, 0, H, ['#1a1838', '#4a2350', '#a83c48', '#f27a3c', '#ffc873']));
  L.glow(c, ix, 580, 560, '#ffa040', .32);
  L.rays(c, r, ix, iy, 26, { color: '#ffe2a8', a: .13, len: 1300, width: [.015, .06], blur: 8 });
  for (let i = 0; i < 9; i++) L.cloud(c, r, r.range(-60, 1340), r.range(30, 150), r.range(260, 460), r.range(60, 110), { top: '#8a4660', bottom: '#2a1a3c', a: .5 });
  // ruined city, two rows
  for (const [base, top, col, lit, n] of [[640, 330, '#8c3f4a', '#ffb765', 15], [690, 400, '#4a2440', '#ff9a4a', 12]]) for (let k = 0; k < n; k++) {
    const w = r.range(80, 140), x = k * (W + 80) / n - 60, y = r.range(top, top + 130) + Math.max(0, 90 - Math.abs(x - ix) * .3), pts = [[x, base + 80], [x, y + r.range(0, 50)]];
    for (let q = 1; q < 6; q++) pts.push([x + w * q / 6, y + r.range(-14, 46)]); pts.push([x + w, y + r.range(20, 90)], [x + w, base + 80]);
    c.beginPath(); L.poly(c, pts); c.fillStyle = L.lin(c, 0, y, 0, base, [col, L.mix(col, '#ff9a4a', .35)]); c.fill();
    c.fillStyle = 'rgba(20,10,28,.55)'; for (let yy = y + 62; yy < base; yy += 26) for (let xx = x + 10; xx < x + w - 16; xx += 22) if (r() < .75) c.fillRect(xx, yy, 11, 14);
    c.fillStyle = L.rgba(lit, .85); for (let q = 0; q < 2; q++) c.fillRect(x + 10 + 22 * r.int(0, 3), y + 62 + 26 * r.int(1, 4), 11, 14);
  }
  L.haze(c, 660, 130, '#ffb060', .6);
  c.fillStyle = L.lin(c, 0, 660, 0, H, ['#6d3038', '#2a1626', '#120a16']); c.fillRect(0, 672, W, 140);
  for (let k = 0; k < 46; k++) { const x = r.range(0, W), y = r.range(676, 800), s = r.range(5, 20) * (y - 620) / 110; c.beginPath(); L.poly(c, [[x, y], [x + s * .7, y - s * .8], [x + s * 1.6, y - s * .3], [x + s * 1.8, y + s * .2]]); c.fillStyle = r.pick(['#1b0f1c', '#34192a', '#5a2a34']); c.fill(); }

  const navy = ['#6f86b8', '#34456f', '#141a33'], gold = ['#ffe08a', '#ffa928', '#a84f10'], steel = ['#9aa0b8', '#4b5068', '#191a28'];
  // ── the mech, left ──
  limb(c, [[330, 470], [420, 590], [380, 730]], 58, steel); limb(c, [[210, 470], [140, 590], [160, 740]], 62, steel);
  plate(c, [[365, 480], [470, 540], [455, 640], [385, 640], [330, 560]], navy); plate(c, [[330, 640], [450, 640], [470, 760], [310, 760]], navy); plate(c, [[290, 750], [490, 750], [520, 806], [270, 806]], gold);
  plate(c, [[110, 500], [240, 480], [220, 620], [100, 640]], navy); plate(c, [[82, 640], [220, 630], [240, 760], [70, 760]], navy); plate(c, [[44, 750], [258, 750], [280, 810], [20, 810]], gold);
  joint(c, 412, 612, 27); joint(c, 146, 616, 29);
  // far arm, hanging back
  limb(c, [[120, 270], [46, 390], [70, 500]], 52, steel); plate(c, box(-8, 380, 112, 130, 22), navy); hazard(c, 6, 474, 84, 18, 5); plate(c, box(10, 510, 88, 78, 20), steel);
  // hips and torso
  plate(c, [[190, 430], [360, 430], [340, 510], [276, 545], [212, 510]], steel);
  plate(c, [[110, 190], [410, 176], [432, 300], [360, 446], [196, 450], [104, 320]], navy);
  plate(c, [[165, 214], [250, 208], [250, 330], [196, 336], [150, 290]], gold); plate(c, [[300, 206], [386, 200], [398, 282], [350, 330], [300, 330]], gold);
  L.glow(c, 275, 372, 130, '#5fd8ff', .7); c.beginPath(); c.arc(275, 372, 40, 0, TAU); c.fillStyle = L.rad(c, 275, 372, 40, ['#ffffff', '#a8f0ff', '#2a9ad8', '#0e3a66']); c.fill(); c.lineWidth = 9; c.strokeStyle = '#10131f'; c.stroke();
  for (let k = 0; k < 4; k++) { c.fillStyle = '#0e1020'; c.fillRect(215, 226 + k * 15, 26, 7); c.fillRect(310, 222 + k * 15, 26, 7); }
  // head
  plate(c, [[222, 74], [330, 66], [360, 104], [352, 172], [226, 180], [206, 120]], navy); plate(c, [[256, 34], [292, 30], [302, 82], [254, 84]], gold);
  c.save(); c.beginPath(); L.poly(c, [[236, 112], [350, 104], [346, 138], [240, 146]]); c.fillStyle = '#ffd34a'; c.shadowColor = '#ffb020'; c.shadowBlur = 34; c.fill(); c.restore(); c.fillStyle = '#fffbe0'; c.fillRect(290, 116, 50, 11); L.glow(c, 306, 122, 90, '#ffc040', .55);
  c.strokeStyle = '#1a1c2c'; c.lineWidth = 6; c.beginPath(); c.moveTo(222, 92); c.lineTo(196, 14); c.stroke(); c.beginPath(); c.arc(196, 14, 6, 0, TAU); c.fillStyle = '#ff4a3a'; c.fill(); L.glow(c, 196, 14, 26, '#ff4a3a', .8);
  // far shoulder with a missile rack
  plate(c, box(40, 150, 140, 134, 28), navy); hazard(c, 58, 254, 104, 16, 6); for (let i = 0; i < 6; i++) { const x = 78 + (i % 3) * 32, y = 186 + (i > 2 ? 34 : 0); c.beginPath(); c.arc(x, y, 12, 0, TAU); c.fillStyle = '#0c0d18'; c.fill(); c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fillStyle = '#ff6a3a'; c.fill(); }
  // the punch
  limb(c, [[420, 250], [500, 300], [540, 296]], 60, steel); plate(c, box(366, 156, 134, 142, 28), navy); hazard(c, 384, 264, 98, 17, 6); c.fillStyle = '#f5ead0'; c.font = '900 50px system-ui'; c.fillText('07', 402, 238);
  joint(c, 478, 302, 29);
  plate(c, [[470, 246], [560, 230], [574, 352], [482, 356]], gold); L.motion(c, k => { k.beginPath(); k.roundRect(556, 226, 92, 132, 20); k.fillStyle = 'rgba(255,200,110,.3)'; k.fill(); }, 120, 0, 7, .35);
  plate(c, box(556, 222, 90, 138, 20), steel); for (let k = 0; k < 4; k++) L.shape(c, q => q.roundRect(612, 226 + k * 33, 46, 31, 10), L.lin(c, 612, 0, 658, 0, ['#6a7088', '#d8dcec']), { stroke: '#0c0a14', lw: 3 });

  // ── Chef Broil, right ──
  const red = ['#ff9a72', '#d8322a', '#5e0f1c'], white = ['#ffffff', '#f1dfd2', '#a37a84'];
  const R = { dir: 1, rim: '#ffe0b0' };
  limb(c, [[900, 500], [850, 620], [880, 740]], 56, steel); limb(c, [[1040, 500], [1110, 610], [1090, 740]], 60, steel);
  plate(c, [[806, 620], [930, 620], [940, 750], [800, 750]], red, R); plate(c, [[780, 744], [950, 744], [962, 806], [752, 806]], steel, R);
  plate(c, [[1040, 612], [1168, 612], [1176, 750], [1036, 750]], red, R); plate(c, [[1016, 744], [1200, 744], [1226, 806], [1008, 806]], steel, R);
  // back arm with a fork
  limb(c, [[1130, 390], [1210, 470], [1200, 560]], 54, white); plate(c, box(1150, 520, 100, 84, 22), red, R);
  c.save(); c.strokeStyle = '#dfe4f0'; c.lineWidth = 11; c.lineCap = 'round'; c.beginPath(); c.moveTo(1200, 640); c.lineTo(1226, 420); c.moveTo(1190, 420); c.lineTo(1262, 428); c.stroke(); c.lineWidth = 8; for (const k of [0, 1, 2]) { c.beginPath(); c.moveTo(1192 + k * 35, 424 + k * 4); c.lineTo(1204 + k * 35, 344 + k * 4); c.stroke(); } c.restore();
  // coat and apron
  L.shape(c, k => { k.moveTo(836, 372); k.bezierCurveTo(900, 336, 1070, 336, 1140, 376); k.bezierCurveTo(1190, 470, 1160, 600, 1110, 640); k.lineTo(846, 640); k.bezierCurveTo(806, 580, 790, 460, 836, 372); }, L.lin(c, 820, 350, 1160, 640, white), { shadow: [-30, -24, '#5a1a3a', .55, 18], rim: [6, 5, '#fff3d8', .9], stroke: '#1a0c16', lw: 3 });
  plate(c, [[870, 366], [1100, 366], [1080, 446], [986, 476], [890, 446]], red, R);
  c.beginPath(); c.moveTo(880, 486); c.lineTo(1100, 486); c.bezierCurveTo(1130, 580, 1130, 640, 1110, 690); for (let k = 0; k < 6; k++) c.lineTo(1090 - k * 40, k % 2 ? 694 : 668); c.bezierCurveTo(856, 640, 856, 560, 880, 486); c.fillStyle = L.lin(c, 870, 480, 1110, 690, white); c.fill(); c.strokeStyle = '#1a0c16'; c.lineWidth = 3; c.stroke();
  for (const [x, y, s] of [[950, 560, 16], [1040, 610, 11], [980, 632, 8], [1062, 540, 7]]) { c.beginPath(); c.ellipse(x, y, s * 1.3, s, .4, 0, TAU); c.fillStyle = 'rgba(190,50,40,.6)'; c.fill(); }
  // oven head, no face: just the door and the fire behind it
  at(c, 975, 238, .06, 1, k => {
    L.shape(k, q => { for (const [x, y, s] of [[-86, -170, 62], [-22, -200, 74], [56, -188, 68], [104, -156, 50]]) L.circle(q, x, y, s); q.rect(-118, -166, 236, 74); }, L.lin(k, 0, -270, 0, -90, ['#ffffff', '#f6e6da', '#b98e94']), { shadow: [-20, -18, '#7a3a50', .4, 16], glow: ['rgba(255,220,170,.5)', 26] });
    k.fillStyle = 'rgba(120,60,80,.35)'; for (const x of [-70, -20, 30, 80]) k.fillRect(x, -158, 5, 56);
    plate(k, box(-150, -100, 300, 246, 18), red, R);
    plate(k, box(-134, -88, 268, 46, 8), steel, { ...R, ra: .4 }); for (let i = 0; i < 5; i++) { const x = -104 + i * 52; k.beginPath(); k.arc(x, -65, 15, 0, TAU); k.fillStyle = L.rad(k, x - 4, -70, 16, ['#ffffff', '#c8cad8', '#5a5c70']); k.fill(); k.strokeStyle = '#1a1626'; k.lineWidth = 4; k.beginPath(); k.moveTo(x, -65); k.lineTo(x + Math.cos(i * 1.9) * 13, -65 + Math.sin(i * 1.9) * 13); k.stroke(); }
    k.save(); k.beginPath(); k.roundRect(-116, -10, 232, 130, 16); k.fillStyle = L.rad(k, 0, 90, 170, ['#fff6c0', '#ffc23a', '#ff6a1a', '#8a1a10']); k.shadowColor = '#ff7a1a'; k.shadowBlur = 46; k.fill(); k.clip();
    for (let i = 0; i < 9; i++) L.flame(k, -104 + i * 26, 130, -Math.PI / 2, r.range(60, 120), 15); k.restore();
    k.strokeStyle = '#2a0c10'; k.lineWidth = 10; k.beginPath(); k.roundRect(-116, -10, 232, 130, 16); k.stroke(); k.lineWidth = 4; for (const y of [30, 72]) { k.beginPath(); k.moveTo(-112, y); k.lineTo(112, y); k.stroke(); } for (let x = -90; x < 100; x += 30) { k.beginPath(); k.moveTo(x, -6); k.lineTo(x, 116); k.stroke(); }
    k.lineCap = 'round'; k.strokeStyle = '#1a1626'; k.lineWidth = 17; k.beginPath(); k.moveTo(-108, -26); k.lineTo(108, -26); k.stroke(); k.strokeStyle = '#eef0fa'; k.lineWidth = 9; k.stroke();
  });
  L.glow(c, 970, 300, 260, '#ff7a1e', .4);
  // the cleaver arm, meeting the fist
  limb(c, [[846, 410], [764, 470], [724, 400]], 56, white); plate(c, box(790, 352, 104, 108, 26), red, R);
  c.save(); c.strokeStyle = '#1a0c16'; c.lineWidth = 34; c.lineCap = 'round'; c.beginPath(); c.moveTo(728, 446); c.lineTo(706, 356); c.stroke(); c.strokeStyle = '#8a4a2a'; c.lineWidth = 24; c.stroke(); c.restore();
  at(c, 700, 352, -.24, 1, k => { plate(k, [[-34, -210], [66, -222], [74, 6], [-34, 6]], ['#c9d2e6', '#8a94b4', '#3f4766'], { dir: -1, rim: '#ffffff', dx: 4, dy: 3 }); k.beginPath(); k.arc(44, -188, 11, 0, TAU); k.fillStyle = '#3a2038'; k.fill(); });
  plate(c, box(690, 384, 78, 76, 20), red, R);

  // impact
  L.glow(c, ix + 14, iy, 230, '#ff9a30', .38); L.glow(c, ix + 14, iy, 60, '#fff6d8', .85);
  c.save(); c.translate(ix + 14, iy); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 22; k++) { const a = k / 22 * TAU + r.range(-.08, .08), l = r.range(80, 190); c.beginPath(); L.poly(c, [[Math.cos(a - .05) * 26, Math.sin(a - .05) * 26], [Math.cos(a) * l, Math.sin(a) * l], [Math.cos(a + .05) * 26, Math.sin(a + .05) * 26]]); c.fillStyle = L.rgba(r.pick(['#fff4c8', '#ffcf6a', '#ff9a3a']), .8); c.fill(); } c.restore();
  L.sparks(c, r, 90, { x: 440, y: 90, w: 420, h: 420, color: '#ffcf7a', size: [1.5, 4], glow: 8 });
  L.sparks(c, r, 80, { color: '#ff9a4a', size: [1, 2.8], glow: 5, a: .8 });
  // small appliance soldiers below, for scale
  for (const [x, kind, s] of [[560, 'tv', 1], [640, 'phone', .92], [716, 'toast', 1.02]]) at(c, x, 776, 0, s, k => {
    k.fillStyle = '#1c1020'; k.strokeStyle = '#1c1020'; k.lineCap = 'round'; k.lineWidth = 11; k.beginPath(); k.moveTo(-8, -34); k.lineTo(-13, 0); k.moveTo(8, -34); k.lineTo(15, 0); k.moveTo(-15, -62); k.lineTo(-28, -34); k.moveTo(15, -62); k.lineTo(30, -84); k.stroke(); k.beginPath(); k.roundRect(-18, -72, 36, 46, 9); k.fill();
    if (kind === 'tv') { k.beginPath(); k.roundRect(-25, -114, 50, 40, 7); k.fillStyle = '#34263a'; k.fill(); k.beginPath(); k.roundRect(-19, -108, 38, 27, 5); k.fillStyle = '#b77aff'; k.shadowColor = '#a050ff'; k.shadowBlur = 16; k.fill(); }
    if (kind === 'phone') { k.beginPath(); k.roundRect(-14, -126, 28, 52, 6); k.fillStyle = '#34263a'; k.fill(); k.beginPath(); k.roundRect(-10, -121, 20, 40, 3); k.fillStyle = '#6ad8ff'; k.shadowColor = '#40b8ff'; k.shadowBlur = 16; k.fill(); }
    if (kind === 'toast') { k.fillStyle = '#d8924a'; k.fillRect(-12, -124, 24, 20); k.beginPath(); k.roundRect(-26, -110, 52, 36, 9); k.fillStyle = L.lin(k, 0, -110, 0, -74, ['#e6e8f2', '#7a7c90']); k.fill(); }
  });
  L.finish(c, r, { bloom: .22, vignette: .5, grain: 4, contrast: 1.07, saturate: 1.1 });
};

// ───────────────────────── Backrooms: For Survival: Level 0 opens onto the flooded pools ─────────────────────────
ART['backrooms-for-survival'] = (c, r) => {
  const cam = L.camera({ pos: [0, 1.55, 0], target: [0, 1.5, 10], fov: 66 }), Z = 6.2, hw = 4.6, top = 3.05;
  const q = (pts, fill) => { const p = pts.map(cam.P); c.beginPath(); L.poly(c, p.map(v => [v[0], v[1]])); c.fillStyle = fill; c.fill(); };
  const ln = (a, b) => { const p = cam.P(a), s = cam.P(b); c.moveTo(p[0], p[1]); c.lineTo(s[0], s[1]); };
  const n = .9, P = (x, y, z) => cam.P([x, y, z]);
  L.fill(c, '#2c240e');
  q([[-hw, 0, n], [hw, 0, n], [hw, 0, Z], [-hw, 0, Z]], L.lin(c, 0, H, 0, 560, ['#3d3115', '#7c682e', '#a08a42']));
  q([[-hw, top, n], [hw, top, n], [hw, top, Z], [-hw, top, Z]], L.lin(c, 0, 0, 0, 260, ['#5a4e2a', '#a8985c', '#c4b678']));
  q([[-hw, 0, n], [-hw, top, n], [-hw, top, Z], [-hw, 0, Z]], L.lin(c, 0, 0, 260, 0, ['#4a3c14', '#a18a38'])); q([[hw, 0, n], [hw, top, n], [hw, top, Z], [hw, 0, Z]], L.lin(c, W, 0, 1020, 0, ['#4a3c14', '#a18a38']));
  q([[-hw, 0, Z], [hw, 0, Z], [hw, top, Z], [-hw, top, Z]], L.lin(c, 0, 230, 0, 560, ['#d8c25a', '#c8b048', '#a48e36']));
  // wallpaper, ceiling tiles, carpet
  c.save(); for (let x = -hw; x < hw; x += .24) q([[x, 0, Z - .01], [x + .11, 0, Z - .01], [x + .11, top, Z - .01], [x, top, Z - .01]], 'rgba(112,88,24,.28)');
  for (const sx of [-hw, hw]) for (let z = 1.2; z < Z; z += .3) q([[sx * .999, 0, z], [sx * .999, 0, z + .13], [sx * .999, top, z + .13], [sx * .999, top, z]], 'rgba(60,44,8,.3)');
  c.strokeStyle = 'rgba(78,64,26,.65)'; c.lineWidth = 2.4; c.beginPath(); for (let x = -hw; x <= hw; x += .92) ln([x, top, n], [x, top, Z]); for (let z = 1.3; z < Z; z += .8) ln([-hw, top, z], [hw, top, z]); c.stroke(); c.restore();
  for (let k = 0; k < 420; k++) { const p = P(r.range(-hw, hw), 0, r.range(1.3, Z)); c.fillStyle = r() < .5 ? 'rgba(40,28,8,.22)' : 'rgba(230,200,110,.13)'; c.beginPath(); c.ellipse(p[0], p[1], r.range(2, 9), r.range(1, 3), 0, 0, TAU); c.fill(); }
  for (const [x, w] of [[-3.2, 1.7], [2.05, 1.7]]) { q([[x, top - .01, 3.7], [x + w, top - .01, 3.7], [x + w, top - .01, 4.5], [x, top - .01, 4.5]], '#fffbe2'); const p = P(x + w / 2, top, 4.1); L.eglow(c, p[0], p[1], 240, 90, '#fff2b0', .5); }
  for (const [x, y, s] of [[-3.3, 2.9, 80], [2.9, 2.85, 100], [3.9, .4, 60], [-2.6, .2, 50]]) { const p = P(x, y, Z - .02); L.eglow(c, p[0], p[1], s, s * .8, '#6a4a10', .5, 0, 'multiply'); L.eglow(c, p[0], p[1], s, s * .8, '#4a3408', .28, 0, 'source-over'); }
  for (const [x0, x1] of [[-hw, hw]]) q([[x0, 0, Z - .03], [x1, 0, Z - .03], [x1, .16, Z - .03], [x0, .16, Z - .03]], '#7d6726');

  // the way through
  const dl = 432, dr = 812, dt = 132, a = P(0, 0, Z)[1], db = a + 2, dcx = (dl + dr) / 2, hz = 372;
  c.save(); c.beginPath(); c.rect(dl, dt, dr - dl, db - dt); c.clip();
  c.fillStyle = L.lin(c, 0, dt, 0, db, ['#0c4f5e', '#1a8c9a', '#4fd2d2', '#23a4ae', '#0b5464']); c.fillRect(dl, dt, dr - dl, db - dt);
  L.glow(c, dcx, 250, 230, '#a8fff6', .7);
  c.strokeStyle = 'rgba(8,70,84,.4)'; c.lineWidth = 1.5; c.beginPath(); for (let k = -12; k <= 12; k++) { c.moveTo(dcx, hz - 30); c.lineTo(dcx + k * 60, dt - 60); } for (let k = 1; k < 9; k++) { const y = hz - 34 - k * k * 3.6; c.moveTo(dl, y); c.lineTo(dr, y); } c.stroke();
  for (let i = 5; i >= 1; i--) for (const s of [-1, 1]) { const d = 1 / i, x = dcx + s * (54 + 215 * d * d + 46 * d), w = 16 + 66 * d, y1 = hz + 6 + 120 * d * d, y0 = hz - 34 - 260 * d * d - 20 * d, col = L.mix('#8ff0ea', '#0e6674', L.clamp(d * 1.05));
    c.fillStyle = L.lin(c, x - s * w / 2, 0, x + s * w / 2, 0, [L.shade(col, .3), col, L.shade(col, -.35)]); c.fillRect(x - w / 2, y0, w, y1 - y0); c.strokeStyle = 'rgba(6,60,72,.35)'; c.lineWidth = 1; c.beginPath(); for (let y = y0; y < y1; y += 6 + 14 * d) { c.moveTo(x - w / 2, y); c.lineTo(x + w / 2, y); } for (let k = 1; k < 4; k++) { c.moveTo(x - w / 2 + w * k / 4, y0); c.lineTo(x - w / 2 + w * k / 4, y1); } c.stroke();
    c.fillStyle = L.rgba(col, .35); c.fillRect(x - w / 2, y1, w, 70 * d + 10); }
  c.fillStyle = L.lin(c, 0, hz + 6, 0, db, ['rgba(180,255,248,.75)', 'rgba(30,160,172,.55)', 'rgba(8,84,100,.8)']); c.fillRect(dl, hz + 6, dr - dl, db - hz);
  c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 90; k++) { const t = r() ** 1.4, y = hz + 10 + t * (db - hz - 10), w = 10 + 70 * t; c.fillStyle = L.rgba('#c8fff8', r.range(.1, .5)); c.beginPath(); c.ellipse(r.range(dl, dr), y, w * r.range(.3, 1), 1 + 3 * t, 0, 0, TAU); c.fill(); }
  c.globalCompositeOperation = 'source-over';
  // the creature: tall, thin, no face
  const body = o => { o.lineCap = o.lineJoin = 'round'; o.fillStyle = o.strokeStyle = '#06161c'; const S = (w, ...p) => { o.lineWidth = w; o.beginPath(); o.moveTo(...p[0]); for (const v of p.slice(1)) o.lineTo(...v); o.stroke(); };
    o.beginPath(); o.ellipse(622, 196, 19, 33, .06, 0, TAU); o.fill(); S(11, [622, 220], [621, 258]);
    o.beginPath(); L.blob(o, [[572, 262], [621, 250], [670, 262], [662, 310], [642, 360], [646, 396], [598, 396], [602, 360], [582, 310]]); o.fill();
    S(12, [576, 268], [556, 350], [560, 440]); S(12, [667, 268], [690, 350], [684, 440]); for (const [x, s] of [[560, -1], [684, 1]]) for (const k of [-7, 0, 7]) S(4, [x, 438], [x + k + s * 2, 476]);
    S(16, [609, 392], [602, 450], [606, 522]); S(16, [635, 392], [642, 450], [638, 522]); };
  L.layer(c, body, { blur: 9, a: .5 }); L.layer(c, body, { blur: .8 });
  c.save(); c.globalAlpha = .35; c.translate(0, 1044); c.scale(1, -1); body(c); c.restore();
  for (const x of [606, 638]) { c.strokeStyle = 'rgba(200,255,250,.8)'; c.lineWidth = 2.5; c.beginPath(); c.ellipse(x, 522, 25, 6, 0, 0, TAU); c.stroke(); }
  // wall thickness
  c.beginPath(); L.poly(c, [[dl, dt], [dl + 26, dt + 18], [dl + 26, db - 10], [dl, db]]); c.fillStyle = L.lin(c, dl, 0, dl + 26, 0, ['#a8923a', '#5fb0a0']); c.fill(); c.beginPath(); L.poly(c, [[dr, dt], [dr - 26, dt + 18], [dr - 26, db - 10], [dr, db]]); c.fillStyle = L.lin(c, dr, 0, dr - 26, 0, ['#a8923a', '#5fb0a0']); c.fill(); c.beginPath(); L.poly(c, [[dl, dt], [dr, dt], [dr - 26, dt + 18], [dl + 26, dt + 18]]); c.fillStyle = '#6f7a44'; c.fill();
  c.restore();
  // the room goes dim around it, and the pool light spills out
  L.layer(c, o => { o.fillStyle = L.rad(o, dcx, 380, 820, [[0, '#ffffff'], [.32, '#e2d2a0'], [.7, '#8a7444'], [1, '#3a2c18']]); o.fillRect(0, 0, W, H); o.clearRect(dl, dt, dr - dl, db - dt); }, { gco: 'multiply', a: .8 });
  L.layer(c, o => { o.fillStyle = '#6ff5ea'; o.fillRect(dl - 6, dt - 6, dr - dl + 12, db - dt + 6); o.globalCompositeOperation = 'destination-out'; o.fillRect(dl + 16, dt + 16, dr - dl - 32, db - dt - 16); }, { blur: 26, gco: 'screen', a: .75 });
  L.layer(c, o => { o.fillStyle = L.lin(o, 0, db, 0, H, ['rgba(120,250,240,.75)', 'rgba(60,190,196,.05)']); o.beginPath(); L.poly(o, [[dl, db], [dr, db], [dr + 210, H], [dl - 210, H]]); o.fill(); }, { blur: 20, gco: 'screen', a: .8 });
  // water creeping over the carpet
  const pud = k => L.blob(k, [[dl + 4, db], [dr - 4, db], [dr + 44, db + 40], [dr - 30, db + 74], [dr - 90, db + 128], [dcx, db + 104], [dl + 60, db + 146], [dl - 40, db + 104], [dl - 70, db + 48]]);
  L.shape(c, pud, L.lin(c, 0, db, 0, db + 150, ['rgba(150,250,240,.95)', 'rgba(40,160,170,.85)', 'rgba(14,84,96,.85)']), { rim: [0, 5, '#e8fffb', .8, 1.5] });
  c.save(); c.beginPath(); pud(c); c.clip(); c.globalAlpha = .42; c.translate(0, 1130); c.scale(1, -1); body(c); c.restore();
  c.save(); c.beginPath(); pud(c); c.clip(); c.globalCompositeOperation = 'lighter'; for (let k = 0; k < 26; k++) { c.fillStyle = L.rgba('#d8fffa', r.range(.12, .45)); c.beginPath(); c.ellipse(r.range(dl - 40, dr + 30), r.range(db + 6, db + 134), r.range(12, 54), r.range(1.4, 3.4), 0, 0, TAU); c.fill(); } c.restore();

  // the hand and flashlight, and its beam
  L.cone(c, 905, 560, 700, 330, 26, 150, '#fff0b8', .34, 16);
  at(c, 1040, 700, -2.4, 1.12, k => { // points up and to the left
    const skin = ['#ffe0be', '#e8a678', '#8a4c30'];
    L.shape(k, o => o.roundRect(-330, -58, 250, 118, 40), L.lin(k, 0, 60, 0, -58, ['#eef0ea', '#b9bdb4', '#5c6058']), { stroke: '#2a221a', lw: 4 });
    L.shape(k, o => o.roundRect(-118, -56, 170, 112, 50), L.lin(k, 0, 56, 0, -56, skin), { stroke: '#4a2414', lw: 3 });
    L.shape(k, o => o.roundRect(-96, -31, 214, 62, 12), L.lin(k, 0, 31, 0, -31, ['#8a8e9c', '#34363f', '#0c0d12']), { stroke: '#08080c', lw: 4 });
    k.strokeStyle = 'rgba(0,0,0,.6)'; k.lineWidth = 4; for (let x = 62; x < 112; x += 12) { k.beginPath(); k.moveTo(x, -29); k.lineTo(x, 29); k.stroke(); }
    L.shape(k, o => L.poly(o, [[112, -33], [152, -50], [190, -50], [190, 50], [152, 50], [112, 33]]), L.lin(k, 0, 50, 0, -50, ['#a0a4b2', '#3c3e48', '#101116']), { stroke: '#08080c', lw: 4 });
    k.beginPath(); k.ellipse(191, 0, 13, 47, 0, 0, TAU); k.fillStyle = '#fffbe0'; k.shadowColor = '#fff0a0'; k.shadowBlur = 40; k.fill(); k.shadowBlur = 0;
    for (let i = 0; i < 4; i++) L.shape(k, o => o.roundRect(-84 + i * 33, -46, 31, 76, 15), L.lin(k, 0, 30, 0, -46, skin), { stroke: '#5a2e1a', lw: 3 });
    L.shape(k, o => o.roundRect(-60, 22, 112, 32, 16), L.lin(k, 0, 54, 0, 22, skin), { stroke: '#5a2e1a', lw: 3 });
  });
  L.glow(c, 880, 555, 120, '#fff2b8', .6);
  L.sparks(c, r, 80, { x: 300, y: 120, w: 700, h: 560, color: '#e8fff6', size: [.8, 2.2], glow: 4, a: .55 });
  L.finish(c, r, { bloom: .4, vignette: .62, grain: 6, contrast: 1.07, saturate: 1.1 });
};
})();
