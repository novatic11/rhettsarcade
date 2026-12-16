/* The Undercroft 2 — "Lead & Glass" art direction. Faceted stained-glass figures, generated windows, candlelight. */
'use strict';
(() => {
const UC = window.UC, { W, H, FLOOR, LEFT, RIGHT, TOP } = UC;
const OUT = '#120b0d', TAU = Math.PI * 2;
const LIGHT = { x: -.55, y: -.83 };
const rgbCache = new Map();
function rgb(hex) {
  let v = rgbCache.get(hex); if (v) return v;
  if (hex.startsWith('rgb')) { v = hex.match(/[\d.]+/g).slice(0, 3).map(Number); rgbCache.set(hex, v); return v; }
  const h = hex.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
  v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; rgbCache.set(hex, v); return v;
}
const shadeCache = new Map();
function shade(hex, f) {
  const k = hex + f.toFixed(2); let v = shadeCache.get(k); if (v) return v;
  const [r, g, b] = rgb(hex); const m = f > 1 ? (c => c + (255 - c) * (f - 1)) : (c => c * f);
  v = `rgb(${Math.round(UC.clamp(m(r), 0, 255))},${Math.round(UC.clamp(m(g), 0, 255))},${Math.round(UC.clamp(m(b), 0, 255))})`;
  if (shadeCache.size > 4000) shadeCache.clear(); shadeCache.set(k, v); return v;
}
function alpha(hex, a) { const [r, g, b] = rgb(hex); return `rgba(${r},${g},${b},${a})`; }
const glowCache = new Map();
function glow(color, size = 64) {
  const k = color + size; let c = glowCache.get(k); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = size; const g = c.getContext('2d'), gr = g.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gr.addColorStop(0, alpha(color, 1)); gr.addColorStop(.25, alpha(color, .45)); gr.addColorStop(.6, alpha(color, .12)); gr.addColorStop(1, alpha(color, 0));
  g.fillStyle = gr; g.fillRect(0, 0, size, size); glowCache.set(k, c); return c;
}
function drawGlow(ctx, x, y, radius, color, a = 1) { const prev = ctx.globalCompositeOperation, pa = ctx.globalAlpha; ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = a * pa; ctx.drawImage(glow(color), x - radius, y - radius, radius * 2, radius * 2); ctx.globalAlpha = pa; ctx.globalCompositeOperation = prev; }

// Faceted polygon: each triangle fan slice is lit by its outward normal, then the whole shape gets a lead outline.
function gem(ctx, cx, cy, pts, base, opt = {}) {
  const n = pts.length, flash = opt.flash || 0;
  for (let i = 0; i < n; i++) {
    const a = pts[i], b = pts[(i + 1) % n];
    const mx = (a[0] + b[0]) / 2 - cx, my = (a[1] + b[1]) / 2 - cy, len = Math.hypot(mx, my) || 1;
    const lit = (mx / len) * LIGHT.x + (my / len) * LIGHT.y;
    ctx.fillStyle = flash > .5 ? '#fff8ec' : shade(base, .72 + .42 * Math.max(-.4, lit) + (opt.bright || 0));
    ctx.beginPath(); ctx.moveTo(cx + (opt.ox || 0), cy + (opt.oy || 0)); ctx.lineTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.closePath(); ctx.fill();
  }
  if (opt.inner !== false) { ctx.strokeStyle = alpha('#000000', .22); ctx.lineWidth = 1; for (const p of pts) { ctx.beginPath(); ctx.moveTo(cx + (opt.ox || 0), cy + (opt.oy || 0)); ctx.lineTo(p[0], p[1]); ctx.stroke(); } }
  ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])); ctx.closePath();
  ctx.strokeStyle = opt.outline || OUT; ctx.lineWidth = opt.lw || 3; ctx.lineJoin = 'round'; ctx.stroke();
}
const ngon = (cx, cy, r, n, rot = 0, sx = 1, sy = 1) => Array.from({ length: n }, (_, i) => { const a = rot + i / n * TAU; return [cx + Math.cos(a) * r * sx, cy + Math.sin(a) * r * sy]; });
function eye(ctx, x, y, r, color, open = 1) {
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(x, y, r * 1.25, r * 1.25 * Math.max(.15, open), 0, 0, TAU); ctx.fill();
  ctx.fillStyle = color; ctx.beginPath(); ctx.ellipse(x, y, r * .7, r * .7 * Math.max(.1, open), 0, 0, TAU); ctx.fill();
  drawGlow(ctx, x, y, r * 4, color, .55);
}

// ------------------------------------------------------------ Stained glass generation
function glassImage(w, h, inside, seeds, lead = 3.2) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'), img = g.createImageData(w, h), d = img.data;
  const cols = seeds.map(s => rgb(s.color)), n = seeds.length, sx = seeds.map(s => s.x), sy = seeds.map(s => s.y);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!inside(x, y)) continue;
    let b1 = 1e9, b2 = 1e9, i1 = 0;
    for (let i = 0; i < n; i++) { const dx = x - sx[i], dy = y - sy[i], dd = dx * dx + dy * dy; if (dd < b1) { b2 = b1; b1 = dd; i1 = i; } else if (dd < b2) b2 = dd; }
    const d1 = Math.sqrt(b1), d2 = Math.sqrt(b2), o = (y * w + x) * 4;
    if (d2 - d1 < lead) { d[o] = 22; d[o + 1] = 14; d[o + 2] = 14; d[o + 3] = 255; continue; }
    const edge = UC.clamp((d2 - d1) / 22, 0, 1), f = .62 + .5 * edge + (Math.random() - .5) * .07, col = cols[i1];
    d[o] = Math.min(255, col[0] * f + 18 * edge); d[o + 1] = Math.min(255, col[1] * f + 14 * edge); d[o + 2] = Math.min(255, col[2] * f + 10 * edge); d[o + 3] = 255;
  }
  g.putImageData(img, 0, 0); return c;
}
function lancetPath(ctx, x, y, w, h) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w * .7); ctx.quadraticCurveTo(x, y + w * .1, x + w / 2, y); ctx.quadraticCurveTo(x + w, y + w * .1, x + w, y + w * .7); ctx.lineTo(x + w, y + h); ctx.closePath(); }
function makeLancet(r, w, h, pal) {
  const inside = (x, y) => { if (y > h - 1 || x < 0 || x > w - 1) return false; if (y >= w * .7) return true; const t = (w * .7 - y) / (w * .7), half = w / 2 * Math.sqrt(Math.max(0, 1 - t * t)); return Math.abs(x - w / 2) < half * 1.0 - 0; };
  const seeds = [], cell = 30 + r.f() * 8, half = w / 2;
  const medY = h * (.32 + r.f() * .2), medR = w * .34, accent = r.pick(pal), center = r.pick(pal), body = [r.pick(pal), r.pick(pal), r.pick(pal)];
  for (let y = cell * .5; y < h; y += cell) for (let x = cell * .45; x < half; x += cell) {
    const jx = x + (r.f() - .5) * cell * .55, jy = y + (r.f() - .5) * cell * .55;
    if (Math.hypot(half - jx, medY - jy) < medR + 8) continue;
    const edge = jx < cell * .7, color = edge ? accent : body[Math.floor(r.f() * 3)];
    seeds.push({ x: jx, y: jy, color }); seeds.push({ x: w - jx, y: jy, color });
  }
  const ring = 7 + Math.floor(r.f() * 4), ringCol = r.pick(pal);
  for (let i = 0; i < ring; i++) { const a = i / ring * TAU; seeds.push({ x: half + Math.cos(a) * medR * .62, y: medY + Math.sin(a) * medR * .62, color: i % 2 ? ringCol : accent }); }
  seeds.push({ x: half, y: medY, color: center });
  return glassImage(w, h, inside, seeds);
}
function makeRose(r, R, pal) {
  const size = R * 2, inside = (x, y) => Math.hypot(x - R, y - R) < R;
  const seeds = [{ x: R, y: R, color: r.pick(pal) }], rings = [[.24, 6], [.44, 12], [.63, 12], [.82, 24], [.95, 36]];
  rings.forEach(([rad, count], k) => { const c1 = r.pick(pal), c2 = r.pick(pal), off = k % 2 ? Math.PI / count : 0; for (let i = 0; i < count; i++) { const a = off + i / count * TAU; seeds.push({ x: R + Math.cos(a) * R * rad, y: R + Math.sin(a) * R * rad, color: i % 2 ? c1 : c2 }); } });
  return glassImage(size, size, inside, seeds, 3.6);
}

