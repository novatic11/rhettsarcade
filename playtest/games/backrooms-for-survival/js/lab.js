// Halvard Institute, 17 October 1991, mid-morning. The prologue's map, in the same format as Level 0, with its own
// baked light: node scripts/survival/bake.mjs 256 lab
// The taped-off chamber keeps the layout of the Lab 4 test chamber in Backrooms for Science, four years before that game.
import {N,T,H} from './map.js';
export const SUN=[.45,.42,.79].map(v=>v/Math.hypot(.45,.42,.79)),WIN={w:2.8,y0:.95,y1:2.45};
export function buildLab(){
 const g=new Uint8Array(N*N).fill(1),at=(x,z)=>x<0||z<0||x>=N||z>=N?1:g[z*N+x],cut=(x0,z0,x1,z1,v=0)=>{for(let z=z0*4;z<z1*4;z++)for(let x=x0*4;x<x1*4;x++)g[z*N+x]=v;};
 const rooms=[['hall',14,46,78,49],['office',14,49.25,29.75,60],['main',30,49.25,54,65],['rest',54.25,49.25,68,60],['lobby',68.25,49.25,78,62],['pump',14,35,27,45.75],['stores',27.25,36,38.75,45.75],['coil',39,37.75,49,45.75],['bay',49.25,35,61,45.75],['archive',61.25,36,70,45.75]].map(([n,x0,z0,x1,z1])=>{cut(x0,z0,x1,z1);return{n,x0,z0,x1,z1};});
 for(const[x0,x1,s]of[[21,22.25,1],[36,37.5,1],[47,48.5,1],[60,61.25,1],[71,75,1],[20,21.25,0],[32,33.25,0],[43,45,0],[54,56,0],[65,66.25,0]])cut(x0,s?49:45.75,x1,s?49.25:46,2);
 cut(29.75,54,30,55.25,2);cut(54,54,54.25,55.25,2);
 for(const x of[36,42,48])for(const z of[54.5,60])cut(x-.25,z-.25,x+.25,z+.25,1);
 const props=[],Q=Math.PI/2,P=Math.PI,add=(t,x,z,a=0,o={})=>{const p={t,x,z,a,s:(props.length*.618+.13)%1,v:0,far:1,...o};props.push(p);return p;};
 // Windows along the south side, each one a patch of daylight.
 const windows=[];for(const[x0,n,z]of[[15.4,5,60],[31.6,7,65],[55.6,4,60],[69.5,3,62]])for(let i=0;i<n;i++){const x=x0+1.4+i*3.05;windows.push({x,z});add('window',x,z,P);}
 // Office. Your desk is the first one on the left.
 const desk=add('desk',16.6,49.72);add('pc',16.6,49.72);const compass=add('compass',17.08,49.9,.3);add('chair',16.5,50.75,P+.3);
 for(const[x,z,a,pc]of[[25,49.72,0,1],[18.2,55.4,0,1],[18.2,54.6,P,1],[23.6,55.4,0,1],[23.6,54.6,P,0]]){add('desk',x,z,a);if(pc)add('pc',x,z,a);add('chair',x+Math.sin(a)*1+.1,z+Math.cos(a)*1,a+P+.2);}
 for(const z of[50.2,50.7,51.2])add('cabinet',14.36,z,Q);add('board',14,54.6,Q);add('calendar',18.2,49.25);add('notice',29.75,51.6,-Q);add('bin',17.9,49.65);add('plant',14.5,59.3);add('plant',29.2,59.3);add('clock',23.4,49.25);
 // The resonance lab: rows of worktops, and the tuning frame in the middle.
 const reson=add('resonator',42,57.3);for(const[x,z]of[[33.6,52.6],[33.6,57.2],[33.6,61.4],[50.3,52.6],[50.3,57.2],[50.3,61.4]]){add('worktop',x,z);add('stool',x-.6,z+.85);add('stool',x+.7,z-.85);}
 add('rack',53.62,50.6,-Q);add('rack',53.62,51.26,-Q);add('shelf',32.2,49.56);add('shelf',34,49.56);add('shelf',51.2,49.56);add('board',42,49.25);add('poster',39.4,49.25);add('extinguisher',45.4,49.25);add('clock',44.6,49.25);add('plant',30.6,64.2);add('plant',53.4,64.2);
 // Break room and lobby.
 for(const[x,z]of[[57.4,55.6],[61.4,57],[65,54.4]]){add('table',x,z);add('chair',x,z+1,P);add('chair',x-1,z-.3,1.4);add('chair',x+1,z-.4,-1.7);}
 add('vending',67.58,51,-Q);add('vending',67.58,52,-Q);add('counter',56.5,49.62);add('counter',58.6,49.62);add('notice',64,49.25);add('bin',67.6,53);add('plant',67.4,59.3);
 add('counter',75.8,54,-Q);add('logo',78,54,-Q);add('plant',77.4,49.8);add('plant',68.8,61.3);add('plant',77.4,61.3);add('chair',69,55.4,Q);add('chair',69,56.2,Q);add('door',68.25,59.6,Q);
 // The sealed chamber. Forward from the doorway is -z; the plate sits five metres in.
 const tape=add('tape',44,45.9);add('coil',44,40.75);add('console',48.45,42.75,-Q);add('shelf',39.32,41.75,Q);add('board4',42,37.75);add('coilring',46.8,38.02,-.1);add('coilpost',45.6,43.2,.9);add('ladder',40.4,38.3,.2);add('case',46.9,40.2,.5);add('boxes',47.9,38.7,2.6);add('caution',40.6,45.75,P);add('caution',42.2,46,0);add('coilsign',46.1,46);
 // Stores and the loading bay.
 const shelf=add('rackshelf',30.4,36.33);add('shelf',33.4,36.33);add('shelf',35.4,36.33);add('shelf',38.42,39.5,-Q);add('shelf',38.42,41.4,-Q);add('shelf',27.58,41,Q);add('boxes',28.4,44.9,1);add('boxes',37.6,44.8,2);
 const cases=[[52.4,38.4,.3],[53.7,38,-.2],[56.6,38.6,1.4]].map(([x,z,a])=>add('case',x,z,a)),placed=[-.6,0,.6].map(o=>add('caseup',30.4+o,36.33,0,{off:true}));
 add('shutter',52.6,35);add('shutter',57.4,35);add('boxes',60.2,36,2.2);add('boxes',60.1,44.6,-1);add('box',58.6,44.9,.4);add('boxes',50.1,44.7,1);
 // Archive and pump room.
 for(let k=0;k<5;k++)add('rack',62.4+k*.66,36.36);for(let k=0;k<4;k++)add('rack',69.62,38+k*.66,-Q);for(const z of[39.4,41.2])add('shelf',61.58,z,Q);add('desk',68.5,45.28,P);add('pc',68.5,45.28,P);add('chair',68.4,44.3);
 add('pump',18,39);add('pump',18,42);add('pump',22.6,39);add('pump',22.6,42);add('tank',14.7,35.7);add('tank',26.3,35.7);add('pipes',17,35);add('pipes',22,35);
 const valves=[[14,40.4,Q],[20.3,35,0],[27,40.8,-Q]].map(([x,z,a])=>add('valve',x,z,a));
 // Corridor.
 for(const[x,z,a]of[[14,47.5,Q],[78,47.5,-Q],[24.6,46,0],[73,46,0],[33,49,P],[66,49,P]])add('door',x,z,a);
 for(const[n,x,z,a]of[['banner',36,46,0],['banner',56.8,49,P],['s_pump',20.6,46,0],['s_stores',32.6,46,0],['s_lab',44,46,0],['s_bay',55,46,0],['s_archive',65.6,46,0],['s_office',21.6,49,P],['s_main',36.75,49,P],['s_main',47.75,49,P],['s_rest',60.6,49,P]]){const p=add(n,x,z,a);p.above=n[1]==='_';}
 add('cooler',39.4,48.7,P);add('extinguisher',29,46);add('extinguisher',51.5,49,P);add('poster',50,46);add('notice',26.6,49,P);add('plant',14.5,46.4);add('plant',77.5,48.6);add('clock',58.6,46);
 const marks=[[39,62.6],[73,58.4],[65.6,40]].map(([x,z])=>add('mark',x,z));
 for(const x of[17,31,41,53,63,70])add('vent',x,49,P);for(const[x,z,a]of[[20,49.25,0],[38,49.25,0],[62.4,49.25,0],[28,46,0],[59.8,46,0],[36,45.75,P],[24,45.75,P]])add('outlet',x,z,a);
 // Ceiling lights, evenly spread and snapped to the ceiling grid, then daylight.
 const lights=[],src=[{x:-999,z:-999,k:'none'},{x:-999,z:-999,k:'none'}];
 for(const[n,nx,nz]of[['hall',15,1],['office',4,3],['main',6,4],['rest',3,2],['lobby',3,3],['pump',3,2],['stores',3,2],['coil',2,2],['bay',3,2],['archive',2,2]]){const r=rooms.find(r=>r.n===n);for(let i=0;i<nx;i++)for(let k=0;k<nz;k++){
  const cx=Math.round((r.x0+(r.x1-r.x0)*(i+.5)/nx)/.6-1),cz=Math.round((r.z0+(r.z1-r.z0)*(k+.5)/nz)/.6-.5),l={x:(cx+1)*.6,z:(cz+.5)*.6,y:H,cx,cz,n:[0,-1,0],u:[.6,0,0],v:[0,0,.3],id:0,gain:.8};
  let clear=true;for(let a=Math.floor((l.x-.62)*4);a<=(l.x+.62)*4;a++)for(let b=Math.floor((l.z-.32)*4);b<=(l.z+.32)*4;b++)if(at(a,b))clear=false;if(!clear)continue;
  if((n==='hall'&&(i===3||i===11))||(n==='pump'&&i===2&&k===1)||(n==='archive'&&i===1&&k===1)){src.push({x:l.x,z:l.z,k:'tube'});l.id=src.length;l.gain=1;}if(n==='coil'&&i===0&&k===1){l.id=255;}lights.push(l);}}
 for(const w of windows)lights.push({x:w.x,y:(WIN.y0+WIN.y1)/2,z:w.z-.05,n:[0,0,-1],u:[WIN.w/2,0,0],v:[0,(WIN.y1-WIN.y0)/2,0],id:0,gain:.2,off:1,day:1});
 const freeAt=(x,z,r)=>{for(let k=Math.floor((z-r)/T);k<=(z+r)/T;k++)for(let i=Math.floor((x-r)/T);i<=(x+r)/T;i++)if(at(i,k))return false;return true;};
 return{lab:true,g,rooms,props,lights,src,windows,wet:[],spawn:[19.6,52.6],at,freeAt,sites:[],exits:[],water:[],lamp:[-99,-99],desk,compass,reson,tape,shelf,cases,placed,valves,marks};
}
