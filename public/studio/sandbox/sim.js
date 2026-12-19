// The whole Sandbox game without any drawing: one world, the player and everything in it. It runs the same in tests as in the browser.
import './library.js';
import {modelOf} from './models.js';
import {Terrain} from './terrain.js';
import {Solids} from './solids.js';
import {Wreck} from './wreck.js';
import {Drive} from './drive.js';
import {Minds} from './minds.js';
import {Arms} from './arms.js';
import {Story} from './story.js';
import {WORLD_PROPS,KINDS,SETTINGS3,full} from './kit.js';
import {fill} from './clean.js';
import {clamp,wrap,turnTo,ease,hex,rnd,mix} from './tools.js';
export const freshInput=()=>({mx:0,mz:0,yaw:0,pitch:0,jump:false,jumpPressed:false,sprint:false,fire:false,firePressed:false,aim:false,aimPressed:false,alt:false,usePressed:false,rollPressed:false,stompPressed:false,reload:false,next:0,slot:null,up:0,eye:null,dir:null});

export class Sim{
 constructor(def,{on=null}={}){this.def=def;this.set=Object.fromEntries(SETTINGS3.map(g=>[g.id,fill(g.props,def.settings?.[g.id])]));this.listen=on;this.log=[];this.in=freshInput();this.money=this.set.money.start;this.score=0;this.lives=this.set.player.lives;this.bag={};this.earned=0;this.stats={smashed:0,buildings:0,wrecked:0,beaten:0,falls:0,time:0};this.me=null;this.doneMissions={};}
 out(k,d={}){if(this.listen)this.listen(k,d);else if(this.log.length<4000)this.log.push([k,d]);}
 propsOf(o){return fill(KINDS[o.t].props,o.p);}
 cash(n){return (this.set.money.sign||'')+Math.round(n).toLocaleString('en-US')+(this.set.money.sign?'':' '+this.set.money.name);}
 note(text){this.out('note',{text});}
 later(t,fn){this.timers.push({t:this.time+t,fn,w:this.worldN});}
 earn(n,x,y,z,why,always){n=Math.round(n);if(!n)return;if(!always&&why!=='loot'&&!this.set.world.pay&&why==='wreck')return;this.money=Math.max(0,this.money+n);if(n>0){this.earned+=n;this.score+=Math.ceil(n/5);}this.out('earn',{n,x,y,z,why});}

 /** Opens a world. `at` can be a place marker to arrive at. */
 load(id,{at='',done=[]}={}){
  const s=this.def.scenes.find(q=>q.id===id)||this.def.scenes.find(q=>q.id===this.def.start)||this.def.scenes[0];this.scene=s;this.P=full(WORLD_PROPS,s.p);this.worldN=(this.worldN||0)+1;this.T=new Terrain({...s,p:{...this.P,level:this.P.level}});this.waterBase=this.T.water;this.solids=new Solids(this.T);
  Object.assign(this,{time:0,tick:0,seq:0,mode:'play',grav:this.P.grav,hour:this.P.time,weather:this.P.weather,things:new Map(),hiddenThings:new Map(),cars:[],chars:[],items:[],zones:[],signs:[],shots:[],holes:[],bits:[],puffs:[],slabs:[],loose:[],movers:[],spinners:[],fires:[],jets:[],flash:[],timers:[],dug:[],built:[],acts:[],noiseQ:[],broken:new Set(),taken:new Set(),wrecked:{n:0,all:0},held:null,stars:0,heat:0,calmT:0,copT:0,crowdT:0,trafT:0,slowT:0,slowLeft:this.set.powers.slow,allDone:false,count:true});
  this.roads=this.T.roads().filter(([i,j])=>this.T.paint[j*this.T.size+i]==='r'||this.P.cars>0);this.hasPave=this.T.paint.some(p=>p==='c'||p==='b');this.trafficKinds=this.trafficPool();this.setUpStory(s,done);
  const starts=[];for(const t of ['prop','zone','car','char','item','sign'])for(const o of s.objects)if(o.t===t)this.put(o);for(const o of s.objects)if(o.t==='start')starts.push(o);this.count=false;
  const z=at&&this.zones.find(q=>q.id===at),o=z?{x:z.x,z:z.z,y:z.o.y,r:z.o.r}:starts[Math.floor(Math.random()*starts.length)]||{x:0,z:0};this.start={x:o.x,z:o.z,y:o.y||0,r:o.r||0};if(z)z.in=true;this.makePlayer();this.in.yaw=this.me.yaw;return this;}
 put(o,p){p=p||this.propsOf(o);if(p.hide){this.hiddenThings.set(o.id,o);return null;}switch(o.t){case 'prop':return this.addSolid(o,p);case 'car':return this.addCar(o,p);case 'char':return this.addChar(o,p);case 'item':return this.addItem(o,p);case 'zone':return this.addZone(o,p);case 'sign':{const s={id:o.id,o,p,x:o.x,z:o.z,y:this.T.at(o.x,o.z)+(o.y||0)+2.6,isSign:true};this.signs.push(s);this.things.set(o.id,s);return s;}}return null;}

