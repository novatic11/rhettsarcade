// The rules of the night: rounds, points, buying, weapons and damage. VR and flat play both call into this.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {windows,doors,solids,spots,sign,shared,setPowerGlow,sampleLight,rebuildGrid,flow,reachable,raySolids,lit,roomAt,bounce,grim,lightSigns,updateFires,kickSign,swingSigns} from './level.js';
import {zombies,spawn,hurt,rayZombies,touch,updateZombies,clearZombies,shoveCorpse,crawling} from './zombies.js';
import {spray,blood,tracer,decal,muzzle,ring,addBody,removeBody,bodies,eject,wallHit,fx} from './fx.js';
import {buildGun,buildMelee,buildCan,buildGrenade,buildMag} from './guns.js';
import {sfx} from './audio.js';
import {PAINT} from './scrap.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
export const G={scene:null,mode:'menu',paused:true,vr:false,player:{x:spots.start.x,z:spots.start.z},head:V(0,1.65,0),hp:100,maxHp:100,lastHurt:9,points:500,round:0,toSpawn:0,spawnT:0,rest:0,kills:0,heads:0,perks:{},slots:[null,null],cur:0,melee:'bat',nades:2,power:false,timers:{insta:0,double:0},over:false,time:0,best:{round:0,kills:0},waiting:false};
/** The view layer (VR or flat) fills these in. */
export const hooks={shot(){},hurt(){},block(){return null;},message(){},changed(){},over(){},kill(){},weaponTaken(){},roundStart(){}};
export const heldMat=lit('uni'),dxMat=lit('uni');dxMat.userData.glow.value.setRGB(.3,.1,.02);
export const gunMat=w=>w.up?dxMat:heldMat;
export const items=[];// things in the world you can use
const store='boarded-up-save-v1';
export const settings={turn:'snap',hand:'right',move:'left',vignette:true,reload:'easy',grip:'hold',blood:true,volume:.8,look:1,autofire:true,gunAngle:0,quality:'auto'};
export function loadSave(){try{const s=JSON.parse(localStorage.getItem(store)||'{}');if(s.best&&Number.isFinite(s.best.round))G.best={round:s.best.round,kills:+s.best.kills||0};for(const k in settings)if(s.settings&&typeof s.settings[k]===typeof settings[k])settings[k]=s.settings[k];}catch{}fx.gore=settings.blood;}
/** Left or right handed, everywhere: guns, holsters, sticks, touch buttons and keys. */
export function setHand(side){settings.hand=side;settings.move=side==='right'?'left':'right';save();}
export function save(){fx.gore=settings.blood;try{localStorage.setItem(store,JSON.stringify({best:G.best,settings}));}catch{}}

const say=(t,s='')=>hooks.message(t,s);
export function pay(n,pos){if(G.points<n){sfx('no',pos);kickSign(pos,2);say('You need '+(n-G.points)+' more points');return false;}G.points-=n;sfx('buy',pos);kickSign(pos,1);hooks.changed();return true;}
export function earn(n){G.points+=n*(G.timers.double>0?2:1);hooks.changed();}
export const weapon=()=>G.slots[G.cur];
export const wstats=w=>R.stats(w,G.perks);

