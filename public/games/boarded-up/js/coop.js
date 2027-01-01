// Co-op: keeps everyone's night the same. The host sends what the dead are doing and what has changed; guests send what they hit, build and pick up.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {MAPS} from './maps.js';
import {net,room,connect,ready,push,hangUp} from './net.js';
import {Mate,shrink} from './mates.js';
import {packPose} from './person.js';
import {G,hooks,settings,items,co,plank,lookCode} from './game.js';
import {windows} from './level.js';
import {zombies,describe,puppet,rows,follow,byId} from './zombies.js';
import {pads,loot,padTo,build,popBarrel,dropLoot,takeLoot,ringBell,canBuild} from './gear.js';
import {tracer,muzzle,addBody} from './fx.js';
import {lit} from './level.js';
import {buildGrenade} from './guns.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),now=()=>performance.now(),num=(v,a,b)=>Number.isFinite(v)?Math.max(a,Math.min(b,v)):0;
const r3=v=>Math.round(v*1000)/1000,pt=p=>[r3(p.x),r3(p.y),r3(p.z)],vec=(a,m=200)=>Array.isArray(a)&&a.length===3?V(num(a[0],-m,m),num(a[1],-m,m),num(a[2],-m,m)):null;
export const mates=new Map();
/** The menus fill these in. enter(vr): step into the room. ended(why): the room is over. */
export const ui={enter(){},ended(){},changed(){}};
let freshT=0,asleep=false,entering=false,cam=V(),sendT=0,snap=0,seenT=0,hostLost=0,runId=0,listT=0,ready_=new Set(),joining=null,askT=0,listKey='';
const say=(t,s='')=>hooks.message(t,s);
export const nameOf=seat=>seat===net.seat?'You':mates.get(seat)?.name||'Someone';
export const hostName=()=>mates.get(0)?.name||'the host';
/** The screen or headset is off, so this player is not really here. */
export const sleep=v=>{asleep=v;};
/** Everyone playing right now, you included. */
const others=()=>[...mates.values()].filter(m=>!m.away(now())).length;
export const crew=()=>!net.on?1:Math.max(1,(asleep?0:1)+others());

// ---------- rooms ----------
export const who=()=>room('who').then(r=>r.name);
export const nickname=name=>room('nickname',{name}).then(r=>{settings.nick=r.name;return r.name;});
export const discover=()=>room('open').then(r=>({size:r.size,rooms:(r.rooms||[]).filter(q=>Object.hasOwn(MAPS,q.place)&&q.players<r.size).map(q=>({...q,title:MAPS[q.place].name,level:R.DIFFICULTY[q.level]?.name||'Normal'}))}));
/** Opens a public room here and now. */
export async function create(){const r=await room('create',{name:settings.nick,place:settings.map,level:settings.difficulty});leave(true);await link(r.code,r.name);runId=Math.floor(Math.random()*1e9);ui.enter(G.vr);beat(true);}
export async function join(code){await room('join',{code});leave(true);await link(code,settings.nick);net.ask('hi');await new Promise((ok,no)=>{joining={ok,no};setTimeout(()=>{if(!mates.has(0))no(Error('That room has closed. Try another one.'));},2500);setTimeout(()=>no(Error('The host did not answer. Try another room.')),9000);}).catch(e=>{leave(true);throw e;}).finally(()=>{joining=null;});}
function link(code,name){return new Promise((ok,no)=>{let up=false;connect(code,name,{
 open(n){hostLost=0;for(const [s,m] of mates)if(!n.players.some(p=>p.seat===s)){m.dispose();drop(s);}for(const p of n.players)add(p.seat,p.name);if(!up){up=true;ok();}else if(net.guest)net.ask('hi');else full(-1);},
 note(n){if(n.k==='join'){add(n.seat,n.name);if(up&&G.mode==='play')say(mates.get(n.seat).name+' joined');beat(true);}else if(n.k==='left'){const m=mates.get(n.seat);if(n.seat===0)hostLost=now();else if(m){say(m.name+' left');m.dispose();drop(n.seat);beat(true);}}ui.changed();},
 data(seat,m){try{hear(seat,m);}catch(e){console.warn('co-op message',e);}},
 lost(){if(net.on)say('Connection lost','Trying to get back in');},
 ended(why){const was=up;clear();if(was)ui.ended(why);else no(Error(why));}});});}
