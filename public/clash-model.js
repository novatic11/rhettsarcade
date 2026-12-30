// Card Clash: battle cards, deck rules and the whole rules engine.
// Shared by the launcher and the server. A battle is a plain object, every random result comes from the seed
// inside it, and act() is the only thing that changes it. The same seed and the same actions always give the
// same battle, which is how friends stay in step and how the server checks a win by playing it back.
import {CARD} from './cards-model.js';
import {CLASH_DATA} from './clash-cards.js';

export const TYPES={
 F:{name:'Blaze',color:'#ff6a3d',ink:'#4a1204',weak:'W'},W:{name:'Tide',color:'#3fa7ff',ink:'#04264a',weak:'L'},G:{name:'Bloom',color:'#58c25a',ink:'#0b330e',weak:'F'},
 L:{name:'Volt',color:'#ffd02e',ink:'#4a3600',weak:'S'},P:{name:'Mystic',color:'#c06bff',ink:'#2d0a4a',weak:'D'},S:{name:'Brawl',color:'#d98a4e',ink:'#401d06',weak:'P'},
 D:{name:'Shade',color:'#5b6b96',ink:'#e9edff',weak:'G'},M:{name:'Steel',color:'#a9bccb',ink:'#1c2a36',weak:'F'},N:{name:'Neutral',color:'#e9e4d6',ink:'#3a3527',weak:'S'}
};
export const ENERGY=['F','W','G','L','P','S','D','M'];
export const DECK_SIZE=20,MAX_COPIES=2,POINTS_TO_WIN=3,BENCH=3,HAND_MAX=10,TURN_LIMIT=30,WEAKNESS=20,OPENING_HAND=5;
export const KINDS={fighter:'Fighter',item:'Item',supporter:'Supporter',tool:'Tool',place:'Place'};
export const STATUS={psn:'Poisoned',brn:'Burned',slp:'Asleep',par:'Paralyzed',cnf:'Confused'};

// ---------- Battle cards ----------
const effect=t=>{const [k,...a]=t.split(':');return {k,a:a.map(x=>/^\d+$/.test(x)?Number(x):x)};};
const costOf=(type,n)=>type==='N'?Array(n).fill('N'):[[],[type],[type,'N'],[type,type,'N'],[type,type,'N','N']][n];
const jitter=id=>{let h=7;for(const c of id)h=(h*33+c.charCodeAt(0))>>>0;return h%3-1;};
const ten=n=>Math.max(0,Math.round(n/10)*10);
const n0=(e,k)=>{const x=e.find(y=>y.k===k);return x?x.a[0]??1:0;};
function parse(){
 const out={};
 for(const [pack,block]of Object.entries(CLASH_DATA))for(const line of block.trim().split('\n')){
  const support=line.match(/^(\S+) =(item|supporter|tool|place) (\S+)$/);
  if(support){const e=effect(support[3]);out[pack+'-'+support[1]]={kind:support[2],fx:e.k,args:e.a};continue;}
  const [head,...parts]=line.split(' | '),h=head.split(' '),card={kind:'fighter',type:h[1],attacks:[],ability:null,from:null,retreat:null};
  for(const x of h.slice(2)){if(x[0]==='<')card.from=pack+'-'+x.slice(1);else if(x.startsWith('r:'))card.retreat=Number(x.slice(2));}
  for(const part of parts){
   if(part[0]==='!'){const words=part.slice(2).split(' '),e=effect(words.pop());card.ability={name:words.join(' '),fx:e.k,n:e.a[0]??0};continue;}
   const m=part.match(/^(.+?) ([1-4])((?: [a-z]+(?::\d+)?)*)$/);if(!m)throw Error('Bad Card Clash line: '+line);
   card.attacks.push({name:m[1],size:Number(m[2]),fx:m[3].trim()?m[3].trim().split(' ').map(effect):[]});
  }
  out[pack+'-'+h[0]]=card;
 }
 return out;
}
// What each attack effect is worth in damage. An attack pays for what it does.
const PRICE={draw:n=>10*n,hold:()=>10,heal:n=>n/2,psn:()=>10,brn:()=>20,slp:()=>20,par:()=>10,cnf:()=>20,flip:n=>n/2-10,snipe:n=>n/2,spread:n=>n,grow:()=>20,pack:n=>n,bully:n=>n/2,rage:n=>n/2-10,hop:()=>0,push:()=>10,snap:()=>10,brace:n=>n/2,any:()=>20,disrupt:()=>10,self:n=>-n,toss:n=>-20*n,tired:()=>-40};
const ATTACK={lone:[0,20,50,80,110],young:[0,20,40,50,70],one:[0,30,60,90,120],two:[0,50,90,120,150],apex0:[0,40,70,100,140],apex1:[0,40,80,120,160],apex2:[0,50,100,140,180],prime:[0,50,80,120,170]};
function finish(raw){
 const evolves=new Set(Object.values(raw).map(c=>c.from).filter(Boolean)),out={};
 const stageOf=id=>raw[id].from?1+stageOf(raw[id].from):0;
 for(const [id,c]of Object.entries(raw)){
  const card=CARD[id];if(!card)throw Error('Card Clash has an unknown card: '+id);
  const b={id,name:card.name,tier:card.tier,...c};out[id]=b;
  if(c.kind!=='fighter')continue;
  b.stage=stageOf(id);b.evolves=evolves.has(id);b.points=card.tier==='s'?3:'lm'.includes(card.tier)?2:1;b.weak=TYPES[c.type].weak;
  const up={c:0,u:0,r:10,e:20,l:0,m:10,s:0}[card.tier];
  b.hp=b.points===3?180:b.points===2?[140,160,180][b.stage]+up:b.stage===2?150+up:b.stage===1?(b.evolves?90:110)+up:b.evolves?60+up:80+up+(card.tier==='u'?10:0);
  b.hp+=jitter(id)*10-(c.ability&&b.points===1?10:0);
  b.retreat??=b.hp<=80?1:b.hp<=140?2:3;
  const table=ATTACK[b.points===3?'prime':b.points===2?'apex'+b.stage:b.stage===2?'two':b.stage===1?'one':b.evolves?'young':'lone'],bonus=b.points===1&&!b.evolves&&'re'.includes(card.tier)?10:0;
  b.attacks=c.attacks.map((a,i)=>{
   let dmg=table[a.size]+(a.size>1?bonus:0)-(c.attacks.length>1&&i===0?10:0)-(c.ability&&b.points===1&&a.size>1?10:0);
   for(const e of a.fx)dmg-=(PRICE[e.k]?.(e.a[0]??1))||0;
   const coins=n0(a.fx,'coins'),miss=a.fx.some(e=>e.k==='miss');
   // Coin attacks do a little more on average than steady ones, because they can also do nothing.
   if(coins)dmg=Math.max(10,ten(dmg*2.2/coins));else if(miss)dmg=ten(dmg*1.8);else dmg=Math.max(a.size===1&&a.fx.length?10:20,ten(dmg));
   return {name:a.name,cost:costOf(c.type,a.size),dmg,fx:a.fx};
  });
 }
 return out;
}
/** Every card's battle side, by card id. */
export const BATTLE=finish(parse());
export const isBasic=id=>BATTLE[id]?.kind==='fighter'&&BATTLE[id].stage===0;
/** Cards everyone can put in a deck (up to two each) without owning them. */
export const HOUSE=['bfs-almond-water','bfs-empty-mall','bfs-radio-operator','bfs-the-office','bfs-found-footage-cameraman','bfs-school-hallway','so2-pip','dvd-mutt','tf-pipit','arc-you'];
/** Changes whenever a card or a rule does, so a battle is never judged by different rules than it was played with. */
export const RULES=(()=>{let h=2166136261;for(const ch of JSON.stringify(BATTLE)+'rules-1'){h^=ch.charCodeAt(0);h=Math.imul(h,16777619);}return (h>>>0).toString(36);})();

