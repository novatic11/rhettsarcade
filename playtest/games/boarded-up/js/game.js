// The rules of the night: waves, scrap, weapons, upgrades and damage. VR and flat play both call into this.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {packLook,unpackLook} from './person.js';
import {windows,buildLevel,mapId,group,spots,sign,sampleLight,rebuildGrid,flow,reachable,raySolids,lit,grim,lightSigns,updateFires,kickSign,swingSigns,shared} from './level.js';
import {MAPS} from './maps.js';
import {zombies,spawn,hurt,rayZombies,touch,updateZombies,clearZombies,shoveCorpse} from './zombies.js';
import {spray,tracer,decal,muzzle,ring,addBody,removeBody,bodies,eject,wallHit} from './fx.js';
import {buildGrenade,buildProp,buildGlob} from './guns.js';
import {setupGear,resetGear,restock,updateGear,build,popBarrel,rayBarrel,dropLoot,sold,ammoTag,ringBell,pads} from './gear.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
export const G={scene:null,mode:'menu',paused:true,vr:false,player:{x:0,z:0},head:V(0,1.65,0),hp:100,maxHp:100,lastHurt:9,points:0,round:0,phase:'break',rest:0,toSpawn:0,spawnT:0,kills:0,heads:0,ups:{},offer:null,slots:[null,null],cur:0,melee:null,nades:1,mod:'',over:false,time:0,best:{},waiting:false,run:null,lesson:null};
/** The view layer (VR or flat) fills these in. */
export const hooks={shot(){},hurt(){},block(){return null;},message(){},changed(){},over(){},kill(){},weaponTaken(){},roundStart(){},hit(){},offer(){},lesson(){},lessonDone(){},look(){},facing(){return {x:0,z:-1};}};
export const heldMat=lit('uni');
export const items=[];// things in the world you can use
const store='boarded-up-save-v1',seen={};
export const settings={turn:'snap',hand:'right',move:'left',vignette:true,reload:'easy',grip:'hold',volume:.8,look:1,autofire:true,gunAngle:0,quality:'auto',music:true,difficulty:'normal',map:'market',body:''};
export const diff=()=>R.DIFFICULTY[settings.difficulty]||R.DIFFICULTY.normal;
export const best=()=>G.best[settings.map]||{wave:0,kills:0};
export function loadSave(){try{const s=JSON.parse(localStorage.getItem(store)||'{}');for(const k in MAPS){const b=s.maps?.[k];if(b&&Number.isFinite(b.wave))G.best[k]={wave:Math.max(0,Math.floor(b.wave)),kills:Math.max(0,Math.floor(+b.kills||0))};}for(const k in settings)if(s.settings&&typeof s.settings[k]===typeof settings[k])settings[k]=s.settings[k];if(!R.DIFFICULTY[settings.difficulty])settings.difficulty='normal';if(!MAPS[settings.map])settings.map='market';for(const t of TIPS)if(s.tips?.[t.id]===true)seen[t.id]=true;}catch{}}
/** What you look like, as chosen in the menu. */
export const look=()=>unpackLook(settings.body);
export function setLook(o){settings.body=packLook(o);save();hooks.look();}
/** Which hand holds the gun. Walking stays wherever it was. */
export function setHand(side){settings.hand=side;save();}
export function save(){try{localStorage.setItem(store,JSON.stringify({maps:G.best,settings,tips:seen}));}catch{}}

const say=(t,s='')=>hooks.message(t,s);
export function pay(n,pos){if(G.points<n){sfx('no',pos);kickSign(pos,2);say('You need '+(n-G.points)+' more scrap');return false;}G.points-=n;sfx('buy',pos);kickSign(pos,1);hooks.changed();return true;}
export function earn(n){const k=n*(1+.25*(G.ups.scav||0));G.change=(G.change||0)+k;const whole=Math.floor(G.change+1e-6);G.change-=whole;G.points+=whole;hooks.changed();}
export function heal(n){G.hp=Math.min(G.maxHp,G.hp+n);hooks.changed();}
export const weapon=()=>G.slots[G.cur];
export const wstats=w=>R.stats(w,G.ups);

