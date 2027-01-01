// Production, storage and wiring. Nothing here touches the page, so tests can run it directly.
import { planetBody, rootOf, starYield, byId } from './worlds.js';
import { shipStats, has, isAnti } from './parts.js';

export const resourceColors = { energy: '#f7c967', ore: '#84b5ac', metal: '#c9cfca', gas: '#df6556', fuel: '#eaa878', antimatter: '#b7a0ff' };
export const METAL_PRICE = 5, ANTI_PRICE = 250, PRINT_TIME = 4, PRINT_GAS = 40, REFUND = .75;
export const types = {
  solar: { name: 'Solar panel', cost: 75, baseline: 93, output: 'energy', rate: 6, recipe: {}, ports: [{ id: 'energy-out', resource: 'energy', direction: 'out', x: 38, y: -24 }] },
  drill: { name: 'Drill', cost: 120, baseline: 94, output: 'ore', rate: 2, recipe: { energy: .5 }, powerDemand: 1, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -38, y: -28 }, { id: 'ore-out', resource: 'ore', direction: 'out', x: 38, y: -28 }] },
  refinery: { name: 'Metal refinery', cost: 200, baseline: 91, output: 'metal', rate: 1, recipe: { energy: 2, ore: 2 }, powerDemand: 2, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -43, y: -49 }, { id: 'ore-in', resource: 'ore', direction: 'in', x: -43, y: -24 }, { id: 'metal-out', resource: 'metal', direction: 'out', x: 43, y: -28 }] },
  gaswell: { name: 'Gas Well', cost: 25, baseline: 94, output: 'gas', rate: 2, recipe: { energy: .5 }, powerDemand: 1, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -43, y: -32 }, { id: 'gas-out', resource: 'gas', direction: 'out', x: 43, y: -24 }] },
  refueler: { name: 'Refueler Station', cost: 150, baseline: 94, output: 'fuel', rate: 5, recipe: { energy: .2, gas: .4 }, powerDemand: 1, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -42, y: -53 }, { id: 'gas-in', resource: 'gas', direction: 'in', x: -42, y: -24 }, { id: 'fuel-out', resource: 'fuel', direction: 'out', x: 43, y: -39 }] },
  mill: { name: 'Mill', cost: 250, baseline: 94, output: 'metal', rate: 0, recipe: {}, powerDemand: 3, inputRates: { metal: 4, gas: 4 }, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -43, y: -62 }, { id: 'metal-in', resource: 'metal', direction: 'in', x: -43, y: -35 }, { id: 'gas-in', resource: 'gas', direction: 'in', x: 43, y: -35 }] },
  exporter: { name: 'Metal Exporter', cost: 5, baseline: 94, artCenter: 110, output: 'metal', rate: 0, recipe: {}, inputRates: { metal: 20 }, sink: true, ports: [{ id: 'metal-in', resource: 'metal', direction: 'in', x: -104, y: -67 }] },
  battery: { name: 'Battery Bank', cost: 90, baseline: 94, output: 'energy', rate: 0, recipe: {}, storage: true, sink: true, inputRates: { energy: 20 }, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -43, y: -35 }, { id: 'energy-out', resource: 'energy', direction: 'out', x: 43, y: -35 }] },
  reservoir: { name: 'Gas Reservoir', cost: 100, baseline: 94, output: 'gas', rate: 0, recipe: {}, storage: true, sink: true, inputRates: { gas: 20 }, ports: [{ id: 'gas-in', resource: 'gas', direction: 'in', x: -43, y: -35 }, { id: 'gas-out', resource: 'gas', direction: 'out', x: 43, y: -35 }] },
  warehouse: { name: 'Ore Warehouse', cost: 80, baseline: 94, output: 'ore', rate: 0, recipe: {}, storage: true, sink: true, inputRates: { ore: 20 }, ports: [{ id: 'ore-in', resource: 'ore', direction: 'in', x: -43, y: -35 }, { id: 'ore-out', resource: 'ore', direction: 'out', x: 43, y: -35 }] },
  observatory: { name: 'Observatory', cost: 1000, baseline: 94, output: 'energy', rate: 0, recipe: {}, powerDemand: 6, ports: [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -43, y: -30 }] },
  antishop: { name: 'Anti-Shop', cost: 5000, baseline: 94, output: 'antimatter', rate: 0, recipe: {}, sink: true, inputRates: { antimatter: 20 }, ports: [{ id: 'anti-in', resource: 'antimatter', direction: 'in', x: -95, y: 0 }, { id: 'anti-out', resource: 'antimatter', direction: 'out', x: 95, y: 0 }] },
  antiwarehouse: { name: 'Antimatter Warehouse', cost: 0, anti: 75, baseline: 94, output: 'antimatter', rate: 0, recipe: {}, storage: true, sink: true, inputRates: { antimatter: 20 }, ports: [{ id: 'anti-in', resource: 'antimatter', direction: 'in', x: -95, y: 0 }, { id: 'anti-out', resource: 'antimatter', direction: 'out', x: 95, y: 0 }] },
  antiexporter: { name: 'Antimatter Exporter', cost: 0, anti: 120, baseline: 94, output: 'antimatter', rate: 0, recipe: {}, sink: true, inputRates: { antimatter: 20 }, ports: [{ id: 'anti-in', resource: 'antimatter', direction: 'in', x: -95, y: 0 }] },
  antimill: { name: 'Anti-Mill', cost: 0, anti: 250, baseline: 94, output: 'antimatter', rate: 0, recipe: {}, powerDemand: 8, inputRates: { antimatter: 20 }, ports: [{ id: 'anti-in', resource: 'antimatter', direction: 'in', x: -95, y: 0 }, { id: 'energy-in', resource: 'energy', direction: 'in', x: -95, y: -45 }] },
  concentrator: { name: 'Wormhole Concentrator', cost: 0, anti: 350, baseline: 94, output: 'antimatter', rate: 0, recipe: {}, inputRates: { antimatter: 20 }, ports: [{ id: 'anti-in', resource: 'antimatter', direction: 'in', x: -95, y: 0 }] }
};
export const stationKinds = {
  core: { name: 'Station core', cost: 4000 }, tunnel: { name: 'Tunnel', cost: 0 }, junction: { name: 'Three-way tunnel', cost: 0 }, dock: { name: 'Ship dock', cost: 500 },
  array: { name: 'Large solar array', cost: 1000 }, farm: { name: 'Antimatter farm', cost: 7500 },
  antiwarehouse: { name: 'Antimatter Warehouse', cost: 0 }, antiexporter: { name: 'Antimatter Exporter', cost: 0 }, antimill: { name: 'Anti-Mill', cost: 0 }, concentrator: { name: 'Wormhole Concentrator', cost: 0 }
};
/** A farm is a station module, but it stores and sends antimatter like any building. */
export const farmType = { name: 'Antimatter farm', output: 'antimatter', rate: 0, recipe: {}, ports: [{ id: 'anti-out', resource: 'antimatter', direction: 'out', x: 100, y: 0 }] };
export const typeOf = entity => entity.type === 'farm' ? farmType : types[entity.type];
export const emptyStock = () => ({ energy: 0, ore: 0, metal: 0, gas: 0, fuel: 0, antimatter: 0 });
export const BUILDING_SCALE = 2.25;
export const footprint = type => (type === 'exporter' ? 120 : 56) * BUILDING_SCALE;
export const isShip = entity => entity.type === 'lander';
export const landerFootprint = ship => Math.max(85, shipStats(ship.design).width / 2 + 20);

