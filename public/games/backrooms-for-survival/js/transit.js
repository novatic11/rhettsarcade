// Moving the player's own view into a way out, and back out of the matching one in the next level. The ride between is drawn by shaders-ride.js.
import {KIND} from './props-exits.js';
const P=Math.PI,E=x=>{const k=Math.max(0,Math.min(1,x));return k*k*(3-2*k);},mix=(a,b,k)=>a+(b-a)*k,turn=(a,b,k)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a))*k;
// Inside the mouth of a way out, looking in.
export const mouth=w=>{const K=KIND[w.kind],d=K.out>1&&!K.through?K.out*.52:Math.max(.10,K.out*.45);return{x:w.x+Math.sin(w.a)*d,z:w.z+Math.cos(w.a)*d,h:K.eye,yaw:w.a,pitch:K.tip||0};};
export class Through{
 // out: coming out of it instead of going in. from and to are views: {x, z, h, yaw, pitch}.
 constructor(w,view,out){this.w=w;this.out=out;this.t=0;this.done=false;const K=KIND[w.kind],m=mouth(w);this.len=out?1.5:1.35;if(out){this.a={...m,yaw:w.a+P,pitch:K.tip?Math.abs(K.tip)*.7:0};this.b=view;}else{this.a=view;this.b=m;}
  // Things with a rim are climbed over, so the view goes up before it goes down.
  this.hump=K.out>1.2?.45:K.eye<1.2?.10:0;}
 step(dt){this.t+=dt;const u=Math.min(1,this.t/this.len),a=this.a,b=this.b,m=E(u),t=E(this.out?u*1.15:u*1.7),h=E(this.out?u*1.3:u);
  this.view={x:mix(a.x,b.x,m),z:mix(a.z,b.z,m),h:mix(a.h,b.h,h)+Math.sin(m*P)*this.hump,yaw:turn(a.yaw,b.yaw,t),pitch:mix(a.pitch,b.pitch,this.out?m:E(u*1.4-.35))};this.shake=.004*Math.sin(u*P);this.veil=this.out?1-E(u*3.2):E((u-.78)/.2);if(this.t>=this.len)this.done=true;return this;}
 skip(){this.t=this.len;}drain(){return[];}}
// How each ride moves: speed, bend and spin.
const MOVE=[[7,0],[4,.05],[17,.55],[11,.1],[6,0],[3.4,.10],[13,.5],[15,.15],[12,1.6],[22,.06],[8,.1],[9,.5],[20,.3],[9,.2],[5,.35],[5,.03],[3,.12],[13,.05],[5,.08],[24,.04],[9,0]];
export class Ride{
 constructor(kind){const K=KIND[kind];this.k=K.ride;this.kind=kind;this.secs=K.secs;this.t=0;this.d=0;this.seed=kind.length*1.7;this.hold=true;}
 // hold: the next level is still loading, so keep going.
 step(dt){this.t+=dt;const[v,r]=MOVE[this.k],up=Math.min(1,.25+this.t*.7);this.d+=v*up*dt;this.roll=r>1?this.t*r:Math.sin(this.t*2.1)*r;this.pitch=Math.sin(this.t*1.7)*.05;const end=this.secs;if(this.hold&&this.t>end-.35)this.t=end-.35;this.fade=Math.min(1,this.t/.3,Math.max(0,(end-this.t)/.3));this.wind=v>10?.7*this.fade:.2*this.fade;this.done=this.t>=end&&!this.hold;return this;}
 skip(){this.t=Math.max(this.t,this.secs-.35);}}