// ---------- places ----------
/** Builds the chosen place if it is not the one already standing. */
export function openMap(){if(mapId()===settings.map)return false;clearZombies();for(const b of [...bodies])removeBody(b);buildLevel(G.scene,settings.map);items.length=0;
 setupGear(G,{items,weapon,wstats,damage,blast,take});for(const w of windows)if(!w.gate)items.push({type:'window',w,pos:V(w.x+w.nx*.25,1.45,w.z+w.nz*.25),n:V(w.nx,0,w.nz),r:.5,label(){return w.planks<w.max&&!(w.busy&&w.busy.state==='climb')?'Hold to board up':null;}});
 G.player.x=spots.start.x;G.player.z=spots.start.z;resetGear();lightSigns();flow(G.player.x,G.player.z);return true;}
function spawnProps(){for(const b of [...bodies])removeBody(b);for(const [x,y,z,k] of spots.loose){const mat=lit('uni');sampleLight(x,z,mat.userData.bake.value);const b=addBody(buildProp(k,mat,x),V(x,y,z),V(),{r:k===2?.085:.045,life:Infinity,spin:0,kind:'prop'});b.mat=mat;b.glass=k<2;b.heavy=k===2?1:.5;b.sleep=true;b.onHit=propHit;b.onMove=throwHit;}}
function propHit(b,v){if(b.glass&&v>4){sfx('smash',b.p);spray(b.p,UP,12,0xb8c8b8,2.4,.016);removeBody(b);}else sfx(b.glass?'clink':'thud',b.p,v*.5);}
function throwHit(b,sp){if(sp<3.2||b.cool>G.time)return;for(const z of zombies){if(z.dead)continue;const t=touch(b.p,b.r,z);if(!t)continue;b.cool=G.time+.4;const dir=b.v.clone().normalize();damage(z,(b.heavy===1?110:45)*Math.min(1.5,sp/8),t.at,dir,sp*(b.heavy===1?.6:.35),t.zone,{melee:true,stun:.5});sfx('whack',b.p,.8);if(b.glass){b.v.multiplyScalar(.1);propHit(b,9);}else b.v.reflect(dir).multiplyScalar(-.25);return;}}

