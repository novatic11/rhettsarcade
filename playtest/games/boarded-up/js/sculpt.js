// The low-poly sculpting bench. Every form is modelled as one shape, then carved down to big flat facets,
// each a single solid color. Metal and wood get chunky bevels with worn edges.
import * as THREE from '../vendor/three.min.js';
import {grim} from './level.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),{abs,min,max,sqrt,hypot,sin,cos,PI}=Math,clamp=(v,a=0,b=1)=>max(a,min(b,v));

// ---------- soft shapes: signed distances, negative inside ----------
export const ball=(p,x,y,z,r)=>hypot(p.x-x,p.y-y,p.z-z)-r;
export const egg=(p,x,y,z,a,b,c)=>{const X=(p.x-x)/a,Y=(p.y-y)/b,Z=(p.z-z)/c,k=hypot(X,Y,Z),g=hypot(X/a,Y/b,Z/c);return g<1e-9?-min(a,b,c):k*(k-1)/g;};
/** A limb: a rod whose radius runs from r0 to r1. */
export const limb=(p,ax,ay,az,bx,by,bz,r0,r1=r0)=>{const dx=bx-ax,dy=by-ay,dz=bz-az,t=clamp(((p.x-ax)*dx+(p.y-ay)*dy+(p.z-az)*dz)/(dx*dx+dy*dy+dz*dz));return hypot(p.x-ax-dx*t,p.y-ay-dy*t,p.z-az-dz*t)-r0-(r1-r0)*t;};
export const block=(p,x,y,z,a,b,c,r=.01)=>{const X=abs(p.x-x)-a+r,Y=abs(p.y-y)-b+r,Z=abs(p.z-z)-c+r;return hypot(max(X,0),max(Y,0),max(Z,0))+min(max(X,Y,Z),0)-r;};
export const join=(a,b,k=.02)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;};
export const carve=(a,b,k=.01)=>{const h=max(k-abs(a+b),0)/k;return max(a,-b)+h*h*k*.25;};
const h3=(x,y,z)=>{const s=sin(x*127.1+y*311.7+z*74.7)*43758.5453;return s-Math.floor(s);};
/** Smooth noise from 0 to 1. */
export function noise(x,y,z){const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z),f=t=>t*t*(3-2*t),u=f(x-X),v=f(y-Y),w=f(z-Z),l=(a,b,t)=>a+(b-a)*t;return l(l(l(h3(X,Y,Z),h3(X+1,Y,Z),u),l(h3(X,Y+1,Z),h3(X+1,Y+1,Z),u),v),l(l(h3(X,Y,Z+1),h3(X+1,Y,Z+1),u),l(h3(X,Y+1,Z+1),h3(X+1,Y+1,Z+1),u),v),w);}

