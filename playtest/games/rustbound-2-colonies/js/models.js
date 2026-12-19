// Procedural 3D models for every building and rocket module, with animated parts.
// Each building type is built once as a template (static parts merged per material), then cloned.
import * as THREE from '../vendor/three.min.js';
import { MAT, TEX } from './materials.js';
import { BUILDINGS, RES, MODULES } from './data.js';

const geoCache = new Map();
function cached(key, make) { let g = geoCache.get(key); if (!g) { g = make(); geoCache.set(key, g); } return g; }
const boxG = (w, h, d) => cached(`b${w}|${h}|${d}`, () => new THREE.BoxGeometry(w, h, d));
const cylG = (rt, rb, h, s = 14, open = false) => cached(`c${rt}|${rb}|${h}|${s}|${open}`, () => new THREE.CylinderGeometry(rt, rb, h, s, 1, open));
const sphG = (r, ws = 16, hs = 10, ps = 0, pl = Math.PI * 2, ts = 0, tl = Math.PI) => cached(`s${r}|${ws}|${hs}|${ps}|${pl}|${ts}|${tl}`, () => new THREE.SphereGeometry(r, ws, hs, ps, pl, ts, tl));
const torG = (R, r, s = 8, t = 24, arc = Math.PI * 2) => cached(`t${R}|${r}|${s}|${t}|${arc}`, () => new THREE.TorusGeometry(R, r, s, t, arc));
const coneG = (r, h, s = 14) => cached(`k${r}|${h}|${s}`, () => new THREE.ConeGeometry(r, h, s));

const PORT_COLORS = { goods: '#d8d2c4', mined: '#84b5ac', fluid: '#df6556' };
export function portColor(res) { return RES[res] ? RES[res].color : (PORT_COLORS[res] || '#cccccc'); }

export class B {
  constructor() { this.root = new THREE.Group(); }
  mesh(geo, mat, x = 0, y = 0, z = 0, o = {}) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (o.rx) m.rotation.x = o.rx;
    if (o.ry) m.rotation.y = o.ry;
    if (o.rz) m.rotation.z = o.rz;
    if (o.s) m.scale.setScalar(o.s);
    if (o.sv) m.scale.set(o.sv[0], o.sv[1], o.sv[2]);
    m.castShadow = o.shadow !== false;
    m.receiveShadow = true;
    if (o.name) m.name = o.name;
    (o.parent || this.root).add(m);
    if (!o.parent && !o.name && !o.dyn) m.userData.static = true;
    return m;
  }
  box(w, h, d, mat, x, y, z, o) { return this.mesh(boxG(w, h, d), mat, x, y, z, o); }
  cyl(rt, rb, h, mat, x, y, z, o = {}) { return this.mesh(cylG(rt, rb, h, o.seg || 14, o.open), mat, x, y, z, o); }
  sph(r, mat, x, y, z, o = {}) { return this.mesh(sphG(r, o.ws || 16, o.hs || 10, 0, Math.PI * 2, 0, o.half ? Math.PI / 2 : Math.PI), mat, x, y, z, o); }
  tor(R, r, mat, x, y, z, o = {}) { return this.mesh(torG(R, r, 8, o.seg || 24, o.arc || Math.PI * 2), mat, x, y, z, o); }
  cone(r, h, mat, x, y, z, o = {}) { return this.mesh(coneG(r, h, o.seg || 14), mat, x, y, z, o); }
  group(name, x = 0, y = 0, z = 0, parent) { const g = new THREE.Group(); g.name = name; g.position.set(x, y, z); (parent || this.root).add(g); return g; }
  // A pipe between two local points.
  pipe(a, b, r, mat, o = {}) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const len = va.distanceTo(vb);
    const m = this.mesh(cylG(r, r, len, 8), mat, 0, 0, 0, o);
    m.position.copy(va).add(vb).multiplyScalar(0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), vb.clone().sub(va).normalize());
    return m;
  }
  // Square lattice tower.
  lattice(w, h, mat, x, z, segs = 4, o = {}) {
    const p = 0.035;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.box(p, h, p, mat, x + sx * w / 2, h / 2 + (o.y || 0), z + sz * w / 2, o);
    const sh = h / segs;
    for (let i = 0; i < segs; i++) {
      const y0 = (o.y || 0) + i * sh;
      for (const s of [-1, 1]) {
        this.pipe([x - w / 2, y0, z + s * w / 2], [x + w / 2, y0 + sh, z + s * w / 2], 0.012, mat, o);
        this.pipe([x + s * w / 2, y0, z - w / 2], [x + s * w / 2, y0 + sh, z + w / 2], 0.012, mat, o);
      }
      this.box(w, 0.02, 0.02, mat, x, y0 + sh, z + w / 2, o); this.box(w, 0.02, 0.02, mat, x, y0 + sh, z - w / 2, o);
      this.box(0.02, 0.02, w, mat, x + w / 2, y0 + sh, z, o); this.box(0.02, 0.02, w, mat, x - w / 2, y0 + sh, z, o);
    }
  }
  foundation(r, seg = 8, h = 0.1) {
    this.cyl(r, r * 1.04, h + 0.4, MAT.concrete, 0, h / 2 - 0.2, 0, { seg });
    this.cyl(r * 1.005, r * 1.005, 0.035, MAT.hazard, 0, h - 0.005, 0, { seg: Math.max(seg, 16), open: true, shadow: false });
  }
  lampMast(x, z, h) {
    this.cyl(0.012, 0.016, h, MAT.iron, x, h / 2, z);
    const lampMat = new THREE.MeshStandardMaterial({ color: '#c8ffd8', emissive: '#40ff80', emissiveIntensity: 2 });
    const l = this.sph(0.045, lampMat, x, h + 0.03, z, { name: 'lamp', shadow: false });
    return l;
  }
  ports(type) {
    const d = BUILDINGS[type];
    d.ports.forEach((p, i) => {
      const col = new THREE.Color(portColor(p.res));
      const mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.35, roughness: 0.4, metalness: 0.3 });
      mat.userData.port = true;
      const ang = Math.atan2(-p.z, p.x);
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = ang;
      this.root.add(g);
      const add = (geo, m, x, y, z, rz = 0) => { const mm = new THREE.Mesh(geo, m); mm.position.set(x, y, z); mm.rotation.z = rz; mm.castShadow = true; g.add(mm); };
      add(boxG(0.14, 0.12, 0.14), MAT.iron, -0.02, 0.06, 0);
      add(cylG(0.055, 0.055, 0.08, 12), mat, 0.07, 0.1, 0, Math.PI / 2);
      add(torG(0.06, 0.012, 6, 14), MAT.steel, 0.11, 0.1, 0);
      if (p.dir === 'out') add(coneG(0.03, 0.06, 8), mat, 0.0, 0.2, 0, Math.PI);
      else add(coneG(0.03, 0.06, 8), mat, 0.0, 0.2, 0);
      g.userData.static = true;
    });
  }
}

// Merge every static mesh of a template into one mesh per material.
export function mergeStatic(root) {
  root.updateMatrixWorld(true);
  const byMat = new Map();
  const remove = [];
  root.traverse(o => {
    if (o === root) return;
    let p = o, st = false;
    while (p && p !== root) { if (p.userData.static) { st = true; break; } p = p.parent; }
    if (!st || !o.isMesh) return;
    const key = o.material.uuid;
    if (!byMat.has(key)) byMat.set(key, { mat: o.material, geos: [], shadow: false });
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    g.applyMatrix4(o.matrixWorld);
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    byMat.get(key).geos.push(g);
    if (o.castShadow) byMat.get(key).shadow = true;
  });
  root.traverse(o => { if (o !== root && o.userData.static) remove.push(o); });
  for (const o of remove) o.parent && o.parent.remove(o);
  for (const { mat, geos, shadow } of byMat.values()) {
    let n = 0; for (const g of geos) n += g.attributes.position.count;
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2);
    let off = 0;
    for (const g of geos) {
      pos.set(g.attributes.position.array, off * 3);
      nor.set(g.attributes.normal.array, off * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, off * 2);
      off += g.attributes.position.count;
      g.dispose();
    }
    const merged = new THREE.BufferGeometry();
    merged.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    merged.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    merged.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    merged.computeBoundingSphere();
    const m = new THREE.Mesh(merged, mat);
    m.castShadow = shadow; m.receiveShadow = true;
    m.userData.merged = true;
    root.add(m);
  }
}

