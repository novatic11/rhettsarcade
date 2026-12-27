// The rules below Level 0, with no drawing or input. Areas open one after another and each has its own task.
// Meetings with a creature are rationed: one creature at a time, a warning first, then a long quiet gap, and a limit per area.
import {Game} from './game.js';
import {N} from './map.js';
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),off=(p,x,y,z)=>{const c=Math.cos(p.a),s=Math.sin(p.a);return[p.x+c*x+s*z,y,p.z-s*x+c*z];},near=(p,d=.9)=>[p.x+Math.sin(p.a)*d,p.z+Math.cos(p.a)*d];
export const TOP=6; // the highest number on a pump gauge
export const QUIET=50,WARN=5,GRAB=1.25; // seconds between meetings, of warning, and of being held
export class Depth extends Game{
 reset(){
  const m=this.map;this.pos=[...m.spawn];this.eye={};this.swarm=null;this.mothT=-99;for(const p of m.props)p.v=0;for(const s of m.strips||[])s.on=false;this.dial=[0,0,0];this.code=[0,0,0].map(()=>1+Math.floor(this.rand()*6));this.lampT=0;this.battery=1;this.lost=0;this.done=0;this.phase='explore';this.t=0;this.time=0;this.front=0;this.exit=null;this.power=1;this.events=[];this.falls=0;
  this.cabs=[];this.fields=new Map();this.check=[...m.spawn];this.lines=[];this.lineT=0;this.hold=0;this.area=0;this.step=0;this.mob=null;this.calm=20;this.met={};this.met2=0;this.dark=0;this.light=1;this.used=new Set();
  // A closed gate is solid for walking and for route finding.
  m.gates.forEach(g=>{g.cells??=this.gateCells(g);this.shut(g,true);});this.begin();}
 gateCells(g){const o=[],M=this.nav.M;for(let z=0;z<M;z++)for(let x=0;x<M;x++){const X=x*.5+.25,Z=z*.5+.25;if(this.nav.ok[z*M+x]&&X>g.r[0]-.42&&X<g.r[2]+.42&&Z>g.r[1]-.42&&Z<g.r[3]+.42)o.push(z*M+x);}return o;}
 shut(g,on){g.open=!on;for(let z=Math.round(g.r[1]*4);z<Math.round(g.r[3]*4);z++)for(let x=Math.round(g.r[0]*4);x<Math.round(g.r[2]*4);x++)this.map.g[z*(this.map.N||N)+x]=on?1:2;for(const c of g.cells)this.nav.ok[c]=on?0:1;this.fields.clear();}
 get here(){return this.map.areas[this.area];}
 get left(){return this.map.areas.length-this.area;}
 // The task is finished: the way on opens and the creature here loses interest.
 open(text){const g=this.map.gates[this.area];this.check=[...this.pos];this.leave();this.shut(g,false);this.ev('gate',{x:g.x,z:g.z});this.passing=true;if(text)this.say(text);}
 enter(){this.area++;this.step=0;this.passing=false;this.used=new Set();this.hold=0;this.calm=16;this.met2=0;this.check=[...this.pos];this.ev('area',{n:this.here.n});this.begin();}
 // ---- creatures ----
 // Nothing appears or disappears in plain sight. A creature starts somewhere hidden, walks in, and leaves on foot until a wall hides it.
 // Can the player's position see this spot past the walls, whichever way they face? Checks both sides of the body too.
 shown(x,z,whole){const[X,Z]=this.pos,dx=x-X,dz=z-Z,l=Math.hypot(dx,dz);if(l<1)return true;return[0,.8,-.8][whole?'every':'some'](s=>{const ex=x-dz/l*s,ez=z+dx/l*s,n=Math.ceil(l/.12);for(let i=1;i<n;i++)if(this.map.at(Math.floor((X+(ex-X)*i/n)*4),Math.floor((Z+(ez-Z)*i/n)*4))===1)return false;return true;});}
 // A hidden spot picked from random walkable places, by the lowest score. The score gets the player's walking distance.
 hide(score,tries=160){const ok=this.nav.ok,M=this.nav.M,f=this.nav.field(...this.pos);let best=null,b=1e6;for(let i=0,n=0;i<9000&&n<tries;i++){const c=Math.floor(this.rand()*M*M);if(!ok[c]||f[c]>70)continue;const s=score(f[c],c);if(s>=b)continue;n++;const x=c%M*.5+.25,z=Math.floor(c/M)*.5+.25;if(this.shown(x,z))continue;b=s;best=[x,z];}return best;}
 vanish(black){if(this.mob){this.ev('gone',{x:this.mob.x,z:this.mob.z,black});this.mob=null;}this.calm=QUIET;}
 leave(){const b=this.mob;if(!b)this.calm=QUIET;else if(b.mode==='flee'||b.mode==='grab')return;else if(!this.shown(b.x,b.z))this.vanish();else{Object.assign(b,{mode:'flee',t:0,still:false,goal:null,think:0});this.ev('flee',{mob:b.k,x:b.x,z:b.z});}}
 call(k,limit,at){if(this.mob||this.calm>0||this.met2>=limit)return false;const p=at||this.hide(f=>f<9?1e6:Math.abs(f-15));if(!p){this.calm=1;return false;}this.met2++;this.met[k]=(this.met[k]||0)+1;
  this.mob={k,x:p[0],z:p[1],yaw:0,mode:'warn',t:0,age:0,seen:0,speed:0,still:false};this.ev('warn',{mob:k,x:p[0],z:p[1]});return true;}
 // It comes just far enough to look at you, and stays there watching. Returns how long it has been watching.
 peek(p,v,near,dt){const b=this.mob,d=Math.hypot(b.x-p.x,b.z-p.z);if(d>near||(d>3&&!this.shown(b.x,b.z,true)))this.walk([p.x,p.z],v,dt);else{b.speed=0;b.seen+=dt;b.watch=true;if(!b.met&&this.facing(b.x,b.z,p)>.8){b.met=true;this.ev('seen',{mob:b.k,x:b.x,z:b.z});}}return b.seen;}
 // Being held, or watching it go. True while the usual behaviour is on hold.
 away(p,dt){const b=this.mob;if(b.mode==='grab'){b.speed=0;if(b.t>GRAB){this.ev('released');this.blackout(b.text);}return true;}
  if(b.mode!=='flee')return false;const d=Math.hypot(b.x-p.x,b.z-p.z);if((!this.shown(b.x,b.z)&&d>3)||b.t>40){this.vanish();return true;}
  if((b.think-=dt)<=0){b.think=1;if(!b.goal||this.shown(...b.goal)||Math.hypot(b.goal[0]-b.x,b.goal[1]-b.z)<.8){const f=this.nav.field(b.x,b.z);b.goal=this.hide((q,c)=>f[c]+(q<f[c]+1?60:0),300)||b.goal;}}
  if(b.goal)this.walk(b.goal,{duller:5.6,hound:6.4,smiler:3.4,clump:5,tv:4.4,keeper:3.6,wraith:4,spider:6,rat:6.5,dummy:4}[b.k],dt);return true;}
 walk(to,v,dt){const b=this.mob,w=this.way(to,b.x,b.z),dx=w[0]-b.x,dz=w[1]-b.z,l=Math.hypot(dx,dz);b.speed=v;if(l<.05)return;const s=Math.min(1,v*dt/l);b.x+=dx*s;b.z+=dz*s;b.yaw=Math.atan2(dx,dz);}
 // You wake at the last safe spot.
 blackout(text){this.falls++;this.lost=0;this.vanish(true);this.dark=0;this.ev('faint',{chase:false});this.pos=[...this.check];this.retry?.();this.say(text||'I blacked out. Note to self: panic uses a lot of oxygen. It’s safe here, though.');}
 // Something is closing in on you: get clear within this many seconds.
 under(dt,secs,text){this.losing=true;this.lost+=dt/secs;if(this.lost>=1)this.blackout(text);}
 recover(dt){if(!this.losing)this.lost=Math.max(0,this.lost-dt/3);this.losing=false;}
 // It has you: face to face for a moment, then black.
 hit(text){const b=this.mob;if(!b||b.mode==='grab')return;Object.assign(b,{mode:'grab',t:0,text,still:false,speed:0});this.ev('hit',{mob:b.k,x:b.x,z:b.z});}
 // ---- things to use ----
 item(p,h,d,name,act,hold){this.items.push({p:off(p,0,h,d),name,act,hold});}
 aim(eye,dir){if(this.phase!=='explore')return null;this.items=[];this.things();let best=null,bs=.80;for(const i of this.items){const d=[0,1,2].map(k=>i.p[k]-eye[k]),l=Math.hypot(...d);if(l>2.25)continue;const c=(d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2])/(l||1);if(c>bs){bs=c;best=i;}}return best;}
 target(){if(this.phase!=='explore')return null;if(this.passing)return{k:'gate',name:'The way on',at:this.map.areas[this.area+1].at};const a=this.aims();return a?{k:a[2]||'use',name:a[0],at:a[1]}:null;}
 update(dt,p,light){
  this.time+=dt;this.t+=dt;this.pos=[p.x,p.z];this.torch=p.torch&&this.battery>0;this.eye=p;this.light=light;if(this.phase!=='explore')return;this.speak(dt);
  if(p.torch)this.battery=Math.max(.12,this.battery-dt/600); // it dims but never strands you
  if(this.passing){const n=this.map.areas[this.area+1],g=this.map.gates[this.area],side=(a,b)=>g.a?Math.sign(a-g.x):Math.sign(b-g.z);if(side(p.x,p.z)===side(...n.at)&&Math.hypot(p.x-g.x,p.z-g.z)>.9&&Math.hypot(p.x-g.x,p.z-g.z)<5)this.enter();}
  this.calm=Math.max(0,this.calm-dt);if(this.mob){this.mob.watch=false;this.mob.t+=dt;this.mob.age+=dt;}this.run(dt,p);
  this.recover(dt);}
 // How squarely the player is looking at a point: 1 is dead ahead.
 facing(x,z,p){const dx=x-p.x,dz=z-p.z,l=Math.hypot(dx,dz)||1;return(-Math.sin(p.yaw)*dx-Math.cos(p.yaw)*dz)/l;}
 sees(x,z,p){const a=this.nav.cell(p.x,p.z),b=this.nav.cell(x,z);return a>=0&&b>=0&&this.nav.see(a,b);}
}

