// DOM interface in the Rustbound style: wallet and resource bar, colony shop, selection panel,
// objective card, system panel, research tree and menus. Rockets live in rocketui.js, stations in stationui.js.
import {
  RES, GOODS, BUILDINGS, BUILD_ORDER, CATEGORIES, RESEARCH, BRANCHES, SIGNALS, WORLDS, WORLD_ORDER, OBJECTIVES,
  EXPORT_PRICES, OBSERVATORY_UPGRADE, OBSERVE_TIME, DISCOVERY_NAMES, RECIPES, RES_ORDER, realDistance,
} from './data.js';
import { fmt, sumObj } from './sim.js';
import { terrainOf } from './terrain.js';
import { STATUS_TONE } from './view.js';
import { stationUI } from './stationui.js';
import { rocketUI, signalWave, mmss } from './rocketui.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coin = n => `<span class="res"><i class="coin sm"></i>${n}</span>`;
const rdot = r => `<i style="background:${RES[r] ? RES[r].color : '#ccc'}"></i>`;
const resAmt = (r, n) => `<span class="res">${rdot(r)}${fmt(n)} ${RES[r].name}</span>`;
const techName = id => (RESEARCH.find(r => r.id === id) || {}).name || id;

export class UI {
  constructor(game) {
    this.g = game;
    this.cat = 'power';
    this.sel = null;
    this.selSig = '';
    this.timers = { top: 0, shop: 0, sel: 0, obj: 0, sys: 0 };
    this.modal = null;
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
      const sg = e.target.closest('[data-sig]');
      if (sg) { this.g.audio.play('click'); return this.openSignals(null, sg.dataset.sig); }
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
    this.initRockets();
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
    $('worldname').textContent = this.specOn ? 'Spectating' : inSystem ? 'Helios system' : WORLDS[w].name + (this.g.stationOpen ? ' Station' : '');
    const colony = s.worlds[w].colony;
    $('daynight').textContent = inSystem || colony ? '' : (s.worlds[w].discovered ? 'No colony yet' : '');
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
    $('btn-map').classList.toggle('on', inSystem && !this.specOn);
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
    if (!colony) parts.unshift(`<div class="card"><p>${s.worlds[w].discovered ? 'No colony here yet. A rocket sent to the ' + SIGNALS[w].name + ' founds one.<br><button class="small orange" style="margin-top:6px" data-sig="' + w + '">Launch a rocket</button>' : 'Uncharted.'}</p></div>`);
    if (sig !== this.shopSig) { this.shopSig = sig; $('cards').innerHTML = parts.join(''); }
  }

  // ---------- Objective ----------
  updateObjective() {
    const sim = this.sim, o = sim.currentObjective();
    let html;
    if (!o) html = `<div class="otag">All objectives complete</div><h3>The Helios network hums</h3><p>Every world feeds the others. Keep expanding: more repeat launches, faster engines, richer exports.</p>`;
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
    const sig = [b.id, b.status, b.built >= 1, b.paused, b.recipe, b.mine, b.level, b.shipId, b.auto && b.auto.dest + b.auto.active, ins.length, outs.length, canRm, s.credits >= OBSERVATORY_UPGRADE.cost, Object.keys(s.research).length, ex.tone, b.type === 'launcher' && [sim.kitReady(b), !!b.launch, !!sim.station(b.world)]].join('|');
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
    if (d.pad) typeHtml += this.padHtml(b);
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
        ${b.type !== 'hub' ? `<button class="small" data-a="move" ${b.shipId ? 'disabled' : ''}>Move</button>` : ''}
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
        if (b.type === 'solar') kv.push(['Sunlight', Math.round(sim.solarMult(b.world) * 100) + '%'], ['Output', fmt(b.genRate || 0) + ' energy/s']);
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
      if (d.pad) {
        this.padBind(b, (k, v) => set(q, k, v));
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
      title = 'Landing site'; body = '<div class="sub">Flat ground where a rocket can land and found an outpost.</div>';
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
      case 'signals': this.openSignals(obj.id); break;
      case 'specship': return g.spectate(btn.dataset.v);
      case 'repeatpause': sim.setRepeat(obj, !obj.auto.active); this.selSig = ''; break;
      case 'repeatclear': sim.clearRepeat(obj); this.selSig = ''; this.toast('This pad stopped repeating.'); break;
      case 'station': return g.viewStation(obj.world);
      case 'launchst': {
        const r = sim.launchStation(obj.id);
        if (!r.ok) { this.err(r.err); break; }
        g.rig.goPlanet(obj.world, obj.dir, 7.5);
        break;
      }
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
      case 'follow': return g.spectate(obj.id);
      case 'cancellaunch': {
        const r = sim.cancelLaunch(obj.id);
        if (!r.ok) this.err(r.err); else this.toast('Launch cancelled. Refunded ' + (obj.price || 0).toLocaleString('en-US') + ' credits.');
        break;
      }
      case 'clearship': sim.clearRocket(obj.id); break;
    }
    this.updateSel(true);
  }

