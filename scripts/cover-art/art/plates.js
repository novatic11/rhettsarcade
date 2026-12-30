// Covers built on plates: pictures of the game's own models and rooms, posed and shot in the game itself, then lit and graded here.
// Rendered at 1280×800 with the HUD off. Plates load before any painting (await PLATES in index.html).
const PLATE = {}, PLATES = Promise.all(['mech-frontlines', 'survival-level0', 'survival-pools'].map(async n => { const i = new Image(); i.src = 'plates/' + n + '.webp'; await i.decode(); PLATE[n] = i; }));

// ───────────────────────── Mech Frontlines: a Mega Mech and Chef Broil, about to trade blows ─────────────────────────
ART['mech-frontlines'] = (c, r) => {
  const z = 1.05, X = x => W / 2 + (x - W / 2) * z, Y = y => H + (y - H) * z + 14;
  c.save(); c.filter = 'brightness(1.02) contrast(1.08) saturate(1.14)'; c.drawImage(PLATE['mech-frontlines'], X(0), Y(0), W * z, H * z); c.restore();
  // a hotter sky behind the ruins
  L.layer(c, o => { o.fillStyle = L.lin(o, 0, 0, 0, 640, [[0, 'rgba(30,40,96,0.6)'], [0.45, 'rgba(120,50,70,0.35)'], [0.8, 'rgba(255,120,40,0.4)'], [1, 'rgba(255,120,40,0)']]); o.fillRect(0, 0, W, 640); }, { gco: 'soft-light' });
  L.glow(c, 655, 540, 400, '#ff8a2e', 0.13);
  // fist and oven door, the two hot spots
  const fx = X(642), fy = Y(262);
  L.glow(c, fx, fy, 190, '#ffb13a', 0.24); L.glow(c, fx, fy, 60, '#fff0c0', 0.32);
  L.glow(c, X(800), Y(262), 150, '#ff7a1e', 0.12);
  L.glow(c, X(432), Y(290), 120, '#ffc04a', 0.12);
  // embers and dust rolling in from the ruins
  L.sparks(c, r, 60, { x: 60, y: 200, w: 1160, h: 520, color: '#ffa04a', size: [0.8, 2.4], glow: 6, a: 0.75 });
  L.sparks(c, r, 22, { x: fx - 110, y: fy - 130, w: 220, h: 240, color: '#ffe2a0', size: [1, 2.6], glow: 8 });
  L.haze(c, 740, 110, '#ff9a4a', 0.22);
  L.finish(c, r, { bloom: 0.2, bloomBlur: 18, vignette: 0.5, grain: 4, contrast: 1.06, saturate: 1.06 });
};

// ───────────────────────── Backrooms: For Survival: Level 0 opens onto the flooded pools ─────────────────────────
ART['backrooms-for-survival'] = (c, r) => {
  const x0 = 452, x1 = 806, top = 206, base = 622, s = 0.655, pool = PLATE['survival-pools'], px = (x0 + x1) / 2 - 640 * s, py = 604 - 746 * s;
  const door = o => { o.beginPath(); o.rect(x0, top, x1 - x0, base - top); }, door2 = o => o.rect(x0, top, x1 - x0, base - top);
  c.drawImage(PLATE['survival-level0'], 0, 0, W, H);
  // Level 0 goes dim, so the way through is the light in the room
  L.layer(c, o => { o.fillStyle = L.rad(o, 630, 420, 860, [[0, 'rgba(120,104,60,1)'], [0.55, 'rgba(96,80,42,1)'], [1, 'rgba(40,30,14,1)']]); o.fillRect(0, 0, W, H); }, { gco: 'multiply', a: 0.62 });
  // the way through
  c.save(); door(c); c.clip();
  c.filter = 'brightness(1.12) contrast(1.3) saturate(1.25)'; c.drawImage(pool, px, py, W * s, H * s); c.filter = 'none';
  c.globalCompositeOperation = 'lighter'; L.glow(c, 634, 330, 190, '#8ff6ff', 0.16);
  c.globalCompositeOperation = 'source-over';
  // the thickness of the wall
  for (const [a, b] of [[x0, 24], [x1, -24]]) { c.beginPath(); c.moveTo(a, top); c.lineTo(a + b, top + 16); c.lineTo(a + b, base - 12); c.lineTo(a, base); c.closePath(); c.fillStyle = L.lin(c, a, 0, a + b, 0, ['#8a7a3c', '#4f8f86']); c.fill(); }
  c.beginPath(); L.poly(c, [[x0, top], [x1, top], [x1 - 24, top + 16], [x0 + 24, top + 16]]); c.fillStyle = '#5f6b45'; c.fill();
  c.restore();
  // light spilling round the edges and across the carpet
  L.layer(c, o => { o.beginPath(); o.rect(x0 - 70, top - 60, x1 - x0 + 140, base - top + 60); door2(o); o.clip('evenodd'); o.filter = 'blur(26px)'; o.fillStyle = 'rgba(110,235,225,0.6)'; o.fillRect(x0 - 10, top - 10, x1 - x0 + 20, base - top + 10); }, { gco: 'screen', a: 0.7 });
  c.save(); c.strokeStyle = 'rgba(52,44,20,0.85)'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, base); c.lineTo(x0, top); c.lineTo(x1, top); c.lineTo(x1, base); c.stroke(); c.restore();
  L.layer(c, o => { o.fillStyle = L.lin(o, 0, base, 0, H, ['rgba(110,240,236,0.75)', 'rgba(60,180,190,0.05)']); o.beginPath(); L.poly(o, [[x0 + 4, base], [x1 - 4, base], [x1 + 150, H], [x0 - 190, H]]); o.fill(); }, { blur: 16, gco: 'screen', a: 0.8 });
  // pool water creeping over the carpet, with the doorway in it
  L.layer(c, o => {
    o.save(); o.beginPath(); o.moveTo(x0 + 2, base); o.lineTo(x1 - 2, base);
    o.bezierCurveTo(x1 + 60, base + 22, x1 - 20, base + 60, x1 + 6, base + 92); o.bezierCurveTo(x1 - 50, base + 150, 640, base + 116, 560, base + 146); o.bezierCurveTo(440, base + 150, 350, base + 118, 392, base + 76); o.bezierCurveTo(410, base + 40, 400, base + 14, x0 + 2, base); o.closePath(); o.clip();
    o.translate(0, base * 2); o.scale(1, -1); o.filter = 'brightness(1.15) saturate(1.3) blur(2px)'; o.drawImage(pool, px, py + 8, W * s, H * s); o.restore();
  }, { a: 0.78, blur: 3 });
  L.sparks(c, r, 60, { x: 380, y: 200, w: 520, h: 420, color: '#c8fff8', size: [0.6, 1.8], glow: 3, a: 0.5 });
  L.finish(c, r, { bloom: 0.4, bloomBlur: 20, vignette: 0.62, grain: 7, contrast: 1.08, saturate: 1.08 });
};
