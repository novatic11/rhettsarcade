import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../playtest/games/boarded-up/js/rules.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('the launcher lets games ask for a VR headset',()=>{
 assert.match(read('public/index.html').match(/<iframe id="game-frame"[^>]*>/)[0],/allow="[^"]*xr-spatial-tracking/);
 // The request has to run straight from the tap, or the browser drops the permission prompt.
 assert.match(read('playtest/games/boarded-up/js/main.js'),/requestSession\('immersive-vr'/);
});
test('Boarded Up is listed in Playtest as mobile friendly, with every file it names',()=>{
 const game=JSON.parse(read('playtest/catalog.json')).find(g=>g.id==='boarded-up');
 assert.equal(game.mobileFriendly,true);assert.notEqual(game.inPlaytest,false);
 for(const url of [game.url,game.cover])assert.ok(fs.existsSync(new URL('../playtest/games/'+url.slice('/api/playtest/game/'.length),import.meta.url)),url);
 assert.match(read('public/playtest.js'),/mobileFriendly/);
});
test('frame rate is held to 120 on phones and headsets and 240 on computers',()=>{
 assert.deepEqual(R.CAP,{vr:120,mobile:120,pc:240});
 const drawn=(cap,screen)=>{const g=R.frameGate(cap);let n=0;for(let i=0;i<screen*4;i++)if(g(1000+i*1000/screen))n++;return n/4;};
 for(const [cap,screen,want] of [[120,60,60],[120,120,120],[120,144,120],[120,165,120],[240,60,60],[240,144,144],[240,240,240],[240,360,240]])assert.ok(Math.abs(drawn(cap,screen)-want)<=1,`${screen} Hz screen, cap ${cap}: ${drawn(cap,screen)}`);
 assert.deepEqual(R.headsetRates(new Float32Array([72,90,120,144])),[120,90,72]);assert.deepEqual(R.headsetRates(undefined),[]);
});
test('rounds keep getting harder and every gun can be reloaded',()=>{
 for(let r=1;r<30;r++){assert.ok(R.zombieCount(r+1)>=R.zombieCount(r));assert.ok(R.zombieHealth(r+1)>R.zombieHealth(r));}
 for(const id of Object.keys(R.WEAPONS)){const w=R.newWeapon(id),res=w.res;w.mag=0;R.load(w,Infinity,{});assert.ok(w.mag>0&&w.res<res,id);}
});
test('every name one game file imports is exported by the other',()=>{
 const dir=new URL('../playtest/games/boarded-up/js/',import.meta.url),src=Object.fromEntries(fs.readdirSync(dir).map(f=>[f,fs.readFileSync(new URL(f,dir),'utf8')]));
 for(const [f,s] of Object.entries(src))for(const [,names,from] of s.matchAll(/import \{([^}]*)\} from '\.\/([\w.]+)'/g))for(const n of names.split(',').map(x=>x.trim().split(' as ')[0]).filter(Boolean))
  assert.ok(src[from].split('\n').some(l=>/^export |;export |\}export /.test(l)&&new RegExp('\\b'+n+'\\b').test(l)),f+' needs '+n+' from '+from);
});
test('left-handed play covers VR, touch and keys',()=>{
 const g=p=>read('playtest/games/boarded-up/'+p);
 assert.match(g('js/game.js'),/export function setHand/);assert.match(g('js/main.js'),/'Left-handed'/);assert.match(g('style.css'),/\.lefty #touch/);assert.match(g('js/vr.js'),/hands\[settings\.move\]/);
});
test('special rounds never land on top of each other',()=>{
 let bosses=0;for(let r=1;r<=60;r++){assert.ok(!(R.isSwarm(r)&&R.isBoss(r)),'round '+r);if(R.isBoss(r))bosses++;}
 assert.ok(bosses>5);assert.equal(R.isBoss(4),false);assert.equal(R.isBoss(8),true);assert.equal(R.isSwarm(5),true);assert.ok(R.bossHealth(8)>R.zombieHealth(8)*5);
});
test('the goal line always says what to do next',()=>{
 const s={got:[],call:0,truck:0,done:false};assert.match(R.goalText(s,false),/0 of 3/);s.got=['a','b','c'];assert.match(R.goalText(s,false),/power/);assert.match(R.goalText(s,true),/radio/);
 s.call=R.FINALE;assert.match(R.goalText(s,true),/2:00/);s.call=0;s.truck=9.2;assert.match(R.goalText(s,true),/0:10/);s.truck=0;s.done=true;assert.ok(R.goalText(s,true));
});
test('medals have unique ids, start locked, and can all be earned',()=>{
 assert.equal(new Set(R.MEDALS.map(m=>m.id)).size,R.MEDALS.length);const none=R.newRun();for(const m of R.MEDALS)assert.ok(!m.ok(none),m.name+' starts locked');
 const all={...none,round:20,heads:50,melee:25,planks:60,bosses:1,sodas:4,multi:6,clean:true,escaped:true,stayed:true,tuned:true,blaster:true,difficulty:'hard',total:1000};for(const m of R.MEDALS)assert.ok(m.ok(all),m.name);
});
