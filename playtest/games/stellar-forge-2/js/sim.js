// Stellar Forge 2 — rules and saved state. No rendering in here, so balance runs work in Node.
import {WORLDS, WORLD, SYSTEMS, GATES, sysWorlds, STATION, stationPrice, TOOLS, MILES, RELICS, RELIC, RARITY, PERK, PERKS, INTRO, TROPHIES} from './data.js';
import {TIERS, TOOL_TIERS, PROJECTS, PAIRS, INVENTIONS} from './extra.js';

export const KEY = 'stellar-forge-2-save-v1';
// Distant systems start you off with every permanent bonus you own, so their machines are tougher to pay off.
const HARD = {ignis: 1, vigil: 1 / 25, ton: 1 / 1000};
// What tool and machine upgrades cost, as a multiple of one more level, and how fast tool prices climb.
const K = {kt: 60, mt: 30}, TOOL_GROW = 1.4;
const listeners = {};
export const on = (name, fn) => (listeners[name] ||= []).push(fn);
const emit = (name, data) => listeners[name]?.forEach(fn => fn(data));

const freshWorld = () => ({m: Array(8).fill(0), u: Array(8).fill(0), wp: 0, pr: 0, st: null, look: {skin: 0, ring: 0, moon: 0}, own: [], earned: 0});
const freshSys = () => ({res: 0, run: 0, tools: {}, tu: {}, inv: []});
export function fresh() {
  return {v: 1, cur: 'home', sys: {ignis: freshSys(), vigil: freshSys(), ton: freshSys()}, worlds: Object.fromEntries(WORLDS.map(w => [w.id, freshWorld()])),
    unlocked: ['home'], gates: {vigil: false, ton: false}, sparks: 0, spent: 0, rebirths: 0, perks: {}, fed: 0, relics: {}, caps: 0, pity: 0, xp: 0, level: 1,
    goals: [], intro: 0, goalsDone: 0, trophies: [], buy: '1', heat: 0,
    stats: {taps: 0, crits: 0, overs: 0, comets: 0, golds: 0, crystals: 0, miles: 0, best: 0, bought: 0, ups: 0, time: 0},
    set: {sfx: .7, music: .4, shake: true, quality: 'auto', numbers: true}, t: Date.now()};
}
export let S = fresh();
export const R = {click: 1, rate: {ignis: 0, vigil: 0, ton: 0}, machine: {}, world: {}, crit: .04, critp: 8, buffs: {}, clock: 0, cost: {}};

// ───────── small helpers
const num = (n, d = 0, max = 1e300) => Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : d;
export const perk = id => S.perks[id] || 0;
export const relicSum = k => RELICS.reduce((a, r) => r.k === k ? a + (S.relics[r.id] || 0) * r.v : a, 0);
export const sysOf = (id = S.cur) => WORLD[id].sys;
export const wallet = (sys = sysOf()) => S.sys[sys];
export const isOpen = id => S.unlocked.includes(id);
export const milesFor = n => { let k = 0; while (k < MILES.length && n >= MILES[k]) k++; return n >= 500 ? k + Math.floor((n - 500) / 50) : k; };
export const nextMile = n => MILES.find(m => m > n) || (Math.floor(n / 50) + 1) * 50;
export const prevMile = n => n >= 500 ? Math.floor(n / 50) * 50 : [...MILES].reverse().find(m => m <= n) || 0;
export const sparkRate = () => (S.rebirths >= 6 ? .075 * (1 + .5 * fedGrowth()) : .05);
export const fedGrowth = (x = S.fed) => Math.min(1, Math.log10(1 + x / 1e6) / 10);
export const sparkMult = () => 1 + S.sparks * sparkRate();
export const worldAt = w => w.at * (w.sys === 'ignis' ? 1 - .25 * perk('survey') : 1);
const buff = k => (R.buffs[k]?.until || 0) > R.clock;
export const buffLeft = k => Math.max(0, (R.buffs[k]?.until || 0) - R.clock);
export function giveBuff(k, secs) { R.buffs[k] = {until: Math.max(R.clock, R.buffs[k]?.until || 0) + secs, len: secs}; recalc(); emit('buff', k); }

