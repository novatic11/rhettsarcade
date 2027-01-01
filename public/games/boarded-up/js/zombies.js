// The dead, nine kinds of them. One set of 13 joints drives everything: walking poses while alive, loose physics once dead.
import * as THREE from '../vendor/three.min.js';
import {lit,sampleLight,pushOut,pathStep,clearWalk,windows,raySolids,bounce,roomAt} from './level.js';
import {dust,addBody} from './fx.js';
import {parts,piece,BONES,UNBIND} from './bodies.js';
import {TYPES} from './rules.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
// joints
export const J={H:0,SL:1,SR:2,HL:3,HR:4,EL:5,ER:6,WL:7,WR:8,KL:9,KR:10,FL:11,FR:12};
const JOINS=[[1,2],[3,4],[1,3],[2,4],[1,4],[2,3],[0,1],[0,2],[0,3],[0,4],[1,5],[5,7],[2,6],[6,8],[3,9],[9,11],[4,10],[10,12]];
const SEG=[// part, from, to, hit radius, zone
 ['uarm',1,5,.075,'armL'],['farm',5,7,.085,'armL'],['uarm',2,6,.075,'armR'],['farm',6,8,.085,'armR'],['thigh',3,9,.1,'legL'],['shin',9,11,.1,'legL'],['thigh',4,10,.1,'legR'],['shin',10,12,.1,'legR']];
const CAP=46,WHITE=new THREE.Color(1,1,1);
const SHIRTS=[0x6e4038,0x4c5a62,0x7a6a48,0x54503f,0x4f5c4c,0x6f5848,0x85806f],PANTS=[0x3b4048,0x4a443e,0x43463a,0x4e3f34],HAIR=[0x28241f,0x4a3424,0x7a6c50,0x7d7c74,0x38302a];

const BODY=['torso','torso2','belly','bulk','fur'];let bones=null,meshes={},mat,shadow,eyesMesh;export const zombies=[];
const bm=new THREE.Matrix4(),zero=new THREE.Matrix4(),m4=new THREE.Matrix4(),X=V(),Y=V(),Zv=V(),a0=V(),a1=V(),a2=V(),col=new THREE.Color(),ZERO=new THREE.Matrix4().makeScale(0,0,0);
export function initZombies(scene){
 mat=lit('inst');const eyeMat=new THREE.MeshBasicMaterial({vertexColors:true});
 bones=new THREE.DataTexture(new Float32Array(33*CAP*4),33,CAP,THREE.RGBAFormat,THREE.FloatType);const skin=lit('skin',{userData:{bones}}),P=parts();for(const k in P){const n=CAP,sk=!!P[k].attributes.skinA&&BODY.includes(k),m=new THREE.InstancedMesh(P[k],k==='eyes'?eyeMat:sk?skin:mat,n);if(sk){for(let i=0;i<n;i++)m.setMatrixAt(i,new THREE.Matrix4());P[k].setAttribute('iRow',new THREE.InstancedBufferAttribute(new Float32Array(n),1));P[k].setAttribute('iPants',new THREE.InstancedBufferAttribute(new Float32Array(n*3),3));}m.frustumCulled=false;m.count=0;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  for(const [nm,f] of [['iBake',.3],['iTint',1]]){const at=new THREE.InstancedBufferAttribute(new Float32Array(n*3).fill(f),3);at.setUsage(THREE.DynamicDrawUsage);P[k].setAttribute(nm,at);}
  meshes[k]=m;scene.add(m);}
 shadow=new THREE.InstancedMesh(new THREE.CircleGeometry(.34,8).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:0x05040c,transparent:true,opacity:.42,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}),CAP);shadow.frustumCulled=false;shadow.count=0;scene.add(shadow);
}
const pick=a=>a[Math.floor(Math.random()*a.length)];
let nextId=1;const BUILD={walker:{},runner:{s:.97,lean:.3},crawler:{crawl:true},bloater:{s:1.06,torso:'belly',shirt:0x6a6c50,pants:0x4a4a3c},spitter:{face:'head4',shirt:0x5a6048,lean:.16},plated:{s:1.05,armor:true,shirt:0x4a4a48,pants:0x3c3a36},screamer:{s:1.02,face:'head3',hair:'hair2',shirt:0x8a8678,pants:0x6a665a},
 brute:{s:1.3,torso:'bulk',arm:'farm2',heavy:true,bare:true,pants:0x4a4f58},mascot:{s:1.42,torso:'fur',arm:'farm2',heavy:true,mask:true,shirt:0x6a4a30,pants:0x6a4a30,bald:true,boss:true},
 warden:{s:1.45,torso:'bulk',arm:'farm2',heavy:true,armor:true,shirt:0x4a5058,pants:0x35383c,boss:true,door:true},howler:{s:1.5,torso:'torso2',face:'head3',hair:'hair2',heavy:true,shirt:0x8d8a7c,pants:0x77736a,boss:true}};
