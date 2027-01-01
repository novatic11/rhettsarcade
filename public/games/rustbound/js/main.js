// Starts the game, runs the clock, and turns clicks and keys into actions.
import { $, clamp, text, show, toast, typing, dialogOpen, wrap, money, DEG } from './util.js';
import { G, load, readSave, save, link, SAVE_KEY } from './state.js';
import { initUniverse, byId, planetBody, trueName } from './worlds.js';
import { types, compatible, recovered, isShip, portsOf } from './economy.js';
import { shipStats } from './parts.js';
import { audio } from './audio.js';
import * as F from './flight.js';
import { place, affordable, canPlace, freeAngle, halfWidth, shipHalf, connect, demolish, sellAll, catchUp, salvageOn, collect } from './colony.js';
import { render, cam, size, angleAt, lookAt, closeHeight, maxHeight, redraw, redrawWires, dirty, moveBuilding, portNodes, previewWire, showGhost, setWireHandler, setStationHandler, blast, rover, toWorld, measure } from './view.js';
import { ui, openMenu, toggleAdmin, openStation, observatoryWork, openedMill, fillDocked } from './panels.js';
import { openMap, draw as drawMap, mapOpen } from './map.js';
import { hud, select, refresh, placeLabels, arrow, sellOne } from './hud.js';
import { refreshGuide, pointGuide, revealCard, story, replay, openGoals } from './guide.js';

// ---- Load
const saved = readSave(), seed = saved?.universe?.seed;
initUniverse(Number.isInteger(seed) ? seed : saved?.lander ? 0 : crypto.getRandomValues(new Uint32Array(1))[0]);
let loaded = false; try { loaded = load(saved); } catch (error) { console.error('Save could not be read', error); localStorage.setItem('rustbound-damaged-save', localStorage.getItem(SAVE_KEY) || ''); }
if (loaded && saved.edition !== 2 && !localStorage.getItem('rustbound-classic-backup')) try { localStorage.setItem('rustbound-classic-backup', JSON.stringify(saved)); } catch { /* storage is full; the save itself is safe */ }
const events = {
  observatory: observatoryWork,
  printed(m) { G.stats.printed++; audio.play('fuel'); toast(`${m.hangar.design.name || 'Your ship'} is printed. Open the ${m.type === 'antimill' ? 'Anti-Mill' : 'Mill'} to take control.`); save(); },
  repaired() { audio.play('launch'); dirty.wires = true; toast('The engines are running! Your ship is free.'); }
};