// Everything that depends on purchases, recomputed after each change.
export function recalc() {
  const owned = Object.values(S.worlds).reduce((a, w) => a + w.own.length, 0);
  const all = sparkMult() * (1 + .02 * (S.level - 1)) * (1 + .01 * S.trophies.length) * (1 + relicSum('out')) * 2 ** perk('eternal') * (1 + .02 * owned) * (buff('rush') ? 7 : 1);
  const mileMult = 2 + perk('mile') * .1;
  R.all = all; R.crit = .04 + .04 * perk('crit') + relicSum('crit'); R.critp = 8 * (1 + .5 * perk('critp') + relicSum('critp'));
  R.comet = 1 + relicSum('comet'); R.rateAll = 0;
  let cross = 1;
  for (const w of WORLDS) if (w.cross && isOpen(w.id)) cross *= w.cross;
  R.cross = cross; R.inv = {}; R.clickSys = {}; R.costSys = {}; R.toolSys = {}; R.cometSys = {};
  for (const sys of Object.keys(SYSTEMS)) {
    const hard = HARD[sys]; let out = all * hard, click = all * hard, cost = 1 - .04 * perk('deals') - relicSum('cost'), tool = 1, comet = 1, total = 0;
    if (sys === 'ignis') { out *= cross; click *= cross; }
    if (sys === 'vigil') { out *= 3 ** perk('twin'); click *= 3 ** perk('twin'); }
    if (sys === 'ton') { out *= 3 ** perk('horizon'); click *= 3 ** perk('horizon'); }
    const V = {tap: 1, out: 0, crit: 0, critp: 0, over: 0, heat: 0, comet: 0, crystal: 0, cost: 0, gold: 0, share: 0}; let push = 1;
    for (const x of INVENTIONS) if (S.sys[sys].inv.includes(x.id)) { if (x.k === 'tap') V.tap *= 1 + x.v; else if (x.k === 'out') push *= 1 + x.v; else V[x.k] += x.v; }
    R.inv[sys] = V; cost -= V.cost; comet *= 1 + V.comet; let up = 0;
    for (const w of sysWorlds(sys)) {
      const s = S.worlds[w.id], p = w.perk;
      if (isOpen(w.id)) { out *= p.out || 1; click *= p.click || 1; cost *= p.cost || 1; tool *= p.tool || 1; comet *= p.comet || 1; }
      if (s.st) { up += s.st.click * .15; comet *= 1 + s.st.salvage * .2; }
    }
    for (const w of sysWorlds(sys)) {
      const s = S.worlds[w.id]; let sum = 0; const works = push * [1, 1.5, 3, 9][s.wp];
      w.machines.forEach((m, i) => {
        const p = PAIRS.findIndex(x => x[0] === i), each = m.cps * mileMult ** milesFor(s.m[i]) * 2 ** s.u[i] * (p >= 0 && s.pr >> p & 1 ? 1 + .02 * s.m[PAIRS[p][1]] : 1) * works * out * (1 + (s.st?.prod || 0) * .3) * (1 + .03 * s.own.length);
        R.machine[w.id + i] = each; sum += each * s.m[i];
      });
      R.world[w.id] = sum; total += sum;
      R.cost[w.id] = Math.max(.3, cost) * (1 - (s.st?.fab || 0) * .03);
    }
    R.rate[sys] = total;
    const T = S.sys[sys].tools; let add = 1, mult = 1, share = 0;
    for (const t of TOOLS) { const n = T[t.id] || 0; if (t.add) add += t.add * n * 2 ** (S.sys[sys].tu[t.id] || 0); if (t.mult) mult *= t.mult ** n; if (t.share) share += t.share * n; }
    R.clickSys[sys] = add * mult * click * (1 + up) * (1 + relicSum('click')) * 1.5 ** perk('hands') * V.tap + (share + V.share) * total;
    R.toolSys[sys] = tool; R.cometSys[sys] = comet;
  }
  const V = R.inv[sysOf()]; R.crit += V.crit; R.critp *= 1 + V.critp; R.click = R.clickSys[sysOf()];
}
export const overMult = () => 5 + 2.5 * perk('flare');
export const tapPower = () => R.click * (buff('over') ? overMult() : 1) * (buff('hammer') ? 20 : 1);
export const isOver = () => buff('over');

