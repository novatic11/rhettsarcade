// Black holes that really sit in the scene. For every pixel, a ray of light is followed through curved space (Schwarzschild,
// with the horizon at radius 1). It falls in, passes through the glowing disk, or escapes in a new direction, and then it
// shows whatever is there. The stars behind the hole and the worlds circling it are drawn first, each into a picture of
// their own; a bent ray picks up the worlds where it crosses their orbits, and the stars once it has got away.
import * as T from '../vendor/three.js';

const REACH = 12; // how far from the center light is bent, in horizon radii
const BEHIND = 1.2; // a world this far past the hole, in world units, is seen through it; until then it is drawn as usual
const VERT = `uniform float size; uniform vec3 mid,fwd; varying vec3 at;
void main(){ vec3 r = vec3(viewMatrix[0][0],viewMatrix[1][0],viewMatrix[2][0]), u = vec3(viewMatrix[0][1],viewMatrix[1][1],viewMatrix[2][1]); at = mid+(r*position.x+u*position.y)*size; gl_Position = projectionMatrix*viewMatrix*vec4(at,1.); vec4 q = projectionMatrix*viewMatrix*vec4(at+fwd*${BEHIND + .15},1.); gl_Position.z = q.z/q.w*gl_Position.w; }`;
const FRAG = noise => `varying vec3 at; uniform vec3 mid,a,b,ax,ay,az; uniform float t,unit; uniform mat4 vp; uniform samplerCube sky; uniform sampler2D behind,worlds; uniform float orbits; uniform vec3 fwd; ${noise}
// The disk turns faster near the middle. Two copies fade in and out in turn, so the swirl never winds itself into stripes.
float gas(vec3 c, float d, float ph, float seed){ float an = atan(c.z,c.x)+ph*26./pow(d,1.5); vec2 q = vec2(cos(an),sin(an))*d; return vn(vec3(q*.95,d*2.4+seed))*.62+vn(vec3(q*2.3,d*6.+seed))*.38; }
vec4 disk(vec3 c, vec3 v){
  float d = length(c), k = t/22., f = fract(k), h = fract(k+.5), m = abs(f*2.-1.); float w = mix(gas(c,d,f,floor(k)*7.),gas(c,d,h,floor(k+.5)*7.+3.),m);
  float bands = .55+.45*sin(d*7.+w*4.); float dens = smoothstep(2.4,3.,d)*smoothstep(9.,4.6,d)*(.35+.65*bands)*(.55+.7*w);
  // Gas coming toward you looks brighter and whiter, gas moving away dimmer and redder; light also loses strength climbing out.
  float sp = sqrt(.5/(d-1.)), toward = dot(cross(c,vec3(0.,1.,0.))/d,-normalize(v)); float g = sqrt(1.-sp*sp)/(1.-sp*toward)*sqrt(1.-1./d);
  float shine = clamp(pow(g*1.3,1.7),.25,1.75); vec3 e = mix(a+.35,b,smoothstep(2.6,7.5,d+(1.-g)*1.6))*dens*shine*1.6; return vec4(e,min(dens*.85,1.)); }
// A ray crossing the plane of the orbits at c. Close beside the hole the worlds are drawn straight, so nothing jumps as it goes behind.
void meet(vec3 c, vec2 self, float k, float zs, inout vec3 col, inout float clear){ float z = dot(c,fwd); if(z<-1.||dot(c,c)>120.) return; vec4 s = vp*vec4(c+mid,1.); if(s.w<=0.) return; vec2 u = mix(self,s.xy/s.w*.5+.5,k*smoothstep(${BEHIND},${BEHIND + 4},max(z,zs))); if(u.x<0.||u.y<0.||u.x>1.||u.y>1.) return; vec4 o = texture2D(worlds,u); col += o.rgb*clear; clear *= 1.-min(o.a,1.); }
void main(){
  vec3 eye = (cameraPosition-mid)/unit, dir = normalize(at-cameraPosition); float along = -dot(eye,dir), near2 = dot(eye,eye)-along*along; float miss = sqrt(max(near2,0.)); if(miss>${REACH}.) discard;
  float start = max(0.,along-sqrt(${REACH * REACH}.-near2)); mat3 M = mat3(ax,ay,az); vec3 p = (eye+dir*start)*M, v = dir*M; vec3 L = cross(p,v); float h2 = dot(L,L); vec3 col = vec3(0.); float clear = 1.; bool out_ = false;
  float k = smoothstep(${REACH}.,${(REACH * .6).toFixed(1)},miss); vec4 me = vp*vec4(at,1.); vec2 self = me.xy/me.w*.5+.5; vec3 lift = vec3(ax.y,ay.y,az.y); float ts = -eye.y/dir.y, zs = ts>0. ? dot(eye+dir*ts,fwd)*unit : 99.; // where the ray would have met the orbits had it gone straight
  for(int i=0;i<STEPS;i++){ float R = length(p); if(R<1.) break; if(R>${REACH}.01&&dot(p,v)>0.){ out_ = true; break; }
    float dt = clamp(R*GROW,.03,1.4); v += -1.5*h2*p/pow(R,5.)*dt; vec3 n = p+v*dt;
    if(p.y*n.y<0.){ vec3 c = mix(p,n,p.y/(p.y-n.y)); float d = length(c); if(d>2.4&&d<9.){ vec4 e = disk(c,v); col += e.rgb*clear; clear *= 1.-e.a; } }
    if(orbits>0.){ float y0 = dot(lift,p), y1 = dot(lift,n); if(y0*y1<0.) meet(M*mix(p,n,y0/(y0-y1))*unit,self,k,zs,col,clear); }
    p = n; }
  if(out_){ // bending eases off toward the rim, so the picture joins the untouched sky without a seam
    if(orbits>0.){ float s = -dot(lift,p)/dot(lift,v); if(s>0.) meet(M*(p+v*s)*unit,self,k,zs,col,clear); }
    vec3 w = normalize(mix(dir,normalize(M*v),k)); vec3 q = mix(eye+dir*(along+sqrt(${REACH * REACH}.-near2)),M*p,k)*unit+mid+w*1e5;
    vec3 far = textureCube(sky,w).rgb; vec4 s = vp*vec4(q,1.); if(s.w>0.){ vec2 u = s.xy/s.w*.5+.5; vec2 e = smoothstep(vec2(0.),vec2(.015),u)*smoothstep(vec2(0.),vec2(.015),1.-u); far = mix(far,texture2D(behind,clamp(u,0.,1.)).rgb,e.x*e.y); }
    col += far*clear; }
  gl_FragColor = vec4(min(col,vec3(8.)),1.); }`;

