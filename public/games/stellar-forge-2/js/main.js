// Stellar Forge 2 — interface, input and the main loop.
import * as G from './sim.js';
import {S, R, fmt, fmtTime} from './sim.js';
import {WORLDS, WORLD, SYSTEMS, GATES, sysWorlds, STATION, TOOLS, RELICS, RELIC, RARITY, EFFECT, SHELVES, RELIC_MAX, TROPHIES} from './data.js';
import {NODE, ARMS} from './galaxy-data.js';
import {BOOSTERS} from './toolfx.js';
import {photo, portrait} from './models.js';
import {stationRecipe, buildPlanet} from './planets.js';
import {createAdmin} from './admin.js';
import {createStage} from './scene.js';
import {sfx, music, wake, setVolume, hush} from './sound.js';

const $ = s => document.querySelector(s), el = (html, parent) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstElementChild; parent?.append(n); return n; };
const text = (n, v) => { if (n && n.textContent !== v) n.textContent = v; }, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const PATH = {
  dust: 'M12 .8c1.1 6.6 4.6 10.1 11.2 11.2C16.600 13.100 13.100 16.600 12 23.200 10.900 16.600 7.400 13.100.800 12 7.400 10.900 10.900 7.400 12 .800z', twin: 'M8.500 4a7 7 0 1 0 3.200 13.200A8.500 8.500 0 0 1 11.700 4.800 7 7 0 0 0 8.500 4zM16.500 6a5.500 5.500 0 1 0 0 11 5.500 5.500 0 0 0 0-11z', glass: 'M12 1l7 6-2 12-5 4-5-4L5 7zM12 4.500L8 8l1.300 9L12 19.500z',
  gear: 'M10 1h4l.6 3 2 .9 2.600-1.700 2.800 2.800-1.700 2.600.9 2 3 .6v4l-3 .6-.9 2 1.700 2.600-2.800 2.800-2.600-1.700-2 .9-.6 3h-4l-.6-3-2-.9-2.600 1.700-2.800-2.800 1.700-2.600-.9-2-3-.6v-4l3-.6.9-2L2 5.900l2.800-2.800 2.600 1.700 2-.9zM12 8.200a3.800 3.800 0 1 0 0 7.600 3.800 3.800 0 0 0 0-7.600z',
  hammer: 'M9 2h9l4 4-3 1.500V10H9.500v2l1.500 9.500c0 1-.8 1.500-2 1.500s-2-.5-2-1.500L8 12v-2H4L2 7.500V5l2-1.500h3z', station: 'M10 2h4v6h1v2h2V5h6v14h-6v-5h-2v2h-1v6h-4v-6H9v-2H7v5H1V5h6v5h2V8h1z', brush: 'M21.500 1.500c1.200 1.200 1.200 2.500.2 3.800l-8 9.700-4.200-4.200 9-8.800c1-.9 2-1.400 3-.5zM8 12.500l3.700 3.700c.5 4-3 6.300-9.700 5.800 2-1 2-2.500 2.200-5 .2-2.500 1.800-4.300 3.800-4.500z',
  lock: 'M7 10V7a5 5 0 0 1 10 0v3h1.500a1.500 1.500 0 0 1 1.500 1.500v9a1.500 1.500 0 0 1-1.500 1.500h-13A1.500 1.500 0 0 1 4 20.500v-9A1.500 1.500 0 0 1 5.500 10zm3 0h4V7a2 2 0 0 0-4 0z',
  star: 'M12 0l2.300 7.200L20.500 3.500 16.800 9.700 24 12l-7.200 2.300 3.700 6.200-6.200-3.700L12 24l-2.300-7.200-6.200 3.700 3.700-6.200L0 12l7.200-2.300L3.500 3.500l6.200 3.700z', galaxy: 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 1.500C6 1.500 1.500 6 1.500 11.500c0 2.500.8 4.800 2.300 6.500-.4-6 2-12.500 9.700-13.500 3-.3 5 .5 6.500 2C18.500 3.500 15.500 1.500 12 1.500zM20.200 6c.4 6-2 12.500-9.700 13.500-3 .3-5-.5-6.500-2 1.500 3 4.500 5 8 5 6 0 10.500-4.500 10.500-10 0-2.500-.8-4.800-2.300-6.500z',
  map: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 3a9 9 0 0 0-8.300 12.500l1.900-.8A7 7 0 0 1 17.600 7.800l1.400-1.500A9 9 0 0 0 12 3zm8.300 5.500l-1.900.8A7 7 0 0 1 6.400 16.200L5 17.700A9 9 0 0 0 20.300 8.500zM20.500 2a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5zM3.500 17a2.500 2.500 0 1 0 0 5 2.500 2.500 0 0 0 0-5z', pod: 'M12 1c4 0 7 3 7 7v2H5V8c0-4 3-7 7-7zM5 12h5v3h4v-3h5v4c0 4-3 7-7 7s-7-3-7-7z', flame: 'M13 1c1 4 6.500 6.500 6.500 13A7.500 7.500 0 0 1 12 23a7.500 7.500 0 0 1-7.500-8.500c0-3 1.500-5 3-7 .2 1.800.8 2.800 2 3.500C9 7 10 3.500 13 1zM12 13c-2 2-2.800 3-2.800 4.700a2.800 2.800 0 0 0 5.600 0C14.800 16 14 15 12 13z',
  cup: 'M6 2h12v2h4v3c0 3-2 5-5 5.500-1 1.700-2 2.500-3.500 3V18H17v4H7v-4h3.500v-2.500C9 15 8 14.200 7 12.500 4 12 2 10 2 7V4h4zM4.200 6v1c0 1.500.6 2.500 1.800 3V6zM18 6v4c1.200-.5 1.800-1.500 1.800-3V6z', set: 'M3 5h8V3h4v2h6v3h-6v2h-4V8H3zM3 11h3V9h4v2h11v3H10v2H6v-2H3zM3 17h10v-2h4v2h4v3h-4v2h-4v-2H3z', lock: 'M12 1a5.500 5.500 0 0 1 5.500 5.500V10H20v13H4V10h2.500V6.500A5.500 5.500 0 0 1 12 1zm0 3a2.500 2.500 0 0 0-2.500 2.500V10h5V6.500A2.500 2.500 0 0 0 12 4z', tap: 'M9 9.500V4a2 2 0 1 1 4 0v5l6 1.500c1.500.4 2 1.400 1.800 2.700L19.500 20l-1.500 3H10l-6-8c-.8-1.300.5-2.800 2-2.200L9 14z', comet: 'M16 8a6.500 6.500 0 1 1-6 9L1 22l5-8L2 9l7 1L12 2l2 6.200C14.700 8 15.300 8 16 8z', check: 'M9 20L1.500 12.500l3-3L9 14 19.500 3.500l3 3z', x: 'M4 1l8 8 8-8 3 3-8 8 8 8-3 3-8-8-8 8-3-3 8-8-8-8z',
  eye: 'M12 1.500a10.500 10.500 0 1 0 0 21 10.500 10.500 0 0 0 0-21zm0 3.500a7 7 0 1 1 0 14 7 7 0 0 1 0-14zm0 3.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z', bolt: 'M14 1L3 14h7l-2 9L20 9.500h-7z', moon: 'M15 1.500A11 11 0 1 0 22.500 16 9 9 0 0 1 15 1.500z', tag: 'M2 2h10l11 11-10 10L2 12zm4.500 3a1.800 1.800 0 1 0 0 3.600 1.800 1.800 0 0 0 0-3.600z', up: 'M12 1l10 10h-6v5H8v-5H2zM8 18h8v5H8z',
};
const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="${PATH[n]}"/></svg>`;
const cur = (sys = G.sysOf()) => icon(SYSTEMS[sys].icon), money = (n, sys) => cur(sys) + ' ' + fmt(n);
const mult = n => '×' + (n >= 1000 ? fmt(n) : n >= 100 ? n.toFixed(0) : n >= 10 ? n.toFixed(1) : n.toFixed(2));
const world = () => WORLD[S.cur], save = () => S.worlds[S.cur];

// ───────── saving
let frozen = false, testing = false; const persist = () => { if (frozen || testing) return; try { localStorage.setItem(G.KEY, G.serialize()); } catch { /* storage full or blocked: keep playing */ } };
let raw = null; try { raw = localStorage.getItem(G.KEY); } catch { /* private mode */ } G.load(raw);
addEventListener('storage', e => { if (e.key === G.KEY && e.newValue !== null && !testing) { frozen = true; location.reload(); } }); addEventListener('pagehide', persist);

// ───────── the 3D stage
let stage; const cb = {};
try { stage = createStage($('#stage'), cb); } catch (err) { console.error(err); document.body.append(el('<div id="fatal"><h2>This game needs 3D graphics</h2><p>Turn on hardware acceleration in your browser settings, then reload.</p></div>')); throw err; }
const weak = matchMedia('(pointer:coarse)').matches || (navigator.hardwareConcurrency || 8) <= 4; stage.st.stage = G.starStage(); stage.st.low = !(S.set.quality === 'low' || S.set.quality === 'auto' && weak); stage.setLow(!stage.st.low); stage.st.shakeOn = S.set.shake; setVolume(S.set);
const counts = () => save().m.map(n => [n, G.milesFor(n)]), panelW = () => innerWidth <= 780 ? 0 : $('#shop').offsetWidth + 14;
const fit = () => { const small = innerWidth <= 780; stage.layout(document.body.classList.contains('away') ? 0 : panelW(), small && !document.body.classList.contains('away') ? innerHeight * .2 : innerWidth > 780 ? 6 : 0); };
function enterWorld() { document.documentElement.style.setProperty('--w', world().ui); stage.showWorld(S.cur, save().look, counts(), save().st); fit(); buildShop(); drawPlate(); $('#cur').innerHTML = cur(); shown = G.wallet().res; }

// ───────── numbers that fly off the planet
const pool = [], pops = $('#pops');
function pop(x, y, msg, cls = '', d = 900) {
  if (!S.set.numbers && !cls.includes('gold') && !cls.includes('big')) return; let n = pool.find(p => !p.busy); if (!n) { if (pool.length > 44) return; n = el('<div class="num"></div>', pops); pool.push(n); } n.busy = true; n.className = 'num ' + cls; n.textContent = msg; const dx = (Math.random() - .5) * 90, r = (Math.random() - .5) * 16;
  n.animate([{transform: `translate(${x}px,${y}px) translate(-50%,-50%) scale(.3) rotate(${r}deg)`, opacity: 1}, {transform: `translate(${x + dx * .3}px,${y - 50}px) translate(-50%,-50%) scale(1.25) rotate(${r / 2}deg)`, opacity: 1, offset: .16}, {transform: `translate(${x + dx * .5}px,${y - 66}px) translate(-50%,-50%) scale(1)`, opacity: 1, offset: .55}, {transform: `translate(${x + dx}px,${y - 118}px) translate(-50%,-50%) scale(.8)`, opacity: 0}], {duration: d, easing: 'cubic-bezier(.2,.8,.4,1)'}).onfinish = () => { n.busy = false; n.style.opacity = 0; }; n.style.opacity = 1;
}
function coins(from, to, n = 6, name) { for (let i = 0; i < n; i++) { const c = el(`<div class="fly">${icon(name || SYSTEMS[G.sysOf()].icon)}</div>`, pops), mx = (from.x + to.x) / 2 + (Math.random() - .5) * 200, my = (from.y + to.y) / 2 - 40 - Math.random() * 90; c.animate([{transform: `translate(${from.x}px,${from.y}px) translate(-50%,-50%) scale(.4)`}, {transform: `translate(${mx}px,${my}px) translate(-50%,-50%) scale(1.3) rotate(120deg)`, offset: .5}, {transform: `translate(${to.x}px,${to.y}px) translate(-50%,-50%) scale(.5) rotate(260deg)`}], {duration: 420 + i * 45, easing: 'cubic-bezier(.45,0,.75,.6)', fill: 'backwards'}).onfinish = () => { c.remove(); if (to.wallet) cb.arrive(); }; } }
const mid = n => { const b = n.getBoundingClientRect(); return {x: b.left + b.width / 2, y: b.top + b.height / 2}; };

let bump = 0, shown = 0; cb.arrive = () => { bump = Math.min(1.5, bump + .3); sfx.coin(); }; cb.landed = () => sfx.land();
const bestTool = () => { const T = G.wallet().tools; for (let i = TOOLS.length - 1; i >= 0; i--) if (T[TOOLS[i].id] && !TOOLS[i].share && !TOOLS[i].mult) return TOOLS[i].id; return 'hammer'; };
cb.release = (at, key) => G.release(at, key); addEventListener('keyup', e => { if (e.key === ' ') G.release(e.timeStamp, 'space'); });
cb.tick = () => sfx.auto();
cb.tap = (p, x, y, at = performance.now(), key = 0) => {
  const over = G.isOver(), {power, crit, giant, echo, bot} = G.tap(false, at, key), T = G.wallet().tools, tool = giant ? 'swing' : bestTool(), help = crit && !giant ? BOOSTERS.filter(id => T[id]) : [];
  stage.strike(p, {crit: crit || giant, over, tool, helper: help[Math.floor(Math.random() * help.length)], hit: () => { sfx.tap(crit, over); sfx.tool(tool); if (giant) { sfx.land(); pop(x, y - 70, 'Hundred tons!', 'big', 1200); } pop(x + (Math.random() - .5) * 30, y - 26, bot && power < 1 ? 'Autoclicker' : '+' + fmt(power), bot ? 'fast' : crit || giant ? 'crit' : over ? 'hot' : '', crit && !bot ? 1200 : 850); }});
  if (echo) setTimeout(() => { if (stage.st.mode === 'world') stage.strike(p, {over, tool, ghost: true, hit: () => { sfx.auto(); pop(x + 40, y - 10, 'Echo', '', 600); }}); }, 120);
};
cb.flyer = (type, x, y) => { const gold = type === 'gold', r = G.catchFlyer(type); sfx.comet(gold); pop(x, y, '+' + fmt(r.n), gold ? 'gold' : 'big', 1500); coins({x, y}, {...mid($('#cur')), wallet: 1}, gold ? 16 : 8); if (gold) { const k = G.goldLong(), T = {eclipse: ['Eclipse!', `Everything ×25 for ${Math.round(12 * k)} seconds`], rush: ['Gold rush!', `Everything ×${G.rushMult()} for ${Math.round(15 * k)} seconds`], hammer: ['Giant hammer!', `Taps ×${G.hammerMult()} for ${Math.round(10 * k)} seconds`], shower: ['Meteor shower!', 'Twelve meteors, coming in fast'], capsule: ['Capsule found!', 'Open it in Relics']}; if (r.bonus.length > 1) banner('The sky is falling!', 'Every golden effect at once', '#c46bff'); else banner(...T[r.bonus[0]]); if (r.bonus.includes('shower')) for (let i = 0; i < 12; i++) setTimeout(() => { if (stage.st.mode === 'world') stage.addFlyer('rock'); }, i * 600); } drawDock(); };
cb.missed = type => { if (G.g('net') && stage.st.mode === 'world') { const p = stage.planetScreen(); cb.flyer(type, p.x + p.r * 1.5, p.y - p.r * .5); } };
cb.crystal = (hits, x, y) => { sfx.crystal(hits); if (hits >= 3) { const n = G.crackCrystal(); pop(x, y, '+' + fmt(n), 'big', 1400); coins({x, y}, {...mid($('#cur')), wallet: 1}, 9); } else pop(x, y - 20, `${3 - hits} more`, '', 700); };

// ───────── big announcements, one at a time
const queue = []; let showing = 0;
function banner(title, sub, color = '#ffc531') { if (queue.length < 4) queue.push({title, sub, color}); }
function runBanners() { if (performance.now() < showing || !queue.length || !$('#modal').hidden) return; const b = queue.shift(); showing = performance.now() + (queue.length ? 1150 : 1700); $('#banners').innerHTML = ''; const n = el(`<div class="ban" style="--c:${b.color}"><h2>${b.title}</h2><p>${b.sub}</p></div>`, $('#banners')); n.onanimationend = () => n.remove(); }
const toasts = []; let toasting = null; const toast = (title, sub) => { toasts.push({title, sub}); }; function runToasts() { if (toasting || !toasts.length) return; const t = toasts.shift(); toasting = el(`<div class="toast"><span class="med">${icon('cup')}</span><span><b>${t.title}</b>${t.sub}</span></div>`, document.body); toasting.onanimationend = () => { toasting.remove(); toasting = null; }; sfx.goal(); }

// ───────── shop
const TABS = [['machines', 'Machines', 'gear'], ['tools', 'Tools', 'hammer'], ['ups', 'Upgrades', 'up'], ['station', 'Station', 'station'], ['looks', 'Looks', 'brush']]; let tab = 'machines', cards = [];
$('.tabs').innerHTML = TABS.map(([id, n, i]) => `<button class="tab" role="tab" data-id="${id}">${icon(i)}<span>${n}</span></button>`).join(''); $('.tabs').onclick = e => { const b = e.target.closest('.tab'); if (b) openTab(b.dataset.id); };
function openTab(id) { if (tab !== id) sfx.click(); tab = id; buildShop(); $('#list').scrollTop = 0; }
$('#modes').innerHTML = [['1', '×1'], ['10', '×10'], ['next', 'Next ×2'], ['max', 'Max']].map(([v, n]) => `<button data-v="${v}">${n}</button>`).join(''); $('#modes').onclick = e => { const v = e.target.dataset?.v; if (v) { S.buy = v; sfx.click(); refresh(true); } };

// Holding a card keeps buying, faster and faster.
let hold = null; const stopHold = () => { if (hold) { clearTimeout(hold.t); hold.card?.classList.remove('press'); hold = null; } }; addEventListener('pointerup', stopHold); addEventListener('pointercancel', stopHold); addEventListener('blur', stopHold);
function pressable(card, act, repeat = true) {
  card.addEventListener('pointerdown', e => { if (e.button) return; wake(); const p = {x: e.clientX, y: e.clientY}; if (e.pointerType === 'touch') return; stopHold(); hold = {card}; card.classList.add('press'); if (!act(p)) { return; } if (repeat) { let gap = 380; const again = () => { if (!hold || hold.card !== card) return; if (act(p, true)) { gap = Math.max(48, gap * .82); hold.t = setTimeout(again, gap); } }; hold.t = setTimeout(again, gap); } });
  card.addEventListener('pointerleave', () => { if (hold?.card === card) stopHold(); }); card.addEventListener('click', e => { if (e.detail === 0 || e.pointerType === 'touch') act(e.detail ? {x: e.clientX, y: e.clientY} : mid(card)); }); card.addEventListener('contextmenu', e => e.preventDefault());
}
const jolt = card => { card.classList.remove('bump'); void card.offsetWidth; card.classList.add('bump'); }, refuse = (card, quiet) => { if (quiet) return false; card.classList.remove('no'); void card.offsetWidth; card.classList.add('no'); sfx.deny(); return false; };
const paid = (card, p, n) => { jolt(card); coins(mid($('#cur')), mid(card.querySelector('.price') || card), 4); if (n > 1) pop(p.x - 30, p.y - 10, '+' + n, 'big', 800); };
const itemHTML = (img, name, sub, extra = '') => `<button class="item"><span class="pic"><b class="own" hidden></b><img src="${img}" alt=""></span><span><h3>${name}</h3><p>${sub}</p>${extra}</span><span class="price"><span></span><small></small></span></button>`, mile = '<span class="mile"><span></span><span class="bar"><i></i></span><em>×2</em></span>';

function buildShop() {
  stopHold(); cards = []; const list = $('#list'), w = world(), sys = w.sys, acc = {C: w.C, A: w.A}; list.innerHTML = ''; document.querySelectorAll('.tab').forEach(b => { b.classList.toggle('on', b.dataset.id === tab); b.setAttribute('aria-selected', b.dataset.id === tab); }); $('#modes').hidden = !['machines', 'tools'].includes(tab); $('#sweep')?.remove();
  $('#shopTitle').innerHTML = {machines: `<h2>${w.name}</h2><small id="wrate"></small>`, tools: '<h2>Tools</h2><small id="wrate"></small>', ups: `<h2>Upgrades</h2><small id="ucount"></small>`, station: `<h2>${w.name} Station</h2><small>Upgrades for this world</small>`, looks: `<h2>Looks</h2><small>Each one adds +3% here, +${G.lookRate() * 100}% everywhere. Kept forever.</small>`}[tab];
  if (tab === 'machines') w.machines.forEach((m, i) => {
    const c = el(itemHTML(photo(m.m, acc), m.name, m.desc, mile), list); pressable(c, (p, quiet) => { if (c.hidden_) return refuse(c, quiet); const r = G.buyMachine(w, i); if (!r) return refuse(c, quiet); sfx.buy(r.n); paid(c, p, r.n); stage.machineBought(i, r.count, G.milesFor(r.count), r.gained > 0); if (r.gained) { sfx.mile(); banner(`${G.plural(m.name)} ${mult(G.mileMult() ** r.gained)}`, `${G.prevMile(r.count)} owned`, w.C); } refresh(true); return true; });
    cards.push({c, kind: 'm', i, m});
  });
  if (tab === 'tools') TOOLS.forEach(t => { const c = el(itemHTML(photo(t.m), t.name, ''), list); pressable(c, (p, quiet) => { if (c.hidden_) return refuse(c, quiet); const r = G.buyTool(t); if (!r) return refuse(c, quiet); sfx.buy(r.n); paid(c, p, r.n); refresh(true); return true; }); cards.push({c, kind: 't', t}); });
  if (tab === 'ups') { const b = el(`<button class="cta" id="sweep"></button>`, $('.head')); b.onclick = sweep; upCards.clear(); list.append(el('<div id="upnext"></div>')); drawUps(true); }
  if (tab === 'station') {
    const st = save().st; if (!st) { list.append(el(`<div class="note">Build a station and it orbits ${w.name} for real, growing with every module you add. ${G.g('rooted') ? 'It stays with you in every new galaxy.' : 'It is lost when you begin a new galaxy.'}</div>`)); const c = el(itemHTML(photo(stationRecipe({prod: 1, click: 0, salvage: 0, fab: 0}), acc), 'Orbital station', 'Opens four modules and starts with +30% output'), list); pressable(c, (p, quiet) => { if (!G.buyStation(w)) return refuse(c, quiet); sfx.mile(); stage.setStation(save().st); stage.flash(.25); banner('Station online', `Now orbiting ${w.name}`, w.C); buildShop(); return true; }, false); cards.push({c, kind: 's'}); }
    else { STATION.forEach(m => { const only = {prod: 0, click: 0, salvage: 0, fab: 0, [m.id]: Math.max(1, st[m.id])}, c = el(itemHTML(photo(stationRecipe(only), acc), m.name, '', mile.replace('<em>×2</em>', '')), list); pressable(c, (p, quiet) => { if (!G.buyModule(w, m)) return refuse(c, quiet); sfx.buy(1); paid(c, p, 1); stage.setStation(st); if (st[m.id] >= m.max) { sfx.mile(); banner(m.name + ' complete', m.text(m.max), w.C); } refresh(true); return true; }); cards.push({c, kind: 'x', m}); }); }
  }
  if (tab === 'looks') {
    const row = (kind, title, opts) => { list.append(el(`<h3 class="sect">${title}</h3>`)); const g = el('<div class="swatches"></div>', list); opts.forEach(([name, css], n) => { const c = el(`<button class="sw"><i style="${css}"></i>${name}<small></small></button>`, g); c.onclick = () => { wake(); const r = G.setLook(w, kind, n); if (!r) return refuse(c); if (r.bought) { sfx.mile(); stage.flash(.3); coins(mid($('#cur')), mid(c), 6); banner(name, 'New look unlocked', w.C); } else sfx.click(); stage.showWorld(S.cur, save().look, counts(), save().st); refresh(true); }; cards.push({c, kind: 'l', k: kind, n}); }); };
    row('skin', 'Surface', w.skins.map(s => [s.name, `background:radial-gradient(circle at 34% 30%,${s.pal[5]},${s.pal[2]} 38%,${s.pal[0]} 78%);box-shadow:inset -6px -6px 0 #0002`]));
    row('ring', 'Rings', [['None', 'border:3px dashed #d6c6aa'], ...w.rings.map(r => [r[0], `background:radial-gradient(circle,#fffbf2 34%,${r[1]} 36% 52%,${r[2]} 54% 68%,transparent 70%)`])]);
    row('moon', 'Moons', [['None', 'border:3px dashed #d6c6aa'], ...w.moons.map(m => [m[0], `background:${m[1] > 2 ? `radial-gradient(circle at 50% 84%,${m[2]} 15%,transparent 17%),` : ''}${m[1] > 1 ? `radial-gradient(circle at 76% 34%,${m[2]} 20%,transparent 22%),` : ''}radial-gradient(circle at ${m[1] > 1 ? '32% 52%' : '50% 50%'},${m[2]} ${m[1] > 1 ? 28 : 40}%,#2b2144 ${m[1] > 1 ? 30 : 42}%)`])]);
  }
  refresh(true);
}
// Upgrades: one-time buys that slide away once you own them, with the closest locked ones listed below.
const upCards = new Map(); let sweeping = false;
function upCard(u) {
  const c = el(`<button class="item up ${u.special ? 'inv' : ''}" style="--u:${u.color}"><span class="pic">${u.world ? `<i class="orb" style="background:radial-gradient(circle at 34% 30%,${u.world.skins[0].pal[5]},${u.world.skins[0].pal[2]} 38%,${u.world.skins[0].pal[0]} 78%)"></i>` : `<img src="${photo(u.m, u.w && {C: u.w.C, A: u.w.A})}" alt="">`}${u.m2 ? `<img class="two" src="${photo(u.m2, {C: u.w.C, A: u.w.A})}" alt="">` : ''}</span><span><h3>${u.name}</h3><p>${u.text}</p></span><span class="price"><span></span><small></small></span></button>`);
  pressable(c, (p, quiet) => takeUpgrade(c, p, quiet), false); return c;
}
function takeUpgrade(c, p, quiet) {
  if (c.gone) return false; const u = c.u; if (!G.buyUpgrade(u)) return refuse(c, quiet);
  c.gone = true; sfx.mile(); coins(mid($('#cur')), mid(c.querySelector('.price')), 4); pop(p.x - 60, p.y - 16, u.special ? 'Invented!' : 'Upgraded!', 'big', 1000); if (!sweeping && (u.special || u.world)) { stage.flash(.18); banner(u.name, u.text, u.color); }
  if (u.w?.id === S.cur && u.i !== undefined) stage.machineBought(u.i, save().m[u.i], G.milesFor(save().m[u.i]), !sweeping);
  upCards.delete(u.key); c.animate([{transform: 'scale(1)', opacity: 1, height: c.offsetHeight + 'px'}, {transform: 'scale(1.06)', opacity: 1, offset: .25, height: c.offsetHeight + 'px'}, {transform: 'translateX(60px) scale(.8)', opacity: 0, offset: .6, height: c.offsetHeight + 'px'}, {transform: 'translateX(60px) scale(.8)', opacity: 0, height: 0, padding: 0, marginBottom: '-10px'}], {duration: 380, easing: 'cubic-bezier(.3,0,.3,1)', fill: 'forwards'}).onfinish = () => c.remove(); refresh(true); return true;
}
async function sweep() { if (sweeping) return; wake(); sweeping = true; let n = 0; while (tab === 'ups' && n < 60) { const u = G.upgrades().ready[0], c = u && upCards.get(u.key); if (!c || G.wallet().res < u.cost) break; if (!takeUpgrade(c, mid(c), true)) break; n++; await new Promise(f => setTimeout(f, Math.max(60, 190 - n * 14))); } sweeping = false; if (!n) sfx.deny(); else if (n > 1) { banner(`${n} upgrades!`, 'All bought', '#5fe08a'); stage.flash(.2); } refresh(true); }
function drawUps(first) {
  const U = G.upgrades(), box = $('#upnext'); if (!box) return; const list = $('#list'), show = U.ready.slice(0, 40), keys = new Set(show.map(u => u.key)), sys = G.sysOf(), res = G.wallet().res; text($('#ucount'), `${U.owned} of ${U.total} owned in ${SYSTEMS[sys].name}`);
  for (const [k, c] of upCards) if (!keys.has(k)) { c.remove(); upCards.delete(k); }
  let at = list.firstElementChild; for (const u of show) { let c = upCards.get(u.key); if (!c) { c = upCard(u); upCards.set(u.key, c); if (!first) c.animate([{transform: 'translateY(16px) scale(.92)', opacity: 0}, {transform: 'none', opacity: 1}], {duration: 260, easing: 'ease-out'}); } c.u = u; while (at?.classList.contains('up') && upCards.get(at.u.key) !== at) at = at.nextElementSibling; if (at === c) at = at.nextElementSibling; else list.insertBefore(c, at); setPrice(c, {cost: u.cost, ok: res >= u.cost}, sys, 'Buy'); }
  const can = U.ready.filter(u => u.cost <= res).length, b = $('#sweep'); if (b) { b.disabled = !can && !sweeping; text(b, can ? `Buy all (${can})` : 'Buy all'); }
  const near = U.next.slice(0, 4), h = (show.length ? '' : '<div class="note">No upgrades ready right now. Each machine and tool unlocks more as you own more of it.</div>') + (near.length ? '<h3 class="sect">Coming up</h3>' + near.map(u => `<div class="soon" style="--u:${u.color}"><img src="${u.world ? '' : photo(u.m, u.w && {C: u.w.C, A: u.w.A})}" alt="" ${u.world ? 'hidden' : ''}><span><b>${u.name}</b>${u.need}<span class="bar"><i style="--k:${clamp(u.near).toFixed(2)}"></i></span></span></div>`).join('') : ''); if (box.dataset.h !== h) { box.dataset.h = h; box.innerHTML = h; }
}
const eta = cost => { const left = cost - G.wallet().res, r = R.rate[G.sysOf()]; return left <= 0 ? '' : r > 0 && left / r < 86400 ? fmtTime(left / r) : ''; };
function setPrice(c, q, sys, label) { const box = c.querySelector('.price'), res = G.wallet(sys).res; c.classList.toggle('can', !!q.ok); c.classList.toggle('maxed', !!q.maxed); if (q.maxed) { box.children[0].innerHTML = 'Max'; text(box.children[1], ''); return; } const h = money(q.cost, sys); if (box.dataset.h !== h) { box.dataset.h = h; box.children[0].innerHTML = h; } text(box.children[1], q.ok ? label : eta(q.cost) || label); box.style.setProperty('--k', clamp(res / q.cost).toFixed(3)); }
let lastRefresh = 0;
function refresh(now) {
  const t = performance.now(); if (!now && t - lastRefresh < 140) return; lastRefresh = t; const w = world(), sys = w.sys, k = G.wallet(); let bestC = null, bestV = 0;
  $('#modes').querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === S.buy));
  for (const x of cards) { const c = x.c;
    if (x.kind === 'm') { const n = save().m[x.i], q = G.quote(w, x.i), hid = !n && x.i > 0 && !save().m[x.i - 1] && k.run < x.m.cost * .4; c.hidden_ = hid; c.classList.toggle('hid', hid); c.hidden = hid && x.i > 1 && cards[x.i - 2]?.c.hidden_; text(c.querySelector('h3'), hid ? 'Undiscovered' : x.m.name); const own = c.querySelector('.own'); own.hidden = !n; text(own, String(n));
      const each = R.machine[w.id + x.i], ml = c.querySelector('.mile'); ml.hidden = !n; text(c.querySelector('p'), hid ? 'Keep building to reveal this' : n ? `Making ${fmt(each * n)}/s` : `${x.m.desc}. +${fmt(each)}/s`); if (n) { const a = G.prevMile(n), b = G.nextMile(n); text(ml.children[0], `${n}/${b}`); ml.children[1].firstElementChild.style.setProperty('--k', (n - a) / (b - a)); ml.classList.toggle('near', (n - a) / (b - a) >= .8); }
      setPrice(c, hid ? {...q, ok: false} : q, sys, `Buy ${q.n}`); if (!hid) { const one = G.machineCost(w, x.i), v = each / one; if (v > bestV) { bestV = v; bestC = c; } } }
    if (x.kind === 't') { const n = k.tools[x.t.id] || 0, q = G.toolQuote(x.t), i = TOOLS.indexOf(x.t), hid = !n && i > 1 && k.run < x.t.c * .3; c.hidden_ = hid; c.classList.toggle('hid', hid); c.hidden = hid && i > 1 && cards[i - 2]?.c.hidden_; text(c.querySelector('h3'), hid ? 'Undiscovered' : x.t.name); const own = c.querySelector('.own'); own.hidden = !n; text(own, String(n)); text(c.querySelector('p'), hid ? 'Keep mining to reveal this' : x.t.add ? `+${fmt(x.t.add)} base tap power each` : x.t.share ? `Taps also earn ${n + (n < x.t.max ? 1 : 0)}% of your income per second` : `Tap power ×1.5 each (${n}/${x.t.max})`); setPrice(c, hid ? {...q, ok: false} : q, sys, `Buy ${q.n}`); }
    if (x.kind === 's') { const cost = G.stationCost(w); setPrice(c, {cost, ok: k.res >= cost}, sys, 'Build'); }
    if (x.kind === 'x') { const n = save().st[x.m.id], cost = G.stationCost(w, x.m), max = n >= x.m.max; text(c.querySelector('p'), n ? x.m.text(n) : 'Not installed. Adds ' + x.m.text(1).replace(/^\+/, '')); const ml = c.querySelector('.mile'); text(ml.children[0], `${n}/${x.m.max}`); ml.children[1].firstElementChild.style.setProperty('--k', n / x.m.max); setPrice(c, {cost, ok: k.res >= cost && !max, maxed: max}, sys, n ? 'Upgrade' : 'Install'); }
    if (x.kind === 'l') { const own = G.lookOwned(w, x.k, x.n), on = save().look[x.k] === x.n, cost = G.lookCost(w, x.k, x.n); c.classList.toggle('on', on); c.classList.toggle('can', !own && k.res >= cost); const h = on ? 'Wearing' : own ? 'Owned' : money(cost, sys); const sm = c.querySelector('small'); if (sm.dataset.h !== h) { sm.dataset.h = h; sm.innerHTML = h; } }
  }
  if (tab === 'ups') drawUps();
  if (tab === 'machines') for (const x of cards) x.c.classList.toggle('best', x.c === bestC && save().m.reduce((a, b) => a + b, 0) > 5);
  const wr = $('#wrate'); if (wr) text(wr, tab === 'machines' ? `${fmt(R.world[w.id])}/s from this world` : `${fmt(G.tapPower())} per tap`);
  const dots = {machines: w.machines.some((m, i) => G.quote(w, i, '1').ok), tools: TOOLS.some(t => { const q = G.toolQuote(t); return q.ok && !q.maxed; }), station: save().st ? STATION.some(m => save().st[m.id] < m.max && G.stationCost(w, m) <= k.res) : G.stationCost(w) <= k.res, ups: G.upgrades().ready[0]?.cost <= k.res, looks: false};
  document.querySelectorAll('.tab').forEach(b => { let d = b.querySelector('.dot'); const want = dots[b.dataset.id] && b.dataset.id !== tab; if (want && !d) el('<i class="dot"></i>', b); else if (!want && d) d.remove(); });
  hud();
}

