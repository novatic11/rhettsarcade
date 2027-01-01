// Everything drawn on top of the world: building labels, the inspector, the shop and the flight panel.
import { $, el, text, show, fmt, money, clamp, toast, smooth } from './util.js';
import { G, emergencySeconds, emergencyRefill, save } from './state.js';
import { types, statusOf, capacity, rateOf, salesPrice, recovered, METAL_PRICE, resourceColors, sell, isShip, launchNeed } from './economy.js';
import { shipStats, has } from './parts.js';
import { byId, rootOf, planetBody, trueName, isObserved } from './worlds.js';
import { size, cam, origin, toScreen, spot, wide, lamp, rover } from './view.js';
import * as F from './flight.js';
import { affordable, refund, connect, salvageOn, SALVAGE, sellAll } from './colony.js';
import { act, openedMill, updateMill, updateScope, tickStation, openStation } from './panels.js';
import { describe } from './map.js';
import { audio } from './audio.js';

export const hud = { selected: null, choose() {}, drive() {}, launch() {}, remove() {}, move() {} };
const title = s => s[0].toUpperCase() + s.slice(1), layer = $('indicators'), labels = new Map();
const dot = r => el('i', { class: 'resource-dot', style: `background:${resourceColors[r]}` });
const OPENS = { mill: 'Build ship', antimill: 'Build ship', observatory: 'Open', antishop: 'Open shop', concentrator: 'Open wormholes' };
export const sells = type => !!salesPrice[type];

/** Sells one exporter's stock. */
export function sellOne(b) {
  const earned = sell(b); if (!earned) { toast('Nothing to sell yet.'); audio.play('error'); return; }
  G.credits += earned; G.stats.earned += earned; audio.play('export'); save();
}

