// Solid things and the questions the game asks about them: what is under my feet, what is in my way, what does this line hit.
import {modelOf,shapeOf,boxesOf} from './models.js';
const G=8,key=(i,j)=>(i+2048)*4096+j+2048,fl=Math.floor;

/** One placed prop or building. Boxes are [x,y,z,half width,half height,half depth,slope,room] in its own space. */
export class Solid{
 constructor(id,o,m,x,y,z,yaw,s){this.id=id;this.o=o;this.m=m;this.s=s;this.on=true;this.stamp=0;this.cells=[];this.place(x,y,z,yaw);this.boxes=[];this.shape=shapeOf(m.id);this.build=null;this.ver=0;this.refit();}
 place(x,y,z,yaw){this.x=x;this.y=y;this.z=z;this.yaw=yaw;this.cos=Math.cos(yaw);this.sin=Math.sin(yaw);}
 refit(boxes){const s=this.s;this.boxes=(boxes||boxesOf(this.m.id)).map(b=>[b[0]*s,b[1]*s,b[2]*s,b[3]*s,b[4]*s,b[5]*s,b[6]||'',b[7]]);let r=0,t=0,q=0;for(const b of this.boxes){r=Math.max(r,Math.hypot(Math.abs(b[0])+b[3],Math.abs(b[2])+b[5]));t=Math.max(t,b[1]+b[4]);q=Math.min(q,b[1]-b[4]);}this.r=r;this.top=t;this.low=q;const z=this.shape.size;this.mid=Math.max(.3,this.shape.max[1]/2*s);this.big=Math.max(.3,Math.max(z[0],z[2])/2*s);}
 local(x,z){const a=x-this.x,b=z-this.z;return [this.cos*a-this.sin*b,this.sin*a+this.cos*b];}
 world(x,z){return [this.x+this.cos*x+this.sin*z,this.z-this.sin*x+this.cos*z];}
}

