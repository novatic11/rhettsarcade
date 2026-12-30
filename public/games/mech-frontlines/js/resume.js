// A fight you left: what is kept, whether a kept one can still be loaded, and putting it back.
import{FRAMES,WEAPONS,PODS,MEGAS,FOES,BOSSES,DIFFS,FIELD}from'./data.js';
import{MODES,TWISTS}from'./modes.js';

const r2=n=>Math.round(n*100)/100,part=e=>Math.max(.01,Math.min(1,r2(e.hp/e.max)));
// Enemies still standing go back to the front of the queue with the health they had. Buildings, shots and helpers are not kept.
export function snap(G,banked){const p=G.p,s=G.save,m=p.mega||(G.cine?.kind==='board'?G.cine.m:null),on=G.state==='fight',live=G.foes.filter(e=>!e.dead&&!(e.hp<=0)),B=live.find(e=>e.boss);
 return{v:1,mode:G.mode,map:G.map,diff:G.diff,tw:[...G.tw],frame:s.frame,weapon:s.weapon,pod:s.pod,mega:s.mega||null,build:s.build?.[s.frame]||null,
  wave:on?G.wave-1:G.wave,money:Math.round(G.money),earned:{...G.earned},bk:{...G.bk},calls:G.megaCalls||0,banked,buffs:{...G.buffs},hp:r2(p.hp),max:r2(p.max),en:r2(p.energy),clock:G.clock===undefined?null:r2(G.clock),relay:G.relay?r2(G.relay.hp):null,shop:G.state==='shop'||G.wantShop?1:0,
  in:m?{hp:part(m),t:r2(m.time)}:null,
  foes:on?[...live.filter(e=>!e.boss).map(e=>[e.k,e.tier,e.armor?1:0,part(e),e.minion?1:0]),...G.queue.map(q=>[q.k,q.t||0,q.armor?1:0,q.hp||1,q.minion?1:0])]:null,
  boss:on?B?.B.k||G.nextBoss?.k||null:null,bossHp:B?part(B):on&&G.bossHp||1,loop:on?G.loop||0:0};}
const num=(...a)=>a.every(n=>Number.isFinite(n)&&n>=0);
// Anything that does not fit this version of the game is dropped instead of breaking the menu.
export function valid(r,MAPS){try{return r&&r.v===1&&MODES[r.mode]&&MAPS[r.map]&&DIFFS[r.diff]&&FRAMES[r.frame]&&WEAPONS[r.weapon]&&PODS[r.pod]&&(!r.mega||MEGAS[r.mega])&&r.tw.every(k=>TWISTS[k])&&num(r.wave,r.money,r.banked,r.calls,r.max,r.en,r.earned.scrap,r.earned.kills,r.earned.bosses)&&r.hp>0&&(!r.in||r.mega&&num(r.in.hp,r.in.t))&&(!r.foes||r.foes.every(q=>FOES[q[0]]&&num(q[1],q[3])))&&(!r.boss||Object.values(BOSSES).some(b=>b.k===r.boss))?r:null;}catch{return null;}}
export const loadout=(save,r)=>({...save,frame:r.frame,weapon:r.weapon,pod:r.pod,mega:r.mega,build:{...save.build,...(r.build?{[r.frame]:structuredClone(r.build)}:{})}});
export function restore(G,r){const p=G.p;Object.assign(G,{wave:r.wave,money:r.money,earned:{...r.earned},bk:{...r.bk},megaCalls:r.calls,rest:5,wantShop:r.shop});for(const k in FIELD)G.buffs[k]=r.buffs?.[k]||0;
 p.max=r.max;p.hp=Math.min(r.hp,r.max);p.energy=Math.min(r.en,p.en);if(r.clock!==null&&G.clock!==undefined)G.clock=r.clock;if(G.relay&&r.relay>0){G.relay.hp=Math.min(r.relay,G.relay.max);G.relay.heal(0);}
 for(let i=0;i<G.buffs.buddy;i++)G.drone(p.pos.clone().setY(p.h+2+i),1e9,0,1.2);
 if(r.in){const f=G.freeMega;G.freeMega=true;G.board0=1;G.callMega();G.freeMega=f;G.megaCalls=r.calls;const m=G.cine?.m;if(m){m.hp=m.max*r.in.hp;m.time=r.in.t;}}
 if(r.foes)G.next={list:r.foes.map(([k,t,a,hp,m])=>({k,t,armor:!!a,hp,minion:!!m})),boss:r.boss?Object.values(BOSSES).find(b=>b.k===r.boss):null,bossHp:r.bossHp,loop:r.loop};}
