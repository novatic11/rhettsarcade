// Draws the game: the world under the colony, buildings, wires, the ship and the sky.
// Everything is placed relative to one origin (the colony's world, or the ship in flight),
// so numbers stay small and crisp even light years from home.
import { $, svg, clamp, smooth, lerp, wrap, show, DEG, reducedMotion } from './util.js';
import { G, here, exitsOf, DIRS } from './state.js';
import { types, portsOf, resourceColors, BUILDING_SCALE, footprint, isShip, recovered } from './economy.js';
import { bodies, hooks, planetBody, byId, clock } from './worlds.js';
import { shipStats, isAnti } from './parts.js';
import { worldArt, shipArt, buildingArt, stationArt } from './art.js';
import { stationPosition, keys, CELL, STATION_SCALE, ORBIT, CLIMB, nearestBody, landingBody } from './flight.js';
import { salvageOn } from './colony.js';

const scene = document.querySelector('.scene'), planet = document.querySelector('.planet'), camera = $('world-camera'), colonyLayer = $('colony'), worldsLayer = $('worlds');
const sky = $('space-sky'), skyContext = sky.getContext('2d');
export const size = { w: 1, h: 1, left: 0, top: 0 };
/** What the camera shows: `h` world units fit in the scene's height. */
export const cam = { angle: 14 / DEG, h: 1100, want: 1100, aim: null, rot: 0, k: 1, vx: 0, vy: 0, zoom: 1, flash: 0, shake: 0 };
export let origin = planetBody;
export function measure() { const r = scene.getBoundingClientRect(); if (r.width && r.height) Object.assign(size, { w: r.width, h: r.height, left: r.left, top: r.top }); }
new ResizeObserver(measure).observe(scene); addEventListener('scroll', measure, { passive: true }); addEventListener('resize', measure); measure();

// ---- Screen and world
export function toScreen(x, y) { const c = Math.cos(cam.rot), s = Math.sin(cam.rot), X = x * c - y * s, Y = x * s + y * c; return { x: size.w / 2 + (X - cam.vx) * cam.k, y: size.h / 2 + (Y - cam.vy) * cam.k }; }
export function toWorld(px, py) { const X = (px - size.left - size.w / 2) / cam.k + cam.vx, Y = (py - size.top - size.h / 2) / cam.k + cam.vy, c = Math.cos(-cam.rot), s = Math.sin(-cam.rot); return { x: X * c - Y * s, y: X * s + Y * c }; }
/** The surface direction under a pointer. Only meaningful in the colony view. */
export function angleAt(event) { const p = toWorld(event.clientX, event.clientY); return Math.hypot(p.x, p.y) < 8 ? cam.angle : Math.atan2(p.x, -p.y); }
/** A point standing on the surface at an angle, in the colony's own coordinates. */
export function spot(body, angle, up = 0, side = 0) { const r = body.radius + up, c = Math.cos(angle), s = Math.sin(angle); return { x: s * r + side * c, y: -c * r + side * s }; }
export const maxHeight = body => body.radius * 2.9;
export const closeHeight = body => clamp(body.radius * .78, 760, 1250);
export function lookAt(angle, h) { cam.aim = angle; if (h) cam.want = h; }
export const wide = () => cam.k < .24;

