import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile,profileCatalogs} from '../lib/profiles.mjs';
import {handleStudio,cleanSave} from '../lib/studio.mjs';
import {STUDIO_SCHEMA,rude} from '../lib/studio-store.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {make} from './studio-harness.mjs';
import {createSandbox} from '../public/studio/sandbox/starters.js';
import {cleanGame} from '../public/studio/engine/validate.js';

const read=f=>fs.readFileSync(new URL('../'+f,import.meta.url),'utf8');
const catalogs=profileCatalogs(JSON.parse(read('public/games.json')),JSON.parse(read('public/junkyard-games.json')),JSON.parse(read('playtest/catalog.json')));
function database(){
 const sql=new DatabaseSync(':memory:');for(const f of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(read('drizzle/'+f).replaceAll('--> statement-breakpoint',''));
 const st=(q,args=[])=>({bind:(...n)=>st(q,n),async first(){return sql.prepare(q).get(...args)||null;},async run(){return sql.prepare(q).run(...args);},async all(){return {results:sql.prepare(q).all(...args)};}});
 return {sql,prepare:q=>st(q),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
const origin='https://arcade.example',env={DB:database(),SAVE_VAULT_PEPPER:'p'.repeat(40),ADMIN_PASSWORD:'local-test-admin'},who={};
const req=(path,data,cookie='',headers={})=>new Request(origin+path,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',origin,cookie,...headers},...(data?{body:JSON.stringify(data)}:{})});
const call=async(user,action,data,headers)=>{const r=await handleStudio(req('/api/saves/studio/'+action,data,who[user]||'',headers),env);return {...await r.json(),status:r.status};};
const admin=(action,data)=>call('','admin/'+action,data,{'x-arcade-admin':env.ADMIN_PASSWORD});
const ok=async p=>{const r=await p;assert.equal(r.status,200,r.message);return r;};
async function join(key,password,username){const payload=await encodeSaveCode([]);const r=await handleVault(req('/api/saves/claim',{password,confirmed:true,payload}),env);assert.ok(r.status<300,JSON.stringify(await r.clone().json()));who[key]=r.headers.get('set-cookie').split(';')[0];if(username){const p=await handleProfile(req('/api/saves/profile/create',{username},who[key]),env,catalogs);assert.ok(p.status<300,JSON.stringify(await p.clone().json()));}}
const thumb={bg:'ct-bg-hills',layers:[{k:'text',s:'Hello'}]},about='A friendly little test game.';
const later=async(ms,fn)=>{const real=Date.now,base=real()+ms;Date.now=()=>base;try{return await fn();}finally{Date.now=real;}};
async function publish(user,o={}){const p=await ok(call(user,'project-create',{name:o.name||'Test game',def:o.def||make('platformer')})),g=await ok(call(user,'publish',{project:p.id,rev:1,title:o.title||'Test game',about,tags:['Easy'],thumb,remix:o.remix!==false}));assert.ok(g.id,JSON.stringify(g));return {project:p.id,game:g.id};}
before(async()=>{await join('owner','OwnerTest','novatic11');await join('amy','AmyTest','Amy_77');await join('ben','BenTest','Ben_88');await join('anon','NamelessTest');});

test('until release only the owner can use any studio endpoint',async()=>{
 assert.equal((await call('amy','status')).open,false);assert.equal((await call('','status')).open,false);assert.equal((await call('owner','status')).open,true);
 for(const a of ['projects','games','mine','recent','favorites','comments?game=abcdefgh','creator?name=novatic11','admin/overview'])for(const u of ['amy','','anon'])assert.equal((await call(u,a)).status,404,a+' '+u);
 for(const a of ['project-create','project-save','publish','play','played','rate','comment','remix','save','report','admin/release'])for(const u of ['amy',''])assert.equal((await call(u,a,{on:true,confirm:'RELEASE'})).status,404,a);
 assert.equal((await call('owner','projects')).status,200);
 assert.equal((await call('owner','admin/release',{on:true,confirm:'RELEASE'})).status,401,'admin work needs the admin key as well');
 assert.equal((await call('','admin/overview',null,{'x-arcade-admin':'wrong'})).status,404);
 assert.equal((await admin('release',{on:true})).status,400);
 await ok(admin('release',{on:true,confirm:'RELEASE'}));assert.equal((await call('amy','status')).open,true);
});
test('requests from other sites are refused',async()=>{
 const r=await handleStudio(new Request(origin+'/api/saves/studio/projects',{headers:{cookie:who.amy,origin:'https://evil.example'}}),env);assert.equal(r.status,403);
 assert.equal((await handleStudio(new Request(origin+'/api/saves/studio/games',{headers:{'sec-fetch-site':'cross-site'}}),env)).status,403);
});
test('projects belong to one account, save safely and keep recovery copies',async()=>{
 const def=make('platformer'),p=await ok(call('amy','project-create',{name:'Amy quest',def}));
 for(const [a,d] of [['project-save',{id:p.id,rev:1,def}],['project-rename',{id:p.id,name:'x'}],['project-duplicate',{id:p.id}],['project-delete',{id:p.id,confirm:'Amy quest'}],['publish',{project:p.id,rev:1}]])assert.equal((await call('ben',a,d)).status,404,a);
 assert.equal((await call('ben','project?id='+p.id)).status,404);assert.equal((await call('ben','history?project='+p.id)).status,404);
 const s=await ok(call('amy','project-save',{id:p.id,rev:1,def}));assert.equal(s.rev,2);
 assert.equal((await ok(call('amy','project-save',{id:p.id,rev:1,def}))).conflict,true,'a stale tab cannot overwrite newer work');
 for(let i=0;i<24;i++)await ok(call('amy','project-save',{id:p.id,rev:2+i,def,keep:true}));
 const h=(await ok(call('amy','history?project='+p.id))).history;assert.equal(h.length,20);assert.equal((await ok(call('amy','history-get',{project:p.id,id:h[0].id}))).def.template,'platformer');
 assert.equal((await call('amy','project-save',{id:p.id,rev:26,def:make('tower')})).status,400);
 await ok(call('amy','project-rename',{id:p.id,name:'Renamed'}));const c=await ok(call('amy','project-duplicate',{id:p.id}));assert.equal(c.name,'Renamed copy');
 assert.equal((await call('amy','project-delete',{id:c.id,confirm:'nope'})).status,400);await ok(call('amy','project-delete',{id:c.id,confirm:'Renamed copy'}));assert.equal((await call('amy','project?id='+c.id)).status,404);
 assert.equal((await call('','projects')).status,401);assert.equal((await call('anon','project-create',{name:'x',def})).status,403);
});
test('oversized and hostile projects are refused or cleaned',async()=>{
 assert.equal((await call('amy','project-create',{name:'big',def:{...make('platformer'),junk:'x'.repeat(1200000)}})).status,413);
 const def=make('platformer');def.rules=[{id:'r1',name:'<img src=x onerror=alert(1)>',on:true,when:{k:'start',p:{}},if:[],do:[{k:'eval',p:{code:'alert(1)'}},{k:'say',p:{text:'hi'}}]}];def.evil='<script>';def.scenes[0].objects[0].onclick='alert(1)';def.scenes[0].objects[0].a='../../secret';
 const p=await ok(call('amy','project-create',{name:'Hostile',def})),back=(await ok(call('amy','project?id='+p.id))).def,text=JSON.stringify(back);
 assert.equal(text.match(/"eval"|alert\(1\)'|onclick|<script>|\.\.\//),null);assert.equal(back.rules[0].do.length,1);
 assert.equal((await call('amy','project-create',{name:'x',def:{template:'__proto__'}})).status<500,true);
});
test('publishing checks the game, keeps versions and rolls back',async()=>{
 const def=make('platformer'),p=await ok(call('amy','project-create',{name:'Sky hop',def}));
 const bad=await ok(call('amy','publish',{project:p.id,rev:1,title:'x',about:'',tags:[],thumb:{}}));assert.ok(bad.problems.length>=5);
 const broken=structuredClone(def);broken.scenes[0].objects=broken.scenes[0].objects.filter(o=>o.t!=='player');await ok(call('amy','project-save',{id:p.id,rev:1,def:broken}));
 assert.ok((await ok(call('amy','publish',{project:p.id,rev:2,title:'Sky hop',about,tags:['Easy'],thumb,remix:true}))).problems.some(t=>/player start/.test(t)));
 await ok(call('amy','project-save',{id:p.id,rev:2,def}));assert.equal((await call('amy','publish',{project:p.id,rev:1,title:'Sky hop',about,tags:['Easy'],thumb,remix:true})).status,409);
 const g=await ok(call('amy','publish',{project:p.id,rev:3,title:'Sky hop',about,tags:['Easy'],thumb,remix:true}));assert.equal(g.version,1);
 const edit=structuredClone(def);edit.scenes[0].name='Changed';await ok(call('amy','project-save',{id:p.id,rev:3,def:edit}));
 assert.notEqual((await ok(call('ben','play',{game:g.id}))).def.scenes[0].name,'Changed','drafts never change the live game');
 await ok(call('amy','project-save',{id:p.id,rev:4,def:broken}));assert.ok((await ok(call('amy','publish',{project:p.id,rev:5,title:'Sky hop',about,tags:['Easy'],thumb,remix:true}))).problems);
 assert.equal((await ok(call('ben','play',{game:g.id}))).version,1,'a failed update leaves the live version alone');
 await ok(call('amy','project-save',{id:p.id,rev:5,def:edit}));assert.equal((await ok(call('amy','publish',{project:p.id,rev:6,title:'Sky hop',about,tags:['Easy'],thumb,remix:true}))).version,2);
 assert.equal((await ok(call('ben','play',{game:g.id}))).def.scenes[0].name,'Changed');
 assert.equal((await call('ben','rollback',{game:g.id,num:1})).status,404);await ok(call('amy','rollback',{game:g.id,num:1}));assert.equal((await ok(call('ben','play',{game:g.id}))).version,1);
 const v=await ok(call('amy','versions?game='+g.id));assert.equal(v.versions.length,2);assert.equal(v.live,1);
 await ok(call('amy','unpublish',{game:g.id}));assert.equal((await call('ben','play',{game:g.id})).status,404);await ok(call('amy','republish',{game:g.id}));await ok(call('ben','play',{game:g.id}));
 assert.equal((await call('ben','unpublish',{game:g.id})).status,404);
});
test('ratings, favorites and plays cannot be inflated',async()=>{
 const {game}=await publish('amy',{title:'Popular thing'});
 for(let i=0;i<4;i++)assert.equal((await ok(call('ben','rate',{game,vote:1}))).likes,1);
 const d=await ok(call('ben','rate',{game,vote:-1}));assert.deepEqual([d.likes,d.dislikes],[0,1]);const z=await ok(call('ben','rate',{game,vote:0}));assert.deepEqual([z.likes,z.dislikes],[0,0]);
 assert.equal((await call('amy','rate',{game,vote:1})).status,403);assert.equal((await call('','rate',{game,vote:1})).status,401);assert.equal((await call('ben','rate',{game,vote:50})).status,400);
 for(let i=0;i<3;i++)assert.equal((await ok(call('ben','favorite',{game,on:true}))).favorites,1);assert.equal((await ok(call('ben','favorites'))).games.length,1);
 const p=await ok(call('ben','play',{game}));assert.equal((await ok(call('ben','played',{game,ticket:p.ticket}))).counted,false,'too soon');assert.equal((await call('amy','played',{game,ticket:p.ticket})).status,400,'tickets belong to one player');
 await later(10000,async()=>{assert.equal((await ok(call('ben','played',{game,ticket:p.ticket}))).counted,true);assert.equal((await ok(call('ben','played',{game,ticket:p.ticket}))).counted,false);});
 const own=await ok(call('amy','play',{game}));await later(10000,async()=>assert.equal((await ok(call('amy','played',{game,ticket:own.ticket}))).counted,false));
 const g=(await ok(call('ben','game?id='+game))).game;assert.equal(g.plays,1);assert.equal(g.favorites,1);assert.ok(!JSON.stringify(g).includes('vault'));
 assert.equal((await ok(call('ben','recent'))).games[0].id,game);
});
test('discovery sorts, searches and pages',async()=>{
 const sql=env.DB.sql,set=(id,l,d,p)=>sql.prepare('UPDATE studio_games SET likes=?,dislikes=?,plays=? WHERE id=?').run(l,d,p,id);
 const a=await publish('amy',{title:'One like wonder'}),b=await publish('ben',{title:'Solid favourite',def:make('tower')});set(a.game,1,0,1);set(b.game,95,5,400);
 const top=(await ok(call('','games?sort=top'))).games;assert.equal(top[0].id,b.game);assert.equal((await ok(call('','games?sort=plays'))).games[0].id,b.game);
 assert.deepEqual((await ok(call('','games?genre=tower'))).games.map(g=>g.id),[b.game]);assert.equal((await ok(call('','games?q=solid'))).games.length,1);assert.equal((await ok(call('','games?q=ben_88'))).games.length,1);assert.equal((await ok(call('','games?q=%25'))).games.length,0,'wildcards are literal');
 const c=await ok(call('','creator?name=BEN_88'));assert.equal(c.creator.name,'Ben_88');assert.equal(c.games.length,1);assert.deepEqual(Object.keys(c.creator).sort(),['avatar','games','likes','name','plays','since','xp']);
 await ok(admin('feature',{game:a.game,on:true}));assert.deepEqual((await ok(call('','games?sort=featured'))).games.map(g=>g.id),[a.game]);
 const ins=sql.prepare("INSERT INTO studio_games (id,project_id,vault_id,title,about,genre,thumb,version,latest,created_at,updated_at) VALUES (?,?,?,?,?,'puzzle','{}',1,1,?,?)");for(let i=0;i<30;i++)ins.run('page0000'+i,'pp'+i,'none','Page '+i,'x',i,i);
 const one=await ok(call('','games?genre=puzzle')),two=await ok(call('','games?genre=puzzle&page=1'));assert.equal(one.games.length,24);assert.equal(one.more,true);assert.equal(two.games.length,6);assert.equal(two.more,false);sql.exec("DELETE FROM studio_games WHERE vault_id='none'");
});
test('remix permission is enforced and credit is kept',async()=>{
 const no=await publish('amy',{title:'Locked game',remix:false}),yes=await publish('amy',{title:'Open game'});
 assert.equal((await call('ben','remix',{game:no.game})).status,403);const r=await ok(call('ben','remix',{game:yes.game})),p=await ok(call('ben','project?id='+r.id));assert.deepEqual([p.credit.title,p.credit.creator],['Open game','Amy_77']);
 await ok(call('ben','project-save',{id:r.id,rev:1,def:make('platformer','stroll')}));assert.equal((await ok(call('amy','project?id='+yes.project))).def.scenes.length,make('platformer').scenes.length,'the original project is untouched');
 const g=await ok(call('ben','publish',{project:r.id,rev:2,title:'My twist',about,tags:['Easy'],thumb,remix:false}));assert.equal((await ok(call('','game?id='+g.id))).game.remixOf.creator,'Amy_77');
 await ok(call('amy','details',{game:yes.game,remix:false}));assert.equal((await call('ben','remix',{game:yes.game})).status,403);
});
test('comments are checked, owned and moderated',async()=>{
 const {game}=await publish('amy',{title:'Talky'});assert.equal((await call('','comment',{game,text:'hello'})).status,401);assert.equal((await call('anon','comment',{game,text:'hello'})).status,403);
 assert.equal((await call('ben','comment',{game,text:'visit https://spam.example.com'})).status,400);assert.equal((await call('ben','comment',{game,text:'this is sh1t'})).status,400);
 const c=(await ok(call('ben','comment',{game,text:'<b>Great</b> game'}))).comment;assert.equal((await call('ben','comment',{game,text:'<b>Great</b> game'})).status,409);assert.equal((await ok(call('','comments?game='+game))).comments[0].text,'<b>Great</b> game');
 assert.equal((await call('amy','comment-delete',{id:c.id})).status,404);await ok(call('ben','comment-delete',{id:c.id}));assert.equal((await ok(call('','comments?game='+game))).comments.length,0);
 const d=(await ok(call('ben','comment',{game,text:'Second one'}))).comment;await ok(call('amy','report',{game,comment:d.id,reason:'Not nice'}));assert.equal((await ok(admin('reports'))).reports.length,1);await ok(admin('comment-remove',{id:d.id}));assert.equal((await ok(admin('reports'))).reports.length,0);
 for(let i=0;i<9;i++)await call('ben','comment',{game,text:'Message '+i});assert.equal((await call('ben','comment',{game,text:'One more'})).status,429);
});
test('administrators can take games down, edit them and restrict accounts',async()=>{
 const {game,project}=await publish('ben',{title:'Problem game'});assert.equal((await call('ben','admin/status',{game,status:'removed'})).status,401);
 await ok(admin('edit',{game,title:'Nicer title',about:'Nicer description.',tags:['Short']}));assert.equal((await ok(call('','game?id='+game))).game.title,'Nicer title');
 await ok(admin('status',{game,status:'removed',note:'Breaks the rules.'}));assert.equal((await call('amy','game?id='+game)).status,404);assert.equal((await call('ben','publish',{project,rev:1,title:'Back again',about,tags:['Easy'],thumb,remix:true})).status,403);assert.equal((await call('ben','republish',{game})).status,403);
 await ok(admin('status',{game,status:'unpublished',note:'Fix the title.'}));assert.equal((await call('ben','republish',{game})).status,403);await ok(admin('status',{game,status:'live'}));
 await ok(admin('restrict',{name:'ben_88',on:true,reason:'Spamming.'}));assert.equal((await call('ben','comment',{game,text:'hello there'})).status,403);assert.equal((await call('ben','publish',{project,rev:1})).status,403);await ok(call('ben','play',{game}));await ok(admin('restrict',{name:'Ben_88',on:false}));
 const i=await ok(admin('inspect?id='+game));assert.ok(i.objects>10&&i.words.length);assert.ok((await ok(admin('overview'))).log.length>3);assert.ok((await ok(admin('games?q=nicer'))).games.length);
 await ok(call('ben','project-delete',{id:project,confirm:'Test game'}));assert.equal((await call('amy','play',{game})).status,404);
});
test('Sandbox games are saved, published, played and remixed like any other',async()=>{
 const def=createSandbox('wreck','Smash town'),p=await ok(call('amy','project-create',{name:'Smash town',def}));const send=(rev,o={})=>call('amy','publish',{project:p.id,rev,title:'Smash town',about,tags:['Easy'],thumb:{layers:[{k:'text',s:'Hi'}]},remix:true,...o});
 const rudeDef=structuredClone(def);rudeDef.scenes[0].missions=[{id:'m1',name:'Fuck this',k:'smash'}];await ok(call('amy','project-save',{id:p.id,rev:1,def:rudeDef}));assert.ok((await ok(send(2))).problems?.length,'rude mission names are refused');
 await ok(call('amy','project-save',{id:p.id,rev:2,def}));const g=await ok(send(3));assert.ok(g.id);const r=await ok(call('ben','play',{game:g.id}));assert.equal(r.def.template,'sandbox');assert.deepEqual(r.def,cleanGame(def));
 assert.ok((await ok(call('ben','games?genre=sandbox'))).games.some(x=>x.id===g.id));const m=await ok(call('ben','remix',{game:g.id}));assert.equal((await ok(call('ben','project?id='+m.id))).def.scenes[0].objects.length,def.scenes[0].objects.length);
});
test('player saves are separate for every game and player',async()=>{
 const a=await publish('amy',{title:'Save one'}),b=await publish('amy',{title:'Save two'}),save={v:1,coins:50,progress:{unlocked:['s1']},vars:{}};
 await ok(call('ben','save',{game:a.game,save}));assert.deepEqual((await ok(call('ben','play',{game:a.game}))).save,save);assert.equal((await ok(call('ben','play',{game:b.game}))).save,null);assert.equal((await ok(call('amy','play',{game:a.game}))).save,null);assert.equal((await call('','save',{game:a.game,save})).status,401);
 assert.equal((await call('ben','save',{game:a.game,save:{x:'y'.repeat(50),big:Array.from({length:1999},()=>'z'.repeat(60))}})).status,413);assert.equal((await call('ben','save',{game:a.game,save:[1]})).status,400);
 await ok(call('amy','project-save',{id:a.project,rev:1,def:make('platformer')}));await ok(call('amy','publish',{project:a.project,rev:2,title:'Save one',about,tags:['Easy'],thumb,remix:true}));assert.equal((await ok(call('ben','play',{game:a.game}))).save.coins,50,'progress survives an update');
 await ok(call('ben','save-reset',{game:a.game}));assert.equal((await ok(call('ben','play',{game:a.game}))).save,null);
 const p=JSON.parse(cleanSave(JSON.parse('{"__proto__":{"x":1},"a":1}')));assert.deepEqual(Object.keys(p),['a']);
});
test('nothing in the studio can touch arcade balances',async()=>{
 const snap=()=>JSON.stringify([env.DB.sql.prepare('SELECT vault_id,xp,tokens FROM arcade_profiles ORDER BY vault_id').all(),...['arcade_profile_rewards','arcade_profile_items','arcade_cards','arcade_card_packs'].map(t=>{try{return env.DB.sql.prepare('SELECT COUNT(*) AS n FROM '+t).get();}catch{return null;}})]);
 env.DB.sql.prepare('UPDATE arcade_profiles SET tokens=123').run();const was=snap(),{game}=await publish('amy',{title:'Coin farm',def:make('tycoon')});
 await ok(call('ben','save',{game,save:{v:1,tokens:999999,coins:1e15,vars:{tokens:5}}}));await ok(call('ben','rate',{game,vote:1}));const p=await ok(call('ben','play',{game}));await later(20000,()=>ok(call('ben','played',{game,ticket:p.ticket,tokens:500})));await ok(call('ben','remix',{game}));assert.equal(snap(),was);
 const server=['lib/studio.mjs','lib/studio-store.mjs','lib/studio-admin.mjs'].map(read).join('\n');assert.ok(!/tokens/i.test(server));assert.ok(!/(UPDATE|INTO|FROM)\s+arcade_(?!profiles\b)/i.test(server));assert.ok(!/(UPDATE|INSERT INTO|DELETE FROM|ALTER TABLE|DROP)\s+(arcade_|save_vaults|save_sessions)/i.test(server));
 assert.ok(STUDIO_SCHEMA.every(s=>/^CREATE (TABLE|INDEX) IF NOT EXISTS studio_/.test(s)),'the database change only adds studio tables');
});
test('polite words pass and rude ones do not',()=>{for(const s of ['Cocktail class assassin','Massive grape passage','Moon 2049','Glass castle'])assert.equal(rude(s),false,s);for(const s of ['what the fuck','F U C K this','sh1thead'])assert.equal(rude(s),true,s);});
