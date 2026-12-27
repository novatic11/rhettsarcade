// Path-traces the lighting for Backrooms: For Survival and writes light.webp, flicker.webp and probes.bin.
// Run after changing js/map.js or the shading boxes in js/props.js:  node scripts/survival/bake.mjs [rays] [lab|store|works]
// "store" and "works" are Levels 1 and 2 (js/depths.js). Any key from js/tree.js bakes that level, and "tree" bakes all of them, one after another.
// With "lab" it bakes the 1991 prologue (js/lab.js) into lab-light.webp, lab-flicker.webp and lab-probes.bin instead.
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const root=fileURLToPath(new URL('../../',import.meta.url)),game=path.join(root,'playtest/games/backrooms-for-survival');
const {buildMap,buildSurfaces,propBoxes,dims,topOf,T,H,LINTEL,HALF,rng}=await import(pathToFileURL(path.join(game,'js/map.js')));
const {LEVELS,KEYS,MAT}=await import(pathToFileURL(path.join(game,'js/tree.js'))),{buildLevel}=await import(pathToFileURL(path.join(game,'js/levels.js')));
if(isMainThread&&process.argv[3]==='tree'){const{spawnSync}=await import('node:child_process');for(const k of process.argv[4]?.split(',')||KEYS){console.log('---',k);const r=spawnSync(process.execPath,[fileURLToPath(import.meta.url),process.argv[2],k],{stdio:'inherit'});if(r.status)process.exit(r.status);}process.exit(0);}
const which=workerData?.which||process.argv[3]||'level',W=LEVELS[which],lab=which==='lab',deep=which==='store'||which==='works',{buildStore,buildWorks}=await import(pathToFileURL(path.join(game,'js/depths.js'))),{buildLab,SUN,WIN}=await import(pathToFileURL(path.join(game,'js/lab.js'))),pre=which==='level'?'':which+'-';
const m=W?buildLevel(which):lab?buildLab():which==='store'?buildStore():which==='works'?buildWorks():buildMap(),{S,face,LH}=buildSurfaces(m),{g}=m,{N,SIZE,LM,FS,LW}=dims(m),HI=m.hi&&Float32Array.from(m.hi,topOf);
const SKY=W?.sky||0,TOP=SKY?H+(W.tall||0)+.001:HI?99:H,SKYC=W?.skyc||[0,0,0],covered=new Uint8Array(N*N).fill(SKY?0:1);if(SKY)for(const[x0,z0,x1,z1]of m.roofed)for(let z=z0*4;z<z1*4;z++)for(let x=x0*4;x<x1*4;x++)covered[z*N+x]=1;
// Colour of wall, floor and ceiling for every zone of a level of the tree.
const ZA=W&&[0,1,2,3].map(i=>{const z=W.zones[Math.min(i,W.zones.length-1)];return[0,2,4].map(k=>MAT[z[k]][1].map((v,c)=>Math.min(.86,v*z[k+1][c])));}),POOL=W?.water&&W.water.map(v=>Math.min(.6,v*1.6+.02));
const ALB=W?[0,0,0,[.30,.28,.25]]:deep?(which==='store'?[[.42,.42,.40],[.30,.30,.29],[.34,.34,.33],[.26,.22,.17]]:[[.36,.31,.26],[.22,.21,.20],[.28,.26,.24],[.24,.18,.13]]):lab?[[.58,.62,.58],[.40,.43,.42],[.70,.70,.66],[.26,.28,.28]]:[[.60,.47,.19],[.36,.28,.135],[.66,.60,.43],[.25,.2,.12]],LCOL=W?W.lcol:which==='store'?[.90,.98,1]:which==='works'?[1,.78,.52]:lab?[.96,1,.93]:[1,.93,.70],DCOL=[.86,.96,1.1],SCOL=[1.12,1,.80],LE=15; // wall, carpet, ceiling, prop
const LMAX=4,FMAX=4;
// Job list: every texel as [atlas index, position, normal].
const texels=[];
const tile=v=>Math.floor((v+.5)/LM/T);for(let z=0;z<FS;z++)for(let x=0;x<FS;x++){const G=tile(z)*N+tile(x);if(g[G]!==1){texels.push([z*LW+x,(x+.5)/LM,.004,(z+.5)/LM,4]);if(g[G]!==2&&covered[G])texels.push([z*LW+x+FS,(x+.5)/LM,(HI?HI[G]:H)-.004,(z+.5)/LM,5]);}}
const cl=(v,a,b)=>Math.max(a,Math.min(b,v));
for(const s of S)for(let j=0;j<s.h;j++)for(let i=0;i<s.w;i++){const a=cl(i/(s.w-1)*s.L,.03,s.L-.03),b=cl(j/(s.h-1)*s.W,.02,s.W-.02);
 const k=(s.ay+j)*LW+s.ax+i;
 // Round walls: light the smooth line, not the steps, from a hand's width in front of it.
 if(s.bend){const t=a/s.L,[A,B]=s.bend,x=A.n[0]+(B.n[0]-A.n[0])*t,z=A.n[1]+(B.n[1]-A.n[1])*t,l=Math.hypot(x,z)||1,X=s.o[0]+s.u[0]*a+A.x+(B.x-A.x)*t+x/l*.2,Z=s.o[2]+s.u[2]*a+A.z+(B.z-A.z)*t+z/l*.2;if(g[Math.floor(Z/T)*N+Math.floor(X/T)]===0){texels.push([k,X,s.o[1]+b,Z,s.d,[x/l,0,z/l]]);continue;}}
 texels.push([k,s.o[0]+s.u[0]*a+s.v[0]*b+s.n[0]*.004,s.o[1]+s.v[1]*b+s.n[1]*.004,s.o[2]+s.u[2]*a+s.v[2]*b+s.n[2]*.004,s.d]);}
