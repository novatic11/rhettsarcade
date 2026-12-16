/* The Undercroft 2 — simulation: run state, rooms, movement, weapons, enemies, wardens, hazards. */
'use strict';
(() => {
const UC = window.UC, { W, H, FLOOR, LEFT, RIGHT, TOP, clamp, dist } = UC;
const TAU = Math.PI * 2, GRAV = 1250, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)];
const EB_COLOR = '#ff3d7f';

// ------------------------------------------------------------ Persistent data
const SAVE_KEY = 'undercroft2-save-v1', SET_KEY = 'undercroft2-settings-v1', RUN_KEY = 'undercroft2-run-v1';
const read = k => { try { return JSON.parse(localStorage.getItem(k)) || null; } catch { return null; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
function loadMeta() { const m = read(SAVE_KEY) || {}; return { embers: m.embers || 0, totalEmbers: m.totalEmbers || 0, best: m.best || 0, wins: m.wins || 0, runs: m.runs || 0, kills: m.kills || 0, up: m.up || {}, chars: m.chars || { lampwright: true }, seen: m.seen || { weapons: {}, relics: {}, enemies: {}, bosses: {} }, tutorial: m.tutorial || 0, daily: m.daily || {}, lastChar: m.lastChar || 'lampwright', bestTime: m.bestTime || 0 }; }
function loadSettings() { const s = read(SET_KEY) || {}; return { music: s.music ?? .7, sfx: s.sfx ?? .8, shake: s.shake ?? 1, numbers: s.numbers ?? true, preview: s.preview ?? true, flashes: s.flashes ?? true, muted: s.muted ?? false }; }
const G = UC.G = { mode: 'menu', meta: loadMeta(), settings: loadSettings(), audio: new UC.Audio(), time: 0, run: null, room: null, player: null, enemies: [], pb: [], eb: [], hazards: [], pickups: [], particles: [], shards: [], rings: [], bolts: [], texts: [], chests: [], doors: [], props: [], dust: [], hitstop: 0, slow: 0, slowScale: 1, shake: 0, flash: 0, flashColor: '#ffffff', hurtFlash: 0, panel: null, paused: false, mouse: { x: 640, y: 360 }, drag: null, god: false, cleared: false, roomTime: 0 };
G.saveMeta = () => write(SAVE_KEY, G.meta);
G.saveSettings = () => write(SET_KEY, G.settings);
G.saveRun = () => { if (!G.run || G.run.over) return; const r = { ...G.run }; delete r.s; write(RUN_KEY, r); };
G.loadRun = () => read(RUN_KEY);
G.clearRun = () => { try { localStorage.removeItem(RUN_KEY); } catch {} };
G.audio.setVolumes(G.settings.music, G.settings.sfx); G.audio.setMuted(G.settings.muted);
const sfx = (k, o) => G.audio.sfx(k, o);
UC.sfx = sfx;

// ------------------------------------------------------------ Run & stats
function computeStats() {
  const run = G.run, m = G.meta, ch = UC.CHAR[run.char];
  const s = { dmg: 1, rate: 1, crit: .05, critMult: 2, armor: ch.armor || 0, regen: 0, scrap: 1 + (ch.scrapMult || 0), flicks: ch.flicks + (m.up.flick || 0), zip: 1, projSpeed: 1, extraProj: 0, extraPierce: 0, extraBounce: 0, burnChance: 0, slowChance: 0, chainAll: 0, thorns: 0, killHeal: 0, roomHeal: 0, magnet: 120, luck: .5 * (m.up.lens || 0), discount: 0, execute: 0, momentum: 0, anchorNova: 0, landShock: 0, grazeScraps: 0, ward: 0, revive: 0, overcharge: 0, hourglass: 0, wisp: 0, flickGuard: 0, dmgTaken: 1, dark: 0, extraEnemies: 0 };
  s.dmg += .05 * (m.up.edge || 0) + (run.bonusDmg || 0);
  const add = src => { if (src?.s) for (const [k, v] of Object.entries(src.s)) s[k] = (s[k] || 0) + v; };
  for (const id of run.relics) add(UC.RELIC[id]);
  for (const id of run.curses) add(UC.CURSES[id]);
  if (run.omen) add(UC.OMEN[run.omen]);
  s.armor = Math.min(.6, s.armor); s.scrap = Math.max(.2, s.scrap); s.discount = Math.min(.6, s.discount);
  run.s = s; return s;
}
G.computeStats = computeStats;
function newRun(charId, daily) {
  const ch = UC.CHAR[charId], m = G.meta, seed = daily ? UC.hash('daily', new Date().toISOString().slice(0, 10)) : (Math.random() * 4294967296) >>> 0;
  const R = UC.R(UC.mulberry(seed)), middle = R.shuffle(UC.MIDDLE_BIOMES).slice(0, 2);
  const run = { v: 1, seed, rngState: seed ^ 0xa5a5a5a5, daily: !!daily, char: charId, biomes: ['ossuary', ...middle, 'ember'], act: 1, floor: 0, loop: 0, hp: 0, maxHp: ch.hp + 10 * (m.up.vit || 0), scraps: (ch.scraps || 0) + 25 * (m.up.pockets || 0), kills: 0, time: 0, dmgDealt: 0, grazes: 0, bosses: 0, rooms: 0, weapons: ch.weapons.map(w => ({ id: w.id, lvl: 1, affix: null })), slots: ch.slots, relics: [...(ch.relics || [])], curses: [], rerolls: (m.up.reroll || 0), bonusDmg: 0, node: { type: 'entry', act: 1, floor: 0 }, history: [], over: false };
  run.hp = run.maxHp;
  G.run = run; computeStats();
  for (const w of run.weapons) m.seen.weapons[w.id] = 1; for (const r of run.relics) m.seen.relics[r] = 1;
  m.runs++; m.lastChar = charId; G.saveMeta();
  return run;
}
G.newRun = newRun;
// Seeded stream for map and reward rolls (so the Daily Crypt matches for everyone).
function rr() { const run = G.run; const f = UC.mulberry(run.rngState); const v = f(); run.rngState = f.state(); return v; }
G.rr = rr; G.R = () => UC.R(rr);
G.depth = () => { const run = G.run, n = run.node; return Math.max(1, (n.act - 1) * 5 + Math.max(1, n.floor)) + run.loop * 20; };
G.biome = () => G.run.node.type === 'entry' ? 'narthex' : G.run.biomes[(G.run.node.act - 1) % 4];
// Which of the biome's two wardens waits at the end of this act. Seeded, so a Daily Crypt is the same for everyone.
G.warden = () => { const run = G.run, b = G.biome(), opts = UC.BIOME_WARDENS[b] || [UC.BIOME_BOSS[b]]; return opts[UC.hash(run.seed, 'warden', b, run.loop) % opts.length]; };
// Enemies are tougher, hit harder, move faster and attack more often than they used to.
G.hpScale = () => { const d = G.depth(); return 1.6 * (1 + .24 * (d - 1)) * Math.pow(1.3, G.run.loop); };
G.dmgScale = () => { const d = G.depth(); return 1.5 * (1 + .07 * (d - 1)) * Math.pow(1.12, G.run.loop); };
G.speedScale = () => Math.min(1.5, 1.12 + .02 * (G.depth() - 1));
G.aggro = () => Math.max(.5, .72 - .012 * (G.depth() - 1));

// ------------------------------------------------------------ Weapons
function wstats(w) {
  const b = UC.WEAPON[w.id], s = G.run.s, lvl = w.lvl, ws = { ...b, dmg: b.dmg * (1 + .3 * (lvl - 1)), rate: b.rate * (1 + .07 * (lvl - 1)), count: b.count || 1, pierce: b.pierce || 0, bounce: b.bounce || 0, crit: 0, radius: b.radius || 0 };
  const a = w.affix;
  if (a === 'twin') { if (ws.mode === 'orbit') ws.count++; else if (ws.mode === 'nova') ws.radius *= 1.3; else ws.count++; }
  if (a === 'searing') ws.burn = 1; if (a === 'frozen') ws.slow = 1; if (a === 'hungry') ws.leech = (ws.leech || 0) + 1.2;
  if (a === 'volatile' && !ws.explode) ws.explode = 58; if (a === 'swift') ws.rate *= 1.25; if (a === 'keen') ws.crit = .15; if (a === 'heavy') { ws.dmg *= 1.3; ws.speed = (ws.speed || 0) * .88; }
  if (ws.mode !== 'orbit' && ws.mode !== 'nova') ws.count += s.extraProj;
  ws.pierce += s.extraPierce; ws.bounce += s.extraBounce; ws.chain = (ws.chain || 0) + s.chainAll;
  ws.speed = (ws.speed || 600) * s.projSpeed;
  return ws;
}
G.wstats = wstats;
G.weaponName = w => (w.affix ? UC.AFFIXES[w.affix].name + ' ' : '') + UC.WEAPON[w.id].name;

function nearestEnemy(x, y, exclude, maxD = 1e9) {
  let best = null, bd = maxD;
  for (const e of G.enemies) { if (e.dead || e.spawn > 0 || e.submerged || exclude?.has(e.id)) continue; const d = Math.hypot(e.x - x, e.y - y); if (d < bd) { bd = d; best = e; } }
  return best;
}
G.nearestEnemy = nearestEnemy;
function spawnPB(x, y, a, ws, extra = {}) {
  const sp = ws.speed;
  G.pb.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, r: ws.explode ? 6 : ws.mode === 'return' ? 9 : ws.id === 'saw' ? 8 : 4.5, dmg: ws.dmg * G.run.s.dmg, pierce: ws.pierce, bounce: ws.bounce, explode: ws.explode || 0, burn: ws.burn, slow: ws.slow, poison: ws.poison, leech: ws.leech || 0, chain: ws.chain || 0, homing: ws.homing || 0, life: ws.mode === 'return' ? 3 : 1.6, color: ws.color, hit: new Set(), wid: ws.id, crit: ws.crit, lob: false, ret: ws.mode === 'return' ? { out: true, d: 0 } : null, spin: 0, ...extra });
}
function fireWeapon(w, ws, target) {
  const p = G.player, s = G.run.s, ox = p.x + p.face * 14, oy = p.y + 2;
  w.shots = (w.shots || 0) + 1;
  const over = s.overcharge && w.shots % 6 === 0;
  const extra = over ? { forceCrit: true, explode: Math.max(ws.explode || 0, 70) } : {};
  const lead = UC.clamp(dist(p, target) / ws.speed, 0, .35), tx = target.x + (target.vx || 0) * lead * .5, ty = target.y + (target.vy || 0) * lead * .5;
  const a = Math.atan2(ty - oy, tx - ox);
  if (ws.mode === 'lob') {
    const n = ws.count;
    for (let i = 0; i < n; i++) { const dx = tx - ox + (i - (n - 1) / 2) * 40, dy = ty - oy, t = clamp(Math.abs(dx) / 420, .45, 1.1), vx = dx / t, vy = (dy - .5 * 900 * t * t) / t; G.pb.push({ x: ox, y: oy, vx, vy, r: 7, dmg: ws.dmg * s.dmg, pierce: 0, bounce: 0, explode: ws.explode, burn: ws.burn, slow: ws.slow, poison: 0, leech: 0, chain: ws.chain, homing: 0, life: 2.5, color: ws.color, hit: new Set(), wid: ws.id, crit: ws.crit, lob: true, ...extra }); }
  } else if (ws.mode === 'burst') { w.burst = ws.count; w.burstT = 0; w.burstExtra = extra; }
  else {
    const n = ws.count, spread = ws.mode === 'spread' ? ws.spread : .1;
    for (let i = 0; i < n; i++) spawnPB(ox, oy, a + (i - (n - 1) / 2) * spread + (ws.homing ? rand(-.2, .2) : 0), ws, extra);
  }
  if (ws.mode !== 'burst') sfx('shot', { x: p.x, mode: ws.mode, weapon: ws.id, explode: ws.explode, chain: ws.chain, pierce: ws.pierce, homing: ws.homing });
  G.particles.push({ x: ox, y: oy, vx: 0, vy: 0, life: .08, max: .08, color: ws.color, r: 10, glow: true });
}
function updateWeapons(dt) {
  const run = G.run, s = run.s, p = G.player;
  for (const w of run.weapons) {
    const ws = wstats(w);
    if (ws.mode === 'orbit') {
      w.orbA = (w.orbA || 0) + dt * (2.4 + .25 * w.lvl) * s.rate;
      w.hitCd = w.hitCd || {};
      for (let i = 0; i < ws.count; i++) {
        const a = w.orbA + i / ws.count * TAU, ox = p.x + Math.cos(a) * ws.radius, oy = p.y + Math.sin(a) * ws.radius * .85;
        for (const e of G.enemies) { if (e.dead || e.spawn > 0 || e.submerged) continue; if (Math.hypot(e.x - ox, e.y - oy) < e.r + 13 && (w.hitCd[e.id] || 0) <= G.time) { w.hitCd[e.id] = G.time + .32; damageEnemy(e, ws.dmg * s.dmg, { wid: ws.id, burn: ws.burn, slow: ws.slow, leech: ws.leech, crit: ws.crit, dir: Math.atan2(e.y - p.y, e.x - p.x) }); sfx('orbit', { x: ox }); } }
        for (const b of G.eb) if (!b.dead && b.r <= 14 && Math.hypot(b.x - ox, b.y - oy) < b.r + 12) { b.dead = true; sfx('block', { x: ox }); emit(b.x, b.y, ws.color, 6, 120); }
      }
      continue;
    }
    w.cd = (w.cd ?? rand(.1, .4)) - dt * s.rate;
    if (w.burst > 0) {
      w.burstT -= dt;
      if (w.burstT <= 0) { const t = nearestEnemy(p.x, p.y); if (t) { const a = Math.atan2(t.y - p.y, t.x - p.x); spawnPB(p.x + p.face * 14, p.y + 2, a + rand(-.04, .04), ws, w.burstExtra || {}); sfx('shot', { x: p.x, mode: 'single', weapon: ws.id, pierce: ws.pierce }); } w.burst--; w.burstT = .07; }
    }
    if (w.cd > 0) continue;
    if (ws.mode === 'nova') {
      const any = G.enemies.some(e => !e.dead && e.spawn <= 0 && dist(e, p) < ws.radius + e.r);
      if (!any) { w.cd = .1; continue; }
      w.cd = 1 / ws.rate;
      G.rings.push({ x: p.x, y: p.y, r: 10, max: ws.radius, life: .35, maxLife: .35, color: ws.color, w: 6 });
      for (const e of G.enemies) if (!e.dead && e.spawn <= 0 && dist(e, p) < ws.radius + e.r) damageEnemy(e, ws.dmg * s.dmg, { wid: ws.id, crit: ws.crit, burn: ws.burn, slow: ws.slow });
      sfx('nova', { x: p.x }); continue;
    }
    const t = nearestEnemy(p.x, p.y);
    if (!t) { w.cd = .05; continue; }
    w.cd = 1 / ws.rate;
    fireWeapon(w, ws, t);
  }
  // Guardian Wisp relic.
  if (s.wisp) {
    G.wispA = (G.wispA || 0) + dt * 2.2; G.wispCd = (G.wispCd || 0) - dt;
    const wx = p.x + Math.cos(G.wispA) * 48, wy = p.y - 18 + Math.sin(G.wispA) * 30; G.wispPos = { x: wx, y: wy };
    for (const b of G.eb) if (!b.dead && b.r <= 14 && Math.hypot(b.x - wx, b.y - wy) < b.r + 11) { b.dead = true; sfx('block', { x: wx }); emit(b.x, b.y, '#bfe8ff', 6, 100); }
    if (G.wispCd <= 0) { const t = nearestEnemy(wx, wy); if (t) { G.wispCd = .55; const a = Math.atan2(t.y - wy, t.x - wx); G.pb.push({ x: wx, y: wy, vx: Math.cos(a) * 760, vy: Math.sin(a) * 760, r: 4, dmg: 11 * s.dmg * (1 + .05 * G.depth()), pierce: 0, bounce: 0, explode: 0, chain: 0, homing: 0, leech: 0, life: 1.4, color: '#bfe8ff', hit: new Set(), wid: 'wisp' }); } }
  } else G.wispPos = null;
}

