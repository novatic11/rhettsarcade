/* The Undercroft 2 — run flow: room generation, doors, rewards, merchants, shrines, events, HUD, input and the main loop. */
'use strict';
(() => {
const UC = window.UC, G = UC.G, { W, H, FLOOR, LEFT, RIGHT, TOP, clamp } = UC;
const $ = id => document.getElementById(id), sfx = UC.sfx, rand = (a, b) => a + Math.random() * (b - a);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let transitioning = false, toastTimer = 0, bannerTimer = 0, heartbeatT = 0, admin = '', tutorialStep = 0;

// ------------------------------------------------------------ Room generation
function genRoom(node) {
  const run = G.run, biomeId = G.biome(), biome = UC.BIOMES[biomeId], seed = UC.hash(run.seed, node.act, node.floor, node.type, run.loop, node.variant || 0), R = UC.R(UC.mulberry(seed));
  const fight = ['combat', 'elite', 'boss'].includes(node.type), D = G.depth();
  const room = { node, biome: biomeId, seed, platforms: [], anchors: [], spikes: [], lava: [], pads: [], water: false, mod: null, wind: 0, wardReady: run.s.ward > 0, hourglassUsed: false, spawnX: 110 };
  room.water = biomeId === 'drowned' && (node.type === 'boss' || R.chance(fight ? .6 : .35));
  // Platforms.
  const style = node.type === 'boss' ? 'boss' : R.pick(['tiers', 'stairs', 'pit', 'towers', 'scatter', 'tiers']);
  const slots = [170, 340, 510, 680, 850, 1030];
  const addPlat = (x, y, w) => { x = clamp(Math.round(x), LEFT + 20, RIGHT - 20 - w); y = Math.round(y); if (room.platforms.some(p => x < p.x + p.w + 30 && x + w > p.x - 30 && Math.abs(p.y - y) < 70)) return; room.platforms.push({ x, y, w, crumbly: false }); };
  if (style === 'boss') {
    if (node.type === 'boss' && G.warden() === 'bloom') { addPlat(190, 470, 170); addPlat(920, 470, 170); addPlat(330, 320, 130); addPlat(820, 320, 130); }
    else { addPlat(170, 500, 170); addPlat(940, 500, 170); addPlat(420, 380, 150); addPlat(710, 380, 150); if (room.water) addPlat(555, 540, 170); }
  } else {
    const cols = R.shuffle(slots).slice(0, room.water ? 5 : style === 'towers' ? R.int(2, 3) : R.int(2, 5)).sort((a, b) => a - b), rev = R.chance(.5);
    cols.forEach((cx, i) => {
      const w = R.int(110, 190); let y;
      if (style === 'tiers') y = (i % 2 ? 330 : 480) + R.range(-18, 18);
      else if (style === 'stairs') y = 540 - (rev ? cols.length - 1 - i : i) * 62 + R.range(-10, 10);
      else if (style === 'pit') y = R.range(380, 520);
      else if (style === 'towers') { y = 520; addPlat(cx - w / 2, 390, w - 10); if (R.chance(.6)) addPlat(cx - w / 2 + 10, 260, w - 30); }
      else y = R.range(290, 540);
      if (room.water) y = clamp(y, 430, 560);
      addPlat(cx - w / 2, y, w);
      if (style === 'pit' && i > 1) room.platforms.pop();
    });
  }
  if (room.water) { addPlat(LEFT + 10, 566, 150); room.spawnX = LEFT + 85; }
  // Anchors.
  const okAnchor = (x, y) => room.platforms.every(p => !(x > p.x - 26 && x < p.x + p.w + 26 && y > p.y - 34 && y < p.y + 46)) && room.anchors.every(a => Math.hypot(a.x - x, a.y - y) > 88);
  const addAnchor = (x, y) => { x = clamp(Math.round(x), LEFT + 50, RIGHT - 50); y = clamp(Math.round(y), TOP + 60, FLOOR - 120); for (let k = 0; k < 8 && !okAnchor(x, y); k++) y -= 30; if (y >= TOP + 60 && okAnchor(x, y)) room.anchors.push({ x, y, baseY: y }); };
  const topN = 5; for (let i = 0; i < topN; i++) addAnchor(LEFT + 110 + i * (RIGHT - LEFT - 220) / (topN - 1) + R.range(-25, 25), R.range(118, 200));
  for (let i = 0; i < 4; i++) addAnchor(LEFT + 190 + i * 270 + R.range(-50, 40), R.range(290, 420));
  for (const p of room.platforms) if (R.chance(.7)) addAnchor(p.x + p.w / 2 + R.range(-20, 20), p.y - R.range(80, 110));
  if (style === 'pit') for (let i = 0; i < 3; i++) addAnchor(R.range(LEFT + 120, RIGHT - 120), R.range(230, 430));
  for (let k = 0; room.anchors.length < 9 && k < 80; k++) addAnchor(R.range(LEFT + 80, RIGHT - 80), R.range(130, 440));
  if (biomeId === 'clockwork') for (const a of R.shuffle(room.anchors.filter(a => a.y > 250)).slice(0, 2)) a.rail = { x0: a.x - 90, x1: a.x + 90, speed: R.range(.5, .9), ph: R.range(0, 6) };
  // Floor hazards (never next to the entrance).
  if (fight && node.type !== 'boss' && !room.water) {
    const strip = (w) => { for (let k = 0; k < 20; k++) { const x0 = R.range(360, RIGHT - 60 - w); if ([...room.spikes, ...room.lava].every(s => x0 > s.x1 + 80 || x0 + w < s.x0 - 80)) return { x0, x1: x0 + w }; } return null; };
    if (biomeId === 'ossuary' && R.chance(.45)) for (let i = 0; i < R.int(1, 2); i++) { const s = strip(R.int(90, 150)); if (s) room.spikes.push(s); }
    if (biomeId === 'ember' && R.chance(.55)) for (let i = 0; i < R.int(1, 2); i++) { const s = strip(R.int(110, 190)); if (s) room.lava.push(s); }
  }
  if (biomeId === 'mycelium' && !room.water && R.chance(.65)) for (let i = 0; i < 2; i++) room.pads.push({ x: R.range(300, RIGHT - 120), w: 64 });
  // Modifier.
  const chaos = run.omen === 'chaos';
  if ((node.type === 'combat' || node.type === 'elite') && (chaos || (D >= 2 && R.chance(Math.min(.5, .18 + D * .02))))) { const opts = UC.MODIFIERS.filter(m => D >= m.minDepth || (chaos && m.minDepth <= 4)); if (opts.length) room.mod = R.pick(opts).id; }
  // Room variant: reinforcements, a champion, or a fleeing quarry. Never in the first room of a run.
  if (node.type === 'combat' && D >= 2 && R.chance(Math.min(.55, .3 + D * .015))) { const opts = Object.keys(UC.ROOM_VARIANTS).filter(k => D >= UC.ROOM_VARIANTS[k].minDepth); if (opts.length) room.variant = R.pick(opts); }
  if (room.mod === 'crumbling') for (const p of room.platforms) if (p.x > LEFT + 40) p.crumbly = true;
  if (room.mod === 'windswept') { room.wind = 300; room.windT = 0; }
  room.bg = UC.Art.buildBackground(room);
  room.slant = R.range(-160, 160);
  return { room, R };
}
function spawnFight(room, R, opts = {}) {
  const run = G.run, node = room.node, D = G.depth(), biome = room.biome, act = node.act;
  let count = clamp(5 + Math.floor(D * .5), 5, 14) + (run.s.extraEnemies || 0), hpMult = 1, elites = 0;
  if (node.type === 'elite' || opts.elite) { elites = D >= 8 ? 2 : 1; count = Math.max(2, count - 2); }
  else if (D >= 3 && R.chance(Math.min(.6, .15 + D * .03))) { elites = D >= 12 ? 2 : 1; count = Math.max(3, count - 1); }
  if (run.omen === 'bloodmoon') { elites++; count = Math.max(3, count - 1); }
  if (room.mod === 'swarm') { count = Math.round(count * 1.6); hpMult = .55; }
  const variant = opts.elite ? null : room.variant;
  if (variant === 'champion') { elites = Math.max(0, elites - 1); count = Math.max(3, count - 2); }
  if (variant === 'waves') count = Math.round(count * 1.35);
  const maxDepth = act === 1 ? Math.max(1, node.floor) : node.floor + 2 + act;
  const pool = Object.entries(UC.ENEMIES).filter(([, d]) => d.biomes.includes(biome) && d.depth <= maxDepth).map(([k]) => k);
  const specific = pool.filter(k => UC.ENEMIES[k].biomes.length < 5);
  const px = room.spawnX, used = [];
  const place = (kind, elite) => {
    const def = UC.ENEMIES[kind], r = def.r * (elite ? 1.3 : 1);
    for (let k = 0; k < 60; k++) {
      let x, y, platform = null;
      if (['walker', 'golem', 'shield'].includes(def.ai)) {
        const plats = room.platforms.filter(p => p.w > r * 3 && Math.abs(p.x + p.w / 2 - px) > 260);
        if (def.ai === 'walker' && plats.length && R.chance(.45)) { platform = R.pick(plats); x = R.range(platform.x + r, platform.x + platform.w - r); y = platform.y - r; }
        else { if (room.water && def.ai !== 'walker') return null; x = R.range(px + 300, RIGHT - 60); y = FLOOR - r; if (room.water) { const plats2 = room.platforms.filter(p => p.w > r * 3 && p.x > px + 100); if (!plats2.length) return null; platform = R.pick(plats2); x = R.range(platform.x + r, platform.x + platform.w - r); y = platform.y - r; } if ([...room.lava, ...room.spikes].some(s => x > s.x0 - r && x < s.x1 + r)) continue; }
      } else if (['turret', 'mortar', 'laser'].includes(def.ai)) {
        const plats = room.platforms.filter(p => Math.abs(p.x + p.w / 2 - px) > 220);
        if (plats.length && (R.chance(.75) || room.water)) { platform = R.pick(plats); x = R.range(platform.x + r, platform.x + platform.w - r); y = platform.y - r; }
        else { if (room.water) continue; x = R.range(px + 280, RIGHT - 60); y = FLOOR - r; }
      } else { x = R.range(Math.max(px + 240, LEFT + 200), RIGHT - 70); y = R.range(TOP + 80, FLOOR - 220); }
      if (used.some(u => Math.hypot(u.x - x, u.y - y) < u.r + r + 18)) continue;
      used.push({ x, y, r });
      const traits = ['hasted', 'armored', 'volatile', 'shielded'];
      return G.spawnEnemy(kind, x, y, { platform, elite, trait: elite ? R.pick(traits) : null, hpMult });
    }
    return null;
  };
  const strong = pool.filter(k => UC.ENEMIES[k].hp >= 30);
  for (let i = 0; i < elites; i++) place(R.pick(strong) || 'wisp', true);
  if (variant === 'champion') {
    // The biggest enemy this biome has to offer, with two traits.
    const kind = strong.slice().sort((a, b) => UC.ENEMIES[b].hp - UC.ENEMIES[a].hp)[0] || 'wisp', c = place(kind, true);
    if (c) { const traits = R.shuffle(['hasted', 'armored', 'volatile', 'shielded']); c.champion = true; c.trait = traits[0]; c.trait2 = traits[1]; c.r *= 1.2; c.max = c.hp = c.max * 2.2; if (c.trait === 'shielded' || c.trait2 === 'shielded') c.shieldMax = c.shieldHp = c.max * .3; if (c.platform) c.y = c.platform.y - c.r; else if (['walker', 'golem', 'shield'].includes(c.def.ai)) c.y = FLOOR - c.r; }
  }
  if (variant === 'hunt') G.spawnEnemy('quarry', R.range(800, RIGHT - 100), R.range(TOP + 120, 320), {});
  const first = variant === 'waves' ? Math.ceil(count * .55) : count;
  const placeSome = n => { for (let i = 0; i < n; i++) { const k = specific.length && R.chance(.6) ? R.pick(specific) : R.pick(pool); place(k, false); } };
  placeSome(first);
  if (variant === 'waves' && count > first) G.pendingWave = { at: 1, fire: () => { used.length = 0; placeSome(count - first); sfx('roar'); toast('Reinforcements!'); G.audio.setIntensity(1); } };
}

// ------------------------------------------------------------ Entering rooms
function resetWorld() { Object.assign(G, { enemies: [], pb: [], eb: [], hazards: [], pickups: [], particles: [], shards: [], rings: [], bolts: [], texts: [], chests: [], doors: [], props: [], cleared: false, roomTime: 0, bossIntro: 0, hitstop: 0, slow: 0, shake: 0, chestNag: false, rivalFight: false, ambushFight: false, pendingWave: null }); }
function enterNode(node, opts = {}) {
  const run = G.run, prevAct = run.node?.act, prevType = run.node?.type;
  run.node = node; UC.Core.computeStats(); if (node.type !== 'entry') tutorialStep = 0;
  resetWorld();
  const { room, R } = genRoom(node); G.room = room;
  const s = run.s, p = G.player = { x: room.spawnX, y: (room.water ? 566 : FLOOR) - 17, vx: 0, vy: 0, r: 16, face: 1, grounded: true, flicks: s.flicks, invuln: 1.2, grapple: null, hang: null, hold: 0, squash: 0, fallFrom: FLOOR };
  for (const w of run.weapons) { w.cd = rand(.2, .6); w.burst = 0; }
  const type = node.type, biome = UC.BIOMES[room.biome];
  let song = biome.music, intensity = 1;
  if (type === 'combat' || type === 'elite') spawnFight(room, R);
  else if (type === 'boss') {
    const id = G.warden(), b = G.makeBoss(id); G.bossIntro = 2.6; b.intro = true;
    song = UC.FINAL_WARDENS.includes(id) ? 'finale' : 'boss';
    setTimeout(() => { if (G.room === room) { sfx('roar'); UC.FX.addShake(12); } }, 600);
  } else if (type === 'rival') {
    G.rivalFight = true; const b = G.makeBoss('rival'); b.intro = true; G.bossIntro = 1.6; song = 'rival';
    setTimeout(() => { if (G.room === room) bossTitle(b); }, 900);
  } else {
    G.cleared = true; song = type === 'entry' ? 'calm' : (type === 'mystery' ? biome.music : 'calm'); intensity = .3;
    if (type === 'treasure') G.chests.push(makeChest('treasure', 640));
    else if (type === 'entry') {}
    else { const ek = type === 'mystery' ? eventProp(R) : type, kind = ek.split(':')[0]; G.props.push({ kind, x: 640, ready: true, used: false, label: propLabel(kind), shop: null, event: type === 'mystery' ? ek : null }); }
    spawnDoors();
  }
  if (type === 'boss' || type === 'combat' || type === 'elite' || type === 'rival') run.rooms++;
  G.audio.play(song); G.audio.setIntensity(intensity);
  // Titles.
  const actStart = node.floor === 1 && (prevType === 'entry' || prevAct !== node.act || opts.resume);
  const tname = type === 'boss' ? UC.BOSSES[G.warden()].name : type === 'entry' ? 'The Narthex' : room.variant ? UC.ROOM_VARIANTS[room.variant].name : UC.ROOM_TYPES[type].name;
  if (actStart && type !== 'entry') actCard(node.act, room.biome);
  else banner(type === 'entry' ? 'The Narthex' : `${biome.name}`, type === 'entry' ? biome.sub : `Floor ${node.floor} of 5 · ${tname}${room.mod ? ' · ' + UC.MODIFIERS.find(m => m.id === room.mod).name : ''}`);
  const notes = [room.variant && UC.ROOM_VARIANTS[room.variant].desc, room.mod && UC.MODIFIERS.find(m => m.id === room.mod).desc].filter(Boolean);
  notes.forEach((n, i) => setTimeout(() => { if (G.room === room) toast(n); }, (actStart ? 2600 : 900) + i * 3300));
  if (type === 'entry' && !run.omenChosen && !opts.resume) setTimeout(() => { if (G.room === room && !G.panel) omenPanel(); }, 1300);
  if (type === 'boss') setTimeout(() => bossTitle(G.enemies.find(e => e.isBoss)), actStart ? 2400 : 200);
  G.saveRun(); G.saveMeta();
  updateHud(true);
}
function eventProp(R, noRival) { const run = G.run, pool = UC.EVENTS.filter(e => e !== 'rival' || (!noRival && run.node.act >= 2 && !run.metRival)), ev = R.pick(pool); return { rival: 'pilgrim', gambler: 'idol', ambush: 'vault', statue: 'statue', pilgrim: 'pilgrim', armory: 'armory', chalice: 'idol', tomb: 'vault' }[ev] + ':' + ev; }
// Omens: offered once, in the Narthex, at the start of a run.
function omenPanel() {
  const run = G.run, R = UC.R(UC.mulberry(UC.hash(run.seed, 'omens'))), offers = R.shuffle(UC.OMENS).slice(0, 3);
  openPanel('event', `<div class="panel-eyebrow">THREE OMENS FLICKER IN THE NARTHEX</div><h2>Choose how this descent will go.</h2><p class="panel-sub">An omen lasts the whole run. Each one has a gift and a price.</p><div class="choices">${offers.map((o, i) => `<button class="choice" data-i="${i}"><strong>${o.glyph} ${esc(o.name)}</strong><span>${esc(o.desc)}</span></button>`).join('')}<button class="choice" data-i="-1"><strong>✦ No omen</strong><span>Descend as you are.</span></button></div>`, el => el.querySelectorAll('.choice').forEach(b => b.onclick = () => {
    const i = +b.dataset.i; closePanel(); run.omenChosen = true;
    if (i >= 0) { const o = offers[i]; run.omen = o.id; if (o.id === 'pauper') run.scraps = 0; UC.Core.computeStats(); G.player.flicks = run.s.flicks; sfx('relic'); toast(`${o.name}: ${o.desc}`); } else sfx('click');
    G.saveRun(); updateHud(true);
  }));
}
function propLabel(kind) { const [k, ev] = kind.split(':'); if (ev === 'chalice') return 'Click the chalice'; if (ev === 'tomb') return 'Click the tomb'; return { merchant: 'Click to trade', shrine: 'Click to pray', campfire: 'Click to rest', idol: 'Click the idol', vault: 'Click the reliquary', statue: 'Click the statue', pilgrim: 'Click the stranger', armory: 'Click the armory' }[k] || 'Click to interact'; }
function premiumCost() { return Math.round((70 + G.depth() * 9) * (1 - (G.run.s.discount || 0))); }
function makeChest(kind, x) { const c = { kind, x, y: FLOOR, opened: false, ready: true, drop: -260, vy: 0, label: kind === 'boss' ? 'Claim the warden’s reliquary' : kind === 'elite' || kind === 'rival' ? 'Open the gilded chest' : 'Click to open' }; if (kind === 'premium') { c.cost = premiumCost(); c.label = `Premium chest · ¤ ${c.cost}`; } return c; }

// ------------------------------------------------------------ Doors
function doorOptions() {
  const run = G.run, node = run.node, R = UC.R(UC.mulberry(UC.hash(run.seed, 'doors', node.act, node.floor, run.loop, node.type)));
  if (node.type === 'entry') return [{ type: 'combat', label: 'Descend' }];
  if (node.type === 'boss') return node.act === 4 ? [{ type: 'descend', label: 'Ascend to the light', victory: true }] : [{ type: 'descend', label: 'Act ' + UC.roman(node.act + 1) }];
  if (node.floor === 4) return [{ type: 'boss', label: 'The Warden' }];
  // Like the first Undercroft: one way down, every room a fight. The Blue Rival waits once, midway through Act III.
  if (node.act === 3 && node.floor === 2 && !run.metRival) return [{ type: 'rival', label: 'The Blue Rival' }];
  return [{ type: 'combat', label: 'Descend' }];
}
function spawnDoors(avoidX) {
  const opts = doorOptions(), avoids = [avoidX, ...G.props.map(p => p.x), ...G.chests.map(c => c.x)].filter(x => x !== undefined && x !== null);
  const cands = [210, 370, 530, 750, 910, 1070].filter(x => avoids.every(a => Math.abs(x - a) > 130));
  if (!cands.length) cands.push(1070);
  const n = opts.length, xs = n === 1 ? [cands[cands.length - 1]] : Array.from({ length: n }, (_, i) => cands[Math.round(i * (cands.length - 1) / (n - 1))]);
  G.doors = opts.map((o, i) => ({ ...o, x: xs[i], rise: 0, delay: i * .15 }));
  sfx('door');
}
function chooseDoor(d) {
  if (transitioning) return;
  const unopened = G.chests.find(c => !c.opened && c.kind !== 'premium');
  if (unopened && !G.chestNag) { G.chestNag = true; toast('Your chest is still closed. Click the door again to leave it behind.'); sfx('deny'); return; }
  sfx('descend');
  const run = G.run, cur = run.node;
  if (d.victory) { victory(); return; }
  let next;
  if (d.type === 'descend') { if (cur.act >= 4) { run.loop++; next = { type: 'combat', act: 1, floor: 1 }; } else next = { type: 'combat', act: cur.act + 1, floor: 1 }; }
  else if (cur.type === 'entry') next = { type: 'combat', act: 1, floor: 1 };
  else next = { type: d.type, act: cur.act, floor: cur.floor + 1 };
  run.history.push(d.type);
  transition(() => enterNode(next));
}
function transition(fn) {
  transitioning = true; const f = $('fade'); f.classList.add('on');
  setTimeout(() => { fn(); setTimeout(() => { f.classList.remove('on'); setTimeout(() => { transitioning = false; }, 250); }, 120); }, 480);
}

// ------------------------------------------------------------ Clearing rooms
function checkClear() {
  if (G.cleared || !G.room || G.run.over) return;
  if (G.enemies.some(e => !e.dead)) return;
  if (G.pendingWave) return;
  G.cleared = true; const run = G.run, node = run.node, s = run.s;
  G.slow = Math.max(G.slow, .55); G.slowScale = Math.min(G.slowScale, .3);
  setTimeout(() => sfx('clear'), 220);
  G.audio.setIntensity(.3);
  for (const b of G.eb) { b.dead = true; UC.FX.emit(b.x, b.y, '#ffd0e0', 2, 60); }
  G.hazards = G.hazards.filter(h => h.owner === 'p');
  const bonus = Math.round((8 + 2 * G.depth()) * s.scrap); run.scraps += bonus; UC.FX.floatText(G.player.x, G.player.y - 40, '+' + bonus + ' scraps', '#ffd27a', 15);
  if (s.roomHeal) { run.hp = Math.min(run.maxHp, run.hp + s.roomHeal); UC.FX.floatText(G.player.x, G.player.y - 60, '+' + s.roomHeal, '#9fffb0', 14); }
  const lastX = clamp(G.lastKillX ?? 640, LEFT + 120, RIGHT - 120);
  let kind = node.type === 'boss' ? 'boss' : node.type === 'elite' ? 'elite' : 'normal';
  if (G.rivalFight) { kind = 'rival'; G.rivalFight = false; run.metRival = true; G.audio.play(UC.BIOMES[G.room.biome].music); }
  if (G.ambushFight) { kind = 'elite'; G.ambushFight = false; G.room.ambush = true; }
  if (G.room.variant === 'champion' && kind === 'normal') kind = 'elite';
  const chestX = node.type === 'boss' ? 640 : lastX;
  // Every third room also leaves a premium chest, opened with scraps, as in the first Undercroft.
  const premium = kind === 'normal' && G.depth() % 3 === 0, premX = chestX > 640 ? chestX - 190 : chestX + 190;
  // The last room before each warden also brings a small merchant selling premium goods at low prices.
  const preBoss = node.type === 'combat' && node.floor === 4, taken = [chestX, ...(premium ? [premX] : [])];
  const freeX = () => [230, 450, 640, 830, 1050].reduce((best, x) => Math.min(...taken.map(t => Math.abs(t - x))) > Math.min(...taken.map(t => Math.abs(t - best))) ? x : best, 230);
  const shopX = freeX(); if (preBoss) taken.push(shopX);
  // A wandering stranger: always after fights 2 and 3 with the Omen of Wanderers, otherwise sometimes, once per act.
  const wR = UC.R(UC.mulberry(UC.hash(run.seed, 'wander', node.act, node.floor, run.loop)));
  const wanderer = node.type === 'combat' && !G.room.ambush && (node.floor === 2 || node.floor === 3) && (run.omen === 'wanderers' || (run.wanderAct !== node.act + run.loop * 10 && wR.chance(.3)));
  let wanderEv = null, wanderX = 0; if (wanderer) { run.wanderAct = node.act + run.loop * 10; wanderEv = eventProp(wR, true); wanderX = freeX(); }
  setTimeout(() => { if (G.room && G.cleared) { G.chests.push(makeChest(kind, chestX)); if (premium) G.chests.push(makeChest('premium', premX)); if (preBoss) G.props.push({ kind: 'merchant', small: true, x: shopX, ready: true, used: false, label: 'Click to trade', shop: null, event: null }); if (wanderEv) G.props.push({ kind: wanderEv.split(':')[0], x: wanderX, ready: true, used: false, label: propLabel(wanderEv), shop: null, event: wanderEv }); sfx('chest', { x: chestX }); spawnDoors(chestX); if (premium) toast(`Chamber cleared. A premium chest waits too: ¤ ${G.chests.at(-1).cost} to open.`); if (preBoss) toast('A peddler has set up before the warden’s door. Premium goods, cheap.'); if (wanderEv && !premium && !preBoss) toast('Something waits in the room now that the fighting is over.'); } }, 650);
  if (node.type === 'boss') { run.bosses++; const heal = Math.round(run.maxHp * .3); run.hp = Math.min(run.maxHp, run.hp + heal); setTimeout(() => toast(`The warden falls. You recover ${heal} health.`), 900); }
  G.saveMeta();
}
function bossKilled(b) { G.lastKillX = b.x; $('hud-boss').classList.remove('show'); }

// ------------------------------------------------------------ Rewards
function luckWeights(rarity, luck) { return rarity === 0 ? 10 : rarity === 1 ? 3.6 + luck * 1.5 : rarity === 2 ? .8 + luck * .7 : (.5 + luck * .6); }
function offerWeapon(R, o = {}) {
  const run = G.run, D = G.depth(), luck = run.s.luck, maxTier = o.maxTier ?? (D < 4 ? 1 : D < 9 ? 2 : 3), minTier = o.minTier || 0;
  const tiers = [0, 1, 2, 3].filter(t => t >= minTier && t <= Math.max(minTier, maxTier));
  const tier = R.weighted(tiers, t => [10, 6 + luck, 2.6 + luck * 1.5, .6 + luck * .8][t]);
  const exclude = o.exclude || [];
  let pool = UC.WEAPONS.filter(w => w.tier === tier && !exclude.includes(w.id)); if (!pool.length) pool = UC.WEAPONS.filter(w => !exclude.includes(w.id));
  const w = R.weighted(pool, w => run.weapons.some(x => x.id === w.id) ? .7 : 1);
  const owned = run.weapons.find(x => x.id === w.id);
  let affix = null; if (!owned?.affix && R.chance([.12, .25, .35, .5][w.tier] + luck * .05)) affix = R.pick(Object.keys(UC.AFFIXES));
  return { kind: 'weapon', id: w.id, affix, upgrade: !!owned };
}
function offerRelic(R, minRarity = 0, exclude = []) {
  const run = G.run, luck = run.s.luck, pool = UC.RELICS.filter(r => r.rarity >= minRarity && !run.relics.includes(r.id) && !exclude.includes(r.id));
  if (!pool.length) return { kind: 'scraps', amount: 40 + G.depth() * 4 };
  const r = R.weighted(pool, r => luckWeights(r.rarity, luck));
  return { kind: 'relic', id: r.id };
}
function chestOffers(kind) {
  const R = G.R(), ex = [];
  const rel = (min) => { const o = offerRelic(R, min, ex); if (o.id) ex.push(o.id); return o; };
  const wep = (o) => { const w = offerWeapon(R, { ...o, exclude: ex }); ex.push(w.id); return w; };
  const run = G.run;
  if (kind !== 'rival' && kind !== 'legend' && (run.omen === 'hoard' || (run.omen === 'pauper' && kind === 'normal'))) {
    // Omens that add a choice: the Hoard adds a weapon or relic, the Pauper’s Vow a rare relic.
    const base = chestOffersBase(kind, R, rel, wep); base.push(run.omen === 'pauper' ? rel(1) : R.chance(.5) ? wep({ minTier: 1 }) : rel(1)); return base;
  }
  return chestOffersBase(kind, R, rel, wep);
}
function chestOffersBase(kind, R, rel, wep) {
  if (kind === 'normal') { const run = G.run; return [wep(), rel(0), run.hp < run.maxHp * .5 ? { kind: 'heal', amount: Math.round(run.maxHp * .3) } : R.chance(.5) ? wep() : rel(0)]; }
  if (kind === 'premium') return [rel(1), wep({ minTier: 2, maxTier: 3 }), rel(1), R.chance(.5) ? rel(0) : wep({ minTier: 1 })];
  if (kind === 'treasure') return [wep(), rel(0), rel(0)];
  if (kind === 'elite') return [rel(1), rel(1), R.chance(.5) ? rel(0) : wep({ minTier: 1 })];
  if (kind === 'boss') return [rel(2), wep({ minTier: 2, maxTier: 3 }), rel(1)];
  if (kind === 'legend') return [rel(2), rel(2), rel(2)];
  if (kind === 'rival') return G.run.slots < 4 ? [{ kind: 'slot' }] : [rel(2), rel(2), wep({ minTier: 3, maxTier: 3 })];
  return [wep(), rel(0), rel(0)];
}
function cardHtml(o, i, price) {
  let tag, glyph, name, desc, color, stats = '';
  if (o.kind === 'weapon') {
    const b = UC.WEAPON[o.id], owned = G.run.weapons.find(w => w.id === o.id);
    glyph = b.glyph; color = UC.TIER_COLORS[b.tier]; name = (o.affix ? UC.AFFIXES[o.affix].name + ' ' : '') + b.name;
    tag = (owned ? 'UPGRADE' : 'WEAPON') + ' · ' + UC.TIERS[b.tier].toUpperCase();
    desc = owned ? `Level ${UC.roman(owned.lvl)} → <b>${UC.roman(Math.min(5, owned.lvl + 1))}</b>. ${b.desc}` : b.desc;
    if (o.affix) desc += ` <em>${UC.AFFIXES[o.affix].name}: ${UC.AFFIXES[o.affix].desc}.</em>`;
    const ws = G.wstats({ id: o.id, lvl: owned ? owned.lvl + 1 : 1, affix: o.affix || owned?.affix });
    stats = b.mode === 'orbit' ? `${Math.round(ws.dmg * G.run.s.dmg)} damage · ${ws.count} orbiting` : b.mode === 'nova' ? `${Math.round(ws.dmg * G.run.s.dmg)} damage · ${(ws.rate).toFixed(1)} pulses/s` : `${Math.round(ws.dmg * G.run.s.dmg)} damage · ${ws.rate.toFixed(1)}/s${ws.count > 1 ? ' · ×' + ws.count : ''}`;
  } else if (o.kind === 'relic') { const r = UC.RELIC[o.id]; glyph = r.glyph; color = UC.RARITY_COLORS[r.rarity]; name = r.name; tag = 'RELIC · ' + UC.RARITY[r.rarity].toUpperCase(); desc = r.desc; }
  else if (o.kind === 'slot') { glyph = '⫶'; color = '#7fb8ff'; name = 'Rival’s Bandolier'; tag = 'GIFT'; desc = '+1 weapon slot. Carry and fire one more weapon.'; }
  else if (o.kind === 'heal') { glyph = '✚'; color = '#9fffb0'; name = 'Mending Draught'; tag = 'CONSUMABLE'; desc = `Restore ${o.amount} health.`; }
  else if (o.kind === 'scraps') { glyph = '¤'; color = '#ffd27a'; name = o.amount + ' Scraps'; tag = 'SCRAPS'; desc = 'A pile of useful bits.'; }
  const sold = o.sold ? ' sold' : '';
  return `<button class="card${sold}" data-i="${i}" style="--c:${color}"><span class="card-tag">${tag}</span><span class="card-glyph"><span>${glyph}</span></span><strong>${esc(name)}</strong><p>${desc}</p>${stats ? `<span class="card-stats">${stats}</span>` : ''}${price !== undefined ? `<span class="card-price">${o.sold ? 'SOLD' : '¤ ' + price}</span>` : ''}</button>`;
}
function grant(o, done) {
  const run = G.run;
  if (o.kind === 'weapon') {
    G.meta.seen.weapons[o.id] = 1;
    const owned = run.weapons.find(w => w.id === o.id);
    if (owned) { if (owned.lvl >= 5) { run.scraps += 30; toast(`${UC.WEAPON[o.id].name} is already at max level. +30 scraps.`); } else { owned.lvl++; if (o.affix && !owned.affix) owned.affix = o.affix; toast(`${G.weaponName(owned)} upgraded to level ${UC.roman(owned.lvl)}.`); } sfx('pick'); return done(); }
    if (run.weapons.length < run.slots) { run.weapons.push({ id: o.id, lvl: 1, affix: o.affix || null, cd: .3 }); sfx(UC.WEAPON[o.id].tier >= 3 ? 'legend' : 'pick'); return done(); }
    // Replace step.
    openPanel('replace', `<div class="panel-eyebrow">ALL WEAPON SLOTS ARE FULL</div><h2>Replace which weapon?</h2><p class="panel-sub">Your new ${esc(G.weaponName(o))} takes its slot.</p><div class="cards small">${run.weapons.map((w, i) => cardHtml({ kind: 'weapon', id: w.id, affix: w.affix }, i).replace('UPGRADE', 'EQUIPPED').replace(/Level [IVX]+ → <b>[IVX]+<\/b>\. /, `Level ${UC.roman(w.lvl)}. `)).join('')}</div><div class="panel-actions"><button class="btn ghost" data-act="cancel">Keep my weapons</button></div>`, el => {
      el.querySelectorAll('.card').forEach(c => c.onclick = () => { const i = +c.dataset.i; run.weapons[i] = { id: o.id, lvl: 1, affix: o.affix || null, cd: .3 }; sfx('pick'); closePanel(); done(); });
      el.querySelector('[data-act=cancel]').onclick = () => { closePanel(); done(); };
    });
    return;
  }
  if (o.kind === 'relic') {
    const r = UC.RELIC[o.id]; run.relics.push(o.id); G.meta.seen.relics[o.id] = 1;
    if (r.maxHp) { run.maxHp += r.maxHp; run.hp += r.maxHp; }
    if (r.maxHpPct) { run.maxHp = Math.max(30, Math.round(run.maxHp * (1 + r.maxHpPct))); run.hp = Math.min(run.hp, run.maxHp); }
    if (r.rerolls) run.rerolls += r.rerolls; if (r.slots) run.slots = Math.min(5, run.slots + r.slots);
    UC.Core.computeStats(); if (r.s?.ward) G.room.wardReady = true; G.player.flicks = run.s.flicks;
    sfx(r.rarity === 2 ? 'legend' : 'relic'); toast(`${r.name}: ${r.desc}`); return done();
  }
  if (o.kind === 'slot') { run.slots++; sfx('legend'); toast(`+1 weapon slot. You can carry ${run.slots} weapons.`); return done(); }
  if (o.kind === 'heal') { run.hp = Math.min(run.maxHp, run.hp + o.amount); sfx('heal'); return done(); }
  if (o.kind === 'scraps') { run.scraps += o.amount; sfx('buy'); return done(); }
  done();
}
function openChest(c) {
  if (c.opened || G.panel) return;
  if (c.kind === 'premium') { if (G.run.scraps < c.cost) { sfx('deny'); toast(`The premium chest needs ${c.cost} scraps. You have ${Math.floor(G.run.scraps)}.`); return; } G.run.scraps -= c.cost; }
  c.opened = true; sfx('chest', { x: c.x }); UC.FX.emit(c.x, c.y - 20, '#ffe8a0', 24, 220, { glow: true });
  if (c.kind === 'treasure') { const amt = Math.round((20 + G.depth() * 3) * G.run.s.scrap); G.run.scraps += amt; UC.FX.floatText(c.x, c.y - 70, '+' + amt + ' scraps', '#ffd27a', 15); }
  rewardPanel(c.kind, chestOffers(c.kind), c.kind === 'premium' ? { picks: 2, noSkip: true } : c.kind === 'boss' && G.run.omen === 'wardens' ? { picks: 2 } : {});
}
function rewardPanel(kind, offers, opts = {}) {
  const run = G.run, picks = opts.picks || 1, titles = { premium: ['PREMIUM CACHE', picks > 1 ? 'Choose two.' : 'Choose one more.'], normal: ['A SMALL FIND', 'Choose one.'], treasure: ['THE TREASURY', 'Choose one.'], elite: ['A GILDED RELIQUARY', 'Choose one relic.'], boss: ['THE WARDEN’S HOARD', picks > 1 ? 'Choose two.' : 'Choose one.'], legend: ['THE ALTAR ANSWERS', 'Choose a legendary relic.'], rival: ['THE RIVAL’S CACHE', 'A gift from an old friend.'], gift: ['A GIFT', 'Choose one.'] }[kind] || ['A FIND', 'Choose one.'];
  const canReroll = run.rerolls > 0 && kind !== 'rival' && !opts.noReroll;
  openPanel('reward', `<div class="panel-eyebrow">${titles[0]}</div><h2>${titles[1]}</h2><div class="cards">${offers.map((o, i) => cardHtml(o, i)).join('')}</div><div class="panel-actions">${canReroll ? `<button class="btn ghost" data-act="reroll">↻ Reroll (${run.rerolls})</button>` : ''}${kind !== 'rival' && !opts.noSkip ? `<button class="btn ghost" data-act="skip">Skip · +20 scraps</button>` : ''}</div>`, el => {
    el.querySelectorAll('.card').forEach(c => c.onclick = () => { const i = +c.dataset.i, o = offers[i]; closePanel(); grant(o, () => { updateHud(true); if (picks > 1) rewardPanel(kind, offers.filter((_, j) => j !== i), { ...opts, picks: picks - 1, noReroll: true }); else opts.after?.(); }); });
    const rr = el.querySelector('[data-act=reroll]'); if (rr) rr.onclick = () => { run.rerolls--; sfx('click'); closePanel(); rewardPanel(kind, chestOffers(kind), opts); };
    const sk = el.querySelector('[data-act=skip]'); if (sk) sk.onclick = () => { run.scraps += 20; sfx('buy'); closePanel(); opts.after?.(); };
  });
}

// ------------------------------------------------------------ Merchants, shrines, braziers, events
function price(o) { const D = G.depth(), d = 1 - G.run.s.discount; if (o.kind === 'weapon') return Math.round([45, 75, 120, 190][UC.WEAPON[o.id].tier] * (1 + .035 * D) * d); if (o.kind === 'relic') return Math.round([60, 110, 190][UC.RELIC[o.id].rarity] * (1 + .035 * D) * d); if (o.kind === 'heal') return Math.round((32 + 2 * D) * d); return 30; }
function smallShopPanel(prop) {
  const run = G.run;
  if (!prop.shop) prop.shop = [...chestOffers('premium').slice(0, 3), { kind: 'heal', amount: Math.round(run.maxHp * .25) }].map(o => ({ ...o, price: Math.max(15, Math.round(price(o) * (o.kind === 'heal' ? .6 : .4))) }));
  const items = prop.shop;
  openPanel('shop', `<div class="panel-eyebrow">A PEDDLER BEFORE THE WARDEN</div><h2>“Premium goods. Cheap, for you.”</h2><p class="panel-sub">You have <b class="gold">¤ ${Math.floor(run.scraps)}</b></p><div class="cards shop">${items.map((o, i) => cardHtml(o, i, o.price)).join('')}</div><div class="panel-actions"><button class="btn" data-act="leave">Leave</button></div>`, el => {
    el.querySelectorAll('.card').forEach(c => c.onclick = () => {
      const o = items[+c.dataset.i]; if (o.sold) return;
      if (run.scraps < o.price) { sfx('deny'); toast(`You need ${o.price} scraps.`); return; }
      run.scraps -= o.price; o.sold = true; sfx('buy'); closePanel(); grant(o, () => { updateHud(true); smallShopPanel(prop); });
    });
    el.querySelector('[data-act=leave]').onclick = () => { closePanel(); sfx('click'); };
  });
}
function shopPanel(prop) {
  const run = G.run;
  if (prop.rerollCost === undefined) prop.rerollCost = 20;
  if (prop.small) return smallShopPanel(prop);
  if (!prop.shop) { const R = G.R(), ex = []; const w1 = offerWeapon(R, { minTier: 1 }); ex.push(w1.id); const w2 = offerWeapon(R, { exclude: ex }); const r1 = offerRelic(R, 0); const r2 = offerRelic(R, 1, r1.id ? [r1.id] : []); prop.shop = [w1, w2, r1, r2, { kind: 'heal', amount: Math.round(run.maxHp * .4) }].map(o => ({ ...o, price: price(o) })); }
  const items = prop.shop;
  openPanel('shop', `<div class="panel-eyebrow">THE WANDERING MERCHANT</div><h2>“Scraps for salvation.”</h2><p class="panel-sub">You have <b class="gold">¤ ${Math.floor(run.scraps)}</b></p><div class="cards shop">${items.map((o, i) => cardHtml(o, i, o.price)).join('')}</div><div class="panel-actions"><button class="btn ghost" data-act="reroll">↻ New stock · ¤ ${prop.rerollCost}</button><button class="btn" data-act="leave">Leave</button></div>`, el => {
    el.querySelectorAll('.card').forEach(c => c.onclick = () => {
      const o = items[+c.dataset.i]; if (o.sold) return;
      if (run.scraps < o.price) { sfx('deny'); toast(`You need ${o.price} scraps.`); return; }
      run.scraps -= o.price; o.sold = true; sfx('buy'); closePanel(); grant(o, () => { updateHud(true); shopPanel(prop); });
    });
    el.querySelector('[data-act=reroll]').onclick = () => { if (run.scraps < prop.rerollCost) { sfx('deny'); return; } run.scraps -= prop.rerollCost; prop.rerollCost += 15; prop.shop = null; sfx('buy'); closePanel(); shopPanel(prop); };
    el.querySelector('[data-act=leave]').onclick = () => { closePanel(); sfx('click'); };
  });
}
function addCurse(id) { const run = G.run; if (run.curses.includes(id)) return false; run.curses.push(id); const c = UC.CURSES[id]; if (c.maxHpPct) { run.maxHp = Math.max(30, Math.round(run.maxHp * (1 + c.maxHpPct))); run.hp = Math.min(run.hp, run.maxHp); } UC.Core.computeStats(); return true; }
function shrinePanel(prop) {
  const run = G.run, R = UC.R(UC.mulberry(G.room.seed ^ 77)), offers = R.shuffle(UC.SHRINES.filter(s => s.ok(run))).slice(0, 3);
  openPanel('shrine', `<div class="panel-eyebrow">A SHRINE IN THE DARK</div><h2>Every blessing has a price.</h2><div class="choices">${offers.map((o, i) => `<button class="choice" data-i="${i}"><strong>${o.name}</strong><span>${o.text}</span></button>`).join('')}</div><div class="panel-actions"><button class="btn ghost" data-act="leave">Leave it be</button></div>`, el => {
    el.querySelectorAll('.choice').forEach(c => c.onclick = () => {
      const o = offers[+c.dataset.i]; prop.used = true; closePanel(); sfx('relic'); const after = () => updateHud(true);
      if (o.id === 'blood') { run.maxHp -= 20; run.hp = Math.min(run.hp, run.maxHp); rewardPanel('legend', chestOffers('legend'), { noSkip: true, after }); }
      else if (o.id === 'gold') { run.scraps += 120; addCurse('miser'); toast('+120 scraps. The Miser’s Curse settles on you.'); }
      else if (o.id === 'forge') { for (const w of run.weapons) w.lvl = Math.min(5, w.lvl + 1); addCurse('brittle'); toast('Every weapon gains a level. Your bones feel brittle.'); }
      else if (o.id === 'mercy') { run.hp = run.maxHp; const c = run.curses.splice(Math.floor(Math.random() * run.curses.length), 1)[0]; UC.Core.computeStats(); toast(c ? `Healed. ${UC.CURSES[c].name} is lifted.` : 'Healed to full.'); sfx('heal'); }
      else if (o.id === 'trade') { const old = run.relics.pop(); const n = offerRelic(G.R(), 1, [old]); UC.Core.computeStats(); if (n.id) grant(n, after); toast(`${UC.RELIC[old].name} was taken.`); }
      else if (o.id === 'dark') { addCurse('dim'); const a = offerRelic(G.R(), 1); grant(a, () => { const b = offerRelic(G.R(), 1); grant(b, after); }); }
      else if (o.id === 'haunt') { addCurse('haunted'); run.bonusDmg += .2; UC.Core.computeStats(); toast('Your weapons deal 20% more damage. Something follows you now.'); }
      after();
    });
    el.querySelector('[data-act=leave]').onclick = () => { closePanel(); };
  });
}
function forgePanel(after) {
  const run = G.run;
  openPanel('forge', `<div class="panel-eyebrow">THE FORGE</div><h2>Temper one weapon.</h2><div class="cards small">${run.weapons.map((w, i) => cardHtml({ kind: 'weapon', id: w.id, affix: w.affix }, i)).join('')}</div><div class="panel-actions"><button class="btn ghost" data-act="back">Back</button></div>`, el => {
    el.querySelectorAll('.card').forEach(c => c.onclick = () => { const w = run.weapons[+c.dataset.i]; if (w.lvl >= 5) { sfx('deny'); toast('That weapon is already at max level.'); return; } w.lvl++; sfx('pick'); closePanel(); toast(`${G.weaponName(w)} is now level ${UC.roman(w.lvl)}.`); after(true); });
    el.querySelector('[data-act=back]').onclick = () => { closePanel(); after(false); };
  });
}
function campfirePanel(prop) {
  const run = G.run, heal = Math.round(run.maxHp * .4);
  openPanel('campfire', `<div class="panel-eyebrow">A BRAZIER BEFORE THE WARDEN</div><h2>Rest, or sharpen your edge?</h2><div class="choices"><button class="choice" data-act="rest"><strong>♨ Rest</strong><span>Restore ${heal} health (${Math.round(run.hp)} / ${run.maxHp}).</span></button><button class="choice" data-act="forge"><strong>⚒ Forge</strong><span>Upgrade one weapon by a level.</span></button></div><div class="panel-actions"><button class="btn ghost" data-act="leave">Not now</button></div>`, el => {
    el.querySelector('[data-act=rest]').onclick = () => { run.hp = Math.min(run.maxHp, run.hp + heal); prop.used = true; sfx('heal'); closePanel(); toast(`You rest by the fire. +${heal} health.`); updateHud(true); };
    el.querySelector('[data-act=forge]').onclick = () => { closePanel(); forgePanel(ok => { if (ok) prop.used = true; else campfirePanel(prop); updateHud(true); }); };
    el.querySelector('[data-act=leave]').onclick = () => closePanel();
  });
}
function eventPanel(prop) {
  const run = G.run, ev = prop.event.split(':')[1], heal40 = Math.round(run.maxHp * .4);
  const P = (eyebrow, title, text, choices) => openPanel('event', `<div class="panel-eyebrow">${eyebrow}</div><h2>${title}</h2><p class="panel-sub">${text}</p><div class="choices">${choices.map((c, i) => `<button class="choice${c.disabled ? ' disabled' : ''}" data-i="${i}" ${c.disabled ? 'disabled' : ''}><strong>${c.name}</strong><span>${c.text}</span></button>`).join('')}</div>`, el => el.querySelectorAll('.choice').forEach(b => b.onclick = () => { const c = choices[+b.dataset.i]; closePanel(); c.fn(); updateHud(true); }));
  const leave = { name: 'Walk away', text: 'Some doors are better left closed.', fn: () => {} };
  if (ev === 'rival') P('A FAMILIAR SILHOUETTE', 'The Blue Rival.', 'A figure in a blue cloak drops from the rafters, hook already spinning. “You again? Let’s see who reaches the bottom first.”', [
    { name: '⚔ Duel', text: 'Defeat the Rival for a weapon slot.', fn: () => { prop.used = true; G.doors = []; G.cleared = false; G.rivalFight = true; const b = G.makeBoss('rival'); b.intro = true; G.bossIntro = 1.6; G.audio.play('rival'); G.audio.setIntensity(1); bossTitle(b); } }, { ...leave, fn: () => { prop.used = true; run.metRival = true; } }]);
  else if (ev === 'gambler') { const cost = 40 + (prop.plays || 0) * 25; P('THE GOLDEN IDOL', '“Feed me, little lamp.”', `The idol’s eyes follow your scrap pouch. It has been fed ${prop.plays || 0} time${prop.plays === 1 ? '' : 's'}.`, [
    { name: `¤ Offer ${cost} scraps`, text: 'It might give you something. It might not.', disabled: run.scraps < cost || (prop.plays || 0) >= 3, fn: () => { run.scraps -= cost; prop.plays = (prop.plays || 0) + 1; const roll = Math.random(); if (roll < .45) { sfx('relic'); grant(offerRelic(G.R(), 1), () => updateHud(true)); } else if (roll < .7) { grant(offerWeapon(G.R(), { minTier: 2, maxTier: 3 }), () => updateHud(true)); } else { sfx('deny'); toast('The idol swallows your scraps and laughs.'); } if (prop.plays >= 3) prop.used = true; } }, { ...leave, fn: () => {} }]); }
  else if (ev === 'ambush') P('AN UNGUARDED RELIQUARY', 'It looks too easy.', 'A reliquary sits alone in the middle of the room. Nothing seems to be guarding it.', [
    { name: '⚔ Open it', text: 'Fight an ambush for a gilded chest.', fn: () => { prop.used = true; G.doors = []; G.cleared = false; G.ambushFight = true; G.audio.setIntensity(1); spawnFight(G.room, G.R(), { elite: true }); toast('It was a trap!'); sfx('roar'); } }, leave]);
  else if (ev === 'statue') P('A WEEPING SAINT', 'Tears of light.', 'A statue weeps glowing tears into a stone basin.', [
    { name: '✚ Pray', text: `Restore ${heal40} health.`, fn: () => { prop.used = true; run.hp = Math.min(run.maxHp, run.hp + heal40); sfx('heal'); } },
    { name: '¤ Take the tears', text: 'Gain 60 scraps.', fn: () => { prop.used = true; run.scraps += 60; sfx('buy'); } }]);
  else if (ev === 'pilgrim') P('A LOST PILGRIM', '“Please… I can’t go back up.”', 'A hooded pilgrim huddles by a dead lantern. They offer you an old relic in exchange for help.', [
    { name: '♥ Give 15 health', text: 'Gain a rare relic.', disabled: run.hp <= 20, fn: () => { prop.used = true; run.hp -= 15; grant(offerRelic(G.R(), 1), () => updateHud(true)); } },
    { name: '¤ Give 45 scraps', text: 'They show you how to tune a random weapon (+1 level).', disabled: run.scraps < 45, fn: () => { prop.used = true; run.scraps -= 45; const w = run.weapons.filter(w => w.lvl < 5); if (w.length) { const x = w[Math.floor(Math.random() * w.length)]; x.lvl++; toast(`${G.weaponName(x)} is now level ${UC.roman(x.lvl)}.`); } sfx('pick'); } }, { ...leave, fn: () => { prop.used = true; } }]);
  else if (ev === 'chalice') { const cost = Math.max(1, Math.round(run.hp * .25)); P('A BLEEDING CHALICE', 'It is never empty.', 'A stone chalice brims with something dark and warm. Drinking it would cost you, but it would sharpen everything you carry.', [
    { name: '♥ Drink deep', text: `Lose ${cost} health. Your weapons deal +12% damage for the rest of the run.`, disabled: run.hp <= cost + 5, fn: () => { prop.used = true; run.hp -= cost; run.bonusDmg += .12; UC.Core.computeStats(); sfx('relic'); toast('Your weapons deal 12% more damage.'); } },
    { name: '¤ Pour it out', text: 'The stone underneath is studded with scraps. Gain 45.', fn: () => { prop.used = true; run.scraps += 45; sfx('buy'); } }, leave]); }
  else if (ev === 'tomb') P('A PILGRIM’S TOMB', 'Someone made it this far.', 'A sealed tomb bears a lantern carved in the lid. Whoever lies here was buried with their relics.', [
    { name: '⚒ Pry it open', text: 'Gain a rare relic, but take the Haunted curse.', disabled: run.curses.includes('haunted'), fn: () => { prop.used = true; addCurse('haunted'); grant(offerRelic(G.R(), 1), () => updateHud(true)); toast('Something climbs out after you.'); } },
    { name: '✚ Pay your respects', text: `Restore ${Math.round(run.maxHp * .25)} health and gain 1 chest reroll.`, fn: () => { prop.used = true; run.hp = Math.min(run.maxHp, run.hp + Math.round(run.maxHp * .25)); run.rerolls++; sfx('heal'); } }]);
  else if (ev === 'armory') P('A FORGOTTEN ARMORY', 'Racks of old weapons.', 'Most of these weapons are rusted through, but a few still look usable.', [
    { name: '⚔ Take a blade', text: 'Take a rare weapon.', fn: () => { prop.used = true; grant(offerWeapon(G.R(), { minTier: 2, maxTier: 2 }), () => updateHud(true)); } },
    { name: '⚒ Temper', text: 'A random weapon gains 2 levels. You also take a random curse.', fn: () => { prop.used = true; const w = run.weapons[Math.floor(Math.random() * run.weapons.length)]; w.lvl = Math.min(5, w.lvl + 2); const c = Object.keys(UC.CURSES).filter(c => !run.curses.includes(c)); if (c.length) addCurse(c[Math.floor(Math.random() * c.length)]); sfx('pick'); toast(`${G.weaponName(w)} is now level ${UC.roman(w.lvl)}.`); } }]);
}
function interactProp(prop) {
  if (prop.used && prop.kind !== 'merchant') { toast('Nothing more to find here.'); return; }
  const k = prop.kind.split(':')[0];
  if (k === 'merchant') shopPanel(prop); else if (k === 'shrine') shrinePanel(prop); else if (k === 'campfire') campfirePanel(prop); else eventPanel(prop);
}

// ------------------------------------------------------------ Panels, toasts, titles
function openPanel(cls, html, bind) {
  G.panel = cls; const el = $('panel'); el.className = 'panel show ' + cls; $('panel-inner').innerHTML = html; bind?.($('panel-inner'));
  $('panel-inner').querySelectorAll('button').forEach(b => b.addEventListener('pointerenter', () => sfx('hover')));
  G.audio.setDuck(.6); G.drag = null;
}
function closePanel() { G.panel = null; $('panel').className = 'panel'; $('panel-inner').innerHTML = ''; G.audio.setDuck(1); }
function toast(msg) { const t = $('toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastTimer); toastTimer = setTimeout(() => t.classList.remove('show'), 3200); }
function banner(title, sub) { const b = $('banner'); b.innerHTML = `<strong>${esc(title)}</strong><span>${esc(sub || '')}</span>`; b.classList.remove('show'); void b.offsetWidth; b.classList.add('show'); clearTimeout(bannerTimer); bannerTimer = setTimeout(() => b.classList.remove('show'), 2800); }
function actCard(act, biomeId) { const b = UC.BIOMES[biomeId], c = $('actcard'), loop = G.run.loop; c.innerHTML = `<span class="act-num">Act ${UC.roman(act)}${loop ? ` · Undermost ${loop}` : ''}</span><strong>${esc(b.name)}</strong><em>${esc(b.sub)}</em>`; c.style.setProperty('--c', b.light); c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); setTimeout(() => c.classList.remove('show'), 2900); }
function bossTitle(b) { if (!b) return; const d = UC.BOSSES[b.bossId], c = $('bosscard'); c.innerHTML = `<span>${esc(d.title)}</span><strong>${esc(d.name)}</strong>`; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); setTimeout(() => c.classList.remove('show'), 2600); $('hud-boss-name').textContent = d.name; $('hud-boss').classList.add('show'); }

// ------------------------------------------------------------ Death & victory
function embersFor(win) { const run = G.run, D = G.depth(); return Math.round((D * 2.2 + run.kills / 6 + run.bosses * 14 + (win ? 60 : 0)) * (run.daily ? 1.25 : 1)); }
function settle(win) {
  const run = G.run, m = G.meta, earned = Math.max(0, embersFor(win) - (run.paid || 0));
  run.paid = (run.paid || 0) + earned; m.embers += earned; m.totalEmbers += earned; m.best = Math.max(m.best, G.depth()); m.kills += run.kills;
  if (win && !run.won) { run.won = true; m.wins++; if (!m.bestTime || run.time < m.bestTime) m.bestTime = run.time; }
  if (run.daily) { const k = new Date().toISOString().slice(0, 10); m.daily[k] = Math.max(m.daily[k] || 0, G.depth()); }
  G.saveMeta(); return earned;
}
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function statsHtml(earned) {
  const run = G.run;
  return `<div class="stats"><div><b>${G.depth()}</b><span>Floor</span></div><div><b>${run.kills}</b><span>Kills</span></div><div><b>${fmtTime(run.time)}</b><span>Time</span></div><div><b>${run.grazes}</b><span>Grazes</span></div><div><b class="ember">✦ ${earned}</b><span>Embers</span></div></div>
  <div class="build"><div>${run.weapons.map(w => `<span class="chip" style="--c:${UC.TIER_COLORS[UC.WEAPON[w.id].tier]}">${UC.WEAPON[w.id].glyph} ${esc(G.weaponName(w))} ${UC.roman(w.lvl)}</span>`).join('')}</div><div>${run.relics.map(r => `<span class="chip" title="${esc(UC.RELIC[r].desc)}" style="--c:${UC.RARITY_COLORS[UC.RELIC[r].rarity]}">${UC.RELIC[r].glyph} ${esc(UC.RELIC[r].name)}</span>`).join('')}${run.omen ? `<span class="chip" title="${esc(UC.OMEN[run.omen].desc)}" style="--c:#c8b0ff">${UC.OMEN[run.omen].glyph} ${esc(UC.OMEN[run.omen].name)}</span>` : ""}${run.curses.map(c => `<span class="chip curse">${UC.CURSES[c].glyph} ${esc(UC.CURSES[c].name)}</span>`).join('')}</div></div>`;
}
function playerDied() {
  const run = G.run; if (run.over) return; run.over = true; G.clearRun();
  G.slow = 1.6; G.slowScale = .2; G.flash = .5; G.flashColor = '#ff3a3a'; sfx('death'); G.audio.setIntensity(0); G.audio.setDuck(.4);
  UC.FX.shatter(G.player.x, G.player.y, ['#efe6d2', '#d9b25f', '#8ff6ff'], 30, 300); G.player.dead = true;
  const earned = settle(false), m = G.meta;
  const unlock = UC.CHARACTERS.find(c => !m.chars[c.id] && m.embers >= c.cost);
  setTimeout(() => openPanel('death', `<div class="panel-eyebrow red">THE UNDERCROFT KEEPS YOU</div><h2>Shattered on floor ${G.depth()}.</h2><p class="panel-sub">${esc(UC.BIOMES[G.room.biome].name)} · ${esc(UC.CHAR[run.char].name)}</p>${statsHtml(earned)}${unlock ? `<p class="hint">You have enough embers to unlock <b>${esc(unlock.name)}</b> in the Reliquary.</p>` : ''}<div class="panel-actions"><button class="btn" data-act="again">Descend again</button><button class="btn ghost" data-act="menu">Main menu</button></div>`, el => {
    el.querySelector('[data-act=again]').onclick = () => { closePanel(); startRun(run.char, run.daily); };
    el.querySelector('[data-act=menu]').onclick = () => { closePanel(); UC.UI.toMenu(); };
  }), 1700);
}
function victory() {
  const run = G.run, earned = settle(true); G.clearRun();
  sfx('victory'); G.audio.play('menu'); G.flash = .6; G.flashColor = '#fff4dc';
  openPanel('victory', `<div class="panel-eyebrow gold">${esc(UC.BOSSES[G.warden()].name.toUpperCase())} IS UNMADE</div><h2>You reached the bottom of the Undercroft.</h2><p class="panel-sub">Light pours down through every window you passed. ${run.loop ? `Undermost cleared ${run.loop} time${run.loop > 1 ? 's' : ''}.` : ''}</p>${statsHtml(earned)}<div class="panel-actions"><button class="btn" data-act="endless">Keep descending · the Undermost</button><button class="btn ghost" data-act="menu">Return to the Narthex</button></div>`, el => {
    el.querySelector('[data-act=endless]').onclick = () => { closePanel(); run.loop++; transition(() => enterNode({ type: 'combat', act: 1, floor: 1 }, { resume: true })); };
    el.querySelector('[data-act=menu]').onclick = () => { closePanel(); run.over = true; UC.UI.toMenu(); };
  });
}

// ------------------------------------------------------------ Starting & pausing
function startRun(charId, daily) {
  closePanel(); G.newRun(charId, daily); G.mode = 'run'; G.paused = false; G.player = null; tutorialStep = G.meta.runs <= 2 ? 1 : 0;
  UC.UI.hideMenus(); $('hud').classList.add('show'); $('hud-boss').classList.remove('show');
  transition(() => enterNode({ type: 'entry', act: 1, floor: 0 }));
}
function continueRun() {
  const data = G.loadRun(); if (!data) return false;
  // Drop weapons that no longer exist (The Last Rite was removed).
  data.weapons = (data.weapons || []).filter(w => UC.WEAPON[w.id]); if (!data.weapons.length) data.weapons.push({ id: 'pellet', lvl: 1, affix: null });
  G.run = data; G.run.over = false; UC.Core.computeStats(); G.mode = 'run'; G.paused = false; tutorialStep = 0;
  UC.UI.hideMenus(); $('hud').classList.add('show'); $('hud-boss').classList.remove('show');
  transition(() => enterNode(data.node, { resume: true })); return true;
}
function pause(on) {
  if (G.mode !== 'run' || G.run?.over || !G.room || !G.player || transitioning) return;
  if (on === undefined) on = !G.paused;
  if (on && G.panel) return;
  G.paused = on;
  if (on) {
    openPanel('pause', `<div class="panel-eyebrow">A MOMENT IN THE DARK</div><h2>Paused</h2><p class="panel-sub">${esc(UC.BIOMES[G.room.biome].name)} · Floor ${G.run.node.floor || 0} · ${fmtTime(G.run.time)}</p><div class="build">${statsHtml(0).split('<div class="build">')[1].replace(/<\/div>$/, '')}</div><div class="panel-actions col"><button class="btn" data-act="resume">Resume</button><button class="btn ghost" data-act="settings">Settings</button><button class="btn ghost" data-act="howto">How to play</button><button class="btn ghost danger" data-act="quit">Save &amp; quit to menu</button></div>`, el => {
      el.querySelector('[data-act=resume]').onclick = () => pause(false);
      el.querySelector('[data-act=settings]').onclick = () => { closePanel(); G.paused = true; UC.UI.showScreen('settings', () => { G.paused = false; pause(true); }); };
      el.querySelector('[data-act=howto]').onclick = () => { closePanel(); G.paused = true; UC.UI.showScreen('howto', () => { G.paused = false; pause(true); }); };
      el.querySelector('[data-act=quit]').onclick = () => { closePanel(); G.paused = false; G.saveRun(); UC.UI.toMenu(); };
    });
    G.audio.setDuck(.45);
  } else { closePanel(); }
}

// ------------------------------------------------------------ HUD
const hudCache = {};
function setText(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).textContent = v; } }
function setHtml(id, v) { if (hudCache[id] !== v) { hudCache[id] = v; $(id).innerHTML = v; } }
function updateHud(force) {
  const run = G.run; if (!run || !G.room) return; if (force) for (const k in hudCache) delete hudCache[k];
  const pct = clamp(run.hp / run.maxHp, 0, 1);
  $('hud-hp-fill').style.width = (pct * 100).toFixed(1) + '%'; $('hud-hp').classList.toggle('low', pct < .3);
  setText('hud-hp-text', `${Math.ceil(run.hp)} / ${run.maxHp}`);
  $('hud-ward').classList.toggle('show', !!G.room.wardReady);
  const p = G.player, fl = run.s.flicks; setHtml('hud-flicks', Array.from({ length: fl }, (_, i) => `<i class="${i < (p?.flicks ?? fl) ? 'on' : ''}"></i>`).join(''));
  const node = run.node, biome = UC.BIOMES[G.room.biome];
  setText('hud-loc', node.type === 'entry' ? 'The Narthex' : `Act ${UC.roman(node.act)} · ${biome.name} · Floor ${node.floor}/5${run.loop ? ' · Undermost ' + run.loop : ''}`);
  setText('hud-mod', [G.room.variant && UC.ROOM_VARIANTS[G.room.variant].name, G.room.mod && UC.MODIFIERS.find(m => m.id === G.room.mod).name, run.omen && UC.OMEN[run.omen].name].filter(Boolean).join(' · '));
  setText('hud-scraps', String(Math.floor(run.scraps)));
  setHtml('hud-weapons', run.weapons.map(w => { const b = UC.WEAPON[w.id]; return `<span class="wslot" style="--c:${UC.TIER_COLORS[b.tier]}" title="${esc(G.weaponName(w))}: ${esc(b.desc)}"><i>${b.glyph}</i><b>${UC.roman(w.lvl)}</b></span>`; }).join('') + Array.from({ length: Math.max(0, run.slots - run.weapons.length) }, () => '<span class="wslot empty"><i>+</i></span>').join(''));
  setHtml('hud-relics', run.relics.map(r => `<span class="rel" style="--c:${UC.RARITY_COLORS[UC.RELIC[r].rarity]}" title="${esc(UC.RELIC[r].name)}: ${esc(UC.RELIC[r].desc)}">${UC.RELIC[r].glyph}</span>`).join('') + run.curses.map(c => `<span class="rel curse" title="${esc(UC.CURSES[c].name)}: ${esc(UC.CURSES[c].desc)}">${UC.CURSES[c].glyph}</span>`).join(''));
  const boss = G.enemies.find(e => e.isBoss && !e.dead);
  if (boss) { $('hud-boss-fill').style.width = (clamp(boss.hp / boss.max, 0, 1) * 100).toFixed(1) + '%'; $('hud-boss').classList.add('show'); } else $('hud-boss').classList.remove('show');
  if (G.scrapPulse > 0) { $('hud-scraps-box').classList.add('pulse'); } else $('hud-scraps-box').classList.remove('pulse');
}

