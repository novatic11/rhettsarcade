// Every world in the game. Helios and Vesper are hand-placed; everything beyond
// them grows from the save's seed, so one seed always gives the same universe.
const SURFACE_RADIUS = 500;
export const planetBody = { id: 'planet', name: 'Cinder', radius: SURFACE_RADIUS, x: 0, y: 0, vx: 0, vy: 0, gravity: 180 * 180 * (SURFACE_RADIUS + 72 + 2500) };
// Luma one-sixth of Cinder's surface gravity (acceleration = mu / r²).
export const moon = { id: 'moon', name: 'Luma', radius: SURFACE_RADIUS / 2, x: 0, y: 0, vx: 0, vy: 0, gravity: planetBody.gravity / 24 };
export const star = { id: 'star', name: 'Helios', kind: 'star', radius: 2600, color: '#ffce70', x: 0, y: 0, vx: 0, vy: 0, landable: false };
Object.assign(planetBody, { kind: 'planet', color: '#e67e54', landable: true, orbit: { parent: 'star', radius: 48000, phase: .25, speed: .00012 } });
Object.assign(moon, { kind: 'moon', color: '#c2cbd2', landable: true, orbit: { parent: 'planet', radius: 7000, phase: -.4, speed: .012 } });
Object.assign(planetBody, { resources: { ore: 1, gas: 1, metal: 1, solar: 1 }, surfaceGravity: 1, role: 'Starter colony', description: 'Reliable sunlight and balanced deposits make Cinder the heart of your first colony.', atmosphere: { color: [174, 121, 88], height: 900 } });
Object.assign(moon, { resources: { ore: 2, gas: .5, metal: 1, solar: 1 }, surfaceGravity: 1 / 6, role: 'Near-home mining outpost', description: 'Rich crater deposits and very low gravity; import fuel or build more wells.', theme: 'crater' });
const world = (id, name, radius, gravity, color, theme, orbit, resources, role, description, atmosphere = null) => ({ id, name, radius, surfaceGravity: gravity, gravity: planetBody.gravity / planetBody.radius ** 2 * gravity * radius ** 2, color, theme, orbit, resources, role, description, atmosphere, kind: ['star','vesper'].includes(orbit.parent) ? 'planet' : 'moon', landable: true, x: 0, y: 0, vx: 0, vy: 0 });
export const ferrum = world('ferrum', 'Ferrum', 620, 1.35, '#b38b65', 'iron', { parent: 'star', radius: 30000, phase: -.6, speed: .00022 }, { ore: 2.5, gas: .25, metal: 1.4, solar: 1.2 }, 'Heavy industry', 'Iron mesas and copper fault lines feed fast refineries. Strong gravity and scarce gas make departures expensive to prepare.', { color: [126, 100, 85], height: 500 });
const shard = world('shard', 'Shard', 290, .28, '#9c8eac', 'shard', { parent: 'ferrum', radius: 4800, phase: 1.8, speed: .009 }, { ore: 1.6, gas: .12, metal: 1.8, solar: 1.2 }, 'High-grade metal outpost', 'A fractured metallic moon with excellent refining and gentle gravity. Its almost-empty gas seams favor a fuel supply route.');
export const viridia = world('viridia', 'Viridia', 550, .85, '#789d85', 'verdigris', { parent: 'star', radius: 76000, phase: .95, speed: .000075 }, { ore: 1.25, gas: 2.2, metal: 1.1, solar: .85 }, 'Inner-system fuel hub', 'Green mineral crust surrounds amber gas basins. Moderate gravity and abundant gas make this a useful refueling colony.', { color: [98, 129, 111], height: 1100 });
const nix = world('nix', 'Nix', 440, .52, '#9daecb', 'frost', { parent: 'star', radius: 112000, phase: 2.4, speed: .000045 }, { ore: 1.8, gas: .65, metal: .85, solar: .55 }, 'Cold frontier mine', 'Blue rock breaks through ancient ice. Good ore and manageable gravity reward miners who can support weaker sunlight.');
export const brontes = { id: 'brontes', name: 'Brontes', kind: 'giant', radius: 2100, gravity: planetBody.gravity * 5, surfaceGravity: null, color: '#b69aa8', theme: 'giant', orbit: { parent: 'star', radius: 170000, phase: -.9, speed: .000025 }, landable: false, role: 'Outer-system moon network', description: 'A banded gas giant with no solid surface. Its four large moons offer a complete mining, fuel and manufacturing network.', resources: null, x: 0, y: 0, vx: 0, vy: 0 };
const ember = world('ember', 'Ember', 470, .75, '#665352', 'volcanic', { parent: 'brontes', radius: 9500, phase: .3, speed: .0045 }, { ore: 2, gas: .35, metal: 1.6, solar: .5 }, 'Volcanic foundry', 'Lava exposes dense ore veins beneath a dark crust. Strong metal throughput makes Ember an industrial moon; local fuel is scarce.');
const zephyr = world('zephyr', 'Zephyr', 560, .6, '#b59b72', 'haze', { parent: 'brontes', radius: 15500, phase: 2.1, speed: .0028 }, { ore: .65, gas: 3.5, metal: .75, solar: .45 }, 'Outer-system fuel depot', 'Amber haze hangs over deep gas reservoirs. Exceptional gas production offsets weak ore and sunlight; bring enough solar panels.', { color: [154, 126, 87], height: 1400 });
const opal = world('opal', 'Opal', 510, .38, '#b1d1d6', 'crystal', { parent: 'brontes', radius: 23000, phase: -1.6, speed: .0018 }, { ore: 2.8, gas: .5, metal: .95, solar: .48 }, 'Bulk ore reserve', 'Turquoise fractures expose the richest ore in the system. Low gravity makes landings gentle, but fuel remains a bottleneck.');
const bastion = world('bastion', 'Bastion', 650, .9, '#827a92', 'basalt', { parent: 'brontes', radius: 32000, phase: 3.1, speed: .0011 }, { ore: 1.35, gas: 1.3, metal: 1.8, solar: .4 }, 'Outer-system manufacturing base', 'Broad basalt continents provide space for a large colony. Excellent refining and usable gas balance the system’s weakest sunlight.');
export const vesper = { id: 'vesper', name: 'Vesper', kind: 'star', radius: 1400, color: '#ec775a', landable: false, anchor: { x: 8000000, y: -4000000 }, role: 'Distant red dwarf', description: 'A quiet crimson star far beyond Helios. Five rocky worlds and two giant moon networks reward ships equipped with a Stellar Drive.', x: 0, y: 0, vx: 0, vy: 0 };
const pyre = world('pyre', 'Pyre', 480, 1.2, '#ad6753', 'volcanic', { parent: 'vesper', radius: 22000, phase: .4, speed: .0003 }, { ore: 1.5, gas: .08, metal: 1.7, solar: .95 }, 'Inner forge', 'Warm copper rock and exposed lava feed strong refining. Bring fuel: the innermost world has almost no gas.', { color: [153, 89, 68], height: 400 });
const ochre = world('ochre', 'Ochre', 560, .7, '#c2a071', 'haze', { parent: 'vesper', radius: 41000, phase: 2.2, speed: .00017 }, { ore: .8, gas: 2.8, metal: .9, solar: .7 }, 'Arrival fuel depot', 'Rounded dunes shelter amber gas basins. Gentle gravity and good light make this the easiest first refueling stop.', { color: [159, 120, 83], height: 900 });
const haven = world('haven', 'Haven', 580, .65, '#89aca0', 'verdigris', { parent: 'vesper', radius: 65000, phase: -1.1, speed: .0001 }, { ore: 1.4, gas: 1.8, metal: 1.25, solar: .55 }, 'Balanced frontier home', 'Mint mineral plains, pale valleys and moderate gravity support a self-sufficient colony under the red sun.', { color: [104, 133, 117], height: 1000 });
const argent = world('argent', 'Argent', 620, 1.15, '#abb8c6', 'iron', { parent: 'vesper', radius: 98000, phase: .9, speed: .000062 }, { ore: 3.2, gas: .18, metal: 2.1, solar: .38 }, 'High-grade shipyard supply', 'Silver mesas and warm mineral veins yield excellent ore and metal. Its heavy gravity and scarce fuel demand preparation.');
const rime = world('rime', 'Rime', 450, .4, '#bac9df', 'frost', { parent: 'vesper', radius: 140000, phase: -2.3, speed: .00004 }, { ore: 2, gas: .85, metal: 1, solar: .24 }, 'Low-gravity ice quarry', 'Soft blue craters break through an ancient ice crust. Land gently, stock ore, and plan around weaker sunlight.');
const morrow = { id: 'morrow', name: 'Morrow', kind: 'giant', radius: 2400, gravity: planetBody.gravity*5, color: '#cc9b87', theme: 'giant', bands: ['#ebc4a5','#b27b76','#d9a18d','#f1d2b5'], orbit: { parent: 'vesper', radius: 195000, phase: 2.6, speed: .000027 }, landable: false, role: 'Warm giant moon network', description: 'Peach-colored cloud bands shelter four complementary industrial moons. Its deep atmosphere is lethal.', x: 0, y: 0, vx: 0, vy: 0 };
const scoria = world('scoria', 'Scoria', 380, .5, '#956958', 'volcanic', { parent: 'morrow', radius: 11000, phase: .2, speed: .004 }, { ore: 2.4, gas: .2, metal: 1.8, solar: .22 }, 'Volcanic metal furnace', 'Russet craters and orange lava seams expose rich refining deposits. Import gas to keep the foundries supplied.');
const rill = world('rill', 'Rill', 540, .65, '#c9ad7d', 'haze', { parent: 'morrow', radius: 18000, phase: 1.7, speed: .0025 }, { ore: .55, gas: 4.2, metal: .7, solar: .2 }, 'Morrow fuel reserve', 'Golden basins hold enormous gas reserves. This moon supplies the fuel for the giant’s otherwise gas-poor mines.', { color: [166, 136, 95], height: 1100 });
const pearl = world('pearl', 'Pearl', 470, .32, '#c4ddd5', 'crystal', { parent: 'morrow', radius: 27000, phase: -1, speed: .0016 }, { ore: 3.5, gas: .35, metal: 1.3, solar: .18 }, 'Crystal ore exporter', 'Pearlescent seams glow against rounded green-gray terrain. Exceptional ore and low gravity favor frequent exports.');
const hearth = world('hearth', 'Hearth', 610, .82, '#a5ae89', 'verdigris', { parent: 'morrow', radius: 38000, phase: 3, speed: .001 }, { ore: 1.5, gas: 2, metal: 1.8, solar: .18 }, 'Morrow colony hub', 'Broad sage plains balance local gas, ore and refining. A stable base for a complete moon-side manufacturing chain.', { color: [128, 132, 104], height: 800 });
const umbra = { id: 'umbra', name: 'Umbra', kind: 'giant', radius: 2800, gravity: planetBody.gravity*6, color: '#879bbd', theme: 'giant', bands: ['#b9cfdd','#7388ad','#9baecb','#d2dce5'], orbit: { parent: 'vesper', radius: 285000, phase: -.6, speed: .000017 }, landable: false, role: 'Cold outer moon network', description: 'A blue-lavender giant wrapped in broad cloud ribbons. Its four moons hold the richest frontier metal and gas reserves.', x: 0, y: 0, vx: 0, vy: 0 };
const sable = world('sable', 'Sable', 500, .62, '#88829d', 'basalt', { parent: 'umbra', radius: 14000, phase: .7, speed: .0036 }, { ore: 2.6, gas: .65, metal: 2.3, solar: .13 }, 'Basalt refinery moon', 'Rounded violet basalt shelves hide dense metal-bearing deposits. Excellent refining rewards an imported fuel supply.');
const nimbus = world('nimbus', 'Nimbus', 590, .55, '#bea68c', 'haze', { parent: 'umbra', radius: 23000, phase: -1.8, speed: .0021 }, { ore: .4, gas: 4.8, metal: .7, solar: .12 }, 'Deep frontier gas depot', 'Pale hazy valleys cover the richest gas fields known. Build ample power to keep remote crews fueled.', { color: [144, 130, 111], height: 1300 });
const flint = world('flint', 'Flint', 420, .3, '#a1a5b2', 'iron', { parent: 'umbra', radius: 33000, phase: 2.2, speed: .0014 }, { ore: 3.8, gas: .12, metal: 2.5, solar: .1 }, 'Premium hull alloy source', 'Silver-gray mesas and gold fault lines produce record ore and metal. Its tiny gas reserve makes fuel imports essential.');
const eidolon = world('eidolon', 'Eidolon', 640, .45, '#c0c6db', 'frost', { parent: 'umbra', radius: 46000, phase: -.3, speed: .00085 }, { ore: 2, gas: 1.8, metal: 1.2, solar: .08 }, 'Last-light outpost', 'Lavender ice surrounds dark craters on the outermost moon. Balanced deposits and low gravity offer a peaceful frontier base.');
export const bodies = [star, ferrum, shard, planetBody, moon, viridia, nix, brontes, ember, zephyr, opal, bastion, vesper, pyre, ochre, haven, argent, rime, morrow, scoria, rill, pearl, hearth, umbra, sable, nimbus, flint, eidolon];
planetBody.theme = 'rust'; moon.theme = 'lunar';
const index = new Map(bodies.map(b => [b.id, b]));
export const byId = id => index.get(id);

