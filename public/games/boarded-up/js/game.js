// The rules of the night: waves, scrap, weapons and damage. VR and flat play both call into this.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {packLook,unpackLook} from './person.js';
import {windows,buildLevel,mapId,group,spots,sign,sampleLight,rebuildGrid,flow,reachable,raySolids,lit,grim,pushOut,lightSigns,updateFires,kickSign,swingSigns,shared} from './level.js';
import {MAPS} from './maps.js';
import {zombies,spawn,hurt,shielded,rayZombies,touch,updateZombies,clearZombies,shoveCorpse,describe} from './zombies.js';
import {spray,tracer,decal,muzzle,ring,addBody,removeBody,bodies,eject,wallHit} from './fx.js';
import {buildGrenade,buildProp,buildGlob} from './guns.js';
import {setupGear,resetGear,restock,updateGear,build,popBarrel,rayBarrel,dropLoot,drawBoards,ammoTag,ringBell,pads} from './gear.js';
import {sfx} from './audio.js';
import {net} from './net.js';
import {crew,targets,halted,ring as ringReady,resetReady,restarted} from './coop.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
export const G={scene:null,mode:'menu',paused:true,vr:false,player:{x:0,z:0},head:V(0,1.65,0),hp:100,maxHp:100,lastHurt:9,points:0,round:0,phase:'break',rest:0,toSpawn:0,spawnT:0,kills:0,heads:0,slots:[null,null],cur:0,melee:null,nades:1,mod:'',over:false,time:0,pack:[],packs:0,armory:{},bosses:[],best:{},waiting:false,run:null,lesson:null,down:false,level:'',crew:1,cut:0};
/** The view layer (VR or flat) fills these in. */
export const hooks={shot(){},hurt(){},block(){return null;},message(){},changed(){},over(){},kill(){},weaponTaken(){},roundStart(){},lesson(){},lessonDone(){},look(){},packOpen(){return false;},down(){},pose(){return null;},facing(){return {x:0,z:-1};}};
export const heldMat=lit('uni');
export const items=[];// things in the world you can use
const store='boarded-up-save-v1',seen={};
export const settings={turn:'snap',hand:'right',move:'left',vignette:true,reload:'easy',grip:'hold',volume:.8,look:1,autofire:true,gunAngle:0,quality:'auto',music:true,difficulty:'normal',map:'market',body:'',nick:''};
export const diff=()=>R.DIFFICULTY[net.guest&&G.level||settings.difficulty]||R.DIFFICULTY.normal;
export const best=()=>G.best[settings.map]||{wave:0,kills:0};
export function loadSave(){try{const s=JSON.parse(localStorage.getItem(store)||'{}');for(const k in MAPS){const b=s.maps?.[k];if(b&&Number.isFinite(b.wave))G.best[k]={wave:Math.max(0,Math.floor(b.wave)),kills:Math.max(0,Math.floor(+b.kills||0))};}for(const k in settings)if(s.settings&&typeof s.settings[k]===typeof settings[k])settings[k]=s.settings[k];if(!R.DIFFICULTY[settings.difficulty])settings.difficulty='normal';if(!MAPS[settings.map])settings.map='market';for(const t of TIPS)if(s.tips?.[t.id]===true)seen[t.id]=true;}catch{}}
/** What you look like, as chosen in the menu. */
export const look=()=>unpackLook(settings.body);
export const lookCode=()=>packLook(look());
export function setLook(o){settings.body=packLook(o);save();hooks.look();}
/** Which hand holds the gun. Walking stays wherever it was. */
export function setHand(side){settings.hand=side;save();}
export function save(){try{localStorage.setItem(store,JSON.stringify({maps:G.best,settings,tips:seen}));}catch{}}

const say=(t,s='')=>hooks.message(t,s);
export function pay(n,pos){if(G.points<n){sfx('no',pos);kickSign(pos,2);say('You need '+(n-G.points)+' more scrap');return false;}G.points-=n;sfx('buy',pos);kickSign(pos,1);hooks.changed();return true;}
export function earn(n){G.points+=n;hooks.changed();}
export function heal(n){G.hp=Math.min(G.maxHp,G.hp+n);hooks.changed();}
export const weapon=()=>G.slots[G.cur];
export const wstats=w=>R.stats(w);

// ---------- places ----------
/** Builds the chosen place if it is not the one already standing. */
export function openMap(){if(mapId()===settings.map)return false;clearZombies();for(const b of [...bodies])removeBody(b);buildLevel(G.scene,settings.map);items.length=0;
 setupGear(G,{items,weapon,wstats,damage,blast,take,crew,halted});for(const w of windows)if(!w.gate)items.push({type:'window',w,pos:V(w.x+w.nx*.25,1.45,w.z+w.nz*.25),n:V(w.nx,0,w.nz),r:.5,label(){return w.planks<w.max&&!(w.busy&&w.busy.state==='climb')?'Hold to board up':null;}});
 G.player.x=spots.start.x;G.player.z=spots.start.z;resetGear();lightSigns();flow(G.player.x,G.player.z);return true;}
