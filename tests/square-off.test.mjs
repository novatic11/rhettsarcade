import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {createGame,startRun,nextRound,updateGame,chooseUpgrade,reroll,upgradePool,upgradeDetails,nextBossHealth,WEAPON_NAMES} from '../public/games/square-off/engine.js';
import {CHALLENGES,DIFFICULTY_ORDER} from '../public/games/square-off/modes.js';
import {GAME_ACHIEVEMENTS,measure,saveReader} from '../public/game-achievements.js';
import {SAVE_GROUPS} from '../public/save-code.js';
class Storage{constructor(rows=[]){this.rows=new Map(rows);}getItem(k){return this.rows.get(k)??null;}setItem(k,v){this.rows.set(k,String(v));}}
function begin(options){const g=createGame();startRun(g,options);g.phase='combat';return g;}
function win(g){g.boss.hp=.01;g.player.invulnerable=9;g.projectiles.push({owner:'player',kind:'bullet',x:g.boss.x,y:g.boss.y,px:g.boss.x,py:g.boss.y,vx:0,vy:0,speed:0,damage:50,radius:9,life:1,age:0,delay:0,bounces:0});for(let i=0;i<9&&g.phase==='combat';i++)updateGame(g,1/60,{});}
test('Normal keeps the original numbers and the other difficulties surround it',()=>{
 const hp=Object.fromEntries(DIFFICULTY_ORDER.map(difficulty=>[difficulty,begin({difficulty}).boss]));
 assert.equal(hp.normal.maxHp,400);assert.equal(hp.normal.damage,10);assert(hp.easy.maxHp<400&&hp.hard.maxHp>400&&hp.insane.maxHp>hp.hard.maxHp);
 assert(hp.easy.damage<10&&hp.hard.damage>10&&hp.insane.damage>hp.hard.damage);assert.equal(hp.insane.attackList.length,2);assert.equal(hp.hard.attackList.length,1);
 const g=begin();assert.equal(g.difficulty,'normal');assert.equal(nextBossHealth(g),520);
});
test('every upgrade applies cleanly and can be described',()=>{
 for(const side of['player','boss']){const g=begin(),seen=new Set();
  for(let i=0;i<400;i++){const pool=upgradePool(g,side),u=pool.find(x=>!seen.has(x.id))||pool[i%pool.length];seen.add(u.id);const d=upgradeDetails(g,u,side);assert(d.changes.length>0,u.id);for(const c of d.changes)assert(!/NaN|undefined/.test(c.before+c.after),u.id);u.apply(g);}
  if(side==='player')assert.equal(g.player.weaponList.length,Object.keys(WEAPON_NAMES).length);
  for(let i=0;i<900&&g.phase==='combat';i++){g.player.hp=g.player.maxHp;g.boss.hp=g.boss.maxHp;updateGame(g,1/60,{aimX:g.boss.x,aimY:g.boss.y,thrust:i%50<25,dash:i%80===0});assert(Number.isFinite(g.player.x+g.boss.x+g.boss.hp+g.player.hp));}}
});
test('challenge rules hold and the last round clears the challenge',()=>{
 assert.equal(CHALLENGES.length,12);assert.equal(new Set(CHALLENGES.map(c=>c.id)).size,12);
 for(const c of CHALLENGES){const g=begin({challenge:c.id,difficulty:'insane'});assert.equal(g.difficulty,'normal');
  for(let round=1;round<=c.rounds;round++){win(g);if(round===c.rounds)break;assert.equal(g.phase,'upgrade_player',c.id);if(c.rules.noNew)assert(!g.choices.some(u=>u.type==='NEW WEAPON'));chooseUpgrade(g,0);chooseUpgrade(g,0);assert.equal(!!g.bonusBoss,!!c.rules.double);nextRound(g);g.phase='combat';}
  assert.equal(g.phase,'won',c.id);assert.equal(g.kills,c.rounds);}
 const clock=begin({challenge:'clock'});clock.time=30;clock.boss.hp=clock.boss.maxHp=1e9;updateGame(clock,1/60,{});assert.equal(clock.phase,'dead');assert.equal(clock.deathReason,'time');
 assert.equal(begin({challenge:'oneanddone'}).player.maxHp,1);assert.equal(begin({challenge:'armory'}).player.weaponList.length,4);
});
test('extra rerolls are spent one at a time',()=>{const g=begin({difficulty:'easy'});win(g);assert.equal(g.rerolls,2);reroll(g);assert.equal(g.rerolls,1);reroll(g);assert.throws(()=>reroll(g));});
test('achievements read the new save, ignore broken saves and the save travels with save codes',()=>{
 const defs=GAME_ACHIEVEMENTS['square-off'],unlocked=rows=>defs.filter(d=>measure(d[4],saveReader(new Storage(rows))).unlocked).map(d=>d[0]);
 for(const bad of['null','[]','1','{"best":"x","feats":{},"weapons":7}'])assert.deepEqual(unlocked([['square-off-save-v1',bad]]),[]);
 const full={best:{easy:10,normal:20,hard:10,insane:10},challenges:CHALLENGES.map(c=>c.id),feats:['flawless','clutch','blitz','purist','arsenal'],weapons:Object.keys(WEAPON_NAMES),bosses:200};
 assert.equal(unlocked([['square-off-best','20'],['square-off-save-v1',JSON.stringify(full)]]).length,defs.length);
 assert(SAVE_GROUPS.find(g=>g.id==='square-off').keys.includes('square-off-save-v1'));
 const html=fs.readFileSync(new URL('../public/games/square-off/index.html',import.meta.url),'utf8');assert(!/prototype/i.test(html));
});