// ---- Worlds
const drawn = new Map();
hooks.removed = body => { drawn.get(body.id)?.remove(); drawn.delete(body.id); };
function worldNode(body) { let n = drawn.get(body.id); if (!n) { n = worldArt(body); drawn.set(body.id, n); worldsLayer.append(n); } return n; }
function placeWorlds() {
  const reach = Math.hypot(size.w, size.h) / cam.k / 2 + Math.hypot(cam.vx, cam.vy);
  for (const body of bodies) {
    const x = body.x - origin.x, y = body.y - origin.y, ring = /Quasar|Pulsar|Neutron/.test(body.starType || '') ? 3.8 : body.kind === 'star' ? 2.3 : 1.5;
    const visible = (G.flight ? body.active : body === G.colony) && Math.hypot(x, y) - body.radius * ring < reach && body.radius * cam.k > .6;
    if (!visible) { const n = drawn.get(body.id); if (n && n.style.display !== 'none') n.style.display = 'none'; continue; }
    const n = worldNode(body); if (n.style.display) n.style.display = ''; n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)})`);
  }
}

// ---- Buildings and their ports
const titled = s => s[0].toUpperCase() + s.slice(1);
/** Where a port sits, relative to the building's foot. */
export function portXY(b, p) {
  if (b.station) return { x: p.x, y: p.y };
  if (isShip(b)) return { x: p.x, y: p.y };
  const side = types[b.type].ports.filter(q => Math.sign(q.x) === Math.sign(p.x)), mid = side.reduce((n, q) => n + q.y, 0) / side.length, anti = types[b.type].ports[0].resource === 'antimatter';
  return { x: (anti ? Math.sign(p.x) * 43 : p.x) * BUILDING_SCALE, y: ((anti ? -42 : mid) + (p.y - mid) * 1.5) * BUILDING_SCALE };
}
function portNode(b, p) {
  const ship = isShip(b), at = portXY(b, p), scale = ship ? 1.5 : BUILDING_SCALE, side = p.x < 0 ? -1 : 1, name = p.storageResource === 'hypercharge' ? 'Hyper Drive charge' : titled(p.resource) + ' ' + p.direction;
  const g = svg('g', { class: 'port', transform: `translate(${at.x} ${at.y}) scale(${scale})`, role: 'button', tabindex: 0, 'aria-label': b.name + ': ' + name, 'data-port': p.id, 'data-direction': p.direction, 'data-resource': p.resource });
  g.append(svg('circle', { r: 22, fill: 'transparent', style: 'stroke:none' }), svg('circle', { class: 'port-dot', r: 11, fill: resourceColors[p.resource] }), svg('circle', { r: 4.2, fill: p.direction === 'out' ? '#fff4d6' : '#59483a', style: 'stroke:none' }));
  const t = svg('text', { class: 'port-label', x: side * 18, y: 4, 'text-anchor': side < 0 ? 'end' : 'start' }); t.textContent = name; g.append(t);
  g.port = { entity: b, port: p }; return g;
}
let layoutKey = '', shownBody = null;
export const dirty = { layout: true, wires: true };
export const redraw = () => { dirty.layout = dirty.wires = true; };
export const redrawWires = () => { dirty.wires = true; };
export const shownColony = () => shownBody;
function stand(node, body, angle, up = 0) { const p = spot(body, angle, up); node.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)}) rotate(${(angle * DEG).toFixed(3)})`); }
export function moveBuilding(b) { if (b.node) stand(b.node, b.body, b.angle); dirty.wires = true; }
function layout(body) {
  dirty.layout = false; shownBody = body;
  const keep = new Set(), layer = $('buildings');
  for (const b of G.buildings) {
    if (b.body !== body) { b.node?.remove(); continue; }
    if (!b.node) {
      b.node = buildingArt(b.type, body); b.node.classList.add('building');
      for (const [k, v] of Object.entries({ 'data-building-id': b.id, 'data-type': b.type, tabindex: 0, role: 'group', 'aria-label': `${b.name}. Drag, or use the arrow keys, to move it.` })) b.node.setAttribute(k, v);
      for (const p of types[b.type].ports) b.node.append(portNode(b, p));
      b.node.building = b;
    }
    if (b.node.parentNode !== layer) layer.append(b.node); keep.add(b.node); stand(b.node, body, b.angle);
  }
  for (const n of [...layer.children]) if (!keep.has(n)) n.remove();
  const crates = $('crates'); crates.replaceChildren();
  for (const c of salvageOn(body)) if (!c.taken) { const n = crateArt(); n.dataset.crate = c.id; stand(n, body, c.angle); crates.append(n); }
  layoutKey = '';
}
function crateArt() {
  const g = svg('g', { class: 'crate' }), a = svg('g', { transform: 'scale(1.7)', stroke: '#615049', 'stroke-width': 2.5, 'stroke-linejoin': 'round' });
  a.append(svg('path', { d: 'M-24 2Q0-5 26 3', fill: 'none', stroke: '#6e4936', 'stroke-width': 4, 'stroke-linecap': 'round' }), svg('path', { d: 'M-16-1L-13-22L11-26L17-3Z', fill: '#b2a97d' }), svg('path', { d: 'M-14-15L14-18M-3-24L0-2', stroke: '#7d7258', fill: 'none' }), svg('path', { d: 'M10-24L20-34', stroke: '#8a9b90', fill: 'none' }), svg('circle', { class: 'life-beacon', cx: 21, cy: -35, r: 3.2, fill: '#efc45b', 'stroke-width': 1.4 }));
  g.append(a); return g;
}

// The ship's own ports change as it is repaired, rebuilt or recovered.
function shipPortsLayout() {
  const ship = G.lander, layer = $('lander-ports'), visible = !G.flight && ship.body === shownBody && !ship.rover && ship.state !== 'lifting';
  if (visible) stand(layer, ship.body, ship.angle, ship.elevation);
  const key = visible ? portsOf(ship).map(p => p.id + p.x + p.y).join() : ''; if (layer.dataset.key === key) return;
  layer.dataset.key = key; layer.replaceChildren(...(visible ? portsOf(ship).map(p => portNode(ship, p)) : [])); dirty.wires = true;
}
export function portNodes() { return [...document.querySelectorAll('#buildings .port, #lander-ports .port')]; }

