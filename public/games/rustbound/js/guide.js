// The tutorial and the long list of goals after it. Every step watches the real game,
// so doing things early, or your own way, simply ticks them off.
import { $, el, text, show, money, toast } from './util.js';
import { G, save, here } from './state.js';
import { types, recovered } from './economy.js';
import { shipStats, has, isAnti } from './parts.js';
import { planetBody, moon, rootOf, byId, observed } from './worlds.js';
import { lookAt } from './view.js';
import * as F from './flight.js';
import { mapOpen, view as mapView } from './map.js';
import { cardOf, labelOf } from './hud.js';
import { audio } from './audio.js';
import { open } from './panels.js';

const own = type => G.buildings.some(b => b.type === type), fed = type => G.buildings.some(b => b.type === type && b.rate > .01), fixed = () => recovered(G.lander) || !!G.flight || G.lander.state === 'lifting';
const away = () => G.visited.length > 1;
const buy = type => () => cardOf(type).button, ship = () => G.lander;
/** done: when the step is finished. at: what the arrow points to (an element, or something on the ground). */
const STEPS = [
  { id: 'solar', title: 'Power first', text: () => 'Your ship is stuck in the sand. Buy a Solar panel, then click the ground beside the ship to place it.', done: () => own('solar') || fixed(), at: buy('solar') },
  { id: 'drill', title: 'Dig up some ore', text: () => 'Wires connect themselves: that one is charging your ship. Now buy a Drill and place it nearby.', done: () => own('drill') || fixed(), at: buy('drill') },
  { id: 'refinery', title: 'Turn ore into metal', text: () => 'Your ship also needs 10 metal. A Metal refinery makes it from ore.', done: () => own('refinery') || fixed(), at: buy('refinery') },
  { id: 'repair', title: 'Repairs under way', text: () => brokenChain() || `Metal is flowing to the ship: ${Math.min(10, Math.floor(G.lander.stock.metal))} of 10. While you wait, try dragging a building, or scroll to zoom out.`, done: fixed, at: ship },
  { id: 'gas', title: 'It flies!', text: () => 'Now it needs fuel. A Gas Well costs only 25 credits and pumps straight into the ship.', done: () => own('gaswell') || G.lander.stock.gas >= F.needToLaunch() || away(), at: buy('gaswell') },
  { id: 'export', title: 'Earn your keep', text: () => own('exporter') ? 'The refinery now fills the Exporter. Press Sell on it, or tick Auto-sell below to never think about it again.' : 'Spare metal is money. Place a Metal Exporter for 5 credits.', done: () => G.stats.earned > 0 || G.stats.launches > 0, at: () => own('exporter') ? G.buildings.find(b => b.type === 'exporter') : cardOf('exporter').button },
  { id: 'drive', title: 'Go for a drive', text: () => G.lander.rover ? 'Hold A or D, or one side of the screen, to drive. Glinting wreckage is scattered around this world, and each crate is worth credits.' : 'The tank is filling. Meanwhile, press Drive rover on your ship and look for old crates.', done: () => G.stats.salvage > 0 || G.stats.launches > 0, at: () => G.lander.rover ? null : G.lander, skip: true },
  { id: 'launch', title: 'Leave the ground', text: () => F.canLaunch() ? `You have enough fuel. Press ${G.lander.rover ? 'Start engines & leave' : 'Launch'}!` : `Waiting for fuel: ${Math.floor(G.lander.stock.gas)} of ${F.needToLaunch()}. ${G.lander.rover ? 'Park the rover so the Gas Well can fill it.' : 'A second Gas Well would speed it up.'}`, done: () => G.stats.launches > 0, at: () => G.lander.rover ? F.canLaunch() ? $('rover-launch') : $('rover-retract') : F.canLaunch() ? G.lander : null },
  { id: 'map', title: 'Pick a world', text: () => !F.flying() ? 'Enjoy the view. You take over once you reach orbit.' : mapOpen() ? mapView.selected?.id === 'moon' ? `Choose Land. The autopilot does the flying.` : `Click ${moon.name}, the moon circling ${planetBody.name}.` : `Open the map to fly to ${moon.name}, your nearest neighbour.`, done: () => away() || !!G.flight?.ship?.autopilot || !!G.flight?.descent, at: () => !F.flying() || mapOpen() ? null : $('flight-map') },
  { id: 'land', title: 'Touch down', text: () => G.flight?.descent ? G.flight.descent.auto ? 'Sit back. The ship is landing itself.' : 'Let it fall. When the panel says BURN, hold W until you are slow. A gentle landing pays a bonus, or press Auto land.' : G.flight ? 'Time speeds up on the way. You get control again for the landing.' : 'Launch again and land on another world.', done: () => away() && !G.flight, at: () => null }
];
function brokenChain() {
  const need = ['solar', 'drill', 'refinery'].find(t => !own(t)); if (need) return `You need a ${types[need].name} for this. Buy another one.`;
  const into = r => G.connections.some(c => c.to === G.lander && c.in.resource === r); if (!into('energy') || !into('metal')) return `The ship is missing a wire. Press Connect colony below the scene, or drag from a coloured dot to the matching dot on the ship.`;
  if (!fed('drill') || !fed('refinery')) return G.buildings.filter(b => b.type === 'solar').length < 2 && !fed('solar') ? '' : 'Something is waiting. Labels on buildings say what each one needs.'; return '';
}

