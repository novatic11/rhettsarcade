// The night crowd. One set of 13 joints drives everything: walking poses while alive, loose physics once dead.
import * as THREE from '../vendor/three.min.js';
import {Builder,lit,sampleLight,pushOut,pathStep,clearWalk,windows,raySolids,bounce,roomAt} from './level.js';
import {blood,decal,addBody,fx} from './fx.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
// joints
export const J={H:0,SL:1,SR:2,HL:3,HR:4,EL:5,ER:6,WL:7,WR:8,KL:9,KR:10,FL:11,FR:12};
const BONES=[[1,2],[3,4],[1,3],[2,4],[1,4],[2,3],[0,1],[0,2],[0,3],[0,4],[1,5],[5,7],[2,6],[6,8],[3,9],[9,11],[4,10],[10,12]];
const SEG=[// part, from, to, hit radius, zone
 ['uarm',1,5,.075,'armL'],['farm',5,7,.085,'armL'],['uarm',2,6,.075,'armR'],['farm',6,8,.085,'armR'],['thigh',3,9,.1,'legL'],['shin',9,11,.1,'legL'],['thigh',4,10,.1,'legR'],['shin',10,12,.1,'legR']];
const CAP=34,SKIN=0x9aa08c,SKIN2=0x737a6a,RAW=0x8a2f2c,BONE=0xe0d4b4,CLOTH=0xffffff,SHOE=0x2a2638;
const SHIRTS=[0x6e4038,0x4c5a62,0x7a6a48,0x54503f,0x4f5c4c,0x6f5848,0x85806f],PANTS=[0x3b4048,0x4a443e,0x43463a,0x4e3f34],HAIR=[0x28241f,0x4a3424,0x7a6c50,0x7d7c74,0x38302a];

