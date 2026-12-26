/* Runs the real Ducks vs. Dogs 2 battle engine without graphics, with a bot that plays like a careful human.
   Used by tests/ducks-vs-dogs-2.test.mjs and by balance.mjs. */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';

const GAME=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../../public/games/ducks-vs-dogs-2/js');
const DT=1/30;

export function loadGame({seed=1,storage}={}){
  let s=seed>>>0;
  const random=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return((t^(t>>>14))>>>0)/4294967296;};
  class V3{constructor(x=0,y=0,z=0){this.x=x;this.y=y;this.z=z;}set(x,y,z){this.x=x;this.y=y;this.z=z;return this;}setScalar(v){return this.set(v,v,v);}clone(){return new V3(this.x,this.y,this.z);}copy(o){return this.set(o.x,o.y,o.z);}}
  const part=()=>({visible:true,position:new V3(),rotation:new V3(),scale:new V3(1,1,1),material:{rotation:0,opacity:1}});
  // any part a model may have, created the first time it is asked for
  const parts=()=>new Proxy({},{get(t,k){if(typeof k!=='string')return undefined;if(k==='headWraps'||k==='legs')return t[k]??=[];return t[k]??=part();}});
  class Mesh{constructor(){Object.assign(this,part());this.material={opacity:1,rotation:0,color:{set(){}},clone(){return this;}};this.children=[];this.userData={parts:parts(),hurt:0,puff:0,quack:0,spin:part(),ring:part()};}
    add(){}remove(){}traverse(){}}
  const nodes=new Map();
  const node=()=>{const n={style:{setProperty(){}},classList:{add(){},remove(){},toggle(){},contains(){return false;}},dataset:{},children:[],appendChild(){},remove(){},addEventListener(){},querySelector(){return node();},querySelectorAll(){return[];},getBoundingClientRect(){return{left:0,top:0,width:0,height:0};}};return n;};
  const store=storage??new Map();
  const timers=[];
  const math=Object.create(Object.getOwnPropertyDescriptors?Math:Math);
  Object.defineProperty(math,'random',{value:random});
  const win={innerWidth:1280,innerHeight:720,addEventListener(){},THREE:{Group:Mesh,Mesh,Vector3:V3}};
  const ctx={window:win,Math:math,console,navigator:{userAgent:''},localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)},
    document:{getElementById:id=>{if(!nodes.has(id))nodes.set(id,node());return nodes.get(id);},createElement:node,querySelector:()=>null,querySelectorAll:()=>[],body:node()},
    requestAnimationFrame(){},setTimeout:(fn,ms)=>{timers.push({fn,at:(D.Battle?.t??0)+ms/1000});return timers.length;},clearTimeout(){}};
  vm.createContext(ctx);
  const run=f=>vm.runInContext(fs.readFileSync(path.join(GAME,f),'utf8'),ctx,{filename:f});
  run('data.js');run('data2.js');
  const D=win.DVD,noop=()=>{};
  const field=()=>{const m=new Mesh();m.userData.fog=[];return m;};
  D.G={camera:{aspect:16/9,position:new V3(),lookAt:noop,setViewOffset:noop,updateProjectionMatrix:noop},scene:{fog:null},stageRoot:new Mesh(),clearStage:noop,buildBattlefield:field,
    tileQuad:()=>new Mesh(),makePortal:()=>new Mesh(),makeGrave:()=>new Mesh(),makeSyrup:()=>new Mesh(),makeGoose:()=>new Mesh(),makeDuckling:()=>new Mesh(),makeDuck:()=>new Mesh(),makeDog:()=>new Mesh(),makeBoss:()=>new Mesh(),
    prepDog:noop,sprite:()=>new Mesh(),geo:noop,mat:noop,P:()=>new Mesh(),fx:noop,beam:noop,fxUpdate:noop,beamUpdate:noop,updateEnv:noop,animDuck:noop,animDog:noop,high:()=>false,portrait:()=>'',
    laneZ:r=>r-2,toScreen:(x,y,z)=>({x:(x+2)*100,y:(z+3)*100}),pickGround:(x,y)=>({x:x/100-2,z:y/100-3})};
  D.Audio={init:noop,play:noop,music:noop};
  run('save.js');run('modes.js');run('battle.js');run('mini.js');
  D.UI={battleEnd(r){D.result=r;},draft(){}};
  D.Save.load();
  D.timers=timers;D.random=random;
  D.tick=(dt=DT)=>{D.Battle.step(dt);for(let i=timers.length-1;i>=0;i--)if(timers[i].at<=D.Battle.t)timers.splice(i,1)[0].fn();};
  return D;
}

