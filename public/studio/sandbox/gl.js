// A small WebGL2 renderer made for one job: lots of flat-shaded low-poly pieces, one sun, soft shadows, fog and a sky.
const COMMON=`
uniform mat4 uVP;uniform float uT;
`;
const VS=`#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=1) in vec3 n;layout(location=2) in vec4 c;layout(location=3) in vec4 a0;layout(location=4) in vec4 a1;layout(location=5) in vec4 a2;layout(location=6) in vec4 tint;
${COMMON}uniform mat4 uLight;out vec3 vP,vN,vC;out vec4 vL,vS;flat out int vM;out vec4 vT;
void main(){vec4 q=vec4(p,1.);vec3 w=vec3(dot(a0,q),dot(a1,q),dot(a2,q));int m=int(c.a*255./32.+.5);vec3 nn=vec3(dot(a0.xyz,n),dot(a1.xyz,n),dot(a2.xyz,n));
 if(m==5){float h=sin(w.x*.13+uT*1.1)*.22+sin(w.z*.17-uT*.9)*.2+sin((w.x+w.z)*.31+uT*1.7)*.08;w.y+=h;}
 vP=w;vN=nn;vC=pow(c.rgb,vec3(2.2));vM=m;vT=tint;vS=uLight*vec4(w+normalize(nn+1e-5)*.06,1.);gl_Position=uVP*vec4(w,1.);}`;
const FS=`#version 300 es
precision highp float;precision highp sampler2DShadow;in vec3 vP,vN,vC;in vec4 vS,vT;flat in int vM;out vec4 o;
uniform vec3 uEye,uSun,uSunC,uSky,uGround,uHor,uZen;uniform float uFog,uNight,uGhost,uT,uShadow,uWet;uniform sampler2DShadow uMap;uniform vec4 uLP[8];uniform vec3 uLC[8];uniform int uLN;
vec3 skyAt(vec3 d){float h=clamp(d.y,0.,1.);return mix(uHor,uZen,pow(h,.55));}
void main(){vec3 N=normalize(vN);if(vM==5)N=normalize(cross(dFdx(vP),dFdy(vP)));vec3 V=normalize(uEye-vP);if(dot(N,V)<0.&&(uGhost>0.||vM==5))N=-N;vec3 base=vC;vec3 tn=pow(max(vT.rgb,0.),vec3(2.2));
 if(vM==1)base*=tn;if(uGhost>0.){base=vC*tn;}
 float sh=1.;if(uShadow>0.){vec3 s=vS.xyz/vS.w*.5+.5;if(s.x>0.&&s.x<1.&&s.y>0.&&s.y<1.&&s.z<1.){float t=1./2048.,b=.0009;sh=0.;sh+=texture(uMap,vec3(s.xy+vec2(-t,-t)*.7,s.z-b));sh+=texture(uMap,vec3(s.xy+vec2(t,-t)*.7,s.z-b));sh+=texture(uMap,vec3(s.xy+vec2(-t,t)*.7,s.z-b));sh+=texture(uMap,vec3(s.xy+vec2(t,t)*.7,s.z-b));sh*=.25;vec2 e=abs(s.xy-.5)*2.;sh=mix(sh,1.,smoothstep(.85,1.,max(e.x,e.y)));}}
 float d=max(dot(N,uSun),0.)*sh;vec3 amb=mix(uGround,uSky,N.y*.5+.5);vec3 L=amb+uSunC*d;
 for(int i=0;i<uLN;i++){vec3 q=uLP[i].xyz-vP;float r=length(q);float f=max(0.,1.-r/uLP[i].w);L+=uLC[i]*f*f*(.35+.65*max(dot(N,q/max(r,.01)),0.));}
 vec3 c=base*L;
 if(vM==2){vec3 R=reflect(-V,N);float f=.25+.75*pow(1.-max(dot(N,V),0.),3.);vec3 g=skyAt(abs(R));float lit=step(.45,fract(sin(dot(floor(vP*.31),vec3(12.98,78.2,37.7)))*437.5));c=mix(base*L*.8,g,f*.75)+uSunC*pow(max(dot(R,uSun),0.),60.)*sh*.8+vec3(1.,.72,.35)*uNight*lit*.62;}
 else if(vM==4||vM==1){vec3 R=reflect(-V,N);float k=vM==4?.35:.13;c+=uSunC*pow(max(dot(R,uSun),0.),vM==4?24.:40.)*k*sh+skyAt(abs(R))*k*.28*pow(1.-max(dot(N,V),0.),2.);}
 else if(vM==3)c=base*(1.15+uNight*.9);
 else if(vM==5){vec3 R=reflect(-V,N);float f=.12+.88*pow(1.-max(dot(N,V),0.),4.);c=mix(base*(amb*.8+uSunC*(.25+.5*d)),skyAt(abs(R)),f*.8)+uSunC*pow(max(dot(R,uSun),0.),90.)*.9;}
 if(uWet>0.&&vM==0&&N.y>.9)c=mix(c*.72,skyAt(reflect(-V,N)),.1*uWet);
 if(uGhost==0.)c=mix(c,vec3(1.6,1.5,1.3),clamp(vT.a,0.,1.));else c=mix(c,base*1.6,.75);
 float dist=length(uEye-vP);float fg=1.-exp(-pow(dist*uFog,2.));vec3 dir=normalize(vP-uEye);c=mix(c,mix(uHor,skyAt(vec3(dir.x,max(dir.y,0.),dir.z)),.35),clamp(fg,0.,1.));
 c=c/(1.+c*.16)*1.12;o=vec4(pow(c,vec3(1./2.2)),uGhost>0.?vT.a*(1.-fg):1.);}`;
