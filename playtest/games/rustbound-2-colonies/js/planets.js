// Planet meshes, surface features, sky, sun and the gas giant Brontes.
import * as THREE from '../vendor/three.min.js';
import { WORLDS, BUILDINGS, GAS_GIANT, SUN_RADIUS, planetPos, worldPosAt } from './data.js';
import { terrainOf, tangentFrame, norm, dot, angleBetween } from './terrain.js';
import { fbm, mulberry32 } from './noise.js';
import { MAT, canvasTex } from './materials.js';
import { mergeStatic } from './models.js';

const PTEX = {};
function planetTextures() {
  if (PTEX.blotch) return;
  PTEX.blotch = canvasTex(128, 128, (g, w, h) => {
    const r = mulberry32(21);
    for (let i = 0; i < 26; i++) {
      const a = r() * Math.PI * 2, d = r() * 34, x = 64 + Math.cos(a) * d, y = 64 + Math.sin(a) * d, s = 14 + r() * 26;
      const gr = g.createRadialGradient(x, y, 0, x, y, s);
      gr.addColorStop(0, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    }
  });
  PTEX.ring = canvasTex(256, 16, (g, w, h) => {
    g.clearRect(0, 0, w, h);
    for (let x = 0; x < w; x += 16) { g.fillStyle = 'rgba(255,255,255,0.95)'; g.fillRect(x, 3, 10, h - 6); }
  });
  PTEX.solidRing = canvasTex(64, 16, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  PTEX.beam = canvasTex(16, 128, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, 0, h);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0.9)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  PTEX.bands = canvasTex(64, 512, (g, w, h) => {
    const r = mulberry32(77);
    const cols = ['#e8d2b0', '#d9b48a', '#c98f62', '#b56f4c', '#efe0c4', '#d4a070', '#a85f44', '#e6c79c'];
    let y = 0;
    while (y < h) { const bh = 6 + r() * 30; g.fillStyle = cols[Math.floor(r() * cols.length)]; g.fillRect(0, y, w, bh + 1); y += bh; }
    for (let i = 0; i < 400; i++) { g.fillStyle = `rgba(255,255,255,${r() * 0.08})`; g.fillRect(r() * w, r() * h, 8 + r() * 30, 1 + r() * 2); }
    g.fillStyle = 'rgba(160,70,50,0.7)'; g.beginPath(); g.ellipse(36, 320, 12, 7, 0, 0, 7); g.fill();
  }, { linear: false });
  PTEX.bands.wrapS = THREE.RepeatWrapping;
}

// A disc that hugs the terrain around dir.
export function surfaceDisc(terrain, dir, radius, lift = 0.03, rings = 6, segs = 32) {
  const { east, north } = tangentFrame(dir);
  const pos = [], uv = [], idx = [];
  const R = terrain.R;
  const pt = (ox, oy) => {
    const d = norm([dir[0] + (east[0] * ox + north[0] * oy) / R, dir[1] + (east[1] * ox + north[1] * oy) / R, dir[2] + (east[2] * ox + north[2] * oy) / R]);
    return terrain.surfacePoint(d, lift);
  };
  pos.push(...pt(0, 0)); uv.push(0.5, 0.5);
  for (let ri = 1; ri <= rings; ri++) for (let si = 0; si < segs; si++) {
    const a = (si / segs) * Math.PI * 2, f = ri / rings;
    pos.push(...pt(Math.cos(a) * radius * f, Math.sin(a) * radius * f));
    uv.push(0.5 + 0.5 * Math.cos(a) * f, 0.5 + 0.5 * Math.sin(a) * f);
  }
  for (let si = 0; si < segs; si++) idx.push(0, 1 + si, 1 + ((si + 1) % segs));
  for (let ri = 1; ri < rings; ri++) for (let si = 0; si < segs; si++) {
    const a = 1 + (ri - 1) * segs + si, b = 1 + (ri - 1) * segs + ((si + 1) % segs);
    const c = a + segs, d = b + segs;
    idx.push(a, c, d, a, d, b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// An annulus that hugs the terrain.
export function surfaceRing(terrain, dir, r0, r1, lift = 0.04, segs = 48) {
  const { east, north } = tangentFrame(dir);
  const R = terrain.R;
  const pos = [], uv = [], idx = [];
  for (let si = 0; si <= segs; si++) {
    const a = (si / segs) * Math.PI * 2;
    for (const [k, r] of [[0, r0], [1, r1]]) {
      const ox = Math.cos(a) * r, oy = Math.sin(a) * r;
      const d = norm([dir[0] + (east[0] * ox + north[0] * oy) / R, dir[1] + (east[1] * ox + north[1] * oy) / R, dir[2] + (east[2] * ox + north[2] * oy) / R]);
      pos.push(...terrain.surfacePoint(d, lift));
      uv.push((si / segs) * Math.max(1, Math.round(r1 * 6)), k);
    }
  }
  for (let si = 0; si < segs; si++) { const a = si * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

export function decalMaterial(color, tex, opacity = 0.8, additive = false) {
  return new THREE.MeshBasicMaterial({
    color, map: tex, transparent: true, opacity, depthWrite: false,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
  });
}

const SURFACE_NOISE = `
float hash3(vec3 p){ p = fract(p*0.3183099 + 0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vnoise(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(hash3(i+vec3(0,0,0)),hash3(i+vec3(1,0,0)),f.x), mix(hash3(i+vec3(0,1,0)),hash3(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash3(i+vec3(0,0,1)),hash3(i+vec3(1,0,1)),f.x), mix(hash3(i+vec3(0,1,1)),hash3(i+vec3(1,1,1)),f.x),f.y),f.z); }
`;

function makeSurfaceMaterial(style, uTime) {
  const mat = new THREE.MeshStandardMaterial({
    vertexColors: true,
    roughness: style === 'icy' ? 0.55 : style === 'crystal' ? 0.6 : style === 'asteroid' ? 0.8 : 0.93,
    metalness: style === 'asteroid' ? 0.25 : style === 'crystal' ? 0.12 : 0.02,
    envMapIntensity: style === 'icy' ? 0.8 : style === 'crystal' ? 0.7 : 0.35,
  });
  mat.onBeforeCompile = sh => {
    sh.uniforms.uTime = uTime;
    sh.vertexShader = 'attribute float aGlow;\nvarying float vGlow;\nvarying vec3 vLocal;\n' +
      sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGlow = aGlow;\nvLocal = position;');
    sh.fragmentShader = 'uniform float uTime;\nvarying float vGlow;\nvarying vec3 vLocal;\n' + SURFACE_NOISE +
      sh.fragmentShader
        .replace('#include <color_fragment>', `#include <color_fragment>
          float gn = vnoise(vLocal*7.0)*0.55 + vnoise(vLocal*19.0)*0.3 + vnoise(vLocal*47.0)*0.15;
          diffuseColor.rgb *= 0.82 + 0.36*gn;`)
        .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
          float flick = 0.75 + 0.25*sin(uTime*1.7 + vLocal.x*3.0 + vLocal.z*2.0) * vnoise(vLocal*3.0 + uTime*0.2);
          totalEmissiveRadiance += vec3(1.0,0.38,0.08) * vGlow * vGlow * 2.4 * flick;`);
  };
  return mat;
}

function atmosphereMaterial(color, strength) {
  return new THREE.ShaderMaterial({
    uniforms: { uColor: { value: new THREE.Color(color) }, uSun: { value: new THREE.Vector3(1, 0, 0) }, uStrength: { value: strength } },
    vertexShader: `varying vec3 vN; varying vec3 vW;
      void main(){ vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: `uniform vec3 uColor; uniform vec3 uSun; uniform float uStrength; varying vec3 vN; varying vec3 vW;
      void main(){ vec3 v = normalize(cameraPosition - vW); float f = 1.0 - clamp(dot(v, vN), 0.0, 1.0);
        float rim = pow(f, 2.6); float sun = smoothstep(-0.35, 0.6, dot(vN, uSun));
        gl_FragColor = vec4(uColor * rim * uStrength * (0.15 + 1.6*sun), 1.0); }`,
    transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.FrontSide,
  });
}

// ---------- Planet ----------
export class PlanetVisual {
  constructor(id) {
    planetTextures();
    this.id = id;
    this.def = WORLDS[id];
    this.t = terrainOf(id);
    this.group = new THREE.Group();
    this.group.name = 'world:' + id;
    this.group.position.set(...worldPosAt(id, 0));
    this.uTime = { value: 0 };
    this.features = {};
    this.sites = [];
    this.emitters = [];
    this.built = false;
  }

  build() {
    if (this.built) return;
    this.built = true;
    const N = this.def.radius >= 9 ? 128 : this.def.radius >= 7 ? 112 : 84;
    this.surface = new THREE.Mesh(this.buildGeometry(N), makeSurfaceMaterial(this.def.style, this.uTime));
    this.surface.receiveShadow = true;
    this.surface.name = 'surface';
    this.group.add(this.surface);
    if (this.def.atmosphere) {
      this.atmo = new THREE.Mesh(new THREE.SphereGeometry(this.def.radius * 1.16, 48, 32), atmosphereMaterial(this.def.atmosphere, this.def.atmoStrength));
      this.atmo.renderOrder = 2;
      this.group.add(this.atmo);
    }
    this.buildFeatures();
  }

  buildGeometry(N) {
    const t = this.t, def = this.def, P = def.palette;
    const faces = [
      [[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
      [[0, 1, 0], [0, 0, 1], [1, 0, 0]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
      [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]],
    ];
    const vpf = (N + 1) * (N + 1);
    const count = vpf * 6;
    const pos = new Float32Array(count * 3), dirs = new Float32Array(count * 3), glow = new Float32Array(count);
    const idx = [];
    const edge = [];
    let v = 0;
    for (let f = 0; f < 6; f++) {
      const [n, u, w] = faces[f];
      for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
        const a = Math.tan((-1 + 2 * i / N) * Math.PI / 4), b = Math.tan((-1 + 2 * j / N) * Math.PI / 4);
        const d = norm([n[0] + u[0] * a + w[0] * b, n[1] + u[1] * a + w[1] * b, n[2] + u[2] * a + w[2] * b]);
        const r = t.radiusAt(d);
        pos[v * 3] = d[0] * r; pos[v * 3 + 1] = d[1] * r; pos[v * 3 + 2] = d[2] * r;
        dirs[v * 3] = d[0]; dirs[v * 3 + 1] = d[1]; dirs[v * 3 + 2] = d[2];
        if (i === 0 || j === 0 || i === N || j === N) edge.push(v);
        v++;
      }
      const o = f * vpf;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const a = o + j * (N + 1) + i, b = a + 1, c = a + N + 2, d = a + N + 1;
        idx.push(a, b, c, a, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // Weld normals across cube-face seams.
    const nor = g.attributes.normal.array;
    const map = new Map();
    for (const e of edge) {
      const k = Math.round(dirs[e * 3] * 1e5) + ',' + Math.round(dirs[e * 3 + 1] * 1e5) + ',' + Math.round(dirs[e * 3 + 2] * 1e5);
      let l = map.get(k); if (!l) { l = []; map.set(k, l); } l.push(e);
    }
    for (const l of map.values()) {
      if (l.length < 2) continue;
      let x = 0, y = 0, z = 0;
      for (const e of l) { x += nor[e * 3]; y += nor[e * 3 + 1]; z += nor[e * 3 + 2]; }
      const m = Math.hypot(x, y, z) || 1;
      for (const e of l) { nor[e * 3] = x / m; nor[e * 3 + 1] = y / m; nor[e * 3 + 2] = z / m; }
    }
    // Colors.
    const C = k => new THREE.Color(P[k]);
    const low = C('low'), mid = C('mid'), high = C('high'), peak = C('peak'), crater = C('crater'), slopeC = C('slope'), dust = C('dust');
    const deep = new THREE.Color(def.style === 'icy' ? '#1e3f66' : '#000000');
    const lava = new THREE.Color('#ff5a14'), crust = new THREE.Color('#3a1a12'), vein = new THREE.Color(P.vein || '#36d8c6');
    const col = new Float32Array(count * 3);
    const c = new THREE.Color(), tmp = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const d = [dirs[i * 3], dirs[i * 3 + 1], dirs[i * 3 + 2]];
      const r = Math.hypot(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]);
      const h = r - t.baseShape(d);
      if (h < -0.05) c.copy(low).lerp(mid, Math.max(0, (h + 0.45) / 0.4));
      else if (h < 0.2) c.copy(mid).lerp(high, (h + 0.05) / 0.25);
      else c.copy(high).lerp(peak, Math.min(1, (h - 0.2) / 0.25));
      const dn = fbm(t.n3, d[0] * 3.1, d[1] * 3.1, d[2] * 3.1, 3);
      c.lerp(dust, Math.max(0, Math.min(1, (dn - 0.05) * 2.2)) * 0.55);
      let cr = 0;
      for (const k of t.craters) {
        const cd = dot(d, k.dir);
        if (cd < 0.8) continue;
        const a = Math.acos(Math.min(1, cd)) / k.ar;
        if (a < 1) cr = Math.max(cr, (1 - a * a) * 0.8);
        else if (a < 1.3) cr = Math.max(cr, -0.3 * (1 - Math.abs(a - 1.12) / 0.18));
      }
      if (cr > 0) c.lerp(crater, cr); else if (cr < 0) c.lerp(peak, -cr);
      const nx = nor[i * 3], ny = nor[i * 3 + 1], nz = nor[i * 3 + 2];
      const slope = 1 - (nx * d[0] + ny * d[1] + nz * d[2]);
      c.lerp(slopeC, Math.max(0, Math.min(1, (slope - 0.06) / 0.25)) * 0.8);
      if (def.style === 'icy') {
        const cv = t.crevasse(d);
        if (cv < 1) c.lerp(deep, (1 - cv) * 0.95);
      }
      if (def.style === 'crystal') {
        // Turquoise fractures run across the crust.
        const cv = t.crevasse(d);
        if (cv < 1) c.lerp(vein, (1 - cv) * 0.9);
      }
      if (def.style === 'volcanic') {
        const lv = t.lavaValue(d);
        if (lv < 1) { tmp.copy(crust).lerp(lava, Math.pow(1 - lv, 1.5)); c.lerp(tmp, Math.min(1, (1 - lv) * 1.6)); glow[i] = Math.pow(1 - lv, 1.2); }
      }
      const fw = t.flatWeight(d);
      if (fw.w > 0.2) c.multiplyScalar(1 + 0.05 * fw.w);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setAttribute('aGlow', new THREE.BufferAttribute(glow, 1));
    g.computeBoundingSphere();
    return g;
  }

  // Place a mesh on the surface at an offset (east, north) from dir.
  placeOn(group, mesh, dir, ox, oy, sink = 0, yaw = 0) {
    const t = this.t;
    const { east, north } = tangentFrame(dir);
    const d = norm([dir[0] + (east[0] * ox + north[0] * oy) / t.R, dir[1] + (east[1] * ox + north[1] * oy) / t.R, dir[2] + (east[2] * ox + north[2] * oy) / t.R]);
    const p = t.surfacePoint(d, -sink);
    mesh.position.set(p[0], p[1], p[2]);
    const up = new THREE.Vector3(d[0], d[1], d[2]);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), up);
    if (yaw) mesh.quaternion.multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), yaw));
    mesh.userData.static = true;
    mesh.castShadow = true; mesh.receiveShadow = true;
    group.add(mesh);
    return d;
  }

  buildFeatures() {
    const t = this.t;
    const rockGeos = [];
    for (let k = 0; k < 4; k++) {
      const g = new THREE.IcosahedronGeometry(0.16, 0).toNonIndexed();
      const r = mulberry32(this.def.seed + k * 13);
      const p = g.attributes.position;
      const jit = new Map();
      for (let i = 0; i < p.count; i++) {
        const key = p.getX(i).toFixed(3) + p.getY(i).toFixed(3) + p.getZ(i).toFixed(3);
        if (!jit.has(key)) jit.set(key, 0.75 + r() * 0.5);
        const s = jit.get(key);
        p.setXYZ(i, p.getX(i) * s, p.getY(i) * s * 0.8, p.getZ(i) * s);
      }
      g.computeVertexNormals();
      rockGeos.push(g);
    }
    const shardGeo = new THREE.OctahedronGeometry(0.1, 0); shardGeo.scale(0.7, 2.6, 0.7);
    const mats = {
      ore: new THREE.MeshStandardMaterial({ color: '#5aa89c', roughness: 0.6, metalness: 0.3, flatShading: true, emissive: '#1d4a44', emissiveIntensity: 0.25 }),
      oreDark: new THREE.MeshStandardMaterial({ color: '#3d6f68', roughness: 0.75, metalness: 0.2, flatShading: true }),
      crystal: new THREE.MeshStandardMaterial({ color: '#c6a2ff', roughness: 0.15, metalness: 0.1, flatShading: true, emissive: '#7b4ad8', emissiveIntensity: 0.7 }),
      magmite: new THREE.MeshStandardMaterial({ color: '#ffb067', roughness: 0.3, flatShading: true, emissive: '#ff5a10', emissiveIntensity: 1.6 }),
      gasMound: new THREE.MeshStandardMaterial({ color: '#6e2f33', roughness: 0.85, flatShading: true }),
      gasGlow: new THREE.MeshStandardMaterial({ color: '#ff9db0', emissive: '#e8456a', emissiveIntensity: 1.4 }),
      rock: new THREE.MeshStandardMaterial({ color: this.def.palette.slope, roughness: 0.9, flatShading: true }),
    };
    this.featureMats = mats;
    const rngFor = f => mulberry32(this.def.seed * 7 + parseInt(f.fid.split(':')[1], 10) * 101);
    for (const f of t.features) {
      if (f.type === 'flat') continue;
      const g = new THREE.Group();
      g.name = 'feature:' + f.fid;
      const r = rngFor(f);
      const entry = { f, group: g, beacon: null };
      if (f.type === 'vent') {
        const decal = new THREE.Mesh(surfaceDisc(t, f.dir, f.radius * 0.9, 0.025, 5, 32), decalMaterial('#ff8a3a', PTEX.blotch, 0.85, true));
        decal.renderOrder = 1;
        g.add(decal);
        const sub = new THREE.Group();
        for (let k = 0; k < 6; k++) {
          const a = (k / 6) * Math.PI * 2 + r(), d = 0.25 + r() * 0.2;
          const m = new THREE.Mesh(rockGeos[k % 4], mats.rock);
          m.scale.set(1.2, 1.4, 1.2);
          this.placeOn(sub, m, f.dir, Math.cos(a) * d, Math.sin(a) * d, 0.03, r() * 6);
        }
        mergeStatic(sub);
        g.add(sub);
        this.emitters.push({ kind: 'steam', fid: f.fid, local: new THREE.Vector3(...t.surfacePoint(f.dir, 0.1)), normal: new THREE.Vector3(...f.dir) });
      } else if (f.type === 'anomaly') {
        this.buildAnomaly(g, f, r, rockGeos, mats);
        const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 3.2, 12, 1, true),
          new THREE.MeshBasicMaterial({ color: '#ffd36a', map: PTEX.beam, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
        const p = t.surfacePoint(f.dir, 1.6);
        beam.position.set(...p);
        beam.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...f.dir));
        g.add(beam);
        entry.beacon = beam;
      } else if (f.type === 'site') {
        const ring = new THREE.Mesh(surfaceRing(t, f.dir, 1.2, 1.36, 0.05, 64), decalMaterial('#ffe08a', PTEX.ring, 0.85, true));
        ring.renderOrder = 1;
        g.add(ring);
        const pole = new THREE.Group();
        const m1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.7, 6), MAT.iron); m1.position.y = 0.35; pole.add(m1);
        const fl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.13, 0.01), MAT.mustard); fl.position.set(0.11, 0.62, 0); pole.add(fl);
        pole.traverse(o => { if (o.isMesh) o.userData.static = true; });
        this.placeOn(g, pole, f.dir, 0, 0, 0);
        entry.ring = ring;
        this.sites.push(entry);
      }
      g.visible = !f.hidden && f.type !== 'site';
      this.group.add(g);
      this.features[f.fid] = entry;
    }
    this.buildMinerals(rockGeos, shardGeo, mats);
  }

  // Small outcrops all over the ground show what the world holds. More of a material means more of its outcrops.
  buildMinerals(rockGeos, shardGeo, mats) {
    const t = this.t, r = mulberry32(this.def.seed * 3 + 5), yields = Object.entries(this.def.resources);
    const total = yields.reduce((s, [, n]) => s + n, 0);
    const mound = new THREE.CylinderGeometry(0.05, 0.17, 0.12, 7); mound.translate(0, 0.04, 0);
    const glow = new THREE.CylinderGeometry(0.045, 0.045, 0.01, 10); glow.translate(0, 0.101, 0);
    const shard = shardGeo.clone(); shard.translate(0, 0.12, 0);
    const kinds = {
      ore: [[rockGeos[0], mats.ore, 3], [rockGeos[1], mats.oreDark, 2]], crystal: [[shard, mats.crystal, 4]],
      magmite: [[shard, mats.magmite, 4]], gas: [[mound, mats.gasMound, 1], [glow, mats.gasGlow, 1]],
    };
    const spots = {};
    const keepOut = t.features.filter(f => f.type === 'vent' || f.type === 'anomaly');
    const n = Math.round(4 * Math.PI * t.R * t.R * 0.3);
    for (let i = 0; i < n; i++) {
      const u = r() * 2 - 1, a = r() * Math.PI * 2, h = Math.sqrt(1 - u * u);
      const d = [h * Math.cos(a), u, h * Math.sin(a)];
      let k = r() * total, res = yields[0][0];
      for (const [id, y] of yields) { res = id; if ((k -= y) < 0) break; }
      if (t.blockedAt(d) || keepOut.some(f => angleBetween(f.dir, d) * t.R < 1)) continue;
      (spots[res] ||= []).push(d);
    }
    this.minerals = [];
    const up = new THREE.Vector3(0, 1, 0), v = new THREE.Vector3(), q = new THREE.Quaternion(), tilt = new THREE.Quaternion(), e = new THREE.Euler();
    for (const [res, dirs] of Object.entries(spots)) for (const [geo, mat, per] of kinds[res]) {
      const mesh = new THREE.InstancedMesh(geo, mat, dirs.length * per);
      const items = [];
      for (const dir of dirs) {
        const { east, north } = tangentFrame(dir);
        for (let j = 0; j < per; j++) {
          const spread = res === 'gas' ? 0 : 0.2 / t.R, ox = (r() - 0.5) * 2 * spread, oy = (r() - 0.5) * 2 * spread;
          const d = norm([dir[0] + east[0] * ox + north[0] * oy, dir[1] + east[1] * ox + north[1] * oy, dir[2] + east[2] * ox + north[2] * oy]);
          const lean = res === 'gas' ? 0 : res === 'ore' ? 6 : 0.9;
          q.setFromUnitVectors(up, v.set(...d)).multiply(tilt.setFromEuler(e.set((r() - 0.5) * lean, 0, (r() - 0.5) * lean)));
          const size = res === 'gas' ? 0.75 : res === 'ore' ? 0.35 + r() * 0.55 : 0.4 + r() * 0.5;
          const m = new THREE.Matrix4().compose(new THREE.Vector3(...t.surfacePoint(d, -0.01)), q, new THREE.Vector3(size, size, size));
          items.push({ dir: d, m });
          mesh.setMatrixAt(items.length - 1, m);
        }
      }
      mesh.receiveShadow = true;
      this.group.add(mesh);
      this.minerals.push({ mesh, items });
    }
  }
  // Outcrops make way for buildings and come back when the ground is free again.
  clearMinerals(buildings) {
    const none = new THREE.Matrix4().makeScale(0, 0, 0);
    const pads = buildings.map(b => ({ dir: b.dir, cos: Math.cos((BUILDINGS[b.type].radius + 0.2) / this.t.R) }));
    for (const { mesh, items } of this.minerals) {
      items.forEach((it, i) => mesh.setMatrixAt(i, pads.some(p => dot(p.dir, it.dir) > p.cos) ? none : it.m));
      mesh.instanceMatrix.needsUpdate = true;
    }
  }

  buildAnomaly(g, f, r, rockGeos, mats) {
    const sub = new THREE.Group();
    const at = (m, ox, oy, sink, yaw) => this.placeOn(sub, m, f.dir, ox, oy, sink, yaw);
    if (f.id === 'meteor' || f.id === 'geode') {
      const core = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), new THREE.MeshStandardMaterial({ color: '#3a3036', roughness: 0.8, flatShading: true }));
      at(core, 0, 0, 0.1, 0);
      const mat = f.id === 'meteor' ? mats.crystal : mats.magmite;
      for (let k = 0; k < 9; k++) {
        const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.09, 0), mat);
        s.scale.set(0.7, 2.4 + r() * 1.5, 0.7);
        const a = r() * Math.PI * 2;
        const grp = new THREE.Group();
        s.position.y = 0.2; s.rotation.set(Math.cos(a) * 0.9, 0, Math.sin(a) * 0.9);
        s.userData.static = true;
        grp.add(s);
        at(grp, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0, 0);
      }
      for (let k = 0; k < 6; k++) { const a = r() * 6.28, d = 0.5 + r() * 0.3; const m = new THREE.Mesh(rockGeos[k % 4], mats.rock); at(m, Math.cos(a) * d, Math.sin(a) * d, 0.04, r() * 6); }
    } else if (f.id === 'wreck' || f.id === 'probe') {
      const body = new THREE.Group();
      const big = f.id === 'wreck';
      const s = big ? 1 : 0.6;
      const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * s, 0.32 * s, 0.4 * s, 8), MAT.cream); c1.position.y = 0.25 * s; body.add(c1);
      const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.22 * s, 0.3 * s, 8), MAT.rust); c2.position.y = 0.6 * s; body.add(c2);
      for (let k = 0; k < 4; k++) {
        const a = k / 4 * Math.PI * 2;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45 * s, 5), MAT.iron);
        leg.position.set(Math.cos(a) * 0.3 * s, 0.12 * s, Math.sin(a) * 0.3 * s); leg.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5); body.add(leg);
      }
      const panel = new THREE.Mesh(new THREE.BoxGeometry(0.6 * s, 0.02, 0.25 * s), MAT.solar); panel.position.set(0.35 * s, 0.1, 0.1); panel.rotation.z = 0.5; body.add(panel);
      if (!big) { const dish = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 6, 0, Math.PI * 2, 0, 1.0), MAT.steel); dish.position.y = 0.6; dish.rotation.x = 0.8; body.add(dish); }
      body.rotation.z = 0.35; body.rotation.x = 0.2;
      body.traverse(o => { if (o.isMesh) o.userData.static = true; });
      const holder = new THREE.Group(); holder.add(body);
      at(holder, 0, 0, 0.08, r() * 6);
      for (let k = 0; k < 5; k++) { const a = r() * 6.28, d = 0.45 + r() * 0.3; const m = new THREE.Mesh(rockGeos[k % 4], mats.rock); m.scale.setScalar(0.6); at(m, Math.cos(a) * d, Math.sin(a) * d, 0.03, r() * 6); }
    } else if (f.id === 'microbes') {
      const mat = new THREE.MeshStandardMaterial({ color: '#b6fff6', emissive: '#28d8e0', emissiveIntensity: 1.4, roughness: 0.3 });
      for (let k = 0; k < 14; k++) {
        const a = r() * 6.28, d = Math.sqrt(r()) * 0.6;
        const m = new THREE.Mesh(new THREE.SphereGeometry(0.05 + r() * 0.07, 10, 8), mat);
        m.scale.y = 0.6;
        at(m, Math.cos(a) * d, Math.sin(a) * d, 0.02, 0);
      }
      const decal = new THREE.Mesh(surfaceDisc(this.t, f.dir, 0.8, 0.025, 4, 24), decalMaterial('#3fe0e8', PTEX.blotch, 0.8, true));
      g.add(decal);
    }
    mergeStatic(sub);
    g.add(sub);
  }

  // Show and hide features according to the sim state.
  sync(sim, opts = {}) {
    const w = sim.s.worlds[this.id];
    for (const e of Object.values(this.features)) {
      const f = e.f;
      if (f.type === 'site') { e.group.visible = w.discovered && !w.colony && (opts.showSites || opts.sitesAlways !== false); continue; }
      e.group.visible = !f.hidden || !!w.revealed[f.fid];
      if (e.beacon) e.beacon.visible = e.group.visible && !w.recovered[f.fid];
    }
  }

  update(t, sunWorld, realT) {
    this.group.rotation.y = this.t.spinAngle();
    this.uTime.value = realT;
    if (this.atmo) this.atmo.material.uniforms.uSun.value.copy(sunWorld);
    for (const e of Object.values(this.features)) {
      if (e.beacon && e.beacon.visible) e.beacon.material.opacity = 0.55 + 0.35 * Math.sin(realT * 2.4);
      if (e.ring) e.ring.material.opacity = 0.6 + 0.3 * Math.sin(realT * 2 + e.f.lat);
    }
  }
}

