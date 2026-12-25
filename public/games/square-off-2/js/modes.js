/* Square Off 2 — Boss Rush rivals, the Daily Run, and character mastery (data + rules; screens live in ui-modes.js) */
'use strict';
(function () {
  const D = () => SO.save.data;
  const MO = SO.modes = {};

  /* ================= Boss Rush ================= */
  // Each rival is a playable character gone bad: their gear, scaled up on the boss's body, with a fixed set of attacks.
  // lv drives projectile speed and how many patterns may overlap (it works like a normal round number).
  const R = SO.RIVALS = [
    { id: 'rubble', kit: 'brawler', name: 'Rubble', title: 'Brick gone bad', tip: 'Charges in a straight line, then fans out bullets.', lv: 2, hp: 2600, body: '#c2521f', dark: '#6b2408', arena: 'print',
      attacks: { spread: { barrels: 1 }, charge: {} }, passives: {} },
    { id: 'scorch', kit: 'pyro', name: 'Scorch', title: 'Cinder gone bad', tip: 'Rains shells that leave the floor burning. Stay in the air.', lv: 3, hp: 3100, body: '#d8622a', dark: '#7a1f10', arena: 'print',
      attacks: { mortar: { fire: 1 }, flak: {} }, passives: {} },
    { id: 'sleet', kit: 'rime', name: 'Sleet', title: 'Rime gone bad', tip: 'Drags you around with a well while thick rings close in.', lv: 3, hp: 3700, body: '#4f86b8', dark: '#1d3f66', arena: 'factory',
      attacks: { ring: { dense: 1 }, snare: {} }, passives: {} },
    { id: 'short', kit: 'volt', name: 'Short Circuit', title: 'Volt gone bad', tip: 'Fast and twitchy. Watch the striped laser columns.', lv: 4, hp: 4300, body: '#1f78a8', dark: '#0c3350', arena: 'factory',
      attacks: { grid: {}, turret: { rapid: 1 } }, passives: { thrusters: 1 } },
    { id: 'bigboom', kit: 'demo', name: 'Big Boom', title: 'Kaboom gone bad', tip: 'Everything explodes. Keep moving and shoot the mines.', lv: 4, hp: 5000, body: '#c43a2a', dark: '#5e1210', arena: 'flooded',
      attacks: { bombs: {}, mines: { more: 1 }, missiles: {} }, passives: {} },
    { id: 'stray', kit: 'tabby', name: 'Stray', title: 'Tabby gone bad', tip: 'Pounces twice in a row. Its shots come back too.', lv: 5, hp: 5700, body: '#b8692a', dark: '#5a2c0c', arena: 'theater',
      attacks: { charge: { double: 1 }, boomer: { more: 1 }, spiral: {} }, passives: { thrusters: 1 } },
    { id: 'overlord', kit: 'droner', name: 'Overlord', title: 'Nova gone bad', tip: 'Hides behind blades and drones, and snipes you.', lv: 5, hp: 6600, body: '#a87a1c', dark: '#523808', arena: 'drafting',
      attacks: { drones: { more: 1 }, orbit: { more: 1 }, sniper: {} }, passives: {} },
    { id: 'rip', kit: 'tinkerer', name: 'Rip', title: 'Pip gone bad', tip: 'Your evil twin. It has a bit of everything and gets angry near the end.', lv: 6, hp: 8800, body: '#0f8178', dark: '#063a38', arena: 'drafting', finale: true,
      attacks: { spread: { barrels: 2 }, ring: { more: 1 }, missiles: {}, sweep: {} }, passives: { rage: 1, reactive: 1 } }
  ];
  MO.RUSH_PICKS = 6; MO.RUSH_REPAIR = 0.35;
  MO.rivalFor = run => R[Math.max(0, Math.min(R.length, run.round) - 1)];
  SO.rivalById = id => R.find(r => r.id === id);
  MO.rivalBuild = r => ({ attacks: SO.clone(r.attacks), passives: Object.assign({}, r.passives), chassis: 'proto', tier2: null, counts: {}, rival: r.id });
  MO.rushBest = kit => { const b = D().records.rush || {}; return kit ? (b.kits || {})[kit] : b.best; };
  const rushBeats = (a, b) => !b || a.n > b.n || (a.n === b.n && a.time < b.time);
  MO.fmtTime = s => Math.floor(s / 60) + ':' + String(Math.floor(s % 60)).padStart(2, '0');
  MO.rushText = b => b ? b.n + '/' + R.length + (b.n === R.length ? ' in ' + MO.fmtTime(b.time) : ' rivals') : '—';

  /* ================= Daily Run ================= */
  // Everything comes from the date (UTC), never from a player's unlocks, so everybody gets the same run.
  MO.DAILY_ROUNDS = 5;
  MO.today = () => new Date().toISOString().slice(0, 10);
  MO.dailyLeft = () => { const m = Math.ceil((86400000 - Date.now() % 86400000) / 60000); return Math.floor(m / 60) + 'h ' + (m % 60) + 'm'; };
  let dailyCache = null;
  MO.daily = function (day = MO.today()) {
    if (dailyCache && dailyCache.day === day) return dailyCache;
    const n = Math.floor(Date.parse(day + 'T00:00:00Z') / 86400000), seed = SO.hash('so2-daily:' + day) >>> 0, rng = SO.RNG(seed);
    // a shuffled deck of characters: nobody repeats until everyone has had a day
    const pool = SO.KIT_ORDER.filter(k => !SO.KITS[k].secret && !SO.KITS[k].random && k !== 'glitch');
    const deck = SO.M.shuffle(pool.slice(), SO.RNG(SO.hash('so2-deck:' + Math.floor(n / pool.length)) >>> 0)), kit = deck[n % pool.length];
    const arena = rng.pick(SO.ARENA_ORDER), pUps = [], bUps = [];
    const run = { kit, mode: 'daily', seed, round: 1, pUps, bUps, challenges: [], kitRandom: null };
    for (let i = 0; i < 2; i++) {
      const B = SO.game.buildFor(run);
      pUps.push({ id: SO.offerPlayer(B, rng, 1, { round: 1, unlockedWeapons: SO.WEAPON_ORDER })[0], round: 0 });
      bUps.push({ id: SO.offerBoss(SO.game.bossFor(run), rng, 1, { round: 1, B: SO.game.buildFor(run) })[0], round: 0 });
    }
    return (dailyCache = { day, seed, kit, arena, pUps, bUps, target: 10500 - 250 * (SO.KITS[kit].stars - 1) });
  };
  MO.dailyRecord = () => { const d = D(), t = MO.today(); return d.daily && d.daily.day === t ? d.daily : { day: t, best: 0, tries: 0, rounds: 0 }; };
  MO.dailyScore = function (W, round, won) {
    if (!won) return { total: Math.round(1000 * (1 - Math.max(0, W.boss.hp / W.boss.maxHp))), clear: 0, speed: 0, health: 0, clean: 0 };
    const s = { clear: 1000, speed: Math.round(Math.max(0, 80 + 10 * round - W.stats.time) * 8), health: Math.round(400 * Math.max(0, Math.min(1, W.player.hp / W.player.maxHp))), clean: W.stats.hitsTaken === 0 ? 300 : 0 };
    s.total = s.clear + s.speed + s.health + s.clean; return s;
  };

  /* ================= character mastery ================= */
  const nm = src => SO.WEAPONS[src] ? SO.WEAPONS[src].name : ({ shoulder: 'Shoulder Charge', ram: 'Ram Plating', slam: 'Ground Pound', burn: 'burning', reflect: 'Mirror Dash', comet: 'Comet Form', thorns: 'Thorns', fusehead: 'Fuse Head' })[src] || src;
  const from = r => r > 1 ? ' in Round ' + r + ' or later' : '';
  // sum: adds up over every fight. win: checked when a boss is beaten.
  const KIND = {
    dmg: { text: g => 'Deal ' + g.n.toLocaleString('en-US') + ' damage with ' + nm(g.src), sum: (W, g) => W.stats.dmgBySource[g.src] || 0 },
    erased: { text: g => 'Destroy ' + g.n + ' enemy bullets', sum: W => W.stats.erased || 0 },
    modules: { text: g => 'Break ' + g.n + ' weapon modules', sum: W => W.stats.modulesBroken },
    dashes: { text: g => 'Dash ' + g.n + ' times', sum: W => W.stats.dashes },
    utils: { text: g => 'Use your utility ' + g.n + ' times', sum: W => W.stats.utils },
    wins: { text: g => 'Beat ' + g.n + ' bosses', sum: (W, g, run, won) => won ? 1 : 0 },
    flawless: { text: g => 'Win without getting hit' + from(g.r), win: W => W.stats.hitsTaken === 0 },
    onehit: { text: g => 'Win taking 1 hit or fewer' + from(g.r), win: W => W.stats.hitsTaken <= 1 },
    nodash: { text: g => 'Win without dashing' + from(g.r), win: W => W.stats.dashes === 0 },
    fast: { text: g => 'Win in under ' + g.v + ' seconds' + from(g.r), win: (W, g) => W.stats.time < g.v },
    healthy: { text: g => 'Win with ' + (g.v === 1 ? 'full health' : g.v * 100 + '% health or more left') + from(g.r), win: (W, g) => W.player.hp >= W.player.maxHp * g.v - 0.01 },
    clutch: { text: g => 'Win with ' + g.v * 100 + '% health or less left' + from(g.r), win: (W, g) => W.player.hp > 0 && W.player.hp <= W.player.maxHp * g.v },
    weapons: { text: g => 'Win a round holding ' + g.v + ' weapons', win: (W, g) => W.build.weapons.length >= g.v },
    evos: { text: g => 'Win a round with ' + (g.v > 1 ? g.v + ' evolved weapons' : 'an evolved weapon'), win: (W, g) => W.build.weapons.filter(w => w.evo).length >= g.v },
    upgrades: { text: g => 'Win a round with ' + g.v + ' upgrades', win: (W, g, run) => run.pUps.length >= g.v },
    rerolls: { text: g => 'Win a round with ' + g.v + ' rerolls saved up', win: (W, g, run) => run.rerolls >= g.v },
    combo: { text: g => 'Win a round on a ' + g.v + '-hit combo', win: (W, g) => (W.player.combo || 0) >= g.v },
    round: { text: g => 'Clear Round ' + g.r + ' in Standard or Endless', win: (W, g, run) => run.mode === 'standard' || run.mode === 'endless' }
  };
  const dmg = (src, n) => ({ k: 'dmg', src, n }), sum = (k, n) => ({ k, n }), win = (k, r = 1, v = 0) => ({ k, r, v, n: 1 });
  // character: [other starting weapon, goal for the second colors, goal for that weapon]
  const TABLE = {
    tinkerer: ['gatling', dmg('blaster', 5000), win('evos', 1, 1)], brawler: ['flak', dmg('shoulder', 800), dmg('ram', 600)], hex: ['railgun', win('fast', 3, 45), win('upgrades', 1, 8)],
    penny: ['laser', win('rerolls', 1, 7), win('weapons', 1, 4)], tempo: ['needle', win('combo', 1, 60), win('onehit', 3)], magpie: ['drones', win('weapons', 1, 5), win('evos', 1, 2)],
    titan: ['saw', dmg('ram', 1500), win('healthy', 4, 0.8)], medic: ['cryo', sum('utils', 20), win('healthy', 3, 1)], droner: ['seeker', dmg('blaster', 5000), win('nodash', 2)],
    ballast: ['sticky', dmg('slam', 1200), win('nodash', 3)], bulwark: ['scatter', dmg('gatling', 6000), win('healthy', 5, 0.75)], forge: ['flame', dmg('gatling', 6000), win('fast', 4, 35)],
    pyro: ['jet', dmg('burn', 2000), dmg('flame', 5000)], rime: ['ink', dmg('cryo', 4000), sum('utils', 15)], spark: ['needle', dmg('reflect', 3000), win('flawless', 2)],
    glimmer: ['laser', dmg('prism', 6000), win('fast', 3, 30)], streak: ['blades', dmg('comet', 2000), sum('dashes', 150)], wisp: ['whip', sum('erased', 200), sum('dashes', 200)],
    halo: ['pulse', dmg('aegis', 4000), win('healthy', 4, 0.9)], bramble: ['blades', dmg('thorns', 900), dmg('whip', 5000)], demo: ['rocket', dmg('fusehead', 600), sum('modules', 10)],
    volt: ['laser', dmg('tesla', 5000), sum('dashes', 150)], mote: ['drones', win('flawless', 2), dmg('seeker', 5000)], tally: ['harpoon', sum('modules', 10), dmg('railgun', 6000)],
    glint: ['railgun', win('fast', 4, 40), dmg('laser', 6000)], fang: ['whip', dmg('needle', 6000), win('clutch', 3, 0.2)], gambler: ['railgun', sum('wins', 8), win('weapons', 1, 4)],
    duo: ['boomerang', dmg('blaster', 6000), sum('modules', 8)], mirage: ['echo', dmg('disc', 5000), win('onehit', 3)], anchor: ['mortar', dmg('flak', 6000), win('healthy', 5, 0.7)],
    blitz: ['flame', win('fast', 2, 20), win('fast', 4, 30)], ember: ['plasma', dmg('flame', 5000), win('clutch', 3, 0.25)], juggler: ['disc', dmg('scatter', 3000), win('weapons', 1, 6)],
    sponge: ['plasma', sum('erased', 300), dmg('gatling', 6000)], underdog: ['gravity', dmg('blaster', 5000), win('onehit', 2)], glitch: ['echo', dmg('blaster', 5000), sum('utils', 20)],
    original: ['scatter', dmg('blaster', 5000), win('nodash', 4)], vortrox: ['boomerang', dmg('blaster', 5000), win('flawless', 2)], lumen: ['laser', dmg('prism', 5000), win('onehit', 3)],
    flip: ['seeker', dmg('disc', 5000), sum('utils', 20)], tabby: ['blades', dmg('scatter', 5000), sum('wins', 9)], dynamo: ['drones', dmg('gatling', 6000), win('fast', 4, 35)]
  };
  MO.MASTERY = {};
  for (const k in TABLE) MO.MASTERY[k] = { weapon: TABLE[k][0], goals: [TABLE[k][1], TABLE[k][2], win('round', 7)] };
  MO.COLORS = ['Original', 'Remix', 'Gold'];
  MO.goalText = g => KIND[g.k].text(g);
  MO.reward = (kit, i) => i === 0 ? 'Remix colors' : i === 1 ? 'Start with ' + SO.WEAPONS[MO.MASTERY[kit].weapon].name : 'Gold colors';
  MO.mastery = function (kit) {
    const all = D() && D().mastery, m = (all && all[kit]) || {}; const p = m.p || [0, 0, 0], goals = MO.MASTERY[kit].goals;
    const done = goals.map((g, i) => (p[i] || 0) >= g.n);
    return { p, goals, done, count: done.filter(Boolean).length, color: m.color && done[m.color === 1 ? 0 : 2] ? m.color : 0, alt: !!m.alt && done[1] };
  };
  const store = kit => { const d = D(); d.mastery = d.mastery || {}; return d.mastery[kit] = d.mastery[kit] || { p: [0, 0, 0], color: 0, alt: false }; };
  MO.setColor = (kit, c) => { store(kit).color = c; SO.save.write(); };
  MO.setAlt = (kit, on) => { store(kit).alt = !!on; SO.save.write(); };
  // called once per finished fight; returns the rewards that were just earned
  MO.trackMastery = function (run, W, won) {
    if (!MO.MASTERY[run.kit]) return [];
    const was = MO.mastery(run.kit).done, st = store(run.kit), out = [];
    MO.MASTERY[run.kit].goals.forEach((g, i) => {
      if (was[i]) return; const K = KIND[g.k];
      if (K.sum) st.p[i] = Math.min(g.n, (st.p[i] || 0) + K.sum(W, g, run, won));
      else if (won && run.round >= g.r && K.win(W, g, run)) st.p[i] = 1;
      if (st.p[i] >= g.n) out.push(SO.KITS[run.kit].name + ' mastery: ' + MO.reward(run.kit, i));
    });
    return out;
  };

  /* ---------- end of a Boss Rush or Daily Run: records and what the summary shows ---------- */
  MO.finishRun = function (run, won, S) {
    const rec = D().records;
    if (run.mode === 'rush') {
      const now = { n: S.roundsCleared, time: Math.round(run.stats.time) }, r = rec.rush = rec.rush || { best: null, kits: {}, clears: 0 };
      S.modeName = 'Boss Rush'; S.headline = won ? 'RUSH CLEARED!' : 'KNOCKED OUT'; if (won) r.clears++;
      S.chassis = won ? 'All ' + R.length + ' beaten with one build in ' + MO.fmtTime(now.time) + '.' : S.roundsCleared + ' of ' + R.length + ' beaten.'; S.bossNote = '';
      if (now.n && rushBeats(now, r.best)) { r.best = now; S.newRecord = 'Boss Rush record: ' + MO.rushText(now) + '!'; }
      else if (now.n && rushBeats(now, r.kits[run.kit])) S.newRecord = SO.KITS[run.kit].name + '’s Boss Rush record: ' + MO.rushText(now) + '!';
      if (now.n && rushBeats(now, r.kits[run.kit])) r.kits[run.kit] = now;
    } else if (run.mode === 'daily') {
      const DL = MO.daily(run.day), live = run.day === MO.today(), d = D(), old = live ? MO.dailyRecord() : null, before = Math.max(DL.target, old ? old.best : 0);
      S.modeName = 'Daily Run ' + run.day; S.bossNote = ''; S.score = run.score; S.target = before; S.headline = run.score > before ? 'SCORE BEATEN!' : won ? 'DAILY FINISHED' : 'KNOCKED OUT';
      S.share = 'Square Off 2 Daily ' + run.day + ' · ' + SO.KITS[run.kit].name + ' · ' + run.score.toLocaleString('en-US') + ' points · ' + S.roundsCleared + '/' + MO.DAILY_ROUNDS + ' rounds';
      if (!live) return; // finished after midnight: shown, but not counted for the new day
      if (run.score > old.best) S.newRecord = 'Your best score today: ' + run.score.toLocaleString('en-US');
      if (run.score > DL.target && old.best <= DL.target) rec.dailyWins = (rec.dailyWins || 0) + 1;
      d.daily = { day: run.day, best: Math.max(old.best, run.score), tries: old.tries + 1, rounds: Math.max(old.rounds, S.roundsCleared) };
    }
  };

  /* ---------- mastery colors ---------- */
  function hsl(hex) { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255), mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn; if (!d) return [0, 0, l]; const s = d / (1 - Math.abs(2 * l - 1)); const hh = mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return [hh * 60, s, l]; }
  function hex(h, s, l) { const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
  const looks = {};
  SO.charLook = function (kit, color) {
    const base = SO.KITS[kit].look; if (color == null) color = D() && MO.MASTERY[kit] ? MO.mastery(kit).color : 0;
    if (!color) return base;
    const key = kit + color; if (looks[key]) return looks[key];
    if (color === 2) return looks[key] = Object.assign({}, base, { body: '#322f52', dark: '#12101f', off: '#f2b632', plate: '#ffd766', jet: '#c08a1e' });
    const turn = c => { const [h, s, l] = hsl(c); return s < 0.3 ? hex(265, 0.55, Math.max(0.3, Math.min(0.72, l))) : hex((h + 150) % 360, s, l); };
    return looks[key] = Object.assign({}, base, { body: turn(base.body), dark: turn(base.dark), off: base.body, plate: base.original ? turn(base.plate) : base.plate });
  };
})();
