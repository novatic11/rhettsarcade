// Backrooms: For Survival - graphics and animation test. Player, lights, creature behaviour, benchmark and menus.
import {createRenderer,PRESETS,m4} from './render.js';
import {Creature,ANIMS} from './creature.js';
import {buildNav,H} from './map.js';
import {RADIUS} from './props.js';
import {mv,rx,ry,rz,mul} from './mesh.js';
import {createAudio} from './audio.js';
const $=s=>document.querySelector(s),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,damp=(k,dt)=>1-Math.exp(-k*dt),KEY='backrooms-for-survival-settings-v1';
const opt={quality:'high',auto:true,sens:1,fov:74,bob:!matchMedia('(prefers-reduced-motion: reduce)').matches,tape:false,vol:.7,stats:true,...(()=>{try{return JSON.parse(localStorage.getItem(KEY))||{};}catch{return{};}})()};
if(!PRESETS[opt.quality])opt.quality='high';
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(opt));}catch{}};
const canvas=$('#view'),audio=createAudio(),touch=matchMedia('(pointer:coarse)').matches;
let R,map,nav,beast,mode='menu',time=0,last=0,forced='auto',lightsOn=true;
const P={x:0,z:0,y:0,vy:0,yaw:0,pitch:0,vx:0,vz:0,h:1.66,ph:0,amp:0,roll:0,dip:0,stepSide:0,torch:false,tp:0,lagX:0,lagY:0,run:0,raise:1};
const keys={},stick={x:0,y:0,run:false};
const flick=new Float32Array(64),power={v:1};

// ---------- lights ----------
// Tubes fail in bursts, like a real ballast: steady, then a stutter, then sometimes dark.
const tubes=[];
function lights(dt){
 power.v=lerp(power.v,lightsOn?1:0,damp(lightsOn?5:14,dt));
 map.src.forEach((s,i)=>{const t=tubes[i]??={v:1,to:1,next:Math.random()*3,left:0};t.next-=dt;
  if(t.next<0){if(t.left>0){t.left--;t.to=t.to>.5?Math.random()*.25:.7+Math.random()*.4;t.next=.03+Math.random()*.09;if(t.to>.5){const d=Math.hypot(s.x-P.x,s.z-P.z);if(d<9)audio.zap(1-d/9,pan(s.x,s.z));}}else{const dark=Math.random()<.22;t.to=dark?.03:1;t.next=dark?.4+Math.random()*1.6:.8+Math.random()*4.5;t.left=2+Math.random()*9|0;}}
  t.v=lerp(t.v,t.to,damp(38,dt));let c;
  if(s.k==='tv'){const k=.62+.38*Math.random();c=[.95*k,1.3*k,1.85*k];}else{const k=t.v*(s.k==='lamp'?1:Math.max(power.v,0));c=[k,k*(.90+.07*k),k*(.70+.17*k)];}
  flick.set(c,(i+1)*4);});}
const pan=(x,z)=>{const dx=x-P.x,dz=z-P.z,d=Math.hypot(dx,dz)||1;return cl((dx*Math.cos(P.yaw)-dz*Math.sin(P.yaw))/d,-1,1)*.8;};

// ---------- player ----------
const RAD=.27,solid=(x,z,y)=>{const c=map.at(Math.floor(x*4),Math.floor(z*4));return c===1||(c===3&&y<.95);};
let blockers=[];
function hits(x,z){for(let a=Math.floor((x-RAD)*4);a<=(x+RAD)*4;a++)for(let b=Math.floor((z-RAD)*4);b<=(z+RAD)*4;b++)if(solid((a+.5)/4,(b+.5)/4,P.y)){const qx=cl(x,a/4,(a+1)/4)-x,qz=cl(z,b/4,(b+1)/4)-z;if(qx*qx+qz*qz<RAD*RAD-1e-6)return true;}
 for(const p of blockers)if(Math.hypot(p.x-x,p.z-z)<RAD+RADIUS[p.t]*.8)return true;return false;}