// ---------- Card text ----------
const typed=t=>t==='N'?'Neutral':TYPES[t].name,plural=(n,w)=>n===1?'a '+w:n+' '+w+'s';
const ATTACK_TEXT={
 draw:n=>`Draw ${plural(n,'card')}.`,hold:()=>'The Defending Fighter can’t retreat next turn.',heal:n=>`Heal ${n} damage from this Fighter.`,psn:()=>'Your opponent’s Active Fighter is now Poisoned.',brn:()=>'Your opponent’s Active Fighter is now Burned.',slp:()=>'Your opponent’s Active Fighter is now Asleep.',cnf:()=>'Your opponent’s Active Fighter is now Confused.',
 par:()=>'Flip a coin. If heads, your opponent’s Active Fighter is now Paralyzed.',flip:n=>`Flip a coin. If heads, this attack does ${n} more damage.`,coins:(n,d)=>`Flip ${n} coins. This attack does ${d} damage for each heads.`,miss:()=>'Flip a coin. If tails, this attack does nothing.',snipe:n=>`Also does ${n} damage to 1 of your opponent’s Benched Fighters.`,spread:n=>`Also does ${n} damage to each of your opponent’s Benched Fighters.`,
 grow:n=>`Does ${n} more damage for each extra Energy on this Fighter.`,pack:n=>`Does ${n} more damage for each of your Benched Fighters.`,bully:n=>`If your opponent’s Active Fighter already has damage on it, this attack does ${n} more.`,rage:n=>`If this Fighter has damage on it, this attack does ${n} more.`,hop:()=>'You may switch this Fighter with one on your Bench.',push:()=>'Switch out your opponent’s Active Fighter. (Your opponent picks the new one.)',
 snap:()=>'Flip a coin. If heads, discard a random Energy from your opponent’s Active Fighter.',brace:n=>`Next turn, this Fighter takes ${n} less damage from attacks.`,any:(n,d)=>`This attack does ${d} damage to 1 of your opponent’s Fighters.`,disrupt:()=>'Your opponent shuffles a random card from their hand into their deck.',self:n=>`This Fighter also does ${n} damage to itself.`,toss:n=>`Discard ${n} Energy from this Fighter.`,tired:()=>'During your next turn, this Fighter can’t attack.'};
export const attackText=a=>a.fx.map(e=>ATTACK_TEXT[e.k](e.a[0]??1,a.dmg)).join(' ');
const ABILITY_TEXT={
 guard:n=>`This Fighter takes ${n} less damage from attacks.`,thorns:n=>`If this Fighter is Active and damaged by an attack, do ${n} damage to the attacker.`,boom:n=>`If this Fighter is Active and Knocked Out by an attack, do ${n} damage to the attacker.`,aura:(n,t)=>`Attacks used by your ${typed(t)} Fighters do ${n} more damage to your opponent’s Active Fighter.`,
 salve:n=>`Once during your turn, you may heal ${n} damage from each of your Fighters.`,mend:n=>`At the end of your turn, heal ${n} damage from this Fighter.`,zap:n=>`Once during your turn, you may do ${n} damage to your opponent’s Active Fighter.`,charge:(n,t)=>`Once during your turn, you may flip a coin. If heads, attach a ${t==='N'?'random':typed(t)} Energy to 1 of your Benched Fighters.`,
 spark:(n,t)=>`Once during your turn, if this Fighter is Active, you may attach a ${typed(t)} Energy to it. If you do, it takes 30 damage.`,slip:()=>'If this Fighter has any Energy, it has no Retreat Cost.',anchor:()=>'While this Fighter is Active, your opponent’s Active Fighter’s Retreat Cost is 1 more.',drag:()=>'Once during your turn, if this Fighter is Active, you may switch in 1 of your opponent’s Benched Basic Fighters.',
 cheer:()=>'Once during your turn, if this Fighter is Active, you may draw a card.',calm:()=>'This Fighter can’t be affected by any Special Conditions.',chill:()=>'If this Fighter is Active at the end of your opponent’s turn, their Active Fighter takes 10 damage.'};
