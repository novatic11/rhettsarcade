// The panel kit. Every model made with it is flat faces placed corner by corner, one solid color each.
import * as THREE from '../vendor/three.min.js';
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/** An eight-sided ring: a box outline with its corners cut. */
export const oct=(y,w,d,{x=0,z=0,c=.55,tilt=0}={})=>[[w*c,d],[w,d*c],[w,-d*c],[w*c,-d],[-w*c,-d],[-w,-d*c],[-w,d*c],[-w*c,d]].map(([a,b])=>V(a+x,y+b*tilt,b+z));
/** A mirrored ring from its right half, front to back. */
export const half=(y,h,tilt=0)=>[...h,...h.slice().reverse().map(([x,z])=>[-x,z])].map(([x,z])=>V(x,y+z*tilt,z));
export class Panels{
 constructor(){this.P=[];this.N=[];this.C=[];this.K=[];this.G=[];this.W=[];}
 face(q,color,cloth=0,gloss=0){const n=V(0,0,0);for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);}n.normalize();const c=new THREE.Color(color);for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){this.P.push(v.x,v.y,v.z);this.N.push(n.x,n.y,n.z);this.C.push(c.r,c.g,c.b);this.K.push(cloth);this.G.push(gloss);this.W.push(...(v.k||[0,0,0]));}return this;}
 /** Adds panels modelled in a bone's own space. */
 rigid(b,fn,BIND=this.rig){const q=new Panels();fn(q);const nm=new THREE.Matrix3().setFromMatrix4(BIND[b]);for(let i=0;i<q.P.length;i+=3){const v=V(q.P[i],q.P[i+1],q.P[i+2]).applyMatrix4(BIND[b]),n=V(q.N[i],q.N[i+1],q.N[i+2]).applyMatrix3(nm).normalize();this.P.push(v.x,v.y,v.z);this.N.push(n.x,n.y,n.z);this.W.push(b,b,0);}this.C.push(...q.C);this.K.push(...q.K);this.G.push(...q.G);return this;}
 /** Joins rings, lowest first. paint(band,panel) gives [color,cloth,gloss]. */
 loft(R,paint,{top=true,bottom=true}={}){const f=typeof paint==='function'?paint:()=>[].concat(paint),n=R[0].length;for(let b=0;b<R.length-1;b++)for(let i=0;i<n;i++){const j=(i+1)%n;this.face([R[b][i],R[b][j],R[b+1][j],R[b+1][i]],...f(b,i));}
  if(bottom)this.face(R[0].slice().reverse(),...f(0,0));if(top)this.face(R.at(-1),...f(R.length-2,0));return this;}
 /** A tapered square bar between two points. */
 bar(a,b,w0,w1,paint,flat=1){const d=b.clone().sub(a).normalize(),s=V(1,0,0).addScaledVector(d,-d.x);if(s.lengthSq()<.01)s.set(0,0,1);s.normalize();const u=s.clone().cross(d),ring=(p,w)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,z])=>p.clone().addScaledVector(s,x*w).addScaledVector(u,z*w*flat));const R=[ring(a,w0),ring(b,w1)];if(R[0][1].clone().sub(R[0][0]).cross(R[1][0].clone().sub(R[0][0])).dot(R[0][0].clone().add(R[0][1]).multiplyScalar(.5).sub(a))<0)R.forEach(r=>r.reverse());return this.loft(R,paint);}
 box(x,y,z,w,h,d,paint,tx=1){return this.loft([[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(x+a*w,y-h,z+b*d)),[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(x+a*w*tx,y+h,z+b*d))],paint);}
 build(s=1,oy=0){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);if(s!==1)for(let i=0;i<this.P.length;i+=3){this.P[i]*=s;this.P[i+1]=(this.P[i+1]-oy)*s+oy;this.P[i+2]*=s;}g.setAttribute('position',F(this.P,3));g.setAttribute('normal',F(this.N,3));g.setAttribute('color',F(this.C,3));g.setAttribute('cloth',F(this.K,1));g.setAttribute('gloss',F(this.G,1));g.setAttribute('skinA',F(this.W,3));return g;}
}
/** An eight-sided ring around the Z axis, for things that lie along it. */
export const zring=(z,x,y,w,h,c=.55)=>[[w,h*c],[w*c,h],[-w*c,h],[-w,h*c],[-w,-h*c],[-w*c,-h],[w*c,-h],[w,-h*c]].map(([a,b])=>V(x+a,y+b,z));
/** A finished shape from a drawing function. */
export const panels=fn=>{const p=new Panels();fn(p);return p.build();};
