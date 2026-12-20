// Keeps the 3D scene in step with the simulation: buildings, wires with moving cargo, rockets,
// particles, labels, highlights, placement ghosts and picking.
import * as THREE from '../vendor/three.min.js';
import { BUILDINGS, RES, WORLDS, WORLD_ORDER, GAS_GIANT, SIGNALS, orbitR } from './data.js';
import { terrainOf, norm, sub, len, dot } from './terrain.js';
import { buildingBasis, PREP_TIME, LAUNCH_TIME, LAND_TIME, fmt } from './sim.js';
import { instantiateBuilding, animateBuilding, ghostFor, buildRocket, flameTime, STATUS_COLORS } from './models.js';
import { MAT, TEX } from './materials.js';
import { surfaceRing, decalMaterial } from './planets.js';
import { StationView } from './stationview.js';
import { STATION_COUNTDOWN } from './station.js';

export const STATUS_TONE = { ok: 'ok', low: 'warn', low_power: 'warn', no_power: 'bad', missing: 'bad', full: 'bad', idle: 'info', build: 'info', paused: 'off', locked: 'bad' };
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const _m = new THREE.Matrix4(), _v = new THREE.Vector3(), _v2 = new THREE.Vector3(), _q = new THREE.Quaternion(), _c = new THREE.Color();
const Y0 = new THREE.Vector3(0, 1, 0);
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);

// ---------- Particles ----------
class Particles {
  constructor(max, additive, tex) {
    this.max = max; this.n = 0;
    this.pos = new Float32Array(max * 3); this.vel = new Float32Array(max * 3);
    this.col = new Float32Array(max * 4); this.size = new Float32Array(max);
    this.life = new Float32Array(max); this.age = new Float32Array(max);
    this.grow = new Float32Array(max); this.drag = new Float32Array(max); this.a0 = new Float32Array(max); this.s0 = new Float32Array(max);
    this.base = new Float32Array(max * 3);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(this.pos, 3).setUsage(THREE.DynamicDrawUsage);
    this.aCol = new THREE.BufferAttribute(this.col, 4).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(this.size, 1).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos); g.setAttribute('aColor', this.aCol); g.setAttribute('aSize', this.aSize);
    g.setDrawRange(0, 0);
    this.uScale = { value: 600 };
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({
      uniforms: { tex: { value: tex }, uScale: this.uScale },
      vertexShader: 'attribute vec4 aColor; attribute float aSize; varying vec4 vC; uniform float uScale; void main(){ vC = aColor; vec4 mv = modelViewMatrix * vec4(position,1.0); gl_Position = projectionMatrix * mv; gl_PointSize = clamp(aSize * uScale / -mv.z, 0.0, 256.0); }',
      fragmentShader: additive
        ? 'uniform sampler2D tex; varying vec4 vC; void main(){ float a = texture2D(tex, gl_PointCoord).a * vC.a; gl_FragColor = vec4(vC.rgb * a, a); }'
        : 'uniform sampler2D tex; varying vec4 vC; void main(){ float a = texture2D(tex, gl_PointCoord).a * vC.a; if (a < 0.01) discard; gl_FragColor = vec4(vC.rgb, a); }',
      transparent: true, depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
    }));
    this.points.frustumCulled = false;
    this.points.renderOrder = additive ? 5 : 4;
  }
  emit(p, v, color, size, life, o = {}) {
    if (this.n >= this.max) return;
    const i = this.n++;
    this.pos[i * 3] = p.x; this.pos[i * 3 + 1] = p.y; this.pos[i * 3 + 2] = p.z;
    this.vel[i * 3] = v.x; this.vel[i * 3 + 1] = v.y; this.vel[i * 3 + 2] = v.z;
    this.base[i * 3] = color.r; this.base[i * 3 + 1] = color.g; this.base[i * 3 + 2] = color.b;
    this.s0[i] = size; this.life[i] = life; this.age[i] = 0;
    this.grow[i] = o.grow ?? 1.5; this.drag[i] = o.drag ?? 0.6; this.a0[i] = o.alpha ?? 0.8;
  }
  update(dt) {
    let i = 0;
    while (i < this.n) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) {
        const j = --this.n;
        if (i !== j) {
          for (let k = 0; k < 3; k++) { this.pos[i * 3 + k] = this.pos[j * 3 + k]; this.vel[i * 3 + k] = this.vel[j * 3 + k]; this.base[i * 3 + k] = this.base[j * 3 + k]; }
          this.s0[i] = this.s0[j]; this.life[i] = this.life[j]; this.age[i] = this.age[j]; this.grow[i] = this.grow[j]; this.drag[i] = this.drag[j]; this.a0[i] = this.a0[j];
        }
        continue;
      }
      const f = Math.exp(-this.drag[i] * dt);
      for (let k = 0; k < 3; k++) { this.vel[i * 3 + k] *= f; this.pos[i * 3 + k] += this.vel[i * 3 + k] * dt; }
      const t = this.age[i] / this.life[i];
      this.size[i] = this.s0[i] * (1 + this.grow[i] * t);
      const a = this.a0[i] * (t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85);
      this.col[i * 4] = this.base[i * 3]; this.col[i * 4 + 1] = this.base[i * 3 + 1]; this.col[i * 4 + 2] = this.base[i * 3 + 2]; this.col[i * 4 + 3] = a;
      i++;
    }
    this.points.geometry.setDrawRange(0, this.n);
    this.aPos.needsUpdate = true; this.aCol.needsUpdate = true; this.aSize.needsUpdate = true;
  }
}

// Drone that hovers over construction sites.
function makeDrone() {
  const g = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, 0.14), MAT.mustard); g.add(body);
  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), MAT.lamp); eye.position.set(0, -0.03, 0.06); g.add(eye);
  for (const [x, z] of [[0.1, 0.1], [-0.1, 0.1], [0.1, -0.1], [-0.1, -0.1]]) {
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.015, 0.02), MAT.dark); arm.position.set(x * 0.7, 0, z * 0.7); g.add(arm);
    const rot = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.005, 10), new THREE.MeshBasicMaterial({ color: '#cccccc', transparent: true, opacity: 0.45 }));
    rot.position.set(x, 0.03, z); g.add(rot);
  }
  return g;
}

export class View {
  constructor({ sim, scene, camera, rig, planets, labelRoot, renderer }) {
    this.sim = sim; this.scene = scene; this.camera = camera; this.rig = rig; this.planets = planets; this.labelRoot = labelRoot; this.renderer = renderer;
    this.buildings = new Map();
    this.wires = new Map();
    this.ships = new Map();
    this.rings = new Map();
    this.labels = new Map();
    this.tokens = {};
    this.smoke = new Particles(2600, false, TEX.smoke);
    this.glow = new Particles(1800, true, TEX.glow);
    scene.add(this.smoke.points, this.glow.points);
    this.highlight = { wires: new Set(), suppliers: new Set(), tone: 'bad' };
    this.selection = null;
    this.hoverId = null;
    this.showLabels = true;
    this.droneTpl = makeDrone();
    this.raycaster = new THREE.Raycaster();
    this.labelTimer = 0;
    this.realT = 0;
    for (const id of WORLD_ORDER) this.makeTokenMeshes(id);
    this.pulses = [];
    this.stations = new StationView(this);
  }

  setSim(sim) {
    this.sim = sim;
    for (const id of [...this.buildings.keys()]) this.removeBuilding(id);
    for (const P of Object.values(this.planets)) if (P.built) P.clearMinerals([]);
    for (const id of [...this.wires.keys()]) this.removeWire(id);
    for (const id of [...this.ships.keys()]) this.removeShip(id);
    this.stations.clear();
    for (const r of this.rings.values()) r.mesh.parent && r.mesh.parent.remove(r.mesh);
    this.rings.clear();
    for (const l of this.labels.values()) l.el.remove();
    this.labels.clear();
    this.highlight = { wires: new Set(), suppliers: new Set(), tone: 'bad' };
    this.selection = null;
  }

  group(world) { return this.planets[world].group; }

