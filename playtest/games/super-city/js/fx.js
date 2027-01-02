// Smoke, dust, fire, sparks, flashes, shock rings and screen shake.
import * as T from '../vendor/three.min.js';
const MAX = 2600, pos = new Float32Array(MAX * 3), col = new Float32Array(MAX * 4), dat = new Float32Array(MAX * 3), ps = [];
let pts, scene, head = 0; const lights = [], rings = [], tmp = new T.Color(); export const shake = { v: 0 }, view = { night: 0 };
export function initFx(s) {
  scene = s; const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('aCol', new T.BufferAttribute(col, 4)); g.setAttribute('aDat', new T.BufferAttribute(dat, 3)); g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5);
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, uniforms: { uH: { value: 800 } },
    vertexShader: 'attribute vec4 aCol;attribute vec3 aDat;uniform float uH;varying vec4 vC;varying vec2 vD;void main(){vC=aCol;vD=aDat.yz;vec4 p=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*p;float near=smoothstep(.4,2.5,-p.z);vC.a*=near;gl_PointSize=min(900.,aDat.x*uH/max(.1,-p.z));}',
    fragmentShader: 'varying vec4 vC;varying vec2 vD;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}void main(){vec2 q=gl_PointCoord*2.-1.;float r=length(q);if(r>1.)discard;float k=n(q*2.3+vD.x*37.)*.6+n(q*5.+vD.x*11.)*.4;float a=smoothstep(1.,.25,r+(k-.5)*.75)*vC.a;vec3 c=vC.rgb*(.72+.5*k-.18*q.y);gl_FragColor=vec4(c*a,a*(1.-vD.y));\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' });
  pts = new T.Points(g, m); pts.frustumCulled = false; pts.renderOrder = 5; scene.add(pts);
  for (let i = 0; i < MAX; i++) { ps.push({ l: 0 }); pos[i * 3 + 1] = -999; }
  for (let i = 0; i < 3; i++) { const l = new T.PointLight('#ffb060', 0, 60, 1.6); scene.add(l); lights.push({ l, t: 0, p: 0 }); }
  for (let i = 0; i < 5; i++) { const m = new T.Mesh(new T.RingGeometry(0.86, 1, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: T.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); rings.push({ m, t: 1, r: 1, d: 1 }); }
}
export const setHeight = h => { if (pts) pts.material.uniforms.uH.value = h; };
// add: 0 smoke, 1 glowing
export function puff(x, y, z, vx, vy, vz, size, grow, life, color, alpha = 0.7, add = 0, drag = 1.6, lift = 0) { const i = head; head = (head + 1) % MAX; const p = ps[i]; p.l = p.L = life; p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz; p.s = size; p.g = grow; p.a = alpha; p.drag = drag; p.lift = lift; p.add = add; tmp.set(color); const k = add ? 1 : 1 - view.night * 0.62; col[i * 4] = tmp.r * k; col[i * 4 + 1] = tmp.g * k; col[i * 4 + 2] = tmp.b * k; dat[i * 3 + 1] = Math.random(); dat[i * 3 + 2] = add; }
const r = k => (Math.random() - 0.5) * 2 * k;
export function dust(x, y, z, size, n = 6, color = '#9a9086') { n = Math.min(26, n); for (let i = 0; i < n; i++) puff(x + r(size), y + r(size * 0.6), z + r(size), r(size * 1.2), Math.random() * size * 0.5 + 0.5, r(size * 1.2), 1 + size * 0.7, 1.8 + size * 0.4, 1.6 + Math.random() * 2, color, 0.42, 0, 1.3, 0.3); }
export function boom(x, y, z, R) {
  const n = Math.min(34, 8 + R * 4); for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, b = Math.random() * 1.5 - 0.3, s = R * (1.5 + Math.random() * 3); puff(x + r(R * 0.25), y + r(R * 0.25), z + r(R * 0.25), Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s + R * 0.5, Math.sin(a) * Math.cos(b) * s, R * 0.55, R * 1.3, 0.3 + Math.random() * 0.45, ['#f0661a', '#f79428', '#d9400f', '#ffc04a'][i & 3], 0.8, 0.3, 4); }
  for (let i = 0; i < n * 0.9; i++) puff(x + r(R * 0.5), y + r(R * 0.4), z + r(R * 0.5), r(R * 1.7), R * (0.3 + Math.random() * 1.1), r(R * 1.7), R * 0.7, R * 0.75, 1.8 + Math.random() * 2.2, ['#4a4440', '#6b635c', '#8b8379', '#35302d'][i & 3], 0.5, 0, 1.7, 0.5);
  sparks(x, y, z, Math.min(40, 10 + R * 5), 7 + R * 3); flash(x, y + 1, z, R * 15, '#ffa04a', 0.3); ring(x, y, z, R * 2.1, 0.4, '#fff2d8');
}
export function sparks(x, y, z, n, sp, color = '#ffd27a') { for (let i = 0; i < n; i++) puff(x, y, z, r(sp), Math.random() * sp, r(sp), 0.16, -0.05, 0.3 + Math.random() * 0.7, color, 1, 1, 0.6, -12); }
export function flash(x, y, z, p, c, t) { const q = lights.reduce((a, b) => a.t < b.t ? a : b); q.l.position.set(x, y, z); q.l.color.set(c); q.p = p; q.t = q.T = t; q.l.distance = 20 + p * 0.16; }
export function ring(x, y, z, R, d, color = '#ffffff') { const q = rings.reduce((a, b) => a.t / a.d > b.t / b.d ? a : b); q.m.position.set(x, y + 0.3, z); q.r = R; q.d = d; q.t = 0; q.m.material.color.set(color); q.m.visible = true; }
export const quake = (p, d = 0) => { shake.v = Math.min(1.6, Math.max(shake.v, p / (1 + d * 0.05))); };
export function stepFx(dt) {
  for (let i = 0; i < MAX; i++) { const p = ps[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l <= 0) { pos[i * 3 + 1] = -999; dat[i * 3] = 0; continue; } const k = Math.exp(-p.drag * dt); p.vx *= k; p.vy = p.vy * k + p.lift * dt; p.vz *= k; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const t = 1 - p.l / p.L; pos[i * 3] = p.x; pos[i * 3 + 1] = p.y; pos[i * 3 + 2] = p.z; dat[i * 3] = Math.max(0.02, p.s + p.g * Math.sqrt(t)); col[i * 4 + 3] = p.a * Math.min(1, t * 12) * (1 - t); }
  const a = pts.geometry.attributes; a.position.needsUpdate = a.aCol.needsUpdate = a.aDat.needsUpdate = true;
  for (const q of lights) { q.t = Math.max(0, q.t - dt); q.l.intensity = q.T ? q.p * (q.t / q.T) : 0; }
  for (const q of rings) if (q.m.visible) { q.t += dt; const k = q.t / q.d; if (k >= 1) { q.m.visible = false; continue; } q.m.scale.setScalar(0.3 + q.r * (1 - (1 - k) ** 2)); q.m.material.opacity = 0.5 * (1 - k); }
  shake.v *= Math.exp(-4.2 * dt);
}
export function clearFx() { for (let i = 0; i < MAX; i++) { ps[i].l = 0; pos[i * 3 + 1] = -999; dat[i * 3] = 0; } }
