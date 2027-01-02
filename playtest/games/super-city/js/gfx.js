// How the city looks: sky, sunlight, windows with rooms behind them, water, far shadows and the finishing touches on the picture.
import * as T from '../vendor/three.min.js';
import { M } from './mats.js';
import { SIZE, SEA } from './size.js';

const v3 = c => ({ value: new T.Color(c) });
export const U = { uMap: { value: null }, uNor: { value: null }, uLight: { value: null }, uNight: { value: 0 }, uWet: { value: 0 }, uT: { value: 0 }, uSkyA: v3('#4f9be8'), uSkyB: v3('#cfe9fb'), uSunC: v3('#fff'), uSunD: { value: new T.Vector3(0, 1, 0) }, uSunI: { value: 2.5 }, uHaze: { value: 0.0016 }, uFar: { value: null }, uFarM: { value: new T.Matrix4() }, uFarOn: { value: 0 } };
const SKY = `uniform vec3 uSkyA,uSkyB,uSunC,uSunD;uniform float uNight,uT;
float sh(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.3);}
float sn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(sh(i),sh(i+vec2(1,0)),f.x),mix(sh(i+vec2(0,1)),sh(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*sn(p);p=mat2(1.6,1.2,-1.2,1.6)*p+7.;a*=.5;}return s;}
vec3 skyBase(vec3 q){float y=max(0.,q.y);vec3 c=mix(uSkyB,uSkyA,pow(y,.5));float s=max(0.,dot(q,uSunD));c+=uSunC*(pow(s,10.)*.2+pow(s,90.)*.35)*mix(1.,.35,step(.9,uNight));return c;}
vec3 haze(vec3 v){vec3 q=normalize(vec3(v.x,max(.02,v.y*.5),v.z));return skyBase(q);}
`;
const HAZE = 'float hd=length(vWorld-cameraPosition);float hz=(1.-exp(-pow(hd*uHaze,1.35)))*mix(1.,exp(-max(0.,vWorld.y-12.)*.012),.6);gl_FragColor.rgb=mix(gl_FragColor.rgb,haze(vWorld-cameraPosition),clamp(hz,0.,1.));';

