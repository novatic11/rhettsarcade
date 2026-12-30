// The Level 0 test map. Shared by the game and by scripts/survival/bake.mjs, so any change
// here (or to OCC in props.js) needs a fresh bake: node scripts/survival/bake.mjs
import {OCC,RADIUS,hits} from './props.js';
export const T=.25,N=384,SIZE=96,H=2.8,LINTEL=2.2,HALF=1.05,CH=32,NC=N/CH; /* The size of one map. Levels of the tree set N (and lm, light texels per metre); hi holds a ceiling code per tile, see topOf. */
export const dims=m=>{const n=m.N||N,lm=m.lm||LM,s=n*T,f=s*lm;return{N:n,SIZE:s,NC:n/CH,LM:lm,FS:f,LW:f*2,PG:Math.round(s/.6)};};
export const topOf=c=>H+c*.8; // tile, tiles, metres, heights, chunk
export const LM=8,LW=1536; // lightmap texels per metre, atlas width
export const EMPTY=0,SOLID=1,LINT=2,LOW=3;
export function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
// 0:+x 1:-x 2:+z 3:-z 4:+y 5:-y
export const DIR=[[1,0,0],[-1,0,0],[0,0,1],[0,0,-1],[0,1,0],[0,-1,0]];

export function buildMap(seed=7){
 const R=rng(seed),ri=(a,b)=>a+Math.floor(R()*(b-a+1)),pick=a=>a[ri(0,a.length-1)];
 const g=new Uint8Array(N*N),at=(x,z)=>x<0||z<0||x>=N||z>=N?1:g[z*N+x],set=(x,z,v)=>{if(x>1&&z>1&&x<N-2&&z<N-2)g[z*N+x]=v;};
 const fill=(x0,z0,x1,z1,v)=>{for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)set(x,z,v);};
 for(let i=0;i<N;i++)for(let j=0;j<2;j++)g[j*N+i]=g[(N-1-j)*N+i]=g[i*N+j]=g[i*N+N-1-j]=1;
 // Set pieces keep their shape; everything else is split into rooms.
 const special=[
  {n:'pillars',x0:150,z0:196,x1:246,z1:276},{n:'tv',x0:52,z0:258,x1:92,z1:296},{n:'lamp',x0:276,z0:70,x1:320,z1:112},
  {n:'hall',x0:96,z0:120,x1:276,z1:131},{n:'grid',x0:290,z0:230,x1:362,z1:300}];
 const rooms=[];
 (function split(x0,z0,x1,z1,d){
  const w=x1-x0,h=z1-z0,s=special.find(s=>s.x0<x1&&s.x1>x0&&s.z0<z1&&s.z1>z0);
  if(s&&w*h>(s.x1-s.x0)*(s.z1-s.z0)*1.02){ // cut along the set piece's edges
   const cuts=[[1,s.x0],[1,s.x1],[0,s.z0],[0,s.z1]].filter(([v,p])=>v?p>x0+8&&p<x1-8:p>z0+8&&p<z1-8);
   if(cuts.length){const[v,p]=cuts[ri(0,cuts.length-1)];
    if(v){fill(p,z0,p+1,z1,1);split(x0,z0,p,z1,d+1);split(p+1,z0,x1,z1,d+1);}else{fill(x0,p,x1,p+1,1);split(x0,z0,x1,p,d+1);split(x0,p+1,x1,z1,d+1);}return;}
  }
  if(!s&&(w>46||h>46||(w*h>1000&&R()<.75))&&Math.max(w,h)>26){
   const v=w>h*1.15||(w>h*.85&&R()<.5),len=v?w:h,p=ri(Math.floor(len*.3),Math.ceil(len*.7))+(v?x0:z0);
   if(v){fill(p,z0,p+1,z1,1);split(x0,z0,p,z1,d+1);split(p+1,z0,x1,z1,d+1);}else{fill(x0,p,x1,p+1,1);split(x0,z0,x1,p,d+1);split(x0,p+1,x1,z1,d+1);}return;
  }
  rooms.push({x0,z0,x1,z1,n:s?.n});
 })(2,2,N-2,N-2,0);
 // Open up the walls between junctions.
 const inTv=(x,z)=>{for(const s of special)if((s.n==='tv'||s.n==='lamp')&&x>=s.x0-2&&x<=s.x1+2&&z>=s.z0-2&&z<=s.z1+2)return true;return false;};
 const runs=[];
 for(const v of[0,1])for(let a=2;a<N-2;a++){let s=-1;for(let b=2;b<=N-2;b++){
  const x=v?a:b,z=v?b:a,ok=b<N-2&&at(x,z)===1&&(v?!at(x-1,z)&&!at(x+1,z):!at(x,z-1)&&!at(x,z+1));
  if(ok&&s<0)s=b;if(!ok&&s>=0){if(b-s>6)runs.push([v,a,s,b]);s=-1;}}}
 for(const[v,a,s,e]of runs){
  const put=(p,q,c)=>v?fill(a,p,a+1,q,c):fill(p,a,q,a+1,c),L=e-s,mx=v?a:(s+e)/2,mz=v?(s+e)/2:a,shut=inTv(mx,mz),r=R();
  if(!shut&&r<.24)put(s+ri(1,3),e-ri(1,3),0);
  else if(r<.9){const w=Math.min(L-3,shut?5:ri(5,L>24?15:9)),p=s+1+ri(0,Math.max(0,L-w-2));put(p,p+w,w<11&&R()<.6?2:0);
   if(!shut&&L>44){const q=p<s+L/2?ri(p+w+6,e-8):ri(s+2,Math.max(s+2,p-12));if(q>p+w+3||q+7<p-3)put(q,q+7,R()<.5?2:0);}}
  else if(!shut&&r>.96&&L>12)put(s+3,e-3,3);
 }
 // Pillars, stubs of wall that go nowhere, and low walls.
 const clear=(x0,z0,x1,z1)=>{for(let z=z0;z<z1;z++)for(let x=x0;x<x1;x++)if(at(x,z))return false;return true;};
 for(const r of rooms){const w=r.x1-r.x0,h=r.z1-r.z0;
  if(r.n==='pillars'){for(let z=r.z0+11;z<r.z1-6;z+=14)for(let x=r.x0+10;x<r.x1-6;x+=15)fill(x,z,x+3,z+3,1);continue;}
  if(r.n==='grid'){for(let z=r.z0+9;z<r.z1-8;z+=13)for(let x=r.x0+8;x<r.x1-8;x+=13)if(R()<.8){if(R()<.5)fill(x,z,x+ri(5,8),z+1,1);else fill(x,z,x+1,z+ri(5,8),1);}continue;}
  if(r.n)continue;
  if(w*h>1100&&R()<.45){const s=ri(2,3);for(let z=r.z0+9;z<r.z1-9;z+=16)for(let x=r.x0+9;x<r.x1-9;x+=16)if(clear(x-3,z-3,x+6,z+6))fill(x,z,x+s,z+s,1);}
  else if(w>20&&h>20)for(let k=ri(1,3);k--;){const L=ri(7,15),v=R()<.5,x=ri(r.x0+6,r.x1-7),z=ri(r.z0+6,r.z1-7);
   if(clear(x-5,z-5,x+(v?1:L)+5,z+(v?L:1)+5))fill(x,z,x+(v?1:L),z+(v?L:1),R()<.15?3:1);}
 }
 // Every open tile must be reachable.
 for(let guard=0;guard<80;guard++){
  const id=new Int32Array(N*N),sizes=[0];let n=0;const st=[],open=i=>g[i]===0||g[i]===2;
  for(let i=0;i<N*N;i++)if(open(i)&&!id[i]){n++;sizes[n]=0;st.push(i);id[i]=n;while(st.length){const j=st.pop();sizes[n]++;for(const k of[j-1,j+1,j-N,j+N])if(open(k)&&!id[k]){id[k]=n;st.push(k);}}}
  if(n<2)break;const big=sizes.indexOf(Math.max(...sizes));let done=false;
  for(let z=6;z<N-6&&!done;z++)for(let x=6;x<N-6&&!done;x++){if(g[z*N+x]!==1)continue;
   for(const v of[0,1]){const ok=k=>v?[id[(z+k)*N+x-1],id[(z+k)*N+x+1]]:[id[(z-1)*N+x+k],id[(z+1)*N+x+k]];const a=ok(0);
    if(a[0]&&a[1]&&a[0]!==a[1]&&(a[0]===big||a[1]===big)&&[1,2,3,4].every(k=>ok(k)[0]===a[0]&&ok(k)[1]===a[1])){v?fill(x,z,x+1,z+5,2):fill(x,z,x+5,z+1,2);done=true;break;}}}
  if(!done){for(let i=0;i<N*N;i++)if(id[i]&&id[i]!==big)g[i]=1;break;}
 }
 const freeAt=(x,z,r)=>{const a=Math.floor((x-r)/T),b=Math.floor((x+r)/T),c=Math.floor((z-r)/T),d=Math.floor((z+r)/T);for(let k=c;k<=d;k++)for(let i=a;i<=b;i++)if(at(i,k))return false;return true;};
 const near=(x,z,r)=>{for(let d=0;d<14;d+=.25)for(let k=0;k<24;k++){const X=x+Math.cos(k*.2618)*d,Z=z+Math.sin(k*.2618)*d;if(freeAt(X,Z,r))return[X,Z];}return[x,z];};
 // Props.
 const props=[],busy=(x,z,r)=>props.some(p=>Math.hypot(p.x-x,p.z-z)<r+(RADIUS[p.t]||.2)),add=(t,x,z,a=0,s=R())=>{const p={t,x,z,a,s};props.push(p);return p;};
 const mid=n=>{const s=special.find(s=>s.n===n);return[(s.x0+s.x1)*T/2,(s.z0+s.z1)*T/2];};
 const tv=near(...mid('tv'),.7),lamp=near(...mid('lamp'),1),spawn=near(50,57,.8);
 add('tv',tv[0],tv[1],0);add('chair',...near(tv[0]+.25,tv[1]+2.1,.4),Math.PI+.25);
 add('lamp',lamp[0],lamp[1],0);add('chair',...near(lamp[0]+1.3,lamp[1]-.8,.4),2);
 const wet=[[spawn[0]+3,spawn[1]-6,4.5],[24,33,5],[80,66,6],[70,14,5],[14,86,5]].map(([x,z,r])=>[...near(x,z,.9),r]);
 for(const[x,z]of wet){add('drip',x,z);if(!busy(x+1.7,z+.6,.4)&&freeAt(x+1.7,z+.6,.3))add('sign',x+1.7,z+.6,R()*6);}
 const spots=(t,n,off,pad)=>{for(let c=0,q=0;c<n&&q<20000;q++){const x=ri(4,N-5),z=ri(4,N-5),d=ri(0,3),[dx,,dz]=DIR[d];
  if(at(x,z)||[-2,-1,0,1,2].some(k=>at(x-dx+k*dz,z-dz+k*dx)!==1||at(x+k*dz,z+k*dx)))continue;
  const X=(x+.5)*T+dx*(off-T/2),Z=(z+.5)*T+dz*(off-T/2);
  if(pad&&(busy(X,Z,pad)||!freeAt(X+dx*.35,Z+dz*.35,pad*.8)))continue;
  if(!pad&&props.some(p=>p.t===t&&Math.hypot(p.x-X,p.z-Z)<3))continue;add(t,X,Z,Math.atan2(dx,dz));c++;}};
 spots('desk',9,.5,.75);for(const d of props.filter(p=>p.t==='desk').slice(0,5)){const s=Math.sin(d.a),c=Math.cos(d.a);add('fan',d.x-c*.45,d.z+s*.45,d.a);}
 spots('cabinet',12,.36,.4);spots('boxes',12,.5,.5);spots('outlet',70,0,0);spots('vent',26,0,0);
 const scatter=(t,n,r)=>{for(let c=0,q=0;c<n&&q<4000;q++){const x=2+R()*92,z=2+R()*92;if(freeAt(x,z,r)&&!busy(x,z,r)&&Math.hypot(x-spawn[0],z-spawn[1])>1.5){add(t,x,z,R()*6.28);c++;}}};
 scatter('chair',18,.45);scatter('box',14,.4);scatter('paper',60,.2);scatter('tile',12,.45);
 // Ceiling lights sit on the 0.6 m ceiling grid.
 const lights=[],dark=[[...tv,7.5],[...lamp,8]],isDark=(x,z)=>dark.some(([a,b,r])=>Math.hypot(a-x,b-z)<r);
 for(let k=1;k<31;k++)for(let i=0;i<26;i++){const cx=i*6+3,cz=k*5+2,x=(cx+1)*.6,z=(cz+.5)*.6;if(x>95||z>95)continue;
  let ok=true;for(let a=Math.floor((x-.62)/T);a<=(x+.62)/T;a++)for(let b=Math.floor((z-.32)/T);b<=(z+.32)/T;b++)if(at(a,b)===1||at(a,b)===2)ok=false;
  if(ok)lights.push({x,z,y:H,cx,cz,n:[0,-1,0],u:[.6,0,0],v:[0,0,.3],id:isDark(x,z)||R()<.13?255:0});}
 const src=[{x:tv[0],z:tv[1],k:'tv'},{x:lamp[0],z:lamp[1],k:'lamp'}];
 for(const l of lights.slice().sort(()=>R()-.5)){if(src.length>=15)break;if(l.id||src.some(s=>Math.hypot(s.x-l.x,s.z-l.z)<17))continue;src.push({x:l.x,z:l.z,k:'tube',s:R()});l.id=src.length;} // id = source index + 1
 lights.push({x:tv[0],y:1.02,z:tv[1]+.27,n:[0,0,1],u:[.23,0,0],v:[0,.17,0],id:1,gain:8,off:1},{x:lamp[0],y:1.93,z:lamp[1],n:[0,-1,0],u:[.6,0,0],v:[0,0,.3],id:2,gain:1.25,off:1});
 // Gameplay fixtures.
 const wall=(tx,tz,pad=1.35,run=0)=>{let b=1e9,o=null;for(let z=5;z<N-5;z++)for(let x=5;x<N-5;x++)if(!at(x,z)){const q=Math.hypot(x*T-tx,z*T-tz);if(q>=b)continue;
  for(const[dx,,dz]of DIR.slice(0,4)){let ok=true;for(let k=-4;k<=4&&ok;k++)ok=at(x-dx+k*dz,z-dz+k*dx)===1&&!at(x+k*dz,z+k*dx);if(!ok)continue;
   const X=(x+.5)*T-dx*T/2,Z=(z+.5)*T-dz*T/2;if(props.some(p=>Math.hypot(p.x-X,p.z-Z)<pad+(RADIUS[p.t]||0)*.5))continue;for(let r=.8;r<=Math.max(.8,run)&&ok;r+=.4)ok=freeAt(X+dx*r,Z+dz*r,.45)&&!props.some(p=>RADIUS[p.t]&&Math.hypot(p.x-X-dx*r,p.z-Z-dz*r)<RADIUS[p.t]+.4);if(ok){b=q;o={x:X,z:Z,a:Math.atan2(dx,dz),n:[dx,dz]};}}}return o;};
 const fix=(t,w,o={})=>{const p={t,x:w.x,z:w.z,a:w.a,s:.37,v:0,far:1,...o};props.push(p);return p;},R2=rng(seed+99);
 const site=(kind,x,z,side)=>{const w=wall(x,z),b={kind,x:w.x,z:w.z,a:w.a,n:w.n,lever:fix('breaker',w)};if(side)b.side=fix(side,w);fix('wallnote',w);return b;};
 const sites=[site('code',84,42,'dials'),site('fuse',30,84,'fusebox'),site('pair',26,12),site('pair',47,24)];
 const exits=[[90,90],[6,8],[90,6],[6,90],[60,92],[92,60]].map(([x,z])=>wall(x,z,1.7,4.4));
 const water=[];for(let q=0;water.length<9&&q<400;q++){const w=wall(6+R2()*84,6+R2()*84,1);if(w&&!water.some(o=>Math.hypot(o.x-w.x,o.z-w.z)<14))water.push(fix('water',{x:w.x+w.n[0]*.12,z:w.z+w.n[1]*.12,a:R2()*6}));}
 return{g,rooms,props,lights,src,wet,spawn,tv,lamp,dark,at,freeAt,near,sites,exits,water};
}

