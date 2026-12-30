// Things the reworked tasks need, added after a level's plan is finished so its baked light stays right.
// Movers are placed, turned and hidden by the rules while the game runs.
import {STACK} from './levels3.js';
import {PADS} from './levels6.js';
import {KIND} from './props-exits.js';
import {exitKind} from './tree.js';
const Q=Math.PI/2,P=Math.PI;
export function clearSpot(b,x,z,r,ok=()=>true){for(let q=0;q<900;q++){const X=x+Math.cos(q)*q*.03,Z=z+Math.sin(q)*q*.03;if(b.freeAt(X,Z,r)&&!b.wade(X,Z)&&!b.props.some(p=>!p.mv&&!p.wall&&Math.hypot(p.x-X,p.z-Z)<r+.5)&&ok(X,Z))return[X,Z];}throw new Error(b.k+': no clear spot at '+x+', '+z);}
const many=(b,t,n)=>Array.from({length:n},()=>b.mover(t,b.ways[0].x,b.ways[0].z));
const hoops=b=>[b.mover('hoop',60,60),b.mover('hoop',60,60)];
// Ways out that were added once a level's light was finished: put on the nearest wall with clear floor in front of it.
const MORE={diner:[['bat',60,60]],yard:[['bat',30,40]],road:[['bat',100,60]],dance:[['paint',70,20]],laser:[['paint',70,70]],domino:[['type',20,70]],fire:[['type',70,20]],orrery:[['recall',20,100]],loop:[['recall',20,60]],mine:[['dune',30,100]],shade:[['statue',20,70]],glass:[['statue',48,20]],city:[['road',120,120],['train',84,84],['stacks',120,40],['beams',40,130]],air:[['train',84,130],['freight',120,30],['beams',40,30]],hotel:[['dance',90,40],['seat',60,120],['boo',40,110],['mirror',72,40],['snow',120,72],['loop',30,110]],doors:[['mirror',20,60],['chess',100,60],['minute',60,110]],attic:[['toy',60,100],['shade',30,30]],arcade:[['tilt',60,100],['toy',100,76],['phase',20,40]],elec:[['moon',72,20],['core',110,120]],pools:[['glass',120,120],['moon',84,150],['ship',20,60]],ocean:[['ship',72,100]],mall:[['laser',130,84],['road',84,150],['gallery',84,30],['fair',30,84]],office:[['dance',110,60],['school',72,20],['loop',20,120]],rink:[['dance',100,60],['school',60,100],['diner',20,60]],gallery:[['stacks',84,40],['laser',40,100],['shade',20,60]],suburb:[['bounce',40,110],['golf',100,100],['diner',40,40]],park:[['road',30,120],['golf',72,20],['yard',72,120]],wheat:[['fair',110,40]],toy:[['bounce',100,30],['laser',20,60],['fair',60,14],['line',100,100]],ship:[['freight',24,48],['boo',72,20]],sewer:[['freight',72,30],['mine',30,80]],hedge:[['reserve',40,120],['glass',100,30]],snow:[['reserve',120,130],['ice',30,120]],caves:[['reserve',100,100],['mine',40,110]],freight:[['wind',70,80],['ice',70,20],['line',24,30]],reserve:[['yard',120,72],['glass',72,120]],moon:[['phase',90,60],['orrery',30,60]],train:[['minute',84,20],['wind',84,90]],dark:[['boo',72,20]],minute:[['dune',20,20],['orrery',20,20],['domino',70,70]],phase:[['orrery',80,80]],stacks:[['fire',52,90],['domino',78,88]],chess:[['fire',100,60],['domino',20,60]],school:[['recall',100,60],['fire',100,30]],boo:[['shade',48,20]],line:[['paint',100,30],['bounce',48,80]],fair:[['tilt',60,100]],mirror:[['seat',30,12]],golf:[['wind',30,100]]};
export function more(b){for(const[to,x,z]of MORE[b.k]||[]){const kind=exitKind(b.k,to),K={...KIND[kind]},S=b.zoneN/4;if(kind==='ladder')K.wide=1.9;let best=null,bd=1e9;
  for(let r=0;r<70&&!best;r+=2)for(let i=0;i<20;i++){const X=x+Math.cos(i*P/10)*r,Z=z+Math.sin(i*P/10)*r;if(X<4||Z<4||X>S-4||Z>S-4||b.at(Math.floor(X*4),Math.floor(Z*4))!==0)continue;for(const a of[0,Q,P,-Q]){let f;try{f=b.face(X,Z,a,K.wide,K.out+1.6);}catch{continue;}
    const d=Math.hypot(f[0]-x,f[1]-z),s=Math.sin(a),c=Math.cos(a);if(d>=bd||b.ways.some(w=>Math.hypot(w.x-f[0],w.z-f[1])<6)||b.gates.some(g=>Math.hypot(g.x-f[0],g.z-f[1])<4))continue;
    // Nothing may stand in the way out, or in the path to it.
    if(b.props.some(p=>{if(['paper','lamp','doormat','puddle'].includes(p.t)||p.hy&&b.k!=='mall')return false;const u=(p.x-f[0])*s+(p.z-f[1])*c,v=(p.x-f[0])*c-(p.z-f[1])*s;if(/balcony|upshop/.test(p.t))return u>-1&&u<4&&Math.abs(v)<4.2;return u>-.3&&u<K.out+2.6&&Math.abs(v)<K.wide+.7;}))continue;bd=d;best=[...f,a];}}
  // Open ground has no flat walls, so there it brings a piece of wall of its own.
  if(!best){for(let r=0;r<60&&!best;r+=2)for(let i=0;i<20&&!best;i++){const X=Math.round(x+Math.cos(i*P/10)*r),Z=Math.round(z+Math.sin(i*P/10)*r);if(X<8||Z<8||X>S-8||Z>S-8||!b.freeAt(X,Z,K.wide+1.6)||b.pool[Z*4*b.zoneN+X*4]||b.ways.some(w=>Math.hypot(w.x-X,w.z-Z)<8)||b.props.some(p=>Math.hypot(p.x-X,p.z-Z)<K.wide+K.out+1.8))continue;best=[X,Z];}
   if(!best)throw new Error(b.k+': no room for a way to '+to);b.stand(to,...best,[0,Q,P,-Q][Math.floor((best[0]+best[1])%4)]);continue;}b.way(to,...best);}}