// ---------- Building builders ----------
const BUILD = {};

BUILD.solar = b => {
  b.foundation(0.36, 8);
  b.cyl(0.05, 0.07, 0.42, MAT.iron, 0, 0.3, 0);
  b.box(0.16, 0.1, 0.12, MAT.navy, 0.18, 0.15, 0.12);
  const yawG = b.group('yaw', 0, 0.52, 0);
  b.cyl(0.06, 0.06, 0.08, MAT.iron, 0, 0, 0, { parent: yawG });
  const tilt = b.group('tilt', 0, 0.05, 0, yawG);
  b.box(0.92, 0.03, 0.62, MAT.navy, 0, 0, 0, { parent: tilt });
  b.box(0.86, 0.012, 0.56, MAT.solar, 0, 0.02, 0, { parent: tilt });
  b.box(0.04, 0.05, 0.6, MAT.cream, 0, -0.03, 0, { parent: tilt });
  b.lampMast(-0.28, 0.2, 0.32);
};

BUILD.battery = b => {
  b.foundation(0.4, 8);
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.2;
    b.cyl(0.085, 0.085, 0.5, MAT.navy, x, 0.35, -0.05);
    b.cyl(0.09, 0.09, 0.05, MAT.cream, x, 0.62, -0.05);
    b.cyl(0.03, 0.03, 0.05, MAT.copper, x, 0.67, -0.05);
    b.tor(0.088, 0.008, MAT.mustard, x, 0.25, -0.05, { rx: Math.PI / 2 });
  }
  b.box(0.62, 0.32, 0.06, MAT.dark, 0, 0.3, 0.16);
  const bar = b.group('bar', -0.27, 0.16, 0.195);
  b.box(1, 1, 1, MAT.lamp, 0.5, 0.5, 0, { parent: bar, sv: [1, 1, 0.01], shadow: false });
  bar.scale.set(0.54, 0.28, 1);
  b.pipe([-0.2, 0.68, -0.05], [0.2, 0.68, -0.05], 0.012, MAT.copper);
  b.lampMast(0.3, -0.25, 0.5);
};

BUILD.drill = b => {
  b.foundation(0.5, 8);
  b.box(0.7, 0.08, 0.7, MAT.iron, 0, 0.14, 0);
  b.box(0.66, 0.05, 0.66, MAT.grate, 0, 0.19, 0);
  b.lattice(0.34, 1.15, MAT.rust, 0, 0, 4, { y: 0.2 });
  b.box(0.42, 0.06, 0.42, MAT.rust, 0, 1.36, 0);
  b.cyl(0.06, 0.06, 0.12, MAT.mustard, 0, 1.45, 0);
  const head = b.group('head', 0, 0.9, 0);
  b.box(0.22, 0.2, 0.22, MAT.cream, 0, 0, 0, { parent: head });
  b.box(0.24, 0.05, 0.24, MAT.hazard, 0, -0.08, 0, { parent: head });
  const shaft = b.group('shaft', 0, 0, 0, head);
  b.cyl(0.05, 0.05, 0.9, MAT.steel, 0, -0.5, 0, { parent: shaft });
  for (let i = 0; i < 5; i++) b.box(0.16, 0.025, 0.03, MAT.iron, 0, -0.15 - i * 0.14, 0, { parent: shaft, ry: i * 0.9 });
  b.box(0.3, 0.2, 0.26, MAT.teal, 0.26, 0.34, -0.22);
  b.box(0.24, 0.06, 0.2, MAT.dark, 0.26, 0.46, -0.22);
  b.pipe([0.26, 0.3, -0.08], [0.5, 0.14, 0], 0.04, MAT.iron);
  const beacon = b.group('beacon', 0, 1.56, 0);
  b.sph(0.05, MAT.lamp, 0, 0, 0, { parent: beacon, shadow: false });
  b.box(0.02, 0.04, 0.09, MAT.mustard, 0.04, 0, 0, { parent: beacon });
  b.lampMast(-0.3, 0.28, 0.4);
};

BUILD.gaswell = b => {
  b.foundation(0.45, 8);
  b.box(0.7, 0.06, 0.3, MAT.iron, -0.05, 0.13, 0);
  // pump jack
  b.box(0.06, 0.5, 0.06, MAT.rust, -0.05, 0.4, 0.08, { rz: 0.15 });
  b.box(0.06, 0.5, 0.06, MAT.rust, -0.05, 0.4, -0.08, { rz: 0.15 });
  b.box(0.06, 0.5, 0.06, MAT.rust, 0.05, 0.4, 0.08, { rz: -0.15 });
  b.box(0.06, 0.5, 0.06, MAT.rust, 0.05, 0.4, -0.08, { rz: -0.15 });
  const beam = b.group('beam', 0, 0.66, 0);
  b.box(0.8, 0.07, 0.07, MAT.mustard, 0, 0, 0, { parent: beam });
  b.box(0.08, 0.2, 0.1, MAT.rust, 0.4, -0.04, 0, { parent: beam });
  b.box(0.12, 0.1, 0.1, MAT.dark, -0.38, -0.05, 0, { parent: beam });
  b.cyl(0.012, 0.012, 0.5, MAT.steel, 0.44, -0.4, 0, { parent: beam });
  const crank = b.group('crank', -0.32, 0.3, 0);
  b.box(0.2, 0.05, 0.03, MAT.dark, 0.05, 0, 0.12, { parent: crank });
  b.box(0.2, 0.05, 0.03, MAT.dark, 0.05, 0, -0.12, { parent: crank });
  b.box(0.16, 0.14, 0.18, MAT.navy, -0.32, 0.22, 0);
  // wellhead
  b.cyl(0.05, 0.06, 0.24, MAT.steel, 0.44, 0.24, 0);
  b.tor(0.05, 0.012, MAT.rust, 0.44, 0.3, 0, { rx: Math.PI / 2 });
  b.pipe([0.44, 0.22, 0], [0.44, 0.22, 0.28], 0.025, MAT.copper);
  // flare stack
  b.cyl(0.025, 0.03, 0.62, MAT.iron, 0.2, 0.42, 0.3);
  const flame = b.group('flame', 0.2, 0.78, 0.3);
  b.cone(0.04, 0.16, MAT.furnace, 0, 0, 0, { parent: flame, shadow: false });
  b.lampMast(-0.3, -0.3, 0.36);
};

