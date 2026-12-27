// 17 October 1991: a morning of small jobs at the Halvard Institute. Dr. Voss's hum compass points the way.
// In the middle of one of the jobs, never the same one twice in a row for certain, the floor stops humming.
// Rules only, like game.js, so tests can play it.
import {Game} from './game.js';
const near=(p,x,z,r)=>Math.hypot(p.x-x,p.z-z)<r,face=(o,d)=>[o.x+Math.sin(o.a)*d,o.z+Math.cos(o.a)*d],at=(o,x,y,z)=>{const c=Math.cos(o.a),s=Math.sin(o.a);return[o.x+c*x+s*z,y,o.z-s*x+c*z];};
export const JOBS={
 readings:{name:'Take three hum readings',short:'Reading point',start:'Three taped crosses. Stand on one, hold still, let the needle settle. Science is mostly standing still, honestly.'},
 valves:{name:'Open the chiller valves',short:'Valve',start:'Next, the pump room. Three valves, all stiff. My arms have the torque of a wet noodle, so this should be fun.'},
 torch:{name:'Get a flashlight',short:'Flashlight',start:'The archive lost its lights and somebody volunteered me to check the fuses. I need a flashlight. Stores should have one.'},
 tune:{name:'Ring the tuning frame',short:'Tuning frame',start:'Now the tuning frame in the resonance lab. Three rings. Finally, a job where hitting the equipment is correct procedure.'}};
