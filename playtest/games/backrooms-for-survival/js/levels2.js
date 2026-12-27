// More floor plans for the tree of levels. Same helpers as levels.js; every plan, puzzle and name here is our own.
import {hyp} from './kit.js';
const Q=Math.PI/2,P=Math.PI;
// Which station each line goes to next. The map on the station walls (signs2.js) is drawn from this.
export const LINE={red:[2,3,4,5,6,1],blue:[4,6,5,2,1,3]};
// The two halves of a mirror chamber on a one metre grid: every pair of places you and your reflection can reach together, and how.
export function twinPaths(c,from){const W=c.w,D=c.d,free=(x,z,s)=>x>=0&&z>=0&&x<W&&z<D&&!(s?c.right:c.left)[z*W+x],id=(a,b)=>a*W*D+b,cell=(x,z)=>z*W+x,f=from||[...c.start,...c.start],prev=new Map([[id(cell(f[0],f[1]),cell(f[2],f[3])),null]]),q=[[...f,0]];
 for(let i=0;i<q.length;i++){const[x,z,u,v,n]=q[i];if(x===c.a[0]&&z===c.a[1]&&u===c.b[0]&&v===c.b[1]){const o=[];let k=id(cell(x,z),cell(u,v));while(prev.get(k)){const[p,m]=prev.get(k);o.unshift(m);k=p;}return o;}
  for(const[dx,dz]of[[1,0],[-1,0],[0,1],[0,-1]]){if(!free(x+dx,z+dz,0))continue;const o=free(u+dx,v+dz,1),U=o?u+dx:u,V=o?v+dz:v,k=id(cell(x+dx,z+dz),cell(U,V));if(prev.has(k))continue;prev.set(k,[id(cell(x,z),cell(u,v)),[dx,dz]]);q.push([x+dx,z+dz,U,V,n+1]);}}return null;}