const probes=[];for(let y=0;y<2;y++)for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++)probes.push([x+.5,y?2:.55,z+.5]);

// ---- tracing ----
const flag=new Int32Array(N*N).fill(-1),lists=[];
for(const p of m.props)if(!p.off)for(const o of propBoxes(p)){const[cx,,cz,hx,,hz]=o.b,X=p.x+o.c*cx+o.s*cz,Z=p.z-o.s*cx+o.c*cz,r=Math.hypot(hx,hz);
 for(let z=Math.floor((Z-r)/T);z<=(Z+r)/T;z++)for(let x=Math.floor((X-r)/T);x<=(X+r)/T;x++){const k=z*N+x;if(flag[k]<0){flag[k]=lists.length;lists.push([]);}lists[flag[k]].push(o);}}
let hT=0,hK=0,hI=0,hD=0; // distance, kind (0 none 1 wall 2 floor 3 ceiling 4 prop), tile, direction
function boxHit(o,ox,oy,oz,dx,dy,dz,max){const{b,p,c,s}=o,X=ox-p.x,Z=oz-p.z,lx=c*X-s*Z-b[0],lz=s*X+c*Z-b[2],ly=oy-b[1],ex=c*dx-s*dz,ez=s*dx+c*dz;let a=1e-3,q=max;
 for(const[l,d,h]of[[lx,ex,b[3]],[ly,dy,b[4]],[lz,ez,b[5]]]){if(Math.abs(d)<1e-9){if(Math.abs(l)>h)return 0;continue;}let t0=(-h-l)/d,t1=(h-l)/d;if(t0>t1){const t=t0;t0=t1;t1=t;}if(t0>a)a=t0;if(t1<q)q=t1;if(a>=q)return 0;}return a>1.5e-3?a:0;}