// ---- Goals after the tutorial: something to aim for at every stage, each with a reward
const distinct = f => new Set(G.buildings.map(f)).size, earned = n => [() => Math.min(n, G.stats.earned), n];
export const GOALS = [
  { id: 'drive', name: 'Scavenger', text: 'Collect 3 crates with the rover', pay: 150, n: () => [G.stats.salvage, 3] },
  { id: 'moon', name: 'New ground', text: 'Land on another world', pay: 300, n: () => [G.visited.length - 1, 1] },
  { id: 'earn1', name: 'In business', text: 'Earn 1,000 credits from exports', pay: 200, n: () => [G.stats.earned, 1000] },
  { id: 'outpost', name: 'Second home', text: 'Put buildings on two worlds', pay: 400, n: () => [distinct(b => b.body.id), 2] },
  { id: 'refuel', name: 'Good mileage', text: 'Build a Refueler Station', pay: 150, n: () => [+own('refueler'), 1] },
  { id: 'mill', name: 'Shipwright', text: 'Print a ship in the Mill and take control of it', pay: 500, n: () => [+!!G.lander.design, 1] },
  { id: 'soft', name: 'Feather touch', text: 'Make 3 perfect landings by hand', pay: 400, n: () => [G.stats.perfect || 0, 3] },
  { id: 'scope', name: 'Stargazer', text: 'Find 3 worlds with an Observatory', pay: 750, n: () => [G.stats.observed || 0, 3] },
  { id: 'tour', name: 'Grand tour', text: 'Land on 5 different worlds', pay: 1500, n: () => [G.visited.length, 5] },
  { id: 'earn2', name: 'Tycoon', text: 'Earn 25,000 credits from exports', pay: 2500, n: () => [G.stats.earned, 25000] },
  { id: 'empire', name: 'Supply network', text: 'Put buildings on 4 worlds', pay: 2500, n: () => [distinct(b => b.body.id), 4] },
  { id: 'station', name: 'Room upstairs', text: 'Deploy a space station', pay: 2000, n: () => [+G.stations.length, 1] },
  { id: 'stars', name: 'Between the stars', text: 'Chart a new star with a level 3 Observatory, then land there with a Stellar Drive', pay: 5000, n: () => [+G.visited.some(id => { const b = byId(id); return b ? rootOf(b).id !== 'star' : id.startsWith('g_'); }), 1] },
  { id: 'farm', name: 'Strange harvest', text: 'Make antimatter on a station', pay: 5000, n: () => [+G.stations.some(s => s.productionRate > 0), 1] },
  { id: 'anti', name: 'Antistar', text: 'Fly an antimatter ship', pay: 10000, n: () => [+isAnti(G.lander.design), 1] },
  { id: 'gate', name: 'Shortcut', text: 'Open your own pair of wormholes', pay: 10000, n: () => [G.gates.length, 2] },
  { id: 'hyper', name: 'Folded space', text: 'Make a jump with the Hyper Drive', pay: 20000, n: () => [+(G.stats.hyper || 0), 1] },
  { id: 'atlas', name: 'Atlas', text: 'Chart 400 worlds and stars', pay: 20000, n: () => [observed.size, 400] }
];
const next = () => GOALS.find(g => !G.done.includes(g.id));
function checkGoals() {
  for (const g of GOALS) { if (G.done.includes(g.id)) continue; const [a, b] = g.n(); if (a >= b) { G.done.push(g.id); G.credits += g.pay; audio.play('fuel'); toast(`Goal complete: ${g.name}. +${money(g.pay)} credits`); save(); return; } }
}
const goals = $('goals');
export function openGoals() {
  if (goals.open) { goals.close(); return; } if (document.querySelector('dialog[open]')) return;
  const row = g => { const [a, b] = g.n(), done = G.done.includes(g.id); return el('li', { class: done ? 'done' : '' }, el('div', {}, el('strong', {}, g.name), el('span', {}, g.text)), el('em', {}, done ? 'Done' : b > 1 ? `${money(Math.min(a, b))} / ${money(b)}` : `+${money(g.pay)}`), ...(b > 1 && !done ? [el('progress', { max: b, value: Math.min(a, b) })] : [])); };
  const list = GOALS.filter(g => !G.done.includes(g.id)), done = GOALS.filter(g => G.done.includes(g.id));
  goals.replaceChildren(el('header', {}, el('h2', { id: 'goals-title' }, 'Goals'), el('span', {}, `${done.length} of ${GOALS.length}`), el('button', { type: 'button', onclick: () => goals.close() }, 'Close')), el('ul', {}, ...list.map(row), ...done.map(row))); open(goals);
}
$('goals-toggle').onclick = openGoals;

