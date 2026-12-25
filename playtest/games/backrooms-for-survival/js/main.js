// Backrooms: For Survival. Player, camera, lights, HUD and menus; the rules live in game.js.
import {createRenderer,PRESETS,m4} from './render.js';
import {Game,SPRINT,RUNUP} from './game.js';
import {buildNav,blocked} from './map.js';
import {mv,rx,ry,rz,mul} from './mesh.js';
import {createAudio} from './audio.js';
const $=s=>document.querySelector(s),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(k,dt)=>1-Math.exp(-k*dt),KEY='backrooms-for-survival-settings-v1',BEST='backrooms-for-survival-best-v1';
const opt={quality:'high',auto:true,sens:1,fov:74,bob:!matchMedia('(prefers-reduced-motion: reduce)').matches,tape:false,vol:.7,fps:false,...(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return{};}})()};
if(!PRESETS[opt.quality])opt.quality='high';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(opt));}catch{}};
const canvas=$('#view'),audio=createAudio(),touch=matchMedia('(pointer:coarse)').matches;
let R,map,nav,G,mode='menu',time=0,last=0,started=false,target=null,here=null,menuYaw=0;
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
  if(s.k==='tv'){const k=.62+.38*Math.random();c=[.95*k,1.3*k,1.85*k];}
  else{let k;if(s.k==='lamp'){t.l=lerp(t.l??0,G.lampOn()?1.25:.015,damp(45,dt));k=t.l;}else{k=t.v*power.v;if(G.phase==='chase'||mode==='fall')k*=G.dist([G.exit.x+G.exit.n[0]*RUNUP,G.exit.z+G.exit.n[1]*RUNUP],s.x,s.z)<G.front?1:0;}c=[k,k*(.90+.07*Math.min(k,1)),k*(.70+.17*Math.min(k,1))];}
  flick.set(c,(i+1)*4);});}
function brightness(){const[a,b,z]=R.light(P.x,P.z);return a*power.v+(z?b*(flick[z*4]+flick[z*4+1])*.5:0);}

// ---------- player ----------
const isWet=()=>map.wet.some(([x,z,r])=>Math.hypot(x-P.x,z-P.z)<r*.45);
function player(dt){
 P.wake=Math.max(0,P.wake-dt/2.2);const free=P.wake<.25&&G.phase!=='retry';
 let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick.y;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}if(!free)mx=mz=0;
 const crouch=!!(keys.KeyC||keys.ControlLeft),run=(keys.ShiftLeft||keys.ShiftRight||stick.run)&&mz<-.3&&!crouch,sp=run?SPRINT:crouch?1.25:2.35,s=Math.sin(P.yaw),c=Math.cos(P.yaw),tx=(mx*c+mz*s)*sp,tz=(-mx*s+mz*c)*sp,k=damp(P.y>0?2:l>.05?9:12,dt);
 P.vx=lerp(P.vx,tx,k);P.vz=lerp(P.vz,tz,k);P.run=lerp(P.run,run&&l>.1?1:0,damp(7,dt));
 const wish={x:P.x,z:P.z,vx:P.vx,vz:P.vz,torch:P.torch},n=Math.max(1,Math.ceil(Math.hypot(P.vx,P.vz)*dt/.1));
 for(let i=0;i<n;i++){const x=P.x+P.vx*dt/n,z=P.z+P.vz*dt/n;if(!blocked(map,x,P.z,P.y))P.x=x;else P.vx*=.2;if(!blocked(map,P.x,z,P.y))P.z=z;else P.vz*=.2;}
 if(P.y>0||P.vy>0){P.vy-=13*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.dip=Math.min(.16,-P.vy*.03);P.vy=0;audio.step(true,isWet());}}else if(keys.Space&&!crouch&&free)P.vy=3.7;
 P.dip=lerp(P.dip,0,damp(9,dt));P.h=lerp(P.h,crouch?1.02:1.66,damp(9,dt));const v=Math.hypot(P.vx,P.vz),g=P.y===0;P.amp=lerp(P.amp,g?cl(v/2.35,0,1.35):0,damp(8,dt));
 if(g&&v>.25){P.ph+=v*dt*(P.run>.5?.54:.70);const q=Math.floor(P.ph*2);if(q!==P.stepSide){P.stepSide=q;audio.step(P.run>.5,isWet());}}
 P.roll=lerp(P.roll,-mx*.012,damp(6,dt));return wish;}
