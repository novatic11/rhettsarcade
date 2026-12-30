// Map, light files and full simulated runs for Backrooms: For Survival.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMap,buildSurfaces,buildNav,buildZones,blocked,rng,LW,N,SIZE} from '../playtest/games/backrooms-for-survival/js/map.js';
import {Game,PAIR_TIME,SPRINT} from '../playtest/games/backrooms-for-survival/js/game.js';
import {buildLab} from '../playtest/games/backrooms-for-survival/js/lab.js';
import {Prologue,JOBS} from '../playtest/games/backrooms-for-survival/js/prologue.js';
import {Fall,LENGTH} from '../playtest/games/backrooms-for-survival/js/fall.js';
import {Dive,Litter,DIVE} from '../playtest/games/backrooms-for-survival/js/dive.js';
import {buildStore,buildWorks} from '../playtest/games/backrooms-for-survival/js/depths.js';
import {Store,Works,QUIET,TOP} from '../playtest/games/backrooms-for-survival/js/depth.js';
import {LINES,SILENT,lineId} from '../playtest/games/backrooms-for-survival/js/lines.js';
import {Unlock,UNLOCK} from '../playtest/games/backrooms-for-survival/js/unlock.js';
import {unpack,pose,KINDS} from '../playtest/games/backrooms-for-survival/js/ents.js';
import {buildProps} from '../playtest/games/backrooms-for-survival/js/props.js';
const dir=new URL('../playtest/games/backrooms-for-survival/',import.meta.url),read=f=>fs.readFileSync(new URL(f,dir));
// Every line anybody says in these runs is collected, to check that it has an entry for its voice clip.
const spoken=new Set(),say=Game.prototype.say;Game.prototype.say=function(s,h){spoken.add(s);return say.call(this,s,h);};
const map=buildMap(),{S,LH}=buildSurfaces(map),nav=buildNav(map);
// The map is the same every time, because the baked light depends on it.
assert.deepEqual(buildMap().g,map.g);
// Every open tile is reachable.
{const seen=new Uint8Array(N*N),start=Math.floor(map.spawn[1]*4)*N+Math.floor(map.spawn[0]*4),q=[start],open=i=>map.g[i]===0||map.g[i]===2;seen[start]=1;while(q.length){const i=q.pop();for(const k of[i-1,i+1,i-N,i+N])if(open(k)&&!seen[k]){seen[k]=1;q.push(k);}}let miss=0;for(let i=0;i<N*N;i++)if(open(i)&&!seen[i])miss++;assert.equal(miss,0);}
assert.ok(S.every(s=>s.ax>=0&&s.ax+s.w<=LW&&s.ay>=768&&s.ay+s.h<=LH),'surfaces fit in the light atlas');
assert.ok(map.src.length<=15&&Math.max(...buildZones(map))<=15,'flicker sources fit in the shader');
// The baked files match this map. VP8 headers hold the image size.
for(const f of['light.webp','flicker.webp']){const b=read(f),i=b.indexOf('VP8 ');assert.ok(i>0,f);assert.equal(b.readUInt16LE(i+14)&0x3fff,LW,f);assert.equal(b.readUInt16LE(i+16)&0x3fff,LH,f+' is from an older map: run scripts/survival/bake.mjs');}
assert.equal(read('probes.bin').length,SIZE*SIZE*2*8);
const models=buildProps();for(const p of map.props)assert.ok(models[p.t],'model '+p.t);
// Everything the run needs exists and can be walked to.
const from=nav.field(...map.spawn),reach=(o,d=.7)=>from[nav.cell(o.x+o.n[0]*d,o.z+o.n[1]*d)];
assert.equal(map.sites.length,4);assert.equal(map.exits.length,6);assert.ok(map.water.length>=6);
for(const o of[...map.sites,...map.exits])assert.ok(o&&reach(o)<200,'reachable fixture');
// A bot that only knows what a player can see plays whole runs: it follows the meter, reads the lamp and uses what is in reach.
function play(seed,{speed=SPRINT,stall=0}={}){
 const g=new Game(map,nav,rng(seed)),p={x:map.spawn[0],z:map.spawn[1],vx:0,vz:0,torch:true},dt=1/30,seen=[];let faints=0,flashes=[],last=-9,out=null,wait=stall;
 for(let n=0;n<30*60*20&&out===null;n++){
  const t=g.target(p.x,p.z);p.vx=p.vz=0;
  if(g.phase==='chase'&&wait>0)wait-=dt;
  else if(t){const d=g.dist(t.at,p.x,p.z);let to=g.way(t.at,p.x,p.z);
   if(t.k==='exit'&&d<2.6&&nav.see(nav.cell(p.x,p.z),nav.cell(...t.at)))to=[g.exit.x-g.exit.n[0],g.exit.z-g.exit.n[1]];
   const dx=to[0]-p.x,dz=to[1]-p.z,l=Math.hypot(dx,dz);
   if((t.k==='exit'||d>.5)&&!(t.k==='lamp'&&d<4)&&l>.02){const v=Math.min(speed,l/dt);p.vx=dx/l*v;p.vz=dz/l*v;}
   else if(t.k!=='lamp'&&t.k!=='exit'&&n%6===0){const eye=[p.x,1.66,p.z],use=q=>{const k=[q[0]-eye[0],q[1]-eye[1],q[2]-eye[2]],m=Math.hypot(...k),a=g.aim(eye,k.map(v=>v/m));assert.ok(a,'nothing to use at '+t.k);a.act();return a.name;};
    const local=(o,x,y,z)=>[o.x+Math.cos(o.a)*x+Math.sin(o.a)*z,y,o.z-Math.sin(o.a)*x+Math.cos(o.a)*z];
    if(t.k==='fuse')assert.equal(use(local(g.fuseCab,0,.9,.3)),'Search the cabinet');
    else{const s=map.sites.filter(q=>!q.off).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z))[0];
     if(s.kind==='code'&&seen.length){const k=seen.findIndex((v,i)=>g.dial[i]!==v);if(k>=0)assert.equal(use(local(s,.5+(k-1)*.13,1.08,.1)),'Dial '+(k+1));else use(local(s,0,1.3,.18));}
     else if(s.kind==='fuse'&&!s.side.v)assert.equal(use(local(s,.47,1.3,.1)),'Fit the fuse');
     else if(s.kind!=='code')use(local(s,0,1.3,.18));}}}
  const wx=p.vx,wz=p.vz;for(let k=0;k<2;k++){if(!blocked(map,p.x+wx*dt/2,p.z))p.x+=wx*dt/2;else if(!blocked(map,p.x,p.z+Math.sign(wz)*speed*dt/2))p.z+=Math.sign(wz)*speed*dt/4;if(!blocked(map,p.x,p.z+wz*dt/2))p.z+=wz*dt/2;else if(!blocked(map,p.x+Math.sign(wx)*speed*dt/2,p.z))p.x+=Math.sign(wx)*speed*dt/4;}g.update(dt,p,.4);
  for(const e of g.drain()){if(e.k==='faint'){faints++;if(e.chase){p.x=g.from[0];p.z=g.from[1];}}if(e.k==='out')out=e.time;
   // Count flashes the way a person would, using only their timing.
   if(e.k==='lamp'){const gap=g.time-last;last=g.time;if(e.d>8.5)flashes=[];else if(gap>2.5){if(flashes.length===3&&!seen.length)seen.push(...flashes);flashes=[1];}else if(!flashes.length);else if(gap>1)flashes.push(1);else flashes[flashes.length-1]++;}}
 }
 if(seen.length)assert.deepEqual(seen,g.code,'the lamp spells the code');return{out,faints,g};}
