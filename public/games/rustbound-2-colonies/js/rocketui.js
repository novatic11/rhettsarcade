// Rocket interface: the launch screen where you pick a signal, the list of rockets in flight, and the spectator view.
// Mixed into UI, like stationui.js.
import { RES, GOODS, RES_ORDER, SIGNALS, WORLDS, WORLD_ORDER, BUILDINGS, realDistance } from './data.js';
import { fmt, sumObj, PREP_TIME } from './sim.js';

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const coin = n => `<span class="res"><i class="coin sm"></i>${n}</span>`;
const num = n => Math.round(n).toLocaleString('en-US');
export const mmss = s => { s = Math.max(0, Math.round(s)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };

// The signal's own wave, as a small drawing.
export function signalWave(id, w = 64, h = 26) {
  const s = SIGNALS[id];
  if (!s) return `<svg class="wave" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="M2 ${h / 2}H${w - 2}" stroke="#a08c7c" stroke-width="2" stroke-dasharray="3 4"/></svg>`;
  let d = '';
  for (let i = 0; i <= 64; i++) {
    const f = i / 64, a = f * s.waves * Math.PI * 2, saw = Math.asin(Math.sin(a)) * 2 / Math.PI;
    const y = (Math.sin(a) * (1 - s.shape) + saw * s.shape) * s.amp * Math.sin(f * Math.PI);
    d += (i ? 'L' : 'M') + (2 + f * (w - 4)).toFixed(1) + ' ' + (h / 2 - y * (h / 2 - 2)).toFixed(1);
  }
  return `<svg class="wave" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
}
const VIEWS = [['auto', 'Cinematic'], ['chase', 'Chase'], ['free', 'Free']];
const goodsText = o => Object.entries(o).map(([r, n]) => fmt(n) + ' ' + RES[r].name.toLowerCase()).join(', ');

export const rocketUI = {
  // ---------- Launch screen ----------
  openSignals(padId, dest) {
    const sim = this.sim, s = sim.s;
    const pads = Object.values(s.buildings).filter(b => BUILDINGS[b.type].pad && b.built >= 1);
    if (!pads.length) return this.err('Build a Launchpad first.');
    // Without a pad to start from, use the cheapest free one for this destination.
    const order = (a, b) => (sim.padBusy(a) ? 1 : 0) - (sim.padBusy(b) ? 1 : 0) || (dest ? sim.rocketPrice(a.world, dest) - sim.rocketPrice(b.world, dest) : 0) || (a.type === 'launchpad' ? 0 : 1) - (b.type === 'launchpad' ? 0 : 1);
    let pad = s.buildings[padId] || pads.filter(b => b.world !== dest).sort(order)[0] || pads[0];
    const plan = { pad: pad.id, dest: dest && dest !== pad.world ? dest : null, cargo: {}, repeat: false };

    const render = () => {
      pad = s.buildings[plan.pad];
      if (!pad) return `<div class="mhead"><h2>That pad is gone</h2><button class="x" data-a="close">×</button></div>`;
      const ids = WORLD_ORDER.filter(id => id !== pad.world && s.worlds[id].discovered).sort((a, b) => sim.flightTime(pad.world, a) - sim.flightTime(pad.world, b));
      const unknown = WORLD_ORDER.filter(id => id !== pad.world && !s.worlds[id].discovered).length;
      const rows = ids.map(id => {
        const sg = SIGNALS[id], price = sim.rocketPrice(pad.world, id);
        return `<button class="sig${plan.dest === id ? ' on' : ''}" data-dest="${id}" style="--sig:${sg.color}">${signalWave(id)}
          <span class="grow"><b>${sg.name}</b><small>${WORLDS[id].name} · ${num(realDistance(pad.world, id))} away${s.worlds[id].colony ? '' : ' · no colony yet'}${sim.gated(pad.world, id) ? ' · wormhole' : ''}</small></span>
          <span class="sigt"><b>${mmss(sim.flightTime(pad.world, id))}</b><small>flight</small></span><span class="sigp${s.credits >= price ? '' : ' no'}">${coin(num(price))}</span></button>`;
      }).join('') + (unknown ? `<div class="sig off">${signalWave(null)}<span class="grow"><b>${unknown} unknown signal${unknown > 1 ? 's' : ''}</b><small>An Observatory picks them up one by one.</small></span></div>` : '');
      const hold = sim.rocketHold(pad), used = sumObj(plan.cargo), stock = sim.stockAll(pad.world);
      const items = [...GOODS, 'fuel'].filter(r => (stock[r] || 0) >= 1 || plan.cargo[r]).sort((a, b) => RES_ORDER.indexOf(a) - RES_ORDER.indexOf(b));
      const cargo = items.map(r => {
        const n = plan.cargo[r] || 0, more = used < hold && (plan.repeat || n < Math.floor(stock[r] || 0));
        return `<div class="mrow"><span class="grow"><span class="res"><i style="background:${RES[r].color}"></i>${RES[r].name}</span><small>${fmt(Math.floor(stock[r] || 0))} in storage</small></span>
          <button class="pm" data-c="${r}" data-v="-25" ${n ? '' : 'disabled'} aria-label="Less ${RES[r].name}">−</button><span class="n" style="width:34px">${fmt(n)}</span><button class="pm" data-c="${r}" data-v="25" ${more ? '' : 'disabled'} aria-label="More ${RES[r].name}">+</button><button class="pm" data-c="${r}" data-v="9999" ${more ? '' : 'disabled'} aria-label="Fill with ${RES[r].name}">»</button></div>`;
      }).join('') || '<div class="sub">Nothing is stored here yet. A rocket can fly empty.</div>';
      const chk = sim.launchCheck(pad, plan);
      const founding = plan.dest && !s.worlds[plan.dest].colony;
      const canRepeat = sim.has('autoroute') && plan.dest && !founding && used > 0;
      const why = !sim.has('autoroute') ? 'Needs the research Repeat Launches.' : founding ? 'The first flight founds the colony. Repeat works after that.' : !used ? 'Load some cargo to repeat.' : 'This pad launches again after every delivery, as soon as the cargo and credits are ready. Each launch is paid for.';
      const msg = !chk.ok ? chk.err : founding ? 'This rocket will found an outpost on ' + WORLDS[plan.dest].name + '.' : used ? 'Delivers ' + fmt(used) + ' cargo to ' + WORLDS[plan.dest].name + '.' : 'The rocket will fly empty. Load cargo to deliver something.';
      return `<div class="mhead"><div><h2>Launch a rocket</h2><div class="msub">Choose a signal and the rocket flies to it. Signals from farther away cost more and take longer.</div></div><button class="x" data-a="close">×</button></div>
        <div class="mscroll"><div class="lgrid"><div class="dcol"><h4>Signals</h4>${rows}</div>
          <div class="dcol">${pads.length > 1 ? `<h4>Launch from</h4><select id="lfrom" style="width:100%;margin-bottom:10px">${pads.map(b => `<option value="${b.id}" ${b.id === pad.id ? 'selected' : ''}>${WORLDS[b.world].name} · ${BUILDINGS[b.type].name}${sim.padBusy(b) ? ' (busy)' : ''}</option>`).join('')}</select>` : ''}
            <h4>Cargo · ${fmt(used)} / ${hold}</h4>${cargo}
            ${founding ? '<div class="sub">The rocket carries an Outpost Hub. Goods you load go into it.</div>' : ''}
            <label class="check${canRepeat ? '' : ' dim'}" data-tip="${esc(why)}"><input type="checkbox" id="lrepeat" ${plan.repeat && canRepeat ? 'checked' : ''} ${canRepeat ? '' : 'disabled'}> Repeat this launch</label></div>
        </div></div>
        <div class="mfoot"><span class="msg ${chk.ok ? 'ok' : 'bad'}">${esc(msg)}</span>
          <label class="check" style="margin:0"><input type="checkbox" id="lspec" ${this.spectateNext ? 'checked' : ''}> Spectate</label>
          ${founding ? `<button class="small" data-a="site" ${chk.ok ? '' : 'disabled'}>Pick landing spot</button>` : ''}
          <button class="small go big" data-a="launch" ${chk.ok ? '' : 'disabled'}>Launch${plan.dest ? ' · ' + num(chk.price) : ''}</button></div>`;
    };
    this.sigHtml = render();
    this.openModal('signals', this.sigHtml);
    const box = $('mbox');
    const refresh = () => {
      const html = render();
      if (html === this.sigHtml) return;
      const top = box.querySelector('.mscroll')?.scrollTop || 0;
      this.sigHtml = html; box.innerHTML = html;
      const sc = box.querySelector('.mscroll'); if (sc) sc.scrollTop = top;
    };
    box.oninput = null;
    box.onchange = e => {
      if (e.target.id === 'lfrom') { plan.pad = e.target.value; plan.cargo = {}; plan.repeat = false; if (s.buildings[plan.pad].world === plan.dest) plan.dest = null; }
      else if (e.target.id === 'lrepeat') plan.repeat = e.target.checked;
      else if (e.target.id === 'lspec') this.spectateNext = e.target.checked;
      else return;
      refresh();
    };
    box.onclick = e => {
      const t = e.target.closest('button');
      if (!t || t.disabled) return;
      this.g.audio.play('click');
      const a = t.dataset.a;
      if (a === 'close') return this.closeModal();
      if (t.dataset.dest) { plan.dest = t.dataset.dest; if (!s.worlds[plan.dest].colony) plan.repeat = false; return refresh(); }
      if (t.dataset.c) {
        const r = t.dataset.c, n = plan.cargo[r] || 0, room = sim.rocketHold(pad) - sumObj(plan.cargo);
        const max = plan.repeat ? Infinity : Math.floor(sim.stock(pad.world, r));
        const v = Math.max(0, Math.min(max, n + Math.min(room, +t.dataset.v)));
        if (v) plan.cargo[r] = v; else delete plan.cargo[r];
        if (!sumObj(plan.cargo)) plan.repeat = false;
        return refresh();
      }
      if (a === 'launch') {
        const r = sim.launch(plan.pad, plan);
        if (!r.ok) { this.err(r.err); return refresh(); }
        this.closeModal();
        this.afterLaunch(r.ship);
      }
      if (a === 'site') { this.closeModal(); this.g.controls.startSitePick({ ...plan }); }
    };
    this.modalRefresh = () => { if (this.modal === 'signals' && document.activeElement?.id !== 'lfrom') refresh(); };
  },
  afterLaunch(sh) {
    const g = this.g, pad = this.sim.s.buildings[sh.pad];
    if (this.spectateNext) { this.select(null); g.spectate(sh.id); }
    else {
      if (pad) g.rig.goPlanet(pad.world, pad.dir, 7); this.select({ kind: 'ship', id: sh.id });
      this.toast(`${esc(sh.name)} is heading for the ${SIGNALS[sh.to.world].name}. Paid ${num(sh.price)} credits.`);
    }
  },

  // ---------- Selected rocket ----------
  flightText(sh) {
    const to = WORLDS[sh.to.world].name, from = WORLDS[sh.from.world].name;
    if (sh.state === 'prep') return ['Getting ready', 'Standing on the pad on ' + from + '.'];
    if (sh.state === 'launch') return ['Liftoff', 'Climbing away from ' + from + '.'];
    if (sh.state === 'cruise') return [sh.gated ? 'In the wormhole' : 'On the way to ' + to, num(realDistance(sh.from.world, sh.to.world) * (1 - Math.min(1, sh.phaseT / Math.max(0.1, sh.cruiseTime)))) + ' to go.'];
    if (sh.state === 'orbit') return ['Waiting above ' + to, sh.wait || 'Waiting for a free pad.'];
    if (sh.state === 'land') return ['Landing on ' + to, sh.mission.kind === 'colony' ? 'Coming down to found a colony.' : 'Coming down to the pad.'];
    return ['Landed on ' + to, sh.wait || (sh.ops && sh.ops.phase === 'pack' ? 'Job done. Drones are packing it up.' : 'Unloading.')];
  },
  shipPanel(sh) {
    const sim = this.sim, sg = SIGNALS[sh.to.world];
    const stuck = sh.state === 'docked' && !!sh.wait;
    const sig = [sh.id, sh.state, stuck].join('|');
    const load = [sh.mission.kind === 'colony' ? 'Outpost Hub' : '', goodsText(sh.cargo)].filter(Boolean).join(', ') || 'none';
    const html = `<h2>${esc(sh.name)}<button class="x" data-a="close">×</button></h2>
      <div class="sigline">${signalWave(sh.to.world, 84, 24)}<b>${sg.name}</b></div>
      <div class="status info" data-k="sbox"><b data-k="stitle"></b><span data-k="stext"></span></div>
      <div class="kv"><span>${WORLDS[sh.from.world].name} → ${WORLDS[sh.to.world].name}</span><span data-k="eta"></span></div>
      <div class="bar"><i data-k="fbar" style="background:${sg.color}"></i></div>
      <div class="kv" style="margin-top:6px"><span>Cargo</span><span>${load}</span></div>
      <div class="actions"><button class="small orange" data-a="follow">Spectate</button>
        ${sh.state === 'prep' ? `<button class="small warn" data-a="cancellaunch" data-tip="Call it off before the engines light. Full refund.">Cancel launch</button>` : ''}
        ${stuck ? `<button class="small warn" data-a="clearship" data-tip="Take the rocket apart and stack its cargo on the pad.">Clear the pad</button>` : ''}</div>`;
    const bind = q => {
      const [title, text] = this.flightText(sh), tone = sh.wait ? 'warn' : sh.state === 'docked' ? 'ok' : 'info';
      const box = q('sbox'); if (box && !box.classList.contains(tone)) box.className = 'status ' + tone;
      const set = (k, v) => { const e = q(k); if (e && e.textContent !== v) e.textContent = v; };
      set('stitle', title); set('stext', text);
      set('eta', sh.state === 'docked' ? 'arrived' : sh.state === 'orbit' ? 'waiting' : mmss(sim.flightEta(sh)));
      const b = q('fbar'); if (b) b.style.width = sim.flightProgress(sh) * 100 + '%';
    };
    return { sig, html, bind };
  },
  // The pad's part of the building panel.
  padHtml(b) {
    const sim = this.sim, sh = b.shipId && sim.s.ships[b.shipId], a = b.auto;
    let h = `<div class="sect">Rockets</div>`;
    if (sh) h += `<div class="actions"><button class="small orange" data-a="openship" data-v="${sh.id}">${esc(sh.name)}</button><button class="small" data-a="specship" data-v="${sh.id}">Spectate</button></div>`;
    else if (!sim.has('rocketry')) h += `<div class="sub">Research Orbital Rocketry to launch rockets.</div>`;
    else h += `<div class="actions"><button class="small orange" data-a="signals" ${b.built >= 1 ? '' : 'disabled'}>Launch a rocket</button></div>`;
    if (a) h += `<div class="sect">Repeat launch</div><div class="sigline">${signalWave(a.dest, 64, 20)}<b>${SIGNALS[a.dest].name}</b></div>
      <div class="kv"><span>Carries</span><span>${goodsText(a.cargo)}</span><span>Each launch</span><span data-k="aprice"></span><span>Delivered</span><span data-k="atrips"></span></div>
      <div class="sub" data-k="await"></div>
      <div class="actions"><button class="small" data-a="repeatpause">${a.active ? 'Pause' : 'Resume'}</button><button class="small warn" data-a="repeatclear">Stop repeating</button></div>`;
    return h + `<div class="sect">Storage</div><div class="kv"><span>Goods</span><span data-k="pgoods"></span><span>Fuel</span><span data-k="pfuel"></span></div>`;
  },
  padBind(b, set) {
    const a = b.auto, sh = a && a.ship && this.sim.s.ships[a.ship];
    if (!a) return;
    set('aprice', num(this.sim.rocketPrice(b.world, a.dest)) + ' credits');
    set('atrips', a.trips + (a.trips === 1 ? ' load' : ' loads'));
    set('await', sh ? (sh.state === 'docked' ? 'Unloading.' : sh.state === 'orbit' ? 'Waiting for a free pad.' : 'Rocket arrives in ' + mmss(this.sim.flightEta(sh)) + '.') + (a.active ? '' : ' Paused after this one.')
      : !a.active ? 'Paused.' : a.wait ? (a.wait.text ? esc(a.wait.text) : 'Waiting for ' + RES[a.wait.res].name + ': ' + fmt(a.wait.have) + ' of ' + fmt(a.wait.need) + '.') : 'Ready.');
  },

  // ---------- Rockets in flight ----------
  updateFlights() {
    const el = $('flights'), sim = this.sim, list = sim.flights();
    el.classList.toggle('hidden', !list.length);
    const badge = 'Rockets' + (list.length ? ` <span class="badge">${list.length}</span>` : '');
    if (badge !== this.flBadge) { this.flBadge = badge; $('btn-rockets').innerHTML = badge; }
    if (!list.length) { this.flSig = ''; return; }
    const show = list.slice(0, 4);
    const sig = show.map(x => x.id).join() + '|' + list.length;
    if (sig !== this.flSig) {
      this.flSig = sig;
      el.innerHTML = `<div class="otag">Rockets in flight</div>` + show.map(x => `<button class="frow" data-fl="${x.id}" data-tip="Spectate ${esc(x.name)}">${signalWave(x.to.world, 44, 18)}<span class="grow"><b>${SIGNALS[x.to.world].name}</b><span class="fbar"><i style="background:${SIGNALS[x.to.world].color}"></i></span></span><b class="feta"></b></button>`).join('') + (list.length > 4 ? `<div class="sub">and ${list.length - 4} more</div>` : '');
    }
    const rows = el.querySelectorAll('.frow');
    show.forEach((x, i) => {
      rows[i].querySelector('i').style.width = sim.flightProgress(x) * 100 + '%';
      rows[i].querySelector('.feta').textContent = x.state === 'orbit' ? 'waiting' : mmss(sim.flightEta(x));
    });
  },

  // ---------- Spectating ----------
  updateSpectate() {
    const g = this.g, f = g.rig.mode === 'follow' && g.rig.follow, sh = f && f.ship && this.sim.s.ships[f.ship];
    const on = !!sh, el = $('spectate');
    if (on !== !!this.specOn) { this.specOn = on; $('hud').classList.toggle('spectating', on); el.classList.toggle('hidden', !on); this.specSig = ''; }
    if (!on) return;
    const sim = this.sim, all = Object.keys(sim.s.ships), sg = SIGNALS[sh.to.world];
    const sig = [sh.id, f.view, all.length > 1].join('|');
    if (sig !== this.specSig) {
      this.specSig = sig;
      el.innerHTML = `<div class="sptop">${signalWave(sh.to.world, 90, 30)}<div class="grow"><b class="spname">${esc(sh.name)}</b><span>${sg.name}</span></div><div class="spclock" data-k="clock"></div></div>
        <div class="sptrack"><span>${WORLDS[sh.from.world].name}</span><div class="sprail"><i data-k="fill" style="background:${sg.color}"></i><u data-k="dot" style="background:${sg.color}"></u></div><span>${WORLDS[sh.to.world].name}</span></div>
        <div class="spinfo"><b data-k="t"></b> <span data-k="x"></span></div>
        <div class="spbtns">${all.length > 1 ? `<button class="small" data-sp="prev" aria-label="Previous rocket">◀</button><button class="small" data-sp="next" aria-label="Next rocket">▶</button>` : ''}
          <div class="seg">${VIEWS.map(([k, n]) => `<button data-spv="${k}" class="${f.view === k ? 'on' : ''}">${n}</button>`).join('')}</div>
          <button class="small" data-sp="leave">Leave</button></div>`;
    }
    const q = k => el.querySelector(`[data-k="${k}"]`), p = sim.flightProgress(sh) * 100 + '%', [t, x] = this.flightText(sh);
    q('clock').textContent = sh.state === 'prep' ? 'T-' + Math.max(0, Math.ceil(PREP_TIME - sh.phaseT)) : sh.state === 'docked' ? 'Landed' : sh.state === 'orbit' ? 'Waiting' : mmss(sim.flightEta(sh));
    q('fill').style.width = p; q('dot').style.left = p;
    q('t').textContent = t; q('x').textContent = x;
  },
  initRockets() {
    this.spectateNext = true;
    $('flights').addEventListener('click', e => { const b = e.target.closest('[data-fl]'); if (b) { this.g.audio.play('click'); this.g.spectate(b.dataset.fl); } });
    $('btn-rockets').onclick = () => { this.g.audio.play('click'); this.openRockets(); };
    $('spectate').addEventListener('click', e => {
      const b = e.target.closest('button');
      if (!b) return;
      this.g.audio.play('click');
      const f = this.g.rig.follow;
      if (b.dataset.spv) { this.g.rig.setFollowView(b.dataset.spv); this.updateSpectate(); return; }
      if (b.dataset.sp === 'leave') return this.leaveSpectate();
      const ids = Object.keys(this.sim.s.ships), i = ids.indexOf(f.ship), n = ids[(i + (b.dataset.sp === 'next' ? 1 : ids.length - 1)) % ids.length];
      if (n && n !== f.ship) this.g.spectate(n);
    });
  },
  // The launch screen, starting from the selected pad or a free one on the world in view.
  openRockets() {
    const sel = this.selected();
    if (sel && this.sel.kind === 'building' && BUILDINGS[sel.type].pad && sel.built >= 1) return this.openSignals(sel.id);
    const free = this.sim.padsOn(this.viewWorld()).filter(b => !this.sim.padBusy(b));
    const pad = free.find(b => b.type === 'launchpad') || free[0];
    this.openSignals(pad ? pad.id : null);
  },
  // Back to the ground when the rocket is at a world, otherwise out to the map.
  leaveSpectate() {
    const g = this.g, f = g.rig.follow, sh = f && this.sim.s.ships[f.ship];
    const w = sh && (sh.state === 'prep' || sh.state === 'launch' ? sh.from : sh.state === 'docked' || sh.state === 'land' ? sh.to : null);
    if (w && w.dir && this.sim.s.worlds[w.world].colony) g.rig.goPlanet(w.world, w.dir, 7);
    else g.goSystem();
  },
};
