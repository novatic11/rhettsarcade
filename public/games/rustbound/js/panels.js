// Dialogs: the Mill, Observatory, stations, antimatter tools, the menu and the testing panel.
import { $, el, svg, text, show, toast, fmt, money, dialogOpen, clamp } from './util.js';
import { G, save, entity, link, moduleEntity, DIRS, exitsOf, replaceSave, looksLikeSave, SAVE_KEY } from './state.js';
import { PARTS, METAL_PARTS, ANTI_PARTS, emptyShip, starterShip, explorerShip, builderShip, antiShip, shipStats, shipProblem, isAnti, has } from './parts.js';
import { capacity, types, stationKinds, stationPower, stationSolar, sell, powered, portsOf, PRINT_TIME, PRINT_GAS, compatible, recovered } from './economy.js';
import { bodies, byId, rootOf, chart, reveal, isObserved, ensureSystem, ensureBody, discoverAround, surveyed, observed, trueName, starYield, planetBody, universeSeed, SECTOR_SIZE } from './worlds.js';
import { moduleArt, shipArt, antiIcon } from './art.js';
import { CELL, docked, hyperRoots, hyperJump, makeGates, bringHome, launch, keys, skipLaunch } from './flight.js';
import { freeAngle, shipHalf } from './colony.js';
import { stationDrawing, refreshStation, redraw, redrawWires, energyPort, plainShipArt, lookAt } from './view.js';
import { audio } from './audio.js';

export const ui = { refresh() {}, buyAnti() {}, replayGuide() {} };
const btn = (label, onclick, props = {}) => el('button', { type: 'button', onclick, ...props }, label);
export const open = d => { keys.clear(); if (!d.open) d.showModal(); };
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', e => { if (e.target === d && d.id !== 'story') { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close(); } });