// ---- Actions
let pending = null, ghost = null, drag = null;
const say = t => text($('status'), t), hint = () => say(pending ? `Click the ground to place the ${types[pending].name}. Shift-click places several.` : G.buildings.length ? '' : 'Choose a building to start your colony.');
function changed() { redraw(); refresh(pending); refreshGuide(); }
hud.changed = changed; ui.refresh = changed; ui.replayGuide = replay; ui.buyAnti = type => startPlacing(type); ui.wireShip = () => { connect(G.lander.body, G.lander); redraw(); };
function startPlacing(type) {
  if (G.flight || !types[type]) return; if (G.lander.rover) { toast('Park the rover first.'); return; } if (pending === type) { stopPlacing(); return; } if (!affordable(type)) { audio.play('error'); return; }
  pending = type; select(null); cam.want = Math.min(cam.want, closeHeight(G.colony) * 1.25); aimGhost(cam.aim ?? cam.angle); show($('cancel-placement'), true); document.querySelector('.scene').classList.add('placing'); audio.play('select'); hint(); refresh(pending);
}
function stopPlacing() { if (!pending) return; pending = ghost = null; showGhost(null); show($('cancel-placement'), false); document.querySelector('.scene').classList.remove('placing'); hint(); refresh(pending); }
function aimGhost(angle) { const a = freeAngle(G.colony, angle, halfWidth(pending, G.colony)); ghost = a; showGhost(pending, a ?? angle, a !== null); }
function build(again) {
  if (!pending) return; if (ghost === null) { toast(`${G.colony.name} is full. Remove something, or settle another world.`); audio.play('error'); return; }
  const type = pending, b = place(type, ghost); if (!b) { audio.play('error'); return; } b.builtAt = Date.now(); audio.play(b.wired ? 'connect' : 'place'); if (!again || !affordable(type)) { stopPlacing(); select(null); } else aimGhost(ghost); changed(); save();
}
hud.remove = b => { const money_ = demolish(b); if (hud.selected === b) select(null); b.node?.remove(); audio.play('cancel'); toast(`${b.name} removed. +${money(money_)} credits`); changed(); save(); };
hud.launch = () => { if (!F.canLaunch()) { toast(`Leaving ${G.lander.body.name} takes ${F.needToLaunch()} fuel.`); return; } stopPlacing(); select(null); rover.speed = 0; F.launch(); };
hud.drive = () => {
  const s = G.lander; if (!recovered(s) || G.flight) return; stopPlacing(); select(null); rover.speed = 0; F.keys.clear();
  if (s.rover) { const a = freeAngle(s.body, s.angle, shipHalf(s.body), s); if (a === null) { toast('No room to park here.'); return; } s.angle = a; s.rover = false; lookAt(a); connect(s.body, s); audio.play('place'); }
  else { G.connections = G.connections.filter(c => c.to !== s); Object.assign(s, { rover: true, state: 'landed', elevation: 0 }); audio.play('move'); } changed(); save();
};
Object.assign(F.on, {
  toast, sound: e => audio.play(e), changed() { audio.setTension(!!G.flight?.descent && !G.flight.descent.auto); stopPlacing(); changed(); },
  landed(L, b) {
    cam.angle = G.lander.angle; cam.aim = null; cam.h = 900; cam.want = closeHeight(b); if (L.perfect) G.stats.perfect = (G.stats.perfect || 0) + 1; if (G.target === b.id) G.target = null; if (G.autoWire) connect(b, G.lander); changed();
    toast(L.crashed ? 'The ship survived, but its fuel is gone. Build a Gas Well, use the Emergency Refill, or tow it home from the menu.' : L.perfect ? 'Perfect landing! +75 credits' : L.first ? `First landing on ${b.name}. Look for crates with the rover.` : `Landed on ${b.name}.`);
  },
  destroyed(h) { cam.angle = G.lander.angle; cam.want = closeHeight(planetBody); changed(); toast(`${h?.name || 'The heat'} burned up the hull. The rescue service put you back on ${planetBody.name}.`); }
});
setWireHandler(c => { G.connections.splice(G.connections.indexOf(c), 1); audio.play('cancel'); changed(); save(); }); setStationHandler((st, id) => { if (!G.flight || F.docked() === st || F.flying()) openStation(st, id); });

