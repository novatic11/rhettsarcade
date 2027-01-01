// Three more places: a roadside motel, a hospital ward and a farm. Same shape of data as maps.js.
import * as THREE from '../vendor/three.min.js';
import {rod} from './surface.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0),hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);},shade=(hex,f)=>new THREE.Color(hex).multiplyScalar(f).getHex(),PI=Math.PI;
const TUBE=0xd8dcc2,BULB=0xffc98a;
export const MORE={
 motel:{ground:'dirt',echo:.7,sky:0x43423e,name:'Starlite Motel',text:'Four rooms around a dead pool',open:['lot'],amb:[.33,.33,.37],
  rooms:{lot:[-14,-6,14,9],office:[-14,-13,-6,-6],room1:[-6,-13,1,-6],room2:[1,-13,8,-6],laundry:[8,-13,14,-6]},
  pal:{lot:{wall:0xa08c70,low:0x5d7470,trim:0x5f4535,tile:'dirt',floor:[0x55544f,0x4b4a46,0x5f5d56],ceil:0},office:{wall:0x8d7c5c,low:0x6a4a35,trim:0x4d3a2b,tile:'check',floor:[0x8a8069,0x6b5d4a],ceil:0x59544a},room1:{wall:0x8a8f7c,low:0x6a5a48,trim:0x54443a,tile:'slab',floor:[0x6e4f43,0x674a3f],ceil:0x5a564c},room2:{wall:0x94836e,low:0x52665f,trim:0x54443a,tile:'slab',floor:[0x4f605c,0x4a5a56],ceil:0x5a564c},laundry:{wall:0x848a84,low:0x5b6a6c,trim:0x46504e,tile:'check',floor:[0x85857a,0x6d6f68],ceil:0x54544e}},
  walls:[['z',9,-14,14,[['g',-6,3],['w',6]]],['x',-14,-13,9,[['w',-9.5],['w',2]]],['x',14,-13,9,[['w',-9.5],['g',3,2.8]]],['z',-13,-14,14,[['w',-10],['w',-2.5],['w',4.5],['w',11]]],['z',-6,-14,14,[['o',-10,2.4],['o',-2.5,2],['o',4.5,2],['o',11,2.2]]],['x',-6,-13,-6,[['o',-9,1.8]]],['x',1,-13,-6,[['o',-10.4,2]]],['x',8,-13,-6,[['o',-9,1.8]]]],
  lamps:[[0,5.5,2,0xb4bcbc,2,20],[-10,2.7,-9.4,BULB,2.1,8],[-2.5,2.7,-9.2,BULB,1.9,7],[4.5,2.7,-9.2,TUBE,1.8,7],[11,2.7,-9.4,TUBE,1.9,7.5],[-6,2.8,-4.6,0xffb877,1.1,6],[8,2.8,-4.6,0xffb877,1,6]],
  fires:[[-12.6,7.4],[5.7,4.7]],holes:[],view:[-6.6,1.7,6.4,-.72],face:PI,start:[0,-2.4],bench:[-6.6,-5.84,0],
  boards:[[1,-5.81,0],[7.7,-5.81,0],[1.5,8.81,PI],[10.5,8.81,PI],[-13.81,6,PI/2],[13.81,-2.5,-PI/2],[-7.4,-12.81,0],[13.81,-7.3,-PI/2]],
  pads:[['spikes',-6,6.4],['spikes',11.3,3],['turret',-5.4,-2.6],['barrel',5.6,-2.4],['barrel',-2.5,-8],['turret',4.5,-8]],
  signs:[['OFFICE',-10,2.72,-5.84,0,1.1,.26],['1',-2.5,2.68,-5.84,0,.3,.3],['2',4.5,2.68,-5.84,0,.3,.3],['LAUNDRY',11,2.72,-5.84,0,1.2,.26],['STARLITE',-10.6,5,8.86,PI,3,.72,1],['NO VACANCY',-10.6,4.3,8.86,PI,2.2,.42,1]],
  loose:[[-10.9,1.12,-9.6,0],[-9.2,1.12,-9.7,1],[-4.9,.84,-6.5,0],[6.6,.84,-6.5,1],[-3.5,.4,1,2],[4.4,.4,1.2,0],[12.9,1.1,-12.5,1],[8.6,1.1,-11.4,2]],props:motelProps},
 ward:{ground:'tile',echo:2,sky:0x33363a,name:'Mercy Ward',text:'Long halls and too many doors',
  rooms:{hall:[-15,-2,15,2],lobby:[-6,2,6,11],ward:[-15,-11,-3,-2],theatre:[-3,-11,5,-2],store:[5,-11,15,-2]},
  pal:{hall:{wall:0xa09f8c,low:0x5f7a72,trim:0x47584f,tile:'check',floor:[0x8f8f80,0x787a6e],ceil:0x62625a},lobby:{wall:0x9a937c,low:0x6f5a45,trim:0x54463a,tile:'slab',floor:[0x807a6c,0x757063],ceil:0x605c52},ward:{wall:0x9ba093,low:0x6d8084,trim:0x4e5a5a,tile:'check',floor:[0x86887c,0x737569],ceil:0x5e605a},theatre:{wall:0x8fa098,low:0x56736b,trim:0x42544e,tile:'slab',floor:[0x6d7c76,0x66746e],ceil:0x57605b},store:{wall:0x93907e,low:0x6a6350,trim:0x4f4a3c,tile:'slab',floor:[0x77756a,0x6c6a60],ceil:0x5b5950}},
  walls:[['z',11,-6,6,[['g',0,3]]],['x',-6,2,11,[['w',7]]],['x',6,2,11,[['w',7]]],['z',2,-15,15,[['w',-10.5],['o',-2.8,2.6],['o',2.8,2.6],['w',10.5]]],['x',-15,-11,2,[['g',0,2.6],['w',-7]]],['x',15,-11,2,[['w',0],['w',-7]]],['z',-11,-15,15,[['w',-11],['w',-6],['w',1],['w',10]]],['z',-2,-15,15,[['o',-12,2.2],['o',-6,2.2],['o',1,2.4],['o',7.5,2.2],['o',12.5,2.2]]],['x',-3,-11,-2,[['o',-7.5,2]]],['x',5,-11,-2,[['o',-5,2]]]],
  lamps:[[-9,2.9,0,TUBE,2.1,9],[0,2.9,0,TUBE,2.1,9],[9.5,2.9,0,0xc8ccb0,1.8,8.5],[0,2.9,7,BULB,2.2,8.5],[-9,2.9,-6.5,TUBE,2.1,9],[1,2.7,-6.6,0xe4ead8,2.2,7.5],[10,2.9,-6.5,BULB,2,8.5]],
  fires:[[4.9,9.9],[-13.9,-9.4]],holes:[[-5.6,-4.4,1],[12.2,-9.2,1]],view:[-3.6,1.7,-.2,1.2],face:0,start:[0,-.5],bench:[0,1.84,PI],
  boards:[[-7.3,1.81,PI],[7.3,1.81,PI],[-5,2.19,0],[5,2.19,0],[-9,-1.81,0],[4.3,-1.81,0],[-14.81,-3.5,PI/2],[14.81,-3.7,-PI/2]],
  pads:[['spikes',-13,0],['spikes',0,8.8],['turret',-4.4,-.9],['barrel',6.3,.2],['turret',3.4,5.2],['barrel',-9.2,-7.2]],
  signs:[['WARD A',-6,2.72,-1.84,0,1,.26],['SURGERY',1,2.72,-1.84,0,1.1,.26],['PHARMACY',7.5,2.72,-1.84,0,1.2,.26],['MERCY WARD',0,2.78,10.84,PI,2.4,.36],['WAITING ROOM',-2.8,2.72,1.84,PI,1.5,.26]],
  loose:[[-3.9,1.14,8.5,0],[-3.2,1.14,8.9,1],[3.9,1.04,-9,0],[9.4,1.12,-4.6,1],[10.8,1.12,-4.6,0],[-7.8,.9,-10.5,1],[8.2,.9,-1.2,2],[-.6,1,-6.2,0]],props:wardProps},
 farm:{ground:'dirt',echo:.6,sky:0x4a4a42,name:'Harrow Farm',text:'An old barn and a fence full of holes',open:['field'],amb:[.35,.34,.35],
  rooms:{field:[-15,-4,15,11],barn:[-10,-16,6,-4],dairy:[6,-12,14,-4]},
  pal:{field:{wall:0x6f5a42,trim:0x4a3828,tile:'dirt',floor:[0x6a5a42,0x5d4f3a,0x756548],ceil:0,tin:true,sheet:[0x6f5a42,0x66523c,0x7a6348,0x5d4c3a]},barn:{wall:0x6e4a38,trim:0x4a3426,tile:'dirt',floor:[0x6d5c40,0x61523a,0x7a6a4a],ceil:0x3f342a,beams:true,tin:true,sheet:[0x6e4a38,0x634232,0x78513c,0x5a3d30]},dairy:{wall:0x989686,low:0x6b7a78,trim:0x4f5a56,tile:'check',floor:[0x84847a,0x6e706a],ceil:0x56564e}},
  walls:[['z',11,-15,15,[['w',-9],['g',2,3],['w',10]]],['x',-15,-4,11,[['g',3.5,2.8]]],['x',15,-4,11,[['w',3]]],['z',-4,-15,15,[['o',-5.5,3],['o',2.4,2.4],['o',10,2.2]]],['x',-10,-16,-4,[['w',-10]]],['z',-16,-10,6,[['w',-7],['g',-.5,2.8],['w',3.9]]],['x',6,-16,-4,[['o',-8,2.2]]],['z',-12,6,14,[['w',10]]],['x',14,-12,-4,[['w',-8]]]],
  lamps:[[0,5.5,3,0xb8bcb4,2,20],[-6,2.6,-9,BULB,2.2,8.5],[2,2.6,-11,BULB,2.1,8.5],[10,2.7,-8,TUBE,2,7.5],[-2,2.8,-2.6,0xffb877,1,6]],
  fires:[[-13.4,-2.6],[12.9,9.4]],holes:[[-3.4,-12.4,1.1]],view:[-7.4,1.7,8.2,-.66],face:PI,start:[0,.8],bench:[-1.5,-3.84,0],
  boards:[[6.2,-3.81,0],[-11.4,-3.81,0],[-3.6,10.81,PI],[6.2,10.81,PI],[14.81,-1.2,-PI/2],[-9.81,-6.4,PI/2],[5.81,-13.6,-PI/2],[13.81,-5.6,-PI/2]],
  pads:[['spikes',2,8.4],['spikes',-12,3.5],['turret',-6,1.6],['barrel',-.5,-13.4],['turret',7.6,1.4],['barrel',-5.5,-6.6]],
  signs:[['HARROW FARM',-5.5,2.78,-3.84,0,2.6,.42],['EGGS AND MILK',10,2.72,-3.84,0,1.7,.28]],
  loose:[[-8.9,.7,.2,2],[7,1.06,-11.3,0],[7.6,1.06,-11.3,1],[-7.9,1.02,-14.3,2],[4.3,1.02,-5.4,0],[5,.86,3.1,1],[11.2,.1,-5,2],[-4.3,1.36,6.4,0]],props:farmProps}
};
/** Draws in a thing's own frame: a is to its right, f is ahead of it. */
function kit(B,x,z,r=0,y0=0){const at=(a,y,f)=>V(a,y,f).applyAxisAngle(UP,r).add(V(x,y0,z));
 return {at,bx(a,y,f,w,h,d,c,ry=0,rx=0,rz=0){const p=at(a,y,f);B.box(p.x,p.y,p.z,w,h,d,c,r+ry,rx,rz);},pr(a,y,f,pts,w,c,ry=0){const p=at(a,y,f);B.prism(p.x,p.y,p.z,pts,w,c,r+ry);},cy(a,y,f,r0,r1,h,c,seg=8){const p=at(a,y,f);B.cyl(p.x,p.y,p.z,r0,r1,h,c,seg);},
  rd(a,b,w,c){rod(B,at(...a),at(...b),w,c);}};}