function player(dt){
 let mx=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+stick.x,mz=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+stick.y;const l=Math.hypot(mx,mz);if(l>1){mx/=l;mz/=l;}
 const crouch=!!(keys.KeyC||keys.ControlLeft),run=(keys.ShiftLeft||keys.ShiftRight||stick.run)&&mz<-.3&&!crouch,sp=run?5.1:crouch?1.25:2.35,s=Math.sin(P.yaw),c=Math.cos(P.yaw),tx=(mx*c+mz*s)*sp,tz=(-mx*s+mz*c)*sp,k=damp(P.y>0?2:l>.05?9:12,dt);
 P.vx=lerp(P.vx,tx,k);P.vz=lerp(P.vz,tz,k);P.run=lerp(P.run,run&&l>.1?1:0,damp(7,dt));
 const n=Math.max(1,Math.ceil(Math.hypot(P.vx,P.vz)*dt/.1));for(let i=0;i<n;i++){const x=P.x+P.vx*dt/n,z=P.z+P.vz*dt/n;if(!hits(x,P.z))P.x=x;else P.vx*=.2;if(!hits(P.x,z))P.z=z;else P.vz*=.2;}
 if(P.y>0||P.vy>0){P.vy-=13*dt;P.y+=P.vy*dt;if(P.y<=0){P.y=0;P.dip=Math.min(.16,-P.vy*.03);P.vy=0;audio.step(true,isWet());}}else if(keys.Space&&!crouch)P.vy=3.7;
 P.dip=lerp(P.dip,0,damp(9,dt));P.h=lerp(P.h,crouch?1.02:1.66,damp(9,dt));const v=Math.hypot(P.vx,P.vz),g=P.y===0;P.amp=lerp(P.amp,g?cl(v/2.35,0,1.35):0,damp(8,dt));
 if(g&&v>.25){P.ph+=v*dt*(P.run>.5?.54:.70);const q=Math.floor(P.ph*2);if(q!==P.stepSide){P.stepSide=q;audio.step(P.run>.5,isWet());}}
 P.roll=lerp(P.roll,-mx*.012,damp(6,dt));torchAnim(dt);}
const isWet=()=>map.wet.some(([x,z,r])=>Math.hypot(x-P.x,z-P.z)<r*.45);
function torchAnim(dt){P.lagX=lerp(P.lagX,0,damp(10,dt));P.lagY=lerp(P.lagY,0,damp(10,dt));P.tp=lerp(P.tp,P.torch?1:0,damp(P.torch?24:30,dt));P.raise=lerp(P.raise,mode==='bench'?1:0,damp(6,dt));}
function toggleTorch(){P.torch=!P.torch;P.press=1;audio.click();}
function camera(dt){
 const b=opt.bob?P.amp:0,a=P.ph*Math.PI*2,br=Math.sin(time*1.25)*.006;const cy=P.y+P.h-P.dip+br+Math.abs(Math.sin(a))*-.034*b*(1+P.run*.7)+.018*b,sx=Math.sin(a)*.020*b*(1+P.run*.8);
 const pos=[P.x+Math.cos(P.yaw)*sx,cy,P.z-Math.sin(P.yaw)*sx],view=m4.cam(pos,P.yaw,P.pitch-P.dip*.35+Math.sin(a*2)*.0022*b,P.roll+Math.sin(a)*.0035*b*(1+P.run));
 // The torch hand trails the view, swings with each step and tips down in a sprint.
 P.press=lerp(P.press||0,0,damp(14,dt));const sw=Math.sin(a+.5)*b,sv=Math.abs(Math.sin(a+.5))*b;
 const t=[mv(.168+sw*.011+P.lagX*.05-P.run*.02,-.148-sv*.012+br*.7-P.run*.045+P.lagY*.04-P.raise*.35-P.dip*.25-P.press*.004,-.46+P.run*.03+Math.sin(time*.9)*.002),ry(.055+P.lagX*.55+sw*.022+P.run*.20),rx(.035+P.lagY*.5-sv*.02-P.run*.30-P.dip*.6+P.press*.02+Math.sin(time*1.1)*.004),rz(P.lagX*.35+sw*.03)].reduce(mul);
 const M=new Float32Array([t[0],t[1],t[2],0,t[3],t[4],t[5],0,t[6],t[7],t[8],0,t[9],t[10],t[11],1]),w=m4.mul(view,M),z=[-w[8],-w[9],-w[10]],o=[w[12]+z[0]*.02,w[13]+z[1]*.02,w[14]+z[2]*.02];
 // Aim the beam where the player looks, with a little of the hand's sway.
 const f=[-view[8],-view[9],-view[10]],d=[0,1,2].map(i=>lerp(f[i],z[i],.35)),dl=Math.hypot(...d);
 return{pos,view,torch:{pos:o,dir:d.map(v=>v/dl),model:mode==='menu'?null:M,power:P.tp>.02?P.tp*4.6*(.97+.03*Math.sin(time*31)):0}};}