export const ACTIVE_ABILITIES=new Set(['salve','zap','charge','spark','drag','cheer']);
export const abilityText=c=>c.ability?ABILITY_TEXT[c.ability.fx](c.ability.n,c.type):'';
const who=t=>!t||t==='N'?'your Fighters':'your '+typed(t)+' Fighters';
const TRAP_WORD={psn:'Poisoned',brn:'Burned',slp:'Asleep',cnf:'Confused',par:'Paralyzed'};
const SUPPORT_TEXT={
 heal:(n,t)=>`Heal ${n} damage from 1 of ${who(t)}.`,cure:n=>`Heal ${n} damage from your Active Fighter and cure its Special Conditions.`,draw:n=>`Draw ${n} cards.`,redeal:n=>`Shuffle your hand into your deck, then draw ${n} cards.`,gamble:n=>`Flip ${n} coins. Draw a card for each heads.`,comeback:n=>`You can play this only if your opponent has more points than you. Draw ${n} cards.`,
 find:t=>`Put a random ${t==='basic'?'Basic ':t==='any'?'':typed(t)+' '}Fighter from your deck into your hand.`,findevo:()=>'Put a random Fighter that evolves from another from your deck into your hand.',recycle:()=>'Put a random Fighter from your discard pile into your hand.',
 guard:n=>`During your opponent’s next turn, all of your Fighters take ${n} less damage from attacks.`,power:(n,t)=>`This turn, attacks used by ${who(t)} do ${n} more damage to your opponent’s Active Fighter.`,flood:t=>`Choose 1 of your ${typed(t)} Fighters and flip a coin until you get tails. For each heads, attach a ${typed(t)} Energy to it.`,
 coincharge:t=>`Flip a coin. If heads, attach a ${t==='N'?'random':typed(t)} Energy to 1 of your Benched ${t==='N'?'':typed(t)+' '}Fighters.`,charge:()=>'Attach a random Energy to 1 of your Benched Fighters.',dash:n=>`This turn, your Active Fighter’s Retreat Cost is ${n} less.`,
 gust:()=>'Switch out your opponent’s Active Fighter. (Your opponent picks the new one.)',lure:()=>'Switch in 1 of your opponent’s Benched Fighters that has damage on it.',disrupt:n=>`Your opponent shuffles their hand into their deck and draws ${n} cards.`,disruptcoin:()=>'Flip a coin. If heads, your opponent shuffles a random card from their hand into their deck.',
 bounce:()=>'Put your Active Fighter, and every Fighter card under it, into your hand.',swap:()=>'Flip a coin. If heads, switch your Active Fighter with 1 of your Benched Fighters.',candy:()=>'Choose 1 of your Basic Fighters. If the Stage 2 it grows into is in your hand, evolve it straight away. You can’t use this on your first turn or on a Fighter played this turn.',
 ping:n=>`Do ${n} damage to your opponent’s Active Fighter.`,blast:n=>`Do ${n} damage to 1 of your opponent’s Fighters.`,trap:s=>`Flip a coin. If heads, your opponent’s Active Fighter is now ${TRAP_WORD[s]}.`,snip:()=>'Flip a coin. If heads, discard a random Energy from your opponent’s Active Fighter.',peek:()=>'Look at your opponent’s hand, then draw a card.'};
const TOOL_TEXT={hp:n=>`The Fighter this is attached to gets +${n} HP.`,plate:n=>`The Fighter this is attached to takes ${n} less damage from attacks.`,edge:(n,t)=>`If this is attached to a ${typed(t)} Fighter, its attacks do ${n} more damage to your opponent’s Active Fighter.`,light:n=>`The Retreat Cost of the Fighter this is attached to is ${n} less.`,balm:n=>`At the end of your turn, heal ${n} damage from the Fighter this is attached to.`,spikes:n=>`If the Fighter this is attached to is Active and damaged by an attack, do ${n} damage to the attacker.`,boom:n=>`If the Fighter this is attached to is Active and Knocked Out by an attack, do ${n} damage to the attacker.`,apex:n=>`Attacks used by the Fighter this is attached to do ${n} more damage to an Active Apex Fighter.`,venom:()=>'If the Fighter this is attached to is Active and damaged by an attack, the attacker is now Poisoned.',charm:()=>'The Fighter this is attached to can’t be affected by any Special Conditions.'};
const PLACE_TEXT={edge:t=>`Attacks used by ${typed(t)} Fighters (both players’) do 10 more damage to the Active Fighter.`,hp:t=>`${typed(t)} Fighters (both players’) get +20 HP.`,shelter:t=>`${typed(t)} Fighters (both players’) take 10 less damage from attacks.`,mend:t=>`At the end of each turn, heal 10 damage from that player’s Active ${typed(t)} Fighter.`,slick:()=>'Every Active Fighter’s Retreat Cost is 1 less.',stairs:()=>'Attacks used by evolved Fighters (both players’) do 10 more damage to the Active Fighter.',frantic:()=>'Every attack (both players’) does 20 more damage to the Active Fighter.',dry:()=>'Damage can’t be healed (both players).',harsh:()=>'Poison and Burn do 10 more damage (both players).'};
/** What a non-Fighter card does. */
export const supportText=c=>(c.kind==='tool'?TOOL_TEXT:c.kind==='place'?PLACE_TEXT:SUPPORT_TEXT)[c.fx](...c.args);

// ---------- Decks ----------
/** Counts by card id. */
export const tally=cards=>{const m=new Map();for(const id of cards)m.set(id,(m.get(id)||0)+1);return m;};
/** What's wrong with a deck, or ''. `owned` (a Map of card id to copies) is optional. */
export function deckProblem(deck,owned=null){
 if(!deck||!Array.isArray(deck.cards)||!Array.isArray(deck.energy))return 'That isn’t a deck.';
 if(deck.cards.some(id=>typeof id!=='string'||!Object.hasOwn(BATTLE,id)))return 'This deck has a card that can’t battle.';
 if(!deck.energy.length||deck.energy.length>3||new Set(deck.energy).size!==deck.energy.length||deck.energy.some(e=>!ENERGY.includes(e)))return 'Pick one to three kinds of Energy.';
 if(deck.cards.length!==DECK_SIZE)return deck.cards.length<DECK_SIZE?'Add '+(DECK_SIZE-deck.cards.length)+' more '+(DECK_SIZE-deck.cards.length===1?'card.':'cards.'):'Take out '+(deck.cards.length-DECK_SIZE)+'. A deck is '+DECK_SIZE+' cards.';
 const names=new Map();for(const id of deck.cards)names.set(BATTLE[id].name,(names.get(BATTLE[id].name)||0)+1);
 for(const [name,n]of names)if(n>MAX_COPIES)return 'Only '+MAX_COPIES+' cards named '+name+' can go in a deck.';
 if(!deck.cards.some(isBasic))return 'Add at least one Basic Fighter.';
 if(owned)for(const [id,n]of tally(deck.cards))if(n>(owned.get(id)||0)+(HOUSE.includes(id)?MAX_COPIES:0))return 'You don’t have '+(n>1?n+' copies of ':'')+BATTLE[id].name+'.';
 return '';
}