BUILD.magdrill = b => {
  b.foundation(0.6, 8);
  b.cyl(0.42, 0.48, 0.3, MAT.dark, 0, 0.25, 0, { seg: 8 });
  b.cyl(0.3, 0.38, 0.5, MAT.rustDark, 0, 0.65, 0, { seg: 8 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(0.04, 0.42, 0.14, MAT.iron, Math.cos(a) * 0.38, 0.66, Math.sin(a) * 0.38, { ry: -a }); }
  b.cyl(0.18, 0.22, 0.2, MAT.mustard, 0, 1.0, 0, { seg: 8 });
  const shaft = b.group('shaft', 0, 0.3, 0);
  b.cyl(0.08, 0.04, 0.3, MAT.furnace, 0, -0.1, 0, { parent: shaft });
  b.box(0.24, 0.12, 0.24, MAT.furnace, 0, 0.0, 0, { parent: shaft, shadow: false });
  b.pipe([0.3, 0.3, 0.3], [0.56, 0.16, 0.2], 0.05, MAT.copper);
  b.lampMast(-0.4, 0.36, 0.5);
};

BUILD.refinery = b => {
  b.foundation(0.56, 8);
  b.box(0.8, 0.5, 0.62, MAT.rust, -0.04, 0.35, 0);
  b.box(0.84, 0.06, 0.66, MAT.dark, -0.04, 0.62, 0);
  b.box(0.5, 0.22, 0.44, MAT.rustDark, -0.1, 0.76, 0);
  // furnace mouth
  b.box(0.3, 0.26, 0.03, MAT.dark, 0.1, 0.32, 0.32);
  const glow = b.box(0.24, 0.18, 0.02, MAT.furnace.clone(), 0.1, 0.3, 0.335, { name: 'glow', shadow: false });
  glow.name = 'glow';
  b.box(0.3, 0.04, 0.1, MAT.hazard, 0.1, 0.17, 0.37);
  // chimney
  b.cyl(0.09, 0.12, 0.9, MAT.iron, -0.24, 1.15, -0.12);
  b.tor(0.1, 0.015, MAT.mustard, -0.24, 1.3, -0.12, { rx: Math.PI / 2 });
  b.tor(0.11, 0.015, MAT.mustard, -0.24, 0.95, -0.12, { rx: Math.PI / 2 });
  // crucible + pipes
  b.cyl(0.1, 0.08, 0.16, MAT.iron, 0.4, 0.3, -0.18);
  b.pipe([0.24, 0.5, -0.18], [0.4, 0.4, -0.18], 0.03, MAT.copper);
  b.pipe([-0.42, 0.2, 0.2], [-0.42, 0.6, 0.2], 0.03, MAT.copper);
  b.lampMast(0.36, 0.3, 0.6);
};

BUILD.fab = b => {
  b.foundation(0.6, 8);
  b.box(1.0, 0.06, 0.8, MAT.iron, 0, 0.13, 0);
  // shed: back wall + roof with sawtooth
  b.box(1.0, 0.62, 0.06, MAT.cream, 0, 0.46, -0.37);
  b.box(0.06, 0.62, 0.74, MAT.cream, -0.47, 0.46, 0);
  b.box(0.06, 0.62, 0.3, MAT.cream, 0.47, 0.46, -0.22);
  for (let i = 0; i < 3; i++) {
    b.box(0.34, 0.04, 0.8, MAT.navy, -0.33 + i * 0.33, 0.82, 0, { rz: 0.32 });
    b.box(0.02, 0.12, 0.8, MAT.windows, -0.18 + i * 0.33, 0.83, 0);
  }
  b.box(1.0, 0.05, 0.04, MAT.hazard, 0, 0.18, 0.39);
  // press
  b.box(0.18, 0.5, 0.18, MAT.rust, -0.3, 0.4, -0.15);
  const press = b.group('press', -0.3, 0.5, 0.0);
  b.box(0.16, 0.08, 0.16, MAT.steel, 0, 0, 0, { parent: press });
  b.cyl(0.02, 0.02, 0.2, MAT.steel, 0, 0.12, 0, { parent: press });
  b.box(0.22, 0.04, 0.22, MAT.dark, -0.3, 0.2, 0.02);
  // robot arm
  b.cyl(0.08, 0.1, 0.08, MAT.dark, 0.18, 0.2, 0.08);
  const base = b.group('arm', 0.18, 0.24, 0.08);
  b.cyl(0.06, 0.07, 0.08, MAT.mustard, 0, 0.04, 0, { parent: base });
  const a1 = b.group('arm1', 0, 0.08, 0, base);
  b.box(0.06, 0.32, 0.06, MAT.mustard, 0, 0.16, 0, { parent: a1 });
  const a2 = b.group('arm2', 0, 0.32, 0, a1);
  b.sph(0.045, MAT.dark, 0, 0, 0, { parent: a2 });
  b.box(0.05, 0.26, 0.05, MAT.mustard, 0, 0.13, 0, { parent: a2 });
  b.box(0.08, 0.05, 0.03, MAT.steel, 0, 0.28, 0, { parent: a2 });
  b.box(0.3, 0.06, 0.22, MAT.dark, 0.32, 0.2, -0.18);
  b.box(0.26, 0.02, 0.18, MAT.screen, 0.32, 0.24, -0.18);
  b.lampMast(0.42, 0.32, 0.6);
};

BUILD.refueler = b => {
  b.foundation(0.55, 8);
  b.box(0.9, 0.06, 0.6, MAT.iron, 0, 0.13, 0);
  for (const [x, mat] of [[-0.22, MAT.rust], [0.2, MAT.mustard]]) {
    for (const s of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) b.cyl(0.015, 0.015, 0.26, MAT.iron, x + s[0] * 0.12, 0.28, s[1] * 0.12);
    b.sph(0.2, mat, x, 0.52, 0);
    b.tor(0.2, 0.012, MAT.cream, x, 0.52, 0, { rx: Math.PI / 2 });
  }
  b.pipe([-0.22, 0.75, 0], [-0.22, 0.85, 0], 0.025, MAT.copper);
  b.pipe([-0.22, 0.85, 0], [0.2, 0.85, 0], 0.025, MAT.copper);
  b.pipe([0.2, 0.85, 0], [0.2, 0.74, 0], 0.025, MAT.copper);
  b.box(0.2, 0.22, 0.14, MAT.navy, 0.02, 0.26, 0.22);
  const gauge = b.group('gauge', 0.02, 0.28, 0.3);
  b.cyl(0.05, 0.05, 0.01, MAT.cream, 0, 0, 0, { parent: gauge, rx: Math.PI / 2 });
  b.box(0.006, 0.04, 0.005, MAT.rust, 0, 0.015, 0.008, { parent: gauge });
  b.pipe([0.4, 0.2, 0], [0.62, 0.12, 0], 0.03, MAT.copper);
  b.lampMast(-0.42, -0.24, 0.5);
};

BUILD.warehouse = b => {
  b.foundation(0.66, 8);
  b.box(1.1, 0.05, 1.0, MAT.concrete, 0, 0.13, 0);
  for (const [x, z] of [[-0.5, -0.45], [0.5, -0.45], [-0.5, 0.45], [0.5, 0.45]]) b.box(0.05, 0.7, 0.05, MAT.rust, x, 0.5, z);
  b.box(1.08, 0.05, 1.0, MAT.navy, 0, 0.87, 0, { rz: 0.05 });
  b.box(1.0, 0.24, 0.04, MAT.cream, 0, 0.26, -0.46);
  b.box(0.04, 0.24, 0.9, MAT.cream, -0.5, 0.26, 0);
  const rail = b.group('crane', 0, 0.74, 0);
  b.box(0.06, 0.06, 0.96, MAT.mustard, 0, 0, 0, { parent: rail });
  b.cyl(0.006, 0.006, 0.3, MAT.steel, 0, -0.15, 0.1, { parent: rail });
  b.box(0.08, 0.04, 0.08, MAT.dark, 0, -0.3, 0.1, { parent: rail });
  b.lampMast(0.44, 0.38, 0.95);
};

BUILD.reservoir = b => {
  b.foundation(0.5, 10);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.cyl(0.018, 0.018, 0.3, MAT.iron, Math.cos(a) * 0.3, 0.28, Math.sin(a) * 0.3); }
  b.sph(0.38, MAT.cream, 0, 0.72, 0, { ws: 22, hs: 14 });
  b.tor(0.38, 0.015, MAT.rust, 0, 0.72, 0, { rx: Math.PI / 2, seg: 30 });
  b.box(0.05, 0.5, 0.02, MAT.dark, 0, 0.72, 0.38);
  const lvl = b.group('level', 0, 0.48, 0.392);
  b.box(1, 1, 1, MAT.lamp, 0, 0.5, 0, { parent: lvl, sv: [0.03, 1, 0.01], shadow: false });
  lvl.scale.set(1, 0.48, 1);
  b.cyl(0.05, 0.05, 0.06, MAT.steel, 0, 1.12, 0);
  b.pipe([0.3, 0.3, 0], [0.55, 0.12, 0], 0.03, MAT.copper);
  b.pipe([-0.3, 0.3, 0], [-0.55, 0.12, 0], 0.03, MAT.copper);
  b.lampMast(0.3, -0.36, 0.6);
};