const SVS=`#version 300 es
precision highp float;layout(location=0) in vec3 p;layout(location=3) in vec4 a0;layout(location=4) in vec4 a1;layout(location=5) in vec4 a2;uniform mat4 uVP;void main(){vec4 q=vec4(p,1.);gl_Position=uVP*vec4(dot(a0,q),dot(a1,q),dot(a2,q),1.);}`;
const SFS=`#version 300 es
precision mediump float;void main(){}`;
const KVS=`#version 300 es
precision highp float;out vec2 v;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);v=p;gl_Position=vec4(p,.99999,1.);}`;
const KFS=`#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform mat4 uInv;uniform vec3 uEye,uSun,uSunC,uHor,uZen;uniform float uNight,uCloud;
float h(vec3 p){return fract(sin(dot(p,vec3(12.9898,78.233,37.719)))*43758.5453);}
void main(){vec4 q=uInv*vec4(v,1.,1.);vec3 d=normalize(q.xyz/q.w-uEye);float up=clamp(d.y,0.,1.);vec3 c=mix(uHor,uZen,pow(up,.55));float s=max(dot(d,uSun),0.);c+=uSunC*(smoothstep(.9992,.9996,s)*3.+pow(s,24.)*.09+pow(s,220.)*.35)*(1.-uCloud);
 if(uNight>.02){vec3 g=d*90.;vec3 f=floor(g);float r=h(f);float st=step(.9965,r)*smoothstep(.62,.1,length(fract(g)-.5));c+=vec3(st)*uNight*(1.-uCloud)*smoothstep(0.,.25,d.y);vec3 M=normalize(vec3(-uSun.x,abs(uSun.y)+.35,-uSun.z));float m=dot(d,M);c+=vec3(.9,.93,1.)*smoothstep(.9986,.9989,m)*uNight*(1.-uCloud);}
 c=c/(1.+c*.16)*1.12;o=vec4(pow(c,vec3(1./2.2)),1.);}`;
