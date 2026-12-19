// The curated Arcade Studio art list: which sprites from Kenney's CC0 library are used, what they
// are called and how they are tagged. Read by build-assets.mjs. World scale: one tile is 32 units.
export const items=[];
let ctx={};
const pack=(group,style,dir,u,extra={})=>{ctx={group,style,dir,u,...extra};};
const pad=n=>String(n).padStart(4,'0');
const file=f=>typeof f==='number'?ctx.dir+'/'+(ctx.prefix??'tile_')+pad(f)+'.png':f.includes('/')?f+'.png':ctx.dir+'/'+(ctx.pre||'')+f+'.png';
/** frames: one name, a list (idle loop) or {anim:[names]}. */
function add(id,name,cat,themes,frames,opts={}){
 const map=typeof frames==='object'&&!Array.isArray(frames)?frames:{idle:[].concat(frames)};
 const out={};for(const [k,v] of Object.entries(map))out[k]=[].concat(v).map(file);
 items.push({id,name,cat,themes:themes.split(' ').filter(Boolean),style:ctx.style,group:ctx.group,u:ctx.u,store:ctx.store,white:ctx.white,frames:out,...opts});
}
const terrain=(id,name,themes,tiles,opts={})=>items.push({id,name,cat:'terrain',themes:themes.split(' '),style:ctx.style,group:ctx.group,u:ctx.u,kind:'terrain',tiles:tiles.map(file),...opts});
const floor=(id,name,themes,tiles,opts={})=>items.push({id,name,cat:'tileset',themes:themes.split(' '),style:ctx.style,group:ctx.group,u:ctx.u,kind:'floor',tiles:[].concat(tiles).map(file),...opts});
// 16 tiles indexed by neighbour mask: up 1, right 2, down 4, left 8.
const blob=(single,hl,hm,hr,vt,vm,vb,tl,t,tr,l,c,r,bl,b,br)=>[single,vb,hl,bl,vt,vm,tl,l,hr,br,hm,b,tr,r,t,c];
const block=(a,b,c,d)=>blob(a,a+1,a+2,a+3,b,c,d,b+1,b+2,b+3,c+1,c+2,c+3,d+1,d+2,d+3);

// ---------------------------------------------------------------- Pixel art: platform worlds
const PP='2d/Pixel Platformer/Tiles';
pack('pixel-platform','pixel',PP,32/18);
terrain('px-grass','Grassy ground','nature fantasy',block(0,20,120,140));
terrain('px-sand','Desert ground','desert nature',block(40,60,120,140));
terrain('px-snow','Snowy ground','ice nature',block(80,100,120,140));
terrain('px-hedge','Leafy hedge','nature fantasy',block(16,36,56,76));
add('px-crate','Wooden crate','obstacle','nature industrial fantasy',26);
add('px-dirt-block','Cracked dirt block','obstacle','nature',6);
add('px-gold-block','Gold block','obstacle','arcade fantasy',9);
add('px-mystery-block','Mystery block','obstacle','arcade fantasy',{idle:10,used:30});
add('px-coin-block','Coin block','obstacle','arcade fantasy',{idle:11,used:31});
add('px-key','Golden key','item','fantasy arcade',27);
add('px-lock','Golden lock','obstacle','fantasy arcade',28);
add('px-heart','Heart','power','arcade',44);
add('px-ladder','Ladder','structure','nature industrial',71);
add('px-lever','Lever','structure','industrial fantasy',{idle:64,active:66});
add('px-gem','Blue gem','item','fantasy arcade',67);
add('px-spikes','Metal spikes','trap','industrial fantasy',68);
add('px-sign','Blank sign','decor','nature',86);add('px-sign-right','Arrow sign','decor','nature',88);
add('px-spring','Bouncy spring','structure','arcade industrial',{idle:107,active:108});
add('px-fence','Fence','decor','nature',106);
add('px-flag','Red flag','structure','arcade nature',[111,112]);
add('px-sprout','Sprout','decor','nature',124);add('px-vine-plant','Tall plant','decor','nature',125);
add('px-pine','Little pine','decor','nature ice',126);add('px-cactus','Cactus','decor','desert nature',127);
add('px-mushroom','Red mushroom','decor','fantasy nature',128);add('px-mushroom-tall','Tall mushroom','decor','fantasy nature',129);
add('px-door','Wooden door','structure','fantasy nature',{idle:150,open:130});
add('px-snowman','Snowman','decor','ice',145);
add('px-button','Blue button','structure','industrial arcade',{idle:148,active:149});
add('px-coin','Gold coin','item','arcade fantasy',[151,151,152]);
add('px-cloud-platform','Cloud','structure','nature fantasy',[153,154,155],{join:true});
add('px-waterfall','Waterfall','decor','nature',[54,74]);
add('px-pipe','Water pipe','decor','industrial',95);
add('px-roof-bridge','Wooden bridge','structure','nature',[48,49,50],{join:true});
const C=PP+'/Characters/tile_',ch=n=>C+pad(n);
add('px-hero-green','Sprout the astronaut','hero','scifi arcade',{idle:ch(0),walk:[ch(0),ch(1)],jump:ch(1)});
add('px-hero-blue','Bluebell the astronaut','hero','scifi arcade',{idle:ch(2),walk:[ch(2),ch(3)],jump:ch(3)});
add('px-hero-pink','Cyclops the astronaut','hero','scifi arcade',{idle:ch(4),walk:[ch(4),ch(5)],jump:ch(5)});
add('px-hero-gold','Nugget the astronaut','hero','scifi arcade',{idle:ch(6),walk:[ch(6),ch(7)],jump:ch(7)});
add('px-hero-shades','Shades the astronaut','hero','scifi arcade',{idle:ch(9),walk:[ch(9),ch(10)],jump:ch(10)});
add('px-mine','Spiky mine','enemy','scifi industrial',ch(8));
add('px-blockhead','Grumpy block','enemy','arcade',{idle:ch(11),attack:ch(12)});
add('px-gold-imp','Gold imp','enemy','fantasy arcade',{idle:ch(13),walk:[ch(13),ch(14)]});
add('px-drill-bot','Drill bot','enemy','industrial scifi',{idle:ch(15),walk:[ch(15),ch(16),ch(17)]});
add('px-mini-bot','Mini robot','enemy','industrial scifi',{idle:ch(18),walk:[ch(18),ch(19),ch(20)]});
add('px-mega-bot','Mega robot','enemy','industrial scifi',{idle:ch(21),walk:[ch(21),ch(22),ch(23)]});
add('px-wing-bot','Wing drone','enemy','industrial scifi',[ch(24),ch(25),ch(26),ch(25)]);

pack('pixel-industrial','pixel','2d/Pixel Platformer Industrial Expansion/Tiles',32/18);
terrain('px-steel','Steel ground','industrial scifi',block(0,16,32,48));
add('px-girder','Orange girder','structure','industrial',[4,5,6],{join:true});add('px-girder-rust','Rusty girder','structure','industrial',[20,21,22],{join:true});
add('px-barrel','Oil barrel','obstacle','industrial',9);add('px-tank','Fuel tank','obstacle','industrial scifi',10);
add('px-machine','Warning machine','building','industrial',25);add('px-warning','Warning sign','decor','industrial',42);
add('px-vending','Vending machine','furniture','industrial scifi',28);add('px-hazard-block','Hazard block','obstacle','industrial',63);add('px-hazard-steel','Hazard steel block','obstacle','industrial',62);
add('px-hook','Crane hook','decor','industrial',40);add('px-lamp-red','Red beacon','decor','industrial scifi',64);add('px-lamp-blue','Blue beacon','decor','industrial scifi',65);
add('px-conveyor','Conveyor belt','structure','industrial',[100,101,102],{join:true});add('px-hazard-beam','Hazard beam','structure','industrial',[87,88,90],{join:true});
add('px-wheel','Pulley wheel','decor','industrial',83);add('px-slime-vat','Slime vat','trap','industrial horror',13);add('px-steel-ladder','Steel ladder','structure','industrial scifi',43);
add('px-sign-green','Exit board','decor','industrial',73);