/** Gives a weapon. Returns the slot it landed in. */
export function giveWeapon(w,slot){const long=R.WEAPONS[w.id].long;if(slot===undefined){slot=G.slots.findIndex(s=>!s);if(slot<0)slot=G.cur;}G.slots[slot]=w;G.cur=slot;hooks.weaponTaken(slot,long);hooks.changed();return slot;}
/** Uses a world item. opts.slot picks which gun is replaced. Returns what happened, or false. */
export function use(it,opts={}){
 if(G.over||!it.label())return false;const p=it.pos;
 if(it.type==='gun'){if(!pay(R.WEAPONS[it.id].cost,p))return false;const id=it.id;sold(it);giveWeapon(R.newWeapon(id,G.ups),opts.slot);return 'weapon';}
 if(it.type==='melee'){if(!pay(R.MELEE[it.id].cost,p))return false;G.melee=it.id;sold(it);hooks.changed();return 'melee';}
 if(it.type==='ammo'){const w=weapon();if(!pay(R.WEAPONS[w.id].ammo,p))return false;w.res=wstats(w).res;if(!w.mag&&!G.vr)R.load(w,Infinity,G.ups);sfx('magIn',p);hooks.changed();return 'ammo';}
 if(it.type==='nade'){if(!pay(R.NADE_COST,p))return false;G.nades++;hooks.changed();return 'nade';}
 if(it.type==='can'){if(!pay(R.SOUP.cost,p))return false;if(!opts.hold)eat();return 'can';}
 if(it.type==='bell'){ringBell();G.rest=Math.min(G.rest,2.5);return 'bell';}
 if(it.type==='pad'){const T=R.TRAPS[it.pad.type];if(!pay(it.pad.built?Math.ceil(T.cost/2):T.cost,p))return false;build(it.pad);return 'trap';}
 if(it.type==='window')return plank(it.w);
 return false;
}
export function eat(){sfx('gulp');heal(R.SOUP.heal);say('Hot soup','Healed '+R.SOUP.heal);}
function take(l){if(l.kind==='scrap'){earn(l.n);sfx('scrap',l.p);return;}sfx('part',l.p);if(l.kind==='food'){heal(20);say('Cold soup','Healed 20');}else if(l.kind==='nade'){G.nades=Math.min(R.MAX_NADES,G.nades+1);say('Grenade');}else{const w=weapon()||G.slots.find(Boolean);if(w){const s=wstats(w);w.res=Math.min(s.res,w.res+s.mag);}say('Ammo');}hooks.changed();}
export function plank(w,free){if(w.planks>=w.max)return false;const m=w.meshes[w.planks];w.planks++;w.tough=G.ups.boards||0;m.visible=true;m.position.copy(m.userData.home);m.userData.pop=free?0:.25;sfx('wood',m.position);if(!free)G.run.planks++;spray(m.position,V(w.nx,0,w.nz),4,0xd9a05b,1.2,.012);return true;}
function tearPlank(w,z){if(w.tough>0){w.tough--;sfx('wood',w.meshes[w.planks-1].position);return;}w.tough=G.ups.boards||0;w.planks--;const m=w.meshes[w.planks];m.visible=false;sfx('crack',m.position);const c=m.clone();c.visible=true;spray(m.position,V(w.nx,0,w.nz),7,0xb8763f,2,.016);addBody(c,m.position,V(w.nx*(1+Math.random()),1.2,w.nz*(1+Math.random())),{r:.06,life:6,spin:7,onHit:(b,v)=>sfx('thud',b.p,v*.5)});z.ov[7].set(w.nx,0,w.nz).multiplyScalar(-2);}

// ---------- upgrades ----------
export function choose(i){const id=G.offer?.[i];if(!id)return false;G.offer=null;G.ups[id]=(G.ups[id]||0)+1;const u=R.UPGRADES[id];if(id==='tough'){G.maxHp+=25;heal(25);}if(id==='bombs')G.nades=Math.min(R.MAX_NADES,G.nades+1);sfx('upgrade');say(u.name,u.text);hooks.offer(null,i);hooks.changed();return true;}
/** Loose Wire: finishing a reload shocks whatever is close. */
export function reloaded(){const k=G.ups.shock;if(!k)return;const c=G.head.clone().setY(1.1);let n=0;for(const z of [...zombies]){if(z.dead||z.state!=='in')continue;const dx=z.x-c.x,dz=z.z-c.z,d=Math.hypot(dx,dz)||1;if(d>2.4+k*.6)continue;n++;const dir=V(dx/d,.2,dz/d),at=z.j[1].clone();for(let i=0;i<5;i++)spray(c.clone().lerp(at,i/5),UP,1,0xe8c890,.7,.014,0,.2);damage(z,R.waveHealth(G.round)*.3*k,at,dir,2.2,'body',{stun:1,quiet:true});}if(n){ring(c,0xc8843c,2.4+k*.6);sfx('zap',c);}}

