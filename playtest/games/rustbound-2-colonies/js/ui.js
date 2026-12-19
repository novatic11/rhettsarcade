// DOM interface in the Rustbound style: wallet and resource bar, colony shop, selection panel,
// objective card, system panel, research tree, Mill rocket designer, launch planner, cargo routes, menus.
import {
  RES, GOODS, BUILDINGS, BUILD_ORDER, CATEGORIES, RESEARCH, BRANCHES, MODULES, WORLDS, WORLD_ORDER, OBJECTIVES,
  EXPORT_PRICES, OBSERVATORY_UPGRADE, OBSERVE_TIME, DISCOVERY_NAMES, RECIPES, EMERGENCY_COOLDOWN, RES_ORDER,
} from './data.js';
import { fmt, worldDistance, legFactor, sumObj, LAUNCH_TIME, LAND_TIME } from './sim.js';
import { terrainOf } from './terrain.js';
import { STATUS_TONE } from './view.js';
import { stationUI } from './stationui.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coin = n => `<span class="res"><i class="coin sm"></i>${n}</span>`;
const rdot = r => `<i style="background:${RES[r] ? RES[r].color : '#ccc'}"></i>`;
const resAmt = (r, n) => `<span class="res">${rdot(r)}${fmt(n)} ${RES[r].name}</span>`;
const costList = o => Object.entries(o).map(([r, n]) => resAmt(r, n)).join(' ');
const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
const techName = id => (RESEARCH.find(r => r.id === id) || {}).name || id;

export class UI {
  constructor(game) {
    this.g = game;
    this.cat = 'power';
    this.sel = null;
    this.selSig = '';
    this.timers = { top: 0, shop: 0, sel: 0, obj: 0, sys: 0 };
    this.modal = null;
    this.design = { engine: 'kestrel', engines: 1, tank: 2, bigtank: 0, pod: 1, bay: 0, colony: 1, name: '' };
    this.mapLabels = new Map();
    this.lastMoneySound = 0;
  }

  get sim() { return this.g.sim; }
  viewWorld() { return this.g.rig.world; }

