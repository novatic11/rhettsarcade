// The way out: through the wall, into a shaft cut through every floor there is, and down.
// Works out the camera and everything falling with it; render.js draws the result.
import {rng} from './map.js';
const ease=x=>x*x*(3-2*x);
export const key=(t,k)=>{if(t<=k[0][0])return k[0][1];for(let i=1;i<k.length;i++)if(t<k[i][0])return k[i-1][1]+(k[i][1]-k[i-1][1])*ease((t-k[i-1][0])/(k[i][0]-k[i-1][0]));return k[k.length-1][1];};
export const spinQ=(a,r)=>{const s=Math.sin(r/2);return[a[0]*s,a[1]*s,a[2]*s,Math.cos(r/2)];};
export const LENGTH=8.8,WALL=7,LANE=1.75;
export class Fall{
 constructor(dyaw=0,pitch=0,calm=false,seed=1){
  const R=rng(seed*7919+5),axis=()=>{const a=[R()-.5,R()-.5,R()-.5],l=Math.hypot(...a)||1;return a.map(v=>v/l);};Object.assign(this,{t:0,w:0,dyaw,pitch0:pitch,calm,vy:0,pos:[-WALL+.05,1.5,LANE],passed:0});
  const kinds=['slabwall','slabceil','slabfloor','slabwall','slabceil','chair','cabinet','desk','box','slabfloor','tv','slabwall','chair','paper','paper','paper'];this.things=[];
  for(let i=0;this.things.length<170&&i<4000;i++){const t=kinds[Math.floor(R()*kinds.length)],big=t.startsWith('slab')||t==='desk',a=R()*6.283,r=1.7+R()*5.5,x=-.6+Math.cos(a)*r,z=LANE+Math.sin(a)*r;if(Math.abs(x)>5.4||Math.abs(z)>5.4||(big&&r<2.7))continue;this.things.push({t,x,z,r,y:-5-R()*215,v:t==='paper'?-1.5-R()*2:-2-R()*5,a:axis(),w:(R()-.5)*(big?1.1:3.4),o:R()*6.283,s:big?.8+R()*.6:1});}
  this.shards=Array.from({length:34},()=>({a:axis(),w:(R()-.5)*14,o:R()*6.283,p:[-WALL+.1,1.3+(R()-.5)*2,LANE+(R()-.5)*1.7],v:[3+R()*6.5,(R()-.35)*3.2,(R()-.5)*3.6],s:.35+R()*.9}));
 }
 step(dt){
  const T=this.t+=dt,k=key(T,[[0,1],[.22,1],[.4,.32],[1.35,.38],[2,1]]),d=dt*k;const w=this.w+=d;
  if(w>.18)this.vy=Math.max(-33,this.vy-9.8*d);this.pos[1]+=this.vy*d;this.pos[0]=-WALL+.05+6.3*(1-Math.exp(-w*1.25));this.pos[2]=LANE+Math.sin(w*.7)*.25;
  this.yaw=-Math.PI/2+this.dyaw*Math.max(0,1-T/1.4)+(this.calm?0:Math.sin(T*.45)*.35*Math.min(1,T/2));
  // Lean out, look down, go once head over heels to see the dark coming, then down into the light.
  this.pitch=this.calm?key(T,[[0,this.pitch0],[2.2,-1.15]]):key(T,[[0,this.pitch0],[.8,-.22],[1.9,-1.22],[3.1,-1.3],[4.5,-4.25],[5.5,-4.45],[6.8,-7.6],[8.8,-7.78]]);this.roll=this.calm?0:Math.sin(T*.9)*.16*Math.min(1,T/2)+key(T,[[2,0],[5,.5],[8,0]]);
  this.dark=this.pos[1]+key(T,[[0,40],[2.6,30],[5,8],[6.4,11],[8.8,20]]);this.glow=key(T,[[4.6,0],[6.6,.22],[8.6,1]]);this.done=T>=LENGTH;this.wind=Math.min(1,-this.vy/30);this.whoosh=0;
  const c=this.pos,out=[];for(const o of this.things){const y=o.y+o.v*w,was=o.last??y-c[1];o.last=y-c[1];if(was<0&&o.last>=0&&o.r<3.6&&o.t!=='paper'){this.passed++;this.whoosh=o.x-c[0]>0?.5:-.5;}if(Math.abs(o.last)<80)out.push({t:o.t,p:[o.x,y,o.z],q:spinQ(o.a,o.o+o.w*w),s:o.s});}
  if(w<2.6)for(const s of this.shards)out.push({t:'shard',p:[s.p[0]+s.v[0]*w*(1-.12*w),s.p[1]+s.v[1]*w-4.9*w*w,s.p[2]+s.v[2]*w],q:spinQ(s.a,s.o+s.w*w),s:s.s});
  // The flashlight slips out of your hand and drops away ahead of you.
  if(w>.25&&T<7){const f=w-.25;out.push({t:'light',p:[c[0]+.45+.25*f,c[1]-.12-.62*f,c[2]+.28+.16*f],q:spinQ([.5,.3,.81],1+f*3.4),s:1.6});}
  this.items=out;return this;}
}
