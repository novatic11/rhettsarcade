// The soundtrack. Every note is scheduled live, so the drums, bass and lead can come and go with the fight.
const N={C:0,'C#':1,D:2,'D#':3,E:4,F:5,'F#':6,G:7,'G#':8,A:9,'A#':10,B:11},hz=n=>440*2**((n-69)/12);
// "E4 - . G4": a note, - holds it, . rests. One token per sixteenth.
const line=s=>{const o=[],t=s.trim().split(/\s+/);t.forEach((q,i)=>{if(q==='.'||q==='-')return;let l=1;while(t[i+l]==='-')l++;const m=/^([A-G]#?)(\d)$/.exec(q);o.push([i,12*(+m[2]+1)+N[m[1]],l]);});return{n:o,len:t.length};};
const beat=s=>[...s.replace(/[| ]/g,'')].map(c=>({x:1,X:1.25,o:.55,'.':0}[c]));
// parts: i = how heated the fight must be before the part joins in. sec = which 8-bar sections play it.
const SONGS={
 menu:{bpm:92,ch:['E2','C2','G2','D2','E2','C2','A1','B1'],min:[1,0,0,0,1,0,1,0],parts:[
  {k:'pad',v:.5},{k:'boom',b:'X.......|........|x.....o.|....o...',v:.9},{k:'tick',b:'..o...o...o...oo',v:.4,sec:[1,2,3]},{k:'arp',v:.32,sec:[1,2,3]},
  {k:'lead',v:.5,sec:[2,3],s:line('E4 - - - - - B4 - - - - - A4 - G4 -  E4 - - - - - D4 - C4 - - - - - - -  D4 - - - - - B4 - - - - - A4 - G4 -  F#4 - - - - - - - - - - - D4 - F#4 -  G4 - - - - - B4 - - - - - D5 - B4 -  C5 - - - - - B4 - G4 - - - - - - -  A4 - - - - - C5 - - - - - B4 - A4 -  B4 - - - - - - - - - - - . . . .')},{k:'snare',b:'....x.......x.oo',v:.5,sec:[3]}]},
 shop:{bpm:100,ch:['A1','A1','F1','G1'],min:[1,1,0,0],parts:[
  {k:'kick',b:'x..x..x...x.....',v:.6},{k:'snare',b:'....x.......x...',v:.35},{k:'tick',b:'x.xox.xox.xox.xo',v:.35},{k:'bass',b:'x..x..x...x..x.x',v:.6,o:12,soft:1},{k:'pluck',v:.42,s:line('A4 . C5 . . E5 . . D5 . C5 . . A4 . .  . . C5 . D5 . . E5 . . G5 . E5 . D5 .  C5 . . A4 . . F4 . . A4 . . C5 . . .  B4 . . D5 . . G5 . . D5 . B4 . . G4 .')},{k:'pad',v:.28,sec:[1,3]}]},
 downtown:{bpm:140,ch:['E1','E1','G1','A1','E1','E1','C2','B1'],min:[1,1,0,1,1,1,0,0],parts:[
  {k:'kick',b:'x...x...x...x...',v:.95},{k:'snare',b:'....x.......x...|....x.......x..o',v:.75,i:1},{k:'hat',b:'x.o.x.o.x.o.x.oo',v:.5},{k:'bass',b:'x.xxx.xxx.xxx.xx',v:.8},{k:'chug',b:'x..x..x.x..x..x.',v:.55,i:2},
  {k:'arp',v:.3,i:2,sec:[1,3]},{k:'pad',v:.3,sec:[2]},{k:'crash',v:.5,i:1},
  {k:'lead',v:.55,i:2,sec:[1,3],s:line('E5 - - G5 - - B5 - A5 - G5 - F#5 - D5 -  E5 - - - - - B4 - D5 - - - E5 - - -  G5 - - B5 - - D6 - C6 - B5 - A5 - G5 -  A5 - - - - - E5 - G5 - - - F#5 - - -  E5 - - G5 - - B5 - A5 - G5 - F#5 - D5 -  E5 - - - B5 - - - E6 - - - D6 - B5 -  C6 - - B5 - - G5 - E5 - - - G5 - - -  F#5 - - A5 - - B5 - - - - - D#5 - F#5 -')},
  {k:'lead',v:.42,i:3,sec:[2],s:line('B4 . B4 . D5 . B4 . E5 . D5 . B4 . A4 .  B4 . B4 . D5 . B4 . G5 . F#5 . E5 . D5 .')}]},
 refinery:{bpm:150,ch:['D1','D1','F1','C1','D1','D1','A#1','A1'],min:[1,1,0,0,1,1,0,0],parts:[
  {k:'kick',b:'x..x..x.x..x..x.',v:.95},{k:'snare',b:'....x.......x...|....x..o....x.oo',v:.78,i:1},{k:'hat',b:'xoxoxoxoxoxoxoxo',v:.4},{k:'bass',b:'x..xx.x.x..xx.xx',v:.85},{k:'chug',b:'xx..xx..xx..x.x.',v:.5,i:2},{k:'metal',b:'......x.......x.|..x...x...x..xx.',v:.4},{k:'crash',v:.5,i:1},{k:'pad',v:.28,sec:[0,2]},
  {k:'lead',v:.52,i:2,sec:[1,3],s:line('D5 - F5 - A5 - - - G5 - F5 - E5 - - -  D5 - F5 - A5 - C6 - A#5 - A5 - G5 - - -  F5 - A5 - C6 - - - A#5 - A5 - G5 - F5 -  E5 - G5 - C6 - - - G5 - - - E5 - - -  D5 - F5 - A5 - - - D6 - C6 - A5 - - -  D6 - - - C6 - A5 - F5 - - - A5 - - -  A#5 - - - D6 - - - F6 - E6 - D6 - C6 -  C#6 - - - - - A5 - E5 - - - C#5 - E5 -')},{k:'arp',v:.26,i:3,sec:[2]}]},
 estates:{bpm:132,ch:['A1','F1','C2','G1','A1','F1','D2','E1'],min:[1,0,0,0,1,0,1,0],parts:[
  {k:'kick',b:'x.....x.x.....x.|x.....x.x..x..x.',v:.95},{k:'snare',b:'....x.......x...',v:.8,i:1},{k:'hat',b:'x.xxx.xxx.xxx.xx',v:.42},{k:'bass',b:'x.x.xx.xx.x.xx.x',v:.8},{k:'chug',b:'x...x..xx...x..x',v:.5,i:2},{k:'pad',v:.32},{k:'crash',v:.5,i:1},{k:'arp',v:.3,i:1,sec:[1,2]},
  {k:'lead',v:.55,i:2,sec:[1,3],s:line('A4 - - - C5 - E5 - - - D5 - C5 - B4 -  C5 - - - A4 - F4 - - - G4 - A4 - C5 -  G5 - - - E5 - C5 - - - D5 - E5 - G5 -  D5 - - - B4 - G4 - - - A4 - B4 - D5 -  E5 - - - A5 - - - G5 - E5 - D5 - C5 -  A5 - - - G5 - F5 - - - E5 - C5 - F5 -  F5 - - - A5 - D6 - - - C6 - A5 - F5 -  G#5 - - - B5 - - - E6 - - - D6 - B5 -')}]},
 boss:{bpm:164,ch:['E1','E1','F1','E1','E1','G1','F1','D#1'],min:[1,1,0,1,1,1,0,0],parts:[
  {k:'kick',b:'x.x.x.xxx.x.x.xx',v:1},{k:'snare',b:'....X.......X...|....X.......X.xx',v:.85},{k:'hat',b:'x.x.x.x.x.x.x.x.',v:.5},{k:'bass',b:'xxxxxxxxxxxxxxxx',v:.75},{k:'chug',b:'x.xx.xx.x.xx.xxx',v:.62},{k:'crash',v:.6},{k:'choir',v:.5,sec:[0,1,2,3]},{k:'metal',b:'x.......x.......',v:.35,sec:[2,3]},
  {k:'lead',v:.5,sec:[1,3],s:line('E5 E5 G5 - F5 - E5 - B5 - - - A#5 - B5 -  E5 E5 G5 - F5 - E5 - C6 - B5 - G5 - E5 -  F5 F5 A5 - G5 - F5 - C6 - - - B5 - C6 -  E6 - - - D#6 - B5 - G5 - - - B5 - - -  E5 E5 G5 - F5 - E5 - B5 - - - E6 - D6 -  D6 - B5 - G5 - B5 - D6 - - - G6 - - -  F6 - E6 - C6 - A5 - F5 - A5 - C6 - F6 -  D#6 - - - B5 - F#5 - D#5 - F#5 - B5 - D#6 -')}]},
 mega:{bpm:120,ch:['E1','C1','G1','D1','A1','C1','B1','B1'],min:[1,0,0,0,1,0,0,0],parts:[
  {k:'boom',b:'X.......X.......|X.......X...X.X.',v:1.1},{k:'kick',b:'x...x...x...x...',v:.9},{k:'snare',b:'....X.......X...',v:.95},{k:'hat',b:'x.x.x.x.x.x.x.xx',v:.42},{k:'bass',b:'x.xxx.xxx.xxx.xx',v:.85},{k:'chug',b:'x.......x..x..x.',v:.65},{k:'choir',v:.6},{k:'crash',v:.6},
  {k:'horn',v:.7,s:line('E4 - - - - - B4 - - - - - E5 - D5 -  C5 - - - - - G4 - - - - - C5 - D5 -  B4 - - - - - G4 - - - - - D5 - E5 -  F#5 - - - - - D5 - - - - - A4 - D5 -  E5 - - - - - C5 - - - - - A4 - C5 -  G5 - - - - - E5 - - - - - C5 - E5 -  F#5 - - - - - D#5 - - - - - B4 - D#5 -  B5 - - - - - - - F#5 - - - D#5 - - -')}]},
 end:{bpm:72,ch:['E2','C2','A1','B1'],min:[1,0,1,0],parts:[{k:'pad',v:.6},{k:'boom',b:'x...............',v:.6},{k:'arp',v:.22}]},
};
for(const s of Object.values(SONGS)){s.root=s.ch.map(c=>{const m=/^([A-G]#?)(\d)$/.exec(c);return 12*(+m[2]+1)+N[m[1]];});for(const p of s.parts)if(p.b)p.b=beat(p.b);}
export class Music{
 constructor(c,out,noise){this.c=c;this.nb=noise;this.out=c.createGain();this.out.connect(out);this.duck=c.createGain();this.duck.connect(this.out);
  // a drive stage for the guitars and a short echo for the melody
  const ws=c.createWaveShaper(),k=new Float32Array(1024);for(let i=0;i<1024;i++){const x=i/512-1;k[i]=Math.tanh(x*5)*.8;}ws.curve=k;const cab=c.createBiquadFilter();cab.type='lowpass';cab.frequency.value=2700;const lo=c.createBiquadFilter();lo.type='highpass';lo.frequency.value=90;this.drive=c.createGain();this.drive.gain.value=1;this.driveOut=c.createGain();this.driveOut.gain.value=.24;this.drive.connect(ws).connect(cab).connect(lo).connect(this.driveOut).connect(this.duck);
  this.echo=c.createGain();this.dl=c.createDelay(1);const fb=c.createGain(),f=c.createBiquadFilter(),w=c.createGain();f.type='lowpass';f.frequency.value=2400;fb.gain.value=.34;w.gain.value=.36;this.echo.connect(this.dl);this.dl.connect(f).connect(fb).connect(this.dl);f.connect(w).connect(this.duck);
  this.pan=[-.55,.55].map(v=>{const p=c.createStereoPanner?.()||c.createGain();if(p.pan)p.pan.value=v;p.connect(this.duck);return p;});this.song=null;this.heat=0;this.next=0;this.step=0;}
 play(id,heat=0){this.heat=heat;if(id===this.id)return;const now=this.c.currentTime,first=!this.id;this.id=id;this.want=id;const g=this.out.gain;g.cancelScheduledValues(now);g.setValueAtTime(g.value,now);g.linearRampToValueAtTime(.0001,now+(first?.01:.45));this.swap=now+(first?.02:.5);}
 tick(){const c=this.c,now=c.currentTime;if(this.swap&&now>=this.swap){this.swap=0;this.song=SONGS[this.want]||null;this.step=0;this.next=now+.06;if(this.song)this.dl.delayTime.value=60/this.song.bpm*.75;const g=this.out.gain;g.cancelScheduledValues(now);g.setValueAtTime(.0001,now);g.linearRampToValueAtTime(1,now+.12);}
  if(!this.song||this.swap)return;if(this.next<now-.25)this.next=now+.03;const d=60/this.song.bpm/4;while(this.next<now+.14){this.at(this.next,d);this.step++;this.next+=d;}}
 at(t,d){const S=this.song,s=this.step%16,bar=this.step/16|0,sec=(bar>>3)%4,i=bar%S.root.length,root=S.root[i],min=S.min[i],h=this.heat,fill=bar%8===7&&s>=12;
  for(const p of S.parts){if((p.i||0)>h)continue;if(p.sec&&!p.sec.includes(sec))continue;const v=p.v*(p.b?p.b[(this.step)%p.b.length]:1);
   switch(p.k){
    case'kick':if(v)this.kick(t,v);break;case'boom':if(v)this.boom(t,v);break;case'snare':if(fill&&h>0)this.snare(t,p.v*(.55+(s-12)*.15));else if(v)this.snare(t,v);break;
    case'hat':if(v)this.hiss(t,.035+(s%8===6?.09:0),v*.34,8200);break;case'tick':if(v)this.hiss(t,.03,v*.22,6000);break;case'metal':if(v)this.metal(t,v);break;case'crash':if(s===0&&bar%8===0)this.hiss(t,1.3,p.v*.36,4200);break;
    case'bass':if(v)this.bass(t,root+(p.o||12)+(s===14&&bar%2?12:0),d*(p.soft?1.5:.92),v,p.soft);break;
    case'chug':if(v)this.chug(t,root+12,d*(s%8===0?2.2:1.05),v);break;
    case'arp':{const q=[0,7,12,min?15:16,19,min?15:16,12,7];this.osc(t,hz(root+(S.bpm<110?24:36)+q[s%8]),d*.9,p.v*.17,'square',this.echo,1900);break;}
    case'pad':if(s===0)for(const[n,q]of[[0,0],[7,1],[min?15:16,0],[24,1]])this.swell(t,hz(root+(root<30?36:24)+n),d*16.5,p.v*.075,this.pan[q],900+h*300);break;
    case'choir':if(s===0)for(const[n,q]of[[0,0],[7,1],[12,0],[min?15:16,1]])this.swell(t,hz(root+36+n),d*16.3,p.v*.06,this.pan[q],1500,1);break;
    case'lead':case'horn':case'pluck':{const pos=this.step%p.s.len;for(const[a,n,l]of p.s.n)if(a===pos)this[p.k](t,hz(n),l*d,p.v);break;}
   }}}
 env(t,v,d,a=.004){const g=this.c.createGain();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0004,t+Math.max(d,a*2));return g;}
 osc(t,f,d,v,type,to,cut){const c=this.c,o=c.createOscillator(),g=this.env(t,v,d);o.type=type;o.frequency.value=f;if(cut){const q=c.createBiquadFilter();q.type='lowpass';q.frequency.value=cut;o.connect(q).connect(g);}else o.connect(g);g.connect(this.duck);if(to)g.connect(to);o.start(t);o.stop(t+d+.03);}
 kick(t,v){const c=this.c,o=c.createOscillator(),g=this.env(t,v*.72,.26,.002);o.frequency.setValueAtTime(165,t);o.frequency.exponentialRampToValueAtTime(46,t+.09);o.connect(g).connect(this.out);o.start(t);o.stop(t+.3);this.hiss(t,.012,v*.2,2600);const q=this.duck.gain;q.setValueAtTime(.62,t);q.linearRampToValueAtTime(1,t+.15);}
 boom(t,v){const o=this.c.createOscillator(),g=this.env(t,v*.7,.75,.004);o.frequency.setValueAtTime(96,t);o.frequency.exponentialRampToValueAtTime(34,t+.35);o.connect(g).connect(this.out);o.start(t);o.stop(t+.8);this.band(t,.22,v*.3,240,.8);}
 snare(t,v){this.band(t,.17,v*.62,1900,.6);this.hiss(t,.13,v*.24,5200);const o=this.c.createOscillator(),g=this.env(t,v*.36,.12,.002);o.type='triangle';o.frequency.setValueAtTime(250,t);o.frequency.exponentialRampToValueAtTime(160,t+.08);o.connect(g).connect(this.out);o.start(t);o.stop(t+.15);}
 nz(t,d,v,type,f,q){const c=this.c,s=c.createBufferSource(),b=c.createBiquadFilter(),g=this.env(t,v,d,.002);s.buffer=this.nb;s.loop=true;b.type=type;b.frequency.value=f;b.Q.value=q;s.connect(b).connect(g).connect(this.out);s.start(t,Math.random());s.stop(t+d+.02);}
 hiss(t,d,v,f){this.nz(t,d,v,'highpass',f,.7);}band(t,d,v,f,q){this.nz(t,d,v,'bandpass',f,q);}
 metal(t,v){for(const f of[523,811,1370])this.osc(t,f,.16,v*.09,'square',this.echo);this.band(t,.09,v*.3,3100,3);}
 bass(t,n,d,v,soft){const c=this.c,g=this.env(t,v*.3,d,.004),q=c.createBiquadFilter();q.type='lowpass';q.Q.value=soft?1:5;q.frequency.setValueAtTime(soft?600:300+this.heat*320+500,t);q.frequency.exponentialRampToValueAtTime(140,t+d);q.connect(g).connect(this.duck);for(const[y,f]of[['sawtooth',1],[soft?'triangle':'square',.5]]){const o=c.createOscillator();o.type=y;o.frequency.value=hz(n+12)*f;o.connect(q);o.start(t);o.stop(t+d+.03);}}
 chug(t,n,d,v){const g=this.env(t,v*.42,d,.003);g.connect(this.drive);for(const k of[0,7,12]){const o=this.c.createOscillator();o.type='sawtooth';o.frequency.value=hz(n+12+k);o.detune.value=k*.7-4;o.connect(g);o.start(t);o.stop(t+d+.03);}}
 voice(t,f,d,v,type,cut,det,a,vib){const c=this.c,g=c.createGain(),q=c.createBiquadFilter();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.setValueAtTime(v*.85,t+Math.max(a+.001,d*.75));g.gain.linearRampToValueAtTime(0,t+d+.04);q.type='lowpass';q.frequency.setValueAtTime(cut*.5,t);q.frequency.linearRampToValueAtTime(cut,t+a*2);q.connect(g);g.connect(this.duck);g.connect(this.echo);for(const e of det){const o=c.createOscillator();o.type=type;o.frequency.value=f;o.detune.value=e;o.connect(q);if(vib&&d>.25){const l=c.createOscillator(),m=c.createGain();l.frequency.value=5.6;m.gain.setValueAtTime(0,t+.15);m.gain.linearRampToValueAtTime(f*.008,t+.4);l.connect(m).connect(o.frequency);l.start(t);l.stop(t+d+.06);}o.start(t);o.stop(t+d+.06);}}
 lead(t,f,d,v){this.voice(t,f,d,v*.105,'sawtooth',3600,[-7,7],.012,1);}
 horn(t,f,d,v){this.voice(t,f,d,v*.1,'sawtooth',1500,[-6,6],.05,1);this.voice(t,f/2,d,v*.09,'sawtooth',900,[0],.05);}
 pluck(t,f,d,v){this.osc(t,f,.34,v*.2,'triangle',this.echo);this.osc(t,f*2,.12,v*.05,'sine');}
 swell(t,f,d,v,to,cut,vox){const c=this.c,g=c.createGain(),q=c.createBiquadFilter();g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(v,t+d*.18);g.gain.setValueAtTime(v,t+d*.75);g.gain.linearRampToValueAtTime(0,t+d);q.type=vox?'bandpass':'lowpass';q.Q.value=vox?1.2:.7;q.frequency.value=cut;q.connect(g).connect(to);for(const e of[-9,8]){const o=c.createOscillator();o.type='sawtooth';o.frequency.value=f;o.detune.value=e;o.connect(q);o.start(t);o.stop(t+d+.05);}}
}
export{SONGS};