// ---- The ship as something you can plug wires into
export const recovered = ship => ['hovering', 'landed', 'crashed'].includes(ship.state);
export function shipPorts(ship) {
  if (!recovered(ship)) return ship.state === 'grounded' || ship.state === 'lifting' ? [{ id: 'energy-in', resource: 'energy', direction: 'in', x: -86, y: -28 }, { id: 'metal-in', resource: 'metal', direction: 'in', x: 86, y: -28 }] : dockedPorts(ship);
  return dockedPorts(ship);
}
function dockedPorts(ship) {
  const x = ship.design ? Math.max(86, Math.max(...ship.design.parts.map(p => p.x)) * 24 + 28) : 86, anti = isAnti(ship.design);
  const ports = [anti ? { id: 'anti-fuel-in', resource: 'antimatter', storageResource: 'gas', direction: 'in', x, y: -28 } : { id: 'gas-in', resource: 'gas', direction: 'in', x, y: -28 }, { id: 'energy-in', resource: 'energy', direction: 'in', x: -x, y: -28 }];
  if (has(ship.design, 'hyperdrive')) ports.push({ id: 'hyper-in', resource: 'antimatter', storageResource: 'hypercharge', direction: 'in', x: 0, y: -Math.max(60, shipStats(ship.design).height + 12) });
  return ports;
}
export const portsOf = entity => isShip(entity) ? shipPorts(entity) : typeOf(entity).ports;
export const portStore = port => port.storageResource || port.resource;
export const compatible = (out, input, target) => out.direction === 'out' && input.direction === 'in' && (out.resource === input.resource || out.resource === 'fuel' && isShip(target) && input.id === 'gas-in');