// ---- Labels above buildings
function stop(node) { for (const e of ['pointerdown', 'click']) node.addEventListener(e, v => v.stopPropagation()); return node; }
function makeLabel(thing) {
  const ship = isShip(thing), node = el('div', { class: 'production-indicator' + (ship ? ' fuel-indicator' : ''), role: 'group' });
  const L = { node, main: el('div', { class: 'rate' }), sub: el('div', { class: 'stored' }) };
  if (!ship) { L.value = el('span'); L.main.append(dot(types[thing.type].output), L.value); }
  node.append(L.main, L.sub);
  if (ship) { L.fill = el('div', { class: 'fuel-fill' }); L.track = el('div', { class: 'fuel-track' }, L.fill); L.go = stop(el('button', { type: 'button', class: 'take-control', onclick: () => hud.launch() }, 'Launch')); L.drive = stop(el('button', { type: 'button', class: 'wheel-button', onclick: () => hud.drive() }, 'Drive rover')); node.append(L.track, L.go, L.drive); }
  else if (sells(thing.type)) { L.sell = stop(el('button', { type: 'button', class: 'mill-open', onclick: () => sellOne(thing) }, 'Sell')); node.append(L.sell); }
  else if (OPENS[thing.type]) { L.open = stop(el('button', { type: 'button', class: 'mill-open', onclick: () => act(thing) }, OPENS[thing.type])); node.append(L.open); }
  layer.append(node); return L;
}
const fillLabel = (L, main, sub) => { text(L.value || L.main, main); text(L.sub, sub); show(L.sub, !!sub); };
function shipLabel(L, s) {
  const fixed = recovered(s), need = F.needToLaunch(), fuel = s.stock.gas; show(L.go, fixed); show(L.drive, fixed);
  if (!fixed) { const lifting = s.state === 'lifting'; fillLabel(L, lifting ? 'Breaking free!' : 'Crashed lander', lifting ? '' : `Energy ${Math.min(10, Math.floor(s.stock.energy + 1e-6))}/10 · Metal ${Math.min(10, Math.floor(s.stock.metal + 1e-6))}/10`); L.fill.style.width = lifting ? '100%' : (Math.min(10, s.stock.energy) + Math.min(10, s.stock.metal)) * 5 + '%'; return; }
  const full = shipStats(s.design).fuel; fillLabel(L, s.name, `Fuel ${Math.floor(fuel)} / ${full}${s.receiving.gas > .01 ? ` · +${fmt(s.receiving.gas)}/s` : ''}`);
  L.fill.style.width = clamp(fuel / full) * 100 + '%'; L.go.disabled = !F.canLaunch(); text(L.go, F.canLaunch() ? 'Launch' : `Launch at ${need} fuel`);
}
function buildingLabel(L, b) {
  const t = types[b.type], state = statusOf(G, b), stock = b.stock[t.output];
  lamp(b, state.kind); L.node.classList.toggle('idle', state.kind === 'idle'); L.node.classList.toggle('warn', state.kind === 'warn');
  if (b.type === 'exporter' || b.type === 'antiexporter') { fillLabel(L, `${fmt(stock)} ${t.output}`, state.kind === 'warn' ? state.text : b.stock[t.output] ? `Worth ${money(stock * salesPrice[b.type][1])} credits` : 'Empty'); L.sell.disabled = stock < .01; }
  else if (['mill', 'antimill'].includes(b.type)) fillLabel(L, t.name, b.printJob ? 'Printing…' : b.hangar ? 'Ship in hangar' : 'Shipbuilder');
  else if (b.type === 'observatory') { fillLabel(L, 'Observatory', b.commissioned ? b.job ? 'Observing…' : `Level ${b.level}` : `Starting: ${Math.floor(b.stock.energy)} / 125 energy`); L.open.disabled = !b.commissioned; }
  else if (t.storage || b.type === 'antishop' || b.type === 'concentrator') fillLabel(L, `${fmt(stock)} ${t.output}`, state.kind === 'warn' ? state.text : `of ${capacity(b, t.output)}`);
  else fillLabel(L, `${fmt(b.rate)} ${t.output}/s`, state.kind === 'ok' ? '' : state.text);
}
export const labelOf = thing => labels.get(thing)?.node;
/** Labels are positioned every frame but rewritten ten times a second. */
export function placeLabels(rewrite) {
  const off = !!G.flight || G.lander.rover, body = G.colony, far = wide(), seen = new Set(); layer.classList.toggle('far', far); layer.hidden = off; if (off) return;
  for (const thing of [...G.buildings, G.lander]) {
    if (thing.body !== body) continue; seen.add(thing); let L = labels.get(thing); if (!L) { labels.set(thing, L = makeLabel(thing)); rewrite = true; }
    const ship = isShip(thing), up = ship ? Math.max(95, shipStats(thing.design).height * 2 + 20) + (thing.elevation || 0) : 235, p = spot(body, thing.angle, up), at = toScreen(p.x, p.y);
    const visible = at.x > -60 && at.x < size.w + 60 && at.y > 30 && at.y < size.h + 40 && (!far || thing === hud.selected || ship || L.node.classList.contains('warn')); show(L.node, visible);
    if (rewrite) ship ? shipLabel(L, thing) : buildingLabel(L, thing);
    if (visible) { L.node.style.left = at.x.toFixed(1) + 'px'; L.node.style.top = Math.max(far ? 20 : 60, at.y).toFixed(1) + 'px'; }
  }
  for (const [thing, L] of labels) if (!seen.has(thing)) { L.node.remove(); labels.delete(thing); }
}

// ---- Inspector
const panel = $('inspector'); let shown = null, parts = null;
export function select(thing) { if (hud.selected === thing) return; document.querySelector('.building.chosen')?.classList.remove('chosen'); hud.selected = thing; thing?.node?.classList.add('chosen'); inspector(); }
function inspector() {
  const b = hud.selected; if (!b || G.flight || G.lander.rover || b.body !== G.colony || !isShip(b) && !G.buildings.includes(b)) { hud.selected = null; shown = null; show(panel, false); return; }
  if (shown !== b) {
    shown = b; parts = { state: el('p', { class: 'inspect-state' }), facts: el('p') }; const ship = isShip(b), row = el('div', { class: 'inspect-row' });
    const button = (label, run) => { const n = el('button', { type: 'button', onclick: run }, label); row.append(n); return n; };
    if (!ship && (OPENS[b.type] || sells(b.type))) button(sells(b.type) ? 'Sell' : OPENS[b.type], () => sells(b.type) ? sellOne(b) : act(b));
    button('Connect wires', () => { const n = connect(b.body, b); audio.play(n ? 'connect' : 'cancel'); hud.changed(); toast(n ? `${n} wire${n > 1 ? 's' : ''} added.` : 'Nothing new to connect.'); });
    if (!ship) parts.remove = button('Remove', () => hud.remove(b));
    panel.replaceChildren(el('header', {}, el('strong', {}, b.name), el('button', { type: 'button', 'aria-label': 'Close', onclick: () => select(null) }, '×')), parts.state, parts.facts, row);
  }
  show(panel, true); if (isShip(b)) { const s = shipStats(b.design); text(parts.state, recovered(b) ? 'Ready to fly' : 'Needs 10 energy and 10 metal'); text(parts.facts, `${Math.floor(b.stock.gas)} of ${s.fuel} fuel · launch needs ${launchNeed(b.body)} · lands safely up to ${s.safeSpeed}`); return; }
  const t = types[b.type], s = statusOf(G, b); text(parts.state, s.text); parts.state.dataset.kind = s.kind;
  const uses = Object.entries(t.recipe).map(([r, n]) => r === 'energy' ? null : `${fmt(n * rateOf(b))} ${r}/s`).filter(Boolean); if (t.powerDemand) uses.unshift(`${t.powerDemand} energy/s`);
  text(parts.facts, [rateOf(b) ? `Makes ${fmt(rateOf(b))} ${t.output}/s here` : '', uses.length ? 'Uses ' + uses.join(' + ') : '', `Stores ${[...new Set(t.ports.map(p => p.resource))].map(r => `${fmt(b.stock[r])}/${capacity(b, r)} ${r}`).join(', ')}`].filter(Boolean).join(' · '));
  text(parts.remove, `Remove · +${money(refund(b))}`);
}

