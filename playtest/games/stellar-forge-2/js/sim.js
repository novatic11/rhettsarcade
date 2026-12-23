// Stellar Forge 2 — rules and saved state. No rendering in here, so balance runs work in Node.
import {WORLDS, WORLD, SYSTEMS, GATES, sysWorlds, STATION, stationPrice, TOOLS, MILES, RELICS, RELIC, RARITY, SHELVES, RELIC_MAX, GENTLE, INTRO, TROPHIES} from './data.js';
import {NODES, NODE, ARMS, ARM_SIZE} from './galaxy-data.js';
import {TIERS, TOOL_TIERS, PROJECTS, PAIRS, INVENTIONS} from './extra.js';

export const KEY = 'stellar-forge-2-save-v1';
// Distant systems start you off with every permanent bonus you own, so their machines are tougher to pay off.
const HARD = {ignis: 1, vigil: 1 / 25, ton: 1 / 1000};
const GAL = {at: 1e9, first: 8, pow: .12, worth: .03};
// What tool and machine upgrades cost, as a multiple of one more level, and how fast tool prices climb.
const K = {kt: 60, mt: 30}, TOOL_GROW = 1.4;
const listeners = {};
export const on = (name, fn) => (listeners[name] ||= []).push(fn);
const emit = (name, data) => listeners[name]?.forEach(fn => fn(data));

const freshWorld = () => ({m: Array(8).fill(0), u: Array(8).fill(0), wp: 0, pr: 0, st: null, look: {skin: 0, ring: 0, moon: 0}, own: [], earned: 0});
const freshSys = () => ({res: 0, run: 0, tools: {}, tu: {}, inv: []});
export function fresh() {
  return {v: 1, cur: 'home', sys: {ignis: freshSys(), vigil: freshSys(), ton: freshSys()}, worlds: Object.fromEntries(WORLDS.map(w => [w.id, freshWorld()])),
    unlocked: ['home'], gates: {vigil: false, ton: false}, gal: {n: 0, stars: 0, life: 0, spent: 0, own: {}, aspect: null, time: 0, caught: 0, drip: 0, off: {}}, relics: {}, loads: [[], [], []], load: 0, caps: 0, pity: 0, xp: 0, level: 1,
    goals: [], intro: 0, goalsDone: 0, trophies: [], buy: '1', heat: 0,
    stats: {taps: 0, crits: 0, overs: 0, comets: 0, golds: 0, crystals: 0, miles: 0, best: 0, bought: 0, ups: 0, time: 0},
    set: {sfx: .7, music: .4, shake: true, quality: 'auto', numbers: true}, t: Date.now()};
}
export let S = fresh();
export const R = {click: 1, rate: {ignis: 0, vigil: 0, ton: 0}, machine: {}, world: {}, crit: .04, critp: 8, buffs: {}, clock: 0, cost: {}};

// ───────── small helpers
const num = (n, d = 0, max = 1e300) => Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : d;
export const g = id => S.gal.own[id] || 0;
// Only the relics in the loadout count. Bonuses of one kind add up; different kinds multiply each other.
export const slots = () => g('vault') ? 2 + g('slot3') + g('slot4') + g('slot5') + 2 * g('jewels') : 0;
export const loadout = () => S.loads[S.load].slice(0, slots());
export const shelfOpen = p => g(SHELVES[p].star) > 0;
const lift = r => Math.max(1, S.relics[r.id] || 1);
function relicPower() { const on = loadout(), c = on.includes('choir') ? RELIC.choir.v * (1 + .1 * (lift(RELIC.choir) - 1)) : 0; return (g('heirloom') ? 1.6 : 1) * (g('polish') ? 1.5 : 1) * (g('alive') ? 2 : 1) * (g('resonance') ? 1 + .1 * Math.max(0, on.length - 1) : 1) * (1 + c); }
// What a relic gives at its current level with everything that strengthens it.
export function relicValue(r, level = lift(r), power = relicPower()) {
  if (r.k === 'mirror' || r.k === 'choir') return r.v * (1 + .1 * (level - 1));
  return r.v * (1 + .3 * (level - 1)) * (GENTLE.has(r.k) ? Math.sqrt(power) : power);
}
let REL = {}, CUT = {}, combo = 0, comboAt = -99, swing = 0;
function readRelics() {
  REL = {}; CUT = {}; const on = loadout(), power = relicPower();
  on.forEach((id, i) => { let r = RELIC[id], v = relicValue(r, undefined, power); if (r.k === 'mirror') { const l = RELIC[on[i - 1]]; if (!l || l.k === 'choir') return; v *= relicValue(l, undefined, power); r = {k: l.k}; } REL[r.k] = (REL[r.k] || 0) + v; if (r.cut) CUT[r.cut] = (CUT[r.cut] || 1) * .5; });
}
export const relicSum = k => REL[k] || 0;
export function equip(id, at = -1) { // at: a slot to fill or replace; -1 for the first free one
  const L = S.loads[S.load], n = slots(); if (!S.relics[id] || !n || L.includes(id) && at < 0) return false;
  const was = L.indexOf(id); if (at < 0) { if (L.length >= n) return false; L.push(id); }
  else if (was >= 0) { if (at < L.length) [L[was], L[at]] = [L[at], L[was]]; else { L.splice(was, 1); L.push(id); } }
  else if (at < L.length) L[at] = id; else if (L.length < n) L.push(id); else return false;
  recalc(); return true;
}
export function unequip(id) { const L = S.loads[S.load], i = L.indexOf(id); if (i < 0) return false; L.splice(i, 1); recalc(); return true; }
export function pickLoad(i) { S.load = i; recalc(); }
const aspect = id => S.gal.aspect === id && g(id);
export const sysOf = (id = S.cur) => WORLD[id].sys;
export const wallet = (sys = sysOf()) => S.sys[sys];
export const isOpen = id => S.unlocked.includes(id);
export const milesFor = n => { let k = 0; while (k < MILES.length && n >= MILES[k]) k++; return n >= 500 ? k + Math.floor((n - 500) / 50) : k; };
export const nextMile = n => MILES.find(m => m > n) || (Math.floor(n / 50) + 1) * 50;
export const prevMile = n => n >= 500 ? Math.floor(n / 50) * 50 : [...MILES].reverse().find(m => m <= n) || 0;
export const starRate = () => g('hearth') ? .05 : GAL.worth;
export const starMult = (n = S.gal.stars) => 1 + n * starRate();
export const levelRate = () => g('master') ? .05 : .02;
export const trophyRate = () => g('hall') ? .03 : .01;
export const lookRate = () => g('museum') ? .06 : .02;
export const mileMult = () => 2 + .1 * g('grand') + relicSum('mile');
export const worldAt = w => w.at / (g('skies') ? 5 : 1);
const buff = k => (R.buffs[k]?.until || 0) > R.clock;
export const buffLeft = k => Math.max(0, (R.buffs[k]?.until || 0) - R.clock);
export function giveBuff(k, secs) { const until = Math.max(R.clock, R.buffs[k]?.until || 0) + secs; R.buffs[k] = {until, len: Math.max(secs, until - R.clock)}; recalc(); emit('buff', k); }