export const perspective=(fov,asp,n,f)=>{const t=1/Math.tan(fov/2);return new Float32Array([t/asp,0,0,0,0,t,0,0,0,0,(f+n)/(n-f),-1,0,0,2*f*n/(n-f),0]);};
const ortho=(r,n,f)=>new Float32Array([1/r,0,0,0,0,1/r,0,0,0,0,-2/(f-n),0,0,0,-(f+n)/(f-n),1]);
export function lookAt(e,t,u=[0,1,0]){let z=[e[0]-t[0],e[1]-t[1],e[2]-t[2]];let l=Math.hypot(...z)||1;z=z.map(v=>v/l);let x=[u[1]*z[2]-u[2]*z[1],u[2]*z[0]-u[0]*z[2],u[0]*z[1]-u[1]*z[0]];l=Math.hypot(...x)||1;x=x.map(v=>v/l);const y=[z[1]*x[2]-z[2]*x[1],z[2]*x[0]-z[0]*x[2],z[0]*x[1]-z[1]*x[0]],d=a=>-(a[0]*e[0]+a[1]*e[1]+a[2]*e[2]);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,d(x),d(y),d(z),1]);}
export const mul4=(a,b)=>{const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;};
export function invert(m){const o=new Float32Array(16),[a,b,c,d,e,f,g,h,i,j,k,l,n,p,q,r]=m,A=a*f-b*e,B=a*g-c*e,C=a*h-d*e,D=b*g-c*f,E=b*h-d*f,F=c*h-d*g,G=i*p-j*n,H=i*q-k*n,I=i*r-l*n,J=j*q-k*p,K=j*r-l*p,L=k*r-l*q,t=1/(A*L-B*K+C*J+D*I-E*H+F*G);
 o[0]=(f*L-g*K+h*J)*t;o[1]=(c*K-b*L-d*J)*t;o[2]=(p*F-q*E+r*D)*t;o[3]=(k*E-j*F-l*D)*t;o[4]=(g*I-e*L-h*H)*t;o[5]=(a*L-c*I+d*H)*t;o[6]=(q*C-n*F-r*B)*t;o[7]=(i*F-k*C+l*B)*t;o[8]=(e*K-f*I+h*G)*t;o[9]=(b*I-a*K-d*G)*t;o[10]=(n*E-p*C+r*A)*t;o[11]=(j*C-i*E-l*A)*t;o[12]=(f*H-e*J-g*G)*t;o[13]=(a*J-b*H+c*G)*t;o[14]=(p*B-n*D-q*A)*t;o[15]=(i*D-j*B+k*A)*t;return o;}

const lin=c=>c.map(v=>Math.pow(v/255,2.2)),mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k);
const KEYS=[[0,[10,14,38],[22,30,62],[.10,.13,.26]],[5,[18,22,56],[70,60,96],[.13,.15,.28]],[6.4,[74,112,178],[255,172,120],[.36,.36,.42]],[8,[70,146,226],[190,222,240],[.50,.55,.62]],[13,[46,130,226],[176,220,246],[.56,.62,.70]],[17,[66,132,214],[236,214,190],[.52,.54,.58]],[19,[66,70,140],[255,140,92],[.36,.32,.40]],[20.4,[20,22,62],[84,60,104],[.16,.16,.30]],[24,[10,14,38],[22,30,62],[.10,.13,.26]]];
/** Sun, sky and fog for a time of day and a kind of weather. */
export function skyFor(time=12,weather='clear',far=420){
 let i=0;while(i<KEYS.length-2&&KEYS[i+1][0]<=time)i++;const a=KEYS[i],b=KEYS[i+1],k=Math.min(1,Math.max(0,(time-a[0])/(b[0]-a[0])));let zen=lin(mix(a[1],b[1],k)),hor=lin(mix(a[2],b[2],k)),amb=mix(a[3],b[3],k);
 const ang=(time-6)/12*Math.PI,up=Math.sin(ang),day=Math.max(0,Math.min(1,up*4+.35)),night=1-Math.max(0,Math.min(1,up*3.2+.7)),low=Math.max(0,1-Math.max(0,up)*2.6);
 let sun=[Math.cos(ang)*.85,Math.max(.16,Math.abs(up)),.46],sc=mix([1.45,1.36,1.2],[1.6,.86,.45],low).map(v=>v*day);if(day<.12)sc=[.2,.26,.42].map(v=>Math.max(0,v));
 let cloud=0,wet=0,fog=1/far;const grey=lin([150,160,172]),dim=q=>{zen=mix(zen,grey.map(v=>v*(.25+day*.5)),q);hor=mix(hor,grey.map(v=>v*(.3+day*.7)),q);sc=sc.map(v=>v*(1-q*.72));cloud=q;};
 if(weather==='cloudy')dim(.6);if(weather==='rain'){dim(.85);wet=1;fog*=1.5;}if(weather==='storm'){dim(1);zen=zen.map(v=>v*.45);hor=hor.map(v=>v*.5);wet=1;fog*=1.9;}if(weather==='snow'){dim(.7);hor=mix(hor,lin([226,232,240]).map(v=>v*(.25+day*.75)),.5);fog*=1.9;}if(weather==='fog'){dim(.8);fog*=4.6;}if(weather==='sand'){const s=lin([222,170,104]).map(v=>v*(.2+day*.8));zen=mix(zen,s,.6);hor=mix(hor,s,.85);sc=mix(sc,[1.2,.8,.45],.4).map(v=>v*.75);cloud=.5;fog*=3;}
 const l=Math.hypot(...sun);sun=sun.map(v=>v/l);return {sun,sunC:sc,sky:mix(amb,zen.map(v=>v*1.2),.3),ground:amb.map((v,i)=>v*[.62,.55,.46][i]),hor,zen,fog,night,cloud,wet};}

