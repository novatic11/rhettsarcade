// Backrooms: For Survival. Player, camera, lights, HUD and menus; the rules live in game.js and prologue.js.
import {createRenderer,PRESETS,m4} from './render.js';
import {Game,SPRINT,RUNUP} from './game.js';
import {Store,Works} from './depth.js';
import {Wild,crowd} from './wild.js';
import {LEVELS,info,base,route,anywhere} from './tree.js';
import {progress,keep,newRun,beat,beaten} from './save.js';
import {ENDS,KINDS,DOOR,HINTS,Film,Enter,doorsFor,placeDoor} from './endings.js';
import {LINES,lineId} from './lines.js';
import {Unlock} from './unlock.js';
import {Through,Ride} from './transit.js';
import {KIND} from './props-exits.js';
import {Prologue,JOBS} from './prologue.js';
import {Fall,LENGTH} from './fall.js';
import {Dive,Litter,DIVE} from './dive.js';
import {buildNav,blocked,rng} from './map.js';
import {mv,rx,ry,rz,mul} from './mesh.js';
import {near} from './kit.js';
import {createAudio} from './audio.js';
const $=s=>document.querySelector(s),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(k,dt)=>1-Math.exp(-k*dt),KEY='backrooms-for-survival-settings-v1',SEEN='backrooms-for-survival-prologue-v1';
const opt={quality:window.arcadeSettings?.profile==='chromebook'?'low':'high',auto:true,sens:1,fov:74,bob:!matchMedia('(prefers-reduced-motion: reduce)').matches,tape:false,vol:.7,voice:true,fps:false,...(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return{};}})()};
if(!PRESETS[opt.quality])opt.quality='high';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(opt));}catch{}};
const canvas=$('#view'),audio=createAudio(),touch=matchMedia('(pointer:coarse)').matches;
let R,map,nav,G,part='level',plunge=null,parts={},mode='menu',time=0,last=0,started=false,target=null,here=null,menuYaw=0;
const P={x:0,z:0,y:0,vy:0,yaw:0,pitch:0,vx:0,vz:0,h:1.66,ph:0,amp:0,roll:0,dip:0,stepSide:0,torch:false,tp:0,lagX:0,lagY:0,run:0,press:0,wake:0,reach:0};
const keys={},stick={x:0,y:0,run:false};
const flick=new Float32Array(64),power={v:1};
const pan=(x,z)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz)||1;return cl((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/d,-1,1)*.8;};
const shake=()=>opt.bob?1:.25;

// ---------- lights ----------
// Tubes fail in bursts, like a real ballast: steady, then a stutter, then sometimes dark.
const tubes=[];
function lights(dt){
 let want=G.power;if(G.phase==='silence')want=G.t<.5?(Math.random()<.5?.7:.05):0;if(G.phase==='retry')want=0;
 power.v=lerp(power.v,want,damp(G.phase==='chase'?7:G.phase==='silence'?30:2.2,dt));
 map.src.forEach((s,i)=>{const t=tubes[i]??={v:1,to:1,next:Math.random()*3,left:0};t.next-=dt;
  if(t.next<0){if(t.left>0){t.left--;t.to=t.to>.5?Math.random()*.25:.7+Math.random()*.4;t.next=.03+Math.random()*.09;if(t.to>.5&&mode==='play'&&s.k==='tube'&&power.v>.2){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<9)audio.zap(1-d/9,pan(s.x,s.z));}}else{const dark=Math.random()<.22;t.to=dark?.03:1;t.next=dark?.4+Math.random()*1.6:.8+Math.random()*4.5;t.left=2+Math.random()*9|0;}}
  t.v=lerp(t.v,t.to,damp(38,dt));let c;
  if(s.k==='none')c=[0,0,0];
  else if(s.k==='sw'){const on=G.lit?.has(s.i);t.g=lerp(t.g??0,on?1:0,damp(on?3:9,dt));const f=s.fire?.86+.14*Math.sin(time*11+i*2)*Math.sin(time*7.3+i):1;c=s.c.map(v=>v*t.g*f);if(s.prop)s.prop.v=on?100:0;}
  else if(map.wild){const k=t.v*power.v;c=map.wild.lcol.map(v=>v*k);}
  else if(s.k==='lantern'){t.g=lerp(t.g??1,G.out?.has(map.lanterns.findIndex(q=>q[0]===s.x&&q[1]===s.z))?0:1,damp(6,dt));const k=t.g*(.96+.04*Math.sin(time*7+i*2));c=[1.0*k,.80*k,.50*k];}
  else if(s.moth){const m=G.moth||[14.5,62],on=Math.abs(m[1]-s.moth[1])<1;t.g=lerp(t.g??0,on?1:.02,damp(9,dt));c=[t.g,t.g*.8,t.g*.55];}
  else if(s.k==='tv'){const k=.62+.38*Math.random();c=[.95*k,1.3*k,1.85*k];}
  else{let k;if(s.k==='lamp'){t.l=lerp(t.l??0,G.lampOn()?1.25:.015,damp(45,dt));k=t.l;}else{k=t.v*power.v;if(G.phase==='chase')k*=G.dist([G.exit.x+G.exit.n[0]*RUNUP,G.exit.z+G.exit.n[1]*RUNUP],s.x,s.z)<G.front?1:0;}c=[k,k*(.90+.07*Math.min(k,1)),k*(.70+.17*Math.min(k,1))];}
  flick.set(c,(i+1)*4);});}
function brightness(){const[a,b,z]=R.light(P.x,P.z);return a*power.v+(z?b*(flick[z*4]+flick[z*4+1])*.5:0);}

// ---------- player ----------
const wading=()=>P.y<=0&&map.pool?.[Math.floor(P.z*4)*(map.N||384)+Math.floor(P.x*4)]===2;
const isWet=()=>wading()||map.wet.some(([x,z,r])=>Math.hypot(x-P.x,z-P.z)<r*.45);
function player(dt){
 P.wake=Math.max(0,P.wake-dt/(P.lie?6.5:2.2));if(!P.wake)P.lie=0;const free=P.wake<.25&&G.phase!=='retry',slow=G.phase==='slip'?1-G.sink*.85:1;
 let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick.y;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}if(!free)mx=mz=0;
 const ix=cl(mx,-1,1),iz=cl(mz,-1,1),tap=P.tapped;P.tapped=false;if(G.mini||G.drive||G.still)mx=mz=0;const crouch=!!(keys.KeyC||keys.ControlLeft||G.duck),run=(keys.ShiftLeft||keys.ShiftRight||stick.run)&&mz<-.3&&!crouch,sp=(run?SPRINT:crouch?1.25:2.35)*slow*(wading()?.82:1)*(G.slick&&P.y<=0?1.35:1)*(P.y>0&&map.wild?.air?5.4/(run?SPRINT:crouch?1.25:2.35):1),s=Math.sin(P.yaw),c=Math.cos(P.yaw),tx=(mx*c+mz*s)*sp,tz=(-mx*s+mz*c)*sp,ice=G.slick&&P.y<=0,k=damp(P.y>0?map.wild?.air||2:ice?(l>.05?1.5:crouch?2.4:.35):l>.05?9:12,dt);
 P.vx=lerp(P.vx,tx,k);P.vz=lerp(P.vz,tz,k);P.run=lerp(P.run,run&&l>.1?1:0,damp(7,dt));
 const wish={x:P.x,z:P.z,vx:P.vx,vz:P.vz,yaw:P.yaw,torch:P.torch,pitch:P.pitch,ix,iz,tap,using:P.using,crouch,wade:wading(),y:P.y},n=Math.max(1,Math.ceil(Math.hypot(P.vx,P.vz)*dt/.1));
 for(let i=0;i<n;i++){const x=P.x+P.vx*dt/n,z=P.z+P.vz*dt/n;if(!blocked(map,x,P.z,P.y))P.x=x;else P.vx*=.2;if(!blocked(map,P.x,z,P.y))P.z=z;else P.vz*=.2;}
 if(P.y>0||P.vy>0){const W=map.wild,g=W?.grav&&!(W.sub&&G.finished&&!map.pool)?W.grav:13;P.vy-=g*dt;P.y+=P.vy*dt;if(W?.grav&&!W.sky){const top=2.8+.8*(map.hi?.[Math.floor(P.z*4)*map.N+Math.floor(P.x*4)]||0)-P.h-.22;if(P.y>top){P.y=Math.max(0,top);P.vy=Math.min(0,P.vy);}}if(P.y<=0){P.y=0;P.dip=Math.min(.16,-P.vy*.03);P.vy=0;audio.step(true,isWet());}}else if(keys.Space&&!crouch&&free&&!G.mini&&!G.drive&&G.phase!=='slip')P.vy=3.7;
 P.dip=lerp(P.dip,0,damp(9,dt));P.h=lerp(P.h,(crouch?1.02:G.sit?1.38:1.66)-(wading()?.34:0),damp(9,dt));const v=Math.hypot(P.vx,P.vz),g=P.y===0;P.amp=lerp(P.amp,g&&!ice?cl(v/2.35,0,1.35):0,damp(8,dt));
 if(g&&v>.25){P.ph+=v*dt*(P.run>.5?.54:.70);const q=Math.floor(P.ph*2);if(q!==P.stepSide){P.stepSide=q;audio.step(P.run>.5,isWet());}}
 P.roll=lerp(P.roll,-mx*.012,damp(6,dt));if(G.phase==='slip')P.y=-.95*G.sink;return wish;}
