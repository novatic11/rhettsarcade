// The whole game in one object, plus saving and loading it.
import { planetBody, byId, clock, universeSeed, chart, observed, surveyed, favorites, ensureBody, reveal, sectorStar, addBody, moveWorlds, trueName, rootOf, CELESTIAL_SCALE } from './worlds.js';
import { types, farmType, emptyStock, stationPower, compatible, portsOf, typeOf, stationKinds, capacity } from './economy.js';
import { validDesign, shipProblem, emptyShip } from './parts.js';

export const SAVE_KEY = 'rustbound-save-v1', START_CREDITS = 700, EMERGENCY_MS = 5 * 60 * 1000, EMERGENCY_CREDITS = 500;
export const G = {
  credits: START_CREDITS, buildings: [], connections: [], stations: [], gates: [], colony: planetBody,
  lander: { id: 'lander', type: 'lander', name: 'Crashed lander', body: planetBody, angle: 14 * Math.PI / 180, stock: { energy: 0, ore: 0, metal: 0, gas: 0 }, receiving: {}, state: 'grounded', elevation: 0, flightTime: 0, design: null, rover: false, emergencyReadyAt: Date.now() + EMERGENCY_MS },
  flight: null, nextId: 1, nextStation: 1, nextGate: 1, autoWire: true, autoExport: false, target: null,
  tutorial: '', done: [], salvaged: {}, visited: ['planet'], tips: [],
  stats: { earned: 0, launches: 0, landings: 0, crashes: 0, salvage: 0, printed: 0, jumps: 0, hyper: 0, perfect: 0, observed: 0, wired: 0, played: 0 },
  audio: { music: true, sound: true }, paused: false,
  get flying() { return !!this.flight; }
};
export const entity = id => id === 'lander' ? G.lander : typeof id === 'string' ? G.stations.flatMap(s => s.modules).find(m => m.entity?.id === id)?.entity : G.buildings.find(b => b.id === id);
export const here = () => G.buildings.filter(b => b.body === G.colony);

// ---- Emergency refill: belongs to the ship, runs on real time.
export function emergencySeconds(ship, now = Date.now()) {
  if (!Number.isFinite(ship.emergencyReadyAt) || ship.emergencyReadyAt < 0 || ship.emergencyReadyAt > now + EMERGENCY_MS) ship.emergencyReadyAt = now + EMERGENCY_MS;
  return Math.max(0, Math.ceil((ship.emergencyReadyAt - now) / 1000));
}
/** Tops the ship up to 40 fuel (or its tank size) and pays 500 credits. Returns the fuel, or null while recharging. */
export function emergencyRefill(now = Date.now()) {
  const ship = G.lander;
  if (G.flight?.death || emergencySeconds(ship, now) > 0) return null;
  ship.emergencyReadyAt = now + EMERGENCY_MS;
  ship.stock.gas = Math.max(ship.stock.gas || 0, Math.min(40, capacity(ship, 'gas')));
  if (G.flight?.ship) G.flight.ship.fuel = ship.stock.gas;
  G.credits += EMERGENCY_CREDITS;
  return ship.stock.gas;
}

// ---- Making things
export function newBuilding(type, body, angle, id = G.nextId++) {
  const b = { id, type, body, angle, name: types[type].name, stock: emptyStock(), rate: 0, power: 1 };
  if (type === 'observatory') Object.assign(b, { level: 1, commissioned: false, job: null, last: '' });
  G.buildings.push(b); return b;
}
export function moduleEntity(station, m) {
  if (m.type !== 'farm' && !types[m.type]) return null;
  m.stock = { ...emptyStock(), ...m.stock };
  return m.entity = {
    id: `station_${station.id}_${m.id}`, type: m.type, name: stationKinds[m.type].name, station, module: m, angle: 0, rate: 0,
    get body() { return byId(station.host); }, get stock() { return m.stock; }, get power() { return m.power || 0; }, set power(v) { m.power = v; },
    get draft() { return m.draft; }, set draft(v) { m.draft = v; }, get hangar() { return m.hangar; }, set hangar(v) { m.hangar = v; }, get printJob() { return m.printJob; }, set printJob(v) { m.printJob = v; }
  };
}
export function link(from, outId, to, inId) {
  const out = portsOf(from).find(p => p.id === outId), input = portsOf(to).find(p => p.id === inId);
  if (!out || !input || from === to || !compatible(out, input, to)) return null;
  const old = G.connections.find(c => c.from === from && c.out.id === outId && c.to === to && c.in.id === inId); if (old) return old;
  const c = { from, out, to, in: input, resource: out.resource }; G.connections.push(c); return c;
}
export const unlink = keep => { G.connections = G.connections.filter(c => !keep(c)); };

