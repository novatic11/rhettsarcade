// Trading Cards: packs, rarities, variants, Gems and card values.
// Shared by the launcher and the server, so both agree on odds, prices and what a card is worth.
import {CARDS} from './cards-catalog.js';
export {CARDS};

/** Rarity tiers, rarest last. `odds` is the chance per normal card slot (renormalized to what a pack holds). */
export const TIERS={
 c:{name:'Common',odds:.50,value:3,color:'#a3acb8',rank:0},
 u:{name:'Uncommon',odds:.27,value:6,color:'#4cc38a',rank:1},
 r:{name:'Rare',odds:.14,value:12,color:'#4a9dff',rank:2},
 e:{name:'Epic',odds:.06,value:30,color:'#b26bff',rank:3},
 l:{name:'Legendary',odds:.022,value:80,color:'#ffa53a',rank:4},
 m:{name:'Mythic',odds:.0065,value:220,color:'#ff4d7d',rank:5},
 s:{name:'Secret',odds:.0015,value:600,color:'#ffffff',rank:6}
};
export const TIER_KEYS=['c','u','r','e','l','m','s'];
/** The sixth card of every pack is Rare or better. */
const LAST_SLOT=['r','e','l','m','s'];

/** Variants can stack on one card. Each multiplies the card's value; guaranteeing one multiplies the pack price. */
export const VARIANTS={
 holo:{bit:1,name:'Holo',chance:.07,value:2,price:3},
 full:{bit:4,name:'Full Art',chance:.045,value:2.5,price:3.5},
 shiny:{bit:8,name:'Shiny',chance:.03,value:3,price:4},
 gold:{bit:2,name:'Gold',chance:.015,value:5,price:6}
};
export const VARIANT_KEYS=['holo','full','shiny','gold'];

export const PACKS=[
 {id:'tf',name:'Take Flight Pack',price:140,games:['take-flight'],color:'#58b7f0',color2:'#f08a4b',ink:'#06233a',hero:'tf-slipstream',blurb:'All 32 aircraft, the flying club and the sights of Port Meridian from Take Flight.'},
 {id:'so2',name:'Square Off 2 Pack',price:150,games:['square-off-2'],color:'#22d3c5',color2:'#7b5cff',ink:'#06222b',hero:'so2-vortrox',blurb:'Every class, every secret character and every boss chassis from Square Off 2.'},
 {id:'bfs',name:'Backrooms Pack',price:150,games:['backrooms-for-science'],color:'#e8d56a',color2:'#8a6d1f',ink:'#231c05',hero:'bfs-smiler',blurb:'Entities, traders and the things below Rock Bottom from Backrooms: For Science.'},
 {id:'rb',name:'Rustbound Pack',price:120,games:['rustbound','rustbound-2-colonies'],color:'#e0663a',color2:'#3a1f4a',ink:'#2a0c04',hero:'rb-helios',blurb:'Stars, worlds, ships and factory buildings from both Rustbound games.'},
 {id:'arc',name:'Arcade Pack',price:100,games:['car-spleef','car-spleef-3d','crazy-sort','deep-signal'],color:'#ff5bb0',color2:'#3a7bff',ink:'#2a0620',hero:'arc-blitz',blurb:'Cars and arenas from Car Spleef, blobs from Crazy Sort and the deep from Deep Signal.'},
 {id:'dvd',name:'Ducks vs. Dogs Pack',price:140,games:['ducks-vs-dogs','ducks-vs-dogs-2'],color:'#ffd84a',color2:'#5aa832',ink:'#2a2104',hero:'dvd-storm-duck',blurb:'Every duck, every dog and every boss from both Ducks vs. Dogs games.'},
 {id:'arch',name:'Archives Pack',price:120,games:['squircle-siege','the-rooms-between','switchyard','stardust-foundry','frontier','midnight-kitchen','afterimage','laserline','bridgewright','cloudkeeper','starball','rustbound-2','rustbound-2-helios'],color:'#d9b98a',color2:'#6b5338',ink:'#24190b',hero:'arch-cometcat',blurb:'Odds and ends from the games in the Archives.'},
 {id:'ucr',name:'Undercroft Pack',price:120,games:['the-undercroft','the-undercroft-2'],color:'#77e8cb',color2:'#2a2340',ink:'#071f19',hero:'ucr-the-iron-warden',blurb:'Enemies, wardens, weapons and upgrades from both Undercroft games.'}
];
export const PACK=Object.fromEntries(PACKS.map(p=>[p.id,p]));
/** How many cards a wishlist can hold. */
export const WISH_MAX=20;
export const PACK_SIZE=6;
export const CARD=Object.fromEntries(CARDS.map(c=>[c.id,c]));
const BY_PACK=Object.fromEntries(PACKS.map(p=>[p.id,CARDS.filter(c=>c.pack===p.id)]));
export const packCards=id=>BY_PACK[id]||[];
/** "#012" style number of a card inside its pack. */
export const cardNumber=card=>packCards(card.pack).indexOf(card)+1;

