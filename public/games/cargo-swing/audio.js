const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const hz=m=>440*2**((m-69)/12);

// An original, lightly swung harbor tune. Everything is created after a gesture.
export class GameAudio{
 constructor(){this.effects=true;this.music=true;this.active=false;this.voices=new Map();this.beat=0;this.nextBeat=0;this.lastCreak=-100;this.lastStorm=-100;}
 unlock(){try{if(!this.ctx||this.ctx.state==='closed')this.build();const resume=this.ctx?.resume();if(resume?.catch)resume.catch(()=>{});}catch{}}
 build(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;
  const c=this.ctx=new Audio(),master=this.master=c.createGain(),limiter=c.createDynamicsCompressor();master.gain.value=.58;limiter.threshold.value=-18;limiter.knee.value=15;limiter.ratio.value=4;limiter.attack.value=.005;limiter.release.value=.18;master.connect(limiter);limiter.connect(c.destination);this.limiter=limiter;
  this.fx=c.createGain();this.song=c.createGain();this.ambience=c.createGain();this.motorGain=c.createGain();this.fx.connect(master);this.song.connect(master);this.ambience.connect(this.fx);this.motorGain.connect(this.fx);this.ambience.gain.value=0;this.motorGain.gain.value=0;
  this.noise=c.createBuffer(1,Math.ceil(c.sampleRate*2),c.sampleRate);const samples=this.noise.getChannelData(0);for(let i=0;i<samples.length;i++)samples[i]=Math.random()*2-1;
  const sea=this.sea=c.createBufferSource(),seaFilter=this.seaFilter=c.createBiquadFilter();sea.buffer=this.noise;sea.loop=true;seaFilter.type='lowpass';seaFilter.frequency.value=430;seaFilter.Q.value=.4;sea.connect(seaFilter);seaFilter.connect(this.ambience);sea.start();
  this.motor=c.createOscillator();this.motor.type='triangle';this.motor.frequency.value=62;this.motor.connect(this.motorGain);this.motor.start();this.nextBeat=0;this.setOptions(this.effects,this.music);
 }
 setOptions(effectsEnabled,musicEnabled){
  this.effects=!!effectsEnabled;this.music=!!musicEnabled;if(!this.ctx)return;const now=this.ctx.currentTime;
  this.fx.gain.setTargetAtTime(this.active&&this.effects?1:0,now,.035);this.song.gain.setTargetAtTime(this.active&&this.music?1:0,now,.07);
  if(!this.effects)this.stopVoices('fx');if(!this.music){this.stopVoices('music');this.nextBeat=0;}else if(this.active&&!this.nextBeat)this.nextBeat=now+.04;
 }
 setActive(active){
  active=!!active;const changed=this.active!==active;this.active=active;if(!this.ctx)return;
  const now=this.ctx.currentTime;this.fx.gain.setTargetAtTime(active&&this.effects?1:0,now,.025);this.song.gain.setTargetAtTime(active&&this.music?1:0,now,.09);
  if(!active){this.motorGain.gain.setTargetAtTime(0,now,.025);this.ambience.gain.setTargetAtTime(0,now,.045);this.stopVoices();this.nextBeat=0;}
  else if(changed||!this.nextBeat)this.nextBeat=now+.05;
 }
 stopVoices(group){for(const [source,v]of this.voices){if(group&&v.group!==group)continue;try{source.stop(this.ctx.currentTime+.045);}catch{}this.voices.delete(source);}}
 register(source,nodes,group){
  const count=[...this.voices.values()].filter(v=>v.group===group).length;
  if(count>=(group==='music'?32:20)){const oldest=[...this.voices].find(([,v])=>v.group===group);if(oldest){try{oldest[0].stop();}catch{}this.voices.delete(oldest[0]);}}
  this.voices.set(source,{group,nodes});source.onended=()=>{this.voices.delete(source);for(const node of nodes)try{node.disconnect();}catch{}};
 }
 tone(from,to,length,volume=.1,delay=0,type='sine',group='fx',pan=0,attack=.005){
  const c=this.ctx;if(!c||c.state!=='running'||!this.active||(group==='fx'?!this.effects:!this.music))return;
  const at=c.currentTime+Math.max(0,delay),osc=c.createOscillator(),gain=c.createGain(),p=c.createStereoPanner();osc.type=type;osc.frequency.setValueAtTime(Math.max(20,from),at);osc.frequency.exponentialRampToValueAtTime(Math.max(20,to),at+length);p.pan.value=clamp(pan,-1,1);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+Math.min(length*.25,attack));gain.gain.exponentialRampToValueAtTime(.0001,at+length);osc.connect(gain);gain.connect(p);p.connect(group==='music'?this.song:this.fx);this.register(osc,[osc,gain,p],group);osc.start(at);osc.stop(at+length+.02);
 }
 hit(length=.1,volume=.1,frequency=900,delay=0,group='fx',pan=0){
  const c=this.ctx;if(!c||c.state!=='running'||!this.active||(group==='fx'?!this.effects:!this.music))return;
  const at=c.currentTime+Math.max(0,delay),source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),p=c.createStereoPanner();source.buffer=this.noise;source.loop=length>1.8;filter.type='bandpass';filter.frequency.value=frequency;filter.Q.value=.65;p.pan.value=clamp(pan,-1,1);gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(Math.max(.0002,volume),at+.006);gain.gain.exponentialRampToValueAtTime(.0001,at+length);source.connect(filter);filter.connect(gain);gain.connect(p);p.connect(group==='music'?this.song:this.fx);this.register(source,[source,filter,gain,p],group);source.start(at,Math.random()*.15);source.stop(at+length+.02);
 }
 // A low ship's horn: two detuned saws through a lowpass.
 horn(delay=0,length=1.3){const c=this.ctx;if(!c||c.state!=='running'||!this.active||!this.effects)return;const at=c.currentTime+delay,f=c.createBiquadFilter(),gain=c.createGain();f.type='lowpass';f.frequency.value=420;gain.gain.setValueAtTime(.0001,at);gain.gain.exponentialRampToValueAtTime(.12,at+.12);gain.gain.setValueAtTime(.12,at+length-.25);gain.gain.exponentialRampToValueAtTime(.0001,at+length);f.connect(gain);gain.connect(this.fx);for(const hz of[92,92.8,138.5]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=hz;o.connect(f);this.register(o,[o],'fx');o.start(at);o.stop(at+length+.05);}setTimeout(()=>{try{f.disconnect();gain.disconnect();}catch{}},(delay+length+.3)*1000);}
 gull(){const pan=Math.random()*1.4-.7;for(let i=0;i<3;i++)this.tone(1500+Math.random()*200,900,.16,.018,i*.19,'triangle','fx',pan,.02);}
 event(name,game={}){
  if(!this.ctx||!this.active||!this.effects)return;const pan=clamp(((game.crate?.x??game.x??480)-480)/600,-.8,.8),mass=game.cargo?.mass||1;
  if(name==='release'){this.hit(.06,.12,2600,0,'fx',pan);this.tone(520,300,.09,.07,.01,'triangle','fx',pan);this.tone(1200,1600,.05,.02,0,'square','fx',pan);}
  else if(name==='land'){this.tone(140/Math.sqrt(mass),58,.22,.26,0,'sine','fx',pan);this.hit(.08,.24,520,0,'fx',pan);this.tone(1180,940,.12,.03,.005,'square','fx',pan);this.tone(1770,1400,.18,.022,.01,'triangle','fx',pan);this.hit(.18,.05,3200,.02,'fx',pan);const n=game.delivered||0;if(n&&n%5===0)for(const [i,m]of[72,76,79].entries())this.tone(hz(m),hz(m),.22,.05,.12+i*.07,'triangle');}
  else if(name==='perfect'){for(const [i,m]of[84,91].entries())this.tone(hz(m),hz(m)*1.002,.35,.055,.05+i*.08,'sine','fx',pan);this.tone(hz(96),hz(96),.4,.02,.2,'triangle','fx',pan);}
  else if(name==='miss'){this.hit(.7,.32,900,0,'fx',pan);this.hit(.5,.18,260,.05,'fx',pan);this.tone(240,50,.3,.12,0,'sine','fx',pan);for(let i=0;i<4;i++)this.tone(500+i*160,900+i*200,.06,.03,.2+i*.07,'sine','fx',pan);}
  else if(name==='creak'){const now=this.ctx.currentTime;if(now-this.lastCreak<1.6)return;this.lastCreak=now;this.tone(61,95,.68,.09,0,'triangle','fx',pan,.06);this.tone(240,180,.5,.02,.05,'sawtooth','fx',pan,.08);this.hit(.5,.06,360,0,'fx',pan);}
  else if(name==='storm'){const now=this.ctx.currentTime;if(now-this.lastStorm<6)return;this.lastStorm=now;this.horn(0,1.1);this.horn(1.4,.7);this.hit(1.4,.12,140,.1);}
  else if(name==='lost'){this.horn(0,1.8);this.tone(196,73,.9,.12,.1,'triangle');this.hit(1.1,.22,170,.02);}
  else if(name==='win'){for(const [i,n]of [67,71,74,79].entries())this.tone(hz(n),hz(n),.35,.08,i*.1,'sine');}
 }
 update(game={},dt=0){
  const c=this.ctx;if(!c||c.state!=='running'||!this.active)return;const now=c.currentTime,playing=!game.status||game.status==='playing',speed=clamp(Math.abs(Number(game.v)||0)/210,0,1),roll=Math.abs(Number(game.roll)||0),weather=clamp((Number(game.delivered)||0)/80,0,1);
  this.motor.frequency.setTargetAtTime(52+speed*70,now,.07);this.motorGain.gain.setTargetAtTime(playing&&game.held&&speed>.025?.008+speed*.028:0,now,.06);this.ambience.gain.setTargetAtTime(playing?.016+Math.sin(now*.35)*.003+weather*.008:0,now,.2);this.seaFilter.frequency.setTargetAtTime(380+weather*320,now,.3);
  if(playing&&roll>.075&&Math.abs(Number(game.rollV)||0)>.02)this.event('creak',game);
  const port=Math.floor((Number(game.delivered)||0)/8)%5;if(playing&&(port===0||port===1||port===3)&&Math.random()<dt*.06)this.gull();
  if(!this.music)return;if(!this.nextBeat||this.nextBeat<now-.4){this.nextBeat=now+.05;this.song.gain.setTargetAtTime(1,now,.09);}
  const step=60/(98+Math.min(14,(Number(game.delivered)||0)*.3))/2,roots=[48,53,57,55],melody=[7,null,12,14,12,9,null,7,9,12,14,null,16,14,12,9];let scheduled=0;
  while(this.nextBeat<now+.16&&scheduled++<4){const b=this.beat++,bar=Math.floor(b/16)%4,root=roots[bar],at=this.nextBeat,delay=at-now,swung=(b%2)*step*.13,n=melody[b%16];
   if(b%4===0)this.tone(hz(root-12),hz(root-12)*.997,.31,.11,delay,'sine','music');
   if(b%8===0){this.tone(hz(root+4),hz(root+4),1.08,.026,delay,'sine','music',-.45,.04);this.tone(hz(root+7),hz(root+7),1.08,.023,delay,'sine','music',.45,.04);}
   if(n!==null&&b%2===0){this.tone(hz(root+24+n),hz(root+24+n)*.999,.22,.05,delay+swung,'triangle','music',Math.sin(b*.7)*.35,.003);this.tone(hz(root+36+n),hz(root+36+n),.08,.012,delay+swung,'sine','music',Math.sin(b*.7)*.35,.002);}
   if(b%4===2)this.hit(.065,.018,1250,delay,'music',.4);
   if(b%2===1)this.hit(.025,.013,6200,delay+swung,'music',-.35);
   this.nextBeat+=step;
  }
 }
 close(){this.setActive(false);for(const n of [this.sea,this.motor])try{n?.stop();}catch{}for(const n of [this.sea,this.seaFilter,this.motor,this.motorGain,this.ambience,this.fx,this.song,this.master,this.limiter])try{n?.disconnect();}catch{}try{const closed=this.ctx?.close();if(closed?.catch)closed.catch(()=>{});}catch{}this.ctx=null;this.voices.clear();this.nextBeat=0;}
}