// ---- Mill and Anti-Mill
const mill = { at: null, part: 'cockpit', undo: new Map(), paint: null }, millDialog = $('mill-panel'), grid = $('mill-grid'), millAnti = () => mill.at?.type === 'antimill';
export const openedMill = () => millDialog.open ? mill.at : null;
export function openMill(b) {
  if (G.lander.rover) { toast('Park the rover before opening the Mill.'); return; }
  mill.at = b; b.draft ||= emptyShip(); mill.part = b.draft.parts.length ? (millAnti() ? 'antifuel' : 'hull') : 'cockpit'; if (!b.draft.parts.length && !b.hangar) { b.draft = millAnti() ? antiShip() : starterShip(); mill.part = millAnti() ? 'antifuel' : 'hull'; }
  text($('mill-title'), millAnti() ? 'Anti-Mill' : 'Mill'); palette(); $('mill-hangar').dataset.state = ''; drawMill(); open(millDialog);
}
function palette() {
  const cost = t => millAnti() ? PARTS[t].anti + ' antimatter' : PARTS[t].metal + ' metal';
  $('mill-palette').replaceChildren(...(millAnti() ? ANTI_PARTS : METAL_PARTS).map(t => (() => { const s = svg('svg', { viewBox: '-7 -7 14 14', 'aria-hidden': 'true' }); s.append(moduleArt(t, '#e6d9b7', true)); const b = btn('', () => { mill.part = t; updateMill(); }, { 'data-module': t, title: PARTS[t].text }); b.append(s, el('span', {}, PARTS[t].name, el('small', {}, cost(t)))); return b; })()), btn('Remove part', () => { mill.part = 'erase'; updateMill(); }, { 'data-module': 'erase' }));
  const load = make => () => { if (mill.at.printJob) return; remember(); mill.at.draft = make(); drawMill(); };
  $('mill-designs').replaceChildren(...(millAnti() ? [btn('Antistar design', load(antiShip))] : [btn('Starter design', load(starterShip)), btn('Explorer design', load(explorerShip)), btn('Station builder', load(builderShip))]), btn('Undo', () => step(false), { id: 'mill-undo' }), btn('Redo', () => step(true), { id: 'mill-redo' }), btn('Clear', load(() => ({ ...mill.at.draft, parts: [] }))));
}
const history = () => { let h = mill.undo.get(mill.at.id); if (!h) mill.undo.set(mill.at.id, h = { back: [], next: [] }); return h; };
function remember() { const h = history(); h.back.push(structuredClone(mill.at.draft)); if (h.back.length > 60) h.back.shift(); h.next = []; }
function step(redo) { if (!mill.at || mill.at.printJob) return; const h = history(), from = redo ? h.next : h.back; if (!from.length) return; (redo ? h.back : h.next).push(structuredClone(mill.at.draft)); mill.at.draft = from.pop(); drawMill(); }
function edit(x, y, erase) {
  const m = mill.at, d = m.draft; if (m.printJob) return; const old = d.parts.find(p => p.x === x && p.y === y); if (erase ? !old : old?.type === mill.part) return;
  if (!erase && mill.part === 'cockpit') d.parts = d.parts.filter(p => p.type !== 'cockpit'); d.parts = d.parts.filter(p => p.x !== x || p.y !== y); if (!erase) d.parts.push({ x, y, type: mill.part }); drawMill();
}
function drawMill() {
  const d = mill.at.printJob?.design || mill.at.draft; $('mill-name').value = d.name; $('mill-color').value = d.color; const cells = [];
  for (let y = -3; y <= 3; y++) for (let x = -3; x <= 3; x++) { const p = d.parts.find(q => q.x === x && q.y === y), c = el('button', { type: 'button', 'data-cell': x + ',' + y, 'aria-label': `${p ? PARTS[p.type].name : 'Empty square'} at ${x}, ${y}`, title: p ? PARTS[p.type].name + ' · right-click to remove' : '' }); if (p) { c.classList.add('has-part'); const s = svg('svg', { viewBox: '-7 -7 14 14', 'aria-hidden': 'true' }); s.append(moduleArt(p.type, d.color, true)); c.append(s); } cells.push(c); }
  const focus = document.activeElement?.dataset?.cell; grid.replaceChildren(...cells); if (focus) grid.querySelector(`[data-cell="${focus}"]`)?.focus({ preventScroll: true }); updateMill();
}
const cellAt = e => { const c = document.elementFromPoint(e.clientX, e.clientY)?.closest('#mill-grid [data-cell]'); return c ? c.dataset.cell.split(',').map(Number) : null; };
grid.addEventListener('pointerdown', e => { const c = cellAt(e); if (!c || mill.at.printJob) return; e.preventDefault(); const has = mill.at.draft.parts.find(p => p.x === c[0] && p.y === c[1]); mill.paint = { erase: e.button === 2 || mill.part === 'erase' || has?.type === mill.part }; remember(); edit(...c, mill.paint.erase); });
addEventListener('pointermove', e => { if (!mill.paint) return; const c = cellAt(e); if (c && mill.part !== 'cockpit') edit(...c, mill.paint.erase); }); addEventListener('pointerup', () => { if (mill.paint) { mill.paint = null; audio.play('select'); save(); } });
grid.addEventListener('contextmenu', e => e.preventDefault()); grid.addEventListener('keydown', e => { const c = e.target.dataset.cell?.split(',').map(Number); if (!c) return; if (['Delete', 'Backspace'].includes(e.key)) { e.preventDefault(); remember(); edit(...c, true); } else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const has = mill.at.draft.parts.find(p => p.x === c[0] && p.y === c[1]); remember(); edit(...c, mill.part === 'erase' || has?.type === mill.part); } });
document.addEventListener('keydown', e => { if (millDialog.open && (e.ctrlKey || e.metaKey) && !e.target.closest('input') && ['KeyZ', 'KeyY'].includes(e.code)) { e.preventDefault(); step(e.code === 'KeyY' || e.shiftKey); } });
$('mill-name').addEventListener('input', e => { mill.at.draft.name = e.target.value.trim().slice(0, 24) || 'Unnamed ship'; }); $('mill-color').addEventListener('input', e => { mill.at.draft.color = e.target.value; drawMill(); });
function bill(m) { const s = shipStats(m.draft); return m.type === 'antimill' ? [['antimatter', s.anti + PRINT_GAS]] : [['metal', s.metal], ['energy', s.energy], ['gas', PRINT_GAS]]; }
export function updateMill() {
  const m = mill.at; if (!m) return; const anti = millAnti(), d = m.draft, s = shipStats(d), problem = shipProblem(d) || (anti && !isAnti(d) ? 'Add Antimatter Fuel and an Antifission Engine.' : ''), need = bill(m), missing = need.filter(([r, n]) => m.stock[r] < n - 1e-6), busy = !!m.printJob;
  for (const b of $('mill-palette').children) { b.setAttribute('aria-pressed', b.dataset.module === mill.part); b.disabled = busy; } for (const b of $('mill-designs').children) b.disabled = busy; if (!busy) { $('mill-undo').disabled = !history().back.length; $('mill-redo').disabled = !history().next.length; }
  grid.classList.toggle('erase-mode', mill.part === 'erase'); text($('part-info'), mill.part === 'erase' ? 'Click or drag over parts to remove them.' : PARTS[mill.part].text); $('mill-name').disabled = $('mill-color').disabled = busy;
  text($('mill-stats'), `${s.fuel} fuel · ${s.thrust} thrust · uses ${Math.round(s.burn * 100)}% fuel · lands safely up to ${s.safeSpeed} · ${s.wheels ? 'rover wheels' : 'no wheels'} · ${s.interstellar ? 'can cross between stars' : 'this star system only'}`);
  const supply = $('mill-supply'), key = need.map(([r, n]) => r + n).join(); if (supply.dataset.key !== key) { supply.dataset.key = key; supply.replaceChildren(...need.map(([r]) => el('div', { class: 'supply' }, el('span'), el('div', { class: 'flight-fuel-track' }, el('i', { class: 'supply-' + r }))))); }
  need.forEach(([r, n], i) => { const row = supply.children[i]; text(row.firstChild, `${r[0].toUpperCase() + r.slice(1)} ${Math.floor(Math.min(m.stock[r], n) + 1e-6)} / ${n}`); row.querySelector('i').style.width = clamp(n ? m.stock[r] / n : 1) * 100 + '%'; });
  const wired = r => anti && r === 'energy' || G.connections.some(c => c.to === m && c.in.resource === r);
  text($('mill-message'), busy ? (anti && m.stock.energy <= 0 ? 'Waiting for power. The printer needs 8 energy/s.' : 'Printing your ship, layer by layer…') : m.hangar ? 'A ship is parked here. Take control of it, or recycle it to print another.' : problem || (missing.length ? (missing.some(([r]) => !wired(r)) ? `Connect ${missing.filter(([r]) => !wired(r)).map(([r]) => r).join(' and ')} to this ${anti ? 'Anti-Mill' : 'Mill'}.` : `Filling up: ${missing.map(([r, n]) => `${Math.ceil(n - m.stock[r])} ${r}`).join(', ')} to go. You can close this and carry on.`) : 'Ready to print. Ships come with 40 fuel.'));
  const print = $('mill-print'); print.disabled = busy || !!m.hangar || !!problem || missing.length > 0; text(print, busy ? `Printing ${Math.round(m.printJob.time / PRINT_TIME * 100)}%` : 'Print ship'); show($('mill-progress'), busy); $('mill-progress').value = busy ? m.printJob.time / PRINT_TIME : 0;
  grid.classList.toggle('printing', busy); const done = busy ? m.printJob.time / PRINT_TIME : 1; grid.style.setProperty('--print-line', done * 100 + '%'); for (const c of grid.children) c.style.opacity = busy && (+c.dataset.cell.split(',')[1] + 3) / 7 > done ? .25 : 1;
  const bay = $('mill-hangar'), state = m.hangar ? JSON.stringify(m.hangar.design) + (m.station ? docked() === m.station : '') : busy ? 'busy' : 'empty'; if (bay.dataset.state === state) return; bay.dataset.state = state;
  if (!m.hangar) { bay.replaceChildren(busy ? 'Your new ship is taking shape…' : 'The hangar is empty.'); return; }
  const pic = svg('svg', { viewBox: '-55 -90 110 110', width: '100%', height: 110, 'aria-hidden': 'true' }); pic.append(...(m.hangar.design ? [shipArt(m.hangar.design)] : plainShipArt())); const away = m.station && docked() !== m.station;
  bay.replaceChildren(el('div', {}, `${m.hangar.design?.name || 'Original lander'} · ${Math.round(m.hangar.fuel)} fuel`), pic, btn(away ? 'Dock here to board' : 'Take control', () => board(m), { id: 'mill-board', disabled: !!away }), btn('Recycle for half its parts', () => { const r = anti ? 'antimatter' : 'metal', v = shipStats(m.hangar.design); m.stock[r] += Math.floor((anti ? v.anti : v.metal) / 2); m.hangar = null; updateMill(); save(); }, { class: 'mill-recycle' }));
}
/** With Auto-connect on, docking an antimatter ship starts filling its fuel and Hyper Drive right away. */
export function fillDocked() {
  const st = docked(), ship = G.lander; if (!st || !G.autoWire) return; let n = 0;
  const source = ['antiwarehouse', 'farm'].map(t => st.modules.find(o => o.type === t)).find(Boolean); if (!source) return;
  for (const p of portsOf(ship)) if (p.resource === 'antimatter' && !G.connections.some(c => c.to === ship && c.in.id === p.id) && link(source.entity, 'anti-out', ship, p.id)) n++;
  if (n) { toast('The station is filling your ship with antimatter.'); redraw(); save(); }
}
export function board(m) {
  const s = G.lander, next = m.hangar; if (!next || s.rover) return false; const old = { design: s.design, fuel: s.stock.gas, hypercharge: s.stock.hypercharge || 0, emergencyReadyAt: s.emergencyReadyAt };
  if (m.station) { if (docked() !== m.station) return false; } else if (G.flight) { toast('Land before boarding another ship.'); return false; }
  const before = { design: s.design, body: s.body, angle: s.angle }, hadShip = recovered(s); if (!m.station) { s.design = next.design; s.body = m.body; const a = freeAngle(m.body, m.angle + .2, shipHalf(m.body), s); if (a === null) { Object.assign(s, before); toast('No room to park. Move or remove a building first.'); return false; } Object.assign(s, { angle: a, state: 'landed', elevation: 0, flightTime: 0 }); }
  G.connections = G.connections.filter(c => c.to !== s); m.hangar = hadShip || m.station ? old : null; s.design = next.design; s.name = next.design?.name || 'Lander'; if (next.emergencyReadyAt) s.emergencyReadyAt = next.emergencyReadyAt;
  Object.assign(s.stock, { gas: Math.min(shipStats(s.design).fuel, next.fuel), hypercharge: Math.min(100, next.hypercharge || 0), energy: 30, metal: 0 }); if (G.flight?.ship) G.flight.ship.fuel = s.stock.gas;
  if (!m.station) { G.colony = m.body; lookAt(s.angle); if (G.autoWire) ui.wireShip?.(); } G.stats.boarded = true; if (m.station) setTimeout(fillDocked, 0); millDialog.close(); audio.play('place'); redraw(); save(); toast(`${s.name} is yours. ${m.station ? '' : 'Your old ship waits in the Mill.'}`); return true;
}
$('mill-print').onclick = () => { const m = mill.at, need = bill(m); if ($('mill-print').disabled) return; for (const [r, n] of need) m.stock[r] -= n; m.printJob = { design: structuredClone(m.draft), time: 0 }; audio.play('connect'); updateMill(); save(); };
$('mill-close').onclick = () => millDialog.close(); millDialog.addEventListener('close', save);

