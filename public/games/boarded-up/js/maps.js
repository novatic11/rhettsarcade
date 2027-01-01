// The places you can hold. Each one is plain data plus a function that fills it with things.
// walls: [axis, where, from, to, openings]; openings: ['w' window | 'o' open doorway | 'g' gate they walk in through, centre, width]
import * as THREE from '../vendor/three.min.js';
import {rod} from './surface.js';
import {MORE} from './maps2.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);},shade=(hex,f)=>new THREE.Color(hex).multiplyScalar(f),WALL_H=3.2;
const TUBE=0xd8dcc2,BULB=0xffc98a;
export const MAPS={
 market:{ground:'tile',echo:1.3,sky:0x3b3c38,name:'Save-Rite',text:'Long aisles, smashed front doors',
  rooms:{store:[-9,-14,9,4],stock:[-9,-21,2,-14],dock:[2,-21,9,-14]},
  pal:{store:{wall:0x8f8c79,low:0x5d6f66,trim:0x6a4438,tile:'check',floor:[0x918b78,0x7f7a69],ceil:0x5f5d52},stock:{wall:0x746a5b,low:0x544a3e,tile:'slab',trim:0x4c443a,floor:[0x5c5a54,0x53514b],ceil:0x48463f,beams:true},dock:{wall:0x6b746f,low:0x4b5552,tile:'slab',trim:0x4a504c,floor:[0x5a5c58,0x4e504c],ceil:0x464843,beams:true}},
  walls:[['z',4,-9,9,[['w',-6],['g',0,2.6],['w',6]]],['x',-9,-21,4,[['w',-7],['w',-17.5]]],['x',9,-21,4,[['w',-4.5]]],['z',-21,-9,9,[['w',-5],['g',5.5,2.6]]],['z',-14,-9,9,[['o',-4,2.4],['o',6,2.4]]],['x',2,-21,-14,[['o',-17.4,2.2]]]],
  lamps:[[0,2.9,0,TUBE,2.2,9],[-6.4,2.9,-5,TUBE,1.9,8.5],[3.3,2.9,-8.6,TUBE,2,8.5],[-3,2.9,-12.6,0xc8ccb0,1.4,6.5],[-4,2.7,-17.5,BULB,1.9,7.5],[5.6,2.7,-17.4,BULB,1.7,7]],
  fires:[[7.9,-12.9],[-7.9,2.7]],holes:[[-1.6,-5.4,1.3],[6.9,-7.5,1],[-7,-19.4,1]],view:[2.6,1.7,-1.6,2.5],face:0,start:[0,-.6],bench:[-8.84,-1.2,Math.PI/2],boards:[[-3,3.82,Math.PI],[3.1,3.82,Math.PI],[8.81,0.3,-Math.PI/2],[-8.81,1.7,Math.PI/2],[-8.81,-3.9,Math.PI/2],[-0.4,-13.81,0],[8.81,-16.5,-Math.PI/2],[2.9,-20.82,0]],pads:[['spikes',0,2.2],['turret',2.9,-1.5],['barrel',0,-11.3],['spikes',6,-13],['barrel',5.5,-18.4],['turret',-4,-12.7]],
  loose:[[3.9,1.15,.3,0],[6.5,1.15,.5,1],[-4.9,1.2,-5,0],[-1.7,1.2,-4.2,2],[1.7,1.2,-9.4,1],[5,1.2,-10,2],[-6,1.2,-15.2,0],[4,1,-15.4,2]],props:marketProps},
 station:{ground:'stone',echo:3,sky:0x1f201e,name:'Ash Street',text:'A dead train and two open tunnels',dark:true,amb:[.31,.3,.36],
  rooms:{tracks:[-20,-8,20,-3],platform:[-14,-3,14,4],hall:[-7,4,7,11]},
  pal:{tracks:{wall:0x5c5a53,low:0x45433d,tile:'dirt',trim:0x35332f,floor:[0x45413a,0x3b3731,0x4e493f],ceil:0x35342f},platform:{wall:0x9a9c88,low:0x566a5d,brick:0x6f665a,tile:'slab',trim:0x3f5248,floor:[0x7b786d,0x6f6c62],ceil:0x55564d},hall:{wall:0x8d816b,low:0x664636,trim:0x5d4a38,floor:[0x8a836f,0x6a6353],ceil:0x56524a,tile:'check'}},
  walls:[['z',-8,-20,20,[]],['x',-20,-8,-3,[['g',-5.5,3.6]]],['x',20,-8,-3,[['g',-5.5,3.6]]],['z',-3,-20,-14,[]],['z',-3,14,20,[]],['x',-14,-3,4,[['w',.5]]],['x',14,-3,4,[['w',.5]]],['z',4,-14,14,[['w',-10.5],['o',-3.6,2.6],['o',3.6,2.6],['w',10.5]]],['x',-7,4,11,[['w',7.6]]],['x',7,4,11,[['w',7.6]]],['z',11,-7,7,[['g',0,3]]]],
  lamps:[[-9,2.9,.4,TUBE,2.2,9],[0,2.9,.4,TUBE,2.1,9],[9,2.9,.4,0xc8ccb0,1.8,8.5],[0,2.8,7.4,BULB,2.3,8.5],[-15,2.6,-5.5,0xb85a38,1.5,7],[16,2.6,-5.5,0xb85a38,1.5,7]],
  fires:[[12.6,-1.9],[-5.8,9.8]],holes:[],view:[-4.5,1.7,1.9,1.9],face:0,start:[0,-.4],bench:[0,3.84,Math.PI],boards:[[-6.05,3.85,Math.PI],[6.05,3.85,Math.PI],[-6.15,4.15,0],[6.15,4.15,0],[-12.8,3.85,Math.PI],[-11,-7.84,0],[11.5,-7.84,0],[-17,-3.16,Math.PI]],pads:[['spikes',-15.5,-5.6],['spikes',14.5,-4],['barrel',-8,-4],['spikes',0,8.8],['turret',6.6,-1.2],['turret',-6.6,-1.2]],
  loose:[[-8,.62,2.9,0],[8,.62,2.9,1],[-4.9,1.2,6.2,1],[4.9,1.2,6.2,0],[-2,.2,-3.6,2],[11,.2,-3.6,2]],props:stationProps},
 yard:{ground:'dirt',echo:.6,sky:0x45463f,name:'Rust Row',text:'Open sky, nowhere to hide',open:['yard'],amb:[.34,.34,.37],
  rooms:{yard:[-13,-12,13,10],shed:[13,-6,20,2]},
  pal:{yard:{wall:0x7a6a58,trim:0x5b4636,tile:'dirt',floor:[0x6a5e4c,0x5c5142,0x776a54],ceil:0,tin:true},shed:{wall:0x74756b,low:0x4f5650,tile:'slab',trim:0x4a443a,floor:[0x5a5850,0x504e47],ceil:0x47453e,beams:true}},
  walls:[['z',10,-13,13,[['g',-7,2.8],['w',5]]],['z',-12,-13,13,[['w',-8],['g',3,2.8]]],['x',-13,-12,10,[['w',-5],['w',5]]],['x',13,-12,10,[['o',-2,2.6],['w',7.2]]],['z',-6,13,20,[['w',16.5]]],['z',2,13,20,[]],['x',20,-6,2,[['w',-2]]]],
  lamps:[[0,5.5,-1,0xb4bcbc,1.9,20],[16.5,2.7,-2,BULB,2.2,7.5],[9,3,6,0xffb877,1.1,6]],
  fires:[[-3.4,5.6],[8.6,-8.8],[-10.8,-1.4]],holes:[],view:[2.8,1.8,5.6,.9],face:.8,start:[4.5,3.6],bench:[12.84,3.3,-Math.PI/2],boards:[[2.2,9.8,Math.PI],[8.6,9.8,Math.PI],[12.81,-5.1,-Math.PI/2],[-0.6,9.8,Math.PI],[5.9,-11.8,0],[-12.8,0.9,Math.PI/2],[-2.5,-11.8,0],[18.7,-5.85,0]],pads:[['spikes',-7,8],['spikes',3,-10],['barrel',-9.6,-8],['turret',4.4,-.2],['barrel',0,8],['turret',-5.6,-2.4]],
  loose:[[-1,.2,3,2],[7.4,.9,2.9,0],[18.4,1.15,1.3,1],[17,1.15,1.3,0],[-8.6,.2,4,2],[5,.2,-6,2]],props:yardProps},
 ...MORE
};
function marketProps(B,on,always,{block,rubble}){
 const goods=[0x9a5a48,0x6a8488,0xb08a34,0x6a6a74,0x6f7a4e,0x8a7a60];
 for(const [x,z,l,ok] of [[0,0,1],[-6.4,-5,1],[3.3,-8.6,1],[-3,-12.6,1],[5,-2.6,0],[-6.2,-10.4,0]].map(a=>[...a])){B.box(x,3,z,.24,.07,2,0x6a655a,0,0,l?0:.2);(l?on:B).box(x,2.95,z,.08,.05,1.8,l?0xe6e6cc:0x3c3a35,0,0,l?0:.2);}
 // aisles, half stripped
 [-5,-1.7,1.7,5].forEach((x,a)=>{for(const [z0,tip] of [[-9.6,0],[-4.6,a===2?.16:0]]){const L=3;B.box(x,.95,z0,.07,1.9,L,0x6c6a5e,0,0,tip);for(const s of [-1,1])for(let k=0;k<4;k++){const y=.14+k*.5;B.box(x+s*.24-tip*y,y,z0,.42,.045,L,0x85806e,0,0,tip);B.box(x+s*.46-tip*y,y+.005,z0,.012,.07,L,0x8a4a3c,0,0,tip);for(let i=0;i<7;i++){const q=hash(i+a*9+k*3.1,z0+s);if(q<.52)continue;const h=.13+.2*hash(i,k+a);const g=goods[Math.floor(hash(i+k,a+z0)*6)],gz=z0-L/2+.25+i*.42;if(hash(i*2.3,k+a)>.6)for(const o of [-.08,.07]){B.cyl(x+s*.27-tip*y,y+.1,gz+o,.06,.06,.15,g,8);B.cyl(x+s*.27-tip*y,y+.1,gz+o,.062,.062,.05,0xa09a86,8);}else B.box(x+s*.25-tip*y,y+.03+h/2,gz,.24,h,.2+.14*hash(i,a),g,q*.5-.3,0,tip);}}for(const e of [-1,1])B.box(x,.97,z0+e*L/2,.96,1.94,.05,[0x8a4a3c,0x5a6e70][a%2],0,0,tip),B.box(x-tip*1.7,1.72,z0+e*(L/2+.03),.8,.26,.02,0xb0a68a,0,0,tip+.02*e),B.box(x-tip*1.7,1.72,z0+e*(L/2+.042),.5,.05,.01,0x4a3a30,0,0,tip+.02*e),B.box(x,.06,z0+e*(L/2+.03),.98,.12,.02,0x35322c,0,0,tip);block(x,z0,.98,3.1,1.95);}});
 // tills
 for(const [x,r] of [[4,0],[6.6,.12]]){B.box(x,.5,.5,.75,1,2,0x77604a,r);B.box(x,1.03,.5,.85,.07,2.1,0x9a947f,r);B.box(x+.1,1.2,.95,.34,.26,.3,0x35342f,r+.4);B.box(x,1.075,.1,.5,.03,1.1,0x2a2824,r);block(x,.5,.95,2.2,1.1);}
 // carts, one on its side
 for(const [x,z,r,t] of [[-3.6,1.4,.6,0],[1.9,-12.5,2.2,0],[-6.9,-12,.3,1.5]])cart(B,x,z,r,t),block(x,z,.7,.7,.9);
 // freezers
 for(const z of [-9,-11]){B.box(8.45,1,z,.9,2,1.9,0x8a8f88);B.box(7.98,1.05,z,.03,1.6,1.7,0x23282a);for(let i=0;i<3;i++)B.box(7.96,.5+i*.5,z,.02,.03,1.7,0x9a9a90);B.box(7.95,1.1,z-.3,.01,.9,.02,0xb8bcb0,0,.5);block(8.45,z,.95,1.95,2);}
 B.box(-4.5,2.75,-13.82,4,.45,.04,0x7a3f34,0,0,.05);
 // stockroom pallets and racks
 for(const [x,z,n] of [[-7.6,-15.2,3],[-.2,-19.6,3],[-2.6,-19.9,2],[3.5,-15.3,2],[8,-19.6,2]]){for(const q of [-.45,0,.45])B.box(x,.05,z+q,1.2,.1,.1,0x5c4430);for(let i=0;i<5;i++)B.box(x-.5+i*.25,.125,z,.17,.03,1.1,0x7a5c3e);for(let i=0;i<n;i++){const X=x+(hash(i,x)-.5)*.12,y=.37+i*.45,w=1.02-.08*i,r=(hash(i,z)-.5)*.3;B.box(X,y,z,w,.44,.95,i%2?0x9a7a54:0x866846,r);B.box(X,y,z,w*.16,.452,.962,0xb9a888,r);B.box(X,y+.1,z,w+.012,.012,.962,0x5f4830,r);const c=Math.cos(r),s=Math.sin(r);B.box(X+c*w*.28+s*.478,y-.06,z-s*w*.28+c*.478,.2,.14,.008,0xc9c0a4,r);}block(x,z,1.2,1.15,.2+n*.45);}
 for(const z of [-16.3])B.box(1.82,1.4,z,.1,1.2,.8,0x8a7038);
 rubble(B,-1.6,-2,.7,12);rubble(B,3.4,-12.2,.8,10);rubble(B,-7.5,-19,.8,12);rubble(B,1.2,3.2,.7,12);
 for(let i=0;i<60;i++)B.box(-8.4+hash(i,3)*17,.008,-13.5+hash(i,4)*17,.2,.006,.28,goods[i%6],hash(i,5)*6);
}
/** A wire shopping cart. tip lays it on its side. */
function cart(B,x,z,r,tip){const M=new THREE.Matrix4().compose(V(x,tip?.27:0,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,r,tip,'YXZ')),V(1,1,1)),P=(a,b,c)=>V(a,tip?b-.45:b,c).applyMatrix4(M),W=0x8d8c84,D=0x6a6963,top=[[-.25,.96,-.42],[.25,.96,-.42],[.29,.98,.42],[-.29,.98,.42]],low=[[-.19,.5,-.34],[.19,.5,-.34],[.22,.46,.36],[-.22,.46,.36]],mix=(a,b,t)=>P(...a.map((v,i)=>v+(b[i]-v)*t));
 for(let i=0;i<4;i++){const j=(i+1)%4,n=i%2?6:4;rod(B,P(...top[i]),P(...top[j]),.02,W);rod(B,P(...low[i]),P(...low[j]),.016,D);for(const h of [.33,.67])rod(B,mix(low[i],top[i],h),mix(low[j],top[j],h),.008,W);for(let k=0;k<n;k++){const t=k/n;rod(B,mix(low[i],low[j],t),mix(top[i],top[j],t),k?.008:.018,W);}}
 for(let k=1;k<5;k++)rod(B,mix(low[0],low[3],k/5),mix(low[1],low[2],k/5),.008,D);for(const s of [-1,1]){rod(B,P(s*.22,.48,.34),P(s*.2,.14,-.1),.022,D);rod(B,P(s*.2,.14,-.42),P(s*.24,.14,.4),.024,D);rod(B,P(s*.28,.97,.4),P(s*.28,1.04,.54),.02,D);for(const q of [-.38,.36]){rod(B,P(s*.21,.13,q),P(s*.21,.06,q+.02),.018,D);rod(B,P(s*.21-.016,.055,q+.02),P(s*.21+.016,.055,q+.02),.1,0x25231f);}}rod(B,P(-.29,1.04,.54),P(.29,1.04,.54),.035,0x8a4a3c);}