for(const seed of[1,2,3,4,5,6]){const r=play(seed);assert.ok(r.out,'run '+seed+' escaped');assert.equal(r.faints,0,'a sprinting player beats the dark');assert.equal(r.g.done,3);console.log('run',seed,'escaped in',Math.round(r.out)+'s, final sprint',Math.round(r.g.startDist)+'m');}
// Standing still in the chase means the dark catches you, and you get another try.
{const r=play(7,{stall:12});assert.ok(r.faints>=1);assert.ok(r.out);}
// Walking pace never gets through the wall, wrong codes never open the breaker, and one switch alone springs back.
assert.equal(play(8,{speed:2.35}).out,null);
{const g=new Game(map,nav,rng(3)),s=map.sites.find(q=>q.kind==='code'),a=map.sites.find(q=>q.kind==='pair'),p={x:50,z:57,vx:0,vz:0};g.pull(s);assert.ok(!s.off);g.pull(a);assert.ok(a.t>0);for(let i=0;i<(PAIR_TIME+1)*30;i++)g.update(1/30,p,.4);assert.ok(!a.off&&a.t===0&&g.done===0);
 for(let i=0;i<40*30;i++)g.update(1/30,p,0);assert.equal(g.falls,0,'darkness alone never hurts you');}
// The laboratory: its baked light matches, everything the jobs need can be walked to, and Lab 4 stays shut.
{const lab=buildLab(),{S:ls,LH:lh}=buildSurfaces(lab),ln=buildNav(lab);assert.deepEqual(buildLab().g,lab.g);assert.ok(ls.every(s=>s.ax+s.w<=LW&&s.ay+s.h<=lh)&&lab.src.length<=15);
for(const f of['lab-light.webp','lab-flicker.webp']){const b=read(f),i=b.indexOf('VP8 ');assert.equal(b.readUInt16LE(i+14)&0x3fff,LW,f);assert.equal(b.readUInt16LE(i+16)&0x3fff,lh,f+' is from an older map: run scripts/survival/bake.mjs 256 lab');}
assert.equal(read('lab-probes.bin').length,SIZE*SIZE*2*8);for(const p of lab.props)assert.ok(models[p.t],'model '+p.t);
assert.ok(!blocked(lab,...lab.spawn));const d=ln.field(...lab.spawn);assert.ok(d[ln.cell(44,47.4)]<200,'the taped doorway can be reached');for(const z of[45,43,39])assert.ok(!(d[ln.cell(44,z)]<200),'nobody gets past the tape');
// Pushing at the tape from many angles and places never gets a player through.
for(let x=42.6;x<45.4;x+=.05)assert.ok([46.1,46,45.9,45.8].some(z=>blocked(lab,x,z)),'gap in the tape at '+x.toFixed(2));
// A bot does the jobs. Every time, the floor goes in the middle of one, and not always the same one.
const kinds=new Set(),steps=new Set();for(let seed=1;seed<=40;seed++){const g=new Prologue(lab,ln,rng(seed)),p={x:lab.spawn[0],z:lab.spawn[1],vx:0,vz:0},dt=1/30,ev=[],pace=seed%2?2.35:SPRINT;let hold=0,n=0;
 for(;n<30*600&&g.phase!=='drop';n++){p.vx=p.vz=0;if(g.phase==='explore'){const t=g.compass?g.target(p.x,p.z):null,to=t?t.at:[17.1,50.6],dist=g.dist(to,p.x,p.z);
   if(dist>.35){hold=0;const w=g.way(to,p.x,p.z),dx=w[0]-p.x,dz=w[1]-p.z,l=Math.hypot(dx,dz)||1,v=Math.min(pace,l/dt);p.vx=dx/l*v;p.vz=dz/l*v;for(const[a,b]of[[p.vx*dt,0],[0,p.vz*dt]])if(!blocked(lab,p.x+a,p.z+b)){p.x+=a;p.z+=b;}}
   else if(t?.k!=='mark'){const L=(o,x,y,z)=>[o.x+Math.cos(o.a)*x+Math.sin(o.a)*z,y,o.z-Math.sin(o.a)*x+Math.cos(o.a)*z],q=!t?[lab.compass.x,.8,lab.compass.z]:t.k==='valve'?L(lab.valves[t.i],0,1.14,.35):t.k==='tune'?L(lab.reson,0,1.2,.1):t.k==='flash'?L(lab.flash,.12,.99,.12):t.k==='cells'?[lab.cells.x,.38,lab.cells.z]:L(lab.fuses,0,1.42,.1),e=[p.x,1.66,p.z],k=q.map((v,i)=>v-e[i]),m=Math.hypot(...k),a=g.aim(e,k.map(v=>v/m));assert.ok(a,'nothing to use for '+(t?.k||'compass'));if(!a.hold||(hold+=dt)>=a.hold.t){hold=0;a.act();}}}
  g.update(dt,p,1);ev.push(...g.drain().map(e=>e.k));}
 assert.equal(g.phase,'drop','prologue '+seed+' ends in a fall');assert.ok(g.job>=1&&g.job<=3&&g.n>=1&&g.n<=2,'in the middle of a job');assert.ok(g.torch&&g.lit&&lab.flash.off,'nobody reaches Level 0 without a working flashlight');assert.ok(ev.filter(e=>e==='slip').length===1&&ev.includes('compass'));kinds.add(g.kind);steps.add(g.job+'.'+g.n);}
assert.equal(kinds.size,3,'any job can be the one');assert.ok(steps.size>=5);console.log('prologue: 40 runs, fell during',[...kinds].join(', '));}
// Both bare hands: sound meshes, with skin textures to match.
for(const h of['grip','hold']){const b=read(`hand-${h}.bin`),n=b.readUInt32LE(0),c=b.readUInt32LE(4);assert.equal(b.length,8+n*14+c*2);assert.ok(n<65536&&c/3<10000,'light enough');for(let i=0;i<c;i++)assert.ok(b.readUInt16LE(8+n*14+i*2)<n);for(const f of['','-n'])assert.equal(read(`hand-${h}${f}.webp`).toString('latin1',8,12),'WEBP');}
// The fall always finishes, with sane numbers, and never leaves the shaft.
for(const calm of[false,true])for(let seed=1;seed<=8;seed++){const f=new Fall(seed%3-1,.2,calm,seed);let n=0;while(!f.done&&n++<2000){f.step(1/60);assert.ok([...f.pos,f.yaw,f.pitch,f.roll,f.dark,f.glow].every(Number.isFinite)&&Math.abs(f.pos[0])<=7&&Math.abs(f.pos[2])<6);assert.ok(f.items.length<=400);for(const i of f.items)assert.ok(i.t==='light'||models[i.t],i.t);if(calm)assert.equal(f.roll,0);}assert.ok(f.t<LENGTH+.1&&f.pos[1]<-100&&f.glow===1);}
for(const calm of[false,true])for(let seed=1;seed<=8;seed++){const f=new Dive(seed,.3,2,calm,seed);let n=0,seen=new Set();while(!f.done&&n++<2000){f.step(1/60);assert.ok([...f.pos,f.yaw,f.pitch,f.roll,f.dark,f.glow,f.open,f.hand,f.spin].every(Number.isFinite)&&f.items.length<=400);assert.ok(f.pos[1]>-f.bottom,'stays above the ceiling');for(const i of f.items){assert.ok(models[i.t],i.t);seen.add(i.t);}if(calm)assert.equal(f.roll,0);}
 assert.ok(f.t===DIVE&&f.bottom+f.pos[1]<.5&&seen.has('coil'));assert.ok(Math.abs(Math.sin((f.yaw-2)/2))<1e-6,'faces the way you wake up');}
{const l=new Litter(5,6);for(let i=0;i<60*20;i++)l.step(1/60);assert.ok(l.items.length===14&&l.items.every(i=>i.p[1]<.05&&Math.hypot(i.p[0]-5,i.p[2]-6)<3&&Math.abs(Math.hypot(...i.q)-1)<1e-6));}
// Levels 1 and 2: baked light matches, areas open strictly in order, and everything needed can be walked to.
for(const[name,make,Rules]of[['store',buildStore,Store],['works',buildWorks,Works]]){const m=make(),{S:ds,LH:dh}=buildSurfaces(m),n=buildNav(m);assert.deepEqual(make().g,m.g);assert.ok(ds.every(s=>s.ax+s.w<=LW&&s.ay+s.h<=dh)&&m.src.length<=15&&m.props.length<=400);
 for(const f of['light','flicker']){const b=read(name+'-'+f+'.webp'),i=b.indexOf('VP8 ');assert.equal(b.readUInt16LE(i+14)&0x3fff,LW);assert.equal(b.readUInt16LE(i+16)&0x3fff,dh,name+' light is from an older map: run scripts/survival/bake.mjs 256 '+name);}
 assert.equal(read(name+'-probes.bin').length,SIZE*SIZE*2*8);for(const p of m.props)assert.ok(models[p.t],'model '+p.t);assert.equal(m.gates.length,m.areas.length-1);
 const g=new Rules(m,n,rng(1));for(let k=0;k<m.areas.length;k++){const d=n.field(...m.spawn);m.areas.forEach((a,i)=>assert.equal(d[n.cell(...a.at)]<900,i<=k,name+' '+a.n+' with '+k+' gates open'));if(k<m.gates.length)g.shut(m.gates[k],false);}
 // A bot plays both levels. The careful one obeys each creature's rule, the careless one ignores them all.
 for(const[seed,dumb]of[[1,0],[2,0],[3,0],[4,1],[5,1],[6,0]]){const r=dive(m,n,Rules,name,seed,dumb);assert.ok(r.out,name+' '+seed+' stopped in '+r.g.here.n);assert.equal(r.areas,m.areas.length);if(!dumb)assert.equal(r.hits+r.g.falls,0,'following the rules is always enough');
  // Meetings stay rare: never two at once, each with a warning, and a long gap within an area.
  assert.ok(r.meets.length<=4&&r.share<.25,'too many meetings');for(let i=1;i<r.meets.length;i++)if(r.meets[i][1]===r.meets[i-1][1])assert.ok(r.meets[i][0]-r.gone[i-1]>=QUIET-1);if(seed===1)console.log(name,Math.round(r.out)+'s, meetings:',r.meets.map(q=>q[2]+' '+Math.round(q[0])+'s').join(', '));}
 // Doing nothing gets you caught, so the creatures are a real threat.
 const h=new Rules(m,n,rng(5)),k=name==='store'?1:4;while(h.area<k){h.shut(m.gates[h.area],false);h.enter();}h.step=1;h.calm=0;const p={x:m.areas[k].at[0],z:m.areas[k].at[1],vx:0,vz:0,yaw:0,torch:name==='works'};let hit=0;for(let i=0;i<30*40;i++){h.update(1/30,p,.3);hit+=h.drain().filter(e=>e.k==='hit').length;}assert.ok(hit,name+' creature never arrives');}