/** Heavier worlds cost more fuel to leave. Home is the 24-fuel baseline. */
export const launchCost = body => Math.round(24 * Math.max(.4, Math.min(1.3, .35 + .65 * (body.surfaceGravity || 1))));
export const launchNeed = body => Math.ceil(launchCost(body) * 40 / 24);

export function capacity(entity, resource) {
  if (resource === 'hypercharge') return 100;
  if (isShip(entity)) return resource === 'gas' ? shipStats(entity.design).fuel : resource === 'energy' ? 30 : resource === 'metal' ? 10 : 0;
  if (resource === 'antimatter') return { concentrator: 50, antimill: 2000, farm: 10000 }[entity.type] || 800;
  const type = typeOf(entity);
  if (type.storage) return 800;
  if (entity.type === 'observatory') return resource === 'energy' ? 125 : 0;
  if (entity.type === 'antimill') return 200;
  if (entity.type === 'mill') {
    // Only what the current design needs (plus a little), so a Mill never swallows the whole metal income.
    const s = shipStats(entity.draft?.parts.length ? entity.draft : null);
    return resource === 'energy' ? Math.max(40, s.energy) : resource === 'gas' ? PRINT_GAS * 2 : Math.max(60, s.metal);
  }
  return resource === type.output ? 120 : resource === 'energy' ? 20 : 40;
}
export function rateOf(building) {
  const key = { drill: 'ore', gaswell: 'gas', refinery: 'metal', solar: 'solar' }[building.type];
  return typeOf(building).rate * (key ? building.body?.resources?.[key] ?? 1 : 1);
}
/** How much of a resource an entity can take in each second. */
export function intake(entity, resource) {
  if (isShip(entity)) return { metal: 2, fuel: 5, antimatter: 20 }[resource] || 2;
  const type = typeOf(entity);
  if (resource === 'energy' && type.powerDemand) return type.powerDemand;
  return type.inputRates?.[resource] ?? rateOf(entity) * (type.recipe[resource] || 0);
}

