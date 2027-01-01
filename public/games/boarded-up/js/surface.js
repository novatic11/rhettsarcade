// Walls, floors and ground. Everything is flat panels in a few solid colours: paint above and below a rail,
// plaster broken off to the brick, tiles lifted off their bed, sheets of tin, and dirt made of uneven facets.
import * as THREE from '../vendor/three.min.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);},shade=(c,f)=>new THREE.Color(c).multiplyScalar(f),UP=V(0,1,0);
/** A straight bar between two points. */
export function rod(B,a,b,w,color,d=w){const u=b.clone().sub(a),L=u.length();if(L<1e-4)return;B.geo(new THREE.BoxGeometry(w,d,L),new THREE.Matrix4().compose(a.clone().add(b).multiplyScalar(.5),new THREE.Quaternion().setFromUnitVectors(V(0,0,1),u.divideScalar(L)),V(1,1,1)),color);}
/** An uneven flat patch. u and v span the surface, n faces out of it. */
function patch(B,c,u,v,n,ru,rv,color,seed,k=8,rough=.35){const P=[];for(let i=0;i<k;i++){const a=(i+(hash(i,seed)-.5)*.5)/k*6.2832,q=1-rough*hash(i+3,seed*1.7);P.push(c.clone().addScaledVector(u,Math.cos(a)*ru*q).addScaledVector(v,Math.sin(a)*rv*q));}
 const flip=u.clone().cross(v).dot(n)<0;const col=new THREE.Color(color);for(let i=0;i<k;i++){const a=P[i],b=P[(i+1)%k];flip?B.tri(c,b,a,n,col):B.tri(c,a,b,n,col);}return P;}