// ---------- damage ----------
export function damage(z,dmg,at,dir,force,zone,{melee=false,stun=0,sever=false,quiet=false,trap=false}={}){
 if(z.dead)return;const r=hurt(z,dmg,at,dir,force,zone,{stun,sever,onMask(){sfx('roar',z.j[0]);say('The mask is off');},onPlate(){sfx('crash',at);}});
 if(r.armor){sfx('clink',at,6);spray(at,dir.clone().negate(),5,0xffd68a,2.4,.012,1,.3);}else if(!quiet)sfx(zone==='head'&&r.killed?'pop':'hit',at);if(r.killed&&Math.random()<.6)sfx('groan',z.j[0],.8,z.kind,true);
 if(!r.killed){if(!trap)hooks.hit(z,r.armor?'armor':zone);return;}
 G.kills++;if(r.head)G.heads++;if(melee)G.run.by[G.melee||'fists']=(G.run.by[G.melee||'fists']||0)+1;if(G.ups.eat)G.hp=Math.min(G.maxHp,G.hp+G.ups.eat);hooks.kill(z,r);if(z.win.busy===z)z.win.busy=null;fallen(z);
}
const bursts=[],globs=[];let lootGap=9;
function fallen(z){const T=R.TYPES[z.kind],p=V(z.x,z.y+.8,z.z),inside=z.state==='in'||z.state==='climb';if(z.state==='climb'||z.state==='tear'){p.x=z.win.x+z.win.nx*.8;p.z=z.win.z+z.win.nz*.8;}else if(!inside){p.x=z.win.x+z.win.nx*.8;p.z=z.win.z+z.win.nz*.8;}
 const n=T.scrap,bits=Math.min(5,Math.ceil(n/5));for(let i=0;i<bits;i++)dropLoot('scrap',p,Math.floor(n/bits)+(i<n%bits?1:0));
 if(z.kind==='mascot'){G.slowT=.7;sfx('roar',z.j[0]);say('The show is over','It was carrying plenty');dropLoot('food',p);dropLoot('ammo',p);dropLoot('nade',p);}
 else if(--lootGap<=0&&Math.random()<.35){lootGap=9;const k=Math.random();dropLoot(k<.5?'ammo':k<.82?'food':'nade',p);}
 if(z.kind==='bloater')bursts.push({z,t:.13});
 if(G.toSpawn<=0&&G.round>0&&!zombies.some(q=>!q.dead))G.slowT=Math.max(G.slowT||0,.45);}
function burst(z){const p=z.j[3].clone();z.gone.head=z.gone.armL=z.gone.armR=true;z.fat=1;sfx('burst',p);blast(p,2.5,R.waveHealth(G.round)*1.1,0xa0924a,false);spray(p,UP,26,0x8a8a5c,3.4,.045,.35,1.1);if(Math.hypot(p.x-G.head.x,p.z-G.head.z)<2.2)takeHit(22,z);}
/** A spitter's shot. It arcs, so you can step out of the way or knock it aside. */
function spit(z){const m=z.j[0].clone().add(V(Math.sin(z.yaw)*.2,-.05,Math.cos(z.yaw)*.2)),t=G.head.clone().add(V(0,-.22,0)),d=m.distanceTo(t),T=Math.max(.35,d/8.5),mat=lit('uni');mat.userData.bake.value.setRGB(.75,.7,.5);const g=buildGlob(mat);g.position.copy(m);group().add(g);globs.push({g,p:g.position,v:V((t.x-m.x)/T,(t.y-m.y)/T+2.6*T,(t.z-m.z)/T),t:0});sfx('spit',m);}
function runGlobs(dt){for(let i=globs.length-1;i>=0;i--){const b=globs[i];b.t+=dt;b.v.y-=5.2*dt;const from=b.p.clone();b.p.addScaledVector(b.v,dt);b.g.rotation.x+=dt*9;let end=b.t>4||b.p.y<.05;const s=b.v.length(),d=b.v.clone().divideScalar(s);if(raySolids(from,d,s*dt+.05)<s*dt+.04)end=true;
  const h=G.head,near=Math.hypot(b.p.x-h.x,b.p.z-h.z);if(!end&&near<1&&hooks.block(null,b.p)){sfx('block',b.p);end=true;}else if(!end&&near<.33&&b.p.y<h.y+.16&&b.p.y>h.y-.95){takeHit(R.TYPES.spitter.hurt,{x:b.p.x-b.v.x,z:b.p.z-b.v.z});end=true;}
  if(end){spray(b.p,UP,10,0x9a9a5c,2,.022);sfx('splat',b.p);group().remove(b.g);globs.splice(i,1);}}}
/** A screamer's howl puts everything near it in a hurry. */
function scream(z){sfx('scream',z.j[0]);ring(z.j[0].clone(),0x9a9484,4.5);hooks.blast?.(z.j[0],1);for(const q of zombies)if(!q.dead&&q!==z&&Math.hypot(q.x-z.x,q.z-z.z)<10)q.fast=5;}

