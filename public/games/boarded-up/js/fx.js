// Sparks, tracers, decals, and loose objects that fall, bounce and roll.
import * as THREE from '../vendor/three.min.js';
import {raySolids,bounce,sampleLight,lit} from './level.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),t0=V(),t1=V(),q0=new THREE.Quaternion(),m0=new THREE.Matrix4(),c0=new THREE.Color(),Z=V(0,0,1),ONE=V(1,1,1);
const N=520;let scene,chips,chip=[],ci=0,tracers,tr=[],ti=0,holes,hi=0,flash,flashT=0;const rings=[];
export const bodies=[];
const inst=(g,mat,n)=>{const m=new THREE.InstancedMesh(g,mat,n);m.frustumCulled=false;m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);for(let i=0;i<n;i++){m.setMatrixAt(i,m0.makeScale(0,0,0));m.setColorAt(i,c0.set(0xffffff));}scene.add(m);return m;};
export function initFx(s){scene=s;
 chips=inst(new THREE.TetrahedronGeometry(1),new THREE.MeshBasicMaterial(),N);for(let i=0;i<N;i++)chip.push({life:0,p:V(),v:V(),s:0,g:1,r:Math.random()*6});
 tracers=inst(new THREE.BoxGeometry(.012,.012,1),new THREE.MeshBasicMaterial({transparent:true,opacity:.85,blending:THREE.AdditiveBlending,depthWrite:false}),24);for(let i=0;i<24;i++)tr.push({life:0,a:V(),d:V(),L:0,t:0});
 const poly=new THREE.CircleGeometry(1,7);holes=inst(poly,new THREE.MeshBasicMaterial({polygonOffset:true,polygonOffsetFactor:-2}),70);
 flash=new THREE.PointLight(0xffb35a,0,9,1.4);scene.add(flash);
}
export function spray(p,dir,n,color,speed=3,size=.018,grav=1,life=.55){for(let i=0;i<n;i++){const c=chip[ci];c.p.copy(p);c.v.set(Math.random()-.5,Math.random()-.5,Math.random()-.5).multiplyScalar(speed).addScaledVector(dir,speed*(.4+Math.random()*.8));c.life=c.max=life*(.6+Math.random()*.7);c.s=size*(.5+Math.random());c.g=grav;c0.set(color);c0.multiplyScalar(.75+Math.random()*.4);chips.setColorAt(ci,c0);ci=(ci+1)%N;}chips.instanceColor.needsUpdate=true;}
/** The dead are dry: hits knock dust and rags loose. */
export const dust=(p,dir,n)=>spray(p,dir,n,Math.random()<.5?0x9a917a:0x6e6552,2.5,.024,.7,.55);
export function tracer(a,b,color=0xffd68a){const t=tr[ti];t.a.copy(a);t.d.copy(b).sub(a);t.L=t.d.length();t.d.normalize();t.t=0;t.life=1;tracers.setColorAt(ti,c0.set(color));tracers.instanceColor.needsUpdate=true;ti=(ti+1)%24;}
export function decal(p,n){const s=.016+Math.random()*.01;q0.setFromUnitVectors(Z,n);holes.setMatrixAt(hi,m0.compose(t0.copy(p).addScaledVector(n,.006+hi*.00006),q0,t1.set(s,s*(.7+Math.random()*.6),1)));holes.setColorAt(hi,c0.set(0x0d0c16));holes.instanceMatrix.needsUpdate=holes.instanceColor.needsUpdate=true;hi=(hi+1)%70;}
// ash that hangs in the air and wraps around wherever you are
let ash,ashP;const AN=170,AB=[11,3.1,11];
export function initAsh(s){const g=new THREE.BufferGeometry();ashP=new Float32Array(AN*3);for(let i=0;i<AN;i++)for(let k=0;k<3;k++)ashP[i*3+k]=Math.random()*AB[k];g.setAttribute('position',new THREE.BufferAttribute(ashP,3).setUsage(THREE.DynamicDrawUsage));ash=new THREE.Points(g,new THREE.PointsMaterial({color:0xa89e8c,size:.016,transparent:true,opacity:.5,depthWrite:false}));ash.frustumCulled=false;s.add(ash);}
export function updateAsh(dt,t,h){for(let i=0;i<AN;i++){const j=i*3;ashP[j]+=Math.sin(t*.4+i)*.07*dt;ashP[j+1]-=(.05+(i%7)*.012)*dt;ashP[j+2]+=Math.cos(t*.33+i*1.7)*.07*dt;if(ashP[j+1]<0)ashP[j+1]+=AB[1];for(const [k,c] of [[0,h.x],[2,h.z]]){const o=ashP[j+k]-c+AB[k]/2;ashP[j+k]-=Math.floor(o/AB[k])*AB[k];}}ash.geometry.attributes.position.needsUpdate=true;}
export function muzzle(p,power=1,color=0xffb35a){flash.position.copy(p);flash.color.set(color);flash.intensity=7*power;flashT=.055;spray(p,t1.set(0,0,0),3,color,1.4,.022,0,.07);}
export function ring(p,color,r=2.5){const m=new THREE.Mesh(new THREE.IcosahedronGeometry(1,1),new THREE.MeshBasicMaterial({color,transparent:true,opacity:.6,wireframe:false,blending:THREE.AdditiveBlending,depthWrite:false}));m.position.copy(p);scene.add(m);rings.push({m,r,t:0});flash.position.copy(p);flash.color.set(color);flash.intensity=40;flashT=.16;}