pack('pixel-food','pixel','2d/Pixel Platformer Food Expansion/Tiles',32/18);
terrain('px-caramel','Caramel cake ground','candy',block(0,16,32,48));
terrain('px-strawberry','Strawberry cake ground','candy',block(4,20,36,52));
add('px-lolly','Orange lollipop','item','candy',8);add('px-donut','Donut','item','candy',13);add('px-donut-sprinkle','Sprinkle donut','item','candy',14);add('px-donut-choc','Chocolate donut','item','candy',15);
add('px-cookie-bar','Cookie plank','structure','candy',[10,11,12],{join:true});add('px-cheese-bar','Cheese plank','structure','candy',[26,27,28],{join:true});
add('px-candy-corn','Candy corn','item','candy horror',43);add('px-cotton-candy','Cotton candy','decor','candy',40);add('px-candy-cane','Candy cane','decor','candy ice',41);
add('px-sauce','Hot sauce','power','candy',42);add('px-biscuit','Biscuit','item','candy',58);add('px-candle','Candle','decor','candy',[80,81]);add('px-goblet','Goblet','item','candy fantasy',82);
add('px-burger','Burger','item','candy',91);add('px-sushi','Sushi','item','candy',88);add('px-mug','Mug','item','candy',89);add('px-pizza','Pizza slice','item','candy',106);add('px-cream','Whipped cream','decor','candy',108);
add('px-gummy-log','Gummy log','structure','candy',[59,60],{join:true});

pack('pixel-farm','pixel','2d/Pixel Platformer Farm Expansion/Tiles',32/18);
terrain('px-field','Harvest field','farm nature',block(0,16,32,48));
terrain('px-autumn','Autumn leaves','nature farm horror',block(12,28,44,60));
add('px-pumpkin','Pumpkin','decor','farm horror',4);add('px-jack','Jack-o-lantern','enemy','horror farm',5);add('px-hay','Hay bale','obstacle','farm',6);add('px-sunflower','Sunflower','decor','farm nature',20);
add('px-shovel','Garden shovel','weapon','farm',37);add('px-watering-can','Watering can','item','farm',26);add('px-bucket-red','Red bucket','item','farm',27);add('px-potted','Seedling','decor','farm',42);
add('px-garden-fence','Vine fence','decor','farm nature',39);add('px-roses','Rose bush','decor','farm nature',57);add('px-wheat','Wheat stalks','item','farm',58);add('px-leek','Corn stalk','decor','farm',59);

// ---------------------------------------------------------------- Pixel art: dungeon
pack('pixel-dungeon','pixel','2d/Tiny Dungeon/Tiles',2);
floor('px-dungeon-floor','Dungeon floor','fantasy horror',[48,48,48,49,42]);floor('px-dungeon-dark','Dark dungeon floor','horror fantasy',[0,0,0,12]);
floor('px-brick-wall','Dungeon bricks','fantasy horror',[40,14]);
add('px-wizard','Wizard','hero','fantasy',84);add('px-villager','Villager','hero','fantasy',85);add('px-smith','Blacksmith','hero','fantasy',86);add('px-viking','Viking','hero','fantasy',87);
add('px-barbarian','Barbarian','hero','fantasy',88);add('px-knight','Knight','hero','fantasy',96);add('px-knight-visor','Visor knight','hero','fantasy',97);add('px-squire','Squire','hero','fantasy',98);
add('px-princess','Princess','hero','fantasy',99);add('px-elder','Village elder','hero','fantasy',100);add('px-ranger','Forest ranger','hero','fantasy nature',112);add('px-dwarf','Dwarf','hero','fantasy',111);
add('px-slime','Green slime','enemy','fantasy horror',108);add('px-cyclops','Cyclops','enemy','fantasy horror',109);add('px-crab','Crab demon','enemy','fantasy horror',110);add('px-bat','Bat','enemy','fantasy horror',120);
add('px-ghost','Ghost','enemy','horror fantasy',121);add('px-spider','Spider','enemy','horror fantasy',122);add('px-rat','Brown rat','enemy','fantasy horror',123);add('px-rat-grey','Sewer rat','enemy','fantasy horror',124);
add('px-chest','Treasure chest','item','fantasy',{idle:89,open:91});add('px-mimic','Mimic chest','enemy','fantasy horror',{idle:90,attack:92,walk:[92,91]});
add('px-barrel-wood','Wooden barrel','obstacle','fantasy',82);add('px-anvil','Anvil','furniture','fantasy',74);add('px-gravestone','Gravestone','decor','horror fantasy',65);add('px-bookshelf','Cabinet','furniture','fantasy',75);
add('px-table','Wooden table','furniture','fantasy',72);add('px-stool','Stool','furniture','fantasy',73);add('px-drawers','Drawers','furniture','fantasy',63);add('px-railing','Iron railing','obstacle','fantasy horror',77);
add('px-dungeon-door','Dungeon door','structure','fantasy horror',{idle:45,open:21});add('px-statue','Gargoyle wall','decor','fantasy horror',19);add('px-slime-drain','Slime drain','trap','horror fantasy',20);add('px-banner','Royal banner','decor','fantasy',29);
add('px-shield-round','Round shield','weapon','fantasy',101);add('px-shield','Kite shield','weapon','fantasy',102);add('px-dagger','Dagger','weapon','fantasy',103);add('px-sword','Sword','weapon','fantasy',104);
add('px-scimitar','Scimitar','weapon','fantasy',105);add('px-broadsword','Broadsword','weapon','fantasy',106);add('px-flame-sword','Flame sword','weapon','fantasy',107);add('px-hammer','War hammer','weapon','fantasy',117);
add('px-battle-axe','Battle axe','weapon','fantasy',118);add('px-hand-axe','Hand axe','weapon','fantasy',119);add('px-staff','Magic staff','weapon','fantasy',129);add('px-crook','Frost crook','weapon','fantasy ice',130);add('px-spear','Spear','weapon','fantasy',131);
add('px-potion','Empty flask','item','fantasy',113);add('px-potion-green','Speed potion','power','fantasy',114);add('px-potion-red','Health potion','power','fantasy',115);add('px-potion-blue','Magic potion','power','fantasy',116);
add('px-gate','Floor spikes','trap','fantasy horror',41);add('px-rail-cart','Mine tracks','decor','fantasy industrial',83);

