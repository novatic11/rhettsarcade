import {SOUNDS,TRACKS} from './sound-data.js';
// Plays Arcade Studio sounds and music with WebAudio. Voices are capped so busy games stay smooth.
const SCALES={major:[0,2,4,5,7,9,11],minor:[0,2,3,5,7,8,10],dorian:[0,2,3,5,7,9,10],phrygian:[0,1,3,5,7,8,10],lydian:[0,2,4,6,7,9,11],mixolydian:[0,2,4,5,7,9,10],harmonic:[0,2,3,5,7,8,11],phrygdom:[0,1,4,5,7,8,10],pentminor:[0,3,5,7,10,12,15]};
const WAVE={q:'square',s:'sawtooth',t:'triangle',i:'sine'};
const LEADS={square:['square',.1,.01,.18,2600],pulse:['square',.085,.005,.12,3600],flute:['triangle',.22,.05,.25,2400],bell:['sine',.22,.004,.6,6000,3],glass:['sine',.17,.004,.8,7000,4],brass:['sawtooth',.085,.03,.2,1500],saw:['sawtooth',.07,.005,.14,2600],synth:['sawtooth',.075,.04,.4,1700],organ:['square',.07,.02,.16,1500,2],metal:['square',.075,.002,.09,2100,2.76],pluck:['triangle',.2,.003,.22,3800],reed:['sawtooth',.07,.02,.14,1300]};
const BASS={hop:'1...5...1...5...',octave:'1.8.1.8.1.8.1.8.',long:'1---------------',march:'1...1...5...1...',drive:'1.1.1.1.1.1.1.1.',drip:'1.......5...1...',waltz:'1.....5.....5...',pulse:'1..1..1.1..1..1.',funk:'1..1..8...5.7.8.',tick:'1...8...5...8...'};
const DRUMS={none:['','',''],pop:['x.......x.......','....x.......x...','x.x.x.x.x.x.x.x.'],march:['x...x...x...x...','....x..x....x.xx','..x...x...x...x.'],soft:['x.........x.....','........x.......','..x...x...x...x.'],light:['x...............','........x.......','x...x...x...x...'],rock:['x.....x.x.......','....x.......x...','x.x.x.x.x.x.x.x.'],sparse:['x...............','............x...','......x.........'],dnb:['x.........x.....','....x..x.x..x...','x.x.x.x.x.x.x.x.'],synthwave:['x.......x.......','....x.......x...','x.xxx.xxx.xxx.xx'],house:['x...x...x...x...','....x.......x...','..x...x...x...x.'],metal:['x.xxx.x.x.xxx.x.','....x.......x...','x...x...x...x...'],industrial:['x..x..x.x..x....','....x.......x..x','x.x.x.x.x.x.x.x.'],tick:['x.......x.......','............x...','x.x.x.x.x.x.x.x.'],lofi:['x......x..x.....','....x.......x...','x.x.x.x.x.x.x.x.'],tribal:['x..x..x...x.x...','......x.......x.','x.x.xx..x.x.xx..']};
const parse=code=>code.split(' ').map(p=>{const m=/^([qstin])([\d.]+)(?:>([\d.]+))?:([\d.]+)(?:@([\d.]+))?(?:\*([\d.]+))?$/.exec(p);return {w:m[1],a:+m[2],b:+(m[3]||m[2]),d:+m[4],t:+(m[5]||0),v:+(m[6]||.5)};});
const BANK=new Map(SOUNDS.map(s=>[s.id,parse(s.code)])),SONGS=new Map(TRACKS.map(t=>[t.id,t]));

