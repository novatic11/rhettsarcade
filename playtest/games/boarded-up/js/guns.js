// Low-poly weapons and hands. Weapon space: the grip is the origin, -Z is forward, +Y is up.
import * as THREE from '../vendor/three.min.js';
import {Builder} from './level.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
const DARK=0x2b2f3d,STEEL=0x59627a,LIGHT=0x9aa6bd,WOOD=0xa8623a,WOOD2=0x824527,TAN=0xd9a05b,BLACK=0x191b26,BRASS=0xf2b84b,RED=0xa83e30,TEAL=0x5c6a5c,PINK=0xc8a050;
/** A box with its long edges cut off, running along Z. */
function bar(b,w,h,d,x,y,z,color,cut=.22){const c=Math.min(w,h)*cut,W=w/2,H=h/2,s=new THREE.Shape([[-W+c,-H],[W-c,-H],[W,-H+c],[W,H-c],[W-c,H],[-W+c,H],[-W,H-c],[-W,-H+c]].map(p=>new THREE.Vector2(...p))),g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false});g.translate(x,y,z-d/2);b.geo(g,new THREE.Matrix4(),color);}
/** Side outline [[forward,up],…] with thickness. */
const side=(b,pts,w,color,x=0)=>b.prism(x,0,0,pts.map(p=>[-p[0],p[1]]).reverse().map(p=>[-p[0],p[1]]),w,color,Math.PI);
const tube=(b,r,d,x,y,z,color,seg=8)=>b.cyl(x,y,z,r,r,d,color,seg,Math.PI/2);
const part=(root,mat,fn)=>{const b=new Builder();fn(b);const g=new THREE.Group();g.add(new THREE.Mesh(b.build(),mat));root.add(g);return g;};
const grip=(b,c=DARK,w=.032)=>side(b,[[.028,.035],[-.034,.035],[-.062,-.085],[-.004,-.1],[.016,-.03]],w,c);
const guard=(b,z=-.045)=>{b.box(0,-.028,z-.008,.01,.006,.05,BLACK);b.box(0,-.008,z-.034,.01,.04,.006,BLACK);};

