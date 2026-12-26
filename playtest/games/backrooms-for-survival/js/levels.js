// Floor plans for the tree of levels, in the same format as depths.js. Each has its own baked light:
//   node scripts/survival/bake.mjs 128 <key>      (keys are in tree.js; "tree" bakes all of them)
// ways[] are the doors to other levels. Rules and tasks live in wild.js.
import {N,H,rng} from './map.js';
import {base,done} from './depths.js';
import {LEVELS} from './tree.js';
const Q=Math.PI/2,P=Math.PI;
function start(k,seed){
 const b=base(),R=rng(seed);b.k=k;b.R=R;b.zone=new Uint8Array(N*N);b.pool=new Uint8Array(N*N);b.ways=[];b.roofed=[];b.roofs=[];
 const fill=(A,x0,z0,x1,z1,v)=>{for(let z=Math.round(z0*4);z<Math.round(z1*4);z++)for(let x=Math.round(x0*4);x<Math.round(x1*4);x++)A[z*N+x]=v;};
 b.paint=(x0,z0,x1,z1,v)=>fill(b.zone,x0,z0,x1,z1,v);b.water=(x0,z0,x1,z1,v=1)=>fill(b.pool,x0,z0,x1,z1,v);
 b.room=(x0,z0,x1,z1,zone=0,v=0)=>{b.cut(x0,z0,x1,z1,v);b.paint(x0,z0,x1,z1,zone);};
 b.block=(x0,z0,x1,z1)=>b.cut(x0,z0,x1,z1,1);
 const T=(x,z)=>b.at(Math.floor(x*4),Math.floor(z*4));
 // A flat piece of wall near (x,z) that faces a, with room in front. Slides along the wall until it fits.
 b.face=(x,z,a,half=.6,deep=1)=>{const nx=Math.round(Math.sin(a)),nz=Math.round(Math.cos(a));for(let k=0;k<72;k++){const s=(k&1?-1:1)*Math.ceil(k/2)*.25,X=x+nz*s,Z=z+nx*s;let d=0;while(d<9&&T(X-nx*d+nx*.01,Z-nz*d+nz*.01)!==1)d+=.125;if(d>=9||!d&&T(X+nx*.13,Z+nz*.13)===1)continue;
   const edge=(v,n)=>(Math.floor((v-n*d+n*.01)*4)+(n>0?1:0))/4,fx=nx?edge(X,nx):X,fz=nz?edge(Z,nz):Z;let ok=true;for(let q=-half;q<=half+.01&&ok;q+=.125){ok=T(fx-nx*.1+nz*q,fz-nz*.1+nx*q)===1;for(let e=.1;e<=deep&&ok;e+=.25)ok=T(fx+nx*e+nz*q,fz+nz*e+nx*q)===0&&!b.pool[Math.floor((fz+nz*e+nx*q)*4)*N+Math.floor((fx+nx*e+nz*q)*4)];}
   if(ok&&!b.props.some(p=>p.wall&&p.a===a&&Math.hypot(p.x-fx,p.z-fz)<half+p.wall+.05))return[fx,fz];}throw new Error(b.k+': no wall at '+x+', '+z);};
 b.wall=(t,x,z,a,half=.4,o={})=>{const[X,Z]=b.face(x,z,a,half);return b.add(t,X,Z,a,{wall:half,...o});};
 b.hang=(...a)=>{try{return b.wall(...a);}catch{return null;}};
 // A door to another level, with its name over it.
 b.way=(to,x,z,a,kind='door')=>{const[X,Z]=b.face(x,z,a,.8,1.4),p=b.add('x'+kind,X,Z,a,{wall:.8,way:to});
  // The sign goes in front of whatever sticks out over the door, or beside a ladder.
  const out={arch:.25,revolve:.82,shutter:.21}[kind]||0,side=kind==='ladder'?-.98:0;b.add('to_'+to,X+Math.sin(a)*out+Math.cos(a)*side,Z+Math.cos(a)*out-Math.sin(a)*side,a);b.ways.push({to,x:X,z:Z,a,prop:p});return p;};
 // The same door on a bit of wall of its own, for open ground.
 b.stand=(to,x,z,a,kind='door')=>{const nx=Math.round(Math.sin(a)),nz=Math.round(Math.cos(a));b.block(x-(nx?.25:1.25),z-(nz?.25:1.25),x+(nx?.25:1.25),z+(nz?.25:1.25));return b.way(to,x+nx*.8,z+nz*.8,a,kind);};
 // A lamp that is a prop: lights the floor under it. src makes it switchable, as number i in the rules' set of lit lamps.
 b.glow=(t,x,z,a=0,{y=1.7,gain=5,r=.2,col,src,c}={})=>{const p=t&&b.add(t,x,z,a);let id=0;if(src!==undefined){b.src.push({x,z,k:'sw',i:src,c});id=b.src.length;}b.lights.push({x,y,z,n:[0,-1,0],u:[r,0,0],v:[0,0,r],id,gain,off:1,col});return p;};
 b.lamps=(x0,z0,x1,z1,dx,dz=dx,{gain=1,dead=0,flick=0,col}={})=>{for(let z=z0;z<=z1;z+=dz)for(let x=x0;x<=x1;x+=dx){const r=R(),l=b.lamp(x,z,r<dead?255:r<dead+flick?'tube':0,gain);if(l&&col)l.col=typeof col==='function'?col(x,z):col;}};
 // Rooms in a grid, joined by doorways. sides says which outer walls get doors too: n e s w.
 b.suite=(x0,z0,x1,z1,nx,nz,{zone=0,sides='',w=1.25,skip=0}={})=>{const X=i=>Math.round((x0+(x1-x0)*i/nx)*4)/4,Z=i=>Math.round((z0+(z1-z0)*i/nz)*4)/4,o=[];
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){const r=[X(i)+(i?.25:0),Z(j)+(j?.25:0),X(i+1),Z(j+1)];b.room(...r,zone);o.push(r);}
  const vdoor=(x,j)=>{const c=(Z(j)+Z(j+1))/2+(R()-.5)*(Z(j+1)-Z(j)-w-1.5);b.cut(x,c-w/2,x+.25,c+w/2,2);b.paint(x,c-w/2,x+.25,c+w/2,zone);},hdoor=(z,i)=>{const c=(X(i)+X(i+1))/2+(R()-.5)*(X(i+1)-X(i)-w-1.5);b.cut(c-w/2,z,c+w/2,z+.25,2);b.paint(c-w/2,z,c+w/2,z+.25,zone);};
  for(let j=0;j<nz;j++)for(let i=1;i<nx;i++)if(R()>=skip)vdoor(X(i),j);for(let j=1;j<nz;j++)for(let i=0;i<nx;i++)if(R()>=skip)hdoor(Z(j),i);
  for(let j=0;j<nz;j++){if(sides.includes('w'))vdoor(x0-.25,j);if(sides.includes('e'))vdoor(x1,j);}for(let i=0;i<nx;i++){if(sides.includes('n'))hdoor(z0-.25,i);if(sides.includes('s'))hdoor(z1,i);}return o;};
 // A maze of corridors with loops. Returns its cells: [x, z, neighbours].
 b.maze=(x0,z0,nx,nz,c,w,{zone=0,loops=.5}={})=>{const id=(i,j)=>j*nx+i,C=Array.from({length:nx*nz},(_,k)=>({x:x0+(k%nx+.5)*c,z:z0+(Math.floor(k/nx)+.5)*c,to:new Set(),i:k%nx,j:Math.floor(k/nx)})),near=q=>[[1,0],[-1,0],[0,1],[0,-1]].map(([a,e])=>[q.i+a,q.j+e]).filter(([a,e])=>a>=0&&e>=0&&a<nx&&e<nz).map(([a,e])=>id(a,e));
  const seen=new Set([0]),st=[0];while(st.length){const k=st[st.length-1],l=near(C[k]).filter(n=>!seen.has(n));if(!l.length){st.pop();continue;}const n=l[Math.floor(R()*l.length)];C[k].to.add(n);C[n].to.add(k);seen.add(n);st.push(n);}
  C.forEach((q,k)=>{if(q.to.size===1&&R()<loops){const l=near(q).filter(n=>!q.to.has(n)),n=l[Math.floor(R()*l.length)];q.to.add(n);C[n].to.add(k);}});
  C.forEach((q,k)=>{b.room(q.x-w/2,q.z-w/2,q.x+w/2,q.z+w/2,zone);for(const n of q.to)if(n>k){const e=C[n];b.room(q.x-w/2,q.z-w/2,e.x+w/2,e.z+w/2,zone);}});return C;};
 // Round and wandering shapes, for caves and fields.
 b.blob=(x,z,r,zone=0,rough=.25)=>{const s=R()*9;for(let j=Math.floor((z-r*1.4)*4);j<=(z+r*1.4)*4;j++)for(let i=Math.floor((x-r*1.4)*4);i<=(x+r*1.4)*4;i++){if(i<6||j<6||i>N-7||j>N-7)continue;const dx=i/4+.125-x,dz=j/4+.125-z,a=Math.atan2(dz,dx);if(Math.hypot(dx,dz)<r*(1+rough*(.5*Math.sin(a*3+s)+.35*Math.sin(a*5+s*2)+.2*Math.sin(a*9+s*3)))){b.g[j*N+i]=0;b.zone[j*N+i]=zone;}}};
 b.trail=(p,q,w=1.4,bend=3,zone=0)=>{const n=Math.ceil(Math.hypot(q[0]-p[0],q[1]-p[1])/.7),s=R()*6,l=Math.hypot(q[0]-p[0],q[1]-p[1]),nx=-(q[1]-p[1])/l,nz=(q[0]-p[0])/l;for(let i=0;i<=n;i++){const t=i/n,o=Math.sin(t*P)*Math.sin(t*5+s)*bend;b.blob(p[0]+(q[0]-p[0])*t+nx*o,p[1]+(q[1]-p[1])*t+nz*o,w,zone,.12);}};
 b.scatter=(ts,n,r,[x0,z0,x1,z1]=[3,3,93,93],zone=-1)=>{for(let q=0,c=0;q<n*60&&c<n;q++){const x=x0+R()*(x1-x0),z=z0+R()*(z1-z0),i=Math.floor(z*4)*N+Math.floor(x*4);if(!b.freeAt(x,z,r+.1)||b.pool[i]||zone>=0&&b.zone[i]!==zone||b.props.some(p=>Math.hypot(p.x-x,p.z-z)<r+(p.way?1.8:p.wall?1.3:p.t==="paper"?.3:1.25)))continue;b.add(typeof ts==='string'?ts:ts[Math.floor(R()*ts.length)],x,z,R()*6.28);c++;}};
 return b;}
