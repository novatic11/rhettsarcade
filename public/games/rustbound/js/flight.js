// Everything that happens between leaving the ground and touching it again.
// No page code in here: the view reads G.flight, and `on` reports the big moments.
import { G, save, unlink, addGate, DIRS } from './state.js';
import { bodies, byId, clock, systemPosition, homePosition, rootOf, systemExtent, moveWorlds, orbitAltitude, canOrbit, isObserved, reveal, observed, surveyed, chart, ensureSystem, ensureBody, sectorStar, discoverAround, knownStars, trimSystems, trueName, planetBody, CELESTIAL_SCALE } from './worlds.js';
import { shipStats, has } from './parts.js';
import { launchCost, launchNeed, recovered, tick } from './economy.js';
import { freeAngle, shipHalf } from './colony.js';
import { clamp, smooth, wrap } from './util.js';

export const CLIMB = 12, ORBIT = 16, REQUEST = 4500, WARPS = [1, 2, 5, 10, 25];
export const keys = new Set();
export const on = { toast() {}, sound() {}, landed() {}, recovered() {}, changed() {}, destroyed() {}, arrived() {} };
export const flying = () => !!G.flight?.ship && G.flight.time >= ORBIT && !G.flight.landing && !G.flight.death;
export const free = () => flying() && !G.flight.descent && !G.flight.dock && !G.flight.warp && !G.flight.dockOffer && !G.flight.prompt;
const launchSpent = f => f.cost * Math.min(f.time, CLIMB) / CLIMB;

// ---- Leaving the ground
export const needToLaunch = () => Math.min(launchNeed(G.lander.body), shipStats(G.lander.design).fuel);
export const canLaunch = () => !G.flight && recovered(G.lander) && G.lander.stock.gas >= needToLaunch() - 1e-9;
export function launch(instant = false) {
  const s = G.lander; if (!canLaunch()) return false;
  unlink(c => c.to === s);
  G.flight = { time: 0, origin: s.body, angle: s.angle, startElevation: s.elevation, launchFuel: s.stock.gas, cost: launchCost(s.body), zoom: 1, zoomTarget: 1, rover: s.rover, ship: null };
  s.rover = false; s.state = 'ascending'; keys.clear(); G.stats.launches++;
  if (instant) skipLaunch(); else on.sound('ascent');
  on.changed(); return true;
}
export function skipLaunch() { const f = G.flight; if (!f || f.time >= ORBIT || f.landing) return; f.time = Math.max(f.time, CLIMB); enterOrbit(f); f.time = ORBIT; }
function enterOrbit(f) {
  if (f.ship) return;
  const b = f.origin, r = b.radius + f.startElevation + 2500 * CELESTIAL_SCALE, a = f.angle, v = Math.sqrt(b.gravity / r);
  f.ship = { x: b.x + Math.sin(a) * r, y: b.y - Math.cos(a) * r, vx: b.vx + Math.cos(a) * v, vy: b.vy + Math.sin(a) * v, heading: a + Math.PI / 2, fuel: Math.max(0, f.launchFuel - f.cost), heat: 0, throttle: 0, trimSpent: 0 };
  G.lander.state = 'orbiting'; f.prompt = null;
}