// Round rooms and caves are cut out of square tiles. This moves the corners of their walls onto the smooth line the steps follow.
// Returns, for a corner of the grid, how far it moves, or null where it must stay: straight rooms, doorways and behind anything that hangs on a wall.
export function bend(m){
 if(!m.curve)return null;const{N}=dims(m),hi=m.hi,W=[.5,1,1.5,1.5,1,.5],done=new Map(),pins=m.props.filter(p=>p.wall||p.way),solid=(x,z,h)=>x<0||z<0||x>=N||z>=N||m.g[z*N+x]===1||hi&&hi[z*N+x]<h?1:0;
 // Where the ceiling steps down, the lower part counts as outside, so the step follows the same smooth line.
 const field=(x,z,h)=>{let s=0;for(let j=0;j<6;j++)for(let i=0;i<6;i++)s+=W[i]*W[j]*solid(x-3+i,z-3+j,h);return s/36;};
 const slope=(x,z,h)=>[(field(x+1,z,h)-field(x-1,z,h))/2,(field(x,z+1,h)-field(x,z-1,h))/2];
 return(x,z)=>{const k=z*(N+1)+x;if(done.has(k))return done.get(k);let o=null,curve=false,h=-1,ok=true;
  for(const[a,b]of[[-1,-1],[0,-1],[-1,0],[0,0]]){const X=x+a,Z=z+b;if(X<0||Z<0||X>=N||Z>=N){ok=false;break;}const i=Z*N+X,c=m.g[i];if(c===1)continue;if(c)ok=false;if(m.curve[i])curve=true;if(hi)h=Math.max(h,hi[i]);}
  if(ok&&curve&&!pins.some(p=>Math.hypot(p.x-x*T,p.z-z*T)<(p.wall||1)+.5)){const g=slope(x,z,h),l=Math.hypot(...g);if(l>.05){const d=Math.max(-.2/T,Math.min(.2/T,(.5-field(x,z,h))/l))*T;o={x:g[0]/l*d,z:g[1]/l*d,n:[-g[0]/l,-g[1]/l]};}}
  done.set(k,o);return o;};}
