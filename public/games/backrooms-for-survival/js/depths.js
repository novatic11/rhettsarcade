// The two places below Level 0, in the same map format, each with its own baked light:
//   node scripts/survival/bake.mjs 256 store     node scripts/survival/bake.mjs 256 works
// Both are a chain of areas joined by gates. Every area has one idea of its own, and quiet ones sit between tense ones.
// gates[k] opens the way from areas[k] to areas[k+1]; creature is null where nothing hunts you.
import {N as N0,T,H,rng,topOf} from './map.js';
const Q=Math.PI/2,P=Math.PI;
export function base(N=N0,hi=null){
 const g=new Uint8Array(N*N).fill(1),at=(x,z)=>x<0||z<0||x>=N||z>=N?1:g[z*N+x];
 const cut=(x0,z0,x1,z1,v=0)=>{for(let z=Math.round(z0*4);z<Math.round(z1*4);z++)for(let x=Math.round(x0*4);x<Math.round(x1*4);x++)g[z*N+x]=v;};
 const freeAt=(x,z,r)=>{for(let k=Math.floor((z-r)/T);k<=(z+r)/T;k++)for(let i=Math.floor((x-r)/T);i<=(x+r)/T;i++)if(at(i,k))return false;return true;};
 const props=[],add=(t,x,z,a=0,o={})=>{const p={t,x,z,a,s:(props.length*.618+.13)%1,v:0,far:1,...o};props.push(p);return p;};
 const lights=[],src=[{x:-999,z:-999,k:'none'},{x:-999,z:-999,k:'none'}],gates=[];
 // A ceiling panel, snapped to the 0.6 m grid. kind: 0 steady, 255 dead, 'tube' its own flickering source.
 const lamp=(x,z,kind=0,gain=1)=>{const cx=Math.round(x/.6-1),cz=Math.round(z/.6-.5),l={x:(cx+1)*.6,z:(cz+.5)*.6,y:hi?topOf(hi[Math.floor(cz*2.4+1.2)*N+Math.floor((cx+1)*2.4)]):H,cx,cz,n:[0,-1,0],u:[.6,0,0],v:[0,0,.3],id:0,gain};
  for(let a=Math.floor((l.x-.62)*4);a<=(l.x+.62)*4;a++)for(let b=Math.floor((l.z-.32)*4);b<=(l.z+.32)*4;b++)if(at(a,b))return null;
  if(kind==='tube'&&src.length<15){src.push({x:l.x,z:l.z,k:'tube'});l.id=src.length;}else if(kind===255)l.id=255;lights.push(l);return l;};
 // A doorway through a wall 0.25 m thick: alongX says which way the wall runs.
 const gate=(x,z,w,alongX)=>{const r=alongX?[x-w/2,z,x+w/2,z+.25]:[x,z-w/2,x+.25,z+w/2];cut(...r,2);gates.push({x:(r[0]+r[2])/2,z:(r[1]+r[3])/2,a:alongX?0:Q,w,r});};
 // Overhead pipes and cable tray in 2 m lengths.
 const run=new Set(),mains=(x0,z0,x1,z1)=>{const v=x0===x1,L=v?z1-z0:x1-x0;for(let k=0;k<Math.floor(L/2+.01);k++){const s=k*2+1,x=v?x0:x0+s,z=v?z0+s:z0,key=v+Math.round(x)+','+Math.round(z);if(run.has(key))continue;run.add(key);add('mains',x,z,v?Q:0);}};
 // Where a run stops in the open, its pipes turn up into the ceiling.
 const risers=()=>{for(const p of props.filter(p=>p.t==='mains'))for(const s of[-1,1]){const c=Math.round(Math.cos(p.a)),n=Math.round(Math.sin(p.a)),ex=p.x+c*s,ez=p.z-n*s,on=(d,o)=>at(Math.floor((ex+c*s*d+n*o)*4),Math.floor((ez-n*s*d+c*o)*4));
  if(props.some(q=>q!==p&&q.t==='mains'&&q.a===p.a&&Math.abs(q.x-ex-c*s)<.6&&Math.abs(q.z-ez+n*s)<.6))continue;if(on(.1,.74)===1&&on(.1,.36)===1)continue;add('riser',ex,ez,s>0?p.a:p.a+Math.PI).flip=s<0;}};
 // Tunnels 2 m wide along a line of points.
 const line=(...p)=>{for(let i=1;i<p.length;i++){const[a,b]=p[i-1],[c,d]=p[i];cut(Math.min(a,c)-1,Math.min(b,d)-1,Math.max(a,c)+1,Math.max(b,d)+1);if(c!==a)mains(Math.min(a,c)-1,b,Math.max(a,c)+1,b);if(d!==b)mains(a,Math.min(b,d)-1,a,Math.max(b,d)+1);}};
 return{g,at,cut,freeAt,props,add,lights,src,lamp,gate,gates,line,mains,risers};}