// ---- Wires
function portSpot(b, p) { const at = portXY(b, p), a = b.angle, r = b.body.radius + (isShip(b) ? b.elevation : 0), c = Math.cos(a), s = Math.sin(a); return { x: s * r + at.x * c - at.y * s, y: -c * r + at.x * s + at.y * c }; }
export function wirePath(a, b, body) {
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, n = Math.hypot(mx, my) || 1, r = body.radius * .85;
  const near = clamp(Math.hypot(a.x - b.x, a.y - b.y) / (body.radius * .8)); // short wires hang, long ones run under the crust
  const depth = lerp(body.radius * 1.0 - 30, r, near); return `M${a.x.toFixed(1)} ${a.y.toFixed(1)}Q${(mx / n * depth).toFixed(1)} ${(my / n * depth).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
}
export let onWire = () => {}; export function setWireHandler(fn) { onWire = fn; }
function wires() {
  dirty.wires = false; const layer = $('wires'); layer.replaceChildren(); const used = new Set();
  for (const c of G.connections) {
    if (c.from.station || c.to.station || c.from.body !== shownBody || c.to.body !== shownBody || isShip(c.to) && G.flight) continue;
    used.add(c.from.id + c.out.id); used.add(c.to.id + c.in.id);
    const d = wirePath(portSpot(c.from, c.out), portSpot(c.to, c.in), shownBody), hit = svg('path', { d, fill: 'none', stroke: 'transparent', 'stroke-width': 26, class: 'wire-hit' });
    hit.append(Object.assign(svg('title'), { textContent: `${titled(c.resource)}: ${c.from.name} → ${c.to.name}. Right-click to remove.` })); hit.addEventListener('contextmenu', e => { e.preventDefault(); onWire(c); });
    layer.append(svg('path', { d, class: 'wire wire-outline' }), svg('path', { d, class: 'wire', stroke: resourceColors[c.resource] }), hit);
  }
  for (const n of portNodes()) n.classList.toggle('open', !used.has(n.port.entity.id + n.port.port.id));
}
export function previewWire(from, event) {
  const node = $('wire-preview'); if (!from) { node.removeAttribute('d'); return; }
  const a = portSpot(from.entity, from.port), b = toWorld(event.clientX, event.clientY); node.setAttribute('stroke', resourceColors[from.port.resource]); node.setAttribute('d', `M${a.x} ${a.y}L${b.x} ${b.y}`);
}

// ---- Placement ghost
export function showGhost(type, angle, free) {
  const g = $('placement-ghost'), key = type + ':' + G.colony.id; if (!type) { g.setAttribute('visibility', 'hidden'); return; }
  if (g.dataset.key !== key) { g.dataset.key = key; g.replaceChildren(...buildingArt(type, G.colony).children); }
  g.setAttribute('visibility', 'visible'); g.classList.toggle('invalid', !free); stand(g, G.colony, angle);
}

// ---- The ship
const lander = $('crashed-lander'), flight = $('lander-flight'), engines = $('lander-engines'), dust = $('lander-dust'), shadow = $('lander-shadow'), clip = $('lander-clip');
const wheels = svg('g', { opacity: 0, 'aria-hidden': 'true' });
function wheelArt(x) { const g = svg('g', { transform: `translate(${x} 4)` }); g.dataset.x = x; g.append(svg('circle', { r: 6.5, fill: '#44434b', stroke: '#615049', 'stroke-width': 2.5 }), svg('circle', { r: 3.6, fill: '#c1b594', stroke: '#78685c', 'stroke-width': 1.5 }), svg('path', { d: 'M-3 0H3M0-3V3', stroke: '#78685c', 'stroke-width': 1 })); return g; }
const jets = svg('g', { class: 'core-trim-nozzles', transform: 'translate(-2 -23)' });
for (const side of [-1, 1]) jets.append(svg('path', { d: `M${side * 21} -2L${side * 25} -3V3L${side * 21} 2Z`, fill: '#516f83', stroke: '#b9d3da', 'stroke-width': 1 }), svg('path', { class: 'trim-flame', d: `M${side * 25} -1L${side * 31} 0L${side * 25} 1Z`, fill: '#bbecff' }));
flight.append(jets, wheels);
const plain = [...flight.children].filter(n => n !== engines && n !== wheels), flameArt = engines.children[0].cloneNode(true);
let custom = null, designKey = null;
export const plainShipArt = () => plain.filter(n => n !== jets).map(n => { const c = n.cloneNode(true); c.style.display = ''; return c; });
function dressShip() {
  const d = G.lander.design, key = JSON.stringify(d); if (key === designKey) return; designKey = key;
  custom?.remove(); custom = null; for (const n of plain) n.style.display = d ? 'none' : ''; engines.replaceChildren(); wheels.replaceChildren();
  const flame = (x, y, cool) => { const f = flameArt.cloneNode(true); f.dataset.x = x; f.dataset.y = y; if (cool) [...f.children].forEach((p, i) => p.setAttribute('fill', ['#73bac9', '#b3ebdb', '#ecfff1'][i])); engines.append(f); };
  if (!d) { flame(-12, -3); flame(12, -3); wheels.append(wheelArt(-23), wheelArt(22)); return; }
  custom = shipArt(d); flight.insertBefore(custom, wheels); const bottom = Math.max(...d.parts.map(p => p.y));
  for (const p of d.parts) { const x = p.x * 12, y = (p.y - bottom) * 12 - 8; if (['engine', 'ion', 'antiengine'].includes(p.type)) flame(x, y + 8, p.type !== 'engine'); if (p.type === 'wheel') wheels.append(wheelArt(x)); }
}
function flames(length, width = 1, t = clock.t) { [...engines.children].forEach((f, i) => { const k = reducedMotion ? 1 : 1 + Math.sin(t * 39 + i * 2) * .1 + Math.sin(t * 61 + i) * .05; f.setAttribute('transform', `translate(${f.dataset.x} ${f.dataset.y}) scale(${width} ${Math.max(0, length * k).toFixed(3)})`); }); }
let wheelTurn = 0;
function drawShip(now) {
  dressShip(); const s = G.lander, f = G.flight; let x, y, angle, scale = 1, hidden = false, nose = 0;
  const closed = ['grounded', 'lifting'].includes(s.state); if (closed !== clip.hasAttribute('clip-path')) closed ? clip.setAttribute('clip-path', 'url(#lander-emergence)') : clip.removeAttribute('clip-path');
  if (f) {
    const ship = f.ship; x = 0; y = 0;
    if (!ship) { angle = f.angle; nose = 0; } else { angle = ship.heading; if (f.time < ORBIT) { const b = f.origin, up = Math.atan2(ship.x - b.x, -(ship.y - b.y)); angle = up + wrap(ship.heading - up) * smooth((f.time - CLIMB) / 3); } }
    const tall = Math.max(70, shipStats(s.design).height); scale = Math.max(1, 46 / (tall * cam.k));
    const thrust = f.landing || f.dock || f.death ? 0 : !ship ? .8 + 2.3 * smooth(f.time / 1.5) : f.time < ORBIT ? 2.4 * (1 - smooth((f.time - CLIMB) / 3)) : ship.throttle * 2;
    engines.setAttribute('opacity', thrust > .02 ? 1 : 0); flames(thrust, ship ? 1 : 1.2, now); wheels.setAttribute('opacity', 0); dust.setAttribute('opacity', 0); shadow.setAttribute('opacity', 0);
    flight.setAttribute('transform', `translate(0 0) rotate(${nose})`);
    if (f.landing) { const b = s.body; x = Math.sin(s.angle) * b.radius + b.x - origin.x; y = -Math.cos(s.angle) * b.radius + b.y - origin.y; angle = s.angle; shadow.setAttribute('opacity', .25); scale = 1; }
    if (f.death) hidden = f.death.time > .15;
    document.querySelectorAll('.core-trim-nozzles').forEach(g => g.classList.toggle('firing', !!ship?.trimming));
  } else {
    hidden = s.body !== shownBody; angle = s.angle; const p = spot(s.body, s.angle, 0); x = p.x; y = p.y;
    if (['lifting', 'hovering'].includes(s.state)) {
      const T = reducedMotion ? 1.2 : 4.4, lift = s.state === 'hovering' ? 1 : smooth((s.flightTime - .7) / (T - .7)), t = s.flightTime, sway = reducedMotion ? 0 : 1;
      const tilt = s.state === 'hovering' ? Math.sin(t * 1.25) * .6 * sway : 13 * (1 - lift) + Math.sin(t * 54) * (1 - lift) * 1.1 * sway;
      flight.setAttribute('transform', `translate(0 ${7 * (1 - lift) - s.elevation / 2}) rotate(${tilt} -3 -10)`);
      engines.setAttribute('opacity', Math.min(1, t / .45)); flames(s.state === 'hovering' ? .78 : 1, 1, now); shadow.setAttribute('opacity', .25 - lift * .12);
      const q = clamp((t - .3) / 2.1); dust.setAttribute('opacity', reducedMotion ? 0 : Math.sin(q * Math.PI) * .7);
      [...dust.children].forEach((d, i) => d.setAttribute('transform', `translate(${(i % 2 ? 1 : -1) * (8 + q * (30 + i * 6))} ${2 - Math.sin(q * Math.PI) * (6 + i % 3 * 4)}) scale(${.7 + q * .7})`)); wheels.setAttribute('opacity', 0);
    } else if (s.rover) {
      wheels.setAttribute('opacity', 1); engines.setAttribute('opacity', 0); dust.setAttribute('opacity', 0); shadow.setAttribute('opacity', .2);
      const bump = Math.abs(rover.speed) > 20 && !reducedMotion ? Math.sin(s.angle * s.body.radius / 21) * 1.1 : 0; flight.setAttribute('transform', `translate(0 ${-10 + bump}) rotate(${clamp(rover.speed / 130, -3, 3)})`);
      wheelTurn = s.angle * s.body.radius / 13 * DEG; for (const w of wheels.children) w.setAttribute('transform', `translate(${w.dataset.x} 4) rotate(${wheelTurn % 360})`);
    } else {
      const g = s.state === 'grounded'; flight.setAttribute('transform', g ? 'translate(0 7) rotate(13 -3 -10)' : s.state === 'crashed' ? 'translate(0 2) rotate(7 0 -6)' : 'translate(0 0)'); engines.setAttribute('opacity', 0); dust.setAttribute('opacity', 0); wheels.setAttribute('opacity', 0); shadow.setAttribute('opacity', .25);
    }
  }
  lander.style.display = hidden ? 'none' : ''; lander.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)}) rotate(${(angle * DEG).toFixed(2)}) scale(${scale.toFixed(3)})`);
}
export const rover = { speed: 0 };

