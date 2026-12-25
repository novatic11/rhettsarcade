// Small synthesised sound set: the hum, footsteps, switches, the blackout and the way out.
export function createAudio(){
 let c=null,out,hum,buzz,buzzPan,rum,wnd,wndF,noise,vol=.7;const oscs=[];
 const live=()=>c&&c.state==='running';
 const start=()=>{if(c){c.resume();return;}try{c=new AudioContext();}catch{return;}out=c.createGain();out.gain.value=vol;const lim=c.createDynamicsCompressor();out.connect(lim).connect(c.destination);
  noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  hum=c.createGain();hum.gain.value=0;hum.connect(out);for(const[f,g,t]of[[120,.028,'sawtooth'],[240.7,.010,'square'],[60,.05,'sine']]){const o=c.createOscillator(),k=c.createGain(),l=c.createBiquadFilter();o.type=t;o.frequency.value=f;k.gain.value=g;l.type='lowpass';l.frequency.value=900;o.connect(l).connect(k).connect(hum);o.start();oscs.push([o,f]);}
  buzz=c.createGain();buzz.gain.value=0;buzzPan=c.createStereoPanner();const bo=c.createOscillator(),bl=c.createBiquadFilter();bo.type='sawtooth';bo.frequency.value=98;bl.type='bandpass';bl.frequency.value=620;bl.Q.value=1.4;bo.connect(bl).connect(buzz).connect(buzzPan).connect(out);bo.start();
  rum=c.createGain();rum.gain.value=0;const rs=c.createBufferSource(),rl=c.createBiquadFilter();rs.buffer=noise;rs.loop=true;rl.type='lowpass';rl.frequency.value=110;rs.connect(rl).connect(rum).connect(out);rs.start();
  wnd=c.createGain();wnd.gain.value=0;const ws=c.createBufferSource();wndF=c.createBiquadFilter();ws.buffer=noise;ws.loop=true;wndF.type='bandpass';wndF.frequency.value=400;wndF.Q.value=.8;ws.connect(wndF).connect(wnd).connect(out);ws.start();};
 const burst=(f,q,g,len,pan=0,type='lowpass')=>{if(!live())return;const s=c.createBufferSource(),b=c.createBiquadFilter(),k=c.createGain(),p=c.createStereoPanner(),t=c.currentTime;s.buffer=noise;b.type=type;b.frequency.value=f;b.Q.value=q;p.pan.value=pan;k.gain.setValueAtTime(0,t);k.gain.linearRampToValueAtTime(g,t+.006);k.gain.exponentialRampToValueAtTime(.0001,t+len);s.connect(b).connect(k).connect(p).connect(out);s.start(t,Math.random());s.stop(t+len+.02);};
 const tone=(f0,f1,g,len,type='sine',pan=0,wait=0)=>{if(!live())return;const o=c.createOscillator(),k=c.createGain(),p=c.createStereoPanner(),t=c.currentTime+wait;o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(f1,t+len);p.pan.value=pan;k.gain.setValueAtTime(g,t);k.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(k).connect(p).connect(out);o.start(t);o.stop(t+len);};
 const set=(n,v,k=.12)=>{if(n)n.gain.setTargetAtTime(v,c.currentTime,k);};
 return{start,volume(v){vol=v;if(out)out.gain.value=v;},hum(v,pitch=1){set(hum,v);if(c)for(const[o,f]of oscs)o.frequency.setTargetAtTime(f*pitch,c.currentTime,.5);},source(g,p){set(buzz,g);if(buzzPan)buzzPan.pan.setTargetAtTime(p,c.currentTime,.08);},rumble(v){set(rum,v,.3);},wind(v){set(wnd,v*.55,.15);if(wndF)wndF.frequency.setTargetAtTime(260+v*900,c.currentTime,.2);},
  whoosh(p){burst(700,1.2,.35,.34,p,'bandpass');burst(260,1,.3,.3,p);},ring(n){for(const[r,g,l]of[[1,.10,3.4],[2.76,.05,2.2],[5.4,.02,1.2]])tone([196,247,330][n%3]*r,[196,247,330][n%3]*r*.999,g,l);},squeak(){tone(620+Math.random()*160,480,.025,.16,'triangle');},beep(){tone(880,880,.06,.1);tone(1320,1320,.06,.16,'sine',0,.13);},
  slip(){tone(120,24,.4,2.4,'sawtooth');burst(500,.6,.3,2.2);},land(){burst(140,.8,1,.5);tone(70,30,.5,.4);burst(900,.6,.2,.3);},
  step(run,wet){burst(run?420:300,.8,run?.30:.17,.13);burst(1900,.6,.02,.07);if(wet){burst(1300,2,.14,.2,0,'bandpass');tone(500,190,.03,.1);}},
  click(){burst(3200,3,.12,.03,.2,'bandpass');},drip(g,p){tone(1500,620,.05*g,.09,'sine',p);tone(2400,1500,.02*g,.05,'sine',p);},zap(g,p){burst(2600,6,.10*g,.07,p,'bandpass');},
  pop(g,p){burst(1500,1.5,.5*g,.10,p,'bandpass');burst(140,1,.6*g,.35,p);tone(900,60,.10*g,.12,'square',p);},
  clunk(){burst(240,1.5,.6,.14);tone(150,60,.25,.16,'square');burst(2500,4,.12,.05,0,'bandpass');},tick(p,fast){tone(fast?1500:1050,900,.07,.035,'square',p);},
  breaker(){burst(180,1.2,.9,.5);tone(120,28,.4,1.6,'sawtooth');burst(3000,3,.3,.25,0,'bandpass');},shock(){for(let i=0;i<4;i++)setTimeout(()=>burst(2800,5,.35,.06,Math.random()-.5,'bandpass'),i*45);},
  drawer(p){burst(700,1.5,.18,.32,p,'bandpass');burst(260,1,.25,.12,p);},pickup(){tone(520,780,.06,.12);tone(780,1040,.05,.16,'sine',0,.09);},heart(g){tone(62,38,.5*g,.16);tone(58,34,.38*g,.18,'sine',0,.2);},
  rise(){tone(38,150,.22,4.2,'sawtooth');tone(57,226,.10,4.2,'sine');},grab(){burst(120,1.2,.8,.5);tone(64,30,.4,.7);},seal(){burst(200,1.2,.9,.7);tone(90,26,.5,1.3);burst(1400,1,.12,.5);},
  out(){burst(900,.7,.7,1.6);for(const f of[220,277,330,440])tone(f,f*2,.06,3.2);tone(70,24,.5,2.4);},quiet(){c?.suspend();},resume(){c?.resume();}};
}
