// WebGL2 renderer. Order of work each frame: shadow map (torch only) -> scene -> bloom -> final pass.
import * as S from './shaders.js';
import {buildMap,buildSurfaces,buildZones,N,T,NC,CH,LW,SIZE,H,DIR} from './map.js';
import {buildProps,RADIUS} from './props.js';
import {buildCreature} from './creature.js';
import {Mesh,mv,rx,ry,rz} from './mesh.js';
export const PRESETS={
 low:{scale:.7,msaa:0,bloom:0,reflect:0,shadow:512,dust:0,tex:512,aniso:2,detail:.8},
 medium:{scale:.85,msaa:2,bloom:1,reflect:0,shadow:1024,dust:500,tex:1024,aniso:4,detail:1},
 high:{scale:1,msaa:4,bloom:1,reflect:1,shadow:1024,dust:1100,tex:1024,aniso:8,detail:1},
 ultra:{scale:1.5,msaa:4,bloom:1,reflect:1,shadow:2048,dust:2200,tex:1024,aniso:16,detail:1.1}};
export const m4={mul(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;},
 persp(f,as,n,z){const t=1/Math.tan(f/2);return new Float32Array([t/as,0,0,0,0,t,0,0,0,0,(z+n)/(n-z),-1,0,0,2*z*n/(n-z),0]);},
 // World matrix of a camera from yaw, pitch, roll; and its inverse.
 cam(p,yaw,pitch,roll){const m=[mv(...p),ry(yaw),rx(pitch),rz(roll)].reduce(mulA);return new Float32Array([m[0],m[1],m[2],0,m[3],m[4],m[5],0,m[6],m[7],m[8],0,m[9],m[10],m[11],1]);},
 inv(m){const o=new Float32Array(16);for(let i=0;i<3;i++)for(let j=0;j<3;j++)o[j*4+i]=m[i*4+j];for(let i=0;i<3;i++)o[12+i]=-(m[i*4]*m[12]+m[i*4+1]*m[13]+m[i*4+2]*m[14]);o[15]=1;return o;}};
import {mul as mulA} from './mesh.js';

function torchModel(){ // built pointing along +Y, then turned to face away from the player
 const m=new Mesh(),Q=rx(-Math.PI/2);
 m.set({c:0x26272a,r:.34,surf:0}).at(Q).lathe([[-.095,.0165],[-.092,.0185],[-.07,.0185],[-.07,.0172],[.045,.0172],[.045,.0185],[.056,.0185],[.07,.027],[.076,.0285],[.112,.0285],[.114,.027]],28);
 for(let k=0;k<11;k++)m.lathe([[-.062+k*.009,.0172],[-.062+k*.009,.0181],[-.057+k*.009,.0181],[-.057+k*.009,.0172]],20,false);
 for(let k=0;k<12;k++){const a=k*Math.PI/6;m.at(Q,mv(Math.cos(a)*.0285,.094,Math.sin(a)*.0285),ry(-a)).box(0,0,0,.003,.026,.006,.001);}
 m.set({c:0xb8b8b0,r:.12,surf:0}).at(Q).lathe([[.113,.0255],[.104,.016],[.1,.006]],24,false);m.set({c:0xffffff,r:.1,glow:1}).lathe([[.1115,.0001],[.1118,.0235]],24,false);
 m.set({c:0x8a2a1c,r:.45,glow:0}).at(mv(0,.0185,-.022)).box(0,0,0,.011,.006,.016,.002);
 // Rubber work glove: separate finger joints with creased knuckles.
 const G={c:0x55503f,r:.7,surf:6};m.set(G);
 for(let k=0;k<4;k++){const z=.056-k*.0235,R=[.0305,.0315,.0310,.0290][k],r=[.0098,.0104,.0100,.0088][k],end=[3.95,4.15,4.1,3.8][k],p=[];
  for(let q=0;q<=22;q++){const a=-.55-end*q/22;p.push([Math.cos(a)*R,Math.sin(a)*R-.001,z+Math.sin(q*.2)*.002]);}
  m.set(G).at().tube(p,t=>{const j=Math.min(Math.abs(t-.36),Math.abs(t-.70));return r*(1.03-.10*t)*(1-.13*Math.exp(-j*j*900)+.05*Math.exp(-((j-.06)**2)*900));},12);
  const e=p[22];m.at(mv(...e)).ball(r*.93,12);m.set({c:0x6e6957}).at(mv(Math.cos(-.55-end*.36)*(R+r*.9),Math.sin(-.55-end*.36)*(R+r*.9),z)).ball(.0042,8,.6);}
 m.set(G).at().tube([[.030,.004,.074],[.026,.017,.052],[.016,.0265,.026],[.008,.0288,.002],[.004,.0285,-.012]],t=>.0125-.0025*t-.0012*Math.exp(-((t-.55)**2)*300),12);m.at(mv(.004,.0285,-.012)).ball(.0098,12);
 m.at(mv(.034,-.012,.030),rz(.18)).ball(.03,18,1.02,.62,1.5);m.at(mv(.032,-.013,.066),rz(.1)).ball(.027,18,1,.85,1.2);
 // Cuff and sleeve run back out of view.
 const A=[mv(.034,-.014,.085),rx(-1.32),ry(0),rz(.14)];m.set({c:0x3c382c,r:.6,surf:6}).at(...A).lathe([[.014,.026],[0,.0315],[-.03,.034],[-.031,.037],[-.037,.037],[-.038,.034]],24,false);
 m.set({c:0x9d8a2c,r:.8,surf:4}).at(...A);for(let k=0;k<7;k++)m.lathe([[-.034-k*.03,.033+k*.004+.003],[-.044-k*.03,.041+k*.004],[-.056-k*.03,.040+k*.004],[-.064-k*.03,.037+k*.004]],24,false);
 m.set({c:0x1a1a18,r:.3,surf:0});m.lathe([[-.10,.0505],[-.10,.053],[-.122,.055],[-.122,.052]],24,false);
 return m.pack();}

