// Every sound and every note is made here with Web Audio. Positions are in world metres.
import {raySolids} from './level.js';
let ctx,out,fx,verb,wet,noiseBuf,brown,airGain,airTone,score,duck,drive,vol=.8,beat=0,floor='tile',heard={x:0,y:1.6,z:0};
const rnd=(a=0,b=1)=>a+Math.random()*(b-a),pick=a=>a[Math.floor(Math.random()*a.length)];
const arcade=()=>{try{const v=JSON.parse(localStorage.getItem('rhetts-arcade-settings-v1')||'{}').volume;return Number.isFinite(v)?Math.max(0,Math.min(1,v)):1;}catch{return 1;}};
let where={echo:1.2,ground:'tile'};
export function startAudio(){
 if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});return;}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();ctx.resume?.().catch?.(()=>{});const sr=ctx.sampleRate;
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-13;comp.ratio.value=6;comp.attack.value=.002;comp.release.value=.16;out=ctx.createGain();out.connect(comp);comp.connect(ctx.destination);setVolume(vol);
 fx=ctx.createGain();fx.connect(out);
 noiseBuf=ctx.createBuffer(1,sr*2,sr);brown=ctx.createBuffer(1,sr*3,sr);{const d=noiseBuf.getChannelData(0),b=brown.getChannelData(0);let v=0;for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;for(let i=0;i<b.length;i++){v=(v+.02*(Math.random()*2-1))/1.02;b[i]=v*3.4;}for(let i=0;i<4000;i++){const k=i/4000;b[i]=b[i]*k+b[b.length-4000+i]*(1-k);}}
 verb=ctx.createConvolver();wet=ctx.createGain();verb.connect(wet);wet.connect(out);
 // guns go through a little overdrive so they hit instead of pop
 drive=ctx.createWaveShaper();{const c=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/511.5-1;c[i]=Math.tanh(x*2.6)/Math.tanh(2.6);}drive.curve=c;}
 // wind that leans on the building
 airGain=ctx.createGain();airGain.gain.value=.16;airGain.connect(out);airTone=ctx.createBiquadFilter();airTone.type='lowpass';airTone.frequency.value=300;const n=ctx.createBufferSource();n.buffer=brown;n.loop=true;n.connect(airTone);airTone.connect(airGain);n.start();
 const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.07;lg.gain.value=130;lfo.connect(lg);lg.connect(airTone.frequency);lfo.start();
 // the band
 duck=ctx.createGain();duck.connect(out);score=ctx.createGain();score.gain.value=.9;score.connect(duck);for(const k of ['air','pulse','drums','strings','dread','lone']){const g=bands[k]=ctx.createGain();g.gain.value=0;g.connect(score);}
 const send=ctx.createGain();send.gain.value=.4;score.connect(send);send.connect(verb);
 setPlace(where);
}
/** Each place has its own echo and its own floor. */
export function setPlace(p){if(!p)return;where=p;floor=p.ground||'tile';if(!ctx)return;const T=p.echo||1.2,sr=ctx.sampleRate,ir=ctx.createBuffer(2,Math.ceil(sr*T),sr);for(let c=0;c<2;c++){const e=ir.getChannelData(c);let lp=0;for(let i=0;i<e.length;i++){const t=i/e.length,k=.85-.65*t;lp+=((Math.random()*2-1)-lp)*k;e[i]=lp*Math.pow(1-t,2.6)*(i<sr*.012?.3:1);}for(let j=0;j<7;j++){const at=Math.floor(sr*(.011+.013*j+Math.random()*.008));if(at<e.length)e[at]+=(.7-j*.08)*(Math.random()<.5?-1:1);}}verb.buffer=ir;wet.gain.value=p.open?.16:T>2?.42:.32;if(airGain)airGain.gain.value=p.open?.3:.15;}
export function setVolume(v){vol=v;if(out)out.gain.value=vol*arcade();}
export function suspendAudio(s){if(ctx)s?ctx.suspend().catch(()=>{}):ctx.resume().catch(()=>{});}
export function listen(p,f,u){heard.x=p.x;heard.y=p.y;heard.z=p.z;if(!ctx)return;const l=ctx.listener,t=ctx.currentTime;if(l.positionX){const s=(k,v)=>l[k].setTargetAtTime(v,t,.02);s('positionX',p.x);s('positionY',p.y);s('positionZ',p.z);s('forwardX',f.x);s('forwardY',f.y);s('forwardZ',f.z);s('upX',u.x);s('upY',u.y);s('upZ',u.z);}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z);}}
/** Is there a wall between you and it? Then it sounds like it. */
function behindWall(p){const d={x:p.x-heard.x,y:p.y-heard.y,z:p.z-heard.z},L=Math.hypot(d.x,d.y,d.z);if(L<1.5)return false;d.x/=L;d.y/=L;d.z/=L;return raySolids(heard,d,L-.3)<L-.4;}
function bus(p,gain,echo=.5,{hard=false}={}){const g=ctx.createGain();g.gain.value=gain;let to=g;if(hard){const d=ctx.createWaveShaper();d.curve=drive.curve;to.connect(d);to=d;}
 if(p){if(behindWall(p)){const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=950;to.connect(f);to=f;echo*=1.5;}const n=ctx.createPanner();n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=1.6;n.rolloffFactor=1.05;if(n.positionX){n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=p.z;}else n.setPosition(p.x,p.y,p.z);to.connect(n);to=n;}
 to.connect(fx);if(echo){const w=ctx.createGain();w.gain.value=echo;to.connect(w);w.connect(verb);}return g;}
