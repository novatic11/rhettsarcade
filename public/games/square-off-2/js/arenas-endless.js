/* Square Off 2 — Endless-only arenas: twelve stages that only appear in Endless runs.
   A new one is picked at random every 2 rounds, never the same one twice in a row. */
'use strict';
(function () {
  const P = SO.PAL, M = SO.M, A = SO.ARENA, art = SO.art, ARENAS = SO.ARENAS;
  const W0 = 1280, FLOOR = A.B - 16;

  /* ---------- picking ---------- */
  SO.ENDLESS_ARENA_ORDER = ['neon', 'caldera', 'glacier', 'ruins', 'orbit', 'dunes', 'clocktower', 'pixel', 'trench', 'thunder', 'rooftop', 'gallery'];
  const baseArenaForRound = SO.arenaForRound;
  SO.endlessArenaFor = function (round, seed) {
    const block = Math.floor((round - 1) / 2); let prev = null, id = null;
    for (let b = 0; b <= block; b++) {
      const rng = SO.RNG(((seed | 0) ^ SO.hash('endless-arena:' + b)) >>> 0);
      const pool = SO.ENDLESS_ARENA_ORDER.filter(k => k !== prev); id = rng.pick(pool); prev = id;
    }
    return id;
  };
  SO.arenaForRound = (round, mode, seed) => {
    if (mode !== 'endless') return baseArenaForRound(round, mode);
    return { id: SO.endlessArenaFor(round, seed || 0), hazards: round > 10 || (round - 1) % 2 === 1, mechanics: true };
  };

  /* ---------- painting helpers ---------- */
  const lin = (g, y0, y1, cols) => { const gr = g.createLinearGradient(0, y0, 0, y1); cols.forEach((c, i) => gr.addColorStop(i / (cols.length - 1), c)); return gr; };
  const sky = (g, w, h, cols) => { g.fillStyle = lin(g, 0, h, cols); g.fillRect(0, 0, w, h); };
  const seeded = seed => { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  const glow = (g, x, y, r, col, a) => { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, col.replace('A', a)); gr.addColorStop(1, col.replace('A', 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
  const floorSlab = (g, w, top, deep, line) => { g.fillStyle = lin(g, FLOOR, SO.H, [top, deep]); g.fillRect(0, FLOOR, w, SO.H - FLOOR); g.fillStyle = line || P.ink; g.fillRect(0, FLOOR, w, 4); };
  const plank = (ctx, p, fill, off, lw = 3, r = 3) => art.inkRect(ctx, p.x, p.y, p.w, 16, r, fill, lw, off);
  const ghostFx = (ctx, p, draw) => { if (p.ghost) { ctx.save(); ctx.globalAlpha = 0.18; ctx.setLineDash([6, 6]); ctx.strokeStyle = P.cream; ctx.lineWidth = 2; ctx.strokeRect(p.x, p.y, p.w, 16); ctx.restore(); return; } if (p.warn) { ctx.save(); ctx.globalAlpha = 0.45 + 0.45 * Math.sin(p.warn * 40); draw(); ctx.restore(); return; } draw(); };

  /* ---------- generic hazards ---------- */
  SO.makeColumnStrike = function (W, o) {
    const n = o.n || 1, w = o.w || 80, xs = [M.clamp(W.player.x + M.rand(-50, 50), A.L + w / 2, A.R - w / 2)];
    let tries = 0; while (xs.length < n && tries++ < 50) { const x = M.rand(A.L + w, A.R - w); if (xs.every(q => Math.abs(q - x) > w * 2.6)) xs.push(x); }
    const warn = o.warn || 1.35, live = o.live || 0.45;
    return {
      phase: 'warn', t: 0,
      update(dt) {
        this.t += dt; if (this.t < warn) { this.phase = 'warn'; return; } this.phase = 'live';
        if (!this.fired) { this.fired = true; W.sfx(o.sfx || 'laser', 0.6); W.shake(o.shake || 5); if (o.word) W.word(o.word, xs[0], A.T + 70, 'small'); }
        if (this.t < warn + live) for (const x of xs) W.hitPlayerRect(x, (A.T + A.B) / 2, w / 2 - 6, (A.B - A.T) / 2, o.dmg || 14, 'hazard');
        if (this.t > warn + live + 0.3) this.dead = true;
      },
      draw(ctx) {
        for (const x of xs) {
          if (this.phase === 'warn') { ctx.save(); ctx.globalAlpha = 0.18 + 0.18 * Math.sin(this.t * 22); art.hazardRect(ctx, x - w / 2, A.T, w, A.B - A.T); ctx.restore(); if (o.label) art.text(ctx, o.label, x, A.B - 30, 18, P.warn, 'center', 5); if (o.pre) o.pre(ctx, x, this.t / warn); }
          else { const k = this.t < warn + live ? 1 : Math.max(0, 1 - (this.t - warn - live) / 0.3); o.drawBeam(ctx, x, w, k, this.t); }
        }
      }
    };
  };
  SO.makeRowStrike = function (W, o) {
    const hh = o.h || 70, y = M.clamp(W.player.y + M.rand(-30, 30), A.T + hh / 2 + 10, A.B - hh / 2 - 6);
    const warn = o.warn || 1.5, live = o.live || 0.45;
    return {
      phase: 'warn', t: 0,
      update(dt) {
        this.t += dt; if (this.t < warn) { this.phase = 'warn'; return; } this.phase = 'live';
        if (!this.fired) { this.fired = true; W.sfx(o.sfx || 'laser', 0.6); W.shake(4); if (o.word) W.word(o.word, 640, y - 50, 'small'); }
        if (this.t < warn + live) W.hitPlayerRect(640, y, (A.R - A.L) / 2, hh / 2 - 6, o.dmg || 14, 'hazard');
        if (this.t > warn + live + 0.3) this.dead = true;
      },
      draw(ctx) {
        if (this.phase === 'warn') { ctx.save(); ctx.globalAlpha = 0.18 + 0.18 * Math.sin(this.t * 22); art.hazardRect(ctx, A.L, y - hh / 2, A.R - A.L, hh); ctx.restore(); if (o.label) { art.text(ctx, o.label, A.L + 90, y, 18, P.warn, 'center', 5); art.text(ctx, o.label, A.R - 90, y, 18, P.warn, 'center', 5); } return; }
        const k = this.t < warn + live ? 1 : Math.max(0, 1 - (this.t - warn - live) / 0.3); o.drawBeam(ctx, y, hh, k, this.t);
      }
    };
  };
  SO.makeFalling = function (W, o) {
    const n = o.n || 3, xs = [M.clamp(W.player.x + M.rand(-40, 40), A.L + 40, A.R - 40)];
    let tries = 0; while (xs.length < n && tries++ < 50) { const x = M.rand(A.L + 40, A.R - 40); if (xs.every(q => Math.abs(q - x) > 150)) xs.push(x); }
    const warn = o.warn || 1.3, r = o.r || 20;
    return {
      phase: 'warn', t: 0, items: xs.map((x, i) => ({ x, y: A.T - 40 - i * 30, vx: o.drift ? M.rand(-1, 1) * o.drift : 0, done: false, rot: M.rand(0, 6) })),
      update(dt) {
        this.t += dt; if (this.t < warn) { this.phase = 'warn'; return; } this.phase = 'live';
        for (const b of this.items) {
          if (b.done) continue; b.y += (o.speed || 950) * dt; b.x += b.vx * dt; b.rot += dt * 6;
          W.hitPlayerCircle(b.x, b.y, r * 0.85, o.dmg || 14, 'hazard');
          if (b.y >= A.B - r) { b.done = true; W.fxPuff(b.x, A.B - 10, r, o.puff || P.paperDeep); W.sfx('smallboom'); if (o.land) o.land(W, b); }
        }
        if (this.items.every(b => b.done)) this.dead = true;
      },
      draw(ctx) {
        for (const b of this.items) {
          if (this.phase === 'warn') { art.floorShadow(ctx, b.x, A.B - 6, r * 1.4 * Math.min(1, this.t + 0.2), 8, 0.8); ctx.save(); ctx.globalAlpha = 0.6; ctx.setLineDash([6, 8]); ctx.strokeStyle = P.warn; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(b.x, A.T); ctx.lineTo(b.x, A.B - 10); ctx.stroke(); ctx.restore(); }
          if (b.done || b.y < A.T - 60) continue; o.drawObj(ctx, b.x, b.y, r, b.rot);
        }
      }
    };
  };
  const beamCol = (core, edge) => (ctx, x, w, k, t) => { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = edge; ctx.fillRect(x - w / 2, A.T, w, A.B - A.T); ctx.fillStyle = core; ctx.fillRect(x - w * 0.22, A.T, w * 0.44, A.B - A.T); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - w * 0.06, A.T, w * 0.12, A.B - A.T); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.strokeRect(x - w / 2, A.T, w, A.B - A.T); ctx.restore(); };
  const beamRow = (core, edge) => (ctx, y, hh, k) => { ctx.save(); ctx.globalAlpha = k; ctx.fillStyle = edge; ctx.fillRect(A.L, y - hh / 2, A.R - A.L, hh); ctx.fillStyle = core; ctx.fillRect(A.L, y - hh * 0.2, A.R - A.L, hh * 0.4); ctx.fillStyle = '#ffffff'; ctx.fillRect(A.L, y - hh * 0.05, A.R - A.L, hh * 0.1); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.strokeRect(A.L, y - hh / 2, A.R - A.L, hh); ctx.restore(); };
  const rock = (fill, dark) => (ctx, x, y, r, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); art.ink(ctx, () => art.poly(ctx, [-r, -r * 0.3, -r * 0.4, -r, r * 0.5, -r * 0.8, r, 0, r * 0.4, r, -r * 0.6, r * 0.8]), fill, 3); ctx.fillStyle = dark; ctx.beginPath(); ctx.arc(-r * 0.2, -r * 0.1, r * 0.25, 0, 7); ctx.fill(); ctx.restore(); };

  /* ================= 1. Neon Grid ================= */
  ARENAS.neon = {
    name: 'Neon Grid', haze: 'rgba(20,6,40,0.28)', sub: 'A synthwave sunset over an endless grid', accent: '#ff3fb4', endless: true,
    hazardName: 'Laser Gate', hazardDesc: 'A magenta laser column locks onto your lane, then fires.',
    mechanicDesc: 'Grid platforms switch off for a moment every few seconds. They flicker first.',
    platforms: [{ x: 150, y: 500, w: 210, blink: 0 }, { x: 920, y: 500, w: 210, blink: 3 }, { x: 535, y: 360, w: 210, blink: 1.5 }],
    paint(g, w, h) {
      sky(g, w, h, ['#140629', '#3b0c5c', '#ff5c8a']);
      const sx = 640, sy = 400; const sg = g.createLinearGradient(0, sy - 170, 0, sy); sg.addColorStop(0, '#ffe46b'); sg.addColorStop(1, '#ff3f7f'); g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, 170, Math.PI, 0); g.fill();
      g.fillStyle = '#3b0c5c'; for (let i = 0; i < 6; i++) g.fillRect(sx - 180, sy - 70 + i * 12, 360, 3 + i);
      g.fillStyle = '#1a0733'; for (let x = 0; x < w; x += 70) { const hh = 40 + ((x * 53) % 90); g.beginPath(); g.moveTo(x - 30, sy); g.lineTo(x + 35, sy - hh); g.lineTo(x + 100, sy); g.fill(); }
      g.fillStyle = '#12052a'; g.fillRect(0, sy, w, h - sy);
      g.strokeStyle = 'rgba(255,63,180,0.75)'; g.lineWidth = 2;
      for (let i = -20; i <= 20; i++) { g.beginPath(); g.moveTo(640 + i * 40, sy); g.lineTo(640 + i * 260, h); g.stroke(); }
      for (let k = 0; k < 12; k++) { const y = sy + Math.pow(k / 11, 2) * (h - sy); g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    },
    live(ctx, W) { const t = W.time; ctx.save(); ctx.globalAlpha = 0.5; ctx.strokeStyle = '#3ff3e2'; ctx.lineWidth = 2; const y = 400 + ((t * 40) % 40) * ((t * 40) % 40) / 40 * 7; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W0, y); ctx.stroke(); ctx.restore(); },
    update(W, dt) { for (const p of W.platforms) if (p.blink != null) { const c = (W.time + p.blink) % 6; p.warn = c > 3.8 && c < 4.5 ? c : 0; p.ghost = c >= 4.5; } },
    drawPlatform(ctx, p) { ghostFx(ctx, p, () => { plank(ctx, p, '#1a0733', '#ff3fb4'); ctx.save(); ctx.strokeStyle = '#3ff3e2'; ctx.lineWidth = 2; ctx.strokeRect(p.x + 4, p.y + 4, p.w - 8, 8); ctx.restore(); }); },
    hazard: { interval: 11, make: W => SO.makeColumnStrike(W, { w: 76, label: '! LASER !', word: 'ZZAP!', drawBeam: beamCol('#ff7ad0', 'rgba(255,63,180,0.55)') }) }
  };

  /* ================= 2. Caldera Forge ================= */
  ARENAS.caldera = {
    name: 'Caldera Forge', haze: 'rgba(40,8,4,0.3)', sub: 'Basalt rafts over a sea of magma', accent: '#ff7a1c', endless: true,
    hazardName: 'Meteor Shower', hazardDesc: 'Glowing rocks fall on marked shadows after 1.3s.',
    mechanicDesc: 'The basalt rafts bob up and down on the magma.',
    platforms: [{ x: 120, y: 470, w: 200, bob: 0 }, { x: 960, y: 470, w: 200, bob: 2 }, { x: 520, y: 380, w: 240, bob: 4 }],
    paint(g, w, h) {
      sky(g, w, h, ['#1a0505', '#4a1208', '#a8320c']);
      const R = seeded(7); g.fillStyle = 'rgba(255,200,120,0.5)'; for (let i = 0; i < 60; i++) g.fillRect(R() * w, R() * 400, 2, 2);
      g.fillStyle = '#2a0c08'; g.beginPath(); g.moveTo(0, 520); g.lineTo(200, 300); g.lineTo(330, 340); g.lineTo(470, 220); g.lineTo(640, 330); g.lineTo(820, 200); g.lineTo(980, 320); g.lineTo(1120, 260); g.lineTo(w, 420); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      g.strokeStyle = '#ff7a1c'; g.lineWidth = 3; g.globalAlpha = 0.7; for (const [x, y] of [[470, 220], [820, 200]]) { g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + 30, y + 120, x - 20, y + 260); g.stroke(); } g.globalAlpha = 1;
      floorSlab(g, w, '#ff7a1c', '#b8320c');
    },
    live(ctx, W) { const t = W.time; ctx.save(); for (let i = 0; i < 14; i++) { const x = 60 + i * 90 + Math.sin(t + i) * 10, y = FLOOR - ((t * 50 + i * 47) % 260); ctx.globalAlpha = 0.6 * (1 - (FLOOR - y) / 260); ctx.fillStyle = i % 2 ? '#ffd23f' : '#ff7a1c'; ctx.fillRect(x, y, 3, 3); } ctx.restore(); ctx.save(); ctx.globalAlpha = 0.35 + 0.15 * Math.sin(t * 3); ctx.fillStyle = '#ffd23f'; for (let x = A.L; x < A.R; x += 60) ctx.fillRect(x + Math.sin(t * 2 + x) * 8, FLOOR + 6, 30, 3); ctx.restore(); },
    update(W, dt) { for (const p of W.platforms) if (p.bob != null) p.y = p.y0 + Math.sin(W.time * 0.9 + p.bob) * 32; },
    drawPlatform(ctx, p) { art.inkRect(ctx, p.x, p.y, p.w, 18, 6, '#3a3036', 3, '#ff7a1c'); ctx.fillStyle = '#ff7a1c'; for (let x = p.x + 18; x < p.x + p.w - 14; x += 34) ctx.fillRect(x, p.y + 14, 14, 3); },
    hazard: { interval: 11, make: W => SO.makeFalling(W, { n: 3, r: 20, drift: 60, drawObj: (ctx, x, y, r, rot) => { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = '#ff7a1c'; ctx.beginPath(); ctx.moveTo(x - r * 0.6, y); ctx.lineTo(x, y - r * 3.2); ctx.lineTo(x + r * 0.6, y); ctx.fill(); ctx.restore(); rock('#5a2a20', '#ffd23f')(ctx, x, y, r, rot); }, puff: '#ff7a1c' }) }
  };

  /* ================= 3. Glacier Observatory ================= */
  ARENAS.glacier = {
    name: 'Glacier Observatory', haze: 'rgba(200,230,255,0.22)', sub: 'An aurora above a frozen dome', accent: '#7fd6ff', endless: true,
    hazardName: 'Icicle Fall', hazardDesc: 'Icicles snap off the ceiling and drop on marked spots.',
    mechanicDesc: 'The floor is solid ice — you slide when you land on it. Platforms have grip.',
    platforms: [{ x: 160, y: 480, w: 220 }, { x: 900, y: 480, w: 220 }, { x: 540, y: 340, w: 200 }],
    paint(g, w, h) {
      sky(g, w, h, ['#071a33', '#123a63', '#3b7aa6']);
      const R = seeded(11); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = R(); g.fillRect(R() * w, R() * 330, 2, 2); } g.globalAlpha = 1;
      for (const [y, c] of [[150, 'rgba(90,255,180,0.28)'], [200, 'rgba(120,180,255,0.22)']]) { g.fillStyle = c; g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 40) g.lineTo(x, y + Math.sin(x * 0.01) * 50); for (let x = w; x >= 0; x -= 40) g.lineTo(x, y + 90 + Math.sin(x * 0.012 + 1) * 40); g.fill(); }
      g.fillStyle = '#dff3ff'; g.beginPath(); g.moveTo(0, 560); g.lineTo(180, 420); g.lineTo(300, 470); g.lineTo(430, 380); g.lineTo(560, 470); g.lineTo(w, 470); g.lineTo(w, h); g.lineTo(0, h); g.fill();
      art.ink(g, () => { g.beginPath(); g.arc(900, 470, 140, Math.PI, 0); g.closePath(); }, '#eef8ff', 4); g.fillStyle = '#9bc4e2'; g.fillRect(880, 330, 40, 140); art.inkRect(g, 860, 300, 120, 34, 6, '#5b7299', 4);
      floorSlab(g, w, '#bfe9ff', '#7fb7da'); g.fillStyle = 'rgba(255,255,255,0.6)'; for (let x = 20; x < w; x += 140) g.fillRect(x, FLOOR + 10, 60, 3);
    },
    live(ctx, W) { const t = W.time; ctx.save(); ctx.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 0; i < 24; i++) { const x = (i * 97 + Math.sin(t * 0.7 + i) * 30 + t * 20) % W0, y = (i * 61 + t * 40) % 640 + 40; ctx.fillRect(x, y, 2.5, 2.5); } ctx.restore(); for (let x = A.L + 40; x < A.R; x += 120) { ctx.fillStyle = '#dff3ff'; ctx.beginPath(); ctx.moveTo(x - 10, A.T); ctx.lineTo(x, A.T + 22 + (x % 3) * 6); ctx.lineTo(x + 10, A.T); ctx.fill(); } },
    update(W) { W.iceFloor = true; },
    drawPlatform(ctx, p) { plank(ctx, p, '#eef8ff', '#7fd6ff'); ctx.fillStyle = '#7fd6ff'; for (let x = p.x + 8; x < p.x + p.w - 8; x += 22) { ctx.beginPath(); ctx.moveTo(x, p.y + 16); ctx.lineTo(x + 5, p.y + 26); ctx.lineTo(x + 10, p.y + 16); ctx.fill(); } },
    hazard: { interval: 10, make: W => SO.makeFalling(W, { n: 4, r: 14, speed: 1100, drawObj: (ctx, x, y, r) => art.ink(ctx, () => art.poly(ctx, [x - r * 0.6, y - r * 2.4, x + r * 0.6, y - r * 2.4, x, y + r]), '#dff3ff', 2.5), puff: '#dff3ff' }) }
  };

  /* ================= 4. Overgrown Ruins ================= */
  ARENAS.ruins = {
    name: 'Overgrown Ruins', haze: 'rgba(16,40,20,0.3)', sub: 'Vines, broken columns and a lost temple', accent: '#7fdc6a', endless: true,
    hazardName: 'Crumbling Stone', hazardDesc: 'Chunks of the temple roof fall on marked shadows.',
    mechanicDesc: 'Two vine platforms swing like pendulums. Time your landings.',
    platforms: [{ x: 210, y: 430, w: 170, vine: { px: 300, len: 360, sp: 1.0, amp: 0.45, ph: 0 } }, { x: 880, y: 430, w: 170, vine: { px: 970, len: 360, sp: 1.0, amp: 0.45, ph: Math.PI } }, { x: 540, y: 520, w: 200 }],
    paint(g, w, h) {
      sky(g, w, h, ['#0f2a1c', '#1f4a2c', '#3f6f3a']);
      g.fillStyle = 'rgba(255,240,180,0.12)'; for (const x of [300, 700, 1050]) { g.beginPath(); g.moveTo(x - 30, 0); g.lineTo(x + 30, 0); g.lineTo(x + 160, h); g.lineTo(x - 60, h); g.fill(); }
      g.fillStyle = '#2e3f30'; g.beginPath(); g.moveTo(330, 640); g.lineTo(640, 160); g.lineTo(950, 640); g.fill(); g.fillStyle = '#3a5040'; g.beginPath(); g.moveTo(560, 640); g.lineTo(640, 160); g.lineTo(720, 640); g.fill();
      for (const x of [110, 1130]) { art.inkRect(g, x - 34, 220, 68, 420, 4, '#7a8a72', 4); for (let y = 240; y < 640; y += 40) { g.fillStyle = 'rgba(27,26,46,0.2)'; g.fillRect(x - 30, y, 60, 3); } }
      g.strokeStyle = '#2f7a3a'; g.lineWidth = 6; g.lineCap = 'round'; const R = seeded(5); for (let i = 0; i < 14; i++) { const x = R() * w; g.beginPath(); g.moveTo(x, 60); g.bezierCurveTo(x + 30, 200, x - 30, 300, x + R() * 40, 260 + R() * 220); g.stroke(); } g.lineCap = 'butt';
      floorSlab(g, w, '#5a6b4a', '#34402c');
    },
    live(ctx, W) { for (const p of W.platforms) if (p.vine) { ctx.save(); ctx.strokeStyle = '#1f5a28'; ctx.lineWidth = 5; for (const dx of [16, p.w - 16]) { ctx.beginPath(); ctx.moveTo(p.vine.px + (dx - p.w / 2) * 0.3, A.T); ctx.lineTo(p.x + dx, p.y); ctx.stroke(); } ctx.restore(); } },
    update(W) { for (const p of W.platforms) if (p.vine) { const v = p.vine, a = Math.sin(W.time * v.sp + v.ph) * v.amp; p.x = v.px + Math.sin(a) * v.len - p.w / 2; p.y = A.T + Math.cos(a) * v.len; } },
    drawPlatform(ctx, p) { art.inkRect(ctx, p.x, p.y, p.w, 18, 4, '#8a9a7a', 3, '#2f7a3a'); ctx.fillStyle = '#4caf50'; for (let x = p.x + 6; x < p.x + p.w - 6; x += 16) { ctx.beginPath(); ctx.ellipse(x, p.y + 2, 7, 4, 0.4, 0, 7); ctx.fill(); } },
    hazard: { interval: 11, make: W => SO.makeFalling(W, { n: 3, r: 22, drawObj: rock('#9aa08a', '#6a7060') }) }
  };

  /* ================= 5. Low Orbit ================= */
  ARENAS.orbit = {
    name: 'Low Orbit', haze: 'rgba(4,6,20,0.2)', sub: 'A space station above a blue planet', accent: '#9ad8ff', endless: true,
    hazardName: 'Satellite Beam', hazardDesc: 'A satellite paints a horizontal band across the arena, then fires down it.',
    mechanicDesc: 'Low gravity: you fall 40% slower. Station panels drift back and forth.',
    platforms: [{ x: 160, y: 470, w: 200, slide: { amp: 90, sp: 0.4, ph: 0 } }, { x: 920, y: 470, w: 200, slide: { amp: 90, sp: 0.4, ph: Math.PI } }, { x: 540, y: 320, w: 200, slide: { amp: 180, sp: 0.3, ph: 1 } }],
    paint(g, w, h) {
      g.fillStyle = '#04060f'; g.fillRect(0, 0, w, h); const R = seeded(3); for (let i = 0; i < 180; i++) { g.globalAlpha = 0.3 + R() * 0.7; g.fillStyle = R() < 0.1 ? '#9ad8ff' : '#fff'; const s = R() < 0.08 ? 3 : 1.5; g.fillRect(R() * w, R() * h, s, s); } g.globalAlpha = 1;
      const pg = g.createRadialGradient(560, 1150, 300, 640, 1300, 760); pg.addColorStop(0, '#5ab0ff'); pg.addColorStop(0.7, '#1f5aa8'); pg.addColorStop(1, '#0b2050'); g.fillStyle = pg; g.beginPath(); g.arc(640, 1320, 760, 0, 7); g.fill();
      g.strokeStyle = 'rgba(160,220,255,0.6)'; g.lineWidth = 8; g.beginPath(); g.arc(640, 1320, 764, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      g.fillStyle = 'rgba(255,255,255,0.35)'; for (const [x, y, rx] of [[400, 600, 120], [800, 580, 160], [1000, 640, 90]]) { g.beginPath(); g.ellipse(x, y, rx, 14, -0.05, 0, 7); g.fill(); }
      art.inkCirc(g, 1080, 150, 46, '#d8d2c2', 3); g.fillStyle = 'rgba(27,26,46,0.25)'; art.circ(g, 1066, 140, 10); g.fill(); art.circ(g, 1094, 168, 7); g.fill();
      for (const x of [60, 1220]) { art.inkRect(g, x - 20, 60, 40, 620, 4, '#4a5872', 4); for (let y = 90; y < 660; y += 60) { art.inkRect(g, x - 30, y, 60, 12, 2, '#9ad8ff', 2); } }
    },
    live(ctx, W) { const t = W.time; ctx.save(); ctx.translate(640 + Math.cos(t * 0.2) * 420, 120 + Math.sin(t * 0.2) * 30); art.inkRect(ctx, -10, -8, 20, 16, 3, '#d8d2c2', 2); for (const s of [-1, 1]) { art.inkRect(ctx, s * 12 - (s < 0 ? 26 : 0), -6, 26, 12, 1, '#2f6fbf', 1.5); } ctx.restore(); },
    update(W) { W.arenaGrav = 0.6; for (const p of W.platforms) if (p.slide) { const o = p.slide; p.x = p.x0 + Math.sin(W.time * o.sp + o.ph) * o.amp; } },
    drawPlatform(ctx, p) { plank(ctx, p, '#c8ccd6', '#4a5872'); ctx.fillStyle = '#2f6fbf'; for (let x = p.x + 8; x < p.x + p.w - 20; x += 30) ctx.fillRect(x, p.y + 4, 22, 8); ctx.fillStyle = Math.floor(Date.now() / 400) % 2 ? '#ff2f63' : '#3ff3e2'; ctx.fillRect(p.x + p.w - 10, p.y + 5, 5, 5); },
    hazard: { interval: 12, make: W => SO.makeRowStrike(W, { h: 64, label: 'BEAM →', word: 'FWOOM!', drawBeam: beamRow('#9ad8ff', 'rgba(90,176,255,0.5)') }) }
  };

  /* ================= 6. Sandstorm Dunes ================= */
  ARENAS.dunes = {
    name: 'Sandstorm Dunes', haze: 'rgba(90,50,10,0.22)', sub: 'Wind-carved dunes under a burning sky', accent: '#f2b632', endless: true,
    hazardName: 'Dust Devil', hazardDesc: 'A whirlwind forms on your position and tears straight up the arena.',
    mechanicDesc: 'Gusts of wind push you sideways, in the air too. Arrows warn which way before each gust.',
    platforms: [{ x: 140, y: 490, w: 220 }, { x: 920, y: 490, w: 220 }, { x: 545, y: 370, w: 190 }],
    paint(g, w, h) {
      sky(g, w, h, ['#ffcf7a', '#f29a4a', '#c8663a']);
      const sg = g.createRadialGradient(980, 180, 10, 980, 180, 140); sg.addColorStop(0, '#fff6d0'); sg.addColorStop(0.4, '#ffe08a'); sg.addColorStop(1, 'rgba(255,224,138,0)'); g.fillStyle = sg; g.fillRect(820, 20, 320, 320);
      for (const [y, c, a] of [[420, '#e0a050', 0.9], [480, '#c98a3c', 1], [560, '#a86a2a', 1]]) { g.fillStyle = c; g.globalAlpha = a; g.beginPath(); g.moveTo(0, h); g.lineTo(0, y); for (let x = 0; x <= w; x += 20) g.lineTo(x, y + Math.sin(x * 0.006 + y) * 40); g.lineTo(w, h); g.fill(); } g.globalAlpha = 1;
      g.fillStyle = '#6a3f1a'; g.beginPath(); g.moveTo(240, 470); g.lineTo(330, 300); g.lineTo(420, 470); g.fill(); g.beginPath(); g.moveTo(360, 470); g.lineTo(420, 360); g.lineTo(480, 470); g.fill();
      floorSlab(g, w, '#e0a050', '#a86a2a');
    },
    live(ctx, W) { const t = W.time, s = W.arenaState, dir = s.wind || 0; ctx.save(); ctx.strokeStyle = 'rgba(255,240,200,0.55)'; ctx.lineWidth = 2; const sp = dir ? dir * 600 : 120; for (let i = 0; i < 26; i++) { const y = 80 + (i * 53) % 580, x = ((i * 211 + t * sp) % (W0 + 200) + W0 + 200) % (W0 + 200) - 100; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (dir || 1) * 40, y); ctx.stroke(); } ctx.restore(); if (s.warn > 0) { const nd = s.next; for (let x = A.L + 100; x < A.R; x += 260) art.text(ctx, nd > 0 ? '►►' : '◄◄', x, A.T + 60, 26, P.warn, 'center', 5); } },
    update(W, dt) {
      const s = W.arenaState; if (s.t == null) { s.t = 4; s.wind = 0; s.next = Math.random() < 0.5 ? 1 : -1; }
      s.t -= dt; s.warn = s.wind === 0 && s.t < 1.5 ? 1 : 0;
      if (s.t <= 0) { if (s.wind === 0) { s.wind = s.next; s.t = 3.5; } else { s.wind = 0; s.next = Math.random() < 0.5 ? 1 : -1; s.t = 4.5; } }
      W.windX = s.wind * 150;
    },
    drawPlatform(ctx, p) { art.inkRect(ctx, p.x, p.y, p.w, 18, 4, '#c98a3c', 3, '#6a3f1a'); ctx.strokeStyle = '#6a3f1a'; ctx.lineWidth = 2; for (let x = p.x + 20; x < p.x + p.w; x += 40) { ctx.beginPath(); ctx.moveTo(x, p.y + 2); ctx.lineTo(x, p.y + 16); ctx.stroke(); } },
    hazard: { interval: 11, make: W => SO.makeColumnStrike(W, { w: 90, warn: 1.4, live: 0.7, label: '! TWISTER !', word: 'WHOOSH!', sfx: 'dash', drawBeam: (ctx, x, w, k, t) => { ctx.save(); ctx.globalAlpha = k * 0.85; for (let i = 0; i < 14; i++) { const y = A.B - i * 44, rw = w * (0.3 + i / 14 * 0.7); ctx.fillStyle = i % 2 ? '#e0a050' : '#c98a3c'; ctx.beginPath(); ctx.ellipse(x + Math.sin(t * 14 + i) * 10, y, rw / 2, 14, 0, 0, 7); ctx.fill(); ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.stroke(); } ctx.restore(); } }) }
  };

  /* ================= 7. Clocktower ================= */
  ARENAS.clocktower = {
    name: 'The Clocktower', haze: 'rgba(30,22,14,0.3)', sub: 'Inside the gears of a giant clock face', accent: '#f2c14e', endless: true,
    hazardName: 'Minute Hand', hazardDesc: 'The giant minute hand swings level across your height after a 1.5s warning.',
    mechanicDesc: 'Three platforms ride a slowly turning wheel around the clock face.',
    platforms: [{ x: 0, y: 0, w: 170, wheel: 0 }, { x: 0, y: 0, w: 170, wheel: Math.PI * 2 / 3 }, { x: 0, y: 0, w: 170, wheel: Math.PI * 4 / 3 }],
    paint(g, w, h) {
      sky(g, w, h, ['#2a1e14', '#4a3420', '#6a4a2a']);
      for (const [x, y, r] of [[160, 200, 110], [1110, 230, 130], [240, 560, 90], [1040, 560, 100]]) { SO.drawGear(g, x, y, r, 14, 0.3, '#5a4028', 4); }
      art.inkCirc(g, 640, 380, 250, '#f6ecd6', 6, '#c9a774'); art.inkCirc(g, 640, 380, 226, null, 3);
      for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 - Math.PI / 2; art.text(g, ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'][k], 640 + Math.cos(a) * 200, 380 + Math.sin(a) * 200, 22, P.ink, 'center', 0); }
      floorSlab(g, w, '#6a4a2a', '#3a2816');
    },
    live(ctx, W) { const t = W.time; ctx.save(); ctx.translate(640, 380); ctx.lineCap = 'round'; ctx.strokeStyle = P.ink; ctx.rotate(t * 0.15); ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -120); ctx.stroke(); ctx.restore(); ctx.lineCap = 'butt'; art.inkCirc(ctx, 640, 380, 12, P.gold, 3); SO.drawGear(ctx, 640, 380, 300, 30, t * 0.12, 'rgba(0,0,0,0)', 2); },
    update(W) { for (const p of W.platforms) if (p.wheel != null) { const a = W.time * 0.32 + p.wheel; p.x = 640 + Math.cos(a) * 230 - p.w / 2; p.y = 360 + Math.sin(a) * 150; } },
    drawPlatform(ctx, p) { plank(ctx, p, '#c9a774', '#5a4028'); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(p.x + p.w / 2, p.y + 16); ctx.lineTo(640, 360); ctx.globalAlpha = 0.35; ctx.stroke(); ctx.globalAlpha = 1; },
    hazard: { interval: 12, make: W => SO.makeRowStrike(W, { h: 56, label: 'TICK', word: 'TOCK!', sfx: 'heavy', drawBeam: (ctx, y, hh, k) => { ctx.save(); ctx.globalAlpha = k; art.inkRect(ctx, A.L, y - hh * 0.3, A.R - A.L, hh * 0.6, 10, '#2a1e14', 4); ctx.fillStyle = P.gold; ctx.beginPath(); ctx.moveTo(A.R - 40, y - hh / 2); ctx.lineTo(A.R, y); ctx.lineTo(A.R - 40, y + hh / 2); ctx.fill(); ctx.restore(); } }) }
  };

  /* ================= 8. Pixel Cabinet ================= */
  ARENAS.pixel = {
    name: 'Pixel Cabinet', haze: 'rgba(0,0,0,0.18)', sub: 'Inside an old 8-bit arcade machine', accent: '#3ff3e2', endless: true,
    hazardName: 'Block Drop', hazardDesc: 'Falling blocks drop into marked columns, then stack up as temporary platforms.',
    mechanicDesc: 'Pixel platforms slide in step — they move in little jumps, not smoothly.',
    platforms: [{ x: 140, y: 480, w: 192, step: { amp: 128, ph: 0 } }, { x: 948, y: 480, w: 192, step: { amp: 128, ph: 2 } }, { x: 544, y: 352, w: 192, step: { amp: 192, ph: 1 } }],
    paint(g, w, h) {
      g.fillStyle = '#0b0b1a'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#16163a'; for (let x = 0; x < w; x += 32) for (let y = 0; y < h; y += 32) if (((x + y) / 32) % 2 === 0) g.fillRect(x, y, 32, 32);
      const pix = (x, y, rows, cols, s) => rows.forEach((r, j) => [...r].forEach((c, i) => { if (c !== '.') { g.fillStyle = cols[c]; g.fillRect(x + i * s, y + j * s, s, s); } }));
      pix(140, 130, ['..aa..', '.aaaa.', 'aabaab', 'aaaaaa', '.a..a.', 'a....a'], { a: '#ff2f63', b: '#fff' }, 14);
      pix(1020, 150, ['..cc..', '.cccc.', 'cdccdc', 'cccccc', 'c.cc.c'], { c: '#3ff3e2', d: '#0b0b1a' }, 14);
      pix(560, 100, ['eeeeeeee', 'e......e', 'e.ffff.e', 'e......e', 'eeeeeeee'], { e: '#ffd23f', f: '#ff7a5c' }, 20);
      art.text(g, 'HI-SCORE 999999', 640, 250, 20, '#ffd23f', 'center', 0); art.text(g, 'INSERT COIN', 640, 600, 16, '#3ff3e2', 'center', 0);
      g.fillStyle = '#3ff3e2'; for (let x = 0; x < w; x += 32) g.fillRect(x, FLOOR, 28, 28); g.fillStyle = '#0f9a90'; for (let x = 0; x < w; x += 32) g.fillRect(x, FLOOR + 20, 28, 8);
      g.fillStyle = 'rgba(255,255,255,0.05)'; for (let y = 0; y < h; y += 4) g.fillRect(0, y, w, 1);
    },
    live(ctx, W) { if (Math.floor(W.time * 2) % 2) art.text(ctx, '1UP', A.L + 50, A.T + 24, 16, '#ff2f63', 'center', 0); },
    update(W) { for (const p of W.platforms) if (p.step) { const k = Math.round(Math.sin(W.time * 0.6 + p.step.ph) * 4) / 4; p.x = p.x0 + k * p.step.amp; } },
    drawPlatform(ctx, p) { if (p.crate) { ctx.fillStyle = '#ff7a5c'; ctx.fillRect(p.x, p.y, p.w, p.h); ctx.fillStyle = '#ffb09c'; ctx.fillRect(p.x, p.y, p.w, 6); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.strokeRect(p.x, p.y, p.w, p.h); return; } for (let x = p.x; x < p.x + p.w; x += 32) { ctx.fillStyle = '#7b5cff'; ctx.fillRect(x, p.y, 30, 16); ctx.fillStyle = '#b8a6ff'; ctx.fillRect(x, p.y, 30, 4); } ctx.strokeStyle = P.ink; ctx.lineWidth = 2; ctx.strokeRect(p.x, p.y, p.w, 16); },
    hazard: { interval: 11, make: W => SO.makeFalling(W, { n: 3, r: 22, speed: 800, drawObj: (ctx, x, y, r) => { ctx.fillStyle = '#ff7a5c'; ctx.fillRect(x - r, y - r, r * 2, r * 2); ctx.fillStyle = '#ffb09c'; ctx.fillRect(x - r, y - r, r * 2, 6); ctx.strokeStyle = P.ink; ctx.lineWidth = 3; ctx.strokeRect(x - r, y - r, r * 2, r * 2); }, puff: '#ff7a5c', land: (W2, b) => W2.addPlatform({ x: b.x - 22, y: A.B - 44, w: 44, h: 44, crate: true, life: 6 }) }) }
  };

  /* ================= 9. Abyssal Trench ================= */
  ARENAS.trench = {
    name: 'Abyssal Trench', haze: 'rgba(0,20,40,0.25)', sub: 'Glowing coral at the bottom of the sea', accent: '#22d3c5', endless: true,
    hazardName: 'Thermal Vent', hazardDesc: 'A vent bubbles for 1.3s, then blasts a column of boiling water.',
    mechanicDesc: 'Almost everything is underwater: you move and fall slower below the surface line.',
    platforms: [{ x: 120, y: 470, w: 200 }, { x: 960, y: 470, w: 200 }, { x: 520, y: 400, w: 240 }],
    paint(g, w, h) {
      sky(g, w, h, ['#0a3a5a', '#062440', '#02101f']);
      g.fillStyle = 'rgba(160,240,255,0.08)'; for (const x of [200, 520, 860, 1150]) { g.beginPath(); g.moveTo(x - 20, 0); g.lineTo(x + 20, 0); g.lineTo(x + 120, h); g.lineTo(x - 80, h); g.fill(); }
      g.fillStyle = '#04182a'; g.beginPath(); g.moveTo(0, h); g.lineTo(0, 300); g.lineTo(120, 380); g.lineTo(160, 520); g.lineTo(80, h); g.fill(); g.beginPath(); g.moveTo(w, h); g.lineTo(w, 260); g.lineTo(1150, 360); g.lineTo(1120, 540); g.lineTo(1200, h); g.fill();
      const R = seeded(9); for (let i = 0; i < 16; i++) { const x = 60 + R() * (w - 120), c = ['#ff7ab8', '#ffb347', '#7a5cff', '#3ff3e2'][i % 4]; g.strokeStyle = c; g.lineWidth = 5; g.lineCap = 'round'; for (let b = 0; b < 3; b++) { g.beginPath(); g.moveTo(x, FLOOR); g.quadraticCurveTo(x + (b - 1) * 20, FLOOR - 40, x + (b - 1) * 26, FLOOR - 60 - R() * 30); g.stroke(); } } g.lineCap = 'butt';
      floorSlab(g, w, '#2a4a5a', '#0a2030');
    },
    live(ctx, W) { const t = W.time; ctx.save(); ctx.translate(200 + ((t * 30) % 1000), 250 + Math.sin(t) * 20); ctx.fillStyle = '#ffd23f'; ctx.beginPath(); ctx.ellipse(0, 0, 18, 9, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(-16, 0); ctx.lineTo(-28, -8); ctx.lineTo(-28, 8); ctx.fill(); ctx.restore(); for (let i = 0; i < 12; i++) { const x = 90 + i * 100, y = A.B - ((t * 55 + i * 83) % 560); ctx.strokeStyle = 'rgba(220,250,255,0.6)'; ctx.lineWidth = 2; art.circ(ctx, x + Math.sin(t * 2 + i) * 6, y, 3 + (i % 3)); ctx.stroke(); } },
    update(W) { W.waterY = A.T + 150 + Math.sin(W.time * 0.3) * 25; },
    front(ctx, W) { const y = W.waterY; if (y == null) return; ctx.save(); ctx.globalAlpha = 0.25; ctx.fillStyle = '#1f8ac0'; ctx.fillRect(A.L, y, A.R - A.L, A.B - y); ctx.globalAlpha = 0.9; ctx.strokeStyle = '#bff6ff'; ctx.lineWidth = 3; ctx.beginPath(); for (let x = A.L; x <= A.R; x += 20) { const yy = y + Math.sin(x * 0.03 + W.time * 2) * 4; x === A.L ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.stroke(); ctx.restore(); },
    drawPlatform(ctx, p) { art.inkRect(ctx, p.x, p.y, p.w, 18, 8, '#3a5a6a', 3, '#22d3c5'); ctx.fillStyle = '#ff7ab8'; for (let x = p.x + 14; x < p.x + p.w - 10; x += 36) { art.circ(ctx, x, p.y + 1, 4); ctx.fill(); } },
    hazard: { interval: 10, make: W => SO.makeVent(W) }
  };

  /* ================= 10. Thunderhead ================= */
  ARENAS.thunder = {
    name: 'Thunderhead', haze: 'rgba(10,12,30,0.3)', sub: 'Floating rocks inside a storm cloud', accent: '#ffd23f', endless: true,
    hazardName: 'Lightning Strike', hazardDesc: 'Two lightning bolts are marked, then strike their columns.',
    mechanicDesc: 'The storm\'s wind slowly pushes everything one way, then the other.',
    platforms: [{ x: 150, y: 460, w: 190 }, { x: 940, y: 460, w: 190 }, { x: 545, y: 330, w: 190 }, { x: 545, y: 560, w: 190 }],
    paint(g, w, h) {
      sky(g, w, h, ['#1a1e3a', '#2a2f50', '#3a3f60']);
      const R = seeded(13); for (let i = 0; i < 26; i++) { const x = R() * w, y = R() * h, r = 60 + R() * 120; g.fillStyle = `rgba(${70 + R() * 40},${76 + R() * 40},${110 + R() * 40},0.55)`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
      g.strokeStyle = 'rgba(180,200,255,0.25)'; g.lineWidth = 1.5; for (let i = 0; i < 60; i++) { const x = R() * w, y = R() * h; g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y + 22); g.stroke(); }
      floorSlab(g, w, '#4a4f70', '#2a2f50');
    },
    live(ctx, W) { const t = W.time, s = W.arenaState; ctx.save(); ctx.strokeStyle = 'rgba(200,215,255,0.5)'; ctx.lineWidth = 1.5; for (let i = 0; i < 30; i++) { const x = ((i * 137 + t * (s.w || 0) * 2) % W0 + W0) % W0, y = (i * 71 + t * 600) % 640 + 60; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - (s.w || 0) * 0.08 - 4, y + 18); ctx.stroke(); } ctx.restore(); if (Math.sin(t * 0.7) > 0.995) { ctx.fillStyle = 'rgba(255,255,255,0.15)'; ctx.fillRect(0, 0, W0, SO.H); } },
    update(W) { const s = W.arenaState; s.w = Math.sin(W.time * 0.35) * 70; W.windX = s.w; },
    drawPlatform(ctx, p) { art.ink(ctx, () => art.poly(ctx, [p.x, p.y, p.x + p.w, p.y, p.x + p.w - 20, p.y + 26, p.x + p.w * 0.5, p.y + 40, p.x + 20, p.y + 26]), '#6a6f8a', 3); ctx.fillStyle = '#8a90b0'; ctx.fillRect(p.x + 4, p.y + 2, p.w - 8, 5); },
    hazard: { interval: 11, make: W => SO.makeColumnStrike(W, { n: 2, w: 60, warn: 1.3, live: 0.35, label: '⚡', word: 'KRAKOOM!', sfx: 'boom', shake: 9, drawBeam: (ctx, x, w, k, t) => { ctx.save(); ctx.globalAlpha = k * 0.35; ctx.fillStyle = '#fff6a0'; ctx.fillRect(x - w / 2, A.T, w, A.B - A.T); ctx.globalAlpha = k; ctx.lineJoin = 'round'; ctx.beginPath(); let y = A.T, xx = x; ctx.moveTo(xx, y); while (y < A.B) { y += 40; xx = x + Math.sin(y * 0.3 + Math.floor(t * 20)) * w * 0.35; ctx.lineTo(xx, y); } ctx.strokeStyle = P.ink; ctx.lineWidth = 12; ctx.stroke(); ctx.strokeStyle = P.warn; ctx.lineWidth = 7; ctx.stroke(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.stroke(); ctx.restore(); } }) }
  };

  /* ================= 11. Midnight Rooftops ================= */
  ARENAS.rooftop = {
    name: 'Midnight Rooftops', haze: 'rgba(8,10,28,0.28)', sub: 'A city skyline, a full moon and a swinging crane', accent: '#7c9cc9', endless: true,
    hazardName: 'Searchlight', hazardDesc: 'A police searchlight sweeps your height, then flashes the whole row.',
    mechanicDesc: 'A crane carries a girder platform back and forth across the top of the arena.',
    platforms: [{ x: 110, y: 500, w: 230 }, { x: 940, y: 500, w: 230 }, { x: 520, y: 300, w: 240, swing: 1 }],
    paint(g, w, h) {
      sky(g, w, h, ['#070a1e', '#141a3a', '#2a2f5a']);
      const R = seeded(21); g.fillStyle = '#fff'; for (let i = 0; i < 70; i++) { g.globalAlpha = R() * 0.8; g.fillRect(R() * w, R() * 300, 1.5, 1.5); } g.globalAlpha = 1;
      art.inkCirc(g, 1050, 140, 70, '#f6ecd6', 3); g.fillStyle = 'rgba(201,180,138,0.5)'; art.circ(g, 1030, 125, 14); g.fill(); art.circ(g, 1070, 160, 10); g.fill();
      for (const [col, base, step] of [['#1a2040', 520, 0], ['#121630', 600, 40]]) for (let x = -20 + step; x < w; x += 110) { const hh = 160 + ((x * 41) % 200); g.fillStyle = col; g.fillRect(x, base - hh, 96, hh + 200); g.fillStyle = 'rgba(255,214,120,0.55)'; for (let y = base - hh + 16; y < base; y += 26) for (let k = 0; k < 3; k++) if (((x + y + k * 7) * 13) % 5 > 1) g.fillRect(x + 12 + k * 28, y, 12, 12); }
      g.strokeStyle = '#ffd23f'; g.lineWidth = 6; g.beginPath(); g.moveTo(640, 64); g.lineTo(640, 0); g.stroke(); g.lineWidth = 4; g.beginPath(); g.moveTo(100, 66); g.lineTo(1180, 66); g.stroke();
      floorSlab(g, w, '#3a3f60', '#1a1e3a');
    },
    live(ctx, W) { const t = W.time; for (const s of [-1, 1]) { ctx.save(); ctx.globalAlpha = 0.12; ctx.fillStyle = '#fff6c9'; const a = Math.sin(t * 0.5 + s) * 0.5 - Math.PI / 2; ctx.translate(640 + s * 450, A.B); ctx.rotate(a + Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-60, -700); ctx.lineTo(60, -700); ctx.fill(); ctx.restore(); } },
    update(W) { for (const p of W.platforms) if (p.swing) p.x = p.x0 + Math.sin(W.time * 0.55) * 360; },
    drawPlatform(ctx, p) { if (p.swing) { ctx.strokeStyle = P.ink; ctx.lineWidth = 3; for (const dx of [20, p.w - 20]) { ctx.beginPath(); ctx.moveTo(p.x + p.w / 2, A.T + 2); ctx.lineTo(p.x + dx, p.y); ctx.stroke(); } art.inkRect(ctx, p.x + p.w / 2 - 14, A.T - 2, 28, 12, 3, '#ffd23f', 2.5); } art.inkRect(ctx, p.x, p.y, p.w, 16, 2, p.swing ? '#ffd23f' : '#5b6488', 3); ctx.strokeStyle = P.ink; ctx.lineWidth = 2; for (let x = p.x + 6; x < p.x + p.w - 14; x += 20) { ctx.beginPath(); ctx.moveTo(x, p.y + 14); ctx.lineTo(x + 10, p.y + 2); ctx.lineTo(x + 20, p.y + 14); ctx.stroke(); } },
    hazard: { interval: 12, make: W => SO.makeRowStrike(W, { h: 80, warn: 1.6, live: 0.5, label: 'FREEZE!', word: 'FLASH!', sfx: 'zap', drawBeam: beamRow('#fff6c9', 'rgba(255,246,201,0.45)') }) }
  };

  /* ================= 12. Hall of Mirrors ================= */
  const GALLERY_LAYOUTS = [
    [[150, 480, 200], [930, 480, 200], [540, 340, 200]],
    [[330, 400, 180], [770, 400, 180], [550, 540, 180]],
    [[120, 360, 180], [980, 360, 180], [550, 470, 180]],
    [[260, 520, 200], [820, 320, 200], [540, 430, 160]]
  ];
  ARENAS.gallery = {
    name: 'Hall of Mirrors', haze: 'rgba(40,20,60,0.22)', sub: 'A carnival funhouse that rearranges itself', accent: '#c88cff', endless: true,
    hazardName: 'Shattering Glass', hazardDesc: 'Mirror shards rain down on marked spots after 1.3s.',
    mechanicDesc: 'Every 9 seconds the mirrors shift and the platforms jump to new spots. Their next spots glow first.',
    platforms: GALLERY_LAYOUTS[0].map(([x, y, w], i) => ({ x, y, w, slot: i })),
    paint(g, w, h) {
      sky(g, w, h, ['#2a1040', '#4a2060', '#6a3070']);
      for (let x = 30; x < w; x += 150) { const mg = g.createLinearGradient(x, 0, x + 110, 0); mg.addColorStop(0, '#9ad8ff'); mg.addColorStop(0.5, '#e8d8ff'); mg.addColorStop(1, '#b48cff'); art.ink(g, () => { g.beginPath(); g.moveTo(x, 560); g.lineTo(x, 180); g.quadraticCurveTo(x + 55, 100, x + 110, 180); g.lineTo(x + 110, 560); g.closePath(); }, mg, 5, '#ffd23f'); g.fillStyle = 'rgba(255,255,255,0.4)'; g.beginPath(); g.moveTo(x + 18, 520); g.lineTo(x + 18, 220); g.lineTo(x + 34, 200); g.lineTo(x + 34, 520); g.fill(); }
      g.fillStyle = '#ffd23f'; for (let x = 0; x < w; x += 30) { art.circ(g, x + 15, 80, 5); g.fill(); }
      floorSlab(g, w, '#3a1a50', '#1a0a28'); g.fillStyle = '#ff9ad0'; for (let x = 0; x < w; x += 80) g.fillRect(x, FLOOR + 6, 40, 40);
    },
    live(ctx, W) { const s = W.arenaState; if (s.preview) for (const [x, y, w] of s.preview) { ctx.save(); ctx.globalAlpha = 0.35 + 0.3 * Math.sin(W.time * 20); ctx.setLineDash([8, 6]); ctx.strokeStyle = '#ffd23f'; ctx.lineWidth = 3; ctx.strokeRect(x, y, w, 16); ctx.restore(); } },
    update(W, dt) {
      const s = W.arenaState; if (s.t == null) { s.t = 9; s.idx = 0; }
      s.t -= dt;
      const nextIdx = (s.idx + 1 + (Math.floor(W.time * 7) % (GALLERY_LAYOUTS.length - 1))) % GALLERY_LAYOUTS.length;
      if (s.t < 1.5 && !s.preview) { s.nextIdx = nextIdx; s.preview = GALLERY_LAYOUTS[nextIdx]; }
      if (s.t <= 0) { s.idx = s.nextIdx != null ? s.nextIdx : nextIdx; s.preview = null; s.t = 9; const L = GALLERY_LAYOUTS[s.idx]; for (const p of W.platforms) if (p.slot != null) { p.x = L[p.slot][0]; p.y = L[p.slot][1]; p.w = L[p.slot][2]; p.px = p.x; p.py = p.y; p.blinkIn = 0.25; } W.sfx('zap', 0.5); }
      for (const p of W.platforms) if (p.blinkIn > 0) p.blinkIn -= dt;
    },
    drawPlatform(ctx, p) { const mg = ctx.createLinearGradient(p.x, 0, p.x + p.w, 0); mg.addColorStop(0, '#9ad8ff'); mg.addColorStop(0.5, '#ffffff'); mg.addColorStop(1, '#c88cff'); art.inkRect(ctx, p.x, p.y, p.w, 16, 3, mg, 3, '#ffd23f'); if (p.blinkIn > 0) { ctx.save(); ctx.globalAlpha = p.blinkIn * 3; ctx.fillStyle = '#fff'; ctx.fillRect(p.x - 6, p.y - 6, p.w + 12, 28); ctx.restore(); } },
    hazard: { interval: 11, make: W => SO.makeFalling(W, { n: 4, r: 14, speed: 1000, drift: 80, drawObj: (ctx, x, y, r, rot) => { ctx.save(); ctx.translate(x, y); ctx.rotate(rot); art.ink(ctx, () => art.poly(ctx, [0, -r * 1.6, r * 0.8, r * 0.4, -r * 0.6, r]), '#e8d8ff', 2.5); ctx.restore(); }, puff: '#e8d8ff' }) }
  };
})();
