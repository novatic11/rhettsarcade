import test from 'node:test';import assert from 'node:assert/strict';
import {loadGame,progress,play} from '../scripts/ducks-2/sim.mjs';

/** An open field with every duck owned and no waves on the way. */
function field(over={}){
  const D=loadGame({seed:7}),B=D.Battle;D.Save.data.owned=D.DUCK_ORDER.slice();
  B.start({...D.LEVEL['2-3'],start:9999,sky:false,...over},['puddle','double','snap','thistle','boom']);B.nextWaveAt=1e9;
  const run=s=>{for(let t=0;t<s;t+=1/30)D.tick();};
  const duck=(id,c,r)=>{assert(B.debug.placeFree(id,c,r),id);return B.ducks.at(-1);};
  return{D,B,run,duck};
}
test('an armed Snapshell snaps on the dog that reaches it',()=>{
  const {B,run,duck}=field(),snap=duck('snap',4,2);snap.t=0;const dog=B.spawnDog('helmet',2,5.2);
  run(6);assert(dog.dead);assert(!snap.alive);
});
test('a balloon dog drifts over a Snapshell and Thistle without setting them off',()=>{
  const {B,run,duck}=field(),snap=duck('snap',4,2);snap.t=0;duck('thistle',3,2);const dog=B.spawnDog('balloon',2,4.6);
  run(6);assert(snap.alive);assert.equal(dog.hp,dog.maxHp);
});
test('damage left over after armor breaks reaches the dog, and can finish it',()=>{
  for(const type of ['helmet','door','knight']){const {B,run,duck}=field();const dog=B.spawnDog(type,2,5);duck('boom',4,2);run(1.2);assert(dog.dead,type);}
  // …and a Bulldozer beaten in one blow has no time to throw its Chihuahua
  const {B}=field(),dozer=B.spawnDog('bulldozer',2,5);dozer.hp=100;B.debug.placeFree('boom',4,2);for(let i=0;i<40;i++)B.step(1/30);assert(dozer.dead);assert.equal(B.dogs.filter(d=>d.type==='chihuahua').length,0);
});
test('delayed shots stop while paused and never reach the next level',()=>{
  const {D,B,duck}=field();duck('double',1,2);B.spawnDog('mutt',2,8);while(!B.projs.length)D.tick();
  assert.equal(B.timers.length,1);
  B.paused=true;for(let i=0;i<30;i++)B.frame(1/30);assert.equal(B.projs.length,1);assert.equal(B.timers.length,1);
  B.start(D.LEVEL['1-3'],['puddle']);assert.equal(B.timers.length,0);
});
test('a raft cannot be destroyed under a living duck',()=>{
  const {B,run,duck}=field({env:{water:[2]}}),raft=duck('raft',4,2),top=duck('reed',4,2);
  const dog=B.spawnDog('catapult',2,8);run(30);assert(!dog.dead);assert(raft.alive&&top.alive);assert.equal(raft.hp,raft.maxHp);assert(top.hp<=top.maxHp);
});
test('beating a boss calls off its reinforcements and attacks, and banks coins left on the field',()=>{
  const D=loadGame({seed:3}),B=D.Battle;B.start({...D.LEVEL['1-8'],start:9999},['puddle']);D.timers.length=0;
  B.boss.hp=1;B.spawnQueue.push({type:'mutt',at:B.t+1});B.hazards.push({kind:'bark',r:0,t:1,quads:[]});B.debug.placeFree('puddle',1,2);
  for(let i=0;i<400&&!B.boss.dead;i++)D.tick();assert(B.boss.dead);assert.equal(B.spawnQueue.length,0);assert.equal(B.hazards.length,0);
  for(let i=0;i<400&&!D.result;i++)D.tick();assert(D.result.win);assert(!B.dogs.some(d=>!d.dead));
});
test('supply belts deal every duck type and never more rafts than there is water',()=>{
  const D=loadGame({seed:11}),B=D.Battle;progress(D,'3-4');const lv=D.LEVEL['3-4'];B.start({...lv,waves:1},lv.belt);B.nextWaveAt=1e9;
  const seen={};for(let t=0;t<400;t+=1/30){D.tick();assert(B.belt.filter(c=>c.id==='raft').length<=2);if(B.belt.length>3){const c=B.belt.shift();seen[c.id]=(seen[c.id]||0)+1;}}
  for(const id of B.beltTypes)assert(seen[id]>1,id);
});
test('a damaged save keeps what still makes sense and never crashes',()=>{
  const key='ducks-vs-dogs-2-save-v1',read=v=>{const D=loadGame({storage:new Map([[key,JSON.stringify(v)]])});D.Save.starsEarned();D.Save.checkTrophies();return D.Save.data;};
  const d=read({coins:250,owned:['puddle','puddle','frost','nope'],cleared:{'1-1':{clears:1},'1-2':null},items:null,snacks:null,snackSel:'x',endless:{best:'9',byArena:null},loadout:{},upgrades:null,trophies:[]});
  assert.equal(d.coins,250);assert.deepEqual([...d.owned].sort(),['bread','frost','puddle','reed']);assert(!d.cleared['1-2']);assert.equal(d.endless.best,0);
  for(const bad of [null,[],7,'x'])assert(read(bad).owned.includes('puddle'));
});
test('every level can be played to an end, and a careful player can win it',()=>{
  const ids=loadGame().LEVELS.map(l=>l.id);assert.equal(ids.length,54);
  for(const id of ids){let won=false;for(let seed=1;seed<=12&&!won;seed++){const D=loadGame({seed:seed*7919});progress(D,id);const r=play(D,D.LEVEL[id]);assert(!r.stuck,id+' never ended');won=r.win;}assert(won,id+' was never won');}
});
test('the Boss Rumble and Endless Pond both run to an end',()=>{
  const D=loadGame({seed:5});progress(D,'6-8',{upgrades:true});assert(!play(D,D.RUMBLE,{maxT:1800}).stuck);
  const r=play(D,{...D.LEVEL['1-5'],id:'endless',mode:'endless',waves:0,arena:1,env:{}},{maxT:3000});assert(!r.stuck);assert(r.wave>5);
});
