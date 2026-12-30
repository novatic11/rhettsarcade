import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile} from '../lib/profiles.mjs';
import {handleSocial} from '../lib/social.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {CARDS,BINDER_MAX,WISH_MAX} from '../public/cards-model.js';

const origin='https://arcade.example',options={games:new Map(),invitable:new Set()};
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
let made=0;const uid=()=>(++made).toString(16).padStart(18,'0');
async function world(...names){
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},payload=await encodeSaveCode([]),people={};
 for(const [i,name] of names.entries()){
  const headers=cookie=>({'Content-Type':'application/json',origin,cookie});
  const claimed=await handleVault(new Request(origin+'/api/saves/claim',{method:'POST',headers:headers(''),body:JSON.stringify({password:'secretword'+'abcdefgh'[i],payload,confirmed:true})}),env),cookie=claimed.headers.get('set-cookie').split(';')[0];
  await handleProfile(new Request(origin+'/api/saves/profile/create',{method:'POST',headers:headers(cookie),body:JSON.stringify({username:name})}),env,{});
  const vault=DB.sql.prepare('SELECT vault_id FROM arcade_profiles WHERE username=?').get(name).vault_id;
  const call=async(action,data,query='')=>{const r=await handleSocial(new Request(origin+'/api/saves/social/'+action+query,{method:data?'POST':'GET',headers:headers(cookie),...(data?{body:JSON.stringify(data)}:{})}),env,options);return {status:r.status,data:await r.json()};};
  people[name]={call,vault,
   async ok(...a){const r=await call(...a);assert.equal(r.status,200,a[0]+': '+r.data.message);return r.data;},
   wish:(card,on=true)=>handleProfile(new Request(origin+'/api/saves/profile/wish',{method:'POST',headers:headers(cookie),body:JSON.stringify({card,on})}),env,{}),
   sell:uids=>handleProfile(new Request(origin+'/api/saves/profile/sell-cards',{method:'POST',headers:headers(cookie),body:JSON.stringify({uids,currency:'gems'})}),env,{}),
   give(card=CARDS[0].id,flags=0){const u=uid();DB.sql.prepare('INSERT INTO arcade_cards VALUES (?,?,?,?,?)').run(vault,u,card,flags,1);return u;},
   uids:()=>DB.sql.prepare('SELECT uid FROM arcade_cards WHERE vault_id=? ORDER BY uid').all(vault).map(r=>r.uid)};
 }
 const befriend=async(x,y)=>{await people[x].ok('request',{username:y});await people[y].ok('accept',{username:x});};
 return {DB,people,befriend};
}

test('friends swap cards: offer, badge, accept, and each card ends up in one binder',async()=>{
 const {people:{Ada,Bob},befriend}=await world('Ada','Bob');await befriend('Ada','Bob');
 const a1=Ada.give(CARDS[0].id,2),a2=Ada.give(CARDS[1].id),b1=Bob.give(CARDS[2].id,8);
 const binder=await Ada.ok('trade-binder',null,'?username=bob');assert.deepEqual(binder.cards.map(c=>c.slice(0,3)),[[b1,CARDS[2].id,8]]);
 const sent=await Ada.ok('trade-offer',{username:'Bob',give:[a1],want:[b1]});
 assert.equal(sent.open.length,1);assert.ok(sent.open[0].mine);assert.deepEqual(sent.open[0].give,[[a1,CARDS[0].id,2]]);
 // Nothing has moved yet, and Bob sees it from his own side.
 assert.deepEqual(Ada.uids(),[a1,a2].sort());
 const waiting=await Bob.ok('sync');assert.deepEqual(waiting.trades.waiting,[{id:sent.sent,with:'Ada'}]);
 const seen=(await Bob.ok('trades')).open[0];assert.deepEqual(seen.get,[[a1,CARDS[0].id,2]]);assert.deepEqual(seen.give,[[b1,CARDS[2].id,8]]);assert.ok(!JSON.stringify(seen).includes(Ada.vault));
 // Only the receiver can accept.
 assert.equal((await Ada.call('trade-accept',{id:sent.sent})).status,404);
 const done=await Bob.ok('trade-accept',{id:sent.sent});assert.equal(done.closed[0].status,'accepted');
 assert.deepEqual(Ada.uids(),[a2,b1].sort());assert.deepEqual(Bob.uids(),[a1]);
 assert.equal((await Bob.call('trade-accept',{id:sent.sent})).status,409);assert.deepEqual(Bob.uids(),[a1]);
 const after=(await Ada.ok('sync')).trades;assert.deepEqual(after.answered,[{id:sent.sent,with:'Bob',status:'accepted'}]);
});