// ---------- Dice ----------
function roll(s,n){s.rng=(s.rng+0x6D2B79F5)>>>0;let t=s.rng;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return Math.floor(((t^t>>>14)>>>0)/4294967296*n);}
function shuffle(s,list){for(let i=list.length-1;i>0;i--){const j=roll(s,i+1);[list[i],list[j]]=[list[j],list[i]];}}

// ---------- Setup ----------
/** Starts a battle. decks: two {cards,energy}. */
export function newBattle(seed,decks){
 const s={rng:seed>>>0,turn:0,cur:0,first:0,phase:'setup',after:null,pending:[],place:null,uid:0,winner:null,why:'',ko:null,players:[]};
 for(const d of decks){
  const p={energy:[...d.energy],deck:d.cards.map(id=>({u:++s.uid,id})),hand:[],discard:[],active:null,bench:[],points:0,ready:false,now:null,next:null,supporter:false,placed:false,retreated:false,dash:0,power:null,guard:null};
  shuffle(s,p.deck);
  // The opening hand always has a Basic Fighter in it.
  p.hand=p.deck.splice(0,OPENING_HAND);
  if(!p.hand.some(c=>isBasic(c.id))){const at=p.deck.findIndex(c=>isBasic(c.id)),swap=roll(s,p.hand.length);[p.hand[swap],p.deck[at]]=[p.deck[at],p.hand[swap]];shuffle(s,p.deck);}
  s.players.push(p);
 }
 s.first=s.cur=roll(s,2);
 for(const p of s.players)p.next=p.energy[roll(s,p.energy.length)];
 return s;
}
const fighter=(card,turn)=>({u:card.u,id:card.id,under:[],dmg:0,e:[],tool:null,psn:false,brn:false,mind:null,mindAt:0,born:turn,grew:0,used:0,held:0,tired:0,brace:null});

// ---------- Reading the board ----------
export const team=p=>p.active?[p.active,...p.bench]:[...p.bench];
export const findFighter=(s,u)=>{for(let i=0;i<2;i++){const f=team(s.players[i]).find(x=>x.u===u);if(f)return {p:i,f};}return null;};
const placeFx=(s,k)=>s.place&&BATTLE[s.place.id].fx===k?(BATTLE[s.place.id].args[0]??true):null;
const toolN=(f,k)=>f.tool&&BATTLE[f.tool.id].fx===k?(BATTLE[f.tool.id].args[0]??1):0;
const abilityN=(f,k)=>{const a=BATTLE[f.id].ability;return a&&a.fx===k?a.n||1:0;};
export function maxHp(s,f){const c=BATTLE[f.id];return c.hp+toolN(f,'hp')+(placeFx(s,'hp')===c.type?20:0);}
export const hpLeft=(s,f)=>Math.max(0,maxHp(s,f)-f.dmg);
export function retreatCost(s,p,f=s.players[p].active){
 if(!f)return 0;if(abilityN(f,'slip')&&f.e.length)return 0;const foe=s.players[1-p].active;
 return Math.max(0,BATTLE[f.id].retreat+(foe&&abilityN(foe,'anchor')?1:0)-toolN(f,'light')-(placeFx(s,'slick')?1:0)-s.players[p].dash);
}
export function canPay(cost,energy){
 const have={};for(const e of energy)have[e]=(have[e]||0)+1;let any=0;
 for(const c of cost)if(c==='N')any++;else if(have[c]>0)have[c]--;else return false;
 return Object.values(have).reduce((a,b)=>a+b,0)>=any;
}
const immune=f=>!!(abilityN(f,'calm')||toolN(f,'charm'));
/** Damage one attack would do to a Fighter, before any coins. opts.base replaces the printed damage. */
export function attackDamage(s,p,f,a,target,base=a.dmg){
 const me=s.players[p],foe=s.players[1-p],c=BATTLE[f.id],t=BATTLE[target.id],toActive=target===foe.active;let d=base;
 for(const e of a.fx){const n=e.a[0]??1;if(e.k==='grow')d+=n*Math.max(0,f.e.length-a.cost.length);else if(e.k==='pack')d+=n*me.bench.length;else if(e.k==='bully'&&target.dmg>0)d+=n;else if(e.k==='rage'&&f.dmg>0)d+=n;}
 if(d<=0)return 0;
 if(toActive){
  const auras=new Map();for(const x of team(me)){const y=BATTLE[x.id];if(y.ability?.fx==='aura'&&y.type===c.type)auras.set(y.name,y.ability.n);}for(const n of auras.values())d+=n;
  if(me.power&&(me.power.t==='N'||me.power.t===c.type))d+=me.power.n;
  if(f.tool){const tool=BATTLE[f.tool.id];if(tool.fx==='edge'&&tool.args[1]===c.type)d+=tool.args[0];if(tool.fx==='apex'&&t.points>1)d+=tool.args[0];}
  if(placeFx(s,'edge')===c.type)d+=10;if(placeFx(s,'stairs')&&c.stage>0)d+=10;if(placeFx(s,'frantic'))d+=20;
  if(t.weak===c.type)d+=WEAKNESS;
 }
 d-=abilityN(target,'guard')+toolN(target,'plate');if(placeFx(s,'shelter')===t.type)d-=10;
 if(target.brace&&target.brace.until===s.turn)d-=target.brace.n;if(foe.guard&&foe.guard.until===s.turn)d-=foe.guard.n;
 return Math.max(0,d);
}
/** Why this attack can't be used right now, or ''. */
export function attackProblem(s,p,i){
 const f=s.players[p].active,a=f&&BATTLE[f.id].attacks[i];if(!a)return 'No attack.';
 if(s.phase!=='main'||s.cur!==p||s.pending.length)return 'It isn’t your turn.';
 if(f.mind==='slp')return 'This Fighter is Asleep.';if(f.mind==='par')return 'This Fighter is Paralyzed.';if(f.tired===s.turn)return 'This Fighter is resting this turn.';
 return canPay(a.cost,f.e)?'':'Not enough Energy.';
}
export function retreatProblem(s,p){
 const me=s.players[p],f=me.active;if(!f||s.phase!=='main'||s.cur!==p||s.pending.length)return 'It isn’t your turn.';
 if(me.retreated)return 'You already retreated this turn.';if(!me.bench.length)return 'Your Bench is empty.';
 if(f.mind==='slp')return 'This Fighter is Asleep.';if(f.mind==='par')return 'This Fighter is Paralyzed.';if(f.held===s.turn)return 'This Fighter can’t retreat this turn.';
 return f.e.length>=retreatCost(s,p)?'':'Not enough Energy to retreat.';
}
export function evolveTargets(s,p,id){
 const c=BATTLE[id];if(c.kind!=='fighter'||!c.from||s.turn<=2)return [];
 return team(s.players[p]).filter(f=>f.id===c.from&&f.born<s.turn&&f.grew<s.turn).map(f=>f.u);
}
const candyFor=(s,p,f)=>f.born<s.turn&&s.turn>2&&BATTLE[f.id].stage===0?s.players[p].hand.find(h=>{const c=BATTLE[h.id];return c.stage===2&&BATTLE[c.from].from===f.id;}):null;
const finder=t=>c=>{const b=BATTLE[c.id];return b.kind==='fighter'&&(t==='any'||(t==='basic'?b.stage===0:t==='evo'?b.stage>0:b.type===t));};