// ---- Pointer
const scene = document.querySelector('.scene'), planet = document.querySelector('.planet'), touches = new Map(); let pinch = 0;
const shipAt = e => { const s = G.lander; if (s.body !== G.colony || G.flight) return false; const p = toWorld(e.clientX, e.clientY), a = Math.atan2(p.x, -p.y), up = Math.hypot(p.x, p.y) - s.body.radius; return Math.abs(wrap(a - s.angle)) * s.body.radius < 85 && up > -30 && up < 130 + (s.elevation || 0); };
const portAt = e => document.elementFromPoint(e.clientX, e.clientY)?.closest('.port')?.port;
function wire(from, to) { const [a, b] = from.port.direction === 'out' ? [from, to] : [to, from]; if (a.entity === b.entity || !compatible(a.port, b.port, b.entity)) return false; return !!link(a.entity, a.port.id, b.entity, b.port.id); }
function markPorts(from) { for (const n of portNodes()) { const p = n.port, ok = !from || p === from || (from.port.direction === 'out' ? compatible(from.port, p.port, p.entity) : compatible(p.port, from.port, from.entity)) && p.entity !== from.entity; n.classList.toggle('dim', !ok); n.classList.toggle('match', !!from && ok && p !== from); } }
// Without a keyboard: hold a side of the screen to drive that way, or hold anywhere to burn while landing
let held = null;
const letGo = () => { if (held) F.keys.delete(held); held = null; };
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, letGo);
document.querySelector('.scene').addEventListener('pointerdown', e => {
  if (e.button > 0 || e.target.closest('button,input,select,#guide')) return; const landing = G.flight?.descent && !G.flight.descent.auto; if (!landing && (!G.lander.rover || G.flight)) return;
  letGo(); held = landing ? 'KeyW' : e.clientX < innerWidth / 2 ? 'KeyA' : 'KeyD'; F.keys.add(held);
});
planet.addEventListener('pointerdown', e => {
  audio.start(); measure(); if (e.button > 0 || G.flight || G.lander.rover) return; touches.set(e.pointerId, e); planet.setPointerCapture(e.pointerId);
  if (touches.size === 2) { const [a, b] = touches.values(); pinch = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); cancelDrag(); drag = null; return; }
  if (pending) { aimGhost(angleAt(e)); drag = { kind: 'place' }; return; }
  const port = e.target.closest('.port')?.port; if (port && !G.lander.rover) { if (drag?.kind === 'armed') { const from = drag.from; drag = null; markPorts(null); previewWire(null); if (wire(from, port)) { audio.play('connect'); changed(); save(); return; } } drag = { kind: 'wire', from: port, x: e.clientX, y: e.clientY }; markPorts(port); return; }
  if (drag?.kind === 'armed') { cancelDrag(); }
  const b = e.target.closest('.building')?.building; if (b && !G.lander.rover) { drag = { kind: 'building', b, x: e.clientX, y: e.clientY, from: b.angle, offset: wrap(b.angle - angleAt(e)) }; return; }
  drag = { kind: 'look', x: e.clientX, y: e.clientY, last: e.clientX, ship: shipAt(e) }; cam.aim = null;
});
addEventListener('pointermove', e => {
  if (touches.has(e.pointerId)) touches.set(e.pointerId, e);
  if (touches.size === 2) { const [a, b] = touches.values(), d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); if (pinch > 0 && d > 0) cam.want = clamp(cam.want * pinch / d, 420, maxHeight(G.colony)); pinch = d; return; }
  if (pending && !G.flight && (e.target.closest?.('.planet') || drag)) { aimGhost(angleAt(e)); return; } if (!drag) return;
  const far = Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 5; if (far) drag.moved = true;
  if (drag.kind === 'wire' || drag.kind === 'armed') { previewWire(drag.from, e); return; } if (!drag.moved) return;
  if (drag.kind === 'building') { const b = drag.b; if (!drag.lifted) { drag.lifted = true; b.node.classList.add('dragging'); select(null); } b.angle = wrap(angleAt(e) + drag.offset); b.node.classList.toggle('blocked', !canPlace(b.body, b.angle, halfWidth(b.type, b.body), b)); moveBuilding(b); }
  else if (drag.kind === 'look') { cam.angle = wrap(cam.angle - (e.clientX - drag.last) / cam.k / G.colony.radius); cam.spin = -(e.clientX - drag.last) / cam.k / G.colony.radius; drag.last = e.clientX; }
});
function dropBuilding(d) { const b = d.b; b.node.classList.remove('dragging', 'blocked'); const a = freeAngle(b.body, b.angle, halfWidth(b.type, b.body), b); b.angle = a ?? d.from; moveBuilding(b); audio.play('move'); save(); }
function cancelDrag() { if (drag?.kind === 'building' && drag.lifted) { drag.b.angle = drag.from; drag.b.node.classList.remove('dragging', 'blocked'); moveBuilding(drag.b); } previewWire(null); markPorts(null); drag = null; }
addEventListener('pointerup', e => {
  touches.delete(e.pointerId); const d = drag; if (!d || e.button > 0) return; if (d.kind === 'place') { drag = null; build(e.shiftKey); return; } if (d.kind === 'armed') return;
  if (d.kind === 'wire') {
    const to = portAt(e); if (!d.moved) { drag = { ...d, kind: 'armed' }; say('Now click a matching dot, or press Esc.'); return; } // a plain click also works: click one end, then the other
    drag = null; previewWire(null); markPorts(null); hint(); if (to && to !== d.from) { if (wire(d.from, to)) { audio.play('connect'); G.stats.wired++; changed(); save(); } else { audio.play('error'); toast(to.entity === d.from.entity ? 'Connect two different things.' : to.port.direction === d.from.port.direction ? 'Connect an output (light centre) to an input (dark centre).' : `${d.from.port.resource} and ${to.port.resource} don't match.`); } } return;
  }
  drag = null; if (d.kind === 'building') { d.lifted ? dropBuilding(d) : select(d.b); return; } if (!d.moved) { cam.spin = 0; select(d.ship ? G.lander : null); }
});
addEventListener('pointercancel', e => { touches.delete(e.pointerId); cancelDrag(); });
planet.addEventListener('contextmenu', e => { e.preventDefault(); if (pending) stopPlacing(); else if (drag) cancelDrag(); const p = e.target.closest?.('.port')?.port; if (!p) return; const n = G.connections.length; G.connections = G.connections.filter(c => !(c.from === p.entity && c.out.id === p.port.id || c.to === p.entity && c.in.id === p.port.id)); if (G.connections.length < n) { audio.play('cancel'); changed(); save(); } });
scene.addEventListener('wheel', e => { if (e.target.closest('#guide,#inspector')) return; e.preventDefault(); const k = Math.exp(clamp(e.deltaY, -200, 200) * .0016); if (G.flight) { if (F.free()) G.flight.zoomTarget = clamp(G.flight.zoomTarget * k, .3, 8); } else cam.want = clamp(cam.want * k, 420, maxHeight(G.colony)); }, { passive: false });

