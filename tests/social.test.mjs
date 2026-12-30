import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile} from '../lib/profiles.mjs';
import {handleSocial} from '../lib/social.mjs';
import {handleInboxSocket} from '../lib/inbox.mjs';
import {encodeSaveCode} from '../public/save-code.js';

const origin='https://arcade.example';
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
const games=new Map([['laserline',{id:'laserline',title:'Laserline'}],['hidden',{id:'hidden',title:'Hidden'}]]),options={games,invitable:new Set(['laserline'])};
async function world(...names){
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},payload=await encodeSaveCode([]),people={};
 const headers=cookie=>({'Content-Type':'application/json',origin,cookie});
 for(const [i,name] of names.entries()){
  const claimed=await handleVault(new Request(origin+'/api/saves/claim',{method:'POST',headers:headers(''),body:JSON.stringify({password:'secretword'+'abcdefgh'[i],payload,confirmed:true})}),env);
  const cookie=claimed.headers.get('set-cookie').split(';')[0];
  await handleProfile(new Request(origin+'/api/saves/profile/create',{method:'POST',headers:headers(cookie),body:JSON.stringify({username:name})}),env,{});
  const call=async(action,data,extra={})=>{const r=await handleSocial(new Request(origin+'/api/saves/social/'+action,{method:data?'POST':'GET',headers:{...headers(cookie),...extra},...(data?{body:JSON.stringify(data)}:{})}),env,options);return {status:r.status,data:await r.json()};};
  people[name]={cookie,call,async ok(action,data){const r=await call(action,data);assert.equal(r.status,200,action+': '+r.data.message);return r.data;}};
 }
 const befriend=async(x,y)=>{await people[x].ok('request',{username:y});await people[y].ok('accept',{username:x});};
 return {DB,env,people,befriend};
}
let n=0;const nonce=()=>'nonce-'+String(++n).padStart(8,'0');

test('friend requests: look up, send, accept, decline and remove',async()=>{
 const {people:{Ada,Bob}}=await world('Ada','Bob');
 const found=await Ada.ok('lookup',{username:'bob'});
 assert.equal(found.person.username,'Bob');assert.equal(found.person.avatar,'default');assert.equal(found.person.relation,'none');
 assert.equal((await Ada.ok('lookup',{username:'ada'})).person.relation,'self');
 assert.equal((await Ada.call('lookup',{username:'Nobody'})).status,404);
 assert.equal((await Ada.call('request',{username:'Ada'})).status,400);
 assert.equal((await Ada.ok('request',{username:'Bob'})).outgoing[0].username,'Bob');
 // Sending again changes nothing, and nobody can accept their own request.
 assert.equal((await Ada.ok('request',{username:'Bob'})).relation,'sent');
 assert.equal((await Ada.call('accept',{username:'Bob'})).status,404);
 let bob=await Bob.ok('sync');assert.equal(bob.incoming[0].username,'Ada');assert.equal(bob.friends.length,0);
 await Bob.ok('remove',{username:'Ada'});assert.equal((await Ada.ok('sync')).outgoing.length,0);
 // Asking each other makes you friends.
 await Bob.ok('request',{username:'Ada'});assert.equal((await Ada.ok('request',{username:'Bob'})).relation,'friends');
 assert.equal((await Bob.ok('sync')).friends[0].username,'Ada');
 await Bob.ok('remove',{username:'Ada'});assert.equal((await Ada.ok('sync')).friends.length,0);
 assert.equal((await Ada.call('request',{username:'Bob'})).status,429);
});

test('friends see what each other are playing; strangers and requests do not',async()=>{
 const {DB,people:{Ada,Bob},befriend}=await world('Ada','Bob');
 const id=DB.sql.prepare("SELECT vault_id FROM arcade_profiles WHERE username='Bob'").get().vault_id;
 DB.sql.prepare('INSERT INTO arcade_presence VALUES (?,?,?,?)').run('s1','v1','laserline',Date.now()+30000);
 DB.sql.prepare('INSERT INTO arcade_presence_profiles VALUES (?,?)').run('s1',id);
 await Ada.ok('request',{username:'Bob'});
 const waiting=await Ada.ok('sync');assert.equal(waiting.outgoing[0].game,undefined);assert.equal(waiting.outgoing[0].online,undefined);
 await Bob.ok('accept',{username:'Ada'});
 assert.deepEqual((await Ada.ok('sync')).friends[0].game,{id:'laserline',title:'Laserline'});
 DB.sql.exec('UPDATE arcade_presence SET expires_at=1');assert.equal((await Ada.ok('sync')).friends[0].online,false);
 // Internal ids never reach the browser.
 assert.ok(!JSON.stringify(await Ada.ok('sync')).includes(id));
 void befriend;
});