// ---------- low-poly parts; Y runs up the bone, Z faces front ----------
function parts(){
 const mk=fn=>{const b=new Builder();b.cloth=[];const mark=()=>{while(b.cloth.length<b.p.length/3)b.cloth.push(b.on||0);};fn(b,v=>{mark();b.on=v;});mark();const g=b.build();g.setAttribute('cloth',new THREE.Float32BufferAttribute(b.cloth,1));return g;};
 const taper=(b,y0,y1,w0,d0,w1,d1,color,z0=0,z1=0,x=0)=>{// a six-sided tapered block
  const g=new THREE.CylinderGeometry(1,1,1,6,1),p=g.attributes.position;for(let i=0;i<p.count;i++){const t=p.getY(i)+.5;p.setXYZ(i,x+p.getX(i)*(w0+(w1-w0)*t),y0+(y1-y0)*t,p.getZ(i)*(d0+(d1-d0)*t)+z0+(z1-z0)*t);}b.geo(g,new THREE.Matrix4(),color);};
 return {
  head:mk((b,cloth)=>{
   const g=new THREE.IcosahedronGeometry(.15,1),p=g.attributes.position;for(let i=0;i<p.count;i++){let x=p.getX(i),y=p.getY(i),z=p.getZ(i);x*=.88;y*=1.08;if(y<0){x*=.86;z*=.94;}if(z>.09)z=.09+(z-.09)*.5;p.setXYZ(i,x,y+.02,z);}b.geo(g,new THREE.Matrix4(),SKIN);
   b.box(0,.06,.118,.2,.035,.03,SKIN2);for(const s of [-1,1]){b.box(s*.052,.022,.118,.06,.05,.02,0x2a2136,s*.1);b.box(s*.145,.01,0,.03,.07,.05,SKIN2,0,0,s*.15);}
   b.box(0,-.015,.135,.026,.05,.03,SKIN2);b.box(0,-.075,.105,.115,.045,.03,0x3a1420);for(let i=0;i<4;i++)b.box(-.04+i*.027,-.061,.119,.017,.018,.012,BONE);for(let i=0;i<3;i++)b.box(-.028+i*.03,-.092,.117,.017,.016,.012,BONE);b.box(0,-.118,.085,.125,.04,.075,SKIN);
   b.box(.075,.095,.085,.06,.045,.03,RAW,.5,-.4);taper(b,-.24,-.06,.055,.055,.06,.06,SKIN2,-.02,-.01);
   cloth(1);for(const [x,y,z,w,h,d,r] of [[0,.165,-.02,.23,.07,.22,0],[0,.08,-.115,.23,.19,.07,0],[-.06,.185,.05,.12,.06,.1,.3],[.07,.18,.06,.1,.05,.09,-.3]])b.box(x,y,z,w,h,d,CLOTH,r);}),
  eyes:mk(b=>{for(const s of [-1,1])b.box(s*.052,.024,.13,.034,.028,.012,0xe8dc9c);}),
  torso:mk((b,cloth)=>{// origin at the hips, .5 tall
   cloth(1);taper(b,.02,.3,.155,.1,.185,.115,CLOTH);taper(b,.3,.5,.185,.115,.2,.1,CLOTH);taper(b,.5,.56,.19,.095,.09,.07,CLOTH);b.box(.03,.0,.07,.09,.07,.05,CLOTH,0,0,.3);b.box(-.09,.0,.06,.07,.06,.05,CLOTH,0,0,-.2);
   cloth(0);b.box(.065,.24,.1,.13,.15,.03,RAW,.15,0,.1);for(let i=0;i<3;i++)b.box(.068,.195+i*.045,.12,.115,.015,.012,BONE,.15,0,.1);b.box(-.06,.4,.108,.06,.03,.02,0xfff0d6);}),
  pelvis:mk((b,cloth)=>{cloth(1);taper(b,-.1,.06,.13,.1,.155,.105,CLOTH);cloth(0);b.box(0,.045,0,.3,.035,.2,0x4a3428);}),
  uarm:mk((b,cloth)=>{cloth(1);taper(b,-.17,.04,.062,.06,.075,.07,CLOTH);cloth(0);taper(b,-.29,-.16,.04,.04,.046,.046,SKIN);}),
  farm:mk(b=>{taper(b,-.25,.01,.032,.032,.046,.046,SKIN);b.box(.01,-.1,.03,.035,.08,.025,RAW);b.box(0,-.29,0,.075,.085,.04,SKIN2);for(let i=0;i<4;i++)b.box(-.028+i*.019,-.36,.012,.014,.075,.018,i%2?SKIN:SKIN2,0,-.35);b.box(.045,-.29,.02,.018,.06,.018,SKIN2,0,-.3,.5);}),
  thigh:mk((b,cloth)=>{cloth(1);taper(b,-.46,.05,.062,.066,.09,.09,CLOTH);}),
  shin:mk((b,cloth)=>{cloth(1);taper(b,-.28,.03,.06,.062,.064,.066,CLOTH);b.box(.02,-.3,.01,.07,.07,.08,CLOTH,.4);cloth(0);taper(b,-.41,-.27,.034,.036,.042,.046,SKIN);b.box(0,-.43,.045,.085,.07,.21,SHOE);})
 };
}
let meshes={},mat,shadow,eyesMesh;export const zombies=[];
const m4=new THREE.Matrix4(),X=V(),Y=V(),Zv=V(),a0=V(),a1=V(),a2=V(),col=new THREE.Color(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
export function initZombies(scene){
 mat=lit('inst');const P=parts(),mul={uarm:2,farm:2,thigh:2,shin:2};
 for(const k in P){const n=CAP*(mul[k]||1),m=new THREE.InstancedMesh(P[k],k==='eyes'?new THREE.MeshBasicMaterial({vertexColors:true}):mat,n);m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(const [nm,f] of [['iBake',.3],['iTint',1]]){const at=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(f),3);at.setUsage(THREE.DynamicDrawUsage);P[k].setAttribute(nm,at);}
  meshes[k]=m;scene.add(m);}
 shadow=new THREE.InstancedMesh(new THREE.CircleGeometry(.34,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x05040c,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),CAP);shadow.frustumCulled=false;shadow.count=0;scene.add(shadow);
}
const pick=a=>a[Math.floor(Math.random()*a.length)];
export function spawn(win,{hp,speed,heavy}){
 if(zombies.length>=CAP){const i=zombies.findIndex(z=>z.dead);if(i<0)return null;zombies.splice(i,1);}
 const d=5+Math.random()*3,l=(Math.random()-.5)*3.5,s=heavy?1.24:.94+Math.random()*.1;
 const z={x:win.x-win.nx*d+win.tx*l,z:win.z-win.nz*d+win.tz*l,y:0,yaw:Math.atan2(win.nx,win.nz),s,hp,max:hp,speed:heavy?Math.min(speed,1.2):speed,heavy,win,state:'out',t:0,ph:Math.random()*6,kx:0,kz:0,stun:0,atk:-1,gone:{},limb:{armL:.45,armR:.45,legL:.6,legR:.6},
  j:[...Array(13)].map(()=>V()),o:[...Array(13)].map(()=>V()),ov:[...Array(13)].map(()=>V()),prev:null,lean:Math.random()*.25,limp:.4+Math.random()*.6,shirt:new THREE.Color(pick(SHIRTS)),pants:new THREE.Color(pick(PANTS)),hair:new THREE.Color(pick(HAIR)),bald:Math.random()<.25,light:new THREE.Color(.2,.2,.3),groan:1+Math.random()*5,rise:1,hitAt:{}};
 if(heavy){z.shirt.set(0x5c2a24);z.pants.set(0x2a2638);}
 zombies.push(z);return z;
}
export const crawling=z=>z.gone.legL||z.gone.legR;
const reach2=(a,t,L1,L2,bendX,bendY,bendZ,mid)=>{// two-bone reach; moves t into range, sets mid
 let dx=t.x-a.x,dy=t.y-a.y,dz=t.z-a.z,d=Math.hypot(dx,dy,dz)||1e-4;const m=(L1+L2)*.995;if(d>m){dx*=m/d;dy*=m/d;dz*=m/d;t.set(a.x+dx,a.y+dy,a.z+dz);d=m;}
 const c=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-c*c));dx/=d;dy/=d;dz/=d;const k=bendX*dx+bendY*dy+bendZ*dz;let bx=bendX-dx*k,by=bendY-dy*k,bz=bendZ-dz*k;const bl=Math.hypot(bx,by,bz)||1;mid.set(a.x+dx*c+bx/bl*h,a.y+dy*c+by/bl*h,a.z+dz*c+bz/bl*h);};