test('only friends can look at a binder or trade, and only with real cards on both sides',async()=>{
 const {people:{Ada,Bob,Cat},befriend}=await world('Ada','Bob','Cat');
 const a=Ada.give(),b=Bob.give(),c=Cat.give();
 assert.equal((await Ada.call('trade-binder',null,'?username=Bob')).status,403);
 assert.equal((await Ada.call('trade-offer',{username:'Bob',give:[a],want:[b]})).status,403);
 await Ada.ok('request',{username:'Bob'});
 assert.equal((await Ada.call('trade-offer',{username:'Bob',give:[a],want:[b]})).status,403,'a request is not a friendship');
 await Bob.ok('accept',{username:'Ada'});
 for(const bad of [{give:[],want:[b]},{give:[a],want:[]},{give:['x'],want:[b]},{give:[a]},{give:Array.from({length:13},()=>uid()),want:[b]}])assert.equal((await Ada.call('trade-offer',{username:'Bob',...bad})).status,400,JSON.stringify(bad));
 assert.equal((await Ada.call('trade-offer',{username:'Bob',give:[c],want:[b]})).status,409,'someone else’s card');
 assert.equal((await Ada.call('trade-offer',{username:'Bob',give:[a],want:[c]})).status,409);
 assert.equal((await Ada.call('trade-offer',{username:'Ada',give:[a],want:[a]})).status,403);
 const {sent}=await Ada.ok('trade-offer',{username:'Bob',give:[a],want:[b]});
 for(const action of ['trade-accept','trade-decline','trade-cancel'])assert.notEqual((await Cat.call(action,{id:sent})).status,200,action);
 assert.deepEqual([Ada.uids(),Bob.uids()],[[a],[b]]);
});

test('an offer dies when a card is sold or traded away, or the friendship ends',async()=>{
 const {people:{Ada,Bob,Cat},befriend}=await world('Ada','Bob','Cat');await befriend('Ada','Bob');await befriend('Ada','Cat');
 const a=Ada.give(),b=Bob.give(),b2=Bob.give(),c=Cat.give();
 // The same card is offered to two friends. The first to accept gets it.
 const first=(await Ada.ok('trade-offer',{username:'Bob',give:[a],want:[b]})).sent,second=(await Ada.ok('trade-offer',{username:'Cat',give:[a],want:[c]})).sent;
 await Bob.ok('trade-accept',{id:first});
 assert.equal((await Cat.ok('sync')).trades.waiting.length,0);
 assert.equal((await Cat.call('trade-accept',{id:second})).status,409);assert.deepEqual(Cat.uids(),[c]);
 assert.equal((await Ada.ok('trades')).closed.find(t=>t.id===second).status,'void');
 // Sold.
 const third=(await Ada.ok('trade-offer',{username:'Bob',give:[b],want:[b2]})).sent;
 assert.equal((await Bob.sell([b2])).status,200);
 assert.equal((await Bob.call('trade-accept',{id:third})).status,409);assert.deepEqual(Ada.uids(),[b]);
 // Unfriended.
 const fourth=(await Ada.ok('trade-offer',{username:'Bob',give:[b],want:[a]})).sent;
 await Ada.ok('remove',{username:'Bob'});
 assert.equal((await Bob.call('trade-accept',{id:fourth})).status,409);assert.deepEqual(Bob.uids(),[a]);
});