// ---- Observatory
const scope = { at: null }, scopeDialog = $('observatory-panel'), START_ENERGY = 125;
function candidates(b) {
  const root = rootOf(b.body), busy = new Set(G.buildings.flatMap(o => o.job?.targets || []));
  if (b.level === 3) { const c = root.anchor || { x: 0, y: 0 }, gap = s => Math.hypot((s.anchor?.x || 0) - c.x, (s.anchor?.y || 0) - c.y), rank = s => s === root ? 0 : root.id === 'star' && s.id === 'vesper' ? 1 : 2; discoverAround(c.x, c.y); return [...chart.values()].filter(s => !charted(s) && !busy.has(s.id) && gap(s) < SECTOR_SIZE * 1.8).sort((a, z) => rank(a) - rank(z) || gap(a) - gap(z) || (a.id < z.id ? -1 : 1)); }
  const local = bodies.filter(o => rootOf(o) === root && !o.playerGate), first = root.id === 'star' ? ['ferrum', 'viridia'].map(byId) : local.filter(o => o.kind === 'planet').sort((a, z) => a.orbit.radius - z.orbit.radius).slice(0, 2), order = ['ferrum', 'viridia', 'brontes', 'nix', 'shard', 'ember', 'zephyr', 'opal', 'bastion'], depth = o => { let n = 0; while (o.orbit) { n += o.orbit.radius; o = byId(o.orbit.parent); } return n; };
  return (b.level === 1 ? first : local).filter(o => !isObserved(o) && (!o.orbit || observed.has(o.orbit.parent)) && !busy.has(o.id)).sort((a, z) => root.id === 'star' ? order.indexOf(a.id) - order.indexOf(z.id) : depth(a) - depth(z));
}
const charted = root => surveyed.has(root.id) || !!byId(root.id) && bodies.filter(b => rootOf(b) === root && !b.playerGate).every(isObserved);
export function openScope(b) { if (!b.commissioned) { toast(`The Observatory starts once it has stored ${START_ENERGY} energy.`); return; } scope.at = b; updateScope(); open(scopeDialog); }
export function updateScope() {
  const b = scope.at; if (!b) return; const cost = [750, 3000][b.level - 1], list = candidates(b), n = observed.size; text($('observatory-level'), 'Level ' + b.level);
  text($('observatory-range'), ['Nearby planets: two rocky worlds', 'This whole system: outer planets, giants and moons', 'Other stars: five whole systems at a time'][b.level - 1]); text($('observatory-charted'), `${n} worlds and stars on your chart`); text(scopeDialog.querySelector('.observatory-note'), list.length ? `${b.level === 3 ? list.length + ' star systems' : list.length + (list.length === 1 ? ' world' : ' worlds')} still to find from here.` : 'Nothing new in range from here.');
  const up = $('observatory-upgrade'), look = $('observatory-observe'); text(up, cost ? `Upgrade · ${money(cost)} credits` : 'Fully upgraded'); up.disabled = !cost || G.credits < cost; look.disabled = b.job ? b.keep === false : !list.length; text(look, b.job ? b.keep === false ? 'Stopping after this one' : `Observing ${Math.round(b.job.time / 4 * 100)}% · Stop` : 'Observe everything in range');
  text($('observatory-status'), b.job ? b.last || 'The telescope is settling on something new…' : list.length ? b.last || 'Point the telescope at the next unknown world.' : b.level < 3 ? 'You have charted everything in range. Upgrade to see farther.' : 'Everything in range is charted. Build another Observatory farther out.'); scopeDialog.classList.toggle('is-observing', !!b.job);
}
$('observatory-close').onclick = () => scopeDialog.close(); $('observatory-upgrade').onclick = () => { const b = scope.at, cost = [750, 3000][b.level - 1]; if (!cost || G.credits < cost) return; G.credits -= cost; b.level++; b.last = 'Range upgraded. New worlds are within reach.'; b.job = null; if (b.keep) observeNext(b); audio.play('place'); updateScope(); save(); };
// One press keeps the telescope going until nothing is left in range: pressing it again for every world was a chore.
function observeNext(b) { const list = candidates(b); if (!list.length) return false; b.job = { targets: list.slice(0, b.level === 3 ? 5 : 1).map(o => o.id), time: 0 }; return true; }
$('observatory-observe').onclick = () => { const b = scope.at; if (b.job) b.keep = false; else { b.keep = true; if (!observeNext(b)) return; b.last = ''; } audio.play('connect'); updateScope(); save(); };
/** Runs inside the economy step: start-up charge first, then observing. */
export function observatoryWork(b, dt) {
  if (!b.commissioned) { if (b.stock.energy >= START_ENERGY - 1e-9) { b.stock.energy = 0; b.commissioned = true; toast('The Observatory is online. Open it to find new worlds.'); audio.play('fuel'); } return; }
  if (!b.job) return; b.job.time += powered(b, dt); if (b.job.time < 4) return; const found = [];
  for (const id of b.job.targets) { ensureBody(id); const t = byId(id) || chart.get(id); if (!t) continue; if (b.level === 3) { const root = rootOf(t); ensureSystem(root.id); for (const o of bodies) if (rootOf(o) === root) reveal(o); surveyed.add(root.id); found.push(trueName(root)); } else { reveal(t); found.push(trueName(t)); } }
  b.job = null; b.last = b.level === 3 ? `Charted ${found.length === 1 ? 'the ' + found[0] + ' system' : found.length + ' star systems: ' + found.join(', ')}.` : `Found ${found[0]}. It is on your map now.`; G.stats.observed = (G.stats.observed || 0) + found.length; toast(b.last); audio.play('fuel'); if (b.keep !== false) observeNext(b); save();
}