function add(seat,name){if(!(seat>=0&&seat<net.size)||seat===net.seat)return;mates.get(seat)?.dispose();name=String(name).slice(0,16);const m=new Mate(G.scene,seat,name);m.item={type:'mate',seat,pos:V(0,.9,0),n:V(0,1,0),r:.5,label(){return m.down&&!G.down?'Hold to help '+m.name+' up':null;}};mates.set(seat,m);if(seat===0)hostLost=0;ui.changed();}
function drop(seat){const m=mates.get(seat);if(m){const i=items.indexOf(m.item);if(i>=0)items.splice(i,1);}mates.delete(seat);ready_.delete(seat);}
function clear(){entering=false;runId=0;for(const [s,m] of [...mates]){m.dispose();drop(s);}ready_.clear();G.down=false;listKey='';}
/** Walks out. A host takes the room down with them. */
export function leave(quiet){if(!net.on&&!net.code)return;if(net.host){net.cast('bye');flush(true);room('close',{code:net.code}).catch(()=>{});}hangUp();clear();if(!quiet)ui.changed();}
/** Keeps the room on everyone else's list. */
function beat(force){if(!net.host||asleep&&!mates.size)return;const t=now(),key=[G.round,mates.size,settings.map,settings.difficulty].join();if(!force&&t-listT<(key===listKey?18000:4000))return;listT=t;listKey=key;room('status',{code:net.code,place:settings.map,level:settings.difficulty,wave:G.round,players:1+mates.size}).catch(()=>{});}

// ---------- the host's whole picture, for anyone walking in ----------
const state=()=>[G.phase==='wave'?1:0,G.round,Math.round(G.rest*10),G.toSpawn+G.bosses.length,G.mod];
function full(to){net.cast('full',to,{m:settings.map,l:settings.difficulty,r:runId,o:G.over?1:0,g:state(),w:windows.map(w=>w.planks),p:pads.map(p=>[p.built?1:0,p.left]),z:zombies.filter(z=>!z.dead).map(describe),t:loot.map(l=>[l.id,l.kind,l.n,pt(l.p),[0,0,0]])});}
function enter(f){if(!Object.hasOwn(MAPS,f.m)||!Array.isArray(f.g))throw Error('bad world');const fresh=f.r!==runId||G.mode!=='play'||G.mode==='play'&&G.over&&!f.o;runId=f.r;G.level=Object.hasOwn(R.DIFFICULTY,f.l)?f.l:'normal';
 if(fresh){settings.map=f.m;entering=true;ui.enter(G.vr,()=>{entering=false;if(!net.on)return;fill(f);net.ask('hi');const r=G.round;G.run.from=r;if(r){G.points+=Math.min(320,r*18);hooks.changed();}G.safe=4;if(r)say('Wave '+r,'You are in with '+hostName());});}else fill(f);joining?.ok();}
function fill(f){world(f.g,true);f.w?.forEach((n,i)=>{const w=windows[i];if(w)co.planksTo(w,num(n,0,w.max)|0,true);});f.p?.forEach((a,i)=>pads[i]&&padTo(pads[i],!!a[0],num(a[1],0,999),true));
 zombies.splice(0,zombies.length,...zombies.filter(z=>z.dead));for(const z of f.z||[])puppet(z);for(const l of [...loot])takeLoot(l,true);for(const l of f.t||[])newLoot(l);if(f.o&&!G.over)co.fall();}
function world(g,first){if(!Array.isArray(g))return;const wave=!!g[0],r=num(g[1],0,9999)|0,mod=typeof g[4]==='string'?g[4]:'';const was=G.phase;G.phase=wave?'wave':'break';G.round=r;const rest=num(g[2],0,9999)/10;if(Math.abs(G.rest-rest)>.5||first)G.rest=rest;G.toSpawn=num(g[3],0,999)|0;G.bosses=[];G.mod=mod==='boss'||Object.hasOwn(R.MODS,mod)?mod:'';if(was!==G.phase)hooks.changed();}
const newLoot=l=>{const p=vec(l[3]),v=vec(l[4]);if(p&&v&&['scrap','ammo','food','nade'].includes(l[1]))dropLoot(l[1],p,num(l[2],1,500)|0,{id:l[0],v});};