// ------------------------------------------------------------ Backgrounds
function avgColor(pal) { let r = 0, g = 0, b = 0; for (const c of pal) { const v = rgb(c); r += v[0]; g += v[1]; b += v[2]; } const n = pal.length; return '#' + [r / n, g / n, b / n].map(v => Math.round(v).toString(16).padStart(2, '0')).join(''); }
function buildBackground(room) {
  const biome = UC.BIOMES[room.biome], R = UC.R(UC.mulberry(room.seed ^ 0x5bd1e995)), c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d'), canFilter = 'filter' in g;
  g.fillStyle = biome.dark; g.fillRect(0, 0, W, H);
  // Ashlar masonry.
  for (let y = TOP - 20, row = 0; y < FLOOR; y += 38, row++) {
    let x = LEFT - 40 - (row % 2) * 40;
    while (x < RIGHT + 40) { const bw = 62 + R.int(0, 60), f = .82 + R.f() * .28; g.fillStyle = shade(biome.stone, f); g.fillRect(x + 2, y + 2, bw - 3, 34); g.fillStyle = alpha(biome.stoneLt, .35); g.fillRect(x + 2, y + 2, bw - 3, 2); g.fillRect(x + 2, y + 2, 2, 32); g.fillStyle = alpha('#000000', .35); g.fillRect(x + 2, y + 33, bw - 3, 3); if (R.chance(.12)) { g.strokeStyle = alpha('#000000', .4); g.lineWidth = 1; g.beginPath(); let cx = x + R.range(10, bw - 10), cy = y + 4; g.moveTo(cx, cy); for (let k = 0; k < 3; k++) { cx += R.range(-8, 8); cy += R.range(6, 11); g.lineTo(cx, cy); } g.stroke(); } x += bw; }
  }
  // Blind arcade along the lower wall.
  const arcH = 120, arcY = FLOOR - arcH; g.fillStyle = alpha('#000000', .28);
  for (let x = LEFT + 10; x < RIGHT - 40; x += 74) { g.beginPath(); g.moveTo(x, FLOOR); g.lineTo(x, arcY + 30); g.quadraticCurveTo(x, arcY, x + 30, arcY - 6); g.quadraticCurveTo(x + 60, arcY, x + 60, arcY + 30); g.lineTo(x + 60, FLOOR); g.closePath(); g.fill(); g.strokeStyle = alpha(biome.stoneLt, .35); g.lineWidth = 2; g.stroke(); }
  g.fillStyle = shade(biome.trim, .55); g.fillRect(LEFT, arcY - 22, RIGHT - LEFT, 6); g.fillStyle = alpha(biome.trim, .5); g.fillRect(LEFT, arcY - 22, RIGHT - LEFT, 1.5);
  // Windows.
  const layouts = [['rose'], ['lancet', 'lancet'], ['lancet', 'rose', 'lancet'], ['lancet', 'lancet', 'lancet'], ['rose', 'rose']];
  const layout = room.node?.type === 'boss' ? ['lancet', 'rose', 'lancet'] : R.pick(layouts), windows = [], span = RIGHT - LEFT, slot = span / layout.length;
  layout.forEach((kind, i) => {
    const cx = LEFT + slot * (i + .5) + R.range(-20, 20);
    if (kind === 'rose') { const rad = Math.min(slot * .38, R.range(100, 135)), cy = TOP + 40 + rad + R.range(0, 30); const img = makeRose(R, Math.round(rad), biome.glass); windows.push({ kind, x: cx - rad, y: cy - rad, w: rad * 2, h: rad * 2, cx, cy, img, color: avgColor(biome.glass) }); }
    else { const w = Math.round(Math.min(slot * .48, R.range(110, 160))), h = Math.round(R.range(280, 360)), x = cx - w / 2, y = TOP + 34 + R.range(0, 20); const img = makeLancet(R, w, h, biome.glass); windows.push({ kind, x, y, w, h, cx, cy: y + h / 2, img, color: avgColor(biome.glass) }); }
  });
  for (const win of windows) {
    // Stone frame, glow halo, glass, iron saddle bars, tracery.
    g.save(); g.fillStyle = alpha(win.color, .16); if (canFilter) g.filter = 'blur(26px)'; g.fillRect(win.x - 30, win.y - 30, win.w + 60, win.h + 60); g.restore();
    g.save(); if (win.kind === 'rose') { g.beginPath(); g.arc(win.cx, win.cy, win.w / 2 + 14, 0, TAU); g.fillStyle = shade(biome.stone, 1.25); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke(); }
    else { lancetPath(g, win.x - 12, win.y - 12, win.w + 24, win.h + 24); g.fillStyle = shade(biome.stone, 1.25); g.fill(); g.strokeStyle = OUT; g.lineWidth = 3; g.stroke(); }
    g.restore();
    g.drawImage(win.img, win.x, win.y);
    g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .28; if (canFilter) g.filter = 'blur(10px)'; g.drawImage(win.img, win.x, win.y); g.restore();
    g.strokeStyle = alpha('#140c0c', .85); g.lineWidth = 2;
    if (win.kind === 'lancet') for (let y = win.y + 55; y < win.y + win.h; y += 58) { g.beginPath(); g.moveTo(win.x, y); g.lineTo(win.x + win.w, y); g.stroke(); }
    g.strokeStyle = shade(biome.trim, .8); g.lineWidth = 4;
    if (win.kind === 'rose') { g.beginPath(); g.arc(win.cx, win.cy, win.w / 2, 0, TAU); g.stroke(); g.beginPath(); g.arc(win.cx, win.cy, win.w * .12, 0, TAU); g.stroke(); }
    else { lancetPath(g, win.x, win.y, win.w, win.h); g.stroke(); }
    // Sill.
    const sillY = win.kind === 'rose' ? win.cy + win.h / 2 + 14 : win.y + win.h + 12; g.fillStyle = shade(biome.stone, 1.35); g.fillRect(win.cx - win.w / 2 - 22, sillY, win.w + 44, 10); g.fillStyle = OUT; g.fillRect(win.cx - win.w / 2 - 22, sillY + 10, win.w + 44, 3);
  }
  room.windows = windows.map(w => ({ cx: w.cx, cy: w.cy, w: w.w, h: w.h, kind: w.kind, color: w.color, y: w.y }));
  // Biome dressing.
  decorate(g, room, biome, R);
  // Side walls & ceiling vault.
  for (const [x0, x1] of [[0, LEFT], [RIGHT, W]]) { const gr = g.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, shade(biome.stone, .55)); gr.addColorStop(1, shade(biome.stone, .95)); g.fillStyle = gr; g.fillRect(x0, 0, x1 - x0, H); for (let y = 10; y < H; y += 46) { g.fillStyle = alpha(biome.stoneLt, .25); g.fillRect(x0 + 4, y, x1 - x0 - 8, 2); g.fillStyle = alpha('#000000', .4); g.fillRect(x0 + 4, y + 42, x1 - x0 - 8, 3); } g.fillStyle = OUT; g.fillRect(x0 === 0 ? x1 - 4 : x0, 0, 4, H); }
  g.fillStyle = shade(biome.stone, .6); g.fillRect(0, 0, W, TOP); g.fillStyle = shade(biome.trim, .7); g.fillRect(LEFT, TOP - 7, RIGHT - LEFT, 4); g.fillStyle = OUT; g.fillRect(0, TOP - 3, W, 3);
  g.strokeStyle = alpha(biome.stoneLt, .4); g.lineWidth = 3; for (let x = LEFT + 70; x < RIGHT; x += 140) { g.beginPath(); g.moveTo(x - 70, TOP - 8); g.quadraticCurveTo(x, -30, x + 70, TOP - 8); g.stroke(); }
  // Floor.
  if (!room.water) {
    g.fillStyle = shade(biome.stone, .7); g.fillRect(0, FLOOR, W, H - FLOOR);
    for (let x = LEFT - 30, i = 0; x < RIGHT; x += 92, i++) { g.fillStyle = shade(biome.stone, i % 2 ? 1.05 : .92); g.fillRect(x + 2, FLOOR + 8, 88, 30); g.fillStyle = alpha(biome.stoneLt, .4); g.fillRect(x + 2, FLOOR + 8, 88, 2); }
    g.fillStyle = shade(biome.stone, .45); g.fillRect(0, FLOOR + 40, W, H - FLOOR - 40);
    g.fillStyle = biome.trim; g.fillRect(LEFT - 4, FLOOR, RIGHT - LEFT + 8, 3); g.fillStyle = shade(biome.trim, .6); g.fillRect(LEFT - 4, FLOOR + 3, RIGHT - LEFT + 8, 4); g.fillStyle = OUT; g.fillRect(LEFT - 4, FLOOR + 7, RIGHT - LEFT + 8, 2);
  } else { g.fillStyle = shade(biome.stone, .5); g.fillRect(0, FLOOR - 30, W, H - FLOOR + 30); }
  // Floor light pools under windows.
  for (const w of windows) { const gr = g.createRadialGradient(w.cx + 60, FLOOR, 10, w.cx + 60, FLOOR, 220); gr.addColorStop(0, alpha(w.color, .22)); gr.addColorStop(1, alpha(w.color, 0)); g.fillStyle = gr; g.fillRect(w.cx - 200, FLOOR - 120, 520, 180); }
  // Vignette.
  const v = g.createRadialGradient(W / 2, H / 2, 260, W / 2, H / 2, 820); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
  return c;
}
function skullAt(g, x, y, s, col) { g.fillStyle = col; g.beginPath(); g.arc(x, y, s, Math.PI, 0); g.lineTo(x + s * .7, y + s * .9); g.lineTo(x - s * .7, y + s * .9); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 1.5; g.stroke(); g.fillStyle = OUT; g.beginPath(); g.arc(x - s * .38, y + s * .1, s * .26, 0, TAU); g.arc(x + s * .38, y + s * .1, s * .26, 0, TAU); g.fill(); }
function decorate(g, room, biome, R) {
  const b = biome.id;
  if (b === 'ossuary' || b === 'narthex') {
    for (let i = 0; i < 5; i++) { const x = R.range(LEFT + 40, RIGHT - 80), y = R.range(FLOOR - 104, FLOOR - 60); g.fillStyle = alpha('#000000', .45); g.beginPath(); g.ellipse(x, y, 34, 22, 0, Math.PI, 0); g.lineTo(x + 34, y + 14); g.lineTo(x - 34, y + 14); g.fill(); if (b === 'ossuary') for (let k = 0; k < 5; k++) skullAt(g, x - 22 + k * 11, y + 4 - (k % 2) * 6, 5.5, shade('#e8dcc0', .7 + R.f() * .2)); }
    if (b === 'narthex') for (let i = 0; i < 4; i++) { const x = LEFT + 120 + i * 300 + R.range(-30, 30), col = R.pick(biome.glass); g.fillStyle = shade(col, .7); g.beginPath(); g.moveTo(x - 26, TOP); g.lineTo(x + 26, TOP); g.lineTo(x + 26, TOP + 110); g.lineTo(x, TOP + 90); g.lineTo(x - 26, TOP + 110); g.closePath(); g.fill(); g.strokeStyle = OUT; g.lineWidth = 2; g.stroke(); g.fillStyle = biome.trim; g.fillRect(x - 26, TOP + 8, 52, 3); }
  }
  if (b === 'drowned') {
    g.fillStyle = alpha('#000000', .25); g.fillRect(LEFT, FLOOR - 190, RIGHT - LEFT, 160);
    for (let i = 0; i < 26; i++) { const x = R.range(LEFT, RIGHT), len = R.range(20, 90); g.strokeStyle = alpha('#2a5a4a', .55); g.lineWidth = R.range(2, 4); g.beginPath(); g.moveTo(x, TOP); g.quadraticCurveTo(x + R.range(-8, 8), TOP + len / 2, x + R.range(-4, 4), TOP + len); g.stroke(); }
  }
  if (b === 'clockwork') {
    g.strokeStyle = shade(biome.trim, .6); g.lineWidth = 10; for (const y of [TOP + 30, FLOOR - 150]) { g.beginPath(); g.moveTo(LEFT, y); g.lineTo(RIGHT, y); g.stroke(); } g.strokeStyle = OUT; g.lineWidth = 2; for (const y of [TOP + 25, TOP + 35, FLOOR - 155, FLOOR - 145]) { g.beginPath(); g.moveTo(LEFT, y); g.lineTo(RIGHT, y); g.stroke(); }
    for (let x = LEFT + 40; x < RIGHT; x += 120) { g.fillStyle = shade(biome.trim, .9); g.beginPath(); g.arc(x, TOP + 30, 4, 0, TAU); g.arc(x, FLOOR - 150, 4, 0, TAU); g.fill(); }
    room.gears = Array.from({ length: 3 }, () => ({ x: R.range(LEFT + 100, RIGHT - 100), y: R.range(TOP + 120, FLOOR - 200), r: R.range(50, 95), dir: R.chance(.5) ? 1 : -1 }));
  }
  if (b === 'mycelium') {
    g.strokeStyle = alpha('#c9a0ff', .22); g.lineWidth = 1.5;
    for (let i = 0; i < 14; i++) { let x = R.range(LEFT, RIGHT), y = R.chance(.5) ? TOP : FLOOR; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 9; k++) { x += R.range(-40, 40); y += (y < H / 2 ? 1 : -1) * R.range(10, 30); g.lineTo(x, y); } g.stroke(); }
    room.shrooms = Array.from({ length: 9 }, () => ({ x: R.range(LEFT + 20, RIGHT - 20), s: R.range(6, 14), c: R.pick(biome.glass), ph: R.range(0, 6) }));
  }
  if (b === 'ember') {
    g.lineCap = 'round';
    for (let i = 0; i < 10; i++) { let x = R.range(LEFT, RIGHT), y = R.range(TOP + 40, FLOOR); g.strokeStyle = alpha('#ff7a2a', .55); g.lineWidth = 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 5; k++) { x += R.range(-20, 20); y += R.range(8, 22); g.lineTo(x, y); } g.stroke(); }
    for (let i = 0; i < 5; i++) { const x = R.range(LEFT + 30, RIGHT - 30), len = R.range(60, 200); g.strokeStyle = alpha('#3a2020', .9); g.lineWidth = 3; g.setLineDash([5, 4]); g.beginPath(); g.moveTo(x, TOP); g.lineTo(x, TOP + len); g.stroke(); g.setLineDash([]); }
  }
}

