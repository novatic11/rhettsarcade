// Premade enemies for Tower Defense. Every one is drawn in all the art styles under the same name.
// A line reads: art id | name | health | speed | reward | extras | what to expect
// Extras: armor, dmg (damage to the base), size, regen, fly, immune (cannot be slowed), boss, split=art id, n=how many.
export const FOE_SETS=[
['zombies','Zombies','Shuffling, sprinting and very hungry',`
z-walker|Zombie|14|1.5|5||The classic. Slow, hungry and never alone.
z-runner|Speedy zombie|10|3.3|6|size=.95|Sprints past towers that reload slowly.
z-crawler|Crawling zombie|8|2|4|size=.9|Weak and low to the ground. Send lots.
z-blue|Blue zombie|26|1.4|8|immune|Frozen solid already, so slowing does nothing.
z-mecha|Mecha zombie|60|1.5|16|armor=4,dmg=2,size=1.1|Steel plates shrug off small hits.
z-brute|Brute zombie|120|.95|22|dmg=3,size=1.4|A wall of muscle that soaks up fire.
z-builder|Builder zombie|40|1.4|11|armor=2|A hard hat takes the sting out of weak shots.
z-knight|Knight zombie|75|1.2|18|armor=5,dmg=2|Still wearing its armour. Bring big hits.
z-wizard|Zombie wizard|45|1.5|15|regen=4|Heals itself with old magic.
z-pirate|Pirate zombie|34|1.8|12|dmg=2|Steals extra health from your base.
z-ninja|Ninja zombie|22|3.6|13|immune|Very fast and impossible to slow.
z-chef|Chef zombie|30|1.6|9||Follows the smell of your base.
z-astro|Space zombie|28|1.9|11|fly|Floats over the path in a straight line.
z-diver|Deep sea zombie|55|1.2|14|armor=3|A heavy brass helmet keeps it safe.
z-fire|Burning zombie|24|2.7|10|dmg=2|Runs hot and hits the base hard.
z-toxic|Toxic zombie|48|1.3|13|split=z-crawler,n=2|Bursts into two crawlers.
z-bones|Bone zombie|12|2.4|5||Light, rattly and quick.
z-phantom|Phantom zombie|32|2.1|12|fly,immune|Drifts over walls and ignores slowing.
z-bomber|Bomb zombie|36|2|12|dmg=8|Stop it early. It wrecks the base.
z-balloon|Balloon zombie|20|1.7|9|fly,split=z-walker,n=1|Pop it and a zombie drops out.
z-vampire|Vampire zombie|50|2.2|16|regen=5|Keeps healing until it is gone.
z-swamp|Swamp zombie|65|1.1|14|regen=3|Slimy, slow and hard to finish off.
z-shroom|Mushroom zombie|42|1.3|12|split=z-crawler,n=3|Spreads into three crawlers.
z-cowboy|Cowboy zombie|30|2.3|11|dmg=2|Rides in quick and shoots first.
z-viking|Viking zombie|85|1.5|20|armor=2,dmg=4|A raider who hits the base hard.
z-hound|Zombie hound|16|4|9|size=.95|The fastest thing in the graveyard.
z-rider|Zombie rider|70|2.6|22|armor=2,split=z-walker,n=1|The rider keeps going on foot.
z-twins|Two-headed zombie|90|1.2|20|split=z-walker,n=2,size=1.2|Two heads, two zombies.
z-crystal|Crystal zombie|80|1.2|22|armor=7|Almost proof against small shots.
z-king|Zombie king|950|.9|200|boss,armor=2,dmg=20,immune,split=z-knight,n=3|A boss who leaves his guards behind.
z-titan|Grave titan|1900|.6|350|boss,armor=4,dmg=40,immune,regen=6,size=1.2|A walking graveyard that heals as it goes.`],
['folk','Fantasy folk','Goblins, skeletons, elves and witches',`
goblin|Goblin|12|2|5||Small, sneaky and sent in packs.
orc|Orc brute|60|1.3|14|armor=1,dmg=2|A tough fighter from the hills.
kobold|Kobold miner|18|2.2|7|size=.9|Digs in fast and travels in groups.
skelwar|Skeleton warrior|28|1.8|9|armor=1|Shield up and marching.
skelbow|Skeleton archer|20|2.2|8||Light on its feet.
darkelf|Dark elf|32|2.8|13|immune|Graceful, quick and never slowed.
knightdark|Dark knight|85|1.2|20|armor=5,dmg=3|Heavy armour from head to toe.
armor|Haunted armour|70|1.3|18|armor=6|Nobody inside, just steel.
witch|Broom witch|34|2.4|14|fly,regen=2|Flies straight over your maze.
ronin|Rogue ninja|24|3.5|12||Gone before slow towers can aim.
centaur|Wild centaur|55|2.7|18|dmg=2|Gallops past the front line.
troll|Cave troll|150|1|28|regen=8,dmg=3,size=1.35|Heals fast. Focus your fire.
ogre|Ogre chief|190|.9|34|armor=2,dmg=5,size=1.45|Big belly, bigger club.
giant|One-eyed giant|1100|.75|230|boss,dmg=25,immune|Huge, slow and very hard to stop.
lich|Lich|850|1|220|boss,regen=8,dmg=20,immune,split=skelwar,n=4|Calls up skeletons when it falls.
ram|Goblin battering ram|220|.8|40|armor=6,dmg=12,size=1.3,split=goblin,n=3|Goblins jump out when it breaks.`],
['beasts','Fantasy beasts','Dragons, spirits and creatures of the wild',`
spiderling|Cave spider|9|2.8|4|size=.9|Comes in swarms.
hound|Shadow hound|15|3.7|8||Fast and hungry.
werewolf|Werewolf|58|2.9|20|regen=4,dmg=2|Quick, strong and heals its wounds.
basilisk|Basilisk|72|1.6|18|armor=3|Scales like stone.
minotaur|Minotaur|130|1.6|28|armor=2,dmg=5,size=1.3|Charges down the path.
nightmare|Nightmare steed|48|3.2|18|immune|Races through any slowing field.
mimic|Mimic chest|40|1.4|35|armor=3|Tough to crack, but full of money.
cube|Jelly cube|60|1.1|14|split=slimeking,n=2|Splits into two slimes.
slimeking|Slime king|30|1.5|7||Bouncy and stubborn.
treant|Angry treant|160|.8|28|armor=3,regen=4,size=1.3|A slow tree with thick bark.
fireling|Flame imp|20|2.6|8|dmg=2|A quick little spark.
imp|Fire imp|24|2.4|9|fly|Flutters straight to your base.
pixie|Wicked pixie|14|3.4|10|fly,size=.85|Tiny, fast and in the air.
harpy|Harpy|36|2.5|13|fly|Swoops over the whole map.
gargoyle|Gargoyle|65|1.8|20|fly,armor=4|Stone wings. Needs strong air cover.
griffin|Griffin|90|2.3|26|fly,dmg=3,size=1.2|A proud flyer with plenty of health.
whelp|Baby dragon|45|2.1|16|fly|Small now, trouble later.
wyvern|Storm wyvern|110|2.2|32|fly,armor=2,dmg=4,size=1.25|The terror of the skies.
phoenix|Phoenix|60|2.6|30|fly,regen=6,split=fireling,n=2|Falls to ash, then two flames rise.
wisp|Lost wisp|18|2|8|fly,immune|A cold light that nothing slows.
golem|Rune golem|1300|.65|260|boss,armor=8,dmg=30,immune|A boss that small shots barely scratch.
hydra|Swamp hydra|1000|.9|240|boss,regen=12,dmg=25,immune,split=basilisk,n=3|Cut it down and three heads crawl on.
demon|Demon lord|1500|.85|300|boss,armor=3,dmg=40,immune,split=imp,n=4|Ends the game if you are not ready.
dragon|Red dragon|1200|1.1|300|boss,fly,armor=3,dmg=35,immune|A flying boss. Build for the sky.`],
['raiders','Raiders and oddballs','Machines, critters and cheeky food',`
jeep|Raider jeep|45|2.8|14|armor=2|Fast wheels and light armour.
tank|Battle tank|140|1|30|armor=6,dmg=5,size=1.2|Armoured all round.
plane|Raider plane|35|3|14|fly|In and out before you know it.
bot|Rogue robot|40|1.6|11|armor=2|Follows its orders.
saucerbug|Space bug|28|2.4|11|fly|A buzzing little saucer.
blimp|Blimp boss|900|.9|210|boss,fly,dmg=20,immune,split=balloonr,n=5|Pops into a crowd of balloons.
balloonr|Red balloon|4|2|2|fly,size=.85|One pop and it is gone.
balloonb|Blue balloon|8|2.4|4|fly,size=.85,split=balloonr,n=1|A red one hides inside.
balloong|Golden balloon|18|3|12|fly,size=.9,split=balloonb,n=2|Rare, quick and worth popping.
rat|Sewer rat|6|3|3|size=.8|Scurries in big groups.
snail|Armored snail|70|.7|12|armor=5|Slow, but that shell is thick.
beetle|Horned beetle|36|1.6|10|armor=3|A crunchy little tank.
raptor|Raptor|30|3.4|12||Clever and quick.
mummy|Mummy|44|1.2|11|regen=2|Wraps itself back together.
rockling|Rolling boulder|80|1.8|18|armor=5|Picks up speed and shrugs off hits.
snowwolf|Frost wolf|28|3|11|immune|Born in the cold, so it never slows.
icecube|Ice brick|50|1.2|12|armor=2,immune|A frozen block with a grudge.
shark|Land shark|65|2.2|18|dmg=3|Yes, it has legs.
anchor|Cursed diver|90|1|20|armor=4|Weighed down, but tough.
tomato|Angry tomato|10|2.2|5||Splats easily.
broccoli|Broccoli brute|75|1.1|15|regen=2|Good for you, bad for your base.
candycorn|Candy crook|16|2.3|7||Sweet and sneaky.
speakerbot|Boombox bandit|55|1.5|14|armor=1|Hear it coming.
toyzom|Broken toy|34|1.7|10|split=rat,n=2|Something is living inside.`]
];
export const FOES=FOE_SETS.flatMap(([set,,,text])=>text.trim().split('\n').map(line=>{
 const [id,name,hp,spd,pay,extra,about]=line.split('|'),p={hp:+hp,spd:+spd,pay:+pay};
 for(const x of extra.split(',').filter(Boolean)){const [k,v]=x.split('=');p[k==='n'?'splitN':k]=v===undefined?true:isNaN(v)?v:+v;}
 return {id,set,name,about,p};
}));
export const foe=id=>FOES.find(f=>f.id===id);
/** A foe and everything it can split into, so a game never misses a design. */
export function foeFamily(id){const out=[];for(let f=foe(id);f&&!out.includes(f);f=foe(f.p.split))out.push(f);return out;}
/** Enemy designs ready for a game's list. pre is the style's asset prefix and idOf names each design in that game. */
export const foeDesign=(f,pre,idOf=x=>x)=>({name:f.name,a:pre+'f-'+f.id,p:{...f.p,split:f.p.split?idOf(f.p.split):''}});
