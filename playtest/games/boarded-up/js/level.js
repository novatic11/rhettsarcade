// The closed arcade: walls, props, baked light, collision and zombie pathfinding.
import * as THREE from '../vendor/three.min.js';
import {boards,plate,paint,PAINT} from './scrap.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const WALL_H=3.2,THICK=.3;
export const ROOMS={lobby:[-6,-5,6,5],floor:[-10,-23,10,-5],diner:[6,-5,18,7],shop:[10,-23,22,-5]};
const PAL={lobby:{wall:0x8f8570,trim:0x5a4632,floor:[0x6a5440,0x5b4836,0x74604a],ceil:0x5d574c},
 floor:{wall:0x6f7168,trim:0x4a4038,floor:[0x57554d,0x4b4a44,0x615d52],ceil:0x4c4a44},
 diner:{wall:0x7f8d80,trim:0x8a7a5c,floor:[0xa89d84,0x6b4a3c],ceil:0x5c6058},
 shop:{wall:0x7a6252,trim:0x54463a,floor:[0x66645e,0x5b5a55,0x6f6c63],ceil:0x4a4843},
 out:{wall:0x5a5650,trim:0x45423d,floor:[0x4a4842],ceil:0}};
/** Takes the life out of a color: less saturation, a little dust. */
export function grim(c,keep=.34){const l=c.r*.3+c.g*.59+c.b*.11;return c.setRGB((l+(c.r-l)*keep)*.95,(l+(c.g-l)*keep)*.9,(l+(c.b-l)*keep)*.8);}
export function roomAt(x,z){for(const k in ROOMS){const r=ROOMS[k];if(x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])return k;}return null;}

// Openings: p = centre along the wall, w = width.
const WALLS=[
 ['z',5,-6,6,[['w',-3],['w',3]]],['z',7,6,18,[['w',10],['w',15]]],
 ['z',-5,-10,22,[['d',0,2.4,'front'],['d',8,2,'kitchen'],['d',14,2.2,'yard']]],
 ['z',-23,-10,22,[['w',-5],['w',4],['w',16]]],
 ['x',-6,-5,5,[['w',0]]],['x',6,-5,7,[['d',0,2.4,'side']]],['x',-10,-23,-5,[['w',-14]]],
 ['x',18,-5,7,[['w',1]]],['x',10,-23,-5,[['d',-14,2.2,'service']]],['x',22,-23,-5,[['w',-13]]]];
const DOOR_INFO={front:{cost:750,rooms:['lobby','floor']},side:{cost:750,rooms:['lobby','diner']},kitchen:{cost:1000,rooms:['floor','diner']},yard:{cost:1250,rooms:['diner','shop']},service:{cost:1250,rooms:['floor','shop']}};
const SILL=.85,WTOP=2.15,DTOP=2.35,WW=1.7;

export const solids=[],windows=[],doors=[];
const solid=(x0,y0,z0,x1,y1,z1,extra={})=>{const s={x0:Math.min(x0,x1),y0,z0:Math.min(z0,z1),x1:Math.max(x0,x1),y1,z1:Math.max(z0,z1),...extra};solids.push(s);return s;};

// ---------- materials with baked light ----------
export const shared={uPow:{value:0},uFlick:{value:1}};
/** mode: 'static' two baked vertex lights, 'inst' per-instance light + tint, 'uni' one light per mesh. */
export function lit(mode,opts={}){
 const m=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:true,...opts});
 const bake={value:new THREE.Color(.3,.3,.35)},glow={value:new THREE.Color(0,0,0)};m.userData.bake=bake;m.userData.glow=glow;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uBake:bake,uGlow:glow,uPow:shared.uPow,uFlick:shared.uFlick});
  const decl={static:'attribute vec3 b0;attribute vec3 b1;uniform float uPow;uniform float uFlick;',inst:'attribute vec3 iBake;attribute vec3 iTint;attribute float cloth;',uni:'uniform vec3 uBake;'}[mode];
  const body={static:'vBake=mix(b0,b1,uPow)*uFlick;',
   inst:'vBake=iBake*(.75+.35*dot(transformedNormal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));vColor.rgb*=mix(vec3(1.),iTint,cloth);',
   uni:'vBake=uBake*(.75+.35*dot(transformedNormal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));'}[mode];
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBake;'+decl).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(mode==='static'?'':'')+body);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBake;uniform vec3 uGlow;').replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(vBake+uGlow);');
 };
 m.customProgramCacheKey=()=>'gs-'+mode;
 return m;
}

// ---------- geometry builder ----------
class Builder{
 constructor(raw=false){this.raw=raw;this.p=[];this.n=[];this.c=[];}
 tri(a,b,c,n,col){if(!this.raw)col=grim(col.clone());for(const v of [a,b,c]){this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.c.push(col.r,col.g,col.b);}}
 quad(o,u,v,n,color,step=1){
  const lu=u.length(),lv=v.length(),nu=Math.max(1,Math.round(lu/step)),nv=Math.max(1,Math.round(lv/step)),flip=u.clone().cross(v).dot(n)<0;
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){
   const P=(a,b)=>o.clone().addScaledVector(u,a/nu).addScaledVector(v,b/nv),a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1),col=typeof color==='function'?color(a.clone().add(c).multiplyScalar(.5),i,j):color;
   if(flip){this.tri(a,c,b,n,col);this.tri(a,d,c,n,col);}else{this.tri(a,b,c,n,col);this.tri(a,c,d,n,col);}
  }
 }
 geo(g,m,color){g=g.index?g.toNonIndexed():g;const p=g.attributes.position,a=V(),b=V(),c=V(),n=V(),col=new THREE.Color(color);
  for(let i=0;i<p.count;i+=3){a.fromBufferAttribute(p,i).applyMatrix4(m);b.fromBufferAttribute(p,i+1).applyMatrix4(m);c.fromBufferAttribute(p,i+2).applyMatrix4(m);n.copy(b).sub(a).cross(V().copy(c).sub(a)).normalize();this.tri(a,b,c,n,col);}}
 box(x,y,z,w,h,d,color,ry=0,rx=0,rz=0){this.geo(new THREE.BoxGeometry(w,h,d),new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1)),color);}
 cyl(x,y,z,r0,r1,h,color,seg=8,rx=0,rz=0,ry=0){this.geo(new THREE.CylinderGeometry(r1,r0,h,seg),new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),V(1,1,1)),color);}
 /** Side profile [[forward,up],…] extruded to a width, facing the angle ry. */
 prism(x,y,z,pts,width,color,ry=0){const s=new THREE.Shape(pts.map(p=>new THREE.Vector2(p[0],p[1]))),g=new THREE.ExtrudeGeometry(s,{depth:width,bevelEnabled:false});g.translate(0,0,-width/2);g.rotateY(-Math.PI/2);this.geo(g,new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z),color);}
 build(){const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));return g;}
}
export {Builder};

const hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);};
const shade=(hex,f)=>new THREE.Color(hex).multiplyScalar(f);

// ---------- lights that get baked ----------
const LIGHTS=[];
const lamp=(x,y,z,color,i,r,on=2)=>LIGHTS.push({x,y,z,c:new THREE.Color(color),i,r,on});// on: 0 before power, 1 after, 2 both
export const FIRES=[[-8.7,-7.2],[16.6,-3.6],[12.2,-10.8]];
function setupLights(){
 // before the power: one work lamp, oil-drum fires, and what the sky lets in
 lamp(0,2.75,0,0xffc98a,2,9);lamp(3.5,2,-3,0xffb877,.6,4.5);
 for(const [x,z] of FIRES)lamp(x,1.5,z,0xff8a3c,3.1,8.5);
 for(const h of HOLES)lamp(h[0],3.0,h[1],0xa9b6b8,2.5,7.5);
 lamp(0,2.6,-20.3,0xffc98a,1.3,5.5);lamp(20.6,2.5,-18,0xffb060,1.5,7);
 // after: a few tired tubes
 lamp(-5,2.9,-13.4,0xd8dcc2,2.3,9.5,1);lamp(5,2.9,-14,0xd8dcc2,2.1,9,1);lamp(3,2.9,-20,0xd8dcc2,1.5,7.5,1);
 lamp(10,2.9,1,0xe2dcb8,2.3,9,1);lamp(12,2.3,-4,0xffb877,.8,4,1);
 lamp(18,2.9,-15,0xd8dcc2,2.4,9.5,1);lamp(20.4,1.9,-7.2,0xc8b48a,1.9,6,1);
 for(const w of windows)lamp(w.x+w.nx*-1.2,2.3,w.z+w.nz*-1.2,0x93a4ae,1.5,6.5);
}
const HOLES=[[-3.4,-12.4,1.5],[6.6,-19,1.2],[15.4,4,1.4],[15.6,-19.6,1.3],[-4,2.6,.8]];
function segBlocked(ax,ay,az,bx,by,bz){
 for(const s of solids){if(!s.wall)continue;let t0=0,t1=1;const d=[bx-ax,by-ay,bz-az],o=[ax,ay,az],lo=[s.x0,s.y0,s.z0],hi=[s.x1,s.y1,s.z1];let ok=true;
  for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-6){if(o[i]<lo[i]||o[i]>hi[i]){ok=false;break;}}else{let a=(lo[i]-o[i])/d[i],b=(hi[i]-o[i])/d[i];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1){ok=false;break;}}}
  if(ok&&t1>.001&&t0<.999)return true;}
 return false;
}
function lightAt(x,y,z,nx,ny,nz,state,out){
 const amb=nx===null?1:.8+.2*ny;let r=.24*amb,g=.22*amb,b=.36*amb;
 for(const l of LIGHTS){if(l.on!==2&&l.on!==state)continue;const dx=l.x-x,dy=l.y-y,dz=l.z-z,d=Math.hypot(dx,dy,dz);if(d>l.r)continue;
  let k=.7;if(nx!==null){k=(nx*dx+ny*dy+nz*dz)/(d||1)*.75+.25;if(k<=0)continue;}
  const f=1-(d/l.r)**2,e=l.i*k*f*f/(1+d*d*.13);if(e<.004||segBlocked(x+(nx||0)*.06,y+(ny||0)*.06,z+(nz||0)*.06,l.x,l.y,l.z))continue;
  r+=l.c.r*e;g+=l.c.g*e;b+=l.c.b*e;}
 out[0]=r;out[1]=g;out[2]=b;return out;
}
function bake(g){
 const p=g.attributes.position,n=g.attributes.normal,cache=new Map(),t=[0,0,0];
 for(const state of [0,1]){const arr=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),key=state+'|'+Math.round(x*50)+','+Math.round(y*50)+','+Math.round(z*50)+','+Math.round(nx*9)+','+Math.round(ny*9)+','+Math.round(nz*9);
   let v=cache.get(key);if(!v){lightAt(x,y,z,nx,ny,nz,state,t);const ao=.72+.28*Math.min(1,Math.min(y+.15,Math.abs(WALL_H-y)+.25)/.9);v=[t[0]*ao,t[1]*ao,t[2]*ao];cache.set(key,v);}
   arr.set(v,i*3);}
  g.setAttribute('b'+state,new THREE.BufferAttribute(arr,3));}
 return g;
}
// Light for moving things, sampled from a 1 m grid.
const LX=-18,LZ=-31,LW=48,LD=46,lightGrid=[new Float32Array(LW*LD*3),new Float32Array(LW*LD*3)];
function bakeGrid(){const t=[0,0,0];for(const s of [0,1])for(let j=0;j<LD;j++)for(let i=0;i<LW;i++){lightAt(LX+i,1.3,LZ+j,null,0,0,s,t);lightGrid[s].set(t,(j*LW+i)*3);}}
export function sampleLight(x,z,out){
 const fx=Math.max(0,Math.min(LW-1.01,x-LX)),fz=Math.max(0,Math.min(LD-1.01,z-LZ)),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,pw=shared.uPow.value,r=[0,0,0];
 for(const [a,b,w] of [[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){const k=((j+b)*LW+i+a)*3;for(let c=0;c<3;c++)r[c]+=w*(lightGrid[0][k+c]*(1-pw)+lightGrid[1][k+c]*pw);}
 const f=shared.uFlick.value;return out.setRGB(r[0]*f,r[1]*f,r[2]*f);
}

// ---------- signs ----------
const signs=[],all=[];
/** Real boards: two centimetres thick, with edges taken from the darkest strip of the picture. */
function signSlab(w,h){const d=.022,g=new THREE.BoxGeometry(w,h,d).translate(0,0,d/2),n=g.attributes.normal,u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)if(n.getZ(i)<.5)u.setXY(i,p.getX(i)/w+.5,.012);return g;}
const loc=new THREE.Vector3();
/** Hit, bought from or brushed past, a sign swings on its nail. */
export function kickSign(at,force=1,reach=1.7){let best=null,d=reach;for(const m of all){if(!m.parent)continue;const l=m.getWorldPosition(loc).distanceTo(at);if(l<d){d=l;best=m;}}if(best)best.userData.v+=force*(Math.random()<.5?-1:1)*2.4/Math.max(.5,best.userData.w);return best;}
export function brushSign(at,speed){for(const m of all){if(!m.parent||m.userData.quiet>0)continue;m.worldToLocal(loc.copy(at));const s=m.userData;if(Math.abs(loc.x)<s.w/2+.05&&Math.abs(loc.y)<s.h/2+.05&&Math.abs(loc.z)<.09){s.v+=Math.min(5,speed*1.4)*(loc.x<0?-1:1)/Math.max(.6,s.w);s.quiet=.3;return m;}}return null;}
export function swingSigns(dt){for(const m of all){const s=m.userData;s.quiet-=dt;if(!s.r&&!s.v)continue;s.v+=(-s.r*130-s.v*5)*dt;s.r+=s.v*dt;if(Math.abs(s.r)+Math.abs(s.v)*.05<.0006)s.r=s.v=0;m.rotation.z=s.r;}}
/** Painted boards or sheet metal, nailed up by whoever was here before. */
export function sign(lines,{w=.7,h=.35,px=512,metal=false,raw=false}={}){
 const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);const x=c.getContext('2d'),seed=lines[0].t.length+Math.round(w*10);
 if(metal)plate(x,0,0,c.width,c.height,{seed});else boards(x,c.width,c.height,{seed,count:Math.max(1,Math.min(6,Math.round(h/w*5))),ragged:0});
 const total=lines.reduce((a,l)=>a+(l.s||1)*1.25,0);let y=c.height*.07;
 for(const l of lines){const band=c.height*.86*(l.s||1)*1.25/total;paint(x,l.t,c.width/2,y+band/2,band*.8,l.c||PAINT.bone,{max:c.width*.84});y+=band;}
 const tex=new THREE.CanvasTexture(c);tex.colorSpace=THREE.SRGBColorSpace;tex.anisotropy=4;
 const m=new THREE.Mesh(signSlab(w,h),new THREE.MeshBasicMaterial({map:tex,transparent:metal,alphaTest:metal?.3:0}));m.userData={w,h,r:0,v:0,quiet:0};all.push(m);if(!raw)signs.push(m);return m;
}
const sp=V(),sc=new THREE.Color();
export function lightSigns(){for(const m of signs){m.getWorldPosition(sp);const n=V(0,0,.4).applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion()));sampleLight(sp.x+n.x,sp.z+n.z,sc);const k=Math.min(1,(sc.r+sc.g+sc.b)/3*1.25+.3);m.material.color.setRGB(k,k*.97,k*.92);}}