function dive(m,n,Rules,name,seed,dumb){const g=new Rules(m,n,rng(seed)),W=name==='works',p={x:m.spawn[0],z:m.spawn[1],vx:0,vz:0,yaw:0,torch:true},dt=1/30,meets=[],gone=[];let hold=0,out=0,areas=1,hits=0,busy=0;
 for(let q=0;q<30*60*15&&!out;q++){let t=g.target(),it=-1,wait=false,v=2.35;const b=g.mob,A=g.area;if(!t&&!W&&A===5)t={k:'lift',at:[88,7.2]};p.vx=p.vz=0;p.torch=true;
  if(t?.k==='pumps'){assert.ok(g.want.every(n=>Number.isInteger(n)&&n>=1&&n<=TOP),'a gauge can reach its number');it=g.set.findIndex((x,k)=>x!==g.want[k]);assert.ok(it>=0);m.gauge.forEach((p,k)=>{assert.equal(p.t,'gauge'+g.set[k]);assert.equal(m.need[k].t,'need'+g.want[k]);});assert.ok(g.goal.includes(g.want.join(', ')));const w=m.wheels[it];t.at=[w.x+Math.sin(w.a)*.9,w.z+Math.cos(w.a)*.9];}
  if(W&&A===7)v=SPRINT;if(!dumb){if(W&&(A===3||b?.k==='smiler'))p.torch=false;if(W&&A===5)v=1.25;if(b&&b.mode!=='warn'&&(b.k==='duller'||b.k==='hound')&&Math.hypot(b.x-p.x,b.z-p.z)<9){wait=true;p.yaw=Math.atan2(-(b.x-p.x),-(b.z-p.z));}
   if(W&&A===2&&!g.passing){const i=m.strips.findIndex(s=>p.x>s.x1&&p.x<s.x1+1.2);if(i>=0){const c=(g.pulse+i*1.7)%5.2;if(c<2.3||c>3.2)wait=true;}}}
  if(p.kick){p.x=p.kick;p.kick=0;}
  if(t&&!wait){const d=g.dist(t.at,p.x,p.z);if(d>.45){const w=g.way(t.at,p.x,p.z),dx=w[0]-p.x,dz=w[1]-p.z,l=Math.hypot(dx,dz)||1,s=Math.min(v,l/dt);p.vx=dx/l*s;p.vz=dz/l*s;p.yaw=Math.atan2(-dx,-dz);for(const[a,c]of[[p.vx*dt,0],[0,p.vz*dt]])if(!blocked(m,p.x+a,p.z+c)){p.x+=a;p.z+=c;}}
   else if(!['walk','gate','lantern'].includes(t.k)&&q%4===0){g.items=[];g.things();const i=it>=0?g.items[it]:g.items.find(i=>Math.hypot(i.p[0]-p.x,i.p[2]-p.z)<2.1);assert.ok(i,'nothing to use in '+g.here.n);const e=[p.x,1.66,p.z],k=i.p.map((x,j)=>x-e[j]),l=Math.hypot(...k),a=g.aim(e,k.map(x=>x/l));assert.ok(a,'cannot aim at '+i.name);if(!a.hold||(hold+=dt*4)>=a.hold.t){hold=0;a.act();}}}
  g.update(dt,p,g.dark||W&&A===4?0:.3);if(g.mob&&g.mob.mode!=='wait')busy++;
  for(const e of g.drain()){if(e.k==='warn'||e.k==='gone'&&!e.black)assert.ok(!g.shown(e.x,e.z)||e.k==='gone'&&e.lost,`${name}: ${e.k} in plain sight, ${g.here.n} ${e.x.toFixed(1)},${e.z.toFixed(1)} from ${p.x.toFixed(1)},${p.z.toFixed(1)}`);if(e.k==='warn')meets.push([g.time,g.here.n,e.mob]);if(e.k==='gone')gone.push(g.time);if(e.k==='hit')hits++;if(e.k==='area')areas++;if(e.k==='unlock'){assert.equal(g.used.size,3,'the door needs all three notes');g.unlock();}if(e.k==='faint')[p.x,p.z]=g.check;if(e.k==='down'||e.k==='escaped')out=e.time;}}
 return{out,g,areas,hits,meets,gone,share:busy*dt/g.time};}
