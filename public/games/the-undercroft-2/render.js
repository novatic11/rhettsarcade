/* The Undercroft 2 — renderer: world layers, light shafts, candle lighting, telegraphs, effects and the menu scene. */
'use strict';
(() => {
const UC = window.UC, G = UC.G, A = UC.Art, { W, H, FLOOR, LEFT, RIGHT, TOP, clamp } = UC;
const canvas = document.getElementById('game'), ctx = canvas.getContext('2d');
const TAU = Math.PI * 2, OUT = A.OUT;
const light = document.createElement('canvas'); light.width = W / 2; light.height = H / 2; const lctx = light.getContext('2d');
const white = A.glow('#ffffff', 128);
let menuRoom = null, menuDust = [];

function lightAt(x, y, r, a = 1) { lctx.globalAlpha = clamp(a, 0, 1); lctx.drawImage(white, (x - r) / 2, (y - r) / 2, r, r); }
function shafts(room, t, strength = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  (room.windows || []).forEach((w, i) => {
    const flick = .75 + .25 * Math.sin(t * .6 + i * 1.7), top = w.kind === 'rose' ? w.cy : w.y + w.h * .45, half = w.w * .42, sl = room.slant || 100;
    const gr = ctx.createLinearGradient(0, top, 0, FLOOR); gr.addColorStop(0, A.alpha(w.color, .16 * flick * strength)); gr.addColorStop(1, A.alpha(w.color, 0));
    ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(w.cx - half, top); ctx.lineTo(w.cx + half, top); ctx.lineTo(w.cx + half * 1.6 + sl, FLOOR); ctx.lineTo(w.cx - half * 1.6 + sl, FLOOR); ctx.closePath(); ctx.fill();
  });
  ctx.restore();
}
function dust(list, t, dt, color) {
  if (list.length < 46) list.push({ x: Math.random() * W, y: TOP + Math.random() * (FLOOR - TOP), vx: (Math.random() - .5) * 8, vy: (Math.random() - .5) * 6 - 2, ph: Math.random() * 6, s: Math.random() * 1.6 + .6 });
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const d of list) { d.x += (d.vx + Math.sin(t * .5 + d.ph) * 6) * dt; d.y += d.vy * dt; if (d.y < TOP) d.y = FLOOR; if (d.x < 0) d.x = W; if (d.x > W) d.x = 0; ctx.fillStyle = A.alpha(color, .35 + .3 * Math.sin(t * 2 + d.ph)); ctx.fillRect(d.x, d.y, d.s, d.s); }
  ctx.restore();
}
function biomeDynamic(room, biome, t) {
  if (room.gears) for (const g of room.gears) { ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(t * .25 * g.dir); ctx.globalAlpha = .5; ctx.beginPath(); for (let i = 0; i < 32; i++) { const a = i / 32 * TAU, rr = g.r * (i % 4 < 2 ? 1 : .86); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.closePath(); ctx.fillStyle = A.shade(biome.stone, 1.25); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.stroke(); ctx.strokeStyle = A.alpha(biome.trim, .55); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, g.r * .68, 0, TAU); ctx.stroke(); for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; ctx.beginPath(); ctx.moveTo(Math.cos(a) * g.r * .2, Math.sin(a) * g.r * .2); ctx.lineTo(Math.cos(a) * g.r * .66, Math.sin(a) * g.r * .66); ctx.stroke(); } ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(0, 0, g.r * .18, 0, TAU); ctx.fill(); ctx.restore(); }
  if (room.shrooms) for (const s of room.shrooms) { const y = FLOOR; ctx.fillStyle = '#e8dcc8'; ctx.fillRect(s.x - 2, y - s.s, 4, s.s); ctx.fillStyle = s.c; ctx.beginPath(); ctx.ellipse(s.x, y - s.s, s.s * .8, s.s * .45, 0, Math.PI, 0); ctx.fill(); A.drawGlow(ctx, s.x, y - s.s, s.s * 3, s.c, .35 + .2 * Math.sin(t * 2 + s.ph)); }
  if (biome.id === 'ember' && Math.random() < .3) G.particles.push({ x: LEFT + Math.random() * (RIGHT - LEFT), y: FLOOR, vx: (Math.random() - .5) * 30, vy: -60 - Math.random() * 60, life: 2.5, max: 2.5, color: '#ff8a3a', r: 1.6, grav: -10, glow: true });
}
function drawStaticHazards(room, t) {
  for (const s of room.spikes) { ctx.fillStyle = OUT; ctx.fillRect(s.x0, FLOOR - 4, s.x1 - s.x0, 6); for (let x = s.x0; x < s.x1 - 8; x += 14) { ctx.fillStyle = '#e8dcc0'; ctx.beginPath(); ctx.moveTo(x, FLOOR); ctx.lineTo(x + 7, FLOOR - 18); ctx.lineTo(x + 14, FLOOR); ctx.fill(); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.stroke(); } }
  for (const l of room.lava) { const gr = ctx.createLinearGradient(0, FLOOR - 8, 0, FLOOR + 30); gr.addColorStop(0, '#ffd06a'); gr.addColorStop(.3, '#ff6a2a'); gr.addColorStop(1, '#801a10'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(l.x0, FLOOR + 30); for (let x = l.x0; x <= l.x1; x += 10) ctx.lineTo(x, FLOOR - 4 + Math.sin(t * 3 + x * .08) * 3); ctx.lineTo(l.x1, FLOOR + 30); ctx.fill(); A.drawGlow(ctx, (l.x0 + l.x1) / 2, FLOOR, (l.x1 - l.x0) * .9, '#ff6a2a', .5); }
  for (const p of room.pads) { const sq = (p.squish || 0) * 18; ctx.fillStyle = '#e8dcc8'; ctx.fillRect(p.x - 6, FLOOR - 16 + sq / 2, 12, 16); A.gem(ctx, p.x, FLOOR - 20 + sq, [[p.x - p.w / 2, FLOOR - 12 + sq], [p.x - p.w * .35, FLOOR - 28 + sq], [p.x, FLOOR - 34 + sq], [p.x + p.w * .35, FLOOR - 28 + sq], [p.x + p.w / 2, FLOOR - 12 + sq]], '#c27fe8', { lw: 2.5 }); A.drawGlow(ctx, p.x, FLOOR - 24, 50, '#d090ff', .4); }
}
function drawWater(room, t) {
  if (!room.water) return; const top = FLOOR - 28;
  ctx.save(); ctx.globalAlpha = .62; const gr = ctx.createLinearGradient(0, top, 0, H); gr.addColorStop(0, '#2a8a8a'); gr.addColorStop(1, '#06181c'); ctx.fillStyle = gr;
  ctx.beginPath(); ctx.moveTo(LEFT, H); for (let x = LEFT; x <= RIGHT; x += 12) ctx.lineTo(x, top + Math.sin(t * 2 + x * .03) * 3 + Math.sin(t * 1.3 + x * .07) * 2); ctx.lineTo(RIGHT, H); ctx.fill();
  ctx.globalAlpha = .8; ctx.strokeStyle = '#9ff0e0'; ctx.lineWidth = 2; ctx.beginPath(); for (let x = LEFT; x <= RIGHT; x += 12) { const y = top + Math.sin(t * 2 + x * .03) * 3 + Math.sin(t * 1.3 + x * .07) * 2; x === LEFT ? ctx.moveTo(x, y) : ctx.lineTo(x, y); } ctx.stroke(); ctx.restore();
}
function drawHazard(h, t) {
  const red = h.color || '#ff4a5a';
  if (h.type === 'wave') { const x = h.x, y = h.y, hh = h.h; ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = A.alpha(red, .85); ctx.beginPath(); ctx.moveTo(x - h.dir * 34, y); ctx.quadraticCurveTo(x, y - hh * 1.2, x + h.dir * 10, y); ctx.fill(); A.drawGlow(ctx, x, y - hh * .4, hh * 1.4, red, .7); ctx.restore(); return; }
  const prog = h.fuse > 0 ? 1 - h.fuse / (h.maxFuse || 1) : 1, warn = h.fuse > 0;
  ctx.save();
  if (h.type === 'circle') {
    if (warn) { ctx.fillStyle = A.alpha(red, .12); ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); ctx.fillStyle = A.alpha(red, .28); ctx.beginPath(); ctx.arc(h.x, h.y, h.r * prog, 0, TAU); ctx.fill(); ctx.strokeStyle = A.alpha(red, .9); ctx.lineWidth = 2.5; ctx.setLineDash([10, 6]); ctx.lineDashOffset = -t * 30; ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.stroke(); ctx.setLineDash([]);
      if (h.shell) { const sx = h.shell.x + (h.x - h.shell.x) * prog, sy = h.shell.y + (h.y - h.shell.y) * prog - Math.sin(prog * Math.PI) * 200; A.drawGlow(ctx, sx, sy, 22, red, .9); ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(sx, sy, 7, 0, TAU); ctx.fill(); ctx.fillStyle = '#ffd0b0'; ctx.beginPath(); ctx.arc(sx, sy, 4, 0, TAU); ctx.fill(); }
      if (h.src === 'anvil') { const ay = TOP + (h.y - 20 - TOP) * prog * prog; A.drawGlow(ctx, h.x, ay, 34, '#ff8a3a', .5); A.gem(ctx, h.x, ay, [[h.x - 26, ay + 12], [h.x - 18, ay - 4], [h.x - 30, ay - 14], [h.x + 30, ay - 14], [h.x + 18, ay - 4], [h.x + 26, ay + 12]], '#4a3a36', { lw: 2.5 }); }
      if (h.src === 'meteor') { const my = h.y - 400 * (1 - prog); A.drawGlow(ctx, h.x + (1 - prog) * 120, my, 40, '#ffb040', .9); ctx.fillStyle = '#fff0c0'; ctx.beginPath(); ctx.arc(h.x + (1 - prog) * 120, my, 9, 0, TAU); ctx.fill(); }
    } else { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = A.alpha(red, .55); ctx.beginPath(); ctx.arc(h.x, h.y, h.r, 0, TAU); ctx.fill(); if (h.src === 'roots') { ctx.globalCompositeOperation = 'source-over'; for (let i = -2; i <= 2; i++) A.gem(ctx, h.x + i * 18, h.y - 20, [[h.x + i * 18 - 8, h.y], [h.x + i * 18, h.y - 50 + Math.abs(i) * 10], [h.x + i * 18 + 8, h.y]], '#7a4ab0', { lw: 2 }); } }
  } else if (h.type === 'column') {
    const x0 = h.x - h.w / 2;
    if (warn) { ctx.fillStyle = A.alpha(red, .1); ctx.fillRect(x0, TOP, h.w, FLOOR - TOP); ctx.fillStyle = A.alpha(red, .22); const hh = (FLOOR - TOP) * prog; if (h.src === 'geyser' || h.src === 'grave') ctx.fillRect(x0, FLOOR - hh, h.w, hh); else ctx.fillRect(x0, TOP, h.w, hh); ctx.strokeStyle = A.alpha(red, .85); ctx.lineWidth = 2; ctx.setLineDash([12, 8]); ctx.strokeRect(x0, TOP, h.w, FLOOR - TOP); ctx.setLineDash([]); }
    else { ctx.globalCompositeOperation = 'lighter'; const gr = ctx.createLinearGradient(x0, 0, x0 + h.w, 0); gr.addColorStop(0, A.alpha(red, 0)); gr.addColorStop(.5, A.alpha(red, .75)); gr.addColorStop(1, A.alpha(red, 0)); ctx.fillStyle = gr; ctx.fillRect(x0, TOP, h.w, FLOOR - TOP);
      if (h.src === 'bones') { ctx.globalCompositeOperation = 'source-over'; for (let i = 0; i < 4; i++) { const by = TOP + ((t * 900 + i * 140) % (FLOOR - TOP)); ctx.fillStyle = '#efe2c6'; ctx.fillRect(h.x - 3 + (i % 2 ? 10 : -10), by, 6, 22); ctx.strokeStyle = OUT; ctx.lineWidth = 1.5; ctx.strokeRect(h.x - 3 + (i % 2 ? 10 : -10), by, 6, 22); } } }
  } else if (h.type === 'band') {
    if (warn) { ctx.fillStyle = A.alpha(red, .1); ctx.fillRect(LEFT, h.y0, RIGHT - LEFT, h.y1 - h.y0); const ly = h.y1 - (h.y1 - h.y0) * prog; ctx.strokeStyle = A.alpha(red, .9); ctx.lineWidth = 3; ctx.setLineDash([16, 10]); ctx.lineDashOffset = -t * 40; ctx.beginPath(); ctx.moveTo(LEFT, h.y0); ctx.lineTo(RIGHT, h.y0); ctx.stroke(); ctx.setLineDash([]); ctx.fillStyle = A.alpha(red, .25); ctx.fillRect(LEFT, ly, RIGHT - LEFT, h.y1 - ly); }
    else { ctx.globalAlpha = .75; const gr = ctx.createLinearGradient(0, h.y0, 0, h.y1), slag = h.src === 'slag'; gr.addColorStop(0, slag ? '#fff0b0' : '#c8fff6'); gr.addColorStop(.2, slag ? '#ff7a2a' : '#3fc8c0'); gr.addColorStop(1, slag ? '#5a1008' : '#0a3a44'); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(LEFT, h.y1); for (let x = LEFT; x <= RIGHT; x += 16) ctx.lineTo(x, h.y0 + Math.sin(t * 8 + x * .05) * 8); ctx.lineTo(RIGHT, h.y1); ctx.fill(); }
  } else if (h.type === 'beam') {
    const x1 = h.x + Math.cos(h.a) * h.len, y1 = h.y + Math.sin(h.a) * h.len;
    if (warn) { ctx.strokeStyle = A.alpha(red, .25 + .6 * prog); ctx.lineWidth = 1.5 + prog * 2; ctx.setLineDash([14, 8]); ctx.lineDashOffset = -t * 60; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(x1, y1); ctx.stroke(); ctx.setLineDash([]); }
    else { ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round'; ctx.strokeStyle = A.alpha(red, .5); ctx.lineWidth = h.w * 1.8; ctx.beginPath(); ctx.moveTo(h.x, h.y); ctx.lineTo(x1, y1); ctx.stroke(); ctx.strokeStyle = A.alpha('#fff0e0', .95); ctx.lineWidth = h.w * .45; ctx.stroke(); }
  }
  ctx.restore();
}
function drawEnemyTells(e, t) {
  if (e.dead || e.isBoss) return;
  const p = e.def.atk.p;
  if (e.tele > 0 && e.aim != null && (p === 'lance' || p === 'beam' || p === 'dive')) { const len = p === 'dive' ? 640 : 1500; ctx.save(); ctx.strokeStyle = A.alpha('#ff3a4a', .2 + .7 * e.tele); ctx.lineWidth = p === 'beam' ? 1 + e.tele * 3 : 1.5; ctx.setLineDash([10, 7]); ctx.lineDashOffset = -t * 50; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x + Math.cos(e.aim) * len, e.y + Math.sin(e.aim) * len); ctx.stroke(); ctx.restore(); }
  if (e.blink && e.tele > 0) { ctx.save(); ctx.strokeStyle = A.alpha(e.def.pal[0], .4 + .5 * e.tele); ctx.lineWidth = 2; ctx.setLineDash([5, 5]); ctx.beginPath(); ctx.arc(e.blink.x, e.blink.y, e.r + 8 - e.tele * 6, 0, TAU); ctx.stroke(); ctx.restore(); }
  if (e.healTarget && !e.healTarget.dead) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.strokeStyle = A.alpha('#9fffd0', .6 + .3 * Math.sin(t * 12)); ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.quadraticCurveTo((e.x + e.healTarget.x) / 2, Math.min(e.y, e.healTarget.y) - 60, e.healTarget.x, e.healTarget.y); ctx.stroke(); ctx.restore(); }
  if (e.kind === 'quarry' && e.fleeMax) { const f = Math.max(0, e.flee / e.fleeMax); ctx.save(); ctx.strokeStyle = A.alpha(f < .3 ? '#ff6a4a' : '#ffd84a', .9); ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(e.x, e.y, e.r + 10, -Math.PI / 2, -Math.PI / 2 + f * TAU); ctx.stroke(); ctx.restore(); }
  if (e.champion) { ctx.font = '700 12px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffb84d'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.strokeText('CHAMPION', e.x, e.y - e.r - 34); ctx.fillText('CHAMPION', e.x, e.y - e.r - 34); }
  if (e.elite && e.trait) { ctx.font = '700 10px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#ffcf5a'; ctx.strokeStyle = OUT; ctx.lineWidth = 3; const txt = (e.trait2 ? e.trait + ' · ' + e.trait2 : e.trait).toUpperCase(); ctx.strokeText(txt, e.x, e.y + e.r + 16); ctx.fillText(txt, e.x, e.y + e.r + 16); }
}
function drawPB(b, t) {
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  const sp = Math.hypot(b.vx, b.vy), a = Math.atan2(b.vy, b.vx);
  if (sp > 900) { ctx.strokeStyle = A.alpha(b.color, .5); ctx.lineWidth = b.r * 1.4; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x, b.y); ctx.lineTo(b.x - Math.cos(a) * 28, b.y - Math.sin(a) * 28); ctx.stroke(); }
  A.drawGlow(ctx, b.x, b.y, b.r * 4.5, b.color, .75); ctx.restore();
  if (b.ret || b.wid === 'saw' || b.wid === 'sling') { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(b.spin || t * 10); A.gem(ctx, 0, 0, A.ngon(0, 0, b.r * 1.3, b.wid === 'sling' ? 5 : 6), b.color, { lw: 2 }); if (b.ret) { ctx.strokeStyle = b.color; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, b.r * 1.6, 0, Math.PI); ctx.stroke(); } ctx.restore(); return; }
  if (b.lob) { A.gem(ctx, b.x, b.y, [[b.x - 6, b.y + 5], [b.x - 4, b.y - 4], [b.x, b.y - 7], [b.x + 4, b.y - 4], [b.x + 6, b.y + 5]], b.color, { lw: 2 }); return; }
  ctx.fillStyle = '#fffdf2'; ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * (sp > 900 ? 1.6 : 1), b.r * .75, a, 0, TAU); ctx.fill();
}
function drawEB(b, t) {
  const k = b.kind;
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; A.drawGlow(ctx, b.x, b.y, b.r * 4, b.color, .55); ctx.restore();
  if (k === 'bolt') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); ctx.fillStyle = OUT; ctx.beginPath(); ctx.ellipse(0, 0, 14, 5.5, 0, 0, TAU); ctx.fill(); ctx.fillStyle = b.color; ctx.beginPath(); ctx.ellipse(0, 0, 11, 3.4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(3, 0, 5, 1.6, 0, 0, TAU); ctx.fill(); ctx.restore(); return; }
  if (k === 'bubble') { ctx.lineWidth = 3; ctx.strokeStyle = OUT; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 1, 0, TAU); ctx.stroke(); ctx.lineWidth = 2.5; ctx.strokeStyle = b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r - .5, 0, TAU); ctx.stroke(); ctx.fillStyle = A.alpha(b.color, .25); ctx.fill(); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(b.x - b.r * .35, b.y - b.r * .35, b.r * .22, 0, TAU); ctx.fill(); return; }
  if (k === 'gear') { ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(t * 8); ctx.fillStyle = OUT; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = (b.r + 2) * (i % 2 ? .78 : 1.05); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); ctx.fillStyle = b.color; ctx.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, rr = b.r * (i % 2 ? .72 : .95); ctx.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } ctx.fill(); ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(0, 0, b.r * .3, 0, TAU); ctx.fill(); ctx.restore(); return; }
  if (k === 'petal') { const a = Math.atan2(b.vy, b.vx); ctx.save(); ctx.translate(b.x, b.y); ctx.rotate(a); A.gem(ctx, 0, 0, [[-b.r * 1.3, 0], [0, -b.r * .7], [b.r * 1.3, 0], [0, b.r * .7]], '#d08aff', { lw: 2.5 }); ctx.restore(); return; }
  ctx.fillStyle = OUT; ctx.beginPath(); ctx.arc(b.x, b.y, b.r + 2, 0, TAU); ctx.fill();
  ctx.fillStyle = k === 'spore' ? '#e070ff' : k === 'fire' ? '#ff7a2a' : k === 'wisp' ? '#ff6ab0' : b.color; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, TAU); ctx.fill();
  ctx.fillStyle = '#fff6fa'; ctx.beginPath(); ctx.arc(b.x, b.y, b.r * .45, 0, TAU); ctx.fill();
}
function drawPlayerKit(t) {
  const p = G.player, run = G.run, biome = UC.BIOMES[G.room.biome], ch = UC.CHAR[run.char];
  if (p.dead) return;
  // Grapple chain.
  const anchor = p.grapple || p.hang;
  if (anchor) { const ax = anchor.x, ay = anchor.y + 6, dx = p.x - ax, dy = p.y - ay, len = Math.hypot(dx, dy), n = Math.max(2, Math.floor(len / 9)); ctx.save(); ctx.strokeStyle = OUT; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(p.x, p.y - 6); ctx.stroke(); for (let i = 0; i < n; i++) { const k = i / n, x = ax + dx * k, y = ay + dy * k; ctx.fillStyle = i % 2 ? biome.trim : A.shade(biome.trim, 1.3); ctx.beginPath(); ctx.ellipse(x, y, 3.2, 2, Math.atan2(dy, dx) + (i % 2 ? Math.PI / 2 : 0), 0, TAU); ctx.fill(); } ctx.restore(); }
  // Orbiting weapons.
  for (const w of run.weapons) {
    const b = UC.WEAPON[w.id]; if (b.mode !== 'orbit') continue; const ws = G.wstats(w);
    for (let i = 0; i < ws.count; i++) { const a = (w.orbA || 0) + i / ws.count * TAU, ox = p.x + Math.cos(a) * ws.radius, oy = p.y + Math.sin(a) * ws.radius * .85;
      if (w.id === 'censer') { ctx.strokeStyle = A.alpha('#c9a25b', .7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(ox, oy); ctx.stroke(); A.drawGlow(ctx, ox, oy, 26, '#ffcf6e', .7); A.gem(ctx, ox, oy, A.ngon(ox, oy, 9, 6, t * 3), '#ffcf6e', { lw: 2 }); }
      else { ctx.save(); ctx.translate(ox, oy); ctx.rotate(a + Math.PI / 2); A.drawGlow(ctx, 0, 0, 26, '#fff0c8', .6); A.gem(ctx, 0, 0, [[0, -15], [5, 0], [0, 12], [-5, 0]], '#fff0c8', { lw: 2 }); ctx.restore(); } }
  }
  if (G.wispPos) { A.drawGlow(ctx, G.wispPos.x, G.wispPos.y, 26, '#bfe8ff', .9); ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.arc(G.wispPos.x, G.wispPos.y, 4, 0, TAU); ctx.fill(); }
  if (G.room.wardReady) { ctx.strokeStyle = A.alpha('#9fe8ff', .35 + .2 * Math.sin(t * 4)); ctx.lineWidth = 2; ctx.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU + t * .5; ctx.lineTo(p.x + Math.cos(a) * 27, p.y + Math.sin(a) * 27); } ctx.closePath(); ctx.stroke(); }
  A.drawHooded(ctx, p, t, ch);
}
function flickPreview(t) {
  const d = G.drag, p = G.player; if (!d || !p || p.dead) return;
  const dx = d.end.x - d.start.x, dy = d.end.y - d.start.y, len = Math.hypot(dx, dy); if (len < 14) return;
  const free = p.grounded || p.hold > 0 || p.wet, ok = free || p.flicks > 0, col = ok ? '#fff4d0' : '#ff6a6a';
  ctx.save(); ctx.strokeStyle = A.alpha(col, .45); ctx.lineWidth = 2; ctx.setLineDash([4, 6]); ctx.beginPath(); ctx.moveTo(d.start.x, d.start.y); ctx.lineTo(d.end.x, d.end.y); ctx.stroke(); ctx.setLineDash([]);
  ctx.fillStyle = A.alpha(col, .6); ctx.beginPath(); ctx.arc(d.start.x, d.start.y, 5, 0, TAU); ctx.fill();
  if (G.settings.preview && ok) { const v = G.flickVelocity(dx, dy), pts = G.simulateArc(v.vx, v.vy); pts.forEach((q, i) => { ctx.fillStyle = A.alpha(col, .85 * (1 - i / pts.length)); ctx.beginPath(); ctx.arc(q[0], q[1], 3.2 - i / pts.length * 2, 0, TAU); ctx.fill(); }); }
  if (!ok) { ctx.font = '700 13px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.fillStyle = col; ctx.fillText('No flicks left. Land or grab a lantern.', p.x, p.y - 40); }
  ctx.restore();
}
function hintBox(x, y, text, t) {
  ctx.save(); ctx.font = '700 15px Cinzel, Georgia, serif'; const w = ctx.measureText(text).width + 28, bob = Math.sin(t * 3) * 4;
  x = clamp(x, LEFT + w / 2 + 6, RIGHT - w / 2 - 6); y += bob;
  ctx.fillStyle = 'rgba(16,10,12,.88)'; ctx.strokeStyle = '#d9b25f'; ctx.lineWidth = 2; ctx.beginPath(); ctx.roundRect(x - w / 2, y - 18, w, 34, 4); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#fff2d0'; ctx.textAlign = 'center'; ctx.fillText(text, x, y + 5); ctx.restore();
}
function drawTutorial(t) {
  const step = UC.Run.tutorial(); if (!step || G.room.node.type !== 'entry') return;
  const p = G.player;
  if (step === 1) { const a = G.room.anchors.slice().sort((a, b) => Math.hypot(a.x - p.x - 260, a.y - 260) - Math.hypot(b.x - p.x - 260, b.y - 260))[0]; if (a) { hintBox(a.x, a.y - 52, 'Click a lantern to grapple to it', t); ctx.strokeStyle = A.alpha('#fff2d0', .7 + .3 * Math.sin(t * 6)); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(a.x, a.y - 2, 26 + Math.sin(t * 6) * 3, 0, TAU); ctx.stroke(); } }
  else if (step === 2) hintBox(p.x + 40, p.y - 70, 'Now drag anywhere, then release to flick', t);
  else if (step === 3 && G.doors[0]) hintBox(G.doors[0].x, FLOOR - 230, 'Click the door to start your descent', t);
}

// ------------------------------------------------------------ World frame
function drawWorld(dt) {
  const t = G.time, room = G.room, biome = UC.BIOMES[room.biome], run = G.run, p = G.player;
  const sh = G.shake > .3 ? G.shake : 0, sx = (Math.random() - .5) * sh, sy = (Math.random() - .5) * sh;
  ctx.save(); ctx.translate(sx, sy);
  ctx.drawImage(room.bg, 0, 0);
  biomeDynamic(room, biome, t); shafts(room, t); dust(G.dust, t, dt, biome.light);
  for (const pl of room.platforms) A.drawPlatform(ctx, pl, biome, t);
  for (const d of G.doors) { const hover = G.mouse && Math.abs(G.mouse.x - d.x) < 52 && G.mouse.y > FLOOR - 220 && G.mouse.y < FLOOR + 10; A.drawDoor(ctx, d, t, biome, hover && d.rise > .6); }
  for (const pr of G.props) A.drawProp(ctx, pr, t, biome);
  for (const c of G.chests) A.drawChest(ctx, c, t);
  drawStaticHazards(room, t);
  const hov = !G.drag && G.mouse && !G.panel ? G.nearestAnchor(G.mouse, 110) : null;
  for (const a of room.anchors) A.drawAnchor(ctx, a, biome, t, { hover: a === hov, dim: room.mod === 'blackout', heal: room.mod === 'hallowed' && (a.healCd || 0) < t });
  for (const h of G.hazards) if (h.fuse > 0 || h.type === 'column' || h.type === 'band') drawHazard(h, t);
  // Lighting.
  const darkness = clamp(biome.darkness + (run.s?.dark || 0) + (room.mod === 'blackout' ? .26 : 0) + (G.enemies.some(e => e.bossId === 'saint' && e.phase === 3) ? .15 : 0), 0, .88);
  const dc = A.rgb(biome.dark);
  lctx.globalCompositeOperation = 'source-over'; lctx.globalAlpha = 1; lctx.clearRect(0, 0, light.width, light.height); lctx.fillStyle = `rgba(${dc[0]},${dc[1]},${dc[2]},${darkness})`; lctx.fillRect(0, 0, light.width, light.height);
  lctx.globalCompositeOperation = 'destination-out';
  if (p && !p.dead) lightAt(p.x, p.y, room.mod === 'blackout' ? 300 : 380, 1);
  for (const w of room.windows || []) lightAt(w.cx, w.cy, w.w * 1.9, .6);
  for (const a of room.anchors) lightAt(a.x, a.y, room.mod === 'blackout' ? 100 : 150, .7);
  for (const e of G.enemies) if (!e.dead) lightAt(e.x, e.y, e.isBoss ? 340 : e.r * 7, e.isBoss ? .9 : .65);
  let n = 0; for (const b of G.eb) { if (n++ > 90) break; lightAt(b.x, b.y, 60, .6); }
  for (const c of G.chests) lightAt(c.x, c.y - 30, 240, .9);
  for (const d of G.doors) lightAt(d.x, FLOOR - 80, 260 * d.rise, .9);
  for (const pr of G.props) lightAt(pr.x, FLOOR - 80, pr.kind === 'campfire' ? 520 : 300, .9);
  for (const r of G.rings) lightAt(r.x, r.y, r.r * 3, r.life / r.maxLife);
  for (const l of room.lava) lightAt((l.x0 + l.x1) / 2, FLOOR, (l.x1 - l.x0) * 2, .9);
  for (const h of G.hazards) if (h.type === 'circle' && h.fuse <= 0) lightAt(h.x, h.y, h.r * 3, 1);
  lightAt(W / 2, FLOOR + 40, 900, .15);
  ctx.drawImage(light, -12, -12, W + 24, H + 24);
  for (const e of G.enemies) drawEnemyTells(e, t);
  // Pickups.
  for (const c of G.pickups) { if (c.kind === 'scrap') { A.drawGlow(ctx, c.x, c.y, 14, '#ffd27a', .55); A.gem(ctx, c.x, c.y, [[c.x, c.y - 6], [c.x + 4 * Math.cos(c.rot), c.y], [c.x, c.y + 6], [c.x - 4 * Math.cos(c.rot), c.y]], '#ffd27a', { lw: 1.5, inner: false }); } else { A.drawGlow(ctx, c.x, c.y, 22, '#ff6a8a', .6); ctx.fillStyle = '#ff6a8a'; ctx.strokeStyle = OUT; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(c.x, c.y + 7); ctx.bezierCurveTo(c.x - 12, c.y - 2, c.x - 6, c.y - 11, c.x, c.y - 4); ctx.bezierCurveTo(c.x + 6, c.y - 11, c.x + 12, c.y - 2, c.x, c.y + 7); ctx.fill(); ctx.stroke(); } }
  // Enemies & wardens.
  for (const e of G.enemies) {
    if (e.dead) continue;
    if (e.isBoss) { if (e.submerged) continue; if (e.bossId === 'rival') { A.drawGlow(ctx, e.x, e.y, 60, '#5aa8ff', .4 + (e.tele || 0) * .4); A.drawHooded(ctx, { ...e, face: e.face, invuln: 0, squash: 0, air: e.state !== 'recover' }, t, { cloak: '#5a8fe0', trim: '#c8e0ff', eye: '#ffffff', lamp: '#9fd0ff' }); if (e.target && e.state === 'zip') { ctx.strokeStyle = '#7fb8ff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(e.target.x, e.target.y + 6); ctx.lineTo(e.x, e.y); ctx.stroke(); } if (e.flash > .05) { ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.beginPath(); ctx.arc(e.x, e.y, e.r * 1.2, 0, TAU); ctx.fill(); } }
      else { if (e.intro && G.bossIntro > 0) ctx.globalAlpha = clamp(1.4 - G.bossIntro / 2.6 * 1.2, .15, 1); A.drawBoss(ctx, e, t); ctx.globalAlpha = 1; } }
    else { A.drawGlow(ctx, e.x, e.y, e.r * 3.2, e.def.pal[0], .28); A.drawEnemy(ctx, e, t); }
  }
  drawPlayerKit(t);
  // Active hazards over the actors.
  for (const h of G.hazards) if (!(h.fuse > 0) && h.type !== 'column' && h.type !== 'band') drawHazard(h, t);
  drawWater(room, t);
  // Shards of glass.
  for (const s of G.shards) { const a = Math.min(1, s.life / .5); ctx.save(); ctx.globalAlpha = a; ctx.translate(s.x, s.y); ctx.rotate(s.rot); ctx.fillStyle = s.color; ctx.strokeStyle = OUT; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(s.pts[0][0], s.pts[0][1]); ctx.lineTo(s.pts[1][0], s.pts[1][1]); ctx.lineTo(s.pts[2][0], s.pts[2][1]); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.fillStyle = 'rgba(255,255,255,.35)'; ctx.beginPath(); ctx.moveTo(s.pts[0][0], s.pts[0][1]); ctx.lineTo((s.pts[0][0] + s.pts[1][0]) / 2, (s.pts[0][1] + s.pts[1][1]) / 2); ctx.lineTo((s.pts[0][0] + s.pts[2][0]) / 2, (s.pts[0][1] + s.pts[2][1]) / 2); ctx.fill(); ctx.restore(); }
  // Additive layer above the dark: bullets, sparks, glows stay readable.
  for (const b of G.pb) drawPB(b, t);
  for (const b of G.eb) drawEB(b, t);
  for (const c of G.chests) if (!c.opened) A.drawGlow(ctx, c.x, c.y - 18, 80 + Math.sin(t * 3) * 8, c.kind === 'elite' || c.kind === 'rival' || c.kind === 'premium' ? '#d8a8ff' : '#ffd27a', .5);
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  for (const q of G.particles) { const a = clamp(q.life / q.max, 0, 1); if (q.glow) A.drawGlow(ctx, q.x, q.y, q.r * 2.5, q.color, a); else { ctx.globalAlpha = a; ctx.fillStyle = q.color; ctx.fillRect(q.x - q.r / 2, q.y - q.r / 2, q.r, q.r); ctx.globalAlpha = 1; } }
  for (const r of G.rings) { ctx.strokeStyle = A.alpha(r.color, clamp(r.life / r.maxLife, 0, 1)); ctx.lineWidth = r.w * (r.life / r.maxLife) + 1; ctx.beginPath(); ctx.arc(r.x, r.y, r.r, 0, TAU); ctx.stroke(); }
  for (const b of G.bolts) { ctx.strokeStyle = A.alpha(b.color, b.life / .16); ctx.lineWidth = 3; ctx.beginPath(); b.pts.forEach((q, i) => i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1])); ctx.stroke(); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 1.2; ctx.stroke(); }
  ctx.restore();
  // World text.
  for (const c of G.chests) if (!c.opened && c.drop >= 0) { ctx.font = '700 13px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.strokeText(c.label, c.x, c.y - 64); ctx.fillStyle = A.alpha('#fff4d0', .75 + .25 * Math.sin(t * 5)); ctx.fillText(c.label, c.x, c.y - 64); }
  for (const pr of G.props) if (!pr.used || pr.kind === 'merchant') { ctx.font = '700 13px Cinzel, Georgia, serif'; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = OUT; const y = FLOOR - (pr.kind === 'merchant' ? 78 : 176); ctx.strokeText(pr.label, pr.x, y); ctx.fillStyle = A.alpha('#fff4d0', .75 + .25 * Math.sin(t * 5)); ctx.fillText(pr.label, pr.x, y); }
  if (G.settings.numbers) for (const tx of G.texts) { const a = clamp(tx.life / tx.max * 1.6, 0, 1); ctx.globalAlpha = a; ctx.font = `700 ${tx.size}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; ctx.lineWidth = 4; ctx.strokeStyle = OUT; ctx.strokeText(tx.text, tx.x, tx.y); ctx.fillStyle = tx.color; ctx.fillText(tx.text, tx.x, tx.y); ctx.globalAlpha = 1; }
  else for (const tx of G.texts) if (/[A-Z]{3}/.test(tx.text)) { ctx.globalAlpha = clamp(tx.life / tx.max * 1.6, 0, 1); ctx.font = `700 ${tx.size}px Cinzel, Georgia, serif`; ctx.textAlign = 'center'; ctx.fillStyle = tx.color; ctx.fillText(tx.text, tx.x, tx.y); ctx.globalAlpha = 1; }
  flickPreview(t); drawTutorial(t);
  ctx.restore();
  // Screen effects.
  if (G.bossIntro > 0) { const k = clamp(Math.min(G.bossIntro, 2.6 - G.bossIntro) * 2, 0, 1) * 64; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, k); ctx.fillRect(0, H - k, W, k); }
  if (run.hp < run.maxHp * .3 && !run.over) { const pulse = .25 + .15 * Math.sin(t * 6); const v = ctx.createRadialGradient(W / 2, H / 2, 300, W / 2, H / 2, 760); v.addColorStop(0, 'rgba(120,0,10,0)'); v.addColorStop(1, `rgba(140,0,16,${pulse})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  if (G.hurtFlash > 0 && G.settings.flashes) { ctx.fillStyle = `rgba(200,20,30,${G.hurtFlash * .35})`; ctx.fillRect(0, 0, W, H); }
  if (G.healGlow > 0) { const v = ctx.createRadialGradient(W / 2, H / 2, 380, W / 2, H / 2, 760); v.addColorStop(0, 'rgba(60,255,140,0)'); v.addColorStop(1, `rgba(60,255,140,${G.healGlow * .3})`); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H); }
  if (G.flash > 0 && G.settings.flashes) { ctx.fillStyle = A.alpha(G.flashColor, Math.min(.7, G.flash)); ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------ Menu scene
function buildMenu(biomeId) { menuRoom = { biome: biomeId, seed: (Math.random() * 1e9) | 0, node: { type: 'boss' }, platforms: [], anchors: [], spikes: [], lava: [], pads: [], water: false }; menuRoom.bg = A.buildBackground(menuRoom); menuRoom.slant = 120; menuDust = []; }
function drawMenu(dt) {
  if (!menuRoom) buildMenu(G.menuBiome || 'narthex');
  const t = G.time, biome = UC.BIOMES[menuRoom.biome];
  ctx.drawImage(menuRoom.bg, 0, 0); biomeDynamic(menuRoom, biome, t); shafts(menuRoom, t, 1.3); dust(menuDust, t, dt, biome.light);
  // A pilgrim hangs from a lantern, swaying.
  const ax = 1010, ay = 200, sw = Math.sin(t * 1.1) * .22, px = ax + Math.sin(sw) * 120, py = ay + Math.cos(sw) * 120;
  ctx.strokeStyle = OUT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(ax, TOP); ctx.lineTo(ax, ay); ctx.stroke();
  ctx.strokeStyle = biome.trim; ctx.lineWidth = 2.5; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(px, py - 8); ctx.stroke(); ctx.setLineDash([]);
  A.drawAnchor(ctx, { x: ax, y: ay }, biome, t, {});
  const ch = UC.CHAR[G.meta.lastChar] || UC.CHAR.lampwright;
  A.drawHooded(ctx, { x: px, y: py, r: 18, face: Math.cos(t * 1.1) > 0 ? 1 : -1, tilt: -sw * .6, air: true, squash: 0 }, t, ch);
  for (const [x, y] of [[230, 260], [420, 160], [860, 340]]) A.drawAnchor(ctx, { x, y }, biome, t, {});
  // Darken edges for the title.
  const v = ctx.createLinearGradient(0, 0, W * .62, 0); v.addColorStop(0, 'rgba(6,3,4,.82)'); v.addColorStop(1, 'rgba(6,3,4,0)'); ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.globalCompositeOperation = 'lighter'; for (const q of G.particles) { const a = clamp(q.life / q.max, 0, 1); A.drawGlow(ctx, q.x, q.y, q.r * 2.5, q.color, a); } ctx.restore();
  for (const q of G.particles) { q.life -= dt; q.x += q.vx * dt; q.y += q.vy * dt; } G.particles = G.particles.filter(q => q.life > 0);
  if (biome.id !== 'ember' && Math.random() < .2) G.particles.push({ x: Math.random() * W, y: FLOOR, vx: (Math.random() - .5) * 20, vy: -40 - Math.random() * 40, life: 3, max: 3, color: biome.light, r: 1.4, glow: true });
}
UC.Render = {
  frame(dt) { if (G.mode === 'run' && G.room && G.player) drawWorld(dt); else drawMenu(dt); },
  newMenu(biomeId) { buildMenu(biomeId); }
};
})();