/** Bosses that plant their feet and run you down. The Warden only does it once its door is gone. */
const charger=z=>z.kind==='mascot'||z.kind==='warden'&&!(z.door>0);
/** Is the Warden's door between this shot and its body? It swings the door aside to hit you. */
export const shielded=(z,dir,zone)=>z.door>0&&!zone?.startsWith('leg')&&z.atk<.12&&dir.x*Math.sin(z.yaw)+dir.z*Math.cos(z.yaw)<-.3;
/** Puts one outside an opening. Returns null when the place is already full. */
export function spawn(win,{hp,speed,kind='walker'}){
 if(zombies.length>=CAP){const i=zombies.findIndex(z=>z.dead);if(i<0)return null;zombies.splice(i,1);}
 const T=BUILD[kind]||BUILD.walker,d=5+Math.random()*3,l=(Math.random()-.5)*(win.gate?1.6:3.5),s=(T.s||1)*(T.s>1.2?1:.95+Math.random()*.1),h=Math.random();
 const z={id:nextId++,x:win.x-win.nx*d+win.tx*l,z:win.z-win.nz*d+win.tz*l,y:0,yaw:Math.atan2(win.nx,win.nz),s,hp,max:hp,speed,heavy:!!T.heavy,win,lat:l*.9,state:'out',t:0,ph:Math.random()*6,kx:0,kz:0,stun:0,atk:-1,gone:{},limb:{armL:.45,armR:.45,legL:.6,legR:.6},
  j:[...Array(13)].map(()=>V()),o:[...Array(13)].map(()=>V()),ov:[...Array(13)].map(()=>V()),prev:null,lean:T.lean??Math.random()*.25,limp:kind==='runner'?1:.4+Math.random()*.6,shirt:new THREE.Color(T.shirt??pick(SHIRTS)),pants:new THREE.Color(T.pants??pick(PANTS)),hair:new THREE.Color(pick(HAIR)),
  face:T.face||pick(['head','head','head2']),top:T.armor||T.bald?'':T.hair||(h<.4?'hair':h<.62?'hair2':h<.8?'cap':''),body:T.torso||pick(['torso','torso2']),arm:T.arm||'farm',light:new THREE.Color(.2,.2,.3),groan:1+Math.random()*5,hitAt:{},kind,fat:kind==='bloater'?1.3:1,mask:!!T.mask,plate:T.boss&&T.armor?hp*.16:T.armor?hp*.75:0,boss:!!T.boss,door:T.door?hp*.3:0,doorMax:hp*.3,flinch:0,cd:2+Math.random()*2,fast:0,stuck:0,act:0};
 if(T.bare)z.skin=new THREE.Color(0x9a9c86);if(z.top==='cap')z.hair.set(pick([0x6a4038,0x4a5660,0x5a5c40]));if(T.crawl)z.gone.legL=z.gone.legR=true;zombies.push(z);return z;
}
export const crawling=z=>z.gone.legL||z.gone.legR;
const reach2=(a,t,L1,L2,bendX,bendY,bendZ,mid)=>{// two-bone reach; moves t into range, sets mid
 let dx=t.x-a.x,dy=t.y-a.y,dz=t.z-a.z,d=Math.hypot(dx,dy,dz)||1e-4;const m=(L1+L2)*.995;if(d>m){dx*=m/d;dy*=m/d;dz*=m/d;t.set(a.x+dx,a.y+dy,a.z+dz);d=m;}
 const c=(L1*L1-L2*L2+d*d)/(2*d),h=Math.sqrt(Math.max(0,L1*L1-c*c));dx/=d;dy/=d;dz/=d;const k=bendX*dx+bendY*dy+bendZ*dz;let bx=bendX-dx*k,by=bendY-dy*k,bz=bendZ-dz*k;const bl=Math.hypot(bx,by,bz)||1;mid.set(a.x+dx*c+bx/bl*h,a.y+dy*c+by/bl*h,a.z+dz*c+bz/bl*h);};
function pose(z,target){// fills z.pose with world joints
 const P=z.pose??=[...Array(13)].map(()=>V()),s=z.s,sn=Math.sin(z.yaw),cs=Math.cos(z.yaw),crawl=crawling(z),put=(i,r,u,f)=>P[i].set(z.x-cs*r*s+sn*f*s,z.y+u*s,z.z+sn*r*s+cs*f*s),ph=z.ph;
 const moving=Math.min(1,z.vel||0),run=Math.max(0,Math.min(1,((z.vel||0)-1.4)/1.2));let atk=z.atk>=0?Math.sin(Math.min(1,z.atk)*Math.PI):0;
 if(crawl){const r=Math.sin(ph*1.2),up=z.hop>0?.5:0;put(3,-.11,.16,-.25);put(4,.11,.16,-.25);put(1,-.19,.34,.2);put(2,.19,.34,.2);put(0,0,.5+atk*.1+up*.3,.4);
  put(7,-.24,.06+Math.max(0,r)*.22+atk*.5+up,.55+r*.22+up*.4);put(8,.24,.06+Math.max(0,-r)*.22+atk*.5+up,.55-r*.22+up*.4);put(11,-.14,.06,-1.05);put(12,.14,.06,-1.05);}
 else{const bob=Math.abs(Math.cos(ph))*.045*moving,sway=Math.sin(ph)*.05,ln=.1+z.lean+run*.22+atk*.12,climb=z.state==='climb'?Math.sin(z.t*Math.PI):0;
  const hy=.9+bob-climb*.12;put(3,-.1+sway,hy,0);put(4,.1+sway,hy,0);// the spine keeps its length however far it leans, and the neck bends with it
  const tw=Math.sin(ph)*.06*moving,th=Math.atan((ln+climb*.2)*1.7),sy=hy+.5*Math.cos(th),sz=.5*Math.sin(th);put(1,-.2+sway*.5,sy,sz+tw);put(2,.2+sway*.5,sy,sz-tw);const A=z.act||0,back=z.kind==='screamer'||z.kind==='howler'?A:0,sp=z.kind==='spitter'?A:0;put(0,sway*.5+Math.sin(ph*.5)*.03+Math.sin(z.ph*9)*.02*back,sy+.21*Math.cos(th*.8)-back*.02,sz+.21*Math.sin(th*.8)-back*.16-sp*.1);
  const st=.22+run*.2,a=Math.sin(ph),b=-a;put(11,-.12,Math.max(0,Math.cos(ph))*.13*moving+.05+climb*.5,a*st*moving*z.limp);put(12,.12,Math.max(0,-Math.cos(ph))*.13*moving+.05+climb*.5,b*st*moving);
  const tear=z.state==='tear'?Math.sin(z.t*7):0,rl=Math.sin(ph*.9)*.06,rs=z.state==='out'?.35:.75+z.lean;
  put(7,-.2,1.02+rs*.25+rl+tear*.18+atk*.3,.22+rs*.36+tear*.1+atk*.12);put(8,.2,1.02+rs*.2-rl-tear*.18+atk*.3,.22+rs*.3-tear*.1+atk*.12);
  if(z.kind==='runner'&&z.state==='in'&&atk<.1){const a2=Math.sin(ph)*.34*moving;put(7,-.24,.95+Math.abs(a2)*.35,.16-a2);put(8,.24,.95+Math.abs(a2)*.35,.16+a2);}
  if(z.heavy&&atk<.1&&z.state==='in'){const a2=Math.sin(ph)*.16*moving;put(7,-.34,.5+bob,.14-a2);put(8,.34,.5+bob,.14+a2);}else if(z.heavy&&atk>=.1&&z.atk<.5){put(7,-.16,1.62,.1+atk*.1);put(8,.16,1.62,.1+atk*.1);}
  if(z.door>0&&atk<.1){put(7,-.3,1.12+bob,.4);put(8,.24,1.2+bob,.4);}
  if(back>.05){put(7,-.5,1.15+back*.2,-.08);put(8,.5,1.15+back*.2,-.08);}
  if(atk>.05&&target&&(!z.heavy||z.atk>=.5)){for(const w of [7,8]){a0.set(target.x,target.y-.18,target.z);P[w].lerp(a0,atk*.8);}}}
 const fx_=sn,fz=cs;reach2(P[3],P[11],.45*s,.42*s,fx_,.1,fz,P[9]);reach2(P[4],P[12],.45*s,.42*s,fx_,.1,fz,P[10]);reach2(P[1],P[7],.28*s,.28*s,cs*.6,-.9,-sn*.6,P[5]);reach2(P[2],P[8],.28*s,.28*s,-cs*.6,-.9,sn*.6,P[6]);
}
function basis(y,hint){X.crossVectors(y,hint);if(X.lengthSq()<1e-5)X.set(1,0,0);X.normalize();Zv.crossVectors(X,y).normalize();return m4.makeBasis(X,y,Zv);}
const scl=(m,s)=>{const e=m.elements;for(let i=0;i<12;i++)e[i]*=s;return m;};

