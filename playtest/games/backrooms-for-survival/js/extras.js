// Things the reworked tasks need, added after a level's plan is finished so its baked light stays right.
// Movers are placed, turned and hidden by the rules while the game runs.
const Q=Math.PI/2,P=Math.PI;
export function clearSpot(b,x,z,r,ok=()=>true){for(let q=0;q<900;q++){const X=x+Math.cos(q)*q*.03,Z=z+Math.sin(q)*q*.03;if(b.freeAt(X,Z,r)&&!b.wade(X,Z)&&!b.props.some(p=>!p.mv&&!p.wall&&Math.hypot(p.x-X,p.z-Z)<r+.5)&&ok(X,Z))return[X,Z];}throw new Error(b.k+': no clear spot at '+x+', '+z);}
const hoops=b=>[b.mover('hoop',60,60),b.mover('hoop',60,60)];
export const EXTRA={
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