/** A dead saloon car, still more or less the right shape. flat: one tyre gone and sagging. */
function saloon(B,x,z,r,c){const k=kit(B,x,z,r),lo=shade(c,.72),G=0x1b1d1d;
 k.pr(0,.3,0,[[-2.05,.06],[-1.95,-.04],[1.95,-.04],[2.1,.05],[2.12,.3],[1.98,.46],[1.02,.56],[-1.2,.58],[-2.02,.5],[-2.1,.3]],1.72,c);k.pr(0,.86,0,[[.98,0],[.42,.46],[-.72,.48],[-1.24,.02]],1.5,lo);k.pr(0,.87,0,[[.82,.04],[.38,.4],[-.08,.42],[-.08,.04]],1.53,G);k.pr(0,.87,0,[[-.16,.04],[-.16,.42],[-.66,.42],[-1.04,.06]],1.53,G);
 k.bx(0,1.1,.74,1.3,.035,.56,G,0,.69);k.bx(0,1.12,-1,1.26,.035,.5,G,0,-.74);
 for(const s of [-1,1]){k.bx(s*.87,.62,-.1,.02,.035,3.3,lo);for(const f of [-.12,.84])k.bx(s*.872,.56,f,.015,.5,.02,0x2a2622);k.bx(s*.885,.68,.02,.02,.03,.16,0x8a887c);for(const f of [-1.28,1.3]){const p=k.at(s*.78,.33,f);B.geo(new THREE.CylinderGeometry(.33,.33,.2,10),new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,r,PI/2,'YXZ')).setPosition(p),0x1b1a18);B.geo(new THREE.CylinderGeometry(.16,.16,.215,8),new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,r,PI/2,'YXZ')).setPosition(p),0x77746a);k.pr(s*.868,.3,f,[[-.42,.04],[-.3,.34],[.3,.34],[.42,.04],[.34,.04],[.24,.27],[-.24,.27],[-.34,.04]],.03,lo);}
  k.bx(s*.62,.6,2.1,.32,.14,.05,0xb0ac98);k.bx(s*.66,.62,-2.08,.3,.12,.05,0x8a3a2c);k.bx(s*.93,.94,.72,.1,.1,.14,lo);}
 k.bx(0,.42,2.12,1.64,.13,.1,0x7c7a70);k.bx(0,.42,-2.1,1.64,.13,.1,0x7c7a70);k.bx(0,.62,2.1,.8,.1,.04,0x2a2926);k.bx(.3,.865,1.5,.7,.015,.5,0x7a4a34,.2);}