function env(e,T,d,g,a){e.gain.setValueAtTime(0,T);e.gain.linearRampToValueAtTime(g,T+a);e.gain.exponentialRampToValueAtTime(.0008,T+Math.max(d,a+.005));}
function hiss(to,{t=0,d=.1,type='bandpass',f=1000,f2=f,q=1,g=1,a=.001,low=false}){const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),e=ctx.createGain(),T=ctx.currentTime+t;s.buffer=low?brown:noiseBuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,T);b.frequency.exponentialRampToValueAtTime(Math.max(20,f2),T+d);env(e,T,d,g,a);s.connect(b);b.connect(e);e.connect(to);s.start(T,Math.random()*1.5);s.stop(T+d+.02);}
function tone(to,{t=0,d=.1,type='sine',f=200,f2=f,g=1,a=.002}){const o=ctx.createOscillator(),e=ctx.createGain(),T=ctx.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,T);o.frequency.exponentialRampToValueAtTime(Math.max(10,f2),T+d);env(e,T,d,g,a);o.connect(e);e.connect(to);o.start(T);o.stop(T+d+.02);}
/** Struck metal: a handful of partials that do not line up. */
const metal=(to,{t=0,d=.3,f=900,g=.5,n=5})=>{for(let i=0;i<n;i++)tone(to,{t,d:d*(1-i*.13),type:i?'sine':'triangle',f:f*[1,1.52,2.17,2.93,4.11,5.3][i]*rnd(.985,1.015),g:g/(1+i*.7)});};
/** Struck timber: a dull knock with a short rattle. */
const timber=(to,{t=0,d=.1,f=220,g=1})=>{tone(to,{t,d,type:'triangle',f:f*rnd(.9,1.1),f2:f*.5,g});tone(to,{t,d:d*.6,f:f*2.7,f2:f*1.9,g:g*.3});hiss(to,{t,d:d*.55,f:1400,f2:420,g:g*.6});};
const click=(b,t,f,g=.5,d=.03)=>{hiss(b,{t,d,f,f2:f*.7,q:3,g});tone(b,{t,d:d*.8,type:'square',f:f*.35,f2:f*.2,g:g*.22});};
// A throat: a buzzing source pushed through moving mouth shapes.
function throat(p,{d=1,f=80,up=1.2,end=.75,rasp=.16,rate=22,mouth=[520,1080,2400],open=1.25,g=.8,breath=.12,echo=.5}){const b=bus(p,g,echo),T=ctx.currentTime,o=ctx.createOscillator(),o2=ctx.createOscillator(),m=ctx.createOscillator(),mg=ctx.createGain(),e=ctx.createGain();
 for(const [q,k] of [[o,1],[o2,1.012]]){q.type='sawtooth';q.frequency.setValueAtTime(f*k,T);q.frequency.linearRampToValueAtTime(f*up*k,T+d*.35);q.frequency.linearRampToValueAtTime(f*end*k,T+d);m.connect(mg);mg.connect(q.frequency);q.connect(e);}m.type='triangle';m.frequency.value=rate*rnd(.8,1.2);mg.gain.value=f*rasp;
 e.gain.setValueAtTime(0,T);e.gain.linearRampToValueAtTime(.5,T+d*.18);e.gain.linearRampToValueAtTime(.34,T+d*.6);e.gain.linearRampToValueAtTime(.0001,T+d);mouth.forEach((hz,i)=>{const q=ctx.createBiquadFilter(),z=ctx.createGain();q.type='bandpass';q.Q.value=6;q.frequency.setValueAtTime(hz,T);q.frequency.linearRampToValueAtTime(hz*open,T+d*.4);q.frequency.linearRampToValueAtTime(hz*.85,T+d);z.gain.value=[2.6,1.4,.5][i];e.connect(q);q.connect(z);z.connect(b);});
 if(breath)hiss(b,{d,f:mouth[1],f2:mouth[0],q:1.5,g:breath,a:d*.25});for(const q of [o,o2,m]){q.start(T);q.stop(T+d+.02);}}