function rubble(B,x,z,r,n){for(let i=0;i<n;i++){const a=hash(i,x)*6.283,d=Math.sqrt(hash(i,z))*r,s=.04+hash(i,x+z)*.13*(1.25-d/r),c=[0x7a7468,0x5f5a50,0x6b4a38,0x8a8272,0x4a4038][i%5];if(i%4===0)B.box(x+Math.cos(a)*d,s*.35,z+Math.sin(a)*d,.5*hash(i,7)+.25,.04,.09,0x5d4632,a*2,.12,.1);else B.geo(new THREE.IcosahedronGeometry(s),new THREE.Matrix4().makeRotationY(a).scale(V(1.3,.75,1)).setPosition(x+Math.cos(a)*d,s*.4,z+Math.sin(a)*d),c);}}
// oil-drum fires
const flames=[];
function buildFires(scene){const g=new THREE.ConeGeometry(.13,.5,5);g.translate(0,.2,0);for(const [x,z] of FIRES)for(let i=0;i<5;i++){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:[0xff9a3c,0xd9541e,0xffc55a,0xb8401a,0xff8426][i]}));m.position.set(x+Math.cos(i*1.26)*.12*(i?1:0),.84,z+Math.sin(i*1.26)*.12*(i?1:0));m.userData.p=i*1.7+x;scene.add(m);flames.push(m);}}
export function updateFires(t){for(const m of flames){const a=Math.sin(t*9+m.userData.p*3)*.5+Math.sin(t*14.3+m.userData.p)*.5;m.scale.set(1+a*.15,.8+a*.38,1-a*.15);m.rotation.set(a*.16,t*1.5+m.userData.p,Math.sin(t*7+m.userData.p)*.16);}}

export const spots={start:V(1,0,2.6),lever:V(21.75,1.45,-18),claw:V(0,0,-22.3),overclock:V(20.6,0,-6.1),perks:{ox:[11,-4.55,Math.PI*2],fizz:[9.5,-9,-Math.PI/2],pop:[12,-22.5,0],wind:[-5.5,3.4,Math.PI/2]},
 walls:[{id:'carbine',x:-3.6,z:-4.82,ry:0},{id:'shotgun',x:5.82,z:3.5,ry:-Math.PI/2},{id:'smg',x:-9.82,z:-19.5,ry:Math.PI/2},{id:'ar',x:17.82,z:-2.8,ry:-Math.PI/2},{id:'axe',x:20.1,z:-22.8,ry:0,melee:true}],poster:V(3,1.75,-4.83)};
export const glowers=[];// basic-material groups that light up with the power