function spawnProps(){for(const b of [...bodies])removeBody(b);for(const [x,y,z,k] of spots.loose){const mat=lit('uni');sampleLight(x,z,mat.userData.bake.value);const b=addBody(buildProp(k,mat,x),V(x,y,z),V(),{r:k===2?.085:.045,life:Infinity,spin:0,kind:'prop'});b.mat=mat;b.glass=k<2;b.heavy=k===2?1:.5;b.sleep=true;b.onHit=propHit;b.onMove=throwHit;}}
function propHit(b,v){if(b.glass&&v>4){sfx('smash',b.p);spray(b.p,UP,12,0xb8c8b8,2.4,.016);removeBody(b);}else sfx(b.glass?'clink':'thud',b.p,v*.5);}
function throwHit(b,sp){if(sp<3.2||b.cool>G.time)return;for(const z of zombies){if(z.dead)continue;const t=touch(b.p,b.r,z);if(!t)continue;b.cool=G.time+.4;const dir=b.v.clone().normalize();damage(z,(b.heavy===1?110:45)*Math.min(1.5,sp/8),t.at,dir,sp*(b.heavy===1?.6:.35),t.zone,{melee:true,stun:.5});sfx('whack',b.p,.8);if(b.glass){b.v.multiplyScalar(.1);propHit(b,9);}else b.v.reflect(dir).multiplyScalar(-.25);return;}}

/** Gives a weapon. Returns the slot it landed in. */
export function giveWeapon(w,slot){const long=R.WEAPONS[w.id].long;if(slot===undefined){slot=G.slots.findIndex(s=>!s);if(slot<0)slot=G.cur;}const old=G.slots[slot];G.slots[slot]=w;G.cur=slot;if(old)putBy({kind:'gun',w:old});hooks.weaponTaken(slot,long);hooks.changed();return slot;}
/** Uses a world item. opts.slot picks which gun is replaced. Returns what happened, or false. */
export function use(it,opts={}){
 if(G.over||!it.label())return false;const p=it.pos;
 if(it.type==='gun'){const id=it.id;let a=G.armory[id];if(!a){if(!pay(R.WEAPONS[id].cost,p))return false;a=G.armory[id]={w:R.newWeapon(id)};say(R.WEAPONS[id].name+' is yours','It stays free on its board from now on');}else sfx('grab',p);a.home=false;giveWeapon(a.w,opts.slot);drawBoards();return 'weapon';}
 if(it.type==='melee'){const id=it.id;let a=G.armory[id];if(!a){if(!pay(R.MELEE[id].cost,p))return false;a=G.armory[id]={};}else sfx('grab',p);a.home=false;wield(id);return 'melee';}
 if(it.type==='ammo'){const w=weapon();if(!pay(R.WEAPONS[w.id].ammo,p))return false;w.res=wstats(w).res;if(!w.mag&&!G.vr)R.load(w,Infinity);sfx('magIn',p);hooks.changed();return 'ammo';}
 if(it.type==='nade'){if(!pay(R.NADE_COST,p))return false;G.nades++;hooks.changed();return 'nade';}
 if(it.type==='can'){if(!pay(R.SOUP.cost,p))return false;if(!opts.hold){if(G.hp<G.maxHp)eat();else stow({kind:'soup',heal:R.SOUP.heal});}return 'can';}
 if(it.type==='bell'){if(net.on)ringReady();else{ringBell();G.rest=Math.min(G.rest,2.5);}return 'bell';}
 if(it.type==='pad'){const T=R.TRAPS[it.pad.type],cost=it.pad.built?Math.ceil(T.cost/2):T.cost;if(!pay(cost,p))return false;if(net.guest)net.ask('bld',pads.indexOf(it.pad),cost);else build(it.pad);return 'trap';}
 if(it.type==='window')return plank(it.w);
 return false;
}
export function eat(n=R.SOUP.heal){sfx('gulp');heal(n);say('Soup','Healed '+n);}