function pose(z,target){// fills z.pose with world joints
 const P=z.pose??=[...Array(13)].map(()=>V()),s=z.s,sn=Math.sin(z.yaw),cs=Math.cos(z.yaw),crawl=crawling(z),put=(i,r,u,f)=>P[i].set(z.x-cs*r*s+sn*f*s,z.y+u*s,z.z+sn*r*s+cs*f*s),ph=z.ph;
 const moving=Math.min(1,z.vel||0),run=Math.max(0,Math.min(1,((z.vel||0)-1.4)/1.2));let atk=z.atk>=0?Math.sin(Math.min(1,z.atk)*Math.PI):0;
 if(crawl){const r=Math.sin(ph*1.2);put(3,-.11,.16,-.25);put(4,.11,.16,-.25);put(1,-.19,.34,.2);put(2,.19,.34,.2);put(0,0,.5+atk*.1,.4);
  put(7,-.24,.06+Math.max(0,r)*.22+atk*.5,.55+r*.22);put(8,.24,.06+Math.max(0,-r)*.22+atk*.5,.55-r*.22);put(11,-.14,.06,-1.05);put(12,.14,.06,-1.05);}
 else{const bob=Math.abs(Math.cos(ph))*.045*moving,sway=Math.sin(ph)*.05,ln=.1+z.lean+run*.22+atk*.12,climb=z.state==='climb'?Math.sin(z.t*Math.PI):0;
  const hy=.9+bob-climb*.12;put(3,-.1+sway,hy,0);put(4,.1+sway,hy,0);const tw=Math.sin(ph)*.06*moving;put(1,-.2+sway*.5,hy+.5-ln*.16,ln+tw+climb*.2);put(2,.2+sway*.5,hy+.5-ln*.16,ln-tw+climb*.2);put(0,sway*.5+Math.sin(ph*.5)*.03,hy+.71-ln*.3,ln*1.45+climb*.25);
  const st=.22+run*.2,a=Math.sin(ph),b=-a;put(11,-.12,Math.max(0,Math.cos(ph))*.13*moving+.05+climb*.5,a*st*moving*z.limp);put(12,.12,Math.max(0,-Math.cos(ph))*.13*moving+.05+climb*.5,b*st*moving);
  const tear=z.state==='tear'?Math.sin(z.t*7):0,rl=Math.sin(ph*.9)*.06,rs=z.state==='out'?.35:.75+z.lean;
  put(7,-.2,1.02+rs*.25+rl+tear*.18+atk*.3,.22+rs*.36+tear*.1+atk*.12);put(8,.2,1.02+rs*.2-rl-tear*.18+atk*.3,.22+rs*.3-tear*.1+atk*.12);
  if(atk>.05&&target){for(const w of [7,8]){a0.set(target.x,target.y-.18,target.z);P[w].lerp(a0,atk*.8);}}}
 const fx_=sn,fz=cs;reach2(P[3],P[11],.45*s,.42*s,fx_,.1,fz,P[9]);reach2(P[4],P[12],.45*s,.42*s,fx_,.1,fz,P[10]);reach2(P[1],P[7],.28*s,.28*s,cs*.6,-.9,-sn*.6,P[5]);reach2(P[2],P[8],.28*s,.28*s,-cs*.6,-.9,sn*.6,P[6]);
}
function basis(y,hint){X.crossVectors(y,hint);if(X.lengthSq()<1e-5)X.set(1,0,0);X.normalize();Zv.crossVectors(X,y).normalize();return m4.makeBasis(X,y,Zv);}
const scl=(m,s)=>{const e=m.elements;for(let i=0;i<12;i++)e[i]*=s;return m;};