export function createHoles(renderer, noise, time) {
  const rt = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType}), rtW = new T.WebGLRenderTarget(4, 4, {type: T.HalfFloatType}), F = new T.Vector3(), cam = new T.PerspectiveCamera(), mid = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), s = new T.Vector3();
  // How finely each ray is followed. It can change while the hole is showing, when the game drops to low quality.
  function quality(m, low) { m.material.defines = {STEPS: low ? 56 : 110, GROW: low ? '.16' : '.085'}; m.material.needsUpdate = true; }
  // from: the direction the hole is first seen from. The disk is set nearly edge-on to it, leaning a little to one side.
  function make(a, b, width, from, low) {
    const c = from.clone().normalize(), up = new T.Vector3(0, 1, 0).addScaledVector(c, -c.y).normalize(), n = up.multiplyScalar(Math.cos(.17)).addScaledVector(c, Math.sin(.17)).applyAxisAngle(c, .21).normalize();
    X.crossVectors(n, c).normalize(); Z.crossVectors(X, n);
    const u = {t: time, a: {value: new T.Color(a)}, b: {value: new T.Color(b)}, ax: {value: X.clone()}, ay: {value: n}, az: {value: Z.clone()}, mid: {value: new T.Vector3()}, unit: {value: 1}, size: {value: 1}, vp: {value: new T.Matrix4()}, sky: {value: null}, behind: {value: rt.texture}, worlds: {value: rtW.texture}, orbits: {value: 0}, fwd: {value: new T.Vector3()}};
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({uniforms: u, vertexShader: VERT, fragmentShader: FRAG(noise), defines: {}})); quality(m, low); m.frustumCulled = false; m.hole = true; m.unit = width / 20.8;
    m.onBeforeRender = (_, scene, view) => { m.getWorldPosition(mid); m.getWorldScale(s); const unit = m.unit * s.x, far = mid.distanceTo(view.position), R = REACH * unit; view.getWorldDirection(u.fwd.value); u.mid.value.copy(mid); u.unit.value = unit; u.size.value = R * (far > R * 1.15 ? far / Math.sqrt(far * far - R * R) : 2.1) * 1.01; u.vp.value.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse); u.sky.value = scene.background; m.material.uniformsNeedUpdate = true; };
    return m;
  }
  // Draws everything farther away than the hole. Moving the near edge of the view back to the hole cuts off what is in front.
  function look(hole, scene, view, hide = [], worlds = null, stars = null) {
    hole.updateWorldMatrix(true, false); hole.getWorldPosition(mid); view.updateMatrixWorld(); cam.copy(view); view.getWorldDirection(X); cam.near = Math.max(view.near, X.dot(mid.sub(view.position))); cam.updateProjectionMatrix();
    const was = hide.map(o => o.visible), auto = renderer.shadowMap.autoUpdate; hide.forEach(o => { o.visible = false; }); hole.visible = false; hole.material.uniforms.orbits.value = worlds ? 1 : 0; if (worlds) worlds.visible = false; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, cam);
    if (worlds) { const sky = scene.background, a = renderer.getClearAlpha(); scene.background = null; stars.visible = false; worlds.visible = true; renderer.setClearAlpha(0); renderer.setRenderTarget(rtW); renderer.clear(); renderer.render(scene, cam); renderer.setClearAlpha(a); scene.background = sky; stars.visible = true; }
    renderer.setRenderTarget(null); renderer.shadowMap.autoUpdate = auto; hole.visible = true; hide.forEach((o, i) => { o.visible = was[i]; });
  }
  // Where a world behind the hole appears to be, as an offset in world units across the view: the same walk as the shader's,
  // for one ray, repeated until it arrives at the world. Labels and clicks use it.
  const e = new T.Vector3(), d = new T.Vector3(), q = new T.Vector3(), v = new T.Vector3(), was = new T.Vector3(), hit = new T.Vector3(), L = new T.Vector3(), aim = new T.Vector3(), ease = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  function walk(eye, dir, unit, up) { // the first crossing of the orbits behind the hole, or null
    const along = -eye.dot(dir), gap2 = eye.lengthSq() - along * along; if (gap2 > REACH * REACH) return null; q.copy(eye).addScaledVector(dir, Math.max(0, along - Math.sqrt(REACH * REACH - gap2))); v.copy(dir); const h2 = L.crossVectors(q, v).lengthSq();
    for (let i = 0; i < 110; i++) { const R = q.length(); if (R < 1) return null; const free = R > REACH + .01 && q.dot(v) > 0, dt = free ? 1e3 : Math.min(1.4, Math.max(.03, R * .085)); if (!free) v.addScaledVector(q, -1.5 * h2 / R ** 5 * dt); was.copy(q); q.addScaledVector(v, dt); if (was.y * q.y < 0) { hit.lerpVectors(was, q, was.y / (was.y - q.y)); if (hit.dot(up) > 0) return hit.multiplyScalar(unit); } if (free) return null; }
    return null;
  }
  function appear(hole, view, at, out) { // at: a world's place. out: where to look for it
    hole.getWorldPosition(mid); hole.getWorldScale(s); const unit = hole.unit * s.x; view.getWorldDirection(F); out.copy(at); if (L.copy(at).sub(mid).dot(F) <= 0) return out;
    e.copy(view.position).sub(mid).divideScalar(unit); const deep = Z.copy(at).sub(view.position).dot(F); aim.copy(at);
    for (let i = 0; i < 12; i++) {
      d.copy(aim).sub(view.position).normalize(); const along = -e.dot(d), miss = Math.sqrt(Math.max(0, e.lengthSq() - along * along)), h = walk(e, d, unit, F);
      if (!h) { if (miss >= REACH) break; X.copy(e).addScaledVector(d, along).normalize(); aim.addScaledVector(X, unit * .7); continue; }
      const ts = -e.y / d.y, z = Math.max(h.dot(F), ts > 0 ? X.copy(e).addScaledVector(d, ts).dot(F) * unit : 99), k = ease(REACH, REACH * .6, miss) * ease(BEHIND, BEHIND + 4, z); h.add(mid).sub(view.position); h.multiplyScalar(deep / h.dot(F)).add(view.position); Y.copy(aim).lerp(h, k); aim.addScaledVector(Y.sub(at), -.6); }
    return out.copy(aim);
  }
  // Whether a world is far enough past the hole, and wholly inside the bent part of the view, to be seen only through it.
  const past = (hole, view, at, size) => { hole.getWorldPosition(mid); hole.getWorldScale(s); view.getWorldDirection(F); if (L.copy(at).sub(mid).dot(F) <= BEHIND) return false; d.copy(at).sub(view.position).normalize(); e.copy(view.position).sub(mid); const along = -e.dot(d); return Math.sqrt(Math.max(0, e.lengthSq() - along * along)) + size < REACH * hole.unit * s.x; };
  return {make, quality, look, appear, past, resize(w, h) { for (const x of [rt, rtW]) x.setSize(Math.max(4, Math.round(w)), Math.max(4, Math.round(h))); }};
}