// ---------- what you carry ----------
/** Puts something in your pack if it fits. */
export function stow(i){if(!R.fits(G.pack,i))return false;G.pack.push(i);G.pack.sort((a,b)=>R.room(b)-R.room(a));sfx('pack');hooks.changed();return true;}
/** Hangs a gun or club back on its own board, where it waits for you. */
export function hangUp(i){const id=i.kind==='gun'?i.w.id:i.id;G.armory[id].home=true;if(i.w){i.w.magIn=true;i.w.open=i.w.needsPump=false;}sfx('wood');drawBoards();hooks.changed();return id;}
/** Into the pack if there is room, otherwise back to its board. */
function putBy(i){if(!stow(i)){const id=hangUp(i);say('Your pack is full',(R.WEAPONS[id]||R.MELEE[id]).name+' went back to its board');}}
function wield(id){const old=G.melee;G.melee=id;if(old)putBy({kind:'melee',id:old});drawBoards();hooks.changed();}
/** Takes something out of the pack: a gun or club to your hands, soup to your mouth. */
export function unpack(n,slot){const i=G.pack[n];if(!i||i.kind==='soup'&&slot===undefined&&G.hp>=G.maxHp)return false;G.pack.splice(n,1);if(i.kind==='gun')giveWeapon(i.w,slot);else if(i.kind==='melee')wield(i.id);else if(slot===undefined)eat(i.heal);hooks.changed();return i;}
/** Puts a gun you have in hand or holster into the pack. */
export function packGun(slot){const w=G.slots[slot];if(!w||!stow({kind:'gun',w})){sfx('no');return false;}G.slots[slot]=null;if(!weapon())G.cur=G.slots[1-slot]?1-slot:slot;hooks.changed();return true;}
export function packMelee(){if(!G.melee||!stow({kind:'melee',id:G.melee})){sfx('no');return false;}G.melee=null;hooks.changed();return true;}
export function hangSlot(slot){const w=G.slots[slot];if(!w)return;G.slots[slot]=null;if(!weapon())G.cur=G.slots[1-slot]?1-slot:slot;hangUp({kind:'gun',w});}
export function hangPacked(n){const i=G.pack[n];if(!i||i.kind==='soup')return;G.pack.splice(n,1);hangUp(i);}
export function drinkSoup(){const n=G.pack.findIndex(i=>i.kind==='soup');if(n<0)return say('No soup in your pack');if(G.hp>=G.maxHp)return say('You are not hurt');unpack(n);}
function take(l,mine=true){if(l.kind==='scrap'){G.cut+=l.n*R.scrapShare(net.on?G.crew:1);const n=Math.floor(G.cut+1e-6);G.cut-=n;if(n)earn(n);if(mine)sfx('scrap',l.p);return;}sfx('part',l.p);if(l.kind==='food'){if(G.hp<G.maxHp||!stow({kind:'soup',heal:20})){heal(20);say('Cold soup','Healed 20');}else say('Cold soup','It is in your pack');}else if(l.kind==='nade'){G.nades=Math.min(R.MAX_NADES,G.nades+1);say('Grenade');}else{const w=weapon()||G.slots.find(Boolean);if(w){const s=wstats(w);w.res=Math.min(s.res,w.res+s.mag);}say('Ammo');}hooks.changed();}
export function plank(w,free,theirs){if(w.planks>=w.max)return false;if(!free){net.ask('pl',windows.indexOf(w));net.cast('pls',windows.indexOf(w),w.planks+1);}const m=w.meshes[w.planks];w.planks++;m.visible=true;m.position.copy(m.userData.home);m.userData.pop=free?0:.25;sfx('wood',m.position);if(!free&&!theirs)G.run.planks++;spray(m.position,V(w.nx,0,w.nz),4,0xd9a05b,1.2,.012);return true;}
function tearPlank(w,z){w.planks--;net.cast('pls',windows.indexOf(w),w.planks);const m=w.meshes[w.planks];m.visible=false;sfx('crack',m.position);const c=m.clone();c.visible=true;spray(m.position,V(w.nx,0,w.nz),7,0xb8763f,2,.016);addBody(c,m.position,V(w.nx*(1+Math.random()),1.2,w.nz*(1+Math.random())),{r:.06,life:6,spin:7,onHit:(b,v)=>sfx('thud',b.p,v*.5)});z?.ov[7].set(w.nx,0,w.nz).multiplyScalar(-2);}