// ---------- world items ----------
export function setupItems(scene){
 G.scene=scene;const S=spots;
 for(const w of S.walls){
  const mat=lit('uni'),n=V(Math.sin(w.ry),0,Math.cos(w.ry)),root=new THREE.Group(),d=w.melee?R.MELEE[w.id]:R.WEAPONS[w.id];sampleLight(w.x+n.x*.4,w.z+n.z*.4,mat.userData.bake.value);mat.userData.bake.value.multiplyScalar(1.3).addScalar(.18);
  root.position.set(w.x+n.x*.03,1.38,w.z+n.z*.03);root.rotation.y=w.ry;
  const board=new THREE.Mesh(new THREE.PlaneGeometry(1.15,.5),new THREE.MeshBasicMaterial({color:0x1b1814}));root.add(board);
  const gun=w.melee?buildMelee(w.id,mat):buildGun(w.id,mat).root;gun.rotation.y=Math.PI/2;gun.position.set(w.melee?.3:.14,w.melee?0:-.02,.06);root.add(gun);
  for(const s of [-1,1]){const b=new THREE.Mesh(new THREE.BoxGeometry(.03,.5,.03),new THREE.MeshBasicMaterial({color:0x4a3626}));b.position.x=s*.58;root.add(b);}
  const sg=sign([{t:d.name.toUpperCase(),s:.8},{t:d.cost+(w.melee?'':'   AMMO '+d.cost/2),c:PAINT.old}],{w:.95,h:.27});sg.position.set(0,-.42,.01);root.add(sg);scene.add(root);
  items.push({type:'wall',id:w.id,melee:w.melee,pos:V(w.x+n.x*.1,1.38,w.z+n.z*.1),n,gun,mat,r:.42,label(){const own=G.slots.some(s=>s?.id===w.id)||w.melee&&G.melee===w.id;return w.melee?(own?null:'Buy '+d.name+' · '+d.cost):own?'Buy ammo · '+ammoCost(w.id):'Buy '+d.name+' · '+d.cost;}});
 }
 for(const k in S.perks){const [x,z,ry]=S.perks[k],p=R.PERKS[k],n=V(Math.sin(ry),0,Math.cos(ry)),sg=sign([{t:p.name.toUpperCase(),s:1.2},{t:p.text,s:.7},{t:String(p.cost),c:PAINT.old}],{w:.84,h:.42});sg.position.set(x+n.x*.3,2.2,z+n.z*.3);sg.rotation.y=ry;scene.add(sg);
  const mat=lit('uni');mat.userData.glow.value.setRGB(.12,.12,.1);const can=buildCan(p.color,mat);can.position.set(x+n.x*.42,.46,z+n.z*.42);can.position.y=.52;scene.add(can);
  items.push({type:'perk',id:k,pos:V(x+n.x*.42,.95,z+n.z*.42),grabPos:can.position.clone(),n,can,mat,r:.34,label(){return G.perks[k]?null:k!=='wind'&&!G.power?'Needs power':'Drink '+p.name+' · '+p.cost;}});}
 // power lever
 {const mat=lit('uni');sampleLight(S.lever.x-.5,S.lever.z,mat.userData.bake.value);mat.userData.bake.value.addScalar(.15);const g=new THREE.Group(),arm=new THREE.Mesh(tint(new THREE.BoxGeometry(.42,.05,.05),0xcfd6e0),mat),knob=new THREE.Mesh(tint(new THREE.IcosahedronGeometry(.055),0xff3b4e),mat);arm.position.x=-.2;knob.position.x=-.42;g.add(arm,knob);g.position.copy(S.lever);g.rotation.z=-.9;scene.add(g);
  const it={type:'lever',pos:S.lever.clone().add(V(-.3,.3,0)),n:V(-1,0,0),g,pull:0,r:.32,label(){return G.power?null:'Turn on the power';}};items.push(it);G.lever=it;const sg=sign([{t:'MAIN POWER'}],{w:.7,h:.18});sg.position.set(21.78,2.35,-18);sg.rotation.y=-Math.PI/2;scene.add(sg);}
 // claw machine
 {const c=S.claw,mat=lit('uni');mat.userData.bake.value.setRGB(.75,.68,.55);const claw=new THREE.Group(),rod=new THREE.Mesh(tint(new THREE.CylinderGeometry(.012,.012,.5,5),0xcfd6e0),mat);rod.position.y=.25;claw.add(rod);for(let i=0;i<3;i++){const f=new THREE.Mesh(tint(new THREE.BoxGeometry(.02,.16,.035),0xffc53d),mat);f.position.set(Math.cos(i*2.1)*.06,-.06,Math.sin(i*2.1)*.06);f.rotation.set(Math.sin(i*2.1)*-.4,0,Math.cos(i*2.1)*.4);claw.add(f);}claw.position.set(c.x-.45,1.55,c.z);scene.add(claw);
  const stick=new THREE.Group(),sh=new THREE.Mesh(tint(new THREE.CylinderGeometry(.012,.012,.14,5),0xcfd6e0),mat),ball=new THREE.Mesh(tint(new THREE.IcosahedronGeometry(.045),0xff3b4e),mat);sh.position.y=.07;ball.position.y=.16;stick.add(sh,ball);stick.position.set(c.x-.35,.86,c.z+.56);scene.add(stick);const shelf=new THREE.Mesh(tint(new THREE.BoxGeometry(1.3,.06,.2),0xffc53d),mat);shelf.position.set(c.x,.84,c.z+.58);scene.add(shelf);
  const sg=sign([{t:'MYSTERY CLAW',s:1.1},{t:'WIN A GUN   '+R.CLAW_COST,s:.8,c:PAINT.old}],{w:1.3,h:.32});sg.position.set(c.x,2.42,c.z+.5);scene.add(sg);
  items.push({type:'claw',pos:V(c.x-.35,1.02,c.z+.58),n:V(0,0,1),claw,stick,mat,state:'idle',t:0,r:.3,label(){return this.state==='idle'?'Play the claw · '+R.CLAW_COST:this.state==='ready'?'Take '+R.WEAPONS[this.win].name:null;}});}
 // overclock cabinet
 {const o=S.overclock,sg=sign([{t:'OVERCLOCK',s:1.2},{t:'PUT YOUR GUN IN THE CRADLE',s:.55},{t:String(R.OVERCLOCK_COST),c:PAINT.old}],{w:1.1,h:.42});sg.position.set(o.x,2.32,o.z+.38);sg.rotation.y=Math.PI;scene.add(sg);
  items.push({type:'overclock',pos:V(o.x,1.16,o.z+.05),n:V(0,0,-1),state:'idle',t:0,r:.4,label(){if(this.state==='ready')return 'Take '+wstats(this.w).name;if(this.state!=='idle')return null;const w=weapon();return !G.power?'Needs power':w&&!w.up?'Overclock '+R.WEAPONS[w.id].name+' · '+R.OVERCLOCK_COST:null;}});}
 for(const d of doors)items.push({type:'door',d,pos:V(d.x,1.02,d.z),n:d.axis==='z'?V(0,0,1):V(1,0,0),r:.42,label(){return d.open?null:'Lift the shutter · '+d.cost;}});
 for(const w of windows)items.push({type:'window',w,pos:V(w.x+w.nx*.25,1.45,w.z+w.nz*.25),n:V(w.nx,0,w.nz),r:.5,label(){return w.planks<5&&!(w.busy&&w.busy.state==='climb')?'Hold to board up':null;}});
 const ps=sign([{t:'HOUSE RULES',s:1.1,c:PAINT.old},{t:'Boards slow them down. Nail them back up.',s:.62},{t:'Points buy guns, sodas and shutters.',s:.62},{t:'The power switch is in the workshop.',s:.62},{t:'Swing hard. Aim for the head.',s:.62},{t:'Nobody is coming. Last until morning.',s:.62,c:PAINT.rust}],{w:1.5,h:1});ps.position.copy(S.poster);scene.add(ps);
 const vp=sign([{t:'IN A HEADSET',s:1.1,c:PAINT.rust},{t:'Grip at your hip: pistol',s:.62},{t:'Grip over your shoulders: bat, long gun',s:.62},{t:'A or X drops the magazine',s:.62},{t:'Grip at your belt: fresh magazine',s:.62},{t:'Grip at your chest: grenade',s:.62},{t:'Look at your other wrist: points and ammo',s:.62},{t:'Left-handed? Draw first with your left.',s:.62,c:PAINT.old}],{w:1.5,h:1});vp.position.set(5.83,1.75,-3.1);vp.rotation.y=-Math.PI/2;scene.add(vp);
 lightSigns();
}
export function tint(g,c){const n=g.attributes.position.count,a=new Float32Array(n*3),k=grim(new THREE.Color(c));for(let i=0;i<n;i++)a.set([k.r,k.g,k.b],i*3);g.setAttribute('color',new THREE.BufferAttribute(a,3));return g;}
const PROPS=[[2.9,1.3,-3.1,0],[4.3,1.3,-2.9,1],[-4.9,.7,-2.7,2],[11,1.25,.7,0],[12.2,1.25,.75,1],[14.5,1.25,.65,0],[8,.95,4.4,1],[16.3,.95,4.6,0],[.3,1,-12.2,2],[19.6,1.1,-22.3,0],[20.5,1.1,-22.3,2],[17.3,1.25,-20,2]];
function spawnProps(){for(const b of [...bodies])removeBody(b);for(const [x,y,z,k] of PROPS){const mat=lit('uni');sampleLight(x,z,mat.userData.bake.value);const g=new THREE.Group();
  if(k===0){const a=new THREE.Mesh(tint(new THREE.CylinderGeometry(.035,.035,.16,7),0x3fae6a),mat),b=new THREE.Mesh(tint(new THREE.CylinderGeometry(.013,.022,.1,7),0x3fae6a),mat),c=new THREE.Mesh(tint(new THREE.CylinderGeometry(.0365,.0365,.07,7),0xfff0d6),mat);b.position.y=.13;g.add(a,b,c);}
  else if(k===1){g.add(new THREE.Mesh(tint(new THREE.CylinderGeometry(.05,.04,.11,7),0xfff0d6),mat));const h=new THREE.Mesh(tint(new THREE.TorusGeometry(.03,.008,4,7),0xd1495b),mat);h.position.x=.055;g.add(h);}
  else g.add(new THREE.Mesh(tint(new THREE.IcosahedronGeometry(.085,1),[0x8a6bff,0xff5fa8,0x37d8ff][Math.abs(x|0)%3]),mat));
  const b=addBody(g,V(x,y,z),V(),{r:k===2?.085:.045,life:Infinity,spin:0,kind:'prop'});b.mat=mat;b.glass=k<2;b.heavy=k===2?1:.5;b.sleep=true;b.home=[x,y,z];b.onHit=propHit;b.onMove=throwHit;}}
