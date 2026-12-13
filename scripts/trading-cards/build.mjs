// Builds public/cards-catalog.js: every Trading Card, pulled from the games' own data where it exists.
// Run: node scripts/trading-cards/build.mjs
// Card ids are stored in players' collections, so never rename or remove an id once shipped.
import fs from 'node:fs';
import vm from 'node:vm';

const root=new URL('../../',import.meta.url);
const read=path=>fs.readFileSync(new URL(path,root),'utf8');
const unq=s=>s.replace(/\\'/g,'’').replace(/\\"/g,'"').replace(/'/g,'’');
const slug=s=>s.toLowerCase().replace(/[’'.=)(]/g,'').replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const sentence=s=>{s=s.trim().replace(/\s+/g,' ');if(s.length<=160)return s;const head=s.slice(0,160);let cut=-1;for(const m of head.matchAll(/[.!?](?=\s)/g))if(m.index>=50&&!/(Co|Mr|Dr|St|vs)$/.test(head.slice(0,m.index)))cut=m.index;return cut>0?head.slice(0,cut+1):head.slice(0,157).replace(/\s+\S*$/,'')+'…';};
function hash(s){let h=2166136261;for(const c of s){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
const pick=(list,seed)=>list[hash(seed)%list.length];

const cards=[],ids=new Set();
function add(pack,game,name,tier,art,text,sub=''){
 const id=pack+'-'+slug(name);
 if(ids.has(id))throw Error('Duplicate card id '+id);
 if(!'curelms'.includes(tier)||tier.length!==1)throw Error('Bad tier '+tier+' for '+name);
 ids.add(id);
 // Each card's own weight inside its rarity, so no two cards share the same pull rate.
 const w=Math.round((0.62+(hash(id)%1000)/1000*0.76)*1000)/1000;
 cards.push({id,pack,game,name,sub,tier,w,art,text:sentence(unq(text))});
}

// ================= Square Off 2 =================
{
 const src=read('public/games/square-off-2/js/upgrades.js')+read('public/games/square-off-2/js/secrets.js');
 const re=/(\w+): \{ name: '([^']*)', title: '([^']*)', role: '([^']*)',(?: secret: true,)? stars: (\d),[^\n]*\n\s*look: \{ body: '([^']*)', dark: '([^']*)', off: '([^']*)', plate: '([^']*)', jet: '([^']*)'[^\n]*\n\s*desc: '((?:[^'\\]|\\.)*)'/g;
 const secret={vortrox:'s',flip:'s',original:'m',lumen:'m',tabby:'m',dynamo:'m'};
 let m,n=0;
 while((m=re.exec(src))){
  n++;const [,key,name,title,role,stars,b,d,o,p,j,desc]=m;
  const tier=secret[key]||['c','c','u','r','e'][+stars];
  add('so2','square-off-2',name,tier,{k:'sq',b,d,o,p,j,a:key},desc,title.replace(/^the /,'The ')+' · '+(secret[key]?'Secret character':role));
 }
 if(n!==42)throw Error('Square Off 2 kits: '+n);
 const boss=read('public/games/square-off-2/js/boss.js'),i=boss.indexOf('SO.CHASSIS = {'),s=boss.slice(i,boss.indexOf('};',i));
 const cre=/(\w+): \{ name: '([^']*)',(?: base: '(\w+)',)? desc: '((?:[^'\\]|\\.)*)'.*tier: (\d)/g;
 const pal=['#9aa6b8','#ff7a5c','#7c9cc9','#c88cff','#ffd23f','#5ad7a0','#ff6fa8'];
 const special={hydra:'e',jugg:'e',blinkstorm:'e',binary:'e',hunter:'e',echo:'e',comet:'e',wrecking:'e'};
 n=0;
 while((m=cre.exec(s))){
  n++;const [,key,name,base,desc,t]=m;
  add('so2','square-off-2',name,special[key]||['c','u','r'][+t],{k:'boss',m:base||key,c:pick(pal,key)},desc,t==='0'?'Boss chassis':t==='1'?'Boss chassis':'Upgraded boss chassis');
 }
 if(n<28)throw Error('Square Off 2 chassis: '+n);
 add('so2','square-off-2','The Boss','l',{k:'boss',m:'final',c:'#ff4d5e'},'Shoulder cannons, a bad mood and a whole workshop of upgrades. It learns from every round.','The one you came to beat');
 add('so2','square-off-2','The Workshop','r',{k:'gl',g:'⚙',c:'#ffd23f',bg:'so2'},'Between rounds you draft upgrades here. So does the boss.','Place');
 add('so2','square-off-2','Reroll','u',{k:'gl',g:'↻',c:'#22d3c5',bg:'so2'},'Not a fan of these three? Shuffle the deck and try again.','Workshop trick');
}

// ================= Backrooms: For Science =================
// The famous entities, Rock Bottom's researchers, the best-known levels and liminal places.
{
 const SHAPES={partygoer:'party',skinstealer:'tall',hound:'crawl',smiler:'smile',deathmoths:'moth',clump:'clump',dullers:'arm',jerry:'bird',facelings:'faceless',bursters:'blob',crawlers:'crawl',wretches:'tall',windows:'window',deathrats:'rat'};
 const COLORS={party:'#f4d23c',smile:'#f6f2e0',moth:'#cfc6a0',window:'#9fd4ff',rat:'#6b2f2f',bird:'#2f62d6',blob:'#7fae4a',crawl:'#5e5048',tall:'#3d3a36',faceless:'#d9cdb8',clump:'#c79a8a',arm:'#6a6e72'};
 const iconic={facelings:'c',deathmoths:'c',wretches:'c',deathrats:'c',bursters:'c',crawlers:'c',hound:'u',clump:'u',dullers:'u',smiler:'r',skinstealer:'r',jerry:'r',partygoer:'e',windows:'e'};
 const src=read('public/games/backrooms-for-science/index.html');
 const re=/id: '([\w-]+)', name: '((?:[^'\\]|\\.)*)', ref: '([^']*)', where: '([^']*)',\s*desc: '((?:[^'\\]|\\.)*)'/g;
 let m,n=0;
 while((m=re.exec(src))){
  const [,key,name,ref,where,desc]=m;if(!iconic[key])continue;n++;const shape=SHAPES[key];
  add('bfs','backrooms-for-science',unq(name).replace(/ =\)$/,''),iconic[key],{k:'ent',s:shape,c:COLORS[shape]},desc,ref.replace(/ · .*/,'')+' · '+where);
 }
 if(n!==14)throw Error('Backrooms entities: '+n);
 // Kane Pixels' headliners, as Rock Bottom plays them.
 const rb=read('public/branches/backrooms-for-science-2/rb/rb-ents.js');
 const kp={furniturecrab:['r','crab'],greenlight:['l','greenlight'],growth:['e','growth']};
 const kre=/id: '([\w-]+)', name: '((?:[^'\\]|\\.)*)', ref: "([^"]*)", where: '([^']*)',\s*desc: '((?:[^'\\]|\\.)*)'/g;n=0;
 while((m=kre.exec(rb))){const t=kp[m[1]];if(!t)continue;n++;add('bfs','backrooms-for-science',unq(m[2]),t[0],{k:'obj',s:t[1],bg:'bfs'},m[5],'Kane Pixels · Rock Bottom');}
 if(n!==3)throw Error('Kane Pixels entities: '+n);
 // Rock Bottom's researchers, drawn from their own looks.
 const core=read('public/branches/backrooms-for-science-2/rb/rb-core.js');
 const rt={halvard:'c',hazmat:'c',intern:'c',megscout:'u',guard:'u',electrician:'u',nurse:'u',radio:'u',broker:'r',cartographer:'r',salesman:'r',gambler:'r',diver:'r',camcorder:'e',funsurvivor:'e',stilllife:'e',director:'l',noclipper:'m'};
 const flavor={halvard:'A lab assistant from Halvard Lab 4 who signed up for one night shift. Still here.',hazmat:'Sealed head to toe in yellow. Whatever is out there, it isn’t getting in.',intern:'First week at the Async Research Institute, and already a clipboard full of questions.',megscout:'Major Explorer Group, field division. Knows which doors to open and which to leave alone.',guard:'Outpost 7 security. One flashlight, one chair and a very long night.',electrician:'Level 2 maintenance. When the lights go out, this is who you call.',nurse:'Outpost 7 infirmary. Never short on almond water or bandages.',radio:'M.E.G. comms. Hears everything on the line, including things that aren’t callers.',broker:'Nonaligned trade, nonaligned morals. Everything has a price, including your way out.',cartographer:'Maps levels that refuse to stay mapped.',salesman:'Backrooms Encyclopedias, Inc. Has knocked on every door down here. Some knocked back.',gambler:'A regular at the B.N.T.G. card table. Bets the whole night on a coin flip.',diver:'Came back from Level 7 with a survey, a wetsuit and a new fear of water.',camcorder:'Still filming. The footage is the only proof any of this happened.',funsurvivor:'Escaped the party. Still finding confetti in strange places.',stilllife:'A copy of a researcher. It remembers being the original.',director:'Async Oversight Board. Signs off on every night, and on every loss.',noclipper:'Fell out of reality twice. The second time, on purpose.'};
 const role=s=>s.split(' ').map((w,i)=>/^(M\.E\.G\.|B\.N\.T\.G\.|BNTG|·|\d+)$/.test(w)?w:i&&/^(THE|OF|A|AN)$/.test(w)?w.toLowerCase():w.replace(/[A-Z]+/,x=>x[0]+x.slice(1).toLowerCase())).join(' ');
 const pre=/\{ id: '([a-z0-9]+)', n: '((?:[^'\\]|\\.)*)', role: '([^']*)'[\s\S]*?look: (\{[^}]*\})/g;n=0;
 while((m=pre.exec(core))){
  const [,key,name,r,look]=m;if(!rt[key])continue;n++;
  add('bfs','backrooms-for-science',unq(name),rt[key],{k:'per',look:Function('return '+look)(),bg:'bfs'},flavor[key],(x=>/researcher/i.test(x)?x:x+' · Researcher')(role(r.replace(/,/g,''))));
 }
 if(n!==18)throw Error('Rock Bottom researchers: '+n);
 // The levels everybody knows, and the places that feel like them.
 const LEVELS=[
  ['The Lobby','e','lobby','Level 0','Damp carpet, mono-yellow wallpaper and the hum of lights that never turn off. Everyone starts here.'],
  ['Habitable Zone','u','habitable','Level 1','A concrete warehouse that goes on forever. Supply crates turn up where you least expect them.'],
  ['Pipe Dreams','c','pipes','Level 2','Hot, narrow tunnels lined with rusted pipes. Keep moving and keep your hands off the walls.'],
  ['Electrical Station','u','electrical','Level 3','Humming machinery, tangled cables and red warning lights in every direction.'],
  ['Abandoned Office','c','office','Level 4','Empty cubicles under flickering panels. The water cooler still works.'],
  ['Terror Hotel','r','hotel','Level 5','Grand halls and a thousand locked rooms. Somewhere, a party is still going.'],
  ['Lights Out','u','dark','Level 6','No light at all. If something is breathing next to you, don’t answer it.'],
  ['Thalassophobia','r','ocean','Level 7','An endless ocean under a low ceiling. The only way out is a door at the bottom.'],
  ['Cave System','c','cave','Level 8','Damp rock, narrow passages and the feeling of being followed through both.'],
  ['The Suburbs','u','suburbs','Level 9','A neighborhood frozen at midnight. The lights are on, but nobody is home.'],
  ['Field of Wheat','c','wheat','Level 10','Golden wheat under an overcast sky. Calm, open and far too quiet.'],
  ['The Endless City','u','city','Level 11','Skyscrapers in every direction and not a single car on the road.'],
  ['The Poolrooms','e','pool','Level 37','Warm water, white tiles and soft light. The calmest place you’ll ever feel uneasy.'],
  ['Level Fun =)','e','fun','Level Fun','Balloons, confetti and a party you never RSVP’d to. Do not accept the cake.'],
  ['Run For Your Life!','m','run','Level !','Red lights, one long hallway and something right behind you. Run.'],
  ['Courtyard of Windows','r','courtyard','Level 188','A quiet courtyard boxed in by a thousand windows. Some of them are watching.'],
  ['Empty Mall','c','mall','Liminal space','Every store closed, every fountain running. It’s 3 AM and the music is still on.'],
  ['Indoor Playground','u','playground','Liminal space','Tubes, slides and a ball pit, with no children anywhere in earshot.'],
  ['School Hallway','c','school','Liminal space','Rows of lockers after the last bell. The bell never rings again.'],
  ['Parking Garage','c','parking','Liminal space','Level P3, under buzzing lights. Your car was right here.'],
  ['Abandoned Waterpark','r','waterpark','Liminal space','Dry slides under the moon. Somebody forgot to drain the pool.'],
  ['The First Photo','s','firstphoto','Where it began','One grainy picture of a yellow room. The whole Backrooms grew out of it.']];
 for(const [name,tier,s,sub,text]of LEVELS)add('bfs','backrooms-for-science',name,tier,{k:'lvl',s},text,sub);
 add('bfs','backrooms-for-science','Almond Water','c',{k:'gl',g:'⚱',c:'#f2e6c4',bg:'bfs'},'The good stuff. Calms the nerves and keeps you going one more night.','Supply');
 add('bfs','backrooms-for-science','The Office','u',{k:'gl',g:'▣',c:'#e8d56a',bg:'bfs'},'Two doors, one window, a desk phone and far too many cameras.','Place · Level 0');
}

