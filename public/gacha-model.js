// Gacha: themed pet packs, their odds, the twice-daily line-up and what each pet adds to Tokens you earn.
// Shared by the launcher and the server, so both agree on odds, prices and today's packs.
import {CARD} from './cards-model.js';
import {questDay,QUEST_ZONE} from './quests-model.js';

/** Pet rarities. `boost` is the extra percentage on Tokens you earn; `odds` is the chance per pull. */
export const PET_TIERS={
 c:{name:'Common',boost:10,odds:.5309,color:'#a3acb8',rank:0},
 u:{name:'Uncommon',boost:20,odds:.3,color:'#4cc38a',rank:1},
 r:{name:'Rare',boost:35,odds:.125,color:'#4a9dff',rank:2},
 e:{name:'Epic',boost:50,odds:.04,color:'#b26bff',rank:3},
 l:{name:'Legendary',boost:75,odds:.003,color:'#ffa53a',rank:4},
 m:{name:'Mythic',boost:100,odds:.0008,color:'#ff4d7d',rank:5},
 g:{name:'Godly',boost:150,odds:.0003,color:'#ffe27a',rank:6}
};
export const PET_TIER_KEYS=['c','u','r','e','l','m','g'];
/** What one pet sells for, by rarity: [Gems, Tokens]. A 250-Gem pull is worth about 30 Gems or 1.3 Tokens
 *  on average, so pulling and reselling always loses. */
export const PET_PRICES={c:[15,1],u:[30,1],r:[50,2],e:[100,4],l:[250,10],m:[500,20],g:[3000,100]};
export const petPrice=(id,currency)=>PET_PRICES[PET[id].tier][currency==='tokens'?1:0];
// ---------- Fusion ----------
/** Five spare pets of one rarity make one random pet of the next. It stops at Epic, so Legendary and up only come from packs. */
export const FUSE_COUNT=5,FUSE_INTO={c:'u',u:'r',r:'e'};
/** A pack's first flagship is a 0.02% pull and its second is 0.01%. */
export const FLAGSHIP_ODDS=[.0002,.0001];
export const PULL_PRICE=250,PULL_COUNTS=[1,5];
/** A flagship is guaranteed by this many pulls without one, across every pack. */
export const GUARANTEE=2500;
export const pullPrice=count=>PULL_PRICE*count;