// ---- Around and about
export function nearestBody(ship) {
  const held = byId(ship.orbitBody);
  if (held?.active && held.gravity && Math.hypot(ship.x - held.x, ship.y - held.y) < held.radius + orbitAltitude(held) * 2) return held;
  delete ship.orbitBody; let best = planetBody, gap = Infinity;
  for (const b of bodies) if (b.gravity && b.active) { const d = Math.hypot(ship.x - b.x, ship.y - b.y) - b.radius; if (d < gap) { gap = d; best = b; } }
  return best;
}
const envelope = b => (b.kind === 'star' ? 2400 : 1400) * CELESTIAL_SCALE;
function heatUp(ship, dt) {
  const hot = bodies.find(b => b.active && (b.kind === 'star' || b.kind === 'giant') && Math.hypot(ship.x - b.x, ship.y - b.y) < b.radius + envelope(b));
  if (!hot) { ship.heat = Math.max(0, (ship.heat || 0) - dt * 18); return false; }
  const d = Math.hypot(ship.x - hot.x, ship.y - hot.y), depth = Math.max(0, (hot.radius + envelope(hot) - d) / envelope(hot));
  ship.heat = d < hot.radius * .45 ? 100 : Math.min(100, (ship.heat || 0) + dt * (hot.kind === 'star' ? 25 + 90 * depth : 15 + 75 * depth));
  if (ship.heat < 100) return false;
  G.flight.death = { time: 0, hazard: hot.id }; keys.clear(); setWarp(1); G.stats.crashes++; on.sound('impact'); return true;
}
/** Small electric pushes. They can never turn an orbit into an escape. */
function trim(ship, body, dt, dir) {
  ship.trimming = false; const s = G.lander;
  if (!dir || s.stock.energy <= 0) return;
  const r = Math.hypot(ship.x - body.x, ship.y - body.y); if (r < body.radius + 600) return;
  const vx = ship.vx - body.vx, vy = ship.vy - body.vy, escape = Math.sqrt(2 * body.gravity / r) * .95; if (Math.hypot(vx, vy) >= escape) return;
  const work = Math.min(dt, s.stock.energy / 2, Math.max(0, 12 - (ship.trimSpent || 0)) / 4), dv = 4 * work; if (dv <= 0) return;
  const nx = vx + Math.sin(ship.heading) * dv * dir, ny = vy - Math.cos(ship.heading) * dv * dir; if (Math.hypot(nx, ny) >= escape) return;
  ship.vx = body.vx + nx; ship.vy = body.vy + ny; ship.trimSpent = (ship.trimSpent || 0) + dv; s.stock.energy = Math.max(0, s.stock.energy - 2 * work); ship.trimming = true;
}

// ---- Autopilot
export function needsDrive(target) { const s = G.flight?.ship; if (!s || shipStats(G.lander.design).interstellar) return false; const p = homePosition(target); return Math.hypot(p.x - s.x, p.y - s.y) > 2000000; }
export function startAutopilot(id, mode = 'landing') {
  ensureBody(id); const t = byId(id), s = G.flight?.ship;
  if (!s || !flying() || G.flight.descent || G.flight.dock || G.flight.warp || !isObserved(t) || !canOrbit(t) || s.fuel <= 0) return false;
  if (needsDrive(t)) { on.toast('Too far for these engines. Build a ship with a Stellar Drive to cross between stars.'); return false; }
  Object.assign(t, homePosition(t), { active: true });
  if (mode === 'landing' && !t.landable) mode = 'orbit';
  delete s.orbitBody; s.autopilot = { target: id, mode: t.kind === 'wormhole' ? 'gate' : mode }; s.declined = null; G.flight.prompt = null; keys.clear(); setWarp('auto'); on.changed(); return true;
}
export function stopAutopilot() { const s = G.flight?.ship; if (!s?.autopilot) return; delete s.autopilot; s.throttle = 0; setWarp(1); on.changed(); }
function guide(ship, dt, pull) {
  const pilot = ship.autopilot, t = byId(pilot.target);
  if (!t || ship.fuel <= 0) { stopAutopilot(); if (t) on.toast('Out of fuel. Use the Emergency Refill, or tow the ship home from the menu.'); return; }
  const dx = ship.x - t.x, dy = ship.y - t.y, d = Math.hypot(dx, dy) || 1, rel = Math.hypot(ship.vx - t.vx, ship.vy - t.vy);
  const alt = orbitAltitude(t);
  if (pilot.mode === 'orbit' && d <= t.radius + alt + 500 && d > t.radius + alt - 1500 && rel < 90) {
    if (t.kind === 'star' || t.kind === 'giant') ship.orbitBody = t.id;
    const v = Math.sqrt(t.gravity / d); ship.vx = t.vx - dy / d * v; ship.vy = t.vy + dx / d * v; ship.heading = Math.atan2(-dy, -dx); ship.declined = t.id;
    delete ship.autopilot; ship.throttle = 0; setWarp(1); on.sound('fuel'); on.toast('In orbit around ' + t.name + '.'); on.arrived(t); return;
  }
  if (pilot.mode === 'landing' && d <= t.radius + REQUEST && rel < 220) { delete ship.autopilot; ship.throttle = 0; setWarp(1); beginDescent(t); return; }
  const stop = t.kind === 'wormhole' ? 0 : t.radius + (pilot.mode === 'orbit' ? alt : 4000), lead = Math.min(12, Math.max(0, d - stop) / 6500);
  let gx = t.x + t.vx * lead + dx / d * stop, gy = t.y + t.vy * lead + dy / d * stop, around = false;
  const lx = gx - ship.x, ly = gy - ship.y, len = Math.hypot(lx, ly) || 1; let block = null, open = true;
  for (const b of bodies) {
    if (!b.active && b.kind !== 'star') continue;
    const bx = b.x - ship.x, by = b.y - ship.y; if (open && Math.hypot(bx, by) < b.radius + 100000) open = false;
    if (b === t || b.kind === 'wormhole') continue;
    const clear = b.radius + (b.kind === 'star' ? 9000 : b.kind === 'giant' ? 6000 : 1600), along = (bx * lx + by * ly) / len;
    if (along > -clear && along < len && Math.abs(bx * ly - by * lx) / len < clear && (!block || along < block.along)) block = { b, clear, along };
  }
  if (block) {
    const { b, clear } = block;
    if (pilot.obstacle !== b.id) { pilot.obstacle = b.id; pilot.side = (ship.x - b.x) * -ly + (ship.y - b.y) * lx >= 0 ? 1 : -1; }
    gx = b.x - ly / len * clear * 1.5 * pilot.side; gy = b.y + lx / len * clear * 1.5 * pilot.side; around = true;
  } else delete pilot.obstacle;
  const ex = gx - ship.x, ey = gy - ship.y, left = Math.hypot(ex, ey) || 1, stellar = open && left > 100000 && shipStats(G.lander.design).interstellar;
  const cruise = Math.min(stellar ? 120000 : 6500, Math.sqrt(1800 * left) * .75, left * .65);
  const px = ship.x - pull.x, py = ship.y - pull.y, r3 = Math.max(pull.radius, Math.hypot(px, py)) ** 3;
  let ax = (t.vx + ex / left * cruise - ship.vx) * 1.2 + px * pull.gravity / r3, ay = (t.vy + ey / left * cruise - ship.vy) * 1.2 + py * pull.gravity / r3;
  const max = stellar ? 8500 : 2200, want = Math.hypot(ax, ay) || 1, k = Math.min(1, max / want);
  ax *= k; ay *= k; ship.heading += wrap(Math.atan2(ax, -ay) - ship.heading) * (1 - Math.exp(-4 * dt)); ship.vx += ax * dt; ship.vy += ay * dt;
  ship.throttle = Math.min(1, want / max); ship.fuel = Math.max(0, ship.fuel - (.025 + .12 * ship.throttle) * shipStats(G.lander.design).burn * dt);
  pilot.distance = Math.max(0, d - t.radius); pilot.phase = around ? 'Going around ' + b4(block.b) : stellar ? 'Stellar Drive cruise' : d < t.radius + 9000 ? 'Slowing down' : 'Cruising';
}
const b4 = b => b.name;

