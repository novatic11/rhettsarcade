// The tree of levels: names, links, creatures, looks and sounds. Everything a level needs that is not its floor plan (levels.js) or its rules (wild.js).
// The names, numbers and links between levels follow the Backrooms wiki (backrooms-wiki.wikidot.com, CC BY-SA). Plans, tasks and words are our own.
// Base materials: [metres per repeat, average colour for the light bake]. The ids match the drawing code at the end of shaders.js.
export const MAT={wall:[1.4,[.60,.47,.19]],carpet:[1.5,[.36,.28,.135]],tile:[1.2,[.66,.60,.43]],paint:[1.6,[.62,.64,.60]],vinyl:[1.2,[.44,.47,.46]],concrete:[2.4,[.40,.40,.38]],slab:[2.8,[.28,.28,.27]],
 planks:[1.6,[.30,.20,.12]],damask:[1.2,[.34,.10,.09]],space:[2.0,[.06,.05,.12]],brick:[1.2,[.26,.14,.10]],pool:[1.0,[.74,.80,.80]],rock:[3.0,[.20,.18,.16]],hedge:[1.4,[.05,.11,.035]],asphalt:[2.4,[.09,.09,.095]],grass:[1.6,[.08,.13,.04]],siding:[1.6,[.42,.44,.44]],terrazzo:[2.4,[.58,.55,.50]],facade:[3.2,[.30,.30,.31]],wheat:[1.4,[.44,.32,.11]],runner:[1.5,[.26,.06,.05]],plaster:[2.6,[.58,.55,.49]],metal:[1.5,[.34,.37,.38]],paving:[2.4,[.36,.35,.33]],dirt:[2.2,[.20,.14,.09]]};