function hand(dt){P.lagX=lerp(P.lagX,0,damp(10,dt));P.lagY=lerp(P.lagY,0,damp(10,dt));const on=P.torch&&G.battery>0;P.tp=lerp(P.tp,on?(G.battery<.12&&Math.random()<.12?.25:1):0,damp(on?24:30,dt));P.press=lerp(P.press,0,damp(14,dt));P.reach=lerp(P.reach,0,damp(6,dt));}
function toggleTorch(){P.press=1;audio.click();if(G.battery<=0){say('The flashlight is dead. Cabinets might have batteries.',3);return;}P.torch=!P.torch;}
function camera(){
 const b=opt.bob?P.amp:0,a=P.ph*Math.PI*2,br=Math.sin(time*1.25)*.006,w=P.wake*P.wake*(3-2*P.wake),quake=G.phase==='chase'?.004*shake():0,cy=P.y+P.h-P.dip+br+Math.abs(Math.sin(a))*-.034*b*(1+P.run*.7)+.018*b-w*1.42,sx=Math.sin(a)*.020*b*(1+P.run*.8);
 const pos=[P.x+Math.cos(P.yaw)*sx,cy,P.z-Math.sin(P.yaw)*sx],view=m4.cam(pos,P.yaw,P.pitch-P.dip*.35+Math.sin(a*2)*.0022*b+w*.7+(Math.random()-.5)*quake,P.roll+Math.sin(a)*.0035*b*(1+P.run)+w*.5+(Math.random()-.5)*quake);
 // The hand trails the view, swings with each step, tips down in a sprint and pushes forward to use things.
 const sw=Math.sin(a+.5)*b,sv=Math.abs(Math.sin(a+.5))*b;
 const t=[mv(.168+sw*.011+P.lagX*.05-P.run*.02-P.reach*.05,-.148-sv*.012+br*.7-P.run*.045+P.lagY*.04-P.dip*.25-P.press*.004+P.reach*.03-w*.3,-.46+P.run*.03+Math.sin(time*.9)*.002-P.reach*.12),ry(.055+P.lagX*.55+sw*.022+P.run*.20),rx(.035+P.lagY*.5-sv*.02-P.run*.30-P.dip*.6+P.press*.02+Math.sin(time*1.1)*.004+P.reach*.15),rz(P.lagX*.35+sw*.03)].reduce(mul);
 const M=new Float32Array([t[0],t[1],t[2],0,t[3],t[4],t[5],0,t[6],t[7],t[8],0,t[9],t[10],t[11],1]),q=m4.mul(view,M),z=[-q[8],-q[9],-q[10]],o=[q[12]+z[0]*.02,q[13]+z[1]*.02,q[14]+z[2]*.02];
 // Aim the beam where the player looks, with a little of the hand's sway.
 const f=[-view[8],-view[9],-view[10]],d=[0,1,2].map(i=>lerp(f[i],z[i],.35)),dl=Math.hypot(...d);
 return{pos,view,fwd:f,torch:{pos:o,dir:d.map(v=>v/dl),model:mode==='play'||(mode==='menu'&&started&&panel==='pause')?M:null,power:P.tp>.02?P.tp*4.6*(.97+.03*Math.sin(time*31))*(.55+.45*Math.min(1,G.battery*4)):0}};}

// ---------- what the rules report back ----------
let sayT=0;function say(text,hold){const e=$('#say');e.textContent=text;e.classList.add('on');sayT=hold;}
let heartT=0,popT=0,dripT=0,hudT=0,exitK=0,fade=0;
function events(){for(const e of G.drain()){const p=e.x!==undefined?pan(e.x,e.z):0;
 if(e.k==='say')say(e.text,e.hold);else if(e.k==='click')audio.click();else if(e.k==='clunk')audio.clunk();else if(e.k==='pickup')audio.pickup();else if(e.k==='drawer')audio.drawer(p);
 else if(e.k==='shock'){audio.shock();P.dip=.12;P.press=1;}else if(e.k==='breaker'){audio.breaker();P.dip=.08;}else if(e.k==='tick')audio.tick(p,e.left<3.5);
 else if(e.k==='lamp'){if(e.d<14)audio.tick(pan(...map.lamp),false),audio.zap((1-e.d/14)*.8,pan(...map.lamp));}
 else if(e.k==='dead')audio.click();else if(e.k==='chase'){R.distances(e.dist);exitK=0;audio.breaker();}
 else if(e.k==='push'){P.vx=e.n[0]*7;P.vz=e.n[1]*7;audio.zap(1,0);}
 else if(e.k==='faint'){fade=1.6;const[x,z]=e.chase?G.from:G.check;P.x=x;P.z=z;P.vx=P.vz=0;P.wake=e.chase?.55:1;if(e.chase)say('The dark caught you. Again, faster.',3);}
 else if(e.k==='out'){mode='fall';P.fall=0;P.torch=false;P.out=e.time;audio.out();ui();}}}
