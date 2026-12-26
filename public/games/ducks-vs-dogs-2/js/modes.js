/* Ducks vs. Dogs 2 — extra modes: Daily Pond, Duck Draft, Last Stand, Bad Dogs, Custom Pond and the Challenge ladder.
   Everything here is data plus small level builders; battle.js plays the levels and hub.js draws the menus. */
(function (D) {
  'use strict';
  const S = D.Save, ALL = [0, 1, 2, 3, 4];
  const level = o => Object.assign({ special: true, lanes: ALL, mode: 'normal', env: {}, start: 150, sky: true, obj: [], flags: [], waves: 10, w: 1 }, o);

  /* ------------------------------------------------------------ RULE TWISTS */
  // k: how much harder (above 1) or easier the twist makes a level; Custom Pond pays by it
  D.TWISTS = {
    zoomies: { name: 'Zoomies', icon: '💨', desc: 'Dogs move 40% faster.', k: 1.3, mods: { dogSpeed: 1.4 } },
    tiny: { name: 'Ankle Biters', icon: '🐜', desc: 'Twice as many dogs, each half as tough.', k: 1.1, mods: { dogHp: 0.5, dogScale: 0.72, crowd: 2 } },
    giants: { name: 'Big Dogs', icon: '🦴', desc: 'Fewer dogs, but they are huge, slow and very tough.', k: 1.2, mods: { dogHp: 2.4, dogScale: 1.35, dogSpeed: 0.85, crowd: 0.6 } },
    drought: { name: 'Dry Spell', icon: '🌵', desc: 'No crumbs fall from the sky, but you start with 250 more.', k: 1.15, sky: false, start: 250, mods: { crowd: 0.85 } },
    nogeese: { name: 'Goose Holiday', icon: '🏖️', desc: 'No Goose Patrol. One dog at the pond ends it.', k: 1.25, mods: { noGeese: true } },
    glass: { name: 'Glass Ducks', icon: '🫧', desc: 'Ducks hit 60% harder but have a quarter of their health.', k: 1.05, mods: { duckDmg: 1.6, duckHp: 0.25 } },
    short: { name: 'Backyard Only', icon: '🚧', desc: 'Ducks may only stand on the five columns nearest the pond.', k: 1.15, mods: { maxCol: 4 } },
    pricey: { name: 'Bread Inflation', icon: '💸', desc: 'Every duck costs 40% more crumbs.', k: 1.25, mods: { cost: 1.4 } },
    frenzy: { name: 'Quack Frenzy', icon: '🪶', desc: 'A free Quack Power charge every 12 seconds, and much bigger packs.', k: 1, mods: { qpRegen: 12, crowd: 1.45 } },
    quick: { name: 'Quick Wings', icon: '⚡', desc: 'Duck cards recharge twice as fast, and packs are bigger.', k: 0.95, mods: { cd: 0.5, crowd: 1.25 } }
  };
  D.TWIST_ORDER = Object.keys(D.TWISTS);
  // twists that change the same number multiply together
  function twist(lv, ids) {
    const mods = {};
    ids.forEach(id => {
      const t = D.TWISTS[id];
      if (t.sky === false) lv.sky = false;
      if (t.start) lv.start += t.start;
      Object.keys(t.mods || {}).forEach(k => { const v = t.mods[k]; mods[k] = typeof v === 'number' && mods[k] != null && k !== 'maxCol' && k !== 'qpRegen' ? mods[k] * v : v; });
    });
    lv.mods = mods;
    lv.rules = (lv.rules || []).concat(ids.map(id => D.TWISTS[id].icon + ' ' + D.TWISTS[id].name + ': ' + D.TWISTS[id].desc));
    return lv;
  }

  const PLACES = [
    null,
    { name: 'Sunny Park', env: {}, pool: { mutt: 3, helmet: 1.5, runner: 1, pogo: 1 } },
    { name: 'Moonlit Marsh', env: { fog: [7, 8] }, pool: { mutt: 3, helmet: 2, runner: 1, pogo: 1, digger: 0.7, door: 0.8 } },
    { name: 'Boardwalk Canals', env: { water: [2] }, pool: { mutt: 3, helmet: 2, snorkel: 1, skater: 1, runner: 1 } },
    { name: 'Snowy Gardens', env: { ice: [0, 4] }, pool: { mutt: 3, helmet: 2, husky: 1, samoyed: 0.7, door: 0.7 } },
    { name: 'Backyard Fortress', env: {}, pool: { mutt: 2, helmet: 2, knight: 0.8, catapult: 0.6, chihuahua: 1, skater: 1 } },
    { name: 'Haunted Kennel', env: { graves: [[6, 1], [6, 3]], graveRise: true }, pool: { mutt: 2, helmet: 1.5, phantom: 0.8, mummy: 0.8, werewoof: 0.6 } }
  ];
  D.PLACES = PLACES;

  /* ------------------------------------------------------------ DAILY POND */
  D.dayKey = function (date) { const d = date || new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  function dayRandom(key) {
    let h = 2166136261;
    for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
    return () => { h = (h + 0x6D2B79F5) | 0; let t = Math.imul(h ^ (h >>> 15), 1 | h); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  D.dailyLevel = function (key) {
    key = key || D.dayKey();
    const rnd = dayRandom('pond:' + key), one = a => a[Math.floor(rnd() * a.length)];
    const w = 1 + Math.floor(rnd() * 6), place = PLACES[w];
    const team = ['bread', one(['puddle', 'puddle', 'twisty']), one(['reed', 'tall', 'squeak'])];
    if (place.env.water) team.push('raft');
    if (place.env.graves) team.push('spade');
    const add = list => { const left = list.filter(id => team.indexOf(id) < 0); if (left.length) team.push(one(left)); };
    add(['double', 'boomer', 'longbill']); add(['lob', 'storm', 'zappy', 'cocoa']); add(['boom', 'snap', 'hammer', 'frost']); add(['frost', 'gusty', 'syrup', 'bubble', 'patch', 'drum']);
    const id = one(D.TWIST_ORDER.filter(t => t !== 'glass' || w < 5));
    const hard = D.TWISTS[id].k >= 1.15 ? 0.86 : 1;
    return twist(level({
      id: 'daily', special: 'daily', day: key, seed: 'daily-' + key, w, name: 'Daily Pond · ' + place.name, env: place.env, pool: place.pool, forced: team, twist: id,
      start: 300, waves: 9, base: 3 * hard, grow: 0.9 * hard, flags: [4, 8],
      story: 'One pond, one flock, one twist. It is the same for everyone today, and a new one arrives at midnight.',
      teamNote: 'Today\'s flock is lent to you. You keep nothing but the glory (and the coins).'
    }), [id]);
  };
  D.dailyCoins = streak => 120 + 20 * Math.min(5, Math.max(0, streak - 1));

  /* ------------------------------------------------------------ DUCK DRAFT */
  D.PERKS = {
    crumbs: { name: 'Bread Delivery', icon: '🥖', desc: '+250 crumbs right now.' },
    power: { name: 'Hot Sauce', icon: '🌶️', desc: 'All ducks deal 20% more damage.' },
    speed: { name: 'Metronome', icon: '🥁', desc: 'All ducks attack 20% faster.' },
    quick: { name: 'Fast Feathers', icon: '⏱️', desc: 'Every card recharges 25% faster and is ready now.' },
    cheap: { name: 'Coupon Book', icon: '✂️', desc: 'Ducks cost 15% less.' },
    tough: { name: 'Bubble Wrap', icon: '🛡️', desc: 'All ducks get 30% more health and are fully healed.' },
    feather: { name: 'Golden Feathers', icon: '🪶', desc: 'Refill Quack Power, and carry one more charge.' },
    goose: { name: 'Goose Reunion', icon: '🪿', desc: 'Every Goose Patrol you have lost comes back.' }
  };
  D.DRAFT_DUCKS = ['double', 'frost', 'lob', 'gusty', 'patch', 'zappy', 'thistle', 'boom', 'storm', 'bubble', 'drum', 'shield', 'longbill', 'cocoa', 'tall', 'sour', 'hammer', 'snap', 'boomer', 'syrup', 'twisty', 'squeak', 'decoy', 'sizzle', 'magnet'];
  D.draftLevel = () => level({
    id: 'draft', special: 'draft', seed: 'draft-' + Math.floor(Math.random() * 1e9), w: 1 + Math.floor(Math.random() * 2) * 4, name: 'Duck Draft', mode: 'draft', draftEvery: 2,
    forced: ['bread', 'puddle', 'reed'], start: 200, waves: 16, base: 2.4, grow: 1.05, flags: [7, 11, 15], firstWave: 18,
    pool: { mutt: 3, helmet: 2, runner: 1, pogo: 1, door: 0.8, skater: 0.8, digger: 0.6, knight: 0.5, husky: 0.6 },
    story: 'Start with three ducks. After every round, pick one of three cards: a new duck or a boost. No two runs are the same.',
    rules: ['Eight rounds of two waves.', 'After each round, choose 1 of 3 cards.', 'Any duck can turn up, even ones you do not own yet.'],
    teamNote: 'Everyone starts a draft with the same three ducks.'
  });

  /* ------------------------------------------------------------ LAST STAND */
  D.standLevel = () => level({
    id: 'stand', special: 'stand', w: 5, name: 'Last Stand', mode: 'budget', sky: false, start: 1500, gateEvery: 2, gateCrumbs: 325, waves: 10, base: 5.4, grow: 1.4, flags: [5, 9],
    pool: { mutt: 3, helmet: 2, runner: 1, pogo: 1, door: 0.8, knight: 0.6, digger: 0.6, chihuahua: 1 },
    story: 'A big pile of crumbs and no more baking. Set up your defence, then open the gate when you are ready.',
    rules: ['No crumbs from bakers or the sky.', 'Build in peace, then press “Release the dogs!”', 'Five rounds, with +325 crumbs after each one.']
  });

  /* ------------------------------------------------------------ BAD DOGS */
  D.HEIST_COL = 6;
  D.HEIST_KEY = { p: 'puddle', b: 'bread', r: 'reed', s: 'snap', f: 'frost', d: 'double', t: 'tall', h: 'thistle', l: 'lob', g: 'gusty', z: 'zappy', H: 'hammer', S: 'squeak', B: 'longbill', D: 'drum' };
  D.DOG_COST = { mutt: 50, chihuahua: 25, runner: 75, helmet: 125, pogo: 100, digger: 125, door: 125, nurse: 100, skater: 100, balloon: 125, phantom: 125, knight: 225, bulldozer: 350, husky: 150, sneaky: 75, mummy: 150 };
  const heist = (id, name, w, start, dogs, map, story) => level({ id: 'heist' + id, special: 'heist', n: id, w, name: 'Bad Dogs · ' + name, short: name, mode: 'reverse', start, sky: false, dogs, map, waves: 0, story });
  D.HEISTS = [
    heist(1, 'First Sniff', 1, 175, ['mutt', 'helmet'], ['bp....', '.b....', 'b.p...', '.b....', 'bp....'], 'You are the dogs now. Get one dog past the ducks in every lane.'),
    heist(2, 'Wall of Reeds', 1, 175, ['mutt', 'pogo', 'helmet'], ['bp.r..', 'b..p..', 'bp..r.', 'b..p..', 'bp.r..'], 'Pogo Poodles bounce right over the first duck they meet.'),
    heist(3, 'Mind the Snap', 1, 125, ['chihuahua', 'mutt', 'helmet'], ['bp..s.', 'bb.p..', 'pb..s.', 'bb.p..', 'bp..s.'], 'Snapshells snap once. Send something small first.'),
    heist(4, 'Digging Season', 2, 875, ['mutt', 'digger', 'door'], ['bpr.h.', 'bdr...', 'b.pp..', 'bdr...', 'bpr.h.'], 'Diggers tunnel under the whole defence. Shepherds carry a door.'),
    heist(5, 'Cold Paws', 4, 650, ['mutt', 'husky', 'helmet', 'balloon'], ['bfp...', 'bp.r..', 'bf.pr.', 'bp.r..', 'bfp...'], 'Straight shots pass under a Balloon Beagle.'),
    heist(6, 'Ghost Shift', 6, 625, ['mutt', 'phantom', 'helmet', 'chihuahua'], ['bp.tr.', 'bz....', 'b.dps.', 'bz....', 'bp.tr.'], 'Phantom Pups float through ducks, but they never stop to eat them.'),
    heist(7, 'Loaf Fortress', 5, 450, ['mutt', 'door', 'pogo', 'knight'], ['bblp.r', 'b.d.r.', 'bbld..', 'b.d.r.', 'bblp.r'], 'Lob Mallards throw right over a screen door. Pick another disguise.'),
    heist(8, 'The Great Bread Robbery', 6, 1000, ['chihuahua', 'digger', 'balloon', 'knight', 'bulldozer'], ['bdBfrs', 'bzdt.h', 'bDddHr', 'bzdt.h', 'bdBfrs'], 'The best-guarded bread in the world. Good thing you brought a bulldozer.')
  ];
  D.heistOpen = i => S.modeOpen('heist') && (i === 0 || !!S.data.modes.heist[D.HEISTS[i - 1].id]);

  /* ------------------------------------------------------------ CHALLENGES */
  const ch = (id, name, icon, req, w, twists, o) => twist(level(Object.assign({ id: 'ch_' + id, special: 'challenge', name, icon, req, w, env: PLACES[w].env, pool: PLACES[w].pool, coins: 60 + w * 15, start: 200 }, o)), twists);
  D.CHALLENGES = [
    ch('zoom', 'Zoomie Storm', '💨', '1-6', 1, ['zoomies'], { base: 3, grow: 1, flags: [5, 9], story: 'Somebody gave the whole pack espresso.' }),
    ch('ants', 'Ankle Biters', '🐜', '1-8', 1, ['tiny'], { base: 2.6, grow: 0.85, flags: [5, 9], story: 'They are small. They are adorable. They are everywhere.' }),
    ch('dry', 'Dry Spell', '🌵', '2-3', 2, ['drought'], { base: 2.7, grow: 0.9, flags: [9], story: 'Not a crumb in the sky. Bake your own.' }),
    ch('goose', 'Goose Holiday', '🏖️', '2-6', 2, ['nogeese'], { base: 2.8, grow: 0.9, flags: [9], medal: 'lost', story: 'The Goose Patrol left a note: “Back Tuesday. Good luck.”' }),
    ch('glass', 'Glass Ducks', '🫧', '3-2', 3, ['glass'], { base: 3.4, grow: 1.1, flags: [5, 9], story: 'Hit first, hit hard, and do not get touched.' }),
    ch('yard', 'Backyard Only', '🚧', '3-6', 3, ['short'], { base: 6.2, grow: 2.6, flags: [9], story: 'The neighbours complained. Ducks stay on this side of the fence.' }),
    ch('big', 'Big Dogs', '🦴', '4-2', 4, ['giants'], { base: 4.1, grow: 1.45, flags: [9], story: 'Who has been feeding them?' }),
    ch('frenzy', 'Quack Frenzy', '🪶', '4-6', 4, ['frenzy'], { base: 3.6, grow: 1.2, flags: [4, 7, 9], story: 'All the Quack Power you could want. You will want it.' }),
    ch('price', 'Bread Inflation', '💸', '5-2', 5, ['pricey'], { start: 300, base: 3.4, grow: 1.1, flags: [9], story: 'A loaf costs how much now?' }),
    ch('fog', 'Lights Out', '🌫️', '5-5', 2, [], { env: { fog: [3, 4, 5, 6, 7, 8] }, pool: { mutt: 2, helmet: 2, sneaky: 2.5, runner: 1, digger: 1, phantom: 0.6 }, base: 3.8, grow: 1.2, flags: [5, 9], rules: ['🌫️ Fog covers most of the field, and half the pack wears camouflage.', 'Lantern Loons are your best friends.'], story: 'Something is out there. Several somethings.' }),
    ch('all', 'Everything at Once', '🎪', '6-4', 6, ['zoomies', 'tiny', 'drought'], { start: 300, base: 2.7, grow: 0.8, flags: [9], coins: 200, story: 'Fast ones. Tiny ones. No crumbs. This was not our idea.' }),
    ch('night', 'Nightmare Barkula', '🦇', '6-8', 6, [], { boss: 'barkula', bossHpK: 1.25, env: {}, start: 1600, coins: 300, waves: 0, rules: ['🦇 Count Barkula again, with 25% more health.'], story: 'He has been practising in front of a mirror. He could not see himself, but still.' })
  ];
  D.challengeOpen = c => S.isCleared(c.req);
  D.challengeRules = c => c.medal === 'lost'
    ? ['Win', 'Win, losing 8 ducks or fewer', 'Win, losing 3 ducks or fewer']
    : ['Win', 'Win with at most 1 Goose Patrol used', 'Win without any Goose Patrol'];
  D.challengeMedal = (c, st) => c.medal === 'lost' ? (st.lost <= 3 ? 3 : st.lost <= 8 ? 2 : 1) : (st.goose === 0 ? 3 : st.goose <= 1 ? 2 : 1);

  /* ------------------------------------------------------------ CUSTOM POND */
  D.CUSTOM_LEVELS = [{ name: 'Paddle', k: 0.7, pay: 0.6 }, { name: 'Splash', k: 1, pay: 1 }, { name: 'Tsunami', k: 1.45, pay: 1.6 }];
  D.CUSTOM_LENGTHS = [{ name: 'Short', waves: 6, pay: 0.6 }, { name: 'Normal', waves: 10, pay: 1 }, { name: 'Long', waves: 16, pay: 1.7 }];
  D.customCoins = c => Math.round(40 * D.CUSTOM_LEVELS[c.level].pay * D.CUSTOM_LENGTHS[c.len].pay * c.twists.reduce((a, id) => a * D.TWISTS[id].k, 1) / 5) * 5;
  D.customLevel = function (c) {
    const p = PLACES[c.w], L = D.CUSTOM_LEVELS[c.level], n = D.CUSTOM_LENGTHS[c.len].waves;
    return twist(level({
      id: 'custom', special: 'custom', seed: 'custom-' + Math.floor(Math.random() * 1e9), w: c.w, name: 'Custom Pond · ' + p.name, env: p.env, pool: p.pool, start: 200, waves: n,
      base: (2.6 + c.w * 0.25) * L.k, grow: (0.85 + c.w * 0.1) * L.k * Math.min(1, 10 / n + 0.15), flags: [Math.floor(n / 2), n - 1],
      story: L.name + ' difficulty, ' + n + ' waves. You asked for this.'
    }), c.twists);
  };

  /* ------------------------------------------------------------ MODE LIST */
  D.MODES = [
    { id: 'daily', name: 'Daily Pond', icon: 'duck:cocoa', color: '#ffd23f', req: '1-3', desc: 'A new pond, flock and twist every day. Win on days in a row for a bigger prize.' },
    { id: 'draft', name: 'Duck Draft', icon: 'duck:shiny', color: '#ff9ccc', req: '1-4', desc: 'Start with three ducks and pick a new card after every round. Eight rounds.' },
    { id: 'heist', name: 'Bad Dogs', icon: 'dog:helmet', color: '#ff9a6a', req: '1-5', desc: 'Play as the dogs! Eight puzzles: sneak past the ducks and steal the bread.' },
    { id: 'stand', name: 'Last Stand', icon: 'duck:hammer', color: '#c9b3ff', req: '1-8', desc: 'One big pile of crumbs, no baking, five rounds. You decide when the gate opens.' },
    { id: 'custom', name: 'Custom Pond', icon: 'duck:storm', color: '#9be0c0', req: '2-4', desc: 'Pick the place, the size and up to three twists. Harder ponds pay more.' },
    { id: 'endless', name: 'Endless Pond', icon: 'duck:boomer', color: '#8fd0ff', req: '2-8', desc: 'Waves never stop. Six arenas, and a record to beat in each.' },
    { id: 'rumble', name: 'Boss Rumble', icon: 'boss:barkley', color: '#ff8a7a', req: '6-8', desc: 'All six bosses in a row, at half health.' }
  ];
  S.modeOpen = id => S.isCleared(D.MODES.find(m => m.id === id).req);
  // the streak only counts while yesterday (or today) was won
  S.dailyStreak = function (today) {
    const d = S.data.modes.daily; today = today || new Date();
    const y = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    return d.last === D.dayKey(today) || d.last === D.dayKey(y) ? d.streak : 0;
  };
  S.dailyDone = () => S.data.modes.daily.last === D.dayKey();
  S.challengeMedals = () => D.CHALLENGES.reduce((n, c) => n + (S.data.modes.challenge[c.id] || 0), 0);
  S.heistsDone = () => D.HEISTS.filter(h => S.data.modes.heist[h.id]).length;
  S.miniMedals = () => Object.values(S.data.modes.mini).reduce((n, m) => n + (m.medal || 0), 0);

  // Books the result of an extra mode; returns the coin lines and what changed.
  D.bookResult = function (res) {
    const lv = res.level, M = S.data.modes, lines = [], out = { lines, record: false };
    const pay = (text, n) => { if (n > 0) lines.push([text, n]); };
    if (lv.special === 'daily') {
      if (res.win && M.daily.last !== lv.day) {
        // a pond started before midnight still counts for the day it belongs to
        const [y, m, d] = lv.day.split('-').map(Number);
        M.daily.streak = S.dailyStreak(new Date(y, m - 1, d)) + 1; M.daily.last = lv.day; M.daily.wins++;
        M.daily.best = Math.max(M.daily.best, M.daily.streak);
        pay('Daily Pond · day ' + M.daily.streak + ' in a row', D.dailyCoins(M.daily.streak));
      } else if (res.win) pay('Daily Pond replay', 20);
    } else if (lv.special === 'draft' || lv.special === 'stand') {
      const rec = M[lv.special], every = lv.draftEvery || lv.gateEvery, total = lv.waves / every;
      const rounds = out.rounds = res.win ? total : Math.max(0, Math.ceil(res.waves / every) - 1);
      out.record = rounds > rec.best; rec.best = Math.max(rec.best, rounds);
      pay('Rounds cleared: ' + rounds + ' / ' + total, rounds * (lv.special === 'draft' ? 8 : 12));
      if (res.win) { pay(rec.wins ? 'Victory' : 'First victory', rec.wins ? 40 : 250); rec.wins++; }
    } else if (lv.special === 'heist') {
      if (res.win) { pay(M.heist[lv.id] ? 'Bread stolen again' : 'First heist', M.heist[lv.id] ? 15 : 60 + lv.n * 15); M.heist[lv.id] = true; }
    } else if (lv.special === 'challenge') {
      if (res.win) {
        const had = M.challenge[lv.id] || 0, got = out.medal = D.challengeMedal(lv, res.stats);
        for (let k = had + 1; k <= got; k++) pay(['', 'Bronze', 'Silver', 'Gold'][k] + ' medal', lv.coins);
        if (got <= had) pay('Challenge replay', 35);
        out.record = got > had; M.challenge[lv.id] = Math.max(had, got);
      }
    } else if (lv.special === 'custom') {
      if (res.win) { pay('Pond saved', lv.pay); M.custom.wins++; }
    }
    if (res.stats.coins) pay('Coins picked up', res.stats.coins);
    out.total = lines.reduce((n, l) => n + l[1], 0);
    S.addCoins(out.total);
    return out;
  };

  /* ------------------------------------------------------------ TROPHIES */
  D.TROPHIES.push(
    { id: 't_daily', name: 'Pond Regular', desc: 'Win a Daily Pond.', coins: 75, check: s => s.data.modes.daily.wins >= 1 },
    { id: 't_daily5', name: 'Five-Day Forecast', desc: 'Win the Daily Pond 5 days in a row.', coins: 300, check: s => s.data.modes.daily.best >= 5 },
    { id: 't_draft', name: 'First Pick', desc: 'Win a Duck Draft.', coins: 200, check: s => s.data.modes.draft.wins >= 1 },
    { id: 't_stand', name: 'Still Standing', desc: 'Win a Last Stand.', coins: 200, check: s => s.data.modes.stand.wins >= 1 },
    { id: 't_heist', name: 'Who\'s a Bad Dog?', desc: 'Pull off all 8 Bad Dogs heists.', coins: 300, check: s => s.heistsDone() >= D.HEISTS.length },
    { id: 't_chal6', name: 'Up for It', desc: 'Win 6 different challenges.', coins: 200, check: s => Object.keys(s.data.modes.challenge).length >= 6 },
    { id: 't_chalgold', name: 'Golden Ladder', desc: 'Earn 24 challenge medals.', coins: 500, check: s => s.challengeMedals() >= 24 },
    { id: 't_mini', name: 'Arcade Duck', desc: 'Earn a medal in all 5 minigames.', coins: 150, check: s => Object.values(s.data.modes.mini).filter(m => m.medal > 0).length >= 5 },
    { id: 't_minigold', name: 'High Roller', desc: 'Earn gold in all 5 minigames.', coins: 400, check: s => s.miniMedals() >= 15 }
  );
})(window.DVD);