// ---- One step of the simulation
function produce(b, dt) {
  const type = types[b.type], rate = rateOf(b), demand = type.powerDemand || 0, store = capacity(b, type.output);
  b.power = demand ? Math.min(1, Math.max(0, b.stock.energy) / (demand * dt)) : 1;
  let amount = Math.min(rate * dt * b.power, Math.max(0, store - b.stock[type.output]));
  for (const r in type.recipe) if (r !== 'energy') amount = Math.min(amount, b.stock[r] / type.recipe[r]);
  amount = Math.max(0, amount);
  for (const r in type.recipe) if (r !== 'energy') b.stock[r] = Math.max(0, b.stock[r] - amount * type.recipe[r]);
  if (demand && rate > 0) b.stock.energy = Math.max(0, b.stock.energy - demand * amount / rate);
  b.stock[type.output] += amount; b.rate = amount / dt;
}
/** Spends power on work that has no output, such as printing or observing. Returns useful seconds. */
export function powered(b, dt) {
  const demand = typeOf(b).powerDemand || 0, part = demand ? Math.min(1, Math.max(0, b.stock.energy) / (demand * dt)) : 1;
  b.power = part; b.stock.energy = Math.max(0, b.stock.energy - demand * dt * part); return dt * part;
}
/** Each output is shared equally; anything a full or slow input can't take goes round again. */
function transfer(world, resource, dt) {
  const sources = new Map(), budgets = new Map();
  for (const c of world.connections) {
    if (c.resource !== resource) continue;
    const store = portStore(c.in), key = c.to.id + ':' + store;
    if (!budgets.has(key)) budgets.set(key, { to: c.to, store, left: Math.max(0, Math.min(intake(c.to, resource) * dt, capacity(c.to, store) - (c.to.stock[store] || 0))) });
    if (!sources.has(c.from)) sources.set(c.from, new Set());
    sources.get(c.from).add(budgets.get(key));
  }
  for (const [from, targets] of sources) {
    // A docked ship waiting for antimatter goes before the exporters
    let available = Math.max(0, from.stock[resource] || 0), open = [...targets].filter(t => t.left > 1e-10); if (resource === 'antimatter' && open.some(t => isShip(t.to))) open = open.filter(t => isShip(t.to));
    while (available > 1e-10 && open.length) {
      const share = available / open.length; let moved = 0;
      for (const t of open) {
        const n = Math.min(share, t.left); t.left -= n; moved += n;
        t.to.stock[t.store] = (t.to.stock[t.store] || 0) + n;
        if (n > 0) from.busy = true;
        if (isShip(t.to)) t.to.receiving[t.store] = (t.to.receiving[t.store] || 0) + n / dt;
        else if (typeOf(t.to).sink) t.to.rate += n / dt;
      }
      available = Math.max(0, available - moved); open = open.filter(t => t.left > 1e-10);
    }
    from.stock[resource] = available;
  }
}
const each = (world, type, fn) => { for (const b of world.buildings) if (b.type === type) fn(b); };
/** Runs the whole economy for dt seconds. `on` receives the moments the game reacts to. */
export function tick(world, dt, on = {}) {
  if (!(dt > 0) || !Number.isFinite(dt)) return;
  const ship = world.lander;
  for (const b of world.buildings) if (typeOf(b).sink) b.rate = 0;
  ship.receiving = { energy: 0, metal: 0, gas: 0, hypercharge: 0 };
  each(world, 'solar', b => produce(b, dt)); transfer(world, 'energy', dt);
  each(world, 'observatory', b => on.observatory?.(b, dt));
  each(world, 'drill', b => produce(b, dt)); each(world, 'gaswell', b => produce(b, dt)); transfer(world, 'ore', dt);
  each(world, 'refinery', b => produce(b, dt)); transfer(world, 'metal', dt); transfer(world, 'gas', dt);
  each(world, 'refueler', b => produce(b, dt)); transfer(world, 'fuel', dt);
  for (const s of world.stations) { stationPower(s, dt); for (const m of s.modules) if (m.entity && typeOf(m.entity)?.sink) m.entity.rate = 0; }
  transfer(world, 'antimatter', dt);
  for (const b of [...world.buildings, ...stationEntities(world)]) {
    if (!b.printJob) continue;
    // A Mill's energy is paid when the job starts; an Anti-Mill draws power as it prints.
    b.printJob.time = Math.min(PRINT_TIME, b.printJob.time + (b.type === 'antimill' ? powered(b, dt) : dt));
    if (b.printJob.time >= PRINT_TIME) { b.hangar = { design: b.printJob.design, fuel: PRINT_GAS, hypercharge: 0 }; b.printJob = null; on.printed?.(b); }
  }
  if (ship.state === 'grounded' && ship.stock.energy >= 10 - 1e-9 && ship.stock.metal >= 10 - 1e-9) { ship.stock.energy = Math.max(0, ship.stock.energy - 10); ship.stock.metal = Math.max(0, ship.stock.metal - 10); ship.state = 'lifting'; ship.flightTime = 0; on.repaired?.(); }
}
export const salesPrice = { exporter: ['metal', METAL_PRICE], antiexporter: ['antimatter', ANTI_PRICE] };
/** Empties an exporter and returns the credits earned. */
export function sell(entity) { const [r, price] = salesPrice[entity.type], n = entity.stock[r]; if (n < 1e-5) return 0; entity.stock[r] = 0; return n * price; }