/** A hit: takes health, shoves the joints nearby and may take a limb or the head. Returns what happened. */
export function hurt(z,dmg,point,dir,force,zone='body',opts={}){
 if(z.dead)return null;
 if(opts.shield??shielded(z,dir,zone)){z.door-=dmg;z.rattle=1;for(const i of [7,8])z.ov[i].addScaledVector(dir,force*.5);if(z.door<=0){dropDoor(z,dir);z.stun=1.6;z.cd=2;z.speed*=1.35;opts.onDoor?.(z);}return {armor:true};}
 if(z.kind==='howler'&&(opts.wind??z.wind>0)&&zone==='head'){dmg*=2;z.flinch+=dmg;if(z.flinch>z.max*.05){z.wind=0;z.flinch=0;z.cd=6;z.stun=2;opts.onFlinch?.(z);}}
 if(z.plate>0&&(zone==='body'||zone==='head')){z.plate-=dmg*(opts.sever?1.4:1);z.stun=Math.max(z.stun,.12);for(const i of [0,1,2])z.ov[i].addScaledVector(dir,force*.5);if(z.plate>0)return {armor:true};shed(z,dir);opts.onPlate?.(z);z.stun=.6;return {armor:true};}
 z.hp-=dmg;z.stun=Math.max(z.stun,Math.min(z.boss?Math.max(.05,z.stun):z.heavy?.16:.55,.08+force*.05+(opts.stun||0)));const push=Math.min(4.5,force*.42)/(z.boss?6:z.heavy?2.6:1);z.kx+=dir.x*push;z.kz+=dir.z*push;
 for(let i=0;i<13;i++){const d=z.j[i].distanceTo(point),k=Math.max(0,1-d/.55);if(k)z.ov[i].addScaledVector(dir,force*k*1.5);}
 if((z.wind>0||z.act>.1)&&(z.kind==='screamer'||z.kind==='spitter')&&z.stun>.2){z.wind=0;z.cd=Math.max(z.cd,2.2);}dust(point,a0.copy(dir).multiplyScalar(.5),5+Math.min(8,force)|0);z.state==='climb'||(z.atk=opts.stun?-1:z.atk);
 const share=dmg/z.max;if(z.mask&&z.hp<z.max*.5){z.mask=false;const m=limbMats(z),g=new THREE.Mesh(dyed('mask',WHITE),m);g.scale.setScalar(z.s);dust(z.j[0],UP,14);const b=addBody(g,z.j[0],a0.copy(dir).multiplyScalar(3).add(a1.set(0,2.6,0)),{r:.22,life:30,spin:8});b.mat=m;z.stun=1.1;z.cd=2;opts.onMask?.(z);}
 if(zone in z.limb&&!z.heavy){z.limb[zone]-=share*(opts.sever?2.2:1);if(z.limb[zone]<=0&&!z.gone[zone]){z.gone[zone]=true;tearOff(z,zone,dir,force);}}
 if(z.hp>0)return {killed:false};
 if(zone==='head'&&(force>1.2||opts.sever)){z.gone.head=true;dust(z.j[0],UP,18);}
 die(z,dir,force,point);return {killed:true,head:zone==='head'};
}
function tearOff(z,zone,dir,force){const [a,b,c]={armL:[1,5,7],armR:[2,6,8],legL:[3,9,11],legR:[4,10,12]}[zone],g=new THREE.Group(),lm=limbMats(z),arm=zone.startsWith('arm'),side=zone.at(-1),L0=new THREE.Mesh(dye(piece(meshes[z.body].geometry,arm?[BONES['uarm'+side],BONES['farm'+side]]:[BONES['thigh'+side],BONES['shin'+side]]),z.shirt,z.pants),lm);L0.position.y=arm?.28:.45;g.add(L0);g.scale.setScalar(z.s);dust(z.j[a],dir,10);
 const bd=addBody(g,z.j[b],a0.copy(dir).multiplyScalar(1+force*.35).add(a1.set(0,1.8,0)),{r:.07,life:9,spin:9});bd.mat=lm;}
