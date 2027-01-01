// The map: every charted world moving live, your ship, and where it is heading.
import { $, el, clamp, show, text, toast } from './util.js';
import { G, save } from './state.js';
import { bodies, byId, rootOf, systemPosition, systemExtent, planetBody, isObserved, knownStars, favorites, ensureSystem, ensureBody, redact, canOrbit, SECTOR_SIZE, chart } from './worlds.js';
import { mapImage } from './art.js';
import { stars, trajectory } from './view.js';
import { flying, startAutopilot, stopAutopilot, needsDrive, nearestBody, stationPosition } from './flight.js';

const dialog = $('system-map'), canvas = $('map-canvas'), ctx = canvas.getContext('2d'), box = $('map-object-actions');
export const view = { x: 0, y: 0, height: 300000, system: 'star', track: null, follow: false, selected: null, drag: null, hint: null };
const FAR = 6000000, far = () => view.height > FAR;
function shipSpot() {
  const o = systemPosition(planetBody), f = G.flight, s = f?.ship; if (s && !f.landing) return { x: o.x + s.x, y: o.y + s.y, heading: s.heading };
  const b = f?.origin && !f.landing ? f.origin : G.lander.body, c = systemPosition(b), r = b.radius + G.lander.elevation, a = G.lander.angle; return { x: c.x + Math.sin(a) * r, y: c.y - Math.cos(a) * r, heading: a };
}
const members = id => bodies.filter(b => isObserved(b) && rootOf(b).id === id);
function fit(system = view.system) {
  ensureSystem(system); view.system = system; view.track = null; view.follow = false; const list = members(system), root = byId(system); if (!root) return;
  const c = systemPosition(root); let reach = root.radius * 6; for (const b of list) if (b.orbit) { const p = systemPosition(b); reach = Math.max(reach, Math.hypot(p.x - c.x, p.y - c.y) + b.radius * 3); }
  Object.assign(view, { x: c.x, y: c.y, height: reach * 2.25 / Math.min(1, canvas.clientWidth / Math.max(1, canvas.clientHeight)) });
}
function starChart() { const s = shipSpot(); Object.assign(view, { x: s.x, y: s.y, height: SECTOR_SIZE * 5, follow: false, track: null }); }
export function focus(body) {
  if (!isObserved(body)) return; ensureBody(body.id); view.selected = body; view.system = rootOf(body).id; if (body.kind === 'star') fit(body.id);
  else { const kids = bodies.filter(b => isObserved(b) && b.orbit?.parent === body.id), c = systemPosition(body), reach = Math.max(body.radius * 7, 4500, ...kids.map(b => b.orbit.radius * 1.3)); Object.assign(view, { x: c.x, y: c.y, track: body, follow: false, height: reach * 2.2 / Math.min(1, canvas.clientWidth / Math.max(1, canvas.clientHeight)) }); }
  details(); draw();
}
export function describe(body) {
  if (body.kind === 'wormhole') return 'Fly through the centre to cross at once. Crossing costs no fuel.';
  if (!body.landable) return redact(`${body.role || 'Star'} · ${body.description || ''}`);
  const r = body.resources; return `${redact(body.role)} · Ore ${(2 * r.ore).toFixed(1)}/s · Gas ${(2 * r.gas).toFixed(1)}/s · Metal ${r.metal.toFixed(1)}/s · Sunlight ${Math.round(r.solar * 100)}% · Gravity ${+body.surfaceGravity.toFixed(2)}× home`;
}
function details() { const b = view.selected; text($('map-world-details'), b ? `${b.name}: ${describe(b)}` : 'Click a world to inspect it, then choose Orbit or Land.'); $('bookmark-world').textContent = b && favorites.has(b.id) ? '★ Bookmarked' : '☆ Bookmark'; $('bookmark-world').disabled = !b; }
export function openMap() {
  if (dialog.open) { dialog.close(); return; } if (document.querySelector('dialog[open]')) return;
  dialog.showModal(); const root = rootOf(G.flight?.ship ? nearestBody(G.flight.ship) : G.colony), s = shipSpot(), p = systemPosition(root); refresh();
  if (Math.hypot(s.x - p.x, s.y - p.y) > systemExtent(root) + 2000000) starChart(); else fit(root.id); details(); draw(); $('map-canvas').focus({ preventScroll: true }); if (view.hint) focus(byId(byId(view.hint.id).orbit.parent)); view.selected = null; details(); draw();
}
export const mapOpen = () => dialog.open;
function refresh() {
  const pick = $('map-system-select'), known = knownStars(); pick.replaceChildren(...known.map(r => el('option', { value: r.id, textContent: `${r.name} · ${r.starType}` }))); pick.value = view.system;
  const query = $('destination-search').value.trim().toLowerCase(), filter = $('resource-filter').value; let list = bodies.filter(isObserved);
  if (filter === 'favorites') list = list.filter(b => favorites.has(b.id)); else if (filter !== 'all') { const rank = b => filter === 'balanced' ? Math.min(b.resources.ore, b.resources.gas, b.resources.metal) : b.resources[filter]; list = list.filter(b => b.landable).sort((a, b) => rank(b) - rank(a)); }
  if (query) list = list.filter(b => `${b.name} ${rootOf(b).name} ${b.kind}`.toLowerCase().includes(query));
  $('map-search-results').replaceChildren(...(query || filter !== 'all' ? list.slice(0, 8).map(b => el('button', { type: 'button', onclick: () => focus(b) }, `${favorites.has(b.id) ? '★ ' : ''}${b.name}${b.resources && ['ore', 'gas', 'metal'].includes(filter) ? ` · ${b.resources[filter]}× ${filter}` : ''}`)) : []));
  if (filter === 'favorites' && !list.length) $('map-search-results').append(el('span', {}, 'No bookmarks yet.'));
}
const ready = () => flying() && !G.flight.descent && !G.flight.dock && !G.flight.warp && G.flight.ship.fuel > 0;
function actions(project, scale) {
  const b = view.selected; if (!b || !isObserved(b)) { show(box, false); return; }
  const p = project(systemPosition(b)), w = canvas.clientWidth, h = canvas.clientHeight, r = radius(b, scale); if (p.x < -r || p.x > w + r || p.y < -r || p.y > h + r) { show(box, false); return; }
  show(box, true); text($('map-object-name'), b.name); const gate = b.kind === 'wormhole', go = ready(), drive = go && needsDrive(b), ok = canOrbit(b);
  text($('map-object-orbit'), gate ? 'Enter gate' : 'Orbit'); show($('map-object-land'), !gate); text($('map-object-target'), G.target === b.id ? 'Clear target' : 'Set target');
  $('map-object-orbit').disabled = !go || !ok || drive; $('map-object-land').disabled = !go || !b.landable || drive;
  const hint = !G.flight ? 'Launch first, then pick a course here.' : !go ? G.flight.ship?.fuel <= 0 ? 'No fuel left.' : 'Available once you are in space.' : drive ? 'Needs a ship with a Stellar Drive.' : !b.landable && !gate ? 'Orbit only. There is no ground to land on.' : ''; text($('map-object-hint'), hint); show($('map-object-hint'), !!hint);
  box.style.left = canvas.offsetLeft + clamp(p.x - box.offsetWidth / 2, 8, Math.max(8, w - box.offsetWidth - 8)) + 'px'; box.style.top = canvas.offsetTop + clamp(p.y + Math.min(r, h / 3) + 12, 6, Math.max(6, h - box.offsetHeight - 6)) + 'px';
}
const radius = (b, scale) => far() ? clamp(b.radius * scale, 4, 10) : Math.max(b.kind === 'star' ? 15 : b.kind === 'moon' ? 5 : 7, b.radius * scale);
export function draw() {
  if (!dialog.open) return; const w = canvas.clientWidth, h = canvas.clientHeight, ratio = Math.min(devicePixelRatio || 1, 2); if (w <= 0 || h <= 0) return;
  if (canvas.width !== Math.round(w * ratio) || canvas.height !== Math.round(h * ratio)) { canvas.width = Math.round(w * ratio); canvas.height = Math.round(h * ratio); }
  const ship = shipSpot(); if (view.follow) Object.assign(view, { x: ship.x, y: ship.y }); else if (view.track) { const c = systemPosition(view.track); view.x = c.x; view.y = c.y; }
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0); ctx.fillStyle = '#070e1b'; ctx.fillRect(0, 0, w, h); ctx.fillStyle = '#c5d7eb'; for (const s of stars) { ctx.globalAlpha = s.brightness * .28; ctx.fillRect(s.x * w, s.y * h, 1, 1); } ctx.globalAlpha = 1;
  const scale = h / view.height, wide = far(), project = p => ({ x: w / 2 + (p.x - view.x) * scale, y: h / 2 + (p.y - view.y) * scale }), onMap = p => Math.abs(p.x - view.x) < view.height * w / h && Math.abs(p.y - view.y) < view.height;
  text($('map-title'), wide ? 'Star chart' : (byId(view.system)?.name || 'Live') + ' system'); let list;
  if (wide) list = knownStars().filter(r => onMap(r.anchor || { x: 0, y: 0 }));
  else { for (const r of knownStars()) if (!byId(r.id) && onMap(r.anchor)) ensureSystem(r.id); list = bodies.filter(b => isObserved(b) && onMap(systemPosition(rootOf(b)))  || isObserved(b) && rootOf(b).id === view.system); }
  ctx.lineWidth = 1; if (!wide) for (const b of list) if (b.orbit) { const c = project(systemPosition(byId(b.orbit.parent))), r = b.orbit.radius * scale; if (r < 8) continue; ctx.strokeStyle = b.kind === 'moon' ? '#8095b680' : '#516986aa'; ctx.setLineDash([5, 7]); ctx.beginPath(); ctx.arc(c.x, c.y, r, 0, Math.PI * 2); ctx.stroke(); }
  const s = G.flight?.ship; if (s && !G.flight.landing) { const b = G.flight.body || nearestBody(s), c = systemPosition(b), t = trajectory(s, b, 300); ctx.strokeStyle = t.hits ? '#ef987caa' : '#eac27b99'; ctx.setLineDash([3, 5]); ctx.beginPath(); let on = false; for (const q of t.points) { if (!q) { on = false; continue; } const p = project({ x: c.x + q.x, y: c.y + q.y }); on ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); on = true; } ctx.stroke(); const g = byId(s.autopilot?.target); if (g) { const a = project(ship), z = project(systemPosition(g)); ctx.strokeStyle = '#88d5c9'; ctx.setLineDash([3, 6]); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(z.x, z.y); ctx.stroke(); } }
  ctx.setLineDash([]); const labels = [], colonies = new Set(G.buildings.map(b => b.body.id)); ctx.font = 'bold 12px Trebuchet MS'; ctx.textAlign = 'center';
  const rank = b => (b === view.selected ? 0 : b.kind === 'star' ? 1 : b.kind === 'moon' ? 3 : 2); for (const b of [...list].sort((a, c) => rank(a) - rank(c))) {
    const p = project(systemPosition(b)), r = radius(b, scale); if (p.x < -r - 80 || p.x > w + r + 80 || p.y < -r - 30 || p.y > h + r + 30) continue;
    if (b.orbit && !wide && b.kind === 'moon' && b.orbit.radius * scale < 12 && b !== view.selected) continue;
    if (b.kind === 'star') { const k = wide ? 1.8 : 2.8, glow = ctx.createRadialGradient(p.x, p.y, r * .8, p.x, p.y, r * k); glow.addColorStop(0, b.color + '40'); glow.addColorStop(1, b.color + '00'); ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(p.x, p.y, r * k, 0, Math.PI * 2); ctx.fill(); }
    const image = mapImage(b), k = b.mapExtent; if (image.complete && image.naturalWidth) ctx.drawImage(image, p.x - r * k, p.y - r * k, r * k * 2, r * k * 2); else { ctx.fillStyle = b.color; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill(); }
    if (view.selected?.id === b.id) { ctx.strokeStyle = '#9cf0df'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(p.x, p.y, r + 5, 0, Math.PI * 2); ctx.stroke(); }
    const name = (G.target === b.id ? '◎ ' : favorites.has(b.id) ? '★ ' : '') + b.name + (colonies.has(b.id) ? ' ⌂' : ''), lw = ctx.measureText(name).width + 8; let y = p.y + r + 19, placed = false;
    for (let i = 0; i < (wide ? 1 : 5) && !placed; i++) { const q = { x: p.x - lw / 2, y: y - 12, w: lw, h: 16 }; if (labels.every(l => q.x > l.x + l.w || q.x + q.w < l.x || q.y > l.y + l.h || q.y + q.h < l.y)) { labels.push(q); placed = true; } else y += 16; }
    if (placed) { if (y > p.y + r + 30) { ctx.strokeStyle = '#71869b66'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y + r); ctx.lineTo(p.x, y - 12); ctx.stroke(); } ctx.fillStyle = colonies.has(b.id) ? '#ffdca8' : '#dfeafa'; ctx.fillText(name, p.x, y); }
  }
  if (!wide) for (const t of G.stations) { const o = systemPosition(planetBody), q = stationPosition(t), p = project({ x: o.x + q.x, y: o.y + q.y }); if (t.radius * scale < 10) continue; ctx.fillStyle = '#a2e4f0'; ctx.fillRect(p.x - 4, p.y - 4, 8, 8); ctx.fillText('Station ' + t.id, p.x, p.y - 9); }
  if (view.hint && view.selected?.id !== view.hint.id) { const q = project(systemPosition(byId(view.hint.id))), pulse = 9 + Math.sin(performance.now() / 180) * 2; ctx.strokeStyle = '#ffd35c'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(q.x, q.y, radius(byId(view.hint.id), scale) + pulse, 0, Math.PI * 2); ctx.stroke(); }
  if (view.hint) { ctx.textAlign = 'center'; ctx.font = 'bold 17px Trebuchet MS'; ctx.fillStyle = '#ffd35c'; ctx.fillText(view.hint.text, w / 2, 34); }
  const p = project(ship); ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ship.heading); ctx.fillStyle = (s?.heat || 0) > 50 ? '#ff9c7b' : '#9df5e2'; ctx.strokeStyle = '#102e37'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(8, 8); ctx.lineTo(0, 4); ctx.lineTo(-8, 8); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore(); ctx.font = 'bold 11px Trebuchet MS'; ctx.fillStyle = '#b4ffee'; ctx.textAlign = 'right'; ctx.fillText('Your ship', p.x - 13, p.y - 12);
  text($('map-info'), `${view.follow ? 'Following · ' : ''}Live${G.flight ? ` · Fuel ${Math.round(G.lander.stock.gas)}` : ''}${s?.heat > .5 ? ` · Heat ${Math.round(s.heat)}%` : ''}`); show($('map-cancel-pilot'), !!s?.autopilot); actions(project, scale);
}
// ---- Controls
$('map-close').onclick = () => dialog.close(); $('map-toggle').onclick = openMap; $('flight-map').onclick = openMap;
$('map-fit').onclick = () => { fit(far() ? rootOf(G.flight?.ship ? nearestBody(G.flight.ship) : G.colony).id : view.system); draw(); }; $('map-stars').onclick = () => { starChart(); draw(); };
$('map-local').onclick = () => focus(G.flight?.ship ? nearestBody(G.flight.ship) : G.colony); $('map-follow').onclick = () => { Object.assign(view, { follow: true, track: null, height: 30000 }); draw(); };
$('map-cancel-pilot').onclick = () => { stopAutopilot(); toast('Autopilot cancelled.'); draw(); };
$('map-system-select').onchange = e => { view.selected = null; fit(e.target.value); details(); draw(); }; $('destination-search').oninput = refresh; $('resource-filter').onchange = refresh;
$('find-fuel').onclick = () => {
  const s = shipSpot(), score = b => { const p = systemPosition(b); return Math.hypot(s.x - p.x, s.y - p.y) / Math.sqrt(b.resources.gas * b.resources.solar); };
  const own = new Set(G.buildings.filter(b => b.type === 'gaswell').map(b => b.body)), list = bodies.filter(b => isObserved(b) && b.landable && b.resources.gas >= .6 && b.resources.solar >= .15).sort((a, b) => score(a) * (own.has(a) ? .3 : 1) - score(b) * (own.has(b) ? .3 : 1)); if (list[0]) { focus(list[0]); toast(`${list[0].name} is the best fuel stop nearby${own.has(list[0]) ? ': you already have a Gas Well there' : ''}.`); }
};
$('bookmark-world').onclick = () => { const b = view.selected; if (!b) return; favorites.has(b.id) ? favorites.delete(b.id) : favorites.add(b.id); details(); refresh(); draw(); save(); };
$('map-object-close').onclick = () => { view.selected = null; details(); draw(); }; $('map-object-inspect').onclick = () => view.selected && focus(view.selected);
$('map-object-target').onclick = () => { const b = view.selected; if (!b) return; G.target = G.target === b.id ? null : b.id; draw(); save(); };
for (const [id, mode] of [['map-object-orbit', 'orbit'], ['map-object-land', 'landing']]) $(id).onclick = () => { const b = view.selected; if (b && startAutopilot(b.id, mode)) { dialog.close(); toast(`Autopilot set for ${b.name}. Time speeds up on the way.`); } };
canvas.addEventListener('wheel', e => { e.preventDefault(); const r = canvas.getBoundingClientRect(), px = e.clientX - r.left - r.width / 2, py = e.clientY - r.top - r.height / 2, x = view.x + px * view.height / r.height, y = view.y + py * view.height / r.height; view.height = clamp(view.height * Math.exp(clamp(e.deltaY, -200, 200) * .0015), 5000, 1e9); view.x = x - px * view.height / r.height; view.y = y - py * view.height / r.height; view.follow = false; view.track = null; draw(); }, { passive: false });
canvas.addEventListener('pointerdown', e => { if (e.button) return; view.drag = { x: e.clientX, y: e.clientY, ox: view.x, oy: view.y, moved: false }; canvas.setPointerCapture(e.pointerId); });
canvas.addEventListener('pointermove', e => { const d = view.drag; if (!d) return; if (!d.moved && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return; if (!d.moved) { d.moved = true; view.follow = false; view.track = null; d.ox = view.x; d.oy = view.y; } const k = view.height / canvas.clientHeight; view.x = d.ox - (e.clientX - d.x) * k; view.y = d.oy - (e.clientY - d.y) * k; draw(); });
canvas.addEventListener('pointerup', e => {
  const d = view.drag; view.drag = null; if (!d || d.moved) return; const r = canvas.getBoundingClientRect(), scale = r.height / view.height, x = e.clientX - r.left, y = e.clientY - r.top, list = far() ? knownStars() : bodies.filter(isObserved);
  const hit = list.map(b => { const p = systemPosition(b); return { b, d: Math.hypot(x - (r.width / 2 + (p.x - view.x) * scale), y - (r.height / 2 + (p.y - view.y) * scale)) - radius(b, scale) }; }).filter(h => h.d < 14).sort((a, b) => a.d - b.d)[0]; view.selected = hit?.b || null; if (hit && !far()) view.system = rootOf(hit.b).id; details(); draw();
});
canvas.addEventListener('pointercancel', () => view.drag = null); dialog.addEventListener('close', () => { view.drag = null; show(box, false); });
export { chart };