// ---- Stations
const dockyard = { at: null, pick: 'tunnel', sel: 1, from: null, source: null }, yard = $('station-panel'), notice = t => text($('station-notice'), t), DETAIL = { tunnel: 'Extends one branch.', junction: 'Splits into two new branches.', dock: 'Lets ships dock here.', array: 'Solar power, 7× a ground panel.', farm: 'Makes antimatter. Needs 50 to 200 energy/s.', antiwarehouse: 'Stores 800 antimatter.', antiexporter: 'Sells antimatter for 250 credits each. Auto-sell keeps 400 for building.', antimill: 'Prints antimatter ships in orbit.', concentrator: 'Links two worlds with wormholes.' }, ANTI_COST = { antiwarehouse: 75, antiexporter: 120, antimill: 250, concentrator: 350 };
const antiStock = st => st.modules.filter(m => m.stock?.antimatter && m.type !== 'concentrator').reduce((n, m) => n + m.stock.antimatter, 0), canAfford = (st, t) => ANTI_COST[t] ? antiStock(st) >= ANTI_COST[t] : G.credits >= stationKinds[t].cost;
function pay(st, t) { if (!ANTI_COST[t]) { G.credits -= stationKinds[t].cost; return; } let left = ANTI_COST[t]; for (const m of st.modules) if (m.stock?.antimatter && m.type !== 'concentrator') { const n = Math.min(left, m.stock.antimatter); m.stock.antimatter -= n; left -= n; } }
export function openStation(st, sel = 1) { Object.assign(dockyard, { at: st, sel: st.modules.some(m => m.id === sel) ? sel : 1, from: null }); drawStation(); notice('The colony keeps working while you build.'); open(yard); }
function attach(st, parent, dir, type) {
  const [dx, dy] = DIRS[dir]; if (!canAfford(st, type) || st.modules.length >= 256 || st.modules.some(m => m.x === parent.x + dx && m.y === parent.y + dy)) { notice(canAfford(st, type) ? 'That space is taken.' : ANTI_COST[type] ? 'This station needs more stored antimatter.' : 'Not enough credits.'); audio.play('error'); return; }
  const m = { id: Math.max(...st.modules.map(o => o.id)) + 1, type, x: parent.x + dx, y: parent.y + dy, dir }; pay(st, type); st.modules.push(m); moduleEntity(st, m); autoCable(st, m); dockyard.sel = m.id; audio.play('place'); changed(st); notice(`${stationKinds[type].name} attached.`);
}
/** Cables that are obvious: arrays feed hungry farms, farms feed stores and exporters. */
function autoCable(st, m) {
  const draw = o => o.type === 'farm' ? 200 : 8, fed = o => st.wires.filter(w => w.to === o.id).length * stationSolar(st); if (m.type === 'array') { const t = st.modules.filter(o => ['farm', 'antimill'].includes(o.type)).sort((a, b) => fed(a) / draw(a) - fed(b) / draw(b)); t.slice(0, 1).forEach((o, i) => st.wires.push({ from: m.id, port: i, to: o.id })); }
  if (['farm', 'antimill'].includes(m.type)) for (const a of st.modules.filter(o => o.type === 'array')) { const used = st.wires.filter(w => w.from === a.id); if (used.length < 3 && (!used.length || m.type === 'antimill')) { st.wires.push({ from: a.id, port: [0, 1, 2].find(p => !used.some(w => w.port === p)), to: m.id }); if (m.type === 'antimill') break; } }
  const outs = st.modules.filter(o => o.type === 'farm' || o.type === 'antiwarehouse'), ins = st.modules.filter(o => ANTI_COST[o.type]); if (m.type === 'farm') { const t = ins.find(o => o.type === 'antiwarehouse') || ins[0]; if (t) link(m.entity, 'anti-out', t.entity, 'anti-in'); } else if (ANTI_COST[m.type]) { const f = outs.find(o => o !== m && o.type === (m.type === 'antiwarehouse' ? 'farm' : 'antiwarehouse')) || outs.find(o => o !== m); if (f) link(f.entity, 'anti-out', m.entity, 'anti-in'); }
}
const changed = st => { stationPower(st); refreshStation(st); drawStation(); ui.refresh(); save(); };
function drawStation() {
  const st = dockyard.at; if (!st) return; stationPower(st); const board = $('station-board'), xs = st.modules.map(m => m.x * CELL), ys = st.modules.map(m => m.y * CELL), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), w = Math.max(800, x1 - x0 + 440), h = Math.max(600, y1 - y0 + 440); board.setAttribute('viewBox', `${(x0 + x1 - w) / 2} ${(y0 + y1 - h) / 2} ${w} ${h}`);
  const tap = (n, fn, label) => { n.setAttribute('role', 'button'); n.setAttribute('tabindex', 0); n.setAttribute('aria-label', label); n.addEventListener('click', e => { e.stopPropagation(); fn(); }); n.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); fn(); } }); };
  const plug = (node, m, p, out, anti, index) => { const f = dockyard.from, g = svg('g', { class: 'station-power-port' + (f?.m === m && f.index === index && f.anti === anti ? ' selected' : ''), transform: `translate(${p.x} ${p.y})` }); g.append(svg('circle', { r: 17, fill: anti ? '#b7a0ff' : '#edc875', stroke: '#596774', 'stroke-width': 3 }), svg('circle', { r: 6, fill: out ? '#fff' : '#554e39' })); tap(g, () => plugIn(st, m, out, anti, index), `${stationKinds[m.type].name} ${m.id} ${anti ? 'antimatter' : 'energy'} ${out ? 'output' : 'input'}`); node.append(g); };
  board.replaceChildren(stationDrawing(st, {
    wire: (line, wire) => tap(line, () => { st.wires.splice(st.wires.indexOf(wire), 1); changed(st); notice('Cable removed.'); }, 'Remove energy cable'), cable: (line, c) => tap(line, () => { G.connections.splice(G.connections.indexOf(c), 1); changed(st); notice('Cable removed.'); }, 'Remove antimatter cable'),
    node: (node, m) => {
      if (m.id === dockyard.sel) node.prepend(svg('rect', { x: -116, y: -104, width: 232, height: 208, rx: 16, fill: '#7ccbea22', stroke: '#7ccbea', 'stroke-width': 3, 'stroke-dasharray': '10 8' })); tap(node, () => { dockyard.sel = m.id; drawStation(); }, `${stationKinds[m.type].name} ${m.id}`);
      for (const d of exitsOf(m)) { const [dx, dy] = DIRS[d]; if (st.modules.some(o => o.x === m.x + dx && o.y === m.y + dy)) continue; const g = svg('g', { class: 'station-socket', transform: `translate(${dx * 155} ${dy * 155})` }); g.append(svg('circle', { r: 22, fill: '#20394b', stroke: '#8dc8e2', 'stroke-width': 3 }), svg('path', { d: 'M-8 0H8M0-8V8', stroke: '#c5e9f4', 'stroke-width': 3 })); tap(g, () => attach(st, m, d, dockyard.pick), `Build ${stationKinds[dockyard.pick].name} here`); node.append(g); }
      if (m.type === 'array') for (let i = 0; i < 3; i++) plug(node, m, energyPort(m, i), true, false, i); if (m.type === 'farm' || m.type === 'antimill') plug(node, m, energyPort(m, 0), false, false, 0); if (m.entity) for (const p of portsOf(m.entity)) if (p.resource === 'antimatter') plug(node, m, p, p.direction === 'out', true, p.id);
    }
  }));
  $('station-catalog').replaceChildren(...['tunnel', 'junction', 'dock', 'array', 'farm', ...Object.keys(ANTI_COST)].map(t => el('button', { type: 'button', class: 'station-module-card', 'aria-pressed': t === dockyard.pick, disabled: !canAfford(st, t), 'data-kind': t, onclick: () => { dockyard.pick = t; drawStation(); notice('Click a blue + socket to attach it.'); } }, el('strong', {}, stationKinds[t].name), el('span', {}, ANTI_COST[t] ? ANTI_COST[t] + ' antimatter' : stationKinds[t].cost ? money(stationKinds[t].cost) + ' cr' : 'Free'), el('small', {}, DETAIL[t]))));
  const pick = $('station-selector'); pick.hidden = G.stations.length < 2; pick.replaceChildren(...G.stations.map(s => el('option', { value: s.id, textContent: `Station ${s.id} · ${byId(s.host)?.name || 'Orbit'}` }))); pick.value = st.id; text($('station-title'), 'Space station ' + st.id); inspect(); tickStation();
}
function plugIn(st, m, out, anti, index) {
  const f = dockyard.from; if (out) { dockyard.from = f?.m === m && f.index === index ? null : { m, index, anti }; drawStation(); notice(dockyard.from ? `Now click ${anti ? 'a purple' : 'a yellow'} input.` : ''); return; } if (!f || f.anti !== anti || f.m === m) { notice(`Click ${anti ? 'a purple' : 'a yellow'} output first.`); return; }
  if (anti) { const old = G.connections.find(c => c.from === f.m.entity && c.to === m.entity && c.in.id === index); if (old) G.connections.splice(G.connections.indexOf(old), 1); else link(f.m.entity, f.index, m.entity, index); } else { const old = st.wires.find(w => w.from === f.m.id && w.port === f.index && w.to === m.id); st.wires = st.wires.filter(w => !(w.from === f.m.id && w.port === f.index)); if (!old) st.wires.push({ from: f.m.id, port: f.index, to: m.id }); } dockyard.from = null; audio.play('connect'); changed(st); notice('Cable updated.');
}
function inspect() {
  const st = dockyard.at, m = st.modules.find(o => o.id === dockyard.sel) || st.modules[0], e = m.entity, box = $('station-inspector'), list = [el('h3', {}, stationKinds[m.type].name), el('p', { id: 'module-info' })];
  if (m.type === 'antimill') list.push(btn('Open Anti-Mill', () => { yard.close(); openMill(e); })); if (m.type === 'antiexporter') list.push(btn('Sell antimatter', () => { sellAnti(e); changed(st); })); if (m.type === 'concentrator') list.push(btn('Choose two worlds', () => openConcentrator(e)));
  const kids = new Set([m]); if (m.type !== 'core') { const seen = new Set([st.modules[0]]), q = [st.modules.find(o => o.type === 'core')]; seen.clear(); seen.add(q[0]); while (q.length) { const a = q.pop(); for (const d of exitsOf(a)) { const o = st.modules.find(n => n !== m && n.x === a.x + DIRS[d][0] && n.y === a.y + DIRS[d][1]); if (o && !seen.has(o) && exitsOf(o).includes((d + 2) % 4)) { seen.add(o); q.push(o); } } } const loose = seen.size !== st.modules.length - 1, here = docked() === st && G.flight.dock.module === m.id, back = Math.floor(stationKinds[m.type].cost * .75); list.push(btn(back ? `Remove · get ${money(back)} credits` : 'Remove', () => { G.credits += back; st.modules.splice(st.modules.indexOf(m), 1); st.wires = st.wires.filter(w => w.from !== m.id && w.to !== m.id); G.connections = G.connections.filter(c => c.from !== e && c.to !== e || !e); dockyard.sel = 1; audio.play('cancel'); changed(st); notice('Module removed.'); }, { disabled: loose || here, title: loose ? 'Other modules hang from this one. Remove them first.' : here ? 'Your ship is docked here.' : '' })); } kids.clear();
  if (docked() === st) { const ship = G.lander, ports = portsOf(ship).filter(p => p.resource === 'antimatter'); if (ports.length) list.push(el('h3', {}, 'Your docked ship')); for (const p of ports) { const source = st.modules.filter(o => o.type === 'farm' || o.type === 'antiwarehouse').sort((a, b) => b.stock.antimatter - a.stock.antimatter)[0], on = G.connections.find(c => c.to === ship && c.in.id === p.id); list.push(btn(`${on ? 'Stop filling' : 'Fill'} ${p.storageResource === 'hypercharge' ? 'Hyper Drive' : 'fuel'}`, () => { if (on) G.connections.splice(G.connections.indexOf(on), 1); else if (source) link(source.entity, 'anti-out', ship, p.id); else notice('This station has no stored antimatter.'); drawStation(); })); } }
  box.replaceChildren(...list);
}
/** Keeps the numbers in the open station panel live. */
export function tickStation() {
  const st = dockyard.at; if (!st || !yard.open && !$('module-info')) return; const m = st.modules.find(o => o.id === dockyard.sel) || st.modules[0], n = m.stock?.antimatter || 0, star = byId(st.host) ? starYield(rootOf(byId(st.host))) : 1;
  text($('station-summary'), `${money(G.credits)} credits · ${st.modules.length} modules · ${fmt(st.energyRate)} energy/s · ${fmt(st.antimatter)} antimatter stored · ${st.productionRate.toFixed(2)}/s`);
  text($('module-info'), m.type === 'farm' ? `${fmt(m.power || 0)} of 200 energy/s (starts at 50). Making ${(m.productionRate || 0).toFixed(2)} antimatter/s; this star allows ${star}/s. Stored: ${fmt(n)}.` : m.type === 'array' ? `${fmt(stationSolar(st))} energy/s, shared by three outputs.` : m.type === 'dock' ? 'Fly close and your ship offers to dock.' : m.stock && m.entity ? `Stored: ${fmt(n)} antimatter${m.type === 'antimill' ? ` · ${fmt(m.stock.energy)} energy` : ''}.` : 'Attach new modules to its free sockets.');
  for (const c of $('station-catalog').children) c.disabled = !canAfford(st, c.dataset.kind);
}
$('station-close').onclick = () => yard.close(); $('station-selector').onchange = e => openStation(G.stations.find(s => s.id === +e.target.value)); yard.addEventListener('close', () => { dockyard.from = null; });