const VOICE={walker:{f:78},runner:{f:128,d:.65,up:1.5,rasp:.3},crawler:{f:150,d:.5,up:1.3,rasp:.4,mouth:[700,1500,3000],breath:.35},bloater:{f:52,d:1.6,rasp:.35,rate:11,mouth:[340,760,1700],breath:.3},spitter:{f:92,d:.9,rasp:.5,rate:30,breath:.4},plated:{f:70,mouth:[300,820,1500]},screamer:{f:190,d:.9,up:1.6,mouth:[800,1500,3100],rasp:.22},brute:{f:44,d:1.5,g:1.3,mouth:[360,820,1900]},mascot:{f:48,d:1.7,g:1.3,mouth:[280,620,1400],rasp:.1},warden:{f:40,d:1.6,g:1.35,mouth:[300,700,1500],rasp:.3,rate:14},howler:{f:165,d:1.3,g:1.2,up:1.7,mouth:[760,1400,2900],rasp:.25}};
// crack, body, thump, tail length, action noise
const GUN={snub:{g:1.05,c:2900,b:5000,f:150,d:.18,t:.42},service:{g:.86,c:3200,b:5400,f:178,d:.13,t:.3},colonel:{g:1.1,c:2500,b:4700,f:122,d:.2,t:.46},anvil:{g:1.5,c:2200,b:4300,f:84,d:.3,t:.74},chatter:{g:.62,c:3700,b:5800,f:215,d:.08,t:.18},sawn:{g:1.7,c:1500,b:3100,f:62,d:.38,t:.7},boxer:{g:1.4,c:1900,b:3700,f:86,d:.27,t:.6},battle:{g:1.35,c:3300,b:5200,f:100,d:.24,t:.8},pistol:{g:.9,c:3000,b:5200,f:165,d:.15,t:.34},revolver:{g:1.35,c:2400,b:4600,f:105,d:.26,t:.62},shotgun:{g:1.45,c:1800,b:3600,f:82,d:.3,t:.7},double:{g:1.6,c:1700,b:3300,f:70,d:.36,t:.8},carbine:{g:1.15,c:3600,b:5600,f:125,d:.2,t:.6},smg:{g:.66,c:3400,b:5400,f:200,d:.09,t:.2},ar:{g:.92,c:3200,b:5600,f:145,d:.13,t:.34},lmg:{g:1.05,c:2500,b:4600,f:110,d:.16,t:.34}};
const S={
 // ---- guns ----
 shot(p,id){ducked(id==='smg'||id==='nailer'||id==='chatter'?.85:.62);if(id==='nailer'){const b=bus(p,.55,.25);hiss(b,{d:.05,f:2600,f2:900,q:.8,g:1});tone(b,{d:.06,f:340,f2:90,g:.9});hiss(b,{t:.03,d:.09,type:'highpass',f:5200,g:.22});click(b,.045,1900,.4);return;}
  const G=GUN[id],k=rnd(.94,1.06),b=bus(p,.6*G.g,.55,{hard:true});hiss(b,{d:.014,type:'highpass',f:G.c,g:1.3});hiss(b,{d:G.d,type:'lowpass',f:G.b*k,f2:240,g:1.3});tone(b,{d:G.d*.9,f:G.f*k,f2:34,g:1.5});hiss(b,{t:.012,d:G.d*2.2,type:'lowpass',f:1100*k,f2:110,g:.5,low:true});
  const tail=bus(p,.2*G.g,1.1);hiss(tail,{t:.03,d:G.t,type:'lowpass',f:1500,f2:160,g:.9,a:.02});const m=bus(p,.3,.1);click(m,G.d*.5+.03,2300,.5,.025);},
 dry(p){const b=bus(p,.5,.1);click(b,0,2600);click(b,.03,1700,.25);},magOut(p){const b=bus(p,.6,.2);click(b,0,1900);hiss(b,{t:.02,d:.1,f:2600,f2:900,g:.3});metal(b,{t:.02,d:.08,f:1500,g:.1,n:3});},
 magIn(p){const b=bus(p,.8,.25);hiss(b,{d:.06,f:900,f2:2200,g:.3});click(b,.045,1300,1,.05);tone(b,{t:.045,d:.07,f:230,f2:80,g:.7});metal(b,{t:.05,d:.1,f:1250,g:.12,n:3});},
 rack(p){const b=bus(p,.8,.25);hiss(b,{d:.07,f:1800,f2:900,g:.45});click(b,.07,1500,.8);tone(b,{t:.07,d:.05,f:210,f2:110,g:.4});hiss(b,{t:.13,d:.05,f:900,f2:2000,g:.4});click(b,.18,2100,1,.04);tone(b,{t:.18,d:.06,f:190,f2:80,g:.6});},
 slideBack(p){const b=bus(p,1.15,.2);hiss(b,{d:.06,f:1800,f2:800,g:.45});click(b,.05,1400,.7);metal(b,{t:.05,d:.07,f:1700,g:.08,n:3});},slideHome(p){const b=bus(p,.78,.2);hiss(b,{d:.04,f:900,f2:2200,g:.4});click(b,.03,2200,1,.04);tone(b,{t:.03,d:.06,f:210,f2:90,g:.5});},
 shell(p){const b=bus(p,.65,.2);hiss(b,{d:.04,f:700,f2:1500,g:.3});click(b,.03,1600,.6);tone(b,{t:.03,d:.05,f:320,f2:140,g:.4});},
 pin(p){const b=bus(p,.9,.15);metal(b,{d:.18,f:2500,g:.35,n:3});click(b,.05,3000,.3);},
 // ---- hitting things ----
 swing(p){const b=bus(p,.9,.1);hiss(b,{d:.24,f:320,f2:1300,q:1.4,g:.9,a:.09});},
 whack(p,k=1){const b=bus(p,.85*k,.3,{hard:true});timber(b,{d:.13,f:190,g:1});tone(b,{d:.13,f:120,f2:45,g:1});hiss(b,{d:.06,type:'lowpass',f:2200,f2:260,g:.7});},
 hit(p){const b=bus(p,.48,.15);hiss(b,{d:.07,type:'lowpass',f:rnd(1100,1700),f2:220,g:1});tone(b,{d:.08,f:rnd(130,170),f2:55,g:.7});},
 pop(p){const b=bus(p,.8,.3);hiss(b,{d:.13,type:'lowpass',f:3000,f2:220,g:1});tone(b,{d:.13,f:380,f2:55,g:.9});timber(b,{t:.01,d:.08,f:420,g:.5});},
 tap(){const b=bus(null,.2,0);hiss(b,{d:.03,f:2600,f2:1600,q:2,g:.9});},crack2(){const b=bus(null,.38,.05);hiss(b,{d:.04,type:'highpass',f:2200,f2:3600,g:.8});tone(b,{d:.08,type:'triangle',f:900,f2:300,g:.6});},
 wall(p){const b=bus(p,.34,.35);hiss(b,{d:.06,f:rnd(2400,3600),f2:800,g:.9});if(Math.random()<.3)tone(b,{t:.01,d:.22,f:rnd(1800,2600),f2:900,g:.12});for(let i=0;i<3;i++)hiss(b,{t:.05+i*.05,d:.03,f:1800,f2:900,g:.16});},
 clink(p,v=1){metal(bus(p,.2*Math.min(1.5,v),.25),{d:.16,f:rnd(1900,2800),g:.8,n:4});},thud(p,v=1){const b=bus(p,.34*Math.min(1.6,v*.5),.2);tone(b,{d:.11,f:120,f2:46,g:1});hiss(b,{d:.07,type:'lowpass',f:800,f2:160,g:.6});},
 smash(p){const b=bus(p,1.3,.35);hiss(b,{d:.2,type:'highpass',f:3200,f2:5000,g:.8});for(let i=0;i<9;i++)tone(b,{t:i*.028+Math.random()*.02,d:rnd(.05,.16),f:rnd(2300,5200),g:.14});},
 stab(p){const b=bus(p,1.1,.2);metal(b,{d:.14,f:1400,g:.35,n:4});hiss(b,{d:.07,type:'lowpass',f:1400,f2:300,g:.8});},
 block(p){const b=bus(p,.9,.3);timber(b,{d:.14,f:170,g:1});metal(b,{d:.12,f:700,g:.25,n:3});},
 boom(p){ducked(.3);const b=bus(p,1.5,1,{hard:true});hiss(b,{d:.05,type:'highpass',f:1600,g:1});hiss(b,{d:1,type:'lowpass',f:2200,f2:45,g:1.4});tone(b,{d:.75,f:88,f2:22,g:1.6});const r=bus(p,.5,.8);hiss(r,{t:.1,d:1.9,type:'lowpass',f:600,f2:60,g:1,a:.08,low:true});for(let i=0;i<8;i++)hiss(r,{t:.35+Math.random()*.8,d:.05,f:rnd(900,2400),f2:600,g:.2});},
 zap(p){const b=bus(p,.6,.6);for(let i=0;i<7;i++){hiss(b,{t:i*.045+Math.random()*.02,d:.035,f:rnd(2200,5200),q:2,g:.7});tone(b,{t:i*.045,d:.04,type:'square',f:rnd(90,160),g:.2});}tone(b,{d:.32,type:'sawtooth',f:118,f2:96,g:.28});},
 burst(p){const b=bus(p,1.05,.5,{hard:true});hiss(b,{d:.4,type:'lowpass',f:1500,f2:140,g:1.2});tone(b,{d:.24,f:210,f2:40,g:1});hiss(b,{t:.1,d:1.1,type:'highpass',f:2400,f2:1300,g:.2,a:.08});},
 crash(p){const b=bus(p,1.1,.7,{hard:true});metal(b,{d:.6,f:330,g:.7});hiss(b,{d:.35,type:'lowpass',f:2600,f2:120,g:1});tone(b,{d:.3,f:105,f2:30,g:1.1});for(let i=0;i<4;i++)metal(b,{t:.12+i*.09+Math.random()*.04,d:.16,f:rnd(700,1500),g:.2,n:3});},
 // ---- the dead ----
 groan(p,k=1,kind='walker',dying=false){const v=VOICE[kind]||VOICE.walker,d=(v.d||1.1)*rnd(.75,1.25);throat(p,{...v,d:dying?d*.7:d,f:v.f*rnd(.85,1.2),up:dying?1:v.up||rnd(1.1,1.45),end:dying?.45:.75,g:.75*k*(v.g||1)});},
 attack(p,kind){const v=VOICE[kind]||VOICE.walker;throat(p,{...v,d:.5,f:v.f*1.35,up:1.5,rasp:.34,g:1.05*(v.g||1)});S.swing(p);},
 roar(p){throat(p,{d:1.7,f:62,up:1.5,end:.6,rasp:.34,rate:27,mouth:[420,980,2300],open:1.5,g:1.7,breath:.3,echo:1});tone(bus(p,.7,.8),{d:1.3,f:58,f2:33,g:1,a:.15});},
 scream(p){throat(p,{d:1.5,f:330,up:1.9,end:1.3,rasp:.28,rate:41,mouth:[1100,2100,3600],open:1.3,g:1.25,breath:.35,echo:1.1});throat(p,{d:1.4,f:347,up:1.8,end:1.1,rasp:.2,rate:33,mouth:[900,1900,3300],g:.7,breath:0,echo:1});},
 hiss(p){const b=bus(p,.6,.3);hiss(b,{d:.45,f:3400,f2:1800,q:1.2,g:.9,a:.05});throat(p,{...VOICE.crawler,d:.4,g:.7});},
 spit(p){const b=bus(p,.75,.3);throat(p,{...VOICE.spitter,d:.35,g:.6});hiss(b,{t:.05,d:.16,type:'lowpass',f:1900,f2:400,g:1});tone(b,{t:.05,d:.12,f:260,f2:90,g:.6});},splat(p){const b=bus(p,.6,.25);hiss(b,{d:.14,type:'lowpass',f:1700,f2:240,g:1});for(let i=0;i<4;i++)tone(b,{t:.05+i*.04,d:.05,f:rnd(240,620),f2:160,g:.2});hiss(b,{t:.1,d:.7,type:'highpass',f:4200,f2:3000,g:.1,a:.1});},
 // ---- you ----
 hurt(){const b=bus(null,.75,.1,{hard:true});tone(b,{d:.22,f:105,f2:38,g:1.1});hiss(b,{d:.15,type:'lowpass',f:900,f2:140,g:.8});},
 down(){ducked(.15,2.5);const b=bus(null,.8,1);tone(b,{d:2.8,type:'sawtooth',f:147,f2:34,g:.24});tone(b,{d:3.2,f:73,f2:24,g:.9});hiss(b,{d:2.4,type:'lowpass',f:900,f2:60,g:.5,low:true});},
 gulp(){const b=bus(null,.6,.05);for(let i=0;i<3;i++){tone(b,{t:i*.2,d:.1,f:200,f2:400,g:.6});hiss(b,{t:i*.2+.05,d:.06,type:'lowpass',f:700,f2:300,g:.3});}hiss(b,{t:.7,d:.4,f:900,f2:500,q:.8,g:.16,a:.1});},
 step(p,run){const g=run?1.35:1,o={tile:[1300,.05,.34],stone:[950,.06,.38],plank:[520,.08,.4],dirt:[700,.1,.34]}[floor]||[1000,.06,.34],b=bus(p,.34*g*rnd(.8,1.15),.3);tone(b,{d:.06,f:rnd(85,110),f2:42,g:.9});hiss(b,{d:o[1],type:'lowpass',f:o[0]*rnd(.8,1.2),f2:200,g:o[2]*2});if(floor==='dirt')for(let i=0;i<4;i++)hiss(b,{t:.01+i*.018+Math.random()*.01,d:.02,f:rnd(1800,3800),q:2,g:.3});else hiss(b,{t:.05,d:.04,f:2400*rnd(.8,1.2),f2:1500,g:.14});if(Math.random()<.35)click(b,.03,rnd(2400,3400),.12);},
 pack(p){const b=bus(p,.5,.08);hiss(b,{d:.16,type:'lowpass',f:1500,f2:500,g:.9,a:.03});hiss(b,{t:.12,d:.05,f:2600,g:.4});tone(b,{t:.14,d:.05,f:150,f2:80,g:.6});},stomp(p){const b=bus(p,1,.8);tone(b,{d:.5,f:64,f2:26,g:1.7});hiss(b,{d:.35,type:'lowpass',f:260,f2:60,g:1.1,low:true});},howl(p){for(const k of [1,1.5])throat(p,{...VOICE.howler,d:2,f:150*k,up:1.9,end:.55,rasp:.3,open:1.5,g:1.1,breath:.35,echo:1});},
 grab(p){const b=bus(p,.34,.05);hiss(b,{d:.07,f:700,f2:1500,g:.6});tone(b,{d:.05,f:190,f2:110,g:.5});},
 // ---- the place ----
 wood(p){timber(bus(p,.8,.35),{d:.1,f:rnd(230,300),g:1});},crack(p){const b=bus(p,.9,.45);for(let i=0;i<5;i++)hiss(b,{t:i*.022+Math.random()*.012,d:.045,f:rnd(1000,2600),f2:600,g:.9});timber(b,{t:.05,d:.16,f:170,g:1});tone(b,{d:.3,type:'sawtooth',f:130,f2:75,g:.12});},
 build(p){const b=bus(p,.85,.35);for(const t of [0,.16,.3]){timber(b,{t,d:.09,f:260-t*200,g:.8});metal(b,{t,d:.1,f:1700,g:.16,n:3});}click(b,.44,1400,.7);},
 creak(p){const b=bus(p,.34,1),T=ctx.currentTime;for(let i=0;i<16;i++)tone(b,{t:i*.055+i*i*.0012,d:.05,type:'sawtooth',f:170+i*7+Math.random()*26,g:.12});},
 gust(){hiss(bus(null,.3,.5),{d:5,type:'bandpass',f:240,f2:560,q:.8,g:1,a:2.2,low:true});},drip(p){const b=bus(p,.24,1.4);tone(b,{d:.06,f:1300,f2:640,g:.6});tone(b,{t:.09,d:.05,f:1700,f2:900,g:.2});},
 sheet(p){const b=bus(p,.3,.8);metal(b,{d:1.4,f:rnd(130,210),g:.5,n:6});hiss(b,{d:.9,f:800,f2:300,q:.7,g:.2,a:.2});},far(p){hiss(bus(p,.5,1),{d:2.2,type:'lowpass',f:300,f2:70,g:1,a:.3,low:true});},
 // ---- buying and waves ----
 buy(p){const b=bus(p,.6,.35);for(let i=0;i<4;i++)metal(b,{t:i*.045+Math.random()*.01,d:.14,f:rnd(1500,2700),g:.3,n:3});timber(b,{t:.19,d:.09,f:210,g:.8});},no(p){const b=bus(p,.55,.15);timber(b,{d:.08,f:140,g:.8});timber(b,{t:.12,d:.1,f:110,g:.9});},
 scrap(p){metal(bus(p,.24,.25),{d:.18,f:rnd(1500,2300),g:.7,n:4});},part(p){const b=bus(p,.5,.4);click(b,0,1700,.8);metal(b,{t:.03,d:.4,f:880,g:.3,n:4});},
 tick(p){const b=bus(p,.3,.1);timber(b,{d:.04,f:700,g:.5});},bell(p){const b=bus(p,.7,.9);for(const t of [0,.17,.34]){metal(b,{t,d:1.5,f:1180,g:.5,n:6});click(b,t,3000,.3);}},
 done(){const b=bus(null,.5,.6);timber(b,{d:.1,f:180,g:.8});for(const [f,t] of [[146.8,.02],[220,.1],[293.7,.18]])pluck(b,f,t,.5,1.8);},
 wave(){ducked(.5,1.4);const b=bus(null,.7,1,{hard:true});tone(b,{d:2.6,f:55,f2:36,g:1,a:.02});for(const [f,t] of [[73.4,0],[77.8,0],[110,.03]])tone(b,{t,d:2.4,type:'sawtooth',f,f2:f*.97,g:.14,a:.25});metal(b,{d:2.2,f:160,g:.5,n:6});},
 clear(){const b=bus(null,.55,.9);[146.8,174.6,220,293.7].forEach((f,i)=>pluck(b,f,i*.14,.45,2.6));tone(b,{d:2.4,f:73.4,g:.35,a:.3});}
};
export const SOUNDS=Object.keys(S);const moaned=new Set();
export function sfx(name,p,...a){if(!ctx||ctx.state!=='running')return;try{S[name](p||null,...a);}catch(e){if(!moaned.has(name)){moaned.add(name);console.warn('sound '+name,e.message);}}}
function ducked(k,back=.5){if(!duck)return;const T=ctx.currentTime,g=duck.gain;g.cancelScheduledValues(T);g.setTargetAtTime(k,T,.01);g.setTargetAtTime(1,T+.06,back*.4);}

