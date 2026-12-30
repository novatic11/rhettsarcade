// Card Clash: the computer opponent. think() returns the next action for player p.
// It only looks at what a real player could see, and it never rolls dice of its own, so the server can play a
// battle back and get exactly the same opponent. level: 0 easy, 1 medium, 2 hard.
import {BATTLE,ACTIVE_ABILITIES,BENCH,HAND_MAX,team,hpLeft,maxHp,canPay,attackDamage,attackProblem,attackTargets,retreatProblem,retreatCost,playable,abilityUse,isBasic} from './clash-model.js';

const has=(a,k)=>a.fx.find(e=>e.k===k);
/** What an attack does on average to a Fighter. */
function expected(s,p,f,a,target){
 let base=a.dmg;const coins=has(a,'coins'),flip=has(a,'flip');if(coins)base*=coins.a[0]/2;if(flip)base+=flip.a[0]/2;
 let d=attackDamage(s,p,f,a,target,base);if(has(a,'miss'))d/=2;return f.mind==='cnf'?d/2:d;
}
/** The best damage a Fighter could do to `target` with this Energy. */
function threat(s,p,f,target,energy=f.e){
 if(!target)return 0;let best=0;for(const a of BATTLE[f.id].attacks)if(canPay(a.cost,energy))best=Math.max(best,expected(s,p,f,a,target));return best;
}
/** How many more Energy a Fighter needs for an attack (and whether type t helps). */
function lacking(a,energy){const left=[...energy];let typed=0,any=0;for(const c of a.cost)if(c!=='N'){const i=left.indexOf(c);if(i<0)typed++;else left.splice(i,1);}else any++;return {typed,total:typed+Math.max(0,any-left.length)};}
const mainAttack=f=>BATTLE[f.id].attacks.at(-1);
/** The strongest attack this Fighter will ever need, counting what it can grow into from hand or deck lists it owns. */
function goalAttack(s,p,f){
 let a=mainAttack(f);const me=s.players[p],known=[...me.hand,...me.deck];let id=f.id;
 for(let i=0;i<2;i++){const next=known.find(c=>BATTLE[c.id].from===id);if(!next)break;id=next.id;const b=BATTLE[id].attacks.at(-1);if(b.cost.length>=a.cost.length)a=b;}
 return a;
}
function worth(s,p,f){const c=BATTLE[f.id];return hpLeft(s,f)*.35+f.e.length*22+c.stage*18+(c.points>1?25:0)+c.attacks.at(-1).dmg*.2;}
/** How good a Fighter would be in the Active spot right now. */
function activeScore(s,p,f){
 const foe=s.players[1-p].active,hit=threat(s,p,f,foe),taken=foe?danger(s,p,f):0;let v=hit*1.1+hpLeft(s,f)*.45-BATTLE[f.id].retreat*4;
 if(foe&&hit>=hpLeft(s,foe))v+=90;if(taken>=hpLeft(s,f))v-=40*BATTLE[f.id].points;if(!hit)v-=f.e.length?5:15;return v;
}
/** What the opponent could do to a Fighter next turn, with one more Energy. */
function danger(s,p,f){
 const foe=s.players[1-p].active;if(!foe)return 0;const t=BATTLE[foe.id].type;return threat(s,1-p,foe,f,[...foe.e,t==='N'?'F':t]);
}
function bestAttack(s,p,level){
 const me=s.players[p],foe=s.players[1-p],f=me.active;let best=null;
 BATTLE[f.id].attacks.forEach((a,i)=>{
  if(attackProblem(s,p,i))return;const targets=attackTargets(s,p,i),any=has(a,'any'),snipe=has(a,'snipe'),hop=has(a,'hop');
  for(const u of any||snipe?targets||[null]:[null]){
   const on=any?team(foe).find(x=>x.u===u):foe.active,d=expected(s,p,f,a,on);let v=d;
   if(d>=hpLeft(s,on))v+=120*BATTLE[on.id].points;else if(on===foe.active)v+=5;
   if(snipe&&u!=null){const x=foe.bench.find(y=>y.u===u);v+=snipe.a[0]*.6+(snipe.a[0]>=hpLeft(s,x)?110*BATTLE[x.id].points:0)+x.dmg*.05;}
   for(const e of a.fx){const n=e.a[0]??1;if(e.k==='spread')for(const x of foe.bench)v+=n*.7+(n>=hpLeft(s,x)?110*BATTLE[x.id].points:0);
    else if(e.k==='heal')v+=Math.min(n,f.dmg)*.5;else if(e.k==='draw')v+=8*n;else if(['slp','cnf','par'].includes(e.k))v+=d>=hpLeft(s,foe.active)?0:20;else if(e.k==='psn')v+=foe.active.psn?0:18;else if(e.k==='brn')v+=foe.active.brn?0:22;
    else if(e.k==='self')v-=n>=hpLeft(s,f)?120*BATTLE[f.id].points:n*.4;else if(e.k==='toss')v-=n*12;else if(e.k==='tired')v-=25;else if(e.k==='brace')v+=n*.4;}
   let to=u;if(!any&&!snipe&&hop&&targets){const bench=[...me.bench].sort((x,y)=>activeScore(s,p,y)-activeScore(s,p,x))[0];to=level&&danger(s,p,f)>danger(s,p,bench)&&activeScore(s,p,bench)>activeScore(s,p,f)-30?bench.u:null;}
   if(!best||v>best.v)best={v,d,ko:d>=hpLeft(s,on),x:{t:'attack',i,...(to!=null?{on:to}:{})}};
  }
 });
 return best;
}
function energyMove(s,p,level){
 const me=s.players[p],t=me.now;if(!t)return null;let best=null;
 // Easy opponents spread their Energy around. Medium ones do it now and then.
 if((level===0&&s.turn%4<2||level===1&&s.turn%8<2)&&me.bench.length)return {t:'energy',on:me.bench[s.turn%me.bench.length].u};
 for(const f of team(me)){
  const goal=level?goalAttack(s,p,f):mainAttack(f),need=lacking(goal,f.e),now=lacking(mainAttack(f),f.e),helps=x=>x.total>0&&(x.typed===0||goal.cost.includes(t));
  let v=worth(s,p,f)*.1;
  if(helps(need))v+=45-need.total*4;else v-=30;if(goal.cost.includes(t))v+=8;
  if(f===me.active){v+=14;if(now.total===1&&helps(now))v+=30;if(level&&danger(s,p,f)>=hpLeft(s,f)&&now.total>1)v-=45;}
  if(BATTLE[f.id].points>1)v+=8;
  if(!best||v>best.v)best={v,f};
 }
 return best&&{t:'energy',on:best.f.u};
}
/** Scores playing one Item, Supporter, Tool or Place now. 0 means don't. */
function supportScore(s,p,card,level){
 const can=playable(s,p,card);if(!can.ok)return null;const c=BATTLE[card.id],me=s.players[p],foe=s.players[1-p],f=me.active,n=c.args[0];let v=0,on;
 const mine=u=>team(me).find(x=>x.u===u),pickBy=score=>{let b=null;for(const u of can.on){const y=score(u);if(!b||y>b.v)b={v:y,u};}on=b.u;return b.v;};
 const hitNow=threat(s,p,f,foe.active),left=hpLeft(s,foe.active);
 if(c.kind==='tool'){
  v=pickBy(u=>{const x=mine(u),b=BATTLE[x.id],front=x===f?12:0,w=worth(s,p,x)*.15;
   if(c.fx==='edge')return c.args[1]===b.type?30+front+w:-1;if(c.fx==='light')return b.retreat>1?15+w:3;return 22+front+w;});
 }else if(c.kind==='place'){
  const score=q=>team(s.players[q]).reduce((a,x)=>{const b=BATTLE[x.id];return a+(['edge','hp','shelter','mend'].includes(c.fx)?(b.type===n?10:0):c.fx==='stairs'?b.stage*8:c.fx==='slick'?b.retreat*2:1);},0);v=score(p)-score(1-p);if(s.place?.p===p)v-=12;
 }else switch(c.fx){
  case 'heal':v=pickBy(u=>{const x=mine(u),gain=Math.min(n,x.dmg);return gain<Math.min(n,20)?0:gain+(x===f?10:0)+(x===f&&danger(s,p,x)>=hpLeft(s,x)&&danger(s,p,x)<hpLeft(s,x)+gain?40:0);});break;
  case 'cure':v=f.mind?45:f.brn||f.psn?35:f.dmg>=n?22:0;break;
  case 'draw':v=60;break;case 'comeback':v=70;break;case 'gamble':v=52;break;case 'redeal':v=me.hand.length<=3?50-me.hand.length*9:0;break;
  case 'find':v=me.hand.length<HAND_MAX-1?(me.bench.length<BENCH||n!=='basic'?65:15):0;break;case 'findevo':case 'recycle':v=me.hand.length<HAND_MAX-1?58:0;break;
  case 'guard':v=danger(s,p,f)>=hpLeft(s,f)&&danger(s,p,f)-n<hpLeft(s,f)?48:8;break;
  case 'power':{const t=c.args[1]||'N';if((t==='N'||t===BATTLE[f.id].type)&&hitNow>0)v=hitNow<left&&hitNow+n>=left?100:level<2?18:0;break;}
  case 'flood':case 'charge':case 'coincharge':v=30+pickBy(u=>{const x=mine(u);return lacking(goalAttack(s,p,x),x.e).total*12+(x===f?8:0);});break;
  case 'dash':v=0;break;
  case 'gust':v=hitNow>0&&foe.active.e.length>=2&&hitNow<left?34:0;break;
  case 'lure':v=pickBy(u=>{const x=foe.bench.find(y=>y.u===u);return threat(s,p,f,x)>=hpLeft(s,x)&&hitNow<left?95*BATTLE[x.id].points:0;});break;
  case 'disrupt':v=foe.hand.length>n+1?32+foe.hand.length*3:0;break;case 'disruptcoin':v=20;break;
  case 'bounce':v=level&&f.dmg>=maxHp(s,f)*.6&&f.e.length<2&&me.bench.some(x=>threat(s,p,x,foe.active)>0)?66:0;break;
  case 'swap':v=level&&me.bench.length&&!hitNow&&pickBy(u=>activeScore(s,p,mine(u)))>activeScore(s,p,f)+45?40:0;break;
  case 'candy':v=80+pickBy(u=>worth(s,p,mine(u))*.1);break;
  case 'ping':v=hitNow<left&&hitNow+n>=left?90:24;break;case 'blast':v=30+pickBy(u=>{const x=team(foe).find(y=>y.u===u);return n>=hpLeft(s,x)?100:x===foe.active&&hitNow<left&&hitNow+n>=left?80:0;});break;
  case 'trap':v=foe.active.mind&&!['psn','brn'].includes(n)?0:28;break;case 'snip':v=26;break;case 'peek':v=55;break;
 }
 return v>0?{v,x:{t:'play',u:card.u,...(can.on?{on}:{})}}:null;
}
function abilityMove(s,p){
 const me=s.players[p],foe=s.players[1-p];
 for(const f of team(me)){const c=BATTLE[f.id],a=c.ability;if(!a||!ACTIVE_ABILITIES.has(a.fx))continue;const use=abilityUse(s,p,f);if(!use.ok)continue;
  if(a.fx==='drag'){const hit=u=>{const x=foe.bench.find(y=>y.u===u);return threat(s,p,f,x)>=hpLeft(s,x);};const u=use.on.find(hit);if(u&&threat(s,p,f,foe.active)<hpLeft(s,foe.active))return {t:'ability',u:f.u,on:u};continue;}
  if(a.fx==='spark'&&(hpLeft(s,f)<=70||lacking(mainAttack(f),f.e).total===0))continue;
  if(a.fx==='charge'){const on=[...me.bench].sort((x,y)=>lacking(goalAttack(s,p,y),y.e).total-lacking(goalAttack(s,p,x),x.e).total)[0];return {t:'ability',u:f.u,on:on.u};}
  return {t:'ability',u:f.u};
 }
 return null;
}
/** The next action for player p, who must have one to make. */
export function think(s,p,level=2){
 const me=s.players[p],foe=s.players[1-p];
 if(s.phase==='setup'){
  const basics=me.hand.filter(c=>isBasic(c.id)),grows=c=>me.hand.some(h=>BATTLE[h.id].from===c.id)?1:0;
  const score=c=>{const b=BATTLE[c.id];return b.hp*.5+(b.attacks[0].cost.length===1?25:0)-b.retreat*8-(b.points>1?30:0)-(level?grows(c)*12:0);};
  basics.sort((a,b)=>score(b)-score(a)||a.u-b.u);return {t:'setup',active:basics[0].u,bench:basics.slice(1,1+BENCH).map(c=>c.u)};
 }
 if(s.pending.length)return {t:'promote',to:[...me.bench].sort((a,b)=>activeScore(s,p,b)-activeScore(s,p,a)||a.u-b.u)[0].u};
 const f=me.active;
 // Fighters first: they're what everything else is for.
 for(const c of me.hand)if(BATTLE[c.id].kind==='fighter'&&!BATTLE[c.id].stage&&playable(s,p,c).ok&&(me.bench.length<BENCH-1||level<1||BATTLE[c.id].evolves||BATTLE[c.id].points>1))return {t:'play',u:c.u};
 for(const c of me.hand)if(BATTLE[c.id].stage&&(level||s.turn%4>1)){const can=playable(s,p,c);if(can.ok)return {t:'play',u:c.u,on:[...can.on].sort((a,b)=>worth(s,p,team(me).find(x=>x.u===b))+(b===f.u?20:0)-worth(s,p,team(me).find(x=>x.u===a))-(a===f.u?20:0))[0]};}
 // Easy opponents hold on to some of their cards without noticing.
 const plays=me.hand.filter(c=>BATTLE[c.id].kind!=='fighter'&&!(level===0&&(c.u+s.turn)%3!==0)).map(c=>supportScore(s,p,c,level)).filter(Boolean).sort((a,b)=>b.v-a.v||a.x.u-b.x.u),needsHit=x=>BATTLE[me.hand.find(c=>c.u===x.x.u).id].fx==='power';
 const early=plays.find(x=>!needsHit(x)&&x.v>=(level?14:5));if(early)return early.x;
 const energy=energyMove(s,p,level);if(energy)return energy;
 const ability=(level||s.turn%2===0)&&abilityMove(s,p);if(ability)return ability;
 // Swap out a Fighter that can't do anything useful, or that would be Knocked Out for nothing.
 if(level&&!retreatProblem(s,p)){
  const best=[...me.bench].sort((a,b)=>activeScore(s,p,b)-activeScore(s,p,f)-(activeScore(s,p,a)-activeScore(s,p,f))||a.u-b.u)[0],mine=threat(s,p,f,foe.active),theirs=threat(s,p,best,foe.active),cost=retreatCost(s,p);
  const kills=theirs>=hpLeft(s,foe.active)&&mine<hpLeft(s,foe.active),doomed=danger(s,p,f)>=hpLeft(s,f)&&mine<hpLeft(s,foe.active)&&danger(s,p,best)<hpLeft(s,best);
  if(theirs>0&&(kills||mine<=0||level===2&&doomed&&f.dmg>0&&theirs>=mine*.6)&&(cost<=1||kills||mine<=0||f.mind))return {t:'retreat',to:best.u};
 }
 const late=plays.find(x=>x.v>=(level?14:5));if(late)return late.x;
 const attack=bestAttack(s,p,level);
 return attack&&attack.v>-60?attack.x:{t:'end'};
}
