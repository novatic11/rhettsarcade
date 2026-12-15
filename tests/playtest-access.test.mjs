import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {handlePlaytestAccess,validateApplication,newAccessCode,normalizeAccessCode,APPLY_LIMIT,MISS_LIMIT} from '../lib/playtest-access.mjs';
import {canPlaytest} from '../lib/playtest.mjs';
import {hash} from '../lib/save-vault.mjs';
function database(){const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE save_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL)');return {sql,async exec(s){sql.exec(s)},prepare(s){const wrap=args=>({bind(...v){return wrap(v)},async first(){return sql.prepare(s).get(...args)||null},async all(){return {results:sql.prepare(s).all(...args)}},async run(){const r=sql.prepare(s).run(...args);return {meta:{changes:r.changes}}}});return wrap([])},async batch(statements){sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}};}
const origin='https://arcade.example',catalog=[{id:'g',title:'G'}];
const REASON='I found three bugs in Backrooms and want to help.';
function setup(t,extraEnv={}){
 const DB=database();t.after(()=>DB.sql.close());
 const env={DB,SAVE_VAULT_PEPPER:'pepper',PLAYTEST_PASSWORD:'pw',ADMIN_PASSWORD:'admin',...extraEnv};
 const call=(action,body,{admin=false,ip='1.1.1.1',headers={}}={})=>handlePlaytestAccess(new Request(origin+'/api/playtest-access/'+action,{method:body===undefined?'GET':'POST',headers:{origin,'Content-Type':'application/json','cf-connecting-ip':ip,...(admin?{'x-arcade-admin':'admin'}:{}),...headers},...(body===undefined?{}:{body:JSON.stringify(body)})}),env,catalog);
 return {DB,env,call};
}

test('access codes are readable, random and accepted however they are typed',()=>{
 const seen=new Set();
 for(let i=0;i<500;i++){const c=newAccessCode();assert.match(c,/^[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}-[A-HJKMNP-Z2-9]{4}$/);seen.add(c);}
 assert.equal(seen.size,500);
 const code=newAccessCode(),plain=code.replace(/-/g,'');
 for(const typed of [code,code.toLowerCase(),plain,' '+plain.toLowerCase()+' ',code.replace(/-/g,' ')])assert.equal(normalizeAccessCode(typed),plain);
 assert.equal(normalizeAccessCode('a'.repeat(64)),'a'.repeat(64),'old browser tickets still work');
 for(const bad of ['', 'ABCD-EFGH', 'ABCD-EFGH-JKM0', 'ABCD-EFGH-JKMNP', null, 42, 'x'.repeat(200)])assert.equal(normalizeAccessCode(bad),'');
});