const MODELS={
 pistol(r,m){
  part(r,m,b=>{grip(b,0x6b3f2c);bar(b,.03,.03,.17,0,.035,-.06,STEEL);guard(b);b.box(0,-.088,.033,.034,.012,.06,BLACK);for(let i=0;i<3;i++)b.box(0,-.03-i*.018,.014+i*.011,.036,.01,.05,0xa39a80,0,.25);});
  const slide=part(r,m,b=>{bar(b,.034,.034,.205,0,.066,-.062,LIGHT);for(let i=0;i<4;i++)b.box(0,.066,.008+i*.008,.036,.026,.003,DARK);b.box(0,.087,-.155,.005,.009,.008,RED);b.box(-.009,.087,.03,.006,.009,.008,BLACK);b.box(.009,.087,.03,.006,.009,.008,BLACK);});
  const mag=part(r,m,b=>{side(b,[[.008,.02],[-.022,.02],[-.05,-.092],[-.016,-.1]],.02,BLACK);b.box(0,.022,.005,.01,.008,.022,BRASS);});
  return {slide,mag,travel:.045,muzzle:V(0,.066,-.17),well:V(0,-.1,.03),rack:V(0,.07,.03),sight:.094,eject:V(.02,.07,-.03)};},
 revolver(r,m){
  part(r,m,b=>{grip(b,WOOD,.036);bar(b,.03,.05,.07,0,.045,.005,LIGHT);tube(b,.014,.2,0,.066,-.175,LIGHT);b.box(0,.042,-.16,.018,.022,.17,STEEL);b.box(0,.088,-.262,.006,.014,.016,RED);b.box(0,.083,0,.014,.01,.02,DARK);guard(b);b.box(0,.01,-.045,.024,.01,.08,STEEL);});
  const mag=part(r,m,b=>{tube(b,.031,.055,0,.046,-.05,STEEL,6);for(let i=0;i<6;i++)tube(b,.007,.058,Math.cos(i*1.047)*.019,.046+Math.sin(i*1.047)*.019,-.05,BRASS,5);});
  const slide=part(r,m,b=>b.box(0,.078,.045,.01,.03,.012,DARK,0,.4));
  return {slide,mag,travel:.012,cyl:true,muzzle:V(0,.066,-.28),well:V(0,.04,-.05),rack:V(0,.07,.05),sight:.097,eject:V(.03,.05,-.05)};},
 shotgun(r,m){
  part(r,m,b=>{side(b,[[.02,.05],[-.06,.05],[-.2,.02],[-.34,.02],[-.34,-.11],[-.3,-.115],[-.08,-.045],[-.02,-.03]],.036,WOOD);b.box(0,-.045,.345,.038,.14,.014,BLACK);bar(b,.042,.07,.2,0,.045,-.09,STEEL);tube(b,.014,.44,0,.067,-.4,DARK);tube(b,.013,.38,0,.032,-.37,STEEL);b.box(0,.085,-.61,.006,.01,.01,BRASS);b.box(.022,.05,-.09,.004,.028,.07,BLACK);guard(b,-.03);});
  const slide=part(r,m,b=>{bar(b,.05,.048,.16,0,.03,-.37,WOOD2);for(let i=0;i<6;i++)b.box(0,.03,-.31-i*.023,.053,.04,.006,WOOD);});
  const mag=part(r,m,()=>{});
  return {slide,mag,travel:.09,muzzle:V(0,.067,-.63),well:V(0,.01,-.1),fore:V(0,.02,-.37),rack:V(0,.02,-.37),sight:.096,eject:V(.03,.05,-.09)};},
 carbine(r,m){
  part(r,m,b=>{side(b,[[.03,.05],[-.05,.05],[-.18,.015],[-.33,.015],[-.33,-.115],[-.29,-.115],[-.1,-.05],[-.03,-.065],[.0,-.01]],.036,WOOD);side(b,[[.34,.05],[.34,.02],[.1,-.002],[-.02,.005],[-.02,.05]],.042,WOOD);bar(b,.03,.03,.22,0,.062,-.06,STEEL);tube(b,.011,.34,0,.066,-.43,DARK);b.box(0,.085,-.57,.005,.026,.01,DARK);bar(b,.03,.032,.16,0,.108,-.05,BLACK);tube(b,.02,.03,0,.108,-.14,BLACK);guard(b);});
  const slide=part(r,m,b=>{b.box(.015,.07,-.03,.02,.018,.07,LIGHT);b.cyl(.036,.066,-.02,.006,.006,.035,LIGHT,6,0,Math.PI/2);});
  const mag=part(r,m,b=>side(b,[[.125,.01],[.065,.01],[.06,-.085],[.125,-.085]],.026,BLACK));
  return {slide,mag,travel:.05,muzzle:V(0,.066,-.6),well:V(0,-.03,-.095),fore:V(0,.01,-.27),rack:V(.03,.066,-.02),sight:.135,eject:V(.03,.07,-.05)};},
 smg(r,m){
  part(r,m,b=>{grip(b,BLACK);bar(b,.044,.07,.25,0,.055,-.07,TEAL);tube(b,.014,.1,0,.058,-.24,DARK);tube(b,.02,.05,0,.058,-.27,BLACK);bar(b,.03,.05,.06,0,.0,-.1,DARK);b.box(0,.098,-.17,.006,.02,.01,BLACK);b.box(0,.096,.03,.022,.014,.01,BLACK);side(b,[[-.05,.075],[-.25,.075],[-.25,-.05],[-.228,-.05],[-.228,.05],[-.05,.05]],.014,DARK);side(b,[[.175,.025],[.145,.025],[.14,-.05],[.175,-.05]],.028,BLACK);guard(b);});
  const slide=part(r,m,b=>b.cyl(-.03,.07,-.1,.007,.007,.03,LIGHT,6,0,Math.PI/2));
  const mag=part(r,m,b=>side(b,[[.118,.02],[.085,.02],[.088,-.17],[.122,-.165]],.022,STEEL));
  return {slide,mag,travel:.06,muzzle:V(0,.058,-.3),well:V(0,-.04,-.1),fore:V(0,-.01,-.16),rack:V(-.03,.07,-.1),sight:.11,eject:V(.03,.06,-.06)};},
 ar(r,m){
  part(r,m,b=>{grip(b,BLACK);bar(b,.04,.066,.22,0,.045,-.06,0x4b5a4a);bar(b,.046,.05,.24,0,.056,-.3,0x5d7058);tube(b,.01,.16,0,.058,-.48,DARK);tube(b,.015,.05,0,.058,-.55,BLACK);side(b,[[-.05,.07],[-.13,.07],[-.29,.075],[-.29,-.06],[-.26,-.06],[-.15,.03],[-.05,.03]],.034,0x5d7058);b.box(0,.083,-.06,.022,.01,.22,BLACK);bar(b,.034,.04,.07,0,.112,-.06,BLACK);b.box(0,.114,-.097,.022,.024,.003,RED);b.box(0,.1,-.4,.006,.03,.008,BLACK);guard(b);});
  const slide=part(r,m,b=>b.box(0,.072,.062,.05,.012,.018,LIGHT));
  const mag=part(r,m,b=>{side(b,[[.118,.01],[.06,.01],[.066,-.075],[.088,-.14],[.142,-.125],[.122,-.07]],.024,TAN);});
  return {slide,mag,travel:.055,muzzle:V(0,.058,-.58),well:V(0,-.03,-.09),fore:V(0,.03,-.3),rack:V(0,.072,.062),sight:.114,eject:V(.03,.05,-.06)};},
 lmg(r,m){
  part(r,m,b=>{grip(b,BLACK);bar(b,.058,.085,.3,0,.05,-.09,0x5a5140);tube(b,.014,.4,0,.062,-.42,DARK);for(let i=0;i<5;i++)tube(b,.021,.018,0,.062,-.29-i*.045,STEEL);tube(b,.02,.05,0,.062,-.62,BLACK);side(b,[[-.06,.08],[-.3,.075],[-.3,-.07],[-.26,-.07],[-.16,.01],[-.06,.01]],.04,WOOD2);b.box(0,.12,-.09,.012,.045,.012,STEEL);b.box(0,.145,-.09,.014,.014,.12,STEEL);b.box(0,.098,-.48,.006,.04,.01,BLACK);b.box(0,-.01,-.34,.02,.05,.03,BLACK);guard(b);});
  const slide=part(r,m,b=>b.cyl(.042,.06,-.02,.008,.008,.04,LIGHT,6,0,Math.PI/2));
  const mag=part(r,m,b=>{bar(b,.1,.1,.11,-.02,-.05,-.12,0x6a7a48);b.box(-.03,.03,-.12,.02,.07,.05,BRASS);});
  return {slide,mag,travel:.07,muzzle:V(0,.062,-.65),well:V(-.02,-.05,-.12),fore:V(0,.01,-.3),rack:V(.05,.06,-.02),sight:.125,eject:V(.04,.05,-.1)};},
 blaster(r,m){
  part(r,m,b=>{grip(b,0xfff0d6,.036);bar(b,.06,.07,.18,0,.055,-.05,RED);b.cyl(0,.055,-.17,.045,.028,.06,0xffc53d,8,-Math.PI/2);for(let i=0;i<3;i++)tube(b,.036-i*.007,.014,0,.055,-.21-i*.035,0x7a8a7a);tube(b,.01,.14,0,.055,-.25,LIGHT);b.geo(new THREE.IcosahedronGeometry(.022),new THREE.Matrix4().setPosition(0,.055,-.33),PINK);side(b,[[.02,.12],[-.02,.16],[-.07,.15],[-.045,.08],[.01,.085]],.012,0xffc53d);guard(b);});
  const slide=part(r,m,b=>b.box(0,.1,-.06,.02,.02,.06,0x7a8a7a));
  const mag=part(r,m,b=>{tube(b,.02,.08,0,.005,-.08,0x8fae5a,6);tube(b,.023,.012,0,.005,-.125,LIGHT,6);});
  return {slide,mag,travel:.03,muzzle:V(0,.055,-.35),well:V(0,0,-.08),rack:V(0,.1,-.06),sight:.13,eject:V(.03,.05,-.06)};}
};
export function buildGun(id,mat){const root=new THREE.Group(),g=MODELS[id](root,mat);g.root=root;g.id=id;g.slideAt=0;g.mag.userData.home=g.mag.position.clone();return g;}
/** A loose magazine, loader or handful of shells, centred on the hand. */
export function buildMag(id,mat){const g=new THREE.Group();
 if(id==='shotgun'){const b=new Builder();for(let i=0;i<4;i++){const x=(i%2-.5)*.024,y=(i>>1)*.024-.01;tube(b,.01,.045,x,y,0,RED,6);tube(b,.0105,.012,x,y,.024,BRASS,6);}g.add(new THREE.Mesh(b.build(),mat));return g;}
 const src=buildGun(id,mat),c=new THREE.Box3().setFromObject(src.mag).getCenter(V());src.mag.position.sub(c);g.add(src.mag);return g;}