export function buildLevel(scene){
 const B=new Builder(),glowOff=new Builder(true),glowOn=new Builder(true),always=new Builder(true),col=h=>new THREE.Color(h);
 // walls
 for(const [axis,c,a,b,ops] of WALLS){
  const box=(s,e,y0,y1,o)=>axis==='z'?solid(s,y0,c-THICK/2,e,y1,c+THICK/2,{wall:true,...o}):solid(c-THICK/2,y0,s,c+THICK/2,y1,e,{wall:true,...o});
  let at=a-THICK/2;const end=b+THICK/2;
  for(const [kind,p,w=WW,id] of [...ops].sort((m,n)=>m[1]-n[1])){
   box(at,p-w/2,0,WALL_H);at=p+w/2;
   if(kind==='w'){box(p-w/2,at,0,SILL);box(p-w/2,at,WTOP,WALL_H);
    const x=axis==='z'?p:c,z=axis==='z'?c:p,test=axis==='z'?roomAt(x,z+.6):roomAt(x+.6,z),s=test?1:-1,nx=axis==='x'?s:0,nz=axis==='z'?s:0;
    windows.push({i:windows.length,x,z,nx,nz,tx:-nz,tz:nx,room:roomAt(x+nx*.6,z+nz*.6),planks:5,meshes:[]});
   }else{box(p-w/2,at,DTOP,WALL_H);
    const x=axis==='z'?p:c,z=axis==='z'?c:p,d={id,x,z,w,axis,open:false,lift:0,...DOOR_INFO[id]};
    d.solid=axis==='z'?solid(p-w/2,0,c-.1,at,DTOP,c+.1,{door:id}):solid(c-.1,0,p-w/2,c+.1,DTOP,at,{door:id});doors.push(d);}
  }
  box(at,end,0,WALL_H);
 }
 const faces=s=>[[V(s.x0,s.y0,s.z1),V(s.x1-s.x0,0,0),V(0,s.y1-s.y0,0),V(0,0,1)],[V(s.x0,s.y0,s.z0),V(s.x1-s.x0,0,0),V(0,s.y1-s.y0,0),V(0,0,-1)],[V(s.x1,s.y0,s.z0),V(0,0,s.z1-s.z0),V(0,s.y1-s.y0,0),V(1,0,0)],[V(s.x0,s.y0,s.z0),V(0,0,s.z1-s.z0),V(0,s.y1-s.y0,0),V(-1,0,0)],[V(s.x0,s.y1,s.z0),V(s.x1-s.x0,0,0),V(0,0,s.z1-s.z0),V(0,1,0)],[V(s.x0,s.y0,s.z0),V(s.x1-s.x0,0,0),V(0,0,s.z1-s.z0),V(0,-1,0)]];
 for(const s of solids.filter(s=>s.wall))for(const [o,u,v,n] of faces(s)){
  if(n.y>0&&s.y1>=WALL_H||n.y<0&&s.y0===0)continue;
  B.quad(o,u,v,n,(m)=>{const r=roomAt(m.x+n.x*.25,m.z+n.z*.25)||'out',P=PAL[r],q=hash(Math.round(m.x*3+n.x),Math.round(m.z*3+m.y*7)),base=m.y<.28||n.y!==0,hole=hash(Math.floor(m.x/1.9+n.x)+7,Math.floor(m.z/1.9+n.z)*3+Math.floor(m.y/1.5));return shade(base?P.trim:hole>.8&&q>.35?0x6e4c3c:hole<.16&&m.y<1.3&&q>.3?0x5c6450:P.wall,(base?.75:1)*(.9+.14*q)*(hole>.8?.85:1));},.62);
 }
 // floors and ceilings
 for(const k in ROOMS){const [x0,z0,x1,z1]=ROOMS[k],P=PAL[k],conf=[0x9a5a48,0x6a8488,0xffc53d,0x6a6a74];
  B.quad(V(x0,0,z0),V(x1-x0,0,0),V(0,0,z1-z0),V(0,1,0),(m,i,j)=>{
   const q=hash(i*3.1+x0,j*1.7),dirt=.7+.4*hash(Math.floor(i/2),Math.floor(j/2)+x0);if(q>.97)return shade(0x38342d,1);if(q>.92)return shade(0x515a40,dirt);
   if(k==='diner')return shade(q>.83?0x5a5246:P.floor[(i+j)%2],dirt);
   if(k==='lobby')return shade(P.floor[(j+Math.floor(hash(Math.floor(i/3),j)*3))%3],dirt*(.85+.2*hash(i>>1,j)));
   if(k==='floor'&&q<.05)return shade([0x8a4a3a,0x4a6a68,0x8a7038][(i+j)%3],.75);
   return shade(P.floor[Math.floor(hash(i,j)*P.floor.length)],dirt);},k==='lobby'?.4:.5);
  B.quad(V(x0,WALL_H,z0),V(x1-x0,0,0),V(0,0,z1-z0),V(0,-1,0),(m,i,j)=>shade(P.ceil,.85+.25*hash(i,j)),1);
  if(k==='shop'||k==='floor')for(let z=z0+2;z<z1;z+=3)B.box((x0+x1)/2,WALL_H-.12,z,x1-x0-.3,.2,.16,0x3f3a33);
 }
 B.quad(V(-30,-.02,-43),V(72,0,0),V(0,0,70),V(0,1,0),(m,i,j)=>shade(0x56524a,.55+.5*hash(i,j)),2);
 props(B,glowOn,glowOff,always);
 setupLights();
 const mesh=new THREE.Mesh(bake(B.build()),lit('static'));mesh.matrixAutoUpdate=false;scene.add(mesh);bakeGrid();
 const gOn=new THREE.Mesh(glowOn.build(),new THREE.MeshBasicMaterial({vertexColors:true})),gOff=new THREE.Mesh(glowOff.build(),new THREE.MeshBasicMaterial({vertexColors:true})),gF=buildFires(scene),gA=new THREE.Mesh(always.build(),new THREE.MeshBasicMaterial({vertexColors:true}));
 scene.add(gOn,gOff,gA);glowers.push(gOn.material);
 outside(scene);
 // planks and shutters
 const pg=new THREE.BoxGeometry(WW+.24,.19,.05).toNonIndexed(),pc=new Float32Array(pg.attributes.position.count*3);for(let i=0;i<pc.length;i+=3){const f=.85+.25*hash(Math.floor(i/18),3);pc[i]=.72*f;pc[i+1]=.36*f;pc[i+2]=.13*f;}pg.setAttribute('color',new THREE.BufferAttribute(pc,3));
 for(const w of windows){const light=new THREE.Color();sampleLight(w.x+w.nx,w.z+w.nz,light);const mat=lit('uni');mat.userData.bake.value.copy(light);w.mat=mat;w.ry=Math.atan2(w.nx,w.nz);
  for(let i=0;i<5;i++){const m=new THREE.Mesh(pg,mat);m.position.set(w.x+w.nx*(.17+.01*(i%2)),SILL+.14+i*.255,w.z+w.nz*(.17+.01*(i%2)));m.rotation.set(0,w.ry,[.05,-.07,.1,-.05,.08][i],'YXZ');m.userData.home=m.position.clone();scene.add(m);w.meshes.push(m);}
  w.pile=V(w.x+w.tx*1.35+w.nx*.35,1.02,w.z+w.tz*1.35+w.nz*.35);}
 for(const d of doors){const b=new Builder(),n=9;for(const [px,py,pw,pr] of [[-.4,1.75,1.1,.12],[.35,.5,.9,-.16]])for(const q of [-.08,.08])b.box(px,py,q,pw,.17,.03,0x8a6a48,0,0,pr);for(let i=0;i<n;i++)b.box(0,DTOP*(i+.5)/n,0,d.w,DTOP/n*.86,i%2?.08:.11,i%3?0x8a6450:0x7a7468);b.box(0,1.02,0,.5,.07,.3,0xb8a070);
  const mat=lit('uni');d.mesh=new THREE.Mesh(b.build(),mat);d.mesh.position.set(d.x,0,d.z);d.mesh.rotation.y=d.axis==='z'?0:Math.PI/2;d.mat=mat;scene.add(d.mesh);
  d.signs=[1,-1].map(s=>{const g=sign([{t:'LIFT SHUTTER',s:.8},{t:String(d.cost),s:1.3,c:PAINT.old}],{w:.8,h:.4});g.position.set(d.x+(d.axis==='x'?s*.09:0),1.62,d.z+(d.axis==='z'?s*.09:0));g.rotation.y=d.axis==='z'?(s>0?0:Math.PI):s*Math.PI/2;scene.add(g);return g;});}
 rebuildGrid();
}
export function setPowerGlow(v){for(const m of glowers)m.color.setScalar(.07+1.05*v);}

