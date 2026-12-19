// The station screen: module shop, layout board and control dock. Mixed into UI.
import { WORLDS, RESEARCH, RES } from './data.js';
import { fmt } from './sim.js';
import { STATION_MODULES, MODULE_ORDER, GRID, ANTIMATTER_ORBIT_PRICE, STATION_COUNTDOWN, STATION_FLIGHT } from './station.js';

const $ = id => document.getElementById(id);
const coin = n => `<span class="res"><i class="coin sm"></i>${n}</span>`;
const techName = id => (RESEARCH.find(r => r.id === id) || {}).name || id;
const am = n => n >= 10 ? n.toFixed(0) : n.toFixed(1);
const ICON = {
  core: '<circle cx="12" cy="12" r="7.5"/><circle cx="12" cy="12" r="3" class="f"/>',
  truss: '<path d="M3 8h18M3 16h18M3 8l6 8 6-8 6 8"/>',
  wing: '<rect x="3" y="4" width="7" height="16" rx="1"/><rect x="14" y="4" width="7" height="16" rx="1"/><path d="M10 12h4M3 9.500h7M3 14.500h7M14 9.500h7M14 14.500h7"/>',
  radiator: '<path d="M5 4v16M9.700 4v16M14.300 4v16M19 4v16M3 12h18"/>',
  farm: '<ellipse cx="12" cy="12" rx="9" ry="3.800"/><ellipse cx="12" cy="12" rx="3.800" ry="9"/><circle cx="12" cy="12" r="2" class="f"/>',
  vault: '<rect x="4" y="5" width="16" height="14" rx="3"/><path d="M9 5v14M15 5v14"/><path d="M4 13h16v4H4z" class="f"/>',
  reactor: '<path d="M12 3l8 4.500v9L12 21l-8-4.500v-9z"/><path d="M13 7l-4 6h3l-1 4 4-6h-3z" class="f"/>',
  beam: '<path d="M4 4h16l-5 7H9z"/><path d="M12 11v10M8 13l-2 7M16 13l2 7"/>',
  lab: '<path d="M9 3h6M10 3v6l-5 9c-.600 1.500.300 3 2 3h10c1.700 0 2.600-1.500 2-3l-5-9V3"/><path d="M7.500 15h9l1.500 4H6z" class="f"/>',
  net: '<path d="M4 5c2 9 5 14 8 14s6-5 8-14zM4 5h16M9 5c0 6 1 11 3 14M15 5c0 6-1 11-3 14M5.500 10h13"/>',
  gate: '<circle cx="12" cy="12" r="9"/><path d="M12 6a6 6 0 1 1-6 6c0-2.500 2-4 4-4s3.500 1.500 3.500 3.500S12 14 11 14"/>',
};
const icon = t => `<svg viewBox="0 0 24 24" class="sticon">${ICON[t]}</svg>`;
const SWITCHABLE = ['farm', 'reactor', 'beam', 'lab', 'net', 'gate'];