// ---------- hearing from the others ----------
function hear(seat,m){const mate=mates.get(seat);if(!mate)return;mate.take(m,now());
 if(seat===0){seenT=now();hostLost=0;}
 if(Array.isArray(m.e))for(const e of m.e.slice(0,200))if(Array.isArray(e))try{if(e[0]==='full'){if(seat===0&&(e[1]===-1||e[1]===net.seat)&&e[2])enter(e[2]);}else if(e[0]==='bye'){if(seat===0)GUEST.bye();return;}else if(G.mode!=='play'||entering||net.guest&&!runId)continue;else if(Object.hasOwn(ANY,e[0]))ANY[e[0]](mate,e);else if(net.host&&Object.hasOwn(HOST,e[0]))HOST[e[0]](mate,e);else if(seat===0&&Object.hasOwn(GUEST,e[0]))GUEST[e[0]](e);}catch(x){console.warn('co-op',e[0],x);}
 // after the events, so a hit is never counted on top of news that already includes it
 if(seat===0&&net.guest&&G.mode==='play'&&runId&&!entering){world(m.g);if(Array.isArray(m.z)&&!follow(m.z.slice(0,40),now())&&now()-askT>1500){askT=now();net.ask('hi');}}}
const ANY={
 shot(m,[,id,a,b]){a=vec(a);b=vec(b);if(!Object.hasOwn(R.WEAPONS,id)||!a||!b)return;const at=m.muzzle()||a;sfx('shot',at,id);muzzle(at,R.WEAPONS[id].nails?.35:.8,0xffb35a);tracer(at,b,0xffd68a);},
 nade(m,[,p,v]){p=vec(p);v=vec(v,40);if(!p||!v)return;const mat=lit('uni');mat.userData.bake.value.setRGB(.8,.8,.8);addBody(buildGrenade(mat),p,v,{r:.04,life:2.3,spin:9,kind:'nade',onHit:(b,h)=>sfx('clink',b.p,h*.6)});},
 boom(m,[,p,dmg]){p=vec(p);if(p)co.blast(p,4,num(dmg,0,220+R.waveHealth(G.round||1)*1.2),0xffa040,true,{by:m.seat,safe:true});},
 up(m,[,seat]){if(seat===net.seat){if(G.down){co.getUp();say(m.name+' helped you up');}}else{const q=mates.get(seat);if(q)q.down=false;}},
 down(m){m.down=true;m.hp=0;say(m.name+' is down','Hold on to them to help them up');sfx('down');}
};
const HOST={
 hi(m){full(m.seat);},
 hit(m,[,id,dmg,at,dir,force,zone,stun,flags,gun]){const z=byId(id);at=vec(at);dir=vec(dir,2);if(!z||z.dead||!at||!dir||!co.ZONES.includes(zone))return;if(at.distanceTo(z.j[3])>3.5)at.copy(z.j[3]);co.strikeZombie(z,num(dmg,0,2e4),at,dir,num(force,0,12),zone,{stun:num(stun,0,2),sever:!!(flags&1),melee:!!(flags&2),quiet:!!(flags&4),gun:typeof gun==='string'?gun.slice(0,12):''},m.seat);},
 pl(m,[,i]){const w=windows[i];if(w)plank(w,false,true);},
 bld(m,[,i,cost]){const p=pads[i];if(!p)return;if(canBuild(p))build(p,m.seat);else net.cast('ref',m.seat,num(cost,0,200)|0);},
 pop(m,[,i]){if(pads[i])popBarrel(pads[i]);},
 get(m,[,id]){const l=loot.find(l=>l.id===id);if(l)takeLoot(l,false,m.seat);},
 bell(m){ring(m.seat);},
 blk(m,[,id]){const z=byId(id);if(z&&!z.dead)co.pushBack(z,m.player);}
};
const GUEST={
 sp([,i]){puppet(i);},
 h([,id,dmg,at,dir,force,zone,stun,flags,gun,by]){const z=byId(id);at=vec(at);dir=vec(dir,2);if(!z||z.dead||!at||!dir)return;co.apply(z,num(dmg,0,1e6),at,dir,num(force,0,12),zone,{stun:num(stun,0,2),sever:!!(flags&1),melee:!!(flags&2),quiet:!!(flags&4),shield:!!(flags&8),wind:!!(flags&16),gun,mine:by===net.seat},by);},
 burst([,id]){const z=zombies.find(z=>z.id===id);if(z)co.burst(z);},
 zfx([,k,id]){const z=byId(id);if(z)co.show(k,z);},
 spit([,p,v]){p=vec(p);v=vec(v,40);if(p&&v)co.glob(p,v);},
 pls([,i,n]){const w=windows[i];if(w)co.planksTo(w,num(n,0,w.max)|0);},
 pad([,i,on,left]){if(pads[i])padTo(pads[i],!!on,num(left,0,999));},
 ref([,seat,n]){if(seat===net.seat){G.points+=num(n,0,200)|0;hooks.changed();say('Someone built it first','You got your scrap back');}},
 lt([,l]){if(Array.isArray(l))newLoot(l);},
 got([,id,seat]){const l=loot.find(l=>l.id===id);if(l)takeLoot(l,false,seat);},
 wave([,r,mod]){co.waveShown(num(r,1,9999)|0,mod);},clr(){co.waveOver();},
 atk([,seat,id]){if(seat!==net.seat)return;const z=byId(id);if(z&&Math.hypot(z.x-G.player.x,z.z-G.player.z)<2.6*z.s)co.strike(z);},
 blast([,p,r,dmg]){p=vec(p);if(p)co.blast(p,num(r,0,8),0,0xffa040,true);},
 rdy([,seat,n,of]){rung(seat,n,of);},over(){if(!G.over)co.fall();},bye(){const n=hostName();hangUp();clear();ui.ended(n+' closed the room.');}
};
function rung(seat,n,of){ringBell();say(seat===net.seat?'You are ready':nameOf(seat)+' is ready',num(n,0,9)+' of '+num(of,0,9)+' ready');}
/** The bell brings the next wave once everybody has rung it. */
export function ring(seat=net.seat){if(net.guest){net.ask('bell');return;}ready_.add(seat);const of=crew(),n=[...ready_].filter(s=>s===net.seat||mates.has(s)&&!mates.get(s).away(now())).length;net.cast('rdy',seat,n,of);rung(seat,n,of);if(n>=of)G.rest=Math.min(G.rest,2.5);}
export const resetReady=()=>ready_.clear();
/** You held on to a teammate long enough. */
export function helpUp(seat){const m=mates.get(seat);if(!m?.down)return;m.down=false;net.send('up',seat);sfx('done');say('You helped '+m.name+' up');}
export const mateDown=seat=>!!mates.get(seat)?.down;
/** Tells the room about a fresh start. */
export function restarted(){if(!net.host||G.lesson)return;runId=Math.floor(Math.random()*1e9);ready_.clear();freshT=now();for(const m of mates.values())m.down=false;full(-1);beat(true);}

