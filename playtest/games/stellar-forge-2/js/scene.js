// Everything you see behind the menus: the planet view, the system map, and all impact effects.
import * as T from '../vendor/three.js';
import {WORLD, SYSTEMS, STAGES, sysWorlds} from './data.js';
import {model, paint, shared} from './models.js';
import {createGalaxy} from './galaxy.js';
import {buildPlanet, atmosphere, stationRecipe, surfaceAt} from './planets.js';

const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), rand = (a = 1, b = 0) => b + Math.random() * (a - b), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), ease = t => t * t * (3 - 2 * t);
const tmp = V(), tmp2 = V(), M = new T.Matrix4(), Q = new T.Quaternion(), S3 = V(), UP = V(0, 1, 0), C = new T.Color();
const NOISE = `float hash(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float vn(vec3 x){ vec3 i = floor(x), f = fract(x); f = f*f*(3.-2.*f); return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fb(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=p*2.02+7.; a*=.5; } return s; }`;
const SKY = {ignis: ['#0b1040', '#3a2a8c', '#e0568a', '#1c7fc0'], vigil: ['#2a0f38', '#8a2f5c', '#ff8a4c', '#5a2a80'], ton: ['#060818', '#1c2450', '#8a4a3a', '#123a50'], galaxy: ['#0a0a26', '#2c1c78', '#8a2ca0', '#125888']};
const SUN = {ignis: V(-.55, .42, .72).normalize(), vigil: V(-.62, .34, .7).normalize(), ton: V(-.45, .55, .7).normalize()};
const LIGHT = {ignis: ['#fff0d8', 3.0, '#8fb4ff', '#5a3a8a', 1.25], vigil: ['#ffd8a8', 3.1, '#ffb0a0', '#5a3a90', 1.15], ton: ['#ffe0c0', 2.7, '#88b0e8', '#3a3460', 1.25]};