// ------------------------------------------------------------ World pieces
function drawPlatform(ctx, p, biome, t) {
  const shake = p.crumble > 0 ? Math.sin(t * 60) * 2 * (p.crumble / .6) : 0, x = p.x + shake, y = p.y + (p.fall || 0);
  if (p.gone) return;
  ctx.globalAlpha = p.fall ? Math.max(0, 1 - p.fall / 60) : 1;
  ctx.fillStyle = OUT; ctx.fillRect(x - 3, y - 2, p.w + 6, 24);
  ctx.fillStyle = shade(biome.stone, 1.35); ctx.fillRect(x, y + 3, p.w, 14);
  ctx.fillStyle = biome.trim; ctx.fillRect(x, y, p.w, 3);
  ctx.fillStyle = shade(biome.stone, .9); for (let k = x + 4; k < x + p.w - 10; k += 26) ctx.fillRect(k, y + 6, 22, 8);
  ctx.fillStyle = shade(biome.stone, .7); ctx.beginPath(); ctx.moveTo(x + 8, y + 22); ctx.lineTo(x + p.w / 2, y + 36); ctx.lineTo(x + p.w - 8, y + 22); ctx.closePath(); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.stroke();
  if (p.crumbly) { ctx.strokeStyle = alpha('#000000', .6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x + p.w * .3, y + 3); ctx.lineTo(x + p.w * .36, y + 12); ctx.lineTo(x + p.w * .3, y + 18); ctx.moveTo(x + p.w * .7, y + 3); ctx.lineTo(x + p.w * .64, y + 16); ctx.stroke(); }
  ctx.globalAlpha = 1;
}
function drawAnchor(ctx, a, biome, t, state) {
  const sway = Math.sin(t * 1.6 + a.x * .01) * 2, x = a.x + sway, y = a.y, hot = state.hover ? 1 : 0, col = biome.anchor;
  if (a.y < 330 && !a.rail) { ctx.strokeStyle = alpha('#000000', .55); ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(a.x, TOP); ctx.lineTo(x, y - 14); ctx.stroke(); ctx.setLineDash([]); }
  if (a.rail) { ctx.strokeStyle = alpha('#d8a860', .35); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.rail.x0, a.baseY); ctx.lineTo(a.rail.x1, a.baseY); ctx.stroke(); }
  const pulse = .7 + .3 * Math.sin(t * 3 + a.x), cool = state.cool ? .35 : 1;
  drawGlow(ctx, x, y, (46 + hot * 22) * (state.dim ? .7 : 1), col, .55 * pulse * cool);
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.moveTo(x - 9, y - 12); ctx.lineTo(x + 9, y - 12); ctx.lineTo(x + 11, y + 8); ctx.lineTo(x - 11, y + 8); ctx.closePath(); ctx.fill();
  gem(ctx, x, y - 2, [[x - 7, y - 9], [x + 7, y - 9], [x + 8, y + 5], [x - 8, y + 5]], col, { bright: .1 + hot * .2, lw: 2 });
  ctx.fillStyle = '#fffbe8'; ctx.beginPath(); ctx.ellipse(x, y - 2, 2.5, 4 + Math.sin(t * 9 + a.x) * .8, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = OUT; ctx.fillRect(x - 3, y - 17, 6, 5); ctx.fillRect(x - 12, y + 7, 24, 3);
  if (hot) { ctx.strokeStyle = alpha(col, .9); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 2, 22 + Math.sin(t * 8) * 2, 0, TAU); ctx.stroke(); }
  if (state.heal) { ctx.fillStyle = alpha('#9fffb0', .8); ctx.font = '700 11px Cinzel, serif'; ctx.textAlign = 'center'; ctx.fillText('✚', x, y - 22); }
}