/** What a player who has cleared everything before `id` would own. */
export function progress(D,id,{upgrades=false}={}){
  const S=D.Save,lv=D.LEVEL[id],before=D.LEVELS.filter(l=>l!==lv&&(l.w<lv.w||(l.w===lv.w&&!l.bonus&&(lv.bonus?+l.n<=+lv.after.split('-')[1]:l.n<lv.n))));
  S.reset();
  for(const l of before)if(!l.bonus||l.w<lv.w){S.data.cleared[l.id]={clears:1,obj:[]};if(l.reward?.duck)S.grantDuck(l.reward.duck);}
  // two shop buys per world, roughly what the coins allow
  const can=it=>S.isCleared(it.req);
  for(const it of D.ITEMS)if(can(it)&&(it.type==='slot'&&(it.slot===6?lv.w>=2:it.slot===7?lv.w>=3:lv.w>=5))||(can(it)&&['duck_lob','crumbjar','extraqp','sturdy'].includes(it.id)&&lv.w>=2)){if(it.duck)S.grantDuck(it.duck);else S.data.items[it.id]=true;}
  if(upgrades)for(const u of Object.keys(D.UPGRADES))if(S.owns(u))S.data.upgrades[u]='B';
  D.DOG_ORDER.forEach(d=>S.data.seenDogs[d]=true);
  Object.keys(D.TUTS).forEach(t=>S.data.tutDone[t]=true);
}

export function pickTeam(D,lv,cap){
  const S=D.Save,own=id=>S.owns(id),dogs={...lv.pool};
  if(lv.boss)D.BOSSES[lv.boss].phases.forEach(p=>Object.assign(dogs,p.pool));
  const env=lv.env||{},team=[],add=id=>{if(own(id)&&!team.includes(id)&&team.length<cap)team.push(id);};
  if(lv.mode!=='budget')add('bread');
  if((env.water||[]).length)add('raft');
  add('puddle');
  if(dogs.sneaky)add('lantern');
  if(dogs.mummy||dogs.balloon)add('longbill');
  add('reed');
  if(lv.mode!=='budget'&&cap>5)add('double');
  if(env.blizzard||dogs.samoyed)add('cocoa');
  if(dogs.snorkel||dogs.door)add(own('storm')?'storm':'lob');
  add('double');add('boom');add('frost');add('storm');add('snap');add('longbill');add('zappy');add('lob');add('hammer');add('tall');
  return team;
}

const DPS={puddle:14,double:28,frost:16,lob:13,storm:18,longbill:16,zappy:18,cocoa:12,twisty:14,boomer:18,hammer:28,sizzle:25,copycat:12,thistle:14,bubble:4,magnet:4,syrup:4,gusty:3};
const HP=d=>Math.max(0,d.hp)+d.helmet+d.door+(d.balloon>0?d.balloon:0);