// ---------- music ----------
// Six layers that share one clock. The fight decides which of them you hear.
const bands={},strings=new Map();
/** A plucked wire, worked out once per pitch and kept. */
function wire(f){const k=Math.round(f*4);if(strings.has(k))return strings.get(k);const sr=ctx.sampleRate,N=Math.round(sr/f),L=Math.floor(sr*2.6),b=ctx.createBuffer(1,L,sr),d=b.getChannelData(0),r=new Float32Array(N);let lp=0;for(let i=0;i<N;i++){lp+=((Math.random()*2-1)-lp)*.55;r[i]=lp;}let j=0;for(let i=0;i<L;i++){const n=(j+1)%N,v=r[j];d[i]=v*Math.min(1,(L-i)/2000);r[j]=(v*.5+r[n]*.5)*.9965;j=n;}strings.set(k,b);return b;}
function pluck(to,f,t=0,g=.5,d=2,T=ctx.currentTime){const s=ctx.createBufferSource(),e=ctx.createGain(),q=ctx.createBiquadFilter();q.type='lowpass';q.frequency.value=2600;s.buffer=wire(f);e.gain.setValueAtTime(g*1.6,T+t);e.gain.exponentialRampToValueAtTime(.001,T+t+d);s.connect(q);q.connect(e);e.connect(to);s.start(T+t);s.stop(T+t+d);}
const hz=n=>440*Math.pow(2,(n-69)/12);// by key number
const ROOTS=[38,38,34,33,38,41,31,33],SCALE=[0,3,5,7,10,12,15];let next=0,step=0,riff=[],lone=null;
const makeRiff=()=>{riff=Array.from({length:8},(_,i)=>i%4===0?0:Math.random()<.55?pick([0,0,3,7,10,12]):null);};
/** mood: 'menu', 'rest' or 'fight'. heat runs from 0 to 1. */
export function music(mood,heat,boss,on=true){if(!ctx||ctx.state!=='running')return;const T=ctx.currentTime,F=mood==='fight',want={air:on?F?.5:.62:0,pulse:on&&F?.25+heat*.55:0,drums:on&&F&&(heat>.18||boss)?.35+heat*.6:0,strings:on&&F&&(heat>.45||boss)?.5:0,dread:on&&F&&(boss||heat>.8)?.55:0,lone:on&&!F?.6:0};for(const k in want)bands[k].gain.setTargetAtTime(want[k],T,want[k]?.5:.9);if(!on){next=0;return;}
 if(next<T)next=T+.05;const bpm=F?96+heat*26+(boss?8:0):72;while(next<T+.16){note(step++,next-T,60/bpm/4,F,heat,boss);next+=60/bpm/4;}}