// ---------------------------------------------------------------- Pixel art: town, farm and battle (top-down)
pack('pixel-town','pixel','2d/Tiny Town/Tiles',2);
floor('px-meadow','Meadow','nature fantasy',[0,0,0,1,2]);floor('px-path-dirt','Dirt path','nature fantasy',[25]);floor('px-cobble','Cobbled grass','fantasy nature',[43]);
add('px-tree','Round tree','decor','nature fantasy',5);add('px-tree-pine','Pine tree','decor','nature',4);add('px-tree-gold','Golden tree','decor','nature',3);add('px-bush-gold','Autumn treetop','decor','nature',15);add('px-bush','Leafy treetop','decor','nature',16);
add('px-toadstools','Toadstools','decor','nature fantasy',29);add('px-wood-sign','Notice board','decor','fantasy',83);add('px-cart','Market cart','building','fantasy',57);add('px-beehive','Beehive','building','nature farm',94);
add('px-target','Archery target','decor','fantasy arcade',95);add('px-well','Wishing well','building','fantasy',104);add('px-bomb','Bomb','weapon','fantasy arcade',105);add('px-log','Log','obstacle','nature',106);add('px-sack','Open sack','item','fantasy',107);
add('px-pickaxe','Pickaxe','weapon','fantasy',115);add('px-pitchfork','Pitchfork','weapon','farm',116);add('px-silver-key','Silver key','item','fantasy',117);add('px-bow','Bow','weapon','fantasy',118);add('px-arrow','Arrow','shot','fantasy',119,{angle:-45});
add('px-axe','Wood axe','weapon','fantasy',127);add('px-scythe','Scythe','weapon','farm horror',129);add('px-bucket','Water bucket','item','farm',131);add('px-token','Gold token','item','fantasy arcade',93);add('px-cave','Cave mouth','structure','nature',92);
add('px-window-house','Stone window','structure','fantasy',88);add('px-town-door','Stone doorway','structure','fantasy',89);

pack('pixel-crops','pixel','2d/Tiny Farm/Tiles',2);
add('px-farmer','Farmer','hero','farm',108);add('px-farmhand','Farmhand','hero','farm',109);add('px-sheep','Sheep','enemy','farm nature',120);add('px-cow','Cow','enemy','farm nature',121);add('px-chicken','Chicken','enemy','farm nature',122);
add('px-carrot','Carrot','item','farm',8);add('px-turnip','Turnip','item','farm',20);add('px-corn','Corn','item','farm',32);add('px-tomato','Tomato','item','farm',44);add('px-cabbage','Cabbage','item','farm',56);add('px-wheat-ear','Wheat ear','item','farm',68);
add('px-carrot-crate','Carrot crate','building','farm',11);add('px-turnip-crate','Turnip crate','building','farm',23);add('px-corn-crate','Corn crate','building','farm',35);add('px-tomato-crate','Tomato crate','building','farm',47);add('px-cabbage-crate','Cabbage crate','building','farm',59);add('px-wheat-crate','Wheat crate','building','farm',71);
add('px-seeds','Seed bag','item','farm',9);add('px-egg','Egg','item','farm',125);add('px-milk','Milk jar','item','farm',123);add('px-apple-tree','Apple tree','decor','farm nature',78);add('px-stone','Stone pile','obstacle','nature',89);add('px-hoe','Garden hoe','weapon','farm',87);add('px-barn-door','Barn gate','building','farm',126);
add('px-fir','Forest fir','decor','nature',27);add('px-trough','Water trough','furniture','farm',[110,111],{join:true});

pack('pixel-battle','pixel','2d/Tiny Battle/Tiles',2);
floor('px-grassland','Grassland','nature military',[0,0,0,1]);floor('px-water','Open water','ocean nature',[37]);floor('px-asphalt','Asphalt','city military',[145]);
add('px-apartments','Apartments','building','city',26);add('px-town-hall','Town hall','building','city',45);add('px-factory','Factory','building','industrial city',65);add('px-offices','Offices','building','city',46);add('px-radar','Radar station','building','military scifi',66);
add('px-silo','Rocket silo','building','military scifi',68);add('px-oil-rig','Oil derrick','building','industrial city',49);add('px-fuel-depot','Harbour office','building','ocean city',51);add('px-headquarters','Headquarters','building','city military',81);
add('px-truck','Supply truck','enemy','military city',131);add('px-scout-car','Scout car','enemy','military',149);add('px-light-tank','Light tank','enemy','military',134);add('px-heavy-tank','Heavy tank','enemy','military',152);add('px-artillery','Artillery','enemy','military',171);
add('px-jet','Jet','enemy','military sky',154,{faces:'right'});add('px-mech','Battle mech','enemy','military scifi',155);add('px-chopper','Helicopter','enemy','military',138);add('px-cargo-ship','Cargo ship','enemy','ocean',157);add('px-warship','Warship','enemy','ocean military',140);add('px-submarine','Submarine','enemy','ocean military',177);
add('px-soldier','Soldier','hero','military',124);add('px-commando','Commando','hero','military',161);add('px-rifleman','Rifleman','enemy','military',142);add('px-trooper','Gold trooper','enemy','military',178);
add('px-flag-blue','Blue flag','structure','military arcade',[52,53]);add('px-jerrycan','Fuel can','item','military industrial',191);add('px-ammo','Ammo box','item','military',190);add('px-padlock','Padlock','icon','arcade',192);add('px-heart-small','Little heart','icon','arcade',194);add('px-hand','Pointer hand','icon','arcade',195);

pack('pixel-sky','pixel','2d/Pixel Shmup/Tiles',2);
floor('px-island','Island grass','nature military',[50]);floor('px-canyon','Canyon floor','desert military',[56,57]);
add('px-bullet','Yellow bullet','shot','military arcade',0);add('px-bullet-twin','Twin bullets','shot','military',1);add('px-bullet-white','Tracer round','shot','military',2);add('px-shell','Cannon shell','shot','military',3);
add('px-missile','Red missile','shot','military',18);add('px-medkit','Medkit','power','military',24);add('px-power-cell','Power cell','power','military scifi',25);add('px-shield-badge','Shield badge','power','military scifi',26);add('px-ammo-twin','Twin ammo','power','military',13);add('px-ammo-triple','Triple ammo','power','military',15);
add('px-turret','Field turret','enemy','military',16);add('px-tank-top','Recon tank','enemy','military',28);add('px-tent-red','Red tent','building','military nature',72);add('px-tent-blue','Blue tent','building','military nature',78);
add('px-blast','Pixel blast','fx','arcade military',[4,5,6,7,8],{once:true});
ctx.prefix='ship_';ctx.dir='2d/Pixel Shmup/Ships';
add('px-fighter-blue','Blue fighter','hero','military sky',0);add('px-fighter-red','Red fighter','hero','military sky',1);add('px-bomber','Green bomber','hero','military sky',2);add('px-fighter-gold','Gold fighter','hero','military sky',3);
add('px-scout-plane','Scout plane','enemy','military sky',16);add('px-glider','Grey glider','enemy','military sky',17);add('px-dart-plane','Dart plane','enemy','military sky',10);add('px-biplane','Biplane','enemy','military sky',9);add('px-raider','Grey raider','enemy','military sky',13);add('px-ace','Gold ace','enemy','military sky',7);

pack('pixel-desert','pixel','2d/Desert Shooter Pack/Players/Tiles',32/18);
add('px-fox','Fox gunner','hero','desert',{idle:0,walk:[0,1],jump:2,die:3});add('px-bear','Bear gunner','hero','desert nature',{idle:4,walk:[4,5],jump:6,die:7});add('px-mouse','Mouse gunner','hero','desert',{idle:8,walk:[8,9],jump:10,die:11});add('px-rabbit','Rabbit gunner','hero','desert',{idle:12,walk:[12,13],jump:14,die:15});
ctx.dir='2d/Desert Shooter Pack/Enemies/Tiles';
add('px-scorpion','Scorpion','enemy','desert horror',{idle:0,walk:[0,1],attack:2,die:3});add('px-moth','Dust moth','enemy','desert horror',{idle:[4,5,6,5],die:7});add('px-beetle','Gold beetle','enemy','desert',{idle:8,walk:[8,9],attack:10,die:11});add('px-desert-beast','Desert beast','boss','desert horror',{idle:12,walk:[12,13],attack:14,die:15},{scale:2});
ctx.dir='2d/Desert Shooter Pack/Weapons/Tiles';
add('px-pistol','Pistol','weapon','desert military',0);add('px-smg','Submachine gun','weapon','desert military',2);add('px-sniper','Sniper rifle','weapon','desert military',3);add('px-rifle','Assault rifle','weapon','desert military',5);add('px-shotgun','Shotgun','weapon','desert military',7);add('px-laser-gun','Laser blaster','weapon','scifi desert',13);add('px-crosshair','Crosshair','icon','military arcade',25);