// Through the wall: you tumble backwards into nothing and watch the room shrink away as its lights die.
function hole(t){canvas.style.transform=t===null?'':`translateY(${-9*t}vh) rotate(${opt.bob?t*t*7:0}deg) scale(${1/(1+1.5*t*t*t+.5*t)})`;}
function fall(dt){P.fall+=dt;const t=P.fall,e=G.exit;exitK=0;P.x=e.x+e.n[0]*.4;P.z=e.z+e.n[1]*.4;P.y=0;P.h=1.5;P.yaw=Math.atan2(-e.n[0],-e.n[1]);P.pitch=P.roll=P.amp=P.run=P.dip=P.vx=P.vz=0;
 G.front=17*(1-cl((t-.3)/2.5,0,1))-2;hole(t);$('#white').style.opacity=t<1?.95*(1-t)**2:cl((t-2.9)/.8,0,1);
 if(t>3.8){hole(null);mode='menu';let best=0;try{best=+localStorage.getItem(BEST)||0;if(!best||P.out<best)localStorage.setItem(BEST,P.out);}catch{}const f=s=>`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`;$('#endTime').textContent=best&&best<=P.out?`Your time: ${f(P.out)}. Best: ${f(best)}.`:`Your time: ${f(P.out)}.`;document.exitPointerLock?.();audio.hum(0);audio.rumble(0);audio.source(0,0);ui('end');}}

// ---------- HUD ----------
function hud(dt,cam){
 if(sayT>0&&(sayT-=dt)<=0)$('#say').classList.remove('on');fade=Math.max(0,fade-dt);$('#black').style.opacity=cl(fade*1.4,0,1);
 here=mode==='play'&&P.wake<.3?G.aim(cam.pos,cam.fwd):null;$('#use').hidden=!here;if(here&&$('#useText').textContent!==here.name)$('#useText').textContent=here.name;document.body.classList.toggle('can',!!here);
 const pair=map.sites.filter(s=>s.t>0)[0];$('#timer').hidden=!pair;if(pair)$('#timer').textContent=pair.t.toFixed(1);
 if((hudT-=dt)<0){hudT=.12;target=G.target(P.x,P.z);$('#bat').style.setProperty('--p',G.battery);$('#ner').style.setProperty('--p',G.nerve);$('#bat').classList.toggle('low',G.battery<.2);$('#ner').classList.toggle('low',G.nerve<.35);
  $('#goal').textContent=G.phase==='chase'?'Run through the thin wall':G.phase==='explore'?(G.done?`${G.left} breaker${G.left>1?'s':''} left`:'Follow the meter to the three breakers'):'Listen';
  document.querySelectorAll('#pips i').forEach((e,i)=>e.classList.toggle('off',i<G.done));
  if(target){target.d=G.dist(target.at,P.x,P.z);target.w=G.way(target.at,P.x,P.z);$('#mName').textContent=target.name;$('#mDist').textContent=Math.max(0,Math.round(target.d))+' m';}else{$('#mName').textContent='No hum';$('#mDist').textContent='';}}
 // The needle twitches like an old moving-coil meter and settles on the way to walk.
 const n=$('#needle');if(target){const a=Math.atan2(target.w[0]-P.x,-(target.w[1]-P.z))+P.yaw;let d=a-(P.needle||0);d=Math.atan2(Math.sin(d),Math.cos(d));P.needle=(P.needle||0)+d*damp(7,dt);n.style.transform=`rotate(${P.needle+Math.sin(time*23)*.02}rad)`;n.style.opacity=1;}else n.style.opacity=.15;}

