// Rockets: each launch is bought with credits and flies to a signal. Every world sends out one signal, and the
// price and the flight timer both grow with the distance to it. Mixed into Sim, like station.js.
import { BUILDINGS, WORLDS, ROCKET_BASE_PRICE, ROCKET_PRICE_PER_UNIT, SHIP_SPEED, travelDistance } from './data.js';
import { terrainOf } from './terrain.js';

export const PREP_TIME = 5;
export const LAUNCH_TIME = 7;
export const LAND_TIME = 7;
const GATE_TIME = 4;
// Best researched engine first: how fast it flies, and the module the rocket model wears.
const ENGINES = [['antidrive', 4, 'annihilator'], ['torch', 2.2, 'torch'], ['hammer', 1.5, 'hammer']];
const OLD_MILL_PRICE = 250, OLD_ROCKET_REFUND = 600;
const sum = o => Object.values(o || {}).reduce((a, b) => a + b, 0);

export const rocketMethods = {
  // ---------- Signals ----------
  rocketSpeed() { const e = ENGINES.find(x => this.has(x[0])); return e ? e[1] : 1; },
  cruiseTime(a, b) { return this.gated(a, b) ? GATE_TIME : travelDistance(a, b) / (SHIP_SPEED * this.rocketSpeed()); },
  // Launch button to touchdown, in seconds.
  flightTime(a, b) { return PREP_TIME + LAUNCH_TIME + this.cruiseTime(a, b) + LAND_TIME; },
  rocketPrice(a, b) {
    const full = ROCKET_BASE_PRICE + ROCKET_PRICE_PER_UNIT * travelDistance(a, b);
    return Math.round(full * (this.has('tanks') ? 0.75 : 1) * (this.gated(a, b) ? 0.2 : 1) / 10) * 10;
  },
  // Goods one rocket carries. Launchpads send the big ones.
  rocketHold(pad) { return (pad.type === 'launchpad' ? 150 : 75) * (this.has('cargo') ? 2 : 1); },
  rocketModules(pad, dest) {
    const e = ENGINES.find(x => this.has(x[0])), far = travelDistance(pad.world, dest) > 110;
    const m = [e ? e[2] : 'kestrel', far ? 'bigtank' : 'tank'];
    if (far) m.push('tank');
    m.push(pad.type === 'launchpad' && this.has('cargo') ? 'bay' : 'pod');
    if (!this.s.worlds[dest].colony) m.push('colony');
    return m;
  },

  // ---------- Pads ----------
  padsOn(world) { return this.buildingsOn(world).filter(b => BUILDINGS[b.type].pad && b.built >= 1); },
  reservedFor(padId) { return Object.values(this.s.ships).find(x => x.reservedPad === padId) || null; },
  freePadOn(world, exceptShip = null) {
    const free = this.padsOn(world).filter(b => !b.shipId && !Object.values(this.s.ships).some(x => x.id !== exceptShip && x.reservedPad === b.id));
    // Landing Pads take arrivals first, so Launchpads stay clear for launches.
    return free.find(b => b.type === 'pad') || free[0] || null;
  },
  padBusy(pad) {
    if (pad.shipId) return 'A rocket is standing on this pad.';
    if (this.reservedFor(pad.id)) return 'A rocket is about to land on this pad.';
    return null;
  },
  landingSite(world) {
    const f = terrainOf(world).features.find(x => x.type === 'site' && this.validateColonySite(world, x.dir).ok);
    return f ? f.dir : null;
  },

  // ---------- Launching ----------
  // order: { dest, cargo: {res: n}, site, repeat }
  launchCheck(pad, order) {
    const to = order.dest, price = to && to !== pad.world ? this.rocketPrice(pad.world, to) : 0;
    const no = err => ({ ok: false, err, price });
    if (!this.has('rocketry')) return no('Research Orbital Rocketry first.');
    if (pad.built < 1) return no('This pad is still being built.');
    if (!to || to === pad.world) return no('Choose a signal.');
    if (!this.s.worlds[to].discovered) return no('That signal has not been found yet.');
    const busy = this.padBusy(pad);
    if (busy) return no(busy);
    if (this.s.worlds[to].colony) {
      if (!this.padsOn(to).length) return no(WORLDS[to].name + ' has no pad to land on. Build a Landing Pad there.');
    } else if (Object.values(this.s.ships).some(x => x.mission && x.mission.kind === 'colony' && x.to && x.to.world === to)) {
      return no('A rocket is already on its way to found ' + WORLDS[to].name + '.');
    }
    if (this.s.credits < price) return no('Costs ' + price.toLocaleString('en-US') + ' credits. You need ' + Math.ceil(price - this.s.credits).toLocaleString('en-US') + ' more.');
    return { ok: true, price };
  },
  launch(padId, order) {
    const pad = this.s.buildings[padId];
    if (!pad || !BUILDINGS[pad.type].pad) return { ok: false, err: 'Launch from a Launchpad or a Landing Pad.' };
    const chk = this.launchCheck(pad, order);
    if (!chk.ok) return chk;
    const from = pad.world, to = order.dest, colony = !this.s.worlds[to].colony;
    let site = null;
    if (colony) {
      site = order.site || this.landingSite(to);
      if (!site) return { ok: false, err: 'No flat ground to land on.' };
    }
    this.s.credits -= chk.price;
    const cargo = {};
    let room = this.rocketHold(pad);
    for (const [r, n] of Object.entries(order.cargo || {})) {
      const got = this.take(from, r, Math.min(n, room), pad.id);
      if (got > 0) { cargo[r] = got; room -= got; }
    }
    const id = this.newId('s');
    const sh = {
      id, name: this.rocketName(), signal: to, modules: this.rocketModules(pad, to), cargo, price: chk.price,
      state: 'prep', phaseT: 0, world: from, pad: pad.id, cruiseTime: this.cruiseTime(from, to), gated: this.gated(from, to),
      from: { world: from, pad: pad.id, dir: pad.dir.slice() }, to: { world: to, pad: null, dir: site ? site.slice() : null },
      mission: { kind: colony ? 'colony' : 'deliver' }, auto: null, ops: null, wait: null, reservedPad: null,
    };
    this.s.ships[id] = sh;
    pad.shipId = id;
    if (order.repeat && !colony && sum(order.cargo) > 0) pad.auto = { dest: to, cargo: { ...order.cargo }, active: true, trips: 0, ship: null, wait: null };
    if (pad.auto && (order.repeat || order.auto)) { pad.auto.ship = id; sh.auto = pad.id; }
    this.emit('launchBought', { ship: sh, pad });
    return { ok: true, ship: sh, price: chk.price };
  },
  // Before the engines light, a launch can be called off for a full refund.
  cancelLaunch(id) {
    const sh = this.s.ships[id];
    if (!sh || sh.state !== 'prep') return { ok: false, err: 'It has already lifted off.' };
    this.s.credits += sh.price || 0;
    this.giveAll(sh.world, sh.cargo, true);
    const pad = this.s.buildings[sh.pad];
    if (pad && pad.auto && sh.auto) { pad.auto.active = false; pad.auto.ship = null; }
    this.dropRocket(sh);
    return { ok: true };
  },
  // A landed rocket that cannot unload: take it apart and stack what it carries on the pad.
  clearRocket(id) {
    const sh = this.s.ships[id];
    if (!sh || sh.state !== 'docked') return { ok: false, err: 'The rocket has not landed.' };
    this.giveAll(sh.world, sh.cargo, true);
    sh.cargo = {};
    this.finishTrip(sh);
    this.dropRocket(sh);
    return { ok: true };
  },
  dropRocket(sh) {
    const pad = this.s.buildings[sh.pad];
    if (pad && pad.shipId === sh.id) pad.shipId = null;
    delete this.s.ships[sh.id];
    this.emit('rocketGone', { ship: sh, pad });
  },
  rocketName() {
    const names = ['Rusty Kestrel', 'Old Faithful', 'Iron Lark', 'Copper Crow', 'Patchwork', 'Ember Jay', 'Slag Hauler', 'Bolt Bucket', 'Dawn Mule', 'Cinder Wren', 'Grit Finch', 'Long Haul', 'Frost Ferry', 'Helios Mule', 'Tin Heron'];
    const n = this.s.stats.launches, used = new Set(Object.values(this.s.ships).map(x => x.name));
    for (let i = 0; i < names.length; i++) { const k = names[(n + i) % names.length]; if (!used.has(k)) return k; }
    return 'Rocket ' + (n + 1);
  },

  // ---------- Flight ----------
  flightEta(sh) {
    const c = sh.cruiseTime || 0;
    switch (sh.state) {
      case 'prep': return PREP_TIME - sh.phaseT + LAUNCH_TIME + c + LAND_TIME;
      case 'launch': return LAUNCH_TIME - sh.phaseT + c + LAND_TIME;
      case 'cruise': return Math.max(0, c - sh.phaseT) + LAND_TIME;
      case 'orbit': return LAND_TIME;
      case 'land': return Math.max(0, LAND_TIME - sh.phaseT);
    }
    return 0;
  },
  flightProgress(sh) { return 1 - Math.max(0, Math.min(1, this.flightEta(sh) / (PREP_TIME + LAUNCH_TIME + (sh.cruiseTime || 0) + LAND_TIME))); },
  // Rockets on their way somewhere, next arrival first.
  flights() { return Object.values(this.s.ships).filter(x => x.state !== 'docked').sort((a, b) => this.flightEta(a) - this.flightEta(b)); },
  updateShip(sh, dt) {
    sh.phaseT += dt;
    if (sh.state === 'prep') {
      if (sh.phaseT < PREP_TIME) return;
      const pad = this.s.buildings[sh.pad];
      if (pad) pad.shipId = null;
      sh.pad = null; sh.state = 'launch'; sh.phaseT = 0;
      this.s.stats.launches++;
      if (sh.mission.kind === 'colony') this.s.stats.colonyLaunches++;
      this.emit('launch', { ship: sh });
    } else if (sh.state === 'launch') {
      if (sh.phaseT < LAUNCH_TIME) return;
      sh.state = 'cruise'; sh.phaseT = 0;
      sh.cruiseTime ??= this.cruiseTime(sh.from.world, sh.to.world);
    } else if (sh.state === 'cruise') {
      if (sh.phaseT >= sh.cruiseTime) this.arriveOrbit(sh);
    } else if (sh.state === 'orbit') {
      if (sh.phaseT > 1) { sh.phaseT = 0; this.tryLand(sh); }
    } else if (sh.state === 'land') {
      if (sh.phaseT >= LAND_TIME) this.touchdown(sh);
    } else this.updateDocked(sh, dt);
  },
  arriveOrbit(sh) {
    sh.world = sh.to.world;
    if (sh.mission.kind === 'colony') { sh.state = 'land'; sh.phaseT = 0; this.emit('descend', { ship: sh }); return; }
    if (this.tryLand(sh)) return;
    sh.state = 'orbit'; sh.phaseT = 0; sh.reservedPad = null;
  },
  tryLand(sh) {
    const w = sh.to.world, fp = this.freePadOn(w, sh.id);
    if (!fp) {
      sh.wait = this.padsOn(w).length ? 'Circling: every pad on ' + WORLDS[w].name + ' is busy.' : 'Circling: ' + WORLDS[w].name + ' has no pad. Build a Landing Pad.';
      return false;
    }
    sh.reservedPad = fp.id; sh.to.pad = fp.id; sh.to.dir = fp.dir.slice();
    sh.state = 'land'; sh.phaseT = 0; sh.wait = null;
    this.emit('descend', { ship: sh });
    return true;
  },
  touchdown(sh) {
    sh.world = sh.to.world;
    sh.state = 'docked'; sh.phaseT = 0;
    if (sh.mission.kind === 'colony') this.foundColony(sh, sh.world, sh.to.dir);
    else {
      const pad = this.s.buildings[sh.to.pad];
      if (pad) { pad.shipId = sh.id; sh.pad = pad.id; }
      sh.reservedPad = null;
    }
    sh.ops = { phase: 'unload', t: 0 };
    this.emit('landed', { ship: sh });
  },
  updateDocked(sh, dt) {
    const ops = sh.ops ||= { phase: 'unload', t: 0 };
    ops.t += dt;
    if (ops.phase === 'pack') { if (ops.t >= 2) this.dropRocket(sh); return; }
    if (ops.t < 0.2) return;
    ops.t = 0;
    const res = Object.keys(sh.cargo)[0];
    if (!res) { this.finishTrip(sh); ops.phase = 'pack'; sh.wait = null; return; }
    const moved = this.unloadCargo(sh, res, 5);
    sh.wait = moved > 0 ? null : 'Waiting for storage space on ' + WORLDS[sh.world].name + '. Build a Warehouse.';
  },
  unloadCargo(sh, res, n) {
    const have = sh.cargo[res] || 0, want = Math.min(n, have);
    // Fuel goes to a Reservoir when there is one, because pads cannot pass it on.
    const tank = res === 'fuel' && this.fuelHolders(sh.world).find(b => b.type === 'reservoir' && this.roomFor(b, 'fuel') > 0);
    const moved = want - this.give(sh.world, res, want, false, tank ? tank.id : sh.pad);
    sh.cargo[res] = have - moved;
    if (sh.cargo[res] <= 1e-9) delete sh.cargo[res];
    if (moved > 0) { const dl = this.s.stats.delivered; dl[res] = (dl[res] || 0) + moved; }
    return moved;
  },
  finishTrip(sh) {
    if (sh.done) return;
    sh.done = true;
    const home = sh.auto && this.s.buildings[sh.auto];
    if (home && home.auto && home.auto.ship === sh.id) {
      home.auto.ship = null; home.auto.trips++; this.s.stats.trips++;
      this.emit('trip', { pad: home, ship: sh });
    } else this.emit('unloaded', { ship: sh });
  },

  // ---------- Repeat launches ----------
  setRepeat(pad, on) { if (pad.auto) { pad.auto.active = on; pad.auto.wait = null; } },
  clearRepeat(pad) { if (pad.auto) pad.auto = null; },
  repeats() { return Object.values(this.s.buildings).filter(b => b.auto && b.auto.active); },
  updateRepeats() {
    for (const pad of this.repeats()) {
      const a = pad.auto;
      if (a.ship && this.s.ships[a.ship]) { a.wait = null; continue; }
      a.ship = null;
      a.wait = null;
      const short = Object.entries(a.cargo).find(([r, n]) => this.stock(pad.world, r) < this.repeatNeed(pad.world, r, n) - 0.01);
      if (short) { a.wait = { res: short[0], have: this.stock(pad.world, short[0]), need: this.repeatNeed(pad.world, short[0], short[1]) }; continue; }
      const r = this.launch(pad.id, { dest: a.dest, cargo: a.cargo, auto: true });
      if (!r.ok) a.wait = { text: r.err };
    }
  },
  // A full load, or as much as this world could ever store at once.
  repeatNeed(world, res, n) {
    let cap = 0;
    for (const b of this.holdersFor(world, res)) cap += Math.max(0, this.roomFor(b, res)) + (b.stock[res] || 0);
    return Math.max(1, Math.min(n, Math.floor(cap * 0.9)));
  },

  // ---------- Old saves ----------
  // Rockets used to be printed in a Mill, owned and fuelled. Pay those back and turn cargo routes into repeats.
  migrateRockets() {
    const s = this.s;
    if (s.signals) return;
    s.signals = 1;
    let refund = 0, rockets = 0, routes = 0;
    const back = [];
    for (const b of Object.values(s.buildings)) {
      delete b.printFor;
      if (b.type !== 'mill') continue;
      for (const [id, w] of Object.entries(s.wires)) if (w.from === b.id || w.to === b.id) delete s.wires[id];
      back.push([b.world, b.stock], [b.world, b.out], [b.world, b.job ? b.job.paid : {}]);
      delete s.buildings[b.id];
      refund += OLD_MILL_PRICE;
    }
    for (const cr of Object.values(s.cargoRoutes || {})) {
      cr.stops.forEach((stop, i) => {
        const other = cr.stops[1 - i].world, pads = this.padsOn(stop.world).filter(b => !b.auto);
        const pad = pads.find(b => b.id === stop.pad) || pads[0];
        if (!pad || !sum(stop.load)) return;
        let room = this.rocketHold(pad);
        const cargo = {};
        for (const [r, n] of Object.entries(stop.load)) { const k = Math.min(n, room); if (k > 0) { cargo[r] = k; room -= k; } }
        pad.auto = { dest: other, cargo, active: !!cr.active, trips: 0, ship: null, wait: null };
        routes++;
      });
    }
    delete s.cargoRoutes;
    for (const sh of Object.values(s.ships)) {
      if (sh.state === 'docked') {
        back.push([sh.world, sh.cargo], [sh.world, { fuel: sh.fuel || 0 }]);
        const pad = s.buildings[sh.pad];
        if (pad) pad.shipId = null;
        delete s.ships[sh.id];
        refund += OLD_ROCKET_REFUND; rockets++;
        continue;
      }
      Object.assign(sh, { signal: sh.to.world, auto: null, ops: null, cruiseTime: sh.cruiseTime ?? this.cruiseTime(sh.from.world, sh.to.world) });
      if (sh.mission.kind !== 'colony') sh.mission = { kind: 'deliver' };
      delete sh.route; delete sh.fuel;
    }
    for (const b of Object.values(s.buildings)) if (b.shipId && !s.ships[b.shipId]) b.shipId = null;
    for (const [w, items] of back) this.giveAll(w, items || {}, true);
    s.credits += refund;
    this.migrated = { refund, rockets, routes };
  },
};
