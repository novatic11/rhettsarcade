// Map, light files and full simulated runs for Backrooms: For Survival.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMap,buildSurfaces,buildNav,buildZones,blocked,rng,LW,N,SIZE} from '../playtest/games/backrooms-for-survival/js/map.js';
import {Game,PAIR_TIME,SPRINT} from '../playtest/games/backrooms-for-survival/js/game.js';
import {buildProps} from '../playtest/games/backrooms-for-survival/js/props.js';
const dir=new URL('../playtest/games/backrooms-for-survival/',import.meta.url),read=f=>fs.readFileSync(new URL(f,dir));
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
{const g=new Game(map,nav,rng(3)),s=map.sites.find(q=>q.kind==='code'),a=map.sites.find(q=>q.kind==='pair'),p={x:50,z:57,vx:0,vz:0};g.pull(s);assert.ok(!s.off&&g.nerve<1);g.pull(a);assert.ok(a.t>0);for(let i=0;i<(PAIR_TIME+1)*30;i++)g.update(1/30,p,.4);assert.ok(!a.off&&a.t===0&&g.done===0);
 for(let i=0;i<40*30;i++)g.update(1/30,p,0);assert.ok(g.falls>=1,'darkness wears you down');}
const page=read('index.html').toString();for(const id of read('js/main.js').toString().matchAll(/\$\('#([\w]+)'\)/g))assert.ok(page.includes('id="'+id[1]+'"'),id[1]);
const card=JSON.parse(fs.readFileSync(new URL('../playtest/catalog.json',import.meta.url),'utf8')).find(g=>g.id==='backrooms-for-survival');
assert.ok(card);for(const u of[card.cover,card.url])assert.ok(fs.existsSync(new URL('../playtest/games/'+u.slice('/api/playtest/game/'.length),import.meta.url)),u);
for(const f of fs.readdirSync(new URL('js/',dir)))assert.ok(!/creature|bench/i.test(read('js/'+f).toString()),f+' has leftovers');
console.log('Backrooms: For Survival checks passed');
