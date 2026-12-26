// Gacha: themed pet packs, their odds, the daily line-up and what each pet adds to Tokens you earn.
// Shared by the launcher and the server, so both agree on odds, prices and today's packs.
import {CARD} from './cards-model.js';
import {questDay,QUEST_ZONE} from './quests-model.js';

/** Pet rarities. `boost` is the extra percentage on Tokens you earn; `odds` is the chance per pull. */
export const PET_TIERS={
 c:{name:'Common',boost:10,odds:.52,color:'#a3acb8',rank:0},
 u:{name:'Uncommon',boost:20,odds:.3,color:'#4cc38a',rank:1},
 r:{name:'Rare',boost:35,odds:.125,color:'#4a9dff',rank:2},
 e:{name:'Epic',boost:50,odds:.04,color:'#b26bff',rank:3},
 l:{name:'Legendary',boost:75,odds:.01,color:'#ffa53a',rank:4},
 m:{name:'Mythic',boost:100,odds:.0035,color:'#ff4d7d',rank:5},
 g:{name:'Godly',boost:150,odds:.0015,color:'#ffe27a',rank:6}
};
export const PET_TIER_KEYS=['c','u','r','e','l','m','g'];
/** What one pet sells for, by rarity: [Gems, Tokens]. A 250-Gem pull is worth about 37 Gems or 1.6 Tokens
 *  on average, so pulling and reselling always loses. */
export const PET_PRICES={c:[15,1],u:[30,1],r:[50,2],e:[100,4],l:[250,10],m:[500,20],g:[3000,100]};
export const petPrice=(id,currency)=>PET_PRICES[PET[id].tier][currency==='tokens'?1:0];
/** A pack's first flagship is a 0.1% pull and its second is 0.05%. */
export const FLAGSHIP_ODDS=[.001,.0005];
export const PULL_PRICE=250,PULL_COUNTS=[1,5];
/** A flagship is guaranteed by this many pulls without one, across every pack. */
export const GUARANTEE=1000;
export const pullPrice=count=>PULL_PRICE*count;

