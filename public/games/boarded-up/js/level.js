// Builds whichever place you chose: walls, props, baked light, collision and zombie pathfinding.
import * as THREE from '../vendor/three.min.js';
import {boards,plate,paint,PAINT} from './scrap.js';
import {MAPS} from './maps.js';
import {rod,dressWall,wallPaint,floor,ground} from './surface.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
export const WALL_H=3.2,THICK=.3;
export const ROOMS={};let PAL={},map=null,world=null;export const place=()=>map,mapId=()=>map?.id,group=()=>world;
const OUT={wall:0x5a5650,trim:0x45423d,floor:[0x4a4842],ceil:0};
const roofed=(x,z)=>{const r=roomAt(x,z);return !!r&&!map.open?.includes(r);};
/** Takes the life out of a color: less saturation, a little dust. */
export function grim(c,keep=.34){const l=c.r*.3+c.g*.59+c.b*.11;return c.setRGB((l+(c.r-l)*keep)*.95,(l+(c.g-l)*keep)*.9,(l+(c.b-l)*keep)*.8);}
export function roomAt(x,z){for(const k in ROOMS){const r=ROOMS[k];if(x>r[0]&&x<r[2]&&z>r[1]&&z<r[3])return k;}return null;}

const SILL=.85,WTOP=2.15,DTOP=2.35,WW=1.7;

export const solids=[],windows=[],doors=[];
const solid=(x0,y0,z0,x1,y1,z1,extra={})=>{const s={x0:Math.min(x0,x1),y0,z0:Math.min(z0,z1),x1:Math.max(x0,x1),y1,z1:Math.max(z0,z1),...extra};solids.push(s);return s;};

export const spots={start:V(),bench:{},pads:[]};
// ---------- materials with baked light ----------
export const shared={uPow:{value:1},uFlick:{value:1}};
/** mode: 'static' two baked vertex lights, 'inst' per-instance light + tint, 'uni' one light per mesh. */
export function lit(mode,opts={}){
 const m=new THREE.MeshLambertMaterial({vertexColors:true,flatShading:mode==='static'||mode==='skin',...opts});
 const bake={value:new THREE.Color(.3,.3,.35)},glow={value:new THREE.Color(0,0,0)};m.userData.bake=bake;m.userData.glow=glow;
 m.onBeforeCompile=s=>{
  Object.assign(s.uniforms,{uBake:bake,uGlow:glow,uPow:shared.uPow,uFlick:shared.uFlick});
  const decl={static:'attribute vec3 b0;attribute vec3 b1;uniform float uPow;uniform float uFlick;',inst:'attribute vec3 iBake;attribute vec3 iTint;attribute float cloth;',uni:'uniform vec3 uBake;',skin:'attribute vec3 iBake;attribute vec3 iTint;attribute vec3 iPants;attribute float iRow;attribute float cloth;attribute vec3 skinA;uniform highp sampler2D tBones;vec3 follow(float b,vec3 p){int r=int(iRow+.5),c=int(b+.5)*3;vec4 q=vec4(p,1.);return vec3(dot(texelFetch(tBones,ivec2(c,r),0),q),dot(texelFetch(tBones,ivec2(c+1,r),0),q),dot(texelFetch(tBones,ivec2(c+2,r),0),q));}'}[mode]+(mode==='static'?'':'attribute float gloss;varying float vGloss;');
  if(mode==='skin')s.uniforms.tBones={value:opts.userData.bones};
  const body={skin:'vBake=iBake;vColor.rgb*=cloth>1.5?iPants:cloth>.5?iTint:vec3(1.);transformed=mix(follow(skinA.x,position),follow(skinA.y,position),skinA.z);',static:'vBake=mix(b0,b1,uPow)*uFlick;',
   inst:'vBake=iBake*(.75+.35*dot(transformedNormal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));vColor.rgb*=mix(vec3(1.),iTint,cloth);',
   uni:'vBake=uBake*(.75+.35*dot(transformedNormal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz));'}[mode];
  const shine=mode!=='static';// worn metal and damp leather pick up the light above them
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vBake;'+decl).replace('#include <begin_vertex>','#include <begin_vertex>\n'+(shine?'vGloss=gloss;':'')+body);
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vBake;uniform vec3 uGlow;'+(shine?'varying float vGloss;':'')).replace('#include <emissivemap_fragment>','totalEmissiveRadiance+=diffuseColor.rgb*(vBake'+(mode==='skin'?'*(.75+.35*dot(normal,(viewMatrix*vec4(0.,1.,0.,0.)).xyz))':'')+'+uGlow);'+(shine?'if(vGloss>.01){vec3 rv=reflect(-normalize(vViewPosition),normal);float hi=dot(rv,normalize((viewMatrix*vec4(.25,1.,.15,0.)).xyz));totalEmissiveRadiance+=vBake*vGloss*(.5*smoothstep(.62,.97,hi)+.1*smoothstep(-.2,.5,hi));}':''));
 };
 m.customProgramCacheKey=()=>'gs-'+mode;
 return m;
}