export function rootOf(body) {
  if (body.systemRoot) return body.systemRoot;
  let top = body; while (top.orbit) top = byId(top.orbit.parent);
  return body.systemRoot = top;
}
const firstSystemNames = new Map(bodies.filter(body => rootOf(body) === star).map(body => [body.id, body.name]));
export const CELESTIAL_SCALE = 3;
for (const body of bodies) {
  body.radius *= CELESTIAL_SCALE;
  if (body.anchor) { body.anchor.x *= CELESTIAL_SCALE; body.anchor.y *= CELESTIAL_SCALE; }
  if (body.gravity) body.gravity *= CELESTIAL_SCALE ** 2;
  if (body.atmosphere) body.atmosphere.height *= CELESTIAL_SCALE;
  if (body.orbit) { body.orbit.radius *= CELESTIAL_SCALE; body.orbit.speed /= Math.sqrt(CELESTIAL_SCALE); }
}

export let universeSeed = 0;
export const chart = new Map(), favorites = new Set(), observed = new Set(['star', 'planet', 'moon']), surveyed = new Set();
export const SECTOR_SIZE = 24000000;
export const clock = { t: 0 };
/** Called with each body as it joins or leaves the live list, so views can follow along. */
export const hooks = { added() {}, removed() {} };

export function seededRandom(key) {
  let n = universeSeed ^ 2166136261;
  for (const c of String(key)) n = Math.imul(n ^ c.charCodeAt(0), 16777619);
  return () => { n += 0x6D2B79F5; let t = n; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
}
const namePrefixes=['Ae','Ar','Bel','Ca','Cel','Cor','Da','El','Fen','Hal','Iri','Ka','Kel','Lor','Ma','Mer','Na','Ner','Or','Pel','Ra','Ser','Sol','Tal','Thal','Va','Vel','Vor','Xa','Ze'];
const nameStems=['bra','dan','der','di','dor','en','fin','ga','hal','iri','ka','len','lin','mar','mir','na','nor','pha','ra','ren','ris','ro','sar','sil','ta','tha','tor','ven','vi','wyn'];
const nameEnds=['a','ae','an','ara','ea','elle','en','ia','ion','is','on','ora','os','um','us','yn'];
function generatedName(key) {if(firstSystemNames.has(key))return firstSystemNames.get(key);const r=seededRandom('name:'+key),pick=a=>a[Math.floor(r()*a.length)];return pick(namePrefixes)+pick(nameStems)+pick(nameEnds);}
const starProfiles=[
  {type:'Red dwarf',color:'#ed7964',radius:4200,light:.7,weight:25},
  {type:'Yellow dwarf',color:'#ffca74',radius:7800,light:1,weight:22},
  {type:'Orange dwarf',color:'#efa05e',radius:6200,light:.9,weight:14},
  {type:'Brown dwarf',color:'#a57069',radius:3600,light:.38,weight:8},
  {type:'White dwarf',color:'#d6ecff',radius:2400,light:.8,weight:7},
  {type:'Red giant',color:'#ec7058',radius:14500,light:1.8,weight:7},
  {type:'Blue giant',color:'#8ecbfb',radius:12800,light:2.2,weight:6},
  {type:'Neutron star',color:'#d9f9ff',radius:1600,light:.8,weight:4},
  {type:'Pulsar',color:'#a9e8fa',radius:2100,light:1.1,weight:3},
  {type:'Black hole',color:'#141527',radius:5200,light:.55,weight:3},
  {type:'Quasar black hole',color:'#17172c',radius:9200,light:1.6,weight:1}
];
function chooseStar(r) {let n=r()*100;return starProfiles.find(p=>(n-=p.weight)<0)||starProfiles[0];}
function sectorId(x,y){return x===0&&y===0?'star':x===1&&y===-1?'vesper':`g_${x}_${y}`;}
const starPositions=new Map();
function scatteredStarPosition(x,y) {
  const key=`${x}:${y}`;if(starPositions.has(key))return starPositions.get(key);
  // Overlapping scatter and a continuous density field have no chunk edges.
  const noise=(axis)=>{
    const u=x/7,v=y/7,a=Math.floor(u),b=Math.floor(v),smooth=t=>t*t*(3-2*t),fx=smooth(u-a),fy=smooth(v-b);
    const n=(i,j)=>seededRandom(`stellar-field:${axis}:${i}:${j}`)()*2-1;
    return (n(a,b)*(1-fx)+n(a+1,b)*fx)*(1-fy)+(n(a,b+1)*(1-fx)+n(a+1,b+1)*fx)*fy;
  };
  const r=seededRandom('stellar-scatter:'+key);
  const p={x:(x+(r()-.5)*3.2+noise('x')*1.4)*SECTOR_SIZE,y:(y+(r()-.5)*3.2+noise('y')*1.4)*SECTOR_SIZE};
  // Leave room for the two established systems without rectangular gaps.
  for(const center of [{x:0,y:0},vesper.anchor]){const dx=p.x-center.x,dy=p.y-center.y,d=Math.hypot(dx,dy);if(d<8000000){p.x=center.x+dx/(d||1)*8000000;p.y=center.y+dy/(d||1)*8000000;}}
  if(starPositions.size>12000)starPositions.clear();starPositions.set(key,p);return p;
}
function mineralProfile(key,z,light=1) {
  const r=seededRandom('minerals:'+key),gold=Math.exp(-(((z-.5)/.23)**2)),noise=()=>.65+r()*.7;
  return {ore:Number(((.55+3.1*(1-z)+gold*.9)*noise()).toFixed(2)),gas:Number(((.25+3.6*z+gold*.7)*noise()).toFixed(2)),metal:Number(((.7+1.6*(1-z)+gold*.7)*noise()).toFixed(2)),solar:Number(Math.max(.1,Math.min(1.7,light*(1.35-z)*(.85+r()*.3))).toFixed(2))};
}
const generatedThemes=['iron','shard','verdigris','frost','volcanic','haze','crystal','basalt'];
const generatedColors={iron:['#b9a28d','#c4ab95','#a3a7b0'],shard:['#ab9db6','#beb2c3'],verdigris:['#88a98f','#9eb49b'],frost:['#c4d5e9','#b9c2dd'],volcanic:['#aa7563','#896f73'],haze:['#cbb59b','#b6ac8d'],crystal:['#b5d8cd','#b7c9da'],basalt:['#968da4','#a49c9d']};
function proceduralSystem(root) {
  const r=seededRandom('layout:'+root.id),pick=a=>a[Math.floor(r()*a.length)],list=[root];
  const rocky=2+Math.floor(r()*6),giants=Math.floor(r()*5),kinds=[...Array(rocky).fill('planet'),...Array(giants).fill('giant')];
  for(let i=kinds.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[kinds[i],kinds[j]]=[kinds[j],kinds[i]];}
  let orbitRadius=root.radius*5+45000,previousOuter=root.radius+25000;
  for(let i=0;i<kinds.length;i++) {
    const id=`${root.id}_p${i}`,kind=kinds[i],z=(i+.5)/kinds.length;
    const radius=kind==='giant'?4500+r()*6500:1050+r()*1800;
    const theme=kind==='giant'?'giant':z<.24&&r()<.7?'volcanic':z>.72&&r()<.7?'frost':pick(generatedThemes);
    const gravity=kind==='giant'?3+r()*5:.3+r()*1.15;
    const planet={id,name:generatedName(id),kind,radius,theme,color:kind==='giant'?pick(['#bd9c92','#96acbc','#baa2bf','#b6bba1']):pick(generatedColors[theme]),landable:kind!=='giant',surfaceGravity:gravity,gravity:planetBody.gravity/planetBody.radius**2*gravity*radius**2,resources:mineralProfile(id,z,root.luminosity),role:z<.3?'Inner ore frontier':z>.7?'Outer fuel frontier':'Balanced mineral haven',description:'Smooth terrain and unique deposits shaped by its place in the system.',orbit:{parent:root.id,radius:orbitRadius,phase:r()*Math.PI*2,speed:(r()<.08?-1:1)*.00009*(65000/orbitRadius)**1.5},x:0,y:0,vx:0,vy:0,bands:Array.from({length:4},()=>pick(['#d3bab0','#97b7ba','#c5a9c8','#e2d1aa','#9ba0bc']))};
    if(planet.landable&&r()<.5)planet.atmosphere={color:[110+Math.floor(r()*70),100+Math.floor(r()*60),100+Math.floor(r()*65)],height:700+r()*1600};
    list.push(planet);
    const count=kind==='giant'?2+Math.floor(r()*6):r()<.55?0:1+Math.floor(r()*3);
    let moonOrbit=radius*3+7500;
    for(let m=0;m<count;m++) {
      const mid=`${id}_m${m}`,mr=750+r()*1200,mt=pick(generatedThemes),mg=.12+r()*.5;
      list.push({id:mid,name:generatedName(mid),kind:'moon',radius:mr,theme:mt,color:pick(generatedColors[mt]),landable:true,surfaceGravity:mg,gravity:planetBody.gravity/planetBody.radius**2*mg*mr**2,resources:mineralProfile(mid,Math.max(0,Math.min(1,z+(r()-.5)*.12)),root.luminosity*.85),role:z>.6?'Low-gravity fuel outpost':'Low-gravity mining outpost',description:'An independent colony site with its own gravity and mineral balance.',orbit:{parent:id,radius:moonOrbit,phase:r()*Math.PI*2,speed:.0015*(12000/moonOrbit)**1.5},x:0,y:0,vx:0,vy:0});
      moonOrbit+=mr*4+8000+r()*5000;
    }
    const envelope=count?moonOrbit:radius+8000;
    planet.orbit.radius=Math.max(orbitRadius,previousOuter+envelope+25000);
    planet.orbit.speed=(planet.orbit.speed<0?-1:1)*.00009*(65000/planet.orbit.radius)**1.5;
    previousOuter=planet.orbit.radius+envelope;
    orbitRadius=previousOuter+65000+r()*35000;
  }
  // Paired gates are deterministic and reciprocal, even before the other sector is explored.
  const block=Math.floor(root.sector.x/16), pairing=seededRandom('gate-pairs:'+block+':'+root.sector.y);
  const slots=Array.from({length:16},(_,i)=>i);
  for(let i=15;i>0;i--){const j=Math.floor(pairing()*(i+1));[slots[i],slots[j]]=[slots[j],slots[i]];}
  const slot=root.sector.x-block*16,index=slots.indexOf(slot),partnerX=block*16+slots[index^1];
  const destination=sectorId(partnerX,root.sector.y),pairRandom=seededRandom('gate:'+block+':'+root.sector.y+':'+Math.floor(index/2));
  if(pairRandom()<.32&&!['star','vesper'].includes(root.id)&&!['star','vesper'].includes(destination)) {
    const parent=r()<.45?pick(list.filter(b=>b.kind==='planet'||b.kind==='giant')):root;
    list.push({id:root.id+'_gate',name:generatedName(root.id+'_gate')+' Gate',kind:'wormhole',theme:'wormhole',radius:2200+r()*1400,color:'#a4eadb',landable:false,role:'Wormhole',description:'Fly through the center to cross instantly. Its twin gate is a safe distance from its destination star.',destination,orbit:{parent:parent.id,radius:parent===root?orbitRadius+45000:parent.radius+45000,phase:r()*Math.PI*2,speed:.000025},x:0,y:0,vx:0,vy:0});
  }
  return list;
}

// ---- Names stay hidden until an Observatory (or a visit) reveals the world.
const trueNames = new WeakMap();
function adopt(body) {
  if (trueNames.has(body)) return;
  trueNames.set(body, body.name);
  Object.defineProperty(body, 'name', { enumerable: true, configurable: true, get() { return observed.has(this.id) ? trueNames.get(this) : '???'; }, set(name) { trueNames.set(this, name); } });
}
export const trueName = body => trueNames.get(body) || body.name;
export const isObserved = body => !!body && observed.has(body.id);
export function reveal(body) {
  for (let b = body; b; b = b.orbit && byId(b.orbit.parent)) observed.add(b.id);
}
export function redact(value) {
  for (const body of new Set([...bodies, ...chart.values()])) if (!isObserved(body)) { const name = trueNames.get(body); if (name) value = value.replaceAll(name, '???'); }
  return value;
}

export function sectorStar(x, y) {
  const id = sectorId(x, y); if (chart.has(id)) return chart.get(id);
  const r = seededRandom(id), profile = id === 'star' ? starProfiles[1] : id === 'vesper' ? starProfiles[0] : chooseStar(r);
  const existing = byId(id);
  if (!existing) { r(); r(); } // keep the seed's sequence stable
  const body = existing || { id, kind: 'star', theme: 'star', landable: false, x: 0, y: 0, vx: 0, vy: 0, anchor: scatteredStarPosition(x, y) };
  Object.assign(body, { name: generatedName(id), starType: profile.type, color: profile.color, luminosity: profile.light, sector: { x, y }, role: profile.type, description: 'A seeded frontier system. Survey its worlds to plan a colony.', radius: existing ? body.radius : profile.radius * (.8 + r() * .4) });
  body.gravity = planetBody.gravity / planetBody.radius ** 2 * .8 * body.radius ** 2;
  adopt(body); chart.set(id, body); return body;
}
export function discoverAround(x, y) {
  const size = SECTOR_SIZE * 4, cx = Math.floor((x + SECTOR_SIZE / 2) / size), cy = Math.floor((y + SECTOR_SIZE / 2) / size);
  for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) for (let i = 0; i < 16; i++) {
    const sx = (cx + a) * 4 + i % 4, sy = (cy + b) * 4 + Math.floor(i / 4), id = sectorId(sx, sy);
    const p = id === 'star' ? { x: 0, y: 0 } : id === 'vesper' ? vesper.anchor : scatteredStarPosition(sx, sy);
    if (Math.hypot(p.x - x, p.y - y) < SECTOR_SIZE * 1.8) sectorStar(sx, sy);
  }
}
/** Stars the player has on their chart. */
export const knownStars = () => [...observed].filter(id => id === 'star' || id === 'vesper' || /^g_-?\d+_-?\d+$/.test(id)).map(id => { const m = /^g_(-?\d+)_(-?\d+)$/.exec(id); return m ? sectorStar(+m[1], +m[2]) : byId(id); });

