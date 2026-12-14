import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {handlePlaytestAccess,validateApplication} from '../lib/playtest-access.mjs';
import {canPlaytest} from '../lib/playtest.mjs';
function database(){const sql=new DatabaseSync(':memory:');sql.exec('CREATE TABLE save_limits(key TEXT PRIMARY KEY,count INTEGER NOT NULL,expires_at INTEGER NOT NULL)');return {sql,async exec(s){sql.exec(s)},prepare(s){const wrap=args=>({bind(...v){return wrap(v)},async first(){return sql.prepare(s).get(...args)||null},async all(){return {results:sql.prepare(s).all(...args)}},async run(){return sql.prepare(s).run(...args)}});return wrap([])},async batch(statements){sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}};}
const origin='https://arcade.example',catalog=[{id:'g',title:'G'}];
test('apply, admin approves, ticket unlocks Playtest, revoke stops it',async t=>{
 const DB=database();t.after(()=>DB.sql.close());
 const env={DB,SAVE_VAULT_PEPPER:'pepper',PLAYTEST_PASSWORD:'pw',ADMIN_PASSWORD:'admin'};
 const call=(action,body,admin=false,extra={})=>handlePlaytestAccess(new Request(origin+'/api/playtest-access/'+action,{method:body===undefined?'GET':'POST',headers:{origin,'Content-Type':'application/json',...(admin?{'x-arcade-admin':'admin'}:{}),...extra},...(body===undefined?{}:{body:JSON.stringify(body)})}),env,catalog);
 assert.equal((await call('apply',{name:'Sam',reason:'short'})).status,400);
 assert.equal((await call('apply',{name:'Sam',reason:'I found three bugs in Backrooms and want to help.'},false,{origin:'https://evil.example'})).status,403);
 const applied=await call('apply',{name:'Sam',contact:'sam#1',reason:'I found three bugs in Backrooms and want to help.'});
 assert.equal(applied.status,201);const {ticket,application}=await applied.json();assert.match(ticket,/^[a-f0-9]{64}$/);
 const pending=await call('status',{ticket});assert.equal((await pending.json()).application.status,'pending');assert.equal(pending.headers.get('set-cookie'),null);
 assert.equal((await call('list')).status,401);
 const list=await (await call('list',undefined,true)).json();assert.equal(list.applications.length,1);assert.equal(list.counts.pending,1);assert.equal(list.applications[0].reason,'I found three bugs in Backrooms and want to help.');
 assert.equal(JSON.stringify(list).includes(ticket),false);
 assert.equal((await call('decide',{id:application.id,status:'approved'})).status,401);
 assert.equal((await call('decide',{id:application.id,status:'approved',note:'Welcome!'},true)).status,200);
 const ok=await call('status',{ticket});const data=await ok.json();assert.equal(data.application.status,'approved');assert.equal(data.application.note,'Welcome!');assert.deepEqual(data.games,catalog);
 const session=ok.headers.get('set-cookie').split(';')[0];
 assert.equal(await canPlaytest(new Request(origin+'/api/playtest/catalog',{headers:{cookie:session}}),env),true);
 await call('decide',{id:application.id,status:'revoked'},true);
 const revoked=await call('status',{ticket});assert.equal((await revoked.json()).application.status,'revoked');assert.equal(revoked.headers.get('set-cookie'),null);
 assert.equal((await call('withdraw',{ticket})).status,200);assert.equal((await call('status',{ticket})).status,200,'approved/revoked apps are not withdrawn');
 await call('remove',{id:application.id},true);assert.equal((await call('status',{ticket})).status,404);
});
test('applications are rate limited per network',async t=>{
 const DB=database();t.after(()=>DB.sql.close());const env={DB,SAVE_VAULT_PEPPER:'pepper'};
 const apply=()=>handlePlaytestAccess(new Request(origin+'/api/playtest-access/apply',{method:'POST',headers:{origin,'Content-Type':'application/json'},body:JSON.stringify({name:'A',reason:'x'.repeat(30)})}),env);
 for(let i=0;i<5;i++)assert.equal((await apply()).status,201);
 assert.equal((await apply()).status,429);
});
test('form validation',()=>{assert.equal(validateApplication({name:' Ana ',reason:'a'.repeat(25)}).name,'Ana');for(const d of [{name:'',reason:'a'.repeat(25)},{name:'a'.repeat(41),reason:'a'.repeat(25)},{name:'A',reason:'a'.repeat(1001)},{name:'A\nB',reason:'a'.repeat(25)}])assert.throws(()=>validateApplication(d));});