// ───────── HUD
function hud() {
  const w = world(), sys = w.sys; text($('#rate'), '+' + fmt(R.rate[sys])); text($('#lvl'), String(S.level)); $('#xpArc').style.strokeDasharray = `${clamp(S.xp / G.xpNeed()) * 100} 100`; text($('#xpText'), `+${Math.round((S.level - 1) * G.levelRate() * 100)}% to everything`);
  S.goals.forEach((g, i) => { const n = $('#goals').children[i]; if (!n) return; const p = Math.min(g.n, G.goalProgress(g)), done = G.goalDone(g); if (done && !n.classList.contains('done')) { n.classList.add('done'); sfx.goal(); n.querySelector('span').textContent = g.text; } text(n.querySelector('.p'), done ? 'Claim' : `${fmt(p)}/${fmt(g.n)}`); n.querySelector('.bar i').style.setProperty('--k', p / g.n); });
  const nx = $('#next'), target = nextTarget(sys); if (nx && target) { text(nx.querySelector('.a'), target.name); text(nx.querySelector('.b'), Math.floor(target.k * 100) + '%'); nx.querySelector('i').style.setProperty('--k', target.k); } if (nx) nx.hidden = !target;
  const b = $('#buffs'), defs = {over: ['Overdrive', '#ff5a2c', () => `taps ×${G.overMult()}`], rush: ['Gold rush', '#c98300', () => `everything ×${G.rushMult()}`], hammer: ['Giant hammer', '#8a45e0', () => `taps ×${G.hammerMult()}`], eclipse: ['Eclipse', '#3a2a7a', () => 'everything ×25']}; for (const k in defs) { let n = b.querySelector('[data-k=' + k + ']'); const left = G.buffLeft(k); if (left > 0) { if (!n) n = el(`<div class="buff" data-k="${k}" style="--c:${defs[k][1]}"><span>${defs[k][0]}</span><span>${defs[k][2]()}</span></div>`, b); n.style.setProperty('--k', clamp(left / R.buffs[k].len)); } else n?.remove(); }
  let slow = b.querySelector('.fast'); if (G.rhythmState(performance.now()) === 'machine') { if (!slow) el(`<div class="buff fast"><span>Autoclicker spotted</span><span>taps pay ${+(G.BOT_PAY * 100).toFixed(4)}%</span></div>`, b); } else slow?.remove();
}
const logk = (a, b) => clamp(a < 1 ? 0 : Math.log10(a) / Math.log10(b));
function nextTarget(sys) {
  const run = S.sys[sys].run, w = sysWorlds(sys).find(x => !G.isOpen(x.id)); if (sys === 'ignis' && !S.gal.n && !G.starGain() && (!w || G.worldAt(w) > G.GALAXY_AT)) return {name: 'Your first galaxy', k: logk(run, G.GALAXY_AT)}; if (w) return {name: `Next world: ${w.name}`, k: logk(run, G.worldAt(w))};
  return null;
}
function drawPlate() { const w = world(); $('#plate').innerHTML = `<h1>${w.name}</h1><p>${w.kind} · ${w.perk.label}</p><div id="next"><div><span class="a"></span><span class="b"></span></div><span class="bar"><i></i></span></div>`; hud(); }
function drawGoals() { const box = $('#goals'); box.innerHTML = ''; S.goals.forEach((g, i) => { const n = el(`<button class="goal" style="animation-delay:${i * 70}ms"><div><span>${g.text}</span><span class="p"></span></div>${g.hint ? `<small>${g.hint}</small>` : ''}<span class="bar"><i></i></span></button>`, box); n.onclick = () => { wake(); const at = mid(n), r = G.claimGoal(S.goals.indexOf(g)); if (!r) return; sfx.level(); coins(at, {...mid($('#cur')), wallet: 1}, 9); pop(at.x + 40, at.y, '+' + fmt(r.n), 'big', 1200); if (r.capsule) banner('Capsule earned', 'Every tenth goal gives one'); drawGoals(); drawDock(); refresh(true); }; }); hud(); }
const DOCK = [['map', 'Map', 'map', () => openMap()], ['relics', 'Relics', 'pod', () => relicBox()], ['galaxy', 'Galaxy', 'galaxy', () => openGalaxy()], ['cup', 'Trophies', 'cup', () => trophyBox()], ['set', 'Settings', 'set', () => settingsBox()]];
const newWorlds = new Set();
function drawDock() { const d = $('#dock'); if (!d.children.length) for (const [id, n, i, f] of DOCK) { const b = el(`<button class="dockb" data-id="${id}" aria-label="${n}">${icon(i)}<span>${n}</span></button>`, d); b.onclick = () => { wake(); sfx.click(); f(); }; } const bad = {map: newWorlds.size, relics: G.g('vault') ? S.caps : 0, galaxy: G.nodesReady().length}; for (const b of d.children) { const n = bad[b.dataset.id] || 0; let x = b.querySelector('.badge'); if (n && !x) x = el('<b class="badge"></b>', b); if (!n && x) x.remove(); else if (x) text(x, String(n)); const gain = G.starGain(); b.classList.toggle('hot', b.dataset.id === 'relics' && S.caps > 0 && G.g('vault') || b.dataset.id === 'galaxy' && gain > 0 && gain >= Math.max(6, S.gal.stars * .35)); } }
$('#level').onclick = () => { sfx.click(); trophyBox(); };