/** A bed with a sagging mattress, a pillow and a blanket half off it. head is toward -f. */
function bed(k,w,L,frame,sheet,wool,steel){const h=steel?.62:.42;if(steel){for(const s of [-1,1]){k.rd([s*w/2,h-.1,-L/2],[s*w/2,h-.1,L/2],.045,frame);for(const e of [-1,1])k.rd([s*w/2,.02,e*(L/2-.08)],[s*w/2,e<0?1.12:.95,e*(L/2-.02)],.04,frame);k.rd([s*(w/2+.03),h+.2,-L*.1],[s*(w/2+.03),h+.2,L*.28],.03,frame);k.rd([s*(w/2+.03),h-.08,-L*.1],[s*(w/2+.03),h+.2,-L*.1],.025,frame);k.rd([s*(w/2+.03),h-.08,L*.28],[s*(w/2+.03),h+.2,L*.28],.025,frame);}for(const e of [-1,1])for(const y of [.8,e<0?1.1:.94])k.rd([-w/2,y,e*(L/2-.02)],[w/2,y,e*(L/2-.02)],.032,frame);}
 else{k.bx(0,.2,0,w,.28,L,frame);k.pr(0,.1,-L/2-.04,[[-.04,0],[.04,0],[.04,1],[-.04,1]],w+.08,shade(frame,.85));k.bx(0,1.12,-L/2-.04,w+.16,.07,.12,frame);}
 k.pr(0,h-.04,0,[[-L/2+.03,0],[L/2-.03,0],[L/2-.02,.19],[L*.1,.15],[-L*.2,.16],[-L/2+.02,.2]],w-.04,sheet);for(const s of w>1.2?[-1,1]:[0])k.pr(s*w*.24,h+.15,-L/2+.28,[[-.17,0],[.19,0],[.21,.06],[.08,.13],[-.12,.12],[-.19,.05]],w>1.2?w*.42:w*.66,shade(sheet,1.13),s*.12);
 k.pr(w*.05,h+.1,L*.16,[[-L*.18,.05],[-L*.12,.1],[L*.1,.085],[L*.31,.1],[L*.32,0],[-L*.18,0]],w*.96,wool);k.pr(w/2+.005,.12,L*.18,[[-L*.14,.5],[L*.22,.5],[L*.2,.1],[L*.06,.02],[-L*.06,.12]],.035,shade(wool,.86));}