function earn(sys, n, world) {
  const w = S.sys[sys]; w.res += n; w.run += n;
  if (world) S.worlds[world].earned += n;
  if (sys === 'ignis' && w.run > S.stats.best) S.stats.best = w.run;
}
export function xp(n) {
  S.xp += n * (1 + relicSum('xp'));
  while (S.xp >= xpNeed()) { S.xp -= xpNeed(); S.level++; S.caps++; recalc(); emit('level', S.level); }
}
export const xpNeed = (l = S.level) => Math.round(45 + 30 * (l - 1) ** 1.45);

// ───────── tapping
export function tap(auto = false) {
  const crit = Math.random() < R.crit, power = tapPower() * (crit ? R.critp : 1);
  earn(sysOf(), power, S.cur);
  S.stats.taps++; if (crit) { S.stats.crits++; bump('crit'); }
  if (!auto) {
    xp(crit ? 1.5 : .35);
    if (!buff('over')) {
      S.heat = Math.min(1, S.heat + .022 * (1 + relicSum('heat') + R.inv[sysOf()].heat));
      if (S.heat >= 1) { S.heat = 0; S.stats.overs++; giveBuff('over', (9 + 3 * perk('over')) * (1 + relicSum('over') + R.inv[sysOf()].over)); bump('over'); xp(8); emit('over'); }
    }
  }
  bump('tap');
  return {power, crit};
}

// ───────── machines
export const machineCost = (w, i, n = S.worlds[w.id].m[i]) => w.machines[i].cost * R.cost[w.id] * 1.15 ** n;
export function quote(w, i, mode = S.buy) {
  const n = S.worlds[w.id].m[i], one = machineCost(w, i), res = wallet(w.sys).res;
  const cost = k => one * (1.15 ** k - 1) / .15;
  let k = mode === 'next' ? nextMile(n) - n : mode === 'max' ? Math.max(1, Math.floor(Math.log(res * .15 / one + 1) / Math.log(1.15) + 1e-9)) : +mode;
  return {n: k, cost: cost(k), ok: res >= cost(k)};
}
export function buyMachine(w, i, mode = S.buy) {
  const q = quote(w, i, mode); if (!q.ok || !isOpen(w.id)) return null;
  const s = S.worlds[w.id], before = milesFor(s.m[i]), first = s.m[i] === 0;
  wallet(w.sys).res -= q.cost; s.m[i] += q.n; S.stats.bought += q.n;
  const gained = milesFor(s.m[i]) - before; S.stats.miles += gained;
  recalc(); xp(first ? 20 : Math.min(14, 2 + q.n) + gained * 20); bump('buy', q.n);
  const r = {...q, first, gained, count: s.m[i], w, i}; emit('bought', r); return r;
}

// ───────── tools
export function toolCost(t, sys = sysOf()) { const n = S.sys[sys].tools[t.id] || 0; return t.c * (t.grow || TOOL_GROW) ** n * R.toolSys[sys]; }
export function toolQuote(t, sys = sysOf()) {
  const n = S.sys[sys].tools[t.id] || 0; if (t.max && n >= t.max) return {maxed: true};
  const one = toolCost(t, sys), g = t.grow || TOOL_GROW, res = S.sys[sys].res, mode = S.buy, cost = k => one * (g ** k - 1) / (g - 1);
  let k = t.max ? 1 : mode === 'next' ? nextMile(n) - n : mode === 'max' ? Math.max(1, Math.floor(Math.log(res * (g - 1) / one + 1) / Math.log(g) + 1e-9)) : +mode;
  return {n: k, cost: cost(k), ok: res >= cost(k)};
}
export function buyTool(t) {
  const sys = sysOf(), q = toolQuote(t, sys); if (q.maxed || !q.ok) return null;
  const T = S.sys[sys].tools; S.sys[sys].res -= q.cost; T[t.id] = (T[t.id] || 0) + q.n;
  const gained = 0;
  recalc(); xp(Math.min(14, 3 + q.n) + gained * 20); bump('buyTool', q.n); return {...q, gained, count: T[t.id]};
}

