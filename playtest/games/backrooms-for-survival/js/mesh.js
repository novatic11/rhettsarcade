// Small mesh builder for everything that isn't the building: props, fixtures, flashlight.
// Vertex: position f32x3 | normal i8x4 | colour + roughness u8x4 | boneA boneB weight ao u8x4 | glow sway surface - u8x4 = 28 bytes.
export const I=[1,0,0,0,1,0,0,0,1,0,0,0]; // 3x3 columns, then translation
export const mul=(a,b)=>{const o=[];for(let c=0;c<4;c++)for(let r=0;r<3;r++)o[c*3+r]=a[r]*b[c*3]+a[3+r]*b[c*3+1]+a[6+r]*b[c*3+2]+(c===3?a[9+r]:0);return o;};
export const mv=(x,y,z)=>[1,0,0,0,1,0,0,0,1,x,y,z];
export const rx=a=>{const c=Math.cos(a),s=Math.sin(a);return[1,0,0,0,c,s,0,-s,c,0,0,0];};
export const ry=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,0,-s,0,1,0,s,0,c,0,0,0];};
export const rz=a=>{const c=Math.cos(a),s=Math.sin(a);return[c,s,0,-s,c,0,0,0,1,0,0,0];};
const hex=h=>[h>>16&255,h>>8&255,h&255],norm=v=>{const l=Math.hypot(...v)||1;return[v[0]/l,v[1]/l,v[2]/l];},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
export class Mesh{
 // low builds the same thing without rounded edges, for props seen from far away.
 constructor(low=false){this.low=low;this.tiny=0;this.v=[];this.i=[];this.m=I;this.mat={c:[128,128,128],r:.7,glow:0,surf:0,a:0,b:0,w:0,ao:1,sway:0};}
 set(o){const m={...this.mat,...o};if(typeof o.c==='number')m.c=hex(o.c);this.mat=m;return this;}
 at(...ms){this.m=ms.reduce(mul,I);return this;}
 vert(p,n,o){const m=this.m,k=o?{...this.mat,...o}:this.mat;
  this.v.push([m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+m[9],m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+m[10],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+m[11],
   ...norm([m[0]*n[0]+m[3]*n[1]+m[6]*n[2],m[1]*n[0]+m[4]*n[1]+m[7]*n[2],m[2]*n[0]+m[5]*n[1]+m[8]*n[2]]),k]);return this.v.length-1;}
 quad(a,b,c,d){this.i.push(a,b,c,a,c,d);}
 // A box with chamfered edges, so edges catch the light.
 box(x,y,z,w,h,d,ch=.006){
  if(this.low&&Math.max(w,h,d)<.16&&this.tiny++&1)return this;const s=[w/2,h/2,d/2];ch=this.low?0:Math.min(ch,...s.map(q=>q*.45));const id={};
  for(let ax=0;ax<3;ax++)for(const sg of[-1,1])for(const a of[-1,1])for(const b of[-1,1]){const u=(ax+1)%3,v=(ax+2)%3,p=[0,0,0],n=[0,0,0];p[ax]=sg*s[ax];p[u]=a*(s[u]-ch);p[v]=b*(s[v]-ch);n[ax]=sg;
   const key=[0,0,0];key[ax]=sg;key[u]=a;key[v]=b;id[ax+':'+key]=this.vert([p[0]+x,p[1]+y,p[2]+z],n);}
  const f=(...q)=>{const P=q.map(i=>this.v[i]),e=[0,1,2].map(k=>P[1][k]-P[0][k]),g=[0,1,2].map(k=>P[2][k]-P[0][k]),n=cross(e,g),a=[0,1,2].map(k=>P.reduce((t,p)=>t+p[3+k],0));if(n[0]*a[0]+n[1]*a[1]+n[2]*a[2]<0)q.reverse();if(q.length===4)this.quad(...q);else this.i.push(...q);};
  for(let ax=0;ax<3;ax++){const u=(ax+1)%3,v=(ax+2)%3,K=(sg,a,b,of=ax)=>{const k=[0,0,0];k[ax]=sg;k[u]=a;k[v]=b;return id[of+':'+k];};
   for(const sg of[-1,1])f(K(sg,-1,-1),K(sg,1,-1),K(sg,1,1),K(sg,-1,1));if(this.low)continue;
   for(const a of[-1,1])for(const b of[-1,1])f(K(-1,a,b,u),K(1,a,b,u),K(1,a,b,v),K(-1,a,b,v));}
  if(!this.low)for(const a of[-1,1])for(const b of[-1,1])for(const c of[-1,1]){const k=':'+[a,b,c];f(id[0+k],id[1+k],id[2+k]);}
  return this;}
 // Rings of [y, radius]; flat rings make hard steps.
 lathe(rings,seg=16,cap=true,sx=1,sz=1){if(this.low&&seg>7)seg=Math.max(7,seg*.6|0);
  for(let k=0;k<rings.length-1;k++){const[y0,r0]=rings[k],[y1,r1]=rings[k+1],dy=y1-y0,dr=r1-r0,l=Math.hypot(dy,dr)||1,b=this.v.length;
   for(let s=0;s<=seg;s++){const a=s/seg*Math.PI*2,c=Math.cos(a),q=Math.sin(a),n=[c*dy/l/sx,-dr/l,q*dy/l/sz];this.vert([c*r0*sx,y0,q*r0*sz],n);this.vert([c*r1*sx,y1,q*r1*sz],n);}
   for(let s=0;s<seg;s++)this.quad(b+s*2,b+s*2+1,b+s*2+3,b+s*2+2);}
  if(cap)for(const[k,n]of[[0,-1],[rings.length-1,1]]){const[y,r]=rings[k];if(r<1e-4)continue;const c=this.vert([0,y,0],[0,n,0]),b=this.v.length;for(let s=0;s<=seg;s++){const a=s/seg*Math.PI*2;this.vert([Math.cos(a)*r*sx,y,Math.sin(a)*r*sz],[0,n,0]);}for(let s=0;s<seg;s++)n>0?this.i.push(c,b+s+1,b+s):this.i.push(c,b+s,b+s+1);}
  return this;}
 ball(r,seg=10,sy=1,sx=1,sz=1){if(this.low)seg=Math.max(5,seg*.6|0);const n=Math.max(4,seg>>1),b=this.v.length;
  for(let j=0;j<=n;j++)for(let s=0;s<=seg;s++){const t=j/n*Math.PI,a=s/seg*Math.PI*2,p=[Math.sin(t)*Math.cos(a),Math.cos(t),Math.sin(t)*Math.sin(a)];this.vert([p[0]*r*sx,p[1]*r*sy,p[2]*r*sz],[p[0]/sx,p[1]/sy,p[2]/sz]);}
  for(let j=0;j<n;j++)for(let s=0;s<seg;s++){const q=b+j*(seg+1)+s;this.quad(q,q+1,q+seg+2,q+seg+1);}return this;}
 // A tube along points; per(k) can override the material and radius at each point.
 tube(pts,rad,sides=5,per){if(this.low)sides=Math.max(3,sides*.6|0);
  let t=norm([0,1,2].map(k=>pts[1][k]-pts[0][k])),up=norm(cross(t,Math.abs(t[1])<.9?[0,1,0]:[1,0,0]));const b=this.v.length;
  pts.forEach((p,k)=>{const q=pts[Math.min(k+1,pts.length-1)],o=pts[Math.max(k-1,0)];t=norm([q[0]-o[0],q[1]-o[1],q[2]-o[2]]);
   const d=up[0]*t[0]+up[1]*t[1]+up[2]*t[2];up=norm([up[0]-t[0]*d,up[1]-t[1]*d,up[2]-t[2]*d]);const w=cross(t,up),r=typeof rad==='function'?rad(k/(pts.length-1)):rad,o2=per?.(k/(pts.length-1),k);
   for(let s=0;s<=sides;s++){const a=s/sides*Math.PI*2,c=Math.cos(a),e=Math.sin(a),n=[up[0]*c+w[0]*e,up[1]*c+w[1]*e,up[2]*c+w[2]*e];this.vert([p[0]+n[0]*r,p[1]+n[1]*r,p[2]+n[2]*r],n,o2);}});
  for(let k=0;k<pts.length-1;k++)for(let s=0;s<sides;s++){const q=b+k*(sides+1)+s;this.quad(q,q+1,q+sides+2,q+sides+1);}return this;}
 pack(){const n=this.v.length,buf=new ArrayBuffer(n*28),f=new Float32Array(buf),i8=new Int8Array(buf),u8=new Uint8Array(buf);
  this.v.forEach((v,k)=>{f.set(v.slice(0,3),k*7);const m=v[6],o=k*28;i8[o+12]=v[3]*127;i8[o+13]=v[4]*127;i8[o+14]=v[5]*127;
   u8.set([...m.c,m.r*255,m.a,m.b,m.w*255,m.ao*255,m.glow*255,m.sway*255,m.surf,0],o+16);});
  return{data:buf,index:n>65535?new Uint32Array(this.i):new Uint16Array(this.i),count:this.i.length,big:n>65535};}
}