function propHit(b,v){if(b.glass&&v>4){sfx('smash',b.p);spray(b.p,UP,12,b.obj.children[0].material.color?0xa8ffd0:0xffffff,2.4,.016);removeBody(b);}else sfx(b.glass?'clink':'thud',b.p,v*.5);}
function throwHit(b,sp){if(sp<3.2||b.cool>G.time)return;for(const z of zombies){if(z.dead)continue;const t=touch(b.p,b.r,z);if(!t)continue;b.cool=G.time+.4;const dir=b.v.clone().normalize();damage(z,(b.heavy===1?170:70)*Math.min(1.5,sp/8),t.at,dir,sp*(b.heavy===1?.6:.35),t.zone,{melee:true,stun:.5});sfx('whack',b.p,.8);if(b.glass){b.v.multiplyScalar(.1);propHit(b,9);}else b.v.reflect(dir).multiplyScalar(-.25);return;}}
const ammoCost=id=>{const own=G.slots.find(s=>s?.id===id);return own?.up?2500:R.WEAPONS[id].cost/2;};

/** Gives a weapon. Returns the slot it landed in. */
export function giveWeapon(w,slot){
 const long=R.WEAPONS[w.id].long;if(slot===undefined){slot=G.slots.findIndex(s=>!s);if(slot<0)slot=G.cur;}
 G.slots[slot]=w;G.cur=slot;hooks.weaponTaken(slot,long);hooks.changed();return slot;}