/** Gives a loose piece its cloth colors. */
function dye(g,shirt,pants){const c=g.attributes.color,w=g.attributes.cloth;for(let i=0;i<c.count;i++){const t=w.getX(i)>1.5?pants:w.getX(i)>.5?shirt:null;if(t)c.setXYZ(i,c.getX(i)*t.r,c.getY(i)*t.g,c.getZ(i)*t.b);}return g;}
/** A loose copy of a part with its cloth color baked in. */
function dyed(k,tint){const g=meshes[k].geometry.clone(),c=g.attributes.color,w=g.attributes.cloth;g.deleteAttribute('iBake');g.deleteAttribute('iTint');for(let i=0;i<c.count;i++)if(w.getX(i)>.5)c.setXYZ(i,c.getX(i)*tint.r,c.getY(i)*tint.g,c.getZ(i)*tint.b);return g;}
function limbMats(z){const m=lit('uni');m.userData.bake.value.copy(z.light);return m;}
/** The Warden's door, held up in front. side says how far it has been swung out of the way. */
const dm=new THREE.Matrix4(),dy=V(),dx=V(),dz=V(),dp=V();function doorAt(z){const a=z.atk>=0?Math.sin(Math.min(1,z.atk*1.15)*Math.PI):0,w=Math.max(0,z.rattle||0)*.05,t=z.yaw+a*.9+Math.sin(frame*1.7)*w;dz.set(Math.sin(t),.06,Math.cos(t)).normalize();dx.crossVectors(UP,dz).normalize();dy.crossVectors(dz,dx);const s=z.s;dp.copy(z.j[7]).add(z.j[8]).multiplyScalar(.5);dp.x=dp.x*.35+(z.x+Math.sin(z.yaw)*.52*s-Math.cos(z.yaw)*a*.42*s)*.65;dp.z=dp.z*.35+(z.z+Math.cos(z.yaw)*.52*s+Math.sin(z.yaw)*a*.42*s)*.65;dp.y=z.y+(1.02-a*.1)*s;return dm.makeBasis(dx,dy,dz).scale(hint.set(s,s,s)).setPosition(dp);}
function dropDoor(z,dir){z.door=0;const m=limbMats(z),g=new THREE.Mesh(dyed('door',WHITE),m);doorAt(z);dm.decompose(a0,g.quaternion,g.scale);const q=g.quaternion.clone(),b=addBody(g,a0.clone(),a1.copy(dir).multiplyScalar(2).add(a2.set(0,1.6,0)).clone(),{r:.2,life:25,spin:3});b.mat=m;b.q?.copy(q);dust(a0,UP,22);}
/** The sheet metal comes off in one go. */
function shed(z,dir){z.plate=0;for(const [k,j] of [['plate',1],['helm',0]]){const m=limbMats(z),b=addBody(new THREE.Mesh(dyed(k,WHITE),m),z.j[j].clone(),a0.copy(dir).multiplyScalar(2.2).add(a1.set((Math.random()-.5)*2,2.2,(Math.random()-.5)*2)),{r:.12,life:12,spin:9});b.mat=m;}}
function die(z,dir,force,point){z.dead=true;if(z.door>0)dropDoor(z,dir);z.t=0;z.prev=z.j.map(p=>p.clone());z.rest=JOINS.map(([a,b])=>z.pose[a].distanceTo(z.pose[b]));const dt=1/60,vx=Math.sin(z.yaw)*(z.vel||0),vz=Math.cos(z.yaw)*(z.vel||0);
 for(let i=0;i<13;i++){const k=.35+Math.max(0,1-z.j[i].distanceTo(point)/.8)*1.3;z.prev[i].x-=(vx+dir.x*force*k*.9+z.ov[i].x*.3)*dt;z.prev[i].y-=(dir.y*force*k*.9+force*.12)*dt;z.prev[i].z-=(vz+dir.z*force*k*.9+z.ov[i].z*.3)*dt;}}
const rag=V(),rv=V();
function ragdoll(z,dt){z.t+=dt;if(z.t>3.2&&z.still>.6)return;const h=1/72;z.acc=Math.min(.05,(z.acc||0)+dt);let moved=0;
 while(z.acc>=h){z.acc-=h;
  for(let i=0;i<13;i++){const p=z.j[i],q=z.prev[i],x=p.x,y=p.y,w=p.z;p.x+=(p.x-q.x)*.988;p.y+=(p.y-q.y)*.988-9.8*h*h;p.z+=(p.z-q.z)*.988;q.set(x,y,w);}
  for(let it=0;it<5;it++){
   for(let b=0;b<JOINS.length;b++){const [i,j]=JOINS[b],p=z.j[i],q=z.j[j],dx=q.x-p.x,dy=q.y-p.y,dz=q.z-p.z,d=Math.hypot(dx,dy,dz)||1e-4,k=(d-z.rest[b])/d*.5;p.x+=dx*k;p.y+=dy*k;p.z+=dz*k;q.x-=dx*k;q.y-=dy*k;q.z-=dz*k;}
   for(const [i,j,m] of [[11,3,.35],[12,4,.35],[7,1,.2],[8,2,.2],[9,10,.16],[0,9,.55],[0,10,.55]]){const p=z.j[i],q=z.j[j],d=p.distanceTo(q),L=m*z.s;if(d<L&&d>1e-4){rag.copy(q).sub(p).multiplyScalar((d-L)/d*.5);p.add(rag);q.sub(rag);}}
   for(let i=0;i<13;i++){const p=z.j[i],r=i===0?.12:i<5?.11:.05;if(p.y<r){p.y=r;const q=z.prev[i];q.x+=(p.x-q.x)*.35;q.z+=(p.z-q.z)*.35;}}}
  for(let i=0;i<13;i++){const p=z.j[i],q=z.prev[i];rv.copy(p).sub(q);const r=i<5?.11:.05;rag.copy(p);bounce(rag,rv,r,.1);p.copy(rag);moved=Math.max(moved,Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z));}
 }
 z.still=moved<.004?(z.still||0)+dt:0;
}
/** Knocks loose bodies around, so corpses react to blasts and bats too. */
export function shoveCorpse(z,point,dir,force,r=.5){for(let i=0;i<13;i++){const k=Math.max(0,1-z.j[i].distanceTo(point)/r);if(k){z.prev[i].addScaledVector(dir,-force*k/72);z.still=0;z.t=Math.min(z.t,2);}}}