// ───────── one-time upgrades
export function upgrades(sys = sysOf()) {
  const k = S.sys[sys], ready = [], next = []; let owned = 0, total = 0;
  const put = (ok, u, near) => { if (ok) ready.push(u); else if (near !== undefined) next.push({...u, near}); };
  for (const w of sysWorlds(sys)) {
    const s = S.worlds[w.id], open = isOpen(w.id), off = R.cost[w.id], sum = s.m.reduce((a, b) => a + b, 0);
    total += w.machines.length * TIERS.length + PROJECTS.length + PAIRS.length;
    w.machines.forEach((m, i) => {
      const n = s.u[i], t = TIERS[n]; owned += n; if (!t || !open) return;
      put(s.m[i] >= t.n, {key: w.id + i + 't' + n, name: `${t.name} ${plural(m.name)}`, text: `${plural(m.name)} make twice as much`, need: `Own ${t.n} ${plural(m.name)}`, m: m.m, w, i, color: t.color, cost: m.cost * off * 1.15 ** t.n * K.mt, buy: () => { s.u[i]++; }}, s.m[i] ? s.m[i] / t.n : undefined);
    });
    const p = PROJECTS[s.wp]; owned += s.wp;
    if (p && open) put(sum >= p.n, {key: w.id + 'p' + s.wp, name: `${w.name} ${p.name}`, text: ['Every machine here makes 50% more', 'Every machine here makes twice as much', 'Every machine here makes three times as much'][s.wp], need: `Own ${p.n} machines on ${w.name}`, world: w, w, color: p.color, cost: w.c0 * off * [w.r ** 4 * 8, w.r ** 6 * 60, w.r ** 7 * 1e5][s.wp], buy: () => { s.wp++; }}, sum ? sum / p.n : undefined);
    PAIRS.forEach(([a, b], j) => {
      if (s.pr >> j & 1) { owned++; return; } if (!open) return; const A = w.machines[a], B = w.machines[b];
      put(s.m[a] >= 10 && s.m[b] >= 25, {key: w.id + 'r' + j, name: `${A.name} & ${B.name}`, text: `${plural(A.name)} make 2% more for each ${B.name} you own`, need: `Own 10 ${plural(A.name)} and 25 ${plural(B.name)}`, m: A.m, m2: B.m, w, i: a, color: '#ec4899', cost: A.cost * off * 40, buy: () => { s.pr |= 1 << j; }}, s.m[a] ? Math.min(s.m[a] / 10, s.m[b] / 25) : undefined);
    });
  }
  for (const t of TOOLS) if (t.add) {
    const n = k.tu[t.id] || 0, T = TOOL_TIERS[n], have = k.tools[t.id] || 0; owned += n; total += TOOL_TIERS.length; if (!T) continue;
    put(have >= T.n, {key: t.id + 'k' + n, name: `${T.name} ${t.name}`, text: `Each ${t.name} level adds twice as much tap power`, need: `${t.name} level ${T.n}`, m: t.m, color: T.color, cost: t.c * R.toolSys[sys] * TOOL_GROW ** T.n * K.kt, buy: () => { k.tu[t.id] = n + 1; }}, have ? have / T.n : undefined);
  }
  for (const x of INVENTIONS) {
    total++; if (k.inv.includes(x.id)) { owned++; continue; }
    put(k.run >= x.c * .4, {key: 'i' + x.id, name: x.name, text: x.text, need: `Earn ${fmt(x.c * .4)} ${SYSTEMS[sys].cur}`, m: x.m, special: true, color: '#ff8a2a', cost: x.c, buy: () => { k.inv.push(x.id); }}, k.run / (x.c * .4) > .05 ? k.run / (x.c * .4) : undefined);
  }
  ready.sort((a, b) => a.cost - b.cost); next.sort((a, b) => b.near - a.near); return {ready, next, owned, total};
}
export function buyUpgrade(u, sys = sysOf()) {
  const k = S.sys[sys]; if (k.res < u.cost) return false; k.res -= u.cost; u.buy(); S.stats.ups++; recalc(); xp(12); bump('up'); return true;
}

