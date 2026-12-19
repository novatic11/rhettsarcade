// Space stations: one per colony, sent up by a Space Station Launcher and grown module by module on a grid.
// Pure game logic, mixed into Sim. Where a module sits matters: wings want open space, farms resonate side by
// side, and radiators work best touching something hot.
import { WORLDS, RES, RESEARCH } from './data.js';
import { terrainOf, norm, cross, scale, add } from './terrain.js';

export const STATION_COUNTDOWN = 5;
export const STATION_FLIGHT = 10;
export const CAPSULE_TIME = 6;
export const GRID = 4; // cells run from -GRID to GRID on both axes
export const ORBIT_SPEED = 0.012;
export const ROCK_LIFE = 28;
export const ANTIMATTER_ORBIT_PRICE = 200;
const ROCK_EVERY = 60;
const CORE_ENERGY = 12, CORE_HOLD = 10, CORE_COOL = 2;

export const FARM_MIN = 50, FARM_MAX = 200, FARM_RATE = 0.1;
export const OVERDRIVE = { heat: 2, cooldown: 30 };
// The longer Overdrive is held, the faster it makes antimatter, and the faster it heats up.
export const overdriveMult = t => Math.min(6, 2 + 0.15 * t);

// hot: makes heat. power: energy/s it wants. am: antimatter it costs on top of credits.
export const STATION_MODULES = {
  core:     { name: 'Station Core', cost: 0, color: '#eadbc2', desc: 'The heart of the station. Makes 12 energy/s and holds 10 antimatter.' },
  truss:    { name: 'Truss', cost: 100, color: '#9aa0a6', desc: 'A cheap connector for reaching open space. It never shades a Solar Wing.' },
  wing:     { name: 'Solar Wing', cost: 500, color: '#5a8fd6', gen: 30, desc: 'Up to 30 energy/s with no night in orbit. Loses 25% for every module beside it after the first.' },
  radiator: { name: 'Radiator', cost: 400, color: '#e8843c', desc: 'Sheds 2 heat/s, plus 2 more for every farm or reactor it touches.' },
  farm:     { name: 'Antimatter Farm', cost: 3500, color: '#c58bff', hot: 4, unlock: 'antimatter', desc: 'Turns 50 to 200 energy/s into up to 0.1 antimatter/s. Farms side by side resonate: +20% each.' },
  vault:    { name: 'Containment Vault', cost: 1200, color: '#8f6ad8', hold: 60, unlock: 'antimatter', desc: 'Magnetic bottles for 60 more antimatter.' },
  reactor:  { name: 'Annihilation Reactor', cost: 2500, am: 10, color: '#6fd8ff', hot: 3, gen: 150, burn: 0.04, unlock: 'antimatter', desc: 'Burns 0.04 antimatter/s for 150 energy/s.' },
  beam:     { name: 'Power Beam', cost: 1500, color: '#f7c967', power: 60, desc: 'Sends up to 60 spare energy/s down to the launcher, day and night. Wire the launcher to your machines.' },
  lab:      { name: 'Zero-G Lab', cost: 1800, color: '#62d69e', power: 25, rp: 2, desc: '2 research/s for 25 energy/s. Each farm or reactor beside it adds 50%.' },
  net:      { name: 'Asteroid Net', cost: 1500, color: '#84b5ac', power: 10, desc: 'Nets passing asteroids for your colony. Click an asteroid yourself to bring home double.' },
  gate:     { name: 'Wormhole Gate', cost: 6000, am: 50, color: '#ff8ad0', power: 60, unlock: 'gates', desc: 'Two powered gates link their worlds: rockets between them use 80% less fuel and arrive in seconds.' },
};
export const MODULE_ORDER = ['truss', 'wing', 'radiator', 'beam', 'net', 'lab', 'farm', 'vault', 'reactor', 'gate'];
const SIDES = [[1, 0], [0, 1], [-1, 0], [0, -1]];
const one = n => Math.round(n * 10) / 10;