// A battery lantern: its own light source, so it stays on when the mains go.
export const lantern=(b,x,z)=>{b.add('lantern',x,z,x);b.src.push({x,z,k:'lantern'});b.lights.push({x,y:1.9,z,n:[0,-1,0],u:[.3,0,0],v:[0,0,.3],id:b.src.length,gain:2.6,off:1});};
export const done=(b,o)=>{for(const g of b.gates)g.prop=b.add(g.t||'gate'+g.w*10,g.x,g.z,g.a);return{deep:true,g:b.g,at:b.at,freeAt:b.freeAt,props:b.props,lights:b.lights,src:b.src,gates:b.gates,rooms:[],windows:[],sites:[],exits:[],water:[],wet:[],lamp:[-99,-99],...o};};

export function buildStore(){
 const b=base(),{cut,add,lamp,gate,freeAt}=b,R=rng(41);
 // 1 Garage: wide, calm and wet. Follow the dead cable to the generator.
 cut(6,64,44,90);for(let z=70;z<88;z+=8)for(let x=13;x<42;x+=8)cut(x-.5,z-.5,x+.5,z+.5,1);
 cut(6,52,18,63.75);cut(10,63.75,12.5,64,2);const gen=add('pump',9,55.4,.2);add('tank',7.2,53.2);add('tank',7.2,57.4);add('pipes',12,52);
 for(const[x,z]of[[20,66],[28,81],[42,88],[8,72],[14.6,78.8],[38.6,70.6],[7.2,88.6],[8.3,88.2],[7.4,87.2],[30.4,64.9],[42.6,65.2]])add('boxes',x,z,R()*6);
 for(const[x,z]of[[17,68],[33,68],[25,75],[41,75],[9,83],[17,84],[33,84]])lamp(x,z,x===25?'tube':0,1.2);lamp(12,58,0,.9);
 // 2 Aisles: tall racking and the first blackout. Lanterns are the safe ground.
 gate(44,76,3.5,false);cut(44.25,60,90,90);
 for(const z of[65,71,77,83])for(let x=50;x<88;x+=2.05){if(Math.abs(x-60)<1.6||Math.abs(x-73)<1.6||R()<.12||Math.abs(x-80)<3&&z===65)continue;add('rackshelf',x,z,R()<.5?0:P);if(R()<.22)add('boxes',x+(R()-.5)*1.4,z+1,R()*6);}
 const lanterns=[[47,62.5],[62,68],[76,74],[56,80],[70,87],[88,68]],levers=[add('breaker',90,80,-Q),add('breaker',58,90,P)];
 for(const[x,z]of[[47,76],[54,68],[66,68],[80,68],[54,74],[70,80],[84,80],[60,86],[76,87]])lamp(x,z,0,1.15);
 // 3 Offices: nothing hunts you here. Read the shift log and work out the dock code.
 gate(80,59.75,3,true);cut(56,49,90,52);for(const[x0,x1]of[[56,64],[64.25,74],[74.25,90]])cut(x0,42,x1,48.75);for(const[x0,x1]of[[56,70],[70.25,90]])cut(x0,52.25,x1,59.75);
 for(const x of[60,69,82])cut(x-.75,48.75,x+.75,49,2);for(const x of[63,80])cut(x-.75,52,x+.75,52.25,2);
 for(const[x,z,a]of[[58,43,0],[61,43,0],[67,43,0],[72,43,0],[78,43,0],[86,43,0],[60,58.9,P],[66,58.9,P]]){add('desk',x,z,a);add('pc',x,z,a);add('chair',x+.1,z+Math.cos(a),a+P);}
 for(const z of[45,46,47])add('cabinet',89.6,z,-Q);add('board',69,42);add('calendar',84,42);add('clock',64,59.75,P);const clues=[add('note11',69.5,42),add('note21',84.34,42),add('note31',64,59.75,P)];const code=add('dials',56,50,Q);
 for(const[x,z]of[[60,50.4],[70,50.4],[82,50.4],[60,45],[69,45],[78,45],[86,45],[63,56],[76,56],[84,56]])lamp(x,z,0,.85);
 // 4 Loading dock: stacked freight makes lanes, and the Hound lives here. Hold its eye and it backs down.
 gate(55.75,51,2,false);cut(20,32,55.75,59.5);
 for(const[x0,z0,x1,z1]of[[27,37,34,40],[40,36,43,45],[27,45,30,54],[36,49,46,52],[49,39,51,46]])cut(x0,z0,x1,z1,1);
 for(const z of[37,46,55])add('shutter',20,z,Q);for(const[x,z]of[[24,57],[47,57.6],[53,34],[37,43],[33,57],[26.3,41],[34.7,38.4],[26.3,50],[46.8,50],[39.3,42],[43.7,38],[51.8,43]])add('boxes',x,z,R()*6);
 const winch=[add('valve',38,32),add('valve',45,59.5,P)];for(const[x,z]of[[24,35],[37,34],[53,37],[24,49],[33,47],[46,48],[53,55],[40,56],[28,57]])lamp(x,z,0,1.05);
 // 5 Lift hall: long, columned and nearly dark. Stay by the lanterns while the lift comes down.
 gate(26,31.75,3.5,true);cut(20,6,62,31.75);for(let z=12;z<30;z+=6)for(let x=28;x<60;x+=7)cut(x-.4,z-.4,x+.4,z+.4,1);
 const call=add('fusebox',55.4,6);
 // 6 Cold store: walls of insulated panels, no creature, and a compass that will not settle. Posters show the way.
 gate(62,20,2.5,false);cut(62.25,6,90,41.5);const wall=(x0,z0,x1,z1)=>cut(x0,z0,x1,z1,1);
 wall(67,6,67.25,24);wall(67,28,67.25,41.5);wall(72,11,72.25,41.5);wall(77,6,77.25,31);wall(77,35,77.25,41.5);wall(82,10,82.25,41.5);wall(86.25,6,86.5,20);wall(72.25,20,74.5,20.25);wall(79.75,26,82,26.25);wall(62.25,30,65,30.25);
 const marks=[[62.25,24,Q],[72,26,-Q],[72,11.5,-Q],[77,14,-Q],[77,30.4,-Q],[82,30,-Q],[82,10.6,-Q],[86.25,16,-Q]].map(([x,z,a])=>add('poster',x,z,a)),lift={x:88,z:6,a:0,n:[0,1]};add('shutter',88,6);for(const[x,z]of[[64.8,20],[69.6,26],[69.6,9],[74.6,9],[74.6,33],[79.6,33],[79.6,8.4],[84.2,14],[84.2,24],[88.2,24],[88.2,9]])lamp(x,z,0,.7);const last=[[31.5,27],[38.5,15],[45.5,21],[52.5,12],[57,9]];
 for(const[x,z]of[[24,28],[34,20],[48,27],[58,8.4]])lamp(x,z,0,.8);
 for(const[x,z]of[...lanterns,...last])lantern(b,x,z);
 return done(b,{name:'store',spawn:[41,82],yaw:Q,wet:[[24,79,6],[36,71,4.5],[12,74,4],[66,74,3.5],[46,40,4],[38,24,5]],gen,levers,clues,code,winch,lift,call,marks,lanterns:[...lanterns,...last],
  areas:[{n:'garage',at:[24,80],creature:null},{n:'aisles',at:[66,74],creature:'duller'},{n:'offices',at:[74,50.5],creature:null},{n:'dock',at:[48,55],creature:'hound'},{n:'hall',at:[40,25],creature:'duller'},{n:'cold',at:[64.8,20],creature:null}],dens:{aisles:[[88,62],[46,88]],dock:[[23,34],[53,58]],hall:[[22,8],[60,30]]}});
}