/** One trigger pull. o is where the shot starts, d is its direction. */
export function fire(w,o,d,{aim=1,muzzleAt=null,right=null,ejectAt=null}={}){
 const s=wstats(w);w.mag--;w.cool=60/s.rpm;const was=G.kills;G.run.shots++;if(s.pump)w.needsPump=true;const m=muzzleAt||o;sfx('shot',m,w.id);muzzle(m,s.nails?.45:w.id==='blaster'?1.2:1,0xffb35a);if(ejectAt&&!s.pump&&w.id!=='revolver'&&w.id!=='blaster'&&!s.brk&&!s.nails)eject(ejectAt,right||V(1,0,0),false);
 let any=false;const R0=V().crossVectors(d,UP).normalize(),U0=V().crossVectors(R0,d),eye=1+.35*(G.ups.head||0);
 for(let i=0;i<s.pellets;i++){const a=Math.random()*Math.PI*2,k=Math.sqrt(Math.random())*s.spread*aim,dir=d.clone().addScaledVector(R0,Math.cos(a)*k).addScaledVector(U0,Math.sin(a)*k).normalize();
  const wall=wallHit(o,dir,60),fuel=rayBarrel(o,dir,wall.t),far=fuel?fuel.t:wall.t,skip=new Set();let left=s.pierce||0,end=far,hit;
  while((hit=rayZombies(o,dir,far,skip))){any=true;skip.add(hit.z);const fall=s.falloff?Math.max(.25,1-hit.t/s.falloff):1,mult=hit.zone==='head'?2.5*eye:hit.zone==='body'?1:.7;
   if(!s.splash)damage(hit.z,s.dmg*mult*fall,hit.p,dir,(s.pellets>1?1.7*fall:Math.min(6,1.2+s.dmg/45)),hit.zone,{sever:s.pellets>1||s.dmg>180});
   if(left--<=0||s.splash||hit.z.plate>0&&hit.zone==='body'){end=hit.t;break;}}
  const at=o.clone().addScaledVector(dir,end);if(s.pellets===1||i<4)tracer(m,at,0xffd68a);
  if(fuel&&end===far){any=true;popBarrel(fuel.p);}
  else if(s.splash)blast(at,s.splash,s.dmg,0xe0a860,false);else if(end===wall.t&&wall.t<60){decal(wall.p,wall.n);spray(wall.p,wall.n,i<3?4:2,0xcfc6b6,1.8,.012);if(i<2)sfx('wall',wall.p);}
  if(s.nails&&end===wall.t)nailUp(o,dir,wall.t);
 }
 if(any)G.run.hits++;if(G.kills>was)G.run.by[w.id]=(G.run.by[w.id]||0)+G.kills-was;return any;
}
/** Nails that fly through a broken window put a board back. */
function nailUp(o,d,max){for(const w of windows){if(w.planks>=w.max||w.busy?.state==='climb')continue;const k=d.x*w.nx+d.z*w.nz;if(k>-.15)continue;const t=((w.x+w.nx*.17-o.x)*w.nx+(w.z+w.nz*.17-o.z)*w.nz)/k;if(t<0||t>max+.5||t>9)continue;const x=o.x+d.x*t-w.x,y=o.y+d.y*t,z=o.z+d.z*t-w.z;if(Math.abs(x*w.tx+z*w.tz)>.98||y<.75||y>2.3)continue;w.nails=(w.nails||0)+1;if(w.nails>=6){w.nails=0;plank(w);}return;}}
export function blast(p,r,dmg,color=0xffa040,big=true){ring(p,color,r);sfx(big?'boom':'zap',p);spray(p,V(0,1,0),big?36:16,color,6,.035,1,.7);if(big)decal(V(p.x,0,p.z),UP,'hole');
 for(const z of [...zombies]){const c=z.j[3],d=Math.hypot(c.x-p.x,(c.y+.2-p.y)*.6,c.z-p.z);if(d>r+.3)continue;const k=Math.max(.25,1-d/(r+.3)),dir=c.clone().sub(p).setY(0).normalize();dir.y=.55;dir.normalize();if(z.dead){shoveCorpse(z,p,dir,9*k,r);continue;}damage(z,dmg*k,z.j[3].clone().lerp(z.j[1],.5),dir,big?7*k+2:5,['body','legL','legR','armL','armR'][Math.floor(Math.random()*5)],{stun:.6,sever:true,quiet:true});}
 for(const b of bodies){const d=b.p.distanceTo(p);if(d<r&&!b.held){b.sleep=false;b.v.add(b.p.clone().sub(p).normalize().multiplyScalar(5*(1-d/r))).y+=2;}}
 if(big){for(const q of pads)if(q.type==='barrel'&&q.built&&Math.hypot(q.x-p.x,q.z-p.z)<r)popBarrel(q);const d=p.distanceTo(G.head);if(d<r*.6)takeHit(34*(1-d/r),{x:p.x,z:p.z});}
 hooks.blast?.(p,r);
}
export function throwGrenade(p,v){const mat=lit('uni');mat.userData.bake.value.setRGB(.8,.8,.8);addBody(buildGrenade(mat),p,v,{r:.04,life:2.3,spin:9,kind:'nade',onHit:(b,h)=>sfx('clink',b.p,h*.6)}).onEnd=b=>blast(b.p.clone().add(V(0,.2,0)),4,220+R.waveHealth(G.round||1)*1.1);sfx('pin',p);}