/* ---------- the one material that draws the city and everything broken off it ---------- */
export function voxelMaterial() {
  const m = new T.MeshLambertMaterial({ color: 0xffffff });
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec4 aData; flat varying float vLayer; varying float vAo; varying vec3 vVox; flat varying vec3 vN0; varying vec3 vWorld; varying vec3 vRay; uniform float uT;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vLayer=aData.x; vAo=aData.y; vVox=position; vN0=normal; if(abs(vLayer-${M.leaf}.5)<1.1&&vLayer>${M.leaf - 0.5}){vec3 w0=(modelMatrix*vec4(position,1.)).xyz;transformed.xz+=vec2(sin(uT*1.7+w0.x*.5+w0.y*.7),cos(uT*1.3+w0.z*.6+w0.y*.5))*.14;}
      vWorld=(modelMatrix*vec4(transformed,1.)).xyz; vRay=transpose(mat3(modelMatrix))*(vWorld-cameraPosition);`);
    const lights = T.ShaderChunk.lights_fragment_begin.replace(/getShadow\( directionalShadowMap\[ i \],([^;]*?)vDirectionalShadowCoord\[ i \] \) : 1\.0/, (q, a) => `sunShade(getShadow( directionalShadowMap[ i ],${a}vDirectionalShadowCoord[ i ] ),vDirectionalShadowCoord[ i ]) : 1.0`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      precision highp sampler2DArray; uniform sampler2DArray uMap,uNor; uniform sampler2D uLight,uFar; uniform mat4 uFarM; uniform float uWet,uHaze,uSunI,uFarOn; uniform mat3 normalMatrix;
      flat varying float vLayer; varying float vAo; varying vec3 vVox; flat varying vec3 vN0; varying vec3 vWorld; varying vec3 vRay; ${SKY}
      float h13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
      float gGloss=0.,gSun=1.,gPane=0.; vec3 gW=vec3(0.,1.,0.);
      float farShade(){ if(uFarOn<.5) return 1.; vec4 c=uFarM*vec4(vWorld+gW*.5,1.); vec3 p=c.xyz*.5+.5; if(p.x<.01||p.y<.01||p.x>.99||p.y>.99||p.z>1.) return 1.; vec2 t=1./vec2(textureSize(uFar,0)); float a=0.; for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.5; a+=step(p.z-.0011,texture(uFar,p.xy+o*t).r);} float e=max(abs(p.x-.5),abs(p.y-.5))*2.; return mix(a*.25,1.,smoothstep(.85,.98,e)); }
      float sunShade(float n,vec4 c){ vec2 q=abs(c.xy/c.w-.5)*2.; float e=smoothstep(.82,.97,max(q.x,q.y)); gSun=e<=0.?n:mix(n,farShade(),e); return gSun; }
      // A room behind the window, worked out from where you look through it.
      vec3 room(vec2 p,vec3 r,float id,out float lit){ vec2 rs=vec2(8.,7.),q=p/rs,c=floor(q),f=fract(q); float h=h13(vec3(c,id)+.5),h2=h13(vec3(c.yx,id)+9.5); vec3 a=abs(r)+1e-4; float tu=(r.x>0.?1.-f.x:f.x)*rs.x/a.x,tv=(r.y>0.?1.-f.y:f.y)*rs.y/a.y,tw=6.5/a.z,t=min(tw,min(tu,tv)); vec3 hit=vec3(f*rs,0.)+vec3(r.xy,a.z)*t; vec2 w=hit.xy/rs; float dz=hit.z/6.5;
        vec3 wall=mix(mix(vec3(.80,.72,.60),vec3(.58,.68,.74),step(.5,h2)),vec3(.74,.50,.44),step(.85,h2)),col; if(t==tw){ col=wall; vec2 b=abs(w-vec2(.3+.4*h,.62)); if(b.x<.13&&b.y<.13) col=mix(vec3(.2,.35,.5),vec3(.9,.6,.3),h2); if(w.y<.1+.32*step(abs(w.x-h2),.24)) col=vec3(.24,.16,.12)*(1.+h); } else if(t==tv) col=r.y>0.?vec3(.9,.88,.84):vec3(.34,.23,.16); else col=wall*.8;
        lit=step(.5,h); float lamp=lit*(1.3-.5*dz); vec3 warm=mix(vec3(1.,.74,.42),vec3(.78,.9,1.),step(.84,h)); col*=mix(vec3(.30-.16*dz),warm*lamp*1.5+vec3(.02,.025,.05),clamp(uNight*1.1,0.,1.))+(1.-uNight)*lit*.16; if(h2>.62&&abs(f.x-.5)>.28) col=mix(vec3(.72,.68,.62),wall,h)*mix(.5,.1+lit*.7,uNight); return col; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 an=abs(vN0); vec2 tuv=an.y>.5?vVox.xz:(an.x>.5?vVox.zy:vVox.xy); vec3 tT=an.x>.5?vec3(0.,0.,1.):vec3(1.,0.,0.),tB=an.y>.5?vec3(0.,0.,1.):vec3(0.,1.,0.); float dist=length(vWorld-cameraPosition);
      vec4 tx=texture(uMap,vec3(tuv*.25,vLayer)),nx=texture(uNor,vec3(tuv*.25,vLayer)); vec3 glowC=vec3(0.); gGloss=nx.b; vec2 bp=(nx.rg*2.-1.)/(1.+dist*.02); vec3 oN=normalize(vN0+tT*bp.x+tB*bp.y);
      float ao=vAo/3.; ao=ao*ao*(3.-2.*ao)*.35+ao*.65; gW=normalize(cross(dFdx(vWorld),dFdy(vWorld))); if(!gl_FrontFacing) gW=-gW;
      float stain=fb(tuv*.06+vLayer*3.); diffuseColor.rgb=tx.rgb*(.95+.1*h13(floor(vVox-vN0*.5)))*(.82+.36*stain)*mix(vec3(.40,.42,.52),vec3(1.),ao);
      if(an.y<.5&&vLayer<${M.glass - 0.5}) diffuseColor.rgb*=mix(.72,1.,smoothstep(9.,15.,vVox.y+stain*3.));
      vec3 Vw=normalize(vWorld-cameraPosition);
      bool ground=(vLayer>${M.asphalt - 0.5}&&vLayer<${M.sidewalk + 0.5})||abs(vLayer-${M.crosswalk}.)<.5||abs(vLayer-${M.darkconcrete}.)<.5; vec3 wetC=vec3(0.);
      if(ground&&uWet>0.&&gW.y>.8){ float pud=smoothstep(.42,.62,fb(vWorld.xz*.23)); oN=normalize(mix(oN,vN0,pud)); diffuseColor.rgb*=mix(.8,.45,pud); vec3 R=reflect(Vw,vec3(bp.x*.25*(1.-pud)+.012*sin(vWorld.x*9.+uT*2.)*pud,1.,bp.y*.25*(1.-pud)+.012*cos(vWorld.z*8.+uT*2.3)*pud)); float F=.05+.95*pow(max(0.,1.-max(0.,-Vw.y)),4.); vec3 L=vec3(0.); for(int i=0;i<4;i++){ float k=1.5+float(i*i)*3.2; vec3 l=texture(uLight,(vWorld.xz+R.xz*k)/${SIZE}.).rgb; L+=l*l*(1.-float(i)*.2); } wetC=(L*1.15+skyBase(vec3(R.x,abs(R.y),R.z))*.6)*mix(.22,1.,pud)*mix(.25,1.,F)*uWet; }
      if(vLayer>${M.glass - 0.5}&&vLayer<${M.darkglass + 0.5}&&nx.a>.04&&an.y<.5){ float pw=mix(smoothstep(.4,.6,nx.a),nx.a,smoothstep(12.,45.,dist)); gPane=pw; gGloss*=1.-pw; vec3 r=normalize(vRay); float lit; vec3 q=an.x>.5?vec3(vVox.z,vVox.y-10.,0.):vec3(vVox.x,vVox.y-10.,0.),rr=an.x>.5?r.zyx:r.xyz; float id=an.x>.5?vVox.x+71.:vVox.z; vec3 rm=room(q.xy,rr,floor(id+.5),lit); float dk=vLayer>${M.glass + 0.5}?.62:1.; rm=mix(rm,mix(vec3(.16),vec3(1.,.72,.42)*lit*1.2,uNight),smoothstep(70.,240.,dist)*.8)*dk;
        vec3 pn=vN0+tT*(h13(floor(vec3(tuv*.5,3.)))-.5)*.03+tB*(h13(floor(vec3(tuv*.5,8.)))-.5)*.03; vec3 R=reflect(Vw,normalize(mix(gW,pn,step(.9,abs(dot(gW,vN0)))))); float F=.1+.9*pow(max(0.,1.-abs(dot(Vw,gW))),4.); vec3 env=skyBase(vec3(R.x,abs(R.y),R.z)); env=mix(env*vec3(.42,.46,.5),env,smoothstep(-.04,.16,R.y+.07*sn(R.xz*9.))); float cl=smoothstep(.5,.75,fb(R.xz/(abs(R.y)+.2)*1.6)); env=mix(env,uSunC*mix(1.,.2,uNight),cl*.4*step(0.,R.y)); glowC=mix(rm,env*mix(.95,.6,uNight),clamp(F+.16*(1.-uNight),0.,1.))*mix(.55,1.,ao)*pw; diffuseColor.rgb*=mix(1.,.04,pw); }
      if(tx.a>.5){ glowC=pow(tx.rgb,vec3(1.35))*mix(.5,3.1,uNight); diffuseColor.rgb*=mix(.75,.1,uNight); gGloss*=.3; }
      vec3 nl=texture(uLight,(vWorld.xz+gW.xz*2.2)/${SIZE}.).rgb; glowC+=diffuseColor.rgb*nl*nl*3.4*uNight*exp(-max(0.,vWorld.y-5.)*.13)*(.65+.35*abs(gW.y)); glowC+=wetC;`)
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\nnormal=normalize(normalMatrix*oN);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance+=glowC;')
      .replace('#include <lights_fragment_begin>', lights)
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      { vec3 V=normalize(vViewPosition),Ls=(viewMatrix*vec4(uSunD,0.)).xyz; float g=gGloss,sp=pow(max(0.,dot(normal,normalize(V+Ls))),mix(12.,260.,g))*mix(.02,1.5,g*g)*gSun; if(gPane>.5) sp=pow(max(0.,dot(reflect(Vw,gW),uSunD)),900.)*5.*gSun; reflectedLight.directDiffuse+=uSunC*uSunI*sp*.5;
        if(g>.2){ vec3 R=reflect(-V,normal); R=(vec4(R,0.)*viewMatrix).xyz; float F=mix(.06,.75,g*g)*(.25+.75*pow(max(0.,1.-max(0.,dot(normal,V))),3.)); vec3 e=skyBase(vec3(R.x,abs(R.y),R.z))*mix(.35,1.,step(0.,R.y)); reflectedLight.indirectDiffuse+=e*F*mix(vec3(1.),tx.rgb*1.3,step(.85,g))*ao; }
        if(vLayer>${M.leaf - 0.5}&&vLayer<${M.leaf2 + 0.5}) reflectedLight.directDiffuse+=tx.rgb*uSunC*pow(max(0.,dot(Vw,uSunD)),3.)*.5*gSun*(1.-uNight); }`)
      .replace('#include <fog_fragment>', 'if(!(dot(gl_FragColor.rgb,vec3(1.))<1e4)) gl_FragColor.rgb=diffuseColor.rgb*.5+.05;' + HAZE);
  };
  m.customDepthMaterial = null; return m;
}

/* ---------- sky and sea ---------- */
export function makeSky() {
  const m = new T.Mesh(new T.SphereGeometry(900, 40, 24), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: U, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 d;${SKY}void main(){vec3 q=normalize(d);vec3 c=skyBase(q);float s=max(0.,dot(q,uSunD)),nt=step(.9,uNight);c+=uSunC*smoothstep(mix(.99965,.9994,nt),mix(.9999,.99955,nt),s)*mix(26.,2.4,nt);
    if(nt>.5){vec2 g=q.xz/(q.y+.4)*150.;vec2 gi=floor(g);float tw=.6+.4*sin(uT*2.+sh(gi)*40.);c+=step(.988,sh(gi+3.))*smoothstep(.45,.0,length(fract(g)-.5))*vec3(.9,.95,1.)*tw*1.5*smoothstep(.02,.3,q.y);}
    if(q.y>.01){vec2 p=q.xz/(q.y+.12)*1.15+uT*.0035;float k=fb(p+fb(p*1.7)*.35),k2=fb(p+uSunD.xz*.16+fb(p*1.7)*.35),dn=smoothstep(.46,.74,k);float li=clamp(.62+(k-k2)*3.2,0.,1.);vec3 cl=mix(uSkyA*.55+uSkyB*.22,uSunC*1.15+.12,li)*mix(1.,.13,nt);cl+=uSunC*pow(s,6.)*(1.-dn)*.9*mix(1.,.2,nt);c=mix(c,cl,dn*smoothstep(.01,.2,q.y)*.92);}
    gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` })); m.frustumCulled = false; m.renderOrder = -5; return m;
}
export function makeSea(color) {
  const m = new T.Mesh(new T.PlaneGeometry(5200, 5200), new T.ShaderMaterial({ uniforms: { ...U, uC: color }, vertexShader: 'varying vec3 vWorld;void main(){vec4 w=modelMatrix*vec4(position,1.);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
    fragmentShader: `varying vec3 vWorld;uniform vec3 uC;uniform sampler2D uLight;uniform float uHaze,uSunI;${SKY}
    float wv(vec2 p){return sn(p*.22+uT*.16)*1.1+sn(p*.55-uT*.28)*.5+sn(p*1.3+vec2(uT*.5,-uT*.3))*.24+sn(p*3.1-uT*.9)*.09;}
    void main(){vec3 V=normalize(vWorld-cameraPosition);float ds=length(vWorld-cameraPosition),e=.25+ds*.004,k=1./(1.+ds*.012);vec2 p=vWorld.xz;float h=wv(p);vec3 n=normalize(vec3((h-wv(p+vec2(e,0.)))*.55*k,e,(h-wv(p+vec2(0.,e)))*.55*k));vec3 R=reflect(V,n);R.y=abs(R.y);float F=.03+.97*pow(max(0.,1.-max(0.,dot(-V,n))),5.);
    vec3 deep=uC*(.55+.5*max(0.,uSunD.y))*mix(1.,.3,uNight),c=mix(deep*(.75+.35*h*.5),skyBase(R),clamp(F,0.,1.));c+=uSunC*uSunI*(pow(max(0.,dot(R,uSunD)),420.)*5.+pow(max(0.,dot(R,uSunD)),40.)*.14);c+=smoothstep(1.34,1.6,h)*.3*mix(1.,.3,uNight)*uSunC*k;
    vec3 L=vec3(0.);for(int i=1;i<5;i++){vec3 l=texture(uLight,(p+R.xz*float(i*i)*2.6)/${SIZE}.).rgb;L+=l*l;}vec2 o=p/${SIZE}.;c+=L*.55*uNight*step(0.,o.x)*step(o.x,1.)*step(0.,o.y)*step(o.y,1.);gl_FragColor=vec4(c,1.);${HAZE}\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}` }));
  m.rotation.x = -Math.PI / 2; m.position.set(SIZE / 2, SEA, SIZE / 2); return m;
}

