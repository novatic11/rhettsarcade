// The rules, with no drawing or input, so tests can play a whole run.
// The walls are only solid because the building hums. Three breakers make the hum. Kill all three and one
// wall forgets it is solid; then the lights die room by room and you have to sprint through it.
import {N,SIZE} from './map.js';
export const PAIR_TIME=9.5,LEAP=3.1,RUNUP=2.4,FRONT_SPEED=3.75,SPRINT=5.1;
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),pt=(p,x,y,z)=>{const c=Math.cos(p.a),s=Math.sin(p.a);return[p.x+c*x+s*z,y,p.z-s*x+c*z];},front=(o,d)=>[o.x+o.n[0]*d,o.z+o.n[1]*d];
export class Game{
 constructor(map,nav,rand=Math.random){this.map=map;this.nav=nav;this.rand=rand;this.reset();}
 reset(){
  const m=this.map,R=this.rand;for(const s of m.sites){s.off=false;s.met=false;s.t=0;s.lever.v=0;if(s.side)s.side.v=0;}
  this.code=[0,0,0].map(()=>1+Math.floor(R()*5));if(this.code[0]===this.code[1]&&this.code[1]===this.code[2])this.code[1]=this.code[1]%5+1;this.dial=[0,0,0];this.codeSeen=false;this.lampT=0;
  this.hasFuse=false;this.battery=1;this.nerve=1;this.done=0;this.phase='explore';this.t=0;this.time=0;this.front=0;this.exit=null;this.power=1;this.events=[];this.falls=0;
  const site=m.sites.find(s=>s.kind==='fuse'),d=this.nav.field(...front(site,.7)),at=(p)=>d[this.nav.cell(p.x+Math.sin(p.a)*.8,p.z+Math.cos(p.a)*.8)];
  this.cabs=m.props.filter(p=>p.t==='cabinet');for(const c of this.cabs){c.v=0;c.open=false;c.loot='';}
  this.fuseCab=this.cabs.filter(c=>at(c)<1e8).sort((a,b)=>Math.abs(at(a)-26)-Math.abs(at(b)-26))[0];this.fuseCab.loot='fuse';
  this.cabs.filter(c=>c!==this.fuseCab).forEach((c,i)=>c.loot=['battery','water','battery',''][i%4]);for(const w of m.water)w.off=false;
  this.fields=new Map();this.check=[...m.spawn];this.lines=[];this.lineT=0;
 }
 say(text,hold=5){if(this.phase!=='slip')hold=Math.max(hold,1+text.length*.042);this.lineT=hold+.3;this.events.push({k:'say',text,hold});}
 // Things the character says one after another, each long enough to read.
 talk(l){this.lines.push(...l);}
 speak(dt){this.lineT-=dt;if(this.lineT<=0&&this.lines.length){const s=this.lines.shift();this.say(s,1.4+s.length*.052);}}
 ev(k,o={}){this.events.push({k,...o});}
 get left(){return 3-this.done;}
 // Which thing the hum meter listens to, and what to call it.
 target(px,pz){
  if(this.phase==='chase')return{k:'exit',name:'The thin wall',at:front(this.exit,RUNUP)};if(this.phase!=='explore')return null;
  const S=this.map.sites,pair=S.filter(s=>s.kind==='pair');
  const ticking=pair.find(s=>s.t>0);if(ticking){const o=pair.find(s=>s!==ticking);return{k:'pair2',name:'Second switch',at:front(o,.7)};}
  const open=S.filter(s=>!s.off&&(s.kind!=='pair'||s===pair[0]||s===pair[1]));let best=null,bd=1e9;
  for(const s of open){let d=this.dist(front(s,.7),px,pz);if(s.met)d-=40;if(d<bd){bd=d;best=s;}}
  if(!best)return null;if(best.met&&best.kind==='code'&&!this.codeSeen)return{k:'lamp',name:'Broken lamp',at:[...this.map.lamp]};
  if(best.met&&best.kind==='fuse'&&!this.hasFuse&&best.side.v===0){const c=this.fuseCab;return{k:'fuse',name:'Spare fuse',at:[c.x+Math.sin(c.a)*.8,c.z+Math.cos(c.a)*.8]};}
  return{k:'breaker',name:'Breaker',at:front(best,.7)};
 }
 fieldTo(p){const k=this.nav.cell(...p);let f=this.fields.get(k);if(!f){if(this.fields.size>32)this.fields.delete(this.fields.keys().next().value);f=this.nav.field(...p);this.fields.set(k,f);}return f;}
 dist(p,x,z){const c=this.nav.cell(x,z);return c<0?1e9:this.fieldTo(p)[c];}
 // The next spot to walk to on the way to p: as far down the route as you can see.
 way(p,x,z){const f=this.fieldTo(p),M=this.nav.M,a=this.nav.cell(x,z);if(a<0)return p;let c=a,out=a;for(let i=0;i<26;i++){let b=c;for(const k of[1,-1,M,-M,M+1,M-1,1-M,-1-M])if(f[c+k]<f[b])b=c+k;if(b===c)break;c=b;if(!i||this.nav.see(a,c))out=c;else break;}
  return out===a||f[a]<.6||f[out]===0?p:[(out%M)*.5+.25,(out/M|0)*.5+.25];}
 // The broken lamp counts out the code: flashes, a gap, flashes, a gap, flashes, then a long dark pause.
 lampOn(){let t=this.lampT;for(let i=0;i<3;i++){for(let k=0;k<this.code[i];k++){if(t<.24)return true;t-=.55;if(t<0)return false;}t-=1.25;if(t<0)return false;}return false;}
 get lampLen(){return this.code.reduce((a,b)=>a+b)*.55+3*1.25+2;}
 // Everything the player could use right now, nearest to the centre of the view first.
 aim(eye,dir){
  let best=null,bs=.80;const add=(p,name,act)=>{const d=[p[0]-eye[0],p[1]-eye[1],p[2]-eye[2]],l=Math.hypot(...d);if(l>2.15)return;const c=(d[0]*dir[0]+d[1]*dir[1]+d[2]*dir[2])/(l||1);if(c>bs){bs=c;best={name,act};}};
  if(this.phase!=='explore')return null;
  for(const s of this.map.sites){if(Math.hypot(s.x-eye[0],s.z-eye[2])>2.6||(eye[0]-s.x)*s.n[0]+(eye[2]-s.z)*s.n[1]<0)continue;if(!s.off&&!(s.kind==='pair'&&s.t>0))add(pt(s,0,1.3,.18),'Pull the breaker',()=>this.pull(s));
   if(s.kind==='code'&&!s.off)for(let k=0;k<3;k++)add(pt(s,.5+(k-1)*.13,1.08,.1),`Dial ${k+1}`,()=>this.turn(k));
   if(s.kind==='fuse'&&!s.side.v)add(pt(s,.47,1.3,.1),this.hasFuse?'Fit the fuse':'Empty fuse holder',()=>this.fit(s));}
  for(const c of this.cabs)if(!c.open&&Math.hypot(c.x-eye[0],c.z-eye[2])<2.4)add(pt(c,0,.9,.3),'Search the cabinet',()=>this.search(c));
  for(const w of this.map.water)if(!w.off&&Math.hypot(w.x-eye[0],w.z-eye[2])<2.2)add([w.x,.14,w.z],'Drink the almond water',()=>this.drink(w));
  return best;
 }
 turn(k){this.dial[k]=this.dial[k]%6+1;this.map.sites.find(s=>s.kind==='code').side.v=this.dial[0]+this.dial[1]*7+this.dial[2]*49;this.ev('click');}
 fit(s){if(!this.hasFuse){this.say('The holder is empty. Somebody filed the spare fuse in a cabinet. Under F, I hope.');this.ev('click');return;}this.hasFuse=false;s.side.v=1;this.ev('clunk');this.say('The fuse snaps in. Oh, that is a satisfying click. Now the breaker.',3);}
 drink(w){w.off=true;this.nerve=1;this.ev('pickup');this.say('Almond water. My hands stopped shaking. Sample size of one, but I am convinced.',3);}
 search(c){c.open=true;this.ev('drawer',{x:c.x,z:c.z});if(c.loot==='fuse'){this.hasFuse=true;this.ev('pickup');this.say('A big fuse, still warm. Warm means recent. This belongs in the second panel.');}else if(c.loot==='battery'){this.battery=Math.min(1,this.battery+.6);this.ev('pickup');this.say('Fresh batteries. Three volts of pure happiness.',3);}else if(c.loot==='water'){this.nerve=1;this.ev('pickup');this.say('Almond water. Pulse dropping to merely alarming.',3);}else this.say('Blank forms. Bureaucracy, but without the content. So, bureaucracy.',2.5);}
 pull(s){
  if(s.off)return;
  if(s.kind==='code'&&this.dial.some((d,i)=>d!==this.code[i]))return this.shock('It kicks back. Wrong numbers. That hurt my hand and my pride.');
  if(s.kind==='fuse'&&!s.side.v)return this.shock('Dead. No fuse, no circuit, no fun. It needs one before it will move.');
  if(s.kind==='pair'){const o=this.map.sites.find(q=>q.kind==='pair'&&q!==s);s.t=PAIR_TIME;s.met=o.met=true;this.ev('clunk');if(o.t<=0){this.say('It’s winding back! Second switch! Run, nerd, run!',4);return;}o.t=s.t=0;o.off=s.off=true;}else s.off=true;
  this.done++;this.check=front(s,.9);this.ev('breaker',{n:this.done});this.power=[1,.84,.66,.0][this.done];
  if(this.done===3){this.phase='silence';this.t=0;this.last=s;}else this.say(this.done===1?'The hum dropped. That’s one breaker, and one hypothesis still alive. Two left.':'Quieter, and the lights are sagging. Same supply. One breaker left.');
 }
 shock(text){this.nerve=Math.max(.05,this.nerve-.12);this.ev('shock');this.say(text);}
 startChase(px,pz){
  const from=[px,pz];if(!this.exit){this.exit=this.map.exits.map(e=>[Math.abs(this.dist(front(e,RUNUP),px,pz)-68),e]).sort((a,b)=>a[0]-b[0])[0][1];}
  const f=this.field=this.fieldTo(front(this.exit,RUNUP)),M=this.nav.M,d=new Uint8Array(SIZE*SIZE),raw=new Float32Array(SIZE*SIZE);
  for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){let b=1e9;for(const k of[0,1,M,M+1])b=Math.min(b,f[(z*2)*M+x*2+k]);raw[z*SIZE+x]=b;}
  for(let pass=0;pass<10;pass++){const c=raw.slice();for(let z=0;z<SIZE;z++)for(let x=0;x<SIZE;x++){const i=z*SIZE+x;if(c[i]<1e8)continue;let b=1e9;if(x)b=Math.min(b,c[i-1]);if(x<SIZE-1)b=Math.min(b,c[i+1]);if(z)b=Math.min(b,c[i-SIZE]);if(z<SIZE-1)b=Math.min(b,c[i+SIZE]);if(b<1e8)raw[i]=b+.5;}}
  for(let i=0;i<d.length;i++)d[i]=Math.min(255,raw[i]);
  this.phase='chase';this.t=0;this.power=1;this.from=from;this.startDist=f[this.nav.cell(...from)];this.front=this.startDist+13;this.nerve=Math.max(this.nerve,.8);this.ev('chase',{dist:d});this.say('One wall just forgot it’s solid! And the dark is coming! RUN!',5);
 }
 // p: {x,z,vx,vz,wantX,wantZ,torch}; light: brightness where the player stands, 0 to about 1.
 update(dt,p,light){
  this.time+=dt;this.t+=dt;if(this.phase==='explore')this.speak(dt);else this.lines=[];const was=this.lampOn();this.lampT+=dt;if(this.lampT>this.lampLen)this.lampT=0;const on=this.lampOn();const nearLamp=Math.hypot(p.x-this.map.lamp[0],p.z-this.map.lamp[1]);
  if(on&&!was)this.ev('lamp',{d:nearLamp});if(nearLamp<8.5&&this.phase==='explore'){if(this.lampT===0||this.lampWatch===undefined)this.lampWatch=this.lampT<.1?1:0;if(this.lampT+dt*1.5>this.lampLen&&this.lampWatch&&!this.codeSeen){this.codeSeen=true;const s=this.map.sites.find(q=>q.kind==='code');this.say(s.met?'Three bursts of flashes. Three digits. I love it when buildings do base ten.':'That lamp isn’t broken, it’s periodic. Three bursts, over and over. It’s counting.',5);}}else this.lampWatch=undefined;
  for(const s of this.map.sites){
   if(s.t>0){const a=Math.ceil(s.t);s.t-=dt;if(Math.ceil(s.t)!==a)this.ev('tick',{x:s.x,z:s.z,left:s.t});if(s.t<=0&&!s.off){s.t=0;this.ev('clunk');this.say('Too slow, the first one sprang back. Curse these theoretical legs.',3);}}
   const v=s.off?100:s.kind==='pair'?s.t/PAIR_TIME*100:0;s.lever.v+=cl(v-s.lever.v,-dt*420,dt*420);
   if(!s.met&&this.phase==='explore'&&Math.hypot(p.x-s.x,p.z-s.z)<3.2&&(p.x-s.x)*s.n[0]+(p.z-s.z)*s.n[1]>0){s.met=true;this.say(s.kind==='code'?'There’s a note: “Three numbers. The broken lamp keeps counting them out.” At least they left documentation.':s.kind==='fuse'?'There’s a note: “No fuse, no breaker. I filed the spare. Your meter can hear it.” Filed it. Of course they did.':'There’s a note: “Two switches, one circuit. Pull both before the first springs back.” It’s a sprint. Wonderful.',7);if(s.kind==='pair')for(const q of this.map.sites)if(q.kind==='pair')q.met=true;}}
  for(const c of this.cabs)c.v=Math.min(100,c.v+(c.open?dt*220:0));
  if(p.torch){this.battery=Math.max(0,this.battery-dt/300);if(this.battery===0&&!this.dead){this.dead=true;this.ev('dead');this.say('The flashlight is dead. Cabinets might have batteries. Office people hoard batteries, it’s a law of nature.');}}if(this.battery>0)this.dead=false;
  // Nerve: darkness wears it down, light brings it back.
  const dark=light<.045&&!(p.torch&&this.battery>0),chase=this.phase==='chase';
  if(chase){this.front=Math.max(4,this.front-(this.t>1.5?FRONT_SPEED*dt:0));const c=this.nav.cell(p.x,p.z);this.pd=this.fieldTo(front(this.exit,RUNUP))[c]??0;const behind=this.pd-this.front;this.nerve=cl(this.nerve+(behind>0?-dt/3.2:dt/5),0,1);}
  else if(this.phase==='explore')this.nerve=cl(this.nerve+(dark?-dt/28:light>.12?dt/14:dt/60),0,1);
  if(this.nerve<=0&&(chase||this.phase==='explore')){this.falls++;this.ev('faint',{chase});this.nerve=1;if(chase){this.phase='retry';this.t=0;}else this.say('I lost some time there. New rule in the notebook: stay near the light.');}
  if(this.phase==='silence'&&this.t>3.2)this.startChase(p.x,p.z);
  if(this.phase==='retry'&&this.t>1.4)this.startChase(...this.from);
  if(chase&&this.phase==='chase'){const e=this.exit,q=(p.x-e.x)*e.n[0]+(p.z-e.z)*e.n[1],side=Math.abs((p.x-e.x)*e.n[1]-(p.z-e.z)*e.n[0]),v=-(p.vx*e.n[0]+p.vz*e.n[1]);
   if(q>-.1&&q<.62&&side<.95){if(v>LEAP){this.phase='out';this.t=0;this.ev('out',{time:this.time});}else if(v>.4&&this.time-(this.pushT||-9)>2.5){this.pushT=this.time;this.ev('push',{n:e.n});this.say('It pushes back. I need more momentum. Take a run at it!',2.5);}}}
 }
 drain(){const e=this.events;this.events=[];return e;}
}