// Everything that depends on purchases, recomputed after each change.
export const idling = () => R.clock - comboAt > 10, tapping = () => R.clock - comboAt < 2;
export function recalc() {
  readRelics();
  const owned = Object.values(S.worlds).reduce((a, w) => a + w.own.length, 0);
  const G = S.gal, tot = Object.values(S.worlds).reduce((a, w) => a + w.m.reduce((x, y) => x + y, 0), 0), open = S.unlocked.length;
  const armsDone = ARMS.filter((_, i) => armCount(i) >= ARM_SIZE).length, digits = x => Math.log10(1 + x);
  const all = TEST.gain * starMult() * (1 + levelRate() * (S.level - 1)) * (1 + trophyRate() * S.trophies.length) * (1 + relicSum('out')) * (idling() ? 1 + relicSum('idle') : 1) * (tapping() ? 1 + relicSum('busy') : 1) * (G.time < 900 ? 1 + relicSum('young') : 1) * (1 + relicSum('old') * Math.min(1, G.time / 1800)) * (1 + relicSum('world') * open) * (1 + relicSum('lone') * (slots() - loadout().length)) * (1 + relicSum('trophy') * S.trophies.length) * (1 + lookRate() * owned) * (buff('rush') ? rushMult() : 1) * (buff('eclipse') ? 25 : 1)
    * (g('first') ? 2 : 1) * (g('flame') ? 3 : 1) * (g('phoenix') ? 5 : 1) * 2 ** armsDone * 1.6 ** g('endless') * (g('kindle') && G.time < 600 ? 5 : 1) * (g('past') ? 1 + .2 * G.n : 1) * (g('welcome') ? 1 + .15 * open : 1) * (g('living') ? 1.2 ** open : 1)
    * (g('burning') ? 1 + Math.min(3, G.caught * .01) : 1) * (g('patience') ? 1 + Math.min(4, G.time / 60 * .02) : 1);
  const machines = (1 + relicSum('mach')) * (CUT.mach || 1) * (g('eternity') ? 3 : 1) * (aspect('as_engine') ? 2.5 : 1) * (g('swarm') ? 1 + tot / 500 : 1) * (g('white') && buff('over') ? 3 : 1), milesX = mileMult(), stX = g('farfab') ? 2 : 1;
  const hands = (aspect('as_forge') ? 5 : 1) * (g('wrists') ? Math.min(20, 1 + S.stats.taps / 2000) : 1); R.grow = g('crane') ? 1.14 : 1.15;
  R.all = all; R.crit = .03 + .1 * g('nerve') + relicSum('crit'); R.critp = 5 * (g('nerve') ? 2 : 1) * (1 + relicSum('critp'));
  R.comet = 1 + relicSum('comet'); R.rateAll = 0;
  let cross = 1;
  for (const w of WORLDS) if (w.cross && isOpen(w.id)) cross *= w.cross;
  R.cross = cross; R.inv = {}; R.clickSys = {}; R.costSys = {}; R.toolSys = {}; R.cometSys = {};
  for (const sys of Object.keys(SYSTEMS)) {
    const hard = HARD[sys]; let out = all * hard, click = all * hard, cost = 1, tool = 1 / (1 + relicSum('tool')), comet = 1, total = 0;
    if (sys === 'ignis') { out *= cross; click *= cross; }
    if (sys === 'ignis' && g('winds')) { const x = 1 + .12 * (digits(S.sys.vigil.run) + digits(S.sys.ton.run)); out *= x; click *= x; }
    if (sys !== 'ignis') { out *= 1 + relicSum('far'); click *= 1 + relicSum('far'); }
    if (sys === 'vigil' && g('twinh') || sys === 'ton' && g('deep')) { out *= 10; click *= 10; }
    const V = {tap: 1, out: 0, crit: 0, critp: 0, over: 0, heat: 0, comet: 0, crystal: 0, cost: 0, gold: 0, share: 0}; let push = 1;
    for (const x of INVENTIONS) if (S.sys[sys].inv.includes(x.id)) { if (x.k === 'tap') V.tap *= 1 + x.v; else if (x.k === 'out') push *= 1 + x.v; else V[x.k] += x.v; }
    R.inv[sys] = V; cost -= V.cost; comet *= 1 + V.comet; let up = 0;
    for (const w of sysWorlds(sys)) {
      const s = S.worlds[w.id], p = w.perk;
      if (isOpen(w.id)) { out *= p.out || 1; click *= p.click || 1; cost *= p.cost || 1; tool *= p.tool || 1; comet *= p.comet || 1; }
      if (s.st) { up += s.st.click * .15 * stX; comet *= 1 + s.st.salvage * .2 * stX; }
    }
    for (const w of sysWorlds(sys)) {
      const s = S.worlds[w.id]; let sum = 0; const works = push * [1, 1.5, 3, 9][s.wp] * machines * (g('line') ? 1 + .15 * s.m.filter(n => n >= 100).length : 1);
      w.machines.forEach((m, i) => {
        const p = PAIRS.findIndex(x => x[0] === i), each = m.cps * milesX ** milesFor(s.m[i]) * 2 ** s.u[i] * (i === 0 && g('scouts') ? 25 : i > 4 && g('flag') ? 6 : 1) * (p >= 0 && s.pr >> p & 1 ? 1 + .02 * s.m[PAIRS[p][1]] : 1) * works * out * (1 + (s.st?.prod || 0) * .3 * stX) * (1 + .03 * s.own.length);
        R.machine[w.id + i] = each; sum += each * s.m[i];
      });
      R.world[w.id] = sum; total += sum;
      R.cost[w.id] = Math.max(.3, cost) / (1 + relicSum('cost')) * (g('bulk') ? .85 : 1) * (1 - (s.st?.fab || 0) * .03 * stX);
    }
    R.rate[sys] = total;
    const T = S.sys[sys].tools; let add = 1, mult = 1, share = 0;
    for (const t of TOOLS) { const n = T[t.id] || 0; if (t.add) add += t.add * n * 2 ** (S.sys[sys].tu[t.id] || 0); if (t.mult) mult *= t.mult ** n; if (t.share) share += t.share * n; }
    R.clickSys[sys] = add * mult * click * (1 + up) * (1 + relicSum('click')) * (CUT.click || 1) * V.tap * hands + (share + V.share + .04 * g('livehammer')) * total;
    R.toolSys[sys] = tool; R.cometSys[sys] = comet;
  }
  const V = R.inv[sysOf()]; R.crit += V.crit; R.critp *= 1 + V.critp; R.click = R.clickSys[sysOf()];
}
// Switches for the F2 test panel. They live outside the save.
export const TEST = {crit: false, gain: 1};
export const overMult = () => g('white') ? 10 : 5, rushMult = () => g('fever') ? 12 : 3, hammerMult = () => g('fever') ? 30 : 6;
export const rhythm = () => g('rhythm') && R.clock - comboAt < 2 ? 1 + Math.min(3, combo * .02) : 1;
export const tapPower = () => R.click * (buff('over') ? overMult() : 1) * (buff('hammer') ? hammerMult() : 1) * rhythm();
export const isOver = () => buff('over');

