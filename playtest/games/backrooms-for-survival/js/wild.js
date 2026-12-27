// The rules of the tree of levels (tree.js names them, levels.js lays them out). No drawing or input, so tests can play them.
// Every level has one task. The door you came through is always open; the others open when the task is done, and stay open after that.
import {Depth,WARN} from './depth.js';
import {RULES,FLUSH,TIDE,clue} from './rules.js';
import {cl,near,hyp,turn,speed} from './kit.js';
import {N,blocked} from './map.js';
import {LEVELS,info,base,route,anywhere} from './tree.js';
import {KIND} from './props-exits.js';
export {FLUSH,TIDE,clue};
export const LOOK=2.4; // seconds a stare lasts
const OPEN=['That did something. The other ways out just opened. Cause, effect, exit. I love it when it’s in that order.','Every other way out just unlocked. Choices! I’m told normal people enjoy those.','Hear that? Locks. Plural. The rest of the exits are open.'],BACK=['I know this place. I solved this place. It has the decency to stay solved.','Been here, done that, wrote it down. The ways out are still open.','Familiar ground. Which is a terrible thing to be able to say about it.'];
const BROKEN=['Out of order. Been there, seen everything under it, and somebody has put up tape.','Out of order. The sign has little punctuation marks of disappointment on it.','Nope. Whatever was behind this, I’ve used it up.'],MOVED=['Every door I know is taped off. But that sign just changed. While I was LOOKING at it.','All out of order, except one somebody has re-wired. New name, new place, no paperwork.'];
export class Wild extends Depth{
 constructor(map,nav,rand){super(map,nav,rand);}
 // from: the level you walked in from. won: this level's task was finished on an earlier visit.
 come(from,won,been){this.from=from=base(from);this.won=won;const W=this.map.ways;
  // Doors to places already visited lead to a sublevel, or are out of order. If they all are, one or two are given somewhere else to lead.
  for(const w of W){w.go=been?route(w.to,been,this.rand):w.to;w.swap=false;}if(been&&W.every(w=>!w.go)){const l=W.slice(),n=Math.min(W.length,1+Math.floor(this.rand()*2)),got=[];for(let i=0;i<n;i++){const w=l.splice(Math.floor(this.rand()*l.length),1)[0];w.go=anywhere(this.map.name,been,this.rand,got);got.push(base(w.go));w.swap=true;}}
  // Tasks are laid out around the way in, so that is settled first.
  const s=this.map.arrive(from);this.map.spawn=[s.x,s.z];this.reset();for(const w of W){w.sign.t='to_'+base(w.go||w.to);w.shut.off=!!w.go;}this.check=[s.x,s.z];this.pos=[s.x,s.z];const moved=W.some(w=>w.swap)?[MOVED[Math.floor(this.rand()*MOVED.length)]]:[];this.talk([...(won?[BACK[Math.floor(this.rand()*BACK.length)]]:this.rule.talk),...moved]);return s;}
 begin(){const m=this.map;this.rule=RULES[m.name];this.S={};this.used=new Set();this.clock=0;this.finished=!!this.won;this.pick=-1;this.opened=new Set([(m.ways.find(w=>w.to===this.from)||m.ways[0]).to]);this.t0=0;this.spent=0;this.music=true;this.calm=24+this.rand()*22;this.folk=m.folk||[];this.lit=new Set();
  // What a task can ask the screen for: a meter, a list of notes, something to do when nothing is in reach, a vehicle, an arcade screen, extra figures.
  Object.assign(this,{gauge:null,notes:[],free:null,drive:null,mini:null,extra:[],slick:0,tilt:0,idle:'',still:false,ride:false,duck:false,sit:false,jump:null});for(const p of m.movers||[]){Object.assign(p,p.home);p.held=false;p.off=!/^(car|flashers|scarecrow)/.test(p.t);}this.near_=[];if(this.nav.car){for(const i of this.nav.car)this.nav.ok[i]=1;this.nav.car=null;}
  if(this.finished){for(const w of m.ways)this.opened.add(w.to);}if(this.L.sub)for(const g of m.gates)this.shut(g,false);this.rule.start?.(this,this.S);if(this.finished){this.rule.after?.(this,this.S);for(const g of m.gates)if(g.t!=='hedgegate')this.shut(g,false);}}
 // Three kinds of gate: a steel one, a bridge that comes up out of the water, and a hedge.
 shut(g,on){if(!g.t)return super.shut(g,on);g.open=!on;const A=g.t==='bridge'?this.map.pool:this.map.g;for(let z=Math.round(g.r[1]*4);z<Math.round(g.r[3]*4);z++)for(let x=Math.round(g.r[0]*4);x<Math.round(g.r[2]*4);x++)A[z*(this.map.N||N)+x]=on?1:0;for(const c of g.cells)this.nav.ok[c]=on?0:1;this.fields.clear();this.stand?.clear();}
 get goal(){return this.finished?'Choose a way out':this.rule.goal(this,this.S);}
 get L(){return LEVELS[this.map.name];}
 way_(to){return(this.opened.has(to)||this.finished)&&!!this.map.ways.find(w=>w.to===to)?.go;}
 // What to call the place behind a door. A sublevel stays a surprise.
 lead(w){const l=info(w.go||w.to);return l.sub?`Level ${info(l.sub).n}.?: somewhere under ${info(l.sub).name}`:`Level ${l.n}: ${l.name}`;}
 finish(text){if(this.finished)return;this.finished=true;this.clock=0;this.idle='';this.gauge=this.free=this.mini=this.drive=null;this.notes=[];this.slick=this.tilt=0;this.still=this.ride=this.duck=this.sit=false;for(const w of this.map.ways)this.opened.add(w.to);this.leave();this.check=[...this.pos];this.ev('won',{level:this.map.name});if(text)this.talk([text,OPEN[Math.floor(this.rand()*OPEN.length)]]);}
 // The compass follows the task, or whichever door you choose.
 // Open ways other than the one the player came in by: these are what the compass can be switched to.
 ways_(){return this.map.ways.filter(w=>w.to!==this.from&&this.way_(w.to));}
 cycle(){const W=this.map.ways,n=W.length;for(let i=0;i<=n;i++){this.pick=this.pick+1>=n?(this.finished?0:-1):this.pick+1;if(this.pick<0||W[this.pick].go)break;}return this.pick;}
 aimsAt(){const w=this.map.ways[this.pick];return w?[info(base(w.go||w.to)).name,near(w,w.d),'way']:null;}
 target(px,pz){if(this.phase!=='explore')return null;if(this.finished&&this.pick<0){let b=Math.max(0,this.map.ways.findIndex(w=>w.go)),d=1e9;this.map.ways.forEach((w,i)=>{const q=this.dist(near(w,w.d),px,pz);if(w.go&&q+(w.to===this.from?1e4:0)<d){d=q+(w.to===this.from?1e4:0);b=i;}});this.pick=b;}const a=this.aimsAt()||this.rule.aims(this,this.S);if(!a)return null;return{k:a[2]||'use',name:a[0],at:this.rule.hop?.(this,a[1])||a[1]};}
 aims(){return this.rule.aims(this,this.S);}
 things(){for(const w of this.map.ways){const K=KIND[w.kind];this.item(w,Math.max(.9,Math.min(1.3,K.eye)),Math.max(.12,K.out*.75),this.way_(w.to)?`${K.verb} to ${this.lead(w)}`:w.go?'Shut for now':'Out of order',()=>{if(!w.go){this.ev('locked');this.say(BROKEN[Math.floor(this.rand()*BROKEN.length)],3.5);return;}if(!this.way_(w.to)){this.ev('locked');this.say(this.rule.shut||'Shut. This place wants something from me first. It always does.',3.5);return;}this.mob=null;this.phase='leave';this.ev('leave',{to:w.go,way:w,time:this.time});},this.way_(w.to)?{t:.8}:undefined);}
  this.rule.always?.(this,this.S);if(!this.finished)this.rule.things(this,this.S);}
 // Things in reach, nearest to the centre of the view first. r: how far away it can be used from.
 aim(eye,dir){if(this.phase!=='explore'||this.mini)return null;this.items=[];if(!this.drive)this.things();let best=null,bs=.80;for(const i of this.items){const d=[0,1,2].map(k=>i.p[k]-eye[k]),l=hyp(...d);if(l>(i.r||2.25))continue;const c=(d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2])/(l||1);if(c>Math.max(bs,i.c||0)){bs=c;best=i;}}return best||this.free;}
 // Skip the rationing: this creature is the level's own puzzle, not an ambush.
 bring(k,at){this.calm=0;this.met2=0;return this.call(k,9,at);}
 // Is there room here for something the width of a car?
 roomy(x,z){for(let i=0;i<8;i++)if(blocked(this.map,x+Math.cos(i*.7854)*.62,z+Math.sin(i*.7854)*.62))return false;return!blocked(this.map,x,z);}
 blocks(x,z){return blocked(this.map,x,z);}
 wall(x,z){return this.map.at(Math.floor(x*4),Math.floor(z*4))===1;}
 nearest(l){return l.filter(p=>p).sort((a,b)=>this.dist(Array.isArray(a)?a:near(a),...this.pos)-this.dist(Array.isArray(b)?b:near(b),...this.pos))[0];}
 left_(l){return l.filter((p,i)=>!this.used.has(i));}
 // The usual shape of a task: use every one of these once.
 each(l,h,d,name,act,hold){l.forEach((o,i)=>{if(!this.used.has(i))this.item(o,h,d,name,()=>{this.used.add(i);act(o,i,this.used.size);},hold&&{...hold,o});});}
 hurt(cost,text){this.nerve=Math.max(0,this.nerve-cost);this.ev('shock');if(text)this.say(text,3.5);}
 get still_(){return hyp(this.eye.vx||0,this.eye.vz||0)<.45;}
 update(dt,p,light){
  this.time+=dt;this.t+=dt;this.pos=[p.x,p.z];const L=LEVELS[this.map.name];this.torch=p.torch&&this.battery>0;this.eye=p;this.light=light;if(this.phase!=='explore')return;this.speak(dt);
  if(p.torch&&!L.black)this.battery=Math.max(.12,this.battery-dt/600);
  this.calm=Math.max(0,this.calm-dt);if(this.mob){this.mob.watch=false;this.mob.t+=dt;this.mob.age+=dt;}
  this.power=1;this.extra=[];if(L.grav&&this.map.pool&&(this.finished||L.sub)&&!(p.y>0)){if(this.map.pool[Math.floor(p.z*4)*this.map.N+Math.floor(p.x*4)]===1){p.move=[...(this.ground||this.check)];this.ev('released');}else this.ground=[p.x,p.z];}if(this.folk.length)this.near_=this.music===false?[]:crowd(this).map(c=>[c.x,c.z]);this.rule.steady?.(this,this.S,dt,p);if(!this.finished)this.rule.run?.(this,this.S,dt,p);if(this.finished)this.free=null;const b=this.mob;if(!b)this.dark=0;else if(!this.away(p,dt))BRAIN[b.k]?.(this,b,dt,p,hyp(b.x-p.x,b.z-p.z));
  if(this.dark)this.power=0;else if(b?.mode==='warn'&&b.k==='duller')this.power=Math.sin(this.time*31)>0?.75:.35;
  const dark=light<.045&&!this.torch&&!L.black;if(!L.rest||this.finished)this.nerve=cl(this.nerve+(dark?-dt/40:this.mob?0:dt/22),0,1);
  if(this.nerve<=0){this.falls++;this.nerve=1;this.vanish(true);this.dark=0;this.ev('faint',{chase:false});this.pos=[...this.check];this.rule.retry?.(this,this.S);this.say(L.rest?'I fell asleep. In here. That is precisely what the furniture wanted.':'I fainted. We’ll call it an unscheduled reboot. Seems quiet here, at least.');}}
 // A dummy only moves when nobody is looking, even when it leaves.
 away(p,dt){const b=this.mob;if(b.k==='dummy'&&b.mode==='flee'&&this.watched(b,p)){b.still=true;b.speed=0;return true;}b.still=false;if(b.k==='rat'&&b.mode==='flee'&&b.t>14&&!this.shown(b.x,b.z)){this.vanish();return true;}return super.away(p,dt);}
 watched(b,p){return this.facing(b.x,b.z,p)>.52&&this.shown(b.x,b.z);}
 spare(at,min=12){return at&&!this.shown(...at)&&this.dist(at,...this.pos)>min?at:null;}
}
// ---------- creatures ----------
// Each has one rule, and each says it once, the first time.
const first=(g,k,s)=>{if(g.met[k]===1)g.say(s,4.5);},BRAIN={
 // Walks while its screen is dark. While the screen is on it is looking at you: do not move.
 tv(g,b,dt,p,d){if(b.mode==='warn'){g.peek(p,2.6,11,dt);if(b.t>WARN&&(b.seen>1||b.t>14)){b.mode='hunt';b.t=0;b.n=0;b.look=-2.6;first(g,'tv','A man with a television for a head. Okay. Screen dark: it’s blind. Screen lit: it sees motion. So when it lights up, I’m a statue.');}return;}
  const was=b.look;b.look+=dt;if(was<-.9&&b.look>=-.9)g.ev('tune',{x:b.x,z:b.z});if(b.look<0){b.on=b.look>-.9?.3:0;if(d>2.7)g.walk([p.x,p.z],2.7,dt);else{b.speed=0;b.watch=true;}return;}
  b.speed=0;b.watch=true;b.on=1;if(b.look>.35&&hyp(p.vx,p.vz)>.5&&d<17&&g.shown(b.x,b.z)){b.wrath=(b.wrath||0)+dt;if(b.wrath>.22){if(d>1.6)g.walk([p.x,p.z],9,dt);else return void g.hit(.5,'It saw me move. Motion detection, just like I said! I hate being right. Freeze until the screen goes dark.');return;}}
  if(b.look>LOOK){b.look=-3;b.wrath=0;if(++b.n>=3)g.leave();}},
 // Walks only where no light touches it.
 duller(g,b,dt,p,d){if(b.mode==='warn'){const w=g.power>.5;b.still=w;if(!w)g.peek(p,3.2,13,dt);else b.speed=0;if(b.t>WARN&&(b.seen>1||b.t>13)){b.mode='hunt';b.t=0;g.dark=1;g.ev('blackout');first(g,'duller','Lights out. It only moves in the dark, so: flashlight on it, and keep it there. Photons, don’t fail me now.');}return;}
  if(b.t>22||b.lit>7){if(g.dark){g.dark=0;g.ev('lights');}return void g.leave();}const lit=g.torch&&d<13&&g.facing(b.x,b.z,p)>.90&&g.sees(b.x,b.z,p);b.still=lit;if(lit){b.lit=(b.lit||0)+dt;b.speed=0;}else g.walk([p.x,p.z],2.8,dt);if(d<1.05)g.hit(.5,'It had my collar. New rule, same as the old rule: keep the light ON it.');},
 // Backs away from anyone who faces it, and chases anyone who runs.
 hound(g,b,dt,p,d){if(b.mode==='warn'){g.peek(p,4.4,11,dt);if(b.t>WARN&&(b.seen>1.6||b.t>13)){b.mode='stalk';b.t=b.seen=0;first(g,'hound','Hound. Okay. Prey runs, so don’t be prey. Face it. Back away slowly. Think unappetising thoughts.');}return;}
  if(g.drive){g.walk([p.x,p.z],6.3,dt);if(d<2.3){g.hurt(.3,'It bit the bumper! That is coming out of somebody’s deposit!');g.leave();}else if(b.age>26)g.leave();return;}const toy=g.S.toy;if(toy&&toy.t>0){toy.t-=dt;if(g.dist(toy.at,b.x,b.z)>.9)g.walk(toy.at,4.6,dt);else{b.speed=0;b.seen=0;}if(toy.t<=0)g.leave();return;}
  const run=hyp(p.vx,p.vz)>3.4,face=d<13&&g.facing(b.x,b.z,p)>.80&&g.shown(b.x,b.z);if(b.lunge>0){b.lunge-=dt;if(d>2.6)g.walk([p.x,p.z],6.5,dt);return;}
  if(face&&!run){if(b.seen<1.6&&b.seen+dt>=1.6){b.lunge=.42;g.ev('bark',{x:b.x,z:b.z});}b.seen+=dt*(d<3.5?2:1);b.watch=true;b.speed=0;if(b.seen>4.5){g.leave();g.say('It blinked first! I have never won a staring contest in my life.',3);return;}}else{b.seen=Math.max(0,b.seen-dt*.5);g.walk([p.x,p.z],run?5.6:2.9,dt);}
  if(b.age>45)return void g.leave();if(d<1.1)g.hit(.5,'Ow. Ow. Teeth marks. Next time I look it in the eye and I do NOT run.');},
 // Comes to light, forgets you in the dark.
 smiler(g,b,dt,p,d){if(b.mode==='warn'){g.peek(p,2.6,12,dt);if(b.seen>1.6||b.t>13){b.mode='hunt';b.t=b.bored=0;first(g,'smiler','That is a smile with nothing behind it. It’s drawn to light. Flashlight off. Off, off, off.');}return;}if(g.torch){b.bored=0;g.walk([p.x,p.z],2.6,dt);}else{b.watch=true;b.speed=0;if(d>1.9&&g.shown(b.x,b.z))g.walk([p.x,p.z],.9,dt);b.bored+=dt;if(b.bored>5)return void g.leave();}
  if(d<1.1&&g.torch)g.hit(.5,'So many teeth. I counted. Lights off means lights OFF, genius.');else if(b.age>40)g.leave();},
 // Has no eyes. Goes to a loud noise and listens there.
 clump(g,b,dt,p,d){const v=hyp(p.vx,p.vz),loud=v>3.4?12:v>1.5?4.5:0,a=b.goal||[p.x,p.z];if(b.mode==='warn'){if(b.t>2){b.mode='seek';b.t=0;g.ev('roar',{x:b.x,z:b.z});first(g,'clump','It has no eyes and it heard that bell. So: crouch, tiptoe, leave. Sound falls off with distance. Be distant.');}return;}
  if(b.mode==='seek'){if(g.dist(a,b.x,b.z)>1.4)g.walk(a,3.3,dt);else{b.speed=0;b.wait=(b.wait||0)+dt;if(b.wait>7)return void g.leave();}if(d<loud&&(d<5||g.shown(b.x,b.z))){b.mode='hunt';b.t=0;g.ev('roar',{x:b.x,z:b.z});}else if(b.age>45)g.leave();}
  else{g.walk([p.x,p.z],4.2,dt);if(d<1.2)g.hit(.5,'It heard my shoes. My own shoes betrayed me. Crouch when it’s close.');else if(b.t>9||d>5&&!loud)g.leave();}},
 // Walks her round. Seen in the corridor, she comes for you; out of sight in a room, she passes by.
 keeper(g,b,dt,p,d){const B=g.map.beat;if(b.mode==='warn'){b.mode='round';b.leg??=0;first(g,'keeper','Sweeping. Somebody is sweeping. Do not let her see your face. Get into a room until she’s gone by.');}
  const seen=d<15&&g.shown(b.x,b.z)&&(d<2||(Math.sin(b.yaw)*(p.x-b.x)+Math.cos(b.yaw)*(p.z-b.z))/d>.35);
  if(b.mode==='round'){const t=B[b.leg%4];if(hyp(t[0]-b.x,t[1]-b.z)<.8)b.leg++;if(b.stay&&(b.beat=(b.beat??11)-dt)<0){const q=-b.beat;b.speed=0;if(!b.hush){b.hush=1;g.ev('hush',{x:b.x,z:b.z});}if(q>3.2&&!b.back){b.back=1;b.yaw+=Math.PI;}if(q>5.4){b.beat=10+g.rand()*5;b.hush=b.back=0;}}else g.walk(t,1.75,dt);if(seen){b.sure=(b.sure||0)+dt;if(b.sure>.95){b.mode='hunt';b.t=b.lost=0;g.ev('spotted',{x:b.x,z:b.z});}}else b.sure=Math.max(0,(b.sure||0)-dt);if(b.age>55&&!b.stay)g.leave();return;}
  b.lost=g.shown(b.x,b.z)?0:b.lost+dt;g.walk([p.x,p.z],4.05,dt);if(d<1.15)g.hit(.55,'She is extremely strong for hospitality staff. Break her line of sight and she gives up.');else if(b.lost>3.5||b.t>22)g.leave();},
 // Only there in the flash. It goes to the last place it saw light.
 wraith(g,b,dt,p,d){if(b.mode==='warn'){if(b.t>3){b.mode='hunt';first(g,'wraith','Something moved in that flash. It isn’t following me. It’s following where the light WAS. Oh, that’s useful.');}return;}const f=g.S.flash;if(f)g.walk(f,2.5,dt);else b.speed=0;if(d<1.15)g.hit(.5,'Cold hands! Don’t stand where the light was. I wrote that down and then I stood there.');else if(b.age>38)g.leave();},
 // Hates light. Comes round behind you when you are away from a fire.
 spider(g,b,dt,p,d){if(b.mode==='warn'){g.peek(p,3,9,dt);if(b.t>WARN&&(b.seen>1||b.t>13)){b.mode='hunt';b.t=0;first(g,'spider','Eight legs. That’s four over my personal limit. It hates light: shine it, or stand by a fire.');}return;}
  const fire=g.S.fl>.35||g.map.caps.some((c,i)=>g.used.has(i)&&hyp(c.x-p.x,c.z-p.z)<6.5),lit=g.torch&&d<12&&g.facing(b.x,b.z,p)>.88&&g.shown(b.x,b.z);if(lit){b.burn=(b.burn||0)+dt;b.watch=true;const a=[b.x+(b.x-p.x)/d*2,b.z+(b.z-p.z)/d*2];if(g.nav.ok[g.nav.cell(...a)])g.walk(a,2.2,dt);b.yaw=Math.atan2(p.x-b.x,p.z-b.z);}
  else if(!fire||d>7)g.walk([p.x,p.z],3.1,dt);else{b.speed=0;b.watch=true;b.burn=(b.burn||0)+dt*.7;}if(b.burn>3.6||b.age>42)return void g.leave();if(d<1.3)g.hit(.5,'It was right behind me. Turn round and give it the light. All the light. Every last lumen.');},
 // A pack. It runs to the last loud noise and bites whoever is still there.
 rat(g,b,dt,p,d){if(b.mode==='warn'){if(b.t>2.2){b.mode='swarm';b.t=0;first(g,'rat','Rats, plural. They’re coming to the noise, not to me. So I should be somewhere the noise isn’t. Softly.');}return;}const a=b.goal||g.S.noisy||[p.x,p.z];if(g.dist(a,b.x,b.z)>1)g.walk(a,4.4,dt);else{b.speed=0;b.wait=(b.wait||0)+dt;}
  if(d<1.5&&!b.bit){b.bit=1;g.hurt(.4,'They bite! I have no idea when I last had a tetanus shot. Move AWAY from the noise next time.');g.leave();}else if(b.wait>5||b.age>30)g.leave();},
 // Moves only when nobody is looking at it.
 dummy(g,b,dt,p,d){if(b.mode==='warn'){if(b.t>2.5){b.mode='hunt';b.t=0;}return;}const w=g.watched(b,p);b.still=w;if(w){b.speed=0;b.gaze=(b.gaze||0)+dt;if(b.gaze>6)return void g.leave();if(!b.met){b.met=1;g.ev('seen',{mob:'dummy',x:b.x,z:b.z});first(g,'dummy','That mannequin was over there. Now it’s over here. It moves when I’m not observing it. I have a physics joke and no desire to tell it.');}return;}if(!b.met&&d<7){b.speed=0;return;}g.walk([p.x,p.z],3.0,dt);if(d<1.05)g.hit(.5,'Cold plastic hand. On my face. Keep observing it. Do not blink. Blinking is for the living room.');else if(b.age>40)g.leave();}};