// ---------- who the dead can go for ----------
let me=null;
export function targets(){me??={seat:0,player:G.player,head:G.head};me.seat=net.seat;const o=[];if(!net.on)return [me];const t=now();if(!G.down&&!asleep)o.push(me);for(const m of mates.values())if(!m.down&&!m.away(t))o.push(m);return o;}
/** Nobody here at all: the night waits. */
export const halted=()=>G.paused&&(!net.on||net.host&&!others());

// ---------- each frame ----------
function flush(force){if(!force&&!ready())return;const p=G.mode==='play'&&hooks.pose();const o={};if(p){o.p=shrink(packPose(p.o));o.h=p.h;o.hp=Math.ceil(G.hp);o.d=G.down?1:0;o.m=G.paused?1:0;o.s=asleep?1:0;o.l=lookCode();}
 if(net.host&&G.mode==='play'){o.g=state();o.z=rows();}let n=0,part=[];for(const e of net.out.splice(0,net.out.length)){const l=JSON.stringify(e).length;if(part.length&&n+l>9000){push({e:part});part=[];n=0;}part.push(e);n+=l;}
 if(n>9000){push({e:part});part=[];}if(part.length)o.e=part;push(o);}// the relay turns away anything over 16 KB
export function tick(dt,camera){if(!net.on)return;const t=now();camera.getWorldPosition(cam);for(const m of mates.values()){m.update(dt,t,cam);m.chest(m.item.pos);if(G.mode==='play'&&!items.includes(m.item))items.push(m.item);}
 sendT-=dt;if(sendT<=0||net.out.length&&sendT<.025){sendT=.05;flush();}beat();
 if(net.guest&&G.mode==='play'){const gone=hostLost?t-hostLost:0;if(gone>18000){hangUp();clear();ui.ended('The host left, so the room closed.');}else if(seenT&&t-seenT>2500&&t-askT>4000){askT=t;say('Waiting for '+hostName());}}
 if(net.host&&G.mode==='play'&&!G.over&&G.down&&!targets().length){net.cast('over');co.fall();}
 else if(net.host&&G.mode==='play'&&!G.over&&asleep&&t-freshT>5000&&[...mates.values()].some(m=>m.down)&&!targets().length){net.cast('over');co.fall();}}