// In the dark level the flashlight only gives a flash, then has to charge.
const CHARGE=2.3;
function flash(){if(P.charge>0){audio.click();return;}P.charge=CHARGE;P.burst=1;P.press=1;G.S.flash=[P.x,P.z];audio.flash();}
function hand(dt){if(map.wild?.black){P.charge=Math.max(0,(P.charge||0)-dt);P.burst=(P.burst||0)*Math.exp(-dt*2.6);P.tp=P.burst>.02?P.burst*1.7:0;for(const k of['lagX','lagY','press'])P[k]=lerp(P[k],0,damp(10,dt));P.reach=lerp(P.reach,0,damp(6,dt));return;}P.lagX=lerp(P.lagX,0,damp(10,dt));P.lagY=lerp(P.lagY,0,damp(10,dt));P.sput=Math.max(0,(P.sput||0)-dt);const on=P.torch&&G.battery>0&&!P.sput;P.tp=lerp(P.tp,on?(G.battery<.12&&Math.random()<.12?.25:1):0,damp(on?24:30,dt));P.press=lerp(P.press,0,damp(14,dt));P.reach=lerp(P.reach,0,damp(6,dt));}
function toggleTorch(){if(map.wild?.black)return flash();if(part==='lab'&&!G.torch)return;P.press=1;audio.click();if(part==='lab'&&!G.lit){say('Dead. Without batteries it’s just a very confident tube.',2.4);return;}if(G.battery<=0){say('The flashlight is dead. Cabinets might have batteries. Office people hoard batteries, it’s a law of nature.',3);return;}P.torch=!P.torch;}
const model4=t=>new Float32Array([t[0],t[1],t[2],0,t[3],t[4],t[5],0,t[6],t[7],t[8],0,t[9],t[10],t[11],1]);
// The compass held up in the left hand; e raises it into view.
const lifted=(e,y=0,turn=0,x=0,tip=0)=>[mv(.015+x,-.42+.30*e+y,-.36*Math.max(1,1.15*innerHeight/innerWidth)),rx(Math.PI/2-.42+tip),ry(turn)].reduce(mul);
// Driving: the view hangs behind the car, and comes closer when a wall is in the way.
function chaseCam(){const d=G.drive;P.yaw+=Math.atan2(Math.sin(d.a+Math.PI-P.yaw),Math.cos(d.a+Math.PI-P.yaw))*.07;const f=[-Math.sin(P.yaw),-Math.cos(P.yaw)];let r=2.6;while(r<6.2&&map.at(Math.floor((d.x-f[0]*(r+.35))*4),Math.floor((d.z-f[1]*(r+.35))*4))!==1)r+=.1;P.back=lerp(P.back||r,r,r<(P.back||r)?.5:.08);const pos=[d.x-f[0]*P.back,1.75+.75*P.back/6.2,d.z-f[1]*P.back],pit=cl(P.pitch,-.5,.3)-.17,h=[Math.sin(d.a),Math.cos(d.a)];P.lagX=P.lagY=0;
 return{pos,view:m4.cam(pos,P.yaw,pit,(d.st||0)*cl(d.v/8,0,1)*.02+(opt.bob?G.tilt||0:0)),fwd:[f[0],0,f[1]],torch:{pos:[d.x+h[0]*2.2,.75,d.z+h[1]*2.2],dir:[h[0]*.99,-.06,h[1]*.99],kind:'torch',spin:0,model:null,power:d.quiet?0:22}};}
function camera(){
 if(G.drive)return chaseCam();
 const b=opt.bob?P.amp:0,a=P.ph*Math.PI*2,br=Math.sin(time*1.25)*.006,w=P.wake*P.wake*(3-2*P.wake),quake=G.phase==='chase'?.004*shake():0,cy=P.y+P.h-P.dip+br+Math.abs(Math.sin(a))*-.034*b*(1+P.run*.7)+.018*b-w*1.42,sx=Math.sin(a)*.020*b*(1+P.run*.8);
 const pos=[P.x+Math.cos(P.yaw)*sx,cy,P.z-Math.sin(P.yaw)*sx],view=m4.cam(pos,P.yaw,P.pitch-P.dip*.35+Math.sin(a*2)*.0022*b+w*(.7+.62*(P.lie||0))+(Math.random()-.5)*quake,P.roll+(opt.bob?G.tilt||0:0)+Math.sin(a)*.0035*b*(1+P.run)+w*.5+(Math.random()-.5)*quake);
 // The hand trails the view, swings with each step, tips down in a sprint and pushes forward to use things.
 const sw=Math.sin(a+.5)*b,sv=Math.abs(Math.sin(a+.5))*b;
 let t=[mv(.168*Math.min(1,innerWidth/innerHeight*.9)+sw*.011+P.lagX*.05-P.run*.02-P.reach*.05,-.148-sv*.012+br*.7-P.run*.045+P.lagY*.04-P.dip*.25-P.press*.004+P.reach*.03-w*.3,-.46+P.run*.03+Math.sin(time*.9)*.002-P.reach*.12),ry(.055+P.lagX*.55+sw*.022+P.run*.20),rx(.035+P.lagY*.5-sv*.02-P.run*.30-P.dip*.6+P.press*.02+Math.sin(time*1.1)*.004+P.reach*.15),rz(P.lagX*.35+sw*.03)].reduce(mul);
 const lift=part==='lab'&&P.show>0;if(lift){ // hold up the compass
  const up=cl(Math.min(P.show*2.2,(P.showT-P.show)*2.2),0,1),e=up*up*(3-2*up);t=lifted(e,-sv*.006+br+P.lagY*.04,P.lagX*.4,sw*.006+P.lagX*.05,P.lagY*.4);}
 const M=model4(t),q=m4.mul(view,M),z=[-q[8],-q[9],-q[10]],o=[q[12]+z[0]*.02,q[13]+z[1]*.02,q[14]+z[2]*.02];
 // Aim the beam where the player looks, with a little of the hand's sway.
 const f=[-view[8],-view[9],-view[10]],d=[0,1,2].map(i=>lerp(f[i],z[i],.35)),dl=Math.hypot(...d);
 return{pos,view,fwd:f,torch:{pos:o,dir:d.map(v=>v/dl),kind:lift?'compass':'torch',bare:lift&&P.stow>=0&&G.phase==='explore',spin:P.needle||0,model:(mode==='play'||mode==='cut'||(mode==='drop'&&lift)||(mode==='menu'&&started&&panel==='pause'))&&(part!=='lab'||G.torch||lift)?M:null,power:P.tp>.02&&!lift?P.tp*4.6*(.97+.03*Math.sin(time*31))*(.55+.45*Math.min(1,G.battery*4)):0}};}

// ---------- what the rules report back ----------
// Voice clips: voice/index.json maps a line to its length. A line without a clip just shows its text.
let clips={};const heard=new Map(),clip=id=>{if(!heard.has(id))heard.set(id,fetch('voice/'+id+'.mp3').then(r=>r.ok?r.arrayBuffer():null).catch(()=>null));return heard.get(id);};
fetch('voice/index.json').then(r=>r.json()).then(j=>{clips=j;if(Object.keys(j).length){const o=$('#voiceOpt');o.hidden=false;o.style.display='';}}).catch(()=>{});
async function preload(k){for(const l of LINES[k]||[]){const id=lineId(l);if(clips[id])await clip(id);}}
let lineN=0;async function speak(text){const n=++lineN,id=lineId(text),d=clips[id];if(!opt.voice||!d){audio.hush();return;}const b=await clip(id);if(b&&n===lineN)audio.speak(b.slice(0));}
let sayT=0;function say(text,hold){speak(text);const d=opt.voice&&clips[lineId(text)];if(d){hold=Math.max(hold,d+.4);if(G)G.lineT=Math.max(G.lineT||0,d+.6);}const e=$('#say');e.textContent=text;e.classList.add('on');sayT=hold;}
let stepT=0,mobT=0,heartT=0,popT=0,dripT=0,hudT=0,exitK=0,fade=0;
function events(){for(const e of G.drain()){const p=e.x!==undefined?pan(e.x,e.z):0;
 if(e.k==='say')say(e.text,e.hold);else if(e.k==='click')audio.click();else if(e.k==='clunk')audio.clunk();else if(e.k==='pickup')audio.pickup();else if(e.k==='drawer')audio.drawer(p);
 else if(e.k==='shock'){audio.shock();P.dip=.12;P.press=1;}else if(e.k==='breaker'){audio.breaker();P.dip=.08;}else if(e.k==='tick')audio.tick(p,e.left<3.5);
 else if(e.k==='lamp'){if(e.d<14)audio.tick(pan(...map.lamp),false),audio.zap((1-e.d/14)*.8,pan(...map.lamp));}
 else if(e.k==='dead')audio.click();else if(e.k==='chase'){R.distances(e.dist);exitK=0;audio.breaker();}
 else if(e.k==='push'){P.vx=e.n[0]*7;P.vz=e.n[1]*7;audio.zap(1,0);}
 else if(e.k==='compass'){audio.pickup();P.show=P.showT=5.5;P.stow=-1;P.needle=0;$('#card').classList.remove('on');}else if(e.k==='beep')audio.beep();else if(e.k==='lit'){audio.pickup();P.torch=true;P.press=1;audio.click();}else if(e.k==='ring')audio.ring(e.n);
 else if(e.k==='job'){if(e.n)audio.pickup();list();}else if(e.k==='step')list();else if(e.k==='slip'){audio.slip();P.show=P.showT=5.4;P.using=false;}
 else if(e.k==='grab'){audio.grab();P.dip=.07;}else if(e.k==='drop'){mode='drop';P.vy=-.6;P.show=P.showT/2;try{P.seen=localStorage.getItem(SEEN)==='1';localStorage.setItem(SEEN,'1');}catch{}ui();}
 else if(deepEvent(e,p));
 else if(e.k==='faint'){fade=1.6;const[x,z]=e.chase?G.from:G.check;P.x=x;P.z=z;P.vx=P.vz=0;P.wake=e.chase?.55:1;if(e.chase)say('The dark caught me. Okay. Same experiment, more speed.',3);}
 else if(e.k==='out'){won('level');mode='fall';P.torch=false;P.out=e.time;plunge=new Fall(Math.atan2(Math.sin(P.yaw-Math.atan2(G.exit.n[0],G.exit.n[1])),Math.cos(P.yaw-Math.atan2(G.exit.n[0],G.exit.n[1]))),P.pitch,!opt.bob,1+Math.floor(Math.random()*999)).step(1e-4);audio.out();audio.hum(0);audio.rumble(0);audio.source(0,0);audio.pop(1,0);ui();}}}