// ------------------------------------------------------------ Input
const canvas = $('game');
function toLogical(e) { const r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) * W / r.width, y: (e.clientY - r.top) * H / r.height }; }
function hitTarget(pt) {
  if (G.cleared) {
    for (const c of G.chests) if (!c.opened && c.drop >= 0 && Math.abs(pt.x - c.x) < 46 && pt.y > c.y - 80 && pt.y < c.y + 10) return { kind: 'chest', obj: c };
    for (const d of G.doors) if (d.rise > .6 && Math.abs(pt.x - d.x) < 52 && pt.y > FLOOR - 220 && pt.y < FLOOR + 10) return { kind: 'door', obj: d };
  }
  for (const p of G.props) if (Math.abs(pt.x - p.x) < 60 && pt.y > FLOOR - 190 && pt.y < FLOOR + 10) return { kind: 'prop', obj: p };
  return null;
}
G.hitTarget = hitTarget;
function nearestAnchor(pt, max) { let best = null, bd = max; for (const a of G.room.anchors) { const d = Math.hypot(a.x - pt.x, a.y - pt.y); if (d < bd) { bd = d; best = a; } } return best; }
G.nearestAnchor = nearestAnchor;
canvas.addEventListener('pointerdown', e => {
  G.audio.unlock();
  if (G.mode !== 'run' || G.paused || G.panel || transitioning || G.run?.over) return;
  e.preventDefault(); canvas.setPointerCapture?.(e.pointerId);
  const pt = toLogical(e); G.mouse = pt; G.drag = { start: pt, end: pt, t: performance.now(), id: e.pointerId };
});
canvas.addEventListener('pointermove', e => { const pt = toLogical(e); G.mouse = pt; if (G.drag && G.drag.id === e.pointerId) G.drag.end = pt; });
canvas.addEventListener('pointerup', e => {
  const d = G.drag; if (!d || d.id !== e.pointerId) return; G.drag = null;
  if (G.mode !== 'run' || G.paused || G.panel || transitioning || G.run?.over || G.player?.dead) return;
  const pt = toLogical(e), dx = pt.x - d.start.x, dy = pt.y - d.start.y, moved = Math.hypot(dx, dy);
  if (moved < 14) {
    const t = hitTarget(pt);
    if (t?.kind === 'chest') return openChest(t.obj);
    if (t?.kind === 'door') return chooseDoor(t.obj);
    if (t?.kind === 'prop') return interactProp(t.obj);
    const a = nearestAnchor(pt, 110) || nearestAnchor(pt, 190);
    if (a) { G.grappleTo(a); if (tutorialStep === 1) tutorialStep = 2; }
    else toast('Click a lantern to grapple, or drag and release to flick.');
  } else { if (G.flick(dx, dy) && tutorialStep === 2) tutorialStep = 3; }
});
canvas.addEventListener('pointercancel', () => { G.drag = null; });
canvas.addEventListener('contextmenu', e => e.preventDefault());
window.addEventListener('keydown', e => {
  G.audio.unlock();
  if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') { if (G.mode === 'run') { if (G.panel === 'pause') pause(false); else if (!G.panel) pause(true); } else UC.UI.back?.(); e.preventDefault(); return; }
  if ((e.key === 'm' || e.key === 'M') && !e.target.closest?.('input')) { G.settings.muted = !G.settings.muted; G.audio.setMuted(G.settings.muted); G.saveSettings(); UC.UI.syncMute?.(); toast(G.settings.muted ? 'Sound muted (M)' : 'Sound on (M)'); return; }
  if (G.mode === 'run' && /^[a-z]$/i.test(e.key)) { admin = (admin + e.key.toLowerCase()).slice(-5); if (admin === 'admin') { admin = ''; adminPanel(); } }
});
document.addEventListener('visibilitychange', () => { if (document.hidden && G.mode === 'run' && !G.panel) pause(true); });
window.addEventListener('blur', () => { if (G.mode === 'run' && !G.panel && !G.run?.over) pause(true); });

