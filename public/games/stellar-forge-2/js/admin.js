// The F2 test panel. The first tool used switches the game to test mode: main.js saves the real game one last time and
// then never writes again until the page reloads, so everything done here disappears on refresh.
import * as G from './sim.js';
import {RHYTHM} from './rhythm.js';
import {WORLDS, WORLD, SYSTEMS, STATION, TOOLS, RELICS, RARITY, RELIC_MAX, TROPHIES, sysWorlds} from './data.js';
import {INVENTIONS} from './extra.js';
import {NODES, NODE, ARMS} from './galaxy-data.js';

const TABS = [['money', 'Money'], ['time', 'Time'], ['world', 'Worlds'], ['galaxy', 'Galaxy'], ['relics', 'Relics'], ['saves', 'Setups']];
const clone = x => JSON.parse(JSON.stringify(x));

// ───────── what the tools do to the rules (no interface here, so Node can test it)
export function light(n) { // lights a star and everything it needs, adding the Starlight it costs
  if (G.nodeOwned(n)) return; n.need.forEach(id => { if (!G.g(id)) light(NODE[id]); });
  G.S.gal.stars += Math.max(0, G.nodeCost(n) - G.freeStars()); G.buyNode(n);
}
export const edit = fn => { const d = clone(G.S); fn(d); G.load(d); };
export function openWorld(id) { const w = WORLD[id]; if (w.sys === 'vigil') light(NODE.roads); if (w.sys === 'ton') light(NODE.rift); if (!G.isOpen(id)) G.S.unlocked.push(id); G.recalc(); }
export function machines(w, n) { const m = G.S.worlds[w.id].m; m.forEach((x, i) => { m[i] = Math.min(1e4, x + n); }); }
export function station(w) { G.S.worlds[w.id].st = Object.fromEntries(STATION.map(m => [m.id, m.max])); }
export function looks(w) { G.S.worlds[w.id].own = ['skin', 'ring', 'moon'].flatMap(k => [1, 2, 3].filter(n => k !== 'skin' || n < w.skins.length).map(n => k + n)); }
export function tools(sys, n) { const T = G.S.sys[sys].tools; for (const t of TOOLS) T[t.id] = Math.min(t.max || 1e4, (T[t.id] || 0) + n); }
export function upgrades(sys) { G.S.sys[sys].inv = INVENTIONS.map(x => x.id); for (let i = 0; i < 99; i++) { const r = G.upgrades(sys).ready; if (!r.length) break; r.forEach(u => u.buy()); } }
export function skip(secs) { const n = Math.min(400, Math.ceil(secs)); G.R.buffs = {}; for (let i = 0; i < n; i++) G.tick(secs / n); G.recalc(); }
export function spend() { for (;;) { const n = G.nodesReady().filter(x => !x.grow).sort((a, b) => G.nodeCost(a) - G.nodeCost(b))[0]; if (!n || !G.buyNode(n)) return; } }
export function setup({stars = 0, worlds = 1, each = 0, kit = 0, level = 1, run = 0, res = 0, relics = 0, all = false}) {
  G.reset(); const S = G.S; S.intro = 99; S.level = level; S.gal.stars = stars; if (stars) { S.gal.n = Math.ceil(Math.log2(stars)); S.gal.life = G.GALAXY_AT * stars; }
  if (all) NODES.forEach(light); else spend(); for (const w of WORLDS.slice(0, worlds)) { openWorld(w.id); machines(w, each); if (all) { station(w); looks(w); } }
  for (const sys of new Set(WORLDS.slice(0, worlds).map(w => w.sys))) { if (kit) tools(sys, kit); S.sys[sys].res = res; S.sys[sys].run = run; if (kit) upgrades(sys); }
  G.recalc(); G.checkUnlocks(); if (relics) for (const r of [...RELICS].reverse()) if (G.shelfOpen(r.p)) { S.relics[r.id] = relics; G.equip(r.id); } G.recalc();
}
const SETUPS = {
  fresh: ['Brand new player', 'Nothing bought', () => G.reset()],
  early: ['First hour', '3 worlds, no Galaxy yet', () => setup({worlds: 3, each: 25, kit: 5, level: 7, run: 5e7, res: 1e6})],
  ready: ['First Galaxy ready', 'Collapse whenever you like', () => setup({worlds: 3, each: 40, kit: 10, level: 11, run: G.GALAXY_AT * 1.05, res: 2e7})],
  mid: ['Middle of the game', '800 Starlight, 2 systems', () => setup({stars: 800, worlds: 8, each: 120, kit: 40, level: 33, run: 1e18, res: 1e17, relics: 3})],
  late: ['Late game', '20K Starlight, every world', () => { setup({stars: 20000, worlds: 8, each: 250, kit: 90, level: 45, run: 1e27, res: 1e26, relics: 7}); WORLDS.forEach(w => openWorld(w.id)); G.recalc(); }],
  end: ['Everything', 'All stars, relics and worlds', () => setup({stars: 1e6, worlds: 13, each: 500, kit: 200, level: 80, run: 1e33, res: 1e33, relics: RELIC_MAX, all: true})],
};

