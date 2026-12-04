import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile,profileCatalogs} from '../lib/profiles.mjs';
import {handleLoginLog,deviceLabel} from '../lib/login-log.mjs';
import {handleAdminUnlock} from '../lib/admin-auth.mjs';
import {encodeSaveCode} from '../public/save-code.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const catalogs=profileCatalogs(read('public/games.json'),read('public/junkyard-games.json'),read('playtest/catalog.json'));
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
const origin='https://arcade.example',UA='Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36';

test('device labels are short and readable',()=>{
 assert.equal(deviceLabel(UA),'Chrome on Windows');
 assert.equal(deviceLabel('Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1'),'Safari on iPhone');
 assert.equal(deviceLabel('Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36'),'Chrome on Chromebook');
 assert.equal(deviceLabel(''),'Unknown device');
});

test('sign-ins are logged and only the admin password can read the log',async t=>{
 let now=1800000000000;t.mock.method(Date,'now',()=>now);
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'log-test',ADMIN_PASSWORD:'tenna-test'};
 const vault=async(action,data,cookie='')=>{const r=await handleVault(new Request(origin+'/api/saves/'+action,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',origin,cookie,'user-agent':UA},...(data?{body:JSON.stringify(data)}:{})}),env);return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};};
 const logs=async(key,query='')=>{const r=await handleLoginLog(new Request(origin+'/api/login-log'+query,{headers:{origin,...(key?{'x-arcade-admin':key}:{})}}),env);return {status:r.status,data:await r.json()};};
 const a=await vault('claim',{password:'logtester',payload:await encodeSaveCode([]),confirmed:true});
 assert.equal(a.status,201);
 await handleProfile(new Request(origin+'/api/saves/profile/create',{method:'POST',headers:{'Content-Type':'application/json',origin,cookie:a.cookie},body:JSON.stringify({username:'Logger'})}),env,catalogs);
 // A visit right after signing up doesn't add a second entry; one 31 minutes later does.
 assert.equal((await vault('session',null,a.cookie)).status,200);
 now+=31*60*1000;assert.equal((await vault('session',null,a.cookie)).status,200);
 now+=60*1000;const loaded=await vault('load',{password:'logtester'});
 const b=await vault('connect',{password:'logtester',confirmed:true,revision:loaded.data.revision});assert.equal(b.status,200);
 assert.equal((await logs('')).status,401);assert.equal((await logs('wrong')).status,401);
 const all=await logs('tenna-test');assert.equal(all.status,200);
 assert.deepEqual(all.data.entries.map(e=>e.kind),['login','visit','new']);
 for(const e of all.data.entries){assert.equal(e.username,'Logger');assert.equal(e.device,'Chrome on Windows');assert.match(e.player,/^#[0-9A-F]{6}$/);assert.equal(e.avatar,'default');}
 assert.equal(all.data.stats.day,1);assert.equal(all.data.stats.joined,1);
 assert.deepEqual((await logs('tenna-test','?kind=login')).data.entries.map(e=>e.kind),['login']);
 assert.ok(!JSON.stringify(all.data).includes('logtester'));
});

test('the admin password unlocks; wrong guesses are refused and rate limited',async()=>{
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unlock-test',ADMIN_PASSWORD:'tenna-test'};
 const unlock=async password=>(await handleAdminUnlock(new Request(origin+'/api/admin/unlock',{method:'POST',headers:{'Content-Type':'application/json',origin,'cf-connecting-ip':'192.0.2.9'},body:JSON.stringify({password})}),env)).status;
 assert.equal(await unlock('tenna-test'),200);assert.equal(await unlock('Tenna-test'),403);assert.equal(await unlock(''),403);
 let last=0;for(let i=0;i<25;i++)last=await unlock('nope');assert.equal(last,429);
 assert.equal((await handleAdminUnlock(new Request(origin+'/api/admin/unlock',{method:'POST',headers:{origin},body:'{}'}),{})).status,503);
});
