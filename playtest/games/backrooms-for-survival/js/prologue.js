// 17 October 1991: a morning of small jobs at the Halvard Institute. Dr. Voss's hum compass points the way.
// In the middle of one of the jobs, never the same one twice in a row for certain, the floor stops humming.
// Rules only, like game.js, so tests can play it.
import {Game} from './game.js';
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<r,face=(o,d)=>[o.x+Math.sin(o.a)*d,o.z+Math.cos(o.a)*d],at=(o,x,y,z)=>{const c=Math.cos(o.a),s=Math.sin(o.a);return[o.x+c*x+s*z,y,o.z-s*x+c*z];};
export const JOBS={
 readings:{name:'Take three hum readings',short:'Reading point',start:'Three taped crosses on the floor. Stand on one, hold still and let the compass settle.'},
 valves:{name:'Open the chiller valves',short:'Valve',start:'Next, the pump room. Three valves, all stiff.'},
 cases:{name:'Move the sample cases',short:'Sample case',start:'Sample cases next. Loading bay to the empty shelf in stores.'},
 tune:{name:'Ring the tuning frame',short:'Tuning frame',start:'Now the tuning frame in the resonance lab. It needs ringing three times.'}};
export class Prologue extends Game{
 reset(){
  const m=this.map,R=this.rand,mix=['valves','cases','tune'];for(let i=2;i>0;i--){const j=Math.floor(R()*(i+1));[mix[i],mix[j]]=[mix[j],mix[i]];}
  this.order=['readings',...mix];this.job=-1;this.n=0;this.used=new Set();this.carry=null;this.hold=0;this.compass=false;m.compass.off=false;
  // Which job it happens in, after how many of its three steps, and how many seconds after that.
  this.fate={job:1+Math.floor(R()*3),step:1+Math.floor(R()*2),wait:.5+R()*6};
  for(const v of m.valves)v.v=0;for(const c of m.cases)c.off=false;for(const c of m.placed)c.off=true;
  this.fields=new Map();this.events=[];this.lines=[];this.lineT=0;this.phase='explore';this.t=this.time=0;this.power=1;this.battery=this.nerve=1;this.done=0;this.falls=0;this.exit=null;this.front=0;this.saw=new Set();this.cabs=[];this.sink=0;
  this.talk(['Everyone is over in the west wing for the all-hands. I get the morning jobs. Lucky me.','First, that thing Dr. Voss gave me. I left it on my desk, by the window end of the first row.']);
 }
 lampOn(){return false;}
 get kind(){return this.order[this.job];}
 get goal(){return this.phase!=='explore'?'':this.compass?'':'Pick up the compass on your desk';}
 target(px,pz){
  if(this.phase!=='explore'||!this.compass)return null;const m=this.map,J=JOBS[this.kind],best=l=>l.map(o=>[this.dist(o.at,px,pz),o]).sort((a,b)=>a[0]-b[0])[0]?.[1];
  if(this.kind==='readings')return best(m.marks.map((o,i)=>({k:'mark',i,name:J.short,at:[o.x,o.z]})).filter(o=>!this.used.has(o.i)));
  if(this.kind==='valves')return best(m.valves.map((o,i)=>({k:'valve',i,name:J.short,at:face(o,.75)})).filter(o=>!this.used.has(o.i)));
  if(this.kind==='tune')return{k:'tune',name:J.short,at:face(m.reson,1)};
  return this.carry?{k:'shelf',name:'Empty shelf',at:face(m.shelf,.8)}:best(m.cases.map((o,i)=>({k:'case',i,name:J.short,at:[o.x,o.z+.75]})).filter(o=>!this.used.has(o.i)));
 }
 aim(eye,dir){
  if(this.phase!=='explore')return null;const m=this.map;let best=null,bs=.78;const add=(p,name,act,hold)=>{const d=p.map((v,i)=>v-eye[i]),l=Math.hypot(...d);if(l>2.2)return;const c=(d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2])/(l||1);if(c>bs){bs=c;best={name,act,hold};}};
  if(!this.compass)add([m.compass.x,.8,m.compass.z],'Pick up the compass',()=>this.take());
  else if(this.kind==='valves')m.valves.forEach((v,i)=>{if(!this.used.has(i))add(at(v,0,1.14,.35),'Hold to open the valve',()=>{this.used.add(i);this.step(['Chilled water one. Open.','Chilled water two.','And three.']);},{t:1.5,k:'valve',o:v});});
  else if(this.kind==='tune')for(const x of[-.5,0,.5])add(at(m.reson,x,1.2,.1),'Hold to ring the bars',()=>{this.ev('ring',{n:this.n});this.step(['Listen to that. Everything in the room is humming along.','Higher.','There it is.']);},{t:1.7,k:'tune'});
  else if(this.kind==='cases'){if(this.carry)for(const x of[-.6,0,.6])add(at(m.shelf,x,1.1,.1),'Put the case on the shelf',()=>{this.carry=null;const p=m.placed[this.n];if(p)p.off=false;this.ev('clunk');this.step(['One down.','Two. My back hurts already.','Three.']);});
   else m.cases.forEach((c,i)=>{if(!this.used.has(i))add([c.x,.25,c.z],'Lift the sample case',()=>{c.off=true;this.carry=c;this.used.add(i);this.ev('pickup');});});}
  return best;
 }
 take(){this.compass=true;this.map.compass.off=true;this.ev('compass');this.lines=[];this.lineT=0;
  this.talk(['Dr. Voss put this in my hand on Monday. No box, no manual. She just said: “Carry it everywhere.”','She calls it a hum compass. It does not care about north.','Her idea is that everything solid hums, too low to hear. The needle swings to the hum you set it to, and the number is how far away it is.','And if something ever stopped humming? I asked her that. She said, “Then I would not lean on it.”','So. Set it to the first job and follow the needle.']);this.next();}
 next(){this.job++;this.n=0;this.used.clear();this.hold=0;this.ev('job',{n:this.job});this.lines=this.lines.filter(l=>!Object.values(JOBS).some(j=>j.start===l));this.talk([JOBS[this.kind].start]);}
 step(lines){
  // The job it happens in never gets finished.
  if(this.job===this.fate.job&&this.n>=2)return this.slip();
  this.ev('step');if(!this.lines.length&&lines[this.n])this.say(lines[this.n],2.6);this.n++;if(this.n>=3)this.next();
 }
 slip(){this.phase='slip';this.t=0;this.lines=[];this.hold=0;this.lineT=9;this.at=[this.px,this.pz];if(this.carry){this.carry=null;this.ev('clunk');}this.ev('slip');this.say('The needle is spinning. Why is it...',1.7);}
 update(dt,p){
  this.time+=dt;this.t+=dt;this.px=p.x;this.pz=p.z;const m=this.map;
  if(this.phase==='slip'){const t=this.t;this.power=t<.5?(Math.random()<.5?.4:1):t<2?.75:.75-.6*Math.min(1,(t-2)*2);this.sink=Math.max(0,Math.min(1,(t-1.3)/1.3));if(!this.felt&&t>1.7){this.felt=true;this.say('The floor went quiet.',1.4);}
   this.exit={floor:true,x:p.x,z:p.z,n:[0,0],k:Math.min(1,t/1.8)};if(t>2.6){this.phase='drop';this.felt=false;this.ev('drop');}return;}
  if(this.phase!=='explore')return;this.speak(dt);
  if(this.compass&&this.kind==='readings'){let on=false;m.marks.forEach((o,i)=>{if(!this.used.has(i)&&near(p,o.x,o.z,.6)){on=true;if(Math.hypot(p.vx,p.vz)<.5){this.hold+=dt/1.6;if(this.hold>=1){this.hold=0;this.used.add(i);this.ev('beep');this.step(['Steady. That one is fine.','Steady again. A good solid floor.','All normal. Every floor in this building hums like it should.']);}}}});if(!on)this.hold=0;}
  const see=(k,x,z,r,l)=>{if(!this.saw.has(k)&&near(p,x,z,r)&&!this.lines.length&&this.lineT<=0){this.saw.add(k);this.talk(l);}};
  see('tape',44,47.2,2.6,['Lab 4. That is her phase coil behind the tape, about three quarters built.','No core, one ring still in its crate, and nobody will say what it is for.']);
  see('sun',42,63.4,3,['Nice morning out there.']);
  if(this.job===this.fate.job&&this.n>=this.fate.step){this.fate.wait-=dt;if(this.fate.wait<=0)this.slip();}
 }
}