export class Solids{
 constructor(terrain){this.t=terrain;this.map=new Map();this.all=new Map();this.n=0;}
 add(s){this.all.set(s.id,s);this.put(s);return s;}
 put(s){const r=Math.max(s.r,.2),a=fl((s.x-r)/G),b=fl((s.x+r)/G),c=fl((s.z-r)/G),d=fl((s.z+r)/G),k=a+','+b+','+c+','+d;if(s.spot===k&&s.cells.length)return;this.lift(s);s.spot=k;if(!s.boxes.length&&!s.touch&&!s.hittable)return;for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const q=key(i,j);let l=this.map.get(q);if(!l)this.map.set(q,l=new Set());l.add(s);s.cells.push(q);}}
 lift(s){for(const q of s.cells)this.map.get(q)?.delete(s);s.cells=[];s.spot='';}
 remove(s){this.lift(s);this.all.delete(s.id);s.on=false;}
 near(x,z,r,fn){const n=++this.n,a=fl((x-r)/G),b=fl((x+r)/G),c=fl((z-r)/G),d=fl((z+r)/G);for(let i=a;i<=b;i++)for(let j=c;j<=d;j++){const l=this.map.get(key(i,j));if(l)for(const s of l)if(s.stamp!==n){s.stamp=n;if(fn(s)===false)return;}}}
 /** Height of a sloped box under a local point. */
 static rise(b,z){return b[1]-b[4]+2*b[4]*Math.max(0,Math.min(1,(b[2]+b[5]-z)/(2*b[5])));}
 /** The highest thing to stand on that is not above `top`. Sets this.on to the solid, or null for the ground. */
 floor(x,z,top,r=.18){let y=this.t.at(x,z);this.on=null;if(y>top+3)y=Math.min(y,this.t.at(x,z));this.near(x,z,r+.1,s=>{if(s.ghost)return;const [lx,lz]=s.local(x,z);for(const b of s.boxes){if(Math.abs(lx-b[0])>b[3]+r||Math.abs(lz-b[2])>b[5]+r)continue;const h=s.y+(b[6]==='s'?Solids.rise(b,lz):b[1]+b[4]);if(h<=top&&h>y){y=h;this.on=s;}}});return y;}
 /** The lowest ceiling above a height, for bumping your head. */
 roof(x,z,y,r=.2){let best=1e9;this.near(x,z,r+.1,s=>{if(s.ghost)return;const [lx,lz]=s.local(x,z);for(const b of s.boxes){if(b[6]==='s'||Math.abs(lx-b[0])>b[3]+r||Math.abs(lz-b[2])>b[5]+r)continue;const h=s.y+b[1]-b[4];if(h>=y-.05&&h<best)best=h;}});return best;}
 /** Pushes an upright cylinder out of anything solid. Returns [x,z,solid,push x,push z]. */
 push(x,y,z,r,h,step=.6,skip=null){let hit=null,px=0,pz=0;for(let it=0;it<3;it++){let moved=false;this.near(x,z,r+.1,s=>{if(s===skip||s.ghost||y+h<s.y+s.low||y+step>s.y+s.top)return;const [lx,lz]=s.local(x,z);for(const b of s.boxes){const dx=lx-b[0],dz=lz-b[2],ox=b[3]+r-Math.abs(dx),oz=b[5]+r-Math.abs(dz);if(ox<=0||oz<=0)continue;let top=s.y+b[1]+b[4];if(b[6]==='s')top=s.y+Solids.rise(b,Math.max(b[2]-b[5],Math.min(b[2]+b[5],lz)));if(y+step>=top||y+h<=s.y+b[1]-b[4])continue;
    let ax=0,az=0;const cx=Math.max(0,Math.abs(dx)-b[3]),cz=Math.max(0,Math.abs(dz)-b[5]);if(cx>0&&cz>0){const l=Math.hypot(cx,cz);if(l>=r)continue;const k=(r-l)/l;ax=cx*k*Math.sign(dx);az=cz*k*Math.sign(dz);}else if(ox<oz)ax=ox*(Math.sign(dx)||1);else az=oz*(Math.sign(dz)||1);
    const wx=s.cos*ax+s.sin*az,wz=-s.sin*ax+s.cos*az;x+=wx;z+=wz;px+=wx;pz+=wz;hit=s;moved=true;return false;}});if(!moved)break;}return [x,z,hit,px,pz];}
 /** True when something solid overlaps this spot. */
 blocked(x,y,z,r,h){let no=false;this.near(x,z,r+.1,s=>{if(s.ghost)return;const [lx,lz]=s.local(x,z);for(const b of s.boxes)if(Math.abs(lx-b[0])<b[3]+r&&Math.abs(lz-b[2])<b[5]+r&&y<s.y+b[1]+b[4]&&y+h>s.y+b[1]-b[4]){no=true;return false;}});return no;}
 /** The first thing a line hits: {t, s, box, x, y, z, nx, ny, nz}, or null. */
 ray(o,d,max,{ground=true,skip=null}={}){let best=max,out=null;const n=++this.n;
  // walk the grid squares the line passes over
  let i=fl(o[0]/G),j=fl(o[2]/G);const si=d[0]>0?1:-1,sj=d[2]>0?1:-1,ti=Math.abs(d[0])>1e-9?G/Math.abs(d[0]):1e9,tj=Math.abs(d[2])>1e-9?G/Math.abs(d[2]):1e9;let mi=Math.abs(d[0])>1e-9?((d[0]>0?(i+1)*G-o[0]:o[0]-i*G)/Math.abs(d[0])):1e9,mj=Math.abs(d[2])>1e-9?((d[2]>0?(j+1)*G-o[2]:o[2]-j*G)/Math.abs(d[2])):1e9,t=0;
  for(let q=0;q<200&&t<best;q++){const l=this.map.get(key(i,j));if(l)for(const s of l)if(s.stamp!==n){s.stamp=n;if(s===skip)continue;const h=this.hit(s,o,d,best);if(h){best=h.t;out=h;}}if(mi<mj){t=mi;mi+=ti;i+=si;}else{t=mj;mj+=tj;j+=sj;}}
  if(ground){const far=Math.min(best,max);let a=0,p=o[1]-this.t.at(o[0],o[2]);const st=Math.max(1.2,far/90);for(let q=st;q<far+st;q+=st){const e=Math.min(q,far),h=o[1]+d[1]*e-this.t.at(o[0]+d[0]*e,o[2]+d[2]*e);if(h<0&&p>=0){let lo=a,hi=e;for(let k=0;k<8;k++){const m=(lo+hi)/2;if(o[1]+d[1]*m<this.t.at(o[0]+d[0]*m,o[2]+d[2]*m))hi=m;else lo=m;}best=hi;out={t:hi,s:null,nx:0,ny:1,nz:0};break;}a=e;p=h;if(e>=far)break;}}
  if(out){out.x=o[0]+d[0]*best;out.y=o[1]+d[1]*best;out.z=o[2]+d[2]*best;}return out;}
 hit(s,o,d,max){if(s.boxes.length>1||s.r>4){// quick miss test against a tall cylinder
   const ax=o[0]-s.x,az=o[2]-s.z,a=d[0]*d[0]+d[2]*d[2];if(a>1e-9){const b=(ax*d[0]+az*d[2])/a,q=Math.hypot(ax-d[0]*b,az-d[2]*b);if(q>s.r+.5)return null;}else if(Math.hypot(ax,az)>s.r)return null;}
  const [x,z]=s.local(o[0],o[2]),y=o[1]-s.y,dx=s.cos*d[0]-s.sin*d[2],dz=s.sin*d[0]+s.cos*d[2],dy=d[1];let best=max,r=null;
  const L=s.boxes.length?s.boxes:s.hittable?[[0,s.mid,0,Math.min(s.big,.9),s.mid,Math.min(s.big,.9),'']]:[];
  for(const b of L){let t0=0,t1=best,ax=-1,sg=0,ok=true;for(const [k,p,v,c,e] of [[0,x,dx,b[0],b[3]],[1,y,dy,b[1],b[4]],[2,z,dz,b[2],b[5]]]){if(Math.abs(v)<1e-9){if(Math.abs(p-c)>e){ok=false;break;}continue;}let a=(c-e-p)/v,q=(c+e-p)/v,g=-1;if(a>q){[a,q]=[q,a];g=1;}if(a>t0){t0=a;ax=k;sg=g;}if(q<t1)t1=q;if(t0>t1){ok=false;break;}}
   if(!ok||t0>=best)continue;if(b[6]==='s'){// march to the sloped face
     let hit=-1;for(let q=0;q<=14;q++){const t=t0+(t1-t0)*q/14;if(y+dy*t<=Solids.rise(b,z+dz*t)){hit=t;break;}}if(hit<0)continue;t0=hit;ax=1;sg=1;}
   best=t0;const l=[0,0,0];if(ax>=0)l[ax]=sg;r={t:t0,s,box:b,nx:s.cos*l[0]+s.sin*l[2],ny:l[1],nz:-s.sin*l[0]+s.cos*l[2]};}
  return r;}
}