/** Uses a world item. opts.slot picks which gun is replaced. Returns true when something happened. */
export function use(it,opts={}){
 if(G.over||!it.label())return false;const p=it.pos;
 if(it.type==='wall'){
  if(it.melee){if(!pay(R.MELEE[it.id].cost,p))return false;G.melee=it.id;hooks.changed();return 'melee';}
  const own=G.slots.find(s=>s?.id===it.id);if(own){if(own.res>=wstats(own).res){say('Ammo is full');return false;}if(!pay(ammoCost(it.id),p))return false;own.res=wstats(own).res;if(!own.mag)load1(own);hooks.changed();return 'ammo';}
  if(!pay(R.WEAPONS[it.id].cost,p))return false;giveWeapon(R.newWeapon(it.id),opts.slot);return 'weapon';}
 if(it.type==='perk'){if(it.label()==='Needs power'){sfx('no',p);say('The power is off');return false;}if(!pay(R.PERKS[it.id].cost,p))return false;if(!opts.hold)drink(it.id);return 'can';}
 if(it.type==='door'){if(!pay(it.d.cost,p))return false;openDoor(it.d);return true;}
 if(it.type==='lever'){powerOn();return true;}
 if(it.type==='window')return plank(it.w);
 if(it.type==='claw'){if(it.state==='ready'){const w=R.newWeapon(it.win);it.state='idle';G.scene.remove(it.prize);giveWeapon(w,opts.slot);return 'weapon';}if(!pay(R.CLAW_COST,p))return false;it.state='run';it.t=0;const have=G.slots.map(s=>s?.id),pool=R.CLAW_POOL.filter(x=>!have.includes(x));it.win=pool[Math.floor(Math.random()*pool.length)];sfx('claw',p);return true;}
 if(it.type==='overclock'){if(it.state==='ready'){const w=it.w;it.state='idle';G.scene.remove(it.prize);it.w=null;giveWeapon(w,opts.slot);return 'weapon';}if(!G.power){sfx('no',p);say('The power is off');return false;}const slot=opts.slot??G.cur,w=G.slots[slot];if(!w||w.up||!pay(R.OVERCLOCK_COST,p))return false;G.slots[slot]=null;if(G.slots[1-slot])G.cur=1-slot;it.w=w;it.state='run';it.t=0;it.prize=buildGun(w.id,heldMat).root;it.prize.position.copy(it.pos);it.prize.rotation.y=Math.PI/2;G.scene.add(it.prize);sfx('zap',p);hooks.changed();return 'cradle';}
 return false;
}
function load1(w){R.load(w,Infinity,G.perks);}
export function drink(k){G.perks[k]=true;if(k==='ox'){G.maxHp=200;G.hp=200;}sfx('gulp');say(R.PERKS[k].name,R.PERKS[k].text);hooks.changed();}
export function openDoor(d){if(d.open)return;d.open=true;d.solid.off=true;for(const s of d.signs)s.visible=false;rebuildGrid();sfx('shutter',V(d.x,1.5,d.z));}
export function powerOn(){if(G.power)return;G.power=true;G.lever.pull=1;sfx('power',spots.lever);say('The power is on','The sodas and the overclock bench work now');hooks.changed();}
export function plank(w,free){if(w.planks>=5)return false;const m=w.meshes[w.planks];w.planks++;m.visible=true;m.position.copy(m.userData.home);m.userData.pop=free?0:.25;sfx('wood',m.position);if(!free&&(G.plankEarn=(G.plankEarn||0)+1)<=8+G.round*3)earn(R.POINTS.plank);spray(m.position,V(w.nx,0,w.nz),4,0xd9a05b,1.2,.012);return true;}
function tearPlank(w,z){w.planks--;const m=w.meshes[w.planks];m.visible=false;sfx('crack',m.position);const c=m.clone();c.visible=true;spray(m.position,V(w.nx,0,w.nz),7,0xb8763f,2,.016);addBody(c,m.position,V(w.nx*(1+Math.random()),1.2,w.nz*(1+Math.random())),{r:.06,life:6,spin:7,onHit:(b,v)=>sfx('thud',b.p,v*.5)});z.ov[7].set(w.nx,0,w.nz).multiplyScalar(-2);}