// ---------------------------------------------------------------- Cartoon: platform worlds
const NP='2d/New Platformer Pack/Sprites';
pack('toon-terrain','cartoon',NP+'/Tiles/Double',.25);
for(const [k,n,t] of [['grass','Grassland','nature fantasy'],['dirt','Dirt','nature industrial'],['sand','Sandy beach','desert nature'],['snow','Snowfield','ice nature'],['stone','Stone','fantasy industrial horror'],['purple','Mushroom land','fantasy horror']]){
 const p='terrain_'+k+'_';terrain('ct-'+k,n,t,blob(p+'block',p+'horizontal_left',p+'horizontal_middle',p+'horizontal_right',p+'vertical_top',p+'vertical_middle',p+'vertical_bottom',p+'block_top_left',p+'block_top',p+'block_top_right',p+'block_left',p+'block_center',p+'block_right',p+'block_bottom_left',p+'block_bottom',p+'block_bottom_right'));
 if(k!=='dirt')add('ct-ledge-'+k,n+' ledge','structure',t,[p+'cloud_left',p+'cloud_middle',p+'cloud_right'],{join:true});
}
ctx.group='toon-platform';
for(const [id,name,themes,f] of [['block-red','Red block','arcade','block_red'],['block-blue','Blue block','arcade','block_blue'],['block-green','Green block','arcade','block_green'],['block-yellow','Yellow block','arcade','block_yellow'],['plank','Plank crate','industrial nature','block_plank'],['planks','Boarded crate','industrial nature','block_planks'],['bricks','Brick block','fantasy industrial','bricks_brown'],['bricks-grey','Stone bricks','fantasy industrial','bricks_grey'],['weight','Heavy weight','industrial','weight'],['rock','Boulder','nature','rock']])add('ct-'+id,name,'obstacle',themes,f);
add('ct-mystery','Mystery box','obstacle','arcade fantasy',{idle:'block_exclamation_active',used:'block_empty'});add('ct-coin-box','Coin box','obstacle','arcade',{idle:'block_coin_active',used:'block_empty'});add('ct-danger-box','Danger box','trap','industrial',{idle:'block_strong_danger_active',used:'block_strong_empty'});add('ct-spike-block','Spike block','trap','industrial','block_spikes');
add('ct-bridge','Wooden bridge','structure','nature','bridge');add('ct-logs','Log bridge','structure','nature','bridge_logs');add('ct-conveyor','Conveyor','structure','industrial','conveyor');
add('ct-bomb','Bomb','weapon','arcade industrial',{idle:'bomb',active:'bomb_active'});add('ct-fireball','Fireball','shot','fantasy','fireball');
add('ct-coin','Gold coin','item','arcade fantasy',['coin_gold','coin_gold','coin_gold_side']);add('ct-coin-silver','Silver coin','item','arcade',['coin_silver','coin_silver','coin_silver_side']);add('ct-coin-bronze','Bronze coin','item','arcade',['coin_bronze','coin_bronze','coin_bronze_side']);
for(const k of ['blue','green','red','yellow']){const K=k[0].toUpperCase()+k.slice(1);add('ct-gem-'+k,K+' gem','item','fantasy arcade','gem_'+k);add('ct-key-'+k,K+' key','item','fantasy arcade','key_'+k);add('ct-lock-'+k,K+' lock','obstacle','fantasy arcade','lock_'+k);add('ct-switch-'+k,K+' switch','structure','arcade industrial',{idle:'switch_'+k,active:'switch_'+k+'_pressed'});add('ct-flag-'+k,K+' flag','structure','arcade',{idle:['flag_'+k+'_a','flag_'+k+'_b'],off:'flag_off'});}
add('ct-heart','Heart','power','arcade','heart');add('ct-star','Star','power','arcade','star');
add('ct-ladder','Ladder','structure','nature','ladder_middle');add('ct-lever','Lever','structure','industrial',{idle:'lever_left',active:'lever_right'});add('ct-chain','Chain','decor','industrial','chain');add('ct-rope','Rope','decor','nature','rope');
add('ct-lava','Lava','trap','industrial horror','lava_top',{liquid:NP+'/Tiles/Double/lava.png'});add('ct-water','Water','trap','nature ocean','water_top',{liquid:NP+'/Tiles/Double/water.png'});
add('ct-spikes','Spikes','trap','industrial fantasy','spikes');add('ct-saw','Saw blade','trap','industrial','saw');add('ct-spring','Spring','structure','arcade',{idle:'spring',active:'spring_out'});
add('ct-door','Door','structure','fantasy',{idle:'door_closed',open:'door_open'});add('ct-door-top','Door arch','structure','fantasy',{idle:'door_closed_top',open:'door_open_top'});add('ct-window','Window','structure','fantasy','window');
add('ct-torch','Torch','decor','fantasy horror',['torch_on_a','torch_on_b']);add('ct-sign','Sign','decor','nature','sign');add('ct-sign-exit','Exit sign','decor','nature','sign_exit');add('ct-sign-arrow','Arrow sign','decor','nature','sign_right');
add('ct-bush','Bush','decor','nature','bush');add('ct-cactus','Cactus','decor','desert','cactus');add('ct-grass-tuft','Grass tuft','decor','nature','grass');add('ct-grass-purple','Purple grass','decor','fantasy horror','grass_purple');add('ct-fence','Fence','decor','nature','fence');add('ct-fence-broken','Broken fence','decor','nature horror','fence_broken');
add('ct-mushroom-red','Red mushroom','decor','fantasy','mushroom_red');add('ct-mushroom-brown','Brown mushroom','decor','nature','mushroom_brown');add('ct-snowdrift','Snowdrift','decor','ice','snow');add('ct-hill','Smiling hill','decor','nature','hill_top_smile');
// Characters
ctx.dir=NP+'/Characters/Double';ctx.group='toon-heroes';
for(const [k,n] of [['beige','Biscuit'],['green','Gumdrop'],['pink','Peaches'],['purple','Plum'],['yellow','Zesty']])add('ct-alien-'+k,n+' the alien','hero','scifi arcade nature',{idle:'character_'+k+'_idle',walk:['character_'+k+'_walk_a','character_'+k+'_walk_b'],jump:'character_'+k+'_jump',hurt:'character_'+k+'_hit',slide:'character_'+k+'_duck',climb:['character_'+k+'_climb_a','character_'+k+'_climb_b'],win:'character_'+k+'_front'},{h:50});
ctx.group='toon-people';
for(const [d,k,id,n,t] of [['Female adventurer','femaleAdventurer','ct-explorer-ada','Ada the explorer','nature fantasy desert'],['Male adventurer','maleAdventurer','ct-explorer-finn','Finn the explorer','nature fantasy desert'],['Female person','femalePerson','ct-maya','Maya','city'],['Male person','malePerson','ct-leo','Leo','city'],['Robot','robot','ct-robo','Robo','scifi industrial'],['Zombie','zombie','ct-zombie','Zombie','horror']]){
 const p='2d/Toon Characters/'+d+'/Poses HD/character_'+k+'_';
 add(id,n,id==='ct-zombie'?'enemy':'hero',t,{idle:p+'idle',walk:[0,1,2,3,4,5,6,7].map(i=>p+'walk'+i),run:[0,1,2,1].map(i=>p+'run'+i),jump:p+'jump',fall:p+'fall',slide:p+'slide',hurt:p+'hurt',attack:[p+'attack0',p+'attack1',p+'attack2'],win:[p+'cheer0',p+'cheer1'],climb:[p+'climb0',p+'climb1']},{h:54});
}
for(const [k,id,n,t] of [['Soldier','ct-soldier','Sergeant Sam','military'],['Player','ct-rusty','Rusty','city'],['Female','ct-scout','Scout Juno','city nature']]){const p='2d/Platformer Characters 1/'+k+'/Poses/'+k.toLowerCase()+'_';add(id,n,'hero',t,{idle:p+'idle',walk:[p+'walk1',p+'walk2'],jump:p+'jump',fall:p+'fall',slide:p+'slide',hurt:p+'hurt',attack:[p+'action1',p+'action2'],win:[p+'cheer1',p+'cheer2'],climb:[p+'climb1',p+'climb2']},{h:52});}
// Monsters
ctx.dir=NP+'/Enemies/Double';ctx.group='toon-monsters';
add('ct-barnacle','Barnacle','enemy','ocean nature',{idle:'barnacle_attack_rest',attack:['barnacle_attack_a','barnacle_attack_b']});add('ct-bee','Bee','enemy','nature',{idle:['bee_a','bee_b'],die:'bee_rest'});add('ct-stomper','Stone stomper','enemy','industrial fantasy',{idle:'block_idle',attack:'block_fall',walk:['block_idle','block_rest']});
add('ct-fish-blue','Blue fish','enemy','ocean',['fish_blue_swim_a','fish_blue_swim_b']);add('ct-fish-yellow','Yellow fish','enemy','ocean',['fish_yellow_swim_a','fish_yellow_swim_b']);add('ct-piranha','Piranha','enemy','ocean nature',['fish_purple_up','fish_purple_down']);
add('ct-fly','Fly','enemy','nature horror',{idle:['fly_a','fly_b'],die:'fly_rest'});add('ct-frog','Frog','enemy','nature',{idle:'frog_idle',jump:'frog_jump',walk:['frog_idle','frog_jump'],die:'frog_rest'});add('ct-ladybug','Ladybug','enemy','nature',{idle:'ladybug_rest',walk:['ladybug_walk_a','ladybug_walk_b'],jump:'ladybug_fly'});
add('ct-mouse','Mouse','enemy','nature city',{idle:'mouse_rest',walk:['mouse_walk_a','mouse_walk_b']});add('ct-saw-face','Grinning saw','enemy','industrial',['saw_a','saw_b']);add('ct-slime-block','Block slime','enemy','fantasy arcade',{idle:'slime_block_rest',walk:['slime_block_walk_a','slime_block_walk_b'],jump:'slime_block_jump'});
add('ct-slime-fire','Fire slime','enemy','fantasy horror',{idle:'slime_fire_rest',walk:['slime_fire_walk_a','slime_fire_walk_b'],die:'slime_fire_flat'});add('ct-slime','Slime','enemy','fantasy nature',{idle:'slime_normal_rest',walk:['slime_normal_walk_a','slime_normal_walk_b'],die:'slime_normal_flat'});add('ct-slime-spike','Spiky slime','enemy','fantasy horror',{idle:'slime_spike_rest',walk:['slime_spike_walk_a','slime_spike_walk_b'],die:'slime_spike_flat'});
add('ct-snail','Snail','enemy','nature',{idle:'snail_rest',walk:['snail_walk_a','snail_walk_b'],die:'snail_shell'});add('ct-worm','Worm','enemy','nature',{idle:'worm_normal_rest',walk:['worm_normal_move_a','worm_normal_move_b']});add('ct-worm-ring','Ringed worm','enemy','nature horror',{idle:'worm_ring_rest',walk:['worm_ring_move_a','worm_ring_move_b']});
ctx.dir='2d/Platformer Assets Extra Animations & Enemies/Enemy sprites';ctx.u=.42;
add('ct-bat','Cave bat','enemy','horror fantasy',{idle:['bat','bat_fly'],die:'bat_dead'});add('ct-ghost','Ghost','enemy','horror',{idle:'ghost_normal',attack:'ghost',die:'ghost_dead'});add('ct-turf-block','Turf block','enemy','nature',{idle:'grassBlock',jump:'grassBlock_jump',walk:['grassBlock','grassBlock_jump'],die:'grassBlock_dead'});
add('ct-snake','Snake','enemy','nature desert',{idle:'snake',walk:['snake','snake_walk'],die:'snake_dead'});add('ct-lava-worm','Lava worm','enemy','horror industrial',{idle:['snakeLava','snakeLava_ani'],die:'snakeLava_dead'});add('ct-slime-worm','Slime worm','enemy','horror fantasy',{idle:['snakeSlime','snakeSlime_ani'],die:'snakeSlime_dead'});
add('ct-spider','Spider','enemy','horror',{idle:'spider',walk:['spider_walk1','spider_walk2'],die:'spider_dead'});add('ct-spinner','Spinner','enemy','industrial',{idle:['spinner','spinner_spin'],die:'spinner_dead'});
ctx.dir='2d/Jumper Pack/Enemies';ctx.u=.36;
add('ct-propeller-man','Propeller pest','enemy','sky arcade',['flyMan_fly','flyMan_still_fly']);add('ct-spike-ball','Spike ball','trap','arcade industrial',['spikeBall1','spikeBall_2']);add('ct-spike-man','Spike walker','enemy','arcade horror',{idle:'spikeMan_stand',walk:['spikeMan_walk1','spikeMan_walk2'],jump:'spikeMan_jump'});add('ct-wing-man','Winged menace','enemy','sky horror',['wingMan1','wingMan2','wingMan3','wingMan4','wingMan5','wingMan4','wingMan3','wingMan2']);add('ct-angry-sun','Angry sun','enemy','sky desert',['sun1','sun2']);add('ct-storm-cloud','Storm cloud','enemy','sky','cloud');
ctx.dir='2d/Robot Pack/Side view';ctx.u=.3;
for(const [k,n] of [['blue','Steel tankbot'],['red','Ember tankbot']])add('ct-tankbot-'+k,n,'enemy','industrial scifi',{idle:'robot_'+k+'Drive1',walk:['robot_'+k+'Drive1','robot_'+k+'Drive2'],hurt:'robot_'+k+'Hurt',jump:'robot_'+k+'Jump'});