// ================= Rustbound =================
{
 const bodies=[
  ['Helios','l','star','#ffce70','#ff9a3d','The star at the heart of the system. Everything you build runs on its light.','Star'],
  ['Vesper','e','star','#ec775a','#a8402e','A quiet crimson star far beyond Helios, waiting for ships with a Stellar Drive.','Distant red dwarf'],
  ['Cinder','u','rock','#c2643d','#7a3420','Home. Red dust, iron ore and room for one very ambitious factory.','Home planet'],
  ['Luma','c','moon','#c8c3b8','#8a857c','Cinder’s small grey moon. Low gravity, easy landings, great views.','Moon'],
  ['Brontes','r','giant','#b69aa8','#7d6070','A banded giant five times heavier than Cinder. Bring a strong engine.','Gas giant'],
  ['Morrow','r','giant','#cc9b87','#b27b76','A warm banded giant orbiting Vesper.','Gas giant'],
  ['Umbra','e','giant','#879bbd','#7388ad','The biggest giant out by Vesper, cold and blue and six times Cinder’s pull.','Gas giant'],
  ['Pulsar','m','pulsar','#eefaff','#7fd8ff','A spinning dead star that sweeps the dark with beams of light.','Stellar remnant'],
  ['Wormhole','s','worm','#b4a3dc','#2a1d4a','A hole in space. What comes out the other side is up to you.','Anomaly'],
  ['Antistar','s','anti','#b4a3dc','#120d22','A star made of antimatter. Handle with extreme care.','Anomaly']
 ];
 for(const [name,tier,t,c,c2,text,sub]of bodies)add('rb','rustbound',name,tier,{k:'pl',t,c,c2},text,sub);
 const worlds=['Zephyr','Viridia','Thal','Shard','Scoria','Sable','Rime','Rill','Pyre','Pearl','Opal','Ochre','Nimbus','Hearth','Haven','Flint','Ferrum','Ember','Eidolon','Bastion','Argent'];
 const wcol={Zephyr:'#bfe3e8',Viridia:'#6fbf73',Thal:'#5d8fb8',Shard:'#a9b8d6',Scoria:'#5a4a46',Sable:'#3a3540',Rime:'#dff2fb',Rill:'#6fb0c8',Pyre:'#e0663a',Pearl:'#efe9dc',Opal:'#c9d8f0',Ochre:'#c99a4a',Nimbus:'#d7dde8',Hearth:'#d48254',Haven:'#8fc48a',Flint:'#8a8580',Ferrum:'#9b5a3c',Ember:'#ff7a45',Eidolon:'#9c8cd0',Bastion:'#7a7f8a',Argent:'#c8ccd4'};
 const wt={Eidolon:'e',Argent:'r',Viridia:'r',Pearl:'r',Opal:'r',Haven:'u',Hearth:'u',Bastion:'u',Ember:'u',Pyre:'u'};
 const lines=['A rocky world out past the giants.','Land softly. The ground here is not forgiving.','A cold little world with a lot of ore.','Worth the fuel. Mostly.','Its sky looks different every orbit.','Quiet, dusty and full of metal.','A long way from Cinder, and it feels like it.'];
 for(const name of worlds){const c=wcol[name];add('rb','rustbound',name,wt[name]||'c',{k:'pl',t:'rock',c,c2:shade(c,-.35)},pick(lines,name),'World');}
 const objs=[
  ['Wayfarer','e','ship','#acc5cd','A long-haul ship with a reactor, ion drives and room for the trip to Vesper.','Ship design'],
  ['Pioneer','r','ship','#e6d9b7','Two tanks, one engine and a dream. The first ship most captains print.','Ship design'],
  ['Cinder Lander','u','lander','#e8c25a','Gold foil, four legs and a soft touchdown on Cinder.','Lander'],
  ['Rover RB-1','u','rover','#d2d6dc','Six wheels, one camera and a lot of red dust.','Rover'],
  ['Orbital Station','r','station','#c8d0dc','Solar wings spread wide above a rust world.','Station'],
  ['Crashed Lander','r','wreck','#a08a6a','Someone got here first. Their landing went worse than yours.','Wreck'],
  ['Drill','c','drill','#c98a4a','Digs up ore all day long. Feed it power and it never complains.','Building'],
  ['Mill','c','mill','#9aa3ad','Turns ore into metal and metal into ships.','Building'],
  ['Metal Refinery','c','mill','#b07a5a','Makes the metal useful.','Building'],
  ['Solar Panel','c','solar','#4a7ad0','Power comes first.','Building'],
  ['Large Solar Array','u','solar','#3f9adf','More panels, more power, more everything.','Building'],
  ['Gas Well','u','well','#7ac0a0','Pulls fuel straight out of the ground.','Building'],
  ['Observatory','r','dome','#c6b8e8','Points at the sky and finds somewhere new to go.','Building'],
  ['Antimatter Farm','l','anti','#b4a3dc','The most dangerous crop in the system.','Building'],
  ['Refueler Station','u','station','#9ad0c0','Top up before the long burn home.','Building'],
  ['Ship Dock','u','dock','#a8b0bc','Where every printed ship takes its first breath.','Building'],
  ['Station Core','u','station','#d0d4dc','The hub every station module plugs into.','Station module'],
  ['Metal Exporter','c','crate','#b89a6a','Ships your metal off and sends credits back.','Building'],
  ['Tunnel','c','tunnel','#8a8f98','Connects two modules. Mind the draft.','Station module'],
  ['Cockpit','c','part','#e8e0d0','Every ship starts with one. Every part must connect to it.','Ship part'],
  ['Reactor','u','part','#7ad0ff','Lots of power in a small box.','Ship part'],
  ['Ion Drive','u','part','#6fa8ff','Gentle, patient and very efficient.','Ship part'],
  ['Long Tank','c','part','#d0b080','More fuel. Always more fuel.','Ship part'],
  ['Landing Wheel','c','part','#4a4f58','For when you would rather drive than fly.','Ship part']
 ];
 for(const [name,tier,s,c,text,sub]of objs)add('rb','rustbound',name,tier,{k:'rbo',s,c},text,sub);
}
function shade(hex,amt){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const f=v=>Math.max(0,Math.min(255,Math.round(amt<0?v*(1+amt):v+(255-v)*amt)));return '#'+[f(r),f(g),f(b)].map(v=>v.toString(16).padStart(2,'0')).join('');}