export const stationUI = {
  initStation() {
    this.st = null;
    $('stshop').addEventListener('click', e => {
      const c = e.target.closest('[data-part]');
      if (!c || !this.st) return;
      this.g.audio.play('click');
      const t = c.dataset.part, st = this.sim.station(this.st.world);
      if (!st) return;
      if (this.st.pick === t) this.st.pick = null;
      else { const why = this.sim.canAddModule(st, t); if (why) return this.err(why); this.st.pick = t; this.st.sel = null; }
      this.st.hover = null;
      this.updateStation(true);
    });
    const board = $('stboard');
    board.addEventListener('click', e => {
      const cell = e.target.closest('[data-x]'), btn = e.target.closest('[data-s]');
      if (btn && !btn.disabled) return this.stationAct(btn.dataset.s);
      if (cell) this.stationCell(+cell.dataset.x, +cell.dataset.y);
    });
    board.addEventListener('mouseover', e => {
      const cell = e.target.closest('[data-x]');
      if (!this.st) return;
      const h = cell && cell.classList.contains('free') ? { x: +cell.dataset.x, y: +cell.dataset.y } : null;
      this.setStationHover(h);
    });
    board.addEventListener('mouseleave', () => this.st && this.setStationHover(null));
    $('stdock').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (b && !b.disabled) this.stationAct(b.dataset.s); });
  },

  openStation(world) {
    this.select(null);
    this.st = { world, pick: null, sel: null, hover: null };
    this.stSig = {};
    this.updateStation(true);
  },
  leaveStation() {
    if (this.st && this.st.pick) { this.st.pick = null; this.st.hover = null; return this.updateStation(true); }
    if (this.st && this.st.sel) { this.st.sel = null; return this.updateStation(true); }
    const w = this.g.stationOpen, pad = this.sim.launcherOn(w);
    if (pad) this.g.rig.goPlanet(w, pad.dir, WORLDS[w].radius * 0.8); else this.g.goWorld(w);
  },
  // Clicks on the 3D station do the same as clicks on the board.
  stationClick(pk) {
    if (!this.st) return;
    if (pk && pk.kind === 'socket') return this.stationCell(pk.cell.x, pk.cell.y);
    const st = this.sim.station(this.st.world), m = pk && pk.kind === 'station' && pk.world === this.st.world && st && st.modules.find(q => q.id === pk.id);
    if (m) return this.stationCell(m.x, m.y);
    if (!pk) { this.st.sel = null; this.updateStation(true); }
  },
  stationPoint(pk) {
    if (this.st) this.setStationHover(pk && pk.kind === 'socket' && pk.world === this.st.world ? pk.cell : null);
  },
  setStationHover(h) {
    const o = this.st.hover;
    if ((o && o.x) === (h && h.x) && (o && o.y) === (h && h.y)) return;
    this.st.hover = h;
    this.updateStation(false);
  },
  stationCell(x, y) {
    const S = this.st, sim = this.sim, st = sim.station(S.world);
    if (!st) return;
    const m = sim.stationAt(st, x, y);
    if (m) { this.g.audio.play('click'); S.pick = null; S.hover = null; S.sel = S.sel === m.id ? null : m.id; return this.updateStation(true); }
    if (!S.pick) { if (sim.stationFree(st, x, y)) this.toast('Pick a module on the left, then a + to attach it.'); return; }
    const r = sim.addModule(S.world, S.pick, x, y);
    if (!r.ok) return this.err(r.err);
    // Keep the part in hand while another one is affordable, so wings and trusses go up quickly.
    if (sim.canAddModule(st, S.pick)) { S.pick = null; S.sel = r.m.id; }
    S.hover = null;
    // Step back as the station grows.
    const f = this.g.rig.follow;
    f.distGoal = Math.max(f.distGoal, this.g.stationDist(S.world));
    this.updateStation(true);
  },
  stationAct(a) {
    const S = this.st, sim = this.sim, w = S && S.world, st = S && sim.station(w), g = this.g;
    if (a === 'leave') { this.st.pick = null; this.st.sel = null; g.audio.play('click'); return this.leaveStation(); }
    if (!st) return;
    const m = st.modules.find(q => q.id === S.sel);
    let r = { ok: true };
    switch (a) {
      case 'overdrive':
        if (st.od) r = sim.stopOverdrive(w);
        else { r = sim.startOverdrive(w); if (r.ok && g.speed > 1) { g.setSpeed(1); this.toast('Overdrive runs at normal speed, so you can watch the heat.'); } }
        break;
      case 'send': r = sim.dropAntimatter(w); break;
      case 'sell': r = sim.sellFromOrbit(w); if (r.ok) { g.audio.play('coin'); this.toast('Sold ' + am(r.n) + ' antimatter in orbit for ' + Math.round(r.credits) + ' credits.', 'good'); } break;
      case 'auto': st.auto = !st.auto; g.audio.play('click'); break;
      case 'toggle': if (m) { m.off = !m.off; sim.updateStation(st, 0); g.audio.play('click'); } break;
      case 'unbuild': if (m) { r = sim.removeModule(w, m.id); if (r.ok) S.sel = null; } break;
    }
    if (!r.ok) return this.err(r.err);
    this.updateStation(true);
  },

  updateStation(force) {
    const open = this.g.stationOpen, hud = $('hud');
    hud.classList.toggle('station', !!open);
    if (!open) { if (this.st) { this.st = null; this.g.view.stations.hover = null; } return; }
    if (!this.st) return;
    const S = this.st, sim = this.sim, w = S.world, st = sim.station(w), sig = this.stSig;
    const put = (id, html) => { if (force || sig[id] !== html) { sig[id] = html; const el = $(id), top = el.scrollTop; el.innerHTML = html; el.scrollTop = top; } };
    const head = `<h2>${WORLDS[w].name} Station<button class="small" data-s="leave">Back to ${WORLDS[w].name}</button></h2>`;
    if (!st) {
      const b = sim.launcherOn(w), L = b && b.launch;
      this.g.view.stations.hover = null;
      put('stshop', `<h2>Station modules</h2><div class="sub">They unlock once the core is in orbit.</div>`);
      put('stboard', head + `<div class="status info"><b>${!L ? 'No station yet' : L.t < STATION_COUNTDOWN ? 'T minus ' + Math.ceil(STATION_COUNTDOWN - L.t) : 'Climbing to orbit'}</b><span>The core unfolds when it gets there.</span></div>`);
      put('stdock', `<div class="bar green" style="flex:1"><i style="width:${L ? Math.round(L.t / (STATION_COUNTDOWN + STATION_FLIGHT) * 100) : 0}%"></i></div>`);
      return;
    }
    if (S.sel && !st.modules.some(m => m.id === S.sel)) S.sel = null;
    if (S.pick && sim.canAddModule(st, S.pick)) { S.pick = null; S.hover = null; }
    this.g.view.stations.hover = S.pick || S.sel ? { world: w, type: S.pick, x: S.hover ? S.hover.x : undefined, y: S.hover ? S.hover.y : undefined, sel: S.sel } : null;

    // Module shop.
    put('stshop', `<h2>Station modules</h2><div class="sub">Pick one, then click a green +. Where it goes matters.</div>` + MODULE_ORDER.map(t => {
      const d = STATION_MODULES[t], why = sim.canAddModule(st, t), locked = d.unlock && !sim.has(d.unlock);
      return `<div class="card part${locked ? ' locked' : ''}${why ? ' cant' : ''}${S.pick === t ? ' active' : ''}" data-part="${t}">
        <h3><span class="stico" style="background:${d.color}">${icon(t)}</span>${d.name}</h3>
        <span class="price">${coin(d.cost)}${d.am ? `<span class="res"><i style="background:${RES.antimatter.color}"></i>${d.am}</span>` : ''}</span>
        <p>${d.desc}</p>${locked ? `<div class="lock">Research: ${techName(d.unlock)}</div>` : ''}</div>`;
    }).join(''));

    // Layout board.
    const cells = [];
    for (let y = -GRID; y <= GRID; y++) for (let x = -GRID; x <= GRID; x++) {
      const m = sim.stationAt(st, x, y), at = `data-x="${x}" data-y="${y}"`;
      if (m) {
        const d = STATION_MODULES[m.type], bad = !!m.note;
        cells.push(`<button class="stc mod${bad ? ' idle' : ''}${S.sel === m.id ? ' sel' : ''}${STATION_MODULES[m.type].hot && m.k > 0 ? ' hot' : ''}" ${at} style="background:${d.color}" data-tip="<b>${d.name}</b>${sim.moduleStatus(st, m)}">${icon(m.type)}${bad ? '<em>!</em>' : ''}</button>`);
      } else if (sim.stationFree(st, x, y)) {
        const p = S.pick && sim.previewModule(st, S.pick, x, y);
        cells.push(`<button class="stc free${p ? ' aim' + (p.good ? ' good' : p.poor ? ' poor' : '') : ''}${S.hover && S.hover.x === x && S.hover.y === y ? ' on' : ''}" ${at} ${p && p.tip ? `data-tip="${p.tip}"` : ''}>${p ? p.short || '+' : '+'}</button>`);
      } else cells.push('<i class="stc"></i>');
    }
    const m = st.modules.find(q => q.id === S.sel);
    let detail;
    if (m) {
      const d = STATION_MODULES[m.type];
      detail = `<div class="sect">${d.name}</div><div class="sttext">${sim.moduleStatus(st, m)}</div><div class="sub">${d.desc}</div><div class="actions">
        ${SWITCHABLE.includes(m.type) ? `<button class="small" data-s="toggle">${m.off ? 'Switch on' : 'Switch off'}</button>` : ''}
        ${m.type === 'core' ? '' : `<button class="small warn" data-s="unbuild" data-tip="Full refund.">Remove · ${coin(d.cost)}</button>`}</div>`;
    } else if (S.pick) {
      const p = S.hover && sim.previewModule(st, S.pick, S.hover.x, S.hover.y);
      detail = `<div class="sect">Placing ${STATION_MODULES[S.pick].name}</div><div class="sttext">${p && p.tip ? p.tip : 'Click a + here or on the station. Esc puts it back.'}</div>`;
    } else detail = `<div class="sub">Click a module for details. Wings, farms and radiators all work better in the right spot.</div>`;
    put('stboard', head + `<div class="stgrid">${cells.join('')}</div>${detail}`);

    // Control dock.
    const I = st.info, hold = I.hold, net = I.heatIn - I.cool, farms = st.modules.some(q => q.type === 'farm');
    const heat = Math.round(st.heat), hb = heat > 75 ? 'bad' : heat > 45 ? 'warn' : '';
    const shown = st.od ? st.od.pot : 0;
    const odLabel = st.od ? `Bank ${shown.toFixed(1)}` : st.down > 0 ? `Cooling ${Math.ceil(st.down)} s` : st.odWait > 0 ? `Ready in ${Math.ceil(st.odWait)} s` : 'Overdrive';
    const pad = sim.launcherOn(w), spare = st.am - sim.stationReserve(st);
    const made = I.made - I.burn;
    put('stdock', `
      <div class="gauge" data-tip="<b>Energy</b>Made and used per second. Farms soak up everything the other modules leave."><label>Energy</label><b>${fmt(I.use)} / ${fmt(I.gen)}</b><div class="bar blue"><i style="width:${Math.min(100, I.use / Math.max(1, I.gen) * 100)}%"></i></div><small>${I.rp ? '+' + fmt(I.rp) + ' research/s' : st.beam > 0.5 ? fmt(st.beam) + '/s beamed down' : 'used / made per s'}</small></div>
      <div class="gauge ${hb}" data-tip="<b>Heat</b>Farms and reactors make it, the core and Radiators shed it. At 100% farms and reactors shut down to cool."><label>Heat</label><b>${heat}%</b><div class="bar heat"><i style="width:${heat}%"></i></div><small>${net > 0.05 ? 'rising ' + fmt(net) + '/s' : heat > 0 ? 'falling ' + fmt(-net) + '/s' : fmt(I.heatIn) + ' made, sheds ' + fmt(I.cool)}</small></div>
      <div class="gauge" data-tip="<b>Antimatter</b>Held in magnetic bottles. Containment Vaults hold more."><label>Antimatter</label><b>${am(st.am)} / ${hold}</b><div class="bar anti"><i style="width:${st.am / hold * 100}%"></i></div><small>${made ? (made > 0 ? '+' : '') + (made * 60).toFixed(1) + '/min' : farms ? 'farms idle' : 'no farms yet'}</small></div>
      <div class="dockbtns">
        ${farms ? `<button class="od${st.od ? ' live' : ''}${st.od && heat > 75 ? ' panic' : ''}" data-s="overdrive" ${!st.od && (st.down > 0 || st.odWait > 0) ? 'disabled' : ''} data-tip="<b>Overdrive (O)</b>Farms make more and more antimatter, up to 6 times as much, while heat climbs faster and faster. Bank the pot before 100% heat, or the field breaks and the pot is lost.">${odLabel}</button>` : ''}
        <div class="row"><button class="small" data-s="send" ${spare >= 0.1 && pad ? '' : 'disabled'} data-tip="${pad ? 'Drop up to 20 antimatter to the launcher in a capsule. A Freight Exporter sells it for 250 each.' : 'Capsules need a Space Station Launcher on the ground.'}">Send down</button>
        <button class="small" data-s="sell" ${spare >= 0.01 ? '' : 'disabled'} data-tip="Passing traders pay ${ANTIMATTER_ORBIT_PRICE} credits each.">Sell · ${coin(Math.round(Math.max(0, spare) * ANTIMATTER_ORBIT_PRICE))}</button>
        <button class="small${st.auto ? ' go' : ''}" data-s="auto" data-tip="Send a capsule down on its own whenever 10 are ready.">Auto ${st.auto ? 'on' : 'off'}</button></div>
      </div>`);
  },

  // ---------- Launcher panel ----------
  launcherHtml(b) {
    const sim = this.sim, st = sim.station(b.world), w = WORLDS[b.world].name;
    if (b.built < 1) return '';
    if (st) return `<div class="actions"><button class="small orange" data-a="station">Open ${w} Station</button></div>`;
    if (b.launch) return `<div class="actions"><button class="small orange" data-a="station">Ride along</button></div>`;
    return `<div class="sect">Station kit</div><div class="kv" data-k="kit"></div><div class="bar green"><i data-k="kitbar" style="width:0"></i></div>
      <div class="actions"><button class="small go" data-a="launchst" ${sim.kitReady(b) ? '' : 'disabled'}>Launch station</button></div>
      <div class="sub" style="margin-top:6px">One station for each colony.</div>`;
  },
  launcherBind(b, q) {
    const kit = q('kit');
    if (!kit) return;
    const html = Object.entries(this.sim.stationKit(b.world)).map(([r, n]) => `<span class="res"><i style="background:${RES[r].color}"></i>${RES[r].name}</span><span>${Math.floor((b.kit && b.kit[r]) || 0)} / ${n}</span>`).join('');
    if (kit.innerHTML !== html) kit.innerHTML = html;
    q('kitbar').style.width = Math.round(this.sim.kitProgress(b) * 100) + '%';
  },

  onStationEvent(type, d) {
    const g = this.g, au = g.audio, sim = this.sim, w = d.world, name = w && WORLDS[w].name;
    const open = g.stationOpen === w, near = open || (g.rig.mode === 'planet' && g.rig.world === w);
    const view = { label: 'View', fn: () => g.viewStation(w) };
    switch (type) {
      case 'stationCountdown': if (near) au.play('alert'); break;
      case 'stationLiftoff': if (near) au.play('launch'); this.toast(`Liftoff! ${name} Station is climbing to orbit.`, 'good', open ? {} : { button: { label: 'Ride along', fn: () => g.viewStation(w) } }); break;
      case 'stationUp':
        au.play('colony');
        this.toast(`<b>${name} Station</b> is open. Add Solar Wings first, then see what else fits.`, 'good', { big: true, dur: 8000, button: open ? undefined : view });
        if (!open && near && g.controls.mode === 'select' && !this.modal) g.viewStation(w);
        break;
      case 'stationModule': if (near) au.play('place'); break;
      case 'stationModuleRemoved': if (near) au.play('remove'); break;
      case 'stationOverdrive': au.play('print'); break;
      case 'stationBanked': au.play('coin'); this.toast(`Banked ${d.pot.toFixed(1)} antimatter from the Overdrive.`, 'good'); break;
      case 'stationBreach': au.play('alert'); this.toast(`Containment broke on ${name} Station! ${d.lost.toFixed(1)} antimatter flashed into light. Farms restart in 30 s.`, 'bad', { big: true }); break;
      case 'stationHot': au.play('alert'); this.toast(`${name} Station overheated and its farms shut down. It needs more Radiators.`, 'bad', { button: open ? undefined : view }); break;
      case 'capsuleDrop': if (near && !d.auto) au.play('land'); break;
      case 'capsule': if (!d.auto) { this.toast(`${am(d.n)} antimatter landed on ${name}.` + (d.sold > 0.05 ? ` ${am(d.sold)} did not fit in storage and was sold.` : ''), 'good'); au.play('built'); } break;
      case 'stationGate': {
        const others = Object.values(sim.s.stations).filter(q => q.gate && q.world !== w).map(q => WORLDS[q.world].name);
        if (!others.length) break;
        if (d.on) { this.toast(`Wormhole open: <b>${name} ⇄ ${others.join(', ')}</b>. Rockets cross in seconds.`, 'good', { big: true }); au.play('discover'); }
        else this.toast(`The wormhole at ${name} closed. Its gate needs 60 energy/s.`, 'bad', { button: open ? undefined : view });
        break;
      }
      case 'rock': if (open) { this.toast(`Asteroid passing: ${sim.rockLabel(d.rock)}. Click it to bring home double!`); au.play('print'); } break;
      case 'rockCaught':
        if (d.byHand) { this.toast(`Caught it! ${sim.rockLabel(d.rock, d.n)}.`, 'good'); au.play('objective'); }
        else if (open) this.toast(`The net hauled in ${sim.rockLabel(d.rock, d.n)}.`);
        break;
    }
  },
};
