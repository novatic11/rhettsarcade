// Card Clash: what every Trading Card does in a battle. One line per card, grouped by pack.
//
// Fighters:  id Type [<evolves-from] [r:retreat] | Attack Name energyCost [effect[:n] …] | … | ! Ability Name effect[:n]
// The rest:  id =item|=supporter|=tool|=place effect[:arg[:arg]]
//
// HP and damage are worked out in clash-model.js from the card's stage, rarity, energy cost and effects, so
// every card is built on one budget. Card text is written from the same effects, so it always matches the rules.
// Types: F Blaze, W Tide, G Bloom, L Volt, P Mystic, S Brawl, D Shade, M Steel, N Any.
export const CLASH_DATA={
so2:`
pip S | Tinker Tap 1 draw:1
ballast S <pip | Ground Pound 2 hold
underdog S <ballast | Comeback Swing 3 rage:50
brick S | Shoulder Check 1
titan S <brick | Colossal Slam 3 brace:20
square N | First Principles 2 draw:1 | Four Corners 4
hex D | Redline 2 self:20
nova P | Pod Barrage 2 snipe:20
bulwark M | Shield Bash 2 | ! Raised Shield guard:10
kaboom F | Chain Reaction 3 self:30 | ! Parting Gift boom:30
cinder F | Kindle 1
forge F <cinder | Hammer and Heat 2 brn
ember F <forge | Last Spark 3 toss:1 | ! Stoke aura:10
spark L | Mirror Dash 2 flip:40
patch N | Bandage Toss 1 heal:20 | ! House Call salve:10
tally N | Collect the Bounty 2 bully:40
dice N | All In 2 coins:3
penny N | Pocket Change 1 draw:1
tempo P | Downbeat 1
duo P <tempo | Double Act 2 coins:2
magpie D | Swoop 1 snap
glitch D <magpie | Corrupted Copy 3 cnf
rime W | Cold Snap 2 slp
glimmer P r:1 | Glass Beam 3 tired
streak L r:0 | Comet Trail 2 hop
halo P | Soft Glow 1 heal:10
wisp P <halo | Pass Through 2 hop
mirage P <wisp | Hall of Copies 3 cnf
bramble G | Thorn Hug 2 | ! Prickly thorns:20
volt L | Live Wire 2 par
mote G r:0 | Tiny Bite 1 any
glint M | Bullseye 3 any
fang D | Long Drink 2 heal:30
anchor M r:4 | Drop Anchor 3 hold brace:20
blitz L r:0 | Personal Best 1
juggler N | Seven in the Air 3 coins:4
sponge W | Wring Out 2 rage:30 | ! Soak It Up guard:10
vortrox L | Pulse Wave 2 spread:10 | Tidal Voltage 4 toss:2
lumen P | Lantern Light 2 heal:20 | ! Guiding Glow charge
flip D | Upside Down 2 push | Inversion 3 cnf
tabby N r:0 | Nine Lives 3 coins:3 | ! Always Lands slip
dynamo L | Perpetual Motion 3 grow:20 | ! Self Starter spark
prototype M | Test Fire 2
iron-strider M | Heavy Step 1
siege-strider M <iron-strider | Siege Volley 2 snipe:20
juggernaut M <siege-strider | Unstoppable 3 | ! Plated guard:20
sky-platform M | Drop Charge 1
sky-fortress M <sky-platform | Carpet Bomb 3 spread:20
interceptor M <sky-platform r:0 | Intercept 2 bully:30
carousel M <sky-platform | Merry-Go-Round 2 hop
modular-construct M | Bolt On 1 brace:10
hydra M <modular-construct | Three Heads 3 coins:3 snipe:20
wall-crawler G | Skitter Shot 1
acid-dripper G <wall-crawler | Acid Rain 2 psn
scuttler G <wall-crawler r:0 | Ceiling Drop 2 flip:40
pogo-hopper S | Boing 1
quake-hopper S <pogo-hopper | Aftershock 3 spread:20
sky-hopper S <pogo-hopper r:0 | Long Way Down 2 miss
phase-shifter P | Phase Jab 1
echo-shifter P <phase-shifter | Echo Strike 3 bully:50
blink-storm P <phase-shifter r:0 | Blink Barrage 2 coins:3
orbiter P | Orbit Shot 1
binary-star P <orbiter | Twin Orbit 3 coins:2 heal:20
comet P <orbiter | Impact 4 self:30
pendulum S | Slow Swing 1
wrecking-ball S <pendulum | Wreck 3 toss:1
chime-bell S <pendulum | Toll 2 slp
stalker D | Creep Closer 1
shade D <stalker | Shroud 2 cnf
hunter D <shade | Final Hunt 3 bully:60
ricochet-box M | Bounce Shot 1
pinball M <ricochet-box | Multiball 2 coins:4
shrapnel-box M <ricochet-box | Shrapnel 2 spread:10 | ! Volatile boom:40
the-boss M | Warning Shot 2 | Everything at Once 4 spread:20
the-workshop =place edge:M
reroll =supporter redeal:5
`,
bfs:`
facelings D | Blank Stare 1
skin-stealer D <facelings | Borrowed Face 2 heal:30
still-life P | Perfect Copy 3 cnf
crawlers D | Scrabble 1
hound D <crawlers r:1 | Lunge 2 bully:30
deathmoths D r:0 | Flutter Swarm 1 coins:2
clump D | Too Many Arms 3 hold
dullers P | Drain Colour 2 slp
jerry P r:0 | Join the Flock 1 cnf
smiler D | Grin 1 hold | Lights Out 3 flip:40
partygoers P | Party Favour 2 cnf | ! Cake Time zap:10
bursters F | Pop 1 self:30 | ! Mess boom:20
wretches G | Infected Claw 1 psn
death-rats D | Gnaw 1 pack:10
the-windows P | Come Closer 3 slp | ! Behind Glass guard:10
furniture-crab S | Armchair Rush 3 self:20
the-green-light P | Beckon 2 cnf | Go Toward It 4 | ! Green Glow salve:20
the-growth G | Spread 3 psn | ! It Keeps Growing mend:20
halvard-researcher =supporter findevo
hazmat-technician =supporter heal:40:M
meg-scout =supporter find:any
bntg-broker =supporter redeal:4
night-guard =supporter guard:10
the-electrician =supporter flood:L
field-medic =supporter heal:50:N
radio-operator =supporter draw:2
the-cartographer =supporter dash:2
level-fun-survivor =supporter comeback:3
the-gambler =supporter gamble:4
found-footage-cameraman =supporter gust
door-to-door-salesman =supporter disrupt:3
async-intern =supporter power:10
the-noclipper =supporter bounce
level-7-diver =supporter flood:W
containment-director =supporter lure
the-lobby =place mend:D
habitable-zone =place slick
pipe-dreams =place edge:F
electrical-station =place edge:L
abandoned-office =place hp:N
terror-hotel =place edge:D
lights-out =place hp:D
thalassophobia =place edge:W
cave-system =place hp:S
the-suburbs =place shelter:N
field-of-wheat =place hp:G
the-endless-city =place stairs
the-poolrooms =place mend:W
level-fun =place edge:P
run-for-your-life =place frantic
courtyard-of-windows =place shelter:P
empty-mall =item find:basic
indoor-playground =place mend:N
school-hallway =item dash:1
parking-garage =place hp:M
abandoned-waterpark =place hp:W
the-first-photo =place dry
almond-water =item heal:20
the-office =item findevo
`,
rb:`
scoria F | Lava Spit 1
pyre F <scoria | Ash Column 2 brn
vesper F <pyre | Red Dwarf Flare 3 spread:10
helios F | Solar Wind 2 spread:10 | Corona 4 toss:2 | ! Starlight aura:10
hearth F | Warm Core 1 heal:10
ember F <hearth | Eruption 3 self:20
flint S | Rock Toss 1
ochre S <flint | Dust Storm 2 flip:30
cinder S <ochre | Tectonic Shove 3 push
luma P r:0 | Moonbeam 1
opal P <luma | Prism Skies 2 heal:20
eidolon P <opal | Ghost Orbit 3 cnf
rill W | Flash Flood 1
thal W <rill | Undertow 2 hold
brontes W <thal | Storm Bands 3 spread:20
zephyr N r:0 | Thin Air 1
nimbus N <zephyr | Cloudburst 2 flip:30
morrow N <nimbus | Great Pale Spot 4 | ! Gravity Well anchor
rime W | Frost Heave 1
nix W <rime | Deep Freeze 3 slp
haven G | Green Belt 1 heal:10
viridia G <haven | Overgrowth 3 heal:30
sable D | Dark Side 1
umbra D <sable | Total Eclipse 3 cnf
ferrum M | Iron Rain 1
argent M <ferrum | Silver Tide 2 brace:20
bastion M <argent | Fortress World 3 | ! Bedrock guard:20
shard M | Crystal Spike 1
pearl M <shard | Lustre 2 heal:20
pulsar L | Lighthouse Beam 2 snipe:20 | Millisecond Burst 3 coins:4
wormhole P | Elsewhere 2 push | Fold Space 3 any | ! Shortcut slip
antistar D | Unlight 3 snap | Annihilate 4 self:50
cinder-lander M | Retro Burn 1
pioneer M <cinder-lander | Survey Sweep 2 draw:1
wayfarer M <pioneer | Long Haul 3 grow:20
rover-rb-1 M r:0 | Sample Drill 1 draw:1
magma-drill F | Bore Down 3 hold
cryo-microbe-colony G | Cold Culture 2 psn
orbital-station =place edge:N
crashed-lander =item recycle
drill =item ping:10
mill =tool light:1
metal-refinery =supporter flood:M
solar-panel =item coincharge:F
large-solar-array =supporter flood:F
gas-well =item coincharge:N
observatory =supporter find:any
antimatter-farm =supporter power:20:D
refueler-station =supporter charge
ship-dock =place slick
station-core =tool hp:20
metal-exporter =item recycle
tunnel =item swap
cockpit =tool charm
reactor =supporter power:20:M
ion-drive =item dash:2
long-tank =tool hp:10
landing-wheel =tool light:1
magmite-geode =tool edge:10:F
launchpad =item candy
fusion-reactor =supporter power:20:F
asteroid-net =item recycle
annihilation-reactor =tool boom:40
wormhole-gate =supporter lure
`,
arc:`
you N r:0 | Bumper Tap 1
ember F r:0 | Hot Lap 1
blaze F <ember r:1 | Slipstream Slam 2 brn
violet P r:0 | Drift 1 hop
sunny L r:0 | High Beam 2 par
lime G r:0 | Kick Up Grass 1
moss-the-driver G <lime r:1 | Off-Road 3 heal:20
zest L | Fizz 1
blitz L <zest r:0 | Fuse Lit 2 flip:40
glub W | Bubble 1 heal:10
moss-the-blob G | Slow Ooze 2 psn
jinx D | Bad Luck 2 cnf
taffy P | Sticky Stretch 2 hold
jelly W | Sting 1 psn
eel W | Ambush 1
hunter W <eel | Follow the Light 3 bully:40
the-diver W | Flare Gun 1
submarine W <the-diver | Torpedo 3 any
the-square N | Slide 1
the-big-square N <the-square | Lean On It 3 brace:20
mars S | Red Dust 2 flip:30
jupiter N r:4 | Great Red Spot 4
slide-racer N r:0 | Shoulder Barge 1
rival-bot M | Optimal Line 2
original L r:0 | Neon Dart 1
dragonfly L <original r:0 | Thread the Gate 2 hop
dreadnought L <dragonfly r:2 | Clear the Lane 4 spread:10
aurora-frost W | Polar Lights 2 slp
azure-depths W | Pressure 3
blue-inferno F | Blue Flame 3 toss:1
black-hole-farm D | Event Horizon 2 hold | Spaghettify 4 snap | ! Pull drag
the-mascot N | Big Hug 2 hold | ! Crowd Pleaser cheer
the-crane M | Swing Load 2 miss
container-ship W r:4 | Heavy Cargo 3
security-guard S | Halt 1 hold
guard-dog S <security-guard r:1 | Chase Down 2 bully:30
the-thief D r:0 | Pickpocket 1 disrupt | Clean Getaway 2 hop
the-vault M r:4 | Slam Shut 3 brace:20 | ! Reinforced guard:10
the-masterpiece P | Knowing Look 2 slp | Priceless 4 | ! Behind the Rope calm
the-marble N r:0 | Bank Shot 1 snipe:10
delivery-van N | Special Delivery 2 draw:1
forklift M | Lift With Your Forks 3 push
intruder D | Wrong Room 3 flip:50
something-watching D | You Saw It 2 cnf | It Saw You 4 bully:40
guanlong G | Raptor Dash 2 flip:30
singularity G <guanlong | Cosmic Sprint 2 hop | Amber Trail 4 heal:30
stone-idol S | Topple 3 self:20
the-racetrack =place edge:F
swiss-grid =place hp:L
keyhole-park =place edge:G
roundabout =place slick
hyperchaos =supporter gamble:5
relic-cache =supporter draw:2
the-drowned-fleet =place shelter:W
the-midnight-rift =place harsh
enemy-upgrade =item findevo
slide-sideways =item dash:1
colossus-lifter =tool hp:20
ark-command-module =tool plate:10
daedalus-pulse-engine =supporter power:20:L
deep-field-telescope =supporter find:any
floating-doors =item swap
the-shortcut =item candy
wrecking-balls =item trap:cnf
lock-on-laser =item snip
comet-rain =item ping:10
golden-asteroid =supporter draw:2
corner-arcade =item find:basic
claw-machine =item recycle
pinball-table =item disruptcoin
prize-counter =supporter redeal:4
the-grand-arcade =place stairs
heavy-machinery =tool edge:10:M
perfect-stack =tool hp:30
security-camera =item trap:slp
laser-grid =item trap:brn
the-felt-room =place shelter:G
glass-house =place edge:P
portal-parlor =item swap
gravity-lounge =place hp:P
parcel =item find:any
box-cutter =tool edge:10:N
full-row =supporter charge
camera-feed =item find:D
portrait-gallery =place mend:P
natural-history =place hp:S
planetarium =place shelter:P
sculpture-hall =place shelter:S
golden-hoop =item dash:1
sunken-jungle =place mend:G
frost-pass =place shelter:M
cinder-rift =place hp:F
`,
dvd:`
breadwinner N | Crumb Toss 1 draw:1
sourdough-starter N | Rising Dough 1 heal:20
puddle-shooter W | Puddle Shot 1
bubbler W <puddle-shooter | Bubble Trap 2 hold
tallneck-teal W <bubbler | Periscope Shot 3 any
reed-guard G | Reed Poke 1
shield-shoveler G <reed-guard | Shovel Wall 2 brace:20
snapshell W | Snap 2 hold
frostbill W | Icy Honk 2 slp | ! Cold Front chill
lob-mallard S | Lob 2 snipe:20
double-quack N | Quack Quack 2 coins:2
gusty-goldeneye N | Gale 2 push
patchduck G | Stitch 1 heal:20 | ! First Aid salve:20
lantern-loon P | Lamplight 1
zappy-drake L | Chain Zap 2 snipe:20 | ! Static zap:10
thistle-teal G | Thistle Burst 2 | ! Barbs thorns:20
firecracker-duckling F | Pop Pop 1 coins:2
sizzle-scoter F <firecracker-duckling | Hot Pan 2 brn
storm-duck L | Rolling Thunder 3 spread:20
lily-raft G | Drift Along 1 heal:10
drum-drake S | Drumroll 1 | ! Marching Beat aura:10
longbill M | Long Shot 3 any
cocoa-coot F | Warm Mug 2 heal:30
magnet-mallard M | Magnetise 2 snap
quackhammer S | Hammer Time 3 miss
piggybank-pintail N | Savings Smash 2 draw:1
boomerang-bufflehead G | There and Back 2 coins:2
shiny-shelduck P | Dazzle 2 cnf
syrup-smew G | Sticky Syrup 2 hold
twisty-teal L | Whirl 2 par
squeaky-rubber-duck N r:0 | Squeak 1 slp
spade-scaup S | Dig 1
decoy-drake N | Not a Duck 1 | ! Hollow boom:20
copycat-canvasback P | Copy Cat 2 flip:30
mutt S | Bite 1
helmet-hound S <mutt | Headbutt 2 self:10
knight-mastiff S <helmet-hound | Joust 3 | ! Full Plate guard:20
banner-beagle S | Flag Wave 1 | ! Rally aura:10
zoomie-whippet N r:0 | Zoomies 1 hop
pogo-poodle S r:0 | Bounce 2 flip:30
screen-door-shepherd M | Slam 1 brace:10
sneaky-spaniel D | Sneak Bite 1 bully:20
digger-dachshund S | Tunnel 2 any
nurse-newfie W | Big Lick 2 heal:30 | ! Triage salve:20
snorkel-lab W | Splashdown 1
captain-salty W <snorkel-lab | Broadside 2 snipe:20 | Man the Cannons 4 spread:20
skater-schnauzer L r:0 | Kickflip 1 flip:20
tennis-terrier N | Serve 1 any
snowball-samoyed W | Snowball Fight 2 coins:3
sled-husky W | Mush 1
frostfang W <sled-husky | Frost Bite 2 slp | Avalanche 4 | ! Thick Coat guard:20
catapult-corgi M | Launch 3 any
bulldozer-bulldog S | Bulldoze 4 push
chihuahua-cannonball F r:0 | Boom 1 self:20
phantom-pup P | Boo 1
mummy-mastiff D | Unwrap 3 psn
werewoof D | Howl at It 2 rage:40
balloon-beagle N r:0 | Float By 1
big-barkley S | Big Bark 2 push | Barkquake 4
countess-howlsworth D | Midnight Aria 2 slp | Curtain Call 3 heal:30
dr-woofensteins-mega-mutt-mech M | Rocket Paw 2 snipe:20 | Full Power 4 tired | ! Lab Tested guard:10
count-barkula D | Vant to Bite 2 heal:40 | Bat Swarm 4 spread:20
coach-quackers =supporter power:10
emberbill F | Ember Spray 2 brn
spark-duck L | Spark 1
fanfeather N | Fan Out 2 spread:10
gustwing N r:0 | Tailwind 1 hop
penny-paddler N | Paddle 1 draw:1
brambill G | Bramble Patch 1 psn
pebblebill S | Skipping Stone 2 snipe:20
snowdrift W | Drift 2 slp
pepperbeak F | Pepper Spray 2 cnf
dart-duck G | Dart 1 psn
ironwing M | Steel Dive 3 self:20
tempo-teal L | On the Beat 2 | ! Metronome aura:10
orchard-duck G | Fruit Drop 1
moss-mender G <orchard-duck | Moss Wrap 2 heal:40
anchorbill W | Anchor Drop 3 hold
lantern-duck P | Glow 1
toll-teal N | Pay Up 2 snap
reed-duelist G | En Garde 2 flip:30
lookout-duck N | Spotted 1 draw:1
volley-mallard S | Volley 2 coins:4
comet-duck F r:0 | Reentry 3 self:30
pond-marshal M | Hold the Line 2 brace:20
muddy-mutt S | Mud Fling 1
marsh-mastiff S <muddy-mutt | Mudslide 4 hold
dashhound N r:0 | Long Dash 1
bucket-beagle M | Bucket Bonk 1
fence-hopper S r:0 | Hop Over 1 hop
big-bark S | Loudest Bark 3 push
rally-hound S | Pack Call 1 pack:10
first-aid-poodle N | Patch Up 1 heal:20
zip-pup L r:0 | Zip 1
whippet-rocket L <zip-pup r:0 | Ignition 2 flip:40
tin-terrier M | Tin Snap 1
drum-major S | Baton Twirl 1 flip:20
slobber-spaniel W | Slobber 1 slp
puppy-porter N | Carry In 1 draw:1
biscuit-bandit D | Snatch 1 disrupt
hungry-husky W | Chow Down 2 heal:30
trail-foxhound S | Follow the Scent 1 bully:20
washdog W | Rinse 1
`,
ucr:`
skitter D r:0 | Scuttle 1
vault-moth P r:0 | Dust 1 slp
rift-leaper P | Leap 1 hop
blink-oracle P <rift-leaper | Foretold 2 draw:1
glass-lancer P <blink-oracle | Shatter Lance 3 self:20
ash-mortar F | Mortar 3 snipe:20
suture-priest D | Stitch Shut 2 heal:30
iron-bulwark M | Bulwark Slam 3 | ! Iron Hide guard:20
wire-trapper M | Trip Wire 2 par
echo-bell P | Resonance 2 spread:10
the-bell-keeper P | Low Toll 2 slp | Great Bell 4 spread:10
the-iron-warden M | Iron Fist 2 brace:20 | Judgement 4 tired | ! Unyielding guard:10
the-ashen-custodian F | Ash Fall 2 brn | Sweep Clean 4
the-blue-rival L | Grapple Kick 2 hop | Mirror Match 4 | ! Rivalry slip
the-choir-of-bones D | Funeral Hymn 3 spread:20
the-gravedigger S | Six Feet 3 hold
the-leviathan-bishop W | High Tide 4 spread:20
the-siren-abbess W | Siren Song 3 slp | ! Undertow drag
the-astrolabe P | Star Chart 3 any
the-carillon M | Peal 3 cnf
the-mother-bloom G | Seed Storm 3 coins:4 | ! Nectar mend:20
the-moth-queen P | Royal Dust 3 psn | ! Brood aura:10
the-kiln-saint F | Glaze 2 brn | Kiln Burst 4 toss:2 | ! Pilot Light charge
the-forge-abbot M | Anvil 2 | Tempered Blow 4 self:30
candle-wisp F | Flicker 1
magma-golem F <candle-wisp | Molten Fist 3 toss:1
eel-wraith W | Slither 1
drowned-knight W <eel-wraith | Rusted Blade 3 hold
gilded-quarry N | Gilded Kick 2 draw:1
the-lampwright =supporter flood:P
the-tinker =supporter findevo
the-penitent =supporter comeback:3
the-reliquary-thief =supporter disrupt:3
phoenix-feather =item recycle
peashooter =tool edge:10:G
rusty-revolver =tool edge:10:S
nailgun =tool edge:10:M
double-barrel =tool edge:10:D
slingshot =tool edge:10:N
pipe-rifle =tool light:1
spitfire =tool edge:10:F
crossbow =tool apex:20
scrap-blaster =item snip
ember-wand =item trap:brn
frostbite =tool edge:10:W
arc-needle =tool edge:10:L
boomerang =item swap
burst-carbine =item ping:10
venom-spitter =tool venom
railgun =supporter power:20:L
grenade-lobber =supporter blast:20
sawblade =tool spikes:20
prism-cannon =tool edge:10:P
leech =tool balm:10
tesla-coil =tool spikes:20
meteor-staff =supporter blast:20
wasp-nest =item trap:psn
ricochet-rifle =tool apex:20
void-lance =supporter lure
sun-eater =supporter power:20:F
death-blossom =supporter power:20:G
stormbringer =supporter flood:L
soul-harvester =supporter flood:D
the-last-word =supporter power:20:N
elastic-heart =tool hp:20
second-skin =tool plate:10
green-thumb =supporter flood:G
bargain-hunter =item find:any
lucky-shot =tool apex:20
hair-trigger =item dash:1
scavenger =item recycle
scrap-magnet =item find:M
quiet-recovery =tool balm:10
hardened-edges =tool plate:10
hot-chamber =item coincharge:F
patchwork =item cure:20
`,
arch:`
pip-the-squircle N | Starter Shot 1
zip L r:0 | Rapid Fire 1 coins:3
bramble-the-squircle G | Pierce 2 snipe:10
boomberry F | Berry Splash 2 spread:10
scope M | Line It Up 3 any
frostfin W | Chill 1 slp
voltling L | Chain Bolt 2 snipe:20
sunlens F | Focus Beam 3
sporepop G | Spore Cloud 1 psn
rumble S | Ground Rumble 3 spread:10
twinkle P | Twinkle 2 coins:4
moonmoth P r:0 | Scout Ahead 1 draw:1
beehaven G | Send the Bees 2 pack:20
cometcat P | Comet Pounce 3 any
riftlet P | Rift Snap 3 push
tempo-the-squircle N | Keep Up 1 | ! Speed Lines aura:10
crownheart N | Royal Decree 2 | ! Inspire aura:10
mintkin G | Fresh Mint 1 heal:10
nib D | Nibble 1
skitter-the-squircle D r:0 | Rush 1
ironback M | Shell Charge 2 | ! Shell guard:10
veil D <nib | Unseen 2 hop
pod D | Split 1 | ! Spill Open boom:20
mender G | Mend 1 heal:30
ward M | Barrier 2 brace:20
dread-crown D <veil | Dread 2 cnf | End of the Path 4
the-astronaut N | One Small Step 2 draw:1 | Giant Leap 4 | ! Life Support mend:20
yellow-offices =place edge:N
poolrooms =place edge:W
the-hotel =place shelter:D
the-pale-archive =supporter draw:2
utility-tunnels =item swap
glow-stick =item find:P
chalk =item dash:1
field-note =item findevo
utility-key =item candy
blueport =place shelter:W
pinecross =place shelter:G
rosebay =place mend:F
sunfield =place shelter:F
rush-hour =place slick
dyson-swarm =supporter flood:F
asteroid-miner =item recycle
wormhole-engine =supporter bounce
orbital-drone =item ping:10
landing-module =tool light:2
hydroponic-farm =item heal:20
ice-condenser =item coincharge:W
orbital-port =supporter dash:2
the-griddle =item heal:20
soup-pot =item cure:20
order-window =supporter redeal:4
the-last-afterimage =supporter gust
laserline =item snip
bridgewright =tool plate:10
cloudkeeper =place mend:L
starball =item trap:cnf
rustbound-unused =supporter draw:3
`,
tf:`
splinter N | Wooden Prop 1
barn-find N | Sputter 1 flip:20
pipit N | Training Lap 1
kestrel N <pipit r:0 | Barrel Roll 2 hop
marlin N <pipit | Twin Props 2 coins:2
tidepool W | Skim 1
sandpiper W | Island Hop 1 hop
corsair-bay W <tidepool | Harbour Pass 2 flip:30
firecrest F r:0 | Pylon Turn 2 flip:30
swift L | Early Jet 1
cinder F | Swept Pass 1
sundog F <cinder | Canard Snap 3 brn
meridian N | Business Class 2 draw:1
halcyon N r:0 | Thermal Glide 2 heal:20
slipstream L <swift r:0 | Afterburner 2 flip:40
nightfall L <slipstream r:1 | Mach Six 3 toss:1
razor D | Delta Slash 2 flip:30
manta D | Silent Pass 3 any
vector M | Forward Sweep 2 bully:30
obsidian D <razor r:0 | Black Delta 3 bully:40
stratos L | Supersonic 3 tired
zenith L | Edge of Space 2 | Zoom Climb 4 toss:2 | ! Throttle Up spark
bramble G | Short Landing 1
comet S r:0 | Snap Roll 1 flip:20
petrel W | Wingtip Wash 2
sirocco F | Hot Wind 2
bumblebee L | Twin Boom 2 coins:2
specter D r:0 | Off the Radar 2 hop
solstice P | Sickle Arc 2 coins:2
vesper P | Quiet Heights 3 slp
equinox P | Orbital Test 2 snipe:20 | Day and Night 4 heal:30
apollo N | Ignition Sequence 2 | Moonshot 4 toss:2 | ! Mission Control cheer
the-whale W r:4 | Breach 4 | ! Blubber guard:20
rosa =supporter find:any
theo =supporter power:20:W
ines =supporter heal:40:F
dash =supporter dash:3
miro =supporter redeal:5
nadia =supporter peek
pike =supporter disrupt:3
lou =supporter heal:40:N
beacon-tower =place edge:L
harbour-wheel =place slick
four-bridges =place stairs
painted-canyon =place edge:S
mount-cinder =place shelter:F
lantern-rock =place hp:P
coral-island =place hp:W
summit-village =place shelter:S
mail-train =supporter draw:2
biscuit =supporter charge
unmarked-plane =supporter gust
the-last-flight-home =supporter bounce
the-moon =place edge:P
`
};