// ---- Stations
export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]];
export const exitsOf = m => m.type === 'core' ? [0, 1, 2, 3] : m.type === 'tunnel' ? [m.dir, (m.dir + 2) % 4] : m.type === 'junction' ? [(m.dir + 1) % 4, (m.dir + 2) % 4, (m.dir + 3) % 4] : [0, 1, 2, 3];
const num = Number.isFinite, int = Number.isInteger;
const stockOK = s => !!s && typeof s === 'object' && Object.values(s).every(n => num(n) && n >= 0);
const designOK = d => d === null || validDesign(d) && !shipProblem(d);
const hangarOK = h => !!h && designOK(h.design) && num(h.fuel) && h.fuel >= 0;
const jobOK = j => !!j && validDesign(j.design) && !shipProblem(j.design) && num(j.time) && j.time >= 0 && j.time < 4;
export function validStation(s) {
  if (!s || !int(s.id) || s.id < 1 || !byId(s.host)?.gravity || !num(s.radius) || !num(s.phase) || s.radius < byId(s.host).radius + 600 || !Array.isArray(s.modules) || !s.modules.length || s.modules.length > 256 || !Array.isArray(s.wires) || s.wires.length > 768) return false;
  const ids = new Set(), places = new Map();
  for (const m of s.modules) { if (!int(m.id) || m.id < 1 || ids.has(m.id) || !(Object.hasOwn(stationKinds, m.type) || m.type === 'antishop') || !int(m.x) || !int(m.y) || Math.abs(m.x) > 255 || Math.abs(m.y) > 255 || ![0, 1, 2, 3].includes(m.dir) || places.has(m.x + ',' + m.y) || m.stock && !stockOK(m.stock)) return false; ids.add(m.id); places.set(m.x + ',' + m.y, m); }
  const cores = s.modules.filter(m => m.type === 'core'); if (cores.length !== 1 || cores[0].x || cores[0].y) return false;
  const seen = new Set([cores[0]]), queue = [cores[0]];
  while (queue.length) { const m = queue.pop(); for (const d of exitsOf(m)) { const o = places.get((m.x + DIRS[d][0]) + ',' + (m.y + DIRS[d][1])); if (o && !seen.has(o) && exitsOf(o).includes((d + 2) % 4)) { seen.add(o); queue.push(o); } } }
  return seen.size === s.modules.length;
}
export function restoreStation(s) {
  if (!validStation(s)) return null;
  const station = { id: s.id, host: s.host, radius: s.radius, phase: s.phase, antimatter: 0, wires: [], modules: s.modules.map(m => ({ id: m.id, type: m.type, x: m.x, y: m.y, dir: m.dir, stock: m.stock, draft: validDesign(m.draft) ? m.draft : undefined, hangar: hangarOK(m.hangar) ? m.hangar : null, printJob: jobOK(m.printJob) ? m.printJob : null })) };
  // Old station shops become warehouses, and their 5,000 credits come back.
  for (const m of station.modules) if (m.type === 'antishop') { m.type = 'antiwarehouse'; G.credits += 5000; }
  const farm = station.modules.find(m => m.type === 'farm');
  if (!s.antiStockMigrated && farm && !farm.stock && num(s.antimatter)) farm.stock = { antimatter: Math.max(0, s.antimatter) };
  for (const m of station.modules) moduleEntity(station, m);
  for (const w of s.wires) { const a = station.modules.find(m => m.id === w.from), b = station.modules.find(m => m.id === w.to); if (a?.type === 'array' && ['farm', 'antimill'].includes(b?.type) && [0, 1, 2].includes(w.port) && !station.wires.some(o => o.from === w.from && o.port === w.port)) station.wires.push({ from: w.from, port: w.port, to: w.to }); }
  G.stations.push(station); stationPower(station); return station;
}