/** A hit: takes health, shoves the joints nearby and may take a limb or the head. Returns what happened. */
export function hurt(z,dmg,point,dir,force,zone='body',opts={}){
 if(z.dead)return null;z.hp-=dmg;z.stun=Math.max(z.stun,Math.min(z.heavy?.18:.55,.08+force*.05+(opts.stun||0)));const push=Math.min(4.5,force*.42)/(z.heavy?2.2:1);z.kx+=dir.x*push;z.kz+=dir.z*push;
 for(let i=0;i<13;i++){const d=z.j[i].distanceTo(point),k=Math.max(0,1-d/.55);if(k)z.ov[i].addScaledVector(dir,force*k*1.5);}
 blood(point,a0.copy(dir).multiplyScalar(.5),6+Math.min(12,force*2)|0);z.state==='climb'||(z.atk=opts.stun?-1:z.atk);
 const share=dmg/z.max;
 if(zone in z.limb&&!z.heavy){z.limb[zone]-=share*(opts.sever?2.2:1);if(z.limb[zone]<=0&&!z.gone[zone]){z.gone[zone]=true;tearOff(z,zone,dir,force);}}
 if(z.hp>0)return {killed:false};
 if(zone==='head'&&(force>1.2||opts.sever)){z.gone.head=true;blood(z.j[0],UP,22);}
 die(z,dir,force,point);return {killed:true,head:zone==='head'};
}
function tearOff(z,zone,dir,force){const [a,b,c]={armL:[1,5,7],armR:[2,6,8],legL:[3,9,11],legR:[4,10,12]}[zone],g=new THREE.Group(),lm=limbMats(z),arm=zone.startsWith('arm'),top=new THREE.Mesh(limbGeo[arm?'uarm':'thigh'],lm),low=new THREE.Mesh(limbGeo[arm?'farm':'shin'],lm);low.position.y=arm?-.28:-.45;top.position.y=low.position.y=0;low.position.y=arm?-.28:-.45;g.add(top,low);for(const m of g.children)m.position.y+=arm?.28:.45;g.scale.setScalar(z.s);blood(z.j[a],dir,16);
 const bd=addBody(g,z.j[b],a0.copy(dir).multiplyScalar(1+force*.35).add(a1.set(0,1.8,0)),{r:.07,life:9,spin:9});bd.mat=lm;}
