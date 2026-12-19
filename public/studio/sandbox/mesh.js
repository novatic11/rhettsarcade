// The low-poly modelling kit. Every Sandbox model is built here from flat-shaded shapes, one named part at a time.
// Forward is +z, up is +y, and a character's right hand is on -x. One unit is one metre.
export const MATTE=0,PAINT=1,GLASS=2,GLOW=3,METAL=4,WATER=5;
const PI=Math.PI,hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16));

// ---------- Affine maths: 3x4 matrices stored by rows ----------
export const ident=()=>[1,0,0,0,0,1,0,0,0,0,1,0];
/** Move, then turn (y, x, z order), then scale. */
export function trs(x=0,y=0,z=0,ry=0,rx=0,rz=0,sx=1,sy=sx,sz=sx,o=new Array(12)){
 const a=Math.cos(ry),b=Math.sin(ry),c=Math.cos(rx),d=Math.sin(rx),e=Math.cos(rz),f=Math.sin(rz);
 o[0]=(a*e+b*d*f)*sx;o[1]=(b*d*e-a*f)*sy;o[2]=b*c*sz;o[3]=x;o[4]=c*f*sx;o[5]=c*e*sy;o[6]=-d*sz;o[7]=y;o[8]=(a*d*f-b*e)*sx;o[9]=(b*f+a*d*e)*sy;o[10]=a*c*sz;o[11]=z;return o;}
export function mul(a,b,o=new Array(12)){for(let r=0;r<12;r+=4){const x=a[r],y=a[r+1],z=a[r+2];o[r]=x*b[0]+y*b[4]+z*b[8];o[r+1]=x*b[1]+y*b[5]+z*b[9];o[r+2]=x*b[2]+y*b[6]+z*b[10];o[r+3]=x*b[3]+y*b[7]+z*b[11]+a[r+3];}return o;}
export const point=(m,x,y,z)=>[m[0]*x+m[1]*y+m[2]*z+m[3],m[4]*x+m[5]*y+m[6]*z+m[7],m[8]*x+m[9]*y+m[10]*z+m[11]];

// ---------- A shape ----------
const ICO=(()=>{const t=(1+Math.sqrt(5))/2,v=[[-1,t,0],[1,t,0],[-1,-t,0],[1,-t,0],[0,-1,t],[0,1,t],[0,-1,-t],[0,1,-t],[t,0,-1],[t,0,1],[-t,0,-1],[-t,0,1]].map(p=>{const l=Math.hypot(...p);return p.map(q=>q/l);}),f=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
 const one=f.map(t=>t.map(i=>v[i])),mid=(a,b)=>{const m=a.map((q,i)=>q+b[i]),l=Math.hypot(...m);return m.map(q=>q/l);},two=one.flatMap(([a,b,c])=>{const d=mid(a,b),e=mid(b,c),g=mid(c,a);return [[a,d,g],[d,b,e],[g,e,c],[d,e,g]];});return [one,two];})();