// ---- Shop and colony bar
const cards = [...document.querySelectorAll('.buy-button')].map(button => ({ button, type: button.dataset.type, card: button.closest('.shop-card'), word: button.querySelector('span'), about: button.closest('.shop-card').querySelector('.item-description') }));
export const cardOf = type => cards.find(c => c.type === type);
const ABOUT = { solar: r => `${r} energy/s from sunlight.`, drill: r => `${r} ore/s. Needs energy.`, refinery: r => `${r} metal/s. Needs energy + ore.`, gaswell: r => `${r} gas/s. Needs energy. Ready as fuel.` };
let shopWorld = null, coloniesKey = '';
export function updateShop(pending) {
  const body = G.colony; text($('credits'), money(G.credits));
  if (shopWorld !== body.id + body.name) {
    shopWorld = body.id + body.name; text($('shop-title'), `${body.name} colony shop`); text($('world-summary'), `${describe(body)}`);
    for (const c of cards) if (ABOUT[c.type]) text(c.about, ABOUT[c.type](fmt(rateOf({ type: c.type, body }))));
  }
  cards.forEach((c, i) => { const ok = affordable(c.type), t = types[c.type]; c.button.disabled = !ok; c.card.classList.toggle('selected', pending === c.type); text(c.word, pending === c.type ? 'Placing…' : ok ? 'Buy' : t.anti ? 'Need antimatter' : `Need ${money(Math.ceil(t.cost - G.credits))}`); });
  const worlds = [...new Set([planetBody, G.lander.body, body, ...G.buildings.map(b => b.body)])], key = worlds.map(b => b.id + b.name).join() + body.id, pick = $('colony-select');
  if (key !== coloniesKey) { coloniesKey = key; pick.replaceChildren(...worlds.map(b => el('option', { value: b.id, textContent: b.name + (b === G.lander.body ? ' (ship)' : '') }))); pick.value = body.id; show(pick, worlds.length > 1); }
  let income = 0, waiting = 0; for (const b of G.buildings) if (b.type === 'exporter') { income += b.rate * METAL_PRICE; waiting += b.stock.metal * METAL_PRICE; }
  text($('colony-income'), [income > .01 ? `+${fmt(income)} credits/s` : '', waiting >= 1 ? `${money(waiting)} to collect` : ''].filter(Boolean).join(' · ')); $('export-colony').disabled = waiting < 1;
  $('auto-wire').checked = G.autoWire; $('auto-export').checked = G.autoExport;
}