const sd=V(),wv=V();
/** Nearest body part along a ray, or null. */
export function rayZombies(o,d,max,skip){
 let best=null;for(const z of zombies){if(z.dead||skip?.has(z))continue;const cx=z.x-o.x,cz=z.z-o.z,al=cx*d.x+cz*d.z;if(al<-1.2||al>max+1.2)continue;if((cx-d.x*al)**2+(cz-d.z*al)**2>1.9&&Math.abs(d.y)<.7)continue;
  const test=(a,b,r,zone)=>{// closest approach of ray and segment
   sd.copy(b).sub(a);wv.copy(o).sub(a);const B=d.dot(sd),C=sd.dot(sd),D=d.dot(wv),E=sd.dot(wv),den=C-B*B;let u=den>1e-6?(E-B*D)/den:0;u=Math.max(0,Math.min(1,u));let t=B*u-D;if(t<0)t=0;a1.copy(a).addScaledVector(sd,u);a2.copy(o).addScaledVector(d,t);const q=a1.distanceToSquared(a2);if(q<r*r){const tt=Math.max(0,t-Math.sqrt(r*r-q));if(tt<max&&(!best||tt<best.t||zone==='head'&&best.z===z&&tt<best.t+.16))best={z,t:tt,zone,p:o.clone().addScaledVector(d,tt)};}};
  const s=z.s;if(!z.gone.head)test(z.j[0],z.j[0],(z.mask?.27:.165)*s,'head');a0.copy(z.j[1]).add(z.j[2]).multiplyScalar(.5);const h=V().copy(z.j[3]).add(z.j[4]).multiplyScalar(.5);test(h,a0.clone(),.205*s*(z.fat>1?1.4:z.heavy?1.2:1),'body');for(const [,i,j,r,zone] of SEG)if(!z.gone[zone])test(z.j[i],z.j[j],r*s,zone);}
 return best;
}
/** Closest body part to a point within r. Used by hands, bats and thrown things. */
export function touch(p,r,z){let best=null;const test=(a,b,rad,zone)=>{sd.copy(b).sub(a);const C=sd.dot(sd),u=C>1e-6?Math.max(0,Math.min(1,wv.copy(p).sub(a).dot(sd)/C)):0;a1.copy(a).addScaledVector(sd,u);const d=a1.distanceTo(p)-rad;if(d<r&&(!best||d<best.d))best={d,zone,at:a1.clone()};};
 if((z.x-p.x)**2+(z.z-p.z)**2>2.2)return null;if(!z.gone.head)test(z.j[0],z.j[0],(z.mask?.25:.15)*z.s,'head');a0.copy(z.j[1]).add(z.j[2]).multiplyScalar(.5);test(a2.copy(z.j[3]).add(z.j[4]).multiplyScalar(.5).clone(),a0.clone(),.19*z.s,'body');for(const [,i,j,rad,zone] of SEG)if(!z.gone[zone])test(z.j[i],z.j[j],rad*z.s*.8,zone);return best;}

