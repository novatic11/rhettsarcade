// Painting helpers shared by every cover. Canvas is 1280×800.
/* eslint-disable */
const W = 1280, H = 800, TAU = Math.PI * 2;
const ART = {};

function hashString(s) { let h = 1779033703; for (const ch of s) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; } return h >>> 0; }
function rng(seed) {
  let a = typeof seed === 'string' ? hashString(seed) : seed >>> 0;
  const r = () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  r.range = (lo, hi) => lo + (hi - lo) * r();
  r.int = (lo, hi) => Math.floor(lo + (hi - lo + 1) * r());
  r.pick = list => list[Math.floor(r() * list.length)];
  r.sign = () => r() < 0.5 ? -1 : 1;
  return r;
}

const L = {
  W, H, TAU,
  clamp: (v, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v)),
  lerp: (a, b, t) => a + (b - a) * t,
  rgb(hex) {
    if (Array.isArray(hex)) return hex;
    let h = hex.replace('#', '');
    if (h.length === 3) h = h.split('').map(x => x + x).join('');
    return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
  },
  hex(rgb) { return '#' + rgb.map(v => Math.round(L.clamp(v, 0, 255)).toString(16).padStart(2, '0')).join(''); },
  rgba(hex, a = 1) { const [r, g, b] = L.rgb(hex); return `rgba(${r},${g},${b},${a})`; },
  mix(a, b, t) { const x = L.rgb(a), y = L.rgb(b); return L.hex(x.map((v, i) => v + (y[i] - v) * t)); },
  // k > 0 lightens toward white, k < 0 darkens toward black
  shade(hex, k) { return k >= 0 ? L.mix(hex, '#ffffff', k) : L.mix(hex, '#000000', -k); },

  stops(g, stops) {
    if (typeof stops[0] === 'string') stops = stops.map((s, i) => [i / Math.max(1, stops.length - 1), s]);
    for (const [o, s] of stops) g.addColorStop(o, s);
    return g;
  },
  lin(c, x0, y0, x1, y1, stops) { return L.stops(c.createLinearGradient(x0, y0, x1, y1), stops); },
  rad(c, x, y, r, stops, r0 = 0, x0 = x, y0 = y) { return L.stops(c.createRadialGradient(x0, y0, r0, x, y, r), stops); },
  fill(c, style) { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = style; c.fillRect(0, 0, W, H); c.restore(); },

  off(w = W, h = H) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; return cv.getContext('2d'); },
  // Paint into a separate layer, then composite it with blur / alpha / blend.
  layer(c, fn, { blur = 0, a = 1, gco = 'source-over', filter = '' } = {}) {
    const o = L.off(); fn(o);
    c.save(); c.globalAlpha = a; c.globalCompositeOperation = gco;
    const f = (blur ? `blur(${blur}px) ` : '') + filter; if (f.trim()) c.filter = f;
    c.drawImage(o.canvas, 0, 0); c.restore();
    return o;
  },
  with(c, opts, fn) {
    c.save();
    if (opts.a != null) c.globalAlpha = opts.a;
    if (opts.gco) c.globalCompositeOperation = opts.gco;
    if (opts.blur) c.filter = `blur(${opts.blur}px)`;
    if (opts.filter) c.filter = opts.filter;
    if (opts.shadow) { c.shadowColor = opts.shadow[0]; c.shadowBlur = opts.shadow[1]; c.shadowOffsetX = opts.shadow[2] || 0; c.shadowOffsetY = opts.shadow[3] || 0; }
    fn(c); c.restore();
  },

  // ---------- light ----------
  glow(c, x, y, r, color, a = 1, gco = 'lighter') {
    c.save(); c.globalCompositeOperation = gco;
    c.fillStyle = L.rad(c, x, y, r, [[0, L.rgba(color, a)], [0.25, L.rgba(color, a * 0.45)], [0.6, L.rgba(color, a * 0.12)], [1, L.rgba(color, 0)]]);
    c.fillRect(x - r, y - r, r * 2, r * 2); c.restore();
  },
  eglow(c, x, y, rx, ry, color, a = 1, rot = 0, gco = 'lighter') {
    c.save(); c.globalCompositeOperation = gco; c.translate(x, y); c.rotate(rot); c.scale(rx / ry, 1);
    c.fillStyle = L.rad(c, 0, 0, ry, [[0, L.rgba(color, a)], [0.35, L.rgba(color, a * 0.4)], [1, L.rgba(color, 0)]]);
    c.fillRect(-ry, -ry, ry * 2, ry * 2); c.restore();
  },
  // A light cone from (x0,y0) toward (x1,y1); w0/w1 are half widths at each end.
  cone(c, x0, y0, x1, y1, w0, w1, color, a = 0.5, blur = 8, gco = 'lighter') {
    const ang = Math.atan2(y1 - y0, x1 - x0), nx = -Math.sin(ang), ny = Math.cos(ang);
    c.save(); c.globalCompositeOperation = gco; if (blur) c.filter = `blur(${blur}px)`;
    c.beginPath(); c.moveTo(x0 + nx * w0, y0 + ny * w0); c.lineTo(x1 + nx * w1, y1 + ny * w1); c.lineTo(x1 - nx * w1, y1 - ny * w1); c.lineTo(x0 - nx * w0, y0 - ny * w0); c.closePath();
    c.fillStyle = L.lin(c, x0, y0, x1, y1, [[0, L.rgba(color, a)], [0.5, L.rgba(color, a * 0.35)], [1, L.rgba(color, 0)]]);
    c.fill(); c.restore();
  },
  rays(c, r, x, y, n, { color = '#fff', a = 0.12, len = 1400, a0 = 0, a1 = TAU, width = [0.01, 0.05], blur = 10 } = {}) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.filter = `blur(${blur}px)`;
    for (let i = 0; i < n; i++) {
      const ang = a0 + (a1 - a0) * r(), w = r.range(width[0], width[1]), l = len * r.range(0.6, 1);
      c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(ang - w) * l, y + Math.sin(ang - w) * l); c.lineTo(x + Math.cos(ang + w) * l, y + Math.sin(ang + w) * l); c.closePath();
      c.fillStyle = L.rad(c, x, y, l, [[0, L.rgba(color, a * r.range(0.5, 1))], [1, L.rgba(color, 0)]]); c.fill();
    }
    c.restore();
  },
  stars(c, r, n, { x = 0, y = 0, w = W, h = H, size = 1.6, color = '#ffffff', twinkle = 0.04 } = {}) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) {
      const sx = x + r() * w, sy = y + r() * h, s = Math.pow(r(), 3) * size + 0.35, al = r.range(0.35, 1);
      c.fillStyle = L.rgba(r() < 0.15 ? L.mix(color, r.pick(['#9fc7ff', '#ffd7a8', '#ffb3d9']), 0.6) : color, al);
      c.beginPath(); c.arc(sx, sy, s, 0, TAU); c.fill();
      if (r() < twinkle) { L.glow(c, sx, sy, s * 10, color, 0.5); c.fillStyle = L.rgba(color, 0.55); c.fillRect(sx - s * 9, sy - 0.5, s * 18, 1); c.fillRect(sx - 0.5, sy - s * 9, 1, s * 18); }
    }
    c.restore();
  },
  nebula(c, r, n, { x = 0, y = 0, w = W, h = H, colors = ['#6a3cff', '#ff4fa3'], a = 0.12, size = [120, 380] } = {}) {
    c.save(); c.globalCompositeOperation = 'lighter';
    for (let i = 0; i < n; i++) L.eglow(c, x + r() * w, y + r() * h, r.range(size[0], size[1]) * r.range(1, 1.8), r.range(size[0], size[1]), r.pick(colors), a * r.range(0.4, 1), r() * TAU);
    c.restore();
  },
  // Points of light / embers. dir = streak direction (radians) for motion.
  sparks(c, r, n, { x = 0, y = 0, w = W, h = H, color = '#ffb35a', size = [1, 3], len = 0, dir = -Math.PI / 2, a = 1, glow = 4 } = {}) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = x + r() * w, py = y + r() * h, s = r.range(size[0], size[1]), al = a * r.range(0.4, 1);
      if (glow) L.glow(c, px, py, s * glow * 3, color, al * 0.35);
      c.strokeStyle = L.rgba(L.shade(color, 0.45), al); c.fillStyle = c.strokeStyle; c.lineWidth = s;
      if (len) { const l = len * r.range(0.4, 1); c.beginPath(); c.moveTo(px, py); c.lineTo(px - Math.cos(dir) * l, py - Math.sin(dir) * l); c.stroke(); }
      else { c.beginPath(); c.arc(px, py, s, 0, TAU); c.fill(); }
    }
    c.restore();
  },
  streaks(c, r, n, ang, { x = 0, y = 0, w = W, h = H, len = [60, 220], color = '#ffffff', a = 0.35, width = [1, 3] } = {}) {
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const px = x + r() * w, py = y + r() * h, l = r.range(len[0], len[1]), dx = Math.cos(ang) * l, dy = Math.sin(ang) * l;
      c.strokeStyle = L.lin(c, px, py, px + dx, py + dy, [[0, L.rgba(color, 0)], [0.7, L.rgba(color, a * r.range(0.4, 1))], [1, L.rgba(color, 0)]]);
      c.lineWidth = r.range(width[0], width[1]); c.beginPath(); c.moveTo(px, py); c.lineTo(px + dx, py + dy); c.stroke();
    }
    c.restore();
  },
  haze(c, y, h, color, a = 0.5) {
    c.save(); c.fillStyle = L.lin(c, 0, y - h, 0, y + h, [[0, L.rgba(color, 0)], [0.5, L.rgba(color, a)], [1, L.rgba(color, 0)]]); c.fillRect(0, y - h, W, h * 2); c.restore();
  },
  vignette(c, a = 0.6, color = '#000', inner = 0.45) {
    c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
    c.fillStyle = L.rad(c, W / 2, H / 2, Math.hypot(W, H) * 0.56, [[inner, L.rgba(color, 0)], [1, L.rgba(color, a)]]);
    c.fillRect(0, 0, W, H); c.restore();
  },
  bloom(c, { a = 0.55, blur = 22, pre = 'brightness(0.85) contrast(2.4) saturate(1.25)' } = {}) {
    const o = L.off(); o.filter = pre; o.drawImage(c.canvas, 0, 0);
    for (const [b, k] of [[blur * 0.35, 0.6], [blur, 0.55], [blur * 2.6, 0.45]]) {
      c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'screen'; c.globalAlpha = a * k; c.filter = `blur(${b}px)`; c.drawImage(o.canvas, 0, 0); c.restore();
    }
  },
  tint(c, color, a = 0.2, gco = 'soft-light') { c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = gco; c.globalAlpha = a; c.fillStyle = color; c.fillRect(0, 0, W, H); c.restore(); },
  grain(c, r, amt = 7) {
    const img = c.getImageData(0, 0, W, H), d = img.data;
    for (let i = 0; i < d.length; i += 4) { const n = (r() - 0.5) * amt; d[i] += n; d[i + 1] += n; d[i + 2] += n; }
    c.putImageData(img, 0, 0);
  },
  finish(c, r, { bloom = 0.5, bloomBlur = 22, vignette = 0.55, grain = 5, tint = null, tintA = 0.15, contrast = 1.06, saturate = 1.08 } = {}) {
    if (bloom) L.bloom(c, { a: bloom, blur: bloomBlur });
    if (tint) L.tint(c, tint, tintA);
    if (contrast !== 1 || saturate !== 1) { const o = L.off(); o.drawImage(c.canvas, 0, 0); c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.filter = `contrast(${contrast}) saturate(${saturate})`; c.drawImage(o.canvas, 0, 0); c.restore(); }
    if (vignette) L.vignette(c, vignette);
    if (grain) L.grain(c, r, grain);
  },

  // ---------- shapes ----------
  rr(c, x, y, w, h, r) { c.roundRect(x, y, w, h, r); },
  poly(c, pts) { c.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) c.lineTo(pts[i][0], pts[i][1]); c.closePath(); },
  circle(c, x, y, r) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); },
  ell(c, x, y, rx, ry, rot = 0) { c.moveTo(x + Math.cos(rot) * rx, y + Math.sin(rot) * rx); c.ellipse(x, y, rx, ry, rot, 0, TAU); },
  // Smooth closed blob through points (Catmull-Rom → Bézier).
  blob(c, pts, tension = 0.5) {
    const n = pts.length; const p = i => pts[(i + n) % n];
    c.moveTo(p(0)[0], p(0)[1]);
    for (let i = 0; i < n; i++) {
      const p0 = p(i - 1), p1 = p(i), p2 = p(i + 1), p3 = p(i + 2), t = tension / 3;
      c.bezierCurveTo(p1[0] + (p2[0] - p0[0]) * t, p1[1] + (p2[1] - p0[1]) * t, p2[0] - (p3[0] - p1[0]) * t, p2[1] - (p3[1] - p1[1]) * t, p2[0], p2[1]);
    }
    c.closePath();
  },
  // Draw a path with a fill, optional rim light / core shadow crescents, stroke and outer glow.
  // path: (c) => adds sub-paths (no beginPath).
  shape(c, path, fill, { rim, shadow, stroke, lw = 3, glow, a = 1, gloss } = {}) {
    c.save(); c.globalAlpha = a;
    if (glow) { c.shadowColor = glow[0]; c.shadowBlur = glow[1]; }
    c.beginPath(); path(c); c.fillStyle = fill; c.fill();
    c.shadowBlur = 0; c.shadowColor = 'transparent';
    if (shadow) L.crescent(c, path, shadow[0], shadow[1], shadow[2], shadow[3] ?? 0.6, shadow[4] ?? 6);
    if (rim) L.crescent(c, path, rim[0], rim[1], rim[2], rim[3] ?? 0.9, rim[4] ?? 1.5);
    if (gloss) { c.save(); c.beginPath(); path(c); c.clip(); c.globalCompositeOperation = 'screen'; L.eglow(c, gloss[0], gloss[1], gloss[2], gloss[3], '#ffffff', gloss[4] ?? 0.35, gloss[5] ?? 0, 'screen'); c.restore(); }
    if (stroke) { c.beginPath(); path(c); c.lineWidth = lw; c.strokeStyle = stroke; c.lineJoin = 'round'; c.stroke(); }
    c.restore();
  },
  // Crescent inside the path on the side opposite (dx,dy). Use it for rim light or core shadow.
  crescent(c, path, dx, dy, color, a = 0.8, blur = 2) {
    c.save(); c.beginPath(); path(c); c.clip();
    c.globalAlpha *= a; if (blur) c.filter = `blur(${blur}px)`;
    c.beginPath(); c.rect(-W, -H, W * 3, H * 3);
    c.translate(dx, dy); path(c); c.fillStyle = color; c.fill('evenodd');
    c.restore();
  },
  // Repeat a draw call along a motion vector with fading alpha.
  motion(c, fn, dx, dy, steps = 8, a = 0.35) {
    for (let i = steps; i >= 1; i--) { c.save(); c.globalAlpha = a * (1 - i / (steps + 1)); c.translate(-dx * i / steps, -dy * i / steps); fn(c); c.restore(); }
    fn(c);
  },

  // Cartoon eye. side: -1 for the character's right-hand (screen-left) eye, +1 for the other.
  // lid > 0 slants the lid down toward the nose (angry); lid < 0 slants it up (worried).
  eye(c, x, y, rx, ry, { look = [0, 0], lid = 0, lidY = -0.25, side = -1, lidColor = null, pupil = '#11131a', iris = null, white = '#ffffff', glow = null, brow = null, pr = 0.48 } = {}) {
    c.save();
    if (glow) L.glow(c, x, y, rx * 3, glow, 0.5);
    c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); c.fillStyle = L.rad(c, x - rx * 0.2, y - ry * 0.3, Math.max(rx, ry) * 1.2, [[0, white], [0.7, white], [1, L.shade(white, -0.25)]]); c.fill();
    c.save(); c.clip();
    const px = x + look[0] * rx * 0.45, py = y + look[1] * ry * 0.45, prr = Math.min(rx, ry) * pr;
    if (iris) { c.beginPath(); c.arc(px, py, prr * 1.55, 0, TAU); c.fillStyle = L.rad(c, px, py, prr * 1.55, [[0, L.shade(iris, 0.3)], [1, L.shade(iris, -0.3)]]); c.fill(); }
    c.beginPath(); c.arc(px, py, prr, 0, TAU); c.fillStyle = pupil; c.fill();
    c.beginPath(); c.arc(px - prr * 0.35, py - prr * 0.4, prr * 0.32, 0, TAU); c.fillStyle = 'rgba(255,255,255,0.95)'; c.fill();
    if (lidColor) {
      const yl = y + (lidY + lid * side) * ry, yr = y + (lidY - lid * side) * ry;
      c.beginPath(); c.moveTo(x - rx * 1.4, y - ry * 2); c.lineTo(x + rx * 1.4, y - ry * 2); c.lineTo(x + rx * 1.4, yr + (yr - yl) * 0.2); c.lineTo(x - rx * 1.4, yl - (yr - yl) * 0.2); c.closePath();
      c.fillStyle = lidColor; c.fill();
    }
    c.restore();
    if (brow) {
      const yl = y + (lidY + lid * side) * ry, yr = y + (lidY - lid * side) * ry;
      c.beginPath(); c.moveTo(x - rx * 1.25, yl - (yr - yl) * 0.15); c.lineTo(x + rx * 1.25, yr + (yr - yl) * 0.15);
      c.strokeStyle = brow[0]; c.lineWidth = brow[1]; c.lineCap = 'round'; c.stroke();
    }
    c.restore();
  },
  // Ground plane in screen space: horizon hz, vanishing x vpx, focal f, camera height ch. Returns [sx, sy] for world (X, Z).
  plane(hz, vpx = W / 2, f = 700, ch = 1.6) { return (X, Z) => [vpx + f * X / Z, hz + f * ch / Z]; },

  // Exhaust flame from nozzle (x, y) pointing along ang.
  flame(c, x, y, ang, len, wid, { outer = '#ff6a1a', mid = '#ffc24a', core = '#fffbe8', a = 1 } = {}) {
    c.save(); c.translate(x, y); c.rotate(ang); c.globalCompositeOperation = 'lighter';
    const layer = (l, w, col, al, blur) => {
      c.filter = blur ? `blur(${blur}px)` : 'none';
      c.beginPath(); c.moveTo(0, -w); c.bezierCurveTo(l * 0.3, -w * 1.1, l * 0.7, -w * 0.5, l, 0); c.bezierCurveTo(l * 0.7, w * 0.5, l * 0.3, w * 1.1, 0, w); c.closePath();
      c.fillStyle = L.lin(c, 0, 0, l, 0, [[0, L.rgba(col, al)], [0.6, L.rgba(col, al * 0.6)], [1, L.rgba(col, 0)]]); c.fill();
    };
    layer(len * 1.15, wid * 1.5, outer, 0.45 * a, 14); layer(len, wid, outer, 0.85 * a, 5); layer(len * 0.7, wid * 0.66, mid, 0.95 * a, 3); layer(len * 0.38, wid * 0.36, core, a, 1.5);
    c.restore();
  },
  // Billowing smoke along pts (young end first).
  smoke(c, r, pts, { size = [8, 46], light = '#e9ecf2', dark = '#5d6270', a = 0.7, per = 6, lightDir = [-0.5, -0.8] } = {}) {
    const total = pts.length - 1;
    for (let i = total * per; i >= 0; i--) {
      const t = i / (total * per), seg = Math.min(total - 1, Math.floor(t * total)), u = t * total - seg;
      const x = L.lerp(pts[seg][0], pts[seg + 1][0], u) + r.range(-1, 1) * t * 18, y = L.lerp(pts[seg][1], pts[seg + 1][1], u) + r.range(-1, 1) * t * 18;
      const rad = L.lerp(size[0], size[1], t) * r.range(0.75, 1.2);
      c.save(); c.globalAlpha = a * (1 - t * 0.75);
      c.fillStyle = L.rad(c, x + lightDir[0] * rad * 0.4, y + lightDir[1] * rad * 0.4, rad * 1.5, [[0, light], [0.6, L.mix(light, dark, 0.5)], [1, dark]]);
      c.beginPath(); c.arc(x, y, rad, 0, TAU); c.fill(); c.restore();
    }
  },

  // ---------- scenery ----------
  ridge(c, r, y, amp, color, { step = 18, rough = 0.5, x0 = -20, x1 = W + 20, base = H, octaves = 4, seedShift = 0 } = {}) {
    const ph = [r() * 100, r() * 100, r() * 100, r() * 100];
    c.beginPath(); c.moveTo(x0, base);
    for (let x = x0; x <= x1 + step; x += step) {
      let v = 0, f = 0.004, k = 1, tot = 0;
      for (let o = 0; o < octaves; o++) { v += Math.sin(x * f + ph[o] + seedShift) * k + Math.sin(x * f * 1.7 + ph[(o + 1) % 4]) * k * 0.5; tot += k * 1.5; f *= 2.1; k *= rough; }
      c.lineTo(x, y - (v / tot) * amp - amp * 0.2);
    }
    c.lineTo(x1, base); c.closePath(); c.fillStyle = color; c.fill();
  },
  cloud(c, r, x, y, w, h, { top = '#ffffff', bottom = '#b9c4e6', a = 1, puffs = 14, light = [-0.4, -1] } = {}) {
    c.save(); c.globalAlpha = a;
    const ps = [];
    for (let i = 0; i < puffs; i++) { const t = i / (puffs - 1); const px = x - w / 2 + t * w + r.range(-w * 0.04, w * 0.04); const hump = Math.sin(t * Math.PI); ps.push([px, y - hump * h * r.range(0.35, 0.75), h * (0.35 + hump * 0.45) * r.range(0.75, 1.15)]); }
    for (const [px, py, pr] of ps) {
      c.beginPath(); c.arc(px, py, pr, 0, TAU);
      c.fillStyle = L.rad(c, px + light[0] * pr * 0.5, py + light[1] * pr * 0.5, pr * 1.6, [[0, top], [0.55, L.mix(top, bottom, 0.4)], [1, bottom]]); c.fill();
    }
    c.fillStyle = L.lin(c, 0, y - h * 0.2, 0, y + h * 0.35, [[0, L.rgba(bottom, 0)], [1, bottom]]);
    c.beginPath(); c.ellipse(x, y + h * 0.15, w * 0.52, h * 0.32, 0, 0, TAU); c.fill();
    c.restore();
  },
  // Lit sphere: planets, moons, balls. light = [lx, ly] unit-ish vector toward the light.
  sphere(c, x, y, rad, { base = '#4a7bd0', dark = null, light = [-0.6, -0.55], atmos = null, atmosA = 0.6, spec = 0, detail = null, terminator = 0.9 } = {}) {
    dark = dark || L.shade(base, -0.82);
    c.save(); c.beginPath(); c.arc(x, y, rad, 0, TAU); c.clip();
    c.fillStyle = base; c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    if (detail) detail(c, x, y, rad);
    const lx = x + light[0] * rad, ly = y + light[1] * rad;
    c.fillStyle = L.rad(c, lx, ly, rad * 2.1 * terminator, [[0, 'rgba(255,255,255,0.18)'], [0.35, 'rgba(0,0,0,0)'], [0.62, L.rgba(dark, 0.55)], [0.85, L.rgba(dark, 0.95)], [1, dark]]);
    c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    if (spec) L.glow(c, x + light[0] * rad * 0.55, y + light[1] * rad * 0.55, rad * 0.35, '#ffffff', spec);
    c.restore();
    if (atmos) {
      c.save(); c.globalCompositeOperation = 'lighter';
      c.beginPath(); c.arc(x, y, rad * 1.12, 0, TAU); c.arc(x, y, rad * 0.97, 0, TAU, true);
      c.fillStyle = L.rad(c, x, y, rad * 1.12, [[0.86, L.rgba(atmos, 0)], [0.9, L.rgba(atmos, atmosA * 0.7)], [0.94, L.rgba(atmos, atmosA * 0.35)], [1, L.rgba(atmos, 0)]]); c.fill();
      c.beginPath(); c.arc(x, y, rad, 0, TAU); c.clip();
      c.fillStyle = L.rad(c, x - light[0] * rad * 0.15, y - light[1] * rad * 0.15, rad, [[0.82, L.rgba(atmos, 0)], [1, L.rgba(atmos, atmosA * 0.8)]]); c.fillRect(x - rad, y - rad, rad * 2, rad * 2);
      c.restore();
    }
  },

  // ---------- simple 3D ----------
  v: {
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    rotY: (p, t) => [p[0] * Math.cos(t) + p[2] * Math.sin(t), p[1], -p[0] * Math.sin(t) + p[2] * Math.cos(t)],
    rotX: (p, t) => [p[0], p[1] * Math.cos(t) - p[2] * Math.sin(t), p[1] * Math.sin(t) + p[2] * Math.cos(t)],
    rotZ: (p, t) => [p[0] * Math.cos(t) - p[1] * Math.sin(t), p[0] * Math.sin(t) + p[1] * Math.cos(t), p[2]],
  },
  // y is up. Returns project(p) -> [sx, sy, depth] and helpers.
  camera({ pos, target, fov = 55, cx = W / 2, cy = H / 2, roll = 0 }) {
    const v = L.v, f = v.norm(v.sub(target, pos));
    let right = v.norm(v.cross(f, [0, 1, 0])); let up = v.cross(right, f);
    if (roll) { const cr = Math.cos(roll), sr = Math.sin(roll); const r2 = v.add(v.mul(right, cr), v.mul(up, sr)); up = v.add(v.mul(up, cr), v.mul(right, -sr)); right = r2; }
    const focal = (H / 2) / Math.tan(fov * Math.PI / 360);
    const P = p => { const d = v.sub(p, pos); const z = v.dot(d, f); return [cx + focal * v.dot(d, right) / z, cy - focal * v.dot(d, up) / z, z]; };
    return { P, pos, f, right, up, focal, scale: z => focal / z };
  },
  // Collect polygons, sort far-to-near, draw with flat lambert shading.
  scene(cam, { light = [-0.4, 0.8, -0.45], ambient = 0.38, fog = null, fogNear = 10, fogFar = 80 } = {}) {
    const v = L.v, Ld = v.norm(light), faces = [];
    const api = {
      faces,
      face(pts, color, { stroke = null, lw = 1, glow = null, alpha = 1, emissive = false, bias = 0, flat = null, backColor = null } = {}) {
        const n = v.norm(v.cross(v.sub(pts[1], pts[0]), v.sub(pts[2], pts[0])));
        const center = pts.reduce((s, p) => v.add(s, p), [0, 0, 0]).map(x => x / pts.length);
        const toCam = v.sub(cam.pos, center), facing = v.dot(n, toCam) >= 0; if (!facing && !flat) return; if (!facing && backColor) color = backColor;
        const proj = pts.map(cam.P); if (proj.some(p => p[2] <= 0.05)) return;
        const nd = v.dot(n, Ld), lam = emissive ? 1 : ambient + (1 - ambient) * Math.max(0, flat ? Math.abs(nd) : nd);
        faces.push({ proj, color, lam, depth: v.dot(v.sub(center, cam.pos), cam.f) + bias, stroke, lw, glow, alpha, emissive });
      },
      box(x, y, z, w, h, d, color, opts = {}) {
        const p = (a, b, c2) => [x + a * w, y + b * h, z + c2 * d];
        const col = k => (typeof color === 'object' ? color[k] || color.side : color);
        api.face([p(0, 1, 0), p(0, 1, 1), p(1, 1, 1), p(1, 1, 0)], col('top'), opts);
        api.face([p(0, 0, 0), p(1, 0, 0), p(1, 0, 1), p(0, 0, 1)], col('bottom'), opts);
        api.face([p(0, 0, 0), p(0, 1, 0), p(1, 1, 0), p(1, 0, 0)], col('side'), opts);
        api.face([p(1, 0, 1), p(1, 1, 1), p(0, 1, 1), p(0, 0, 1)], col('side'), opts);
        api.face([p(0, 0, 1), p(0, 1, 1), p(0, 1, 0), p(0, 0, 0)], col('side'), opts);
        api.face([p(1, 0, 0), p(1, 1, 0), p(1, 1, 1), p(1, 0, 1)], col('side'), opts);
      },
      // Box centred on ctr, rotated by rot = [rx, ry, rz] (applied x, then y, then z).
      rbox(ctr, size, rot, color, opts = {}) {
        const [w, h, d] = size.map(s => s / 2), V = L.v;
        const tf = p => { let q = V.rotX(p, rot[0] || 0); q = V.rotY(q, rot[1] || 0); q = V.rotZ(q, rot[2] || 0); return V.add(q, ctr); };
        const p = (a, b, c2) => tf([a * w, b * h, c2 * d]);
        const col = k => (typeof color === 'object' ? color[k] || color.side : color);
        api.face([p(-1, 1, -1), p(-1, 1, 1), p(1, 1, 1), p(1, 1, -1)], col('top'), opts);
        api.face([p(-1, -1, -1), p(1, -1, -1), p(1, -1, 1), p(-1, -1, 1)], col('bottom'), opts);
        api.face([p(-1, -1, -1), p(-1, 1, -1), p(1, 1, -1), p(1, -1, -1)], col('back') || col('side'), opts);
        api.face([p(1, -1, 1), p(1, 1, 1), p(-1, 1, 1), p(-1, -1, 1)], col('front') || col('side'), opts);
        api.face([p(-1, -1, 1), p(-1, 1, 1), p(-1, 1, -1), p(-1, -1, -1)], col('side'), opts);
        api.face([p(1, -1, -1), p(1, 1, -1), p(1, 1, 1), p(1, -1, 1)], col('side'), opts);
      },
      draw(c) {
        faces.sort((a, b) => b.depth - a.depth);
        for (const fc of faces) {
          let col = fc.emissive ? fc.color : L.mix('#000000', fc.color, Math.min(1.25, fc.lam));
          if (fc.lam > 1) col = L.shade(fc.color, fc.lam - 1);
          if (fog) col = L.mix(col, fog, L.clamp((fc.depth - fogNear) / (fogFar - fogNear)) * 0.9);
          c.save(); c.globalAlpha = fc.alpha;
          if (fc.glow) { c.shadowColor = fc.glow; c.shadowBlur = 18; }
          c.beginPath(); fc.proj.forEach((p, i) => i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1])); c.closePath();
          c.fillStyle = col; c.fill();
          if (fc.stroke) { c.shadowBlur = 0; c.strokeStyle = fc.stroke; c.lineWidth = fc.lw; c.lineJoin = 'round'; c.stroke(); }
          c.restore();
        }
      },
    };
    return api;
  },
};