// ───────── stations and looks
export const stationCost = (w, m) => m ? stationPrice(w) * m.rate * 1.75 ** S.worlds[w.id].st[m.id] : stationPrice(w);
export function buyStation(w) {
  const c = stationCost(w), k = wallet(w.sys); if (S.worlds[w.id].st || k.res < c) return false;
  k.res -= c; S.worlds[w.id].st = {prod: 1, click: 0, salvage: 0, fab: 0}; recalc(); xp(60); return true;
}
export function buyModule(w, m) {
  const st = S.worlds[w.id].st, k = wallet(w.sys); if (!st || st[m.id] >= m.max) return false;
  const c = stationCost(w, m); if (k.res < c) return false;
  k.res -= c; st[m.id]++; recalc(); xp(12); return true;
}
const LOOK_MULT = {skin: [0, 6, 60, 900], ring: [0, 3, 30, 400], moon: [0, 2, 20, 300]};
export const lookCost = (w, kind, n) => (w.c0 * w.r ** 2.2) * LOOK_MULT[kind][n];
export const lookOwned = (w, kind, n) => n === 0 || S.worlds[w.id].own.includes(kind + n);
export function setLook(w, kind, n) {
  const s = S.worlds[w.id]; let bought = false;
  if (!lookOwned(w, kind, n)) { const c = lookCost(w, kind, n), k = wallet(w.sys); if (k.res < c) return null; k.res -= c; s.own.push(kind + n); bought = true; recalc(); xp(25); }
  s.look[kind] = n; return {bought};
}

// ───────── things that fly past
export function cometReward(type) {
  const sys = sysOf(), income = R.rate[sys], base = Math.max(20, income * 15 + R.click * 12) * R.comet * R.cometSys[sys];
  if (type === 'gold') return base * 4;
  return type === 'comet' ? base : base * .7;
}
export function catchFlyer(type) {
  const n = cometReward(type), sys = sysOf(); let bonus = null;
  S.stats.comets++; bump('comet'); xp(type === 'gold' ? 25 : 10);
  if (type === 'gold') {
    S.stats.golds++; const r = Math.random();
    bonus = r < .45 ? 'rush' : r < .85 ? 'hammer' : 'capsule';
    if (bonus === 'rush') giveBuff('rush', 25); else if (bonus === 'hammer') giveBuff('hammer', 12); else S.caps++;
  }
  earn(sys, n, S.cur); return {n, bonus};
}
export function crackCrystal() { const n = Math.max(12, (R.click * 12 + R.rate[sysOf()] * 8) * (1 + R.inv[sysOf()].crystal)); earn(sysOf(), n, S.cur); S.stats.crystals++; bump('crystal'); xp(12); return n; }
export const goldChance = () => .1 * (1 + .5 * perk('gold') + relicSum('gold') + R.inv[sysOf()].gold);
export const flyerGap = () => (20 + Math.random() * 20) / (1 + .3 * perk('comet') + relicSum('freq'));

// ───────── capsules and relics
export function openCapsule() {
  if (S.caps < 1) return null; S.caps--;
  const luck = S.pity >= 9; let pool = Object.entries(RARITY); if (luck) pool = pool.filter(([k]) => k === 'epic' || k === 'legend');
  let r = Math.random() * pool.reduce((a, [, v]) => a + v.w, 0), tier = pool[0][0];
  for (const [k, v] of pool) { if (r < v.w) { tier = k; break; } r -= v.w; }
  S.pity = tier === 'epic' || tier === 'legend' ? 0 : S.pity + 1;
  let picks = RELICS.filter(x => x.r === tier && (S.relics[x.id] || 0) < 10); if (!picks.length) picks = RELICS.filter(x => (S.relics[x.id] || 0) < 10);
  if (!picks.length) { const n = R.rate.ignis * 1800; earn('ignis', n); return {dust: n}; }
  const relic = picks[Math.floor(Math.random() * picks.length)]; S.relics[relic.id] = (S.relics[relic.id] || 0) + 1; recalc(); xp(5);
  return {relic, level: S.relics[relic.id], isNew: S.relics[relic.id] === 1};
}

