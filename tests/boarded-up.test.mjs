import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as R from '../public/games/boarded-up/js/rules.js';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8');

test('the launcher lets games ask for a VR headset',()=>{
 assert.match(read('public/index.html').match(/<iframe id="game-frame"[^>]*>/)[0],/allow="[^"]*xr-spatial-tracking/);
 // The request has to run straight from the tap, or the browser drops the permission prompt.
 assert.match(read('public/games/boarded-up/js/main.js'),/requestSession\('immersive-vr'/);
});
test('Boarded Up is in the main library and on the VR page, right above Archives',()=>{
 const html=read('public/index.html'),nav=[...html.matchAll(/<(?:a|button)[^>]* id="([\w-]+-nav)"/g)].map(m=>m[1]);assert.equal(nav.indexOf('junkyard-nav')-nav.indexOf('vr-nav'),1);
 const game=JSON.parse(read('public/games.json')).find(g=>g.id==='boarded-up');assert.equal(game.mobileFriendly,true);assert.equal(game.vr,true);
 for(const file of [game.url+'index.html',game.cover])assert.ok(fs.existsSync(new URL('../public/'+file,import.meta.url)),file);
 for(const list of ['public/junkyard-games.json','playtest/catalog.json'])assert.ok(!read(list).includes('"boarded-up"'),list);
 assert.match(read('public/save-code.js'),/boarded-up-save-v1/);
});
test('frame rate is held to 120 on phones and headsets and 240 on computers',()=>{
 assert.deepEqual(R.CAP,{vr:120,mobile:120,pc:240});
 const drawn=(cap,screen)=>{const g=R.frameGate(cap);let n=0;for(let i=0;i<screen*4;i++)if(g(1000+i*1000/screen))n++;return n/4;};
 for(const [cap,screen,want] of [[120,60,60],[120,120,120],[120,144,120],[120,165,120],[240,60,60],[240,144,144],[240,240,240],[240,360,240]])assert.ok(Math.abs(drawn(cap,screen)-want)<=1,`${screen} Hz screen, cap ${cap}: ${drawn(cap,screen)}`);
 assert.deepEqual(R.headsetRates(new Float32Array([72,90,120,144])),[120,90,72]);assert.deepEqual(R.headsetRates(undefined),[]);
});
test('waves keep getting harder and every gun can be reloaded',()=>{
 for(let r=1;r<40;r++){assert.ok(R.waveCount(r+1)>=R.waveCount(r));assert.ok(R.waveHealth(r+1)>=R.waveHealth(r));assert.ok(R.spawnDelay(r+1)<=R.spawnDelay(r));assert.ok(R.haste(r+1)>=R.haste(r));}
 for(const id of Object.keys(R.WEAPONS)){const w=R.newWeapon(id),full=w.mag;for(let i=0;i<50;i++){w.mag=0;R.load(w,Infinity);assert.equal(w.mag,full,id+' never runs out of spare ammo');}}
});
test('each difficulty is harder than the one before in every way',()=>{
 const {easy,normal,hard}=R.DIFFICULTY;for(const [a,b] of [[easy,normal],[normal,hard]]){for(const k of ['hp','hurt','speed','count','pace','alive','lead','crew'])assert.ok(b[k]>a[k],k);for(const k of ['rest','mend'])assert.ok(b[k]<a[k],k);}
 for(const D of [easy,normal,hard]){const seen=[];for(let r=1;r<=20;r++)seen.push(...R.newcomers(r,D.lead));assert.deepEqual(seen.sort(),Object.keys(R.TYPES).filter(k=>R.TYPES[k].note).sort());}
});
test('a wave only sends zombies that have already been introduced',()=>{
 for(let r=1;r<=30;r++)for(const mod of ['','fog','stampede','crawl'])for(let i=0;i<50;i++){const k=R.pickType(r,i/50,mod);assert.ok(R.TYPES[k],k);if(!mod)assert.ok(R.TYPES[k].from<=r,`${k} on wave ${r}`);}
 for(let r=1;r<=60;r++)assert.ok(!(R.isBoss(r)&&R.modFor(r)),'wave '+r+' is both a boss and a special wave');
});
test('nothing but the starting pistol is free, and every other gun has its own board',()=>{
 for(const [id,w] of Object.entries(R.WEAPONS))assert.equal(w.cost===0,id==='pistol',id);for(const [id,m] of Object.entries(R.MELEE))assert.ok(m.cost>0,id);
 assert.deepEqual([...R.BOARDS.flat(),'pistol'].sort(),Object.keys(R.WEAPONS).sort());assert.ok(R.BOARDS.every(([a,b])=>R.WEAPONS[a].long&&!R.WEAPONS[b].long));assert.ok(Object.values(R.WEAPONS).filter(w=>!w.long).length>=8);
 const maps=read('public/games/boarded-up/js/maps.js')+read('public/games/boarded-up/js/maps2.js');for(const m of maps.matchAll(/boards:(\[\[.*?\]\]),/g))assert.equal(m[1].split('],[').length,R.BOARDS.length);assert.equal([...maps.matchAll(/boards:/g)].length,6);
});
test('it stays grounded: no upgrades, and a clean headshot ends an ordinary zombie on any wave',()=>{
 const dir=new URL('../public/games/boarded-up/js/',import.meta.url);
 for(const f of fs.readdirSync(dir))assert.doesNotMatch(fs.readFileSync(new URL(f,dir),'utf8'),/UPGRADES|G\.ups|slowT|blaster/,f);
 for(const r of [1,10,50])for(const k of Object.keys(R.TYPES)){const dead=R.headshot(k,R.WEAPONS.pistol.dmg)>=R.waveHealth(r)*R.TYPES[k].hp*R.DIFFICULTY.hard.hp;assert.equal(dead,k!=='brute'&&!(k in R.BOSSES),k+' on wave '+r);}
 assert.ok(R.waveHealth(500)<R.waveHealth(1)*2);
});
test('every name one game file imports is exported by the other',()=>{
 const dir=new URL('../public/games/boarded-up/js/',import.meta.url),src=Object.fromEntries(fs.readdirSync(dir).map(f=>[f,fs.readFileSync(new URL(f,dir),'utf8')]));
 for(const [f,s] of Object.entries(src))for(const [,names,from] of s.matchAll(/import \{([^}]*)\} from '\.\/([\w.]+)'/g))for(const n of names.split(',').map(x=>x.trim().split(' as ')[0]).filter(Boolean))
  assert.ok(src[from].split('\n').some(l=>/^export |;export |\}export /.test(l)&&new RegExp('\\b'+n+'\\b').test(l)),f+' needs '+n+' from '+from);
});
test('left-handed swaps the gun hand and leaves walking alone',()=>{
 const g=p=>read('public/games/boarded-up/'+p);
 assert.match(g('js/main.js'),/'Left-handed'/);assert.match(g('js/vr.js'),/hands\[settings\.move\]/);
 assert.match(g('js/game.js').split('\n').find(l=>l.startsWith('export function setHand')),/^export function setHand\(side\)\{settings\.hand=side;save\(\);\}$/);
});
test('every place has its picture and there is no arcade map left',()=>{
 const src=read('public/games/boarded-up/js/maps.js')+read('public/games/boarded-up/js/maps2.js'),ids=[...src.matchAll(/^ (\w+):\{ground:/gm)].map(m=>m[1]);assert.deepEqual(ids,['market','station','yard','motel','ward','farm']);
 for(const id of ids)assert.ok(fs.existsSync(new URL('../public/games/boarded-up/art/'+id+'.webp',import.meta.url)),id);
});
test('windows are open and there is nothing to nail up',()=>{
 const dir=new URL('../public/games/boarded-up/js/',import.meta.url);
 for(const f of fs.readdirSync(dir))assert.doesNotMatch(fs.readFileSync(new URL(f,dir),'utf8'),/plankE|tearPlank|nailPlank|Nail a plank/,f);
});
test('a headset player can take anything from a board without reaching for it',()=>{
 const vr=read('public/games/boarded-up/js/vr.js');assert.match(vr,/function shelfTick/);assert.match(vr,/function takeUI/);
});
test('the pack holds six pockets and a long gun takes two',()=>{
 const gun=id=>({kind:'gun',w:{id}}),pack=[];for(const i of [gun('ar'),gun('lmg'),gun('pistol')]){assert.ok(R.fits(pack,i));pack.push(i);}
 assert.equal(R.packed(pack),5);assert.ok(!R.fits(pack,gun('double')));assert.ok(R.fits(pack,{kind:'soup',heal:40}));assert.ok(R.fits(pack,{kind:'melee',id:'bat'}));
});
test('every tenth wave, and only then, is a boss wave',()=>{
 for(let r=1;r<=80;r++)assert.equal(R.bossesFor(r).length,r%10?0:r<40?1:2,'wave '+r);
 assert.deepEqual([10,20,30].map(r=>R.bossesFor(r)[0]).sort(),Object.keys(R.BOSSES).sort());
 for(const k in R.BOSSES)assert.ok(R.bossHealth(k,40)>R.bossHealth(k,10)&&R.TYPES[k]);
});
test('co-op grows with the crew and pays everyone fairly',()=>{
 for(const D of Object.values(R.DIFFICULTY))assert.deepEqual(R.party(1,D),{count:1,alive:R.MAX_ALIVE+D.alive,pace:D.pace,boss:1});assert.equal(R.scrapShare(1),1);
 for(let n=2;n<=4;n++){const a=R.party(n-1),b=R.party(n);for(const k of ['count','alive','pace','boss'])assert.ok(b[k]>a[k],k+' for '+n);
  // everyone is paid for every piece, so a wave never earns a player less than it would have alone
  for(const D of Object.values(R.DIFFICULTY)){const pay=R.party(n,D).count*R.scrapShare(n,D);assert.ok(pay>=1&&pay<1.5,D.name+' pays '+pay);}assert.ok(b.count<n,'each player has fewer zombies to face than alone');assert.ok(b.boss<=n,'a boss never takes longer per player than it does alone');
  for(let r=1;r<40;r++){assert.ok(R.crewHealth(r+1,n)>=R.crewHealth(r,n));assert.ok(R.crewHealth(r,1)===1);}}
 assert.ok(R.HELP.hp>0&&R.HELP.hp<100&&R.HELP.dawn<R.HELP.hp);
});
test('co-op rooms are public, need no account, and trust only the host with the night',()=>{
 const net=read('public/games/boarded-up/js/net.js'),coop=read('public/games/boarded-up/js/coop.js'),page=read('public/games/boarded-up/index.html'),vr=read('public/games/boarded-up/js/vr.js');
 assert.match(net,/guest:visitor\(\)/);for(const w of ['Create room','Discover rooms'])assert.ok(page.includes(w)&&vr.includes(w),w+' is on screens and in VR');
 assert.match(coop,/seat===0&&Object\.hasOwn\(GUEST/);assert.match(coop,/net\.host&&Object\.hasOwn\(HOST/);assert.doesNotMatch(net+coop+read('public/games/boarded-up/js/mates.js'),/innerHTML/);
});
