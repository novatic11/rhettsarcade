// The headset's interface is made of things: planks on chains you can punch or point at, and a gauge with real bolts.
import * as THREE from '../vendor/three.min.js';
import {plank,plate,paint,PAINT} from './scrap.js';
import {addBody} from './fx.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
// Lit by its own soft light so it stays readable in the dark. Drawn after the fade at the edges of sight, with normal depth.
const VS='varying vec2 u;varying vec3 n,w,k;void main(){mat4 m=modelMatrix;k=vec3(1.);\n#ifdef USE_INSTANCING\nm=m*instanceMatrix;\n#endif\n#ifdef USE_INSTANCING_COLOR\nk=instanceColor;\n#endif\nu=uv;n=mat3(m)*normal;vec4 p=m*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}';
const FS='uniform sampler2D map;uniform vec3 tint;uniform float hot;varying vec2 u;varying vec3 n,w,k;void main(){vec3 q=normalize(n);float f=abs(dot(q,normalize(cameraPosition-w)));float l=.34+.42*max(q.y,0.)+.5*f*f+.1*q.x;vec3 c=texture2D(map,u).rgb*tint*k*l*(1.+hot*.75)+hot*vec3(.05,.02,.0);gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}';
const blank=()=>{const c=document.createElement('canvas');c.width=c.height=2;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,2,2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;return t;};
let white;export const solid=(map,tint=0xffffff)=>new THREE.ShaderMaterial({vertexShader:VS,fragmentShader:FS,transparent:true,uniforms:{map:{value:map||(white??=blank())},tint:{value:new THREE.Color(tint)},hot:{value:0}}});
function canvasTex(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;t.redraw=f=>{const x=c.getContext('2d');x.clearRect(0,0,w,h);f(x,w,h);t.needsUpdate=true;};if(fn)t.redraw(fn);return t;}
const texes=new Map(),tex=(key,w,h,fn)=>{if(!texes.has(key))texes.set(key,canvasTex(w,h,fn));return texes.get(key);};
/** A box whose front carries the picture, whose edges carry end grain and whose ends are broken off unevenly. */
const geos=new Map();function slab(w,h,d,rough=0){const key=[w,h,d,rough].join();if(geos.has(key))return geos.get(key);const g=new THREE.BoxGeometry(w,h,d,rough?6:1,rough?2:1,1).toNonIndexed(),p=g.attributes.position,u=g.attributes.uv;
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),front=Math.floor(i/3)*3,nz=g.attributes.normal.getZ(i);if(nz<.5)u.setXY(i,x/w+.5,.05+.06*(z/d+.5));if(rough){const s=Math.sin(x*91.7+y*57.3)*43758.5,r=s-Math.floor(s),edge=Math.abs(Math.abs(x)-w/2)<1e-5;p.setXYZ(i,edge?x-Math.sign(x)*r*rough:x,y+(r-.5)*h*.07,z+(z>0?(r-.5)*d*.18:0));}}
 g.computeVertexNormals();geos.set(key,g);return g;}