// The dock code is written on three notes you can see, and nothing printed hangs in mid-air.
{const m=buildStore(),n=buildNav(m);for(let s=1;s<9;s++){const g=new Store(m,n,rng(s));assert.deepEqual(m.clues.map(c=>c.t),g.code.map((v,i)=>'note'+(i+1)+v));for(const c of m.clues)assert.ok(models[c.t]&&m.props.includes(c)&&!c.off);}
for(const make of[buildStore,buildWorks]){const q=make();for(const p of q.props)if(/^(note|poster|board|calendar|clock|breaker|fusebox|dials|valve)/.test(p.t)){const s=Math.sin(p.a),c=Math.cos(p.a),at=d=>q.at(Math.floor((p.x+s*d)*4),Math.floor((p.z+c*d)*4));assert.ok((at(-.1)===1||p.t==='dials')&&at(.1)!==1,p.t+' is not on a wall at '+p.x+', '+p.z);}}}
// The door cutscene ends with the right code showing, faces the open door and stays inside the room, skipped or not.
for(const skip of[0,1]){const m=buildStore(),u=new Unlock({x:57,h:1.66,z:50,yaw:2,pitch:0},m,[3,6,1]),e=[];let n=0;if(skip)u.skip();while(!u.done&&n++<1000){u.step(1/60);e.push(...u.drain());assert.ok(!blocked(m,u.view.x,u.view.z)||u.view.x>56.3,'camera in a wall');}e.push(...u.drain());assert.ok(u.t===UNLOCK&&e.filter(x=>x==='lift').length===1&&e.filter(x=>x==='press').length===3);assert.deepEqual(u.dial,[3,6,1]);assert.ok(!blocked(m,u.view.x,u.view.z)&&Math.abs(u.view.h-1.66)<1e-6&&Math.abs(Math.sin(u.view.yaw)-1)<.01);}
// Creature models: sound meshes, few enough bones for the shader, and poses with sane numbers.
for(const k of KINDS){const e=unpack(new Uint8Array(read('ent-'+k+'.bin')));assert.ok(e.bones.length<=16&&e.index.length/3<45000&&e.index.every(i=>i<e.n),k);for(let i=0;i<e.n;i++)assert.ok(e.vertices[i*18+15]<e.bones.length&&e.vertices[i*18+16]<e.bones.length);assert.ok(pose(e,k,3.3,1,.4,[5,0,6],1).every(Number.isFinite));}
{const all=[...new Set(Object.values(LINES).flat())],known=new Set(all);assert.equal(new Set(all.map(lineId)).size,all.length,'two lines share a file name');assert.ok(spoken.size>60);
 for(const f of['prologue.js','game.js','depth.js','main.js'])for(const m of read('js/'+f).toString().matchAll(/'((?:[^'\\\n]|\\.)*)'/g))if(/[a-zA-Z],? [a-zA-Z]/.test(m[1])&&/[.?!…”]$/.test(m[1])&&!/could not load/.test(m[1]))spoken.add(m[1]);
 for(const s of spoken)assert.ok(known.has(s)||SILENT.test(s),'not in js/lines.js: '+s);
 const clips=JSON.parse(read('voice/index.json')),files=fs.readdirSync(new URL('voice/',dir)).filter(f=>f.endsWith('.mp3')).map(f=>f.slice(0,-4));assert.deepEqual(Object.keys(clips).sort(),files.sort(),'run scripts/survival/voice.mjs');for(const id of files)assert.ok(clips[id]>.2&&clips[id]<20);
 if(files.length)for(const l of all)assert.ok(clips[lineId(l)],'no recording of: '+l);}