 // ---------- The player ----------
 makePlayer(){const S=this.set.player,m=modelOf(S.m),was=this.me,size=S.size,s=this.start;this.me={isMe:true,m,c:hex(S.c),x:s.x,z:s.z,y:0,vx:0,vy:0,vz:0,yaw:(s.r||0)*Math.PI/180,size,base:size,r:Math.min(1.1,m.wide||.35)*size,h:m.tall*size,hp:S.hp+(was?.plus.hp||0),max:S.hp+(was?.plus.hp||0),armor:was?.armor||0,state:'ok',t:0,walk:0,pace:0,flash:0,swing:0,aimT:0,ground:true,jumps:0,ride:null,gear:was?.gear||[],slot:was?.slot,fuel:1,jet:this.set.powers.jet||was?.jet,flying:false,fastT:0,bigT:0,tinyT:0,safeT:2.5,coyote:0,rollT:0,mass:Math.max(1,size**2),side:'player',plus:was?.plus||{hp:0,spd:0},fallFrom:0,hurtT:0,gy0:this.T.at(s.x,s.z),p:{}};
  const me=this.me;me.y=me.fallFrom=this.solids.floor(s.x,s.z,this.T.at(s.x,s.z)+s.y+.6);if(s.y>1)me.y=this.T.at(s.x,s.z)+s.y;if(this.T.water>-900)me.y=Math.max(me.y,this.T.water-.6);if(!was){for(const w of this.set.gear.start)this.giveWeapon(w.w,true);me.slot=me.gear.length?Math.max(0,me.gear.findIndex(q=>q.id===this.set.gear.start[0]?.w)):undefined;}}
 sizeMe(){const me=this.me,want=me.base*(me.bigT>0?3.2:me.tinyT>0?.35:1);if(Math.abs(want-me.size)<.01){me.size=want;}else me.size=mix(me.size,want,.08);me.r=Math.min(1.1,me.m.wide||.35)*me.size;me.h=me.m.tall*me.size;me.mass=Math.max(.4,me.size**2);}
 hurtMe(n,by,push){const me=this.me;if(me.state==='down'||this.mode!=='play'||me.safeT>0||me.rollT>0||n<=0)return;if(me.ride&&by){this.hurtCar(me.ride,n*.7,by);n*=.18;}if(me.armor>0){const a=Math.min(me.armor,n*.7);me.armor-=a;n-=a;}me.hp-=n;me.hurtT=0;me.flash=1;const q=by&&this.things.get(by);this.out('hurt',{n,from:q?Math.atan2(q.x-me.x,q.z-me.z):null});if(push&&!me.ride&&me.size<3){const l=Math.hypot(...push);if(l>8||me.hp<=0){me.state='flung';me.t=0;me.vx=push[0];me.vy=push[1];me.vz=push[2];me.ground=false;}else{me.vx+=push[0]*.4;me.vz+=push[2]*.4;}}if(me.hp<=0)this.knockedOut();}
 knockedOut(){const me=this.me;me.hp=0;if(me.ride)this.leaveCar(true);this.letGo();me.state=me.state==='flung'?'flung':'down';me.dead=true;me.t=0;this.stats.falls++;this.mode='down';this.out('wasted',{lives:this.lives});const last=this.set.player.lives>0&&this.lives<=1;if(this.set.player.lives>0)this.lives--;this.later(3.2,()=>{if(last){this.lose();return;}const lost=Math.round(this.money*this.set.money.down/100);this.money-=lost;this.setStars(0);this.heat=0;if(!this.set.gear.keep){me.gear=[];me.slot=undefined;}for(const c of this.chars)if(c.mad===me){c.mad=null;c.foe=null;}this.mode='play';const cp=this.race?.m;this.makePlayer();if(cp&&this.race&&!this.race.on){this.race.count=0;}this.out('back',{lost});});}
 win(){if(this.ended)return;this.ended=true;this.mode='won';this.out('win');}
 lose(){if(this.ended)return;this.ended=true;this.mode='lost';this.out('lose');}
 trick(t){const n=Math.round(t*t*20);this.score+=n;this.out('trick',{t,n});if(this.set.world.pay)this.earn(n,this.me.x,this.me.y+2,this.me.z,'trick',true);}