// ---------- Buildings that come apart room by room ----------
/** Adds the state a building needs: which rooms are standing and how strong each one is. */
export function makeBuilding(s,hp){const R=s.m.rooms,n=R.cells.length,floors=R.n[1];s.build={R,hp:new Float32Array(n).fill(hp),up:new Uint8Array(n).fill(1),left:n,floor:new Int16Array(floors),whole:new Int16Array(floors),max:hp};for(const c of R.cells){s.build.floor[c.j]++;s.build.whole[c.j]++;}rebox(s);}
/** Turns standing rooms into as few boxes as possible: one for each unbroken column, joined along a row when they match. */
export function rebox(s){const B=s.build,R=B.R,[cw,h,cd]=R.size,col=new Map();for(const c of R.cells){if(!B.up[c.n])continue;const k=c.i+','+c.k;let l=col.get(k);if(!l)col.set(k,l=[]);const q=l[l.length-1];if(q&&q.b===c.j)q.b=c.j+1;else l.push({a:c.j,b:c.j+1,c});}
 const out=[],used=new Set();for(const l of col.values())for(const q of l){if(used.has(q))continue;let x0=q.c.x-cw/2,x1=q.c.x+cw/2;for(let i=q.c.i+1;;i++){const n=col.get(i+','+q.c.k)?.find(w=>w.a===q.a&&w.b===q.b&&!used.has(w));if(!n)break;used.add(n);x1=Math.max(x1,n.c.x+cw/2);x0=Math.min(x0,n.c.x-cw/2);}used.add(q);const lo=q.a===0?-3:q.a*h,hi=q.b*h;out.push([(x0+x1)/2,(lo+hi)/2,q.c.z,(x1-x0)/2,(hi-lo)/2,cd/2,'']);}
 s.refit(out);s.low=0;s.ver++;}
/** Rooms that no longer have a way down to the ground. A floor with too little left can't hold up what is above it. */
export function loose(s){const B=s.build,R=B.R,seen=new Uint8Array(R.cells.length),line=[];for(const c of R.cells)if(c.j===0&&B.up[c.n]){seen[c.n]=1;line.push(c);}
 while(line.length){const c=line.pop(),go=n=>{if(n>=0&&B.up[n]&&!seen[n]){seen[n]=1;line.push(R.cells[n]);}};for(const n of c.next)go(n);if(B.floor[c.j]/B.whole[c.j]>=.3)go(c.up);go(c.down);}
 const out=[];for(const c of R.cells)if(B.up[c.n]&&!seen[c.n])out.push(c);return out;}
export const roomsOf=id=>modelOf(id)?.rooms;