// ------------------------------------------------------------ Effects
function emit(x, y, color, n = 8, force = 140, opts = {}) { for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(.3, 1) * force; G.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (opts.up || 0), life: rand(.25, .65) * (opts.life || 1), max: .65 * (opts.life || 1), color, r: rand(1.5, 3.5) * (opts.size || 1), grav: opts.grav ?? 300, glow: opts.glow }); } }
function shatter(x, y, colors, n, force = 260, size = 1) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), v = rand(.3, 1) * force, s = rand(4, 10) * size; G.shards.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 140, rot: rand(0, TAU), vr: rand(-12, 12), color: pick(colors), life: rand(1, 1.8), max: 1.8, pts: [[rand(-s, s * .3), rand(-s, -s * .2)], [rand(s * .2, s), rand(-s * .4, s * .6)], [rand(-s, 0), rand(s * .2, s)]] }); }
}
function floatText(x, y, text, color = '#fff4dc', size = 16, life = .8) { if (G.texts.length > 70) G.texts.shift(); G.texts.push({ x: x + rand(-6, 6), y, text, color, size, life, max: life, vy: -70 }); }
function addShake(n) { G.shake = Math.max(G.shake, n * G.settings.shake); }
function hitstop(t) { G.hitstop = Math.max(G.hitstop, t); }
UC.FX = { emit, shatter, floatText, addShake, hitstop };

// ------------------------------------------------------------ Damage
function damageEnemy(e, base, src = {}) {
  if (e.dead || e.spawn > 0 || e.submerged || e.intro) return 0;
  const run = G.run, s = run.s, p = G.player; let dmg = base, crit = false;
  if (src.forceCrit || (src.canCrit !== false && Math.random() < s.crit + (src.crit || 0))) { crit = true; dmg *= s.critMult; }
  if (s.momentum && Math.hypot(p.vx, p.vy) > 380) dmg *= 1 + s.momentum;
  if (e.def?.ai === 'shield' && e.exposed <= 0 && src.dir !== undefined && !src.ignoreShield) { const facing = Math.cos(src.dir) * -e.face; if (facing > .2) { dmg *= .25; if (Math.random() < .5) { sfx('block', { x: e.x }); emit(e.x + e.face * e.r, e.y, '#e0e8ff', 3, 90); } } }
  if (e.trait === 'armored') dmg *= .6;
  if (e.isBoss && e.armor) dmg *= e.armor;
  if (e.shieldHp > 0) { const absorbed = Math.min(e.shieldHp, dmg); e.shieldHp -= absorbed; dmg -= absorbed; e.shieldRegen = 4; if (e.shieldHp <= 0) { emit(e.x, e.y, '#ffe08a', 14, 160); sfx('crit', { x: e.x }); } }
  e.hp -= dmg; e.flash = .09; e.lastHit = G.time; run.dmgDealt += dmg;
  if (G.settings.numbers && dmg >= 1) floatText(e.x, e.y - e.r - 6, String(Math.round(dmg)), crit ? '#ffd24a' : '#fff4dc', crit ? 20 : 14, crit ? .9 : .65);
  sfx(crit ? 'crit' : 'hit', { x: e.x }); if (crit) hitstop(.025);
  emit(e.x, e.y, src.color || '#fff0c8', crit ? 7 : 3, crit ? 200 : 110, { glow: true, grav: 0 });
  if (src.burn || (s.burnChance && Math.random() < s.burnChance)) { e.burn = 3; e.burnDps = Math.max(e.burnDps || 0, base * .32 + 3); }
  if (src.slow || (s.slowChance && Math.random() < s.slowChance)) { e.slow = 2.5; }
  if (src.poison) { e.poison = 4; e.poisonDps = Math.min((e.poisonDps || 0) + base * .22, base * 2.2 + 10); }
  if (src.leech) { const before = run.hp; run.hp = Math.min(run.maxHp, run.hp + src.leech); if (run.hp > before + .9) G.healGlow = .3; }
  if (s.execute && !e.isBoss && e.hp > 0 && e.hp / e.max < s.execute) { e.hp = 0; floatText(e.x, e.y - e.r - 24, 'MERCY', '#ffb0b0', 13); }
  if (e.hp <= 0) killEnemy(e);
  return dmg;
}
G.damageEnemy = damageEnemy;
function chainFrom(e, dmg, n, color) {
  const hit = new Set([e.id]); let from = e;
  for (let k = 0; k < n; k++) {
    const nx = nearestEnemy(from.x, from.y, hit, 240); if (!nx) break; hit.add(nx.id);
    G.bolts.push({ pts: boltPts(from.x, from.y, nx.x, nx.y), life: .16, color: color || '#cfeeff' });
    damageEnemy(nx, dmg * .72, { canCrit: false, color }); from = nx; sfx('chain', { x: nx.x });
  }
}
function boltPts(x0, y0, x1, y1) { const pts = [[x0, y0]], n = 6; for (let i = 1; i < n; i++) { const t = i / n; pts.push([x0 + (x1 - x0) * t + rand(-12, 12), y0 + (y1 - y0) * t + rand(-12, 12)]); } pts.push([x1, y1]); return pts; }
function explodeAt(x, y, radius, dmg, color, owner = 'p') {
  G.rings.push({ x, y, r: 8, max: radius, life: .3, maxLife: .3, color, w: 8 }); G.particles.push({ x, y, vx: 0, vy: 0, life: .14, max: .14, color: '#fff4d0', r: radius * .7, glow: true });
  emit(x, y, color, 14, radius * 2.2, { glow: true }); sfx('explode', { x }); addShake(4);
  if (owner === 'p') { for (const e of G.enemies) if (!e.dead && Math.hypot(e.x - x, e.y - y) < radius + e.r) damageEnemy(e, dmg, { canCrit: false, color, ignoreShield: true }); }
  else if (Math.hypot(G.player.x - x, G.player.y - y) < radius + G.player.r * .6) hurtPlayer(dmg);
}
G.explodeAt = explodeAt;
function killEnemy(e) {
  if (e.dead) return; e.dead = true; e.hp = 0; G.lastKillX = e.x;
  const run = G.run, s = run.s, def = e.def;
  run.kills++;
  if (!e.isBoss) G.meta.seen.enemies[e.kind] = 1;
  const cols = e.isBoss ? ['#fff0c0', '#ffcf5a', ...(UC.BIOMES[G.biome()]?.glass || [])] : def.pal.concat(['#fff4dc']);
  shatter(e.x, e.y, cols, e.isBoss ? 70 : e.elite ? 26 : 14 + Math.round(e.r * .4), e.isBoss ? 520 : 280, e.isBoss ? 1.8 : e.elite ? 1.3 : 1);
  G.particles.push({ x: e.x, y: e.y, vx: 0, vy: 0, life: .16, max: .16, color: '#fff8e8', r: e.r * 2.4, glow: true });
  if (e.isBoss) { sfx('bosskill', { x: e.x }); hitstop(.3); addShake(18); G.flash = .6; G.flashColor = '#fff4dc'; G.slow = 1.4; G.slowScale = .25; }
  else { sfx('shatter', { x: e.x, big: e.elite }); hitstop(e.elite ? .08 : .035); addShake(e.elite ? 6 : 2.5); }
  // Scraps and the occasional heart.
  if (!e.minion) {
    const mod = G.room?.mod, quarry = e.kind === 'quarry', blood = e.elite && run.omen === 'bloodmoon';
    const base = (e.isBoss ? 60 : quarry ? 40 + G.depth() * 5 : e.elite ? 16 : 4 + Math.floor(G.depth() * .7)) * s.scrap * (mod === 'gilded' ? 2 : 1) * (mod === 'frenzied' ? 1.5 : 1) * (blood ? 2 : 1) * (e.champion ? 2 : 1), coins = Math.min(e.isBoss || quarry ? 18 : 8, Math.max(2, Math.round(base / 4)));
    for (let i = 0; i < coins; i++) G.pickups.push({ kind: 'scrap', x: e.x, y: e.y, vx: rand(-180, 180), vy: rand(-380, -160), value: base / coins, age: 0, rot: rand(0, TAU) });
    if (blood || e.champion || Math.random() < (e.elite ? .3 : mod === 'sanctified' ? .22 : .05)) G.pickups.push({ kind: 'heart', x: e.x, y: e.y, vx: rand(-60, 60), vy: -300, value: 8 + G.depth() * .3, age: 0, rot: 0 });
    if (quarry) { floatText(e.x, e.y - 30, 'CAUGHT!', '#ffd84a', 20); sfx('buy'); }
  }
  if (s.killHeal) run.hp = Math.min(run.maxHp, run.hp + s.killHeal);
  // On-death behaviours.
  if (def?.split && !e.minion) for (const sgn of [-1, 1]) { const m = spawnEnemy(def.split, clamp(e.x + sgn * 22, LEFT + 20, RIGHT - 20), e.y, { platform: e.platform, minion: true }); m.spawn = .05; m.cd = 1.2; }
  if (def?.volatile || e.trait === 'volatile' || (G.room?.mod === 'volatile' && !e.isBoss)) deathBurst(e, def?.volatile ? 6 : 8);
  if (e.isBoss) UC.Run?.bossKilled(e);
  UC.Run?.checkClear();
}
function deathBurst(e, n) { const off = rand(0, TAU); for (let i = 0; i < n; i++) { const a = off + i / n * TAU; enemyBullet(e.x, e.y, a, 160 * G.speedScale(), 8 * G.dmgScale(), { r: 6 }); } emit(e.x, e.y, '#ff8ac0', 10, 180); }
function hurtPlayer(dmg, opts = {}) {
  const run = G.run, p = G.player, s = run.s;
  if (!run || run.over || p.invuln > 0 || G.god || G.panel || UC.Run.isTransitioning()) return false;
  if (G.room.wardReady) { G.room.wardReady = false; p.invuln = .8; sfx('ward'); G.rings.push({ x: p.x, y: p.y, r: 10, max: 70, life: .35, maxLife: .35, color: '#9fe8ff', w: 5 }); floatText(p.x, p.y - 30, 'WARDED', '#9fe8ff', 14); return false; }
  const amount = Math.max(1, Math.round(dmg * (1 - s.armor) * s.dmgTaken));
  run.hp -= amount; p.invuln = .85; G.hurtFlash = .45; addShake(10); hitstop(.07); sfx('hurt'); emit(p.x, p.y, '#ff6a6a', 16, 220);
  floatText(p.x, p.y - 30, '-' + amount, '#ff6a6a', 18);
  if (s.thorns) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; G.pb.push({ x: p.x, y: p.y, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, r: 4, dmg: 20 * s.dmg, pierce: 1, bounce: 0, explode: 0, chain: 0, homing: 0, leech: 0, life: .7, color: '#ffb0c0', hit: new Set(), wid: 'thorn' }); }
  if (s.hourglass && !G.room.hourglassUsed && run.hp > 0 && run.hp < run.maxHp * .3) { G.room.hourglassUsed = true; G.slow = 3; G.slowScale = .5; floatText(p.x, p.y - 50, 'TIME SLOWS', '#ffe7a0', 16); sfx('revive'); }
  if (run.hp <= 0) {
    if (s.revive && !run.revived) { run.revived = true; run.hp = Math.round(run.maxHp * .5); p.invuln = 2.2; G.flash = .7; G.flashColor = '#ffd27a'; sfx('revive'); floatText(p.x, p.y - 40, 'REBORN', '#ffd27a', 22); for (const b of G.eb) b.dead = true; return true; }
    run.hp = 0; UC.Run.playerDied();
  }
  return true;
}
G.hurtPlayer = hurtPlayer;