/** How much coarser than the sculpture the finished facets are. */
export const FACET=1.75;const C0=new THREE.Color();
export class Clay{
 constructor({keep=.5}={}){this.keep=keep;this.p=[];this.n=[];this.c=[];this.g=[];this.k=[];this.i=[];}
 vert(x,y,z,nx,ny,nz,hex,f,gloss,cloth){C0.set(hex);if(!cloth)grim(C0,this.keep);this.p.push(x,y,z);this.n.push(nx,ny,nz);this.c.push(C0.r*f,C0.g*f,C0.b*f);this.g.push(gloss);this.k.push(cloth);return this.p.length/3-1;}
 /** Skins a soft shape. paint(p,n) gives [color, cloth, gloss]. Creases darken by how closed in they are. */
 skin(f,lo,hi,cell,paint,{ao=.05,dark=.62,facet=FACET}={}){
  cell*=facet;lo=lo.map(v=>v-cell*1.05);hi=hi.map(v=>v+cell*1.05);
  const N=[0,1,2].map(i=>Math.ceil((hi[i]-lo[i])/cell)+1),[X,Y,Z]=N,val=new Float32Array(X*Y*Z),p=V(),id=(i,j,k)=>(k*Y+j)*X+i,cells=new Int32Array(X*Y*Z).fill(-1),e=cell*.35;
  for(let k=0;k<Z;k++)for(let j=0;j<Y;j++)for(let i=0;i<X;i++)val[id(i,j,k)]=f(p.set(lo[0]+i*cell,lo[1]+j*cell,lo[2]+k*cell));
  const grad=(q,o)=>{const {x,y,z}=q;o.set(f(p.set(x+e,y,z))-f(p.set(x-e,y,z)),f(p.set(x,y+e,z))-f(p.set(x,y-e,z)),f(p.set(x,y,z+e))-f(p.set(x,y,z-e)));const l=o.length()||1;return o.divideScalar(l);},q=V(),n=V();
  for(let k=0;k<Z-1;k++)for(let j=0;j<Y-1;j++)for(let i=0;i<X-1;i++){let m=0,sx=0,sy=0,sz=0;
   for(let a=0;a<8;a++)if(val[id(i+(a&1),j+(a>>1&1),k+(a>>2))]<0)m++;if(!m||m===8)continue;m=0;
   for(let a=0;a<8;a++)for(const b of [1,2,4]){if(a&b)continue;const A=val[id(i+(a&1),j+(a>>1&1),k+(a>>2))],c=a|b,B=val[id(i+(c&1),j+(c>>1&1),k+(c>>2))];if(A<0===B<0)continue;const t=A/(A-B);m++;sx+=(a&1)+(b===1?t:0);sy+=(a>>1&1)+(b===2?t:0);sz+=(a>>2)+(b===4?t:0);}
   q.set(lo[0]+(i+sx/m)*cell,lo[1]+(j+sy/m)*cell,lo[2]+(k+sz/m)*cell);for(let r=0;r<2;r++){grad(q,n);const d=clamp(f(p.copy(q)),-cell*.5,cell*.5);q.addScaledVector(n,-d);}grad(q,n);
   const open=clamp(f(p.copy(q).addScaledVector(n,ao))/ao),[hex,cloth=0,gl=0]=paint(q,n);cells[id(i,j,k)]=this.vert(q.x,q.y,q.z,n.x,n.y,n.z,hex,dark+(1-dark)*open,gl,cloth);}
  const quad=(a,b,c,d,flip)=>{if(a<0||b<0||c<0||d<0)return;flip?this.i.push(a,c,b,a,d,c):this.i.push(a,b,c,a,c,d);};
  for(let k=1;k<Z-1;k++)for(let j=1;j<Y-1;j++)for(let i=1;i<X-1;i++){const A=val[id(i,j,k)]<0;
   if(A!==val[id(i+1,j,k)]<0)quad(cells[id(i,j-1,k-1)],cells[id(i,j,k-1)],cells[id(i,j,k)],cells[id(i,j-1,k)],!A);
   if(A!==val[id(i,j+1,k)]<0)quad(cells[id(i-1,j,k-1)],cells[id(i-1,j,k)],cells[id(i,j,k)],cells[id(i,j,k-1)],!A);
   if(A!==val[id(i,j,k+1)]<0)quad(cells[id(i-1,j-1,k)],cells[id(i,j-1,k)],cells[id(i,j,k)],cells[id(i-1,j,k)],!A);}
  return this;}
 /** Adds loose triangles. Edges sharper than the crease stay crisp, everything softer is rounded over. */
 soup(src,M,color,{gloss=0,crease=34,wear=0,bevel=null,cloth=0,grain=.12}={}){
  const P=src.length/3,v=new Float32Array(src.length),q=V(),key=[],near=new Map(),fn=[],a=V(),b=V(),c=V(),lim=cos(crease*PI/180);for(let i=0;i<P;i++){q.set(src[i*3],src[i*3+1],src[i*3+2]);if(M)q.applyMatrix4(M);v[i*3]=q.x;v[i*3+1]=q.y;v[i*3+2]=q.z;key.push(Math.round(q.x*4e4)+','+Math.round(q.y*4e4)+','+Math.round(q.z*4e4));}
  for(let t=0;t<P;t+=3){a.fromArray(v,t*3);b.fromArray(v,t*3+3);c.fromArray(v,t*3+6);const n=b.clone().sub(a).cross(c.clone().sub(a));fn.push(n);n.u=n.clone().normalize();for(let s=0;s<3;s++){const l=near.get(key[t+s]);l?l.push(n):near.set(key[t+s],[n]);}}
  const seen=new Map();for(let t=0;t<P;t+=3){const n=fn[t/3];if(n.lengthSq()<1e-22)continue;const worn=wear&&bevel?.(n.u),tri=[];for(let s=0;s<3;s++){const i=t+s;q.set(0,0,0);for(const o of near.get(key[i]))if(o.u.dot(n.u)>=lim)q.add(o);q.normalize();const k=key[i]+'|'+q.x.toFixed(2)+q.y.toFixed(2)+q.z.toFixed(2)+(worn?'w':'');let id=seen.get(k);if(id===undefined){const x=v[i*3],y=v[i*3+1],z=v[i*3+2],g=1-grain+grain*2*noise(x*60,y*60,z*26);id=this.vert(x,y,z,q.x,q.y,q.z,color,g*(worn?1+wear*(.4+noise(x*90,y*90,z*40)):1),gloss,cloth);seen.set(k,id);}tri.push(id);}this.i.push(...tri);}
  return this;}
 geo(g,M,color,o){g=g.index?g.toNonIndexed():g;return this.soup(g.attributes.position.array,M,color,o);}
 /** Cut from a side outline of [forward, up] points; four numbers make a curve: [control, control, forward, up]. */
 cut(path,w,color,{x=0,b=.0022,gloss=0,holes=[],wear=.35,steps=2,flat=false,...o}={}){
  const draw=(S,l)=>{l.forEach((q,i)=>i===0?S.moveTo(q[0],q[1]):q.length===4?S.quadraticCurveTo(...q):S.lineTo(...q));return S;},s=draw(new THREE.Shape(),path);for(const h of holes)s.holes.push(draw(new THREE.Path(),h));steps=min(steps,2);b=min(b*1.45,w*.42);
  const g=new THREE.ExtrudeGeometry(s,{depth:w-b*2,bevelEnabled:b>0,bevelThickness:b,bevelSize:b,bevelOffset:-b,bevelSegments:1,curveSegments:steps});g.translate(0,0,-w/2+b);
  return this.geo(g,flat?new THREE.Matrix4().makeTranslation(0,0,x):new THREE.Matrix4().makeBasis(V(0,0,-1),V(0,1,0),V(1,0,0)).setPosition(x,0,0),color,{gloss,wear,bevel:flat?n=>abs(n.z)>.25&&abs(n.z)<.93:n=>abs(n.x)>.25&&abs(n.x)<.93,...o});}
 /** A rounded block. f is how far forward its middle sits. */
 slab(w,h,d,x,y,f,color,o={}){return this.cut([[f-d/2,y-h/2],[f+d/2,y-h/2],[f+d/2,y+h/2],[f-d/2,y+h/2]],w,color,{x,b:min(w,h,d)*.16,...o});}
 /** Turned on a lathe along the barrel: [forward, radius] pairs. */
 turn(pts,x,y,color,{seg=14,gloss=.5,axis='z',...o}={}){seg=seg>=20?12:seg>=12?8:6;const s=[];for(let i=0;i<pts.length-1;i++)for(let k=0;k<seg;k++){const a=k/seg*PI*2,b=(k+1)/seg*PI*2,[f0,r0]=pts[i],[f1,r1]=pts[i+1],P=(f,r,t)=>[cos(t)*r,sin(t)*r,-f],A=P(f0,r0,a),B=P(f0,r0,b),C=P(f1,r1,b),D=P(f1,r1,a);s.push(...A,...C,...B,...A,...D,...C);}
  const M=axis==='z'?new THREE.Matrix4().makeTranslation(x,y,0):axis==='y'?new THREE.Matrix4().makeRotationX(PI/2).setPosition(x,0,y):new THREE.Matrix4().makeRotationY(-PI/2).setPosition(0,x,-y);return this.soup(s,M,color,{gloss,crease:30,...o});}
 /** A pin through the side: height, forward, radius, half length. */
 pin(y,f,r,l,color,o){return this.turn([[-l,0],[-l,r*.8],[-l+r*.25,r],[l-r*.25,r],[l,r*.8],[l,0]],y,f,color,{axis:'x',seg:9,...o});}
 screw(side,x,y,f,r,color=0x6f6c66){const s=side;this.turn([[s>0?x-.002:-x-.0012,r],[s>0?x+.0005:-x+.0015,r]].sort((a,b)=>a[0]-b[0]).flatMap((q,i)=>i?[q,[q[0],0]]:[[q[0],0],q]),y,f,color,{axis:'x',seg:9});return this.slab(.0008,.0011,r*1.7,s*(x+.0009),y,f,0x141312,{b:0});}
 /** Lofted through cross-sections [forward, up, width, height, squareness, sideways]. axis 'y' stands it up: [up, forward, width, depth, …]. */
 loft(secs,color,{seg=14,axis='z',gloss=.15,fine=3,...o}={}){seg=seg>=12?8:seg>=8?6:seg;fine=min(fine,2);const R=[],S=[],cr=(a,b,c,d,t)=>.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t*t*t);for(let i=0;i<secs.length-1;i++){const g=k=>secs[clamp(k,0,secs.length-1)];for(let t=0;t<fine;t++)R.push([0,1,2,3,4,5].map(q=>cr(...[i-1,i,i+1,i+2].map(k=>g(k)[q]??(q===4?2.4:0)),t/fine)));}R.push([0,1,2,3,4,5].map(q=>secs.at(-1)[q]??(q===4?2.4:0)));
  const ring=R.map(([a,u,w,h,n,x])=>Array.from({length:seg},(_,k)=>{const t=(k+.5)/seg*PI*2,c=cos(t),s=sin(t),X=Math.sign(c)*abs(c)**(2/n)*w/2+x,Y=Math.sign(s)*abs(s)**(2/n)*h/2;return axis==='z'?[X,u+Y,-a]:[X,a,-u-Y];}));
  const tri=(a,b,c)=>axis==='z'?S.push(...a,...c,...b):S.push(...a,...c,...b);for(let i=0;i<ring.length-1;i++)for(let k=0;k<seg;k++){const A=ring[i][k],B=ring[i][(k+1)%seg],C=ring[i+1][(k+1)%seg],D=ring[i+1][k];tri(A,B,C);tri(A,C,D);}
  const mid=r=>r.reduce((a,q)=>[a[0]+q[0]/seg,a[1]+q[1]/seg,a[2]+q[2]/seg],[0,0,0]),m0=mid(ring[0]),m1=mid(ring.at(-1));for(let k=0;k<seg;k++){tri(m0,ring[0][(k+1)%seg],ring[0][k]);tri(m1,ring.at(-1)[k],ring.at(-1)[(k+1)%seg]);}
  // forward runs the other way from the sections when they start at the back
  if((secs[0][0]<secs.at(-1)[0])===(axis==='z'))for(let i=0;i<S.length;i+=9)for(let k=0;k<3;k++){const t=S[i+3+k];S[i+3+k]=S[i+6+k];S[i+6+k]=t;}
  if(axis==='y'){/* stood up the same way */}
  return this.soup(S,null,color,{gloss,crease:50,...o});}
 /** A raised grip panel: one bold slanted shape. */
 checker(x,side,cf,cu,rows,cols,size,slope,color){const h=rows*size/2,w=cols*size/2,P=(f,u)=>[cf+f+u*slope,cu+u];return this.cut([P(-w,-h),P(w,-h),P(w,h),P(-w,h)],.003,color,{x:side*(x+.0006),b:.001,wear:.2});}
 /** Copies another piece in, moved. */
 add(o,M){const at=this.p.length/3,q=V(),nm=new THREE.Matrix3().getNormalMatrix(M),flip=M.determinant()<0;for(let i=0;i<o.p.length;i+=3){q.fromArray(o.p,i).applyMatrix4(M);this.p.push(q.x,q.y,q.z);q.fromArray(o.n,i).applyMatrix3(nm).normalize();this.n.push(q.x,q.y,q.z);}this.c.push(...o.c);this.g.push(...o.g);this.k.push(...o.k);for(let i=0;i<o.i.length;i+=3)flip?this.i.push(o.i[i]+at,o.i[i+2]+at,o.i[i+1]+at):this.i.push(o.i[i]+at,o.i[i+1]+at,o.i[i+2]+at);return this;}
 /** Finishes as facets: every triangle gets one normal and one solid color. */
 build(){const P=[],N=[],C=[],G=[],K=[],a=V(),b=V(),c=V(),n=V(),{i:I,p,c:col,g:gl,k}=this;for(let t=0;t<I.length;t+=3){const A=I[t],B=I[t+1],D=I[t+2];a.fromArray(p,A*3);b.fromArray(p,B*3);c.fromArray(p,D*3);n.copy(b).sub(a).cross(V().copy(c).sub(a));if(n.lengthSq()<1e-16)continue;n.normalize();
   // a facet takes the color most of its corners agree on, never a blend
   const pick=[A,B,D].map(q=>[col[q*3],col[q*3+1],col[q*3+2],k[q],gl[q]]).sort((x,y)=>x[0]+x[1]+x[2]-y[0]-y[1]-y[2])[1],j=1+(h3(a.x*9+b.y*7,b.z*11+c.x*5,c.y*13+a.z*3)-.5)*.11;
   for(const q of [a,b,c]){P.push(q.x,q.y,q.z);N.push(n.x,n.y,n.z);C.push(pick[0]*j,pick[1]*j,pick[2]*j);K.push(pick[3]);G.push(pick[4]*.7);}}
  const g=new THREE.BufferGeometry(),F=(x,m)=>new THREE.Float32BufferAttribute(x,m);g.setAttribute('position',F(P,3));g.setAttribute('normal',F(N,3));g.setAttribute('color',F(C,3));g.setAttribute('gloss',F(G,1));g.setAttribute('cloth',F(K,1));return g;}
 mesh(mat){return new THREE.Mesh(this.build(),mat);}
}