function trace(ox,oy,oz,dx,dy,dz,max){
 let tEnd=max,kind=0;if(dy<-1e-9){const t=-oy/dy;if(t<tEnd){tEnd=t;kind=2;}}else if(dy>1e-9){const t=(TOP-oy)/dy;if(t<tEnd){tEnd=t;kind=SKY?5:3;}}const tH=SKY&&dy>1e-9?(H-oy)/dy:-1;
 let x=Math.floor(ox/T),z=Math.floor(oz/T);const sx=dx>0?1:-1,sz=dz>0?1:-1,ax=Math.abs(dx)<1e-9?1e18:T/Math.abs(dx),az=Math.abs(dz)<1e-9?1e18:T/Math.abs(dz);
 let tx=ax>1e17?1e18:((dx>0?x+1:x)*T-ox)/dx,tz=az>1e17?1e18:((dz>0?z+1:z)*T-oz)/dz,t=0,dir=-1;
 for(let n=0;n<900;n++){
  const i=z*N+x,c=g[i],out=Math.min(tx,tz,tEnd);
  if(c&&n){ // the starting tile never blocks from the side
   const y=oy+dy*t;
   if(c===1||(c===2&&y>LINTEL)||(c===3&&y<HALF)){hT=t;hK=1;hI=i;hD=dir;return true;}
  }
  if(HI&&c!==1&&c!==2){if(n&&oy+dy*t>HI[i]){hT=t;hK=1;hI=i;hD=dir;return true;}if(dy>1e-9){const q=(HI[i]-oy)/dy;if(q>=t&&q<=out){hT=q;hK=3;hI=i;return true;}}}
  if(c===2&&dy>0){const q=(LINTEL-oy)/dy;if(q>t&&q<out){hT=q;hK=1;hI=i;hD=5;return true;}}
  if(c===3&&dy<0){const q=(HALF-oy)/dy;if(q>t&&q<out){hT=q;hK=1;hI=i;hD=4;return true;}}
  if(flag[i]>=0){let b=out+T;for(const o of lists[flag[i]]){const q=boxHit(o,ox,oy,oz,dx,dy,dz,b);if(q)b=q;}if(b<=out+1e-4){hT=b;hK=4;hI=i;return true;}}
  if(tH>=t&&tH<=out&&covered[i]){hT=tH;hK=3;hI=i;return true;}
  if(out===tEnd){hT=tEnd;hK=kind;hI=i;return kind>0;}
  if(tx<tz){t=tx;tx+=ax;x+=sx;dir=dx>0?1:0;}else{t=tz;tz+=az;z+=sz;dir=dz>0?3:2;}
 }
 hK=0;return false;
}
const NRM=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];
const bins=[];const BN=SIZE/4;for(let j=0;j<BN;j++)for(let i=0;i<BN;i++)bins.push(m.lights.filter(l=>l.id!==255&&Math.hypot(l.x-i*4-2,l.z-j*4-2)<17+(HI?Math.max(0,l.y-H)*1.6:0)));
let seed=1;const rnd=()=>{seed=Math.imul(seed^seed>>>15,1|seed);seed=seed+Math.imul(seed^seed>>>7,61|seed)^seed;seed=seed+0x6D2B79F5|0;return((seed^seed>>>14)>>>0)/4294967296;};
// Light arriving straight from the panels: out[0] steady, out[1] flickering. cb gets each sample's direction (for probes).
const steady=[0,0,0];function direct(x,y,z,n,cb){let A=0,F=0,D=0,S_=0;steady.fill(0);
 for(const l of bins[Math.min(BN-1,z>>2)*BN+Math.min(BN-1,x>>2)]){const D2=(l.x-x)**2+(l.z-z)**2;let q=D2<16?4:D2<64?3:2;const area=4*Math.hypot(...l.u)*Math.hypot(...l.v),Le=LE*(l.gain||1);let sum=0;
  // Far lamps that could only add a trace of light are skipped, and weak ones get a single ray.
  if(D2>36){const X=l.x-x,Y=l.y-y,Z=l.z-z,q2=X*X+Y*Y+Z*Z,d=Math.sqrt(q2),c=n?Math.max(0,X*n[0]+Y*n[1]+Z*n[2])/d+.03:1,k=Math.max(0,-(X*l.n[0]+Y*l.n[1]+Z*l.n[2]))/d+.03,e=Le*c*k*area/q2/Math.PI;if(e<.0006)continue;if(e<.004)q=1;}
  for(let j=0;j<q;j++)for(let i=0;i<q;i++){const a=(i+rnd())/q*2-1,b=(j+rnd())/q*2-1;let dx=l.x+l.u[0]*a+l.v[0]*b-x,dy=l.y-.006+l.u[1]*a+l.v[1]*b-y,dz=l.z+l.u[2]*a+l.v[2]*b-z;const d2=dx*dx+dy*dy+dz*dz,d=Math.sqrt(d2);dx/=d;dy/=d;dz/=d;
   const c=n?dx*n[0]+dy*n[1]+dz*n[2]:1,k=-(dx*l.n[0]+dy*l.n[1]+dz*l.n[2]);if(c<=0||k<=0)continue;if(trace(x,y,z,dx,dy,dz,d-.02)&&hK!==5)continue; // open sky never hides a tall lamp
   const e=Le*c*k*area/(Math.max(d2,.02)*q*q)/Math.PI;sum+=e;cb?.(dx,dy,dz,e,l.id);}
  if(l.day)D+=sum;else if(l.id)F+=sum;else{A+=sum;const q=l.col||LCOL;for(let e=0;e<3;e++)steady[e]+=sum*q[e];}}
 // Sunlight: step towards the sun and see whether the way out goes through a pane of glass.
 if(m.windows&&(!n||n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2]>0)&&m.windows.some(w=>Math.hypot(w.x-x,w.z-z)<9)){const c=n?n[0]*SUN[0]+n[1]*SUN[1]+n[2]*SUN[2]:1;let k=0;for(let i=0;i<16;i++){const dx=SUN[0]+(rnd()-.5)*.03,dy=SUN[1]+(rnd()-.5)*.03,dz=SUN[2]+(rnd()-.5)*.03;if(!trace(x,y,z,dx,dy,dz,14)||hK!==1)continue;const X=x+dx*hT,Y=y+dy*hT,Z=z+dz*hT;for(const w of m.windows){const a=Math.abs(X-w.x);if(Math.abs(Z-w.z)<.1&&a<WIN.w/2&&Y>WIN.y0&&Y<WIN.y1&&Math.abs(a-.48)>.035&&Math.abs(Y-2.06)>.03){k++;break;}}}S_=k/16*c*1.7;if(k)cb?.(...SUN,S_/c,0);}
 return[A,F,D,S_];}