// ------------------------------------------------------------ Enemies
let EID = 0;
function spawnEnemy(kind, x, y, opts = {}) {
  const def = UC.ENEMIES[kind], elite = !!opts.elite, hpm = G.hpScale() * (opts.hpMult || 1) * (G.run?.omen === 'hoard' ? 1.2 : 1);
  const e = { id: ++EID, kind, def, x, y, hx: x, hy: y, r: def.r * 1.15 * (elite ? 1.3 : 1), vx: 0, vy: 0, face: 1, t: rand(0, 6), cd: opts.cd ?? rand(1.3, 2.8), tele: 0, aim: null, flash: 0, burn: 0, burnDps: 0, poison: 0, poisonDps: 0, slow: 0, spawn: .6, platform: opts.platform || null, elite, trait: opts.trait || null, exposed: 0, shieldHp: 0, lunge: 0, minion: !!opts.minion, tx: G.player?.x || 640, ty: G.player?.y || 400 };
  e.max = e.hp = def.hp * hpm * (elite ? 2.7 : 1) * rand(.92, 1.1);
  if (opts.champion) { e.champion = true; e.elite = true; e.r *= 1.25; e.max = e.hp = e.max * 2.2; e.trait = opts.trait || 'armored'; }
  if (e.trait === 'shielded') { e.shieldMax = e.shieldHp = e.max * .35; }
  else if (G.room?.mod === 'ironclad' && kind !== 'quarry') { e.shieldMax = e.shieldHp = e.max * .3; }
  if (kind === 'quarry') { e.flee = e.fleeMax = 11; e.cd = 99; }
  G.enemies.push(e); return e;
}
G.spawnEnemy = spawnEnemy;
function enemyBullet(x, y, a, speed, dmg, o = {}) { if (G.eb.length > 260) return; G.eb.push({ x, y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, r: o.r || 6, dmg, life: o.life || 6, kind: o.kind || 'orb', homing: o.homing || 0, grav: o.grav || 0, bounce: o.bounce || 0, color: o.color || EB_COLOR, grazed: false, age: 0 }); }
G.enemyBullet = enemyBullet;
function aimAt(e, lead = .12) { const p = G.player; return Math.atan2(p.y + p.vy * lead * .4 - e.y, p.x + p.vx * lead - e.x); }
function groundUnder(x, y) { let gy = FLOOR; for (const pl of G.room.platforms) if (!pl.gone && x > pl.x && x < pl.x + pl.w && pl.y >= y - 4 && pl.y < gy) gy = pl.y; return gy; }
G.groundUnder = groundUnder;
function enemyAttack(e) {
  const a = e.def.atk, sp = (a.speed || 200) * G.speedScale(), dmg = (a.dmg || 10) * G.dmgScale(), n = a.count || 1;
  switch (a.p) {
    case 'aimed': case 'fan': { const base = aimAt(e), spread = a.spread || .25; for (let i = 0; i < n; i++) enemyBullet(e.x, e.y, base + (i - (n - 1) / 2) * spread, sp, dmg, { kind: e.kind === 'eel' ? 'bubble' : 'orb', r: e.kind === 'eel' ? 8 : 6 }); sfx('eshot', { x: e.x }); break; }
    case 'ring': { const off = rand(0, TAU); for (let i = 0; i < n; i++) enemyBullet(e.x, e.y, off + i / n * TAU, sp, dmg); sfx('eshot', { x: e.x, low: true }); break; }
    case 'spiral': { e.spin = (e.spin || 0) + .45; for (let i = 0; i < n; i++) enemyBullet(e.x, e.y, e.spin + i / n * TAU, sp, dmg, { kind: 'spore' }); e.burst = 1; e.burstT = .25; e.burstFn = () => { e.spin += .3; for (let i = 0; i < n; i++) enemyBullet(e.x, e.y, e.spin + i / n * TAU, sp, dmg, { kind: 'spore' }); }; sfx('eshot', { x: e.x, low: true }); break; }
    case 'burst': e.burst = n; e.burstT = 0; e.burstFn = () => { enemyBullet(e.x, e.y, aimAt(e) + rand(-.05, .05), sp, dmg); sfx('eshot', { x: e.x }); }; break;
    case 'lance': enemyBullet(e.x, e.y, e.aim ?? aimAt(e), sp, dmg, { kind: 'bolt', r: 4.5 }); sfx('eshot', { x: e.x }); break;
    case 'homing': for (let i = 0; i < n; i++) enemyBullet(e.x, e.y, aimAt(e) + (i - (n - 1) / 2) * .4, sp, dmg, { homing: 1.7, life: 4.5, r: 7, kind: 'wisp' }); sfx('eshot', { x: e.x }); break;
    case 'lob': { const p = G.player, gy = groundUnder(p.x, p.y); addHazard({ type: 'circle', x: p.x, y: gy, r: a.radius || 64, fuse: 1.05, active: .28, dmg, color: '#ff4a5a', src: 'mortar', shell: { x: e.x, y: e.y } }); sfx('eshot', { x: e.x, low: true }); break; }
    case 'beam': addHazard({ type: 'beam', x: e.x, y: e.y, a: e.aim ?? aimAt(e), len: 1700, w: 13, fuse: 0, active: .3, dmg, color: '#ff4a4a', owner: e }); sfx('beam', { x: e.x }); addShake(2); break;
    case 'slam': for (const dir of [-1, 1]) addHazard({ type: 'wave', x: e.x + dir * e.r, y: groundUnder(e.x, e.y - 5), dir, speed: 430, h: 44, life: 2.6, dmg, color: '#ff8a3a' }); addShake(7); sfx('explode', { x: e.x }); emit(e.x, e.y + e.r, '#ffb050', 16, 220); break;
  }
}
G.enemyAttack = enemyAttack;
function pickHome(e) { const p = G.player; for (let k = 0; k < 14; k++) { const x = rand(LEFT + 70, RIGHT - 70), y = rand(TOP + 70, FLOOR - 190), d = Math.hypot(x - p.x, y - p.y); if (d > 200 && d < 470) { e.hx = x; e.hy = y; return; } } }
function updateEnemy(e, dt) {
  const p = G.player, def = e.def, a = def.atk, slowF = e.slow > 0 ? .5 : 1, haste = (e.trait === 'hasted' ? 1.35 : 1) * (G.run.omen === 'swift' ? 1.15 : 1) * (G.room.mod === 'frenzied' ? 1.4 : 1), ai = def.ai;
  e.t += dt; e.tx = p.x; e.ty = p.y; e.flash = Math.max(0, e.flash - dt); e.slow = Math.max(0, e.slow - dt); e.exposed = Math.max(0, e.exposed - dt);
  if (e.spawn > 0) { e.spawn -= dt; return; }
  if (e.burn > 0) { e.burn -= dt; e.burnTick = (e.burnTick || 0) - dt; if (e.burnTick <= 0) { e.burnTick = .35; damageEnemy(e, e.burnDps * .35, { canCrit: false, color: '#ff8a3a' }); sfx('burn', { x: e.x }); if (e.dead) return; } }
  if (e.poison > 0) { e.poison -= dt; e.poisonTick = (e.poisonTick || 0) - dt; if (e.poisonTick <= 0) { e.poisonTick = .5; damageEnemy(e, e.poisonDps * .5, { canCrit: false, color: '#a8e070' }); if (e.dead) return; } else if (e.poison <= 0) e.poisonDps = 0; }
  if (e.shieldMax && e.shieldHp < e.shieldMax) { e.shieldRegen = (e.shieldRegen || 0) - dt; if (e.shieldRegen <= 0) e.shieldHp = Math.min(e.shieldMax, e.shieldHp + e.shieldMax * .25 * dt); }
  if (e.burst > 0) { e.burstT -= dt; if (e.burstT <= 0) { e.burstFn?.(); e.burst--; e.burstT = .12; } }
  const ready = G.roomTime > 1.1 && !G.bossIntro;
  const step = dt * slowF * haste;
  const startTele = () => { e.tele = .001; if (['lance', 'beam', 'dive'].includes(a.p)) e.aim = aimAt(e, .05); sfx('tele', { x: e.x, high: a.p === 'beam' || a.p === 'lance' }); };
  const teleTick = fire => { e.tele += step / (a.warn || .8); if (e.tele >= 1) { e.tele = 0; fire(); e.cd = (a.cd || 3) * G.aggro() * rand(.85, 1.15) / haste; e.aim = null; } };
  if (ai === 'walker' || ai === 'golem' || ai === 'shield') {
    const gy = (e.platform && !e.platform.gone ? e.platform.y : FLOOR) - e.r; e.y = gy;
    if (e.platform?.gone) e.platform = null;
    const lo = e.platform ? e.platform.x + e.r * .6 : LEFT + e.r, hi = e.platform ? e.platform.x + e.platform.w - e.r * .6 : RIGHT - e.r, dx = p.x - e.x;
    if (e.lunge > 0) {
      e.lunge -= dt; e.x = clamp(e.x + e.lvx * dt, lo, hi); e.lunging = true;
      if (dist(e, p) < e.r + p.r * .7) hurtPlayer(a.dmg * G.dmgScale());
      if (e.lunge <= 0) { e.lunging = false; if (def.shootAfterLunge) { e.burst = 3; e.burstT = .1; e.burstFn = () => { enemyBullet(e.x, e.y - 6, aimAt(e), 300 * G.speedScale(), 9 * G.dmgScale()); sfx('eshot', { x: e.x }); }; } }
    } else if (e.tele > 0) {
      if (ai === 'shield') e.face = Math.sign(dx) || 1;
      teleTick(() => {
        if (ai === 'walker') { e.lunge = .36; e.lvx = (Math.sign(dx) || 1) * 560 * haste; sfx('lunge', { x: e.x }); }
        else if (ai === 'golem') enemyAttack(e);
        else { enemyAttack(e); e.exposed = 1.2; }
      });
    } else {
      e.face = Math.sign(dx) || e.face;
      if (Math.abs(dx) > 50) e.x = clamp(e.x + Math.sign(dx) * def.speed * step, lo, hi);
      e.cd -= step;
      if (ready && e.cd <= 0 && (ai !== 'walker' || (Math.abs(dx) < 340 && Math.abs(p.y - e.y) < 240))) startTele();
      else if (e.cd <= 0 && ai === 'walker') e.cd = .4;
    }
    return;
  }
  if (ai === 'diver') {
    if (e.dive > 0) {
      e.dive -= dt; e.x += Math.cos(e.aim) * a.speed * G.speedScale() * dt; e.y += Math.sin(e.aim) * a.speed * G.speedScale() * dt; e.face = Math.sign(Math.cos(e.aim)) || 1;
      if (dist(e, p) < e.r + p.r * .7) hurtPlayer(a.dmg * G.dmgScale());
      if (e.x < LEFT + e.r || e.x > RIGHT - e.r || e.y < TOP + e.r || e.y > FLOOR - e.r) { e.dive = 0; e.x = clamp(e.x, LEFT + e.r, RIGHT - e.r); e.y = clamp(e.y, TOP + e.r, FLOOR - e.r); emit(e.x, e.y, def.pal[0], 8, 140); }
      if (e.dive <= 0) { e.aim = null; pickHome(e); }
      return;
    }
    if (e.tele <= 0) { e.x += (e.hx + Math.sin(e.t * 1.3) * 40 - e.x) * Math.min(1, dt * 1.2 * slowF); e.y += (e.hy + Math.cos(e.t * 1.7) * 26 - e.y) * Math.min(1, dt * 1.2 * slowF); e.face = Math.sign(p.x - e.x) || 1; }
    if (e.tele > 0) teleTick(() => { e.dive = .75; e.aim = e.aim ?? aimAt(e); sfx('lunge', { x: e.x }); e.tele = 0; });
    else { e.cd -= step; if (ready && e.cd <= 0) startTele(); }
    if (e.dive > 0) e.cd = (a.cd || 3) * G.aggro() * rand(.85, 1.15) / haste;
    return;
  }
  // The Gilded Quarry never attacks. It runs from you and escapes when its time is up.
  if (ai === 'quarry') {
    e.flee -= dt; e.face = Math.sign(e.x - p.x) || 1;
    if (!e.homeT || G.time > e.homeT || Math.hypot(e.hx - p.x, e.hy - p.y) < 200) {
      e.homeT = G.time + rand(.9, 1.6); let best = 0;
      for (let k = 0; k < 16; k++) { const x = rand(LEFT + 70, RIGHT - 70), y = rand(TOP + 70, FLOOR - 140), d = Math.hypot(x - p.x, y - p.y); if (d > best) { best = d; e.hx = x; e.hy = y; } }
    }
    const sp = 2.4 * slowF; e.x += (e.hx - e.x) * Math.min(1, dt * sp); e.y += (e.hy + Math.sin(e.t * 5) * 12 - e.y) * Math.min(1, dt * sp);
    e.x = clamp(e.x, LEFT + e.r, RIGHT - e.r); e.y = clamp(e.y, TOP + e.r, FLOOR - e.r - 30);
    if (Math.random() < .4) G.particles.push({ x: e.x + rand(-8, 8), y: e.y + rand(-8, 8), vx: 0, vy: 30, life: .4, max: .4, color: '#ffd84a', r: 4, glow: true });
    if (e.flee <= 0) { e.dead = true; emit(e.x, e.y, '#ffd84a', 24, 260, { glow: true }); sfx('tele', { x: e.x, high: true }); UC.Run?.toast('The quarry slipped away with its scraps.'); UC.Run?.checkClear(); }
    return;
  }
  // Flyers, turrets, blinkers, mortars, lasers, healers.
  if (ai === 'flyer' || ai === 'blinker' || ai === 'healer') {
    if (!e.homeT || G.time > e.homeT) { e.homeT = G.time + rand(2, 3.5); if (ai !== 'healer' || !e.platform) pickHome(e); }
    if (!e.platform) {
      const sp = (def.speed || 1) * slowF * haste;
      e.x += (e.hx + Math.sin(e.t * 1.1 * sp) * 70 - e.x) * Math.min(1, dt * .9 * sp);
      e.y += (e.hy + Math.cos(e.t * 1.6 * sp) * 34 - e.y) * Math.min(1, dt * .9 * sp);
      e.x = clamp(e.x, LEFT + e.r, RIGHT - e.r); e.y = clamp(e.y, TOP + e.r, FLOOR - e.r - 40);
    }
    e.face = Math.sign(p.x - e.x) || e.face;
  }
  if (ai === 'healer') {
    e.healT = (e.healT || 0) - dt;
    if (e.healTarget && !e.healTarget.dead && e.healT > 0) { e.healTarget.hp = Math.min(e.healTarget.max, e.healTarget.hp + e.healTarget.max * .2 * dt); if (Math.random() < .3) emit(e.healTarget.x, e.healTarget.y, '#9fffd0', 1, 50); }
    else e.healTarget = null;
    if (!e.healTarget && e.healT < -2.5) { const hurt = G.enemies.filter(o => o !== e && !o.dead && !o.isBoss && o.hp < o.max * .9 && dist(o, e) < 520).sort((x, y) => x.hp / x.max - y.hp / y.max)[0]; if (hurt) { e.healTarget = hurt; e.healT = 1.6; } }
  }
  if (ai === 'blinker' && e.tele > 0 && !e.blink) { for (let k = 0; k < 12; k++) { const x = rand(LEFT + 80, RIGHT - 80), y = rand(TOP + 80, FLOOR - 200); if (Math.hypot(x - p.x, y - p.y) > 220) { e.blink = { x, y }; break; } } }
  if (e.tele > 0) {
    teleTick(() => {
      if (ai === 'blinker' && e.blink) { emit(e.x, e.y, def.pal[0], 12, 140); e.x = e.hx = e.blink.x; e.y = e.hy = e.blink.y; emit(e.x, e.y, def.pal[0], 12, 140); e.blink = null; e.homeT = G.time + 2.5; }
      enemyAttack(e);
    });
  } else { e.cd -= step; if (ready && e.cd <= 0) startTele(); }
}