export function buildWorks(){
 const b=base(),{cut,add,lamp,gate,line,mains}=b,R=rng(77);
 // 1 Service tunnels: only noise and heat, to learn the place.
 cut(76,79,87,90);line([76,85],[60,85],[60,74],[52.25,74]);line([68,85],[68,74],[60,74]);add('tank',85.6,80.6);add('boxes',78,88.4,1);for(const[x,z]of[[82,85],[72,85],[60,80],[64,74]])lamp(x,z,x===72?'tube':0,.75);
 // 2 Pump hall: one wheel and one gauge for each pump.
 gate(51,74,2,false);cut(31,64,51,84);for(const x of[36,41,46]){add('pump',x,70,0);add('pump',x,78,P);}for(const z of[66,82])add('tank',32.6,z);const wheels=[36,41,46].map(x=>add('valve',x,64)),gauge=[36,41,46].map(x=>add('gauge0',x,64)),need=[36,41,46].map(x=>add('need1',x+.36,64));add('pipes',41,84,P);for(const[x,z]of[[36,74],[46,74],[41,66.5],[41,81]])lamp(x,z,x===46?'tube':0,.9);
 // 3 Sump: knee-deep water and a live cable that pulses through it.
 gate(43.5,84,2,true);cut(12,84.25,58,92);for(const x of[20,28,36,44,52])cut(x-.3,88,x+.3,88.5,1);add('pipes',30,84.25);add('pipes',50,84.25);
 const strips=[[31,35],[24,28],[17,21]].map(([p,q])=>({x0:p,x1:q,z0:84.25,z1:92,fx:add('livewire',(p+q)/2,88)})),cutoff=add('fusebox',12,88,Q),spare=add('case',55.5,90,.4);for(const[x,z]of[[41,88],[54,88],[30,86],[22,90],[14.4,88]])lamp(x,z,x===22?'tube':0,.8);
 // Moth gallery: they gather on the brightest light. Move it, and they move.
 gate(14.5,82,2,true);line([14.5,83.25],[14.5,83.25]);line([14.5,81],[14.5,79]);cut(8,52,21,80);for(const z of[58,66,74])for(const x of[12,17])cut(x-.3,z-.3,x+.3,z+.3,1);const switches=[[21,57,-Q],[8,70,Q],[8,77.6,Q]].map(([x,z,a])=>add('breaker',x,z,a));for(const[x,z]of[[14.5,55],[14.5,62],[14.5,70],[14.5,77]]){const l=lamp(x,z,'tube',1);if(l)b.src[l.id-1].moth=[x,z];}
 // 4 Dark quarter: no working lights at all, and something that comes to yours.
 gate(14,51.75,2,true);for(const z of[28,37,46])line([14,z],[44.25,z]);for(const x of[14,24,34,44])line([x,28],[x,46]);line([14,46],[14,50.75]);
 const relays=[[34,27,0],[13,37,Q],[44,47,P]].map(([x,z,a])=>add('fusebox',x,z,a));for(const[x,z]of[[19,28],[29,37],[39,46],[24,42]])lamp(x,z,255);
 // 5 The bends: blind corners with a refuge between each. Listen before you turn.
 gate(45.25,37,2,false);line([46.5,37],[54,37],[54,46],[62,46],[62,37],[70,37],[70,52],[80,52],[80,30]);line([62,46],[62,55],[70,55],[70,52]);
 const refuges=[[54,48.5],[60,55],[72.5,37],[82.5,44]];cut(53,47,55,50);cut(71,36,74,38);cut(81,43,84,45);for(const[x,z]of[[50,37],[62,41],[70,46],[80,49],[80,35]])lamp(x,z,x===62?'tube':0,.6);
 // 6 Boiler hall and the run to the hatch.
 gate(80,28.75,2,true);cut(62,8,90,28.75);for(const x of[68,75,82])add('tank',x,12);for(const x of[70,84])add('pump',x,21,Q);const vents=[[66,28.75,P],[90,18,-Q],[75,8,0]].map(([x,z,a])=>add('valve',x,z,a));for(const[x,z]of[[68,24],[86,24],[76,17],[66,11]])lamp(x,z,x===76?'tube':0,1);
 gate(61.75,14,2,false);line([60.75,14],[50,14],[50,20],[38,20],[38,10],[24,10],[24,18],[14,18]);cut(9,14,15,22);const hatch={x:9,z:18,a:Q,n:[1,0]};add('shutter',9,18,Q);for(const[x,z]of[[56,14],[44,20],[31,10],[19,18],[12,18]])lamp(x,z,0,.7);
 mains(31,67.6,51,67.6);mains(31,80.4,51,80.4);mains(9.2,52,9.2,80);mains(12,90.8,58,90.8);mains(62,14.4,90,14.4);mains(62,26,90,26);mains(76,87.4,86,87.4);
 for(const[x,z,a]of[[33,90.9,1],[57,85.4,2],[49.6,82.6,.6],[9.4,53.2,2],[63.6,27.2,1],[88.6,27,.4],[63.4,9.6,3],[77.4,80.4,1]])add('boxes',x,z,a);
 b.risers();for(const p of b.props)if(p.flip)p.t='riserb';
 return done(b,{name:'works',spawn:[84,87],yaw:Q,wet:[[64,85,3],[41,74,4],[50,88,6],[40,88,6],[30,88,6],[20,88,6],[19,46,3],[34,33,3],[62,50,3],[76,24,4]],wheels,gauge,need,strips,cutoff,spare,switches,relays,refuges,vents,hatch,
  areas:[{n:'tunnels',at:[60,82],creature:null},{n:'pumps',at:[43,74],creature:null},{n:'sump',at:[44,88],creature:null},{n:'gallery',at:[14.5,66],creature:'moth'},{n:'dark',at:[29,37],creature:'smiler'},{n:'bends',at:[62,44],creature:'clump'},{n:'boilers',at:[76,25],creature:null},{n:'run',at:[44,20],creature:'clump'}],dens:{dark:[[44,28],[14,28]],bends:[[62,37],[80,52]],run:[[60,14]]}});
}
