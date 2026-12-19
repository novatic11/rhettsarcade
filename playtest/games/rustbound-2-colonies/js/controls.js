// Mouse and keyboard: camera drags, picking, and the build / wire / move / remove / landing-site tools.
import * as THREE from '../vendor/three.min.js';
import { BUILDINGS, RES, WORLDS, CATEGORIES } from './data.js';
import { terrainOf, len, sub } from './terrain.js';
import { fmt } from './sim.js';
import { STATUS_TONE } from './view.js';
import { STATION_MODULES } from './station.js';

const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export class Controls {
  constructor(game) {
    this.g = game;
    this.canvas = game.renderer.domElement;
    this.mode = 'select';
    this.buildType = null;
    this.yaw = 0;
    this.wire = null;
    this.moveId = null;
    this.site = null;
    this.ptr = { down: false, button: 0, x: 0, y: 0, sx: 0, sy: 0, dragging: false, moved: 0 };
    this.mouse = { x: 0, y: 0, inside: false };
    this.hoverT = 0;
    this.lastPick = null;
    this.keys = new Set();
    const c = this.canvas;
    c.addEventListener('pointerdown', e => this.onDown(e));
    window.addEventListener('pointermove', e => this.onMove(e));
    window.addEventListener('pointerup', e => this.onUp(e));
    c.addEventListener('wheel', e => { e.preventDefault(); this.onWheel(e); }, { passive: false });
    c.addEventListener('contextmenu', e => e.preventDefault());
    c.addEventListener('dblclick', e => this.onDbl(e));
    c.addEventListener('pointerleave', () => { this.mouse.inside = false; this.g.ui.hideTip(); });
    window.addEventListener('keydown', e => this.onKey(e));
    window.addEventListener('keyup', e => this.keys.delete(e.key.toLowerCase()));
  }

  get sim() { return this.g.sim; }
  ndc(x, y) { const r = this.canvas.getBoundingClientRect(); return new THREE.Vector2(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1); }

  // ---------- Tools ----------
  setMode(mode) {
    this.mode = mode;
    if (mode !== 'build') this.buildType = null;
    if (mode !== 'wire') { this.wire = null; this.g.view.setWirePreview(null); }
    if (mode !== 'move') this.moveId = null;
    if (mode !== 'site') this.site = null;
    if (mode !== 'build' && mode !== 'move' && mode !== 'site') this.g.view.clearGhost();
    this.g.view.extraRings = null;
    this.g.ui.shopSig = '';
    this.updateHint();
  }
  toggleTool(t) { if (this.mode === t) this.setMode('select'); else if (t === 'wire') this.startWire(); else if (t === 'move') this.startMove(); else this.setMode(t); }
  cancel() {
    if (this.mode === 'wire' && this.wire && this.wire.from) { this.wire = null; this.g.view.setWirePreview(null); this.updateHint(); return true; }
    if (this.mode !== 'select') { this.setMode('select'); return true; }
    return false;
  }

  startBuild(type) {
    const g = this.g;
    if (g.rig.mode !== 'planet') return;
    this.buildType = type;
    this.setMode('build');
    g.view.setGhost(type, g.rig.world);
    this.updateHint();
  }
  startWire(fromId) {
    this.setMode('wire');
    this.wire = fromId ? { from: fromId, waypoints: [] } : { from: null, waypoints: [] };
    this.updateHint();
  }
  startMove(id) {
    this.setMode('move');
    const sel = this.g.ui.sel;
    id = id || (sel && sel.kind === 'building' ? sel.id : null);
    if (id) this.pickMove(id);
    this.updateHint();
  }
  pickMove(id) {
    const b = this.sim.s.buildings[id];
    if (!b) return;
    if (b.type === 'hub') { this.g.ui.err('The Outpost Hub cannot be moved.'); return; }
    this.moveId = id;
    this.yaw = b.yaw;
    this.g.view.setGhost(b.type, b.world);
  }
  startSitePick(shipId, world) {
    const g = this.g;
    this.site = { shipId, world };
    this.setMode('site');
    g.rig.goPlanet(world, undefined, WORLDS[world].radius * 1.5);
    const t = terrainOf(world);
    const now = this.sim.s.t + 60;
    const site = t.features.filter(f => f.type === 'site' && this.sim.validateColonySite(world, f.dir).ok)
      .sort((a, b) => t.sunFactor(b.dir, now) - t.sunFactor(a.dir, now))[0];
    if (site) g.rig.lookAtDir(site.dir, WORLDS[world].radius * 1.4);
    g.view.setGhost('pad', world);
    this.updateHint();
  }

  updateHint(extra, bad) {
    const ui = this.g.ui;
    let h = '';
    if (this.mode === 'build' && this.buildType) h = `Placing <em>${BUILDINGS[this.buildType].name}</em> · click to buy · <em>R</em> rotate · <em>Shift</em>-click to place several · <em>Esc</em> cancel`;
    else if (this.mode === 'wire') h = this.wire && this.wire.from ? `Wiring from <em>${BUILDINGS[this.sim.s.buildings[this.wire.from]?.type]?.name || '?'}</em> · click the building that needs it · click ground to bend · <em>Esc</em> cancel` : 'Wire tool · click the building that <em>makes</em> the resource · <em>Esc</em> exit';
    else if (this.mode === 'move') h = this.moveId ? 'Moving · click to set it down · <em>R</em> rotate · <em>Esc</em> cancel' : 'Move tool · click a building to move it · <em>Esc</em> exit';
    else if (this.mode === 'remove') h = 'Remove tool · click a building (full refund) or a wire · <em>Esc</em> exit';
    else if (this.mode === 'site') h = `Choose a landing site on <em>${WORLDS[this.site.world].name}</em> · glowing rings are flat sites · click to launch · <em>Esc</em> cancel`;
    if (extra) h += (h ? '<br>' : '') + extra;
    ui.setHint(h, bad);
  }

  // ---------- Pointer ----------
  onDown(e) {
    this.g.audio.start();
    this.canvas.focus();
    this.ptr = { down: true, button: e.button, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, dragging: false, moved: 0, shift: e.shiftKey };
    this.hideChoose();
  }
  onMove(e) {
    const p = this.ptr;
    this.mouse.x = e.clientX; this.mouse.y = e.clientY;
    this.mouse.inside = e.target === this.canvas;
    if (p.down) {
      const dx = e.clientX - p.x, dy = e.clientY - p.y;
      p.moved += Math.abs(dx) + Math.abs(dy);
      if (p.moved > 5) p.dragging = true;
      if (p.dragging) { this.g.rig.drag(dx, dy, this.canvas.clientHeight, p.button); this.g.ui.hideTip(); }
      p.x = e.clientX; p.y = e.clientY;
    }
  }
  onUp(e) {
    const p = this.ptr;
    if (!p.down) return;
    p.down = false;
    if (p.dragging || e.target !== this.canvas) return;
    if (p.button === 0) this.click(e);
    else if (p.button === 2) this.rightClick(e);
  }
  onWheel(e) {
    const g = this.g;
    const d = e.deltaMode === 1 ? e.deltaY * 30 : e.deltaY;
    const r = g.rig.zoom(d);
    if (r === 'system') { this.setMode('select'); g.goSystem(); }
    else if (r === 'enter') {
      const pk = g.view.pick(this.ndc(e.clientX, e.clientY));
      const target = pk && pk.kind === 'world' ? pk.world : this.nearestWorldToCenter();
      if (target) g.goWorld(target);
    }
  }
  nearestWorldToCenter() {
    const g = this.g, cam = g.camera;
    let best = null, bd = 1e9;
    for (const id of Object.keys(WORLDS)) {
      if (!this.sim.s.worlds[id].discovered) continue;
      const p = g.planets[id].group.position.clone().project(cam);
      const d = Math.hypot(p.x, p.y);
      if (p.z < 1 && d < bd) { bd = d; best = id; }
    }
    return best;
  }
  onDbl(e) {
    const g = this.g;
    if (this.mode !== 'select') return;
    const pk = g.view.pick(this.ndc(e.clientX, e.clientY));
    if (!pk) return;
    if (pk.kind === 'building') { const b = this.sim.s.buildings[pk.id]; g.rig.goPlanet(b.world, b.dir, 4.5); }
    else if (pk.kind === 'world') g.goWorld(pk.world);
    else if (pk.kind === 'ship') g.followShip(pk.id);
    else if (pk.kind === 'station') { if (!g.stationOpen) g.viewStation(pk.world); }
    else if (pk.ground && g.rig.mode === 'planet') g.rig.goPlanet(g.rig.world, pk.ground.dir, Math.max(3, g.rig.alt * 0.6));
  }

  rightClick(e) {
    const g = this.g;
    if (this.mode === 'wire' && this.wire && this.wire.waypoints.length) { this.wire.waypoints.pop(); return; }
    if (this.cancel()) return;
    const pk = g.view.pick(this.ndc(e.clientX, e.clientY));
    if (pk && pk.kind === 'wire') {
      const w = this.sim.s.wires[pk.id];
      this.sim.removeWire(pk.id);
      g.audio.play('remove');
      g.ui.toast(`Removed the ${RES[w.res].name.toLowerCase()} wire.`);
    }
  }

  click(e) {
    const g = this.g, sim = this.sim, ui = g.ui;
    const pk = g.view.pick(this.ndc(e.clientX, e.clientY));
    if (pk && pk.kind === 'rock') { const r = sim.catchRock(pk.world, true); if (!r.ok) ui.err(r.err); return; }
    if (g.stationOpen) return ui.stationClick(pk);
    if (pk && pk.kind === 'station' && this.mode === 'select') { g.audio.play('click'); return g.viewStation(pk.world); }
    if (g.rig.mode !== 'planet') {
      if (!pk) return ui.select(null);
      if (pk.kind === 'world') { g.audio.play('click'); g.goWorld(pk.world); }
      else if (pk.kind === 'ship') { g.audio.play('click'); ui.select({ kind: 'ship', id: pk.id }); }
      return;
    }
    const world = g.rig.world;
    switch (this.mode) {
      case 'build': return this.placeAt(pk, e.shiftKey);
      case 'wire': return this.wireClick(pk);
      case 'move': {
        if (!this.moveId) { if (pk && pk.kind === 'building') this.pickMove(pk.id); this.updateHint(); return; }
        if (!pk || !pk.ground) return;
        const dir = this.snapDir(sim.s.buildings[this.moveId].type, world, pk.ground.dir, this.moveId);
        const r = sim.move(this.moveId, dir, this.yaw);
        if (!r.ok) return ui.err(r.err);
        g.audio.play('place');
        if (r.dropped) ui.toast(r.dropped + ' wire' + (r.dropped > 1 ? 's were' : ' was') + ' too long or blocked and came off.', 'bad');
        if (sim.s.autoConnect) sim.autoConnect(sim.s.buildings[this.moveId]);
        ui.select({ kind: 'building', id: this.moveId });
        this.setMode('select');
        return;
      }
      case 'remove': {
        if (!pk) return;
        if (pk.kind === 'building') return this.removeBuilding(pk.id);
        if (pk.kind === 'wire') { sim.removeWire(pk.id); g.audio.play('remove'); return; }
        return;
      }
      case 'site': {
        if (!pk || !pk.ground) return;
        const dir = this.snapSite(world, pk.ground.dir);
        const v = sim.validateColonySite(world, dir);
        if (!v.ok) return ui.err(v.err);
        const sh = sim.s.ships[this.site.shipId];
        const r = sim.launch(this.site.shipId, { kind: 'colony', dest: world, site: dir });
        if (!r.ok) return ui.err(r.err);
        this.setMode('select');
        ui.toast(`${esc(sh.name)} is on its way. It will land here.`, 'good');
        const pad = sim.s.buildings[sh.from.pad];
        if (pad) g.rig.goPlanet(pad.world, pad.dir, 7);
        ui.select({ kind: 'ship', id: sh.id });
        return;
      }
    }
    // Select mode.
    if (!pk) return ui.select(null);
    g.audio.play('click');
    if (pk.kind === 'building') ui.select({ kind: 'building', id: pk.id });
    else if (pk.kind === 'ship') ui.select({ kind: 'ship', id: pk.id });
    else if (pk.kind === 'wire') ui.select({ kind: 'wire', id: pk.id });
    else if (pk.kind === 'feature') ui.select({ kind: 'feature', world, fid: pk.fid });
    else ui.select(null);
  }

  removeBuilding(id) {
    const g = this.g, sim = this.sim;
    const b = sim.s.buildings[id];
    if (!b) return;
    const r = sim.remove(id);
    if (!r.ok) return g.ui.err(r.err);
    g.ui.toast(`Removed ${BUILDINGS[b.type].name}: refunded ${r.refund} credits.${r.lost > 0.5 ? ' ' + fmt(r.lost) + ' goods had nowhere to go.' : ''}`);
    if (g.ui.sel && g.ui.sel.id === id) g.ui.select(null);
  }

  // Geothermal plants snap onto vents.
  snapDir(type, world, dir, ignore = null) {
    const d = BUILDINGS[type], t = terrainOf(world), sim = this.sim;
    if (!d.needsVent) return dir;
    const p = t.surfacePoint(dir);
    for (const f of t.features) {
      if (f.type !== 'vent' || !sim.isRevealed(world, f)) continue;
      if (len(sub(p, t.surfacePoint(f.dir))) < f.radius * 1.1 && sim.validatePlacement(type, world, f.dir, this.yaw, ignore).ok) return f.dir;
    }
    return dir;
  }
  snapSite(world, dir) {
    const t = terrainOf(world);
    const p = t.surfacePoint(dir);
    for (const f of t.features) if (f.type === 'site' && len(sub(p, t.surfacePoint(f.dir))) < 1.5 && this.sim.validateColonySite(world, f.dir).ok) return f.dir;
    return dir;
  }

  placeAt(pk, shift) {
    const g = this.g, sim = this.sim, ui = g.ui;
    if (!pk || !pk.ground) return;
    const world = g.rig.world, type = this.buildType;
    const dir = this.snapDir(type, world, pk.ground.dir);
    const r = sim.place(type, world, dir, this.yaw);
    if (!r.ok) return ui.err(r.err);
    g.audio.play('place');
    let msg = `Bought ${BUILDINGS[type].name} for ${BUILDINGS[type].cost} credits.`;
    if (sim.s.autoConnect) {
      const made = sim.autoConnect(r.b);
      if (made.length) {
        const names = made.map(w => { const o = w.from === r.b.id ? sim.s.buildings[w.to] : sim.s.buildings[w.from]; return RES[w.res].name.toLowerCase() + (w.from === r.b.id ? ' → ' : ' ← ') + BUILDINGS[o.type].name; });
        msg += ' Auto-wired: ' + names.join(', ') + '.';
        g.audio.play('wire');
      } else if (BUILDINGS[type].ports.some(p => p.dir === 'in')) msg += ' Nothing nearby to auto-wire. Use the Wire tool (W).';
    }
    ui.toast(msg);
    if (!shift || sim.canBuy(type, world)) { this.setMode('select'); ui.select({ kind: 'building', id: r.b.id }); }
  }

  wireClick(pk) {
    const g = this.g, sim = this.sim, ui = g.ui, w = this.wire;
    if (!pk) return;
    if (!w.from) {
      if (pk.kind !== 'building') return ui.err('Click the building that makes the resource first.');
      const b = sim.s.buildings[pk.id];
      if (b.built < 1) return ui.err('Wait until it is built.');
      if (!sim.produces(b).length) return ui.err(BUILDINGS[b.type].name + ' has no output port. Start from the building that makes something.');
      w.from = pk.id; w.waypoints = [];
      g.audio.play('click');
      this.updateHint();
      return;
    }
    if (pk.kind === 'building') {
      if (pk.id === w.from) { w.from = null; w.waypoints = []; this.g.view.setWirePreview(null); this.updateHint(); return; }
      const plan = sim.planWire(w.from, pk.id, null, w.waypoints);
      if (!plan.ok) return ui.err(plan.err);
      if (plan.choose) return this.showChoose(plan, w.waypoints.slice());
      this.finishWire(w.from, pk.id, null, w.waypoints);
      return;
    }
    if (pk.ground) {
      const t = terrainOf(g.rig.world);
      const bl = t.blockedAt(pk.ground.dir);
      if (bl) return ui.err(bl + '. Bend the wire around it.');
      w.waypoints.push(pk.ground.dir);
      g.audio.play('click');
    }
  }
  finishWire(from, to, res, waypoints) {
    const g = this.g, sim = this.sim;
    const r = sim.connect(from, to, res, waypoints);
    if (!r.ok) return g.ui.err(r.err);
    g.audio.play('wire');
    const a = sim.s.buildings[from], b = sim.s.buildings[to];
    g.ui.toast(`Wired ${RES[r.w.res].name.toLowerCase()}: ${BUILDINGS[a.type].name} → ${BUILDINGS[b.type].name}.`);
    this.wire = { from: null, waypoints: [] };
    g.view.setWirePreview(null);
    this.updateHint();
  }
  showChoose(plan, waypoints) {
    const el = document.getElementById('choose');
    el.innerHTML = '<b>Which resource?</b>' + plan.choose.map(r => `<button class="small" data-r="${r}"><span class="res"><i style="background:${RES[r].color}"></i>${RES[r].name}</span></button>`).join('');
    el.style.left = Math.min(innerWidth - 180, this.mouse.x + 10) + 'px';
    el.style.top = Math.min(innerHeight - 200, this.mouse.y + 10) + 'px';
    el.classList.remove('hidden');
    el.onclick = e => {
      const b = e.target.closest('[data-r]');
      if (!b) return;
      this.hideChoose();
      this.finishWire(plan.from, plan.to, b.dataset.r, waypoints);
    };
  }
  hideChoose() { document.getElementById('choose').classList.add('hidden'); }

  // ---------- Hover (every frame, throttled) ----------
  update(dt) {
    const g = this.g;
    // Keyboard camera.
    const k = this.keys;
    const sp = 380 * dt;
    if (k.has('arrowleft')) g.rig.drag(-sp, 0, this.canvas.clientHeight, 0);
    if (k.has('arrowright')) g.rig.drag(sp, 0, this.canvas.clientHeight, 0);
    if (k.has('arrowup')) g.rig.drag(0, -sp, this.canvas.clientHeight, 0);
    if (k.has('arrowdown')) g.rig.drag(0, sp, this.canvas.clientHeight, 0);
    this.hoverT -= dt;
    if (this.hoverT > 0 || this.ptr.dragging) return;
    this.hoverT = 0.05;
    if (!this.mouse.inside) { g.view.hoverId = null; if (this.mode === 'build' || this.mode === 'site' || this.mode === 'move') g.view.updateGhost(null); return; }
    const pk = g.view.pick(this.ndc(this.mouse.x, this.mouse.y));
    this.lastPick = pk;
    g.view.hoverId = pk && pk.kind === 'building' ? pk.id : null;
    this.canvas.style.cursor = pk && (pk.kind === 'building' || pk.kind === 'ship' || pk.kind === 'world' || pk.kind === 'wire' || pk.kind === 'feature' || pk.kind === 'station' || pk.kind === 'rock' || pk.kind === 'socket') ? 'pointer' : 'default';
    const sim = this.sim, world = g.rig.world;
    if (g.stationOpen) g.ui.stationPoint(pk);
    if (g.rig.mode !== 'planet') { this.tip(pk); return; }
    if (this.mode === 'build') {
      const type = this.buildType;
      if (!pk || !pk.ground) { g.view.updateGhost(null); return; }
      const dir = this.snapDir(type, world, pk.ground.dir);
      const v = sim.validatePlacement(type, world, dir, this.yaw);
      const why = sim.canBuy(type, world);
      g.view.updateGhost(dir, this.yaw, v.ok && !why, sim.s.autoConnect);
      const yields = sim.mineable(type, world).filter(r => r !== 'crystal' || sim.has('crystal')).map(r => fmt(BUILDINGS[type].rate * WORLDS[world].resources[r] * sim.extractMult()) + ' ' + RES[r].name.toLowerCase() + '/s').join(' or ');
      this.updateHint(v.ok ? (why ? esc(why) : yields && 'Mines ' + yields + ' anywhere on ' + WORLDS[world].name) : esc(v.err), !v.ok || !!why);
      g.ui.hideTip();
      return;
    }
    if (this.mode === 'move' && this.moveId) {
      const b = sim.s.buildings[this.moveId];
      if (!b || !pk || !pk.ground) { g.view.updateGhost(null); return; }
      const dir = this.snapDir(b.type, world, pk.ground.dir, b.id);
      const v = sim.validatePlacement(b.type, world, dir, this.yaw, b.id);
      g.view.updateGhost(dir, this.yaw, v.ok, false);
      this.updateHint(v.ok ? '' : esc(v.err), !v.ok);
      return;
    }
    if (this.mode === 'site') {
      if (!pk || !pk.ground || world !== this.site.world) { g.view.updateGhost(null); return; }
      const dir = this.snapSite(world, pk.ground.dir);
      const v = sim.validateColonySite(world, dir);
      g.view.updateGhost(dir, 0, v.ok, false);
      this.updateHint(v.ok ? 'Flat and clear. Click to launch.' : esc(v.err), !v.ok);
      return;
    }
    if (this.mode === 'wire' && this.wire && this.wire.from) {
      const a = sim.s.buildings[this.wire.from];
      if (!a || a.world !== world) { this.wire.from = null; return; }
      if (pk && pk.kind === 'building' && pk.id !== a.id) {
        const plan = sim.planWire(a.id, pk.id, null, this.wire.waypoints);
        if (plan.choose) { const p2 = sim.planWire(a.id, pk.id, plan.choose[0], this.wire.waypoints); g.view.setWirePreview(world, p2.geom ? p2.geom.points : null, p2.ok, null); this.updateHint('Click to choose: ' + plan.choose.map(r => RES[r].name).join(' or '), false); }
        else { g.view.setWirePreview(world, plan.geom ? plan.geom.points : null, plan.ok, plan.wire ? plan.wire.res : null); this.updateHint(plan.ok ? `${RES[plan.wire.res].name} · ${fmt(plan.geom.length)} m · click to connect` : esc(plan.err), !plan.ok); }
        return;
      }
      if (pk && pk.ground) {
        const t = terrainOf(world);
        const outs = BUILDINGS[a.type].ports.map((p, i) => i).filter(i => BUILDINGS[a.type].ports[i].dir === 'out');
        const start = sim.portInfo(a, outs[0]).dir;
        const path = t.surfacePath([start, sim.portLead(a, outs[0]), ...this.wire.waypoints, pk.ground.dir], 0.08, 0.2);
        const ok = !path.blocked && path.length <= 16;
        g.view.setWirePreview(world, path.points, ok, null);
        this.updateHint(path.blocked ? esc(path.blocked) : fmt(path.length) + ' m of 16', !ok);
      }
      return;
    }
    if (this.mode === 'wire' || this.mode === 'remove' || this.mode === 'move') this.updateHint();
    this.tip(pk);
  }

  tip(pk) {
    const g = this.g, ui = g.ui, sim = this.sim;
    if (!g.settings.tips || ui.domTip) return;
    if (!pk || pk.kind === 'ground') { ui.hideTip(); return; }
    let html = '';
    if (pk.kind === 'building') {
      const b = sim.s.buildings[pk.id];
      const ex = sim.explain(b);
      html = `<b>${BUILDINGS[b.type].name}</b><span class="${ex.tone === 'bad' ? 'tb' : ''}">${esc(ex.title)}</span>${ex.tone !== 'ok' ? '<br>' + esc(ex.text) : ''}`;
      if (this.mode === 'remove') html += `<br><b>Click to remove · refund ${BUILDINGS[b.type].cost}</b>`;
    } else if (pk.kind === 'wire') {
      const w = sim.s.wires[pk.id];
      html = `<b>${RES[w.res].name} wire</b>${fmt(w.flow || 0)} /s · ${BUILDINGS[sim.s.buildings[w.from].type].name} → ${BUILDINGS[sim.s.buildings[w.to].type].name}<br>Right-click to remove.`;
    } else if (pk.kind === 'ship') {
      const sh = sim.s.ships[pk.id];
      html = `<b>${esc(sh.name)}</b>${sh.state === 'docked' ? 'Docked on ' + WORLDS[sh.world].name : 'In flight'}`;
    } else if (pk.kind === 'world') {
      const w = WORLDS[pk.world];
      html = `<b>${w.name}</b>${w.kind}<br>${w.blurb}`;
    } else if (pk.kind === 'feature') {
      const f = terrainOf(pk.world).features.find(x => x.fid === pk.fid);
      html = f.type === 'vent' ? '<b>Thermal vent</b>' : `<b>${esc(f.name)}</b>${sim.s.worlds[pk.world].recovered[f.fid] ? 'Recovered' : 'Click to inspect'}`;
    }
    else if (pk.kind === 'rock') { const st = sim.station(pk.world); html = '<b>Asteroid</b>Click to catch ' + sim.rockLabel(st.rock, st.rock.n * 2) + '.'; }
    else if (pk.kind === 'station') {
      const st = sim.station(pk.world), m = st.modules.find(q => q.id === pk.id);
      html = g.stationOpen && m ? '<b>' + STATION_MODULES[m.type].name + '</b>' + sim.moduleStatus(st, m) : '<b>' + WORLDS[pk.world].name + ' Station</b>Click to fly there.';
    } else if (pk.kind === 'socket' && ui.st && ui.st.pick) html = '<b>Attach ' + STATION_MODULES[ui.st.pick].name + '</b>' + sim.previewModule(sim.station(pk.world), ui.st.pick, pk.cell.x, pk.cell.y).tip;
    if (html) ui.showTip(html, this.mouse.x, this.mouse.y); else ui.hideTip();
  }

  // ---------- Keyboard ----------
  onKey(e) {
    const g = this.g, ui = g.ui;
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT' || e.target.tagName === 'TEXTAREA')) return;
    const key = e.key.toLowerCase();
    if (key.startsWith('arrow')) { this.keys.add(key); e.preventDefault(); return; }
    if (ui.menuOpen) { if (key === 'escape' && !ui.menuMain) ui.closeMenu(); return; }
    if (key === 'escape') {
      if (ui.modal) return ui.closeModal();
      if (this.cancel()) return;
      if (ui.sel) return ui.select(null);
      if (g.stationOpen) return ui.leaveStation();
      if (g.rig.mode === 'follow') return g.goSystem();
      return ui.openMenu();
    }
    if (ui.modal) return;
    if (key === ' ') { e.preventDefault(); g.togglePause(); return; }
    if (key === 'r') { if (this.mode === 'build' || this.mode === 'move') { this.yaw += Math.PI / 4; g.audio.play('click'); } else ui.openResearch(); return; }
    if (key === 'q' || key === 'e') { if (this.mode === 'build' || this.mode === 'move') this.yaw += (key === 'q' ? 1 : -1) * Math.PI / 4; return; }
    if (key === 'm') return g.toggleMap();
    if (g.stationOpen) { if (key === 'o') ui.stationAct('overdrive'); return; }
    if (key === 'w') return this.toggleTool('wire');
    if (key === 'g') return this.toggleTool('move');
    if (key === 'x') return this.toggleTool('remove');
    if (key === 'l') { g.settings.labels = !g.settings.labels; g.view.showLabels = g.settings.labels; g.saveSettings(); ui.toast('Building labels ' + (g.settings.labels ? 'on' : 'off') + '.'); return; }
    if (key === 'h' || key === '?') return ui.openMenu() || ui.openHelp(false);
    if (key === 'f') {
      const sel = ui.sel;
      if (sel && sel.kind === 'ship') g.followShip(sel.id);
      else if (sel && sel.kind === 'building') { const b = g.sim.s.buildings[sel.id]; g.rig.goPlanet(b.world, b.dir, 4.5); }
      return;
    }
    if (key === 'delete' || key === 'backspace') { const sel = ui.sel; if (sel && sel.kind === 'building') this.removeBuilding(sel.id); else if (sel && sel.kind === 'wire') { g.sim.removeWire(sel.id); ui.select(null); } return; }
    const cat = CATEGORIES.find(c => c.key === key);
    if (cat && g.rig.mode === 'planet') { ui.setCat(cat.id); g.audio.play('click'); }
  }
}