// Level 1. A mini test: one thing to fear at a time, and always somewhere safe.
export class Store extends Depth{
 get goal(){return this.passing?'Go through the open gate':['Get the generator running','Throw both power levers',this.used.size===3?'Open the dock door':`Find the dock code notes (${this.area===2?this.used.size:0} of 3)`,'Free the two winches','Call the lift and hold on','Follow the posters to the lift'][this.area];}
 begin(){const T=[['Concrete. No carpet, no hum. Hypothesis one confirmed, and nobody around to be impressed.','The needle is pulling hard at something. Rotating, by the wobble. My money is on a generator.'],['Racks all the way to the vanishing point. The gate needs two levers. One would have been too kind.','Battery lanterns, on their own circuit. If the power fails, those won’t. That is a hint, and I am taking it.'],['Offices. It’s quiet. The kind of quiet that shows up on a meter.','A dock door with a three-number lock. Two hundred and sixteen combinations. Or somebody wrote it down. People always write it down.'],['Something has been sleeping in here. Something big, judging by the dent. Moving on.','Two winches hold the far gate. Mechanical advantage, please be real.'],['A call box. Where there’s a call box, there’s a lift. Deductive reasoning, still undefeated.'],['Freezing. And the compass is just spinning. That makes two of us.','Somebody pinned a trail of posters to the walls. A breadcrumb algorithm. I trust anyone who labels a maze.']];if(this.area)this.talk(T[this.area]);else this.map.clues.forEach((c,i)=>c.t='note'+(i+1)+this.code[i]);if(this.area===4)this.wait=0;}
 // The code goes in by itself, in a short cutscene (unlock.js).
 unlock(){this.dial=[...this.code];this.open('And that is how you brute-force it with reading. Dock is open.');}
 retry(){if(this.area===4)this.wait=Math.max(0,this.wait-20);}
 safe(){return this.map.lanterns.some(([x,z],i)=>!this.out?.has(i)&&Math.hypot(x-this.pos[0],z-this.pos[1])<3.4);}
 aims(){const m=this.map,far=l=>l.filter((p,i)=>!this.used.has(i)).sort((a,b)=>this.dist(near(a),...this.pos)-this.dist(near(b),...this.pos))[0];
  if(this.area===0)return[this.step?'Generator':'Fuel tank',this.step?near(m.gen,1.1):[8.4,57.4]];if(this.area===1){const l=far(m.levers);return l&&['Power lever',near(l)];}
  if(this.area===2){const l=far(m.clues);return l?['Shift notes',near(l)]:['Dock door',near({x:m.code.x,z:m.code.z-.5,a:m.code.a})];}if(this.area===3){const l=far(m.winch);return l&&['Winch',near(l)];}
  if(this.area===5)return null;if(!this.step)return['Lift call box',near(m.call)];return ['Lantern',m.lanterns.filter((l,i)=>i>5&&!this.out?.has(i)).sort((a,b)=>this.dist(a,...this.pos)-this.dist(b,...this.pos)).map(l=>[l[0]+.8,l[1]])[0],'lantern'];}
 things(){const m=this.map;
  if(this.area===0&&!this.passing){if(!this.step)this.items.push({p:[7.8,1,57.4],name:'Open the fuel line',hold:{t:1.6},act:()=>{this.step=1;this.ev('clunk');this.say('Fuel is flowing. Now the generator. Fuel, air, spark, regret.',3);}});else this.item(m.gen,.8,.3,'Start the generator',()=>{this.ev('breaker');this.open('It catches! Fifty kilowatts, easily. And the gate on the far side is moving.');},{t:3});}
  if(this.area===1)m.levers.forEach((l,i)=>{if(!this.used.has(i))this.item(l,1.3,.18,'Throw the lever',()=>{this.used.add(i);l.v=100;this.ev('breaker');if(this.used.size===2)this.open('Both on. That’s an AND gate. Operating an actual gate. I hope somebody is writing these down.');else{this.say('One. The lights did not like that. The lights and I agree.',3);this.calm=Math.min(this.calm,12);this.step=1;}});});
  if(this.area===2){const W=['A note on the whiteboard. First dial: ','A note by the calendar. Second dial: ','A note under the clock. Third dial: '];m.clues.forEach((c,i)=>{if(!this.used.has(i))this.item(c,1.5,.1,'Read the note',()=>{this.used.add(i);this.ev('click');this.say(W[i]+this.code[i]+'.',5);if(this.used.size===3)this.talk(['That’s all three. Peer-reviewed by a whiteboard, a calendar and a clock.']);});});
   if(!this.passing)this.items.push({p:off(m.code,.5,1.25,.1),name:this.used.size===3?'Enter the code':'Needs three numbers',act:()=>{if(this.used.size===3)this.ev('unlock');else this.say('Three numbers, six options each. I could guess for twenty minutes, or find where they wrote it down.',3);}});}
  if(this.area===3)m.winch.forEach((w,i)=>{if(!this.used.has(i))this.item(w,1.14,.35,'Wind the winch',()=>{this.used.add(i);this.ev('clunk');if(this.used.size===2)this.open('The gate is up. Walk. Do not run. Prey runs. Be a very calm nerd.');else{this.say('One more. Did something move? I’d like that to have been a rounding error.',3);this.calm=Math.min(this.calm,6);this.step=1;}},{t:4,k:'valve',o:w});});
  if(this.area===4){if(!this.step)this.item(m.call,1.4,.15,'Call the lift',()=>{this.step=1;this.wait=0;this.out=new Set();this.calm=14;this.ev('clunk');this.say('I can hear cable. Lots of cable. It’s a long way down. Stay near a lantern until it gets here.',5);},{t:1.5});}if(this.area===5){this.item(m.lift,1.2,.3,'Get in the lift',()=>{this.leave();this.phase='down';this.ev('down',{to:'works',time:this.time});});}}
 run(dt,p){const b=this.mob;this.power=this.dark>0?.0:this.b4>0?(Math.sin(this.time*31)>0?.75:.35):1;
  // Only the aisles and the lift hall black out, and only when something is coming with it.
  if((this.area===1&&this.step&&!this.passing&&this.call('duller',2))||(this.area===4&&this.step&&this.wait<72&&this.call('duller',2)))this.dark=0;
  if(this.area===3&&this.step&&!this.passing)this.call('hound',2);
  if(this.area===4&&this.step&&!this.passing){const was=this.wait;this.wait+=dt;for(const[s,i]of[[30,6],[50,8],[66,7]])if(was<s&&this.wait>=s){this.out.add(i);this.ev('lantern',{i});}if(was<80&&this.wait>=80){this.dark=0;this.ev('ring',{n:1});this.open('That bell is the lift. Behind the freezer doors, because why not.');}}
  this.b4=b?.mode==='warn'&&b.k==='duller'?1:0;if(!b)return void(this.dark=0);if(b.mode==='flee'&&this.dark){this.dark=0;this.ev('lights');}if(this.away(p,dt))return;const d=Math.hypot(b.x-p.x,b.z-p.z);
  if(b.k==='duller'){ // walks only where no light touches it
   if(b.mode==='warn'){const w=this.power>.5;b.still=w;if(!w)this.peek(p,3.2,13,dt);else b.speed=0;if(b.t>WARN&&(b.seen>1||b.t>13)){b.mode='hunt';b.t=0;this.dark=1;this.ev('blackout');if(this.met.duller===1)this.say('Lights out! It won’t move while there’s light on it. Keep it lit, or get to a lantern!',4);}return;}
   if(b.t>24||b.lit>7)return void this.leave();const lit=this.torch&&d<13&&this.facing(b.x,b.z,p)>.90&&this.sees(b.x,b.z,p),safe=this.safe();b.still=lit||(safe&&d<4.5);
   // Hold it in the light and the flashlight sputters once. It is right in front of you when the light comes back.
   if(lit){const was=b.lit||0;b.lit=was+dt;if(was<2.6&&b.lit>=2.6&&d>3.6){b.free=.45;this.ev('sputter');}}
   if(b.free>0){b.free-=dt;b.still=false;if(d>2.5)this.walk([p.x,p.z],Math.max(5,(d-2.4)*7),dt);}
   else if(b.still)b.speed=0;else this.walk([p.x,p.z],this.facing(b.x,b.z,p)<.2?3.3:2.75,dt);if(d<1.05&&!safe)this.hit('It had hold of me. New data: it hates being lit. Keep the light ON it.');}
  else{ // the hound backs away from anyone who faces it, and chases anyone who runs
   if(b.mode==='warn'){this.peek(p,4.4,10,dt);if(b.t>WARN&&(b.seen>1.6||b.t>13)){b.mode='stalk';b.t=0;b.seen=0;if(this.met.hound===1)this.say('That is a very large dog-shaped not-a-dog. Face it. Back away slowly. Do not run.',4);}return;}
   const face=d<11&&this.facing(b.x,b.z,p)>.80&&this.sees(b.x,b.z,p),run=Math.hypot(p.vx,p.vz)>3.4;b.still=false;
   if(b.lunge>0){b.lunge-=dt;if(d>2.6)this.walk([p.x,p.z],6.5,dt);return;}
   if(face&&!run){if(b.seen<1.6&&b.seen+dt>=1.6){b.lunge=.42;this.ev('bark',{x:b.x,z:b.z});}b.seen+=dt;b.watch=true;b.speed=0;b.yaw=Math.atan2(p.x-b.x,p.z-b.z);if(d<3.5)b.seen+=dt;if(b.seen>4.5){this.leave();this.say('It blinked first. Years of staring at oscilloscopes, paying off.',3);return;}}else{b.seen=Math.max(0,b.seen-dt*.5);this.walk([p.x,p.z],run?5.6:2.9,dt);}
   if(b.age>45)return void this.leave();if(d<1.1)this.hit('It got me, then bolted. Running triggers it. Next time, look it in the eye.');}}
}

