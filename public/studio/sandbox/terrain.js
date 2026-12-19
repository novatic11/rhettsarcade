// The ground: hills you can sculpt, painted surfaces, roads that join themselves up, and water.
import {Shape,WATER,GLOW} from './mesh.js';
import {CELL,STEP,GROUND,readRuns,readPaint} from './ground.js';
export * from './ground.js';
const BASE={flat:'g',hills:'g',island:'g',mountains:'g',desert:'s',canyon:'d',snow:'w',moon:'m'};
const hash=(x,y,s)=>{let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177);h=Math.imul(h^h>>>13,1274126177);return ((h^h>>>16)>>>0)/4294967296;};
const noise=(x,y,s)=>{const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j,u=f*f*(3-2*f),v=g*g*(3-2*g),a=hash(i,j,s),b=hash(i+1,j,s),c=hash(i,j+1,s),d=hash(i+1,j+1,s);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v;};
export {hash as hash2};
const rough=(x,y,s)=>noise(x,y,s)*.6+noise(x*2.1,y*2.1,s+1)*.28+noise(x*4.3,y*4.3,s+2)*.12;

export class Terrain{
 constructor(scene){this.load(scene);}
 load(scene){const p=scene.p;this.size=p.size;this.land=p.land;this.seed=p.seed;this.n=p.size*2+1;this.half=p.size*CELL/2;this.water=p.sea?p.level:p.land==='island'?0:-999;this.base=BASE[p.land]||'g';this.delta=readRuns(scene.high,this.n*this.n);this.paint=readPaint(scene.paint,p.size*p.size);this.height=new Float32Array(this.n*this.n);for(let z=0;z<this.n;z++)for(let x=0;x<this.n;x++)this.height[z*this.n+x]=this.natural(x*STEP-this.half,z*STEP-this.half)+this.delta[z*this.n+x]*.25;this.shape=null;this.deco=null;}
 /** The land before anyone sculpts it. The middle stays gentle enough to build on. */
 natural(x,z){const s=this.seed*17+3,r=Math.hypot(x,z)/this.half;switch(this.land){
  case 'hills':return (rough(x/70,z/70,s)-.5)*22*Math.min(1,.25+r);
  case 'island':{const e=r+(noise(x/45,z/45,s)-.5)*.3;return e<.68?1.6+(rough(x/55,z/55,s)-.4)*7*Math.min(1,r*1.8):1.6-(e-.68)*38;}
  case 'mountains':return Math.max(0,r-.35)*Math.max(0,rough(x/60,z/60,s)-.22)*120+(noise(x/30,z/30,s)-.5)*2;
  case 'desert':return (Math.sin(x*.035+noise(x/60,z/60,s)*5)*.5+.5)*7*Math.min(1,r*1.6)+(noise(x/24,z/24,s)-.5);
  case 'canyon':{const w=Math.abs(x+Math.sin(z*.022+s)*28)/this.half,q=Math.max(0,Math.min(1,(w-.24)*9));return Math.floor(q*3.99)/3*17+(noise(x/18,z/18,s)-.5)*1.4;}
  case 'snow':return (rough(x/80,z/80,s)-.5)*16*Math.min(1,.2+r);
  case 'moon':{let h=(rough(x/50,z/50,s)-.5)*6;for(let i=0;i<9;i++){const cx=(hash(i,1,s)-.5)*this.half*1.8,cz=(hash(i,2,s)-.5)*this.half*1.8,R=10+hash(i,3,s)*22,d=Math.hypot(x-cx,z-cz)/R;if(Math.hypot(cx,cz)>34&&d<1.35)h+=d<1?(d*d-1)*R*.22+R*.06:(1.35-d)/.35*R*.06;}return h;}
  default:return 0;}}
 at(x,z){const gx=(x+this.half)/STEP,gz=(z+this.half)/STEP;if(gx<0||gz<0||gx>=this.n-1||gz>=this.n-1)return this.at2(Math.max(0,Math.min(this.n-1.001,gx)),Math.max(0,Math.min(this.n-1.001,gz)));return this.at2(gx,gz);}
 at2(gx,gz){const i=Math.floor(gx),j=Math.floor(gz),f=gx-i,g=gz-j,H=this.height,n=this.n,a=H[j*n+i],b=H[j*n+i+1],c=H[(j+1)*n+i],d=H[(j+1)*n+i+1];return f+g<1?a+(b-a)*f+(c-a)*g:d+(c-d)*(1-f)+(b-d)*(1-g);}
 slope(x,z){return [this.at(x-1,z)-this.at(x+1,z),this.at(x,z-1)-this.at(x,z+1)];}
 cell(x,z){const i=Math.floor((x+this.half)/CELL),j=Math.floor((z+this.half)/CELL);return i<0||j<0||i>=this.size||j>=this.size?-1:j*this.size+i;}
 ground(x,z){const c=this.cell(x,z),p=c<0?'.':this.paint[c];return p==='.'?this.base:p;}
 isRoad(i,j){const p=i<0||j<0||i>=this.size||j>=this.size?'':this.paint[j*this.size+i];return p==='r'||p==='t';}
 mid(i){return (i+.5)*CELL-this.half;}
 /** All road squares, for traffic. */
 roads(){const o=[];for(let j=0;j<this.size;j++)for(let i=0;i<this.size;i++)if(this.isRoad(i,j))o.push([i,j]);return o;}
 colour(x,z,k,up){const c=GROUND.get(this.paint[k]==='.'?this.base:this.paint[k]);let h=[1,3,5].map(q=>parseInt(c[2].slice(q,q+2),16));const n=.94+hash(x*3+1,z*5+2,7)*.1,road=c[0]==='r'||c[0]==='t';
  const y=this.height[Math.min(this.n*this.n-1,z*this.n+x)];if(!road&&up<.8&&c[0]!=='l'){const r=this.land==='canyon'||this.land==='desert'?[193,122,78]:this.land==='moon'?[132,134,142]:[138,132,122],q=Math.min(1,(.8-up)*5);h=h.map((v,i)=>v+(r[i]-v)*q);}
  if(this.land==='mountains'&&y>20&&c[0]==='g')h=[236,241,246];if(this.water>-900&&y<this.water+1&&c[0]==='g')h=[230,207,148];return h.map(v=>Math.max(0,Math.min(255,v*(road?1:n))));}
 build(){const s=new Shape();s.live=true;s.flat=true;for(let z=0;z<this.n-1;z++)for(let x=0;x<this.n-1;x++)this.square(s,x,z);s.rad=this.half*3;this.shape=s;return s;}
 square(s,x,z){const n=this.n,H=this.height,h=this.half,P=(i,j)=>[i*STEP-h,H[j*n+i],j*STEP-h],a=P(x,z),b=P(x+1,z),c=P(x,z+1),d=P(x+1,z+1),k=(z>>1)*this.size+(x>>1),lava=(this.paint[k]==='.'?this.base:this.paint[k])==='l',up=(p,q,r)=>{const ux=q[0]-p[0],uy=q[1]-p[1],uz=q[2]-p[2],vx=r[0]-p[0],vy=r[1]-p[1],vz=r[2]-p[2];const nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;return ny/Math.hypot(nx,ny,nz);};
  s.mat=lava?GLOW:0;s.col=this.colour(x,z,k,up(a,c,b));s.raw(a,c,b);s.col=this.colour(x+1,z,k,up(b,c,d));s.raw(b,c,d);}
 /** Rebuilds the corner data for part of the ground after a dig. Returns [offset, bytes] rows to send to the card. */
 redo(x0,z0,x1,z1){const out=[],w=this.n-1;x0=Math.max(0,x0);z0=Math.max(0,z0);x1=Math.min(w-1,x1);z1=Math.min(w-1,z1);if(!this.shape||x1<x0)return out;for(let z=z0;z<=z1;z++){const s=new Shape();for(let x=x0;x<=x1;x++)this.square(s,x,z);const from=(z*w+x0)*2;for(let i=0;i<s.v.length;i++)this.shape.v[from*18+i]=s.v[i];for(let i=0;i<s.k.length;i++)this.shape.k[from*4+i]=s.k[i];out.push([from*60,new Uint8Array(s.pack().data)]);}return out;}
 /** Pushes the ground down (or up) in a soft circle. */
 push(x,z,r,by,flat){const n=this.n,i0=Math.max(0,Math.ceil((x-r+this.half)/STEP)),i1=Math.min(n-1,Math.floor((x+r+this.half)/STEP)),j0=Math.max(0,Math.ceil((z-r+this.half)/STEP)),j1=Math.min(n-1,Math.floor((z+r+this.half)/STEP));for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const d=Math.hypot(i*STEP-this.half-x,j*STEP-this.half-z)/r;if(d>1)continue;const k=j*n+i,w=(1-d*d)**2;this.height[k]=flat!==undefined?this.height[k]+(flat-this.height[k])*Math.min(1,w*by):this.height[k]+by*w;}return [i0-1,j0-1,i1+1,j1+1];}
 /** Kerbs, lane lines, crossings, furrows and the land beyond the edge. */
 details(){const s=new Shape();s.flat=true;const S=this.size,h=this.half,y=(x,z)=>this.at(x,z),strip=(x0,z0,x1,z1,lift,c)=>{s.c(c);const xs=[x0],zs=[z0];for(let q=Math.ceil((x0+h)/STEP+.001)*STEP-h;q<x1-.001;q+=STEP)xs.push(q);xs.push(x1);for(let q=Math.ceil((z0+h)/STEP+.001)*STEP-h;q<z1-.001;q+=STEP)zs.push(q);zs.push(z1);for(let i=0;i<xs.length-1;i++)for(let j=0;j<zs.length-1;j++){const a=xs[i],b=xs[i+1],e=zs[j],f=zs[j+1],p=(u,v)=>[u,y(Math.min(u,h-.01),Math.min(v,h-.01))+lift,v];s.quad(p(a,f),p(b,f),p(b,e),p(a,e));}};
  for(let j=0;j<S;j++)for(let i=0;i<S;i++){const x=i*CELL-h,z=j*CELL-h,p=this.paint[j*S+i];if(p==='f'){for(let q=0;q<5;q++)strip(x,z+q*2+.4,x+CELL,z+q*2+1.2,.07,'#6f4e31');continue;}if(p!=='r'&&p!=='t')continue;const N=this.isRoad(i,j-1),B=this.isRoad(i,j+1),W=this.isRoad(i-1,j),E=this.isRoad(i+1,j),many=N+B+W+E,race=p==='t',w=race?.7:1.5,edge=race?null:'#c3bfb4';
   const side=(x0,z0,x1,z1,along)=>{if(race){for(let q=0;q<5;q++)strip(along?x0+q*2:x0,along?z0:z0+q*2,along?x0+q*2+2:x1,along?z1:z0+q*2+2,.08,q%2?'#f4f1e8':'#e0382e');}else{strip(x0,z0,x1,z1,.12,edge);strip(along?x0:x0+(x0===x?w-.2:0),along?z0+(z0===z?w-.2:0):z0,along?x1:x0+(x0===x?w:.2),along?z0+(z0===z?w:.2):z1,.15,'#8f8b82');}};
   if(!N)side(x,z,x+CELL,z+w,true);if(!B)side(x,z+CELL-w,x+CELL,z+CELL,true);if(!W)side(x,z,x+w,z+CELL,false);if(!E)side(x+CELL-w,z,x+CELL,z+CELL,false);
   if(!race)for(const [on,a,b] of [[N&&W,0,0],[N&&E,1,0],[B&&W,0,1],[B&&E,1,1]])if(on&&!this.isRoad(i+(a?1:-1),j+(b?1:-1)))strip(x+(a?CELL-w:0),z+(b?CELL-w:0),x+(a?CELL:w),z+(b?CELL:w),.12,edge);
   const c=race?'#f4f1e8':'#f2d36b';if(many===2&&N&&B||many===1&&(N||B))for(const q of [1.5,6.5])strip(x+4.9,z+q,x+5.1,z+q+2.4,.07,c);else if(many===2&&W&&E||many===1&&(W||E))for(const q of [1.5,6.5])strip(x+q,z+4.9,x+q+2.4,z+5.1,.07,c);
   if(!race&&many===2&&(N&&B||W&&E)){const cross=(a,b)=>{const q=(this.isRoad(a-1,b)+this.isRoad(a+1,b)+this.isRoad(a,b-1)+this.isRoad(a,b+1));return this.isRoad(a,b)&&q>2;};if(N&&cross(i,j-1))for(let q=0;q<5;q++)strip(x+2+q*1.3,z+.3,x+2.7+q*1.3,z+2.1,.07,'#f4f1e8');if(B&&cross(i,j+1))for(let q=0;q<5;q++)strip(x+2+q*1.3,z+7.9,x+2.7+q*1.3,z+9.7,.07,'#f4f1e8');if(W&&cross(i-1,j))for(let q=0;q<5;q++)strip(x+.3,z+2+q*1.3,x+2.1,z+2.7+q*1.3,.07,'#f4f1e8');if(E&&cross(i+1,j))for(let q=0;q<5;q++)strip(x+7.9,z+2+q*1.3,x+9.7,z+2.7+q*1.3,.07,'#f4f1e8');}}
  // Beyond the edge: distant hills, or open sea.
  const sea=this.water>-900,base=[1,3,5].map(q=>parseInt(GROUND.get(this.base)[2].slice(q,q+2),16)),R=[0,35,90,190,420],lift=[0,sea?-9:5,sea?-14:26,sea?-14:58,sea?-14:90],ring=[];const m=32;
  for(let r=0;r<R.length;r++){const l=[];for(let e=0;e<4;e++)for(let q=0;q<m;q++){const t=q/m*2-1,[a,b]=e===0?[t,-1]:e===1?[1,t]:e===2?[-t,1]:[-1,-t],H=h+R[r],px=a*H,pz=b*H,yy=this.at(Math.max(-h,Math.min(h-.01,a*h)),Math.max(-h,Math.min(h-.01,b*h)));l.push([px,r?yy*(1-r/4)+lift[r]*(.35+hash(q+e*50,r,this.seed)):yy,pz]);}ring.push(l);}
  for(let r=0;r<R.length-1;r++)for(let q=0;q<m*4;q++){const k=(q+1)%(m*4),a=ring[r][q],b=ring[r][k],c=ring[r+1][q],d=ring[r+1][k],t=.86+hash(q,r,4)*.16,hi=this.land==='mountains'&&r>1;s.col=(hi?[226,232,238]:base).map(v=>Math.min(255,v*t*(1-r*.04)));s.mat=0;s.raw(a,b,c);s.raw(b,d,c);}
  s.rad=this.half*8;this.deco=s;return s;}
 sea(){const s=new Shape();s.flat=true;s.c('#2f93b8',WATER);const n=64,w=this.half*2+700,q=w/n;for(let i=0;i<n;i++)for(let j=0;j<n;j++){const x=i*q-w/2,z=j*q-w/2;s.quad([x,0,z+q],[x+q,0,z+q],[x+q,0,z],[x,0,z]);}s.rad=w;return s;}
}