// ───────── modals
let closer = null; function open(html, width = 520, bare = false) { stopHold(); const m = $('#modal'), was = document.activeElement; m.hidden = false; m.innerHTML = ''; const b = el(bare ? `<div>${html}</div>` : `<div class="box" role="dialog" aria-modal="true" style="--bw:${width}px"><button class="x" aria-label="Close">${icon('x')}</button>${html}</div>`, m); b.querySelector('.x')?.addEventListener('click', () => { sfx.click(); close(); }); closer = () => { m.hidden = true; m.innerHTML = ''; closer = null; was?.focus?.({preventScroll: true}); drawDock(); refresh(true); }; (b.querySelector('.cta') || b.querySelector('.x'))?.focus({preventScroll: true}); return b; } const close = () => closer?.();
$('#modal').addEventListener('pointerdown', e => { if (e.target.id === 'modal' && e.target.querySelector('.box')) close(); });

const POD = 'h .4 @0,.62,0 R; c .4 .4 .14 10 @0,.56,0 G; c .4 .4 .3 10 @0,.34,0 W; h .4 @0,.2,0 r180,0,0 W; t .4 .04 @0,.56,0 r90,0,0 K; s .1 @0,.56,.4 B!; k .1 .24 4 @.42,.2,0 r0,0,-130 ^3 R';
// Three saved loadouts on pedestals, the capsule pod beside them, and every relic sorted by the shelf it comes from.
function relicBox() {
  if (!G.g('vault')) {
    const b = open(`<div class="shut"><img src="${photo(NODE.vault.m, {C: NODE.vault.C, A: NODE.vault.A})}" alt=""><h2>The Reliquary is closed</h2><p>Light it in your Galaxy to open capsules and wear the relics inside.</p>${S.caps ? `<p class="wait"><img src="${photo(POD)}" alt=""><b>${S.caps}</b> ${S.caps === 1 ? 'capsule is' : 'capsules are'} waiting for you</p>` : ''}<button class="cta">See it in the Galaxy</button></div>`, 460);
    b.querySelector('.cta').onclick = () => { close(); if (stage.st.mode === 'map') leaveMap(); openGalaxy(); }; return;
  }
  const b = open(`<div class="rhead"><div><h2>Relics</h2><p>Only the relics in your loadout work.</p></div><div class="seg loads"></div></div><div class="rtop"><div class="case"><div class="slots"></div><p class="tip" aria-live="polite"></p></div><button class="pod"></button></div><div class="shelves"></div>`, 1060);
  const pod = b.querySelector('.pod'), box = b.querySelector('.slots'), tip = b.querySelector('.tip'), shelves = b.querySelector('.shelves'); let k = 0, busy = false, held = null, drag = null, seen = new Set();
  const say = (t = '') => { const n = G.slots(), on = G.loadout().length, next = ['slot3', 'slot4', 'slot5', 'jewels'].find(id => !G.g(id)); tip.textContent = t || (on < n ? `${n - on} empty ${n - on === 1 ? 'slot' : 'slots'}. Pick a relic below to fill ${n - on === 1 ? 'it' : 'one'}.` : next ? `Light ${NODE[next].name} in your Galaxy for more room.` : 'Every pedestal is yours.'); };
  const change = (ok, id) => { if (ok) { held = null; id ? sfx.star(['epic', 'legend', 'mythic'].includes(RELIC[id].r) ? 2 : 1, G.loadout().length) : sfx.click(); persist(); draw(id); refresh(true); } else { sfx.deny(); draw(); } };
  function draw(fresh) {
    const L = G.loadout(), n = G.slots();
    b.querySelector('.loads').innerHTML = [0, 1, 2].map(i => `<button data-load="${i}" class="${i === S.load ? 'on' : ''}">Loadout ${i + 1}</button>`).join('');
    box.innerHTML = Array.from({length: 7}, (_, i) => { const r = RELIC[L[i]]; if (i >= n) return `<div class="slot shut" title="Light more pedestals in your Galaxy">${icon('lock')}</div>`; if (!r) return `<button class="slot empty" data-slot="${i}" aria-label="Empty slot"><i>+</i></button>`; return `<button class="slot full ${r.id === fresh ? 'fresh' : ''}" draggable="true" data-slot="${i}" data-id="${r.id}" style="--c:${RARITY[r.r].color}" aria-label="${r.name}. ${EFFECT[r.k](G.relicValue(r))}"><img src="${photo(r.m)}" alt="" draggable="false"><b>${r.name}</b><small>${EFFECT[r.k](G.relicValue(r))}${r.cut ? cutText(r) : ''}</small></button>`; }).join('');
    box.classList.toggle('pick', !!held); const top = b.scrollTop;
    shelves.innerHTML = SHELVES.map((h, p) => {
      const all = RELICS.filter(r => r.p === p), got = all.filter(r => S.relics[r.id]).length, open = G.shelfOpen(p);
      if (!open && !got) return `<section class="shelf dark"><h3>${icon('lock')} ${h.name}</h3><p>${all.length} ${p === 3 ? 'Mythic relics' : 'more relics'}. Light ${NODE[h.star].name} in your Galaxy to find them.</p></section>`;
      return `<section class="shelf"><h3>${h.name} <small>${got}/${all.length}</small></h3><div class="grid">${all.map(r => { const lv = S.relics[r.id] || 0, on = L.includes(r.id); return lv ? `<button class="rel ${on ? 'on' : ''} ${held === r.id ? 'held' : ''} ${seen.has(r.id) ? 'new' : ''}" draggable="true" data-id="${r.id}" style="--c:${RARITY[r.r].color}" aria-pressed="${on}"><img src="${photo(r.m)}" alt="" draggable="false"><span><b>${r.name}</b><small>${EFFECT[r.k](G.relicValue(r))}${r.cut ? cutText(r) : ''}</small><em style="--k:${lv / RELIC_MAX}">${lv >= RELIC_MAX ? 'Max level' : 'Level ' + lv}</em></span></button>` : `<div class="rel no"><img src="${photo(r.m)}" alt=""><span><b>???</b><small style="color:${RARITY[r.r].color}">${RARITY[r.r].name}</small></span></div>`; }).join('')}</div></section>`; }).join('');
    b.scrollTop = top; say(held ? `Your loadout is full. Pick a relic above to swap for ${RELIC[held].name}.` : '');
  }
  b.addEventListener('click', e => {
    const t = e.target.closest('button'); if (!t || t.classList.contains('pod')) return;
    if (t.dataset.load) { G.pickLoad(+t.dataset.load); held = null; sfx.click(); persist(); draw(); refresh(true); return; }
    if (t.dataset.slot) { if (held) return change(G.equip(held, +t.dataset.slot), held); if (t.dataset.id) change(G.unequip(t.dataset.id)); return; }
    const id = t.dataset.id; if (!id) return; seen.delete(id); if (G.loadout().includes(id)) return change(G.unequip(id)); if (G.loadout().length < G.slots()) return change(G.equip(id), id); held = held === id ? null : id; sfx.click(); draw(); });
  b.addEventListener('dragstart', e => { drag = e.target.closest?.('[data-id]')?.dataset.id; if (drag) e.dataTransfer.setData('text/plain', drag); }); b.addEventListener('dragover', e => { if (drag && e.target.closest('.case,.shelves')) e.preventDefault(); });
  b.addEventListener('drop', e => { if (!drag) return; e.preventDefault(); const s = e.target.closest('[data-slot]'), id = drag; drag = null; if (s) change(G.equip(id, +s.dataset.slot), id); else if (G.loadout().includes(id) && e.target.closest('.shelves')) change(G.unequip(id)); }); b.addEventListener('dragend', () => { drag = null; });
  const idle = () => { k = 0; busy = false; pod.innerHTML = S.caps ? `<i class="rays"></i><div><img class="cap" src="${photo(POD)}" alt=""><p>Tap to crack it open · ${S.caps} left</p></div>` : `<div><img src="${photo(POD)}" alt="" style="filter:brightness(0) opacity(.3)"><p>No capsules right now. Level up or finish goals to earn one.</p></div>`; };
  pod.onclick = () => {
    if (busy) return; if (pod.dataset.done) { delete pod.dataset.done; sfx.click(); return idle(); } if (!S.caps) return; k++; if (k < 3) { const c = pod.querySelector('.cap'); c.className = 'cap'; void c.offsetWidth; c.className = 'cap s' + k; sfx.shake(k); return; }
    busy = true; const got = G.openCapsule(), ranks = Object.keys(RARITY), top = got.reduce((a, x) => x.relic && (!a || ranks.indexOf(x.relic.r) > ranks.indexOf(a.r)) ? x.relic : a, null); sfx.reveal(top?.r === 'mythic' ? 'legend' : top?.r || 'rare'); got.forEach(x => { if (x.isNew) seen.add(x.relic.id); });
    pod.innerHTML = `<i class="rays" style="--c:${RARITY[top?.r || 'rare'].color};opacity:${!top || top.r === 'common' ? .3 : .75}"></i><div class="got n${got.length}">${got.map(x => x.relic ? `<div style="--c:${RARITY[x.relic.r].color}"><img class="get" src="${photo(x.relic.m)}" alt=""><p class="tier">${RARITY[x.relic.r].name}${x.isNew ? ' · New' : ` · Level ${x.level}`}</p><h3>${x.relic.name}</h3><p>${EFFECT[x.relic.k](G.relicValue(x.relic))}${x.relic.cut ? cutText(x.relic) : ''}</p></div>` : `<div><h3>+${fmt(x.dust)} Stardust</h3><p>Nothing left to find on your shelves.</p></div>`).join('')}</div><i class="white"></i>`;
    if (got.some(x => x.worn)) refresh(true); draw(got.find(x => x.worn)?.relic.id); persist(); pod.dataset.done = 1; setTimeout(() => { busy = false; }, 380); };
  idle(); draw();
}
const cutText = r => r.cut === 'click' ? ', but taps hit half as hard' : ', but machines make half';
function trophyBox() {
  const s = G.trophyStats(), got = new Set(S.trophies), order = [...TROPHIES].sort((a, b) => got.has(b.id) - got.has(a.id) || b.prog(s) - a.prog(s)); open(`<h2>Trophies</h2><p>${got.size} of ${TROPHIES.length} earned. Each adds +${G.trophyRate() * 100}% to everything.</p><div class="tro">${order.map(t => `<div class="tr ${got.has(t.id) ? 'got' : ''}">${icon('cup')}<b>${t.name}</b><span>${t.desc}</span>${got.has(t.id) ? '' : `<span class="bar"><i style="--k:${clamp(t.prog(s))}"></i></span>`}</div>`).join('')}</div>`, 780);
}
function settingsBox() {
  const seg = (k, opts) => `<span class="seg" data-k="${k}">${opts.map(([v, n]) => `<button data-v="${v}" class="${String(S.set[k]) === v ? 'on' : ''}">${n}</button>`).join('')}</span>`, b = open(`<h2>Settings</h2><div class="set"><label>Sound effects<input type="range" min="0" max="1" step=".05" value="${S.set.sfx}" data-r="sfx"></label><label>Music<input type="range" min="0" max="1" step=".05" value="${S.set.music}" data-r="music"></label><div class="ln">Screen shake${seg('shake', [['true', 'On'], ['false', 'Off']])}</div><div class="ln">Tap numbers${seg('numbers', [['true', 'On'], ['false', 'Off']])}</div><div class="ln">Graphics${seg('quality', [['auto', 'Auto'], ['high', 'High'], ['low', 'Fast']])}</div></div><textarea aria-label="Save code" spellcheck="false" placeholder="Paste a save code here, then choose Load."></textarea><div class="row" style="margin-top:12px"><button class="cta quiet" data-a="copy">Copy save</button><button class="cta quiet" data-a="load">Load</button><span class="grow"></span><button class="cta quiet" data-a="wipe">Start over</button></div><p id="setmsg" style="min-height:22px"></p>`, 580), msg = m => text(b.querySelector('#setmsg'), m); let sure = false;
  b.querySelectorAll('input').forEach(i => { i.oninput = () => { S.set[i.dataset.r] = +i.value; wake(); setVolume(S.set); if (i.dataset.r === 'sfx') sfx.click(); }; });
  b.addEventListener('click', e => { const t = e.target, k = t.parentElement?.dataset?.k; if (k) { const v = t.dataset.v; S.set[k] = v === 'true' ? true : v === 'false' ? false : v; t.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === t)); sfx.click(); stage.st.shakeOn = S.set.shake; if (k === 'quality') { slowFrames = 0; stage.setLow(v === 'low' || v === 'auto' && weak); if (stage.st.mode === 'world') enterWorld(); } }
    const a = t.dataset?.a, box = b.querySelector('textarea'); if (testing && (a === 'copy' || a === 'load' || a === 'wipe')) { msg('Test mode is on. Refresh the page to use your real save.'); sfx.deny(); return; } if (a === 'copy') { box.value = 'SF2.' + btoa(unescape(encodeURIComponent(G.serialize()))); box.select(); navigator.clipboard?.writeText(box.value).then(() => msg('Save copied to your clipboard.'), () => msg('Press Ctrl+C to copy your save.')); }
    if (a === 'load') { try { const d = JSON.parse(decodeURIComponent(escape(atob(box.value.trim().replace(/^SF2\./, ''))))); if (d.v !== 1 || !d.worlds) throw 0; frozen = true; localStorage.setItem(G.KEY, JSON.stringify(d)); location.reload(); } catch { frozen = false; msg('That save code is incomplete. Copy all of it and try again.'); sfx.deny(); } }
    if (a === 'wipe') { if (!sure) { sure = true; t.textContent = 'Erase everything?'; t.classList.add('red'); t.classList.remove('quiet'); msg('This erases all progress in Stellar Forge 2. Copy your save first if you might want it back.'); } else { G.reset(); persist(); location.reload(); } } });
}
// ───────── the Galaxy: everything starts over, and the Starlight you earn lights a permanent tree
let gx = null; const starIcon = () => icon('star'), inGalaxy = () => stage.st.mode === 'gal', nodeState = n => G.nodeOwned(n) ? 4 : G.nodeOpen(n) ? (G.nodeCost(n) <= G.freeStars() ? 3 : 2) : n.need.some(id => G.g(id) || G.nodeOpen(NODE[id])) ? 1 : 0;
function openGalaxy(birth = 0) { const go = () => showGalaxy(birth); if (birth) go(); else { sfx.warp(); stage.warp(go, {tint: '#b48cff'}); } }
function leaveGalaxy() { $('#gx')?.remove(); gx = null; document.body.classList.remove('ingx'); $('#labels').innerHTML = ''; labels = {}; }
function showGalaxy(birth) {
  $('#labels').innerHTML = ''; labels = {}; $('#mapbar').hidden = true; $('#mapfoot')?.remove(); document.body.classList.add('ingx'); away(true); fitGalaxy(); stage.showGalaxy(nodeState, !!birth);
  $('#gx')?.remove(); gx = {pick: null, hover: null, shown: birth ? G.freeStars() - birth : G.freeStars(), fresh: birth, sure: false, lab: {}};
  gx.box = el(`<div id="gx" class="${birth ? 'birth' : ''}"><div class="gtop"><small>${S.gal.n ? 'Galaxy ' + (S.gal.n + 1) : 'Your first galaxy'}</small><div class="gsum">${starIcon()}<b id="gfree">0</b><span>Starlight</span></div><em id="gmult"></em></div><div class="garms"></div><div class="gside"><div class="card" id="gcard"></div><div class="card" id="gnew"></div></div><div class="gfoot"><button class="cta quiet" data-a="whole">Whole galaxy</button><button class="cta ${birth ? 'gold' : ''}" data-a="back">${birth ? 'Begin on Homeworld' : 'Return to ' + world().name}</button></div></div>`, document.body);
  gx.box.querySelector('.garms').innerHTML = ARMS.map((a, i) => `<button data-arm="${i}" style="--c:${a.C}"><i></i><span><b>${a.name}</b>${a.about}</span><em></em></button>`).join('');
  gx.box.onclick = e => { const b = e.target.closest('button'); if (!b) return; wake(); const a = b.dataset.a; if (b.dataset.arm) { sfx.click(); stage.gal.armView(+b.dataset.arm); } if (a === 'whole') { sfx.click(); stage.gal.whole(); } if (a === 'back') travel(S.cur); if (a === 'buy') lightStar(gx.pick); if (a === 'aspect' && G.setAspect(gx.pick.id)) { sfx.star(1); stage.gal.node(gx.pick.id).bump = 1; drawGalaxy(); persist(); } if (a === 'toggle') { S.gal.off[gx.pick.id] = !S.gal.off[gx.pick.id]; sfx.click(); drawGalaxy(); } if (a === 'go') { if (!gx.sure) { gx.sure = true; sfx.click(); drawGalaxy(); } else doGalaxy(); } if (a === 'no') { gx.sure = false; sfx.click(); drawGalaxy(); } };
  drawGalaxy(); if (birth) { setTimeout(() => { sfx.level(); banner(`+${fmt(birth)} Starlight`, `Galaxy ${S.gal.n + 1} is yours to shape`, '#ffe08a'); }, 2300); }
}
const fitGalaxy = () => { const wide = innerWidth > 780; stage.st.galSide = wide ? 350 + 236 : 0; stage.layout(wide ? 350 - 236 : 0, wide ? 0 : innerHeight * .2); };
const nodeWhere = n => n.arm >= 0 ? ARMS[n.arm].name : n.aspect ? 'Aspect: one shines at a time' : n.bridge ? 'Bridge between two arms' : n.grow ? 'Never runs out' : 'The core';
function drawGalaxy() {
  if (!gx) return; const n = gx.hover || gx.pick, b = gx.box, card = b.querySelector('#gcard'), free = G.freeStars();
  b.querySelectorAll('.garms button').forEach((x, i) => { const k = G.armCount(i); text(x.querySelector('em'), `${k}/10`); x.classList.toggle('full', k >= 10); x.style.setProperty('--k', k / 10); });
  text(b.querySelector('#gmult'), `All output ${mult(G.starMult())} from ${fmt(S.gal.stars)} earned in total`);
  if (!n) card.innerHTML = `<h3>${S.gal.stars ? 'Light a star' : 'The Galaxy'}</h3><p>${S.gal.stars && !G.g('first') ? 'Start with First Light, the star in the middle. It opens the way to all seven arms.' : S.gal.stars ? 'Pick any star to see what it does. Finish all ten stars of an arm and everything you make doubles.' : 'Every star here is a permanent upgrade. Look around as much as you like: you need Starlight to light them.'}</p><p class="keys">Drag to move · Scroll to zoom · Right-drag to turn</p>`;
  else {
    const s = nodeState(n), c = G.nodeCost(n), lvl = G.g(n.id), secret = !s, missing = n.need.filter(id => !G.g(id)).map(id => NODE[id].name), shining = S.gal.aspect === n.id;
    const act = secret ? '' : s === 4 ? (n.aspect ? `<button class="cta ${shining ? 'quiet' : 'gold'}" data-a="aspect" ${shining ? 'disabled' : ''}>${shining ? 'Shining now' : 'Let it shine'}</button>` : n.id === 'builder' || n.id === 'inventor' ? `<button class="cta quiet" data-a="toggle">Turn ${S.gal.off[n.id] ? 'on' : 'off'}</button>` : '') : `<button class="cta gold" data-a="buy" ${s === 3 ? '' : 'disabled'}>${starIcon()} ${fmt(c)}</button>`;
    const h = `<div class="ghead" style="--c:${n.C}"><img src="${secret ? '' : photo(n.m, {C: n.C, A: n.A})}" ${secret ? 'hidden' : ''} class="${s === 1 ? 'dim' : ''}" alt=""><span><small>${nodeWhere(n)}</small><h3>${secret ? 'Distant star' : n.name}</h3></span></div><p>${secret ? 'Too far away to make out. Light the stars that lead here.' : n.text}</p>${lvl && n.grow ? `<p><b>Lit ${lvl} times.</b></p>` : s === 4 ? '<p class="lit">Lit forever</p>' : s === 1 ? `<p><b>Needs ${missing.join(' and ')}</b></p>` : s === 2 ? `<p>${fmt(c - free)} more Starlight needed</p>` : ''}${act}`;
    if (card.dataset.h !== h) { card.dataset.h = h; card.innerHTML = h; } card.classList.toggle('peek', gx.hover && gx.hover !== gx.pick); }
  if (!n) card.dataset.h = ''; drawNew();
}
function drawNew() {
  if (!gx) return; const c = gx.box.querySelector('#gnew'), gain = G.starGain(), run = S.sys.ignis.run, first = !S.gal.life; let h;
  if (gx.fresh) h = `<h3>Before you begin</h3><p>Spend your Starlight, or save it for something bigger. You can come back to this tree whenever you like.</p>`;
  else if (gx.sure) h = `<h3>Collapse everything?</h3><p>You lose Stardust, machines, tools, upgrades and discovered worlds in every system. You keep your stars, Starlight, relics, trophies, looks and forge level.</p><div class="row"><button class="cta quiet" data-a="no">Not yet</button><button class="cta red grow" data-a="go">Collapse</button></div>`;
  else h = `<h3>Begin a new galaxy</h3>${gain ? `<span class="sparkn">+${fmt(gain)} ${starIcon()}</span><p>Output bonus ${mult(G.starMult())} → ${mult(G.starMult(S.gal.stars + gain))}. Next Starlight at ${fmt(G.starNext())} Stardust.</p>` : `<p>${first ? `Earn ${fmt(G.GALAXY_AT)} Stardust to collapse it all into Starlight, which lights the stars here. Each one also adds ${G.starRate() * 100}% output forever.` : `Next Starlight at ${fmt(G.starNext())} Stardust. Every world you discover adds 5% more.`}</p><span class="bar"><i style="--k:${logk(run, G.starNext()).toFixed(3)}"></i></span>`}<button class="cta ${gain ? '' : 'quiet'}" data-a="go" ${gain ? '' : 'disabled'}>New galaxy</button>`;
  if (c.dataset.h !== h) { c.dataset.h = h; c.innerHTML = h; }
}
cb.hoverStar = n => { if (!gx) return; gx.hover = n; if (n) sfx.hover(); drawGalaxy(); };
cb.star = n => { if (!gx) return; wake(); if (!n) { gx.pick = stage.gal.v.pick = null; drawGalaxy(); return; } if (gx.pick === n && nodeState(n) === 3) return lightStar(n); gx.pick = stage.gal.v.pick = n; sfx.click(); stage.gal.focus(n, stage.gal.v.far * .62); drawGalaxy(); };
function lightStar(n) {
  if (!n) return; const r = G.buyNode(n); if (!r) { sfx.deny(); const x = gx.box.querySelector('#gcard'); x.classList.remove('no'); void x.offsetWidth; x.classList.add('no'); return; }
  const at = stage.gal.screen(n, innerWidth, innerHeight), big = n.cap || r.done; coins(mid($('#gfree')), at, Math.min(14, 5 + Math.round(Math.log2(r.cost + 1))), 'star'); stage.st.stage = G.starStage();
  setTimeout(() => { if (!gx) return; stage.gal.bought(n.id, !!r.done); sfx.star(big ? 3 : n.arm < 0 ? 2 : 1, G.armCount(Math.max(0, n.arm))); if (big) stage.flash(.35); pop(at.x, at.y - 40, n.grow ? `×1.6 again!` : 'Lit!', 'big', 1100); if (r.done) banner(`${r.done.name} is complete`, 'Everything you make ×2, forever', r.done.C); else if (n.cap || n.arm === -1 || n.id === 'over') banner(n.name, n.text, n.C); drawGalaxy(); }, 420);
  drawGalaxy(); drawGoals(); persist();
}
function galaxyLabels(dt) {
  if (!gx || !stage.gal) return; const free = G.freeStars(); gx.shown += (free - gx.shown) * Math.min(1, dt * (gx.fresh && stage.gal.v.birth < 1 ? .6 : 7)); if (Math.abs(free - gx.shown) < .5) gx.shown = free; text($('#gfree'), fmt(Math.round(gx.shown)));
  const L = stage.gal.labels(innerWidth, innerHeight), box = $('#labels'), seen = new Set(), W = innerWidth > 780 ? innerWidth - 350 : innerWidth;
  const put = (key, cls, html, x, y, on) => { seen.add(key); let n = gx.lab[key]; if (!n) n = gx.lab[key] = el('<div class="gl"></div>', box); if (n.dataset.h !== html) { n.dataset.h = html; n.innerHTML = html; } n.className = 'gl ' + cls; n.style.opacity = on ? 1 : 0; n.style.transform = `translate(${x}px,${y}px) translate(-50%,0)`; };
  for (const s of L.items) { const n = NODE[s.id], open = s.state === 2 || s.state === 3, name = s.hover || L.near && s.state > 1, on = L.show && !s.off && (open || name) && s.x < W - 20; put(s.id, s.state === 3 ? 'can' : '', `${name ? `<b>${s.state ? n.name : '???'}</b>` : ''}${open ? `<span>${starIcon()}${fmt(G.nodeCost(n))}</span>` : ''}`, s.x, s.y, on); }
  for (const a of L.arms) put('arm' + a.i, 'arm', `<b style="color:${ARMS[a.i].C}">${ARMS[a.i].name}</b>`, a.x, a.y - 12, L.show && !L.near && a.x < W - 60 && a.y < innerHeight - 110 && (a.x > 270 || a.y > 500));
  for (const k in gx.lab) if (!seen.has(k)) { gx.lab[k].remove(); delete gx.lab[k]; }
  if ((gx.t = (gx.t || 0) + dt) > .5) { gx.t = 0; drawNew(); const r = free + '|' + G.nodesReady().length; if (r !== gx.r) { gx.r = r; stage.gal.refresh(); drawGalaxy(); } }
}
async function doGalaxy() {
  if (!G.starGain() || stage.st.lock) return; close(); leaveGalaxy(); await stage.warp(() => { away(true); drawMap('ignis'); $('#labels').innerHTML = ''; labels = {}; $('#mapbar').hidden = true; $('#mapfoot')?.remove(); }); sfx.collapse();
  await stage.supernova(() => { const gain = G.newGalaxy(); newWorlds.clear(); pendingWorlds.length = 0; queue.length = 0; sfx.nova(); stage.st.stage = G.starStage(); showGalaxy(gain); persist(); }); drawGoals();
}
let needSync = 0; G.on('built', r => { if (r.w.id === S.cur) needSync = 1; }); G.on('invented', () => { needSync = 1; }); G.on('claimed', r => { if (r.capsule) banner('Capsule earned', 'Every tenth goal gives one'); sfx.coin(); drawGoals(); drawDock(); });
G.on('bang', n => { if (stage.st.mode !== 'world') return; sfx.nova(); stage.flash(.8); stage.shake(1); const p = stage.planetScreen(); stage.burstAt(p.x, p.y, ['#ffb13c', '#ffffff', '#ff5a2c'], 60, 4); pop(p.x, p.y, '+' + fmt(n), 'gold', 1800); banner('Big Bang!', '3 minutes of everything', '#ff8a4c'); });