// ---------- Sky ----------
export function buildSky() {
  const group = new THREE.Group();
  const nebula = new THREE.Mesh(new THREE.SphereGeometry(4000, 48, 24), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; }',
    fragmentShader: SURFACE_NOISE + `varying vec3 vD;
      float fbm3(vec3 p){ float s = 0.0, a = 0.5; for(int i=0;i<5;i++){ s += a*vnoise(p); p *= 2.03; a *= 0.5; } return s; }
      void main(){
        vec3 d = normalize(vD);
        float n = fbm3(d*2.2 + vec3(3.1,1.7,0.4));
        float m = fbm3(d*4.5 + vec3(n*1.5));
        vec3 base = vec3(0.012,0.012,0.03);
        vec3 c1 = vec3(0.22,0.07,0.09)*smoothstep(0.45,0.85,n);
        vec3 c2 = vec3(0.05,0.08,0.17)*smoothstep(0.4,0.8,m);
        float band = exp(-pow(d.y*3.0 - 0.4*n, 2.0));
        vec3 c = base + (c1 + c2) * (0.4 + 0.9*band) + vec3(0.08,0.05,0.06)*band*m;
        gl_FragColor = vec4(c, 1.0);
      }`,
  }));
  nebula.renderOrder = -10;
  nebula.frustumCulled = false;
  group.add(nebula);
  const N = 3200, pos = new Float32Array(N * 3), col = new Float32Array(N * 3), size = new Float32Array(N);
  const r = mulberry32(99);
  for (let i = 0; i < N; i++) {
    const u = r() * 2 - 1, th = r() * Math.PI * 2, s = Math.sqrt(1 - u * u);
    const band = r() < 0.4 ? (r() - 0.5) * 0.5 : u;
    const y = band, k = Math.sqrt(1 - y * y);
    pos[i * 3] = Math.cos(th) * k * 3500; pos[i * 3 + 1] = y * 3500; pos[i * 3 + 2] = Math.sin(th) * k * 3500;
    const tint = r();
    const c = tint < 0.2 ? [1, 0.8, 0.65] : tint < 0.4 ? [0.75, 0.85, 1] : [1, 1, 1];
    const b = 0.4 + Math.pow(r(), 3) * 1.6;
    col[i * 3] = c[0] * b; col[i * 3 + 1] = c[1] * b; col[i * 3 + 2] = c[2] * b;
    size[i] = 1 + Math.pow(r(), 4) * 3.5;
    void s;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('size', new THREE.BufferAttribute(size, 1));
  const stars = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uScale: { value: 1 } },
    vertexShader: 'attribute float size; attribute vec3 color; varying vec3 vC; uniform float uScale; void main(){ vC = color; vec4 p = projectionMatrix * modelViewMatrix * vec4(position,1.0); gl_Position = p.xyww; gl_PointSize = size * uScale; }',
    fragmentShader: 'varying vec3 vC; void main(){ vec2 q = gl_PointCoord - 0.5; float d = dot(q,q); if (d > 0.25) discard; gl_FragColor = vec4(vC * (1.0 - d*4.0), 1.0); }',
    depthWrite: false,
  }));
  stars.frustumCulled = false;
  stars.renderOrder = -9;
  group.add(stars);
  group.userData.stars = stars;
  return group;
}