const inside=(x,y,ru,rv)=>(x/ru)**2+(y/rv)**2<1;
/** o: corner at floor level, u: along the wall, H: height, n: out of the wall. */
export function dressWall(B,o,L,u,y0,y1,n,P,full){
 if(L<.25)return;const at=(l,y,f=0)=>o.clone().addScaledVector(u,l).setY(y).addScaledVector(n,f),strip=(y,h,d,color)=>{B.quad(at(0,y,d),u.clone().multiplyScalar(L),V(0,h,0),n,color,1.3);B.quad(at(0,y+h,0),u.clone().multiplyScalar(L),n.clone().multiplyScalar(d),UP,shade(color,1.1),1.3);B.quad(at(0,y,0),u.clone().multiplyScalar(L),n.clone().multiplyScalar(d),V(0,-1,0),shade(color,.7),1.3);},seed=Math.round(o.x*13+o.z*7+n.x*3+n.z*5+y0*11);
 if(P.tin){if(y0<.1){strip(.0,.12,.05,shade(P.trim,.8));if(full)strip(1.55,.09,.045,shade(P.trim,1));}
  if(full&&L>1.8)for(let k=0;k<Math.floor(L/3);k++){const q=hash(k,seed);if(q<.4)continue;const w=.5+.4*hash(k,seed+1),h=.4+.5*hash(k,seed+2),l=w+.1+(L-2*w-.2)*hash(k,seed+3),y=.5+h+(2.3-h*2)*hash(k,seed+4),r=(hash(k,seed+5)-.5)*.16,a=u.clone().multiplyScalar(Math.cos(r)).addScaledVector(UP,Math.sin(r)),b=UP.clone().multiplyScalar(Math.cos(r)).addScaledVector(u,-Math.sin(r)),c=at(l,y,.05),col=[0x6a6e6a,0x7a4a34,0x54625c,0x806a44][Math.floor(hash(k,seed+6)*4)];
   B.quad(c.clone().addScaledVector(a,-w/1).addScaledVector(b,-h),a.clone().multiplyScalar(w*2),b.clone().multiplyScalar(h*2),n,shade(col,1),.9);for(const s of [-1,1]){B.quad(c.clone().addScaledVector(a,-w).addScaledVector(b,s*h).addScaledVector(n,-.05),a.clone().multiplyScalar(w*2),n.clone().multiplyScalar(.05),b.clone().multiplyScalar(s),shade(col,.7),9);B.quad(c.clone().addScaledVector(b,-h).addScaledVector(a,s*w).addScaledVector(n,-.05),b.clone().multiplyScalar(h*2),n.clone().multiplyScalar(.05),a.clone().multiplyScalar(s),shade(col,.7),9);}
   for(const s of [-1,1])for(const t of [-1,1]){const p=c.clone().addScaledVector(a,s*(w-.07)).addScaledVector(b,t*(h-.07));patch(B,p.addScaledVector(n,.008),u,UP,n,.02,.02,0x9a948a,1,5,0);}}
  return;}
 if(y0<.1)strip(0,.15,.03,shade(P.trim,.85));if(full){strip(1.245,.075,.035,shade(P.trim,1.05));}if(y1>3&&y0<2.5)strip(3.06,.1,.05,shade(P.trim,.95));
 // plaster off the brick, water marks from the ceiling, cracks
 if(!full||L<1.5)return;for(let k=0;k<Math.max(1,Math.floor(L/2.6));k++){const q=hash(k+.5,seed),l0=(k+.2+.6*hash(k,seed+1))*L/Math.max(1,Math.floor(L/2.6));
  if(q>.48){const ru=.34+.5*hash(k,seed+2),rv=.3+.4*hash(k,seed+3),l=Math.max(ru+.06,Math.min(L-ru-.06,l0)),y=q>.74?1.4+rv+hash(k,seed+4)*(1.55-rv*2):.22+rv*.8+hash(k,seed+4)*.2;if(y+rv>3.02)continue;if(y<1.3&&y+rv>1.2)continue;
   const br=P.brick??0x7a4c3a;patch(B,at(l,y,.007),u,UP,n,ru,rv,shade(y<1.25?P.low||P.wall:P.wall,1.22),seed+k,9);patch(B,at(l,y,.012),u,UP,n,ru*.86,rv*.84,shade(br,.55),seed+k,9);
   for(let j=-6;j<=6;j++)for(let i=-5;i<=5;i++){const x=i*.215+(j%2?.107:0),yy=j*.092;if(!inside(x,yy,ru*.66,rv*.7)||hash(i+9,j+seed)>.93)continue;B.quad(at(l+x-.1,y+yy-.039,.022),u.clone().multiplyScalar(.2),V(0,.078,0),n,shade(br,.82+.34*hash(i,j*3+seed)),9);}
   if(y<1)for(let i=0;i<3;i++){const p=at(l+(hash(i,seed+k)-.5)*ru*1.6,.03,.12+.3*hash(i+4,seed+k));B.box(p.x,p.y,p.z,.13,.06,.08,i%2?shade(br,.9).getHex():shade(P.wall,1).getHex(),i*2.1+k,hash(i,3)*.4);}}
  else if(q>.2){for(let i=0;i<3+Math.floor(q*6);i++){const w=.05+.1*hash(i,seed+k),h=.35+1.1*hash(i+2,seed+k),l=Math.min(L-.12,l0+i*.17),c=new THREE.Color(shade(P.wall,.78)),a=at(l-w/2,3.05,.006),b=at(l+w/2,3.05,.006),d=at(l,3.05-h,.006);const f=b.clone().sub(a).cross(d.clone().sub(a)).dot(n)<0;f?B.tri(a,d,b,n,c):B.tri(a,b,d,n,c);}}
  else{let p=at(l0,2.9,.006);for(let i=0;i<5;i++){const e=p.clone().addScaledVector(u,(hash(i,seed+k)-.5)*.42).add(V(0,-.2-.18*hash(i+6,seed),0)),w=.022-.003*i,a=p.clone().addScaledVector(u,-w/2),b=p.clone().addScaledVector(u,w/2),c=new THREE.Color(shade(P.trim,.5));const f=b.clone().sub(a).cross(e.clone().sub(a)).dot(n)<0;f?B.tri(a,e,b,n,c):B.tri(a,b,e,n,c);p=e;}}}
}
/** Paint for one wall panel: a colour above the rail, a deeper one below. */
export function wallPaint(m,n,P,y0){if(P.tin){const l=m.x*Math.abs(n.z)+m.z*Math.abs(n.x),s=Math.floor(l/1.55+50),q=hash(s,n.x*3+n.z+2);return shade((P.sheet||[P.wall,P.wall,0x6d5a50,0x77705f])[Math.floor(q*4)],(Math.floor(l/.31+500)%2?.84:1.03)*(m.y<.7?.9:1));}
 const l=m.x*Math.abs(n.z)+m.z*Math.abs(n.x),t=.975+.05*hash(Math.floor(l/1.24)+.5,n.x*3+n.z);return n.y?shade(P.trim,.9):m.y<1.28&&y0<1?shade(P.low||shade(P.wall,.74),t*(m.y<.64?.9:1)):shade(P.wall,t);}