export const BUILD2=finish=>({
 // Six stations with no way to walk between them. The trains are the corridors.
 train(b){const{R}=b,st=[],Z=[[0,3],[1,2],[2,1],[3,0],[0,2],[1,3]];for(let i=0;i<6;i++){const x0=i%2?78:8,z0=8+Math.floor(i/2)*45,x1=x0+58,z1=z0+34,h=[3,2,5,2,4,3][i],zn=[0,1,2,0,1,2][i];b.hall(x0,z0,x1,z1,zn,h);b.water(x0,z0,x1,z0+4,1);b.water(x0,z1-4,x1,z1,1);
   const cx=x0+29,cz=z0+17;for(const x of[x0+7,x0+18,x0+40,x0+51])for(const z of[cz-7,cz+7])b.block(x-.5,z-.5,x+.5,z+.5);st.push({n:i+1,x:cx,z:cz,x0,z0,x1,z1,red:{x:cx,z:z0+2,a:0},blue:{x:cx,z:z1-2,a:P}});
   for(const[k,t]of[['red',st[i].red],['blue',st[i].blue]]){b.add('train_'+k,t.x,t.z,t.a);b.glow(null,t.x,t.z+(k==='red'?2.6:-2.6),0,{y:2.4,gain:5,r:.3,col:k==='red'?[1,.45,.35]:[.4,.6,1]});}
   for(const s of[-1,1]){b.add('linemap',cx+s*8,cz,s>0?Q:-Q);b.add('ndoorpost'+(i+1),cx+s*4.5,cz-8.5,0);b.add('ndoorpost'+(i+1),cx-s*4.5,cz+8.5,P);}
   const seat=i%3===1?'bench':'seats';for(const s of[-1,1])for(const x of[14,22])b.add(seat,cx+s*x,cz,s>0?-Q:Q);b.lamps(x0+7,z0+7.5,x1-5,z1-6,11,9.5,{gain:1.1,dead:.12,flick:.05});for(const[u,v]of Z.slice(i,i+1))for(let q=0;q<3;q++)b.add(['suitcase','bin','trunk'][(u+q)%3],x0+4+v*6+q*2.1,cz+4.4-q*4,R()*6);}
  const stamps=st.map(s=>b.add('stamper',s.x,s.z,0));b.way('city',8,25,Q);b.way('air',136,25,-Q);b.way('ship',8,115,Q);b.way('snow',136,70,-Q);b.scatter('paper',24,.2);return finish(b,{st,stamps});},
 // Three chambers cut in two by a row of bars. Your reflection walks the other half.
 mirror(b){const{R}=b;b.hall(14,6,82,24,0,2);for(const x of[26,48,70])b.add('chandelier',x,15,0);b.lamps(20,10,78,21,9.6,9,{gain:.7,col:[1,.86,.66]});const rooms=[];
  [[3,18],[5,19],[8,20]].forEach(([n,D],q)=>{const z0=[30,50,71][q]+.0,w=24;let c=null;for(let t=0;t<400&&!c;t++){const mk=k=>{const g=new Uint8Array(w*D);for(let i=0;i<k;i++){const X=1+Math.floor(R()*(w-5)),Z=3+Math.floor(R()*(D-6)),v=R()<.5,L=2+Math.floor(R()*5);for(let j=0;j<L;j++){const x=X+(v?0:j),z=Z+(v?j:0);if(x<w-1&&z<D-2)g[z*w+x]=1;}}return g;};
    const e={w,d:D,left:mk(n+2),right:mk(n+5),start:[12,1],a:[3+Math.floor(R()*18),D-3-Math.floor(R()*3)],b:[3+Math.floor(R()*18),D-3-Math.floor(R()*4)]};if(e.left[e.a[1]*w+e.a[0]]||e.right[e.b[1]*w+e.b[0]]||e.left[w+12]||e.right[w+12]||e.a[0]===e.b[0]&&e.a[1]===e.b[1])continue;const p=twinPaths(e);if(p&&p.length>18+q*5&&p.length<64)c=e;}
   if(!c)throw new Error('mirror: no chamber '+q);b.hall(23,z0,47,z0+D,1,1);b.hall(49,z0,73,z0+D,2,1);b.hall(47,z0,49,z0+D,2,1);b.cut(47,z0,47.25,z0+D,3);b.cut(48.75,z0,49,z0+D,3);
   for(let z=0;z<D;z++)for(let x=0;x<w;x++){if(c.left[z*w+x])b.block(46-x,z0+z,47-x,z0+z+1);if(c.right[z*w+x])b.block(49+x,z0+z,50+x,z0+z+1);}
   for(let z=1;z<D;z+=2)b.add('bars',48,z0+z,Q);if(D%2)b.add('bars',48,z0+D-1,Q);c.z0=z0;c.at=(x,z)=>[46.5-x,z0+z+.5];c.to=(x,z)=>[49.5+x,z0+z+.5];c.A=b.add('plate',...c.at(...c.a),0);c.B=b.add('plate',...c.to(...c.b),0);
   b.gate(34.5,z0-.25-(q?.75:0),2,true);if(q)b.room(33.5,z0-2,35.5,z0-1,1,2);else b.room(33.5,24,35.5,z0-.25,1,2);b.room(33.5,z0-(q?.75:.25),35.5,z0,1,2);if(q)b.room(33.5,[0,48,69][q],35.5,z0-1,1);
   b.lamps(27,z0+4,45,z0+D-3,8.4,6,{gain:1.1,col:[1,.9,.72]});b.lamps(53,z0+4,71,z0+D-3,8.4,6,{gain:1.1,col:[.62,.8,1]});rooms.push(c);});
  b.gates.forEach((g,i)=>{g.set=i;});for(const[x,z,a]of[[20,6,0],[36,6,0],[60,6,0],[76,6,0]])b.hang('painting'+(x%3),x,z,a,.7);for(const x of[18,78])b.add('statue',x,19,x<40?Q:-Q);for(const x of[30,42,54,66])b.add('armchair',x,21.5,P);
  b.way('hotel',14,15,Q);b.way('doors',82,15,-Q);b.way('gallery',48,6,0);return finish(b,{rooms});},
 // A board of four metre squares under a very high roof. You move like a knight.
 chess(b){const{R}=b;b.hall(18,18,78,78,2,11);for(let z=0;z<8;z++)for(let x=0;x<8;x++)b.paint(32+x*4,32+z*4,36+x*4,36+z*4,(x+z)%2);
  for(const[x0,z0,x1,z1]of[[6,30,17.75,66],[78.25,30,90,66],[30,6,66,17.75],[30,78.25,66,90]]){b.hall(x0,z0,x1,z1,3,2);const v=x1-x0<z1-z0;if(v){const x=x0<40?17.75:78;b.room(x,43,x+.25,46,3,2);b.room(x,52,x+.25,55,3,2);}else{const z=z0<40?17.75:78;b.room(43,z,46,z+.25,3,2);b.room(52,z,55,z+.25,3,2);}}
  for(const x of[24,72])for(const z of[24,48,72]){b.block(x-1,z-1,x+1,z+1);}const men=['pawn','rook','bishop','queen','pawn'];for(let i=0;i<5;i++){b.add('c_'+men[i],11.5,34+i*7,R()*6);b.add('c_'+men[(i+2)%5],84.5,34+i*7,R()*6);}for(let x=34;x<66;x+=6)b.add('bookcase',x,7.6,0);for(const x of[38,48,58])b.add('table',x,85,0);
  b.lamps(36,36,62,62,8.4,8.4,{gain:2.2,col:[1,.94,.82]});b.lamps(22,22,76,24,9,9,{gain:1.2});b.lamps(22,72,76,75,9,9,{gain:1.2});for(const x of[11,85])b.lamps(x,34,x+1,64,9,7,{gain:.9});b.lamps(34,11,64,12,8,9,{gain:.9});b.lamps(34,84,64,85,8,9,{gain:.9});
  b.way('doors',6,48,Q);b.way('gallery',90,48,-Q);b.way('toy',48,90,P);return finish(b,{});},
 // A playroom for somebody forty feet tall. The railway goes round and through it.
 toy(b){const{R}=b;b.hall(8,8,112,112,0,11);b.paint(20,20,100,100,1);const at=i=>28+i*32;
  for(const[x0,z0,w,d]of[[38,38,12,12],[70,38,12,12],[38,70,12,12],[70,70,12,12]])b.paint(x0,z0,x0+w,z0+d,2);
  const node=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++)node.push([at(i),at(j)]);for(let j=0;j<3;j++)for(let i=0;i<2;i++)for(let k=1;k<15;k++){b.add('rail',at(i)+1+k*2,at(j),Q);b.add('rail',at(j),at(i)+1+k*2,0);}
  const levers=[1,3,4,5,7].map(n=>({n,p:b.add('switch',node[n][0]+2.4,node[n][1]+2.4,0)}));node.forEach(([x,z],n)=>b.add([1,3,4,5,7].includes(n)?'turntable':'railbend',x,z,{0:0,2:-Q,8:P,6:Q}[n]||0));
  for(const[x,z,t,a]of[[14,14,0,.2],[17,20,1,.9],[104,16,2,.4],[98,13,0,1.2],[15,104,1,.3],[21,106,2,.8],[104,103,0,.1],[99,107,1,.6],[44,44,2,.3],[76,45,0,.7],[44,76,1,.5],[77,76,2,.1],[40,13,1,.6],[78,107,0,.2],[13,48,2,.5],[107,74,1,.2]]){b.add('block'+t,x,z,a);}
  for(const[x,z]of[[47,48],[73,41],[41,73],[80,80]])b.add('ballfloat',x,z,0);b.add('c_pawn',72,72,0);b.add('c_pawn',12,75,0);b.add('trunk',106,42,-Q);b.add('swing',60,14,0);b.lamps(20,20,102,102,16.2,16.2,{gain:3.2,col:[1,.93,.78]});
  b.way('attic',8,60,Q);b.way('arcade',112,60,-Q);b.way('chess',60,112,P);return finish(b,{node,levers});},
 // Grey dust, black sky, and cracks too wide to step over. Everything weighs a sixth.
 moon(b){const{R}=b;b.blob(60,60,49,0,.10);const crack=(v,c)=>{let o=0;for(let q=6;q<114;q+=2){o+=(R()-.5)*1.6;o=Math.max(-3,Math.min(3,o));const w=2.1+R()*.6;v?b.water(c+o-w,q,c+o+w,q+2,1):b.water(q,c+o-w,q+2,c+o+w,1);}};crack(true,42);crack(true,78);crack(false,42);crack(false,78);
  const isl=[];for(let j=0;j<3;j++)for(let i=0;i<3;i++)isl.push([24+i*36,24+j*36]);const cx=60,cz=60;b.add('lander',cx,cz,.4);const dishes=[[30,30],[90,91],[91,30]].map(([x,z])=>b.add('dish',x,z,0));const tanks=[[60,54],[33,58],[88,61],[60,90],[60,30]].map(([x,z])=>b.add('oxygen',x,z,0));
  for(const[x,z]of dishes.map(d=>[d.x,d.z]).concat(tanks.map(d=>[d.x,d.z])))b.glow(null,x+.8,z+.8,0,{y:2.2,gain:7,r:.3,col:[.75,.9,1]});b.glow(null,cx+3,cz+2,0,{y:3,gain:22,r:.5,col:[1,.92,.7]});for(const[x,z]of[[24,60],[60,100],[97,60],[60,20],[24,95]])b.glow(null,x,z,0,{y:4,gain:20,r:.7,col:[.7,.82,1]});
  b.scatter('rockpile',46,.7);b.scatter('rockpile',20,.6,[44,44,76,76]);b.way('elec',60,8,0);b.way('pools',10,60,Q);b.way('snow',112,60,-Q);return finish(b,{dishes,tanks,isl});},
 // Below decks on something large that has never found a harbour.
 ship(b){const{R}=b;for(const z of[14,48,82])b.hall(6,z-2.5,90,z+2.5,0,0);for(const x of[9,87])b.hall(x-2,12,x+2,84,0,0);b.hall(16,18,80,43,1,4);b.hall(16,53,80,78,1,4);for(const x of[30,66]){b.room(x-1.25,16.5,x+1.25,18,0,2);b.room(x-1.25,43,x+1.25,45.5,0,2);b.room(x-1.25,50.5,x+1.25,53,0,2);b.room(x-1.25,78,x+1.25,79.5,0,2);}
  b.hall(34,84.75,62,91,2,1);b.room(46,84.5,50,84.75,2,2);b.hall(34,5,62,11.25,3,0);b.room(46,11.25,50,11.5,3,2);
  // Lanes of cargo across both holds. The crates run the whole width whenever she rolls.
  const crates=[];for(const z of[23,27.5,33.5,38,58,62.5,68.5,73])for(const x of[34,62])crates.push({x,z,k:R()*.5,w:12+R()*2});for(const x of[17.2,78.8])for(const z of[20.5,30.5,41,55.5,65.5,76])b.add('boxes',x,z,0);
  const pumps=[[24,30.5],[72,65.5],[24,65.5]].map(([x,z])=>b.wall('valve',x<48?16:80,z,x<48?Q:-Q,.7));const helm=b.add('helm',48,88.6,P);for(const x of[37,41,55,59])b.hang('porthole',x,91,P,.4);for(const x of[20,30,66,76])for(const z of[14,48,82])b.hang('porthole',x,z-2.5,0,.4);
  for(const x of[37,43,53,59])b.add('bed',x,6.4,0);b.add('table',48,8,0);b.add('console',56,86.2,0);b.add('console',40,86.2,0);
  for(const z of[14,48,82])b.lamps(12,z,88,z+.1,9.6,9,{gain:.75,flick:.10,dead:.1,col:[1,.82,.55]});for(const x of[9,87])b.lamps(x,22,x+.1,78,9,9.6,{gain:.7,col:[1,.82,.55]});for(const z of[24,37,59,72])b.lamps(24,z,74,z+.1,12,9,{gain:1.3,col:[1,.7,.42]});b.lamps(38,87.5,60,88,9,9,{gain:.8,col:[.6,.85,1]});b.lamps(38,8,60,8.4,9,9,{gain:.7,col:[1,.82,.55]});
  b.way('ocean',6,48,Q);b.way('train',90,48,-Q);b.way('pools',90,14,-Q);return finish(b,{crateAt:crates,pumps,helm});},
 // Marble, velvet ropes and three rooms where light has to be shown the way.
 gallery(b){const{R}=b;b.hall(8,52,112,68,0,4);b.hall(52,8,68,112,0,4);const halls=[[10,10,46,40],[74,10,110,40],[74,80,110,110]];halls.forEach(([x0,z0,x1,z1],i)=>{b.hall(x0,z0,x1,z1,1,3);const s=x0<50?x1:x0-.0,z=i<2?25:95;x0<50?b.room(x1,z-1.5,52,z+1.5,1,2):b.room(68,z-1.5,x0,z+1.5,1,2);const X=(x0+x1)/2;i<2?b.room(X-1.5,z1,X+1.5,52,1,2):b.room(X-1.5,68,X+1.5,z0,1,2);});b.hall(10,80,46,110,2,3);b.room(46,93.5,52,96.5,2,2);b.room(26.5,68,29.5,80,2,2);
  const sets=halls.map(([x0,z0,x1,z1],i)=>({x0:x0+4.5,z0:z0+4.5,c:4.5,w:7,d:5}));for(let i=0;i<6;i++)b.add('statue',14+i*5.6,95+(i%2?6:-6),R()*6);for(const x of[16,24,32,40])for(const z of[84,106])b.add('mannequin',x,z,R()*6);
  let n=0;for(let x=14;x<110;x+=8)for(const[z,a]of[[52,0],[68,P]])b.hang('painting'+(n++%3),x,z,a,.7);for(let z=14;z<110;z+=8)for(const[x,a]of[[52,Q],[68,-Q]])b.hang('painting'+(n++%3),x,z,a,.7);for(const[x0,z0,x1,z1]of[...halls,[10,80,46,110]]){for(let x=x0+5;x<x1;x+=9)b.hang('painting'+(n++%3),x,x0<50&&z0>50?z0:z0,0,.7);}
  for(const[x,z]of[[56,56],[64,64],[56,64],[64,56]])b.add('planter',x,z,0);b.add('bench',60,60,0);for(let q=20;q<110;q+=16)if(Math.abs(q-60)>10){b.add('bench',q,60,0);b.add('bench',60,q,Q);}
  b.lamps(12,56,110,66,9.6,9,{gain:.95,col:[1,.93,.8]});b.lamps(56,12,66,48,9,9.6,{gain:.95,col:[1,.93,.8]});b.lamps(56,74,66,110,9,9.6,{gain:.95,col:[1,.93,.8]});for(const[x0,z0,x1,z1]of halls)b.lamps(x0+5,z0+5,x1-4,z1-4,13,10,{gain:1.0,col:[.75,.84,1]});b.lamps(15,85,43,106,9.6,10,{gain:.6,col:[1,.8,.6]});
  b.way('mall',8,60,Q);b.way('mirror',60,8,0);b.way('chess',60,112,P);return finish(b,{sets});},
 // A frozen lake with a wind that never drops, and one boat on runners.
 snow(b){const{R}=b;b.blob(84,84,68,0,.13);b.tub(84,84,0,.1,0);const ice=[];for(const[x,z,r]of[[84,84,40],[58,70,24],[112,98,26],[80,112,26]])for(let j=-r;j<=r;j+=.25)for(let i=-r;i<=r;i+=.25)if(Math.hypot(i,j)<r)b.zone[Math.floor((z+j)*4)*b.zoneN+Math.floor((x+i)*4)]=1;
  const huts=[[30,84,Q],[84,28,0],[136,88,-Q],[88,142,P]].map(([x,z,a],i)=>{b.block(x-5,z-4,x+5,z+4);b.room(x-4.75,z-3.75,x+4.75,z+3.75,2);b.roofed.push([x-5,z-4,x+5,z+4]);b.roofs.push([x-5.6,z-4.6,x+5.6,z+4.6,2.2]);
   if(Math.abs(Math.sin(a))>.5){const X=a>0?x+4.75:x-5;b.room(X,z-.9,X+.25,z+.9,2,2);}else{const Z=a===0?z+3.75:z-4;b.room(x-.9,Z,x+.9,Z+.25,2,2);}b.lamp(x,z,0,1.2);b.add('table',x+2.6,z+2.2,0);b.add('chair',x+2.6,z+3,P);const f=b.glow('brazier',x-2.6,z-1.6,0,{y:1.7,gain:9,r:.2,col:[1,.6,.25]});return{x,z,a,fire:f};});
  const course=[[56,66],[74,50],[106,64],[126,100],[104,118],[78,124],[60,96],[92,88]];for(let q=0;q<900&&b.props.filter(p=>p.t==='fir').length<110;q++){const x=12+R()*144,z=12+R()*144;if(b.freeAt(x,z,1.2)&&!b.zoneAt(x,z)&&!b.props.some(p=>Math.hypot(p.x-x,p.z-z)<3)&&!huts.some(h=>Math.hypot(h.x-x,h.z-z)<10))b.add('fir',x,z,R()*6);}
  b.scatter('rockpile',16,.8,[14,14,154,154],0);b.way('train',huts[0].x,huts[0].z-2,0);b.way('moon',huts[1].x-3,huts[1].z,Q);b.way('hotel',huts[2].x,huts[2].z+3,P);return finish(b,{huts,course});},
});