// ---------- Gems ----------
// Gems refill from empty to the cap over five hours. Selling cards can push you past the cap;
// the refill simply waits until you spend back under it.
export const GEM_CAP=1250,GEM_REFILL_MS=5*60*60*1000,BINDER_MAX=3000;
/** Gems right now, from the stored amount and when it was stored. */
export function gemsNow(gems,at,now=Date.now()){
 if(!Number.isFinite(gems))return GEM_CAP;
 if(gems>=GEM_CAP)return gems;
 return Math.min(GEM_CAP,gems+Math.max(0,now-at)*GEM_CAP/GEM_REFILL_MS);
}
/** Milliseconds until the Gems are full again (0 when full). */
export function gemsFullIn(gems,at,now=Date.now()){const cur=gemsNow(gems,at,now);return cur>=GEM_CAP?0:Math.ceil((GEM_CAP-cur)*GEM_REFILL_MS/GEM_CAP);}
/** Milliseconds per Gem of refill. */
export const MS_PER_GEM=GEM_REFILL_MS/GEM_CAP;

/** Price of a pack, with an optional guaranteed variant. */
export function packPrice(packId,variant=''){
 const pack=PACK[packId];if(!pack)return null;
 if(!variant)return pack.price;
 const v=VARIANTS[variant];if(!v)return null;
 return Math.round(pack.price*v.price);
}

// ---------- Odds ----------
function tierWeights(packId,last){
 const list=packCards(packId),out={};
 for(const t of last?LAST_SLOT:TIER_KEYS)if(list.some(c=>c.tier===t))out[t]=TIERS[t].odds;
 const sum=Object.values(out).reduce((a,b)=>a+b,0);for(const t in out)out[t]/=sum;
 return out;
}
const oddsCache=new Map();
/** Chance that one normal card slot is this exact card. Every card's chance is its own. */
export function cardOdds(card){
 if(typeof card==='string')card=CARD[card];if(!card)return 0;
 if(oddsCache.has(card.id))return oddsCache.get(card.id);
 const tw=tierWeights(card.pack,false)[card.tier]||0,peers=packCards(card.pack).filter(c=>c.tier===card.tier),sum=peers.reduce((a,c)=>a+c.w,0);
 const odds=tw*card.w/sum;oddsCache.set(card.id,odds);return odds;
}
/** Chance per slot of one variant set (flags), when nothing is guaranteed. */
export function variantOdds(flags){let p=1;for(const k of VARIANT_KEYS){const v=VARIANTS[k];p*=flags&v.bit?v.chance:1;}return p;}
/** Lower is rarer: the card's own odds times the odds of its variants. */
export const rarityScore=(id,flags=0)=>cardOdds(id)*variantOdds(flags);
export const variantList=flags=>VARIANT_KEYS.filter(k=>flags&VARIANTS[k].bit);

/** Rolls one pack. `int(n)` returns a uniform whole number from 0 to n-1. */
export function rollPack(packId,variant,int){
 const list=packCards(packId);if(!list.length)throw Error('Unknown pack');
 const chance=()=>int(1000000000)/1000000000,out=[];
 for(let slot=0;slot<PACK_SIZE;slot++){
  const weights=tierWeights(packId,slot===PACK_SIZE-1);let r=chance(),tier=Object.keys(weights).pop();
  for(const [t,w]of Object.entries(weights)){if(r<w){tier=t;break;}r-=w;}
  const peers=list.filter(c=>c.tier===tier),total=peers.reduce((a,c)=>a+c.w,0);let x=chance()*total,card=peers[peers.length-1];
  for(const c of peers){if(x<c.w){card=c;break;}x-=c.w;}
  let flags=0;for(const k of VARIANT_KEYS){const v=VARIANTS[k];if(k===variant||chance()<v.chance)flags|=v.bit;}
  out.push({c:card.id,f:flags});
 }
 return out;
}

// ---------- Values ----------
/** What one card sells for in Gems. */
export function cardValue(id,flags=0){
 const card=CARD[id];if(!card)return 0;
 let value=TIERS[card.tier].value*PACK[card.pack].price/150;
 for(const k of VARIANT_KEYS)if(flags&VARIANTS[k].bit)value*=VARIANTS[k].value;
 return Math.max(1,Math.round(value));
}
/** Selling for Tokens is deliberately a poor deal: one Token per 30 Gems of value, rounded down. */
export const GEMS_PER_TOKEN=30;
export const tokenValue=gems=>Math.floor(Math.max(0,gems)/GEMS_PER_TOKEN);
/** Gem bundles bought with Tokens: 10 Gems per Token. Selling pays 1 Token per 30 Gems, so the round trip always loses. */
export const GEM_BUNDLES=[{id:'g150',tokens:15,gems:150},{id:'g500',tokens:50,gems:500},{id:'g1200',tokens:120,gems:1200}];
export const GEM_BUNDLE=Object.fromEntries(GEM_BUNDLES.map(b=>[b.id,b]));
export const validFlags=f=>Number.isInteger(f)&&f>=0&&f<16;