 stepPlayer(dt){
  const me=this.me,k=this.in,S=this.set.player,W=this.set.powers,g=19*this.grav;me.flash=Math.max(0,me.flash-dt*4);me.fastT=Math.max(0,me.fastT-dt);me.bigT=Math.max(0,me.bigT-dt);me.tinyT=Math.max(0,me.tinyT-dt);me.safeT=Math.max(0,me.safeT-dt);me.hurtT+=dt;me.kick=(me.kick||0)*Math.exp(-dt*9);this.sizeMe();if(me.hp>0&&me.hurtT>5&&S.regen)me.hp=Math.min(me.max,me.hp+S.regen*dt);
  if(me.ride){this.ridePlayer(dt);return;}
  if(me.state==='flung'||me.state==='down'){me.t+=dt;me.vy-=g*dt;me.x+=me.vx*dt;me.y+=me.vy*dt;me.z+=me.vz*dt;const p=this.solids.push(me.x,me.y,me.z,me.r,me.h*.5,.1);if(p[2]){me.x=p[0];me.z=p[1];me.vx*=-.2;me.vz*=-.2;}const f=this.solids.floor(me.x,me.z,me.y+.6);if(me.y<=f){me.y=f;me.vy=me.vy<-5?-me.vy*.25:0;const q=Math.exp(-dt*7);me.vx*=q;me.vz*=q;if(me.state==='flung'&&me.t>.45&&Math.hypot(me.vx,me.vz)<1.2){me.state=me.dead?'down':'up';me.t=0;}}if(this.T.water>-900&&me.y<this.T.water-1.2){me.y=this.T.water-1.2;me.vy=0;if(me.t>.5&&!me.dead)me.state='ok';}me.fallFrom=me.y;this.lost();return;}
  if(me.state==='up'){me.t+=dt;if(me.t>.5){me.state='ok';me.t=0;}}
  const c=Math.cos(k.yaw),s=Math.sin(k.yaw),l=Math.min(1,Math.hypot(k.mx,k.mz)),nx=l?k.mx/Math.hypot(k.mx,k.mz)*l:0,nz=l?k.mz/Math.hypot(k.mx,k.mz)*l:0;
  // mx is to the right, mz is forwards, both seen from the camera
  const wx=s*nz-c*nx,wz=c*nz+s*nx,wet=this.T.water>-900&&me.y<this.T.water-me.h*.5,gun=this.gun();let sp=S.spd*(1+me.plus.spd)*Math.sqrt(me.size)*(me.fastT>0?2:1)*(gun?.w.slow&&k.fire?gun.w.slow:1);if(k.sprint&&!k.aim)sp*=S.sprint;if(k.aim)sp*=.6;if(wet)sp*=.62;
  // Flying
  if(W.fly&&k.jumpPressed&&!me.ground&&!wet){me.flying=!me.flying;k.jumpPressed=false;me.vy=0;}if(me.flying){const v=W.flySpd*(k.sprint?1.9:1),d=this.aimDir(),a=ease(4,dt),up=(k.jump?1:0)-(k.down?1:0);me.vx=mix(me.vx,wx*v*(nz>.1?Math.cos(Math.asin(clamp(d[1],-1,1))):1),a);me.vz=mix(me.vz,wz*v*(nz>.1?Math.cos(Math.asin(clamp(d[1],-1,1))):1),a);me.vy=mix(me.vy,nz*d[1]*v+up*v*.6,a);me.ground=false;}
  else{const ice=me.ice>0?.12:1;me.ice=Math.max(0,(me.ice||0)-dt);const a=ease((me.ground?13:3.6)*ice,dt);if(me.rollT>0){me.rollT-=dt;const v=sp*1.9+3;me.vx=me.rx*v;me.vz=me.rz*v;}else{me.vx=mix(me.vx,wx*sp,l||me.ground?a:a*.25);me.vz=mix(me.vz,wz*sp,l||me.ground?a:a*.25);}
   if(S.roll&&k.rollPressed&&me.ground&&me.rollT<=0&&(me.rollCool||0)<=0){me.rollT=.42;me.rollCool=.8;const q=Math.hypot(wx,wz);me.rx=q>.1?wx/q:Math.sin(me.yaw);me.rz=q>.1?wz/q:Math.cos(me.yaw);this.out('roll');}me.rollCool=Math.max(0,(me.rollCool||0)-dt);
   me.coyote=me.ground?.1:Math.max(0,me.coyote-dt);if(wet){me.vy=mix(me.vy,k.jump?3.2:k.down?-2.5:clamp((this.T.water-me.h*.62-me.y)*3,-2,2),ease(5,dt));me.fallFrom=me.y;me.jumps=0;if(k.jumpPressed&&me.y>this.T.water-me.h*.8)me.vy=Math.max(me.vy,5.5);}
   else{if(k.jumpPressed&&S.jump&&(me.coyote>0||me.jumps<S.jumps)){if(me.coyote<=0)me.jumps=Math.max(1,me.jumps);me.jumps++;me.coyote=0;me.vy=Math.sqrt(2*g*S.jump*me.size);me.ground=false;this.out('jump',{n:me.jumps});k.jumpPressed=false;}
    me.vy-=g*dt;if(me.jet&&k.jump&&!me.ground&&me.fuel>0&&me.vy<9){me.vy+=(g+15)*dt;me.fuel-=dt*.32;me.jetOn=true;me.fallFrom=Math.min(me.fallFrom,me.y);for(let i=0;i<2;i++)this.puff('fire',me.x-Math.sin(me.yaw)*.25*me.size,me.y+me.h*.45,me.z-Math.cos(me.yaw)*.25*me.size,rnd(-.5,.5),-6,rnd(-.5,.5),.22*me.size,.3,[255,180,70]);}else{me.jetOn=false;if(me.ground)me.fuel=Math.min(1,me.fuel+dt*.5);}
    me.gliding=W.glide&&k.jump&&!me.ground&&me.vy<-1.5&&!me.jetOn;if(me.gliding){me.vy=Math.max(me.vy,-2.4);me.vx=mix(me.vx,Math.sin(k.yaw)*11,ease(2,dt));me.vz=mix(me.vz,Math.cos(k.yaw)*11,ease(2,dt));me.fallFrom=me.y;}
    if(W.stomp&&k.stompPressed&&!me.ground&&!me.slam){me.slam=me.y;me.vy=-38;me.vx=me.vz=0;this.out('slam');}if(me.slam)me.vy=Math.min(me.vy,-38);}}
  const ox=me.x,oz=me.z,step=.62*Math.max(.7,me.size);const fast=Math.hypot(me.vx,me.vy,me.vz)*dt,n=Math.max(1,Math.ceil(fast/Math.max(.25,me.r)));me.wall=null;for(let i=0;i<n;i++){me.x+=me.vx*dt/n;me.z+=me.vz*dt/n;me.y+=me.vy*dt/n;const p=this.solids.push(me.x,me.y,me.z,me.r,me.h,me.ground?step:.3*me.size);if(p[2]){me.x=p[0];me.z=p[1];const q=Math.hypot(p[3],p[4])||1;me.wall={s:p[2],nx:p[3]/q,nz:p[4]/q};}
   if(me.vy>0){const r=this.solids.roof(me.x,me.z,me.y+me.h*.6,me.r*.5);if(me.y+me.h>r){me.y=r-me.h;if(W.smash||me.size>2.5)this.hitSolidAt(me.x,r+.3,me.z,W.smashPow);me.vy=Math.min(0,me.vy);}}}
  const edge=this.T.half-.6;me.x=clamp(me.x,-edge,edge);me.z=clamp(me.z,-edge,edge);
  if(me.wall&&(W.smash||me.size>2.5||me.rollT>0&&me.wall.s.max<60)&&this.tick%5===0&&(l>.1||me.flying)){const w=me.wall,speed=Math.hypot(me.vx,me.vz);this.hitSolid(w.s,me.x-w.nx*(me.r+.4),me.y+me.h*.5,me.z-w.nz*(me.r+.4),(W.smash?W.smashPow:200*me.size)*(speed>S.spd*1.3?1.5:1),'player',Math.max(1.2,me.r+.8*me.size));this.out('smack',{x:me.x-w.nx*me.r,y:me.y+me.h*.5,z:me.z-w.nz*me.r,pow:1,id:'body'});}
  if(me.wall&&W.climb&&l>.1&&!me.flying&&-(wx*me.wall.nx+wz*me.wall.nz)>.3){me.vy=Math.max(me.vy,S.spd*.85);me.climbing=true;me.fallFrom=me.y;me.jumps=0;}else me.climbing=false;
  this.groundPlayer(dt,step,l);
  const moved=Math.hypot(me.x-ox,me.z-oz)/Math.max(dt,.001);me.pace=mix(me.pace,Math.min(moved,60),ease(12,dt));me.walk+=me.pace*dt/Math.max(.3,me.size);const st=Math.floor(me.walk*1.15);if(st!==me.st){me.st=st;if(me.ground&&me.pace>1.5){this.out('foot',{x:me.x,y:me.y,z:me.z,big:me.size,g:this.T.ground(me.x,me.z)});if(me.size>2.6){const r=me.r*1.5;this.out('step',{x:me.x,y:me.y,z:me.z,pow:Math.min(1,me.size/10)});this.hurtNear(me.x,me.y,me.z,r,45*me.size,'player');for(const s of this.crushable(me))this.hitSolid(s,me.x,me.y+.5,me.z,90*me.size,'player',r);this.dust(me.x,me.y,me.z,r,4);}}}
  if(me.aimT>0||k.aim||k.first)me.yaw=turnTo(me.yaw,k.yaw,16*dt);else if(l>.1||me.gliding)me.yaw=turnTo(me.yaw,me.gliding?k.yaw:Math.atan2(wx,wz),13*dt);
  if(k.usePressed){const q=this.nearTalker(),v=this.nearCar();if(q&&(!v||Math.hypot(q.x-me.x,q.z-me.z)<2.4))this.speak(q);else if(v)this.enterCar(v);else if(q)this.speak(q);else if(this.bombs())this.out('click');}
  this.lost();}
 hitSolidAt(x,y,z,pow){const l=[];this.solids.near(x,z,1,s=>{l.push(s);});for(const s of l)this.hitSolid(s,x,y,z,pow,'player',2);}
 groundPlayer(dt,step,l){const me=this.me,g=this.solids.floor(me.x,me.z,me.y+(me.ground?step:Math.max(.12,-me.vy*dt*1.2)+.06),me.r*.6),on=this.solids.on,was=me.ground,wet=this.T.water>-900&&me.y<this.T.water-me.h*.5;if(me.y<=g+.02&&me.vy<=.01){const drop=me.fallFrom-g;me.y=was?mix(me.y,g,ease(22,dt)):g;me.ground=true;if(me.flying)me.flying=false;if(!was){const v=-me.vy;if(me.slam){const r=this.set.powers.stompPow*Math.sqrt(me.size)*clamp((me.slam-g)/8,.6,1.5);me.slam=0;this.explode(me.x,g+.5,me.z,r,'player',{dmg:90,smash:r*75,nofire:true,quiet:true});this.out('thud',{x:me.x,y:g,z:me.z,pow:1.6});}else if(this.set.player.fall&&drop>7*Math.max(1,me.size)&&!wet&&me.size<3&&on?.touch!=='bounce'){this.hurtMe((drop-6)*(drop-6)*.9+6,null);}if(v>7)this.out('land',{v,x:me.x,y:g,z:me.z});}me.vy=0;me.jumps=0;me.fallFrom=me.y;
    if(on){if(on.dx||on.dz||on.dy){me.x+=on.dx;me.z+=on.dz;me.y+=on.dy;}switch(on.touch){case 'bounce':me.vy=on.pow*(on.p?.touch?1:.95);me.ground=false;me.fallFrom=-1e9;me.y+=.06;this.out('bounce',{x:me.x,y:me.y,z:me.z});break;case 'boost':me.vx=Math.sin(on.yaw)*on.pow*1.4;me.vz=Math.cos(on.yaw)*on.pow*1.4;me.fastT=Math.max(me.fastT,.4);break;case 'belt':me.x+=Math.sin(on.yaw)*3.4*dt;me.z+=Math.cos(on.yaw)*3.4*dt;break;case 'ice':me.ice=.15;break;case 'hurt':if(this.tick%24===0)this.hurtMe(on.pow*.5,null);break;case 'heal':me.hp=Math.min(me.max,me.hp+on.pow*dt);break;case 'win':this.win();break;}}
    else if(this.T.ground(me.x,me.z)==='l'&&this.tick%20===0&&me.y<this.T.at(me.x,me.z)+.2)this.hurtMe(18,null);}
   else{me.ground=false;if(me.y>me.fallFrom)me.fallFrom=me.y;}void l;
   // Things that hurt or trigger on touch from the side
   if(this.tick%12===0)this.solids.near(me.x,me.z,me.r+.5,s=>{if(s.touch==='hurt'&&s!==on&&(me.wall?.s===s||s.ghost&&Math.hypot(s.x-me.x,s.z-me.z)<s.big+me.r)&&me.y<s.y+s.top+.3)this.hurtMe(s.pow*.4,null);});
   for(const s of this.spinners)this.spinHit(s,dt);}
 /** Spinning bars and swinging hammers knock things away. */
 spinHit(s){const q=s.m.spin,me=this.me;if(!s.on||Math.abs(s.x-me.x)>8*s.s||Math.abs(s.z-me.z)>8*s.s)return;const a=q.axis==='swing'?Math.sin(this.time*q.speed)*1.1:this.time*q.speed+s.yaw,hit=(o,h)=>{const dx=o.x-s.x,dz=o.z-s.z;if(q.axis==='swing'){const [lx,lz]=s.local(o.x,o.z),bz=Math.sin(a)*q.reach*s.s*-1,by=s.y+(q.y-Math.cos(a)*q.reach)*s.s;return Math.abs(lx)<1.3*s.s&&Math.abs(lz-bz)<1.1*s.s&&o.y<by+1*s.s&&o.y+h>by-1*s.s?[Math.cos(a)*-Math.sign(Math.cos(this.time*q.speed)||1)*s.sin,Math.cos(a)*-Math.sign(Math.cos(this.time*q.speed)||1)*s.cos]:null;}const f=dx*Math.sin(a)+dz*Math.cos(a),e=dx*Math.cos(a)-dz*Math.sin(a);return Math.abs(f)<q.sweep*s.s&&Math.abs(e)<(.3*s.s+(o.r||.4))&&o.y<s.y+(q.y+.3)*s.s&&o.y+h>s.y+(q.y-.3)*s.s?[Math.cos(a)*Math.sign(f),-Math.sin(a)*Math.sign(f)]:null;};if(me.state==='ok'&&!me.ride){const d=hit(me,me.h);if(d&&me.rollT<=0){me.state='flung';me.t=0;me.vx=d[0]*13;me.vz=d[1]*13;me.vy=6.5;me.ground=false;this.hurtMe(6,null);this.out('smack',{x:me.x,y:me.y+1,z:me.z,pow:1,id:'bat'});}}for(const c of this.chars)if(c.state==='ok'&&!c.ride){const d=hit(c,c.h);if(d)this.fling(c,[d[0]*13,6.5,d[1]*13]);}}
 lost(){const me=this.me;if(me.y<this.P.fallY&&!me.dead){me.safeT=0;me.hp=0;me.x=this.start.x;me.z=this.start.z;me.y=this.T.at(me.x,me.z)+1;me.vy=0;this.knockedOut();}if(me.y<this.T.at(me.x,me.z)-.6&&!me.flying)me.y=this.T.at(me.x,me.z);}
 ridePlayer(dt){const me=this.me,c=me.ride,k=this.in,heli=c.m.drive==='heli',plane=c.m.drive==='plane',on=this.mode==='play';me.x=c.x;me.z=c.z;me.y=c.y;me.fallFrom=c.y;me.vx=c.vx;me.vz=c.vz;me.vy=c.vy;me.state='ok';me.ground=true;void dt;c.ctl=on?{go:k.mz,turn:k.mx,brake:k.jump&&!heli&&!plane?1:0,boost:k.sprint&&!heli&&!plane,up:(k.jump?1:0)-(k.down||k.sprint&&(heli||plane)?1:0),on:true}:{go:0,turn:0,brake:1,up:0};if(c.m.drive==='mech'&&k.jumpPressed&&!c.air){c.vy=13;c.air=true;c.y+=.6;}if(on&&k.usePressed)this.leaveCar();if(k.hornPressed)this.out(c.m.siren?'siren':'horn',{x:c.x,y:c.y,z:c.z,car:c});}

