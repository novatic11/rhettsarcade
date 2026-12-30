// The fifth batch of floor plans for the tree of levels. All our own.
const Q=Math.PI/2,P=Math.PI;
// ---- clockwork heavens ---- walls that turn: radius, where their gaps are, half the width of a gap as an angle, and which way they go.
export const RINGS=[[5,[0]],[9,[0,P]],[13,[0,2.0944,4.1888]],[17,[0,P]]].map(([R,g],i)=>({R,g,hw:1.4/R,dir:i&1?-1:1}));
// ---- the glasshouse ---- directions: 0 +x, 1 +z, 2 -x, 3 -z. A shape is the set of directions it joins, and turns a quarter at a time.
export const SHAPE={I:5,L:3,T:7},D4=[[1,0],[0,1],[-1,0],[0,-1]];
export const spin=(mask,r)=>((mask<<r)|(mask>>4-r))&15;
// Which pieces the water reaches, and which planters it waters.
export function flow(bed,rot=bed.pieces.map(p=>p.r)){const{w,d,pieces,src,goals}=bed,m=pieces.map((p,i)=>spin(SHAPE[p.k],rot[i])),wet=new Set(),q=[];const s=src*w;if(m[s]&4){wet.add(s);q.push(s);}
 for(const i of q)for(let e=0;e<4;e++){if(!(m[i]>>e&1))continue;const x=i%w+D4[e][0],z=Math.floor(i/w)+D4[e][1];if(x<0||z<0||x>=w||z>=d)continue;const j=z*w+x;if(m[j]>>((e+2)%4)&1&&!wet.has(j)){wet.add(j);q.push(j);}}
 return{wet,hit:goals.map(([x,z,e])=>wet.has(z*w+x)&&!!(m[z*w+x]>>e&1))};}
// A bed that can be done: a random tree of pipes from the tap to every planter, the rest filled in, then every piece turned at random.
export function pipes(R,w,d,src,goals){for(let t=0;t<400;t++){const mask=new Uint8Array(w*d);mask[src*w]|=4;let ok=true;
  const from=new Int32Array(w*d).fill(-2),st=[src*w];from[src*w]=-1;while(st.length){const i=st.pop(),l=[0,1,2,3].map(e=>[R(),e]).sort((a,b)=>a[0]-b[0]);for(const[,e]of l){const x=i%w+D4[e][0],z=Math.floor(i/w)+D4[e][1],j=z*w+x;if(x<0||z<0||x>=w||z>=d||from[j]!==-2)continue;from[j]=i;st.push(j);}}
  for(const[x,z,e]of goals){let i=z*w+x;mask[i]|=1<<e;while(from[i]>=0){const j=from[i],k=D4.findIndex(([a,b])=>i%w+a===j%w&&Math.floor(i/w)+b===Math.floor(j/w));mask[i]|=1<<k;mask[j]|=1<<(k+2)%4;i=j;}}
  const used=[...mask].filter(v=>v).length;if(used<(w+d)*.8)continue;
  const pieces=[...mask].map(v=>{if(!v)return{k:'ILLT'[Math.floor(R()*4)],s:0,r:Math.floor(R()*4),free:1};for(const k of'ILT')for(let r=0;r<4;r++)if(spin(SHAPE[k],r)===v)return{k,s:r,r:Math.floor(R()*4)};ok=false;return{};});
  if(!ok)continue;const bed={w,d,src,goals,pieces};if(!flow(bed,pieces.map(p=>p.s)).hit.every(v=>v)||flow(bed).hit.some(v=>v))continue;return bed;}throw new Error('no pipes');}