// ---- The card on screen
const box = $('guide'), pointer = $('guide-pointer'), passed = new Set(); let step = null, small = false, lit = null;
const title = el('strong'), count = el('small'), body = el('p'), skip = el('button', { type: 'button', onclick: () => skipStep() }, 'Skip step'), quit = el('button', { type: 'button', onclick: () => finish('skipped') }, 'Skip tutorial');
box.append(el('header', {}, count, title), body, el('div', { class: 'guide-row' }, skip, quit)); box.addEventListener('click', e => { if (small && !e.target.closest('button')) openGoals(); });
function skipStep() { if (step) { passed.add(step.id); step = null; refreshGuide(); } }
function finish(how) { G.tutorial = how; step = null; if (how === 'done') { G.credits += 250; audio.play('fuel'); toast('You know the ropes. +250 credits for what comes next!'); } save(); refreshGuide(); }
export function replay() { G.tutorial = ''; passed.clear(); for (const k of STEPS) k.forced = true; story(); }
export function refreshGuide() {
  checkGoals(); if (light(null)) return;
  if (G.tutorial) { const g = next(); small = true; show(box, !!g && !G.flight && !G.lander.rover); box.classList.add('small'); if (g) { const [a, b] = g.n(); text(count, 'NEXT GOAL'); text(title, g.name); text(body, `${g.text}${b > 1 ? ` · ${money(Math.min(a, b))} / ${money(b)}` : ''} · +${money(g.pay)} credits`); } show(box.lastElementChild, false); step = null; mapView.hint = null; return; }
  small = false; box.classList.remove('small'); show(box.lastElementChild, true); if ($('story').open) { show(box, false); return; }
  const was = step; while (!step || step.done() || passed.has(step.id)) { step = STEPS.find(s => !passed.has(s.id) && !s.done()); if (!step) { finish('done'); return; } }
  mapView.hint = step.id === 'map' && G.flight?.ship ? { id: 'moon', text: mapView.selected?.id === 'moon' ? 'Now choose Land' : `Click ${moon.name}` } : null;
  if (was && was !== step) audio.play('connect'); show(box, true); text(count, `STEP ${STEPS.indexOf(step) + 1} OF ${STEPS.length}`); text(title, step.title); text(body, step.text()); show(skip, !!step.skip);
}
function light(node) { if (lit !== node) { lit?.classList.remove('guide-lit'); lit = node; node?.classList.add('guide-lit'); } return false; }
/** Keeps the arrow on its target. Runs every frame. */
export function pointGuide() {
  const t = !G.tutorial && step && !$('story').open && !document.querySelector('dialog[open]') ? step.at() : null; let x, y;
  if (t instanceof Element) { const r = (t.closest('.shop-card,#rover-hud,#flight-hud') || t).getBoundingClientRect(); if (!r.width) { show(pointer, false); return; } light(t.closest('.shop-card') || t); x = r.left + r.width / 2; y = r.top + (t.closest('.shop-card') ? 6 : 0); if (x < 0 || x > innerWidth) { show(pointer, false); return; } }
  else if (t && t.body === G.colony && !G.flight) { light(null); const r = labelOf(t)?.getBoundingClientRect(); if (!r?.width || r.left < 0 || r.right > innerWidth) { show(pointer, false); return; } x = r.left + r.width / 2; y = r.top; }
  else { light(null); show(pointer, false); return; }
  show(pointer, true); pointer.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
}
/** Brings the card the tutorial is pointing at into the shop's visible part. */
export function revealCard() { const t = step?.at?.(); if (t instanceof Element) t.closest('.shop-card')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }

// ---- The opening
const intro = $('story');
export function story() {
  const begin = how => { intro.close(); if (how) finish(how); else { lookAt(G.lander.angle); refreshGuide(); } audio.start(); };
  intro.replaceChildren(el('small', {}, 'RUSTBOUND'), el('h2', { id: 'story-title' }, `Down, but not out`), el('p', {}, `Your lander came down hard on ${planetBody.name}. It can fly again with 10 energy and 10 metal, and you have ${money(G.credits)} credits to make them.`), el('p', {}, 'Build a colony. Fix the ship. Then see how far out it can take you.'), el('div', { class: 'guide-row' }, el('button', { type: 'button', class: 'primary', onclick: () => begin() }, 'Start the tutorial'), el('button', { type: 'button', onclick: () => begin('skipped') }, 'I know what to do')));
  open(intro);
}
intro.addEventListener('cancel', e => { e.preventDefault(); });
export { here, shipStats, has };