export function strike(z){// a zombie's swing lands
 if(G.over)return;const from=z.j[7].clone().add(z.j[8]).multiplyScalar(.5),b=hooks.block(z,from);if(b){sfx('block',from);const d=V(z.x-G.player.x,0,z.z-G.player.z).normalize(),k=z.heavy?.4:1;z.kx+=d.x*2.6*k;z.kz+=d.z*2.6*k;z.stun=Math.max(z.stun,.45*k);z.atk=-1;for(const i of [0,1,2,7,8])z.ov[i].addScaledVector(d,2.5*k);if(z.heavy)takeHit(R.TYPES[z.kind].hurt*.35,z);return;}
 takeHit(R.TYPES[z.kind].hurt,z);}
export function takeHit(n,z){if(G.over||G.safe>0)return;n*=diff().hurt*(1+Math.min(.8,Math.max(0,G.round-8)*.04));G.hp-=n;G.lastHurt=0;sfx('hurt');hooks.hurt(n,z);hooks.changed();
 if(G.hp<=0){if(G.ups.second){delete G.ups.second;G.hp=G.maxHp*.6;G.safe=2.5;blast(G.head.clone().setY(1.2),4.5,R.waveHealth(G.round),0xd8c8a0,false);say('Second Wind','You got back up');hooks.changed();return;}
  G.hp=0;G.over=true;G.offer=null;sfx('down');bank();hooks.over();}}
function bank(){const r=G.run;if(!r||r.banked||!G.round)return;r.banked=true;const b=best();r.record=G.round>b.wave;G.best[r.map]={wave:Math.max(b.wave,G.round),kills:Math.max(b.kills,G.kills)};save();}
export const bankRun=bank;
const plural=(n,w)=>n.toLocaleString('en-US')+' '+w+(n===1?'':'s');
/** The lines shown when a run ends. */
export function report(){const r=G.run,top=Object.entries(r.by).sort((a,b)=>b[1]-a[1])[0],acc=r.shots?Math.round(r.hits/r.shots*100):0,name=top?(R.WEAPONS[top[0]]||R.MELEE[top[0]])?.name||'Fists':'–';return {lead:'You reached wave '+G.round+(r.record?' · new best':''),rows:[['Zombies',G.kills.toLocaleString('en-US')],['Headshots',String(G.heads)],['Accuracy',acc+'%'],['Favorite',name],['Boards nailed',String(r.planks)],['Time',R.clock(r.time)]],line:plural(G.kills,'zombie')+' · '+plural(G.heads,'headshot')+' · '+acc+'% accuracy',best:'Best here: wave '+best().wave};}