BUILD.exporter = b => {
  b.foundation(0.5, 8);
  b.box(0.5, 0.3, 0.5, MAT.navy, -0.12, 0.28, 0);
  b.box(0.3, 0.12, 0.3, MAT.mustard, -0.3, 0.48, 0);
  // launch rail angled up
  const railG = b.group('rail', 0.05, 0.4, 0);
  railG.rotation.z = 1.05;
  b.root.remove(railG);
  const rail = new THREE.Group(); rail.position.set(0.05, 0.42, 0); rail.rotation.z = 1.05; b.root.add(rail);
  b.box(0.95, 0.04, 0.04, MAT.steel, 0.42, 0, 0.07, { parent: rail });
  b.box(0.95, 0.04, 0.04, MAT.steel, 0.42, 0, -0.07, { parent: rail });
  for (let i = 0; i < 5; i++) b.tor(0.09, 0.012, MAT.copper, 0.1 + i * 0.2, 0, 0, { parent: rail, ry: Math.PI / 2 });
  rail.userData.static = true;
  b.box(0.06, 0.5, 0.06, MAT.rust, 0.32, 0.38, 0, { rz: -0.2 });
  const cap = b.group('capsule', 0, 0, 0);
  b.cyl(0.05, 0.05, 0.16, MAT.cream, 0, 0, 0, { parent: cap, rz: Math.PI / 2 });
  b.cone(0.05, 0.08, MAT.rust, 0.12, 0, 0, { parent: cap, rz: -Math.PI / 2 });
  cap.userData.rail = { origin: [0.05, 0.42, 0], angle: 1.05 };
  b.lampMast(-0.38, 0.3, 0.55);
};

BUILD.freight = b => {
  b.foundation(0.66, 8);
  b.box(0.7, 0.36, 0.7, MAT.teal, -0.15, 0.3, 0);
  b.box(0.3, 0.2, 0.36, MAT.rust, -0.35, 0.58, 0.12);
  b.box(0.3, 0.2, 0.36, MAT.mustard, -0.35, 0.58, -0.26);
  const rail = new THREE.Group(); rail.position.set(0.1, 0.5, 0); rail.rotation.z = 1.0; b.root.add(rail);
  b.box(1.2, 0.05, 0.05, MAT.steel, 0.55, 0, 0.1, { parent: rail });
  b.box(1.2, 0.05, 0.05, MAT.steel, 0.55, 0, -0.1, { parent: rail });
  for (let i = 0; i < 6; i++) b.tor(0.13, 0.014, MAT.copper, 0.1 + i * 0.2, 0, 0, { parent: rail, ry: Math.PI / 2 });
  rail.userData.static = true;
  b.box(0.08, 0.7, 0.08, MAT.rust, 0.42, 0.45, 0, { rz: -0.2 });
  const cap = b.group('capsule', 0, 0, 0);
  b.box(0.16, 0.12, 0.12, MAT.mustard, 0, 0, 0, { parent: cap });
  b.cone(0.07, 0.1, MAT.rust, 0.13, 0, 0, { parent: cap, rz: -Math.PI / 2 });
  cap.userData.rail = { origin: [0.1, 0.5, 0], angle: 1.0 };
  b.lampMast(-0.5, -0.4, 0.7);
};

BUILD.lab = b => {
  b.foundation(0.55, 10);
  b.cyl(0.42, 0.44, 0.24, MAT.cream, 0, 0.24, 0, { seg: 20 });
  b.sph(0.4, MAT.cream, 0, 0.36, 0, { half: true, ws: 22, hs: 10 });
  b.tor(0.41, 0.02, MAT.teal, 0, 0.38, 0, { rx: Math.PI / 2, seg: 30 });
  b.box(0.3, 0.12, 0.02, MAT.windows, 0, 0.26, 0.43);
  b.box(0.3, 0.3, 0.3, MAT.navy, -0.3, 0.3, -0.25);
  const dish = b.group('dish', 0.0, 0.76, 0);
  b.cyl(0.02, 0.02, 0.12, MAT.iron, 0, 0.06, 0, { parent: dish });
  const dd = b.mesh(sphG(0.16, 16, 6, 0, Math.PI * 2, 0, 1.0), MAT.steel, 0, 0.16, 0.0, { parent: dish, rx: -1.1 });
  dd.material = MAT.steel;
  b.cyl(0.008, 0.008, 0.14, MAT.iron, 0, 0.2, 0.06, { parent: dish, rx: -1.1 });
  const blink = b.sph(0.03, MAT.lampRed.clone(), -0.3, 0.48, -0.25, { name: 'blink', shadow: false });
  blink.name = 'blink';
  b.lampMast(0.36, -0.32, 0.5);
};

BUILD.observatory = b => {
  b.foundation(0.66, 12);
  b.cyl(0.5, 0.54, 0.46, MAT.cream, 0, 0.33, 0, { seg: 24 });
  b.box(0.22, 0.26, 0.04, MAT.rust, 0.0, 0.24, 0.53);
  b.box(0.5, 0.1, 0.03, MAT.windows, 0.0, 0.46, 0.515, { ry: 0 });
  const dome = b.group('dome', 0, 0.56, 0);
  b.mesh(sphG(0.5, 24, 12, 0.35, Math.PI * 2 - 0.7, 0, Math.PI / 2), MAT.steel, 0, 0, 0, { parent: dome });
  b.box(0.06, 0.06, 1.0, MAT.rust, 0.2, 0.2, 0, { parent: dome, rx: 0, ry: 0, rz: 0.75 });
  b.box(0.06, 0.06, 1.0, MAT.rust, -0.2, 0.2, 0, { parent: dome, rz: -0.75 });
  const scope = b.group('scope', 0, 0.12, 0, dome);
  b.cyl(0.09, 0.11, 0.7, MAT.navy, 0.2, 0.18, 0, { parent: scope, rz: -1.0 });
  b.cyl(0.11, 0.11, 0.06, MAT.brass, 0.46, 0.35, 0, { parent: scope, rz: -1.0 });
  b.lampMast(-0.46, 0.42, 0.7);
};

BUILD.mill = b => {
  b.foundation(0.72, 8);
  b.box(1.4, 0.06, 1.0, MAT.iron, 0, 0.13, 0);
  b.box(1.4, 0.7, 0.06, MAT.rust, 0, 0.5, -0.47);
  b.box(0.06, 0.7, 0.94, MAT.rust, -0.68, 0.5, 0);
  for (const x of [-0.66, 0.66]) for (const z of [-0.45, 0.45]) b.box(0.06, 1.0, 0.06, MAT.mustard, x, 0.65, z);
  b.box(1.42, 0.06, 0.06, MAT.mustard, 0, 1.15, 0.45);
  b.box(1.42, 0.06, 0.06, MAT.mustard, 0, 1.15, -0.45);
  const crane = b.group('crane', 0, 1.15, 0);
  b.box(0.08, 0.08, 0.96, MAT.navy, 0, 0, 0, { parent: crane });
  const hook = b.group('hook', 0, -0.05, 0, crane);
  b.cyl(0.006, 0.006, 0.4, MAT.steel, 0, -0.2, 0, { parent: hook });
  b.box(0.1, 0.06, 0.1, MAT.dark, 0, -0.42, 0, { parent: hook });
  // printer bed + part on it
  b.box(0.6, 0.08, 0.5, MAT.dark, 0.2, 0.2, 0.05);
  b.box(0.5, 0.02, 0.4, MAT.grate, 0.2, 0.25, 0.05);
  const part = b.group('part', 0.2, 0.26, 0.05);
  b.cyl(0.14, 0.14, 0.3, MAT.bands, 0, 0.15, 0, { parent: part });
  b.box(0.28, 0.18, 0.04, MAT.screen, -0.4, 0.3, -0.42);
  b.lampMast(0.6, 0.38, 0.5);
};

