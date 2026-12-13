import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile,profileCatalogs} from '../lib/profiles.mjs';
import {handlePresence} from '../lib/presence.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {levelInfo,xpForLevel,usernameProblem,achievementReward,QUEST_REWARD,DAILY_BONUS,WEEKLY_REWARD,SHOP,dailyStock,shopDay,nextRestock,inStock} from '../public/rewards-model.js';
import {questDay,weekKey} from '../public/quests-model.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const main=read('public/games.json'),archives=read('public/junkyard-games.json'),playtest=read('playtest/catalog.json');
const catalogs=profileCatalogs(main,archives,playtest);
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
const origin='https://arcade.example';
function client(env){
 async function vault(action,data,cookie=''){const r=await handleVault(new Request(origin+'/api/saves/'+action,{method:'POST',headers:{'Content-Type':'application/json',origin,cookie},body:JSON.stringify(data)}),env);return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 async function profile(action,data,cookie){const r=await handleProfile(new Request(origin+'/api/saves/profile/'+action,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',origin,cookie},...(data?{body:JSON.stringify(data)}:{})}),env,catalogs);return {status:r.status,data:await r.json()};}
 return {vault,profile};
}

test('levels get slowly harder',()=>{
 assert.equal(xpForLevel(1),100);assert.equal(xpForLevel(2),125);assert.equal(xpForLevel(10),325);
 assert.equal(levelInfo(0).level,1);assert.equal(levelInfo(99).level,1);assert.equal(levelInfo(100).level,2);assert.equal(levelInfo(225).level,3);
 const info=levelInfo(260);assert.equal(info.level,3);assert.equal(info.into,35);assert.equal(info.need,150);
});
test('usernames are checked for length, characters and manners',()=>{
 assert.equal(usernameProblem('Rhett'),'');assert.equal(usernameProblem('duck_42'),'');
 assert.match(usernameProblem('ab'),/3–16/);assert.match(usernameProblem('has space'),/letters, numbers/);
 assert.match(usernameProblem('1234'),/letter/);assert.match(usernameProblem('Admin'),/reserved/);
 assert.match(usernameProblem('sh1thead'),/friendlier/);assert.equal(usernameProblem('ClassicGamer'),'');assert.equal(usernameProblem('Bassist'),'');
});
test('every shop item and catalog reward is defined',()=>{
 // 300 themes in all (6 free + 294 in the Shop) and 1500 profile pictures to buy, each its own subject.
 assert.equal(SHOP.filter(i=>i.kind==='theme').length+6,300);assert.equal(SHOP.filter(i=>i.kind==='pfp').length,1500);assert.equal(new Set(SHOP.filter(i=>i.kind==='pfp').map(i=>i.name)).size,1500);assert.equal(new Set(SHOP.map(i=>i.id)).size,SHOP.length);
 assert.ok(SHOP.some(i=>i.name==='Liminal'));
 for(const item of SHOP.filter(i=>i.kind==='pfp'))assert.ok(fs.existsSync(new URL('../public/pfps/'+item.pfp+'.svg',import.meta.url)),item.pfp);
 assert.ok(catalogs.achievements.has('first-launch'));assert.ok(catalogs.achievements.size>60);assert.ok(catalogs.quests.size>20);
});

test('profiles: usernames, rewards once, quest limits, shop and avatars',async()=>{
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},{vault,profile}=client(env);
 assert.equal((await profile('me',null,'')).status,401);
 const payload=await encodeSaveCode([]);
 const a=await vault('claim',{password:'duckpond',payload,confirmed:true}),b=await vault('claim',{password:'OtherPerson',payload,confirmed:true});
 assert.equal(a.status,201);
 assert.equal((await profile('me',null,a.cookie)).data.profile,null);
 assert.equal((await profile('rewards',{achievements:['first-launch']},a.cookie)).status,404);
 // The username can't be the save password in any capitalisation.
 for(const name of ['duckpond','Duckpond','DUCKPOND','duck_pond','Duck_Pond'])assert.equal((await profile('check-name',{username:name},a.cookie)).status,400,name);
 assert.equal((await profile('check-name',{username:'Quackers'},a.cookie)).data.available,true);
 assert.equal((await profile('create',{username:'Quackers'},a.cookie)).status,201);
 assert.equal((await profile('check-name',{username:'quackers'},b.cookie)).data.available,false);
 assert.equal((await profile('create',{username:'QUACKERS'},b.cookie)).status,409);
 assert.equal((await profile('create',{username:'Another'},a.cookie)).status,409);
 // Achievements pay out once. Unknown ids are ignored.
 const first=await profile('rewards',{achievements:['first-launch','five-hours','not-real']},a.cookie);
 assert.equal(first.status,200);assert.deepEqual(first.data.granted.map(g=>g.id).sort(),['a:first-launch','a:five-hours']);
 const xp=achievementReward('first-launch').xp+achievementReward('five-hours').xp,tokens=achievementReward('first-launch').tokens+achievementReward('five-hours').tokens;
 assert.equal(first.data.profile.xp,xp);assert.equal(first.data.profile.tokens,tokens);
 const again=await Promise.all([profile('rewards',{achievements:['first-launch','five-hours']},a.cookie),profile('rewards',{achievements:['first-launch']},a.cookie)]);
 assert.deepEqual(again.map(r=>r.data.granted.length),[0,0]);assert.equal(again[0].data.profile.xp,xp);
 // Quests: today or yesterday only, five per day, then the daily bonus.
 const today=questDay(),ids=[...catalogs.quests].slice(0,7);
 const quests=await profile('rewards',{quests:[...ids.map(id=>({day:today,id})),{day:'2020-01-01',id:ids[0]}]},a.cookie);
 assert.deepEqual(quests.data.granted.map(g=>g.id).sort(),[...ids.slice(0,5).map(id=>'q:'+today+':'+id),'bonus:'+today].sort());
 assert.equal(quests.data.profile.quests,5);assert.equal(quests.data.profile.bonuses,1);
 assert.equal(quests.data.profile.tokens,tokens+5*QUEST_REWARD.tokens+DAILY_BONUS.tokens);
 assert.equal((await profile('rewards',{quests:[{day:today,id:ids[6]}]},a.cookie)).data.granted.length,0);
 // Weekly quests: this week or last, two per week, big rewards.
 const week=weekKey(),wids=[...catalogs.weekly].slice(0,4);
 const weekly=await profile('rewards',{weekly:[...wids.map(id=>({week,id})),{week:'2020-01-06',id:wids[0]},{week,id:'weekly:nope:x'}]},a.cookie);
 assert.deepEqual(weekly.data.granted.map(g=>g.id).sort(),wids.slice(0,2).map(id=>'w:'+week+':'+id).sort());
 assert.equal(weekly.data.profile.weeklies,2);assert.equal(weekly.data.granted[0].xp,WEEKLY_REWARD.xp);
 assert.ok(weekly.data.profile.rewards.includes('w:'+week+':'+wids[0]));
 const afterWeekly=quests.data.profile.tokens+2*WEEKLY_REWARD.tokens;assert.equal(weekly.data.profile.tokens,afterWeekly);
 const total=afterWeekly;
 // Shop: you can't buy what you can't afford, and buying twice doesn't charge twice.
 // Only today's stock can be bought.
 const stock=dailyStock(),onSale=[...stock.themes,...stock.pfps].map(id=>SHOP.find(i=>i.id===id));
 const cheap=onSale.filter(i=>i.kind==='pfp').sort((x,y)=>x.price-y.price)[0];
 const offShelf=SHOP.find(i=>!inStock(i.id));assert.equal((await profile('buy',{item:offShelf.id},a.cookie)).status,410);
 const pricey=SHOP.find(i=>i.price>total);if(pricey&&inStock(pricey.id)){const poor=await profile('buy',{item:pricey.id},a.cookie);assert.equal(poor.status,402);assert.match(poor.data.message,/more Tokens/);}
 assert.ok(cheap.price<=total);const pic=cheap.pfp;
 assert.equal((await profile('avatar',{avatar:pic},a.cookie)).status,403);
 const buys=await Promise.all([profile('buy',{item:cheap.id},a.cookie),profile('buy',{item:cheap.id},a.cookie)]);
 assert.deepEqual(buys.map(r=>r.status).sort(),[200,409]);
 const after=(await profile('me',null,a.cookie)).data.profile;assert.equal(after.tokens,total-cheap.price);assert.deepEqual(after.items,[cheap.id]);
 assert.equal((await profile('avatar',{avatar:pic},a.cookie)).data.profile.avatar,pic);
 assert.equal((await profile('buy',{item:'theme:nope'},a.cookie)).status,404);
 // A picture retired as a style copy still counts: its owner gets the kept picture instead.
 const vaultId=DB.sql.prepare('SELECT vault_id FROM arcade_profile_items LIMIT 1').get().vault_id;
 DB.sql.prepare('INSERT INTO arcade_profile_items (vault_id,item_id,price,created_at) VALUES (?,?,?,?)').run(vaultId,'pfp:neon-kitty',120,Date.now());
 const kept=(await profile('me',null,a.cookie)).data.profile;assert.ok(kept.items.includes('pfp:sticker-cat'));assert.ok(!kept.items.includes('pfp:neon-kitty'));
 assert.equal((await profile('avatar',{avatar:'neon-kitty'},a.cookie)).data.profile.avatar,'sticker-cat');
 if(inStock('pfp:sticker-cat'))assert.equal((await profile('buy',{item:'pfp:sticker-cat'},a.cookie)).status,409);
 // Other origins can't use the profile API.
 const r=await handleProfile(new Request(origin+'/api/saves/profile/me',{headers:{origin:'https://evil.example',cookie:a.cookie}}),env,catalogs);assert.equal(r.status,403);
 DB.sql.close();
});

test('presence lists named players with their game and groups guests',async()=>{
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},{vault,profile}=client(env);
 const a=await vault('claim',{password:'PresencePass',payload:await encodeSaveCode([]),confirmed:true});
 const me=(await profile('create',{username:'Glider'},a.cookie)).data.profile;
 const games=new Map(main.map(g=>[g.id,g])),pt=new Map(playtest.map(g=>[g.id,g]));
 const uuid=()=>crypto.randomUUID(),visitor=uuid(),library=uuid(),inGame=uuid();
 const send=body=>handlePresence(new Request(origin+'/api/presence',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify({version:2,...body})}),DB,games,pt).then(r=>r.status===204?null:r.json());
 await send({session:library,visitor,key:me.presenceKey,game:null});
 await send({session:inGame,visitor,key:me.presenceKey,game:main[0].id});
 await send({session:uuid(),visitor:uuid(),game:main[0].id});
 await send({session:uuid(),visitor:uuid(),game:null});
 const guestVisitor=uuid();await send({session:uuid(),visitor:guestVisitor,game:null});
 const view=await send({session:uuid(),visitor:guestVisitor,game:main[1].id,key:'0'.repeat(32)});
 assert.equal(view.online,4);
 assert.deepEqual(view.players,[{username:'Glider',avatar:'default',level:1,game:main[0].title}]);
 assert.deepEqual(view.guests,[{game:main[0].title,players:1},{game:main[1].title,players:1},{game:null,players:1}].sort((x,y)=>Number(!!y.game)-Number(!!x.game)||y.players-x.players||(x.game||'').localeCompare(y.game||'')));
 const mine=await send({session:library,visitor,key:me.presenceKey,game:null});
 assert.equal(mine.players[0].you,true);
 assert.equal(mine.games.find(g=>g.title===main[0].title).players,2);
 // Leaving with the key removed shows that session as a guest again.
 await send({session:inGame,visitor,leave:true});
 const guest=await send({session:library,visitor,game:null});
 assert.equal(guest.players.length,0);
 DB.sql.close();
});

test('the shop restocks daily: eight themes and twenty pictures, the same for everyone, never two days in a row',()=>{
 let prev=null;
 for(let i=0;i<500;i++){
  const day=new Date(Date.UTC(2026,11,1+i)).toISOString().slice(0,10),s=dailyStock(day);
  assert.equal(s.day,day);assert.equal(s.themes.length,8);assert.equal(s.pfps.length,20);
  assert.equal(new Set(s.themes).size,8);assert.equal(new Set(s.pfps).size,20);
  for(const id of s.themes)assert.equal(SHOP.find(x=>x.id===id).kind,'theme');
  for(const id of s.pfps)assert.equal(SHOP.find(x=>x.id===id).kind,'pfp');
  if(prev)for(const id of [...s.themes,...s.pfps])assert(!prev.themes.includes(id)&&!prev.pfps.includes(id),day+' repeats '+id);
  prev=s;
 }
 // Asking for days out of order gives the same answer.
 const later=JSON.stringify(dailyStock('2027-02-14'));dailyStock('2026-12-03');assert.equal(JSON.stringify(dailyStock('2027-02-14')),later);
 // Restock at midnight Central Time.
 assert.equal(shopDay(Date.parse('2026-12-03T05:59:59Z')),'2026-12-02');assert.equal(nextRestock(Date.parse('2026-12-02T20:00:00Z')),Date.parse('2026-12-03T06:00:00Z'));
 // Every shop theme has its look in themes-shop.css or its own file in public/themes/ and is registered in themes.js.
 const css=fs.readFileSync(new URL('../public/themes-shop.css',import.meta.url),'utf8'),js=fs.readFileSync(new URL('../public/themes.js',import.meta.url),'utf8');
 for(const item of SHOP.filter(i=>i.kind==='theme')){const pack=new URL('../public/themes/'+item.theme+'.css',import.meta.url);assert.ok(css.includes('[data-theme='+item.theme+']{')||fs.existsSync(pack)&&fs.readFileSync(pack,'utf8').includes('[data-theme='+item.theme+']{'),item.theme);assert.ok(js.includes("{id:'"+item.theme+"'"),item.theme);}
});