// ---------- damage ----------
const ZONES=['head','body','armL','armR','legL','legR'],xyz=v=>[Math.round(v.x*1000)/1000,Math.round(v.y*1000)/1000,Math.round(v.z*1000)/1000],bits=o=>(o.sever?1:0)|(o.melee?2:0)|(o.quiet?4:0);
/** Something you did hurt a zombie. A guest feels it at once, and the host says what it did. */
export function damage(z,dmg,at,dir,force,zone,o={}){
 if(z.dead)return;if(!net.guest)return strikeZombie(z,dmg,at,dir,force,zone,{...o,gun:o.gun||(o.melee?G.melee||'fists':'')},o.by??net.seat);
 const k=Math.min(6,force);for(const i of zone==='head'?[0]:[1,2])z.ov[i].addScaledVector(dir,k*.9);if(!o.quiet){spray(at,dir.clone().multiplyScalar(-1),4,0x9a917a,1.6,.02);sfx(z.plate>0&&(zone==='head'||zone==='body')?'clink':'hit',at);}
 net.ask('hit',z.id,Math.round(dmg),xyz(at),xyz(dir),Math.round(force*100)/100,zone,o.stun||0,bits(o),o.gun||(o.melee?G.melee||'fists':''));
}
/** The host settles a hit, whoever landed it, and tells everyone. */
function strikeZombie(z,dmg,at,dir,force,zone,o,by){if(z.dead)return;const shield=shielded(z,dir,zone),wind=z.wind>0;net.cast('h',z.id,Math.round(dmg*10)/10,xyz(at),xyz(dir),Math.round(force*100)/100,zone,o.stun||0,bits(o)|(shield?8:0)|(wind?16:0),o.gun||'',by);apply(z,dmg,at,dir,force,zone,{...o,shield,wind,mine:by===net.seat},by);}
function apply(z,dmg,at,dir,force,zone,{melee=false,stun=0,sever=false,quiet=false,shield,wind,gun='',mine=true}={},by=net.seat){
 if(z.dead)return;const r=hurt(z,dmg,at,dir,force,zone,{stun,sever,shield,wind,onMask(){sfx('roar',z.j[0]);say('The mask is off');},onPlate(){sfx('crash',at);},onDoor(){sfx('crash',at);sfx('roar',z.j[0]);say('The door is in pieces','Now it charges');},onFlinch(){sfx('hiss',z.j[0]);say('You shut it up');}});
 if(r.armor){sfx('clink',at,6);spray(at,dir.clone().negate(),5,0xffd68a,2.4,.012,1,.3);}else if(!quiet&&!(net.guest&&mine&&!r.killed))sfx(zone==='head'&&r.killed?'pop':'hit',at);if(r.killed&&Math.random()<.6)sfx('groan',z.j[0],.8,z.kind,true);
 if(!r.killed)return;
 if(mine){G.kills++;if(r.head)G.heads++;if(gun&&(gun==='fists'||Object.hasOwn(R.WEAPONS,gun)||Object.hasOwn(R.MELEE,gun)))G.run.by[gun]=(G.run.by[gun]||0)+1;hooks.kill(z,r);}if(z.win.busy===z)z.win.busy=null;if(!net.guest)fallen(z,by);else if(z.kind in R.BOSSES)bossDown(z);
}
const bursts=[],globs=[];let lootGap=9;const bossDown=z=>{sfx('roar',z.j[0]);sfx('clear');say(R.BOSSES[z.kind].name+' is down','It was carrying plenty');};
function fallen(z,by){const T=R.TYPES[z.kind],p=V(z.x,z.y+.8,z.z),inside=z.state==='in'||z.state==='climb';if(z.state==='climb'||z.state==='tear'){p.x=z.win.x+z.win.nx*.8;p.z=z.win.z+z.win.nz*.8;}else if(!inside){p.x=z.win.x+z.win.nx*.8;p.z=z.win.z+z.win.nz*.8;}
 const n=T.scrap,boss=z.kind in R.BOSSES,bits=Math.min(boss?12:5,Math.ceil(n/5));for(let i=0;i<bits;i++)dropLoot('scrap',p,Math.floor(n/bits)+(i<n%bits?1:0));
 if(boss){bossDown(z);for(const k of ['food','food','ammo','ammo','nade','nade'])dropLoot(k,p);}
 else if(--lootGap<=0&&Math.random()<.35){lootGap=7;const k=Math.random();dropLoot(k<.5?'ammo':k<.82?'food':'nade',p);}
 if(z.kind==='bloater')bursts.push({z,t:.13,by});}
function burst(z,by){net.cast('burst',z.id);const p=z.j[3].clone();z.gone.head=z.gone.armL=z.gone.armR=true;z.fat=1;sfx('burst',p);blast(p,2.5,R.waveHealth(G.round)*1.1,0xa0924a,false,{by});spray(p,UP,26,0x8a8a5c,3.4,.045,.35,1.1);if(Math.hypot(p.x-G.head.x,p.z-G.head.z)<2.2)takeHit(22,z);}
/** A spitter's shot. It arcs, so you can step out of the way or knock it aside. */
function spit(z){const m=z.j[0].clone().add(V(Math.sin(z.yaw)*.2,-.05,Math.cos(z.yaw)*.2)),t=(z.tg?.head||G.head).clone().add(V(0,-.22,0)),d=m.distanceTo(t),T=Math.max(.35,d/8.5),v=V((t.x-m.x)/T,(t.y-m.y)/T+2.6*T,(t.z-m.z)/T);net.cast('spit',xyz(m),xyz(v));glob(m,v);}
function glob(m,v){const mat=lit('uni');mat.userData.bake.value.setRGB(.75,.7,.5);const g=buildGlob(mat);g.position.copy(m);group().add(g);globs.push({g,p:g.position,v,t:0});sfx('spit',m);}
function runGlobs(dt){for(let i=globs.length-1;i>=0;i--){const b=globs[i];b.t+=dt;b.v.y-=5.2*dt;const from=b.p.clone();b.p.addScaledVector(b.v,dt);b.g.rotation.x+=dt*9;let end=b.t>4||b.p.y<.05;const s=b.v.length(),d=b.v.clone().divideScalar(s);if(raySolids(from,d,s*dt+.05)<s*dt+.04)end=true;
  const h=G.head,near=Math.hypot(b.p.x-h.x,b.p.z-h.z);if(!end&&near<1&&hooks.block(null,b.p)){sfx('block',b.p);end=true;}else if(!end&&near<.33&&b.p.y<h.y+.16&&b.p.y>h.y-.95){takeHit(R.TYPES.spitter.hurt,{x:b.p.x-b.v.x,z:b.p.z-b.v.z});end=true;}
  if(end){spray(b.p,UP,10,0x9a9a5c,2,.022);sfx('splat',b.p);group().remove(b.g);globs.splice(i,1);}}}