// ---- Stations
export const stationEntities = world => world.stations.flatMap(s => s.modules.filter(m => m.entity).map(m => m.entity));
export const stationSolar = station => types.solar.rate * 7 * (byId(station.host)?.resources?.solar ?? 1);
const moduleDemand = m => m.type === 'farm' ? 200 : 8;
export function stationPower(station, dt = 0) {
  const users = station.modules.filter(m => m.type === 'farm' || m.type === 'antimill'), rate = stationSolar(station), arrays = station.modules.filter(m => m.type === 'array');
  for (const m of users) m.power = 0;
  const supplies = arrays.map(a => ({ left: rate, targets: [...new Set(station.wires.filter(w => w.from === a.id).map(w => w.to))].map(id => users.find(m => m.id === id)).filter(Boolean) }));
  for (let pass = 0; pass <= users.length; pass++) {
    let moved = 0;
    for (const s of supplies) { const open = s.targets.filter(m => m.power < moduleDemand(m) - 1e-8); if (!open.length || s.left < 1e-8) continue; const share = s.left / open.length; for (const m of open) { const n = Math.min(share, moduleDemand(m) - m.power); m.power += n; s.left -= n; moved += n; } }
    if (moved < 1e-8) break;
  }
  station.energyRate = arrays.length * rate; station.productionRate = 0;
  const host = byId(station.host), best = host ? starYield(rootOf(host)) : 1;
  for (const m of users) {
    if (m.type === 'farm') { m.productionRate = m.power >= 50 - 1e-8 ? best * Math.min(1, m.power / 200) : 0; station.productionRate += m.productionRate; if (dt > 0) m.stock.antimatter += Math.min(m.productionRate * dt, Math.max(0, 10000 - m.stock.antimatter)); }
    else if (dt > 0) m.stock.energy = Math.min(200, m.stock.energy + m.power * dt);
  }
  station.antimatter = station.modules.reduce((sum, m) => sum + (m.stock?.antimatter || 0), 0);
}

// ---- Smart wiring
const angleGap = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
/** What an output can supply at full speed; storage counts as a last resort. */
const supply = b => typeOf(b).storage ? 0 : rateOf(b);
const PRIORITY = { lander: 0, drill: 1, refinery: 2, gaswell: 3, refueler: 4, mill: 6, observatory: 7 };
/**
 * Plans the wires a colony is missing. Inputs are fed by whichever source has the most
 * spare output, and a source that can't keep up gets help from a second one.
 * With `only`, every new wire touches that building.
 */