const limbGeo={};function limbMats(z){if(!limbGeo.uarm)for(const k of ['uarm','farm','thigh','shin']){const g=meshes[k].geometry.clone();g.deleteAttribute('iBake');g.deleteAttribute('iTint');limbGeo[k]=g;}const m=lit('uni');m.userData.bake.value.copy(z.light);return m;}
function die(z,dir,force,point){z.dead=true;z.t=0;z.prev=z.j.map(p=>p.clone());z.rest=BONES.map(([a,b])=>z.pose[a].distanceTo(z.pose[b]));const dt=1/60,vx=Math.sin(z.yaw)*(z.vel||0),vz=Math.cos(z.yaw)*(z.vel||0);
 for(let i=0;i<13;i++){const k=.35+Math.max(0,1-z.j[i].distanceTo(point)/.8)*1.3;z.prev[i].x-=(vx+dir.x*force*k*.9+z.ov[i].x*.3)*dt;z.prev[i].y-=(dir.y*force*k*.9+force*.12)*dt;z.prev[i].z-=(vz+dir.z*force*k*.9+z.ov[i].z*.3)*dt;}}
const rag=V(),rv=V();
function ragdoll(z,dt){z.t+=dt;if(z.t>3.2&&z.still>.6)return;const h=1/72;z.acc=Math.min(.05,(z.acc||0)+dt);let moved=0;
 while(z.acc>=h){z.acc-=h;
  for(let i=0;i<13;i++){const p=z.j[i],q=z.prev[i],x=p.x,y=p.y,w=p.z;p.x+=(p.x-q.x)*.988;p.y+=(p.y-q.y)*.988-9.8*h*h;p.z+=(p.z-q.z)*.988;q.set(x,y,w);}
  for(let it=0;it<5;it++){
   for(let b=0;b<BONES.length;b++){const [i,j]=BONES[b],p=z.j[i],q=z.j[j],dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=Math.hypot(dx,dy,dz)||1e-4,k=(d-z.rest[b])/d*.5;p.x+=dx*k;p.y+=dy*k;p.z+=dz*k;q.x-=dx*k;q.y-=dy*k;q.z-=dz*k;}
   for(const [i,j,m] of [[11,3,.35],[12,4,.35],[7,1,.2],[8,2,.2],[9,10,.16],[0,9,.55],[0,10,.55]]){const p=z.j[i],q=z.j[j],d=p.distanceTo(q),L=m*z.s;if(d<L&&d>1e-4){rag.copy(q).sub(p).multiplyScalar((d-L)/d*.5);p.add(rag);q.sub(rag);}}
   for(let i=0;i<13;i++){const p=z.j[i],r=i===0?.12:i<5?.11:.05;if(p.y<r){p.y=r;const q=z.prev[i];q.x+=(p.x-q.x)*.35;q.z+=(p.z-q.z)*.35;}}}
  for(let i=0;i<13;i++){const p=z.j[i],q=z.prev[i];rv.copy(p).sub(q);const r=i<5?.11:.05;rag.copy(p);bounce(rag,rv,r,.1);p.copy(rag);moved=Math.max(moved,Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z));}
 }
 z.still=moved<.004?(z.still||0)+dt:0;if(!z.bled&&z.j[3].y<.25){z.bled=true;a0.copy(z.j[1]);a0.y=0;decal(a0,UP,'blood');a0.copy(z.j[3]);a0.y=0;decal(a0,UP,'blood');}
}
/** Knocks loose bodies around, so corpses react to blasts and bats too. */
export function shoveCorpse(z,point,dir,force,r=.5){for(let i=0;i<13;i++){const k=Math.max(0,1-z.j[i].distanceTo(point)/r);if(k){z.prev[i].addScaledVector(dir,-force*k/72);z.still=0;z.t=Math.min(z.t,2);}}}