// ---------- geometry builder ----------
class Builder{
 constructor(raw=false){this.raw=raw;this.p=[];this.n=[];this.c=[];}
 tri(a,b,c,n,col){if(!this.raw)col=grim(col.clone());for(const v of [a,b,c]){this.p.push(v.x,v.y,v.z);this.n.push(n.x,n.y,n.z);this.c.push(col.r,col.g,col.b);}}
 quad(o,u,v,n,color,step=1){
  const lu=u.length(),lv=v.length(),[su,sv]=Array.isArray(step)?step:[step,step],nu=Math.max(1,Math.round(lu/su)),nv=Math.max(1,Math.round(lv/sv)),flip=u.clone().cross(v).dot(n)<0;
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
const lamp=(x,y,z,color,i,r)=>LIGHTS.push({x,y,z,c:new THREE.Color(color),i,r});
export const FIRES=[];const HOLES=[];
function setupLights(){LIGHTS.length=0;for(const l of map.lamps)lamp(...l);
 for(const [x,z] of FIRES)lamp(x,1.5,z,0xff8a3c,3.1,8.5);for(const h of HOLES)lamp(h[0],3.0,h[1],0xa9b6b8,2.5,7.5);
 for(const w of windows)lamp(w.x+w.nx*-1.2,2.3,w.z+w.nz*-1.2,map.dark?0x6a5a48:0x93a4ae,1.5,6.5);}
function segBlocked(ax,ay,az,bx,by,bz){
 for(const s of solids){if(!s.wall)continue;let t0=0,t1=1;const d=[bx-ax,by-ay,bz-az],o=[ax,ay,az],lo=[s.x0,s.y0,s.z0],hi=[s.x1,s.y1,s.z1];let ok=true;
  for(let i=0;i<3;i++){if(Math.abs(d[i])<1e-6){if(o[i]<lo[i]||o[i]>hi[i]){ok=false;break;}}else{let a=(lo[i]-o[i])/d[i],b=(hi[i]-o[i])/d[i];if(a>b)[a,b]=[b,a];t0=Math.max(t0,a);t1=Math.min(t1,b);if(t0>t1){ok=false;break;}}}
  if(ok&&t1>.001&&t0<.999)return true;}
 return false;
}
function lightAt(x,y,z,nx,ny,nz,out){const A=map.amb||[.24,.22,.34];
 const amb=nx===null?1:.8+.2*ny;let r=A[0]*amb,g=A[1]*amb,b=A[2]*amb;
 for(const l of LIGHTS){const dx=l.x-x,dy=l.y-y,dz=l.z-z,d=Math.hypot(dx,dy,dz);if(d>l.r)continue;
  let k=.7;if(nx!==null){k=(nx*dx+ny*dy+nz*dz)/(d||1)*.75+.25;if(k<=0)continue;}
  const f=1-(d/l.r)**2,e=l.i*k*f*f/(1+d*d*.13);if(e<.004||segBlocked(x+(nx||0)*.06,y+(ny||0)*.06,z+(nz||0)*.06,l.x,l.y,l.z))continue;
  r+=l.c.r*e;g+=l.c.g*e;b+=l.c.b*e;}
 out[0]=r;out[1]=g;out[2]=b;return out;
}
function bake(g){
 const p=g.attributes.position,n=g.attributes.normal,cache=new Map(),t=[0,0,0];
 {const arr=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=n.getX(i),ny=n.getY(i),nz=n.getZ(i),key=Math.round(x*50)+','+Math.round(y*50)+','+Math.round(z*50)+','+Math.round(nx*9)+','+Math.round(ny*9)+','+Math.round(nz*9);
   let v=cache.get(key);if(!v){lightAt(x,y,z,nx,ny,nz,t);const ao=.72+.28*Math.min(1,Math.min(y+.15,map.open?9:Math.abs(WALL_H-y)+.25)/.9);v=[t[0]*ao,t[1]*ao,t[2]*ao];cache.set(key,v);}
   arr.set(v,i*3);}
  const a=new THREE.BufferAttribute(arr,3);g.setAttribute('b0',a);g.setAttribute('b1',a);}
 return g;
}
// Light for moving things, sampled from a 1 m grid.
let LX=0,LZ=0,LW=2,LD=2,lightGrid=new Float32Array(12);
function bakeGrid(b){LX=b[0]-8;LZ=b[1]-8;LW=Math.ceil(b[2]-b[0])+17;LD=Math.ceil(b[3]-b[1])+17;lightGrid=new Float32Array(LW*LD*3);const t=[0,0,0];for(let j=0;j<LD;j++)for(let i=0;i<LW;i++){lightAt(LX+i,1.3,LZ+j,null,0,0,t);lightGrid.set(t,(j*LW+i)*3);}}
export function sampleLight(x,z,out){
 const fx=Math.max(0,Math.min(LW-1.01,x-LX)),fz=Math.max(0,Math.min(LD-1.01,z-LZ)),i=Math.floor(fx),j=Math.floor(fz),u=fx-i,v=fz-j,r=[0,0,0];
 for(const [a,b,w] of [[0,0,(1-u)*(1-v)],[1,0,u*(1-v)],[0,1,(1-u)*v],[1,1,u*v]]){const k=((j+b)*LW+i+a)*3;for(let c=0;c<3;c++)r[c]+=w*lightGrid[k+c];}
 const f=shared.uFlick.value;return out.setRGB(r[0]*f,r[1]*f,r[2]*f);
}

// ---------- signs ----------
const signs=[],all=[];
/** Real boards: two centimetres thick, with edges taken from the darkest strip of the picture. */
function signSlab(w,h){const d=.022,g=new THREE.BoxGeometry(w,h,d).translate(0,0,d/2),n=g.attributes.normal,u=g.attributes.uv,p=g.attributes.position;for(let i=0;i<p.count;i++)if(n.getZ(i)<.5)u.setXY(i,p.getX(i)/w+.5,.012);return g;}
const loc=new THREE.Vector3();
/** Hit, bought from or brushed past, a sign swings on its nail. */
export function kickSign(at,force=1,reach=1.7){let best=null,d=reach;for(const m of all){if(!m.parent)continue;const l=m.getWorldPosition(loc).distanceTo(at);if(l<d){d=l;best=m;}}if(best)best.userData.v+=force*(Math.random()<.5?-1:1)*.7/Math.max(.5,best.userData.w);return best;}
export function brushSign(at,speed){for(const m of all){if(!m.parent||m.userData.quiet>0)continue;m.worldToLocal(loc.copy(at));const s=m.userData;if(Math.abs(loc.x)<s.w/2+.05&&Math.abs(loc.y)<s.h/2+.05&&Math.abs(loc.z)<.09){s.v+=Math.min(1.4,speed*.4)*(loc.x<0?-1:1)/Math.max(.6,s.w);s.quiet=.3;return m;}}return null;}
export function swingSigns(dt){for(const m of all){const s=m.userData;s.quiet-=dt;if(!s.r&&!s.v)continue;s.v+=(-s.r*130-s.v*11)*dt;s.r+=s.v*dt;if(Math.abs(s.r)+Math.abs(s.v)*.05<.0006)s.r=s.v=0;m.rotation.z=s.r;}}
/** Painted boards or sheet metal, nailed up by whoever was here before. */
export function sign(lines,{w=.7,h=.35,px=512,metal=false,raw=false}={}){
 const c=document.createElement('canvas');c.width=px;c.height=Math.round(px*h/w);const m=write(c,lines,w,h,metal,raw);m.userData.rewrite=l=>{letter(c,l,w,h,metal);m.material.map.needsUpdate=true;};return m;}
function letter(c,lines,w,h,metal){const x=c.getContext('2d'),seed=lines[0].t.length+Math.round(w*10);
 if(metal)plate(x,0,0,c.width,c.height,{seed});else boards(x,c.width,c.height,{seed,count:Math.max(1,Math.min(6,Math.round(h/w*5))),ragged:0});
 const total=lines.reduce((a,l)=>a+(l.s||1)*1.25,0);let y=c.height*.07;
 for(const l of lines){const band=c.height*.86*(l.s||1)*1.25/total;paint(x,l.t,c.width/2,y+band/2,band*.8,l.c||PAINT.bone,{max:c.width*.84});y+=band;}}
function write(c,lines,w,h,metal,raw){letter(c,lines,w,h,metal);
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

export const glowers=[];// basic-material groups that light up with the power

const bounds=()=>Object.values(ROOMS).reduce((a,r)=>[Math.min(a[0],r[0]),Math.min(a[1],r[1]),Math.max(a[2],r[2]),Math.max(a[3],r[3])],[99,99,-99,-99]);
/** Takes the current place apart and builds another. Everything it makes hangs from one group. */
export function buildLevel(top,id){
 if(world){top.remove(world);world.traverse(o=>{o.geometry?.dispose?.();for(const m of [o.material].flat())if(m){m.map?.dispose?.();m.dispose?.();}});}
 const scene=world=new THREE.Group();top.add(world);map={id,...MAPS[id]};for(const k in ROOMS)delete ROOMS[k];Object.assign(ROOMS,map.rooms);PAL={...map.pal,out:OUT};
 for(const a of [solids,windows,doors,signs,all,flames,glowers,FIRES,HOLES,spots.pads])a.length=0;FIRES.push(...map.fires);HOLES.push(...map.holes);spots.start.set(map.start[0],0,map.start[1]);spots.bench={x:map.bench[0],z:map.bench[1],ry:map.bench[2]};spots.boards=map.boards;spots.pads.push(...map.pads.map(([type,x,z])=>({type,x,z})));spots.loose=map.loose;
 const BB=bounds();
 const B=new Builder(),glowOff=new Builder(true),glowOn=new Builder(true),always=new Builder(true),col=h=>new THREE.Color(h);
 // walls
 for(const [axis,c,a,b,ops] of map.walls){
  const box=(s,e,y0,y1,o)=>axis==='z'?solid(s,y0,c-THICK/2,e,y1,c+THICK/2,{wall:true,...o}):solid(c-THICK/2,y0,s,c+THICK/2,y1,e,{wall:true,...o});
  let at=a-THICK/2;const end=b+THICK/2;
  for(const [kind,p,w=WW,id] of [...ops].sort((m,n)=>m[1]-n[1])){
   box(at,p-w/2,0,WALL_H);at=p+w/2;
   if(kind!=='o'){const gate=kind==='g';if(!gate)box(p-w/2,at,0,SILL);box(p-w/2,at,gate?DTOP:WTOP,WALL_H);
    const x=axis==='z'?p:c,z=axis==='z'?c:p,test=axis==='z'?roomAt(x,z+.6):roomAt(x+.6,z),s=test?1:-1,nx=axis==='x'?s:0,nz=axis==='z'?s:0;
    if(gate)axis==='z'?solid(p-w/2,0,c-.1,at,DTOP,c+.1,{ghost:true}):solid(c-.1,0,p-w/2,c+.1,DTOP,at,{ghost:true});
    windows.push({i:windows.length,x,z,nx,nz,tx:-nz,tz:nx,w,gate,room:roomAt(x+nx*.6,z+nz*.6)});
   }else{box(p-w/2,at,DTOP,WALL_H);doors.push({x:axis==='z'?p:c,z:axis==='z'?c:p,w,axis});}
  }
  box(at,end,0,WALL_H);
 }
 const faces=s=>[[V(s.x0,s.y0,s.z1),V(s.x1-s.x0,0,0),V(0,s.y1-s.y0,0),V(0,0,1)],[V(s.x0,s.y0,s.z0),V(s.x1-s.x0,0,0),V(0,s.y1-s.y0,0),V(0,0,-1)],[V(s.x1,s.y0,s.z0),V(0,0,s.z1-s.z0),V(0,s.y1-s.y0,0),V(1,0,0)],[V(s.x0,s.y0,s.z0),V(0,0,s.z1-s.z0),V(0,s.y1-s.y0,0),V(-1,0,0)],[V(s.x0,s.y1,s.z0),V(s.x1-s.x0,0,0),V(0,0,s.z1-s.z0),V(0,1,0)],[V(s.x0,s.y0,s.z0),V(s.x1-s.x0,0,0),V(0,0,s.z1-s.z0),V(0,-1,0)]];
 for(const s of solids.filter(s=>s.wall))for(const [o,u,v,n] of faces(s)){
  if(n.y>0&&s.y1>=WALL_H||n.y<0&&s.y0===0)continue;
  const r=p=>PAL[roomAt(p.x+n.x*.25,p.z+n.z*.25)||'out'];
  if(n.y){B.quad(o,u,v,n,m=>wallPaint(m,n,r(m),s.y0),.64);continue;}
  // one stretch of wall can pass from one room into the next, so it is dressed room by room
  const L=u.length(),d=u.clone().divideScalar(L),cut=[0,L];for(const k in ROOMS){const R=ROOMS[k];for(const e of d.x?[R[0],R[2]]:[R[1],R[3]]){const t=(e-(d.x?o.x:o.z));if(t>.2&&t<L-.2)cut.push(t);}}cut.sort((a,b)=>a-b);
  for(let i=0;i+1<cut.length;i++){const l=cut[i+1]-cut[i];if(l<.01)continue;const q=o.clone().addScaledVector(d,cut[i]),P=r(q.clone().addScaledVector(d,l/2));B.quad(q.clone().addScaledVector(d,-.005),d.clone().multiplyScalar(l+.01),v,n,m=>wallPaint(m,n,P,s.y0),P.tin?[.31,.8]:.64);if(P!==OUT)dressWall(B,q,l,d,s.y0,s.y1,n,P,s.y0===0&&s.y1>=WALL_H);}
 }
 // floors and ceilings
 for(const k in ROOMS){const [x0,z0,x1,z1]=ROOMS[k],P=PAL[k],open=map.open?.includes(k);
  if(P.tile==='dirt')ground(B,x0,z0,x1,z1,.95,P.floor);else floor(B,ROOMS[k],P);if(open)continue;
  B.quad(V(x0,WALL_H,z0),V(x1-x0,0,0),V(0,0,z1-z0),V(0,-1,0),(m,i,j)=>shade(P.ceil,(hash(i*3,j)>.93?.72:.97)+.06*hash(i,j)),1);
  if(P.beams)for(let z=z0+2;z<z1;z+=3)B.box((x0+x1)/2,WALL_H-.12,z,x1-x0-.3,.2,.16,0x3f3a33);
 }
 ground(B,BB[0]-20,BB[1]-20,BB[2]+20,BB[3]+20,2.4,[0x56524a,0x4a473f,0x625c50],{y:-.02,seed:4});
 dress(B,glowOn,always);
 for(const [t,x,y,z,ry,w,h,metal] of map.signs||[]){const s=sign([{t}],{w,h,px:512,metal:!!metal});s.position.set(x,y,z);s.rotation.y=ry;scene.add(s);}
 setupLights();
 const mesh=new THREE.Mesh(bake(B.build()),lit('static'));mesh.matrixAutoUpdate=false;scene.add(mesh);bakeGrid(BB);
 const gOn=new THREE.Mesh(glowOn.build(),new THREE.MeshBasicMaterial({vertexColors:true})),gOff=new THREE.Mesh(glowOff.build(),new THREE.MeshBasicMaterial({vertexColors:true})),gF=buildFires(scene),gA=new THREE.Mesh(always.build(),new THREE.MeshBasicMaterial({vertexColors:true}));
 scene.add(gOn,gOff,gA);glowers.push(gOn.material);setPowerGlow(1);
 if(!map.dark)outside(scene,BB);
 rebuildGrid();
}
export function setPowerGlow(v){for(const m of glowers)m.color.setScalar(.07+1.05*v);}

/** A wall with open sky on one side and nothing roofed on the other gets a pipe and wire along its top. */
const fence=s=>{const X=s.x1-s.x0>s.z1-s.z0,x=(s.x0+s.x1)/2,z=(s.z0+s.z1)/2,r=[X?roomAt(x,s.z0-.3):roomAt(s.x0-.3,z),X?roomAt(x,s.z1+.3):roomAt(s.x1+.3,z)];return r.some(k=>map.open.includes(k));};
const block=(x,z,w,d,h)=>solid(x-w/2,0,z-d/2,x+w/2,h,z+d/2,{prop:true});
function dress(B,on,always){
 // holes in the roof, with the sky and what fell through
 for(const [x,z,r] of HOLES){const s=new THREE.Shape();for(let i=0;i<9;i++){const a=i/9*6.283,q=r*(.62+.5*hash(i,x));s[i?'lineTo':'moveTo'](Math.cos(a)*q,Math.sin(a)*q);}const m=new THREE.Matrix4().makeRotationX(Math.PI/2).setPosition(x,WALL_H-.012,z);always.geo(new THREE.ShapeGeometry(s),m,0x5d6668);
  for(let i=0;i<9;i++){const a=i*.7+x,q=r*(.9+.25*hash(i,z));B.box(x+Math.cos(a)*q,WALL_H-.1-hash(i,4)*.25,z+Math.sin(a)*q,.07,.35+hash(i,3)*.5,.05,i%3?0x5a4632:0x6b4a38,a,hash(i,1)-.5,hash(i,2)-.5);}
  rubble(B,x,z,r*.95,26);}

 for(const [x,z] of FIRES){B.cyl(x,.42,z,.28,.28,.84,0x7a4a30,9);for(const y of [.22,.5,.8])B.cyl(x,y,z,.295,.295,.035,0x5a3626,9);B.cyl(x,.85,z,.24,.24,.02,0x1c1713,9);block(x,z,.56,.56,.9);}
 // empty window frames: splintered trim, teeth of old glass, and what fell out of them
 for(const w of windows){if(w.gate)continue;const ry=Math.atan2(w.nx,w.nz),P=(a,y,f)=>V(w.x+w.tx*a+w.nx*f,y,w.z+w.tz*a+w.nz*f),bx=(a,y,f,W,H,D,c,rz=0)=>{const p=P(a,y,f);B.box(p.x,p.y,p.z,W,H,D,c,ry,0,rz);},h=i=>hash(w.x*3.1+i,w.z*1.7+i),fr=[0x5f4a36,0x6b5440];
  for(const s of [-1,1]){bx(s*(WW/2+.05),(SILL+WTOP)/2,.14,.1,WTOP-SILL+.2,.06,fr[s>0?1:0],s*.012);bx(s*(WW/2-.02),(SILL+WTOP)/2,0,.05,WTOP-SILL,.1,0x46382b);}
  bx(0,WTOP+.06,.145,WW+.3,.12,.065,fr[1],.01);bx(0,SILL-.015,.16,WW+.26,.06,.16,0x75604a);bx(0,WTOP-.02,0,WW,.05,.1,0x46382b);
  for(let i=0;i<9;i++){const top=i>5,a=-WW/2+.1+h(i)*(WW-.2),L=.07+.2*h(i+20),y=top?WTOP-.04:SILL+.02,p=P(a,y,.01);const W=.03+.05*h(i+9),T=(h(i+70)-.5)*.1;B.prism(p.x,p.y,p.z,top?[[-W,0],[T,-L],[W,0]]:[[-W,0],[W,0],[T,L]],.012,0x7b8f8c,ry+Math.PI/2);}
  for(let i=0;i<8;i++){const p=P((h(i+30)-.5)*WW*1.1,.012,.3+h(i+40)*.7);B.box(p.x,p.y,p.z,.05+.09*h(i+50),.008,.04+.06*h(i+60),0x869995,h(i)*6);}}
 // gate posts, and what is left of the gates
 for(const w of windows)if(w.gate)for(const s of [-1,1]){const x=w.x+w.tx*s*(w.w/2+.05),z=w.z+w.tz*s*(w.w/2+.05),ry=Math.atan2(w.nx,w.nz);B.box(x,DTOP/2,z,.16,DTOP,.42,0x4a4038,ry);for(let i=0;i<3;i++)B.box(x-w.tx*s*(.2+.1*i),.35+i*.62,z-w.tz*s*(.2+.1*i),.55,.13,.04,i%2?0x6b5138:0x574432,ry,0,s*(.3-.35*i));}
 if(map.open)for(const s of solids)if(s.wall&&s.y1>=WALL_H&&fence(s)){const X=s.x1-s.x0>s.z1-s.z0,L=X?s.x1-s.x0:s.z1-s.z0;if(L<.6)continue;const P=(t,y)=>V(X?s.x0+t:(s.x0+s.x1)/2,y,X?(s.z0+s.z1)/2:s.z0+t),N=Math.max(1,Math.round(L/2.4));rod(B,P(0,WALL_H+.03),P(L,WALL_H+.03),.38,0x4a3c32,.07);for(let i=0;i<=N;i++){rod(B,P(i*L/N,WALL_H),P(i*L/N+.06,WALL_H+.62),.05,0x5a4a3e);if(i<N)for(const y of [.22,.42,.6])rod(B,P(i*L/N,WALL_H+y),P((i+1)*L/N,WALL_H+y-.05*hash(i,y)),.014,0x4a443e);}}
 map.props(B,on,always,{block,roomAt,rubble});
 // the workbench: a counter and a pegboard under a little roof
 {const b=spots.bench,sn=Math.sin(b.ry),cs=Math.cos(b.ry),P=(l,f)=>[b.x+cs*l+sn*f,b.z-sn*l+cs*f],put=(l,y,f,w,h,d,c,rx=0)=>{const [x,z]=P(l,f);B.box(x,y,z,w,h,d,c,b.ry,rx);};
  for(let i=0;i<8;i++)put(-1.09+i*.312,.47,.58,.3,.86,.035,i%3?0x6e5238:0x5f4630);put(0,.945,.33,2.56,.06,.62,0x8a6844);put(0,.915,.63,2.56,.05,.03,0x4a3626);put(0,.45,.3,2.44,.84,.5,0x3a2c20);
  for(let i=0;i<5;i++)put(0,1.13+i*.3,.03,2.5,.285,.045,i%2?0x6a5038:0x5b4430);for(const s of [-1,1]){put(s*1.28,1.3,.05,.09,2.6,.1,0x4a3626);put(s*1.28,1.72,.55,.08,1.6,.08,0x4a3626);put(s*1.28,2.54,.3,.07,.08,.6,0x4a3626);}put(0,2.6,.32,2.76,.05,.8,0x6a6258,.1);for(let i=0;i<9;i++)put(-1.2+i*.3,2.635,.32,.04,.03,.8,0x59544a,.1);
  const [x,z]=P(0,.33),c=Math.abs(cs)>.5;block(x,z,c?2.66:.68,c?.68:2.66,2.5);}
}
function outside(scene,bb){const cx=(bb[0]+bb[2])/2,cz=(bb[1]+bb[3])/2,far0=Math.hypot(bb[2]-bb[0],bb[3]-bb[1])/2+4;
 const g=new Builder(),far=new Builder();
 far.geo(new THREE.IcosahedronGeometry(5,1),new THREE.Matrix4().setPosition(-32,34,-62),0xa9a794);far.geo(new THREE.IcosahedronGeometry(5,1),new THREE.Matrix4().setPosition(40,26,52),0xa9a794);
 for(let i=0;i<46;i++){const a=i/46*Math.PI*2,r=far0+hash(i,1)*9,x=cx+Math.cos(a)*r*1.1,z=cz+Math.sin(a)*r,h=3+hash(i,2)*4,c=shade(0x3a3a35,.55+hash(i,3)*.35).getHex();
  if(i%3===0){far.box(x,h*.7,z,4,h*1.4,4,0x33322e,a);for(let k=0;k<4;k++)far.box(x+(k-1.5),h*1.4+hash(i,k)*1.3,z,.8,1.6,2.6,0x33322e,a);for(let k=0;k<5;k++)far.box(x+(cx-x)*.015+(k-2)*.7,h*(.5+.4*hash(k,i)),z+(cz-z)*.015,.4,.55,4.1,0x1b1a18,a);}else{far.cyl(x,h*.4,z,.2,.09,h*.85,0x24221e,5);for(let k=0;k<5;k++)far.cyl(x+Math.cos(k*1.9)*.45,h*(.45+k*.1),z+Math.sin(k*1.9)*.45,.06,.02,1.3,0x24221e,4,Math.sin(k*1.9)*.9,-Math.cos(k*1.9)*.9);}}
 // burnt-out cars left in the street
 for(const w of windows){if(w.i%2&&!w.gate)continue;const d=w.gate?9:6+hash(w.i,5)*3,l=(hash(w.i,6)-.5)*(w.gate?9:5)+(w.gate?4:0),x=w.x-w.nx*d+w.tx*l,z=w.z-w.nz*d+w.tz*l;if(roomAt(x,z)||roomAt(x+2,z)||roomAt(x-2,z)||roomAt(x,z+2)||roomAt(x,z-2))continue;const r=hash(w.i,7)*6;
  far.prism(x,.28,z,[[-2,0],[2,0],[2.02,.42],[1.05,.55],[.5,1],[-.9,1.02],[-1.35,.6],[-2,.5]],1.6,0x2e2b27,r);far.prism(x,.28,z,[[.92,.58],[.45,.94],[-.85,.96],[-1.2,.62]],1.64,0x171614,r);for(const f of [-1.25,1.25])for(const k of [-.8,.8]){const c=Math.cos(r),q=Math.sin(r);far.box(x+q*f+c*k,.24,z+c*f-q*k,.2,.48,.5,0x141311,r);}}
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
 if(d.y<0){const t=-o.y/d.y;if(t<best)axis(t,0,1,0);}else if(d.y>0&&roofed(o.x,o.z)){const t=(WALL_H-o.y)/d.y;if(t<best)axis(t,0,-1,0);}
 for(const s of solids){if(s.off||s.ghost)continue;let t0=0,t1=best,a=-1,sg=0,hit=true;
  for(let i=0;i<3;i++){const k='xyz'[i],dd=d[k],oo=o[k],lo=s[k+'0'],hi=s[k+'1'];if(Math.abs(dd)<1e-7){if(oo<lo||oo>hi){hit=false;break;}continue;}let u=(lo-oo)/dd,v=(hi-oo)/dd,q=-1;if(u>v){[u,v]=[v,u];q=1;}if(u>t0){t0=u;a=i;sg=q;}if(v<t1)t1=v;if(t0>t1){hit=false;break;}}
  if(hit&&a>=0&&t0<best)axis(t0,a===0?sg:0,a===1?sg:0,a===2?sg:0);}
 return best;
}
/** Sphere against the level, for thrown and dropped things. */
export function bounce(p,v,r,e=.35){
 let hit=0;if(p.y<r){p.y=r;if(v.y<0){hit=-v.y;v.y*=-e;v.x*=.8;v.z*=.8;}}if(p.y>WALL_H-r&&roofed(p.x,p.z)){p.y=WALL_H-r;v.y=-Math.abs(v.y)*e;}
 for(const s of solids){if(s.off)continue;const cx=Math.max(s.x0,Math.min(s.x1,p.x)),cy=Math.max(s.y0,Math.min(s.y1,p.y)),cz=Math.max(s.z0,Math.min(s.z1,p.z)),dx=p.x-cx,dy=p.y-cy,dz=p.z-cz,d=Math.hypot(dx,dy,dz);if(d>=r||d<1e-6)continue;
  const nx=dx/d,ny=dy/d,nz=dz/d;p.x=cx+nx*r;p.y=cy+ny*r;p.z=cz+nz*r;const vn=v.x*nx+v.y*ny+v.z*nz;if(vn<0){hit=Math.max(hit,-vn);v.x-=(1+e)*vn*nx;v.y-=(1+e)*vn*ny;v.z-=(1+e)*vn*nz;v.multiplyScalar(.86);}}
 return hit;
}

// ---------- pathfinding: one flow field toward the player ----------
const C=.5;let GX=0,GZ=0,GW=1,GD=1,blocked=new Uint8Array(1),dist=new Int32Array(1),queue=new Int32Array(1);
const cell=(x,z)=>{const i=Math.floor((x-GX)/C),j=Math.floor((z-GZ)/C);return i<0||j<0||i>=GW||j>=GD?-1:j*GW+i;};
export function rebuildGrid(){const b=bounds();GX=b[0];GZ=b[1];GW=Math.ceil((b[2]-b[0])/C);GD=Math.ceil((b[3]-b[1])/C);if(blocked.length!==GW*GD){blocked=new Uint8Array(GW*GD);dist=new Int32Array(GW*GD);queue=new Int32Array(GW*GD);}for(let j=0;j<GD;j++)for(let i=0;i<GW;i++){const x=GX+(i+.5)*C,z=GZ+(j+.5)*C;let b=!roomAt(x,z)&&!doors.some(d=>Math.abs(x-d.x)<(d.axis==='z'?d.w/2:.4)&&Math.abs(z-d.z)<(d.axis==='x'?d.w/2:.4));
 if(!b)for(const s of solids){if(s.off||s.y0>1.6)continue;const dx=x-Math.max(s.x0,Math.min(s.x1,x)),dz=z-Math.max(s.z0,Math.min(s.z1,z));if(dx*dx+dz*dz<.24*.24){b=true;break;}}blocked[j*GW+i]=b?1:0;}}
function nearestFree(x,z){let c=cell(x,z);if(c>=0&&!blocked[c])return c;let best=-1,bd=9;for(let j=-4;j<=4;j++)for(let i=-4;i<=4;i++){c=cell(x+i*C,z+j*C);if(c>=0&&!blocked[c]){const d=i*i+j*j;if(d<bd*bd&&(best<0||d<bd)){bd=d;best=c;}}}return best;}
/** Walking distances to (x,z), or to the nearest of several places. */
export function flow(x,z,more=[]){dist.fill(-1);let h=0,t=0;for(const p of [{x,z},...more]){const s=nearestFree(p.x,p.z);if(s>=0&&dist[s]<0){queue[t++]=s;dist[s]=0;}}while(h<t){const c=queue[h++],i=c%GW,j=(c/GW)|0;for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const u=i+a,v=j+b;if(u<0||v<0||u>=GW||v>=GD)continue;const k=v*GW+u;if(blocked[k]||dist[k]>=0)continue;dist[k]=dist[c]+1;queue[t++]=k;}}}
export function pathStep(x,z,out){let c=nearestFree(x,z);if(c<0||dist[c]<0)return false;
 for(let step=0;step<2;step++){const i=c%GW,j=(c/GW)|0;let best=c,bd=dist[c];for(let b=-1;b<=1;b++)for(let a=-1;a<=1;a++){const u=i+a,v=j+b;if(u<0||v<0||u>=GW||v>=GD)continue;const k=v*GW+u;if(blocked[k]||dist[k]<0||(a&&b&&(blocked[j*GW+u]||blocked[v*GW+i])))continue;if(dist[k]<bd){bd=dist[k];best=k;}}c=best;}
 out.x=GX+(c%GW+.5)*C;out.z=GZ+(((c/GW)|0)+.5)*C;return true;}
export function reachable(x,z){const c=nearestFree(x,z);return c>=0&&dist[c]>=0;}
/** Clear walking line between two points, with room for shoulders. */
export function clearWalk(ax,az,bx,bz){const L=Math.hypot(bx-ax,bz-az),n=Math.ceil(L/.25);for(let i=0;i<=n;i++){const c=cell(ax+(bx-ax)*i/n,az+(bz-az)*i/n);if(c<0||blocked[c])return false;}return true;}
