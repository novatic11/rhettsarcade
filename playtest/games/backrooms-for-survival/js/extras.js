// Things the reworked tasks need, added after a level's plan is finished so its baked light stays right.
// Movers are placed, turned and hidden by the rules while the game runs.
import {KIND} from './props-exits.js';
import {exitKind} from './tree.js';
const Q=Math.PI/2,P=Math.PI;
export function clearSpot(b,x,z,r,ok=()=>true){for(let q=0;q<900;q++){const X=x+Math.cos(q)*q*.03,Z=z+Math.sin(q)*q*.03;if(b.freeAt(X,Z,r)&&!b.wade(X,Z)&&!b.props.some(p=>!p.mv&&!p.wall&&Math.hypot(p.x-X,p.z-Z)<r+.5)&&ok(X,Z))return[X,Z];}throw new Error(b.k+': no clear spot at '+x+', '+z);}
const many=(b,t,n)=>Array.from({length:n},()=>b.mover(t,b.ways[0].x,b.ways[0].z));
const hoops=b=>[b.mover('hoop',60,60),b.mover('hoop',60,60)];
// Ways out that were added once a level's light was finished: put on the nearest wall with clear floor in front of it.
const MORE={city:[['train',84,84]],air:[['train',84,130]],hotel:[['mirror',72,40],['snow',120,72]],doors:[['mirror',20,60],['chess',100,60]],attic:[['toy',60,100]],arcade:[['toy',100,76]],elec:[['moon',72,20]],pools:[['moon',84,150],['ship',20,60]],ocean:[['ship',72,100]],mall:[['gallery',84,30]]};
export function more(b){for(const[to,x,z]of MORE[b.k]||[]){const kind=exitKind(b.k,to),K={...KIND[kind]},S=b.zoneN/4;if(kind==='ladder')K.wide=1.9;let best=null,bd=1e9;
  for(let r=0;r<70&&!best;r+=2)for(let i=0;i<20;i++){const X=x+Math.cos(i*P/10)*r,Z=z+Math.sin(i*P/10)*r;if(X<4||Z<4||X>S-4||Z>S-4||b.at(Math.floor(X*4),Math.floor(Z*4))!==0)continue;for(const a of[0,Q,P,-Q]){let f;try{f=b.face(X,Z,a,K.wide,K.out+1.6);}catch{continue;}
    const d=Math.hypot(f[0]-x,f[1]-z),s=Math.sin(a),c=Math.cos(a);if(d>=bd||b.ways.some(w=>Math.hypot(w.x-f[0],w.z-f[1])<6)||b.gates.some(g=>Math.hypot(g.x-f[0],g.z-f[1])<4))continue;
    // Nothing may stand in the way out, or in the path to it.
    if(b.props.some(p=>{if(['paper','lamp','doormat','puddle'].includes(p.t)||p.hy&&b.k!=='mall')return false;const u=(p.x-f[0])*s+(p.z-f[1])*c,v=(p.x-f[0])*c-(p.z-f[1])*s;return u>-.3&&u<K.out+2.6&&Math.abs(v)<K.wide+.7;}))continue;bd=d;best=[...f,a];}}
  if(!best)throw new Error(b.k+': no room for a way to '+to);b.way(to,...best);}}
export const EXTRA={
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