// ------------------------------------------------------------ Hazards
function addHazard(h) { h.maxFuse = h.fuse; h.hitP = false; G.hazards.push(h); return h; }
G.addHazard = addHazard;
function segDist(px, py, x0, y0, x1, y1) { const dx = x1 - x0, dy = y1 - y0, l2 = dx * dx + dy * dy || 1, t = clamp(((px - x0) * dx + (py - y0) * dy) / l2, 0, 1); return Math.hypot(px - x0 - dx * t, py - y0 - dy * t); }
function updateHazards(dt) {
  const p = G.player;
  for (const h of G.hazards) {
    if (h.type === 'wave') {
      h.x += h.dir * h.speed * dt; h.life -= dt; if (h.x < LEFT || h.x > RIGHT) h.life = 0;
      if (Math.random() < .6) emit(h.x, h.y - 6, h.color, 1, 60, { up: 120 });
      if (!h.hitP && Math.abs(p.x - h.x) < 20 && p.y + p.r > h.y - h.h && p.y - p.r < h.y + 4) { h.hitP = true; hurtPlayer(h.dmg); }
      if (h.owner === 'p') for (const e of G.enemies) if (!e.dead && !e.isBoss && Math.abs(e.x - h.x) < 22 && e.y + e.r > h.y - h.h && !(h.hitE ||= new Set()).has(e.id)) { h.hitE.add(e.id); damageEnemy(e, h.dmg, { canCrit: false }); }
      continue;
    }
    if (h.owner && h.type === 'beam' && !h.owner.dead) { h.x = h.owner.x; h.y = h.owner.y; }
    if (h.fuse > 0) { h.fuse -= dt; if (h.fuse <= 0) activateHazard(h); continue; }
    if (h.av) h.a += h.av * dt;
    h.active -= dt;
    if (!h.hitP) {
      let hit = false;
      if (h.type === 'circle') hit = Math.hypot(p.x - h.x, p.y - h.y) < h.r + p.r * .55;
      else if (h.type === 'column') hit = Math.abs(p.x - h.x) < h.w / 2 + 3 && p.y > (h.top || TOP);
      else if (h.type === 'band') hit = p.y + p.r * .6 > h.y0 && p.y - p.r * .6 < h.y1;
      else if (h.type === 'beam') hit = segDist(p.x, p.y, h.x, h.y, h.x + Math.cos(h.a) * h.len, h.y + Math.sin(h.a) * h.len) < h.w / 2 + p.r * .45;
      if (hit) { h.hitP = !h.multi; hurtPlayer(h.dmg); }
    }
  }
  G.hazards = G.hazards.filter(h => h.type === 'wave' ? h.life > 0 : (h.fuse > 0 || h.active > 0));
}
function activateHazard(h) {
  if (h.type === 'circle') { emit(h.x, h.y, h.color, 16, 260, { glow: true }); G.rings.push({ x: h.x, y: h.y, r: 4, max: h.r, life: .25, maxLife: .25, color: h.color, w: 6 }); sfx('explode', { x: h.x }); addShake(3); }
  if (h.type === 'circle' && h.src === 'anvil') { for (const dir of [-1, 1]) addHazard({ type: 'wave', x: h.x + dir * 20, y: FLOOR, dir, speed: 420, h: 40, life: 2.6, dmg: h.dmg * .8, color: '#ff7a2a' }); addShake(6); }
  if (h.type === 'column') { emit(h.x, FLOOR - 10, h.color, 12, 200, { up: 200 }); sfx(h.src === 'geyser' ? 'splash' : 'explode', { x: h.x }); addShake(2); }
  if (h.type === 'band') { sfx('splash'); addShake(5); }
  if (h.type === 'beam') { sfx('beam', { x: h.x }); }
}