/** Adds a loose object. r is its collision radius. */
export function addBody(obj,p,v,{r=.03,life=12,spin=6,onHit=null,kind='junk',heavy=0}={}){
 const b={obj,p:p.clone(),v:v.clone(),w:V((Math.random()-.5)*spin,(Math.random()-.5)*spin,(Math.random()-.5)*spin),q:obj.quaternion.clone(),r,life,onHit,kind,heavy,held:false,rest:0};obj.position.copy(p);if(obj.parent!==scene)scene.add(obj);bodies.push(b);
 const loose=bodies.filter(x=>x.kind==='junk');if(loose.length>42)removeBody(loose[0]);return b;}
export function removeBody(b){const i=bodies.indexOf(b);if(i>=0)bodies.splice(i,1);b.obj.parent?.remove(b.obj);b.gone=true;}
const casing=new THREE.CylinderGeometry(.006,.006,.022,5),shell=new THREE.CylinderGeometry(.01,.01,.05,6);casing.rotateX(Math.PI/2);shell.rotateX(Math.PI/2);let brass,red;
export function eject(p,right,big){brass??=new THREE.MeshLambertMaterial({color:0xf2b84b,emissive:0x6b4a14,flatShading:true});red??=new THREE.MeshLambertMaterial({color:0xa83e30,emissive:0x3a1510,flatShading:true});addBody(new THREE.Mesh(big?shell:casing,big?red:brass),p,t0.copy(right).multiplyScalar(1.4+Math.random()).add(t1.set(0,1.5+Math.random(),0)),{r:.008,life:3.5,spin:30});}

export function updateFx(dt){
 if(flashT>0){flashT-=dt;if(flashT<=0)flash.intensity=0;}
 for(let i=0;i<N;i++){const c=chip[i];if(c.life<=0)continue;c.life-=dt;if(c.life<=0){chips.setMatrixAt(i,m0.makeScale(0,0,0));continue;}c.v.y-=9*c.g*dt;c.p.addScaledVector(c.v,dt);if(c.p.y<.01){c.p.y=.01;c.v.multiplyScalar(.3);}q0.set(Math.sin(c.r+c.life*9),Math.cos(c.r),.3,.5).normalize();m0.compose(c.p,q0,t1.setScalar(c.s*Math.min(1,c.life/c.max*2)));chips.setMatrixAt(i,m0);}chips.instanceMatrix.needsUpdate=true;
 for(let i=0;i<24;i++){const t=tr[i];if(t.life<=0)continue;t.t+=dt*160;const len=Math.min(2.2,t.L*.5);if(t.t>t.L){t.life=0;tracers.setMatrixAt(i,m0.makeScale(0,0,0));continue;}q0.setFromUnitVectors(Z,t.d);m0.compose(t0.copy(t.a).addScaledVector(t.d,Math.min(t.L-len/2,t.t+len/2)),q0,t1.set(1,1,len));tracers.setMatrixAt(i,m0);}tracers.instanceMatrix.needsUpdate=true;
 for(let i=rings.length-1;i>=0;i--){const r=rings[i];r.t+=dt*3.2;r.m.scale.setScalar(.1+r.r*Math.sqrt(Math.min(1,r.t)));r.m.material.opacity=.55*(1-r.t);if(r.t>=1){scene.remove(r.m);r.m.geometry.dispose();r.m.material.dispose();rings.splice(i,1);}}
 for(let i=bodies.length-1;i>=0;i--){const b=bodies[i];if(b.held)continue;if(b.life!==Infinity){b.life-=dt;if(b.life<=0){b.onEnd?.(b);removeBody(b);continue;}if(b.life<.4&&b.kind==='junk')b.obj.scale.setScalar(Math.max(.01,b.life/.4));}
  if(b.sleep)continue;b.v.y-=9.8*dt;const sp=b.v.length(),n=Math.max(1,Math.ceil(sp*dt/Math.max(.03,b.r)));let hit=0;for(let k=0;k<Math.min(n,12);k++){b.p.addScaledVector(b.v,dt/Math.min(n,12));hit=Math.max(hit,bounce(b.p,b.v,b.r));}
  b.onMove?.(b,sp);if(b.gone)continue;if(hit>.9)b.onHit?.(b,hit);if(b.gone)continue;if(hit)b.w.multiplyScalar(.7);
  const a=b.w.length()*dt;if(a>1e-5){q0.setFromAxisAngle(t0.copy(b.w).normalize(),a);b.q.premultiply(q0);}
  b.obj.position.copy(b.p);b.obj.quaternion.copy(b.q);if(b.mat&&(b.tick=(b.tick||0)+1)%6===1)sampleLight(b.p.x,b.p.z,b.mat.userData.bake.value);
  if(sp<.16&&b.p.y<b.r+.03){if((b.rest+=dt)>.5)b.sleep=true;}else b.rest=0;}
}
export function wallHit(o,d,max){const n=V(),t=raySolids(o,d,max,n);return {t,n,p:o.clone().addScaledVector(d,t)};}