  init() {
    const tabs = $('tabs');
    tabs.innerHTML = CATEGORIES.map(c => `<button data-cat="${c.id}" data-tip="${c.name} (${c.key})">${c.name}</button>`).join('');
    tabs.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { this.setCat(b.dataset.cat); this.g.audio.play('click'); } });
    $('cards').addEventListener('click', e => {
      const b = e.target.closest('[data-buy]');
      if (b && !b.disabled) { this.g.audio.play('click'); this.g.controls.startBuild(b.dataset.buy); }
    });
    $('speed').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { this.g.setSpeed(+b.dataset.speed); this.g.audio.play('click'); } });
    $('btn-map').onclick = () => { this.g.audio.play('click'); this.g.toggleMap(); };
    $('btn-research').onclick = () => { this.g.audio.play('click'); this.openResearch(); };
    $('btn-menu').onclick = () => { this.g.audio.play('click'); this.openMenu(); };
    $('autoconnect').onchange = e => { this.sim.s.autoConnect = e.target.checked; };
    $('btn-connect').onclick = () => {
      const w = this.viewWorld();
      if (!this.sim.s.worlds[w].colony) return this.toast('No colony on ' + WORLDS[w].name + '.', 'bad');
      const n = this.sim.connectColony(w);
      this.toast(n ? 'Connected ' + n + ' new wire' + (n > 1 ? 's' : '') + ' on ' + WORLDS[w].name + '.' : 'Nothing new to connect nearby.', n ? 'good' : '');
      this.g.audio.play(n ? 'wire' : 'click');
    };
    document.querySelectorAll('.tool').forEach(b => b.onclick = () => { this.g.audio.play('click'); this.g.controls.toggleTool(b.dataset.tool); });
    // Tooltips for DOM elements.
    document.addEventListener('mouseover', e => {
      const t = e.target.closest('[data-tip]');
      if (t) { this.domTip = t; this.showTip(t.dataset.tip, e.clientX, e.clientY); }
    });
    document.addEventListener('mousemove', e => { if (this.domTip) this.moveTip(e.clientX, e.clientY); });
    document.addEventListener('mouseout', e => { if (this.domTip && !e.relatedTarget?.closest?.('[data-tip]')) { this.domTip = null; this.hideTip(); } });
    $('sel').addEventListener('click', e => this.onSelClick(e));
    $('syspanel').addEventListener('click', e => this.onSysClick(e));
    $('modal').addEventListener('mousedown', e => { if (e.target.id === 'modal') this.closeModal(); });
    this.setCat('power');
    this.initStation();
  }

  // ---------- Tooltips & toasts ----------
  showTip(html, x, y) { const t = $('tooltip'); t.innerHTML = html; t.classList.remove('hidden'); this.moveTip(x, y); }
  moveTip(x, y) {
    const t = $('tooltip');
    const w = t.offsetWidth, h = t.offsetHeight;
    let px = x + 16, py = y + 16;
    if (px + w > innerWidth - 6) px = x - w - 12;
    if (py + h > innerHeight - 6) py = y - h - 12;
    t.style.left = px + 'px'; t.style.top = py + 'px';
  }
  hideTip() { $('tooltip').classList.add('hidden'); }

  toast(msg, kind = '', opts = {}) {
    const el = document.createElement('div');
    el.className = 'toast ' + kind + (opts.big ? ' big' : '');
    el.innerHTML = msg;
    if (opts.button) {
      const b = document.createElement('button');
      b.className = 'small'; b.textContent = opts.button.label;
      b.onclick = () => { opts.button.fn(); el.remove(); };
      el.appendChild(b);
    }
    const box = $('toasts');
    box.appendChild(el);
    while (box.children.length > 5) box.firstChild.remove();
    setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 450); }, opts.dur || (opts.button ? 7000 : 4200));
  }

  setHint(html, bad = false) {
    const h = $('hint');
    if (!html) { h.classList.add('hidden'); return; }
    h.innerHTML = html; h.classList.toggle('bad', bad); h.classList.remove('hidden');
  }

  // ---------- Top bar ----------
  updateTop() {
    const s = this.sim.s, sim = this.sim, w = this.viewWorld();
    $('credits').textContent = Math.floor(s.credits).toLocaleString();
    const cr = sim.rates.credits || 0;
    $('crate').textContent = cr > 0.05 ? '+' + fmt(cr) + '/s' : '';
    $('crate').className = cr > 0.05 ? 'up' : '';
    $('rp').textContent = Math.floor(s.rp);
    const rr = sim.rates.rp || 0;
    $('rprate').textContent = rr > 0.01 ? '+' + fmt(rr) + '/s' : '';
    const inSystem = this.g.rig.mode !== 'planet' && !this.g.stationOpen;
    $('worldname').textContent = inSystem ? 'Helios system' : WORLDS[w].name + (this.g.stationOpen ? ' Station' : '');
    const colony = s.worlds[w].colony;
    // Day/night at the colony.
    if (!inSystem && colony) {
      const anchor = sim.buildingsOn(w).find(b => b.type === 'hub' || b.type === 'launchpad') || sim.buildingsOn(w)[0];
      if (anchor) {
        const t = terrainOf(w);
        const sf = t.sunFactor(anchor.dir, s.t);
        const day = sf > 0.05;
        let k = 0;
        for (; k < 240; k++) { const f = t.sunFactor(anchor.dir, s.t + k * 5); if ((f > 0.05) !== day) break; }
        $('daynight').textContent = (day ? '☀ Day' : '☾ Night') + (k < 240 ? ' · ' + mmss(k * 5) + (day ? ' to sunset' : ' to sunrise') : '');
      }
    } else $('daynight').textContent = inSystem ? '' : (s.worlds[w].discovered ? 'No colony yet' : '');
    // Stocks.
    let html = '';
    if (!inSystem && colony) {
      const st = sim.stockAll(w);
      for (const r of RES_ORDER) {
        const n = st[r] || 0;
        if (n < 0.5 && !(r === 'metal' || r === 'components') ) continue;
        if (n < 0.5 && !s.seenRes[r]) continue;
        const rate = sim.rates[r] || 0;
        html += `<div class="stock" data-tip="<b>${RES[r].name}</b>${RES[r].desc}<br>${fmt(n)} stored on ${WORLDS[w].name}${rate > 0.01 ? ' · making ' + fmt(rate) + '/s across Helios' : ''}">${rdot(r)}${fmt(n)}</div>`;
      }
    }
    if (html !== this.stockHtml) { $('stocks').innerHTML = html; this.stockHtml = html; }
    const p = sim.power[w];
    if (p && !inSystem) {
      $('power').textContent = fmt(p.gen) + ' / ' + fmt(p.use);
      $('power').style.color = p.use > p.gen + 0.05 && p.stored < 1 ? '#c0392b' : '';
      $('battery').textContent = p.cap ? Math.floor(p.stored) + '/' + Math.floor(p.cap) + ' stored' : 'made / used';
      $('powerchip').classList.remove('hidden');
    } else $('powerchip').classList.add('hidden');
    document.querySelectorAll('#speed button').forEach(b => b.classList.toggle('on', +b.dataset.speed === this.g.speed));
    $('btn-map').classList.toggle('on', inSystem);
    $('autoconnect').checked = s.autoConnect;
    document.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', this.g.controls.mode === b.dataset.tool));
  }

  // ---------- Shop ----------
  setCat(c) {
    this.cat = c;
    document.querySelectorAll('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.cat === c));
    this.shopSig = '';
    this.updateShop();
  }
  updateShop() {
    const sim = this.sim, s = sim.s, w = this.viewWorld();
    const inSystem = this.g.rig.mode !== 'planet';
    $('shop').classList.toggle('hidden', inSystem);
    $('syspanel').classList.toggle('hidden', !inSystem);
    if (inSystem) return;
    const colony = s.worlds[w].colony;
    $('shoptitle').textContent = colony ? WORLDS[w].name + ' colony shop' : WORLDS[w].name + ': no colony';
    const types = BUILD_ORDER.filter(t => BUILDINGS[t].cat === this.cat);
    const parts = [];
    let sig = this.cat + w + colony + (this.g.controls.buildType || '');
    for (const t of types) {
      const d = BUILDINGS[t];
      const locked = d.unlock && !sim.has(d.unlock);
      const why = colony ? sim.canBuy(t, w) : 'Found a colony here first.';
      sig += '|' + t + locked + (why || '');
      const extra = d.goods ? ' + ' + Object.entries(d.goods).map(([r, n]) => n + ' ' + RES[r].name).join(', ') : '';
      parts.push(`<div class="card${locked ? ' locked' : ''}${this.g.controls.buildType === t ? ' active' : ''}">
        <h3>${d.name}</h3>
        <button class="buy" data-buy="${t}" ${why ? 'disabled' : ''} data-tip="${esc(why || 'Buy and place. Shift-click to place several.')}"><i class="coin sm"></i>${d.cost}</button>
        <p>${d.desc}${extra ? '<br><b>Also needs' + extra + '.</b>' : ''}</p>
        ${locked ? `<div class="lock">Research: ${techName(d.unlock)}</div>` : ''}
      </div>`);
    }
    if (!colony) parts.unshift(`<div class="card"><p>${s.worlds[w].discovered ? 'Land a rocket with a Colony Module on ' + WORLDS[w].name + ' to found an outpost here.' : 'Uncharted.'}</p></div>`);
    if (sig !== this.shopSig) { this.shopSig = sig; $('cards').innerHTML = parts.join(''); }
  }

  // ---------- Objective ----------
  updateObjective() {
    const sim = this.sim, o = sim.currentObjective();
    let html;
    if (!o) html = `<div class="otag">All objectives complete</div><h3>The Helios network hums</h3><p>Every world feeds the others. Keep expanding: more routes, bigger rockets, richer exports.</p>`;
    else {
      const [a, b] = sim.objectiveProgress(o);
      const pct = Math.min(100, (a / Math.max(1, b)) * 100);
      html = `<div class="otag">Objective ${sim.s.obj.index + 1} of ${OBJECTIVES.length}</div><h3>${o.title}</h3><p>${o.text}</p>
        <div class="bar"><i style="width:${pct}%"></i></div>
        <div class="orow"><span>${fmt(Math.min(a, b))} / ${fmt(b)}</span><span>Reward ${coin(o.reward)}</span></div>
        <div class="ohint">${o.hint}</div>`;
    }
    if (html !== this.objHtml) { $('objective').innerHTML = html; this.objHtml = html; }
  }

  // ---------- Selection ----------
  select(sel) {
    this.sel = sel;
    this.selSig = '';
    this.g.view.setSelection(sel);
    if (!sel) { this.g.view.setHighlight(null); $('sel').classList.add('hidden'); return; }
    this.updateSel(true);
  }
  selected() {
    const s = this.sim.s, sel = this.sel;
    if (!sel) return null;
    if (sel.kind === 'building') return s.buildings[sel.id] || null;
    if (sel.kind === 'ship') return s.ships[sel.id] || null;
    if (sel.kind === 'wire') return s.wires[sel.id] || null;
    if (sel.kind === 'feature') return terrainOf(sel.world).features.find(f => f.fid === sel.fid) || null;
    return null;
  }
  updateSel(force) {
    const obj = this.selected();
    if (!obj) { if (this.sel) this.select(null); return; }
    const sel = this.sel;
    const p = sel.kind === 'building' ? this.buildingPanel(obj) : sel.kind === 'ship' ? this.shipPanel(obj) : sel.kind === 'wire' ? this.wirePanel(obj) : this.featurePanel(obj, sel.world);
    const el = $('sel');
    el.classList.remove('hidden');
    if (force || p.sig !== this.selSig) { this.selSig = p.sig; el.innerHTML = p.html; }
    if (p.bind) p.bind(k => el.querySelector(`[data-k="${k}"]`));
  }

  buildingPanel(b) {
    const sim = this.sim, s = sim.s, d = BUILDINGS[b.type];
    const ex = sim.explain(b);
    const hl = ex.tone === 'bad' || ex.tone === 'warn';
    this.g.view.setHighlight(hl ? { wires: ex.wires, suppliers: ex.suppliers, tone: ex.tone } : null);
    const { ins, outs } = sim.wiresOf(b);
    const canRm = sim.canRemove(b);
    const job = b.job;
    const sig = [b.id, b.status, b.built >= 1, b.paused, b.recipe, b.mine, b.level, !!job, b.shipId, b.printFor, ins.length, outs.length, canRm, s.credits >= OBSERVATORY_UPGRADE.cost, Object.keys(s.research).length, ex.tone, b.type === 'launcher' && [sim.kitReady(b), !!b.launch, !!sim.station(b.world)]].join('|');
    const set = (q, k, v) => { const e = q(k); if (e && e.innerHTML !== v) e.innerHTML = v; };
    const rows = [];
    const recipe = sim.recipeFor(b);
    const needs = sim.inputNeeds(b);
    let typeHtml = '';
    if (d.recipes && b.type !== 'lab' && d.recipes.length > 1) {
      typeHtml += `<div class="sect">Recipe</div><div class="seg">` + d.recipes.map(id => {
        const r = RECIPES[id], ok = sim.recipeUnlocked(id);
        const ins2 = Object.entries(r.in).map(([k, v]) => v + ' ' + (RES[k] ? RES[k].name.toLowerCase() : k)).join(' + ');
        const outs2 = Object.entries(r.out).map(([k, v]) => v + ' ' + (RES[k] ? RES[k].name.toLowerCase() : k)).join(', ');
        return `<button data-a="recipe" data-v="${id}" class="${b.recipe === id ? 'on' : ''}" ${ok ? '' : 'disabled'} data-tip="${esc(ins2 + ' → ' + outs2 + ' per second' + (ok ? '' : '. Needs ' + techName(r.req) + '.'))}">${r.name}</button>`;
      }).join('') + `</div>`;
    }
    const mines = sim.mineable(b.type, b.world);
    if (mines.length > 1) {
      typeHtml += `<div class="sect">Mining</div><div class="seg">` + mines.map(r => {
        const ok = r !== 'crystal' || sim.has('crystal');
        return `<button data-a="mine" data-v="${r}" class="${sim.extractRes(b) === r ? 'on' : ''}" ${ok ? '' : 'disabled'} data-tip="${esc(fmt(d.rate * WORLDS[b.world].resources[r] * sim.extractMult()) + ' per second' + (ok ? '' : '. Needs ' + techName('crystal') + '.'))}">${RES[r].name}</button>`;
      }).join('') + `</div>`;
    }
    if (b.type === 'observatory') {
      const next = sim.nextObservation(b.world);
      const blk = sim.observationBlocked();
      typeHtml += `<div class="sect">Observations</div><div class="kv"><span>Next</span><span>${next ? (next.kind === 'world' ? 'A new world' : 'Something on ' + WORLDS[b.world].name) : 'Nothing in range'}</span><span>Level</span><span>${b.level || 1}${b.level >= 2 ? ' (twice as fast)' : ''}</span></div>
        <div class="bar blue"><i data-k="obs" style="width:0"></i></div>
        ${blk ? `<div class="sub" style="margin-top:4px">${WORLDS[blk.world].name} lies beyond range: research ${techName(blk.req)}.</div>` : ''}
        ${b.level >= 2 ? '' : `<div class="actions"><button class="small orange" data-a="upgrade" ${s.credits >= OBSERVATORY_UPGRADE.cost ? '' : 'disabled'}>Upgrade · ${coin(OBSERVATORY_UPGRADE.cost)}</button></div>`}`;
    }
    if (b.type === 'mill') {
      if (job) {
        typeHtml += `<div class="sect">Printing ${esc(job.name)}</div>
          <div class="kv"><span>Parts</span><span data-k="mjobg"></span><span>Assembly</span><span data-k="mjobt"></span></div>
          <div class="bar green"><i data-k="mbar" style="width:0"></i></div>
          <div class="sub" style="margin-top:4px" data-k="mneed"></div>
          <div class="actions"><button class="small warn" data-a="cancelprint">Cancel print</button></div>`;
      } else typeHtml += `<div class="actions"><button class="small orange" data-a="design" ${b.built >= 1 ? '' : 'disabled'}>Design a rocket…</button></div>`;
    }
    if (d.pad) {
      const sh = b.shipId && s.ships[b.shipId];
      typeHtml += `<div class="sect">Pad</div><div class="kv"><span>Fuel</span><span data-k="pfuel"></span><span>Goods</span><span data-k="pgoods"></span></div>`;
      if (sh) typeHtml += `<div class="actions"><button class="small orange" data-a="openship" data-v="${sh.id}">Rocket: ${esc(sh.name)}</button></div>`;
      else if (b.printFor) typeHtml += `<div class="sub">A rocket is being printed onto this pad.</div>`;
      else if (b.type === 'launchpad') typeHtml += `<div class="sub">${sim.has('rocketry') ? 'Empty. Build a Mill and print a rocket onto it.' : 'Empty. Research Orbital Rocketry to print rockets.'}</div>`;
    }
    if (d.holds === 'goods' || d.holds === 'fluid') typeHtml += `<div class="sect">Stored</div><div class="kv" data-k="stored"></div>`;
    if (b.type === 'launcher') typeHtml = this.launcherHtml(b) + typeHtml;
    if (d.sells) typeHtml += `<div class="sect">Prices</div><div class="sub">${d.sells.map(r => RES[r].name + ' ' + EXPORT_PRICES[r]).join(' · ')} credits each.</div>`;
    // Ports.
    const ports = d.ports.map((p, i) => {
      const rs = sim.portRes(b, i);
      const label = rs.length > 3 ? (p.res === 'fluid' ? 'Gas or fuel' : 'Goods') : rs.map(r => RES[r].name).join(' / ');
      const ws = (p.dir === 'in' ? ins : outs).filter(w => (p.dir === 'in' ? w.toPort : w.fromPort) === i);
      const col = rs.length === 1 ? RES[rs[0]].color : p.res === 'fluid' ? RES.gas.color : '#d8d2c4';
      return `<div class="port"><i style="background:${col}"></i><span class="grow"><b>${p.dir === 'in' ? 'In' : 'Out'}</b> · ${label} <span style="color:var(--ink2)">(${ws.length} wire${ws.length === 1 ? '' : 's'})</span></span>${p.dir === 'out' && b.built >= 1 ? `<button class="small" data-a="wire">Wire</button>` : ''}</div>`;
    }).join('');
    const showPause = !d.holds && !d.pad && b.type !== 'hub' && b.built >= 1;
    const html = `<h2>${d.name}<button class="x" data-a="close">×</button></h2>
      <div class="sub">${WORLDS[b.world].name} · ${CATEGORIES.find(c => c.id === d.cat).name}${b.built < 1 ? ' · under construction' : ''}</div>
      <div class="status ${ex.tone}" data-k="stbox"><b data-k="sttitle"></b><span data-k="sttext"></span><div class="hl" data-k="sthl"></div></div>
      <div class="kv" data-k="kv"></div>
      ${typeHtml}
      ${d.ports.length ? `<div class="sect">Ports</div><div class="ports">${ports}</div>` : ''}
      <div class="actions">
        <button class="small" data-a="focus">Focus</button>
        ${b.type !== 'hub' ? `<button class="small" data-a="move" ${b.shipId || b.printFor ? 'disabled' : ''}>Move</button>` : ''}
        ${showPause ? `<button class="small" data-a="pause">${b.paused ? 'Switch on' : 'Switch off'}</button>` : ''}
        ${b.type !== 'hub' ? `<button class="small warn" data-a="remove" ${canRm ? 'disabled' : ''} data-tip="${esc(canRm || 'Full refund: ' + d.cost + ' credits. Stored goods move to other storage on this world.')}">Remove · ${coin(d.cost)}</button>` : ''}
      </div>`;
    const bind = q => {
      const e = sim.explain(b);
      const box = q('stbox'); if (box && !box.classList.contains(e.tone)) box.className = 'status ' + e.tone;
      set(q, 'sttitle', esc(e.title)); set(q, 'sttext', esc(e.text));
      const n = e.wires.length + e.suppliers.length;
      set(q, 'sthl', (e.tone === 'bad' || e.tone === 'warn') && n ? 'Highlighted on the map: ' + [e.suppliers.length ? e.suppliers.length + ' supplier' + (e.suppliers.length > 1 ? 's' : '') : '', e.wires.length ? e.wires.length + ' wire' + (e.wires.length > 1 ? 's' : '') : ''].filter(Boolean).join(' and ') + '.' : '');
      const kv = [];
      if (b.built >= 1) {
        if (d.extract) { const r = sim.extractRes(b); kv.push(['Extracting', fmt(b.rate || 0) + ' / ' + fmt(sim.extractRate(b)) + ' ' + RES[r].name.toLowerCase() + '/s'], [WORLDS[b.world].name + ' yield', '×' + WORLDS[b.world].resources[r]]); }
        if (b.type === 'solar') kv.push(['Sunlight', Math.round((b.sun || 0) * 100) + '%'], ['Output', fmt(b.genRate || 0) + ' energy/s']);
        if (d.gen && b.type !== 'solar') kv.push(['Output', fmt(b.genRate || 0) + ' energy/s']);
        if (b.type === 'battery') kv.push(['Stored', Math.floor(b.stock.energy || 0) + ' / ' + sim.batteryCap()]);
        if (recipe && b.type !== 'battery') {
          const main = Object.entries(recipe.out)[0];
          if (main) kv.push(['Making', fmt((b.k || 0) * main[1]) + ' / ' + fmt(main[1]) + ' ' + (main[0] === 'rp' ? 'research' : RES[main[0]].name.toLowerCase()) + '/s']);
        }
        for (const [r, n] of Object.entries(needs)) {
          if (!RES[r]) continue;
          const got = ins.filter(w => w.res === r).reduce((a, w) => a + (w.flow || 0), 0);
          kv.push([`<span class="res">${rdot(r)}${RES[r].name} in</span>`, fmt(got) + ' / ' + fmt(n) + '/s']);
        }
        if (d.sells) kv.push(['Selling', fmt(b.rate || 0) + ' / ' + d.sellRate + ' per s']);
        const buf = Object.entries(b.out).filter(([r, n]) => n > 0.05 && r !== 'energy');
        if (buf.length) kv.push(['Waiting to ship', buf.map(([r, n]) => fmt(n) + ' ' + RES[r].name.toLowerCase()).join(', ')]);
        if (b.type === 'lab') kv.push(['Research', fmt(recipe ? (b.k || 0) * (recipe.out.rp || 0) : 0) + ' /s']);
      } else kv.push(['Built', Math.floor(b.built * 100) + '%']);
      if (b.type === 'launcher') { if (sim.station(b.world) && b.genRate > 0) kv.push(['Power from orbit', fmt(b.genRate) + ' energy/s']); this.launcherBind(b, q); }
      set(q, 'kv', kv.map(([a, v]) => `<span>${a}</span><span>${v}</span>`).join(''));
      if (b.type === 'observatory') { const o = q('obs'); if (o) o.style.width = Math.min(100, ((b.obsT || 0) / OBSERVE_TIME) * 100) + '%'; }
      if (job) {
        const pr = sim.printProgress(job);
        set(q, 'mjobg', Math.floor(pr.goods * 100) + '%'); set(q, 'mjobt', Math.floor(pr.time * 100) + '%');
        const bar = q('mbar'); if (bar) bar.style.width = Math.floor(pr.time * 100) + '%';
        const left = Object.entries(job.need).map(([r, n]) => [r, n - (job.paid[r] || 0)]).filter(([, n]) => n > 0.05);
        set(q, 'mneed', left.length ? 'Still needs ' + left.map(([r, n]) => fmt(n) + ' ' + RES[r].name).join(', ') + ' wired into the Mill or in storage.' : 'All parts in. Assembling.');
      }
      if (d.pad) {
        set(q, 'pfuel', Math.floor(b.stock.fuel || 0) + ' / ' + sim.fuelCap(b));
        const g = GOODS.filter(r => (b.stock[r] || 0) > 0.5).map(r => fmt(b.stock[r]) + ' ' + RES[r].name.toLowerCase());
        set(q, 'pgoods', g.length ? g.join(', ') : 'empty');
      }
      if (d.holds === 'goods' || d.holds === 'fluid') {
        const cap = d.holds === 'goods' ? sim.goodsCap(b) : sim.fluidCap(b);
        const items = Object.entries(b.stock).filter(([r, n]) => r !== 'energy' && n > 0.05);
        set(q, 'stored', (items.length ? items.map(([r, n]) => `<span>${resAmt(r, n).replace(/>[0-9.]+ /, '>')}</span><span>${fmt(n)}</span>`).join('') : '<span>Empty</span><span></span>') + `<span>Capacity</span><span>${fmt(sumObj(Object.fromEntries(items)))} / ${cap}</span>`);
      }
    };
    return { sig, html, bind };
  }

  shipPanel(sh) {
    const sim = this.sim, s = sim.s, st = sim.shipStats(sh.modules);
    const cr = sh.route && s.cargoRoutes[sh.route];
    const docked = sh.state === 'docked';
    const ready = sim.emergencyReady(sh);
    const sig = [sh.id, sh.state, sh.modules.join(), !!cr, cr && cr.active, ready, sim.has('autoroute'), sh.world].join('|');
    const counts = {};
    for (const m of sh.modules) counts[m] = (counts[m] || 0) + 1;
    const mods = ['Cockpit'].concat(Object.entries(counts).map(([m, n]) => (n > 1 ? n + '× ' : '') + MODULES[m].name)).join(' · ');
    const html = `<h2>${esc(sh.name)}<button class="x" data-a="close">×</button></h2>
      <div class="sub">${mods}</div>
      <div class="status info" data-k="sbox"><b data-k="stitle"></b><span data-k="stext"></span></div>
      <div class="kv"><span>Fuel</span><span data-k="fuel"></span></div>
      <div class="bar fuel"><i data-k="fbar"></i></div>
      <div class="kv"><span>Cargo</span><span data-k="cargo"></span><span>Thrust</span><span>${st.thrust} (${st.engines} engine${st.engines > 1 ? 's' : ''})</span><span>Dry mass</span><span>${fmt(st.dry)} t</span></div>
      ${cr ? `<div class="sect">Cargo route</div><div class="kv"><span>Between</span><span>${WORLDS[cr.stops[0].world].name} ⇄ ${WORLDS[cr.stops[1].world].name}</span><span>Round trips</span><span data-k="trips"></span></div>
        <div class="sub">${cr.stops.map(st2 => 'At ' + WORLDS[st2.world].name + ': load ' + (Object.keys(st2.load).length ? Object.entries(st2.load).map(([r, n]) => n + ' ' + RES[r].name).join(', ') : 'nothing')).join('<br>')}</div>
        <div class="actions"><button class="small" data-a="routepause">${cr.active ? 'Pause route' : 'Resume route'}</button><button class="small warn" data-a="routeclear">Clear route</button></div>` : ''}
      <div class="actions">
        <button class="small" data-a="follow">Follow</button>
        ${docked && !cr ? `<button class="small orange" data-a="plan">Plan launch…</button>` : ''}
        ${docked && !cr && sim.has('autoroute') && st.cargoCap > 0 ? `<button class="small go" data-a="route">Cargo route…</button>` : ''}
        ${docked ? `<button class="small" data-a="emergency" ${ready ? '' : 'disabled'} data-tip="Adds 150 fuel for free. Recharges in ${EMERGENCY_COOLDOWN / 60} minutes.">Emergency Refill</button>` : ''}
        ${docked ? `<button class="small warn" data-a="scrap" data-tip="Take the rocket apart. Its parts, cargo and fuel go back into storage.">Scrap</button>` : ''}
      </div>`;
    const set = (q, k, v) => { const e = q(k); if (e && e.innerHTML !== v) e.innerHTML = v; };
    const bind = q => {
      let title = '', text = '', tone = 'info';
      const to = sh.to && WORLDS[sh.to.world] ? WORLDS[sh.to.world].name : '';
      if (sh.state === 'docked') {
        const pad = s.buildings[sh.pad];
        title = 'Docked on ' + WORLDS[sh.world].name; tone = 'ok';
        text = pad ? 'Standing on the ' + BUILDINGS[pad.type].name + '.' : '';
        if (sh.ops) text = { unload: 'Unloading cargo…', load: 'Loading cargo…', fuel: 'Refuelling…' }[sh.ops.phase] || text;
      } else if (sh.state === 'launch') { title = 'Launching'; text = 'Climbing out of ' + WORLDS[sh.from.world].name + '’s gravity, bound for ' + to + '.'; }
      else if (sh.state === 'cruise') { title = 'In transit to ' + to; text = 'Arrives in ' + mmss(sh.cruiseTime - sh.phaseT + LAND_TIME) + '.'; }
      else if (sh.state === 'orbit') { title = 'Holding in orbit'; tone = 'warn'; text = sh.wait || 'Waiting for a free pad.'; }
      else if (sh.state === 'land') { title = 'Landing on ' + to; text = 'Touchdown in ' + mmss(LAND_TIME - sh.phaseT) + '.'; }
      if (sh.wait && sh.state === 'docked') { tone = 'warn'; text = sh.wait; }
      const box = q('sbox'); if (box && !box.classList.contains(tone)) box.className = 'status ' + tone;
      set(q, 'stitle', esc(title)); set(q, 'stext', esc(text));
      set(q, 'fuel', Math.floor(sh.fuel) + ' / ' + st.fuelCap);
      const fb = q('fbar'); if (fb) fb.style.width = (sh.fuel / Math.max(1, st.fuelCap) * 100) + '%';
      const cu = sim.cargoUnits(sh);
      set(q, 'cargo', st.cargoCap ? fmt(cu) + ' / ' + st.cargoCap + (cu > 0.5 ? ' · ' + Object.entries(sh.cargo).map(([r, n]) => fmt(n) + ' ' + RES[r].name.toLowerCase()).join(', ') : '') : 'no cargo pods');
      if (cr) set(q, 'trips', String(cr.trips));
    };
    return { sig, html, bind };
  }

  wirePanel(w) {
    const sim = this.sim, a = sim.s.buildings[w.from], b = sim.s.buildings[w.to];
    const sig = 'w' + w.id;
    const carrier = { cable: 'Power cable', pipe: 'Pipe', belt: 'Conveyor' }[RES[w.res].carrier];
    const html = `<h2>${RES[w.res].name} ${carrier.toLowerCase()}<button class="x" data-a="close">×</button></h2>
      <div class="sub">${WORLDS[w.world].name}</div>
      <div class="kv"><span>From</span><span>${BUILDINGS[a.type].name}</span><span>To</span><span>${BUILDINGS[b.type].name}</span>
      <span>Flow</span><span data-k="flow"></span><span>Capacity</span><span>${sim.wireCap(w.res)} /s</span><span>Length</span><span>${fmt(w.length || 0)} m</span></div>
      <div class="actions"><button class="small warn" data-a="rmwire">Remove wire</button></div>`;
    return { sig, html, bind: q => { const e = q('flow'); if (e) e.textContent = fmt(w.flow || 0) + ' /s'; } };
  }

  featurePanel(f, world) {
    const sim = this.sim, w = sim.s.worlds[world];
    let title = '', body = '', act = '';
    if (f.type === 'vent') {
      title = 'Thermal vent';
      body = `<div class="sub">Steam and heat from deep below. ${sim.has('geo') ? 'A Geothermal Plant placed on it makes 20 energy/s.' : 'Research Geothermal Tap to build a Geothermal Plant here.'}</div>`;
    } else if (f.type === 'anomaly') {
      title = f.name;
      const done = w.recovered[f.fid];
      const reward = [f.rp ? f.rp + ' research' : '', f.credits ? f.credits + ' credits' : '', f.discovery ? 'a discovery: ' + DISCOVERY_NAMES[f.discovery] : ''].filter(Boolean).join(', ');
      body = done ? `<div class="sub">${f.text}</div><div class="status ok"><b>Recovered</b></div>` :
        `<div class="sub">Something unusual. Send a recovery drone to bring it in${reward ? ' (' + reward + ')' : ''}.</div>`;
      if (!done) act = `<button class="small orange" data-a="recover" ${w.colony ? '' : 'disabled'} data-tip="${w.colony ? 'Recover it now.' : 'Found a colony on this world first.'}">Recover</button>`;
    } else if (f.type === 'site') {
      title = 'Landing site'; body = '<div class="sub">Flat ground where a Colony Module can land.</div>';
    }
    const sig = 'f' + f.fid + (w.recovered[f.fid] ? 1 : 0) + w.colony;
    return { sig, html: `<h2>${title}<button class="x" data-a="close">×</button></h2><div class="sub">${WORLDS[world].name}</div>${body}<div class="actions"><button class="small" data-a="focusf">Focus</button>${act}</div>` };
  }

  onSelClick(e) {
    const btn = e.target.closest('[data-a]');
    if (!btn || btn.disabled) return;
    const a = btn.dataset.a, sim = this.sim, obj = this.selected(), g = this.g;
    g.audio.play('click');
    if (a === 'close') return this.select(null);
    if (!obj) return;
    switch (a) {
      case 'recipe': obj.recipe = btn.dataset.v; this.selSig = ''; break;
      case 'mine': {
        const r = sim.setMine(obj, btn.dataset.v);
        if (!r.ok) this.err(r.err);
        else if (r.removed > r.made) this.toast(`Now mining ${RES[btn.dataset.v].name.toLowerCase()}. Wire its output to something that uses it.`);
        this.selSig = '';
        break;
      }
      case 'upgrade': { const r = sim.upgradeObservatory(obj); if (!r.ok) this.err(r.err); break; }
      case 'design': this.openDesigner(obj.id); break;
      case 'station': return g.viewStation(obj.world);
      case 'launchst': {
        const r = sim.launchStation(obj.id);
        if (!r.ok) { this.err(r.err); break; }
        g.rig.goPlanet(obj.world, obj.dir, 7.5);
        break;
      }
      case 'cancelprint': sim.cancelPrint(obj); this.toast('Print cancelled. Parts stay in the Mill.'); break;
      case 'openship': this.select({ kind: 'ship', id: btn.dataset.v }); break;
      case 'wire': g.controls.startWire(obj.id); break;
      case 'move': g.controls.startMove(obj.id); break;
      case 'pause': obj.paused = !obj.paused; this.selSig = ''; break;
      case 'remove': g.controls.removeBuilding(obj.id); break;
      case 'focus': g.rig.goPlanet(obj.world, obj.dir, 5); break;
      case 'focusf': g.rig.goPlanet(this.sel.world, obj.dir, 5); break;
      case 'rmwire': sim.removeWire(obj.id); g.audio.play('remove'); this.select(null); break;
      case 'recover': {
        const r = sim.recoverAnomaly(this.sel.world, obj.fid);
        if (!r.ok) this.err(r.err);
        this.selSig = '';
        break;
      }
      case 'follow': g.followShip(obj.id); break;
      case 'plan': this.openPlanner(obj.id); break;
      case 'route': this.openRoute(obj.id); break;
      case 'emergency': { const r = sim.emergencyRefill(obj); if (!r.ok) this.err(r.err); else this.toast('Emergency Refill: +150 fuel for ' + esc(obj.name) + '.', 'good'); break; }
      case 'scrap': if (confirm('Scrap ' + obj.name + '? Its parts, cargo and fuel return to storage.')) { sim.scrapShip(obj.id); this.select(null); } break;
      case 'routepause': { const cr = sim.s.cargoRoutes[obj.route]; if (cr) cr.active = !cr.active; this.selSig = ''; break; }
      case 'routeclear': sim.removeCargoRoute(obj.route); this.selSig = ''; this.toast('Route cleared. ' + esc(obj.name) + ' will stay where it lands.'); break;
    }
    this.updateSel(true);
  }

  err(msg) { this.toast(esc(msg), 'bad'); this.g.audio.play('error'); }

  // ---------- System panel ----------
  updateSys() {
    if (this.g.rig.mode === 'planet') return;
    const sim = this.sim, s = sim.s;
    let html = `<h2>Helios system</h2><div class="sub">Click a world to fly there. Scroll in to land the camera.</div><h4>Worlds</h4>`;
    let uncharted = 0;
    for (const id of WORLD_ORDER) {
      const w = s.worlds[id], d = WORLDS[id];
      if (!w.discovered) { uncharted++; continue; }
      const dist = id === 'cinder' ? '' : ' · ' + Math.round(worldDistance('cinder', id)) + ' from Cinder';
      html += `<div class="wrow" data-world="${id}"><b>${d.name}</b>${w.colony ? '<span class="tag col">Colony</span>' : '<span class="tag">Charted</span>'}<small>${d.kind}${dist}</small><small>Gravity ${d.gravity} · Sunlight ${Math.round(d.solar * 100)}% · ${Object.entries(d.resources).map(([r, n]) => RES[r].name + ' ×' + n).join(', ')}</small><small>${d.challenge}</small></div>`;
    }
    if (uncharted) html += `<div class="wrow" style="cursor:default;opacity:0.7"><b>${uncharted} uncharted world${uncharted > 1 ? 's' : ''}</b><span class="tag unk">?</span><small>An Observatory charts them, nearest first.</small></div>`;
    const stations = Object.values(s.stations);
    if (stations.length) html += `<h4>Space stations</h4>`;
    for (const st of stations) html += `<div class="wrow" data-station="${st.world}"><b>${WORLDS[st.world].name} Station</b>${st.gate ? '<span class="tag gate">Gate</span>' : ''}${st.down > 0 ? '<span class="tag unk">Cooling</span>' : ''}<small>${st.modules.length} module${st.modules.length > 1 ? 's' : ''} · ${Math.floor(st.am)} / ${sim.stationHold(st)} antimatter</small></div>`;
    const ships = Object.values(s.ships);
    html += `<h4>Fleet</h4>`;
    if (!ships.length) html += `<div class="sub">No rockets yet. A Mill prints them onto a Launchpad.</div>`;
    for (const sh of ships) {
      const where = sh.state === 'docked' ? 'Docked on ' + WORLDS[sh.world].name : sh.state === 'cruise' ? 'Flying to ' + WORLDS[sh.to.world].name : sh.state === 'launch' ? 'Launching' : sh.state === 'land' ? 'Landing on ' + WORLDS[sh.to.world].name : 'In orbit';
      html += `<div class="wrow" data-ship="${sh.id}"><b>${esc(sh.name)}</b>${sh.route ? '<span class="tag route">Route</span>' : ''}<small>${where}</small></div>`;
    }
    const routes = Object.values(s.cargoRoutes);
    if (routes.length) {
      html += `<h4>Cargo routes</h4>`;
      for (const cr of routes) html += `<div class="wrow" data-ship="${cr.ship}"><b>${WORLDS[cr.stops[0].world].name} ⇄ ${WORLDS[cr.stops[1].world].name}</b><small>${cr.active ? 'Active' : 'Paused'} · ${cr.trips} round trips · ${esc(s.ships[cr.ship] ? s.ships[cr.ship].name : '')}</small></div>`;
    }
    if (html !== this.sysHtml) { this.sysHtml = html; $('syspanel').innerHTML = html; }
  }
  onSysClick(e) {
    const w = e.target.closest('[data-world]'), sh = e.target.closest('[data-ship]');
    const st = e.target.closest('[data-station]');
    if (st) { this.g.audio.play('click'); this.g.viewStation(st.dataset.station); }
    else if (w) { this.g.audio.play('click'); this.g.goWorld(w.dataset.world); }
    else if (sh) { this.g.audio.play('click'); this.select({ kind: 'ship', id: sh.dataset.ship }); this.g.followShip(sh.dataset.ship); }
  }

  // Labels for worlds and ships on the system map.
  updateMapLabels() {
    const g = this.g, rig = g.rig, s = this.sim.s, cam = g.camera;
    const root = $('labels');
    const show = rig.mode !== 'planet' && !g.stationOpen;
    const W = innerWidth, H = innerHeight;
    const seen = new Set();
    const taken = [];
    const place = (key, cls, html, pos, dy = 0, declutter = false) => {
      const p = pos.clone().project(cam);
      if (p.z > 1 || Math.abs(p.x) > 1.2 || Math.abs(p.y) > 1.2) return;
      const x = (p.x + 1) / 2 * W, y = (1 - p.y) / 2 * H + dy;
      // World labels give way to the ones already placed (planets before moons), so clusters stay readable.
      if (declutter) {
        if (taken.some(r => Math.abs(r[0] - x) < 74 && Math.abs(r[1] - y) < 30)) return;
        taken.push([x, y]);
      }
      let el = this.mapLabels.get(key);
      if (!el) { el = document.createElement('div'); root.appendChild(el); this.mapLabels.set(key, el); }
      if (el._html !== html) { el.innerHTML = html; el._html = html; }
      if (el.className !== cls) el.className = cls;
      el.style.display = '';
      el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`;
      seen.add(key);
    };
    if (show) {
      const rank = id => (s.worlds[id].colony ? 0 : 2) + (WORLDS[id].orbit ? 1 : 0);
      const order = WORLD_ORDER.filter(id => s.worlds[id].discovered).sort((a, b) => rank(a) - rank(b));
      const bp = g.brontes.position.clone().add(cam.up.clone().multiplyScalar(-30));
      place('w:brontes', 'wlbl unk', 'Brontes<small>gas giant</small>', bp, 4, true);
      for (const id of order) {
        const w = s.worlds[id];
        const pos = g.planets[id].group.position.clone();
        const off = WORLDS[id].radius * 1.25;
        const p2 = pos.clone().add(cam.up.clone().multiplyScalar(-off));
        place('w:' + id, 'wlbl', `${WORLDS[id].name}<small>${w.colony ? 'Colony' + (s.stations[id] ? ' · Station' : '') : 'Charted'}</small>`, p2, 4, true);
      }
      for (const sh of Object.values(s.ships)) {
        if (sh.state === 'docked') continue;
        const p = g.view.shipWorldPos(sh.id);
        if (!p) continue;
        const eta = sh.state === 'cruise' ? ' · ' + mmss(sh.cruiseTime - sh.phaseT + LAND_TIME) : '';
        place('s:' + sh.id, 'slbl' + (sh.route ? ' route' : ''), esc(sh.name) + eta, p, 10);
      }
    }
    if (rig.mode === 'planet' && s.stations[rig.world]) {
      // Name the station overhead, unless it is behind the world.
      const p = g.view.stations.worldPos(rig.world), c = g.planets[rig.world].group.position, d = p.clone().sub(cam.position), l = d.length();
      const k = c.clone().sub(cam.position).dot(d.normalize()), miss = c.distanceTo(cam.position.clone().addScaledVector(d, k));
      if (!(k > 0 && k < l && miss < WORLDS[rig.world].radius)) place('st:' + rig.world, 'slbl station', WORLDS[rig.world].name + ' Station', p, 14);
    }
    for (const [k, el] of this.mapLabels) if (!seen.has(k)) el.style.display = 'none';
  }

  // ---------- Modals ----------
  openModal(kind, html) {
    this.modal = kind;
    $('mbox').innerHTML = html;
    $('modal').classList.remove('hidden');
  }
  closeModal() { this.modal = null; $('modal').classList.add('hidden'); $('mbox').innerHTML = ''; }

  openResearch() {
    const sim = this.sim;
    const render = () => {
      let cols = '';
      for (const br of BRANCHES) {
        const nodes = RESEARCH.filter(n => n.branch === br).sort((a, b) => a.tier - b.tier);
        cols += `<div class="rcol"><h4>${br}</h4>` + nodes.map(n => {
          const st = sim.researchState(n);
          const reqs = [];
          for (const r of n.req) if (!sim.s.research[r]) reqs.push(techName(r));
          if (n.reqDiscovery && !sim.s.discoveries[n.reqDiscovery]) reqs.push('Discovery: ' + DISCOVERY_NAMES[n.reqDiscovery]);
          if (n.reqWorld && !sim.s.worlds[n.reqWorld].discovered) reqs.push('Chart ' + WORLDS[n.reqWorld].name);
          return `<div class="rnode ${st}" data-r="${n.id}"><b>${n.name}</b><p>${n.desc}</p>
            <div class="rc">${st === 'done' ? '✓ Researched' : n.cost + ' research' + (st === 'ready' ? ' · click to research' : '')}</div>
            ${reqs.length ? `<div class="req">Needs ${reqs.join(', ')}</div>` : ''}</div>`;
        }).join('') + `</div>`;
      }
      return `<div class="mhead"><div><h2>Research</h2><div class="msub">${Math.floor(sim.s.rp)} research points${sim.rates.rp > 0.01 ? ' · +' + fmt(sim.rates.rp) + '/s' : ''}. Research Labs study Components into points.</div></div><button class="x" data-a="close">×</button></div>
        <div class="mscroll"><div class="rtree">${cols}</div></div>`;
    };
    this.openModal('research', render());
    const box = $('mbox');
    box.onclick = e => {
      if (e.target.closest('[data-a="close"]')) return this.closeModal();
      const n = e.target.closest('[data-r]');
      if (!n) return;
      const r = sim.doResearch(n.dataset.r);
      if (!r.ok) { this.err(r.err); return; }
      box.innerHTML = render();
    };
    this.modalRefresh = () => { if (this.modal === 'research') { const sc = box.querySelector('.mscroll'); const top = sc ? sc.scrollTop : 0; box.innerHTML = render(); const sc2 = box.querySelector('.mscroll'); if (sc2) sc2.scrollTop = top; } };
  }

  // Rocket designer for a Mill.
  openDesigner(millId) {
    const sim = this.sim, D = this.design;
    const mill = sim.s.buildings[millId];
    if (!sim.has(MODULES[D.engine].unlock)) D.engine = 'kestrel';
    const engines = ['kestrel', 'hammer', 'torch', 'annihilator'];
    const presets = {
      colony: { engine: 'kestrel', engines: 1, tank: 2, bigtank: 0, pod: 1, bay: 0, colony: 1 },
      hauler: { engine: 'kestrel', engines: 1, tank: 2, bigtank: 0, pod: 2, bay: 0, colony: 0 },
      heavy: { engine: sim.has('hammer') ? 'hammer' : 'kestrel', engines: 2, tank: 0, bigtank: sim.has('tanks') ? 2 : 0, pod: 0, bay: sim.has('cargo') ? 1 : 0, colony: 0 },
    };
    if (!presets.heavy.bigtank) presets.heavy.tank = 3;
    if (!presets.heavy.bay) presets.heavy.pod = 3;
    const row = (k, name, desc, max, locked) => `<div class="mrow"><span class="grow">${name}<small>${desc}</small></span>
      <button class="pm" data-d="${k}" data-v="-1" ${D[k] <= 0 || locked ? 'disabled' : ''}>−</button><span class="n">${D[k]}</span><button class="pm" data-d="${k}" data-v="1" ${D[k] >= max || locked ? 'disabled' : ''}>+</button></div>`;
    const render = () => {
      const chk = sim.designCheck(D);
      const st = chk.st;
      const world = mill.world;
      let dests = '';
      for (const id of WORLD_ORDER) {
        if (id === world || !sim.s.worlds[id].discovered) continue;
        const empty = sim.legFuel(st, world, id, 0), full = sim.legFuel(st, world, id, st.cargoCap);
        const lift = sim.liftoff(st, world, st.cargoCap, st.fuelCap);
        const back = sim.legFuel({ ...st, dry: st.dry - (st.colony ? MODULES.colony.mass : 0) }, id, world, 0);
        const liftBack = sim.liftoff(st, id, st.cargoCap, st.fuelCap);
        const ok = empty <= st.fuelCap && lift.ok;
        dests += `<div class="dest ${ok ? '' : 'no'}"><span class="grow"><b>${WORLDS[id].name}</b><small>Fuel ${empty}${st.cargoCap ? ' (full cargo ' + full + ')' : ''} of ${st.fuelCap} · back ${back} · ${mmss(sim.travelTime(world, id) + LAUNCH_TIME + LAND_TIME)}</small></span>
          <span class="${ok ? 'ok' : 'no'}">${ok ? (liftBack.ok ? '✓' : '✓ one way') : '✗'}</span></div>`;
      }
      if (!dests) dests = '<div class="sub">No other worlds charted yet. Build an Observatory.</div>';
      const twr = WORLD_ORDER.filter(id => sim.s.worlds[id].discovered).map(id => {
        const l = sim.liftoff(st, id, st.cargoCap, st.fuelCap);
        return `<span>${WORLDS[id].name} liftoff</span><span class="${l.ok ? 'ok' : 'no'}">${l.twr.toFixed(2)} ${l.ok ? '✓' : '✗ (needs 1.15)'}</span>`;
      }).join('');
      const have = mill.stock;
      const costRows = Object.entries(st.cost).map(([r, n]) => { const got = (have[r] || 0) + sim.stock(world, r); return `<span>${resAmt(r, n)}</span><span class="${got >= n ? 'ok' : ''}">${fmt(got)} on hand</span>`; }).join('');
      const pad = sim.freeLaunchpad(world);
      const msg = chk.errs[0] || (!pad ? 'No free Launchpad on ' + WORLDS[world].name + '.' : mill.job ? 'This Mill is already printing.' : '');
      return `<div class="mhead"><div><h2>Mill · rocket designer</h2><div class="msub">Rockets print onto a free Launchpad from goods wired into this Mill or kept in storage.</div></div><button class="x" data-a="close">×</button></div>
      <div class="mscroll"><div class="dgrid">
        <div class="dcol"><canvas class="schem" id="schem" width="380" height="600"></canvas>
          <div style="margin-top:8px"><input type="text" id="dname" maxlength="22" placeholder="Name (optional)" value="${esc(D.name)}"></div>
          <div class="seg" style="margin-top:8px"><button data-p="colony">Colony ship</button><button data-p="hauler">Hauler</button><button data-p="heavy">Heavy</button></div></div>
        <div class="dcol"><h4>Engine</h4><div class="seg" style="margin-bottom:8px">${engines.map(e => { const lock = !sim.has(MODULES[e].unlock); return `<button data-e="${e}" class="${D.engine === e ? 'on' : ''}" ${lock ? 'disabled' : ''} data-tip="${esc(MODULES[e].desc + (lock ? ' Needs ' + techName(MODULES[e].unlock) + '.' : ''))}">${MODULES[e].name.replace(' Engine', '')}</button>`; }).join('')}</div>
          ${row('engines', 'Engines', MODULES[D.engine].thrust + ' thrust each', 4)}
          <h4>Tanks</h4>${row('tank', 'Small Tank', '100 fuel', 6)}${row('bigtank', 'Large Tank', sim.has('tanks') ? '250 fuel' : 'Needs Heavy Tanks', 6, !sim.has('tanks'))}
          <h4>Payload</h4>${row('pod', 'Cargo Pod', '50 goods', 6)}${row('bay', 'Large Cargo Bay', sim.has('cargo') ? '150 goods' : 'Needs Cargo Bays', 4, !sim.has('cargo'))}${row('colony', 'Colony Module', 'Unfolds into an outpost', 1)}
        </div>
        <div class="dcol"><h4>Performance</h4><div class="kv"><span>Dry mass</span><span>${fmt(st.dry)} t</span><span>Thrust</span><span>${st.thrust}</span><span>Fuel capacity</span><span>${st.fuelCap}</span><span>Cargo capacity</span><span>${st.cargoCap}</span>${twr}</div>
          <h4>Reachable from ${WORLDS[world].name}</h4>${dests}
          <h4>Parts</h4><div class="kv">${costRows}<span>Print time</span><span>${mmss((chk.mods.length + 1) * 3)}</span></div></div>
      </div></div>
      <div class="mfoot"><span class="msg ${msg ? 'bad' : 'ok'}">${msg || 'Ready to print onto the Launchpad.'}</span><button class="small go" data-a="print" ${msg ? 'disabled' : ''}>Print rocket</button></div>`;
    };
    const draw = () => {
      const c = document.getElementById('schem');
      if (!c) return;
      const x = c.getContext('2d'), W = c.width, H = c.height;
      x.clearRect(0, 0, W, H);
      const mods = sim.designModules(D);
      const parts = [];
      const eng = mods.filter(m => MODULES[m].kind === 'engine');
      for (const m of mods) if (MODULES[m].kind !== 'engine') parts.push(m);
      const hOf = m => m === 'bigtank' ? 70 : m === 'tank' ? 44 : m === 'bay' ? 64 : m === 'pod' ? 42 : m === 'colony' ? 64 : 40;
      const total = 50 + parts.reduce((a, m) => a + hOf(m), 0) + 24 + 54;
      const sc = Math.min(1.6, (H - 40) / total);
      x.save(); x.translate(W / 2, H - 20); x.scale(sc, sc);
      const body = (y, h, w, fill, stroke = '#3b261e') => { x.fillStyle = fill; x.strokeStyle = stroke; x.lineWidth = 3; x.beginPath(); x.roundRect(-w / 2, -y - h, w, h, 6); x.fill(); x.stroke(); };
      let y = 0;
      const ne = Math.max(1, eng.length);
      for (let i = 0; i < ne; i++) {
        const ox = (i - (ne - 1) / 2) * 26;
        x.fillStyle = D.engine === 'torch' ? '#c27a4a' : D.engine === 'annihilator' ? '#c58bff' : '#9aa0a6'; x.strokeStyle = '#3b261e'; x.lineWidth = 3;
        x.beginPath(); x.moveTo(ox - 9, -26); x.lineTo(ox + 9, -26); x.lineTo(ox + 15, 0); x.lineTo(ox - 15, 0); x.closePath(); x.fill(); x.stroke();
      }
      body(26, 24, 76, D.engine === 'annihilator' ? '#eadbc2' : D.engine === 'torch' ? '#2f4a63' : D.engine === 'hammer' ? '#5b5558' : '#b5533a');
      x.fillStyle = '#b5533a'; x.beginPath(); x.moveTo(-38, -26); x.lineTo(-58, 0); x.lineTo(-38, -10); x.fill(); x.beginPath(); x.moveTo(38, -26); x.lineTo(58, 0); x.lineTo(38, -10); x.fill();
      y = 50;
      for (const m of parts) {
        const h = hOf(m);
        if (m === 'tank' || m === 'bigtank') { body(y, h, m === 'bigtank' ? 84 : 76, '#eadbc2'); x.fillStyle = '#b5533a'; x.fillRect(-38, -y - h + 4, 76, 8); x.fillStyle = '#2f4a63'; x.fillRect(-38, -y - h / 2 - 3, 76, 6); }
        else if (m === 'pod' || m === 'bay') { body(y, h, m === 'bay' ? 92 : 78, '#f5ead8'); x.fillStyle = '#4f8f8c'; for (const k of [-1, 1]) x.fillRect(k * 18 - 8, -y - h + 8, 16, h - 16); }
        else if (m === 'colony') { body(y, h, 94, '#4f8f8c'); x.fillStyle = '#eadbc2'; x.beginPath(); x.arc(0, -y - h + 4, 40, Math.PI, 0); x.fill(); x.fillStyle = '#ffd890'; x.fillRect(-14, -y - h / 2, 28, 10); }
        y += h;
      }
      body(y, 24, 70, '#eadbc2'); x.fillStyle = '#ffd890'; x.fillRect(-14, -y - 16, 28, 8);
      y += 24;
      x.fillStyle = '#b5533a'; x.strokeStyle = '#3b261e'; x.beginPath(); x.moveTo(-35, -y); x.quadraticCurveTo(-30, -y - 40, 0, -y - 54); x.quadraticCurveTo(30, -y - 40, 35, -y); x.closePath(); x.fill(); x.stroke();
      x.restore();
    };
    const refresh = () => {
      const name = document.getElementById('dname');
      if (name) D.name = name.value;
      $('mbox').innerHTML = render(); draw();
    };
    this.openModal('designer', render());
    draw();
    const box = $('mbox');
    box.oninput = e => { if (e.target.id === 'dname') D.name = e.target.value; };
    box.onclick = e => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      this.g.audio.play('click');
      if (t.dataset.a === 'close') return this.closeModal();
      if (t.dataset.d) { D[t.dataset.d] = Math.max(0, D[t.dataset.d] + +t.dataset.v); if (t.dataset.d === 'engines') D.engines = Math.max(1, D.engines); return refresh(); }
      if (t.dataset.e) { D.engine = t.dataset.e; return refresh(); }
      if (t.dataset.p) { Object.assign(D, presets[t.dataset.p]); return refresh(); }
      if (t.dataset.a === 'print') {
        const r = sim.startPrint(millId, D);
        if (!r.ok) return this.err(r.err);
        D.name = '';
        this.closeModal();
        this.toast('Printing started. Keep Metal and Components flowing into the Mill.', 'good');
        this.g.audio.play('print');
      }
    };
    this.modalRefresh = () => { if (this.modal === 'designer') { const f = document.activeElement && document.activeElement.id === 'dname'; if (!f) refresh(); } };
  }

  // Launch planner for a docked rocket.
  openPlanner(shipId) {
    const sim = this.sim;
    const sh = sim.s.ships[shipId];
    if (!sh) return;
    const st0 = sim.shipStats(sh.modules);
    const plan = this.plan = { shipId, kind: st0.colony ? 'colony' : 'deliver', dest: null };
    const render = () => {
      const sh2 = sim.s.ships[shipId];
      if (!sh2 || sh2.state !== 'docked') return `<div class="mhead"><h2>Rocket not docked</h2><button class="x" data-a="close">×</button></div>`;
      const st = sim.shipStats(sh2.modules);
      const world = sh2.world;
      let dests = '';
      let any = false;
      for (const id of WORLD_ORDER) {
        if (id === world) continue;
        const w = sim.s.worlds[id];
        if (!w.discovered) continue;
        any = true;
        const chk = sim.missionCheck(sh2, { kind: plan.kind, dest: id, site: [0, 1, 0] });
        const ok = chk.ok;
        const dist = Math.round(worldDistance(world, id));
        const t = sim.travelTime(world, id) + LAUNCH_TIME + LAND_TIME;
        if (!plan.dest && ok) plan.dest = id;
        dests += `<div class="dest ${plan.dest === id ? 'on' : ''} ${ok ? '' : 'no'}" data-dest="${id}"><span class="grow"><b>${WORLDS[id].name}</b> ${w.colony ? '<span class="tag col">Colony</span>' : ''}
          <small>${dist} away · ${mmss(t)} flight${sim.gated(world, id) ? ' by wormhole' : ''} · gravity ${WORLDS[id].gravity} · needs ${chk.need ?? '?'} fuel</small>${ok ? '' : `<small class="no">${esc(chk.err)}</small>`}</span><span class="${ok ? 'ok' : 'no'}">${ok ? '✓' : '✗'}</span></div>`;
      }
      if (!any) dests = '<div class="sub">No other worlds charted yet. Build an Observatory to chart Luma, Cinder’s moon.</div>';
      const stock = sim.stockAll(world);
      const res = [...new Set([...Object.keys(stock), ...Object.keys(sh2.cargo)])].filter(r => r !== 'gas' && RES[r]).sort((a, b) => RES_ORDER.indexOf(a) - RES_ORDER.indexOf(b));
      const cu = sim.cargoUnits(sh2);
      const cargoRows = st.cargoCap ? res.map(r => `<div class="mrow"><span class="grow">${resAmt(r, sh2.cargo[r] || 0)}<small>${fmt(stock[r] || 0)} in storage</small></span>
        <button class="pm" data-c="${r}" data-v="-1000" ${(sh2.cargo[r] || 0) > 0 ? '' : 'disabled'}>«</button><button class="pm" data-c="${r}" data-v="-10" ${(sh2.cargo[r] || 0) > 0 ? '' : 'disabled'}>−</button>
        <button class="pm" data-c="${r}" data-v="10" ${(stock[r] || 0) > 0 && cu < st.cargoCap ? '' : 'disabled'}>+</button><button class="pm" data-c="${r}" data-v="1000" ${(stock[r] || 0) > 0 && cu < st.cargoCap ? '' : 'disabled'}>»</button></div>`).join('') || '<div class="sub">Nothing in storage here.</div>' : '<div class="sub">This rocket has no cargo pods.</div>';
      const chk = plan.dest ? sim.missionCheck(sh2, { kind: plan.kind, dest: plan.dest, site: [0, 1, 0] }) : { ok: false, err: 'Choose a destination.' };
      const fuelHere = sim.stock(world, 'fuel');
      const need = chk.need || 0;
      const short = Math.max(0, need - sh2.fuel - fuelHere);
      let msg = chk.ok ? (short > 0 ? 'Short of fuel: needs ' + need + ', ' + Math.floor(sh2.fuel) + ' aboard and ' + Math.floor(fuelHere) + ' in storage.' : '') : chk.err;
      const can = chk.ok && short <= 0;
      if (can && !msg) msg = plan.kind === 'colony' ? 'Ready. Choose where on ' + WORLDS[plan.dest].name + ' to land.' : 'Ready for launch to ' + WORLDS[plan.dest].name + '.';
      return `<div class="mhead"><div><h2>Plan launch · ${esc(sh2.name)}</h2><div class="msub">From ${WORLDS[world].name}. Fuel is drawn from storage on launch.</div></div><button class="x" data-a="close">×</button></div>
        <div class="mscroll"><div class="dgrid" style="grid-template-columns:1fr 1fr 1fr">
          <div class="dcol"><h4>Mission</h4><div class="seg" style="margin-bottom:8px">
            <button data-k2="colony" class="${plan.kind === 'colony' ? 'on' : ''}" ${st.colony ? '' : 'disabled'} data-tip="Land the Colony Module and found an outpost.">Found colony</button>
            <button data-k2="deliver" class="${plan.kind === 'deliver' ? 'on' : ''}" data-tip="Fly to a colony's landing pad and unload the cargo.">Supply run</button></div>
            <h4>Destination</h4>${dests}</div>
          <div class="dcol"><h4>Cargo · ${fmt(cu)} / ${st.cargoCap}</h4>${cargoRows}
            ${plan.kind === 'colony' ? '<div class="sub" style="margin-top:6px">Bring Metal and Components: the new outpost builds with what you carry.</div>' : ''}</div>
          <div class="dcol"><h4>Fuel</h4><div class="kv"><span>Aboard</span><span>${Math.floor(sh2.fuel)} / ${st.fuelCap}</span><span>In storage here</span><span>${Math.floor(fuelHere)}</span><span>This flight needs</span><span>${need || '-'}</span></div>
            <div class="bar fuel"><i style="width:${sh2.fuel / Math.max(1, st.fuelCap) * 100}%"></i></div>
            <div class="actions"><button class="small" data-a="fill">Fill tanks from storage</button><button class="small" data-a="emergency" ${sim.emergencyReady(sh2) ? '' : 'disabled'}>Emergency Refill +150</button></div>
            <div class="sub" style="margin-top:6px">Rockets need fuel for each leg. Wire a Refueler Station into the Launchpad, or keep a Gas Reservoir of fuel.</div></div>
        </div></div>
        <div class="mfoot"><span class="msg ${can ? 'ok' : 'bad'}">${esc(msg)}</span>
          ${plan.kind === 'colony' ? `<button class="small go" data-a="site" ${can ? '' : 'disabled'}>Choose landing site…</button>` : `<button class="small go" data-a="launch" ${can ? '' : 'disabled'}>Launch</button>`}</div>`;
    };
    this.openModal('planner', render());
    const box = $('mbox');
    const refresh = () => { box.innerHTML = render(); };
    box.onclick = e => {
      const t = e.target.closest('[data-dest],button');
      if (!t || t.disabled) return;
      this.g.audio.play('click');
      const sh2 = sim.s.ships[shipId];
      if (t.dataset.a === 'close') return this.closeModal();
      if (t.dataset.dest) { plan.dest = t.dataset.dest; return refresh(); }
      if (t.dataset.k2) { plan.kind = t.dataset.k2; plan.dest = null; return refresh(); }
      if (!sh2) return;
      if (t.dataset.c) {
        const r = t.dataset.c, v = +t.dataset.v;
        if (v > 0) sim.loadCargo(sh2, r, v); else sim.unloadCargo(sh2, r, -v);
        return refresh();
      }
      if (t.dataset.a === 'fill') { const st = sim.shipStats(sh2.modules); const got = sim.refuel(sh2, st.fuelCap); this.toast(got > 0 ? 'Loaded ' + Math.floor(got) + ' fuel.' : 'No fuel in storage here.', got > 0 ? 'good' : 'bad'); return refresh(); }
      if (t.dataset.a === 'emergency') { const r = sim.emergencyRefill(sh2); if (!r.ok) this.err(r.err); return refresh(); }
      if (t.dataset.a === 'launch') {
        const r = sim.launch(shipId, { kind: 'deliver', dest: plan.dest });
        if (!r.ok) return this.err(r.err);
        this.closeModal();
      }
      if (t.dataset.a === 'site') { this.closeModal(); this.g.controls.startSitePick(shipId, plan.dest); }
    };
    this.modalRefresh = () => { if (this.modal === 'planner') { const sc = box.querySelector('.mscroll'); const top = sc ? sc.scrollTop : 0; refresh(); const sc2 = box.querySelector('.mscroll'); if (sc2) sc2.scrollTop = top; } };
  }

  // Automated cargo route editor.
  openRoute(shipId) {
    const sim = this.sim;
    const sh = sim.s.ships[shipId];
    if (!sh) return;
    const others = WORLD_ORDER.filter(id => id !== sh.world && sim.s.worlds[id].colony);
    const R = this.route = { shipId, to: others[0] || null, loadA: {}, loadB: {} };
    const items = [...GOODS, 'fuel'];
    const render = () => {
      const sh2 = sim.s.ships[shipId];
      if (!sh2) return '';
      const st = sim.shipStats(sh2.modules);
      if (!others.length) return `<div class="mhead"><h2>Cargo route</h2><button class="x" data-a="close">×</button></div><div class="mscroll"><p>You need a second colony first. Land a Colony Module on another world.</p></div>`;
      const sumA = sumObj(R.loadA), sumB = sumObj(R.loadB);
      const col = (key, world) => {
        const L = R[key], stock = sim.stockAll(world);
        return items.map(r => `<div class="mrow"><span class="grow">${rdot(r)} ${RES[r].name}<small>${fmt(stock[r] || 0)} stored on ${WORLDS[world].name}</small></span>
          <button class="pm" data-l="${key}" data-r="${r}" data-v="-10" ${(L[r] || 0) > 0 ? '' : 'disabled'}>−</button><span class="n" style="width:34px">${L[r] || 0}</span><button class="pm" data-l="${key}" data-r="${r}" data-v="10" ${sumObj(L) + 10 <= st.cargoCap ? '' : 'disabled'}>+</button></div>`).join('');
      };
      const f1 = sim.legFuel(st, sh2.world, R.to, sumA), f2 = sim.legFuel(st, R.to, sh2.world, sumB);
      const ok = Math.max(f1, f2) <= st.fuelCap;
      const A = WORLDS[sh2.world].name, B = WORLDS[R.to].name;
      const notes = [];
      if (sim.stock(R.to, 'fuel') < f2) notes.push(`No fuel is stored on ${B}, so the rocket loads its fuel for the way back on ${A}.`);
      if (sim.stock(sh2.world, 'fuel') < f1 && sim.stock(R.to, 'fuel') >= f1) notes.push(`No fuel is stored on ${A}, so it loads its fuel for the way back on ${B}.`);
      if (sim.stock(sh2.world, 'fuel') + sh2.fuel < f1) notes.push(`It has ${Math.floor(sh2.fuel)} fuel aboard and needs ${f1} to leave ${A}: use Emergency Refill, or store fuel here.`);
      const fuelNote = () => '';
      return `<div class="mhead"><div><h2>Cargo route · ${esc(sh2.name)}</h2><div class="msub">The rocket flies back and forth forever, unloading everything it carries, loading what you choose and refuelling at each stop.</div></div><button class="x" data-a="close">×</button></div>
        <div class="mscroll"><div class="dgrid" style="grid-template-columns:1fr 1fr 1fr">
          <div class="dcol"><h4>Load at ${WORLDS[sh2.world].name} · ${sumA} / ${st.cargoCap}</h4>${col('loadA', sh2.world)}</div>
          <div class="dcol"><h4>Second stop</h4><div class="seg" style="margin-bottom:8px">${others.map(id => `<button data-to="${id}" class="${R.to === id ? 'on' : ''}">${WORLDS[id].name}</button>`).join('')}</div>
            <h4>Load at ${WORLDS[R.to].name} · ${sumB} / ${st.cargoCap}</h4>${col('loadB', R.to)}</div>
          <div class="dcol"><h4>Fuel per leg</h4><div class="kv"><span>Out to ${B}</span><span>${f1}${fuelNote()}</span><span>Back to ${A}</span><span>${f2}</span><span>Tanks hold</span><span>${st.fuelCap}</span><span>Round trip</span><span>${mmss(2 * (cruiseTime(sh2.world, R.to) + LAUNCH_TIME + LAND_TIME + 6))}</span></div>
            ${notes.map(n => `<div class="sub" style="margin-top:6px">${n}</div>`).join('')}
            <div class="sub" style="margin-top:6px">Load goods at both stops so every leg carries something useful. Fuel loaded as cargo feeds rockets and Thermal Generators at the other end.</div></div>
        </div></div>
        <div class="mfoot"><span class="msg ${ok ? 'ok' : 'bad'}">${ok ? 'Both legs are in range.' : 'Out of range: add tanks in a new rocket design.'}</span><button class="small go" data-a="start" ${ok ? '' : 'disabled'}>Start route</button></div>`;
    };
    this.openModal('route', render());
    const box = $('mbox');
    box.onclick = e => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      this.g.audio.play('click');
      if (t.dataset.a === 'close') return this.closeModal();
      if (t.dataset.to) { R.to = t.dataset.to; R.loadB = {}; }
      if (t.dataset.l) { const L = R[t.dataset.l]; L[t.dataset.r] = Math.max(0, (L[t.dataset.r] || 0) + +t.dataset.v); if (!L[t.dataset.r]) delete L[t.dataset.r]; }
      if (t.dataset.a === 'start') {
        const sh2 = sim.s.ships[shipId];
        const r = sim.createCargoRoute(shipId, [{ world: sh2.world, load: R.loadA }, { world: R.to, load: R.loadB }]);
        if (!r.ok) return this.err(r.err);
        this.closeModal();
        this.toast('Cargo route started: ' + WORLDS[sh2.world].name + ' ⇄ ' + WORLDS[R.to].name + '.', 'good');
        this.updateSel(true);
        return;
      }
      box.innerHTML = render();
    };
    this.modalRefresh = null;
  }

  // ---------- Menus ----------
  openMenu(main = false) {
    const g = this.g;
    const has = g.hasSave();
    const el = $('menu');
    el.classList.remove('hidden');
    el.innerHTML = `<div class="panel mmenu">
      <h1>Rustbound 2</h1><div class="tag2">Colonies of Helios</div>
      ${main ? `<button class="big" data-m="continue" ${has ? '' : 'disabled'}>Continue</button><button class="big ${has ? 'alt' : ''}" data-m="new">New game</button>`
        : `<button class="big" data-m="resume">Resume</button><button class="big alt" data-m="save">Save game</button><button class="big alt" data-m="load" ${has ? '' : 'disabled'}>Load last save</button><button class="big alt" data-m="new">New game</button>`}
      <button class="big alt" data-m="settings">Settings</button>
      <button class="big alt" data-m="help">How to play</button>
      <div class="note">${has && g.saveInfo() ? 'Last save: ' + g.saveInfo() : 'The game saves itself every 30 seconds.'}</div></div>`;
    el.onclick = e => {
      const b = e.target.closest('[data-m]');
      if (!b || b.disabled) return;
      g.audio.start(); g.audio.play('click');
      const m = b.dataset.m;
      if (m === 'resume') this.closeMenu();
      else if (m === 'continue' || m === 'load') { if (g.loadGame()) this.closeMenu(); else this.err('Could not load the save.'); }
      else if (m === 'new') {
        if (!main && !confirm('Start a new game? Unsaved progress in this game is lost.')) return;
        g.newGame(); this.closeMenu();
      } else if (m === 'save') { g.saveGame(); this.toast('Game saved.', 'good'); this.closeMenu(); }
      else if (m === 'settings') this.openSettings(main);
      else if (m === 'help') this.openHelp(main);
    };
    this.menuOpen = true;
    this.menuMain = main;
  }
  closeMenu() { $('menu').classList.add('hidden'); this.menuOpen = false; $('hud').classList.remove('hidden'); }

  openSettings(main) {
    const g = this.g, st = g.settings;
    const el = $('menu');
    el.innerHTML = `<div class="panel mmenu" style="width:420px"><h1 style="font-size:28px">Settings</h1>
      <div class="setrow"><span>Music</span><input type="range" min="0" max="100" id="s-music" value="${Math.round(st.music * 100)}"><span id="s-mv">${Math.round(st.music * 100)}</span></div>
      <div class="setrow"><span>Sound effects</span><input type="range" min="0" max="100" id="s-sfx" value="${Math.round(st.sfx * 100)}"><span id="s-sv">${Math.round(st.sfx * 100)}</span></div>
      <div class="setrow"><span>Graphics</span><select id="s-gfx"><option value="high" ${st.gfx === 'high' ? 'selected' : ''}>High (bloom, shadows)</option><option value="low" ${st.gfx === 'low' ? 'selected' : ''}>Fast</option></select><span></span></div>
      <div class="setrow"><span>Building labels</span><label class="check"><input type="checkbox" id="s-labels" ${st.labels ? 'checked' : ''}> Show rates (L)</label><span></span></div>
      <div class="setrow"><span>Tooltips</span><label class="check"><input type="checkbox" id="s-tips" ${st.tips ? 'checked' : ''}> Hover tooltips</label><span></span></div>
      <button class="big" data-m="back">Back</button></div>`;
    el.oninput = e => {
      if (e.target.id === 's-music') { st.music = e.target.value / 100; $('s-mv').textContent = e.target.value; }
      if (e.target.id === 's-sfx') { st.sfx = e.target.value / 100; $('s-sv').textContent = e.target.value; g.audio.setVolumes(st.music, st.sfx); g.audio.play('coin'); }
      g.audio.setVolumes(st.music, st.sfx);
      g.saveSettings();
    };
    el.onchange = e => {
      if (e.target.id === 's-gfx') { st.gfx = e.target.value; g.applyGraphics(); }
      if (e.target.id === 's-labels') { st.labels = e.target.checked; g.view.showLabels = st.labels; }
      if (e.target.id === 's-tips') st.tips = e.target.checked;
      g.saveSettings();
    };
    el.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { g.audio.play('click'); el.oninput = el.onchange = null; this.openMenu(main); } };
  }

  openHelp(main) {
    const el = $('menu');
    el.innerHTML = `<div class="panel mmenu" style="width:620px;max-height:88vh;overflow-y:auto"><h1 style="font-size:28px">How to play</h1><div class="help">
      <h4>The colony</h4><p>Buy buildings from the colony shop on the left and place them on the planet. Credits pay for everything, and removing a building refunds it in full, so experiment freely.</p>
      <p>Solar Panels make energy. Drills make ore anywhere on the ground. Every spot on a world holds the same materials, but each world has its own mix and yields. A Metal Refinery turns ore and energy into metal, and a Metal Exporter sells it for credits. Fabricators make Components for research and rockets.</p>
      <h4>Wires and conveyors</h4><p>Resources travel between coloured ports: cables carry energy, pipes carry gas and fuel, conveyors carry goods. New buildings auto-connect to their neighbours. Use the Wire tool (W) to draw your own: click the building that makes something, then the one that needs it. Click open ground on the way to bend the route around lava or crevasses. Right-click a wire to remove it.</p>
      <h4>When something stalls</h4><p>Click a building. Its status card names the exact problem, and the supplier or wire at fault glows on the map, even on the far side of the world.</p>
      <h4>Night</h4><p>Worlds turn. Solar Panels stop at night, so Battery Banks keep the colony running until sunrise.</p>
      <h4>Rockets and colonies</h4><p>Research Orbital Rocketry, build a Mill, and wire Metal and Components into it. Design a rocket with an engine, fuel tanks, cargo and a Colony Module, then print it onto the Launchpad. A Refueler Station wired into the pad fills it with fuel. Plan the launch, pick a landing site, and found an outpost. Automated cargo routes then fly goods between colonies on their own.</p>
      <h4>Space stations</h4><p>Research Orbital Assembly and build a Space Station Launcher, one for each colony. It packs a kit of Metal, Components and Fuel, then you press Launch. In orbit the station grows module by module, and the layout matters: Solar Wings like open space, Antimatter Farms resonate side by side, and Radiators work best touching something hot.</p>
      <p>Antimatter can be sold in orbit for 200 credits, or sent down to the launcher, where a Freight Exporter sells it for 250. It also builds Annihilation Engines and Wormhole Gates. Overdrive fills a bonus pot faster and faster while heat climbs. Bank it before 100% heat, or lose the pot. Asteroid Nets bring passing rocks in, and clicking one yourself doubles the haul.</p>
      <h4>The Helios system</h4><p>Ten worlds to settle: Cinder and its moon Luma, Ferrum and its moon Shard, Viridia, Nix, and the four moons of the gas giant Brontes: Ember, Zephyr, Opal and Bastion. An Observatory charts them nearest first, and Long-Range Optics reaches Brontes. Moons circle their planets, but a trip between two worlds always costs the same fuel and time.</p>
      <h4>Controls</h4><p>Drag to turn the world (any direction, even underneath). Right-drag to rotate and tilt. Scroll to zoom; zoom far out for the Helios map (M). Space pauses. R rotates while placing, otherwise opens Research. Shift-click places several. Esc cancels. W wire · G move · X remove · L labels · F follow or focus · O Overdrive on a station.</p>
      </div><button class="big" data-m="back">Back</button></div>`;
    el.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { this.g.audio.play('click'); this.openMenu(main); } };
  }

  // ---------- Events ----------
  onEvent(type, d) {
    const g = this.g, sim = this.sim, s = sim.s, au = g.audio;
    const here = w => g.rig.mode === 'planet' && g.rig.world === w;
    this.onStationEvent(type, d);
    switch (type) {
      case 'built': if (here(d.b.world)) au.play('built'); break;
      case 'sold': if (here(d.b.world) && performance.now() - this.lastMoneySound > 900) { this.lastMoneySound = performance.now(); au.play('coin'); } break;
      case 'reveal': {
        const f = d.f;
        const what = f.type === 'vent' ? 'Thermal vent' : f.name;
        this.toast(`Observatory charted a ${esc(what)} on ${WORLDS[d.world].name}.`, 'good', { button: { label: 'View', fn: () => { g.rig.goPlanet(d.world, f.dir, 6); this.select({ kind: 'feature', world: d.world, fid: f.fid }); } } });
        au.play('discover');
        break;
      }
      case 'discovery': this.toast(`Discovery: ${DISCOVERY_NAMES[d.id]}. New research is available.`, 'good', { big: true }); au.play('research'); break;
      case 'worldDiscovered': {
        g.ensurePlanet(d.world);
        this.toast(`New world charted: <b>${WORLDS[d.world].name}</b>, ${WORLDS[d.world].kind.toLowerCase()}.`, 'good', { big: true, button: { label: 'View', fn: () => g.goWorld(d.world) } });
        au.play('discover');
        break;
      }
      case 'recovered': this.toast(`Recovered ${esc(d.f.name)}. ${d.f.text}`, 'good', { big: true, dur: 8000 }); au.play('discover'); break;
      case 'upgraded': this.toast('Observatory upgraded: it observes twice as fast.', 'good'); au.play('built'); break;
      case 'research': this.toast(`Researched <b>${d.node.name}</b>. ${d.node.desc}`, 'good'); au.play('research'); this.shopSig = ''; break;
      case 'printed': {
        this.toast(`Rocket <b>${esc(d.ship.name)}</b> is ready on the Launchpad.`, 'good', { big: true, button: { label: 'Open', fn: () => { this.select({ kind: 'ship', id: d.ship.id }); g.rig.goPlanet(d.pad.world, d.pad.dir, 6); } } });
        au.play('built');
        break;
      }
      case 'launch': {
        const sh = d.ship;
        if (here(sh.from.world)) au.play('launch');
        if (!sh.route) this.toast(`${esc(sh.name)} launched for ${WORLDS[sh.to.world].name}.`, '', { button: { label: 'Follow', fn: () => g.followShip(sh.id) } });
        break;
      }
      case 'landed': {
        const sh = d.ship;
        if (here(sh.world)) au.play('land');
        if (!sh.route) this.toast(`${esc(sh.name)} landed on ${WORLDS[sh.world].name}.`, 'good', { button: { label: 'View', fn: () => { const p = s.buildings[sh.pad]; g.rig.goPlanet(sh.world, p ? p.dir : undefined, 6); this.select({ kind: 'ship', id: sh.id }); } } });
        break;
      }
      case 'colony': {
        this.toast(`Outpost founded on <b>${WORLDS[d.world].name}</b>! Its hub stores goods and powers the first buildings.`, 'good', { big: true, dur: 8000, button: { label: 'View', fn: () => { const h = s.buildings[d.hubId]; g.rig.goPlanet(d.world, h ? h.dir : undefined, 7); } } });
        au.play('colony');
        break;
      }
      case 'unloaded': if (!d.ship.route) this.toast(`${esc(d.ship.name)} unloaded its cargo on ${WORLDS[d.ship.world].name}.`); break;
      case 'trip': this.toast(`Cargo route ${WORLDS[d.cr.stops[0].world].name} ⇄ ${WORLDS[d.cr.stops[1].world].name}: round trip ${d.cr.trips} complete.`); au.play('coin'); break;
      case 'objective': {
        this.toast(`Objective complete: <b>${d.o.title}</b> · +${d.o.reward} credits`, 'good', { big: true });
        au.play('objective');
        this.objHtml = '';
        break;
      }
      case 'removed': au.play('remove'); break;
      case 'emergency': au.play('built'); break;
      case 'printCancel': break;
    }
    if (this.modalRefresh && ['research', 'printed', 'landed', 'colony', 'discovery', 'worldDiscovered'].includes(type)) this.modalRefresh();
  }

  update(dt) {
    const T = this.timers;
    for (const k in T) T[k] -= dt;
    if (T.top <= 0) { T.top = 0.25; this.updateTop(); }
    if (T.shop <= 0) { T.shop = 0.5; this.updateShop(); this.updateObjective(); }
    if (T.sel <= 0) { T.sel = 0.3; this.updateSel(false); }
    if (T.sys <= 0) { T.sys = 0.6; this.updateSys(); }
    if ((T.st = (T.st || 0) - dt) <= 0 || !!this.g.stationOpen !== !!this.st) { T.st = 0.15; this.updateStation(false); }
    this.updateMapLabels();
  }
}
Object.assign(UI.prototype, stationUI);
