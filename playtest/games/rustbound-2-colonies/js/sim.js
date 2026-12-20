// Simulation for Rustbound 2. Pure game logic: no three.js or DOM.
// Resources flow continuously along typed wires, like the original Rustbound: each tick every
// building produces, then each resource is shared out equally along its wires.
import {
  RES, GOODS, RECIPES, EXPORT_PRICES, BUILDINGS, RESEARCH, WORLDS, WORLD_ORDER, OBSERVE_TIME, OBSERVATION_PLAN, OBSERVATORY_UPGRADE,
  START_CREDITS, OBJECTIVES,
} from './data.js';
import { terrainOf, tangentFrame, norm, cross, dot, len, sub, add, scale, angleBetween } from './terrain.js';
import { stationMethods } from './station.js';
import { rocketMethods } from './rockets.js';

export { PREP_TIME, LAUNCH_TIME, LAND_TIME } from './rockets.js';

export const SAVE_VERSION = 2;
const OUT_CAP = 20;
const WIRE_MAX = 16;

export function buildingBasis(dir, yaw) {
  const { up, east, north } = tangentFrame(dir);
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const X = norm([east[0] * c + north[0] * s, east[1] * c + north[1] * s, east[2] * c + north[2] * s]);
  const Z = cross(X, up);
  return { X, Y: up, Z };
}
export const sumObj = o => Object.values(o || {}).reduce((s, v) => s + v, 0);
const sumGoods = o => { let n = 0; for (const g of GOODS) n += o[g] || 0; return n; };
const isGood = r => GOODS.includes(r);
export const RAW = ['ore', 'crystal', 'magmite'];
export const RAW_SHARE = 0.5;

export class Sim {
  constructor(state) {
    this.s = state || Sim.newState();
    this.listeners = [];
    this.wireGeom = new Map();
    this.power = {};
    this.rates = {};
    this.rateWindow = [];
    this.objTimer = 0;
    this.repeatTimer = 0;
    // Saves from before the full Helios system lack the newer worlds.
    for (const id of WORLD_ORDER) if (!this.s.worlds[id]) this.s.worlds[id] = { discovered: false, colony: false, revealed: {}, recovered: {} };
    this.s.stations ||= {};
    this.migrateRockets();
    // Saves from when extractors sat on deposits: keep each one mining what it mined.
    for (const b of Object.values(this.s.buildings)) {
      if (!b.deposit) continue;
      const f = terrainOf(b.world).features.find(x => x.fid === b.deposit);
      if (f && this.mineable(b.type, b.world).includes(f.was)) b.mine = f.was;
      delete b.deposit;
    }
    for (const w of Object.values(this.s.wires)) this.computeWireGeom(w);
  }

  static newState() {
    const s = {
      v: SAVE_VERSION, t: 0, nextId: 1, credits: START_CREDITS, earned: 0, rp: 0, rpTotal: 0,
      research: {}, discoveries: {}, worlds: {}, buildings: {}, wires: {}, ships: {}, signals: 1,
      stats: { produced: {}, sold: {}, launches: 0, colonyLaunches: 0, trips: 0, delivered: {} },
      stations: {}, obj: { index: 0, done: [] }, observe: { step: 0, t: 0 }, seenRes: { energy: true },
      autoConnect: true,
    };
    for (const id of WORLD_ORDER) s.worlds[id] = { discovered: id === 'cinder', colony: id === 'cinder', revealed: {}, recovered: {} };
    const t = terrainOf('cinder');
    const id = 'b' + s.nextId++;
    s.buildings[id] = { id, type: 'launchpad', world: 'cinder', dir: t.startDir.slice(), yaw: 0, built: 1, stock: {}, out: {}, paused: false };
    return s;
  }

  on(fn) { this.listeners.push(fn); }
  emit(type, data) { for (const fn of this.listeners) fn(type, data || {}); }
  newId(p) { return p + this.s.nextId++; }
  has(tech) { return !!this.s.research[tech]; }
  bld(id) { return this.s.buildings[id]; }

  // ---------- Multipliers ----------
  extractMult() { return this.has('deepcore') ? 2 : this.has('bits') ? 1.5 : 1; }
  wireCap(res) {
    const m = this.has('wires2') ? 4 : this.has('wires1') ? 2 : 1;
    if (res === 'energy') return 40 * m;
    if (res === 'gas' || res === 'fuel') return 8 * m;
    return 4 * m;
  }
  solarMult(world) { return WORLDS[world].solar * (this.has('solar2') ? 1.5 : 1); }
  storeMult() { return this.has('storage') ? 2 : 1; }
  batteryCap() { return BUILDINGS.battery.storeEnergy * this.storeMult() * (this.has('cryo') ? 2.5 : 1); }

  // ---------- World queries ----------
  buildingsOn(world) { const o = []; for (const b of Object.values(this.s.buildings)) if (b.world === world) o.push(b); return o; }
  goodsHolders(world) { return this.buildingsOn(world).filter(b => b.built >= 1 && BUILDINGS[b.type].holds === 'goods'); }
  fuelHolders(world) { return this.buildingsOn(world).filter(b => b.built >= 1 && (BUILDINGS[b.type].fuelStore || BUILDINGS[b.type].holds === 'fluid')); }
  goodsCap(b) { const d = BUILDINGS[b.type]; return d.holds === 'goods' ? d.storage * this.storeMult() : 0; }
  fluidCap(b) { const d = BUILDINGS[b.type]; return d.holds === 'fluid' ? d.storage * this.storeMult() : 0; }
  fuelCap(b) { const d = BUILDINGS[b.type]; return d.fuelStore ? d.fuelStore * this.storeMult() : 0; }
  holdersFor(world, res) { return res === 'fuel' || res === 'gas' ? this.fuelHolders(world).filter(b => res === 'fuel' || BUILDINGS[b.type].holds === 'fluid') : this.goodsHolders(world); }
  stock(world, res) { let n = 0; for (const b of this.holdersFor(world, res)) n += b.stock[res] || 0; return n; }
  stockAll(world) {
    const o = {};
    for (const b of this.buildingsOn(world)) {
      if (b.built < 1) continue;
      const d = BUILDINGS[b.type];
      if (!(d.holds || d.fuelStore)) continue;
      for (const [r, n] of Object.entries(b.stock)) if (r !== 'energy' && n > 0.001) o[r] = (o[r] || 0) + n;
    }
    return o;
  }
  roomFor(b, res) {
    const d = BUILDINGS[b.type];
    if (b.built < 1) return 0;
    if (b.type === 'battery') return res === 'energy' ? this.batteryCap() - (b.stock.energy || 0) : 0;
    if (res === 'fuel' && d.fuelStore) return this.fuelCap(b) - (b.stock.fuel || 0);
    if (d.holds === 'goods') {
      if (!isGood(res)) return 0;
      const cap = this.goodsCap(b), free = cap - sumGoods(b.stock);
      // Raw goods may fill only half of a store, so ore never crowds out components.
      return RAW.includes(res) ? Math.min(free, cap * RAW_SHARE - (b.stock[res] || 0)) : free;
    }
    if (d.holds === 'fluid') return (res === 'gas' || res === 'fuel') ? this.fluidCap(b) - (b.stock.gas || 0) - (b.stock.fuel || 0) : 0;
    if (d.sells) return d.sells.includes(res) ? d.sellRate * 3 - (b.stock[res] || 0) : 0;
    const need = this.inputNeeds(b)[res];
    if (!need) return 0;
    return Math.max(need * 5, 4) - (b.stock[res] || 0);
  }
  // Items that do not fit are returned (unless force).
  give(world, res, n, force = false, prefer = null) {
    let left = n;
    const hs = this.holdersFor(world, res);
    if (prefer) hs.sort((a, b) => (a.id === prefer ? -1 : b.id === prefer ? 1 : 0));
    for (const b of hs) {
      const room = this.roomFor(b, res);
      const put = Math.min(left, Math.max(0, room));
      if (put > 0) { b.stock[res] = (b.stock[res] || 0) + put; left -= put; }
      if (left <= 1e-9) break;
    }
    if (left > 1e-9 && force && hs.length) { hs[0].stock[res] = (hs[0].stock[res] || 0) + left; left = 0; }
    if (n - left > 0) this.s.seenRes[res] = true;
    return left;
  }
  take(world, res, n, prefer = null) {
    let got = 0;
    const hs = this.holdersFor(world, res);
    if (prefer) hs.sort((a, b) => (a.id === prefer ? -1 : b.id === prefer ? 1 : 0));
    for (const b of hs) {
      const t = Math.min(n - got, b.stock[res] || 0);
      if (t > 0) { b.stock[res] -= t; if (b.stock[res] <= 1e-9) delete b.stock[res]; got += t; }
      if (got >= n - 1e-9) break;
    }
    return got;
  }
  giveAll(world, items, force = true) { for (const [r, n] of Object.entries(items)) if (n > 0 && r !== 'energy') this.give(world, r, n, force); }