export function buildMelee(id,mat){const g=new THREE.Group(),b=new Builder();// the handle runs along -Z
 if(id==='bat'){b.cyl(0,0,-.3,.017,.036,.72,WOOD,8,-Math.PI/2);b.cyl(0,0,-.665,.036,.03,.03,WOOD,8,-Math.PI/2);tube(b,.024,.02,0,0,.065,WOOD2);for(let i=0;i<5;i++)tube(b,.021,.022,0,0,.03-i*.032,i%2?RED:0xfff0d6);for(const [a,z] of [[0,-.5],[1.6,-.56],[3.1,-.47],[4.6,-.6],[2.4,-.63],[5.4,-.53]])b.cyl(Math.cos(a)*.045,Math.sin(a)*.045,z,.004,.0025,.05,LIGHT,4,0,a-Math.PI/2);for(let i=0;i<4;i++)tube(b,.0335,.008,0,0,-.42-i*.055,0x6a5a48);}
 else{bar(b,.026,.036,.72,0,0,-.28,WOOD2);side(b,[[.66,.05],[.5,.03],[.5,-.03],[.47,-.19],[.58,-.2],[.68,-.17],[.66,-.03]],.022,RED);side(b,[[.47,-.17],[.45,-.215],[.58,-.235],[.7,-.2],[.68,-.165]],.012,0xe8eef7);side(b,[[.62,.05],[.56,.12],[.53,.05]],.016,RED);}
 g.add(new THREE.Mesh(b.build(),mat));return g;}