export const MATID={wall:0,carpet:1,tile:2,paint:4,vinyl:5,concrete:7,slab:8,planks:9,damask:10,space:11,brick:12,pool:13,rock:14,hedge:15,asphalt:16,grass:17,siding:18,terrazzo:19,facade:20,wheat:21,runner:22,plaster:23,metal:24,paving:25,dirt:26};
// zones: up to four kinds of room per level, each [wall, tint, floor, tint, ceiling, tint]. A level uses at most five materials.
// sky: 0 a normal ceiling, 1 night, 2 overcast, 3 black sea, 4 city haze, 5 fog. tall: extra wall height above 2.8 m where there is a sky.
const W=[1,1,1];
export const LEVELS={
 elec:{n:3,size:144,lm:6,name:'The Switch Hall',links:['works','office','rink','doors'],who:['tv'],sky:0,fog:[.020,.028,.034,.030],panel:[3.9,5.0,5.6],probe:[.82,.96,1],exp:2.7,torch:.5,lcol:[.80,.96,1],trim:1,
  zones:[['concrete',[.82,.86,.86],'slab',[.9,.95,1],'concrete',[.7,.72,.75]],['metal',[1,1,1],'slab',[.8,.85,.9],'concrete',[.6,.62,.65]]],snd:{hum:.42,pitch:.5,rumble:.35}},
 office:{n:4,size:144,lm:6,name:'After Hours',links:['elec','hotel','dark','frogs'],who:['duller'],sky:0,fog:[.05,.05,.045,.022],panel:[5.0,5.0,4.5],probe:[1,.97,.88],exp:3.6,torch:.6,lcol:[1,.97,.86],water:[0.1,0.34,0.36],trim:1,
  zones:[['plaster',[.92,.95,.86],'carpet',[.55,.66,.80],'tile',[1,1.05,1.15]],['paint',[.80,.9,.82],'vinyl',W,'tile',[1,1.05,1.15]]],snd:{hum:.14,pitch:.8,rumble:.05}},
 hotel:{n:5,size:144,lm:6,name:'The Red Hotel',links:['office','dark','arcade','wheat'],who:['keeper'],sky:0,fog:[.050,.028,.016,.024],panel:[5,3.6,2.0],probe:[1,.78,.50],exp:4,torch:.55,lcol:[1,.72,.40],water:[.12,.50,.46],trim:1,
  zones:[['damask',[1.25,1.15,1.05],'runner',[1.2,1.1,1],'plaster',[1,.88,.7]],['plaster',[.62,.74,.62],'planks',[1.3,1.15,1],'plaster',[1,.92,.8]],['damask',[.55,.95,1.7],'planks',[1.1,.8,.6],'plaster',[1,.85,.65]],['brick',[.8,.75,.7],'brick',[.55,.5,.48],'plaster',[1,.85,.65]]],snd:{hum:.03,pitch:.6,rumble:.10,wind:.03}},
 dark:{n:6,size:144,lm:6,name:'The Black Rooms',links:['office','hotel','ocean'],who:['wraith'],sky:0,black:1,fog:[.0008,.001,.0012,.05],panel:[0,0,0],probe:[.5,.6,.7],exp:2.7,torch:1.5,lcol:[1,1,1],trim:0,
  zones:[['concrete',[.75,.85,.92],'slab',[.8,.9,1],'concrete',[.5,.55,.6]]],snd:{hum:0,pitch:.5,rumble:.16,waves:.5}},
 ocean:{n:7,size:144,lm:6,name:'The Long Pier',links:['dark','caves','pools'],who:[],sky:3,tall:.4,far:75,fog:[.013,.026,.031,.042],panel:[5,4.4,3.2],probe:[.72,.95,1],exp:2.8,torch:.6,lcol:[1,.72,.38],skyc:[.085,.155,.175],water:[.010,.045,.052],trim:0,
  zones:[['planks',[1,.95,.9],'planks',[1.15,1.05,.95],'planks',[.7,.65,.6]],['plaster',[.7,.78,.75],'planks',[1.2,1.0,.8],'plaster',[.8,.85,.82]]],snd:{hum:0,pitch:.5,rumble:.22,wind:.22,waves:.9}},
 caves:{n:8,size:144,lm:6,name:'The Hollows',links:['ocean','suburb','sewer'],who:['spider'],sky:0,fog:[.010,.012,.014,.034],panel:[0,0,0],probe:[.80,.90,1],exp:5,torch:.6,lcol:[.42,1,.86],water:[0.02,0.22,0.2],trim:0,
  zones:[['rock',[1,1,1],'rock',[.85,.82,.8],'rock',[.7,.7,.72]]],snd:{hum:0,pitch:.5,rumble:.26,wind:.05,drip:1}},
 suburb:{n:9,size:144,lm:6,name:'Dusk Street',links:['caves','wheat','city','air'],who:['hound'],sky:1,tall:.5,far:90,fog:[.012,.016,.030,.018],panel:[5,4,2.6],probe:[.75,.85,1],exp:4.4,torch:.6,lcol:[1,.70,.34],skyc:[.050,.068,.120],water:[0.03,0.11,0.11],trim:0,
  zones:[['siding',[.9,.95,1],'grass',[.9,1,1],'plaster',W],['siding',[.9,.95,1],'asphalt',[1.1,1.1,1.15],'plaster',W],['plaster',[.95,.85,.66],'planks',[1.35,1.1,.9],'plaster',[1,.95,.85]]],snd:{hum:.02,pitch:.5,rumble:.05,wind:.10,crickets:1}},
 wheat:{n:10,size:144,lm:6,name:'The Tall Wheat',links:['hotel','suburb','city','hedge'],who:[],sky:2,tall:0,far:95,fog:[.56,.55,.50,.010],panel:[5,5,4.6],probe:[1,.98,.92],exp:1.25,torch:.4,lcol:[1,.95,.85],skyc:[.95,.94,.90],water:[0.1,0.17,0.12],trim:0,
  zones:[['wheat',[1.05,1,.9],'dirt',[1.2,1.1,1],'planks',W],['planks',[1.5,.62,.45],'dirt',W,'planks',W]],snd:{hum:0,pitch:.5,rumble:0,wind:.26,birds:1}},
 city:{n:11,size:168,lm:6,name:'Haze City',links:['suburb','wheat','mall','sewer','park'],who:['faceling'],sky:4,tall:13,far:110,fog:[.50,.52,.55,.0135],panel:[5,5,4.6],probe:[1,1,1],exp:1.15,torch:.4,lcol:[1,.9,.75],skyc:[.80,.84,.90],water:[0.12,0.21,0.21],trim:0,
  zones:[['facade',W,'paving',[1,1,1],'plaster',W],['facade',W,'asphalt',[1.25,1.25,1.3],'plaster',W],['facade',[1.25,1.05,.85],'paving',[1.05,1,.92],'plaster',W]],snd:{hum:.03,pitch:.4,rumble:.20,wind:.10}},
 frogs:{n:13,size:120,lm:6,name:'The Warm Flat',links:['office','attic','doors'],who:[],sky:0,fog:[.085,.048,.022,.022],panel:[5.4,4.0,2.4],probe:[1,.82,.56],exp:2.1,torch:.5,lcol:[1,.76,.44],trim:1,rest:-1/75,bar:'Awake',
  zones:[['plaster',[1.05,.92,.70],'carpet',[1.0,.72,.55],'plaster',[1,.94,.82]],['plaster',[.80,.86,.74],'planks',[1.5,1.2,.95],'plaster',[1,.94,.82]],['pool',[1,.95,.85],'vinyl',[1,.95,.85],'plaster',[1,.94,.82]]],snd:{hum:.05,pitch:.45,rumble:.12}},
 attic:{n:19,size:120,lm:6,name:'The Loft',links:['frogs','arcade','store'],who:['rat'],sky:0,fog:[.034,.020,.009,.034],panel:[0,0,0],probe:[1,.74,.42],exp:2.9,torch:.6,lcol:[1,.62,.24],trim:0,
  zones:[['planks',[.9,.85,.8],'planks',[1.1,1,.9],'planks',[.62,.58,.55]],['brick',[.9,.8,.75],'planks',[1.1,1,.9],'planks',[.62,.58,.55]]],snd:{hum:.02,pitch:.5,rumble:.05,wind:.16}},
 doors:{n:21,size:120,lm:6,name:'The Counting Hall',links:['elec','frogs','level'],who:['tv'],sky:0,fog:[.055,.050,.040,.020],panel:[5.2,4.9,4.0],probe:[1,.95,.82],exp:2.0,torch:.5,lcol:[1,.94,.76],trim:1,
  zones:[['plaster',[1,1,.93],'vinyl',[.95,.85,.72],'plaster',W],['planks',[1.7,1.25,.95],'runner',[.6,1.5,1.3],'plaster',W]],snd:{hum:.16,pitch:.7,rumble:.04}},
 rink:{n:31,size:120,lm:6,name:'All Night Skate',links:['elec','mall','arcade'],who:['faceling'],sky:0,fog:[.030,.014,.050,.018],panel:[4.6,2.0,5.4],probe:[1,.62,1],exp:3.3,torch:.5,lcol:[1,.8,1],trim:1,gloss:.5,
  zones:[['plaster',[.42,.26,.62],'space',[1.5,1.5,1.5],'plaster',[.14,.12,.2]],['plaster',[.30,.55,.75],'planks',[2.0,1.45,1.0],'plaster',[.14,.12,.2]]],snd:{hum:.02,pitch:.5,rumble:.04,music:1}},
 mall:{n:33,size:168,lm:6,name:'The Long Mall',links:['city','rink','sewer'],who:['dummy'],sky:0,fog:[.075,.075,.07,.013],panel:[5.4,5.3,4.9],probe:[1,.98,.92],exp:1.8,torch:.5,lcol:[1,.97,.88],water:[0.1,0.42,0.45],trim:1,gloss:.8,
  zones:[['plaster',[1.12,1.02,.92],'terrazzo',W,'plaster',[1.2,1.2,1.15]],['plaster',[.75,.95,1.0],'planks',[1.8,1.4,1.05],'plaster',[1.1,1.1,1.1]],['terrazzo',[.9,.72,.68],'terrazzo',[.62,.60,.62],'plaster',[1.1,1.1,1.1]],['plaster',[.80,1.0,.80],'grass',[4.6,4.4,3.4],'plaster',[1.2,1.2,1.15]]],snd:{hum:.08,pitch:.9,rumble:.03,muzak:1}},
 sewer:{n:34,size:144,lm:6,name:'The Drains',links:['caves','city','mall'],who:['smiler'],sky:0,fog:[.018,.028,.020,.034],panel:[4,4.6,3.2],probe:[.82,1,.78],exp:6,torch:.5,lcol:[.86,1,.66],water:[.030,.050,.030],trim:0,
  zones:[['brick',[.95,.95,.85],'brick',[.6,.68,.56],'brick',[.7,.7,.62]],['concrete',[.8,.85,.75],'slab',[.9,.95,.85],'concrete',[.65,.7,.6]]],snd:{hum:.02,pitch:.4,rumble:.30,drip:1}},
 park:{n:35,size:144,lm:6,name:'The Empty Bays',links:['city','air','store'],who:['hound'],sky:0,fog:[.014,.030,.036,.018],panel:[2.0,5.6,4.6],probe:[.62,1,.95],exp:3.5,torch:.5,lcol:[.45,1,.80],water:[0.04,0.18,0.18],trim:0,gloss:.25,
  zones:[['concrete',[.9,1,1],'slab',[.8,.85,.9],'concrete',[.7,.75,.78]],['concrete',[.8,.9,1.2],'slab',[.75,.8,1],'concrete',[.65,.7,.85]],['concrete',[1.25,.95,.72],'slab',[1,.85,.72],'concrete',[.8,.7,.6]],['concrete',[1.2,.78,.82],'slab',[1,.76,.80],'concrete',[.8,.65,.7]]],snd:{hum:.20,pitch:.6,rumble:.14}},
 air:{n:36,size:168,lm:6,name:'Gate Nowhere',links:['suburb','park','pools'],who:['faceling'],sky:0,fog:[.11,.115,.12,.0085],panel:[5.3,5.5,5.6],probe:[.96,1,1.02],exp:1.6,torch:.4,lcol:[.94,1,1],trim:1,gloss:1,
  zones:[['paint',[1.12,1.12,1.12],'terrazzo',[1.02,1.05,1.1],'metal',[1.9,1.9,1.9]],['paint',[1.0,1.05,1.12],'carpet',[.62,1.05,3.0],'tile',[1.1,1.15,1.3]]],snd:{hum:.05,pitch:1.2,rumble:.10,muzak:.4}},
 pools:{n:37,size:168,lm:6,name:'The Still Pools',links:['ocean','air','hedge'],who:[],sky:0,fog:[.17,.27,.30,.0085],panel:[5.4,5.8,5.8],probe:[.92,1,1.02],exp:1.08,torch:.4,lcol:[.90,1,1],water:[.10,.52,.55],trim:0,gloss:.7,
  zones:[['pool',W,'pool',W,'pool',W],['pool',[.62,.88,.95],'pool',[.8,.95,1],'pool',W]],snd:{hum:.03,pitch:.5,rumble:.06,drip:1,lap:1}},
 arcade:{n:40,size:120,lm:6,name:'The Late Slice Arcade',links:['hotel','attic','rink'],who:[],sky:0,fog:[.026,.016,.050,.018],panel:[4.6,3.0,5.6],probe:[.92,.72,1],exp:2.4,torch:.5,lcol:[.9,.75,1],water:[0.1,0.42,0.5],trim:1,gloss:.2,
  zones:[['plaster',[.55,.20,.24],'space',[1.8,1.8,1.8],'plaster',[.16,.14,.2]],['plaster',[.95,.72,.34],'vinyl',[1.2,.75,.6],'plaster',[.5,.42,.36]],['plaster',[.22,.28,.52],'planks',[1.9,1.4,1],'plaster',[.12,.12,.2]],['plaster',[.22,.28,.52],'pool',[.55,.95,1.05],'plaster',[.12,.12,.2]]],snd:{hum:.04,pitch:.6,rumble:.03,blips:1}},
 hedge:{n:84,size:144,lm:6,name:'The Moving Hedge',links:['wheat','pools','works'],who:['clump'],sky:5,tall:.7,far:60,fog:[.24,.27,.26,.026],panel:[5,5,4.6],probe:[.92,1,.96],exp:1.5,torch:.4,lcol:[1,.82,.5],skyc:[.42,.47,.46],water:[0.05,0.15,0.12],trim:0,
  zones:[['hedge',[1.5,1.5,1.4],'grass',[1.5,1.4,1.3],'planks',W],['hedge',[1.5,1.5,1.4],'paving',[.9,.92,.88],'planks',W]],snd:{hum:0,pitch:.5,rumble:.05,wind:.14}},
};
for(const k in LEVELS)LEVELS[k].k=k;
export const KEYS=Object.keys(LEVELS);
// The three levels above the tree, so doors can lead back to them.
export const OLD={level:{n:0,name:'The Lobby',next:'store'},store:{n:1,name:'The Storehouse',next:'works'},works:{n:2,name:'The Works',next:'elec'}};
export const info=k=>LEVELS[k]||OLD[k];
// Where each level sits on the drawn map, in map units.
export const SPOT={level:[50,6],store:[50,17],works:[50,28],elec:[50,39],office:[30,47],rink:[72,47],doors:[50,52],hotel:[16,56],dark:[31,60],frogs:[45,64],arcade:[84,57],attic:[64,62],ocean:[24,72],mall:[88,70],caves:[40,75],sewer:[72,75],suburb:[52,82],city:[74,87],wheat:[36,88],park:[90,93],air:[60,96],pools:[22,95],hedge:[10,84]};
// Every link once, for the drawing: [from, to, one way].
export const LINKS=[['level','store',1],['store','works',1],...KEYS.flatMap(a=>LEVELS[a].links.filter(b=>OLD[b]||a<b).map(b=>[a,b,OLD[b]&&b!=='works'||a==='hedge'&&b==='works'?1:0]))];
// What stands at each end of a link. The same thing is waiting on the other side, except where two are given.
const PAIR={'elec office':'vent','elec rink':'tv','elec doors':'lift','elec works':'hatch','office hotel':'phone','office dark':'thin','office frogs':'fridge','hotel dark':'wardrobe','hotel arcade':'curtain','hotel wheat':'paint','dark ocean':'well','ocean caves':'crawl','ocean pools':'whirl','caves suburb':'drain','caves sewer':'crawl','suburb wheat':'well','suburb city':'subway','suburb air':'taxi','wheat city':'phone','wheat hedge':'crawl','city mall':'revolve','city sewer':'drain','city park':'ramp','frogs attic':'ladder','frogs doors':'bed','attic arcade':'tv','attic store':'vent','doors level':'thin','rink mall':'curtain','rink arcade':'cab','mall sewer':'whirl','park air':'lift','park store':'taxi','air pools':'belt','pools hedge':'slide','hedge works':'well'};
export const exitKind=(a,b)=>{const e=PAIR[a+' '+b]||PAIR[b+' '+a];if(!e)throw new Error('No way out between '+a+' and '+b);return e;};