/** Plays one Bad Dogs heist with a mostly random dog player. Returns true when all the bread is stolen. */
export function playHeist(D,lv,{maxT=400,waves=1}={}){
  const B=D.Battle;D.result=null;D.timers.length=0;B.start(lv,[]);B.speed=1;let wait=0;
  while(!D.result&&B.t<maxT){
    D.tick();if(B.over)continue;wait-=DT;if(wait>0)continue;
    const live=B.dogs.filter(d=>!d.dead);
    if(live.length>=waves+(D.random()<.4?1:0)){wait=.5;continue;}
    const can=B.cards.filter(c=>c.t<=0&&c.cost<=B.crumbs);if(!can.length){wait=.3;continue;}
    const open=lv.lanes.filter(r=>B.loaves[r]),busy=open.filter(r=>live.some(d=>d.lane===r));
    const r=busy.length&&D.random()<.5?busy[Math.floor(D.random()*busy.length)]:open[Math.floor(D.random()*open.length)];
    const c=can[Math.floor(D.random()*can.length)];
    B.debug.place(c.id,6,r);wait=D.random()<.5?.6:2+D.random()*3;
  }
  return!!D.result?.win;
}

/** Plays one level to its end. Returns {win,t,goose,lost,kills,placed}. */
export function play(D,lv,{team,maxT=900,producers=7,onTick}={}){
  const B=D.Battle;
  D.result=null;D.timers.length=0;
  const cap=D.Save.capacity();
  B.start(lv,lv.forced||(lv.mode==='offered'?lv.offered:team||pickTeam(D,lv,cap)));
  B.speed=1;
  const placed={};let think=0,rest=0;
  const free=(id,c,r)=>!B.debug.tileOk(id,c,r);
  const put=(id,c,r)=>{if(B.debug.place(id,c,r)){placed[id]=(placed[id]||0)+1;return true;}return false;};
  const has=id=>B.cards.some(k=>k.id===id),ready=id=>B.cards.some(k=>k.id===id&&k.t<=0&&k.cost<=B.crumbs);
  const lanes=lv.lanes;
  const slotFor=(id,r,cols)=>cols.find(c=>free(id,c,r)&&!B.dogs.some(d=>!d.dead&&d.lane===r&&Math.abs(d.x-c)<0.9));
  const laneDps=r=>B.ducks.filter(e=>e.r===r).reduce((s,e)=>s+(DPS[e.id]||0),0);
  const inLane=r=>B.dogs.filter(d=>!d.dead&&d.lane===r);
  const danger=r=>{const dps=laneDps(r)+1;let worst=0;for(const d of inLane(r)){const front=B.ducks.filter(e=>e.r===r&&e.def.kind==='wall'&&e.x<d.x).length*30;const time=Math.max(.5,(d.x+.3)/(d.def.speed||.2)+front);worst=Math.max(worst,HP(d)/(dps*time));}return worst;};
  const back=[1,2,3,4,5],prod=[0,1];
  const act=()=>{
    const order=lanes.map(r=>({r,k:danger(r),dps:laneDps(r),hp:inLane(r).reduce((s,d)=>s+HP(d),0)})).sort((a,b)=>b.k-a.k);
    const close=B.dogs.filter(d=>!d.dead&&d.x<9);
    // bomb a cluster or a brute
    if(ready('boom'))for(const d of close){const near=close.filter(o=>Math.abs(o.x-d.x)<=1.4&&Math.abs(o.lane-d.lane)<=1).reduce((s,o)=>s+HP(o),0);if(near>(d.x<3?500:1100)){const c=Math.round(d.x-.2);for(const cc of[c-1,c])if(put('boom',cc,d.lane))return true;}}
    const hot=order[0];
    if(hot.k>.9){
      const near=inLane(hot.r).filter(d=>!d.burrow).sort((a,b)=>a.x-b.x)[0];
      if(near&&near.x<3.5&&B.qp>0){const e=B.ducks.find(e=>e.r===hot.r&&['puddle','double','frost','zappy','longbill','storm','lob'].includes(e.id)&&(e.id==='frost'||e.x<near.x+.3));if(e&&B.debug.qp(e.c,e.r))return true;}
      if(near&&ready('snap')&&near.x>4){const c=Math.floor(near.x-3.4);if(c>0&&free('snap',c,hot.r)&&put('snap',c,hot.r))return true;}
      if(near)for(const w of['reed','tall'])if(ready(w)&&!B.ducks.some(e=>e.r===hot.r&&e.def.kind==='wall'&&e.x<near.x)){const c=Math.floor(near.x-.7);for(const cc of[c,c-1])if(cc>=0&&free(w,cc,hot.r)&&put(w,cc,hot.r))return true;}
    }
    // rafts first on water
    const wet=lanes.filter(r=>B.water[r]);
    if(wet.length&&has('raft')&&ready('raft'))for(const r of wet.sort((a,b)=>danger(b)-danger(a))){const n=B.ducks.filter(e=>e.r===r&&e.id==='raft').length,used=B.ducks.filter(e=>e.r===r&&e.id!=='raft').length;if(n-used<1&&n<7){const c=[2,3,1,4,5,0,6].find(c=>free('raft',c,r));if(c!=null&&(B.waveIdx>=0||B.crumbs>75))return put('raft',c,r);}}
    const breads=B.ducks.filter(e=>e.id==='bread'||e.id==='sour').length,grower=has('bread')?'bread':has('sour')?'sour':null;
    const wantP=lanes.length===1?1:lanes.length===3?4:producers;
    const covered=order.every(o=>o.hp===0||o.dps>0);
    if(grower&&B.mode!=='budget'&&breads<wantP&&covered&&hot.k<.8){if(ready(grower))for(const c of prod)for(const r of lanes)if(free(grower,c,r))return put(grower,c,r);if(breads<Math.min(3,wantP)&&hot.k<.4)return false;}
    if(has('lantern')&&ready('lantern')&&B.waveIdx>=1&&covered){const n=B.ducks.filter(e=>e.id==='lantern');for(const r of[1,3])if(lanes.includes(r)&&!n.some(e=>e.r===r)){const c=slotFor('lantern',r,[5,4,6]);if(c!=null)return put('lantern',c,r);}}
    if(has('cocoa')&&ready('cocoa')&&B.waveIdx>=2&&covered&&(B.env.blizzard||lv.pool.samoyed)){const n=B.ducks.filter(e=>e.id==='cocoa');for(const r of[1,3])if(!n.some(e=>e.r===r)){const c=slotFor('cocoa',r,[5,4,3]);if(c!=null)return put('cocoa',c,r);}}
    // strengthen the lane that needs it most
    const need=order.slice().sort((a,b)=>(b.k*40-b.dps*.35+(b.hp?8:0))-(a.k*40-a.dps*.35+(a.hp?8:0)));
    const guns=B.team.filter(id=>DPS[id]&&id!=='thistle').sort((a,b)=>DPS[b]/D.DUCKS[b].cost-DPS[a]/D.DUCKS[a].cost);
    for(const o of need){
      const mine=B.ducks.filter(e=>e.r===o.r),n=mine.filter(e=>DPS[e.id]).length;
      if(n>=2&&ready('reed')&&!mine.some(e=>e.def.kind==='wall')){const c=slotFor('reed',o.r,[6,5,7]);if(c!=null)return put('reed',c,o.r);}
      const wantFrost=has('frost')&&n>=2&&!mine.some(e=>e.id==='frost');
      const wantAir=has('longbill')&&lv.pool.balloon&&n>=1&&!mine.some(e=>['longbill','storm','lob','zappy'].includes(e.id));
      if(wantAir&&!ready('longbill')&&hot.k<.8)return false;
      const list=wantAir?['longbill',...guns]:wantFrost?['frost',...guns]:guns.slice().sort((a,b)=>mine.filter(e=>e.id===a).length*6-mine.filter(e=>e.id===b).length*6+(DPS[b]-DPS[a])*.4);
      // straight shots pass under balloons
      const air=inLane(o.r).some(d=>d.flying)&&has('longbill')&&!mine.some(e=>['longbill','storm','lob','zappy'].includes(e.id));
      for(const id of list)if(ready(id)&&(!air||!['puddle','double','frost'].includes(id))){const c=slotFor(id,o.r,D.DUCKS[id].kind==='melee'?[5,4,3]:back);if(c!=null)return put(id,c,o.r);}
      if(o.k>.9)continue;
    }
    if(ready('snap')&&B.crumbs>250){for(const o of need){const c=slotFor('snap',o.r,[7,6]);if(c!=null&&!B.ducks.some(e=>e.r===o.r&&e.id==='snap'))return put('snap',c,o.r);}}
    return false;
  };
  // draft like a person: an attacker while there are few, otherwise the strongest boost
  const draftPick=()=>{const w=o=>o.duck?(DPS[o.duck]||6)+(B.cards.filter(c=>DPS[c.id]).length<4?20:0):{power:26,speed:26,cheap:16,quick:12,crumbs:18,tough:14,feather:15,goose:24}[o.perk];
    const o=B.draftOffers,best=o.map((x,i)=>[w(x),i]).sort((a,b)=>b[0]-a[0])[0][1];B.takeDraft(best);};
  let gateT=0;
  const belt=()=>{
    for(let i=0;i<B.belt.length;i++){
      const id=B.belt[i].id,k=D.DUCKS[id].kind;let spot=null;
      const by=lanes.slice().sort((a,b)=>(danger(b)*40-laneDps(b))-(danger(a)*40-laneDps(a)));
      if(k==='bomb'){const close=B.dogs.filter(d=>!d.dead&&d.x<8.5);for(const d of close)if(close.filter(o=>Math.abs(o.x-d.x)<=1.4&&Math.abs(o.lane-d.lane)<=1).reduce((s,o)=>s+HP(o),0)>(B.belt.length>6?300:800)||d.x<2){const c=Math.round(d.x-.3);if(free(id,c,d.lane))spot=[c,d.lane];}}
      else for(const r of by){const cols=k==='platform'?[2,3,1,4,5,0,6,7]:k==='wall'?[6,5,7]:k==='melee'?[5,4,3]:[1,2,3,4,0,5];const c=slotFor(id,r,cols);if(c!=null){if(k==='wall'&&B.ducks.some(e=>e.r===r&&e.def.kind==='wall'))continue;spot=[c,r];break;}}
      if(spot){B.belt.splice(i,1);B.debug.placeFree(id,...spot);placed[id]=(placed[id]||0)+1;return true;}
    }
    return false;
  };
  while(!D.result&&B.t<maxT){
    D.tick();
    if(B.over)continue;
    if(B.gate==='draft'){draftPick();continue;}
    if(B.gate==='ready'){gateT+=DT;if(gateT>14||B.crumbs<75){gateT=0;B.release();}}
    think-=DT;rest-=DT;
    if(think<=0){
      think=.3;
      B.pickups.slice().forEach(p=>{if(!p.done&&p.type!=='trophy'&&(p.landed?p.t>.4:p.sky&&p.t>2))B.debug.collect(p);});
      if(B.mode==='whack'&&!B.sel){const d=B.dogs.filter(d=>!d.dead&&!d.burrow&&d.x<9).sort((a,b)=>a.x-b.x)[0];if(d&&D.random()<.6)B.onClick((d.x+2)*100,(d.z+3)*100);}
      if(rest<=0&&(B.mode==='belt'?belt():act()))rest=.6;
    }
    onTick?.(B);
  }
  return{win:!!D.result?.win,reason:D.result?.reason,t:B.t,goose:B.stats.goose,lost:B.stats.lost,kills:B.stats.kills,coins:B.stats.coins,placed,wave:B.endlessWave||B.waveIdx+1,stuck:!D.result};
}