function props(B,on,off,always){
 const block=(x,z,w,d,h)=>solid(x-w/2,0,z-d/2,x+w/2,h,z+d/2,{prop:true});
 // lights that still hang there; most are dead
 B.cyl(.0,3.02,0,.02,.02,.4,0x2a2622,4);B.cyl(0,2.82,0,.26,.1,.18,0x4a4036,7);always.geo(new THREE.IcosahedronGeometry(.07),new THREE.Matrix4().setPosition(0,2.72,0),0xffdca0);
 always.geo(new THREE.IcosahedronGeometry(.05),new THREE.Matrix4().setPosition(0,2.55,-20.9),0xffdca0);B.cyl(0,2.9,-20.9,.012,.012,.62,0x2a2622,4);
 const tubes=[[-5,-13.4,1,0],[5,-14,1,0],[3,-20,1,0],[10,1,1,0],[18,-15,1,0],[-6,-19.5,0,.22],[1,-8.6,0,-.15],[15,2,0,.3],[13,-18,0,0],[17,-8.5,0,-.25]];
 for(const [x,z,live,tip] of tubes){B.box(x,3.0-Math.abs(tip)*.9,z,1.5,.07,.22,0x6a655a,0,0,tip);(live?on:B).box(x,2.95-Math.abs(tip)*.9,z,1.34,.05,.07,live?0xe6e6cc:0x3c3a35,0,0,tip);if(tip)B.cyl(x-.6*Math.sign(tip),3.05,z,.008,.008,.35,0x2a2622,4);}
 // holes in the roof, with the sky and what fell through
 for(const [x,z,r] of HOLES){const s=new THREE.Shape();for(let i=0;i<9;i++){const a=i/9*6.283,q=r*(.62+.5*hash(i,x));s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}const m=new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(x,WALL_H-.012,z);always.geo(new THREE.ShapeGeometry(s),m,0x5d6668);
  for(let i=0;i<9;i++){const a=i*.7+x,q=r*(.9+.25*hash(i,z));B.box(x+Math.cos(a)*q,WALL_H-.1-hash(i,4)*.25,z+Math.sin(a)*q,.07,.35+hash(i,3)*.5,.05,i%3?0x5a4632:0x6b4a38,a,hash(i,1)-.5,hash(i,2)-.5);}
  rubble(B,x,z,r*.95,26);}
 rubble(B,-9,-10.5,.9,16);rubble(B,1.8,-17.4,.8,14);rubble(B,9.2,-3.6,.8,12);rubble(B,20.6,-10.5,.9,16);rubble(B,-1.2,4,.9,10);rubble(B,13.2,-6.4,.8,12);rubble(B,5,1.9,.5,8);
 // dead roots on the walls and papers on the floor
 for(const [x,z,ax] of [[-9.83,-9.2,1],[-9.83,-21.3,1],[21.83,-20.8,1],[17.83,5.4,1],[-5.83,-4.3,1],[3.2,-22.83,0],[17.8,-5.17,0]])for(let i=0;i<7;i++){const o=(i-3)*.17,L=.7+hash(i,x)*1.9;B.box(x+(ax?0:o),WALL_H-L/2,z+(ax?o:0),.035,L,.035,i%2?0x3f4430:0x4b3a2a,0,(hash(i,z)-.5)*.2,(hash(i,x+z)-.5)*.2);if(i%2)B.box(x+(ax?0:o),WALL_H-L*.8,z+(ax?o:0),.13,.1,.06,0x555a3c,i);}
 for(let i=0;i<70;i++){const x=-9.5+hash(i,11)*31,z=-22.5+hash(i,12)*29;if(roomAt(x,z))B.box(x,.008,z,.2,.006,.28,[0x9a917c,0x7c7462,0x5f594d][i%3],hash(i,13)*6);}
 // barricade scraps against dead corners
 for(const [x,z,r] of [[-9.4,-5.9,.5],[21.3,-5.9,-.5],[17.2,6.2,2.2],[5.4,4.5,2.3]])for(let i=0;i<4;i++)B.box(x+(i-1.5)*.13,.8,z,.14,1.5+hash(i,x)*.5,.04,i%2?0x6b5138:0x574432,r,.18,(hash(i,z)-.5)*.5);
 // lobby
 B.box(3.4,.52,-3.1,2.5,1.04,.7,0x6e4a38);B.box(3.4,1.07,-3.1,2.7,.08,.85,0xf2b46b);B.box(2.6,1.25,-3.1,.42,.3,.34,0x3a3a36,.2);B.box(2.63,1.28,-2.92,.3,.17,.02,0x1a1a16,.2);block(3.4,-3.1,2.6,.8,1.1);
 for(let i=0;i<4;i++)B.box(3.9+i*.16,1.17,-3.05,.13,.13,.13,[0x9a5a48,0x6a8488,0xffc53d,0x6a6a74][i],i);
 B.box(-4.9,.42,-3.4,.7,.12,2,0x94443a);B.box(-5.25,.75,-3.4,.12,.65,2,0x94443a);B.box(-4.9,.18,-3.4,.55,.36,1.8,0x3a342c);block(-4.95,-3.4,.8,2,.9);
 for(const [x,z] of [[-5.3,-1.9],[5.3,-4.3],[-5.3,4.4]]){B.cyl(x,.25,z,.22,.3,.5,0x8a5a40,7);for(let i=0;i<7;i++)B.box(x+Math.cos(i*.9)*.2,.85+.1*(i%3),z+Math.sin(i*.9)*.2,.1,.75,.03,i%2?0x6a6a44:0x55553a,i*.9,.35);block(x,z,.55,.55,.9);}
 // arcade cabinets
 const shape=[[-.4,0],[.36,0],[.36,.82],[.5,.92],[.5,1],[.2,1.1],[.06,1.58],[.34,1.68],[.34,1.95],[-.4,1.95]],cols=[0x9a4a44,0x4a7078,0x9a7a3a,0x5e5870,0x58704e,0x8a5038];let n=0;
 const cab=(x,z,ry)=>{const c=cols[n++%6],c2=cols[(n+2)%6],f=(a,s)=>[x+Math.sin(ry)*a+Math.cos(ry)*s,z+Math.cos(ry)*a-Math.sin(ry)*s];
  B.prism(x,0,z,shape,.62,0x3a342c,ry);for(const s of [-.33,.33]){const [px,pz]=f(0,s);B.prism(px,0,pz,shape.map(p=>[p[0]*1.05,p[1]*1.01]),.05,c,ry);}
  let [px,pz]=f(.145,0);B.box(px,1.34,pz,.5,.42,.02,0x15140f,ry,-.28);for(let i=0;i<4;i++){const [qx,qz]=f(.158,(hash(n,i)-.5)*.3);B.box(qx,1.28+hash(i,n)*.16,qz,.008,.2+.12*hash(n,i+5),.008,0x8d8f86,ry,-.28,(hash(i,n+2)-.5)*2.6);}[px,pz]=f(.35,0);B.box(px,1.815,pz,.56,.2,.02,n%3?0x4f4a3e:c,ry,0,n%4===0?.16:0);
  
  [px,pz]=f(.36,-.14);B.cyl(px,1.1,pz,.012,.012,.12,0xdddddd,5);B.geo(new THREE.IcosahedronGeometry(.035),new THREE.Matrix4().setPosition(px,1.17,pz),0xff3b4e);
  for(let i=0;i<3;i++){[px,pz]=f(.37-i*.03,.05+i*.08);B.cyl(px,1.06+i*.012,pz,.025,.025,.03,cols[(n+i)%6],6);}
  block(x,z,Math.abs(Math.cos(ry))*.7+Math.abs(Math.sin(ry))*.95,Math.abs(Math.sin(ry))*.7+Math.abs(Math.cos(ry))*.95,1.95);};
 for(const z of [-9,-9.8,-10.6,-16.4,-17.2,-18]){cab(-4.7,z,Math.PI/2);cab(-5.6,z,-Math.PI/2);}
 for(const z of [-10.6,-11.4,-16.6,-17.4]){cab(4.4,z,-Math.PI/2);cab(5.3,z,Math.PI/2);}
 for(const x of [-8.5,-7.7])cab(x,-5.65,Math.PI);
 // air hockey
 B.box(0,.5,-12.6,1.3,.5,2.5,0x4a4c48);B.box(0,.78,-12.6,1.44,.1,2.64,0x9a5a48);B.box(0,.835,-12.6,1.2,.02,2.4,0xe9f4ff);B.box(-.45,.15,-11.6,.16,.3,.16,0x332f2a);B.box(.45,.15,-11.6,.16,.3,.16,0x332f2a);B.box(-.45,.15,-13.6,.16,.3,.16,0x332f2a);B.box(.45,.15,-13.6,.16,.3,.16,0x332f2a);block(0,-12.6,1.44,2.64,.85);
 // skee ball
 for(const x of [7.1,8.4]){B.box(x,.35,-20.3,1,.7,3.2,0x7c4f3d);B.box(x,.72,-20,.86,.05,2.6,0xf2b46b);B.box(x,1.25,-22.1,1,1.3,.7,0x6a6a74);for(const [y,r] of [[1.1,.13],[1.4,.1],[1.65,.07]])B.cyl(x,y,-21.74,r,r,.02,0xffc53d,8,Math.PI/2);block(x,-20.6,1.05,3.7,1.9);}
 for(const [x,z] of FIRES){B.cyl(x,.42,z,.28,.28,.84,0x7a4a30,9);for(const y of [.22,.5,.8])B.cyl(x,y,z,.295,.295,.035,0x5a3626,9);B.cyl(x,.85,z,.24,.24,.02,0x1c1713,9);block(x,z,.56,.56,.9);}
 // diner
 B.box(13,.5,.7,5,1,.6,0x94443a);B.box(13,1.03,.7,5.2,.07,.8,0xfff0d6);for(let i=0;i<9;i++)B.box(10.7+i*.57,.5,.39,.08,.9,.03,0xfff0d6);block(13,.7,5.1,.75,1.07);
 for(let i=0;i<5;i++){const x=11+i;B.cyl(x,.35,-.25,.05,.05,.7,0xcfd6e0,6);B.cyl(x,.74,-.25,.2,.2,.1,0x94443a,8);block(x,-.25,.34,.34,.8);}
 for(const [x,z] of [[8,4.4],[16.3,4.6]]){B.cyl(x,.37,z,.07,.07,.74,0xcfd6e0,6);B.cyl(x,.76,z,.5,.5,.06,0xfff0d6,8);for(const s of [-1,1]){B.box(x+s*.85,.25,z,.45,.5,1,0x80443a);B.box(x+s*1.1,.65,z,.12,.9,1,0x94443a);}block(x,z,1.05,1.05,.8);block(x-.92,z,.55,1,.9);block(x+.92,z,.55,1,.9);}
 B.box(17.3,.75,5.9,.9,1.5,.6,0xf2b46b,-.7);B.cyl(17.1,1.2,5.7,.3,.3,.06,0x6a8488,8,Math.PI/2,0,-.75);block(17.3,5.9,.9,.9,1.5);
 // workshop
 B.box(20.1,.85,-22.45,2.6,.1,.8,0xa9744f);for(const x of [18.95,21.25])for(const z of [-22.75,-22.15])B.box(x,.4,z,.1,.8,.1,0x7c4f3d);B.box(19.3,1,-22.4,.4,.22,.3,0x94443a,.3);B.box(21,.97,-22.4,.3,.14,.4,0x37a0c8,-.2);block(20.1,-22.45,2.6,.8,.95);
 for(const [x,z,r,c] of [[15.2,-14.5,.4,0x9a5a48],[16.9,-13.6,-.5,0x6a8488]]){B.box(x,.22,z,1.2,.3,1.8,0x38342e,r);B.box(x,.5,z,1.1,.36,1.6,c,r);B.box(x,.8,z-.1,.8,.3,.3,0xfff0d6,r);B.cyl(x,1.5,z+.5,.03,.02,1.7,0xcfd6e0,5);block(x,z,1.6,1.8,.75);}
 for(const [x,z,w,d,h,c] of [[10.8,-8,.7,1.8,1.9,0x59616c],[10.8,-19.8,.7,1.8,1.9,0x59616c]]){for(let y=.1;y<h;y+=.58)B.box(x,y,z,w,.05,d,c);for(const a of [-1,1])for(const b of [-1,1])B.box(x+a*w*.46,h/2,z+b*d*.47,.05,h,.05,0xe0a33a);for(let i=0;i<7;i++)B.box(x+(hash(i,z)-.5)*.2,.27+.58*(i%3),z-.7+i*.22,.3,.28,.19,[0xa9744f,0x94443a,0x37a0c8,0xe0a33a][i%4],hash(i,2)*.4);block(x,z,w,d,h);}
 B.box(17.4,.3,-20,1.1,.6,1.1,0xa9744f,.2);B.box(17.3,.85,-20,.9,.5,.9,0xbd8660,-.15);block(17.4,-20,1.2,1.2,1.1);
 B.box(21.84,1.45,-18,.1,.9,.6,0xe0a33a);B.box(21.8,1.45,-18,.1,.7,.14,0x38342e);always.box(21.77,2.05,-18,.05,.1,.1,0xc8452c);
 // claw machine shell
 const c=spots.claw;B.box(c.x,.42,c.z,1.5,.84,1,0x9a5a48);B.box(c.x,2.05,c.z,1.5,.3,1,0x9a5a48);for(const a of [-.71,.71])for(const b of [-.46,.46])B.box(c.x+a,1.37,c.z+b,.07,1.1,.07,0xffc53d);B.box(c.x,1.37,c.z-.46,1.4,1.1,.04,0x4a4c48);B.box(c.x+.45,.5,c.z+.5,.44,.4,.03,0x1b1814);B.box(c.x,2.05,c.z+.51,1.3,.2,.02,0x8a7038);
 for(let i=0;i<16;i++)B.geo(new THREE.IcosahedronGeometry(.12),new THREE.Matrix4().setPosition(c.x+(hash(i,1)-.5)*1.2,.92+.06*hash(i,4),c.z+(hash(i,2)-.5)*.75),[0x9a5a48,0x6a8488,0xffc53d,0x6a6a74,0x3dff9a][i%5]);block(c.x,c.z,1.5,1,2.2);
 // overclock cabinet
 const o=spots.overclock;B.box(o.x,.5,o.z+.35,1.3,1,.9,0x4a4c48);B.box(o.x,1.55,o.z+.6,1.3,1.2,.4,0x38342e);B.box(o.x,1.65,o.z+.39,1,.7,.02,0x1c1a16);for(let i=0;i<5;i++)on.box(o.x-.36+i*.18,1.5+.12*(i%2),o.z+.375,.05,.24,.02,i%2?0xc98a3a:0xa8492a);B.box(o.x,1.02,o.z+.1,.9,.03,.3,0x8a8478);for(let i=0;i<4;i++)B.cyl(o.x-.5+i*.33,1.98+.1*(i%2),o.z+.6,.03,.03,.8,0x7a4a30,6,0,1.2);B.box(o.x-.6,1.1,o.z+.1,.06,.2,.4,0xffc53d);B.box(o.x+.6,1.1,o.z+.1,.06,.2,.4,0xffc53d);block(o.x,o.z+.35,1.3,.9,2.1);
 // soda machines
 const sc={ox:0xa8382c,fizz:0x5f8a4e,pop:0xb08a34,wind:0x4f7f96};
 for(const k in spots.perks){const [x,z,ry]=spots.perks[k],g=k==='wind'?always:on,f=(a,s)=>[x+Math.sin(ry)*a+Math.cos(ry)*s,z+Math.cos(ry)*a-Math.sin(ry)*s];
  B.box(x,.98,z,.9,1.96,.7,shade(sc[k],.75).getHex(),ry);let [px,pz]=f(.355,-.1);B.box(px,1.25,pz,.6,1.1,.02,0x1b1814,ry);B.box(...[f(.37,-.1)[0],1.25,f(.37,-.1)[1]],.5,1,.02,shade(sc[k],.5).getHex(),ry);g.box(...[f(.385,.27)[0],1.55,f(.385,.27)[1]],.05,.05,.02,0xd8b070,ry);for(let i=0;i<5;i++){const [qx,qz]=f(.36,(hash(i,x)-.5)*.8);B.box(qx,.3+hash(i,z)*1.5,qz,.1+.12*hash(i,3),.08+.14*hash(i,5),.012,0x6b3f28,ry,0,hash(i,9));}[px,pz]=f(.38,-.1);B.cyl(px,1.2,pz,.14,.14,.02,0xffffff,8,Math.PI/2,0,ry);[px,pz]=f(.36,0);B.box(px,.45,pz,.6,.3,.03,0x14110e,ry);
  block(x,z,Math.abs(Math.cos(ry))>.5?.9:.7,Math.abs(Math.cos(ry))>.5?.7:.9,1.96);}
 // plank stacks beside each window
 for(const w of windows){const x=w.x+w.tx*1.35+w.nx*.35,z=w.z+w.tz*1.35+w.nz*.35,ry=Math.atan2(w.nx,w.nz);B.box(x,.45,z,.62,.9,.34,0x5a4632,ry);for(let i=0;i<3;i++)B.box(x,.93+i*.05,z,.72,.045,.2,i%2?0x9e6133:0xb8763f,ry+.06*i);block(x,z,w.nx?.4:.62,w.nx?.62:.4,1.05);}
}
function outside(scene){
 const g=new Builder(),far=new Builder();
 far.geo(new THREE.IcosahedronGeometry(5,1),new THREE.Matrix4().setPosition(-32,34,-62),0xa9a794);far.geo(new THREE.IcosahedronGeometry(5,1),new THREE.Matrix4().setPosition(40,26,52),0xa9a794);
 for(let i=0;i<46;i++){const a=i/46*Math.PI*2,r=26+hash(i,1)*9,x=6+Math.cos(a)*r*1.15,z=-8+Math.sin(a)*r,h=3+hash(i,2)*4,c=shade(0x3a3a35,.55+hash(i,3)*.35).getHex();
  if(i%3===0){far.box(x,h*.7,z,4,h*1.4,4,0x33322e,a);for(let k=0;k<4;k++)far.box(x+(k-1.5),h*1.4+hash(i,k)*1.3,z,.8,1.6,2.6,0x33322e,a);for(let k=0;k<5;k++)far.box(x*.985+(k-2)*.7,h*(.5+.4*hash(k,i)),z*.985,.4,.55,4.1,0x1b1a18,a);}else{far.cyl(x,h*.4,z,.2,.09,h*.85,0x24221e,5);for(let k=0;k<5;k++)far.cyl(x+Math.cos(k*1.9)*.45,h*(.45+k*.1),z+Math.sin(k*1.9)*.45,.06,.02,1.3,0x24221e,4,Math.sin(k*1.9)*.9,-Math.cos(k*1.9)*.9);}}
 // gravestones: the lot next door is a graveyard
 for(const w of windows)for(let i=0;i<4;i++){const d=4+hash(i,w.i)*5,l=(i-1.5)*1.9,x=w.x-w.nx*d+w.tx*l,z=w.z-w.nz*d+w.tz*l;if(roomAt(x,z))continue;far.box(x,.35,z,.5,.75,.13,0x55544e,Math.atan2(w.nx,w.nz)+(hash(i,7)-.5)*.5,(hash(i,8)-.5)*.25);}
 scene.add(new THREE.Mesh(far.build(),new THREE.MeshBasicMaterial({vertexColors:true})));
}