const syncCounts = () => counts().forEach(([n, l], i) => stage.setCount(i, n, l, false));

// ───────── travelling
let labels = {}; const away = on => { document.body.classList.toggle('away', on); if (on) stage.setHud(innerWidth / 2, 60); fit(); };
function openMap(sys = G.sysOf(), instant = false, fresh) { const go = () => { away(true); drawMap(sys, fresh); }; if (instant) go(); else { sfx.warp(); stage.warp(go); } }
let mapSys = 'ignis';
function drawMap(sys = mapSys, fresh) {
  mapSys = sys; stage.showMap(sys, {open: G.isOpen, look: id => S.worlds[id].look, stage: G.starStage(), vigil: S.gates.vigil || S.gal.n > 0, ton: S.gates.ton || S.gates.vigil, fresh}); fit(); newWorlds.clear(); $('#labels').innerHTML = ''; labels = {};
  for (const w of sysWorlds(sys)) labels[w.id] = el(`<div class="lab ${G.isOpen(w.id) ? '' : 'shut'} ${w.id === S.cur ? 'here' : ''}">${G.isOpen(w.id) ? w.name : '???'}<small></small></div>`, $('#labels'));
  const gname = {vigil: 'Vigil', ton: 'Wormhole', ignis: 'Back to Ignis'}; for (const g of sys === 'ignis' ? ['vigil', 'ton'].filter(g => S.gates[g] || (g === 'vigil' ? S.gal.n > 0 : S.gates.vigil)) : ['ignis']) labels['g' + g] = el(`<div class="lab">${gname[g]}<small>${g === 'ignis' || S.gates[g] ? 'Tap to travel' : `Light ${NODE[GATES[g]].name}`}</small></div>`, $('#labels'));
  const bar = $('#mapbar'); bar.hidden = false; bar.innerHTML = Object.entries(SYSTEMS).filter(([id]) => id === 'ignis' || S.gates[id]).map(([id, s]) => `<button class="sysb ${id === sys ? 'on' : ''} ${id === 'ignis' || S.gates[id] ? '' : 'lock'}" data-id="${id}">${s.name}<small>${id === 'ignis' || S.gates[id] ? `${fmt(R.rate[id])} ${s.cur}/s` : 'Locked'}</small></button>`).join(''); bar.onclick = e => { const b = e.target.closest('.sysb'); if (b) cb.pick({kind: 'gate', id: b.dataset.id}); };
  $('#mapfoot')?.remove(); const f = el(`<div id="mapfoot"><span>${SYSTEMS[sys].blurb} Tap a world to land.</span><button class="cta">Return to ${world().name}</button></div>`, document.body); f.querySelector('button').onclick = () => travel(S.cur); document.activeElement?.blur?.();
}
cb.pick = h => { if (stage.st.lock) return; wake(); if (h.kind === 'world') { if (G.isOpen(h.id)) travel(h.id); else { sfx.deny(); const w = WORLD[h.id]; banner('Undiscovered', `Earn ${fmt(G.worldAt(w))} ${SYSTEMS[w.sys].cur} in total to find it`, '#cfc4ec'); } } if (h.kind === 'star' && h.id === 'ignis') { leaveMap(); openGalaxy(); }
  if (h.kind === 'gate') { if (h.id === mapSys) return; if (h.id !== 'ignis' && !S.gates[h.id]) { sfx.deny(); banner(h.id === 'vigil' ? 'Too far, for now' : 'The rift is unstable', `Light ${NODE[GATES[h.id]].name} in your Galaxy to open the way`, '#cfc4ec'); return; } sfx.warp(true); $('#labels').innerHTML = ''; $('#mapbar').hidden = true; $('#mapfoot')?.remove(); stage.warp(() => drawMap(h.id), {long: true, tint: h.id === 'vigil' ? '#ff9a5c' : h.id === 'ton' ? '#a87aff' : '#5cb0ff'}); } };
