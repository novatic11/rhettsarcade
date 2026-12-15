/* ==================================================================
   ROCK BOTTOM · rb-core.js
   The mode: the researcher page, difficulty, the run (shop → three doors → lineup → night), the round-10 doorcase and
   the wake-up outside Halvard Lab 4. It rides on the Endless machinery (ENDLESS / ESHOP) with E.run.rb = true and only
   splices the Rock Bottom entities into ENT while a Rock Bottom run is on.
   ================================================================== */
const RB = (() => {
  'use strict';
  const RBE = window.RBE, E = ENDLESS, X = E.X, S = ESHOP;
  const IDS = RBE.ids.slice();
  const DEF = Object.fromEntries(RBE.defs.map((d) => [d.id, d]));
  const RB = { on: false };

  /* ---------------------------------------------------------------- sounds, jumpscares and pay (keyed by id, harmless outside the mode) */
  ['knock_1', 'knock_2', 'knock_3', 'break_1', 'break_2', 'glasshit_1', 'glasshit_2', 'glass_1', 'glass_2', 'bell_1', 'bell_2', 'rock_1', 'rock_2', 'breath_1', 'eat_1', 'eat_2', 'eat_3', 'metal_1', 'metal_2', 'metal_3', 'crack_1', 'crack_2', 'slime_1', 'slime_2', 'roar_1', 'roar_2', 'machine_1', 'machine_2', 'tele_1', 'spring_1', 'spring_2', 'splash_1', 'splash_2', 'wood_1', 'wood_2', 'door_1', 'door_2'].forEach((n) => AU.SMP.push('rb_' + n));
  if (AU.ctx && AU.smp) AU.SMP.filter((n) => n.startsWith('rb_')).forEach((f) => fetch('sfx/' + f + '.ogg').then((r) => r.arrayBuffer()).then((b) => AU.ctx.decodeAudioData(b)).then((buf) => { const k = f.replace(/_\d+$/, ''); (AU.smp[k] = AU.smp[k] || []).push(buf); }).catch(() => {}));
  RBE.defs.forEach((d) => { JSCFG[d.id] = RBE.js[d.id]; PAY[d.id] = RBE.pay[d.id]; });

  /* ---------------------------------------------------------------- portraits: kept apart from the main cache, versioned by the model hash */
  const PV = String(Object.values(MD.RBKEY || {})[0] || 'x').split('_').pop();
  (() => { const c = U.store.get('rbPort', null); if (c && c.v === PV && c.p) Object.assign(portraits, c.p); })();
  const ps0 = PORT.save.bind(PORT);
  PORT.save = () => {
    const keep = {}; IDS.forEach((id) => { if (portraits[id]) keep[id] = portraits[id]; });
    const wasIn = ENT.filter((d) => d.rb); wasIn.forEach((d) => ENT.splice(ENT.indexOf(d), 1)); // the main cache never carries them
    try { ps0(); } finally { wasIn.forEach((d) => ENT.push(d)); }
    if (Object.keys(keep).length) U.store.set('rbPort', { v: PV, p: keep });
  };

  const splice = (on) => {
    for (let i = ENT.length - 1; i >= 0; i--) if (ENT[i].rb) ENT.splice(i, 1);
    if (on) RBE.defs.forEach((d) => ENT.push(d));
    RBE.on = on; RB.on = on;
  };

  /* ---------------------------------------------------------------- difficulty */
  const DIFF = {
    easy: { n: 'EASY', price: 0.85, door: 0.8, rate: 1, pay: 1.1, d: 'Gentler AI, cheaper shops, doors cost less power. One new entity a round.' },
    normal: { n: 'NORMAL', price: 1, door: 1, rate: 1, pay: 1, d: 'Rock Bottom as intended. One new entity a round.' },
    hard: { n: 'HARD', price: 1.2, door: 1.2, rate: 1.5, pay: 1, d: '+2 AI. Shops cost 20% more, doors drain 20% more. One or two new entities a round.' },
    vhard: { n: 'VERY HARD', price: 1.45, door: 1.4, rate: 2, pay: 0.95, d: '+4 AI. Shops cost 45% more, doors drain 40% more. Two new entities a round.' },
    extreme: { n: 'EXTREME', price: 1.8, door: 1.6, rate: 2, pay: 0.9, d: '+6 AI. Shops cost 80% more, doors drain 60% more, and the pay is worse. Two new entities a round.' },
  };
  const DK = Object.keys(DIFF);

  /* ---------------------------------------------------------------- stats and unlocks */
  const ST0 = { nights: 0, best: 0, ends: 0, deaths: 0, waters: 0, buys: 0, earned: 0, maxCash: 0, doors: 0, hang: 0, rec: 0, sunky: 0, power50: 0, hardR5: 0, endBy: {} };
  const stats = () => Object.assign({}, ST0, U.store.get('rbStats', {}) || {});
  const bump = (k, n = 1) => { if (RB.cnOn && !E.on) return stats(); /* custom nights never count toward unlocks */ const s = stats(); s[k] = (s[k] || 0) + n; U.store.set('rbStats', s); return s; };
  const setMax = (k, v) => { if (RB.cnOn && !E.on) return; const s = stats(); if (v > (s[k] || 0)) { s[k] = v; U.store.set('rbStats', s); } };
  RBE.stat = (k) => { if (!RB.on) return; bump(k); checkUnlocks();
    if (k === 'sunky' && RBE.char === 'funsurvivor') { const R = E.on && E.run; if (R) { R.money += 25; R.earned = (R.earned || 0) + 25; } G.power = Math.min(G.powerMax || 100, G.power + 3); G.toast('SUNKY SAYS THANKS' + (R ? ' · +$25' : '') + ' · +3% POWER', 1.6); }
  };

  /* ---------------------------------------------------------------- the researchers */
  const CH = [
    { id: 'halvard', n: 'Halvard Researcher', role: 'LAB ASSISTANT · HALVARD LAB 4', d: 'No tricks. No perks. Just you, a desk and two doors.', down: '', u: null,
      look: { skin: '#e8b48c', hair: '#4a2e1a', hs: 'short', top: '#f2f0ea', top2: '#c8c4ba', col: 'lab', acc: 'badge' } },
    { id: 'hazmat', n: 'Hazmat Technician', role: 'ASYNC CONTAINMENT CREW', d: 'Wearing the mask charges your power back up, about 1.5% a second. Masks go on twice as fast, and gas only needs 2 seconds of mask.', down: 'Everything else drains power 20% faster.', u: { t: 'Survive 3 Rock Bottom nights.', k: 'nights', n: 3 },
      look: { skin: '#d9a07a', hair: '#222', hs: 'none', top: '#e8c020', top2: '#9a7a08', col: 'suit', acc: 'gasmask' } },
    { id: 'megscout', n: 'M.E.G. Scout', role: 'MAJOR EXPLORER GROUP', d: 'Lineups lean toward gentler, cheaper entities, and the cards spell out how to survive each one. One extra lineup choice.', down: 'Nights pay 15% less.', u: { t: 'Reach round 5.', k: 'best', n: 5 },
      look: { skin: '#c68a62', hair: '#2a1a0e', hs: 'cap', top: '#56653a', top2: '#2f3a1f', col: 'jacket', acc: 'radio', capC: '#4c5a33' } },
    { id: 'broker', n: 'B.N.T.G. Broker', role: 'NONALIGNED TRADE GROUP', d: 'Starts the run with $450, and every shop is 25% cheaper.', down: 'Nights pay nothing. Only bounties, challenges and the King put money in your pocket.', u: { t: 'Earn $1,500 in Rock Bottom.', k: 'earned', n: 1500 },
      look: { skin: '#b07a52', hair: '#d8d2c4', hs: 'slick', top: '#6c1e2c', top2: '#3e0c16', col: 'vest', acc: 'monocle' } },
    { id: 'guard', n: 'Night Guard', role: 'OUTPOST 7 SECURITY', d: 'Power does not drain at all while you have one thing or less running.', down: 'With two or more things running, it drains 60% faster.', u: { t: 'Survive 10 Rock Bottom nights.', k: 'nights', n: 10 },
      look: { skin: '#8a5a3a', hair: '#1a1410', hs: 'cap', top: '#2a3a5a', top2: '#141e30', col: 'shirt', acc: 'flashlight', capC: '#1e2a44' } },
    { id: 'electrician', n: 'The Electrician', role: 'LEVEL 2 MAINTENANCE', d: 'A backup generator: the first time your power would run out each night, it kicks in with 20%. Shorted doors come back twice as fast.', down: 'Every night starts at 85% power.', u: { t: 'Survive a night with 50% power left.', k: 'power50', n: 1 },
      look: { skin: '#e0aa82', hair: '#8a4a1a', hs: 'beanie', top: '#3a5a8a', top2: '#1e3050', col: 'overall', acc: 'tools', capC: '#c8641a' } },
    { id: 'nurse', n: 'Field Medic', role: 'OUTPOST 7 INFIRMARY', d: '+2 almond water every night. Each drink also cools the office down and gives back 3% power. Paralysis wears off twice as fast.', down: 'Starts the run with $0.', u: { t: 'Drink 10 almond waters in Rock Bottom.', k: 'waters', n: 10 },
      look: { skin: '#f0c4a0', hair: '#2a1a12', hs: 'bun', top: '#e8eef0', top2: '#b8c4c8', col: 'scrub', acc: 'cross' } },
    { id: 'radio', n: 'Radio Operator', role: 'M.E.G. COMMS', d: 'Phone threats give you 50% more time and lures recharge twice as fast. The clock runs 40% faster while the monitor is up.', down: 'It runs 25% slower while the monitor is down.', u: { t: 'Hang up on the Spokeslady 5 times.', k: 'hang', n: 5 },
      look: { skin: '#a8724c', hair: '#141010', hs: 'curly', top: '#5a4a2a', top2: '#302614', col: 'jacket', acc: 'headset' } },
    { id: 'cartographer', n: 'The Cartographer', role: 'LEVEL SURVEYOR', d: 'Four doors to choose from every round, and their good sides are 25% stronger.', down: 'One fewer lineup choice every round.', u: { t: 'Open 15 doors in Rock Bottom.', k: 'doors', n: 15 },
      look: { skin: '#dca07c', hair: '#6a4a2a', hs: 'long', top: '#8a6a3a', top2: '#4a3a1a', col: 'coat', acc: 'map' } },
    { id: 'funsurvivor', n: 'Level Fun Survivor', role: 'ESCAPED THE PARTY', d: 'Every entity is 1 AI calmer, and keeping Sunky happy pays $25 and 3% power.', down: 'Sunky is always on your roster, 3 AI angrier.', u: { t: 'Keep Sunky happy 5 times.', k: 'sunky', n: 5 },
      look: { skin: '#e8b490', hair: '#c83a7a', hs: 'messy', top: '#f0c31c', top2: '#b08a08', col: 'tee', acc: 'partyhat' } },
    { id: 'gambler', n: 'The Gambler', role: 'B.N.T.G. CARD TABLE REGULAR', d: 'Door modifiers come 50% stronger. Night pay is a coin flip: double or half. Shop prices are loaded dice: some half off, some 50% dearer.', down: 'You can\'t read the doors: their modifiers stay hidden until you open one.', u: { t: 'Hold $600 at once.', k: 'maxCash', n: 600 },
      look: { skin: '#c89070', hair: '#1a1a1a', hs: 'slick', top: '#1a1a22', top2: '#08080c', col: 'suit2', acc: 'cards' } },
    { id: 'camcorder', n: 'Found Footage Cameraman', role: 'STILL FILMING', d: 'F: a camera flash (4% power, 30 s cooldown) that drives back everything at your doors and window. Everything it drives back is footage worth $8.', down: 'Your camera feeds carry extra static.', u: { t: 'Stop CAM REC 10 times.', k: 'rec', n: 10 },
      look: { skin: '#e2ae88', hair: '#5a3a1e', hs: 'short', top: '#4a4a52', top2: '#26262c', col: 'hoodie', acc: 'camcorder' } },
    { id: 'salesman', n: 'Door-to-Door Salesman', role: 'BACKROOMS ENCYCLOPEDIAS, INC.', d: 'B: barricade the door you are facing. It stays shut for 12 seconds and uses no power (60 s cooldown). Every shop is 20% off.', down: 'No power bonus after a night, and nights pay 10% less.', u: { t: 'Buy 25 things in Rock Bottom shops.', k: 'buys', n: 25 },
      look: { skin: '#e6b892', hair: '#7a5a2a', hs: 'part', top: '#5a7a9a', top2: '#2e4258', col: 'suit2', acc: 'briefcase' } },
    { id: 'intern', n: 'Async Intern', role: 'ASYNC RESEARCH INSTITUTE', d: 'Starts with two random perks, and gets a free perk after every third night.', down: 'Only 2 almond water each night.', u: { t: 'Survive a Rock Bottom night.', k: 'nights', n: 1 },
      look: { skin: '#f0c0a0', hair: '#d8a040', hs: 'pony', top: '#f6f4ee', top2: '#c8c4b8', col: 'lab', acc: 'clipboard' } },
    { id: 'stilllife', n: 'Still Life', role: 'A COPY OF A RESEARCHER', d: 'Two spare copies of you: 5 lives per run instead of 3.', down: 'Every copy that wakes up makes everything 1 AI angrier for the rest of the run.', u: { t: 'Die 10 times in Rock Bottom.', k: 'deaths', n: 10 },
      look: { skin: '#c8c2b8', hair: '#4a4440', hs: 'short', top: '#d8d4cc', top2: '#a8a49c', col: 'lab', acc: 'stilllife' } },
    { id: 'noclipper', n: 'The Noclipper', role: 'FELL OUT OF REALITY (TWICE)', d: 'Q: noclip ten minutes ahead, once a night. Every third night survived earns a banish: strike one entity off your roster.', down: 'Every lineup makes you take one more entity.', u: { t: 'Reach the doorcase at round 10.', k: 'ends', n: 1 },
      look: { skin: '#d8a888', hair: '#2a2a3a', hs: 'hood', top: '#3a2a5a', top2: '#1a1030', col: 'hoodie', acc: 'glitch' } },
    { id: 'diver', n: 'Level 7 Diver', role: 'THALASSOPHOBIA SURVEY', d: 'The office never warms by itself: only shut doors, the monitor and the flashlight heat it.', down: 'The vents clog 40% faster.', u: { t: 'Survive round 5 on Hard or harder.', k: 'hardR5', n: 1 },
      look: { skin: '#b88a6a', hair: '#1a2a2a', hs: 'none', top: '#1a3a4a', top2: '#0a1a24', col: 'wetsuit', acc: 'diving' } },
    { id: 'director', n: 'Containment Director', role: 'ASYNC OVERSIGHT BOARD', d: 'Nights pay 50% more, and you take one fewer entity in every lineup.', down: 'Every entity is 3 AI angrier.', u: { t: 'Reach round 7.', k: 'best', n: 7 },
      look: { skin: '#d4a07c', hair: '#b8b4ac', hs: 'slick', top: '#2e3440', top2: '#14181e', col: 'suit2', acc: 'badge' } },
  ];
  const CHBY = Object.fromEntries(CH.map((c) => [c.id, c]));
  const unlocked = (c, s = stats()) => !c.u || (s[c.u.k] || 0) >= c.u.n || U.store.get('rbUnlockAll', false);
  let known = U.store.get('rbKnown', null);
  if (!known) { known = CH.filter((c) => unlocked(c)).map((c) => c.id); U.store.set('rbKnown', known); }
  const fresh = [];
  function checkUnlocks() {
    const s = stats(); let k = U.store.get('rbKnown', []) || [];
    CH.forEach((c) => { if (unlocked(c, s) && !k.includes(c.id)) { k.push(c.id); fresh.push(c.id); if (G.state === 'playing') G.toast('NEW RESEARCHER UNLOCKED: ' + c.n.toUpperCase(), 3); } });
    U.store.set('rbKnown', k);
    if (CH.every((c) => k.includes(c.id)) && typeof ACH !== 'undefined') ACH.give('rbcast');
  }

  /* ---------------------------------------------------------------- perks you can buy in the Rock Bottom shops (r: wares) */
  const PK = [
    { id: 'cereal', n: 'Box of Cereal', p: 70, d: "Sunky's meter fills twice as fast." },
    { id: 'earplugs', n: 'Foam Earplugs', p: 110, d: 'The Memory Wyrm hears 40% less of what you do.' },
    { id: 'antivirus', n: 'Antivirus.exe', p: 90, d: 'ball.exe popups and tgochi\'s hunger come 40% slower.' },
    { id: 'tipjar', n: 'Tip Jar', p: 50, d: 'The Bellhopper takes half the tip.' },
    { id: 'heater', n: 'Space Heater', p: 90, d: 'The Chupavidas pull 40% less heat out of the room.' },
    { id: 'shears', n: 'Pruning Shears', p: 80, d: 'Snatcher Weeds and Livingshed webs need one cut fewer.' },
    { id: 'cheat', n: 'Puzzle Cheat Sheet', p: 80, d: "The Puzzle Maker's patterns are one shorter and you get 4 more seconds." },
    { id: 'rewinder', n: 'VHS Rewinder', p: 100, d: 'STOP on the CAM REC panel rewinds 60% instead of 40%.' },
    { id: 'torch', n: 'Blowtorch', p: 70, d: 'Burning the Growth costs 1% power instead of 2%.' },
    { id: 'shades', n: 'Welding Goggles', p: 140, d: 'Staring threats (Bearded Still Life, Mother) take 50% longer to get you.' },
    { id: 'horn', n: 'Air Horn', p: 110, d: 'The Junkhunk revs once more before it charges, and the Dentists give you an extra second.' },
    { id: 'frames', n: 'Reinforced Frames', p: 130, d: 'Frost Boars need 4 dents to break a door, Pirate Clark needs 5 knocks.' },
    { id: 'salt', n: 'Rock Salt', p: 60, d: 'The Snail in Yellow crawls 40% slower.' },
    { id: 'bugspray', n: 'Bug Spray', p: 90, d: 'Reality Bugs static builds 40% slower.' },
    { id: 'musicbox', n: 'Music Box', p: 90, d: 'Cuddlemare eggs hatch 40% slower.' },
    { id: 'hourglass', n: 'Cracked Hourglass', p: 110, d: 'A Chrono-Wisp only winds the clock back 5 minutes.' },
    { id: 'whistle', n: 'Duck Whistle', p: 50, d: 'Athenian Ducks never waddle in. They just complain.' },
    { id: 'wallet', n: 'Deep Pockets', p: 150, d: '+15% pay after every night.' },
    { id: 'stopwatch', n: 'Stopwatch', p: 160, d: 'One more second on every door-timing threat (Dentists, Junkhunk, Cuddlemare, Frost Boars).' },
    { id: 'kinglink', n: 'Royal Cufflinks', p: 60, d: 'The King pays double.' },
  ];
  const PKBY = Object.fromEntries(PK.map((p) => [p.id, p]));
  RBE.has = (id) => !!(RBE.perks && RBE.perks.includes(id));
  const PKGL = {"cereal":"<rect x=\"14\" y=\"9\" width=\"20\" height=\"29\" rx=\"1.5\"/><path d=\"M14 16h20\"/><path d=\"M18 27a6 6 0 0 0 12 0z\" fill=\"#ffd84a\" stroke=\"none\"/><path d=\"M18 27h12\"/><path d=\"M27 21l5-4\"/>","earplugs":"<rect x=\"11\" y=\"12\" width=\"9\" height=\"19\" rx=\"4.5\" fill=\"#ff8a3a\" stroke=\"none\"/><rect x=\"28\" y=\"12\" width=\"9\" height=\"19\" rx=\"4.5\" fill=\"#ff8a3a\" stroke=\"none\"/><path d=\"M15.5 31q0 7 8.5 7t8.5-7\"/>","antivirus":"<path d=\"M24 9l12 4v10c0 8-6 13-12 16-6-3-12-8-12-16V13z\"/><path d=\"M18 24l4.5 4.5L31 19\" stroke=\"#ffd84a\"/>","tipjar":"<path d=\"M15 17h18v17a4 4 0 0 1-4 4H19a4 4 0 0 1-4-4z\"/><path d=\"M13 12h22v5H13z\"/><circle cx=\"24\" cy=\"28\" r=\"5\" fill=\"#ffd84a\" stroke=\"none\"/><path d=\"M21 12V9M27 12V7\"/>","heater":"<rect x=\"10\" y=\"12\" width=\"28\" height=\"21\" rx=\"3\"/><path d=\"M14 19q2.5-3 5 0t5 0 5 0 5 0M14 26q2.5-3 5 0t5 0 5 0 5 0\" stroke=\"#ff8a3a\"/><path d=\"M15 33v4M33 33v4\"/>","shears":"<circle cx=\"15\" cy=\"34\" r=\"4.5\"/><circle cx=\"27\" cy=\"36\" r=\"4.5\"/><path d=\"M18 31L37 11M30 33L23 13\"/>","cheat":"<path d=\"M13 9h16l6 6v24H13z\"/><path d=\"M29 9v6h6\"/><path d=\"M17 21h14M17 26h14M17 31h9\"/><path d=\"M27 31l2 2 4-5\" stroke=\"#ffd84a\"/>","rewinder":"<rect x=\"8\" y=\"12\" width=\"32\" height=\"20\" rx=\"2\"/><circle cx=\"17\" cy=\"22\" r=\"4\"/><circle cx=\"31\" cy=\"22\" r=\"4\"/><path d=\"M21 22h6\"/><path d=\"M24 34l-6 3.5 6 3.5zM31 34l-6 3.5 6 3.5z\" fill=\"#fff\"/>","torch":"<rect x=\"9\" y=\"20\" width=\"11\" height=\"18\" rx=\"3\"/><path d=\"M12 20v-4h5v4M20 25h9l4-3\"/><path d=\"M35 17q7 3 0 9q-3-4 0-9z\" fill=\"#ff8a3a\" stroke=\"none\"/>","shades":"<path d=\"M7 21h34\"/><circle cx=\"16\" cy=\"25\" r=\"6.5\" fill=\"#1d2a1d\"/><circle cx=\"32\" cy=\"25\" r=\"6.5\" fill=\"#1d2a1d\"/><path d=\"M14 22.5l3-1.5M30 22.5l3-1.5\" stroke=\"#ffd84a\"/>","horn":"<rect x=\"9\" y=\"21\" width=\"10\" height=\"17\" rx=\"2\"/><path d=\"M12 21v-3h4v3\"/><path d=\"M19 25l13-8v20l-13-7z\"/><path d=\"M36 20q3 7 0 14M40 17q5 10 0 20\"/>","frames":"<path d=\"M12 39V9h24v30\"/><path d=\"M17 39V14h14v25\"/><path d=\"M8 39h32\"/><path d=\"M12 17h5M12 31h5M31 17h5M31 31h5\" stroke=\"#ffd84a\"/>","salt":"<path d=\"M16 19h16l-2.5 19h-11z\"/><path d=\"M17 19q7-11 14 0\"/><path d=\"M21 14.5h.1M24 13h.1M27 14.5h.1\" stroke-width=\"2.6\"/><path d=\"M14 9l2 2M34 9l-2 2\" stroke=\"#ffd84a\"/>","bugspray":"<rect x=\"12\" y=\"18\" width=\"13\" height=\"20\" rx=\"2\"/><rect x=\"15\" y=\"12\" width=\"7\" height=\"6\"/><path d=\"M22 14h3\"/><path d=\"M29 13h.1M33 10h.1M34 16h.1M38 12h.1\" stroke-width=\"2.8\"/><path d=\"M15 25h7\" stroke=\"#ffd84a\"/>","musicbox":"<rect x=\"9\" y=\"23\" width=\"22\" height=\"14\" rx=\"2\"/><path d=\"M9 28h22M31 30h5v-5\"/><path d=\"M23 19V8l9-2v11\"/><circle cx=\"21\" cy=\"19\" r=\"2.6\" fill=\"#fff\"/><circle cx=\"30\" cy=\"17\" r=\"2.6\" fill=\"#fff\"/>","hourglass":"<path d=\"M14 9h20M14 39h20M17 9c0 9 14 9 14 15s-14 6-14 15M31 9c0 9-14 9-14 15s14 6 14 15\"/><path d=\"M27 14l-3 5 3 3-2 4\" stroke=\"#ffd84a\"/>","whistle":"<path d=\"M10 21h17a8.5 8.5 0 1 1-8.5 8.5H10z\"/><path d=\"M27 21v-4h9\"/><circle cx=\"26\" cy=\"29.5\" r=\"2.5\" fill=\"#fff\"/><path d=\"M38 12l3-3M38 18h4\" stroke=\"#ffd84a\"/>","wallet":"<rect x=\"8\" y=\"14\" width=\"32\" height=\"22\" rx=\"3\"/><path d=\"M29 21h11v8H29a4 4 0 0 1 0-8z\"/><circle cx=\"31\" cy=\"25\" r=\"1.4\" fill=\"#fff\"/><path d=\"M12 14l14-6 4 6\" stroke=\"#ffd84a\"/>","stopwatch":"<circle cx=\"24\" cy=\"27\" r=\"11\"/><path d=\"M21 11h6M24 11v5M33 17l3-3\"/><path d=\"M24 27l5-6\" stroke=\"#ffd84a\"/>","kinglink":"<path d=\"M11 31l2-15 6.5 7L24 13l4.5 10 6.5-7 2 15z\" fill=\"#ffd84a\" stroke=\"#fff\"/><path d=\"M11 36h26\"/><circle cx=\"24\" cy=\"26\" r=\"1.8\" fill=\"#8a1a1a\" stroke=\"none\"/>"};
  const PKIC = (id) => { const h = [...id].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7), hue = h % 360, gl = PKGL[id]; return `<svg viewBox="0 0 48 48" aria-hidden="true"><defs><linearGradient id="pk${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="hsl(${hue},55%,42%)"/><stop offset="1" stop-color="hsl(${hue},60%,14%)"/></linearGradient></defs><rect x="2" y="2" width="44" height="44" rx="10" fill="url(#pk${id})" stroke="#ffd84a" stroke-width="1.5"/>${gl ? `<g fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${gl}</g>` : `<text x="24" y="29" font-size="9" fill="#fff" text-anchor="middle" font-family="monospace" font-weight="bold">${(PKBY[id] ? PKBY[id].n : id).split(' ').map((w) => w[0]).join('').slice(0, 3).toUpperCase()}</text>`}</svg>`; };
  S.xw = {
    base: (id) => (PKBY[id] ? PKBY[id].p : 100),
    info: (id, R) => ({ icon: PKIC(id), n: PKBY[id] ? PKBY[id].n : id, d: PKBY[id] ? PKBY[id].d : '', badge: 'ROCK BOTTOM PERK' }),
    can: (id, R) => ((R.rbp || []).includes(id) ? 'own' : true),
    give: (id, R) => { R.rbp = (R.rbp || []).concat(id); },
  };
  RB.PK = PK;
  const perkPool = (R, n) => U.shuffle(PK.map((p) => p.id).filter((id) => !(R.rbp || []).includes(id))).slice(0, n);
  RB.perkPool = perkPool;

  /* ---------------------------------------------------------------- the doors */
  const DOORS = [
    { n: 'THE RED DOOR', a: '#9a1c1c', b: '#3a0606', t: '#e8c048', g: '#ff6a4a' }, { n: 'THE TEAL DOOR', a: '#1a7a7a', b: '#06302e', t: '#c8f0e8', g: '#6affe0' },
    { n: 'THE MUSTARD DOOR', a: '#c8961a', b: '#4a3406', t: '#2a1a06', g: '#ffe07a' }, { n: 'THE VIOLET DOOR', a: '#5a2a9a', b: '#1a0a36', t: '#e0c8ff', g: '#c08aff' },
    { n: 'THE MOSS DOOR', a: '#4a6a2a', b: '#18240a', t: '#e8e0b0', g: '#b8f07a' }, { n: 'THE ICE DOOR', a: '#9ac8e8', b: '#2a4a6a', t: '#0a1a2a', g: '#e8f8ff' },
    { n: 'THE RUST DOOR', a: '#9a4a1a', b: '#3a1806', t: '#f0d0a0', g: '#ffa04a' }, { n: 'THE PINK DOOR', a: '#d85a9a', b: '#4a0e2e', t: '#fff0f8', g: '#ffaad8' },
    { n: 'THE BLACK DOOR', a: '#1a1a1e', b: '#050506', t: '#c8c8d0', g: '#ffffff' }, { n: 'THE WHITE DOOR', a: '#e8e4da', b: '#8a867a', t: '#2a2a2a', g: '#fffbe8' },
    { n: 'THE GREEN EXIT', a: '#1a8a3a', b: '#06300e', t: '#fff', g: '#5aff7a' }, { n: 'THE BLUE DOOR', a: '#2a4ab8', b: '#0a1440', t: '#e8eeff', g: '#7aa0ff' },
  ];
  // every modifier carries a risk weight (dollars per unit of v): a door pays $100, plus the risk of what's behind it, minus the help
  const GOOD = [
    { k: 'ai', v: -3, t: (v) => v + ' Entity Difficulty' }, { k: 'ai', v: -2, t: (v) => v + ' Entity Difficulty' },
    { k: 'dur', v: -0.25, t: (v) => Math.round(v * 100) + '% Night Duration' }, { k: 'pow', v: 20, t: (v) => '+' + v + '% Starting Power' },
    { k: 'water', v: 2, t: (v) => '+' + v + ' Almond Water' }, { k: 'offer', v: 2, t: (v) => '+' + v + ' Lineup Choices' },
    { k: 'price', v: -0.25, t: (v) => 'Next shop prices ' + Math.round(v * 100) + '%' }, { k: 'perk', v: 1, t: () => 'A Free Perk' },
    { k: 'heat', v: -0.3, t: (v) => 'Office Heats ' + Math.round(-v * 100) + '% Slower' }, { k: 'drain', v: -0.15, t: (v) => 'Power Drains ' + Math.round(-v * 100) + '% Slower' },
    { k: 'vent', v: -0.25, t: (v) => 'Vents Clog ' + Math.round(-v * 100) + '% Slower' },
  ];
  const BAD = [
    { k: 'ai', v: 2, t: (v) => '+' + v + ' Entity Difficulty' }, { k: 'ai', v: 3, t: (v) => '+' + v + ' Entity Difficulty' }, { k: 'dur', v: 0.5, t: (v) => '+' + Math.round(v * 100) + '% Night Duration' },
    { k: 'drain', v: 0.2, t: (v) => 'Power Drains ' + Math.round(v * 100) + '% Faster' },
    { k: 'water', v: -1, t: (v) => v + ' Almond Water' }, { k: 'pick', v: 1, t: (v) => 'Take ' + v + ' Extra Entity' },
    { k: 'price', v: 0.3, t: (v) => 'Next shop prices +' + Math.round(v * 100) + '%' }, { k: 'heat', v: 0.3, t: (v) => 'Office Heats ' + Math.round(v * 100) + '% Faster' },
    { k: 'pow', v: -15, t: (v) => v + '% Starting Power' }, { k: 'vent', v: 0.3, t: (v) => 'Vents Clog ' + Math.round(v * 100) + '% Faster' },
  ];
  const RISK = { ai: 16, dur: 80, pow: -1.6, water: -14, offer: -5, price: 80, perk: -40, heat: 60, drain: 150, pick: 45, vent: 60 };
  const doorBase = (door) => { const ms = (door && door.mods) || []; return Math.round(U.clamp(100 + ms.reduce((a, m) => a + (RISK[m.k] || 0) * m.v, 0), 40, 220) / 5) * 5; };
  const tierOf = (p) => (p < 85 ? { k: 'safe', n: 'SAFE' } : p <= 120 ? { k: 'fair', n: 'FAIR' } : { k: 'risky', n: 'RISKY' });
  // what tonight pays: the door's rate grows with the round, then the difficulty, your researcher and your perks scale it
  const payK = (R) => DIFF[R.diff].pay * (R.char === 'broker' ? 0 : 1) * (R.char === 'director' ? 1.5 : 1) * (R.char === 'megscout' ? 0.85 : 1) * (R.char === 'salesman' ? 0.9 : 1) * ((R.rbp || []).includes('wallet') ? 1.15 : 1) * (1 + 0.25 * (R.lv.hazard || 0));
  const roundK = (r) => Math.min(2.2, 0.9 + 0.1 * r);
  const nightPay = (R, door) => Math.round(((door ? door.pay || doorBase(door) : 100) * roundK(R.round) + (R.up.includes('overtime') ? 40 : 0)) * payK(R) / 5) * 5;
  RB.doorBase = doorBase; RB.nightPay = nightPay; RB.tierOf = tierOf;
  const fmt = (t) => t.replace(/-/g, '−');
  const roll = (R) => {
    const c = R.char, n = c === 'cartographer' ? 4 : 3, out = [], styles = U.shuffle(DOORS.slice());
    const gk = c === 'gambler' ? 1.5 : 1, gg = (c === 'cartographer' ? 1.25 : 1) * gk;
    // one safe door (more help than harm, pays less), one fair one, one risky one (pays more); the Cartographer finds a fourth
    const SAFE = [[1, 0], [2, 1], [2, 0]], FAIR = [[1, 1], [2, 2], [0, 0]], RISKY = [[0, 1], [1, 2], [0, 2]];
    const tiers = [U.pick(SAFE), U.pick(FAIR), U.pick(RISKY)]; if (n === 4) tiers.push(U.pick(U.pick([SAFE, FAIR, RISKY])));
    const shapes = U.shuffle(tiers);
    shapes.forEach(([ng, nb], i) => {
      const used = new Set(), mods = [];
      const take = (pool, k) => { const opts = U.shuffle(pool.filter((m) => !used.has(m.k) && !(m.k === 'pick' && R.round === 1))); const m = opts[0]; if (!m) return; used.add(m.k); let v = m.v; if (!['perk', 'water', 'pick'].includes(m.k)) v = m.k === 'ai' ? Math.round(v * k) : m.k === 'pow' ? Math.round((v * k) / 5) * 5 : Math.round(v * k * 100) / 100; mods.push({ k: m.k, v, good: pool === GOOD }); };
      for (let j = 0; j < ng; j++) take(GOOD, gg); for (let j = 0; j < nb; j++) take(BAD, gk);
      const st = styles[i], plain = !mods.length, d = { style: DOORS.indexOf(st), n: plain ? 'THE PLAIN DOOR' : st.n, mods, plain };
      d.pay = doorBase(d); out.push(d);
    });
    return out;
  };
  const modTxt = (m) => { const d = (m.good ? GOOD : BAD).find((x) => x.k === m.k); return d ? fmt(d.t(m.v)) : m.k.toUpperCase(); }; // (older saves may hold a retired modifier)
  const sumMods = (door) => { const o = {}; ((door && door.mods) || []).forEach((m) => (o[m.k] = (o[m.k] || 0) + m.v)); return o; };
  RB.sumMods = sumMods;

  /* ---------------------------------------------------------------- run state */
  // Lives: 3 a run (Still Life 5). R.tok.life holds the retries left, so lives = R.tok.life + 1.
  const maxLives = (R) => (R.char === 'stilllife' ? 5 : 3);
  const livesOf = (R) => (R.tok && R.tok.life || 0) + 1;
  RB.maxLives = maxLives; RB.livesOf = livesOf;
  function freshRun(char, diff) {
    const R = { v: 1, rb: true, char, diff, round: 1, roster: [], money: char === 'nurse' ? 0 : char === 'broker' ? 450 : 100, inv: [], up: [], lv: {}, tok: {}, acc: 0, deals: null, at: 'shops', rbp: [], door: null, doorDone: false, endless: false, earned: 0, priceK: 1 };
    R.tok.life = maxLives(R) - 1; R.lives3 = 1; // 3 lives: each death retries the night until the last one
    if (char === 'intern') R.rbp = perkPool(R, 2);
    if (char === 'megscout') R.lv.scout = 1;
    if (char === 'funsurvivor') R.roster = ['sunky'];
    return R;
  }
  const saved = () => { const r = U.store.get('rbRun', null); if (!(r && r.v === 1 && r.rb && DIFF[r.diff] && CHBY[r.char] && Array.isArray(r.roster))) return null; r.tok = r.tok || {}; if (!r.lives3) { r.tok.life = Math.min(maxLives(r) - 1, (r.tok.life || 0) + 2); r.lives3 = 1; } return r; }; // runs from before lives get the two new ones
  RB.saved = saved;

  RB.start = async (char, diff, resume) => {
    splice(true); RBE.reset(); fresh.length = 0;
    if (U.store.get('rbPortV') !== PV) { IDS.forEach((id) => delete portraits[id]); U.store.set('rbPortV', PV); }
    const R = resume || freshRun(char, diff);
    U.store.set('rbLast', { char: R.char, diff: R.diff });
    hideMenu(); await E.start(R.diff, R);
  };
  RB.leave = () => { splice(false); RBE.reset(); RBE.perks = []; };

  /* ---------------------------------------------------------------- hooks into the Endless machinery */
  const rbRun = () => E.on && E.run && E.run.rb;
  const rbLive = () => rbRun() || (RB.cnOn && !E.on);
  const st0 = E.start; E.start = function (diff, resume) { if (!(resume && resume.rb)) splice(false); return st0.apply(this, arguments); };
  const q0 = E.quit; E.quit = function () { const was = rbRun(); const r = q0.apply(this, arguments); if (was) { RB.leave(); TITLE.backTo = null; RB.open(true); } return r; };

  // the lineup: the door comes first, then RB's own pick screen
  const pick0 = E.pick; E.pick = async function () {
    const R = E.run; if (!R || !R.rb) return pick0.apply(this, arguments);
    if (!R.doorDone) { RB.doors(); return; }
    E.phase = 'pick'; G.state = 'endless'; X.hideAll(); hideRB(); q$('#hud').hidden = true; q$('#win').hidden = true;
    const dm = sumMods(R.door), dd = DIFF[R.diff];
    if (R.need == null) {
      if (R.round === 1 && !R.picked1) R.need = 4;
      else { R.acc = (R.acc || 0) + dd.rate; R.need = Math.floor(R.acc + 1e-6); R.acc -= R.need; R.need = Math.max(1, R.need); }
      R.need += (dm.pick || 0) + (R.char === 'noclipper' ? 1 : 0);
      if (R.char === 'director') R.need = Math.max(1, R.need - 1);
    }
    const pool = ENT.map((d) => d.id).filter((id) => !R.roster.includes(id)); /* the 43 Rock Bottom entities and the original roster */
    if (!R.offer || !R.offer.length) {
      const size = R.round === 1 && !R.picked1 ? 12 : 4 + (R.char === 'megscout' ? 1 : 0) - (R.char === 'cartographer' ? 1 : 0) + (R.lv.wide || 0) + (dm.offer || 0);
      let n = Math.min(pool.length, Math.max(size, R.need + 2));
      if (R.char === 'megscout') { const w = pool.map((id) => ({ id, w: Math.pow(100 / (PAY[id] || 100), 3) * Math.random() })); w.sort((a, b) => b.w - a.w); R.offer = w.slice(0, n).map((x) => x.id); }
      else R.offer = U.shuffle(pool.slice()).slice(0, n);
    }
    R.need = Math.min(R.need, R.offer.length); X.save();
    await ensureModels(R.offer.concat(R.roster), 'SCOUTING THE LINEUP'); if (!E.on || E.phase !== 'pick') return;
    FADE.to(0, 0.5); E.renderPick([]);
  };
  const rp0 = E.renderPick; E.renderPick = function (sel) { const R = E.run; if (!R || !R.rb) return rp0.apply(this, arguments); return RB.renderPick(sel); };
  RB.aiNow = (R) => U.clamp(X.ai(R.round) + (ESHOP.aiMod ? ESHOP.aiMod(R) : 0), 1, 20);

  // AI, prices, the night and what it pays
  const am0 = S.aiMod; S.aiMod = (R) => { let m = am0(R); if (R && R.rb) { const dm = sumMods(R.door); m += dm.ai || 0; if (R.char === 'funsurvivor') m -= 1; if (R.char === 'stilllife') m += Math.max(0, 4 - (R.tok.life || 0)); if (R.char === 'director') m += 3; } return m; };
  // Fixed keepers. Legacy IDs identify the right shop in pre-update saves.
  const counters = {
    cereal: ['sunky'], earplugs: ['memorywyrm'], antivirus: ['ballexe', 'tgochi'],
    tipjar: ['bellhopper'], heater: ['chupavidas'], shears: ['snatcher', 'livingsheds'],
    cheat: ['puzzlemaker'], rewinder: ['cameraman'], torch: ['growth'],
    shades: ['hazmatheadless', 'mother'], horn: ['junkhunk', 'dentists'],
    frames: ['frostboars', 'pirateclark'], salt: ['snail'], bugspray: ['realitybugs'],
    musicbox: ['cuddlemare'], hourglass: ['chronowisp'], whistle: ['ducks'],
    stopwatch: ['dentists', 'junkhunk', 'cuddlemare', 'frostboars'], kinglink: ['king']
  };
  const stalls = [
    {
      name: 'Power Workshop', keeper: 'steel', legacy: ['robo', 'knight', 'squires', 'husks', 'clark', 'async'],
      lore: 'Cut power drain, reinforce doors or install a bigger battery.',
      tags: ['POWER', 'DOORS'], hello: 'A full battery helps. Efficient doors make it last.',
      stock: { 'b:earl': 25, 'b:charge': 40, 'u:led': 45, 'u:lowmon': 65, 'u:reserve': 70,
        'u:hydro': 85, 'u:doors': 95, 'u:second': 115, 'u:saver': 135, 'u:battery': 170 },
      perks: { frames: 65, torch: 35, rewinder: 50, shears: 45 }
    },
    {
      name: 'Field Clinic', keeper: 'wheelfolk', legacy: ['blanche', 'moley', 'wayne', 'scits', 'blubcats', 'hearse', 'jazz'],
      lore: 'Keep the vents clear, control heat and restock almond water.',
      tags: ['WATER', 'RECOVERY'], hello: 'Drinks last one night. Equipment stays for the whole run.',
      stock: { 'b:vent': 20, 'b:water': 25, 'b:chill': 25, 'u:purifier': 50, 'u:qmask': 60,
        'u:lamp': 75, 'u:water': 90, 'c:resin': 45, 'c:doc': 65 },
      perks: { heater: 45, shades: 65, earplugs: 45, cereal: 40, bugspray: 45 }
    },
    {
      name: 'Control Room', keeper: 'meg', legacy: ['guides', 'messengers', 'memory', 'wanderer', 'catmaster', 'cranes'],
      lore: 'Improve cameras, widen the lineup or shorten every shift.',
      tags: ['CAMERAS', 'LINEUP'], hello: 'Scout before you pick. Banishment papers remove an existing threat.',
      stock: { 'e:reroll': 25, 'b:calm': 45, 'e:scout': 45, 'u:qmon': 55, 'u:nightcam': 65,
        'u:motion': 90, 'e:wide': [80, 115, 155], 'u:lurepro': 50, 'e:late': [180, 260], 'e:banish': 240 },
      perks: { cheat: 45, antivirus: 50, hourglass: 55, horn: 60, stopwatch: 85 }
    },
    {
      name: 'Supply Depot', keeper: 'partypooper', legacy: ['bntg', 'mail', 'facelings', 'malt', 'smiler', 'swindle', 'comedian'],
      lore: 'Stock up on emergency gear, invest in higher pay or buy back your lost lives.',
      tags: ['SUPPLIES', 'INCOME'], hello: 'The Guard Gas Mask breaks mid-scare. Keep it in your pocket.',
      stock: { 'b:slow': 35, 'u:wide': 55, 'c:laser': 65, 'c:bank': 85, 'u:discount': 100,
        'c:repel': 125, 'u:care': 135, 'u:overtime': 150, 'c:guardgas': 280, 'c:clock': 300, 'x:lives': 400 },
      perks: { tipjar: 30, kinglink: 50, musicbox: 50, salt: 35, whistle: 40 }
    }
  ];
  // Life Restore: refills every lost life. Only on the shelf once you have lost one.
  const LIFE = 'x:lives';
  { const info1 = S.info, can1 = S.can, give1 = S.give;
    S.info = (key, R) => { if (key !== LIFE || !R?.rb) return info1(key, R); const m = maxLives(R), l = livesOf(R); return { icon: info1('e:life', R).icon, n: 'Life Restore', d: 'Buy back every life you have lost: back to ' + m + ' of ' + m + '. Each death costs a life and replays the night; lose the last one and the run is over.', badge: l + ' / ' + m + ' LIVES' }; };
    S.can = (key, R) => (key === LIFE && R?.rb ? (livesOf(R) < maxLives(R) ? true : 'max') : can1(key, R));
    S.give = (key, R) => { if (key !== LIFE || !R?.rb) return give1(key, R); R.tok.life = maxLives(R) - 1; return 'Back to ' + maxLives(R) + ' lives. Try not to need them.'; };
  }
  const byKeeper = new Map(), rates = {};
  for (const stall of stalls) {
    for (const id of [stall.keeper, ...stall.legacy]) byKeeper.set(id, stall);
    Object.assign(rates, stall.stock);
    for (const [id, cost] of Object.entries(stall.perks)) rates['r:' + id] = cost;
  }
  const price0 = S.price;
  S.price = (key, R) => {
    if (!R?.rb || !Object.hasOwn(rates, key)) return price0(key, R);
    const rate = rates[key];
    const p = Array.isArray(rate) ? rate[Math.min(rate.length - 1, R.lv[key.slice(2)] || 0)] : rate;
    // $100 opening budget and $100 first plain door. Fixed prices let the
    // round multiplier on payouts buy stronger equipment later in the run.
    let k = DIFF[R.diff].price * (R.priceK || 1);
    if (R.up.includes('discount')) k *= 0.85;
    if (R.char === 'broker') k *= 0.75;
    if (R.char === 'salesman') k *= 0.8;
    if (R.char === 'gambler') {
      const h = [...(key + '|' + (R.shopAt || '') + '|' + R.round)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 17) % 3;
      k *= [0.5, 1.5, 1][h];
    }
    return Math.max(5, Math.round(p * k / 5) * 5);
  };
  const info0 = S.info;
  S.info = (key, R) => {
    const info = info0(key, R);
    if (!R?.rb) return info;
    if (key === 'u:discount') info.d = 'Save 15% on every purchase in all four shops for the rest of this run.';
    if (key.startsWith('u:')) info.badge = 'REST OF RUN';
    if (key.startsWith('r:')) info.badge = 'ON YOUR ROSTER';
    if (key === 'c:guardgas') info.badge = 'AUTO';
    return info;
  };
  const redundant = {
    diver: ['u:lamp', 'b:chill', 'c:resin'], hazmat: ['u:qmask'], radio: ['u:lurepro'],
    intern: ['u:water', 'b:water'], broker: ['u:overtime'], megscout: ['e:scout']
  };
  function inventory(stall, R) {
    const skip = redundant[R.char] || [];
    const keys = Object.keys(stall.stock).filter(key => {
      if (skip.includes(key)) return false;
      if (key === 'e:banish' && !R.roster.length) return false;
      if (key === 'u:overtime' && !R.endless && R.round >= 7) return false;
      if (key === 'u:discount' && !R.endless && R.round >= 6) return false;
      if (key === 'u:care' && !R.endless && R.round >= 7) return false;
      return !['own', 'max', 'have'].includes(S.can(key, R));
    });
    const matched = Object.keys(stall.perks).filter(id =>
      counters[id].some(enemy => R.roster.includes(enemy)) && !(R.rbp || []).includes(id));
    return matched.map(id => 'r:' + id).concat(keys.sort((a, b) => S.price(a, R) - S.price(b, R)));
  }
  function stock(D, R) {
    Object.assign(D, { market: 1, list: inventory(byKeeper.get(D.id), R), pm: {}, off: [] });
  }
  // Construct the visit before opening the shared renderer. It will reuse
  // R.deals instead of rolling legacy stock, trades and challenge payouts.
  const enter0 = S.enter;
  S.enter = function (id) {
    const R = E.run;
    if (!R?.rb) return enter0.apply(this, arguments);
    if (E.phase !== 'shops' || !R.shops.includes(id) || R.shopAt) return;
    AU.init();
    R.shopAt = R.last = id;
    R.at = 'shop';
    R.deals = { id, spent: 0 };
    stock(R.deals, R);
    X.save();
    const seen = U.store.get('endShopsSeen', []) || [];
    if (!seen.includes(id)) {
      U.store.set('endShopsSeen', seen.concat(id));
      if (typeof ACH !== 'undefined' && S.SHOPS.every(s => s.rb || s.id === id || seen.includes(s.id))) ACH.give('shops15');
    }
    AU.tone({ freq: 220, slide: 330, dur: 0.3, gain: 0.05, type: 'triangle' });
    FADE.to(1, 0.3).then(() => { if (E.on && E.run === R && R.shopAt === id) E.shop(); });
  };
  function assignKeepers(R) {
    R.shops = stalls.map(s => s.keeper);
    delete R.staffOrder;
  }
  const shops0 = E.shops, shop0 = E.shop;
  E.shops = function () {
    if (E.run?.rb) assignKeepers(E.run);
    return shops0.apply(this, arguments);
  };
  E.shop = function (say) {
    const R = E.run;
    if (!R?.rb || !R.shopAt) return shop0.apply(this, arguments);
    const stall = byKeeper.get(R.shopAt);
    if (!stall) return E.shops();
    assignKeepers(R);
    if (R.shopAt !== stall.keeper) {
      const old = R.shopAt;
      if (R.deals?.id === old) R.deals.id = stall.keeper;
      if (R.last === old) R.last = stall.keeper;
      if (R.chal?.from === old) R.chal.from = stall.keeper;
      R.shopAt = stall.keeper;
    }
    // Preserve spending, purchases and already accepted jobs on older saves.
    if (!R.deals || R.deals.id !== R.shopAt) R.deals = { id: R.shopAt, spent: 0 };
    if (!R.deals.market) stock(R.deals, R);
    return shop0.call(this, say || stall.hello);
  };
  // The shared renderer reads metadata synchronously. Supply Rock Bottom
  // copy for this render only, leaving Endless and the original art intact.
  function marketView(render) {
    return function () {
      const R = E.run;
      if (!R?.rb) return render.apply(this, arguments);
      const ids = R.shopAt ? [R.shopAt] : R.shops;
      const originals = new Map();
      try {
        for (const id of ids) {
          const s = S.BY[id], stall = byKeeper.get(id);
          if (!s || !stall) continue;
          originals.set(id, s);
          if (R.shopAt) {
            S.BY[id] = { ...s, n: stall.name, ctr: [s.who], src: stall.lore };
            continue;
          }
          const visit = { ...R, shopAt: id, deals: null };
          const available = inventory(stall, visit).filter(key => S.can(key, visit) === true);
          const lowest = Math.min(...available.map(key => S.price(key, visit)));
          S.BY[id] = { ...s, n: stall.name, where: s.who, lore: stall.lore,
            tags: stall.tags, src: Number.isFinite(lowest) ? 'FROM $' + lowest : 'SOLD OUT' };
        }
        return render.apply(this, arguments);
      } finally {
        for (const [id, s] of originals) S.BY[id] = s;
      }
    };
  }
  S.renderDoors = marketView(S.renderDoors);
  E.renderShop = marketView(E.renderShop);
  const ns0 = S.nightSetup; S.nightSetup = (R) => { const r = ns0(R); if (R && R.rb) rbSetup(R); return r; };
  function rbSetup(R) {
    const dm = sumMods(R.door), c = R.char;
    RBE.perks = (R.rbp || []).slice(); RBE.char = c; RBE.t0 = G.t; RBE.clock = 0; RBE.tq = []; RBE.ab = { f: 0, b: 0, q: 0 }; RBE.barr = null;
    RBE.durK = 1 + (dm.dur || 0); RBE.gen = 0;
    RBE.doorK = DIFF[R.diff].door;
    if (dm.drain) G.modPow *= 1 + dm.drain;
    if (dm.heat) G.modHeat *= 1 + dm.heat;
    if (c === 'diver') G.heatBase0 = true;
    if (c === 'electrician') { G.power = Math.round(G.power * 0.85); G.up.add('gloves'); }
    if (c === 'hazmat') G.modPow *= 1.2;
    if (dm.pow) { if (dm.pow > 0) G.powerMax += dm.pow; G.power = U.clamp(G.power + dm.pow, 10, G.powerMax); }
    if (c === 'hazmat') G.up.add('qmask');
    if (c === 'nurse') { G.water += 2; G.up.add('salts'); }
    if (c === 'radio') G.up.add('lurepro');
    if (c === 'intern') G.water = Math.min(G.water, 2);
    if (dm.water) G.water = Math.max(0, G.water + dm.water);
    if (dm.vent && G.vent) { G.vent.max = Math.max(18, Math.round(G.vent.max / (1 + dm.vent))); G.vent.t = Math.min(G.vent.t, G.vent.max); }
    if (c === 'funsurvivor') G.ents.forEach((e) => { if (e.id === 'sunky') e.ai = U.clamp(e.ai + 3, 1, 20); });
    RB.hud(true); renderInv && renderInv();
  }
  RB.rbSetup = rbSetup;
  // the clock, door power, vents and the character abilities, every frame
  const step0 = step; step = function (dt, t) { // eslint-disable-line no-global-assign
    const live = RB.on && rbLive() && G.state === 'playing' && !G.freeze, t0 = G.t, v0 = G.vent ? G.vent.t : 0;
    if (live && RBE.char === 'electrician' && !RBE.gen && !G.powerOut && G.power < 1.2) { RBE.gen = 1; G.power += 20; G.flickerPulse(1); AU.play('rb_machine', { gain: 0.8 }); G.toast('BACKUP GENERATOR · +20% POWER', 2.2); }
    const p0 = G.power;
    const r = step0.apply(this, arguments);
    if (live && G.state === 'playing') {
      const k = (RBE.durK || 1) * (RBE.char === 'radio' ? (G.mon.up ? 1 / 1.4 : 1.25) : 1); if (k !== 1 && G.t > t0) G.t = t0 + (G.t - t0) / k;
      if (RBE.char === 'guard' && !G.powerOut && G.power < p0) { const own = Math.max(0, (G.drain || 0) * dt * 1.3 * (G.modPow || 1)), used = Math.max(0, p0 - G.power - own); G.power = G.usage <= 1 ? Math.min(p0, G.power + used) : Math.max(0, G.power - used * 0.6); }
      if (RBE.char === 'hazmat' && G.mask.on && !G.powerOut) G.power = Math.min(G.powerMax || 100, G.power + 1.5 * dt);
      const mult = (1.3) * (G.modPow || 1), dk = (RBE.doorK || 1) - 1, shut = ['L', 'R'].filter((s) => G.door[s].closed && !G.laser).length;
      let extra = shut * 0.13 * dk; if (RBE.barr && G.door[RBE.barr.s].closed) extra -= 0.13 * (RBE.doorK || 1);
      if (extra && !G.powerOut) G.power = Math.max(0, G.power - extra * dt * mult);
      if (G.vent && !G.powerOut && G.vent.t < v0 && (RBE.monBlocked() || G.ents.some((x) => !x.sleep && ((x.id === 'hazmat' && x.st.gas >= 0) || (x.id === 'elevator' && x.st.on && (x.st.open >= 0 || x.st.f < 3)))))) G.vent.t = v0; // no air clock while you can't reach the monitor for a threat
      if (G.vent && RBE.char === 'diver' && G.vent.t < v0) G.vent.t -= (v0 - G.vent.t) * 0.4;
      if (RBE.char === 'camcorder' && G.mon.up) G.mon.stat = Math.max(G.mon.stat, 0.22);
      if (RBE.barr) { RBE.barr.t -= dt; G.door[RBE.barr.s].closed = true; if (RBE.barr.t <= 0) { RBE.barr = null; G.toast('THE BARRICADE GIVES', 1.4); AU.play('rb_wood', { gain: 0.6 }); } }
      ['f', 'b'].forEach((a) => (RBE.ab[a] = Math.max(0, (RBE.ab[a] || 0) - dt)));
      RB.hud();
    }
    return r;
  };
  // abilities: F (camera flash), B (barricade), Q (noclip)
  const act0 = act; act = function (k) { // eslint-disable-line no-global-assign
    if (RB.on && rbLive() && G.state === 'playing' && G.paralyze <= 0) {
      const c = RBE.char;
      if (k === 'f' && c === 'camcorder') { RB.flash(); return; }
      if (k === 'b' && c === 'salesman') { RB.barricade(); return; }
      if (k === 'q' && c === 'noclipper') { RB.noclip(); return; }
    }
    return act0.apply(this, arguments);
  };
  RB.flash = () => {
    if (RBE.ab.f > 0) { G.toast('FLASH RECHARGING · ' + Math.ceil(RBE.ab.f) + 's', 1); return; } if (G.powerOut) return;
    RBE.ab.f = 30; G.power = Math.max(0.5, G.power - 4); G.flickerPulse(1); G.blind = Math.max(G.blind, 0.4);
    const fl = document.createElement('div'); fl.className = 'rbFlashFx'; document.body.appendChild(fl); setTimeout(() => fl.remove(), 700);
    AU.tone({ freq: 3200, slide: 600, dur: 0.25, gain: 0.08, type: 'sine' }); AU.noise({ dur: 0.2, gain: 0.12, filter: { type: 'highpass', freq: 3000 } });
    let n = 0;
    G.ents.forEach((e) => {
      if (e.sleep || e.st.inside != null) return;
      if (e.node === 'ldoor' || e.node === 'rdoor') { H.walkBack(e); n++; }
      if (e.id === 'redhead' && e.st.on) { e.st.fr = 4; n++; }
      if (e.id === 'cameraman') { e.st.p = Math.max(0, e.st.p - 25); n++; }
      if ((e.id === 'bonethief' || e.id === 'mother') && e.st.on) { e.st.on = 0; if (G.busy.window === e) G.busy.window = null; G.pull = 0; e.model.visible = false; UI_rm('low'); e.st.cd = H.lv(e, 40, 18); n++; }
      if (['dentists', 'mib', 'bellhopper'].includes(e.id) && e.st.on) { e.st.t = Math.max(e.st.t || 0, 2); }
    });
    const R = E.on && E.run; if (n && R) { R.money += 8 * n; R.earned = (R.earned || 0) + 8 * n; }
    G.toast(n ? 'FLASH! IT BACKED OFF' + (R ? ' · +$' + 8 * n : '') : 'FLASH!', 1.2);
  };
  const UI_rm = (k) => RBE.UI.rm(k);
  RB.barricade = () => {
    if (RBE.ab.b > 0) { G.toast('BARRICADE READY IN ' + Math.ceil(RBE.ab.b) + 's', 1); return; } if (G.powerOut) return;
    const s = G.view.yaw > 0.12 ? 'L' : G.view.yaw < -0.12 ? 'R' : (G.mouse.x < 0 ? 'L' : 'R');
    if (G.door[s].jam > 0) { G.toast('THAT DOOR IS SHORTED', 1); return; }
    RBE.ab.b = 60; RBE.barr = { s, t: 12 }; if (!G.door[s].closed) { G.door[s].closed = true; AU.shutterDown(s === 'L' ? -0.85 : 0.85); G.emit('door', { side: s, closed: true }); }
    AU.play('rb_wood', { gain: 0.9 }) || AU.bang(s === 'L' ? -0.8 : 0.8, 0.4); G.toast((s === 'L' ? 'LEFT' : 'RIGHT') + ' DOOR BARRICADED · 12s', 1.6);
  };
  RB.noclip = () => {
    if (RBE.ab.q) { G.toast('YOU ALREADY NOCLIPPED TONIGHT', 1.2); return; }
    RBE.ab.q = 1; G.t = Math.min(6 * HOUR - 1, G.t + HOUR / 6); G.glitch = 1.2; G.flickerPulse(1); AU.play('rb_tele', { gain: 0.8 }); G.toast('NOCLIP · +10 MINUTES', 1.6);
  };
  const td0 = toggleDoor; toggleDoor = function (s) { // eslint-disable-line no-global-assign
    if (RB.on && RBE.barr && RBE.barr.s === s && G.state === 'playing') { G.toast('BARRICADED · ' + Math.ceil(RBE.barr.t) + 's', 1); return; }
    return td0.apply(this, arguments);
  };
  // stats from play
  const uw0 = useWater; useWater = function () { const w = G.water; const r = uw0.apply(this, arguments); if (RB.on && G.water < w && RBE.char === 'nurse' && G.state === 'playing') { G.temp = Math.max(0, G.temp - 15); G.power = Math.min(G.powerMax || 100, G.power + 3); } if (RB.on && G.water < w) { bump('waters'); checkUnlocks(); } return r; }; // eslint-disable-line no-global-assign
  const em0 = G.emit; G.emit = (type, data) => { if (RB.on && type === 'phone' && G.ents.some((x) => x.id === 'spokeslady' && x.st.ring)) { bump('hang'); checkUnlocks(); } return em0(type, data); };
  const buy0 = E.buy; E.buy = function () { const R = E.run, m = R && R.money; const r = buy0.apply(this, arguments); if (R && R.rb && R.money < m) { bump('buys'); setMax('maxCash', R.money); checkUnlocks(); } return r; };
  // phone threats: the Radio Operator gets 50% more time
  RBE.phoneK = () => (RBE.char === 'radio' ? 1.5 : 1);

  // the start-of-night text
  const sn0 = startNight; startNight = function (cfg, chal, opts) { // eslint-disable-line no-global-assign
    if (RB.on && rbRun() && opts) {
      const R = E.run, sw = (s) => (s || '').replace('ENDLESS', 'ROCK BOTTOM');
      opts.sub = sw(opts.sub) + ' · ' + CHBY[R.char].n.toUpperCase();
      if (opts.card) { opts.card.sub = sw(opts.card.sub); const dm = (R.door && R.door.mods) || []; if (dm.length) opts.card.small += ' · ' + R.door.n; }
    }
    return sn0.apply(this, arguments);
  };

  const won0 = E.won; E.won = function () {
    const R = E.run; if (!R || !R.rb) return won0.apply(this, arguments);
    const pw = Math.round(Math.max(0, G.power) / 2), base0 = 70 + 15 * R.round + (R.up.includes('overtime') ? 40 : 0), pay = Math.round((base0 + pw) * (1 + 0.25 * (R.lv.hazard || 0))); // what Endless is about to pay
    const powLeft = G.power, survived = R.round, door = R.door;
    let want = nightPay(R, door), coin = ''; // computed before won0 moves the round on
    if (R.char === 'gambler') { const win = Math.random() < 0.5; want = Math.round(want * (win ? 2 : 0.5) / 5) * 5; coin = win ? ' · COIN: DOUBLE!' : ' · COIN: HALF'; }
    if (R.char !== 'salesman' && R.char !== 'broker') want += Math.round(Math.max(0, powLeft) / 4); // a little for the power you saved
    const r = won0.apply(this, arguments);
    const dm = sumMods(door);
    const extra = want - pay; R.money = Math.max(0, R.money + extra); R.earned = (R.earned || 0) + extra;
    if (survived % 3 === 0 && R.char === 'intern') { const p = perkPool(R, 1)[0]; if (p) { R.rbp = (R.rbp || []).concat(p); coin += ' · FREE PERK: ' + PKBY[p].n.toUpperCase(); } }
    if (survived % 3 === 0 && R.char === 'noclipper') { R.tok.banish = (R.tok.banish || 0) + 1; coin += ' · +1 BANISH'; }
    R.priceK = 1 + (dm.price || 0); R.door = null; R.doorDone = false; R.picked1 = true; X.save();
    const s = bump('nights'); setMax('best', survived); bump('earned', Math.max(0, pay + extra)); setMax('maxCash', R.money);
    if (powLeft >= 50) setMax('power50', 1); if (survived >= 5 && ['hard', 'vhard', 'extreme'].includes(R.diff)) setMax('hardR5', 1);
    checkUnlocks();
    const sub = q$('#wSub'); if (sub) sub.textContent = sub.textContent.replace('+$' + pay, '+$' + (pay + extra)) + coin;
    const bestNow = stats().best;
    q$('#wNext').textContent = 'ROCK BOTTOM BEST: ' + bestNow + (bestNow === 1 ? ' ROUND' : ' ROUNDS') + ' · ROSTER ' + R.roster.length + ' · NEXT ROUND AI ' + X.ai(R.round) + (fresh.length ? (fresh.length > 1 ? ' · NEW RESEARCHERS: ' : ' · NEW RESEARCHER: ') + fresh.map((id) => CHBY[id].n.toUpperCase()).join(', ') : '');
    fresh.length = 0;
    if (R.round === 10 && !R.endless) { q$('#wMenu').textContent = 'GO DEEPER'; q$('#wNext').textContent = 'NINE NIGHTS DOWN. THERE ARE NO SHOPS AT ROUND 10. SOMETHING ELSE IS WAITING.'; }
    else q$('#wMenu').textContent = 'CHOOSE A SHOP';
    return r;
  };
  const dead0 = E.dead; E.dead = function () {
    const R = E.run; const r = dead0.apply(this, arguments); if (!R || !R.rb) return r;
    const dn = DIFF[R.diff].n, who = CHBY[R.char].n.toUpperCase();
    if (E.phase === 'dead2') { const left = R.tok.life || 0; q$('#dNight').textContent = 'ROCK BOTTOM · ' + dn + ' · ROUND ' + R.round + ' · ' + hourStr() + ' · ' + left + (left === 1 ? ' LIFE' : ' LIVES') + ' LEFT'; q$('#dTitle').textContent = R.char === 'stilllife' ? 'ANOTHER COPY WAKES UP' : left === 1 ? 'LAST LIFE' : 'YOU LOST A LIFE'; q$('#dRetry').textContent = (R.char === 'stilllife' ? 'TAKE OVER' : 'REPLAY THE NIGHT') + ' (' + '♥'.repeat(left) + ')'; return r; }
    bump('deaths'); checkUnlocks();
    const reached = R.round - 1; setMax('best', reached);
    q$('#dNight').textContent = 'ROCK BOTTOM · ' + dn + ' · ' + who + ' · SURVIVED ' + reached + (reached === 1 ? ' ROUND' : ' ROUNDS') + ' · BEST ' + stats().best;
    q$('#dMenu').textContent = 'ROCK BOTTOM';
    // keep the killer's survival tip above the run summary, like the main game's death screen
    const kd = G.killer && G.killer.def; if (kd && kd.how) q$('#dTip').insertAdjacentHTML('afterbegin', `<b>HOW TO SURVIVE ${esc(kd.name.toUpperCase())}</b>${esc(kd.how)}<br><br>`);
    return r;
  };
  // win / death / pause buttons during a Rock Bottom run (window capture runs before Endless's document capture)
  window.addEventListener('click', (ev) => {
    if (!rbRun()) return; const b = ev.target.closest && ev.target.closest('button'); if (!b) return; const id = b.id, R = E.run;
    const stop = () => { ev.stopImmediatePropagation(); ev.stopPropagation(); ev.preventDefault(); AU.init(); };
    if (id === 'wMenu' && E.phase === 'won' && R.round === 10 && !R.endless) { stop(); FADE.to(1, 0.6).then(() => rbRun() && RB.doorcase()); }
    else if (id === 'dRetry' && E.phase === 'dead') { stop(); q$('#death').hidden = true; E.quit(); (RB.newRun || RB.chars)(); } // a new run starts at the researcher screen, so fresh unlocks can be picked
  }, true);
  const tp0 = togglePause; togglePause = function () { // eslint-disable-line no-global-assign
    const r = tp0.apply(this, arguments);
    if (G.state === 'paused' && rbRun()) { const R = E.run; q$('#pSub').textContent = 'ROCK BOTTOM · ROUND ' + R.round + ' · ' + DIFF[R.diff].n + ' · ' + CHBY[R.char].n.toUpperCase() + ' · ♥ ' + livesOf(R) + '/' + maxLives(R) + (R.chal ? ' · ' + R.chal.n : ''); }
    return r;
  };

  /* ---------------------------------------------------------------- the HUD chip for abilities and perks */
  RB.hud = (force) => {
    const c = RBE.char, el = RBE.UI.el('abil', 'rbAbil', '');
    const parts = [];
    if (c === 'camcorder') parts.push(`<span class="${RBE.ab.f > 0 ? 'cd' : ''}"><kbd>F</kbd> FLASH${RBE.ab.f > 0 ? ' ' + Math.ceil(RBE.ab.f) : ''}</span>`);
    if (c === 'salesman') parts.push(`<span class="${RBE.ab.b > 0 ? 'cd' : ''}"><kbd>B</kbd> BARRICADE${RBE.ab.b > 0 ? ' ' + Math.ceil(RBE.ab.b) : ''}</span>`);
    if (c === 'noclipper') parts.push(`<span class="${RBE.ab.q ? 'cd' : ''}"><kbd>Q</kbd> NOCLIP${RBE.ab.q ? ' USED' : ''}</span>`);
    parts.push(`<span><kbd>C</kbd> CLIMB${RBE.climbOn ? ' · UP' : ''}</span>`);
    // tonight's door modifiers and tonight-only drinks stay on screen all night, not just in the opening toast
    const R = E.on && E.run, dm = (R && R.door && R.door.mods) || [], bf = (R && R.buff) || [], SB = typeof ESHOP !== 'undefined' && ESHOP.BUFF;
    if (dm.length || bf.length) parts.push(`<em class="tn"><b>TONIGHT</b>${dm.map((m) => `<i class="${m.good ? 'gd' : 'bd'}">${m.good ? '▲' : '▼'} ${esc(modTxt(m))}</i>`).join('')}${bf.map((b) => `<i class="gd">☕ ${esc(SB && SB[b] ? SB[b].n : b)}</i>`).join('')}</em>`);
    const html = parts.join('');
    if (force || el._h !== html) { el._h = html; el.innerHTML = html; }
    RBE.UI.vis(el, !G.mon.up);
  };

  RB.CH = CH; RB.DIFF = DIFF; RB.DOORS = DOORS; RB.roll = roll; RB.modTxt = modTxt; RB.stats = stats; RB.unlocked = unlocked; RB.CHBY = CHBY; RB.splice = splice; RB.IDS = IDS; RB.DEF = DEF; RB.DK = DK; RB.bump = bump; RB.checkUnlocks = checkUnlocks; RB.fresh = fresh;
  const hideMenu = () => { const m = q$('#rbScr'); if (m) m.hidden = true; const w = q$('#rbWarn'); if (w) w.remove(); };
  const hideRB = () => ['#rbDoors', '#rbCase', '#rbWake'].forEach((s) => { const e = q$(s); if (e) e.hidden = true; });
  RB.hideMenu = hideMenu; RB.hideRB = hideRB;
  if (typeof ACH !== 'undefined') ACH.LIST.push(
    { id: 'rbbottom', n: 'Rock Bottom', d: 'Step through the doorcase at the end of Rock Bottom.' },
    { id: 'rbhard', n: 'Deeper Than Deep', d: 'Finish Rock Bottom on Very Hard or Extreme.' },
    { id: 'rbcast', n: 'The Whole Department', d: 'Unlock every Rock Bottom researcher.' },
    { id: 'rbsunky', n: 'Part of a Balanced Breakfast', d: 'Keep Sunky happy 10 times.' },
  );
  return RB;
})();