function note(n,t,len,F,heat,boss){const s=n%16,bar=Math.floor(n/16),root=ROOTS[bar%8],f=hz(root);if(n%128===0||!riff.length)makeRiff();
 if(s===0&&bar%2===0){const d=len*32;for(const [k,g] of [[1,.16],[1.5,.09],[2.003,.07],[F&&boss?2.119:2.378,.05]]){tone(bands.air,{t,d,type:'triangle',f:f*k,g,a:d*.35});tone(bands.air,{t,d,type:'sine',f:f*k*1.004,g,a:d*.4});}hiss(bands.air,{t,d,f:420,f2:700,q:3,g:.05,a:d*.4,low:true});}
 if(!F){// one wire guitar, taking its time
  if(s%4===0&&(s===0||Math.random()<.42)){const d=s===0?0:pick(SCALE);lone=root+12+d;pluck(bands.lone,hz(lone),t+Math.random()*.02,.42,2.5);if(s===0)pluck(bands.lone,f*1,t,.5,2.6);if(Math.random()<.22)pluck(bands.lone,hz(lone+(Math.random()<.5?-2:3)),t+len*2,.26,2);}return;}
 if(s%2===0){const r=riff[(s/2)%8];if(r!=null){const q=hz(root+(r>=10?r-12:r));tone(bands.pulse,{t,d:len*1.7,type:'sawtooth',f:q,g:.13+heat*.07,a:.006});tone(bands.pulse,{t,d:len*1.8,f:q,g:.4,a:.004});}}
 // oil drums, pipes and a boot on a plank
 const kick=s===0||s===8||(heat>.5&&(s===6||s===14))||(boss&&s%4===0);if(kick){tone(bands.drums,{t,d:.3,f:120,f2:36,g:1});hiss(bands.drums,{t,d:.02,f:1800,g:.4});}
 if(s===4||s===12){timber(bands.drums,{t,d:.13,f:250,g:.55});hiss(bands.drums,{t,d:.13,f:1900,f2:900,q:.7,g:.55});}if(heat>.35&&s%2===0)hiss(bands.drums,{t,d:s%4===2?.07:.03,type:'highpass',f:6200,g:s%4===2?.2:.12});
 if((s===7&&bar%2)||(s===11&&heat>.6))metal(bands.drums,{t,d:.35,f:[330,392,440][bar%3],g:.28});if(bar%4===3&&s>11)tone(bands.drums,{t,d:.16,f:170-(s-12)*18,f2:60,g:.7});
 const a=[0,7,12,7,15,12,10,7][(s>>1)%8];if(s%2===0)pluck(bands.strings,hz(root+24+a),t,.28,.7);
 if(s===0||s===10)for(const k of [1,1.0595,1.5])tone(bands.dread,{t,d:len*(s?5:8),type:'sawtooth',f:f*k,f2:f*k*.985,g:.13,a:.04});}
