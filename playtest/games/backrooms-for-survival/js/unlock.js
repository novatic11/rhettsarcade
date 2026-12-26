// The short cutscene where the dock code goes in and the shutter rolls up. It moves the player's own view, so the hand and light stay.
export const UNLOCK=8.2,PRESS=[1.25,2.0,2.75],LIFT=4.3;
const E=(t,a,b)=>{const k=Math.max(0,Math.min(1,(t-a)/(b-a)));return k*k*(3-2*k);},mix=(a,b,k)=>a+(b-a)*k;
const look=(x,h,z,X,Y,Z)=>({x,h,z,yaw:Math.atan2(x-X,z-Z),pitch:Math.atan2(Y-h,Math.hypot(X-x,Z-z))});
const blend=(a,b,k)=>{const o={};for(const n of['x','h','z','pitch'])o[n]=mix(a[n],b[n],k);const d=b.yaw-a.yaw;o.yaw=a.yaw+Math.atan2(Math.sin(d),Math.cos(d))*k;return o;};
export class Unlock{
 // from: the player's view, map: where the keypad and the shutter are.
 constructor(from,map,code,aspect=1.6){this.t=0;this.done=false;this.code=code;this.ev=[];const p=map.code,g=map.gates[2],px=p.x,pz=p.z-.5;
  this.from={...from};this.pad=look(px+.62*Math.max(1,.9/aspect),1.40,pz+.10,px,1.26,pz-.07);this.wide=look(g.x+3.5,1.52,g.z+.35,g.x,1.30,g.z);this.near=look(g.x+2.3,1.66,g.z,g.x-3,1.60,g.z);this.dial=[0,0,0];this.lit=false;}
 step(dt){const was=this.t,t=this.t=Math.min(UNLOCK,this.t+dt),at=s=>was<s&&t>=s;
  // One press per light, so each number counts up.
  this.code.forEach((n,k)=>{for(let i=0;i<n;i++)if(at(PRESS[k]+i*.09)){this.dial[k]=i+1;this.ev.push(i?'tick':'press');}});
  if(at(3.55))this.ev.push('lock');if(at(LIFT)){this.lit=true;this.ev.push('lift');}if(at(6.3))this.ev.push('stir');
  let v=blend(this.from,this.pad,E(t,0,1.05));if(t>3.6)v=blend(this.pad,this.wide,E(t,3.6,4.9));if(t>4.9)v=blend(this.wide,this.near,E(t,4.9,UNLOCK));
  this.view=v;this.shake=t>LIFT&&t<6.3?.004:0;if(t>=UNLOCK)this.done=true;return this;}
 skip(){while(!this.done)this.step(1/30);}
 drain(){const e=this.ev;this.ev=[];return e;}}