/* ==================================================================
   ROCK BOTTOM · the screens: the researcher page, the doors, the lineup, the doorcase and the wake-up
   ================================================================== */
(() => {
  'use strict';
  const RBE = window.RBE, E = ENDLESS, X = E.X, CH = RB.CH, DIFF = RB.DIFF;
  const ov = (id) => { let el = q$('#' + id); if (!el) { el = document.createElement('div'); el.id = id; el.className = 'endScr'; q$('#app').appendChild(el); } el.hidden = false; return el; };
  const blip = (f = 660) => AU.tone({ freq: f, dur: 0.06, gain: 0.05, type: 'square' });

  /* ---------------------------------------------------------------- researcher busts (SVG, 160 × 180) */
  const sh = (c, k) => { const n = parseInt(c.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255, f = (x) => Math.max(0, Math.min(255, Math.round(x * k))); return '#' + ((1 << 24) | (f(r) << 16) | (f(g) << 8) | f(b)).toString(16).slice(1); };
  function bust(c, uid) {
    const o = c.look, id = 'b' + uid, sk = o.skin, sk2 = sh(sk, 0.78), hr = o.hair, t1 = o.top, t2 = o.top2;
    const defs = `<defs><radialGradient id="${id}k" cx=".42" cy=".38" r=".62"><stop offset="0" stop-color="${sh(sk, 1.08)}"/><stop offset=".75" stop-color="${sk}"/><stop offset="1" stop-color="${sk2}"/></radialGradient>
      <linearGradient id="${id}t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${t1}"/><stop offset="1" stop-color="${t2}"/></linearGradient>
      <linearGradient id="${id}s" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset=".5" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>
      <linearGradient id="${id}h" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${sh(hr, 1.25)}"/><stop offset="1" stop-color="${sh(hr, 0.8)}"/></linearGradient>
      <radialGradient id="${id}g" cx=".33" cy=".26" r=".7"><stop offset="0" stop-color="#fff" stop-opacity=".36"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
    const body = `<path d="M8 180C8 138 30 120 80 116C130 120 152 138 152 180Z" fill="url(#${id}t)"/><path d="M8 180C8 138 30 120 80 116C130 120 152 138 152 180Z" fill="url(#${id}s)"/>`;
    const COL = {
      lab: `<path d="M62 118L80 160L98 118" fill="#dfe6ee"/><path d="M76 124h8l2 36-6 8-6-8z" fill="#3a4a7a"/><path d="M58 118L80 164L70 180L40 128Z" fill="#fff" stroke="#c8c4ba" stroke-width="1.2"/><path d="M102 118L80 164L90 180L120 128Z" fill="#fff" stroke="#c8c4ba" stroke-width="1.2"/><rect x="104" y="146" width="16" height="12" rx="1.5" fill="#e8e4da" stroke="#b8b4aa"/><path d="M108 146v-4M112 146v-5" stroke="#2a52a8" stroke-width="1.6"/>`,
      suit: `<path d="M30 132q50-26 100 0" stroke="${sh(t1, 0.7)}" stroke-width="3" fill="none"/><path d="M14 168q66-14 132 0" stroke="#262626" stroke-width="7" opacity=".85"/><path d="M14 168q66-14 132 0" stroke="#d8d020" stroke-width="2" stroke-dasharray="6 5"/>`,
      jacket: `<path d="M60 118L80 150L100 118" fill="#d8d0b4"/><path d="M56 116L80 150L70 166L44 126Z" fill="${sh(t1, 1.1)}" stroke="${t2}" stroke-width="1.3"/><path d="M104 116L80 150L90 166L116 126Z" fill="${sh(t1, 1.1)}" stroke="${t2}" stroke-width="1.3"/><rect x="28" y="140" width="22" height="16" rx="2" fill="${sh(t1, 0.85)}" stroke="${t2}"/><path d="M110 140h22v8h-22z" fill="#22291a"/><text x="121" y="146.5" font-size="5.5" fill="#e8d878" text-anchor="middle" font-family="monospace" font-weight="bold">M.E.G.</text>`,
      vest: `<path d="M64 118L80 152L96 118" fill="#f4f0e4"/><path d="M78 126l2 4 2-4-2 26z" fill="#1e6a3e"/><path d="M40 180C40 140 52 126 70 120L78 180ZM120 180C120 140 108 126 90 120L82 180Z" fill="${t1}" stroke="${t2}" stroke-width="1.4"/>${[140, 152, 164].map((y) => `<circle cx="76" cy="${y}" r="2.2" fill="#e8c048"/>`).join('')}<path d="M76 146q18 12 30 2" stroke="#e8c048" stroke-width="1.6" fill="none"/>`,
      shirt: `<path d="M64 118L80 138L96 118" fill="${sh(t1, 1.25)}"/><path d="M62 118L80 138L72 146L54 124ZM98 118L80 138L88 146L106 124Z" fill="${sh(t1, 1.15)}"/><path d="M80 138v42" stroke="${t2}" stroke-width="1.5"/><path d="M98 144l9-3 9 3v9q-9 7-18 0z" fill="#e8c048" stroke="#8a6a10"/><rect x="40" y="146" width="22" height="14" rx="2" fill="${sh(t1, 0.9)}" stroke="${t2}"/>`,
      overall: `<path d="M48 180V146h64v34" fill="${sh(t1, 0.9)}" stroke="${t2}" stroke-width="1.5"/><path d="M52 146L60 120M108 146L100 120" stroke="${sh(t1, 0.8)}" stroke-width="8" stroke-linecap="round"/><circle cx="56" cy="148" r="3.2" fill="#d8c060"/><circle cx="104" cy="148" r="3.2" fill="#d8c060"/><rect x="66" y="156" width="28" height="18" rx="2" fill="${sh(t1, 0.8)}" stroke="${t2}"/><path d="M64 118q16 8 32 0" fill="#e8e2d4"/>`,
      scrub: `<path d="M60 118L80 146L100 118" fill="${sk2}"/><path d="M58 118L80 148L102 118" fill="none" stroke="${t2}" stroke-width="3"/><rect x="100" y="144" width="18" height="14" rx="2" fill="${sh(t1, 0.94)}" stroke="${t2}"/><path d="M104 144v-6M110 144v-7" stroke="#c82a2a" stroke-width="1.6"/>`,
      coat: `<path d="M58 116L80 152L102 116" fill="#e8dcc0"/><path d="M50 114L80 152L66 180H24C24 140 34 124 50 114ZM110 114L80 152L94 180H136C136 140 126 124 110 114Z" fill="${t1}" stroke="${t2}" stroke-width="1.4"/><path d="M40 124l18 10M120 124l-18 10" stroke="${t2}" stroke-width="2"/><circle cx="70" cy="164" r="2.4" fill="#3a2a1a"/><circle cx="90" cy="164" r="2.4" fill="#3a2a1a"/>`,
      tee: `<path d="M62 118q18 12 36 0" fill="${sk2}" stroke="${t2}" stroke-width="2.5"/><circle cx="80" cy="154" r="13" fill="#fff" opacity=".9"/><circle cx="75.5" cy="151" r="2" fill="#111"/><circle cx="84.5" cy="151" r="2" fill="#111"/><path d="M73 157q7 6 14 0" stroke="#111" stroke-width="2" fill="none"/>`,
      suit2: `<path d="M64 118L80 150L96 118" fill="#f4f2ec"/><path d="M72 124l8 5 8-5-2 8-6-2-6 2z" fill="#a81a22"/><path d="M58 116L80 152L70 180H30C30 140 40 124 58 116ZM102 116L80 152L90 180H130C130 140 120 124 102 116Z" fill="${t1}" stroke="#2e2e38" stroke-width="1.4"/><path d="M58 116L76 146M102 116L84 146" stroke="#3a3a46" stroke-width="2"/><path d="M106 142l8-2v6z" fill="#e8e4da"/>`,
      hoodie: `<path d="M44 128q36-22 72 0q-8 16-36 16t-36-16z" fill="${sh(t1, 0.8)}" stroke="${t2}" stroke-width="1.5"/><path d="M72 140v22M88 140v22" stroke="#d8d4cc" stroke-width="2" stroke-linecap="round"/><circle cx="72" cy="163" r="2" fill="#d8d4cc"/><circle cx="88" cy="163" r="2" fill="#d8d4cc"/><path d="M54 166h52v14H54z" fill="${sh(t1, 0.85)}" opacity=".7"/>`,
      wetsuit: `<path d="M80 120v60" stroke="#c8c8c8" stroke-width="2.4"/><path d="M80 120v60" stroke="#666" stroke-width="1" stroke-dasharray="1.5 1.5"/><path d="M30 146q50-14 100 0" stroke="#2a8aa8" stroke-width="3" fill="none"/><path d="M64 118q16 6 32 0" fill="${sh(t1, 0.7)}"/>`,
    };
    const neck = `<rect x="68" y="98" width="24" height="24" fill="${sk2}"/><path d="M68 110q12 8 24 0v12H68z" fill="#000" opacity=".15"/>`;
    const HAIRB = { long: `<path d="M38 64C34 120 44 132 52 130L56 70ZM122 64C126 120 116 132 108 130L104 70Z" fill="url(#${id}h)"/>`, pony: `<path d="M114 52q26 10 18 52q-4 14-10 16q6-30-8-50z" fill="url(#${id}h)"/>`, bun: `<circle cx="80" cy="22" r="14" fill="url(#${id}h)"/>`, hood: `<path d="M30 100C24 40 52 12 80 12C108 12 136 40 130 100C122 128 104 120 104 120L56 120C56 120 38 128 30 100Z" fill="${sh(c.look.top, 0.75)}" stroke="${c.look.top2}" stroke-width="1.5"/>` };
    const head = `<ellipse cx="45" cy="76" rx="6" ry="10" fill="${sk}"/><ellipse cx="115" cy="76" rx="6" ry="10" fill="${sk}"/><ellipse cx="80" cy="70" rx="36" ry="42" fill="url(#${id}k)"/><path d="M48 86q6 22 32 26q26-4 32-26q-4 20-32 22q-28-2-32-22z" fill="#5a3a2a" opacity=".16"/>`;
    const still = o.acc === 'stilllife';
    const eyeW = (x) => still ? `<ellipse cx="${x}" cy="72" rx="6.5" ry="4.6" fill="#f2f0ea"/><circle cx="${x}" cy="72.5" r="1.1" fill="#333"/>` : `<ellipse cx="${x}" cy="72" rx="6.2" ry="4.4" fill="#f6f2ea"/><circle cx="${x}" cy="72.6" r="3" fill="${o.eye || '#4a3a2a'}"/><circle cx="${x}" cy="72.6" r="1.5" fill="#0a0806"/><circle cx="${x - 1.6}" cy="71.3" r="1.1" fill="#fff"/>`;
    const face = `<path d="M60 63q7-4 14-1M86 62q7-3 14 1" stroke="${sh(hr, 0.85)}" stroke-width="3" fill="none" stroke-linecap="round"/><g class="rbEyes">${eyeW(67)}${eyeW(93)}</g><path d="M79 76q-3 9 1 11q3 1 5-1" stroke="${sk2}" stroke-width="2" fill="none" stroke-linecap="round"/><path class="rbMouth" d="${still ? 'M70 96q10 1 20 0' : 'M70 95q10 6 20 0'}" stroke="#7a3a2a" stroke-width="2.6" fill="none" stroke-linecap="round"/><ellipse cx="80" cy="70" rx="36" ry="42" fill="url(#${id}g)"/>`;
    const HAIR = {
      short: `<path d="M44 66C40 30 60 22 80 22C102 22 122 32 116 66C112 50 104 42 80 40C58 42 48 50 44 66Z" fill="url(#${id}h)"/>`,
      part: `<path d="M44 68C40 28 62 22 82 22C104 22 122 34 116 66C110 48 96 40 70 42C58 44 50 52 44 68Z" fill="url(#${id}h)"/><path d="M70 24q-4 10 0 18" stroke="${sh(hr, 0.7)}" stroke-width="1.5" fill="none"/>`,
      slick: `<path d="M44 62C42 30 62 24 80 24C100 24 120 30 116 62C108 40 96 36 80 36C64 36 52 40 44 62Z" fill="url(#${id}h)"/><path d="M54 40q26-12 54-2M52 50q28-12 58-2" stroke="${sh(hr, 1.4)}" stroke-width="1.2" fill="none" opacity=".6"/>`,
      curly: [...Array(13)].map((_, i) => { const a = Math.PI * (0.95 + i * 0.09), x = 80 + Math.cos(a) * 34, y = 62 + Math.sin(a) * 38; return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="11" fill="url(#${id}h)"/>`; }).join(''),
      messy: `<path d="M42 70C36 28 58 18 80 20C104 18 126 30 118 70L112 52L104 60L98 44L88 54L82 40L72 54L64 42L58 58L50 48Z" fill="url(#${id}h)"/>`,
      long: `<path d="M42 72C38 28 60 20 80 20C102 20 124 30 118 72C114 48 104 38 80 38C56 38 46 48 42 72Z" fill="url(#${id}h)"/>`,
      pony: `<path d="M44 66C40 28 60 22 80 22C102 22 122 32 116 66C112 46 100 38 80 38C58 38 48 48 44 66Z" fill="url(#${id}h)"/>`,
      bun: `<path d="M44 66C40 28 60 22 80 22C102 22 122 32 116 66C112 46 100 38 80 38C58 38 48 48 44 66Z" fill="url(#${id}h)"/>`,
      cap: `<path d="M42 58C42 18 118 18 118 58Z" fill="${o.capC || '#333'}"/><path d="M40 56h84c8 6-6 12-20 9H44Z" fill="${sh(o.capC || '#333', 0.7)}"/><circle cx="80" cy="38" r="6" fill="#d6c05a" opacity=".9"/>`,
      beanie: `<path d="M42 60C40 14 120 14 118 60Z" fill="${o.capC || '#a33'}"/><path d="M40 52h80v10H40z" fill="${sh(o.capC || '#a33', 0.75)}"/>${[48, 56, 64, 72, 80, 88, 96, 104, 112].map((x) => `<path d="M${x} 53v8" stroke="${sh(o.capC || '#a33', 0.6)}" stroke-width="1.2"/>`).join('')}<circle cx="80" cy="16" r="7" fill="${sh(o.capC || '#a33', 1.2)}"/>`,
      hood: `<path d="M38 74C36 30 58 18 80 18C102 18 124 30 122 74C118 46 104 32 80 32C56 32 42 46 38 74Z" fill="${sh(c.look.top, 0.9)}"/>`,
      none: '',
    };
    const ACC = {
      badge: `<g class="rbSway"><path d="M70 118q10 20 10 30M90 118q-10 20-10 30" stroke="#2a52a8" stroke-width="1.6" fill="none"/><rect x="70" y="148" width="20" height="26" rx="2" fill="#f4f0e2" stroke="#8a8670"/><rect x="73" y="152" width="8" height="9" fill="#9aa4b4"/><path d="M83 153h5M83 157h5M73 166h14" stroke="#6a6a5a" stroke-width="1.2"/><rect x="70" y="148" width="20" height="4" rx="1" fill="#2a52a8"/></g>`,
      gasmask: `<path d="M34 92C26 30 56 14 80 14C104 14 134 30 126 92C120 118 40 118 34 92Z" fill="url(#${id}t)" stroke="${c.look.top2}" stroke-width="1.5"/><path d="M50 54h60q6 26-4 40H54q-10-14-4-40z" fill="#1a2a30" stroke="#2a2a2a" stroke-width="3"/><path d="M54 58h52q4 18-2 30H56q-6-12-2-30z" fill="rgba(140,200,220,.35)"/><path d="M58 60l20 26" stroke="#fff" stroke-width="2" opacity=".25"/><circle cx="80" cy="104" r="12" fill="#2a2a2a"/><circle cx="80" cy="104" r="7" fill="#3a3a3a"/>${[0, 1, 2, 3, 4, 5].map((k) => `<circle cx="${80 + Math.cos(k) * 4}" cy="${104 + Math.sin(k) * 4}" r="1" fill="#111"/>`).join('')}<rect x="56" y="98" width="10" height="14" rx="3" fill="#333" transform="rotate(-20 61 105)"/><rect x="94" y="98" width="10" height="14" rx="3" fill="#333" transform="rotate(20 99 105)"/>`,
      radio: `<g transform="translate(116 124) rotate(14)"><rect width="16" height="30" rx="3" fill="#2a2a26" stroke="#111"/><rect x="3" y="4" width="10" height="7" fill="#9ad07a"/><path d="M12 0v-12" stroke="#111" stroke-width="2.4"/>${[16, 20, 24].map((y) => `<path d="M3 ${y}h10" stroke="#555" stroke-width="1.4"/>`).join('')}</g>`,
      monocle: `<circle cx="93" cy="72" r="9" fill="rgba(220,240,255,.18)" stroke="#e8c048" stroke-width="2"/><path d="M102 75q8 12 2 34" stroke="#e8c048" stroke-width="1" fill="none"/><path d="M66 90q14-8 28 0q-6 6-14 4q-8 2-14-4z" fill="${sh(hr, 1)}"/>`,
      flashlight: `<g transform="translate(118 132) rotate(-30)"><rect width="9" height="34" rx="3" fill="#3a3a40" stroke="#111"/><rect x="-2" y="-6" width="13" height="8" rx="2" fill="#5a5a62"/><circle cx="4.5" cy="-6" r="5" fill="#fff8c0" opacity=".9"/></g>`,
      tools: `<g transform="translate(108 124) rotate(30)"><rect x="0" y="0" width="7" height="40" rx="3" fill="#9aa0a8" stroke="#555"/><path d="M-5 -4a8 8 0 1 0 17 0l-4 4h-9z" fill="#9aa0a8" stroke="#555"/></g><path d="M40 130q40 40 80 0" stroke="#5a3a1a" stroke-width="5" fill="none"/>`,
      cross: `<path d="M54 30h52v18H54z" fill="#fff" stroke="#c8c8c8"/><path d="M76 32h8v14h-8zM73 35h14v8H73z" fill="#d82a2a"/><path d="M104 136h20v20h-20z" fill="#fff" stroke="#ccc"/><path d="M111 139h6v14h-6zM107 143h14v6h-14z" fill="#d82a2a"/>`,
      headset: `<path d="M40 70C40 20 120 20 120 70" stroke="#222" stroke-width="6" fill="none"/><rect x="34" y="62" width="14" height="22" rx="6" fill="#2a2a2a"/><rect x="112" y="62" width="14" height="22" rx="6" fill="#2a2a2a"/><path d="M40 82q4 18 26 16" stroke="#222" stroke-width="3" fill="none"/><circle cx="68" cy="98" r="4" fill="#3a3a3a"/>`,
      map: `<g transform="translate(102 120) rotate(-24)"><rect width="16" height="60" rx="8" fill="#e8dcb0" stroke="#8a7a4a"/><path d="M0 14h16M0 28h16M0 42h16" stroke="#c84a2a" stroke-width="1.2" opacity=".6"/></g><circle cx="58" cy="148" r="8" fill="#e8e4da" stroke="#5a4a2a" stroke-width="2"/><path d="M58 142l2 6-2 6-2-6z" fill="#c82a2a"/>`,
      partyhat: `<path d="M62 30L84 -6L100 30Z" fill="#e8324a" stroke="#9a1424"/><path d="M68 22l26-6M72 12l18-4" stroke="#ffd84a" stroke-width="3"/><circle cx="84" cy="-6" r="5" fill="#ffd84a"/>`,
      cards: `<g transform="translate(104 138)">${[-24, -8, 8, 24].map((a, i) => `<g transform="rotate(${a} 14 40)"><rect x="4" y="0" width="20" height="28" rx="2" fill="#fff" stroke="#888"/><text x="14" y="17" font-size="11" text-anchor="middle" fill="${i % 2 ? '#c82a2a' : '#111'}" font-family="serif">${['♠', '♥', '♣', '♦'][i]}</text></g>`).join('')}</g><path d="M64 60h32" stroke="#111" stroke-width="2"/><rect x="58" y="64" width="16" height="10" rx="3" fill="#111" opacity=".85"/><rect x="86" y="64" width="16" height="10" rx="3" fill="#111" opacity=".85"/><path d="M74 68h12" stroke="#111" stroke-width="2"/>`,
      camcorder: `<g transform="translate(96 58)"><rect width="44" height="26" rx="4" fill="#2a2a30" stroke="#111"/><circle cx="44" cy="13" r="10" fill="#1a1a1e" stroke="#444" stroke-width="2"/><circle cx="44" cy="13" r="5" fill="#3a5a8a"/><circle cx="42" cy="11" r="1.6" fill="#fff" opacity=".7"/><circle cx="8" cy="7" r="2.6" fill="#ff2a2a" class="rbRec"/><rect x="6" y="-8" width="16" height="9" rx="2" fill="#2a2a30"/></g>`,
      briefcase: `<g transform="translate(98 142)"><rect width="44" height="32" rx="3" fill="#6a3a1a" stroke="#3a1a08" stroke-width="1.5"/><path d="M14 0v-6h16v6" stroke="#3a1a08" stroke-width="3" fill="none"/><rect x="18" y="12" width="8" height="6" fill="#d8b040"/><text x="22" y="28" font-size="4.5" text-anchor="middle" fill="#e8d0a0" font-family="monospace">ENCYCLOPEDIAS</text></g><path d="M66 116q14 4 28 0" stroke="#a82a2a" stroke-width="4"/>`,
      clipboard: `<g transform="translate(96 132) rotate(8)"><rect width="34" height="44" rx="2" fill="#a8885a" stroke="#6a5430"/><rect x="4" y="6" width="26" height="36" fill="#f6f2e4"/><rect x="11" y="-2" width="12" height="7" rx="2" fill="#9aa0a8"/><path d="M8 14h18M8 20h14M8 26h18M8 32h10" stroke="#888" stroke-width="1.3"/><text x="17" y="40" font-size="4" text-anchor="middle" fill="#2a52a8" font-family="monospace">ASYNC</text></g><path d="M56 56h48" stroke="#333" stroke-width="1.5"/><rect x="58" y="65" width="16" height="12" rx="4" fill="none" stroke="#333" stroke-width="2"/><rect x="86" y="65" width="16" height="12" rx="4" fill="none" stroke="#333" stroke-width="2"/><path d="M74 70h12" stroke="#333" stroke-width="2"/>`,
      stilllife: `<path d="M50 40q30 14 60 0" stroke="#fff" stroke-width="1" opacity=".3" fill="none"/><text x="80" y="173" font-size="7" text-anchor="middle" fill="#888" font-family="monospace" letter-spacing="2">COPY 2 OF ?</text>`,
      glitch: `<g opacity=".5" style="mix-blend-mode:screen"><ellipse cx="76" cy="70" rx="36" ry="42" fill="none" stroke="#0ff" stroke-width="2"/><ellipse cx="84" cy="70" rx="36" ry="42" fill="none" stroke="#f0f" stroke-width="2"/></g><rect x="30" y="80" width="100" height="5" fill="#0ff" opacity=".25" class="rbGlitch"/><rect x="40" y="40" width="80" height="3" fill="#f0f" opacity=".3" class="rbGlitch"/>`,
      diving: `<path d="M48 40h64q4 16-4 22H52q-8-6-4-22z" fill="#1a3a4a" stroke="#0a1a24" stroke-width="3"/><path d="M52 44h56q2 10-3 14H55q-5-4-3-14z" fill="rgba(120,220,240,.45)"/><path d="M118 48q10 0 10 22v24" stroke="#e8c020" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="40" y="46" width="10" height="5" fill="#0a1a24"/><rect x="110" y="46" width="10" height="5" fill="#0a1a24"/>`,
    };
    const acc = ACC[o.acc] || '';
    const front = ['gasmask', 'radio', 'flashlight', 'tools', 'map', 'cards', 'camcorder', 'briefcase', 'clipboard', 'badge'].includes(o.acc);
    const hairBack = HAIRB[o.hs] || '';
    const headG = `<g class="rbHead">${o.hs === 'hood' ? HAIRB.hood : hairBack}${neck}${head}${face}${HAIR[o.hs] || ''}${!front ? acc : ''}${o.acc === 'gasmask' ? acc : ''}</g>`;
    return `<svg viewBox="0 0 160 180" class="rbBust" aria-hidden="true">${defs}<ellipse cx="80" cy="178" rx="70" ry="4" fill="rgba(0,0,0,.35)"/>${body}${COL[o.col] || ''}${headG}${front && o.acc !== 'gasmask' ? acc : ''}</svg>`;
  }
  RB.bust = bust;

  /* ---------------------------------------------------------------- the researcher page */
  let sel = null, diff = null;
  const endingsDone = () => { const e = ARC.endings ? ARC.endings() : {}; return ['aft', 'gm', 'ph'].filter((k) => e[k]).length + (U.store.get('beat_brx', false) ? 1 : 0); };
  RB.open = (skipWarn) => {
    AU.init();
    const n = endingsDone();
    if (!skipWarn && n < 4) { warn(n); return; }
    if (RB.home && !RB.toChars) { RB.home(); return; }
    TITLE.hide(); TITLE.menu = null; q$('#title').hidden = true;
    const last = U.store.get('rbLast', null) || {};
    if (!sel || !RB.CHBY[sel]) sel = last.char && RB.unlocked(RB.CHBY[last.char]) ? last.char : 'halvard';
    if (!diff) diff = last.diff && DIFF[last.diff] ? last.diff : 'normal';
    E.music(true); E.setTrack(null); render(); FADE.to(0, 0.4);
  };
  function warn(n) {
    let w = q$('#rbWarn'); if (w) w.remove();
    w = document.createElement('div'); w.id = 'rbWarn';
    w.innerHTML = `<div class="rbwBox" role="dialog" aria-modal="true" aria-labelledby="rbwT"><div class="rbwIco">!</div><h3 id="rbwT">BEFORE YOU GO DOWN</h3>
      <p>Rock Bottom is made for players who have seen the whole story. We recommend beating all <b>4 endings</b> before you play it.</p>
      <div class="rbwEnd">${['THE AFTERMATH', 'THE GAME MASTER', 'THE PHONE', 'THE BREACH'].map((t, i) => `<span class="${i < n ? 'on' : ''}">${i < n ? '■' : '□'}</span>`).join('')}<em>${n} / 4 ENDINGS</em></div>
      <div class="rbwBtns"><button type="button" class="btn" data-w="abort">ABORT</button><button type="button" class="begin" data-w="go">CONTINUE ANYWAY</button></div></div>`;
    q$('#app').appendChild(w); blip(330);
    let close = () => w.remove();
    w.querySelector('[data-w="abort"]').onclick = () => { close(); blip(400); };
    w.querySelector('[data-w="go"]').onclick = () => { close(); blip(880); RB.open(true); };
    setTimeout(() => w.querySelector('[data-w="go"]').focus(), 30);
    // the dialog owns the keyboard: Esc aborts, ← → / Tab move between the two buttons, Enter/Space press the focused one natively.
    // Nothing reaches the title menu behind it (which used to reopen this warning on Enter, and moved its cursor on the arrows).
    const bs = [...w.querySelectorAll('button')];
    const onKey = (ev) => {
      if (!document.body.contains(w)) { removeEventListener('keydown', onKey, true); return; }
      ev.stopPropagation();
      if (ev.key === 'Escape') { ev.preventDefault(); close(); blip(400); return; }
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab', 'a', 'd', 'A', 'D'].includes(ev.key)) {
        ev.preventDefault(); const i = bs.indexOf(document.activeElement); const back = ev.key === 'ArrowLeft' || ev.key === 'ArrowUp' || ev.key === 'a' || ev.key === 'A' || (ev.key === 'Tab' && ev.shiftKey);
        bs[(i < 0 ? bs.length - 1 : i + (back ? -1 : 1) + bs.length) % bs.length].focus(); blip(600); return;
      }
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); const b = bs.includes(document.activeElement) ? document.activeElement : bs[bs.length - 1]; b.click(); }
    };
    addEventListener('keydown', onKey, true);
    const close0 = close; close = () => { removeEventListener('keydown', onKey, true); close0(); };
  }
  function render() {
    const el = ov('rbScr'), st = RB.stats(), sv = RB.saved(), c = RB.CHBY[sel], unl = RB.unlocked(c, st);
    const cards = CH.map((x, i) => { const u = RB.unlocked(x, st); return `<button type="button" class="rbc${x.id === sel ? ' on' : ''}${u ? '' : ' lock'}" data-c="${x.id}" aria-label="${esc(x.n)}${u ? '' : ' (locked)'}"><div class="rbp">${bust(x, 'c' + i)}${u ? '' : '<b class="q">?</b>'}</div><div class="rbn">${u ? esc(x.n) : '???'}</div>${u ? '' : `<div class="rbu">${esc(x.u.t)}</div>`}</button>`; }).join('');
    const dbtn = RB.DK.map((k) => `<button type="button" class="rbd${k === diff ? ' on' : ''}" data-d="${k}">${DIFF[k].n}</button>`).join('');
    const prog = c.u ? Math.min(st[c.u.k] || 0, c.u.n) + ' / ' + c.u.n : '';
    el.innerHTML = `<div class="ehd"><div><div class="k">ROCK BOTTOM · THE ROGUELIKE</div><h2>CHOOSE YOUR RESEARCHER</h2></div><div class="rbst"><span><b>${st.best}</b>BEST ROUND</span><span><b>${st.ends}</b>DOORCASES</span><span><b>${(U.store.get('rbKnown', []) || []).length}/${CH.length}</b>RESEARCHERS</span></div></div>
      <div class="rbMain"><div class="rbChars">${cards}</div>
      <aside class="rbSide"><div class="rbBig${unl ? '' : ' lock'}">${bust(c, 'big')}</div>
        <div class="rbRole">${unl ? esc(c.role) : 'LOCKED'}</div><h3>${unl ? esc(c.n) : '???'}</h3>
        ${unl ? `<p class="ab"><i>✦</i>${esc(c.d)}</p>${c.down ? `<p class="dn"><i>▼</i>${esc(c.down)}</p>` : ''}` : `<p class="dn"><i>🔒</i>${esc(c.u.t)} <b>${prog}</b></p>`}
        <div class="rbDiffL">DIFFICULTY</div><div class="rbDiff">${dbtn}</div><p class="rbDd">${esc(DIFF[diff].d)}</p>
        <div class="rbGo"><button type="button" class="btn" data-a="back">◄ THE LIFT</button><button type="button" class="begin" data-a="play" ${unl ? '' : 'disabled'}>${unl ? 'DESCEND ►' : 'LOCKED'}</button></div>
        ${sv ? `<button type="button" class="rbCont" data-a="cont">CONTINUE RUN · ${esc(RB.CHBY[sv.char].n.toUpperCase())} · ${DIFF[sv.diff].n} · ROUND ${sv.round} · $${sv.money}</button>` : ''}
      </aside></div>
      <p class="keys">KEYS · ARROWS PICK · 1–5 DIFFICULTY · ENTER DESCEND · ESC BACK${sv ? ' · (STARTING A NEW RUN REPLACES YOUR SAVED ONE)' : ''}</p>`;
    el.querySelectorAll('.rbc').forEach((b) => (b.onclick = () => { sel = b.dataset.c; blip(RB.unlocked(RB.CHBY[sel]) ? 880 : 300); render(); }));
    el.querySelectorAll('.rbd').forEach((b) => (b.onclick = () => { diff = b.dataset.d; blip(520 + RB.DK.indexOf(diff) * 90); render(); }));
    el.querySelector('[data-a="back"]').onclick = back;
    el.querySelector('[data-a="play"]').onclick = () => { if (!RB.unlocked(RB.CHBY[sel])) return; if (RB.saved()) U.store.set('rbRun', null); AU.sting(0.2); FADE.to(1, 0.6).then(() => RB.start(sel, diff)); };
    const ct = el.querySelector('[data-a="cont"]'); if (ct) ct.onclick = () => { const s = RB.saved(); if (!s) return; FADE.to(1, 0.5).then(() => RB.start(s.char, s.diff, s)); };
  }
  function back() { const el = q$('#rbScr'); if (el) el.hidden = true; if (RB.home) { RB.home(); return; } E.music(false); TITLE.backTo = null; TITLE.show(); }
  RB.chars = () => { RB.toChars = true; try { RB.open(true); } finally { RB.toChars = false; } };
  addEventListener('keydown', (ev) => {
    const el = q$('#rbScr'); if (!el || el.hidden || q$('#rbWarn') || E.on) return; const k = ev.key;
    const i = CH.findIndex((c) => c.id === sel), cols = Math.max(1, Math.round(el.querySelector('.rbChars').clientWidth / (el.querySelector('.rbc').clientWidth + 8)));
    const go = (j) => { if (j < 0 || j >= CH.length) return; sel = CH[j].id; blip(); render(); ev.preventDefault(); const c = el.querySelector('.rbc.on'); if (c) c.scrollIntoView({ block: 'nearest' }); };
    if (k === 'ArrowRight') go(i + 1); else if (k === 'ArrowLeft') go(i - 1); else if (k === 'ArrowDown') go(i + cols); else if (k === 'ArrowUp') go(i - cols);
    else if (k >= '1' && k <= '5') { diff = RB.DK[+k - 1]; blip(); render(); }
    else if (k === 'Enter') { const b = el.querySelector('[data-a="play"]'); if (b && !b.disabled) b.click(); ev.preventDefault(); }
    else if (k === 'Escape') { back(); ev.preventDefault(); }
  }, true);

  /* ---------------------------------------------------------------- the three doors */
  const doorSvg = (st, plain, i) => { const s = RB.DOORS[st], id = 'rd' + i;
    return `<svg viewBox="0 0 200 300" class="rbDoor" aria-hidden="true"><defs><linearGradient id="${id}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${s.a}"/><stop offset="1" stop-color="${s.b}"/></linearGradient><linearGradient id="${id}f" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#2a2418"/><stop offset=".5" stop-color="#5a4a30"/><stop offset="1" stop-color="#1e1a10"/></linearGradient><radialGradient id="${id}g" cx=".5" cy="1" r=".8"><stop offset="0" stop-color="${s.g}" stop-opacity=".9"/><stop offset="1" stop-color="${s.g}" stop-opacity="0"/></radialGradient><linearGradient id="${id}w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c8b468"/><stop offset="1" stop-color="#8a7a3a"/></linearGradient></defs>
      <rect width="200" height="300" fill="url(#${id}w)"/>${[0, 1, 2, 3, 4, 5, 6].map((k) => `<path d="M${k * 32 + 6} 0v300" stroke="#a8964e" stroke-width="10" opacity=".35"/>`).join('')}<rect y="262" width="200" height="38" fill="#7a6a3a"/><path d="M0 262h200" stroke="#5a4a22" stroke-width="3"/>
      <ellipse cx="100" cy="268" rx="70" ry="10" fill="url(#${id}g)" class="rbGlowP"/>
      <rect x="34" y="28" width="132" height="238" fill="url(#${id}f)"/><rect x="44" y="38" width="112" height="226" fill="#050403"/>
      <g class="rbLeaf"><rect x="44" y="38" width="112" height="226" fill="url(#${id}a)"/>
        <rect x="56" y="52" width="88" height="84" rx="3" fill="none" stroke="${s.t}" stroke-width="2.5" opacity=".55"/><rect x="56" y="150" width="88" height="100" rx="3" fill="none" stroke="${s.t}" stroke-width="2.5" opacity=".55"/>
        <rect x="62" y="58" width="76" height="72" rx="2" fill="#000" opacity=".14"/><rect x="62" y="156" width="76" height="88" rx="2" fill="#000" opacity=".14"/>
        <circle cx="140" cy="150" r="6.5" fill="${s.t}"/><circle cx="138" cy="148" r="2" fill="#fff" opacity=".6"/><rect x="136" y="156" width="8" height="12" rx="2" fill="${s.t}" opacity=".6"/>
        ${plain ? '' : `<rect x="74" y="84" width="52" height="20" rx="2" fill="${s.t}" opacity=".9"/><text x="100" y="98" font-size="10" text-anchor="middle" fill="${s.b}" font-family="monospace" font-weight="bold">${String(i + 1).padStart(3, '0')}</text>`}</g>
      <path d="M44 262h112" stroke="${s.g}" stroke-width="2" class="rbGlowP"/></svg>`; };
  RB.doors = () => {
    const R = E.run; E.phase = 'rbdoors'; G.state = 'endless'; X.hideAll(); RB.hideRB(); ['#win', '#death', '#hud'].forEach((q) => (q$(q).hidden = true)); R.at = 'pick';
    if (!Array.isArray(R.doorOffer) || !R.doorOffer.length) R.doorOffer = RB.roll(R);
    X.save();
    const el = ov('rbDoors'), hide = R.char === 'gambler';
    R.doorOffer.forEach((d) => { if (d.pay == null) d.pay = RB.doorBase(d); });
    const payTag = (d) => { const t = RB.tierOf(d.pay); return hide ? '<em class="rbPay t-fair">PAYS $??? <small>READ IT AFTER</small></em>' : (R.char === 'broker' ? `<em class="rbPay t-${t.k}"><i>${t.n}</i>NO PAY <small>BROKERS LIVE ON SAVINGS</small></em>` : `<em class="rbPay t-${t.k}"><i>${t.n}</i>PAYS $${RB.nightPay(R, d)} <small>${R.char === 'salesman' ? 'NO POWER BONUS' : '+ POWER BONUS'}</small></em>`); };
    el.innerHTML = `<div class="ehd"><div><div class="k">ROCK BOTTOM · ${DIFF[R.diff].n} · ROUND ${R.round}</div><h2>${R.doorOffer.length === 4 ? 'FOUR' : 'THREE'} DOORS</h2></div><div class="cash">$${R.money}</div></div>
      <p class="sub">The hall ends in doors. Each one leads somewhere a little different tonight, and the worse the night behind it, the more it pays. ${hide ? '<b>You can\'t read them.</b> Pick one and hope.' : 'Pick the one you can live with.'}</p>
      <div class="rbDoors n${R.doorOffer.length}">${R.doorOffer.map((d, i) => `<button type="button" class="rbdr" data-i="${i}" style="--g:${RB.DOORS[d.style].g};--a:${RB.DOORS[d.style].a}">${doorSvg(d.style, d.plain, i)}<div class="rbdt"><b>${esc(d.n)}</b>${payTag(d)}${d.plain ? '<span class="pl">Nothing written on it. Nothing changes tonight.</span>' : hide ? '<span class="hid">? ? ?</span>' : d.mods.map((m) => `<span class="${m.good ? 'gd' : 'bd'}">${m.good ? '▲' : '▼'} ${esc(RB.modTxt(m))}</span>`).join('')}</div><kbd>${i + 1}</kbd></button>`).join('')}</div>
      <div class="ebtns"><button type="button" class="btn" data-a="quit">SAVE & QUIT</button></div><p class="keys">KEYS · 1–${R.doorOffer.length} OPEN A DOOR</p>`;
    el.querySelectorAll('.rbdr').forEach((b) => (b.onclick = () => open(+b.dataset.i)));
    el.querySelector('[data-a="quit"]').onclick = () => E.quit();
    FADE.to(0, 0.5);
    function open(i) {
      if (E.phase !== 'rbdoors') return; E.phase = 'rbdoor2'; const d = R.doorOffer[i]; const b = el.querySelectorAll('.rbdr')[i]; b.classList.add('open'); el.classList.add('chosen');
      AU.play('rb_door', { gain: 0.8 }) || AU.shutterUp(0); AU.tone({ freq: 90, slide: 60, dur: 1.2, gain: 0.05, type: 'sawtooth', filter: { freq: 300 } });
      R.door = d; R.doorDone = true; R.doorOffer = null; RB.bump('doors'); RB.checkUnlocks();
      const dm = RB.sumMods(d); let note = '';
      if (dm.cash) { R.money = Math.max(0, R.money + dm.cash); note += (dm.cash > 0 ? '+$' : '−$') + Math.abs(dm.cash) + ' '; }
      if (dm.perk) { const p = RB.perkPool(R, 1)[0]; if (p) { R.rbp = (R.rbp || []).concat(p); note += 'PERK: ' + RB.PK.find((x) => x.id === p).n.toUpperCase(); } }
      if (hide && d.mods.length) b.querySelector('.rbdt').innerHTML = `<b>${esc(d.n)}</b><em class="rbPay t-${RB.tierOf(d.pay).k}"><i>${RB.tierOf(d.pay).n}</i>PAYS $${RB.nightPay(R, d)} <small>THEN THE COIN</small></em>` + d.mods.map((m) => `<span class="${m.good ? 'gd' : 'bd'}">${m.good ? '▲' : '▼'} ${esc(RB.modTxt(m))}</span>`).join('');
      if (note) { const t = document.createElement('div'); t.className = 'rbNote'; t.textContent = note.trim(); b.appendChild(t); }
      X.save(); setTimeout(() => FADE.to(1, 0.5).then(() => { el.hidden = true; el.classList.remove('chosen'); if (E.on) E.pick(); }), hide ? 1500 : 900);
    }
  };
  addEventListener('keydown', (ev) => {
    if (!E.on || E.phase !== 'rbdoors') return; const n = parseInt(ev.key, 10), el = q$('#rbDoors'); if (!el || el.hidden) return;
    if (n >= 1 && n <= 4) { const b = el.querySelectorAll('.rbdr')[n - 1]; if (b) { b.click(); ev.preventDefault(); } }
  }, true);

  /* ---------------------------------------------------------------- the lineup: never a gap in the grid */
  const colsFor = (n, max = 7) => { for (let c = Math.ceil(Math.sqrt(n)); c <= n; c++) if (n % c === 0 && c <= max) return c; for (let c = Math.min(max, n); c >= 1; c--) if (n % c === 0) return c; return 1; };
  const colsSmall = (n) => (n % 3 === 0 ? 3 : n % 2 === 0 ? 2 : 1);
  RB.colsFor = colsFor;
  RB.renderPick = (pk) => {
    const R = E.run, el = X.overlay('endPick'), scout = !!R.lv.scout, need = R.need, done = pk.length >= need, n = R.offer.length, ai = RB.aiNow(R), okey = R.round + ':' + R.offer.join(), keepY = el.dataset.okey === okey ? el.scrollTop : 0; el.dataset.okey = okey; E._sel = pk;
    const dm = (R.door && R.door.mods) || [];
    const card = (id, i) => { const d = RB.DEF[id] || ENT.find((x) => x.id === id), on = pk.includes(id);
      return `<button type="button" class="epc rbl${on ? ' on' : ''}" data-id="${id}" data-how="${id}" style="animation-delay:${i * 0.04}s"><div class="rbli"><img src="${portraits[id] || ''}" alt=""><span class="ai">AI ${ai}</span>${on ? '<i class="ck">✓</i>' : ''}</div><div class="nm">${esc(d.name)}</div><div class="wh">${esc(d.where || '')}</div><div class="ds">${esc(scout ? d.how : d.desc)}</div><div class="rf">${esc(d.ref || '')}</div></button>`; };
    const chips = R.roster.map((id) => `<button type="button" class="chip${R.tok.banish ? ' can' : ''}" data-ban="${id}" data-how="${id}"><img src="${portraits[id] || ''}" alt=""></button>`).join('');
    el.innerHTML = `<div class="ehd"><div><div class="k">ROCK BOTTOM · ${DIFF[R.diff].n} · ROUND ${R.round} · ${esc(RB.CHBY[R.char].n.toUpperCase())}</div><h2>CHOOSE ${need} OF ${n}</h2></div><div class="cash">$${R.money}</div></div>
      ${R.door ? `<div class="rbDm"><b>${esc(R.door.n)}</b><span class="py">TONIGHT PAYS $${RB.nightPay(R, R.door)}${R.char === 'gambler' ? ' · THEN THE COIN' : ''}</span>${dm.map((m) => `<span class="${m.good ? 'gd' : 'bd'}">${m.good ? '▲' : '▼'} ${esc(RB.modTxt(m))}</span>`).join('')}</div>` : ''}
      <p class="sub">Whatever you choose joins tonight at AI ${ai} and stays for the rest of the run. <span class="dim">(Hover or tap a card to see how to survive it.)</span></p>
      <div class="rbGrid" style="--c:${colsFor(n)};--cs:${colsSmall(n)}">${R.offer.map(card).join('')}</div>
      <div class="eroster"><span class="k">YOUR ROSTER · ${R.roster.length}${R.tok.banish ? ' · CLICK ONE TO BANISH (' + R.tok.banish + ')' : ''}${(R.rbp || []).length ? ' · PERKS: ' + R.rbp.map((p) => esc((RB.PK.find((x) => x.id === p) || {}).n || p)).join(', ') : ''}</span><div class="chips">${chips || '<em>empty</em>'}</div></div>
      <div class="ebtns"><button type="button" class="btn" data-a="quit">◄ SAVE & QUIT</button>${R.tok.reroll ? `<button type="button" class="btn" data-a="reroll">⟳ REROLL (${R.tok.reroll})</button>` : ''}<button type="button" class="begin" data-a="go" ${done ? '' : 'disabled'}>${done ? 'START NIGHT ►' : 'PICK ' + (need - pk.length) + ' MORE'}</button></div>
      <p class="keys">KEYS · 1–${Math.min(9, n)} PICK · ENTER START${R.tok.reroll ? ' · R REROLL' : ''}</p>`;
    el.scrollTop = keepY;
    el.querySelectorAll('.epc').forEach((b) => (b.onclick = () => { AU.init(); const id = b.dataset.id; const s = pk.includes(id) ? pk.filter((x) => x !== id) : pk.length < need ? pk.concat(id) : need === 1 ? [id] : pk; blip(pk.includes(id) ? 500 : 880); RB.renderPick(s); }));
    el.querySelectorAll('[data-ban]').forEach((b) => (b.onclick = () => { if (!R.tok.banish) return; const id = b.dataset.ban; if (!b.classList.contains('arm')) { el.querySelectorAll('[data-ban]').forEach((x) => x.classList.remove('arm')); b.classList.add('arm'); return; } R.tok.banish--; R.roster = R.roster.filter((x) => x !== id); AU.sting(0.15); X.save(); RB.renderPick(pk); }));
    el.querySelector('[data-a="quit"]').onclick = () => E.quit();
    const rr = el.querySelector('[data-a="reroll"]'); if (rr) rr.onclick = () => { R.tok.reroll--; R.offer = null; AU.tone({ freq: 300, slide: 900, dur: 0.25, gain: 0.06, type: 'triangle' }); E.pick(); };
    el.querySelector('[data-a="go"]').onclick = () => { if (pk.length < need) return; R.roster = R.roster.concat(pk); R.offer = null; R.need = null; R.picked1 = true; X.save(); E.night(); };
  };

  /* ---------------------------------------------------------------- round 10: the doorcase */
  RB.doorcase = () => {
    const R = E.run; E.phase = 'rbcase'; G.state = 'endless'; X.hideAll(); ['#win', '#death', '#hud', '#monitor'].forEach((q) => (q$(q).hidden = true)); E.music(false); AU.stopAll();
    const el = ov('rbCase');
    el.innerHTML = `<div class="rbcScene"><svg viewBox="0 0 800 500" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
        <radialGradient id="rcL" cx=".5" cy=".62" r=".55"><stop offset="0" stop-color="#fffdf0" stop-opacity=".55"/><stop offset=".35" stop-color="#fff6d0" stop-opacity=".16"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
        <linearGradient id="rcF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#14120a"/><stop offset="1" stop-color="#3a3218"/></linearGradient>
        <linearGradient id="rcW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#050504"/><stop offset="1" stop-color="#1a170c"/></linearGradient>
        <linearGradient id="rcFr" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#3a2e1a"/><stop offset=".45" stop-color="#8a7448"/><stop offset=".55" stop-color="#a88c58"/><stop offset="1" stop-color="#2a2010"/></linearGradient>
        <linearGradient id="rcO" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#fff4d0"/></linearGradient>
        <linearGradient id="rcB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff8e0" stop-opacity=".5"/><stop offset="1" stop-color="#fff8e0" stop-opacity="0"/></linearGradient></defs>
      <rect width="800" height="500" fill="url(#rcW)"/><rect y="330" width="800" height="170" fill="url(#rcF)"/>
      ${[...Array(18)].map((_, i) => `<path d="M${400 + (i - 9) * 90} 500L400 330" stroke="#000" stroke-width="1" opacity=".25"/>`).join('')}
      <path d="M330 470L470 470L430 330L370 330Z" fill="url(#rcB)" class="rbcBeam"/>
      <rect width="800" height="500" fill="url(#rcL)" class="rbcGlow"/>
      <g transform="translate(400 330)">
        <path d="M-78 0V-218Q-78 -262 0 -270Q78 -262 78 -218V0" fill="none" stroke="url(#rcFr)" stroke-width="20"/>
        <path d="M-60 0V-210Q-60 -246 0 -252Q60 -246 60 -210V0Z" fill="url(#rcO)" class="rbcOpen"/>
        <path d="M-90 -230Q0 -300 90 -230" fill="none" stroke="#6a5634" stroke-width="5"/>
        <circle cx="0" cy="-276" r="10" fill="#a88c58" stroke="#3a2e1a" stroke-width="3"/><path d="M0 -284v16M-8 -276h16" stroke="#3a2e1a" stroke-width="2.4"/>
        ${[-1, 1].map((s) => `<g transform="translate(${s * 78} 0)"><rect x="-14" y="-12" width="28" height="12" fill="#5a4626"/><rect x="-12" y="-232" width="24" height="12" fill="#5a4626"/>${[...Array(9)].map((_, k) => `<path d="M-6 ${-30 - k * 22}h12" stroke="#3a2e1a" stroke-width="2"/>`).join('')}</g>`).join('')}
        <ellipse cx="0" cy="6" rx="120" ry="12" fill="#fff8d8" opacity=".25"/>
      </g>
      ${[...Array(26)].map((_, i) => `<circle class="rbcMote" cx="${300 + ((i * 53) % 200)}" cy="${120 + ((i * 97) % 220)}" r="${1 + (i % 3) * 0.6}" fill="#fff8d8" style="animation-delay:${(i * 0.37) % 6}s"/>`).join('')}
      </svg></div>
      <div class="rbcTx"><div class="k">ROCK BOTTOM · ROUND 10</div><h2>A DOORCASE</h2><p>No shop. No doors to choose from. Just a frame standing on its own in the dark, with nothing behind it but light.</p><button type="button" class="begin" data-a="in">STEP THROUGH ►</button></div>`;
    AU.tone({ freq: 55, dur: 6, gain: 0.05, type: 'sine' }); AU.tone({ freq: 82.4, dur: 6, gain: 0.03, type: 'sine', delay: 0.5 });
    el.querySelector('[data-a="in"]').onclick = enter;
    FADE.to(0, 1.6);
    async function enter() {
      if (E.phase !== 'rbcase') return; E.phase = 'rbcase2'; AU.whine(0.06); AU.play('rb_tele', { gain: 0.6 });
      const w = document.createElement('div'); w.id = 'rbWhite'; document.body.appendChild(w); void w.offsetWidth; w.classList.add('on');
      await wait(1.5);
      FADE.set(1); w.remove(); el.hidden = true; AU.stopAll();
      await wait(2.2);
      RB.wake();
    }
  };
  addEventListener('keydown', (ev) => { if (E.on && E.phase === 'rbcase' && (ev.key === 'Enter' || ev.key === ' ')) { const b = q$('#rbCase [data-a="in"]'); if (b) { b.click(); ev.preventDefault(); } } }, true);

  /* ---------------------------------------------------------------- waking up outside Halvard Lab 4 */
  const sceneSvg = () => `<svg viewBox="0 0 960 540" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <linearGradient id="wkS" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a5a8e"/><stop offset=".45" stop-color="#9ab0c8"/><stop offset=".72" stop-color="#f6c89a"/><stop offset="1" stop-color="#ffe2b0"/></linearGradient>
      <radialGradient id="wkSun" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fffbe8"/><stop offset=".3" stop-color="#ffe8a8" stop-opacity=".85"/><stop offset="1" stop-color="#ffb870" stop-opacity="0"/></radialGradient>
      <linearGradient id="wkB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a8a49a"/><stop offset="1" stop-color="#6e6a62"/></linearGradient>
      <linearGradient id="wkB2" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5e5a52"/><stop offset="1" stop-color="#8a867c"/></linearGradient>
      <linearGradient id="wkG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8a3a"/><stop offset="1" stop-color="#2e4a1a"/></linearGradient>
      <linearGradient id="wkWin" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe8b0"/><stop offset="1" stop-color="#c89a5a"/></linearGradient>
      <linearGradient id="wkR" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a4a4e"/><stop offset="1" stop-color="#2a2a2e"/></linearGradient></defs>
    <rect width="960" height="540" fill="url(#wkS)"/>
    <circle cx="720" cy="300" r="160" fill="url(#wkSun)" class="wkSun"/>
    <g opacity=".55" fill="#fff">${[[120, 90, 1], [380, 60, 0.8], [600, 120, 1.2], [860, 80, 0.9]].map(([x, y, s]) => `<g class="wkCloud" transform="translate(${x} ${y}) scale(${s})"><ellipse cx="0" cy="0" rx="60" ry="14"/><ellipse cx="-30" cy="-6" rx="30" ry="14"/><ellipse cx="22" cy="-10" rx="34" ry="16"/></g>`).join('')}</g>
    <path d="M0 330Q80 300 160 318T340 306T520 316T700 300T960 316V360H0Z" fill="#4a5a4a" opacity=".7"/>
    ${[...Array(28)].map((_, i) => { const x = i * 36 - 10, h = 34 + ((i * 37) % 30); return `<path d="M${x} 352L${x + 14} ${352 - h}L${x + 28} 352Z" fill="#2e3e2e" opacity=".85"/>`; }).join('')}
    <g transform="translate(250 150)">
      <rect x="-10" y="40" width="470" height="170" fill="url(#wkB)"/><rect x="-10" y="40" width="470" height="14" fill="#7a766c"/><rect x="-18" y="30" width="486" height="14" fill="#8e8a80"/>
      <rect x="160" y="-10" width="150" height="54" fill="url(#wkB2)"/><rect x="152" y="-18" width="166" height="12" fill="#9a968c"/>
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<rect x="${12 + k * 56}" y="70" width="36" height="46" fill="${k === 2 || k === 5 ? 'url(#wkWin)' : '#3a4a5a'}" stroke="#4a463e" stroke-width="3"/><path d="M${30 + k * 56} 70v46" stroke="#4a463e" stroke-width="2"/>`).join('')}
      ${[0, 1, 2, 3, 4, 5, 6, 7].map((k) => `<rect x="${12 + k * 56}" y="134" width="36" height="40" fill="#3a4a5a" stroke="#4a463e" stroke-width="3"/>`).join('')}
      <rect x="196" y="140" width="58" height="70" fill="#2a2a2e"/><rect x="200" y="144" width="24" height="66" fill="#4a5a6a"/><rect x="226" y="144" width="24" height="66" fill="#4a5a6a"/><path d="M190 136h70v6h-70z" fill="#6a665c"/>
      <rect x="150" y="2" width="170" height="26" fill="#ece6d4" stroke="#5a5648" stroke-width="2"/><text x="235" y="14" font-size="9.5" text-anchor="middle" fill="#2a2a2a" font-family="Georgia,serif" font-weight="bold" letter-spacing="1">HALVARD INSTITUTE</text><text x="235" y="24" font-size="6.5" text-anchor="middle" fill="#3a3a3a" font-family="Georgia,serif" letter-spacing="2">OF APPLIED PHYSICS · LAB 4</text>
      <path d="M380 40V-34" stroke="#5a5650" stroke-width="3"/><path d="M380 -34l28 8-28 8z" fill="#c8302a" class="wkFlag"/>
    </g>
    <rect x="0" y="360" width="960" height="70" fill="url(#wkR)"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8].map((k) => `<rect x="${40 + k * 110}" y="393" width="56" height="5" fill="#e8d878" opacity=".8"/>`).join('')}
    <g transform="translate(150 360)"><path d="M0 0V-120" stroke="#3a3a3e" stroke-width="5"/><path d="M0 -120q20 -4 30 6" stroke="#3a3a3e" stroke-width="4" fill="none"/><rect x="24" y="-118" width="18" height="8" rx="2" fill="#5a5a5e"/></g>
    <g transform="translate(830 360)"><path d="M0 0V-120" stroke="#3a3a3e" stroke-width="5"/><path d="M0 -120q-20 -4 -30 6" stroke="#3a3a3e" stroke-width="4" fill="none"/><rect x="-42" y="-118" width="18" height="8" rx="2" fill="#5a5a5e"/></g>
    <path d="M0 420Q240 404 480 418T960 412V540H0Z" fill="url(#wkG)"/>
    ${[...Array(90)].map((_, i) => { const x = (i * 10.7) % 960, y = 440 + ((i * 29) % 100), h = 14 + ((i * 13) % 22), lean = ((i * 7) % 9) - 4; return `<path d="M${x.toFixed(1)} ${y}q${lean} ${-h / 2} ${lean * 1.6} ${-h}" stroke="${i % 3 ? '#4a6a22' : '#7a9a3a'}" stroke-width="2.4" fill="none" stroke-linecap="round" class="wkBlade" style="animation-delay:${(i * 0.13) % 3}s"/>`; }).join('')}
    <g transform="translate(560 486) rotate(-12)"><rect width="38" height="26" rx="3" fill="#f4f0e2" stroke="#8a8670"/><rect x="3" y="4" width="13" height="15" fill="#9aa4b4"/><path d="M19 7h15M19 12h15M19 17h10" stroke="#6a6a5a" stroke-width="1.6"/><rect width="38" height="5" rx="2" fill="#2a52a8"/></g>
    <g transform="translate(300 500) rotate(18)"><rect width="46" height="13" rx="4" fill="#3a3a40"/><rect x="-6" y="-2" width="10" height="17" rx="3" fill="#5a5a62"/></g>
    ${[[420, 250], [470, 236], [690, 200]].map(([x, y], i) => `<path class="wkBird" style="animation-delay:${i * 0.7}s" d="M${x} ${y}q6 -6 12 0q6 -6 12 0" stroke="#2a2a30" stroke-width="2" fill="none"/>`).join('')}
  </svg>`;
  RB.wake = async () => {
    const R = E.run; E.phase = 'rbwake'; const el = ov('rbWake');
    const st = RB.bump('ends'); RB.checkUnlocks(); const by = st.endBy || {}; by[R.char] = (by[R.char] || 0) + 1; const s2 = RB.stats(); s2.endBy = by; U.store.set('rbStats', s2);
    if (typeof ACH !== 'undefined') { ACH.give('rbbottom'); if (R.diff === 'vhard' || R.diff === 'extreme') ACH.give('rbhard'); }
    const names = R.roster.map((id) => esc((RB.DEF[id] || ENT.find((x) => x.id === id) || {}).name || id)).join(' · ');
    const nu = RB.fresh.splice(0).map((id) => RB.CHBY[id].n.toUpperCase());
    el.innerHTML = `<div class="wkScene">${sceneSvg()}</div><div class="wkLid t"></div><div class="wkLid b"></div>
      <div class="wkTx"><p class="l1">You wake up on the grass.</p><p class="l2">It's morning. Birds. Cold dew on your face. The hum is gone.</p><p class="l3">Behind you, Halvard Lab 4 looks exactly the way you left it.</p></div>
      <div class="wkCard"><div class="k">ROCK BOTTOM · COMPLETE</div><h2>YOU MADE IT OUT</h2>
        <div class="wkSt"><span><b>9</b>NIGHTS</span><span><b>${R.roster.length}</b>ENTITIES</span><span><b>$${R.earned || 0}</b>EARNED</span><span><b>${DIFF[R.diff].n}</b>${esc(RB.CHBY[R.char].n.toUpperCase())}</span></div>
        <p class="wkR">${names}</p>${nu.length ? `<p class="wkU">${nu.length > 1 ? 'NEW RESEARCHERS' : 'NEW RESEARCHER'}: ${esc(nu.join(', '))}</p>` : ''}
        <div class="ebtns"><button type="button" class="btn" data-a="end">END RUN</button><button type="button" class="begin" data-a="more">CONTINUE ENDLESSLY ►</button></div>
        <p class="wkN">Continue and the run keeps going from round 10, with shops, doors and new entities every night, for as long as you last.</p></div>`;
    el.classList.remove('show'); void el.offsetWidth; el.classList.add('show');
    FADE.to(0, 3.2);
    [0, 0.6, 1.4].forEach((d, i) => AU.tone({ freq: [523, 659, 784][i], dur: 2.2, gain: 0.03, type: 'sine', delay: 2 + d }));
    for (let i = 0; i < 5; i++) AU.tone({ freq: U.rand(2600, 3600), slide: U.rand(2800, 4200), dur: 0.12, gain: 0.015, type: 'sine', delay: 3 + i * 0.5 + Math.random() * 0.3 });
    el.querySelector('[data-a="end"]').onclick = () => { U.store.set('rbRun', null); AU.init(); FADE.to(1, 0.6).then(() => { el.hidden = true; E.quit(); }); };
    el.querySelector('[data-a="more"]').onclick = () => { R.endless = true; R.at = 'shops'; X.save(); AU.init(); FADE.to(1, 0.6).then(() => { el.hidden = true; if (E.on) E.shops(); }); };
  };
})();

/* ---------------------------------------------------------------- Rock Bottom styles */
(() => {
  const css = document.createElement('style');
  css.textContent = `