BUILD.launchpad = b => {
  b.cyl(1.32, 1.4, 0.55, MAT.concrete, 0, -0.1, 0, { seg: 8 });
  b.cyl(1.25, 1.25, 0.02, MAT.pad, 0, 0.185, 0, { seg: 8, shadow: false });
  b.cyl(1.33, 1.33, 0.05, MAT.hazard, 0, 0.16, 0, { seg: 8, open: true, shadow: false });
  // flame trench
  b.box(0.36, 0.05, 1.9, MAT.dark, 0, 0.18, 0);
  // launch tower
  b.lattice(0.32, 2.3, MAT.rust, -0.78, -0.5, 7, { y: 0.18 });
  b.box(0.5, 0.06, 0.5, MAT.rust, -0.78, 2.5, -0.5);
  b.cyl(0.02, 0.02, 0.4, MAT.iron, -0.78, 2.7, -0.5);
  b.sph(0.04, MAT.lampRed, -0.78, 2.92, -0.5, { shadow: false });
  const arm = b.group('arm', -0.62, 1.5, -0.5);
  b.box(0.7, 0.06, 0.12, MAT.mustard, 0.35, 0, 0, { parent: arm });
  b.box(0.06, 0.18, 0.14, MAT.cream, 0.68, -0.06, 0, { parent: arm });
  const arm2 = b.group('arm2', -0.62, 0.9, -0.5);
  b.box(0.66, 0.05, 0.1, MAT.mustard, 0.33, 0, 0, { parent: arm2 });
  b.pipe([-0.62, 0.92, -0.45], [-0.62, 0.2, -0.45], 0.025, MAT.copper);
  // fuel tank
  b.cyl(0.16, 0.16, 0.5, MAT.mustard, 0.85, 0.44, -0.6, { rx: Math.PI / 2 });
  b.box(0.36, 0.14, 0.1, MAT.iron, 0.85, 0.24, -0.6);
  // flood light poles
  for (const [x, z] of [[1.05, 0.75], [-1.05, 0.75], [1.05, -0.2]]) {
    b.cyl(0.02, 0.025, 1.2, MAT.iron, x, 0.75, z);
    b.box(0.16, 0.08, 0.08, MAT.dark, x, 1.36, z);
    b.box(0.12, 0.05, 0.02, MAT.lamp, x * 0.97, 1.35, z + 0.04, { shadow: false });
  }
  // clamps
  for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2 + Math.PI / 4; b.box(0.12, 0.16, 0.08, MAT.navy, Math.cos(a) * 0.42, 0.26, Math.sin(a) * 0.42, { ry: -a }); }
  b.lampMast(1.1, -0.65, 0.5);
};

// The rocket that carries a folded station: built up in three stages as the kit is packed.
function stationStack(b, groups) {
  const [s1, s2, s3] = groups;
  b.cyl(0.26, 0.3, 0.26, MAT.iron, 0, 0.2, 0, { parent: s1, seg: 18 });
  b.cyl(0.26, 0.26, 0.8, MAT.bands, 0, 0.72, 0, { parent: s1, seg: 18 });
  b.cone(0.16, 0.2, MAT.steel, 0, 0.04, 0, { parent: s1 });
  b.tor(0.265, 0.016, MAT.brass, 0, 1.1, 0, { parent: s2, rx: Math.PI / 2 });
  b.cyl(0.24, 0.26, 0.5, MAT.teal, 0, 1.37, 0, { parent: s2, seg: 18 });
  b.cyl(0.245, 0.245, 0.06, MAT.hazard, 0, 1.6, 0, { parent: s2, seg: 18, open: true });
  // Payload: the folded station core, wings and all.
  b.cyl(0.34, 0.26, 0.14, MAT.rust, 0, 1.7, 0, { parent: s3, seg: 20 });
  b.cyl(0.34, 0.34, 0.5, MAT.cream, 0, 2.02, 0, { parent: s3, seg: 20 });
  b.cyl(0.345, 0.345, 0.07, MAT.windows, 0, 2.06, 0, { parent: s3, seg: 20 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4; b.box(0.05, 0.46, 0.3, MAT.solar, Math.cos(a) * 0.36, 2.0, Math.sin(a) * 0.36, { parent: s3, ry: -a }); }
  b.cone(0.34, 0.5, MAT.rust, 0, 2.52, 0, { parent: s3, seg: 20 });
  b.sph(0.03, MAT.lampRed, 0, 2.78, 0, { parent: s3, shadow: false });
}
function stationBooster(b, g, i) {
  const a = i * Math.PI / 2, x = Math.cos(a) * 0.38, z = Math.sin(a) * 0.38;
  b.cyl(0.1, 0.1, 0.74, MAT.rust, x, 0.5, z, { parent: g });
  b.cone(0.1, 0.2, MAT.cream, x, 0.97, z, { parent: g });
  b.cone(0.08, 0.14, MAT.steel, x, 0.09, z, { parent: g });
}

BUILD.launcher = b => {
  b.cyl(1.32, 1.4, 0.6, MAT.concrete, 0, -0.1, 0, { seg: 12 });
  b.cyl(1.24, 1.24, 0.02, MAT.pad, 0, 0.21, 0, { seg: 12, shadow: false });
  b.cyl(1.33, 1.33, 0.06, MAT.hazard, 0, 0.18, 0, { seg: 12, open: true, shadow: false });
  b.cyl(0.5, 0.6, 0.12, MAT.iron, 0, 0.26, 0, { seg: 16 });
  b.tor(0.52, 0.03, MAT.mustard, 0, 0.32, 0, { rx: Math.PI / 2 });
  for (const s of [-1, 1]) {
    b.lattice(0.28, 2.7, MAT.rust, s * 0.82, -0.42, 8, { y: 0.2 });
    b.box(0.42, 0.06, 0.42, MAT.mustard, s * 0.82, 2.93, -0.42);
    b.sph(0.04, MAT.lampRed, s * 0.82, 3.0, -0.42, { shadow: false });
    const arm = b.group(s < 0 ? 'armL' : 'armR', s * 0.7, 0, -0.42);
    for (const y of [1.0, 1.75, 2.3]) { b.box(0.5, 0.05, 0.09, MAT.mustard, -s * 0.22, y, 0.1, { parent: arm, ry: s * 0.5 }); b.box(0.1, 0.12, 0.12, MAT.cream, -s * 0.42, y, 0.2, { parent: arm }); }
  }
  b.cyl(0.17, 0.17, 0.5, MAT.mustard, -0.72, 0.46, 0.6, { rx: Math.PI / 2 });
  b.cyl(0.13, 0.13, 0.46, MAT.teal, -0.36, 0.42, 0.82, { rz: Math.PI / 2 });
  b.box(0.42, 0.34, 0.34, MAT.cream, 0.74, 0.38, 0.6);
  b.box(0.44, 0.1, 0.02, MAT.windows, 0.74, 0.44, 0.78);
  b.box(0.46, 0.05, 0.38, MAT.rust, 0.74, 0.57, 0.6);
  b.pipe([-0.72, 0.3, 0.5], [-0.3, 0.3, 0.2], 0.03, MAT.copper);
  const g = ['stage1', 'stage2', 'stage3'].map(n => b.group(n, 0, 0.32, 0));
  stationStack(b, g);
  for (let i = 0; i < 4; i++) stationBooster(b, g[0], i);
  // Once the station is up, a catcher dish takes the rocket's place.
  const rx = b.group('dish', 0, 0.32, 0);
  b.cyl(0.1, 0.2, 0.5, MAT.iron, 0, 0.25, 0, { parent: rx });
  const bowl = MAT.copper.clone(); bowl.side = THREE.DoubleSide;
  b.cyl(0.72, 0.16, 0.3, bowl, 0, 0.62, 0, { parent: rx, seg: 24, open: true });
  b.cyl(0.17, 0.17, 0.02, MAT.cream, 0, 0.49, 0, { parent: rx, seg: 24 });
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; b.pipe([Math.cos(a) * 0.17, 0.49, Math.sin(a) * 0.17], [Math.cos(a) * 0.71, 0.78, Math.sin(a) * 0.71], 0.014, MAT.mustard, { parent: rx }); }
  b.tor(0.72, 0.03, MAT.mustard, 0, 0.77, 0, { parent: rx, rx: Math.PI / 2, seg: 32 });
  const eye = b.sph(0.11, MAT.plasma, 0, 0.72, 0, { parent: rx, shadow: false, name: 'glow' });
  eye.name = 'glow';
  b.lampMast(1.05, -0.1, 0.5);
};