// Surfaces as rectangles, each with its own piece of the light atlas.
export function buildSurfaces(m){
 const{N,NC,LM,FS,LW}=dims(m),hi=m.hi,{at}=m,S=[],face=[0,1,2,3,4,5].map(()=>new Int32Array(N*N).fill(-1));
 let ax=0,ay=FS,row=0;
 // How much of a tile is solid: [top part from here up, low part up to here]. Open tiles are solid from their ceiling up.
 const upto=(c,i)=>c===1?0:c===2?LINTEL:hi?topOf(hi[i]):H,low=c=>c===3?HALF:0;
 const chart=(w,h)=>{if(ax+w+1>LW){ax=0;ay+=row+1;row=0;}const c=[ax,ay];ax+=w+1;row=Math.max(row,h);return c;};
 for(let d=0;d<4;d++){const[dx,,dz]=DIR[d];
  for(let a=0;a<N;a++){let run=null;
   for(let b=0;b<=N;b++){const x=dx?a:b,z=dx?b:a;let y0=0,y1=0;
    if(b<N&&x+dx>=0&&z+dz>=0&&x+dx<N&&z+dz<N){const c=at(x,z),o=at(x+dx,z+dz),q=upto(o,(z+dz)*N+x+dx);if(c===3){if(o!==3){y0=0;y1=Math.min(HALF,q);}}else{y0=upto(c,z*N+x);y1=q;if(o===3&&y0<HALF)y0=HALF;}}
    if(run&&(y1<=y0||y0!==run.y0||y1!==run.y1||b%CH===0)){run.L=(b-run.b)*T;S.push(run);run=null;}
    if(y1>y0){run??={d,a,b,y0,y1};face[d][z*N+x]=S.length;}
   }}}
 for(let z=0;z<N;z++)for(const[c,d,y]of[[LINT,5,LINTEL],[LOW,4,HALF]]){let run=null;for(let x=0;x<=N;x++){const ok=x<N&&at(x,z)===c;
  if(run&&(!ok||x%CH===0)){run.L=(x-run.b)*T;S.push(run);run=null;}if(ok){run??={d,a:z,b:x,y0:y,y1:y};face[d][z*N+x]=S.length;}}}
 const at_=bend(m);
 for(const s of S){const n=DIR[s.d];s.n=n;
  if(s.d<4){const p=(s.a+(s.d%2?0:1))*T;s.o=n[0]?[p,s.y0,s.b*T]:[s.b*T,s.y0,p];s.u=n[0]?[0,0,1]:[1,0,0];s.v=[0,1,0];s.W=s.y1-s.y0;if(at_){const l=Math.round(s.L/T),A=n[0]?[s.a+(s.d%2?0:1),s.b]:[s.b,s.a+(s.d%2?0:1)],p=at_(...A),q=at_(...(n[0]?[A[0],A[1]+l]:[A[0]+l,A[1]]));if(p||q){const f=[n[0],n[2]];s.bend=[p||{x:0,z:0,n:f},q||{x:0,z:0,n:f}];}}}
  else{s.o=[s.b*T,s.y0,s.a*T];s.u=[1,0,0];s.v=[0,0,1];s.W=T;}
  s.w=Math.round(s.L*LM)+1;s.h=Math.max(3,Math.round(s.W*LM)+1);[s.ax,s.ay]=chart(s.w,s.h);
  s.chunk=Math.min(NC-1,Math.floor((s.o[2]+s.u[2]*.1)/T/CH))*NC+Math.min(NC-1,Math.floor((s.o[0]+s.u[0]*.1)/T/CH));}
 return{S,face,LH:Math.ceil((ay+row+1)/64)*64};
}
// Which flickering source (0 = none) can reach each square metre.
export function buildZones(m){const{SIZE}=dims(m),z=new Uint8Array(SIZE*SIZE);for(let j=0;j<SIZE;j++)for(let i=0;i<SIZE;i++){let b=1e9,k=0;m.src.forEach((s,n)=>{const d=Math.hypot(s.x-i-.5,s.z-j-.5);if(d<b){b=d;k=n+1;}});z[j*SIZE+i]=k;}return z;}
export function propBoxes(p){return(OCC[p.t]||[]).map(b=>({b,p,c:Math.cos(p.a),s:Math.sin(p.a)}));}
// Walkable half-metre grid with breadth-first paths.
export function buildNav(m){
 const{N}=dims(m),M=N/2,ok=new Uint8Array(M*M);
 for(let z=1;z<M-1;z++)for(let x=1;x<M-1;x++){const X=x*.5+.25,Z=z*.5+.25;let f=1;
  for(let a=Math.floor((X-.42)/T);a<=(X+.42)/T&&f;a++)for(let b=Math.floor((Z-.42)/T);b<=(Z+.42)/T;b++){const c=m.at(a,b);if(c===1||c===3||m.pool&&!m.wild?.grav&&m.pool[b*N+a]===1){f=0;break;}}ok[z*M+x]=f;}
 for(const p of m.props)if(!(p.off&&p.mv))for(const[X,Z,r]of m.lab||m.deep?hits(p):RADIUS[p.t]?[[p.x,p.z,RADIUS[p.t]]]:[])for(let z=Math.floor((Z-r)*2)-1;z<=(Z+r)*2+1;z++)for(let x=Math.floor((X-r)*2)-1;x<=(X+r)*2+1;x++)if(Math.hypot(x*.5+.25-X,z*.5+.25-Z)<r+(m.lab||m.deep?.28:.4))ok[z*M+x]=0;
 // Nearest walkable cell on this side of any wall.
 const cell=(x,z)=>{const i=Math.floor(x*2),j=Math.floor(z*2);if(ok[j*M+i])return j*M+i;let best=-1,bd=1e9;for(let r=1;r<12;r++){for(let b=-r;b<=r;b++)for(let a=-r;a<=r;a++){if(Math.max(Math.abs(a),Math.abs(b))!==r||i+a<0||j+b<0||i+a>=M||j+b>=M)continue;const k=(j+b)*M+i+a;if(!ok[k])continue;
   const X=(i+a)*.5+.25,Z=(j+b)*.5+.25,d=Math.hypot(X-x,Z-z);let wall=0;for(let t=1;t<=10&&!wall;t++)if(m.at(Math.floor((x+(X-x)*t/10)/T),Math.floor((z+(Z-z)*t/10)/T))===1)wall=50;if(d+wall<bd){bd=d+wall;best=k;}}if(bd<r*.5)return best;}return best;};
 const see=(a,b)=>{const x0=a%M,z0=a/M|0,x1=b%M,z1=b/M|0,n=Math.max(Math.abs(x1-x0),Math.abs(z1-z0))*2;for(let i=1;i<n;i++)if(!ok[Math.round(z0+(z1-z0)*i/n)*M+Math.round(x0+(x1-x0)*i/n)])return false;return true;};
 const prev=new Int32Array(M*M),q=new Int32Array(M*M);
 // Walking distance from everywhere to one point, for the hum meter and the blackout.
 const step=[[1,.5,0,0],[-1,.5,0,0],[M,.5,0,0],[-M,.5,0,0],[M+1,.7072,M,1],[M-1,.7072,M,-1],[1-M,.7072,-M,1],[-M-1,.7072,-M,-1]];
 // Steps cost at least .5, so squares are settled half a metre at a time and each one is only worked out once.
 const ring=[new Int32Array(M*M),new Int32Array(M*M),new Int32Array(M*M)],len=[0,0,0];
 const field=(x,z)=>{const d=new Float32Array(M*M).fill(1e9),s=cell(x,z);if(s<0)return d;d[s]=0;len[0]=1;len[1]=len[2]=0;ring[0][0]=s;
  for(let b=0;len[0]+len[1]+len[2];b++){const Q=ring[b%3];for(let i=0;i<len[b%3];i++){const c=Q[i],e=d[c];if(e<b*.5-1e-3)continue;for(let q=0;q<8;q++){const st=step[q],n=c+st[0];if(!ok[n])continue;const v=e+st[1];if(v>=d[n]-1e-4||q>3&&!(ok[c+st[2]]&&ok[c+st[3]]))continue;d[n]=v;const k=Math.floor(v*2+1e-3)%3;if(len[k]<M*M)ring[k][len[k]++]=n;}}len[b%3]=0;}return d;};
 return{ok,M,cell,see,field,path(x0,z0,x1,z1){
  const a=cell(x0,z0),b=cell(x1,z1);if(a<0||b<0)return[];prev.fill(-1);let h=0,t=0;q[t++]=b;prev[b]=b;
  while(h<t&&prev[a]<0){const c=q[h++];for(const d of[1,-1,M,-M])if(ok[c+d]&&prev[c+d]<0){prev[c+d]=c;q[t++]=c+d;}
   for(const[d,e]of[[1,M],[1,-M],[-1,M],[-1,-M]])if(ok[c+d+e]&&prev[c+d+e]<0&&ok[c+d]&&ok[c+e]){prev[c+d+e]=c;q[t++]=c+d+e;}}
  if(prev[a]<0)return[];const raw=[a];for(let c=a;c!==b;)raw.push(c=prev[c]);
  const out=[];for(let i=0;i<raw.length-1;){let j=Math.min(raw.length-1,i+40);while(j>i+1&&!see(raw[i],raw[j]))j--;out.push(raw[j]);i=j;}
  return out.map(c=>[(c%M)*.5+.25,(c/M|0)*.5+.25]);}};
}
// Can a person of radius .27 stand here? y is how high their feet are.
export const BODY=.27;
export function blocked(m,x,z,y=0){const c=(v,a,b)=>Math.max(a,Math.min(b,v)),R=BODY;
 for(let a=Math.floor((x-R)*4);a<=(x+R)*4;a++)for(let b=Math.floor((z-R)*4);b<=(z+R)*4;b++){const t=m.at(a,b);if(t===1||t===5||(t===3&&y<.95)){const p=c(x,a/4,(a+1)/4)-x,q=c(z,b/4,(b+1)/4)-z;if(p*p+q*q<R*R-1e-6)return true;}}
 if(m.pool&&!(y>0&&m.wild?.grav)&&m.pool[Math.floor(z*4)*(m.N||N)+Math.floor(x*4)]===1)return true;
 if(m.lab||m.deep){if(!m.near){m.near=new Map();for(const p of m.props)if(!p.mv)for(const h of hits(p)){const r=h[2]*.8+R;for(let j=Math.floor((h[1]-r)/2);j<=(h[1]+r)/2;j++)for(let i=Math.floor((h[0]-r)/2);i<=(h[0]+r)/2;i++){const k=j*999+i;if(!m.near.has(k))m.near.set(k,[]);m.near.get(k).push([p,h]);}}}
  if(m.movers)for(const p of m.movers)if(!p.off&&!p.held&&Math.abs(p.x-x)<4&&Math.abs(p.z-z)<4)for(const h of hits(p))if(Math.hypot(h[0]-x,h[1]-z)<R+h[2]*.8)return true;
  for(const[p,h]of m.near.get(Math.floor(z/2)*999+Math.floor(x/2))||[])if(!p.off&&Math.hypot(h[0]-x,h[1]-z)<R+h[2]*.8)return true;return false;}
 for(const p of m.props)if(RADIUS[p.t]&&Math.hypot(p.x-x,p.z-z)<R+RADIUS[p.t]*.8)return true;for(const p of m.movers||[])for(const h of hits(p))if(Math.hypot(h[0]-x,h[1]-z)<R+h[2]*.8)return true;return false;}