// Every space that can be stood in needs to be found by the compass, so the finished map says where the arriving player stands.
const finish=(b,o)=>{const L=LEVELS[b.k],w=b.ways[0],wave=b.pool.slice();for(const g of b.gates)if(g.pool)for(let z=Math.round(g.r[1]*4);z<Math.round(g.r[3]*4);z++)for(let x=Math.round(g.r[0]*4);x<Math.round(g.r[2]*4);x++)b.pool[z*N+x]=0;for(let i=0;i<N;i++)for(let j=0;j<2;j++)b.g[j*N+i]=b.g[(N-1-j)*N+i]=b.g[i*N+j]=b.g[i*N+N-1-j]=1;
 const m=done(b,{name:b.k,wild:L,zone:b.zone,pool:b.pool.some(v=>v)?b.pool:null,ways:b.ways,roofed:b.roofed,roofs:b.roofs,sky:L.sky,wave:b.pool.some(v=>v)?wave:null,areas:[{n:b.k,at:[w.x,w.z],creature:L.who[0]||null}],dens:{},wet:[],folk:[],...o});
 m.arrive=from=>{const e=b.ways.find(q=>q.to===from)||b.ways[0];return{x:e.x+Math.sin(e.a)*1.25,z:e.z+Math.cos(e.a)*1.25,yaw:e.a+P};};const s=m.arrive(null);m.spawn=[s.x,s.z];m.yaw=s.yaw;return m;};