BUILD.pad = b => {
  b.cyl(1.02, 1.08, 0.5, MAT.concrete, 0, -0.1, 0, { seg: 6 });
  b.cyl(0.97, 0.97, 0.02, MAT.pad, 0, 0.16, 0, { seg: 6, shadow: false });
  b.cyl(1.03, 1.03, 0.05, MAT.hazard, 0, 0.13, 0, { seg: 6, open: true, shadow: false });
  for (let i = 0; i < 6; i++) {
    const a = i / 6 * Math.PI * 2;
    const m = b.sph(0.04, MAT.lampTeal.clone(), Math.cos(a) * 0.98, 0.2, Math.sin(a) * 0.98, { name: 'edge' + i, shadow: false });
    m.name = 'edge' + i;
  }
  b.cyl(0.02, 0.025, 0.9, MAT.iron, 0.75, 0.55, -0.62);
  b.sph(0.05, MAT.lampRed, 0.75, 1.02, -0.62, { shadow: false });
  b.box(0.3, 0.24, 0.24, MAT.cream, -0.72, 0.28, -0.55);
  b.box(0.22, 0.06, 0.02, MAT.windows, -0.72, 0.32, -0.42);
  b.box(0.12, 0.2, 0.1, MAT.mustard, 0.82, 0.25, 0.4);
  b.lampMast(-0.85, 0.5, 0.45);
};

BUILD.hub = b => {
  b.foundation(0.8, 10);
  b.cyl(0.3, 0.3, 0.7, MAT.cream, -0.25, 0.42, 0, { rx: Math.PI / 2, seg: 18 });
  b.sph(0.3, MAT.cream, -0.25, 0.42, 0.35, { ws: 18 });
  b.sph(0.3, MAT.cream, -0.25, 0.42, -0.35, { ws: 18 });
  b.tor(0.31, 0.02, MAT.rust, -0.25, 0.42, 0, { seg: 26 });
  b.box(0.2, 0.08, 0.02, MAT.windows, -0.25, 0.48, 0.66);
  b.sph(0.3, MAT.teal, 0.35, 0.3, 0, { half: true, ws: 18 });
  b.cyl(0.31, 0.31, 0.12, MAT.navy, 0.35, 0.25, 0, { seg: 18 });
  b.box(0.16, 0.05, 0.02, MAT.windows, 0.35, 0.38, 0.29);
  b.pipe([-0.0, 0.36, 0], [0.12, 0.36, 0], 0.08, MAT.iron);
  const ant = b.group('antenna', -0.25, 0.75, 0);
  b.cyl(0.012, 0.012, 0.4, MAT.iron, 0, 0.2, 0, { parent: ant });
  b.mesh(sphG(0.12, 14, 6, 0, Math.PI * 2, 0, 1.0), MAT.steel, 0, 0.4, 0.04, { parent: ant, rx: -1.2 });
  // RTG
  b.cyl(0.07, 0.07, 0.24, MAT.dark, 0.55, 0.3, -0.5);
  for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; b.box(0.02, 0.2, 0.08, MAT.iron, 0.55 + Math.cos(a) * 0.09, 0.3, -0.5 + Math.sin(a) * 0.09, { ry: -a }); }
  b.sph(0.03, MAT.furnace, 0.55, 0.45, -0.5, { shadow: false });
  // solar wings
  b.box(0.5, 0.02, 0.24, MAT.solar, -0.25, 0.92, 0.0, { rz: 0.2 });
  b.lampMast(0.65, 0.4, 0.5);
};

BUILD.thermal = b => {
  b.foundation(0.56, 8);
  b.box(0.7, 0.42, 0.56, MAT.navy, 0, 0.32, 0);
  b.box(0.74, 0.05, 0.6, MAT.dark, 0, 0.55, 0);
  for (const x of [-0.18, 0.12]) { b.cyl(0.07, 0.09, 0.55, MAT.iron, x, 0.82, -0.12); b.tor(0.08, 0.012, MAT.rust, x, 1.0, -0.12, { rx: Math.PI / 2 }); }
  b.cyl(0.2, 0.2, 0.06, MAT.dark, 0.1, 0.3, 0.29, { rx: Math.PI / 2 });
  const fan = b.group('fan', 0.1, 0.3, 0.33);
  for (let i = 0; i < 4; i++) b.box(0.32, 0.05, 0.01, MAT.steel, 0, 0, 0, { parent: fan, rz: i * Math.PI / 4 });
  const glow = b.box(0.3, 0.05, 0.02, MAT.furnace.clone(), -0.15, 0.45, 0.285, { name: 'glow', shadow: false });
  glow.name = 'glow';
  b.lampMast(-0.36, 0.3, 0.6);
};

BUILD.geo = b => {
  b.foundation(0.66, 10);
  const pts = [];
  for (let i = 0; i <= 10; i++) { const y = i / 10; pts.push(new THREE.Vector2(0.36 - 0.16 * Math.sin(y * Math.PI * 0.85) + 0.02 * y, y * 1.0)); }
  const tower = new THREE.LatheGeometry(pts, 22);
  b.mesh(tower, MAT.cream, -0.15, 0.12, -0.05);
  b.tor(0.31, 0.02, MAT.rust, -0.15, 0.95, -0.05, { rx: Math.PI / 2, seg: 26 });
  b.box(0.3, 0.3, 0.3, MAT.rust, 0.35, 0.27, 0.2);
  b.cyl(0.08, 0.1, 0.3, MAT.steel, 0.35, 0.3, -0.25);
  b.pipe([0.35, 0.4, -0.25], [0.1, 0.4, -0.1], 0.04, MAT.copper);
  b.pipe([0.35, 0.42, 0.2], [0.1, 0.42, 0.1], 0.04, MAT.copper);
  b.lampMast(0.5, -0.4, 0.6);
};

BUILD.fusion = b => {
  b.foundation(0.82, 12);
  b.cyl(0.6, 0.66, 0.2, MAT.dark, 0, 0.2, 0, { seg: 20 });
  b.tor(0.48, 0.16, MAT.cream, 0, 0.56, 0, { rx: Math.PI / 2, seg: 32 });
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; b.box(0.08, 0.5, 0.2, MAT.rust, Math.cos(a) * 0.48, 0.56, Math.sin(a) * 0.48, { ry: -a }); }
  const ring = b.group('ring', 0, 0.56, 0);
  b.mesh(torG(0.48, 0.07, 8, 32), MAT.plasma.clone(), 0, 0, 0, { parent: ring, rx: Math.PI / 2, shadow: false, name: 'plasma' });
  b.cyl(0.12, 0.14, 0.7, MAT.navy, 0, 0.55, 0, { seg: 12 });
  b.lampMast(-0.7, 0.4, 0.7);
};

// Build a template for a type: model, ports, lamp, then merge static parts.
const templates = new Map();
export function buildingTemplate(type) {
  if (templates.has(type)) return templates.get(type);
  const b = new B();
  BUILD[type](b);
  b.ports(type);
  mergeStatic(b.root);
  templates.set(type, b.root);
  return b.root;
}

export function instantiateBuilding(type) {
  const tpl = buildingTemplate(type);
  const g = tpl.clone(true);
  const parts = {};
  g.traverse(o => {
    if (o.name) {
      parts[o.name] = o;
      if (o.isMesh && o.material && (o.name === 'lamp' || o.name === 'glow' || o.name === 'blink' || o.name.startsWith('edge') || o.name === 'plasma')) o.material = o.material.clone();
    }
  });
  if (type === 'warehouse') {
    const crates = new THREE.InstancedMesh(boxG(0.16, 0.16, 0.16), new THREE.MeshStandardMaterial({ map: TEX.paint, roughness: 0.7 }), 24);
    crates.castShadow = true; crates.receiveShadow = true;
    crates.count = 0;
    g.add(crates);
    parts.crates = crates;
  }
  return { group: g, parts };
}