const pack=(id,name,tag,colors,flagships,pets)=>({id,name,tag,colors,flagships,pets});
// A flagship is described once, in the first pack that has it. Other packs just name its id.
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
  {c:['dvd-breadwinner','arch-pip-the-squircle','so2-penny'],u:['dvd-piggybank-pintail','so2-magpie','ucr-gilded-quarry'],r:['arch-crownheart','dvd-pond-marshal'],e:['ucr-the-bell-keeper','so2-lumen'],l:['arc-the-mascot'],m:['so2-vortrox']}),
 pack('locked-and-loaded','Locked & Loaded','Point the noisy end away from the ducks.',['#ffb03a','#ff5a4a','#2a1408'],
  [flag('g-last-word','The Very Last Word','The Undercroft','Grew legs. Kept the attitude.','ucr-the-last-word'),'g-the-boss'],
  {c:['so2-kaboom','dvd-chihuahua-cannonball','dvd-lob-mallard'],u:['dvd-dart-duck','ucr-wire-trapper','dvd-catapult-corgi'],r:['so2-shrapnel-box','so2-pinball'],e:['dvd-double-quack','dvd-volley-mallard'],l:['so2-interceptor'],m:['so2-sky-fortress']}),
 pack('big-heist','The Big Heist','Everyone here swears they were just browsing.',['#5a8aff','#ffd34a','#0a1230'],
  [flag('g-big-vault','The Big Vault','Pocket Heist','Cracked it. Kept it. It follows you now.','arc-the-vault'),flag('g-masterpiece','The Living Masterpiece','Pocket Heist','The eyes really do follow you.','arc-the-masterpiece')],
  {c:['arc-security-guard','arc-security-camera','dvd-biscuit-bandit'],u:['so2-magpie','dvd-sneaky-spaniel','dvd-decoy-drake'],r:['arc-the-thief','dvd-copycat-canvasback'],e:['so2-mirage','arc-intruder'],l:['bfs-the-gambler'],m:['ucr-the-reliquary-thief']}),
 pack('old-school','Old School','They were here before the arcade had a sidebar.',['#d5ff63','#ff8a5a','#1c2a0a'],
  ['g-astronaut',flag('g-square-prime','Square Prime','Square Off 2','The first square ever. Got a cape about it.','so2-square')],
  {c:['dvd-mutt','arc-original','so2-patch'],u:['so2-brick','arch-nib','arch-ironback'],r:['dvd-squeaky-rubber-duck','so2-nova'],e:['tf-barn-find','so2-tally'],l:['so2-flip'],m:['so2-square']}),
 pack('core-meltdown','Core Meltdown','Please ignore the siren.',['#4affd8','#ffe14a','#062a2a'],
  [flag('g-meltdown','Meltdown','Rustbound 2','One bad day away from a very big boom.','rb-annihilation-reactor'),'g-black-hole'],
  {c:['so2-quake-hopper','so2-mote','dvd-washdog'],u:['bfs-hazmat-technician','so2-blink-storm','so2-acid-dripper'],r:['rb-fusion-reactor','so2-forge'],e:['rb-antimatter-farm','arc-daedalus-pulse-engine'],l:['rb-antistar'],m:['rb-annihilation-reactor']}),
 pack('overgrown','Overgrown','Water twice a week. Do not water after dark.',['#7ada5c','#ffb0d0','#0e2a10'],
  [flag('g-old-mossback','Old Mossback','Gacha original','Older than the garden. Mostly because it is the garden.','arch-mintkin'),'g-moth-queen'],
  {c:['dvd-orchard-duck','arc-moss-the-blob','bfs-clump'],u:['dvd-moss-mender','so2-bramble','arch-sporepop'],r:['arch-beehaven','dvd-thistle-teal'],e:['bfs-the-growth','arch-mintkin'],l:['dvd-lily-raft'],m:['ucr-the-mother-bloom']}),
 pack('new-worlds','New Worlds','Small enough to carry. Still have weather.',['#38c0a8','#ffcf6a','#08203a'],
  [flag('g-viridia','Viridia in Bloom','Rustbound','Somebody finally planted something.','rb-viridia'),'g-helios'],
  {c:['rb-ochre','rb-rill','arc-mars'],u:['rb-haven','rb-hearth','arc-jupiter'],r:['rb-pearl','rb-opal'],e:['rb-eidolon','arc-azure-depths'],l:['rb-wormhole'],m:['arc-golden-asteroid']}),
 pack('lost-temple','Lost Temple','Take a pet. Leave the idol. Actually, take the idol.',['#ffd34a','#2fd0c6','#1e2410'],
  [flag('g-golden-idol','The Golden Idol','Guanlong Rush','It stood still for a thousand years. It got bored.','arc-stone-idol'),'g-singularity'],
  {c:['bfs-death-rats','dvd-trail-foxhound','ucr-vault-moth'],u:['ucr-glass-lancer','bfs-the-cartographer','dvd-digger-dachshund'],r:['so2-titan','ucr-echo-bell'],e:['arc-guanlong','ucr-the-bell-keeper'],l:['ucr-the-astrolabe'],m:['ucr-the-blue-rival']}),
 pack('pole-position','Pole Position','Nobody in this pack has ever used the brakes.',['#ff5a3a','#5af0ff','#22080c'],
  [flag('g-slide-king','The Slide King','Slide Between','Undefeated. Usually sideways.','arc-slide-racer'),'g-dreadnought'],
  {c:['arc-violet','arc-lime','dvd-zoomie-whippet'],u:['arc-sunny','arc-ember','dvd-skater-schnauzer'],r:['arc-moss-the-driver','so2-streak'],e:['tf-razor','dvd-whippet-rocket'],l:['arc-dragonfly'],m:['tf-slipstream']}),
 pack('live-wire','Live Wire','Do not pet with wet hands.',['#7a8aff','#ffe27a','#120f38'],
  ['g-storm-duck',flag('g-living-coil','The Living Coil','The Undercroft','Woke up one morning. Thrilled about it.','ucr-tesla-coil')],
  {c:['so2-spark','arch-zip','bfs-the-electrician'],u:['dvd-spark-duck','so2-glint','arc-lock-on-laser'],r:['dvd-zappy-drake','arch-voltling'],e:['so2-blitz','so2-binary-star'],l:['arc-rival-bot'],m:['so2-dynamo']}),
 pack('total-chaos','Total Chaos','We stopped asking questions.',['#ff5bb0','#5af0ff','#250a3a'],
  ['g-smiler',flag('g-hyperchaos','Hyperchaos Unbound','Crazy Sort','Several bad ideas sharing one face.','arc-hyperchaos')],
  {c:['bfs-bursters','so2-dice','dvd-boomerang-bufflehead'],u:['arc-jinx','so2-juggler','so2-carousel'],r:['so2-glitch','so2-ricochet-box'],e:['so2-echo-shifter','bfs-level-fun-survivor'],l:['bfs-the-noclipper'],m:['so2-phase-shifter']}),
 pack('buried-treasure','Buried Treasure','X marks the spot. The spot has teeth.',['#ffd34a','#e8505a','#2a1204'],
  ['g-leviathan-bishop',flag('g-hoard','The Hoard','Gacha original','A chest that swallowed a dragon. Or the reverse.','ucr-gilded-quarry')],
  {c:['so2-penny','dvd-penny-paddler','dvd-anchorbill'],u:['dvd-piggybank-pintail','ucr-gilded-quarry','dvd-shiny-shelduck'],r:['arc-container-ship','dvd-toll-teal'],e:['so2-anchor','dvd-magnet-mallard'],l:['dvd-captain-salty'],m:['ucr-drowned-knight']}),
 pack('mission-control','Mission Control','T-minus whenever you are ready.',['#6ac8ff','#ff7a3a','#0a1a34'],
  [flag('g-rover-prime','Rover Prime','Rustbound','Every upgrade the budget said no to.','rb-rover-rb-1'),'g-apollo'],
  {c:['rb-cinder-lander','rb-launchpad','so2-orbiter'],u:['rb-pioneer','rb-crashed-lander','dvd-lookout-duck'],r:['rb-asteroid-net','arc-deep-field-telescope'],e:['rb-wayfarer','rb-orbital-station'],l:['arc-ark-command-module'],m:['rb-wormhole-gate']}),
 pack('fresh-from-the-oven','Fresh From the Oven','Smells amazing. Please do not eat them.',['#ffb86a','#e8405a','#3a1808'],
  ['g-kiln-saint',flag('g-loaf-lord','The Loaf Lord','Ducks vs. Dogs 2','He has risen. Several times, overnight.','dvd-sourdough-starter')],
  {c:['dvd-sourdough-starter','arc-zest','dvd-hungry-husky'],u:['dvd-syrup-smew','arch-boomberry','arc-taffy'],r:['dvd-pepperbeak','dvd-twisty-teal'],e:['dvd-sizzle-scoter','ucr-ash-mortar'],l:['arch-rumble'],m:['arc-blue-inferno']}),
 pack('below-zero','Below Zero','Keep refrigerated.',['#8ae4ff','#ffffff','#0a2444'],
  ['g-frostfang',flag('g-emperor-frostbill','Emperor Frostbill','Ducks vs. Dogs 2','Ponds freeze when he waddles by.','dvd-frostbill')],
  {c:['dvd-snowdrift','arch-frostfin','rb-shard'],u:['dvd-snowball-samoyed','dvd-sled-husky','so2-rime'],r:['dvd-frostbill','rb-cryo-microbe-colony'],e:['arc-aurora-frost','rb-argent'],l:['rb-nix'],m:['tf-solstice']}),
 pack('bad-dogs','Who Let Them Out?','They know what they did.',['#ff7a4a','#c9a0ff','#28101c'],
  ['g-mutt-mech',flag('g-cerber-mutt','Cerber-Mutt','Ducks vs. Dogs 2','Three heads, three opinions, one tail.','dvd-hungry-husky')],
  {c:['dvd-muddy-mutt','dvd-slobber-spaniel','arc-guard-dog'],u:['dvd-fence-hopper','bfs-hound','dvd-pogo-poodle'],r:['dvd-werewoof','dvd-bulldozer-bulldog'],e:['dvd-marsh-mastiff','so2-fang'],l:['dvd-countess-howlsworth'],m:['tf-biscuit']}),
 pack('squish','Squish','Soft on the outside. Soft on the inside too.',['#5ae8a0','#ff8ab8','#0a2a2a'],
  ['g-dread-crown',flag('g-king-glub','King Glub','Crazy Sort','He never did get home. He got a castle.','arc-glub')],
  {c:['arc-glub','arch-pip-the-squircle','arch-pod'],u:['arch-twinkle','arch-tempo-the-squircle','arch-mender'],r:['so2-sponge','arch-ward'],e:['arch-moonmoth','arch-riftlet'],l:['arch-bramble-the-squircle'],m:['arc-blitz']}),
 pack('night-shift','Night Shift','They clock in when you clock out.',['#8a7bff','#ffb04a','#0e0a1e'],
  [flag('g-ashen-custodian','The Head Custodian','The Undercroft','Has swept the same hall for a century. Nearly done.','ucr-the-ashen-custodian'),'g-count-barkula'],
  {c:['bfs-night-guard','dvd-lantern-loon','so2-halo'],u:['dvd-lantern-duck','ucr-candle-wisp','bfs-radio-operator'],r:['ucr-the-lampwright','tf-mail-train'],e:['so2-shade','arc-something-watching'],l:['tf-nightfall'],m:['tf-specter']}),
 pack('do-not-disturb','Do Not Disturb','Whatever they are guarding, leave it.',['#82b8df','#ff6b6b','#101824'],
  ['g-iron-warden','g-hunter'],
  {c:['bfs-crawlers','dvd-screen-door-shepherd','arch-skitter-the-squircle'],u:['dvd-shield-shoveler','so2-bulwark','dvd-helmet-hound'],r:['so2-stalker','ucr-suture-priest'],e:['ucr-iron-bulwark','bfs-the-windows'],l:['so2-wrecking-ball'],m:['bfs-containment-director']})
];
export const GACHA_PACK=Object.fromEntries(GACHA_PACKS.map(p=>[p.id,p]));