test('direct messages: friends only, unread counts, read ticks, retries, deletes and invites',async()=>{
 const {people:{Ada,Bob,Eve},befriend}=await world('Ada','Bob','Eve');
 assert.equal((await Ada.call('dm',{username:'Bob'})).status,403);
 await befriend('Ada','Bob');
 const {chat}=await Ada.ok('dm',{username:'Bob'});assert.equal((await Bob.ok('dm',{username:'Ada'})).chat,chat);
 const once=nonce(),first=await Ada.ok('send',{chat,text:'  hi <b>Bob</b>  ',nonce:once});
 assert.equal(first.message.text,'hi <b>Bob</b>');
 assert.equal((await Ada.ok('send',{chat,text:'hi again',nonce:once})).message.id,first.message.id);
 let bob=(await Bob.ok('sync?chat='+chat));
 assert.equal(bob.chats[0].name,'Ada');assert.equal(bob.chats[0].unread,1);assert.equal(bob.open.messages.length,1);assert.equal(bob.open.messages[0].mine,false);
 const readBy=async()=>(await Ada.ok('sync')).chats[0].members.find(m=>m.username==='Bob').readId;
 assert.equal(await readBy(),0);await Bob.ok('read',{chat,id:999999});assert.equal(await readBy(),first.message.id);
 assert.equal((await Bob.ok('sync')).chats[0].unread,0);
 const invite=await Bob.ok('send',{chat,game:'laserline',nonce:nonce()});assert.equal(invite.message.game.title,'Laserline');
 assert.equal((await Bob.call('send',{chat,game:'hidden',nonce:nonce()})).status,400);
 for(const text of ['','   ','x'.repeat(1001),'you are a sh1thead'])assert.equal((await Bob.call('send',{chat,text,nonce:nonce()})).status,400);
 // Outsiders can't read, write or tidy up.
 assert.equal((await Eve.ok('sync?chat='+chat)).open,undefined);
 for(const [action,data]of [['send',{text:'hey',nonce:nonce()}],['read',{id:1}],['delete',{id:first.message.id}],['add',{members:['Ada']}]])assert.equal((await Eve.call(action,{chat,...data})).status,404,action);
 assert.equal((await Eve.call('history?chat='+chat+'&before=99')).status,404);
 assert.equal((await Bob.call('delete',{chat,id:first.message.id})).status,404);
 await Ada.ok('delete',{chat,id:first.message.id});
 bob=await Bob.ok('sync?chat='+chat);assert.equal(bob.open.messages[0].kind,'deleted');assert.equal(bob.open.messages[0].text,'');
 // After unfriending, the history stays but nobody can send.
 await Bob.ok('remove',{username:'Ada'});
 assert.equal((await Ada.call('send',{chat,text:'hello?',nonce:nonce()})).status,403);
 const ada=(await Ada.ok('sync')).chats[0];assert.equal(ada.canSend,false);assert.ok(ada.last);
});

test('a message rings everyone else in the chat, and only them',async()=>{
 const {DB,env,people:{Ada,Bob,Cyd},befriend}=await world('Ada','Bob','Cyd','Dee');await befriend('Ada','Bob');await befriend('Ada','Cyd');
 const rung=[],names=new Map(DB.sql.prepare('SELECT vault_id,username FROM arcade_profiles').all().map(r=>[r.vault_id,r.username]));
 env.INBOX={idFromName:id=>id,get:id=>({async fetch(r){rung.push(names.get(id)+':'+r.method+':'+await r.text());return new Response(null,{status:204});}})};
 const dm=(await Ada.ok('dm',{username:'Bob'})).chat;await Ada.ok('send',{chat:dm,text:'Secret plan',nonce:nonce()});
 assert.deepEqual(rung.splice(0),['Bob:POST:'],'a ring says nothing about the message');
 const group=(await Ada.ok('group',{name:'Trio',members:['Bob','Cyd']})).chat;rung.length=0;
 await Bob.ok('send',{chat:group,text:'hi all',nonce:nonce()});assert.deepEqual(rung.splice(0).sort(),['Ada:POST:','Cyd:POST:']);
 assert.equal((await Cyd.call('send',{chat:dm,text:'let me in',nonce:nonce()})).status,404);assert.deepEqual(rung,[]);
 // The message is saved first, so a broken connection never loses it.
 env.INBOX.get=()=>({fetch:async()=>{throw Error('down');}});const log=console.error;console.error=()=>{};
 try{await Ada.ok('send',{chat:dm,text:'still here',nonce:nonce()});}finally{console.error=log;}
 assert.equal((await Bob.ok('sync')).chats.find(c=>c.id===dm).last.text,'still here');
});