const leaveMap = () => { $('#labels').innerHTML = ''; labels = {}; $('#mapbar').hidden = true; $('#mapfoot')?.remove(); };
function travel(id, then) { sfx.warp(); stage.warp(() => { leaveGalaxy(); S.cur = id; newWorlds.delete(id); G.recalc(); $('#labels').innerHTML = ''; labels = {}; $('#mapbar').hidden = true; $('#mapfoot')?.remove(); away(false); enterWorld(); drawDock(); persist(); }).then(() => then?.()); }
function moveLabels() { for (const l of stage.mapLabels()) { const n = labels[l.gate ? 'g' + l.gate : l.id]; if (!n) continue; n.style.opacity = 1; n.style.transform = `translate(${l.x}px,${l.y}px) translate(-50%,0)`; if (!l.gate) { const w = WORLD[l.id]; text(n.lastElementChild, l.open ? (l.id === S.cur ? 'You are here · ' : '') + fmt(R.world[l.id]) + '/s' : Math.floor(logk(S.sys[w.sys].run, G.worldAt(w)) * 100) + '%'); } } }

// ───────── things the rules tell us about
const pendingWorlds = []; G.on('world', w => { newWorlds.add(w.id); pendingWorlds.push(w); drawDock(); });
G.on('gate', sys => { pendingWorlds.push({gate: sys}); }); G.on('level', l => { banner(`Forge level ${l}`, `+${G.levelRate() * 100}% to everything, and a capsule`); sfx.level(); drawDock(); });
G.on('over', () => { banner('Overdrive!', `Taps hit ×${G.overMult()}`, '#ff7a3c'); sfx.over(); stage.shake(1); stage.flash(.3); }); G.on('buffEnd', k => { if (k === 'over') sfx.cool(); }); G.on('trophy', t => toast(t.name, t.desc));
function worldPic(id) { const p = buildPlanet(id, S.worlds[id].look, {detail: 26, mini: true}); if (p.air) p.air.visible = false; const url = portrait(p.group); p.dispose(); return url; }
function announceWorld() {
  if (!pendingWorlds.length || !$('#modal').hidden || stage.st.lock || inGalaxy() || S.stats.time < 1) return; const w = pendingWorlds.shift(); if (w.gate) { const s = SYSTEMS[w.gate]; sfx.world(); const b = open(`<div class="found"><div class="k">The way is open, forever</div><h1>${s.name}</h1><p class="lead">${s.blurb} It runs on its own currency, ${s.cur}.</p><div class="row"><button class="cta gold">Open the map</button></div></div>`, 0, true); b.querySelector('.cta').onclick = () => { close(); openMap('ignis'); }; return; }
  if (S.gal.n > 0 && S.worlds[w.id].earned > 0) { banner(w.name, 'World rediscovered', w.C); sfx.goal(); return; }
  sfx.world(); const b = open(`<div class="found"><div class="k">New world discovered</div><img class="disc" src="${worldPic(w.id)}" alt="" style="--c:${w.C}"><h1>${w.name}</h1><p class="lead">${w.text}</p><div class="perk">${w.perk.label}${w.cross ? ` · Ignis ×${w.cross}` : ''}</div><div class="row"><button class="cta quiet" data-a="l">Later</button><button class="cta gold" data-a="g">Fly there</button></div></div>`, 0, true); b.querySelector('[data-a=g]').focus(); b.onclick = e => { const a = e.target.closest('[data-a]')?.dataset.a; if (!a) return; close(); if (a === 'g') travel(w.id); else sfx.click(); };
}
function welcome(o) { const b = open(`<h2>Welcome back</h2><p>Your machines kept going for ${fmtTime(o.secs)}${o.capped ? ', the longest they can run alone' : ''}.</p><div style="margin-top:14px">${Object.entries(o.got).map(([s, n]) => `<div class="stat"><span>${SYSTEMS[s].cur}</span><b data-n="${n}">0</b></div>`).join('')}</div><div class="row end"><button class="cta gold">Collect</button></div>`, 440), t0 = performance.now(), run = () => { const k = clamp((performance.now() - t0) / 1100); b.querySelectorAll('b').forEach(x => text(x, '+' + fmt(+x.dataset.n * (1 - (1 - k) ** 3)))); if (k < 1 && b.isConnected) requestAnimationFrame(run); }; run(); b.querySelector('.cta').onclick = e => { wake(); sfx.offline(); coins({x: e.clientX || innerWidth / 2, y: e.clientY || innerHeight / 2}, {...mid($('#cur')), wallet: 1}, 14); close(); }; }

