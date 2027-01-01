// Ship parts, their stats, and the rules a design has to follow.
export const PARTS = {
  cockpit: { name: 'Cockpit', metal: 12, anti: 12, mass: 2, text: 'Place one cockpit anywhere to start your ship. Built-in electric trim thrusters use 2 energy/s for small orbit adjustments (R/F).' },
  hull: { name: 'Hull', metal: 2, mass: .8, text: 'Light structural skin. The printer merges the frame into one smooth hull.' },
  tank: { name: 'Tank', metal: 5, mass: 1.2, fuel: 20, text: 'Adds 20 fuel capacity.' },
  engine: { name: 'Engine', metal: 8, mass: 1.5, text: 'A powerful standard engine. Keep the squares below it clear.' },
  wheel: { name: 'Wheels', metal: 4, mass: .5, text: 'Deployable rover wheels for hunting salvage. Place on the bottom row.' },
  ion: { name: 'Ion Engine', metal: 18, mass: 1.2, text: 'An efficient engine that uses 72% less fuel than a standard engine. Keep its exhaust clear.' },
  longtank: { name: 'Long-range Tank', metal: 12, mass: 1.8, fuel: 60, text: 'Adds 60 fuel capacity with less weight than three standard tanks.' },
  drive: { name: 'Stellar Drive', metal: 80, mass: 3.5, text: 'Enables interstellar autopilot. Cruises faster in open space and slows before entering a system.' },
  reactor: { name: 'Reactor', metal: 25, mass: 1.3, text: 'Improves engine power by 15% and reduces fuel consumption by another 28%. One per ship.' },
  legs: { name: 'Landing Legs', metal: 6, mass: .6, text: 'Absorb harder touchdowns: +20 safe landing speed per set, up to 110. Place on the bottom row.' },
  stationcore: { name: 'Station Core', metal: 20, mass: 2, text: 'Deploy an orbital station in space for 4,000 credits with the Station Core button.' },
  antifuel: { name: 'Antimatter Fuel', anti: 80, like: 'longtank', text: 'One grid square, 240 added fuel capacity: four long-range tanks.' },
  antiengine: { name: 'Antifission Engine', anti: 160, like: 'ion', text: 'Five times the thrust of an equivalent Ion Engine. Clear its exhaust.' },
  hyperdrive: { name: 'Hyper Drive', anti: 150, like: 'drive', text: 'Its own port stores 100 antimatter per jump. Reaches the current system and the five nearest.' },
  grippad: { name: 'Grip Pad', anti: 50, like: 'legs', text: '50% stronger landing absorption than Landing Legs. Place on the bottom row.' },
  superreactor: { name: 'Super Reactor', anti: 220, like: 'reactor', text: 'Three times the regular Reactor boost and fuel savings. One per ship.' }
};
export const METAL_PARTS = ['cockpit', 'hull', 'tank', 'engine', 'wheel', 'ion', 'longtank', 'drive', 'reactor', 'legs', 'stationcore'];
export const ANTI_PARTS = ['cockpit', 'antifuel', 'antiengine', 'hyperdrive', 'grippad', 'superreactor'];
const like = type => PARTS[type].like || type;
export const isAnti = design => !!design?.parts.some(p => PARTS[p.type].like);
export const has = (design, type) => !!design?.parts.some(p => p.type === type);

export const emptyShip = () => ({ name: 'New ship', color: '#e6d9b7', parts: [] });
export const starterShip = () => ({ name: 'Pioneer', color: '#e6d9b7', parts: [{ x: 0, y: 0, type: 'cockpit' }, { x: 0, y: -1, type: 'hull' }, { x: -1, y: 0, type: 'tank' }, { x: 1, y: 0, type: 'tank' }, { x: 0, y: 1, type: 'engine' }, { x: -1, y: 1, type: 'wheel' }, { x: 1, y: 1, type: 'wheel' }] });
export const explorerShip = () => ({ name: 'Wayfarer', color: '#acc5cd', parts: [{ x: 0, y: 0, type: 'cockpit' }, { x: 0, y: -1, type: 'reactor' }, { x: 0, y: -2, type: 'hull' }, { x: -1, y: 0, type: 'longtank' }, { x: 1, y: 0, type: 'longtank' }, { x: 0, y: 1, type: 'drive' }, { x: -1, y: 1, type: 'ion' }, { x: 1, y: 1, type: 'ion' }, { x: -2, y: 1, type: 'wheel' }, { x: 2, y: 1, type: 'wheel' }] });
export const builderShip = () => ({ name: 'Foundation', color: '#b7c2a3', parts: [{ x: 0, y: 0, type: 'cockpit' }, { x: 0, y: -1, type: 'stationcore' }, { x: 0, y: -2, type: 'hull' }, { x: -1, y: 0, type: 'longtank' }, { x: 1, y: 0, type: 'longtank' }, { x: 0, y: 1, type: 'reactor' }, { x: -1, y: 1, type: 'ion' }, { x: 1, y: 1, type: 'ion' }, { x: -2, y: 1, type: 'legs' }, { x: 2, y: 1, type: 'legs' }] });
export const antiShip = () => ({ name: 'Antistar', color: '#b4a3dc', parts: [{ x: 0, y: 0, type: 'cockpit' }, { x: 0, y: -1, type: 'hyperdrive' }, { x: -1, y: 0, type: 'antifuel' }, { x: 0, y: 1, type: 'antiengine' }] });