let farT=6;
/** The building and the weather, now and then. */
export function ambience(dt,p){if(!ctx||ctx.state!=='running')return;farT-=dt;if(farT>0)return;farT=rnd(4,12);const a=Math.random()*6.28,r=rnd(6,13),at={x:p.x+Math.cos(a)*r,y:where.open?1.5:2.8,z:p.z+Math.sin(a)*r},k=Math.random();sfx(k<.2?'creak':k<.42?'sheet':k<.6?'gust':k<.72?'far':k<.86&&!where.open?'drip':'groan',k>=.86||where.open&&k>=.72?{...at,y:1}:at,...(k>=.72&&(k>=.86||where.open)?[.3]:[]));}
export function heart(low,dt){if(!ctx||!low)return;beat-=dt;if(beat<=0){beat=1-.35*low;const b=bus(null,.6*low,0);tone(b,{d:.12,f:62,f2:38,g:1});tone(b,{t:.17,d:.13,f:54,f2:34,g:.8});}}
/** For tests: how loud the mix is right now, 0 to 1. */
let meter;export function level(){if(!ctx)return 0;if(!meter){meter=ctx.createAnalyser();meter.fftSize=2048;out.connect(meter);}const a=new Float32Array(2048);meter.getFloatTimeDomainData(a);return Math.sqrt(a.reduce((n,v)=>n+v*v,0)/2048);}