// ------------------------------------------------------------ Player & rival
function drawHooded(ctx, p, t, look) {
  const face = p.face || 1, sq = p.squash || 0, sx = 1 + sq * .25, sy = 1 - sq * .25;
  ctx.save(); ctx.translate(p.x, p.y); if (p.tilt) ctx.rotate(p.tilt); ctx.scale(sx * face, sy);
  const r = p.r || 16, flap = Math.sin(t * 10) * (p.air ? 3 : 1);
  if (p.invuln > 0 && Math.floor(t * 20) % 2) ctx.globalAlpha = .45;
  // Cloak.
  gem(ctx, 0, 2, [[-2, -r * 1.25], [r * .9, -r * .2], [r * 1.0, r * 1.05], [r * .2, r * .9 + flap * .3], [-r * .45, r * 1.1 + flap], [-r * 1.05, r * .7 - flap * .4], [-r * .85, -r * .35]], look.cloak);
  ctx.fillStyle = look.trim; ctx.beginPath(); ctx.moveTo(-r * .45, r * 1.06 + flap); ctx.lineTo(r * 1.0, r * 1.02); ctx.lineTo(r * .98, r * .9); ctx.lineTo(-r * .5, r * .94 + flap); ctx.fill();
  // Hood opening.
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(r * .22, -r * .32, r * .5, r * .46, 0, 0, TAU); ctx.fill();
  const blink = (Math.sin(t * .7 + 1.3) > .985) ? .15 : 1;
  ctx.fillStyle = look.eye; ctx.beginPath(); ctx.ellipse(r * .1, -r * .34, 2.4, 2.6 * blink, 0, 0, TAU); ctx.ellipse(r * .42, -r * .34, 2.4, 2.6 * blink, 0, 0, TAU); ctx.fill();
  ctx.restore();
  drawGlow(ctx, p.x + face * r * .25, p.y - r * .35, 18, look.eye, .35);
  // Lantern on a short pole.
  const lx = p.x + face * (r * 1.05), ly = p.y + 2 + Math.sin(t * 4) * 1.5;
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(p.x + face * r * .4, p.y + r * .4); ctx.lineTo(lx, ly - 8); ctx.stroke();
  ctx.fillStyle = OUT; ctx.fillRect(lx - 5, ly - 8, 10, 12); ctx.fillStyle = look.lamp || '#ffe6a0'; ctx.fillRect(lx - 3, ly - 6, 6, 8);
  drawGlow(ctx, lx, ly - 2, 36, look.lamp || '#ffd88a', .75);
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ Enemies
const bodies = {
  crawler(ctx, e, t, base, o) { const r = e.r, legs = Math.sin(t * 14 + e.id) * 3, lunge = e.lunging ? 1 : 0;
    ctx.strokeStyle = OUT; ctx.lineWidth = 3; for (const s of [-1, 1]) for (const k of [.4, .85]) { ctx.beginPath(); ctx.moveTo(e.x + s * r * k * .6, e.y); ctx.lineTo(e.x + s * r * (k + .35), e.y + r * .3 + (s * legs * (k > .5 ? 1 : -1))); ctx.lineTo(e.x + s * r * (k + .45), e.y + r); ctx.stroke(); }
    gem(ctx, e.x, e.y + r * .1, [[e.x - r, e.y + r * .35], [e.x - r * .8, e.y - r * .45], [e.x - r * .2, e.y - r * .85 - lunge * 3], [e.x + r * .4, e.y - r * .8], [e.x + r, e.y - r * .2], [e.x + r * .95, e.y + r * .4]], base, o);
    eye(ctx, e.x + e.face * r * .35, e.y - r * .2, 3, e.def.eye); eye(ctx, e.x + e.face * r * .7, e.y - r * .05, 2.2, e.def.eye); },
  orb(ctx, e, t, base, o) { const r = e.r; gem(ctx, e.x, e.y, ngon(e.x, e.y, r, 8, t * .6), base, o); ctx.fillStyle = alpha('#fff2c0', .6); ctx.beginPath(); ctx.ellipse(e.x, e.y + 2, r * .35, r * .5 + Math.sin(t * 12) * 2, 0, 0, TAU); ctx.fill(); eye(ctx, e.x, e.y - r * .1, 3.4, e.def.eye); },
  hooded(ctx, e, t, base, o) { const r = e.r; gem(ctx, e.x, e.y, [[e.x, e.y - r * 1.3], [e.x + r * .8, e.y - r * .2], [e.x + r, e.y + r], [e.x - r, e.y + r], [e.x - r * .8, e.y - r * .2]], base, o); ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(e.x, e.y - r * .45, r * .42, r * .38, 0, 0, TAU); ctx.fill(); eye(ctx, e.x - r * .15, e.y - r * .45, 2.2, e.def.eye); eye(ctx, e.x + r * .15, e.y - r * .45, 2.2, e.def.eye);
    if (e.kind === 'archer') { const a = e.aim ?? 0; ctx.strokeStyle = shade(base, .6); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x + Math.cos(a) * r * .5, e.y + Math.sin(a) * r * .5, r * .9, a - 1.1, a + 1.1); ctx.stroke(); } },
  skull(ctx, e, t, base, o) { const r = e.r, jaw = e.tele > 0 ? e.tele * 4 : Math.max(0, Math.sin(t * 6 + e.id)) * 2;
    gem(ctx, e.x, e.y + r * .5 + jaw, [[e.x - r * .6, e.y + r * .3 + jaw], [e.x + r * .6, e.y + r * .3 + jaw], [e.x + r * .5, e.y + r * .85 + jaw], [e.x - r * .5, e.y + r * .85 + jaw]], shade(base, .9), o);
    gem(ctx, e.x, e.y, [[e.x - r, e.y], [e.x - r * .8, e.y - r * .75], [e.x, e.y - r], [e.x + r * .8, e.y - r * .75], [e.x + r, e.y], [e.x + r * .65, e.y + r * .45], [e.x - r * .65, e.y + r * .45]], base, o);
    eye(ctx, e.x - r * .38, e.y - r * .05, r * .2, e.def.eye); eye(ctx, e.x + r * .38, e.y - r * .05, r * .2, e.def.eye); },
  bell(ctx, e, t, base, o) { const r = e.r, sw = Math.sin(t * 2 + e.id) * .15 + (e.tele ? Math.sin(t * 40) * .1 * e.tele : 0);
    ctx.save(); ctx.translate(e.x, e.y); ctx.rotate(sw); ctx.translate(-e.x, -e.y);
    gem(ctx, e.x, e.y, [[e.x - r * .35, e.y - r], [e.x + r * .35, e.y - r], [e.x + r * .7, e.y - r * .1], [e.x + r * 1.1, e.y + r * .8], [e.x - r * 1.1, e.y + r * .8], [e.x - r * .7, e.y - r * .1]], base, o);
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(e.x, e.y + r * .95, r * .25, 0, TAU); ctx.fill(); ctx.fillStyle = base; ctx.fillRect(e.x - 3, e.y - r - 8, 6, 8); ctx.restore(); eye(ctx, e.x, e.y + r * .2, 3, e.def.eye); },
  eel(ctx, e, t, base, o) { const r = e.r, seg = 4, dir = e.face || 1;
    for (let i = seg; i >= 1; i--) { const sx = e.x - dir * i * r * .75, sy = e.y + Math.sin(t * 6 - i * .9 + e.id) * r * .5, sr = r * (1 - i * .15); gem(ctx, sx, sy, ngon(sx, sy, sr, 6, t), shade(base, .9 - i * .05), { ...o, lw: 2 }); }
    gem(ctx, e.x, e.y, [[e.x + dir * r * 1.3, e.y], [e.x + dir * r * .2, e.y - r * .8], [e.x - dir * r * .6, e.y - r * .5], [e.x - dir * r * .6, e.y + r * .5], [e.x + dir * r * .2, e.y + r * .8]], base, o); eye(ctx, e.x + dir * r * .35, e.y - r * .2, 2.8, e.def.eye); },
  turret(ctx, e, t, base, o) { const r = e.r, a = e.aim ?? Math.atan2(e.ty - e.y, e.tx - e.x);
    gem(ctx, e.x, e.y + r * .4, [[e.x - r, e.y + r], [e.x - r * .7, e.y - r * .1], [e.x + r * .7, e.y - r * .1], [e.x + r, e.y + r]], shade(base, .8), o);
    gem(ctx, e.x, e.y - r * .2, ngon(e.x, e.y - r * .2, r * .7, 6, a), base, o);
    ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(e.x, e.y - r * .2); ctx.lineTo(e.x + Math.cos(a) * r * 1.2, e.y - r * .2 + Math.sin(a) * r * 1.2); ctx.stroke();
    ctx.strokeStyle = shade(base, 1.1); ctx.lineWidth = 3; ctx.stroke(); eye(ctx, e.x, e.y - r * .2, 3.4, e.def.eye); },
  knight(ctx, e, t, base, o) { const r = e.r, f = e.face || 1, open = e.exposed > 0;
    gem(ctx, e.x, e.y, [[e.x - r * .7, e.y + r], [e.x - r * .8, e.y - r * .3], [e.x - r * .3, e.y - r * 1.05], [e.x + r * .3, e.y - r * 1.05], [e.x + r * .8, e.y - r * .3], [e.x + r * .7, e.y + r]], base, o);
    ctx.fillStyle = OUT; ctx.fillRect(e.x - r * .35, e.y - r * .6, r * .7, 4); eye(ctx, e.x + f * r * .1, e.y - r * .45, 2.4, e.def.eye);
    const sx = e.x + f * r * (open ? .4 : .95), sy = e.y + (open ? r * .5 : 0);
    gem(ctx, sx, sy, [[sx, sy - r * .95], [sx + f * r * .35, sy - r * .55], [sx + f * r * .35, sy + r * .45], [sx, sy + r * .9], [sx - f * r * .2, sy + r * .45], [sx - f * r * .2, sy - r * .55]], open ? shade(base, .6) : '#d8d8e8', { ...o, lw: 3 });
    if (open) drawGlow(ctx, e.x, e.y, r * 2.2, '#ff6a4a', .4); },
  drone(ctx, e, t, base, o) { const r = e.r; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, r * 1.15, 0, TAU); ctx.stroke();
    for (let i = 0; i < 8; i++) { const a = t * 3 + i / 8 * TAU; ctx.fillStyle = shade(base, .8); ctx.fillRect(e.x + Math.cos(a) * r * 1.15 - 3, e.y + Math.sin(a) * r * 1.15 - 3, 6, 6); }
    gem(ctx, e.x, e.y, ngon(e.x, e.y, r * .85, 4, Math.PI / 4), base, o); eye(ctx, e.x, e.y, 3.6, e.def.eye); },
  mushroom(ctx, e, t, base, o) { const r = e.r, bob = Math.sin(t * 3 + e.id) * 1.5;
    gem(ctx, e.x, e.y + r * .3, [[e.x - r * .35, e.y + r], [e.x - r * .3, e.y - r * .1], [e.x + r * .3, e.y - r * .1], [e.x + r * .35, e.y + r]], '#e8dcc8', o);
    gem(ctx, e.x, e.y - r * .3 + bob, [[e.x - r * 1.1, e.y - r * .05 + bob], [e.x - r * .9, e.y - r * .7 + bob], [e.x - r * .3, e.y - r * 1.05 + bob], [e.x + r * .3, e.y - r * 1.05 + bob], [e.x + r * .9, e.y - r * .7 + bob], [e.x + r * 1.1, e.y - r * .05 + bob]], base, o);
    ctx.fillStyle = alpha('#fff6d0', .75); for (const [dx, dy] of [[-.5, -.5], [.2, -.75], [.6, -.35]]) { ctx.beginPath(); ctx.arc(e.x + dx * r, e.y + dy * r + bob, r * .13, 0, TAU); ctx.fill(); }
    eye(ctx, e.x - r * .14, e.y + r * .3, 2, e.def.eye); eye(ctx, e.x + r * .14, e.y + r * .3, 2, e.def.eye); drawGlow(ctx, e.x, e.y - r * .4, r * 2.5, base, .3); },
  moth(ctx, e, t, base, o) { const r = e.r, flap = Math.abs(Math.sin(t * 16 + e.id));
    for (const s of [-1, 1]) { gem(ctx, e.x + s * r * .8, e.y - r * .2, [[e.x, e.y - r * .3], [e.x + s * r * 1.6, e.y - r * (1.2 * flap + .2)], [e.x + s * r * 1.3, e.y + r * .3]], shade(base, 1.1), { ...o, lw: 2 }); gem(ctx, e.x + s * r * .6, e.y + r * .4, [[e.x, e.y], [e.x + s * r * 1.1, e.y + r * (.6 + .4 * flap)], [e.x + s * r * .4, e.y + r * .9]], shade(base, .85), { ...o, lw: 2 }); }
    gem(ctx, e.x, e.y, [[e.x, e.y - r * .8], [e.x + r * .3, e.y], [e.x, e.y + r * .9], [e.x - r * .3, e.y]], shade(base, .7), o); eye(ctx, e.x, e.y - r * .35, 2.6, e.def.eye); },
  imp(ctx, e, t, base, o) { const r = e.r, flap = Math.sin(t * 20 + e.id) * r * .4;
    for (const s of [-1, 1]) gem(ctx, e.x + s * r, e.y - r * .3, [[e.x + s * r * .3, e.y - r * .2], [e.x + s * r * 1.5, e.y - r * .8 - flap], [e.x + s * r * 1.2, e.y + r * .2]], shade(base, .7), { ...o, lw: 2 });
    gem(ctx, e.x, e.y, [[e.x, e.y - r], [e.x + r * .7, e.y - r * .1], [e.x + r * .3, e.y + r * .9], [e.x - r * .3, e.y + r * .9], [e.x - r * .7, e.y - r * .1]], base, o);
    ctx.fillStyle = OUT; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(e.x + s * r * .3, e.y - r * .7); ctx.lineTo(e.x + s * r * .65, e.y - r * 1.35); ctx.lineTo(e.x + s * r * .55, e.y - r * .55); ctx.fill(); }
    eye(ctx, e.x - r * .2, e.y - r * .2, 2.2, e.def.eye); eye(ctx, e.x + r * .2, e.y - r * .2, 2.2, e.def.eye); drawGlow(ctx, e.x, e.y, r * 2.4, '#ff7a3a', .35); },
  golem(ctx, e, t, base, o) { const r = e.r, slam = e.tele > 0 ? e.tele : 0;
    for (const s of [-1, 1]) gem(ctx, e.x + s * r * 1.05, e.y - slam * r * .6, [[e.x + s * r * .7, e.y - r * .5 - slam * r * .6], [e.x + s * r * 1.35, e.y - r * .2 - slam * r * .6], [e.x + s * r * 1.3, e.y + r * .6 - slam * r * .6], [e.x + s * r * .8, e.y + r * .5 - slam * r * .6]], shade(base, .9), o);
    gem(ctx, e.x, e.y, ngon(e.x, e.y, r, 6, Math.PI / 6, 1, .95), base, o);
    ctx.strokeStyle = '#ffb030'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(e.x - r * .5, e.y + r * .2); ctx.lineTo(e.x - r * .1, e.y + r * .4); ctx.lineTo(e.x + r * .3, e.y + r * .1); ctx.lineTo(e.x + r * .6, e.y + r * .5); ctx.stroke(); drawGlow(ctx, e.x, e.y + r * .3, r * 1.8, '#ff8a2a', .35);
    eye(ctx, e.x - r * .3, e.y - r * .35, 3.4, e.def.eye); eye(ctx, e.x + r * .3, e.y - r * .35, 3.4, e.def.eye); }
};
function drawEnemy(ctx, e, t) {
  const def = e.def, base = e.frozen ? '#bfe8ff' : def.pal[0], o = { flash: e.flash, outline: e.elite ? '#ffcf5a' : OUT, lw: e.elite ? 3.5 : 3, bright: e.tele * .25 };
  if (e.spawn > 0) { ctx.globalAlpha = 1 - e.spawn / .6; drawGlow(ctx, e.x, e.y, e.r * 3 * (e.spawn / .6 + .5), def.pal[0], .6); }
  if (e.elite) drawGlow(ctx, e.x, e.y, e.r * 3, '#ffcf5a', .3 + .1 * Math.sin(t * 4));
  if (e.tele > 0) { ctx.strokeStyle = alpha('#ff4a5a', .35 + e.tele * .55); ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 6 + (1 - e.tele) * 26, 0, TAU); ctx.stroke(); drawGlow(ctx, e.x, e.y, e.r * (2 + e.tele * 1.5), '#ff5a6a', e.tele * .5); }
  (bodies[def.body] || bodies.orb)(ctx, e, t, base, o);
  if (e.elite) { const cx = e.x, cy = e.y - e.r * 1.45; ctx.fillStyle = '#ffcf5a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 9, cy + 5); ctx.lineTo(cx - 9, cy - 3); ctx.lineTo(cx - 4, cy + 1); ctx.lineTo(cx, cy - 6); ctx.lineTo(cx + 4, cy + 1); ctx.lineTo(cx + 9, cy - 3); ctx.lineTo(cx + 9, cy + 5); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  if (e.burn > 0) for (let i = 0; i < 3; i++) { const fx = e.x + Math.sin(t * 7 + i * 2) * e.r * .6, fy = e.y - e.r * .4 - ((t * 40 + i * 13) % 18); drawGlow(ctx, fx, fy, 9, '#ff8a3a', .8); }
  if (e.poison > 0) { ctx.fillStyle = alpha('#a8e070', .8); for (let i = 0; i < 2; i++) { ctx.beginPath(); ctx.arc(e.x + Math.sin(t * 3 + i * 3) * e.r * .7, e.y - e.r - ((t * 25 + i * 9) % 14), 2.4, 0, TAU); ctx.fill(); } }
  if (e.slow > 0) { ctx.strokeStyle = alpha('#bfefff', .7); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 4, 0, TAU); ctx.stroke(); }
  if (e.shieldHp > 0) { ctx.strokeStyle = alpha('#ffe08a', .8); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 9, 0, TAU); ctx.stroke(); }
  if (e.hp < e.max && e.hp > 0) { const w = Math.max(26, e.r * 2), x = e.x - w / 2, y = e.y - e.r - (e.elite ? 26 : 14); ctx.fillStyle = OUT; ctx.fillRect(x - 1, y - 1, w + 2, 5); ctx.fillStyle = e.elite ? '#ffcf5a' : '#ff5a5a'; ctx.fillRect(x, y, w * Math.max(0, e.hp / e.max), 3); }
  ctx.globalAlpha = 1;
}

