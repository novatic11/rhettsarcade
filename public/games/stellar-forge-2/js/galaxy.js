// The Galaxy screen: a spiral galaxy you fly around, where every upgrade is a star with its own model.
// Dust, gas, links and orbs each draw in one go; buying a star sends a wave of light through the dust around it.
import * as T from '../vendor/three.js';
import {NODES, NODE, ARMS} from './galaxy-data.js';
import {model, paint, shared} from './models.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), TAU = Math.PI * 2, rand = (a = 1, b = 0) => b + Math.random() * (a - b), bell = () => (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
const TWIST = .14, armAngle = (arm, r) => -Math.PI / 2 + arm / ARMS.length * TAU + (r - 3.5) * TWIST, C = new T.Color(), OFF = 1e6;

export function createGalaxy({halo, low}) {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .1, 300), v = {x: 0, z: 0, d: 40, yaw: 0, tilt: .98, tx: 0, tz: 0, td: 40, tyaw: 0, ttilt: .98, far: 40, hover: null, pick: null, birth: 1, birthLen: 1, shake: 0};
  const sun = new T.DirectionalLight('#fff2dc', 3), fill = new T.HemisphereLight('#c8d4ff', '#5a3a90', 1.7); sun.position.set(-3, 7, 5); scene.add(sun, fill);
  const uGrow = {value: 1}, uWind = {value: 0}, time = shared.time, px = shared.px;

  // ───────── dust: tens of thousands of stars, each belonging to the upgrade nearest to it
  const near = (x, z) => { let b = 0, bd = 1e9; NODES.forEach((n, i) => { if (n.aspect) return; const d = Math.hypot(n.x - x, n.z - z); if (d < bd) { bd = d; b = i; } }); return [b, bd]; };
  const swirlGLSL = `uniform float uGrow,uWind; vec3 place(vec3 q){ float r = q.x*uGrow; float a = q.y+uWind*7./(r+1.6); return vec3(cos(a)*r,q.z*(.25+.75*uGrow),sin(a)*r); }`;
  function cloud(n, gas) {
    const g = new T.BufferGeometry(), pos = new Float32Array(n * 3), tint = new Float32Array(n * 3), seed = new Float32Array(n), lit = new Float32Array(n), own = [], dist = []; const warm = new T.Color('#ffe2b0'), cold = new T.Color('#bcd0ff');
    for (let i = 0; i < n; i++) {
      const k = Math.random(); let r, a, y, c = C;
      if (k < (gas ? .1 : .17)) { r = Math.abs(bell()) * 3.4; a = rand(TAU); y = bell() * 1.5 * Math.exp(-r * .5); c.copy(warm); }
      else if (k < (gas ? .94 : .85)) { const arm = Math.floor(rand(ARMS.length)); r = 1.4 + 19.6 * Math.random() ** .82; const off = bell() * (gas ? 1.1 : 1.75) * (.45 + r * .06); a = armAngle(arm, r) + off / r; y = bell() * (gas ? .3 : .55); c.set(ARMS[arm].C).lerp(cold, gas ? .12 : rand(.62, .08)); if (!gas && Math.random() < .1) c.copy(warm); }
      else { r = 2 + 21 * Math.sqrt(Math.random()); a = rand(TAU); y = bell() * .8; c.copy(cold); }
      if (gas) y -= .5; pos.set([r, a, y], i * 3); tint.set([c.r, c.g, c.b], i * 3); seed[i] = Math.random(); const [m, d] = near(Math.cos(a) * r, Math.sin(a) * r); own.push(m); dist.push(d); lit[i] = OFF;
    }
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('tint', new T.BufferAttribute(tint, 3)); g.setAttribute('seed', new T.BufferAttribute(seed, 1)); g.setAttribute('lit', new T.BufferAttribute(lit, 1).setUsage(T.DynamicDrawUsage));
    const p = new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: time, px, uGrow, uWind}, vertexShader: `attribute vec3 tint; attribute float seed,lit; varying vec3 c; uniform float t,px; ${swirlGLSL}
      void main(){ float age = t-lit; float on = smoothstep(0.,1.6,age); float wave = step(0.,age)*exp(-max(age,0.)*2.2); vec3 q = position; q.y += sin(t*.13+seed*40.)*.012; vec4 m = modelViewMatrix*vec4(place(q),1.);
      ${gas ? 'c = mix(tint,vec3(.3,.42,1.),(1.-on)*.45)*(.02+.05*on+.12*wave); c *= smoothstep(3.,17.,-m.z); gl_PointSize = min(px*(1.5+seed*2.6)*(1.+.25*wave)/-m.z,900.);' : 'float tw = .72+.28*sin(t*(.7+seed*2.4)+seed*90.); float big = pow(seed,14.); c = mix(vec3(dot(tint,vec3(.33)))*mix(vec3(.62,.74,1.),tint,.45)*.5,tint*1.3,on)*tw*(1.+big*2.)+tint*wave*2.4; gl_PointSize = max(px*(.028+.05*seed*seed+.12*big)*(1.+wave*1.3)/-m.z,1.2);'}
      gl_Position = projectionMatrix*m; }`, fragmentShader: `varying vec3 c; void main(){ float d = length(gl_PointCoord-.5); ${gas ? 'float s = smoothstep(.5,0.,d); gl_FragColor = vec4(c*s*s,1.);' : 'gl_FragColor = vec4(c*(smoothstep(.5,.08,d)*.55+smoothstep(.22,0.,d)),1.);'} }`})); p.frustumCulled = false; scene.add(p); return {lit: g.attributes.lit, own, dist, n};
  }
  const clouds = [cloud(low ? 150 : 420, true), cloud(low ? 9000 : 26000, false)];
  const core = [halo('#ffb765', 9, .5), halo('#fff0d0', 4, .75)]; core.forEach(h => scene.add(h));
  // Other galaxies, very far away.
  for (let i = 0; i < 9; i++) { const h = halo(['#9ab0ff', '#ffb0d8', '#ffd8a0'][i % 3], rand(5, 2.5), .32), a = i / 9 * TAU + rand(.5); h.position.set(Math.cos(a) * 95, rand(30, -52), Math.sin(a) * 95); h.scale.set(rand(7, 3), rand(2, .8), 1); h.material.rotation = rand(3); scene.add(h); }

  // ───────── links: ribbons that always face you, one mesh for all of them
  const links = []; for (const n of NODES) for (const id of n.need) links.push([NODE[id], n]);
  const SEG = low ? 14 : 26, lg = new T.BufferGeometry(), LN = links.length * SEG * 2, la = {position: new Float32Array(LN * 3), dir: new Float32Array(LN * 3), info: new Float32Array(LN * 3), tint: new Float32Array(LN * 3), state: new Float32Array(LN), lit: new Float32Array(LN).fill(OFF)}, li = [];
  const curve = (p, n, u) => { let r0 = p.r, a0 = p.a; if (p.r < .1) a0 = n.a - (n.r - .4) * TWIST * 1.6; let da = n.a - a0; da -= Math.round(da / TAU) * TAU; const r = r0 + (n.r - r0) * u, a = a0 + da * u; return V(Math.cos(a) * r, p.y + (n.y - p.y) * u + (n.aspect ? 0 : Math.sin(u * Math.PI) * -.16), Math.sin(a) * r); };
  links.forEach(([p, n], k) => { const c0 = new T.Color(p.C), c1 = new T.Color(n.C); for (let i = 0; i < SEG; i++) { const u = i / (SEG - 1), a = curve(p, n, u), d = curve(p, n, Math.min(1, u + .02)).sub(curve(p, n, Math.max(0, u - .02))).normalize(), len = Math.abs(n.r - p.r) + 1; C.copy(c0).lerp(c1, u); for (const s of [0, 1]) { const j = (k * SEG + i) * 2 + s; la.position.set([a.x, a.y, a.z], j * 3); la.dir.set([d.x, d.y, d.z], j * 3); la.info.set([s * 2 - 1, u, len], j * 3); la.tint.set([C.r, C.g, C.b], j * 3); } if (i) { const j = (k * SEG + i) * 2; li.push(j - 2, j - 1, j, j - 1, j + 1, j); } } });
  lg.setAttribute('position', new T.BufferAttribute(la.position, 3)); lg.setAttribute('dir', new T.BufferAttribute(la.dir, 3)); lg.setAttribute('info', new T.BufferAttribute(la.info, 3)); lg.setAttribute('tint', new T.BufferAttribute(la.tint, 3)); lg.setAttribute('state', new T.BufferAttribute(la.state, 1)); lg.setAttribute('lit', new T.BufferAttribute(la.lit, 1)); lg.setIndex(li);
  const linkU = {t: time, fade: {value: 1}}, ribbon = new T.Mesh(lg, new T.ShaderMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, uniforms: linkU, vertexShader: `attribute vec3 dir,info,tint; attribute float state,lit; varying vec3 k,c; varying float s,l; void main(){ vec4 m = modelViewMatrix*vec4(position,1.); vec3 d = normalize((modelViewMatrix*vec4(dir,0.)).xyz); vec3 side = normalize(cross(d,normalize(m.xyz))); m.xyz += side*info.x*(state>3.5?.2:.13); k = info; c = tint; s = state; l = lit; gl_Position = projectionMatrix*m; }`,
    fragmentShader: `varying vec3 k,c; varying float s,l; uniform float t,fade; void main(){ float x = abs(k.x), run = k.y*k.z; vec3 o = vec3(0.); if(s<.5) discard;
      if(s<1.5) o = vec3(.42,.5,.8)*.2*smoothstep(.34,.1,x)*step(.5,fract(run*3.2)); else if(s<3.5){ float dash = smoothstep(.3,.42,abs(fract(run*2.4-t*.55)-.5)); o = mix(vec3(.6,.72,1.),c,.4)*(s>2.5?.95:.4)*smoothstep(.42,.08,x)*(1.-dash); }
      else { float age = t-l; float front = age*1.6; float on = smoothstep(front,front-.15,k.y); float pulse = pow(.5+.5*sin(run*1.7-t*2.6),18.); o = c*(smoothstep(1.,0.,x)*.3+smoothstep(.3,.06,x)*(.85+pulse*1.5))*on; o += vec3(1.)*exp(-pow((k.y-front)*7.,2.))*smoothstep(.9,0.,x)*2.; }
      gl_FragColor = vec4(o*fade,1.); }`})); ribbon.frustumCulled = false; scene.add(ribbon);

  // ───────── the stars themselves
  const mats = {on: paint({glow: 1.25}), open: paint({glow: .5}), dark: new T.MeshStandardMaterial({color: '#39407a', roughness: .5, flatShading: true, emissive: '#1a2050', emissiveIntensity: 1})};
  const items = NODES.map((n, i) => { const g = new T.Group(), m = new T.Mesh(model(n.m, {C: n.C, A: n.A}), mats.dark), s = .88 * n.size; m.position.y = -.66; g.add(m); g.position.set(n.x, n.y, n.z); g.scale.setScalar(s); g.rotation.y = -.5; g.visible = false; scene.add(g); return {n, i, g, m, s, state: 0, hover: 0, bump: 0, spin: rand(6), pop: 1}; });
  const byId = Object.fromEntries(items.map(x => [x.n.id, x])), N = items.length, M4 = new T.Matrix4(), Q0 = new T.Quaternion(), S3 = V();
  const inst = (geo, mat) => { const m = new T.InstancedMesh(geo, mat, N); m.frustumCulled = false; scene.add(m); return m; };
  const iState = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), iTint = new T.InstancedBufferAttribute(new Float32Array(N * 3), 3); NODES.forEach((n, i) => { C.set(n.C); iTint.setXYZ(i, C.r, C.g, C.b); });
  const orbG = new T.IcosahedronGeometry(1, 4); orbG.setAttribute('info', iState); orbG.setAttribute('tint', iTint);
  // info: state, hover, seconds the star was lit, is it the picked one
  const orbs = inst(orbG, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: time}, vertexShader: 'attribute vec4 info; attribute vec3 tint; varying vec3 n,v,c; varying vec4 i; void main(){ mat4 w = modelViewMatrix*instanceMatrix; n = normalize((w*vec4(normal,0.)).xyz); vec4 m = w*vec4(position,1.); v = normalize(-m.xyz); c = tint; i = info; gl_Position = projectionMatrix*m; }',
    fragmentShader: 'varying vec3 n,v,c; varying vec4 i; uniform float t; void main(){ float f = 1.-max(dot(normalize(n),normalize(v)),0.); float rim = pow(f,2.6), glint = pow(max(dot(normalize(n),normalize(vec3(-.45,.7,.55))),0.),40.); vec3 o; if(i.x<.5) o = vec3(.45,.55,.9)*(.25+rim*.5); else if(i.x<1.5) o = vec3(.32,.4,.75)*rim*.55; else if(i.x<2.5) o = mix(vec3(.6,.7,1.),c,.6)*rim*.75; else if(i.x<3.5) o = mix(vec3(1.),c,.35)*(rim*(1.15+.55*sin(t*4.))+.05); else o = c*(rim*1.35+.045); o += vec3(1.)*glint*(i.x>1.5?.7:.12); o *= 1.+i.y*.8; o += c*exp(-max(t-i.z,0.)*2.4)*step(i.z,t)*1.6; gl_FragColor = vec4(o,1.); }'}));
  const ringG = new T.TorusGeometry(1, .045, 6, 40); ringG.setAttribute('info', iState); ringG.setAttribute('tint', iTint);
  const ringMat = new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: time}, vertexShader: 'attribute vec4 info; attribute vec3 tint; varying vec3 c; varying vec4 i; varying float a; void main(){ c = tint; i = info; a = atan(position.y,position.x); gl_Position = projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 c; varying vec4 i; varying float a; uniform float t; void main(){ vec3 o = i.x>3.5 ? c*(.75+.8*pow(.5+.5*sin(a-t*1.6),8.)) : i.x>2.5 ? vec3(1.,.97,.85)*(.55+.55*sin(t*4.)) : i.x>1.5 ? c*.25 : vec3(.12,.15,.3); o += vec3(1.,.95,.8)*i.w*(step(.5,fract(a*1.9099+t*.35)))*1.4; gl_FragColor = vec4(o,1.); }'});
  const rings = inst(ringG, ringMat), ringQ = new T.Quaternion().setFromAxisAngle(V(1, 0, 0), Math.PI / 2 - .22), ringP = V();
  // A soft light under each star.
  const gg = new T.BufferGeometry(), gp = new Float32Array(N * 3), gs = new T.BufferAttribute(new Float32Array(N * 2), 2); NODES.forEach((n, i) => gp.set([n.x, n.y, n.z], i * 3)); gg.setAttribute('position', new T.BufferAttribute(gp, 3)); gg.setAttribute('tint', new T.BufferAttribute(new Float32Array(iTint.array), 3)); gg.setAttribute('info', gs);
  const glows = new T.Points(gg, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: time, px}, vertexShader: 'attribute vec3 tint; attribute vec2 info; varying vec3 c; uniform float t,px; void main(){ vec4 m = modelViewMatrix*vec4(position,1.); m.z -= .9; float k = info.x>3.5?.34:info.x>2.5?.26+.12*sin(t*4.):info.x>1.5?.08:.03; c = mix(tint,vec3(1.),info.x>2.5&&info.x<3.5?.5:0.)*k*info.y; gl_PointSize = px*(info.x>3.5?3.4:2.6)*info.y/-m.z; gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec3 c; void main(){ float d = smoothstep(.5,0.,length(gl_PointCoord-.5)); gl_FragColor = vec4(c*d*d,1.); }'})); glows.frustumCulled = false; scene.add(glows);

  // ───────── sparks and shock rings for a purchase
  const SN = 700, sg = new T.BufferGeometry(), so = new Float32Array(SN * 3), sv = new Float32Array(SN * 4), st = new Float32Array(SN * 4).fill(-99); let si = 0; const sA = {position: new T.BufferAttribute(so, 3), vel: new T.BufferAttribute(sv, 4), tint: new T.BufferAttribute(st, 4)}; for (const k in sA) sg.setAttribute(k, sA[k].setUsage(T.DynamicDrawUsage));
  const sparks = new T.Points(sg, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: time, px}, vertexShader: 'attribute vec4 vel,tint; varying vec3 c; uniform float t,px; void main(){ float a = t-tint.w; float f = clamp(1.-a/vel.w,0.,1.)*step(0.,a); vec3 p = position+vel.xyz*(1.-exp(-a*2.6))/2.6; p.y -= a*a*.12; vec4 m = modelViewMatrix*vec4(p,1.); c = tint.rgb*f*1.5; gl_PointSize = px*.13*f/-m.z; gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec3 c; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(c*(smoothstep(.5,.1,d)*.6+smoothstep(.2,0.,d)),1.); }'})); sparks.frustumCulled = false; scene.add(sparks);
  function spray(n, count, speed, colors) { for (let i = 0; i < count; i++) { const a = rand(TAU), b = Math.asin(rand(1, -1)) * .75, s = speed * rand(1, .25); so.set([n.x, n.y, n.z], si * 3); sv.set([Math.cos(a) * Math.cos(b) * s, Math.sin(b) * s + .6, Math.sin(a) * Math.cos(b) * s, rand(1.7, .7)], si * 4); C.set(colors[i % colors.length]); st.set([C.r, C.g, C.b, time.value], si * 4); si = (si + 1) % SN; } for (const k in sA) sA[k].needsUpdate = true; }
  const shocks = Array.from({length: 5}, () => { const m = new T.Mesh(new T.RingGeometry(.9, 1, 72), new T.MeshBasicMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending})); m.rotation.x = -Math.PI / 2; m.visible = false; scene.add(m); return {m, t: 9, d: 1, size: 1}; }); let ki = 0;
  const shock = (n, size, d, color, wait = 0) => { const s = shocks[ki++ % shocks.length]; s.t = -wait; s.d = d; s.size = size; s.m.position.set(n.x, n.y, n.z); s.m.material.color.set(color); };

  // ───────── what each star looks like right now
  let stateOf = () => 0; const applyLit = (i, at) => { for (const c of clouds) { for (let j = 0; j < c.n; j++) if (c.own[j] === i) c.lit.array[j] = at === null ? OFF : at + (at < 0 ? 0 : c.dist[j] * .16); c.lit.needsUpdate = true; } };
  const setLink = (k, state, at) => { for (let j = k * SEG * 2; j < (k + 1) * SEG * 2; j++) { la.state[j] = state; if (at !== undefined) la.lit[j] = at; } };
  function refresh(instant) {
    for (const x of items) { const s = stateOf(x.n), was = x.state; if (s === was && !instant) continue; x.state = s; x.g.visible = s > 0; x.m.material = s === 4 ? mats.on : s > 1 ? mats.open : mats.dark; if (instant) { x.pop = 1; applyLit(x.i, s === 4 ? -99 : null); iState.array[x.i * 4 + 2] = OFF; } else if (s > was && was < 4) x.pop = 0; }
    links.forEach(([p, n], k) => { const a = byId[p.id].state, b = byId[n.id].state, was = la.state[k * SEG * 2]; const s = b === 4 ? 4 : a === 4 ? (b === 3 ? 3 : 2) : b ? 1 : 0; if (instant) setLink(k, s, s === 4 ? -99 : OFF); else if (s !== was) setLink(k, s, s === 4 ? time.value : undefined); }); lg.attributes.state.needsUpdate = lg.attributes.lit.needsUpdate = true;
  }
  function bought(id, armDone) {
    const x = byId[id], n = x.n, big = n.cap || n.grow || armDone; x.bump = 1; iState.array[x.i * 4 + 2] = time.value; applyLit(x.i, time.value + .1); refresh(); v.shake = big ? .9 : .4;
    spray(n, big ? 220 : 90, big ? 9 : 5, [n.C, n.A, '#ffffff']); shock(n, big ? 9 : 3.4, big ? 1.5 : .9, n.C); shock(n, big ? 5 : 2, .7, '#ffffff', .08); if (big) shock(n, 20, 2.4, n.A, .2);
    if (armDone) for (const y of items) if (y.n.arm === n.arm) { const wait = (16.4 - y.n.r) * .07; setTimeout(() => { y.bump = 1; spray(y.n, 30, 4, [y.n.C, '#ffffff']); applyLit(y.i, time.value); iState.array[y.i * 4 + 2] = time.value; }, wait * 1000); }
  }

  // ───────── looking around
  const screen = (n, w, h) => { const p = V(n.x, n.y, n.z).project(cam); return {x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h, z: p.z}; };
  const ray = new T.Raycaster(), ground = (x, y, w, h) => { cam.updateMatrixWorld(); ray.setFromCamera({x: x / w * 2 - 1, y: 1 - y / h * 2}, cam); const o = ray.ray.origin, d = ray.ray.direction; return d.y > -.05 ? null : o.clone().addScaledVector(d, -o.y / d.y); };
  function pan(dx, dy, w, h) { const k = v.d * .65 / h, c = Math.cos(v.yaw), s = Math.sin(v.yaw), f = 1 / Math.max(.45, Math.sin(v.tilt)); v.tx -= (dx * c + dy * f * s) * k; v.tz -= (-dx * s + dy * f * c) * k; const r = Math.hypot(v.tx, v.tz); if (r > 18.5) { v.tx *= 18.5 / r; v.tz *= 18.5 / r; } v.x += (v.tx - v.x) * .6; v.z += (v.tz - v.z) * .6; }
  const orbit = (dx, dy) => { v.tyaw -= dx * .006; v.ttilt = clamp(v.ttilt + dy * .005, .32, 1.45); };
  function zoom(dir, x, y, w, h) { const before = ground(x, y, w, h), d0 = v.td; v.td = clamp(v.td * (dir > 0 ? 1.16 : .84), 7, v.far * 1.15); if (before && dir < 0) { const k = 1 - v.td / d0; v.tx += (before.x - v.tx) * k; v.tz += (before.z - v.tz) * k; } if (dir > 0 && v.td > v.far * .75) { v.tx *= .7; v.tz *= .7; } }
  function focus(n, d = 11) { v.tx = n.x; v.tz = n.z + .3; v.td = Math.min(v.td, d); }
  const armView = i => { const a = armAngle(i, 10); v.tx = Math.cos(a) * 9.8; v.tz = Math.sin(a) * 9.8; v.td = v.far * .56; v.ttilt = .98; };
  const whole = () => { v.tx = 0; v.tz = .6; v.td = v.far; v.ttilt = .98; v.tyaw = Math.round(v.tyaw / TAU) * TAU; };
  function pick(x, y, w, h) { let best = null, bd = 1e9; for (const it of items) { const s = screen(it.n, w, h); if (s.z > 1) continue; const r = Math.max(it.state ? 20 : 12, it.s * 1.05 / v.d * h * 1.55), d = Math.hypot(s.x - x, s.y - y); if (d < r && d / r < bd) { bd = d / r; best = it.n; } } return best; }

  // Opening: the galaxy unwinds out of a point of light. birth true is the full version, after a collapse.
  function enter(stateFn, birth) { stateOf = stateFn; refresh(true); v.birth = 0; v.birthLen = birth ? 4.2 : 1.1; v.full = birth; whole(); v.x = v.tx; v.z = v.tz; v.d = birth ? 3 : v.far * .6; v.tilt = birth ? .18 : .7; v.yaw = v.tyaw + (birth ? 2.6 : .5); }
  function update(dt, t) {
    v.birth = Math.min(1, v.birth + dt / v.birthLen); const b = 1 - (1 - v.birth) ** 3; uGrow.value = v.full ? .02 + .98 * b : .55 + .45 * b; uWind.value = (1 - b) * (v.full ? 1.6 : .35); linkU.fade.value = clamp(v.birth * 3 - 2);
    const k = 1 - Math.exp(-dt * (v.birth < 1 ? 2.2 : 6)); v.x += (v.tx - v.x) * k; v.z += (v.tz - v.z) * k; v.d += (v.td - v.d) * k; v.yaw += (v.tyaw - v.yaw) * k; v.tilt += (v.ttilt - v.tilt) * k; v.shake = Math.max(0, v.shake - dt * 1.8);
    const sh = v.shake * v.shake * .012 * v.d, yaw = v.yaw + Math.sin(t * .11) * .045, tilt = v.tilt + Math.sin(t * .17) * .014; cam.position.set(v.x + Math.sin(yaw) * Math.cos(tilt) * v.d + Math.sin(t * 61) * sh, Math.sin(tilt) * v.d + Math.cos(t * 53) * sh, v.z + Math.cos(yaw) * Math.cos(tilt) * v.d); cam.lookAt(v.x, 0, v.z);
    const close = clamp(v.d / v.far * 1.15 - .15), owned = items.reduce((a, x) => a + (x.state === 4), 0) / N, throb = 1 + .04 * Math.sin(t * 1.3); core[0].scale.setScalar((8 + owned * 8) * throb * (v.full ? 1 + (1 - b) * 3 : 1)); core[1].scale.setScalar((3.2 + owned * 3) * throb); core[0].material.opacity = (.3 + owned * .35) * (.25 + .75 * close); core[1].material.opacity = (byId.first.state === 4 ? .45 : .28) * (.12 + .88 * close);
    for (const x of items) {
      const show = v.birth >= 1 ? 1 : clamp((v.birth * 1.35 - .3 - x.n.r / 40) * 5), h = v.hover === x.n || v.pick === x.n ? 1 : 0; x.hover += (h - x.hover) * Math.min(1, dt * 12); x.bump = Math.max(0, x.bump - dt * 1.1); x.pop = Math.min(1, x.pop + dt * 1.6); const pop = x.pop < 1 ? 1 + Math.exp(-x.pop * 5) * Math.sin(x.pop * 18) * .5 - (1 - x.pop) ** 5 : 1;
      const kick = 1 + x.bump * .7 * Math.abs(Math.sin(x.bump * 7)), s = Math.max(.001, x.s * show * pop * kick * (1 + x.hover * .22)); x.g.scale.setScalar(s); if (x.state === 4) x.spin += dt * (.45 + x.bump * 14 + x.hover); else if (x.state > 1) x.spin += dt * (.2 + x.hover); x.g.rotation.y = x.spin; x.g.position.y = x.n.y + (x.state === 4 ? Math.sin(t * 1.1 + x.i) * .05 : 0);
      const base = x.state ? s * 1.1 : .11 * show; ringP.set(x.n.x, x.g.position.y, x.n.z); orbs.setMatrixAt(x.i, M4.compose(ringP, Q0, S3.setScalar(Math.max(.001, base)))); rings.setMatrixAt(x.i, M4.compose(ringP, ringQ, S3.setScalar(x.state ? base * (1.16 + x.hover * .08) : .0001)));
      const j = x.i * 4; iState.array[j] = x.state; iState.array[j + 1] = x.hover; iState.array[j + 3] = v.pick === x.n ? 1 : 0; gs.array[x.i * 2] = x.state; gs.array[x.i * 2 + 1] = x.s * show * (x.state ? 1 : .3) * (1 + x.bump);
    }
    orbs.instanceMatrix.needsUpdate = rings.instanceMatrix.needsUpdate = iState.needsUpdate = gs.needsUpdate = true;
    for (const s of shocks) { s.t += dt; const u = s.t / s.d; s.m.visible = u >= 0 && u < 1; if (s.m.visible) { s.m.scale.setScalar(.2 + s.size * (1 - (1 - u) ** 3)); s.m.material.opacity = (1 - u) ** 1.6 * .85; } }
  }
  const labels = (w, h) => ({near: v.d < v.far * .62, show: v.birth > .96, items: items.filter(x => x.state > 0 && x.state < 4 || x.hover > .3).map(x => { const s = screen({x: x.n.x, y: x.n.y - x.s * .95, z: x.n.z + x.s * .6}, w, h); return {id: x.n.id, state: x.state, hover: x.hover > .3, x: s.x, y: s.y, off: s.z > 1}; }), arms: ARMS.map((a, i) => { const q = armAngle(i, 18.6), s = screen({x: Math.cos(q) * 18.6, y: 0, z: Math.sin(q) * 18.6}, w, h); return {i, x: s.x, y: s.y}; })});
  // How far back the camera has to sit for the whole galaxy to fit beside the panels.
  const fit = (w, h, side) => { const t = Math.tan(18 * Math.PI / 180), a = Math.max(.4, (w - side) / h), was = v.far; v.far = clamp(Math.max(19.6 / (t * a), 17 / t), 30, 90); if (v.td >= was * .98) v.td = v.far; };
  return {scene, cam, v, enter, update, refresh, bought, pan, orbit, zoom, focus, armView, whole, pick, labels, fit, node: id => { const x = byId[id]; return x; }, screen};
}