// ------------------------------------------------------------ Wardens
function makeBoss(id) {
  const def = UC.BOSSES[id], act = G.run.node.act, scale = (1.6 + .2 * (act - 1)) * (1 + .28 * (act - 1)) * Math.pow(1.6, G.run.loop) * (id === 'rival' ? (1 + .12 * G.depth()) : 1) * (G.run.omen === 'wardens' && id !== 'rival' ? 1.3 : 1);
  const b = { id: ++EID, kind: id, isBoss: true, bossId: id, name: def.name, def: { pal: ['#ffffff'], name: def.name }, x: 640, y: 220, r: def.r, max: def.hp * scale, hp: def.hp * scale, vx: 0, vy: 0, face: -1, t: 0, phase: 1, cur: null, rest: 1.6, last: null, flash: 0, burn: 0, burnDps: 0, poison: 0, poisonDps: 0, slow: 0, spawn: 0, tele: 0, exposed: 0, shieldHp: 0, intro: true };
  if (id === 'bishop') { b.side = 1; b.x = 1060; b.y = FLOOR - 110; }
  if (id === 'astrolabe') { b.x = 640; b.y = 300; }
  if (id === 'bloom') { b.x = 640; b.y = 400; b.petals = 8; }
  if (id === 'saint') { b.x = 640; b.y = 210; }
  if (id === 'rival') { b.x = 1000; b.y = FLOOR - b.r; b.state = 'pick'; b.face = -1; }
  if (id === 'digger') { b.x = 1000; b.y = FLOOR - b.r * 1.25; }
  if (id === 'siren') { b.x = 640; b.y = 240; }
  if (id === 'carillon') { b.x = 640; b.y = 168; }
  if (id === 'mothqueen') { b.x = 900; b.y = 260; b.hx = 900; b.hy = 260; }
  if (id === 'abbot') { b.x = 640; b.y = 230; b.hx = 640; }
  G.enemies.push(b); G.meta.seen.bosses[id] = 1; return b;
}
G.makeBoss = makeBoss;
const once = (a, key, at) => { if (a.t >= at && !a.done[key]) { a.done[key] = true; return true; } return false; };
const BOSS_ATTACKS = {
  choir: { 1: ['ring', 'volley', 'rain', 'summon'], 2: ['ring', 'volley', 'rain', 'spiral', 'summon'], 3: ['spiral', 'rain', 'ring', 'volley'] },
  bishop: { 1: ['tide', 'bubbles', 'eels', 'geysers'], 2: ['tide', 'bubbles', 'eels', 'geysers', 'submerge'], 3: ['tide', 'geysers', 'eels', 'bubbles', 'submerge'] },
  astrolabe: { 1: ['lasers', 'gears', 'clock'], 2: ['lasers', 'gears', 'clock', 'drones'], 3: ['lasers', 'clock', 'gears', 'drones'] },
  bloom: { 1: ['spiral', 'roots', 'pollen'], 2: ['spiral', 'roots', 'pollen', 'sporelings'], 3: ['petals', 'roots', 'spiral', 'pollen'] },
  saint: { 1: ['firewave', 'meteors', 'lance', 'teleport'], 2: ['firewave', 'meteors', 'halo', 'lance', 'teleport'], 3: ['halo', 'meteors', 'firewave', 'lance', 'teleport'] },
  digger: { 1: ['slam', 'coffins', 'graves', 'summon'], 2: ['slam', 'coffins', 'graves', 'burrow', 'summon'], 3: ['burrow', 'skulls', 'slam', 'graves', 'coffins'] },
  siren: { 1: ['hymn', 'lure', 'rain'], 2: ['hymn', 'lure', 'rain', 'mirror'], 3: ['whirl', 'hymn', 'rain', 'mirror', 'lure'] },
  carillon: { 1: ['pendulum', 'toll', 'hammers'], 2: ['pendulum', 'toll', 'hammers', 'cuckoos'], 3: ['pendulum', 'peal', 'hammers', 'toll', 'cuckoos'] },
  mothqueen: { 1: ['blink', 'wings', 'dust'], 2: ['blink', 'wings', 'dust', 'brood'], 3: ['flurry', 'wings', 'dust', 'blink', 'brood'] },
  abbot: { 1: ['anvils', 'brand', 'sparks', 'slag'], 2: ['anvils', 'brand', 'sparks', 'slag', 'crucible'], 3: ['crucible', 'anvils', 'brand', 'slag', 'sparks'] }
};
const SUMMONS = ['summon', 'drones', 'sporelings', 'cuckoos', 'brood'];
function blinkSpot(minD = 260) { const p = G.player; for (let k = 0; k < 16; k++) { const x = rand(LEFT + 120, RIGHT - 120), y = rand(TOP + 90, FLOOR - 230); if (Math.hypot(x - p.x, y - p.y) > minD) return { x, y }; } return { x: 640, y: 220 }; }
function bossShoot(b, a, sp, dmg, o) { enemyBullet(b.x, b.y, a, sp * G.speedScale(), dmg * G.dmgScale(), o); }
function liveAdds() { return G.enemies.filter(e => !e.dead && !e.isBoss).length; }
function updateBoss(b, dt) {
  b.t += dt; b.flash = Math.max(0, b.flash - dt);
  if (b.burn > 0) { b.burn -= dt; b.burnTick = (b.burnTick || 0) - dt; if (b.burnTick <= 0) { b.burnTick = .35; damageEnemy(b, b.burnDps * .35, { canCrit: false, color: '#ff8a3a' }); } }
  if (b.poison > 0) { b.poison -= dt; b.poisonTick = (b.poisonTick || 0) - dt; if (b.poisonTick <= 0) { b.poisonTick = .5; damageEnemy(b, b.poisonDps * .5, { canCrit: false, color: '#a8e070' }); } }
  if (b.dead) return;
  if (b.bossId === 'rival') return updateRival(b, dt);
  const ratio = b.hp / b.max, newPhase = ratio < .33 ? 3 : ratio < .66 ? 2 : 1;
  if (newPhase !== b.phase) { b.phase = newPhase; G.flash = .25; G.flashColor = '#ffffff'; sfx('roar'); addShake(10); UC.Run?.toast(newPhase === 3 ? `${b.name} is enraged!` : `${b.name} changes pattern.`); if (b.bossId === 'bloom' && newPhase === 3) b.petals = 8; }
  const p = G.player, id = b.bossId, t = b.t;
  // Movement.
  if (id === 'choir') { b.x += (640 + Math.sin(t * .45) * 280 - b.x) * Math.min(1, dt * 1.5); b.y = 200 + Math.sin(t * .9) * 26; }
  if (id === 'astrolabe') { b.x = 640 + Math.sin(t * .35) * 220; b.y = 290 + Math.sin(t * .7) * 60; }
  if (id === 'saint' && !b.tp) { b.y += (b.hy ?? 210) - b.y > 0 ? Math.min(60 * dt, (b.hy ?? 210) - b.y) : 0; b.x += Math.sin(t * .8) * 30 * dt; }
  if (id === 'bishop') { if (b.submerged) { b.subT -= dt; if (b.subT <= 0) { b.submerged = false; b.side *= -1; b.x = b.side > 0 ? 1060 : 220; sfx('splash', { x: b.x }); emit(b.x, FLOOR - 30, '#9ff0e0', 20, 240, { up: 240 }); } } b.y = FLOOR - 110 + Math.sin(t * 1.2) * 8; b.face = Math.sign(p.x - b.x) || -1; }
  if (id === 'digger' && !b.submerged) { const walk = !b.cur || b.cur.name === 'coffins' || b.cur.name === 'summon' || b.cur.name === 'skulls'; b.face = Math.sign(p.x - b.x) || b.face; if (walk && !G.bossIntro && Math.abs(p.x - b.x) > 90) b.x = clamp(b.x + b.face * (b.phase === 3 ? 88 : 60) * dt, LEFT + b.r, RIGHT - b.r); b.y = FLOOR - b.r * 1.25 - Math.abs(Math.sin(t * 4)) * 3; }
  if (id === 'siren') { if (b.cur?.name !== 'lure') { b.x += (640 + Math.sin(t * .4) * 320 - b.x) * Math.min(1, dt * 1.2); b.y += (235 + Math.sin(t * .9) * 36 - b.y) * Math.min(1, dt * 2); } b.face = Math.sign(p.x - b.x) || -1; }
  if (id === 'carillon') { b.x = 640 + Math.sin(t * .3) * 90; b.y = 168 + Math.sin(t * 1.1) * 5; b.ring = Math.max(0, (b.ring || 0) - dt * 2); }
  if (id === 'mothqueen') { b.x += (b.hx + Math.sin(t * 1.3) * 40 - b.x) * Math.min(1, dt * 1.5); b.y += (b.hy + Math.cos(t * 2.1) * 22 - b.y) * Math.min(1, dt * 1.5); b.face = Math.sign(p.x - b.x) || -1; }
  if (id === 'abbot') { b.x += ((b.hx ?? 640) - b.x) * Math.min(1, dt * .8); b.y = 225 + Math.sin(t * .9) * 18; b.face = Math.sign(p.x - b.x) || -1; }
  if (G.bossIntro) return;
  if (!b.cur) {
    b.rest -= dt * (b.phase === 3 ? 1.35 : b.phase === 2 ? 1.15 : 1);
    if (b.rest <= 0 && !b.submerged) { const list = BOSS_ATTACKS[id][b.phase].filter(n => n !== b.last && (!SUMMONS.includes(n) || liveAdds() < 3)); const name = pick(list.length ? list : BOSS_ATTACKS[id][b.phase]); b.cur = { name, t: 0, done: {}, dur: 2 }; b.last = name; if (id === 'abbot') b.hx = clamp(640 + rand(-320, 320), LEFT + 200, RIGHT - 200); }
    return;
  }
  const a = b.cur; a.t += dt; b.tele = 0; b.jaw = Math.max(0, (b.jaw || 0) - dt * 3);
  const dmg = 1, ph = b.phase;
  switch (id + ':' + a.name) {
    case 'choir:ring': a.dur = 1.6; b.jaw = Math.min(1, a.t / .8); b.tele = Math.min(1, a.t / .8); if (once(a, 'tele', 0)) sfx('tele', { x: b.x }); if (once(a, 'f1', .8)) { const off = rand(0, TAU); for (let i = 0; i < 18; i++) bossShoot(b, off + i / 18 * TAU, 190, 11 * dmg); sfx('eshot', { low: true, x: b.x }); } if (ph > 1 && once(a, 'f2', 1.15)) { const off = rand(0, TAU); for (let i = 0; i < 18; i++) bossShoot(b, off + i / 18 * TAU, 160, 11); } break;
    case 'choir:volley': a.dur = 1.9; for (const [k, at] of [['a', .55], ['b', .9], ['c', 1.25]]) if (once(a, k, at)) { const base = aimAt(b, .2); for (let i = -1; i <= 1; i++) bossShoot(b, base + i * .17, 300, 12); if (ph > 1) for (const s of [-.4, .4]) bossShoot(b, base + s, 260, 10); sfx('eshot', { x: b.x }); b.jaw = 1; } break;
    case 'choir:rain': { a.dur = ph > 1 ? 2.6 : 1.8; const waves = ph > 1 ? [0, .9] : [0]; waves.forEach((w0, wi) => { if (once(a, 'w' + wi, w0)) { const n = ph > 1 ? 6 : 5, gap = Math.floor(rand(0, n)); for (let i = 0; i < n; i++) { if (i === gap) continue; const x = LEFT + 70 + (RIGHT - LEFT - 140) * (i + .5) / n + rand(-25, 25); addHazard({ type: 'column', x, w: 74, fuse: 1.05, active: .3, dmg: 14 * G.dmgScale(), color: '#ffcf8a', src: 'bones' }); } sfx('warn'); } }); break; }
    case 'choir:summon': a.dur = 1.1; if (once(a, 's', .5)) { for (const x of [LEFT + 80, RIGHT - 80]) { const e = spawnEnemy(G.depth() > 4 ? 'rattler' : 'skulker', x, FLOOR - 20, {}); e.cd = 1.5; } sfx('roar'); } break;
    case 'choir:spiral': a.dur = 2.8; b.jaw = 1; a.acc = (a.acc || 0) + dt; while (a.acc > .085 && a.t > .4 && a.t < 2.6) { a.acc -= .085; b.spin = (b.spin || 0) + .23; for (const o of [0, Math.PI]) bossShoot(b, b.spin + o, 210, 10, { r: 5 }); if (ph > 2) bossShoot(b, -b.spin * 1.3, 170, 10, { r: 5 }); } if (once(a, 's', .4)) sfx('roar'); break;
    case 'bishop:tide': a.dur = 2.2; if (once(a, 'h', 0)) { addHazard({ type: 'band', y0: FLOOR - 175, y1: FLOOR + 40, fuse: 1.25, active: .55, dmg: 16 * G.dmgScale(), color: '#5fe8d8', src: 'tide' }); sfx('roar'); UC.Run?.toast('The tide rises — get above the waterline!'); } break;
    case 'bishop:bubbles': a.dur = 1.6; if (once(a, 'f', .5)) { const base = aimAt(b); for (let i = 0; i < (ph > 1 ? 12 : 9); i++) bossShoot(b, base + (i - 4.5) * .2, rand(110, 170), 11, { r: 12, kind: 'bubble', homing: .4, life: 7 }); sfx('splash', { x: b.x }); } break;
    case 'bishop:eels': a.dur = 1.5; for (const [k, at] of [['a', .4], ['b', .7], ['c', 1.0]]) if (once(a, k, at)) { bossShoot(b, aimAt(b) + rand(-.5, .5), 230, 12, { homing: 1.9, life: 4, r: 8, kind: 'wisp' }); sfx('eshot', { x: b.x }); } break;
    case 'bishop:geysers': { a.dur = ph > 1 ? 2.4 : 1.6; const waves = ph > 1 ? [0, .8] : [0]; waves.forEach((w0, wi) => { if (once(a, 'g' + wi, w0)) { const xs = [p.x]; while (xs.length < 4) { const x = rand(LEFT + 60, RIGHT - 60); if (xs.every(o => Math.abs(o - x) > 120)) xs.push(x); } for (const x of xs) addHazard({ type: 'column', x, w: 70, fuse: .95, active: .45, dmg: 14 * G.dmgScale(), color: '#7ff0e0', src: 'geyser' }); sfx('warn'); } }); break; }
    case 'bishop:submerge': a.dur = 1.1; if (once(a, 's', .1)) { b.submerged = true; b.subT = .9; sfx('splash', { x: b.x }); emit(b.x, FLOOR - 30, '#9ff0e0', 18, 220, { up: 200 }); } break;
    case 'astrolabe:lasers': { a.dur = 3.2; const n = ph > 2 ? 4 : 2; if (once(a, 'h', 0)) { const base = aimAt(b) + Math.PI / 2, dir = Math.random() < .5 ? 1 : -1; for (let i = 0; i < n; i++) addHazard({ type: 'beam', x: b.x, y: b.y, a: base + i / n * TAU, len: 1700, w: 16, fuse: 1.1, active: 1.9, av: dir * (ph > 1 ? .75 : .6), dmg: 14 * G.dmgScale(), color: '#ff5a3a', owner: b, multi: false }); sfx('tele', { x: b.x, high: true }); } break; }
    case 'astrolabe:gears': a.dur = 1.4; if (once(a, 'f', .5)) { const base = aimAt(b); for (let i = 0; i < (ph > 1 ? 4 : 3); i++) bossShoot(b, base + (i - 1) * .5, 300, 13, { r: 15, kind: 'gear', bounce: 4, life: 7 }); sfx('eshot', { x: b.x, low: true }); } break;
    case 'astrolabe:clock': { a.dur = 1.8; const waves = ph > 1 ? [.5, 1.1] : [.5]; waves.forEach((w0, wi) => { if (once(a, 'c' + wi, w0)) { const n = 30, gapAt = rand(0, TAU); for (let i = 0; i < n; i++) { const ang = i / n * TAU; let d = Math.abs(((ang - gapAt + Math.PI) % TAU + TAU) % TAU - Math.PI); if (d < .42) continue; bossShoot(b, ang, 165, 11, { r: 6 }); } sfx('eshot', { x: b.x, low: true }); } }); break; }
    case 'astrolabe:drones': a.dur = 1.2; if (once(a, 'd', .4)) { for (let i = 0; i < 2; i++) { const e = spawnEnemy('drone', b.x + (i ? 80 : -80), b.y, {}); e.cd = 1.6; pickHome(e); } sfx('tele', { x: b.x }); } break;
    case 'bloom:spiral': a.dur = 2.8; a.acc = (a.acc || 0) + dt; while (a.acc > .12 && a.t > .3 && a.t < 2.6) { a.acc -= .12; b.spin = (b.spin || 0) + .19; const arms = ph > 1 ? 4 : 3; for (let i = 0; i < arms; i++) bossShoot(b, b.spin + i / arms * TAU, 175, 10, { kind: 'spore', r: 6 }); } break;
    case 'bloom:roots': { a.dur = 2; for (const [k, at] of [['a', .1], ['b', .55], ['c', 1.0]]) if (once(a, k, at)) { addHazard({ type: 'circle', x: p.x + rand(-20, 20), y: groundUnder(p.x, p.y), r: 66, fuse: .8, active: .32, dmg: 14 * G.dmgScale(), color: '#c080ff', src: 'roots' }); sfx('tele', { x: p.x }); } break; }
    case 'bloom:pollen': a.dur = 1.7; for (const [k, at] of [['a', .4], ['b', .8], ['c', 1.2]]) if (once(a, k, at)) { const base = aimAt(b); for (let i = -3; i <= 3; i++) bossShoot(b, base + i * .14, 260, 10, { kind: 'spore', r: 5 }); sfx('eshot', { x: b.x }); } break;
    case 'bloom:sporelings': a.dur = 1.2; if (once(a, 's', .4)) { for (const x of [b.x - 140, b.x + 140, b.x]) { const e = spawnEnemy('sporeling', clamp(x, LEFT + 40, RIGHT - 40), FLOOR - 14, {}); e.cd = 1.4; } sfx('roar'); } break;
    case 'bloom:petals': a.dur = 2.2; if (once(a, 'p', .7)) { b.petals = 0; for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) bossShoot(b, i / 8 * TAU + b.t * .2 + k * .06, 150 + k * 40, 13, { r: 9, kind: 'petal' }); sfx('shatter', { big: true, x: b.x }); addShake(6); } if (once(a, 'r', 2)) b.petals = 8; break;
    case 'saint:firewave': a.dur = 2.4; if (once(a, 'w', .6)) { for (const dir of [-1, 1]) addHazard({ type: 'wave', x: b.x, y: FLOOR, dir, speed: 480, h: 52, life: 3, dmg: 16 * G.dmgScale(), color: '#ff7a2a' }); if (ph > 1) for (const pl of G.room.platforms) if (!pl.gone) addHazard({ type: 'wave', x: pl.x + 4, y: pl.y, dir: 1, speed: 260, h: 40, life: pl.w / 260, dmg: 14 * G.dmgScale(), color: '#ff7a2a', bound: pl }); sfx('explode', { x: b.x }); addShake(8); } if (once(a, 'w2', 1.5) && ph > 2) for (const dir of [-1, 1]) addHazard({ type: 'wave', x: b.x, y: FLOOR, dir, speed: 520, h: 52, life: 3, dmg: 16 * G.dmgScale(), color: '#ff7a2a' }); break;
    case 'saint:meteors': { a.dur = 2.2; const n = ph > 1 ? 8 : 6; if (once(a, 'm', 0)) { for (let i = 0; i < n; i++) { const x = i === 0 ? p.x : rand(LEFT + 60, RIGHT - 60), y = i === 0 ? clamp(p.y, TOP + 80, FLOOR - 20) : rand(TOP + 120, FLOOR - 30); addHazard({ type: 'circle', x, y, r: 70, fuse: 1.0 + i * .08, active: .3, dmg: 15 * G.dmgScale(), color: '#ff6a2a', src: 'meteor' }); } sfx('warn'); } break; }
    case 'saint:halo': a.dur = 3.2; a.acc = (a.acc || 0) + dt; while (a.acc > .1 && a.t > .4 && a.t < 3) { a.acc -= .1; b.spin = (b.spin || 0) + .15; for (let i = 0; i < 6; i++) bossShoot(b, b.spin + i / 6 * TAU, 190, 11, { r: 6, kind: 'fire' }); if (ph > 2) bossShoot(b, -b.spin * 1.6, 150, 11, { r: 6, kind: 'fire' }); } break;
    case 'saint:lance': { a.dur = 2.6; for (const [k, at] of [['a', 0], ['b', .75], ['c', 1.5]]) if (once(a, k, at)) { addHazard({ type: 'beam', x: b.x, y: b.y, a: aimAt(b, .1), len: 1700, w: 22, fuse: .7, active: .3, dmg: 18 * G.dmgScale(), color: '#ffb040', owner: b }); sfx('tele', { x: b.x, high: true }); } break; }
    case 'saint:teleport': a.dur = .9; if (once(a, 'tp', .3)) { emit(b.x, b.y, '#ffb040', 24, 260); let x = 640, y = 210; for (let k = 0; k < 10; k++) { x = rand(LEFT + 160, RIGHT - 160); y = rand(TOP + 110, 330); if (Math.abs(x - p.x) > 220) break; } b.x = x; b.hy = y; b.y = y; emit(b.x, b.y, '#ffb040', 24, 260); sfx('nova', { x: b.x }); } break;
    // The Gravedigger: a walking warden that shakes the floor and comes up from under it.
    case 'digger:slam': a.dur = ph > 1 ? 1.9 : 1.4; b.raise = a.t < .7 ? a.t / .7 : (ph > 1 && a.t < 1.25 ? (a.t - .7) / .55 : 0); b.tele = b.raise; if (once(a, 'tele', 0)) sfx('tele', { x: b.x });
      for (const [k, at, sp] of [['s1', .7, 470], ['s2', 1.25, 380]]) { if (k === 's2' && ph < 2) continue; if (once(a, k, at)) { for (const dir of [-1, 1]) addHazard({ type: 'wave', x: b.x + dir * b.r, y: FLOOR, dir, speed: sp, h: 48, life: 3, dmg: 16 * G.dmgScale(), color: '#e8c890' }); emit(b.x + b.face * b.r, FLOOR, '#c8a070', 22, 260, { up: 220 }); sfx('explode', { x: b.x }); addShake(9); } } break;
    case 'digger:coffins': { a.dur = 2.1; const n = ph > 1 ? 3 : 2; for (let i = 0; i < n; i++) if (once(a, 'c' + i, .3 + i * .45)) { const tx = i === 0 ? clamp(p.x, LEFT + 60, RIGHT - 60) : clamp(p.x + rand(-260, 260), LEFT + 60, RIGHT - 60); addHazard({ type: 'circle', x: tx, y: groundUnder(tx, p.y), r: 72, fuse: 1.05, active: .3, dmg: 15 * G.dmgScale(), color: '#e0b070', src: 'coffin', shell: { x: b.x, y: b.y - b.r } }); sfx('eshot', { x: b.x, low: true }); b.jaw = 1; } break; }
    case 'digger:graves': { a.dur = 2.6; if (once(a, 'g', .1)) { const n = 9, dir = b.x > 640 ? -1 : 1, gap = Math.floor(rand(2, n - 2)), cw = (RIGHT - LEFT - 120) / n; for (let i = 0; i < n; i++) { if (i === gap || (ph < 2 && i === gap + 1)) continue; const k = dir > 0 ? i : n - 1 - i; addHazard({ type: 'column', x: LEFT + 60 + cw * (k + .5), w: cw + 4, fuse: .85 + i * .13, active: .28, dmg: 14 * G.dmgScale(), color: '#efe2c6', src: 'grave' }); } sfx('warn'); } break; }
    case 'digger:burrow': a.dur = 2.3; if (once(a, 'down', .25)) { b.submerged = true; emit(b.x, FLOOR, '#a08060', 26, 260, { up: 260 }); sfx('land', { x: b.x }); addShake(5); }
      if (once(a, 'mark', .7)) { a.tx = clamp(p.x, LEFT + 80, RIGHT - 80); addHazard({ type: 'circle', x: a.tx, y: FLOOR - 20, r: 88, fuse: .9, active: .3, dmg: 18 * G.dmgScale(), color: '#e0b070', src: 'mound' }); sfx('warn'); }
      if (once(a, 'up', 1.6)) { b.submerged = false; b.x = a.tx ?? b.x; for (let k = 0; k < (ph > 1 ? 2 : 1); k++) { const off = rand(0, TAU); for (let i = 0; i < 14; i++) { const ang = off + i / 14 * TAU; if (Math.sin(ang) > .3) continue; bossShoot(b, ang, 210 - k * 60, 11, { r: 6, color: '#efe2c6' }); } } emit(b.x, FLOOR, '#c8a070', 30, 320, { up: 320 }); addShake(10); sfx('roar'); } break;
    case 'digger:summon': a.dur = 1.1; b.raise = Math.min(1, a.t * 2); if (once(a, 's', .5)) { for (const x of [LEFT + 80, RIGHT - 80]) { const e = spawnEnemy(G.depth() > 4 ? 'rattler' : 'skulker', x, FLOOR - 20, {}); e.cd = 1.5; } sfx('roar'); } break;
    case 'digger:skulls': a.dur = 1.8; for (const [k, at] of [['a', .4], ['b', .8], ['c', 1.2]]) if (once(a, k, at)) { const dir = Math.sign(p.x - b.x) || 1; for (let i = 0; i < 3; i++) bossShoot(b, -Math.PI / 2 + dir * (.35 + i * .25), rand(330, 420), 12, { r: 9, grav: 520, bounce: 2, life: 5, color: '#efe2c6' }); sfx('eshot', { x: b.x }); b.jaw = 1; } break;
    // The Siren Abbess: song rings with a gap, a pull toward her, and rain from the vault.
    case 'siren:hymn': { a.dur = 2.3; const waves = ph > 1 ? [.4, .95, 1.5] : [.4, 1.1]; waves.forEach((w0, wi) => { if (once(a, 'h' + wi, w0)) { const n = 26, gapAt = aimAt(b) + rand(-1.1, 1.1); for (let i = 0; i < n; i++) { const ang = i / n * TAU, d = Math.abs(((ang - gapAt + Math.PI) % TAU + TAU) % TAU - Math.PI); if (d < .4) continue; bossShoot(b, ang, 150, 11, { r: 8, kind: 'bubble' }); } sfx('eshot', { x: b.x, low: true }); b.jaw = 1; } }); break; }
    case 'siren:lure': { a.dur = 2.8; b.tele = a.t < 2.4 ? 1 : 0; if (once(a, 's', 0)) { sfx('tele', { x: b.x }); if (!b.luredOnce) { b.luredOnce = true; UC.Run?.toast('The Abbess sings you closer. Pull away from her!'); } }
      if (a.t > .4 && a.t < 2.4) { const dx = b.x - p.x, dy = b.y - p.y, d = Math.hypot(dx, dy) || 1; if (d > 80) { const f = (ph > 2 ? 640 : 500) * dt; p.vx += dx / d * f; p.vy += dy / d * f * .6; } if (Math.random() < dt * 14) G.particles.push({ x: p.x + rand(-30, 30), y: p.y + rand(-30, 30), vx: dx / d * 220, vy: dy / d * 220, life: .5, max: .5, color: '#9ff0e0', r: 4, glow: true }); a.acc = (a.acc || 0) + dt; while (a.acc > .5) { a.acc -= .5; const off = rand(0, TAU); for (let i = 0; i < 6; i++) bossShoot(b, off + i / 6 * TAU, 110, 10, { r: 9, kind: 'bubble', life: 6 }); } }
      break; }
    case 'siren:rain': { a.dur = ph > 1 ? 2.8 : 2.0; const waves = ph > 1 ? [0, .7, 1.4] : [0, .8]; waves.forEach((w0, wi) => { if (once(a, 'r' + wi, w0)) { const gx = rand(LEFT + 120, RIGHT - 120); for (let x = LEFT + 20; x < RIGHT; x += 46) { if (Math.abs(x - gx) < 80) continue; enemyBullet(x + rand(-6, 6), TOP + 6, Math.PI / 2, rand(170, 210) * G.speedScale(), 10 * G.dmgScale(), { r: 6, kind: 'bubble', life: 6 }); } sfx('splash'); } }); break; }
    case 'siren:mirror': a.dur = 1.9; b.mirror = a.t < 1.5 ? 1 : 0; for (const [k, at] of [['a', .5], ['b', 1.2]]) if (once(a, k, at)) { const mx = 1280 - b.x; for (const sx of [b.x, mx]) { const base = Math.atan2(p.y - b.y, p.x - sx); for (let i = -3; i <= 3; i++) enemyBullet(sx, b.y, base + i * .13, 260 * G.speedScale(), 11 * G.dmgScale(), { r: 6, color: '#9ff0e0' }); } emit(mx, b.y, '#9ff0e0', 16, 180); sfx('eshot', { x: b.x }); b.jaw = 1; } break;
    case 'siren:whirl': a.dur = 2.8; a.acc = (a.acc || 0) + dt; while (a.acc > .11 && a.t > .3 && a.t < 2.6) { a.acc -= .11; b.spin = (b.spin || 0) + .21; for (let i = 0; i < 3; i++) bossShoot(b, b.spin + i / 3 * TAU, 170, 10, { r: 7, kind: 'bubble' }); } break;
    // The Carillon: a swinging pendulum, tolling rings and hammers that strike in order.
    case 'carillon:pendulum': { a.dur = ph > 1 ? 4.2 : 3.4; const spd = ph > 2 ? 2.3 : 1.85; if (once(a, 'h', 0)) { a.side = Math.random() < .5 ? 1 : -1; const mk = () => addHazard({ type: 'beam', x: b.x, y: b.y, a: Math.PI / 2, len: 480, w: 24, fuse: 1.0, active: a.dur - 1.0, dmg: 16 * G.dmgScale(), color: '#ffcf5a', owner: b }); a.beams = [mk()]; if (ph > 2) a.beams.push(mk()); sfx('tele', { x: b.x }); }
      a.beams.forEach((h, i) => { h.a = Math.PI / 2 + (i ? -1 : 1) * a.side * 1.2 * Math.cos(Math.max(0, a.t - 1.0) * spd); }); b.pends = a.beams.map(h => h.a); break; }
    case 'carillon:toll': a.dur = ph > 1 ? 2.4 : 1.8; for (const [k, at, off] of [['a', .5, 0], ['b', 1.1, .5], ['c', 1.7, 0]]) { if (ph < 2 && k === 'c') continue; if (once(a, k, at)) { const n = 18; b.tollOff = b.tollOff ?? rand(0, TAU); for (let i = 0; i < n; i++) bossShoot(b, b.tollOff + (i + off) / n * TAU, 175, 11, { r: 7 }); sfx('roar'); addShake(4); b.ring = 1; } } break;
    case 'carillon:hammers': { a.dur = ph > 1 ? 3.1 : 2.5; const n = 8, dirs = ph > 1 ? [1, -1] : [Math.random() < .5 ? 1 : -1]; dirs.forEach((dir, wi) => { if (once(a, 'w' + wi, wi * 1.1)) { const gap = Math.floor(rand(1, n - 1)), cw = (RIGHT - LEFT) / n; for (let i = 0; i < n; i++) { if (i === gap) continue; const k = dir > 0 ? i : n - 1 - i; addHazard({ type: 'column', x: LEFT + cw * (k + .5), w: cw - 6, fuse: .75 + i * .16, active: .25, dmg: 14 * G.dmgScale(), color: '#ffcf5a', src: 'hammer' }); } sfx('warn'); } }); break; }
    case 'carillon:cuckoos': a.dur = 1.2; b.ring = Math.max(b.ring || 0, .6); if (once(a, 'd', .4)) { for (let i = 0; i < 2; i++) { const e = spawnEnemy('drone', b.x + (i ? 90 : -90), b.y + 40, {}); e.cd = 1.6; pickHome(e); } sfx('tele', { x: b.x }); } break;
    case 'carillon:peal': a.dur = 2.8; b.ring = 1; a.acc = (a.acc || 0) + dt; while (a.acc > .09 && a.t > .4 && a.t < 2.6) { a.acc -= .09; b.spin = (b.spin || 0) + .24; for (let i = 0; i < 3; i++) bossShoot(b, b.spin + i / 3 * TAU, 200, 10, { r: 5 }); } if (once(a, 's', .4)) sfx('roar'); break;
    // The Moth Queen: telegraphed blinks, scissoring wing beams and drifting dust.
    case 'mothqueen:blink': { const hops = ph > 2 ? 2 : 1; a.dur = .4 + hops * .9; for (let k = 0; k < hops; k++) { if (once(a, 'pick' + k, k * .9)) { b.blink = blinkSpot(); sfx('tele', { x: b.blink.x, high: true }); }
      if (once(a, 'go' + k, k * .9 + .75) && b.blink) { emit(b.x, b.y, '#e6c0ff', 18, 200); b.x = b.hx = b.blink.x; b.y = b.hy = b.blink.y; b.blink = null; emit(b.x, b.y, '#e6c0ff', 18, 200); const base = aimAt(b), n = ph > 1 ? 9 : 7; for (let i = 0; i < n; i++) bossShoot(b, base + (i - (n - 1) / 2) * .16, 280, 11, { r: 6, kind: 'petal' }); sfx('eshot', { x: b.x }); } } b.tele = b.blink ? 1 : 0; break; }
    case 'mothqueen:wings': a.dur = 3.0; b.wings = 1; if (once(a, 'h', 0)) { const base = aimAt(b), sets = ph > 1 ? [0, Math.PI] : [0]; for (const o of sets) for (const s of [-1, 1]) addHazard({ type: 'beam', x: b.x, y: b.y, a: base + o + s * .7, len: 1700, w: 14, fuse: 1.0, active: 1.8, av: -s * (ph > 1 ? .55 : .42), dmg: 14 * G.dmgScale(), color: '#d8a0ff', owner: b }); sfx('tele', { x: b.x, high: true }); } break;
    case 'mothqueen:dust': { a.dur = 2.6; b.wings = 1; const gap = ph > 1 ? .13 : .18; a.acc = (a.acc || 0) + dt; while (a.acc > gap && a.t > .3 && a.t < 2.4) { a.acc -= gap; bossShoot(b, rand(0, TAU), rand(70, 110), 10, { r: 7, kind: 'spore', homing: .55, life: 6.5, color: '#e6c0ff' }); } break; }
    case 'mothqueen:brood': a.dur = 1.2; if (once(a, 's', .4)) { for (const dx of [-90, 90]) { const e = spawnEnemy('moth', clamp(b.x + dx, LEFT + 60, RIGHT - 60), clamp(b.y, TOP + 80, FLOOR - 200), {}); e.cd = 1.8; } sfx('roar'); } break;
    case 'mothqueen:flurry': a.dur = 2.4; for (let k = 0; k < 3; k++) { if (once(a, 'pick' + k, k * .7)) { b.blink = blinkSpot(220); sfx('tele', { x: b.blink.x, high: true }); }
      if (once(a, 'go' + k, k * .7 + .55) && b.blink) { emit(b.x, b.y, '#e6c0ff', 14, 180); b.x = b.hx = b.blink.x; b.y = b.hy = b.blink.y; b.blink = null; const off = rand(0, TAU); for (let i = 0; i < 14; i++) bossShoot(b, off + i / 14 * TAU, 190, 11, { r: 6, kind: 'petal' }); sfx('eshot', { x: b.x }); } } b.tele = b.blink ? 1 : 0; break;
    // The Forge Abbot: anvils, level brands, rising slag and showers of sparks.
    case 'abbot:anvils': { const n = ph > 2 ? 4 : ph > 1 ? 3 : 2; a.dur = .8 + n * .4; for (let i = 0; i < n; i++) if (once(a, 'a' + i, i * .4)) { const x = i === 0 ? clamp(p.x, LEFT + 60, RIGHT - 60) : rand(LEFT + 80, RIGHT - 80); addHazard({ type: 'circle', x, y: FLOOR - 28, r: 58, fuse: 1.05, active: .25, dmg: 17 * G.dmgScale(), color: '#ff8a3a', src: 'anvil' }); sfx('warn'); } b.raise = Math.min(1, a.t * 2); break; }
    case 'abbot:brand': { const n = ph > 1 ? 3 : 2; a.dur = .5 + n * .75; for (let i = 0; i < n; i++) if (once(a, 'b' + i, i * .75)) { if (ph > 2 && i === 1) { const x = clamp(p.x, LEFT + 30, RIGHT - 30); addHazard({ type: 'beam', x, y: TOP, a: Math.PI / 2, len: FLOOR - TOP, w: 24, fuse: .85, active: .3, dmg: 17 * G.dmgScale(), color: '#ffb040' }); } else { const y = clamp(p.y + (i ? rand(-170, 170) : 0), TOP + 40, FLOOR - 20); addHazard({ type: 'beam', x: LEFT, y, a: 0, len: RIGHT - LEFT, w: 22, fuse: .85, active: .3, dmg: 17 * G.dmgScale(), color: '#ffb040' }); } sfx('tele', { x: 640, high: true }); } b.jaw = 1; break; }
    case 'abbot:slag': a.dur = 2.4; if (once(a, 'h', 0)) { addHazard({ type: 'band', y0: FLOOR - (ph > 2 ? 200 : 160), y1: FLOOR + 40, fuse: 1.3, active: .6, dmg: 17 * G.dmgScale(), color: '#ff6a2a', src: 'slag' }); sfx('roar'); if (!b.slagTold) { b.slagTold = true; UC.Run?.toast('Molten slag is rising. Get up high!'); } } break;
    case 'abbot:sparks': a.dur = 2.0; for (const [k, at] of [['a', .4], ['b', 1.0]]) if (once(a, k, at)) { const n = ph > 1 ? 14 : 10; for (let i = 0; i < n; i++) bossShoot(b, -Math.PI / 2 + rand(-1.25, 1.25), rand(260, 420), 11, { r: 6, kind: 'fire', grav: 420, life: 5 }); sfx('explode', { x: b.x }); b.jaw = 1; addShake(3); } break;
    case 'abbot:crucible': a.dur = 3.0; a.acc = (a.acc || 0) + dt; while (a.acc > .12 && a.t > .4 && a.t < 2.8) { a.acc -= .12; b.spin = (b.spin || 0) + .17; for (let i = 0; i < 5; i++) bossShoot(b, b.spin + i / 5 * TAU, 180, 11, { r: 6, kind: 'fire' }); if (ph > 2) bossShoot(b, -b.spin * 1.5, 150, 11, { r: 6, kind: 'fire' }); } break;
    default: a.dur = 0.1;
  }
  if (a.t >= a.dur) { b.cur = null; b.rest = id === 'saint' || id === 'abbot' ? .75 : 1.0; b.jaw = 0; b.raise = 0; b.pends = null; b.mirror = 0; b.wings = 0; b.blink = null; b.tele = 0; }
}
function updateRival(b, dt) {
  const p = G.player, anchors = G.room.anchors;
  if (G.bossIntro) return;
  const ph = b.hp < b.max * .5 ? 2 : 1;
  b.face = Math.sign(p.x - b.x) || b.face;
  if (b.state === 'pick') {
    const opts = anchors.filter(a => Math.hypot(a.x - p.x, a.y - p.y) > 220 && Math.hypot(a.x - b.x, a.y - b.y) > 120);
    b.target = opts.length ? pick(opts) : pick(anchors); b.state = 'zip'; sfx('grapple', { x: b.x });
  } else if (b.state === 'zip') {
    const tx = b.target.x, ty = b.target.y + 16, dx = tx - b.x, dy = ty - b.y, len = Math.hypot(dx, dy), step = 920 * dt * (b.slow > 0 ? .5 : 1);
    if (len < step + 4) { b.x = tx; b.y = ty; b.state = 'hold'; b.hold = ph > 1 ? .35 : .5; b.shots = ph > 1 ? 2 : 1; sfx('attach', { x: b.x }); }
    else { b.x += dx / len * step; b.y += dy / len * step; if (Math.random() < .5) G.particles.push({ x: b.x, y: b.y, vx: 0, vy: 0, life: .25, max: .25, color: '#7fb8ff', r: 6, glow: true }); }
  } else if (b.state === 'hold') {
    b.hold -= dt; b.tele = 1 - Math.max(0, b.hold) / .5;
    if (b.hold <= 0) {
      const base = aimAt(b, .15); for (let i = -1; i <= 1; i++) bossShoot(b, base + i * .09, 380, 12, { r: 5, color: '#5aa8ff' }); sfx('eshot', { x: b.x }); b.shots--;
      if (b.shots > 0) b.hold = .3; else { b.tele = 0; b.state = Math.random() < .3 ? 'drop' : 'pick'; b.vy = 0; }
    }
  } else if (b.state === 'drop') {
    b.vy += GRAV * dt; b.y += b.vy * dt; if (b.y >= FLOOR - b.r) { b.y = FLOOR - b.r; b.state = 'recover'; b.rec = .6; emit(b.x, FLOOR, '#7fb8ff', 10, 120); sfx('land', { x: b.x }); }
  } else if (b.state === 'recover') { b.rec -= dt; b.exposedVis = true; if (b.rec <= 0) { b.state = 'pick'; b.exposedVis = false; } }
}
G.updateBoss = updateBoss;