// What happens below Level 0.
function deepEvent(e,p){switch(e.k){
 case'unlock':scene=new Unlock({x:P.x,h:P.h,z:P.z,yaw:P.yaw,pitch:P.pitch},map,G.code,innerWidth/innerHeight);P.vx=P.vz=0;P.using=false;P.run=0;$('#say').classList.remove('on');sayT=0;$('#skipFall').hidden=false;mode='cut';ui();return 1;
 case'gate':audio.drawer(p);audio.clunk();return 1;case'area':audio.pickup();return 1;case'warn':({duller:()=>{audio.zap(1,p);audio.crack(p,.5);},hound:()=>audio.growl(p,.3),smiler:()=>audio.chatter(p,.35),clump:()=>audio.breath(p),tv:()=>audio.tune(p),keeper:()=>{audio.broom(p,.9);audio.thud(.4,p);},wraith:()=>audio.whisper(p),spider:()=>audio.skitter(p,.9),rat:()=>audio.rats(p,1),dummy:()=>{audio.thud(.7,p);audio.crack(p,.6);}})[e.mob]?.();return 1;
 case'blackout':audio.breaker();return 1;case'lights':audio.clunk();return 1;
 // The tree of levels.
 case'leave':audio.drawer(0);audio.clunk();if(replay){home('replay');return 1;}enter(e.to,part,e.way);return 1;case'null':audio.zap(1,0);walk({...map.end,kind:'null'},()=>roll('null'));return 1;
 case'won':won(e.level);audio.chime();setTimeout(()=>audio.clunk(),500);return 1;case'locked':audio.click();audio.squeak();return 1;case'opened':audio.clunk();return 1;
 case'train':audio.whoosh(0);audio.squeal(-.4);audio.thud(.6,0);return 1;case'puff':{const q=Math.hypot(e.x-P.x,e.z-P.z);if(q<40)audio.puff(p,cl(1-q/40,.05,1));return 1;}case'air':audio.air();return 1;
 case'flash':P.flash=1;P.reach=1;return 1;case'tune':audio.tune(p);return 1;case'hush':audio.whisper(p);return 1;case'breathe':audio.breath(p);return 1;case'splash':audio.splash(p);return 1;case'throw':P.reach=1;audio.whoosh(0);return 1;case'land':audio.thud(.35,p);audio.rustle();return 1;case'engine':audio.engineStart();return 1;case'crash':audio.thud(cl(e.hard/5,.3,1),0);audio.clunk();P.dip=.05;return 1;case'polo':audio.polo(p,cl(1.15-Math.hypot(e.x-P.x,e.z-P.z)/60,.12,1));return 1;case'sting':audio.sting();return 1;case'thud':audio.thud(.4,p);return 1;case'squeal':audio.squeal(p);return 1;case'spotted':audio.sting();return 1;case'phone':audio.phone(p,cl(1.25-e.d/60,.15,1));return 1;case'flame':audio.flame();return 1;case'swell':audio.swell();return 1;case'flush':audio.flush();return 1;case'alarm':audio.alarm();return 1;case'crackle':audio.crackle();return 1;case'creak':audio.creak();return 1;case'chime':audio.chime();return 1;case'stop':audio.stopMusic();return 1;case'play':audio.chime();return 1;case'note':audio.note(e.n);return 1;case'bell':audio.bell();return 1;case'box':audio.box(p,cl(1.12-Math.hypot(e.x-P.x,e.z-P.z)/42,.05,1),e.n);return 1;case'hedges':audio.rustle();return 1;case'chirp':audio.chirp(p,cl(1.2-Math.hypot(e.x-P.x,e.z-P.z)/70,.2,1));return 1;case'gone':return 1;case'lantern':audio.pop(.5,0);say('A lantern just died. Entropy always wins.',2);return 1;
 // Caught: it fills the view and screams, then everything goes black.
 case'hit':audio.scream(0,1,{duller:520,hound:260,smiler:760,clump:190,tv:900,keeper:640,wraith:560,spider:330,dummy:470}[e.mob]);audio.grab();P.dip=.12;P.using=false;P.show=0;return 1;case'released':audio.dread(0);audio.land();fade=1.5;P.wake=.5;return 1;
 case'sputter':P.sput=.45;audio.zap(.9,.2);audio.click();audio.crack(0,.9);return 1;case'seen':audio.sting();return 1;case'bark':audio.bark(p);return 1;case'flee':({duller:()=>{audio.scream(p,.45,610,.7);audio.crack(p,1);},hound:()=>audio.scream(p,.3,520,.3),smiler:()=>audio.chatter(p,.8),clump:()=>audio.slap(p,1),tv:()=>audio.tune(p),keeper:()=>audio.broom(p,1),spider:()=>audio.skitter(p,1),rat:()=>audio.rats(p,1),dummy:()=>audio.thud(.6,p)})[e.mob]?.();return 1;
 case'roar':audio.scream(p,.8,150,1.3);audio.slap(p,1);return 1;case'flutter':case'moths':audio.whisper(p);return 1;case'spark':audio.zap(.8,p);return 1;case'squeak':audio.squeak();return 1;
 case'down':won('store');if(replay){home('replay');return 1;}P.out=(P.out||0)+e.time;enter('works','store',{kind:'lift',x:P.x+Math.sin(P.yaw)*-.6,z:P.z-Math.cos(P.yaw)*.6,a:P.yaw});return 1;case'escaped':won('works');if(replay){home('replay');return 1;}P.out=(P.out||0)+e.time;audio.clunk();enter(route('elec',progress.been,Math.random)||anywhere('elec',progress.been,Math.random),'works',{...map.hatch,kind:'hatch'});return 1;}return 0;}
// The dock door: the view is moved for the player, then handed back at the open door.
let scene=null,veil=0,ride=null;
function cut(dt){const s=scene.step(dt),v=s.view;Object.assign(P,{x:v.x,z:v.z,h:v.h,yaw:v.yaw+(opt.bob?s.shake*Math.sin(time*47):0),pitch:v.pitch+(opt.bob?s.shake*Math.sin(time*61):0)});veil=s.veil||0;if(s.white!==undefined)$('#white').style.opacity=s.white;if(s.prop&&s.prop.t==='exitdoor')s.prop.v=s.open;if(s.dial)map.code.v=s.dial[0]+s.dial[1]*7+s.dial[2]*49;
 for(const e of s.drain()){if(e==='press'){P.reach=1;audio.click();}else if(e==='tick')audio.click();else if(e==='lock')audio.clunk();else if(e==='lift')G.unlock();else if(e==='stir')audio.growl(-.3,.16);}
 lift(dt);events();sound(dt);if(s.done){scene=null;if(s.next){s.next();return;}veil=0;P.h=1.66;mode='play';ui();}}
const lift=dt=>{for(const g of map.gates||[])g.prop.v=cl(g.prop.v+(g.open?55:g.t==='hedgegate'?-60:-400)*dt,0,100);};
// Going through a way out: into its mouth, along the ride while the next level loads, and out of the matching one.
async function travel(k,w){const kind=w.kind,K=KIND[kind];let open;const gate=new Promise(r=>open=r),calm=!opt.bob;R.prepare(K.ride);const load=ready(k,gate);load.catch(()=>{});
 if(!calm){$('#skipFall').hidden=false;audio.thud(.5,0);await new Promise(r=>{scene=new Through(w,{x:P.x,h:P.h,z:P.z,yaw:P.yaw,pitch:P.pitch});scene.next=r;P.vx=P.vz=0;P.using=false;P.run=0;mode='cut';ui();});}
 veil=1;mode='wait';ui();$('#black').style.opacity=1;open();if(calm)return load;let ok=false;const got=load.then(()=>ok=true);got.catch(()=>{});await Promise.race([got,new Promise(r=>setTimeout(r,700))]);
 await new Promise((res,rej)=>{ride=new Ride(kind);ride.next=res;got.then(()=>{if(ride)ride.hold=false;},e=>{ride=null;rej(e);});if(ok)ride.hold=false;audio.whoosh(0);if([3,7,12].includes(K.ride))audio.zap(1,0);if([2,8].includes(K.ride))audio.flush();mode='ride';ui();$('#black').style.opacity=0;});}
function riding(dt){const r=ride.step(dt);audio.hum(0);audio.rumble(.35*r.fade);audio.wind(r.wind);audio.source(0,0);if((popT-=dt)<0){popT=.45+Math.random()*.5;if([9,19,20].includes(r.k))audio.whoosh(Math.random()*1.6-.8);else if(r.k===3||r.k===12)audio.zap(.4,Math.random()*1.4-.7);else if(r.k===1||r.k===0)audio.thud(.3,0);}if(r.done){ride=null;mode='wait';$('#black').style.opacity=1;ui();audio.wind(0);r.next();}}
// The next level loads behind a black screen.
let moving=false;
async function ready(k,gate){if(parts[k]&&R.has(k)){await gate;return;}const m=await R.load(k,gate),n=buildNav(m);parts[k]={map:m,nav:n,G:new(k==='store'?Store:k==='works'?Works:Wild)(m,n)};if(m.wild)for(const s of m.src)if(s.k==='sw'){s.prop=m.props.find(p=>['beacon','brazier','floorlamp'].includes(p.t)&&p.x===s.x&&p.z===s.z);s.fire=s.prop&&s.prop.t!=='floorlamp';}R.use(part);}
// Through a door of the tree: from is the level behind it.
async function enter(k,from,w){if(moving)return;const go_=w&&started;if(!LEVELS[k]){if(go_){moving=true;for(const q in keys)keys[q]=false;try{await travel(k,w);}catch(e){console.error(e);moving=false;lost(k);return;}moving=false;}if(k==='level'){moving=true;mode='wait';audio.quiet();$('#black').style.opacity=1;ui();await new Promise(r=>setTimeout(r,60));begin('level',true);card('Level 0',info('level').name);moving=false;return;}return descend(k);}
 moving=true;for(const q in keys)keys[q]=false;if(go_)try{await travel(k,w);}catch(e){console.error(e);lost(k,from);moving=false;return;}mode='wait';P.using=false;audio.quiet();$('#black').style.opacity=1;$('#white').style.opacity=0;ui();await new Promise(r=>setTimeout(r,60));try{await ready(k);walkIn(k,from);}catch(e){console.error(e);lost(k,from);}moving=false;}