// ---------- creature ----------
const ai={mode:'roam',t:0,next:0};
const sees=(x0,z0,x1,z1)=>{const d=Math.hypot(x1-x0,z1-z0),n=Math.ceil(d*6);for(let i=1;i<n;i++)if(map.at(Math.floor(lerp(x0,x1,i/n)*4),Math.floor(lerp(z0,z1,i/n)*4))===1)return false;return true;};
const go=(x,z)=>{beast.path=nav.path(beast.x,beast.z,x,z);};
function wander(near){for(let i=0;i<20;i++){const x=near?cl(P.x+(Math.random()-.5)*26,2,94):3+Math.random()*90,z=near?cl(P.z+(Math.random()-.5)*26,2,94):3+Math.random()*90;if(nav.cell(x,z)<0)continue;go(x,z);if(beast.path.length)return;}}
function creature(dt){
 const d=Math.hypot(P.x-beast.x,P.z-beast.z),see=d<16&&sees(beast.x,beast.z,P.x,P.z);ai.t+=dt;beast.look=see||forced!=='auto'?[P.x,P.y+P.h,P.z]:[beast.x+Math.sin(beast.yaw+Math.sin(time*.6)*.9)*4,1.6,beast.z+Math.cos(beast.yaw+Math.sin(time*.6)*.9)*4];
 const set=(m,s)=>{ai.mode=m;ai.t=0;beast.state=s;if(s==='scream')audio.scream(cl(1.3-d/18,.05,1),pan(beast.x,beast.z));};
 if(forced!=='auto'){beast.state=forced;if(['walk','run','crawl'].includes(forced)&&!beast.path?.length){ // pace back and forth in view
   const a=P.yaw+Math.PI+(ai.side=-(ai.side||1))*.55,dd=forced==='run'?8:5.5;go(P.x+Math.sin(a)*dd,P.z+Math.cos(a)*dd);if(!beast.path.length)wander(true);}}
 else if(ai.mode==='roam'){beast.state='walk';if(!beast.path?.length)wander(Math.random()<.6);if(see&&d<11)set('stare','idle');}
 else if(ai.mode==='stare'){if(ai.t>2.6)see?set('scream','scream'):set('roam','walk');}
 else if(ai.mode==='scream'){if(ai.t>1.9)set('chase',Math.random()<.5?'run':'crawl');}
 else if(ai.mode==='chase'){if((ai.next-=dt)<0){ai.next=.35;go(P.x,P.z);}if(d<1.9)set('reach','reach');else if(ai.t>14)set('rest','idle');}
 else if(ai.mode==='reach'){if(d>3.2)set('chase','run');else if(ai.t>4)set('rest','idle');}
 else if(ai.mode==='rest'){if(ai.t>3)set('leave','walk'),wander();}
 else if(ai.mode==='leave'){beast.state='walk';if(ai.t>14||!beast.path?.length)set('roam','walk');}
 beast.update(dt,map);
 // It stops short of the player: this build has no damage.
 const nx=beast.x-P.x,nz=beast.z-P.z,q=Math.hypot(nx,nz);if(q<1.05&&q>.01&&mode==='play'){const x=P.x+nx/q*1.05,z=P.z+nz/q*1.05;if(!solid(x,z,0)){beast.x=x;beast.z=z;}}
 for(let i=0;i<beast.steps.length;i++)if(d<14)audio.beastStep((1-d/14)**2,pan(beast.x,beast.z));}
function bring(){const f=[-Math.sin(P.yaw),-Math.cos(P.yaw)];let best=1.6;for(let d=1.6;d<4.2;d+=.2){const x=P.x+f[0]*d,z=P.z+f[1]*d;if(!map.freeAt(x,z,.4))break;best=d;}
 const s=beast.state;beast=new Creature(P.x+f[0]*best,P.z+f[1]*best);beast.yaw=P.yaw;beast.state=s;beast.look=[P.x,1.6,P.z];beast.path=[];for(const l of beast.lim)l.pos=beast.rest(l);ai.mode=forced==='auto'?'stare':ai.mode;ai.t=0;}

