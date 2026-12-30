// Balance and content. Lengths in metres, times in seconds.
// cls sorts them in the hangar. kit is the abilities in key order: E, Q, R, Z, X.
export const FRAMES={
 starter:{n:"Starter",cls:'medium',role:"All-rounder",cost:0,hp:1000,spd:13,acc:34,jump:15,en:100,h:5.9,r:1.7,cam:14,dmg:1,kit:['overdrive'],d:"A surplus machine that does everything decently. No weak spots, no tricks to learn."},
 jackal:{n:"Jackal",cls:'light',role:"Scout and spotter",cost:250,hp:840,spd:17,acc:48,jump:17,en:130,h:5.7,r:1.4,cam:13.5,dmg:0.98,kit:['mark'],d:"Fast and fragile, with a radar dish that paints targets for your guns."},
 timber:{n:"Timber",cls:'heavy',role:"Saw brawler",cost:400,hp:1450,spd:11,acc:26,jump:12,en:90,h:5.5,r:2.1,cam:15,dmg:0.95,kit:['whirl'],d:"A logging machine that never went home. Walk into a crowd and start spinning."},
 hopper:{n:"Hopper",cls:'light',role:"High jumper",cost:550,hp:900,spd:14.5,acc:44,jump:25,en:150,h:5.6,r:1.6,cam:14.5,dmg:1,kit:['bound'],d:"Springs for legs. Spend the fight in the air and come down on people."},
 brute:{n:"Brute",cls:'heavy',role:"Close-range brawler",cost:700,hp:1900,spd:10.5,acc:24,jump:13,en:90,h:6.8,r:2.4,cam:16.5,dmg:1.12,kit:['pound'],armor:.18,d:"Twice the hull and thick plating. Wade in and slam. Take less damage from anything close."},
 trench:{n:"Trench",cls:'other',role:"Light tank",cost:800,hp:1750,spd:12,acc:20,jump:9,en:90,h:4.3,r:2.4,cam:15.5,dmg:1.05,kit:['maingun'],steady:1,armor:.1,d:"No legs, just tracks. Low, tough, and carries a proper cannon."},
 agile:{n:"Agile",cls:'light',role:"Hit and run",cost:900,hp:820,spd:19.5,acc:62,jump:19,en:140,h:5.9,r:1.4,cam:13.5,dmg:1.05,kit:['blade'],d:"Reverse-jointed sprinter. Dashes cost less energy, and blade kills chain into each other."},
 haymaker:{n:"Haymaker",cls:'heavy',role:"Boxer",cost:1050,hp:1700,spd:12.5,acc:32,jump:14,en:100,h:5.3,r:2.2,cam:15,dmg:1.08,kit:['rocketfist'],d:"Two enormous gloves and one rocket. Knock things into other things."},
 cinder:{n:"Cinder",cls:'medium',role:"Area burner",cost:1200,hp:1300,spd:12.5,acc:32,jump:14,en:105,h:5.6,r:1.8,cam:14.5,dmg:1.05,kit:['inferno'],d:"A walking furnace. Stand in the crowd and let the crowd regret it."},
 magpie:{n:"Magpie",cls:'light',role:"Money maker",cost:1350,hp:980,spd:16.5,acc:48,jump:18,en:130,h:6.1,r:1.4,cam:14,dmg:1.02,kit:['magnet'],d:"Weaker than it costs, but it fills your pockets. Reach your Mega Mech sooner."},
 warden:{n:"Warden",cls:'medium',role:"Engineer and support",cost:1500,hp:1250,spd:11.5,acc:30,jump:14,en:110,h:5.7,r:1.9,cam:15,dmg:0.95,kit:['turret'],d:"Builds a position and holds it. Turrets do the shooting while their field mends your hull."},
 roller:{n:"Roller",cls:'other',role:"Runaway wheel",cost:1650,hp:1500,spd:18.5,acc:24,jump:13,en:110,h:5.6,r:1.8,cam:15.5,dmg:1.08,kit:['burnout'],d:"One wheel and no brakes. Hard to turn, harder to stop."},
 longbow:{n:"Longbow",cls:'medium',role:"Artillery",cost:1800,hp:1080,spd:11,acc:28,jump:13,en:105,h:6.2,r:1.9,cam:16.5,dmg:1.2,kit:['barrage'],d:"Keep your distance and let the big gun on its back do the arguing."},
 hound:{n:"Hound",cls:'other',role:"Pack hunter",cost:1950,hp:1200,spd:20.5,acc:56,jump:18,en:140,h:4,r:1.6,cam:13,dmg:1.15,kit:['pounce'],d:"Four legs and a full set of steel teeth. Picks one target and gets there first."},
 bulwark:{n:"Bulwark",cls:'heavy',role:"Shield tank",cost:2200,hp:2300,spd:9.5,acc:26,jump:10,en:120,h:5.4,r:2.8,cam:16.5,dmg:1.2,kit:['dome'],armor:.12,steady:1,d:"Four legs, no recoil. Walk to where the fight is worst and switch on the dome."},
 stinger:{n:"Stinger",cls:'other',role:"Poison scorpion",cost:2400,hp:1450,spd:13.5,acc:38,jump:13,en:120,h:5.6,r:2.4,cam:15.5,dmg:1.18,kit:['acid'],steady:1,d:"Six legs and a tail full of acid. Good at making places nobody wants to stand."},
 loudmouth:{n:"Loudmouth",cls:'medium',role:"Crowd breaker",cost:2600,hp:1500,spd:13,acc:34,jump:15,en:120,h:6.2,r:2,cam:15.5,dmg:1.2,kit:['sonic'],d:"A concert stage with legs. Turn round, turn it up, and the front row leaves."},
 apiary:{n:"Apiary",cls:'medium',role:"Swarm keeper",cost:2800,hp:1250,spd:13,acc:34,jump:15,en:130,h:5.9,r:1.8,cam:15,dmg:1.12,kit:['bees'],d:"Carries a hive on its back. You aim at one thing while the drones handle six others."},
 ghost:{n:"Ghost",cls:'light',role:"Stealth sniper",cost:3000,hp:900,spd:15.5,acc:46,jump:17,en:120,h:6,r:1.3,cam:13.5,dmg:1.1,kit:['cloak','killshot'],crit:1.5,d:"Enemies lose track of you. Pick the angle, hit the head, disappear again. Headshots hurt more."},
 glacier:{n:"Glacier",cls:'heavy',role:"Freezer",cost:3200,hp:2100,spd:11,acc:28,jump:13,en:120,h:5.6,r:2.2,cam:15.5,dmg:1.22,kit:['frost','icelance'],d:"Cold enough to stop a wave dead. Freeze the small ones, chip at the big ones."},
 mole:{n:"Mole",cls:'heavy',role:"Ambusher",cost:3400,hp:2000,spd:12,acc:30,jump:13,en:120,h:5,r:2.2,cam:15,dmg:1.25,kit:['burrow','quake'],armor:.1,d:"Digs under trouble and comes up beneath it."},
 arachne:{n:"Arachne",cls:'other',role:"Trapper",cost:3600,hp:1500,spd:14.5,acc:42,jump:16,en:130,h:5.1,r:2.4,cam:15,dmg:1.25,kit:['mines','web'],steady:1,d:"A six-legged spider that decides where the fight happens."},
 manta:{n:"Manta",cls:'other',role:"Hover bomber",cost:3800,hp:1150,spd:20,acc:40,jump:17,en:190,h:3.8,r:1.9,cam:14.5,dmg:1.22,kit:['bombrun','shock'],fly:1,d:"Never touches the ground. Glides over the fight and leaves bombs behind."},
 ronin:{n:"Ronin",cls:'light',role:"Duelist",cost:4000,hp:1350,spd:17.5,acc:54,jump:18,en:140,h:6.6,r:1.6,cam:14.5,dmg:1.3,kit:['counter','blade'],d:"Wait for the hit, then answer it. Rewards good timing more than any other frame."},
 rubble:{n:"Rubble",cls:'heavy',role:"Living fortress",cost:4300,hp:2700,spd:10.5,acc:26,jump:12,en:110,h:5.4,r:2.6,cam:16,dmg:1.22,kit:['overshield','boulder'],armor:.12,d:"Made from the city it is defending. Slow, stubborn, and throws buildings."},
 leech:{n:"Leech",cls:'light',role:"Life stealer",cost:4600,hp:1250,spd:16.5,acc:50,jump:18,en:140,h:6.5,r:1.5,cam:14.5,dmg:1.32,kit:['siphon','bloodnova','pounce'],d:"Spends its own hull as ammunition and takes it back from whoever is nearest."},
 tempest:{n:"Tempest",cls:'medium',role:"Storm caller",cost:4900,hp:1450,spd:15,acc:42,jump:17,en:160,h:7,r:1.7,cam:15.5,dmg:1.34,kit:['storm','chain','shock'],d:"Lightning rods and a bad temper. Clears groups without aiming at any of them."},
 wisp:{n:"Wisp",cls:'light',role:"Human-sized grappler",cost:5200,hp:860,spd:16,acc:80,jump:15,en:170,h:1.95,r:0.55,cam:6.2,dmg:1.5,kit:['grapple','flurry','smoke'],d:"Barely taller than a person and far harder to hit. Swing between ruins and carve giants apart in mid-air."},
 crab:{n:"Hermit",cls:'other',role:"Armoured crusher",cost:5500,hp:2900,spd:12,acc:34,jump:12,en:130,h:4.4,r:2.9,cam:16,dmg:1.34,kit:['crush','shellup','tidal'],armor:.15,steady:1,d:"Six legs, one very large claw, and a shell to hide in."},
 mirage:{n:"Mirage",cls:'light',role:"Trickster",cost:5800,hp:1200,spd:17.5,acc:56,jump:18,en:160,h:6.1,r:1.4,cam:14,dmg:1.4,kit:['decoy','blink','cloak'],d:"Always where they are not shooting. Decoys, blinks and a cloak to tie it together."},
 serpent:{n:"Serpent",cls:'other',role:"Poison constrictor",cost:6200,hp:1900,spd:18,acc:50,jump:16,en:150,h:4.3,r:1.8,cam:15.5,dmg:1.4,kit:['venom','acid','coil'],d:"A long machine with a short temper. Its poison ignores how big you are."},
 skyhawk:{n:"Skyhawk",cls:'light',role:"Air support",cost:6700,hp:1350,spd:18.5,acc:52,jump:19,en:220,h:5.8,r:1.6,cam:16,dmg:1.42,kit:['napalm','salvo','burn','barrage'],fly:1,d:"A jet that learned to stand up. Everything it carries falls from above."},
 deadeye:{n:"Deadeye",cls:'medium',role:"Gunslinger",cost:7100,hp:1450,spd:16.5,acc:52,jump:17,en:150,h:6.1,r:1.5,cam:14,dmg:1.48,kit:['deadeye','dynamite','overdrive','mark'],crit:1.3,d:"Fastest draw on the front. Eight heads, eight rounds."},
 rampage:{n:"Rampage",cls:'heavy',role:"Berserker",cost:7500,hp:2800,spd:14.5,acc:38,jump:15,en:140,h:5.6,r:2.3,cam:15.5,dmg:1.48,kit:['rage','pound','whirl','roar'],armor:.12,d:"Gets better the worse things are going."},
 paladin:{n:"Paladin",cls:'heavy',role:"Holy knight",cost:8000,hp:3000,spd:13,acc:36,jump:14,en:150,h:6.6,r:2.2,cam:16,dmg:1.45,kit:['charge','dome','mend','judgement'],armor:.15,d:"Shield, sword arm and a pillar of light. Leads from the front and stays there."},
 paragon:{n:"Paragon",cls:'medium',role:"Flying elite",cost:8500,hp:1900,spd:17,acc:50,jump:18,en:220,h:7.6,r:1.8,cam:17,dmg:1.5,kit:['lance','salvo','blink','mend','solarnova'],fly:1,d:"Hold jump to fly, and rain fire from above. Finish with the sun."},
 singular:{n:"Singular",cls:'medium',role:"Gravity master",cost:10000,hp:2100,spd:15.5,acc:46,jump:18,en:200,h:6.3,r:1.7,cam:15.5,dmg:1.65,kit:['blackhole','blink','lift','repulse','collapse'],d:"Carries a black hole in its chest. Decides which way is down."},
 chrono:{n:"Chrono",cls:'medium',role:"Time bender",cost:12000,hp:2100,spd:17,acc:52,jump:18,en:200,h:7,r:1.6,cam:16,dmg:1.75,kit:['stasis','blink','rewind','overdrive','timestop'],d:"Slow them, rewind yourself, stop everything. The best machine scrap can buy."},
};
export const CLS={light:'Light',medium:'Medium',heavy:'Heavy',other:'Not a walker'};
export const WEAPONS={
 cannon:{n:'Autocannon',cost:0,dmg:26,rate:6.5,spd:190,spread:.008,rng:240,d:'Steady and accurate at any range.',tag:'Reliable'},
 scatter:{n:'Scattergun',cost:450,dmg:17,n2:11,rate:1.7,spd:150,spread:.062,rng:60,kick:1,d:'Eleven slugs a shot. Brutal up close, useless far away.',tag:'Close range'},
 flamer:{n:'Flamethrower',cost:700,dmg:15,rate:12,kind:'flame',rng:26,spread:.05,d:'Washes over everything in front of you and leaves it burning.',tag:'Close crowd'},
 plasma:{n:'Plasma repeater',cost:950,dmg:34,rate:4.6,spd:95,spread:.012,rng:200,splash:4.5,d:'Slow bolts that burst. Best against crowds.',tag:'Area'},
 grenade:{n:'Grenade launcher',cost:1200,dmg:150,rate:1.55,kind:'nade',splash:7.5,rng:110,spread:.02,kick:1,d:'Arcs over cover and lands hard. Lead your target.',tag:'Splash'},
 minigun:{n:'Minigun',cost:1450,dmg:17,rate:19,spd:200,spread:.024,rng:180,spin:.7,slow:.75,d:'Needs a moment to spin up and slows you down. Then nothing gets close.',tag:'Suppression'},
 saw:{n:'Saw launcher',cost:1800,dmg:95,rate:2.1,kind:'saw',spd:85,rng:160,spread:.004,d:'Blades that bounce from one enemy to the next, up to six in all.',tag:'Ricochet'},
 arc:{n:'Arc projector',cost:2200,dmg:15,rate:10,arc:1,rng:42,chain:4,d:'Lightning that jumps between five enemies and briefly stuns small ones. Barely needs aiming.',tag:'Crowd control'},
 rail:{n:'Rail lance',cost:3000,dmg:330,rate:.85,ray:1,rng:400,kick:1,d:'One slug through everything in line. Aim for the head.',tag:'Sniper'},
 beam:{n:'Prism beam',cost:3900,dmg:13,rate:12,hold:1,rng:150,d:'A steady beam that burns up to three and a half times hotter the longer it stays on one target.',tag:'Boss killer'},
};
export const PODS={
 missiles:{n:'Micro missiles',cost:0,cd:7,d:'Eight seekers that find their own targets.',tag:'Seeking'},
 mortar:{n:'Mortar',cost:800,cd:6,d:'One heavy shell where you point. Huge blast.',tag:'Big blast'},
 repair:{n:'Repair kit',cost:1000,cd:16,d:'Mends 22% of your hull over four seconds.',tag:'Healing'},
 cryo:{n:'Cryo canister',cost:1400,cd:10,d:'Lob a canister that freezes a wide patch of ground for five seconds.',tag:'Slows'},
 tesla:{n:'Tesla coil',cost:1800,cd:9,d:'Shocks everything around you and knocks it back.',tag:'Panic button'},
 hive:{n:'Drone hive',cost:2400,cd:13,d:'Three small drones that fight beside you for ten seconds.',tag:'Helpers'},
};
export const UPS={
 dmg:{n:'Weapon power',per:.1,max:15,base:80,ic:'gun',f:l=>'+'+l*10+'% damage',d:'Guns, shoulder weapons and abilities all hit harder.'},
 hull:{n:'Hull plating',per:.12,max:15,base:70,ic:'heart',f:l=>'+'+l*12+'% health',d:'More steel between you and them.'},
 speed:{n:'Leg actuators',per:.04,max:10,base:90,ic:'speed',f:l=>'+'+l*4+'% speed',d:'Move faster and jump higher.'},
 core:{n:'Reactor',per:.05,max:10,base:110,ic:'core',f:l=>'+'+l*10+'% energy, abilities '+l*5+'% faster',d:'Bigger battery and shorter waits.'},
 armor:{n:'Reactive armour',per:.02,max:10,base:120,ic:'shield',f:l=>'-'+l*2+'% damage taken',d:'Plates that push back.'},
 crit:{n:'Targeting computer',per:.02,max:10,base:120,ic:'crit',f:l=>l*2+'% critical chance',d:'Any bullet may hit for double.'},
 regen:{n:'Repair nanites',per:.0012,max:10,base:100,ic:'plus',f:l=>'+'+(l*.12).toFixed(2)+'% health a second',d:'Mends your hull all the time, even under fire.'},
 pod:{n:'Shoulder loader',per:.08,max:10,base:90,ic:'pod',f:l=>'+'+l*8+'% shoulder damage, '+l*3+'% faster',d:'Shoulder weapons hit harder and reload sooner.'},
 dash:{n:'Thruster cells',per:.08,max:6,base:100,ic:'dash',f:l=>'Dashes cost '+l*8+'% less',d:'Dodge more often.'},
 salvage:{n:'Salvage crew',per:.06,max:10,base:150,ic:'scrap',f:l=>'+'+l*6+'% Scrap',d:'More Scrap from every run.'},
 funds:{n:'War chest',per:150,max:10,base:90,ic:'cash',f:l=>'Start with $'+l*150,d:'Begin each run with money in hand.'},
 mega:{n:'Mega reactor',per:.06,max:10,base:160,ic:'mega',f:l=>'Mega Mech +'+l*6+'% power, +'+l*2+' seconds',d:'Your Mega Mech hits harder, lasts longer and survives more.'},
};
export const upCost=(k,l)=>Math.round(UPS[k].base*(1+l)**1.38/10)*10;
// k names each move in key order: click, right click, E, Q, R, Z, X. ks is its icon.
export const MEGAS={
 colossus:{n:"Colossus",role:"Brawler",cost:2000,call:2400,hp:15000,time:75,spd:16,h:46,r:9,cam:66,k:["Punch","Chest rockets","Stomp","Meteor drop"],ks:["fist","missile","slam","bomb"],d:"Fists the size of trucks. Walk through buildings and punch whatever is on the other side."},
 harvester:{n:"Harvester",role:"Shredder",cost:3200,call:2700,hp:17000,time:75,spd:14,h:41,r:10,cam:64,k:["Twin saws","Saw toss","Stomp","Reaping spin"],ks:["saw","burst","slam","hole"],d:"Farm equipment, up to a point. Pulls a crowd in and does not let it out."},
 hive:{n:"Hivemother",role:"Drone carrier",cost:4500,call:3000,hp:13000,time:85,spd:13,h:45,r:9.5,cam:68,k:["Claw lasers","Launch drones","Stomp","Swarm storm"],ks:["beam","drone","slam","storm"],d:"Launches a swarm that hunts on its own and repairs you between kills. Stay back and command."},
 tyrant:{n:"Tyrant",role:"Apex predator",cost:5500,call:3200,hp:18500,time:80,spd:24,h:42,r:10,cam:70,k:["Bite","Fire breath","Tail sweep","Terror roar"],ks:["fang","flame","saw","wave"],d:"A dinosaur with a reactor in it. Fast, hungry, and everything it roars at takes more damage."},
 crucible:{n:"Crucible",role:"Lava thrower",cost:6200,call:3400,hp:18000,time:80,spd:13,h:45,r:10,cam:68,k:["Lava globs","Molten breath","Stomp","Eruption"],ks:["drop","flame","slam","burst"],d:"A foundry that got up and left. The ground stays on fire long after it has passed."},
 siege:{n:"Siegebreaker",role:"Artillery",cost:7000,call:3600,hp:18000,time:80,spd:11,h:43,r:10,cam:70,k:["Arm cannons","Turret salvo","Stomp","Rolling barrage"],ks:["shell","bomb","slam","rain"],d:"Fourteen naval guns on legs. Slow, and nothing in sight survives long."},
 thunderhead:{n:"Thunderhead",role:"Storm engine",cost:8200,call:3800,hp:18500,time:82,spd:15,h:49,r:9.5,cam:70,k:["Arc fists","Lightning strike","Stomp","Tempest"],ks:["bolt","storm","slam","rain"],d:"Three coils and a weather system. Lightning finds things for you."},
 citadel:{n:"Citadel",role:"Walking wall",cost:9500,call:4000,hp:30000,time:90,spd:11,h:48,r:10.5,cam:72,k:["War hammer","Shield wall","Stomp","Quake","Repair crews"],ks:["slam","shield","crack","burst","heart"],d:"The toughest thing on our side. Raise the wall, swing the hammer, mend, repeat."},
 strider:{n:"Strider",role:"Walking fortress",cost:11000,call:4200,hp:24000,time:90,spd:13,h:54,r:14,cam:92,k:["Twin turrets","Missile deck","Stomp","Full broadside","Escort drones"],ks:["shell","missile","slam","rain","drone"],d:"Six legs with a small town on top. Every deck has guns on it."},
 seraph:{n:"Seraph",role:"Winged lancer",cost:12500,call:4400,hp:20000,time:85,spd:24,h:50,r:8.5,cam:74,k:["Lance","Feather storm","Stomp","Heavenfall","Blessing","Winged dash"],ks:["slash","missile","slam","sun","heart","dash"],d:"Six wings of blades and a lance as long as a street. Takes to the air to judge people."},
 sovereign:{n:"Sovereign",role:"Duelist",cost:14000,call:4600,hp:23000,time:85,spd:22,h:54,r:8.5,cam:76,k:["Sword cuts","Blade wave","Stomp","Judgement beam","Royal spin","Execution dash"],ks:["slash","wave","slam","beam","saw","dash"],d:"The tallest machine we have, with a sword to match. Fast, elegant and final."},
 eclipse:{n:"Eclipse",role:"Gravity titan",cost:18000,call:5200,hp:26000,time:95,spd:16,h:51,r:9.5,cam:76,k:["Void bolts","Black hole","Stomp","Total eclipse","Weightless","Stasis","Annihilation"],ks:["hole","web","slam","sun","up","clock","burst"],d:"It carries a dying star and has seven ways to share it. Nothing we have is stronger."},
};
// hp, touch damage, speed, drawn scale (a body is about 2.6 tall with its head), pay, scrap, points against the wave budget.
// The ladder follows real life: what fits in a pocket is fodder, what needs two movers is a giant. top is how big a
// repeat of it may get (see TIERS), so pocket things never turn into titans and there is no such thing as a small fridge.
export const FOES={
 phone:{n:'Dialer',c:0,hp:80,dmg:38,spd:9.5,s:1.65,pay:24,scrap:1,pt:1,from:1,top:1,step:'phone'},
 clock:{n:'Wake-Up Call',c:0,hp:55,dmg:26,spd:13,s:1.45,pay:18,scrap:1,pt:.8,from:2,top:0,step:'ring',pack:3},
 dryer:{n:'Blowout',c:0,hp:115,dmg:9,spd:7.5,s:1.8,pay:30,scrap:1,pt:1.4,from:3,top:1,rng:26,step:'click'},
 toaster:{n:'Crumbs',c:0,hp:160,dmg:52,spd:6.5,s:1.95,pay:40,scrap:2,pt:2,from:4,top:1,rng:44,step:'ding'},
 kettle:{n:'Boiler',c:0,hp:130,dmg:180,spd:12.5,s:1.85,pay:38,scrap:2,pt:2,from:5,top:0,rng:5,step:'steam'},
 blender:{n:'Pulse',c:0,hp:260,dmg:75,spd:8.5,s:2.05,pay:48,scrap:2,pt:2.4,from:6,top:1,rng:28,step:'blend'},
 camera:{n:'Snapshot',c:0,hp:170,dmg:22,spd:8,s:1.85,pay:48,scrap:2,pt:2.4,from:6,top:0,rng:44,step:'shutter'},
 iron:{n:'Pressman',c:0,hp:380,dmg:85,spd:8,s:2.15,pay:65,scrap:4,pt:3,from:3,top:1,rng:30,tier:1,step:'hiss',basic:1},
 lamp:{n:'Spotlight',c:0,hp:190,dmg:165,spd:6.5,s:2.2,pay:65,scrap:4,pt:3.5,from:5,top:0,rng:95,tier:1,step:'click',basic:1},
 radio:{n:'Bassline',c:1,hp:700,dmg:60,spd:7,s:2.9,pay:110,scrap:7,pt:6,from:4,top:1,rng:26,tier:2,step:'bass',basic:1},
 fan:{n:'Draught',c:1,hp:320,dmg:48,spd:10,s:2.6,pay:70,scrap:3,pt:4,from:7,top:1,rng:30,fly:11,step:'whirr'},
 micro:{n:'Radar Range',c:1,hp:640,dmg:17,spd:6.5,s:3.1,pay:90,scrap:4,pt:5,from:8,top:1,rng:19,step:'hum'},
 mixer:{n:'Batter Up',c:1,hp:680,dmg:55,spd:7,s:3,pay:95,scrap:4,pt:5,from:9,top:1,rng:46,step:'blend'},
 printer:{n:'Paper Jam',c:1,hp:560,dmg:15,spd:7.5,s:2.9,pay:95,scrap:4,pt:5,from:10,top:1,rng:50,step:'print'},
 vacuum:{n:'Dustdevil',c:1,hp:900,dmg:95,spd:7.5,s:3.4,pay:115,scrap:5,pt:6,from:11,top:1,rng:32,step:'suck'},
 tv:{n:'Rerun',c:1,hp:1100,dmg:24,spd:7,s:3.8,pay:150,scrap:7,pt:8,from:12,top:2,rng:46,step:'static'},
 dish:{n:'Rinse Aid',c:2,hp:2300,dmg:38,spd:6.5,s:5,pay:250,scrap:12,pt:14,from:11,top:2,rng:60,step:'slosh'},
 ac:{n:'Cold Snap',c:2,hp:2500,dmg:20,spd:6,s:5.2,pay:270,scrap:13,pt:16,from:13,top:2,rng:46,step:'whirr'},
 oven:{n:'Roaster',c:2,hp:2900,dmg:20,spd:6.5,s:5.5,pay:300,scrap:15,pt:18,from:14,top:3,rng:32,step:'fire'},
 washer:{n:'Heavy Load',c:2,hp:3400,dmg:105,spd:6,s:6,pay:340,scrap:17,pt:21,from:16,top:3,rng:44,step:'slosh'},
 fridge:{n:'Coldfront',c:3,hp:5200,dmg:95,spd:6.5,s:7.6,pay:480,scrap:24,pt:32,from:17,top:3,rng:55,step:'creak'},
 // machines with no body but their own
 robo:{n:'Floor Patrol',c:0,hp:150,dmg:45,spd:14,s:2,pay:30,scrap:1,pt:1.6,from:4,top:1,rng:24,step:'whirr',pack:2},
 surge:{n:'Live Wire',c:1,hp:620,dmg:70,spd:9.5,s:3.1,pay:95,scrap:4,pt:5,from:8,top:1,rng:20,step:'zap'},
 stitch:{n:'Needlework',c:1,hp:700,dmg:26,spd:8.5,s:3,pay:100,scrap:5,pt:5.5,from:10,top:1,rng:48,step:'print'},
 grill:{n:'Cookout',c:2,hp:2400,dmg:24,spd:7.5,s:4.6,pay:260,scrap:13,pt:15,from:12,top:2,rng:44,step:'fire'},
 vend:{n:'Out of Order',c:3,hp:5600,dmg:80,spd:6.5,s:7.2,pay:500,scrap:25,pt:33,from:18,top:3,rng:62,step:'clink'},
 // fusion titans: several races in one body, the strongest things on the field
 full:{n:'The Full Kitchen',c:4,parts:'Fridge, oven, microwave, toaster, blender, kettle',hp:24000,dmg:70,spd:9,s:15.5,pay:2600,scrap:150,pt:120,top:0,rng:80,step:'creak'},
 laundry:{n:'Laundry Day',c:4,parts:'Washer, air conditioner, vacuum, dryer, dishwasher',hp:26000,dmg:75,spd:10,s:16,pay:2700,scrap:160,pt:130,top:0,rng:80,step:'slosh'},
 night:{n:'Night Shift',c:4,parts:'Television, radio, lamp, camera, printer, clock',hp:21000,dmg:70,spd:11,s:15.5,pay:2600,scrap:155,pt:125,top:0,rng:110,step:'static'},
};
// Bigger, tougher repeats of anything you have met.
export const TIERS=[{k:1,hp:1,dmg:1,pay:1,pt:1,n:''},{k:1.4,hp:2.3,dmg:1.35,pay:1.9,pt:2,n:'Big '},{k:1.85,hp:4.2,dmg:1.7,pay:3,pt:3.6,n:'Giant '},{k:2.35,hp:7.5,dmg:2.1,pay:5,pt:6,n:'Titan '}];
// Only a few of the largest ever earn a name and a health bar.
export const BOSSES={
 5:{k:'broil',n:'Chef Broil',sub:'The kitchen is open',like:'oven',hp:11500,dmg:1.5,s:7.4,spd:8.5,pay:1200,scrap:150},
 10:{k:'spin',n:'Final Spin',sub:'Do not open while running',like:'washer',hp:34000,dmg:1.5,s:11.5,spd:10.5,pay:2400,scrap:320},
 15:{k:'freeze',n:'The Deep Freeze',sub:'Best before: today',like:'fridge',hp:76000,dmg:2,s:15,spd:10.5,pay:4200,scrap:600},
 20:{k:'prime',n:'Prime Time',sub:'You are watching the end',like:'tv',hp:165000,dmg:3.1,s:18.5,spd:12,pay:8000,scrap:1300},
};
export const LAST=20;
export const DIFFS=[
 {n:'Regular',hp:1,dmg:1,scrap:1,tier:0,fuse:99,d:'Twenty waves, four bosses. Fusion titans only turn up in endless.'},
 {n:'Veteran',hp:1.5,dmg:1.35,scrap:1.6,tier:1,fuse:17,d:'Adds Pressmen and Spotlights. Fusion titans from wave 17.',need:'Clear wave 10 on Regular'},
 {n:'Nightmare',hp:2.3,dmg:1.8,scrap:2.5,tier:2,fuse:12,d:'Adds Basslines, who heal and hurry everyone near them. Fusion titans from wave 12.',need:'Clear wave 10 on Veteran'},
];
// Sold in the supply helicopter, for this run only.
export const FIELD={
 repair:{n:'Patch hull',d:'Restore 50% health',cost:350,up:1.12,ic:'heart',g:'fix'},
 plate:{n:'Bolt-on plate',d:'+18% max health',cost:500,up:1.42,max:10,ic:'shield',g:'fix'},
 leech:{n:'Nanite rounds',d:'Heal for 1.2% of gun damage',cost:900,up:1.7,max:4,ic:'plus',g:'fix'},
 revive:{n:'Second chance',d:'Get back up once with half your hull',cost:2200,up:2.2,max:2,ic:'life',g:'fix'},
 power:{n:'Hot loads',d:'+18% damage',cost:600,up:1.45,max:10,ic:'gun',g:'hit'},
 crit:{n:'Targeting chip',d:'+7% chance to hit for double',cost:650,up:1.5,max:6,ic:'crit',g:'hit'},
 boom:{n:'Explosive rounds',d:'Gun hits sometimes burst',cost:1100,up:1.7,max:4,ic:'burst',g:'hit'},
 buddy:{n:'Escort drone',d:'A drone that stays all run',cost:1300,up:1.6,max:4,ic:'drone',g:'hit'},
 cool:{n:'Coolant',d:'Abilities and shoulder weapon 12% faster',cost:550,up:1.5,max:6,ic:'ice',g:'run'},
 boots:{n:'Racing servos',d:'+8% move speed',cost:450,up:1.5,max:5,ic:'speed',g:'run'},
 scrap:{n:'Salvage rights',d:'+15% Scrap from now on',cost:800,up:1.7,max:5,ic:'scrap',g:'run'},
 mega:{n:'Priority drop',d:'Mega Mech calls cost 15% less',cost:900,up:1.8,max:3,ic:'mega',g:'run'},
};
// A wave is a crowd of whatever is newest, a few mid-sized machines, then as many giants as the budget stretches to.
export function plan(w,diff,endless,rnd=Math.random){
 const out=[],D=DIFFS[diff],boss=!endless&&BOSSES[w],over=w-LAST,eff=endless?20+Math.min(10,over*.5):w+D.tier*1.5;
 const pool=Object.entries(FOES).filter(([,f])=>f.c<4&&(endless?!f.tier||f.basic:(f.tier||0)<=D.tier)&&(endless||w>=f.from));
 // newer races are likelier, so each one gets its moment and then blends in
 const pick=l=>{const q=l.map(([,f])=>(f.pack?.35:1)*(endless?1:1+3.5/(1+(w-f.from)*.9)));let r=rnd()*q.reduce((a,b)=>a+b,0);for(let i=0;i<l.length;i++)if((r-=q[i])<=0)return l[i];return l[0];};
 const of=c=>pool.filter(([,f])=>f.c===c),add=(k,t=0)=>{const f=FOES[k],arm=f.c<4&&rnd()<Math.min(.45,Math.max(0,(eff-6)*.03));for(let i=0;i<(f.pack||1);i++)out.push({k,t:Math.min(t,f.top),armor:arm});return f.pt*TIERS[Math.min(t,f.top)].pt*(arm?1.5:1)*(f.pack||1);};
 const grown=f=>{let t=0;while(t<f.top&&rnd()<(eff-f.from-2)*.035)t++;return t;};
 if(!endless&&w>1)for(const[k,f]of pool)if(f.from===w){add(k);if(f.c<2)add(k);}
 let small=(boss?3:6)+Math.min(14,eff*.85);while(small>0){const[k,f]=pick(of(0));small-=f.pack?1.6:1;add(k,grown(f));}
 let mid=boss?0:Math.max(0,eff-6)*2.6;while(mid>3&&of(1).length){const[k,f]=pick(of(1));mid-=add(k,grown(f));}
 let big=boss?0:Math.max(0,eff-10)*9+(endless?over*4:0);big=Math.min(big,260);const heavy=[...of(2),...of(3)];while(big>10&&heavy.length&&out.length<48){const[k,f]=pick(heavy);if(f.pt>big+4){big-=6;continue;}big-=add(k,grown(f));}
 // fusions: rare at first, commoner on harder settings and deeper into endless
 const F=['full','laundry','night'];if(endless?over%Math.max(2,4-diff)===0||rnd()<.12+diff*.1:!boss&&w>=D.fuse&&((w-D.fuse)%2===0)){const n=endless?1+Math.min(2,over/(14-diff*3)|0):1;for(let i=0;i<n;i++)out.push({k:F[rnd()*3|0],t:0});}
 const W=x=>FOES[x.k].c*1.3+x.t*.8+rnd()*3.4;out.forEach(x=>x.o=W(x));out.sort((a,b)=>a.o-b.o);return{list:out,boss};
}
// Enemies toughen a little every wave; endless keeps going gently.
export const grow=(w)=>w<=LAST?1+(w-1)*.07:1+(LAST-1)*.07+(w-LAST)*.05;
// What to know about each one, for the enemy guide.
export const TIPS={phone:'Runs straight at you and swings. Easy scrap.',clock:'Tiny, quick and always in threes.',dryer:'Blows heat in a cone. Stay out of its reach.',toaster:'Lobs burning toast. Keep moving sideways.',kettle:'Runs in and explodes. Shoot it near its friends.',blender:'Charges in a line. Step aside, then hit it.',camera:'Its flash blinds you. Look away or shoot first.',iron:'Heavily pressed steel. Leaves the ground hot.',lamp:'Aims a long shot from far off. Break its line of sight.',radio:'Heals and hurries everyone nearby. Take it out first.',fan:'Flies overhead and shoves you about.',micro:'Its beam cooks anything close. Fight it from range.',mixer:'Throws sticky batter that slows you down.',printer:'Sprays sheets of sharp paper.',vacuum:'Drags you in for a big hit. Dash away.',tv:'Teleports, then fires. Watch for the static.',dish:'Opens its door and throws plates. Shoot the open door.',ac:'Freezes the air round it and slows your legs.',oven:'Breathes fire with its door open. That is when it is weakest.',washer:'Fills the ground with bubbles, then spins.',fridge:'As tall as a building. Slams, and throws ice from far away.',robo:'Low, fast and hard to spot. Aim down.',surge:'Sends power through the ground. Jump, or get outside the ring.',stitch:'Sews a line of holes towards you. Run across it, not away.',grill:'Flames up close, hot coals from afar.',vend:'Shakes up its cans and lobs them. Stay off the marked spots.',broil:'Opens the oven to attack. Aim for the open door.',spin:'Shakes the ground and charges. Save your dash.',freeze:'Ice from every side. Keep moving or you will freeze.',prime:'Every channel is a new trick. Bring a Mega Mech.',full:'Six kitchen machines in one body, and it uses them all.',laundry:'Pulls you in, spins you round and dries you out.',night:'Blinds you, snipes you and wakes up its friends.'};