export function planWires(world, body, only = null) {
  const here = [...(world.lander.body === body && world.lander.state !== 'lifting' && !world.flying ? [world.lander] : []), ...world.buildings.filter(b => b.body === body)];
  const links = world.connections.filter(c => here.includes(c.from) && here.includes(c.to)), plan = [], spare = new Map(), need = new Map();
  const outs = [], ins = [];
  for (const b of here) for (const p of portsOf(b)) if (p.resource !== 'antimatter') {
    if (p.direction === 'out') { outs.push({ b, p }); spare.set(b, supply(b)); }
    else { const sink = typeOf0(b).sink; ins.push({ b, p, sink }); need.set(b.id + p.id, sink ? 0 : intake(b, p.resource)); }
  }
  for (const c of links) { const k = c.to.id + c.in.id, n = Math.min(need.get(k) ?? 0, spare.get(c.from) ?? 0); need.set(k, (need.get(k) ?? 0) - n); spare.set(c.from, (spare.get(c.from) ?? 0) - n); }
  const linked = (o, i) => [...links, ...plan].some(c => c.from === o.b && c.out.id === o.p.id && c.to === i.b && c.in.id === i.p.id);
  const allowed = (o, i) => o.b !== i.b && compatible(o.p, i.p, i.b) && !linked(o, i) && (!only || o.b === only || i.b === only);
  const add = (o, i) => { plan.push({ from: o.b, out: o.p, to: i.b, in: i.p, resource: o.p.resource }); const k = i.b.id + i.p.id, n = Math.min(need.get(k), Math.max(0, spare.get(o.b))); need.set(k, need.get(k) - n); spare.set(o.b, spare.get(o.b) - n); };
  ins.sort((a, b) => (PRIORITY[a.b.type] ?? 5) - (PRIORITY[b.b.type] ?? 5));
  for (const i of ins) {
    if (i.sink) continue;
    const fed = () => [...links, ...plan].some(c => c.to === i.b && c.in.id === i.p.id);
    for (let guard = 0; guard < 6 && (need.get(i.b.id + i.p.id) > .05 || !fed()); guard++) {
      const choices = outs.filter(o => allowed(o, i)).sort((a, b) => Math.min(need.get(i.b.id + i.p.id), spare.get(b.b)) - Math.min(need.get(i.b.id + i.p.id), spare.get(a.b)) || angleGap(a.b.angle, i.b.angle) - angleGap(b.b.angle, i.b.angle));
      const best = choices[0]; if (!best || spare.get(best.b) <= .05 && fed()) break;
      add(best, i);
    }
  }
  // Anything still unsold or overflowing goes to the nearest exporter or store.
  for (const o of outs) {
    if (typeOf(o.b).storage) continue;
    const taken = [...links, ...plan].some(c => c.from === o.b);
    const sinks = ins.filter(i => i.sink && allowed(o, i)).sort((a, b) => Number(!!typeOf(a.b).storage) - Number(!!typeOf(b.b).storage) || angleGap(a.b.angle, o.b.angle) - angleGap(b.b.angle, o.b.angle));
    const wantsSale = o.p.resource === 'metal' && ![...links, ...plan].some(c => c.from === o.b && c.to.type === 'exporter');
    for (const i of sinks) if (only === i.b || (!taken && i === sinks[0]) || (wantsSale && i === sinks[0] && i.b.type === 'exporter')) add(o, i);
  }
  return plan;
}
const typeOf0 = b => isShip(b) ? {} : typeOf(b);

/** One short line on how a building is doing: the answer to "why isn't this working?" */
export function statusOf(world, b) {
  const type = typeOf(b), wired = id => world.connections.some(c => c.to === b && c.in.id === id), ok = t => ({ kind: 'ok', text: t }), warn = t => ({ kind: 'warn', text: t }), idle = t => ({ kind: 'idle', text: t });
  for (const p of type.ports) if (p.direction === 'in' && !(b.type === 'mill' || type.sink) && !wired(p.id)) return warn('No ' + p.resource + ' wire');
  if (type.sink) return b.rate > .01 ? ok('Receiving ' + fmt1(b.rate) + '/s') : type.ports.some(p => p.direction === 'in' && wired(p.id)) ? idle(b.stock[type.output] >= capacity(b, type.output) - .01 ? 'Full' : 'Waiting') : warn('Not connected');
  if (type.rate) {
    if (b.stock[type.output] >= capacity(b, type.output) - .01) return idle(world.connections.some(c => c.from === b) ? 'Full · output not needed' : 'Full · connect its output');
    for (const r in type.recipe) if (r !== 'energy' && b.rate < rateOf(b) * .05 && b.stock[r] < .05) return warn('Waiting for ' + r);
    if (type.powerDemand && b.power < .97) return warn('Low power ' + Math.round(b.power * 100) + '%');
    if (b.rate < rateOf(b) * .9 && b.stock[type.output] > capacity(b, type.output) * .9) return idle('Making enough');
    return b.rate < rateOf(b) * .9 ? idle('Running ' + Math.round(b.rate / rateOf(b) * 100) + '%') : ok('Running');
  }
  return idle('Ready');
}
const fmt1 = n => n.toFixed(1).replace(/\.0$/, '');