function walkIn(k,from){plunge=null;litter=null;scene=null;lineN++;audio.hush();go(k);const off=replay||k==='limit',s=off?G.come(from,false,null):G.come(from,progress.won.has(k)&&progress.been.has(k),progress.been.add(k)),L=LEVELS[k];G.walked=0;for(const g of map.gates)g.prop.v=g.open?100:0;Object.assign(P,{x:s.x,z:s.z,y:0,vy:0,vx:0,vz:0,show:0,showT:1,using:false,yaw:s.yaw,pitch:0,roll:0,h:1.66,wake:.25,lie:0,needle:0,amp:0,stow:2,charge:0,burst:0,sput:0,out:0});if(L.black)P.torch=false;
 power.v=1;exitK=0;started=true;target=null;shown=0;open_=0;swapped=false;unask();sayT=0;$('#say').classList.remove('on');$('#bat span').textContent=L.black?'Flash':'Battery';if(!off){progress.at=k;progress.from=from==='limit'?null:from;progress.seen.add(k);keep();}if(k==='limit'){back=from||back;const w=map.ways[0];w.go=back;w.sign.t='to_'+base(back);w.shut.off=true;}doorways(k);fade=1.3;card(k==='limit'?'Restricted':'Level '+L.n,k==='limit'?'No level number':L.name);resume();audio.arrive();veil=0;if(from&&opt.bob&&s.way.to===base(from)){fade=0;scene=new Through(s.way,{x:s.x,z:s.z,h:1.66,yaw:s.yaw,pitch:0},true);P.wake=0;$('#skipFall').hidden=false;mode='cut';ui();}}
const card=(a,b)=>{const t=$('#card');t.querySelector('b').textContent=a;t.querySelector('span').textContent=b;t.classList.remove('on');void t.offsetWidth;t.classList.add('on');};
let again=null;function lost(k,from){again=[k,from];ui('end');mode='menu';ui();$('#endText').textContent=`Level ${info(k).n} could not load. Check your connection and try again.`;document.exitPointerLock?.();}
async function descend(k){if(moving)return;moving=true;mode='wait';audio.quiet();$('#black').style.opacity=1;ui();try{await ready(k);begin(k,true);}catch(e){console.error(e);lost(k);}moving=false;}
// Down the shaft: fall.js flies the camera, this adds the sound and the light at the bottom.
function fall(dt){const f=plunge.step(dt),t=f.t;audio.wind(f.wind);if(f.whoosh)audio.whoosh(f.whoosh);if(t>2.8&&t<6.4&&(popT-=dt)<0){popT=.10+Math.random()*.2;audio.pop(.25+.5*cl((t-2.8)/2.4,0,1),Math.random()*1.4-.7);}
 $('#white').style.opacity=t<.3?.55*(1-t/.3):cl((t-LENGTH+.75)/.7,0,1);
 if(f.done){audio.wind(0);P.full=true;if(replay)home('replay');else descend('store');}}

// Through the laboratory floor. dive.js flies the camera down to the ceiling of Level 0; this adds the sound and the words.
const CUES=[[.05,()=>audio.whoosh(0)],[2.55,()=>{audio.seal();say('It closed. The floor closed over me. That is not a phase transition I know.',3.4);}],[4.0,()=>audio.pop(.5,-.4)],[4.35,()=>audio.pop(.7,.5)],[4.7,()=>audio.pop(.9,-.2)],[5.0,()=>audio.pop(1,.2)],[5.35,()=>audio.pop(.8,0)],
 [6.5,()=>audio.heart(.6)],[7.3,()=>{audio.heart(.75);say('The needle stopped. I don’t think I did.',1.4);}],[8.05,()=>audio.heart(.9)],[8.75,()=>{audio.rise();audio.zap(1,0);say('Something is humming. Down there. Roughly B flat.',2.8);}],[9.3,()=>audio.tick(-.3,false)],[9.6,()=>audio.tick(.3,false)],[9.85,()=>audio.tick(0,true)],[13.3,()=>audio.whoosh(0)]];
let litter=null;
function dive(dt){const f=plunge,was=f.t;f.step(dt);const t=f.t;P.needle=f.spin;audio.wind(f.wind);if(f.whoosh)audio.whoosh(f.whoosh);for(const[a,go]of CUES)if(was<a&&t>=a)go();if(sayT>0&&(sayT-=dt)<=0)$('#say').classList.remove('on');
 audio.hum(t<3.6?.2*(1-t/3.6):t<8.9?0:cl((t-8.9)/3,0,1)*1.1,t<8.9?.7:.75+.25*cl((t-8.9)/3,0,1));audio.rumble(t<5.6?.35:t<8.8?0:.7);audio.source(0,0);
 if(f.done){plunge=null;$('#say').classList.remove('on');sayT=0;go('level');G.reset();[P.x,P.z]=map.spawn;Object.assign(P,{torch:false,show:0,yaw:menuYaw,pitch:f.pitch,roll:0,y:2.73-P.h,vy:-5,stow:2});mode='drop';ui();}}
function skipFall(){if(mode==='ride'){ride?.skip();return;}if(mode==='film'){film?.skip();return;}if(mode==='cut'){scene?.skip();return;}if(mode==='dive'&&P.seen)plunge.t=DIVE;}
function drop(dt){P.vy-=9.8*dt;P.y+=P.vy*dt;P.pitch=lerp(P.pitch,part==='lab'?1.15:-.75,damp(4,dt));if(part==='lab')P.show=P.showT/2;else if(opt.bob)P.roll+=dt*.35;P.vx=P.vz=P.amp=0;audio.wind(cl(-P.vy/9,0,.8));
 if(part==='lab'&&P.y+P.h<.07){plunge=new Dive(P.yaw,P.pitch,menuYaw,!opt.bob,1+Math.floor(Math.random()*999)).step(1e-4);plunge.spin=P.needle||0;$('#skipFall').hidden=!P.seen;P.show=0;sayT=0;$('#say').classList.remove('on');mode='dive';ui();}
 else if(part==='level'&&P.y+P.h<.26){audio.wind(0);audio.land();fade=1.5;P.y=0;P.vy=0;P.wake=1;P.lie=1;P.pitch=0;P.roll=0;P.needle=0;litter=new Litter(P.x,P.z);mode='play';ui();arrive(true);}}
function arrive(fell){P.stow=2;point();G.talk(['...I fell through a floor. A solid, certified floor. I certified it.',...(fell?['Those papers are ours. They came down with me. So there should be a hole up there. There is no hole up there.']:[]),'This is not Halvard. Halvard has windows. And better taste in wallpaper.','The compass still works. Something in here is humming, and loudly. Sixty hertz and a lot of attitude.','Hypothesis one: the hum is what keeps the walls solid. So, kill the hum, walk through a wall. Totally normal sentence.']);}
function go(k){undoor();unask();part=k;({map,nav,G}=parts[k]);R.use(k);tubes.length=0;power.v=1;target=null;here=null;document.body.dataset.part=k;list();}
// The ways out of a level: shown once the task is done, or for a while after pressing Q.
let shown=0,exitsKey='',open_=0;
// The meter some tasks use (a fishing line, a flame, a noise) and the arcade screens.
const scr=$('#screen'),sg=scr.getContext('2d');
function extraHud(){const g=G.gauge,e=$('#gauge'),on=!!g&&mode==='play';e.hidden=!on;if(on){$('#gauge span').textContent=g.label;e.style.setProperty('--v',cl(g.v,0,1));e.style.setProperty('--lo',cl(g.lo,0,1));e.style.setProperty('--hi',cl(g.hi,0,1));e.style.setProperty('--q',g.part??0);$('#gauge u').hidden=g.part===undefined;e.classList.toggle('bad',g.v<g.lo||g.v>g.hi);}
 const m=G.mini&&mode==='play';$('#arcade').hidden=!m;document.body.classList.toggle('playing',!!m);if(m)G.mini.draw(sg);}
function exits(){const on=map.wild&&(G.finished||shown>0),l=on?map.ways.map((w,i)=>`${G.pick===i?'▸ ':'   '}${G.lead(w)}${!w.go?' (out of order)':G.way_(w.to)?'':' (locked)'}`):map.wild?G.notes||[]:[],key=l.join()+on;if(key===exitsKey)return;exitsKey=key;$('#jobs').classList.toggle('ways',l.length>0);$('#jobs').replaceChildren(...l.map((s,i)=>{const e=document.createElement('li');e.textContent=s;if(on&&G.pick===i)e.className='pick';return e;}),...(on?[Object.assign(document.createElement('li'),{textContent:touch?'Tap the compass to change where it points':'Q changes where the compass points',className:'hint'})]:[]));}
function turn(){if(!map.wild||mode!=='play')return;G.cycle();shown=9;hudT=0;swapped=true;if(asked)unask();audio.click();}
function list(){exitsKey='';const e=$('#jobs');e.classList.remove('ways');e.replaceChildren(...(part==='lab'&&G.compass?G.order.slice(0,G.job+1):[]).map((k,i)=>{const l=document.createElement('li');l.className=i<G.job?'ok':'';l.textContent=JOBS[k].name+(i===G.job?`  ${G.n}/3`:'');return l;}));}

// ---------- HUD ----------
// The compass leaves the hand and flies to its corner of the screen, where a label says what it is.
// P.stow: -1 still in the hand (or on the desk), 0 to 1 on its way, 2 in its corner.
const STOW=1.1;let from=null,tagT=0;
// The label over the compass. ask: it stays until the player has switched the compass once in this level.
let asked=false,swapped=false;
function prompt(){if(!map.wild||swapped||!G.ways_().length)return;asked=true;tagT=1e9;$('#tag').replaceChildren(...(touch?['Tap the compass to switch to another way out']:['Press ',Object.assign(document.createElement('kbd'),{textContent:'Q'}),' to switch to another way out']));const g=$('#gear');g.classList.remove('new');void g.offsetWidth;g.classList.add('new','ask');}
const unask=()=>{asked=false;tagT=0;$('#gear').classList.remove('new','ask');};
function point(){tagT=6;$('#tag').textContent='Your compass is here. Follow the red needle.';const g=$('#gear');g.classList.remove('new');void g.offsetWidth;g.classList.add('new');}
function stow(dt){const g=$('#gear'),m=$('#meter');
 if(part!=='lab')P.stow=2;else if(!G.compass)P.stow=-1;else if(P.stow<0&&P.show<=.9){P.stow=0;m.style.transform='';const r=m.getBoundingClientRect(),z=.36*Math.max(1,1.15*innerHeight/innerWidth),k=innerHeight/2/(z*Math.tan(.43));from=[innerWidth/2+.015*k-r.x-r.width/2,innerHeight/2+.12*k-r.y-r.height/2,.098*k/r.width];}
 const fly=P.stow>=0&&P.stow<1;if(fly){P.stow+=dt/STOW;if(P.stow>=1){P.stow=2;m.style.transform='';audio.click();point();}else{const e=P.stow*P.stow*(3-2*P.stow),u=1-e,s=1+(from[2]-1)*u;m.style.transform=`translate(${from[0]*u}px,${from[1]*u-Math.sin(e*Math.PI)*40}px) scale(${s})`;}}else if(m.style.transform)m.style.transform='';
 g.classList.toggle('fly',P.stow<1);if(deep())g.classList.add('has');else g.classList.toggle('has',P.stow>=0&&!(part==='lab'&&G.phase==='slip'&&P.show>0));
 if(tagT>0&&(tagT-=dt)<=0)g.classList.remove('new');}