// ------------------------------------------------------------ Player
function playerStep(dt) {
  const p = G.player, run = G.run, s = run.s, room = G.room;
  p.invuln = Math.max(0, p.invuln - dt); p.squash *= Math.pow(.002, dt); p.tilt = 0;
  if (s.regen && run.hp < run.maxHp) run.hp = Math.min(run.maxHp, run.hp + s.regen * dt);
  const zip = 1150 * s.zip;
  if (p.grapple) {
    const a = p.grapple, tx = a.x, ty = a.y + 16, dx = tx - p.x, dy = ty - p.y, len = Math.hypot(dx, dy), step = zip * dt;
    p.face = Math.sign(dx) || p.face; p.tilt = Math.atan2(dy, dx) * .15 * p.face;
    if (len <= step + 3) {
      p.x = tx; p.y = ty; p.vx = p.vy = 0; p.grapple = null; p.hang = a; p.hold = .2; p.flicks = s.flicks; p.grounded = false; p.fallFrom = p.y;
      sfx('attach', { x: p.x }); emit(a.x, a.y, UC.BIOMES[G.biome()].anchor, 8, 120, { glow: true, grav: 0 }); p.squash = .35;
      if (s.anchorNova) { G.rings.push({ x: p.x, y: p.y, r: 6, max: 115, life: .3, maxLife: .3, color: '#fff0b0', w: 5 }); for (const e of G.enemies) if (!e.dead && dist(e, p) < 115 + e.r) damageEnemy(e, 26 * s.dmg * (1 + .04 * G.depth()), { canCrit: true }); }
      if (room.mod === 'hallowed' && (a.healCd || 0) < G.time) { a.healCd = G.time + 4; run.hp = Math.min(run.maxHp, run.hp + 3); floatText(p.x, p.y - 26, '+3', '#9fffb0', 13); }
    } else { p.vx = dx / len * zip; p.vy = dy / len * zip; p.x += p.vx * dt; p.y += p.vy * dt; if (Math.random() < .7) G.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: .2, max: .2, color: '#fff0c8', r: 5, glow: true }); }
    p.air = true; return;
  }
  if (p.hold > 0) { p.hold -= dt; p.x = p.hang.x; p.y = p.hang.y + 16; p.vx = p.vy = 0; p.air = true; if (p.hold <= 0) { p.hang = null; p.fallFrom = p.y; } return; }
  const wasGrounded = p.grounded, prevY = p.y;
  p.vy += GRAV * dt; if (room.mod === 'windswept') p.vx += room.wind * dt;
  const inWater = room.water && p.y + p.r * .3 > FLOOR - 28;
  if (inWater) { p.vx *= Math.pow(.12, dt); p.vy *= Math.pow(.05, dt); p.vy -= 600 * dt; if (!p.wet) { p.wet = true; sfx('splash', { x: p.x }); emit(p.x, FLOOR - 28, '#9ff0e0', 12, 160, { up: 160 }); } p.waterT = (p.waterT || 0) + dt; if (p.waterT > .5) { p.waterT = 0; hurtPlayer(5); } p.flicks = s.flicks; } else { p.wet = false; p.waterT = 0; }
  p.x += p.vx * dt; p.y += p.vy * dt;
  p.vx *= Math.pow(p.grounded ? .002 : .6, dt);
  p.grounded = false;
  if (p.vy >= 0) {
    let gy = FLOOR, plat = null;
    for (const pl of room.platforms) if (!pl.gone && p.x > pl.x - p.r * .5 && p.x < pl.x + pl.w + p.r * .5 && prevY + p.r <= pl.y + 6 && p.y + p.r >= pl.y && pl.y < gy) { gy = pl.y; plat = pl; }
    if (p.y + p.r >= gy) {
      p.y = gy - p.r; const impact = p.vy; p.vy = 0; p.grounded = true; p.onPlat = plat;
      if (!wasGrounded) {
        p.flicks = s.flicks;
        if (impact > 280) { sfx('land', { x: p.x, v: Math.min(1.4, impact / 700) }); emit(p.x, gy, '#d8c8b0', 6, 90, { up: 40 }); p.squash = Math.min(.6, impact / 1400); }
        if (s.landShock && p.y - (p.fallFrom ?? p.y) > 200) { for (const dir of [-1, 1]) addHazard({ type: 'wave', owner: 'p', x: p.x, y: gy, dir, speed: 520, h: 40, life: .5, dmg: 32 * s.dmg * (1 + .04 * G.depth()), color: '#ffe0a0' }); addShake(4); sfx('explode', { x: p.x }); }
        if (plat?.crumbly && !plat.crumble) plat.crumble = .6;
      }
      // Floor hazards.
      if (!plat) {
        for (const pad of room.pads) if (Math.abs(p.x - pad.x) < pad.w / 2) { p.vy = -1080; p.grounded = false; p.flicks = s.flicks; sfx('boing', { x: p.x }); emit(p.x, FLOOR, '#d090ff', 10, 140, { up: 160 }); pad.squish = .3; p.fallFrom = p.y; }
        for (const sp of room.spikes) if (p.x > sp.x0 && p.x < sp.x1) { if (hurtPlayer(12 * G.dmgScale())) { p.vy = -560; p.grounded = false; } }
        for (const lv of room.lava) if (p.x > lv.x0 && p.x < lv.x1) { hurtPlayer(15 * G.dmgScale()); p.vy = -760; p.grounded = false; emit(p.x, FLOOR, '#ff8a3a', 14, 200, { up: 200 }); }
      }
    }
  }
  if (!p.grounded && wasGrounded) p.fallFrom = p.y;
  if (!p.grounded && p.vy < 0) p.fallFrom = p.y;
  if (p.x < LEFT + p.r) { p.x = LEFT + p.r; p.vx = Math.abs(p.vx) * .3; }
  if (p.x > RIGHT - p.r) { p.x = RIGHT - p.r; p.vx = -Math.abs(p.vx) * .3; }
  if (p.y < TOP + p.r) { p.y = TOP + p.r; p.vy = Math.abs(p.vy) * .3; }
  if (Math.abs(p.vx) > 30) p.face = Math.sign(p.vx);
  p.air = !p.grounded;
  if (Math.hypot(p.vx, p.vy) > 500 && Math.random() < .5) G.particles.push({ x: p.x, y: p.y, vx: 0, vy: 0, life: .18, max: .18, color: '#fff0c8', r: 4, glow: true });
}
function grappleTo(a) { const p = G.player; p.grapple = a; p.hang = null; p.hold = 0; p.grounded = false; sfx('grapple', { x: p.x }); }
function flick(dx, dy) {
  const p = G.player, s = G.run.s, len = Math.hypot(dx, dy); if (len < 1) return false;
  const free = p.grounded || p.hold > 0 || p.wet;
  if (!free && p.flicks <= 0) { sfx('deny'); floatText(p.x, p.y - 30, 'No flicks left', '#ffb0b0', 13); return false; }
  if (!free) p.flicks--;
  const power = clamp(len / 220, .25, 1), speed = (420 + 820 * power) * s.zip;
  p.vx = dx / len * speed; p.vy = dy / len * speed; p.grapple = null; p.hang = null; p.hold = 0; p.grounded = false; p.squash = -.35; p.fallFrom = p.y;
  if (s.flickGuard) p.invuln = Math.max(p.invuln, .35);
  sfx('flick', { x: p.x, power }); emit(p.x, p.y, '#fff0c8', 10, 160, { glow: true });
  return true;
}
G.grappleTo = grappleTo; G.flick = flick;
G.flickVelocity = (dx, dy) => { const s = G.run.s, len = Math.hypot(dx, dy) || 1, power = clamp(len / 220, .25, 1), speed = (420 + 820 * power) * s.zip; return { vx: dx / len * speed, vy: dy / len * speed }; };
G.simulateArc = (vx, vy) => {
  const p = G.player, pts = []; let x = p.x, y = p.y, dt = 1 / 60;
  for (let i = 0; i < 70; i++) { vy += GRAV * dt; if (G.room.mod === 'windswept') vx += G.room.wind * dt; x += vx * dt; y += vy * dt; vx *= Math.pow(.6, dt); if (i % 3 === 0) pts.push([x, y]); if (y > FLOOR - p.r || x < LEFT || x > RIGHT) break; }
  return pts;
};