const eye={x:0,z:0};/** Where the camera is, for choosing who gets full detail. */export const lookFrom=p=>{eye.x=p.x;eye.z=p.z;};
const stepTo={x:0,z:0},pp={x:0,z:0};let frame=0;
/** api: player {x,z}, head V3, strike(z), tearPlank(win,z), groan(z), freeze */
export function updateZombies(dt,api){
 frame++;eye.x=api.head.x;eye.z=api.head.z;
 for(let n=zombies.length-1;n>=0;n--){const z=zombies[n];
  if(z.dead){ragdoll(z,dt);if(z.t>8){for(const p of z.j)p.y-=dt*.25;if(z.t>10)zombies.splice(n,1);}continue;}
  z.stun=Math.max(0,z.stun-dt);z.groan-=dt;if(z.groan<0){z.groan=3+Math.random()*7;api.groan(z);}
  const ox=z.x,oz=z.z,tg=z.tg=api.pick?.(z)||api,me=tg.player;if(z.net)trail(z,dt,api);else{
  z.fast=Math.max(0,z.fast-dt);z.stuck=Math.max(0,z.stuck-dt);z.act+=((z.wind>0&&!charger(z)?1:0)-z.act)*Math.min(1,dt*7);const crawl=crawling(z),quick=z.kind==='crawler';let sp=(crawl&&!quick?Math.min(.75,z.speed*.55):z.speed)*(z.fast>0?1.55:1)*(z.stuck>0?.4:1)*(z.stun>0?.12:1)*(api.freeze?0:1),tx=z.x,tz=z.z,w=z.win;
  if(z.state==='out'&&w.gate){tx=w.x+w.nx*1.1+w.tx*z.lat;tz=w.z+w.nz*1.1+w.tz*z.lat;if((z.x-w.x)*w.nx+(z.z-w.z)*w.nz>.75)z.state='in';}
  else if(z.state==='out'){tx=w.x-w.nx*.62;tz=w.z-w.nz*.62;if(Math.hypot(tx-z.x,tz-z.z)<.25||w.busy&&w.busy!==z&&Math.hypot(tx-z.x,tz-z.z)<1.1){if(!w.busy||w.busy.dead||w.busy.win!==w||w.busy.state==='in')w.busy=z;if(w.busy===z){z.state='tear';z.t=0;}else sp=0;}}
  else if(z.state==='tear'){sp=0;z.yaw=turn(z.yaw,Math.atan2(w.nx,w.nz),dt*6);if(z.stun<=0)z.t+=dt;if(w.planks>0){if(z.t>(z.boss?.35:z.heavy?.55:quick||z.kind==='runner'?.8:1.3)){z.t=0;api.tearPlank(w,z);}}else{z.state='climb';z.t=0;z.cx=z.x;z.cz=z.z;}}
  else if(z.state==='climb'){sp=0;z.t=Math.min(1,z.t+dt*(z.stun>0?.15:quick?1.2:crawl?.6:.75+z.speed*.15));const k=z.t;z.x=z.cx+(w.x+w.nx*.85-z.cx)*k;z.z=z.cz+(w.z+w.nz*.85-z.cz)*k;z.y=Math.sin(Math.PI*k)*.72+(k>.3&&k<.7?.12:0);z.yaw=turn(z.yaw,Math.atan2(w.nx,w.nz),dt*6);if(k>=1){z.state='in';z.y=0;w.busy=null;}}
  else{
   const dx=me.x-z.x,dz=me.z-z.z,d=Math.hypot(dx,dz),arm=(crawl?.95:1.14)*z.s;
   if(!api.freeze)z.cd-=dt;const sees=()=>clearWalk(z.x,z.z,me.x,me.z);
   if(z.hop>0){z.hop-=dt;sp=0;const k=1-z.hop/.5;z.y=Math.sin(Math.PI*Math.min(1,k))*.55*(z.hop>0?1:0);if(d>.8){z.x+=Math.sin(z.yaw)*4.6*dt;z.z+=Math.cos(z.yaw)*4.6*dt;}if(z.hop<=0){z.y=0;z.cd=2.5;if(d<1.25&&z.stun<=.1)api.strike(z,tg);}tx=z.x;tz=z.z;}
   else if(z.wind>0&&!charger(z)){z.wind-=dt;sp=0;tx=z.x;tz=z.z;z.yaw=turn(z.yaw,Math.atan2(dx,dz),dt*6);if(z.wind<=0){if(z.kind==='spitter')api.spit(z);else if(z.kind==='howler')api.call(z);else api.scream(z);z.cd=z.kind==='spitter'?2.8+Math.random():z.boss?11:9;}}
   else if(z.kind==='spitter'&&z.cd<=0&&z.stun<=0&&z.atk<0&&d>2.4&&d<10&&!api.freeze&&sees()){z.wind=.65;}
   else if(z.kind==='screamer'&&z.cd<=0&&z.stun<=0&&z.atk<0&&d<9&&!api.freeze&&sees()){z.wind=1.2;api.groan(z);}
   else if(z.kind==='howler'&&z.cd<=0&&z.stun<=0&&z.atk<0&&!api.freeze){z.wind=2;z.flinch=0;api.howl?.(z);}
   else if(quick&&z.cd<=0&&z.stun<=0&&z.atk<0&&d>1.5&&d<3.3&&!api.freeze&&sees()){z.hop=.5;z.yaw=Math.atan2(dx,dz);api.leap(z);}
   else if(z.wind>0){// plants its feet, then runs straight at you; sidestep and it hits the wall
    z.wind-=dt;sp=0;z.yaw=turn(z.yaw,Math.atan2(dx,dz),dt*5);z.ov[0].y+=dt*9;if(z.wind<=0){z.rush=1.9;z.ryaw=z.yaw;}tx=z.x;tz=z.z;}
   else if(z.rush>0){z.rush-=dt;sp=api.freeze?0:5.2;z.yaw=z.ryaw;tx=z.x+Math.sin(z.ryaw)*3;tz=z.z+Math.cos(z.ryaw)*3;if(d<arm+.05){z.rush=0;z.cd=6;api.strike(z,tg);}else if(z.rush<1.4&&z.vel<1.6){z.rush=0;z.cd=5;z.stun=2;api.crash?.(z);}}
   else if(charger(z)&&z.cd<=0&&z.stun<=0&&z.atk<0&&d>2.6&&d<11&&sees()){z.wind=.95;z.cd=7;sp=0;api.roar?.(z);}
   else if(d<arm+.12||z.atk>=0){sp*=d<arm*.84?0:.45;tx=me.x;tz=me.z;if(z.atk<0&&z.stun<=0&&!api.freeze&&d<arm+.12){z.atk=0;z.struck=false;api.windup?.(z);}}
   else if((frame+n)%7===0||!z.step){if(clearWalk(z.x,z.z,me.x,me.z)){tx=me.x;tz=me.z;}else if(pathStep(z.x,z.z,stepTo)){tx=stepTo.x;tz=stepTo.z;}z.step={x:tx,z:tz};}else{tx=z.step.x;tz=z.step.z;if(Math.hypot(tx-z.x,tz-z.z)<.3)z.step=null;}
   if(z.atk>=0){if(z.stun>.15)z.atk=-1;else{z.atk+=dt/(z.heavy?1.1:z.kind==='runner'?.62:.78);if(z.atk>.5&&!z.struck){z.struck=true;if(d<arm+.35)api.strike(z,tg);}if(z.atk>=1)z.atk=-1;}}
  }
  if(z.state==='out'||z.state==='in'){
   const dx=tx-z.x,dz=tz-z.z,d=Math.hypot(dx,dz);if(d>.05){if(z.stun<.3)z.yaw=turn(z.yaw,Math.atan2(dx,dz),dt*(3+z.speed*1.6));const wob=z.kind==='runner'?1:1+Math.sin(z.ph*2)*.22;z.x+=Math.sin(z.yaw)*sp*wob*dt;z.z+=Math.cos(z.yaw)*sp*wob*dt;}
   for(const q of zombies){if(q===z||q.dead||q.state==='climb')continue;const ex=z.x-q.x,ez=z.z-q.z,e=ex*ex+ez*ez;if(e<(z.heavy||q.heavy?.72:.36)&&e>1e-5){const r=Math.sqrt(e),k=((z.heavy||q.heavy?.85:.6)-r)*(q.heavy&&!z.heavy?5:2.6)*dt;z.x+=ex/r*k;z.z+=ez/r*k;}}
   z.x+=z.kx*dt;z.z+=z.kz*dt;const near=crawl?.66:.86,keep=Math.hypot(z.x-me.x,z.z-me.z);if(z.state==='in'){if(keep<near&&keep>1e-4){z.x=me.x+(z.x-me.x)/keep*near;z.z=me.z+(z.z-me.z)/keep*near;}pp.x=z.x;pp.z=z.z;pushOut(pp,Math.min(.3,.24*z.s));z.x=pp.x;z.z=pp.z;}
  }
  }
  const f=Math.exp(-dt*5.5);z.kx*=f;z.kz*=f;const v=Math.hypot(z.x-ox,z.z-oz)/Math.max(dt,1e-4);z.vel=(z.vel||0)+(Math.min(v,4.2)-(z.vel||0))*Math.min(1,dt*8);z.ph+=dt*(1.5+z.vel*3.4);
  pose(z,tg.head);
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
  const put=(q,m,tint)=>{const k=q,i=n[k]++,M=meshes[k];M.setMatrixAt(i,m);if(q!=='eyes'){const b=M.geometry.attributes.iBake,t=M.geometry.attributes.iTint;b.setXYZ(i,z.light.r,z.light.g,z.light.b);t.setXYZ(i,tint.r,tint.g,tint.b);}};
  const j=z.j,s=z.s;mid.copy(j[1]).add(j[2]).multiplyScalar(.5);hip.copy(j[3]).add(j[4]).multiplyScalar(.5);ty.copy(mid).sub(hip).normalize();side.copy(j[1]).sub(j[2]).normalize();fw.crossVectors(side,ty).normalize();if(!isFinite(fw.x))continue;
  if(z.door>0&&!z.dead){z.rattle=Math.max(0,(z.rattle||0)-.08);put('door',doorAt(z),WHITE);}
  const row=zombies.indexOf(z),B=(b,M)=>{const e=bm.multiplyMatrices(M,UNBIND[b]).elements,a=bones.image.data;let o=(row*33+b*3)*4;for(let r=0;r<3;r++)for(let c=0;c<4;c++)a[o++]=e[c*4+r];};{const bk=z.body==='belly'&&z.fat<=1?'torso':z.body,m=scl(basis(ty,fw),s).setPosition(hip);if(z.fat>1){const f=z.dead?1.08:1+Math.sin(z.ph*1.3)*.035,e=m.elements;for(const i of [0,1,2,8,9,10])e[i]*=f;}B(0,m);{const i=n[bk]++,g=meshes[bk].geometry.attributes;g.iBake.setXYZ(i,z.light.r,z.light.g,z.light.b);g.iTint.setXYZ(i,z.shirt.r,z.shirt.g,z.shirt.b);g.iPants.setXYZ(i,z.pants.r,z.pants.g,z.pants.b);g.iRow.setX(i,row);}if(z.plate>0)put('plate',m,WHITE);}
  a0.copy(j[3]).sub(j[4]).normalize();a1.copy(ty).lerp(UP,z.dead?0:.6).normalize();hint.crossVectors(a0,a1).normalize();B(1,scl(basis(a1,hint),s).setPosition(hip));
  if(!z.gone.head){hd.copy(j[0]).sub(mid).normalize();hint.copy(fw);if(!z.dead){hint.set(Math.sin(z.yaw),0,Math.cos(z.yaw));hd.lerp(UP,.45).normalize();}B(2,scl(basis(hd,hint),s*1.12).setPosition(j[0]));if(z.mask)put('mask',m4,WHITE);else{put(z.face,m4,z.hair);if(z.plate>0)put('helm',m4,WHITE);else if(z.top)put(z.top,m4,z.hair);if(!z.dead||z.t<.5)put('eyes',m4);}}
  if(z.gone.head){a0.copy(mid).addScaledVector(ty,.07*s);B(2,zero.makeScale(0,0,0).setPosition(a0));}
  for(const [k,a,b,,zone] of SEG){const bi=BONES[k+zone.at(-1)];if(z.gone[zone]){B(bi,zero.makeScale(0,0,0).setPosition(j[SEG.find(q=>q[4]===zone)[1]]));continue;}a1.copy(j[a]).sub(j[b]).normalize();const arm=zone.startsWith('arm');if(arm)hint.copy(fw).addScaledVector(ty,1);else hint.copy(fw);B(bi,scl(basis(a1,hint),s).setPosition(j[a]));}
  if(z.y<.4&&!(z.dead&&z.t>8)){m4.makeScale(s,1,s).setPosition(hip.x,.012,hip.z);shadow.setMatrixAt(sh++,m4);}
 }
 for(const k in meshes){const M=meshes[k];M.count=n[k];M.instanceMatrix.needsUpdate=true;if(!k.startsWith('eyes')){M.geometry.attributes.iBake.needsUpdate=M.geometry.attributes.iTint.needsUpdate=true;if(BODY.includes(k))M.geometry.attributes.iRow.needsUpdate=M.geometry.attributes.iPants.needsUpdate=true;}}bones.needsUpdate=true;
 shadow.count=sh;shadow.instanceMatrix.needsUpdate=true;
}