const loc=(p,x,z)=>[p.x+Math.cos(p.a)*x+Math.sin(p.a)*z,p.z-Math.sin(p.a)*x+Math.cos(p.a)*z];
const BUILD={
 elec(b){const{R}=b;b.maze(8,8,10,10,8,2,{loops:.65});
  const H=[[8.5,8.5,23.5,21],[65,8.5,87.5,22],[64,65,87.5,87.5],[8.5,66,29,87.5],[37,37,59,57]];for(const h of H)b.room(...h,1);
  for(const[x0,z0,x1,z1]of H)for(let x=x0+3.5;x<x1-2;x+=4.6)for(let z=z0+4;z<z1-3;z+=4.8)if(R()<.8)b.add(R()<.62?'trafo':'rack',x,z,R()<.5?0:Q);
  const breakers=[[14,8.5,0],[80,8.5,0],[87.5,78,-Q],[15,87.5,P],[48,37,0]].map(([x,z,a])=>b.wall('breaker',x,z,a,.5));
  b.way('works',8.5,17,Q,'hatch');b.way('office',44,11,0,'door');b.way('rink',84,44,-Q,'neon');b.way('doors',20,87.5,P,'door');
  for(const[x,z,a]of[[20,8.5,0],[70,87.5,P],[37,42,Q],[59,52,-Q]])b.hang('pipes',x,z,a,1.1);for(const[x,z,a]of[[12,43,0],[44,75,0],[76,51,0],[59,41,-Q],[23.5,14,-Q],[65,15,Q]])b.hang('danger',x,z,a,.35);
  b.lamps(12,12,84,84,8,8,{gain:.95,dead:.36,flick:.10});for(const h of H)b.lamps(h[0]+2.5,h[1]+2.5,h[2]-2,h[3]-2,6,6,{gain:1.1,flick:.06});
  b.scatter(['boxes','paper','paper','box'],22,.4);return finish(b,{breakers,wet:[[48,60,3],[28,30,3],[70,40,3]]});},
 office(b){const{R}=b;for(const r of[[6,30,90,33],[6,62,90,65],[30,6,33,90],[62,6,65,90]])b.room(...r,1);
  const blocks=[[6,6,29.75,29.75,2,2,'es'],[33.25,6,61.75,29.75,3,2,'esw'],[65.25,6,90,29.75,2,2,'sw'],[6,33.25,29.75,61.75,2,3,'nes'],[65.25,33.25,90,61.75,2,2,'nsw'],[6,65.25,29.75,90,2,2,'ne'],[33.25,65.25,61.75,90,2,2,'new'],[65.25,65.25,90,90,2,2,'nw']],rooms=[];
  for(const[a,c,d,e,nx,nz,s]of blocks)rooms.push(...b.suite(a,c,d,e,nx,nz,{sides:s}));
  b.room(33.25,33.25,61.75,61.75,0);for(const x of[40,47.5,55])for(const[z,v]of[[30,1],[62,1]])b.room(x-1,v&&z===30?33:61.75,x+1,z===30?33.25:62,0,2);
  const cub=[];for(let x=36;x<60;x+=5)for(let z=36.5;z<59;z+=5){b.cut(x,z,x+3.6,z+.25,3);b.cut(x,z,x+.25,z+3.2,3);const d=b.add('desk',x+1.9,z+.85,0);b.add('pc',x+1.9,z+.85,0);if(R()<.7)b.add('chair',x+2+R()*.4,z+1.9,P+R()*.6);cub.push(d);}
  const desks=[];rooms.forEach(([x0,z0,x1,z1],i)=>{const x=(x0+x1)/2,z=(z0+z1)/2;if(R()<.8){const d=b.add('desk',x+R()*2-1,z+R()*2-1,[0,Q,P,-Q][Math.floor(R()*4)]);desks.push(d);if(R()<.6)b.add('pc',d.x,d.z,d.a);const c=loc(d,.1,1.15);b.add('chair',c[0],c[1],d.a+P+.3);}if(R()<.5)b.wall('cabinet',x0+1.4,z0+1,0,.3).wall=.5;if(R()<.5)b.wall('blackout',x,z,[0,P,Q,-Q][i%4],.8);});
  // Eight phones on eight desks well apart; the rules ring four of them.
  const phones=[];for(const[x,z]of[[12,12],[80,12],[12,82],[80,82],[47,47],[18,47],[78,47],[47,16],[47,78]]){const d=desks.concat(cub).filter(q=>!q.phone).sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))[0];d.phone=1;const[X,Z]=loc(d,.42,.10);phones.push(b.add('phone',X,Z,d.a,{desk:d}));}
  b.way('elec',30,8,0,'door');b.way('hotel',6,63.5,Q,'lift');b.way('dark',64,90,P,'door');b.way('frogs',90,31.5,-Q,'door');
  for(const[x,z,a]of[[45,30,0],[70,33,P],[30,45,Q],[65,72,-Q]])b.wall(['vending','notice','cooler','extinguisher'][(x+z)%4|0],x,z,a,.6);
  b.lamps(8,31.5,89,31.5,6,1,{dead:.25,flick:.08});b.lamps(8,63.5,89,63.5,6,1,{dead:.25});b.lamps(31.5,8,31.5,89,6,6,{dead:.3});b.lamps(63.5,8,63.5,89,6,6,{dead:.25});b.lamps(37,36,60,60,6,5,{dead:.2,flick:.05});for(const r of rooms)b.lamp((r[0]+r[2])/2,(r[1]+r[3])/2,R()<.42?255:0,1);
  b.scatter(['paper','paper','paper','bin','box','tile'],46,.3);return finish(b,{phones,dens:{office:[[8,8],[88,88]]}});},
 hotel(b){const{R}=b;for(const r of[[16,16,80,18.5],[16,77.5,80,80],[16,16,18.5,80],[77.5,16,80,80],[46.5,18.5,49.5,34],[46.5,62,49.5,77.5],[18.5,46.5,34,49.5],[62,46.5,77.5,49.5]])b.room(...r,0);
  b.room(34,34,62,62,2);for(const x of[39,57])for(const z of[39,45,51,57])b.block(x-.5,z-.5,x+.5,z+.5);
  // Guest rooms all round the outside. Every third one is locked for good.
  const rooms=[],side=(i,k)=>{const u=17.5+i*10.4;return k===0?[u,5.5,u+8,15.75]:k===1?[80.25,u,90.5,u+8]:k===2?[u,80.25,u+8,90.5]:[5.5,u,15.75,u+8];};
  for(let k=0;k<4;k++)for(let i=0;i<6;i++){const r=side(i,k),c=[(r[0]+r[2])/2,(r[1]+r[3])/2],D=[[c[0],15.75,'h'],[80,c[1],'v'],[c[0],80,'h'],[15.75,c[1],'v']][k],a=[0,-Q,P,Q][k];
   if((i*2+k)%5===4){b.wall('hdoor',k===1?79.5:k===3?16.5:c[0],k===0?16.5:k===2?79.5:c[1],a,.6);continue;}
   b.room(...r,1);if(D[2]==='h')b.room(D[0]-.625,D[1],D[0]+.625,D[1]+.25,1,2);else b.room(D[0],D[1]-.625,D[0]+.25,D[1]+.625,1,2);
   const Z={x:c[0],z:c[1],a:a};b.add('bed',...loc(Z,-1.6,k%2?-3.7:-3.7),a);const n=loc(Z,.15,-4.6),t=b.add('nightstand',n[0],n[1],a);b.glow('tablelamp',n[0],n[1],a,{y:1.1,gain:3.4});b.wall('wardrobe',...loc(Z,3.6,0),a-Q,.6);const w=loc(Z,2.4,3.4);if(R()<.7)b.add('chair',w[0],w[1],R()*6);rooms.push({c,t,a,r,door:[D[0]+(k===1||k===3?.12:0),D[1]+(k===0||k===2?.12:0)]});}
  // Inner rooms: the Beverly Room, a kitchen, a reading room, and the boiler room behind its locked gate.
  b.room(20.5,20.5,44.5,32,2);b.room(46.25,25,46.5,27,2,2);b.room(44.5,25,46.5,27,2);b.room(51.5,20.5,75.5,32,1);b.room(49.5,25,51.5,27,1,2);b.room(20.5,64,44.5,75.5,1);b.room(44.5,69,46.5,71,1,2);b.room(52,64,75.5,75.5,3);b.room(49.5,69,51.75,71.5,3);
  b.gate(51.75,70.25,2.5,false);
  for(let i=0;i<6;i++)b.add('table',24+i*3.6,24+(i%2)*4.4);for(let i=0;i<4;i++){b.add('counter',55+i*3,24,0);}b.wall('cooler',74,28,-Q,.3);for(let i=0;i<5;i++)b.add('shelf',24+i*4,68,Q);b.add('armchair',42,72,-2);b.add('armchair',42.4,66.4,-1);
  for(const[x,z]of[[56,68],[63,68],[70,68]])b.add('tank',x,z);b.wall('pipes',62,75.5,P,1.2);b.wall('valve',74,75.5,P,.4);
  const desk=b.add('reception',48,37.2,0);for(const[x,z,a]of[[42,48,1],[54,48,-1],[42,56,1.6],[54,55,-1.4]])b.add('armchair',x,z,a);
  for(const[x,z]of[[48,48],[40,36.5],[56,36.5],[40,59.5],[56,59.5]])b.glow('chandelier',x,z,0,{y:2.2,gain:x===48?11:7,r:.3});
  for(const u of[24,33,41,55,63,72])for(const[x,z,a]of[[u,18.5,P],[u,77.5,0],[18.5,u,-Q],[77.5,u,Q]])if(b.freeAt(x-Math.sin(a)*.0+Math.sin(a)*.4,z+Math.cos(a)*.4,.2)){try{const p=b.wall('sconce',x,z,a,.3);b.lights.push({x:p.x+Math.sin(a)*.2,y:1.95,z:p.z+Math.cos(a)*.2,n:[0,-1,0],u:[.2,0,0],v:[0,0,.2],id:0,gain:4.2,off:1});}catch{}}
  for(const[x,z]of[[30,26],[63,26],[33,70],[62,70]])b.lamp(x,z,0,1);for(const[x,z,a]of[[34,50,Q],[62,40,-Q],[40,20.5,0],[26,32,P]])b.wall('painting'+(x%3|0),x,z,a,.6);
  b.way('office',48,34,0,'lift');b.way('dark',58,75.5,P,'hatch');b.way('arcade',36,20.5,0,'cab');b.way('wheat',48,62,P,'door');
  const keys=[0,3,5,8,10,13,15,18].map(i=>rooms[i%rooms.length]).map(r=>({...r,prop:b.add('key',r.t.x,r.t.z,r.a+.4)}));
  return finish(b,{rooms,keys,beat:[[17.2,17.2],[78.8,17.2],[78.8,78.8],[17.2,78.8]],desk});},
 dark(b){const{R}=b;const S=26.5;for(let j=0;j<3;j++)for(let i=0;i<3;i++)b.room(7+i*S,7+j*S,7+i*S+S-.5,7+j*S+S-.5,0);
  const gap=(x,z,v)=>v?b.cut(x-.5,z-1.75,x,z+1.75,R()<.5?0:2):b.cut(x-1.75,z-.5,x+1.75,z,R()<.5?0:2);for(let j=0;j<3;j++)for(let i=1;i<3;i++)gap(7+i*S,7+j*S+6+R()*13,1);for(let j=1;j<3;j++)for(let i=0;i<3;i++)if(!(i===1&&j===1))gap(7+i*S+6+R()*13,7+j*S,0);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const x=7+i*S,z=7+j*S,k=(i+j*3)%4;if(k===0)for(const a of[7,13,19])for(const c of[7,13,19])b.block(x+a-.5,z+c-.5,x+a+.5,z+c+.5);else if(k===1)for(const c of[6.5,12.5,18.5])for(const a of[5,8,15,18])b.add('rackshelf',x+a,z+c,0);else if(k===2){b.block(x+6,z+6,x+6.5,z+19);b.block(x+12,z+3,x+12.5,z+14);b.block(x+18,z+8,x+18.5,z+22);}else{for(const a of[8,18])for(const c of[8,18])b.add('tank',x+a,z+c);b.add('pump',x+13,z+13,.4);}}
  const cranks=[[8,80,Q],[86,12,-Q],[86,82,-Q],[12,7,0]].map(([x,z,a])=>b.wall('crank',x,z,a,.4));
  b.way('office',44,7,0,'door');b.way('hotel',7,40,Q,'door');b.way('ocean',86,46,-Q,'door');b.scatter(['boxes','box','chair','paper'],26,.45);
  for(const[x,z]of[[20,20],[46,46],[73,73]])b.lamp(x,z,255);return finish(b,{cranks,wet:[[46,46,5],[20,70,4],[72,24,4]]});},
 ocean(b){const{R}=b;b.room(1,1,95,95,0);b.water(0,0,96,96);
  const dry=(x0,z0,x1,z1)=>b.water(x0,z0,x1,z1,0),low=[],pier=(x0,z0,x1,z1)=>dry(x0,z0,x1,z1);
  // The one room, and the piers that grew out of it.
  b.block(41,39,55,51);b.room(41.25,39.25,54.75,50.75,1);b.roofed.push([41,39,55,51]);b.roofs.push([41,39,55,51,1.7]);dry(39.5,37.5,56.5,52.5);b.cut(47.25,50.75,48.75,51,2);b.cut(47.25,39,48.75,39.25,2);b.cut(41,44,41.25,45.5,2);b.cut(54.75,44,55,45.5,2);
  for(const r of[[46.75,52.5,49.25,72],[22,70,78,72.5],[46.75,20,49.25,37.5],[22,20,74,22.5],[22,20,24.5,46],[22,43.5,39.5,46],[56.5,43.5,76,46],[73.5,20,76,46],[73.5,46,76,72.5],[22,56,24.5,72.5],[22,56,46.75,58.5]])pier(...r);
  for(const[x,z]of[[23.25,71.25],[74.75,71.25],[74.75,21.25],[23.25,21.25]])dry(x-3,z-3,x+3,z+3);
  for(const r of[[31,43.5,35,46],[62,43.5,66,46],[46.75,62,49.25,66],[46.75,27,49.25,31],[73.5,56,76,60],[22,31,24.5,35],[58,70,62,72.5],[34,20,38,22.5]]){const x=(r[0]+r[2])/2,z=(r[1]+r[3])/2,v=r[2]-r[0]>r[3]-r[1];low.push({x0:r[0]-.2,z0:r[1]-.2,x1:r[2]+.2,z1:r[3]+.2,v,fx:b.add('tide',x,z,v?0:Q)});}
  const beacons=[[24.6,69.8],[73.4,69.8],[73.4,22.8],[24.6,22.8]].map(([x,z],i)=>b.glow('beacon',x,z,0,{y:2.3,gain:11,r:.25,src:i,c:[1,.74,.40]}));
  b.way('dark',43,39.3,0,'door');b.stand('caves',73.6,18.6,0,'arch');b.stand('pools',21,73.8,P,'door');
  for(const[x,z]of[[45,42],[52,48]])b.glow('oillamp',x,z,0,{y:1.6,gain:6});for(const[x,z]of[[46.9,54],[49.1,60],[27,46],[40,58.4],[58,43.6],[70,46],[40,72.4],[66,70.1],[46.9,34],[49.1,24],[30,22.4],[60,20.1],[22.1,40],[76,34],[73.6,52],[24.4,64]])b.glow('pierlamp',x,z,0,{y:1.15,gain:2.6,r:.12});
  b.add('table',50.4,45);b.add('chair',51.6,45,-Q);b.add('bed',43,48.2,Q);b.wall('cabinet',54.5,41,-Q,.4);b.wall('painting0',50,39.3,0,.6);b.scatter(['coilrope','box','coilrope'],12,.35);return finish(b,{beacons,low,windows:[]});},
 caves(b){const{R}=b;const C=[[18,18,7],[44,14,6],[74,18,8],[14,46,6.5],[46,44,9],[80,48,7],[20,76,8],[50,78,7],[78,78,7.5]];for(const[x,z,r]of C)b.blob(x,z,r);
  for(const[i,j]of[[0,1],[1,2],[0,3],[1,4],[3,4],[2,5],[4,5],[3,6],[4,7],[6,7],[7,8],[5,8]])b.trail(C[i],C[j],1.5,3.2);b.trail([18,18],[34,30],1.2,1);b.trail([80,48],[66,32],1.1,2);b.trail([78,78],[64,64],1.2,2);b.blob(34,30,2.4);b.blob(66,32,2.6);b.blob(64,64,2.6);
  const door=(x0,z0,x1,z1)=>b.room(x0,z0,x1,z1,0);door(76,7,79.5,16);door(6,42.5,14,45.5);door(77,80,80,90);b.way('ocean',78,7,0,'arch');b.way('suburb',6,44,Q,'hatch');b.way('sewer',78.5,90,P,'grate');
  const caps=[[18,20],[74,20],[46,44],[20,78],[78,74],[14,49]].map(([x,z],i)=>b.glow('brazier',x,z,0,{y:1.4,gain:13,r:.3,src:i,c:[1,.66,.30]}));
  for(const[x,z]of[[44,16],[80,50],[50,80],[34,30],[66,32],[64,64],[30,15],[58,16],[15,32],[45,29],[30,45],[62,46],[17,61],[48,61],[34,77],[64,78],[79,63],[77,33]]){let X=x,Z=z;for(let q=0;q<90&&!b.freeAt(X,Z,.45);q++){X=x+Math.cos(q)*q*.06;Z=z+Math.sin(q)*q*.06;}b.glow('glowcap',X,Z,R()*6,{y:.62,gain:3.6,r:.22});}
  b.scatter('rockpile',34,.5);b.scatter('stalag',44,.35);for(const[x,z]of[[46,40],[20,72],[74,14],[44,12]])b.add('drip',x,z);return finish(b,{caps,wet:[[46,40,4],[20,72,4.5],[74,14,4],[44,12,3],[78,52,3]],dens:{caves:[[46,44]]}});},
 suburb(b){const{R}=b;b.room(3,3,93,93,0);for(const r of[[3,29,93,36],[3,61,93,68],[44.5,3,51.5,93]])b.paint(...r,1);
  const houses=[];let n=0;for(const[z0,z1,s]of[[13,23,1],[42,52,-1],[74,84,-1]])for(const x of[6,20.5,56,72]){const w=11.5,x1=x+w,q=n++,lit=[0,2,3,5,6,7,9,10].indexOf(q),dz=s>0?z1-.25:z0,dx=x+3+(q%3)*2.2;b.block(x,z0,x1,z1);b.roofed.push([x,z0,x1,z1]);b.roofs.push([x-.5,z0-.5,x1+.5,z1+.5,2.2]);
   if(lit<0){b.wall('hdoor',dx,s>0?z1+.5:z0-.5,s>0?0:P,.6);}else{b.room(x+.25,z0+.25,x1-.25,z1-.25,2);b.room(dx-.625,dz,dx+.625,dz+.25,2,2);const cx=x+w/2,cz=(z0+z1)/2,L=b.glow('floorlamp',x1-1.1,cz-s*3.6,0,{y:1.8,gain:9,r:.22,src:houses.length,c:[1,.78,.46]});
     b.lights.push({x:dx+1.6,y:1.9,z:s>0?z1+.4:z0-.4,n:[0,-1,0],u:[.25,0,0],v:[0,0,.25],id:b.src.length,gain:5,off:1});b.add('sofa',cx+1,cz-s*4.05,s>0?0:P);b.add('table',cx+1,cz-s*1.6);b.add('tvset',cx+1,cz+s*.9,s>0?P:0);b.wall('painting'+q%3,x+.4,cz,Q,.6);houses.push({q,lamp:L,door:[dx,s>0?z1+.9:z0-.9],at:[x1-1.9,cz-s*3.2],n:q+1});}
   for(const e of[1,-1]){const wx=dx+(e>0?3.2:-2.4);if(wx>x+1&&wx<x1-1)try{b.wall('housewin',wx,s>0?z1+.5:z0-.5,s>0?0:P,.55,{house:lit});}catch{}}
   b.add('mailbox',dx+1.5,s>0?z1+4.6:z0-4.4,s>0?0:P);if(R()<.6)b.add('hedgelet',x+1.2,s>0?z1+.8:z0-.8,0);}
  for(const x of[12,28,62,80])for(const z of[29.6,60.6]){b.glow('streetlamp',x,z,z<40?0:0,{y:4.1,gain:26,r:.25});}for(const z of[8,48,88])b.glow('streetlamp',44.2,z,Q,{y:4.1,gain:26,r:.25});
  for(const[x,z,a]of[[16,34.4,Q],[34,30.4,Q],[66,34.6,-Q],[84,30.3,Q],[24,66.4,Q],[70,62.4,-Q],[88,66.6,Q]])b.add('car'+((x+z)%3|0),x,z,a);
  b.scatter('tree',20,.9,[4,4,92,92],0);b.stand('caves',5.4,32.5,Q,'hatch');b.stand('wheat',48,4.8,0,'arch');b.stand('city',90.6,64.5,-Q,'arch');b.stand('air',48,91.2,P,'door');return finish(b,{houses,dens:{suburb:[[90,34],[6,64],[48,8]]}});},
 wheat(b){const{R}=b;const C=[[14,16],[40,12],[74,30],[82,60],[60,82],[28,80],[12,50],[48,48]];C.forEach(([x,z],i)=>b.blob(x,z,i===7?9:4.6,0,.12));
  for(const[i,j]of[[0,1],[1,2],[2,3],[3,4],[4,5],[5,6],[6,0],[7,1],[7,3],[7,5],[7,6]])b.trail(C[i],C[j],1.35,5);b.trail([26,40],[34,26],1.2,2);b.trail([64,62],[70,44],1.2,2);
  // A barn you can walk through, on the way between two fields.
  b.block(66,10,84,24);b.room(66.5,10.5,83.5,23.5,1);b.roofed.push([66,10,84,24]);b.roofs.push([65.4,9.4,84.6,24.6,3.4]);b.cut(73,23.5,76.5,24,2);b.room(73.5,23.9,76,28,0);b.room(60,15,66,17.5,0);b.cut(66,15,66.5,17.5,2);b.trail([60,16.2],[42,12],1.3,1.5);for(const[x,z]of[[69,12.5],[71,12.5],[81,13],[81,15.4],[69,21]])b.add('haybale',x,z,R()*.4);b.lamps(70,14,81,21,6,5,{gain:.8});
  const crows=[0,2,3,4,5].map(i=>b.add('scarecrow',C[i][0],C[i][1],R()*6));const mill=b.add('windmill',48,48,.4);
  const E=(x0,z0,x1,z1)=>b.room(x0,z0,x1,z1,0);E(5,46,12,49);E(38.5,4,41.5,12);E(82,58.5,92,61.5);E(26.5,82,29.5,92);b.stand('hotel',5.4,47.5,Q,'door');b.stand('suburb',40,4.6,0,'arch');b.stand('city',91.4,60,-Q,'arch');b.stand('hedge',28,91.4,P,'arch');
  for(let q=0,c=0;q<5200&&c<230;q++){const x=4+R()*88,z=4+R()*88;if(!b.freeAt(x,z,.22)||b.freeAt(x,z,.8)||b.zone[Math.floor(z*4)*N+Math.floor(x*4)]||b.ways.some(w=>Math.hypot(w.x-x,w.z-z)<2.4)||b.props.some(p=>p.t==='wheattuft'&&Math.hypot(p.x-x,p.z-z)<.9))continue;b.add('wheattuft',x,z,R()*6);c++;}
  return finish(b,{crows,mill,nodes:C});},
 city(b){const{R}=b;b.room(1,1,95,95,0);const S=[[2,10],[30,38],[58,66],[86,94]];for(const[a,c]of S){b.paint(a,1,c,95,1);b.paint(1,a,95,c,1);}
  const B=[12.5,40.5,68.5];for(const x of B)for(const z of B){if(x===40.5&&z===40.5)continue;b.block(x,z,x+15,z+15);if((x+z)%3<1.2)b.cut(x+6,z,x+9,z+15);b.zone;}
  b.paint(38,38,58,58,2);b.add('statue',48,48,.6);for(const[x,z,a]of[[44,41,0],[52,41,0],[44,55,P],[52,55,P]])b.add('bench',x,z,a);for(const[x,z]of[[40,40],[56,40],[40,56],[56,56]])b.add('tree',x,z);
  const kiosks=[[24,11.6,0],[84.6,40,-Q],[72,84.6,P],[11.4,70,Q]].map(([x,z,a])=>b.add('kiosk',x,z,a+P));
  b.way('suburb',12.5,20,-Q,'arch');b.way('wheat',46,12.5,P,'arch');b.way('mall',83.5,46,Q,'revolve');b.way('sewer',48,83.5,0,'grate');b.way('park',20,83.5,0,'shutter');
  for(const c of[11.2,29,39.2,57,67.2,85])for(const r of[20,48,76]){b.add('streetlamp',c,c===11.2&&r===20?24:r,c%10<5?0:P);if(r!==48)b.add('trafficlight',c,r+10.6,0);}
  let q=0;for(const[a,c]of S)for(const u of[17,24,45,51,72,80])if(R()<.5){b.add('car'+q++%3,R()<.5?a+1.2:c-1.2,u,0);if(R()<.5)b.add('car'+q++%3,u,R()<.5?a+1.2:c-1.2,Q);}
  b.scatter(['bin','hydrant','bin'],22,.35,[11,11,85,85],0);for(const[x,z,a]of[[74,55.5,0],[14,40.5,P],[44,68.5,P],[27.5,46,Q]])b.wall('shopfront',x,z,a,1.6);
  const folk=[[[11.4,11.4],[29,11.4],[29,29],[11.4,29]],[[39.3,39.3],[57,39.3],[57,57],[39.3,57]],[[67.4,67.4],[84.8,67.4],[84.8,84.8],[67.4,84.8]],[[11.4,67.4],[29,67.4],[29,84.8],[11.4,84.8]],[[67.4,11.4],[84.8,11.4],[84.8,29],[67.4,29]]].flatMap((p,i)=>[0,.55].map(s=>({k:'faceling',path:p,s:s+i*.13,v:.95+i*.06})));return finish(b,{kiosks,folk});},
 frogs(b){const{R}=b;for(const r of[[6,46.5,90,49.5],[6,22,90,25],[6,71,90,74],[6,22,9,74],[87,22,90,74]])b.room(...r,0);const flats=[];
  for(let i=0;i<4;i++)for(const[z0,z1]of[[25.25,46.25],[49.75,70.75]]){const x0=9.25+i*19.5,r=b.suite(x0,z0,x0+19,z1,2,2,{zone:1,sides:'ns',w:1.25}),[A,B_,C,D]=r,cz=(A[1]+A[3])/2,bath=r[i%4];b.paint(...bath,2);
   const L=r.filter(q=>q!==bath),mid=q=>[(q[0]+q[2])/2,(q[1]+q[3])/2];const s=mid(L[0]);b.add('sofa',s[0],s[1]+1.2,P);b.add('tvset',s[0],s[1]-2.2,0);b.add('table',s[0],s[1]-.6);const d=mid(L[1]);b.add('bed',d[0]-1.5,d[1],0);b.add('nightstand',d[0]+.5,d[1]-.8,0);b.glow('tablelamp',d[0]+.5,d[1]-.8,0,{y:1.1,gain:3});const k=mid(L[2]);b.add('table',k[0],k[1]);b.add('chair',k[0]+1,k[1],-Q);b.add('chair',k[0]-1,k[1]+.1,Q);const t=mid(bath);b.add('bathtub',t[0],t[1]+1.4,0);
   for(const q of r){const c=mid(q);b.lamp(c[0],c[1],R()<.2?255:0,.9);}flats.push({r,bed:d,at:s,k});}
  const heaters=[[0,1],[7,0],[3,0],[4,1],[6,1]].map(([f,e])=>{const r=flats[f].r[e===1?1:2];return b.wall('radiator',(r[0]+r[2])/2,(r[1]+r[3])/2,e?-Q:Q,.6);});
  const clocks=[0,1,2,4,5,6,7].map(f=>{const d=flats[f].bed;return b.add('alarm',d[0]+.62,d[1]-.72,.3);});
  b.way('office',7.5,22,0,'door');b.way('attic',89.9,60,-Q,'ladder');b.way('doors',40,74,P,'door');for(const z of[23.5,48,72.5])b.lamps(12,z,88,z,7,1,{gain:.8,dead:.15,flick:.05});b.lamps(7.5,30,7.5,68,9,9,{gain:.8});b.lamps(88.5,30,88.5,68,9,9,{gain:.8});
  for(const[x,z,a]of[[20,22,0],[50,22,0],[70,74,P],[25,74,P],[60,46.5,0]])b.wall('painting'+(x%3|0),x,z,a,.6);b.scatter(['paper','plant','boxes'],18,.4);return finish(b,{heaters,clocks});},
 attic(b){const{R}=b;const rooms=b.suite(6,8,90,88,2,3,{w:1.5});for(const[x0,z0,x1,z1]of rooms){for(let x=x0+7;x<x1-4;x+=8.5)for(const z of[z0+8,z1-8])b.block(x-.125,z-.125,x+.125,z+.125);}
  for(const[x,z]of[[26,20],[68,48],[28,74]]){b.block(x-1,z-1,x+1,z+1);b.paint(x-2,z-2,x+2,z+2,1);}
  b.scatter(['trunk','boxes','sheeted','trunk','boxes','box','sheeted','armchair'],64,.6);for(const[x0,z0,x1,z1]of rooms){const x=(x0+x1)/2,z=(z0+z1)/2;b.glow('bulb',x+5,z+1.5,0,{y:2.1,gain:5});b.glow('bulb',x-10,z-3,0,{y:2.1,gain:4});for(let u=x0+6;u<x1-3;u+=9){b.add('beam',u,z,Q);b.add('beam',u,z-8,Q);b.add('beam',u,z+8,Q);}}
  // Where the boards creak: bands across the way between rooms.
  const loud=rooms.map(([x0,z0,x1,z1],i)=>[x0+9+(i%3)*5,z0,x0+19+(i%3)*5,z1]);
  const spot=(x,z)=>{for(let q=0;q<400;q++){const X=x+Math.cos(q)*q*.03,Z=z+Math.sin(q)*q*.03;if(b.freeAt(X,Z,.8)&&!b.props.some(p=>!['bulb','beam'].includes(p.t)&&Math.hypot(p.x-X,p.z-Z)<1.7))return[X,Z];}return[x,z];};
  const boards=[[16,16],[80,34],[16,80]].map(([x,z],i)=>{const[X,Z]=spot(x,z);return b.glow('glowboard',X,Z,i,{y:.35,gain:4,r:.3,src:i,c:[1,.55,.16]});});const T=spot(78,78),bar=b.add('crowbar',T[0],T[1],.7);
  b.way('frogs',6,48,Q,'hatch');b.way('arcade',90,20,-Q,'cab');b.way('store',90,72,-Q,'door');return finish(b,{loud,boards,bar,windows:[]});},
 doors(b){const{R}=b;b.room(37,37,59,59,1);const halls=[[45.5,5,50.5,37],[59,45.5,91,50.5],[45.5,59,50.5,91],[5,45.5,37,50.5]];for(const h of halls)b.room(...h,0);
  b.room(14,14,19,45.5,0);b.room(14,14,45.5,19,0);b.room(77,50.5,82,82,0);b.room(50.5,77,82,82,0);
  // Twenty-four numbered doors, six to a hall, in no helpful order.
  const nums=Array.from({length:24},(_,i)=>i+1).sort(()=>R()-.5),doors=[];halls.forEach((h,k)=>{for(let i=0;i<3;i++)for(const s of[0,1]){const u=[8.5,20,31][i]+(s?3:0),x=k===0?(s?50.5:45.5):k===2?(s?50.5:45.5):k===1?60+u-6:u,z=k===1||k===3?(s?50.5:45.5):k===0?u:60+u-6,a=k===0||k===2?(s?-Q:Q):(s?P:0),n=nums[doors.length];const[X,Z]=b.face(x+Math.sin(a)*.3,z+Math.cos(a)*.3,a,.6);doors.push(b.add('ndoor'+n,X,Z,a,{wall:.7,n}));}});
  const desk=b.add('reception',48,48,0);b.add('chair',48,46.4,0);for(const[x,z]of[[40,40],[56,40],[40,56],[56,56]])b.add('plant',x,z);for(const[x,z,a]of[[40,48,Q],[56,48,-Q]])b.add('armchair',x,z,a);
  b.way('elec',48,5,0,'door');b.way('frogs',5,48,Q,'door');b.way('level',91,48,-Q,'lift');b.wall('clock',52,37,0,.3);b.wall('painting1',42,37,0,.6);b.wall('painting2',42,59,P,.6);
  for(const h of halls)b.lamps(h[0]+2.4,h[1]+2.4,h[2]-1,h[3]-1,6,6,{gain:.95,flick:.12,dead:.1});b.lamps(16.5,20,16.5,44,8,8,{dead:.4});b.lamps(22,16.5,44,16.5,8,8,{dead:.4});b.lamps(79.5,54,79.5,80,8,8,{dead:.4});b.lamps(54,79.5,78,79.5,8,8,{dead:.4});b.lamps(42,42,56,56,6,5,{gain:1.1});b.scatter(['paper','bin','chair'],12,.4,[14,14,82,82],0);
  return finish(b,{doors,desk,ends:[[16.5,30],[30,16.5],[79.5,66],[66,79.5]]});},
 rink(b){const{R}=b;b.room(8,16,88,80,0);b.cut(20,28,76,68,3);b.room(20.25,28.25,75.75,67.75,1);b.cut(36,43,60,53,3);b.room(36.25,43.25,59.75,52.75,0);for(const x of[26,70])for(const z of[28,67.75])b.room(x-1.5,z,x+1.5,z+.25,0);b.room(46.5,52.75,49.5,53,0);b.room(46.5,43,49.5,43.25,0);
  // Side rooms: skate hire, snack bar and a party room. One record waits in each.
  const side=[[8,5,30,15.75],[36,5,62,15.75],[66,5,88,15.75],[8,80.25,34,91],[62,80.25,88,91]];for(const[x0,z0,x1,z1]of side){b.room(x0,z0,x1,z1,0);b.room((x0+x1)/2-1.25,z0<20?15.75:80,(x0+x1)/2+1.25,z0<20?16:80.25,0,2);}
  for(let x=10;x<28;x+=2.1)b.add('shelf',x,7,0);b.add('counter',40,12.6,0);b.add('counter',43,12.6,0);b.add('counter',54,12.6,0);b.wall('vending',60,6,P*0,.6);for(const[x,z]of[[70,9],[76,11],[83,9],[13,86],[20,84],[28,87]])b.add('table',x,z);for(const[x,z]of[[66,86],[72,84],[79,87],[84,84]])b.add('cab'+((x+z)%4|0),x,z,P);
  for(let i=0;i<7;i++)for(const z of[21.5,74.5])b.add('booth',14+i*11.2,z,z<40?0:P);
  const juke=b.add('jukebox',48,45,0),records=[[26,14.4],[57,13.6],[86,88]].map(([x,z])=>{const t=b.add('table',x,z);return b.add('record',t.x,t.z,.4);}),ball=b.add('discoball',48,34,0);b.add('discoball',28,48,0);b.add('discoball',68,48,0);
  const C=[[1,.30,.75],[.25,.75,1],[1,.75,.25],[.55,.35,1]];let c=0;for(const x of[24,32,40,48,56,64,72])for(const z of[33,48,63])if(!(z===48&&x>34&&x<62)){const k=C[c++%4];b.glow('spot'+(c-1)%4,x,z,0,{y:2.55,gain:6.5,r:.22,col:k});}
  for(const x of[14,30,48,66,82])for(const z of[19,77]){const l=b.lamp(x,z,0,.5);if(l)l.col=C[(x+z)%4|0];}for(const[x0,z0,x1,z1]of side)b.lamps(x0+5,(z0+z1)/2,x1-3,(z0+z1)/2,8,8,{gain:.9});for(const[x,z,a]of[[8,48,Q],[88,48,-Q]])b.wall('rinksign',x,z,a,1.6);
  b.way('elec',8,60,Q,'neon');b.way('mall',88,34,-Q,'revolve');b.way('arcade',48,80,P,'cab');
  const oval=(r)=>Array.from({length:28},(_,i)=>{const a=i/28*P*2;return[48+Math.cos(a)*(20+r),48+Math.sin(a)*(12.4+r*.8)];}),folk=[0,.18,.37,.55,.74,.9].map((s,i)=>({k:'faceling',path:oval(-1.4+(i%3)*2.1),s,v:2.3+(i%3)*.25,skate:1}));return finish(b,{juke,records,folk});},
 mall(b){const{R}=b;b.room(4,42,92,54,0);b.room(42,4,54,92,0);const SH=['bear','umbrella','radio','globe','boots','cake'],shops=[];
  const slot=(x0,z0,x1,z1,a,i)=>{const good=SH[i];b.room(x0,z0,x1,z1,i%2?1:2);const cx=(x0+x1)/2,cz=(z0+z1)/2,n=[Math.round(Math.sin(a)),Math.round(Math.cos(a))],h=3.25;if(n[1])b.room(cx-h,n[1]>0?z1:z0-.25,cx+h,n[1]>0?z1+.25:z0,0,2);else b.room(n[0]>0?x1:x0-.25,cz-h,n[0]>0?x1+.25:x0,cz+h,0,2);
   const Z={x:cx,z:cz,a},f=n[1]?(z1-z0)/2:(x1-x0)/2,s=b.add('mall_'+good,cx+n[0]*(f+.27),cz+n[1]*(f+.27),a);for(const[u,v]of[[-4.6,-1],[4.6,-1],[-4.6,2.6],[4.6,2.6]]){const q=loc(Z,u,v);b.add('shelf',q[0],q[1],a+Q);}const q=loc(Z,0,-f+2.2);const c=b.add('counter',q[0],q[1],a),g=b.add('good_'+good,q[0],q[1],a);for(const u of[-2.4,2.4]){const e=loc(Z,u,f-2.4);b.add('mannequin',e[0],e[1],a+(u>0?-.3:.3));}b.lamps(x0+3,z0+3,x1-2,z1-2,5,4.5,{gain:.9});shops.push({good,prop:g,sign:s,x:q[0]+n[0]*.9,z:q[1]+n[1]*.9});};
  slot(6,25,24,41.75,0,0);slot(72,25,90,41.75,0,1);slot(6,54.25,24,71,P,2);slot(72,54.25,90,71,P,3);slot(25,8,41.75,24,Q,4);slot(54.25,72,71,88,-Q,5);
  // Closed shops down the rest of both halls.
  for(const[x,z,a]of[[32,42,0],[64,42,0],[32,54,P],[64,54,P],[54,14,-Q],[54,22,-Q],[54,32,-Q],[42,34,Q],[42,64,Q],[42,74,Q],[42,84,Q],[54,64,-Q]])b.wall('shutter',x,z,a,1.5);
  b.water(45,45,51,51);b.add('fountain',48,48,0);for(const[x,z,a]of[[43.4,46,Q],[52.6,50,-Q],[30,48,0],[66,48,0],[48,30,Q],[48,68,Q]])b.add('bench',x,z,a);for(const[x,z]of[[20,48],[36,48],[60,48],[76,48],[48,20],[48,38],[48,58],[48,76]])b.add('planter',x,z);const desk=b.add('reception',48,40.4,0);
  b.way('city',4,48,Q,'revolve');b.way('rink',92,48,-Q,'neon');b.way('sewer',48,92,P,'grate');b.lamps(8,45,90,51,6,6,{gain:1});b.lamps(45,8,51,90,6,6,{gain:1,flick:.04});b.scatter(['mannequin','paper','bin'],16,.4,[5,5,91,91],0);return finish(b,{shops,desk,dens:{mall:[[8,30],[88,68]]}});},
 sewer(b){const{R}=b;const C=b.maze(6,6,8,8,10.4,3,{loops:.8}),safe=[];C.forEach((q,i)=>{const s=q.to.size!==2||R()<.55||Math.abs(q.x-47)<6&&Math.abs(q.z-47)<6;if(s){b.room(q.x-2.6,q.z-2.6,q.x+2.6,q.z+2.6,1);safe.push([q.x,q.z,2.7]);}});
  const wheels=[[11,11],[84,22],[74,84],[21,74]].map(([x,z])=>{const q=safe.slice().sort((p,r)=>Math.hypot(p[0]-x,p[1]-z)-Math.hypot(r[0]-x,r[1]-z))[0];for(const a of[0,Q,P,-Q])try{const f=b.face(q[0],q[1],a,.5);if(Math.hypot(f[0]-q[0],f[1]-q[1])<3)return b.wall('valve',q[0],q[1],a,.5);}catch{}throw new Error('sewer wheel');});
  const door=(to,x,z,kind)=>{for(const q of safe.slice().sort((p,r)=>Math.hypot(p[0]-x,p[1]-z)-Math.hypot(r[0]-x,r[1]-z)))for(const a of[0,Q,P,-Q]){let f;try{f=b.face(q[0],q[1],a,.8,1.4);}catch{continue;}if(Math.hypot(f[0]-q[0],f[1]-q[1])<2.8&&!b.ways.some(w=>Math.hypot(w.x-f[0],w.z-f[1])<9)){b.way(to,q[0],q[1],a,kind);return;}}};
  door('caves',11,50,'arch');door('city',50,8,'ladder');door('mall',84,52,'door');C.forEach((q,i)=>{if(i%2===0)b.lamp(q.x,q.z,R()<.25?255:R()<.12?'tube':0,.8);});for(const q of safe.filter((_,i)=>i%6===2)){for(const a of[0,Q,P,-Q])try{const f=b.face(q[0],q[1],a,1.1);if(Math.hypot(f[0]-q[0],f[1]-q[1])<3){b.wall('pipes',q[0],q[1],a,1.1);break;}}catch{}}
  return finish(b,{wheels,safe,wet:C.filter((_,i)=>i%5===1).map(q=>[q.x,q.z,3.4])});},
 park(b){const{R}=b;b.room(6,6,90,90,0);b.paint(48,6,90,90,1);for(let x=14;x<90;x+=9)for(let z=14;z<90;z+=9)b.block(x-.375,z-.375,x+.375,z+.375);for(const r of[[47.75,6,48,20],[47.75,32,48,64],[47.75,76,48,90],[20,47.75,38,48],[58,47.75,76,48]])b.block(...r);b.block(30,20,34,34);b.block(62,60,66,76);
  const cars=[];for(let i=0;i<8;i++)for(const[z,a]of[[8.9,0],[36.5,P],[54.5,0],[87.1,P]]){const x=18.5+i*9+(R()-.5)*3.6;if(R()<.5&&b.freeAt(x,z,2.1))cars.push(b.add('car'+Math.floor(R()*3),x,z,a+(R()-.5)*.05));}
  const pick=[[12,86],[84,10],[80,84],[14,10],[50,56]].map(([x,z])=>cars.filter(c=>!c.trunk).sort((p,q)=>Math.hypot(p.x-x,p.z-z)-Math.hypot(q.x-x,q.z-z))[0]);pick.forEach(c=>c.trunk=1);const trunks=pick.map(c=>{const f=b.add('flashers',c.x,c.z,c.a);return{car:c,f,at:loc(c,0,-2.75)};});
  const booth=b.add('booth_',40,26,-Q);b.way('city',6,70,Q,'shutter');b.way('air',90,26,-Q,'lift');b.way('store',70,90,P,'door');
  const G=[.30,1,.62],B=[.30,.55,1];b.lamps(10,12,87,87,8.4,7.5,{gain:.9,dead:.34,flick:.05,col:(x)=>x<48?G:B});b.scatter(['boxes','sign','bin','paper'],16,.4);for(const[x,z]of[[30,60],[70,40]])b.add('drip',x,z);return finish(b,{trunks,booth,dens:{park:[[8,48],[88,60]]},wet:[[30,60,5],[70,40,5],[20,24,4]]});},
 air(b){const{R}=b;b.room(4,36,92,58,0);b.room(4,58.25,24,88,1);b.room(28,58.25,48,88,1);b.room(52,58.25,70,88,1);b.room(74,58.25,92,88,1);for(const x of[14,38,61,83])b.room(x-3,58,x+3,58.25,0,2);b.room(4,10,36,35.75,1);b.room(40,14,92,35.75,0);b.room(17,35.75,23,36,0,2);b.room(62,35.75,68,36,0,2);for(const x of[12,24,36,48,60,72,84])b.block(x-.5,46.5,x+.5,47.5);
  // Four gates with windows to the south, where it is always the same morning.
  const gates=[14,38,61,83].map((x,i)=>{const p=b.wall('gate_'+(i+1),x-5+(i===2?1:0),88,P,.9);for(const u of[-.6,2.6,5.6])try{b.wall('window',x+u,88,P,1.45);}catch{}for(const z of[66,71,76])for(const u of[-4.5,3.6])b.add('seats',x+u,z,z%2?0:P);return p;});
  const checkin=[];for(let i=0;i<6;i++)checkin.push(b.add('checkin',44+i*7.4,18,0));const carousel=b.add('carousel',20,22,0),bag=b.add('suitcase',20,24.4,.5);for(let i=0;i<5;i++)b.add('suitcase',12+i*3.6,i%2?28.5:15.5,R()*6);const arch=b.add('scanner',48,41,Q),board=b.wall('departures',65,14,0,2);b.add('kiosk',31,41,P);
  for(const[x,z]of[[8,40],[30,54],[56,54],[80,40],[90,54]])b.add('plant',x,z);for(const[x,z]of[[27,40],[70,41],[54,53.5]])b.add('seats',x,z,0);b.way('suburb',4,52,Q,'door');b.way('park',92,41,-Q,'lift');b.way('pools',4,28,Q,'door');
  b.lamps(8,40,90,55,7,6,{gain:1.1});for(const r of[[7,62,23,86],[31,62,47,86],[55,62,69,86],[77,62,91,86],[8,14,34,33],[44,18,90,33]])b.lamps(...r,7,6,{gain:1});const folk=[[[8,43],[88,43],[88,51],[8,51]],[[44,24],[88,24],[88,31],[44,31]]].flatMap((p,i)=>[0,.3,.62].map(s=>({k:'faceling',path:p,s:s+i*.1,v:1.05})));return finish(b,{gates_:gates,checkin,carousel,bag,arch,board,folk,windows:[]});},
 pools(b){const{R}=b;const Rm=[[6,52,44,90],[48,52,90,90],[48,6,90,48],[6,6,44,48]];for(const r of Rm)b.room(...r,0);b.room(44,66,48,72,1);b.room(66,48,72,52,1);b.room(44,22,48,28,1);b.room(22,48,28,52,1);b.room(42.5,42.5,53.5,53.5,1);
  // Each chamber is water with a walkway round it. The island in the middle is reached by a bridge that rises when the wheel before it turns.
  const wheels=[],bridges=[];Rm.forEach(([x0,z0,x1,z1],i)=>{const cx=(x0+x1)/2,cz=(z0+z1)/2,e=i===0?6:4.5;b.water(x0+e,z0+e,x1-e,z1-e);if(i===0){b.water(cx-1.5,z0+e,cx+1.5,z1-e,0);b.water(x0+e,cz-1.5,x1-e,cz+1.5,0);b.water(cx-4,cz-4,cx+4,cz+4,0);}else{b.water(cx-3.5,cz-3.5,cx+3.5,cz+3.5,0);}
   for(const[a,c]of[[-1,-1],[1,-1],[-1,1],[1,1]]){const X=cx+a*9.5,Z=cz+c*9.5;b.water(X-1,Z-1,X+1,Z+1,0);b.block(X-.75,Z-.75,X+.75,Z+.75);}
   if(i){const v=i!==2,from=v?z0+e:x0+e,to=v?cz-3.5:cx-3.5,len=Math.round((to-from)/2);for(let k=0;k<len;k++){const u=from+1+k*(to-from-2)/(len-1);b.gates.push({x:v?cx:u,z:v?u:cz,a:v?0:Q,w:2,r:v?[cx-1,u-1,cx+1,u+1]:[u-1,cz-1,u+1,cz+1],t:'bridge',set:i,pool:1});}}
   wheels.push(b.add('poolwheel',cx,cz,i*Q));b.lamps(x0+4,z0+4,x1-3,z1-3,6.6,6.6,{gain:1.05});});
  b.lamps(45,68,47,70,6,6);b.lamps(68,49.5,70,50.5,6,6);b.lamps(45,24,47,26,6,6);b.lamps(24,49.5,26,50.5,6,6);b.lamps(45,45,52,52,4,4);for(const[x,z,a]of[[6,60,Q],[90,80,-Q],[90,20,-Q],[6,34,Q]])b.wall('poolladder',x,z,a,.5);b.scatter('ballfloat',10,.3);b.way('ocean',6,72,Q,'door');b.way('air',90,64,-Q,'arch');b.way('hedge',26,6,0,'arch');return finish(b,{wheels});},
 arcade(b){const{R}=b;b.room(6,30,58,66,0);b.room(58.25,26,92,70,0);b.room(58,44,58.25,52,0,2);b.room(6,66.25,40,88,1);b.room(20,66,23,66.25,1,2);b.room(6,8,40,29.75,2);b.room(20,29.75,24,30,0,2);b.room(44,8,58,29.75,2);b.room(50,29.75,52,30,0,2);b.room(44,66.25,70,88,2);b.room(50,66,53,66.25,0,2);b.room(64,70,67,70.25,0,2);b.room(64,70.25,67,74,2);
  for(let x=11;x<54;x+=7.2)for(const z of[36,43,53,60])b.add('booth',x,z,z===36||z===53?0:P);for(let i=0;i<5;i++)b.add('counter',10+i*2.6,71,0);for(const[x,z]of[[12,80],[18,80],[24,80],[30,80]])b.add('oven',x,z,0);b.wall('cooler',39,76,-Q,.4);
  for(const x of[10,17,24,31,37])b.add('table',x,20);b.add('stage',49.5,48,0);
  // Rows of machines, and four coloured ones round the dance floor.
  let q=0;for(const z of[29,34,62,67])for(let x=62;x<90;x+=2.6)if(R()<.72)b.add('cab'+q++%4,x,z,z===34||z===67?P:0);const pads=[[75,41.5,0],[82,48,-Q],[75,54.5,P],[68,48,Q]].map(([x,z,a],i)=>b.add('simon'+i,x,z,a));b.add('dance',75,48,0);
  const tokens=[[37.4,85,0],[12,11,1],[67,85,2]].map(([x,z,a])=>{b.add('table',x,z);return b.add('tokens',x,z,a);}),slot=b.add('changer',60.2,56,Q);
  b.way('hotel',6,48,Q,'door');b.way('attic',92,66,-Q,'ladder');b.way('rink',92,32,-Q,'neon');const C=[[1,.35,.7],[.35,.7,1],[1,.8,.35],[.5,1,.6]];let c=0;const col=()=>C[c++%4];b.lamps(62,30,90,68,7,6,{gain:.75,col});b.lamps(10,34,56,63,8,7,{gain:.8,col:[1,.78,.62]});b.lamps(10,70,38,86,7,6,{gain:1,col:[1,.95,.85]});b.lamps(10,12,38,27,8,7,{gain:.8,col});b.lamps(48,12,56,27,6,7,{gain:.7,col});b.lamps(48,70,68,86,8,7,{gain:.7,col});
  for(const[x,z,a]of[[32,30,0],[40,66,P],[30,8,0]])b.wall('pizzasign',x,z,a,1.6);b.scatter(['paper','bin','chair','chair'],18,.4);return finish(b,{pads,tokens,slot});},
 hedge(b){const{R}=b;const C=b.maze(6,6,12,12,7,2.5,{loops:.9});const at=(i,j)=>C[j*12+i],big=[[1,1],[10,2],[10,9],[2,10],[5,5]];for(const[i,j]of big){const q=at(i,j);b.room(q.x-4,q.z-4,q.x+4,q.z+4,1);}
  // Hedges that open and close in two sets. Whichever set is up, every clearing can still be reached.
  const open=(k,cut)=>{const s=new Set([0]),st=[0];while(st.length){const a=st.pop();for(const n of C[a].to)if(!s.has(n)&&!cut.some(([p,q])=>p===a&&q===n||p===n&&q===a)){s.add(n);st.push(n);}}return s.size===C.length;};
  const far=q=>big.every(([i,j])=>Math.max(Math.abs(at(i,j).x-q[0]),Math.abs(at(i,j).z-q[1]))>5.6),sets=[[],[]];for(let t=0;t<600&&sets[0].length+sets[1].length<16;t++){const k=Math.floor(R()*C.length),to=[...C[k].to],n=to[Math.floor(R()*to.length)],m=[(C[k].x+C[n].x)/2,(C[k].z+C[n].z)/2],s=sets[0].length>sets[1].length?1:0;if(!far(m)||sets.flat().some(e=>Math.hypot(e[2][0]-m[0],e[2][1]-m[1])<8))continue;if(open(0,[...sets[s],[k,n]]))sets[s].push([k,n,m]);}
  sets.forEach((l,s)=>l.forEach(([k,n,m])=>{const v=C[k].x!==C[n].x;b.gates.push({x:m[0],z:m[1],a:v?Q:0,w:2.5,r:v?[m[0]-.5,m[1]-1.25,m[0]+.5,m[1]+1.25]:[m[0]-1.25,m[1]-.5,m[0]+1.25,m[1]+.5],t:'hedgegate',set:s});}));
  const bells=big.slice(0,4).map(([i,j])=>b.add('bell',at(i,j).x,at(i,j).z,0));const c=at(5,5);b.add('statue',c.x,c.z,.3);for(const[x,z]of[[-2.8,-2.8],[2.8,2.8]])b.add('bench',c.x+x,c.z+z*.9,x<0?0:P);for(const[i,j]of big)b.glow('gardenlamp',at(i,j).x+3,at(i,j).z-3,0,{y:1.9,gain:6});
  const edge=(to,i,j,a,kind)=>{const q=at(i,j);b.way(to,q.x,q.z,a,kind);};edge('wheat',4,0,0,'arch');edge('pools',11,6,-Q,'door');edge('works',5,11,P,'hatch');return finish(b,{bells,dens:{hedge:[[90,8]]}});},
};
export const buildLevel=k=>BUILD[k](start(k,LEVELS[k].n*131+17));