// ───────── keyboard
addEventListener('keydown', e => { if (e.target.matches?.('textarea,input')) { if (e.key === 'Escape') close(); return; } if (e.key === 'Escape') { if (closer) close(); else if (inGalaxy()) { if (gx?.pick) cb.star(null); else if (!stage.st.lock) travel(S.cur); } else if (stage.st.mode === 'map') travel(S.cur); return; } if (closer || e.ctrlKey || e.metaKey || stage.st.lock) return; const k = e.key.toLowerCase(); if (inGalaxy()) { if (k === 'g') travel(S.cur); if (k === 'enter' && gx?.pick && !e.target.closest?.('button')) lightStar(gx.pick); return; } if (k === 'g') { leaveMap(); openGalaxy(); return; } if (k === 'm') { stage.st.mode === 'map' ? travel(S.cur) : openMap(); return; } if (stage.st.mode === 'map') return; if (k === ' ' ) { e.preventDefault(); if (e.repeat) return; wake(); const a = stage.autoPoint(); cb.tap(a.p, a.x, a.y, e.timeStamp, 'space'); } if (k === 'c') relicBox(); if ('12345'.includes(k)) openTab(TABS[+k - 1][0]); });
$('#dock').addEventListener('keydown', e => { if (e.key === ' ') e.stopPropagation(); }); addEventListener('pointerdown', wake, true);

