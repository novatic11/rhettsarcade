// Turns the short model recipes from data.js into low-poly geometry, and photographs them for the menus.
import * as T from '../vendor/three.js';

export const INK = {W: '#f6eee0', D: '#4a4264', M: '#a3adc8', G: '#ffc540', R: '#ff5f4a', B: '#4cc0ff', E: '#5fdc7c', P: '#a874f5', K: '#292240', O: '#ff9233', N: '#96623f', T: '#3cd2bf', I: '#ff7ab4', Y: '#ffe04f'};
const cache = new Map(), col = new T.Color(), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), v = new T.Vector3(), s3 = new T.Vector3(), rad = Math.PI / 180;

function shape(kind, n) {
  switch (kind) {
    case 'b': return new T.BoxGeometry(n[0], n[1], n[2]);
    case 'c': return new T.CylinderGeometry(n[0], n[1], n[2], n[3] || 8);
    case 'k': return new T.ConeGeometry(n[0], n[1], n[2] || 6);
    case 's': return new T.IcosahedronGeometry(n[0], n[0] > .3 ? 2 : 1);
    case 'h': return new T.SphereGeometry(n[0], 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
    case 't': return new T.TorusGeometry(n[0], n[1], 6, 20);
    default: return new T.OctahedronGeometry(n[0]);
  }
}
// Collects parts into one flat-shaded geometry with colour and glow per vertex.
export class Builder {
  constructor() { this.p = []; this.c = []; this.g = []; }
  add(geo, matrix, color, glow = 0) {
    const a = (geo.index ? geo.toNonIndexed() : geo).attributes.position; col.set(color);
    for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(matrix); this.p.push(v.x, v.y, v.z); this.c.push(col.r, col.g, col.b); this.g.push(glow); }
  }
  recipe(text, accents, base = null) {
    for (const part of text.split(';')) {
      const tok = part.trim().split(/\s+/); if (!tok[0]) continue;
      const kind = tok[0], n = [], at = [0, 0, 0], r = [0, 0, 0], sc = [1, 1, 1]; let copies = 1, c = 'W', glow = 0;
      for (const w of tok.slice(1)) {
        if (/^-?[\d.]/.test(w)) n.push(+w);
        else if (w[0] === '@') w.slice(1).split(',').forEach((x, i) => { at[i] = +x; });
        else if (w[0] === 'r' && w.length > 1) w.slice(1).split(',').forEach((x, i) => { r[i] = +x * rad; });
        else if (w[0] === 'x' && w.length > 1) w.slice(1).split(',').forEach((x, i) => { sc[i] = +x; });
        else if (w[0] === '^') copies = +w.slice(1);
        else { glow = w.endsWith('!') ? 1 : 0; c = w.replace('!', ''); }
      }
      const geo = shape(kind, n), color = (accents || {C: '#ffc531', A: '#5ad2ff'})[c] || INK[c] || c;
      for (let k = 0; k < copies; k++) {
        m4.compose(v.set(...at), q.setFromEuler(e.set(...r)), s3.set(...sc));
        const m = new T.Matrix4().makeRotationY(k / copies * Math.PI * 2).multiply(m4); if (base) m.premultiply(base);
        this.add(geo, m, color, glow);
      }
      geo.dispose();
    }
    return this;
  }
  build() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setAttribute('aGlow', new T.Float32BufferAttribute(this.g, 1));
    g.computeVertexNormals(); g.computeBoundingSphere(); return g;
  }
}
export function model(text, accents) {
  const key = text + (accents ? accents.C + accents.A : ''); let g = cache.get(key);
  if (!g) { g = new Builder().recipe(text, accents).build(); cache.set(key, g); } return g;
}

// One shared look for everything solid: flat facets, painted colours, glowing parts and a soft rim light.
export const shared = {time: {value: 0}, pulse: {value: 0}, rim: {value: new T.Color('#8fb8ff')}};
export function paint({wave = 0, glow = 1.6, opacity = 1, rough = .72, flash = null, swell = 0} = {}) {
  const mat = new T.MeshStandardMaterial({vertexColors: true, flatShading: true, roughness: rough, metalness: 0, transparent: opacity < 1, opacity});
  mat.onBeforeCompile = s => {
    Object.assign(s.uniforms, {uTime: shared.time, uRim: shared.rim, uGlow: {value: glow}, uWave: {value: wave}, uSwell: {value: swell}, uFlash: flash || {value: 0}});
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute float aGlow; varying float vGlow; varying float vFoam; uniform float uTime, uWave, uSwell;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vGlow = aGlow; vFoam = 0.;
      if (uWave > 0.) { vec3 n = normalize(position); transformed += n * uWave * (sin(n.x*9.+uTime*1.1)+sin(n.y*11.-uTime*.9)+sin(n.z*10.+uTime*.7)); }
      if (uSwell > 0.) { vec3 n = normalize(position); float a = .5+.5*sin(n.x*5.+n.z*2.5+sin(n.y*3.)*.8-uTime*.42); float w = pow(a, 7.); transformed += n*uSwell*w*smoothstep(1.,.45,abs(n.y)); vFoam = smoothstep(.72,1.,w)*smoothstep(.95,.5,abs(n.y)); }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying float vGlow; varying float vFoam; uniform vec3 uRim; uniform float uGlow, uFlash, uTime;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(1.), vFoam*.85);`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += diffuseColor.rgb * vGlow * uGlow;
      float rimF = pow(1.-max(dot(normalize(vViewPosition), normal),0.), 3.);
      totalEmissiveRadiance += uRim * rimF * .22 + vec3(1.,.95,.85) * uFlash;`);
  };
  mat.customProgramCacheKey = () => 'forge-paint';
  return mat;
}

// ───────── menu pictures
let studio; const shots = new Map();
export function photo(text, accents) {
  const key = text + (accents ? accents.C + accents.A : ''); if (shots.has(key)) return shots.get(key);
  if (!studio) {
    const r = new T.WebGLRenderer({alpha: true, antialias: true, preserveDrawingBuffer: true}); r.setSize(144, 144, false); r.toneMapping = T.NoToneMapping;
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(26, 1, .1, 20), key1 = new T.DirectionalLight('#fff4e0', 3.1), fill = new T.HemisphereLight('#dfe8ff', '#b79fd8', 1.9);
    key1.position.set(-2, 4, 3); scene.add(key1, fill); const mesh = new T.Mesh(new T.BufferGeometry(), paint({glow: .55})); mesh.rotation.y = -.55; scene.add(mesh); studio = {r, scene, cam, mesh};
  }
  const {r, scene, cam, mesh} = studio, g = model(text, accents), b = g.boundingSphere; mesh.geometry = g;
  const c = b.center.clone().applyAxisAngle(new T.Vector3(0, 1, 0), mesh.rotation.y), d = b.radius / Math.sin(13 * rad) * .93;
  cam.position.set(c.x, c.y + d * .34, c.z + d * .94); cam.lookAt(c); r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png'); shots.set(key, url); return url;
}

// A larger picture of any 3D object, about 2.6 units wide, on a clear background.
export function portrait(obj, size = 560) {
  photo('s .1 @0,0,0 W'); const {r, scene, cam, mesh} = studio; r.setSize(size, size, false); mesh.visible = false; scene.add(obj); obj.updateMatrixWorld(true); cam.position.set(0, .9, 6.4); cam.lookAt(0, 0, 0); r.render(scene, cam); const url = r.domElement.toDataURL('image/png');
  scene.remove(obj); mesh.visible = true; r.setSize(144, 144, false); return url;
}