// ------------------------------------------------------------ Bullets & pickups
function updatePB(dt) {
  for (const b of G.pb) {
    if (b.dead) continue;
    if (b.lob) b.vy += 900 * dt;
    if (b.homing) { const t = nearestEnemy(b.x, b.y, null, 600); if (t) { const want = Math.atan2(t.y - b.y, t.x - b.x), cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); let d = ((want - cur + Math.PI) % TAU + TAU) % TAU - Math.PI; const na = cur + clamp(d, -5 * dt, 5 * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; } }
    if (b.ret) {
      b.ret.d += Math.hypot(b.vx, b.vy) * dt; b.spin += dt * 18;
      if (b.ret.out && b.ret.d > 430) { b.ret.out = false; b.hit.clear(); }
      if (!b.ret.out) { const p = G.player, dx = p.x - b.x, dy = p.y - b.y, l = Math.hypot(dx, dy), sp = Math.max(500, Math.hypot(b.vx, b.vy)); b.vx = dx / l * sp; b.vy = dy / l * sp; if (l < 22) b.dead = true; }
    }
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.wid === 'saw' || b.wid === 'sling') b.spin = (b.spin || 0) + dt * 16;
    const wallHit = b.x < LEFT || b.x > RIGHT || b.y < TOP || b.y > FLOOR;
    if (wallHit) {
      if (b.lob || b.explode) { explodeAt(clamp(b.x, LEFT, RIGHT), clamp(b.y, TOP, FLOOR), b.explode || 60, b.dmg, b.color); b.dead = true; continue; }
      if (b.bounce > 0) { b.bounce--; if (b.x < LEFT || b.x > RIGHT) b.vx *= -1; if (b.y < TOP || b.y > FLOOR) b.vy *= -1; b.x = clamp(b.x, LEFT, RIGHT); b.y = clamp(b.y, TOP, FLOOR); b.hit.clear(); emit(b.x, b.y, b.color, 3, 80); }
      else if (!b.ret) { b.dead = true; emit(b.x, b.y, b.color, 3, 70); continue; }
    }
    if (b.life <= 0) { if (b.explode) explodeAt(b.x, b.y, b.explode, b.dmg, b.color); b.dead = true; continue; }
    for (const e of G.enemies) {
      if (e.dead || e.spawn > 0 || e.submerged || b.hit.has(e.id)) continue;
      if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 > (e.r + b.r) ** 2) continue;
      b.hit.add(e.id);
      if (b.explode) { explodeAt(b.x, b.y, b.explode, b.dmg, b.color); damageEnemy(e, b.dmg * .35, { canCrit: true, forceCrit: b.forceCrit, color: b.color }); b.dead = true; break; }
      damageEnemy(e, b.dmg, { wid: b.wid, burn: b.burn, slow: b.slow, poison: b.poison, leech: b.leech, crit: b.crit, forceCrit: b.forceCrit, color: b.color, dir: Math.atan2(b.vy, b.vx) });
      if (b.chain) chainFrom(e, b.dmg, b.chain, b.color);
      if (b.bounce > 0) { b.bounce--; const nx = nearestEnemy(b.x, b.y, b.hit, 420); const sp = Math.hypot(b.vx, b.vy); if (nx) { const a = Math.atan2(nx.y - b.y, nx.x - b.x); b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; } else { b.vx *= -1; b.vy *= -1; } continue; }
      if (b.ret) continue;
      if (b.pierce > 0) { b.pierce--; continue; }
      b.dead = true; break;
    }
  }
  G.pb = G.pb.filter(b => !b.dead);
}
function updateEB(dt) {
  const p = G.player;
  for (const b of G.eb) {
    if (b.dead) continue;
    b.age += dt;
    if (b.homing && b.age < 3) { const want = Math.atan2(p.y - b.y, p.x - b.x), cur = Math.atan2(b.vy, b.vx), sp = Math.hypot(b.vx, b.vy); let d = ((want - cur + Math.PI) % TAU + TAU) % TAU - Math.PI; const na = cur + clamp(d, -b.homing * dt, b.homing * dt); b.vx = Math.cos(na) * sp; b.vy = Math.sin(na) * sp; }
    if (b.grav) b.vy += b.grav * dt;
    b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt;
    if (b.x < LEFT - 10 || b.x > RIGHT + 10 || b.y < TOP - 10 || b.y > FLOOR + 6) { if (b.bounce > 0) { b.bounce--; if (b.x < LEFT || b.x > RIGHT) b.vx *= -1; if (b.y < TOP || b.y > FLOOR) b.vy *= -1; b.x = clamp(b.x, LEFT, RIGHT); b.y = clamp(b.y, TOP, FLOOR); } else { b.dead = true; if (b.y > FLOOR) emit(b.x, FLOOR, b.color, 3, 60); continue; } }
    if (b.life <= 0) { b.dead = true; continue; }
    const d = Math.hypot(b.x - p.x, b.y - p.y);
    if (d < b.r + p.r * .5) { if (p.invuln <= 0 && !G.god) { hurtPlayer(b.dmg); b.dead = true; } continue; }
    if (!b.grazed && d < b.r + p.r + 15 && p.invuln <= 0 && !G.god) {
      b.grazed = true; const run = G.run; run.grazes++; run.scraps += 1 + (run.s.grazeScraps || 0); if (run.s.grazeScraps) run.hp = Math.min(run.maxHp, run.hp + 1);
      sfx('graze', { x: p.x }); G.particles.push({ x: (b.x + p.x) / 2, y: (b.y + p.y) / 2, vx: 0, vy: 0, life: .2, max: .2, color: '#ffffff', r: 10, glow: true }); emit((b.x + p.x) / 2, (b.y + p.y) / 2, '#fff8d0', 4, 120, { glow: true, grav: 0 });
      if (Math.random() < .5) floatText(p.x, p.y - 34, 'GRAZE', '#fff4c0', 11, .5);
    }
  }
  G.eb = G.eb.filter(b => !b.dead);
}
function updatePickups(dt) {
  const p = G.player, run = G.run, vacuum = G.cleared;
  for (const c of G.pickups) {
    c.age += dt; c.rot += dt * 6;
    const d = Math.hypot(p.x - c.x, p.y - c.y), magnet = run.s.magnet;
    if ((c.age > .45 && d < magnet) || (vacuum && c.age > .25)) { const sp = vacuum ? 1100 : 700 + (magnet - d) * 4, a = Math.atan2(p.y - c.y, p.x - c.x); c.vx += (Math.cos(a) * sp - c.vx) * Math.min(1, dt * 8); c.vy += (Math.sin(a) * sp - c.vy) * Math.min(1, dt * 8); }
    else { c.vy += 900 * dt; c.vx *= Math.pow(.4, dt); }
    c.x += c.vx * dt; c.y += c.vy * dt;
    const gy = FLOOR - (G.room.water ? 30 : 6); if (c.y > gy) { c.y = gy; c.vy *= -.45; c.vx *= .7; }
    c.x = clamp(c.x, LEFT + 6, RIGHT - 6);
    if (d < p.r + 10 && c.age > .2) {
      c.dead = true;
      if (c.kind === 'scrap') { run.scraps += c.value; sfx('coin', { x: c.x }); G.scrapPulse = .25; }
      else { run.hp = Math.min(run.maxHp, run.hp + c.value); sfx('heal'); floatText(p.x, p.y - 30, '+' + Math.round(c.value), '#9fffb0', 15); G.healGlow = .4; }
      G.particles.push({ x: c.x, y: c.y, vx: 0, vy: 0, life: .15, max: .15, color: c.kind === 'scrap' ? '#ffd27a' : '#ff8aa0', r: 8, glow: true });
    }
  }
  G.pickups = G.pickups.filter(c => !c.dead);
}
function updateFX(dt) {
  for (const q of G.particles) { q.life -= dt; q.vy += (q.grav ?? 300) * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= Math.pow(.2, dt); }
  G.particles = G.particles.filter(q => q.life > 0); if (G.particles.length > 700) G.particles.splice(0, G.particles.length - 700);
  for (const s of G.shards) { s.life -= dt; s.vy += 950 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.rot += s.vr * dt; if (s.y > FLOOR - 3) { s.y = FLOOR - 3; s.vy *= -.35; s.vx *= .6; s.vr *= .5; } if (s.x < LEFT || s.x > RIGHT) s.vx *= -.5; }
  G.shards = G.shards.filter(s => s.life > 0); if (G.shards.length > 500) G.shards.splice(0, G.shards.length - 500);
  for (const r of G.rings) { r.life -= dt; r.r += (r.max - r.r) * Math.min(1, dt * 14); }
  G.rings = G.rings.filter(r => r.life > 0);
  for (const b of G.bolts) b.life -= dt; G.bolts = G.bolts.filter(b => b.life > 0);
  for (const t of G.texts) { t.life -= dt; t.y += t.vy * dt; t.vy *= Math.pow(.15, dt); } G.texts = G.texts.filter(t => t.life > 0);
}

