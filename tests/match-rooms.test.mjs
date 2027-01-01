import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile} from '../lib/profiles.mjs';
import {handleSocial} from '../lib/social.mjs';
import {handleMatch,handleMatchSocket} from '../lib/match-rooms.mjs';
import {encodeSaveCode} from '../public/save-code.js';

const options={games:new Map([['square-off-2',{id:'square-off-2',title:'Square Off 2'}]]),invitable:new Set(['square-off-2'])};
const origin='https://arcade.example';
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 // Numbered parameters (?1) can be used twice, as D1 allows.
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:q=>statement(q),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
async function world(...names){
 const joined=[],DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret',ROOMS:{idFromName:n=>n,get:code=>({async fetch(r){joined.push({code,host:r.headers.get('x-room-host'),name:r.headers.get('x-room-name'),size:r.headers.get('x-room-size')});return new Response('ok');}})}},payload=await encodeSaveCode([]),people={};
 for(const [i,name] of names.entries()){
  const head=cookie=>({'Content-Type':'application/json',origin,cookie}),ask=(path,cookie,data)=>new Request(origin+'/api/saves/'+path,{method:'POST',headers:head(cookie),body:JSON.stringify(data)});
  const cookie=(await handleVault(ask('claim','',{password:'secretword'+'abcdefgh'[i],payload,confirmed:true}),env)).headers.get('set-cookie').split(';')[0];
  await handleProfile(ask('profile/create',cookie,{username:name}),env,{});
  const run=async(handler,path,data)=>{const r=await handler(ask(path,cookie,data),env,options);return {status:r.status,...await r.json()};};
  people[name]={social:(a,d)=>run(handleSocial,'social/'+a,d),match:(a,d)=>run(handleMatch,'match/'+a,d),
   async socket(code,from=origin){return (await handleMatchSocket(new Request(origin+'/api/saves/match/socket?code='+code,{headers:{upgrade:'websocket',origin:from,cookie}}),env)).status;},
   async sync(path=''){return (await handleSocial(new Request(origin+'/api/saves/social/'+path,{headers:head(cookie)}),env,options)).json();}};
 }
 const befriend=async(x,y)=>{await people[x].social('request',{username:y});await people[y].social('accept',{username:x});};
 return {DB,people,befriend,joined};
}

test('only the host and invited friends can enter a room',async()=>{
 const {people:{Ada,Bob,Cyd},befriend,joined}=await world('Ada','Bob','Cyd');await befriend('Ada','Bob');
 assert.equal((await Ada.match('create',{game:'laserline'})).status,400);
 const {code,name}=await Ada.match('create',{game:'square-off-2'});assert.match(code,/^[A-HJ-NP-Z2-9]{6}$/);assert.equal(name,'Ada');
 assert.equal((await Bob.match('join',{code})).status,403);
 assert.equal((await Ada.match('invite',{code,username:'Cyd'})).status,403);
 assert.equal((await Bob.match('invite',{code,username:'Ada'})).status,403);
 assert.equal((await Ada.match('invite',{code,username:'Bob'})).status,200);
 assert.equal((await Ada.match('join',{code})).host,true);assert.equal((await Bob.match('join',{code})).host,false);
 assert.equal((await Cyd.match('join',{code})).status,403);assert.equal((await Bob.match('join',{code:'AAAAAA'})).status,404);assert.equal((await Bob.match('join',{code:"x' OR 1"})).status,404);
 assert.equal(await Ada.socket(code),200);assert.equal(await Bob.socket(code),200);assert.equal(await Cyd.socket(code),403);
 assert.equal(await Bob.socket(code,'https://elsewhere.example'),403);
 assert.deepEqual(joined.map(j=>[j.code,j.host,j.name]),[[code,'1','Ada'],[code,'0','Bob']]);
 // Unfriending closes the door, and a new room replaces the host's old one.
 await Ada.social('remove',{username:'Bob'});assert.equal((await Bob.match('join',{code})).status,403);
 await Ada.match('create',{game:'square-off-2'});assert.equal((await Ada.match('join',{code})).status,404);
});

test('the invite arrives in chat with the room to join, and expires',async()=>{
 const {DB,people:{Ada,Bob},befriend}=await world('Ada','Bob');await befriend('Ada','Bob');
 const {code}=await Ada.match('create',{game:'square-off-2'});await Ada.match('invite',{code,username:'Bob'});
 const last=(await Bob.sync('sync')).chats[0].last;assert.equal(last.kind,'invite');assert.equal(last.game.id,'square-off-2');assert.equal(last.game.room,code);assert.equal(last.mine,false);
 DB.sql.exec('UPDATE arcade_rooms SET expires_at=1');assert.equal((await Bob.match('join',{code})).status,404);
});