// ---------- damage ----------
export function damage(z,dmg,at,dir,force,zone,{melee=false,stun=0,sever=false,quiet=false}={}){
 if(z.dead)return;const r=hurt(z,G.timers.insta>0&&!z.heavy?1e6:dmg,at,dir,force,zone,{stun,sever});if(!quiet)sfx(zone==='head'&&r.killed?'pop':'hit',at);
 const w=raySolids(at,dir,2.2);if(w<2.2&&Math.random()<.7)decal(at.clone().addScaledVector(dir,w),dir.clone().negate(),'blood');
 if(r.killed){G.kills++;if(r.head)G.heads++;earn(melee?R.POINTS.melee:r.head?R.POINTS.head:R.POINTS.kill);hooks.kill(z,r);if(z.win.busy===z)z.win.busy=null;dropMaybe(z);}else earn(R.POINTS.hit);
}
/** One trigger pull. o is where the shot starts, d is its direction. */
export function fire(w,o,d,{aim=1,muzzleAt=null,right=null,ejectAt=null}={}){
 const s=wstats(w);w.mag--;w.cool=60/s.rpm;if(s.pump)w.needsPump=true;const m=muzzleAt||o;sfx('shot',m,w.id);muzzle(m,w.id==='blaster'?1.2:1,w.id==='blaster'?0xb8e07a:w.up?0xff7a3c:0xffb35a);if(ejectAt&&!s.pump&&w.id!=='revolver'&&w.id!=='blaster')eject(ejectAt,right||V(1,0,0),false);
 let any=false;const R0=V(),U0=V();R0.crossVectors(d,UP).normalize();U0.crossVectors(R0,d);
 for(let i=0;i<s.pellets;i++){const a=Math.random()*Math.PI*2,k=Math.sqrt(Math.random())*s.spread*aim,dir=d.clone().addScaledVector(R0,Math.cos(a)*k).addScaledVector(U0,Math.sin(a)*k).normalize();
  const wall=wallHit(o,dir,60);let skip=new Set(),left=s.pierce||0,end=wall.t,hit;
  while((hit=rayZombies(o,dir,wall.t,skip))){any=true;skip.add(hit.z);const fall=s.falloff?Math.max(.25,1-hit.t/s.falloff):1,mult=hit.zone==='head'?2.6:hit.zone==='body'?1:.7;
   if(!s.splash)damage(hit.z,s.dmg*mult*fall,hit.p,dir,(s.pellets>1?1.7*fall:Math.min(6,1.2+s.dmg/45)),hit.zone,{sever:s.pellets>1||s.dmg>180});
   if(left--<=0||s.splash){end=hit.t;break;}}
  const at=o.clone().addScaledVector(dir,end);if(s.pellets===1||i<4)tracer(m,at,w.id==='blaster'?0xb8e07a:w.up?0xff7a3c:0xffd68a);
  if(s.splash)blast(at,s.splash,s.dmg,0xb8e07a,false);else if(end===wall.t&&wall.t<60){decal(wall.p,wall.n);spray(wall.p,wall.n,i<3?4:2,0xcfc6e6,1.8,.012);if(i<2)sfx('wall',wall.p);}
 }
 return any;
}
export function blast(p,r,dmg,color=0xffa040,big=true){ring(p,color,r);sfx(big?'boom':'zap',p);spray(p,V(0,1,0),big?36:16,color,6,.035,1,.7);if(big)decal(V(p.x,0,p.z),UP,'hole');
 for(const z of [...zombies]){const c=z.j[3],d=Math.hypot(c.x-p.x,(c.y+.2-p.y)*.6,c.z-p.z);if(d>r+.3)continue;const k=Math.max(.25,1-d/(r+.3)),dir=c.clone().sub(p).setY(.0).normalize();dir.y=.55;dir.normalize();if(z.dead){shoveCorpse(z,p,dir,9*k,r);continue;}damage(z,dmg*k,z.j[3].clone().lerp(z.j[1],.5),dir,big?7*k+2:5,['body','legL','legR','armL','armR'][Math.floor(Math.random()*5)],{stun:.6,sever:true,quiet:true});}
 for(const b of bodies){const d=b.p.distanceTo(p);if(d<r&&!b.held){b.sleep=false;b.v.add(b.p.clone().sub(p).normalize().multiplyScalar(5*(1-d/r))).y+=2;}}
 hooks.blast?.(p,r);
}
export function throwGrenade(p,v){const mat=lit('uni');mat.userData.bake.value.setRGB(.8,.8,.8);addBody(buildGrenade(mat),p,v,{r:.04,life:2.3,spin:9,kind:'nade',onHit:(b,h)=>sfx('clink',b.p,h*.6)}).onEnd=b=>blast(b.p.clone().add(V(0,.2,0)),4.2,260+R.zombieHealth(G.round||1)*1.1);sfx('pin',p);}