// ---- Player wormholes
export function restoreGates(list) {
  const saved = Array.isArray(list) ? list.slice(0, 128) : [];
  for (const g of saved) {
    const host = byId(g?.orbit?.parent), other = saved.find(p => p.id === g.pair && p.pair === g.id), twin = byId(other?.orbit?.parent);
    if (!/^anti_gate_\d+_[ab]$/.test(g?.id) || byId(g.id) || !host || !twin || host === twin || rootOf(host) !== rootOf(twin) || ![g.orbit.radius, g.orbit.speed, g.orbit.phase].every(num)) continue;
    addGate({ id: g.id, name: String(g.name).slice(0, 60), pair: g.pair, destination: g.destination, orbit: { parent: host.id, radius: g.orbit.radius, speed: g.orbit.speed, phase: g.orbit.phase } });
  }
  G.nextGate = Math.max(0, ...G.gates.map(g => +g.id.split('_')[2])) + 1;
}
export function addGate(data) { const g = { ...data, kind: 'wormhole', theme: 'wormhole', color: '#a4eadb', role: 'Wormhole', description: '', playerGate: true, radius: 500, gravity: 0, landable: false, x: 0, y: 0, vx: 0, vy: 0 }; G.gates.push(g); addBody(g); reveal(g); return g; }

// ---- Save
const pack = b => ({ id: b.id, type: b.type, body: b.body.id, angle: b.angle, stock: b.stock, ...(b.type === 'observatory' ? { observatoryLevel: b.level, commissioned: b.commissioned, observationJob: b.job, lastObservation: b.last } : {}), ...(['mill', 'antimill'].includes(b.type) ? { draft: b.draft, hangar: b.hangar, printJob: b.printJob } : {}) });
export function snapshot() {
  const s = G.lander, f = G.flight;
  return {
    version: 1, edition: 2, worldScale: CELESTIAL_SCALE, savedAt: Date.now(),
    universe: { seed: universeSeed, generatorVersion: 1, starPlacementVersion: 3, observed: [...observed], surveyedSystems: [...surveyed], discovered: [...chart.values()].filter(b => observed.has(b.id)).map(b => [b.sector.x, b.sector.y]), favorites: [...favorites] },
    conveniences: { autoWire: G.autoWire, autoExport: G.autoExport, target: G.target }, tutorialChoice: G.tutorial, credits: G.credits, moonTime: clock.t, colonyBody: G.colony.id,
    objectives: G.done, salvaged: G.salvaged, visited: G.visited, tips: G.tips, stats: G.stats,
    stations: G.stations.map(t => ({ id: t.id, host: t.host, radius: t.radius, phase: t.phase, antimatter: t.antimatter, antiStockMigrated: true, wires: t.wires, modules: t.modules.map(({ id, type, x, y, dir, stock, draft, hangar, printJob }) => ({ id, type, x, y, dir, stock, draft, hangar, printJob })) })),
    playerGates: G.gates.map(({ id, pair, destination, orbit, radius, kind, playerGate, ...g }) => ({ id, name: trueName(byId(id)), pair, destination, orbit: { ...orbit }, radius, kind, playerGate })),
    buildings: G.buildings.map(pack),
    connections: G.connections.map(c => ({ from: c.from.id, output: c.out.id, to: c.to.id, input: c.in.id })),
    lander: { emergencyReadyAt: s.emergencyReadyAt, body: s.body.id, name: s.name, design: s.design, angle: s.angle, stock: s.stock, state: s.state, elevation: s.elevation, flightTime: s.flightTime, rover: s.rover },
    ascent: f && { time: f.time, origin: f.origin.id, launchFuel: f.launchFuel, flight: f.ship && { ...f.ship, body: undefined }, landing: f.landing && { crashed: f.landing.crashed }, death: f.death && { hazard: f.death.hazard }, stationDock: f.dock, hyperWarp: f.warp },
    audio: G.audio
  };
}
let locked = false;
export function save() {
  if (locked) return true;
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(snapshot())); save.ok = true; } catch { save.ok = false; }
  return save.ok;
}
/** Swap the save for another one and restart; nothing may overwrite it on the way out. */
export function replaceSave(raw) { locked = true; localStorage.setItem(SAVE_KEY, raw); location.reload(); }
export function readSave() { try { return JSON.parse(localStorage.getItem(SAVE_KEY) || 'null'); } catch { return null; } }
export const looksLikeSave = d => !!d && d.version === 1 && Array.isArray(d.buildings) && Array.isArray(d.connections) && num(d.credits) && d.credits >= 0 && stockOK(d.lander?.stock) && num(d.moonTime) && (!d.universe || int(d.universe.seed));