// ---- Ship panels
function emergency() {
  const b = $('emergency-tank'), s = G.lander, usable = !['grounded', 'lifting'].includes(s.state) && !G.flight?.death && !G.flight?.warp; show(b, usable); if (!usable) return;
  const left = emergencySeconds(s); b.disabled = left > 0; text($('emergency-tank-label'), left ? `Emergency Refill · ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : 'Emergency Refill · 40 fuel + 500 credits'); b.setAttribute('aria-label', left ? 'Emergency Refill cooling down' : 'Use Emergency Refill');
}
$('emergency-tank').onclick = () => { if (emergencyRefill() === null) return; audio.play('fuel'); toast('Emergency Refill used: fuel topped up and 500 credits paid.'); save(); };
function roverPanel() {
  const s = G.lander, on = s.rover && !G.flight; show($('rover-hud'), on); if (!on) return; const left = salvageOn(s.body).filter(c => !c.taken).length;
  text($('rover-title'), `Surface rover · ${s.body.name}`); text($('rover-fuel'), left ? `${SALVAGE - left} of ${SALVAGE} crates found here` : 'Every crate here is yours'); $('rover-launch').disabled = !F.canLaunch(); text($('rover-launch'), F.canLaunch() ? 'Start engines & leave' : `Launch needs ${F.needToLaunch()} fuel`);
}
const wards = n => n >= 1000 ? (n / 1000).toFixed(n >= 1e5 ? 0 : 1) + ' km' : Math.round(n) + ' m';
function flightPanel() {
  const f = G.flight, on = !!f && !f.death; show($('flight-hud'), on); show($('station-docked'), !!F.docked()); show($('station-dock-prompt'), !!f?.dockOffer); show($('hyper-warp'), !!f?.warp); if (!on) return;
  const s = f.ship, stats = shipStats(G.lander.design), fuel = G.lander.stock.gas, free = F.free(), L = f.descent, up = f.time < F.ORBIT, body = f.body || f.origin; let head, sub;
  const alt = s ? Math.max(0, Math.hypot(s.x - body.x, s.y - body.y) - body.radius) : G.lander.elevation;
  if (f.landing) { head = f.landing.crashed ? 'Rough landing' : f.landing.perfect ? 'Perfect landing!' : 'Touchdown'; sub = f.landing.crashed ? `${Math.round(f.landing.speed)} is too fast. The fuel tank burst.` : f.landing.perfect ? '+75 credits' : `Welcome to ${G.lander.body.name}`; }
  else if (f.warp) { head = 'Hyper Drive'; sub = 'Folding spacetime'; } else if (f.dock) { head = F.docked() ? 'Docked' : 'Docking'; sub = 'Station ' + f.dock.station; }
  else if (f.prompt) { head = 'Close to ' + byId(f.prompt).name; sub = 'Time is paused while you choose'; }
  else if (L) { head = 'Landing on ' + L.body.name; sub = L.auto ? 'The ship is landing itself' : 'Hold W or the screen to slow down · A / D to steer'; }
  else if (up) { head = f.time < F.CLIMB ? 'Leaving ' + f.origin.name : 'Reaching orbit'; sub = f.time < F.CLIMB ? 'Engines at full thrust' : 'Controls unlock in a moment'; }
  else if (s.autopilot) { const t = byId(s.autopilot.target); head = (s.autopilot.mode === 'orbit' ? 'Autopilot to orbit ' : 'Autopilot to ') + (t?.name || ''); sub = `${s.autopilot.phase || 'Turning'} · ${wards(s.autopilot.distance ?? 0)} to go`; }
  else { const t = s.declined ? '' : ''; head = `Near ${body.name}`; sub = `Altitude ${wards(alt)} · Speed ${Math.round(Math.hypot(s.vx - body.vx, s.vy - body.vy))}${t} · Open the map to pick a world`; }
  text($('flight-title'), head); text($('flight-subtitle'), sub); text($('flight-fuel-value'), `${Math.floor(fuel)} / ${stats.fuel}`); $('flight-fuel-fill').style.width = clamp(fuel / stats.fuel) * 100 + '%'; $('flight-hud').classList.toggle('low-fuel', fuel < stats.fuel * .15);
  show($('flight-heat'), (s?.heat || 0) > .5); if (s?.heat) { text($('heat-value'), Math.round(s.heat) + '%'); $('heat-fill').style.width = s.heat + '%'; }
  show($('landing-prompt'), !!f.prompt); if (f.prompt) $('landing-question').firstChild.data = `Land on ${byId(f.prompt).name}?`;
  show($('landing-controls'), !!L); if (L) {
    const falling = L.time >= 2.4, cue = !falling ? 'Lining up…' : L.auto ? 'Auto landing' : L.burnNow ? 'BURN! Hold W' : L.soft ? L.v <= 25 ? 'Perfect. Let it settle' : 'Good. Let it settle' : L.v <= 25 ? 'Slow. Let it fall' : L.v <= stats.safeSpeed ? 'Safe speed' : 'Falling. Wait for the burn.';
    text($('landing-cue'), cue); $('landing-cue').dataset.kind = L.burnNow && !L.auto && falling ? 'burn' : L.v <= stats.safeSpeed ? 'ok' : 'wait'; const t = Math.round(L.throttle * 100); text($('throttle-value'), t + '%'); if (document.activeElement !== $('landing-throttle') || !L.hold) $('landing-throttle').value = t;
    text($('landing-telemetry'), `Height ${Math.max(0, Math.round(L.alt))} · Falling ${Math.max(0, Math.round(L.v))} · Safe below ${stats.safeSpeed}`); text($('landing-assist'), L.auto ? 'Take over' : 'Auto land'); }
  show($('skip-launch'), up && !f.landing); const pilot = !!s?.autopilot; show($('autopilot-status'), false); show($('flight-buttons'), F.flying() && !L && !f.dock && !f.warp && !f.prompt && !f.dockOffer); show($('pilot-cancel'), pilot); const far = s && F.needsDrive(planetBody); $('pilot-home').disabled = pilot || fuel <= 0 || !!far; text($('pilot-home'), `Land at ${planetBody.name}`);
  const zoom = document.querySelector('.flight-zoom'); show(zoom, free); text($('zoom-value'), Math.round(100 / f.zoomTarget) + '%');
  show($('flight-timewarp'), F.canWarp()); if (F.canWarp()) { const v = String(F.time.asked); if ($('timewarp').value !== v && document.activeElement !== $('timewarp')) $('timewarp').value = v; }
  const hyper = has(G.lander.design, 'hyperdrive'); show($('hyper-drive-button'), hyper && free); if (hyper) text($('hyper-drive-button'), `Hyper Drive · ${Math.floor(G.lander.stock.hypercharge || 0)}%`);
  show($('electric-trim'), free && !pilot); text($('trim-energy'), `Electric trim · ${Math.round(G.lander.stock.energy)} / 30 energy`);
}
function stationBar() {
  const can = F.free() && has(G.lander.design, 'stationcore'), deploy = $('deploy-station'); show(deploy, can); deploy.disabled = G.credits < 4000; show($('station-list'), G.stations.length > 0 && !G.flight?.descent); text($('station-list'), `Stations · ${G.stations.length}`);
  const at = F.docked(); if (at) text($('docked-title'), 'Docked at station ' + at.id);
}
$('station-list').onclick = () => openStation(F.docked() || G.stations[0]); $('docked-build').onclick = () => openStation(F.docked());

/** Points at the marked world while flying. */
export function arrow() {
  const a = $('target-arrow'), s = G.flight?.ship, t = s && !G.flight.landing && !G.flight.descent && !G.flight.dock && byId(s.autopilot?.target || G.target); if (!t || !isObserved(t) && !t.active) { show(a, false); return; }
  const p = toScreen(t.x - origin.x, t.y - origin.y), dx = p.x - size.w / 2, dy = p.y - size.h / 2, d = Math.hypot(dx, dy) || 1, R = Math.min(size.w, size.h) * .34; if (d < R) { show(a, false); return; }
  show(a, true); a.style.left = size.w / 2 + dx / d * R + 'px'; a.style.top = size.h / 2 + dy / d * R + 'px'; a.firstElementChild.style.transform = `rotate(${Math.atan2(dx, -dy)}rad)`; text(a.lastElementChild, `${t.name} · ${wards(Math.max(0, Math.hypot(t.x - s.x, t.y - s.y) - t.radius))}`);
}
/** Refreshes everything that reads as text. Called ten times a second. */
export function refresh(pending) {
  document.body.classList.toggle('flight-mode', !!G.flight); document.body.classList.toggle('rover-mode', G.lander.rover && !G.flight);
  updateShop(pending); inspector(); emergency(); roverPanel(); flightPanel(); stationBar(); if (openedMill()) updateMill(); if ($('observatory-panel').open) updateScope(); if ($('station-panel').open) tickStation();
  show($('speed-control'), !G.flight); show($('surface-zoom'), !G.flight && !G.lander.rover); for (const b of $('speed-control').children) b.setAttribute('aria-pressed', +b.dataset.speed === F.time.colony);
}
export { cam, rover, smooth, rootOf, trueName, sellAll };