export class Spring{constructor(k=420,c=20){this.k=k;this.c=c;this.x=0;this.v=0;this.to=0;}step(dt){dt=Math.min(dt,.033);for(let i=0;i<2;i++){this.v+=((this.to-this.x)*this.k-this.v*this.c)*dt/2;this.x+=this.v*dt/2;}return this.x;}}
/** One board or plate that gives, tilts and springs back. */
class Piece{
 constructor(w,h,d,map,rough=0){this.w=w;this.h=h;this.d=d;this.mat=solid(map);this.g=new THREE.Mesh(slab(w,h,d,rough),this.mat);this.g.renderOrder=100;this.z=new Spring(520,30);this.ry=new Spring(420,34);this.rx=new Spring(420,34);this.rz=new Spring(300,30);this.home=V();this.lean=0;this.hot=0;this.warm=0;}
 hit(f,x=0,y=0){this.z.v-=f*.75;this.ry.v+=x/this.w*f*6;this.rx.v-=y/this.h*f*2;this.rz.v+=x/this.w*f*.5;}
 step(dt){this.z.to=this.hot?.012:0;if(this.push!=null){this.z.x=this.push;this.z.v=0;}const g=this.g;g.position.set(this.home.x,this.home.y,this.home.z+clamp(this.z.step(dt),-.035,.05));g.rotation.set(clamp(this.rx.step(dt),-.5,.5),clamp(this.ry.step(dt),-.35,.35),this.lean+clamp(this.rz.step(dt),-.3,.3));this.warm+=((this.hot?1:0)-this.warm)*Math.min(1,dt*16);this.mat.uniforms.hot.value=this.warm*.6;}
}
const twoLine=(t,sub)=>tex('s'+t+sub,1024,150,(x,w,h)=>{plank(x,-8,0,w+16,h,{seed:t.length+4,ragged:0,dark:1.2});paint(x,t,w/2,h*.34,h*.4,PAINT.old,{max:w*.84});paint(x,sub,w/2,h*.74,h*.27,PAINT.bone,{max:w*.88});});
const label=(t,s,hot)=>tex('p'+t+s,1024,s>.06?128:80,(x,w,h)=>{plank(x,-8,0,w+16,h,{seed:t.length+3,ragged:0,dark:1.25});paint(x,t,w/2,h/2+2,h*.62,PAINT.bone,{max:w*.84});});
const keyTex=(t,r)=>tex('k'+t,Math.round(128*Math.max(1,r)),128,(x,w,h)=>{plank(x,-8,0,w+16,h,{seed:t.charCodeAt(0)%17+2,ragged:0,nails:false,dark:1.15});paint(x,t,w/2,h/2+4,t.length>1?50:82,PAINT.bone,{max:w*.84});});
const leftLabel=(t,s)=>tex('l'+t+s,1024,Math.round(s*1950),(x,w,h)=>{plank(x,-8,0,w+16,h,{seed:t.length+6,ragged:0,dark:1.15});paint(x,t,56,h/2+2,h*.56,PAINT.bone,{align:'left',max:w*.64});});
const valueTex=(t,s)=>tex('v'+t+s,320,Math.round(s*1850),(x,w,h)=>{plate(x,-4,-4,w+8,h+8,{seed:t.length+2,rivets:false,dark:.8});paint(x,t,w/2,h/2+2,h*.58,PAINT.old,{max:w*.88});});
/** A board hanging from two chains. It drops in, gives a little when struck and settles at once, and comes apart when it is done with. */
export class Board{
 constructor(scene){this.scene=scene;this.root=new THREE.Group();this.hang=new THREE.Group();this.root.add(this.hang);this.root.visible=false;scene.add(this.root);this.pieces=[];this.rows=[];this.open=false;this.drop=new Spring(260,30);this.sway=new Spring(170,24);this.twist=new Spring(170,24);this.touch={};this.fire=null;this.t=0;
  this.beam=new THREE.Mesh(new THREE.BoxGeometry(.003,.003,1).translate(0,0,-.5),solid(null,0xc2562e));this.beam.renderOrder=101;this.beam.visible=false;scene.add(this.beam);this.iron=solid(null,0x6a645a);this.post=solid(tex('post',64,512,(x,w,h)=>{x.rotate(Math.PI/2);plank(x,0,-w,h,w,{seed:5,nails:false,dark:.7});}));}
 /** rows: {t, v:()=>text, fn, big, lines} ; the first plate is the title */
 show({title,color=PAINT.old,note,plain,rows,at,face,scale=1,width=.6,still=false}){
  this.clear();this.open=true;this.root.visible=true;this.t=0;this.rows=[];const add=(p,y,z=0)=>{p.home.set(0,y,z);this.hang.add(p.g);this.pieces.push(p);return p;};
  const hs=rows.map(r=>r.keys?.05:r.sub?.088:r.big?.074:r.mid?.058:.0405),noteH=note?.018+note.length*.023:0,total=.085+(note?noteH+.006:0)+hs.reduce((a,b)=>a+b+.005,0);let y=-.34;const top=y+.03;
  for(const s of [-1,1]){const post=new THREE.Mesh(slab(.034,total+.06,.014),this.post);post.position.set(s*width*.36,y-total/2+.01,-.017);post.renderOrder=100;this.hang.add(post);for(let i=0;i<13;i++){const l=new THREE.Mesh(slab(.011,.03,.004),this.iron);l.position.set(s*width*.36,top+i*.026,-.012);l.rotation.y=i%2?1.57:0;l.renderOrder=100;this.hang.add(l);}}
  if(title){const p=add(new Piece(width*.66,.074,.012,tex('t'+title,640,120,(x,w,h)=>{plate(x,-3,-3,w+6,h+6,{seed:title.length,dark:.85});paint(x,title,w/2,h/2+4,h*.66,color,{max:w*.8});})),y-.037,.004);p.lean=.018;}y-=.085;
  if(note){const tx=add(new Piece(width,noteH,.014,canvasTex(1024,Math.round(1024*noteH/width)),.012),y-noteH/2).mat.uniforms.map.value;this.setNote=note=>tx.redraw((x,w,h)=>{plank(x,-8,0,w+16,h,{seed:8,ragged:0});note.forEach((l,i)=>paint(x,l,w/2,h*(i+.5)/note.length+2,h/note.length*.72,i&&!plain?PAINT.old:PAINT.bone,{max:w*.9}));});this.setNote(note);y-=noteH+.006;}
  rows.forEach((r,i)=>{if(r.keys){const sum=r.keys.reduce((a,k)=>a+(k.w||1),0),u=Math.min(.06,width/sum)*(sum<5?9:1),un=Math.min(u,width/sum);let x=-un*sum/2;for(const k of r.keys){const w=un*(k.w||1),q=add(new Piece(w-.005,hs[i]-.003,.016,keyTex(k.t,w/hs[i]),.003),y-hs[i]/2);q.home.x=x+w/2;q.lean=(Math.random()-.5)*.03;q.row=k;this.rows.push(q);x+=w;}y-=hs[i]+.005;return;}
   const h=hs[i],p=add(new Piece(width,h,.016,r.v?leftLabel(r.t,h):r.sub?twoLine(r.t,r.sub):label(r.t,h),.016),y-h/2);p.lean=((i*37%7)-3)*.0022;p.row=r;if(r.v){const tag=p.tag=new THREE.Mesh(slab(.15,h*.84,.007),solid(valueTex(r.val=r.v(),h)));tag.position.set(width/2-.105,0,.0125);tag.renderOrder=100;p.g.add(tag);p.flip=0;}this.rows.push(p);y-=h+.005;});
  this.root.position.copy(at);this.root.scale.setScalar(scale);this.root.lookAt(face);this.hang.position.y=.34+total/2;this.top=this.hang.position.y;
  this.drop.x=still?0:.07;this.drop.v=0;this.sway.x=still?0:-.05;this.sway.v=this.twist.x=this.twist.v=0;if(!still){this.ptr=null;this.old=true;this.touch={};sfx('wood',at);}this.fire=null;if(still)this.t=.5;}
 clear(){for(const c of [...this.hang.children])this.hang.remove(c);this.pieces=[];this.rows=[];}
 /** The boards fall off their chains. quiet just puts them away. */
 close(quiet,from){if(!this.open)return;this.open=false;this.beam.visible=false;this.root.visible=false;if(!quiet){this.root.updateMatrixWorld(true);const away=V(0,0,-1).applyQuaternion(this.root.quaternion);for(const p of this.pieces){if(!p.g.parent)continue;p.mat.uniforms.hot.value=0;this.scene.attach(p.g);const v=away.clone().multiplyScalar(.5+Math.random()*.9).add(V((Math.random()-.5)*.9,.5+Math.random()*.6,(Math.random()-.5)*.9));addBody(p.g,p.g.position.clone(),v,{r:.02,life:3.5,spin:7,onHit:(b,s)=>s>1&&Math.random()<.4&&sfx('wood',b.p)});}}this.clear();}
 knock(f,x=0){this.sway.v-=f*.3;this.twist.v+=x*f;}
 press(p,h,x=0,y=0){p.hit(2.2,x,y);this.knock(.35,x);sfx('wood',h.pos);h.pulse(.9,45);this.by=h;if(p.row?.fn)this.fire={p,t:.09};}
 /** The button this hand is pointing at, if any. */
 over(h,any){if(!this.open||!h?.seen)return null;const inv=this.hang.matrixWorld.clone().invert(),a=h.pos.clone().applyMatrix4(inv),b=V(0,0,-1).applyQuaternion(h.aim).add(h.pos).applyMatrix4(inv).sub(a),t=b.z<-.01?(.008-a.z)/b.z:-1;if(t<0||t>2.2)return null;const x=a.x+b.x*t,y=a.y+b.y*t;return this.pieces.find(p=>(any||p.row?.fn)&&Math.abs(x-p.home.x)<p.w/2+.012&&Math.abs(y-p.home.y)<p.h/2+.004)||null;}
 /** A bullet through a board counts as pressing it. */
 shoot(o,d,h){if(!this.open||this.t<.5)return false;const inv=this.hang.matrixWorld.clone().invert(),a=o.clone().applyMatrix4(inv),b=o.clone().add(d).applyMatrix4(inv).sub(a),t=b.z<-.01?(.008-a.z)/b.z:-1;if(t<0)return false;const x=a.x+b.x*t,y=a.y+b.y*t,p=this.pieces.find(p=>Math.abs(x-p.home.x)<p.w/2&&Math.abs(y-p.home.y)<p.h/2);if(!p)return false;this.press(p,h,x,y-p.home.y);return true;}
 run(p){p.row.fn();if(!this.open)return;for(const q of this.rows)if(q.row.v){const v=q.row.v();if(v!==q.row.val){q.row.val=v;q.flip=1;q.turned=false;sfx('clink',this.root.position);}}}
 /** hands: list of {seen,pos,aim,vel,b,p,pulse}; main hand first. Returns true while a hand is close enough to touch. */
 step(dt,hands,touchOnly=false){
  if(!this.open)return false;this.t+=dt;this.hang.position.y=this.top+this.drop.step(dt);this.hang.rotation.x=this.sway.step(dt);this.hang.rotation.y=this.twist.step(dt);this.root.updateMatrixWorld(true);
  const inv=this.hang.matrixWorld.clone().invert(),sc=this.root.scale.x;let hot=null,hotD=9,close=null,front=.008;for(const p of this.pieces)p.push=null;
  const at=(x,y)=>this.pieces.find(p=>Math.abs(x-p.home.x)<p.w/2&&Math.abs(y-p.home.y)<p.h/2+.003);
  // fingers and fists
  hands.forEach(h=>{if(!h.seen)return;const tip=h.pos.clone().add(V(0,0,-.075).applyQuaternion(h.aim)).applyMatrix4(inv),k=this.touch[h.side]??={z:tip.z,p:null,ready:false};if(this.t>.3&&this.root.worldToLocal(h.pos.clone()).z>.1)k.ready=true;// a hand left over from the last board has to come back out first
  
   if(k.p){const d=tip.z-front;if(d>.012||Math.abs(tip.y-k.p.home.y)>k.p.h||Math.abs(tip.x-k.p.home.x)>k.p.w/2+.03||d<-.16)k.p=null;else{k.p.push=clamp(d,-.03,.012);k.p.ry.x+=(clamp((tip.x-k.p.home.x)/k.p.w*.3,-.2,.2)-k.p.ry.x)*Math.min(1,dt*20);if(d<-.018&&!k.done){k.done=true;this.press(k.p,h,tip.x-k.p.home.x,tip.y-k.p.home.y);}}}
   else if(k.ready&&k.z>front&&tip.z<=front&&this.t>.45){const p=at(tip.x,tip.y);if(p){const s=clamp(h.vel.length(),.2,4);k.p=p;k.done=false;p.hit(s*.5,tip.x-p.home.x,tip.y-p.home.y);this.knock(s*.28,tip.x);h.pulse(clamp(s*.3,.25,1),25);sfx(p.row?'tick':'clink',h.pos);if(s>1.8)sfx('wood',h.pos);}}
   if(tip.z>-.05&&tip.z<.14&&Math.abs(tip.x)<.36){const p=at(tip.x,tip.y);const dz=Math.abs(tip.z-front);if(h===(this.ptr||hands[0])&&dz<.09)close=h;if(p?.row?.fn&&dz<.09&&dz<hotD){hot=p;hotD=dz;}}k.z=tip.z;});
  // or point and pull the trigger, with either hand
  if(!touchOnly)for(const h of hands)if(h.seen&&h.b.trig>.6&&!(h.p.trig>.6)&&this.ptr&&h!==this.ptr){this.ptr=h;this.old=!this.over(h);}this.ptr??=hands[0];if(!touchOnly&&!this.over(this.ptr)){const q=hands.find(q=>q!==this.ptr&&this.over(q));if(q){this.ptr=q;this.old=q.b.trig>.6;}}const h=touchOnly?null:this.ptr.seen?this.ptr:hands.find(q=>q.seen);this.beam.visible=!!h&&!close&&(!this.shy||!!this.over(h));
  if(h&&!close){const o=h.pos.clone().applyMatrix4(inv),d=V(0,0,-1).applyQuaternion(h.aim).add(h.pos).applyMatrix4(inv).sub(o),t=d.z<-.01?(front-o.z)/d.z:-1,x=o.x+d.x*t,y=o.y+d.y*t,p=t>0?at(x,y):null;this.beam.position.copy(h.pos);this.beam.quaternion.copy(h.aim);this.beam.scale.z=p?t:1.2;if(p?.row?.fn&&hotD>.05)hot=p;const on=h.b.trig>.6;if(on&&!this.old&&p){if(p.row?.fn)this.press(p,h,x-p.home.x,y-p.home.y);else{p.hit(1.5,x,0);this.knock(.3,x);sfx('clink',h.pos);}}this.old=on;}
  if(hot!==this.hot){if(hot){(h||hands[0]).pulse(.18,12);sfx('tick',this.root.position);}this.hot=hot;}
  for(const p of this.pieces){p.hot=p===hot;p.step(dt);if(p.flip>0){p.flip=Math.max(0,p.flip-dt*3.6);if(p.flip<.5&&!p.turned){p.turned=true;p.tag.material.uniforms.map.value=valueTex(p.row.val,p.h);}p.tag.rotation.x=p.flip>.5?-(1-p.flip)*Math.PI:p.flip*Math.PI;p.tag.position.z=.0125+Math.sin(p.flip*Math.PI)*.018;}}
  if(this.fire&&(this.fire.t-=dt)<=0){const p=this.fire.p;this.fire=null;this.run(p);}
  return !!close;}
}
/** The wrist gauge: sixteen bolts for health that sink as you are hurt, and a loose plate for points and ammo. */
export class Gauge{
 constructor(){const g=this.g=new THREE.Group();g.visible=false;const iron=solid(null,0x4b4742);
  const rim=new THREE.Mesh(new THREE.CylinderGeometry(.043,.047,.011,10).rotateX(Math.PI/2),iron),lip=new THREE.Mesh(new THREE.TorusGeometry(.0445,.0026,5,20),solid(null,0x7a4a30));lip.position.z=.0055;const well=new THREE.Mesh(new THREE.CircleGeometry(.0315,20),solid(null,0x14110e));well.position.z=.0058;
  this.tex=canvasTex(256,256);this.face=new THREE.Group();this.plate=new THREE.Mesh(new THREE.CylinderGeometry(.0295,.0295,.004,14).rotateX(Math.PI/2),solid(null,0x5a4a3c));const pic=new THREE.Mesh(new THREE.CircleGeometry(.0292,14),solid(this.tex));pic.position.z=.0021;this.face.add(this.plate,pic);
  this.bolts=new THREE.InstancedMesh(new THREE.CylinderGeometry(.0034,.0042,.007,6).rotateX(Math.PI/2),solid(null),16);this.bolts.frustumCulled=false;this.up=Array.from({length:16},()=>new Spring(600,16));for(let i=0;i<16;i++)this.bolts.setColorAt(i,new THREE.Color(1,1,1));g.add(rim,lip,well,this.face,this.bolts);
  this.z=new Spring(500,13);this.rx=new Spring(420,26);this.ry=new Spring(420,26);this.flip=0;this.last={};this.hp=1;}
 set(s,hp,draw){const o=this.last;if(s.points!==o.points&&o.points!==undefined){this.z.v+=s.points>o.points?.16:-.12;this.ry.v+=s.points>o.points?2.5:-4;}if(s.mag!==o.mag)this.rx.v+=3.2;if(hp<this.hp-.001){this.rx.v+=(Math.random()-.5)*6;this.ry.v+=(Math.random()-.5)*6;}if(!!s.msg!==!!o.msg||s.msg&&s.msg!==o.msg){this.flip=1;this.next=draw;}else if(this.flip>.5)this.next=draw;else this.tex.redraw(draw);this.hp=hp;this.last=s;}
 step(dt){const f=this.face;this.flip=Math.max(0,this.flip-dt*3.4);if(this.flip<=.5&&this.next){this.tex.redraw(this.next);this.next=null;}const a=this.flip>.5?-(1-this.flip)*Math.PI:this.flip*Math.PI;f.position.z=.0075+clamp(this.z.step(dt),-.003,.012)+Math.sin(this.flip*Math.PI)*.03;f.rotation.set(clamp(this.rx.step(dt),-.35,.35)+a,clamp(this.ry.step(dt),-.35,.35),0);
  const n=Math.ceil(this.hp*16-.01),m=new THREE.Matrix4(),c=new THREE.Color();for(let i=0;i<16;i++){const s=this.up[i],on=i<n;s.to=on?.0035:-.0035;const A=Math.PI/2-i/16*Math.PI*2,z=s.step(dt);m.makeTranslation(Math.cos(A)*.0375,Math.sin(A)*.0375,.0055+clamp(z,-.004,.008));this.bolts.setMatrixAt(i,m);this.bolts.setColorAt(i,c.set(!on?0x2a1a14:this.hp<.42?0xe0562a:0xe8dcb8));}this.bolts.instanceMatrix.needsUpdate=true;this.bolts.instanceColor.needsUpdate=true;}
}