  // ---------- Recipes and ports ----------
  recipeFor(b) {
    const d = BUILDINGS[b.type];
    if (!d.recipes) return null;
    let id = b.recipe || d.recipes[0];
    if (b.type === 'lab') id = (this.has('research2') && (b.stock.electronics || 0) > 0.01) ? 'science2' : 'science';
    const base = RECIPES[id];
    const r = { id, name: base.name, in: { ...base.in }, out: { ...base.out } };
    if (id === 'metal' && this.has('refining')) r.in.ore = 1.5;
    if ((b.type === 'refinery' || b.type === 'fab') && this.has('precision')) {
      for (const k of Object.keys(r.in)) r.in[k] *= 1.5;
      for (const k of Object.keys(r.out)) r.out[k] *= 1.5;
    }
    return r;
  }
  recipeUnlocked(id) { const r = RECIPES[id]; return !r.req || this.has(r.req); }
  // Per-second input needs at full speed.
  inputNeeds(b) {
    const d = BUILDINGS[b.type];
    if (d.extract || b.type === 'observatory') return { energy: d.power };
    if (b.type === 'lab') { const o = { components: 0.25, energy: 3 }; if (this.has('research2')) o.electronics = 0.1; return o; }
    const r = this.recipeFor(b);
    return r ? r.in : {};
  }
  // What an extractor type can mine on a world. Every spot on a world holds the same materials.
  mineable(type, world) { return (BUILDINGS[type].extract || []).filter(r => WORLDS[world].resources[r]); }
  extractRes(b) { const o = this.mineable(b.type, b.world); return o.includes(b.mine) ? b.mine : o[0]; }
  extractRate(b) { return BUILDINGS[b.type].rate * WORLDS[b.world].resources[this.extractRes(b)] * this.extractMult(); }
  // Switch a drill to another material. Wires carrying the old one come off.
  setMine(b, res) {
    const old = this.extractRes(b);
    if (res === old) return { ok: true, removed: 0, made: 0 };
    if (!this.mineable(b.type, b.world).includes(res)) return { ok: false, err: WORLDS[b.world].name + ' has no ' + RES[res].name + ' to mine.' };
    if (res === 'crystal' && !this.has('crystal')) return { ok: false, err: 'Drilling Crystal needs Crystal Lattice Theory.' };
    if (b.out[old]) { this.give(b.world, old, b.out[old]); delete b.out[old]; }
    b.mine = res;
    const gone = this.wiresOf(b).outs;
    for (const w of gone) this.removeWire(w.id, true);
    const made = this.s.autoConnect && b.built >= 1 ? this.autoConnect(b).length : 0;
    return { ok: true, removed: gone.length, made };
  }

  // Resources a port can carry, given the direction.
  portRes(b, i) {
    const d = BUILDINGS[b.type], p = d.ports[i];
    if (p.res === 'mined') return [this.extractRes(b)];
    if (p.res === 'fluid') return ['gas', 'fuel'];
    if (p.res !== 'goods') return [p.res];
    if (p.dir === 'out') {
      if (d.holds === 'goods') return GOODS.slice();
      const set = new Set();
      for (const id of d.recipes || []) for (const r of Object.keys(RECIPES[id].out)) if (isGood(r)) set.add(r);
      return [...set];
    }
    if (d.holds === 'goods') return GOODS.slice();
    if (d.sells) return d.sells.slice();
    if (b.type === 'lab') return ['components', 'electronics'];
    const set = new Set();
    for (const id of d.recipes || []) for (const r of Object.keys(RECIPES[id].in)) if (isGood(r)) set.add(r);
    return [...set];
  }
  portInfo(b, i) {
    const p = BUILDINGS[b.type].ports[i];
    const t = terrainOf(b.world);
    const { X, Z } = buildingBasis(b.dir, b.yaw);
    const c = t.surfacePoint(b.dir);
    const dir = norm(add(add(c, scale(X, p.x)), scale(Z, p.z)));
    return { dir, pos: t.surfacePoint(dir, 0.1), port: p };
  }
  portLead(b, i) {
    const p = BUILDINGS[b.type].ports[i];
    const t = terrainOf(b.world);
    const { X, Z } = buildingBasis(b.dir, b.yaw);
    const l = Math.hypot(p.x, p.z) || 1, k = (l + 0.3) / l;
    return norm(add(add(t.surfacePoint(b.dir), scale(X, p.x * k)), scale(Z, p.z * k)));
  }