function earn(sys, n, world) {
  const w = S.sys[sys]; w.res += n; w.run += n;
  if (world) S.worlds[world].earned += n;
  if (sys === 'ignis' && w.run > S.stats.best) S.stats.best = w.run;
}
export function xp(n) {
  S.xp += n * (1 + relicSum('xp'));
  while (S.xp >= xpNeed()) { S.xp -= xpNeed(); S.level++; giveCaps(1); recalc(); emit('level', S.level); }
}
export const xpNeed = (l = S.level) => Math.round(150 + 90 * (l - 1) ** 1.5);

// ───────── tapping
// Autoclickers: from 30 taps in one second, each tap pays 0.01% until the pace drops. Auto-taps from upgrades never count.
export const FAST = {cps: 30, pay: .0001}; const beats = []; let fastUntil = 0;
export const tooFast = now => now < fastUntil;
function pace(now) { while (beats.length && beats[0] <= now - 1000) beats.shift(); beats.push(now); if (beats.length >= FAST.cps) fastUntil = now + 600; return tooFast(now) ? FAST.pay : 1; }
export function tap(auto = false, now = null) {
  const pay = auto || now === null ? 1 : pace(now);
  if (!auto) { combo = R.clock - comboAt < 2 ? combo + 1 : 0; comboAt = R.clock; }
  const crit = TEST.crit || Math.random() < R.crit, giant = g('swing') && ++swing % 40 === 0, echo = Math.random() < .15 * g('echo') + relicSum('echo'), power = tapPower() * (crit ? R.critp : 1) * (giant ? 50 : 1) * (echo ? 2 : 1) * pay;
  earn(sysOf(), power, S.cur);
  S.stats.taps++; if (crit) { S.stats.crits++; bump('crit'); }
  if (!auto) {
    xp((crit ? 1.5 : .35) * pay);
    if (g('over') && !buff('over')) {
      S.heat = Math.min(1, S.heat + .022 * pay * (1 + relicSum('heat') + R.inv[sysOf()].heat + .5 * g('coals')));
      if (S.heat >= 1) { S.heat = 0; S.stats.overs++; giveBuff('over', 9 * (1 + g('long')) * (1 + relicSum('over') + R.inv[sysOf()].over)); bump('over'); xp(8); emit('over'); }
    }
  }
  bump('tap');
  return {power, crit, giant, echo, fast: pay < 1};
}