const pack=(id,name,tag,colors,flagships,pets)=>({id,name,tag,colors,flagships,pets});
const flag=(id,name,game,line,like)=>({id,name,game,line,like});
export const GACHA_PACKS=[
 pack('boss-rush','Boss Rush','The ones at the end of the level, finally on your side.',['#ff5a5a','#ffb03a','#3a0a14'],
  [flag('g-iron-warden','The Iron Warden','The Undercroft','Nobody gets past. Except you.','ucr-the-iron-warden'),flag('g-the-boss','Overkill','Square Off 2','The Boss with every cannon, every module, every upgrade.','so2-the-boss')],
  {c:['so2-prototype','so2-pogo-hopper','so2-modular-construct'],u:['so2-iron-strider','so2-pendulum','dvd-big-bark'],r:['ucr-the-gravedigger','arc-the-big-square'],e:['so2-juggernaut','ucr-the-carillon'],l:['dvd-big-barkley'],m:['ucr-the-forge-abbot']}),
 pack('blast-off','Blast Off','Anything that leaves the ground. Seatbelts optional.',['#4ac8ff','#ffe27a','#07224a'],
  [flag('g-storm-duck','Storm Duck','Ducks vs. Dogs 2','Brings its own weather.','dvd-storm-duck'),flag('g-apollo','Apollo','Take Flight','The moonship. No 48 missions required.','tf-apollo')],
  {c:['tf-splinter','tf-pipit','dvd-balloon-beagle'],u:['tf-kestrel','tf-bumblebee','dvd-gustwing'],r:['dvd-comet-duck','tf-manta'],e:['rb-wayfarer','tf-stratos'],l:['tf-zenith'],m:['tf-equinox']}),
 pack('lights-out','Lights Out','They only come out when the lights do.',['#a56bff','#ff5a8a','#12081f'],
  [flag('g-smiler','The Smiler','Backrooms: For Science','Don’t look away. Don’t look, either.','bfs-smiler'),flag('g-count-barkula','Count Barkula','Ducks vs. Dogs 2','He vants to fetch your ball.','dvd-count-barkula')],
  {c:['bfs-facelings','bfs-deathmoths','dvd-phantom-pup'],u:['bfs-hound','ucr-candle-wisp','dvd-mummy-mastiff'],r:['bfs-skin-stealer','dvd-werewoof'],e:['bfs-partygoers','ucr-the-choir-of-bones'],l:['dvd-countess-howlsworth'],m:['ucr-the-mother-bloom']}),
 pack('deep-end','Deep End','From the pond to the bottom of the trench.',['#2fd0c6','#ffd58a','#04222e'],
  [flag('g-leviathan-bishop','The Leviathan Bishop','The Undercroft II','Arrived with the tide. Stayed for you.','ucr-the-leviathan-bishop'),flag('g-hunter','The Hunter','Deep Signal','It followed your light home.','arc-hunter')],
  {c:['arc-jelly','arc-eel','dvd-puddle-shooter'],u:['dvd-snorkel-lab','arc-the-diver','dvd-snapshell'],r:['ucr-eel-wraith','dvd-bubbler'],e:['ucr-the-siren-abbess','arc-submarine'],l:['dvd-captain-salty'],m:['ucr-drowned-knight']}),
 pack('deep-space','Deep Space','Stars, worlds and a few things in between.',['#8a7bff','#5af0ff','#0a0826'],
  [flag('g-astronaut','The Astronaut','Rustbound Legacy','Walked on more worlds than anyone.','arch-the-astronaut'),flag('g-black-hole','Black Hole','Stellar Forge','House-trained. Mostly.','arc-black-hole-farm')],
  {c:['rb-luma','rb-ochre','rb-rover-rb-1'],u:['rb-rime','rb-haven','rb-pioneer'],r:['rb-morrow','arch-cometcat'],e:['rb-umbra','rb-orbital-station'],l:['rb-pulsar'],m:['rb-wormhole-gate']}),
 pack('too-hot','Too Hot to Handle','Pets that double as a campfire.',['#ff7a2a','#ffe27a','#3a0a04'],
  [flag('g-kiln-saint','The Kiln Saint','The Undercroft II','The heart of the Undercroft, still burning.','ucr-the-kiln-saint'),flag('g-helios','Helios','Rustbound','A whole star. Do not hug.','rb-helios')],
  {c:['dvd-firecracker-duckling','so2-cinder','arch-sunlens'],u:['so2-ember','dvd-emberbill','arc-blaze'],r:['ucr-magma-golem','dvd-pepperbeak'],e:['ucr-phoenix-feather','dvd-sizzle-scoter'],l:['rb-magma-drill'],m:['arc-blue-inferno']}),
 pack('wild-side','Wild Side','Fur, feathers and one very old lizard.',['#6fd66a','#ffd34a','#0c2a14'],
  [flag('g-frostfang','Frostfang','Ducks vs. Dogs 2','A very big, very cold, very good dog.','dvd-frostfang'),flag('g-singularity','Singularity','Guanlong Rush','The rarest skin in the closet.','arc-singularity')],
  {c:['dvd-mutt','dvd-dashhound','dvd-cocoa-coot'],u:['dvd-snowball-samoyed','dvd-sled-husky','ucr-skitter'],r:['dvd-bulldozer-bulldog','dvd-frostbill'],e:['arc-guanlong','so2-fang'],l:['dvd-coach-quackers'],m:['so2-tabby']}),
 pack('heavy-metal','Heavy Metal','Some assembly required. Batteries included.',['#9fb4c8','#ff8a3a','#141c28'],
  [flag('g-mutt-mech','Mega-Mutt Mech','Ducks vs. Dogs 2','Dr. Woofenstein would like it back.','dvd-dr-woofensteins-mega-mutt-mech'),flag('g-dreadnought','Dreadnought','Neon Slip','Clears the lane by showing up.','arc-dreadnought')],
  {c:['so2-volt','arc-delivery-van','dvd-tin-terrier'],u:['so2-sky-platform','dvd-quackhammer','so2-wall-crawler'],r:['dvd-ironwing','so2-siege-strider'],e:['dvd-knight-mastiff','ucr-iron-bulwark'],l:['so2-hydra'],m:['so2-dynamo']}),
 pack('royal-court','Royal Court','Crowns, coins and very good posture.',['#ffd34a','#c46bff','#2a0f3a'],
  [flag('g-dread-crown','Dread Crown','Squircle Siege','The end of the path. Now it walks with you.','arch-dread-crown'),flag('g-moth-queen','The Moth Queen','The Undercroft II','Long may she flutter.','ucr-the-moth-queen')],
  {c:['dvd-breadwinner','arch-pip-the-squircle','so2-penny'],u:['dvd-piggybank-pintail','so2-magpie','ucr-gilded-quarry'],r:['arch-crownheart','dvd-pond-marshal'],e:['ucr-the-bell-keeper','so2-lumen'],l:['arc-the-mascot'],m:['so2-vortrox']})
];
export const GACHA_PACK=Object.fromEntries(GACHA_PACKS.map(p=>[p.id,p]));