export function createStage(canvas, on) {
  const renderer = new T.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance'}); renderer.toneMapping = T.NoToneMapping; renderer.shadowMap.enabled = true; renderer.shadowMap.type = 1;
  const world = new T.Scene(), map = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 200), mapCam = new T.PerspectiveCamera(36, 1, .1, 300);
  const st = {mode: 'world', planet: null, sys: 'ignis', t: 0, zoom: 6.3, zoomTo: 6.3, w: 1, h: 1, panel: 0, low: false, shake: 0, shakeOn: true, warp: 0, tunnel: 0, over: 0, overTo: 0, arrive: 0, stage: 0, hud: V(), drag: null, vel: {x: 0, y: 0}, squash: 0, squashV: 0, kick: V(), focus: null, slowMo: 1};

  // ───────── light and sky
  const sun = new T.DirectionalLight('#fff', 3), hemi = new T.HemisphereLight('#fff', '#000', 1), heat = new T.PointLight('#ff8a3c', 0, 9, 1.2); world.add(sun, sun.target, hemi, heat); heat.position.set(1.4, -1, 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(1536, 1536); Object.assign(sun.shadow.camera, {left: -1.7, right: 1.7, top: 1.7, bottom: -1.7, near: 1, far: 9}); sun.shadow.normalBias = .02; sun.shadow.bias = -.0006;
  const mapSun = new T.PointLight('#fff', 60, 0, 1.6), mapHemi = new T.HemisphereLight('#aebfff', '#5a4a80', 1.1); map.add(mapSun, mapHemi);
  const skies = {};
  function sky(sys) {
    if (skies[sys]) return skies[sys];
    const rt = new T.WebGLCubeRenderTarget(st.low ? 512 : 1024, {type: T.HalfFloatType}), cube = new T.CubeCamera(.1, 10, rt), s = new T.Scene(), c = SKY[sys].map(x => new T.Color(x));
    s.add(new T.Mesh(new T.SphereGeometry(5, 32, 16), new T.ShaderMaterial({side: T.BackSide, uniforms: {a: {value: c[0]}, b: {value: c[1]}, c: {value: c[2]}, d: {value: c[3]}}, vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 p; uniform vec3 a,b,c,d; ${NOISE}
      void main(){ vec3 n = normalize(p); float w = fb(n*2.2+3.); float q = fb(n*3.1+w*2.4); float r = fb(n*5.+q*3.+9.); float band = exp(-pow((n.y+.25*n.x+.2*(w-.5))*2.1,2.));
      vec3 o = a*.34; o = mix(o, b*.55, smoothstep(.35,.8,q)*(.25+.75*band)); o += c*pow(smoothstep(.45,.85,r),2.)*band*.55; o += d*pow(smoothstep(.42,.8,w),2.)*.35*(1.-band*.5);
      vec3 g = floor(n*150.); float h = hash(g); vec3 f = fract(n*150.)-.5; o += step(.9975,h)*smoothstep(.45,0.,length(f))*(.5+h*400.*(h-.9975))*vec3(1.,.95,.9)*1.3;
      gl_FragColor = vec4(o,1.); }`})));
    cube.update(renderer, s); return skies[sys] = rt.texture;
  }
  const twinkles = n => { const g = new T.BufferGeometry(), a = new Float32Array(n * 3), k = new Float32Array(n), cc = new Float32Array(n * 3), tints = ['#ffffff', '#bfe0ff', '#ffe0b8', '#ffc8e8']; for (let i = 0; i < n; i++) { tmp.set(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(70); a.set([tmp.x, tmp.y, tmp.z], i * 3); k[i] = rand(); C.set(tints[i % 4]); cc.set([C.r, C.g, C.b], i * 3); } g.setAttribute('position', new T.BufferAttribute(a, 3)); g.setAttribute('k', new T.BufferAttribute(k, 1)); g.setAttribute('tint', new T.BufferAttribute(cc, 3));
    return new T.Points(g, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {t: shared.time, px: shared.px}, vertexShader: 'attribute float k; attribute vec3 tint; varying vec4 c; uniform float t,px; void main(){ c = vec4(tint,.45+.55*sin(t*(.6+k*2.)+k*60.)); vec4 m = modelViewMatrix*vec4(position,1.); gl_PointSize = px*(.004+k*k*k*.018); gl_Position = projectionMatrix*m; }',
      fragmentShader: 'varying vec4 c; void main(){ vec2 q = abs(gl_PointCoord-.5); float d = length(q); float s = smoothstep(.5,.0,d)*.5 + smoothstep(.07,0.,min(q.x,q.y))*smoothstep(.5,0.,max(q.x,q.y)); gl_FragColor = vec4(c.rgb*1.5,s*max(c.a,0.)); }'})); };
  const farA = twinkles(420), farB = twinkles(420); world.add(farA); map.add(farB);

  // ───────── stars and black holes
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.22, 'rgba(255,255,255,.42)'); g.addColorStop(.55, 'rgba(255,255,255,.09)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return new T.CanvasTexture(c); })();
  const halo = (color, size, o = 1) => { const s = new T.Sprite(new T.SpriteMaterial({map: glowTex, color, blending: T.AdditiveBlending, transparent: true, depthWrite: false, opacity: o})); s.scale.setScalar(size); return s; };
  function star(a, b, size = 1) {
    const g = new T.Group(), u = {t: shared.time, a: {value: new T.Color(a)}, b: {value: new T.Color(b)}};
    g.add(new T.Mesh(new T.IcosahedronGeometry(size, 24), new T.ShaderMaterial({uniforms: u, vertexShader: 'varying vec3 p; varying vec3 n; varying vec3 v; void main(){ p = position; n = normalize(normalMatrix*normal); vec4 m = modelViewMatrix*vec4(position,1.); v = normalize(-m.xyz); gl_Position = projectionMatrix*m; }',
      fragmentShader: `varying vec3 p; varying vec3 n; varying vec3 v; uniform float t; uniform vec3 a,b; ${NOISE} void main(){ vec3 q = normalize(p)*2.6; float w = fb(q+vec3(0.,t*.1,t*.06)); float k = fb(q*1.7+w*3.-t*.08); k = floor(k*7.)/7.*.6+k*.4; float r = pow(1.-max(dot(n,v),0.),2.); vec3 c = mix(b,a,smoothstep(.28,.62,k)); c += vec3(1.)*smoothstep(.62,.8,k)*.7; gl_FragColor = vec4(c*1.25+a*r*1.3,1.); }`})));
    const h1 = halo(b, size * 7, .85), h2 = halo(a, size * 3.7, .8); g.add(h1, h2); g.tint = (x, y) => { u.a.value.set(x); u.b.value.set(y); h1.material.color.set(y); h2.material.color.set(x); }; g.halos = [h1, h2]; return g;
  }
  const holes = {};
  // Light really bends here: each pixel's ray is pulled toward the hole as it travels.
  function hole(key, a, b) {
    if (holes[key]) return holes[key].tex; const size = st.low ? 320 : 640, rt = new T.WebGLRenderTarget(size, size, {type: T.HalfFloatType}), s = new T.Scene(), c = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), u = {t: shared.time, a: {value: new T.Color(a)}, b: {value: new T.Color(b)}};
    s.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: u, depthTest: false, vertexShader: 'varying vec2 u; void main(){ u = uv*2.-1.; gl_Position = vec4(position.xy,0.,1.); }',
      fragmentShader: `varying vec2 u; uniform float t; uniform vec3 a,b; ${NOISE}
      void main(){ vec2 k = u; k = mat2(.978,-.208,.208,.978)*k; float inc = .17; vec3 ro = vec3(0.,sin(inc),cos(inc))*20.; vec3 f = normalize(-ro), r = vec3(1.,0.,0.), up = cross(r,f); vec3 v = normalize(f+(r*k.x+up*k.y)*.52), p = ro; float h2 = dot(cross(p,v),cross(p,v)); vec3 col = vec3(0.); float al = 0., ph = 0.;
      for(int i=0;i<130;i++){ float R = length(p); if(R<1.){ al = 1.; ph = 1.; break; } if(R>24.) break; float dt = clamp(R*.1,.05,1.1); v += -1.5*h2*p/pow(R,5.)*dt; vec3 n = p+v*dt; if(p.y*n.y<0.){ vec3 c = mix(p,n,p.y/(p.y-n.y)); float d = length(c); if(d>2.4&&d<9.){ float ang = atan(c.z,c.x); float sp = t*1.6/pow(d,1.2); float w = vn(vec3(cos(ang+sp)*d*1.1,sin(ang+sp)*d*1.1,d*2.5)); float bands = .55+.45*sin(d*7.+w*4.); float dens = smoothstep(2.4,3.,d)*smoothstep(9.,4.6,d)*(.35+.65*bands)*(.55+.7*w); float dop = 1.+.62*(-c.x/d); vec3 e = mix(a+.35,b,smoothstep(2.6,7.5,d))*dens*dop*1.9; col += e*(1.-al); al += dens*.8*(1.-al); } } p = n; }
      gl_FragColor = vec4(col, al)*smoothstep(1.,.86,length(u)); }`}))); holes[key] = {rt, s, c, tex: rt.texture, live: 0}; return rt.texture;
  }
  const holeMesh = (key, a, b, size) => { const m = new T.Mesh(new T.PlaneGeometry(size, size), new T.MeshBasicMaterial({map: hole(key, a, b), transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor})); m.hole = key; m.face = true; return m; };

  // ───────── impact effects
  const fx = new T.Group(); world.add(fx);
  const NC = 260, chunkMat = new T.MeshStandardMaterial({roughness: .5, flatShading: true, emissive: '#ffffff', emissiveIntensity: 0}); chunkMat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += diffuseColor.rgb*.75;'); };
  const chunkMesh = new T.InstancedMesh(new T.OctahedronGeometry(1), chunkMat, NC), chunks = Array.from({length: NC}, () => ({life: 0, p: V(), v: V(), a: V(), s: 0})); chunkMesh.frustumCulled = false; chunkMesh.setColorAt(0, C.set('#fff')); for (let i = 0; i < NC; i++) chunkMesh.setMatrixAt(i, M.makeScale(0, 0, 0)); fx.add(chunkMesh); let ci = 0;
  const NS = 700, sg = new T.BufferGeometry(), sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 4), sv = Array.from({length: NS}, () => ({life: 0, max: 1, v: V(), size: 1, drag: 1, c: new T.Color(), grav: 0})), ss = new Float32Array(NS); let si = 0;
  sg.setAttribute('position', new T.BufferAttribute(sp, 3).setUsage(T.DynamicDrawUsage)); sg.setAttribute('tint', new T.BufferAttribute(sc, 4).setUsage(T.DynamicDrawUsage)); sg.setAttribute('size', new T.BufferAttribute(ss, 1).setUsage(T.DynamicDrawUsage));
  const sparkPts = new T.Points(sg, new T.ShaderMaterial({transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: {px: shared.px}, vertexShader: 'attribute vec4 tint; attribute float size; varying vec4 c; uniform float px; void main(){ c = tint; vec4 m = modelViewMatrix*vec4(position,1.); gl_PointSize = size*px/-m.z; gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec4 c; void main(){ float d = length(gl_PointCoord-.5); gl_FragColor = vec4(c.rgb*(smoothstep(.5,.1,d)+smoothstep(.2,0.,d))*c.a*.72,1.); }'})); sparkPts.frustumCulled = false; fx.add(sparkPts);
  function spark(p, v, color, life = .6, size = .06, drag = 2.5, grav = 0) { const s = sv[si]; s.life = s.max = life; s.v.copy(v); s.size = size; s.drag = drag; s.grav = grav; s.c.set(color); sp.set([p.x, p.y, p.z], si * 3); si = (si + 1) % NS; }
  const rings = Array.from({length: 16}, () => { const m = new T.Mesh(new T.RingGeometry(.8, 1, 40), new T.MeshBasicMaterial({transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending})); m.visible = false; fx.add(m); return {m, t: 9, d: 1, size: 1}; }); let ri = 0;
  function ring(p, n, color, size = .5, d = .45) { const r = rings[ri]; ri = (ri + 1) % rings.length; r.t = 0; r.d = d; r.size = size; r.m.visible = true; r.m.position.copy(p).addScaledVector(n, .03); r.m.quaternion.setFromUnitVectors(V(0, 0, 1), n); r.m.material.color.set(color); }
  function burst(p, n, colors, count, speed = 1.6, collect = true) {
    for (let i = 0; i < count; i++) { const c = chunks[ci]; c.life = collect ? 1 : 2; c.t = 0; c.hold = rand(.5, .28); c.p.copy(p); c.v.copy(n).multiplyScalar(speed * rand(1.1, .5)).add(tmp.set(rand() - .5, rand() - .5, rand() - .5).multiplyScalar(speed * 1.5)); c.a.set(rand(9), rand(9), rand(9)); c.s = rand(.042, .018); c.from = null; chunkMesh.setColorAt(ci, C.set(colors[i % colors.length])); ci = (ci + 1) % NC; } if (chunkMesh.instanceColor) chunkMesh.instanceColor.needsUpdate = true;
  }
  function spray(p, n, color, count, speed = 2.2, size = .05) { for (let i = 0; i < count; i++) spark(p, tmp2.set(rand() - .5, rand() - .5, rand() - .5).normalize().multiplyScalar(rand(speed, speed * .3)).addScaledVector(n, speed * .5), color, rand(.7, .3), size * rand(1.4, .6)); }

  // the tool that swings in with every tap
  const tools = Array.from({length: 3}, () => { const m = new T.Mesh(new T.BufferGeometry(), paint({glow: 1.2})); m.visible = false; world.add(m); return {m, t: 9, p: V(), n: V()}; }); let ti = 0, toolText = null;

  // ───────── flyers and crystals
  const FLY = {comet: 'o .34 @0,0,0 #e4fbff!; o .2 @.22,.1,.1 B!; o .18 @-.1,-.2,.14 W', rock: 'o .4 @0,0,0 x1.1,.85,1 #a87a58; o .24 @.24,.14,.1 #8a6248; o .2 @-.24,-.12,.1 #c09070; s .07 @.1,.2,.3 B!; s .06 @-.2,.12,.28 B!', gold: 'o .4 @0,0,0 G!; o .26 @.26,.12,.06 Y!; o .22 @-.24,-.14,.08 O!; k .1 .3 4 @.08,.36,0 Y!'};
  const flyers = [], flyMat = paint({glow: .75}); let crystal = null;
  function addFlyer(type) {
    const m = new T.Mesh(model(FLY[type]), flyMat), side = Math.random() < .5 ? -1 : 1, hh = Math.tan(16 * Math.PI / 180) * (st.zoom - 2.2), hw = hh * (st.w - st.panel) / st.h;
    const f = {type, m, a: V(-side * (hw + .5), rand(.75, -.55) * hh, 2.2), b: V(side * (hw + .5), rand(.75, -.55) * hh, 2.2), bend: rand(.5, -.5) * hh, t: 0, d: type === 'gold' ? 8 : 9.5, s: type === 'gold' ? .2 : .17}; f.glow = halo(type === 'gold' ? '#ffc040' : type === 'comet' ? '#5cc8ff' : '#ff9a5c', 1, .6); world.add(m, f.glow); flyers.push(f);
  }
  const dropFlyer = f => { world.remove(f.m, f.glow); flyers.splice(flyers.indexOf(f), 1); };
  function addCrystal() { if (crystal || !st.planet) return; const g = st.planet, q = g.spin.quaternion.clone().invert(), p = V(rand(.5, -.5), rand(.42, -.36), 1).normalize().applyQuaternion(q), r = surfaceAt(g.id, p); const m = new T.Mesh(model('k .16 .9 6 @0,.4,0 A!; k .12 .6 5 @.2,.24,.04 r0,0,-24 C!; k .1 .5 5 @-.17,.2,.06 r14,0,24 A!; k .08 .4 5 @.02,.14,-.18 r-28,0,0 W!', {C: '#7cf0ff', A: '#c8fbff'}), paint({glow: .9})); m.position.copy(p).multiplyScalar(r - .01); m.quaternion.setFromUnitVectors(UP, p); m.scale.setScalar(0); g.spin.add(m); crystal = {m, p, r, hits: 0, t: 0, life: 40, bump: 0}; }
  const dropCrystal = () => { if (crystal) { crystal.m.removeFromParent(); crystal = null; } };

  // ───────── backdrop objects per system
  const backdrop = new T.Group(); world.add(backdrop); let homeStar = null, backs = [];
  function dress(sys) {
    backdrop.clear(); backs = []; homeStar = null; world.background = sky(sys); world.backgroundIntensity = 1; const d = SUN[sys]; shared.sun.value.copy(d); sun.position.copy(d).multiplyScalar(5); const L = LIGHT[sys]; sun.color.set(L[0]); sun.intensity = L[1]; hemi.color.set(L[2]); hemi.groundColor.set(L[3]); hemi.intensity = L[4]; shared.rim.value.set(L[2]);
    if (sys === 'ignis') { if (st.stage >= 6) { const h = holeMesh('ignis', '#9ae0ff', '#2f6cff', 15); h.position.set(-13, 7, -26); backdrop.add(h); backs.push(h); } else { homeStar = star(STAGES[st.stage][1], STAGES[st.stage][2], 1.5); homeStar.position.set(-13, 6.6, -26); backdrop.add(homeStar); } }
    if (sys === 'vigil') { const a = star('#ffe08a', '#ff9a2f', 1.7), b = star('#ff9a6a', '#e0402c', 1.05); backdrop.add(a, b); backs.push({twin: [a, b]}); }
    if (sys === 'ton') { const h = holeMesh('ton', '#ffe0b0', '#ff7a3c', 25); h.position.set(-9, 5.6, -27); backdrop.add(h); backs.push(h); }
  }

  // ───────── the planet view
  let station = null, stationKey = '';
  function setStation(levels) {
    const key = levels ? JSON.stringify(levels) : ''; if (key === stationKey) return false; stationKey = key; if (station) { station.removeFromParent(); station.geometry.dispose(); station = null; }
    if (levels) { station = new T.Mesh(model(stationRecipe(levels)).clone(), paint({glow: 1})); station.scale.setScalar(.15); station.bump = 1; world.add(station); } return true;
  }
  function showWorld(id, look, counts, levels) {
    const spin = st.planet?.id === id ? st.planet.spin.quaternion.clone() : null; if (st.planet) { world.remove(st.planet.group); st.planet.dispose(); } dropCrystal(); flyers.slice().forEach(dropFlyer);
    const sys = WORLD[id].sys; if (st.sys !== sys || !world.background || st.dressed !== st.stage) { st.sys = sys; st.dressed = st.stage; dress(sys); }
    st.planet = buildPlanet(id, look, {detail: st.low ? 20 : 34, shadows: !st.low}); if (spin) st.planet.spin.quaternion.copy(spin); world.add(st.planet.group); counts.forEach(([n, lv], i) => st.planet.setCount(i, n, lv, false)); stationKey = '?'; setStation(levels); st.focus = null; st.vel.x = st.vel.y = 0; st.mode = 'world';
  }
  const chunkColors = () => { const w = st.planet.world; return [w.C, w.A, '#fff4d8', st.planet.glow]; };
  function hitPlanet(x, y) {
    ray(x, y, cam); const o = R.origin, d = R.dir, b = o.dot(d), c = o.dot(o) - 1.08 * 1.08, k = b * b - c; if (k < 0) return null; const p = o.clone().addScaledVector(d, -b - Math.sqrt(k)); return p;
  }
  const R = {origin: V(), dir: V()};
  function ray(x, y, c) { tmp.set(x / st.w * 2 - 1, 1 - y / st.h * 2, .5).unproject(c); R.origin.copy(c.position); R.dir.copy(tmp).sub(c.position).normalize(); }
  const project = (p, c) => { tmp.copy(p).project(c); return {x: (tmp.x + 1) / 2 * st.w, y: (1 - tmp.y) / 2 * st.h, z: tmp.z}; };
  function strike(p, {crit = false, over = false, tool = null, quiet = false} = {}) {
    const n = p.clone().normalize(), cols = chunkColors(), k = st.low ? .5 : 1;
    if (quiet) { ring(p, n, cols[1], .16, .35); burst(p, n, cols, 1, 1.1); st.squashV += .5; return; }
    burst(p, n, crit ? ['#ffd23d', '#fff0a8', '#ff9a2f'] : cols, Math.round((crit ? 18 : over ? 7 : 5) * k), crit ? 2.5 : 1.6); spray(p, n, crit ? '#ffc83d' : over ? '#ff8a3c' : cols[0], Math.round((crit ? 34 : 9) * k), crit ? 3.6 : 2.2, crit ? .075 : .05);
    ring(p, n, crit ? '#ffd23d' : over ? '#ff9a4c' : '#ffffff', crit ? .8 : .34, crit ? .6 : .4); if (crit) { ring(p, n, '#ffffff', .5, .4); st.planet.flash.value = .3; }
    st.squashV += crit ? 3.4 : 1.7; st.kick.set(-n.x, -n.y, 0).multiplyScalar(crit ? .07 : .022); shake(crit ? .5 : over ? .14 : .05);
    tmp.set(n.y * .035, -n.x * .035, 0); st.vel.x += n.x * .12; st.vel.y -= n.y * .06;
    if (tool) { const t = tools[ti]; ti = (ti + 1) % tools.length; if (toolText !== tool) { toolText = tool; tools.forEach(q => { q.m.geometry = model(tool); }); } t.t = 0; t.p.copy(p); t.n.copy(n); t.side = p.x > 0 ? -1 : 1; t.big = crit ? 1.35 : 1; t.m.visible = true; }
  }
  const shake = a => { if (st.shakeOn) st.shake = Math.min(1.4, Math.max(st.shake, a)); };
  let lastBig = 0;
  function machineBought(i, owned, level, big) {
    if (big) { const now = performance.now(); if (now - lastBig < 500) big = false; else lastBig = now; }
    const g = st.planet, w = g.world, land = (p, r) => { const at = p ? p.clone().multiplyScalar(r).applyQuaternion(g.spin.quaternion) : V(rand(.7, -.7), 1.2, .5); if (at.z < -.2) return; const n = at.clone().normalize(); ring(at, n, w.C, .3, .5); spray(at, n, w.C, st.low ? 8 : 16, 1.5, .05); shake(.12); on.landed?.(); };
    const spot = g.setCount(i, owned, level, true, land); if (spot?.p && !st.drag) st.focus = {p: spot.p.clone(), t: 0};
    if (big) { ring(V(0, 0, 1.2), V(0, 0, 1), w.C, 2.6, .9); ring(V(0, 0, 1.2), V(0, 0, 1), '#ffffff', 2, .7); for (let k = 0; k < (st.low ? 40 : 90); k++) { const a = rand(6.28); spark(V(Math.cos(a) * 1.15, Math.sin(a) * 1.15, .4), V(Math.cos(a), Math.sin(a), rand(.6)).multiplyScalar(rand(3, 1)), k % 2 ? w.C : '#fff0b0', rand(1.3, .6), .08, 1.8); } g.flash.value = .35; st.squashV += 3; shake(.4); }
  }

  // ───────── the system map
  const mapG = new T.Group(); map.add(mapG); let mapItems = [], mapStar = null, gates = [], collapse = 0;
  const ORBIT = {ignis: [2.7, 3.75, 4.8, 5.85, 6.9], vigil: [3.9, 5.4, 6.9], ton: [4.5, 5.4, 6.3, 7.2, 8.1]};
  function swirl(a, b) { const g = new T.Group(); g.add(new T.Mesh(new T.SphereGeometry(.55, 32, 24), new T.ShaderMaterial({uniforms: {t: shared.time, a: {value: new T.Color(a)}, b: {value: new T.Color(b)}}, vertexShader: 'varying vec3 n; varying vec3 v; void main(){ n = normalize(normalMatrix*normal); vec4 m = modelViewMatrix*vec4(position,1.); v = normalize(-m.xyz); gl_Position = projectionMatrix*m; }', fragmentShader: 'varying vec3 n; varying vec3 v; uniform float t; uniform vec3 a,b; void main(){ float d = 1.-max(dot(n,v),0.); float an = atan(n.y,n.x); float s = sin(an*3.+d*13.-t*2.4); vec3 c = mix(b*.25,a,smoothstep(-.2,.9,s)*(.3+d)); c += a*pow(d,3.)*2.2+vec3(1.)*smoothstep(.25,0.,d)*.5; gl_FragColor = vec4(c,1.); }'})), halo(a, 3.4, .55)); return g; }
  function showMap(sys, info) { // info: {open(id), look(id), vigil, ton, stage}
    mapItems.forEach(x => x.planet?.dispose()); mapG.clear(); mapItems = []; gates = []; collapse = 0; st.mode = 'map'; st.mapSys = sys; map.background = sky(sys); mapStar = new T.Group(); mapG.add(mapStar); mapSun.color.set(LIGHT[sys][0]); mapSun.intensity = 60;
    if (sys === 'ignis') { if (info.stage >= 6) mapStar.add(holeMesh('ignis', '#9ae0ff', '#2f6cff', 5.6)); else mapStar.add(star(STAGES[info.stage][1], STAGES[info.stage][2], .82 + info.stage * .08)); }
    if (sys === 'vigil') { const a = star('#ffe08a', '#ff9a2f', .95), b = star('#ff9a6a', '#e0402c', .62); mapStar.add(a, b); mapStar.twin = [a, b]; }
    if (sys === 'ton') mapStar.add(holeMesh('ton', '#ffe0b0', '#ff7a3c', 11));
    sysWorlds(sys).forEach((w, i) => {
      const r = ORBIT[sys][i], open = info.open(w.id), pts = Array.from({length: 121}, (_, k) => V(Math.cos(k / 120 * 6.2832) * r, 0, Math.sin(k / 120 * 6.2832) * r)), line = new T.Line(new T.BufferGeometry().setFromPoints(pts), open ? new T.LineBasicMaterial({color: w.C, transparent: true, opacity: .42}) : new T.LineDashedMaterial({color: '#aab4e0', transparent: true, opacity: .2, dashSize: .16, gapSize: .16})); line.computeLineDistances(); mapG.add(line);
      const holder = new T.Group(); mapG.add(holder); let planet = null; if (open) { planet = buildPlanet(w.id, info.look(w.id), {detail: st.low ? 9 : 13, mini: true}); holder.add(planet.group); } else holder.add(new T.Mesh(new T.IcosahedronGeometry(1, 3), new T.MeshStandardMaterial({color: '#2a2c4c', roughness: .6, flatShading: true})), atmosphere('#5a68b8', 1.18, .7)); const s = [.46, .44, .45, .48, .5][i] * (sys === 'ignis' ? 1 : 1.12); holder.scale.setScalar(s);
      mapItems.push({w, r, holder, planet, line, open, s, a: i * 2.15 + .6, speed: .16 / (1 + i * .45), hover: 0, pop: info.fresh === w.id ? 0 : 1});
    });
    const gate = (id, obj, x, y, z) => { obj.position.set(x, y, z); mapG.add(obj); gates.push({id, obj}); };
    if (sys === 'ignis') { if (info.vigil) { const g = new T.Group(); g.add(halo('#ffb35c', 3.6, .9), halo('#ffffff', 1.1, 1), new T.Mesh(new T.OctahedronGeometry(.17), new T.MeshBasicMaterial({color: '#fff4d0'}))); g.twinkle = true; gate('vigil', g, 9.4, 2.7, -7.5); } if (info.ton) gate('ton', swirl('#a88aff', '#3c1c8a'), -9.6, 2.1, -6.5); }
    else gate('ignis', sys === 'vigil' ? (() => { const g = new T.Group(); g.add(halo(STAGES[info.stage][2], 3.4, .9), halo('#ffffff', 1, 1)); g.twinkle = true; return g; })() : swirl('#7cc8ff', '#1c3c9a'), -10, 2.4, -7);
    st.mapIn = 0; dropCrystal();
  }
  function mapPick(x, y) { let best = null, bd = 1e9; for (const it of [...mapItems.map(m => ({kind: 'world', id: m.w.id, o: m.holder, r: 46})), ...gates.map(g => ({kind: 'gate', id: g.id, o: g.obj, r: 54})), {kind: 'star', id: st.mapSys, o: mapStar, r: st.mapSys === 'ton' ? 100 : 64}]) { it.o.getWorldPosition(tmp2); const s = project(tmp2, mapCam), d = Math.hypot(s.x - x, s.y - y); if (d < it.r && d < bd) { bd = d; best = it; } } return best; }

  // ───────── the Galaxy, built the first time you open it
  let gal = null, galLow = null;
  function showGalaxy(stateFn, birth) { if (!gal || galLow !== st.low) { gal = createGalaxy({halo, low: st.low}); galLow = st.low; gal.scene.background = sky('galaxy'); const far = twinkles(300); gal.scene.add(far); gal.cam.aspect = st.w / st.h; } st.mode = 'gal'; st.drag = null; dropCrystal(); layout(st.panel, st.lift); gal.enter(stateFn, birth); }

  // ───────── finishing pass: bloom, warp streaks, heat haze, grading
  let composer, bloom, final;
  function pipeline() {
    composer?.dispose(); const rt = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType, samples: st.low ? 0 : 4}); composer = new T.EffectComposer(renderer, rt); pass.scene = world; pass.camera = cam; composer.addPass(pass); if (!st.low) { bloom = new T.UnrealBloomPass(new T.Vector2(256, 256), .55, .45, .88); /* three's blur cuts its bell curve short, which draws boxes around small lights: use a wider, complete one */ [6, 10, 14, 17, 20].forEach((k, i) => { const m = bloom.separableBlurMaterials[i], sg = k / 2.7; m.defines.KERNEL_RADIUS = k; m.uniforms.gaussianCoefficients.value = Array.from({length: k}, (_, j) => Math.exp(-.5 * j * j / (sg * sg))); m.needsUpdate = true; }); const hp = bloom.materialHighPassFilter; /* one runaway pixel must never wash out the whole screen */ hp.fragmentShader = hp.fragmentShader.replace(/vec4 texel = texture2D\( ?tDiffuse, ?vUv ?\);/, 'vec4 texel = min(max(texture2D(tDiffuse, vUv), vec4(0.)), vec4(1.7));'); hp.needsUpdate = true; composer.addPass(bloom); } else bloom = null;
    final = new T.ShaderPass({uniforms: {tDiffuse: {value: null}, t: shared.time, warp: {value: 0}, tunnel: {value: 0}, heat: {value: 0}, flash: {value: 0}, ctr: {value: new T.Vector2(.5, .5)}, asp: {value: 1}, tint: {value: new T.Color('#8a7bff')}}, vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec2 u; uniform sampler2D tDiffuse; uniform float t,warp,tunnel,heat,flash,asp; uniform vec2 ctr; uniform vec3 tint; ${NOISE}
      void main(){ vec2 d = u-ctr; vec2 q = u; if(heat>0.) q += vec2(sin(u.y*42.+t*7.),cos(u.x*38.+t*6.))*.0011*heat*smoothstep(.15,.6,length(d)); vec3 c = vec3(0.);
      if(warp>.002){ for(int i=0;i<12;i++){ float k = 1.-warp*.55*(float(i)+hash(vec3(u*900.,t)))/12.; vec2 p = ctr+(q-ctr)*k; c += vec3(texture2D(tDiffuse,ctr+(q-ctr)*(k-warp*.03)).r,texture2D(tDiffuse,p).g,texture2D(tDiffuse,ctr+(q-ctr)*(k+warp*.03)).b); } c /= 12.; } else c = texture2D(tDiffuse,q).rgb;
      if(tunnel>.002){ vec2 e = d*vec2(asp,1.); float r = length(e)+.001, a = atan(e.y,e.x); float z = .35/r+t*3.4; float s = pow(vn(vec3(a*7.,z*1.3,1.)),2.)*1.5+pow(vn(vec3(a*22.,z*3.,4.)),6.)*5.; vec3 w = mix(tint*.4,tint+.3,s)*s*smoothstep(0.,.4,r)+vec3(1.,.96,.9)*smoothstep(.22,0.,r)*1.4; c = mix(c,w,tunnel); }
      c += vec3(1.,.36,.06)*heat*smoothstep(.32,.95,length(d*vec2(asp*.8,1.)))*(.34+.07*sin(t*9.)); c *= 1.-.32*smoothstep(.45,1.15,length(d)); float l = max(c.r,max(c.g,c.b)); c = mix(c,1.-exp(-c*1.15),smoothstep(.55,1.5,l)); c = mix(vec3(dot(c,vec3(.3,.59,.11))),c,1.08); c = mix(c,vec3(1.),flash);
      gl_FragColor = vec4(mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)),1.); }`}); final.renderToScreen = true; composer.addPass(final);
  }
  const pass = new T.RenderPass(world, cam);
  function resize() {
    st.w = innerWidth; st.h = innerHeight; const area = st.w * st.h, ratio = Math.min(devicePixelRatio || 1, st.low ? 1 : 2, Math.sqrt((st.low ? 1.1e6 : 4.2e6) / area)); renderer.setPixelRatio(ratio); renderer.setSize(st.w, st.h, false); composer.setPixelRatio(ratio); composer.setSize(st.w, st.h); bloom?.setSize(st.w * ratio / 2, st.h * ratio / 2);
    for (const c of [cam, mapCam, ...(gal ? [gal.cam] : [])]) c.aspect = st.w / st.h; shared.px.value = st.h * ratio * 1.6; layout(st.panel);
  }
  function layout(panel, lift = 0) { st.panel = panel; st.lift = lift; for (const c of [cam, mapCam, ...(gal ? [gal.cam] : [])]) c.setViewOffset(st.w, st.h, panel / 2, lift, st.w, st.h); final.uniforms.ctr.value.set((st.w - panel) / 2 / st.w, .5 + lift / st.h); final.uniforms.asp.value = st.w / st.h; mapFit(); gal?.fit(st.w, st.h, st.galSide || 0); }
  let mapDist = 16; const mapFit = () => { const need = 10.6, a = (st.w - st.panel) / st.h, t = Math.tan(18 * Math.PI / 180); mapDist = clamp(Math.max(need / (t * a), ORBIT[st.mapSys || 'ignis'].at(-1) * 3.05), 15, 44); st.fit = clamp(1.62 / (Math.tan(16 * Math.PI / 180) * Math.min(1, a)), 5.6, 14); st.zoomTo = clamp(st.zoomTo, st.fit * .72, st.fit * 1.5); };

  // ───────── input
  const pointer = {x: 0, y: 0, id: null};
  canvas.addEventListener('pointerdown', e => {
    if (st.lock || e.button && st.mode !== 'gal') return; const x = e.clientX, y = e.clientY; pointer.id = e.pointerId; st.drag = {x, y, sx: x, sy: y, moved: 0, turn: e.button > 0 || e.shiftKey};
    if (st.mode !== 'world') return;
    for (const f of flyers) { const s = project(f.m.position, cam); if (Math.hypot(s.x - x, s.y - y) < 58) { const p = f.m.position.clone(), n = V(0, 0, 1), gold = f.type === 'gold'; burst(p, n, gold ? ['#ffd23d', '#fff0a8', '#ff9a2f'] : ['#8ae4ff', '#ffffff', '#c8a8ff'], gold ? 40 : 20, 2.4); spray(p, n, gold ? '#ffc83d' : '#8ae4ff', gold ? 70 : 34, 3.6, .08); ring(p, n, gold ? '#ffd23d' : '#8ae4ff', gold ? 1.5 : .9, .6); ring(p, n, '#ffffff', .6, .4); shake(gold ? .7 : .35); dropFlyer(f); st.drag = null; on.flyer(f.type, s.x, s.y); return; } }
    if (crystal) { crystal.m.getWorldPosition(tmp2); const front = tmp2.z > .1, s = project(tmp2.multiplyScalar(1.05), cam); if (front && Math.hypot(s.x - x, s.y - y) < 48) { crystal.hits++; crystal.bump = 1; crystal.life = 30; const p = crystal.m.getWorldPosition(V()), n = p.clone().normalize(), done = crystal.hits >= (st.oneTap ? 1 : 3); burst(p, n, ['#c8fbff', '#7cf0ff', '#ffffff'], done ? 30 : 7, done ? 2.6 : 1.5); spray(p, n, '#9af4ff', done ? 50 : 14, done ? 3.4 : 2, .07); ring(p, n, '#9af4ff', done ? 1 : .35, .5); shake(done ? .45 : .12); on.crystal(done ? 3 : crystal.hits, s.x, s.y); if (done) dropCrystal(); st.drag = null; return; } }
    const p = hitPlanet(x, y); if (p) { st.drag.planet = true; on.tap(p, x, y); }
  });
  addEventListener('pointermove', e => { pointer.x = e.clientX; pointer.y = e.clientY; pointer.over = e.target === canvas; const d = st.drag; if (!d) return; const dx = e.clientX - d.x, dy = e.clientY - d.y; d.x = e.clientX; d.y = e.clientY; d.moved += Math.abs(dx) + Math.abs(dy); if (st.mode === 'world' && d.moved > 7) { st.vel.x = dx * .32; st.vel.y = dy * .32; st.focus = null; } if (st.mode === 'gal' && gal && d.moved > 5) d.turn ? gal.orbit(dx, dy) : gal.pan(dx, dy, st.w, st.h); if (st.mode === 'map') { st.mapYaw = (st.mapYaw || 0) + dx * .004; st.mapTilt = clamp((st.mapTilt ?? .52) + dy * .003, .25, 1.25); } });
  addEventListener('pointerup', e => { const d = st.drag; st.drag = null; if (d && st.mode === 'map' && d.moved < 8) { const hit = mapPick(e.clientX, e.clientY); if (hit) on.pick(hit); } if (d && st.mode === 'gal' && !d.turn && d.moved < 8 && e.target === canvas) on.star?.(gal.pick(e.clientX, e.clientY, st.w, st.h)); }); canvas.addEventListener('contextmenu', e => e.preventDefault()); addEventListener('pointercancel', () => { st.drag = null; });
  canvas.addEventListener('wheel', e => { if (st.mode === 'gal' && !st.lock) gal.zoom(Math.sign(e.deltaY), e.clientX, e.clientY, st.w, st.h); if (st.mode === 'world') st.zoomTo = clamp(st.zoomTo * (1 + Math.sign(e.deltaY) * .08), st.fit * .72, st.fit * 1.5); }, {passive: true});

  // ───────── frame
  const spinQ = new T.Quaternion(), white = {v: 0};
  function frame(dt) {
    st.t += dt; shared.time.value = st.t; const t = st.t; st.over += (st.overTo - st.over) * Math.min(1, dt * 5); st.shake = Math.max(0, st.shake - dt * 2.4); white.v = Math.max(0, white.v - dt * 1.7);
    if (st.mode === 'world' && st.planet) {
      const g = st.planet; st.arrive = Math.min(1, st.arrive + dt / 1.5); const a = 1 - (1 - st.arrive) ** 4;
      st.squashV += (-st.squash * 260 - st.squashV * 15) * dt; st.squash += st.squashV * dt; const q = clamp(st.squash, -.16, .16); g.group.scale.set(1 + q * .6, 1 + q * .6, 1 - q * 1.2); g.group.scale.multiplyScalar(.2 + .8 * a);
      if (st.focus && !st.drag) { const f = st.focus; f.t += dt; tmp.copy(f.p).applyQuaternion(g.spin.quaternion); Q.setFromUnitVectors(tmp, tmp2.set(-.16, .2, .97).normalize()); spinQ.identity().slerp(Q, 1 - Math.exp(-dt * 4.2)); g.spin.quaternion.premultiply(spinQ); st.vel.x *= .9; st.vel.y *= .9; if (f.t > 1.1) st.focus = null; }
      else { const idle = st.drag?.planet && st.drag.moved > 7 ? 0 : .11 + st.over * .5; Q.setFromAxisAngle(UP, (st.vel.x + idle) * dt); g.spin.quaternion.premultiply(Q); Q.setFromAxisAngle(tmp.set(1, 0, 0), st.vel.y * dt); g.spin.quaternion.premultiply(Q); const k = Math.exp(-dt * 3.4); st.vel.x *= k; st.vel.y *= k; }
      g.update(dt, t);
      if (station) { const b = station.bump = Math.max(0, station.bump - dt * 1.4), o = t * .1 + .7; station.position.set(Math.cos(o) * 1.72, .62 + Math.sin(t * .5) * .03, Math.sin(o) * 1.72); station.rotation.set(.1, -o, .18); station.scale.setScalar(.15 * (1 + Math.sin(b * 12) * b * .5)); }
      st.zoom += (st.zoomTo - st.zoom) * Math.min(1, dt * 6); st.kick.multiplyScalar(Math.exp(-dt * 9)); const z = st.zoom + (1 - a) * 16, sh = st.shake * st.shake * .09, px = (pointer.x / st.w - .5) * .16, py = (pointer.y / st.h - .5) * .12; cam.position.set(px + st.kick.x + Math.sin(t * 61) * sh, -py + st.kick.y + Math.cos(t * 53) * sh, z); cam.lookAt(px * .3, -py * .3, 0); cam.rotation.z += Math.sin(t * 47) * sh * .3;
      heat.intensity = st.over * (7 + Math.sin(t * 14) * 2); shared.rim.value.set(LIGHT[st.sys][2]).lerp(C.set('#ff7a2c').multiplyScalar(1.5), st.over);
      if (st.over > .3 && !st.low || st.over > .5 && Math.random() < .4) for (let i = 0; i < 3; i++) { const a2 = rand(6.28); spark(V(Math.cos(a2) * 1.15, Math.sin(a2) * 1.15, rand(.5, -.3)), V(Math.cos(a2) * .5, .9 + rand(.8), 0), Math.random() < .5 ? '#ff8a2c' : '#ffd04c', rand(1.2, .5), .06, .6); }
      for (const b of backs) { if (b.twin) { const o = t * .07; b.twin[0].position.set(-12.4 + Math.cos(o) * 1.6, 6.4 + Math.sin(o) * .5, -26); b.twin[1].position.set(-12.4 - Math.cos(o) * 3.3, 6.4 - Math.sin(o) * 1.2, -26 + Math.sin(o) * 3); } else b.quaternion.copy(cam.quaternion); }
      for (const f of flyers.slice()) { f.t += dt / f.d; if (f.t > 1) { const type = f.type; dropFlyer(f); on.missed?.(type); continue; } const p = f.m.position.lerpVectors(f.a, f.b, f.t); p.y += Math.sin(f.t * Math.PI) * f.bend; const s = f.s * (1 + (f.type === 'gold' ? .1 * Math.sin(t * 9) : 0)); f.m.scale.setScalar(s * st.zoom / 6.3); f.m.rotation.set(t * 1.3, t * 1.7, 0); f.glow.position.copy(p); f.glow.scale.setScalar(s * (6 + Math.sin(t * 6))); const col = f.type === 'gold' ? '#ffc040' : f.type === 'comet' ? '#7cd8ff' : '#ff9a5c'; for (let i = 0; i < 2; i++) spark(p, tmp.set((f.a.x - f.b.x) * .06 + rand(.2, -.2), rand(.2, -.2), 0), col, rand(1.1, .4), f.type === 'rock' ? .06 : .12, .8); }
      if (crystal) { const c = crystal; c.t += dt; c.life -= dt; c.bump = Math.max(0, c.bump - dt * 4); if (c.life < 0) dropCrystal(); else { const s = .3 * Math.min(1, c.t * 3) * (1 + c.bump * .4 * Math.sin(c.bump * 9)) * (1 + .06 * Math.sin(t * 5)) * Math.min(1, c.life); c.m.scale.setScalar(s); if (Math.random() < .25) { c.m.getWorldPosition(tmp2); if (tmp2.z > 0) spark(tmp2.multiplyScalar(1.1), tmp.set(rand(.3, -.3), .5, .2), '#a8f8ff', .9, .06, 1); } } }
    } else if (st.mode === 'map') {
      st.mapIn = Math.min(1, (st.mapIn || 0) + dt / 1.2); const a = 1 - (1 - st.mapIn) ** 3, yaw = (st.mapYaw || 0) + t * .01, tilt = st.mapTilt ?? .62, d = mapDist * (.35 + .65 * a) * (1 - collapse * .3); mapCam.position.set(Math.sin(yaw) * Math.cos(tilt) * d, Math.sin(tilt) * d, Math.cos(yaw) * Math.cos(tilt) * d); const sh = st.shake * st.shake * .25; mapCam.position.x += Math.sin(t * 60) * sh; mapCam.position.y += Math.cos(t * 51) * sh; mapCam.lookAt(0, 0, 0);
      const c = collapse, hov = mapPick(pointer.x, pointer.y); canvas.style.cursor = hov ? 'pointer' : 'grab';
      for (const m of mapItems) { m.a += dt * m.speed; const r = m.r * (1 - ease(c)) , an = m.a + c * c * 9; m.hover += ((hov?.id === m.w.id ? 1 : 0) - m.hover) * Math.min(1, dt * 10); m.pop = Math.min(1, m.pop + dt * .9); m.holder.position.set(Math.cos(an) * r, 0, Math.sin(an) * r); m.holder.scale.setScalar(Math.max(.001, m.s * (1 + m.hover * .25) * (1 - c * .8) * (m.pop < 1 ? 1 + Math.exp(-m.pop * 5) * Math.sin(m.pop * 20) * .6 - (1 - m.pop) ** 6 : 1))); m.holder.rotation.y += dt * .2; m.planet?.update(dt, t); m.line.material.opacity = (m.open ? .42 + m.hover * .4 : .2) * (1 - c); }
      mapStar.scale.setScalar((1 + c * c * 1.6) * (c > .75 ? 1 + Math.sin(t * 70) * .05 : 1)); mapStar.traverse(o => { if (o.face) o.quaternion.copy(mapCam.quaternion); }); if (mapStar.twin) { const o = t * .25; mapStar.twin[0].position.set(Math.cos(o) * .75, 0, Math.sin(o) * .75); mapStar.twin[1].position.set(-Math.cos(o) * 1.5, 0, -Math.sin(o) * 1.5); }
      for (const g of gates) { g.obj.visible = c < .1; g.obj.scale.setScalar((hov?.id === g.id ? 1.25 : 1) * (g.obj.twinkle ? 1 + .22 * Math.sin(t * 2.3) : 1)); }
    }
    else if (st.mode === 'gal') { gal.update(dt, t); if (!st.drag) { const h = pointer.over && !st.lock ? gal.pick(pointer.x, pointer.y, st.w, st.h) : null; if (h !== gal.v.hover) { gal.v.hover = h; on.hoverStar?.(h); } canvas.style.cursor = h ? 'pointer' : 'grab'; } else canvas.style.cursor = 'grabbing'; }
    // effects
    const target = st.hud; let live = 0;
    for (let i = 0; i < NC; i++) { const c = chunks[i]; if (!c.life) continue; live++; c.t += dt; if (c.t < c.hold || c.life === 2) { c.v.multiplyScalar(Math.exp(-dt * 2.4)); c.v.y -= dt * 1.2; c.p.addScaledVector(c.v, dt); if (c.life === 2 && c.t > 1) { c.life = 0; } } else { if (!c.from) c.from = c.p.clone(); const u = Math.min(1, (c.t - c.hold) / .42), k = u * u; c.p.lerpVectors(c.from, target, k); c.p.x += Math.sin(u * 3.14) * .12 * ((i % 7) / 3 - 1); if (u >= 1) { c.life = 0; on.arrive?.(); } }
      const s = c.life ? c.s * Math.min(1, c.t * 12) : 0; M.compose(c.p, Q.setFromAxisAngle(tmp.set(1, .6, .3).normalize(), c.a.x + c.t * 9), S3.set(s, s, s)); chunkMesh.setMatrixAt(i, M); } if (live) chunkMesh.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < NS; i++) { const s = sv[i]; if (s.life <= 0) { sc[i * 4 + 3] = 0; ss[i] = 0; continue; } s.life -= dt; const k = Math.exp(-dt * s.drag); s.v.multiplyScalar(k); s.v.y -= s.grav * dt; sp[i * 3] += s.v.x * dt; sp[i * 3 + 1] += s.v.y * dt; sp[i * 3 + 2] += s.v.z * dt; const f = Math.max(0, s.life / s.max); sc.set([s.c.r, s.c.g, s.c.b, f * 1.3], i * 4); ss[i] = s.size * (.35 + .65 * f) * .62; } for (const k in sg.attributes) sg.attributes[k].needsUpdate = true;
    for (const r of rings) if (r.m.visible) { r.t += dt; const u = r.t / r.d; if (u >= 1) r.m.visible = false; else { r.m.scale.setScalar(r.size * (.1 + .9 * (1 - (1 - u) ** 3))); r.m.material.opacity = (1 - u) ** 1.5 * .9; } }
    for (const k of tools) if (k.m.visible) { k.t += dt; const u = k.t / .3; if (u >= 1) { k.m.visible = false; continue; } const hit = Math.min(1, u / .22), out = clamp((u - .3) / .7), s = .3 * k.big * (1 - out * out); k.m.position.copy(k.p).addScaledVector(k.n, .06 + (1 - hit) * .3 + out * .35); k.m.position.x += k.side * .1; k.m.rotation.set(-.2, k.side * -.5, k.side * (1.0 - hit * 1.75 + out * .7)); k.m.scale.setScalar(Math.max(.001, s)); }
    if (st.mode !== 'map' && st.mode !== 'gal' && canvas.style.cursor) canvas.style.cursor = '';
    // black holes refresh their picture only while they're on screen
    for (const k in holes) { const h = holes[k], seen = st.mode === 'map' ? st.mapSys === k : st.sys === k; if (seen && (h.live++ % (st.low ? 20 : 3) === 0)) { renderer.setRenderTarget(h.rt); renderer.render(h.s, h.c); renderer.setRenderTarget(null); } }
    pass.scene = st.mode === 'map' ? map : st.mode === 'gal' ? gal.scene : world; pass.camera = st.mode === 'map' ? mapCam : st.mode === 'gal' ? gal.cam : cam; fx.visible = st.mode === 'world'; const u = final.uniforms; u.warp.value = st.warp; u.tunnel.value = st.tunnel; u.heat.value = st.mode === 'world' ? st.over : 0; u.flash.value = clamp(white.v); if (bloom) bloom.strength = st.mode === 'gal' ? .5 : .55 - st.over * .12; composer.render(dt);
  }

  const tween = (d, fn) => new Promise(done => { const s = performance.now(); const go = () => { const u = Math.min(1, (performance.now() - s) / 1000 / d); fn(u); if (u < 1) (document.hidden ? setTimeout : requestAnimationFrame)(go, 16); else done(); }; go(); });
  async function warp(swap, {long = false, tint = '#8a7bff'} = {}) {
    if (st.lock) return; st.lock = true; final.uniforms.tint.value.set(tint); await tween(long ? .7 : .34, u => { st.warp = u * u * 1.1; if (long) st.tunnel = ease(clamp(u * 1.6 - .6)); }); if (long) await tween(1.1, () => {}); swap(); st.arrive = 0; await tween(long ? .8 : .5, u => { st.warp = (1 - u) ** 2 * 1.1; st.tunnel = long ? 1 - ease(clamp(u * 1.5)) : 0; }); st.warp = st.tunnel = 0; st.lock = false;
  }
  async function supernova(swap) { st.lock = true; await tween(3.1, u => { collapse = u; st.shake = u * 1.1; st.warp = u ** 6 * .5; }); white.v = 1.7; swap(); st.warp = 1; await tween(1.2, u => { st.warp = (1 - u) ** 2; }); st.warp = 0; st.lock = false; }
  function setLow(low) { if (st.low === low && composer) return; st.low = low; sun.castShadow = !low; renderer.shadowMap.enabled = !low; pipeline(); resize(); }
  function setHud(x, y) { tmp.set(x / st.w * 2 - 1, 1 - y / st.h * 2, .5).unproject(cam).sub(cam.position).normalize(); st.hud.copy(cam.position).addScaledVector(tmp, st.zoom - 1.6); }
  const quat = new T.Quaternion();
  return {st, frame, showGalaxy, get gal() { return gal; }, resize, layout, setLow, setHud, showWorld, setStation, showMap, warp, supernova, strike, shake, machineBought, addFlyer, addCrystal, hasCrystal: () => !!crystal, flash: v => { white.v = Math.max(white.v, v); }, setCount: (...a) => st.planet?.setCount(...a),
    burstAt(x, y, colors, n = 20, speed = 2.4) { ray(x, y, cam); const p = R.origin.clone().addScaledVector(R.dir, st.zoom - 1.4); burst(p, V(0, 0, 1), colors, n, speed, false); spray(p, V(0, 0, 1), colors[0], n, speed * 1.4, .07); },
    autoPoint: () => { const p = V(rand(.6, -.6), rand(.5, -.4), 1).normalize().multiplyScalar(1.05); return {p, ...project(p, cam)}; }, planetScreen: () => { const a = project(V(), cam), b = project(tmp2.set(0, 1, 0), cam); return {x: a.x, y: a.y, r: Math.abs(b.y - a.y)}; },
    mapLabels: () => [...mapItems.map(m => { m.holder.getWorldPosition(tmp2); tmp2.y -= m.s * 1.5; return {id: m.w.id, open: m.open, ...project(tmp2, mapCam)}; }), ...gates.map(g => { g.obj.getWorldPosition(tmp2); tmp2.y -= .85; return {gate: g.id, ...project(tmp2, mapCam)}; })],
    get flyers() { return flyers.length; }, debug: {get white() { return white.v; }, get bloom() { return bloom; }, flyers, get crystal() { return crystal; }, project, cam, quat, renderer}};
}