// ------------------------------------------------------------ Admin tools (type "admin" during a run)
function adminPanel() {
  if (G.panel && G.panel !== 'pause') return; if (G.panel) closePanel(); G.paused = true;
  const run = G.run;
  openPanel('admin', `<div class="panel-eyebrow">ADMIN TOOLS</div><h2>Playtest controls</h2><div class="admin-grid">
  <button class="btn ghost" data-a="god">${G.god ? 'Disable' : 'Enable'} god mode</button><button class="btn ghost" data-a="scraps">+500 scraps</button><button class="btn ghost" data-a="heal">Full heal</button><button class="btn ghost" data-a="kill">Kill all enemies</button>
  <button class="btn ghost" data-a="relic">Legendary relic choice</button><button class="btn ghost" data-a="weapon">Legendary weapon</button><button class="btn ghost" data-a="boss">Skip to this act’s warden</button><button class="btn ghost" data-a="act">Skip to next act</button>
  <label>Add weapon <select data-a="wsel">${UC.WEAPONS.map(w => `<option value="${w.id}">${w.name}</option>`).join('')}</select></label><label>Add relic <select data-a="rsel">${UC.RELICS.filter(r => !run.relics.includes(r.id)).map(r => `<option value="${r.id}">${r.name}</option>`).join('')}</select></label>
  </div><div class="panel-actions"><button class="btn" data-a="close">Close</button></div>`, el => {
    const go = (a, fn) => { const b = el.querySelector(`[data-a=${a}]`); if (b) b.onclick = fn; };
    go('god', () => { G.god = !G.god; toast('God mode ' + (G.god ? 'on' : 'off')); adminPanel(); });
    go('scraps', () => { run.scraps += 500; updateHud(true); toast('+500 scraps'); });
    go('heal', () => { run.hp = run.maxHp; updateHud(true); });
    go('kill', () => { for (const e of G.enemies) if (!e.dead) UC.Core.damageEnemy(Object.assign(e, { spawn: 0, intro: false, submerged: false }), 1e9, { canCrit: false }); closePanel(); G.paused = false; });
    go('relic', () => { closePanel(); G.paused = false; rewardPanel('legend', chestOffers('legend')); });
    go('weapon', () => { closePanel(); G.paused = false; grant(offerWeapon(G.R(), { minTier: 3, maxTier: 3 }), () => updateHud(true)); });
    go('boss', () => { closePanel(); G.paused = false; transition(() => enterNode({ type: 'boss', act: run.node.act || 1, floor: 5 })); });
    go('act', () => { closePanel(); G.paused = false; const a = Math.min(4, (run.node.act || 0) + 1); transition(() => enterNode({ type: 'combat', act: a, floor: 1 }, { resume: true })); });
    el.querySelector('[data-a=wsel]').onchange = ev => { closePanel(); G.paused = false; grant({ kind: 'weapon', id: ev.target.value, affix: null }, () => updateHud(true)); };
    el.querySelector('[data-a=rsel]').onchange = ev => { closePanel(); G.paused = false; grant({ kind: 'relic', id: ev.target.value }, () => updateHud(true)); };
    go('close', () => { closePanel(); G.paused = false; });
  });
}