// ---------- co-op: the host describes its dead, and guests move copies of them ----------
const STATES=['out','tear','climb','in'],hex=c=>c.getHex(),n2=v=>Math.round(v*100),ok=(v,a,b,d=0)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):d;
export const byId=id=>zombies.find(z=>z.id===id&&!z.dead);
const row=z=>[z.id,n2(z.x),n2(z.z),n2(z.y),n2(z.yaw),STATES.indexOf(z.state),z.atk<0?-1:n2(z.atk),n2(Math.min(9,z.t)),(z.wind>0?1:0)|(z.hop>0?2:0)|(z.stun>.05?4:0),Math.ceil(z.hp)];
export const rows=()=>zombies.filter(z=>!z.dead).map(row);
/** Everything needed to build the same zombie somewhere else. */
export const describe=z=>({i:z.id,k:z.kind,w:windows.indexOf(z.win),s:n2(z.s),h:[z.hp,z.max,z.plate,z.door,z.doorMax],v:n2(z.speed),q:[n2(z.lat),n2(z.lean),n2(z.limp)],c:[hex(z.shirt),hex(z.pants),hex(z.hair)],f:[z.face,z.top,z.body,z.arm],m:z.mask?1:0,g:Object.keys(z.gone),l:z.limb,r:row(z)});
export function puppet(d){const win=windows[d?.w];if(!win||!Object.hasOwn(TYPES,d.k)||!Number.isInteger(d.i)||byId(d.i))return null;const z=spawn(win,{kind:d.k,hp:1,speed:ok(d.v,0,900,100)/100});if(!z)return null;
 z.id=d.i;z.s=ok(d.s,50,200,100)/100;[z.hp,z.max,z.plate,z.door,z.doorMax]=[0,1,2,3,4].map(i=>ok(d.h?.[i],0,1e7));[z.lat,z.lean,z.limp]=[0,1,2].map(i=>ok(d.q?.[i],-300,300)/100);['shirt','pants','hair'].forEach((k,i)=>z[k].set(ok(d.c?.[i],0,0xffffff)));['face','top','body','arm'].forEach((k,i)=>{const v=d.f?.[i];if(v===''&&k==='top'||typeof v==='string'&&Object.hasOwn(meshes,v)||k==='arm')z[k]=v;});z.mask=!!d.m;
 for(const k of ['armL','armR','legL','legR']){if(Array.isArray(d.g)&&d.g.includes(k))z.gone[k]=true;z.limb[k]=ok(d.l?.[k],-9,1,.5);}
 z.net={};if(!set(z,d.r,performance.now()))return zombies.splice(zombies.indexOf(z),1),null;const n=z.net;z.x=n.x;z.z=n.z;z.y=n.y;z.yaw=n.yaw;z.state=n.st;z.t=n.t;n.vx=n.vz=0;pose(z,null);for(let i=0;i<13;i++)z.j[i].copy(z.pose[i]);return z;}