// ---------- benchmark: the same 24 second tour every time ----------
let bench=null;
function startBench(){
 const stops=[map.spawn,[38,31.5],map.lamp,[80,66],[62,57],map.tv,map.spawn],pts=[];for(let i=1;i<stops.length;i++)pts.push(...nav.path(...stops[i-1],...stops[i]));
 let line=[];let prev=map.spawn;for(const p of pts){const d=Math.hypot(p[0]-prev[0],p[1]-prev[1]),n=Math.max(1,Math.round(d/.25));for(let k=1;k<=n;k++)line.push([lerp(prev[0],p[0],k/n),lerp(prev[1],p[1],k/n)]);prev=p;}
 for(let r=0;r<30;r++)line=line.map((p,i)=>i&&i<line.length-1?[(line[i-1][0]+p[0]*2+line[i+1][0])/4,(line[i-1][1]+p[1]*2+line[i+1][1])/4]:p);
 bench={line,t:0,frames:[],gpu:[],old:{...P},torch:P.torch,yaw:null};R.dyn=1;lightsOn=true;mode='bench';ui();}
function benchStep(dt,raw){const b=bench,D=24;b.t+=raw/1000;if(b.t>.6){b.frames.push(raw);if(R.stats.gpu)b.gpu.push(R.stats.gpu);}const k=cl(b.t/D,0,1),f=k*(b.line.length-16),i=Math.floor(f),p=b.line[i],q=b.line[i+1],a=b.line[Math.min(b.line.length-1,i+14)];
 P.x=lerp(p[0],q[0],f-i);P.z=lerp(p[1],q[1],f-i);P.y=0;P.h=1.6;P.amp=0;const yaw=Math.atan2(-(a[0]-P.x),-(a[1]-P.z));if(b.yaw===null)b.yaw=yaw;let d=yaw-b.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));b.yaw+=d*damp(4,dt);P.yaw=b.yaw;P.pitch=Math.sin(b.t*.5)*.06-.03;P.torch=k>.42&&k<.62;torchAnim(dt);
 $('#benchbar').style.setProperty('--p',k*100+'%');if(k>=1)endBench(true);}
function endBench(done){const b=bench;bench=null;Object.assign(P,b.old);P.torch=b.torch;mode='menu';document.exitPointerLock?.();
 if(done){const f=b.frames.slice().sort((x,y)=>y-x),avg=f.reduce((s,v)=>s+v,0)/f.length,low=f.slice(0,Math.max(1,Math.ceil(f.length*.01))),l=low.reduce((s,v)=>s+v,0)/low.length,g=b.gpu.length?b.gpu.reduce((s,v)=>s+v,0)/b.gpu.length:0;
  $('#rAvg').textContent=Math.round(1000/avg);$('#rLow').textContent=Math.round(1000/l);$('#rWorst').textContent=f[0].toFixed(1)+' ms';$('#rGpu').textContent=g?g.toFixed(2)+' ms':'Not reported';$('#rInfo').textContent=`${opt.quality[0].toUpperCase()+opt.quality.slice(1)} quality at ${R.stats.w} × ${R.stats.h}. ${g?`The graphics card could manage about ${Math.round(1000/g)} FPS without the screen’s limit.`:'Your screen’s refresh rate caps the average.'}`;api.result={avg,low:l,gpu:g,frames:f.length};ui('result');}else ui('pause');}

// ---------- menus ----------
let panel='start';
function ui(p){if(p)panel=p;document.body.dataset.mode=mode;document.body.dataset.panel=mode==='menu'?panel:'';$('#stats').hidden=!opt.stats;for(const b of document.querySelectorAll('[data-anim]'))b.setAttribute('aria-pressed',b.dataset.anim===forced);
 for(const e of document.querySelectorAll('[data-opt]')){const v=opt[e.dataset.opt];if(e.type==='checkbox')e.checked=v;else e.value=v;}for(const b of document.querySelectorAll('[data-quality]'))b.setAttribute('aria-pressed',b.dataset.quality===opt.quality);$('#lights').setAttribute('aria-pressed',lightsOn);}