// ---- Antimatter tools
function antiDialog(title) { const d = el('dialog', { class: 'anti-dialog' }), c = el('div', { class: 'anti-dialog-content' }); d.append(el('header', {}, el('h2', {}, title), btn('×', () => d.close(), { 'aria-label': 'Close' })), c); d.addEventListener('close', () => d.remove()); document.body.append(d); return [d, c]; }
export function sellAnti(e) { const n = sell(e); if (!n) { toast('No antimatter stored here yet.'); return; } G.credits += n; G.stats.earned += n; audio.play('export'); toast(`Antimatter sold for ${money(n)} credits.`); save(); }
export function openAntiShop(shop) {
  const [d, c] = antiDialog('Anti-Shop'); c.append(el('p', {}, `${fmt(shop.stock.antimatter)} antimatter stored. ${shop.stock.antimatter < 75 ? 'Antimatter comes from farms on a space station. Unload a docked antimatter ship here, or sell it from orbit.' : ''}`));
  if (docksideFuel()) c.append(btn(`Unload the ship's antimatter here`, () => { const s = G.lander, n = Math.max(0, Math.min(s.stock.gas - 40, 800 - shop.stock.antimatter)); s.stock.gas -= n; shop.stock.antimatter += n; toast(`${fmt(n)} antimatter unloaded.`); d.close(); save(); }, { disabled: G.lander.stock.gas <= 40 }));
  const g = el('div', { class: 'anti-shop-grid' }); for (const t of Object.keys(ANTI_COST)) g.append(el('button', { type: 'button', disabled: shop.stock.antimatter < ANTI_COST[t], onclick: () => { d.close(); ui.buyAnti(t); }, html: `<svg viewBox="0 0 110 110" aria-hidden="true">${antiIcon(t)}</svg><strong>${types[t].name}</strong><span>${ANTI_COST[t]} antimatter</span><small>${DETAIL[t]}</small>` })); c.append(g); open(d);
}
const docksideFuel = () => isAnti(G.lander.design) && !G.flight && G.lander.body === G.colony;
export function openConcentrator(e) {
  const [d, c] = antiDialog('Wormhole Concentrator'), root = rootOf(e.body), chosen = [], go = btn('Open wormholes · 50 antimatter', () => { if (makeGates(e, ...chosen)) { d.close(); audio.play('emerge'); toast('Two linked wormholes are open. Fly into either one.'); } }, { disabled: true }), g = el('div', { class: 'anti-body-grid' });
  c.append(el('p', {}, `${fmt(e.stock.antimatter)} of 50 antimatter. Choose two worlds in the ${root.name} system.`)); for (const b of bodies.filter(o => o.kind !== 'wormhole' && o.gravity && rootOf(o) === root && isObserved(o))) { const n = btn(`${b.name} · ${b.kind}`, () => { const i = chosen.indexOf(b); if (i >= 0) chosen.splice(i, 1); else { if (chosen.length === 2) return; chosen.push(b); } n.setAttribute('aria-pressed', chosen.includes(b)); go.disabled = chosen.length !== 2 || e.stock.antimatter < 50 - 1e-8; }, { 'aria-pressed': false }); g.append(n); } c.append(g, go); open(d);
}
export function openHyper() { const [d, c] = antiDialog('Hyper Drive'); c.append(el('p', {}, 'Each jump uses 100 antimatter. Pick any world here or around the five nearest stars.')); for (const root of hyperRoots()) { ensureSystem(root.id); c.append(el('h3', {}, trueName(root))); for (const b of bodies.filter(o => rootOf(o) === root)) c.append(btn(`${trueName(b)} · ${b.kind}`, () => { if (hyperJump(b.id)) d.close(); else toast('The Hyper Drive needs 100 antimatter and open space.'); })); } open(d); }
$('hyper-drive-button').onclick = openHyper;
/** What the main button on a building does. */
export function act(b) { ({ mill: openMill, antimill: openMill, observatory: openScope, antishop: openAntiShop, concentrator: openConcentrator, antiexporter: sellAnti })[b.type]?.(b); }