export class R3D{
 constructor(canvas,{shadows=true,keep=false,ratio=0}={}){
  this.canvas=canvas;const gl=this.gl=canvas.getContext('webgl2',{antialias:true,alpha:false,preserveDrawingBuffer:keep,powerPreference:'high-performance'});if(!gl)throw Error('This device can’t show 3D games. Try another browser, or turn on hardware acceleration.');
  this.shadows=shadows;this.ratio=ratio;this.mesh=new Map();this.batches=new Map();this.ghosts=new Map();this.lights=[];this.buf=gl.createBuffer();this.cap=0;this.data=new Float32Array(16*4096);this.setup();
  this.onlost=e=>{e.preventDefault();this.lost=true;};this.onback=()=>{this.lost=false;this.mesh.clear();this.setup();};canvas.addEventListener('webglcontextlost',this.onlost);canvas.addEventListener('webglcontextrestored',this.onback);
 }
 setup(){const gl=this.gl;this.buf=gl.createBuffer();this.cap=0;this.main=this.program(VS,FS);this.shade=this.program(SVS,SFS);this.sky=this.program(KVS,KFS);this.none=gl.createVertexArray();
  const t=this.map=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,2048,2048);for(const [k,v] of [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v);
  this.fbo=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
 program(v,f){const gl=this.gl,p=gl.createProgram();for(const [t,s] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS)&&!gl.isContextLost())throw Error('Shader: '+gl.getShaderInfoLog(q));gl.attachShader(p,q);}gl.linkProgram(p);const u={},n=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)||0;for(let i=0;i<n;i++){const a=gl.getActiveUniform(p,i).name.replace('[0]','');u[a]=gl.getUniformLocation(p,a);}return {p,u};}
 /** Sends a shape to the graphics card once and remembers it. */
 load(shape){let m=this.mesh.get(shape);if(m)return m;const gl=this.gl,{data,count}=shape.pack(),vao=gl.createVertexArray(),vb=gl.createBuffer();gl.bindVertexArray(vao);gl.bindBuffer(gl.ARRAY_BUFFER,vb);gl.bufferData(gl.ARRAY_BUFFER,data,shape.live?gl.DYNAMIC_DRAW:gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.BYTE,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,20,16);for(let i=3;i<7;i++){gl.enableVertexAttribArray(i);gl.vertexAttribDivisor(i,1);}gl.bindVertexArray(null);m={vao,vb,count};this.mesh.set(shape,m);return m;}
 drop(shape){const m=this.mesh.get(shape);if(!m)return;this.gl.deleteVertexArray(m.vao);this.gl.deleteBuffer(m.vb);this.mesh.delete(shape);this.batches.delete(shape);this.ghosts.delete(shape);}
 /** Overwrites part of a live shape, used when the ground is reshaped. */
 patch(shape,data,offset){const m=this.mesh.get(shape);if(!m)return;this.gl.bindBuffer(this.gl.ARRAY_BUFFER,m.vb);this.gl.bufferSubData(this.gl.ARRAY_BUFFER,offset,data);}
 begin(eye,far=600){this.eye=eye;this.far=far;for(const b of this.batches.values())b.n=b.f=0;for(const b of this.ghosts.values())b.n=0;this.lights.length=0;this.count=0;}
 /** Queue one copy. mat is a 3x4 matrix by rows; tint colours painted faces; flash whitens it; near copies cast shadows. */
 add(shape,mat,r=1,g=1,b=1,flash=0){let q=this.batches.get(shape);if(!q){q={near:new Float32Array(64),far:new Float32Array(64),n:0,f:0};this.batches.set(shape,q);}
  const dx=mat[3]-this.focus[0],dz=mat[11]-this.focus[2],near=dx*dx+dz*dz<this.cast*this.cast;let A=near?q.near:q.far,n=near?q.n++:q.f++;if((n+1)*16>A.length){const B=new Float32Array(A.length*2);B.set(A);if(near)q.near=B;else q.far=B;A=B;}n*=16;for(let i=0;i<12;i++)A[n+i]=mat[i];A[n+12]=r;A[n+13]=g;A[n+14]=b;A[n+15]=flash;this.count++;}
 ghost(shape,mat,r=1,g=1,b=1,a=.5){let q=this.ghosts.get(shape);if(!q){q={near:new Float32Array(64),n:0};this.ghosts.set(shape,q);}if((q.n+1)*16>q.near.length){const B=new Float32Array(q.near.length*2);B.set(q.near);q.near=B;}const n=q.n++*16,A=q.near;for(let i=0;i<12;i++)A[n+i]=mat[i];A[n+12]=r;A[n+13]=g;A[n+14]=b;A[n+15]=a;}
 light(x,y,z,rad,r,g,b){this.lights.push([x,y,z,rad,r,g,b,(x-this.eye[0])**2+(z-this.eye[2])**2-rad*rad]);}
 resize(){const c=this.canvas,d=this.ratio||Math.min(2,globalThis.devicePixelRatio||1)*(this.quality||1),w=Math.max(2,Math.round((c.clientWidth||c.width)*d)),h=Math.max(2,Math.round((c.clientHeight||c.height)*d));if(!this.fixed&&(c.width!==w||c.height!==h)){c.width=w;c.height=h;}return c.width/c.height;}
 camera(eye,target,fov=1.1,roll=0,near=.12){const asp=this.resize();this.eye=eye;this.target=target;let up=[0,1,0];if(roll){const f=[target[0]-eye[0],target[1]-eye[1],target[2]-eye[2]],l=Math.hypot(...f)||1,r=[-f[2]/l,0,f[0]/l];up=[r[0]*Math.sin(roll),Math.cos(roll),r[2]*Math.sin(roll)];}this.view=lookAt(eye,target,up);this.proj=perspective(asp<1?Math.min(1.75,fov*1.28):fov,asp,near,this.farPlane||1400);this.vp=mul4(this.proj,this.view);const m=this.vp;this.planes=[[3,0,1],[3,0,-1],[3,1,1],[3,1,-1]].map(([a,b,s])=>{const p=[m[a]+s*m[b],m[4+a]+s*m[4+b],m[8+a]+s*m[8+b],m[12+a]+s*m[12+b]],l=Math.hypot(p[0],p[1],p[2]);return p.map(v=>v/l);});}
 sees(x,y,z,r){for(const p of this.planes)if(p[0]*x+p[1]*y+p[2]*z+p[3]<-r)return false;return true;}
 /** World position to screen position, or null when it is behind the camera. */
 project(x,y,z){const m=this.vp;if(!m)return null;const w=m[3]*x+m[7]*y+m[11]*z+m[15];if(w<=.01)return null;return [(m[0]*x+m[4]*y+m[8]*z+m[12])/w*.5+.5,.5-(m[1]*x+m[5]*y+m[9]*z+m[13])/w*.5,w];}
 /** A ray from the eye through a point on the screen (0 to 1). */
 ray(sx,sy){const i=this.inv=invert(this.vp),x=sx*2-1,y=1-sy*2,f=z=>{const w=i[3]*x+i[7]*y+i[11]*z+i[15];return [0,1,2].map(k=>(i[k]*x+i[4+k]*y+i[8+k]*z+i[12+k])/w);},a=f(-1),b=f(1),d=b.map((v,k)=>v-a[k]),l=Math.hypot(...d);return {o:a,d:d.map(v=>v/l)};}
 /** Sets where shadows are sharp. Call before adding anything. */
 aim(focus,range=70){this.focus=focus;this.cast=range*1.25;this.range=range;}
 attribs(off){const gl=this.gl;for(let i=0;i<4;i++)gl.vertexAttribPointer(3+i,4,gl.FLOAT,false,64,off+i*16);}
 flush(env,time=0){const gl=this.gl;if(this.lost)return;
  // Pack every copy into one buffer, near ones first, so shadows can reuse it.
  let total=0;for(const b of this.batches.values())total+=b.n+b.f;for(const b of this.ghosts.values())total+=b.n;if(total*16>this.data.length)this.data=new Float32Array(Math.ceil(total*1.4)*16);let o=0;const D=this.data,runs=[],gh=[];
  for(const [s,b] of this.batches){if(!b.n&&!b.f)continue;D.set(b.near.subarray(0,b.n*16),o*16);D.set(b.far.subarray(0,b.f*16),(o+b.n)*16);runs.push([this.load(s),o,b.n,b.f,s]);o+=b.n+b.f;}
  for(const [s,b] of this.ghosts){if(!b.n)continue;D.set(b.near.subarray(0,b.n*16),o*16);gh.push([this.load(s),o,b.n]);o+=b.n;}
  gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);const need=D.byteLength;if(need>this.cap){gl.bufferData(gl.ARRAY_BUFFER,need,gl.DYNAMIC_DRAW);this.cap=need;}gl.bufferSubData(gl.ARRAY_BUFFER,0,D.subarray(0,o*16));
  gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);gl.cullFace(gl.BACK);gl.disable(gl.BLEND);gl.depthMask(true);
  const r=this.range,tx=r*2/2048,f=this.focus,S=env.sun,up=Math.abs(S[1])>.95?[1,0,0]:[0,1,0];let LV=lookAt([S[0],S[1],S[2]],[0,0,0],up);const cx=LV[0]*f[0]+LV[4]*f[1]+LV[8]*f[2],cy=LV[1]*f[0]+LV[5]*f[1]+LV[9]*f[2],cz=LV[2]*f[0]+LV[6]*f[1]+LV[10]*f[2];LV=LV.slice();LV[12]=-Math.round(cx/tx)*tx;LV[13]=-Math.round(cy/tx)*tx;LV[14]=-cz;const light=mul4(ortho(r,-260,260),LV),shadow=this.shadows&&env.sunC[0]>.08;
  if(shadow){gl.bindFramebuffer(gl.FRAMEBUFFER,this.fbo);gl.viewport(0,0,2048,2048);gl.clear(gl.DEPTH_BUFFER_BIT);gl.useProgram(this.shade.p);gl.uniformMatrix4fv(this.shade.u.uVP,false,light);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,3);for(const [m,off,n,,s] of runs)if(n&&!s.flat){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.attribs(off*64);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,n);}gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindFramebuffer(gl.FRAMEBUFFER,null);}
  gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const U=this.main.u;gl.useProgram(this.main.p);gl.uniformMatrix4fv(U.uVP,false,this.vp);gl.uniformMatrix4fv(U.uLight,false,light);gl.uniform1f(U.uT,time);gl.uniform1f(U.uShadow,shadow?1:0);gl.uniform1f(U.uGhost,0);gl.uniform1f(U.uFog,env.fog);gl.uniform1f(U.uNight,env.night);gl.uniform1f(U.uWet,env.wet||0);for(const [k,v] of [['uEye',this.eye],['uSun',env.sun],['uSunC',env.sunC],['uSky',env.sky],['uGround',env.ground],['uHor',env.hor],['uZen',env.zen]])gl.uniform3fv(U[k],v);gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,this.map);gl.uniform1i(U.uMap,0);
  const L=this.lights.sort((a,b)=>a[7]-b[7]).slice(0,8),P=new Float32Array(32),C=new Float32Array(24);L.forEach((l,i)=>{P.set(l.slice(0,4),i*4);C.set(l.slice(4,7),i*3);});gl.uniform1i(U.uLN,L.length);if(L.length){gl.uniform4fv(U.uLP,P);gl.uniform3fv(U.uLC,C);}
  for(const [m,off,n,f2] of runs){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.attribs(off*64);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,n+f2);}
  const K=this.sky.u;gl.depthFunc(gl.LEQUAL);gl.useProgram(this.sky.p);gl.bindVertexArray(this.none);gl.uniformMatrix4fv(K.uInv,false,invert(this.vp));for(const [k,v] of [['uEye',this.eye],['uSun',env.sun],['uSunC',env.sunC],['uHor',env.hor],['uZen',env.zen]])gl.uniform3fv(K[k],v);gl.uniform1f(K.uNight,env.night);gl.uniform1f(K.uCloud,env.cloud);gl.drawArrays(gl.TRIANGLES,0,3);gl.depthFunc(gl.LESS);
  if(gh.length){gl.useProgram(this.main.p);gl.uniform1f(U.uGhost,1);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.disable(gl.CULL_FACE);for(const [m,off,n] of gh){gl.bindVertexArray(m.vao);gl.bindBuffer(gl.ARRAY_BUFFER,this.buf);this.attribs(off*64);gl.drawArraysInstanced(gl.TRIANGLES,0,m.count,n);}gl.depthMask(true);gl.disable(gl.BLEND);gl.enable(gl.CULL_FACE);}
  gl.bindVertexArray(null);}
 close(){this.canvas.removeEventListener('webglcontextlost',this.onlost);this.canvas.removeEventListener('webglcontextrestored',this.onback);this.gl.getExtension('WEBGL_lose_context')?.loseContext();this.mesh.clear();this.batches.clear();this.ghosts.clear();}
}