// ---- Keyboard
let typed = ''; const DRIVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyR', 'KeyF', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
const warpStep = d => { if (!F.canWarp()) return; const i = F.WARPS.indexOf(F.time.asked); F.setWarp(F.WARPS[clamp((i < 0 ? 0 : i) + d, 0, F.WARPS.length - 1)]); refresh(pending); };
addEventListener('keydown', e => {
  if (typing(e) || e.ctrlKey || e.metaKey || e.altKey) return; if (/^[a-z]$/i.test(e.key)) { typed = (typed + e.key.toLowerCase()).slice(-5); if (typed === 'admin') { typed = ''; F.keys.clear(); toggleAdmin(); return; } }
  if (e.code === 'F2') { e.preventDefault(); toggleAdmin(); return; } if (e.code === 'KeyM' && (mapOpen() || !dialogOpen()) && !e.repeat) { openMap(); return; } if (e.code === 'KeyG' && !e.repeat && ($('goals').open || !dialogOpen())) { openGoals(); return; } if (dialogOpen()) return;
  const f = G.flight; if (e.code === 'Escape') { if (pending) stopPlacing(); else if (drag) { cancelDrag(); hint(); } else if (hud.selected) select(null); else openMenu(); return; }
  if (f && !e.repeat) { if (e.code === 'Space' && f.time < F.ORBIT) { e.preventDefault(); F.skipLaunch(); changed(); return; } if (f.prompt && e.code === 'KeyL') { F.beginDescent(byId(f.prompt)); return; } if (e.code === 'BracketRight') warpStep(1); if (e.code === 'BracketLeft') warpStep(-1); }
  if (!f && !G.lander.rover && !e.repeat) { if (e.code === 'KeyB') { toggleShop(); return; } if (/^Digit[1-9]$/.test(e.code)) { const b = document.querySelectorAll('.shop-card:not([hidden]) .buy-button')[+e.code[5] - 1]; if (b && !b.disabled) startPlacing(b.dataset.type); return; } if (e.code === 'Enter' && pending) { e.preventDefault(); build(e.shiftKey); return; } if (['Delete', 'Backspace'].includes(e.code) && hud.selected && !isShip(hud.selected)) { hud.remove(hud.selected); return; } if (e.code === 'Enter' && e.target.building) { select(e.target.building); return; } }
  if (!DRIVE.includes(e.code) || e.target.closest?.('button') && e.code === 'Space') return; e.preventDefault(); if (f?.ship?.autopilot && !e.repeat && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) { F.stopAutopilot(); toast('Autopilot off. You have the controls.'); } F.keys.add(e.code);
});
addEventListener('keyup', e => F.keys.delete(e.code)); addEventListener('blur', () => F.keys.clear());