export function addBody(body) { adopt(body); bodies.push(body); index.set(body.id, body); hooks.added(body); }
export function ensureSystem(id) {
  if (index.has(id)) return;
  let root = chart.get(id);
  if (!root) { const m = /^g_(-?\d+)_(-?\d+)/.exec(id); if (!m) return; root = sectorStar(+m[1], +m[2]); }
  for (const body of proceduralSystem(root)) addBody(body);
}
export function ensureBody(id) { if (!id || index.has(id)) return; const m = /^g_(-?\d+)_(-?\d+)/.exec(id); if (m) ensureSystem(sectorId(+m[1], +m[2])); }
/** Forget distant generated systems nobody is using. They regrow identically from the seed. */
export function trimSystems(keep, limit = 8) {
  const roots = bodies.filter(b => b.kind === 'star' && b.id.startsWith('g_'));
  let spare = roots.length - limit;
  for (const root of roots) {
    if (spare <= 0) break; if (keep.has(root.id)) continue; spare--;
    for (let i = bodies.length - 1; i >= 0; i--) if (rootOf(bodies[i]) === root) { const [gone] = bodies.splice(i, 1); index.delete(gone.id); hooks.removed(gone); }
  }
}

let cacheTime = NaN; const cache = new Map();
/** Position and velocity in galaxy coordinates at the current clock. */
export function systemPosition(body) {
  if (cacheTime !== clock.t) { cache.clear(); cacheTime = clock.t; }
  let p = cache.get(body); if (p) return p;
  if (!body.orbit) p = { x: body.anchor?.x || 0, y: body.anchor?.y || 0, vx: 0, vy: 0 };
  else {
    const o = body.orbit, c = systemPosition(byId(o.parent)), a = o.phase + clock.t * o.speed, cos = Math.cos(a) * o.radius, sin = Math.sin(a) * o.radius;
    p = { x: c.x + cos, y: c.y + sin, vx: c.vx - sin * o.speed, vy: c.vy + cos * o.speed };
  }
  cache.set(body, p); return p;
}
/** The same, relative to home. Ships and stations all live in this frame. */
export function homePosition(body) { const p = systemPosition(body), h = systemPosition(planetBody); return { x: p.x - h.x, y: p.y - h.y, vx: p.vx - h.vx, vy: p.vy - h.vy }; }
export function systemExtent(root) {
  if (root.extent) return root.extent;
  let extent = root.radius;
  for (const body of bodies) if (body !== root && rootOf(body) === root) { let reach = body.radius, part = body; while (part.orbit) { reach += part.orbit.radius; part = byId(part.orbit.parent); } extent = Math.max(extent, reach); }
  return root.extent = extent + 20000;
}
/** Moves every world near the given point (or named in `also`), and rests the others. */
export function moveWorlds(dt, focus, also = new Set()) {
  clock.t += dt;
  const home = systemPosition(planetBody), near = new Map();
  // A world that was just loaded has no position yet, so ask its orbit where it really is.
  if (focus.id && byId(focus.id) === focus) { const p = systemPosition(focus); focus = { x: p.x - home.x, y: p.y - home.y }; }
  for (const body of bodies) {
    const root = rootOf(body); let on = near.get(root);
    if (on === undefined) { const a = root.anchor || { x: 0, y: 0 }; near.set(root, on = also.has(root.id) || Math.hypot(focus.x + home.x - a.x, focus.y + home.y - a.y) < 6000000 + systemExtent(root)); }
    body.active = on || body.kind === 'star';
    if (!body.active) continue;
    const p = systemPosition(body); body.x = p.x - home.x; body.y = p.y - home.y; body.vx = p.vx - home.vx; body.vy = p.vy - home.vy;
  }
}

