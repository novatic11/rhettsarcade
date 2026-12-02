import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {weekKey,nextWeeklyReset,dealWeekly,weeklyFor,weeklyIds,ensureWeekly,checkWeekly,weeklyRows,rebaselineWeekly,questGames,questsFor,WEEKLY_KEY,ARCADE_WEEKLY} from '../public/quests-model.js';
import {STATS_KEY} from '../public/arcade-model.js';
class Storage{constructor(rows=[]){this.rows=new Map(rows);}getItem(k){return this.rows.get(k)??null;}setItem(k,v){this.rows.set(k,String(v));}removeItem(k){this.rows.delete(k);}}
const json=p=>JSON.parse(fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'));
const catalog=[...json('public/games.json').map(g=>({...g,archived:false})),...json('public/junkyard-games.json').map(g=>({...g,archived:true}))];
const stats=seconds=>JSON.stringify({v:1,since:1,games:{'square-off':{seconds,launches:1,lastPlayed:1}},unlocked:{}});

test('quest weeks start on Monday at midnight Central Time',()=>{
 assert.equal(weekKey(Date.parse('2026-12-01T18:00:00Z')),'2026-11-30');
 assert.equal(weekKey(Date.parse('2026-12-07T05:59:59Z')),'2026-11-30');
 assert.equal(weekKey(Date.parse('2026-12-07T06:00:00Z')),'2026-12-07');
 assert.equal(weekKey(Date.parse('2026-07-06T04:59:59Z')),'2026-06-29');
 assert.equal(nextWeeklyReset(Date.parse('2026-12-01T18:00:00Z')),Date.parse('2026-12-07T06:00:00Z'));
 assert.equal(nextWeeklyReset(Date.parse('2026-07-01T12:00:00Z')),Date.parse('2026-07-06T05:00:00Z'));
});

test('every week deals two different weekly quests, the same for everyone, harder than dailies',()=>{
 for(let w=0;w<40;w++){
  const week=new Date(Date.UTC(2026,0,5+7*w)).toISOString().slice(0,10),a=dealWeekly(week,catalog),b=dealWeekly(week,[...catalog].reverse());
  assert.equal(a.length,2);assert.notEqual(a[0].id,a[1].id);assert.deepEqual(a.map(q=>q.id),b.map(q=>q.id));
  for(const q of a)assert.match(q.id,/^weekly:/);
 }
 const ids=new Set(weeklyIds(questGames(catalog)));
 for(const g of questGames(catalog)){
  const daily=new Map(questsFor(g).map(q=>[q.id.split(':')[1],q.goal]));
  for(const q of weeklyFor(g)){assert(ids.has(q.id));const kind=q.id.split(':')[2];if(daily.has(kind))assert(q.goal>=daily.get(kind)*3,q.id);}
  assert(weeklyFor(g).find(q=>q.id.endsWith(':play45')).goal>questsFor(g).find(q=>q.id.endsWith(':play10')).goal);
 }
 for(const q of ARCADE_WEEKLY)assert(ids.has(q.id));
});

test('weekly quests count progress after they are dealt and finish once',()=>{
 const now=Date.parse('2026-12-02T18:00:00Z'),storage=new Storage([[STATS_KEY,stats(100)]]);
 storage.setItem(WEEKLY_KEY,JSON.stringify({week:weekKey(now),quests:[{id:'weekly:arcade:hours',base:100,done:null}],total:0}));
 assert.equal(ensureWeekly(storage,catalog,now).quests.length,1);
 assert.deepEqual(checkWeekly(storage,catalog,now),[]);
 storage.setItem(STATS_KEY,stats(3700));
 let view=weeklyRows(storage,catalog,now);assert.equal(view.rows[0].current,3600);assert.equal(view.rows[0].done,false);
 storage.setItem(STATS_KEY,stats(7400));
 assert.equal(checkWeekly(storage,catalog,now)[0].id,'weekly:arcade:hours');assert.deepEqual(checkWeekly(storage,catalog,now),[]);
 view=weeklyRows(storage,catalog,now);assert.equal(view.rows[0].done,true);assert.equal(view.total,1);
 // A new week deals fresh quests with fresh baselines.
 const next=Date.parse('2026-12-08T18:00:00Z'),fresh=ensureWeekly(storage,catalog,next);
 assert.equal(fresh.week,'2026-12-07');assert.equal(fresh.quests.length,2);assert(fresh.quests.every(q=>!q.done));
 // Restored saves restart unfinished weekly progress from the restored counters.
 storage.setItem(STATS_KEY,stats(50));rebaselineWeekly(storage,catalog,next);
 const hours=JSON.parse(storage.getItem(WEEKLY_KEY)).quests.find(q=>q.id==='weekly:arcade:hours');if(hours)assert.equal(hours.base,50);
});