// ================= Arcade: every main-library game without a pack of its own =================
{
 const A=(game,list)=>{for(const [name,tier,art,text,sub]of list)add('arc',game,name,tier,art,text,sub);};
 const cars=[['You','u','#9cdcff','The blue car. Yours. Drift wide and leave the others nowhere to stand.'],['Ember','c','#ef8f64','An orange rival who loves cutting corners. Literally.'],['Violet','c','#a294d4','Patient and sneaky. Waits for you to run out of floor.'],['Lime','c','#92be53','Fast, reckless and always the first to fall.'],['Blaze','u','#ff6b6b','A Car Spleef 3D rival with a hot engine and no brakes.'],['Sunny','u','#ffd166','Bright, bouncy and somehow always in your way.'],['Moss','r','#7ee787','The calmest driver in 3D. Somehow still dangerous.']];
 for(const [name,tier,c,text]of cars)add('arc',name==='Blaze'||name==='Sunny'||name==='Moss'?'car-spleef-3d':'car-spleef',name==='Moss'?'Moss the Driver':name,tier,{k:'car',c},text,name==='You'?'Car Spleef · Player car':'Car Spleef · Rival');
 const eng=read('public/games/car-spleef/engine.js'),arenas=[...eng.matchAll(/name:'([^']*)',tile:/g)].map(m=>m[1]);
 const at={'The Racetrack':'r','Swiss Grid':'u','Keyhole Park':'u','Roundabout':'c'};
 for(const name of Object.keys(at)){if(!arenas.includes(name))throw Error('Car Spleef arena missing: '+name);add('arc','car-spleef',name,at[name],{k:'arena',c:pick(['#9cdcff','#ef8f64','#a294d4','#92be53'],name)},pick(['Every tile you drive over crumbles behind you.','Last car standing wins the arena.','Plan your route. The floor won’t wait.','Drift across the corners and cut them off.','Watch the gaps. They grow fast.'],name),'Car Spleef · Arena');}
 const cs=read('public/games/crazy-sort/index.html'),blobs=[...cs.matchAll(/name: '(\w+)',\s*color: '([^']*)', dark: '([^']*)', light: '([^']*)', face: '(\w+)'/g)];
 if(blobs.length!==6)throw Error('Crazy Sort blobs: '+blobs.length);
 const bt={Blitz:'e',Jinx:'r',Taffy:'u',Glub:'c',Zest:'c',Moss:'u'},bl={Blitz:'Always angry. Sort it fast or it sorts you.',Glub:'A droopy, soggy little blob who just wants to go home.',Zest:'Grinning from ear to ear, even mid-sort.',Moss:'Too sleepy to care which bin it ends up in.',Jinx:'One big eye. One big attitude.',Taffy:'The cutest thing on the belt, and it knows it.'};
 for(const [,name,c,d,l,f]of blobs)add('arc','crazy-sort',name==='Moss'?'Moss the Blob':name,bt[name],{k:'blob',c,d,l,f},bl[name],'Crazy Sort · Blob');
 add('arc','crazy-sort','Hyperchaos','s',{k:'gl',g:'✺',c:'#ff2fb4',bg:'arc'},'For players who found Chaos too relaxing.','Crazy Sort · Mode');
 const sea=[['The Diver','u','diver','#ffd166','Alone at the bottom with a sonar, a lamp and a shrinking air tank.','Deep Signal · You'],['Submarine','r','sub','#ffb347','Home base above the dive. It refills your air on every descent.','Deep Signal · Vehicle'],['Hunter','r','hunter','#ff6b6b','It follows the light. Make sure the light isn’t you.','Deep Signal · Creature'],['Eel','c','eel','#8fd16b','Long, quick and hidden in the rocks until it isn’t.','Deep Signal · Creature'],['Jelly','c','jelly','#e0a0ff','Drifts. Stings. Drifts some more.','Deep Signal · Creature'],['Relic Cache','e','relic','#f0bd89','Something old and precious, buried in the silt.','Deep Signal · Salvage'],['The Drowned Fleet','l','biome','#f0bd89','Steel sleeps. The water does not.','Deep Signal · Biome'],['The Midnight Rift','m','biome','#b9b8f0','Follow the light. Watch what follows you.','Deep Signal · Biome']];
 for(const [name,tier,s,c,text,sub]of sea)add('arc','deep-signal',name,tier,{k:'sea',s,c},text,sub);
 A('square-off',[
  ['The Square','u',{k:'sq',b:'#4aa8ff',d:'#2a6ac0',o:'#ffd23f',p:'#f4ead5',j:'#23395b',a:'so1-square'},'Build your arsenal one round at a time, then survive one more.','Square Off · You'],
  ['The Big Square','e',{k:'boss',m:'final',c:'#ff7a3a'},'The first boss. Every round, you choose how it evolves.','Square Off · Boss'],
  ['Enemy Upgrade','c',{k:'gl',g:'▲',c:'#ff5b5b',bg:'so2'},'Pick an upgrade for yourself, then pick one for your enemy.','Square Off · Twist'],
  ['Slide Sideways','c',{k:'gl',g:'⇄',c:'#22d3c5',bg:'so2'},'The first trick the tutorial teaches. Still the most useful one.','Square Off · Move']]);
 A('meridian-space-program',[
  ['Colossus Lifter','u',{k:'obj',s:'rocket',c:'#d04a3a',bg:'space'},'The heavy lifter. Big enough to get almost anything off the ground.','Meridian · Rocket part'],
  ['Ark Command Module','r',{k:'obj',s:'capsule',c:'#3a7ad0',bg:'space'},'A crew capsule built for the long trips.','Meridian · Crew module'],
  ['Daedalus Pulse Engine','l',{k:'obj',s:'engine',c:'#7ad7ff',bg:'space'},'Late-game propulsion that turns the outer planets into a weekend trip.','Meridian · Engine'],
  ['Deep Field Telescope','r',{k:'obj',s:'telescope',bg:'space'},'Point it anywhere and science comes back.','Meridian · Science'],
  ['Mars','c',{k:'pl',c:'#c8643a',c2:'#6a2a12',t:'rock',bg:'space'},'The red one. A favorite first landing.','Meridian · Planet'],
  ['Jupiter','u',{k:'pl',c:'#d8a46a',c2:'#7a4a2a',t:'giant',bg:'space'},'Huge, striped and very hard to leave once you’re close.','Meridian · Planet']]);
 A('slide-between',[
  ['Slide Racer','c',{k:'obj',s:'robot',c:'#4ad0ff'},'Built for one thing: getting down the slide first.','Slide Between · Racer'],
  ['Rival Bot','u',{k:'obj',s:'robot',c:'#ff7a3a'},'Takes every shortcut it can find, and a few it can’t.','Slide Between · Rival'],
  ['Floating Doors','c',{k:'obj',s:'doors'},'Doors drift beside the slide, going nowhere in particular.','Slide Between · Course'],
  ['The Shortcut','r',{k:'obj',s:'slide'},'Jump off, land lower, win big. Or miss and start over.','Slide Between · Trick']]);
 A('neon-slip',[
  ['Original','c',{k:'obj',s:'ship',c:'#ff5bb0',bg:'space'},'The ship you start with. Plenty of players never trade it in.','Neon Slip · Ship'],
  ['Dragonfly','r',{k:'obj',s:'wings',c:'#6aff9a',bg:'space'},'Light, quick and twitchy in all the right ways.','Neon Slip · Ship'],
  ['Dreadnought','e',{k:'obj',s:'heavyship',c:'#b46bff',bg:'space'},'Heavy plating and a presence that clears the lane.','Neon Slip · Ship'],
  ['Wrecking Balls','u',{k:'obj',s:'wrecking',c:'#ffd34a',bg:'space'},'Watch the swing, then slip through the gap.','Neon Slip · Obstacle'],
  ['Lock-On Laser','u',{k:'obj',s:'laser',c:'#ff3a5a',bg:'space'},'It aims first and fires second. Be gone by then.','Neon Slip · Obstacle'],
  ['Comet Rain','c',{k:'obj',s:'asteroid',c:'#ff9a3a',bg:'space'},'Rocks from above, sparks everywhere.','Neon Slip · Obstacle']]);
 A('stellar-forge',[
  ['Aurora Frost','c',{k:'pl',c:'#bfe8ff',c2:'#4a7aa8',t:'rock',bg:'space'},'A polar world wrapped in ice under green skies.','Stellar Forge · World'],
  ['Azure Depths','u',{k:'pl',c:'#3a8ad8',c2:'#0a2a5a',t:'rock',bg:'space'},'An ocean world, blue from pole to pole.','Stellar Forge · World'],
  ['Blue Inferno','r',{k:'pl',c:'#6ab8ff',c2:'#1a4aa8',t:'star',bg:'space'},'A star burning so hot it turned blue.','Stellar Forge · Star'],
  ['Golden Asteroid','e',{k:'obj',s:'asteroid',c:'#ffd34a',bg:'space'},'Rare, shiny and worth chasing across the whole system.','Stellar Forge · Find'],
  ['Black Hole Farm','l',{k:'pl',c:'#b46bff',c2:'#120a20',t:'worm',bg:'space'},'Harvesting energy from the edge of nothing.','Stellar Forge · Build']]);
 A('arcade-tycoon',[
  ['Corner Arcade','c',{k:'obj',s:'storefront',c:'#ff5bb0',bg:'floor'},'Where every empire starts: a few cabinets and a dream.','Arcade Tycoon · Venue'],
  ['Claw Machine','c',{k:'obj',s:'claw',c:'#ff7a3a',bg:'floor'},'The prize is right there. It’s always right there.','Arcade Tycoon · Attraction'],
  ['Pinball Table','u',{k:'obj',s:'pinball',bg:'floor'},'Flippers, bumpers and a crowd watching every ball.','Arcade Tycoon · Attraction'],
  ['Prize Counter','u',{k:'obj',s:'counter',c:'#3a7ad0',bg:'floor'},'Where the tickets go, and the kids follow.','Arcade Tycoon · Attraction'],
  ['The Mascot','r',{k:'obj',s:'mascot',c:'#ffb347',bg:'floor'},'Waves, poses for photos and keeps the visitors smiling.','Arcade Tycoon · Staff'],
  ['The Grand Arcade','l',{k:'obj',s:'grand',c:'#ffd34a',bg:'floor'},'The final venue. Six locations later, your corner arcade made it.','Arcade Tycoon · Venue']]);
 A('cargo-swing',[
  ['The Crane','c',{k:'obj',s:'crane',c:'#3a7ad0',bg:'dock'},'Swing, drop, and hope the ship holds still.','Cargo Swing · Crane'],
  ['Container Ship','u',{k:'obj',s:'cargoship',bg:'dock'},'It keeps moving. Your stack needs to keep up.','Cargo Swing · Ship'],
  ['Heavy Machinery','r',{k:'obj',s:'container',c:'#e8b020',bg:'dock'},'The heaviest load. Put it in the wrong spot and everything tips.','Cargo Swing · Cargo'],
  ['Perfect Stack','e',{k:'obj',s:'stack',bg:'dock'},'Balanced, tall and somehow still aboard.','Cargo Swing · Feat']]);
 A('pocket-heist',[
  ['Security Guard','c',{k:'per',look:{skin:'#c68a62',hair:'#222',hs:'cap',top:'#2a3a5a',col:'shirt',acc:'flashlight',capC:'#1e2a44'},bg:'museum'},'Walks the same route every night. Learn it.','Pocket Heist · Guard'],
  ['Security Camera','c',{k:'obj',s:'camera',bg:'museum'},'Sweeping left, then right. Time it.','Pocket Heist · Hazard'],
  ['Laser Grid','u',{k:'obj',s:'lasers',c:'#ff3a3a',bg:'museum'},'Red lines, tight gaps and no room for mistakes.','Pocket Heist · Hazard'],
  ['Guard Dog','u',{k:'obj',s:'dog',bg:'museum'},'Hears everything. Who let the dogs in?','Pocket Heist · Hazard'],
  ['The Thief','r',{k:'per',look:{skin:'#e0aa82',hair:'#1a1a1a',hs:'hood',top:'#22222a',col:'hoodie',acc:'none'},bg:'museum'},'Soft shoes, quick hands and a plan for every job.','Pocket Heist · You'],
  ['The Vault','e',{k:'obj',s:'vault',bg:'museum'},'Crack it quietly and the job is yours.','Pocket Heist · Target'],
  ['The Masterpiece','l',{k:'obj',s:'painting',bg:'museum'},'The big one. Every heist has been leading here.','Pocket Heist · Target']]);
 A('ricochet-club',[
  ['The Marble','c',{k:'obj',s:'marble',c:'#d04a6a',bg:'felt'},'One shot, a few rails and every star on the table.','Ricochet Club · Marble'],
  ['The Felt Room','c',{k:'obj',s:'table',bg:'felt'},'The first club. Bank shots start here.','Ricochet Club · Club'],
  ['Glass House','u',{k:'obj',s:'glass',bg:'felt'},'Glass walls that break after one hit.','Ricochet Club · Club'],
  ['Portal Parlor','r',{k:'obj',s:'portal',bg:'felt'},'In one side, out the other, still rolling.','Ricochet Club · Club'],
  ['Gravity Lounge','e',{k:'obj',s:'gravity',c:'#b46bff',bg:'felt'},'Gravity wells bend every shot around them.','Ricochet Club · Club']]);
 A('parcel-panic',[
  ['Delivery Van','c',{k:'obj',s:'van',c:'#d04a3a',bg:'warehouse'},'Pack it tight. Every row you fill gets dispatched.','Parcel Panic · Van'],
  ['Parcel','c',{k:'obj',s:'box',bg:'warehouse'},'Fragile? Probably. Handle with care anyway.','Parcel Panic · Parcel'],
  ['Box Cutter','u',{k:'obj',s:'cutter',bg:'warehouse'},'A handy tool when a parcel just won’t fit.','Parcel Panic · Tool'],
  ['Forklift','r',{k:'obj',s:'forklift',c:'#e8b020',bg:'warehouse'},'Moves the big stuff so you don’t have to.','Parcel Panic · Tool'],
  ['Full Row','e',{k:'obj',s:'grid',bg:'warehouse'},'Every slot filled, one clean dispatch.','Parcel Panic · Feat']]);
 A('odd-hours',[
  ['Camera Feed','c',{k:'obj',s:'monitor',bg:'museum'},'Eight cameras, seven nights. Spot what changed.','Odd Hours · Monitor'],
  ['Portrait Gallery','c',{k:'obj',s:'room',v:'gallery'},'Count the portraits. Then count them again.','Odd Hours · Room'],
  ['Natural History','u',{k:'obj',s:'room',v:'fossil'},'The skeleton was facing the other way last night.','Odd Hours · Room'],
  ['Planetarium','u',{k:'obj',s:'room',v:'planetarium'},'The stars are fine. It’s the extra planet that worries you.','Odd Hours · Room'],
  ['Sculpture Hall','r',{k:'obj',s:'room',v:'sculpture'},'Statues don’t move. Write it down if they do.','Odd Hours · Room'],
  ['Intruder','e',{k:'obj',s:'intruder'},'Someone who shouldn’t be here. File the report.','Odd Hours · Anomaly'],
  ['Something Watching','s',{k:'obj',s:'eyes'},'Not an object, not a person. Just eyes in the dark.','Odd Hours · Anomaly']]);
}