export const orbitAltitude = body => body.kind === 'star' ? 18000 : body.kind === 'giant' ? 12000 : 6500;
export const canOrbit = body => !!body && (body.landable || ['star', 'giant', 'wormhole'].includes(body.kind));
export const starYield = root => { const t = root.starType || ''; return /black hole/i.test(t) ? 20 : /brown dwarf/i.test(t) ? .5 : /pulsar|neutron|white dwarf|giant/i.test(t) ? 3 : 1; };

export function initUniverse(seed) {
  universeSeed = seed >>> 0;
  sectorStar(0, 0); sectorStar(1, -1);
  for (const body of bodies) if (body.kind !== 'star') {
    body.name = generatedName(body.id);
    if (body.landable) {
      const root = ['star', 'vesper'].includes(body.orbit.parent) ? body : byId(body.orbit.parent), parent = byId(root.orbit.parent);
      body.resources = mineralProfile(body.id, Math.max(.05, Math.min(.95, root.orbit.radius / (parent === vesper ? 950000 : 650000))), parent.luminosity || 1);
    }
  }
  // Home always runs the first chain, and Luma is always worth the trip for ore.
  planetBody.resources.solar = Math.max(.8, planetBody.resources.solar);
  moon.resources.ore = Math.max(moon.resources.ore, planetBody.resources.ore * 1.4);
  moon.resources.gas = Math.min(moon.resources.gas, planetBody.resources.gas * .55);
  for (const body of bodies) for (const field of ['role', 'description']) if (body[field]) for (const [old, id] of [['Cinder', 'planet'], ['Luma', 'moon'], ['Helios', 'star'], ['Vesper', 'vesper'], ['Morrow', 'morrow'], ['Umbra', 'umbra'], ['Brontes', 'brontes']]) body[field] = body[field].replaceAll(old, trueNames.get(byId(id)) || byId(id).name);
  for (const body of bodies) adopt(body);
  discoverAround(0, 0);
  moveWorlds(0, { x: 0, y: 0 });
}