/** A screamer's howl puts everything near it in a hurry. */
function scream(z){show('scream',z);for(const q of zombies)if(!q.dead&&q!==z&&Math.hypot(q.x-z.x,q.z-z.z)<10)q.fast=5;}

/** One trigger pull. o is where the shot starts, d is its direction. */
export function fire(w,o,d,{aim=1,muzzleAt=null,right=null,ejectAt=null}={}){
 const s=wstats(w);w.mag--;w.cool=60/s.rpm;G.run.shots++;if(s.pump)w.needsPump=true;const m=muzzleAt||o;sfx('shot',m,w.id);muzzle(m,s.nails?.45:1,0xffb35a);if(ejectAt&&!s.pump&&!s.wheel&&!s.brk&&!s.nails)eject(ejectAt,right||V(1,0,0),s.pellets>1);
 let any=false;const R0=V().crossVectors(d,UP).normalize(),U0=V().crossVectors(R0,d);
 for(let i=0;i<s.pellets;i++){const a=Math.random()*Math.PI*2,k=Math.sqrt(Math.random())*s.spread*aim,dir=d.clone().addScaledVector(R0,Math.cos(a)*k).addScaledVector(U0,Math.sin(a)*k).normalize();
  const wall=wallHit(o,dir,60),fuel=rayBarrel(o,dir,wall.t),far=fuel?fuel.t:wall.t,skip=new Set();let left=s.pierce||0,end=far,hit;
  while((hit=rayZombies(o,dir,far,skip))){any=true;skip.add(hit.z);const fall=s.falloff?Math.max(.25,1-hit.t/s.falloff):1,hard=s.dmg*fall,dmg=hit.zone!=='head'?hard*(hit.zone==='body'?1:.7):s.pellets>1&&fall<.5?hard*2.5:R.headshot(hit.z.kind,hard);
   damage(hit.z,hit.z.plate>0?hard:dmg,hit.p,dir,(s.pellets>1?1.7*fall:Math.min(6,1.2+s.dmg/45)),hit.zone,{sever:s.pellets>1||s.dmg>180,gun:w.id});
   if(left--<=0||hit.z.plate>0&&hit.zone==='body'||shielded(hit.z,dir,hit.zone)){end=hit.t;break;}}
  const at=o.clone().addScaledVector(dir,end);if(s.pellets===1||i<4)tracer(m,at,0xffd68a);if(!i)net.send('shot',w.id,xyz(m),xyz(at));
  if(fuel&&end===far){any=true;popBarrel(fuel.p);}
  else if(end===wall.t&&wall.t<60){decal(wall.p,wall.n);spray(wall.p,wall.n,i<3?4:2,0xcfc6b6,1.8,.012);if(i<2)sfx('wall',wall.p);}
 }
 if(any)G.run.hits++;return any;
}
/** by: whose doing it was. safe: a teammate's grenade, which never hurts you. */
export function blast(p,r,dmg,color=0xffa040,big=true,{by,safe}={}){if(big)ring(p,color,r);sfx(big?'boom':'thud',p,3);spray(p,V(0,1,0),big?36:16,color,6,.035,1,.7);if(big)decal(V(p.x,0,p.z),UP,'hole');
 for(const z of [...zombies]){const c=z.j[3],d=Math.hypot(c.x-p.x,(c.y+.2-p.y)*.6,c.z-p.z);if(d>r+.3)continue;const k=Math.max(.25,1-d/(r+.3)),dir=c.clone().sub(p).setY(0).normalize();dir.y=.55;dir.normalize();if(z.dead){shoveCorpse(z,p,dir,9*k,r);continue;}if(net.guest)continue;damage(z,dmg*k,z.j[3].clone().lerp(z.j[1],.5),dir,big?7*k+2:5,['body','legL','legR','armL','armR'][Math.floor(Math.random()*5)],{stun:.6,sever:true,quiet:true,by});}
 for(const b of bodies){const d=b.p.distanceTo(p);if(d<r&&!b.held){b.sleep=false;b.v.add(b.p.clone().sub(p).normalize().multiplyScalar(5*(1-d/r))).y+=2;}}
 if(big){for(const q of pads)if(!net.guest&&q.type==='barrel'&&q.built&&Math.hypot(q.x-p.x,q.z-p.z)<r)popBarrel(q);const d=p.distanceTo(G.head);if(d<r*.6&&!safe)takeHit(34*(1-d/r),{x:p.x,z:p.z});}
 hooks.blast?.(p,r);
}
export function throwGrenade(p,v){const mat=lit('uni');mat.userData.bake.value.setRGB(.8,.8,.8);addBody(buildGrenade(mat),p,v,{r:.04,life:2.3,spin:9,kind:'nade',onHit:(b,h)=>sfx('clink',b.p,h*.6)}).onEnd=b=>{const at=b.p.clone().add(V(0,.2,0)),dmg=220+R.waveHealth(G.round||1)*1.1;net.send('boom',xyz(at),Math.round(dmg));blast(at,4,dmg);};net.send('nade',xyz(p),xyz(v));sfx('pin',p);}