// ───────── goals
function makeGoal() {
  if (S.intro < INTRO.length) { const g = INTRO[S.intro++]; return {...g, p: 0, xp: 25, secs: 0, flat: [10, 20, 30, 40, 60, 100, 150][S.intro - 1]}; }
  const open = WORLDS.filter(w => isOpen(w.id) && w.sys === sysOf()), has = new Set(S.goals.map(g => g.t)), opts = [];
  const add = (w, g) => { if (!has.has(g.t)) opts.push([w, g]); };
  const k = 1 + Math.min(3, S.goalsDone / 25);
  add(3, {t: 'tap', n: Math.round(40 * k) * 2, text: n => `Tap ${n} times`});
  add(2, {t: 'crit', n: Math.round(4 * k), text: n => `Land ${n} critical taps`});
  add(2, {t: 'over', n: Math.round(1.4 * k), text: n => `Hit Overdrive ${n === 1 ? 'once' : n + ' times'}`});
  add(2, {t: 'comet', n: Math.round(2 * k), text: n => `Catch ${n} comets or asteroids`});
  add(2, {t: 'crystal', n: Math.round(1.5 * k), text: n => `Crack ${n} crystals`});
  add(3, {t: 'buy', n: Math.round(12 * k), text: n => `Buy ${n} machines`});
  add(2, {t: 'up', n: Math.round(2 * k), text: n => `Buy ${n} upgrades`});
  add(1, {t: 'buyTool', n: Math.round(6 * k), text: n => `Buy ${n} tool levels`});
  const w = open[Math.floor(Math.random() * open.length)] || WORLDS[0], c = [];
  w.machines.forEach((m, i) => { const n = S.worlds[w.id].m[i]; if (n > 0 && n < 300 || i === 0) c.push([m, i, n]); });
  const [m, i, n] = c[Math.floor(Math.random() * c.length)];
  add(5, {t: 'own', world: w.id, i, n: nextMile(n), text: x => `Own ${x} ${plural(m.name)}`});
  let r = Math.random() * opts.reduce((a, [x]) => a + x, 0);
  for (const [x, g] of opts) { if (r < x) return {...g, text: g.text(g.n), p: 0, xp: 30 + Math.min(60, S.goalsDone), secs: 25}; r -= x; }
}
export const plural = s => /(sh|ch|s|x)$/.test(s) ? s + 'es' : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : s + 's';
export const goalProgress = g => g.t === 'own' ? S.worlds[g.world].m[g.i] : g.t === 'tool' ? S.sys.ignis.tools[g.id] || 0 : g.t === 'earn' ? S.sys.ignis.run : g.p;
export const goalDone = g => goalProgress(g) >= g.n;
export const goalReward = g => Math.max(g.flat || 40, R.rate[sysOf()] * (g.secs || 20) + R.click * 10);
function bump(t, n = 1) { for (const g of S.goals) if (g.t === t && g.p < g.n) g.p = Math.min(g.n, g.p + n); }
export function fillGoals() { while (S.goals.length < 3) { if (S.intro < INTRO.length && S.goals.length >= 2) break; S.goals.push(makeGoal()); } }
export function claimGoal(i) {
  const g = S.goals[i]; if (!g || !goalDone(g)) return null;
  const n = goalReward(g); earn(sysOf(), n); S.goalsDone++; const capsule = S.goalsDone % 5 === 0; if (capsule) S.caps++;
  S.goals.splice(i, 1); xp(g.xp); fillGoals(); return {n, capsule};
}

