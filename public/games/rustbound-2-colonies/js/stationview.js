// Space stations in 3D: module models, the station flying round its world, the launch that brings it up,
// antimatter capsules, the power beam and passing asteroids.
import * as THREE from '../vendor/three.min.js';
import { B, buildStationRocket, mergeStatic } from './models.js';
import { MAT, TEX } from './materials.js';
import { WORLDS, RES } from './data.js';
import { terrainOf } from './terrain.js';
import { stationOffset, STATION_COUNTDOWN, STATION_FLIGHT, CAPSULE_TIME, ROCK_LIFE } from './station.js';

export const CELL = 1.1;
const V3 = a => new THREE.Vector3(a[0], a[1], a[2]);
const _c = new THREE.Color(), _v = new THREE.Vector3(), _m = new THREE.Matrix4();
const Y0 = new THREE.Vector3(0, 1, 0);
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);
const backOut = x => 1 + 2.7 * Math.pow(x - 1, 3) + 1.7 * Math.pow(x - 1, 2);
const rnd = s => new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(s);

let SM = null;
function mats() {
  if (SM) return SM;
  const glow = (color, emissive, k) => new THREE.MeshStandardMaterial({ color, emissive, emissiveIntensity: k, roughness: 0.25 });
  SM = {
    anti: glow('#ead2ff', '#9a3dff', 2.6),
    green: new THREE.MeshStandardMaterial({ color: '#a8f0c8', emissive: '#2fae74', emissiveIntensity: 0.8, roughness: 0.15, transparent: true, opacity: 0.8 }),
    fin: new THREE.MeshStandardMaterial({ color: '#d8cfc8', emissive: '#ff5a1a', emissiveIntensity: 0, roughness: 0.5, metalness: 0.4 }),
    net: new THREE.MeshBasicMaterial({ color: '#9fe8dc', wireframe: true, transparent: true, opacity: 0.45 }),
    ghost: new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0.4, depthWrite: false }),
    socket: new THREE.MeshBasicMaterial({ color: '#7dffb0', transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide }),
    pick: new THREE.MeshBasicMaterial({ color: '#ffe08a', transparent: true, opacity: 0.9, depthWrite: false }),
  };
  return SM;
}
const portalMat = () => new THREE.ShaderMaterial({
  uniforms: { time: { value: 0 }, k: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float time; uniform float k; varying vec2 vUv;
    void main(){ float r = length(vUv), a = atan(vUv.y, vUv.x);
      float arms = 0.5 + 0.5 * sin(a * 3.0 + 9.0 * r - time * 3.0);
      float fine = 0.5 + 0.5 * sin(a * 7.0 - 16.0 * r + time * 5.0);
      vec3 c = mix(vec3(0.35,0.1,0.9), vec3(1.0,0.45,0.8), arms) + vec3(0.5,0.7,1.0) * pow(1.0 - r, 4.0) * 1.5;
      float e = smoothstep(1.0, 0.75, r);
      gl_FragColor = vec4(c * (0.35 + 0.65 * arms * (0.6 + 0.4 * fine)) * e * k * 1.4, e * k); }`,
});

// ---------- Module models: about one cell wide, the world is below (-Y) ----------
const MODEL = {
  core(b) {
    b.cyl(0.36, 0.36, 0.34, MAT.cream, 0, 0, 0, { seg: 20 });
    b.cyl(0.365, 0.365, 0.07, MAT.windows, 0, 0.03, 0, { seg: 20 });
    b.cyl(0.3, 0.36, 0.12, MAT.teal, 0, 0.23, 0, { seg: 20 });
    b.sph(0.22, MAT.glass, 0, 0.27, 0, { half: true });
    b.cyl(0.36, 0.22, 0.16, MAT.rust, 0, -0.25, 0, { seg: 20 });
    b.tor(0.37, 0.022, MAT.mustard, 0, -0.14, 0, { rx: Math.PI / 2 });
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.cyl(0.14, 0.14, 0.1, MAT.iron, Math.cos(a) * 0.38, 0, Math.sin(a) * 0.38, { rz: i % 2 ? 0 : Math.PI / 2, rx: i % 2 ? Math.PI / 2 : 0 }); }
    const d = b.group('spin', 0.18, 0.42, 0.1);
    b.cyl(0.012, 0.012, 0.2, MAT.iron, 0, 0, 0, { parent: d });
    b.sph(0.1, MAT.steel, 0, 0.16, 0, { parent: d, half: true, rx: 1.0 });
    b.sph(0.03, MAT.lampRed, -0.2, 0.36, -0.15, { name: 'blink', shadow: false });
  },
  truss(b) {
    for (const s of [-1, 1]) for (const h of [-1, 1]) {
      b.box(1.06, 0.035, 0.035, MAT.mustard, 0, h * 0.14, s * 0.14);
      b.box(0.035, 0.035, 1.06, MAT.mustard, s * 0.14, h * 0.14, 0);
    }
    for (let i = -2; i < 2; i++) {
      const x = i * 0.265, f = i % 2 ? 1 : -1;
      for (const s of [-1, 1]) {
        b.pipe([x, -0.14 * f, s * 0.14], [x + 0.265, 0.14 * f, s * 0.14], 0.011, MAT.steel);
        b.pipe([s * 0.14, -0.14 * f, x], [s * 0.14, 0.14 * f, x + 0.265], 0.011, MAT.steel);
      }
    }
    b.sph(0.1, MAT.iron, 0, 0, 0);
    b.sph(0.025, MAT.lampTeal, 0, 0.18, 0, { shadow: false });
  },
  wing(b) {
    b.cyl(0.13, 0.13, 0.26, MAT.cream, 0, 0, 0);
    b.cyl(0.035, 0.035, 0.34, MAT.iron, 0, 0.26, 0);
    const y = b.group('yaw', 0, 0.42, 0), t = b.group('tilt', 0, 0, 0, y);
    b.cyl(0.03, 0.03, 1.0, MAT.steel, 0, 0, 0, { parent: t, rx: Math.PI / 2 });
    for (const s of [-1, 1]) {
      b.box(0.86, 0.018, 0.4, MAT.solar, 0, 0.02, s * 0.27, { parent: t });
      b.box(0.9, 0.012, 0.44, MAT.mustard, 0, 0.005, s * 0.27, { parent: t });
    }
  },
  radiator(b) {
    b.cyl(0.14, 0.14, 0.4, MAT.iron, 0, 0, 0);
    b.sph(0.07, MAT.copper, 0, 0.24, 0);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const g = b.group('finarm' + i, 0, 0.05, 0); g.rotation.y = a;
      for (let j = 0; j < 4; j++) b.box(0.4, 0.015, 0.26, mats().fin, 0.34, -0.15 + j * 0.13, 0, { parent: g, name: 'fin' + i + j });
      b.cyl(0.014, 0.014, 0.5, MAT.copper, 0.34, 0.04, 0, { parent: g });
    }
  },
  farm(b) {
    b.cyl(0.3, 0.24, 0.14, MAT.navy, 0, -0.26, 0, { seg: 8 });
    b.cyl(0.3, 0.3, 0.04, MAT.hazard, 0, -0.17, 0, { seg: 16 });
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4, x = Math.cos(a) * 0.4, z = Math.sin(a) * 0.4;
      b.box(0.08, 0.62, 0.1, MAT.cream, x, 0.02, z, { ry: -a });
      for (let j = 0; j < 3; j++) b.tor(0.065, 0.016, MAT.copper, x, -0.12 + j * 0.15, z, { rx: Math.PI / 2, seg: 14 });
      b.pipe([x, 0.33, z], [Math.cos(a) * 0.2, 0.42, Math.sin(a) * 0.2], 0.02, MAT.steel);
    }
    b.tor(0.2, 0.03, MAT.mustard, 0, 0.42, 0, { rx: Math.PI / 2 });
    const r1 = b.group('ring1', 0, 0.1, 0), r2 = b.group('ring2', 0, 0.1, 0);
    b.tor(0.29, 0.022, MAT.steel, 0, 0, 0, { parent: r1 });
    b.tor(0.23, 0.018, MAT.brass, 0, 0, 0, { parent: r2, ry: Math.PI / 2 });
    b.sph(0.13, mats().anti, 0, 0.1, 0, { name: 'glow', shadow: false });
  },
  vault(b) {
    b.cyl(0.42, 0.42, 0.06, MAT.iron, 0, -0.2, 0, { seg: 6 });
    b.cyl(0.3, 0.42, 0.1, MAT.cream, 0, 0.32, 0, { seg: 6 });
    b.cyl(0.14, 0.14, 0.06, MAT.hazard, 0, 0.4, 0);
    for (let i = 0; i < 3; i++) {
      const a = i * Math.PI * 2 / 3, x = Math.cos(a) * 0.22, z = Math.sin(a) * 0.22;
      b.cyl(0.11, 0.11, 0.44, MAT.glass, x, 0.05, z);
      const g = b.group('bottle' + i, x, -0.15, z);
      b.cyl(0.08, 0.08, 0.4, mats().anti, 0, 0.2, 0, { parent: g, name: 'glow' + i, shadow: false });
      for (const y of [-0.1, 0.05, 0.2]) b.tor(0.12, 0.015, MAT.brass, x, y, z, { rx: Math.PI / 2, seg: 16 });
    }
    b.cyl(0.05, 0.05, 0.5, MAT.navy, 0, 0.05, 0);
  },
  reactor(b) {
    b.cyl(0.4, 0.3, 0.16, MAT.rustDark, 0, -0.26, 0, { seg: 10 });
    b.cyl(0.16, 0.34, 0.12, MAT.rust, 0, 0.42, 0, { seg: 10 });
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; b.box(0.05, 0.6, 0.07, MAT.cream, Math.cos(a) * 0.36, 0.08, Math.sin(a) * 0.36, { ry: -a }); }
    b.sph(0.2, MAT.plasma, 0, 0.1, 0, { name: 'glow', shadow: false });
    const r = b.group('ring1', 0, 0.1, 0);
    b.tor(0.29, 0.025, MAT.copper, 0, 0, 0, { parent: r });
    for (let i = 0; i < 4; i++) b.box(0.07, 0.07, 0.09, MAT.mustard, Math.cos(i * Math.PI / 2) * 0.29, Math.sin(i * Math.PI / 2) * 0.29, 0, { parent: r });
  },
  beam(b) {
    b.box(0.4, 0.26, 0.4, MAT.teal, 0, 0.02, 0);
    b.box(0.42, 0.05, 0.42, MAT.hazard, 0, 0.1, 0);
    b.cyl(0.05, 0.05, 0.2, MAT.iron, 0, -0.2, 0);
    b.cyl(0.14, 0.4, 0.16, MAT.cream, 0, -0.34, 0, { seg: 20, open: true });
    b.cyl(0.13, 0.39, 0.155, MAT.steel, 0, -0.345, 0, { seg: 20, open: true });
    b.cone(0.05, 0.26, MAT.copper, 0, -0.44, 0, { rx: Math.PI });
    b.sph(0.06, MAT.lamp, 0, -0.54, 0, { name: 'glow', shadow: false });
    for (const s of [-1, 1]) b.cyl(0.05, 0.05, 0.3, MAT.mustard, s * 0.14, 0.24, 0);
  },
  lab(b) {
    b.cyl(0.4, 0.4, 0.2, MAT.cream, 0, -0.08, 0, { seg: 18 });
    b.cyl(0.405, 0.405, 0.06, MAT.windows, 0, -0.06, 0, { seg: 18 });
    b.sph(0.34, mats().green, 0, 0.02, 0, { half: true, shadow: false });
    b.tor(0.36, 0.022, MAT.teal, 0, 0.03, 0, { rx: Math.PI / 2 });
    const g = b.group('spin', 0, 0.12, 0);
    for (let i = 0; i < 5; i++) { const a = i * Math.PI * 0.4; b.sph(0.045, i % 2 ? MAT.lampTeal : MAT.lamp, Math.cos(a) * 0.16, Math.sin(i * 2) * 0.05, Math.sin(a) * 0.16, { parent: g, shadow: false }); b.pipe([0, 0, 0], [Math.cos(a) * 0.16, Math.sin(i * 2) * 0.05, Math.sin(a) * 0.16], 0.008, MAT.steel, { parent: g }); }
  },
  net(b) {
    b.box(0.34, 0.24, 0.34, MAT.navy, 0, 0, 0);
    b.cyl(0.09, 0.12, 0.2, MAT.mustard, 0, 0.2, 0);
    const g = b.group('spin', 0, 0.3, 0);
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; b.pipe([0, 0, 0], [Math.cos(a) * 0.46, 0.26, Math.sin(a) * 0.46], 0.018, MAT.steel, { parent: g }); b.sph(0.035, MAT.lampTeal, Math.cos(a) * 0.46, 0.26, Math.sin(a) * 0.46, { parent: g, shadow: false }); }
    b.cone(0.46, 0.26, mats().net, 0, 0.13, 0, { parent: g, rx: Math.PI, seg: 12, shadow: false });
  },
  gate(b) {
    b.box(0.5, 0.16, 0.4, MAT.navy, 0, -0.2, 0);
    b.tor(0.46, 0.06, MAT.cream, 0, 0.38, 0, { seg: 36 });
    const r = b.group('ring1', 0, 0.38, 0);
    b.tor(0.46, 0.035, MAT.brass, 0, 0, 0, { parent: r, seg: 36 });
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.box(0.1, 0.07, 0.16, i % 2 ? MAT.rust : MAT.mustard, Math.cos(a) * 0.46, Math.sin(a) * 0.46, 0, { parent: r, rz: a + Math.PI / 2 }); }
  },
};

export function buildModule(type) {
  const b = new B();
  MODEL[type](b);
  mergeStatic(b.root);
  const parts = {};
  b.root.traverse(o => {
    if (!o.name) return;
    parts[o.name] = o;
    if (o.isMesh) o.material = o.material.clone();
  });
  if (type === 'gate') {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.84, 0.84), portalMat());
    p.position.y = 0.38; b.root.add(p); parts.portal = p;
  }
  return { group: b.root, parts };
}

function makeRock(kind) {
  const geo = new THREE.IcosahedronGeometry(0.42, 2), p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    _v.fromBufferAttribute(p, i);
    const n = 1 + 0.2 * Math.sin(_v.x * 9 + 1) * Math.cos(_v.y * 8) + 0.14 * Math.sin(_v.z * 13);
    p.setXYZ(i, _v.x * n * 1.2, _v.y * n * 0.85, _v.z * n);
  }
  geo.computeVertexNormals();
  const color = kind === 'credits' ? '#ffd54a' : RES[kind].color, g = new THREE.Group();
  g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: '#8a7a70', emissive: '#4a3830', emissiveIntensity: 0.55, roughness: 0.9, flatShading: true })));
  const ore = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 0.9, roughness: 0.3, flatShading: true });
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.07 + Math.random() * 0.06), ore);
    m.position.copy(rnd(1).normalize().multiplyScalar(0.42)); m.position.y *= 0.8; g.add(m);
  }
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.scale.set(2.4, 2.4, 1); g.add(halo);
  return g;
}
const v0 = (v, w) => v.planets[w].group.visible && v.rig.world === w && v.rig.mode !== 'system';
function drop(o) { if (o && o.parent) o.parent.remove(o); }

export class StationView {
  constructor(view) { this.v = view; this.all = new Map(); this.flights = new Map(); this.hover = null; }
  clear() {
    for (const e of this.all.values()) this.remove(e);
    for (const f of this.flights.values()) drop(f.group);
    this.all.clear(); this.flights.clear(); this.hover = null;
  }
  remove(e) { for (const o of [e.group, e.rock, e.beam, ...e.caps]) drop(o); }

  add(world) {
    const group = new THREE.Group();
    group.userData.station = world;
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.16, 1, 12, 1, true), new THREE.MeshBasicMaterial({ color: '#ffd27a', transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    beam.visible = false;
    const links = new THREE.Group(), marks = new THREE.Group();
    group.add(links, marks);
    this.v.scene.add(group, beam);
    const e = { world, group, beam, links, marks, mods: new Map(), caps: [], rock: null, rockId: 0, key: '', flash: 0 };
    this.all.set(world, e);
    return e;
  }
  worldPos(world) {
    const st = this.v.sim.s.stations[world];
    return st ? V3(stationOffset(st, this.v.sim.s.t)).add(this.v.planets[world].group.position) : null;
  }
  // How far out the station reaches from its core, for the camera.
  reach(world) { const st = this.v.sim.s.stations[world]; return st ? Math.max(...st.modules.map(m => Math.hypot(m.x, m.y))) * CELL : 0; }
  modPos(e, m, y = 0) { return e.group.localToWorld(new THREE.Vector3(m.x * CELL, y, m.y * CELL)); }
  padPos(world, h = 0.2) {
    const b = this.v.sim.launcherOn(world);
    return b ? V3(terrainOf(world).surfacePoint(b.dir, h)).applyMatrix4(this.v.planets[world].group.matrixWorld) : null;
  }

  update(dt, dtv) {
    const s = this.v.sim.s;
    for (const [w, e] of this.all) if (!s.stations[w]) { this.remove(e); this.all.delete(w); }
    for (const st of Object.values(s.stations)) this.updateOne(st, this.all.get(st.world) || this.add(st.world), dt, dtv);
    this.updateFlights(dtv);
  }

  // Down at the colony, a station passing between the camera and the ground steps out of the picture.
  inTheWay(e) {
    const rig = this.v.rig, cam = this.v.camera.position, c = e.group.position;
    if (rig.mode !== 'planet' || rig.world !== e.world || !rig.pose.focus) return false;
    const room = this.reach(e.world) + (e.hid ? 2.6 : 1.8), d = rig.pose.focus.clone().sub(cam), l = d.length();
    const k = Math.max(0, Math.min(1, c.clone().sub(cam).dot(d) / (l * l)));
    e.hid = c.distanceTo(cam) < room * 2 + 5 && c.distanceTo(cam.clone().addScaledVector(d, k)) < room;
    return e.hid;
  }

  updateOne(st, e, dt, dtv) {
    const v = this.v, s = v.sim.s, t = v.realT, off = V3(stationOffset(st, s.t)), P = v.planets[st.world].group.position;
    e.group.position.copy(P).add(off);
    const up = off.clone().normalize(), tan = V3(stationOffset(st, s.t + 1)).sub(off).projectOnPlane(up).normalize();
    _m.makeBasis(tan, up, new THREE.Vector3().crossVectors(tan, up));
    e.group.quaternion.setFromRotationMatrix(_m);
    const far = v.camera.position.distanceTo(e.group.position) > 320;
    e.group.visible = v.planets[st.world].group.visible && !far && !this.inTheWay(e);
    e.group.updateMatrixWorld();
    // Modules.
    const key = st.modules.map(m => m.id).join();
    if (key !== e.key) {
      const first = !e.key;
      e.key = key;
      for (const [id, x] of e.mods) if (!st.modules.some(m => m.id === id)) { drop(x.group); e.mods.delete(id); }
      for (const m of st.modules) if (!e.mods.has(m.id)) {
        const inst = buildModule(m.type);
        inst.born = first && st.modules.length > 1 ? 1 : 0;
        inst.group.position.set(m.x * CELL, 0, m.y * CELL);
        inst.group.traverse(o => { o.userData.module = m.id; });
        e.group.add(inst.group); e.mods.set(m.id, inst);
      }
      for (const c of [...e.links.children]) e.links.remove(c);
      for (const m of st.modules) for (const [dx, dy] of [[1, 0], [0, 1]]) {
        const n = st.modules.find(q => q.x === m.x + dx && q.y === m.y + dy);
        if (!n || (m.type === 'truss' && n.type === 'truss')) continue;
        const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, CELL * 0.8, 12), MAT.steel);
        tube.position.set((m.x + dx / 2) * CELL, 0, (m.y + dy / 2) * CELL);
        if (dx) tube.rotation.z = Math.PI / 2; else tube.rotation.x = Math.PI / 2;
        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.025, 8, 16), MAT.mustard);
        ring.position.copy(tube.position); if (dx) ring.rotation.y = Math.PI / 2;
        e.links.add(tube, ring);
      }
    }
    if (e.group.visible) {
      const sun = P.clone().add(off).normalize().negate().applyQuaternion(e.group.quaternion.clone().invert());
      for (const m of st.modules) this.animate(st, e, m, e.mods.get(m.id), sun, t, dt, dtv);
      this.updateMarks(st, e, t);
    }
    e.flash = Math.max(0, e.flash - dt);
    this.updateBeam(st, e, t);
    this.updateCapsules(st, e, dtv);
    this.updateRock(st, e, dtv);
  }

  animate(st, e, m, x, sun, t, dt, dtv) {
    const p = x.parts, k = m.k || 0, od = st.od ? 2.2 : 1, glow = this.v.glow;
    if (x.born < 1) { x.born = Math.min(1, x.born + dt / 0.9); x.group.scale.setScalar(Math.max(0.01, backOut(x.born))); }
    if (p.spin) p.spin.rotation.y += dtv * (m.type === 'core' ? 0.6 : 1.4 * k);
    if (p.blink) p.blink.material.emissiveIntensity = (t * 0.8) % 1 < 0.15 || e.flash > 0 ? 4 : 0.2;
    if (m.type === 'wing') {
      p.yaw.rotation.y = Math.atan2(-sun.z, sun.x);
      p.tilt.rotation.z = -Math.min(1.0, Math.PI / 2 - Math.atan2(sun.y, Math.hypot(sun.x, sun.z)));
    } else if (m.type === 'radiator') {
      const h = clamp01(st.heat / 80) * 2.4 + (st.info && st.info.heatIn > 0.5 ? 0.25 : 0);
      for (const n in p) if (p[n].isMesh) p[n].material.emissiveIntensity = h;
    } else if (m.type === 'farm') {
      p.ring1.rotation.y += dtv * 5 * k * od; p.ring1.rotation.x += dtv * 2 * k * od;
      p.ring2.rotation.x += dtv * 6 * k * od; p.ring2.rotation.z += dtv * 3 * k * od;
      p.glow.material.emissiveIntensity = k > 0 ? 1.6 + 2.4 * k + (st.od ? 2 + Math.sin(t * 22) : 0) : 0.12;
      p.glow.scale.setScalar(0.7 + 0.45 * k + (st.od ? 0.25 + 0.1 * Math.sin(t * 17) : 0));
      if (dtv > 0 && k > 0 && Math.random() < dtv * 7 * k * od) {
        const a = rnd(1).normalize().multiplyScalar(0.5);
        glow.emit(this.modPos(e, m, 0.1).add(a), a.clone().multiplyScalar(-1.6), _c.set(st.od ? '#ff9af0' : '#b070ff'), 0.1, 0.35, { grow: -0.5, drag: 0.2 });
      }
    } else if (m.type === 'vault') {
      const f = clamp01(st.am / Math.max(1, st.info ? st.info.hold : 1));
      for (let i = 0; i < 3; i++) p['bottle' + i].scale.y = Math.max(0.03, f);
    } else if (m.type === 'reactor') {
      p.ring1.rotation.y += dtv * 4 * k; p.ring1.rotation.x += dtv * 1.7 * k;
      p.glow.material.emissiveIntensity = k ? 2.6 + Math.sin(t * 9) * 0.5 : 0.1;
    } else if (m.type === 'beam') p.glow.material.emissiveIntensity = 0.2 + 3 * k;
    else if (m.type === 'gate') {
      p.ring1.rotation.z += dtv * 1.2 * k;
      p.portal.material.uniforms.time.value = t;
      const linked = k && Object.values(this.v.sim.s.stations).some(o => o !== st && o.gate);
      const u = p.portal.material.uniforms.k; u.value += ((k ? (linked ? 1 : 0.3) : 0) - u.value) * Math.min(1, dt * 2);
    }
    if (st.down > 0 && dtv > 0 && (m.type === 'farm' || m.type === 'reactor') && Math.random() < dtv * 8) this.v.smoke.emit(this.modPos(e, m, 0.2), rnd(0.6), _c.set('#8d8290'), 0.25, 1.8, { grow: 2.5, drag: 0.8, alpha: 0.5 });
  }

  // Free sockets while a part is picked, the hovered cell and the selected module.
  updateMarks(st, e, t) {
    const h = this.hover && this.hover.world === st.world ? this.hover : null;
    const sig = h ? [h.type, h.x, h.y, h.sel, st.modules.length].join() : '';
    if (sig !== e.markSig) {
      e.markSig = sig;
      for (const c of [...e.marks.children]) e.marks.remove(c);
      e.ghost = null;
      if (h) {
        const M = mats(), tile = new THREE.PlaneGeometry(CELL * 0.86, CELL * 0.86);
        if (h.type) for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) if (this.v.sim.stationFree(st, x, y)) {
          const q = new THREE.Mesh(tile, M.socket); q.rotation.x = -Math.PI / 2; q.position.set(x * CELL, 0, y * CELL); q.userData.cell = { x, y }; e.marks.add(q);
        }
        if (h.type && h.x !== undefined) {
          const g = buildModule(h.type).group;
          g.traverse(o => { if (o.isMesh) o.material = M.ghost; });
          g.position.set(h.x * CELL, 0, h.y * CELL); e.marks.add(g); e.ghost = g;
        }
        const m = h.sel && st.modules.find(q => q.id === h.sel);
        if (m) { const r = new THREE.Mesh(new THREE.TorusGeometry(CELL * 0.56, 0.025, 8, 40), M.pick); r.rotation.x = Math.PI / 2; r.position.set(m.x * CELL, -0.1, m.y * CELL); e.marks.add(r); }
      }
    }
    if (h) { mats().socket.opacity = 0.18 + 0.1 * Math.sin(t * 4); if (e.ghost) e.ghost.position.y = 0.06 * Math.sin(t * 5); }
  }

  updateBeam(st, e, t) {
    const bm = st.modules.find(m => m.type === 'beam' && m.val > 0.5), pad = bm && this.padPos(st.world, 1.2);
    e.beam.visible = false;
    if (!pad || !v0(this.v, st.world)) return;
    const from = this.modPos(e, bm, -0.55), P = this.v.planets[st.world].group.position;
    // The launcher may be round the far side; then only the dish glows.
    if (pad.clone().sub(P).normalize().dot(from.clone().sub(pad).normalize()) < 0.05) return;
    const d = pad.clone().sub(from), l = d.length();
    e.beam.visible = true;
    e.beam.position.copy(from).addScaledVector(d, 0.5);
    e.beam.quaternion.setFromUnitVectors(Y0, d.normalize().negate());
    e.beam.scale.set(1, l, 1);
    e.beam.material.opacity = 0.22 + 0.16 * bm.k + 0.05 * Math.sin(t * 13);
  }

  updateCapsules(st, e, dtv) {
    while (e.caps.length > st.capsules.length) drop(e.caps.pop());
    st.capsules.forEach((c, i) => {
      let g = e.caps[i];
      if (!g) {
        g = new THREE.Group();
        const a = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 8), mats().anti), r = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.1, 12), MAT.mustard);
        g.add(a, r); this.v.scene.add(g); e.caps[i] = g;
      }
      const pad = this.padPos(st.world, 0.6);
      if (!pad) { g.visible = false; return; }
      g.visible = true;
      const P = this.v.planets[st.world].group.position, A = e.group.position.clone().sub(P), Z = pad.sub(P);
      // Swing round the world to the launcher while sinking, so capsules never cut through the ground.
      const f = clamp01(c.t / CAPSULE_TIME), u = smooth(f), da = A.clone().normalize(), dz = Z.clone().normalize();
      const q = new THREE.Quaternion().slerp(new THREE.Quaternion().setFromUnitVectors(da, dz), u);
      g.position.copy(da.applyQuaternion(q).multiplyScalar(A.length() + (Z.length() - A.length()) * Math.pow(u, 1.8))).add(P);
      g.rotation.set(f * 9, f * 14, 0);
      if (dtv > 0) this.v.glow.emit(g.position.clone(), rnd(0.3), _c.set('#b98aff'), 0.28, 0.7, { grow: -0.6, drag: 1 });
    });
  }

  updateRock(st, e, dtv) {
    const r = st.rock;
    if (!r) { if (e.rock) { drop(e.rock); e.rock = null; } return; }
    if (!e.rock || e.rockId !== r.id) { drop(e.rock); e.rock = makeRock(r.res); e.rockId = r.id; this.v.scene.add(e.rock); }
    const f = r.t / ROCK_LIFE, g = e.rock;
    g.position.copy(e.group.localToWorld(_v.set((f - 0.5) * 17 * r.side, 2.1 + Math.sin(f * Math.PI) * 0.6, -2.6)));
    g.rotation.x += dtv * 0.5; g.rotation.y += dtv * 0.8;
    g.visible = e.group.visible;
    if (dtv > 0 && Math.random() < dtv * 5) this.v.glow.emit(g.position.clone().add(rnd(0.7)), rnd(0.2), _c.set('#ffe9c0'), 0.06, 1, { grow: -0.4, drag: 0.5 });
  }

  // ---------- The launch ----------
  updateFlights(dtv) {
    const v = this.v, s = v.sim.s, live = new Set();
    for (const b of Object.values(s.buildings)) {
      if (!b.launch) continue;
      live.add(b.id);
      let f = this.flights.get(b.id);
      if (!f) { f = buildStationRocket(); v.scene.add(f.group); this.flights.set(b.id, f); }
      const w = b.world, grp = v.planets[w].group, P = grp.position, L = b.launch;
      const up = V3(b.dir).transformDirection(grp.matrixWorld), base = V3(terrainOf(w).surfacePoint(b.dir, 0.34)).applyMatrix4(grp.matrixWorld);
      const goal = V3(stationOffset({ ...L, world: w }, L.t0)).add(P), tan = V3(L.v);
      const k = clamp01((L.t - STATION_COUNTDOWN) / STATION_FLIGHT), u = Math.pow(k, 1.9), D = base.distanceTo(goal);
      const at = q => {
        const c1 = base.clone().addScaledVector(up, D * 0.55), c2 = goal.clone().addScaledVector(tan, -D * 0.45), i = 1 - q;
        return new THREE.Vector3().addScaledVector(base, i * i * i).addScaledVector(c1, 3 * i * i * q).addScaledVector(c2, 3 * i * q * q).addScaledVector(goal, q * q * q);
      };
      f.group.position.copy(at(u));
      const dir = at(Math.min(1, u + 0.01)).sub(at(Math.max(0, u - 0.01)));
      if (k <= 0.02 || dir.lengthSq() < 1e-8) f.group.quaternion.copy(grp.quaternion).multiply(v.basisQuat(b.dir, b.yaw));
      else f.group.quaternion.setFromUnitVectors(Y0, dir.normalize());
      const fire = L.t > STATION_COUNTDOWN - 1.6 ? Math.min(1, (L.t - STATION_COUNTDOWN + 1.6) / 1.2) * (k > 0.93 ? (1 - k) / 0.07 : 1) : 0;
      f.flames.visible = fire > 0.02;
      f.flames.scale.set(0.8 + 0.4 * fire, fire * (0.9 + Math.random() * 0.25), 0.8 + 0.4 * fire);
      // Side boosters fall away half way up.
      const sep = clamp01((k - 0.5) / 0.2);
      f.boosters.forEach((g, i) => { const a = i * Math.PI / 2; g.position.set(Math.cos(a) * sep * 2.2, -sep * sep * 3, Math.sin(a) * sep * 2.2); g.rotation.set(Math.sin(a) * sep * 2, 0, -Math.cos(a) * sep * 2); g.visible = sep < 1; });
      if (dtv > 0 && fire > 0.1) {
        if (k < 0.3) for (let i = 0; i < 4; i++) {
          const a = rnd(1).projectOnPlane(up).normalize().multiplyScalar(1.6 + Math.random() * 2.4).addScaledVector(up, 0.3 + Math.random() * 0.6);
          v.smoke.emit(base.clone(), a, _c.set('#d8d0c8'), 0.55, 3.4, { grow: 3, drag: 1.1, alpha: 0.6 });
        }
        const tail = f.group.localToWorld(new THREE.Vector3(0, -0.2, 0)), back = new THREE.Vector3(0, -1, 0).applyQuaternion(f.group.quaternion);
        if (k > 0) v.smoke.emit(tail.clone(), back.clone().multiplyScalar(1.6).add(rnd(0.5)), _c.set('#cfc6bd'), 0.4, 3, { grow: 4, drag: 0.8, alpha: 0.5 });
        v.glow.emit(tail, back.multiplyScalar(4).add(rnd(0.4)), _c.set('#ffb060'), 0.4, 0.3, { grow: -0.5, drag: 0.5 });
      }
    }
    for (const [id, f] of this.flights) if (!live.has(id)) { drop(f.group); this.flights.delete(id); }
  }
  flightPos(world) {
    for (const [id, f] of this.flights) { const b = this.v.sim.s.buildings[id]; if (b && b.world === world) return f.group.position.clone(); }
    return null;
  }

  // ---------- Picking ----------
  pick(rc) {
    let best = null;
    for (const e of this.all.values()) {
      if (!e.group.visible) continue;
      if (e.rock && e.rock.visible) {
        const along = e.rock.position.clone().sub(rc.ray.origin).dot(rc.ray.direction);
        if (along > 0 && rc.ray.distanceToPoint(e.rock.position) < Math.max(0.75, along * 0.02) && (!best || along < best.t)) best = { kind: 'rock', world: e.world, t: along };
      }
      for (const h of rc.intersectObject(e.group, true)) {
        if (best && h.distance > best.t) break;
        if (h.object.userData.cell) { best = { kind: 'socket', world: e.world, cell: h.object.userData.cell, t: h.distance }; break; }
        if (h.object.userData.module) { best = { kind: 'station', world: e.world, id: h.object.userData.module, t: h.distance }; break; }
      }
    }
    return best;
  }

  burst(p, colors, n = 50, speed = 4, size = 0.16) {
    for (let i = 0; i < n; i++) this.v.glow.emit(p.clone(), rnd(1).normalize().multiplyScalar(speed * (0.3 + Math.random())), _c.set(colors[i % colors.length]), size, 1 + Math.random() * 0.6, { grow: -0.5, drag: 1.2 });
  }
  onEvent(type, d) {
    const e = this.all.get(d.world), p = e && e.group.position;
    if (type === 'stationUp') this.burst(this.worldPos(d.world), ['#ffe08a', '#7dffb0', '#ffffff'], 80, 5);
    else if (!e) return;
    else if (type === 'stationModule') this.burst(this.modPos(e, d.m), ['#ffe08a', '#ffffff'], 24, 1.8, 0.09);
    else if (type === 'stationModuleRemoved') this.burst(this.modPos(e, d.m), ['#cfc6bd'], 14, 1.2, 0.09);
    else if (type === 'stationBreach') {
      e.flash = 3;
      for (const m of this.v.sim.s.stations[d.world].modules) if (m.type === 'farm') this.burst(this.modPos(e, m), ['#c58bff', '#ff8ad0', '#ffffff'], 60, 5, 0.2);
      if (this.v.rig.follow && this.v.rig.follow.station === d.world) this.v.rig.shake = 1;
    } else if (type === 'stationBanked') this.burst(p, ['#c58bff', '#ffffff'], 40, 3);
    else if (type === 'rockCaught' && e.rock) this.burst(e.rock.position, [d.rock.res === 'credits' ? '#ffd54a' : RES[d.rock.res].color, '#ffffff'], d.byHand ? 50 : 16, 3, 0.12);
    else if (type === 'capsule') { const b = this.v.sim.launcherOn(d.world); if (b) this.v.pulseAt(d.world, b.dir, '#c58bff', 2.4); }
  }
}