function motelProps(B,on,always,{block,rubble}){
 // the pool: an empty basin you walk around
 const px=.5,pz=2.3,w=7,d=3.6;B.box(px,.012,pz,w-.5,.02,d-.5,0x35403f);for(const [x,z,a,b] of [[px,pz-d/2,w,.5],[px,pz+d/2,w,.5],[px-w/2,pz,.5,d+.5],[px+w/2,pz,.5,d+.5]]){B.box(x,.15,z,a,.3,b,0x8f8b7c);B.box(x,.315,z,a+.06,.05,b+.06,0xa7a08c);}
 for(let i=0;i<20;i++){const t=(i+.5)/20;for(const s of [-1,1])if(hash(i,s)>.18)B.box(px-w/2+.25+t*(w-.5),.2,pz+s*(d/2-.255),.27,.13,.012,i%2?0x5b7f80:0x7f9a96);}
 B.box(px+.6,.03,pz+.2,2.9,.012,1.7,0x3f3b2c,.35);B.box(px-1.9,.032,pz-.5,1.5,.012,1,0x4a4232,1.1);rubble(B,px-2.2,pz+.6,.7,12);rubble(B,px+2.3,pz-.6,.7,12);
 {const k=kit(B,px-1,pz+.2,.5);k.bx(0,.2,0,1.5,.06,.05,0x8a877a);for(const s of [-1,1]){k.rd([s*.6,.05,-.3],[s*.6,.42,.3],.035,0x9a978a);k.rd([s*.6,.05,.3],[s*.6,.3,-.25],.035,0x9a978a);}for(let i=0;i<6;i++)k.bx(-.5+i*.2,.24+.02*i,0,.11,.025,.62,i%2?0x8a5a42:0x7a7460,0,-.45);}
 for(const s of [-1,1]){const a=V(px+w/2-.1,.3,pz+s*.26),b=V(px+w/2-.1,1,pz+s*.26),c=V(px+w/2-.55,.95,pz+s*.26),e=V(px+w/2-.6,.1,pz+s*.26);rod(B,a,b,.045,0x9a9a90);rod(B,b,c,.045,0x9a9a90);rod(B,c,e,.045,0x9a9a90);}
 B.box(px-w/2-.1,.42,pz,.9,.2,.5,0x7d7a6e);B.box(px-w/2+.75,.6,pz,2.3,.06,.42,0x8f9690,0,0,.06);block(px,pz,w+.55,d+.55,.36);
 // cars
 saloon(B,-11.2,-1.7,.03,0x6a7a78);block(-11.2,-1.7,1.9,4.3,1.35);saloon(B,9.1,-.9,1.6,0x7f5040);block(9.1,-.9,4.3,1.9,1.35);saloon(B,10.6,6.15,1.53,0x8a7a4c);block(10.6,6.15,4.3,1.9,1.35);
 for(const [x,z,l] of [[-13.2,-4,3.2],[-9.1,-4,3.2],[6.6,-3.1,0],[11.8,-3.1,0]])if(l)B.box(x,.008,z+1.6,.1,.01,l,0x9a937a);
 // the long porch roof over the doors, on thin posts
 for(const x of [-13.2,-8.3,-3.9,-.9,2.9,6.1,9.3,13.2]){B.box(x,1.48,-4.5,.11,2.96,.11,0x8a7c62);B.box(x,.07,-4.5,.24,.14,.24,0x6c6a60);B.box(x,2.86,-4.5,.1,.1,.5,0x6a5a44);}
 for(let i=0;i<19;i++)if(![5,12,13].includes(i))B.box(-13.5+i*1.5,3.03+.02*(i%2),-5.15,1.46,.06,1.7,i%3?0x6a5548:0x745c4c,0,.08,(hash(i,2)-.5)*.03);B.box(0,2.98,-4.34,28,.16,.08,0x54443a);B.box(-5.9,2.3,-4.6,1.3,.05,1.5,0x6a5548,.1,.5,.25);
 for(const [x,c] of [[-10,0x3f5f5a],[-2.5,0x7a4a38],[4.5,0x3f5f5a]]){const s=x===4.5?1:-1,hx=x+s*(x===-10?1.2:1);B.box(hx+s*.02,1.13,-5.45,.06,2.2,.86,c,s*.2);B.box(hx+s*.02,1.6,-5.45,.075,.7,.6,shade(c,.84),s*.2);B.box(hx-s*.05,1.05,-5.14,.05,.05,.06,0xa89a6a);}
 // drinks machine, ice chest
 {const k=kit(B,13.35,-4.9,-PI/2);k.bx(0,.95,0,.9,1.9,.78,0x6d3b33);k.bx(-.1,1.2,.4,.6,1.1,.02,0x22282a);for(let i=0;i<4;i++)k.bx(-.1,.78+i*.27,.415,.56,.02,.02,0x8a8a7e);k.bx(.33,1.2,.4,.14,.5,.025,0x35322c);k.bx(0,.33,.4,.6,.2,.02,0x191817);k.bx(0,1.82,.395,.84,.13,.02,0xa89a78);block(13.35,-4.9,.82,.94,1.9);}
 // office: a counter, pigeonholes, a broken chair
 {B.box(-10,.5,-9.6,3.4,1,.6,0x6e4c36);for(let i=0;i<6;i++)B.box(-11.45+i*.58,.5,-9.285,.5,.78,.03,0x5d3f2d);B.box(-10,1.03,-9.6,3.6,.07,.74,0x8a6a4a);B.box(-8.5,1.13,-9.55,.3,.14,.24,0x2f2d29,.3);B.box(-10.1,1.085,-9.5,.42,.03,.3,0xa89c80,.15);block(-10,-9.6,3.6,.75,1.06);
  for(let r=0;r<3;r++)for(let i=0;i<5;i++){B.box(-13.78,1.35+r*.26,-12.4+i*.28,.1,.24,.26,0x54402e);B.box(-13.725,1.35+r*.26,-12.4+i*.28,.012,.19,.21,0x241d17);if(hash(i,r)>.5)B.box(-13.71,1.32+r*.26,-12.4+i*.28,.015,.1,.05,0xa08a50);}
  const k=kit(B,-8,-7.2,2.4);k.bx(0,.34,0,.72,.2,.68,0x6a4438);k.pr(0,.4,-.32,[[-.1,0],[.06,0],[-.04,.62],[-.18,.6]],.7,0x754c3e);for(const s of [-1,1])k.bx(s*.38,.45,.02,.1,.34,.66,0x5d3c31);for(const s of [-1,1])for(const f of [-.26,.26])k.bx(s*.28,.12,f,.06,.24,.06,0x3a2c22);block(-8,-7.2,.95,.95,.9);}
 // the rooms
 {const a=kit(B,-4.95,-11.75);bed(a,1.5,2,0x5f4431,0x9a937e,0x6a4a44);block(-4.95,-11.75,1.6,2.1,.62);const b=kit(B,6.9,-11.75);bed(b,1.5,2,0x5f4431,0x938f80,0x4c5f5c);block(6.9,-11.75,1.6,2.1,.62);
  for(const [x,c] of [[-4.9,0x6b4e38],[6.6,0x6b4e38]]){B.box(x,.4,-6.45,1.5,.74,.5,c);for(let i=0;i<3;i++)for(const y of [.24,.56]){B.box(x-.49+i*.49,y,-6.71,.45,.28,.02,shade(c,1.15));B.box(x-.49+i*.49,y,-6.73,.1,.025,.02,0x9a8a5c);}B.box(x,.79,-6.45,1.56,.045,.55,shade(c,1.25));const k=kit(B,x+.42,-6.5,PI+.15,.81);k.bx(0,.24,0,.56,.46,.42,0x3b3732);k.bx(-.06,.25,.215,.38,.34,.02,0x171b1c);k.bx(.2,.25,.22,.08,.3,.02,0x5f5a4e);block(x,-6.45,1.55,.55,.85);}
  for(const [x,z] of [[5.85,-12.5]]){B.box(x,.28,z,.44,.56,.42,0x6b4e38);B.cyl(x,.7,z,.09,.06,.28,0x8a7a5c,7);B.cyl(x,.95,z,.19,.12,.24,0xb0a07c,8);block(x,z,.46,.44,.6);}
  const m=kit(B,1.45,-7.3,PI/2);m.pr(0,.02,-.1,[[0,0],[.22,.02],[-.02,1.85],[-.22,1.83]],1.35,0x918a78);block(1.5,-7.3,.5,1.4,1.8);B.box(-1.7,.52,-12.72,.05,.05,.05,0x54443a);for(const x of [-2.5,4.5])for(const s of [-1,1])B.prism(x+s*1.02,1.15,-12.76,[[-.05,0],[.06,0],[.04,1.15],[-.03,1.15]],.3,0x6a5648,0);}
 // laundry: washers with round doors, one open
 const washer=(x,z,r,o)=>{const k=kit(B,x,z,r);k.bx(0,.45,0,.66,.9,.64,0x9a9a8c);k.bx(0,1,-.18,.66,.2,.26,0x85867a);for(const s of [-.2,0,.2])k.cy(s,1.02,-.04,.03,.03,.05,0x4a4842,6);const p=k.at(0,.46,.325),q=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(PI/2,r,0,'YXZ'));B.geo(new THREE.CylinderGeometry(.22,.22,.03,10),q.clone().setPosition(p),0x6f7068);B.geo(new THREE.CylinderGeometry(.17,.17,.04,10),q.clone().setPosition(p),0x1a1d1e);if(o)k.bx(-.34,.46,.52,.03,.42,.4,0x6f7068,.3);};
 washer(8.55,-12.2,PI/2);washer(8.55,-11.5,PI/2,1);washer(8.55,-10.8,PI/2);block(8.52,-11.5,.7,2.1,1.1);washer(12.55,-12.55,0,1);washer(13.25,-12.55,0);block(12.9,-12.55,1.4,.7,1.1);
 {const k=kit(B,9.6,-7.1,.25);k.bx(0,.72,0,1.5,.06,.7,0x8a8a7e);for(const s of [-1,1])for(const f of [-1,1])k.bx(s*.66,.35,f*.28,.05,.7,.05,0x55554e);k.pr(.2,.75,0,[[-.25,0],[.25,0],[.2,.14],[0,.2],[-.22,.1]],.5,0x6d7f80);k.pr(-.35,.75,.05,[[-.2,0],[.22,0],[.12,.16],[-.12,.13]],.4,0x8a6a58);block(9.6,-7.1,1.65,1,.8);}
 rubble(B,-1.6,7.2,.7,10);rubble(B,-8.3,2.2,.7,10);rubble(B,3.2,-3.3,.5,7);rubble(B,-12.7,-11.9,.7,9);
 for(let i=0;i<46;i++){const x=-13.4+hash(i,3)*27,z=-12.4+hash(i,4)*21,a=hash(i,5)*6;B.box(x,.01,z,.16+.2*hash(i,7),.008,.24,[0x9a917c,0x7c7462,0x5a4a38,0x6b6e68][i%4],a);}
 // the sign on its two poles, outside the wall
 for(const x of [-12,-9.2])B.cyl(x,2.7,9.25,.09,.07,5.4,0x54504a,6);B.box(-10.6,5.55,9.12,3.3,.12,.3,0x7a3f34);B.prism(-10.6,5.6,9.12,[[-.14,0],[.14,0],[.02,.55],[-.02,.55]],.6,0x9a8444);
}
function wardProps(B,on,always,{block,rubble}){
 const ST=0x8d9490,LN=0xa4a595,tube=(x,z,l,along)=>{B.box(x,3.03,z,along?2.1:.26,.08,along?.26:2.1,0x5f6059,0,0,l?0:.13);(l?on:B).box(x,2.975,z,along?1.9:.09,.05,along?.09:1.9,l?0xe6e6cc:0x3a3a35,0,0,l?0:.13);};
 for(const [x,l] of [[-12.5,0],[-9,1],[-4.5,0],[0,1],[5,0],[9.5,1]])tube(x,0,l,1);for(const [x,z,l] of [[-9,-6.5,1],[-13,-6.5,0],[10,-6.5,1],[0,7,1],[3.4,7,0]])tube(x,z,l,0);
 // beds, curtains on rails, drips
 for(const [x,z,r,c] of [[-8.95,-9.7,0,0x6d6a55],[-4,-9.7,0,0x5d7674],[-9,-3.35,PI,0x6e5a50]]){bed(kit(B,x,z,r),.92,2,ST,LN,c,true);block(x,z,1.05,2.1,.85);}
 {const k=kit(B,-12.7,-4.4,.5);k.rd([-.45,.05,-.9],[-.45,.05,.9],.05,ST);k.rd([.4,.1,-.9],[.4,.1,.9],.05,ST);k.pr(0,.1,0,[[-.95,0],[.95,0],[.95,.14],[-.95,.16]],.85,0x8c8b7b);k.bx(.1,.3,.2,.8,.04,1.1,0x6e7f78,.1,0,.2);block(-12.7,-4.4,1.5,1.7,.45);}
 for(const [x0,z0,x1,z1] of [[-10.1,-8.2,-7.8,-8.2],[-5.1,-8.2,-3.3,-8.2],[-10.2,-4.8,-7.8,-4.8]]){rod(B,V(x0,2.45,z0),V(x1,2.45,z1),.03,0x6c716c);rod(B,V(x0,2.45,z0),V(x0,3.18,z0),.02,0x6c716c);rod(B,V(x1,2.45,z1),V(x1,3.18,z1),.02,0x6c716c);const n=5;for(let i=0;i<n;i++){const x=x0+.1+i*.14,h=1.55+.1*hash(i,x0);B.box(x,2.42-h/2,z0+(i%2?.045:-.045),.155,h,.014,i%2?0x7d8f86:0x6d7f78,i%2?.5:-.5,0,(hash(i,z0)-.5)*.05);}}
 for(const [x,z] of [[-8.1,-10.3],[-4.9,-9.2],[2.1,-6.2]]){for(let i=0;i<4;i++)rod(B,V(x,.09,z),V(x+Math.cos(i*1.57)*.24,.03,z+Math.sin(i*1.57)*.24),.025,0x6c716c);rod(B,V(x,.05,z),V(x,1.85,z),.022,0x8d9490);rod(B,V(x-.14,1.85,z),V(x+.14,1.85,z),.018,0x8d9490);B.prism(x+.12,1.52,z,[[-.02,.05],[.02,.05],[.03,.3],[-.03,.3]],.14,0xa9a88f);}
 // wheelchair
 const chair=(x,z,r)=>{const k=kit(B,x,z,r),D=0x4a4f4d;k.bx(0,.5,0,.44,.04,.42,0x3c3f42);k.bx(0,.78,-.21,.44,.46,.035,0x3c3f42,0,-.12);for(const s of [-1,1]){const P=Array.from({length:10},(_,i)=>[s*.28,.3+Math.sin(i*.6283)*.3,-.1+Math.cos(i*.6283)*.3]);P.forEach((p,i)=>k.rd(p,P[(i+1)%10],.03,0x25262a));for(let i=0;i<5;i++)k.rd(P[i],P[i+5],.01,0x8d9490);k.rd([s*.23,.3,-.1],[s*.23,.5,.2],.025,D);k.rd([s*.23,.5,-.2],[s*.23,1,-.28],.025,D);k.rd([s*.23,1,-.28],[s*.23,1,-.4],.03,D);k.rd([s*.23,.72,-.22],[s*.23,.72,.16],.035,0x2f2f30);k.rd([s*.23,.5,.2],[s*.2,.12,.42],.025,D);k.bx(s*.13,.1,.46,.16,.02,.16,D);k.cy(s*.21,.07,.24,.07,.07,.03,0x25262a,8);}};
 chair(-6.6,-5.9,2.3);block(-6.6,-5.9,.75,.8,.9);chair(3.3,3.6,-.7);block(3.3,3.6,.75,.8,.9);
 // a trolley left in the hall
 {bed(kit(B,8.5,-1.2,PI/2),.72,1.9,ST,0x97998a,0x7b8a84,true);block(8.5,-1.2,2,.85,.85);}
 // surgery: the table and its great dead lamp
 {const k=kit(B,1,-6.6,.12);k.bx(0,.1,0,.6,.2,1,0x545c58);k.bx(0,.48,0,.3,.6,.36,0x6c7672);k.bx(0,.83,-.05,.68,.1,1.9,0x3f5750);k.pr(0,.88,0,[[-.95,0],[.9,0],[.88,.07],[-.5,.07],[-.9,.16]],.62,0x6d8079);for(const s of [-1,1])k.bx(s*.52,.9,-.35,.5,.05,.16,0x3f5750,s*.25);block(1,-6.6,.95,2.05,1);
  rod(B,V(1,3.2,-6.6),V(1.2,2.72,-6.5),.06,0x7c847e);rod(B,V(1.2,2.72,-6.5),V(.95,2.5,-6.55),.05,0x7c847e);B.cyl(.95,2.43,-6.55,.46,.36,.14,0x8f9890,10);for(let i=0;i<6;i++){const a=i*1.047;(i<2?always:B).box(.95+Math.cos(a)*.26,2.35,-6.55+Math.sin(a)*.26,.14,.02,.14,i<2?0xe4ead0:0x33383a,a);}
  const t=kit(B,-.6,-6.2,.2);for(const y of [.35,.86])t.bx(0,y,0,.6,.03,.42,0x9aa09a);for(const s of [-1,1])for(const f of [-1,1])t.rd([s*.28,.04,f*.19],[s*.28,.92,f*.19],.022,0x7c847e);for(let i=0;i<5;i++)t.bx(.05+i*.045,.885,.02,.014,.012,.2,0xb8bcb0,.1*i);block(-.6,-6.2,.68,.5,.9);
  for(const z of [-9.9,-9,-8.1]){B.box(4.58,.48,z,.52,.94,.86,0x87908a);B.box(4.55,.98,z,.6,.05,.9,0xa3a796);B.box(4.3,.48,z,.02,.8,.38,0x6d7772);B.box(4.285,.7,z+.1,.02,.03,.12,0xb0b0a4);B.box(4.68,2,z,.34,.8,.86,0x7c857f);B.box(4.505,2,z-.2,.015,.68,.36,0x252b2d);B.box(4.505,2,z+.22,.015,.68,.36,0x252b2d,0,0,.04);}block(4.58,-9,.62,2.75,1);block(4.68,-9,.34,2.6,2.4);
  B.box(-2.55,.8,-3.6,.5,1.6,.9,0x7c857f);B.box(-2.28,.8,-3.6,.02,1.45,.84,0x8d968f);block(-2.55,-3.6,.55,.95,1.6);}
 // pharmacy shelves and hatch
 [8,11.1].forEach((x,a)=>{const z=-8.4,L=2.6;for(const e of [-1,1]){B.box(x,.98,z+e*L/2,.6,1.96,.05,0x6b6f66);B.box(x-.27,1,z+e*L/2,.05,2,.06,0x565a53);}B.box(x,1,z,.03,1.9,L,0x5f635b);for(let k=0;k<5;k++){const y=.14+k*.42;B.box(x,y,z,.6,.035,L,0x85887c);for(const s of [-1,1])for(let i=0;i<8;i++){const q=hash(i+a*11+k*3.3,s*2+a);if(q<.48)continue;const zz=z-L/2+.2+i*.31,c=[0xa0988a,0x6f8a86,0x9a6a50,0x8a8460,0xb0a58a][Math.floor(q*50)%5];if(q>.76)for(const o of [-.06,.06]){B.cyl(x+s*.16,y+.085,zz+o,.045,.045,.13,c,7);B.cyl(x+s*.16,y+.165,zz+o,.035,.035,.035,0x8f8d80,7);}else B.box(x+s*.16,y+.1,zz,.2,.15+.06*q,.22,c,(q-.5)*.6);}}block(x,z,.64,2.7,2);});
 B.box(10.1,.52,-4.55,2.5,1.04,.55,0x7c735c);for(let i=0;i<4;i++)B.box(9.17+i*.62,.5,-4.26,.54,.82,.025,0x6a624e);B.box(10.1,1.06,-4.55,2.66,.06,.68,0xa09a84);B.box(10.7,1.2,-4.6,.34,.24,.3,0x35342f,.4);block(10.1,-4.55,2.66,.68,1.1);
 // waiting room
 {const k=kit(B,-3.6,8.6,PI/2);k.pr(0,0,0,[[-.35,0],[.35,0],[.38,1.02],[-.35,1.02]],3,0x7a614a);for(let i=0;i<5;i++)k.bx(-1.2+i*.6,.52,.385,.5,.76,.025,0x67503c,0,.03);k.bx(0,1.06,.02,3.15,.07,.85,0xa09a84);k.bx(.7,1.22,-.05,.42,.3,.36,0x3a3a36,.2);k.bx(-.8,1.105,.1,.3,.02,.22,0xb0a890,.3);block(-3.6,8.6,.85,3.15,1.1);
  for(const [x,z,r] of [[2,6.2,-PI/2],[2,7.05,-PI/2],[2,7.9,-PI/2]]){const q=kit(B,x+1,z,r);q.pr(0,.42,0,[[-.24,.02],[.26,0],[.26,.06],[-.22,.08]],.66,0x7f5a3e);q.pr(0,.5,-.24,[[0,0],[.05,0],[-.08,.5],[-.13,.48]],.66,0x7f5a3e);for(const s of [-1,1]){q.rd([s*.28,.02,.2],[s*.28,.42,.2],.03,0x55554e);q.rd([s*.28,.02,-.26],[s*.28,.5,-.22],.03,0x55554e);}}block(3,7.05,.6,2.5,.9);
  B.cyl(-5.3,.2,3.4,.17,.24,.4,0x7a4f3c,8);for(let i=0;i<7;i++){const a=i*.9;rod(B,V(-5.3,.4,3.4),V(-5.3+Math.cos(a)*.3,.95+.25*hash(i,2),3.4+Math.sin(a)*.3),.022,0x4f4632);}block(-5.3,3.4,.45,.45,.5);}
 // handrails, and sheets of paper everywhere
 for(const [a,b] of [[-10.8,-7.2],[2.4,6.3],[8.7,11.3]])rod(B,V(a,.98,-1.78),V(b,.98,-1.78),.05,0x6a5a42);
 rubble(B,-14,-5.2,.5,7);rubble(B,2.6,-3.3,.7,10);rubble(B,-4.9,9.9,.6,8);rubble(B,13.9,-1,.5,7);
 for(let i=0;i<70;i++)B.box(-14.4+hash(i,3)*29,.009,-10.5+hash(i,4)*12.2,.2,.006,.28,[0xa9a48f,0x97927e,0x7f8a80][i%3],hash(i,5)*6);
}
function farmProps(B,on,always,{block,rubble}){
 const HAY=0x9a8448,WD=0x6b5138;
 // round bales and square bales
 const round=(x,z,r)=>{const q=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,r,PI/2,'YXZ'));const put=(R,L,c,o=0)=>B.geo(new THREE.CylinderGeometry(R,R,L,12),q.clone().setPosition(x+Math.cos(r)*o,.68,z-Math.sin(r)*o),c);put(.7,1.24,HAY);put(.715,.05,0x6e5c30,-.3);put(.715,.05,0x6e5c30,.3);put(.46,1.26,0x8a753d);put(.22,1.28,0xa8925a);};
 const bale=(x,y,z,r,i=0)=>{const k=kit(B,x,z,r,y);k.bx(0,.22,0,1.02,.43,.52,shade(HAY,.9+.16*hash(x+i,z)),0,0,0);for(const s of [-.26,.26])k.bx(s,.22,0,.03,.445,.535,0x5d4c2c);for(let j=0;j<5;j++)k.bx(-.45+j*.22,.44+.01*(j%2),(hash(j,x)-.5)*.3,.2,.025,.05,0xb09a5e,hash(j,z)*3);};
 round(-11.9,8.2,.3);block(-11.9,8.2,1.5,1.5,1.3);round(-13.4,6.6,1.2);block(-13.4,6.6,1.5,1.5,1.3);
 for(const [x,y,z,r] of [[-4.6,0,6.3,0],[-3.55,0,6.35,.06],[-4.1,.44,6.3,.1],[-5.1,.44,6.32,-.05],[-4.3,.88,6.3,.02]])bale(x,y,z,r);block(-4.3,6.3,2.3,.65,1.32);
 // the tractor
 {const x=10.7,z=6.3,k=kit(B,x,z,1.45),C=0x7f4434,wheel=(a,f,R,w)=>{const p=k.at(a,R,f),q=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0,1.45,PI/2,'YXZ')).setPosition(p);B.geo(new THREE.CylinderGeometry(R,R,w,12),q,0x1f1e1b);B.geo(new THREE.CylinderGeometry(R*.56,R*.56,w+.03,10),q,0x8f7c42);B.geo(new THREE.CylinderGeometry(R*.18,R*.18,w+.07,6),q,0x4a4438);for(let i=0;i<12;i++){const t=i*.5236,c=k.at(a,R+Math.sin(t)*(R+.01),f+Math.cos(t)*(R+.01));B.geo(new THREE.BoxGeometry(w*.94,.07,.09),new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-t,1.45,0,'YXZ')).setPosition(c),0x2a2823);}};
  wheel(-.72,-.75,.72,.34);wheel(.72,-.75,.72,.34);wheel(-.62,1.25,.4,.22);wheel(.62,1.25,.4,.22);
  k.pr(0,.62,.75,[[-.9,0],[.86,0],[.92,.1],[.9,.5],[.78,.6],[-.9,.68]],.62,C);k.bx(0,.95,1.67,.5,.44,.03,0x2a2824);for(let i=0;i<4;i++)k.bx(0,.8+i*.1,1.69,.46,.02,.02,0x8a8878);for(const s of [-1,1]){k.bx(s*.318,1,.75,.02,.26,1,0x2f2b26);k.bx(s*.24,1.13,1.66,.12,.1,.08,0xb0ac90);k.pr(s*.72,1.4,-.75,[[-.72,-.3],[-.5,.06],[.35,.1],[.7,-.22],[.62,-.24],[.3,.02],[-.44,-.01],[-.64,-.32]],.42,C);}
  k.bx(0,.62,-.6,.5,.34,1,0x3a3833);k.bx(0,1,-.62,.46,.08,.42,0x2c2a27);k.bx(0,1.24,-.84,.46,.44,.07,0x2c2a27,0,-.15);k.rd([0,1.05,.02],[0,1.42,-.18],.04,0x3a3833);const W=Array.from({length:8},(_,i)=>[Math.cos(i*.785)*.19,1.43+Math.sin(i*.785)*.13,-.2+Math.sin(i*.785)*.13]);W.forEach((p,i)=>k.rd(p,W[(i+1)%8],.03,0x23211e));k.cy(.2,1.62,.9,.035,.035,.7,0x3a3833,6);k.cy(.2,2,.9,.05,.045,.06,0x54504a,6);block(x,z,3.5,1.9,1.6);}
 // well, trough, a scarecrow
 {const x=5,z=3.1;for(let i=0;i<10;i++){const a=i*.6283;for(let j=0;j<3;j++)B.box(x+Math.cos(a+j*.3)*.62,.14+j*.27,z+Math.sin(a+j*.3)*.62,.24,.25,.4,[0x78756a,0x6a675d,0x848074][(i+j)%3],-(a+j*.3));}B.cyl(x,.3,z,.52,.52,.5,0x1a1a18,10);for(const s of [-1,1])B.box(x+s*.62,1.4,z,.1,1.2,.1,WD);rod(B,V(x-.7,1.72,z),V(x+.7,1.72,z),.07,0x54402e);for(const s of [-1,1])B.box(x,2.16,z+s*.3,1.7,.05,.72,s>0?0x6a4a38:0x5d4233,0,s*.6);rod(B,V(x+.1,1.7,z),V(x+.1,1.15,z),.018,0x9a8a68);B.cyl(x+.1,1.05,z,.1,.13,.22,0x6b6a62,8);block(x,z,1.5,1.5,1.9);}
 {const k=kit(B,-8.9,.2,.05);k.pr(0,.24,0,[[-.3,.36],[-.2,0],[.2,0],[.3,.36],[.25,.36],[.16,.05],[-.16,.05],[-.25,.36]],2.1,WD);for(const s of [-.8,.8])k.bx(s,.13,0,.09,.26,.62,0x54402e);k.bx(0,.38,0,2,.02,.42,0x35382e);block(-8.9,.2,2.2,.7,.62);}
 {const k=kit(B,-9.4,5.6,2.5);k.rd([0,0,0],[0,2.05,0],.07,WD);k.rd([-.72,1.42,0],[.72,1.46,0],.055,WD);k.pr(0,.86,0,[[-.13,0],[.13,0],[.17,.34],[.12,.64],[-.12,.64],[-.16,.34]],.44,0x6a5a4a);for(const s of [-1,1]){k.pr(s*.45,1.3,0,[[-.08,0],[.08,0],[.09,.2],[-.09,.2]],.5,0x6a5a4a);for(let i=0;i<4;i++)k.rd([s*.7,1.42,0],[s*(.86+.04*i),1.3+.08*i,(i-1.5)*.05],.015,0xb09a5e);}for(let i=0;i<7;i++)k.bx(-.2+i*.066,.78,(i%2-.5)*.1,.06,.22,.03,0x5a4c40,0,0,(hash(i,1)-.5)*.3);k.pr(0,1.52,0,[[-.13,.02],[.12,.02],[.15,.16],[.1,.3],[-.1,.3],[-.15,.15]],.27,0xa08c64);for(const s of [-1,1])k.bx(s*.065,1.72,.135,.05,.05,.02,0x2c241c,0,0,.78);k.bx(0,1.62,.135,.14,.018,.02,0x2c241c);k.bx(0,1.83,0,.56,.025,.5,0x5a4530,.1);k.pr(0,1.84,0,[[-.14,0],[.14,0],[.09,.2],[-.08,.22]],.24,0x5a4530);block(-9.4,5.6,.3,.3,1.9);}
 // dead corn along the fences, and what shows over the top of them
 for(let i=0;i<70;i++){const e=i%3,t=hash(i,1),x=e===0?-14.6+t*4:e===1?14.55-t*.6:5+t*4,z=e===0?10.2+.5*hash(i,2):e===1?6.5+4*hash(i,3)*.3:10.35+.3*hash(i,2);if(e===0&&x>-10.5||e===2&&x>5)continue;const h=1.1+.7*hash(i,4);rod(B,V(x,0,z),V(x+(hash(i,5)-.5)*.3,h,z),.025,0x7a6a40);for(let j=0;j<4;j++){const y=.3+j*.28,a=j*2.1+i;rod(B,V(x,y,z),V(x+Math.cos(a)*.3,y+.02-.06*j,z+Math.sin(a)*.18),.03,0x8a7a4c,.008);}}
 B.cyl(-17.5,4.2,-10.5,1.9,1.9,8.4,0x77766c,12);for(let i=0;i<6;i++)B.cyl(-17.5,.8+i*1.4,-10.5,1.94,1.94,.08,0x5d5c54,12);B.cyl(-17.5,9,-10.5,1.95,.3,1.2,0x6a4a3c,12);
 {const x=18.5,z=-8;for(const s of [-1,1])for(const q of [-1,1])rod(B,V(x+s*.9,0,z+q*.9),V(x+s*.2,7,z+q*.2),.1,0x5d4c3a);for(const y of [1.8,3.6,5.3]){const r=.9-.1*y;for(const s of [-1,1]){rod(B,V(x-r,y,z+s*r),V(x+r,y,z+s*r),.06,0x5d4c3a);rod(B,V(x+s*r,y,z-r),V(x+s*r,y,z+r),.06,0x5d4c3a);}}for(let i=0;i<8;i++){if(i===3)continue;const a=i*.785+.2;rod(B,V(x-.4,7.2,z),V(x-.4,7.2+Math.sin(a)*1.5,z+Math.cos(a)*1.5),.06,0x77746a,.34);}rod(B,V(x-.5,7.2,z),V(x+1.4,7.2,z),.07,0x5d5c54);B.box(x+1.7,7.3,z,.8,.7,.04,0x6a4a3c);}
 // the barn: posts, a loft, stalls, hay
 for(const x of [-5.5,1.6])for(const z of [-13.6,-10,-6.6]){if(x===1.6&&z===-6.6)continue;B.box(x,1.6,z,.24,3.2,.24,0x54402e);rod(B,V(x,2.5,z),V(x+.62,3.08,z),.11,0x54402e);rod(B,V(x,2.5,z),V(x-.62,3.08,z),.11,0x54402e);block(x,z,.28,.28,3.2);}
 for(const [x,y,z,r] of [[-8.7,0,-14.6,0],[-8.7,0,-14.05,.05],[-7.7,0,-14.9,1.57],[-8.7,.44,-14.4,.08],[3.9,0,-5.1,0],[4.9,0,-5.1,.03],[4.4,.44,-5.1,-.06]])bale(x,y,z,r);block(-8.45,-14.5,1.7,1.35,.9);block(4.4,-5.1,2.1,.6,.9);
 for(const z of [-9.1,-11.7]){const x0=3.4,x1=5.8;for(const x of [x0,x1])B.box(x,.7,z,.12,1.4,.12,0x54402e);for(let i=0;i<4;i++)B.box((x0+x1)/2,.24+i*.33,z,x1-x0,.2,.045,i%2?WD:0x745a40,0,0,(hash(i,z)-.5)*.03);block((x0+x1)/2,z,x1-x0+.1,.16,1.42);}
 B.box(4.9,.14,-10.4,1.5,.28,.8,0x54402e);B.box(4.9,.3,-10.4,1.4,.06,.7,HAY);block(4.9,-10.4,1.5,.8,.34);
 {const k=kit(B,-2.2,-4.3-.06,PI);for(const [a,h] of [[-.5,1.5],[-.2,1.35],[.15,1.45]]){k.rd([a,.1,.2],[a+.05,h,.06],.035,0x7a5f42);}for(let i=-2;i<3;i++)k.rd([-.5+i*.05,.06,.22],[-.5+i*.05,.34,.19],.012,0x6a6a62);k.bx(-.2,.16,.2,.22,.28,.03,0x6a6a62,0,-.14);k.bx(.15,.1,.2,.4,.05,.05,0x54402e);}
 for(const [x,z] of [[-6,-9],[2,-11]]){rod(B,V(x,3.2,z),V(x,2.7,z),.02,0x2a2622);always.geo(new THREE.IcosahedronGeometry(.075),new THREE.Matrix4().setPosition(x,2.62,z),0xffdca0);B.cyl(x,2.72,z,.16,.05,.1,0x4a4842,8);}
 for(let i=0;i<120;i++){const x=-9.6+hash(i,3)*15.2,z=-15.6+hash(i,4)*11.2;B.box(x,.012,z,.34*hash(i,7)+.1,.01,.018,i%2?0xb09a5e:0x8a753d,hash(i,5)*6);}
 // the dairy: churns, a steel tank, a bench of bottles
 {B.cyl(12.85,.95,-10.85,.62,.62,1.3,0x8d928c,12);B.cyl(12.85,1.68,-10.85,.63,.2,.18,0x7c817b,12);for(const y of [.5,1.35])B.cyl(12.85,y,-10.85,.64,.64,.05,0x6c716c,12);for(let i=0;i<3;i++)B.cyl(12.85+Math.cos(i*2.1)*.45,.15,-10.85+Math.sin(i*2.1)*.45,.05,.05,.3,0x5f635e,6);B.cyl(12.3,.62,-10.5,.04,.04,.3,0xa08a50,6,PI/2);block(12.85,-10.85,1.3,1.3,1.8);
  for(const [x,z] of [[7,-5],[7.45,-5.35],[6.6,-5.5]]){B.cyl(x,.28,z,.19,.19,.56,0x85897f,9);B.cyl(x,.62,z,.19,.11,.12,0x85897f,9);B.cyl(x,.72,z,.11,.12,.1,0x77796f,9);B.cyl(x,.78,z,.13,.13,.04,0x6a6c64,9);}block(7.02,-5.28,1.25,.9,.8);
  B.box(7.3,.95,-11.35,1.8,.07,.66,0x8a6e50);for(const x of [6.55,8.05])for(const z of [-11.6,-11.1])B.box(x,.46,z,.08,.92,.08,0x6b5138);B.box(7.3,.4,-11.35,1.6,.05,.5,0x745c42);for(let i=0;i<5;i++){B.cyl(7.9-.16*i,.52,-11.45+(i%2)*.14,.05,.05,.18,0x9aa09a,7);}block(7.3,-11.35,1.85,.7,1);}
 rubble(B,-.9,4.6,.6,8);rubble(B,11.8,-1.9,.7,9);rubble(B,-6.9,9.4,.5,7);rubble(B,8.3,8.9,.5,7);
 for(let i=0;i<44;i++){const x=-14.4+hash(i,3)*29,z=-3.6+hash(i,4)*14;B.box(x,.014,z,.3+.4*hash(i,7),.02,.05,[0x6a5438,0x7a6a44,0x54442f][i%3],hash(i,6)*6);}
}