export function buildSun(glowTex) {
  const group = new THREE.Group();
  const core = new THREE.Mesh(new THREE.SphereGeometry(16, 48, 24), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4.6, 3.2) }));
  group.add(core);
  const glows = [];
  for (const [s, c, o] of [[120, '#ffcf8a', 0.9], [300, '#ff9a5a', 0.45], [700, '#ff7a4a', 0.18]]) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending }));
    sp.scale.set(s, s, 1);
    group.add(sp);
    glows.push(sp);
  }
  group.userData.glows = glows;
  group.scale.setScalar(SUN_RADIUS / 16);
  return group;
}

export function buildBrontes() {
  planetTextures();
  const g = new THREE.Group();
  g.position.set(...planetPos('brontes'));
  const mat = new THREE.MeshStandardMaterial({ map: PTEX.bands, roughness: 0.85, metalness: 0 });
  const m = new THREE.Mesh(new THREE.SphereGeometry(GAS_GIANT.radius, 96, 64), mat);
  m.rotation.z = 0.12;
  g.add(m);
  const atmo = new THREE.Mesh(new THREE.SphereGeometry(GAS_GIANT.radius * 1.06, 64, 32), atmosphereMaterial('#ffc89a', 0.5));
  g.add(atmo);
  g.userData.body = m;
  g.userData.atmo = atmo;
  return g;
}