export class StudioAudio{
 constructor(){this.ctx=null;this.settings={music:.6,sfx:.8,muteMusic:false,muteSfx:false};this.muted=false;this.voices=0;this.last=new Map();this.track=null;this.timer=0;}
 /** Browsers only allow sound after a click, key or tap. */
 unlock(){if(!this.ctx){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return;try{this.ctx=new A();}catch{return;}const c=this.ctx;this.out=c.createDynamicsCompressor();this.out.threshold.value=-14;this.out.ratio.value=5;this.out.connect(c.destination);this.sfxBus=c.createGain();this.musicBus=c.createGain();this.sfxBus.connect(this.out);this.musicBus.connect(this.out);
   const n=c.sampleRate,b=c.createBuffer(1,n,n),d=b.getChannelData(0);let s=22222;for(let i=0;i<n;i++){s=s*16807%2147483647;d[i]=s/1073741823-1;}this.noise=b;this.apply();}
  if(this.ctx.state==='suspended')this.ctx.resume().catch(()=>{});if(this.wanted&&!this.track)this.music(this.wanted);}
 configure(s){Object.assign(this.settings,s);this.apply();}
 setMuted(m){this.muted=m;this.apply();}
 apply(){if(!this.ctx)return;const s=this.settings,t=this.ctx.currentTime;this.sfxBus.gain.setTargetAtTime(this.muted||s.muteSfx?0:s.sfx*.9,t,.02);this.musicBus.gain.setTargetAtTime(this.muted||s.muteMusic?0:s.music*.62,t,.05);}
 play(id,vol=1,pitch=1){const c=this.ctx,code=BANK.get(id);if(!c||!code||c.state!=='running'||this.muted||this.settings.muteSfx)return;const now=c.currentTime;if(now-(this.last.get(id)??-1)<.035||this.voices>28)return;this.last.set(id,now);for(const p of code)this.voice(p,now+p.t,vol,pitch);}
 voice(p,t,vol,pitch){const c=this.ctx,g=c.createGain();let src;
  if(p.w==='n'){src=c.createBufferSource();src.buffer=this.noise;src.loop=true;const f=c.createBiquadFilter();f.type='lowpass';f.Q.value=1.2;f.frequency.setValueAtTime(p.a*pitch,t);f.frequency.exponentialRampToValueAtTime(Math.max(30,p.b*pitch),t+p.d);src.connect(f);f.connect(g);}
  else{src=c.createOscillator();src.type=WAVE[p.w];src.frequency.setValueAtTime(p.a*pitch,t);if(p.b!==p.a)src.frequency.exponentialRampToValueAtTime(Math.max(20,p.b*pitch),t+p.d);src.connect(g);}
  const v=Math.min(1.2,p.v*vol)*.5;g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+.004);g.gain.setValueAtTime(v,t+p.d*.35);g.gain.exponentialRampToValueAtTime(.0006,t+p.d);g.connect(this.sfxBus);this.voices++;src.onended=()=>{this.voices--;g.disconnect();};src.start(t);src.stop(t+p.d+.02);}
 music(id){this.wanted=id||null;if(!this.ctx)return;if(this.track?.id===id)return;this.stopMusic(true);const s=SONGS.get(id);if(!s)return;
  const bus=this.ctx.createGain();bus.gain.value=0;bus.gain.linearRampToValueAtTime(1,this.ctx.currentTime+.4);bus.connect(this.musicBus);this.track={id,song:s,bus,step:0,next:this.ctx.currentTime+.08};this.timer=setInterval(()=>this.pump(),90);this.pump();}
 stopMusic(keep){clearInterval(this.timer);if(!keep)this.wanted=null;const t=this.track;this.track=null;if(t){const now=this.ctx.currentTime;t.bus.gain.cancelScheduledValues(now);t.bus.gain.setTargetAtTime(0,now,.12);setTimeout(()=>t.bus.disconnect(),900);}}
 pump(){const t=this.track,c=this.ctx;if(!t||c.state!=='running'){if(t&&c.currentTime>t.next)t.next=c.currentTime+.05;return;}if(t.next<c.currentTime-.3)t.next=c.currentTime+.05;const len=60/t.song.bpm/4;while(t.next<c.currentTime+.32){this.sixteenth(t,t.next,len);t.next+=len;t.step++;}}
 sixteenth(t,when,len){const s=t.song,step=t.step%16,bar=Math.floor(t.step/16),form=s.form,part=form[Math.floor(bar/4)%form.length],ch=s.ch[bar%4],sc=SCALES[s.scale],first=bar<form.length*4;
  const hz=(deg,oct=0)=>{const d=deg-1;return 440*2**((s.root+12*oct+sc[((d%7)+7)%7]+12*Math.floor(d/7)-69)/12);};
  const hold=(str,i)=>{let n=1;while(i+n<str.length&&str[i+n]==='-')n++;return n;};
  const line=s[part][bar%4],k=line[step];if(k!=='.'&&k!=='-'&&k){const L=LEADS[s.lead],n=hold(line,step);this.note(t,L[0],hz(parseInt(k,16),s.lead==='bell'||s.lead==='glass'?1:0),when,n*len*.92+L[3]*.4,L[1],L[2],L[4],L[5]);}
  const bp=BASS[s.bass],b=bp[step];if(b!=='.'&&b!=='-')this.note(t,'triangle',hz(ch+parseInt(b,16)-1,-2),when,hold(bp,step)*len*(s.bass==='long'?1:.85)+.05,.26,.008,900);
  const chord=[0,2,4,7],a=s.arp;let idx=-1;if(a==='up'&&step%2===0)idx=(step/2)%4;else if(a==='sixteen')idx=[0,1,2,3,2,1][t.step%6];else if(a==='broken'&&step%4===2)idx=[1,2,3,2][(step-2)/4];else if(a==='slow'&&step%8===4)idx=step===4?1:2;
  if(idx>=0)this.note(t,'triangle',hz(ch+chord[idx],0),when,len*1.8,.055,.005,3000);if(a==='off'&&step%4===2)for(const q of [0,2,4])this.note(t,'square',hz(ch+q,0),when,len*.9,.022,.004,2000);
  if((a==='slow'||s.bass==='long')&&step===0)for(const q of [0,2,4])this.note(t,'sawtooth',hz(ch+q,-1),when,len*15,.02,.5,700);
  if(first&&bar<2&&s.drums!=='none'&&bar===0)return;const d=DRUMS[s.drums];if(d[0][step]==='x')this.drum(t,when,0);if(d[1][step]==='x')this.drum(t,when,1);if(d[2][step]==='x')this.drum(t,when,2,step%4===0?1:.6);}
 note(t,type,f,when,d,v,att,cut,ratio){const c=this.ctx,g=c.createGain(),lp=c.createBiquadFilter();lp.type='lowpass';lp.frequency.value=cut;const o=c.createOscillator();o.type=type;o.frequency.value=f;o.connect(lp);let o2;if(ratio){o2=c.createOscillator();o2.type='sine';o2.frequency.value=f*ratio;const g2=c.createGain();g2.gain.value=.28;o2.connect(g2);g2.connect(lp);o2.start(when);o2.stop(when+d+.05);}
  lp.connect(g);g.connect(t.bus);g.gain.setValueAtTime(0,when);g.gain.linearRampToValueAtTime(v,when+att);g.gain.setTargetAtTime(v*.55,when+att,.12);g.gain.setTargetAtTime(0,when+Math.max(att,d*.8),.045);o.start(when);o.stop(when+d+.12);o.onended=()=>g.disconnect();}
 drum(t,when,kind,v=1){const c=this.ctx,g=c.createGain();g.connect(t.bus);let s,d;if(kind===0){s=c.createOscillator();s.frequency.setValueAtTime(150,when);s.frequency.exponentialRampToValueAtTime(42,when+.12);d=.16;g.gain.setValueAtTime(.5,when);s.connect(g);}
  else{s=c.createBufferSource();s.buffer=this.noise;const f=c.createBiquadFilter();f.type=kind===1?'bandpass':'highpass';f.frequency.value=kind===1?1900:7500;f.Q.value=.6;s.connect(f);f.connect(g);d=kind===1?.14:.04;g.gain.setValueAtTime(kind===1?.3:.085*v,when);}
  g.gain.exponentialRampToValueAtTime(.001,when+d);s.start(when,kind?Math.random()*.5:0);s.stop(when+d+.02);s.onended=()=>g.disconnect();}
 close(){clearInterval(this.timer);this.track=null;try{this.ctx?.close();}catch{}this.ctx=null;}
}