const sd=V(),wv=V();
/** Nearest body part along a ray, or null. */
export function rayZombies(o,d,max,skip){
 let best=null;for(const z of zombies){if(z.dead||skip?.has(z))continue;const cx=z.x-o.x,cz=z.z-o.z,al=cx*d.x+cz*d.z;if(al<-1.2||al>max+1.2)continue;if((cx-d.x*al)**2+(cz-d.z*al)**2>1.9&&Math.abs(d.y)<.7)continue;
  const test=(a,b,r,zone)=>{// closest approach of ray and segment
   sd.copy(b).sub(a);wv.copy(o).sub(a);const B=d.dot(sd),C=sd.dot(sd),D=d.dot(wv),E=sd.dot(wv),den=C-B*B;let u=den>1e-6?(E-B*D)/den:0;u=Math.max(0,Math.min(1,u));let t=B*u-D;if(t<0)t=0;a1.copy(a).addScaledVector(sd,u);a2.copy(o).addScaledVector(d,t);const q=a1.distanceToSquared(a2);if(q<r*r){const tt=Math.max(0,t-Math.sqrt(r*r-q));if(tt<max&&(!best||tt<best.t||zone==='head'&&best.z===z&&tt<best.t+.16))best={z,t:tt,zone,p:o.clone().addScaledVector(d,tt)};}};
  const s=z.s;if(!z.gone.head)test(z.j[0],z.j[0],.165*s,'head');a0.copy(z.j[1]).add(z.j[2]).multiplyScalar(.5);const h=V().copy(z.j[3]).add(z.j[4]).multiplyScalar(.5);test(h,a0.clone(),.205*s,'body');for(const [,i,j,r,zone] of SEG)if(!z.gone[zone])test(z.j[i],z.j[j],r*s,zone);}
 return best;
}
/** Closest body part to a point within r. Used by hands, bats and thrown things. */
export function touch(p,r,z){let best=null;const test=(a,b,rad,zone)=>{sd.copy(b).sub(a);const C=sd.dot(sd),u=C>1e-6?Math.max(0,Math.min(1,wv.copy(p).sub(a).dot(sd)/C)):0;a1.copy(a).addScaledVector(sd,u);const d=a1.distanceTo(p)-rad;if(d<r&&(!best||d<best.d))best={d,zone,at:a1.clone()};};
 if((z.x-p.x)**2+(z.z-p.z)**2>2.2)return null;if(!z.gone.head)test(z.j[0],z.j[0],.15*z.s,'head');a0.copy(z.j[1]).add(z.j[2]).multiplyScalar(.5);test(a2.copy(z.j[3]).add(z.j[4]).multiplyScalar(.5).clone(),a0.clone(),.19*z.s,'body');for(const [,i,j,rad,zone] of SEG)if(!z.gone[zone])test(z.j[i],z.j[j],rad*z.s*.8,zone);return best;}