/** Every pet by id: {id,name,tier,packs,game,line,odds,boost,flagship}. Regular pets share the id of the card they came from.
 *  A pet can be in several packs. Its rarity, and so its odds, are the same in all of them. */
export const PET={};
for(const p of GACHA_PACKS){
 for(const [t,ids]of Object.entries(p.pets))for(const id of ids){
  const card=CARD[id];if(!card)throw Error('Gacha: no card called '+id);
  if(PET[id]){if(PET[id].tier!==t)throw Error('Gacha: '+id+' has two rarities');PET[id].packs.push(p.id);continue;}
  PET[id]={id,name:card.name,tier:t,packs:[p.id],game:card.sub,line:card.text,odds:PET_TIERS[t].odds/ids.length,boost:PET_TIERS[t].boost,flagship:false};
 }
 p.flagships.forEach((f,i)=>{
  if(typeof f==='string'){if(PET[f]?.odds!==FLAGSHIP_ODDS[i])throw Error('Gacha: '+f+' is out of place in '+p.id);PET[f].packs.push(p.id);p.flagships[i]=PET[f];return;}
  if(!CARD[f.like])throw Error('Gacha: no card called '+f.like);p.flagships[i]=PET[f.id]={...f,tier:'g',packs:[p.id],odds:FLAGSHIP_ODDS[i],boost:PET_TIERS.g.boost,flagship:true};
 });
}
export const PETS=Object.values(PET);
/** Every pet a fusion of this rarity can make, all equally likely. */
export const fusePool=tier=>PETS.filter(p=>p.tier===FUSE_INTO[tier]);
const LISTS=Object.fromEntries(GACHA_PACKS.map(p=>[p.id,[...Object.values(p.pets).flat().map(id=>PET[id]),...p.flagships]]));
/** Everything in a pack: its regular pets from most to least common, then its two flagships. */
export const packPets=id=>LISTS[id]||[];