// ---------- menus ----------
let panel='start';
function ui(p){if(p)panel=p;document.body.dataset.mode=mode;document.body.dataset.panel=mode==='menu'?panel:'';$('#stats').hidden=!opt.fps;
 for(const e of document.querySelectorAll('[data-opt]')){const v=opt[e.dataset.opt];if(e.type==='checkbox')e.checked=v;else e.value=v;}for(const b of document.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',b.dataset.quality===opt.quality);}
function lock(){if(!touch)try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{}}
function begin(){hole(null);G.reset();[P.x,P.z]=map.spawn;Object.assign(P,{y:0,vy:0,vx:0,vz:0,yaw:menuYaw,pitch:0,roll:0,h:1.66,torch:false,wake:1,needle:0,amp:0});power.v=1;exitK=0;started=true;target=null;sayT=0;$('#say').classList.remove('on');$('#white').style.opacity=0;resume();G.say('The walls here are only solid because the building hums. Kill the hum.',7);}
function resume(){audio.start();audio.resume();audio.volume(opt.vol);mode='play';ui();canvas.focus();lock();}
function pause(){if(mode!=='play')return;mode='menu';for(const k in keys)keys[k]=false;stick.x=stick.y=0;ui('pause');audio.quiet();document.exitPointerLock?.();}
function use(){if(mode!=='play'||!here)return;P.reach=1;here.act();here=null;}
addEventListener('keydown',e=>{if(e.target.matches?.('input,select'))return;const k=e.code;
 if(mode!=='play'){if(k==='Escape'&&mode==='menu'&&panel==='pause')resume();return;}
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;
 if(k==='KeyE')use();else if(k==='KeyF')toggleTorch();else if(k==='KeyV'){opt.tape=!opt.tape;save();ui();}else if(k==='KeyP'||k==='Escape')pause();});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio.quiet();}});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='play'&&!touch)pause();});
const look=(dx,dy)=>{const s=.0021*opt.sens;P.yaw-=dx*s;P.pitch=cl(P.pitch-dy*s,-1.5,1.5);P.lagX=cl(P.lagX+dx*.0011,-.32,.32);P.lagY=cl(P.lagY+dy*.0011,-.26,.26);};
addEventListener('mousemove',e=>{if(mode==='play'&&document.pointerLockElement===canvas)look(e.movementX,e.movementY);});
let drag=null;canvas.addEventListener('pointerdown',e=>{if(mode!=='play')return;if(document.pointerLockElement===canvas){if(e.button===0)use();return;}lock();drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id&&document.pointerLockElement!==canvas&&mode==='play'){look((e.clientX-drag.x)*2.2,(e.clientY-drag.y)*2.2);drag.x=e.clientX;drag.y=e.clientY;}});for(const k of['pointerup','pointercancel'])addEventListener(k,e=>{if(drag?.id===e.pointerId)drag=null;});
{const s=$('#stick');let id=null;const move=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));stick.x=x/l;stick.y=y/l;stick.run=Math.hypot(x,y)>.92;s.classList.toggle('run',stick.run);s.style.setProperty('--x',stick.x*34+'px');s.style.setProperty('--y',stick.y*34+'px');};
 s.addEventListener('pointerdown',e=>{id=e.pointerId;s.setPointerCapture(id);move(e);});s.addEventListener('pointermove',e=>{if(e.pointerId===id)move(e);});const up=()=>{id=null;stick.x=stick.y=0;stick.run=false;s.classList.remove('run');s.style.setProperty('--x','0px');s.style.setProperty('--y','0px');};s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);}
$('#tTorch').onclick=toggleTorch;$('#tPause').onclick=pause;$('#use').onclick=use;
for(const b of document.querySelectorAll('[data-act]'))b.onclick=()=>({begin,resume})[b.dataset.act]();
function quality(k){opt.quality=k;R.dyn=1;R.apply(PRESETS[k]);save();ui();}
for(const b of document.querySelectorAll('[data-quality]'))b.onclick=()=>quality(b.dataset.quality);
for(const e of document.querySelectorAll('[data-opt]'))e.oninput=()=>{opt[e.dataset.opt]=e.type==='checkbox'?e.checked:+e.value;if(e.dataset.opt==='vol')audio.volume(opt.vol);if(e.dataset.opt==='auto'&&!opt.auto)R.dyn=1;save();ui();};