// ---- Stations
const stationsLayer = $('space-stations'), stationNodes = new Map();
export const energyPort = (m, i) => m.type === 'array' ? { x: 110, y: (i - 1) * 38 } : { x: -100, y: m.type === 'antimill' ? -45 : 0 };
export function stationDrawing(st, decorate) {
  const g = svg('g'), at = (m, d) => st.modules.find(o => o.x === m.x + DIRS[d][0] && o.y === m.y + DIRS[d][1]);
  for (const m of st.modules) for (const d of exitsOf(m)) { const o = at(m, d); if (o && o.id > m.id && exitsOf(o).includes((d + 2) % 4)) g.append(svg('path', { d: `M${m.x * CELL} ${m.y * CELL}L${o.x * CELL} ${o.y * CELL}`, stroke: '#9aaab5', 'stroke-width': 28 })); }
  for (const w of st.wires) { const a = st.modules.find(m => m.id === w.from), b = st.modules.find(m => m.id === w.to); if (!a || !b) continue; const p = energyPort(a, w.port), q = energyPort(b, 0), line = svg('path', { class: 'station-cable', d: `M${a.x * CELL + p.x} ${a.y * CELL + p.y}Q${(a.x + b.x) * CELL / 2} ${(a.y + b.y) * CELL / 2 - 70} ${b.x * CELL + q.x} ${b.y * CELL + q.y}`, fill: 'none', stroke: '#edc875', 'stroke-width': decorate ? 6 : 3 }); decorate?.wire(line, w); g.append(line); }
  for (const c of G.connections) { if (c.from.station !== st || c.to.station !== st) continue; const a = c.from.module, b = c.to.module, line = svg('path', { class: 'station-cable', d: `M${a.x * CELL + c.out.x} ${a.y * CELL + c.out.y}Q${(a.x + b.x) * CELL / 2} ${(a.y + b.y) * CELL / 2 - 100} ${b.x * CELL + c.in.x} ${b.y * CELL + c.in.y}`, fill: 'none', stroke: '#ba9eff', 'stroke-width': decorate ? 6 : 4 }); decorate?.cable(line, c); g.append(line); }
  for (const m of st.modules) { const n = svg('g', { class: 'station-node' + (m.productionRate > 0 ? ' working' : ''), transform: `translate(${m.x * CELL} ${m.y * CELL})` }); n.append(stationArt(m)); n.module = m; decorate?.node(n, m); g.append(n); }
  return g;
}
export function refreshStation(st) { stationNodes.get(st.id)?.remove(); stationNodes.delete(st.id); }
export let onStation = () => {}; export function setStationHandler(fn) { onStation = fn; }
function placeStations() {
  for (const st of G.stations) {
    const p = stationPosition(st), x = p.x - origin.x, y = p.y - origin.y, near = G.flight ? Math.hypot(x, y) * cam.k < Math.hypot(size.w, size.h) : p.host === G.colony; let n = stationNodes.get(st.id);
    if (!near) { if (n) n.style.display = 'none'; continue; }
    if (!n) { n = stationDrawing(st); n.addEventListener('click', e => { e.stopPropagation(); onStation(st, e.target.closest('.station-node')?.module.id); }); stationNodes.set(st.id, n); stationsLayer.append(n); }
    n.style.display = ''; n.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${STATION_SCALE})`);
  }
}

// ---- Camera
function followCamera(dt) {
  const ease = r => 1 - Math.exp(-r * dt), f = G.flight; cam.flash = Math.max(0, cam.flash - dt * 3); cam.shake = Math.max(0, cam.shake - dt * 1.6);
  if (!f) {
    const b = G.colony, s = G.lander; origin = b;
    if (s.rover) { cam.aim = s.angle; cam.want = Math.min(cam.want, closeHeight(b)); }
    if (cam.aim !== null) { const d = wrap(cam.aim - cam.angle); cam.angle = wrap(cam.angle + d * ease(s.rover ? 9 : 6)); if (Math.abs(d) < .0008 && !s.rover) cam.aim = null; }
    cam.want = clamp(cam.want, 420, maxHeight(b)); cam.h += (cam.want - cam.h) * ease(10); cam.rot = -cam.angle; cam.k = size.h / cam.h;
    const t = smooth((cam.h - b.radius) / (b.radius * 1.7)); cam.vx = 0; cam.vy = -lerp(b.radius + cam.h * .17, 0, t); return;
  }
  f.zoom += (f.zoomTarget - f.zoom) * ease(10); let h, rot, off = 0, quick = 3; const s = f.ship;
  if (f.landing) { origin = { x: G.lander.body.x + Math.sin(G.lander.angle) * G.lander.body.radius, y: G.lander.body.y - Math.cos(G.lander.angle) * G.lander.body.radius }; h = 900; rot = -G.lander.angle; off = -130; }
  else if (!s) { const r = f.origin.radius + G.lander.elevation; origin = { x: f.origin.x + Math.sin(f.angle) * r, y: f.origin.y - Math.cos(f.angle) * r }; h = 820 + 900 * smooth((f.time - 1) / 6); rot = -f.angle; off = 0; quick = 2; }
  else {
    origin = s; const b = f.body || nearestBody(s), d = Math.hypot(s.x - b.x, s.y - b.y), alt = Math.max(0, d - b.radius);
    if (f.descent) { const L = f.descent; h = clamp(L.alt * 1.7 + 420, 620, 3200); rot = -Math.atan2(s.x - b.x, -(s.y - b.y)); off = h * .14; }
    else if (f.dock || f.dockOffer) { h = 2600; rot = 0; }
    else { h = f.time < ORBIT ? lerp(1720, 9000, smooth((f.time - CLIMB) / 4)) : clamp(alt * 1.9 + 2600, 4200, 26000); rot = f.time < ORBIT ? -f.angle * (1 - smooth((f.time - CLIMB) / 4)) : 0; quick = 2.2; }
    h *= f.zoom;
  }
  cam.h = Math.exp(lerp(Math.log(cam.h), Math.log(h), ease(quick))); cam.rot = f.ship || f.landing ? wrap(cam.rot + wrap(rot - cam.rot) * ease(4)) : rot; cam.k = size.h / cam.h;
  cam.off = lerp(cam.off || 0, off, ease(4)); cam.vx = 0; cam.vy = cam.off;
  const shake = reducedMotion ? 0 : (!s ? Math.sin(Math.min(1, f.time / CLIMB) * Math.PI) * 3 : f.descent ? s.throttle * 1.2 : 0) + cam.shake * 26;
  if (shake) { cam.vx += Math.sin(clock.t * 43) * shake; cam.vy += Math.cos(clock.t * 37) * shake; }
}

// ---- The path ahead, drawn in the sky around the ship
function orbitPath() {
  const node = $('orbit-path'), f = G.flight, s = f?.ship;
  if (!s || f.time < ORBIT || f.landing || f.descent || f.dock || f.warp || f.death) { if (node.hasAttribute('d')) node.removeAttribute('d'); return; }
  const b = f.body || nearestBody(s), t = trajectory(s, b); let d = '', on = false;
  if (s.autopilot) { const g = byId(s.autopilot.target); d = g ? `M0 0L${g.x - s.x} ${g.y - s.y}` : ''; }
  else for (const p of t.points) { if (!p) { on = false; continue; } d += (on ? 'L' : 'M') + (p.x + b.x - s.x).toFixed(0) + ' ' + (p.y + b.y - s.y).toFixed(0); on = true; }
  node.setAttribute('d', d); node.setAttribute('stroke', s.autopilot ? '#88d5c9' : t.hits ? '#ef987c' : '#eac27b'); node.setAttribute('stroke-width', 1.6 / cam.k); node.setAttribute('stroke-dasharray', `${6 / cam.k} ${7 / cam.k}`); node.setAttribute('opacity', .55);
}
/** The current orbit around a body, as points, plus whether it meets the ground. */
export function trajectory(s, b, steps = 180) {
  const x = s.x - b.x, y = s.y - b.y, vx = s.vx - b.vx, vy = s.vy - b.vy, r = Math.hypot(x, y), mu = b.gravity, m = x * vy - y * vx, v2 = vx * vx + vy * vy, dot = x * vx + y * vy;
  const ex = ((v2 - mu / r) * x - dot * vx) / mu, ey = ((v2 - mu / r) * y - dot * vy) / mu, e = Math.hypot(ex, ey), axis = Math.atan2(ey, ex), p = m * m / mu, low = p / (1 + e), hits = low <= b.radius && (e < 1 || dot < 0), points = [];
  for (let i = 0; i <= steps; i++) { const a = i / steps * Math.PI * 2, q = 1 + e * Math.cos(a - axis), R = p / q; points.push(q <= .01 || R < b.radius || R > 400000 || p < 1 ? null : { x: Math.cos(a) * R, y: Math.sin(a) * R }); }
  return { points, hits, closed: e < 1, low: low - b.radius, high: e < 1 ? p / (1 - e) - b.radius : Infinity };
}

// ---- Blasts
const effects = new Set();
export function blast(x, y, angle = 0, body = null) { // worlds move, so a blast stays with the one it happened on
  if (body) { x -= body.x; y -= body.y; }
  const g = svg('g', { 'aria-hidden': 'true', 'pointer-events': 'none' }); g.append(svg('circle', { fill: 'none', stroke: '#ffe0a1', 'stroke-width': 8 }));
  for (let i = 0; i < 30; i++) g.append(svg('circle', { fill: i >= 20 ? '#493c3c' : ['#fff0ac', '#ffc057', '#ed683c', '#b84b35'][i % 4] })); camera.append(g); effects.add({ g, t: 0, x, y, angle, body }); cam.flash = reducedMotion ? .15 : .9; cam.shake = 1;
}
function runEffects(dt) {
  for (const e of effects) {
    e.t += dt; if (e.t > 3.8) { e.g.remove(); effects.delete(e); continue; } e.g.setAttribute('transform', `translate(${e.x + (e.body?.x || 0) - origin.x} ${e.y + (e.body?.y || 0) - origin.y}) rotate(${e.angle * DEG})`);
    [...e.g.children].forEach((p, i) => { if (!i) { p.setAttribute('cy', -30); p.setAttribute('r', 10 + e.t * 175); p.setAttribute('opacity', Math.max(0, 1 - e.t / .9)); return; } const smoke = i > 20, a = i * 2.39996, r = Math.min(e.t, 1.1) * (75 + i % 5 * 25); p.setAttribute('cx', Math.sin(a) * r); p.setAttribute('cy', -35 - Math.abs(Math.cos(a)) * r - (smoke ? e.t * 50 : 0)); p.setAttribute('r', (smoke ? 26 : 13 + i % 4 * 6) * (1 + e.t * (smoke ? 1 : .5))); p.setAttribute('opacity', smoke ? Math.min(1, e.t / .5) * Math.max(0, 1 - e.t / 3.7) * .6 : Math.max(0, 1 - e.t / (1 + i % 4 * .3))); });
  }
  const flash = $('impact-flash'); if (+flash.style.opacity !== cam.flash) flash.style.opacity = cam.flash;
}

// ---- Sky
let seed = 137; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
export const stars = Array.from({ length: 260 }, () => ({ x: rnd(), y: rnd(), size: .35 + rnd() * 1.15, brightness: .3 + rnd() * .65, phase: rnd() * Math.PI * 2 }));
const blend = (a, b, t) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`; let skyAt = 0; const drift = { x: 0, y: 0 };
function drawSky(now, dt) {
  const f = G.flight, body = f ? f.body || f.origin : G.colony, home = !f && body === planetBody;
  sky.style.opacity = home ? 0 : 1; if (home) { skyAt = 0; return; } if (!f && now - skyAt < .12) return; skyAt = now;
  const w = innerWidth, h = innerHeight, ratio = Math.min(devicePixelRatio || 1, 1.5), ctx = skyContext; if (sky.width !== Math.round(w * ratio) || sky.height !== Math.round(h * ratio)) { sky.width = Math.round(w * ratio); sky.height = Math.round(h * ratio); } ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  const alt = !f ? 0 : f.ship && !f.landing ? Math.hypot(f.ship.x - body.x, f.ship.y - body.y) - body.radius : f.landing ? 0 : G.lander.elevation, air = body.atmosphere, out = air ? smooth(alt / (air.height * 1.6)) : 1, low = air?.color || [21, 22, 40];
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, blend(low.map(v => v * .35), [4, 7, 16], out)); g.addColorStop(.45, blend(low.map(v => v * .67), [10, 20, 39], out)); g.addColorStop(1, blend(low, [21, 22, 40], out)); ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  if (f?.ship && !f.landing) { const v = Math.hypot(f.ship.vx - body.vx, f.ship.vy - body.vy) || 1, pace = Math.min(90, v * .02) * dt; drift.x -= (f.ship.vx - body.vx) / v * pace; drift.y -= (f.ship.vy - body.vy) / v * pace; }
  ctx.fillStyle = '#e6eeff'; const glow = .25 + .75 * out;
  for (const s of stars) { const x = ((s.x * w + drift.x * s.size) % w + w) % w, y = ((s.y * h + drift.y * s.size) % h + h) % h; ctx.globalAlpha = s.brightness * glow * (reducedMotion ? 1 : .85 + Math.sin(now * .5 + s.phase) * .15); const r = s.size; ctx.fillRect(x - r, y - r, r * 2, r * 2); } ctx.globalAlpha = 1;
}