// ---------- waves ----------
export function newGame({vr=false}={}){
 G.lesson?.stop();bank();openMap();clearZombies();bursts.length=0;for(const b of globs)group().remove(b.g);globs.length=0;spawnProps();
 Object.assign(G,{mode:'play',paused:false,vr,hp:100,maxHp:100,lastHurt:9,points:R.START_SCRAP,change:0,round:0,phase:'break',toSpawn:0,rest:R.FIRST_BREAK,kills:0,heads:0,ups:{},offer:null,slots:[R.newWeapon('pistol'),null],cur:0,melee:null,nades:1,mod:'',bossDue:false,over:false,safe:0,slowT:0,waiting:vr,run:{shots:0,hits:0,planks:0,by:{},time:0,map:settings.map}});
 G.player.x=spots.start.x;G.player.z=spots.start.z;for(const w of windows){w.planks=w.max;w.tough=0;w.nails=0;for(const m of w.meshes){m.visible=true;m.position.copy(m.userData.home);}}
 lootGap=7;tipT=5;resetGear();rebuildGrid();lightSigns();flow(G.player.x,G.player.z);hooks.offer(null);hooks.changed();
}
function startWave(){if(G.offer)choose(0);G.round++;G.phase='wave';G.mod=R.modFor(G.round);G.toSpawn=Math.round(R.waveCount(G.round)*diff().count);G.spawnT=1;G.bossDue=R.isBoss(G.round);sfx('wave');hooks.roundStart(G.round);hooks.changed();flick=1.4;
 const fresh=R.newcomers(G.round);if(G.mod)say(R.MODS[G.mod].name,R.MODS[G.mod].text);else if(G.bossDue)say('Something big is out there');else if(fresh.length)say('New tonight',R.TYPES[fresh[0]].note);}