// ------------------------------------------------------------ Room tick
function updateRoom(dt) {
  const room = G.room;
  for (const a of room.anchors) if (a.rail) { a.x = a.rail.x0 + (a.rail.x1 - a.rail.x0) * (.5 + .5 * Math.sin(G.time * a.rail.speed + a.rail.ph)); }
  for (const pl of room.platforms) {
    if (pl.crumble > 0) { pl.crumble -= dt; if (pl.crumble <= 0) { pl.fall = 1; } }
    if (pl.fall) { pl.fall += dt * 140; if (pl.fall > 60 && !pl.gone) { pl.gone = true; pl.respawn = 5; if (G.player.onPlat === pl) G.player.grounded = false; } }
    if (pl.gone) { pl.respawn -= dt; if (pl.respawn <= 0) { pl.gone = false; pl.fall = 0; pl.crumble = 0; } }
  }
  for (const pad of room.pads) pad.squish = Math.max(0, (pad.squish || 0) - dt);
  if (room.mod === 'windswept') { room.windT = (room.windT || 0) - dt; if (room.windT <= 0) { room.windT = rand(3, 5); room.wind = (Math.random() < .5 ? -1 : 1) * rand(260, 380); } }
  // Reinforcements arrive once the first group is nearly gone.
  const w = G.pendingWave;
  if (w && !G.cleared && G.roomTime > 2) { const live = G.enemies.filter(e => !e.dead && !e.isBoss && e.kind !== 'quarry').length; if (live <= w.at) { G.pendingWave = null; w.fire(); } }
}
function step(dt) {
  G.roomTime += dt; G.run.time += dt;
  updateRoom(dt);
  playerStep(dt);
  updateWeapons(dt);
  for (const e of G.enemies) { if (e.dead) continue; if (e.isBoss) updateBoss(e, dt); else updateEnemy(e, dt); }
  G.enemies = G.enemies.filter(e => !e.dead || false);
  updatePB(dt); updateEB(dt); updateHazards(dt); updatePickups(dt);
  if (G.bossIntro) { G.bossIntro -= dt; if (G.bossIntro <= 0) { G.bossIntro = 0; for (const e of G.enemies) e.intro = false; } }
}
G.step = step; G.updateFX = updateFX; G.updateRoomOnly = updateRoom;
UC.Core = { spawnEnemy, makeBoss, enemyBullet, damageEnemy, hurtPlayer, explodeAt, emit, shatter, floatText, computeStats, wstats, nearestEnemy, groundUnder };
})();