// Items and Supporters. pick(): Fighters it can be used on (null when it needs no choice). can(): '' or why not.
const always=()=>'',hurt=(s,f)=>f.dmg>0&&!placeFx(s,'dry');
const PLAY={
 heal:{pick:(s,p,n,t)=>team(s.players[p]).filter(f=>hurt(s,f)&&(!t||t==='N'||BATTLE[f.id].type===t)),run:(s,p,on,n)=>heal(s,on,n)},
 cure:{can:(s,p)=>{const f=s.players[p].active;return f&&(hurt(s,f)||f.psn||f.brn||f.mind)?'':'Your Active Fighter is fine.';},run:(s,p,on,n)=>{const f=s.players[p].active;cure(f);heal(s,f,n);}},
 draw:{can:(s,p)=>s.players[p].deck.length?'':'Your deck is empty.',run:(s,p,on,n)=>draw(s,p,n)},
 redeal:{can:always,run:(s,p,on,n)=>{const me=s.players[p];me.deck.push(...me.hand.splice(0));shuffle(s,me.deck);draw(s,p,n);}},
 gamble:{can:(s,p)=>s.players[p].deck.length?'':'Your deck is empty.',run:(s,p,on,n)=>draw(s,p,flips(s,n,p))},
 comeback:{can:(s,p)=>s.players[1-p].points>s.players[p].points?'':'Your opponent needs more points than you.',run:(s,p,on,n)=>draw(s,p,n)},
 find:{can:(s,p,t)=>s.players[p].deck.some(finder(t))?'':'There’s none left in your deck.',run:(s,p,on,t)=>fetchCard(s,p,'deck',finder(t))},
 findevo:{can:(s,p)=>s.players[p].deck.some(finder('evo'))?'':'There’s none left in your deck.',run:(s,p)=>fetchCard(s,p,'deck',finder('evo'))},
 recycle:{can:(s,p)=>s.players[p].discard.some(finder('any'))?'':'No Fighters in your discard pile.',run:(s,p)=>fetchCard(s,p,'discard',finder('any'))},
 guard:{can:always,run:(s,p,on,n)=>{s.players[p].guard={n,until:s.turn+1};}},
 power:{can:always,run:(s,p,on,n,t='N')=>{s.players[p].power={n,t};}},
 flood:{pick:(s,p,t)=>team(s.players[p]).filter(f=>BATTLE[f.id].type===t),run:(s,p,on,t)=>{let n=0;while(n<20&&flip(s,p))n++;for(let i=0;i<n;i++)gain(on,t);}},
 coincharge:{pick:(s,p,t)=>s.players[p].bench.filter(f=>t==='N'||BATTLE[f.id].type===t),run:(s,p,on,t)=>{if(flip(s,p))gain(on,t==='N'?anyEnergy(s,p):t);}},
 charge:{pick:(s,p)=>s.players[p].bench,run:(s,p,on)=>gain(on,anyEnergy(s,p))},
 dash:{can:(s,p)=>s.players[p].bench.length&&retreatCost(s,p)>0?'':'Your Active Fighter doesn’t need it.',run:(s,p,on,n)=>{s.players[p].dash+=n;}},
 gust:{can:(s,p)=>s.players[1-p].bench.length?'':'Your opponent’s Bench is empty.',run:(s,p)=>{s.pending.push({p:1-p,why:'push'});}},
 lure:{pick:(s,p)=>s.players[1-p].bench.filter(f=>f.dmg>0),run:(s,p,on)=>switchIn(s,1-p,on.u)},
 disrupt:{can:always,run:(s,p,on,n)=>{const foe=s.players[1-p];foe.deck.push(...foe.hand.splice(0));shuffle(s,foe.deck);draw(s,1-p,n);}},
 disruptcoin:{can:(s,p)=>s.players[1-p].hand.length?'':'Your opponent’s hand is empty.',run:(s,p)=>{if(flip(s,p))loseCard(s,1-p);}},
 bounce:{can:(s,p)=>s.players[p].bench.length?'':'You need a Benched Fighter first.',run:(s,p)=>{const me=s.players[p],f=me.active;me.hand.push(...[...f.under,{u:f.u,id:f.id}]);if(f.tool)me.discard.push(f.tool);me.active=null;s.pending.push({p,why:'empty'});}},
 swap:{pick:(s,p)=>s.players[p].bench,run:(s,p,on)=>{if(flip(s,p))switchIn(s,p,on.u);}},
 candy:{pick:(s,p)=>team(s.players[p]).filter(f=>candyFor(s,p,f)),run:(s,p,on)=>{const card=candyFor(s,p,on),me=s.players[p];me.hand.splice(me.hand.indexOf(card),1);me.discard.push();grow(s,on,card);}},
 ping:{can:always,run:(s,p,on,n)=>hit(s,s.players[1-p].active,n)},
 blast:{pick:(s,p)=>team(s.players[1-p]),run:(s,p,on,n)=>hit(s,on,n)},
 trap:{can:always,run:(s,p,on,k)=>{if(flip(s,p))afflict(s,s.players[1-p].active,k);}},
 snip:{can:(s,p)=>s.players[1-p].active?.e.length?'':'Your opponent’s Active Fighter has no Energy.',run:(s,p)=>{if(flip(s,p))loseEnergy(s,s.players[1-p].active);}},
 peek:{can:always,run:(s,p)=>{say({k:'peek',p,cards:s.players[1-p].hand.map(c=>c.id)});draw(s,p,1);}}
};
/** Whether a card in hand can be played now: {ok, why, on}. `on` lists the Fighters to choose from, or null. */
export function playable(s,p,card){
 const me=s.players[p],c=BATTLE[card.id],no=why=>({ok:false,why,on:null});
 if(s.phase==='over')return no('The battle is over.');if(s.phase!=='main'||s.cur!==p||s.pending.length)return no('It isn’t your turn.');
 if(c.kind==='fighter'){
  if(!c.stage)return me.bench.length<BENCH?{ok:true,why:'',on:null}:no('Your Bench is full.');
  const on=evolveTargets(s,p,card.id);return on.length?{ok:true,why:'',on}:no(s.turn<=2?'Fighters can’t evolve on your first turn.':team(me).some(f=>f.id===c.from)?BATTLE[c.from].name+' was only just played.':'You need '+BATTLE[c.from].name+' in play first.');
 }
 if(c.kind==='tool'){const on=team(me).filter(f=>!f.tool).map(f=>f.u);return on.length?{ok:true,why:'',on}:no('Every Fighter already has a Tool.');}
 if(c.kind==='place')return me.placed?no('You can play one Place each turn.'):s.place?.id===card.id?no('That Place is already in play.'):{ok:true,why:'',on:null};
 if(c.kind==='supporter'&&me.supporter)return no('You can play one Supporter each turn.');
 const rule=PLAY[c.fx];
 if(rule.pick){const on=rule.pick(s,p,...c.args).map(f=>f.u);return on.length?{ok:true,why:'',on}:no('There’s nobody to use it on.');}
 const why=rule.can(s,p,...c.args);return why?no(why):{ok:true,why:'',on:null};
}
/** Whether a Fighter's ability can be used now. `on` lists Fighters to choose from, or null. */
export function abilityUse(s,p,f){
 const c=BATTLE[f.id],a=c.ability,me=s.players[p],foe=s.players[1-p],no=why=>({ok:false,why,on:null}),yes=(on=null)=>({ok:true,why:'',on});
 if(!a||!ACTIVE_ABILITIES.has(a.fx))return no('');if(s.phase!=='main'||s.cur!==p||s.pending.length)return no('It isn’t your turn.');if(f.used===s.turn)return no('Already used this turn.');
 if(a.fx==='salve')return team(me).some(x=>hurt(s,x))?yes():no('Nobody is hurt.');
 if(a.fx==='charge')return me.bench.length?yes(me.bench.map(x=>x.u)):no('Your Bench is empty.');
 if(['drag','cheer','spark'].includes(a.fx)&&f!==me.active)return no('Only while it’s Active.');
 if(a.fx==='drag'){const on=foe.bench.filter(x=>BATTLE[x.id].stage===0).map(x=>x.u);return on.length?yes(on):no('No Benched Basic Fighters to pull in.');}
 if(a.fx==='cheer')return me.deck.length?yes():no('Your deck is empty.');
 return yes();
}
/** Which Fighters an attack must choose between, or null. */
export function attackTargets(s,p,i){
 const f=s.players[p].active,a=f&&BATTLE[f.id].attacks[i],foe=s.players[1-p];if(!a)return null;
 if(a.fx.some(e=>e.k==='any'))return team(foe).map(x=>x.u);
 if(a.fx.some(e=>e.k==='snipe')&&foe.bench.length)return foe.bench.map(x=>x.u);
 if(a.fx.some(e=>e.k==='hop')&&s.players[p].bench.length)return s.players[p].bench.map(x=>x.u);
 return null;
}
/** Players who have a choice to make right now. */
export function waitingOn(s){
 if(s.phase==='over')return [];if(s.phase==='setup')return [0,1].filter(p=>!s.players[p].ready);
 return s.pending.length?[...new Set(s.pending.map(x=>x.p))]:[s.cur];
}