export class Shape{
 constructor(){this.v=[];this.k=[];this.parts=[];this.col=[200,200,200];this.mat=0;this.m=null;this.min=[1e9,1e9,1e9];this.max=[-1e9,-1e9,-1e9];this.wob=0;}
 /** Pick the colour and finish for what comes next. */
 c(color,mat=MATTE){this.col=typeof color==='string'?hex(color):color;this.mat=mat;return this;}
 vert(p){const q=this.m?point(this.m,...p):p;for(let i=0;i<3;i++){if(q[i]<this.min[i])this.min[i]=q[i];if(q[i]>this.max[i])this.max[i]=q[i];}return q;}
 tri(a,b,c){a=this.vert(a);b=this.vert(b);c=this.vert(c);this.raw(a,b,c);}
 raw(a,b,c){const ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=c[0]-a[0],vy=c[1]-a[1],vz=c[2]-a[2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z);if(l<1e-9)return;x/=l;y/=l;z/=l;
  for(const p of [a,b,c])this.v.push(p[0],p[1],p[2],x,y,z);this.k.push(this.col[0],this.col[1],this.col[2],this.mat);}
 quad(a,b,c,d){this.tri(a,b,c);this.tri(a,c,d);}
 /** Everything drawn inside fn is moved and turned together. */
 at(x,y,z,o,fn){const was=this.m,t=trs(x,y,z,o?.ry||0,o?.rx||0,o?.rz||0,o?.s||1);this.m=was?mul(was,t):t;fn(this);this.m=was;return this;}
 part(fn){const from=this.k.length;fn();if(this.k.length>from)this.parts.push([from,this.k.length-from]);return this;}
 turned(x,y,z,o,fn){if(o.rx||o.ry||o.rz)return this.at(x,y,z,o,()=>this.part(fn));const was=this.m,t=trs(x,y,z);this.m=was?mul(was,t):t;this.part(fn);this.m=was;return this;}
 /** A box standing on y. tx and tz shrink the top, dx and dz slide it, r turns it around its middle. */
 box(w,h,d,x=0,y=0,z=0,o={}){const a=w/2,b=d/2,g=h/2,tx=a*(o.tx??o.t??1),tz=b*(o.tz??o.t??1),dx=o.dx||0,dz=o.dz||0,B=[[-a,-g,b],[a,-g,b],[a,-g,-b],[-a,-g,-b]],T=[[-tx+dx,g,tz+dz],[tx+dx,g,tz+dz],[tx+dx,g,-tz+dz],[-tx+dx,g,-tz+dz]];
  return this.turned(x,y+g,z,o,()=>{for(let i=0;i<4;i++){const j=(i+1)%4;this.quad(B[i],B[j],T[j],T[i]);}this.quad(T[0],T[1],T[2],T[3]);if(!o.open)this.quad(B[3],B[2],B[1],B[0]);});}
 /** A cylinder or cone standing on y. `ry` in o lets you turn the flats. */
 cyl(r1,r2,h,n=8,x=0,y=0,z=0,o={}){const g=h/2,P=(r,i,y)=>{const a=(i+.5)/n*2*PI;return [Math.sin(a)*r*(o.ex||1),y,Math.cos(a)*r];};
  return this.turned(x,y+g,z,o,()=>{for(let i=0;i<n;i++){const a=P(r1,i,-g),b=P(r1,i+1,-g),c=P(r2,i+1,g),d=P(r2,i,g);if(r2<.001)this.tri(a,b,[0,g,0]);else if(r1<.001)this.tri([0,-g,0],c,d);else this.quad(a,b,c,d);if(r2>.001)this.tri([0,g,0],d,c);if(r1>.001&&!o.open)this.tri([0,-g,0],b,a);}});}
 /** A cylinder lying along x (axle), z (barrel) or y. */
 rod(r,l,axis,x,y,z,n=8,r2=r){return this.at(x,y,z,axis==='x'?{rz:-PI/2}:axis==='z'?{rx:PI/2}:{},()=>this.cyl(r,r2,l,n,0,-l/2,0));}
 /** A faceted ball. sy squashes it, n=1 is smoother. */
 ball(r,x=0,y=0,z=0,o={}){const j=o.j||0,s=(o.seed||1)*7.13;return this.turned(x,y,z,o,()=>{for(const t of ICO[o.n||0]){const q=t.map(p=>{const w=1+j*Math.sin(p[0]*5.1+s)*Math.cos(p[1]*4.3+s*2)*Math.sin(p[2]*6.7+s*3)*2.4;return [p[0]*r*w*(o.sx||1),p[1]*r*w*(o.sy||1),p[2]*r*w*(o.sz||1)];});this.tri(...q);}});}
 /** A side profile [z,y] pushed out to width w. `top` narrows points above `from`. Points can go either way round. */
 hull(P,w,x=0,y=0,z=0,o={}){let turn=0;for(let i=0;i<P.length;i++){const a=P[i],b=P[(i+1)%P.length];turn+=a[0]*b[1]-b[0]*a[1];}if(turn<0)P=[...P].reverse();const n=P.length,h=w/2,k=p=>h*(o.top!==undefined&&p[1]>(o.from??0)?o.top:1),L=P.map(p=>[k(p),p[1],p[0]]),R=P.map(p=>[-k(p),p[1],p[0]]),T=ears(P);
  return this.turned(x,y,z,o,()=>{for(let i=0;i<n;i++){const j=(i+1)%n;this.quad(R[i],L[i],L[j],R[j]);}for(const [a,b,c] of T){this.tri(L[a],L[c],L[b]);this.tri(R[a],R[b],R[c]);}});}
 /** A roof-shaped wedge: a triangle profile along z. */
 gable(w,h,d,x=0,y=0,z=0,o={}){const a=w/2,b=d/2;return this.turned(x,y,z,o,()=>{this.quad([a,0,b],[a,0,-b],[0,h,-b],[0,h,b]);this.quad([-a,0,-b],[-a,0,b],[0,h,b],[0,h,-b]);this.tri([-a,0,b],[a,0,b],[0,h,b]);this.tri([a,0,-b],[-a,0,-b],[0,h,-b]);this.quad([-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b]);});}
 /** A slope you can walk up, rising towards -z. */
 wedge(w,h,d,x=0,y=0,z=0,o={}){const a=w/2,b=d/2;return this.turned(x,y,z,o,()=>{this.quad([-a,0,b],[a,0,b],[a,h,-b],[-a,h,-b]);this.quad([a,0,-b],[-a,0,-b],[-a,h,-b],[a,h,-b]);this.tri([a,0,b],[a,0,-b],[a,h,-b]);this.tri([-a,0,-b],[-a,0,b],[-a,h,-b]);this.quad([-a,0,-b],[a,0,-b],[a,0,b],[-a,0,b]);});}
 /** A flat card facing +z. */
 card(w,h,x,y,z,o={}){return this.turned(x,y,z,o,()=>this.quad([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]));}
 ring(r,t,n,x,y,z,o={},axis='z'){for(let i=0;i<n;i++){const a=(i+.5)/n*2*PI,c=Math.cos(a),s=Math.sin(a),l=2*r*Math.tan(PI/n)+t*.4;if(axis==='y')this.box(l,t,t,x+c*r,y-t/2,z+s*r,{ry:-a+PI/2});else if(axis==='x')this.box(t,t,l,x,y+c*r-t/2,z+s*r,{rx:a});else this.box(l,t,t,x+c*r,y+s*r-t/2,z,{rz:a+PI/2});}return this;}
 /** Copy what fn draws to the other side as well. */
 both(fn){fn(1);fn(-1);return this;}