// ───────── the F2 test panel
const admin = createAdmin({
  testing: () => testing, locked: () => stage.st.lock, comet: () => fly, nova: () => doGalaxy(), relics: () => relicBox(), tree: () => { if (!inGalaxy()) { close(); leaveMap(); openGalaxy(); } }, travel: id => { close(); travel(id); }, welcome: o => { close(); welcome(o); },
  // The real game is written one last time; from here on persist() does nothing.
  begin() { if (testing) return; persist(); testing = true; const b = el('<button id="testing">Test mode, nothing is saved</button>', document.body); b.onclick = () => { if (!admin.open()) admin.toggle(); }; },
  fly: t => stage.st.mode === 'world' && (stage.addFlyer(t), sfx.appear(t === 'gold'), true), crystal: () => stage.st.mode === 'world' && (stage.addCrystal(), true),
  click: (at, hold) => { if (stage.st.mode !== 'world' || stage.st.lock || closer) return; const a = stage.autoPoint(); cb.tap(a.p, a.x, a.y, at, 'test'); G.release(at + hold, 'test'); },
  quiet: () => { pendingWorlds.length = queue.length = toasts.length = 0; newWorlds.clear(); },
  redraw(all) { stage.st.stage = G.starStage(); if (inGalaxy()) { gx.pick = stage.gal.v.pick = null; gx.sure = false; stage.gal.refresh(); drawGalaxy(); } else if (stage.st.mode === 'map') { if (all) drawMap(mapSys === 'ignis' || S.gates[mapSys] ? mapSys : 'ignis'); } else if (all) enterWorld(); else buildShop(); drawGoals(); drawDock(); refresh(true); },
});