function play(){audio.start();audio.resume();audio.volume(opt.vol);mode='play';ui();canvas.focus();if(!touch)try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{}}
function pause(){if(mode!=='play')return;mode='menu';for(const k in keys)keys[k]=false;stick.x=stick.y=0;audio.hum(0);ui('pause');document.exitPointerLock?.();}
function anim(a){forced=a;beast.path=[];if(a==='scream')audio.scream(.7,0);if(a==='auto'){ai.mode='roam';ai.t=0;}ui();}
function quality(k){opt.quality=k;R.dyn=1;R.apply(PRESETS[k]);save();ui();}
addEventListener('keydown',e=>{if(e.target.matches?.('input,select'))return;const k=e.code;
 if(mode==='bench'){if(k==='Escape')endBench(false);return;}if(mode!=='play'){if(k==='Escape'&&panel==='pause')play();return;}
 if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(k))e.preventDefault();if(e.repeat)return;keys[k]=true;
 if(k==='KeyF')toggleTorch();else if(k==='KeyL'){lightsOn=!lightsOn;audio.click();ui();}else if(k==='KeyB')bring();else if(k==='KeyV'){opt.tape=!opt.tape;save();ui();}else if(k==='KeyH'){opt.stats=!opt.stats;save();ui();}else if(k==='KeyP'||k==='Escape')pause();
 else if(/^Digit[1-7]$/.test(k))anim(['auto',...ANIMS][+k[5]-1]);});
addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',()=>{for(const k in keys)keys[k]=false;pause();});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();audio.quiet();}});
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&mode==='play'&&!touch)pause();});
const look=(dx,dy)=>{const s=.0021*opt.sens;P.yaw-=dx*s;P.pitch=cl(P.pitch-dy*s,-1.5,1.5);P.lagX=cl(P.lagX+dx*.0011,-.32,.32);P.lagY=cl(P.lagY+dy*.0011,-.26,.26);};
addEventListener('mousemove',e=>{if(mode==='play'&&document.pointerLockElement===canvas)look(e.movementX,e.movementY);});
let drag=null;canvas.addEventListener('pointerdown',e=>{if(mode!=='play')return;if(!touch&&document.pointerLockElement!==canvas){try{canvas.requestPointerLock()?.catch?.(()=>{});}catch{}}drag={id:e.pointerId,x:e.clientX,y:e.clientY};});
addEventListener('pointermove',e=>{if(drag&&e.pointerId===drag.id&&document.pointerLockElement!==canvas&&mode==='play'){look((e.clientX-drag.x)*2.2,(e.clientY-drag.y)*2.2);drag.x=e.clientX;drag.y=e.clientY;}});addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null;});
{const s=$('#stick');let id=null;const mvS=e=>{const r=s.getBoundingClientRect(),x=(e.clientX-r.left-r.width/2)/(r.width/2),y=(e.clientY-r.top-r.height/2)/(r.height/2),l=Math.max(1,Math.hypot(x,y));stick.x=x/l;stick.y=y/l;stick.run=Math.hypot(x,y)>1.15;s.style.setProperty('--x',stick.x*34+'px');s.style.setProperty('--y',stick.y*34+'px');};
 s.addEventListener('pointerdown',e=>{id=e.pointerId;s.setPointerCapture(id);mvS(e);});s.addEventListener('pointermove',e=>{if(e.pointerId===id)mvS(e);});const up=()=>{id=null;stick.x=stick.y=0;stick.run=false;s.style.setProperty('--x','0px');s.style.setProperty('--y','0px');};s.addEventListener('pointerup',up);s.addEventListener('pointercancel',up);}
$('#tTorch').onclick=toggleTorch;$('#tPause').onclick=pause;
for(const b of document.querySelectorAll('[data-act]'))b.onclick=()=>({play,bench(){audio.start();startBench();},back(){ui(started?'pause':'start');},lights(){lightsOn=!lightsOn;ui();},bring(){bring();play();}})[b.dataset.act]();
let started=false;for(const b of document.querySelectorAll('[data-act=play]'))b.addEventListener('click',()=>{started=true;});
for(const b of document.querySelectorAll('[data-anim]'))b.onclick=()=>anim(b.dataset.anim);for(const b of document.querySelectorAll('[data-quality]'))b.onclick=()=>quality(b.dataset.quality);
for(const e of document.querySelectorAll('[data-opt]'))e.oninput=()=>{opt[e.dataset.opt]=e.type==='checkbox'?e.checked:+e.value;if(e.dataset.opt==='vol')audio.volume(opt.vol);if(e.dataset.opt==='auto'&&!opt.auto)R.dyn=1;save();ui();};

