// Premade towers, the one-path rule and the five art styles.
import test from 'node:test';import assert from 'node:assert/strict';
import {make,start,play,kit,valid,templates,manifest} from './studio-harness.mjs';
import {PREMADE,TOWER_SETS,towerDesign} from '../public/studio/engine/towers.js';
import {nextUps,upgrade} from '../public/studio/engine/genres/tower.js';
const names=d=>[...new Set(JSON.stringify(d).match(/(?<=")(?:ui-)?(?:px|ct|nx|pc|cr|ic|fx|bg)-[a-z0-9-]+(?=")/g)||[])];
const STYLES=kit.STYLES.map(s=>s[0]),ids=new Map(manifest.assets.map(a=>[a.id,a]));
const each=fn=>{for(const t of Object.keys(templates.LAYOUTS))for(const [l] of templates.LAYOUTS[t])fn(t,l);};
test('every premade tower has two paths of four upgrades and its own art in every style',()=>{
 assert.equal(TOWER_SETS.length,16);assert.equal(PREMADE.length,128);assert.equal(new Set(PREMADE.map(t=>t.id)).size,128);assert.equal(new Set(PREMADE.map(t=>t.name)).size,128);
 for(const t of PREMADE)for(const s of STYLES){const P=kit.STYLE_PREFIX[s],d=towerDesign(t,P),p=kit.defaults(kit.ROSTER.tower.tower,d.p);
  for(const k of 'ab'){const l=p.ups.filter(u=>u.path===k);assert.equal(l.length,4,t.id);for(let i=1;i<4;i++)assert.ok(l[i].cost>l[i-1].cost,t.id+' prices rise');assert.equal(new Set(l.map(u=>u.n)).size,4);}
  for(const a of [d.a,p.shot,...p.ups.map(u=>u.a)].filter(Boolean))assert.ok(ids.has(a),a);assert.equal(ids.get(d.a).s,s);
  const g=make('tower','blank',s);g.roster=[...g.roster.filter(r=>r.kind!=='tower'),{id:'one',kind:'tower',name:d.name,a:d.a,p}];assert.deepEqual(valid.cleanGame(structuredClone(g)).roster.find(r=>r.id==='one'),g.roster.at(-1),t.id+' is kept as it is');}});
test('a game can hold every premade tower at once',()=>{const g=make('tower','example','paper');g.roster.push(...PREMADE.map((t,i)=>{const d=towerDesign(t,'pc-');return {id:'p'+i,kind:'tower',name:d.name,a:d.a,p:kit.defaults(kit.ROSTER.tower.tower,d.p)};}));const c=valid.cleanGame(structuredClone(g));assert.equal(c.roster.length,g.roster.length);assert.ok(JSON.stringify(c).length<kit.LIMITS.bytes);});
test('buying on one path closes the other one for good',()=>{const d=make('tower','example','cartoon'),g=start(d);play(g,1);g.stats.coins=1e6;for(const way of ['a','b']){const t=g.makeEnt({id:'tower',from:'t1',t:'towerunit',x:80,y:80,w:30,h:30,a:d.roster.find(r=>r.id==='t1').a,p:structuredClone(d.roster.find(r=>r.id==='t1').p)});t.ups=[];t.spent=0;g.ents.push(t);
  const other=way==='a'?'b':'a',stale=nextUps(t).find(u=>u.path===other);assert.equal(nextUps(t).filter(u=>u.locked).length,0);upgrade(g,t,nextUps(t).find(u=>u.path===way));assert.equal(t.ups.length,1);assert.ok(nextUps(t).find(u=>u.path===other).locked);
  const left=g.stats.coins;upgrade(g,t,stale);upgrade(g,t,nextUps(t).find(u=>u.path===other));assert.equal(t.ups.length,1);assert.equal(g.stats.coins,left,'a closed path takes no coins');for(let i=0;i<6;i++)upgrade(g,t,nextUps(t).find(u=>u.path===way));assert.equal(t.ups.length,4);assert.ok(nextUps(t).find(u=>u.path===way).done);}
 assert.deepEqual(g.log.problems,[]);});
test('every starter, theme and style uses art that exists',()=>{for(const s of STYLES)for(const [th] of kit.THEMES)each((t,l)=>{const d=make(t,l,s,th);for(const a of names(d))assert.ok(ids.has(a),[s,th,t,l,a].join(' '));});});
test('starters in Paper craft and Crayon are clean and use only their own art',()=>each((t,l)=>{for(const s of ['paper','crayon']){const d=make(t,l,s,'nature');assert.equal(d.style,s);assert.deepEqual(valid.cleanGame(structuredClone(d)),d,t+' '+l);assert.deepEqual(valid.checkGame(d).filter(x=>x.level==='error'),[],t+' '+l+' '+s);const odd=names(d).filter(a=>ids.get(a).s!==s&&!/^(ic-|fx-|px-hand$)/.test(a)&&ids.get(a).s!=='any');assert.deepEqual(odd,[],t+' '+l+' '+s);}}));
test('every starter level runs in Paper craft and Crayon',()=>each((t,l)=>{for(const st of ['paper','crayon']){const d=make(t,l,st);for(const s of d.scenes.filter(x=>x.kind==='level')){const g=start(d,{level:s.id});play(g,5);assert.deepEqual(g.log.problems,[],t+' '+l+' '+s.name);}}}));
test('the new styles have every kind of art a game needs',()=>{for(const s of ['paper','crayon'])for(const [c,n] of Object.entries({hero:5,enemy:30,boss:6,item:12,power:6,weapon:6,tower:384,shot:30,terrain:6,background:9,building:8,furniture:3,decor:15,trap:3,button:4,panel:4}))assert.ok(manifest.assets.filter(a=>a.s===s&&a.c===c).length>=n,s+' '+c+' '+manifest.assets.filter(a=>a.s===s&&a.c===c).length);});