function hud(dt,cam){
 if(sayT>0&&(sayT-=dt)<=0)$('#say').classList.remove('on');if(P.flash>0){P.flash=Math.max(0,P.flash-dt*3.4);$('#white').style.opacity=P.flash*.6;}fade=Math.max(0,fade-dt);$('#black').style.opacity=mode==='wait'?1:Math.max(cl(fade*1.4,0,1),mode==='cut'?veil:0,P.lie?Math.max(...[.70,.63].map(k=>cl(1.25-Math.abs(P.wake-k)*50,0,1))):0);
 here=mode==='play'&&P.wake<.3?G.aim(cam.pos,cam.fwd)||doorAim(cam.pos,cam.fwd):null;if(G.mini&&mode==='play'&&G.mini.k===1)here={name:'Drop the block'};extraHud();$('#use').hidden=!here;if(here&&$('#useText').textContent!==here.name)$('#useText').textContent=here.name;document.body.classList.toggle('can',!!here);
 P.show=Math.max(0,(P.show||0)-dt);stow(dt);if(here?.hold&&P.using&&mode==='play'){P.reach=.4;G.hold+=dt/here.hold.t;if(here.hold.k==='valve'){here.hold.o.v=Math.min(99,G.hold*99);if(Math.random()<dt*5)audio.squeak();}if(G.hold>=1){G.hold=0;P.using=false;here.act();here=null;}}else if(!here?.live&&(here?.hold||!P.using))if(part!=='level'&&G.kind!=='readings'&&G.hold){G.hold=Math.max(0,G.hold-dt*2);if(here?.hold?.o&&(!map.wild||here.hold.k==='valve'))here.hold.o.v=G.hold*99;}
 const hold=part==='level'?0:G.hold;$('#use').style.setProperty('--h',hold);$('#still').hidden=!(hold>0&&G.kind==='readings');$('#still').style.setProperty('--h',hold);
 const pair=map.sites.filter(s=>s.t>0)[0],clock=map.wild&&!G.finished&&G.clock>0;$('#timer').hidden=!pair&&!clock;if(pair)$('#timer').textContent=pair.t.toFixed(1);else if(clock)$('#timer').textContent=Math.ceil(G.clock);if(map.wild){shown=Math.max(0,shown-dt);exits();const n=G.ways_().length;if(n>open_)prompt();open_=n;}$('#swap').hidden=!map.wild||!open_;
 if((hudT-=dt)<0){hudT=.12;document.body.classList.toggle('lit',part!=='lab'||G.lit);target=G.target(P.x,P.z);$('#bat').style.setProperty('--p',map.wild?.black?1-(P.charge||0)/CHARGE:G.battery);$('#bat').classList.toggle('low',!map.wild?.black&&G.battery<.2);
  $('#goal').textContent=part!=='level'?G.goal:G.phase==='chase'?'Run through the thin wall':G.phase==='explore'?(G.done?`${G.left} breaker${G.left>1?'s':''} left`:'Follow the meter to the three breakers'):'Listen';
  document.querySelectorAll('#pips i').forEach((e,i)=>e.classList.toggle('off',i<G.done));
  if(target){target.d=G.dist(target.at,P.x,P.z);target.w=G.way(target.at,P.x,P.z);$('#mName').textContent=target.name;$('#mDist').textContent=Math.max(0,Math.round(target.d))+' m';}else{$('#mName').textContent=map.wild?G.idle||'No reading':'No hum';$('#mDist').textContent='';}}
 // The needle twitches like an old moving-coil meter and settles on the way to walk.
 const n=$('#needle');if(G.phase==='slip'){P.needle+=dt*(6+G.t*9);n.style.transform=`rotate(${P.needle}rad)`;n.style.opacity=1;$('#mName').textContent='No hum';$('#mDist').textContent='';}else if(target){const a=Math.atan2(target.w[0]-P.x,-(target.w[1]-P.z))+P.yaw;let d=a-(P.needle||0);d=Math.atan2(Math.sin(d),Math.cos(d));P.needle=(P.needle||0)+d*damp(7,dt);n.style.transform=`rotate(${P.needle+Math.sin(time*23)*.02}rad)`;n.style.opacity=1;}else if(part==='store'&&G.area===5){P.needle=(P.needle||0)+dt*(3+2*Math.sin(time*1.7));n.style.transform=`rotate(${P.needle}rad)`;n.style.opacity=1;$('#mName').textContent='Spinning';$('#mDist').textContent='';}else n.style.opacity=.15;}

// ---------- the endings ----------
// Their doors are put into a level as you walk in. replay: a beaten level from the menu, which leaves the save alone.
let doors=[],replay=false,back='elec',wanted=null,film=null,gx=0,gy=0,spotT=0,beatT=0,puffT=0;
const won=k=>{if(!replay){beat(k);keep();}};
function undoor(){if(map?.movers)map.movers=map.movers.filter(p=>!p.end);doors=[];}
function doorways(k){undoor();for(const kind of doorsFor(k,progress,Math.random)){const hid=kind==='panel',at=placeDoor(map,nav,kind,hid?near(map.ways[0],1.2):[P.x,P.z],hid?rng(9):Math.random);if(!at)continue;const p={t:DOOR[kind].t,x:at.x,z:at.z,a:at.a,s:.5,v:0,far:1,end:kind,mv:1};(map.movers??=[]).push(p);doors.push({kind,p});if(!hid)R.prepareEnd(kind==='exit'?'exit':'stairs');}if(k==='limit')R.prepareEnd('null');}
const NAMES={exit:'Open the exit door',deep:'Go to Level 922',panel:'Crawl in'};
function doorAim(e,f){if(G.phase!=='explore'||G.mini||G.drive||G.mob?.mode==='grab')return null;for(const d of doors){const p=d.p,q=[p.x-e[0],(d.kind==='panel'?.6:1.25)-e[1],p.z-e[2]],l=Math.hypot(...q);if(l<2.3&&(q[0]*f[0]+q[1]*f[1]+q[2]*f[2])/l>.78)return{name:NAMES[d.kind],act:()=>through(d)};}return null;}
function through(d){if(d.kind==='deep'){wanted=d.p;P.using=false;for(const k in keys)keys[k]=false;mode='menu';ui('sure');audio.quiet();document.exitPointerLock?.();return;}if(d.kind==='panel'){walk(d.p,()=>enter('limit',part));return;}if(!replay){progress.exit=true;keep();}walk(d.p,()=>roll('exit'));}
// The walk up to one of them and through.
function walk(p,next){G.mob=null;const s=new Enter(p,{x:P.x,h:P.h,z:P.z,yaw:P.yaw,pitch:P.pitch},p.end==='panel');if(p.t==='exitdoor'){if(s.flip)p.a+=Math.PI;s.prop=p;}s.next=next;scene=s;P.vx=P.vz=0;P.using=false;P.run=0;sayT=0;$('#say').classList.remove('on');$('#skipFall').hidden=false;audio.clunk();if(p.end==='panel')audio.creak();mode='cut';ui();}
function spot(dt){if((spotT-=dt)>0)return;spotT=.25;for(const d of doors){if(d.seen||sayT>0)continue;const x=d.p.x-P.x,z=d.p.z-P.z,l=Math.hypot(x,z);if(l>(d.kind==='panel'?7:15)||(-Math.sin(P.yaw)*x-Math.cos(P.yaw)*z)/l<.72)continue;let ok=true;for(let q=.3;q<l-.5&&ok;q+=.2)ok=map.at(Math.floor((P.x+x/l*q)*4),Math.floor((P.z+z/l*q)*4))!==1;if(!ok)continue;d.seen=true;say(HINTS[d.kind==='exit'&&progress.exit?'more':d.kind],5);if(d.kind==='panel')audio.creak();if(d.kind==='exit'&&!replay){progress.exit=true;keep();}}}
// The last scenes.
function roll(k){film=new Film(k,!opt.bob);gx=gy=0;veil=0;beatT=puffT=.5;sayT=0;$('#say').classList.remove('on');for(const q in keys)keys[q]=false;$('#skipFall').hidden=false;audio.hum(0);audio.rumble(0);audio.wind(0);audio.source(0,0);audio.dread(0);audio.skid(0);audio.engine(0,0);mode='film';ui();}
function filming(dt){const f=film,k=f.k;f.step(dt,cl((keys.KeyW||keys.ArrowUp?1:0)-stick.y,0,1),gx,gy);gx=gy=0;if(sayT>0&&(sayT-=dt)<=0)$('#say').classList.remove('on');
 for(const e of f.drain()){if(e.k==='say')say(e.text,e.hold);else if(e.k==='step')audio.step(false,false);else if(e.k==='rustle')audio.rustle();else if(e.k==='gone')audio.clunk();else if(e.k==='tear')audio.zap(.7,Math.random()*1.6-.8);}
 const out=f.done?cl(f.end/1.8,0,1):0;$('#white').style.opacity=k==='stairs'?Math.max(f.white,out):f.white;$('#black').style.opacity=k==='stairs'?f.black:Math.max(f.black,out);const on=1-out;
 if(k==='exit'){audio.wind(.16*on*(1-f.black));audio.ambience(dt,{birds:1});}else if(k==='null'){audio.rumble(.55*on);audio.hum(.22*on,.5+.5*Math.random());audio.dread(.10*on);}
 else if(on>.5){if((beatT-=dt)<0){beatT=f.v>.4?.82:1.05;audio.heart(.45);}if((puffT-=dt)<0){puffT=3.6;audio.breath(0);}}
 if(f.end>2.3)finale(k);}