// ---------- collision ----------
export function pushOut(p,r,height=1.7,skipLow=0){// p has x,z
 for(let k=0;k<2;k++)for(const s of solids){if(s.off||s.y0>=height||s.y1<=skipLow)continue;const cx=Math.max(s.x0,Math.min(s.x1,p.x)),cz=Math.max(s.z0,Math.min(s.z1,p.z)),dx=p.x-cx,dz=p.z-cz,d2=dx*dx+dz*dz;if(d2>=r*r)continue;
  if(d2>1e-8){const d=Math.sqrt(d2);p.x=cx+dx/d*r;p.z=cz+dz/d*r;}
  else{const o=[p.x-s.x0,s.x1-p.x,p.z-s.z0,s.z1-p.z],m=Math.min(...o),i=o.indexOf(m);if(i===0)p.x=s.x0-r;else if(i===1)p.x=s.x1+r;else if(i===2)p.z=s.z0-r;else p.z=s.z1+r;}}
 return p;
}
export function raySolids(o,d,max,normal){
 let best=max;
 const axis=(t,nx,ny,nz)=>{best=t;if(normal)normal.set(nx,ny,nz);};
 if(d.y<0){const t=-o.y/d.y;if(t<best)axis(t,0,1,0);}else if(d.y>0&&roomAt(o.x,o.z)){const t=(WALL_H-o.y)/d.y;if(t<best)axis(t,0,-1,0);}
 for(const s of solids){if(s.off)continue;let t0=0,t1=best,a=-1,sg=0,hit=true;
  for(let i=0;i<3;i++){const k='xyz'[i],dd=d[k],oo=o[k],lo=s[k+'0'],hi=s[k+'1'];if(Math.abs(dd)<1e-7){if(oo<lo||oo>hi){hit=false;break;}continue;}let u=(lo-oo)/dd,v=(hi-oo)/dd,q=-1;if(u>v){[u,v]=[v,u];q=1;}if(u>t0){t0=u;a=i;sg=q;}if(v<t1)t1=v;if(t0>t1){hit=false;break;}}
  if(hit&&a>=0&&t0<best)axis(t0,a===0?sg:0,a===1?sg:0,a===2?sg:0);}
 return best;
}
/** Sphere against the level, for thrown and dropped things. */
export function bounce(p,v,r,e=.35){
 let hit=0;if(p.y<r){p.y=r;if(v.y<0){hit=-v.y;v.y*=-e;v.x*=.8;v.z*=.8;}}if(p.y>WALL_H-r&&roomAt(p.x,p.z)){p.y=WALL_H-r;v.y=-Math.abs(v.y)*e;}
 for(const s of solids){if(s.off)continue;const cx=Math.max(s.x0,Math.min(s.x1,p.x)),cy=Math.max(s.y0,Math.min(s.y1,p.y)),cz=Math.max(s.z0,Math.min(s.z1,p.z)),dx=p.x-cx,dy=p.y-cy,dz=p.z-cz,d=Math.hypot(dx,dy,dz);if(d>=r||d<1e-6)continue;
  const nx=dx/d,ny=dy/d,nz=dz/d;p.x=cx+nx*r;p.y=cy+ny*r;p.z=cz+nz*r;const vn=v.x*nx+v.y*ny+v.z*nz;if(vn<0){hit=Math.max(hit,-vn);v.x-=(1+e)*vn*nx;v.y-=(1+e)*vn*ny;v.z-=(1+e)*vn*nz;v.multiplyScalar(.86);}}
 return hit;
}