// Cartoon extras: items, food, plants
pack('toon-props','cartoon','2d/Jumper Pack/Items',.34);
add('ct-jetpack','Jetpack','power','sky scifi','jetpack_item');add('ct-carrot','Carrot','item','farm nature','carrot');add('ct-carrot-gold','Golden carrot','item','farm fantasy','carrot_gold');add('ct-bubble-power','Bubble shield','power','arcade','powerup_bubble');add('ct-bunny-power','Bunny hop','power','arcade','powerup_bunny');add('ct-wings-power','Wings','power','sky arcade','powerup_wings');add('ct-portal','Portal ring','structure','scifi arcade','portal_orange');
pack('toon-candy','cartoon','2d/Platformer Assets Candy',32/70);
const simple=k=>blob(k,k+'Left',k+'Mid',k+'Right',k,k+'Center',k+'Center_rounded',k+'Left',k+'Mid',k+'Right',k+'Center',k+'Center',k+'Center',k+'Center',k+'Center',k+'Center');
terrain('ct-cake','Cake ground','candy',simple('cake'));terrain('ct-choco','Chocolate ground','candy',simple('choco'));
ctx.u=.42;
for(const [id,n,c,f] of [['candy-red','Red gumdrop','item','candyRed'],['candy-blue','Blue gumdrop','item','candyBlue'],['cherry','Cherry','item','cherry'],['cookie','Cream cookie','item','cookieChoco'],['lolly-green','Lime lollipop','decor','lollipopFruitGreen'],['lolly-red','Swirl lollipop','decor','lollipopRed'],['waffle','Waffle','item','waffleChoco'],['cane','Candy cane','decor','canePinkTop']])add('ct-'+id,n,c,'candy',f);
pack('toon-ice','cartoon','2d/Platformer Assets Ice',32/70);
terrain('ct-tundra','Frozen tundra','ice',simple('tundra'));
add('ct-ice-block','Ice block','obstacle','ice','iceBlock');add('ct-icicles','Icicles','trap','ice','spikesTop');add('ct-ice-spikes','Ice spikes','trap','ice','spikesBottom');add('ct-igloo-door','Igloo door','structure','ice','iglooDoor');add('ct-snowball','Snowball','obstacle','ice','snowBallBig');add('ct-frozen-tree','Frozen tree','decor','ice','deadTree');add('ct-ice-plant','Ice crystals','decor','ice','plant');
// Scenery
pack('toon-scenery','cartoon','2d/Background Elements Remastered',.42);
for(const [id,n,c,t,f] of [['oak','Round tree','decor','nature','treeSmall_green3'],['oak-orange','Autumn tree','decor','nature farm','treeSmall_orange3'],['poplar','Tall poplar','decor','nature','treeLong'],['pine','Pine tree','decor','nature','treePine'],['pine-snow','Snowy pine','decor','ice nature','treePineSnow'],['palm','Palm tree','decor','desert ocean','treePalm'],['dead-tree','Dead tree','decor','horror','treeDead'],['cactus-tall','Tall cactus','decor','desert','cactus1'],['shrub','Spiky shrub','decor','nature','bush2'],['shrub-orange','Autumn shrub','decor','nature','bushOrange1'],['cloud','Fluffy cloud','decor','sky nature','cloud2'],['sun','Sun','decor','sky desert','sun'],['moon','Crescent moon','decor','horror sky','moon'],['castle','Small castle','building','fantasy','castleSmall'],['castle-red','Royal castle','building','fantasy','castleSmallAlt'],['cottage','Green cottage','building','fantasy nature','house1'],['cottage-red','Red cottage','building','fantasy nature','houseAlt1'],['farmhouse','Farmhouse','building','farm nature','houseSmallAlt2'],['tower','Watchtower','building','fantasy','tower'],['tower-red','Royal tower','building','fantasy','towerAlt'],['pyramid','Pyramid','building','desert','pyramid'],['temple','Jungle temple','building','desert nature','pyramidMayan'],['iron-gate','Iron fence','decor','horror city','fenceIron']])add('ct-'+id,n,c,t,f);
// Space
pack('toon-space','cartoon','2d/Space Shooter Remastered',.5);
for(const [s,n] of [['1_blue','Comet'],['2_green','Viper'],['3_orange','Falcon'],['1_red','Ember']])add('ct-ship-'+n.toLowerCase(),n+' starship','hero','scifi','playerShip'+s);
const SS='2d/Space Shooter Remastered/';
for(const [c,k,n] of [['Black',1,'Shadow fighter'],['Blue',2,'Frost fighter'],['Green',3,'Toxic fighter'],['Red',4,'Ember brute'],['Black',5,'Night stinger'],['Blue',1,'Ice raider'],['Green',5,'Acid stinger'],['Red',3,'Flare fighter']])add('ct-'+n.toLowerCase().replace(' ','-'),n,'enemy','scifi',SS+'Enemies/enemy'+c+k,{faces:'down'});
for(const [k,n] of [['Red','Red saucer'],['Green','Green saucer'],['Blue','Blue saucer']])add('ct-ufo-'+k.toLowerCase(),n,'enemy','scifi','ufo'+k);
add('ct-meteor','Big meteor','obstacle','scifi',SS+'Meteors/meteorBrown_big1');add('ct-meteor-grey','Grey meteor','obstacle','scifi',SS+'Meteors/meteorGrey_big3');add('ct-meteor-small','Small meteor','obstacle','scifi',SS+'Meteors/meteorBrown_med1');
add('ct-laser-blue','Blue laser','shot','scifi',SS+'Lasers/laserBlue01');add('ct-laser-red','Red laser','shot','scifi',SS+'Lasers/laserRed02');add('ct-laser-green','Green laser','shot','scifi',SS+'Lasers/laserGreen04');add('ct-plasma-blue','Blue plasma','shot','scifi',SS+'Lasers/laserBlue08');add('ct-plasma-red','Red plasma star','shot','scifi',SS+'Lasers/laserRed10');add('ct-plasma-green','Green plasma','shot','scifi',SS+'Lasers/laserGreen16');
add('ct-pill','Repair capsule','power','scifi',SS+'Power-ups/pill_red');add('ct-bolt','Energy bolt','power','scifi arcade',SS+'Power-ups/bolt_gold');add('ct-shield-item','Gold shield','power','scifi fantasy',SS+'Power-ups/shield_gold');add('ct-star-medal','Star medal','item','scifi arcade',SS+'Power-ups/star_gold');
add('ct-power-bolt','Rapid fire','power','scifi',SS+'Power-ups/powerupBlue_bolt');add('ct-power-shield','Shield pickup','power','scifi',SS+'Power-ups/powerupGreen_shield');add('ct-power-star','Star power','power','scifi',SS+'Power-ups/powerupYellow_star');
add('ct-shield-bubble','Shield bubble','fx','scifi',[SS+'Effects/shield1',SS+'Effects/shield2',SS+'Effects/shield3']);add('ct-engine-flame','Engine flame','particle','scifi',[SS+'Effects/fire16',SS+'Effects/fire17']);
const SE='2d/Space Shooter Extension/Sprites/';
for(const [i,n] of [[1,'Crimson wing'],[3,'Crimson talon'],[7,'Crimson cross'],[9,'Crimson crab']])add('ct-'+n.toLowerCase().replace(' ','-'),n,i===3?'hero':'enemy','scifi',SE+'Ships/spaceShips_00'+i,{faces:i===3?'up':'down'});
add('ct-space-station','Space station','boss','scifi',SE+'Station/spaceStation_021',{scale:1.5});add('ct-satellite','Satellite','decor','scifi',SE+'Station/spaceStation_018');add('ct-rocket','Rocket','building','scifi',SE+'Rockets/spaceRockets_001');
ctx.dir='2d/Alien UFO Pack';ctx.u=.36;
for(const [k,n] of [['Beige','Dusty'],['Blue','Squid'],['Green','Slimey'],['Pink','Bubblegum'],['Yellow','Sunny']])add('ct-saucer-'+k.toLowerCase(),n+' saucer',k==='Pink'||k==='Blue'?'enemy':'hero','scifi','ship'+k+'_manned');
pack('toon-planets','cartoon','2d/Planets/Planets',.1,{store:200});
for(const [i,n] of [[0,'Cratered planet'],[2,'Ringed world'],[4,'Ocean planet'],[6,'Lava planet'],[9,'Frozen planet']])add('ct-planet-'+i,n,'decor','scifi','planet0'+i);
// Tower defence and tanks
pack('toon-defense','cartoon','2d/Tower Defense/Retina',.25);
const T=n=>'towerDefense_tile'+String(n).padStart(3,'0');
floor('ct-field','Field','nature military',[T(24),T(157),T(24)]);floor('ct-dirt-floor','Packed dirt','nature desert',[T(158)]);floor('ct-slate','Slate floor','industrial military',[T(159)]);floor('ct-dunes','Dunes','desert',[T(160)]);
for(const [id,n,c,t,i] of [['bush-top','Big bush','decor','nature military',130],['bush-top-small','Little bush','decor','nature',131],['leaf','Broad leaf','decor','nature',132],['tree-top','Round treetop','decor','nature',133],['star-plant','Star plant','decor','nature fantasy',134],['rock-top','Grey rock','obstacle','nature military',135],['rocks-top','Boulders','obstacle','nature military',136],['build-pad','Build pad','structure','military',180],['tower-base','Round tower base','structure','military',181],['base-diamond','Diamond base','structure','military',183]])add('ct-'+id,n,c,t,T(i));
for(const [id,n,i] of [['tower-cannon','Twin cannon',203],['tower-flak','Flak launcher',204],['tower-missile','Twin missile pod',205],['tower-rocket','Rocket launcher',206],['tower-mortar','Mortar',226]])add('ct-'+id,n,'weapon','military industrial',T(i),{faces:'up'});
add('ct-tower-gun','Machine gun','weapon','military industrial',T(249),{faces:'up'});add('ct-tower-heavy','Heavy cannon','weapon','military industrial',T(250),{faces:'up'});
for(const [id,n,i] of [['trooper-green','Green trooper',245],['trooper-robot','Robot trooper',246],['trooper-brown','Scout trooper',247],['trooper-grey','Armoured trooper',248]])add('ct-'+id,n,'enemy','military',T(i),{faces:'right',u:.36});
add('ct-plane-green','Green bomber','enemy','military sky',T(270),{faces:'right'});add('ct-plane-grey','Grey fighter','enemy','military sky',T(271),{faces:'right'});add('ct-missile','Missile','shot','military',T(252));add('ct-missile-small','Small missile','shot','military',T(251));add('ct-shot-orange','Cannonball','shot','military',T(274));add('ct-shot-yellow','Glow shot','shot','military arcade',T(272));add('ct-flame','Flame','particle','fantasy military',[T(295),T(296),T(298)]);
pack('toon-tanks','cartoon','2d/Topdown Tanks Remastered',.72);
for(const [k,n] of [['blue','Blue tank'],['red','Red tank'],['green','Green tank'],['sand','Desert tank'],['dark','Stealth tank']])add('ct-tank-'+k,n,k==='blue'||k==='sand'?'hero':'enemy','military','tank_'+k,{faces:'down'});
add('ct-tank-huge','Mega tank','boss','military','tank_huge',{scale:1.6,faces:'down'});add('ct-tank-crimson','Crimson crusher','boss','military','tank_bigRed',{scale:1.6,faces:'down'});
add('ct-barricade','Barricade','obstacle','military','barricadeWood');add('ct-barricade-steel','Steel barricade','obstacle','military industrial','barricadeMetal');add('ct-sandbags','Sandbags','obstacle','military desert','sandbagBeige');add('ct-crate-wood','Wood crate','obstacle','military industrial','crateWood');add('ct-crate-metal','Metal crate','obstacle','industrial','crateMetal');add('ct-barrel-red','Red barrel','obstacle','industrial military','barrelRed_top');add('ct-barrel-toxic','Toxic barrel','trap','industrial horror','barrelGreen_top');add('ct-oil','Oil spill','trap','industrial','oilSpill_large');
add('ct-bullet-red','Red bullet','shot','military','bulletRed1_outline');add('ct-bullet-blue','Blue bullet','shot','military','bulletBlue1_outline');add('ct-bullet-sand','Brass bullet','shot','military','bulletSand2_outline');add('ct-explosion','Explosion','fx','military arcade',['explosion1','explosion2','explosion3','explosion4','explosion5'],{once:true});add('ct-smoke-burst','Smoke burst','fx','military',['explosionSmoke1','explosionSmoke2','explosionSmoke3','explosionSmoke4','explosionSmoke5'],{once:true});
for(const [d,k,id,n,c,t] of [['Man Blue','manBlue','ct-agent','Agent Blue','hero','city military'],['Woman Green','womanGreen','ct-medic','Medic Moss','hero','city military'],['Survivor 1','survivor1','ct-survivor','Survivor','hero','horror city'],['Robot 1','robot1','ct-guard-bot','Guard bot','enemy','scifi industrial'],['Zombie 1','zoimbie1','ct-zombie-top','Shambler','enemy','horror'],['Hitman 1','hitman1','ct-hitman','Hitman','enemy','city']])add(id,n,c,t,'2d/Topdown Shooter/'+d+'/'+k+(c==='hero'?'_gun':'_hold'),{faces:'right',u:.78});
// Medieval and sci-fi settlements
pack('toon-town','cartoon','2d/RTS Medieval/Retina/Structure',.5,{pre:'medievalStructure_'});
for(const [i,n,t] of [['01','Lodge','nature'],['02','Castle gate','fantasy'],['03','Workshop','fantasy industrial'],['04','Chapel','fantasy'],['05','Keep','fantasy'],['06','Fortress','fantasy'],['07','Market counter','fantasy'],['09','Great inn','fantasy'],['16','Open barn','fantasy farm'],['17','Village house','fantasy'],['19','Golden hall','fantasy'],['20','Bakery','fantasy farm'],['21','Stable','fantasy farm'],['22','Striped stall','fantasy farm'],['23','Burrow house','fantasy nature']])add('ct-town-'+i,n,'building',t,i);
ctx.dir='2d/RTS Sci-fi/Retina/Structure';ctx.pre='scifiStructure_';
for(const [i,n] of [['01','Command centre'],['02','Hangar'],['03','Power plant'],['04','Reactor'],['05','Assembly plant'],['06','Research lab'],['07','Observatory'],['08','Solar array'],['09','Refinery stack'],['11','Cargo depot'],['12','Bio dome'],['13','Radar tower'],['14','Pump tower'],['15','Turret hub'],['16','Missile hub']])add('ct-base-'+i,n,'building','scifi industrial',i);
ctx.dir='2d/RTS Medieval/Retina/Unit';ctx.pre='medievalUnit_';ctx.u=.72;
for(const [i,n,c] of [['01','Blue mage','hero'],['03','Blue guard','hero'],['04','Blue king','hero'],['07','Red mage','enemy'],['08','Red guard','enemy'],['10','Red king','enemy'],['13','Green druid','enemy'],['21','Grey guard','enemy']])add('ct-unit-'+i,n,c,'fantasy',i);
ctx.dir='2d/RTS Sci-fi/Retina/Unit';ctx.pre='scifiUnit_';ctx.u=.6;
for(const [i,n] of [['07','Cargo hauler'],['09','Mobile cannon'],['11','Loader'],['18','Orange buggy'],['32','Crane truck'],['40','Grey marine']])add('ct-vehicle-'+i,n,'enemy','scifi industrial',i);
ctx.dir='2d/RTS Sci-fi/Retina/Environment';ctx.pre='scifiEnvironment_';ctx.u=.5;
for(const [i,n] of [['02','Ore cluster'],['08','Crystal ore'],['10','Alien cactus'],['12','Violet poplar'],['14','Violet tree'],['20','Red boulders']])add('ct-alien-'+i,n,'decor','scifi',i);
// Furniture and tools
pack('toon-things','cartoon','2d/Generic Items/Colored',.22,{pre:'genericItem_color_'});
for(const [i,n,c,t] of [['021','Pickaxe','weapon','industrial fantasy'],['020','Hatchet','weapon','nature'],['023','Sledgehammer','weapon','industrial'],['008','Pipe wrench','weapon','industrial'],['022','Spade','weapon','farm'],['010','Hammer','weapon','industrial'],['016','Handsaw','weapon','industrial'],['031','Paint palette','item','city'],['033','Red book','item','fantasy city'],['051','Old computer','furniture','city scifi'],['053','Monitor','furniture','city scifi'],['050','Laptop','furniture','city'],['068','Cassette','item','arcade'],['075','Circuit board','item','scifi industrial'],['080','Arcade joystick','item','arcade'],['081','Retro gamepad','item','arcade'],['087','Hourglass','item','fantasy'],['102','First aid kit','power','city military'],['105','Blue potion','power','fantasy scifi'],['108','Green flask','power','scifi fantasy'],['107','Beaker','item','scifi'],['118','Glass of water','item','city'],['125','Teapot','furniture','city'],['137','Blender','furniture','city candy'],['139','Coffee maker','furniture','city'],['138','Toaster oven','furniture','city candy'],['141','Suitcase','item','city'],['146','Backpack','item','nature city'],['152','Desk bell','furniture','city'],['155','Silver key','item','city'],['157','Wallet','item','city'],['158','Cash','item','city'],['162','Compass','item','nature ocean'],['100','Bandage','power','city'],['101','Bone','item','horror']])add('ct-thing-'+i,n,c,t,i);
// Gems and puzzle pieces
pack('toon-puzzle','cartoon','2d/Puzzle Pack 2',.5);
for(const [K,s,n] of [['Blue',28,'diamond'],['Red',36,'heart'],['Green',30,'octagon'],['Yellow',33,'star'],['Pink',35,'orb'],['Orange',31,'triangle'],['Black',25,'square'],['Grey',34,'crystal']])add('ct-piece-'+K.toLowerCase(),K+' '+n,'item','arcade abstract','2d/Puzzle Pack 2/Tiles '+K.toLowerCase()+'/tile'+K+'_'+s,{h:32});
add('ct-token-gold','Gold dollar','item','city arcade','2d/Puzzle Pack 2/Coins/coin_11',{h:24});add('ct-token-silver','Silver dollar','item','city arcade','2d/Puzzle Pack 2/Coins/coin_13',{h:24});
for(const [k,n] of [['Blue','Blue ball'],['Yellow','Yellow ball'],['Black','Black ball']])add('ct-ball-'+k.toLowerCase(),n,'item','arcade abstract','2d/Puzzle Pack 2/Balls/'+k+'/ball'+k+'_02',{h:26});
for(const [i,n,t] of [['02','Warehouse crate','industrial'],['03','Red crate','industrial arcade'],['04','Blue crate','industrial arcade'],['05','Green crate','industrial arcade']])add('ct-push-'+i,n,'obstacle',t,'2d/Sokoban Pack/Retina/Crates/crate_'+i,{h:32});
// Effects
pack('fx','any','2d/Particle Pack/PNG (Transparent)',.11,{store:96,white:true});
for(const [id,n,c,f] of [['spark','Spark','particle','spark_04'],['star','Star glint','particle','star_06'],['sparkle','Sparkle','particle','star_01'],['smoke','Smoke puff','particle','smoke_07'],['smoke-ring','Smoke ring','particle','smoke_10'],['dirt','Dirt spray','particle','dirt_02'],['glow','Soft glow','particle','circle_05'],['ring','Energy ring','fx','circle_03'],['magic','Magic burst','fx','magic_05'],['magic-cross','Magic cross','fx','magic_03'],['slash','Slash','fx','slash_03'],['twirl','Twirl','fx','twirl_02'],['muzzle','Muzzle flash','fx','muzzle_02'],['scorch','Scorch','fx','scorch_03'],['lightning','Lightning','fx','spark_05'],['heart','Heart puff','particle','symbol_01'],['flame','Flame wisp','particle','flame_05'],['light','Light halo','fx','light_02'],['trace','Trail streak','particle','trace_06'],['scratch','Claw marks','fx','scratch_01']])add('fx-'+id,n,c,'arcade',f);