 // ---------- One frame ----------
 step(dt){
  dt=Math.min(dt,.05);if(this.mode==='won'||this.mode==='lost'){this.time+=dt*.3;this.stepBits(dt*.3);return;}
  const k=this.in;if(k.slowPressed&&this.set.powers.slow&&this.slowLeft>.5)this.slowing=!this.slowing;if(this.slowing){this.slowLeft-=dt;if(this.slowLeft<=0)this.slowing=false;}else this.slowLeft=Math.min(this.set.powers.slow,this.slowLeft+dt*.4);if(this.slowT>0)this.slowT-=dt;const real=dt;if(this.slowing||this.slowT>0)dt*=.3;this.rate=dt/real;
  this.time+=dt;this.tick++;this.stats.time+=dt;if(this.P.day)this.hour=(this.hour+dt*24/(this.P.day*60))%24;
  for(let i=this.timers.length-1;i>=0;i--){const t=this.timers[i];if(t.w!==this.worldN){this.timers.splice(i,1);continue;}if(this.time>=t.t){this.timers.splice(i,1);t.fn();if(this.mode==='won')break;}}
  this.stepMovers(dt);this.stepPlayer(this.slowing?mix(dt,real,.5):dt);this.stepHands(dt);for(const c of [...this.cars]){const ctl=c===this.me.ride?c.ctl||{go:0,turn:0}:this.thinkCar(c,dt),me=this.me,d=Math.abs(c.x-me.x)+Math.abs(c.z-me.z);if(!c.gone&&!(c!==me.ride&&!c.brain&&!c.air&&c.hp>c.max*.35&&d>30&&Math.abs(c.vx)+Math.abs(c.vz)<.05&&(this.tick+c.id.length)%10))this.stepCar(c,dt,ctl);}
  if(this.me.ride){const me=this.me,c=me.ride;me.x=c.x;me.y=c.y;me.z=c.z;}
  let n=0;for(const c of [...this.chars])if(!c.gone)this.stepChar(c,dt,n++);this.stepNoise();this.stepShots(dt);this.stepHoles(dt);this.stepLoose(dt);this.stepSlabs(dt);this.stepBits(dt);this.stepFires(dt);this.stepItems(dt);this.stepZones(dt);
  if(this.mode==='play'){this.stepCrowd(dt);this.stepTraffic(dt);this.stepPolice(dt);this.stepMissions(dt);this.stepEvents(dt);if(this.P.limit&&this.time>this.P.limit)this.lose();}this.stepStorms(dt);this.stepTalk(real);
  if(this.weather==='storm'&&Math.random()<dt*.06){const a=rnd(0,6.28);this.out('bolt',{x:this.me.x+Math.sin(a)*140,y:this.T.at(0,0),z:this.me.z+Math.cos(a)*140,far:true});}
  k.jumpPressed=k.firePressed=k.usePressed=k.rollPressed=k.stompPressed=k.aimPressed=k.slowPressed=k.hornPressed=false;k.next=0;}
 key(code){this.happened('key',code);}