// ================= Ducks vs. Dogs =================
{
 const ctx={window:{}};vm.createContext(ctx);
 vm.runInContext(read('public/games/ducks-vs-dogs-2/js/data.js'),ctx);vm.runInContext(read('public/games/ducks-vs-dogs-2/js/data2.js'),ctx);
 const D=ctx.window.DVD,seen=new Set();
 for(const [key,d]of Object.entries(D.DUCKS)){const cost=d.cost||0,tier=cost<=50?'c':cost<=100?'u':cost<=150?'r':'e';seen.add(d.name);add('dvd','ducks-vs-dogs-2',d.name,tier,{k:'duck',c:d.color||'#ffd84a',a:key},d.desc||d.blurb||'','Ducks vs. Dogs 2 · Duck');}
 for(const [key,d]of Object.entries(D.DOGS)){const hp=d.hp||0,tier=key==='bulldozer'?'e':hp<=200?'c':hp<=300?'u':'r';seen.add(d.name);add('dvd','ducks-vs-dogs-2',d.name,tier,{k:'dog',c:d.color||'#c98d4f',a:key},d.desc||d.blurb||'','Ducks vs. Dogs 2 · Dog');}
 const bt={barkley:'l',countess:'l',salty:'l',frostfang:'m',mech:'m',barkula:'s'};
 for(const [key,d]of Object.entries(D.BOSSES)){add('dvd','ducks-vs-dogs-2',d.name.replace(/’s Mega-Mutt Mech$/,'’s Mega-Mutt Mech'),bt[key]||'l',{k:'dog',c:d.color||'#7d8796',a:key,boss:1},d.desc||d.blurb||'','Ducks vs. Dogs 2 · Boss');seen.add(d.name);}
 add('dvd','ducks-vs-dogs-2',D.COACH||'Coach Quackers','e',{k:'duck',c:'#ffd84a',a:'coach'},'Blows the whistle, explains the plan and believes in every duck on the pond.','Ducks vs. Dogs 2 · Coach');
 // The original Ducks vs Dogs: ducks have a description, dogs have bite.
 const one=read('public/games/ducks-vs-dogs/model.js')+read('public/games/ducks-vs-dogs/expansion.js');
 for(const m of one.matchAll(/name:'([^']*)',cost:(\d+),[^}]*?description:'((?:[^'\\]|\\.)*)',color:'(#[0-9a-f]+)'/g)){const [,name,cost,desc,c]=m;if(seen.has(name))continue;seen.add(name);add('dvd','ducks-vs-dogs',name,+cost<=75?'c':+cost<=150?'u':'r',{k:'duck',c,a:slug(name)},desc,'Ducks vs Dogs · Duck');}
 const barks={};for(const m of one.matchAll(/name:'([^']*)',hp:(\d+),speed:[^}]*?bite:(\d+)[^}]*?color:'(#[0-9a-f]+)'/g)){const [,name,hp,bite,c]=m;if(seen.has(name))continue;seen.add(name);barks[name]=1;add('dvd','ducks-vs-dogs',name,+hp>=600?'e':+hp>=300?'u':'c',{k:'dog',c,a:slug(name)},pick(['Follows its nose straight to your pond.','Hungry, muddy and very determined.','Wants the bread. All of the bread.','A good dog with a bad plan.','Barks first, asks questions never.'],name),'Ducks vs Dogs · Dog');}
}

// ================= The Undercroft =================
{
 const src=read('public/games/the-undercroft/index.html');
 const shapes={spider:'spider',wings:'wings',legs:'legs',diamond:'diamond',triangle:'triangle',cross:'cross',shield:'shield',hex:'hex',bell:'bell'};
 let n=0;
 for(const m of src.matchAll(/name:'([^']*)',depth:(\d+),color:'([^']*)',hp:[\d.]+,shape:'(\w+)',desc:'((?:[^'\\]|\\.)*)'/g)){
  n++;const [,name,depth,c,shape,desc]=m,d=+depth;add('ucr','the-undercroft',name,d<=3?'c':d<=6?'u':d<=9?'r':'e',{k:'ucr',s:shapes[shape]||shape,c},desc,'Enemy · Depth '+d);
 }
 if(n<8)throw Error('Undercroft enemies: '+n);
 n=0;
 for(const m of src.matchAll(/name:'([^']*)',icon:'([^']*)',tier:(\d),[^}]*?color:'([^']*)'[^}]*?desc:'((?:[^'\\]|\\.)*)'/g)){
  n++;const [,name,icon,tier,c,desc]=m;add('ucr','the-undercroft',name,name==='The Last Word'?'l':['c','u','r','e'][+tier],{k:'wpn',g:icon,c},desc,'Weapon · Tier '+(+tier+1));
 }
 if(n<25)throw Error('Undercroft weapons: '+n);
 const wardens=[['The Bell Keeper','l','bell','#f59eb5','Waits at the bottom of every fifth flight with a bell that never stops ringing.'],['The Iron Warden','l','shield','#82b8df','Picks weapons for you to fear. Break the keeper to go deeper.'],['The Ashen Custodian','m','cross','#f3bb79','Keeps the deepest halls swept clean of visitors.'],['The Blue Rival','s','diamond','#4a8cff','Another delver, just as stubborn as you. Beat it in a duel to claim the blue chest.']];
 for(const [name,tier,s,c,text]of wardens)add('ucr','the-undercroft',name,tier,{k:'ucr',s,c,boss:1},text,'Warden');
 const relics=[['Elastic Heart','u','♥','#ff7a9a','Bounces back from more than it should.'],['Second Skin','u','◈','#9ad0ff','One more layer between you and the floor.'],['Green Thumb','c','❦','#7ad07a','Things grow back faster around you.'],['Bargain Hunter','c','¤','#ffd166','The vault always has a deal for you.'],['Lucky Shot','u','✧','#ffe680','Sometimes the bullet knows where to go.'],['Hair Trigger','c','⌁','#ff9a5c','Fire first. Think later.'],['Scavenger','c','⚒','#c0a070','Nothing down here goes to waste.'],['Scrap Magnet','c','⊂','#a0a8b0','Loose scrap flies to you.'],['Quiet Recovery','u','☾','#b0a8e0','Heal a little while nobody is shooting.'],['Hardened Edges','c','◆','#8ab0c8','Sharper shots, tougher edges.'],['Hot Chamber','u','♨','#ff7a45','The barrel stays hot. So do your shots.'],['Patchwork','c','✚','#77e8cb','Stitched together and still standing.']];
 for(const [name,tier,g,c,text]of relics)add('ucr','the-undercroft',name,tier,{k:'wpn',g,c,relic:1},text,'Upgrade');
}

