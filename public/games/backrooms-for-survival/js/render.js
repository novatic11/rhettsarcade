// WebGL2 renderer. Order of work each frame: shadow map (torch only) -> scene -> bloom -> final pass.
import * as S from './shaders.js';
import {buildMap,buildSurfaces,buildZones,dims,topOf,N,T,NC,CH,LW,SIZE,H,DIR} from './map.js';
import {buildLab} from './lab.js';
import {buildStore,buildWorks} from './depths.js';
import {unpack,pose} from './ents.js';
import {drawSigns} from './signs.js';
import {buildProps,buildFar,compassBody,torchBody,RADIUS} from './props.js';
import {Mesh,mv,rx,ry,rz} from './mesh.js';
import * as SW from './shaders-wild.js';
import {buildLevel} from './levels.js';
import {drawSigns2} from './signs2.js';
import {RIDE_FS} from './shaders-ride.js';
import {createScenes} from './scenes.js';
import {LEVELS,KEYS,SUBKEYS,plan,MAT,MATID} from './tree.js';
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

export async function createRenderer(canvas,progress){
 const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,depth:false,stencil:false,powerPreference:'high-performance'});
 if(!gl)throw new Error('This test needs WebGL 2, which this browser or graphics card does not offer.');
 const ext={aniso:gl.getExtension('EXT_texture_filter_anisotropic'),multi:gl.getExtension('WEBGL_multi_draw'),timer:gl.getExtension('EXT_disjoint_timer_query_webgl2'),float:gl.getExtension('EXT_color_buffer_float')||gl.getExtension('EXT_color_buffer_half_float'),info:gl.getExtension('WEBGL_debug_renderer_info')};
 const files=['light.webp','flicker.webp','probes.bin','lab-light.webp','lab-flicker.webp','lab-probes.bin','hand-grip.bin','hand-grip.webp','hand-grip-n.webp','hand-hold.bin','hand-hold.webp','hand-hold-n.webp'].map(async f=>{const r=await fetch(f);if(!r.ok)throw new Error('Could not load '+f);return f.endsWith('bin')?new Uint8Array(await r.arrayBuffer()):createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});});
 await progress('Building Level 0',.15);
 // ---- programs ----
 const progs=[];
 function program(vs,fs,def=''){const p=gl.createProgram(),add=(t,s)=>{const h=gl.createShader(t);gl.shaderSource(h,s.replace('#version 300 es\n','#version 300 es\n'+def));gl.compileShader(h);gl.attachShader(p,h);return h;};const a=add(gl.VERTEX_SHADER,vs),b=add(gl.FRAGMENT_SHADER,fs);gl.linkProgram(p);const o={p,u:{}};
  o.ready=()=>{if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('Shader: '+(gl.getShaderInfoLog(a)||gl.getShaderInfoLog(b)||gl.getProgramInfoLog(p)));
   for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){const n=gl.getActiveUniform(p,i).name.replace('[0]','');o.u[n]=gl.getUniformLocation(p,n);}
   const k=gl.getUniformBlockIndex(p,'Frame');if(k!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,k,0);const th=gl.getUniformBlockIndex(p,'Theme');if(th!==gl.INVALID_INDEX)gl.uniformBlockBinding(p,th,1);gl.useProgram(p);for(const[n,t]of Object.entries(UNIT))if(o.u[n])gl.uniform1i(o.u[n],t);};progs.push(o);return o;}
 const UNIT={uLM:0,uLF:1,uNoise:2,uShadow:3,uAlb:4,uNrm:5,uZone:6,uMap:7,uPanels:8,uWet:9,uP0:10,uP1:11,uT:12,uB:13,uDist:14,uSign:15,uKind:20,uSign2:21,uSoft:22,uShore:23};
 const HANDS={torch:16,compass:18};
 const P={world:program(S.WORLD_VS,S.WORLD_FS,'#define REFLECT\n'),worldLite:program(S.WORLD_VS,S.WORLD_FS),worldS:program(S.WORLD_VS,S.EMPTY_FS,'#define SHADOW\n'),
  prop:program(S.DYN_VS,S.DYN_FS,'#define INST\n'),propS:program(S.DYN_VS,S.EMPTY_FS,'#define INST\n#define SHADOW\n'),view:program(S.DYN_VS,S.DYN_FS,'#define VIEW\n'),
  ent:program(S.ENT_VS,S.DYN_FS),entS:program(S.ENT_VS,S.EMPTY_FS,'#define SHADOW\n'),
  shaft:program(S.FULL_VS,S.SHAFT_FS),loose:program(S.DYN_VS,S.DYN_FS,'#define VOID\n'),motes:program(S.DUST_VS,S.DUST_FS,'#define VOID\n'),
  dust:program(S.DUST_VS,S.DUST_FS),down:program(S.FULL_VS,S.DOWN_FS),up:program(S.FULL_VS,S.UP_FS),post:program(S.FULL_VS,S.POST_FS),alb:program(S.FULL_VS,S.ALB_FS),nrm:program(S.FULL_VS,S.NRM_FS),noise:program(S.FULL_VS,S.NOISE_FS)};
 // The tree of levels has its own set, compiled when the first of those levels opens.
 // One program per kind of ride, made just before its first use.
 const rides={},rideProgram=k=>rides[k]??=program(S.FULL_VS,RIDE_FS,`#define RIDE ${k}\n`);
 let PW=null;function wildPrograms(){if(PW)return;const d='#define WILD\n',fs=S.DYN_FS.replace(S.LIGHT,SW.LIGHTW);PW={world:program(SW.WILD_VS,SW.WILD_FS,d+'#define REFLECT\n'),worldLite:program(SW.WILD_VS,SW.WILD_FS,d),prop:program(S.DYN_VS,fs,d+'#define INST\n'),propS:program(S.DYN_VS,S.EMPTY_FS,d+'#define INST\n#define SHADOW\n'),view:program(S.DYN_VS,fs,d+'#define VIEW\n'),ent:program(S.ENT_VS,fs,d),sky:program(SW.SKY_VS,SW.SKY_FS,d),alb:program(S.FULL_VS,SW.ALB1_FS),nrm:program(S.FULL_VS,SW.NRM1_FS)};for(const o of Object.values(PW))o.ready();const fm=buildFar(pm);for(const k in fm){props[k]=model(fm[k],true);props[k].far=props[k.slice(0,-1)].far;}
  const t=gl.createTexture();bind('uSign2',t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,drawSigns2());gl.generateMipmap(gl.TEXTURE_2D);para(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);if(ext.aniso)gl.texParameterf(gl.TEXTURE_2D,ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);}
 await progress('Compiling shaders',.3);for(const o of progs)o.ready();
 // ---- textures ----
 const bind=(name,tex,target=gl.TEXTURE_2D)=>{gl.activeTexture(gl.TEXTURE0+UNIT[name]);gl.bindTexture(target,tex);};
 const para=(t,min,mag,wrap)=>{gl.texParameteri(t,gl.TEXTURE_MIN_FILTER,min);gl.texParameteri(t,gl.TEXTURE_MAG_FILTER,mag);gl.texParameteri(t,gl.TEXTURE_WRAP_S,wrap);gl.texParameteri(t,gl.TEXTURE_WRAP_T,wrap);};
 gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);
 const tex2=(name,w,h,ifm,fm,data,filter=gl.NEAREST,type=gl.UNSIGNED_BYTE)=>{const t=gl.createTexture();bind(name,t);gl.texImage2D(gl.TEXTURE_2D,0,ifm,w,h,0,fm,type,data);para(gl.TEXTURE_2D,filter,filter,gl.CLAMP_TO_EDGE);return t;};
 const distTex=tex2('uDist',SIZE,SIZE,gl.R8,gl.RED,new Uint8Array(SIZE*SIZE),gl.LINEAR);
 const quadVAO=gl.createVertexArray(),fb=gl.createFramebuffer();
 const full=()=>{gl.bindVertexArray(quadVAO);gl.drawArrays(gl.TRIANGLES,0,3);};full.vao=quadVAO;
 gl.disable(gl.DEPTH_TEST);
 {const t=gl.createTexture();bind('uNoise',t);gl.texStorage2D(gl.TEXTURE_2D,9,gl.RGBA8,256,256);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);gl.viewport(0,0,256,256);gl.useProgram(P.noise.p);full();gl.generateMipmap(gl.TEXTURE_2D);para(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);}
 let mats=[],matSize=0;
 function materials(size,aniso){
  if(size!==matSize){matSize=size;mats.forEach(t=>gl.deleteTexture(t));mats=[];
   for(const[name,pr,fmt]of[['uAlb',P.alb,gl.SRGB8_ALPHA8],['uNrm',P.nrm,gl.RGBA8]]){const t=gl.createTexture();mats.push(t);bind(name,t,gl.TEXTURE_2D_ARRAY);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(size)+1,fmt,size,size,9);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(pr.p);gl.viewport(0,0,size,size);
    for(let l=0;l<9;l++){gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,t,0,l);gl.uniform1i(pr.u.uL,l);full();}
    gl.generateMipmap(gl.TEXTURE_2D_ARRAY);para(gl.TEXTURE_2D_ARRAY,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);}}
  if(ext.aniso)for(const[i,n]of['uAlb','uNrm'].entries()){bind(n,mats[i],gl.TEXTURE_2D_ARRAY);gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(aniso,gl.getParameter(ext.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}}
 // The materials of one level of the tree, drawn when you walk in.
 let wmats=[],wsize=0,wkey='';const layersOf=L=>[...new Set(L.zones.flatMap(z=>[z[0],z[2],z[4]]))];
 function wildMaterials(L){const l=layersOf(L),key=l.join()+q.tex;gl.disable(gl.DEPTH_TEST);gl.disable(gl.BLEND);
  if(wsize!==q.tex){wmats.forEach(t=>gl.deleteTexture(t));wsize=q.tex;wkey='';wmats=[['uAlb',gl.SRGB8_ALPHA8],['uNrm',gl.RGBA8]].map(([n,fmt])=>{const t=gl.createTexture();bind(n,t,gl.TEXTURE_2D_ARRAY);gl.texStorage3D(gl.TEXTURE_2D_ARRAY,Math.log2(wsize)+1,fmt,wsize,wsize,6);para(gl.TEXTURE_2D_ARRAY,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.REPEAT);return t;});}
  for(const[i,n]of['uAlb','uNrm'].entries()){bind(n,wmats[i],gl.TEXTURE_2D_ARRAY);if(key!==wkey){const pr=i?PW.nrm:PW.alb;gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.useProgram(pr.p);gl.viewport(0,0,wsize,wsize);l.forEach((m,k)=>{gl.framebufferTextureLayer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,wmats[i],0,k);gl.uniform1i(pr.u.uL,MATID[m]);full();});gl.generateMipmap(gl.TEXTURE_2D_ARRAY);}if(ext.aniso)gl.texParameterf(gl.TEXTURE_2D_ARRAY,ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT,Math.min(q.aniso,gl.getParameter(ext.aniso.MAX_TEXTURE_MAX_ANISOTROPY_EXT)));}wkey=key;}
 const themeBuf=gl.createBuffer(),TH=new Float32Array(120);
 function theme(L,m){const l=layersOf(L);for(let z=0;z<4;z++){const Z=L.zones[Math.min(z,L.zones.length-1)];for(let k=0;k<3;k++){const n=Z[k*2],t=Z[k*2+1],M=MAT[n];TH.set([...t,l.indexOf(n)+.9/M[0]],(z*3+k)*4);TH.set([...M[1].map((v,i)=>v*t[i]),MATID[n]],(18+z*3+k)*4);}}
  TH.set([...L.fog,...L.panel,L.sky,...L.probe,L.torch,L.gloss||0,0,L.black||0,0,...(L.skyc||[0,0,0]),L.far||70,...(L.water||[0,0,0]),L.abyss?2:L.water?1:0],48);gl.bindBuffer(gl.UNIFORM_BUFFER,themeBuf);gl.bufferData(gl.UNIFORM_BUFFER,TH,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,1,themeBuf);}
 await progress('Loading baked light',.55);
 const baked=await Promise.all(files);
 {const t=gl.createTexture();bind('uSign',t);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,drawSigns());gl.generateMipmap(gl.TEXTURE_2D);para(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);if(ext.aniso)gl.texParameterf(gl.TEXTURE_2D,ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);}
 // Each place is a map with its own baked light and geometry; use() switches between them.
 function place(map,[lm,lf,pb]){const{N,SIZE,NC,LM,LW,FS,PG}=dims(map),hi=map.hi;
 const {S:surf,LH}=buildSurfaces(map),tex=[],keep=(n,t,g=gl.TEXTURE_2D)=>tex.push([n,t,g]);
 const L=map.wild,sky=L?.sky||0,tall=sky?L.tall||0:0,inRoof=(x,z)=>map.roofed.some(r=>x>=r[0]&&x<r[2]&&z>=r[1]&&z<r[3]),bufs=[],hold=(t,d)=>{const b=buf(t,d);bufs.push(b);return b;};
 if(L){const k=new Uint8Array(N*N);for(let i=0;i<N*N;i++)k[i]=map.zone[i]|(sky&&!inRoof((i%N+.5)*T,((i/N|0)+.5)*T)?0:4)|(map.wave?.[i]?map.wave[i]===2?24:8:0);keep('uKind',tex2('uKind',N,N,gl.R8UI,gl.RED_INTEGER,k));
  // The same, blurred, so that the edge of water or of a path is a line and not a flight of steps. Walls take no part.
  const src=[0,1,2,3].map(q=>i=>map.zone[i]===q),z4=[...src,i=>!!map.wave?.[i],i=>map.wave?.[i]===2],K=[1,4,6,4,1],use=z4.map((f,q)=>{for(let i=0;i<N*N;i++)if(map.g[i]!==1&&f(i))return true;return false;}),out=[new Uint8Array(N*N*4),new Uint8Array(N*N*2)],wt=new Float32Array(N*N),tmp=new Float32Array(N*N),blur=f=>{const r=new Float32Array(N*N);for(let z=0;z<N;z++)for(let x=0;x<N;x++){let s=0;for(let e=-2;e<3;e++){const X=x+e;if(X>=0&&X<N&&f(z*N+X))s+=K[e+2];}tmp[z*N+x]=s;}for(let z=0;z<N;z++)for(let x=0;x<N;x++){let s=0;for(let e=-2;e<3;e++){const Z=z+e;if(Z>=0&&Z<N)s+=K[e+2]*tmp[Z*N+x];}r[z*N+x]=s;}return r;};
  wt.set(blur(i=>map.g[i]!==1));z4.forEach((f,q)=>{if(!use[q])return;const r=blur(i=>map.g[i]!==1&&f(i)),[A,w,o]=q<4?[out[0],4,q]:[out[1],2,q-4];for(let i=0;i<N*N;i++)A[i*w+o]=wt[i]?Math.round(r[i]/wt[i]*255):f(i)?255:0;});
  keep('uSoft',tex2('uSoft',N,N,gl.RGBA8,gl.RGBA,out[0],gl.LINEAR));keep('uShore',tex2('uShore',N,N,gl.RG8,gl.RG,out[1],gl.LINEAR));}
 const zones=buildZones(map),panels=new Uint8Array(PG*PG),wet=new Uint8Array(SIZE*SIZE),cells=map.g.slice();for(const w of map.windows||[])for(let x=Math.ceil((w.x-1.4)*4);x<(w.x+1.4)*4;x++)cells[Math.round(w.z*4)*N+x]=5;if(hi)for(let i=0;i<N*N;i++)cells[i]|=hi[i]<<4;
 for(const l of map.lights)if(!l.off)for(const k of[0,1])panels[l.cz*PG+l.cx+k]=l.id===255?255:l.id?l.id+1:1;
 for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){let w=0;for(const[a,b,r]of map.wet)w=Math.max(w,Math.min(1,(r-Math.hypot(a-x-.5,b-z-.5))/(r*.62)));wet[z*SIZE+x]=w*255;}
 keep('uZone',tex2('uZone',SIZE,SIZE,gl.R8UI,gl.RED_INTEGER,zones));keep('uMap',tex2('uMap',N,N,gl.R8UI,gl.RED_INTEGER,cells));keep('uPanels',tex2('uPanels',PG,PG,gl.R8UI,gl.RED_INTEGER,panels));keep('uWet',tex2('uWet',SIZE,SIZE,gl.R8,gl.RED,wet,gl.LINEAR));
 for(const[n,img]of[['uLM',lm],['uLF',lf]]){const t=gl.createTexture();keep(n,t);bind(n,t);if(n==='uLF')gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,gl.RED,gl.UNSIGNED_BYTE,img);else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGB8,gl.RGB,gl.UNSIGNED_BYTE,img);para(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);}
 for(const[n,o]of[['uP0',0],['uP1',4]]){const d=new Uint8Array(SIZE*SIZE*8);for(let i=0;i<SIZE*SIZE*2;i++)for(let k=0;k<4;k++)d[i*4+k]=pb[i*8+o+k];const t=gl.createTexture();keep(n,t,gl.TEXTURE_3D);bind(n,t,gl.TEXTURE_3D);gl.texImage3D(gl.TEXTURE_3D,0,gl.RGBA8,SIZE,SIZE,2,0,gl.RGBA,gl.UNSIGNED_BYTE,d);para(gl.TEXTURE_3D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_3D,gl.TEXTURE_WRAP_R,gl.CLAMP_TO_EDGE);}
 // Building geometry, grouped by 8 m chunk.
 const mid=(NC>>1)*NC+(NC>>1),verts=[],idx=[],chunks=Array.from({length:NC*NC},()=>({q:[],i:0,n:0,s:0,props:[]}));
 const V=(p,u,v,d,mat,id=0,n=0)=>{verts.push([p[0],p[1],p[2],u,v,d,mat,id,n]);return verts.length-1;};
 const up=(o,s,a,b,off=0)=>{const p=[0,1,2].map(k=>o[k]+s.u[k]*a+s.v[k]*b+s.n[k]*off);if(s.bend){const t=Math.max(0,Math.min(1,a/s.L)),[A,B]=s.bend;p[0]+=A.x+(B.x-A.x)*t;p[2]+=A.z+(B.z-A.z)*t;}return p;},lean=(s,a)=>{if(!s.bend)return 0;const q=s.bend[a>s.L/2?1:0].n;return 1+Math.round((Math.atan2(q[1],q[0])/6.28318+1)%1*254);};
 for(const s of surf){if(sky===3&&s.d<4&&(s.a<=3||s.a>=N-4))continue;const c=chunks[s.chunk],lu=a=>(s.ax+.5+Math.max(0,Math.min(1,a/s.L))*(s.w-1))/LW,lv=b=>(s.ay+.5+b/s.W*(s.h-1))/LH,mat=s.d<4?0:3;
  const Q=(a0,b0,a1,b1,of,d=s.d,mt=mat,top)=>c.q.push([[a0,b0,of],[a1,b0,of],[a1,b1,top??of],[a0,b1,top??of]].map(([a,b,f])=>V(up(s.o,s,a,b,f),lu(a),lv(Math.min(b,s.W)),d,mt,0,d<4?lean(s,a):0)));
  Q(0,0,s.L,s.W,0);if(sky&&tall&&s.d<4&&s.y1>H-.01&&!inRoof(s.o[0]+s.u[0]*.1-s.n[0]*.1,s.o[2]+s.u[2]*.1-s.n[2]*.1))Q(0,s.W,s.L,s.W+tall*(map.rise?map.rise(s.o[0]+s.u[0]*.1-s.n[0]*.1,s.o[2]+s.u[2]*.1-s.n[2]*.1):1),0);if((!L||L.trim)&&s.d<4&&s.y0===0&&s.W>.5){Q(-.014,0,s.L+.014,.095,.014,s.d,3);Q(-.014,.095,s.L+.014,.108,.014,s.d,3,.002);}}
 const flat=chunks.map(()=>[]);for(let z=0;z<NC;z++)for(let x=0;x<NC;x++){const c=z*NC+x,w=CH*T;for(const[d,y,off]of sky||hi?[[4,0,0]]:[[4,0,0],[5,H,FS]])flat[c].push([[x,z],[x+1,z],[x+1,z+1],[x,z+1]].map(([a,b])=>V([a*w,y,b*w],(Math.min(Math.max(a*w*LM,.5),FS-.5)+off)/LW,Math.min(Math.max(b*w*LM,.5),FS-.5)/LH,d,d===4?1:2)));}
 const LUf=(x,z,off)=>[(Math.min(Math.max(x*LM,.5),FS-.5)+off)/LW,Math.min(Math.max(z*LM,.5),FS-.5)/LH];
 // Rooms of different heights: each 8 m square gets as few ceiling pieces as it can. Walls count as any height.
 // Around a curved step in the ceiling the pieces are single tiles, with their corners moved along with the step.
 const slip=new Map();if(hi&&!sky&&map.curve)for(const s of surf){if(!s.bend||s.d>3)continue;const n=Math.round(s.L/T);for(let k=0;k<=n;k++){const x=Math.round((s.o[0]+s.u[0]*k*T)/T),z=Math.round((s.o[2]+s.u[2]*k*T)/T);let a=-1,step=false;for(const i of[z*N+x,z*N+x-1,z*N-N+x,z*N-N+x-1]){if(map.g[i]===1)continue;if(a>=0&&hi[i]!==a)step=true;a=hi[i];}if(step){const[A,B]=s.bend;slip.set(z*(N+1)+x,[A.x+(B.x-A.x)*k/n,A.z+(B.z-A.z)*k/n]);}}}
 const slid=(x,z)=>slip.size&&[[0,0],[1,0],[0,1],[1,1]].some(([a,b])=>slip.has((z+b)*(N+1)+x+a));
 if(hi&&!sky)for(let cz=0;cz<NC;cz++)for(let cx=0;cx<NC;cx++){const did=new Uint8Array(CH*CH),at=(i,j)=>{const k=(cz*CH+j)*N+cx*CH+i;return map.g[k]===1?-1:hi[k];};
  if(slip.size)for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const x=cx*CH+i,z=cz*CH+j;if(!slid(x,z))continue;let c=at(i,j);if(c<0){for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]])if(map.g[(z+b)*N+x+a]!==1)c=Math.max(c,hi[(z+b)*N+x+a]);}else did[j*CH+i]=1;if(c<0)continue;flat[cz*NC+cx].push([[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>{const o=slip.get((z+b)*(N+1)+x+a)||[0,0],X=(x+a)*T+o[0],Z=(z+b)*T+o[1];return V([X,topOf(c),Z],...LUf(X,Z,FS),5,2);}));}
  for(let j=0;j<CH;j++)for(let i=0;i<CH;i++){const c=at(i,j);if(c<0||did[j*CH+i])continue;const ok=(a,b)=>{const v=at(a,b);return v<0||v===c&&!did[b*CH+a];};let i0=i,i1=i+1,j1=j+1;while(i0>0&&ok(i0-1,j))i0--;while(i1<CH&&ok(i1,j))i1++;grow:while(j1<CH){for(let a=i0;a<i1;a++)if(!ok(a,j1))break grow;j1++;}
   for(let b=j;b<j1;b++)for(let a=i0;a<i1;a++)did[b*CH+a]=1;const X=[cx*8+i0*T,cx*8+i1*T],Z=[cz*8+j*T,cz*8+j1*T];flat[cz*NC+cx].push([[0,0],[1,0],[1,1],[0,1]].map(([a,b])=>V([X[a],topOf(c),Z[b]],...LUf(X[a],Z[b],FS),5,2)));}}
 // Under an open sky only the buildings have ceilings.
 if(sky)for(const[x0,z0,x1,z1]of map.roofed)for(let j=Math.floor(z0/8);j*8<z1;j++)for(let i=Math.floor(x0/8);i*8<x1;i++){const a=Math.max(x0,i*8),b=Math.min(x1,i*8+8),c=Math.max(z0,j*8),d=Math.min(z1,j*8+8);flat[j*NC+i].push([[a,c],[b,c],[b,d],[a,d]].map(([x,z])=>V([x,H,z],...LUf(x,z,FS),5,2)));}
 // The black sea goes on past the edge of the map.
 if(sky===3)for(const[a,c,b,d]of[[-160,-160,SIZE+160,0],[-160,SIZE,SIZE+160,SIZE+160],[-160,0,0,SIZE],[SIZE,0,SIZE+160,SIZE]])flat[mid].push([[a,c],[b,c],[b,d],[a,d]].map(([x,z])=>V([x,0,z],...LUf(x,z,0),4,1)));
 for(const l of map.lights)if(!l.off){const c=Math.floor(l.z/8)*NC+Math.floor(l.x/8);chunks[c].q.push([[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>V([l.x+a*.6,(l.y||H)-.006,l.z+b*.3],(a+1)/2*60000/65535,(b+1)/2*60000/65535,5,5,l.id===255?255:l.id?l.id+1:1)));}
 chunks.forEach((c,k)=>{c.i=idx.length;for(const q of c.q)idx.push(q[0],q[1],q[2],q[0],q[2],q[3]);c.s=idx.length-c.i;for(const q of flat[k])idx.push(q[0],q[1],q[2],q[0],q[2],q[3]);c.n=idx.length-c.i;c.q=null;c.x=(k%NC+.5)*8;c.z=((k/NC|0)+.5)*8;});
 map.props.forEach(p=>p.mv||chunks[Math.floor(p.z/8)*NC+Math.floor(p.x/8)].props.push(p));
 const vb=new ArrayBuffer(verts.length*20),vf=new Float32Array(vb),vs=new Uint16Array(vb),vu=new Uint8Array(vb);verts.forEach((v,i)=>{vf.set(v.slice(0,3),i*5);vs[i*10+6]=Math.round(v[3]*65535);vs[i*10+7]=Math.round(v[4]*65535);vu.set([v[5],v[6],v[7],v[8]],i*20+16);});
 const worldVAO=gl.createVertexArray();gl.bindVertexArray(worldVAO);hold(gl.ARRAY_BUFFER,vb);hold(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(idx));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_SHORT,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,20,16);gl.bindVertexArray(null);
 // The sewer's flood: a sheet over the channels that rises when the water comes, lower at the edges of the wide rooms.
 let flood=null;if(map.safe){const c=[],i=[],open=(x,z)=>map.at(Math.floor(x*4),Math.floor(z*4))!==1,zn=(x,z)=>map.zone[Math.floor(z*4)*N+Math.floor(x*4)],lift=(x,z)=>[[-.3,-.3],[.3,-.3],[-.3,.3],[.3,.3]].some(([a,b])=>open(x+a,z+b)&&zn(x+a,z+b))?0:1;for(let z=4;z<SIZE-4;z+=.5)for(let x=4;x<SIZE-4;x+=.5){if(!open(x+.25,z+.25)&&!open(x+.1,z+.1)&&!open(x+.4,z+.4)||zn(x+.25,z+.25))continue;const n=c.length;for(const[a,b]of[[0,0],[.5,0],[.5,.5],[0,.5]])c.push([x+a,z+b,lift(x+a,z+b)]);i.push(n,n+1,n+2,n,n+2,n+3);}
  const b=new ArrayBuffer(c.length*20),f=new Float32Array(b),s=new Uint16Array(b),u=new Uint8Array(b);c.forEach(([x,z,l],k)=>{f.set([x,0,z],k*5);const e=LUf(x,z,0);s[k*10+6]=e[0]*65535;s[k*10+7]=e[1]*65535;u.set([4,1,l,0],k*20+16);});const vao=gl.createVertexArray();gl.bindVertexArray(vao);hold(gl.ARRAY_BUFFER,b);hold(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(i));gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,20,0);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,2,gl.UNSIGNED_SHORT,true,20,12);gl.enableVertexAttribArray(2);gl.vertexAttribIPointer(2,4,gl.UNSIGNED_BYTE,20,16);gl.bindVertexArray(null);flood={vao,n:i.length};}
 let roof=null;if(L&&map.roofs.length){const m=new Mesh();for(const r of map.roofs)gable(m,r,L.plan||L.k);roof=model(m.pack(),true,bufs);}
 return{N,SIZE,NC,mid,map,tex,chunks,worldVAO,flood,roof,bufs,wild:L,cy:sky?Math.max(4,(H+tall)/2):hi?topOf(hi.reduce((a,b)=>Math.max(a,b),0))/2:1.4,seen:new Uint32Array(NC*NC),
  // Baked light at a point: [steady, flickering, which flickering source].
  light(x,z){const i=Math.max(0,Math.min(SIZE-1,z|0))*SIZE+Math.max(0,Math.min(SIZE-1,x|0)),a=pb[(i+SIZE*SIZE)*8]/255,b=pb[(i+SIZE*SIZE)*8+4]/255;return[a*a*4,b*b*4,zones[i]];}};}
 const buf=(t,d,u=gl.STATIC_DRAW)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,u);return b;};
 await progress('Opening the lab',.65);const places={lab:place(buildLab(),baked.slice(3))};await progress('Placing walls',.75);places.level=place(buildMap(),baked.slice(0,3));let here=places.level;
 // A pitched roof with rows of shingles, on boards that close the ends.
 function gable(m,[x0,z0,x1,z1,h],k){const cx=(x0+x1)/2,cz=(z0+z1)/2,w=(x1-x0)/2,d=(z1-z0)/2,a=Math.atan2(h,d),l=Math.hypot(h,d),c=k==='wheat'?[0x5b2a1e,0x6b3224,0x4f2419]:k==='snow'?[0xdfe7ec,0xeaf0f3,0xd3dde4]:k==='ocean'?[0x2b2a26,0x34322d,0x232220]:[0x34383f,0x3d424a,0x2c3036];
  for(const s of[-1,1]){const n=Math.round(l/.42);for(let i=0;i<n;i++)m.set({c:c[(i*2+(s>0?1:0))%3],r:.85,surf:0,ao:1}).at(mv(cx,H+.06+h*(i+.5)/n,cz+s*d*(1-(i+.5)/n)),rx(s*a),mv(0,.02,0),rx(s*.05)).box(0,0,0,w*2,.05,l/n+.07,.012);}
  m.set({c:c[0],r:.7}).at(mv(cx,H+h+.10,cz)).box(0,0,0,w*2+.1,.10,.24,.03);const g=k==='wheat'?0x7a2f22:k==='ocean'?0x4a4238:0xb9bfbf;for(const s of[-1,1]){const n=14;for(let i=0;i<n;i++){const y=h*(i+.5)/n,q=d*(1-(i+1)/n);if(q>.05)m.set({c:g,r:.7,surf:1}).at(mv(cx+s*(w-.5),H+y,cz)).box(0,0,0,.06,h/n+.01,q*2+.1,.004);}m.set({c:0xd8d8d0,r:.6,surf:1});for(const e of[-1,1])m.at(mv(cx+s*(w-.02),H+h/2+.03,cz+e*d/2),rx(e*a)).box(0,0,0,.05,.18,l+.1,.008);}
  m.set({c:0xd8d8d0,r:.6});for(const s of[-1,1])m.at(mv(cx,H-.02,cz+s*(d-.02))).box(0,0,0,w*2,.16,.05,.01);}
 function use(k){here=places[k];for(const[n,t,g]of here.tex)bind(n,t,g);if(here.wild){wildMaterials(here.wild);theme(here.wild);}else for(const[i,n]of['uAlb','uNrm'].entries())if(mats[i])bind(n,mats[i],gl.TEXTURE_2D_ARRAY);here.used=++uses;frame+=60;}
 let uses=0;
 // Old levels are thrown away once a few newer ones are loaded.
 function prune(){const l=Object.keys(places).filter(k=>places[k].wild&&places[k]!==here).sort((a,b)=>(places[a].used||0)-(places[b].used||0));while(l.length>2){const k=l.shift(),p=places[k];for(const[,t]of p.tex)gl.deleteTexture(t);for(const b of p.bufs)gl.deleteBuffer(b);gl.deleteVertexArray(p.worldVAO);delete places[k];delete pending[k];}}
 const instBuf=gl.createBuffer(),INST=3000;gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.bufferData(gl.ARRAY_BUFFER,INST*16,gl.DYNAMIC_DRAW);const instData=new Float32Array(INST*4);
 function model(p,inst,own){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const b0=buf(gl.ARRAY_BUFFER,p.data),b1=buf(gl.ELEMENT_ARRAY_BUFFER,p.index);own?.push(b0,b1);let size=0;{const f=new Float32Array(p.data.buffer||p.data,p.data.byteOffset||0,Math.floor(p.data.byteLength/4)),lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<f.length;i+=7)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],f[i+k]);hi[k]=Math.max(hi[k],f[i+k]);}size=Math.max(...hi.map((v,k)=>v-lo[k]));}
  for(let i=0;i<5;i++)gl.enableVertexAttribArray(i);gl.vertexAttribPointer(0,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(1,3,gl.BYTE,true,28,12);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,true,28,16);gl.vertexAttribIPointer(3,4,gl.UNSIGNED_BYTE,28,20);gl.vertexAttribPointer(4,4,gl.UNSIGNED_BYTE,true,28,24);
  if(inst){gl.enableVertexAttribArray(5);gl.vertexAttribDivisor(5,1);}return{vao,count:p.count,type:p.big?gl.UNSIGNED_INT:gl.UNSIGNED_SHORT,n:0,first:0,far:12+size*26};}
 const pm=buildProps(),props={};for(const k in pm)props[k]=model(pm[k],true);
 await progress('Finding a flashlight',.88);const packed=f=>{const m=new Mesh();f(m);return m.pack();},light=model(packed(torchBody)),held={torch:light,compass:model(packed(compassBody)),light},hands={};
 // Bare hands, sculpted and baked by scripts/survival/hands.mjs. Units 16 and up hold their skin, so nothing else rebinds them.
 for(const[k,o]of[['torch',6],['compass',9]]){const b=baked[o],d=new DataView(b.buffer,b.byteOffset),n=d.getUint32(0,true),c=d.getUint32(4,true),data=new ArrayBuffer(n*28),f=new Float32Array(data),u=new Uint8Array(data),index=new Uint16Array(c);
  for(let i=0;i<n;i++){const a=8+i*14,q=i*28;[-.25,-.35,-.15].forEach((l,e)=>{f[i*7+e]=l+d.getUint16(a+e*2,true)/65535*.6;});u.set(b.subarray(a+6,a+9),q+12);u.set([b[a+11],b[a+10],b[a+13],b[a+12],0,0,0,255,0,0,19,0],q+16);}for(let i=0;i<c;i++)index[i]=d.getUint16(8+n*14+i*2,true);hands[k]=model({data,index,count:c,big:false});
  for(const e of[0,1]){gl.activeTexture(gl.TEXTURE0+HANDS[k]+e);gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA8,gl.RGBA,gl.UNSIGNED_BYTE,baked[o+1+e]);gl.generateMipmap(gl.TEXTURE_2D);para(gl.TEXTURE_2D,gl.LINEAR_MIPMAP_LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);if(ext.aniso)gl.texParameterf(gl.TEXTURE_2D,ext.aniso.TEXTURE_MAX_ANISOTROPY_EXT,4);}}gl.bindVertexArray(null);
 // Creatures and the deeper levels load the first time they are needed.
 const ents={};
 function creature(k,b){const e=unpack(b),vao=gl.createVertexArray();gl.bindVertexArray(vao);buf(gl.ARRAY_BUFFER,e.vertices);buf(gl.ELEMENT_ARRAY_BUFFER,e.index);for(let i=0;i<6;i++)gl.enableVertexAttribArray(i);
  gl.vertexAttribPointer(0,3,gl.UNSIGNED_SHORT,true,18,0);gl.vertexAttribPointer(1,3,gl.BYTE,true,18,6);gl.vertexAttribPointer(2,3,gl.UNSIGNED_BYTE,true,18,9);gl.vertexAttribPointer(3,3,gl.UNSIGNED_BYTE,true,18,12);gl.vertexAttribIPointer(4,2,gl.UNSIGNED_BYTE,18,15);gl.vertexAttribPointer(5,1,gl.UNSIGNED_BYTE,true,18,17);gl.bindVertexArray(null);ents[k]={vao,count:e.index.length,lo:e.lo,sz:e.sz,bones:e.bones};}
 const DEEP={store:[buildStore,['duller','hound']],works:[buildWorks,['smiler','clump','moth']]},pending={};for(const k of[...KEYS,...SUBKEYS,'limit'])DEEP[k]=[()=>buildLevel(k),LEVELS[k].who];
 const unzip=async b=>b[0]===31&&b[1]===139?new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()):b;
 const load=(k,gate)=>places[k]?Promise.resolve(places[k].map):pending[k]??=(async()=>{let[make,who]=DEEP[k];const get=async f=>{const r=await fetch(f);if(!r.ok)throw new Error('Could not load '+f);return f.endsWith('bin')?unzip(new Uint8Array(await r.arrayBuffer())):createImageBitmap(await r.blob(),{colorSpaceConversion:'none',premultiplyAlpha:'none'});};if(LEVELS[k])wildPrograms();who=who.filter(n=>!ents[n]);
  const got=await Promise.all([plan(k)+'-light.webp',plan(k)+'-flicker.webp',plan(k)+'-probes.bin',...who.map(n=>'ent-'+n+'.bin')].map(get));await gate;const was=Object.keys(places).find(n=>places[n]===here);places[k]=place(make(),got.slice(0,3));places[k].used=performance.now();who.forEach((n,i)=>ents[n]||creature(n,got[3+i]));use(was);prune();return places[k].map;})().catch(e=>{delete pending[k];throw e;});
 function drawMobs(pr,list){gl.useProgram(pr.p);for(const m of list){const e=ents[m.k];if(!e)continue;gl.uniformMatrix4fv(pr.u.uBone,false,m.B??=pose(e,m.pose||m.k,m.t,m.w,m.ph,m.at,m.yaw,m.scale,m.x));gl.uniform3fv(pr.u.uLo,e.lo);gl.uniform3fv(pr.u.uSz,e.sz);if(pr.u.uTint)gl.uniform4f(pr.u.uTint,...(m.tint||[1,1,1,0]));gl.bindVertexArray(e.vao);gl.drawElements(gl.TRIANGLES,e.count,gl.UNSIGNED_SHORT,0);stats.calls++;stats.tris+=e.count/3;}}
 const looseBuf=gl.createBuffer(),looseData=new Float32Array(8*400);gl.bindBuffer(gl.ARRAY_BUFFER,looseBuf);gl.bufferData(gl.ARRAY_BUFFER,looseData.byteLength,gl.DYNAMIC_DRAW);
 const ubo=gl.createBuffer(),U=new Float32Array(128);gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferData(gl.UNIFORM_BUFFER,U.byteLength,gl.DYNAMIC_DRAW);gl.bindBufferBase(gl.UNIFORM_BUFFER,0,ubo);
 // ---- render targets ----
 let frame=60,q={...PRESETS.high},W=0,Ht=0,scene=null,blooms=[],shadow=null,shadowSize=0;const maxS=gl.getParameter(gl.MAX_SAMPLES),freeT=[];
 const target=(w,h,fmt,filter=gl.LINEAR)=>{const t=gl.createTexture();gl.activeTexture(gl.TEXTURE0+UNIT.uT);gl.bindTexture(gl.TEXTURE_2D,t);gl.texStorage2D(gl.TEXTURE_2D,1,fmt,w,h);para(gl.TEXTURE_2D,filter,filter,gl.CLAMP_TO_EDGE);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);return{t,f,w,h};};
 const kill=o=>{if(!o)return;gl.deleteTexture(o.t);gl.deleteFramebuffer(o.f);if(o.mf)gl.deleteFramebuffer(o.mf);for(const r of[o.rc,o.rd])if(r)gl.deleteRenderbuffer(r);};
 function targets(w,h){W=w;Ht=h;kill(scene);blooms.forEach(kill);blooms=[];scene=target(w,h,gl.RGBA8);const s=Math.min(q.msaa,maxS);
  const rb=(fmt)=>{const r=gl.createRenderbuffer();gl.bindRenderbuffer(gl.RENDERBUFFER,r);s?gl.renderbufferStorageMultisample(gl.RENDERBUFFER,s,fmt,w,h):gl.renderbufferStorage(gl.RENDERBUFFER,fmt,w,h);return r;};
  scene.rd=rb(gl.DEPTH_COMPONENT24);if(s){scene.rc=rb(gl.RGBA8);scene.mf=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,scene.mf);gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.RENDERBUFFER,scene.rc);}else gl.bindFramebuffer(gl.FRAMEBUFFER,scene.f);
  gl.framebufferRenderbuffer(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.RENDERBUFFER,scene.rd);
  if(q.bloom){let a=w>>1,b=h>>1;for(let i=0;i<5&&a>7&&b>7;i++){blooms.push(target(a,b,ext.float&&gl.getExtension('EXT_color_buffer_float')?gl.R11F_G11F_B10F:gl.RGBA8));a>>=1;b>>=1;}}}
 function shadowMap(size){if(size===shadowSize)return;shadowSize=size;kill(shadow);const t=gl.createTexture();bind('uShadow',t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,size,size);para(gl.TEXTURE_2D,gl.LINEAR,gl.LINEAR,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL);const f=gl.createFramebuffer();gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.clear(gl.DEPTH_BUFFER_BIT);shadow={t,f};}
 let dyn=1,dirty=true;
 function apply(o){q={...q,...o};materials(q.tex,q.aniso);shadowMap(q.shadow);if(here.wild)wildMaterials(here.wild);dirty=true;}
 function size(){const d=Math.min(devicePixelRatio||1,q.scale>1?2:1.25),cw=Math.max(16,Math.round(canvas.clientWidth*d)),ch=Math.max(16,Math.round(canvas.clientHeight*d));if(canvas.width!==cw||canvas.height!==ch){canvas.width=cw;canvas.height=ch;dirty=true;}
  const s=q.scale*dyn,w=Math.max(16,Math.round(cw*s)),h=Math.max(16,Math.round(ch*s));if(dirty||w!==W||h!==Ht){dirty=false;targets(w,h);}}
 apply({});use('level');
 // ---- visibility: sweep rays through the floor plan every frame and draw only the chunks they reach ----
 const RAYS=900,rays=Array.from({length:RAYS},(_,i)=>i*Math.PI*2/RAYS);
 // Round walls are drawn up to two tiles away from the steps they replace, so there the view goes a little way into them.
 function sweep(px,pz){const{N,NC}=here,curve=!!here.map.curve,g=here.map.g,seen=here.seen;if(here.wild&&[1,2,3,6].includes(here.wild.sky)){seen.fill(frame);return;}const jit=(frame*.618%1)*Math.PI*2/RAYS;
  for(let r=0;r<RAYS;r++){const dx=Math.cos(rays[r]+jit),dz=Math.sin(rays[r]+jit),sx=dx>0?1:-1,sz=dz>0?1:-1,ax=T/Math.abs(dx),az=T/Math.abs(dz);let x=px/T|0,z=pz/T|0,tx=((dx>0?x+1:x)*T-px)/dx,tz=((dz>0?z+1:z)*T-pz)/dz;
   let wall=0;for(let n=0;n<1400;n++){seen[(z>>5)*NC+(x>>5)]=frame;if(g[z*N+x]===1&&(!curve||wall++>1)){if(curve)for(const e of[-2,2]){const X=x+e>>5,Z=z+e>>5;if(X>=0&&X<NC)seen[(z>>5)*NC+X]=frame;if(Z>=0&&Z<NC)seen[Z*NC+(x>>5)]=frame;}break;}if(tx<tz){tx+=ax;x+=sx;}else{tz+=az;z+=sz;}if(x<0||z<0||x>=N||z>=N)break;}}}
 function visible(cam,vp){frame++;const{chunks,seen,mid}=here,E=here.SIZE-.3;sweep(Math.min(E,Math.max(.3,cam[0])),Math.min(E,Math.max(.3,cam[2])));const out=[];
  for(let c=0;c<chunks.length;c++){if(frame-seen[c]>24)continue;const k=chunks[c];let no=false;
   for(let pl=0;pl<5&&!no;pl++){const s=pl&1?-1:1,r=pl>>1,A=pl===4?[vp[3],vp[7],vp[11],vp[15]]:[0,1,2,3].map(j=>vp[j*4+3]+s*vp[j*4+r]);const e=4.02,cy=here.cy;if(A[0]*k.x+A[1]*cy+A[2]*k.z+A[3]+Math.abs(A[0])*e+Math.abs(A[1])*(cy+.02)+Math.abs(A[2])*e<0)no=true;}
   if(c===mid&&here.wild?.sky===3)no=false;if(!no){k.d=Math.hypot(k.x-cam[0],k.z-cam[2]);if(k.d<(here.wild?.far||999)+6||c===mid&&here.wild?.sky===3)out.push(k);}}
  return out.sort((a,b)=>a.d-b.d);}
 const stats={calls:0,tris:0,chunks:0,props:0,gpu:0,w:0,h:0};
 function drawWorld(list,solidOnly){gl.bindVertexArray(here.worldVAO);const n=list.length;if(!n)return;const cs=list.map(c=>solidOnly?c.s:c.n),os=list.map(c=>c.i*4);for(const c of cs)stats.tris+=c/3;
  if(ext.multi){ext.multi.multiDrawElementsWEBGL(gl.TRIANGLES,new Int32Array(cs),0,gl.UNSIGNED_INT,new Int32Array(os),0,n);stats.calls++;}else for(let i=0;i<n;i++){gl.drawElements(gl.TRIANGLES,cs[i],gl.UNSIGNED_INT,os[i]);stats.calls++;}}
 function gather(list,cam){let o=0;const by={};for(const c of here.map.movers?.length?[...list,{props:here.map.movers}]:list)for(const p of c.props){const d=Math.hypot(p.x-cam[0],p.z-cam[2]);if(here.wild){if(p.off||o>=INST||!props[p.t]||d>Math.min(props[p.t].far,here.wild.far||70))continue;}else if(p.off||d>(p.far||RADIUS[p.t]||p.t==='lamp'||p.t==='tile'?55:20))continue;(by[here.wild&&d>14&&props[p.t+'~']?p.t+'~':p.t]??=[]).push(p);}
  for(const k in props){const l=by[k]||[];props[k].first=o;props[k].n=l.length;for(const p of l){if(o>=INST)break;instData.set([p.x,p.z,p.a,p.s*.99+(p.v|0)+(p.hy|0)*128],o*4);o++;}}
  gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);if(o)gl.bufferSubData(gl.ARRAY_BUFFER,0,instData,0,o*4);stats.props=o;}
 function drawProps(sh){for(const k in props){const p=props[k];if(!p.n||(sh&&(k==='paper'||k==='outlet'||k==='drip')))continue;gl.bindVertexArray(p.vao);gl.bindBuffer(gl.ARRAY_BUFFER,instBuf);gl.vertexAttribPointer(5,4,gl.FLOAT,false,16,p.first*16);gl.drawElementsInstanced(gl.TRIANGLES,p.count,p.type,0,p.n);stats.calls++;stats.tris+=p.count/3*p.n;}}
 const lasts=createScenes({gl,program,model,door:pm.exitdoor,count:(c,t)=>{stats.calls+=c;stats.tris+=t;}});
 const queries=[];
 function render(f){ // f: cam[3], view (camera world matrix), fov, time, flick[16*4], power, torch {on,pos,dir,model}, beast, opts
  size();stats.calls=stats.tris=0;const as=canvas.width/canvas.height,inv=m4.inv(f.view),proj=m4.persp(f.fov,as,.05,here.wild?260:130),vp=m4.mul(proj,inv);
  let qy=null;if(ext.timer&&queries.length<6&&f.time_gpu!==false){qy=gl.createQuery();gl.beginQuery(ext.timer.TIME_ELAPSED_EXT,qy);}
  const solo=!!(f.ride||f.end),list=f.fall||solo?[]:visible(f.cam,vp);stats.chunks=list.length;if(!f.fall&&!solo)gather(list,f.cam);
  U.set(vp,0);const L=f.torch;let sm=null;
  if(L.power>0){const yaw=Math.atan2(-L.dir[0],-L.dir[2]),pt=Math.asin(L.dir[1]);sm=m4.mul(m4.persp(1.30,1,.08,36),m4.inv(m4.cam(L.pos,yaw,pt,0)));U.set(sm,16);}
  U.set([...f.cam,f.time%1000,...L.pos,L.power,...L.dir,f.power],32);U.set(f.flick,44);U.set([0,1.3/q.shadow,f.exposure,q.detail],108);
  U.set([f.front||0,f.chase?1:0,here.map.lab?1:here.map.name==='store'?2:here.map.name==='works'?3:here.wild?4:0,f.dive?2:f.loose?1:0],116);if(f.exit)U.set([f.exit.x,f.exit.floor?0:1.25,f.exit.z,f.exit.k,f.exit.n[0],f.exit.floor?1:0,f.exit.n[1],0],120);else U.fill(0,120,128);
  let bd=1e9,drip=[0,0,-1,0];for(const p of here.map.props)if(p.t==='drip'){const d=Math.hypot(p.x-f.cam[0],p.z-f.cam[2]);if(d<bd){bd=d;const k=(f.time%1000+p.s*.99*3)%2.6,land=1.7+Math.sqrt(2.785/4.9);drip=[p.x,p.z,(k-land+2.6)%2.6,0];}}if(f.fall)drip=[f.fall.dark,f.fall.glow,f.dive?f.fall.open:0,f.dive?f.fall.bottom*(f.fall.asleep?-1:1):0];U.set(drip,112);
  gl.bindBuffer(gl.UNIFORM_BUFFER,ubo);gl.bufferSubData(gl.UNIFORM_BUFFER,0,U);const Y=here.wild&&!f.fall?here.wild:null,PP=Y?PW:P;if(Y){TH[61]=f.high||0;gl.bindBuffer(gl.UNIFORM_BUFFER,themeBuf);gl.bufferSubData(gl.UNIFORM_BUFFER,240,TH,60,4);}
  const roof=()=>{if(!here.roof)return;gl.bindVertexArray(here.roof.vao);gl.disableVertexAttribArray(5);gl.vertexAttrib4f(5,0,0,0,0);gl.drawElements(gl.TRIANGLES,here.roof.count,here.roof.type,0);stats.calls++;stats.tris+=here.roof.count/3;};
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.BLEND);gl.disable(gl.CULL_FACE);
  if(sm&&!f.fall&&!solo){gl.bindFramebuffer(gl.FRAMEBUFFER,shadow.f);gl.viewport(0,0,q.shadow,q.shadow);gl.clear(gl.DEPTH_BUFFER_BIT);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.6,2);const near=list.filter(c=>c.d<30);gl.useProgram(P.worldS.p);drawWorld(near,true);gl.useProgram(PP.propS.p);drawProps(true);if(f.mobs)drawMobs(P.entS,f.mobs.filter(m=>m.k!=='smiler'&&!m.hold));gl.disable(gl.POLYGON_OFFSET_FILL);}
  const out=scene.mf||scene.f;gl.bindFramebuffer(gl.FRAMEBUFFER,out);gl.viewport(0,0,W,Ht);Y?gl.clearColor(.02,.02,.02,0):here.map.deep?gl.clearColor(.05,.05,.05,0):gl.clearColor(.30*f.power,.27*f.power,.17*f.power,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
  const inHand=()=>{const p=PP.view,h=held[L.kind],s=hands[L.kind];gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uModel,false,L.model);gl.uniformMatrix4fv(p.u.uInv,false,f.view);gl.uniformMatrix4fv(p.u.uProj,false,m4.persp(.86,as,.02,4));gl.uniform4f(p.u.uTint,1,.95,.84,L.power>0?7:0);gl.uniform1f(p.u.uSpin,L.spin||0);if(!L.bare){gl.bindVertexArray(h.vao);gl.drawElements(gl.TRIANGLES,h.count,h.type,0);}gl.uniform1i(p.u.uSkin,HANDS[L.kind]);gl.uniform1i(p.u.uSkinN,HANDS[L.kind]+1);gl.bindVertexArray(s.vao);gl.drawElements(gl.TRIANGLES,s.count,s.type,0);stats.calls+=2;stats.tris+=(h.count+s.count)/3;};if(L.model&&!f.fall&&!solo)inHand();
  const loose=items=>{
   const by={};for(const i of items)(by[i.t]??=[]).push(i);let n=0;for(const t in by)for(const i of by[t])if(n<400)looseData.set([...i.p,i.s,...i.q],8*n++);gl.bindBuffer(gl.ARRAY_BUFFER,looseBuf);gl.bufferSubData(gl.ARRAY_BUFFER,0,looseData,0,n*8);gl.useProgram(P.loose.p);n=0;
   for(const t in by){const p=t==='light'?held.light:props[t],c=by[t].length;gl.bindVertexArray(p.vao);gl.bindBuffer(gl.ARRAY_BUFFER,looseBuf);for(const a of[5,6]){gl.enableVertexAttribArray(a);gl.vertexAttribPointer(a,4,gl.FLOAT,false,32,n*32+(a-5)*16);gl.vertexAttribDivisor(a,1);}gl.drawElementsInstanced(gl.TRIANGLES,p.count,p.type,0,c);gl.disableVertexAttribArray(6);n+=c;stats.calls++;stats.tris+=p.count/3*c;}};
  if(f.ride){const r=f.ride,s=rideProgram(r.k),k=Math.tan(f.fov/2);if(!s.ok){s.ready();s.ok=1;}gl.useProgram(s.p);gl.uniform4f(s.u.uRide,r.k,r.d,r.t,r.fade);gl.uniform4f(s.u.uRide2,r.roll,r.pitch,0,r.seed);gl.uniform2f(s.u.uLens2,k*as,k);gl.disable(gl.DEPTH_TEST);full();stats.calls++;}
  else if(f.end){const k=Math.tan(f.fov/2);lasts.draw(f.end,{vp,view:f.view,lens:[k*as,k],size:[W,Ht],blades:q.msaa<2?12000:q.msaa<4?24000:40000,full});}
  else if(f.fall){ // the shaft fills the screen, then everything that is falling with you
   const s=P.shaft,k=Math.tan(f.fov/2);gl.useProgram(s.p);gl.uniformMatrix4fv(s.u.uView,false,f.view);gl.uniform3f(s.u.uLens,k*as,k,q.tex/1.4*2*k/Ht);gl.disable(gl.DEPTH_TEST);full();gl.enable(gl.DEPTH_TEST);stats.calls++;
   loose(f.fall.items);if(L.model)inHand();
  }else if(Y){gl.useProgram(PW.prop.p);drawProps(false);roof();if(f.mobs)drawMobs(PW.ent,f.mobs);const w=q.reflect?PW.world:PW.worldLite;gl.useProgram(w.p);gl.uniform2f(w.u.uLift,0,0);drawWorld(list);
   if(here.flood&&f.high>.02){gl.uniform2f(w.u.uLift,f.high*.62,0);gl.bindVertexArray(here.flood.vao);gl.drawElements(gl.TRIANGLES,here.flood.n,gl.UNSIGNED_INT,0);stats.calls++;}
   if(Y.sky){const s=PW.sky,k=Math.tan(f.fov/2);gl.useProgram(s.p);gl.uniformMatrix4fv(s.u.uView,false,f.view);gl.uniform3f(s.u.uLens,k*as,k,0);full();stats.calls++;}
  }else{gl.useProgram(P.prop.p);drawProps(false);if(f.mobs)drawMobs(P.ent,f.mobs);gl.useProgram((q.reflect?P.world:P.worldLite).p);drawWorld(list);if(f.loose)loose(f.loose);}
  const dp=f.fall?P.motes:P.dust;if(q.dust&&!solo){gl.useProgram(dp.p);gl.uniform1f(dp.u.uPx,Ht);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);gl.depthMask(false);gl.bindVertexArray(quadVAO);gl.drawArrays(gl.POINTS,0,q.dust);gl.depthMask(true);gl.disable(gl.BLEND);stats.calls++;}
  if(scene.mf){gl.bindFramebuffer(gl.READ_FRAMEBUFFER,scene.mf);gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,scene.f);gl.blitFramebuffer(0,0,W,Ht,0,0,W,Ht,gl.COLOR_BUFFER_BIT,gl.NEAREST);gl.invalidateFramebuffer(gl.READ_FRAMEBUFFER,[gl.COLOR_ATTACHMENT0,gl.DEPTH_ATTACHMENT]);}
  gl.disable(gl.DEPTH_TEST);
  if(blooms.length){const d=P.down;gl.useProgram(d.p);let src=scene;for(const[i,t]of blooms.entries()){gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);bind('uT',src.t);gl.uniform2f(d.u.uPx,1/src.w,1/src.h);gl.uniform1f(d.u.uFirst,i?0:1);full();src=t;}
   const u=P.up;gl.useProgram(u.p);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);for(let i=blooms.length-1;i>0;i--){const s=blooms[i],t=blooms[i-1];gl.bindFramebuffer(gl.FRAMEBUFFER,t.f);gl.viewport(0,0,t.w,t.h);bind('uT',s.t);gl.uniform2f(u.u.uPx,1/s.w,1/s.h);full();}gl.disable(gl.BLEND);bind('uB',blooms[0].t);}
  const p=P.post;gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,0,canvas.width,canvas.height);gl.useProgram(p.p);bind('uT',scene.t);gl.uniform2f(p.u.uPx,1/W,1/Ht);gl.uniform4f(p.u.uO,blooms.length?.085:0,q.scale*dyn<1?.75:.3,f.tape?1:0,f.time%1000);gl.uniform1f(p.u.uFear,f.fear||0);full();
  stats.calls+=blooms.length*2+1;stats.w=W;stats.h=Ht;
  if(qy){gl.endQuery(ext.timer.TIME_ELAPSED_EXT);queries.push(qy);}
  while(queries.length&&gl.getQueryParameter(queries[0],gl.QUERY_RESULT_AVAILABLE)){const k=queries.shift();if(!gl.getParameter(ext.timer.GPU_DISJOINT_EXT))stats.gpu=stats.gpu*.9+gl.getQueryParameter(k,gl.QUERY_RESULT)/1e6*.1;gl.deleteQuery(k);}
 }
 return{gl,prepare:k=>{rideProgram(k);},prepareEnd:k=>lasts.prepare(k),has:k=>!!places[k],maps:{lab:places.lab.map,level:places.level.map},load,use,render,apply,stats,light:(x,z)=>here.light(x,z),
  distances(d){bind('uDist',distTex);gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,SIZE,SIZE,gl.RED,gl.UNSIGNED_BYTE,d);},get q(){return q;},hasTimer:!!ext.timer,get dyn(){return dyn;},set dyn(v){dyn=Math.max(.5,Math.min(1,Math.round(v*20)/20));},gpuName:ext.info?gl.getParameter(ext.info.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)};
}