export function orbitRadius(world) { const d = WORLDS[world]; return d.radius * (1.15 + (d.terrain.lumpy || 0)) + 4; }
// Where a station is, relative to the middle of its world, at sim time t.
export function stationOffset(st, t) {
  const a = (t - st.t0) * ORBIT_SPEED, r = orbitRadius(st.world);
  return add(scale(st.u, Math.cos(a) * r), scale(st.v, Math.sin(a) * r));
}

export const stationMethods = {
  station(world) { return this.s.stations[world] || null; },
  launcherOn(world) { return this.buildingsOn(world).find(b => b.type === 'launcher') || null; },

  hasBeam(world) { const st = this.station(world); return !!st && st.modules.some(m => m.type === 'beam'); },

  // ---------- Launcher ----------
  stationKit(world) { return { metal: 80, components: 50, fuel: Math.round(100 + 100 * WORLDS[world].gravity) }; },
  kitProgress(b) {
    const need = this.stationKit(b.world);
    let got = 0, all = 0;
    for (const [r, n] of Object.entries(need)) { all += n; got += Math.min(n, (b.kit && b.kit[r]) || 0); }
    return got / all;
  },
  kitReady(b) { return this.kitProgress(b) > 0.9999; },
  runLauncher(b, dt) {
    const st = this.station(b.world);
    b.rate = 0;
    if (b.launch) {
      b.status = 'ok';
      const before = b.launch.t;
      b.launch.t += dt;
      if (before < STATION_COUNTDOWN && b.launch.t >= STATION_COUNTDOWN) this.emit('stationLiftoff', { b, world: b.world });
      if (b.launch.t >= STATION_COUNTDOWN + STATION_FLIGHT) this.openStation(b);
      return;
    }
    if (st) {
      // Energy beamed down from orbit comes out of the launcher's energy port.
      const e = st.beam || 0;
      b.out.energy = (b.out.energy || 0) + Math.min(e * dt, Math.max(0, Math.max(2, e * 1.5) - (b.out.energy || 0)));
      b.genRate = e;
      b.status = 'ok';
      return;
    }
    b.kit = b.kit || {};
    const missing = [];
    for (const [r, n] of Object.entries(this.stationKit(b.world))) {
      const left = n - (b.kit[r] || 0);
      if (left <= 1e-6) continue;
      const got = this.take(b.world, r, Math.min(left, 12 * dt), b.id);
      if (got > 0) b.kit[r] = (b.kit[r] || 0) + got; else missing.push(r);
    }
    if (missing.length) { b.status = 'missing'; b.detail = { missing }; }
    else b.status = this.kitReady(b) ? 'idle' : 'ok';
  },
  explainLauncher(b, out) {
    const st = this.station(b.world), world = WORLDS[b.world].name;
    if (b.launch) { out.title = 'Launching'; out.text = 'Stand clear!'; }
    else if (st) { out.title = 'Linked to orbit'; out.text = b.genRate > 0 ? 'Receiving ' + one(b.genRate) + ' energy/s from ' + st.name + '.' : 'Capsules from ' + st.name + ' land here.'; }
    else if (b.status === 'paused') { out.title = 'Switched off'; out.tone = 'warn'; out.text = 'Press Switch on to start it again.'; }
    else if (b.status === 'missing') {
      const m = b.detail.missing;
      out.title = 'Waiting for ' + m.map(r => RES[r].name).join(' and '); out.tone = 'warn';
      out.text = 'There is none left on ' + world + '. Store more in a Warehouse, pad or Gas Reservoir, or wire it in here.';
    } else if (this.kitReady(b)) { out.title = 'Ready to launch'; out.text = 'The station kit is packed.'; }
    else { out.title = 'Packing the station kit'; out.tone = 'info'; out.text = 'Parts and fuel come from storage anywhere on ' + world + '.'; }
    return out;
  },
  launchStation(id) {
    const b = this.s.buildings[id];
    if (!b || b.type !== 'launcher' || b.built < 1) return { ok: false, err: 'Finish the Space Station Launcher first.' };
    if (this.station(b.world)) return { ok: false, err: WORLDS[b.world].name + ' already has a space station.' };
    if (b.launch) return { ok: false, err: 'The countdown is already running.' };
    if (!this.kitReady(b)) return { ok: false, err: 'The station kit is not fully loaded yet.' };
    // The station settles into an orbit that starts above the launcher, kept near the equator.
    const t0 = this.s.t + STATION_COUNTDOWN + STATION_FLIGHT;
    const th = terrainOf(b.world).spinAngle(t0), d = b.dir;
    const y = Math.max(-0.3, Math.min(0.3, d[1]));
    let x = d[0] * Math.cos(th) + d[2] * Math.sin(th), z = -d[0] * Math.sin(th) + d[2] * Math.cos(th);
    const l = Math.hypot(x, z);
    if (l < 1e-3) { x = 1; z = 0; } else { x /= l; z /= l; }
    const u = norm([x * Math.sqrt(1 - y * y), y, z * Math.sqrt(1 - y * y)]);
    b.launch = { t: 0, u, v: norm(cross([0, 1, 0], u)), t0, world: b.world };
    b.paused = false;
    this.emit('stationCountdown', { b, world: b.world });
    return { ok: true };
  },
  openStation(b) {
    const L = b.launch;
    b.launch = null; b.kit = null;
    const st = this.s.stations[b.world] = {
      world: b.world, name: WORLDS[b.world].name + ' Station', u: L.u, v: L.v, t0: L.t0, nextId: 2,
      modules: [{ id: 1, type: 'core', x: 0, y: 0 }],
      am: 0, heat: 0, down: 0, od: null, odWait: 0, auto: false, capsules: [], rock: null, rockT: 20, beam: 0, gate: false, info: null,
    };
    this.updateStation(st, 0);
    this.emit('stationUp', { world: b.world, st });
  },

  // ---------- Modules ----------
  stationAt(st, x, y) { return st.modules.find(m => m.x === x && m.y === y) || null; },
  stationNeighbours(st, m) {
    const out = [];
    for (const [dx, dy] of SIDES) { const n = this.stationAt(st, m.x + dx, m.y + dy); if (n) out.push(n); }
    return out;
  },
  stationFree(st, x, y) {
    return Math.abs(x) <= GRID && Math.abs(y) <= GRID && !this.stationAt(st, x, y) && SIDES.some(([dx, dy]) => this.stationAt(st, x + dx, y + dy));
  },
  stationHold(st) { return st.modules.reduce((n, m) => n + (STATION_MODULES[m.type].hold || 0), CORE_HOLD); },
  antimatterFor(st) { return st.am + this.stock(st.world, 'antimatter'); },
  canAddModule(st, type) {
    const d = STATION_MODULES[type];
    if (!d || type === 'core') return 'Unknown module.';
    if (d.unlock && !this.has(d.unlock)) return 'Needs research: ' + RESEARCH.find(r => r.id === d.unlock).name + '.';
    if (type === 'gate' && st.modules.some(m => m.type === 'gate')) return 'One Wormhole Gate per station.';
    if (this.s.credits < d.cost) return 'Need ' + Math.ceil(d.cost - this.s.credits) + ' more credits.';
    if (d.am && this.antimatterFor(st) < d.am) return 'Needs ' + d.am + ' antimatter here or in storage on ' + WORLDS[st.world].name + '.';
    return null;
  },
  addModule(world, type, x, y) {
    const st = this.station(world);
    if (!st) return { ok: false, err: 'No station here.' };
    const why = this.canAddModule(st, type);
    if (why) return { ok: false, err: why };
    if (!this.stationFree(st, x, y)) return { ok: false, err: 'Modules attach to a free side of the station.' };
    const d = STATION_MODULES[type];
    this.s.credits -= d.cost;
    if (d.am) { const a = Math.min(st.am, d.am); st.am -= a; if (d.am > a) this.take(world, 'antimatter', d.am - a); }
    const m = { id: st.nextId++, type, x, y };
    st.modules.push(m);
    this.updateStation(st, 0);
    // A first Power Beam hooks the launcher up to nearby machines.
    const pad = type === 'beam' && this.s.autoConnect && this.launcherOn(world);
    if (pad && pad.built >= 1) this.autoConnect(pad);
    this.emit('stationModule', { world, m });
    return { ok: true, m };
  },
  removeModule(world, id) {
    const st = this.station(world), m = st && st.modules.find(q => q.id === id);
    if (!m) return { ok: false, err: 'No such module.' };
    if (m.type === 'core') return { ok: false, err: 'The Station Core holds everything together.' };
    if (st.od) return { ok: false, err: 'Bank the Overdrive first.' };
    const rest = st.modules.filter(q => q !== m), seen = new Set([rest[0]]), todo = [rest[0]];
    while (todo.length) { const a = todo.pop(); for (const b of rest) if (!seen.has(b) && Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1) { seen.add(b); todo.push(b); } }
    if (seen.size !== rest.length) return { ok: false, err: 'Other modules hang on this one. Remove them first.' };
    const d = STATION_MODULES[m.type];
    st.modules = rest;
    this.s.credits += d.cost;
    if (d.am) st.am += d.am;
    this.stationOverflow(st);
    this.updateStation(st, 0);
    this.emit('stationModuleRemoved', { world, m });
    return { ok: true, refund: d.cost };
  },
  // Antimatter that no longer fits is stored on the ground when there is room, and sold otherwise.
  stationOverflow(st) {
    const over = st.am - this.stationHold(st);
    if (over <= 1e-9) return 0;
    st.am -= over;
    const left = this.give(st.world, 'antimatter', over);
    if (left > 0) this.sellAntimatter(left);
    return over;
  },
  sellAntimatter(n) {
    const cr = n * ANTIMATTER_ORBIT_PRICE;
    this.s.credits += cr; this.s.earned += cr;
    this.s.stats.sold.antimatter = (this.s.stats.sold.antimatter || 0) + n;
    return cr;
  },

  // ---------- Running ----------
  wingOutput(st, m) {
    const crowd = this.stationNeighbours(st, m).filter(n => n.type !== 'truss').length;
    return STATION_MODULES.wing.gen * this.solarMult(st.world) * Math.max(0.25, 1 - 0.25 * Math.max(0, crowd - 1));
  },
  hotNeighbours(st, m) { return this.stationNeighbours(st, m).filter(n => STATION_MODULES[n.type].hot).length; },
  farmBoost(st, m) { return 1 + 0.2 * this.stationNeighbours(st, m).filter(n => n.type === 'farm').length; },
  updateStation(st, dt) {
    const M = STATION_MODULES, ms = st.modules, online = !(st.down > 0);
    const of = type => ms.filter(m => m.type === type);
    const on = type => of(type).filter(m => !m.off);
    let gen = CORE_ENERGY, heat = 0, cool = CORE_COOL, made = 0, burn = 0, rp = 0;
    for (const m of ms) { m.k = 0; m.note = m.off ? 'Switched off' : ''; m.val = 0; }
    for (const m of of('wing')) { m.val = this.wingOutput(st, m); m.k = 1; gen += m.val; }
    for (const m of of('radiator')) { m.val = 2 + 2 * this.hotNeighbours(st, m); m.k = 1; cool += m.val; }
    for (const m of on('reactor')) {
      const eat = M.reactor.burn * dt;
      if (!online) { m.note = 'Cooling down'; continue; }
      if (st.am <= eat) { m.note = 'Needs antimatter'; continue; }
      st.am -= eat; burn += M.reactor.burn;
      m.k = 1; m.val = M.reactor.gen; gen += m.val; heat += M.reactor.hot;
    }
    let left = gen;
    const feed = type => {
      let n = 0;
      for (const m of on(type)) {
        if (left + 1e-9 < M[type].power) { m.note = 'Needs ' + M[type].power + ' energy/s'; continue; }
        left -= M[type].power; m.k = 1; n++;
      }
      return n;
    };
    const gates = feed('gate'), nets = feed('net');
    feed('lab');
    for (const m of on('lab')) if (m.k) { m.val = M.lab.rp * (1 + 0.5 * this.hotNeighbours(st, m)); rp += m.val; }
    // Farms share what is left. Below 50 energy/s a farm cannot hold its field, so fewer farms run instead.
    const farms = on('farm'), full = !st.od && st.am >= this.stationHold(st) - 1e-6;
    const running = online && !full ? Math.min(farms.length, Math.floor((left + 1e-9) / FARM_MIN)) : 0;
    const share = running ? Math.min(FARM_MAX, left / running) : 0;
    farms.forEach((m, i) => {
      if (i >= running) { m.note = !online ? 'Cooling down' : full ? 'Antimatter storage full' : 'Needs at least ' + FARM_MIN + ' energy/s'; return; }
      m.k = share / FARM_MAX; left -= share;
      m.val = FARM_RATE * m.k * this.farmBoost(st, m) * (st.od ? overdriveMult(st.od.t) : 1);
      made += m.val; heat += M.farm.hot * m.k * (st.od ? OVERDRIVE.heat : 1);
    });
    // The beam only sends what the station can spare.
    st.beam = 0;
    const linked = this.launcherOn(st.world);
    for (const m of on('beam')) {
      if (!linked || linked.built < 1) { m.note = 'Needs a Space Station Launcher below'; continue; }
      m.val = Math.max(0, Math.min(M.beam.power, left)); left -= m.val; st.beam += m.val; m.k = m.val / M.beam.power;
      if (m.val < 0.5) m.note = 'No spare energy';
    }
    const wasGate = st.gate;
    st.gate = gates > 0;
    // Overdrive runs hotter every second and swamps half of the cooling, so every station breaks in the end.
    if (st.od) { heat += 2 + st.od.t * 0.2 + st.od.t * st.od.t * 0.01; cool *= 0.5; }
    st.info = { gen, use: gen - left, heatIn: heat, cool, made, burn, rp, hold: this.stationHold(st), nets };
    if (!(dt > 0)) return;
    if (st.gate !== wasGate) this.emit('stationGate', { world: st.world, on: st.gate });

    if (rp) { this.s.rp += rp * dt; this.s.rpTotal += rp * dt; }
    if (made) {
      const got = st.od ? made * dt : Math.max(0, Math.min(made * dt, st.info.hold - st.am));
      this.s.stats.produced.antimatter = (this.s.stats.produced.antimatter || 0) + got;
      this.s.seenRes.antimatter = true;
      if (st.od) st.od.pot += got; else st.am += got;
    }
    st.odWait = Math.max(0, st.odWait - dt);
    st.down = Math.max(0, st.down - dt);
    st.heat = Math.max(0, Math.min(100, st.heat + (heat - cool) * dt));
    if (st.od) {
      st.od.t += dt;
      if (st.heat >= 100) {
        const lost = st.od.pot;
        st.od = null; st.down = 30; st.odWait = OVERDRIVE.cooldown + 30; st.heat = 70;
        this.emit('stationBreach', { world: st.world, lost });
      } else if (!running) this.stopOverdrive(st.world);
    } else if (st.heat >= 100) {
      st.down = 20;
      if (!st.warned) { st.warned = true; this.emit('stationHot', { world: st.world }); }
    } else if (st.heat < 5) st.warned = false;

    for (const c of st.capsules) c.t += dt;
    for (const c of st.capsules.filter(c => c.t >= CAPSULE_TIME)) {
      const lost = this.give(st.world, 'antimatter', c.n, false, (this.launcherOn(st.world) || {}).id);
      if (lost > 0) this.sellAntimatter(lost);
      this.emit('capsule', { world: st.world, n: c.n, auto: c.auto, sold: lost });
    }
    st.capsules = st.capsules.filter(c => c.t < CAPSULE_TIME);
    if (st.auto && !st.capsules.length && st.am >= this.stationReserve(st) + Math.min(10, st.info.hold - this.stationReserve(st)) - 1e-6) this.dropAntimatter(st.world, true);

    if (st.rock) {
      st.rock.t += dt;
      if (st.rock.t >= ROCK_LIFE) { if (nets) this.catchRock(st.world, false); else st.rock = null; }
    } else if (nets) {
      st.rockT -= dt * (1 + 0.25 * (nets - 1));
      if (st.rockT <= 0) { st.rockT = ROCK_EVERY; this.spawnRock(st); }
    }
  },

  // ---------- Overdrive: a bonus pot that grows until you bank it or the field breaks ----------
  startOverdrive(world) {
    const st = this.station(world);
    if (!st || st.od) return { ok: false, err: 'Overdrive is already running.' };
    if (st.down > 0) return { ok: false, err: 'The station is still cooling down.' };
    if (st.odWait > 0) return { ok: false, err: 'Overdrive is ready in ' + Math.ceil(st.odWait) + ' s.' };
    const full = st.am >= this.stationHold(st) - 1e-6;
    if (!st.modules.some(m => m.type === 'farm' && !m.off && (m.k > 0 || full))) return { ok: false, err: 'Overdrive needs a running Antimatter Farm.' };
    st.od = { t: 0, pot: 0 };
    this.emit('stationOverdrive', { world });
    return { ok: true };
  },
  stopOverdrive(world) {
    const st = this.station(world);
    if (!st || !st.od) return { ok: false, err: 'Overdrive is not running.' };
    const pot = st.od.pot;
    st.od = null; st.odWait = OVERDRIVE.cooldown;
    st.am += pot;
    this.stationOverflow(st);
    this.emit('stationBanked', { world, pot });
    return { ok: true, pot };
  },

  // ---------- Antimatter home ----------
  stationReserve(st) { return st.modules.some(m => m.type === 'reactor' && !m.off) ? 3 : 0; },
  dropAntimatter(world, auto = false) {
    const st = this.station(world);
    if (!st) return { ok: false, err: 'No station here.' };
    const pad = this.launcherOn(world);
    if (!pad || pad.built < 1) return { ok: false, err: 'Capsules land at a Space Station Launcher. Build one on ' + WORLDS[world].name + '.' };
    const n = Math.min(20, st.am - this.stationReserve(st));
    if (n < 0.1) return { ok: false, err: 'No antimatter to spare yet.' };
    st.am -= n;
    st.capsules.push({ n, t: 0, auto });
    this.emit('capsuleDrop', { world, n, auto });
    return { ok: true, n };
  },
  sellFromOrbit(world) {
    const st = this.station(world), n = st ? st.am - this.stationReserve(st) : 0;
    if (n < 0.01) return { ok: false, err: 'No antimatter to spare yet.' };
    st.am -= n;
    return { ok: true, n, credits: this.sellAntimatter(n) };
  },

  // ---------- Asteroids ----------
  spawnRock(st) {
    const roll = Math.random(), local = Object.keys(WORLDS[st.world].resources).filter(r => r !== 'gas');
    let kind;
    if (roll < 0.1) kind = { res: 'antimatter', n: 1.5 };
    else if (roll < 0.25) kind = { res: 'credits', n: 250 };
    else if (roll < 0.45) kind = { res: 'electronics', n: 8 };
    else kind = { res: local[Math.floor(Math.random() * local.length)] || 'ore', n: 30 };
    st.rock = { ...kind, id: st.nextId++, t: 0, side: Math.random() < 0.5 ? -1 : 1 };
    this.emit('rock', { world: st.world, rock: st.rock });
  },
  catchRock(world, byHand) {
    const st = this.station(world), rock = st && st.rock;
    if (!rock) return { ok: false, err: 'It drifted away.' };
    const n = rock.n * (byHand ? 2 : 1);
    st.rock = null;
    if (rock.res === 'credits') { this.s.credits += n; this.s.earned += n; }
    else if (rock.res === 'antimatter') { st.am += n; this.s.seenRes.antimatter = true; this.stationOverflow(st); }
    else this.give(world, rock.res, n);
    this.emit('rockCaught', { world, rock, n, byHand });
    return { ok: true, n, res: rock.res };
  },
  rockLabel(rock, n = rock.n) { return rock.res === 'credits' ? n + ' credits of gold' : one(n) + ' ' + RES[rock.res].name; },

  // ---------- Wormholes ----------
  gated(a, b) { const g = w => this.s.stations[w] && this.s.stations[w].gate; return a !== b && !!(g(a) && g(b)); },

  // What a spot does for a module before you buy it.
  previewModule(st, type, x, y) {
    const m = { type, x, y }, near = this.stationNeighbours(st, m), hot = this.hotNeighbours(st, m);
    const p = { short: '', tip: '', good: false, poor: false };
    if (type === 'wing') {
      const w = this.wingOutput(st, m), best = STATION_MODULES.wing.gen * this.solarMult(st.world);
      p.short = '' + Math.round(w); p.good = w >= best - 0.01; p.poor = w < best * 0.7;
      p.tip = one(w) + ' energy/s here' + (p.good ? ', in open space.' : ', shaded by its neighbours.');
    } else if (type === 'radiator') { p.short = '-' + (2 + 2 * hot); p.good = hot > 0; p.tip = 'Sheds ' + (2 + 2 * hot) + ' heat/s here' + (hot ? ', next to ' + hot + ' hot module' + (hot > 1 ? 's' : '') : '') + '.'; }
    else if (type === 'farm') { const b = Math.round((this.farmBoost(st, m) - 1) * 100); p.good = b > 0; p.short = b ? '+' + b + '%' : ''; p.tip = b ? 'Resonates with ' + b / 20 + ' farm' + (b > 20 ? 's' : '') + ': +' + b + '% for each side.' : 'No other farm beside it yet.'; }
    else if (type === 'lab') { p.good = hot > 0; p.short = '' + (2 + hot); p.tip = 2 + hot + ' research/s here' + (hot ? ', boosted by hot neighbours' : '') + '.'; }
    // Anything but a truss can shade the wings it lands beside.
    if (type !== 'truss') {
      const wings = near.filter(n => n.type === 'wing');
      const was = wings.reduce((n, g) => n + this.wingOutput(st, g), 0);
      const now = wings.length ? (() => { const s2 = { ...st, modules: [...st.modules, m] }; return wings.reduce((n, g) => n + this.wingOutput(s2, g), 0); })() : 0;
      if (was - now > 0.1) { p.poor = !p.good; p.tip += (p.tip ? ' ' : '') + 'Costs nearby wings ' + one(was - now) + ' energy/s.'; }
    }
    return p;
  },

  // One line on what a module is doing, and how its spot helps or hurts.
  moduleStatus(st, m) {
    const near = this.stationNeighbours(st, m), hot = this.hotNeighbours(st, m);
    if (m.note) return m.note + '.';
    switch (m.type) {
      case 'core': return 'Making ' + CORE_ENERGY + ' energy/s.';
      case 'truss': return 'Holding things together.';
      case 'wing': {
        const crowd = near.filter(n => n.type !== 'truss').length;
        return 'Making ' + one(m.val) + ' energy/s' + (crowd > 1 ? ', shaded by ' + (crowd - 1) + ' extra neighbour' + (crowd > 2 ? 's' : '') : ', in open space') + '.';
      }
      case 'radiator': return 'Shedding ' + m.val + ' heat/s' + (hot ? ', touching ' + hot + ' hot module' + (hot > 1 ? 's' : '') : '. Beside a farm or reactor it sheds more') + '.';
      case 'farm': {
        const b = this.farmBoost(st, m);
        return Math.round(m.k * FARM_MAX) + ' / ' + FARM_MAX + ' energy/s, making ' + m.val.toFixed(3) + ' antimatter/s' + (b > 1 ? ' with +' + Math.round((b - 1) * 100) + '% resonance' : '') + '.';
      }
      case 'vault': return 'Holding bottles steady.';
      case 'reactor': return 'Making ' + m.val + ' energy/s.';
      case 'beam': return 'Beaming ' + one(m.val) + ' energy/s to ' + WORLDS[st.world].name + '.';
      case 'lab': return 'Making ' + one(m.val) + ' research/s' + (hot ? ' with +' + hot * 50 + '% from hot neighbours' : '') + '.';
      case 'net': return st.rock ? 'An asteroid is passing. Click it!' : 'Watching for asteroids.';
      case 'gate': {
        const o = Object.values(this.s.stations).filter(q => q !== st && q.gate).map(q => WORLDS[q.world].name);
        return o.length ? 'Linked to ' + o.join(', ') + '.' : 'Open, waiting for a powered gate on another station.';
      }
    }
    return '';
  },
};