// The pump gauges, over many games: every number asked for is on the dial and is reached by turning that one wheel, and nothing else moves.
for(let seed=1;seed<=400;seed++){let q=seed*7919;const m=buildWorks(),g=new Works(m,buildNav(m),()=>{q=(q*16807)%2147483647;return q/2147483647;});g.area=1;g.begin();for(let round=0;round<2;round++){assert.equal(g.step,round);const want=[...g.want];for(let i=0;i<3;i++){let n=0;while(g.set[i]!==want[i]){const before=[...g.set];g.items=[];g.things();assert.ok(g.items[i].name.includes('needs '+want[i]));g.items[i].act();assert.ok(++n<=TOP,'wheel reaches '+want[i]);if(g.step===round&&!g.passing)g.set.forEach((v,k)=>{if(k!==i)assert.equal(v,before[k]);});}if(i<2)assert.deepEqual(g.want,want);}}assert.ok(g.passing,'the gate opens');}
const page=read('index.html').toString();for(const id of read('js/main.js').toString().matchAll(/\$\('#([\w]+)'\)/g))assert.ok(page.includes('id="'+id[1]+'"'),id[1]);
// The listing: in the Playtest catalog until release, then in the main library.
const listed=f=>JSON.parse(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8')).find(g=>g.id==='backrooms-for-survival');
const early=listed('playtest/catalog.json'),card=early||listed('public/games.json');
assert.ok(card);for(const u of[card.cover,card.url])assert.ok(fs.existsSync(new URL(early?'../playtest/games/'+u.slice('/api/playtest/game/'.length):'../public/'+u,import.meta.url)),u);
for(const f of fs.readdirSync(new URL('js/',dir)))assert.ok(!/benchmark/i.test(read('js/'+f).toString()),f+' has leftovers');
console.log('Backrooms: For Survival checks passed');