test('every multiplayer game has a button that opens its multiplayer menu',()=>{
 const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),games=JSON.parse(read('public/games.json')).filter(g=>g.multiplayer);
 assert(games.some(g=>g.id==='square-off-2'));
 for(const g of games){
  assert(g.multiplayer.modes.length&&g.multiplayer.text,g.id);
  const dir=new URL('../public/'+g.url,import.meta.url),code=fs.readdirSync(dir,{recursive:true}).filter(f=>/\.(js|html)$/.test(f)).map(f=>fs.readFileSync(new URL(String(f).replaceAll('\\','/'),dir),'utf8')).join('\n');
  assert.match(code,/has\('multiplayer'\)/,g.id+' should open its multiplayer menu for ?multiplayer=1');
 }
});

test('public rooms are listed for everyone, and strangers can walk in',async()=>{
 const {DB,people:{Ada,Bob},joined}=await world('Ada','Bob'),game='boarded-up';
 const {code}=await Ada.match('create',{game,place:'station',level:'hard'});
 assert.equal((await Ada.match('open',{game})).rooms.length,0,'your own room is not one to join');
 assert.deepEqual((await Bob.match('open',{game})).rooms,[{code,host:'Ada',place:'station',level:'hard',wave:0,players:1}]);
 assert.equal((await Bob.match('join',{code})).status,200);assert.equal(await Bob.socket(code),200);assert.equal(joined[0].size,'4');assert.equal(joined[0].host,'0');
 assert.equal((await Bob.match('status',{code,wave:99})).status,403);assert.equal((await Bob.match('close',{code})).status,403);
 await Ada.match('status',{code,place:'<b>',level:'easy',wave:7,players:40});
 assert.deepEqual((await Bob.match('open',{game})).rooms,[{code,host:'Ada',place:'',level:'easy',wave:7,players:4}]);
 DB.sql.exec('UPDATE arcade_open_rooms SET seen_at=seen_at-60000');assert.equal((await Bob.match('open',{game})).rooms.length,0,'a host who went quiet is not listed');
 await Ada.match('close',{code});assert.equal((await Bob.match('join',{code})).status,404);
 assert.equal((await Bob.match('open',{game:'square-off-2'})).status,400,'friends-only games stay private');
});

test('public rooms need no account, only a nickname',async()=>{
 const {DB,people:{Ada},joined}=await world('Ada'),game='boarded-up',guest='ab'.repeat(16),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret',ROOMS:{idFromName:n=>n,get:()=>({async fetch(r){joined.push({name:r.headers.get('x-room-name'),id:r.headers.get('x-room-player')});return new Response('ok');}})}};
 const ask=async(a,d)=>{const r=await handleMatch(new Request(origin+'/api/saves/match/'+a,{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify(d)}),env);return {status:r.status,...await r.json()};};
 const socket=async(code,name,g=guest)=>(await handleMatchSocket(new Request(origin+'/api/saves/match/socket?'+new URLSearchParams({code,name,guest:g}),{headers:{upgrade:'websocket',origin}}),env)).status;
 assert.deepEqual(await ask('who',{guest}),{status:200,name:null,account:false});assert.equal((await ask('who',{})).status,401);assert.equal((await ask('who',{guest:'nope'})).status,400);
 assert.equal((await Ada.match('who',{guest})).name,'Ada');
 assert.equal((await ask('nickname',{guest,name:'  Night   Owl '})).name,'Night Owl');
 for(const [name,status] of [['a',400],['<b>hi</b>',400],['sh1t head',400],['ada',409],['x'.repeat(17),400]])assert.equal((await ask('nickname',{guest,name})).status,status,name);
 const {code}=await Ada.match('create',{game,place:'market',level:'easy'});assert.equal((await ask('open',{game,guest})).rooms.length,1);
 assert.equal(await socket(code,'Night Owl'),200);assert.equal(joined[0].name,'Night Owl');assert.match(joined[0].id,/^guest:/);assert(!joined[0].id.includes(guest));
 assert.equal(await socket(code,'Ada'),409);assert.equal(await socket(code,''),400);
 const mine=await ask('create',{game,guest,name:'Night Owl',place:'yard',level:'normal'});assert.equal(mine.name,'Night Owl');assert.equal((await Ada.match('open',{game})).rooms[0].host,'Night Owl');
 assert.equal((await ask('status',{guest:'cd'.repeat(16),code:mine.code,wave:3})).status,403);assert.equal((await ask('create',{game:'square-off-2',guest,name:'Night Owl'})).status,401,'friends-only games still need an account');
});