export async function createRenderer(canvas,progress){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
 if(!gl)throw new Error('This test needs WebGL 2, which this browser or graphics card does not offer.');
 const ext={aniso:gl.getExtension('EXT_texture_filter_anisotropic'),multi:gl.getExtension('WEBGL_multi_draw'),timer:gl.getExtension('EXT_disjoint_timer_query_webgl2'),float:gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'),info:gl.getExtension('WEBGL_debug_renderer_info')};
 const files=['light.webp','flicker.webp','probes.bin'].map(async f=>{const r=await fetch(f);if(!r.ok)throw new Error('Could not load '+f);return f.endsWith('bin')?new Uint8Array(await r.arrayBuffer()):createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});});
 await progress('Building Level 0',.15);
 const map=buildMap(),{S:surf,LH}=buildSurfaces(map);
 // ---- programs ----
 const progs=[];
 function program(vs,fs,def=''){const p=gl.createProgram(),add=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s.replace('#version 300 es\n','#version 300 es\n'+def));gl.compileShader(h);gl.attachShader(p,h);return h;};const a=add(gl.VERTEX_SHADER,vs),b=add(gl.FRAGMENT_SHADER,fs);gl.linkProgram(p);const o={p,u:{}};
  o.ready=()=>{if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Shader: '+(gl.getShaderInfoLog(a)||gl.getShaderInfoLog(b)||gl.getProgramInfoLog(p)));
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');o.u[n]=gl.getUniformLocation(p,n);}
   const k=gl.getUniformBlockIndex(p,'Frame');if(k!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,k,0);gl.useProgram(p);for(const[n,t]of Object.entries(UNIT))if(o.u[n])gl.uniform1i(o.u[n],t);};progs.push(o);return o;}
 const UNIT={uLM:0,uLF:1,uNoise:2,uShadow:3,uAlb:4,uNrm:5,uZone:6,uMap:7,uPanels:8,uWet:9,uP0:10,uP1:11,uT:12,uB:13};
 const P={world:program(S.WORLD_VS,S.WORLD_FS,'#define REFLECT\n'),worldLite:program(S.WORLD_VS,S.WORLD_FS),worldS:program(S.WORLD_VS,S.EMPTY_FS,'#define SHADOW\n'),
  prop:program(S.DYN_VS,S.DYN_FS,'#define INST\n'),propS:program(S.DYN_VS,S.EMPTY_FS,'#define INST\n#define SHADOW\n'),beast:program(S.DYN_VS,S.DYN_FS,'#define SKIN\n'),beastS:program(S.DYN_VS,S.EMPTY_FS,'#define SKIN\n#define SHADOW\n'),view:program(S.DYN_VS,S.DYN_FS,'#define VIEW\n'),
  dust:program(S.DUST_VS,S.DUST_FS),down:program(S.FULL_VS,S.DOWN_FS),up:program(S.FULL_VS,S.UP_FS),post:program(S.FULL_VS,S.POST_FS),alb:program(S.FULL_VS,S.ALB_FS),nrm:program(S.FULL_VS,S.NRM_FS),noise:program(S.FULL_VS,S.NOISE_FS)};
 await progress('Compiling shaders',.3);for(const o of progs)o.ready();
 // ---- textures ----
 const bind=(name,tex,target=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+UNIT[name]);gl.bindTexture(target,tex);};
 const para=(t,min,mag,wrap)=>{gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(t,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(t,gl.TEXTURE_WRAP_T,wrap);};
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 const tex2=(name,w,h,ifm,fm,data,filter=gl.NEAREST,type=gl.UNSIGNED_BYTE)=>{const t=gl.createTexture();bind(name,t);gl.texImage2D(gl.TEXTURE_2D,0,ifm,w,h,0,fm,type,data);para(gl.TEXTURE_2D,filter,filter,gl.CLAMP_TO_EDGE);return t;};
 const zones=buildZones(map),panels=new Uint8Array(160*160),wet=new Uint8Array(SIZE*SIZE);
 for(const l of map.lights)if(!l.off)for(const k of[0,1])panels[l.cz*160+l.cx+k]=l.id===255?255:l.id?l.id+1:1;
 for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){let w=0;for(const[a,b,r]of map.wet)w=Math.max(w,Math.min(1,(r-Math.hypot(a-x-.5,b-z-.5))/(r*.62)));wet[z*SIZE+x]=w*255;}
 tex2('uZone',SIZE,SIZE,gl.R8UI,gl.RED_INTEGER,zones);tex2('uMap',N,N,gl.R8UI,gl.RED_INTEGER,map.g);tex2('uPanels',160,160,gl.R8UI,gl.RED_INTEGER,panels);tex2('uWet',SIZE,SIZE,gl.R8,gl.RED,wet,gl.LINEAR);
 const quadVAO=gl.createVertexArray(),fb=gl.createFramebuffer();
 const full=()=>{gl.bindVertexArray(quadVAO);gl.drawArrays(gl.TRIANGLES,0,3);};
 gl.disable(gl.DEPTH_TEST);
 {const t=gl.createTexture();bind('uNoise',t);gl.texStorage2D(gl.TEXTURE_2D,9,gl.RGBA8,256,256);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,256,256);gl.useProgram(P.noise.p);full();gl.generateMipmap(gl.TEXTURE_2D);para(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);}
 let mats=[],matSize=0;
 function materials(size,aniso){
  if(size!==matSize){matSize=size;mats.forEach(t=>gl.deleteTexture(t));mats=[];
   for(const[name,pr,fmt]of[['uAlb',P.alb,gl.SRGB8_ALPHA8],['uNrm',P.nrm,gl.RGBA8]]){const t=gl.createTexture();mats.push(t);bind(name,t,gl.TEXTURE_2D_ARRAY);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(size)+1,fmt,size,size,4);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(pr.p);gl.viewport(0,0,size,size);
    for(let l=0;l<4;l++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,l);gl.uniform1i(pr.u.uL,l);full();}
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);para(gl.TEXTURE_2D_ARRAY,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);}}
  if(ext.aniso)for(const[i,n]of['uAlb','uNrm'].entries()){bind(n,mats[i],gl.TEXTURE_2D_ARRAY);gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(aniso,gl.getParameter(ext.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}}
 await progress('Loading baked light',.55);
 const[lm,lf,pb]=await Promise.all(files);
 for(const[n,img]of[['uLM',lm],['uLF',lf]]){const t=gl.createTexture();bind(n,t);if(n==='uLF')gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,img);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,img);para(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);}
 for(const[n,o]of[['uP0',0],['uP1',4]]){const d=new Uint8Array(SIZE*SIZE*8);for(let i=0;i<SIZE*SIZE*2;i++)for(let k=0;k<4;k++)d[i*4+k]=pb[i*8+o+k];const t=gl.createTexture();bind(n,t,gl.TEXTURE_3D);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,SIZE,SIZE,2,0,gl.RGBA,gl.UNSIGNED_BYTE,d);para(gl.TEXTURE_3D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);}
 // ---- building geometry, grouped by 8 m chunk ----
 await progress('Placing walls',.75);
 const verts=[],idx=[],chunks=Array.from({length:NC*NC},()=>({q:[],i:0,n:0,s:0,props:[]}));
 const V=(p,u,v,d,mat,id=0)=>{verts.push([p[0],p[1],p[2],u,v,d,mat,id]);return verts.length-1;};
 const up=(o,s,a,b,off=0)=>[0,1,2].map(k=>o[k]+s.u[k]*a+s.v[k]*b+s.n[k]*off);
 for(const s of surf){const c=chunks[s.chunk],lu=a=>(s.ax+.5+Math.max(0,Math.min(1,a/s.L))*(s.w-1))/LW,lv=b=>(s.ay+.5+b/s.W*(s.h-1))/LH,mat=s.d<4?0:3;
  const Q=(a0,b0,a1,b1,of,d=s.d,mt=mat,top)=>c.q.push([[a0,b0,of],[a1,b0,of],[a1,b1,top??of],[a0,b1,top??of]].map(([a,b,f])=>V(up(s.o,s,a,b,f),lu(a),lv(Math.min(b,s.W)),d,mt)));
  Q(0,0,s.L,s.W,0);if(s.d<4&&s.y0===0&&s.W>.5){Q(-.014,0,s.L+.014,.095,.014,s.d,3);Q(-.014,.095,s.L+.014,.108,.014,s.d,3,.002);}}
 const flat=chunks.map(()=>[]);for(let z=0;z<NC;z++)for(let x=0;x<NC;x++){const c=z*NC+x,w=CH*T;for(const[d,y,off]of[[4,0,0],[5,H,768]])flat[c].push([[x,z],[x+1,z],[x+1,z+1],[x,z+1]].map(([a,b])=>V([a*w,y,b*w],(Math.min(Math.max(a*w*8,.5),767.5)+off)/LW,Math.min(Math.max(b*w*8,.5),767.5)/LH,d,d===4?1:2)));}
 for(const l of map.lights)if(!l.off){const c=Math.floor(l.z/8)*NC+Math.floor(l.x/8);chunks[c].q.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>V([l.x+a*.6,H-.006,l.z+b*.3],(a+1)/2*60000/65535,(b+1)/2*60000/65535,5,5,l.id===255?255:l.id?l.id+1:1)));}
 chunks.forEach((c,k)=>{c.i=idx.length;for(const q of c.q)idx.push(q[0],q[1],q[2],q[0],q[2],q[3]);c.s=idx.length-c.i;for(const q of flat[k])idx.push(q[0],q[1],q[2],q[0],q[2],q[3]);c.n=idx.length-c.i;c.q=null;c.x=(k%NC+.5)*8;c.z=((k/NC|0)+.5)*8;});
 map.props.forEach(p=>chunks[Math.floor(p.z/8)*NC+Math.floor(p.x/8)].props.push(p));
 const vb=new ArrayBuffer(verts.length*20),vf=new Float32Array(vb),vs=new Uint16Array(vb),vu=new Uint8Array(vb);verts.forEach((v,i)=>{vf.set(v.slice(0,3),i*5);vs[i*10+6]=Math.round(v[3]*65535);vs[i*10+7]=Math.round(v[4]*65535);vu.set([v[5],v[6],v[7],0],i*20+16);});
 const buf=(t,d,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b;};
 const worldVAO=gl.createVertexArray();gl.bindVertexArray(worldVAO);buf(gl.ARRAY_BUFFER,vb);buf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_SHORT,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,20,16);
 const instBuf=gl.createBuffer(),INST=map.props.length;gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,INST*16,gl.DYNAMIC_DRAW);const instData=new Float32Array(INST*4);
 function model(p,inst){const vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(gl.ARRAY_BUFFER,p.data);buf(gl.ELEMENT_ARRAY_BUFFER,p.index);
  for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,3,gl.BYTE,true,28,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,28,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,28,20);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,24);
  if(inst){gl.enableVertexAttribArray(5);gl.vertexAttribDivisor(5,1);}return{vao,count:p.count,type:p.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,n:0,first:0};}
 const pm=buildProps(),props={};for(const k in pm)props[k]=model(pm[k],true);
 await progress('Waking it up',.88);const beast=model(buildCreature()),torch=model(torchModel());gl.bindVertexArray(null);
 const ubo=gl.createBuffer(),U=new Float32Array(152);gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,U.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo);
 // ---- render targets ----
 let q={...PRESETS.high},W=0,Ht=0,scene=null,blooms=[],shadow=null,shadowSize=0;const maxS=gl.getParameter(gl.MAX_SAMPLES),freeT=[];
 const target=(w,h,fmt,filter=gl.LINEAR)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNIT.uT);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);para(gl.TEXTURE_2D,filter,filter,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h};};
 const kill=o=>{if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);if(o.mf)gl.deleteFramebuffer(o.mf);for(const r of[o.rc,o.rd])if(r)gl.deleteRenderbuffer(r);};
 function targets(w,h){W=w;Ht=h;kill(scene);blooms.forEach(kill);blooms=[];scene=target(w,h,gl.RGBA8);const s=Math.min(q.msaa,maxS);
  const rb=(fmt)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);s?gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,w,h):gl.renderbufferStorage(gl.RENDERBUFFER,fmt,w,h);return r;};
  scene.rd=rb(gl.DEPTH_COMPONENT24);if(s){scene.rc=rb(gl.RGBA8);scene.mf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,scene.mf);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,scene.rc);}else gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,scene.rd);
  if(q.bloom){let a=w>>1,b=h>>1;for(let i=0;i<5&&a>7&&b>7;i++){blooms.push(target(a,b,ext.float&&gl.getExtension('EXT_color_buffer_float')?gl.R11F_G11F_B10F:gl.RGBA8));a>>=1;b>>=1;}}}
 function shadowMap(size){if(size===shadowSize)return;shadowSize=size;kill(shadow);const t=gl.createTexture();bind('uShadow',t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);para(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.clear(gl.DEPTH_BUFFER_BIT);shadow={t,f};}
 let dyn=1,dirty=true;
 function apply(o){q={...q,...o};materials(q.tex,q.aniso);shadowMap(q.shadow);dirty=true;}
 function size(){const d=Math.min(devicePixelRatio||1,q.scale>1?2:1.25),cw=Math.max(16,Math.round(canvas.clientWidth*d)),ch=Math.max(16,Math.round(canvas.clientHeight*d));if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;dirty=true;}
  const s=q.scale*dyn,w=Math.max(16,Math.round(cw*s)),h=Math.max(16,Math.round(ch*s));if(dirty||w!==W||h!==Ht){dirty=false;targets(w,h);}}
 apply({});
 // ---- visibility: sweep rays through the floor plan every frame and draw only the chunks they reach ----
 const seen=new Uint32Array(NC*NC),RAYS=900,rays=Array.from({length:RAYS},(_,i)=>i*Math.PI*2/RAYS);let frame=60;
 function sweep(px,pz){const g=map.g,jit=(frame*.618%1)*Math.PI*2/RAYS;
  for(let r=0;r<RAYS;r++){const dx=Math.cos(rays[r]+jit),dz=Math.sin(rays[r]+jit),sx=dx>0?1:-1,sz=dz>0?1:-1,ax=T/Math.abs(dx),az=T/Math.abs(dz);let x=px/T|0,z=pz/T|0,tx=((dx>0?x+1:x)*T-px)/dx,tz=((dz>0?z+1:z)*T-pz)/dz;
   for(let n=0;n<700;n++){seen[(z>>5)*NC+(x>>5)]=frame;if(g[z*N+x]===1)break;if(tx<tz){tx+=ax;x+=sx;}else{tz+=az;z+=sz;}if(x<0||z<0||x>=N||z>=N)break;}}}
 function visible(cam,vp){frame++;sweep(Math.min(95.7,Math.max(.3,cam[0])),Math.min(95.7,Math.max(.3,cam[2])));const out=[];
  for(let c=0;c<chunks.length;c++){if(frame-seen[c]>24)continue;const k=chunks[c];let no=false;
   for(let pl=0;pl<5&&!no;pl++){const s=pl&1?-1:1,r=pl>>1,A=pl===4?[vp[3],vp[7],vp[11],vp[15]]:[0,1,2,3].map(j=>vp[j*4+3]+s*vp[j*4+r]);const e=4.02;if(A[0]*k.x+A[1]*1.4+A[2]*k.z+A[3]+Math.abs(A[0])*e+Math.abs(A[1])*1.42+Math.abs(A[2])*e<0)no=true;}
   if(!no){k.d=Math.hypot(k.x-cam[0],k.z-cam[2]);out.push(k);}}
  return out.sort((a,b)=>a.d-b.d);}
 const stats={calls:0,tris:0,chunks:0,props:0,gpu:0,w:0,h:0};
 function drawWorld(list,solidOnly){gl.bindVertexArray(worldVAO);const n=list.length;if(!n)return;const cs=list.map(c=>solidOnly?c.s:c.n),os=list.map(c=>c.i*4);for(const c of cs)stats.tris+=c/3;
  if(ext.multi){ext.multi.multiDrawElementsWEBGL(gl.TRIANGLES,new Int32Array(cs),0,gl.UNSIGNED_INT,new Int32Array(os),0,n);stats.calls++;}else for(let i=0;i<n;i++){gl.drawElements(gl.TRIANGLES,cs[i],gl.UNSIGNED_INT,os[i]);stats.calls++;}}
 function gather(list,cam){let o=0;const by={};for(const c of list)for(const p of c.props){const d=Math.hypot(p.x-cam[0],p.z-cam[2]);if(d>(RADIUS[p.t]||p.t==='lamp'||p.t==='tile'?55:20))continue;(by[p.t]??=[]).push(p);}
  for(const k in props){const l=by[k]||[];props[k].first=o;props[k].n=l.length;for(const p of l){instData.set([p.x,p.z,p.a,p.s],o*4);o++;}}
  gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);if(o)gl.bufferSubData(gl.ARRAY_BUFFER,0,instData,0,o*4);stats.props=o;}
 function drawProps(sh){for(const k in props){const p=props[k];if(!p.n||(sh&&(k==='paper'||k==='outlet'||k==='drip')))continue;gl.bindVertexArray(p.vao);gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.vertexAttribPointer(5,4,gl.FLOAT,false,16,p.first*16);gl.drawElementsInstanced(gl.TRIANGLES,p.count,p.type,0,p.n);stats.calls++;stats.tris+=p.count/3*p.n;}}
 const queries=[];
 function render(f){ // f: cam[3], view (camera world matrix), fov, time, flick[16*4], power, torch {on,pos,dir,model}, beast, opts
  size();stats.calls=stats.tris=0;const as=canvas.width/canvas.height,inv=m4.inv(f.view),proj=m4.persp(f.fov,as,.05,130),vp=m4.mul(proj,inv);
  let qy=null;if(ext.timer&&queries.length<6&&f.time_gpu!==false){qy=gl.createQuery();gl.beginQuery(ext.timer.TIME_ELAPSED_EXT,qy);}
  const list=visible(f.cam,vp);stats.chunks=list.length;gather(list,f.cam);
  U.set(vp,0);const L=f.torch;let sm=null;
  if(L.power>0){const yaw=Math.atan2(-L.dir[0],-L.dir[2]),pt=Math.asin(L.dir[1]);sm=m4.mul(m4.persp(1.30,1,.08,36),m4.inv(m4.cam(L.pos,yaw,pt,0)));U.set(sm,16);}
  U.set([...f.cam,f.time%1000,...L.pos,L.power,...L.dir,f.power],32);U.set(f.flick,44);const b=f.beast;if(b)U.set(b.occ,108);else U.fill(-99,108,132);
  U.set([0,1.3/q.shadow,f.exposure,q.detail],132);
  let bd=1e9,drip=[0,0,-1,0];for(const p of map.props)if(p.t==='drip'){const d=Math.hypot(p.x-f.cam[0],p.z-f.cam[2]);if(d<bd){bd=d;const k=(f.time%1000+p.s*43)%2.6,land=1.7+Math.sqrt(2.785/4.9);drip=[p.x,p.z,(k-land+2.6)%2.6,0];}}U.set(drip,136);
  gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,U);
  const beastOn=b&&(()=>{const c=vp,x=b.x,z=b.z,w=c[3]*x+c[7]*1.3+c[11]*z+c[15],X=c[0]*x+c[4]*1.3+c[8]*z+c[12];const k=(z/8|0)*NC+(x/8|0);return frame-seen[k]<=24&&w>-2.5&&Math.abs(X)<w+3.5;})();
  const beastU=p=>{gl.useProgram(p.p);gl.uniform4fv(p.u.uB,b.bones);gl.uniform4f(p.u.uSway,-b.vel[0]*.09,0,-b.vel[1]*.09,1);if(p.u.uTint)gl.uniform4f(p.u.uTint,1,.93,.74,b.glow*4.5);gl.bindVertexArray(beast.vao);gl.drawElements(gl.TRIANGLES,beast.count,beast.type,0);stats.calls++;stats.tris+=beast.count/3;};
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(sm){gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.f);gl.viewport(0,0,q.shadow,q.shadow);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2);const near=list.filter(c=>c.d<30);gl.useProgram(P.worldS.p);drawWorld(near,true);gl.useProgram(P.propS.p);drawProps(true);if(beastOn)beastU(P.beastS);gl.disable(gl.POLYGON_OFFSET_FILL);}
  const out=scene.mf||scene.f;gl.bindFramebuffer(gl.FRAMEBUFFER,out);gl.viewport(0,0,W,Ht);gl.clearColor(.30*f.power,.27*f.power,.17*f.power,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  if(L.model){const p=P.view;gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uModel,false,L.model);gl.uniformMatrix4fv(p.u.uInv,false,f.view);gl.uniformMatrix4fv(p.u.uProj,false,m4.persp(.86,as,.02,4));gl.uniform4f(p.u.uTint,1,.95,.84,L.power>0?7:0);gl.bindVertexArray(torch.vao);gl.drawElements(gl.TRIANGLES,torch.count,torch.type,0);stats.calls++;stats.tris+=torch.count/3;}
  if(beastOn)beastU(P.beast);
  gl.useProgram(P.prop.p);drawProps(false);gl.useProgram((q.reflect?P.world:P.worldLite).p);drawWorld(list);
  if(q.dust){gl.useProgram(P.dust.p);gl.uniform1f(P.dust.u.uPx,Ht);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.bindVertexArray(quadVAO);gl.drawArrays(gl.POINTS,0,q.dust);gl.depthMask(true);gl.disable(gl.BLEND);stats.calls++;}
  if(scene.mf){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scene.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.f);gl.blitFramebuffer(0,0,W,Ht,0,0,W,Ht,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);}
  gl.disable(gl.DEPTH_TEST);
  if(blooms.length){const d=P.down;gl.useProgram(d.p);let src=scene;for(const[i,t]of blooms.entries()){gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);bind('uT',src.t);gl.uniform2f(d.u.uPx,1/src.w,1/src.h);gl.uniform1f(d.u.uFirst,i?0:1);full();src=t;}
   const u=P.up;gl.useProgram(u.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=blooms.length-1;i>0;i--){const s=blooms[i],t=blooms[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);bind('uT',s.t);gl.uniform2f(u.u.uPx,1/s.w,1/s.h);full();}gl.disable(gl.BLEND);bind('uB',blooms[0].t);}
  const p=P.post;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(p.p);bind('uT',scene.t);gl.uniform2f(p.u.uPx,1/W,1/Ht);gl.uniform4f(p.u.uO,blooms.length?.085:0,q.scale*dyn<1?.75:.3,f.tape?1:0,f.time%1000);full();
  stats.calls+=blooms.length*2+1;stats.w=W;stats.h=Ht;
  if(qy){gl.endQuery(ext.timer.TIME_ELAPSED_EXT);queries.push(qy);}
  while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){const k=queries.shift();if(!gl.getParameter(ext.timer.GPU_DISJOINT_EXT))stats.gpu=stats.gpu*.9+gl.getQueryParameter(k,gl.QUERY_RESULT)/1e6*.1;gl.deleteQuery(k);}
 }
 return{gl,map,render,apply,stats,get q(){return q;},hasTimer:!!ext.timer,get dyn(){return dyn;},set dyn(v){dyn=Math.max(.5,Math.min(1,Math.round(v*20)/20));},gpuName:ext.info?gl.getParameter(ext.info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
}