/** Loads a save into G. Accepts every save the original game made. Returns false when there is nothing usable. */
export function load(d) {
  const u = d?.universe;
  for (const id of u?.surveyedSystems || []) if (/^(?:star|vesper|g_-?\d+_-?\d+)$/.test(id)) surveyed.add(id);
  for (const id of u?.observed || []) if (typeof id === 'string' && /^(?:[a-z]+|g_-?\d+_-?\d+(?:_p\d+(?:_m\d+)?|_gate)?)$/.test(id)) observed.add(id);
  for (const cell of u?.discovered || []) if (Array.isArray(cell) && cell.length === 2 && cell.every(n => Number.isSafeInteger(n) && Math.abs(n) < 1e7)) sectorStar(...cell);
  for (const id of u?.favorites || []) if (typeof id === 'string') favorites.add(id);
  if (!looksLikeSave(d)) return false;
  const a = d.ascent, scaled = (d.worldScale || 1) !== CELESTIAL_SCALE;
  for (const id of [d.colonyBody, d.lander.body, a?.origin, a?.flight?.autopilot?.target, a?.hyperWarp?.target, ...(d.playerGates || []).map(g => g?.orbit?.parent), ...d.buildings.map(b => b.body), ...(d.stations || []).map(s => s.host)]) if (typeof id === 'string') { ensureBody(id); if (!u?.observed && byId(id)) reveal(byId(id)); }
  const land = id => byId(id)?.landable ? byId(id) : planetBody;
  G.credits = d.credits; clock.t = d.moonTime * (scaled ? Math.sqrt(CELESTIAL_SCALE / (d.worldScale || 1)) : 1);
  G.tutorial = ['done', 'skipped'].includes(d.tutorialChoice) ? d.tutorialChoice : '';
  G.autoWire = d.conveniences?.autoWire !== false; G.autoExport = d.conveniences?.autoExport === true; G.target = typeof d.conveniences?.target === 'string' ? d.conveniences.target : null;
  G.audio = { music: d.audio?.music !== false, sound: d.audio?.sound !== false };
  G.done = Array.isArray(d.objectives) ? d.objectives.filter(x => typeof x === 'string') : []; G.tips = Array.isArray(d.tips) ? d.tips : [];
  if (d.salvaged && typeof d.salvaged === 'object') for (const k in d.salvaged) if (Array.isArray(d.salvaged[k])) G.salvaged[k] = d.salvaged[k].filter(int);
  for (const k in G.stats) if (num(d.stats?.[k]) && d.stats[k] >= 0) G.stats[k] = d.stats[k];
  for (const s of (d.stations || []).slice(0, 128)) if (!G.stations.some(o => o.id === s?.id)) restoreStation(s);
  G.nextStation = Math.max(0, ...G.stations.map(s => s.id)) + 1;
  restoreGates(d.playerGates);
  for (const s of d.buildings) {
    if (!Object.hasOwn(types, s.type) || !int(s.id) || s.id < 1 || G.buildings.some(b => b.id === s.id) || !byId(s.body)?.landable || !num(s.angle) || !stockOK(s.stock)) continue;
    const b = newBuilding(s.type, byId(s.body), s.angle, s.id); Object.assign(b.stock, s.stock);
    if (s.type === 'observatory') { const t = s.observationJob; Object.assign(b, { level: [1, 2, 3].includes(s.observatoryLevel) ? s.observatoryLevel : 1, commissioned: s.commissioned === true, last: typeof s.lastObservation === 'string' ? s.lastObservation.slice(0, 160) : '', job: t && num(t.time) && t.time >= 0 && t.time < 4 ? { targets: (Array.isArray(t.targets) ? t.targets : [t.target]).filter(x => typeof x === 'string').slice(0, 5), time: t.time } : null }); for (const id of b.job?.targets || []) ensureBody(id); }
    if (['mill', 'antimill'].includes(s.type)) Object.assign(b, { draft: validDesign(s.draft) ? s.draft : emptyShip(), hangar: hangarOK(s.hangar) ? s.hangar : null, printJob: jobOK(s.printJob) ? s.printJob : null });
  }
  G.nextId = Math.max(0, ...G.buildings.map(b => b.id)) + 1;
  const ship = G.lander, l = d.lander;
  Object.assign(ship, { emergencyReadyAt: l.emergencyReadyAt, body: land(l.body), angle: num(l.angle) ? l.angle : ship.angle, design: l.design && designOK(l.design) ? l.design : null, state: ['grounded', 'lifting', 'hovering', 'landed', 'crashed'].includes(l.state) ? l.state : 'landed', elevation: num(l.elevation) ? l.elevation : 0, flightTime: num(l.flightTime) ? l.flightTime : 0, rover: l.rover === true });
  Object.assign(ship.stock, l.stock); ship.name = ship.design?.name || (ship.state === 'grounded' ? 'Crashed lander' : 'Lander'); ship.elevation = ship.state === 'hovering' ? 72 : 0; if (ship.state === 'lifting') ship.flightTime = 0;
  G.colony = land(d.colonyBody); emergencySeconds(ship);
  G.visited = [...new Set(['planet', ...(Array.isArray(d.visited) ? d.visited.filter(x => typeof x === 'string') : []), ...G.buildings.map(b => b.body.id), ship.body.id])];
  moveWorlds(0, G.colony);
  if (a) loadFlight(a, scaled || (u?.starPlacementVersion || 1) < 3 && u, land);
  for (const c of d.connections) { const from = entity(c.from), to = entity(c.to); if (from && to) link(from, c.output, to, c.input); }
  return true;
}
function loadFlight(a, outdated, land) {
  const ship = G.lander, s = a.flight, settle = () => Object.assign(ship, { state: 'landed', elevation: 0 });
  const ok = s && ['x', 'y', 'vx', 'vy', 'heading', 'fuel'].every(k => num(s[k]));
  // Flights saved mid-crash, mid-touchdown, or on a much older map end safely on the ground.
  if (!ok || a.landing || a.death || outdated) {
    if (a.death || outdated) Object.assign(ship, { body: planetBody, angle: 14 * Math.PI / 180 });
    settle(); if (!ok && num(a.launchFuel)) ship.stock.gas = Math.max(ship.stock.gas, a.launchFuel); G.colony = ship.body; return;
  }
  ship.state = 'orbiting';
  G.flight = { time: 16, origin: land(a.origin), launchFuel: s.fuel, zoom: 1, zoomTarget: 1, ship: { x: s.x, y: s.y, vx: s.vx, vy: s.vy, heading: s.heading, fuel: Math.max(0, s.fuel), heat: num(s.heat) ? s.heat : 0, throttle: 0, trimSpent: num(s.trimSpent) ? s.trimSpent : 0, orbitBody: s.orbitBody, declined: null } };
  if (s.autopilot && byId(s.autopilot.target)) G.flight.ship.autopilot = { target: s.autopilot.target, mode: s.autopilot.mode };
  const k = a.stationDock, st = G.stations.find(x => x.id === k?.station); if (st?.modules.some(m => m.id === k.module && m.type === 'dock')) G.flight.dock = { station: k.station, module: k.module, time: 3, fromX: 0, fromY: 0 };
}
export { farmType, typeOf };