// ------------------------------------------------------------ Bosses
function drawBoss(ctx, b, t) {
  const o = { flash: b.flash, lw: 4, bright: (b.tele || 0) * .2 }, x = b.x, y = b.y, r = b.r;
  if (b.bossId === 'choir') {
    for (let i = 0; i < 6; i++) { const a = t * .7 + i / 6 * TAU, sx = x + Math.cos(a) * r * 1.6, sy = y + Math.sin(a) * r * .7; skullAt(ctx, sx, sy, 9, '#e8dcc0'); drawGlow(ctx, sx, sy, 20, '#ff6a3a', .25); }
    const jaw = (b.jaw || 0) * 18;
    gem(ctx, x, y + r * .6 + jaw, [[x - r * .7, y + r * .35 + jaw], [x + r * .7, y + r * .35 + jaw], [x + r * .55, y + r * 1.05 + jaw], [x - r * .55, y + r * 1.05 + jaw]], '#cfc0a0', o);
    ctx.fillStyle = OUT; for (let k = -3; k <= 3; k++) ctx.fillRect(x + k * r * .16 - 3, y + r * .32 + jaw, 6, 10);
    gem(ctx, x, y, [[x - r, y + r * .1], [x - r * .95, y - r * .6], [x - r * .45, y - r * 1.05], [x + r * .45, y - r * 1.05], [x + r * .95, y - r * .6], [x + r, y + r * .1], [x + r * .7, y + r * .45], [x - r * .7, y + r * .45]], '#ece0c4', o);
    for (let i = -2; i <= 2; i++) { const cx = x + i * r * .3, cy = y - r * 1.05 - (2 - Math.abs(i)) * 6; ctx.fillStyle = '#e8d8b0'; ctx.fillRect(cx - 4, cy - 14, 8, 16); ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.strokeRect(cx - 4, cy - 14, 8, 16); drawGlow(ctx, cx, cy - 20, 16, '#ffb050', .8); ctx.fillStyle = '#fff2c0'; ctx.beginPath(); ctx.ellipse(cx, cy - 19, 2.5, 5 + Math.sin(t * 9 + i) * 1.5, 0, 0, TAU); ctx.fill(); }
    eye(ctx, x - r * .38, y - r * .1, r * .17, '#ff4a2a'); eye(ctx, x + r * .38, y - r * .1, r * .17, '#ff4a2a');
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.moveTo(x, y + r * .05); ctx.lineTo(x - 7, y + r * .28); ctx.lineTo(x + 7, y + r * .28); ctx.fill();
  } else if (b.bossId === 'bishop') {
    const sway = Math.sin(t * 1.4) * 4;
    ctx.strokeStyle = '#2a7a7a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; for (let i = -3; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x + i * 10, y + r * .4); ctx.quadraticCurveTo(x + i * 14 + Math.sin(t * 3 + i) * 12, y + r * 1.1, x + i * 12 + Math.sin(t * 2 + i) * 18, y + r * 1.7); ctx.stroke(); } ctx.lineCap = 'butt';
    gem(ctx, x, y + r * .4, [[x - r * .9, y + r * 1.6], [x - r * .8, y], [x + r * .8, y], [x + r * .9, y + r * 1.6]], '#3f8a9a', o);
    gem(ctx, x + sway * .3, y - r * .2, [[x - r * .7, y + r * .3], [x - r * .75, y - r * .3], [x, y - r * .65], [x + r * .75, y - r * .3], [x + r * .7, y + r * .3]], '#7fd0c8', o);
    gem(ctx, x + sway, y - r * 1.1, [[x - r * .55 + sway, y - r * .55], [x - r * .4 + sway, y - r * 1.4], [x + sway, y - r * 1.95], [x + r * .4 + sway, y - r * 1.4], [x + r * .55 + sway, y - r * .55]], '#e8e0c8', o);
    ctx.fillStyle = '#d0a040'; ctx.fillRect(x - 3 + sway, y - r * 1.75, 6, r * 1.1); ctx.fillRect(x - r * .25 + sway, y - r * 1.25, r * .5, 6);
    eye(ctx, x - r * .25, y - r * .12, 5, '#bff8ff'); eye(ctx, x + r * .25, y - r * .12, 5, '#bff8ff');
  } else if (b.bossId === 'astrolabe') {
    const rings = [[r * 1.9, t * .4, '#d8a860'], [r * 1.45, -t * .7, '#b07a3a'], [r * 1.05, t * 1.1, '#f0c060']];
    for (const [rr, rot, col] of rings) { ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.beginPath(); ctx.ellipse(x, y, rr, rr * .9, 0, 0, TAU); ctx.stroke(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke(); for (let i = 0; i < 12; i++) { const a = rot + i / 12 * TAU; ctx.fillStyle = i % 3 ? col : '#fff0c0'; ctx.fillRect(x + Math.cos(a) * rr - 3, y + Math.sin(a) * rr * .9 - 3, 6, 6); } }
    gem(ctx, x, y, ngon(x, y, r * .7, 8, t * .3), '#e0b060', o); gem(ctx, x, y, ngon(x, y, r * .38, 6, -t), '#9fd8ff', { ...o, lw: 3 });
    eye(ctx, x, y, 7, '#ff5a3a');
  } else if (b.bossId === 'bloom') {
    ctx.strokeStyle = '#2f7a4a'; ctx.lineWidth = 16; ctx.beginPath(); ctx.moveTo(x, y); ctx.quadraticCurveTo(x + Math.sin(t) * 30, (y + FLOOR) / 2, x, FLOOR); ctx.stroke(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
    const petals = b.petals ?? 8;
    for (let i = 0; i < 8; i++) { if (i >= petals) continue; const a = i / 8 * TAU + t * .2 + Math.sin(t * 2 + i) * .06, px = x + Math.cos(a) * r * 1.05, py = y + Math.sin(a) * r * 1.05; gem(ctx, px, py, [[x + Math.cos(a - .32) * r * .45, y + Math.sin(a - .32) * r * .45], [x + Math.cos(a - .25) * r * 1.4, y + Math.sin(a - .25) * r * 1.4], [x + Math.cos(a) * r * 1.75, y + Math.sin(a) * r * 1.75], [x + Math.cos(a + .25) * r * 1.4, y + Math.sin(a + .25) * r * 1.4], [x + Math.cos(a + .32) * r * .45, y + Math.sin(a + .32) * r * .45]], i % 2 ? '#c27fe8' : '#9a52d0', o); }
    gem(ctx, x, y, ngon(x, y, r * .6, 10, t * .5), '#f0d070', o); eye(ctx, x, y, 9, '#ff4a8a'); drawGlow(ctx, x, y, r * 2.2, '#d090ff', .4);
  } else if (b.bossId === 'saint') {
    const halo = r * 1.9; for (let i = 0; i < 18; i++) { const a = i / 18 * TAU + t * .5, l = halo + Math.sin(t * 8 + i * 1.7) * 8; ctx.fillStyle = i % 2 ? '#ffb347' : '#ff5d2e'; ctx.beginPath(); ctx.moveTo(x + Math.cos(a - .1) * halo * .82, y - r * .3 + Math.sin(a - .1) * halo * .82); ctx.lineTo(x + Math.cos(a) * l, y - r * .3 + Math.sin(a) * l); ctx.lineTo(x + Math.cos(a + .1) * halo * .82, y - r * .3 + Math.sin(a + .1) * halo * .82); ctx.fill(); }
    drawGlow(ctx, x, y - r * .3, halo * 1.6, '#ff7a3a', .55);
    gem(ctx, x, y + r * .4, [[x, y - r * .8], [x + r * .9, y + r * .2], [x + r * 1.2, y + r * 1.6], [x - r * 1.2, y + r * 1.6], [x - r * .9, y + r * .2]], '#c3203b', o);
    for (const s of [-1, 1]) gem(ctx, x + s * r * 1.2, y + r * .1, [[x + s * r * .6, y - r * .1], [x + s * r * 1.9, y - r * .6 + Math.sin(t * 3) * 6], [x + s * r * 1.7, y - r * .3 + Math.sin(t * 3) * 6], [x + s * r * .7, y + r * .4]], '#8a1830', o);
    gem(ctx, x, y - r * .55, ngon(x, y - r * .55, r * .55, 7, -Math.PI / 2), '#ffe08a', o);
    ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(x, y - r * .45, r * .32, r * .26, 0, 0, TAU); ctx.fill(); eye(ctx, x - 7, y - r * .48, 3, '#ffffff'); eye(ctx, x + 7, y - r * .48, 3, '#ffffff');
  } else if (b.bossId === 'digger') drawDigger(ctx, b, t, o);
  else if (b.bossId === 'siren') { if (b.mirror) { ctx.save(); ctx.globalAlpha *= .35; drawSiren(ctx, { ...b, x: 1280 - b.x }, t, o); ctx.restore(); } drawSiren(ctx, b, t, o); }
  else if (b.bossId === 'carillon') drawCarillon(ctx, b, t, o);
  else if (b.bossId === 'mothqueen') { if (b.blink) { ctx.save(); ctx.strokeStyle = alpha('#e6c0ff', .5 + .4 * Math.sin(t * 16)); ctx.lineWidth = 2.5; ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.arc(b.blink.x, b.blink.y, r * 1.3, 0, TAU); ctx.stroke(); ctx.setLineDash([]); ctx.globalAlpha *= .3; drawMoth(ctx, { ...b, x: b.blink.x, y: b.blink.y }, t, o); ctx.restore(); } drawMoth(ctx, b, t, o); }
  else if (b.bossId === 'abbot') drawAbbot(ctx, b, t, o);
}
function drawDigger(ctx, b, t, o) {
  const x = b.x, y = b.y, r = b.r, f = b.face || -1, raise = b.raise || 0;
  // Shovel behind the body when resting, swung overhead when it slams.
  const a0 = 1.22 + (-2.07 - 1.22) * raise, ang = f > 0 ? a0 : Math.PI - a0, hx = x + f * r * .72, hy = y + r * .02, ca = Math.cos(ang), sa = Math.sin(ang), ex = hx + ca * r * 1.5, ey = hy + sa * r * 1.5, px = -sa, py = ca;
  ctx.lineCap = 'round'; ctx.strokeStyle = OUT; ctx.lineWidth = 10; ctx.beginPath(); ctx.moveTo(hx - ca * r * .35, hy - sa * r * .35); ctx.lineTo(ex, ey); ctx.stroke(); ctx.strokeStyle = '#8a5a30'; ctx.lineWidth = 5; ctx.stroke(); ctx.lineCap = 'butt';
  gem(ctx, ex + ca * 20, ey + sa * 20, [[ex + px * 15, ey + py * 15], [ex + ca * 34 + px * 13, ey + sa * 34 + py * 13], [ex + ca * 44, ey + sa * 44], [ex + ca * 34 - px * 13, ey + sa * 34 - py * 13], [ex - px * 15, ey - py * 15]], '#a8b0b0', o);
  // Robe, apron and hood.
  gem(ctx, x, y + r * .55, [[x - r * .9, y + r * 1.25], [x - r * .72, y - r * .2], [x + r * .72, y - r * .2], [x + r * .9, y + r * 1.25]], '#4a4038', o);
  gem(ctx, x, y + r * .55, [[x - r * .42, y + r * 1.15], [x - r * .36, y], [x + r * .36, y], [x + r * .42, y + r * 1.15]], '#7a5a3a', { ...o, lw: 3 });
  ctx.strokeStyle = OUT; ctx.lineWidth = 2; for (const k of [.35, .7]) { ctx.beginPath(); ctx.moveTo(x - r * .38, y + r * k); ctx.lineTo(x + r * .38, y + r * k); ctx.stroke(); }
  gem(ctx, x, y - r * .45, [[x - r * 1.02, y - r * .02], [x - r * .78, y - r * .72], [x, y - r * 1.38], [x + r * .78, y - r * .72], [x + r * 1.02, y - r * .02]], '#3a322c', o);
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(x + f * r * .08, y - r * .62, r * .38, r * .42, 0, 0, TAU); ctx.fill();
  const sx = x + f * r * .1, sy = y - r * .74, s = r * .26; skullAt(ctx, sx, sy, s, '#e8dcc0'); eye(ctx, sx - s * .38, sy + s * .1, 3, '#ff8a3a'); eye(ctx, sx + s * .38, sy + s * .1, 3, '#ff8a3a');
  // Belt lantern and the hand on the shovel.
  const lx = x - f * r * .55, ly = y + r * .32; drawGlow(ctx, lx, ly, 44, '#ffb050', .7); gem(ctx, lx, ly, ngon(lx, ly, 9, 6, Math.PI / 6), '#ffd27a', { lw: 2 });
  ctx.fillStyle = '#d8ccb0'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hx, hy, 8, 0, TAU); ctx.fill(); ctx.stroke();
}
function drawSiren(ctx, b, t, o) {
  const x = b.x, y = b.y, r = b.r, sw = Math.sin(t * 1.6);
  // Tail and fins.
  let tx = x, ty = y + r * .7; const segs = 4;
  for (let i = 0; i < segs; i++) { const w = r * (.55 - i * .1), nx = x + Math.sin(t * 1.6 + i * .7) * (8 + i * 7), ny = ty + r * .42; gem(ctx, (tx + nx) / 2, (ty + ny) / 2, [[tx - w, ty], [tx + w, ty], [nx + w * .8, ny], [nx - w * .8, ny]], i % 2 ? '#2a7a80' : '#3f9a9a', { ...o, lw: 3 }); tx = nx; ty = ny; }
  for (const s of [-1, 1]) gem(ctx, tx + s * 14, ty + 10, [[tx, ty - 4], [tx + s * r * .7, ty + r * .2 + sw * 4], [tx + s * r * .45, ty + r * .55], [tx, ty + 8]], '#86e3d4', { ...o, lw: 2.5 });
  // Robe and veil.
  gem(ctx, x, y + r * .25, [[x - r * .75, y + r * .85], [x - r * .5, y - r * .25], [x + r * .5, y - r * .25], [x + r * .75, y + r * .85]], '#1d6f7a', o);
  gem(ctx, x, y - r * .5, [[x - r * .78, y + r * .3], [x - r * .62, y - r * .7], [x, y - r * 1.2], [x + r * .62, y - r * .7], [x + r * .78, y + r * .3], [x + r * .4, y - r * .1], [x - r * .4, y - r * .1]], '#e8f0e8', o);
  ctx.strokeStyle = '#9ccfc0'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - r * .48, r * .48, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#cfe8e0'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.ellipse(x, y - r * .45, r * .32, r * .38, 0, 0, TAU); ctx.fill(); ctx.stroke();
  eye(ctx, x - r * .13, y - r * .52, 3.2, '#bff8ff'); eye(ctx, x + r * .13, y - r * .52, 3.2, '#bff8ff');
  const m = .25 + (b.jaw || 0) * .75 + (b.tele || 0) * .5 * (.6 + .4 * Math.sin(t * 14)); ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(x, y - r * .27, r * .08, r * .1 * m, 0, 0, TAU); ctx.fill();
  // Hands holding a glowing shell.
  for (const s of [-1, 1]) { ctx.fillStyle = '#cfe8e0'; ctx.beginPath(); ctx.arc(x + s * r * .2, y + r * .2, 6, 0, TAU); ctx.fill(); ctx.stroke(); }
  drawGlow(ctx, x, y + r * .12, 40, '#8ff0e0', .8); gem(ctx, x, y + r * .12, ngon(x, y + r * .12, 9, 5, -Math.PI / 2), '#f4fff8', { lw: 2 });
  // Circling bubbles, and song rings while she sings.
  for (let i = 0; i < 5; i++) { const a = t * .9 + i / 5 * TAU, bx = x + Math.cos(a) * r * 1.35, by = y + Math.sin(a) * r * .6; ctx.strokeStyle = alpha('#bff8ec', .8); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(bx, by, 5 + (i % 2) * 2, 0, TAU); ctx.stroke(); }
  if (b.tele) for (let i = 0; i < 3; i++) { const k = (t * 1.4 + i / 3) % 1; ctx.strokeStyle = alpha('#9ff0e0', .55 * (1 - k)); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y - r * .3, r * (.8 + k * 2.4), 0, TAU); ctx.stroke(); }
}
function drawCarillon(ctx, b, t, o) {
  const x = b.x, y = b.y, r = b.r, TOPY = 58;
  // Chains to the vault.
  for (const s of [-1, 1]) { ctx.strokeStyle = OUT; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + s * r * .35, TOPY); ctx.lineTo(x + s * r * .25, y - r * 1.05); ctx.stroke(); ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 3; ctx.setLineDash([7, 4]); ctx.stroke(); ctx.setLineDash([]); }
  // Pendulum rods and bobs.
  for (const pa of b.pends || []) { const ex = x + Math.cos(pa) * 480, ey = y + Math.sin(pa) * 480; ctx.strokeStyle = OUT; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(ex, ey); ctx.stroke(); ctx.strokeStyle = '#b08040'; ctx.lineWidth = 3; ctx.stroke(); drawGlow(ctx, ex, ey, 60, '#ffcf5a', .6); gem(ctx, ex, ey, ngon(ex, ey, 24, 8, t * 2), '#e0b052', o); eye(ctx, ex, ey, 5, '#ff6a3a'); }
  ctx.save(); ctx.translate(x, y); ctx.rotate((b.ring || 0) * Math.sin(t * 14) * .14);
  // The bell.
  gem(ctx, 0, 0, [[-r * .35, -r * 1.05], [r * .35, -r * 1.05], [r * .6, -r * .55], [r * .72, r * .2], [r * 1.05, r * .75], [-r * 1.05, r * .75], [-r * .72, r * .2], [-r * .6, -r * .55]], '#d8a040', o);
  ctx.strokeStyle = '#ffe08a'; ctx.lineWidth = 4; for (const k of [-.55, .35]) { ctx.beginPath(); ctx.moveTo(-r * (k < 0 ? .62 : .78), r * k); ctx.lineTo(r * (k < 0 ? .62 : .78), r * k); ctx.stroke(); }
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(0, r * .75, r * 1.0, r * .18, 0, 0, TAU); ctx.fill();
  const cl = (b.ring || 0) * Math.sin(t * 14) * r * .4; ctx.strokeStyle = '#8a6a3a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, r * .2); ctx.lineTo(cl, r * .78); ctx.stroke(); gem(ctx, cl, r * .85, ngon(cl, r * .85, 10, 6), '#a07a34', { lw: 2.5 });
  // Clock face with a single eye.
  ctx.fillStyle = '#f4e2b0'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, -r * .15, r * .34, 0, TAU); ctx.fill(); ctx.stroke();
  ctx.fillStyle = OUT; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; ctx.fillRect(Math.cos(a) * r * .27 - 1.5, -r * .15 + Math.sin(a) * r * .27 - 1.5, 3, 3); }
  ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(0, -r * .15); ctx.lineTo(Math.cos(t * .8) * r * .2, -r * .15 + Math.sin(t * .8) * r * .2); ctx.stroke();
  ctx.restore();
  eye(ctx, x, y - r * .15, 6, (b.tele || 0) > .1 || b.ring > .3 ? '#ff4a3a' : '#ffb04a');
}
function drawMoth(ctx, b, t, o) {
  const x = b.x, y = b.y, r = b.r, flap = b.wings ? 1 : .72 + .28 * Math.sin(t * 7);
  for (const s of [-1, 1]) {
    gem(ctx, x + s * r * .9, y - r * .5, [[x + s * 4, y - 6], [x + s * r * 1.9, y - r * 1.35 * flap], [x + s * r * 2.15, y - r * .25], [x + s * r * .6, y + r * .1]], '#b07ae0', o);
    gem(ctx, x + s * r * .7, y + r * .45, [[x + s * 4, y + 6], [x + s * r * 1.45, y + r * .45], [x + s * r * 1.05, y + r * 1.3 * flap], [x + s * r * .25, y + r * .65]], '#7a4ab0', o);
    const ex = x + s * r * 1.35, ey = y - r * .55 * flap; ctx.fillStyle = '#ffe08a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(ex, ey, r * .2, 0, TAU); ctx.fill(); ctx.stroke(); ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(ex, ey, r * .08, 0, TAU); ctx.fill();
  }
  if (b.wings) drawGlow(ctx, x, y, r * 3, '#d8a0ff', .35);
  gem(ctx, x, y + r * .35, ngon(x, y + r * .35, r * .32, 7, Math.PI / 2, .8, 1.5), '#e8d8f0', o);
  gem(ctx, x, y - r * .25, ngon(x, y - r * .25, r * .36, 8, 0), '#f4ecff', o);
  for (const s of [-1, 1]) { ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x + s * 5, y - r * .55); ctx.quadraticCurveTo(x + s * r * .4, y - r * 1.4, x + s * r * .8, y - r * 1.25); ctx.stroke(); for (let k = 1; k < 5; k++) { const qx = x + s * (5 + k * r * .16), qy = y - r * (.6 + k * .16); ctx.beginPath(); ctx.moveTo(qx, qy); ctx.lineTo(qx + s * 6, qy - 7); ctx.stroke(); } }
  for (let i = -1; i <= 1; i++) { ctx.fillStyle = '#ffd27a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + i * 9 - 4, y - r * .55); ctx.lineTo(x + i * 9, y - r * .8 - (i ? 0 : 6)); ctx.lineTo(x + i * 9 + 4, y - r * .55); ctx.fill(); ctx.stroke(); }
  eye(ctx, x - r * .15, y - r * .25, 4.5, '#ffffff'); eye(ctx, x + r * .15, y - r * .25, 4.5, '#ffffff');
}
function drawAbbot(ctx, b, t, o) {
  const x = b.x, y = b.y, r = b.r, f = b.face || -1, raise = b.raise || 0;
  for (let i = 0; i < 6; i++) { const k = (t * .6 + i / 6) % 1, ex = x + Math.sin(i * 2.3 + t) * r * .8, ey = y + r * 1.4 - k * r * 2.6; drawGlow(ctx, ex, ey, 10, '#ffb040', .8 * (1 - k)); }
  drawGlow(ctx, x, y, r * 3, '#ff6a2a', .35);
  // Robe trailing into embers.
  gem(ctx, x, y + r * .4, [[x - r * .55, y - r * .2], [x + r * .55, y - r * .2], [x + r * .9, y + r * 1.1], [x + r * .3, y + r * 1.45], [x, y + r * 1.2], [x - r * .3, y + r * 1.45], [x - r * .9, y + r * 1.1]], '#5a1a14', o);
  gem(ctx, x, y + r * .4, [[x - r * .22, y - r * .1], [x + r * .22, y - r * .1], [x + r * .25, y + r * 1.1], [x - r * .25, y + r * 1.1]], '#2a1a18', { ...o, lw: 2.5 });
  drawGlow(ctx, x, y + r * .25, 30, '#ffb040', .9); gem(ctx, x, y + r * .25, ngon(x, y + r * .25, 8, 4, 0), '#ffe08a', { lw: 2 });
  // Hammer, lifted to drop the anvils.
  const hx = x + f * r * .7, hy = y + r * .1 - raise * r * .9, hy2 = hy - r * 1.1, hd = f * r * .1;
  ctx.strokeStyle = OUT; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(hx, hy + r * .2); ctx.lineTo(hx + hd, hy2); ctx.stroke(); ctx.strokeStyle = '#6a4a30'; ctx.lineWidth = 5; ctx.stroke(); ctx.lineCap = 'butt';
  gem(ctx, hx + hd, hy2, [[hx + hd - r * .38, hy2 - r * .2], [hx + hd + r * .38, hy2 - r * .2], [hx + hd + r * .42, hy2 + r * .18], [hx + hd - r * .42, hy2 + r * .18]], '#5a5a64', o);
  ctx.fillStyle = '#3a2a24'; ctx.strokeStyle = OUT; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(hx, hy, 8, 0, TAU); ctx.fill(); ctx.stroke();
  // Hood, iron mask and mitre.
  gem(ctx, x, y - r * .45, [[x - r * .62, y - r * .05], [x - r * .5, y - r * .8], [x + r * .5, y - r * .8], [x + r * .62, y - r * .05]], '#3a1410', o);
  gem(ctx, x, y - r * .45, ngon(x, y - r * .45, r * .34, 6, Math.PI / 2, .9, 1.1), '#6a6a72', o);
  ctx.fillStyle = OUT; ctx.fillRect(x - r * .24, y - r * .52, r * .48, 5); drawGlow(ctx, x, y - r * .5, 30, '#ffb040', .9); ctx.fillStyle = '#ffd27a'; ctx.fillRect(x - r * .2, y - r * .51, r * .4, 2.5);
  gem(ctx, x, y - r * 1.05, [[x - r * .4, y - r * .75], [x - r * .32, y - r * 1.25], [x, y - r * 1.5], [x + r * .32, y - r * 1.25], [x + r * .4, y - r * .75]], '#3a3a42', o);
  ctx.strokeStyle = '#ffb040'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(x, y - r * .8); ctx.lineTo(x, y - r * 1.4); ctx.moveTo(x - r * .15, y - r * 1.15); ctx.lineTo(x + r * .15, y - r * 1.15); ctx.stroke();
}