// ───────── machines
export const machineCost = (w, i, n = S.worlds[w.id].m[i]) => w.machines[i].cost * R.cost[w.id] * R.grow ** n;
export function quote(w, i, mode = S.buy) {
  const n = S.worlds[w.id].m[i], one = machineCost(w, i), res = wallet(w.sys).res;
  const gr = R.grow, cost = k => one * (gr ** k - 1) / (gr - 1);
  let k = mode === 'next' ? nextMile(n) - n : mode === 'max' ? Math.max(1, Math.floor(Math.log(res * (gr - 1) / one + 1) / Math.log(gr) + 1e-9)) : +mode;
  return {n: k, cost: cost(k), ok: res >= cost(k)};
}
export function buyMachine(w, i, mode = S.buy, quiet = false) {
  const q = quote(w, i, mode); if (!q.ok || !isOpen(w.id)) return null;
  const s = S.worlds[w.id], before = milesFor(s.m[i]), first = s.m[i] === 0;
  wallet(w.sys).res -= q.cost; s.m[i] += q.n; S.stats.bought += q.n;
  const gained = milesFor(s.m[i]) - before; S.stats.miles += gained;
  recalc(); if (!quiet) xp(first ? 20 : Math.min(14, 2 + q.n) + gained * 20); bump('buy', q.n);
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
  const k = S.sys[sys], ready = [], next = [], deal = 1 + relicSum('up'); let owned = 0, total = 0;
  const put = (ok, u, near) => { u.cost /= deal; if (ok) ready.push(u); else if (near !== undefined) next.push({...u, near}); };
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
    if ((x.k === 'heat' || x.k === 'over') && !g('over') && !k.inv.includes(x.id)) continue; total++; if (k.inv.includes(x.id)) { owned++; continue; }
    put(k.run >= x.c * .4, {key: 'i' + x.id, name: x.name, text: x.text, need: `Earn ${fmt(x.c * .4)} ${SYSTEMS[sys].cur}`, m: x.m, special: true, color: '#ff8a2a', cost: x.c, buy: () => { k.inv.push(x.id); }}, k.run / (x.c * .4) > .05 ? k.run / (x.c * .4) : undefined);
  }
  ready.sort((a, b) => a.cost - b.cost); next.sort((a, b) => b.near - a.near); return {ready, next, owned, total};
}
export function buyUpgrade(u, sys = sysOf(), quiet = false) {
  const k = S.sys[sys]; if (k.res < u.cost) return false; k.res -= u.cost; u.buy(); S.stats.ups++; recalc(); if (!quiet) xp(12); bump('up'); return true;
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
  const sys = sysOf(), base = Math.max(15, R.rate[sys] * 10 + R.click * 8) * R.comet * R.cometSys[sys] * (g('tail') ? 3 : 1) * (aspect('as_sky') ? 4 : 1);
  return type === 'gold' ? base * 3 : type === 'comet' ? base : base * .7;
}
export const everything = secs => { let n = 0; for (const sys of Object.keys(SYSTEMS)) if (R.rate[sys]) { earn(sys, R.rate[sys] * secs); if (sys === sysOf()) n = R.rate[sys] * secs; } return n; };
export const goldLong = () => (g('shine') ? 2 : 1) * (1 + relicSum('long'));
export function catchFlyer(type) {
  let n = cometReward(type); const sys = sysOf(), bonus = [];
  S.stats.comets++; S.gal.caught++; bump('comet'); xp(type === 'gold' ? 25 : 10);
  if (type === 'gold') {
    S.stats.golds++; const r = Math.random(), pool = ['rush', 'hammer', 'capsule', ...(g('shower') ? ['shower'] : []), ...(g('eclipse') ? ['eclipse'] : [])], long = goldLong();
    if (g('falling')) bonus.push(...pool); else bonus.push(r < .1 ? 'capsule' : pool.filter(x => x !== 'capsule')[Math.floor((r - .1) / .9 * (pool.length - 1))]);
    if (bonus.includes('rush')) giveBuff('rush', 15 * long); if (bonus.includes('hammer')) giveBuff('hammer', 10 * long); if (bonus.includes('eclipse')) giveBuff('eclipse', 12 * long); if (bonus.includes('capsule')) giveCaps(1);
  }
  earn(sys, n, S.cur); if (g('hours')) n += everything(30); if (g('burning')) recalc(); return {n, bonus};
}
export function crackCrystal() { const n = Math.max(8, (R.click * 6 + R.rate[sysOf()] * 5) * (1 + R.inv[sysOf()].crystal)) * (g('garden') ? 6 : 1) * (1 + relicSum('crystal')); earn(sysOf(), n, S.cur); S.stats.crystals++; bump('crystal'); xp(12); return n; }
export const goldChance = () => .07 * (1 + 2 * g('gilded') + relicSum('gold') + R.inv[sysOf()].gold);
export const flyerGap = () => (70 + Math.random() * 50) / (1 + g('wish') + relicSum('freq')) / (aspect('as_sky') ? 2 : 1);
export const crystalGap = () => 65 + Math.random() * 45;