// Furniture for halls that were left bare. It goes in the middle of open floor only, away from ways out, tasks and everything else that stands there.
// Each group is a list of [prop, x, z, angle] around its middle.
const DESK=[['desk',0,0,0],['chair',0,.75,P],['pc',0,0,0]],WAIT=[['bench',0,-.75,P],['bench',0,.75,0],['plant',1.35,0,0]],LOUNGE=[['sofa',0,-1.05,0],['armchair',-1.5,.5,1.2],['table',0,.45,0]];
const DRESS={
 office:[70,5.2,[[...DESK],[['desk',-.8,0,0],['chair',-.8,.75,P],['desk',.8,0,0],['chair',.8,.75,P],['cabinet',1.95,0,0]],[['cabinet',-.5,0,0],['cabinet',.05,0,0],['cabinet',.6,0,0],['boxes',1.4,.2,.4]],[['cooler',0,0,0],['plant',.6,.1,0],['bin',-.55,0,0]],[['table',0,0,0],['chair',0,.95,P],['chair',0,-.95,0],['chair',1.05,0,-Q]]]],
 doors:[26,7,[LOUNGE,[['planter',0,0,0]],[['statue',0,0,0]],WAIT,[['table',0,0,0],['chair',.95,0,-Q],['chair',-.95,0,Q]]]],
 minute:[22,7,[WAIT,[['planter',0,0,0]],[['suitcase',0,0,.4],['suitcase',.7,.3,1.2],['bench',.2,-.8,P]],[['statue',0,0,0]]]],
 school:[24,5.5,[[['table',0,0,0],['stool',0,.95,0],['stool',0,-.95,0],['stool',1,0,0],['stool',-1,0,0]],[['bench',0,-.6,P],['bench',0,.6,0]],[['boxes',0,0,.3],['ladder',1.2,0,.2]]]],
 gallery:[18,7,[[['bench',0,-.35,P],['bench',0,.35,0]],[['statue',0,0,0]],[['planter',0,0,0]]]],
 stacks:[20,6,[[['table',0,0,0],['chair',0,.95,P],['chair',0,-.95,0],['floorlamp',1.1,.4,0]],[['armchair',-.6,0,.7],['floorlamp',.2,-.2,0],['armchair',.9,.2,-.8]],[['boxes',0,0,.3],['boxes',.95,.2,1.4],['ladder',-1.2,0,0]]]],
 attic:[34,5,[[['sheeted',0,0,.3]],[['trunk',0,0,.2],['boxes',1.2,.1,.9]],[['armchair',0,0,.8],['floorlamp',.9,-.2,0],['trunk',-1.3,.2,1.1]],[['boxes',0,0,.1],['boxes',.95,.1,1.1],['boxes',.4,.95,2]]]],
 ship:[12,5.5,[[['coilrope',0,0,0],['boxes',1.1,.1,.4]],[['trunk',0,0,.3],['coilrope',1.05,.2,0]]]],
 freight:[26,6,[[['boxes',0,0,.1],['boxes',1,.05,1.6],['boxes',.5,.95,.4]],[['coil',0,0,0]],[['boxes',0,0,.4],['ladder',1.3,0,.2],['cement',-1.2,.2,.3]]]],
 core:[14,6.5,[[...DESK],[['cabinet',-.3,0,0],['cabinet',.3,0,0],['boxes',1.3,0,.3]]]],
 rink:[16,6,[[['table',0,0,0],['chair',.95,0,-Q],['chair',-.95,0,Q]],[['bench',0,-.35,P],['bench',0,.35,0]]]],
 arcade:[16,6,[[['table',0,0,0],['stool',.95,0,0],['stool',-.95,0,0]],[['plant',0,0,0],['bin',.6,.1,0]]]],
};
export function dress(b,o){const D=DRESS[b.k];if(!D)return;let seed=77;const R=()=>(seed=Math.imul(seed,48271)%2147483647,(seed&0xfffff)/0x100000),S=b.zoneN/4,[n,gap,sets]=D,keep=[],was=b.props.slice(),mine=[];
 // Every place the plan mentions stays clear.
 const walk=(v,d)=>{if(!v||typeof v!=='object'||d>5||ArrayBuffer.isView(v))return;if(Array.isArray(v)){if(v.length===2&&v.every(q=>typeof q==='number')){keep.push([v[0],v[1],2.2]);return;}if(v.length===4&&v.every(q=>typeof q==='number')&&v[2]>v[0]&&v[3]>v[1]){if(v[2]-v[0]<9&&v[3]-v[1]<9)keep.push([(v[0]+v[2])/2,(v[1]+v[3])/2,Math.hypot(v[2]-v[0],v[3]-v[1])/2+1.2]);return;}}
  if(typeof v.x==='number'&&typeof v.z==='number')keep.push([v.x,v.z,2.6]);for(const q of Object.values(v))walk(q,d+1);};walk(o,0);
 for(const w of b.ways)keep.push([w.x+Math.sin(w.a)*1.6,w.z+Math.cos(w.a)*1.6,4.2]);for(const g of b.gates)keep.push([g.x,g.z,4]);
 for(let q=0;q<n*160&&mine.length<n;q++){const x=3+R()*(S-6),z=3+R()*(S-6),a=Math.floor(R()*4)*Q;if(b.k==='stacks'&&x>30&&x<65&&z>18&&z<71)continue;/* the shelves slide here */if(!b.freeAt(x,z,3)||mine.some(m=>Math.hypot(m[0]-x,m[1]-z)<gap))continue;let ok=true;for(let r=0;r<=3&&ok;r+=.75)for(let e=0;e<8&&ok;e++)ok=!b.wade(x+Math.cos(e*P/4)*r,z+Math.sin(e*P/4)*r);
  if(!ok||keep.some(([X,Z,r])=>Math.hypot(X-x,Z-z)<r+1.4)||was.some(p=>!['paper','drip','lamp'].includes(p.t)&&!(p.hy&&!p.wall)&&Math.hypot(p.x-x,p.z-z)<3.3))continue;
  const s=Math.sin(a),c=Math.cos(a);for(const[t,X,Z,e]of sets[Math.floor(R()*sets.length)])b.add(t,x+c*X+s*Z,z-s*X+c*Z,a+e);mine.push([x,z]);}}