// ---- Menu
const menu = $('game-menu'), say = t => text($('menu-message'), t); let wasPaused = false;
export function openMenu() { if (dialogOpen()) return; wasPaused = G.paused; G.paused = true; text($('seed-label'), String(universeSeed)); say(''); show($('menu-confirm'), false); $('tow-home').disabled = ['grounded', 'lifting'].includes(G.lander.state) || !G.flight && G.lander.body === planetBody; open(menu); } menu.addEventListener('close', () => { G.paused = wasPaused; });
function ask(question, yes, run) { const c = $('menu-confirm'); c.replaceChildren(el('p', {}, question), btn(yes, () => { show(c, false); run(); }), btn('Cancel', () => show(c, false))); show(c, true); c.querySelector('button').focus(); }
$('game-tools').onclick = openMenu; $('menu-resume').onclick = () => menu.close(); $('copy-seed').onclick = async () => { try { await navigator.clipboard.writeText(String(universeSeed)); say('Seed copied.'); } catch { say('Seed: ' + universeSeed); } };
$('save-export').onclick = () => { save(); const a = el('a', { href: URL.createObjectURL(new Blob([localStorage.getItem(SAVE_KEY)], { type: 'application/json' })), download: `rustbound-${universeSeed}.json` }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); say('Backup exported.'); };
$('save-import').onclick = () => $('save-file').click(); $('save-file').onchange = async e => { try { const f = e.target.files[0]; e.target.value = ''; if (!f) return; if (f.size > 1e7) throw 0; const raw = await f.text(); if (!looksLikeSave(JSON.parse(raw))) throw 0; ask('Replace your current colony with this save? A copy of the current one is kept in this browser.', 'Import it', () => { save(); localStorage.setItem('rustbound-import-backup', localStorage.getItem(SAVE_KEY)); replaceSave(raw); }); } catch { say('That file is not a Rustbound save.'); } };
$('tow-home').onclick = () => { const fee = Math.min(G.credits, 150); ask(`Tow your ship back to ${planetBody.name}${fee >= 1 ? ` for ${money(fee)} credits` : ''}?`, 'Tow it home', () => { G.credits -= fee; bringHome(); lookAt(G.lander.angle); redraw(); save(); menu.close(); toast('Your ship is home.'); }); }; $('replay-guide').onclick = () => { menu.close(); ui.replayGuide(); };
$('new-universe').onclick = () => ask('Start a new colony? This one is erased unless you export it first.', 'Start over', () => { const t = $('new-seed').value.trim(); let seed = crypto.getRandomValues(new Uint32Array(1))[0]; if (/^\d+$/.test(t)) seed = Number(t) >>> 0; else if (t) { seed = 2166136261; for (const c of t) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619) >>> 0; } replaceSave(JSON.stringify({ universe: { seed, generatorVersion: 1 } })); });