function set(z,r,now){if(!Array.isArray(r)||r.length<10||!r.every(Number.isFinite)||!STATES[r[5]])return false;const n=z.net,x=ok(r[1]/100,-200,200),q=ok(r[2]/100,-200,200),dt=(now-(n.at||now))/1000;if(dt>.015){const k=.6,cap=v=>Math.max(-6,Math.min(6,v));n.vx=(n.vx||0)*(1-k)+cap((x-n.x)/dt)*k;n.vz=(n.vz||0)*(1-k)+cap((q-n.z)/dt)*k;}
 Object.assign(n,{at:now,x,z:q,y:ok(r[3]/100,0,3),yaw:r[4]/100,st:STATES[r[5]],atk:r[6]<0?-1:r[6]/100,t:r[7]/100,f:r[8],miss:0});n.vx??=0;n.vz??=0;if(z.hp>r[9]+1||z.hp<r[9]-1)z.hp=Math.max(1,r[9]);return true;}
/** Takes a round of news. Says false if the host has zombies we have never heard of. */
export function follow(list,now){let all=true;for(const z of zombies)if(z.net)z.net.miss=(z.net.miss||0)+1;for(const r of list){const z=Array.isArray(r)&&byId(r[0]);if(z?.net)set(z,r,now);else if(!zombies.some(q=>q.id===r?.[0]))all=false;}for(let i=zombies.length-1;i>=0;i--){const z=zombies[i];if(!z.dead&&z.net?.miss>6)zombies.splice(i,1);}return all;}
function trail(z,dt,api){const n=z.net,age=Math.min(.25,(performance.now()-n.at)/1000),k=1-Math.exp(-dt*13),dx=n.x+n.vx*age-z.x,dz=n.z+n.vz*age-z.z;if(Math.hypot(dx,dz)>2.5){z.x+=dx;z.z+=dz;}else{z.x+=dx*k;z.z+=dz*k;}z.y+=(n.y-z.y)*Math.min(1,dt*18);z.yaw=turn(z.yaw,n.yaw,dt*9);z.state=n.st;z.t=n.st==='climb'?Math.min(1,n.t+age*.9):n.t+age;const was=z.atk;z.atk=n.atk<0?-1:Math.min(1,n.atk+age/(z.heavy?1.1:z.kind==='runner'?.62:.78));if(was<0&&z.atk>=0)api.windup?.(z);z.wind=n.f&1?.5:0;z.hop=n.f&2?.2:0;if(n.f&4)z.stun=Math.max(z.stun,.1);z.act+=((z.wind>0&&!charger(z)?1:0)-z.act)*Math.min(1,dt*7);
 const w=z.win;if(z.state==='tear'||z.state==='climb')w.busy=z;else if(w.busy===z)w.busy=null;}
export function clearZombies(){zombies.length=0;for(const w of windows)w.busy=null;}

export function showZombies(v){for(const k in meshes)meshes[k].visible=v;shadow.visible=v;}