// ---- Small signs of life
function animate(now) {
  if (reducedMotion || G.paused) return;
  for (const b of G.buildings) {
    if (b.body !== shownBody || !b.node) continue; const t = now + b.id * .71, on = b.rate > .001 || !!b.printJob || !!b.job, q = b.life ||= { beacon: b.node.querySelector('.life-beacon'), drill: [...b.node.querySelectorAll('.life-drill')], flame: b.node.querySelector('.life-flame'), glint: b.node.querySelector('.life-glint'), flow: b.node.querySelector('.life-flow'), printer: b.node.querySelector('.life-printer'), scope: b.node.querySelector('.telescope-mount') };
    q.beacon?.setAttribute('opacity', .72 + Math.sin(t * 1.4) * .15);
    for (const d of q.drill) d.setAttribute('transform', `translate(0 ${on ? Math.sin(t * 6) * 1.8 : 0})`);
    q.flame?.setAttribute('opacity', on ? .72 + Math.sin(t * 8) * .15 : .25); q.glint?.setAttribute('opacity', .09 + (Math.sin(t * .6) + 1) * .08); q.flow?.setAttribute('opacity', .18 + (Math.sin(t * 1.3) + 1) * .12);
    if (q.printer) { q.printer.setAttribute('transform', `translate(0 ${b.printJob ? Math.sin(t * 2) * 8 : 0})`); q.printer.setAttribute('opacity', b.printJob ? .7 : .15); }
    q.scope?.setAttribute('transform', `rotate(${b.job ? Math.sin(b.job.time * .9) * 22 : b.commissioned ? Math.sin(t * .18) * 3 : 0} 55 55)`);
  }
}
/** Colours a building's little lamp: green working, amber waiting, red needs you. */
export function lamp(b, kind) { if (b.lampKind === kind || !b.node) return; b.lampKind = kind; b.node.querySelector('.life-beacon')?.setAttribute('fill', { ok: '#9fd07e', idle: '#efc45b', warn: '#e2603f' }[kind]); }