// ---- Buttons
for (const b of document.querySelectorAll('.buy-button')) b.onclick = () => startPlacing(b.dataset.type); $('cancel-placement').onclick = stopPlacing;
function toggleShop() { const on = document.body.classList.toggle('shop-hidden'); $('shop-toggle').setAttribute('aria-expanded', !on); text($('shop-toggle'), on ? 'Show shop · B' : 'Hide shop · B'); measure(); } $('shop-toggle').onclick = toggleShop;
$('auto-wire').onchange = e => { G.autoWire = e.target.checked; save(); }; $('auto-export').onchange = e => { G.autoExport = e.target.checked; if (G.autoExport) sellAll(); save(); changed(); };
$('connect-colony').onclick = () => { const n = connect(G.colony); audio.play(n ? 'connect' : 'cancel'); toast(n ? `${n} wire${n > 1 ? 's' : ''} added.` : 'Everything is already connected.'); changed(); save(); };
$('export-colony').onclick = () => { const n = sellAll(G.colony); if (n) { audio.play('export'); toast(`Sold for ${money(n)} credits.`); } changed(); save(); };
$('colony-select').onchange = e => { const b = byId(e.target.value); if (!b || G.flight || G.lander.rover) { toast('Park the rover first.'); e.target.value = G.colony.id; return; } stopPlacing(); select(null); G.colony = b; cam.angle = b === G.lander.body ? G.lander.angle : G.buildings.find(o => o.body === b)?.angle ?? 0; cam.aim = null; cam.want = closeHeight(b); e.target.blur(); changed(); save(); };
for (const b of $('speed-control').children) b.onclick = () => { F.time.colony = +b.dataset.speed; refresh(pending); };
$('surface-zoom-in').onclick = () => { cam.want = clamp(cam.want / 1.35, 420, maxHeight(G.colony)); }; $('surface-zoom-out').onclick = () => { cam.want = clamp(cam.want * 1.35, 420, maxHeight(G.colony)); }; $('surface-zoom-reset').onclick = () => { if (G.lander.body !== G.colony) { G.colony = G.lander.body; changed(); } lookAt(G.lander.angle, closeHeight(G.colony)); };
$('rover-launch').onclick = hud.launch; $('rover-retract').onclick = hud.drive; $('skip-launch').onclick = () => { F.skipLaunch(); changed(); };
$('landing-yes').onclick = () => F.beginDescent(byId(G.flight?.prompt)); $('landing-auto').onclick = () => { const b = byId(G.flight?.prompt); if (b && F.beginDescent(b)) G.flight.descent.auto = true; F.on.changed(); }; $('landing-no').onclick = () => { const f = G.flight; if (!f?.prompt) return; f.ship.declined = f.prompt; f.prompt = null; changed(); };
$('landing-assist').onclick = e => { const L = G.flight?.descent; if (L) { L.auto = !L.auto; L.hold = 0; F.on.changed(); } e.target.blur(); }; $('landing-throttle').oninput = e => { const L = G.flight?.descent; if (L) { L.auto = false; L.hold = L.throttle = e.target.value / 100; } };
$('pilot-cancel').onclick = () => F.stopAutopilot(); $('pilot-home').onclick = () => { if (!F.startAutopilot('planet', 'landing')) toast('Autopilot needs fuel and open space.'); }; $('timewarp').onchange = e => { const v = e.target.value; F.setWarp(v === 'auto' ? 'auto' : +v); e.target.blur(); };
$('zoom-in').onclick = () => { if (G.flight) G.flight.zoomTarget = clamp(G.flight.zoomTarget / 1.4, .3, 8); }; $('zoom-out').onclick = () => { if (G.flight) G.flight.zoomTarget = clamp(G.flight.zoomTarget * 1.4, .3, 8); }; $('zoom-reset').onclick = () => { if (G.flight) G.flight.zoomTarget = 1; };
for (const [id, code] of [['trim-forward', 'KeyR'], ['trim-backward', 'KeyF']]) { $(id).onpointerdown = () => F.keys.add(code); for (const t of ['pointerup', 'pointerleave', 'pointercancel']) $(id).addEventListener(t, () => F.keys.delete(code)); }
$('deploy-station').onclick = () => { const st = F.deployStation(); if (st) openStation(st); }; $('station-dock-yes').onclick = () => { const d = G.flight?.dockOffer; if (d) F.dock(d.station, d.module); }; $('station-dock-no').onclick = F.refuseDock; $('station-undock').onclick = F.undock;
for (const kind of ['music', 'sound']) $('toggle-' + kind).onclick = () => { audio.toggle(kind); G.audio = { music: audio.musicEnabled, sound: audio.effectsEnabled }; save(); };
if (!G.audio.music) audio.toggle('music'); if (!G.audio.sound) audio.toggle('sound');
addEventListener('pointerdown', () => audio.start(), { once: true });

// ---- Ship on the ground
function shipOnGround(dt) {
  const s = G.lander; if (G.flight) return;
  if (s.state === 'lifting') { s.flightTime += dt; s.elevation = 72 * clamp((s.flightTime - .7) / 3.7); if (s.flightTime >= 4.4) { s.state = 'hovering'; s.name = 'Lander'; s.elevation = 72; G.connections = G.connections.filter(c => c.to !== s || portsOf(s).some(p => p.id === c.in.id)); if (G.autoWire) connect(s.body, s); changed(); save(); } return; }
  if (s.state === 'hovering') { s.flightTime += dt; s.elevation = 72; } if (!s.rover) return;
  const push = (F.keys.has('KeyD') || F.keys.has('ArrowRight') ? 1 : 0) - (F.keys.has('KeyA') || F.keys.has('ArrowLeft') ? 1 : 0); rover.speed += (push * 620 - rover.speed) * (1 - Math.exp(-(push ? 2.2 : 4) * dt)); s.angle = wrap(s.angle + rover.speed * dt / s.body.radius);
  for (const c of salvageOn(s.body)) if (!c.taken && Math.abs(wrap(c.angle - s.angle)) * s.body.radius < 75) { const n = collect(s.body, c); if (!n) continue; audio.play('export'); dirty.layout = true; toast(`Crate found: +${money(n)} credits${n > 600 ? ' with a bonus for finding them all' : ''}`); save(); }
}

