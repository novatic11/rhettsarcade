// The places you can hold. Each one is plain data plus a function that fills it with things.
// walls: [axis, where, from, to, openings]; openings: ['w' window | 'o' open doorway | 'g' gate they walk in through, centre, width]
import * as THREE from '../vendor/three.min.js';
import {PAINT} from './scrap.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),hash=(x,z)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return s-Math.floor(s);},shade=(hex,f)=>new THREE.Color(hex).multiplyScalar(f),WALL_H=3.2;
const TUBE=0xd8dcc2,BULB=0xffc98a;
export const MAPS={
 arcade:{name:'Last Arcade',text:'Four rooms and ten ways in',
  rooms:{lobby:[-6,-5,6,5],floor:[-10,-23,10,-5],diner:[6,-5,18,7],shop:[10,-23,22,-5]},
  pal:{lobby:{wall:0x8f8570,trim:0x5a4632,floor:[0x6a5440,0x5b4836,0x74604a],ceil:0x5d574c,tile:'plank'},floor:{wall:0x6f7168,trim:0x4a4038,floor:[0x57554d,0x4b4a44,0x615d52],ceil:0x4c4a44,beams:true},diner:{wall:0x7f8d80,trim:0x8a7a5c,floor:[0xa89d84,0x6b4a3c],ceil:0x5c6058,tile:'check'},shop:{wall:0x7a6252,trim:0x54463a,floor:[0x66645e,0x5b5a55,0x6f6c63],ceil:0x4a4843,beams:true}},
  walls:[['z',5,-6,6,[['w',-3],['w',3]]],['z',7,6,18,[['w',10],['w',15]]],['z',-5,-10,22,[['o',0,2.4],['o',8,2],['o',14,2.2]]],['z',-23,-10,22,[['w',-5],['w',4],['w',16]]],['x',-6,-5,5,[['w',0]]],['x',6,-5,7,[['o',0,2.4]]],['x',-10,-23,-5,[['w',-14]]],['x',18,-5,7,[['w',1]]],['x',10,-23,-5,[['o',-14,2.2]]],['x',22,-23,-5,[['w',-13]]]],
  lamps:[[0,2.75,0,BULB,2,9],[3.5,2,-3,0xffb877,.6,4.5],[0,2.6,-20.3,BULB,1.3,5.5],[20.6,2.5,-18,0xffb060,1.5,7],[-5,2.9,-13.4,TUBE,2.3,9.5],[5,2.9,-14,TUBE,2.1,9],[3,2.9,-20,TUBE,1.5,7.5],[10,2.9,1,0xe2dcb8,2.3,9],[18,2.9,-15,TUBE,2.4,9.5],[20.4,1.9,-7.2,0xc8b48a,1.9,6]],
  fires:[[-8.7,-7.2],[16.6,-3.6],[12.2,-10.8]],holes:[[-3.4,-12.4,1.5],[6.6,-19,1.2],[15.4,4,1.4],[15.6,-19.6,1.3],[-4,2.6,.8]],
  start:[.6,1.6],bench:[.15,4.84,Math.PI],pads:[['spikes',0,-6.6],['barrel',-2,-16.4],['turret',7.3,1.9],['spikes',13.9,-3.6],['barrel',14.2,-9.4],['turret',1.6,-9.4]],
  loose:[[2.9,1.3,-3.1,0],[4.3,1.3,-2.9,1],[-4.9,.7,-2.7,2],[11,1.25,.7,0],[12.2,1.25,.75,1],[14.5,1.25,.65,0],[8,.95,4.4,1],[16.3,.95,4.6,0],[.3,1,-12.2,2],[19.6,1.1,-22.3,0],[20.5,1.1,-22.3,2],[17.3,1.25,-20,2]],props:arcadeProps},
 market:{name:'Save-Rite',text:'Long aisles, smashed front doors',
  rooms:{store:[-9,-14,9,4],stock:[-9,-21,2,-14],dock:[2,-21,9,-14]},
  pal:{store:{wall:0x8b8a78,trim:0x6a4438,floor:[0x8f8a78,0x857f6e,0x9a947f],ceil:0x5f5d52},stock:{wall:0x6e6456,trim:0x4c443a,floor:[0x5c5a54,0x53514b],ceil:0x48463f,beams:true},dock:{wall:0x66706c,trim:0x4a504c,floor:[0x5a5c58,0x4e504c],ceil:0x464843,beams:true}},
  walls:[['z',4,-9,9,[['w',-6],['g',0,2.6],['w',6]]],['x',-9,-21,4,[['w',-7],['w',-17.5]]],['x',9,-21,4,[['w',-4.5]]],['z',-21,-9,9,[['w',-5],['g',5.5,2.6]]],['z',-14,-9,9,[['o',-4,2.4],['o',6,2.4]]],['x',2,-21,-14,[['o',-17.4,2.2]]]],
  lamps:[[0,2.9,0,TUBE,2.2,9],[-6.4,2.9,-5,TUBE,1.9,8.5],[3.3,2.9,-8.6,TUBE,2,8.5],[-3,2.9,-12.6,0xc8ccb0,1.4,6.5],[-4,2.7,-17.5,BULB,1.9,7.5],[5.6,2.7,-17.4,BULB,1.7,7]],
  fires:[[7.9,-12.9],[-7.9,2.7]],holes:[[-1.6,-5.4,1.3],[6.9,-7.5,1],[-7,-19.4,1]],start:[0,-.6],bench:[-8.84,-1.2,Math.PI/2],pads:[['spikes',0,2.2],['turret',2.9,-1.5],['barrel',0,-11.3],['spikes',6,-13],['barrel',5.5,-18.4],['turret',-4,-12.7]],
  loose:[[3.9,1.15,.3,0],[6.5,1.15,.5,1],[-4.9,1.2,-5,0],[-1.7,1.2,-4.2,2],[1.7,1.2,-9.4,1],[5,1.2,-10,2],[-6,1.2,-15.2,0],[4,1,-15.4,2]],props:marketProps},
 station:{name:'Ash Street',text:'A dead train and two open tunnels',dark:true,
  rooms:{tracks:[-20,-8,20,-3],platform:[-14,-3,14,4],hall:[-7,4,7,11]},
  pal:{tracks:{wall:0x4e4d48,trim:0x35332f,floor:[0x3c3933,0x45413a,0x332f2a],ceil:0x35342f},platform:{wall:0x8d917f,trim:0x4f6257,floor:[0x77746a,0x6c6a60,0x828074],ceil:0x55564d},hall:{wall:0x857a66,trim:0x5d4a38,floor:[0x86806e,0x6f6858],ceil:0x56524a,tile:'check'}},
  walls:[['z',-8,-20,20,[]],['x',-20,-8,-3,[['g',-5.5,3.6]]],['x',20,-8,-3,[['g',-5.5,3.6]]],['z',-3,-20,-14,[]],['z',-3,14,20,[]],['x',-14,-3,4,[['w',.5]]],['x',14,-3,4,[['w',.5]]],['z',4,-14,14,[['w',-10.5],['o',-3.6,2.6],['o',3.6,2.6],['w',10.5]]],['x',-7,4,11,[['w',7.6]]],['x',7,4,11,[['w',7.6]]],['z',11,-7,7,[['g',0,3]]]],
  lamps:[[-9,2.9,.4,TUBE,2.2,9],[0,2.9,.4,TUBE,2.1,9],[9,2.9,.4,0xc8ccb0,1.8,8.5],[0,2.8,7.4,BULB,2.3,8.5],[-15,2.6,-5.5,0xb85a38,1.5,7],[16,2.6,-5.5,0xb85a38,1.5,7]],
  fires:[[12.6,-1.9],[-5.8,9.8]],holes:[],start:[0,-.4],bench:[0,3.84,Math.PI],pads:[['spikes',-15.5,-5.6],['spikes',14.5,-4],['barrel',-8,-4],['spikes',0,8.8],['turret',6.6,-1.2],['turret',-6.6,-1.2]],
  loose:[[-8,.62,2.9,0],[8,.62,2.9,1],[-4.9,1.2,6.2,1],[4.9,1.2,6.2,0],[-2,.2,-3.6,2],[11,.2,-3.6,2]],props:stationProps},
 yard:{name:'Rust Row',text:'Open sky, nowhere to hide',open:['yard'],amb:[.34,.34,.37],
  rooms:{yard:[-13,-12,13,10],shed:[13,-6,20,2]},
  pal:{yard:{wall:0x7a6a58,trim:0x5b4636,floor:[0x6a5e4c,0x5e5343,0x756853],ceil:0,tin:true},shed:{wall:0x6c6e66,trim:0x4a443a,floor:[0x5a5850,0x504e47],ceil:0x47453e,beams:true}},
  walls:[['z',10,-13,13,[['g',-7,2.8],['w',5]]],['z',-12,-13,13,[['w',-8],['g',3,2.8]]],['x',-13,-12,10,[['w',-5],['w',5]]],['x',13,-12,10,[['o',-2,2.6],['w',7.2]]],['z',-6,13,20,[['w',16.5]]],['z',2,13,20,[]],['x',20,-6,2,[['w',-2]]]],
  lamps:[[0,5.5,-1,0xb4bcbc,1.9,20],[16.5,2.7,-2,BULB,2.2,7.5],[9,3,6,0xffb877,1.1,6]],
  fires:[[-3.4,5.6],[8.6,-8.8],[-10.8,-1.4]],holes:[],start:[4.5,3.6],bench:[12.84,3.3,-Math.PI/2],pads:[['spikes',-7,8],['spikes',3,-10],['barrel',-9.6,-8],['turret',4.4,-.2],['barrel',0,8],['turret',-5.6,-2.4]],
  loose:[[-1,.2,3,2],[7.4,.9,2.9,0],[18.4,1.15,1.3,1],[17,1.15,1.3,0],[-8.6,.2,4,2],[5,.2,-6,2]],props:yardProps}
};
function marketProps(B,on,always,{block,rubble}){
 const goods=[0x9a5a48,0x6a8488,0xb08a34,0x6a6a74,0x6f7a4e,0x8a7a60];
 for(const [x,z,l,ok] of [[0,0,1],[-6.4,-5,1],[3.3,-8.6,1],[-3,-12.6,1],[5,-2.6,0],[-6.2,-10.4,0]].map(a=>[...a])){B.box(x,3,z,.24,.07,2,0x6a655a,0,0,l?0:.2);(l?on:B).box(x,2.95,z,.08,.05,1.8,l?0xe6e6cc:0x3c3a35,0,0,l?0:.2);}
 // aisles, half stripped
 [-5,-1.7,1.7,5].forEach((x,a)=>{for(const [z0,tip] of [[-9.6,0],[-4.6,a===2?.16:0]]){const L=3;B.box(x,.95,z0,.07,1.9,L,0x6c6a5e,0,0,tip);for(const s of [-1,1])for(let k=0;k<4;k++){const y=.14+k*.5;B.box(x+s*.24-tip*y,y,z0,.42,.045,L,0x85806e,0,0,tip);for(let i=0;i<7;i++){const q=hash(i+a*9+k*3.1,z0+s);if(q<.52)continue;const h=.13+.2*hash(i,k+a);B.box(x+s*.25-tip*y,y+.03+h/2,z0-L/2+.25+i*.42,.24,h,.2+.14*hash(i,a),goods[Math.floor(hash(i+k,a+z0)*6)],q*.5-.3,0,tip);}}for(const e of [-1,1])B.box(x,.97,z0+e*L/2,.96,1.94,.05,[0x8a4a3c,0x5a6e70][a%2],0,0,tip);block(x,z0,.98,3.1,1.95);}});
 // tills
 for(const [x,r] of [[4,0],[6.6,.12]]){B.box(x,.5,.5,.75,1,2,0x77604a,r);B.box(x,1.03,.5,.85,.07,2.1,0x9a947f,r);B.box(x+.1,1.2,.95,.34,.26,.3,0x35342f,r+.4);B.box(x,1.075,.1,.5,.03,1.1,0x2a2824,r);block(x,.5,.95,2.2,1.1);}
 // carts, one on its side
 for(const [x,z,r,t] of [[-3.6,1.4,.6,0],[1.9,-12.5,2.2,0],[-6.9,-12,.3,1.5]]){for(let i=0;i<5;i++){B.box(x,.62-t*.16,z-.36+i*.18,.5,.42,.015,0x8a8a82,r,0,t);B.box(x-.24+i*.12,.62-t*.16,z,.015,.42,.74,0x7a7a72,r,0,t);}B.box(x,.3,z,.4,.03,.8,0x6a6a62,r,0,t);B.box(x,.92-t*.3,z+.42,.52,.04,.04,0x8a4a3c,r,0,t);block(x,z,.7,.7,.9);}
 // freezers
 for(const z of [-9,-11]){B.box(8.45,1,z,.9,2,1.9,0x8a8f88);B.box(7.98,1.05,z,.03,1.6,1.7,0x23282a);for(let i=0;i<3;i++)B.box(7.96,.5+i*.5,z,.02,.03,1.7,0x9a9a90);B.box(7.95,1.1,z-.3,.01,.9,.02,0xb8bcb0,0,.5);block(8.45,z,.95,1.95,2);}
 B.box(-4.5,2.75,-13.82,4,.45,.04,0x7a3f34,0,0,.05);
 // stockroom pallets and racks
 for(const [x,z,n] of [[-7.6,-15.2,3],[-.2,-19.6,3],[-2.6,-19.9,2],[3.5,-15.3,2],[8,-19.6,2]]){B.box(x,.08,z,1.2,.14,1.1,0x6e5238);for(let i=0;i<n;i++)B.box(x+(hash(i,x)-.5)*.12,.37+i*.45,z,1.02-.08*i,.44,.95,i%2?0x9a7a54:0x866846,(hash(i,z)-.5)*.3);block(x,z,1.2,1.15,.2+n*.45);}
 for(const z of [-16.3])B.box(1.82,1.4,z,.1,1.2,.8,0x8a7038);
 rubble(B,-1.6,-2,.7,12);rubble(B,3.4,-12.2,.8,10);rubble(B,-7.5,-19,.8,12);rubble(B,1.2,3.2,.7,12);
 for(let i=0;i<60;i++)B.box(-8.4+hash(i,3)*17,.008,-13.5+hash(i,4)*17,.2,.006,.28,goods[i%6],hash(i,5)*6);
}
function stationProps(B,on,always,{block,rubble}){
 for(const [x,l] of [[-9,1],[-4.5,0],[0,1],[4.5,0],[9,1]]){B.box(x,3.02,.4,2.2,.08,.26,0x5a594f,0,0,l?0:.14);(l?on:B).box(x,2.97,.4,2,.05,.08,l?0xe6e6cc:0x38362f,0,0,l?0:.14);}
 B.cyl(0,2.95,7.4,.03,.03,.5,0x2a2622,5);always.geo(new THREE.IcosahedronGeometry(.08),new THREE.Matrix4().setPosition(0,2.68,7.4),0xffdca0);for(const x of [-15,16])always.box(x,2.6,-7.8,.3,.14,.08,0xb85a38);
 // rails, sleepers and the platform's worn edge
 for(const z of [-6.9,-5.5,-4.6,-3.9])if(z!==-4.6)B.box(0,.05,z===-5.5?-4.2:z,40,.07,.08,0x6a5a4c);for(let i=0;i<46;i++)B.box(-19.6+i*.87,.015,-5.6,.24,.05,3.6,0x40342a,(hash(i,1)-.5)*.08);
 for(let i=0;i<28;i++)if(hash(i,9)>.15)B.box(-13.5+i,.02,-2.85,.94,.05,.34,i%2?0xa08a48:0x8f7c42);
 // the train that never left
 const tx=3,tz=-6.35;B.box(tx,.5,tz,11.6,.5,2.3,0x2b2a27);B.box(tx,1.25,tz,12,1.1,2.5,0x66706a);B.box(tx,2.35,tz,12,1.1,2.4,0x59625d);B.box(tx,1.55,tz+1.26,12,.16,.03,0x8a4a3c);B.box(tx,2.98,tz,11.8,.16,2.1,0x474c48);
 for(let i=0;i<7;i++){const x=tx-5+i*1.68;if(i%3===1){for(const s of [-.33,.33])B.box(x+s,1.75,tz+1.25,.62,2.1,.05,0x737d76);B.box(x,1.75,tz+1.28,.05,2.1,.03,0x1c1b19);}else{B.box(x,2.2,tz+1.24,1.2,.75,.04,0x1b1e1f);B.box(x+.2,2.25,tz+1.27,.02,.6,.02,0x7a8280,0,0,.7);}}
 for(let i=0;i<4;i++)B.cyl(tx-4.6+i*3,.34,tz+1,.34,.34,.2,0x1f1d1a,8,Math.PI/2);block(tx,tz,12,2.6,3);
 // pillars and benches
 for(const x of [-10.4,-5.2,5.2,10.4]){B.box(x,1.6,-1.7,.55,3.2,.55,0x8d917f);for(let i=0;i<3;i++)B.box(x,.5+i*.9,-1.7,.6,.06,.6,0x4f6257);B.box(x,2,-1.41,.42,.5,.02,0x2e332f);block(x,-1.7,.6,.6,3.2);}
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
 const car=(x,y,z,r,c)=>{B.box(x,y+.24,z,1.75,.38,3.8,c,r);B.box(x,y+.52,z,1.5,.22,2,shade(c,.7).getHex(),r);B.box(x,y+.53,z,1.56,.12,1.7,0x22221f,r);const n=V(0,0,1.9).applyAxisAngle(V(0,1,0),r);B.box(x+n.x,y+.28,z+n.z,1.5,.12,.06,0x9a9a8c,r);B.box(x-n.x,y+.28,z-n.z,1.5,.12,.06,0x8a4a3c,r);};
 for(const [x,z,r,n] of [[-9.2,2.2,0,3],[-9,-4.8,1.57,4],[9.8,-4.9,0,3],[.2,-6.4,1.57,2],[8.4,1,1.57,1]]){for(let i=0;i<n;i++)car(x+(hash(i,x)-.5)*.3,i*.68,z+(hash(i,z)-.5)*.3,r+(hash(i,4)-.5)*.16,cols[(i+Math.abs(x|0))%6]);const s=Math.abs(Math.sin(r))>.5;block(x,z,s?3.9:1.9,s?1.9:3.9,n*.68+.1);}
 // the bus
 B.box(-1,1.45,1.3,7.6,1.9,2.2,0x8a7238);B.box(-1,2.5,1.3,7.4,.3,2.1,0x75602f);B.box(-1,.42,1.3,7.4,.25,2,0x2a2824);for(let i=0;i<6;i++)for(const s of [-1,1])B.box(-3.9+i*1.16,1.85,1.3+s*1.1,.95,.65,.04,0x1e2120);for(const x of [-3.3,1.6])for(const s of [-1,1])B.cyl(x,.42,1.3+s,.42,.42,.24,0x1d1b18,9,Math.PI/2);B.box(-1,1.2,2.42,7.6,.1,.02,0x2a2622);block(-1,1.3,7.7,2.3,2.6);
 // containers and tires
 B.box(-5.4,1.25,-9.6,5.6,2.5,2.3,0x5c4a3c);for(let i=0;i<14;i++)B.box(-8+i*.4,1.25,-8.43,.12,2.3,.05,0x6e5846);block(-5.4,-9.6,5.7,2.4,2.5);
 for(const [x,z,n] of [[10.9,8.6,4],[10.1,7.7,2],[-11.9,8.8,3],[6.6,-2.9,2],[-4,-5.6,3]]){for(let i=0;i<n;i++){B.cyl(x+(hash(i,x)-.5)*.1,.13+i*.25,z,.4,.4,.23,0x25231f,9);B.cyl(x,.25+i*.25,z,.2,.2,.02,0x12110f,8);}block(x,z,.8,.8,n*.25);}
 // light pole, bent crane arm
 B.cyl(9,1.9,6,.06,.09,3.8,0x4a443c,6);always.box(9,3.6,6,.4,.12,.2,0xffdca0);block(9,6,.25,.25,3);B.box(-11.4,2.6,-10.6,.5,5.2,.5,0x8a6a34);B.box(-9,5,-10.6,5.2,.35,.35,0x8a6a34,0,0,.14);B.cyl(-6.9,4.1,-10.6,.02,.02,2,0x2a2622,4);B.cyl(-6.9,3.05,-10.6,.55,.55,.18,0x4a4844,9);block(-11.4,-10.6,.7,.7,3);
 // shed
 B.box(17.6,.9,1.4,3.4,.1,.8,0x8a6844);for(const x of [16,19.2])B.box(x,.45,1.4,.1,.9,.7,0x5c4632);B.box(17.8,1.08,1.5,.5,.25,.3,0x7a4436,.3);block(17.6,1.4,3.4,.85,1);B.cyl(16.5,2.9,-2,.015,.015,.6,0x2a2622,4);always.geo(new THREE.IcosahedronGeometry(.07),new THREE.Matrix4().setPosition(16.5,2.62,-2),0xffdca0);
 for(const z of [-3.6,-4.6])B.box(13.75,.8,z,.7,1.6,.8,0x59616c);block(13.75,-4.1,.75,1.9,1.6);
 rubble(B,-2.6,-2.4,1,18);rubble(B,6,8.4,.9,14);rubble(B,-11.8,-8,.9,12);rubble(B,2.2,5.8,.8,12);rubble(B,10.8,-10.4,1,14);rubble(B,-5.8,6.5,.7,10);
 for(let i=0;i<50;i++){const a=hash(i,6)*6;B.box(-12.4+hash(i,3)*25,.01,-11.4+hash(i,4)*21,.3+hash(i,7)*.5,.012,.08,[0x7a5a40,0x5f5a50,0x8a7a60][i%3],a);}
}
function arcadeProps(B,on,always,{block,roomAt,rubble}){
 // lights that still hang there; most are dead
 B.cyl(.0,3.02,0,.02,.02,.4,0x2a2622,4);B.cyl(0,2.82,0,.26,.1,.18,0x4a4036,7);always.geo(new THREE.IcosahedronGeometry(.07),new THREE.Matrix4().setPosition(0,2.72,0),0xffdca0);
 always.geo(new THREE.IcosahedronGeometry(.05),new THREE.Matrix4().setPosition(0,2.55,-20.9),0xffdca0);B.cyl(0,2.9,-20.9,.012,.012,.62,0x2a2622,4);
 const tubes=[[-5,-13.4,1,0],[5,-14,1,0],[3,-20,1,0],[10,1,1,0],[18,-15,1,0],[-6,-19.5,0,.22],[1,-8.6,0,-.15],[15,2,0,.3],[13,-18,0,0],[17,-8.5,0,-.25]];
 for(const [x,z,live,tip] of tubes){B.box(x,3.0-Math.abs(tip)*.9,z,1.5,.07,.22,0x6a655a,0,0,tip);(live?on:B).box(x,2.95-Math.abs(tip)*.9,z,1.34,.05,.07,live?0xe6e6cc:0x3c3a35,0,0,tip);if(tip)B.cyl(x-.6*Math.sign(tip),3.05,z,.008,.008,.35,0x2a2622,4);}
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
}