// ---------- The packs on sale ----------
// They change twice a day, at midnight and noon Central Time (Oklahoma).
// All the packs make a block of nine turns: every pack appears once in each block, three a turn. No pack is on
// two turns running, and no flagship is in two packs at once. The order comes from the block's number, so
// everyone sees the same.
export const PACKS_PER_TURN=3;
const FIRST_DAY=Date.UTC(2026,11,26)/86400000,TURNS=GACHA_PACKS.length/PACKS_PER_TURN,FIRST_TURN=4,LAST_OF_NINE=['deep-end','blast-off','royal-court'],hourFormat=new Intl.DateTimeFormat('en-US',{timeZone:QUEST_ZONE,hour:'numeric',hourCycle:'h23'}),blocks=[];
function shuffled(seed){let h=2166136261;for(const c of seed){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}
 const next=()=>{h=Math.imul(h^h>>>15,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return h>>>0;},list=GACHA_PACKS.map(p=>p.id);
 for(let i=list.length-1;i>0;i--){const j=next()%(i+1);[list[i],list[j]]=[list[j],list[i]];}return list;}
const clash=list=>list.some((id,i)=>i%PACKS_PER_TURN===0&&new Set(list.slice(i,i+PACKS_PER_TURN).flatMap(p=>GACHA_PACK[p].flagships.map(f=>f.id))).size<PACKS_PER_TURN*2);
function block(n){
 for(let i=blocks.length;i<=n;i++){const last=i?blocks[i-1].slice(-PACKS_PER_TURN):LAST_OF_NINE;let list,k=0;do list=shuffled('gacha27:'+i+':'+k++);while(list.slice(0,PACKS_PER_TURN).some(id=>last.includes(id))||clash(list));blocks.push(list);}
 return blocks[n];
}
/** Which half-day `now` falls in, counting on from midnight Central Time on 26 December 2026. */
function turnAt(now){const [y,m,d]=questDay(now).split('-').map(Number);return Math.max(0,(Date.UTC(y,m-1,d)/86400000-FIRST_DAY)*2+(+hourFormat.format(now)>=12?1:0));}
/** The three pack ids on sale at `now`. */
export function packsNow(now=Date.now()){// The 27-pack line-up starts at midnight on 28 December 2026. Until then, the last three of the first nine stay on.
 const turn=turnAt(now)-FIRST_TURN;if(turn<0)return [...LAST_OF_NINE];const at=turn%TURNS*PACKS_PER_TURN;return block(Math.floor(turn/TURNS)).slice(at,at+PACKS_PER_TURN);}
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