// Per-type animation. st: {rate, k, status, sunLocal (building-local), fill, charge, selling, t, dt, working}
const tmpV = new THREE.Vector3();
const tmpM = new THREE.Matrix4();
const tmpC = new THREE.Color();
export function animateBuilding(type, inst, st) {
  const p = inst.parts, t = st.t, dt = st.dt, w = st.working ? Math.min(1, st.k ?? 1) : 0;
  inst.spin = (inst.spin || 0) + dt * w;
  switch (type) {
    case 'solar': {
      if (st.sunLocal && p.yaw) {
        const s = st.sunLocal;
        const targetYaw = Math.atan2(-s.z, s.x);
        const elev = Math.atan2(s.y, Math.hypot(s.x, s.z));
        const tilt = st.night ? 0 : Math.max(0, Math.min(1.3, Math.PI / 2 - elev));
        p.yaw.rotation.y += angleLerp(p.yaw.rotation.y, st.night ? p.yaw.rotation.y : targetYaw, Math.min(1, dt * 0.8));
        p.tilt.rotation.z += (tilt * -1 - p.tilt.rotation.z) * Math.min(1, dt * 0.8);
      }
      break;
    }
    case 'battery': if (p.bar) p.bar.scale.x = 0.54 * Math.max(0.02, st.fill || 0); break;
    case 'drill': case 'magdrill':
      if (p.shaft) p.shaft.rotation.y += dt * 9 * w;
      if (p.head) p.head.position.y = 0.9 + Math.sin(t * 2.4) * 0.06 * w;
      if (p.beacon) p.beacon.rotation.y += dt * 5 * w;
      break;
    case 'gaswell': {
      inst.phase = (inst.phase || 0) + dt * 2.2 * w;
      if (p.beam) p.beam.rotation.z = Math.sin(inst.phase) * 0.28;
      if (p.crank) p.crank.rotation.z = inst.phase;
      if (p.flame) { const f = w > 0 ? 0.8 + Math.sin(t * 23) * 0.15 + Math.sin(t * 7.3) * 0.1 : 0.0001; p.flame.scale.set(f, f * (1 + Math.sin(t * 13) * 0.2), f); }
      break;
    }
    case 'refinery': case 'thermal':
      if (p.glow) p.glow.material.emissiveIntensity = 0.3 + 3 * w * (0.85 + Math.sin(t * 8) * 0.1 + Math.sin(t * 3.1) * 0.08);
      if (p.fan) p.fan.rotation.z += dt * 12 * w;
      break;
    case 'fab': {
      inst.phase = (inst.phase || 0) + dt * 2.4 * w;
      const ph = inst.phase;
      if (p.arm) p.arm.rotation.y = Math.sin(ph * 0.7) * 1.4;
      if (p.arm1) p.arm1.rotation.z = -0.4 + Math.sin(ph) * 0.35;
      if (p.arm2) p.arm2.rotation.z = 1.2 + Math.sin(ph * 1.3) * 0.5;
      if (p.press) p.press.position.y = 0.42 + Math.abs(Math.sin(ph * 1.6)) * 0.12;
      break;
    }
    case 'refueler': if (p.gauge) p.gauge.rotation.z = -1 + w * 1.6 + Math.sin(t * 9) * 0.05 * w; break;
    case 'warehouse': {
      if (p.crane) p.crane.position.x = Math.sin(t * 0.5) * 0.35;
      updateCrates(p.crates, st.goods || {}, st.cap || 1);
      break;
    }
    case 'reservoir': if (p.level) p.level.scale.y = 0.48 * Math.max(0.02, st.fill || 0); break;
    case 'exporter': case 'freight': {
      if (!p.capsule) break;
      const r = p.capsule.userData.rail;
      inst.shot = (inst.shot ?? 1) + dt * (st.selling ? 0.8 : 0);
      if (!st.selling && inst.shot >= 1) inst.shot = 1;
      const f = inst.shot % 1;
      const along = f < 0.6 ? f / 0.6 * 0.85 : 0.85 + (f - 0.6) * 30;
      const ca = Math.cos(r.angle), sa = Math.sin(r.angle);
      p.capsule.position.set(r.origin[0] + ca * along, r.origin[1] + sa * along, r.origin[2]);
      p.capsule.rotation.z = r.angle;
      p.capsule.visible = f < 0.75 || !st.selling;
      if (st.selling && inst.lastF !== undefined && inst.lastF < 0.6 && f >= 0.6) inst.fired = true;
      inst.lastF = f;
      break;
    }
    case 'lab':
      if (p.dish) p.dish.rotation.y += dt * 0.8 * w;
      if (p.blink) p.blink.material.emissiveIntensity = w > 0 ? ((t * 2) % 1 < 0.5 ? 3 : 0.2) : 0.1;
      break;
    case 'observatory':
      if (p.dome) p.dome.rotation.y += dt * 0.25 * w;
      if (p.scope) p.scope.rotation.z = Math.sin(t * 0.3) * 0.15 * w;
      break;
    case 'mill': {
      const printing = st.printing;
      if (p.crane) p.crane.position.x = printing ? Math.sin(t * 0.9) * 0.45 : p.crane.position.x * 0.98;
      if (p.hook) p.hook.position.y = printing ? -0.05 - Math.abs(Math.sin(t * 1.7)) * 0.2 : -0.05;
      if (p.part) { p.part.visible = !!printing; p.part.scale.y = printing ? Math.max(0.05, (st.progress || 0)) : 0.01; }
      break;
    }
    case 'launchpad': {
      const tgt = st.armOpen ? -1.2 : 0;
      if (p.arm) p.arm.rotation.y += (tgt - p.arm.rotation.y) * Math.min(1, dt * 2);
      if (p.arm2) p.arm2.rotation.y += (tgt - p.arm2.rotation.y) * Math.min(1, dt * 1.6);
      break;
    }
    case 'launcher': {
      const go = st.flying && st.count > 0.55;
      if (p.stage1) { p.stage1.visible = !st.linked && !go0(st) && st.kit > 0.02; p.stage2.visible = p.stage1.visible && st.kit > 0.45; p.stage3.visible = p.stage1.visible && st.kit > 0.9; }
      if (p.dish) { p.dish.visible = !!st.linked; p.dish.rotation.y += dt * 0.3; }
      if (p.glow) p.glow.material.emissiveIntensity = st.beam > 0 ? 2.5 + Math.sin(t * 8) * 0.6 : 0.5;
      const tgt = st.linked || go ? 1.5 : 0;
      if (p.armL) { p.armL.rotation.y += (tgt - p.armL.rotation.y) * Math.min(1, dt * 1.8); p.armR.rotation.y = -p.armL.rotation.y; }
      break;
    }
    case 'pad': {
      for (let i = 0; i < 6; i++) { const m = p['edge' + i]; if (m) m.material.emissiveIntensity = ((t * 1.5 + i / 6) % 1) < 0.3 ? 3 : 0.4; }
      break;
    }
    case 'hub': if (p.antenna) p.antenna.rotation.y += dt * 0.4; break;
    case 'fusion':
      if (p.ring) p.ring.rotation.y += dt * 3 * w;
      if (p.plasma) p.plasma.material.emissiveIntensity = 0.4 + 3.2 * w * (0.9 + Math.sin(t * 17) * 0.1);
      break;
  }
  if (p.lamp) {
    const c = STATUS_COLORS[st.tone || 'ok'];
    p.lamp.material.emissive.set(c);
    p.lamp.material.color.set(c);
    p.lamp.material.emissiveIntensity = st.tone === 'bad' ? (Math.sin(t * 6) > 0 ? 2.6 : 0.4) : 2;
  }
}
const go0 = st => !!st.flying; // the flying rocket is drawn by the station view
export const STATUS_COLORS = { ok: '#45ff8a', warn: '#ffc23d', bad: '#ff4a3a', info: '#5ab8ff', off: '#777777' };

function angleLerp(a, b, k) { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d * k; }

function updateCrates(mesh, goods, cap) {
  if (!mesh) return;
  const total = Object.values(goods).reduce((s, v) => s + v, 0);
  const n = Math.min(24, Math.ceil(total / Math.max(1, cap) * 24));
  if (mesh.userData.n === n && mesh.userData.sig === Object.keys(goods).join()) return;
  mesh.userData.n = n; mesh.userData.sig = Object.keys(goods).join();
  const list = [];
  const entries = Object.entries(goods).filter(([, v]) => v > 0.5);
  for (const [r, v] of entries) for (let i = 0; i < Math.max(1, Math.round(v / Math.max(1, total) * n)); i++) list.push(r);
  for (let i = 0; i < n; i++) {
    const layer = Math.floor(i / 12), j = i % 12;
    const x = -0.36 + (j % 4) * 0.2, z = -0.26 + Math.floor(j / 4) * 0.22;
    tmpM.makeTranslation(x + (layer ? 0.05 : 0), 0.24 + layer * 0.17, z);
    mesh.setMatrixAt(i, tmpM);
    tmpC.set(RES[list[i] || entries[0]?.[0] || 'metal'].color);
    mesh.setColorAt(i, tmpC);
  }
  mesh.count = n;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
}