/** Every pet by id: {id,name,tier,pack,game,line,odds,boost,flagship}. Regular pets share the id of the card they came from. */
export const PET={};
for(const p of GACHA_PACKS){
 for(const [t,ids]of Object.entries(p.pets))for(const id of ids){
  const card=CARD[id];if(!card)throw Error('Gacha: no card called '+id);if(PET[id])throw Error('Gacha: '+id+' is in two packs');
  PET[id]={id,name:card.name,tier:t,pack:p.id,game:card.sub,line:card.text,odds:PET_TIERS[t].odds/ids.length,boost:PET_TIERS[t].boost,flagship:false};
 }
 p.flagships.forEach((f,i)=>{if(!CARD[f.like])throw Error('Gacha: no card called '+f.like);PET[f.id]={...f,tier:'g',pack:p.id,odds:FLAGSHIP_ODDS[i],boost:PET_TIERS.g.boost,flagship:true};});
}
export const PETS=Object.values(PET);
export const packPets=id=>PETS.filter(p=>p.pack===id);

// ---------- The packs on sale ----------
// They change twice a day, at midnight and noon Central Time (Oklahoma).
// Nine packs make a block of three turns: every pack appears once in each block, three a turn, and no
// pack is on two turns running. The order comes from the block's number, so everyone sees the same.
export const PACKS_PER_TURN=3;
const FIRST_DAY=Date.UTC(2026,11,26)/86400000,TURNS=GACHA_PACKS.length/PACKS_PER_TURN,hourFormat=new Intl.DateTimeFormat('en-US',{timeZone:QUEST_ZONE,hour:'numeric',hourCycle:'h23'}),blocks=[];
function shuffled(seed){let h=2166136261;for(const c of seed){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 const next=()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return h>>>0;},list=GACHA_PACKS.map(p=>p.id);
 for(let i=list.length-1;i>0;i--){const j=next()%(i+1);[list[i],list[j]]=[list[j],list[i]];}return list;}
function block(n){
 for(let i=blocks.length;i<=n;i++){const last=i?blocks[i-1].slice(-PACKS_PER_TURN):[];let list,k=0;do list=shuffled('gacha:'+i+':'+k++);while(list.slice(0,PACKS_PER_TURN).some(id=>last.includes(id)));blocks.push(list);}
 return blocks[n];
}
/** Which half-day `now` falls in, counting on from midnight Central Time on 26 December 2026. */
function turnAt(now){const [y,m,d]=questDay(now).split('-').map(Number);return Math.max(0,(Date.UTC(y,m-1,d)/86400000-FIRST_DAY)*2+(+hourFormat.format(now)>=12?1:0));}
/** The three pack ids on sale at `now`. */
export function packsNow(now=Date.now()){const turn=turnAt(now),at=turn%TURNS*PACKS_PER_TURN;return block(Math.floor(turn/TURNS)).slice(at,at+PACKS_PER_TURN);}
/** Timestamp of the next change: noon or midnight Central Time, daylight saving included. */
export function nextPackChange(now=Date.now()){
 const turn=turnAt(now);let lo=now,hi=now+14*3600e3;
 while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(turnAt(mid)===turn)lo=mid;else hi=mid;}
 return hi;
}

// ---------- Pulling ----------
/** Rolls `count` pets. `misses` is how many pulls it has been since the last flagship. `int(n)` returns 0 to n-1. */
export function rollPets(packId,count,misses,int){
 const list=packPets(packId),flags=list.filter(p=>p.flagship),out=[];if(!list.length)throw Error('Unknown pack');
 for(let i=0;i<count;i++){
  const pool=misses+1>=GUARANTEE?flags:list,total=pool.reduce((n,p)=>n+p.odds,0);
  let x=int(1000000000)/1000000000*total,pet=pool[0];for(const p of pool){if(x<p.odds){pet=p;break;}x-=p.odds;}
  misses=pet.flagship?0:misses+1;out.push(pet.id);
 }
 return {pets:out,misses};
}
/** Tokens for a reward with a pet's boost added, rounded up. Whole-number maths, so 10 + 10% is exactly 11. */
export const boosted=(tokens,boost)=>Math.ceil(tokens*(100+(boost||0))/100);