// ───────── capsules and relics
export function giveCaps(n) { for (let i = 0; i < n; i++) S.caps += Math.random() < relicSum('egg') ? 2 : 1; }
// Capsules pile up from the start, but only the Reliquary can open them.
export function openCapsule() {
  if (S.caps < 1 || !g('vault')) return null; S.caps--; const got = [drawRelic()]; if (g('curator')) got.push(drawRelic()); recalc(); xp(5); return got;
}
function drawRelic() {
  const can = RELICS.filter(x => shelfOpen(x.p) && (S.relics[x.id] || 0) < RELIC_MAX); if (!can.length) { const n = R.rate.ignis * 1800; earn('ignis', n); return {dust: n}; }
  let pool = Object.entries(RARITY).filter(([k]) => can.some(x => x.r === k)); const good = pool.filter(([k]) => k !== 'common' && k !== 'rare'); if (S.pity >= 9 && good.length) pool = good;
  let r = Math.random() * pool.reduce((a, [, v]) => a + v.w, 0), tier = pool[0][0]; for (const [k, v] of pool) { if (r < v.w) { tier = k; break; } r -= v.w; }
  S.pity = tier === 'common' || tier === 'rare' ? S.pity + 1 : 0;
  const picks = can.filter(x => x.r === tier), relic = picks[Math.floor(Math.random() * picks.length)], level = S.relics[relic.id] = (S.relics[relic.id] || 0) + 1; return {relic, level, isNew: level === 1, worn: level === 1 && equip(relic.id)};
}

// ───────── goals
function makeGoal() {
  if (S.intro < INTRO.length) { const g = INTRO[S.intro++]; return {...g, p: 0, xp: 25, secs: 0, flat: [5, 8, 12, 15, 40, 60][S.intro - 1]}; }
  const open = WORLDS.filter(w => isOpen(w.id) && w.sys === sysOf()), has = new Set(S.goals.map(g => g.t)), opts = [];
  const add = (w, g) => { if (!has.has(g.t)) opts.push([w, g]); };
  const k = 1 + Math.min(3, S.goalsDone / 25);
  add(3, {t: 'tap', n: Math.round(40 * k) * 2, text: n => `Tap ${n} times`});
  add(2, {t: 'crit', n: Math.round(4 * k), text: n => `Land ${n} critical taps`});
  if (g('over')) add(2, {t: 'over', n: Math.round(1.4 * k), text: n => `Hit Overdrive ${n === 1 ? 'once' : n + ' times'}`});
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
  for (const [x, g] of opts) { if (r < x) return {...g, text: g.text(g.n), p: 0, xp: 25 + Math.min(40, S.goalsDone / 2), secs: 8}; r -= x; }
}
export const plural = s => /(sh|ch|s|x)$/.test(s) ? s + 'es' : /[^aeiou]y$/.test(s) ? s.slice(0, -1) + 'ies' : s + 's';
export const goalProgress = g => g.t === 'own' ? S.worlds[g.world].m[g.i] : g.t === 'tool' ? S.sys.ignis.tools[g.id] || 0 : g.t === 'earn' ? S.sys.ignis.run : g.p;
export const goalDone = g => goalProgress(g) >= g.n;
export const goalReward = g => Math.max(g.flat || 10, (R.rate[sysOf()] * (g.secs || 8) + R.click * 5) * (1 + relicSum('goal')));
function bump(t, n = 1) { for (const g of S.goals) if (g.t === t && g.p < g.n) g.p = Math.min(g.n, g.p + n); }
export function fillGoals() { while (S.goals.length < 2) { S.goals.push(makeGoal()); } }
export function claimGoal(i) {
  const g = S.goals[i]; if (!g || !goalDone(g)) return null;
  const n = goalReward(g); earn(sysOf(), n); S.goalsDone++; const capsule = S.goalsDone % 10 === 0; if (capsule) giveCaps(1);
  S.goals.splice(i, 1); xp(g.xp); fillGoals(); return {n, capsule};
}