// ------------------------------------------------------------ Main loop
let last = performance.now();
function frame(now) {
  let dt = Math.min(.05, (now - last) / 1000); last = now;
  G.time += dt;
  if (G.mode === 'run' && G.room && G.player) {
    const live = !G.paused && !G.panel && !transitioning;
    if (live) {
      let sim = dt;
      if (G.hitstop > 0) { G.hitstop -= dt; sim = 0; }
      if (G.slow > 0) { G.slow -= dt; sim *= G.slowScale; } else G.slowScale = 1;
      if (sim > 0 && !G.run.over) { const n = sim > .02 ? 2 : 1; for (let i = 0; i < n; i++) G.step(sim / n); }
      else if (G.run.over) { G.updateRoomOnly(sim); }
      G.updateFX(sim || dt * .05);
      // Chests drop in; doors rise.
      for (const c of G.chests) if (c.drop < 0) { c.vy += 2200 * dt; c.drop = Math.min(0, c.drop + c.vy * dt); if (c.drop === 0) { c.vy = 0; UC.FX.addShake(3); UC.FX.emit(c.x, FLOOR, '#e8d8b0', 10, 140, { up: 80 }); } }
      for (const d of G.doors) { d.delay -= dt; if (d.delay <= 0) d.rise = Math.min(1, d.rise + dt * 1.8); }
      G.shake *= Math.pow(.002, dt); G.flash = Math.max(0, G.flash - dt * 1.6); G.hurtFlash = Math.max(0, G.hurtFlash - dt); G.scrapPulse = Math.max(0, (G.scrapPulse || 0) - dt); G.healGlow = Math.max(0, (G.healGlow || 0) - dt);
      if (G.run.hp < G.run.maxHp * .25 && !G.run.over) { heartbeatT -= dt; if (heartbeatT <= 0) { heartbeatT = 1.1; sfx('heartbeat'); } }
    }
    updateHud();
  }
  UC.Render.frame(dt);
  requestAnimationFrame(frame);
}
// Hooks for automated balance testing.
UC.Sim = { chestOffers, grant, offerWeapon, offerRelic, doorOptions, premiumCost, price, makeChest };
UC.Run = { enter: enterNode, startRun, continueRun, pause, checkClear, bossKilled, playerDied, toast, isTransitioning: () => transitioning, updateHud, closePanel, tutorial: () => tutorialStep };
requestAnimationFrame(frame);
})();