const ends=()=>progress.ends.size;
function finale(k){const first=!ends();progress.ends.add(k);if(!replay)progress.at=progress.from=null;keep();audio.quiet();for(const n of['hum','rumble','wind'])audio[n](0);audio.dread(0);film=null;const e=$('#over');e.className=k;$('#overName').textContent=ENDS[k].name;$('#overText').textContent=ENDS[k].text;$('#overN').textContent=`Ending ${ends()} of ${KINDS.length} found`+(first?`. Level Replay is now on the main menu.`:'');mode='menu';ui('over');document.exitPointerLock?.();$('#over button').focus();}
// Back to the main menu, with Level 0 behind it.
function home(p='start'){scene=ride=film=plunge=litter=null;wanted=null;replay=false;veil=0;started=false;lineN++;audio.hush();audio.quiet();audio.engine(0,0);audio.skid(0);audio.dread(0);audio.wind(0);for(const k in keys)keys[k]=false;go('level');G.reset();[P.x,P.z]=map.spawn;Object.assign(P,{y:0,vy:0,vx:0,vz:0,h:1.66,yaw:menuYaw,pitch:0,roll:0,wake:0,lie:0,torch:false,tp:0,run:0,amp:0,show:0,showT:1,stow:2,dip:0,using:false});fade=0;sayT=0;$('#say').classList.remove('on');$('#white').style.opacity=$('#black').style.opacity=0;mode='menu';ui(p);document.exitPointerLock?.();}
function fresh(k){replay=false;newRun();keep();begin(k);}
function again_(k){replay=true;if(LEVELS[k])enter(k,null);else begin(k,true);}

// ---------- menus ----------
let panel='start';
const item=(text,small,act)=>{const b=document.createElement('button');b.className='mi';b.textContent=text;if(small)b.append(Object.assign(document.createElement('small'),{textContent:small}));b.onclick=act;return b;};
const up=()=>panel==='sure'?resume():ui(started?'pause':'start');
function menus(){if(mode!=='menu')return;const at=progress.at&&info(progress.at);$('#carry').hidden=!at;if(at)$('#carry small').textContent=`Level ${at.n}: ${at.name}`;$('#toReplay').hidden=!ends();$('#found').hidden=!ends();
 if(panel==='start'&&ends())$('#found ul').replaceChildren(...KINDS.map(k=>Object.assign(document.createElement('li'),{textContent:progress.ends.has(k)?ENDS[k].name:'Not found yet',className:progress.ends.has(k)?'':'no'})));
 if(panel==='new'){$('#newText').textContent=at?`This replaces your save at Level ${at.n}.`+(ends()?` Where do you want to start?`:''):`Where do you want to start?`;$('#newList').replaceChildren(...(ends()?[item('The Prologue','Halvard Institute, the morning before',()=>fresh('lab')),...['level','store','works'].map(k=>item('Level '+info(k).n,info(k).name,()=>fresh(k)))]:[item('Start over','',()=>fresh('lab'))]));}
 if(panel==='replay')$('#replayList').replaceChildren(...beaten().map(k=>item('Level '+info(k).n,info(k).name,()=>again_(k))));
 $('#skip').hidden=part!=='lab';$('#pauseNote').hidden=!replay;}
// Arrows move through a menu, Escape goes back.
function menuKey(e){const k=e.code;if(k==='Escape'){if(panel==='pause')resume();else if(!['start','end','over'].includes(panel))up();return;}const d=k==='ArrowDown'||k==='KeyS'?1:k==='ArrowUp'||k==='KeyW'?-1:0,l=d&&[...document.querySelectorAll('#'+panel+' button')].filter(b=>b.offsetParent);if(l?.length){e.preventDefault();const i=l.indexOf(document.activeElement);l[i<0?(d>0?0:l.length-1):(i+d+l.length)%l.length].focus();}}
function ui(p){if(p)panel=p;document.body.dataset.mode=mode;document.body.dataset.panel=mode==='menu'?panel:'';$('#stats').hidden=!opt.fps;menus();
 for(const e of document.querySelectorAll('[data-opt]')){const v=opt[e.dataset.opt];if(e.type==='checkbox')e.checked=v;else e.value=v;}for(const b of document.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',b.dataset.quality===opt.quality);}
function lock(){if(!touch)try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{}}
const deep=()=>part!=='lab'&&part!=='level';
const HELLO={store:['Level 1','The Storehouse'],works:['Level 2','The Works']};
function begin(k='lab',on=false){if(LEVELS[k]){enter(k,null);return;}$('#bat span').textContent='Battery';if(k!=='lab'&&!replay){progress.at=k;progress.from=null;progress.seen.add(k);progress.been.add(k);keep();}if((k==='store'||k==='works')&&!(parts[k]&&R.has(k))){descend(k);return;}if(!on){P.out=0;P.full=k==='lab'||k==='level';}if(k==='level')ready('store').catch(()=>{});if(k==='store')ready('works').catch(()=>{});plunge=null;litter=null;P.lie=0;veil=0;lineN++;audio.hush();preload(k);go(k);G.reset();P.stow=-1;tagT=0;$('#gear').classList.remove('new');list();[P.x,P.z]=map.spawn;Object.assign(P,{y:0,vy:0,vx:0,vz:0,show:0,showT:1,using:false,yaw:k==='lab'?.55:menuYaw,pitch:0,roll:0,h:1.66,torch:false,wake:k==='lab'?0:1,needle:0,amp:0});power.v=1;exitK=0;started=true;target=null;sayT=0;$('#say').classList.remove('on');$('#white').style.opacity=0;$('#black').style.opacity=0;if(HELLO[k]){P.stow=2;P.yaw=map.yaw;P.wake=.6;fade=1.2;}resume();$('#card b').textContent=HELLO[k]?.[0]||'Halvard Institute of Applied Physics';$('#card span').textContent=HELLO[k]?.[1]||'East wing, 17 October 1991, 10:20 in the morning';if(HELLO[k])G.talk(k==='store'?['Concrete. No carpet, no hum. Hypothesis one confirmed, and nobody around to be impressed.','The needle is pulling hard at something. Rotating, by the wobble. My money is on a generator.']:['Pipes. Heat. Everything down here is running, and nobody is running it. Perpetual motion, and I can’t even publish.']);if(k==='lab'||HELLO[k]){const t=$('#card');t.classList.remove('on');void t.offsetWidth;t.classList.add('on');}else arrive();doorways(k);}
function resume(){audio.start();audio.resume();audio.volume(opt.vol);mode='play';ui();canvas.focus();lock();}
function pause(){if(mode!=='play')return;audio.engine(0,0);P.using=false;mode='menu';for(const k in keys)keys[k]=false;stick.x=stick.y=0;ui('pause');song();audio.quiet();document.exitPointerLock?.();}
function use(){if(mode==='play'&&G.mini){P.tapped=true;return;}if(mode!=='play'||!here)return;if(here.live){P.using=true;return;}if(here.hold){P.using=true;return;}P.reach=1;here.act();here=null;}
addEventListener('keydown',e=>{if(e.target.matches?.('input,select'))return;const k=e.code;
 if(mode==='film')keys[k]=true;if(mode==='dive'||mode==='cut'||mode==='ride'||mode==='film'){if(k==='Space'){e.preventDefault();skipFall();}return;}if(mode!=='play'){if(mode==='menu')menuKey(e);return;}
 if(k==='Space'&&G.mini)P.tapped=true;if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;
 if(k==='KeyE')use();else if(k==='KeyQ')turn();else if(k==='KeyF')toggleTorch();else if(k==='KeyV'){opt.tape=!opt.tape;save();ui();}else if(k==='KeyP'||k==='Escape')pause();});
addEventListener('keyup',e=>{keys[e.code]=false;if(e.code==='KeyE')P.using=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio.quiet();}else if(mode!=='menu')audio.resume();});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='play'&&!touch)pause();});
const look=(dx,dy)=>{const s=.0021*opt.sens;P.yaw-=dx*s;P.pitch=cl(P.pitch-dy*s,-1.5,1.5);P.lagX=cl(P.lagX+dx*.0011,-.32,.32);P.lagY=cl(P.lagY+dy*.0011,-.26,.26);},glance=(dx,dy)=>{gx-=dx*.0021*opt.sens;gy-=dy*.0021*opt.sens;};
addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas){if(mode==='play')look(e.movementX,e.movementY);else if(mode==='film')glance(e.movementX,e.movementY);}});
let drag=null;canvas.addEventListener('pointerdown',e=>{if(mode!=='play')return;if(document.pointerLockElement===canvas){if(e.button===0)use();return;}lock();drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id&&document.pointerLockElement!==canvas&&mode==='play'){look((e.clientX-drag.x)*2.2,(e.clientY-drag.y)*2.2);drag.x=e.clientX;drag.y=e.clientY;}});for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{P.using=false;if(drag?.id===e.pointerId)drag=null;});
{const s=$('#stick');let id=null;const move=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));stick.x=x/l;stick.y=y/l;stick.run=Math.hypot(x,y)>.92;s.classList.toggle('run',stick.run);s.style.setProperty('--x',stick.x*34+'px');s.style.setProperty('--y',stick.y*34+'px');};
 s.addEventListener('pointerdown',e=>{id=e.pointerId;s.setPointerCapture(id);move(e);});s.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e);});const up=()=>{id=null;stick.x=stick.y=0;stick.run=false;s.classList.remove('run');s.style.setProperty('--x','0px');s.style.setProperty('--y','0px');};s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);}
$('#skipFall').onclick=skipFall;$('#tTorch').onclick=toggleTorch;$('#tPause').onclick=pause;$('#use').onpointerdown=e=>{e.preventDefault();e.stopPropagation();use();};
for(const b of document.querySelectorAll('[data-act]'))b.onclick=()=>({fresh:()=>ends()||progress.at?ui('new'):fresh('lab'),skip:()=>begin('level'),again:()=>begin(part),resume,back:up,home:()=>home(),carry:()=>{replay=false;enter(progress.at,progress.from);},retry:()=>enter(...again||[part]),replay:()=>ui('replay'),set:()=>ui('set'),how:()=>ui('how'),credits:()=>ui('credits'),climb:()=>{const d=wanted;resume();walk(d,()=>roll('stairs'));}})[b.dataset.act]();
$('#meter').onclick=turn;
function quality(k){opt.quality=k;R.dyn=1;R.apply(PRESETS[k]);save();ui();}
for(const b of document.querySelectorAll('[data-quality]'))b.onclick=()=>quality(b.dataset.quality);
for(const e of document.querySelectorAll('[data-opt]'))e.oninput=()=>{opt[e.dataset.opt]=e.type==='checkbox'?e.checked:+e.value;if(e.dataset.opt==='vol')audio.volume(opt.vol);if(e.dataset.opt==='voice'&&!opt.voice)audio.hush();if(e.dataset.opt==='auto'&&!opt.auto)R.dyn=1;save();ui();};