export function validDesign(design) {
  return !!design && typeof design.name === 'string' && design.name.length <= 24 && /^#[0-9a-f]{6}$/i.test(design.color) && Array.isArray(design.parts) && design.parts.length <= 49 && design.parts.every(p => p && Object.hasOwn(PARTS, p.type) && Number.isInteger(p.x) && Number.isInteger(p.y) && Math.abs(p.x) <= 3 && Math.abs(p.y) <= 3) && new Set(design.parts.map(p => p.x + ',' + p.y)).size === design.parts.length;
}

/** A null design is the original crashed lander. */
export function shipStats(design) {
  const base = { fuel: 100, thrust: 140, power: 1, burn: 1, turn: 1.8, wheels: 2, metal: 12, energy: 10, anti: 0, height: 100, width: 130, interstellar: false, safeSpeed: 65 };
  if (!design) return base;
  const parts = design.parts;
  if (!parts.length) return { ...base, fuel: 0, thrust: 0, power: 0, burn: 0, wheels: 0, metal: 0, energy: 0, height: 0, width: 0 };
  const exact = type => parts.filter(p => p.type === type).length, count = type => parts.filter(p => like(p.type) === type).length;
  const mass = parts.reduce((sum, p) => sum + PARTS[like(p.type)].mass, 0), engines = count('engine') + count('ion'), reactor = count('reactor'), anti = isAnti(design), best = exact('superreactor') > 0;
  const boost = best ? 1.45 : reactor ? 1.15 : 1, saving = best ? .16 : reactor ? .72 : 1;
  const power = engines ? Math.max(.5, Math.min(2.5, engines * 8 / mass * (reactor ? 1.15 : 1))) / (reactor ? 1.15 : 1) * boost * (anti ? 5 : 1) : 0;
  const xs = parts.map(p => p.x), ys = parts.map(p => p.y), span = v => (Math.max(...v) - Math.min(...v)) * 24 + 32;
  return {
    fuel: 40 + count('tank') * 20 + count('longtank') * 60 + exact('antifuel') * 180, thrust: Math.round(140 * power), power,
    burn: (.7 + engines * .3) * (count('engine') + count('ion') * .28) / Math.max(1, engines) * saving, turn: 1.8 / Math.max(.7, mass / 8), wheels: count('wheel'),
    metal: parts.reduce((sum, p) => sum + (PARTS[p.type].metal || 0), 0), anti: anti ? parts.reduce((sum, p) => sum + (PARTS[p.type].anti || 0), 0) : 0, energy: 10 + parts.length + count('drive') * 25,
    interstellar: count('drive') > 0, safeSpeed: anti ? Math.min(132.5, 65 + exact('grippad') * 30) : Math.min(110, 65 + count('legs') * 20), height: span(ys), width: span(xs)
  };
}

/** What is wrong with a design, in words the player can act on. Empty when it can be printed. */
export function shipProblem(design) {
  if (!validDesign(design)) return 'Place each part in its own square on the assembly grid.';
  const parts = design.parts, count = type => parts.filter(p => like(p.type) === type).length, cockpit = parts.find(p => p.type === 'cockpit');
  if (isAnti(design) && parts.some(p => !PARTS[p.type].anti)) return 'Anti-Mill ships use only Cockpit and antimatter parts.';
  if (!cockpit) return 'Add a cockpit anywhere on the grid to start your ship.';
  if (count('cockpit') !== 1) return 'Use one cockpit per ship.';
  if (!count('tank') && !count('longtank')) return 'Add at least one fuel tank.';
  if (!count('engine') && !count('ion')) return 'Add at least one engine.';
  if (['drive', 'reactor', 'stationcore'].some(type => count(type) > 1)) return 'Use one drive, reactor, and Station Core per ship.';
  const key = (x, y) => x + ',' + y, left = new Map(parts.map(p => [key(p.x, p.y), p])), queue = [cockpit]; left.delete(key(cockpit.x, cockpit.y));
  while (queue.length) { const p = queue.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = key(p.x + dx, p.y + dy), next = left.get(k); if (next) { left.delete(k); queue.push(next); } } }
  if (left.size) return 'Every part must connect to the cockpit through touching parts.';
  if (parts.some(p => ['engine', 'ion'].includes(like(p.type)) && parts.some(o => o.x === p.x && o.y > p.y))) return 'Clear the squares below each engine.';
  const bottom = Math.max(...parts.map(p => p.y));
  if (parts.some(p => ['wheel', 'legs'].includes(like(p.type)) && p.y !== bottom)) return 'Put wheels and landing legs on the bottom row so they touch the ground.';
  return '';
}