/* ---------- shadows for everything beyond the sharp ones ---------- */
export class FarShadow {
  constructor(size) { this.rt = new T.WebGLRenderTarget(size, size, { depthTexture: new T.DepthTexture(size, size, T.UnsignedIntType), minFilter: T.NearestFilter, magFilter: T.NearestFilter, generateMipmaps: false }); this.cam = new T.OrthographicCamera(-330, 330, 330, -330, 10, 1300); this.mat = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false }); this.at = new T.Vector3(1e9, 0, 0); this.age = 9; U.uFar.value = this.rt.depthTexture; }
  draw(r, group, x, z, dir, dt) { this.age += dt; if (this.age < 1 && Math.hypot(x - this.at.x, z - this.at.z) < 40 || this.age < 0.2) return; this.age = 0; this.at.set(x, 0, z); this.cam.position.set(x, 10, z).addScaledVector(dir, 700); this.cam.lookAt(x, 10, z); this.cam.updateMatrixWorld(); this.cam.updateProjectionMatrix(); const sc = this.sc ||= new T.Scene(); sc.overrideMaterial = this.mat; const p = group.parent, au = r.shadowMap.autoUpdate, nu = r.shadowMap.needsUpdate; r.shadowMap.needsUpdate = false; sc.children = [group]; sc.matrixWorldAutoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(sc, this.cam); r.setRenderTarget(null); group.parent = p; r.shadowMap.autoUpdate = au; r.shadowMap.needsUpdate = nu; U.uFarM.value.multiplyMatrices(this.cam.projectionMatrix, this.cam.matrixWorldInverse); U.uFarOn.value = 1; }
}