  err(msg) { this.toast(esc(msg), 'bad'); this.g.audio.play('error'); }

  // ---------- System panel ----------
  updateSys() {
    if (this.g.rig.mode === 'planet') return;
    const sim = this.sim, s = sim.s;
    let html = `<h2>Helios system</h2><div class="sub">Click a world to fly there. Point at one and scroll in to land the camera.</div><h4>Worlds</h4>`;
    let uncharted = 0;
    for (const id of WORLD_ORDER) {
      const w = s.worlds[id], d = WORLDS[id];
      if (!w.discovered) { uncharted++; continue; }
      const dist = id === 'cinder' ? '' : ' · ' + Math.round(realDistance('cinder', id)).toLocaleString() + ' from Cinder';
      html += `<div class="wrow" data-world="${id}"><b>${d.name}</b>${w.colony ? '<span class="tag col">Colony</span>' : '<span class="tag">Charted</span>'}<small>${d.kind}${dist}</small><small>Gravity ${d.gravity} · Sunlight ${Math.round(d.solar * 100)}% · ${Object.entries(d.resources).map(([r, n]) => RES[r].name + ' ×' + n).join(', ')}</small><small>${d.challenge}</small><span class="wsig">${signalWave(id, 48, 18)}<b class="grow">${SIGNALS[id].name}</b>${Object.values(s.buildings).some(b => BUILDINGS[b.type].pad && b.world !== id) ? `<button class="small orange" data-sig="${id}">Launch</button>` : ''}</span></div>`;
    }
    if (uncharted) html += `<div class="wrow" style="cursor:default;opacity:0.7"><b>${uncharted} uncharted world${uncharted > 1 ? 's' : ''}</b><span class="tag unk">?</span><small>An Observatory charts them, nearest first.</small></div>`;
    const stations = Object.values(s.stations);
    if (stations.length) html += `<h4>Space stations</h4>`;
    for (const st of stations) html += `<div class="wrow" data-station="${st.world}"><b>${WORLDS[st.world].name} Station</b>${st.gate ? '<span class="tag gate">Gate</span>' : ''}${st.down > 0 ? '<span class="tag unk">Cooling</span>' : ''}<small>${st.modules.length} module${st.modules.length > 1 ? 's' : ''} · ${Math.floor(st.am)} / ${sim.stationHold(st)} antimatter</small></div>`;
    const ships = Object.values(s.ships);
    html += `<h4>Rockets</h4>`;
    if (!ships.length) html += `<div class="sub">None in flight. Press Launch on a world to send one there.</div>`;
    for (const sh of ships) html += `<div class="wrow" data-ship="${sh.id}"><b>${esc(sh.name)}</b>${sh.auto ? '<span class="tag route">Repeat</span>' : ''}<small>${SIGNALS[sh.to.world].name} · ${this.flightText(sh)[0]}${sh.state === 'docked' || sh.state === 'orbit' ? '' : ' · ' + mmss(sim.flightEta(sh))}</small></div>`;
    const reps = sim.repeats();
    if (reps.length) html += `<h4>Repeat launches</h4>`;
    for (const b of reps) html += `<div class="wrow" data-pad="${b.id}"><b>${WORLDS[b.world].name} → ${WORLDS[b.auto.dest].name}</b><small>${Object.entries(b.auto.cargo).map(([r, n]) => fmt(n) + ' ' + RES[r].name.toLowerCase()).join(', ')} · ${b.auto.trips} delivered${b.auto.wait ? ' · waiting' : ''}</small></div>`;
    if (html !== this.sysHtml) { this.sysHtml = html; $('syspanel').innerHTML = html; }
  }
  onSysClick(e) {
    const sg = e.target.closest('[data-sig]'), pd = e.target.closest('[data-pad]'), pad = pd && this.sim.s.buildings[pd.dataset.pad];
    if (sg) { this.g.audio.play('click'); return this.openSignals(null, sg.dataset.sig); }
    if (pad) { this.g.audio.play('click'); this.g.rig.goPlanet(pad.world, pad.dir, 6); return this.select({ kind: 'building', id: pad.id }); }
    const w = e.target.closest('[data-world]'), sh = e.target.closest('[data-ship]');
    const st = e.target.closest('[data-station]');
    if (st) { this.g.audio.play('click'); this.g.viewStation(st.dataset.station); }
    else if (w) { this.g.audio.play('click'); this.g.goWorld(w.dataset.world); }
    else if (sh) { this.g.audio.play('click'); this.g.spectate(sh.dataset.ship); }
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
      const bp = g.brontes.position.clone().add(cam.up.clone().multiplyScalar(-30 * g.mapScale('brontes')));
      place('w:brontes', 'wlbl unk', 'Brontes<small>gas giant</small>', bp, 4, true);
      for (const id of order) {
        const w = s.worlds[id];
        const pos = g.planets[id].group.position.clone();
        const off = WORLDS[id].radius * 1.25 * g.mapScale(id);
        const p2 = pos.clone().add(cam.up.clone().multiplyScalar(-off));
        place('w:' + id, 'wlbl', `${WORLDS[id].name}<small>${SIGNALS[id].name}${w.colony ? ' · Colony' + (s.stations[id] ? ' · Station' : '') : ''}</small>`, p2, 4, true);
      }
      for (const sh of Object.values(s.ships)) {
        if (sh.state === 'docked' || sh.state === 'prep' || rig.follow && rig.follow.ship === sh.id) continue;
        const p = g.view.shipWorldPos(sh.id);
        if (!p) continue;
        place('s:' + sh.id, 'slbl' + (sh.auto ? ' route' : ''), SIGNALS[sh.to.world].name + ' · ' + (sh.state === 'orbit' ? 'waiting' : mmss(this.sim.flightEta(sh))), p, 10);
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
      <p>Solar Panels make energy. Drills make ore anywhere on the ground. Every spot on a world holds the same materials, but each world has its own mix and yields. A Metal Refinery turns ore and energy into metal, and a Metal Exporter sells it for credits. Fabricators make Components for research and export.</p>
      <h4>Wires and conveyors</h4><p>Resources travel between coloured ports: cables carry energy, pipes carry gas and fuel, conveyors carry goods. New buildings auto-connect to their neighbours. Use the Wire tool (W) to draw your own: click the building that makes something, then the one that needs it. Click open ground on the way to bend the route around lava or crevasses. Right-click a wire to remove it.</p>
      <h4>When something stalls</h4><p>Click a building. Its status card names the exact problem, and the supplier or wire at fault glows on the map, even on the far side of the world.</p>
      <h4>Power</h4><p>Solar Panels work all the time, anywhere on a world. Worlds far from Helios get weaker sunlight. Battery Banks save spare energy for when your machines need more than the panels make.</p>
      <h4>Rockets and signals</h4><p>Every world in Helios sends out its own signal, and an Observatory picks them up. Research Orbital Rocketry, click the Launchpad and press Launch a rocket. Choose a signal, such as the Icy Signal for Nix, and pay for the launch. Signals from farther away cost more and take longer to reach.</p>
      <p>The first rocket to a world founds an outpost there. After that, rockets deliver the cargo you load. With Repeat Launches researched, a pad keeps sending the same cargo on its own and pays for each launch. Press Spectate to ride along with any rocket, and switch between the Cinematic, Chase and Free cameras.</p>
      <h4>Space stations</h4><p>Research Orbital Assembly and build a Space Station Launcher, one for each colony. It packs a kit of Metal, Components and Fuel, then you press Launch. In orbit the station grows module by module, and the layout matters: Solar Wings like open space, Antimatter Farms resonate side by side, and Radiators work best touching something hot.</p>
      <p>Antimatter can be sold in orbit for 200 credits, or sent down to the launcher, where a Freight Exporter sells it for 250. It also builds Wormhole Gates, which make rockets cheap and almost instant. Overdrive fills a bonus pot faster and faster while heat climbs. Bank it before 100% heat, or lose the pot. Asteroid Nets bring passing rocks in, and clicking one yourself doubles the haul.</p>
      <h4>The Helios system</h4><p>Ten worlds to settle: Cinder and its moon Luma, Ferrum and its moon Shard, Viridia, Nix, and the four moons of the gas giant Brontes: Ember, Zephyr, Opal and Bastion. An Observatory charts them nearest first, and Long-Range Optics reaches Brontes. Moons circle their planets, but a trip between two worlds always costs the same and takes the same time.</p>
      <h4>Controls</h4><p>Drag to turn the world (any direction, even underneath). Right-drag to rotate and tilt. Scroll to zoom; zoom far out for the Helios map (M). Space pauses. R rotates while placing, otherwise opens Research. Shift-click places several. Esc cancels. W wire · G move · X remove · L labels · V rockets · F spectate or focus · O Overdrive on a station.</p>
      </div><button class="big" data-m="back">Back</button></div>`;
    el.onclick = e => { const b = e.target.closest('[data-m]'); if (b) { this.g.audio.play('click'); this.openMenu(main); } };
  }

  // ---------- Events ----------
  onEvent(type, d) {
    const g = this.g, sim = this.sim, s = sim.s, au = g.audio;
    const here = w => g.rig.mode === 'planet' && g.rig.world === w;
    const watching = sh => g.rig.mode === 'follow' && g.rig.follow && g.rig.follow.ship === sh.id;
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
      case 'launchBought': {
        const sh = d.ship;
        if (here(sh.world)) au.play('print');
        break;
      }
      case 'launch': if (here(d.ship.from.world) || watching(d.ship)) au.play('launch'); break;
      case 'landed': {
        const sh = d.ship;
        if (here(sh.world) || watching(sh)) au.play('land');
        if (!sh.auto && sh.mission.kind !== 'colony' && !watching(sh)) this.toast(`${esc(sh.name)} landed on ${WORLDS[sh.world].name}.`, 'good', { button: { label: 'View', fn: () => { const p = s.buildings[sh.pad]; g.rig.goPlanet(sh.world, p ? p.dir : undefined, 6); } } });
        break;
      }
      case 'colony': {
        this.toast(`Outpost founded on <b>${WORLDS[d.world].name}</b>! Its hub stores goods and powers the first buildings.`, 'good', { big: true, dur: 8000, button: { label: 'View', fn: () => { const h = s.buildings[d.hubId]; g.rig.goPlanet(d.world, h ? h.dir : undefined, 7); } } });
        au.play('colony');
        break;
      }
      case 'trip': this.toast(`${SIGNALS[d.ship.to.world].name}: repeat delivery ${d.pad.auto.trips} complete.`); au.play('coin'); break;
      case 'objective': {
        this.toast(`Objective complete: <b>${d.o.title}</b> · +${d.o.reward} credits`, 'good', { big: true });
        au.play('objective');
        this.objHtml = '';
        break;
      }
      case 'removed': au.play('remove'); break;
    }
    if (this.modalRefresh && ['research', 'landed', 'launch', 'rocketGone', 'colony', 'discovery', 'worldDiscovered'].includes(type)) this.modalRefresh();
  }

  update(dt) {
    const T = this.timers;
    for (const k in T) T[k] -= dt;
    if (T.top <= 0) { T.top = 0.25; this.updateTop(); }
    if (T.shop <= 0) { T.shop = 0.5; this.updateShop(); this.updateObjective(); }
    if (T.sel <= 0) { T.sel = 0.3; this.updateSel(false); }
    if (T.sys <= 0) { T.sys = 0.6; this.updateSys(); }
    if ((T.st = (T.st || 0) - dt) <= 0 || !!this.g.stationOpen !== !!this.st) { T.st = 0.15; this.updateStation(false); }
    if ((T.fl = (T.fl || 0) - dt) <= 0) { T.fl = 0.1; this.updateFlights(); this.updateSpectate(); }
    if (this.modal === 'signals' && (T.sig = (T.sig || 0) - dt) <= 0) { T.sig = 0.5; this.modalRefresh(); }
    this.updateMapLabels();
  }
}
Object.assign(UI.prototype, stationUI, rocketUI);