// ───────── worlds and gates
function openWorld(w) { S.unlocked.push(w.id); if (g('crew')) for (let i = 0; i < 3; i++) S.worlds[w.id].m[i] = Math.max(10, S.worlds[w.id].m[i]); keepsakes(w); recalc(); }
function keepsakes(w) { const n = g('keep3') ? 3 : g('keep1') ? 1 : 0; if (n) S.worlds[w.id].u = S.worlds[w.id].u.map(x => Math.max(n, x)); }
function toolmemory() { if (g('memory')) for (const k of Object.values(S.sys)) for (const t of TOOLS) if (t.add) k.tu[t.id] = Math.max(2, k.tu[t.id] || 0); }
function syncGates() { S.gates.vigil = !!g('roads'); S.gates.ton = !!g('rift'); }
export function checkUnlocks() {
  for (const w of WORLDS) if (!isOpen(w.id) && (w.sys === 'ignis' || S.gates[w.sys]) && S.sys[w.sys].run >= worldAt(w)) { openWorld(w); xp(100); if (g('pilgrim')) everything(300); emit('world', w); }
}

// ───────── the Galaxy: start everything over and spend Starlight on a permanent tree
export const GALAXY_AT = GAL.at;
export const starBoost = () => (1 + .05 * (S.unlocked.length - 1)) * (1 + relicSum('star')) * (g('ash') ? 1.25 : 1) * (g('furnace') ? 2 : 1) * (g('eternity') ? 1.5 : 1);
// Starlight comes from everything you have ever earned, so each galaxy has to outgrow the ones before it.
const lightOf = x => x < GALAXY_AT * .999 ? 0 : GAL.first * (x / GALAXY_AT) ** GAL.pow;
export const starGain = (run = S.sys.ignis.run) => Math.floor(Math.max(0, lightOf(S.gal.life + run) - lightOf(S.gal.life)) * starBoost() + 1e-9);
export const starNext = () => Math.max(S.gal.life ? 0 : GALAXY_AT, (((starGain() + 1) / starBoost() + lightOf(S.gal.life)) / GAL.first) ** (1 / GAL.pow) * GALAXY_AT - S.gal.life);
export const freeStars = () => S.gal.stars - S.gal.spent;
export const armCount = i => NODES.reduce((a, n) => a + (n.arm === i && S.gal.own[n.id] ? 1 : 0), 0);
export const nodeCost = n => Math.round(n.cost * (n.grow || 1) ** g(n.id));
export const nodeOwned = n => g(n.id) > 0 && !n.grow;
export const nodeOpen = n => n.need.every(id => g(id));
export const nodesReady = () => NODES.filter(n => !nodeOwned(n) && nodeOpen(n) && nodeCost(n) <= freeStars());
export function buyNode(n) {
  const c = nodeCost(n); if (nodeOwned(n) || !nodeOpen(n) || freeStars() < c) return null;
  S.gal.spent += c; S.gal.own[n.id] = g(n.id) + 1; if (n.aspect) S.gal.aspect = n.id;
  if (n.id === 'keep1' || n.id === 'keep3') WORLDS.forEach(keepsakes); if (n.id === 'memory') toolmemory();
  if (n.id === 'crew') for (const id of S.unlocked) for (let i = 0; i < 3; i++) S.worlds[id].m[i] = Math.max(10, S.worlds[id].m[i]);
  if (n.id === 'roads' || n.id === 'rift') { syncGates(); emit('gate', n.id === 'roads' ? 'vigil' : 'ton'); }
  fillGoals(); recalc(); return {cost: c, done: n.arm >= 0 && armCount(n.arm) >= ARM_SIZE ? ARMS[n.arm] : null};
}
export function setAspect(id) { if (!g(id)) return false; S.gal.aspect = id; recalc(); return true; }
export const starStage = () => g('phoenix') ? 6 : Math.min(5, Math.ceil(armCount(3) * .55));
export function newGalaxy() {
  const gain = starGain(); if (gain < 1) return 0;
  const G = S.gal, old = S.sys; G.stars += gain; G.life += old.ignis.run; G.n++; G.time = G.caught = G.drip = 0; S.heat = 0; R.buffs = {}; combo = swing = 0;
  S.sys = {ignis: freshSys(), vigil: freshSys(), ton: freshSys()}; if (g('phoenix')) for (const k in old) S.sys[k].inv = old[k].inv;
  for (const w of WORLDS) { const {look, own, earned, st} = S.worlds[w.id]; S.worlds[w.id] = {...freshWorld(), look, own, earned, st: g('rooted') ? st : null}; }
  S.unlocked = []; S.cur = 'home'; syncGates(); openWorld(WORLD.home); toolmemory(); if (g('pockets')) giveCaps(5);
  S.goals = S.goals.filter(x => x.t !== 'own' && x.t !== 'earn' && x.t !== 'tool'); fillGoals(); recalc(); xp(200); return gain;
}