// ---------- pathfinding: one flow field toward the player ----------
const C=.5,GX=-10,GZ=-23,GW=64,GD=60,blocked=new Uint8Array(GW*GD),dist=new Int32Array(GW*GD),queue=new Int32Array(GW*GD);
const cell=(x,z)=>{const i=Math.floor((x-GX)/C),j=Math.floor((z-GZ)/C);return i<0||j<0||i>=GW||j>=GD?-1:j*GW+i;};
export function rebuildGrid(){for(let j=0;j<GD;j++)for(let i=0;i<GW;i++){const x=GX+(i+.5)*C,z=GZ+(j+.5)*C;let b=!roomAt(x,z)&&!doors.some(d=>Math.abs(x-d.x)<(d.axis==='z'?d.w/2:.4)&&Math.abs(z-d.z)<(d.axis==='x'?d.w/2:.4));
 if(!b)for(const s of solids){if(s.off||s.y0>1.6)continue;const dx=x-Math.max(s.x0,Math.min(s.x1,x)),dz=z-Math.max(s.z0,Math.min(s.z1,z));if(dx*dx+dz*dz<.24*.24){b=true;break;}}blocked[j*GW+i]=b?1:0;}}
function nearestFree(x,z){let c=cell(x,z);if(c>=0&&!blocked[c])return c;let best=-1,bd=9;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){c=cell(x+i*C,z+j*C);if(c>=0&&!blocked[c]){const d=i*i+j*j;if(d<bd*bd&&(best<0||d<bd)){bd=d;best=c;}}}return best;}
export function flow(x,z){dist.fill(-1);const s=nearestFree(x,z);if(s<0)return;let h=0,t=0;queue[t++]=s;dist[s]=0;while(h<t){const c=queue[h++],i=c%GW,j=(c/GW)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>=GW||v>=GD)continue;const k=v*GW+u;if(blocked[k]||dist[k]>=0)continue;dist[k]=dist[c]+1;queue[t++]=k;}}}
export function pathStep(x,z,out){let c=nearestFree(x,z);if(c<0||dist[c]<0)return false;
 for(let step=0;step<2;step++){const i=c%GW,j=(c/GW)|0;let best=c,bd=dist[c];for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const u=i+a,v=j+b;if(u<0||v<0||u>=GW||v>=GD)continue;const k=v*GW+u;if(blocked[k]||dist[k]<0||(a&&b&&(blocked[j*GW+u]||blocked[v*GW+i])))continue;if(dist[k]<bd){bd=dist[k];best=k;}}c=best;}
 out.x=GX+(c%GW+.5)*C;out.z=GZ+(((c/GW)|0)+.5)*C;return true;}
export function reachable(x,z){const c=nearestFree(x,z);return c>=0&&dist[c]>=0;}
/** Clear walking line between two points, with room for shoulders. */
export function clearWalk(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.25);for(let i=0;i<=n;i++){const c=cell(ax+(bx-ax)*i/n,az+(bz-az)*i/n);if(c<0||blocked[c])return false;}return true;}