test('apply, admin approves, the code unlocks Playtest on any device, revoke stops it',async t=>{
 const {env,call}=setup(t);
 assert.equal((await call('apply',{name:'Sam',reason:'short'})).status,400);
 assert.equal((await call('apply',{name:'Sam',reason:REASON},{headers:{origin:'https://evil.example'}})).status,403);
 assert.equal((await call('apply',{name:'Sam',reason:REASON},{headers:{'sec-fetch-site':'cross-site'}})).status,403);
 const applied=await call('apply',{name:'Sam',contact:'sam#1',reason:REASON});
 assert.equal(applied.status,201);const {code,application}=await applied.json();
 assert.match(code,/^[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);assert.equal(application.status,'pending');

 const pending=await call('status',{code});const pendingData=await pending.json();
 assert.equal(pendingData.application.status,'pending');assert.equal(pendingData.code,code);assert.equal(pending.headers.get('set-cookie'),null);
 // Another device, typed by hand in lower case without dashes, from another network.
 const typed=await call('status',{code:code.replace(/-/g,'').toLowerCase()},{ip:'2.2.2.2'});
 assert.equal(typed.status,200);assert.equal((await typed.json()).code,code,'the server hands back the tidy form');

 assert.equal((await call('list')).status,401);
 assert.equal((await call('list',undefined,{headers:{'x-arcade-admin':'wrong'}})).status,401);
 const list=await (await call('list',undefined,{admin:true})).json();
 assert.equal(list.applications.length,1);assert.equal(list.counts.pending,1);assert.equal(list.applications[0].reason,REASON);assert.equal(list.applications[0].contact,'sam#1');
 assert.equal(JSON.stringify(list).includes(code)||JSON.stringify(list).includes(code.replace(/-/g,'')),false,'the admin list never shows the code');
 assert.equal((await (await call('list?status=approved',undefined,{admin:true})).json()).applications.length,0);

 assert.equal((await call('decide',{id:application.id,status:'approved'})).status,401);
 assert.equal((await call('decide',{id:application.id,status:'bogus'},{admin:true})).status,400);
 assert.equal((await call('decide',{id:'00000000-0000-0000-0000-000000000000',status:'approved'},{admin:true})).status,404);
 assert.equal((await call('decide',{id:application.id,status:'approved',note:'Welcome!'},{admin:true})).status,200);

 for(const [device,ip] of [['first',''],['second','3.3.3.3']]){
  const ok=await call('status',{code},{ip:ip||'1.1.1.1'});const data=await ok.json();
  assert.equal(ok.status,200,device);assert.equal(data.application.status,'approved');assert.equal(data.application.note,'Welcome!');assert.deepEqual(data.games,catalog);
  const session=ok.headers.get('set-cookie');assert.match(session,/HttpOnly/);
  assert.equal(await canPlaytest(new Request(origin+'/api/playtest/catalog',{headers:{cookie:session.split(';')[0]}}),env),true,device+' device unlocks');
 }
 const used=(await (await call('list?status=approved',undefined,{admin:true})).json()).applications[0];assert.ok(used.lastUsedAt);
 assert.equal((await call('withdraw',{code})).status,409,'approved applications are not withdrawn');

 await call('decide',{id:application.id,status:'revoked'},{admin:true});
 const revoked=await call('status',{code});assert.equal((await revoked.json()).application.status,'revoked');assert.equal(revoked.headers.get('set-cookie'),null);
 await call('decide',{id:application.id,status:'pending'},{admin:true});
 assert.equal((await (await call('status',{code})).json()).application.status,'pending','moved back to pending');
 await call('remove',{id:application.id},{admin:true});
 assert.equal((await call('status',{code})).status,404);
});

test('denied applications can be withdrawn; withdrawing removes them for Rhett too',async t=>{
 const {call}=setup(t);
 const {code,application}=await (await call('apply',{name:'Ana',reason:REASON})).json();
 await call('decide',{id:application.id,status:'denied',note:'Maybe next build'},{admin:true});
 const denied=await (await call('status',{code})).json();assert.equal(denied.application.status,'denied');assert.equal(denied.application.note,'Maybe next build');
 assert.equal((await call('withdraw',{code})).status,200);
 assert.equal((await call('status',{code})).status,404);
 assert.equal((await (await call('list',undefined,{admin:true})).json()).applications.length,0);
 const second=await (await call('apply',{name:'Ana',reason:REASON})).json();
 assert.equal((await call('withdraw',{code:second.code})).status,200,'pending applications can be withdrawn');
});

test('applications from before access codes still work with the browser ticket',async t=>{
 const {DB,call}=setup(t);
 await call('list',undefined,{admin:true});// creates the table
 const ticket='ab'.repeat(32);
 DB.sql.prepare("INSERT INTO arcade_playtest_applications(id,ticket_hash,name,reason,status,created_at) VALUES(?,?,?,?,?,?)").run(crypto.randomUUID(),await hash(ticket),'Old',REASON,'approved',Date.now());
 const ok=await call('status',{ticket});assert.equal(ok.status,200);const data=await ok.json();
 assert.equal(data.application.status,'approved');assert.equal(data.code,undefined);assert.ok(ok.headers.get('set-cookie'));
});

test('wrong codes are limited per network, right codes never are',async t=>{
 const {call}=setup(t);
 const {code}=await (await call('apply',{name:'Kim',reason:REASON})).json();
 assert.equal((await call('status',{code:'nope'})).status,404);
 for(let i=1;i<MISS_LIMIT;i++)assert.equal((await call('status',{code:newAccessCode()})).status,404);
 assert.equal((await call('status',{code:newAccessCode()})).status,429);
 assert.equal((await call('status',{code:newAccessCode()},{ip:'9.9.9.9'})).status,404,'other networks are not affected');
 for(let i=0;i<100;i++)assert.equal((await call('status',{code},{ip:'8.8.8.8'})).status,200,'checking a real code every 20 seconds is fine');
});

test('a whole school can apply from one network, up to a limit',async t=>{
 const {call}=setup(t);
 const apply=ip=>call('apply',{name:'A',reason:'x'.repeat(30)},{ip});
 for(let i=0;i<APPLY_LIMIT;i++)assert.equal((await apply('5.5.5.5')).status,201);
 assert.equal((await apply('5.5.5.5')).status,429);
 assert.equal((await apply('6.6.6.6')).status,201);
 assert.equal((await call('apply',{name:'',reason:'x'.repeat(30)},{ip:'7.7.7.7'})).status,400,'bad forms are rejected before counting');
});

test('without a database or Playtest secrets, applicants get a clear message',async t=>{
 const none=await handlePlaytestAccess(new Request(origin+'/api/playtest-access/apply',{method:'POST',headers:{origin},body:'{}'}),{},catalog);
 assert.equal(none.status,503);
 const {call,env}=setup(t);
 const {code,application}=await (await call('apply',{name:'Lee',reason:REASON})).json();
 await call('decide',{id:application.id,status:'approved'},{admin:true});
 delete env.PLAYTEST_PASSWORD;
 const r=await call('status',{code});const d=await r.json();
 assert.equal(r.status,503);assert.equal(d.application.status,'approved');assert.match(d.message,/temporarily unavailable/);
});

test('form validation',()=>{assert.equal(validateApplication({name:' Ana ',reason:'a'.repeat(25)}).name,'Ana');for(const d of [{name:'',reason:'a'.repeat(25)},{name:'a'.repeat(41),reason:'a'.repeat(25)},{name:'A',reason:'a'.repeat(1001)},{name:'A\nB',reason:'a'.repeat(25)},{name:'A',contact:'x'.repeat(101),reason:'a'.repeat(25)}])assert.throws(()=>validateApplication(d));});