#rbScr{background:radial-gradient(120% 90% at 100% 0%,#1c1408 0,#0a0806 55%,#050403 100%);padding:18px max(16px,env(safe-area-inset-left,0px)) 24px}
#rbScr .ehd h2{letter-spacing:3px}
#rbScr .rbst{display:flex;gap:16px;flex-wrap:wrap;justify-content:flex-end;min-width:0}@media (max-width:640px){#rbScr .ehd{flex-wrap:wrap}#rbScr .rbst{gap:10px;justify-content:flex-start;width:100%}#rbScr .rbst span{align-items:flex-start}#rbScr .rbst b{font-size:20px}}#rbScr .rbst span{display:flex;flex-direction:column;align-items:flex-end;font:var(--lbl);font-size:10px;letter-spacing:.14em;color:var(--muted)}#rbScr .rbst b{font-family:var(--osd);font-weight:400;font-size:26px;line-height:1;color:var(--acc,#ffd84a)}
.rbMain{max-width:1240px;margin:14px auto 0;display:grid;grid-template-columns:minmax(0,1fr) 340px;gap:16px;align-items:start}
.rbChars{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:8px}
.rbc{position:relative;display:flex;flex-direction:column;align-items:stretch;padding:0 0 8px;background:linear-gradient(180deg,#221a0c,#0e0b06);border:1px solid #3a3020;color:var(--text);font-family:inherit;cursor:pointer;transition:transform .12s,border-color .12s;animation:rise .35s ease-out both}
.rbc:hover,.rbc:focus-visible{transform:translateY(-2px);border-color:#c8a040;outline:none}.rbc.on{border-color:#ffd84a;box-shadow:0 0 0 2px #ffd84a inset,0 6px 22px rgba(255,216,74,.18)}
.rbc .rbp{position:relative;height:118px;overflow:hidden;background:radial-gradient(90% 80% at 50% 30%,#3a2e16,#120e06);display:flex;align-items:flex-end;justify-content:center}
.rbc .rbp svg{width:100%;height:auto;display:block;transform:translateY(6%)}
.rbc .rbn{font-size:16px;line-height:1.05;padding:6px 6px 0;text-align:center;letter-spacing:.5px}
.rbc .rbu{font-family:var(--doc);font-size:10.5px;line-height:1.3;padding:3px 6px 0;text-align:center;color:#a89a7a}
.rbc.lock .rbp svg{filter:brightness(0) opacity(.75)}.rbc.lock .rbn{color:#7a6e58}.rbc .q{position:absolute;inset:0;display:grid;place-items:center;font-size:48px;color:#5a4e38;font-weight:400}
.rbc:hover .rbHead{animation:rbNod .6s ease-in-out}
.rbSide{position:sticky;top:12px;background:linear-gradient(180deg,#1e170a,#0c0905);border:1px solid #4a3c22;padding:14px;display:flex;flex-direction:column;gap:6px}
.rbBig{height:220px;display:flex;align-items:flex-end;justify-content:center;background:radial-gradient(80% 70% at 50% 35%,#4a3a18,#120e06);border:1px solid #3a3020;overflow:hidden}.rbBig svg{height:236px;width:auto;transform:translateY(8px)}.rbBig.lock svg{filter:brightness(0) opacity(.7)}
.rbBig .rbHead{animation:rbBreath 4s ease-in-out infinite;transform-origin:80px 110px}.rbEyes{animation:rbEyeBlink 5s infinite;transform-origin:80px 72px}
.rbSide .rbRole{font:var(--lbl);font-size:10.5px;letter-spacing:.16em;color:#a89a7a;margin-top:6px}.rbSide h3{margin:0;font-weight:400;font-size:30px;line-height:1;color:#ffd84a}
.rbSide p{margin:0;font-family:var(--doc);font-size:13.5px;line-height:1.4;display:flex;gap:8px}.rbSide p i{font-style:normal;flex:none;width:16px;text-align:center}.rbSide .ab i{color:#7aff8a}.rbSide .dn{color:#ffb8a0}.rbSide .dn i{color:#ff6a4a}.rbSide .dn b{font-family:var(--osd);font-weight:400;color:#ffd84a;margin-left:4px}
.rbDiffL{font:var(--lbl);font-size:10.5px;letter-spacing:.16em;color:#a89a7a;margin-top:10px}
.rbDiff{display:grid;grid-template-columns:repeat(5,1fr);gap:3px}.rbd{font-family:var(--osd);font-size:13.5px;letter-spacing:.5px;padding:7px 2px;background:#16110a;color:#d8ccb0;border:1px solid #3a3020;cursor:pointer;line-height:1}
.rbd:nth-child(1).on{background:#2a6a3a;border-color:#7aff8a;color:#fff}.rbd:nth-child(2).on{background:#7a6a1a;border-color:#ffd84a;color:#fff}.rbd:nth-child(3).on{background:#8a4a14;border-color:#ffa04a;color:#fff}.rbd:nth-child(4).on{background:#8a1a1a;border-color:#ff5a4a;color:#fff}.rbd:nth-child(5).on{background:#4a0a3a;border-color:#ff4ad8;color:#fff;box-shadow:0 0 12px rgba(255,74,216,.4)}
.rbDd{font-size:12px!important;color:#c8bca0;min-height:34px}
.rbGo{display:grid;grid-template-columns:auto 1fr;gap:8px;margin-top:6px}.rbGo .begin{font-size:24px}.rbGo .begin:disabled{opacity:.4}
.rbCont{margin-top:4px;font-family:var(--osd);font-size:14px;padding:8px;background:#102a14;color:#9aff9a;border:1px solid #3a8a4a;cursor:pointer;text-align:left}
@media (max-width:880px){.rbMain{grid-template-columns:1fr}.rbSide{position:static}.rbChars{grid-template-columns:repeat(auto-fill,minmax(96px,1fr))}.rbc .rbp{height:96px}}
#rbWarn{position:absolute;inset:0;z-index:27;display:grid;place-items:center;background:rgba(0,0,0,.72);backdrop-filter:blur(3px);animation:fadeIn .25s ease-out}
.rbwBox{width:min(460px,92vw);background:linear-gradient(180deg,#2a1a08,#120a04);border:2px solid #c8a040;padding:20px 22px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.7);animation:rise .3s ease-out}
.rbwIco{width:48px;height:48px;margin:0 auto 6px;border-radius:50%;border:3px solid #ffd84a;color:#ffd84a;font-size:34px;line-height:40px;font-family:var(--osd)}
.rbwBox h3{margin:0;font-weight:400;font-size:28px;letter-spacing:3px;color:#ffd84a}.rbwBox p{font-family:var(--doc);font-size:14px;line-height:1.45;color:#eee4cc}
.rbwEnd{display:flex;justify-content:center;align-items:center;gap:6px;font-size:22px;color:#6a5a3a;margin:6px 0 14px}.rbwEnd .on{color:#ffd84a}.rbwEnd em{font-style:normal;font-size:14px;letter-spacing:2px;margin-left:8px;color:#c8bca0}
.rbwBtns{display:flex;gap:10px;justify-content:center}.rbwBtns .begin{font-size:20px}
/* doors */
#rbDoors{background:radial-gradient(120% 90% at 50% 0%,#241c0c 0,#0b0906 60%);padding:18px max(16px,env(safe-area-inset-left,0px)) 24px}
.rbDoors{max-width:1100px;margin:14px auto 0;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}.rbDoors.n4{grid-template-columns:repeat(4,minmax(0,1fr))}
.rbdr{position:relative;display:flex;flex-direction:column;padding:0;background:#120e08;border:1px solid #3a3020;color:var(--text);font-family:inherit;cursor:pointer;animation:rise .4s ease-out both;transition:transform .15s,border-color .15s,box-shadow .15s}
.rbdr:nth-child(2){animation-delay:.08s}.rbdr:nth-child(3){animation-delay:.16s}.rbdr:nth-child(4){animation-delay:.24s}
.rbdr:hover,.rbdr:focus-visible{transform:translateY(-4px);border-color:var(--g);box-shadow:0 10px 30px -8px var(--g);outline:none}
.rbdr svg{display:block;width:100%;height:auto}.rbdr .rbLeaf{transform-origin:44px 150px;transition:transform .9s cubic-bezier(.3,.1,.2,1)}.rbdr:hover .rbLeaf{transform:perspective(600px) rotateY(-9deg)}
.rbdr.open .rbLeaf{transform:perspective(600px) rotateY(-78deg)}.rbdr.open{border-color:var(--g);box-shadow:0 0 40px var(--g)}.rbDoors.chosen .rbdr:not(.open){opacity:.25;filter:grayscale(1);transition:opacity .5s}
.rbGlowP{animation:rbGlow 2.4s ease-in-out infinite}
.rbdt{padding:10px 12px 12px;display:flex;flex-direction:column;gap:4px;border-top:3px solid var(--a);text-align:left;min-height:96px}.rbdt b{font-weight:400;font-size:22px;letter-spacing:1px;color:var(--g)}
.rbdt .rbPay{font-style:normal;font-family:var(--osd);font-size:19px;letter-spacing:1px;color:#ffe27a;display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin:0 0 2px}.rbdt .rbPay i{font-style:normal;font-size:13px;letter-spacing:2px;padding:1px 7px;border:1px solid currentColor;border-radius:3px}.rbdt .rbPay small{font-size:12px;color:#a89a7a;letter-spacing:.5px}
.rbdt .t-safe i{color:#8ad8ff}.rbdt .t-fair i{color:#e8dcb0}.rbdt .t-risky i{color:#ff8a6a;background:rgba(255,80,40,.12)}
#endPick .rbDm .py{color:#ffe27a;letter-spacing:1px}
.rbdt span{font-family:var(--osd);font-size:16px;letter-spacing:.5px}.rbdt .gd{color:#8aff8a}.rbdt .bd{color:#ff8a7a}.rbdt .pl{font-family:var(--doc);font-size:13px;color:#a89a7a}.rbdt .hid{font-size:26px;letter-spacing:8px;color:#c8bca0}
.rbdr kbd{position:absolute;left:8px;top:8px;font-family:var(--osd);font-size:16px;background:rgba(0,0,0,.6);color:#fff;border:1px solid rgba(255,255,255,.4);padding:0 6px}
.rbNote{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);background:rgba(0,0,0,.8);border:1px solid var(--g);color:#fff;font-size:18px;padding:4px 10px;white-space:nowrap;animation:rise .3s ease-out}
@media (max-width:820px){.rbDoors,.rbDoors.n4{grid-template-columns:repeat(2,minmax(0,1fr))}}
/* lineup */
#endPick .rbDm{max-width:1180px;margin:6px auto 0;display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-family:var(--osd);font-size:15px}#endPick .rbDm b{font-weight:400;color:#ffd84a;letter-spacing:1px}#endPick .rbDm .gd{color:#8aff8a}#endPick .rbDm .bd{color:#ff8a7a}
#endPick .rbGrid{max-width:calc(var(--c) * 236px);margin:12px auto 0;display:grid;grid-template-columns:repeat(var(--c),minmax(0,1fr));gap:10px}
#endPick .rbGrid .epc.rbl{display:flex;flex-direction:column;text-align:left;padding:0;min-height:0;background:linear-gradient(180deg,#1c1509,#0c0905);border:1px solid #3a3020;color:var(--text);font-family:inherit;cursor:pointer;animation:rise .35s ease-out both;transition:transform .12s,border-color .12s;position:relative;width:auto}
#endPick .rbGrid .epc.rbl:hover,#endPick .rbGrid .epc.rbl:focus-visible{transform:translateY(-3px);border-color:#c8a040;outline:none}#endPick .rbGrid .epc.rbl.on{border-color:#ffd84a;box-shadow:0 0 0 2px #ffd84a inset,0 8px 24px rgba(255,216,74,.2)}
#endPick .rbli{position:relative;aspect-ratio:1/1;overflow:hidden;background:#0f0d07}#endPick .rbli img{width:100%;height:100%;object-fit:cover;display:block;transition:transform .3s}#endPick .rbl:hover .rbli img{transform:scale(1.05)}
#endPick .rbli .ai{position:absolute;left:6px;bottom:6px;font-size:14px;background:rgba(0,0,0,.7);padding:0 6px;color:#ffd84a}#endPick .rbli .ck{position:absolute;right:6px;top:6px;width:28px;height:28px;border-radius:50%;background:#ffd84a;color:#111;display:grid;place-items:center;font-style:normal;font-size:18px}
#endPick .rbl .nm{font-size:20px;line-height:1.05;padding:8px 10px 0;color:#ffe8a0}#endPick .rbl .wh{font:var(--lbl);font-size:10px;letter-spacing:.14em;color:var(--muted);padding:2px 10px 0;text-transform:uppercase}
#endPick .rbl .ds{font-family:var(--doc);font-size:12.5px;line-height:1.38;padding:5px 10px 0;flex:1}#endPick .rbl .rf{font-family:var(--doc);font-size:10px;opacity:.5;padding:6px 10px 9px}
@media (max-width:760px){#endPick .rbGrid{grid-template-columns:repeat(var(--cs),minmax(0,1fr))}}
/* the doorcase */
#rbCase{background:#000;padding:0;display:flex;align-items:flex-end;justify-content:center}#rbCase .rbcScene{position:absolute;inset:0}#rbCase .rbcScene svg{width:100%;height:100%}
.rbcGlow{animation:rbGlow 4s ease-in-out infinite}.rbcOpen{animation:rbBreathL 3s ease-in-out infinite}.rbcBeam{animation:rbGlow 3s ease-in-out infinite}.rbcMote{animation:rbMote 6s linear infinite}
.rbcTx{position:relative;z-index:1;text-align:center;max-width:560px;margin-bottom:6vh;padding:0 16px;animation:fadeIn 2.5s ease-out both;animation-delay:1s}.rbcTx .k{display:inline-block;color:#1a1408;background:rgba(255,232,160,.92);padding:3px 10px;letter-spacing:4px;text-shadow:none}.rbcTx h2{margin:4px 0;font-weight:400;font-size:44px;letter-spacing:8px;color:#fff8e0;text-shadow:0 0 22px rgba(255,248,224,.5)}.rbcTx p{font-family:var(--doc);font-size:15px;line-height:1.5;color:#d8ccb0}.rbcTx .begin{font-size:24px;margin-top:6px}
#rbWhite{position:fixed;inset:0;z-index:2147483600;background:#fff;opacity:0;pointer-events:none;transition:opacity 1.3s ease-in}#rbWhite.on{opacity:1;pointer-events:auto}
/* waking up */
#rbWake{background:#000;padding:0;overflow:hidden}#rbWake .wkScene{position:absolute;inset:0}#rbWake .wkScene svg{width:100%;height:100%}
#rbWake.show .wkScene{animation:wkFocus 6s ease-out both}
.wkLid{position:absolute;left:-10%;right:-10%;height:52%;background:#000;z-index:2;pointer-events:none}.wkLid.t{top:0;border-radius:0 0 50% 50%/0 0 30% 30%}.wkLid.b{bottom:0;border-radius:50% 50% 0 0/30% 30% 0 0}
#rbWake.show .wkLid.t{animation:wkLidT 4.6s ease-in-out both}#rbWake.show .wkLid.b{animation:wkLidB 4.6s ease-in-out both}
.wkTx{position:absolute;left:0;right:0;top:9%;z-index:3;text-align:center;color:#fff;text-shadow:0 2px 10px rgba(0,0,0,.7);font-family:var(--doc);font-size:clamp(15px,2.2vw,22px);line-height:1.5;pointer-events:none}
.wkTx p{margin:0 auto;opacity:0;width:fit-content;max-width:92%;padding:2px 12px;border-radius:4px;background:rgba(10,14,20,.42);text-shadow:0 1px 3px #000,0 2px 12px rgba(0,0,0,.85)}#rbWake.show .wkTx .l1{animation:wkLine 7s ease both 3.4s}#rbWake.show .wkTx .l2{animation:wkLine 7s ease both 5.2s}#rbWake.show .wkTx .l3{animation:wkLine 7s ease both 7s}
.wkCard{position:absolute;left:50%;bottom:5%;transform:translateX(-50%);z-index:4;width:min(640px,94vw);background:rgba(14,12,8,.86);border:1px solid #c8a040;padding:14px 18px;text-align:center;backdrop-filter:blur(4px);opacity:0}
#rbWake.show .wkCard{animation:wkCard .8s ease-out both 9.5s}
.wkCard h2{margin:2px 0 8px;font-weight:400;font-size:34px;letter-spacing:4px;color:#ffd84a}.wkSt{display:flex;justify-content:center;gap:18px;flex-wrap:wrap}.wkSt span{display:flex;flex-direction:column;font:var(--lbl);font-size:10px;letter-spacing:.14em;color:var(--muted)}.wkSt b{font-family:var(--osd);font-weight:400;font-size:24px;color:#fff;letter-spacing:1px}
.wkR{font-family:var(--doc);font-size:11.5px;opacity:.65;margin:8px 0}.wkU{color:#8aff8a;font-size:16px;margin:4px 0}.wkN{font-family:var(--doc);font-size:11.5px;opacity:.6;margin:8px 0 0}.wkCard .ebtns{justify-content:center}
.wkSun{animation:rbGlow 6s ease-in-out infinite}.wkCloud{animation:wkDrift 40s linear infinite alternate}.wkBlade{transform-box:fill-box;transform-origin:50% 100%;animation:wkSway 3s ease-in-out infinite alternate}.wkFlag{transform-box:fill-box;transform-origin:0 50%;animation:wkFlag 1.4s ease-in-out infinite alternate}.wkBird{animation:wkBird 9s linear infinite}
/* in-game */
.rbAbil em.tn{display:flex;flex-direction:column;align-items:flex-end;gap:2px;font-style:normal;font-size:12px;letter-spacing:1px;background:rgba(0,0,0,.5);padding:4px 8px;border:1px solid rgba(255,255,255,.18);max-width:260px;text-align:right}.rbAbil em.tn b{font-size:11px;letter-spacing:3px;opacity:.6;font-weight:normal}.rbAbil em.tn i{font-style:normal}.rbAbil em.tn .gd{color:#9fe8a0}.rbAbil em.tn .bd{color:#ff9a8a}
.rbAbil{right:2%;bottom:13%;display:flex;flex-direction:column;gap:4px;align-items:flex-end;pointer-events:none!important}.rbAbil span{font-size:14px;letter-spacing:1px;background:rgba(0,0,0,.55);padding:2px 8px;border:1px solid rgba(255,216,74,.5);color:#ffe8a0}.rbAbil span.cd{opacity:.5}.rbAbil kbd{font-family:inherit;background:#ffd84a;color:#111;padding:0 5px;margin-right:6px}
.rbFlashFx{position:fixed;inset:0;z-index:40;background:#fff;pointer-events:none;animation:rbFlashA .7s ease-out forwards}
@keyframes rbFlashA{0%{opacity:.95}100%{opacity:0}}
@keyframes rbNod{50%{transform:translateY(2px) rotate(2deg)}}@keyframes rbBreath{50%{transform:translateY(1.5px)}}@keyframes rbEyeBlink{0%,93%,100%{transform:scaleY(1)}95%{transform:scaleY(.08)}}
@keyframes rbGlow{0%,100%{opacity:.75}50%{opacity:1}}@keyframes rbBreathL{50%{opacity:.88}}@keyframes rbMote{0%{transform:translateY(0);opacity:0}20%{opacity:.9}100%{transform:translateY(-120px);opacity:0}}
@keyframes wkFocus{0%{filter:blur(14px) brightness(.5) saturate(.4)}60%{filter:blur(3px) brightness(.9)}100%{filter:none}}
@keyframes wkLidT{0%{transform:translateY(0)}20%{transform:translateY(-55%)}28%{transform:translateY(-8%)}40%{transform:translateY(-70%)}52%{transform:translateY(-30%)}100%{transform:translateY(-105%)}}
@keyframes wkLidB{0%{transform:translateY(0)}20%{transform:translateY(55%)}28%{transform:translateY(8%)}40%{transform:translateY(70%)}52%{transform:translateY(30%)}100%{transform:translateY(105%)}}
@keyframes wkLine{0%{opacity:0;transform:translateY(6px)}15%,70%{opacity:1;transform:none}100%{opacity:0}}@keyframes wkCard{from{opacity:0;transform:translate(-50%,12px)}to{opacity:1;transform:translate(-50%,0)}}
@keyframes wkDrift{to{transform:translateX(60px)}}@keyframes wkSway{to{transform:rotate(6deg)}}@keyframes wkFlag{to{transform:scaleX(.8) skewY(4deg)}}@keyframes wkBird{0%{transform:translate(0,0)}100%{transform:translate(-520px,-60px)}}
@media (prefers-reduced-motion:reduce){#rbWake.show .wkScene,#rbWake.show .wkLid{animation-duration:.01s}.wkBlade,.wkCloud,.wkBird,.rbcMote{animation:none}}
`;
  document.head.appendChild(css);
})();

/* ---------------------------------------------------------------- shop screens in a Rock Bottom run say so */
(() => {
  const S = ESHOP, E = ENDLESS;
  const relabel = () => { if (!E.run || !E.run.rb) return; document.querySelectorAll('#endShops .ehd .k, #endShop .ehd .k, #endShop .k').forEach((k) => { if (/^ENDLESS/.test(k.textContent)) k.textContent = k.textContent.replace(/^ENDLESS/, 'ROCK BOTTOM'); if (!/♥/.test(k.textContent)) k.textContent += ' · ♥ ' + RB.livesOf(E.run) + '/' + RB.maxLives(E.run); }); const R = E.run, nx = q$('#endShop .nx'); if (nx) { const nn = (R.round === 1 && !R.picked1 ? 4 : Math.max(1, Math.floor((R.acc || 0) + RB.DIFF[R.diff].rate + 1e-6))) + (R.char === 'noclipper' ? 1 : 0); nx.textContent = 'NEXT ROUND · AI ' + RB.aiNow(R) + ' · +' + nn + (nn === 1 ? ' ENTITY' : ' ENTITIES') + ' · ' + R.roster.length + ' ON ROSTER · THEN THE DOORS'; } const h = q$('#endShops .ehd h2'); if (h && h.textContent === 'FOUR DOORS OPEN') h.textContent = 'FOUR SHOPS NEARBY'; const p = q$('#endShops .sub'); if (p && /^The Backrooms shifted/.test(p.textContent)) p.firstChild.textContent = 'Further down, the shops get stranger. Four are within reach before the doors. You only have time for one. '; };
  ['renderDoors'].forEach((f) => { const o = S[f]; if (o) S[f] = function () { const r = o.apply(this, arguments); relabel(); return r; }; });
  const rs = E.renderShop; if (rs) E.renderShop = function () { const r = rs.apply(this, arguments); relabel(); return r; };
})();

/* ---------------------------------------------------------------- Sunky's card in the lineup uses his real picture (he is a sticker on your screen, not a 3D model) */
(() => {
  let sp = null; const img = new Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = c.height = 192; const g = c.getContext('2d');
    const gr = g.createRadialGradient(96, 84, 8, 96, 96, 136); gr.addColorStop(0, '#34508a'); gr.addColorStop(1, '#06070e'); g.fillStyle = gr; g.fillRect(0, 0, 192, 192);
    const k = Math.min(176 / img.width, 206 / img.height), w = img.width * k, h = img.height * k;
    g.save(); g.translate(96, 0); g.scale(-1, 1); g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 12; g.drawImage(img, -w / 2, 192 - h + 14, w, h); g.restore();
    sp = c.toDataURL('image/jpeg', 0.9); portraits.sunky = sp;
  };
  img.src = 'rb/sunky.png';
  const em = ensureModels; ensureModels = function () { return em.apply(this, arguments).then((r) => { if (sp) portraits.sunky = sp; return r; }); };
})();

// Guard Gas Mask — shared by the campaign and Rock Bottom.
(() => {
  const id = 'guardgas';
  const item = CONS[id] = {
    n: 'Guard Gas Mask', p: 280,
    d: 'Breaks halfway through a jumpscare to save you. Grants 3 seconds of immunity. Single use.'
  };
  CONFAM[id] = ['#378276', '#082523'];
  const mask = '<svg viewBox="0 0 32 32" aria-hidden="true">' +
    '<g stroke="#061719" stroke-width="1.5" stroke-linejoin="round">' +
    '<path fill="#89b5a0" d="M4 16V9Q5 2 16 2T28 9V16L21 27H11Z"/>' +
    '<path fill="#30504b" d="M4 11L16 8L28 11L24 20L16 26L8 20Z"/>' +
    '<g fill="#85ffeb"><circle cx="10" cy="12" r="4.5"/><circle cx="22" cy="12" r="4.5"/></g>' +
    '<path stroke="#fff" d="M8 12L10 10M20 12L22 10"/>' +
    '<path fill="#ebb965" d="M1 19L7 16L11 24L5 27ZM31 19L25 16L21 24L27 27Z"/>' +
    '<circle cx="16" cy="24" r="6" fill="#c8d9cc"/><path d="M13 22H19M12 24H20M13 26H19"/></g></svg>';
  const icon = ICON;
  ICON = function (key) { return key === id ? mask : icon.apply(this, arguments); };

  // Use the existing delegated purchase handler and all campaign discounts.
  const render = SHOP.render;
  SHOP.render = function () {
    const result = render.apply(this, arguments);
    if (this.tab === 'cons') {
      const clock = document.querySelector('#shop [data-cons="clock"]')?.closest('.sc');
      if (clock && !document.querySelector('#shop [data-cons="guardgas"]')) {
        clock.insertAdjacentHTML('beforebegin', SHOPUI.card({
          icon: ITEMICON(id), name: item.n, badge: 'AUTO', desc: item.d,
          btn: SHOPUI.buy(this.price(item.p), ST.money, 'data-cons="guardgas"', { full: ST.inv.length >= INV_MAX })
        }));
      }
    }
    return result;
  };
  const drawInv = renderInv, use = useItem;
  renderInv = function () {
    drawInv.apply(this, arguments);
    (G.inv || []).forEach((key, i) => {
      if (key !== id) return;
      const slot = document.querySelector('#hInv [data-i="' + i + '"]');
      if (slot) { slot.classList.add('auto'); slot.insertAdjacentHTML('beforeend', '<em>AUTO</em>'); }
    });
  };
  useItem = function (i) {
    if (G.inv?.[i] !== id) return use.apply(this, arguments);
    if (G.state === 'playing' && !G.freeze) G.toast('GUARD GAS MASK · ACTIVATES DURING A JUMPSCARE');
  };

  let pending = null, remaining = 0, badge;
  function countdown() {
    if (!remaining) { badge?.remove(); badge = null; return; }
    if (!badge) {
      badge = document.createElement('div');
      badge.style.cssText = 'position:absolute;top:16%;left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:9px;padding:6px 14px;background:#06211ef2;border:1px solid #87ffdc;border-radius:5px;color:#abffe6;font:bold 15px monospace;letter-spacing:1px;pointer-events:none;white-space:nowrap';
      badge.innerHTML = mask + '<span></span>';
      badge.firstChild.style.width = '32px';
      $('#hud').appendChild(badge);
    }
    badge.lastChild.textContent = 'IMMUNE · ' + (Math.ceil(remaining * 10) / 10).toFixed(1) + 's';
  }
  const start = startNight;
  startNight = function () {
    pending = null; remaining = 0; countdown();
    return start.apply(this, arguments);
  };

  // The scare borrows live scene objects. Restore them before resuming play.
  function snapshot(m) {
    const parent = m.parent, pos = m.position.clone(), rot = m.quaternion.clone(), scale = m.scale.clone();
    const head = m.userData.parts?.head, size = head?.scale.clone(), glow = m.userData.emK?.value;
    return () => {
      if (m.parent !== parent) { m.parent?.remove(m); if (parent) parent.add(m); }
      m.position.copy(pos); m.quaternion.copy(rot); m.scale.copy(scale);
      if (head) head.scale.copy(size);
      if (glow != null) m.userData.emK.value = glow;
      m.updateMatrixWorld(true);
    };
  }
  const kill = G.kill;
  G.kill = function (e) {
    if (remaining > 0) return;
    if (G.state !== 'playing' || !G.inv?.includes(id) || !e?.model) return kill.apply(this, arguments);
    const pool = e.rats?.map(r => r.m) || (Array.isArray(e.pool) ? e.pool : null) || e.moths?.map(o => o.m) || [];
    const restore = [W.camera, e.model, ...pool.filter(m => m && m !== e.model).slice(0, 9)].map(snapshot);
    const fov = W.camera.fov;
    const result = kill.apply(this, arguments);
    if (G.state === 'dying' && G.js) pending = { j: G.js, e, restore, fov };
    return result;
  };
  function repel(e) {
    if (!e.st || !G.ents.includes(e)) return;
    try { e.def.cleanup?.(e); } catch (err) { console.warn(err); }
    H.move(e, null);
    for (const k of Object.keys(G.busy || {})) if (G.busy[k] === e) G.busy[k] = null;
    for (const door of [G.door.L, G.door.R]) {
      if (door.block === e) door.block = null;
      if (door.mimic === e) door.mimic = null;
    }
    e.st = {}; e.bx = null; e.haste = 0;
    try { e.def.init(e); } catch (err) { console.warn(err); }
  }
  const scare = jumpscare;
  jumpscare = function (dt, t) {
    scare.apply(this, arguments);
    // The normal death cut is 1.45 seconds after each style's impact.
    if (!pending || pending.j !== G.js || G.state !== 'dying' || G.js.t < (G.js.ti + 1.45) / 2) return;
    const { j, e, restore, fov } = pending;
    pending = null;
    const slot = G.inv.indexOf(id);
    if (slot < 0) return;
    remaining = 3;
    G.inv.splice(slot, 1);
    // A retry must not return a broken mask.
    const snap = G.inv === ST.inv ? ST.invSnap : G.inv === ENDLESS.run?.inv ? ENDLESS.invSnap : null;
    if (snap && snap !== G.inv && snap.includes(id)) snap.splice(snap.indexOf(id), 1);
    j.m.visible = false;
    j.extra.forEach(x => { x.m.visible = false; });
    MD.resetPose(j.m);
    restore.forEach(fn => fn());
    W.camera.fov = fov; W.camera.updateProjectionMatrix();
    W.flicker = 1; W.lights.fx.intensity = 0;
    G.js = G.killer = G.passT = G.passBy = null;
    G.blind = G.paralyze = G.gas = G.rash = G.seer = G.shake = 0;
    if (G.powerOut) G.poT = 0;
    G.state = 'playing';
    AU.stopAll();
    repel(e);
    G.hum = AU.loop('hum'); G.hum.set(G.powerOut ? 0 : 0.05); G.fanSnd = AU.loop('fan');
    G.breath = AU.loop('breath'); G.stat = AU.loop('static');
    AU.noise({ dur: 0.42, gain: 0.18, filter: { type: 'bandpass', freq: 1600 } });
    $('#hud').hidden = false;
    renderInv(); countdown(); G.toast('GUARD GAS MASK BROKE', 2);
  };

  // Only gameplay ticks spend protection. Let the clock and controls run.
  const tick = step;
  step = function (dt, t) {
    if (!remaining || G.state !== 'playing') return tick.apply(this, arguments);
    const awake = G.ents.filter(e => !e.sleep);
    for (const e of awake) e.sleep = true;
    const heat = G.temp, air = G.vent?.t, blackout = G.poT;
    G.temp = Math.min(heat, 99);
    if (G.vent) G.vent.t = Math.max(air, 1);
    try { return tick.apply(this, arguments); }
    finally {
      for (const e of awake) e.sleep = false;
      G.temp = Math.min(heat, G.temp);
      if (G.vent && air != null) G.vent.t = Math.max(air, G.vent.t);
      if (G.powerOut && blackout != null) G.poT = blackout;
      if (!G.pick && !G.freeze) remaining -= dt;
      if (remaining < 1e-8) remaining = 0;
      countdown();
    }
  };
})();