// Ghost (placement preview) for a type.
export function ghostFor(type) {
  const g = buildingTemplate(type).clone(true);
  g.traverse(o => { if (o.isInstancedMesh) { o.visible = false; return; } if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; if (!(o.material.userData && o.material.userData.port)) { o.material = MAT.ghostOk; o.userData.ghostBody = true; } } });
  return g;
}

// ---------- Rockets ----------
export const ROCKET_R = 0.22;
const flameMat = new THREE.ShaderMaterial({
  uniforms: { time: { value: 0 } },
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
  fragmentShader: `uniform float time; varying vec2 vUv;
    float h(float n){ return fract(sin(n)*43758.5453); }
    void main(){
      float y = vUv.y; // 1 at nozzle, 0 at tail
      float flick = 0.85 + 0.15 * sin(time*40.0 + y*20.0) + 0.1*h(floor(time*30.0));
      vec3 core = vec3(1.0, 0.95, 0.8);
      vec3 mid = vec3(1.0, 0.55, 0.18);
      vec3 tail = vec3(0.6, 0.2, 0.5);
      vec3 c = mix(tail, mix(mid, core, smoothstep(0.6,1.0,y)), smoothstep(0.0,0.7,y));
      float edge = 1.0 - abs(vUv.x - 0.5) * 2.0;
      float a = pow(max(y, 0.0), 1.4) * flick * smoothstep(0.0, 0.25, edge + 0.2);
      gl_FragColor = vec4(c * a * 1.6, a);
    }`,
});
export function flameTime(t) { flameMat.uniforms.time.value = t; }

const flameGeo = () => cached('flameGeo', () => { const g = new THREE.ConeGeometry(0.08, 0.8, 12, 1, true); g.translate(0, -0.4, 0); return g; });
export function buildStationRocket() {
  const b = new B(), boosters = [];
  stationStack(b, [undefined, undefined, undefined]);
  mergeStatic(b.root);
  for (let i = 0; i < 4; i++) { const g = b.group('booster'); stationBooster(b, g, i); boosters.push(g); }
  const flames = new THREE.Group();
  for (const [x, z, s] of [[0, 0, 2.6], [0.38, 0, 1.3], [-0.38, 0, 1.3], [0, 0.38, 1.3], [0, -0.38, 1.3]]) { const f = new THREE.Mesh(flameGeo(), flameMat); f.position.set(x, 0.05, z); f.scale.set(s, s * 0.8, s); flames.add(f); }
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffb060', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(2, 2, 1); glow.position.y = -0.2; flames.add(glow);
  flames.visible = false;
  b.root.add(flames);
  return { group: b.root, flames, boosters };
}

export function buildRocket(modules) {
  const b = new B();
  const root = b.root;
  let y = 0;
  const engines = modules.filter(m => MODULES[m].kind === 'engine');
  const others = modules.filter(m => MODULES[m].kind !== 'engine');
  const ne = Math.max(1, engines.length);
  const nozzles = [];
  // Engine section
  const eh = 0.32;
  const eng = engines[0] || 'kestrel';
  const engMat = eng === 'annihilator' ? MAT.cream : eng === 'torch' ? MAT.navy : eng === 'hammer' ? MAT.iron : MAT.rust;
  b.cyl(ROCKET_R * 0.95, ROCKET_R * 0.8, eh * 0.6, engMat, 0, 0.2 + eh * 0.3, 0, { parent: root, seg: 16 });
  for (let i = 0; i < ne; i++) {
    const a = (i / ne) * Math.PI * 2;
    const off = ne > 1 ? 0.11 : 0;
    const x = Math.cos(a) * off, z = Math.sin(a) * off;
    const pts = [];
    for (let k = 0; k <= 8; k++) { const f = k / 8; pts.push(new THREE.Vector2(0.045 + 0.07 * f * f * (eng === 'torch' ? 1.2 : eng === 'annihilator' ? 1.45 : 1), (1 - f) * 0.2)); }
    const bell = b.mesh(cached('bell' + eng, () => new THREE.LatheGeometry(pts, 16)), eng === 'torch' ? MAT.copper : eng === 'annihilator' ? MAT.brass : MAT.steel, x, 0.02, z, { parent: root });
    if (eng === 'annihilator') b.sph(0.05, MAT.plasma, x, 0.16, z, { parent: root, shadow: false });
    bell.material = bell.material;
    nozzles.push(new THREE.Vector3(x, 0.02, z));
  }
  // fins
  for (let i = 0; i < 4; i++) {
    const a = i / 4 * Math.PI * 2 + Math.PI / 4;
    b.box(0.02, 0.32, 0.16, MAT.rust, Math.cos(a) * (ROCKET_R + 0.05), 0.3, Math.sin(a) * (ROCKET_R + 0.05), { parent: root, ry: -a + Math.PI / 2 });
  }
  y = 0.2 + eh * 0.6;
  for (const m of others) {
    const md = MODULES[m];
    if (md.kind === 'tank') {
      const h = m === 'bigtank' ? 0.5 : 0.3;
      const r = m === 'bigtank' ? ROCKET_R * 1.06 : ROCKET_R;
      b.cyl(r, r, h, MAT.bands, 0, y + h / 2, 0, { parent: root, seg: 18 });
      b.tor(r, 0.012, MAT.iron, 0, y + 0.01, 0, { parent: root, rx: Math.PI / 2, seg: 24 });
      y += h;
    } else if (md.kind === 'cargo') {
      const big = m === 'bay';
      const h = big ? 0.42 : 0.28, r = big ? ROCKET_R * 1.2 : ROCKET_R * 1.02;
      b.cyl(r, r, h, MAT.cream, 0, y + h / 2, 0, { parent: root, seg: 8 });
      for (let i = 0; i < 4; i++) { const a = i / 4 * Math.PI * 2; b.box(0.13, h * 0.7, 0.02, MAT.teal, Math.cos(a) * r * 0.93, y + h / 2, Math.sin(a) * r * 0.93, { parent: root, ry: -a + Math.PI / 2 }); }
      b.box(r * 1.5, 0.02, r * 1.5, MAT.hazard, 0, y + h - 0.01, 0, { parent: root, ry: Math.PI / 8 });
      y += h;
    } else if (md.kind === 'colony') {
      const h = 0.42, r = ROCKET_R * 1.25;
      b.cyl(r * 0.9, r, h * 0.7, MAT.teal, 0, y + h * 0.35, 0, { parent: root, seg: 18 });
      b.sph(r * 0.9, MAT.cream, 0, y + h * 0.7, 0, { parent: root, half: true, ws: 18 });
      b.box(0.5, 0.015, 0.14, MAT.solar, 0, y + h * 0.45, 0, { parent: root });
      b.box(0.18, 0.05, 0.02, MAT.windows, 0, y + h * 0.4, r * 0.98, { parent: root });
      y += h;
    }
  }
  // cockpit / nose
  b.cyl(ROCKET_R * 0.85, ROCKET_R, 0.14, MAT.cream, 0, y + 0.07, 0, { parent: root, seg: 18 });
  b.box(0.16, 0.05, 0.02, MAT.windows, 0, y + 0.08, ROCKET_R * 0.94, { parent: root });
  b.cone(ROCKET_R * 0.85, 0.32, MAT.rust, 0, y + 0.14 + 0.16, 0, { parent: root, seg: 18 });
  b.sph(0.02, MAT.lampRed, 0, y + 0.47, 0, { parent: root, shadow: false });
  y += 0.47;
  mergeStatic(root);
  // Flames (separate, toggled)
  const flames = new THREE.Group();
  flames.name = 'flames';
  const fgeo = flameGeo();
  for (const n of nozzles) {
    const f = new THREE.Mesh(fgeo, flameMat);
    f.position.copy(n);
    f.rotation.x = Math.PI;
    f.position.y = n.y + 0.02;
    f.rotation.x = 0;
    flames.add(f);
  }
  flames.visible = false;
  root.add(flames);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: TEX.glow, color: '#ffb060', blending: THREE.AdditiveBlending, depthWrite: false, transparent: true }));
  glow.scale.set(0.9, 0.9, 1);
  glow.position.set(0, -0.15, 0);
  flames.add(glow);
  return { group: root, height: y, flames, nozzles };
}
