// The sixth batch of levels: floor plans only. Their tasks are in rules6.js, their props in props-lvl6.js.
const Q=Math.PI/2,P=Math.PI,C_=Math.cos,S_=Math.sin;
// ---- shadow play ---- pictures that eight wire sculptures throw on the wall when they stand the right way round.
export const PICS=[
 ['.X.....X.','.XX...XX.','.XXXXXXX.','.X.XXX.X.','.XXXXXXX.','.XXX.XXX.','..XXXXX..','.XXXXXXX.','.XXXXXXX.'],
 ['..XXX....','.X...X...','.X...X...','..XXX....','...X.....','...X.....','...XXX...','...X.....','...XXX...'],
 ['....X....','....XX...','....XXX..','....XXXX.','....X....','....X....','XXXXXXXXX','.XXXXXXX.','..XXXXX..'],
 ['.........','X...X...X','X...X...X','XX.XXX.XX','XXXXXXXXX','XXXXXXXXX','.........','XXXXXXXXX','.........'],
 ['....X....','...XXX...','..XXXXX..','.XXXXXXX.','XXXXXXXXX','.XX.X.XX.','.XXXXXXX.','.XXX.XXX.','.XXX.XXX.'],
 ['..XXX....','.XX.X....','XXXXX....','...XX....','...XXXXXX','..XXXXXXX','..XXXXXX.','...XXXX..','....X....'],
 ['....X....','..XXXXX..','.XXXXXXX.','XXXXXXXXX','X...X...X','....X....','....X....','....X.X..','....XXX..'],
 ['.XX...XX.','XXXX.XXXX','XXXXXXXXX','XXXXXXXXX','.XXXXXXX.','..XXXXX..','...XXX...','....X....','.........']];