// ───────── main loop
let last = performance.now(), slowFrames = 0, frames = 0, fly = 45, crys = 20, auto = 0, heatS = 0, saveIn = 8, autoLow = false; const heat = $('#heat'), res = $('#res');
function loop(now) { requestAnimationFrame(loop); step(now); }
function step(now) {
  const gap = Math.max(0, now - last) / 1000; last = now; const dt = Math.min(gap, .05); if (gap > 60) { G.recalc(); const o = G.offline(gap); if (o && !closer) welcome(o); } else G.tick(Math.min(gap, 60) * admin.st.speed); admin.frame(gap);
  const inWorld = stage.st.mode === 'world' && !stage.st.lock, st = stage.st; st.overTo = G.isOver() ? 1 : 0;
  if (inWorld && !closer && !admin.st.calm) { if ((fly -= dt) < 0) { fly = G.flyerGap(); const type = Math.random() < G.goldChance() ? 'gold' : Math.random() < .55 ? 'comet' : 'rock'; stage.addFlyer(type); sfx.appear(type === 'gold'); } if ((crys -= dt) < 0) { crys = G.crystalGap(); stage.addCrystal(); } }
  const aps = 3 * G.g('tireless') + 6 * G.g('ghost') + G.relicSum('auto'); stage.st.oneTap = !!G.g('garden'); if (aps && (auto = Math.min(3, auto + dt * aps)) >= 1) { auto -= 1; const {power} = G.tap(true); if (inWorld) { const a = stage.autoPoint(); stage.strike(a.p, {quiet: true}); if (Math.random() < .5) pop(a.x, a.y, '+' + fmt(power), '', 600); } }
  if (st.mode === 'world') { const w = G.wallet().res; shown += (w - shown) * Math.min(1, dt * 11); if (Math.abs(w - shown) < Math.max(.5, w * 1e-4)) shown = w; text(res, fmt(shown)); bump = Math.max(0, bump - dt * 5); res.parentElement.style.transform = `scale(${1 + bump * .09})`; const c = mid($('#cur')); stage.setHud(c.x, c.y);
    const p = stage.planetScreen(), r = (p.r || 1) * 1.13 + 7, k = G.isOver() ? clamp(G.buffLeft('over') / R.buffs.over.len) : S.heat, L = 2 * Math.PI * r; heat.style.cssText = `left:${p.x - r}px;top:${p.y - r}px;width:${2 * r}px;height:${2 * r}px;transform:rotate(90deg);opacity:${k > .01 && !st.lock ? 1 : 0}`; heat.classList.toggle('hot', G.isOver()); for (const q of heat.children) { q.setAttribute('cx', r); q.setAttribute('cy', r); q.setAttribute('r', r); } heat.lastElementChild.style.strokeDasharray = `${L * k} ${L}`; }
  else if (st.mode === 'gal') galaxyLabels(dt); else moveLabels();
  if (needSync && (needSync += dt) > 1.5) { needSync = 0; if (inWorld) syncCounts(); }
  stage.frame(dt); refresh(false); runBanners(); runToasts(); announceWorld(); music(st.mode === 'gal' ? 'galaxy' : st.mode === 'map' ? st.mapSys : G.sysOf(), G.isOver());
  if ((saveIn -= gap) < 0) { saveIn = 8; persist(); drawDock(); }
  // If the computer can't keep up, switch to the faster look on its own.
  if (S.set.quality === 'auto' && !st.low && !autoLow && !document.hidden && ++frames > 90 && !st.lock) { slowFrames = gap > .037 ? slowFrames + 1 : Math.max(0, slowFrames - .5); if (slowFrames > 70) { autoLow = true; stage.setLow(true); if (st.mode === 'world') enterWorld(); } }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { persist(); hush(true); } else hush(false); }); addEventListener('resize', () => { stage.resize(); if (inGalaxy()) fitGalaxy(); else fit(); });

stage.resize(); enterWorld(); drawGoals(); drawDock(); const goneFor = (Date.now() - S.t) / 1000, off = raw ? G.offline(goneFor) : null; requestAnimationFrame(t => { last = t; loop(t); $('#fade').style.opacity = 0; if (off) welcome(off); });
if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__sf2 = {G, stage, step: (n = 60, dt = 1 / 60) => { for (let i = 0; i < n; i++) step(last + dt * 1000); last = performance.now(); }, enterWorld, openMap, travel, openGalaxy, doGalaxy, lightStar, drawDock, drawGoals, persist, get S() { return G.S; }};
