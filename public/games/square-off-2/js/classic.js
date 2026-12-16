/* Square Off 2 — Classic look: when you play as Square (the Original), the whole fight is drawn like a
   modernized Square Off 1. Plain navy stage, lime square with its old guns, the pink square boss with its
   old turrets, and simple tailed bullets. Only rendering changes; the fight plays the same. */
'use strict';
(function () {
  const M = SO.M, A = SO.ARENA;
  const C = SO.CLASSIC = {
    bg: '#141925', bgIn: '#1c2436', bgOut: '#111722', dot: '#354055', frame: '#2b3548', bracket: '#4a5872', label: '#4a566c',
    lime: '#d5ff63', limeDark: '#a6bf67', olive: '#566341', oliveDark: '#596446', elec: '#8fe4ff', elecBase: '#397f93',
    pink: '#ff7187', pinkSoft: '#ff91a2', pinkCore: '#ffbdc8', mount: '#4d3342', mountEdge: '#aa6476', barrel: '#b67587', bossDark: '#582b3c',
    text: '#b7c4d5', white: '#f4f6ed', ink: '#161b26'
  };
  const WEAPON_COLORS = { railgun: '#baf4ff', flame: '#ffb16b', mortar: '#c9df80', disc: '#e3ff8a', prism: '#c9a4ff', gravity: '#b3a0ff', tesla: '#ffe78e', echo: '#e1bdff', drones: '#99ecff', ink: '#c9a4ff', cryo: '#baf4ff' };
  const ELECTRIC = ['laser', 'plasma', 'tesla', 'seeker', 'railgun', 'cryo'];
  const colorFor = id => WEAPON_COLORS[id] || (ELECTRIC.includes(id) ? C.elec : C.lime);
  function rounded(ctx, x, y, w, h, r, fill, stroke, lw = 1.5) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
  function circle(ctx, x, y, r, fill, stroke, lw = 1) { ctx.beginPath(); ctx.arc(x, y, Math.max(0.1, r), 0, Math.PI * 2); if (fill) { ctx.fillStyle = fill; ctx.fill(); } if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw; ctx.stroke(); } }
  function line(ctx, x1, y1, x2, y2, col, w = 1) { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  C.rounded = rounded; C.circle = circle; C.line = line;

  /* ---------- stage ---------- */
  let bgCache = null, bgScale = 0;
  C.drawStage = function (ctx, W) {
    const sc = W.renderScale || 1;
    if (!bgCache || bgScale !== sc) {
      bgCache = document.createElement('canvas'); bgCache.width = Math.round(SO.W * sc); bgCache.height = Math.round(SO.H * sc); bgScale = sc;
      const g = bgCache.getContext('2d'); g.scale(sc, sc);
      g.fillStyle = C.bg; g.fillRect(0, 0, SO.W, SO.H);
      const gr = g.createRadialGradient(SO.W * 0.55, SO.H * 0.5, 30, SO.W * 0.55, SO.H * 0.5, 700); gr.addColorStop(0, C.bgIn); gr.addColorStop(1, C.bgOut); g.fillStyle = gr; g.fillRect(0, 0, SO.W, SO.H);
      g.fillStyle = C.dot; g.globalAlpha = 0.4; for (let x = 36; x < SO.W; x += 48) for (let y = 36; y < SO.H; y += 48) g.fillRect(x, y, 1.5, 1.5); g.globalAlpha = 1;
      rounded(g, A.L - 6, A.T - 6, A.R - A.L + 12, A.B - A.T + 12, 6, null, C.frame);
      for (const [x, y, sx, sy] of [[A.L - 6, A.T - 6, 1, 1], [A.R + 6, A.T - 6, -1, 1], [A.L - 6, A.B + 6, 1, -1], [A.R + 6, A.B + 6, -1, -1]]) { line(g, x, y, x + sx * 26, y, C.bracket, 2); line(g, x, y, x, y + sy * 26, C.bracket, 2); }
      line(g, A.L, A.B, A.R, A.B, C.frame, 2);
    }
    ctx.drawImage(bgCache, 0, 0, SO.W, SO.H);
  };
  // drawn over the play area edges (replaces the theater proscenium); the HUD sits on the top strip
  C.drawFrame = function (ctx, W) {
    ctx.save();
    ctx.fillStyle = C.bgOut; ctx.fillRect(0, 0, SO.W, A.T - 8); ctx.fillRect(0, A.B + 8, SO.W, SO.H - A.B - 8); ctx.fillRect(0, 0, A.L - 8, SO.H); ctx.fillRect(A.R + 8, 0, SO.W - A.R - 8, SO.H);
    ctx.font = '11px "Courier New", monospace'; ctx.fillStyle = C.label; ctx.textBaseline = 'middle';
    ctx.textAlign = 'left'; ctx.fillText('ARENA / ' + String(W.round).padStart(3, '0'), A.L + 6, A.B + 20);
    ctx.textAlign = 'right'; ctx.fillText(W.arena.name.toUpperCase(), A.R - 6, A.B + 20);
    ctx.restore();
  };
  C.drawPlatform = function (ctx, p) {
    if (p.ghost) { ctx.save(); ctx.setLineDash([5, 6]); rounded(ctx, p.x, p.y, p.w, p.h || 14, 4, null, C.bracket); ctx.restore(); return; }
    if (p.warn && Math.floor(p.warn * 20) % 2) return;
    rounded(ctx, p.x, p.y, p.w, Math.min(p.h || 14, 44), 4, '#222b3c', C.bracket, 2); line(ctx, p.x + 6, p.y + 3, p.x + p.w - 6, p.y + 3, '#5d6c88', 1.5);
  };

  /* ---------- player guns (Square Off 1 attachments) ---------- */
  C.drawGuns = function (ctx, Pl, guns) {
    const x = Pl.x, y = Pl.y + (Pl.bodyOff || -4), a = Pl.aim || 0, n = guns.length;
    for (let i = 0; i < n; i++) {
      const g = guns[i], id = g.id, ma = a + (i - (n - 1) / 2) * 0.8, mx = x + Math.cos(ma) * 18, my = y + Math.sin(ma) * 18;
      const col = colorFor(id), elec = ELECTRIC.includes(id), kick = (g.recoil || 0) * 4;
      ctx.save(); ctx.translate(mx, my); ctx.rotate(a); ctx.translate(-kick, 0);
      rounded(ctx, -3, -5, 19, 10, 2, elec ? C.elecBase : id === 'rocket' ? '#51627d' : C.olive, col);
      if (id === 'railgun') { rounded(ctx, 9, -3, 24, 6, 2, '#447587', col); line(ctx, 12, 0, 34, 0, '#e4fcff', 1.5); }
      else if (id === 'disc' || id === 'gravity' || id === 'mortar' || id === 'sticky' || id === 'minelayer') { circle(ctx, 16, 0, 7, '#303d4a', col, 2); circle(ctx, 16, 0, 3, col); }
      else if (id === 'prism' || id === 'ink') { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(11, -8); ctx.lineTo(25, 0); ctx.lineTo(11, 8); ctx.lineTo(6, 0); ctx.closePath(); ctx.fill(); }
      else if (id === 'tesla') { ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(9, 0, 13, -Math.PI / 2, Math.PI / 2); ctx.stroke(); line(ctx, 9, -13, 9, 13, col, 1); line(ctx, 5, 0, 26, 0, col, 2); }
      else if (id === 'echo') { rounded(ctx, 12, -7, 12, 3, 1, col); rounded(ctx, 12, 4, 12, 3, 1, col); }
      else if (id === 'drones') { line(ctx, 5, -5, 5, -11, col, 2); circle(ctx, 5, -12, 2, col); }
      else if (id === 'plasma' || id === 'cryo') circle(ctx, 16, 0, 6, '#28596c', C.elec, 2);
      else if (id === 'blades' || id === 'boomerang' || id === 'saw' || id === 'whip') { line(ctx, 11, -7, 22, 0, C.lime, 3); line(ctx, 22, 0, 11, 7, C.lime, 3); }
      else { const k = id === 'scatter' ? 2 : id === 'gatling' || id === 'needle' ? 3 : 1; for (let j = 0; j < k; j++) rounded(ctx, 11, -2 + (j - (k - 1) / 2) * 4, 9, 3, 1, col); }
      ctx.restore();
    }
  };

  /* ---------- projectiles ---------- */
  C.drawPShot = function (ctx, s) {
    const id = s.src && SO.WEAPONS[s.src] ? s.src : null; const col = id ? colorFor(id) : (ELECTRIC.includes(s.kind) ? C.elec : C.lime);
    const sp = Math.max(1, Math.hypot(s.vx || 0, s.vy || 0)), r = Math.max(2.5, s.r || 4), tail = s.kind === 'rocket' ? 22 : 13;
    if (sp > 20) line(ctx, s.x - s.vx / sp * tail, s.y - s.vy / sp * tail, s.x, s.y, col + '66', r * 0.8);
    switch (s.kind) {
      case 'rocket': case 'mini': case 'seeker': case 'dart': case 'harpoon': ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx)); rounded(ctx, -9, -4, 17, 8, 3, col); ctx.restore(); break;
      case 'disc': case 'saw': case 'blade': case 'rang': ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((s.age || 0) * 18); for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; line(ctx, Math.cos(a) * r * 0.7, Math.sin(a) * r * 0.7, Math.cos(a + 0.2) * r * 1.4, Math.sin(a + 0.2) * r * 1.4, col, 2.5); } circle(ctx, 0, 0, r * 0.7, '#495839', col, 1.5); ctx.restore(); break;
      case 'orb': case 'wellorb': case 'shell': case 'mortar': case 'glob': circle(ctx, s.x, s.y, r + 5, null, col + '55', 2); circle(ctx, s.x, s.y, r, '#347486', col, 2); circle(ctx, s.x, s.y, r * 0.35, '#daf7ff'); break;
      case 'needle': line(ctx, s.x - s.vx / sp * 13, s.y - s.vy / sp * 13, s.x, s.y, col, 2); break;
      case 'cryo': case 'light': ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx)); ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(r * 1.8, 0); ctx.lineTo(0, -r); ctx.lineTo(-r, 0); ctx.lineTo(0, r); ctx.closePath(); ctx.fill(); ctx.restore(); break;
      default: circle(ctx, s.x, s.y, r + 2, col + '18'); circle(ctx, s.x, s.y, r, col);
    }
  };
  C.drawEShot = function (ctx, s) {
    const sp = Math.max(1, Math.hypot(s.vx || 0, s.vy || 0)), r = s.r || 6;
    if (sp > 20) line(ctx, s.x - s.vx / sp * 7, s.y - s.vy / sp * 7, s.x, s.y, '#ff71874d', r * 0.8);
    if (s.kind === 'missile') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate(Math.atan2(s.vy, s.vx)); rounded(ctx, -9, -4, 17, 8, 3, C.pink); line(ctx, -10, 0, -19 - Math.random() * 4, 0, C.pink, 3); ctx.restore(); return; }
    if (s.kind === 'shell' || s.kind === 'ball') { circle(ctx, s.x, s.y, r + 6, null, '#ff718740', 2); circle(ctx, s.x, s.y, r, '#773b54', C.pink, 2); circle(ctx, s.x, s.y, r * 0.35, '#ffc3d3'); if (s.timer != null && s.burstR) { ctx.save(); ctx.setLineDash([5, 5]); circle(ctx, s.x, s.y, s.burstR * (0.4 + 0.6 * (1 - s.timer / 0.9)), null, C.pinkSoft, 2); ctx.restore(); } return; }
    if (s.kind === 'blade' || s.kind === 'boomer') { ctx.save(); ctx.translate(s.x, s.y); ctx.rotate((s.age || 0) * 13); line(ctx, -r, -r * 0.8, r, 0, C.pink, 3); line(ctx, r, 0, -r, r * 0.8, C.pink, 3); ctx.restore(); return; }
    circle(ctx, s.x, s.y, r + 2, '#ff71871c'); circle(ctx, s.x, s.y, r, C.bossDark, C.pink, 2); circle(ctx, s.x, s.y, Math.max(1.5, r * 0.25), C.pinkCore);
  };

  /* ---------- the boss, as it looked in Square Off 1 ---------- */
  C.drawBoss = function (ctx, b, t) {
    const W = b.W, S = b.size * 0.82, h = S / 2, tp = W.targetPos(), aim = M.ang(b.x, b.y, tp.x, tp.y);
    const ids = b.attackIds.filter(id => !(b.mount[id] && b.mount[id].seg != null)), n = ids.length;
    ctx.save(); ctx.translate(b.x, b.y);
    if (b.teleFade != null) ctx.globalAlpha = 0.2 + 0.8 * b.teleFade;
    // turrets
    for (let i = 0; i < n; i++) {
      const id = ids[i], m = b.modules.find(mm => mm.id === id), broken = m && m.broken, glow = (b.wind[id] || 0) > 0;
      const mount = n === 1 ? aim : -Math.PI / 2 + i / n * Math.PI * 2, R = h + 6, mx = Math.cos(mount) * R, my = Math.sin(mount) * R;
      ctx.save(); if (broken) ctx.globalAlpha *= 0.4;
      if (id === 'ring' || id === 'spiral' || id === 'orbit') { circle(ctx, 0, 0, h + 18, null, '#ff71872d', 2); circle(ctx, mx, my, 12, '#42303d', '#a25b71', 2); circle(ctx, mx, my, 6, null, C.pinkSoft, 2); if (id === 'spiral') line(ctx, mx - 9, my, mx + 9, my, C.pinkSoft, 2); ctx.restore(); continue; }
      const aimed = ['turret', 'spread', 'sniper', 'burst', 'sweep'].includes(id);
      ctx.translate(mx, my); ctx.rotate(aimed ? aim : mount); rounded(ctx, -12, -10, 27, 20, 5, C.mount, glow ? '#ffd23f' : C.mountEdge);
      if (id === 'sweep' || id === 'laser' || id === 'beam') { rounded(ctx, 11, -6, 18, 12, 2, '#744151', '#ff8da0'); line(ctx, 17, -4, 17, 4, '#ffb5c1', 2); }
      else if (id === 'missiles' || id === 'swarm') { rounded(ctx, 5, -11, 19, 8, 2, '#bd7489'); rounded(ctx, 5, 3, 19, 8, 2, '#bd7489'); }
      else if (id === 'mines' || id === 'mortar' || id === 'flak') { circle(ctx, 5, 0, 10, '#54313f', '#cc7a91', 2); circle(ctx, 5, 0, 4, C.pink); }
      else if (id === 'boomer') { line(ctx, 7, -10, 22, 0, '#ef9bae', 4); line(ctx, 22, 0, 7, 10, '#ef9bae', 4); }
      else if (id === 'grid') { for (let j = 0; j < 4; j++) { const r = j / 4 * Math.PI * 2; line(ctx, 4, 0, 4 + Math.cos(r) * 19, Math.sin(r) * 19, '#cf8297', 5); } }
      else { const k = id === 'spread' ? 3 : id === 'turret' ? Math.min(3, 1 + ((b.bb.attacks.turret || {}).rapid || 0)) : 2; for (let j = 0; j < k; j++) rounded(ctx, 11, -3 + (j - (k - 1) / 2) * 8, 20, 6, 2, C.barrel); }
      ctx.restore();
    }
    // health pips from its classic "Bigger problem" upgrades
    const hp = b.bb.counts.ob_health || 0; for (let i = 0; i < Math.min(5, hp); i++) { rounded(ctx, -h - 12, -h * 0.5 + i * 11, 7, 8, 2, '#b9657d'); rounded(ctx, h + 5, -h * 0.5 + i * 11, 7, 8, 2, '#b9657d'); }
    // body
    ctx.save(); ctx.rotate(M.clamp((b.vx || 0) / 5000, -0.075, 0.075)); ctx.scale(b.sx || 1, b.sy || 1);
    const flash = b.face.hurt > 0.1 || b.frozen > 0; const body = b.frozen > 0 ? '#bfe9ff' : flash ? '#f6f8ed' : b.raging ? '#ff4d6a' : C.pink;
    rounded(ctx, -h, -h, S, S, S * 0.22, body);
    if (b.charging || b.exposed > 0) { ctx.save(); ctx.setLineDash([6, 5]); rounded(ctx, -h - 5, -h - 5, S + 10, S + 10, S * 0.26, null, b.exposed > 0 ? '#8fe4ff' : '#ffd23f', 2.5); ctx.restore(); }
    ctx.fillStyle = C.ink;
    const dizzy = b.stagger > 0 || b.frozen > 0;
    for (const dx of [-0.17, 0.17]) { ctx.beginPath(); if (b.face.blink > 0) ctx.ellipse(S * dx, -S * 0.025, S * 0.06, S * 0.015, 0, 0, 7); else if (dizzy) ctx.ellipse(S * dx, -S * 0.025, S * 0.05, S * 0.05, 0, 0, 7); else ctx.ellipse(S * dx, -S * 0.025, S * 0.047, S * 0.065, 0, 0, 7); ctx.fill(); }
    ctx.restore();
    if (b.exposed > 0) { ctx.font = '700 13px "Courier New", monospace'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#8fe4ff'; ctx.fillText('CORE OPEN  ×1.5', 0, -h - 22 + Math.sin(t * 9) * 2); }
    ctx.restore();
  };
})();