  // ---------- Placement ----------
  isRevealed(world, f) { return !f.hidden || !!this.s.worlds[world].revealed[f.fid]; }
  validatePlacement(type, world, dir, yaw, ignoreId = null, opts = {}) {
    const d = BUILDINGS[type];
    const t = terrainOf(world);
    if (!this.s.worlds[world].colony && !opts.colonySite) return { ok: false, err: 'You have no colony on ' + WORLDS[world].name + ' yet.' };
    const blocked = t.blockedAt(dir);
    if (blocked) return { ok: false, err: blocked };
    if (t.slopeAt(dir, d.radius) > (d.pad ? 0.24 : 0.36)) return { ok: false, err: 'Too steep here. Find flatter ground.' };
    const { east, north } = tangentFrame(dir);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, off = d.radius * 0.9 / t.R;
      const br = t.blockedAt(norm(add(dir, add(scale(east, Math.cos(a) * off), scale(north, Math.sin(a) * off)))));
      if (br) return { ok: false, err: br };
    }
    const pos = t.surfacePoint(dir);
    for (const b of this.buildingsOn(world)) {
      if (b.id === ignoreId) continue;
      const bd = BUILDINGS[b.type];
      if (len(sub(pos, t.surfacePoint(b.dir))) < d.radius + bd.radius + 0.08) return { ok: false, err: 'Too close to the ' + bd.name + '. Move around the planet to give it more room.' };
    }
    for (const fp of opts.extra || []) {
      if (len(sub(pos, t.surfacePoint(fp.dir))) < d.radius + fp.radius + 0.08) return { ok: false, err: 'Not enough room for the outpost.' };
    }
    if (d.extract && !this.mineable(type, world).length) return { ok: false, err: WORLDS[world].name + ' has no ' + d.extract.map(r => RES[r].name).join(' or ') + ' to mine.' };
    let vent = null;
    if (d.needsVent) {
      for (const f of t.features) if (f.type === 'vent' && this.isRevealed(world, f) && len(sub(pos, t.surfacePoint(f.dir))) < f.radius * 0.9) vent = f.fid;
      if (!vent) return { ok: false, err: 'Must stand on a charted thermal vent.' };
    }
    return { ok: true, vent };
  }

  canBuy(type, world) {
    const d = BUILDINGS[type];
    if (d.noBuild) return 'Cannot be bought.';
    if (type === 'launcher' && this.launcherOn(world)) return 'One Space Station Launcher per colony.';
    if (d.unlock && !this.has(d.unlock)) return 'Needs research: ' + RESEARCH.find(r => r.id === d.unlock).name + '.';
    if (this.s.credits < d.cost) return 'Need ' + Math.ceil(d.cost - this.s.credits) + ' more credits.';
    if (d.goods) for (const [r, n] of Object.entries(d.goods)) if (this.stock(world, r) < n) return 'Needs ' + n + ' ' + RES[r].name + ' in storage on ' + WORLDS[world].name + '.';
    return null;
  }

  place(type, world, dir, yaw) {
    const d = BUILDINGS[type];
    const why = this.canBuy(type, world);
    if (why) return { ok: false, err: why };
    const v = this.validatePlacement(type, world, dir, yaw);
    if (!v.ok) return v;
    this.s.credits -= d.cost;
    if (d.goods) for (const [r, n] of Object.entries(d.goods)) this.take(world, r, n);
    const id = this.newId('b');
    const b = { id, type, world, dir: dir.slice(), yaw, built: 0, stock: {}, out: {}, paused: false };
    if (d.extract) b.mine = this.mineable(type, world)[0];
    if (v.vent) b.vent = v.vent;
    if (d.recipes) b.recipe = d.recipes[0];
    if (type === 'observatory') b.level = 1;
    this.s.buildings[id] = b;
    this.emit('placed', { b });
    return { ok: true, b };
  }

  canRemove(b) {
    if (b.shipId) return 'A rocket is standing here. Wait for it to leave.';
    if (b.launch) return 'A space station is launching.';
    for (const s of Object.values(this.s.ships)) if (s.reservedPad === b.id) return 'A rocket is on its way to land here.';
    if (b.type === 'hub') return 'The Outpost Hub is the heart of this colony and cannot be removed.';
    return null;
  }

  remove(id) {
    const b = this.s.buildings[id];
    if (!b) return { ok: false };
    const why = this.canRemove(b);
    if (why) return { ok: false, err: why };
    for (const w of Object.values(this.s.wires)) if (w.from === id || w.to === id) this.removeWire(w.id, true);
    delete this.s.buildings[id];
    const d = BUILDINGS[b.type];
    this.s.credits += d.cost;
    const back = {};
    for (const src of [b.stock, b.out, b.kit || {}]) for (const [r, n] of Object.entries(src)) if (r !== 'energy') back[r] = (back[r] || 0) + n;
    if (d.goods) for (const [r, n] of Object.entries(d.goods)) back[r] = (back[r] || 0) + n;
    let lost = 0;
    for (const [r, n] of Object.entries(back)) lost += this.give(b.world, r, n, false);
    this.emit('removed', { b, refund: d.cost, lost });
    return { ok: true, refund: d.cost, lost };
  }

  move(id, dir, yaw) {
    const b = this.s.buildings[id];
    if (!b) return { ok: false };
    if (b.shipId || this.reservedFor(b.id)) return { ok: false, err: 'A rocket is using this pad.' };
    if (b.launch) return { ok: false, err: 'A space station is launching.' };
    const v = this.validatePlacement(b.type, b.world, dir, yaw, id);
    if (!v.ok) return v;
    b.dir = dir.slice(); b.yaw = yaw;
    if (v.vent) b.vent = v.vent; else delete b.vent;
    let dropped = 0;
    for (const w of Object.values(this.s.wires)) {
      if (w.from !== id && w.to !== id) continue;
      w.waypoints = [];
      const g = this.computeWireGeom(w);
      if (g.blocked || g.length > WIRE_MAX) { this.removeWire(w.id, true); dropped++; }
    }
    this.emit('moved', { b, dropped });
    return { ok: true, dropped };
  }

  // ---------- Wires ----------
  computeWireGeom(w) {
    const a = this.s.buildings[w.from], b = this.s.buildings[w.to];
    const t = terrainOf(w.world);
    const pa = this.portInfo(a, w.fromPort), pb = this.portInfo(b, w.toPort);
    const dirs = [pa.dir, this.portLead(a, w.fromPort), ...w.waypoints, this.portLead(b, w.toPort), pb.dir];
    const lift = RES[w.res].carrier === 'cable' ? 0.05 : RES[w.res].carrier === 'pipe' ? 0.09 : 0.06;
    const path = t.surfacePath(dirs, lift, 0.16);
    const cum = [0];
    for (let i = 1; i < path.points.length; i++) cum.push(cum[i - 1] + len(sub(path.points[i], path.points[i - 1])));
    const g = { points: path.points, dirs: path.dirs, cum, length: path.length, blocked: path.blocked };
    w.length = path.length;
    if (w.id) this.wireGeom.set(w.id, g);
    return g;
  }
  // All ways to wire a to b: [{res, fromPort, toPort}].
  wireOptions(a, b) {
    const da = BUILDINGS[a.type], db = BUILDINGS[b.type];
    const opts = [];
    da.ports.forEach((pa, i) => {
      if (pa.dir !== 'out') return;
      const outs = this.portRes(a, i);
      db.ports.forEach((pb, j) => {
        if (pb.dir !== 'in') return;
        const ins = this.portRes(b, j);
        for (const r of outs) if (ins.includes(r) && !opts.some(o => o.res === r)) opts.push({ res: r, fromPort: i, toPort: j });
      });
    });
    // Drop options that are already wired.
    return opts.filter(o => !Object.values(this.s.wires).some(w => w.from === a.id && w.to === b.id && w.res === o.res));
  }
  planWire(fromId, toId, res = null, waypoints = []) {
    const a = this.s.buildings[fromId], b = this.s.buildings[toId];
    if (!a || !b) return { ok: false, err: 'Pick two buildings.' };
    if (a.id === b.id) return { ok: false, err: 'A building cannot wire to itself.' };
    if (a.world !== b.world) return { ok: false, err: 'Wires stay on one world. Rockets carry goods between worlds.' };
    let opts = this.wireOptions(a, b);
    if (!opts.length) {
      const rev = this.wireOptions(b, a);
      if (rev.length) return { ok: false, err: 'Wrong way round: ' + BUILDINGS[b.type].name + ' sends to ' + BUILDINGS[a.type].name + '. Start from the building that makes the resource.' };
      const already = Object.values(this.s.wires).some(w => w.from === a.id && w.to === b.id);
      return { ok: false, err: already ? 'Already wired.' : BUILDINGS[b.type].name + ' has no input for anything the ' + BUILDINGS[a.type].name + ' sends out.' };
    }
    if (res) opts = opts.filter(o => o.res === res);
    if (!opts.length) return { ok: false, err: 'Those ports do not match.' };
    if (opts.length > 1 && !res) return { ok: true, choose: opts.map(o => o.res), from: a.id, to: b.id };
    const o = opts[0];
    const w = { id: null, world: a.world, from: a.id, fromPort: o.fromPort, to: b.id, toPort: o.toPort, res: o.res, waypoints: waypoints.map(x => x.slice()), flow: 0 };
    const g = this.computeWireGeom(w);
    if (g.blocked) return { ok: false, err: g.blocked.split(':')[0] + ' is in the way. Click open ground to bend the wire around it.', geom: g, wire: w };
    if (g.length > WIRE_MAX) return { ok: false, err: 'Too far: wires reach ' + WIRE_MAX + ' m. Add a Warehouse or Battery Bank in between.', geom: g, wire: w };
    return { ok: true, wire: w, geom: g };
  }
  connect(fromId, toId, res = null, waypoints = []) {
    const p = this.planWire(fromId, toId, res, waypoints);
    if (!p.ok || p.choose) return p;
    const w = p.wire;
    w.id = this.newId('w');
    this.s.wires[w.id] = w;
    this.computeWireGeom(w);
    this.emit('wire', { w });
    return { ok: true, w };
  }
  removeWire(id, silent = false) {
    const w = this.s.wires[id];
    if (!w) return;
    delete this.s.wires[id];
    this.wireGeom.delete(id);
    this.emit('wireRemoved', { w, silent });
  }
  wiresOf(b) {
    const ins = [], outs = [];
    for (const w of Object.values(this.s.wires)) { if (w.to === b.id) ins.push(w); if (w.from === b.id) outs.push(w); }
    return { ins, outs };
  }

  // What a building could send out on wires.
  produces(b) {
    const d = BUILDINGS[b.type];
    const o = new Set();
    d.ports.forEach((p, i) => { if (p.dir === 'out') for (const r of this.portRes(b, i)) o.add(r); });
    return [...o];
  }
  // Auto-connect (Rustbound's "Auto-connect new buildings").
  autoConnect(b, range = 7.5) {
    const t = terrainOf(b.world);
    const here = t.surfacePoint(b.dir);
    const others = this.buildingsOn(b.world).filter(o => o.id !== b.id)
      .map(o => ({ o, d: len(sub(here, t.surfacePoint(o.dir))) }))
      .filter(x => x.d <= range).sort((x, y) => x.d - y.d);
    const made = [];
    const { ins, outs } = this.wiresOf(b);
    const d = BUILDINGS[b.type];
    // Inputs this building needs.
    const needs = Object.keys(this.inputNeeds(b));
    if (d.sells) needs.push(...d.sells);
    if (d.storeEnergy) needs.push('energy');
    if (d.pad || (b.type === 'launcher' && !this.station(b.world))) needs.push('fuel');
    for (const r of needs) {
      if (ins.some(w => w.res === r)) continue;
      const usable = others.filter(x => {
        if (!this.wireOptions(x.o, b).some(op => op.res === r)) return false;
        const od = BUILDINGS[x.o.type];
        if (od.holds && r !== 'energy' && !(x.o.stock[r] > 0)) return false;
        if (x.o.type === 'launcher' && r === 'energy' && !this.hasBeam(b.world)) return false;
        return true;
      });
      // Prefer a producer with output to spare, then storage that holds it, then share the nearest producer.
      const isStore = x => { const od = BUILDINGS[x.o.type]; return od.holds || od.storeEnergy || (od.fuelStore && r === 'fuel'); };
      const chargedBattery = x => BUILDINGS[x.o.type].storeEnergy && this.wiresOf(x.o).ins.some(w => w.res === 'energy');
      const cand = (r === 'energy' && usable.find(chargedBattery)) || usable.find(x => !isStore(x) && this.spareOut(x.o, r) > 0.05) || usable.find(isStore) || usable[0];
      if (cand) { const res = this.connect(cand.o.id, b.id, r); if (res.ok) made.push(res.w); }
    }
    // Outputs: send each product to the nearest building that still needs more of it.
    if (!d.holds || d.gen || (b.type === 'launcher' && this.hasBeam(b.world))) {
      const rec = this.recipeFor(b);
      for (const r of this.produces(b)) {
        if (d.holds && r !== 'energy') continue;
        if (rec && !(r in rec.out)) continue;
        const limit = r === 'energy' ? (d.storeEnergy ? 4 : 3) : 1;
        let n = outs.filter(w => w.res === r).length;
        const fromBattery = o => this.wiresOf(o).ins.some(w => w.res === 'energy' && BUILDINGS[this.s.buildings[w.from]?.type]?.storeEnergy);
        const hungry = x => {
          const od = BUILDINGS[x.o.type];
          if (od.holds || od.storeEnergy || !this.wireOptions(b, x.o).some(op => op.res === r)) return false;
          // A battery backs up every nearby machine that has no battery yet, so the colony rides out busy spells.
          if (r === 'energy' && d.storeEnergy) return !!this.inputNeeds(x.o).energy && !fromBattery(x.o);
          return this.shortfall(x.o, r) > 0.05;
        };
        for (const x of others) {
          if (n >= limit) break;
          if (!hungry(x)) continue;
          const res = this.connect(b.id, x.o.id, r);
          if (res.ok) { made.push(res.w); n++; }
        }
        // Nobody hungry: energy charges a battery; goods and fluids go to the nearest storage, which only takes
        // what machines leave over (and raw goods fill at most half of it).
        if (n === 0) {
          const st = others.find(x => {
            const od = BUILDINGS[x.o.type];
            const store = r === 'energy' ? od.storeEnergy : r === 'fuel' ? (od.fuelStore || od.holds === 'fluid') : r === 'gas' ? od.holds === 'fluid' : od.holds === 'goods';
            return store && this.wireOptions(b, x.o).some(op => op.res === r);
          });
          if (st) { const res = this.connect(b.id, st.o.id, r); if (res.ok) made.push(res.w); }
        }
      }
    }
    return made;
  }
  isStore(b, r) { if (!b) return false; const d = BUILDINGS[b.type]; return !!(d.holds || d.storeEnergy || (d.fuelStore && r === 'fuel')); }
  // Rough output of a building, per second, for wiring decisions.
  nominalOut(src, r) {
    const d = BUILDINGS[src.type];
    if (d.holds || d.storeEnergy || (d.fuelStore && r === 'fuel')) return Infinity;
    if (d.extract) return this.extractRate(src);
    if (src.type === 'solar') return d.gen * this.solarMult(src.world);
    if (d.gen && r === 'energy') return d.gen;
    const rec = this.recipeFor(src);
    return rec && rec.out[r] ? rec.out[r] : 0;
  }
  spareOut(src, r) {
    let used = 0;
    // Exporters and storage only take what machines leave, so they do not count against spare output.
    for (const w of this.wiresOf(src).outs) if (w.res === r) { const dst = this.s.buildings[w.to]; used += dst ? (this.inputNeeds(dst)[r] || 0) : 0; }
    return this.nominalOut(src, r) - used;
  }
  // How much more of r a building could use than its wires are expected to bring.
  shortfall(b, r) {
    const d = BUILDINGS[b.type];
    const need = d.sells ? (d.sells.includes(r) ? d.sellRate : 0) : (this.inputNeeds(b)[r] || 0);
    if (!need) return 0;
    let supply = 0;
    for (const w of this.wiresOf(b).ins) {
      if (w.res !== r) continue;
      const src = this.s.buildings[w.from];
      if (!src) continue;
      // Storage only takes leftovers, so only machine wires split the supplier's output.
      const n = this.wiresOf(src).outs.filter(x => x.res === r && !this.isStore(this.s.buildings[x.to], r)).length || 1;
      supply += this.nominalOut(src, r) / n;
    }
    return need - supply;
  }
  connectColony(world) {
    let n = 0;
    for (const b of this.buildingsOn(world)) n += this.autoConnect(b).length;
    return n;
  }

  // ---------- Tick ----------
  tick(dt) {
    const s = this.s;
    s.t += dt;
    const blds = Object.values(s.buildings);
    for (const b of blds) this.updateBuilding(b, dt);
    this.transferAll(dt);
    for (const st of Object.values(s.stations)) this.updateStation(st, dt);
    for (const sh of Object.values(s.ships)) this.updateShip(sh, dt);
    if ((this.repeatTimer += dt) > 0.5) { this.repeatTimer = 0; this.updateRepeats(); }
    this.objTimer += dt;
    if (this.objTimer > 0.5) { this.objTimer = 0; this.checkObjectives(); this.sampleRates(); this.samplePower(); }
  }

  samplePower() {
    for (const wid of WORLD_ORDER) {
      if (!this.s.worlds[wid].colony) { this.power[wid] = null; continue; }
      let gen = 0, use = 0, stored = 0, cap = 0;
      for (const b of this.buildingsOn(wid)) {
        if (b.built < 1) continue;
        gen += b.genRate || 0;
        use += b.useRate || 0;
        if (b.type === 'battery') { stored += b.stock.energy || 0; cap += this.batteryCap(); }
      }
      this.power[wid] = { gen, use, stored, cap };
    }
  }
  sampleRates() {
    const snap = { t: this.s.t, p: { ...this.s.stats.produced }, rp: this.s.rpTotal, cr: this.s.earned };
    this.rateWindow.push(snap);
    while (this.rateWindow.length > 2 && this.s.t - this.rateWindow[0].t > 20) this.rateWindow.shift();
    const first = this.rateWindow[0], span = Math.max(0.5, snap.t - first.t);
    const rates = {};
    for (const r of Object.keys(snap.p)) rates[r] = ((snap.p[r] || 0) - (first.p[r] || 0)) / span;
    rates.rp = (snap.rp - first.rp) / span;
    rates.credits = (snap.cr - first.cr) / span;
    this.rates = rates;
  }

  updateBuilding(b, dt) {
    const d = BUILDINGS[b.type];
    if (b.built < 1) {
      b.built = Math.min(1, b.built + dt / d.buildTime);
      b.status = 'build';
      if (b.built >= 1) { b.status = 'ok'; this.emit('built', { b }); }
      return;
    }
    b.genRate = 0; b.useRate = 0;
    if (b.paused) { b.status = 'paused'; b.rate = 0; return; }
    if (b.type === 'launcher') return this.runLauncher(b, dt);
    if (d.gen) this.runGenerator(b, dt);
    if (d.extract) return this.runExtractor(b, dt);
    if (d.recipes) return this.runRecipe(b, dt);
    if (d.sells) return this.runExporter(b, dt);
    if (b.type === 'observatory') return this.runObservatory(b, dt);

    if (!d.gen) b.status = 'ok';
  }

  runGenerator(b, dt) {
    const d = BUILDINGS[b.type];
    let g = d.gen;
    if (b.type === 'solar') g = d.gen * this.solarMult(b.world);
    const cap = Math.max(2, d.gen * 1.5);
    const room = Math.max(0, cap - (b.out.energy || 0));
    const add = Math.min(room, g * dt);
    b.out.energy = (b.out.energy || 0) + add;
    b.genRate = g;
    b.rate = g;
    b.status = 'ok';
  }

  // Power fraction available from the energy buffer.
  energyFrac(b, need, dt) { return need <= 0 ? 1 : Math.min(1, (b.stock.energy || 0) / (need * dt)); }

  setStatus(b, limits) {
    // limits: {energy, input:{res:frac}, output}
    let k = 1, why = 'ok', detail = null;
    if (limits.output < k) { k = limits.output; why = 'full'; detail = { res: limits.outRes }; }
    const miss = [];
    for (const [r, f] of Object.entries(limits.input || {})) if (f < 0.98) miss.push(r);
    const kin = Math.min(1, ...Object.values(limits.input || {}).concat([1]));
    if (kin < k - 1e-6) { k = kin; why = 'missing'; detail = { missing: miss }; }
    if (limits.energy < k - 1e-6) { k = limits.energy; why = limits.energy <= 0.01 ? 'no_power' : 'low_power'; detail = null; }
    if (why === 'ok' && k < 0.98) why = 'low';
    b.status = why; b.detail = detail; b.k = k;
    return Math.max(0, k);
  }

  runExtractor(b, dt) {
    const d = BUILDINGS[b.type];
    const res = this.extractRes(b);
    if (res === 'crystal' && !this.has('crystal')) { b.status = 'locked'; b.rate = 0; return; }
    const R = this.extractRate(b);
    const fe = this.energyFrac(b, d.power, dt);
    const fo = Math.min(1, Math.max(0, OUT_CAP - (b.out[res] || 0)) / (R * dt));
    const k = this.setStatus(b, { energy: fe, output: fo, outRes: res });
    b.stock.energy = Math.max(0, (b.stock.energy || 0) - d.power * dt * k);
    b.useRate = d.power * k;
    const made = R * dt * k;
    b.out[res] = (b.out[res] || 0) + made;
    b.rate = R * k;
    this.produced(res, made, b);
  }

  produced(res, n, b) {
    if (n <= 0) return;
    const p = this.s.stats.produced;
    p[res] = (p[res] || 0) + n;
    this.s.seenRes[res] = true;
    if (b) { b.acc = (b.acc || 0) + n; if (b.acc >= 1) { b.acc -= 1; this.emit('produce', { b, res }); } }
  }

  runRecipe(b, dt) {
    const r = this.recipeFor(b);
    if (!this.recipeUnlocked(r.id)) { b.status = 'locked'; b.rate = 0; return; }
    const input = {};
    let fe = 1;
    for (const [res, n] of Object.entries(r.in)) {
      const f = Math.min(1, (b.stock[res] || 0) / (n * dt));
      if (res === 'energy') fe = f; else input[res] = f;
    }
    let fo = 1, outRes = null;
    for (const [res, n] of Object.entries(r.out)) {
      if (res === 'rp') continue;
      const cap = res === 'energy' ? n * 1.5 : OUT_CAP;
      const f = Math.min(1, Math.max(0, cap - (b.out[res] || 0)) / (n * dt));
      if (f < fo) { fo = f; outRes = res; }
    }
    const k = this.setStatus(b, { energy: fe, input, output: fo, outRes });
    for (const [res, n] of Object.entries(r.in)) {
      b.stock[res] = Math.max(0, (b.stock[res] || 0) - n * dt * k);
      if (b.stock[res] < 1e-9) delete b.stock[res];
    }
    b.useRate = (r.in.energy || 0) * k;
    for (const [res, n] of Object.entries(r.out)) {
      const amt = n * dt * k;
      if (res === 'rp') { this.s.rp += amt; this.s.rpTotal += amt; }
      else if (res === 'energy') { b.out.energy = (b.out.energy || 0) + amt; b.genRate = n * k; }
      else { b.out[res] = (b.out[res] || 0) + amt; this.produced(res, amt, b); }
    }
    const main = Object.entries(r.out)[0];
    b.rate = main ? main[1] * k : 0;
  }

  runExporter(b, dt) {
    const d = BUILDINGS[b.type];
    let budget = d.sellRate * dt, sold = 0;
    for (const r of d.sells) {
      const amt = Math.min(budget, b.stock[r] || 0);
      if (amt <= 0) continue;
      b.stock[r] -= amt; if (b.stock[r] < 1e-9) delete b.stock[r];
      budget -= amt; sold += amt;
      const cr = amt * EXPORT_PRICES[r];
      this.s.credits += cr; this.s.earned += cr;
      this.s.stats.sold[r] = (this.s.stats.sold[r] || 0) + amt;
      b.acc = (b.acc || 0) + cr;
      if (b.acc >= 25) { this.emit('sold', { b, credits: Math.floor(b.acc) }); b.acc = 0; }
    }
    b.rate = sold / dt;
    const { ins } = this.wiresOf(b);
    if (sold > 0) b.status = 'ok';
    else { b.status = 'missing'; b.detail = { missing: ins.length ? [ins[0].res] : [d.sells[0]] }; }
  }

  runObservatory(b, dt) {
    const d = BUILDINGS[b.type];
    const next = this.nextObservation(b.world);
    if (!next) { b.status = 'idle'; b.rate = 0; return; }
    const fe = this.energyFrac(b, d.power, dt);
    const k = this.setStatus(b, { energy: fe, output: 1 });
    b.stock.energy = Math.max(0, (b.stock.energy || 0) - d.power * dt * k);
    b.useRate = d.power * k;
    b.rate = k;
    const speed = b.level >= 2 ? OBSERVATORY_UPGRADE.speed : 1;
    b.obsT = (b.obsT || 0) + dt * k * speed;
    if (b.obsT >= OBSERVE_TIME) { b.obsT = 0; this.observe(b, next); }
  }
  nextObservation(world) {
    const s = this.s;
    const hidden = terrainOf(world).features.filter(f => f.hidden && !s.worlds[world].revealed[f.fid]);
    for (let i = s.observe.step; i < OBSERVATION_PLAN.length; i++) {
      const e = OBSERVATION_PLAN[i];
      if (e.world && !s.worlds[e.world].discovered && (!e.req || this.has(e.req))) return { kind: 'world', world: e.world, step: i };
      if (e.local && hidden.length) return { kind: 'local', step: i };
    }
    if (hidden.length) return { kind: 'local', step: null };
    for (const e of OBSERVATION_PLAN) if (e.world && !s.worlds[e.world].discovered && (!e.req || this.has(e.req))) return { kind: 'world', world: e.world, step: null };
    return null;
  }
  observationBlocked() {
    return OBSERVATION_PLAN.find(e => e.world && !this.s.worlds[e.world].discovered && e.req && !this.has(e.req)) || null;
  }
  observe(b, next) {
    if (next.step !== null && next.step >= this.s.observe.step) this.s.observe.step = next.step + 1;
    if (next.kind === 'world') this.discoverWorld(next.world, b);
    else {
      const t = terrainOf(b.world);
      const hidden = t.features.filter(f => f.hidden && !this.s.worlds[b.world].revealed[f.fid]);
      hidden.sort((x, y) => angleBetween(b.dir, x.dir) - angleBetween(b.dir, y.dir));
      if (hidden[0]) this.reveal(b.world, hidden[0], b);
    }
  }
  upgradeObservatory(b) {
    if (b.level >= 2) return { ok: false, err: 'Already upgraded.' };
    if (this.s.credits < OBSERVATORY_UPGRADE.cost) return { ok: false, err: 'Need ' + Math.ceil(OBSERVATORY_UPGRADE.cost - this.s.credits) + ' more credits.' };
    this.s.credits -= OBSERVATORY_UPGRADE.cost;
    b.level = 2;
    this.emit('upgraded', { b });
    return { ok: true };
  }
  reveal(world, f, by) {
    this.s.worlds[world].revealed[f.fid] = true;
    if (f.type === 'vent') this.grantDiscovery('vent');
    this.emit('reveal', { world, f, by });
  }
  grantDiscovery(id) {
    if (this.s.discoveries[id]) return;
    this.s.discoveries[id] = true;
    this.emit('discovery', { id });
  }
  discoverWorld(world, by) {
    const w = this.s.worlds[world];
    if (w.discovered) return;
    w.discovered = true;
    if (WORLDS[world].resources.crystal) this.grantDiscovery('crystal');
    for (const f of terrainOf(world).features) {
      if (!f.hidden && f.type === 'vent') this.grantDiscovery('vent');
    }
    this.emit('worldDiscovered', { world, by });
  }
  recoverAnomaly(world, fid) {
    const f = terrainOf(world).features.find(x => x.fid === fid);
    const w = this.s.worlds[world];
    if (!f || f.type !== 'anomaly' || !this.isRevealed(world, f)) return { ok: false, err: 'Nothing to recover.' };
    if (w.recovered[fid]) return { ok: false, err: 'Already recovered.' };
    if (!w.colony) return { ok: false, err: 'Found a colony on ' + WORLDS[world].name + ' to send a drone.' };
    w.recovered[fid] = true;
    if (f.discovery) this.grantDiscovery(f.discovery);
    if (f.rp) { this.s.rp += f.rp; this.s.rpTotal += f.rp; }
    if (f.credits) this.s.credits += f.credits;
    this.emit('recovered', { world, f });
    return { ok: true, f };
  }

  // ---------- Wire transfer (equal shares, like the original) ----------
  sourcePool(b, res) {
    const d = BUILDINGS[b.type];
    if (res === 'energy') return b.type === 'battery' ? b.stock : b.out;
    if (d.holds || d.fuelStore) return b.stock;
    return b.out;
  }
  transferAll(dt) {
    const bySource = new Map();
    for (const w of Object.values(this.s.wires)) {
      w.moved = 0;
      const key = w.from + '|' + w.res;
      let e = bySource.get(key);
      if (!e) { e = []; bySource.set(key, e); }
      e.push(w);
    }
    const room = new Map();
    const roomOf = (b, res) => {
      const k = b.id + '|' + (isGood(res) && BUILDINGS[b.type].holds === 'goods' ? 'goods' : (res === 'gas' || res === 'fuel') && BUILDINGS[b.type].holds === 'fluid' ? 'fluid' : res);
      if (!room.has(k)) room.set(k, Math.max(0, this.roomFor(b, res)));
      return k;
    };
    for (const [key, wires] of bySource) {
      const a = this.s.buildings[wires[0].from];
      const res = wires[0].res;
      if (!a || a.built < 1) continue;
      const pool = this.sourcePool(a, res);
      let avail = Math.max(0, pool[res] || 0);
      if (avail <= 1e-9) continue;
      // Machines are served first, in equal shares; storage takes what is left over.
      const tiers = [[], []];
      for (const w of wires) {
        const b = this.s.buildings[w.to];
        if (!b || b.built < 1 || b.paused) continue;
        const bd = BUILDINGS[b.type];
        const store = bd.holds || bd.storeEnergy || (bd.fuelStore && res === 'fuel') ? 1 : 0;
        tiers[store].push({ w, b, cap: this.wireCap(res) * dt, rk: roomOf(b, res) });
      }
      for (let recips of tiers) {
        let guard = 0;
        while (avail > 1e-9 && recips.length && guard++ < 6) {
          const share = avail / recips.length;
          let moved = 0;
          for (const r of recips) {
            const amt = Math.min(share, r.cap, room.get(r.rk));
            if (amt <= 0) continue;
            r.b.stock[res] = (r.b.stock[res] || 0) + amt;
            r.cap -= amt; room.set(r.rk, room.get(r.rk) - amt);
            r.w.moved += amt; moved += amt;
          }
          avail -= moved;
          recips = recips.filter(r => r.cap > 1e-9 && room.get(r.rk) > 1e-9);
          if (moved <= 1e-9) break;
        }
      }
      pool[res] = avail;
      if (pool[res] <= 1e-9) delete pool[res];
    }
    for (const w of Object.values(this.s.wires)) {
      const f = w.moved / dt;
      w.flow = (w.flow || 0) * 0.85 + f * 0.15;
      w.acc = (w.acc || 0) + w.moved;
    }
  }

  // ---------- Research ----------
  researchState(node) {
    if (this.s.research[node.id]) return 'done';
    for (const r of node.req) if (!this.s.research[r]) return 'locked';
    if (node.reqDiscovery && !this.s.discoveries[node.reqDiscovery]) return 'locked';
    if (node.reqWorld && !this.s.worlds[node.reqWorld].discovered) return 'locked';
    return this.s.rp >= node.cost ? 'ready' : 'available';
  }
  doResearch(id) {
    const node = RESEARCH.find(n => n.id === id);
    if (!node) return { ok: false };
    const st = this.researchState(node);
    if (st === 'done') return { ok: false, err: 'Already researched.' };
    if (st === 'locked') return { ok: false, err: 'Requirements not met yet.' };
    if (this.s.rp < node.cost) return { ok: false, err: 'Need ' + Math.ceil(node.cost - this.s.rp) + ' more research.' };
    this.s.rp -= node.cost;
    this.s.research[id] = true;
    this.emit('research', { node });
    return { ok: true };
  }

  // ---------- Founding colonies ----------
  hubSpotFor(world, padDir) {
    const t = terrainOf(world);
    const { east, north } = tangentFrame(padDir);
    const off = (BUILDINGS.pad.radius + BUILDINGS.hub.radius + 0.35) / t.R;
    // Of the valid spots around the pad, take the one that keeps clear of vents.
    const spots = t.features.filter(f => f.type === 'vent');
    let best = null, bestScore = -1e9;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const d = norm(add(padDir, add(scale(east, Math.cos(a) * off), scale(north, Math.sin(a) * off))));
      if (!this.validatePlacement('hub', world, d, 0, null, { colonySite: true, extra: [{ dir: padDir, radius: BUILDINGS.pad.radius }] }).ok) continue;
      const p = t.surfacePoint(d);
      let score = 3;
      for (const f of spots) score = Math.min(score, len(sub(p, t.surfacePoint(f.dir))) - f.radius);
      if (score > bestScore + 1e-6) { bestScore = score; best = d; }
    }
    return best;
  }
  validateColonySite(world, dir) {
    const v = this.validatePlacement('pad', world, dir, 0, null, { colonySite: true });
    if (!v.ok) return v;
    const hub = this.hubSpotFor(world, dir);
    if (!hub) return { ok: false, err: 'Not enough flat ground here for the Outpost Hub.' };
    return { ok: true, hub };
  }
  foundColony(sh, world, dir) {
    let site = dir, v = this.validateColonySite(world, site);
    if (!v.ok) {
      const sites = terrainOf(world).features.filter(f => f.type === 'site').sort((a, b) => angleBetween(a.dir, dir) - angleBetween(b.dir, dir));
      for (const f of sites) { v = this.validateColonySite(world, f.dir); if (v.ok) { site = f.dir; break; } }
    }
    this.s.worlds[world].colony = true;
    const padId = this.newId('b');
    this.s.buildings[padId] = { id: padId, type: 'pad', world, dir: site.slice(), yaw: 0, built: 1, stock: {}, out: {}, paused: false, shipId: sh.id };
    const hubDir = (v.ok && v.hub) || this.hubSpotFor(world, site) || norm(add(site, [0.2, 0.05, 0]));
    const { east, north } = tangentFrame(hubDir);
    const toPad = sub(site, hubDir);
    const yaw = Math.atan2(dot(toPad, north), dot(toPad, east));
    const hubId = this.newId('b');
    this.s.buildings[hubId] = { id: hubId, type: 'hub', world, dir: hubDir.slice(), yaw, built: 1, stock: {}, out: {}, paused: false };
    sh.pad = padId;
    sh.modules = sh.modules.filter(m => m !== 'colony');
    for (const [r, n] of Object.entries(sh.cargo)) this.give(world, r, n, true, hubId);
    sh.cargo = {};
    sh.reservedPad = null;
    this.emit('colony', { world, ship: sh, padId, hubId });
  }
  // ---------- Objectives ----------
  objectiveProgress(o) {
    const s = this.s;
    switch (o.kind) {
      case 'build': return [Object.values(s.buildings).filter(b => b.type === o.type && b.built >= 1).length, o.n];
      case 'produce': return [Math.floor(s.stats.produced[o.res] || 0), o.n];
      case 'earn': return [Math.floor(s.earned), o.n];
      case 'research': return [s.research[o.tech] ? 1 : 0, 1];
      case 'anyResearch': return [Object.keys(s.research).length, o.n];
      case 'discover': return [WORLD_ORDER.filter(w => w !== 'cinder' && s.worlds[w].discovered).length, o.n];
      case 'stock': { let n = 0; for (const w of WORLD_ORDER) if (s.worlds[w].colony) n += this.stock(w, o.res); return [Math.floor(n), o.n]; }
      case 'launch': return [s.stats.launches, o.n];
      case 'colonies': return [WORLD_ORDER.filter(w => s.worlds[w].colony).length, o.n];
      case 'trips': return [s.stats.trips, o.n];
      case 'colonyAt': return [s.worlds[o.world].colony ? 1 : 0, 1];
      case 'stations': return [Object.keys(s.stations).length, o.n];
      case 'gates': return [Object.values(s.stations).filter(q => q.gate).length, o.n];
      case 'routes': return [this.repeats().length, o.n];
    }
    return [0, 1];
  }
  currentObjective() { return OBJECTIVES[this.s.obj.index] || null; }
  checkObjectives() {
    const o = this.currentObjective();
    if (!o) return;
    const [a, b] = this.objectiveProgress(o);
    if (a >= b) {
      this.s.obj.done.push(o.id);
      this.s.obj.index++;
      if (o.reward) this.s.credits += o.reward;
      this.emit('objective', { o, next: this.currentObjective() });
    }
  }

  // ---------- Explanations ----------
  explain(b) {
    const d = BUILDINGS[b.type];
    const out = { title: '', text: '', tone: 'ok', wires: [], suppliers: [] };
    const { ins, outs } = this.wiresOf(b);
    const needs = this.inputNeeds(b);
    if (b.type === 'launcher' && b.built >= 1) return this.explainLauncher(b, out);
    switch (b.status) {
      case 'build': out.title = 'Under construction'; out.tone = 'info'; out.text = Math.floor(b.built * 100) + '% built. Drones are bringing parts.'; break;
      case 'paused': out.title = 'Switched off'; out.tone = 'warn'; out.text = 'Press Switch on to start it again.'; break;
      case 'no_power': case 'low_power': {
        out.title = b.status === 'no_power' ? 'No power' : 'Low power'; out.tone = b.status === 'no_power' ? 'bad' : 'warn';
        const ew = ins.filter(w => w.res === 'energy');
        const need = needs.energy || 0;
        const got = ew.reduce((s, w) => s + (w.flow || 0), 0);
        if (!ew.length) {
          out.text = 'Needs ' + fmt(need) + ' energy/s but no energy wire is connected. Wire a Solar Panel or Battery Bank into it.';
          for (const s of this.buildingsOn(b.world)) if (s.id !== b.id && this.produces(s).includes('energy')) out.suppliers.push(s.id);
        } else {
          const parts = ['Needs ' + fmt(need) + ' energy/s and receives about ' + fmt(got) + '.'];
          for (const w of ew) {
            out.wires.push(w.id);
            const src = this.s.buildings[w.from];
            out.suppliers.push(src.id);
            if (src.type === 'battery' && (src.stock.energy || 0) < 1) parts.push('Its Battery Bank is empty.');
            else if (src.type === 'solar') parts.push('That panel is shared with ' + this.wiresOf(src).outs.length + ' machines; add more panels.');
          }
          out.text = parts.join(' ');
        }
        break;
      }
      case 'missing': {
        const m = (b.detail && b.detail.missing) || [];
        out.title = 'Missing ' + m.map(r => RES[r].name).join(' and '); out.tone = 'bad';
        const parts = [];
        for (const r of m) {
          const feeding = ins.filter(w => w.res === r);
          if (!feeding.length) {
            parts.push('Nothing delivers ' + RES[r].name + (needs[r] ? ' (needs ' + fmt(needs[r]) + '/s)' : '') + '. Wire in a building that makes it, or storage that holds it.');
            for (const s of this.buildingsOn(b.world)) {
              if (s.id === b.id || s.built < 1) continue;
              const pr = this.produces(s);
              if (pr.includes(r) && (!BUILDINGS[s.type].holds || (s.stock[r] || 0) > 0)) out.suppliers.push(s.id);
            }
          } else for (const w of feeding) {
            out.wires.push(w.id);
            const src = this.s.buildings[w.from];
            out.suppliers.push(src.id);
            const sd = BUILDINGS[src.type];
            if (src.built < 1) parts.push(sd.name + ' is still being built.');
            else if (sd.holds) parts.push(sd.name + ' has run out of ' + RES[r].name + '.');
            else if (src.status && !['ok', 'low'].includes(src.status)) parts.push('Supplier ' + sd.name + ' is stalled: ' + this.explain(src).title.toLowerCase() + '.');
            else parts.push(sd.name + ' sends ' + fmt(w.flow || 0) + ' ' + RES[r].name + '/s, less than needed' + (needs[r] ? ' (' + fmt(needs[r]) + '/s)' : '') + '.');
          }
        }
        out.text = parts.join(' ');
        break;
      }
      case 'full': {
        const r = b.detail && b.detail.res;
        out.title = 'Output full'; out.tone = 'bad';
        const ow = outs.filter(w => w.res === r);
        if (!ow.length) out.text = (r ? RES[r].name : 'Output') + ' is piling up with nowhere to go. Wire it to a machine that uses it, a Warehouse, or an Exporter.';
        else {
          const parts = [];
          for (const w of ow) {
            out.wires.push(w.id);
            const dst = this.s.buildings[w.to];
            out.suppliers.push(dst.id);
            const dd = BUILDINGS[dst.type];
            if (dst.built < 1) parts.push(dd.name + ' is still being built.');
            else if (dd.holds && RAW.includes(r) && (dst.stock[r] || 0) >= this.goodsCap(dst) * RAW_SHARE - 0.5) parts.push(dd.name + ' holds all the ' + RES[r].name + ' it will take (raw goods fill at most half of a store). Wire this into a machine that uses it.');
            else if (dd.holds) parts.push(dd.name + ' is full.');
            else if (dst.paused) parts.push(dd.name + ' is switched off.');
            else parts.push(dd.name + ' cannot use it any faster (it is ' + this.explain(dst).title.toLowerCase() + ').');
          }
          out.text = parts.join(' ');
        }
        break;
      }
      case 'locked': out.title = 'Needs research'; out.tone = 'bad'; out.text = this.extractRes(b) === 'crystal' ? 'Drilling Crystal needs Crystal Lattice Theory.' : 'This recipe needs research first.'; break;
      case 'idle':
        out.title = 'Idle'; out.tone = 'info';
        if (b.type === 'observatory') { const blk = this.observationBlocked(); out.text = blk ? 'Everything in range is charted. Long-Range Optics would let it reach ' + WORLDS[blk.world].name + '.' : 'Everything in range is charted.'; }
        else out.text = 'Waiting.';
        break;
      default: {
        out.title = b.status === 'low' ? 'Running slowly' : 'Working';
        out.tone = b.status === 'low' ? 'warn' : 'ok';
        if (d.extract) out.text = 'Extracting ' + fmt(b.rate || 0) + ' ' + RES[this.extractRes(b)].name.toLowerCase() + '/s.';
        else if (b.type === 'solar') out.text = 'Making ' + fmt(b.genRate || 0) + ' energy/s (' + Math.round(this.solarMult(b.world) * 100) + '% sunlight).';
        else if (b.type === 'battery') out.text = 'Holding ' + Math.floor(b.stock.energy || 0) + ' of ' + this.batteryCap() + ' energy.';
        else if (d.sells) out.text = 'Selling ' + fmt(b.rate || 0) + ' goods/s.';
        else if (d.holds) out.text = 'Storing goods for the colony.';
        else if (b.type === 'observatory') out.text = 'Observing the sky.';
        else out.text = 'Running normally.';
      }
    }
    return out;
  }

  serialize() { return JSON.stringify(this.s); }
  static deserialize(json) {
    const s = JSON.parse(json);
    if (!s || s.v !== SAVE_VERSION) throw new Error('Unsupported save');
    return new Sim(s);
  }
}

export function fmt(n) {
  if (!isFinite(n)) return '0';
  const a = Math.abs(n);
  if (a >= 100) return n.toFixed(0);
  if (a >= 10) return n.toFixed(1).replace(/\.0$/, '');
  return n.toFixed(2).replace(/0$/, '').replace(/\.0$/, '');
}

Object.assign(Sim.prototype, stationMethods, rocketMethods);