/** Shoves a zombie back off whoever blocked it. */
function pushBack(z,p){const d=V(z.x-p.x,0,z.z-p.z).normalize(),k=z.heavy?.4:1;z.kx+=d.x*2.6*k;z.kz+=d.z*2.6*k;z.stun=Math.max(z.stun,.45*k);z.atk=-1;for(const i of [0,1,2,7,8])z.ov[i].addScaledVector(d,2.5*k);}
export function strike(z,tg){// a zombie's swing lands
 if(tg&&tg.seat!==undefined&&tg.seat!==net.seat){net.cast('atk',tg.seat,z.id);return;}
 if(G.over||G.down)return;const from=z.j[7].clone().add(z.j[8]).multiplyScalar(.5),b=hooks.block(z,from);if(b){sfx('block',from);pushBack(z,G.player);net.ask('blk',z.id);if(z.heavy)takeHit(R.TYPES[z.kind].hurt*.35,z);return;}
 takeHit(R.TYPES[z.kind].hurt,z);}
export function takeHit(n,z){if(G.over||G.down||G.safe>0)return;n*=diff().hurt*(1+Math.min(.8,Math.max(0,G.round-8)*.04));G.hp-=n;G.lastHurt=0;sfx('hurt');hooks.hurt(n,z);hooks.changed();
 if(G.hp<=0){G.hp=0;if(net.on){G.down=true;sfx('down');net.send('down');hooks.down(true);hooks.changed();}else fall();}}
function fall(){G.hp=0;G.over=true;sfx('down');bank();hooks.over();}
function getUp(hp=R.HELP.hp){if(!G.down||G.over)return;G.down=false;G.hp=hp;G.safe=2.5;sfx('done');hooks.down(false);hooks.changed();}
function bank(){const r=G.run;if(!r||r.banked||!G.round)return;r.banked=true;const b=best(),held=r.from>1?G.round-r.from:G.round;r.record=held>b.wave;G.best[r.map]={wave:Math.max(b.wave,held),kills:Math.max(b.kills,G.kills)};save();}
export const bankRun=bank;
const plural=(n,w)=>n.toLocaleString('en-US')+' '+w+(n===1?'':'s');
/** The lines shown when a run ends. */
export function report(){const r=G.run,top=Object.entries(r.by).sort((a,b)=>b[1]-a[1])[0],acc=r.shots?Math.round(r.hits/r.shots*100):0,name=top?(R.WEAPONS[top[0]]||R.MELEE[top[0]])?.name||'Fists':'–';return {lead:'You reached wave '+G.round+(r.record?' · new best':''),rows:[['Zombies',G.kills.toLocaleString('en-US')],['Headshots',String(G.heads)],['Accuracy',acc+'%'],['Favorite',name],['Boards nailed',String(r.planks)],['Time',R.clock(r.time)]],line:plural(G.kills,'zombie')+' · '+plural(G.heads,'headshot')+' · '+acc+'% accuracy',best:'Best here: wave '+best().wave};}

// ---------- waves ----------
export function newGame({vr=false}={}){
 if(G.down){G.down=false;hooks.down(false);}G.crew=crew();G.cut=0;
 G.lesson?.stop();bank();openMap();clearZombies();bursts.length=0;for(const b of globs)group().remove(b.g);globs.length=0;spawnProps();
 Object.assign(G,{mode:'play',paused:false,vr,hp:100,maxHp:100,lastHurt:9,points:R.START_SCRAP,round:0,phase:'break',toSpawn:0,rest:R.FIRST_BREAK,kills:0,heads:0,slots:[R.newWeapon('pistol'),null],pack:[],cur:0,melee:null,nades:1,mod:'',bosses:[],over:false,safe:0,waiting:vr,run:{from:0,shots:0,hits:0,planks:0,by:{},time:0,map:settings.map}});
 G.armory={pistol:{w:G.slots[0],home:false}};G.player.x=spots.start.x;G.player.z=spots.start.z;for(const w of windows){w.planks=w.max;for(const m of w.meshes){m.visible=true;m.position.copy(m.userData.home);}}
 lootGap=7;tipT=5;resetGear();rebuildGrid();lightSigns();flow(G.player.x,G.player.z);if(net.on){const a=net.seat*1.7;G.player.x+=Math.cos(a)*.7*(net.seat?1:0);G.player.z+=Math.sin(a)*.7*(net.seat?1:0);pushOut(G.player,.27);if(net.host){G.rest+=10;setTimeout(restarted,0);}}hooks.changed();
}
function startWave(){G.round++;G.phase='wave';G.mod=R.modFor(G.round);G.crew=crew();const P=R.party(G.crew);G.toSpawn=Math.round(R.waveCount(G.round)*diff().count*P.count);G.spawnT=1;G.bosses=R.bossesFor(G.round);if(G.bosses.length){G.toSpawn=Math.round(G.toSpawn*.45);G.bossT=5;G.mod='boss';}net.cast('wave',G.round,G.mod);waveShown(G.round,G.mod);}
function waveShown(r,mod){G.round=r;G.phase='wave';G.mod=mod==='boss'||mod in R.MODS?mod:'';G.crew=crew();resetReady();sfx('wave');hooks.roundStart(G.round);hooks.changed();flick=1.4;
 const fresh=R.newcomers(G.round);if(G.mod==='fog')say('Fog is rolling in',R.MODS.fog.text);else if(G.mod==='boss')say('Boss wave','The lights are going out');else if(fresh.length)say('New tonight',R.TYPES[fresh[0]].note);}