// Level 2. The real thing: each creature breaks a habit the last one taught.
export class Works extends Depth{
 get goal(){return this.passing?'Go through the open gate':['Find a way through the pipes','PUMPS','Cross the live water and cut the power','Pull all three light switches','Throw three relays in the dark','Get past the blind corners','Vent all three boilers','RUN for the hatch'][this.area].replace('PUMPS',()=>`Set the gauges to ${this.want.join(', ')} (now ${this.set.join(', ')})`);}
 begin(){const T=[['Pipes. Heat. At least it isn’t carpet.'],['Three pumps, three wheels. Each wheel moves only its own gauge. Independent variables, my favourite kind.'],['Water, with a live cable in it. Whoever did this failed every class. It pulses: wait for the dark, then go.'],['Moths. The size of cats. They only care about the brightest light in the room.','So I keep mine off, and give them a brighter one. Basic optimisation.'],['No lights at all. And I have a strong feeling that something wants me to turn mine on. So, no.','If I see a smile with no face around it, the flashlight goes off. Rule of thumb. Keep thumb.'],['Blind corners. I can hear breathing. I’m holding mine, so that rules me out.','Crouch. Slow. It listens. Footstep energy goes with speed squared, so be tiny.'],['Boilers. Nobody home. Good. I have had enough coworkers today.'],['Go, go, go! Zero friction, all panic!']];if(this.area)this.talk(T[this.area]);
  if(this.area===1){this.set=[0,0,0];this.wants();}
  if(this.area===2)this.pulse=0;if(this.area===3)this.moth=[14.5,62];if(this.area===5)this.posts=[[62,37],[80,52]];if(this.area===4)this.glow=0;
  if(this.area===7)this.chase();}
 chase(){this.calm=0;this.met2=0;this.mob=null;this.call('clump',9,[63.5,18.5]);Object.assign(this.mob,{mode:'hunt',head:2.4});}
 retry(){if(this.area===7)this.chase();}
 hot(i){return(this.pulse+i*1.7)%5.2<2.2;}
 // One wheel, one gauge. A wheel can always reach the number it is asked for: both run from 0 to TOP.
 wants(){const w=[];this.set.forEach(v=>{let n;do n=1+Math.floor(this.rand()*TOP);while(n===v||w.includes(n));w.push(n);});this.want=w;this.gauges();}
 gauges(){const m=this.map;this.set.forEach((v,i)=>{m.wheels[i].v=v*16;m.gauge[i].t='gauge'+v;m.need[i].t='need'+this.want[i];});}
 aims(){const m=this.map,far=l=>l.filter((p,i)=>!this.used.has(i)).sort((a,b)=>this.dist(near(a),...this.pos)-this.dist(near(b),...this.pos))[0],a=this.area;
  if(a===0)return['Air moving',[54,74],'walk'];if(a===1)return['Pump wheels',near(m.wheels[1]),'pumps'];if(a===2)return['Cable switch',near(m.cutoff)];const L=a===3?['Light switch',far(m.switches)]:a===4?['Relay',far(m.relays)]:a===6?['Boiler vent',far(m.vents)]:null;if(L)return L[1]&&[L[0],near(L[1])];if(a===5)return['Air moving',[80,31],'walk'];return['The hatch',near(m.hatch,1.2),'hatch'];}
 things(){const m=this.map,once=(l,h,d,name,act,hold)=>l.forEach((o,i)=>{if(!this.used.has(i))this.item(o,h,d,name,()=>{this.used.add(i);act(o,i);},hold&&{...hold,o});});if(this.passing)return;
  if(this.area===1)m.wheels.forEach((w,i)=>this.item(w,1.14,.35,`Turn wheel ${i+1} (now ${this.set[i]}, needs ${this.want[i]})`,()=>{this.set[i]=(this.set[i]+1)%(TOP+1);this.gauges();this.ev('squeak');
   if(this.set.some((v,k)=>v!==this.want[k])){this.say(this.set[i]===this.want[i]?`Gauge ${i+1} is right.`:`Gauge ${i+1} reads ${this.set[i]}. It needs ${this.want[i]}.`,3);return;}
   if(this.step)return this.open('Balanced. Listen to that purr. The gate is lifting, and I am a genius of moderate wheels.');this.step=1;this.wants();this.ev('shock');this.say('Something blew. The gauges want new numbers now. Moving the goalposts, very professional.',5);}));
  if(this.area===2)this.item(m.cutoff,1.42,.1,'Cut the cable',()=>{this.map.strips.forEach(s=>s.fx.v=0);this.ev('breaker');this.open('Dead water. The good kind of dead.');},{t:2.5});if(this.area===3)once(m.switches,1.3,.18,'Pull the switch',(o,i)=>{o.v=100;this.ev('breaker');this.moth=[[14.5,55],[14.5,70],[14.5,77]][i];this.ev('moths',{at:this.moth});if(this.used.size===3)this.open('Last switch. Go round the moths, not through them. Topology saves lives.');});
  if(this.area===4)once(m.relays,1.42,.1,'Throw the relay',()=>{this.ev('clunk');if(this.used.size===3)this.open('Three. I heard the gate. I’d high-five someone, but I really hope nobody is there.');else this.say(this.used.size===1?'One. Feel along the wall. Follow one wall and you always get out. Usually. In theory.':'Two. One to go. My eyes have adapted. They wish they had not.',3);},{t:2});
  if(this.area===6)once(m.vents,1.14,.35,'Open the vent',o=>{o.v=99;this.ev('clunk');if(this.used.size===3)this.open('That was at least ninety decibels, and something heard all of them. RUN!');else this.say('Venting. The needles are dropping. So is my blood pressure.',3);},{t:4,k:'valve'});
  if(this.area===7)this.item(m.hatch,1.2,.3,'Through the hatch',()=>{this.leave();this.phase='out2';this.ev('escaped',{time:this.time});});}
 run(dt,p){const a=this.area;this.power=1;if(a===0&&Math.hypot(p.x-54,p.z-74)<2.5&&!this.passing)this.open('A gate, lifting by itself. No motor, no counterweight. Fine. I’ll be upset about it later.');if(a===5&&Math.hypot(p.x-80,p.z-31)<2&&!this.passing)this.open('Past it. Breathe. In that order.');
  // Live water: 2.2 s of current, then 3 s of safety, one strip after another.
  if(a===2&&!this.passing){this.pulse+=dt;this.map.strips.forEach((s,i)=>{const on=this.hot(i);if(on&&!s.on)this.ev('spark',{x:(s.x0+s.x1)/2,z:p.z});s.on=on;s.fx.v=on?100:0;if(on&&p.x>s.x0&&p.x<s.x1){this.ev('shock');p.kick=s.x1+.6;this.say('Ow! Too early! Observe the full cycle, THEN step in. Wait for it to go quiet.',2.5);}});}
  if(a===3){ // the swarm drifts to the lit lamp, or to your flashlight if that is closer
   const s=this.swarm??={x:14.5,z:62};let to=this.moth;const dp=Math.hypot(s.x-p.x,s.z-p.z);if(this.torch&&dp<9)to=[p.x,p.z];const dx=to[0]-s.x,dz=to[1]-s.z,l=Math.hypot(dx,dz);if(l>.1){const v=Math.min(1,1.7*dt/l);s.x+=dx*v;s.z+=dz*v;}
   if(dp<1.8){this.under(dt,5,'Moths. So many moths. I stood in them until I couldn’t find up. Light off, then keep moving.');if(this.time-(this.mothT||-9)>14){this.mothT=this.time;this.ev('flutter');this.say(this.torch?'They want the light. MY light. Turn it off!':'Too close. Back out. Inverse square law, get me some distance.',3);}}}else this.swarm=null;
  if(a===4&&!this.mob&&!this.passing){this.glow=this.torch?this.glow+dt:Math.max(0,this.glow-dt*.5);if(this.glow>5&&this.call('smiler',3))this.glow=0;}
  if(a===5&&!this.mob&&this.posts.length&&!this.passing){const q=this.posts[0],w=this.dist(q,p.x,p.z);if(w<20&&w>5&&this.calm<=0&&!this.shown(...q)){this.call('clump',2,q);this.posts.shift();}}
  const b=this.mob;if(!b||this.away(p,dt))return;const d=Math.hypot(b.x-p.x,b.z-p.z);
  if(b.k==='smiler'){ // comes to light, forgets you in the dark
   if(b.mode==='warn'){this.peek(p,2.6,12,dt);if(b.seen>1.6||b.t>13){b.mode='hunt';b.t=0;b.bored=0;}return;}if(this.torch){b.bored=0;this.walk([p.x,p.z],2.6,dt);}
   else{ // it lost you: it drifts closer, listening, right up to your face
    b.watch=true;b.speed=0;if(d>1.9&&this.shown(b.x,b.z))this.walk([p.x,p.z],.9,dt);b.bored+=dt;if(b.bored>5)return void this.leave();}
   if(d<1.1&&this.torch)this.hit('All teeth. No face, just teeth. Lights off means lights OFF.');else if(b.age>40)this.leave();}
  else if(a===7){b.head-=dt;const run=this.dist([p.x,p.z],b.x,b.z);if(b.head<=0)this.walk([p.x,p.z],run>16?5.4:4.15,dt);if(d<1.1){this.hit('');}}
  else{ // waits by a corner with no eyes: noise wakes it, quiet gets you past
   if(b.mode==='warn'){if(b.t>1.5)b.mode='wait';return;}const v=Math.hypot(p.vx,p.vz),loud=v>3.4?11:v>1.5?4.2:0;
   if(b.mode==='wait'){b.speed=0;b.yaw+=dt*.2;if(d<loud&&(d<5||this.shown(b.x,b.z))){b.mode='hunt';b.t=0;this.ev('roar',{x:b.x,z:b.z});}else if(b.age>70||(this.dist([80,31],p.x,p.z)<this.dist([80,31],b.x,b.z)-6))this.leave();}
   else{if(b.t>.7)this.walk([p.x,p.z],4.0,dt);if(d<1.2)this.hit('It heard every step. Crouch near corners, you elephant.');else if(b.t>9)this.leave();}}}
}