export function strike(z){// a zombie's swing lands
 if(G.over)return;const from=z.j[7].clone().add(z.j[8]).multiplyScalar(.5),b=hooks.block(z,from);if(b){sfx('block',from);const d=V(z.x-G.player.x,0,z.z-G.player.z).normalize();z.kx+=d.x*2.6;z.kz+=d.z*2.6;z.stun=Math.max(z.stun,.45);z.atk=-1;for(const i of [0,1,2,7,8])z.ov[i].addScaledVector(d,2.5);return;}
 takeHit(z.heavy?60:38,z);}
export function takeHit(n,z){if(G.over||G.safe>0)return;G.hp-=n;G.lastHurt=0;sfx('hurt');hooks.hurt(n,z);hooks.changed();
 if(G.hp<=0){if(G.perks.wind){delete G.perks.wind;G.hp=G.maxHp;G.safe=2.5;blast(G.head.clone(),4.5,80,0x4fc8ff,true);say('Second Wind','You got back up');hooks.changed();return;}
  G.hp=0;G.over=true;sfx('down');if(G.round>G.best.round)G.best.round=G.round;if(G.kills>G.best.kills)G.best.kills=G.kills;save();hooks.over();}}

// ---------- power-ups ----------
const drops=[],DROP={ammo:['Max Ammo',0x3dff9a],insta:['Insta-Kill',0xff3b4e],double:['Double Points',0xffc53d],nuke:['Kaboom',0xff8a3d],carpenter:['Carpenter',0xd9a05b]};let dropGap=14;
function dropMaybe(z){if(z.state!=='in'||--dropGap>0||Math.random()>.3)return;dropGap=16+G.round*2;spawnDrop(R.DROPS[Math.floor(Math.random()*R.DROPS.length)],z.x,z.z);}
export function spawnDrop(id,x,z){const [name,color]=DROP[id],g=new THREE.Group(),mat=lit('uni');mat.userData.bake.value.setRGB(.9,.9,.9);const c=new THREE.Color(color);mat.userData.glow.value.copy(c).multiplyScalar(.4);const coin=new THREE.Mesh(tint(new THREE.CylinderGeometry(.2,.2,.05,8),color),mat);coin.rotation.x=Math.PI/2;g.add(coin);
 for(const s of [0,1]){const t=sign([{t:name.toUpperCase()}],{w:.56,h:.15,metal:true,raw:true});t.position.y=.36;t.rotation.y=s*Math.PI;g.add(t);}g.position.set(x,1.05,z);G.scene.add(g);drops.push({id,g,t:0});sfx('drop',g.position);}