const stepTo={x:0,z:0},pp={x:0,z:0};let frame=0;
/** api: player {x,z}, head V3, strike(z), tearPlank(win,z), groan(z), freeze */
export function updateZombies(dt,api){
 frame++;
 for(let n=zombies.length-1;n>=0;n--){const z=zombies[n];
  if(z.dead){ragdoll(z,dt);if(z.t>8){for(const p of z.j)p.y-=dt*.25;if(z.t>10)zombies.splice(n,1);}continue;}
  z.stun=Math.max(0,z.stun-dt);z.groan-=dt;if(z.groan<0){z.groan=3+Math.random()*7;api.groan(z);}
  const crawl=crawling(z);let sp=(crawl?Math.min(.75,z.speed*.55):z.speed)*(z.stun>0?.12:1)*(api.freeze?0:1),tx=z.x,tz=z.z,w=z.win;const ox=z.x,oz=z.z;
  if(z.state==='out'){tx=w.x-w.nx*.62;tz=w.z-w.nz*.62;if(Math.hypot(tx-z.x,tz-z.z)<.25||w.busy&&w.busy!==z&&Math.hypot(tx-z.x,tz-z.z)<1.1){if(!w.busy||w.busy.dead||w.busy.win!==w||w.busy.state==='in')w.busy=z;if(w.busy===z){z.state='tear';z.t=0;}else sp=0;}}
  else if(z.state==='tear'){sp=0;z.yaw=turn(z.yaw,Math.atan2(w.nx,w.nz),dt*6);if(z.stun<=0)z.t+=dt;if(w.planks>0){if(z.t>(z.heavy?.8:1.5)){z.t=0;api.tearPlank(w,z);}}else{z.state='climb';z.t=0;z.cx=z.x;z.cz=z.z;}}
  else if(z.state==='climb'){sp=0;z.t=Math.min(1,z.t+dt*(z.stun>0?.15:crawl?.6:.75+z.speed*.15));const k=z.t;z.x=z.cx+(w.x+w.nx*.85-z.cx)*k;z.z=z.cz+(w.z+w.nz*.85-z.cz)*k;z.y=Math.sin(Math.PI*k)*.72+(k>.3&&k<.7?.12:0);z.yaw=turn(z.yaw,Math.atan2(w.nx,w.nz),dt*6);if(k>=1){z.state='in';z.y=0;w.busy=null;}}
  else{
   const dx=api.player.x-z.x,dz=api.player.z-z.z,d=Math.hypot(dx,dz),arm=(crawl?.95:1.14)*z.s;
   if(d<arm+.12||z.atk>=0){sp*=d<arm*.84?0:.45;tx=api.player.x;tz=api.player.z;if(z.atk<0&&z.stun<=0&&!api.freeze&&d<arm+.12){z.atk=0;z.struck=false;api.windup?.(z);}}
   else if((frame+n)%7===0||!z.step){if(clearWalk(z.x,z.z,api.player.x,api.player.z)){tx=api.player.x;tz=api.player.z;}else if(pathStep(z.x,z.z,stepTo)){tx=stepTo.x;tz=stepTo.z;}z.step={x:tx,z:tz};}else{tx=z.step.x;tz=z.step.z;if(Math.hypot(tx-z.x,tz-z.z)<.3)z.step=null;}
   if(z.atk>=0){if(z.stun>.15)z.atk=-1;else{z.atk+=dt/(z.heavy?1.15:.85);if(z.atk>.5&&!z.struck){z.struck=true;if(d<arm+.35)api.strike(z);}if(z.atk>=1)z.atk=-1;}}
  }
  if(z.state==='out'||z.state==='in'){
   const dx=tx-z.x,dz=tz-z.z,d=Math.hypot(dx,dz);if(d>.05){if(z.stun<.3)z.yaw=turn(z.yaw,Math.atan2(dx,dz),dt*(3+z.speed*1.6));const wob=1+Math.sin(z.ph*2)*.22;z.x+=Math.sin(z.yaw)*sp*wob*dt;z.z+=Math.cos(z.yaw)*sp*wob*dt;}
   for(const q of zombies){if(q===z||q.dead||q.state==='climb')continue;const ex=z.x-q.x,ez=z.z-q.z,e=ex*ex+ez*ez;if(e<.36&&e>1e-5){const r=Math.sqrt(e),k=(.6-r)*2.6*dt;z.x+=ex/r*k;z.z+=ez/r*k;}}
   z.x+=z.kx*dt;z.z+=z.kz*dt;const near=crawl?.66:.86,keep=Math.hypot(z.x-api.player.x,z.z-api.player.z);if(z.state==='in'){if(keep<near&&keep>1e-4){z.x=api.player.x+(z.x-api.player.x)/keep*near;z.z=api.player.z+(z.z-api.player.z)/keep*near;}pp.x=z.x;pp.z=z.z;pushOut(pp,.24*z.s);z.x=pp.x;z.z=pp.z;}
  }
  const f=Math.exp(-dt*5.5);z.kx*=f;z.kz*=f;const v=Math.hypot(z.x-ox,z.z-oz)/Math.max(dt,1e-4);z.vel=(z.vel||0)+(Math.min(v,3.5)-(z.vel||0))*Math.min(1,dt*8);z.ph+=dt*(1.5+z.vel*3.4);
  pose(z,api.head);
  // The body follows its pose through springs, so every hit bends it and it has to recover.
  const K=z.stun>0?70:150,D=z.stun>0?9:15;for(let i=0;i<13;i++){const o=z.o[i],u=z.ov[i];u.x+=(-K*o.x-D*u.x)*dt;u.y+=(-K*o.y-D*u.y)*dt;u.z+=(-K*o.z-D*u.z)*dt;o.addScaledVector(u,dt);const L=o.length();if(L>.38)o.multiplyScalar(.38/L);z.j[i].copy(z.pose[i]).add(o);}
 }
 draw(dt);
}
const turn=(a,b,k)=>{let d=(b-a)%(Math.PI*2);if(d>Math.PI)d-=Math.PI*2;if(d<-Math.PI)d+=Math.PI*2;return a+Math.max(-k,Math.min(k,d));};
const mid=V(),hip=V(),ty=V(),fw=V(),side=V(),hint=V(),hd=V();
function draw(){
 const n={};for(const k in meshes)n[k]=0;let sh=0;
 for(const z of zombies){
  if(frame%8===zombies.indexOf(z)%8||!z.lit){z.lit=true;sampleLight(z.dead?z.j[3].x:z.x,z.dead?z.j[3].z:z.z,z.light);}
  const put=(k,m,tint)=>{const i=n[k]++,M=meshes[k];M.setMatrixAt(i,m);if(k!=='eyes'){const b=M.geometry.attributes.iBake,t=M.geometry.attributes.iTint;b.setXYZ(i,z.light.r,z.light.g,z.light.b);t.setXYZ(i,tint.r,tint.g,tint.b);}};
  const j=z.j,s=z.s;mid.copy(j[1]).add(j[2]).multiplyScalar(.5);hip.copy(j[3]).add(j[4]).multiplyScalar(.5);ty.copy(mid).sub(hip).normalize();side.copy(j[1]).sub(j[2]).normalize();fw.crossVectors(side,ty).normalize();if(!isFinite(fw.x))continue;
  put('torso',scl(basis(ty,fw),s).setPosition(hip),z.shirt);
  a0.copy(j[3]).sub(j[4]).normalize();a1.copy(ty).lerp(UP,z.dead?0:.6).normalize();hint.crossVectors(a0,a1).normalize();put('pelvis',scl(basis(a1,hint),s).setPosition(hip),z.pants);
  if(!z.gone.head){hd.copy(j[0]).sub(mid).normalize();hint.copy(fw);if(!z.dead){hint.set(Math.sin(z.yaw),0,Math.cos(z.yaw));hd.lerp(UP,.45).normalize();}scl(basis(hd,hint),s*1.12).setPosition(j[0]);put('head',m4,z.bald?col.set(SKIN2):z.hair);if(!z.dead||z.t<.5)put('eyes',m4);}
  for(const [k,a,b,,zone] of SEG){if(z.gone[zone])continue;a1.copy(j[a]).sub(j[b]).normalize();const arm=zone.startsWith('arm');if(arm)hint.copy(fw).addScaledVector(ty,1);else hint.copy(fw);put(k,scl(basis(a1,hint),s).setPosition(j[a]),k==='uarm'?z.shirt:z.pants);}
  if(z.y<.4&&!(z.dead&&z.t>8)){m4.makeScale(s,1,s).setPosition(hip.x,.012,hip.z);shadow.setMatrixAt(sh++,m4);}
 }
 for(const k in meshes){const M=meshes[k];M.count=n[k];M.instanceMatrix.needsUpdate=true;if(k!=='eyes'){M.geometry.attributes.iBake.needsUpdate=M.geometry.attributes.iTint.needsUpdate=true;}}
 shadow.count=sh;shadow.instanceMatrix.needsUpdate=true;
}
export function clearZombies(){zombies.length=0;for(const w of windows)w.busy=null;}

export function showZombies(v){for(const k in meshes)meshes[k].visible=v;shadow.visible=v;}