/* ---------- finishing: glow, contact shade, sun rays, film colour ---------- */
const VS = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
export class Post {
  constructor(r) {
    this.r = r; this.cam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.q = new T.Mesh(new T.PlaneGeometry(2, 2)); this.q.frustumCulled = false; this.sc = new T.Scene(); this.sc.add(this.q); this.flash = 0;
    const mk = (f, u) => new T.ShaderMaterial({ depthTest: false, depthWrite: false, toneMapped: false, vertexShader: VS, fragmentShader: 'varying vec2 u;' + f, uniforms: u });
    this.down = mk('uniform sampler2D t;uniform vec2 px;uniform float first;void main(){vec3 s=vec3(0.);float w=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);vec3 c=min(texture2D(t,u+o*px).rgb,vec3(24.));if(first>.5)c*=smoothstep(.75,1.7,max(c.r,max(c.g,c.b)));float k=first>.5?1./(1.+max(c.r,max(c.g,c.b))):1.;s+=c*k;w+=k;}gl_FragColor=vec4(s/w,1.);}', { t: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
    this.up = mk('uniform sampler2D t,b;uniform vec2 px;void main(){vec3 s=texture2D(t,u).rgb*4.;for(int i=0;i<4;i++){vec2 o=vec2(float(i&1)*2.-1.,float(i>>1)*2.-1.);s+=texture2D(t,u+o*px).rgb*2.;}gl_FragColor=vec4(s/12.*.8+texture2D(b,u).rgb,1.);}', { t: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
    this.ao = mk('uniform sampler2D d;uniform mat4 pi;uniform vec2 px;uniform float f;vec3 P(vec2 q){vec4 v=pi*vec4(q*2.-1.,texture2D(d,q).r*2.-1.,1.);return v.xyz/v.w;}void main(){float z0=texture2D(d,u).r;if(z0>.99999||z0<.03){gl_FragColor=vec4(1.);return;}vec3 p=P(u),a=P(u+vec2(px.x,0.))-p,a2=p-P(u-vec2(px.x,0.)),b=P(u+vec2(0.,px.y))-p,b2=p-P(u-vec2(0.,px.y));vec3 n=normalize(cross(abs(a.z)<abs(a2.z)?a:a2,abs(b.z)<abs(b2.z)?b:b2));float r=clamp(.7*f/-p.z,2.*px.y,.14),ph=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.28,o=0.;for(int i=0;i<12;i++){float k=(float(i)+.5)/12.,an=ph+float(i)*2.4;vec3 v=P(u+vec2(cos(an)*px.x/px.y,sin(an))*r*k)-p;float l=length(v);o+=max(0.,dot(v/l,n)-.12)*smoothstep(1.5,.5,l);}gl_FragColor=vec4(clamp(1.-o/12.*2.1,0.,1.));}', { d: { value: null }, pi: { value: new T.Matrix4() }, px: { value: new T.Vector2() }, f: { value: 1 } });
    this.rays = mk('uniform sampler2D t,d;uniform vec2 s;void main(){vec2 v=(s-u)/26.;vec2 q=u+v*fract(sin(dot(gl_FragCoord.xy,vec2(12.9,78.2)))*43758.5);vec3 c=vec3(0.);float k=1.;for(int i=0;i<26;i++){if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.&&texture2D(d,q).r>.99999)c+=min(texture2D(t,q).rgb,vec3(3.))*k;k*=.945;q+=v;}gl_FragColor=vec4(c/26.,1.);}', { t: { value: null }, d: { value: null }, s: { value: new T.Vector2() } });
    this.out = mk(`uniform sampler2D t,b,ao,ry;uniform vec2 px;uniform float e,fl,rk,aok,tm,ng;uniform vec3 tint;
      vec3 aces(vec3 c){c=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777)*c;vec3 a=c*(c+.0245786)-.000090537,b=c*(.983729*c+.432951)+.238081;return clamp(mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602)*(a/b),0.,1.);}
      void main(){vec3 c=texture2D(t,u).rgb;float a=0.;for(int i=0;i<4;i++)a+=texture2D(ao,u+(vec2(float(i&1),float(i>>1))-.5)*px*2.).r*.25;c*=mix(1.,a,aok*(1.-smoothstep(1.,4.,max(c.r,max(c.g,c.b)))));c+=texture2D(b,u).rgb*mix(.16,.26,ng);c+=texture2D(ry,u).rgb*rk;c+=fl*vec3(1.,.82,.6);
      c=aces(c*e/.6);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,1.14);c=mix(c,c*c*(3.-2.*c),.22);c=mix(c*tint,c,smoothstep(.0,.6,l));vec2 v=u-.5;c*=1.-dot(v,v)*.42;gl_FragColor=vec4(c,1.);
      gl_FragColor=vec4(mix(pow(c,vec3(.41666))*1.055-.055,c*12.92,lessThanEqual(c,vec3(.0031308)))+(fract(sin(dot(u+tm,vec2(12.9898,78.233)))*43758.5453)-.5)*.014,1.);}`.replace('gl_FragColor=vec4(c,1.);\n', 'c=max(c,0.);\n'), { t: { value: null }, b: { value: null }, ao: { value: null }, ry: { value: null }, px: { value: new T.Vector2() }, e: { value: 1.06 }, fl: { value: 0 }, rk: { value: 0 }, aok: { value: 1 }, tm: { value: 0 }, ng: { value: 0 }, tint: { value: new T.Color(1, 1, 1) } });
    this.white = new T.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1); this.white.needsUpdate = true; this.black = new T.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1); this.black.needsUpdate = true;
  }
  size(w, h, high) { if (this.w === w && this.h === h && this.high === high) return; this.free(); this.w = w; this.h = h; this.high = high; const o = { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter }, rt = (a, b) => new T.WebGLRenderTarget(Math.max(2, a | 0), Math.max(2, b | 0), o); this.main = new T.WebGLRenderTarget(w, h, { type: T.HalfFloatType, samples: high ? 4 : 2, depthTexture: new T.DepthTexture(w, h, T.UnsignedIntType) }); this.d = []; this.u = []; for (let i = 1; i < 7; i++) { this.d.push(rt(w / 2 ** i, h / 2 ** i)); if (i < 6) this.u.push(rt(w / 2 ** i, h / 2 ** i)); } this.aoT = high ? rt(w / 2, h / 2) : null; this.rayT = high ? rt(w / 4, h / 4) : null; }
  free() { for (const t of [this.main, ...(this.d || []), ...(this.u || []), this.aoT, this.rayT]) { t?.depthTexture?.dispose(); t?.dispose(); } this.main = null; }
  pass(m, t) { this.q.material = m; this.r.setRenderTarget(t); this.r.render(this.sc, this.cam); }
  finish(cam, dt) {
    const { down: D, up: Up, out: O } = this, du = D.uniforms, uu = Up.uniforms, o = O.uniforms; let src = this.main; for (let i = 0; i < 6; i++) { du.t.value = src.texture; du.px.value.set(0.75 / src.width, 0.75 / src.height); du.first.value = i ? 0 : 1; this.pass(D, this.d[i]); src = this.d[i]; } for (let i = 4; i >= 0; i--) { uu.t.value = src.texture; uu.b.value = this.d[i].texture; uu.px.value.set(1 / src.width, 1 / src.height); this.pass(Up, this.u[i]); src = this.u[i]; }
    o.t.value = this.main.texture; o.b.value = src.texture; o.px.value.set(1 / this.w, 1 / this.h); o.tm.value = (o.tm.value + 0.173) % 1; o.ng.value = U.uNight.value; o.fl.value = this.flash; this.flash *= Math.exp(-7 * dt); o.ao.value = this.white; o.ry.value = this.black; o.rk.value = 0;
    if (this.high) { const a = this.ao.uniforms; a.d.value = this.main.depthTexture; a.pi.value.copy(cam.projectionMatrixInverse); a.px.value.set(2 / this.w, 2 / this.h); a.f.value = cam.projectionMatrix.elements[5] * 0.5; this.pass(this.ao, this.aoT); o.ao.value = this.aoT.texture;
      const s = new T.Vector3().copy(U.uSunD.value).multiplyScalar(500).add(cam.position), f = cam.getWorldDirection(new T.Vector3()).dot(U.uSunD.value); if (f > 0.1) { s.project(cam); const y = this.rays.uniforms; y.t.value = this.main.texture; y.d.value = this.main.depthTexture; y.s.value.set(s.x * 0.5 + 0.5, s.y * 0.5 + 0.5); this.pass(this.rays, this.rayT); o.ry.value = this.rayT.texture; o.rk.value = Math.min(1, (f - 0.1) * 1.6) * (U.uNight.value > 0.9 ? 0.06 : 0.3); } }
    this.pass(O, null);
  }
}