// ================= Archives =================
{
 const sq=read('public/games/squircle-siege/index.html')+(fs.existsSync(new URL('public/games/squircle-siege/game.js',root))?read('public/games/squircle-siege/game.js'):'');
 const all=fs.readdirSync(new URL('public/games/squircle-siege/',root),{recursive:true}).filter(f=>/\.(js|html)$/.test(f)).map(f=>read('public/games/squircle-siege/'+f.replaceAll('\\','/'))).join('\n')||sq;
 let n=0;const seen=new Set();
 for(const m of all.matchAll(/name:'([^']*)',role:'([^']*)',color:'([^']*)',accent:'([^']*)',shape:'(\w+)',cost:(\d+)/g)){
  const [,name,role,c,a,s,cost]=m;if(seen.has(name))continue;seen.add(name);n++;
  add('arch','squircle-siege',name==='Pip'?'Pip the Squircle':name==='Tempo'?'Tempo the Squircle':name==='Bramble'?'Bramble the Squircle':name,+cost<=180?'c':+cost<=280?'u':+cost<=400?'r':'e',{k:'sqc',c,a,s},role+' defender. Costs '+cost+' to place and pays it back in style.','Squircle Siege · '+role);
 }
 if(n<15)throw Error('Squircle defenders: '+n);
 n=0;
 for(const m of all.matchAll(/name:'([^']*)',hp:(\d+),speed:(\d+),reward:\d+,leak:\d+,color:'([^']*)'([^}]*)/g)){
  const [,name,hp,,c,rest]=m;if(seen.has(name))continue;seen.add(name);n++;const boss=rest.includes('boss');
  add('arch','squircle-siege',name==='Skitter'?'Skitter the Squircle':name,boss?'l':+hp>=100?'r':+hp>=60?'u':'c',{k:'sqe',c,boss:boss?1:0},boss?'The crown at the end of the path. Every defender you own will be needed.':rest.includes('stealth')?'You can’t stop what you can’t see.':rest.includes('split')?'Pop it and it pops into three.':rest.includes('regen')?'Heals itself on the walk.':rest.includes('armor')?'Thick plates shrug off small shots.':rest.includes('shield')?'A shield that soaks the first few hits.':'Marches down the path, one wobble at a time.','Squircle Siege · Enemy');
 }
 if(n<6)throw Error('Squircle enemies: '+n);
 const extra=[
  ['the-rooms-between','Yellow Offices','u','▤','#e8d56a','Endless carpet, endless hum.','The Rooms Between · Level'],['the-rooms-between','Poolrooms','r','≈','#7ad7f0','Warm water, white tile and nobody else.','The Rooms Between · Level'],['the-rooms-between','The Hotel','r','⌂','#c87a6a','Check in any time.','The Rooms Between · Level'],['the-rooms-between','The Pale Archive','e','▥','#e8e4d8','Rows of files nobody will ever read.','The Rooms Between · Level'],['the-rooms-between','Utility Tunnels','u','⊓','#8a8f98','Pipes, steam and the sound of something walking.','The Rooms Between · Level'],['the-rooms-between','Glow Stick','c','❘','#8aff8a','Snap it, shake it, see a little further.','The Rooms Between · Item'],['the-rooms-between','Chalk','c','✎','#f0f0f0','Mark the way you came. Hope it stays marked.','The Rooms Between · Item'],['the-rooms-between','Field Note','u','✉','#e8d8b0','Someone was here before you. They wrote it down.','The Rooms Between · Item'],['the-rooms-between','Utility Key','u','⚿','#d0b060','Opens the one door you need.','The Rooms Between · Item'],
  ['switchyard','Blueport','c','⊶','#5aa0e8','A busy harbor station. Trains in, trains out.','Switchyard · Station'],['switchyard','Pinecross','c','⊶','#5ab878','Where the forest line meets the coast line.','Switchyard · Station'],['switchyard','Rosebay','u','⊶','#e87a9a','The prettiest stop on the map.','Switchyard · Station'],['switchyard','Sunfield','c','⊶','#f0c040','Wheat, sunshine and a very punctual timetable.','Switchyard · Station'],['switchyard','Rush Hour','r','⇶','#ff7a45','Every train at once. Good luck.','Switchyard · Mode'],
  ['stardust-foundry','Dyson Swarm','l','◎','#ffce70','A star wrapped in mirrors. The foundry’s finest work.','Stardust Foundry · Upgrade'],['stardust-foundry','Asteroid Miner','c','☄','#a0a8b0','Cracks rocks for stardust.','Stardust Foundry · Upgrade'],['stardust-foundry','Wormhole Engine','e','◌','#b4a3dc','Stardust from somewhere else entirely.','Stardust Foundry · Upgrade'],['stardust-foundry','Orbital Drone','u','⊙','#7ad0ff','Collects while you sleep.','Stardust Foundry · Upgrade'],
  ['frontier','Landing Module','u','⏏','#d0d4dc','The first building on a brand new world.','Frontier · Building'],['frontier','Hydroponic Farm','c','❀','#7ad07a','Food, grown under lamps.','Frontier · Building'],['frontier','Ice Condenser','c','❄','#bfe8ff','Water from the frozen ground.','Frontier · Building'],['frontier','Orbital Port','r','⊚','#a8b0bc','Your colony’s door to the stars.','Frontier · Building'],
  ['midnight-kitchen','The Griddle','c','▭','#ff9a5c','Sizzling since midnight.','Midnight Kitchen · Station'],['midnight-kitchen','Soup Pot','c','◡','#e8c070','Always simmering, never empty.','Midnight Kitchen · Station'],['midnight-kitchen','Order Window','u','▢','#f0e0b0','The tickets keep coming.','Midnight Kitchen · Station'],
  ['afterimage','The Last Afterimage','e','◐','#c0a0ff','Record yourself. Replay yourself. Hold the door for yourself.','Afterimage · Level'],
  ['laserline','Laserline','u','⟋','#ff4a6a','Bend the beam. Light the target.','Laserline · Puzzle'],['bridgewright','Bridgewright','u','⩘','#d0a060','Build it, test it, watch it hold. Or not.','Bridgewright · Engineering'],['cloudkeeper','Cloudkeeper','u','☁','#cfe4ff','Herd the clouds. Water the world below.','Cloudkeeper · Strategy'],['starball','Starball','r','✪','#ffd166','Pinball among the stars.','Starball · Arcade'],
  ['rustbound-2','The Astronaut','m','☉','#f0f0f0','Rustbound Legacy’s explorer. Walked on more worlds than anyone.','Rustbound Legacy · Explorer'],['rustbound-2-helios','Rustbound Unused','s','⌬','#ffce70','The Rustbound that never shipped, kept safe in the Archives.','Rustbound Unused · Prototype']
 ];
 for(const [game,name,tier,g,c,text,sub]of extra)add('arch',game,name,tier,{k:'gl',g,c,bg:'arch'},text,sub);
}

// No two cards in a rarity share a weight, so every card has its own pull rate.
for(const c of cards){const peers=cards.filter(x=>x!==c&&x.pack===c.pack&&x.tier===c.tier);while(peers.some(x=>x.w===c.w))c.w=Math.round((c.w+0.007)*1000)/1000;}
// Reject text that slipped through with code in it.
for(const c of cards)if(/[{}<>]|\$\{/.test(c.text+c.name))throw Error('Odd text in '+c.id);
const byPack={};for(const c of cards)(byPack[c.pack]??=[]).push(c);
const tiers=c=>[...'curelms'].map(t=>t+':'+c.filter(x=>x.tier===t).length).join(' ');
for(const [p,list]of Object.entries(byPack))console.log(p,list.length,tiers(list));
console.log('total',cards.length);
const out='// Generated by scripts/trading-cards/build.mjs. Do not edit by hand.\n// Every Trading Card. Ids are stored in collections: never rename or remove one.\nexport const CARDS=[\n'+cards.map(c=>' '+JSON.stringify(c)).join(',\n')+'\n];\n';
fs.writeFileSync(new URL('public/cards-catalog.js',root),out);