// ───────── the panel
export function createAdmin(api) {
  const {fmt, fmtTime} = G; let box = null, tab = 'money', drag = null, fps = 60, live = 0, clicks = 0, shots = [], old = null;
  const st = {speed: 1, auto: 0, free: false, calm: false, human: false}; const put = (sel, v) => { const n = box?.querySelector(sel); if (n && n.textContent !== v) n.textContent = v; };
  const S = () => G.S, here = () => WORLD[S().cur], money = () => SYSTEMS[here().sys].cur;
  const b = (a, name, on) => `<button data-do="${a}" class="${on ? 'on' : ''}" ${on === undefined ? '' : `aria-pressed="${!!on}"`}>${name}</button>`, row = (name, html, cls = '') => `<section><h4>${name}</h4><div class="${cls}">${html}</div></section>`;
  const pick = (id, list) => `<select id="${id}" aria-label="Choose">${list.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>`;
  const BODY = {
    money: () => row(`Give ${money()}`, b('give 60', '1 minute') + b('give 3600', '1 hour') + b('give 86400', '1 day') + b('times 10', '×10') + b('times 1000', '×1,000') + b('broke', 'Empty'))
      + row('Set a value', `${pick('adwhat', [['res', money()], ['stars', 'Starlight'], ['level', 'Forge level'], ['caps', 'Capsules'], ['n', 'Galaxies made']])}<input id="adnum" aria-label="Value" placeholder="5000 or 1e12">${b('set', 'Set')}`)
      + row('Earnings', [1, 10, 100, 1000].map(n => b('gain ' + n, '×' + n.toLocaleString('en-US'), G.TEST.gain === n)).join('')) + row('Cheats', b('free', 'Endless money', st.free) + b('crit', 'Always crit', G.TEST.crit))
      + row('Buy for free', b('tools 10', '+10 of every tool') + b('ups', 'All upgrades') + b('goals', 'Finish goals') + b('level 1', '+1 level') + b('level 10', '+10 levels') + b('trophies', 'All trophies')),
    time: () => row('Game speed', [0, 1, 2, 10, 100, 1000].map(n => b('speed ' + n, n ? '×' + n.toLocaleString('en-US') : 'Pause', st.speed === n)).join('')) + row('Skip ahead', b('skip 60', '1 min') + b('skip 600', '10 min') + b('skip 3600', '1 hour') + b('skip 28800', '8 hours'))
      + row('Come back after being away', b('away 3600', '1 hour') + b('away 28800', '8 hours') + b('away 86400', '1 day')) + row('Autoclicker, clicks per second', [0, 5, 10, 20, 40].map(n => b('auto ' + n, n || 'Off', st.auto === n)).join('') + b('human', 'Uneven like a hand', st.human) + b('limit', 'Autoclicker check', RHYTHM.on))
      + row('Send past the planet', b('fly comet', 'Comet') + b('fly gold', 'Golden asteroid') + b('fly rock', 'Asteroid') + b('crystal', 'Crystal') + b('calm', 'None by themselves', st.calm))
      + row('Start an effect for 30 seconds', b('buff over', 'Overdrive') + b('buff rush', 'Gold rush') + b('buff hammer', 'Giant hammer') + b('buff eclipse', 'Eclipse') + b('calmdown', 'End all')),
    world: () => row('Travel', pick('adworld', WORLDS.map(w => [w.id, w.name])) + b('go', 'Open and go')) + row('Discover', b('open ignis', 'All of Ignis') + b('open all', 'All 13 worlds') + b('shut', 'Only Homeworld'))
      + row(`Machines on ${here().name}`, b('here 1', '+1 each') + b('here 10', '+10 each') + b('here 100', '+100 each') + b('none', 'Remove all')) + row('Machines on every open world', b('every 10', '+10 each') + b('every 100', '+100 each'))
      + row('Station and looks', b('station', 'Full station here') + b('nostation', 'Remove station') + b('looks', 'Every look here')),
    galaxy: () => row('Give Starlight', [10, 100, 1000, 1e5].map(n => b('star ' + n, '+' + n.toLocaleString('en-US'))).join('')) + row('Light one star', pick('adnode', NODES.map(n => [n.id, n.name])) + b('light', 'Light it')) + row('Light a whole arm', pick('adarm', ARMS.map((a, i) => [i, a.name])) + b('arm', 'Light arm'))
      + row('The whole tree', b('spend', 'Spend what I have') + b('tree', 'Light everything') + b('dark', 'Put out every star')) + row('New galaxy', b('ready', 'Make it ready') + b('nova', 'Collapse now') + b('see', 'Open the tree')),
    relics: () => row('Capsules', b('caps 1', '+1') + b('caps 10', '+10') + b('caps 100', '+100') + b('shelves', 'Open every shelf')) + row('One relic', `${pick('adrelic', RELICS.map(r => [r.id, `${r.name} (${RARITY[r.r].name})`]))}<input id="adlv" type="number" min="0" max="${RELIC_MAX}" value="1" aria-label="Level">${b('relic', 'Set level')}`)
      + row('Every relic', b('all 1', 'Level 1') + b('all 5', 'Level 5') + b('all 10', 'Level 10') + b('all 0', 'Remove all')) + row('Loadout', b('empty', 'Empty this loadout') + b('box', 'Open Relics')),
    saves: () => row('Jump to a stage of the game', Object.entries(SETUPS).map(([k, v]) => `<button data-do="setup ${k}" class="wide"><b>${v[0]}</b><small>${v[1]}</small></button>`).join('')) + row('Bookmarks, kept until you refresh', [0, 1, 2].map(i => b('keep ' + i, 'Save ' + (i + 1))).join('') + [0, 1, 2].map(i => `<button data-do="back ${i}" ${shots[i] ? '' : 'disabled'}>Load ${i + 1}</button>`).join(''), 'marks') + row('For bug reports', b('copy', 'Copy the state of this test')),
  };
  function draw() {
    if (!box) return; const keep = Object.fromEntries([...box.querySelectorAll('.adbody select,.adbody input')].map(n => [n.id, n.value])), top = box.querySelector('.adbody').scrollTop, was = document.activeElement?.dataset?.do;
    box.querySelector('.adtabs').innerHTML = TABS.map(([id, n]) => `<button data-tab="${id}" class="${id === tab ? 'on' : ''}">${n}</button>`).join(''); box.querySelector('.adbody').innerHTML = BODY[tab]();
    for (const k in keep) { const n = box.querySelector('#' + k); if (n) n.value = keep[k]; } box.querySelector('.adbody').scrollTop = top; if (was) box.querySelector(`[data-do="${was}"]`)?.focus({preventScroll: true});
    const on = api.testing(); box.classList.toggle('live', on); put('.adnote', on ? 'Test mode is on. Nothing is being saved, and a refresh brings your real game back.' : 'Using a tool starts test mode. Your real save stays as it is now.'); box.querySelector('[data-do=leave]').hidden = !on;
  }
  const say = t => { put('.adsay', t); const n = box?.querySelector('.adsay'); n?.animate([{opacity: 1}, {opacity: 1, offset: .8}, {opacity: 0}], {duration: 2600, fill: 'forwards'}); };
  // Each tool returns how much of the screen to rebuild: 'all' for the world too, otherwise only the numbers.
  const DO = {
    give: n => { for (const sys of Object.keys(SYSTEMS)) { const k = S().sys[sys], x = Math.max(sys === here().sys ? 1000 : 0, G.R.rate[sys] * n); k.res += x; k.run += x; } }, times: n => { const k = G.wallet(); k.res = Math.min(1e290, Math.max(1, k.res) * n); k.run = Math.max(k.run, k.res); }, broke: () => { G.wallet().res = 0; },
    set: () => { const k = box.querySelector('#adwhat').value, raw = box.querySelector('#adnum').value.replace(/[,\s]/g, ''), n = Number(raw), s = S(); if (!raw || !Number.isFinite(n) || n < 0) return 'Type a number, like 5000 or 1e12'; if (k === 'res') { G.wallet().res = Math.min(1e290, n); G.wallet().run = Math.max(G.wallet().run, G.wallet().res); } if (k === 'stars') s.gal.stars = s.gal.spent + Math.min(1e15, Math.floor(n)); if (k === 'level') { s.level = Math.max(1, Math.min(1e5, Math.floor(n))); s.xp = 0; } if (k === 'caps') s.caps = Math.min(1e6, Math.floor(n)); if (k === 'n') s.gal.n = Math.min(1e6, Math.floor(n)); },
    gain: n => { G.TEST.gain = n; }, free: () => { st.free = !st.free; if (st.free) old = Object.fromEntries(Object.entries(S().sys).map(([k, v]) => [k, v.res])); else if (old) for (const k in old) S().sys[k].res = old[k]; }, crit: () => { G.TEST.crit = !G.TEST.crit; },
    tools: n => { tools(here().sys, n); }, ups: () => { upgrades(here().sys); }, goals: () => { for (let i = S().goals.length - 1; i >= 0; i--) { S().goals[i].n = 0; G.claimGoal(i); } }, level: n => { S().level += n; S().caps += n; }, trophies: () => { S().trophies = TROPHIES.map(t => t.id); },
    speed: n => { st.speed = n; }, skip: n => { skip(n); return 'all'; }, away: n => { const r = G.offline(n); if (r) api.welcome(r); else return 'You need a machine first'; }, auto: n => { st.auto = n; clicks = 0; }, human: () => { st.human = !st.human; }, limit: () => { RHYTHM.on = !RHYTHM.on; },
    fly: t => { if (!api.fly(t)) return 'Go to a world first'; }, crystal: () => { if (!api.crystal()) return 'Go to a world first'; }, calm: () => { st.calm = !st.calm; }, buff: k => { G.giveBuff(k, 30); }, calmdown: () => { G.R.buffs = {}; S().heat = 0; },
    go: () => { const id = box.querySelector('#adworld').value; openWorld(id); api.quiet(); api.travel(id); return 'none'; }, open: k => { for (const w of k === 'all' ? WORLDS : sysWorlds(k)) openWorld(w.id); return 'all'; }, shut: () => { for (const k of Object.values(S().sys)) k.run = 0; edit(d => { d.unlocked = ['home']; d.cur = 'home'; }); return 'all'; },
    here: n => { machines(here(), n); return 'all'; }, none: () => { S().worlds[S().cur].m.fill(0); return 'all'; }, every: n => { for (const id of S().unlocked) machines(WORLD[id], n); return 'all'; }, station: () => { station(here()); return 'all'; }, nostation: () => { S().worlds[S().cur].st = null; return 'all'; }, looks: () => { looks(here()); return 'all'; },
    star: n => { S().gal.stars += n; }, light: () => { light(NODE[box.querySelector('#adnode').value]); return 'all'; }, arm: () => { const i = +box.querySelector('#adarm').value; NODES.filter(n => n.arm === i).forEach(light); return 'all'; }, spend: () => { spend(); return 'all'; }, tree: () => { NODES.forEach(light); return 'all'; },
    dark: () => { edit(d => { d.gal.own = {}; d.gal.aspect = null; }); return 'all'; }, ready: () => { const k = S().sys.ignis; for (let i = 0; i < 60 && G.starGain() < 10; i++) k.run = Math.max(k.run * 2, G.GALAXY_AT); }, nova: () => { DO.ready(); setTimeout(api.nova); return 'none'; }, see: () => { api.tree(); return 'none'; },
    caps: n => { S().caps += n; }, shelves: () => { ['vault', 'crates', 'wing', 'jewels'].forEach(id => light(NODE[id])); return 'all'; }, relic: () => { const id = box.querySelector('#adrelic').value, n = Math.max(0, Math.min(RELIC_MAX, Math.floor(+box.querySelector('#adlv').value || 0))); if (n) S().relics[id] = n; else { delete S().relics[id]; S().loads = S().loads.map(l => l.filter(x => x !== id)); } },
    all: n => { if (n) for (const r of RELICS) S().relics[r.id] = n; else { S().relics = {}; S().loads = [[], [], []]; } }, empty: () => { S().loads[S().load] = []; }, box: () => { setTimeout(api.relics); return 'none'; },
    setup: k => { SETUPS[k][2](); return 'all'; }, keep: i => { shots[i] = clone(S()); }, back: i => { if (shots[i]) { G.R.buffs = {}; G.load(clone(shots[i])); } return 'all'; }, copy: () => { const t = JSON.stringify(S()); navigator.clipboard?.writeText(t).then(() => say('Copied'), () => say('The browser blocked copying')); return 'none'; },
  };
  function run(cmd) {
    const [k, v] = cmd.split(' '); if (k === 'close') return toggle(); if (k === 'leave') return location.reload(); if (api.locked()) return say('Wait for the trip to finish');
    api.begin(); const arg = v !== undefined && v.trim() !== '' && Number.isFinite(+v) ? +v : v, r = DO[k](arg); const note = r && r !== 'all' && r !== 'none' ? r : '';
    if (r !== 'none') { G.recalc(); api.quiet(); api.redraw(r === 'all'); } draw(); say(note || 'Done');
  }
  function toggle() {
    if (box) { box.remove(); box = null; return; }
    box = document.createElement('aside'); box.id = 'admin'; box.setAttribute('aria-label', 'Test tools');
    box.innerHTML = '<header><b>Test tools</b><button data-do="close" aria-label="Close">F2</button></header><p class="adnote"></p><nav class="adtabs"></nav><div class="adbody"></div><footer><dl></dl><div class="adfoot"><span class="adsay" role="status"></span><button data-do="leave">Back to my real game</button></div></footer>'; document.body.append(box);
    box.onclick = e => { const t = e.target.closest('button'); if (!t) return; if (t.dataset.tab) { tab = t.dataset.tab; draw(); box.querySelector('.adbody').scrollTop = 0; } else if (t.dataset.do) run(t.dataset.do); };
    box.onkeydown = e => { e.stopPropagation(); if (e.key === 'F2') { e.preventDefault(); toggle(); } if (e.key === 'Escape') toggle(); if (e.key === 'Enter' && e.target.id === 'adnum') run('set'); };
    const head = box.querySelector('header'); head.onpointerdown = e => { if (e.target.closest('button')) return; const r = box.getBoundingClientRect(); drag = {x: e.clientX - r.left, y: e.clientY - r.top}; head.setPointerCapture(e.pointerId); }; head.onpointermove = e => { if (drag) { box.style.left = Math.max(0, Math.min(innerWidth - 120, e.clientX - drag.x)) + 'px'; box.style.top = Math.max(0, Math.min(innerHeight - 60, e.clientY - drag.y)) + 'px'; } }; head.onpointerup = head.onpointercancel = () => { drag = null; };
    draw(); live = 0;
  }
  // The released game keeps the panel out of players' way: open it with ?test in the address.
  if (new URLSearchParams(location.search).has('test')) addEventListener('keydown', e => { if (e.key !== 'F2') return; e.preventDefault(); if (!e.repeat) toggle(); });
  return {st, toggle, draw, open: () => !!box, frame(gap) {
    if (gap > 0) fps += (1 / gap - fps) * .05; if (st.free) for (const k of Object.values(S().sys)) k.res = 1e60;
    // Each click carries the moment it was due, so slow frames don't disturb the rhythm being tested.
    if (st.auto) { const now = performance.now(); if (!clicks || now - clicks > 1000) clicks = now; while (clicks <= now) { api.click(clicks, st.human ? 45 + Math.random() * 40 : 1); clicks += 1000 / st.auto * (st.human ? .8 + Math.random() * .4 : 1); } }
    if (box && (live -= gap) < 0) { live = .25; const wait = G.starGain() ? '+' + fmt(G.starGain()) : G.R.rate.ignis ? (x => x > 3.6e6 ? 'Far off' : fmtTime(x))(Math.max(0, G.starNext() - S().sys.ignis.run) / G.R.rate.ignis) : 'Never';
      const h = [['Frames', Math.round(fps) + '/s'], ['Income', fmt(G.R.rate[here().sys]) + '/s'], ['Tap power', fmt(G.tapPower())], ['Crit', Math.min(100, Math.round((G.TEST.crit ? 1 : G.R.crit) * 100)) + '%'], ['Everything', '×' + fmt(G.R.all)], ['Clicking', {human: 'Human', checking: 'Checking', machine: 'Machine'}[G.rhythmState(performance.now())]], ['Starlight', wait], ['Next comet', Math.max(0, Math.ceil(api.comet())) + 's']].map(([a, c]) => `<div><dt>${a}</dt><dd>${c}</dd></div>`).join(''), dl = box.querySelector('dl'); if (dl.innerHTML !== h) dl.innerHTML = h; }
  }};
}