// ------------------------------------------------------------ Props
function drawChest(ctx, c, t) {
  const x = c.x, y = c.y + (c.drop || 0), kind = c.kind, base = kind === 'boss' ? '#ffcf5a' : kind === 'elite' || kind === 'premium' ? '#d8a8ff' : kind === 'treasure' ? '#ffd27a' : '#c89060';
  if (!c.opened) drawGlow(ctx, x, y - 10, 70 + Math.sin(t * 3) * 8, base, .45);
  const w = kind === 'boss' ? 64 : 50, h = kind === 'boss' ? 38 : 30;
  gem(ctx, x, y - h / 2, [[x - w / 2, y], [x - w / 2, y - h * .6], [x + w / 2, y - h * .6], [x + w / 2, y]], shade(base, .7), { lw: 3 });
  const lid = c.opened ? -.9 : 0; ctx.save(); ctx.translate(x - w / 2, y - h * .6); ctx.rotate(lid); gem(ctx, w / 2, -h * .25, [[0, 0], [0, -h * .3], [w * .2, -h * .5], [w * .8, -h * .5], [w, -h * .3], [w, 0]], base, { lw: 3 }); ctx.restore();
  ctx.fillStyle = OUT; ctx.fillRect(x - 5, y - h * .66, 10, 12); ctx.fillStyle = '#fff0c0'; ctx.fillRect(x - 2, y - h * .62, 4, 6);
  if (c.opened) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createLinearGradient(x, y - h, x, y - h - 160); gr.addColorStop(0, alpha(base, .45)); gr.addColorStop(1, alpha(base, 0)); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x - w * .4, y - h * .6); ctx.lineTo(x + w * .4, y - h * .6); ctx.lineTo(x + w * .8, y - h - 160); ctx.lineTo(x - w * .8, y - h - 160); ctx.fill(); ctx.restore(); }
}
function drawDoor(ctx, d, t, biome, hover) {
  const x = d.x, w = 78, h = 128, y = FLOOR, rise = UC.clamp(d.rise || 0, 0, 1), type = UC.ROOM_TYPES[d.type];
  ctx.save(); ctx.globalAlpha = rise;
  ctx.beginPath(); ctx.moveTo(x - w / 2 - 12, y); ctx.lineTo(x - w / 2 - 12, y - h + 20); ctx.quadraticCurveTo(x - w / 2 - 12, y - h - 30, x, y - h - 40); ctx.quadraticCurveTo(x + w / 2 + 12, y - h - 30, x + w / 2 + 12, y - h + 20); ctx.lineTo(x + w / 2 + 12, y); ctx.closePath(); ctx.fillStyle = shade(biome.stone, 1.4); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - w / 2, y); ctx.lineTo(x - w / 2, y - h + 24); ctx.quadraticCurveTo(x - w / 2, y - h - 16, x, y - h - 24); ctx.quadraticCurveTo(x + w / 2, y - h - 16, x + w / 2, y - h + 24); ctx.lineTo(x + w / 2, y); ctx.closePath();
  const gr = ctx.createLinearGradient(x, y, x, y - h); gr.addColorStop(0, alpha(type.color, hover ? .75 : .5)); gr.addColorStop(1, '#07040a'); ctx.fillStyle = gr; ctx.fill(); ctx.strokeStyle = type.color; ctx.lineWidth = 2; ctx.stroke();
  drawGlow(ctx, x, y - h * .4, 80 + (hover ? 30 : 0), type.color, .35 + (hover ? .25 : 0) + .08 * Math.sin(t * 3));
  const my = y - h - 64; ctx.beginPath(); ctx.arc(x, my, 22, 0, TAU); ctx.fillStyle = shade(biome.stone, .6); ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = type.color; ctx.stroke();
  ctx.fillStyle = type.color; ctx.font = '700 22px "Segoe UI Symbol", "Noto Sans Symbols 2", serif'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(type.glyph, x, my + 1); ctx.textBaseline = 'alphabetic';
  ctx.font = '700 13px Cinzel, Georgia, serif'; ctx.lineWidth = 4; ctx.strokeStyle = OUT; const label = d.label || type.name; ctx.strokeText(label, x, y - 12); ctx.fillStyle = '#fff4dc'; ctx.fillText(label, x, y - 12);
  ctx.restore();
}
function drawProp(ctx, p, t, biome) {
  const x = p.x, y = FLOOR;
  if (p.kind === 'merchant') {
    gem(ctx, x + 40, y - 26, [[x + 10, y], [x + 10, y - 40], [x + 76, y - 40], [x + 76, y]], '#7a5a3a', { lw: 3 }); ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(x + 22, y, 9, 0, TAU); ctx.arc(x + 64, y, 9, 0, TAU); ctx.fill();
    for (let i = 0; i < 3; i++) { ctx.fillStyle = ['#ffd27a', '#9fd8ff', '#ff8aa0'][i]; ctx.fillRect(x + 18 + i * 20, y - 52, 12, 12); }
    drawHooded(ctx, { x: x - 26, y: y - 20, r: 18, face: 1 }, t, { cloak: '#4a6a5a', trim: '#d8b060', eye: '#ffe08a', lamp: '#9fffc0' });
  } else if (p.kind === 'shrine') {
    gem(ctx, x, y - 20, [[x - 46, y], [x - 40, y - 34], [x + 40, y - 34], [x + 46, y]], shade(biome.stone, 1.5), { lw: 3 });
    gem(ctx, x, y - 90, [[x, y - 150], [x + 22, y - 110], [x + 18, y - 34], [x - 18, y - 34], [x - 22, y - 110]], '#d8d0e8', { lw: 3 }); ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(x, y - 118, 9, 8, 0, 0, TAU); ctx.fill();
    drawGlow(ctx, x, y - 150, 40, '#c8b0ff', .6 + .2 * Math.sin(t * 2)); ctx.strokeStyle = '#ffd27a'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y - 132, 20, 0, TAU); ctx.stroke();
    for (const s of [-30, 30]) { ctx.fillStyle = '#efe2c0'; ctx.fillRect(x + s - 3, y - 50, 6, 14); drawGlow(ctx, x + s, y - 54, 14, '#ffb050', .8); }
  } else if (p.kind === 'campfire') {
    gem(ctx, x, y - 22, [[x - 34, y - 34], [x + 34, y - 34], [x + 22, y], [x - 22, y]], '#6a5a4a', { lw: 3 }); ctx.fillStyle = OUT; ctx.fillRect(x - 6, y - 10, 12, 10);
    for (let i = 0; i < 6; i++) { const fx = x + Math.sin(t * 6 + i) * 14, h = 30 + Math.sin(t * 9 + i * 2) * 10; ctx.fillStyle = i % 2 ? '#ffb347' : '#ff6a2e'; ctx.beginPath(); ctx.moveTo(fx - 9, y - 34); ctx.quadraticCurveTo(fx, y - 34 - h * 1.3, fx + 9, y - 34); ctx.fill(); }
    drawGlow(ctx, x, y - 50, 120, '#ff9a40', .6 + .1 * Math.sin(t * 7));
  } else if (p.kind === 'statue' || p.kind === 'idol' || p.kind === 'pilgrim' || p.kind === 'armory' || p.kind === 'vault') {
    const col = { statue: '#cfc8d8', idol: '#ffcf5a', pilgrim: '#a08a70', armory: '#9aa0b0', vault: '#c89060' }[p.kind];
    if (p.kind === 'pilgrim') drawHooded(ctx, { x, y: y - 20, r: 18, face: -1 }, t, { cloak: '#6a5a48', trim: '#a08a70', eye: '#ffe8b0', lamp: '#ffd88a' });
    else { gem(ctx, x, y - 18, [[x - 40, y], [x - 34, y - 32], [x + 34, y - 32], [x + 40, y]], shade(biome.stone, 1.4), { lw: 3 }); gem(ctx, x, y - 80, [[x, y - 136], [x + 26, y - 100], [x + 20, y - 32], [x - 20, y - 32], [x - 26, y - 100]], col, { lw: 3 }); drawGlow(ctx, x, y - 100, 60, col, .4); if (p.kind === 'statue') { ctx.fillStyle = alpha('#9fd8ff', .8); ctx.fillRect(x - 6, y - 104 + (t * 30 % 40), 2, 6); ctx.fillRect(x + 5, y - 104 + ((t * 30 + 20) % 40), 2, 6); } }
  }
}

UC.Art = { rgb, shade, alpha, glow, drawGlow, gem, ngon, eye, buildBackground, drawPlatform, drawAnchor, drawHooded, drawEnemy, drawBoss, drawChest, drawDoor, drawProp, skullAt, makeRose, makeLancet, OUT };
})();