function endWave(){G.phase='break';G.mod='';G.rest=R.BREAK;heal(12);if(G.ups.bombs)G.nades=Math.min(R.MAX_NADES,G.nades+G.ups.bombs);earn(6+G.round*2);sfx('clear');restock();G.offer=R.offer(G.ups);hooks.offer(G.offer);hooks.changed();}
let flick=0,flowT=0;const api={player:G.player,head:G.head,strike,tearPlank,spit,scream,groan:z=>sfx('groan',z.j[0],1,z.kind),windup:z=>sfx('attack',z.j[0],z.kind),freeze:false,roar(z){sfx('roar',z.j[0]);hooks.blast?.(z.j[0].clone().setY(0),1);},leap(z){sfx('hiss',z.j[0]);},crash(z){sfx('crash',z.j[1]);spray(z.j[1],UP,18,0xb0a48c,3,.03);hooks.blast?.(z.j[1],1);}};
function spawnOne(force){const list=windows.filter(w=>reachable(w.x+w.nx,w.z+w.nz)).map(w=>({w,d:Math.hypot(w.x-G.player.x,w.z-G.player.z)+Math.random()*12+(w.busy?3:0)})).sort((a,b)=>a.d-b.d);if(!list.length)return false;const w=list[Math.floor(Math.random()*Math.min(4,list.length))].w,kind=force||R.pickType(G.round,Math.random(),G.mod),T=R.TYPES[kind],D=diff(),z=spawn(w,{kind,hp:R.waveHealth(G.round)*T.hp*D.hp,speed:(T.speed[0]+Math.random()*(T.speed[1]-T.speed[0])+Math.min(.5,G.round*.02))*D.speed});if(z&&kind==='mascot'){sfx('roar',z.j[0].set(z.x,1.8,z.z));say('The mascot is here','Make it charge, then step aside');}return !!z;}
// short lessons, each given once, when it first matters
const close=w=>Math.hypot(w.x-G.player.x,w.z-G.player.z)<5;
const TIPS=[{id:'bench',ok:()=>G.round===0,t:'Get ready',vr:'The workbench is open. A bat costs 30 scrap',flat:'The workbench is open. A bat costs 30 scrap'},{id:'board',ok:()=>windows.some(w=>!w.gate&&w.planks<4&&close(w)),t:'Nail the boards back up',vr:'Take a plank from the pile and press it on the window',flat:'Stand at a window and hold the use button'},{id:'scrap',ok:()=>G.kills>2,t:'They drop scrap',vr:'Walk over it before it is gone',flat:'Walk over it before it is gone'},{id:'trap',ok:()=>G.round>0&&G.points>=25&&G.phase==='wave',t:'Build traps any time',vr:'Grab a marker sign on the floor',flat:'Stand at a marker sign and press use'},{id:'hp',ok:()=>G.hp<G.maxHp*.5,t:'You do not heal on your own',vr:'Buy soup at the workbench and drink it',flat:'Buy soup at the workbench'},{id:'dry',ok:()=>G.slots.every(w=>!w||!w.mag&&!w.res),t:'Out of ammo',vr:'Hit them with the gun until the wave ends',flat:'Shove them back until the wave ends'}];let tipT=5;
function tips(dt){tipT-=dt;if(tipT>0||G.safe>0)return;tipT=1;for(const t of TIPS)if(!seen[t.id]&&t.ok()){seen[t.id]=true;tipT=8;say(t.t,G.vr?t.vr:t.flat);save();return;}}
export const left=()=>G.toSpawn+zombies.filter(z=>!z.dead).length;
/** One line on where the night stands. */
export const status=()=>G.phase==='break'?(G.waiting?'':G.rest>0?'Next wave in '+R.clock(G.rest):''):left()<=6?left()+(left()===1?' left':' left'):'';
let tagKey='';
export function update(dt){
 G.time+=dt;
 if(!G.paused&&!G.over){
  G.run.time+=dt;if(G.lesson)G.lesson.tick(dt);else if(!G.waiting)tips(dt);for(let i=bursts.length-1;i>=0;i--)if((bursts[i].t-=dt)<=0)burst(bursts.splice(i,1)[0].z);runGlobs(dt);
  if(!G.waiting&&!G.lesson){
   if(G.phase==='break'){const was=Math.ceil(G.rest);G.rest-=dt;if(G.rest<=3&&Math.ceil(G.rest)<was&&G.rest>0)sfx('tick');if(G.rest<=0)startWave();}
   else{const alive=zombies.filter(z=>!z.dead).length;if(G.bossDue&&G.toSpawn<R.waveCount(G.round)*.6&&spawnOne('mascot'))G.bossDue=false;
    if(G.toSpawn>0){G.spawnT-=dt;if(G.spawnT<=0&&alive<R.MAX_ALIVE){G.spawnT=R.spawnDelay(G.round)*(G.mod==='stampede'?.7:1)*(.6+Math.random()*.8);if(spawnOne())G.toSpawn--;}}else if(!alive&&!G.bossDue&&!bursts.length)endWave();}}
  G.lastHurt+=dt;G.safe=Math.max(0,(G.safe||0)-dt);for(const w of G.slots)if(w)w.cool=Math.max(0,w.cool-dt);
  flowT-=dt;if(flowT<=0){flowT=.25;flow(G.player.x,G.player.z);}
 }
 if(!G.paused){api.freeze=G.over;updateZombies(dt,api);}
 const tk=weapon()?.id;if(tk!==tagKey){tagKey=tk;ammoTag();}
 updateGear(dt);for(const w of windows)for(const m of w.meshes)if(m.userData.pop>0){m.userData.pop-=dt;const k=Math.max(0,m.userData.pop);m.position.copy(m.userData.home).addScaledVector(V(w.nx,0,w.nz),k*.9);}
 updateFires(G.time);swingSigns(Math.min(dt,.03));flick=Math.max(0,flick-dt);if(!flick&&Math.random()<dt*.05)flick=.25;shared.uFlick.value=flick>0&&Math.random()<.35?.45+Math.random()*.4:1;
}