export const CELL=.15,THROW=2.3;
// Every filled square of a picture, pushed to a depth of its own: [x, y, z] in squares from the middle of the bottom row.
export const lumps=i=>{let s=i*991+17;const R=()=>(s=Math.imul(s,48271)%2147483647,(s&0xffff)/0x10000);return PICS[i].flatMap((r,j)=>[...r].map((c,k)=>c==='X'?[k-4,8-j,Math.floor(R()*9)-4]:null).filter(v=>v));};
// How far each sculpture on a stage turns when one of them is pushed, in eighths of a turn.
export const LINKED=[[[1]],[[1,1],[0,1]],[[1,2],[1,1]],[[1,1,0],[0,1,1],[0,0,1]]];
export const shaped=v=>v%4===0;
// ---- soft landing ---- where each trampoline is at time t, and whether it holds. Lanes are 24 m wide, their middles at LANE.
export const LANE=[20,48,76],PADR=1.62;
export const PADS=[[[0,54.9],[0,51.3],[1.4,47.9],[0,44.5],[-1.3,41.2],[0,34.9],[0,31.3],[1.4,27.9],[0,24.5],[-1.2,21.1]],[[0,54.9],[0,51.2,2.2,1],[0,47.7,2.6,1.15],[0,44.2,2.2,.9],[0,40.9,1.6,1.3],[0,34.9],[0,31.2,2.4,1.1],[0,27.7,2.8,1],[0,24.2,2.6,1.25],[0,20.9,1.6,1]],[[0,54.9],[0,51.3,0,0,1],[1.3,47.9,0,0,2],[0,44.5,0,0,3],[-1.2,41.2,0,0,1],[0,34.9],[0,31.3,1.0,1,2],[-1.3,27.9,0,0,3],[0,24.5,1.2,1.2,1],[1.1,21.1,0,0,2]]];
export const padAt=(i,k,t)=>{const[x,z,amp=0,sp=0,blink=0]=PADS[i][k],u=(t+blink*1.8)%5.4;return{x:LANE[i]+x+(amp?S_(t*sp*.6+k*1.1)*amp*.7:0),z,up:!blink||u<4.8,soon:!!blink&&u>=3.8&&u<4.8};};
// ---- tilt ---- everything on the table: bumpers, the row of targets, the flippers.
export const TABLE={x0:12,z0:10,x1:72,z1:74,mid:42},BUMP=[[26,26],[42,21],[58,26],[33,38],[51,38],[42,51]],TARGETS=[30,33.4,36.8,40.2,43.6];
// ---- chain reaction ---- the line of dominoes along a run of corners: a place and a heading every step.
export const STEP=1.15;
export function line(pts){const o=[],r=2.2,seg=[];for(let i=0;i<pts.length-1;i++){const[a,b]=[pts[i],pts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=[(b[0]-a[0])/l,(b[1]-a[1])/l],s=i?r:0,e=i<pts.length-2?r:0;for(let d=s;d<=l-e;d+=.05)seg.push([a[0]+u[0]*d,a[1]+u[1]*d]);
  if(e){const c=pts[i+2],m=Math.hypot(c[0]-b[0],c[1]-b[1]),v=[(c[0]-b[0])/m,(c[1]-b[1])/m];for(let k=1;k<70;k++){const t=k/70,p=[b[0]-u[0]*r,b[1]-u[1]*r],q=[b[0]+v[0]*r,b[1]+v[1]*r];seg.push([(1-t)**2*p[0]+2*t*(1-t)*b[0]+t*t*q[0],(1-t)**2*p[1]+2*t*(1-t)*b[1]+t*t*q[1]]);}}}
 let last=null;seg.forEach((p,i)=>{if(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<STEP)return;const n=seg[Math.min(i+2,seg.length-1)],m=seg[Math.max(0,i-2)];o.push({x:p[0],z:p[1],a:Math.atan2(n[0]-m[0],n[1]-m[1])});last=p;});return o;}
export const RUNS=[{pts:[[14,15],[37,15],[37,25],[15,25],[15,34],[36,34]],loose:[.30,.68],v:2.5},{pts:[[58,34],[58,14],[70,14],[70,34],[82,34],[82,14]],loose:[.20,.50,.80],v:2.6},{pts:[[16,58],[78,58],[78,80],[28,80],[28,69],[64,69]],loose:[.16,.42,.62,.85],v:2.9}];
export const HOLDS=13; // seconds a loose domino stays up
// ---- two left feet ---- dance floors: middle, tiles a side, seconds a beat, beats to hit, lit tiles.
export const TILE=1.6,FLOORS=[{x:21,z:70,n:6,T:2.3,need:10,lit:7,dj:[21,59.4]},{x:75,z:70,n:7,T:2.0,need:12,lit:7,dj:[75,58.6]},{x:48,z:28,n:9,T:1.75,need:15,lit:9,dj:[48,14.6]}];
export const tileAt=(f,i,j)=>[f.x+(i-(f.n-1)/2)*TILE,f.z+(j-(f.n-1)/2)*TILE];
// ---- table for six ---- three tables, each with one more guest than the last.
export const HATS=['RED','BLUE','GREEN','GOLD','PINK','WHITE'];
const CLUE={at:(s,a,b)=>s[a]===b,next:(s,a,b,n)=>[1,n-1].includes((s[a]-s[b]+n)%n),apart:(s,a,b,n)=>![1,n-1].includes((s[a]-s[b]+n)%n),over:(s,a,b)=>s[a]>s[b],face:(s,a,b,n)=>n%2===0&&(s[a]-s[b]+n)%n===n/2};
export const holds=(c,s,n)=>CLUE[c[0]](s,c[1],c[2],n);
export const clueText=([k,a,b])=>({at:`${HATS[a]} is in seat ${b+1}`,next:`${HATS[a]} is beside ${HATS[b]}`,apart:`${HATS[a]} is NOT beside ${HATS[b]}`,over:`${HATS[a]}’s number is higher than ${HATS[b]}’s`,face:`${HATS[a]} is straight across from ${HATS[b]}`})[k];
const perms=n=>{const o=[],f=(a,l)=>{if(!l.length)o.push(a);l.forEach((v,i)=>f([...a,v],[...l.slice(0,i),...l.slice(i+1)]));};f([],[...Array(n).keys()]);return o;};
// s[guest] = seat. Clues that leave exactly one way to sit, with none to spare.
export function seating(n,R){const all=perms(n),sol=all[Math.floor(R()*all.length)],mix=l=>l.map(v=>[R(),v]).sort((a,b)=>a[0]-b[0]).map(v=>v[1]),pool=[];for(let a=0;a<n;a++)for(let b=0;b<n;b++){if(a===b)continue;for(const k of['next','apart','over','face'])if((k==='over'||a<b)&&CLUE[k](sol,a,b,n))pool.push([k,a,b]);}
 const a0=Math.floor(R()*n),c=[['at',a0,sol[a0]]];let left=all.filter(s=>holds(c[0],s,n));for(const q of mix(pool)){if(left.length===1)break;const l=left.filter(s=>holds(q,s,n));if(l.length<left.length){c.push(q);left=l;}}
 for(let i=c.length-1;i>0;i--){const d=c.filter((_,j)=>j!==i);if(all.filter(s=>d.every(q=>holds(q,s,n))).length===1)c.splice(i,1);}return{n,sol,clues:c,only:all.filter(s=>c.every(q=>holds(q,s,n))).length};}
export const TABLES=[[48,21,4],[25,60,5],[70,62,6]],SITR=2.55;
export const seatAt=(t,k)=>{const[x,z,n]=TABLES[t],a=k/n*P*2+P/2;return[x+C_(a)*SITR,z+S_(a)*SITR,Math.atan2(-C_(a),-S_(a))];};
export const BUILD6=finish=>({
 // A theatre with no actors. The scenery does all the work.
 shade(b){const{R}=b;b.hall(34,34,62,62,0,6);b.hall(30,8,66,28,1,5);b.hall(68,30,88,66,1,5);b.hall(30,68,66,88,1,5);b.hall(8,30,28,66,1,5);for(const[x,z]of[[8,8],[70,8],[8,70],[70,70]])b.hall(x,z,x+18,z+18,2,2);
  for(const[x0,z0,x1,z1]of[[46,27.75,50,34.25],[61.75,46,68.25,50],[46,61.75,50,68.25],[27.75,46,34.25,50]])b.hall(x0,z0,x1,z1,0,1);for(const[x0,z0,x1,z1]of[[25.75,15,30.25,18],[65.75,15,70.25,18],[25.75,78,30.25,81],[65.75,78,70.25,81],[15,25.75,18,30.25],[78,25.75,81,30.25],[15,65.75,18,70.25],[78,65.75,81,70.25]])b.hall(x0,z0,x1,z1,2,0);
  const stages=[[0,[[48,8]]],[-Q,[[88,41],[88,55]]],[P,[[39,88],[57,88]]],[Q,[[8,37],[8,48],[8,59]]]].map(([a,l],n)=>({n,a,pieces:l.map(([x,z],i)=>{const s=S_(a),c=C_(a),X=x+s*5.4,Z=z+c*5.4;b.add('shscreen',x,z,a,{wall:2.4});b.add('footlight',x+s*9.4,z+c*9.4,a+P);return{x:X,z:Z,wx:x,wz:z,a};})}));
  let id=0;for(const s of stages)for(const q of s.pieces){q.pic=id++;q.p=b.moves(b.add('sculpt'+q.pic,q.x,q.z,s.a));q.sh=b.mover('shadow'+q.pic+'_0',q.wx,q.wz,s.a);}
  for(const[x,z,a]of[[38,24.6,P],[43,24.6,P],[53,24.6,P],[58,24.6,P],[72.4,36,Q],[72.4,60.4,Q],[36,71.6,0],[60,71.6,0],[24,34.4,-Q],[24,62,-Q]])b.add('seats',x,z,a+P);
  b.add('chandelier',48,48);b.add('sofa',48,38,0);b.add('sofa',48,58,P);for(const[x,z]of[[37,37],[59,37],[37,59],[59,59]])b.add('statue',x,z,x<48?.7:-.7);for(const[x,z]of[[42,48],[54,48]])b.add('planter',x,z);
  for(const[x,z]of[[8,8],[70,8],[8,70],[70,70]]){b.hang('wardrobe',x+5,z<40?z:z+18,z<40?0:P,.8);b.hang('wardrobe',x+9,z<40?z:z+18,z<40?0:P,.8);b.add('coatrail',x+5.4,z+13.4,.2);b.add('coatrail',x+13,z+13.2,1.4);b.add('trunk',x+13,z<40?z+2.4:z+15.6,R());b.add('trunk',x+14.6,z<40?z+4:z+14,R()*3);b.add('sheeted',x+6,z+9.5,R()*6);b.add('table',x+11,z+9.5);b.add('chair',x+12,z+9.5,-Q);b.add('sheeted',x<40?x+3:x+15,z<40?z+4:z+14,1);}
  b.lamps(39,39,57,57,9,9,{gain:1});b.lamps(34,12,62,24,9.3,12,{gain:.55});b.lamps(34,72,62,84,9.3,12,{gain:.55});b.lamps(72,34,84,62,12,9.3,{gain:.55});b.lamps(12,34,24,62,12,9.3,{gain:.55});for(const[x,z]of[[8,8],[70,8],[8,70],[70,70]])b.lamps(x+4,z+4,x+14,z+14,10,10,{gain:.8});for(const[x,z]of[[48,31],[65,48],[48,65],[31,48]])b.lamp(x,z,0,.7);
  b.way('attic',8,15,Q);b.way('gallery',88,20,-Q);b.way('boo',88,80,-Q);b.way('seat',8,82,Q);return finish(b,{stages});},
 // Somebody took the floor out of a sports hall and filled the hole with plastic balls.
 bounce(b){const{R}=b;b.hall(8,66,88,88,0,4);b.hall(8,90,40,112,2,2);b.hall(56,90,88,112,2,2);b.hall(44,90,52,112,0,1);for(const[x0,z0,x1,z1]of[[20,87.75,25,90.25],[71,87.75,76,90.25],[46,87.75,50,90.25],[39.75,99,44.25,103],[51.75,99,56.25,103]])b.room(x0,z0,x1,z1,0);
  const ends=LANE.map((x,i)=>{b.hall(x-12,8,x+12,62,1,6);b.hall(x-2.5,61.75,x+2.5,66.25,0,1);if(!b.sub){b.water(x-12,18,x+12,34,1);b.water(x-12,38,x+12,54,1);for(let z=20;z<54;z+=4)for(let u=-10;u<12;u+=4)if(Math.abs(z-36)>1)b.add('ballpit'+(Math.abs(x+u*3+z)%3|0),x+u,z,Math.floor(R()*4)*Q);}
   for(const s of[-1,1]){b.add('foamblock',x+s*9.6,58.4,R());b.add('foamstack',x+s*8,11.2,R()*6);}b.add('rope',x-6,54.9,0);b.add('rope',x+6,54.9,0);return b.add('landbell',x,12.4,0);});
  for(const[x,z]of[[14,70],[33,84],[48,72],[62,84],[82,70]])b.add('foamstack',x,z,R()*6);for(const[x,z]of[[34,70],[62,70],[26,78],[70,78]])b.add('foamblock',x,z,R()*3);for(const x of[18,30,66,78])b.add('bench',x,86.6,P);
  for(const x0 of[8,56]){for(let i=0;i<4;i++){b.add('table',x0+7+i*6,104);b.add('chair',x0+8+i*6,104,-Q);b.add('chair',x0+6+i*6,104,Q);}for(let i=0;i<5;i++)b.hang('lockerbank',x0+4+i*5.5,112,P,.9);b.add('foamstack',x0+5,94,1);b.add('foamblock',x0+27,95,.6);b.add('sofa',x0+14,95,0);}
  for(const x of LANE){b.lamps(x-7,12,x+7,60,7,8,{gain:1.2});b.lamp(x,64,0,.8);}b.lamps(13,70,85,85,8,7.5,{gain:1.05});b.lamps(12,94,37,108,8,7,{gain:.95});b.lamps(60,94,85,108,8,7,{gain:.95});for(const z of[94,101,108])b.lamp(48,z,0,.8);
  b.way('toy',8,78,Q);b.way('line',88,78,-Q);b.way('tilt',48,112,P);b.way('suburb',8,100,Q);return finish(b,{ends});},
 // A pinball table for something with very large hands. The ball is whoever is standing on it.
 tilt(b){const{R}=b,T=TABLE;b.hall(T.x0,T.z0,T.x1,T.z1,1,8);b.hall(73,14,78,82,2,4);b.hall(71.5,14,73.25,20,1,4);b.hall(8,80,88,90,0,4);b.hall(82,8,90,90,0,3);b.hall(39,73.75,45,80.25,1,2);b.hall(77.75,78,82.25,82,0,1);b.hall(78,82,82.25,88,0,3);
  // The funnel down to the drain, and the two kickers above it.
  for(let k=0;k<11;k++){const w=2.2*(11-k),z=T.z1-k*1;b.block(T.x0,z-1,T.x0+w,z);b.block(T.x1-w,z-1,T.x1,z);}
  for(const[x,z]of[[20,52],[64,52]])b.block(x-.5,z-5,x+.5,z+4);b.add('tstar',42,35.5);for(const[x,z]of[[20,40],[64,40],[42,60],[26,56],[58,56],[42,15.5]])b.add('tarrow',x,z,0);for(let k=0;k<9;k++)for(const s of[-1,1])b.add('tdot',42+s*(10+k*1.9),31+Math.abs(k-4)*2.2-3);for(const[x,z,a]of[[30,14.5,.35],[54,14.5,-.35],[24.5,48,1.2],[59.5,48,-1.2],[17.5,20,1.1],[66.5,20,-1.1]])b.add('trail6',x,z,a);const bumps=BUMP.map(([x,z])=>b.moves(b.add('bumper',x,z,0))),targets=TARGETS.map(z=>b.moves(b.add('droptgt',T.x0,z,Q))),hole=b.add('jackpot',42,10,0,{wall:1.4}),flips=[-1,1].map(s=>b.moves(b.add('flipper',42+s*6.4,66.4,s>0?P:0)));
  const plunger=b.add('plunger',75.5,81.4,P);for(const x of[20,32,52,64])b.hang('scorelight',x,10,0,1);for(let z=26;z<70;z+=12)b.hang('scorelight',73,z,Q,1);
  for(const x of[14,24,34,52,62])b.hang('cab'+(x%4),x,90,P,.5);for(const x of[17,27,57,67])b.add('bench',x,82,0);for(const z of[14,24,46,58])b.hang('cab'+(z%4),90,z,-Q,.5);for(const z of[18,34,52,68])b.add('planter',88.6,z);b.add('jukebox',48,89.2,P);b.add('reception',30,86,P);
  b.lamps(18,16,66,70,8,9,{gain:1.05});for(let z=18;z<80;z+=9)b.lamp(75.5,z,0,.8);b.lamps(12,85,84,85,8,8,{gain:1});for(let z=13;z<80;z+=8)b.lamp(86,z,0,.9);b.lamp(42,77,0,.8);
  b.way('arcade',8,85,Q);b.way('fair',90,38,-Q);b.way('bounce',86,8,0);return finish(b,{bumps,targets,hole,flips,plunger});},
 // Dominoes taller than people, set up by somebody very patient.
 domino(b){const{R}=b;b.hall(8,8,44,40,1,5);b.hall(52,8,88,40,1,5);b.hall(8,52,88,88,1,7);b.hall(8,43,88,49,0,2);b.hall(46,8,50,43,0,1);for(const[x0,z0,x1,z1]of[[20,39.75,24,43.25],[72,39.75,76,43.25],[12,48.75,16,52.25],[46,48.75,50,52.25],[82,48.75,86,52.25],[43.75,20,46.25,23],[49.75,20,52.25,23],[46,42.75,50,43.25]])b.hall(x0,z0,x1,z1,0,0);
  const runs=RUNS.map((q,r)=>{const l=line(q.pts),n=l.length,loose=q.loose.map(u=>Math.round(u*n));l.forEach((d,i)=>{d.loose=loose.includes(i);d.p=b.moves(b.add(d.loose?'domloose':'domino'+i%5,d.x,d.z,d.a));});const e=l[n-1];return{l,loose,v:q.v,gong:b.add('domgong',e.x+S_(e.a)*1.75,e.z+C_(e.a)*1.75,e.a+P)};});
  b.lamps(13,13,40,36,9,7.6,{gain:1.05});b.lamps(57,13,84,36,9,7.6,{gain:1.05});b.lamps(13,56,84,84,8.8,9.2,{gain:1.1});b.lamps(12,46,86,46,9.2,9,{gain:.9});for(const z of[12,20,28,36])b.lamp(48,z,0,.75);
  for(const[x,z,a]of[[10,48,P],[30,49,P],[58,49,P],[68,49,P],[34,43,0],[60,43,0]])b.hang('painting'+Math.floor(R()*3),x,z,a,.6);for(const x of[28,40,56,66])b.add('bench',x,44.1,0);for(const[x,z]of[[9.6,87],[86.6,87],[86.6,53.6],[9.6,38.6],[42.6,38.6],[53.4,38.6],[86.6,9.4]])b.add('planter',x,z);for(const[x,z,a]of[[22,75,0],[52,74.5,0],[46,63.6,0]])b.add('domcrate',x,z,a+R()*.4);b.add('domcrate',26,20,.2);
  b.way('chess',8,46,Q);b.way('stacks',88,46,-Q);b.way('minute',48,8,0);return finish(b,{runs});},
 // The last place still open. Nobody has asked anybody to dance in thirty years.
 dance(b){const{R}=b;b.hall(8,52,34,88,1,4);b.hall(62,52,88,88,2,4);b.hall(20,8,76,46,3,7);b.hall(38,50,58,88,0,3);b.hall(8,8,16,48,0,1);b.hall(80,8,88,48,0,1);for(const[x0,z0,x1,z1]of[[33.75,68,38.25,72],[57.75,68,62.25,72],[46,45.75,50,50.25],[15.75,24,20.25,28],[75.75,24,80.25,28],[10,47.75,14,52.25],[82,47.75,86,52.25]])b.hall(x0,z0,x1,z1,0,0);
  const floors=FLOORS.map((f,i)=>{for(let k=0;k<f.n;k++)for(let j=0;j<f.n;j++)b.add('dtile',...tileAt(f,k,j));return b.add('djbooth',...f.dj,0);});
  for(const f of FLOORS)b.add('discoball',f.x,f.z);for(const[x,z,a]of[[10,84,Q],[10,78,Q],[32,84,-Q],[86,84,-Q],[86,56,-Q],[64,84,Q]])b.add('sofa',x,z,a);for(const[x,z]of[[24,12],[24,42],[72,12],[72,42],[30,43.4],[66,43.4]]){b.add('table',x,z);b.add('chair',x+1,z,-Q);b.add('chair',x-1,z,Q);}
  b.add('reception',48,60,0);b.add('jukebox',38.8,80,Q);b.add('jukebox',57.2,58,-Q);for(const z of[13,20,34,41]){b.hang('lockerbank',8,z,Q,.9);b.hang('lockerbank',88,z,-Q,.9);}for(const[x,z]of[[40,52],[56,52],[40,86],[56,86],[22,10],[74,10]])b.add('planter',x,z);for(const x of[26,34,62,70])b.add('speakerstack',x,9.4,0);for(const[x,z]of[[10,54],[32,54],[64,54]])b.add('speakerstack',x,z,0);
  b.lamps(13,57,31,85,9,9,{gain:.9});b.lamps(66,57,85,85,9,9,{gain:.9});b.lamps(26,13,71,42,9,9.4,{gain:.9});b.lamps(42,55,56,84,7,7.2,{gain:1});for(const z of[12,20,30,38,45])for(const x of[12,84])b.lamp(x,z,0,.8);
  b.way('rink',48,88,P);b.way('hotel',8,30,Q);b.way('office',88,30,-Q);return finish(b,{booths:floors});},
 // Three dinners, none of them started, because nobody will say who sits where.
 seat(b){const{R}=b;b.hall(30,8,66,34,1,5);b.hall(8,44,42,76,1,6);b.hall(52,44,88,80,1,7);b.hall(8,8,26,34,2,2);b.hall(70,8,88,34,3,3);b.hall(8,36,88,42,0,1);b.hall(44,42,50,88,0,1);b.hall(8,82,50,88,0,1);for(const[x0,z0,x1,z1]of[[46,33.75,50,36.25],[16,33.75,19,36.25],[77,33.75,80,36.25],[22,41.75,26,44.25],[68,41.75,72,44.25],[25.75,18,30.25,21],[65.75,18,70.25,21],[41.75,58,44.25,62],[49.75,60,52.25,64],[22,75.75,26,82.25]])b.hall(x0,z0,x1,z1,0,0);
  let id=0;const tables=TABLES.map(([x,z,n],t)=>{b.add('dinetable'+n,x,z,0);b.add('chandelier',x,z);const guests=Array.from({length:n},(_,k)=>{const[X,Z,a]=seatAt(t,k);return b.moves(b.add('guest'+k,X,Z,a));}),bell=b.add('dinnerbell',x+4.6,z+3.2,0);return{t,x,z,n,guests,bell};});
  for(const[x,z,a]of[[33,10,.8],[63,10,-.8],[11,47,.8],[39,73,-2.4],[55,47,.8],[85,77,-2.4]])b.add('statue',x,z,a);for(const[x,z,a]of[[40,8,0],[56,8,0],[8,54,Q],[8,66,Q],[88,56,-Q],[88,68,-Q],[62,80,P],[78,80,P],[60,36,0],[36,36,0]])b.hang('painting'+Math.floor(R()*3),x,z,a,.6);
  for(const[x,z]of[[34,31],[62,31],[11,73],[39,47],[85,47],[55,77]])b.add('sideboard',x,z,z>40&&z<60||z<32?0:P);for(const x of[11,15,19,23])b.hang('wardrobe',x,8,0,.8);for(const[x,z]of[[12,26],[21,26]])b.add('bench',x,z,0);b.add('trunk',22,14,.4);
  for(const x of[74,79,84])b.hang('oven',x,8,0,.85);for(const[x,z]of[[75.5,15],[82.5,15],[75.5,25],[82.5,25]])b.add('galley',x,z,0);for(const[x,z]of[[12.5,15],[18,17.5],[13,22]])b.add('coatrail',x,z,.1);for(const x of[72.6,86.6])b.add('trunk',x,31.5,.3);for(const z of[12,24])b.hang('radiator',88,z,-Q,.8);for(const[x,z]of[[20,39],[58,41.2],[82,41.2],[45,70],[45,52],[14,87.2],[36,87.2]])b.add('planter',x,z);b.hang('longclock',50,74,-Q,.3);b.hang('longclock',44,80,Q,.3);
  b.lamps(35,12,62,30,9,9,{gain:.9});b.lamps(12,48,38,72,8.6,8,{gain:.9});b.lamps(56,48,84,76,9,9.3,{gain:.95});b.lamps(12,12,23,30,10,9,{gain:.85});b.lamps(74,12,85,30,10,9,{gain:1.1});b.lamps(12,39,86,39,9,9,{gain:.75});for(const z of[48,56,66,74,85])b.lamp(47,z,0,.75);for(const x of[12,21,30,39])b.lamp(x,85,0,.75);
  b.way('hotel',8,20,Q);b.way('mirror',88,39,-Q);b.way('shade',8,85,Q);return finish(b,{tables});},
});
