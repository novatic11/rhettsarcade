// Building a colony: where things fit, what they cost, and what you get back.
import { G, newBuilding, link, unlink, entity } from './state.js';
import { types, footprint, landerFootprint, planWires, sell, capacity, tick, stationKinds, REFUND, recovered } from './economy.js';
import { wrap } from './util.js';
import { seededRandom, planetBody } from './worlds.js';

const GAP = 10;
/** Room a thing takes up on the surface, in radians. */
const width = (thing, body) => (thing === G.lander ? landerFootprint(G.lander) : footprint(thing.type)) / body.radius;
const standing = body => [...G.buildings.filter(b => b.body === body), ...(G.lander.body === body && !G.flight ? [G.lander] : [])];
export function canPlace(body, angle, half, ignore = null) {
  return standing(body).every(o => o === ignore || Math.abs(wrap(angle - o.angle)) >= half + width(o, body) + GAP / body.radius);
}
/** The free spot closest to `angle`, or null when the world is full. */
export function freeAngle(body, angle, half, ignore = null) {
  if (canPlace(body, angle, half, ignore)) return angle;
  const spots = [];
  for (const o of standing(body)) if (o !== ignore) for (const side of [-1, 1]) { const a = o.angle + side * (half + width(o, body) + (GAP + .5) / body.radius); if (canPlace(body, a, half, ignore)) spots.push(a); }
  return spots.length ? wrap(spots.reduce((best, a) => Math.abs(wrap(a - angle)) < Math.abs(wrap(best - angle)) ? a : best)) : null;
}
export const halfWidth = (type, body) => footprint(type) / body.radius;
export const shipHalf = body => landerFootprint(G.lander) / body.radius;

/** Antimatter buildings are paid for from an Anti-Shop's own stock. */
export const shopFor = type => types[type].anti ? G.buildings.filter(b => b.type === 'antishop' && b.body === G.colony).sort((a, b) => b.stock.antimatter - a.stock.antimatter)[0] : null;
export function affordable(type) { const t = types[type]; return t.anti ? (shopFor(type)?.stock.antimatter || 0) >= t.anti : G.credits + 1e-9 >= t.cost; }
export function place(type, angle) {
  const body = G.colony; if (!affordable(type) || !canPlace(body, angle, halfWidth(type, body))) return null;
  if (types[type].anti) shopFor(type).stock.antimatter -= types[type].anti; else G.credits = Math.max(0, G.credits - types[type].cost);
  const b = newBuilding(type, body, wrap(angle));
  b.wired = G.autoWire ? connect(body, b) : 0; return b;
}
export function connect(body, only = null) { let n = 0; for (const w of planWires(G, body, only)) if (link(w.from, w.out.id, w.to, w.in.id)) n++; return n; }
export const refund = b => types[b.type].anti ? 0 : Math.floor(types[b.type].cost * (Date.now() - (b.builtAt || 0) < 15000 ? 1 : REFUND));
export function demolish(b) {
  const money = refund(b) + (b.type === 'exporter' || b.type === 'antiexporter' ? sell(b) : 0);
  G.credits += money; unlink(c => c.from === b || c.to === b); G.buildings.splice(G.buildings.indexOf(b), 1); return money;
}
/** Sells what exporters hold. Pass a world to sell only there. */
/** Antimatter that selling everything leaves behind in each place. The dearest module costs 350, and without this nobody could ever save up for it. */
export const ANTI_RESERVE = 400;
const storedAnti = list => list.reduce((n, e) => n + (e.type === 'concentrator' ? 0 : e.stock.antimatter || 0), 0);
export function sellAll(body = null) {
  let total = 0; const ground = G.buildings.filter(b => !body || b.body === body);
  for (const b of ground) if (b.type === 'exporter') total += sell(b);
  const places = [...new Set(ground.map(b => b.body))].map(o => ground.filter(b => b.body === o)); if (!body) for (const s of G.stations) places.push(s.modules.filter(m => m.entity).map(m => m.entity));
  for (const place of places) for (const b of place) if (b.type === 'antiexporter') { const keep = Math.max(0, ANTI_RESERVE - (storedAnti(place) - b.stock.antimatter)); if (b.stock.antimatter > keep) { b.stock.antimatter -= keep; total += sell(b); b.stock.antimatter = keep; } }
  G.credits += total; G.stats.earned += total; return total;
}
/** Runs the colony while nobody was watching. Returns what changed. */
export function catchUp(seconds, on = {}) {
  const before = G.credits, time = Math.min(seconds, 2 * 3600);
  for (let t = 0; t < time; t += .5) { tick(G, .5, on); if (G.autoExport && t % 5 === 0) sellAll(); }
  return { time, earned: G.credits - before };
}

// ---- Salvage: old wreckage worth driving out for
export const SALVAGE = 8;
export function salvageOn(body) {
  const r = seededRandom('salvage:' + body.id), taken = G.salvaged[body.id] || [], start = r() * 6.283;
  // Nothing lies right where the lander came down.
  const clear = a => body !== planetBody || Math.abs(wrap(a - .244)) > .2 ? a : a + .4;
  return Array.from({ length: SALVAGE }, (_, i) => ({ id: i, angle: wrap(clear(start + (i + .15 + r() * .7) * 6.283 / SALVAGE)), credits: 40 + Math.floor(r() * 12) * 10, taken: taken.includes(i) }));
}
export function collect(body, crate) {
  const list = G.salvaged[body.id] ||= []; if (list.includes(crate.id)) return 0;
  list.push(crate.id); G.stats.salvage++; const bonus = list.length === SALVAGE ? 500 : 0; G.credits += crate.credits + bonus; return crate.credits + bonus;
}
export { entity, recovered, capacity, stationKinds };