// ---- Landing: fall, burn, touch down
const landingGravity = b => 34 + 26 * (b.surfaceGravity || 1);
const landingThrust = b => landingGravity(b) + 55 + 40 * Math.min(2, shipStats(G.lander.design).power);
export function beginDescent(body = nearestBody(G.flight.ship)) {
  const f = G.flight, s = f.ship; if (!s || !body.landable || f.descent || f.dock || f.warp) return false;
  const px = s.x - body.x, py = s.y - body.y; if (Math.hypot(px, py) > body.radius + REQUEST + 400) return false;
  const angle = freeAngle(body, Math.atan2(px, -py), shipHalf(body)) ?? Math.atan2(px, -py);
  f.prompt = null; f.dockOffer = null; delete s.autopilot; keys.clear(); setWarp(1); reveal(body);
  f.descent = { body, time: 0, px, py, heading: s.heading, angle, alt: 1000, v: 60, w: 0, throttle: 0, hold: 0, auto: false, manual: true };
  on.changed(); return true;
}
export const landingBody = () => G.flight?.descent?.body;
function fall(f, dt) {
  const L = f.descent, b = L.body, s = f.ship, stats = shipStats(G.lander.design); L.time += dt;
  if (L.time < 2.4) {
    const k = smooth(L.time / 2.4), r = b.radius + L.alt; s.x = b.x + L.px + (Math.sin(L.angle) * r - L.px) * k; s.y = b.y + L.py + (-Math.cos(L.angle) * r - L.py) * k;
    s.heading = L.heading + wrap(L.angle - L.heading) * smooth(L.time / 1.6); s.throttle = 0; s.vx = b.vx; s.vy = b.vy; return;
  }
  const g = landingGravity(b), A = landingThrust(b), burning = s.fuel > 0;
  if (L.auto) { const want = Math.min(200, Math.max(13, Math.sqrt(Math.max(0, (A - g) * L.alt)) * .95)); L.throttle = clamp((g + (L.v - want) * 4) / A); }
  else { const up = keys.has('KeyW') || keys.has('Space') || keys.has('ArrowUp'); if (up) L.throttle = Math.min(1, L.throttle + dt * 6); else L.throttle = Math.max(L.hold, L.throttle - dt * 6); if (keys.has('KeyS') || keys.has('ArrowDown')) L.throttle = L.hold = 0; }
  const t = burning ? L.throttle : 0; s.throttle = t; s.fuel = Math.max(0, s.fuel - .3 * stats.burn * t * dt);
  // Close to the ground and already slow, small stabilisers settle the ship the rest of the way.
  const soft = L.alt < 130 && L.v < stats.safeSpeed * .7, pull = soft ? g * .1 : g; L.soft = soft;
  L.v = Math.min(240, L.v + (pull - A * t) * dt);
  const side = (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
  L.w += (side * 170 - L.w) * (1 - Math.exp(-3 * dt)); L.angle += L.w * dt / (b.radius + L.alt); L.alt -= L.v * dt;
  // The moment to start burning, for the on-screen cue. On the very first flight the ship saves a pilot who misses it.
  // Falling freely from here would hit too hard, and there is just enough room left to react and brake.
  L.burnNow = !soft && L.v > 0 && Math.sqrt(L.v * L.v + 2 * g * Math.max(0, L.alt)) > stats.safeSpeed * .9 && Math.max(0, L.v * L.v - (stats.safeSpeed * .6) ** 2) / (2 * Math.max(10, A - g)) > L.alt - 40 - L.v * .85;
  if (!G.tutorial && !L.auto && !L.throttle && L.burnNow && burning) { L.auto = true; on.toast('The ship took over for you. Next time, hold W when it says BURN.'); on.changed(); }
  const r = b.radius + Math.max(0, L.alt); s.x = b.x + Math.sin(L.angle) * r; s.y = b.y - Math.cos(L.angle) * r;
  s.vx = b.vx - Math.sin(L.angle) * L.v; s.vy = b.vy + Math.cos(L.angle) * L.v; s.heading = L.angle + clamp(L.w / 900, -.2, .2);
  if (L.alt > 3200) { f.descent = null; s.declined = b.id; on.toast('Landing called off.'); on.changed(); return; }
  if (L.alt <= 0) touchDown(f);
}
function touchDown(f) {
  const L = f.descent, b = L.body, s = f.ship, ship = G.lander, speed = Math.max(0, L.v), stats = shipStats(ship.design), crashed = speed > stats.safeSpeed;
  ship.body = b; ship.angle = wrap(L.angle); ship.elevation = 0; ship.state = crashed ? 'crashed' : 'landed'; if (crashed) s.fuel = 0; ship.stock.gas = s.fuel;
  const perfect = !crashed && !L.auto && speed <= 25; if (perfect) G.credits += 75;
  s.vx = b.vx; s.vy = b.vy; s.throttle = 0; f.descent = null; f.landing = { time: 0, crashed, speed, perfect, from: ship.angle, to: freeAngle(b, ship.angle, shipHalf(b), ship) ?? ship.angle };
  const first = !G.visited.includes(b.id); if (first) G.visited.push(b.id); f.landing.first = first; G.stats[crashed ? 'crashes' : 'landings']++;
  keys.clear(); reveal(b); on.sound(crashed ? 'impact' : 'place'); on.changed();
}
function settle(f, dt) {
  const L = f.landing, ship = G.lander; L.time += dt; ship.angle = L.from + wrap(L.to - L.from) * smooth(L.time / 1.2);
  const b = ship.body; f.ship.x = b.x + Math.sin(ship.angle) * b.radius; f.ship.y = b.y - Math.cos(ship.angle) * b.radius; f.ship.heading = ship.angle;
  if (L.time < (L.crashed ? 3 : 1.8)) return;
  ship.angle = wrap(ship.angle); G.flight = null; G.colony = b; on.landed(L, b); save();
}
function die(f, dt) {
  f.death.time += dt; if (f.death.time < 1.8) return;
  const hazard = f.death.hazard; bringHome(Math.max(0, Math.min(40, shipStats(G.lander.design).fuel))); on.destroyed(byId(hazard)); save();
}
/** Puts the ship back on the home world. */
export function bringHome(fuel = G.lander.stock.gas) {
  const s = G.lander; unlink(c => c.to === s); G.flight = null; keys.clear();
  Object.assign(s, { body: planetBody, state: 'landed', elevation: 0, flightTime: 5, rover: false }); s.stock.gas = fuel;
  s.angle = freeAngle(planetBody, 14 * Math.PI / 180, shipHalf(planetBody), s) ?? 14 * Math.PI / 180; G.colony = planetBody; moveWorlds(0, planetBody); on.changed();
}

// ---- Docking
export function stationPosition(st) {
  const host = byId(st.host) || planetBody, w = Math.sqrt(host.gravity / st.radius ** 3), a = st.phase + clock.t * w, o = host.active ? host : homePosition(host);
  return { x: o.x + Math.sin(a) * st.radius, y: o.y - Math.cos(a) * st.radius, vx: o.vx + Math.cos(a) * st.radius * w, vy: o.vy + Math.sin(a) * st.radius * w, host };
}
export const CELL = 240, STATION_SCALE = 2.5;
export function modulePosition(st, m) { const p = stationPosition(st); return { ...p, x: p.x + m.x * CELL * STATION_SCALE, y: p.y + m.y * CELL * STATION_SCALE }; }
function findDock(f) {
  const s = f.ship; if (s.autopilot || (s.noDock || 0) > clock.t) return; let best = null;
  for (const st of G.stations) for (const m of st.modules) if (m.type === 'dock') { const p = modulePosition(st, m), d = Math.hypot(s.x - p.x, s.y - p.y); if (d < 900 && (!best || d < best.d)) best = { station: st.id, module: m.id, d }; }
  if (best) { f.dockOffer = best; keys.clear(); setWarp(1); on.changed(); }
}
export function dock(station, module, quick = false) {
  const f = G.flight, st = G.stations.find(s => s.id === station), m = st?.modules.find(m => m.id === module && m.type === 'dock'); if (!f?.ship || !m) return false;
  const p = modulePosition(st, m); f.dockOffer = null; f.prompt = null; delete f.ship.autopilot; f.dock = { station, module, time: quick ? 3 : 0, fromX: f.ship.x - p.x, fromY: f.ship.y - p.y }; keys.clear(); setWarp(1); on.changed(); return true;
}
export const docked = () => G.flight?.dock?.time >= 3 ? G.stations.find(s => s.id === G.flight.dock.station) : null;
export function refuseDock() { const f = G.flight; if (!f?.dockOffer) return; f.dockOffer = null; f.ship.noDock = clock.t + 12; on.changed(); }
export function undock() {
  const f = G.flight, st = G.stations.find(s => s.id === f?.dock?.station), m = st?.modules.find(m => m.id === f.dock.module); if (!f?.dock) return;
  unlink(c => c.to === G.lander);
  if (m) { const p = modulePosition(st, m), [dx, dy] = DIRS[m.dir]; Object.assign(f.ship, { x: p.x + dx * 260, y: p.y + dy * 260, vx: p.vx + dx * 65, vy: p.vy + dy * 65, heading: Math.atan2(dx, -dy) }); }
  f.ship.noDock = clock.t + 12; f.dock = null; on.changed(); save();
}
function holdDock(f, dt) {
  const d = f.dock, st = G.stations.find(s => s.id === d.station), m = st?.modules.find(m => m.id === d.module); if (!m) { f.dock = null; return; }
  const was = d.time; d.time = Math.min(3, d.time + dt); const k = smooth(d.time / 3), p = modulePosition(st, m), s = f.ship;
  Object.assign(s, { x: p.x + d.fromX * (1 - k), y: p.y + d.fromY * (1 - k), vx: p.vx, vy: p.vy, heading: m.dir * Math.PI / 2, throttle: 0 });
  if (was < 3 && d.time >= 3) { on.sound('connect'); on.changed(); save(); }
  if (d.time >= 3) s.fuel = G.lander.stock.gas;
}

// ---- Hyper Drive and wormholes
export function hyperRoots() {
  const here = rootOf(G.flight?.ship ? nearestBody(G.flight.ship) : G.lander.body), c = here.sector || { x: 0, y: 0 }, p = systemPosition(here);
  for (let x = -5; x <= 5; x++) for (let y = -5; y <= 5; y++) sectorStar(c.x + x, c.y + y);
  const gap = b => { const q = b.anchor || { x: 0, y: 0 }; return Math.hypot(q.x - p.x, q.y - p.y); };
  return [here, ...[...chart.values()].filter(b => b !== here).sort((a, b) => gap(a) - gap(b) || a.id.localeCompare(b.id)).slice(0, 5)];
}
function safeArrival(body) {
  const host = body.kind === 'wormhole' ? byId(body.orbit.parent) : body, p = homePosition(body), h = homePosition(host), root = rootOf(body), near = bodies.filter(b => b !== body && b.kind !== 'wormhole' && rootOf(b) === root).map(b => ({ r: b.radius, ...homePosition(b) }));
  const base = body.kind === 'wormhole' ? body.radius * 2 + 1200 : body.radius + Math.max(orbitAltitude(body), body.kind === 'star' ? body.radius * .8 : 2000);
  for (let ring = 1; ring <= 4; ring++) for (let i = 0; i < 32; i++) {
    const a = i * Math.PI / 16, x = p.x + Math.sin(a) * base * ring, y = p.y - Math.cos(a) * base * ring;
    if (near.some(b => Math.hypot(x - b.x, y - b.y) < b.r + 600)) continue;
    const r = Math.hypot(x - h.x, y - h.y), t = Math.atan2(x - h.x, -(y - h.y)), v = Math.sqrt(host.gravity / r);
    return { x, y, vx: h.vx + Math.cos(t) * v, vy: h.vy + Math.sin(t) * v, heading: t + Math.PI / 2, orbitBody: host.id };
  }
  return null;
}
export const canJump = () => free() && has(G.lander.design, 'hyperdrive') && (G.lander.stock.hypercharge || 0) >= 100 - 1e-8;
export function hyperJump(id) {
  ensureBody(id); const t = byId(id); if (!canJump() || !t || !safeArrival(t)) return false;
  G.lander.stock.hypercharge = 0; delete G.flight.ship.autopilot; keys.clear(); setWarp(1); G.flight.warp = { target: id, time: 0, jumped: false }; on.sound('launch'); on.changed(); return true;
}
function warp(f, dt) {
  const w = f.warp; w.time += dt;
  if (w.time >= 1.6 && !w.jumped) { ensureBody(w.target); const t = byId(w.target), exit = t && safeArrival(t); if (!exit) { f.warp = null; G.lander.stock.hypercharge = 100; on.toast('Arrival blocked. The Hyper Drive kept its charge.'); return; } Object.assign(f.ship, exit, { heat: 0, declined: t.id, noDock: clock.t + 12 }); w.jumped = true; f.gateRest = 12; G.stats.jumps++; G.stats.hyper++; reveal(t); moveWorlds(0, f.ship); }
  if (w.time >= 4) { const t = byId(w.target); f.warp = null; f.gateRest = 12; on.sound('fuel'); on.toast('Jump complete. Welcome to ' + t.name + '.'); on.changed(); save(); }
}
let chartTimer = 0;
function explore(f, dt) {
  chartTimer += dt; f.gateRest = Math.max(0, (f.gateRest || 0) - dt); const s = f.ship, home = systemPosition(planetBody);
  if (chartTimer > 2) {
    chartTimer = 0; const x = s.x + home.x, y = s.y + home.y; discoverAround(x, y); let added = false;
    for (const root of chart.values()) if (!byId(root.id) && Math.hypot(x - root.anchor.x, y - root.anchor.y) < 6000000) { ensureSystem(root.id); added = true; }
    if (added) trimSystems(inUse());
  }
  if (f.gateRest || f.descent || f.dock || f.warp) return;
  const gate = bodies.find(b => b.kind === 'wormhole' && b.active && Math.hypot(s.x - b.x, s.y - b.y) < b.radius * .8); if (!gate) return;
  let twin; if (gate.playerGate) twin = byId(gate.pair); else { ensureSystem(gate.destination); twin = byId(gate.destination + '_gate') || byId(gate.destination); }
  const exit = twin && safeArrival(twin); if (!exit) return;
  const root = rootOf(twin), host = gate.playerGate ? byId(twin.orbit.parent) : root; reveal(twin); reveal(root);
  Object.assign(s, exit, { heat: 0, declined: host.id }); delete s.autopilot; f.gateRest = 12; G.stats.jumps++; setWarp(1); moveWorlds(0, s); on.sound('emerge'); on.toast('Wormhole crossed. Welcome to ' + host.name + '.'); on.changed(); save();
}
export function inUse() {
  const ids = new Set(['star', 'vesper']), add = b => b && ids.add(rootOf(b).id), s = G.flight?.ship;
  for (const b of G.buildings) add(b.body); for (const t of G.stations) add(byId(t.host)); for (const g of G.gates) add(byId(g.orbit.parent));
  add(G.colony); add(G.lander.body); add(G.flight?.origin); add(byId(s?.autopilot?.target)); add(byId(G.target)); add(byId(G.flight?.warp?.target)); if (s) add(nearestBody(s));
  for (const b of G.buildings) for (const id of b.job?.targets || []) add(byId(id)); return ids;
}
export function makeGates(maker, a, b) {
  const root = rootOf(a); if (a === b || a.kind === 'wormhole' || b.kind === 'wormhole' || rootOf(b) !== root || rootOf(maker.body) !== root || maker.stock.antimatter < 50 - 1e-8 || G.gates.length >= 128) return false;
  const n = G.nextGate++, ids = [`anti_gate_${n}_a`, `anti_gate_${n}_b`]; maker.stock.antimatter -= 50;
  [a, b].forEach((host, i) => { const radius = host.radius + Math.max(orbitAltitude(host), host.kind === 'star' ? host.radius * .8 : 3000); addGate({ id: ids[i], name: trueName(host) + ' Wormhole ' + n, pair: ids[1 - i], destination: root.id, orbit: { parent: host.id, radius, speed: Math.sqrt(host.gravity / radius ** 3), phase: i * Math.PI } }); });
  moveWorlds(0, G.flight?.ship || G.colony); save(); return true;
}
export function deployStation() {
  const f = G.flight, no = t => (on.toast(t), null);
  if (!flying() || f.descent || f.dock || !has(G.lander.design, 'stationcore')) return no('Fly a ship with a Station Core into space first.');
  if (G.credits < 4000) return no('Deploying a station costs 4,000 credits.'); if (G.stations.length >= 128) return no('Station limit reached.');
  const s = f.ship, host = nearestBody(s), x = s.x - host.x + 900, y = s.y - host.y, radius = Math.hypot(x, y);
  if (radius < host.radius + (host.kind === 'star' ? 7800 : host.kind === 'giant' ? 4800 : 600)) return no('Too close. Move farther away before deploying.');
  const st = { id: G.nextStation++, host: host.id, radius, phase: Math.atan2(x, -y) - clock.t * Math.sqrt(host.gravity / radius ** 3), antimatter: 0, wires: [], modules: [{ id: 1, type: 'core', x: 0, y: 0, dir: 0 }] };
  G.credits -= 4000; G.stations.push(st); on.sound('place'); on.changed(); save(); return st;
}

// ---- Time
export const time = { asked: 1, now: 1, colony: 1 };
export const canWarp = () => free() || !!docked();
function roomToWarp() {
  const s = G.flight.ship; for (const b of bodies) {
    if (!b.active && b.kind !== 'star') continue; const px = s.x - b.x, py = s.y - b.y, d = Math.hypot(px, py), closing = Math.max(0, -(px * (s.vx - b.vx) + py * (s.vy - b.vy)) / Math.max(1, d));
    const margin = s.autopilot?.target === b.id ? 8000 : b.kind === 'star' ? 11000 : b.kind === 'giant' ? 8000 : b.kind === 'wormhole' ? 0 : 3500; if (d <= b.radius + margin + closing * 3) return false;
  } return true;
}
function autoSpeed() {
  const s = G.flight.ship, t = byId(s.autopilot?.target); if (!t || !roomToWarp()) return 1;
  const p = homePosition(t), d = Math.hypot(p.x - s.x, p.y - s.y), v = Math.hypot(s.vx - t.vx, s.vy - t.vy), left = Math.max(0, d - t.radius - (s.autopilot.mode === 'orbit' ? orbitAltitude(t) : 4000));
  const secs = Math.max(0, left - v * v / (2 * (d > 200000 ? 8500 : 2200)) - 15000) / Math.max(6500, v); let rate = secs > 120 ? 250 : secs > 45 ? 100 : secs > 15 ? 25 : secs > 8 ? 10 : secs > 4 ? 5 : secs > 1 ? 3 : 1;
  for (const b of bodies) { if (!b.active && b.kind !== 'star' || b === t || b.kind === 'wormhole') continue; const eta = (Math.hypot(s.x - b.x, s.y - b.y) - b.radius - 12000) / Math.max(6500, v); if (eta < 2) return 1; if (eta < 8) rate = Math.min(rate, 5); else if (eta < 20) rate = Math.min(rate, 25); }
  return rate;
}
export function setWarp(v) { time.asked = v; time.now = typeof v === 'number' ? v : 1; }
function pickWarp() { if (!canWarp()) { if (!G.flight?.prompt) time.asked = 1; return time.now = 1; } if (G.flight.dock) return time.now = time.asked > 1 ? time.asked : 1; return time.now = time.asked === 'auto' ? autoSpeed() : time.asked > 1 && !roomToWarp() ? 1 : time.asked; }

// ---- One slice of flight
export function stepFlight(dt) {
  const f = G.flight; if (!f) return;
  if (f.death) return die(f, dt); if (f.landing) return settle(f, dt); if (f.prompt || f.dockOffer) return;
  f.time += dt; const ship = G.lander;
  if (f.time < CLIMB) { ship.stock.gas = Math.max(0, f.launchFuel - launchSpent(f)); ship.elevation = f.startElevation + 7500 * (f.time / CLIMB) ** 2; return; }
  enterOrbit(f); const s = f.ship;
  if (f.warp) { warp(f, dt); return; } if (f.dock) { holdDock(f, dt); return; }
  if (f.descent) { fall(f, dt); if (G.flight?.ship) ship.stock.gas = s.fuel; return; }
  let left = dt; const slice = time.now > 10 ? 1 / 20 : 1 / 60;
  while (left > 1e-6) {
    const h = Math.min(left, slice); left -= h; if (heatUp(s, h)) return;
    const b = nearestBody(s), px = s.x - b.x, py = s.y - b.y, d = Math.hypot(px, py); f.body = b;
    if (s.declined && (s.declined !== b.id || d > b.radius + REQUEST + 200)) s.declined = null;
    if (f.time >= ORBIT) {
      if (s.autopilot) { guide(s, h, b); if (f.descent) break; }
      else {
        if (b.landable && !s.declined && d <= b.radius + REQUEST) { f.prompt = b.id; keys.clear(); setWarp(1); on.changed(); break; }
        s.heading += ((keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) - (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0)) * shipStats(ship.design).turn * h;
        s.throttle = (keys.has('KeyW') || keys.has('ArrowUp')) && s.fuel > 0 ? 1 : 0;
        if (s.throttle) { const st = shipStats(ship.design); s.vx += Math.sin(s.heading) * st.thrust * h; s.vy -= Math.cos(s.heading) * st.thrust * h; s.fuel = Math.max(0, s.fuel - .3 * st.burn * h); s.trimSpent = 0; }
        trim(s, b, h, (keys.has('KeyR') ? 1 : 0) - (keys.has('KeyF') ? 1 : 0));
        if (keys.has('KeyS') || keys.has('ArrowDown')) { const k = Math.exp(-1.1 * h); s.vx = b.vx + (s.vx - b.vx) * k; s.vy = b.vy + (s.vy - b.vy) * k; }
      }
    }
    const r3 = Math.max(b.radius, d) ** 3; s.vx -= px * b.gravity / r3 * h; s.vy -= py * b.gravity / r3 * h; s.x += s.vx * h; s.y += s.vy * h;
    // Nobody falls through the ground: getting this low always becomes a landing.
    if (b.landable && !s.autopilot && Math.hypot(s.x - b.x, s.y - b.y) < b.radius + 1100) { beginDescent(b); break; }
  }
  ship.stock.gas = s.fuel; if (!G.flight.descent && f.time >= ORBIT) findDock(f);
}
let bank = 0;
/** Moves worlds, production and the ship together for one frame. */
export function advance(elapsed, events) {
  const rate = G.flight ? pickWarp() : (time.now = 1, time.colony); let left = elapsed * rate; const big = rate > 20 ? .1 : .05;
  while (left > 1e-6) {
    const h = Math.min(big, left); left -= h; moveWorlds(h, G.flight?.ship || G.colony, destinationRoots());
    bank += h; const beat = rate > 20 ? .5 : .1; while (bank >= beat - 1e-9) { tick(G, beat, events); bank -= beat; }
    if (G.flight) { const had = G.flight; if (had.ship) explore(had, h); stepFlight(h); if (!G.flight || G.flight.prompt || G.flight.dockOffer || G.flight.descent && rate > 1) break; if (rate > 1) { const r = pickWarp(); if (r < rate) left = Math.min(left * r / rate, elapsed); } }
  }
}
const destinationRoots = () => { const t = byId(G.flight?.ship?.autopilot?.target); return t ? new Set([rootOf(t).id]) : undefined; };
export { systemExtent, observed, surveyed, knownStars };