// Small helpers that need the floor plan.
Object.assign(Wild.prototype,{
 // A place to stand next to something, on the side nearest the player. Kept for a while, so routes are not worked out again every frame.
 beside(p,r=1){const M=this.nav.M,key=p.x+' '+p.z+' '+r,was=this.stand?.get(key);if(was&&was.t>this.time)return was.at;const f=this.fieldTo(this.map.spawn);let b=null,d=1e9;
  for(let k=0;k<16;k++){const x=p.x+Math.cos(k*.3927)*r,z=p.z+Math.sin(k*.3927)*r,i=Math.floor(z*2)*M+Math.floor(x*2);if(!this.nav.ok[i])continue;let wall=f[i]>1e8;for(let j=1;j<8&&!wall;j++)wall=this.map.at(Math.floor((p.x+(x-p.x)*j/8)*4),Math.floor((p.z+(z-p.z)*j/8)*4))===1;if(wall)continue;const q=hyp(x-this.pos[0],z-this.pos[1]);if(q<d){d=q;b=[i%M*.5+.25,Math.floor(i/M)*.5+.25];}}
  if(!b){const c=this.nav.cell(p.x,p.z);b=[c%M*.5+.25,Math.floor(c/M)*.5+.25];}(this.stand??=new Map()).set(key,{at:b,t:this.time+3});return b;},
 safeAt(){return this.map.safe.some(([x,z,r])=>Math.max(Math.abs(x-this.pos[0]),Math.abs(z-this.pos[1]))<r-.1);}});
// Where the people of a level are right now, for drawing.
export function crowd(g){return g.folk.map(f=>{const P=f.path,L=f.len??=P.map((p,i)=>hyp(p[0]-P[(i+1)%P.length][0],p[1]-P[(i+1)%P.length][1])),all=f.all??=L.reduce((a,b)=>a+b);let d=((g.walked||0)*f.v+f.s*all)%all,i=0;while(d>L[i]){d-=L[i];i=(i+1)%P.length;}const a=P[i],b=P[(i+1)%P.length],k=d/L[i];return{f,x:a[0]+(b[0]-a[0])*k,z:a[1]+(b[1]-a[1])*k,yaw:Math.atan2(b[0]-a[0],b[1]-a[1])};});}