// ---------- frame ----------
const ft=[];let slow=0,fast=0,statT=0;
// Automatic resolution: drop quickly when frames run late, climb back slowly when there is room.
function autoRes(raw){if(!opt.auto||document.hidden)return;const t=1000/58,g=R.stats.gpu;if(raw>t*1.18&&(!R.hasTimer||!g||g>t*.7))slow+=raw;else slow=Math.max(0,slow-raw*2);if(raw<t*1.08&&(!g||g<t*.62))fast+=raw;else fast=0;if(slow>500){R.dyn-=.1;slow=fast=0;}else if(fast>4000&&R.dyn<1){R.dyn+=.05;fast=0;}}
function sound(dt){
 const D=G.drive?.quiet?null:G.drive;if(G.drive?.quiet)audio.skid(Math.abs(G.drive.v));else audio.skid(0);audio.engine(D?.35+Math.abs(D.v)/9:0,D?Math.abs(D.v):0);
 if(part==='lab'){audio.hum(G.phase==='slip'?0:.22,.8);audio.source(0,0);audio.rumble(G.phase==='slip'?.5:0);return;}
 if(deep()){const b=G.mob,A=map.wild?.snd;if(A){audio.hum(G.power<.1?0:A.hum,A.pitch);audio.rumble(A.rumble+(G.S.high||0)*.8+(G.S.warn?.35:0));audio.wind((A.wind||0)*(.75+.35*Math.sin(time*.37)*Math.sin(time*.23)));audio.ambience(dt,A,G.music!==false);}else{audio.hum(G.power<.1?0:part==='works'?.16:.10,part==='works'?.42:.55);audio.rumble(part==='works'?(G.here.n==='run'?.9:.4):.12);audio.wind(0);}audio.source(0,0);const md=b?Math.hypot(b.x-P.x,b.z-P.z):99,mp=b?pan(b.x,b.z):0,on=b&&b.mode!=='flee',nearby=on?cl(1-md/16,0,1):0;audio.dread(on?(b.mode==='wait'?.10:.07)+nearby*.5:0);
  if(on&&b.mode!=='grab'&&(mobT-=dt)<0){const g=cl(1.15-md/17,0,1);mobT=b.k==='hound'?1.1:b.k==='clump'?2.6:1.5+Math.random()*1.4;if(g>0)({duller:()=>b.still||audio.crack(mp,g*.8),hound:()=>b.watch?audio.growl(mp,g*.45):audio.pant(mp,g),smiler:()=>audio.chatter(mp,g*.8),clump:()=>b.mode==='wait'?audio.breath(mp):audio.slap(mp,g),tv:()=>b.on&&audio.zap(g,mp),keeper:()=>audio.broom(mp,g),wraith:()=>audio.whisper(mp),spider:()=>audio.skitter(mp,g),rat:()=>audio.rats(mp,g),dummy:()=>{if(!b.still){audio.thud(g*.6,mp);audio.crack(mp,g*.4);}}})[b.k]?.();}
  if((heartT-=dt)<0){heartT=b?.42+Math.min(.55,md*.04):1.6;if(b&&b.mode!=='warn'&&b.mode!=='flee')audio.heart(.7);else if(G.lost>.3)audio.heart(.5);}if(b&&(stepT-=(b.speed||0)*dt)<0&&b.speed){stepT=b.k==='hound'?1.1:1.5;const d=Math.hypot(b.x-P.x,b.z-P.z);if(d<18)audio.thud((1-d/18)**2,pan(b.x,b.z));}
  if((dripT-=dt)<0){dripT=3.1;for(const w of map.wet){const q=Math.hypot(w[0]-P.x,w[1]-P.z);if(q<9)audio.drip(1-q/9,pan(w[0],w[1]));}}return;}
 const chase=G.phase==='chase',quiet=G.phase==='silence'||G.phase==='retry';audio.hum(quiet?0:chase?.25:[.95,.6,.32,0][G.done],[1,.86,.70,.6][G.done]);audio.rumble(chase?.9:0);
 const d=target?target.d:99;audio.source(!quiet&&!chase&&target&&d<16?(1-d/16)**2*.10:0,target?pan(...target.at):0);
 if((dripT-=dt)<0){dripT=2.6;for(const w of map.wet){const q=Math.hypot(w[0]-P.x,w[1]-P.z);if(q<9)audio.drip(1-q/9,pan(w[0],w[1]));}}
 if(G.lost>.3&&(heartT-=dt)<0){heartT=1.2-G.lost*.65;audio.heart(G.lost);}
 if(chase&&G.t>1.2&&(popT-=dt)<0){popT=.12+Math.random()*.3;const gap=cl(G.front-(G.pd||0),0,30);audio.pop(.15+.85*(1-gap/30)**2,Math.random()*1.4-.7);}}
// The arcade's Music Player keeps playing in here, and the Backrooms can reach it: the song dies when something is after you, when the lights
// go in Level 0 and in the last scenes. Where you must freeze when the music stops, your song is the music.
// The pause menu always gives it back.
const AFTER=new Set(['warn','hunt','stalk','seek','swarm','grab']);let songOff=false,songT=0,songSaid=false;
function song(){
 const on=mode==='play',b=on&&deep()?G.mob:null,after=b&&AFTER.has(b.mode),still=on&&deep()&&G.music===false&&!G.finished;
 const off=!!(after||still||mode==='film'||mode==='fall'||on&&(part==='level'&&['silence','chase','retry'].includes(G.phase)||part==='lab'&&G.phase==='slip'));
 if(off){songT=performance.now()+(still&&!after?0:1600);if(!songOff){songOff=true;window.arcadeCutSong?.(true);if(after&&!songSaid&&window.arcadeMusicQuiet){songSaid=true;G.say('My song just stopped. I didn’t touch it. So something else in here has a pause button.',4);}}}
 else if(songOff&&(performance.now()>=songT||mode==='menu')){songOff=false;window.arcadeCutSong?.(false);}}
// Walkways and collisions move the player without turning into a step.
function shove([a,b],dt){const n=Math.ceil(Math.hypot(a,b)*dt/.1);for(let i=0;i<n;i++){const x=P.x+a*dt/n,z=P.z+b*dt/n;if(!blocked(map,x,P.z,P.y))P.x=x;if(!blocked(map,P.x,z,P.y))P.z=z;}}
function tick(dt){time+=dt;lights(dt);
 if(mode==='play'){const held=G.mob?.mode==='grab'?[P.x,P.z]:null,w=player(dt),was=G.phase;if(held)grabbed(held,w,dt);G.update(dt,w,G.phase==='explore'?brightness():1);if(G.jump){[P.x,P.z,P.yaw]=G.jump;G.jump=null;P.vx=P.vz=0;P.y=P.vy=0;fade=1.15;}if(w.push)shove(w.push,dt);if(w.at&&(G.drive||G.ride)){[P.x,P.z]=w.at;if(G.drive)P.y=0;P.vx=P.vz=0;}if(w.warp){P.x+=w.warp[0];P.z+=w.warp[1];}if(w.turn)P.yaw+=w.turn;if(w.leap&&P.y<=0){P.vy=w.leap===true?3.7:w.leap;P.y=.01;}if(w.kick){P.x=w.kick;P.vx=P.vz=0;P.dip=.14;}if(w.move){[P.x,P.z]=w.move;P.vx=P.vz=0;P.dip=.14;}if(map.wild&&G.music!==false)G.walked+=dt;if(map.gates)lift(dt);if(G.phase==='chase')exitK=Math.min(1,exitK+dt*.6);events();if(was!=='chase'&&G.phase==='chase')target=null;if(mode==='play')spot(dt);sound(dt);}
 else if(mode==='fall')fall(dt);else if(mode==='dive')dive(dt);else if(mode==='cut')cut(dt);else if(mode==='ride')riding(dt);else if(mode==='film')filming(dt);else if(mode==='drop')drop(dt);if(litter&&mode==='play'&&(litter.step(dt),Math.hypot(P.x-litter.x,P.z-litter.z)>16))litter=null;
 hand(dt);if(mode==='menu'&&!started){P.yaw=menuYaw+Math.sin(time*.11)*.28;P.pitch=-.02+Math.sin(time*.17)*.02;}}
// While something has hold of you, you cannot move or look away from it.
function grabbed([x,z],w,dt){P.torch=true;P.tp=1;P.x=x;P.z=z;P.vx=P.vz=0;w.x=x;w.z=z;w.vx=w.vz=0;const b=G.mob,a=Math.atan2(-(b.x-x),-(b.z-z)),k=damp(16,dt);P.yaw+=Math.atan2(Math.sin(a-P.yaw),Math.cos(a-P.yaw))*k;P.pitch=lerp(P.pitch,.02,k);P.roll=Math.sin(b.t*37)*.02*shake();}
// How each one holds you: distance from your eyes, and the height of its face.
const HOLD={tv:[.72,1.76],keeper:[.72,1.72],wraith:[.95,1.52],spider:[1.0,1.02],dummy:[.62,1.62],rat:[.9,.2],duller:[.92,2.36],hound:[1.0,1.02],smiler:[.62,2.18],clump:[1.0,.74]};
const turnTo=(b,a,k)=>{b.face??=a;return b.face+=Math.atan2(Math.sin(a-b.face),Math.cos(a-b.face))*k;};
// Creatures on screen: the one that is out, plus the moths in their gallery.
let gaitP=0,gaitT=0;
function figures(l){for(const f of G.extra)l.push({t:time,w:0,x:0,ph:0,scale:1,tint:[1,1,1,.2],...f,at:[f.x,f.y||0,f.z]});}
function folk(l){const S_=G.music===false;for(const c of crowd(G)){const f=c.f;let dx=c.x-P.x,dz=c.z-P.z,d=Math.hypot(dx,dz);if(d>52)continue;if(d<.95){c.x+=dx/(d||1)*(.95-d);c.z+=dz/(d||1)*(.95-d);}
  // They keep walking, but their heads follow you when you are near. When the music stops, all of them turn.
  const to=Math.atan2(-dx,-dz),near=S_||d<5?1:0;f.look=lerp(f.look||0,near,.06);f.turn=lerp(f.turn||0,S_?1:0,.05);f.w=lerp(f.w??1,S_?0:1,.12);const off=Math.atan2(Math.sin(to-c.yaw),Math.cos(to-c.yaw)),yaw=c.yaw+off*f.turn,head=cl(off*(1-f.turn),-1.15,1.15)*f.look;
  l.push({k:'faceling',pose:f.skate?'skater':'faceling',t:time+f.s*20,w:f.w,x:head,ph:G.walked*f.v/(f.skate?2.6:1.45)+f.s*5,at:[c.x,0,c.z],yaw,scale:.97+.08*((f.s*7)%1),tint:[1,1,1,.2]});}}
