// The way in: through the laboratory floor, past Halvard floors that do not exist, through a place
// where nothing hums, and down through the ceiling of Level 0. Works out the camera and what falls with it.
import {rng} from './map.js';
import {key,spinQ} from './fall.js';
export const DIVE=14;
// How fast you fall. Slow under the hole, a long drop, drifting in the dark, then faster than before.
const SPEED=[[0,1.2],[1.8,2.6],[3.2,15],[5.2,27],[6.2,7],[8.6,6],[10.2,30],[12.6,36],[13.4,12],[14,6]],STEP=1/120,ROAD=[0];
for(let t=0;t<DIVE+.5;t+=STEP)ROAD.push(ROAD[ROAD.length-1]+key(t+STEP/2,SPEED)*STEP);
const depth=t=>{const k=Math.max(0,t)/STEP,i=Math.min(ROAD.length-2,Math.floor(k));return ROAD[i]+(ROAD[i+1]-ROAD[i])*Math.min(1,k-i);};
export const BOTTOM=depth(DIVE)+.25;
const near=(a,b)=>a+Math.atan2(Math.sin(b-a),Math.cos(b-a));
export class Dive{
 constructor(yaw=0,pitch=0,yawEnd=0,calm=false,seed=1){
  const R=rng(seed*6151+11),axis=()=>{const a=[R()-.5,R()-.5,R()-.5],l=Math.hypot(...a)||1;return a.map(v=>v/l);};
  Object.assign(this,{t:0,yaw0:yaw,pitch0:pitch,calm,yaw1:near(yaw+(calm?0:2.9),yawEnd),pos:[0,0,0],spin:0});this.things=[];
  // Halvard's furniture on the way down, the other place's further on. v is how fast each thing falls on its own.
  const lab=['chair','desk','pc','paper','paper','paper','stool','bin','box','paper','slabfloor'],low=['slabwall','slabceil','chair','cabinet','slabfloor','box','slabwall','tv'];
  for(let i=0;this.things.length<120&&i<3000;i++){const y=-7-R()*(BOTTOM-24),hal=y>-80,l=hal?lab:low,t=l[Math.floor(R()*l.length)],big=t.startsWith('slab')||t==='desk',a=R()*6.283,r=1.8+R()*4.4,x=Math.cos(a)*r,z=Math.sin(a)*r;if((big&&r<2.8)||(y<-68&&y>-104))continue;this.things.push({t,x,z,r,y,v:(R()-.5)*1.6,a:axis(),w:(R()-.5)*(big?.9:2.6),o:R()*6.283,s:1});}
  // What was on the floor beside you comes too, and hangs around you under the hole.
  for(let i=0;i<9;i++){const a=R()*6.283,r=.9+R()*1.5;this.things.push({t:i<7?'paper':i<8?'stool':'bin',x:Math.cos(a)*r*(i<7?1:1.7),z:Math.sin(a)*r*(i<7?1:1.7),r:9,y:.2+R()*1.6,v:0,own:.72+R()*.2,a:axis(),w:(R()-.5)*1.6,o:R()*6.283,s:1});}
  // Dr. Voss's machine, hanging in the dark where nothing hums. Finished, or something like it.
  {const T=7.4,y=yaw+key(T,this.turn());this.things.push({t:'coil',x:-Math.sin(y)*4.1,z:-Math.cos(y)*4.1,r:9,y:-depth(T)-1.3,v:0,a:[.8,0,.6],w:.05,o:-.1,s:1.35});}
 }
 turn(){return[[0,0],[3,this.calm?0:.25],[6,this.calm?0:2.1],[8.6,this.calm?0:2.5],[DIVE,this.yaw1-this.yaw0]];}
 step(dt){
  const T=this.t=Math.min(DIVE,this.t+dt),c=this.pos;c[0]=Math.sin(T*.6)*.35*Math.min(1,T/2);c[2]=Math.sin(T*.43+1)*.3*Math.min(1,T/2);c[1]=-depth(T)-.08;
  this.yaw=this.yaw0+key(T,this.turn());
  this.pitch=key(T,this.calm?[[0,this.pitch0],[1,1.1],[2.8,1.0],[4.8,-.8],[8,-.5],[DIVE,-1.2]]:[[0,this.pitch0],[.7,1.3],[2.8,1.22],[4.1,-1.0],[5.4,-1.25],[6.7,-.22],[8.3,-.34],[9.5,-1.15],[12.4,-1.42],[DIVE,-1.2]]);
  this.roll=this.calm?0:(Math.sin(T*.8)*.13+key(T,[[2.6,0],[4.2,.5],[6.2,-.12],[8.6,0]]))*Math.min(1,T)*Math.min(1,(DIVE-T)/1.2);
  // Lights: on, put out from above, nothing at all, then every lamp below comes on and the light climbs up to meet you.
  this.dark=key(T,[[0,60],[3.4,40],[6,-95],[6.4,-260],[8.7,-260],[10.4,-60],[11.2,30]]);this.glow=key(T,[[0,0],[4.8,.02],[6.4,.13],[8.4,.13],[9.6,.1],[12,.2],[DIVE,.7]]);
  this.asleep=T<8.7;this.open=key(T,[[0,1],[1.7,1],[2.7,0]]);this.hand=Math.max(key(T,[[2.3,1],[2.9,0]]),key(T,[[6.2,0],[6.9,1],[8.9,1],[9.5,0]]));
  this.spin+=dt*key(T,[[0,24],[6.4,20],[7.1,0],[8.8,0],[9,14]]);this.wind=key(T,[[0,.12],[3.2,.6],[5.2,1],[6.3,0],[8.7,0],[10.2,.9],[12.6,1],[DIVE,.3]]);this.done=T>=DIVE;this.whoosh=0;this.bottom=BOTTOM;
  const out=[];for(const o of this.things){const y=o.own?o.y+c[1]*(o.own+(1-o.own)*Math.max(0,1-T/1.5)):o.y+o.v*T,was=o.last??y-c[1];o.last=y-c[1];if(was<0&&o.last>=0&&o.r<3.4&&o.t!=='paper')this.whoosh=o.x*Math.cos(this.yaw)-o.z*Math.sin(this.yaw)>0?.5:-.5;if(y<-.7&&y>-BOTTOM+1.5&&Math.abs(o.last)<80)out.push({t:o.t,p:[o.x,y,o.z],q:spinQ(o.a,o.o+o.w*T),s:o.s});}
  this.items=out;return this;}
}
// Papers from the lab that drift out of a ceiling with no hole in it, and stay where they land.
export class Litter{
 constructor(x,z,seed=1){const R=rng(seed*331+7);this.t=0;this.x=x;this.z=z;this.list=Array.from({length:14},(_,i)=>{const a=R()*6.283,r=.35+R()*1.6;return{x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,at:.15+i*.27+R()*.3,v:.38+R()*.24,ph:R()*6.283,yaw:R()*6.283,y:.006+i*.0012};});}
 step(dt){this.t+=dt;this.items=this.list.filter(o=>this.t>o.at).map(o=>{const f=this.t-o.at,y=Math.max(o.y,2.78-o.v*f),air=Math.min(1,(y-o.y)*3),s=Math.sin(f*2.6+o.ph)*air,tilt=s*.55,h=o.yaw+f*.4*air,c=Math.cos(tilt/2),k=Math.sin(tilt/2);
   return{t:'paper',p:[o.x+s*.16,y,o.z+Math.cos(f*1.9+o.ph)*.09*air],q:[k*Math.cos(h/2),Math.sin(h/2)*c,-k*Math.sin(h/2),Math.cos(h/2)*c],s:1};});return this;}
}