// ---- Testing tools (F2)
const admin = $('admin-panel'), told = t => { text($('admin-message'), t); ui.refresh(); save(); };
export function toggleAdmin() { if (admin.open) { admin.close(); return; } if (dialogOpen()) return; $('admin-world-select').replaceChildren(...bodies.filter(b => b.landable).map(b => el('option', { value: b.id, textContent: trueName(b) }))); $('admin-pause').textContent = G.paused ? 'Resume simulation' : 'Pause simulation'; open(admin); }
const freeShip = () => { const s = G.lander; if (!recovered(s) && !G.flight) { Object.assign(s, { state: 'landed', elevation: 0, flightTime: 5 }); G.connections = G.connections.filter(c => c.to !== s); } }, fuelUp = () => { const s = G.lander; s.stock.gas = shipStats(s.design).fuel; s.stock.energy = 30; if (has(s.design, 'hyperdrive')) s.stock.hypercharge = 100; if (G.flight?.ship) G.flight.ship.fuel = s.stock.gas; };
$('admin-toggle').onclick = toggleAdmin; $('admin-close').onclick = () => admin.close(); $('admin-recover').onclick = () => { freeShip(); told('Lander recovered.'); }; $('admin-fuel').onclick = () => { freeShip(); fuelUp(); told('Fuel filled.'); };
$('admin-unlock').onclick = () => { if (!G.flight) { freeShip(); fuelUp(); if (!launch(true)) return told('The ship cannot launch right now.'); G.flight.ship.fuel = shipStats(G.lander.design).fuel; } else skipLaunch(); admin.close(); told('In orbit.'); }; $('admin-launch').onclick = () => { if (G.flight) return told('Already flying.'); freeShip(); fuelUp(); admin.close(); launch(); };
$('admin-visit-world').onclick = () => { const b = byId($('admin-world-select').value), s = G.lander; G.flight = null; freeShip(); G.connections = G.connections.filter(c => c.to !== s); reveal(b); Object.assign(s, { body: b, state: 'landed', elevation: 0, rover: false }); s.angle = freeAngle(b, s.angle, shipHalf(b), s) ?? s.angle; G.colony = b; if (!G.visited.includes(b.id)) G.visited.push(b.id); lookAt(s.angle); redraw(); told('Now on ' + b.name + '.'); };
const amount = () => clamp(Math.floor(+$('admin-credit-amount').value) || 0, 0, 1e9); $('admin-add-money').onclick = () => { G.credits += amount(); told('Credits added.'); }; $('admin-set-money').onclick = () => { G.credits = amount(); told('Credits set.'); };
const stockAll = full => { const all = [...G.buildings, ...G.stations.flatMap(s => s.modules.map(m => m.entity).filter(Boolean))]; for (const b of all) for (const r of new Set([...portsOf(b).map(p => p.resource)])) b.stock[r] = full ? capacity(b, r) : 0; told(full ? 'Storage filled.' : 'Storage emptied.'); }; $('admin-fill-buildings').onclick = () => stockAll(true); $('admin-empty-buildings').onclick = () => stockAll(false);
$('admin-pause').onclick = () => { G.paused = !G.paused; $('admin-pause').textContent = G.paused ? 'Resume simulation' : 'Pause simulation'; told(G.paused ? 'Paused.' : 'Running.'); }; $('admin-zoom').onclick = () => { if (G.flight) G.flight.zoomTarget = 1; told('Zoom reset.'); };
export { compatible, entity, redrawWires };