// ---------- Changing the board ----------
let tell=null;
const say=e=>{if(tell)tell(e);};
function flip(s,p){const heads=roll(s,2)===0;say({k:'coin',p,heads});return heads;}
function flips(s,n,p){let h=0;const list=[];for(let i=0;i<n;i++){const x=roll(s,2)===0;list.push(x);if(x)h++;}say({k:'coins',p,list});return h;}
function draw(s,p,n){const me=s.players[p];let got=0;while(got<n&&me.deck.length&&me.hand.length<HAND_MAX){me.hand.push(me.deck.shift());got++;}if(got)say({k:'draw',p,n:got});}
function fetchCard(s,p,from,test){const me=s.players[p],list=me[from].filter(test);if(!list.length)return;const c=list[roll(s,list.length)];me[from].splice(me[from].indexOf(c),1);if(me.hand.length<HAND_MAX)me.hand.push(c);else me.discard.push(c);if(from==='deck')shuffle(s,me.deck);say({k:'fetch',p,id:c.id});}
const anyEnergy=(s,p)=>{const e=s.players[p].energy;return e[roll(s,e.length)];};
const gain=(f,t)=>{f.e.push(t);say({k:'energy',u:f.u,t});};
function heal(s,f,n){if(!f||placeFx(s,'dry'))return;const x=Math.min(n,f.dmg);if(x>0){f.dmg-=x;say({k:'heal',u:f.u,n:x});}}
function hit(s,f,n){if(!f||n<=0)return;f.dmg+=n;say({k:'hit',u:f.u,n});}
const cure=f=>{f.psn=f.brn=false;f.mind=null;};
function afflict(s,f,k){if(!f||immune(f))return;if(k==='psn'||k==='brn')f[k]=true;else{f.mind=k;f.mindAt=s.turn;}say({k:'status',u:f.u,s:k});}
function loseEnergy(s,f){if(f?.e.length){const [t]=f.e.splice(roll(s,f.e.length),1);say({k:'lose',u:f.u,t});}}
function loseCard(s,p){const x=s.players[p];if(!x.hand.length)return;x.deck.push(...x.hand.splice(roll(s,x.hand.length),1));shuffle(s,x.deck);say({k:'losecard',p});}
/** Statuses and one-turn effects don't follow a Fighter to the Bench. */
const settle=f=>{cure(f);f.held=0;f.brace=null;f.tired=0;};
function switchIn(s,p,u){const me=s.players[p],i=me.bench.findIndex(f=>f.u===u);if(i<0)return;const old=me.active,[f]=me.bench.splice(i,1);me.active=f;if(old){settle(old);me.bench.splice(i,0,old);}say({k:'switch',p,u});}
function grow(s,f,card){f.under.push({u:f.u,id:f.id});f.u=card.u;f.id=card.id;f.grew=s.turn;f.used=0;settle(f);say({k:'evolve',u:f.u,id:f.id});}
/** Pays a Retreat Cost with the Energy the Fighter can best do without. */
function payRetreat(f,n){
 const want=BATTLE[f.id].attacks.at(-1).cost;
 for(;n>0;n--){let best=0,score=-1;f.e.forEach((t,i)=>{const typed=want.filter(x=>x===t).length,have=f.e.filter(x=>x===t).length,v=typed?Math.max(0,have-typed):5;if(v>score){score=v;best=i;}});f.e.splice(best,1);}
}
/** Removes Knocked Out Fighters, scores points and works out whether somebody has won. */
function sweep(s){
 for(let again=true;again;){
  again=false;
  for(const p of [1-s.cur,s.cur]){const me=s.players[p];
   for(const f of team(me)){
    if(hpLeft(s,f)>0)continue;again=true;const c=BATTLE[f.id],boom=abilityN(f,'boom')+toolN(f,'boom');
    if(boom&&s.ko&&s.ko.by!==f&&s.ko.on===f&&f===me.active)hit(s,s.ko.by,boom);
    if(f===me.active)me.active=null;else me.bench.splice(me.bench.indexOf(f),1);
    me.discard.push(...f.under,{u:f.u,id:f.id});if(f.tool)me.discard.push(f.tool);
    s.players[1-p].points+=c.points;say({k:'ko',p,u:f.u,id:f.id,points:c.points});
   }
  }
 }
 const wins=[0,1].map(p=>(s.players[p].points>=POINTS_TO_WIN?1:0)+(team(s.players[1-p]).length||s.phase==='setup'?0:1));
 if(wins[0]||wins[1]){finishBattle(s,wins[0]===wins[1]?-1:wins[0]>wins[1]?0:1,Math.max(...s.players.map(p=>p.points))>=POINTS_TO_WIN?'points':'empty');return;}
 for(const p of [0,1])if(!s.players[p].active&&!s.pending.some(x=>x.p===p&&x.why!=='push')){s.pending=s.pending.filter(x=>x.p!==p);s.pending.push({p,why:'empty'});}
}
function finishBattle(s,winner,why){s.phase='over';s.winner=winner;s.why=why;s.pending=[];say({k:'over',winner,why});}
function startTurn(s){
 s.turn++;if(s.turn>TURN_LIMIT){finishBattle(s,-1,'turns');return;}
 if(s.turn>1)s.cur=1-s.cur;const me=s.players[s.cur];
 me.supporter=me.placed=me.retreated=false;me.dash=0;me.power=null;
 say({k:'turn',p:s.cur,n:s.turn});draw(s,s.cur,1);
 // Whoever goes first gets no Energy on that turn.
 if(s.turn>1&&!me.now){me.now=me.next;me.next=me.energy[roll(s,me.energy.length)];}
}
/** Between turns: end-of-turn healing, then Poison, Burn, Sleep and Paralysis. */
function checkup(s){
 const me=s.players[s.cur],foe=s.players[1-s.cur];me.power=null;me.dash=0;
 for(const f of team(me))heal(s,f,abilityN(f,'mend')+toolN(f,'balm'));
 if(me.active&&placeFx(s,'mend')===BATTLE[me.active.id].type)heal(s,me.active,10);
 if(foe.active&&me.active&&abilityN(foe.active,'chill'))hit(s,me.active,10);
 const worse=placeFx(s,'harsh')?10:0;
 for(const p of [s.cur,1-s.cur]){const f=s.players[p].active;if(!f)continue;
  if(f.psn)hit(s,f,10+worse);
  if(f.brn){hit(s,f,20+worse);if(flip(s,p)){f.brn=false;say({k:'cured',u:f.u,s:'brn'});}}
  if(f.mind==='slp'&&flip(s,p)){f.mind=null;say({k:'cured',u:f.u,s:'slp'});}
  if(f.mind==='par'&&p===s.cur&&f.mindAt<s.turn){f.mind=null;say({k:'cured',u:f.u,s:'par'});}
 }
}
function advance(s){
 for(;;){
  s.ko=null;if(s.phase==='over'||s.pending.length||s.phase==='setup')return;
  if(s.after==='check'){s.after='next';checkup(s);sweep(s);}
  else if(s.after==='next'){s.after=null;startTurn(s);}
  else return;
 }
}
function attack(s,p,i,target){
 const me=s.players[p],foe=s.players[1-p],f=me.active,a=BATTLE[f.id].attacks[i],has=k=>a.fx.some(e=>e.k===k),n=k=>n0(a.fx,k);
 say({k:'attack',p,u:f.u,name:a.name});
 if(f.mind==='cnf'&&!flip(s,p)){say({k:'fizzle',u:f.u,why:'Confused'});return;}
 if(has('miss')&&!flip(s,p)){say({k:'fizzle',u:f.u,why:'Missed'});return;}
 let base=a.dmg;if(has('coins'))base*=flips(s,n('coins'),p);if(has('flip')&&flip(s,p))base+=n('flip');
 const on=has('any')?team(foe).find(x=>x.u===target)||foe.active:foe.active,d=attackDamage(s,p,f,a,on,base);
 if(d>0){hit(s,on,d);s.ko={by:f,on};}
 if(d>0&&on===foe.active){const back=abilityN(on,'thorns')+toolN(on,'spikes');if(back)hit(s,f,back);if(toolN(on,'venom'))afflict(s,f,'psn');}
 if(has('snipe'))hit(s,foe.bench.find(x=>x.u===target)||null,n('snipe'));
 if(has('spread'))for(const x of foe.bench)hit(s,x,n('spread'));
 for(const e of a.fx){const v=e.a[0]??1;
  if(['psn','brn','slp','cnf'].includes(e.k))afflict(s,foe.active,e.k);
  else if(e.k==='par'){if(flip(s,p))afflict(s,foe.active,'par');}
  else if(e.k==='hold')foe.active.held=s.turn+1;else if(e.k==='brace')f.brace={n:v,until:s.turn+1};else if(e.k==='tired')f.tired=s.turn+2;
  else if(e.k==='heal')heal(s,f,v);else if(e.k==='draw')draw(s,p,v);else if(e.k==='self')hit(s,f,v);
  else if(e.k==='toss')for(let j=0;j<v;j++)loseEnergy(s,f);
  else if(e.k==='snap'){if(flip(s,p))loseEnergy(s,foe.active);}else if(e.k==='disrupt')loseCard(s,1-p);
 }
 // Knocked Out Fighters can't be switched out of the way.
 if(has('push')&&foe.bench.some(x=>hpLeft(s,x)>0)&&hpLeft(s,foe.active)>0)s.pending.push({p:1-p,why:'push'});
 if(has('hop')&&hpLeft(s,f)>0&&target!=null)switchIn(s,p,target);
}