if(!isMainThread){
 const {shared,pshared,count}=workerData,cur=new Float32Array(shared[0]),nxt=new Float32Array(shared[1]),P=new Float32Array(pshared),dir=new Float32Array(shared[2]),ctr=new Int32Array(count);
 // Radiance leaving whatever the last trace hit.
 const out=[0,0,0,0];
 function radiance(ox,oy,oz,dx,dy,dz){if(hK===5){const u=.72+.28*dy;out[0]=SKYC[0]*u;out[1]=SKYC[1]*u;out[2]=SKYC[2]*u;out[3]=0;return;}const x=ox+dx*hT,y=oy+dy*hT,z=oz+dz*hT;let k,a,mul=1;
  if(hK===2||hK===3||hK===4){const i=Math.min(FS-1,Math.max(0,x*LM|0)),j=Math.min(FS-1,Math.max(0,z*LM|0));k=j*LW+i+(hK===3?FS:0);a=hK===4||!W?hK===2?ALB[1]:hK===3?ALB[2]:ALB[3]:hK===2&&m.wave?.[hI]&&POOL?POOL:ZA[m.zone[hI]][hK-1];if(hK===4)mul=.6;}
  else{const f=face[hD][hI];if(f<0){out.fill(0);return;}const s=S[f],u=((x-s.o[0])*s.u[0]+(z-s.o[2])*s.u[2])/s.L,v=((y-s.o[1])*s.v[1]+(z-s.o[2])*s.v[2])/s.W;k=(s.ay+Math.round(cl(v,0,1)*(s.h-1)))*LW+s.ax+Math.round(cl(u,0,1)*(s.w-1));a=W?ZA[m.zone[Math.min(N-1,Math.max(0,Math.floor((z+s.n[2]*.1)/T)))*N+Math.min(N-1,Math.max(0,Math.floor((x+s.n[0]*.1)/T)))]][0]:ALB[0];}
  k*=4;out[0]=cur[k]*a[0]*mul;out[1]=cur[k+1]*a[1]*mul;out[2]=cur[k+2]*a[2]*mul;out[3]=cur[k+3]*a[1]*mul;}
 parentPort.on('message',({job,rays})=>{const list=job==='probe'?probes:texels,step=job==='probe'?64:512;
  for(;;){const s=Atomics.add(ctr,0,step);if(s>=list.length)break;
   for(let q=s;q<Math.min(list.length,s+step);q++){seed=q*7919+rays*31+1|0;rnd();
    if(job==='probe'){let[x,y,z]=probes[q];const o=q*8;P.fill(0,o,o+8);if(m.at(x/T|0,z/T|0)===1||!m.freeAt(x,z,.05)){let f=0;for(const[a,b]of[[.3,0],[-.3,0],[0,.3],[0,-.3]])if(m.freeAt(x+a,z+b,.05)){x+=a;z+=b;f=1;break;}if(!f){P[o]=-1;continue;}}
     // First-order spherical harmonics, already convolved for diffuse light.
     const add=(dx,dy,dz,e,k)=>{P[o+k]+=e*.25;P[o+k+1]+=e*.5*dx;P[o+k+2]+=e*.5*dy;P[o+k+3]+=e*.5*dz;};
     direct(x,y,z,null,(dx,dy,dz,e,id)=>add(dx,dy,dz,e,id?4:0));
     for(let i=0;i<rays;i++){const u=1-2*(i+rnd())/rays,f=i*2.399963+rnd(),r=Math.sqrt(1-u*u),dx=r*Math.cos(f),dz=r*Math.sin(f);if(!trace(x,y,z,dx,u,dz,60))continue;radiance(x,y,z,dx,u,dz);const w=4/rays;add(dx,u,dz,(out[0]*.3+out[1]*.6+out[2]*.1)*w,0);add(dx,u,dz,out[3]*w,4);}
     continue;}
    const[k,x,y,z,d,curved]=texels[q],n=curved||NRM[d];
    if(job==='direct'){const[a,f,d1,s1]=direct(x,y,z,n),o=k*4;for(let c=0;c<3;c++)nxt[o+c]=dir[o+c]=steady[c]+d1*DCOL[c]+s1*SCOL[c];nxt[o+3]=dir[o+3]=f;continue;}
    let R=0,G=0,B=0,F=0;const t1=n[1]?[1,0,0]:[-n[2],0,n[0]],t2=n[1]?[0,0,1]:[0,1,0],rot=rnd()*6.283,jr=rnd();
    for(let i=0;i<rays;i++){const u=(i+jr)/rays,r=Math.sqrt(u),f=i*2.399963+rot,c=Math.sqrt(1-u),a=r*Math.cos(f),b=r*Math.sin(f),dx=t1[0]*a+t2[0]*b+n[0]*c,dy=t1[1]*a+t2[1]*b+n[1]*c,dz=t1[2]*a+t2[2]*b+n[2]*c;
     if(trace(x,y,z,dx,dy,dz,60)){radiance(x,y,z,dx,dy,dz);R+=out[0];G+=out[1];B+=out[2];F+=out[3];}}
    const o=k*4;nxt[o]=dir[o]+R/rays;nxt[o+1]=dir[o+1]+G/rays;nxt[o+2]=dir[o+2]+B/rays;nxt[o+3]=dir[o+3]+F/rays;}}
  parentPort.postMessage(0);});
}else{
 const {default:sharp}=await import('sharp'),fs=await import('node:fs');
 const rays=+process.argv[2]||384,n=LW*LH,shared=[new SharedArrayBuffer(n*16),new SharedArrayBuffer(n*16),new SharedArrayBuffer(n*16)],pshared=new SharedArrayBuffer(probes.length*32),count=new SharedArrayBuffer(4);
 console.log(texels.length,'texels',LW+'x'+LH,probes.length,'probes');
 const th=Array.from({length:Math.max(1,os.cpus().length-2)},()=>new Worker(fileURLToPath(import.meta.url),{workerData:{shared,pshared,count,which}}));
 const cur=new Float32Array(shared[0]),nxt=new Float32Array(shared[1]);
 const run=async(job,r)=>{const t=Date.now();new Int32Array(count)[0]=0;await Promise.all(th.map(w=>new Promise((ok,no)=>{w.once('message',ok);w.once('error',no);w.postMessage({job,rays:r});})));if(job!=='probe')cur.set(nxt);console.log(job,r,((Date.now()-t)/1000).toFixed(1)+'s');};
 await run('direct',0);for(const r of rays<48?[12,16,rays]:[16,24,32,64,rays])await run('gather',r);await run('probe',rays<48?96:512);th.forEach(w=>w.terminate());
 // Fill texels inside walls from their open neighbours so filtering never pulls in black.
 const have=new Uint8Array(n);for(const t of texels)have[t[0]]=1;
 for(let pass=0;pass<2;pass++){const add=[];for(let y=0;y<LH;y++)for(let x=0;x<LW;x++){const k=y*LW+x;if(have[k])continue;const a=[0,0,0,0];let c=0;for(let j=-1;j<=1;j++)for(let i=-1;i<=1;i++){const X=x+i,Y=y+j,q=Y*LW+X;if(X<0||Y<0||X>=LW||Y>=LH||!have[q]||(y<FS&&(Y>=FS||(X<FS)!==(x<FS))))continue;for(let e=0;e<4;e++)a[e]+=cur[q*4+e];c++;}if(c)add.push([k,a.map(v=>v/c)]);}for(const[k,a]of add){cur.set(a,k*4);have[k]=1;}}
 const enc=(v,mx)=>Math.round(Math.sqrt(Math.min(1,Math.max(0,v)/mx))*255),L=Buffer.alloc(n*3),F=Buffer.alloc(n*3);
 for(let i=0;i<n;i++)for(let c=0;c<3;c++){L[i*3+c]=enc(cur[i*4+c],LMAX);F[i*3+c]=enc(cur[i*4+3],FMAX);}
 const raw={raw:{width:LW,height:LH,channels:3}};
 await sharp(L,raw).webp({quality:HI?(W?.exp>3.5?96:90):93,smartSubsample:true,effort:6}).toFile(path.join(game,pre+'light.webp'));await sharp(F,raw).webp({quality:88,effort:6}).toFile(path.join(game,pre+'flicker.webp'));
 const P=new Float32Array(pshared),out=Buffer.alloc(probes.length*8);
 for(let y=0;y<2;y++)for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){const i=(y*SIZE+z)*SIZE+x;let v=P.subarray(i*8,i*8+8);
  if(v[0]<0){const a=new Float32Array(8);let c=0;for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++){const X=x+k,Z=z+j;if(X<0||Z<0||X>=SIZE||Z>=SIZE)continue;const w=P.subarray(((y*SIZE+Z)*SIZE+X)*8);if(w[0]<0)continue;for(let e=0;e<8;e++)a[e]+=w[e];c++;}if(c)for(let e=0;e<8;e++)a[e]/=c;v=a;}
  for(const o of[0,4]){out[i*8+o]=enc(v[o],LMAX);for(let e=1;e<4;e++)out[i*8+o+e]=Math.round(cl((v[o]>1e-5?v[o+e]/v[o]/2:0)*.5+.5,0,1)*255);}}
 fs.writeFileSync(path.join(game,pre+'probes.bin'),W?(await import('node:zlib')).gzipSync(out,{level:9}):out);
 let mx=0,av=0,c=0;for(const t of texels)if(t[4]===4){mx=Math.max(mx,cur[t[0]*4]);av+=cur[t[0]*4];c++;}console.log('floor mean',(av/c).toFixed(3),'max',mx.toFixed(2));
 for(const f of['light.webp','flicker.webp','probes.bin'])console.log(f,fs.statSync(path.join(game,pre+f)).size);
}