export class Prologue extends Game{
 reset(){
  const m=this.map,R=this.rand,mix=R()<.5?['valves','tune']:['tune','valves'];
  this.order=['readings','torch',...mix];this.job=-1;this.n=0;this.used=new Set();this.torch=this.lit=false;this.hold=0;this.compass=false;m.compass.off=m.flash.off=false;
  // Which job it happens in, after how many of its three steps, and how many seconds after that. You always leave with a working flashlight.
  this.fate={job:1+Math.floor(R()*3),step:1+Math.floor(R()*2),wait:.5+R()*6};if(this.fate.job===1)this.fate.step=2;
  for(const v of m.valves)v.v=0;
  this.fields=new Map();this.events=[];this.lines=[];this.lineT=0;this.phase='explore';this.t=this.time=0;this.power=1;this.battery=1;this.lost=0;this.done=0;this.falls=0;this.exit=null;this.front=0;this.saw=new Set();this.cabs=[];this.sink=0;
  this.talk(['Everyone is in the west wing for the all-hands. I got the morning checklist. Two degrees in physics, and I am the checklist guy.','First, that gadget from Dr. Voss. It’s on my desk, by the window end of the first row. Next to my good pencils.']);
 }
 lampOn(){return false;}
 get kind(){return this.order[this.job];}
 get goal(){return this.phase!=='explore'?'':this.compass?'':'Pick up the compass on your desk';}
 target(px,pz){
  if(this.phase!=='explore'||!this.compass)return null;const m=this.map,J=JOBS[this.kind],best=l=>l.map(o=>[this.dist(o.at,px,pz),o]).sort((a,b)=>a[0]-b[0])[0]?.[1];
  if(this.kind==='readings')return best(m.marks.map((o,i)=>({k:'mark',i,name:J.short,at:[o.x,o.z]})).filter(o=>!this.used.has(o.i)));
  if(this.kind==='valves')return best(m.valves.map((o,i)=>({k:'valve',i,name:J.short,at:face(o,.75)})).filter(o=>!this.used.has(o.i)));
  if(this.kind==='tune')return{k:'tune',name:J.short,at:face(m.reson,1)};
  return[{k:'flash',name:J.short,at:face(m.shelf,.8)},{k:'cells',name:'Batteries',at:[m.cells.x,m.cells.z+.75]},{k:'fuses',name:'Fuse box',at:face(m.fuses,.8)}][this.n];
 }
 aim(eye,dir){
  if(this.phase!=='explore')return null;const m=this.map;let best=null,bs=.78;const add=(p,name,act,hold)=>{const d=p.map((v,i)=>v-eye[i]),l=Math.hypot(...d);if(l>2.2)return;const c=(d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2])/(l||1);if(c>bs){bs=c;best={name,act,hold};}};
  if(!this.compass)add([m.compass.x,.8,m.compass.z],'Pick up the compass',()=>this.take());
  else if(this.kind==='valves')m.valves.forEach((v,i)=>{if(!this.used.has(i))add(at(v,0,1.14,.35),'Hold to open the valve',()=>{this.used.add(i);this.step(['Chilled water one, open. Righty-tighty, lefty-loosey, the only theorem that never fails.','Chilled water two. I felt something pop. Pretty sure it was me.','And three. Somebody log that as my exercise for 1991.']);},{t:1.5,k:'valve',o:v});});
  else if(this.kind==='tune')for(const x of[-.5,0,.5])add(at(m.reson,x,1.2,.1),'Hold to ring the bars',()=>{this.ev('ring',{n:this.n});this.step(['Oh, that is lovely. Sympathetic resonance. Even my fillings are joining in.','Up a fifth. Pythagoras would be thrilled.','There it is. A perfect chord, plus or minus me.']);},{t:1.7,k:'tune'});
  else if(this.kind==='torch'){const S=['Dead. Zero volts of enthusiasm. The delivery in the loading bay had batteries.','Two fresh ones. Plus to minus, minus to plus, and let there be photons. Now the archive.','One blown fuse. A real electrician can have that one. I do theory.'];if(this.n===0)add(at(m.flash,.12,.99,.12),'Take the flashlight',()=>{m.flash.off=true;this.torch=true;this.ev('pickup');this.step(S);});
   else if(this.n===1)add([m.cells.x,.38,m.cells.z],'Take two batteries',()=>{this.lit=true;this.ev('lit');this.step(S);});
   else add(at(m.fuses,0,1.42,.1),'Hold to check the fuses',()=>this.step(S),{t:1.6,k:'fuses'});}
  return best;
 }
 take(){this.compass=true;this.map.compass.off=true;this.ev('compass');this.lines=[];this.lineT=0;
  this.talk(['Dr. Voss put this in my hand on Monday. No box, no manual, no units on the dial. She just said, “Carry it everywhere.”','She calls it a hum compass. It has no opinion about north. I respect that.','Her theory: everything solid hums, too low to hear. The needle swings to the hum you pick, and the number is how far away it is.','I asked what happens if something stops humming. She said, “Then I would not lean on it.” She did not smile. I have made a note of that.','Okay. Set it to the first job, follow the needle. Even I can’t get lost with this. Famous last words, ha.']);this.next();}
 next(){this.job++;this.n=0;this.used.clear();this.hold=0;this.ev('job',{n:this.job});this.lines=this.lines.filter(l=>!Object.values(JOBS).some(j=>j.start===l));this.talk([JOBS[this.kind].start]);}
 step(lines){
  // The job it happens in never gets finished.
  if(this.job===this.fate.job&&this.n>=2)return this.slip();
  this.ev('step');if(!this.lines.length&&lines[this.n])this.say(lines[this.n],2.6);this.n++;if(this.n>=3)this.next();
 }
 slip(){this.phase='slip';this.t=0;this.lines=[];this.hold=0;this.lineT=9;this.at=[this.px,this.pz];this.ev('slip');this.say('The needle is spinning. That’s not in the... there is no manual. Right.',1.7);}
 update(dt,p){
  this.time+=dt;this.t+=dt;this.px=p.x;this.pz=p.z;const m=this.map;
  if(this.phase==='slip'){const t=this.t;this.power=t<.5?(Math.random()<.5?.4:1):t<3.6?(Math.random()<.10?.35:.8):.8-.6*Math.min(1,(t-3.6)*1.3);
   // The floor takes you in three pulls, like wet sand, each one deeper.
   const pull=a=>{const k=Math.max(0,Math.min(1,(t-a)/.45));return k*k*(3-2*k);};this.sink=(pull(1.7)*.28+pull(2.7)*.32+pull(3.8)*.40);const n=t>3.8?3:t>2.7?2:t>1.7?1:0;if(n>(this.felt||0)){this.felt=n;this.ev('grab');this.say(['The floor went quiet. Floors can’t go quiet.','It has my feet. That is concrete. It has my FEET.','No, no, no, I lean on this one!'][n-1],1.3);}
   this.exit={floor:true,x:p.x,z:p.z,n:[0,0],k:Math.min(1,t/2.6)};if(t>4.7){this.phase='drop';this.felt=0;this.ev('drop');}return;}
  if(this.phase!=='explore')return;this.speak(dt);
  if(this.compass&&this.kind==='readings'){let on=false;m.marks.forEach((o,i)=>{if(!this.used.has(i)&&near(p,o.x,o.z,.6)){on=true;if(Math.hypot(p.vx,p.vz)<.5){this.hold+=dt/1.6;if(this.hold>=1){this.hold=0;this.used.add(i);this.ev('beep');this.step(['Steady. One data point. You can draw any line you like through one data point.','Steady again. Two points. Now it’s a trend.','All normal. I hereby certify this floor as a floor.']);}}}});if(!on)this.hold=0;}
  const see=(k,x,z,r,l)=>{if(!this.saw.has(k)&&near(p,x,z,r)&&!this.lines.length&&this.lineT<=0){this.saw.add(k);this.talk(l);}};
  see('tape',44,47.2,2.6,['Lab 4. That’s her phase coil behind the tape. About seventy-five percent built, by my estimate, and my estimates are excellent.','No core, and one ring is still in its crate. I asked what it’s for and four people suddenly remembered lunch.']);
  see('sun',42,63.4,3,['Nice morning. Rayleigh scattering doing some of its best work.']);
  if(this.job===this.fate.job&&this.n>=this.fate.step){this.fate.wait-=dt;if(this.fate.wait<=0)this.slip();}
 }
}