// ---------------------------------------------------------------- Interface pieces (nine-slice frames)
export const nine=[];
const N=(id,name,cat,style,src,inset,group,opts={})=>nine.push({id,name,cat,style,src:src+'.png',inset,group,themes:['arcade'],...opts});
for(const K of ['Blue','Green','Red','Yellow','Grey'])N('ui-btn-'+K.toLowerCase(),K+' button','button','cartoon','ui/UI Pack/'+K+'/button_rectangle_depth_gradient',16,'ui-toon');
const UA='ui/UI Pack - Adventure/';
for(const [k,n,f] of [['wood','Wooden panel','panel_brown'],['wood-dark','Dark wood panel','panel_brown_dark'],['parchment','Torn parchment','panel_brown_damaged'],['ornate','Ornate frame','panel_brown_corners_a'],['stone','Stone panel','panel_grey'],['stone-dark','Dark stone panel','panel_grey_dark'],['bolted','Bolted panel','panel_grey_bolts'],['alarm','Alarm panel','panel_grey_bolts_red'],['blueprint','Blueprint grid','panel_grid_blueprint']])N('ui-panel-'+k,n,'panel','cartoon',UA+f,20,'ui-toon');
N('ui-btn-wood','Wooden button','button','cartoon',UA+'button_brown',[14,12,14,12],'ui-toon');N('ui-btn-stone','Stone button','button','cartoon',UA+'button_grey',[14,12,14,12],'ui-toon');N('ui-btn-crimson','Crimson button','button','cartoon',UA+'button_red',[14,12,14,12],'ui-toon');
N('ui-panel-glass','Glass panel','panel','cartoon','ui/UI Pack - Sci-fi/glassPanel',24,'ui-toon');N('ui-panel-metal','Metal panel','panel','cartoon','ui/UI Pack - Sci-fi/metalPanel',24,'ui-toon');N('ui-panel-metal-blue','Blue metal panel','panel','cartoon','ui/UI Pack - Sci-fi/metalPanel_blue',[24,36,24,24],'ui-toon');
const PA='ui/UI Pack - Pixel Adventure/Tiles/Large tiles/Thin outline/tile_';
for(const [i,id,n] of [[0,'cream','Cream pixel panel'],[1,'oak','Oak pixel panel'],[2,'steel','Steel pixel panel'],[3,'slate','Slate pixel panel'],[17,'royal','Riveted oak panel'],[18,'scroll','Riveted cream panel'],[20,'danger','Red corner panel'],[21,'nature','Green corner panel'],[22,'tech','Blue corner panel']])N('ui-px-'+id,n,'panel','pixel',PA+pad(i),12,'ui-pixel',{pixel:true});
const PS='ui/UI Pack - Pixel Adventure/Tiles/Small tiles/Thin outline/tile_';
for(const [i,id,n] of [[3,'red','Red pixel button'],[26,'grey','Grey pixel button'],[49,'gold','Gold pixel button']])N('ui-px-btn-'+id,n,'button','pixel',PS+pad(i),5,'ui-pixel',{pixel:true});