export function buildGrenade(mat){const g=new THREE.Group(),b=new Builder();b.geo(new THREE.IcosahedronGeometry(.036,0),new THREE.Matrix4().makeScale(1,1.2,1),0x4f8a4a);b.cyl(0,.048,0,.014,.014,.022,BRASS,6);b.box(.018,.035,0,.008,.05,.014,LIGHT,0,0,.25);g.add(new THREE.Mesh(b.build(),mat));return g;}
export function buildCan(color,mat){const g=new THREE.Group(),b=new Builder();b.cyl(0,0,0,.032,.032,.1,color,8);b.cyl(0,.055,0,.032,.026,.012,0xdfe6f0,8);b.cyl(0,-.055,0,.026,.032,.012,0xdfe6f0,8);b.cyl(0,0,0,.0328,.0328,.03,0xffffff,8);g.add(new THREE.Mesh(b.build(),mat));return g;}

/** A gloved hand. side: +1 right, -1 left. The palm wraps a handle that stands along Y at the origin. */
export function buildHand(sd,mat){
 const root=new THREE.Group(),flip=new THREE.Group();flip.scale.x=sd;root.add(flip);const GLOVE=0x8f6a48,GLOVE2=0x5f4530,SLEEVE=0x5a5c44,fingers=[];
 const mesh=(fn,p)=>{const b=new Builder();fn(b);const m=new THREE.Mesh(b.build(),mat);p.add(m);return m;};
 mesh(b=>{bar(b,.03,.088,.085,.032,-.012,.022,GLOVE,.3);bar(b,.034,.078,.03,.032,-.014,.07,GLOVE2,.25);b.box(.05,-.012,.01,.008,.06,.05,GLOVE2);},flip);
 mesh(b=>{b.cyl(.03,-.016,.19,.036,.046,.24,SLEEVE,7,Math.PI/2);b.cyl(.03,-.016,.085,.042,.042,.03,0x8a8268,7,Math.PI/2);},flip);
 for(let i=0;i<4;i++){const a=new THREE.Group(),c=new THREE.Group(),L=[.036,.04,.037,.03][i];a.position.set(.03,.021-i*.0215,-.018);flip.add(a);mesh(b=>bar(b,.02,.019,L,0,0,-L/2,GLOVE,.28),a);c.position.z=-L;a.add(c);mesh(b=>bar(b,.018,.017,L,0,0,-L/2+.003,i?GLOVE:GLOVE2,.28),c);fingers.push([a,c]);}
 const t=new THREE.Group(),t2=new THREE.Group();t.position.set(.018,.03,.03);flip.add(t);mesh(b=>bar(b,.022,.022,.04,0,0,-.02,GLOVE,.28),t);t2.position.z=-.038;t.add(t2);mesh(b=>bar(b,.019,.019,.034,0,0,-.015,GLOVE,.28),t2);
 const cur=[0,0];
 return {root,curl(index,rest,dt=1){cur[0]+=(index-cur[0])*Math.min(1,dt);cur[1]+=(rest-cur[1])*Math.min(1,dt);fingers.forEach(([a,c],i)=>{const k=i?cur[1]:cur[0];a.rotation.y=.12+k*1.25;c.rotation.y=.15+k*1.6;});t.rotation.set(0,.55+cur[1]*.35,.1);t2.rotation.y=cur[1]*.5;t.rotation.x=.25-cur[1]*.25;}};
}
/** Moves the working parts: slide, bolt or pump, magazine and cylinder. hand 0..1 is a real hand pulling the action. */
export function animGun(m,w,dt,pull=-1){
 m.cycle=Math.max(0,(m.cycle||0)-dt*(m.id==='shotgun'?0:14));const empty=w.mag<=0&&m.id!=='revolver'&&m.id!=='shotgun'&&m.id!=='blaster';
 const want=pull>=0?pull:w.auto>0?Math.sin(Math.min(1,w.auto)*Math.PI):Math.max(m.cycle>0?Math.sin(Math.min(1,m.cycle)*Math.PI):0,empty||w.needsPump&&m.id!=='shotgun'?1:0);
 m.slideAt+=(want-m.slideAt)*Math.min(1,dt*(pull>=0?40:32));m.slide.position.z=m.slideAt*m.travel;
 m.mag.visible=w.magIn!==false||m.id==='shotgun';if(m.cyl){const t=(w.spin||0)*1.047;m.cylA=(m.cylA||0)+(t-(m.cylA||0))*Math.min(1,dt*20);const c=.046;m.mag.rotation.z=m.cylA;m.mag.position.set(Math.sin(m.cylA)*c+(w.magIn===false?-.04:0),c-Math.cos(m.cylA)*c,0);}
}
