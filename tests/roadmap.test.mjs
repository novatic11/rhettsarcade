import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {handleRoadmap,validateRoadmap} from '../lib/roadmap.mjs';
import {ownerKey,validOwnerKey,isAdmin} from '../lib/admin-auth.mjs';
import {isOwner,OWNER_USERNAME} from '../lib/arcade-owner.mjs';

function database(){
 const sql=new DatabaseSync(':memory:');
 return {sql,async exec(s){sql.exec(s);},prepare(s){const wrap=args=>({bind(...v){return wrap(v);},async first(){return sql.prepare(s).get(...args)||null;},async all(){return {results:sql.prepare(s).all(...args)};},async run(){return sql.prepare(s).run(...args);}});return wrap([]);}};
}
const origin='https://arcade.example';
const env={DB:database(),ADMIN_PASSWORD:'test-admin-password',SAVE_VAULT_PEPPER:'test-pepper'};
const call=(action,data,headers={})=>handleRoadmap(new Request(origin+'/api/roadmap/'+action,{method:data?'POST':'GET',headers:{origin,'Content-Type':'application/json',...headers},...(data?{body:JSON.stringify(data)}:{})}),env);

test('the owner key is signed, expires and opens owner-only endpoints',async()=>{
 assert.equal(OWNER_USERNAME,'novatic11');
 const {key,expires}=await ownerKey(env);
 assert.match(key,/^owner\.\d{13}\.[a-f0-9]{64}$/);
 assert.ok(await validOwnerKey(key,env));
 assert.ok(!await validOwnerKey(key,{...env,SAVE_VAULT_PEPPER:'other-pepper'}),'another server’s key fails');
 assert.ok(!await validOwnerKey(key,env,expires+1),'expired keys fail');
 assert.ok(!await validOwnerKey(key.replace(/.$/,c=>c==='0'?'1':'0'),env),'tampered keys fail');
 assert.ok(!await validOwnerKey('owner.'+(Date.now()+60000)+'.'+'a'.repeat(64),env),'forged keys fail');
 const req=k=>new Request(origin,{headers:{'x-arcade-admin':k}});
 assert.ok(await isAdmin(req(key),env));
 assert.ok(await isOwner(req(key),env));
 assert.ok(await isAdmin(req('test-admin-password'),env),'the Admin password still works');
 assert.ok(!await isOwner(new Request(origin),env));
});

test('anyone reads the roadmap; only the owner publishes it',async()=>{
 const items=[{id:'stop-one',emoji:'🎮',title:'Square Off 3',note:'Co-op'},{id:'stop-two',emoji:'👨‍👩‍👧',title:'  Family   game '}];
 let feed=await (await call('feed')).json();
 assert.deepEqual(feed,{roadmap:null,editor:false},'nothing is published at first, so the tab stays hidden');
 assert.equal((await call('publish',{items})).status,403);
 assert.equal((await call('publish',{items},{'x-arcade-admin':'wrong'})).status,403);
 const {key}=await ownerKey(env);
 assert.equal((await (await call('feed',null,{'x-arcade-admin':key})).json()).editor,true);
 const published=await call('publish',{items},{'x-arcade-admin':key});
 assert.equal(published.status,200);
 feed=await (await call('feed')).json();
 assert.equal(feed.editor,false);
 assert.deepEqual(feed.roadmap.items,[{id:'stop-one',emoji:'🎮',title:'Square Off 3',note:'Co-op'},{id:'stop-two',emoji:'👨‍👩‍👧',title:'Family game'}]);
 assert.equal((await call('publish',{items:[items[1]]},{'x-arcade-admin':'test-admin-password'})).status,200,'the Admin password can publish too');
 assert.equal((await (await call('feed')).json()).roadmap.items.length,1,'publishing replaces the roadmap');
 assert.equal((await call('publish',{items:[]},{'x-arcade-admin':key})).status,400);
 assert.equal((await call('publish',{items},{'x-arcade-admin':key,origin:'https://evil.example'})).status,403);
});

test('roadmap validation keeps stops short and safe',()=>{
 const ok={emoji:'🚀',title:'Rustbound 3'};
 assert.equal(validateRoadmap({items:[ok]})[0].title,'Rustbound 3');
 for(const bad of [{items:[]},{items:'x'},{items:Array(41).fill(ok)},{items:[{...ok,emoji:''}]},{items:[{...ok,title:''}]},{items:[{...ok,title:'x'.repeat(61)}]},{items:[{...ok,note:'x'.repeat(91)}]},{items:[{...ok,emoji:'x'.repeat(17)}]},{items:[{...ok,title:'a\u0000b'}]}])
  assert.throws(()=>validateRoadmap(bad));
 const twins=validateRoadmap({items:[{...ok,id:'same-id'},{...ok,id:'same-id'}]});
 assert.notEqual(twins[0].id,twins[1].id,'duplicate ids get fresh ones');
});
