// Every sound is made here with Web Audio. Positions are in world metres.
let ctx,out,verb,noiseBuf,amb,vol=.8,beat=0;
const arcade=()=>{try{const v=JSON.parse(localStorage.getItem('rhetts-arcade-settings-v1')||'{}').volume;return Number.isFinite(v)?Math.max(0,Math.min(1,v)):1;}catch{return 1;}};
export function startAudio(){
 if(ctx){if(ctx.state!=='running')ctx.resume().catch(()=>{});return;}
 const A=window.AudioContext||window.webkitAudioContext;if(!A)return;ctx=new A();ctx.resume?.().catch?.(()=>{});
 const comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=5;out=ctx.createGain();out.connect(comp);comp.connect(ctx.destination);setVolume(vol);
 noiseBuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);const d=noiseBuf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const ir=ctx.createBuffer(2,ctx.sampleRate*1.3,ctx.sampleRate);for(let c=0;c<2;c++){const e=ir.getChannelData(c);for(let i=0;i<e.length;i++)e[i]=(Math.random()*2-1)*Math.pow(1-i/e.length,3.2);}verb=ctx.createConvolver();verb.buffer=ir;const vg=ctx.createGain();vg.gain.value=.34;verb.connect(vg);vg.connect(out);
 // night air and a far hum
 amb=ctx.createGain();amb.gain.value=.05;amb.connect(out);const n=ctx.createBufferSource();n.buffer=noiseBuf;n.loop=true;const f=ctx.createBiquadFilter();f.type='lowpass';f.frequency.value=420;n.connect(f);f.connect(amb);n.start();
 const lfo=ctx.createOscillator(),lg=ctx.createGain();lfo.frequency.value=.09;lg.gain.value=180;lfo.connect(lg);lg.connect(f.frequency);lfo.start();
 for(const [hz,g] of [[49,.35],[73.6,.16]]){const o=ctx.createOscillator(),q=ctx.createGain();o.type='triangle';o.frequency.value=hz;q.gain.value=g;o.connect(q);q.connect(amb);o.start();}
}
export function setVolume(v){vol=v;if(out)out.gain.value=vol*arcade();}
export function suspendAudio(s){if(ctx)s?ctx.suspend().catch(()=>{}):ctx.resume().catch(()=>{});}
export function listen(p,f,u){if(!ctx)return;const l=ctx.listener,t=ctx.currentTime;if(l.positionX){const s=(k,v)=>l[k].setTargetAtTime(v,t,.02);s('positionX',p.x);s('positionY',p.y);s('positionZ',p.z);s('forwardX',f.x);s('forwardY',f.y);s('forwardZ',f.z);s('upX',u.x);s('upY',u.y);s('upZ',u.z);}else{l.setPosition(p.x,p.y,p.z);l.setOrientation(f.x,f.y,f.z,u.x,u.y,u.z);}}
function bus(p,gain,wet=.5){const g=ctx.createGain();g.gain.value=gain;let to=g;if(p){const n=ctx.createPanner();n.panningModel='HRTF';n.distanceModel='inverse';n.refDistance=1.6;n.rolloffFactor=1.1;if(n.positionX){n.positionX.value=p.x;n.positionY.value=p.y;n.positionZ.value=p.z;}else n.setPosition(p.x,p.y,p.z);g.connect(n);to=n;}to.connect(out);if(wet){const w=ctx.createGain();w.gain.value=wet;to.connect(w);w.connect(verb);}return g;}
function hiss(to,{t=0,d=.1,type='bandpass',f=1000,f2=f,q=1,g=1,a=.001}){const s=ctx.createBufferSource(),b=ctx.createBiquadFilter(),e=ctx.createGain(),T=ctx.currentTime+t;s.buffer=noiseBuf;s.loop=true;b.type=type;b.Q.value=q;b.frequency.setValueAtTime(f,T);b.frequency.exponentialRampToValueAtTime(Math.max(20,f2),T+d);e.gain.setValueAtTime(0,T);e.gain.linearRampToValueAtTime(g,T+a);e.gain.exponentialRampToValueAtTime(.0008,T+d);s.connect(b);b.connect(e);e.connect(to);s.start(T,Math.random());s.stop(T+d+.02);}
function tone(to,{t=0,d=.1,type='sine',f=200,f2=f,g=1,a=.002}){const o=ctx.createOscillator(),e=ctx.createGain(),T=ctx.currentTime+t;o.type=type;o.frequency.setValueAtTime(f,T);o.frequency.exponentialRampToValueAtTime(Math.max(10,f2),T+d);e.gain.setValueAtTime(0,T);e.gain.linearRampToValueAtTime(g,T+a);e.gain.exponentialRampToValueAtTime(.0008,T+d);o.connect(e);e.connect(to);o.start(T);o.stop(T+d+.02);}
const GUN={pistol:[1.0,170,.16],revolver:[1.5,110,.3],shotgun:[1.6,85,.34],carbine:[1.25,130,.24],smg:[.72,210,.1],ar:[1,150,.15],lmg:[1.15,115,.17],double:[1.8,72,.4],nailer:[.5,320,.07]};
const click=(b,t,f,g=.5,d=.03)=>{hiss(b,{t,d,f,f2:f*.7,q:3,g});tone(b,{t,d:d*.8,type:'square',f:f*.35,f2:f*.2,g:g*.25});};
const S={
 roar(p){const b=bus(p,1.5,.9);S.groan(p,2.2);tone(b,{d:1.5,type:'sawtooth',f:92,f2:44,g:.5,a:.12});tone(b,{d:1.4,type:'sawtooth',f:97,f2:47,g:.4,a:.1});hiss(b,{d:1.3,type:'bandpass',f:600,f2:240,q:2,g:.7,a:.15});},
 crash(p){const b=bus(p,1.2,.7);hiss(b,{d:.4,type:'lowpass',f:2400,f2:120,g:1});tone(b,{d:.35,f:110,f2:32,g:1.1});for(let i=0;i<5;i++)hiss(b,{t:.08+i*.06,d:.07,f:1700-i*200,f2:500,g:.5});},
 burst(p){const b=bus(p,1,.5);hiss(b,{d:.45,type:'lowpass',f:1400,f2:160,g:1.1});tone(b,{d:.22,f:240,f2:45,g:.9});hiss(b,{t:.12,d:1,type:'highpass',f:2600,f2:1500,g:.16,a:.1});},
 swarm(){const b=bus(null,.5,1);for(let i=0;i<22;i++)hiss(b,{t:i*.07+Math.random()*.04,d:.05,f:1800+Math.random()*1500,f2:900,q:4,g:.5});tone(b,{d:2.4,type:'sawtooth',f:58,f2:87,g:.3,a:.9});},
 static(p,k=1){const b=bus(p,.5*k,.3);hiss(b,{d:1.1*k,type:'bandpass',f:1700,f2:2600,q:.8,g:.5,a:.05});for(let i=0;i<5*k;i++)tone(b,{t:.25+i*.19+Math.random()*.05,d:.13,type:'sawtooth',f:170+Math.random()*120,f2:140,g:.22,a:.02});tone(b,{t:.05,d:.3,type:'sine',f:1900,f2:500,g:.12});},
 part(p){const b=bus(p,.55,.5);click(b,0,1700,.8);[220,330,440].forEach((f,i)=>tone(b,{t:.05+i*.09,d:.8,type:'triangle',f,g:.28}));},ping(p){tone(bus(p,.16,.3),{d:.05,type:'triangle',f:980,f2:940,g:.7});},
 horn(p){const b=bus(p,1.6,1);for(const [t,d] of [[0,.5],[.65,1.3]])for(const f of [185,233,277])tone(b,{t,d,type:'sawtooth',f,f2:f*.985,g:.28,a:.04});},
 medal(){const b=bus(null,.42,.7);click(b,0,2400,.7);[294,370,440,587].forEach((f,i)=>tone(b,{t:.04+i*.085,d:1.1,type:'triangle',f,g:.26}));},
 win(){const b=bus(null,.55,1);[[147,0],[220,0],[185,.5],[294,.5],[220,1],[370,1],[294,1.6],[440,1.6]].forEach(([f,t])=>tone(b,{t,d:2.6,type:'triangle',f,g:.22,a:.05}));tone(b,{d:3.4,f:73,f2:72,g:.5,a:.2});},
 engine(p,dt){engT-=dt;if(engT>0)return;engT=.16;const b=bus(p,.8,.2);tone(b,{d:.2,type:'sawtooth',f:46+Math.random()*5,f2:42,g:.5,a:.03});hiss(b,{d:.19,type:'lowpass',f:260,f2:200,g:.5,a:.04});},
 creak(p){const b=bus(p,.4,1);tone(b,{d:1.1,type:'sawtooth',f:190+Math.random()*120,f2:130,g:.12,a:.4});hiss(b,{d:1.2,type:'bandpass',f:900,f2:420,q:9,g:.7,a:.4});},gust(){hiss(bus(null,.16,.5),{d:4,type:'bandpass',f:260,f2:520,q:.9,g:1,a:1.7});},drip(p){tone(bus(p,.22,1),{d:.07,f:1500,f2:620,g:.6});},
 tap(){const b=bus(null,.22,0);hiss(b,{d:.03,f:2600,f2:1600,q:2,g:.9});},crack2(){const b=bus(null,.4,.05);hiss(b,{d:.05,type:'highpass',f:2200,f2:3600,g:.8});tone(b,{d:.07,type:'triangle',f:900,f2:300,g:.6});},
 shot(p,id){if(id==='blaster'){const b=bus(p,.5,.7);tone(b,{d:.3,type:'sawtooth',f:1500,f2:160,g:.5});tone(b,{d:.34,type:'square',f:2400,f2:300,g:.2});hiss(b,{d:.2,f:3000,f2:500,g:.4});return;}const [g,f,d]=GUN[id],b=bus(p,.62*g,.55);hiss(b,{d:.018,type:'highpass',f:2500,g:1});hiss(b,{d,type:'lowpass',f:5200,f2:260,g:1.1});tone(b,{d:d*.9,f,f2:38,g:1.1});hiss(b,{t:.02,d:d*2.3,type:'lowpass',f:900,f2:120,g:.34});},
 dry(p){click(bus(p,.5,.1),0,2600);},magOut(p){const b=bus(p,.6,.2);click(b,0,1900);hiss(b,{t:.02,d:.09,f:2600,f2:900,g:.25});},
 magIn(p){const b=bus(p,.75,.25);hiss(b,{d:.06,f:900,f2:2200,g:.25});click(b,.045,1300,.9,.05);tone(b,{t:.045,d:.06,f:220,f2:90,g:.5});},
 rack(p){const b=bus(p,.75,.25);hiss(b,{d:.07,f:1800,f2:900,g:.4});click(b,.07,1500,.8);hiss(b,{t:.13,d:.05,f:900,f2:2000,g:.35});click(b,.18,2100,.9,.04);},
 slideBack(p){const b=bus(p,.7,.2);hiss(b,{d:.06,f:1800,f2:800,g:.4});click(b,.05,1400,.7);},slideHome(p){const b=bus(p,.75,.2);hiss(b,{d:.04,f:900,f2:2200,g:.35});click(b,.03,2200,.9,.04);},
 shell(p){const b=bus(p,.65,.2);click(b,0,1600,.6);tone(b,{d:.05,f:320,f2:140,g:.35});},
 swing(p){hiss(bus(p,.35,.1),{d:.2,f:400,f2:1500,q:1.6,g:.7,a:.07});},
 whack(p,k=1){const b=bus(p,.8*k,.3);tone(b,{d:.14,f:190,f2:55,g:1});hiss(b,{d:.07,type:'lowpass',f:2600,f2:300,g:.8});tone(b,{d:.05,type:'triangle',f:620,f2:240,g:.35});},
 hit(p){const b=bus(p,.42,.15);hiss(b,{d:.07,type:'lowpass',f:1500,f2:240,g:1});tone(b,{d:.07,f:150,f2:60,g:.6});},pop(p){const b=bus(p,.75,.3);hiss(b,{d:.16,type:'lowpass',f:3200,f2:200,g:1});tone(b,{d:.12,f:420,f2:60,g:.8});},
 wall(p){const b=bus(p,.3,.3);hiss(b,{d:.05,f:3200,f2:900,g:.8});},
 clink(p,v=1){const b=bus(p,.1*Math.min(1.5,v),.2);tone(b,{d:.09,type:'triangle',f:2600+Math.random()*900,f2:2200,g:.8});},thud(p,v=1){const b=bus(p,.3*Math.min(1.6,v*.5),.2);tone(b,{d:.1,f:130,f2:50,g:1});hiss(b,{d:.05,type:'lowpass',f:900,f2:200,g:.5});},
 smash(p){const b=bus(p,.5,.3);hiss(b,{d:.25,type:'highpass',f:3000,f2:5000,g:.7});for(let i=0;i<5;i++)tone(b,{t:i*.02,d:.12,type:'triangle',f:2200+Math.random()*2600,g:.18});},
 boom(p){const b=bus(p,1.5,.9);hiss(b,{d:.9,type:'lowpass',f:1900,f2:50,g:1.2});tone(b,{d:.6,f:95,f2:24,g:1.3});},
 zap(p){const b=bus(p,.7,.8);for(let i=0;i<5;i++)tone(b,{t:i*.05,d:.14,type:'sawtooth',f:300+Math.random()*1400,f2:120,g:.3});hiss(b,{d:.4,f:2500,f2:400,g:.4});},
 groan(p,k=1){const b=bus(p,.75*k,.4),T=ctx.currentTime,d=.7+Math.random()*.9,f=62+Math.random()*45,o=ctx.createOscillator(),m=ctx.createOscillator(),mg=ctx.createGain(),e=ctx.createGain();o.type='sawtooth';o.frequency.setValueAtTime(f,T);o.frequency.linearRampToValueAtTime(f*(1.15+Math.random()*.4),T+d*.4);o.frequency.linearRampToValueAtTime(f*.75,T+d);m.frequency.value=17+Math.random()*14;mg.gain.value=f*.16;m.connect(mg);mg.connect(o.frequency);e.gain.setValueAtTime(0,T);e.gain.linearRampToValueAtTime(.6,T+d*.25);e.gain.linearRampToValueAtTime(.0001,T+d);o.connect(e);for(const [hz,g] of [[480+Math.random()*160,1],[1050+Math.random()*250,.5],[2400,.16]]){const q=ctx.createBiquadFilter(),z=ctx.createGain();q.type='bandpass';q.frequency.value=hz;q.Q.value=5;z.gain.value=g*2.4;e.connect(q);q.connect(z);z.connect(b);}hiss(b,{d,f:900,f2:500,g:.09,a:d*.3});o.start(T);m.start(T);o.stop(T+d);m.stop(T+d);},
 attack(p){S.groan(p,1.3);S.swing(p);},hurt(){const b=bus(null,.7,.1);tone(b,{d:.2,f:110,f2:45,g:1});hiss(b,{d:.16,type:'lowpass',f:900,f2:150,g:.7});},block(p){S.whack(p,.7);},
 wood(p){const b=bus(p,.75,.35);tone(b,{d:.09,type:'triangle',f:260+Math.random()*80,f2:110,g:1});hiss(b,{d:.05,f:1500,f2:500,g:.6});},crack(p){const b=bus(p,.8,.4);for(let i=0;i<4;i++)hiss(b,{t:i*.03,d:.06,f:1800-i*250,f2:500,g:.8});tone(b,{d:.14,type:'triangle',f:200,f2:70,g:.8});},
 shutter(p){const b=bus(p,.7,.6);for(let i=0;i<14;i++)click(b,i*.05,900+i*60,.45);hiss(b,{d:.8,f:500,f2:1400,g:.3,a:.1});},
 buy(p){const b=bus(p,.55,.35);click(b,0,1100,.8);tone(b,{t:.03,d:.16,type:'triangle',f:2350,f2:2280,g:.3});tone(b,{t:.09,d:.2,type:'triangle',f:2900,f2:2820,g:.22});click(b,.16,700,.7,.06);},no(p){const b=bus(p,.45,.1);tone(b,{d:.12,type:'square',f:160,g:.25});tone(b,{t:.14,d:.16,type:'square',f:120,g:.25});},
 tick(p){tone(bus(p,.25,.1),{d:.04,type:'square',f:1200,g:.3});},gulp(){const b=bus(null,.6,.05);for(let i=0;i<3;i++)tone(b,{t:i*.17,d:.1,f:210,f2:420,g:.6});hiss(b,{t:.5,d:.35,type:'highpass',f:4000,g:.1});},
 power(p){const b=bus(p,1,1);tone(b,{d:.3,f:70,f2:40,g:1});tone(b,{t:.25,d:1.9,type:'sawtooth',f:40,f2:240,g:.22,a:.6});click(b,0,500,1,.12);for(let i=0;i<6;i++)hiss(b,{t:.5+i*.23+Math.random()*.1,d:.06,type:'highpass',f:3500,g:.35});tone(b,{t:1.5,d:1.8,type:'sawtooth',f:100,f2:98,g:.12,a:.3});},
 round(){const b=bus(null,.55,1);[[110,0],[130.8,.35],[103.8,.7],[98,1.2]].forEach(([f,t])=>{tone(b,{t,d:1.5,type:'sawtooth',f,g:.17,a:.03});tone(b,{t,d:1.7,type:'triangle',f:f*2,g:.2,a:.02});});tone(b,{d:2,f:55,f2:41,g:.6,a:.05});},
 clear(){const b=bus(null,.45,.9);[147,175,220].forEach((f,i)=>tone(b,{t:i*.3,d:1.9,type:'triangle',f,g:.3}));},
 drop(p){const b=bus(p,.5,.6);[196,294,392].forEach((f,i)=>tone(b,{t:i*.05,d:1,type:'triangle',f,f2:f*.99,g:.3}));},grab(p){const b=bus(p,.3,.05);hiss(b,{d:.05,f:800,f2:1600,g:.5});tone(b,{d:.04,f:200,f2:120,g:.4});},
 down(){const b=bus(null,.8,1);tone(b,{d:2.6,type:'sawtooth',f:196,f2:36,g:.3});tone(b,{d:3,f:80,f2:28,g:.8});},step(p){const b=bus(p,.13,.1);hiss(b,{d:.07,type:'lowpass',f:500,f2:150,g:1});},pin(p){const b=bus(p,.5,.1);tone(b,{d:.12,type:'triangle',f:3100,f2:2600,g:.4});},
 claw(p){const b=bus(p,.45,.5);for(let i=0;i<16;i++)tone(b,{t:i*.17,d:.13,type:'square',f:[440,523,494,392,440,349,330,294][i%8]*(.985+Math.random()*.03),g:.07});}
};
export function sfx(name,p,...a){if(!ctx||ctx.state!=='running')return;try{S[name]?.(p||null,...a);}catch{}}
let engT=0,beatT=0,step=0,far=6;const BASS=[55,55,65.4,51.9,55,49,46.2,51.9];
/** A low pulse under the fight. level runs from 0 (quiet) to 1 (swamped); last is the stand before the truck. */
export function music(level,dt,last=false){if(!ctx||ctx.state!=='running')return;beatT-=dt;if(beatT>0)return;const bpm=last?126:72+level*40;beatT=Math.min(.6,30/bpm);const s=step++%16,bar=Math.floor((step-1)/16)%8,b=bus(null,.3,.35),f=BASS[bar];
 if(s%8===0)tone(b,{d:.3,f:74,f2:34,g:.5+level*.5});if((level>.35||last)&&s%8===5)tone(b,{d:.16,f:92,f2:46,g:.45});
 if(level>.25&&s%2===0||last)tone(b,{d:.22,type:'sawtooth',f:f*(s%8===6?1.5:1),g:.06+level*.1,a:.012});if(s===0)for(const k of [1,1.5,last?1.189:2.005])tone(b,{d:60/bpm*8,type:'triangle',f:f*2*k,g:.07,a:1.1});
 if((level>.6||last)&&s%2)hiss(b,{d:.045,type:'highpass',f:5200,g:.13});if(last&&s%16>11)hiss(b,{d:.09,f:420,f2:200,q:1.5,g:.8});if(!last&&s===10&&Math.random()<.5)tone(b,{d:2.6,type:'triangle',f:f*[4,4.76,5.66][Math.floor(Math.random()*3)],g:.06,a:.02});}
/** The building and the weather, now and then. */
export function ambience(dt,p){if(!ctx||ctx.state!=='running')return;far-=dt;if(far>0)return;far=5+Math.random()*9;const at={x:p.x+(Math.random()-.5)*16,y:2.6,z:p.z+(Math.random()-.5)*16},k=Math.random();try{if(k<.35)S.creak(at);else if(k<.6)S.gust();else if(k<.82)S.drip(at);else S.groan({...at,y:1},.35);}catch{}}
export function heart(low,dt){if(!ctx||!low)return;beat-=dt;if(beat<=0){beat=1-.35*low;const b=bus(null,.55*low,0);tone(b,{d:.11,f:62,f2:40,g:1});tone(b,{t:.17,d:.12,f:54,f2:36,g:.8});}}
