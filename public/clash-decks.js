// Card Clash: the ready-made decks anyone can borrow, and the opponents in Solo.
// Decks are written as "card×2 card …"; a card without ×2 is in once.
const deck=(id,name,energy,hero,text,list)=>({id,name,energy:[...energy],hero,text,cards:list.trim().split(/\s+/).flatMap(x=>x.endsWith('*2')?[x.slice(0,-2),x.slice(0,-2)]:[x])});

/** Loaner decks: one for each kind of Energy. */
export const LOANERS=[
 deck('blaze','Kindling','F','so2-ember','Start small, forge up to Ember and burn everything.','so2-cinder*2 so2-forge*2 so2-ember*2 ucr-candle-wisp*2 ucr-magma-golem*2 dvd-emberbill bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-spitfire bfs-async-intern'),
 deck('tide','Undertow','W','rb-brontes','Hold them in place while Brontes builds a storm.','rb-rill*2 rb-thal*2 rb-brontes*2 arc-eel*2 arc-hunter*2 dvd-nurse-newfie bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-frostbite bfs-level-7-diver'),
 deck('bloom','Slow Poison','G','so2-acid-dripper','Poison first, heal often, win late.','so2-wall-crawler*2 so2-acid-dripper*2 rb-haven*2 rb-viridia*2 bfs-wretches*2 dvd-thistle-teal bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 bfs-the-office ucr-peashooter ucr-green-thumb'),
 deck('volt','Fast Lane','L','tf-slipstream','Jets with no Retreat Cost. Hit, swap, hit again.','tf-swift*2 tf-slipstream*2 tf-nightfall*2 arc-original*2 arc-dragonfly*2 dvd-storm-duck bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-arc-needle bfs-async-intern'),
 deck('mystic','Mind Games','P','so2-mirage','Confuse them, put them to sleep, then vanish.','so2-halo*2 so2-wisp*2 so2-mirage*2 so2-phase-shifter*2 so2-echo-shifter*2 dvd-shiny-shelduck bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-prism-cannon bfs-async-intern'),
 deck('brawl','Good Dogs','S','dvd-knight-mastiff','Mutt grows into a knight in full plate armor.','dvd-mutt*2 dvd-helmet-hound*2 dvd-knight-mastiff*2 so2-pogo-hopper*2 so2-quake-hopper*2 dvd-banner-beagle bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-rusty-revolver bfs-async-intern'),
 deck('shade','Lights Out','D','so2-hunter','The Hunter finishes whatever the others wound.','so2-stalker*2 so2-shade*2 so2-hunter*2 bfs-facelings*2 bfs-skin-stealer*2 bfs-smiler bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-double-barrel bfs-async-intern'),
 deck('steel','Heavy Metal','M','so2-juggernaut','Juggernaut shrugs off hits and never needs to hurry.','so2-iron-strider*2 so2-siege-strider*2 so2-juggernaut*2 so2-modular-construct*2 so2-hydra*2 ucr-iron-bulwark bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-nailgun bfs-async-intern')
];
export const LOANER=Object.fromEntries(LOANERS.map(d=>[d.id,d]));

/** Solo opponents. Easy and Medium use the first deck, Hard uses the second. */
const foe=(id,name,card,line,easy,hard)=>({id,name,card,line,decks:[easy,easy,hard]});
export const FOES=[
 foe('mutt','Mutt','dvd-mutt','Mostly here for the treats.',LOANER.brawl,deck('mutt-x','Best in Show','S','dvd-big-barkley','','dvd-big-barkley*2 dvd-mutt*2 dvd-helmet-hound*2 dvd-knight-mastiff*2 dvd-banner-beagle*2 bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad bfs-async-intern ucr-rusty-revolver ucr-elastic-heart')),
 foe('coach','Coach Quackers','dvd-coach-quackers','Has a whistle. Will use it.',LOANER.tide,deck('coach-x','Championship Pond','W','dvd-captain-salty','','dvd-snorkel-lab*2 dvd-captain-salty*2 dvd-sled-husky*2 dvd-frostfang*2 dvd-nurse-newfie bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 bfs-level-7-diver bfs-the-office ucr-frostbite dvd-coach-quackers bfs-containment-director')),
 foe('thief','The Thief','arc-the-thief','Shuffles a little too well.',LOANER.shade,deck('thief-x','The Long Con','D','arch-dread-crown','','arch-nib*2 arch-veil*2 arch-dread-crown*2 arc-black-hole-farm*2 dvd-countess-howlsworth bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-launchpad ucr-the-reliquary-thief ucr-double-barrel bfs-containment-director bfs-async-intern')),
 foe('rosa','Rosa','tf-rosa','Runs the flying club. Never late.',LOANER.volt,deck('rosa-x','Restricted Airspace','L','tf-zenith','','tf-zenith*2 so2-dynamo*2 tf-swift*2 tf-slipstream*2 tf-nightfall*2 bfs-almond-water*2 bfs-empty-mall bfs-radio-operator*2 rb-launchpad bfs-async-intern ucr-arc-needle tf-rosa bfs-the-electrician')),
 foe('mother','The Mother Bloom','ucr-the-mother-bloom','Patient. Extremely patient.',LOANER.bloom,deck('mother-x','Full Bloom','G','arc-singularity','','arc-guanlong*2 arc-singularity*2 ucr-the-mother-bloom*2 bfs-the-growth*2 dvd-patchduck bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 bfs-the-office ucr-green-thumb ucr-peashooter bfs-async-intern ucr-elastic-heart')),
 foe('smiler','The Smiler','bfs-smiler','Already knows your hand. Probably.',LOANER.mystic,deck('smiler-x','Don’t Look','P','so2-lumen','','so2-lumen*2 arc-the-masterpiece*2 bfs-the-green-light*2 ucr-the-moth-queen bfs-partygoers bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 bfs-async-intern*2 ucr-prism-cannon*2 bfs-containment-director bfs-night-guard')),
 foe('warden','The Iron Warden','ucr-the-iron-warden','Nobody gets past.',LOANER.steel,deck('warden-x','Iron Law','M','so2-the-boss','','ucr-the-iron-warden*2 so2-the-boss*2 so2-iron-strider*2 so2-siege-strider*2 so2-juggernaut*2 bfs-almond-water*2 bfs-empty-mall bfs-radio-operator*2 rb-launchpad bfs-async-intern ucr-nailgun*2 bfs-hazmat-technician')),
 foe('kiln','The Kiln Saint','ucr-the-kiln-saint','The last opponent. Bring water.',LOANER.blaze,deck('kiln-x','The Last Fire','F','rb-helios','','ucr-the-kiln-saint*2 rb-helios*2 ucr-the-ashen-custodian*2 dvd-cocoa-coot rb-hearth*2 rb-ember bfs-almond-water*2 bfs-empty-mall*2 bfs-radio-operator*2 rb-large-solar-array bfs-async-intern ucr-spitfire*2'))
];
export const FOE=Object.fromEntries(FOES.map(f=>[f.id,f]));
export const LEVELS=[{id:0,name:'Easy',first:100},{id:1,name:'Medium',first:200},{id:2,name:'Hard',first:400}];
/** After an opponent's first-win prize, wins pay this much, up to this many times a day. */
export const DAILY_GEMS=60,DAILY_WINS=5;