// ───────── worlds, gates, rebirth
export function sysEarned(sys) { return S.sys[sys].run; }
export function checkUnlocks() {
  for (const [sys, g] of Object.entries(GATES)) if (!S.gates[sys] && S.rebirths >= g.rebirths && S.sys.ignis.run >= g.earned) { S.gates[sys] = true; emit('gate', sys); }
  for (const w of WORLDS) if (!isOpen(w.id) && (w.sys === 'ignis' || S.gates[w.sys]) && S.sys[w.sys].run >= worldAt(w)) { S.unlocked.push(w.id); recalc(); xp(150); emit('world', w); }
}
export const REBIRTH_AT = 1e9;
export const sparkGain = (run = S.sys.ignis.run) => run < REBIRTH_AT ? 0 : Math.floor(2 * (run / 1e8) ** .3 * (1 + relicSum('spark')));
export const sparkNext = () => { const g = sparkGain() + 1; return Math.max(REBIRTH_AT, (g / 2 / (1 + relicSum('spark'))) ** (1 / .3) * 1e8); };
export const freeSparks = () => S.sparks - S.spent;
export function rebirth() {
  const gain = sparkGain(); if (gain < 1) return 0;
  S.sparks += gain; S.rebirths++; S.sys.ignis = freshSys(); S.heat = 0; R.buffs = {};
  for (const w of sysWorlds('ignis')) { const {look, own, earned} = S.worlds[w.id]; S.worlds[w.id] = {...freshWorld(), look, own, earned}; }
  S.unlocked = S.unlocked.filter(id => id === 'home' || WORLD[id].sys !== 'ignis'); S.cur = 'home';
  S.goals = S.goals.filter(g => g.t !== 'own' || WORLD[g.world].sys !== 'ignis');
  warmStart(); fillGoals(); recalc(); xp(200); return gain;
}
function warmStart() { const n = [0, 10, 25, 50][perk('warm')]; for (let i = 0; i < 3; i++) S.worlds.home.m[i] = Math.max(S.worlds.home.m[i], n); }
export const perkOpen = p => (!p.need || perk(p.need) > 0) && (!p.gate || S.gates[p.gate]);
export function buyPerk(p) {
  const n = perk(p.id), c = p.cost[n]; if (c === undefined || freeSparks() < c || !perkOpen(p)) return false;
  S.spent += c; S.perks[p.id] = n + 1; if (p.id === 'warm') warmStart(); recalc(); return true;
}
export function feed(share) { const k = S.sys.ignis, n = k.res * share; if (n < 1) return 0; k.res -= n; S.fed += n; recalc(); return n; }

// ───────── time
let slow = 0;
export function tick(dt) {
  R.clock += dt; S.stats.time += dt; let ended = false;
  for (const k in R.buffs) if (R.buffs[k].until <= R.clock) { delete R.buffs[k]; ended = true; emit('buffEnd', k); }
  if (ended) recalc();
  for (const w of WORLDS) if (R.world[w.id]) earn(w.sys, R.world[w.id] * dt, w.id);
  if (!isOver()) S.heat = Math.max(0, S.heat - dt * .035);
  if ((slow += dt) > .5) { slow = 0; checkUnlocks(); checkTrophies(); }
}
export function trophyStats() {
  const all = Object.values(S.worlds);
  return {...S.stats, machines: all.reduce((a, w) => a + w.m.reduce((x, y) => x + y, 0), 0), worlds: S.unlocked.length, stations: all.filter(w => w.st).length, rebirths: S.rebirths,
    relics: Object.keys(S.relics).length, level: S.level, looks: all.reduce((a, w) => a + w.own.length, 0), fed: S.fed};
}
function checkTrophies() {
  const s = trophyStats(), have = new Set(S.trophies); let got = false;
  for (const t of TROPHIES) if (!have.has(t.id) && t.check(s)) { S.trophies.push(t.id); got = true; emit('trophy', t); }
  if (got) { recalc(); xp(20); }
}
export function offline(secs) {
  const cap = (8 + 8 * perk('sleep')) * 3600, t = Math.min(secs, cap), eff = (.5 + .25 * perk('sleep')) * (1 + relicSum('off')); if (t < 60) return null;
  const got = {}; for (const w of WORLDS) if (R.world[w.id]) { const n = R.world[w.id] * t * eff; earn(w.sys, n, w.id); got[w.sys] = (got[w.sys] || 0) + n; }
  return Object.keys(got).length ? {secs: t, got, capped: secs > cap} : null;
}