// ---- after closing ---- L a low beam to jump, H high beams to duck, F a fence that goes on and off. [kind, distance in, how far it slides, how fast, phase]
export const LASERS=[[['L',5],['H',10],['L',16,2,.9,0],['F',22,0,0,0],['H',28,1.6,.8,1]],[['H',4,1.5,1,0],['F',9,0,0,.5],['L',14,2.4,1.1,2],['L',19],['F',24,0,0,1.7],['H',30,2,1.1,0]],[['F',4,0,0,0],['L',8,1.6,1.3,1],['H',12.5,1.6,1.2,3],['F',17,0,0,1.2],['L',21,1.8,1.4,0],['H',25.5,1.6,1.3,2],['F',31,0,0,2.2]]];
export const FENCE=[3.4,1.7]; // seconds for one on and off, and how much of it is on
export const laserAt=(l,t)=>({z:l.z+(l.amp?Math.sin(t*l.sp+l.ph)*l.amp:0),on:l.k!=='F'||(t+l.ph)%FENCE[0]<FENCE[1]});
// ---- rush hour ---- three roads of three lanes. [first lane, last lane] in z.
export const ROADS=[[24,33],[52,61],[80,89]],ROADLEN=116;
export const carAt=(c,t)=>{const u=((c.u+t*c.v)%ROADLEN+ROADLEN)%ROADLEN;return c.dir>0?2+u:118-u;};
// ---- headwind ---- how long each tunnel is quiet, and how long it blows.
export const TUNNEL=[[4.2,3.0],[3.8,3.4],[3.4,3.8]],TX=[20,48,76];
export const windAt=(i,t)=>{const[q,b]=TUNNEL[i],u=(t+i*1.3)%(q+b);return u<q?{blow:0,left:q-u}:{blow:1,left:q+b-u};};
export const BUILD5=finish=>({
 // Three empty stands, three corridors full of light beams, and the exhibits on the wrong side of them.
 laser(b){const{R}=b;b.hall(8,64,88,88,0,4);const vault=[20,48,76].map((x,i)=>{b.hall(x-9,8,x+9,24,1,3);b.hall(x-2.5,23.75,x+2.5,64.25,2,1);
   for(let z=27;z<63;z+=6)b.add('lasrail',x,z,0);for(let z=28;z<62;z+=8)b.lamp(x,z,0,.55);b.lamps(x-5,12,x+6,20,5.5,7,{gain:1});const stand=b.add('gemstand',x,14,0),n=i;for(const s of[-1,1]){b.add('rope',x+s*1.6,15.2,Q);b.hang('painting'+((i+(s>0?1:0))%3),x+s*9,16,-s*Q,.6);}b.hang('painting'+i,x-5,8,0,.6);b.hang('painting'+((i+1)%3),x+5,8,0,.6);
   return{x,in:[x,65.4],stand,beams:LASERS[i].map(([k,u,amp=0,sp=0,ph=0])=>({k,z:62-u,amp,sp,ph}))};});
  const cases=[34,48,62].map((x,i)=>{const p=b.add('gemstand',x,76,0);b.add('rope',x,74.4,0);b.add('rope',x,77.6,0);return p;});for(const[x,z,w,i]of[[13,71,9,0],[26,70,6,1],[41,70,5,2],[55,70,5,0],[70,70,6,1],[83,71,8,2],[24,82,8,2],[38,83,5,1],[58,83,5,0],[72,82,8,1]]){b.block(x-w/2,z-.2,x+w/2,z+.2);for(let k=-Math.floor(w/3.4);k<=Math.floor(w/3.4);k++){b.hang('painting'+(i+k+9)%3,x+k*1.6,z+.2,0,.6);b.hang('painting'+(i+k+10)%3,x+k*1.6,z-.2,P,.6);}}b.lamps(12,67,86,86,8.6,6,{gain:1.05});
  for(const[x,z]of[[18,76],[78,76],[13,84],[83,84],[12.5,20.5],[27.5,20.5],[40.5,20.5],[55.5,20.5],[68.5,20.5],[83.5,20.5]])b.add('statue',x,z,x<48?.5:-.5);for(const x of[24,40,56,72])b.add('bench',x,85.5,P);for(const[x,z,a]of[[8,68,Q],[88,68,-Q],[34,64,0],[62,64,0],[28,88,P],[68,88,P]])b.hang('painting'+Math.floor(R()*3),x,z,a,.6);b.add('reception',48,83,P);for(const x of[11,85])b.add('planter',x,80.5);for(const x of[13,27,41,55,69,83])b.add('bench',x,12,x%2?Q:-Q);
  b.way('gallery',8,78,Q);b.way('mall',88,76,-Q);b.way('toy',58,88,P);return finish(b,{vault,cases});},
 // Somebody's enormous greenhouse, and three beds of plants dying of thirst.
 glass(b){const{R}=b;b.hall(8,30,88,66,0,7);b.hall(8,8,48,26,1,4);b.hall(54,8,88,26,2,4);b.hall(8,70,88,88,1,5);for(const[x,z]of[[18,25.75],[38,25.75],[60,25.75],[80,25.75],[16,65.75],[46,65.75],[78,65.75]])b.room(x,z,x+4,z+4.5,0);b.room(47.75,15,54.25,19,0);
  const beds=[[15,38,4,4,1,[[3,2,0]]],[36,37,5,4,2,[[4,0,0],[4,3,0]]],[62,36,5,5,2,[[4,1,0],[4,4,0],[2,0,3]]]].map(([x0,z0,w,d,src,goals],n)=>{const q=pipes(R,w,d,src,goals);b.paint(x0-1.5,z0-1.5,x0+w*2+1.5,z0+d*2+1.5,3);Object.assign(q,{x0,z0,n,at:[x0+w,z0+d]});q.pieces.forEach((p,i)=>{p.x=x0+(i%w)*2+1;p.z=z0+Math.floor(i/w)*2+1;p.p=b.moves(b.add('pipe'+p.k,p.x,p.z,-p.r*Q));});b.add('tap',x0-1,z0+src*2+1,0);
   q.pots=goals.map(([x,z,e])=>{const X=x0+x*2+1+D4[e][0]*2.05,Z=z0+z*2+1+D4[e][1]*2.05;b.add('dryplanter',X,Z);return[X,Z];});return q;});
  b.water(60,12,82,22,2);b.water(63,14,79,20,1);for(let x=12;x<46;x+=5.4)for(const z of[12,18])if(R()<.8)b.add(R()<.5?'palm':'planter',x+R(),z+R(),R()*6);for(let x=12;x<87;x+=4.4)for(const z of[73.5,77.5,81.5,85.5])if(Math.abs(x-30)>4&&R()<.78)b.add(['trellis','trellis','planter','bigplant','palm','bigplant'][Math.floor(R()*6)],x+R(),z,0);for(let x=11;x<87;x+=3.6)if(Math.abs(x-20)>4&&Math.abs(x-40)>4&&Math.abs(x-62)>4&&Math.abs(x-82)>4)b.add(x%3<1?'planter':'trellis',x,31.2,0);for(let x=11;x<87;x+=3.8)if(Math.abs(x-18)>4&&Math.abs(x-48)>4&&Math.abs(x-80)>4)b.add(x%2<1?'bigplant':'trellis',x,64.6,P);for(const[x,z0,z1]of[[30,36,60],[54,36,60]])for(let z=z0;z<z1;z+=2.7)b.add(z%2<1?'trellis':'bigplant',x,z,Q);for(const x of[57,85.5])for(const z of[11,17,23])b.add('palm',x,z,R()*6);
  for(const x of[12,31.5,57,84])for(const z of[33,62.5])b.add(x>80||x<20?'palm':'bigplant',x,z,R()*6);b.lamps(13,34,85,63,7.2,7.2,{gain:1.35});b.lamps(12,12,46,24,7,6.5,{gain:1.1});b.lamps(58,12,86,24,7,6.5,{gain:1.1});b.lamps(12,74,86,86,7.6,6,{gain:1.1});
  b.way('hedge',8,48,Q);b.way('pools',88,16,-Q);b.way('reserve',30,88,P);b.scatter(['hedgelet','bigplant'],14,.7,[9,71,87,87],1);return finish(b,{beds});},
 // A model of the solar system the size of a cathedral, still wound up.
 orrery(b){const{R}=b;b.drum(48,48,24,0,14);for(const[x0,z0,x1,z1]of[[45.5,6,50.5,26],[45.5,70,50.5,90],[6,45.5,26,50.5],[70,45.5,90,50.5]])b.hall(x0,z0,x1,z1,1,1);b.hall(6,6,30,24,2,3);b.hall(66,6,90,24,2,3);b.hall(6,72,30,90,2,3);b.hall(66,72,90,90,2,3);for(const[x0,z0,x1,z1]of[[29.75,12,45.75,16],[50.25,12,66.25,16],[29.75,80,45.75,84],[50.25,80,66.25,84],[12,23.75,16,45.75],[80,23.75,84,45.75],[12,50.25,16,72.25],[80,50.25,84,72.25]])b.hall(x0,z0,x1,z1,1,0);
  const rings=RINGS.map((q,i)=>b.mover('oring'+i,48,48,0)),orbs=[7,11,15].map((r,i)=>b.mover('orb'+i,48+r,48,0)),sun=b.add('sunplinth',48,48,0),dials=[[48+20.8,48],[48-20.8,48]].map(([x,z])=>b.add('sundial',x,z,0));
  for(let k=0;k<12;k++){const a=(k+.5)*P/6;b.lamp(48+C_(a)*20.8,48+Math.sin(a)*20.8,0,1);}for(let k=0;k<6;k++){const a=k*P/3;b.glow(null,48+C_(a)*10,48+Math.sin(a)*10,0,{y:6,gain:4,r:.7,col:[1,.82,.5]});}b.glow(null,48,48,0,{y:3.4,gain:1.6,r:.5,col:[1,.78,.38]});
  for(const x of[11,18,25,71,78,85])for(const z of[10,20,76,86])b.lamp(x,z,0,1);for(const v of[12,20,32,38,58,64,76,84]){b.lamp(48,v<48?Math.min(v,22):Math.max(v,74),0,.8);}for(const v of[10,20,76,86])b.lamp(v,48,0,.8);for(const x of[34,41,55,62])for(const z of[14,82])b.lamp(x,z,0,.7);for(const x of[14,82])for(const z of[28,34,40,56,62,68])b.lamp(x,z,0,.7);
  for(const[x,z]of[[12,10],[24,10],[72,10],[84,10],[12,86],[24,86],[72,86],[84,86]]){b.add(R()<.5?'cabinet':'bookcase',x,z,z<48?0:P);b.add('bookcase',x+1.9,z,z<48?0:P);b.add('globe_stand',x-2.2,z,0);}for(const[x,z]of[[18,15],[78,15],[18,81],[78,81]]){b.add('table',x,z);b.add('chair',x+.95,z,-Q);b.add('chair',x-.95,z,Q);}for(const[x,z]of[[8,20],[88,20],[8,76],[88,76]])b.hang('longclock',x,z,x<48?Q:-Q,.3);
  b.way('moon',48,6,0);b.way('minute',90,81,-Q);b.way('phase',6,48,Q);return finish(b,{rings,orbs,sun,dials});},
 // A records office that has been on fire, politely, for years.
 fire(b){const{R}=b;b.hall(8,8,56,40,0,2);b.hall(62,8,88,50,1,3);b.hall(8,46,40,88,1,3);b.hall(46,56,88,88,0,2);for(const[x0,z0,x1,z1]of[[55.75,14,62.25,18],[55.75,30,62.25,34],[16,39.75,20,46.25],[34,39.75,38,46.25],[39.75,62,46.25,66],[39.75,78,46.25,82],[68,49.75,72,56.25],[82,49.75,86,56.25]])b.hall(x0,z0,x1,z1,2,0);
  for(let x=13;x<54;x+=6.2)for(const z of[13,20,27,34])if(R()<.86){b.add('rackshelf',x+R(),z,0);if(R()<.5)b.add('boxes',x+1.2,z+1.7,R()*6);};for(let z=14;z<48;z+=6)for(const x of[67,75,83])if(R()<.85)for(const k of[-1,1])b.add('bookcase',x+k*.95,z,R()<.5?0:P);for(let z=51;z<86;z+=6)for(const x of[13,21,29,36])if(R()<.8)b.add('rackshelf',x,z,0);for(let x=51;x<86;x+=7)for(const z of[62,69,76,83])if(R()<.85){b.add('desk',x,z,0);b.add('chair',x+.1,z+1.1,P);}
  const boxes=[[30,8,0],[56,24,-Q],[88,30,-Q],[8,66,Q],[40,54,-Q],[88,70,-Q],[60,88,P],[8,26,Q]].map(([x,z,a])=>b.wall('extbox',x,z,a,.4));
  b.lamps(12,12,54,38,7.4,7,{gain:.95});b.lamps(66,12,86,48,7,7.4,{gain:.95});b.lamps(12,50,38,86,7,7.4,{gain:.95});b.lamps(50,60,86,86,7.4,7,{gain:.95});for(const[x,z]of[[59,16],[59,32],[18,43],[36,43],[43,64],[43,80],[70,53],[84,53]])b.lamp(x,z,0,.8);
  b.way('stacks',8,14,Q);b.way('chess',88,14,-Q);b.way('school',70,88,P);const spots=[];for(let z=11;z<87;z+=3.2)for(let x=11;x<87;x+=3.2)if(b.freeAt(x,z,.95)&&b.clear(x,z,1.75)&&!b.ways.some(w=>Math.hypot(w.x-x,w.z-z)<5))spots.push([x,z]);
  return finish(b,{boxes,spots});},
 // A haunted house with nobody in it but the guests.
 boo(b){const{R}=b;const rooms=b.suite(8,8,88,88,4,4,{zone:0,w:2.5});b.high(8,8,88,88,1);for(const[i,r]of rooms.entries()){const z=[0,1,2,1,0,2,1,0,2][i%9];b.paint(...r,z);const cx=(r[0]+r[2])/2,cz=(r[1]+r[3])/2;b.lamp(cx-4,cz-4,0,.8);b.lamp(cx+4,cz+4,0,.8);
   if(i%3===0){b.block(cx-2.5,cz-.5,cx+2.5,cz+.5);b.hang('painting'+i%3,cx,cz+.5,0,.6);b.hang('painting'+(i+1)%3,cx,cz-.5,P,.6);}else if(i%3===1){b.block(cx-.6,cz-.6,cx+.6,cz+.6);for(const[x,z]of[[-4,3],[4,-3]])b.add('sheeted',cx+x,cz+z,R()*6);}else{b.add('table',cx,cz);b.add('chair',cx+1,cz,-Q);b.add('chair',cx-1,cz,Q);b.add('floorlamp',cx+4.5,cz-4.5);}
   b.hang('wardrobe',cx,r[1]+.1,0,.8);b.hang('longclock',r[0]+.1,cz+3,Q,.3);if(R()<.6)b.add('trunk',cx+6,cz+6,R());if(R()<.6)b.add('statue',cx-6,cz+6,2.3);if(R()<.6)b.add('sheeted',cx-6,cz-5.6,R()*6);}
  b.way('hotel',8,20,Q);b.way('dark',88,70,-Q);b.way('ship',40,88,P);const beat=rooms.map(r=>[(r[0]+r[2])/2+3,(r[1]+r[3])/2+3]);return finish(b,{beat});},
 // Three roads, nine lanes, no drivers.
 road(b){const{R}=b;b.room(8,8,112,112,0);for(const[z0,z1]of ROADS)b.paint(8,z0,112,z1,1);const cars=[];ROADS.forEach(([z0],r)=>{for(let x=12;x<112;x+=8)b.add('roadline',x,z0+4.5,0);b.add('tunnelmouth',8,z0+4.5,Q);b.add('tunnelmouth',112,z0+4.5,-Q);
   for(let l=0;l<3;l++){const dir=(l+r)&1?-1:1,v=[6.5,8.5,10.5][(l+r)%3],n=v>9?2:3,o=R()*30;for(let i=0;i<n;i++)cars.push({r,z:z0+1.5+l*3,dir,v,u:o+i*ROADLEN/n+R()*8,p:b.mover('car'+(l+i+r)%3,60,z0+1.5+l*3,dir*Q)});}});
  for(const[x0,z0,x1,z1]of[[20,8,34,15],[50,8,66,14],[84,8,100,15],[22,38,38,47],[56,39,70,46],[90,38,104,47],[14,66,28,75],[48,66,64,75],[80,66,96,75],[18,102,34,112],[74,102,92,112]])b.block(x0,z0,x1,z1);
  const buttons=[[42,21.2],[78,36],[36,63.8],[100,92]].map(([x,z],i)=>b.add('crossbutton',x,z,i%2?P:0));for(const z of[22.6,34.6,50.6,62.6,78.6,90.6])for(let x=14+(z%5)*2;x<110;x+=16)b.glow('streetlamp',x,z,(z<24||z>45&&z<52||z>70&&z<80)?0:P,{y:4.1,gain:16,r:.3});
  for(const[x,z,a]of[[27,47,0],[61,46,0],[97,47,0],[21,75,0],[56,75,0],[88,75,0],[27,15,0],[92,15,0],[30,38,P],[96,38,P],[22,66,P],[88,66,P]])b.hang('shopfront',x,z,a,1.6);for(const[x,z]of[[46,42],[80,43],[16,42],[36,70],[72,70],[104,70],[44,18],[74,18],[50,98],[60,106],[104,104]])b.add('tree',x,z,R()*6);for(const[x,z,a]of[[48,49.6,0],[84,49.6,0],[42,77.6,0],[72,77.6,0],[66,91.4,P]])b.add('bench',x,z,a);
  b.way('city',8,18,Q);b.way('park',112,100,-Q);b.way('mall',60,112,P);b.scatter(['mailbox','hydrant','bin'],14,.4,[10,10,110,110],0);return finish(b,{cars,buttons});},
 // Wind tunnels. All three were left on.
 wind(b){const{R}=b;b.hall(8,60,88,88,0,4);const fans=TX.map((x,i)=>{b.hall(x-5,8,x+5,56,1,3);b.hall(x-2,55.75,x+2,60.25,1,0);const L=[[-3.2,49],[1.6,43],[-2.2,36.5],[2.0,30],[-3.4,24],[.4,17.5]];for(const[k,[u,z]]of L.entries()){const s=i===1?-1:1,c=x+u*s+(i===2?(k&1?-.8:.8):0);b.block(c-.9,z,c+.9,z+.5);}
   const p=b.moves(b.add('bigfan',x,8,0));for(let z=13;z<55;z+=7)b.lamp(x,z,0,.9);const sw=b.add('fanswitch',x+4.99,11.4,-Q,{wall:.4});return{x,p,sw,in:[x,61.6],lee:L.map(([u,z],k)=>[x+u*(i===1?-1:1)+(i===2?(k&1?-.8:.8):0),z+1.25])};});
  const gusts=Array.from({length:7},()=>b.mover('gust',48,40,0));b.lamps(12,64,86,86,8,7,{gain:1.05});for(const[x,z]of[[16,68],[32,68],[64,68],[80,68]])b.block(x-.6,z-.6,x+.6,z+.6);for(const x of[20,48,76])b.hang('danger',x+3.2,60,0,.35);
  for(let x=14;x<86;x+=9)if(Math.abs(x-48)>5)b.add(['rackshelf','console','tank','crate'][Math.floor(R()*4)],x,78+R()*3,0);for(const[x,z,w]of[[24,71,8],[56,71,8],[36,82,6],[70,83,8]]){b.block(x-w/2,z-.25,x+w/2,z+.25);b.add('console',x-1,z+.95,0);b.add('boxes',x+2,z-1,0);}for(const[x,z]of[[12,64],[84,64],[41,63.5],[55,63.5]])b.add('tank',x,z);b.add('car1',48,78,Q);b.way('train',8,74,Q);b.way('golf',88,74,-Q);b.way('freight',30,88,P);b.scatter(['paper','boxes','coilrope'],16,.6,[9,61,87,87]);return finish(b,{fans,gusts});},
});
const C_=Math.cos;