function mobs(){const l=[],b=G.mob,t=time;if(map.folk?.length)folk(l);if(G.extra?.length)figures(l);if(b?.k==='rat'){const bite=b.mode==='grab';if(bite)P.pitch=-.75*cl((b.t||0)/.22,0,1);for(let i=0;i<9;i++){const a=i*2.4,r=.25+.16*i,j=Math.sin(t*3+i*2)*.12;l.push({k:'rat',t:t+i,w:b.speed>.1?1:0,ph:t*1.9+i*.37,at:bite?[P.x-Math.sin(P.yaw)*(.85+.10*i)+Math.cos(a)*.45+j,(i%3)*.10*(.5+.5*Math.sin(t*13+i)),P.z-Math.cos(P.yaw)*(.85+.10*i)+Math.sin(a)*.35-j]:[b.x+Math.cos(a)*r+j,0,b.z+Math.sin(a)*r-j],yaw:b.yaw+Math.sin(t*2.1+i)*.4+(b.speed>.1?0:i),scale:1.25+.05*(i%4),tint:[1,.8,.5,1.6]});}return l;}gaitP+=b?(b.speed||0)*Math.max(0,t-gaitT)/({hound:1.35,clump:2.2}[b.k]||1.5):0;gaitT=t;
 if(b){const dt=Math.min(.1,Math.max(0,t-(b.drawn??t))),d=Math.hypot(b.x-P.x,b.z-P.z),flee=b.mode==='flee',grab=b.mode==='grab',ease=(k,to,r)=>b[k]=lerp(b[k]??to,to,damp(r,dt));b.drawn=t;
  b.pt=(b.pt??t)+(b.still?0:dt); // caught in the light, it stops dead in whatever pose it was in
  const face=b.still||b.watch||grab||b.k==='smiler'&&!flee?Math.atan2(P.x-b.x,P.z-b.z):b.yaw,w=b.still?b.pw||0:ease('pw',b.speed>.1?1:0,9),x=b.still?b.px||0:ease('px',grab?1:b.k==='duller'&&b.mode==='hunt'&&d<5.5?.85:['keeper','wraith','dummy'].includes(b.k)&&b.mode==='hunt'&&d<4.5&&!b.still?.75:0,grab?14:4);
  const sc=ease('sc',b.k==='clump'?(b.mode==='wait'||b.mode==='warn'?.8:1.12):1,7),m={k:b.k,t:b.pt,w,x,ph:gaitP,at:[b.x,0,b.z],yaw:turnTo(b,face,b.still?0:damp(flee?10:7,dt)),scale:sc,tint:b.k==='tv'?[.8,1,1.2,b.on?(b.on<1?.8:2.4)*(.8+.4*Math.random()):.03]:b.k==='wraith'?[.34,.42,.46,P.burst>.05?.5:0]:b.k==='smiler'?[1,1,1,flee?Math.max(1.2,4.5-b.t*1.4):4.5*Math.min(1,b.age/1.5)]:[1,1,1,.6]};
  if(grab){const[r,h]=HOLD[b.k],s=shake(),l=r+Math.max(0,.6-b.t*5)+.10*Math.sin(b.t*9)*s;m.at=[P.x-Math.sin(P.yaw)*l+Math.sin(b.t*61)*.012*s,P.y+P.h-h*sc+Math.sin(b.t*53)*.014*s,P.z-Math.cos(P.yaw)*l];m.yaw=P.yaw;m.t=b.pt*2.2;m.hold=true;}
  l.push(m);}
 if(G.swarm)for(let i=0;i<7;i++){const a=t*(.7+i*.11)+i*2.4,r=.45+.13*i;l.push({k:'moth',t:t+i*.37,w:1,ph:0,at:[G.swarm.x+Math.cos(a)*r,1.75+.28*Math.sin(t*1.3+i*1.9),G.swarm.z+Math.sin(a)*r],yaw:-a,scale:.42,tint:[1,.7,.3,.8]});}return l;}
function draw(dt){
 if(mode==='ride'||mode==='wait'&&veil===1&&ride){R.render({cam:[0,1.6,0],view:m4.cam([0,1.6,0],0,0,0),fov:opt.fov*Math.PI/180,time,flick,power:1,torch:{pos:[0,0,0],dir:[0,-1,0],power:0,model:null},exposure:1.7,tape:opt.tape,fear:0,ride});return;}
 if(mode==='dive'){const f=plunge,view=m4.cam(f.pos,f.yaw,f.pitch,f.roll);let M=null;if(f.hand>0){const t=lifted(f.hand,Math.sin(f.t*2.1)*.008,.05*Math.sin(f.t*1.3));M=model4(t);}
  R.render({cam:f.pos,view,fov:opt.fov*Math.PI/180*(.82+.15*f.wind),time,flick,power:1,torch:{pos:[0,0,0],dir:[0,-1,0],power:0,kind:'compass',spin:P.needle,model:M},exposure:1.6,tape:opt.tape,fear:0,fall:f,dive:true});return;}
 if(mode==='fall'){const f=plunge;R.render({cam:f.pos,view:m4.cam(f.pos,f.yaw,f.pitch,f.roll),fov:opt.fov*Math.PI/180*(.82+.16*f.wind),time,flick,power:1,torch:{pos:[0,0,0],dir:[0,-1,0],power:0,model:null},exposure:1.75,tape:opt.tape,fear:0,fall:f});return;}
 if(mode==='film'){const v=film.view;R.render({cam:v.pos,view:m4.cam(v.pos,v.yaw,v.pitch,v.roll),fov:opt.fov*Math.PI/180*.82,time,flick,power:1,torch:{pos:[0,0,0],dir:[0,-1,0],power:0,model:null},exposure:1,tape:opt.tape,fear:0,end:film});return;}
 const c=camera();hud(dt,c);if(G.mob?.mode==='grab'&&G.mob.k!=='rat')c.torch={...c.torch,pos:[c.pos[0]-Math.cos(P.yaw)*.16,c.pos[1]-.34,c.pos[2]+Math.sin(P.yaw)*.16],dir:[-Math.sin(P.yaw)*.95,.312,-Math.cos(P.yaw)*.95],power:c.torch.power*.55};const chase=G.phase==='chase',low=cl((Math.max(G.lost,G.sleepy||0)-.4)/.6,0,1);
 R.render({cam:c.pos,view:c.view,fov:opt.fov*Math.PI/180*.82+P.run*(chase?.12:.06),time,flick,power:power.v,torch:c.torch,mobs:deep()?mobs():null,high:G.S?.high,exposure:map.wild?map.wild.exp:part==='lab'?1.25:deep()?2.7:1.75,tape:opt.tape,fear:mode==='play'?low*(.85+.15*Math.sin(time*5)):0,chase,front:G.front,exit:G.exit?.floor?G.exit:chase&&G.exit?{x:G.exit.x,z:G.exit.z,n:G.exit.n,k:exitK}:null,loose:litter?.items?.length&&part==='level'?litter.items:null});}
function frame(now){requestAnimationFrame(frame);const raw=now-last;last=now;if(raw<=0||raw>1000)return;const dt=Math.min(raw/1000,.05);song();
 if(mode==='menu'&&(panel==='end'||panel==='over'))return;if(mode!=='menu'||!started)tick(dt);draw(mode==='menu'&&panel==='pause'?0:dt);
 ft.push(raw);if(ft.length>90)ft.shift();autoRes(raw);statT+=raw;if(statT>250&&opt.fps){statT=0;$('#stats').textContent=Math.round(1000/(ft.reduce((s,v)=>s+v,0)/ft.length))+' FPS';}}
(async()=>{try{
 R=await createRenderer(canvas,async(t,p)=>{$('#loadText').textContent=t;$('#load').style.setProperty('--p',p*100+'%');await new Promise(r=>setTimeout(r));});
 for(const[k,C]of[['lab',Prologue],['level',Game]]){const a=R.maps[k],b=buildNav(a);parts[k]={map:a,nav:b,G:new C(a,b)};}({map,nav,G}=parts.level);document.body.dataset.part='level';R.apply(PRESETS[opt.quality]);[P.x,P.z]=map.spawn;
 let best=0;for(let a=0;a<6.28;a+=.1){let s=0;for(let k=-3;k<=3;k++){let d=0;while(d<34&&map.at(Math.floor((P.x-Math.sin(a+k*.13)*d)*4),Math.floor((P.z-Math.cos(a+k*.13)*d)*4))!==1)d+=.25;s+=Math.min(d,26);}s+=6*Math.cos(a+.46);if(s>best){best=s;P.yaw=menuYaw=a;}}
 lights(.01);window.__survival={R,P,get G(){return G;},get map(){return map;},get nav(){return nav;},get part(){return part;},get plunge(){return plunge;},set plunge(v){plunge=v;},go,enter,progress,events,opt,keys,audio,tick,draw,begin,quality,use,get here(){return here;},home,roll,doorways,fresh,get doors(){return doors;},get film(){return film;},set replay(v){replay=v;},get scene(){return scene;},get ride(){return ride;},set ride(v){ride=v;},set mode(v){mode=v;ui();},get mode(){return mode;},step(n=1,dt=1/60){for(let i=0;i<n;i++){tick(dt);hud(dt,camera());}draw(0);}};
 document.body.classList.add('ready');ui('start');requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame);});
}catch(e){console.error(e);$('#loadText').textContent=e.message;document.body.classList.add('failed');}})();