// ───────── saving. Every field is checked, so a damaged save can't break the game.
export function serialize() { S.t = Date.now(); return JSON.stringify(S); }
export function load(raw) {
  const f = fresh(); let d; try { d = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch { d = null; }
  if (!d || typeof d !== 'object' || d.v !== 1) { S = f; recalc(); fillGoals(); return false; }
  const int = (n, max = 1e12) => Math.floor(num(n, 0, max));
  for (const s of Object.keys(f.sys)) { const x = d.sys?.[s] || {}; f.sys[s].res = num(x.res); f.sys[s].run = num(x.run); for (const t of TOOLS) { const n = int(x.tools?.[t.id], t.max || 1e4); if (n) f.sys[s].tools[t.id] = n; const u = int(x.tu?.[t.id], TOOL_TIERS.length); if (u) f.sys[s].tu[t.id] = u; } f.sys[s].inv = INVENTIONS.filter(i => Array.isArray(x.inv) && x.inv.includes(i.id)).map(i => i.id); }
  for (const w of WORLDS) {
    const x = d.worlds?.[w.id] || {}, y = f.worlds[w.id]; y.m = y.m.map((_, i) => int(x.m?.[i], 1e4)); y.earned = num(x.earned); y.u = y.u.map((_, i) => int(x.u?.[i], TIERS.length)); y.wp = int(x.wp, PROJECTS.length); y.pr = int(x.pr, 7);
    if (x.st && typeof x.st === 'object') y.st = Object.fromEntries(STATION.map(m => [m.id, int(x.st[m.id], m.max)]));
    if (Array.isArray(x.own)) y.own = [...new Set(x.own.filter(k => /^(skin|ring|moon)[1-3]$/.test(k) && (k[0] !== 's' || k[1] !== 'k' || +k[4] < w.skins.length)))];
    for (const k of ['skin', 'ring', 'moon']) { const n = int(x.look?.[k], 3); y.look[k] = n && y.own.includes(k + n) ? n : 0; }
  }
  for (const k of ['sparks', 'spent', 'rebirths', 'caps', 'pity', 'goalsDone']) f[k] = int(d[k]);
  f.fed = num(d.fed); f.xp = num(d.xp); f.level = Math.max(1, int(d.level, 1e5)); f.heat = num(d.heat, 0, .99); f.intro = int(d.intro, INTRO.length);
  f.gates = {vigil: d.gates?.vigil === true, ton: d.gates?.ton === true};
  f.unlocked = ['home', ...WORLDS.filter(w => w.id !== 'home' && Array.isArray(d.unlocked) && d.unlocked.includes(w.id) && (w.sys === 'ignis' || f.gates[w.sys])).map(w => w.id)];
  f.cur = f.unlocked.includes(d.cur) ? d.cur : 'home';
  for (const p of PERKS) { const n = int(d.perks?.[p.id], p.cost.length); if (n) f.perks[p.id] = n; }
  for (const r of RELICS) { const n = int(d.relics?.[r.id], 10); if (n) f.relics[r.id] = n; }
  for (const k in f.stats) f.stats[k] = num(d.stats?.[k]);
  f.trophies = TROPHIES.filter(t => Array.isArray(d.trophies) && d.trophies.includes(t.id)).map(t => t.id);
  f.buy = ['1', '10', 'next', 'max'].includes(d.buy) ? d.buy : '1';
  if (Array.isArray(d.goals)) f.goals = d.goals.filter(g => g && typeof g.text === 'string' && g.n > 0 && (g.t !== 'own' || WORLD[g.world]?.machines[g.i])).slice(0, 3)
    .map(g => ({t: String(g.t), n: num(g.n, 1), text: g.text.slice(0, 80), hint: typeof g.hint === 'string' ? g.hint.slice(0, 80) : undefined, p: num(g.p), xp: num(g.xp, 20, 100), secs: num(g.secs, 0, 120), flat: num(g.flat, 0, 500), world: g.world, i: g.i, id: g.id}));
  const q = d.set || {}; f.set = {sfx: num(q.sfx, .7, 1), music: num(q.music, .4, 1), shake: q.shake !== false, numbers: q.numbers !== false, quality: ['auto', 'high', 'low'].includes(q.quality) ? q.quality : 'auto'};
  f.t = Number.isFinite(d.t) ? d.t : Date.now(); S = f; recalc(); fillGoals(); return true;
}
export function reset() { const keep = S.set; S = fresh(); S.set = keep; R.buffs = {}; recalc(); fillGoals(); }

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc'];
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞'; if (n < 0) n = 0;
  if (n < 1000) return n < 10 && n % 1 > .04 ? n.toFixed(1) : String(Math.floor(n + 1e-9));
  const e = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)); let v = n / 1000 ** e;
  if (v >= 1e4) return n.toExponential(2).replace('+', '');
  return (v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : String(Math.floor(v))) + UNITS[e];
}
export const fmtTime = s => s < 60 ? Math.ceil(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm ' + Math.floor(s % 60) + 's' : Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