// ---------- frame ----------
const ft=[];let slow=0,fast=0,statT=0,dripT=0;
// Automatic resolution: drop quickly when frames run late, climb back slowly when there is room.
function autoRes(raw){if(!opt.auto||mode==='bench'||document.hidden)return;const target=1000/58,g=R.stats.gpu;if(raw>target*1.18&&(!R.hasTimer||!g||g>target*.7))slow+=raw;else slow=Math.max(0,slow-raw*2);if(raw<target*1.08&&(!g||g<target*.62))fast+=raw;else fast=0;if(slow>500){R.dyn-=.1;slow=fast=0;}else if(fast>4000&&R.dyn<1){R.dyn+=.05;fast=0;}}
function tick(dt){time+=dt;lights(dt);if(mode==='play')player(dt);if(mode!=='menu'||panel==='start')creature(dt);
 if(mode==='menu'&&panel==='start'){P.yaw=menuYaw+Math.sin(time*.11)*.28;P.pitch=-.02+Math.sin(time*.17)*.02;}
 if(mode==='play'){audio.hum(.35+.65*power.v);dripT-=dt;if(dripT<0){dripT=2.6;const w=map.wet[0],d=Math.hypot(w[0]-P.x,w[1]-P.z);if(d<9)audio.drip(1-d/9,pan(w[0],w[1]));}}}
function draw(dt){const c=camera(dt);R.render({cam:c.pos,view:c.view,fov:opt.fov*Math.PI/180*.82+P.run*.06,time,flick,power:power.v,torch:c.torch,beast,exposure:1.75,tape:opt.tape});}
let menuYaw=0;
function frame(now){requestAnimationFrame(frame);const raw=now-last;last=now;if(raw<=0||raw>1000){return;}const dt=Math.min(raw/1000,.05);
 const c0=performance.now();if(mode==='bench')benchStep(dt,raw);tick(dt);if(mode!=='menu'||panel==='start'||panel==='pause'){draw(dt);}const cpu=performance.now()-c0;
 ft.push(raw);if(ft.length>90)ft.shift();autoRes(raw);statT+=raw;if(statT>250&&opt.stats){statT=0;const a=ft.reduce((s,v)=>s+v,0)/ft.length,s=R.stats;
  $('#fps').textContent=Math.round(1000/a);$('#sCpu').textContent=cpu.toFixed(1)+' ms';$('#sGpu').textContent=s.gpu?s.gpu.toFixed(1)+' ms':'n/a';$('#sRes').textContent=s.w+'×'+s.h;$('#sCalls').textContent=s.calls;$('#sTris').textContent=(s.tris/1000).toFixed(0)+'k';$('#sChunks').textContent=s.chunks+' / 144';}}
const api={get R(){return R;},P,get beast(){return beast;},opt,step(n=1,dt=1/60){for(let i=0;i<n;i++)tick(dt);draw(dt);},anim,bring,quality,startBench,set mode(v){mode=v;ui();},get mode(){return mode;},lights(v){lightsOn=v;}};
(async()=>{try{
 R=await createRenderer(canvas,async(t,p)=>{$('#loadText').textContent=t;$('#load').style.setProperty('--p',p*100+'%');await new Promise(r=>setTimeout(r));});
 map=R.map;nav=buildNav(map);blockers=map.props.filter(p=>RADIUS[p.t]);R.apply(PRESETS[opt.quality]);[P.x,P.z]=map.spawn;
 let best=0;for(let a=0;a<6.28;a+=.1){let s=0;for(let k=-3;k<=3;k++){let d=0;while(d<34&&!solid(P.x-Math.sin(a+k*.13)*d,P.z-Math.cos(a+k*.13)*d,0))d+=.25;s+=Math.min(d,26);}s+=6*Math.cos(a+.46);if(s>best){best=s;P.yaw=menuYaw=a;}}
 const b=nav.path(P.x,P.z,P.x-Math.sin(P.yaw)*9,P.z-Math.cos(P.yaw)*9).at(-1)||[60,60];beast=new Creature(...b);$('#gpuName').textContent=R.gpuName.replace(/^ANGLE \(|\)$|Direct3D.*$/g,'').split(',').slice(0,2).join(' ').trim();
 lights(.01);window.__survival=api;document.body.classList.add('ready');ui('start');requestAnimationFrame(t=>{last=t;requestAnimationFrame(frame);});
}catch(e){console.error(e);$('#loadText').textContent=e.message;document.body.classList.add('failed');}})();