 // ---------- Finished data ----------
 get tris(){return this.k.length/4;}
 get size(){return this.max.map((v,i)=>v-this.min[i]);}
 get radius(){return this.rad??(this.rad=Math.hypot(...[0,1,2].map(i=>Math.max(Math.abs(this.min[i]),Math.abs(this.max[i])))));}
 /** Packs position, normal and colour into 20 bytes a corner. */
 pack(){const n=this.k.length/4*3,b=new ArrayBuffer(n*20),f=new Float32Array(b),s=new Int8Array(b),u=new Uint8Array(b);for(let i=0;i<n;i++){const v=i*6,o=i*20,t=Math.floor(i/3)*4;f[i*5]=this.v[v];f[i*5+1]=this.v[v+1];f[i*5+2]=this.v[v+2];for(let q=0;q<3;q++){s[o+12+q]=Math.round(this.v[v+3+q]*127);u[o+16+q]=this.k[t+q];}u[o+19]=this.k[t+3]*32;}return {data:b,count:n};}
 /** Breaks the model into its own parts, biggest first, so wreckage is made of real pieces. */
 shards(max=12){if(this.bits&&this.bits.max===max)return this.bits;const out=[];for(const [from,n] of this.parts){const s=new Shape();let lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];const a=from/4*18,b=(from+n)/4*18;for(let i=a;i<b;i+=6)for(let q=0;q<3;q++){lo[q]=Math.min(lo[q],this.v[i+q]);hi[q]=Math.max(hi[q],this.v[i+q]);}const mid=lo.map((v,i)=>(v+hi[i])/2);for(let i=a;i<b;i+=6)s.v.push(this.v[i]-mid[0],this.v[i+1]-mid[1],this.v[i+2]-mid[2],this.v[i+3],this.v[i+4],this.v[i+5]);s.k=this.k.slice(from,from+n);s.min=lo.map((v,i)=>v-mid[i]);s.max=hi.map((v,i)=>v-mid[i]);out.push({shape:s,x:mid[0],y:mid[1],z:mid[2],size:Math.max(.05,Math.cbrt((hi[0]-lo[0]+.02)*(hi[1]-lo[1]+.02)*(hi[2]-lo[2]+.02)))});}
  out.sort((a,b)=>b.size-a.size);this.bits=out.slice(0,max);this.bits.max=max;return this.bits;}
}
/** Cuts any simple outline into triangles. */
function ears(P){const idx=P.map((p,i)=>i),out=[],area=(a,b,c)=>(P[b][0]-P[a][0])*(P[c][1]-P[a][1])-(P[c][0]-P[a][0])*(P[b][1]-P[a][1]);let sum=0;for(let i=0;i<P.length;i++){const j=(i+1)%P.length;sum+=P[i][0]*P[j][1]-P[j][0]*P[i][1];}const sg=sum>0?1:-1;let guard=0;
 while(idx.length>3&&guard++<400){let cut=false;for(let i=0;i<idx.length;i++){const a=idx[(i+idx.length-1)%idx.length],b=idx[i],c=idx[(i+1)%idx.length];if(area(a,b,c)*sg<=1e-9)continue;if(idx.some(q=>q!==a&&q!==b&&q!==c&&area(a,b,q)*sg>=0&&area(b,c,q)*sg>=0&&area(c,a,q)*sg>=0))continue;out.push(sg>0?[a,b,c]:[a,c,b]);idx.splice(i,1);cut=true;break;}if(!cut)break;}
 if(idx.length===3)out.push(sg>0?[...idx]:[idx[0],idx[2],idx[1]]);return out;}