function takeDrop(d){G.scene.remove(d.g);sfx('drop');const n=DROP[d.id][0];say(n);if(d.id==='ammo'){for(const w of G.slots)if(w)w.res=wstats(w).res;G.nades=4;}else if(d.id==='insta')G.timers.insta=25;else if(d.id==='double')G.timers.double=30;
 else if(d.id==='nuke'){for(const z of [...zombies])if(!z.dead){const dir=V(z.x-G.player.x,0,z.z-G.player.z).normalize();dir.y=.4;hurt(z,1e9,z.j[1].clone(),dir,4,'body');if(z.win.busy===z)z.win.busy=null;}earn(400);ring(G.head.clone(),0xff8a3d,9);sfx('boom',G.head);}
 else{for(const w of windows)while(w.planks<5)plank(w,true);earn(200);}hooks.changed();}

// ---------- rounds ----------
export function newGame({vr=false}={}){
 clearZombies();for(const d of drops)G.scene.remove(d.g);drops.length=0;spawnProps();
 Object.assign(G,{mode:'play',paused:false,vr,hp:100,maxHp:100,lastHurt:9,points:500,round:0,toSpawn:0,rest:4,kills:0,heads:0,perks:{},slots:[R.newWeapon('pistol'),null],cur:0,melee:'bat',nades:2,power:false,over:false,resting:false,safe:0,time:0,plankEarn:0,waiting:vr});G.timers.insta=G.timers.double=0;G.player.x=spots.start.x;G.player.z=spots.start.z;shared.uPow.value=0;setPowerGlow(0);lightSigns();G.lever.pull=0;G.lever.g.rotation.z=-.9;dropGap=12;
 for(const d of doors){d.open=false;d.solid.off=false;d.lift=0;d.mesh.position.y=0;d.mesh.scale.y=1;d.mesh.visible=true;for(const s of d.signs)s.visible=true;}
 for(const w of windows){w.planks=5;for(const m of w.meshes){m.visible=true;m.position.copy(m.userData.home);}}
 for(const it of items){if(it.prize)G.scene.remove(it.prize);if(it.state)it.state='idle';it.prize=null;if(it.can)it.can.visible=true;}
 rebuildGrid();flow(G.player.x,G.player.z);hooks.changed();
}
function nextRound(){G.round++;G.toSpawn=R.zombieCount(G.round);G.spawnT=1.5;G.plankEarn=0;G.nades=Math.min(4,G.nades+(G.round>1?2:0));sfx('round');hooks.roundStart(G.round);hooks.changed();flick=1.6;}
let flick=0,tired=0,flowT=0;const api={player:G.player,head:G.head,strike,tearPlank,groan:z=>sfx('groan',z.j[0]),windup:z=>sfx('attack',z.j[0]),freeze:false};
const openRooms=()=>{const s=new Set(['lobby']);for(let k=0;k<4;k++)for(const d of doors)if(d.open&&d.rooms.some(r=>s.has(r)))d.rooms.forEach(r=>s.add(r));return s;};
function spawnOne(){const open=openRooms(),list=windows.filter(w=>open.has(w.room)&&reachable(w.x+w.nx,w.z+w.nz)).map(w=>({w,d:Math.hypot(w.x-G.player.x,w.z-G.player.z)+Math.random()*9+(w.busy?3:0)})).sort((a,b)=>a.d-b.d);if(!list.length)return false;const w=list[Math.floor(Math.random()*Math.min(3,list.length))].w,heavy=R.isHeavy(G.round,Math.random());return !!spawn(w,{hp:R.zombieHealth(G.round)*(heavy?4:1),speed:R.zombieSpeed(G.round,Math.random()),heavy});}
export function update(dt){
 G.time+=dt;
 if(!G.paused&&!G.over){
  if(!G.waiting){const alive=zombies.filter(z=>!z.dead).length;
   if(G.toSpawn>0){G.spawnT-=dt;if(G.spawnT<=0&&alive<R.MAX_ALIVE){G.spawnT=R.spawnDelay(G.round);if(spawnOne())G.toSpawn--;}}
   else if(!alive){if(G.round&&!G.resting){G.resting=true;G.rest=8;sfx('clear');}G.rest-=dt;if(G.rest<=0){G.resting=false;nextRound();}}}
  G.lastHurt+=dt;G.safe=Math.max(0,(G.safe||0)-dt);if(G.lastHurt>4&&G.hp<G.maxHp){G.hp=Math.min(G.maxHp,G.hp+dt*45);}
  for(const k in G.timers)G.timers[k]=Math.max(0,G.timers[k]-dt);for(const w of G.slots)if(w)w.cool=Math.max(0,w.cool-dt);
  flowT-=dt;if(flowT<=0){flowT=.25;flow(G.player.x,G.player.z);}
  for(let i=drops.length-1;i>=0;i--){const d=drops[i];d.t+=dt;d.g.rotation.y+=dt*1.6;d.g.position.y=1.05+Math.sin(d.t*2.4)*.06;d.g.visible=d.t<20||Math.sin(d.t*14)>0;if(Math.hypot(d.g.position.x-G.player.x,d.g.position.z-G.player.z)<.8){drops.splice(i,1);takeDrop(d);}else if(d.t>28){G.scene.remove(d.g);drops.splice(i,1);}}
 }
 if(!G.paused){api.freeze=G.over;updateZombies(dt,api);}
 // moving parts of the building
 for(const d of doors){const to=d.open?1:d.lift;d.at=(d.at||0)+(to-(d.at||0))*Math.min(1,dt*(d.open?4:16));d.mesh.position.y=d.at*2.2;d.mesh.scale.y=1-Math.max(0,d.at-.02)*.9;if(d.open&&d.at>.97)d.mesh.visible=false;if(!d.open)sampleLight(d.x+(d.axis==='x'?1:0)*Math.sign(G.player.x-d.x),d.z+(d.axis==='z'?1:0)*Math.sign(G.player.z-d.z),d.mat.userData.bake.value);}
 for(const w of windows)for(const m of w.meshes)if(m.userData.pop>0){m.userData.pop-=dt;const k=Math.max(0,m.userData.pop);m.position.copy(m.userData.home).addScaledVector(V(w.nx,0,w.nz),k*.9);}
 updateFires(G.time);swingSigns(Math.min(dt,.03));
 if(G.power&&shared.uPow.value<1){const t=shared.uPow.value=Math.min(1,shared.uPow.value+dt*.55);setPowerGlow(t<.95&&Math.random()<.3?t*.2:t);flick=Math.max(flick,.2);if(t>=1)lightSigns();}else if(G.power){if(Math.random()<dt*.35)tired=.12+Math.random()*.5;tired=Math.max(0,tired-dt);const on=tired>0&&Math.random()<.5?.25:1;setPowerGlow(on);}
 G.lever.g.rotation.z+=((G.lever.pull*1.5-.9)-G.lever.g.rotation.z)*Math.min(1,dt*12);
 flick=Math.max(0,flick-dt);shared.uFlick.value=flick>0&&Math.random()<.35?.45+Math.random()*.4:1;
 for(const it of items){
  if(it.can)it.can.visible=!G.perks[it.id]&&!it.out&&(G.power||it.id==='wind');
  if(it.type==='wall')it.gun.visible=!(it.melee&&G.melee===it.id);
  if(it.type==='claw'){const c=spots.claw;if(it.state==='run'){it.t+=dt;const t=it.t;it.claw.position.x=c.x+Math.sin(t*3)*.45*Math.max(0,1-t/1.6);it.claw.position.y=t<1.6?1.55:t<2.1?1.55-(t-1.6)*.9:Math.min(1.55,1.1+(t-2.1)*.9);it.stick.rotation.z=-Math.sin(t*3)*.4;if(t>2.1&&!it.prize){it.prize=buildGun(it.win,it.mat).root;G.scene.add(it.prize);it.prize.rotation.y=Math.PI/2;}if(it.prize){it.prize.position.copy(it.claw.position);it.prize.position.y-=.14;it.prize.position.x+=.1;}if(t>2.8){it.state='ready';it.t=0;sfx('drop',it.pos);}}
   else if(it.state==='ready'){it.t+=dt;const k=Math.min(1,it.t*2);it.prize.position.set(c.x+.1,1.41+.02*Math.sin(G.time*3),c.z+.72*k);it.prize.visible=it.t<9||Math.sin(it.t*16)>0;if(it.t>12){G.scene.remove(it.prize);it.prize=null;it.state='idle';}}}
  if(it.type==='overclock'&&it.state!=='idle'){it.t+=dt;if(it.state==='run'){if(Math.random()<dt*14)spray(it.pos,UP,4,0xff7a3c,3,.02,.3);if(it.t>2.8){it.state='ready';it.t=0;G.scene.remove(it.prize);it.w.up=true;it.w.mag=wstats(it.w).mag;it.w.res=wstats(it.w).res;it.w.magIn=true;it.w.needsPump=false;it.prize=buildGun(it.w.id,dxMat).root;it.prize.rotation.y=Math.PI/2;G.scene.add(it.prize);ring(it.pos,0xff7a3c,1.2);sfx('drop',it.pos);}}else it.prize.position.set(it.pos.x+.1,it.pos.y+.1+.03*Math.sin(G.time*3),it.pos.z-.1);}
 }
}