// ---- The loop
let last = performance.now(), slow = 0, guided = 0, selling = 0, saving = 0, sinceMap = 0, wasFlight = false, hiddenAt = 0;
function lookAround(dt) {
  if (G.flight || G.lander.rover || dialogOpen()) return; const d = (F.keys.has('KeyD') || F.keys.has('ArrowRight') ? 1 : 0) - (F.keys.has('KeyA') || F.keys.has('ArrowLeft') ? 1 : 0);
  if (d) { cam.aim = null; cam.spin = 0; cam.angle = wrap(cam.angle + d * dt * cam.h * .9 / G.colony.radius); } else if (cam.spin && !drag) { cam.angle = wrap(cam.angle + cam.spin * dt * 60); cam.spin *= Math.exp(-5 * dt); if (Math.abs(cam.spin) < 1e-5) cam.spin = 0; }
}
/** One frame of the whole game. Kept separate so tests and testers can step it. */
export function frame(dt, now = performance.now()) {
  if (!G.paused) {
    G.stats.played += dt; const dead = G.flight?.death; const wasDocked = F.docked(); F.advance(dt, events); if (!wasDocked && F.docked()) fillDocked(); shipOnGround(dt * (G.flight ? 1 : Math.max(.0001, F.time.colony)));
    if (G.flight?.death && !dead) blast(G.flight.ship.x, G.flight.ship.y, G.flight.ship.heading, byId(G.flight.death.hazard)); if (G.flight?.landing && !G.flight.landing.seen) { G.flight.landing.seen = true; if (G.flight.landing.crashed) blast(G.flight.ship.x, G.flight.ship.y, G.lander.angle, G.lander.body); }
    if (G.autoExport && (selling += dt) > 3) { selling = 0; sellAll(); } if ((saving += dt) > 10) { saving = 0; save(); }
  }
  lookAround(dt); if (wasFlight !== !!G.flight) { wasFlight = !!G.flight; refresh(pending); measure(); }
  render(dt, now / 1000); const write = (slow += dt) > .1; if (write) { slow = 0; refresh(pending); } placeLabels(write); arrow(); if ((guided += dt) > .2) { guided = 0; refreshGuide(); } pointGuide(); if (mapOpen() && (sinceMap += dt) > .05) { sinceMap = 0; drawMap(); }
}
function loop(now) { const dt = Math.min(.1, Math.max(0, (now - last) / 1000)); last = now; try { frame(dt, now); } catch (error) { if (!loop.told) { loop.told = true; console.error(error); } } requestAnimationFrame(loop); }
function away(seconds) {
  if (seconds < 20 || G.flight || G.paused || F.time.colony === 0 || !G.buildings.length) return; const before = G.lander.state, r = catchUp(seconds, events); changed(); save();
  if (seconds > 120 && before === G.lander.state) toast(r.earned >= 1 ? `While you were away your colonies earned ${money(r.earned)} credits.` : 'Your colonies kept working while you were away.');
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { hiddenAt = Date.now(); F.keys.clear(); save(); } else { last = performance.now(); if (hiddenAt) away((Date.now() - hiddenAt) / 1000); hiddenAt = 0; } }); addEventListener('pagehide', () => save());

cam.angle = G.colony === G.lander.body ? G.lander.angle : G.buildings.find(b => b.body === G.colony)?.angle ?? 0; cam.want = cam.h = closeHeight(G.colony);
if (loaded && Number.isFinite(saved.savedAt)) away((Date.now() - saved.savedAt) / 1000);
if (G.flight?.ship?.autopilot) F.setWarp('auto');
hint(); refresh(pending); refreshGuide(); if (!G.tutorial && !G.buildings.length && !loaded) story(); else if (loaded && !G.tutorial && G.visited.length > 1) { G.tutorial = 'skipped'; refreshGuide(); } revealCard(); requestAnimationFrame(loop);
/** For testing from the console. */
window.rustbound = { G, F, cam, frame, save, ui, hud, catchUp, openedMill };
export { redrawWires, size, trueName, shipStats, sellOne, DEG };
