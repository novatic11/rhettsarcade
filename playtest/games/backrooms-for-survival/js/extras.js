// Things the reworked tasks need, added after a level's plan is finished so its baked light stays right.
// Movers are placed, turned and hidden by the rules while the game runs.
import {STACK} from './levels3.js';
import {KIND} from './props-exits.js';
import {exitKind} from './tree.js';
const Q=Math.PI/2,P=Math.PI;
export function clearSpot(b,x,z,r,ok=()=>true){for(let q=0;q<900;q++){const X=x+Math.cos(q)*q*.03,Z=z+Math.sin(q)*q*.03;if(b.freeAt(X,Z,r)&&!b.wade(X,Z)&&!b.props.some(p=>!p.mv&&!p.wall&&Math.hypot(p.x-X,p.z-Z)<r+.5)&&ok(X,Z))return[X,Z];}throw new Error(b.k+': no clear spot at '+x+', '+z);}
const many=(b,t,n)=>Array.from({length:n},()=>b.mover(t,b.ways[0].x,b.ways[0].z));
const hoops=b=>[b.mover('hoop',60,60),b.mover('hoop',60,60)];
// Ways out that were added once a level's light was finished: put on the nearest wall with clear floor in front of it.
const MORE={city:[['train',84,84],['stacks',120,40],['beams',40,130]],air:[['train',84,130],['freight',120,30],['beams',40,30]],hotel:[['mirror',72,40],['snow',120,72],['loop',30,110]],doors:[['mirror',20,60],['chess',100,60],['minute',60,110]],attic:[['toy',60,100]],arcade:[['toy',100,76],['phase',20,40]],elec:[['moon',72,20],['core',110,120]],pools:[['moon',84,150],['ship',20,60]],ocean:[['ship',72,100]],mall:[['gallery',84,30],['fair',30,84]],office:[['school',72,20],['loop',20,120]],rink:[['school',60,100],['diner',20,60]],gallery:[['stacks',84,40]],suburb:[['golf',100,100],['diner',40,40]],park:[['golf',72,20],['yard',72,120]],wheat:[['fair',110,40]],toy:[['fair',60,14],['line',100,100]],ship:[['freight',24,48]],sewer:[['freight',72,30],['mine',30,80]],hedge:[['reserve',40,120]],snow:[['reserve',120,130],['ice',30,120]],caves:[['reserve',100,100],['mine',40,110]],freight:[['ice',70,20],['line',24,30]],reserve:[['yard',120,72]],moon:[['phase',90,60]],train:[['minute',84,20]]};
export function more(b){for(const[to,x,z]of MORE[b.k]||[]){const kind=exitKind(b.k,to),K={...KIND[kind]},S=b.zoneN/4;if(kind==='ladder')K.wide=1.9;let best=null,bd=1e9;
  for(let r=0;r<70&&!best;r+=2)for(let i=0;i<20;i++){const X=x+Math.cos(i*P/10)*r,Z=z+Math.sin(i*P/10)*r;if(X<4||Z<4||X>S-4||Z>S-4||b.at(Math.floor(X*4),Math.floor(Z*4))!==0)continue;for(const a of[0,Q,P,-Q]){let f;try{f=b.face(X,Z,a,K.wide,K.out+1.6);}catch{continue;}
    const d=Math.hypot(f[0]-x,f[1]-z),s=Math.sin(a),c=Math.cos(a);if(d>=bd||b.ways.some(w=>Math.hypot(w.x-f[0],w.z-f[1])<6)||b.gates.some(g=>Math.hypot(g.x-f[0],g.z-f[1])<4))continue;
    // Nothing may stand in the way out, or in the path to it.
    if(b.props.some(p=>{if(['paper','lamp','doormat','puddle'].includes(p.t)||p.hy&&b.k!=='mall')return false;const u=(p.x-f[0])*s+(p.z-f[1])*c,v=(p.x-f[0])*c-(p.z-f[1])*s;return u>-.3&&u<K.out+2.6&&Math.abs(v)<K.wide+.7;}))continue;bd=d;best=[...f,a];}}
  // Open ground has no flat walls, so there it brings a piece of wall of its own.
  if(!best){for(let r=0;r<60&&!best;r+=2)for(let i=0;i<20&&!best;i++){const X=Math.round(x+Math.cos(i*P/10)*r),Z=Math.round(z+Math.sin(i*P/10)*r);if(X<8||Z<8||X>S-8||Z>S-8||!b.freeAt(X,Z,K.wide+1.6)||b.pool[Z*4*b.zoneN+X*4]||b.ways.some(w=>Math.hypot(w.x-X,w.z-Z)<8)||b.props.some(p=>Math.hypot(p.x-X,p.z-Z)<K.wide+K.out+1.8))continue;best=[X,Z];}
   if(!best)throw new Error(b.k+': no room for a way to '+to);b.stand(to,...best,[0,Q,P,-Q][Math.floor((best[0]+best[1])%4)]);continue;}b.way(to,...best);}}
export const EXTRA={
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