test('decline, cancel, counter and expiry close an offer without moving anything',async()=>{
 const {DB,people:{Ada,Bob},befriend}=await world('Ada','Bob');await befriend('Ada','Bob');
 const a=Ada.give(),b=Bob.give(),b2=Bob.give(),offer=async()=>(await Ada.ok('trade-offer',{username:'Bob',give:[a],want:[b]})).sent;
 const one=await offer();assert.equal((await Bob.ok('trade-decline',{id:one})).open.length,0);
 assert.equal((await Ada.ok('sync')).trades.answered[0].status,'declined');
 const two=await offer();assert.equal((await Bob.call('trade-cancel',{id:two})).status,409);await Ada.ok('trade-cancel',{id:two});
 assert.equal((await Bob.call('trade-accept',{id:two})).status,409);
 // A counter-offer replaces the original.
 const three=await offer(),counter=await Bob.ok('trade-offer',{username:'Ada',give:[b2],want:[a],counter:three});
 assert.equal(counter.open.length,1);assert.equal(counter.closed[0].status,'countered');
 assert.equal((await Bob.call('trade-offer',{username:'Ada',give:[b2],want:[a],counter:three})).status,409);
 await Ada.ok('trade-accept',{id:counter.sent});assert.deepEqual([Ada.uids(),Bob.uids()],[[b2],[a,b].sort()]);
 const four=(await Ada.ok('trade-offer',{username:'Bob',give:[b2],want:[b]})).sent;
 DB.sql.prepare('UPDATE arcade_card_trades SET created_at=created_at-8*86400000 WHERE id=?').run(four);
 assert.equal((await Bob.ok('sync')).trades.waiting.length,0);assert.equal((await Bob.call('trade-accept',{id:four})).status,409);
 // No more than five offers waiting for one friend.
 for(let i=0;i<5;i++)await Ada.ok('trade-offer',{username:'Bob',give:[b2],want:[b]});
 assert.equal((await Ada.call('trade-offer',{username:'Bob',give:[b2],want:[b]})).status,409);
});

test('a trade can’t push a binder past its limit',async()=>{
 const {DB,people:{Ada,Bob},befriend}=await world('Ada','Bob');await befriend('Ada','Bob');
 const a=[Ada.give(),Ada.give()],b=Bob.give();
 for(let i=1;i<BINDER_MAX;i++)Bob.give();
 const {sent}=await Ada.ok('trade-offer',{username:'Bob',give:a,want:[b]});
 const full=await Bob.call('trade-accept',{id:sent});assert.equal(full.status,409);assert.match(full.data.message,/too full/);
 assert.deepEqual(Ada.uids(),a);
 DB.sql.prepare('DELETE FROM arcade_cards WHERE vault_id=? AND uid=(SELECT MAX(uid) FROM arcade_cards WHERE vault_id=?)').run(Bob.vault,Bob.vault);
 await Bob.ok('trade-accept',{id:sent});assert.equal(Bob.uids().length,BINDER_MAX);assert.deepEqual(Ada.uids(),[b]);
});

test('friends see each other’s wishlists, and nobody else does',async()=>{
 const {people:{Ada,Bob},befriend}=await world('Ada','Bob');Ada.give();Bob.give();

 assert.equal((await Bob.wish(CARDS[5].id)).status,200);
 assert.equal((await Ada.call('trade-binder',null,'?username=Bob')).status,403);await befriend('Ada','Bob');
 assert.deepEqual((await Ada.ok('trade-binder',null,'?username=Bob')).wishes,[CARDS[5].id]);assert.deepEqual((await Ada.ok('trades')).friends[0].wishes,[CARDS[5].id]);assert.deepEqual((await Bob.ok('trades')).friends[0].wishes,[]);
 assert.deepEqual((await (await Bob.wish(CARDS[5].id,false)).json()).wishes,[]);
 for(const bad of ['nope','__proto__',null])assert.equal((await Bob.wish(bad)).status,404);
 for(let i=0;i<WISH_MAX;i++)assert.equal((await Bob.wish(CARDS[i].id)).status,200);
 assert.equal((await Bob.wish(CARDS[WISH_MAX].id)).status,409);assert.equal((await Bob.wish(CARDS[0].id)).status,200);
});