/** Tiled or poured floor of one room. */
export function floor(B,[x0,z0,x1,z1],P){const A=(x1-x0)*(z1-z0),holes=[];for(let i=0;i<Math.round(A/22);i++)holes.push([x0+.6+(x1-x0-1.2)*hash(i,x0+1),z0+.6+(z1-z0-1.2)*hash(i,z0+2),.35+.55*hash(i,x1)]);const sub=P.sub||0x4c463c;
 const gone=(m)=>holes.some((h,k)=>Math.hypot(m.x-h[0],(m.z-h[1])*1.2)<h[2]*(.75+.5*hash(Math.round(m.x*4)+k,Math.round(m.z*4))));
 B.quad(V(x0,0,z0),V(x1-x0,0,0),V(0,0,z1-z0),UP,(m,i,j)=>gone(m)?shade(sub,.9+.14*hash(i,j)):shade(P.floor[P.tile==='check'?(i+j)%2:P.tile==='slab'?(Math.floor(i/3)+Math.floor(j/3))%P.floor.length:hash(i,j)>.9?1:0],.965+.06*hash(i*3.1,j*1.7)),.5);
 // stains under everything, and tiles that came up
 for(let i=0;i<Math.round(A/9);i++){const r=.35+.75*hash(i,z1);patch(B,V(x0+r+(x1-x0-2*r)*hash(i,5.5+x0),.005+.0015*(i%4),z0+r+(z1-z0-2*r)*hash(i,6.5+z0)),V(1,0,0),V(0,0,1),UP,r,r*(.5+.5*hash(i,7)),shade(P.floor[0],.8+.07*(i%3)),i+x0,8,.45);}
 for(const [k,h] of holes.entries())for(let i=0;i<5;i++){const a=i*1.3+k,r=h[2]*(.8+.5*hash(i,k));B.box(h[0]+Math.cos(a)*r,.025,h[1]+Math.sin(a)*r,.2+.1*hash(i,k+2),.025,.16,shade(P.floor[i%P.floor.length],1.08).getHex(),a*2.3,(hash(i,k+5)-.5)*.35);}}
/** Bare earth as uneven facets. */
export function ground(B,x0,z0,x1,z1,step,cols,{y=0,seed=1}={}){const nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step)),P=(i,j)=>V(x0+(x1-x0)*i/nx+(i>0&&i<nx?(hash(i,j+seed)-.5)*step*.62:0),y,z0+(z1-z0)*j/nz+(j>0&&j<nz?(hash(j+.3,i+seed)-.5)*step*.62:0));
 const tone=(a,b,c)=>{const x=(a.x+b.x+c.x)/3,z=(a.z+b.z+c.z)/3,n=Math.sin(x*.42+1.3*Math.sin(z*.31+seed))+Math.sin(z*.53+Math.sin(x*.37));return shade(cols[n>.75?2%cols.length:n<-.7?1%cols.length:0],.93+.12*hash(Math.round(x*9),Math.round(z*9)));};
 for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);if(hash(i,j*2+seed)>.5){B.tri(a,c,b,UP,tone(a,b,c));B.tri(a,d,c,UP,tone(a,c,d));}else{B.tri(a,d,b,UP,tone(a,b,d));B.tri(b,d,c,UP,tone(b,c,d));}}}