// ───────── time
let slow = 0, hadOver = false, turn = 0, lastMood = 0;
export function tick(dt) {
  R.clock += dt; S.stats.time += dt; let ended = false;
  for (const k in R.buffs) if (R.buffs[k].until <= R.clock) { delete R.buffs[k]; ended = true; emit('buffEnd', k); }
  if (ended) recalc(); if (ended && g('bang') && hadOver && !buff('over')) emit('bang', everything(180)); hadOver = buff('over'); const before = S.gal.time; S.gal.time += dt; if (g('kindle') && before < 600 && S.gal.time >= 600) recalc();
  for (const w of WORLDS) if (R.world[w.id]) earn(w.sys, R.world[w.id] * dt, w.id);
  const mood = idling() ? 2 : tapping() ? 1 : 0; if (mood !== lastMood) { lastMood = mood; if (relicSum('idle') || relicSum('busy')) recalc(); }
  if (!isOver() && !g('coals')) S.heat = Math.max(0, S.heat - dt * .035);
  if ((slow += dt) > .5) { slow = 0; checkUnlocks(); checkTrophies(); habits(); }
}
// The tree's helpers: goals that claim themselves, a factory that builds itself, an inventor that never stops.
function habits() {
  if (g('tidy')) for (let i = S.goals.length - 1; i >= 0; i--) if (goalDone(S.goals[i])) { const r = claimGoal(i); emit('claimed', r); }
  if (g('patience') || g('winds') || g('wrists') || relicSum('old') || relicSum('young')) { if (++turn % 10 === 0) recalc(); }
  if (g('drip')) { G_drip(); }
  for (const sys of Object.keys(SYSTEMS)) {
    const k = S.sys[sys]; if (!k.res) continue;
    if (g('inventor') && !S.gal.off.inventor) for (const u of upgrades(sys).ready) { if (u.cost > k.res * .5 || !buyUpgrade(u, sys, true)) break; emit('invented', u); }
    if (g('builder') && !S.gal.off.builder) for (let n = 0; n < 6; n++) { let best = null; for (const w of sysWorlds(sys)) if (isOpen(w.id)) w.machines.forEach((m, i) => { const c = machineCost(w, i); if (c < k.res * .1 && (!best || c < best.c)) best = {w, i, c}; }); if (!best) break; const r = buyMachine(best.w, best.i, '1', true); if (r) emit('built', r); }
  }
}
function G_drip() { const G = S.gal; G.drip += starGain() * .01 / 120; if (G.drip >= 1) { const n = Math.floor(G.drip); G.drip -= n; G.stars += n; recalc(); emit('drip', n); } }
export function trophyStats() {
  const all = Object.values(S.worlds);
  return {...S.stats, machines: all.reduce((a, w) => a + w.m.reduce((x, y) => x + y, 0), 0), worlds: S.unlocked.length, stations: all.filter(w => w.st).length, galaxies: S.gal.n, nodes: Object.keys(S.gal.own).length, arms: ARMS.filter((_, i) => armCount(i) >= ARM_SIZE).length,
    relics: Object.keys(S.relics).length, level: S.level, looks: all.reduce((a, w) => a + w.own.length, 0)};
}
function checkTrophies() {
  const s = trophyStats(), have = new Set(S.trophies); let got = false;
  for (const t of TROPHIES) if (!have.has(t.id) && t.check(s)) { S.trophies.push(t.id); got = true; emit('trophy', t); }
  if (got) { recalc(); xp(20); }
}
export function offline(secs) {
  const cap = (8 + 12 * g('night')) * 3600, t = Math.min(secs, cap), eff = (g('night') ? 1 : .5) * (1 + relicSum('off')); if (t < 60) return null;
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
  for (const k of ['caps', 'pity', 'goalsDone']) f[k] = int(d[k]);
  f.xp = num(d.xp); f.level = Math.max(1, int(d.level, 1e5)); f.heat = num(d.heat, 0, .99); f.intro = int(d.intro, INTRO.length);
  const q0 = d.gal || {}; for (const n of NODES) { const c = int(q0.own?.[n.id], n.grow ? 500 : 1); if (c && (n.bridge ? n.need.some(id => f.gal.own[id]) : n.need.every(id => f.gal.own[id]))) f.gal.own[n.id] = c; }
  for (const k of ['n', 'stars', 'caught']) f.gal[k] = int(q0[k], 1e15); f.gal.life = num(q0.life); f.gal.time = num(q0.time); f.gal.drip = num(q0.drip, 0, 1); f.gal.aspect = NODE[q0.aspect]?.aspect && f.gal.own[q0.aspect] ? q0.aspect : null; f.gal.off = {builder: q0.off?.builder === true, inventor: q0.off?.inventor === true};
  // Saves from before the Galaxy: rebirths and sparks become Starlight, and opened systems stay open.
  if (!d.gal && d.rebirths > 0) { f.gal.stars = Math.min(400, 5 + int(d.rebirths) * 3 + Math.floor(Math.sqrt(int(d.sparks)))); f.gal.n = 1; f.gal.life = num(d.stats?.best, 1e10); const give = ['first', ...(d.gates?.vigil === true ? ['skies', 'roads'] : []), ...(d.gates?.ton === true ? ['rift'] : [])]; for (const id of give) f.gal.own[id] = 1; f.gal.stars += give.reduce((a, id) => a + NODE[id].cost, 0); }
  // Relics used to work without a loadout: anyone who had some and a lit galaxy gets the Reliquary for free.
  const had = Object.keys(RELIC).filter(id => int(d.relics?.[id]) > 0); if (!Array.isArray(d.loads) && had.length && f.gal.own.first && !f.gal.own.vault) { f.gal.own.vault = 1; f.gal.stars += NODE.vault.cost; }
  f.gal.spent = NODES.reduce((a, n) => { for (let i = 0; i < (f.gal.own[n.id] || 0); i++) a += Math.round(n.cost * (n.grow || 1) ** i); return a; }, 0); f.gal.stars = Math.max(f.gal.stars, f.gal.spent);
  f.gates = {vigil: !!f.gal.own.roads, ton: !!f.gal.own.rift};
  f.unlocked = ['home', ...WORLDS.filter(w => w.id !== 'home' && Array.isArray(d.unlocked) && d.unlocked.includes(w.id) && (w.sys === 'ignis' || f.gates[w.sys])).map(w => w.id)];
  f.cur = f.unlocked.includes(d.cur) ? d.cur : 'home';
  for (const r of RELICS) { const n = int(d.relics?.[r.id], RELIC_MAX); if (n) f.relics[r.id] = n; }
  f.load = int(d.load, 2); if (Array.isArray(d.loads)) f.loads = [0, 1, 2].map(i => [...new Set(Array.isArray(d.loads[i]) ? d.loads[i] : [])].filter(id => typeof id === 'string' && f.relics[id]).slice(0, 7));
  else { const T = Object.keys(RARITY); f.loads[0] = Object.keys(f.relics).sort((a, b) => T.indexOf(RELIC[b].r) - T.indexOf(RELIC[a].r) || f.relics[b] - f.relics[a]).slice(0, 2); }
  for (const k in f.stats) f.stats[k] = num(d.stats?.[k]);
  f.trophies = TROPHIES.filter(t => Array.isArray(d.trophies) && d.trophies.includes(t.id)).map(t => t.id);
  f.buy = ['1', '10', 'next', 'max'].includes(d.buy) ? d.buy : '1';
  if (Array.isArray(d.goals)) f.goals = d.goals.filter(g => g && typeof g.text === 'string' && g.n > 0 && (g.t !== 'own' || WORLD[g.world]?.machines[g.i]) && (g.t !== 'over' || f.gal.own.over)).slice(0, 2)
    .map(g => ({t: String(g.t), n: num(g.n, 1), text: g.text.slice(0, 80), hint: typeof g.hint === 'string' ? g.hint.slice(0, 80) : undefined, p: num(g.p), xp: num(g.xp, 20, 100), secs: num(g.secs, 0, 120), flat: num(g.flat, 0, 500), world: g.world, i: g.i, id: g.id}));
  const q = d.set || {}; f.set = {sfx: num(q.sfx, .7, 1), music: num(q.music, .4, 1), shake: q.shake !== false, numbers: q.numbers !== false, quality: ['auto', 'high', 'low'].includes(q.quality) ? q.quality : 'auto'};
  f.t = Number.isFinite(d.t) ? d.t : Date.now(); S = f; recalc(); fillGoals(); return true;
}
export function reset() { const keep = S.set; S = fresh(); S.set = keep; R.buffs = {}; recalc(); fillGoals(); }

const UNITS = ['', 'K', 'M', 'B', 'T', 'Qa', 'Qi', 'Sx', 'Sp', 'Oc', 'No', 'Dc', 'Ud', 'Dd', 'Td', 'Qad', 'Qid', 'Sxd', 'Spd', 'Ocd', 'Nod', 'Vg'];
export function fmt(n) {
  if (!Number.isFinite(n)) return '∞'; if (n < 0) n = 0;
  if (n < 1000) return n < 10 && n % 1 > .04 ? n.toFixed(1) : String(Math.floor(n + 1e-9));
  const e = Math.min(UNITS.length - 1, Math.floor(Math.log10(n) / 3 + 1e-9)); let v = n / 1000 ** e;
  if (v >= 1e4) return n.toExponential(2).replace('+', '');
  return (v < 10 ? (Math.floor(v * 100) / 100).toFixed(2) : v < 100 ? (Math.floor(v * 10) / 10).toFixed(1) : String(Math.floor(v))) + UNITS[e];
}
export const fmtTime = s => s < 60 ? Math.ceil(s) + 's' : s < 3600 ? Math.floor(s / 60) + 'm ' + Math.floor(s % 60) + 's' : Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm';
