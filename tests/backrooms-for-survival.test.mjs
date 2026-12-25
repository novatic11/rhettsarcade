// Map, light files and creature checks for the Backrooms: For Survival graphics test.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildMap,buildSurfaces,buildNav,buildZones,LW,N,SIZE} from '../playtest/games/backrooms-for-survival/js/map.js';
import {Creature,ANIMS,BONES} from '../playtest/games/backrooms-for-survival/js/creature.js';
const dir=new URL('../playtest/games/backrooms-for-survival/',import.meta.url),read=f=>fs.readFileSync(new URL(f,dir));
const map=buildMap(),{S,LH}=buildSurfaces(map),nav=buildNav(map);
// The map is the same every time, because the baked light depends on it.
assert.deepEqual(buildMap().g,map.g);
// Every open tile is reachable.
{const seen=new Uint8Array(N*N),start=Math.floor(map.spawn[1]*4)*N+Math.floor(map.spawn[0]*4),q=[start],open=i=>map.g[i]===0||map.g[i]===2;seen[start]=1;while(q.length){const i=q.pop();for(const k of[i-1,i+1,i-N,i+N])if(open(k)&&!seen[k]){seen[k]=1;q.push(k);}}let miss=0;for(let i=0;i<N*N;i++)if(open(i)&&!seen[i])miss++;assert.equal(miss,0);}
for(const p of[map.tv,map.lamp,...map.wet])assert.ok(nav.path(...map.spawn,p[0],p[1]).length,'reachable set piece');
assert.ok(S.every(s=>s.ax>=0&&s.ax+s.w<=LW&&s.ay>=768&&s.ay+s.h<=LH),'surfaces fit in the light atlas');
assert.ok(map.src.length<=15&&Math.max(...buildZones(map))<=15,'flicker sources fit in the shader');
// The baked files match this map. VP8 headers hold the image size.
for(const f of['light.webp','flicker.webp']){const b=read(f),i=b.indexOf('VP8 ');assert.ok(i>0,f);assert.equal(b.readUInt16LE(i+14)&0x3fff,LW,f);assert.equal(b.readUInt16LE(i+16)&0x3fff,LH,f+' is from an older map: run scripts/survival/bake.mjs');}
assert.equal(read('probes.bin').length,SIZE*SIZE*2*8);
// Animations stay finite, and a planted foot never slides.
for(const a of ANIMS){const c=new Creature(20,10);c.state=a;c.path=[[20,80]];let slide=0;for(let i=0;i<600;i++){const before=c.lim.map(l=>[...l.pos,l.on]);c.update(1/60);assert.ok(c.bones.every(Number.isFinite),a);c.lim.slice(0,2).forEach((l,k)=>{if(!l.on&&!before[k][3])slide=Math.max(slide,Math.hypot(l.pos[0]-before[k][0],l.pos[2]-before[k][2]));});}assert.ok(slide<1e-9,a+' foot slid '+slide);assert.equal(c.bones.length,BONES*12);}
const page=read('index.html').toString();for(const id of read('js/main.js').toString().matchAll(/\$\('#([\w]+)'\)/g))assert.ok(page.includes('id="'+id[1]+'"'),id[1]);
const card=JSON.parse(fs.readFileSync(new URL('../playtest/catalog.json',import.meta.url),'utf8')).find(g=>g.id==='backrooms-for-survival');
assert.ok(card);for(const u of[card.cover,card.url])assert.ok(fs.existsSync(new URL('../playtest/games/'+u.slice('/api/playtest/game/'.length),import.meta.url)),u);
console.log('Backrooms: For Survival checks passed');