test('the live connection needs a session and the arcade’s own page',async()=>{
 const {env,people:{Ada}}=await world('Ada'),open=(headers={})=>handleInboxSocket(new Request(origin+'/api/saves/social/live',{headers:{upgrade:'websocket',origin,cookie:Ada.cookie,...headers}}),env);
 env.INBOX={idFromName:id=>id,get:()=>({fetch:async()=>new Response('open')})};
 assert.equal((await open()).status,200);assert.equal((await open({cookie:''})).status,401);assert.equal((await open({origin:'https://elsewhere.example'})).status,403);assert.equal((await open({upgrade:''})).status,426);
});

test('history comes in pages',async()=>{
 const {DB,people:{Ada},befriend}=await world('Ada','Bob');await befriend('Ada','Bob');
 const {chat}=await Ada.ok('dm',{username:'Bob'}),me=DB.sql.prepare("SELECT vault_id FROM arcade_profiles WHERE username='Ada'").get().vault_id;
 const put=DB.sql.prepare("INSERT INTO social_messages (chat_id,vault_id,kind,body,nonce,created_at) VALUES (?,?,'text',?,?,?)");for(let i=1;i<=60;i++)put.run(chat,me,'m'+i,'n'+i,i);
 const {open}=await Ada.ok('sync?chat='+chat);assert.equal(open.messages.length,50);assert.equal(open.more,true);assert.equal(open.messages.at(-1).text,'m60');
 const older=await Ada.ok('history?chat='+chat+'&before='+open.messages[0].id);assert.equal(older.messages.length,10);assert.equal(older.more,false);assert.equal(older.messages[0].text,'m1');
});

test('groups: friends only, newcomers see new messages, owner tools, leaving',async()=>{
 const {DB,people:{Ada,Bob,Cat,Dan},befriend}=await world('Ada','Bob','Cat','Dan');
 await befriend('Ada','Bob');await befriend('Ada','Cat');await befriend('Bob','Dan');
 assert.equal((await Ada.call('group',{name:'Crew',members:['Bob','Dan']})).status,403);
 assert.equal((await Ada.call('group',{name:' ',members:['Bob']})).status,400);
 assert.equal((await Ada.call('group',{name:'Crew',members:[]})).status,400);
 const {chat}=await Ada.ok('group',{name:'Crew',members:['Bob']});
 await Ada.ok('send',{chat,text:'before Cat',nonce:nonce()});
 let bob=(await Bob.ok('sync')).chats.find(c=>c.id===chat);assert.equal(bob.name,'Crew');assert.equal(bob.unread,1);assert.equal(bob.members.length,2);
 await Ada.ok('add',{chat,members:['Cat','Bob']});await Ada.ok('send',{chat,text:'hi Cat',nonce:nonce()});
 const cat=await Cat.ok('sync?chat='+chat);assert.deepEqual(cat.open.messages.map(m=>m.text),['Ada added Cat','hi Cat']);
 assert.equal((await Ada.call('add',{chat,members:['Bob']})).status,409);
 // Bob brings his own friend, but only the owner renames and removes.
 await Bob.ok('add',{chat,members:['Dan']});
 assert.equal((await Bob.call('rename',{chat,name:'Mine'})).status,403);assert.equal((await Bob.call('kick',{chat,username:'Cat'})).status,403);
 await Ada.ok('rename',{chat,name:'The Crew'});await Ada.ok('kick',{chat,username:'Dan'});
 assert.equal((await Dan.ok('sync')).chats.length,0);assert.equal((await Dan.call('send',{chat,text:'hey',nonce:nonce()})).status,404);
 await Ada.ok('leave',{chat});bob=(await Bob.ok('sync')).chats.find(c=>c.id===chat);
 assert.equal(bob.owner,true);assert.equal(bob.name,'The Crew');assert.equal(bob.last.text,'Ada left');
 await Bob.ok('leave',{chat});await Cat.ok('leave',{chat});
 assert.equal(DB.sql.prepare('SELECT COUNT(*) AS n FROM social_messages').get().n,0);
});

test('Social needs a session, a username and the arcade’s own origin',async()=>{
 const {env,people:{Ada}}=await world('Ada');
 const r=await handleSocial(new Request(origin+'/api/saves/social/sync',{headers:{origin}}),env,options);assert.equal(r.status,401);
 assert.equal((await Ada.call('sync',null,{origin:'https://evil.example'})).status,403);
 const claimed=await handleVault(new Request(origin+'/api/saves/claim',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify({password:'namelessone',payload:await encodeSaveCode([]),confirmed:true})}),env);
 const nameless=await handleSocial(new Request(origin+'/api/saves/social/sync',{headers:{origin,cookie:claimed.headers.get('set-cookie').split(';')[0]}}),env,options);assert.equal(nameless.status,404);
});