// ---------- frame ----------
const ft=[];let slow=0,fast=0,statT=0;
// Automatic resolution: drop quickly when frames run late, climb back slowly when there is room.
function autoRes(raw){if(!opt.auto||document.hidden)return;const t=1000/58,g=R.stats.gpu;if(raw>t*1.18&&(!R.hasTimer||!g||g>t*.7))slow+=raw;else slow=Math.max(0,slow-raw*2);if(raw<t*1.08&&(!g||g<t*.62))fast+=raw;else fast=0;if(slow>500){R.dyn-=.1;slow=fast=0;}else if(fast>4000&&R.dyn<1){R.dyn+=.05;fast=0;}}
function sound(dt){
 const chase=G.phase==='chase',quiet=G.phase==='silence'||G.phase==='retry';audio.hum(quiet?0:chase?.25:[.95,.6,.32,0][G.done],[1,.86,.70,.6][G.done]);audio.rumble(chase?.9:0);
 const d=target?target.d:99;audio.source(!quiet&&!chase&&target&&d<16?(1-d/16)**2*.10:0,target?pan(...target.at):0);
 if((dripT-=dt)<0){dripT=2.6;for(const w of map.wet){const q=Math.hypot(w[0]-P.x,w[1]-P.z);if(q<9)audio.drip(1-q/9,pan(w[0],w[1]));}}
 if(G.nerve<.5&&(heartT-=dt)<0){heartT=.55+G.nerve*.9;audio.heart(1-G.nerve*1.6);}
 if(chase&&G.t>1.2&&(popT-=dt)<0){popT=.12+Math.random()*.3;const gap=cl(G.front-(G.pd||0),0,30);audio.pop(.15+.85*(1-gap/30)**2,Math.random()*1.4-.7);}}
function tick(dt){time+=dt;lights(dt);
 if(mode==='play'){const w=player(dt),was=G.phase;G.update(dt,w,G.phase==='explore'?brightness():1);if(G.phase==='chase')exitK=Math.min(1,exitK+dt*.6);events();if(was!=='chase'&&G.phase==='chase')target=null;sound(dt);}
 else if(mode==='fall')fall(dt);
 hand(dt);if(mode==='menu'&&panel==='start'){P.yaw=menuYaw+Math.sin(time*.11)*.28;P.pitch=-.02+Math.sin(time*.17)*.02;}}
function draw(dt){const c=camera();hud(dt,c);const chase=G.phase==='chase'||mode==='fall',low=cl((.6-G.nerve)/.6,0,1);
 R.render({cam:c.pos,view:c.view,fov:opt.fov*Math.PI/180*.82+P.run*(chase?.12:.06),time,flick,power:power.v,torch:c.torch,exposure:1.75,tape:opt.tape,fear:mode==='play'?low*(.85+.15*Math.sin(time*5)):0,chase,front:G.front,exit:chase&&G.exit?{x:G.exit.x,z:G.exit.z,n:G.exit.n,k:exitK}:null});}
function frame(now){requestAnimationFrame(frame);const raw=now-last;last=now;if(raw<=0||raw>1000)return;const dt=Math.min(raw/1000,.05);
 if(mode==='menu'&&panel==='end')return;if(mode!=='menu'||panel==='start')tick(dt);draw(mode==='menu'&&panel==='pause'?0:dt);
 ft.push(raw);if(ft.length>90)ft.shift();autoRes(raw);statT+=raw;if(statT>250&&opt.fps){statT=0;$('#stats').textContent=Math.round(1000/(ft.reduce((s,v)=>s+v,0)/ft.length))+' FPS';}}
(async()=>{try{
 R=await createRenderer(canvas,async(t,p)=>{$('#loadText').textContent=t;$('#load').style.setProperty('--p',p*100+'%');await new Promise(r=>setTimeout(r));});
 map=R.map;nav=buildNav(map);G=new Game(map,nav);R.apply(PRESETS[opt.quality]);[P.x,P.z]=map.spawn;
 let best=0;for(let a=0;a<6.28;a+=.1){let s=0;for(let k=-3;k<=3;k++){let d=0;while(d<34&&map.at(Math.floor((P.x-Math.sin(a+k*.13)*d)*4),Math.floor((P.z-Math.cos(a+k*.13)*d)*4))!==1)d+=.25;s+=Math.min(d,26);}s+=6*Math.cos(a+.46);if(s>best){best=s;P.yaw=menuYaw=a;}}
 lights(.01);window.__survival={R,P,G,map,nav,opt,keys,audio,tick,draw,begin,quality,use,get here(){return here;},set mode(v){mode=v;ui();},get mode(){return mode;},step(n=1,dt=1/60){for(let i=0;i<n;i++){tick(dt);hud(dt,camera());}draw(0);}};
 document.body.classList.add('ready');ui('start');requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame);});
}catch(e){console.error(e);$('#loadText').textContent=e.message;document.body.classList.add('failed');}})();