  // ---------- Buildings ----------
  basisQuat(dir, yaw) {
    const { X, Y, Z } = buildingBasis(dir, yaw);
    _m.makeBasis(V3(X), V3(Y), V3(Z));
    return new THREE.Quaternion().setFromRotationMatrix(_m);
  }
  placeObject(obj, world, dir, yaw) {
    const p = terrainOf(world).surfacePoint(dir);
    obj.position.set(p[0], p[1], p[2]);
    obj.quaternion.copy(this.basisQuat(dir, yaw));
  }
  addBuilding(b) {
    const inst = instantiateBuilding(b.type);
    const g = inst.group;
    g.userData.bid = b.id;
    g.traverse(o => { o.userData.bid = b.id; });
    this.placeObject(g, b.world, b.dir, b.yaw);
    this.group(b.world).add(g);
    const e = { b, inst, group: g, key: b.dir.join(',') + '|' + b.yaw, holo: null, drone: null, smokeT: Math.random() };
    this.buildings.set(b.id, e);
    return e;
  }
  removeBuilding(id) {
    const e = this.buildings.get(id);
    if (!e) return;
    e.group.parent && e.group.parent.remove(e.group);
    if (e.holo) e.holo.parent && e.holo.parent.remove(e.holo);
    if (e.drone) e.drone.parent && e.drone.parent.remove(e.drone);
    this.buildings.delete(id);
    const l = this.labels.get(id); if (l) { l.el.remove(); this.labels.delete(id); }
    for (const [k, r] of this.rings) if (r.bid === id) { r.mesh.parent && r.mesh.parent.remove(r.mesh); this.rings.delete(k); }
  }

  syncBuildings() {
    const s = this.sim.s, dirty = new Set();
    for (const id of [...this.buildings.keys()]) if (!s.buildings[id]) { dirty.add(this.buildings.get(id).world); this.removeBuilding(id); }
    for (const b of Object.values(s.buildings)) {
      let e = this.buildings.get(b.id);
      if (!e) e = this.addBuilding(b);
      e.b = b;
      const key = b.dir.join(',') + '|' + b.yaw;
      if (key !== e.key) {
        e.key = key;
        e.world = b.world; dirty.add(b.world);
        this.placeObject(e.group, b.world, b.dir, b.yaw);
        for (const [k, r] of this.rings) if (r.bid === b.id) { r.mesh.parent && r.mesh.parent.remove(r.mesh); this.rings.delete(k); }
      }
    }
    for (const id of dirty) this.planets[id].clearMinerals(this.sim.buildingsOn(id));
  }