export const EXTRA={
 bounce:b=>({pads:PADS.map(l=>many(b,'trampad',l.length))}),
 tilt:b=>({balls:many(b,'steelball',3)}),
 dance:b=>({lights_:many(b,'dsafe',24),flash_:many(b,'dhit',1)}),
 laser:b=>({lasers:Array.from({length:19},()=>b.mover('las_L',20,60)),relics:[0,1,2].map(i=>b.mover('relic'+i,20,14))}),
 glass:(b,o)=>({blooms:many(b,'bloom',o.beds.reduce((a,q)=>a+q.goals.length,0))}),
 fire:b=>({blazes:many(b,'blaze',17),ash:many(b,'smoulder',14),foam:b.mover('foam',60,60)}),
 mine:b=>({cart:b.mover('minecart',60,46),ores:many(b,'orelamp',7)}),
 core:b=>({rods:many(b,'corerod',4),lamps_:many(b,'rodlamp',4)}),
 yard:b=>({heads:many(b,'towerhead',4),pools_:many(b,'spotpool',4)}),
 line:b=>({tins:many(b,'tin0',12)}),
 diner:b=>({patty:many(b,'pattyraw',2),hand:b.mover('foodraw',36,20),orders:many(b,'foodburger',5)}),
 school(b,o){const l=b.props.filter(p=>/^subject/.test(p.t)).sort((a,c)=>a.t<c.t?-1:1);l.forEach(p=>b.moves(p));return{subjects:l,doorsign:l.map(p=>({at:[p.x,p.z],a:p.a}))};},
 stacks(b){const{rows,places,x0,w,z,deep}=STACK;if(!b.sub)return{bays:Array.from({length:rows},()=>many(b,'stackbay',places-1))};
  // Underneath, the shelves have stopped for good, with a few gaps left open in every row.
  for(let r=0;r<rows;r++)for(let p=0;p<places;p++)if(![[1,4,7],[1,5,8],[0,4,8],[1,3,6]][r].includes(p)){b.block(x0+p*w,z(r),x0+(p+1)*w,z(r)+deep);b.add('stackbay',x0+(p+.5)*w,z(r)+deep/2,0);}return{};},
 golf:b=>({ball:b.mover('golfball',60,60),line:b.mover('aimline',60,60),sweeper:many(b,'sweeper',2)}),
 phase:(b,o)=>({blocks_:o.walls.map(w=>b.mover('phwall'+w.col,w.x,w.z,w.a)),prisms:many(b,'prism',5)}),
 fair:b=>({cans:[0,1,2,3,4,5].map(i=>b.mover('can'+[0,0,0,1,1,2][i],60,60)),ducks:many(b,'duck',5),cups_:many(b,'cupp',3),pea:b.mover('pea',60,60),fball:b.mover('fairball',60,60),pole:b.mover('striker',60,60),puck:b.mover('puck',60,60)}),
 freight:(b,o)=>({cargo:o.rooms.map(c=>many(b,'cargo',c.crates.length))}),
 reserve:b=>({popper:b.mover('popper',72,72),wader:b.mover('wader',72,72),lantern:b.mover('lanternback',72,72),lhead:b.mover('lbhead',72,72),moth:b.mover('mothlamp',72,72),shore:clearSpot(b,102,42,.8)}),
 mirror:()=>({}),
 chess:b=>({marks:many(b,'legal',8),men:Object.fromEntries([['king',1],['rook',2],['bishop',1],['queen',1],['knight',1]].map(([k,n])=>[k,many(b,'c_'+k,n)]))}),
 toy:b=>({parcels:many(b,'parcel',3),engine:b.mover('engine',28,28)}),
 moon:b=>({heads:many(b,'dishhead',3)}),
 ship:b=>({crates:many(b,'crate',16),wheel:b.mover('helmwheel',48,88)}),
 gallery:b=>({stands:many(b,'mirrorstand',15),mheads:many(b,'mirrorhead',15),rays:many(b,'ray',170),lamps_:many(b,'emitter',3),crystals:many(b,'catcher',3)}),
 snow(b){b.add('vane',78,90,0);return{boat:b.mover('iceboat',84,84),sock:b.mover('vanehead',78,90),hoops:[b.mover('hoop',84,84),b.mover('hoop',84,84)]};},
 hotel:b=>({beltkey:b.mover('beltkey',20,17)}),
 dark(b,o){o.cranks.forEach(c=>c.off=true);return{plates:[[24,90],[104,50],[90,120]].map(([x,z])=>{const[X,Z]=clearSpot(b,x,z,1.1);return b.add('plate',X,Z,0);})};},
 ocean(b,o){o.beacons.forEach((q,i)=>{const s=[[1.7,.4],[1.6,1.2],[1.6,-1.0],[-1.6,-1.0]][i];b.add('rod',q.x+s[0],q.z+s[1],[Q,Q,Q,-Q][i]);});},
 caves:b=>({ember:b.mover('ember',20,20)}),
 suburb:(b,o)=>({mats:o.houses.map(h=>b.add('doormat',h.porch[0],h.porch[1],0)),papers:Array.from({length:8},()=>b.mover('paperroll',10,10))}),
 wheat(b,o){o.crows.forEach(c=>b.moves(c));return{crowno:o.crows.map((c,i)=>b.mover('crowno'+i,c.x,c.z))};},
 rink:b=>({hoops:hoops(b)}),
 sewer(b,o){o.wheels.slice(0,3).forEach(w=>w.off=true);b.props.forEach(p=>{if(p.t==='pump')p.off=true;});return{jugs:[2.6,0,-2.6].map((x,i)=>b.add('jug'+i,19+x,107.6,P))};},
 park(b,o){o.trunks.forEach(t=>{b.moves(t.car);b.moves(t.f);});return{hoops:hoops(b),course:[[21,60.2],[54,45.5],[99.5,45.5],[133,88],[86,132.5],[27,87]]};},
 air(b){const belts=[];const run=(x0,z0,x1,z1,v)=>{const X=x0!==x1,n=Math.round(Math.abs(X?x1-x0:z1-z0)/4);for(let i=0;i<n;i++){const x=X?x0+(i+.5)*4:x0,z=X?z0:z0+(i+.5)*4;b.add('walkway',x,z,X?(v>0?Q:-Q):(v>0?0:P));}belts.push(X?[x0,z0-.72,x1,z0+.72,v,0]:[x0-.72,z0,x0+.72,z1,0,v]);};
  run(36,75,104,75,2.4);run(36,68.2,104,68.2,-2.4);run(116,75,144,75,2.4);run(27,90,27,118,2.4);run(27,126,27,150,2.4);run(127,90,127,118,2.4);run(127,126,127,150,-2.4);return{belts};},
 pools:b=>({ringo:b.mover('ringo',20,10)}),
 frogs:(b,o)=>({flats:o.flats.map(f=>{const mid=f.r.reduce((a,q)=>[a[0]+(q[0]+q[2])/8,a[1]+(q[1]+q[3])/8],[0,0]);return{...f,mid:[(f.r[0][0]+f.r[0][2])/2,(f.r[0][1]+f.r[0][3])/2],fur:b.props.filter(p=>['sofa','tvset','table','bed','nightstand','chair','bathtub','bookcase','armchair'].includes(p.t)&&f.r.some(q=>p.x>q[0]&&p.x<q[2]&&p.z>q[1]&&p.z<q[3]))};})}),
};