let lastLife = 0;
/** Draws one frame. */
export function render(dt, now) {
  const f = G.flight; followCamera(dt);
  const body = f ? (f.landing ? G.lander.body : landingBody() || (f.ship ? f.body || f.origin : f.origin)) : G.colony;
  // A save can reopen around a star or a giant, where there is no ground to lay out.
  if (!shownBody && !body.landable) layout(G.lander.body);
  if (body.landable && (body !== shownBody || dirty.layout)) layout(body);
  shipPortsLayout(); if (dirty.wires) wires();
  planet.setAttribute('viewBox', `${(cam.vx - size.w / 2 / cam.k).toFixed(2)} ${(cam.vy - cam.h / 2).toFixed(2)} ${(size.w / cam.k).toFixed(2)} ${cam.h.toFixed(2)}`);
  camera.setAttribute('transform', `rotate(${(cam.rot * DEG).toFixed(3)})`); placeWorlds(); placeStations();
  const far = f && Math.hypot(shownBody.x - origin.x, shownBody.y - origin.y) * cam.k > 4000 || f && cam.k < .012; colonyLayer.style.display = far || !shownBody.active && f ? 'none' : ''; if (!far) colonyLayer.setAttribute('transform', `translate(${(shownBody.x - origin.x).toFixed(1)} ${(shownBody.y - origin.y).toFixed(1)})`);
  drawShip(now); orbitPath(); runEffects(dt); drawSky(now, dt); if (now - lastLife > .05) { lastLife = now; animate(now); }
}
export { isAnti, here, recovered, footprint, keys, show };