 // ---------- Saving ----------
 save(){const S=this.set.save;if(!S.on)return null;const me=this.me,d={v:1,w:this.scene.id,score:this.score,best:Math.max(this.best||0,this.score),done:{...this.doneMissions,[this.scene.id]:this.missions.filter(m=>m.state==='done').map(m=>m.id)},plus:me.plus,jet:!!me.jet};if(S.money)d.money=this.money;if(S.gear)d.gear=me.gear.map(g=>[g.id,g.mag,g.ammo]);return d;}
 restore(d){const S=this.set.save;if(!d||d.v!==1||!S.on)return false;const N=(v,a,b)=>Number.isFinite(v)?clamp(v,a,b):a;this.best=N(d.best,0,1e12);this.score=N(d.score,0,1e12);this.doneMissions=d.done&&typeof d.done==='object'?d.done:{};const ok=S.world&&this.def.scenes.some(s=>s.id===d.w);this.load(ok?d.w:this.def.start,{done:(this.doneMissions[ok?d.w:this.def.start]||[]).filter(x=>typeof x==='string')});if(S.money)this.money=N(d.money,0,1e12);if(d.plus)this.me.plus={hp:N(d.plus.hp,0,1e6),spd:N(d.plus.spd,0,20)};this.me.max+=this.me.plus.hp;this.me.hp=this.me.max;this.me.jet=this.me.jet||d.jet===true;if(S.gear&&Array.isArray(d.gear))for(const g of d.gear.slice(0,30)){if(!Array.isArray(g))continue;this.giveWeapon(g[0],true);const q=this.me.gear.find(x=>x.id===g[0]);if(q){q.mag=N(g[1],0,q.w.mag||0);q.ammo=N(g[2],0,1e5);}}return true;}
}
Object.assign(Sim.prototype,Wreck,Drive,Minds,Arms,Story);
export {wrap};