  animateBuildings(dtv) {
    const s = this.sim.s, sim = this.sim, t = this.realT;
    for (const e of this.buildings.values()) {
      const b = e.b;
      const P = this.planets[b.world];
      if (!P.group.visible) continue;
      const building = b.built < 1;
      e.group.scale.set(1, building ? 0.08 + 0.92 * smooth(b.built) : 1, 1);
      if (building) {
        if (!e.holo) {
          e.holo = ghostFor(b.type);
          e.holo.traverse(o => { if (o.userData.ghostBody) o.material = MAT.holo; });
          e.holo.position.copy(e.group.position); e.holo.quaternion.copy(e.group.quaternion);
          P.group.add(e.holo);
          e.drone = this.droneTpl.clone(); P.group.add(e.drone);
        }
        const up = _v.copy(e.group.position).normalize();
        const ang = t * 1.6 + b.id.length;
        const { X, Z } = buildingBasis(b.dir, b.yaw);
        const r = BUILDINGS[b.type].radius * 0.8;
        e.drone.position.copy(e.group.position).addScaledVector(up, 1.1 + Math.sin(t * 3) * 0.08).addScaledVector(V3(X), Math.cos(ang) * r).addScaledVector(V3(Z), Math.sin(ang) * r);
        e.drone.quaternion.copy(e.group.quaternion);
        if (dtv > 0 && Math.random() < dtv * 12) {
          const wp = e.drone.getWorldPosition(new THREE.Vector3());
          const wu = up.clone().transformDirection(P.group.matrixWorld);
          this.glow.emit(wp.addScaledVector(wu, -0.05), wu.clone().multiplyScalar(-1.2).add(new THREE.Vector3((Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 0.6)), _c.set('#ffd27a'), 0.07, 0.5, { grow: -0.5, drag: 1 });
        }
      } else if (e.holo) {
        e.holo.parent && e.holo.parent.remove(e.holo); e.holo = null;
        e.drone.parent && e.drone.parent.remove(e.drone); e.drone = null;
        this.burst(b, 'dust');
      }
      const tone = STATUS_TONE[b.status] || 'ok';
      const working = !building && (b.status === 'ok' || b.status === 'low');
      const st = { t, dt: dtv, working, k: b.k ?? 1, tone, status: b.status };
      if (b.type === 'solar') {
        // Panels all lean a little the same way, to the north.
        const { X, Y, Z } = buildingBasis(b.dir, b.yaw), sl = [b.dir[0], b.dir[1] + 0.6, b.dir[2]];
        st.sunLocal = { x: dot(sl, X), y: dot(sl, Y), z: dot(sl, Z) };
        st.working = !building;
      } else if (b.type === 'battery') st.fill = (b.stock.energy || 0) / sim.batteryCap();
      else if (b.type === 'warehouse') { st.goods = b.stock; st.cap = sim.goodsCap(b); }
      else if (b.type === 'reservoir') st.fill = ((b.stock.gas || 0) + (b.stock.fuel || 0)) / Math.max(1, sim.fluidCap(b));
      else if (b.type === 'exporter' || b.type === 'freight') st.selling = (b.rate || 0) > 0.01;
      else if (b.type === 'launchpad') st.armOpen = !b.shipId;
      else if (b.type === 'launcher') { st.kit = b.kit ? sim.kitProgress(b) : 0; st.flying = !!b.launch; st.count = b.launch ? b.launch.t / STATION_COUNTDOWN : 0; st.linked = !!sim.station(b.world); st.beam = b.genRate || 0; }
      if (b.type === 'gaswell' || b.type === 'drill' || b.type === 'magdrill') st.working = working;
      animateBuilding(b.type, e.inst, st);
      if (e.inst.fired) { e.inst.fired = false; this.exporterShot(e); }
      if (dtv > 0 && working) this.buildingEmit(e, dtv);
    }
  }

  // Particle effects from working buildings.
  buildingEmit(e, dtv) {
    const b = e.b, g = e.group;
    const at = (x, y, z) => g.localToWorld(_v2.set(x, y, z)).clone();
    const up = _v.set(0, 1, 0).transformDirection(g.matrixWorld).clone();
    const jitter = s => new THREE.Vector3((Math.random() - 0.5) * s, (Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
    e.smokeT += dtv;
    switch (b.type) {
      case 'refinery': if (e.smokeT > 0.18) { e.smokeT = 0; this.smoke.emit(at(-0.24, 1.62, -0.12), up.clone().multiplyScalar(0.5).add(jitter(0.12)), _c.set('#6d625e'), 0.25, 3.2, { grow: 3, drag: 0.4, alpha: 0.55 }); } break;
      case 'thermal': if (e.smokeT > 0.22) { e.smokeT = 0; for (const x of [-0.18, 0.12]) this.smoke.emit(at(x, 1.12, -0.12), up.clone().multiplyScalar(0.45).add(jitter(0.1)), _c.set('#8a817c'), 0.18, 2.6, { grow: 3, drag: 0.4, alpha: 0.45 }); } break;
      case 'geo': if (e.smokeT > 0.12) { e.smokeT = 0; this.smoke.emit(at(-0.15, 1.15, -0.05).add(jitter(0.25)), up.clone().multiplyScalar(0.6).add(jitter(0.1)), _c.set('#f2f0ee'), 0.35, 3.5, { grow: 2.5, drag: 0.5, alpha: 0.5 }); } break;
      case 'gaswell': if (Math.random() < dtv * 14) this.glow.emit(at(0.2, 0.86, 0.3), up.clone().multiplyScalar(0.8).add(jitter(0.3)), _c.set('#ff9a4a'), 0.08, 0.6, { grow: -0.6, drag: 1.2 }); break;
      case 'magdrill': if (Math.random() < dtv * 10) this.glow.emit(at(0, 0.2, 0).add(jitter(0.3)), up.clone().multiplyScalar(0.6).add(jitter(0.6)), _c.set('#ff7b2e'), 0.07, 0.8, { grow: -0.5, drag: 1 }); break;
      case 'drill': if (e.smokeT > 0.5) { e.smokeT = 0; this.smoke.emit(at(0, 0.22, 0).add(jitter(0.3)), jitter(0.3), _c.set(terrainOf(b.world).def.palette.dust), 0.18, 1.6, { grow: 2, drag: 1.5, alpha: 0.35 }); } break;
      case 'fab': if (Math.random() < dtv * 4) for (let i = 0; i < 4; i++) this.glow.emit(at(-0.3, 0.26, 0.02), up.clone().multiplyScalar(0.5).add(jitter(1.2)), _c.set('#ffe0a0'), 0.05, 0.45, { grow: -0.7, drag: 1 }); break;
      case 'fusion': if (Math.random() < dtv * 6) this.glow.emit(at(0, 0.56, 0).add(jitter(1.0)), jitter(0.3), _c.set('#8fe6ff'), 0.1, 0.8, { grow: -0.6, drag: 0.6 }); break;
    }
  }

  exporterShot(e) {
    const cap = e.inst.parts.capsule;
    if (!cap) return;
    const p = cap.getWorldPosition(new THREE.Vector3());
    const up = _v.set(0, 1, 0).transformDirection(e.group.matrixWorld).clone();
    for (let i = 0; i < 10; i++) this.glow.emit(p, up.clone().multiplyScalar(3 + Math.random() * 2).add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(0.8)), _c.set('#ffd88a'), 0.1, 0.9, { grow: -0.5, drag: 0.4 });
    this.smoke.emit(p, up.clone().multiplyScalar(0.4), _c.set('#a09890'), 0.25, 1.5, { grow: 2, drag: 1, alpha: 0.4 });
  }

  burst(b, kind) {
    const g = this.planets[b.world].group;
    const p = V3(terrainOf(b.world).surfacePoint(b.dir, 0.15)).applyMatrix4(g.matrixWorld);
    const up = V3(b.dir).transformDirection(g.matrixWorld);
    const R = BUILDINGS[b.type].radius;
    if (kind === 'dust') {
      for (let i = 0; i < 18; i++) {
        const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).projectOnPlane(up).normalize().multiplyScalar(0.8 + Math.random()).addScaledVector(up, 0.2);
        this.smoke.emit(p.clone().addScaledVector(v, R * 0.5), v, _c.set(terrainOf(b.world).def.palette.dust), 0.3, 1.6, { grow: 2.5, drag: 2, alpha: 0.5 });
      }
    } else if (kind === 'coins') {
      for (let i = 0; i < 6; i++) this.glow.emit(p.clone().addScaledVector(up, 0.6), up.clone().multiplyScalar(1 + Math.random()).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.5)), _c.set('#ffd54a'), 0.12, 1, { grow: -0.4, drag: 1 });
    } else if (kind === 'sparkle') {
      for (let i = 0; i < 40; i++) this.glow.emit(p.clone().addScaledVector(up, 0.4), new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3).addScaledVector(up, 1.5), _c.set(i % 2 ? '#ffe08a' : '#7dffb0'), 0.12, 1.4, { grow: -0.5, drag: 1.2 });
    }
  }

  pulseAt(world, dir, color = '#ffe08a', maxR = 3) {
    const t = terrainOf(world);
    const mesh = new THREE.Mesh(surfaceRing(t, dir, 0.9, 1.0, 0.08, 64), decalMaterial(color, null, 0.9, true));
    this.planets[world].group.add(mesh);
    this.pulses.push({ mesh, t: 0, world, dir, maxR });
  }
  updatePulses(dt) {
    for (const p of this.pulses) {
      p.t += dt;
      const k = p.t / 1.6;
      const s = 0.3 + k * p.maxR;
      // Scale around the pulse centre along the tangent plane.
      const c = V3(terrainOf(p.world).surfacePoint(p.dir, 0.08));
      p.mesh.position.copy(c).multiplyScalar(1 - s);
      p.mesh.scale.setScalar(s);
      p.mesh.material.opacity = 0.9 * (1 - k);
    }
    this.pulses = this.pulses.filter(p => { if (p.t >= 1.6) { p.mesh.parent.remove(p.mesh); p.mesh.geometry.dispose(); return false; } return true; });
  }

  // ---------- Wires ----------
  makeTokenMeshes(world) {
    const crate = new THREE.InstancedMesh(new THREE.BoxGeometry(0.11, 0.09, 0.11), new THREE.MeshStandardMaterial({ map: TEX.paint, roughness: 0.6, metalness: 0.2 }), 1500);
    const pulse = new THREE.InstancedMesh(new THREE.SphereGeometry(0.045, 8, 6), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 2.4, 1.2) }), 1200);
    const blob = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshStandardMaterial({ roughness: 0.3, emissive: '#ffffff', emissiveIntensity: 0.5 }), 1200);
    for (const m of [crate, pulse, blob]) { m.count = 0; m.frustumCulled = false; m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    crate.castShadow = true;
    crate.setColorAt(0, _c.set('#ffffff')); blob.setColorAt(0, _c.set('#ffffff'));
    this.tokens[world] = { crate, pulse, blob, attached: false };
  }

  wireMesh(w, geom) {
    const carrier = RES[w.res].carrier;
    const pts = geom.points.map(p => V3(p));
    const color = new THREE.Color(RES[w.res].color);
    let mesh;
    if (carrier === 'belt') {
      const n = pts.length, pos = new Float32Array(n * 2 * 3), uv = new Float32Array(n * 2 * 2), idx = [];
      const width = 0.17;
      for (let i = 0; i < n; i++) {
        const p = pts[i];
        const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)];
        const tan = b.clone().sub(a).normalize();
        const up = p.clone().normalize();
        const side = new THREE.Vector3().crossVectors(tan, up).normalize().multiplyScalar(width / 2);
        pos.set([p.x + side.x, p.y + side.y, p.z + side.z, p.x - side.x, p.y - side.y, p.z - side.z], i * 6);
        const u = geom.cum[i] / 0.35;
        uv.set([u, 0, u, 1], i * 4);
        if (i < n - 1) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const tex = TEX.belt.clone(); tex.needsUpdate = true; tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.rotation = -Math.PI / 2; tex.center.set(0.5, 0.5);
      const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.75, metalness: 0.2, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
      mesh = new THREE.Mesh(g, mat);
      // Side rails tinted by the resource.
      const rail = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => p.clone().multiplyScalar(1.0008))), Math.max(4, n), 0.016, 4, false),
        new THREE.MeshStandardMaterial({ color, roughness: 0.5, metalness: 0.3, emissive: color, emissiveIntensity: 0.15 }));
      rail.castShadow = true;
      mesh.add(rail);
      mesh.userData.tex = tex;
      mesh.userData.speed = 1.1;
    } else {
      const r = carrier === 'pipe' ? 0.045 : 0.024;
      const curve = new THREE.CatmullRomCurve3(pts);
      const g = new THREE.TubeGeometry(curve, Math.max(6, pts.length * 2), r, carrier === 'pipe' ? 8 : 5, false);
      const mat = carrier === 'pipe'
        ? new THREE.MeshStandardMaterial({ color: color.clone().lerp(new THREE.Color('#c27a4a'), 0.35), roughness: 0.35, metalness: 0.7, emissive: color, emissiveIntensity: 0.12 })
        : new THREE.MeshStandardMaterial({ color: '#2d2627', roughness: 0.6, metalness: 0.2, emissive: color, emissiveIntensity: 0.25 });
      mesh = new THREE.Mesh(g, mat);
      mesh.userData.speed = carrier === 'pipe' ? 1.8 : 3.2;
    }
    mesh.castShadow = carrier !== 'cable';
    mesh.receiveShadow = true;
    mesh.userData.wid = w.id;
    mesh.traverse(o => { o.userData.wid = w.id; });
    return mesh;
  }

  syncWires() {
    const s = this.sim.s;
    for (const id of [...this.wires.keys()]) if (!s.wires[id]) this.removeWire(id);
    for (const w of Object.values(s.wires)) {
      const geom = this.sim.wireGeom.get(w.id) || this.sim.computeWireGeom(w);
      let e = this.wires.get(w.id);
      if (e && e.geom === geom) { e.w = w; continue; }
      if (e) this.removeWire(w.id);
      const mesh = this.wireMesh(w, geom);
      this.group(w.world).add(mesh);
      this.wires.set(w.id, { w, geom, mesh, tokens: [], hl: 0 });
    }
  }
  removeWire(id) {
    const e = this.wires.get(id);
    if (!e) return;
    e.mesh.parent && e.mesh.parent.remove(e.mesh);
    e.mesh.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    if (e.mesh.userData.tex) e.mesh.userData.tex.dispose();
    this.wires.delete(id);
  }

  pointAt(geom, s, out) {
    const cum = geom.cum, n = cum.length;
    if (s <= 0) return out.set(...geom.points[0]);
    if (s >= cum[n - 1]) return out.set(...geom.points[n - 1]);
    let lo = 0, hi = n - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (cum[mid] < s) lo = mid; else hi = mid; }
    const f = (s - cum[lo]) / Math.max(1e-6, cum[hi] - cum[lo]);
    const a = geom.points[lo], b = geom.points[hi];
    return out.set(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f);
  }

  updateWires(dtv) {
    const counts = {};
    for (const id of WORLD_ORDER) counts[id] = { crate: 0, pulse: 0, blob: 0 };
    const t = this.realT;
    for (const e of this.wires.values()) {
      const w = e.w, carrier = RES[w.res].carrier, geom = e.geom;
      const vis = this.planets[w.world].group.visible;
      const speed = e.mesh.userData.speed;
      const unit = carrier === 'belt' ? 1 : carrier === 'pipe' ? 2.5 : 4;
      const spacing = carrier === 'belt' ? 0.22 : carrier === 'pipe' ? 0.26 : 0.3;
      // Spawn tokens from delivered amounts.
      while ((w.acc || 0) >= unit) {
        w.acc -= unit;
        if (!e.tokens.length || e.tokens[e.tokens.length - 1] > spacing) e.tokens.push(0);
      }
      if (w.acc > unit * 4) w.acc = 0;
      const moving = (w.flow || 0) > 0.01;
      for (let i = 0; i < e.tokens.length; i++) e.tokens[i] += speed * dtv;
      // Tokens queue behind each other when the flow stalls.
      while (e.tokens.length && e.tokens[0] >= geom.length) e.tokens.shift();
      if (e.mesh.userData.tex && moving) e.mesh.userData.tex.offset.x -= dtv * speed / 0.35;
      // Highlight.
      const hl = this.highlight.wires.has(w.id) || (this.selection && this.selection.kind === 'wire' && this.selection.id === w.id);
      const mats = [];
      e.mesh.traverse(o => { if (o.material) mats.push(o.material); });
      for (const m of mats) {
        if (!m.emissive) continue;
        if (hl) { m.emissive.set(STATUS_COLORS[this.selection && this.selection.kind === 'wire' ? 'info' : this.highlight.tone]); m.emissiveIntensity = 0.6 + 0.5 * Math.sin(t * 6); e.hl = 1; }
        else if (e.hl) { m.emissive.set(RES[w.res].color); m.emissiveIntensity = carrier === 'belt' ? (m.map ? 0 : 0.15) : carrier === 'pipe' ? 0.12 : 0.25; }
      }
      if (!hl) e.hl = 0;
      if (!vis) continue;
      const tk = this.tokens[w.world], cnt = counts[w.world];
      const color = _c.set(RES[w.res].color);
      for (const s of e.tokens) {
        this.pointAt(geom, s, _v);
        if (carrier === 'belt') {
          if (cnt.crate >= tk.crate.count + 1 && cnt.crate >= 1500) break;
          this.pointAt(geom, s + 0.05, _v2);
          const up = _v.clone().normalize();
          const fwd = _v2.sub(_v).normalize();
          const side = new THREE.Vector3().crossVectors(fwd, up).normalize();
          const fwd2 = new THREE.Vector3().crossVectors(up, side);
          _m.makeBasis(side, up, fwd2.negate());
          _m.setPosition(_v.x + up.x * 0.05, _v.y + up.y * 0.05, _v.z + up.z * 0.05);
          if (cnt.crate < 1500) { tk.crate.setMatrixAt(cnt.crate, _m); tk.crate.setColorAt(cnt.crate, color); cnt.crate++; }
        } else if (carrier === 'pipe') {
          const up = _v.clone().normalize();
          _m.makeTranslation(_v.x + up.x * 0.0, _v.y, _v.z);
          if (cnt.blob < 1200) { tk.blob.setMatrixAt(cnt.blob, _m); tk.blob.setColorAt(cnt.blob, color); cnt.blob++; }
        } else {
          _m.makeTranslation(_v.x, _v.y, _v.z);
          if (cnt.pulse < 1200) { tk.pulse.setMatrixAt(cnt.pulse, _m); cnt.pulse++; }
        }
      }
    }
    for (const id of WORLD_ORDER) {
      const tk = this.tokens[id], c = counts[id];
      if (!tk.attached && this.planets[id].built) { this.planets[id].group.add(tk.crate, tk.pulse, tk.blob); tk.attached = true; }
      for (const k of ['crate', 'pulse', 'blob']) {
        tk[k].count = c[k];
        tk[k].instanceMatrix.needsUpdate = true;
        if (tk[k].instanceColor) tk[k].instanceColor.needsUpdate = true;
      }
    }
  }

  // ---------- Rings (selection, hover, suppliers) ----------
  ring(key, bid, world, dir, r0, r1, color, opacity = 0.9) {
    let r = this.rings.get(key);
    const sig = dir.join(',') + r0 + r1;
    if (r && r.sig !== sig) { r.mesh.parent && r.mesh.parent.remove(r.mesh); r.mesh.geometry.dispose(); r = null; }
    if (!r) {
      const mesh = new THREE.Mesh(surfaceRing(terrainOf(world), dir, r0, r1, 0.06, 56), decalMaterial(color, null, opacity, true));
      mesh.renderOrder = 3;
      this.planets[world].group.add(mesh);
      r = { mesh, bid, sig, used: true };
      this.rings.set(key, r);
    }
    r.used = true;
    r.mesh.material.color.set(color);
    return r;
  }
  updateRings() {
    for (const r of this.rings.values()) r.used = false;
    const s = this.sim.s, t = this.realT;
    const sel = this.selection;
    if (sel && sel.kind === 'building' && s.buildings[sel.id]) {
      const b = s.buildings[sel.id], R = BUILDINGS[b.type].radius;
      const r = this.ring('sel', b.id, b.world, b.dir, R + 0.12, R + 0.24, STATUS_COLORS[STATUS_TONE[b.status] || 'ok']);
      r.mesh.material.opacity = 0.7 + 0.25 * Math.sin(t * 4);
    }
    if (sel && sel.kind === 'feature') {
      const f = terrainOf(sel.world).features.find(x => x.fid === sel.fid);
      if (f) this.ring('selF', null, sel.world, f.dir, (f.radius || 0.6) + 0.1, (f.radius || 0.6) + 0.22, '#ffe08a');
    }
    if (this.hoverId && s.buildings[this.hoverId] && !(sel && sel.id === this.hoverId)) {
      const b = s.buildings[this.hoverId], R = BUILDINGS[b.type].radius;
      this.ring('hover', b.id, b.world, b.dir, R + 0.1, R + 0.17, '#ffffff', 0.5);
    }
    for (const id of this.highlight.suppliers) {
      const b = s.buildings[id];
      if (!b) continue;
      const R = BUILDINGS[b.type].radius;
      const r = this.ring('sup:' + id, id, b.world, b.dir, R + 0.12, R + 0.3, STATUS_COLORS[this.highlight.tone === 'bad' ? 'warn' : 'info']);
      r.mesh.material.opacity = 0.5 + 0.45 * Math.sin(t * 5);
    }
    if (this.extraRings) for (const er of this.extraRings) this.ring(er.key, null, er.world, er.dir, er.r0, er.r1, er.color, er.opacity ?? 0.8);
    for (const [k, r] of this.rings) if (!r.used) { r.mesh.parent && r.mesh.parent.remove(r.mesh); r.mesh.geometry.dispose(); this.rings.delete(k); }
  }

  setSelection(sel) { this.selection = sel; }
  setHighlight(h) {
    this.highlight = { wires: new Set(h ? h.wires : []), suppliers: new Set(h ? h.suppliers : []), tone: h ? h.tone : 'bad' };
  }

  // ---------- Ships ----------
  padPose(pad, out = {}) {
    const t = terrainOf(pad.world), g = this.planets[pad.world].group;
    const p = V3(t.surfacePoint(pad.dir));
    const q = this.basisQuat(pad.dir, pad.yaw);
    const top = pad.type === 'launchpad' ? 0.2 : 0.18;
    p.addScaledVector(V3(pad.dir), 0);
    p.add(new THREE.Vector3(0, top, 0).applyQuaternion(q));
    out.local = p.clone();
    out.localQuat = q.clone();
    out.pos = p.applyMatrix4(g.matrixWorld);
    out.quat = g.quaternion.clone().multiply(q);
    out.up = new THREE.Vector3(0, 1, 0).applyQuaternion(out.quat);
    return out;
  }

  removeShip(id) {
    const e = this.ships.get(id);
    if (!e) return;
    e.group.parent && e.group.parent.remove(e.group);
    e.trail.parent && e.trail.parent.remove(e.trail);
    this.ships.delete(id);
  }

  syncShips(dtv) {
    const s = this.sim.s;
    for (const id of [...this.ships.keys()]) if (!s.ships[id]) this.removeShip(id);
    for (const sh of Object.values(s.ships)) {
      let e = this.ships.get(sh.id);
      const key = sh.modules.join(',');
      if (!e || e.key !== key) {
        const vs = e ? e.vs : {};
        if (e) this.removeShip(sh.id);
        const r = buildRocket(sh.modules);
        r.group.traverse(o => { o.userData.shipId = sh.id; });
        const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffd890', transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
        marker.userData.shipId = sh.id;
        r.group.add(marker);
        const trailGeo = new THREE.BufferGeometry();
        const tp = new Float32Array(90 * 3), tc = new Float32Array(90 * 3);
        trailGeo.setAttribute('position', new THREE.BufferAttribute(tp, 3));
        trailGeo.setAttribute('color', new THREE.BufferAttribute(tc, 3));
        trailGeo.setDrawRange(0, 0);
        const trail = new THREE.Line(trailGeo, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }));
        trail.frustumCulled = false;
        this.scene.add(r.group, trail);
        e = { ...r, key, vs, marker, trail, trailPts: [], trailT: 0 };
        this.ships.set(sh.id, e);
      }
      this.poseShip(sh, e, dtv);
    }
  }

  poseShip(sh, e, dtv) {
    const s = this.sim.s, vs = e.vs, g = e.group;
    if (vs.state !== sh.state) { this.shipStateChange(sh, e, vs.state, sh.state); vs.state = sh.state; }
    let flame = 0, visible = true;
    const W = this.planets;
    let size = 1;
    if (sh.state === 'docked' || sh.state === 'prep') {
      const pad = s.buildings[sh.pad];
      if (!pad) { visible = false; }
      else {
        const pp = this.padPose(pad);
        g.position.copy(pp.pos); g.quaternion.copy(pp.quat);
        if (sh.state === 'prep') {
          // Drones put the rocket together from the engines up.
          size = Math.max(0.02, smooth(clamp01(sh.phaseT / (PREP_TIME * 0.5))));
          if (dtv > 0 && size < 0.98) for (let i = 0; i < 4; i++) this.glow.emit(g.localToWorld(_v.set((Math.random() - 0.5) * 0.7, e.height * Math.random(), (Math.random() - 0.5) * 0.7)).clone(), new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5), _c.set(i % 2 ? '#9fd8ff' : '#ffe0a0'), 0.07, 0.5, { grow: -0.6, drag: 1 });
          if (dtv > 0 && sh.phaseT > PREP_TIME - 1.6 && Math.random() < 0.6) this.smoke.emit(pp.pos.clone(), pp.up.clone().multiplyScalar(0.3).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5)), _c.set('#efeae4'), 0.2, 1.4, { grow: 3, drag: 1.2, alpha: 0.4 });
        } else if (sh.ops && sh.ops.phase === 'pack') size = Math.max(0.02, 1 - smooth(clamp01((sh.ops.t - 0.8) / 1.2)));
      }
      e.trailPts.length = 0;
    } else if (sh.state === 'launch') {
      const A = sh.from.world, R = WORLDS[A].radius, grp = W[A].group;
      const pad = s.buildings[sh.from.pad];
      const yaw = pad ? pad.yaw : 0;
      const { X, Y } = buildingBasis(sh.from.dir, yaw);
      const top = pad && pad.type === 'pad' ? 0.18 : 0.2;
      const base = V3(terrainOf(A).surfacePoint(sh.from.dir)).addScaledVector(V3(Y), top);
      const ign = 1.5;
      const f = clamp01((sh.phaseT - ign) / (LAUNCH_TIME - ign));
      const h = 0.3 * f + R * 1.9 * Math.pow(f, 2.3), lat = R * 1.2 * Math.pow(f, 3);
      const loc = base.clone().addScaledVector(V3(Y), h).addScaledVector(V3(X), lat);
      const vel = V3(Y).multiplyScalar(0.3 + R * 1.9 * 2.3 * Math.pow(f, 1.3)).addScaledVector(V3(X), R * 1.2 * 3 * f * f);
      g.position.copy(loc.applyMatrix4(grp.matrixWorld));
      const wd = vel.normalize().transformDirection(grp.matrixWorld);
      g.quaternion.setFromUnitVectors(Y0, wd);
      flame = sh.phaseT < 0.4 ? 0 : Math.min(1, (sh.phaseT - 0.4) / 0.6);
      if (dtv > 0) {
        const nz = g.localToWorld(_v.set(0, -0.1, 0)).clone();
        const back = wd.clone().negate();
        if (f < 0.35) {
          const pp = V3(terrainOf(A).surfacePoint(sh.from.dir, 0.15)).applyMatrix4(grp.matrixWorld);
          const up = V3(sh.from.dir).transformDirection(grp.matrixWorld);
          for (let i = 0; i < 3; i++) {
            const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).projectOnPlane(up).normalize().multiplyScalar(1.5 + Math.random() * 2).addScaledVector(up, 0.3 + Math.random() * 0.5);
            this.smoke.emit(pp, v, _c.set('#d8d0c8'), 0.45, 3.0, { grow: 3, drag: 1.2, alpha: 0.6 });
          }
        }
        if (f > 0) {
          this.smoke.emit(nz, back.clone().multiplyScalar(1.5).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.4)), _c.set('#cfc6bd'), 0.3, 2.4, { grow: 4, drag: 0.8, alpha: 0.5 });
          this.glow.emit(nz, back.clone().multiplyScalar(4), _c.set('#ffb060'), 0.25, 0.25, { grow: -0.5, drag: 0.5 });
        }
      }
    } else if (sh.state === 'cruise' || sh.state === 'orbit') {
      const B = sh.to.world, A = sh.from.world;
      const PB = W[B].group.position.clone(), PA = W[A].group.position.clone();
      const toA = PA.clone().sub(PB).normalize();
      const approach = PB.clone().addScaledVector(toA, WORLDS[B].radius * 2.6).add(new THREE.Vector3(0, WORLDS[B].radius * 0.6, 0));
      if (!vs.c0) {
        vs.c0 = PA.clone().addScaledVector(toA.clone().negate(), WORLDS[A].radius * 2.6);
        vs.d0 = PB.clone().sub(PA).normalize();
      }
      if (sh.state === 'cruise') {
        const D = vs.c0.distanceTo(approach);
        const c1 = vs.c0.clone().addScaledVector(vs.d0, D * 0.3);
        const c3 = approach;
        const c2 = c3.clone().addScaledVector(c3.clone().sub(PB).normalize(), D * 0.3);
        const f = clamp01(sh.phaseT / Math.max(0.1, sh.cruiseTime));
        const u = smooth(f);
        const p = bez(vs.c0, c1, c2, c3, u), p2 = bez(vs.c0, c1, c2, c3, Math.min(1, u + 0.01));
        g.position.copy(p);
        const tan = p2.sub(p);
        if (tan.lengthSq() > 1e-8) g.quaternion.setFromUnitVectors(Y0, tan.normalize());
        flame = f < 0.12 || f > 0.9 ? 1 : 0.25;
        if (dtv > 0 && sh.gated) for (let i = 0; i < 4; i++) this.glow.emit(p.clone(), new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(3), _c.set(i % 2 ? '#ff8ad0' : '#8a6aff'), 0.6, 1.4, { grow: -0.3, drag: 1 });
        vs.lastCruise = p.clone();
      } else {
        vs.oa = (vs.oa || 0) + dtv * 0.35;
        const rr = WORLDS[B].radius * 2.6;
        const ax = (vs.o0 ? vs.o0.clone().sub(PB) : toA.clone()).normalize();
        const ay = new THREE.Vector3().crossVectors(ax, new THREE.Vector3(0, 1, 0)).normalize();
        const p = PB.clone().addScaledVector(ax, Math.cos(vs.oa) * rr).addScaledVector(ay, Math.sin(vs.oa) * rr);
        const tan = ax.clone().multiplyScalar(-Math.sin(vs.oa)).addScaledVector(ay, Math.cos(vs.oa));
        g.position.copy(p);
        g.quaternion.setFromUnitVectors(Y0, tan);
        flame = 0.15;
      }
      if (dtv > 0 && flame > 0.5) this.glow.emit(g.localToWorld(_v.set(0, -0.15, 0)).clone(), new THREE.Vector3(0, -2, 0).applyQuaternion(g.quaternion), _c.set('#ffb070'), 0.3, 0.4, { grow: -0.4, drag: 0.5 });
    } else if (sh.state === 'land') {
      const B = sh.to.world, grp = W[B].group, R = WORLDS[B].radius;
      const pad = sh.to.pad && s.buildings[sh.to.pad];
      let target, up;
      if (pad) { const pp = this.padPose(pad); target = pp.local; up = new THREE.Vector3(0, 1, 0).applyQuaternion(pp.localQuat); }
      else { up = V3(sh.to.dir); target = V3(terrainOf(B).surfacePoint(sh.to.dir, 0.18)); }
      if (!vs.l0) vs.l0 = target.clone().addScaledVector(up, R * 2.4);
      const f = clamp01(sh.phaseT / LAND_TIME);
      const u = 1 - Math.pow(1 - f, 2.2);
      const ctrl = target.clone().addScaledVector(up, R * 1.2);
      const p = qbez(vs.l0, ctrl, target, u), p2 = qbez(vs.l0, ctrl, target, Math.min(1, u + 0.01));
      const travel = p2.clone().sub(p).normalize();
      const k = smooth(clamp01((f - 0.05) / 0.3));
      const dirL = travel.clone().multiplyScalar(1 - k).addScaledVector(up, k);
      if (dirL.lengthSq() < 1e-6) dirL.copy(up);
      g.position.copy(p.clone().applyMatrix4(grp.matrixWorld));
      g.quaternion.setFromUnitVectors(Y0, dirL.normalize().transformDirection(grp.matrixWorld));
      flame = f < 0.08 ? 0.3 : 1;
      if (dtv > 0 && f > 0.72) {
        const pp = target.clone().applyMatrix4(grp.matrixWorld);
        const wu = up.clone().transformDirection(grp.matrixWorld);
        for (let i = 0; i < 2; i++) {
          const v = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).projectOnPlane(wu).normalize().multiplyScalar(1.2 + Math.random() * 1.5).addScaledVector(wu, 0.2);
          this.smoke.emit(pp, v, _c.set(terrainOf(B).def.palette.dust), 0.35, 1.8, { grow: 3, drag: 1.5, alpha: 0.5 });
        }
      }
      if (dtv > 0) this.glow.emit(g.localToWorld(_v.set(0, -0.12, 0)).clone(), new THREE.Vector3(0, -3, 0).applyQuaternion(g.quaternion), _c.set('#ffb060'), 0.22, 0.25, { grow: -0.5, drag: 0.5 });
    }
    g.visible = visible;
    g.scale.setScalar(size);
    // Flames.
    e.flames.visible = flame > 0.01;
    if (e.flames.visible) {
      const fl = flame * (0.85 + Math.random() * 0.25);
      for (const c of e.flames.children) if (c.isMesh) c.scale.set(0.7 + 0.5 * flame, fl * 1.4, 0.7 + 0.5 * flame);
    }
    // System-map marker and trail.
    const camD = this.camera.position.distanceTo(g.position);
    e.marker.visible = camD > 25 && visible;
    if (e.marker.visible) { const sc = camD * 0.018; e.marker.scale.set(sc, sc, 1); e.marker.position.set(0, e.height * 0.5, 0); e.marker.material.color.set(sh.signal ? SIGNALS[sh.signal].color : '#ffd890'); }
    if (sh.state === 'cruise' || sh.state === 'orbit') {
      e.trailT += dtv;
      if (e.trailT > 0.15) { e.trailT = 0; e.trailPts.push(g.position.clone()); if (e.trailPts.length > 90) e.trailPts.shift(); }
    }
    const tp = e.trail.geometry.attributes.position, tc = e.trail.geometry.attributes.color;
    const n = e.trailPts.length;
    for (let i = 0; i < n; i++) {
      const p = e.trailPts[i]; tp.setXYZ(i, p.x, p.y, p.z);
      const a = (i / Math.max(1, n - 1)) * 0.8;
      tc.setXYZ(i, a, a * 0.75, a * 0.45);
    }
    tp.needsUpdate = true; tc.needsUpdate = true;
    e.trail.geometry.setDrawRange(0, n);
    e.trail.visible = n > 1;
  }

  shipStateChange(sh, e, from, to) {
    const vs = e.vs;
    if (to === 'cruise') {
      if (from === 'launch') {
        vs.c0 = e.group.position.clone();
        vs.d0 = new THREE.Vector3(0, 1, 0).applyQuaternion(e.group.quaternion);
      } else { vs.c0 = null; }
      e.trailPts.length = 0;
    } else if (to === 'orbit') {
      vs.o0 = e.group.position.clone();
      vs.oa = 0;
    } else if (to === 'land') {
      if (from === 'cruise' || from === 'orbit') {
        const grp = this.planets[sh.to.world].group;
        grp.updateMatrixWorld();
        vs.l0 = grp.worldToLocal(e.group.position.clone());
      } else vs.l0 = null;
    } else if (to === 'docked' || to === 'launch') {
      vs.c0 = null; vs.l0 = null; vs.o0 = null;
      if (to === 'docked') e.trailPts.length = 0;
    }
  }

  // How much larger than life a world is drawn from here. On the system map the gaps between worlds are so
  // wide that a true-to-scale planet would vanish, so far-off worlds keep a minimum size on screen.
  mapScale(id) {
    const at = w => Math.max(1, this.camera.position.distanceTo(w) * 0.00055);
    const brontes = id === 'brontes', d = WORLDS[id];
    if (brontes) return at(this.brontesPos);
    const pos = this.planets[id].group.position, k = at(pos);
    if (!d.orbit) return k;
    // A moon never swells into its planet.
    const p = d.orbit.parent, pr = (p === 'brontes' ? GAS_GIANT.radius : WORLDS[p].radius) * this.mapScale(p);
    return Math.max(1, Math.min(k, (orbitR(id) - pr) * 0.7 / d.radius));
  }

  // Which way a rocket is pointing, for the spectator camera.
  shipHeading(id) {
    const e = this.ships.get(id);
    return e ? new THREE.Vector3(0, 1, 0).applyQuaternion(e.group.quaternion) : null;
  }
  shipWorldPos(id) {
    const e = this.ships.get(id);
    return e ? e.group.position.clone().add(new THREE.Vector3(0, e.height * 0.5, 0).applyQuaternion(e.group.quaternion)) : null;
  }

  // ---------- Ghost and wire preview ----------
  setGhost(type, world) {
    this.clearGhost();
    if (!type) return;
    this.ghost = { type, world, obj: ghostFor(type) };
    this.ghost.obj.visible = false;
    this.planets[world].group.add(this.ghost.obj);
    const R = 7.5;
    this.ghost.range = new THREE.Mesh(new THREE.RingGeometry(R - 0.06, R, 96), new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.25, depthWrite: false, side: THREE.DoubleSide }));
    this.ghost.range.rotation.x = -Math.PI / 2;
    this.ghost.obj.add(this.ghost.range);
  }
  updateGhost(dir, yaw, ok, showRange) {
    const g = this.ghost;
    if (!g) return;
    if (!dir) { g.obj.visible = false; return; }
    g.obj.visible = true;
    this.placeObject(g.obj, g.world, dir, yaw);
    const mat = ok ? MAT.ghostOk : MAT.ghostBad;
    g.obj.traverse(o => { if (o.userData.ghostBody) o.material = mat; });
    g.range.visible = !!showRange;
  }
  clearGhost() {
    if (!this.ghost) return;
    this.ghost.obj.parent && this.ghost.obj.parent.remove(this.ghost.obj);
    this.ghost = null;
  }

  setWirePreview(world, points, ok, res) {
    if (!points || points.length < 2) { if (this.wirePrev) this.wirePrev.visible = false; return; }
    if (!this.wirePrev || this.wirePrev.userData.world !== world) {
      if (this.wirePrev) this.wirePrev.parent && this.wirePrev.parent.remove(this.wirePrev);
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(3 * 600), 3));
      this.wirePrev = new THREE.Line(g, new THREE.LineDashedMaterial({ color: '#7dffb0', dashSize: 0.18, gapSize: 0.1, transparent: true, depthTest: false }));
      this.wirePrev.renderOrder = 10;
      this.wirePrev.frustumCulled = false;
      this.wirePrev.userData.world = world;
      this.planets[world].group.add(this.wirePrev);
    }
    const pa = this.wirePrev.geometry.attributes.position;
    const n = Math.min(600, points.length);
    for (let i = 0; i < n; i++) pa.setXYZ(i, points[i][0], points[i][1], points[i][2]);
    pa.needsUpdate = true;
    this.wirePrev.geometry.setDrawRange(0, n);
    this.wirePrev.computeLineDistances();
    this.wirePrev.material.color.set(ok ? (res ? RES[res].color : '#7dffb0') : '#ff6a5a');
    this.wirePrev.visible = true;
  }

  // ---------- Picking ----------
  pick(ndc) {
    const rig = this.rig, s = this.sim.s;
    this.raycaster.setFromCamera(ndc, this.camera);
    const ray = this.raycaster.ray;
    const sky = this.stations.pick(this.raycaster);
    if (rig.mode === 'follow' && rig.follow.station) return sky;
    if (rig.mode !== 'planet') {
      // Stations and ships first, then worlds.
      let best = sky;
      for (const [id, e] of this.ships) {
        if (!e.group.visible) continue;
        const p = this.shipWorldPos(id);
        // A parked rocket must not catch clicks meant for its world.
        if (this.sim.s.ships[id]?.state === 'docked' && p.distanceTo(ray.origin) > 60) continue;
        const d = ray.distanceToPoint(p), along = p.clone().sub(ray.origin).dot(ray.direction);
        const tol = Math.max(0.6, along * 0.025);
        if (along > 0 && d < tol && (!best || along < best.t)) best = { kind: 'ship', id, t: along };
      }
      if (best) return best;
      for (const id of WORLD_ORDER) {
        if (!this.planets[id].group.visible) continue;
        const c = this.planets[id].group.position.clone();
        const d = ray.distanceToPoint(c);
        const t = c.clone().sub(ray.origin).dot(ray.direction);
        // Distant worlds are small, so they catch the pointer from a little way off. The nearest to it wins.
        const tol = Math.max(WORLDS[id].radius * 1.35 * this.mapScale(id), t * 0.012);
        if (t > 0 && d < tol && (!best || d / tol < best.off)) best = { kind: 'world', world: id, t, off: d / tol };
      }
      return best;
    }
    const world = rig.world, t = terrainOf(world);
    const lr = rig.toLocalRay(world, ray.origin, ray.direction);
    const hit = t.raycast(lr.o, lr.d);
    // A station in front of the ground catches the click, unless a tool is at work below it.
    if (sky && this.pickSky && (!hit || sky.t < hit.t)) return sky;
    // Meshes: buildings and ships.
    const objs = [];
    for (const e of this.buildings.values()) if (e.b.world === world) objs.push(e.group);
    for (const e of this.ships.values()) if (e.group.visible) objs.push(e.group);
    const hits = this.raycaster.intersectObjects(objs, true);
    const groundT = hit ? hit.t : Infinity;
    for (const h of hits) {
      if (h.distance > groundT + 0.05) break;
      if (h.object.isSprite) continue;
      if (h.object.userData.shipId) return { kind: 'ship', id: h.object.userData.shipId, ground: hit };
      if (h.object.userData.bid && s.buildings[h.object.userData.bid]) return { kind: 'building', id: h.object.userData.bid, ground: hit };
    }
    if (!hit) return null;
    const P = hit.point;
    // Footprint proximity.
    let best = null, bd = 1e9;
    for (const b of Object.values(s.buildings)) {
      if (b.world !== world) continue;
      const d = len(sub(P, t.surfacePoint(b.dir)));
      if (d < BUILDINGS[b.type].radius * 0.9 && d < bd) { bd = d; best = b; }
    }
    if (best) return { kind: 'building', id: best.id, ground: hit };
    // Wires.
    let bw = null; bd = 0.2;
    for (const e of this.wires.values()) {
      if (e.w.world !== world) continue;
      for (const p of e.geom.points) { const d = len(sub(P, p)); if (d < bd) { bd = d; bw = e.w; } }
    }
    if (bw) return { kind: 'wire', id: bw.id, ground: hit };
    // Features.
    for (const f of t.features) {
      if (f.type === 'site') continue;
      if (!this.sim.isRevealed(world, f)) continue;
      const d = len(sub(P, t.surfacePoint(f.dir)));
      const r = f.type === 'anomaly' ? 0.8 : f.radius;
      if (d < r) return { kind: 'feature', world, fid: f.fid, ground: hit };
    }
    return { kind: 'ground', world, ground: hit };
  }

  // ---------- Labels ----------
  labelFor(b) {
    let l = this.labels.get(b.id);
    if (!l) {
      const el = document.createElement('div');
      el.className = 'lbl';
      el.innerHTML = '<b></b><span></span>';
      this.labelRoot.appendChild(el);
      l = { el, b: el.firstChild, s: el.lastChild, text: '', cls: '' };
      this.labels.set(b.id, l);
    }
    return l;
  }
  labelText(b) {
    const sim = this.sim, d = BUILDINGS[b.type];
    if (b.built < 1) return { t: Math.floor(b.built * 100) + '%', s: 'building', cls: 'info' };
    const tone = STATUS_TONE[b.status] || 'ok';
    const bad = b.type !== 'launcher' && { no_power: 'No power', missing: 'Missing input', full: 'Output full', locked: 'Needs research', paused: 'Off' }[b.status];
    if (bad && tone !== 'ok' && b.type !== 'solar') return { t: '!', s: bad, cls: tone };
    if (b.type === 'launcher') { const up = sim.station(b.world); return up ? { t: b.genRate > 0 ? fmt(b.genRate) : '', s: b.genRate > 0 ? 'energy/s' : 'station link', cls: 'ok' } : b.launch ? { t: 'T' + (b.launch.t < STATION_COUNTDOWN ? '-' + Math.ceil(STATION_COUNTDOWN - b.launch.t) : '+' + Math.floor(b.launch.t - STATION_COUNTDOWN)), s: '', cls: 'ok' } : { t: Math.floor(sim.kitProgress(b) * 100) + '%', s: 'kit', cls: tone === 'bad' ? 'warn' : tone }; }
    if (b.type === 'solar') return { t: fmt(b.genRate || 0), s: 'energy/s', cls: 'ok' };
    if (b.type === 'battery') return { t: Math.floor(b.stock.energy || 0), s: 'stored', cls: 'ok' };
    if (d.gen) return { t: fmt(b.genRate || 0), s: 'energy/s', cls: tone };
    if (d.extract) { const r = sim.extractRes(b); return { t: fmt(b.rate || 0), s: RES[r].name.toLowerCase() + '/s', cls: tone }; }
    if (d.recipes) {
      const rec = sim.recipeFor(b), main = Object.keys(rec.out)[0];
      return { t: fmt(b.rate || 0), s: (main === 'rp' ? 'research' : main === 'energy' ? 'energy' : RES[main].name.toLowerCase()) + '/s', cls: tone };
    }
    if (d.sells) return { t: fmt(b.rate || 0), s: 'sold/s', cls: tone };
    if (d.holds === 'goods' || d.holds === 'fluid' || d.fuelStore) {
      let n = 0; for (const [r, v] of Object.entries(b.stock)) if (r !== 'energy') n += v;
      return { t: Math.floor(n), s: 'stored', cls: 'ok' };
    }
    if (b.type === 'observatory') return { t: Math.floor(((b.obsT || 0) / 22) * 100) + '%', s: 'observing', cls: tone };
    return { t: '', s: '', cls: tone };
  }
  updateLabels(dt) {
    const rig = this.rig, s = this.sim.s;
    this.labelTimer -= dt;
    const refresh = this.labelTimer <= 0;
    if (refresh) this.labelTimer = 0.35;
    const W = this.renderer.domElement.clientWidth, H = this.renderer.domElement.clientHeight;
    const camPos = this.camera.position;
    const R = WORLDS[rig.world].radius;
    const near = rig.mode === 'planet' && rig.alt < R * 2.3;
    const seen = new Set();
    for (const e of this.buildings.values()) {
      const b = e.b;
      const pinned = this.highlight.suppliers.has(b.id) || (this.selection && this.selection.id === b.id);
      const stalled = b.built >= 1 && ['bad'].includes(STATUS_TONE[b.status]);
      if (rig.mode !== 'planet' || b.world !== rig.world) continue;
      if (!pinned && !(this.showLabels && near) && !(stalled && rig.alt < R * 3.2)) continue;
      const g = this.planets[b.world].group;
      const top = BUILDINGS[b.type].radius * 1.4 + 0.5;
      const wp = V3(terrainOf(b.world).surfacePoint(b.dir, top)).applyMatrix4(g.matrixWorld);
      const nrm = V3(b.dir).transformDirection(g.matrixWorld);
      const facing = nrm.dot(_v.copy(camPos).sub(wp).normalize());
      if (facing < -0.05 && !pinned) continue;
      const pr = wp.clone().project(this.camera);
      if (pr.z > 1 || Math.abs(pr.x) > 1.1 || Math.abs(pr.y) > 1.1) continue;
      seen.add(b.id);
      const l = this.labelFor(b);
      if (refresh || !l.text) {
        const lt = this.labelText(b);
        const txt = lt.t + '|' + lt.s;
        if (txt !== l.text) { l.text = txt; l.b.textContent = lt.t; l.s.textContent = lt.s; }
        const cls = 'lbl ' + lt.cls + (pinned ? ' pin' : '') + (facing < -0.05 ? ' far' : '') + (this.highlight.suppliers.has(b.id) ? ' sup' : '');
        if (cls !== l.cls) { l.cls = cls; l.el.className = cls; }
      }
      const x = (pr.x + 1) / 2 * W, y = (1 - pr.y) / 2 * H;
      l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
      l.el.style.display = '';
    }
    for (const [id, l] of this.labels) if (!seen.has(id)) l.el.style.display = 'none';
  }

  // ---------- Frame ----------
  update(realDt, dtv) {
    this.realT += realDt;
    flameTime(this.realT);
    this.syncBuildings();
    this.syncWires();
    for (const P of Object.values(this.planets)) if (P.built) P.group.updateMatrixWorld();
    this.animateBuildings(dtv);
    this.updateWires(dtv);
    this.stations.update(realDt, dtv);
    this.syncShips(dtv);
    this.updateRings();
    this.updatePulses(realDt);
    this.updateFeatureEmitters(dtv);
    const H = this.renderer.domElement.clientHeight * this.renderer.getPixelRatio();
    const sc = H / (2 * Math.tan((this.camera.fov * Math.PI / 180) / 2));
    this.smoke.uScale.value = sc; this.glow.uScale.value = sc;
    this.smoke.update(dtv > 0 ? realDt : 0);
    this.glow.update(dtv > 0 ? realDt : 0);
    this.updateLabels(realDt);
  }

  updateFeatureEmitters(dtv) {
    if (dtv <= 0) return;
    const world = this.rig.world;
    const P = this.planets[world];
    if (!P || !P.built || this.rig.mode !== 'planet') return;
    const w = this.sim.s.worlds[world];
    for (const em of P.emitters) {
      const f = P.features[em.fid];
      if (!f || !f.group.visible) continue;
      if (Math.random() > dtv * 7) continue;
      const p = em.local.clone().applyMatrix4(P.group.matrixWorld);
      const n = em.normal.clone().transformDirection(P.group.matrixWorld);
      this.smoke.emit(p.add(new THREE.Vector3((Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3, (Math.random() - 0.5) * 0.3)), n.clone().multiplyScalar(0.7), _c.set('#f4eee8'), 0.3, 3, { grow: 2.8, drag: 0.5, alpha: 0.45 });
      void w;
    }
  }

  onEvent(type, d) {
    const s = this.sim.s;
    this.stations.onEvent(type, d);
    if (type === 'sold' && d.b) this.burst(d.b, 'coins');
    else if (type === 'removed' && d.b) { this.syncBuildings(); this.burst(d.b, 'dust'); }
    else if (type === 'colony') { const hub = s.buildings[d.hubId]; if (hub) { this.syncBuildings(); this.burst(hub, 'sparkle'); } }
    else if (type === 'reveal') { this.planets[d.world].sync(this.sim); this.pulseAt(d.world, d.f.dir, '#ffe08a', 4); }
    else if (type === 'rocketGone') { if (d.pad) this.burst(d.pad, 'sparkle'); }
    else if (type === 'recovered') { this.planets[d.world].sync(this.sim); this.pulseAt(d.world, d.f.dir, '#7dffb0', 3); }
  }
}

function bez(a, b, c, d, t) {
  const u = 1 - t;
  return new THREE.Vector3()
    .addScaledVector(a, u * u * u).addScaledVector(b, 3 * u * u * t).addScaledVector(c, 3 * u * t * t).addScaledVector(d, t * t * t);
}
function qbez(a, b, c, t) {
  const u = 1 - t;
  return new THREE.Vector3().addScaledVector(a, u * u).addScaledVector(b, 2 * u * t).addScaledVector(c, t * t);
}