function stationProps(B,on,always,{block,rubble}){
 for(const [x,l] of [[-9,1],[-4.5,0],[0,1],[4.5,0],[9,1]]){B.box(x,3.02,.4,2.2,.08,.26,0x5a594f,0,0,l?0:.14);(l?on:B).box(x,2.97,.4,2,.05,.08,l?0xe6e6cc:0x38362f,0,0,l?0:.14);}
 B.cyl(0,2.95,7.4,.03,.03,.5,0x2a2622,5);always.geo(new THREE.IcosahedronGeometry(.08),new THREE.Matrix4().setPosition(0,2.68,7.4),0xffdca0);for(const x of [-15,16])always.box(x,2.6,-7.8,.3,.14,.08,0xb85a38);
 // rails, sleepers and the platform's worn edge
 for(const z of [-6.9,-5.5,-4.6,-3.9])if(z!==-4.6)B.box(0,.05,z===-5.5?-4.2:z,40,.07,.08,0x6a5a4c);for(let i=0;i<46;i++)B.box(-19.6+i*.87,.015,-5.6,.24,.05,3.6,0x40342a,(hash(i,1)-.5)*.08);
 for(let i=0;i<28;i++)if(hash(i,9)>.15)B.box(-13.5+i,.02,-2.85,.94,.05,.34,i%2?0xa08a48:0x8f7c42);
 // the train that never left
 const tx=3,tz=-6.35;B.box(tx,.5,tz,11.6,.5,2.3,0x2b2a27);B.prism(tx,.72,tz,[[-1.22,0],[1.22,0],[1.26,.3],[1.25,1.05],[-1.25,1.05],[-1.26,.3]],12,0x727c75);B.prism(tx,1.77,tz,[[-1.25,0],[1.25,0],[1.2,.85],[1.02,1.14],[.6,1.3],[-.6,1.3],[-1.02,1.14],[-1.2,.85]],12,0x5f6963);for(const s of [-1,1]){const e=tx+s*6.02;B.box(e,2.25,tz-.02,.04,.8,.8,0x1b1e1f);for(const k of [-.78,.78])B.box(e,2.3,tz+k,.04,.6,.5,0x1b1e1f);B.box(e,1.2,tz,.05,.14,2.3,0x8a4a3c);for(const k of [-.8,.8]){B.box(e+s*.03,.98,tz+k,.08,.16,.26,0xb0a68a);B.box(e+s*.05,.56,tz+k*.8,.3,.14,.2,0x35332f);}B.box(e+s*.08,.52,tz,.3,.18,.5,0x2b2a27);}B.box(tx,1.55,tz+1.26,12,.16,.03,0x8a4a3c);for(const k of [-3.4,0,3.6])B.box(tx+k,3.08,tz,1.5,.12,1,0x474c48);
 for(let i=0;i<7;i++){const x=tx-5+i*1.68;if(i%3===1){for(const s of [-.33,.33])B.box(x+s,1.75,tz+1.25,.62,2.1,.05,0x737d76);B.box(x,1.75,tz+1.28,.05,2.1,.03,0x1c1b19);}else{B.box(x,2.2,tz+1.24,1.2,.75,.04,0x1b1e1f);B.box(x+.2,2.25,tz+1.27,.02,.6,.02,0x7a8280,0,0,.7);}}
 for(let i=0;i<4;i++)B.cyl(tx-4.6+i*3,.34,tz+1,.34,.34,.2,0x1f1d1a,8,Math.PI/2);block(tx,tz,12,2.6,3);
 // pillars and benches
 for(const x of [-10.4,-5.2,5.2,10.4]){B.box(x,1.6,-1.7,.55,3.2,.55,0x8d917f);B.box(x,.14,-1.7,.72,.28,.72,0x4f5a50);B.box(x,3.05,-1.7,.74,.22,.74,0x4f5a50);B.box(x,1.25,-1.7,.585,.14,.585,0x566a5d);B.box(x,2,-1.41,.46,.6,.03,0x3a3e38);B.box(x,2,-1.39,.4,.54,.02,0xa79d83);B.box(x,2.14,-1.378,.3,.1,.01,0x8a4a3c);for(let i=0;i<3;i++)B.box(x-.03*i,1.98-i*.07,-1.378,.3-.05*i,.022,.01,0x55524a);block(x,-1.7,.6,.6,3.2);}
 for(const x of [-8,8]){B.box(x,.48,3.2,2.2,.08,.5,0x7a5636);B.box(x,.85,3.45,2.2,.4,.06,0x7a5636);for(const s of [-.9,.9])B.box(x+s,.24,3.25,.08,.48,.45,0x3a3834);block(x,3.3,2.2,.6,1);}
 // hall: turnstiles, a ticket booth and fallen sign
 for(const x of [-5.9,-4.9,-3.9,3.9,4.9,5.9]){B.box(x,.52,6.2,.3,1.04,1.1,0x6c6e66);B.box(x,1.07,6.2,.34,.06,1.15,0x9a9a8a);block(x,6.2,.36,1.15,1.1);for(let i=0;i<3;i++)B.box(x+.3,.85,6.2,.45,.035,.035,0xa8aca8,0,i*2.1,.25);}
 B.box(6,1.3,10.1,1.5,2.6,1.4,0x6e5844);B.box(6,1.6,9.38,1.1,.8,.04,0x20221f);B.box(6,2.75,9.4,1.5,.3,.1,0x8a4a3c);block(6,10.1,1.55,1.45,2.6);
 B.box(-10.5,.2,-.6,2.2,.5,.08,0x4f6257,.5,-1.25);for(let i=0;i<60;i++)B.box(-13.5+hash(i,3)*27,.008,-2.5+hash(i,4)*13,.2,.006,.26,[0x9a917c,0x7c7462,0x5f594d][i%3],hash(i,5)*6);
 rubble(B,-11.9,2.9,.8,14);rubble(B,11.6,2.8,.8,12);rubble(B,-17.4,-4,.8,14);rubble(B,17.2,-6.8,.8,14);rubble(B,-3,9.9,.7,10);
}
function yardProps(B,on,always,{block,rubble}){
 const cols=[0x7a4436,0x5a6a68,0x8a7440,0x5e5a66,0x6a6a5a,0x7a5a40];
 // flattened cars, stacked
 const car=(x,y,z,r,c)=>{const q=V(0,1,0),at=(a,b,f)=>V(a,b,f).applyAxisAngle(q,r).add(V(x,y,z)),bx=(a,b,f,w,h,d,k)=>{const p=at(a,b,f);B.box(p.x,p.y,p.z,w,h,d,k,r);},lo=shade(c,.72).getHex();
  B.prism(x,y+.04,z,[[-1.86,.04],[-1.78,0],[1.8,0],[1.92,.08],[1.95,.24],[1.72,.35],[.78,.4],[.5,.36],[-.95,.38],[-1.2,.42],[-1.88,.36],[-1.93,.2]],1.72,c,r);B.prism(x,y+.4,z,[[.82,0],[.42,.19],[-.3,.16],[-.9,.21],[-1.28,.02]],1.5,lo,r);B.prism(x,y+.41,z,[[.66,.015],[.4,.14],[-.28,.115],[-.86,.15],[-1.1,.02]],1.54,0x1d1d1b,r);
  for(const s of [-1,1]){bx(s*.87,.3,0,.02,.03,3.3,lo);bx(s*.872,.24,-.12,.015,.24,.02,0x2a2622);bx(s*.872,.24,.62,.015,.24,.02,0x2a2622);for(const f of [-1.2,1.22])B.prism(...at(s*.77,.02,f).toArray(),[[-.34,0],[.34,0],[.28,.22],[.12,.32],[-.12,.32],[-.28,.22]],.22,0x171614,r);bx(s*.62,.27,1.93,.3,.1,.05,0xa8a492);bx(s*.66,.28,-1.91,.26,.09,.05,0x8a3a2c);}bx(0,.12,1.96,1.6,.09,.08,0x7a786e);bx(0,.12,-1.94,1.6,.09,.08,0x7a786e);bx(0,.25,1.94,.8,.08,.04,0x2a2926);};
 for(const [x,z,r,n] of [[-9.2,2.2,0,3],[-9,-4.8,1.57,4],[9.8,-4.9,0,3],[.2,-6.4,1.57,2],[8.4,1,1.57,1]]){for(let i=0;i<n;i++)car(x+(hash(i,x)-.5)*.3,i*.68,z+(hash(i,z)-.5)*.3,r+(hash(i,4)-.5)*.16,cols[(i+Math.abs(x|0))%6]);const s=Math.abs(Math.sin(r))>.5;block(x,z,s?3.9:1.9,s?1.9:3.9,n*.68+.1);}
 // the bus
 B.prism(-1,.5,1.3,[[-1.06,0],[1.06,0],[1.1,.12],[1.1,1.72],[.98,2],[.7,2.16],[-.7,2.16],[-.98,2],[-1.1,1.72],[-1.1,.12]],7.6,0x8f763a);for(const s of [-1,1]){const e=-1+s*3.82;B.box(e,1.85,1.3,.03,.8,1.8,0x1e2120);B.box(e+s*.01,1.85,1.3,.03,.8,.06,0x75602f);B.box(e+s*.05,.62,1.3,.14,.2,2.1,0x35322c);for(const k of [-.8,.8])B.box(e+s*.02,1.05,1.3+k,.04,.2,.28,s>0?0xb0a68a:0x8a3a2c);B.box(e+s*.01,1.05,1.3,.03,.34,.9,0x35322c);}for(const k of [-3,-.8,1.2])B.box(k-.4,2.7,1.3,.9,.1,.8,0x75602f);B.box(1.9,1.45,2.41,.9,1.75,.03,0x2a2622);B.box(1.9,1.5,2.43,.03,1.6,.02,0x75602f);B.box(-1,.42,1.3,7.4,.25,2,0x2a2824);for(let i=0;i<6;i++)for(const s of [-1,1])B.box(-3.9+i*1.16,1.85,1.3+s*1.1,.95,.65,.04,0x1e2120);for(const x of [-3.3,1.6])for(const s of [-1,1])B.cyl(x,.42,1.3+s,.42,.42,.24,0x1d1b18,9,Math.PI/2);B.box(-1,1.2,2.42,7.6,.1,.02,0x2a2622);block(-1,1.3,7.7,2.3,2.6);
 // containers and tires
 B.box(-5.4,1.25,-9.6,5.6,2.5,2.3,0x5c4a3c);for(let i=0;i<14;i++)B.box(-8+i*.4,1.25,-8.43,.12,2.3,.05,0x6e5846);block(-5.4,-9.6,5.7,2.4,2.5);
 for(const [x,z,n] of [[10.9,8.6,4],[10.1,7.7,2],[-11.9,8.8,3],[6.6,-2.9,2],[-4,-5.6,3]]){for(let i=0;i<n;i++){B.cyl(x+(hash(i,x)-.5)*.1,.13+i*.25,z,.4,.4,.23,0x25231f,9);B.cyl(x,.25+i*.25,z,.2,.2,.02,0x12110f,8);}block(x,z,.8,.8,n*.25);}
 // light pole, bent crane arm
 B.cyl(9,1.9,6,.06,.09,3.8,0x4a443c,6);always.box(9,3.6,6,.4,.12,.2,0xffdca0);block(9,6,.25,.25,3);B.box(-11.4,2.6,-10.6,.5,5.2,.5,0x8a6a34);B.box(-9,5,-10.6,5.2,.35,.35,0x8a6a34,0,0,.14);B.cyl(-6.9,4.1,-10.6,.02,.02,2,0x2a2622,4);B.cyl(-6.9,3.05,-10.6,.55,.55,.18,0x4a4844,9);block(-11.4,-10.6,.7,.7,3);
 // shed
 B.box(17.6,.9,1.4,3.4,.1,.8,0x8a6844);for(const x of [16,19.2])B.box(x,.45,1.4,.1,.9,.7,0x5c4632);B.box(17.8,1.08,1.5,.5,.25,.3,0x7a4436,.3);block(17.6,1.4,3.4,.85,1);B.cyl(16.5,2.9,-2,.015,.015,.6,0x2a2622,4);always.geo(new THREE.IcosahedronGeometry(.07),new THREE.Matrix4().setPosition(16.5,2.62,-2),0xffdca0);
 for(const z of [-3.6,-4.6]){B.box(13.5,.85,z,.5,1.62,.86,0x59616c);B.box(13.5,1.68,z,.54,.05,.9,0x464d55);for(const q of [-.21,.21]){B.box(13.765,.86,z+q,.03,1.5,.39,0x66707c);for(let i=0;i<3;i++)B.box(13.785,1.35+i*.06,z+q,.01,.02,.22,0x2c3034);B.box(13.79,.86,z+q+.12,.02,.12,.03,0xa09a88);}}block(13.75,-4.1,.75,1.9,1.6);
 rubble(B,-2.6,-2.4,1,18);rubble(B,6,8.4,.9,14);rubble(B,-11.8,-8,.9,12);rubble(B,2.2,5.8,.8,12);rubble(B,10.8,-10.4,1,14);rubble(B,-5.8,6.5,.7,10);
 for(let i=0;i<50;i++){const a=hash(i,6)*6;B.box(-12.4+hash(i,3)*25,.01,-11.4+hash(i,4)*21,.3+hash(i,7)*.5,.012,.08,[0x7a5a40,0x5f5a50,0x8a7a60][i%3],a);}
}