function endWave(){net.cast('clr');waveOver();}
function waveOver(){G.phase='break';G.mod='';G.rest=R.BREAK;resetReady();if(G.down)getUp(R.HELP.dawn);sfx('clear');restock();hooks.changed();}
// what only makes noise, and looks the same to everybody
const FX={scream(z){sfx('scream',z.j[0]);hooks.blast?.(z.j[0],1);},howl(z){sfx('howl',z.j[0]);hooks.blast?.(z.j[0],1);},roar(z){sfx('roar',z.j[0]);hooks.blast?.(z.j[0].clone().setY(0),1);},leap(z){sfx('hiss',z.j[0]);},crash(z){sfx('crash',z.j[1]);spray(z.j[1],UP,18,0xb0a48c,3,.03);hooks.blast?.(z.j[1],1);},boss(z){if(!(z.kind in R.BOSSES))return;sfx('roar',z.j[0]);say(R.BOSSES[z.kind].name,R.BOSSES[z.kind].text);hooks.blast?.(z.j[0],1);}};
function show(k,z){if(!Object.hasOwn(FX,k))return;net.cast('zfx',k,z.id);FX[k](z);}
let flick=0,flowT=0,dim=1;let T=[];const api={pick(z){if(!T.length)return null;if(T.length===1)return T[0];if(T.includes(z.tg)&&(z.pickT=(z.pickT||0)-1)>0)return z.tg;z.pickT=25;let b=null,bd=1e9;for(const t of T){const d=Math.hypot(t.player.x-z.x,t.player.z-z.z)*(t===z.tg?.8:1);if(d<bd){bd=d;b=t;}}return b;},howl:z=>show('howl',z),call(z){scream(z);for(let i=0;i<3;i++)spawnOne(i?'runner':'crawler');},player:G.player,head:G.head,strike,tearPlank,spit,scream,groan:z=>sfx('groan',z.j[0],1,z.kind),windup:z=>sfx('attack',z.j[0],z.kind),freeze:false,roar:z=>show('roar',z),leap:z=>show('leap',z),crash:z=>show('crash',z)};
function spawnOne(force){const by=T.length?T[Math.floor(Math.random()*T.length)].player:G.player,list=windows.filter(w=>reachable(w.x+w.nx,w.z+w.nz)&&(!(force in R.BOSSES)||w.gate)).map(w=>({w,d:Math.hypot(w.x-by.x,w.z-by.z)+Math.random()*12+(w.busy?3:0)})).sort((a,b)=>a.d-b.d);if(!list.length)return false;const w=list[Math.floor(Math.random()*Math.min(4,list.length))].w,kind=force||R.pickType(G.round,Math.random(),G.mod),Ty=R.TYPES[kind],D=diff(),z=spawn(w,{kind,hp:R.waveHealth(G.round)*(kind in R.BOSSES?R.bossHealth(kind,G.round)*R.party(G.crew).boss:Ty.hp*R.crewHealth(G.round,G.crew))*D.hp,speed:(Ty.speed[0]+Math.random()*(Ty.speed[1]-Ty.speed[0])+Math.min(.5,G.round*.02))*D.speed});if(z){z.j[0].set(z.x,1.8,z.z);net.cast('sp',describe(z));if(kind in R.BOSSES)show('boss',z);}return !!z;}
export const bossAlive=()=>zombies.find(z=>!z.dead&&z.kind in R.BOSSES);
// short lessons, each given once, when it first matters
const close=w=>Math.hypot(w.x-G.player.x,w.z-G.player.z)<5;
const TIPS=[{id:'bench',ok:()=>G.round===0,t:'Get ready',vr:'Guns hang on boards around the walls. Buy one once and it is always yours',flat:'Guns hang on boards around the walls. Buy one once and it is always yours'},{id:'board',ok:()=>windows.some(w=>!w.gate&&w.planks<4&&close(w)),t:'Nail the boards back up',vr:'Take a plank from the pile and press it on the window',flat:'Stand at a window and hold the use button'},{id:'scrap',ok:()=>G.kills>2,t:'They drop scrap',vr:'Walk over it to pick it up',flat:'Walk over it to pick it up'},{id:'trap',ok:()=>G.round>0&&G.points>=25&&G.phase==='wave',t:'Build traps any time',vr:'Grab a marker sign on the floor',flat:'Stand at a marker sign and press use'},{id:'hp',ok:()=>G.hp<G.maxHp*.5,t:'You do not heal on your own',vr:'Buy soup at the workbench and drink it',flat:'Buy soup at the workbench'},{id:'pack',ok:()=>G.pack.length>0,t:'It is in your pack',vr:'Grab the buckle on your chest to open it',flat:'Press Tab or tap PACK to open it'},{id:'dry',ok:()=>G.slots.every(w=>!w||!w.mag&&!w.res),t:'Out of ammo',vr:'Hit them with the gun until the wave ends',flat:'Shove them back until the wave ends'}];let tipT=5;
function tips(dt){tipT-=dt;if(tipT>0||G.safe>0)return;tipT=1;for(const t of TIPS)if(!seen[t.id]&&t.ok()){seen[t.id]=true;tipT=8;say(t.t,G.vr?t.vr:t.flat);save();return;}}
export const left=()=>G.toSpawn+G.bosses.length+zombies.filter(z=>!z.dead).length;
/** One line on where the night stands. */
export const status=()=>G.down?'You are down':G.phase==='break'?(G.waiting?'':G.rest>0?'Next wave in '+R.clock(G.rest):''):bossAlive()?R.BOSSES[bossAlive().kind].name.slice(4)+' '+Math.ceil(Math.max(0,bossAlive().hp/bossAlive().max)*100)+'%':left()<=6?left()+(left()===1?' left':' left'):'';
let tagKey='';
export function update(dt){
 G.time+=dt;
 const stop=halted();T=net.guest?[]:targets();
 if(!stop&&!G.over){
  G.run.time+=dt;if(G.lesson)G.lesson.tick(dt);else if(!G.waiting)tips(dt);for(let i=bursts.length-1;i>=0;i--)if((bursts[i].t-=dt)<=0){const b=bursts.splice(i,1)[0];burst(b.z,b.by);}runGlobs(dt);
  if(net.guest){if(G.phase==='break'&&G.rest>0){const was=Math.ceil(G.rest);G.rest=Math.max(0,G.rest-dt);if(G.rest<=3&&Math.ceil(G.rest)<was&&G.rest>0)sfx('tick');}}
  else if((!G.waiting||net.on)&&!G.lesson){
   if(G.phase==='break'){const was=Math.ceil(G.rest);G.rest-=dt;if(G.rest<=3&&Math.ceil(G.rest)<was&&G.rest>0)sfx('tick');if(G.rest<=0)startWave();}
   else{const alive=zombies.filter(z=>!z.dead).length;if(G.bosses.length){const b=Math.ceil(G.bossT);G.bossT-=dt;if(G.bossT<=0){if(spawnOne(G.bosses[0])){G.bosses.shift();G.bossT=14;}else G.bossT=1;}else if(b!==Math.ceil(G.bossT)&&b<5)hooks.blast?.(G.head.clone().setY(0),.2),sfx('stomp',V(windows.find(w=>w.gate).x,0,windows.find(w=>w.gate).z));}
    if(G.toSpawn>0){G.spawnT-=dt;if(G.spawnT<=0&&alive<R.party(G.crew).alive){G.spawnT=R.spawnDelay(G.round)/R.party(G.crew).pace*(G.mod==='stampede'?.7:G.mod==='boss'?1.9:1)*(.6+Math.random()*.8);if(spawnOne())G.toSpawn--;}}else if(!alive&&!G.bosses.length&&!bursts.length)endWave();}}
  G.lastHurt+=dt;G.safe=Math.max(0,(G.safe||0)-dt);for(const w of G.slots)if(w)w.cool=Math.max(0,w.cool-dt);
  flowT-=dt;if(flowT<=0){flowT=.25;const a=T[0]?.player||G.player;flow(a.x,a.z,T.slice(1).map(t=>t.player));}
 }
 if(!stop){api.freeze=G.over;updateZombies(dt,api);}
 const tk=weapon()?.id;if(tk!==tagKey){tagKey=tk;ammoTag();}
 updateGear(dt);for(const w of windows)for(const m of w.meshes)if(m.userData.pop>0){m.userData.pop-=dt;const k=Math.max(0,m.userData.pop);m.position.copy(m.userData.home).addScaledVector(V(w.nx,0,w.nz),k*.9);}
 updateFires(G.time);swingSigns(Math.min(dt,.03));flick=Math.max(0,flick-dt);if(!flick&&Math.random()<dt*.05)flick=.25;dim+=((G.mode==='play'&&G.mod==='boss'?.55:1)-dim)*Math.min(1,dt*1.5);shared.uFlick.value=dim*(flick>0&&Math.random()<.35?.45+Math.random()*.4:1);
}

/** What co-op needs from in here. */
export const co={ZONES,strikeZombie,apply,burst,show,glob,strike,blast,pushBack,getUp,waveShown,waveOver,fall,
 planksTo(w,n,quiet){if(quiet){w.planks=n;w.busy=null;w.meshes.forEach((m,i)=>{m.visible=i<n;m.position.copy(m.userData.home);});return;}while(w.planks<n&&plankOn(w));while(w.planks>n)tearPlank(w,null);}};
const plankOn=w=>{const on=net.on;net.on=false;const g=net.guest;net.guest=false;try{return plank(w,false,true);}finally{net.on=on;net.guest=g;}};
