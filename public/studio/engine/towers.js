// The premade towers: 16 sets of eight. Every tower has two upgrade paths with four upgrades each.
// A line reads: art id | name | attack | price | attacks per second | range | extras | shot | what it does | path A | path B
// A path is a focus letter and four upgrade names. P power, S speed, R reach, E effect (blast, chill, poison, jumps, income, boost),
// M a mix, T thrifty income. Prices and numbers come from the focus, so towers stay fair next to each other.
export const TOWER_SETS=[
['tech','Tech','Rocket launchers, robots and lasers',`
rocket|Rocket Launcher|splash|140|0.7|4|area=1.4|rocket|Fires rockets that blow up whole groups.|E Bigger Warheads,Cluster Rockets,Shockwave Shells,Doomsday Rack|S Quick Loader,Twin Tubes,Auto Feeder,Rocket Storm
robot|Battle Robot|shot|90|2|3.4||bullet|A sturdy robot with a fast blaster arm.|P Heavy Rounds,Steel Slugs,Plasma Arm,Titan Protocol|S Oiled Joints,Overclock,Dual Processors,Machine Gun Mode
laser|Laser Turret|beam|170|2|3.8|pierce=40||Holds a hot beam that melts armour.|P Focused Lens,Ruby Core,Cutting Beam,Sun Laser|R Long Lens,Tracking Mount,Satellite Link,Horizon Beam
tesla|Tesla Coil|chain|150|0.9|3.2|jumps=3||Lightning that jumps from enemy to enemy.|E Longer Arcs,Forked Bolts,Storm Web,Chain Reaction|P High Voltage,Thick Wires,Thunder Core,Gigavolt
drone|Drone Bay|shot|110|2.6|4.2|aim=near|bullet|Buzzes over the map and peppers the closest enemy.|S Faster Rotors,Second Drone,Swarm Code,Drone Cloud|R Wide Scan,Night Vision,Long Battery,All Seeing Eye
silo|Missile Silo|splash|320|0.22|9|area=2,noair,aim=strong,pierce=30|rocket|Slow, huge missiles that reach almost anywhere.|P Bigger Payload,Bunker Buster,Nuclear Tip,Final Countdown|S Fast Fuel,Two Crews,Rapid Launch,Endless Arsenal
dish|Radar Dish|boost|160|1|3.4|power=20||Guides nearby towers so they hit harder.|E Clear Signal,Target Data,Battle Network,Master Computer|R Taller Mast,Wide Band,Sky Relay,World Wide Web
reactor|Power Reactor|bank|200|1|3|earn=50||Sells its spare energy after every wave.|E Second Core,Turbo Turbine,Fusion Fuel,Star Reactor|T Tidy Cables,Night Shift,Green Power,Energy Contract`],
['people','People','Heroes from all over town',`
soldier|Soldier|shot|75|2.2|3.3||bullet|A dependable trooper for any spot.|P Better Ammo,Combat Training,Armour Piercing,Elite Commando|S Quick Hands,Bigger Clip,Full Auto,Bullet Storm
sniper|Sniper|shot|180|0.4|7|aim=strong,pierce=60|bullet|One careful shot at the toughest enemy.|P Heavy Bullets,Weak Spots,Armour Buster,One Shot Legend|S Steady Hands,Smooth Bolt,Double Tap,Rapid Scope
fire|Firefighter|slow|100|1.8|3|power=35,secs=1.5|drop|Sprays cold water to slow the rush.|E Cold Water,Full Pressure,Foam Cannon,Flood Alarm|S Second Hose,Pump Truck,Power Nozzle,Hydrant Burst
boxer|Boxer|shot|80|1.6|2.2|aim=near,noair,pierce=20|fist|Short reach, very hard punches.|P Heavy Gloves,Body Blow,Haymaker,World Champion|S Footwork,One Two Punch,Speed Bag,Fists of Fury
chef|Chef|splash|115|0.9|3.2|area=1.1|pan|Throws sizzling pans with a messy splash.|E Hot Oil,Extra Sauce,Flambe,Five Star Feast|S Sous Chef,Lunch Rush,Busy Kitchen,Dinner Service
scientist|Scientist|poison|130|0.8|3.4|power=45,secs=3|flask|Lobs bubbling flasks that keep on burning.|E Stronger Mix,Secret Formula,Unstable Brew,Mad Genius|S Lab Helper,Fast Pour,Auto Mixer,Chemical Rain
farmer|Farmer|bank|110|1|3|earn=28||Sells fresh crops after every wave.|E Bigger Field,Greenhouse,Golden Harvest,Mega Farm|T Farm Stand,Good Season,Tractor,Market Day
coach|Coach|boost|150|1|3|power=18||Cheers until nearby towers do better.|E Pep Talk,Game Plan,Team Spirit,Championship Speech|R Louder Voice,Megaphone,Stadium Sound,Live Broadcast`],
['castle','Castle','Knights, cannons and siege machines',`
archer|Archer|shot|60|1.4|3.6||arrow|Cheap, quick and good at everything.|P Sharp Arrows,Iron Tips,Piercing Shot,Dragon Slayer|S Quick Draw,Double Nock,Arrow Volley,Arrow Storm
knight|Knight|pulse|120|1.2|1.9|noair,pierce=20||Swings a sword at everything close by.|P Sharper Blade,Heavy Swing,Holy Steel,King's Champion|R Longer Sword,Great Sword,Whirlwind,Sweeping Legend
catapult|Catapult|splash|160|0.45|5|area=1.6,noair|rock|Hurls boulders across the battlefield.|E Bigger Rocks,Rolling Boulders,Rock Slide,Mountain Thrower|P Heavy Stones,Iron Balls,Burning Rocks,Wall Breaker
ballista|Ballista|shot|210|0.5|5.5|pierce=70,aim=strong|harpoon|Giant bolts that ignore most armour.|P Steel Bolts,Barbed Heads,Giant Spears,Titan Piercer|S Better Winch,Two Strings,Gear Loader,Repeating Ballista
cannon|Cannon|splash|110|0.7|3.2|area=1.3,noair|ball|Heavy cannonballs with a solid blast.|E Bigger Boom,Exploding Shells,Fireball Shot,Earthshaker|P Heavy Shells,Extra Powder,Long Barrel,Royal Cannon
oil|Boiling Oil|poison|125|0.9|2.6|power=55,secs=3,noair|fire|Splashes burning oil that sticks.|E Hotter Oil,Sticky Tar,Blazing Tar,River of Fire|S Second Pot,Faster Pour,Oil Pipes,Never Ending Pot
bell|War Bell|boost|155|1|3.2|power=20||Its ring gives nearby towers courage.|E Brass Bell,Battle Song,Royal Anthem,Bell of Heroes|R Tall Tower,Clear Tone,Echo Valley,Heard Everywhere
treasury|Royal Treasury|bank|180|1|3|earn=45||Collects taxes after every wave.|E Second Vault,Tax Collector,Crown Jewels,Dragon's Hoard|T Coin Press,Trade Route,Guild Deal,Kingdom Wide Trade`],
['magic','Magic','Wizards, potions and old stones',`
firemage|Fire Wizard|splash|130|0.9|3.5|area=1.2|fire|Throws fireballs that burst on impact.|E Wider Flames,Fire Burst,Inferno,Meteor Shower|P Hot Embers,Blue Flame,Phoenix Fire,Heart of the Sun
frostwitch|Frost Witch|slow|90|1.1|3|power=40,secs=1.8|snow|Freezes enemies until they crawl.|E Deep Freeze,Ice Curse,Frozen Heart,Endless Winter|R Far Frost,Icy Wind,Snowstorm,Blizzard Queen
storm|Storm Crystal|chain|175|1.1|3.4|jumps=4||Holds a storm that leaps between foes.|E More Sparks,Charged Air,Lightning Net,Eye of the Storm|S Humming Crystal,Quick Charge,Crackling Core,Constant Thunder
cauldron|Witch's Cauldron|poison|105|0.9|2.8|power=50,secs=3.5|goo|Bubbles over with sticky green poison.|E Toad Slime,Bat Wings,Dragon Bile,Cursed Brew|S Big Spoon,Rolling Boil,Double Trouble,Bubbling Over
rune|Rune Stone|pulse|150|0.9|2.5|pierce=40||Ancient runes pulse with power.|P Bright Runes,Stone Song,Old Magic,Voice of Giants|S Waking Stone,Steady Hum,Fast Chant,Heartbeat of Earth
fairytree|Fairy Tree|boost|170|1|3.2|power=22||Fairy dust makes nearby towers stronger.|E Fairy Dust,Moon Petals,Wishing Branch,Queen of Fairies|R Deep Roots,Wide Canopy,Forest Circle,Enchanted Woods
golem|Stone Golem|splash|190|0.5|3|area=1.5,pierce=30,noair|rock|Pounds the ground with giant fists.|P Granite Fists,Iron Core,Diamond Skin,Mountain King|E Ground Slam,Cracked Earth,Earthquake,World Shaker
well|Wishing Well|bank|140|1|3|earn=36||Coins float up after every wave.|E Deeper Well,Lucky Penny,Wish Granted,Well of Riches|T Copper Coins,Silver Coins,Small Wishes,Daily Wish`],
['nature','Nature','Plants that bite back',`
cactus|Cactus|shot|65|1.7|3||spike|Shoots prickly spikes at whatever is close.|P Longer Spikes,Needle Tips,Desert Fury,Cactus King|S Extra Arms,Spike Burst,Prickle Spray,Needle Storm
mushroom|Spore Mushroom|poison|95|1|2.8|power=45,secs=3|goo|Puffs out spores that make enemies ill.|E Thick Spores,Purple Haze,Toxic Cloud,Plague Cap|R Drifting Spores,Windy Day,Spore Ring,Forest Fog
flytrap|Snapping Flytrap|shot|150|0.7|2.4|aim=strong,pierce=50|leaf|Bites the biggest enemy it can reach.|P Sharp Teeth,Iron Jaw,Hungry Plant,Monster Muncher|S Fast Snap,Second Helping,Always Hungry,Feeding Frenzy
beehive|Beehive|shot|120|3|3.6|aim=near|bee|Sends out bees that never stop.|S More Bees,Busy Bees,Angry Swarm,Hive Mind|P Sharper Stings,Wasp Friends,Hornet Guard,Royal Guard
sunflower|Sunflower|bank|90|1|3|earn=22||Makes a little sunshine money every wave.|E Second Bloom,Golden Petals,Bright Summer,Sun Temple|T Extra Seeds,Good Soil,Morning Dew,Flower Shop
bramble|Bramble Patch|pulse|110|1.3|2|noair||Thorns scratch everything that walks past.|P Long Thorns,Iron Thorns,Cursed Briar,Wall of Thorns|R Creeping Vines,Wild Growth,Tangled Roots,Endless Hedge
iceflower|Ice Flower|slow|100|1.2|3|power=38,secs=2|snow|Its cold petals slow enemies down.|E Cold Petals,Frozen Bloom,Glacier Root,Winter Garden|S Quick Bloom,Petal Burst,Petal Storm,Snow Blossom
oak|Old Oak|boost|145|1|3.4|power=18||A wise tree that steadies nearby towers.|E Wise Words,Strong Sap,Ancient Rings,Heart of the Forest|R Long Branches,Deep Shade,Rooted Network,Mother Tree`],
['animals','Animals','A very brave zoo',`
monkey|Banana Monkey|shot|70|1.8|3.5||banana|Throws bananas with great aim.|P Ripe Bananas,Coconut Toss,Pineapple Pitch,Gorilla Strength|S Quick Swing,Two Hands,Banana Bunch,Monkey Madness
penguin|Snowball Penguin|slow|85|1.3|3|power=35,secs=1.8|snow|Slows enemies with well packed snowballs.|E Icy Snowballs,Slippery Path,Cold Snap,Emperor Penguin|S Snow Pile,Flipper Flurry,Penguin Pals,Snowball Fight
skunk|Stinky Skunk|poison|90|0.9|2.4|power=50,secs=3|goo|The smell stays with enemies for ages.|E Extra Stink,Rotten Eggs,Week Old Socks,Legendary Stench|R Windy Tail,Stink Cloud,Smell for Miles,Evacuate the Map
eagle|Swift Eagle|shot|160|1|6|aim=first|feather|Spots trouble from far away.|P Sharp Talons,Diving Strike,Golden Beak,King of the Sky|R Keen Eyes,Higher Perch,Thermal Glide,View From Above
eel|Electric Eel|chain|140|1|3|jumps=3||Zaps one enemy, then the next, then the next.|E Longer Zap,Shared Shock,Charged Water,Lightning Eel|S Fast Charge,Double Zap,Buzzing Tail,Living Battery
piggy|Piggy Bank|bank|120|1|3|earn=30||Saves up coins after every wave.|E More Savings,Bigger Piggy,Big Vault,Golden Pig|T Pocket Money,Coin Jar,Interest,Smart Savings
owl|Professor Owl|boost|150|1|3|power=20||Teaches nearby towers to aim better.|E Good Lesson,Extra Homework,Graduation,Wisest Owl|R Night Watch,Big Classroom,Flying Lessons,Open University
elephant|Water Elephant|splash|155|0.8|3.4|area=1.4|drop|Blasts whole groups with its trunk.|E Big Gulp,Wide Spray,Tidal Trunk,Monsoon|P Strong Trunk,Pressure Blast,Water Cannon,Mammoth Might`],
['food','Food','Snacks with an attitude',`
donut|Donut Dozer|splash|105|0.8|3.2|area=1.2|donut|Rolls out donuts that pop into crumbs.|E Extra Sprinkles,Jelly Filling,Sugar Rush,Giant Donut|S Fresh Batch,Bakers Dozen,Donut Machine,Open All Night
soda|Soda Blaster|beam|155|2|3||bubble|A fizzy stream that never runs out.|P Extra Fizz,Shaken Can,Cola Pressure,Soda Geyser|R Long Straw,Super Straw,Fizzy Flight,Party Fountain
icecream|Ice Cream Cone|slow|95|1.2|3|power=40,secs=1.8|snow|Gives enemies a bad brain freeze.|E Extra Scoop,Frozen Sprinkles,Brain Freeze,Triple Sundae|R Waffle Launcher,Ice Cream Truck,Snack Delivery,Cold Front
pepper|Chili Pepper|poison|115|1.1|2.8|power=55,secs=2.5|fire|So spicy that enemies keep burning.|E Hotter Sauce,Ghost Pepper,Volcano Salsa,Hottest on Earth|S Quick Spice,Pepper Spray,Double Dip,Spice Storm
popcorn|Popcorn Popper|shot|100|3.4|2.8||popcorn|Pops kernels at enemies nonstop.|S Hot Kernels,Bigger Bucket,Movie Night,Popcorn Panic|P Salted Corn,Caramel Coat,Hard Kernels,Golden Kernels
pizza|Pizza Slicer|shot|130|1.2|3.8|pierce=25|pizza|Flings sharp slices, extra cheese.|P Crispy Crust,Extra Topping,Deep Dish,Whole Pizza|S Fast Delivery,Two Ovens,Pizza Party,Thirty Minutes or Less
cheese|Smelly Cheese|pulse|105|0.9|2.2|||Waves of stink hurt everything nearby.|P Aged Cheese,Blue Cheese,Extra Mature,Forbidden Fondue|R Open Window,Strong Breeze,Cheese Cellar,Smelled From Space
coffee|Coffee Cup|boost|140|1|3|power=18||Wakes up nearby towers.|E Double Shot,Extra Foam,Espresso,Infinite Energy|R Fresh Aroma,Corner Cafe,Coffee Cart,Coffee Chain`],
['space','Space','Astronauts, aliens and black holes',`
astronaut|Astronaut|shot|85|1.9|3.6||plasma|Keeps the path clear, one blast at a time.|P Charged Blaster,Moon Rock Rounds,Star Metal,Galaxy Ranger|S Light Suit,Zero Gravity,Twin Blasters,Warp Speed
alien|Friendly Alien|poison|110|1|3.2|power=45,secs=3|goo|Shares some very strange green goo.|E Glowing Goo,Acid Slime,Alien Flu,Mother Brain|S Third Arm,Quick Tentacles,Goo Pump,Goo Invasion
ufo|Flying Saucer|beam|190|2|3.6|pierce=20||A beam from above that never lets go.|P Bright Beam,Heat Ray,Planet Cutter,Star Destroyer|R Higher Orbit,Wide Beam,Deep Space Lens,Crop Circles
comet|Comet Cannon|splash|200|0.5|4.6|area=1.7|comet|Launches small comets at big groups.|E Dusty Tail,Meteor Shards,Crater Maker,Extinction Event|S Quick Orbit,Gravity Sling,Comet Belt,Meteor Shower
plasma|Plasma Spire|chain|165|1.2|3.2|jumps=3|plasma|Plasma arcs hop between enemies.|E Split Plasma,Arc Array,Plasma Net,Supernova Arc|P Dense Plasma,Blue Heat,White Heat,Core of a Star
blackhole|Black Hole|slow|180|0.8|3.6|power=55,secs=2,pierce=50|plasma|Pulls on enemies so they can barely move.|E Stronger Pull,Bent Space,Event Horizon,Point of No Return|P Crushing Force,Spaghetti Effect,Dark Matter,Big Crunch
moonbase|Moon Base|bank|220|1|3|earn=56||Mines the moon and sells what it finds.|E Deeper Mine,Moon Rover,Helium Trade,Lunar City|T Solar Panels,Cargo Rocket,Space Tourists,Galactic Market
beacon|Star Beacon|boost|165|1|3.8|power=19||Guides nearby towers with starlight.|E Brighter Star,Star Map,Constellation,North Star|R Taller Beacon,Relay Station,Star Highway,Light Years Away`],
['spooky','Spooky','Ghosts, ghouls and pumpkins',`
skeleton|Skeleton Archer|shot|65|1.5|3.7||bone|Rattling bones, steady aim.|P Sharp Bones,Cursed Bones,Dragon Bones,Bone King|S Loose Joints,Extra Rib,Bone Volley,Rattle Storm
ghost|Friendly Ghost|slow|90|1.1|2.8|power=38,secs=1.8|web|Scares enemies into slowing down.|E Louder Boo,Cold Shiver,Pure Terror,Nightmare|R Float Higher,Through Walls,Haunted House,Haunted Town
pumpkin|Pumpkin Bomber|splash|115|0.7|3.2|area=1.4|fire|Spits flaming seeds that explode.|E Flaming Seeds,Pumpkin Guts,Rotten Blast,Great Pumpkin|P Carved Grin,Burning Core,Halloween Night,Pumpkin King
zombie|Zombie Slapper|shot|75|1.1|2.1|aim=near,noair,pierce=15|goo|Slow on its feet, quick with its hands.|P Heavy Arms,Zombie Grip,Rotten Might,Zombie Giant|S Less Sleepy,Fresh Brains,Zombie Sprint,Full Moon Frenzy
vampire|Vampire Count|shot|170|1.3|4|pierce=35,aim=strong|bat|Sends bats after the strongest enemy.|P Sharp Fangs,Blood Moon,Dark Bite,Lord of the Night|S Two Bats,Bat Swarm,Midnight Hour,Endless Bats
spider|Web Spider|slow|120|0.8|3.2|power=50,secs=2.5,noair|web|Sticky webs hold enemies in place.|E Sticky Silk,Tangled Web,Iron Silk,Spider Queen|S Eight Legs,Quick Spinner,Web Cannon,Web City
crypt|Haunted Crypt|bank|150|1|3|earn=38||Something inside pays you every wave.|E Old Coins,Lost Jewels,Cursed Gold,Pharaoh's Vault|T Loose Change,Ghost Rent,Guided Tours,Gift Shop
lantern|Ghost Lantern|boost|145|1|3.2|power=19||Eerie light helps nearby towers see.|E Spirit Oil,Ghostly Glow,Soul Fire,Eternal Flame|R Longer Wick,Foggy Light,Village Lights,Light the Night`],
['ocean','Ocean','Pirates and deep sea friends',`
pirate|Pirate|shot|80|1.3|3.6|pierce=10|ball|A pistol, a hat and no fear.|P Big Pistol,Cursed Shot,Captain's Orders,Pirate King|S Quick Reload,Two Pistols,Crew Mates,Broadside
deckgun|Deck Cannon|splash|125|0.65|3.8|area=1.3,noair|ball|A ship's cannon that loves a crowd.|E Chain Shot,Grapeshot,Powder Keg,Sink the Fleet|S Dry Powder,Gun Crew,Two Decks,Man of War
octopus|Octo Slapper|pulse|145|1.4|2.2|||Eight arms, so nobody is safe nearby.|S Extra Slaps,Eight at Once,Whirling Arms,Kraken Frenzy|P Strong Suckers,Heavy Tentacles,Deep Pressure,Son of Kraken
crab|Crusher Crab|shot|95|0.8|2|aim=near,noair,pierce=45|rock|Cracks armour like a nutshell.|P Hard Claws,Shell Cracker,Giant Pincers,Crab Emperor|S Side Step,Snap Snap,Both Claws,Pinch Party
whale|Water Whale|splash|210|0.6|4.2|area=1.8|drop|Soaks a huge patch of the map.|E Deep Breath,Big Splash,Tidal Wave,Ocean Roar|P Heavy Water,Deep Current,Whale Song,Leviathan
parrot|Lookout Parrot|boost|135|1|3.4|power=17||Squawks useful directions at nearby towers.|E Louder Squawk,Pirate Slang,Secret Maps,Admiral Parrot|R Crow's Nest,Spyglass,Flying Scout,Seven Seas
chest|Treasure Chest|bank|160|1|3|earn=40||Fills with gold after every wave.|E More Gold,Hidden Bottom,Ruby Hoard,Sunken Treasure|T Loose Coins,Map Sales,Port Deal,Merchant Ship
lighthouse|Lighthouse|beam|180|2|5||fire|A burning light with a very long reach.|P Brighter Lamp,Mirror Ring,Burning Light,Sunrise|R Taller Tower,Sweeping Light,Storm Lens,Edge of the World`],
['music','Music','Turn it up and knock them down',`
rocker|Rock Star|shot|110|2|3.4|pierce=15|star|Shreds so hard that notes do damage.|P Loud Amp,Power Chords,Metal Solo,Stadium Legend|S Fast Fingers,Double Neck,Speed Metal,Endless Solo
drums|Drum Kit|pulse|130|1.5|2.3|||Every beat hits everything nearby.|S Quick Sticks,Double Kick,Drum Roll,Never Miss a Beat|P Bigger Bass,Heavy Cymbals,Thunder Drums,Earthquake Beat
dj|Party DJ|slow|125|1.4|3.2|power=36,secs=1.6|star|Enemies slow down to dance.|E Good Groove,Slow Jam,Dance Fever,Party of the Year|S Faster Beats,Record Scratch,Mix Master,Nonstop Mix
speaker|Bass Speaker|splash|150|0.8|3|area=1.6|plasma|Bass drops that you can feel.|E More Bass,Subwoofer,Bass Drop,Wall of Sound|P Louder,Even Louder,Way Too Loud,Turned to Eleven
trumpet|Jazz Trumpet|shot|90|1.2|4.4||star|Long notes that travel a long way.|R High Notes,Clear Tone,Open Air,Heard Across Town|P Bold Solo,Brass Section,Big Band,Jazz Legend
piano|Grand Piano|splash|240|0.35|4|area=1.5,noair,aim=strong,pierce=30|ball|Drops something very heavy on them.|P Heavy Keys,Iron Frame,Falling Piano,Grand Finale|S Quick Tune,Second Pianist,Fast Waltz,Flight of Fingers
disco|Disco Ball|beam|165|2|3.2|||Dazzling beams that sting.|P Brighter Mirrors,Colour Lights,Laser Show,Saturday Night|R Higher Ceiling,Spinning Lights,Big Dance Floor,City Lights
record|Record Player|boost|150|1|3.2|power=19||Nearby towers work to the beat.|E Good Song,Greatest Hits,Gold Record,Platinum Record|R Longer Cable,Second Speaker,Radio Station,World Tour`],
['sports','Sports','Every player on the team',`
pitcher|Baseball Pitcher|shot|80|1.2|4||snow|Throws fastballs right down the middle.|P Fastball,Curveball,Splitter,Perfect Game|S Warm Up,Quick Pitch,Two Outs,Pitching Machine
hoops|Basketball Star|splash|115|0.8|3.4|area=1.1|ball|Slam dunks with a shockwave.|E Bounce Pass,Alley Oop,Slam Dunk,Hall of Fame|S Crossover,Fast Break,Full Court Press,Buzzer Beater
keeper|Soccer Striker|shot|95|1.1|3.6|pierce=20|ball|Kicks straight through the defence.|P Strong Kick,Free Kick,Bicycle Kick,World Cup Winner|S Quick Feet,Extra Balls,Hat Trick,Golden Boot
tennis|Tennis Ace|shot|85|2.3|3.2||plasma|Serve after serve after serve.|S Quick Serve,Net Rush,Rally,Match Point|P Topspin,Power Serve,Backhand Smash,Grand Slam
bowling|Bowling Alley|splash|165|0.5|3.6|area=1.5,noair|ball|Rolls a strike into the whole group.|P Heavy Ball,Spin Ball,Iron Ball,Perfect Strike|E Wide Lane,Flying Pins,Bumper Crash,All Ten Pins
hockey|Hockey Player|slow|105|1.2|3|power=38,secs=1.6|ball|Slap shots that leave an icy trail.|E Fresh Ice,Icy Stick,Frozen Rink,Deep Freeze Cup|P Slap Shot,Heavy Puck,Power Play,Captain of the Ice
golf|Golf Pro|shot|190|0.45|8|aim=strong,pierce=40|snow|Hits tiny targets from far away.|P Iron Club,Big Driver,Hole in One,Golf Legend|R Good Wind,Long Fairway,Eagle Eye,Across the Course
trophy|Trophy Case|bank|170|1|3|earn=42||Prize money comes in after every wave.|E Silver Cup,Gold Cup,League Title,Trophy Room|T Ticket Sales,Team Shirts,Sponsor,TV Deal`],
['toys','Toys','Straight out of the toy box',`
tinsoldier|Tin Soldier|shot|65|1.6|3.3||bullet|Small, shiny and always on duty.|P Painted Steel,Brass Buttons,Iron Will,Toy General|S Wound Up,Tight Spring,Marching Orders,Toy Parade
teddy|Brave Teddy|pulse|115|1|2|||Gives hugs that are a bit too strong.|P Bear Hug,Extra Stuffing,Heavy Paws,Grizzly Heart|R Long Arms,Group Hug,Huge Hug,Hugs for Everyone
jackbox|Jack in the Box|splash|135|0.55|2.8|area=1.6|star|Pops out and surprises everyone.|E Bigger Surprise,Confetti Bomb,Party Popper,Grand Surprise|S Quick Crank,Loose Lid,Double Spring,Pop Pop Pop
toytrain|Toy Train|shot|140|1|3.8|pierce=40,noair|ball|Full steam straight through armour.|P Heavy Engine,Steel Wheels,Steam Power,Runaway Train|S More Coal,Straight Track,Express Line,Bullet Train
blaster|Water Blaster|slow|85|2|2.8|power=30,secs=1.4|drop|Soaked enemies cannot run.|E Cold Water,Big Tank,Super Soak,Summer Flood|S Pump Faster,Wide Nozzle,Auto Pump,Endless Summer
blocks|Building Blocks|bank|95|1|3|earn=24||Builds a little more money each wave.|E More Blocks,Taller Tower,Block City,Block Empire|T Spare Parts,Neat Stack,Sharing Box,Toy Swap
toycar|Racing Car|shot|105|2.2|3||bullet|Zooms, honks and fires.|S New Tyres,Turbo,Nitro Boost,Finish Line|P Bull Bar,Roll Cage,Monster Truck,Crash Champion
top|Spinning Top|boost|130|1|2.8|power=18||Its hum keeps nearby towers spinning.|E Faster Spin,Perfect Balance,Humming Top,Never Stops|R Wide Wobble,Bigger Circle,Open Floor,Whole Playroom`],
['dinos','Dinosaurs','Big teeth from a long time ago',`
trex|T-Rex|shot|230|0.7|2.8|aim=strong,pierce=50,noair|bone|The biggest bite in the game.|P Bigger Teeth,Crushing Jaw,Apex Hunter,King of Dinosaurs|S Hungry Rex,Quick Bite,Hunting Season,Feeding Time
trike|Triceratops|shot|125|0.9|2.8|pierce=60,noair|spike|Three horns that go through armour.|P Sharper Horns,Iron Horns,Full Charge,Stampede Leader|S Short Run Up,Fast Trot,Charging Herd,Nonstop Stampede
longneck|Longneck|slow|130|0.8|4.6|power=42,secs=2|leaf|Reaches far and gets in the way.|E Heavy Feet,Muddy Path,Shaking Ground,Gentle Giant|R Longer Neck,Treetop View,Cloud Reach,Neck for Miles
ptero|Pterodactyl|shot|100|1.7|4.6|aim=first|feather|Swoops from the sky at the leader.|S Wing Beat,Second Dive,Flying Flock,Sky Full of Wings|P Sharp Beak,Dive Bomb,Stone Drop,Terror From Above
spikeback|Spikeback|pulse|140|1|2.2|noair,pierce=30||Swings a spiky tail at everyone nearby.|P Longer Spikes,Tail Slam,Armoured Plates,Living Fortress|R Long Tail,Wide Swing,Double Swing,Tail Tornado
caveman|Caveman|shot|60|1|2.3|aim=near,noair|rock|Club first, questions later.|P Bigger Club,Stone Club,Discovers Iron,Cave Legend|S Strong Coffee,Two Clubs,Angry Grunt,Invents the Wheel
volcano|Volcano|splash|260|0.35|5|area=2|comet|Throws lava rocks at whole crowds.|E More Lava,Ash Cloud,Big Eruption,End of an Age|P Molten Core,Glowing Rocks,Magma Heart,Wrath of the Earth
mammoth|Mammoth|boost|160|1|3|power=21||Its trumpet call rallies the herd.|E Warm Fur,Herd Leader,Ancient Call,Last Mammoth|R Louder Call,Open Plains,Long Migration,Across the Ice`],
['winter','Winter','Snow, ice and presents',`
snowman|Snowman|slow|80|1.2|3.2|power=34,secs=1.8|snow|Throws bits of himself at enemies.|E Colder Snow,Carrot Power,Frosty Breath,Snow King|S Extra Arm,Snow Shovel,Snow Day,Avalanche
yeti|Yeti|splash|195|0.6|2.8|area=1.4,pierce=25|snow|Huge fists and a bad temper.|P Big Paws,Ice Punch,Mountain Rage,Abominable|E Snow Slam,Ice Crack,Cave In,Himalaya Quake
icecannon|Ice Cannon|shot|120|1|4||snow|Fires solid blocks of ice.|P Packed Ice,Ice Shards,Glacier Shot,Absolute Zero|S Cold Loader,Two Crates,Ice Machine,Hail Storm
igloo|Cosy Igloo|bank|130|1|3|earn=33||Rents out rooms between waves.|E Extra Room,Hot Cocoa,Ice Hotel,Winter Resort|T Warm Blankets,Good Reviews,Ski Season,Full House
gingerbread|Gingerbread Man|shot|70|2.1|3||star|Run as fast as you can.|S Sugar Legs,Run Run Run,Cannot Catch Me,Gone in a Flash|P Hard Cookie,Icing Armour,Spicy Ginger,Tough Cookie
reindeer|Red Nosed Reindeer|beam|155|2|3.4|||A glowing nose with a burning beam.|P Brighter Nose,Red Hot Nose,Guiding Light,Leader of the Sleigh|R Foggy Nights,Flying Higher,Rooftop Run,Around the World
gift|Mystery Gift|boost|140|1|3|power=19||Everyone nearby fights better with a present.|E Bigger Bow,Second Gift,Perfect Present,Best Day Ever|R Wrapping Paper,Gift Pile,Mail Order,Gifts for All
icicle|Ice Crystal|chain|160|1|3.2|jumps=3,pierce=20||Cold sparks hop between enemies.|E Split Ice,Mirror Ice,Frozen Chain,Crystal Palace|P Sharp Ice,Blue Ice,Diamond Ice,Heart of Winter`],
['ninja','Ninja','Quiet feet and sharp steel',`
ninja|Ninja|shot|85|2.8|3.2||star|Throws stars before you can blink.|S Quick Wrists,Two Stars,Shadow Clone,Thousand Stars|P Sharp Edges,Hidden Blade,Silent Strike,Shadow Master
samurai|Samurai|pulse|165|0.8|2.2|pierce=45,noair||One clean cut through everyone nearby.|P Folded Steel,Perfect Cut,Dragon Blade,Last Samurai|S Calm Mind,Two Swords,Wind Step,Thousand Cuts
monk|Temple Monk|boost|145|1|3.2|power=19||Calm advice for every tower nearby.|E Deep Breath,Inner Peace,Old Wisdom,Enlightened|R Morning Bell,Open Temple,Mountain Path,Voice on the Wind
dragon|Jade Dragon|beam|240|2|3.6|pierce=30||Breathes a steady stream of fire.|P Hot Breath,Jade Scales,Blue Fire,Emperor Dragon|R Long Breath,Rising Dragon,Cloud Dancer,Dragon of the East
lanternfire|Festival Lantern|poison|110|0.9|3.2|power=50,secs=3|fire|Drops sparks that keep burning.|E Warm Glow,Burning Paper,Sky Lanterns,Festival of Fire|S Second Wick,Lantern Row,Street Parade,New Year's Eve
sumo|Sumo Champion|slow|135|0.7|2.2|power=55,secs=2,noair,pierce=40|rock|Stomps so hard that enemies stumble.|E Heavy Stomp,Big Breakfast,Ring Shaker,Grand Champion|P Strong Push,Belly Bump,Full Weight,Unmovable
koi|Lucky Koi|bank|125|1|3|earn=32||Good luck swims in after every wave.|E Golden Scales,Lucky Pond,Waterfall Leap,Dragon Koi|T Small Fish,Clean Pond,Garden Visitors,Koi Festival
teahouse|Tea House|splash|150|0.75|3.2|area=1.5|drop|Serves very hot tea to large groups.|E Bigger Teapot,Whole Tray,Tea Ceremony,Emperor's Tea|S Fast Pour,More Cups,Extra Staff,Never Empty Pot`]
];
const STEP={P:{d:[1.5,1.6,1.8,2.2],r:[1,1,1.05,1.1]},S:{d:[1.1,1.15,1.2,1.35],r:[1.35,1.4,1.45,1.7]},R:{d:[1.2,1.25,1.35,1.55],g:[1.15,1.15,1.2,1.25],r:[1.1,1.1,1.1,1.15]},E:{d:[1.25,1.3,1.4,1.6],m:[1.2,1.2,1.25,1.4],r:[1.05,1.1,1.1,1.2]},M:{d:[1.3,1.35,1.45,1.6],r:[1.1,1.15,1.15,1.25]},T:{m:[1.35,1.4,1.4,1.6]}};
const INCOME={m:[1.5,1.6,1.7,2]},BOOST={E:{m:[1.3,1.3,1.35,1.5]},R:{g:[1.25,1.25,1.3,1.4],m:[1.1,1.1,1.1,1.15]}};
const PRICE={P:[.6,1.1,2.3,5],S:[.6,1.1,2.3,5],R:[.5,.9,1.8,3.8],E:[.6,1.1,2.2,4.8],M:[.6,1.1,2.1,4.4],T:[.6,.9,1.4,2.6]},BANK=[.9,1.6,3,6.5];
const YIELD={shot:.085,splash:.048,slow:.016,poison:.026,chain:.037,beam:.075,pulse:.044};
const five=n=>Math.max(5,Math.round(n/5)*5),half=n=>Math.max(.5,Math.round(n*2)/2);
/** Every premade tower as plain data. `art` and `shot` still need the game's style in front of them. */
export const PREMADE=TOWER_SETS.flatMap(([set,,,text])=>text.trim().split('\n').map(line=>{
 const [art,name,kind,cost,rate,range,extra,shot,about,a,b]=line.split('|'),o={};for(const x of extra.split(',').filter(Boolean)){const [k,v]=x.split('=');o[k]=v===undefined?true:isNaN(v)?v:+v;}
 const price=+cost,p={cost:price,kind,rate:+rate,range:+range,aim:o.aim||'first',pierce:o.pierce||0,air:!o.noair};for(const k of ['area','power','secs','jumps','earn'])if(o[k]!==undefined)p[k]=o[k];
 p.dmg=YIELD[kind]?half(price*YIELD[kind]/p.rate*(3.5/Math.max(p.range,2))**.55):0;
 const ups=[['a',a],['b',b]].flatMap(([path,s])=>{const f=s[0],S=kind==='bank'?f==='T'?STEP.T:INCOME:kind==='boost'?BOOST[f]:STEP[f],C=kind==='bank'&&f==='E'?BANK:PRICE[f];return s.slice(2).split(',').map((n,i)=>({n,cost:five(price*C[i]),path,dmg:S.d?.[i]??1,rate:S.r?.[i]??1,range:S.g?.[i]??1,more:S.m?.[i]??1,...(i===3?{look:path}:{})}));});
 return {id:art,set,name,about,shot,p:{...p,ups},focus:{a:a[0],b:b[0]}};
}));
export const FOCUS={P:'Power',S:'Speed',R:'Reach',E:'Effect',M:'All round',T:'Thrifty'};
export const premade=id=>PREMADE.find(t=>t.id===id);
/** Settings for a premade tower in one art style, ready for a game's tower list. pre is the style's asset prefix. */
export function towerDesign(t,pre){const p=structuredClone(t.p);p.shot=t.shot?pre+'s-'+t.shot:'';for(const u of p.ups){u.a=u.look?pre+'tw-'+t.id+'-'+u.look:'';delete u.look;}return {name:t.name,a:pre+'tw-'+t.id,p};}
