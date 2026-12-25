// Small synthesised sound set: tube hum, footsteps, drips and the creature.
export function createAudio(){
 let c=null,out,hum,noise,vol=.7;
 const start=()=>{if(c){c.resume();return;}try{c=new AudioContext();}catch{return;}out=c.createGain();out.gain.value=vol;out.connect(c.destination);
  noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  hum=c.createGain();hum.gain.value=0;hum.connect(out);for(const[f,g,t]of[[120,.028,'sawtooth'],[240.7,.010,'square'],[60,.05,'sine']]){const o=c.createOscillator(),k=c.createGain(),l=c.createBiquadFilter();o.type=t;o.frequency.value=f;k.gain.value=g;l.type='lowpass';l.frequency.value=900;o.connect(l).connect(k).connect(hum);o.start();}};
 const burst=(f,q,g,len,pan=0,type='lowpass')=>{if(!c||c.state!=='running')return;const s=c.createBufferSource(),b=c.createBiquadFilter(),k=c.createGain(),p=c.createStereoPanner(),t=c.currentTime;s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;p.pan.value=pan;k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(g,t+.006);k.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(k).connect(p).connect(out);s.start(t,Math.random(),len+.02);};
 const tone=(f0,f1,g,len,type='sine',pan=0)=>{if(!c||c.state!=='running')return;const o=c.createOscillator(),k=c.createGain(),p=c.createStereoPanner(),t=c.currentTime;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);p.pan.value=pan;k.gain.setValueAtTime(g,t);k.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(k).connect(p).connect(out);o.start(t);o.stop(t+len);};
 return{start,volume(v){vol=v;if(out)out.gain.value=v;},hum(v){if(hum)hum.gain.setTargetAtTime(v,c.currentTime,.12);},
  step(run,wet){burst(run?420:300,.8,run?.30:.17,.13);burst(1900,.6,.02,.07);if(wet){burst(1300,2,.14,.2,0,'bandpass');tone(500,190,.03,.1);}},
  click(){burst(3200,3,.12,.03,.2,'bandpass');},drip(g,p){tone(1500,620,.05*g,.09,'sine',p);tone(2400,1500,.02*g,.05,'sine',p);},zap(g,p){burst(2600,6,.10*g,.07,p,'bandpass');},
  beastStep(g,p){burst(170,1.2,.6*g,.17,p);burst(2400,5,.05*g,.08,p,'bandpass');},
  scream(g,p){for(const[a,b,t]of[[310,95,'sawtooth'],[437,122,'square'],[1180,300,'sawtooth']])tone(a,b,.09*g,1.7,t,p);burst(2100,2,.35*g,1.6,p,'bandpass');},quiet(){c?.suspend();},resume(){c?.resume();}};
}