/** Applies one action for player p. Throws if the rules don't allow it. `emit` is called as things happen. */
export function act(s,p,x,emit=null){
 const bad=why=>{throw Error(why||'That isn’t allowed.');};
 if(s.phase==='over')bad('The battle is over.');if((p!==0&&p!==1)||!x||typeof x!=='object')bad();
 const me=s.players[p],foe=s.players[1-p];tell=emit;
 try{
  if(x.t==='concede'){finishBattle(s,1-p,'concede');return s;}
  if(s.phase==='setup'){
   if(x.t!=='setup'||me.ready)bad();const bench=Array.isArray(x.bench)?x.bench:[],want=[x.active,...bench];
   if(bench.length>BENCH||new Set(want).size!==want.length)bad();const cards=want.map(u=>me.hand.find(c=>c.u===u&&isBasic(c.id))||bad('Pick a Basic Fighter.'));
   me.hand=me.hand.filter(c=>!cards.includes(c));me.active=fighter(cards[0],0);me.bench=cards.slice(1).map(c=>fighter(c,0));me.ready=true;
   if(foe.ready){s.phase='main';say({k:'begin',first:s.first});startTurn(s);}
   return s;
  }
  if(s.pending.length){
   const i=s.pending.findIndex(y=>y.p===p);if(i<0||x.t!=='promote'||!me.bench.some(f=>f.u===x.to))bad('Choose a Benched Fighter.');
   s.pending.splice(i,1);switchIn(s,p,x.to);if(!s.pending.length)sweep(s);advance(s);return s;
  }
  if(s.cur!==p)bad('It isn’t your turn.');
  const own=u=>team(me).find(f=>f.u===u);
  if(x.t==='play'){
   const at=me.hand.findIndex(c=>c.u===x.u),card=me.hand[at];if(!card)bad('That card isn’t in your hand.');
   const can=playable(s,p,card),c=BATTLE[card.id];if(!can.ok)bad(can.why);if(can.on&&!can.on.includes(x.on))bad('Choose a Fighter for that.');
   me.hand.splice(at,1);say({k:'play',p,id:card.id,u:card.u,on:x.on??null});
   if(c.kind==='fighter'){if(c.stage)grow(s,own(x.on),card);else me.bench.push(fighter(card,s.turn));}
   else if(c.kind==='tool')own(x.on).tool=card;
   else if(c.kind==='place'){if(s.place)s.players[s.place.p].discard.push({u:s.place.u,id:s.place.id});s.place={...card,p};me.placed=true;}
   else{if(c.kind==='supporter')me.supporter=true;const on=can.on?findFighter(s,x.on).f:null;PLAY[c.fx].run(s,p,on,...c.args);me.discard.push(card);}
  }else if(x.t==='energy'){
   const f=own(x.on);if(!me.now)bad('No Energy left this turn.');if(!f)bad('Choose one of your Fighters.');const t=me.now;me.now=null;gain(f,t);
  }else if(x.t==='retreat'){
   const why=retreatProblem(s,p);if(why)bad(why);if(!me.bench.some(f=>f.u===x.to))bad('Choose a Benched Fighter.');
   payRetreat(me.active,retreatCost(s,p));me.retreated=true;switchIn(s,p,x.to);
  }else if(x.t==='ability'){
   const f=own(x.u);if(!f)bad();const use=abilityUse(s,p,f),c=BATTLE[f.id],a=c.ability;if(!use.ok)bad(use.why);if(use.on&&!use.on.includes(x.on))bad('Choose a Fighter for that.');
   f.used=s.turn;say({k:'ability',p,u:f.u,name:a.name});
   if(a.fx==='salve')for(const y of team(me))heal(s,y,a.n);else if(a.fx==='zap')hit(s,foe.active,a.n);else if(a.fx==='cheer')draw(s,p,1);
   else if(a.fx==='charge'){if(flip(s,p))gain(own(x.on),c.type==='N'?anyEnergy(s,p):c.type);}
   else if(a.fx==='spark'){gain(f,c.type==='N'?anyEnergy(s,p):c.type);hit(s,f,30);}
   else if(a.fx==='drag')switchIn(s,1-p,x.on);
  }else if(x.t==='attack'){
   const why=attackProblem(s,p,x.i);if(why)bad(why);const on=attackTargets(s,p,x.i),hop=on&&BATTLE[me.active.id].attacks[x.i].fx.some(e=>e.k==='hop');
   if(on&&!on.includes(x.on)&&!(hop&&x.on==null))bad('Choose a Fighter for that.');
   attack(s,p,x.i,x.on??null);s.after='check';
  }else if(x.t==='end')s.after='check';
  else bad();
  sweep(s);advance(s);return s;
 }finally{tell=null;}
}
