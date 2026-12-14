import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile,profileCatalogs} from '../lib/profiles.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {SHOP,dailyStock,shopDay,rerolledStock,stockFor,REROLL_PRICE} from '../public/rewards-model.js';
import {CARDS,PACKS,PACK,TIERS,VARIANTS,GEM_CAP,GEM_REFILL_MS,PACK_SIZE,gemsNow,packPrice,cardOdds,rollPack,cardValue,tokenValue,rarityScore,variantList,GEM_BUNDLES,GEMS_PER_TOKEN} from '../public/cards-model.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const catalogs=profileCatalogs(read('public/games.json'),read('public/junkyard-games.json'),read('playtest/catalog.json'));
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
const origin='https://arcade.example';
function client(env){
 async function vault(action,data){const r=await handleVault(new Request(origin+'/api/saves/'+action,{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify(data)}),env);return {status:r.status,data:await r.json(),cookie:r.headers.get('set-cookie')?.split(';')[0]};}
 async function profile(action,data,cookie){const r=await handleProfile(new Request(origin+'/api/saves/profile/'+action,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',origin,cookie},...(data?{body:JSON.stringify(data)}:{})}),env,catalogs);return {status:r.status,data:await r.json()};}
 return {vault,profile};
}
async function player(password='duckpond',name='Quackers'){
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},{vault,profile}=client(env);
 const a=await vault('claim',{password,payload:await encodeSaveCode([]),confirmed:true});
 assert.equal((await profile('create',{username:name},a.cookie)).status,201);
 const vaultId=DB.sql.prepare('SELECT vault_id FROM arcade_profiles LIMIT 1').get().vault_id;
 const give=tokens=>{DB.sql.prepare("INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) VALUES (?,?,'achievement',NULL,0,?,?)").run(vaultId,'test:'+Math.random(),tokens,Date.now());DB.sql.prepare('UPDATE arcade_profiles SET tokens=(SELECT COALESCE(SUM(tokens),0) FROM arcade_profile_rewards WHERE vault_id=?1)-(SELECT COALESCE(SUM(price),0) FROM arcade_profile_items WHERE vault_id=?1) WHERE vault_id=?1').run(vaultId);};
 return {DB,profile,cookie:a.cookie,vaultId,give,vault};
}

test('the catalog: every pack has many cards, unique ids and unique pull rates',()=>{
 assert.ok(CARDS.length>=400);
 assert.equal(new Set(CARDS.map(c=>c.id)).size,CARDS.length);
 for(const pack of PACKS){
  const cards=CARDS.filter(c=>c.pack===pack.id);assert.ok(cards.length>=40,pack.id);
  assert.ok(PACK[pack.id].hero&&CARDS.some(c=>c.id===PACK[pack.id].hero),pack.id+' hero');
  const odds=cards.map(c=>cardOdds(c.id));
  assert.ok(Math.abs(odds.reduce((a,b)=>a+b,0)-1)<1e-9,pack.id+' odds sum to 1');
  assert.equal(new Set(odds.map(o=>o.toFixed(12))).size,odds.length,pack.id+' pull rates are all different');
  for(const c of cards){assert.ok(TIERS[c.tier],c.id);assert.ok(c.name&&c.text,c.id);}
 }
 for(const name of ['Backrooms','Square Off 2','Rustbound','Arcade','Ducks vs. Dogs','Archives','Undercroft'])assert.ok(PACKS.some(p=>p.name.startsWith(name)),name);
 // Secret Square Off 2 characters are much rarer than ordinary ones.
 const vortrox=CARDS.find(c=>c.id==='so2-vortrox');assert.equal(vortrox.tier,'s');
 const common=CARDS.find(c=>c.pack==='so2'&&c.tier==='c');assert.ok(cardOdds(common.id)>cardOdds(vortrox.id)*50);
});

test('pack rolls: six cards, guaranteed variants, rarer is worth more',()=>{
 let seed=7;const int=n=>{seed=(seed*1103515245+12345)%2147483648;return seed%n;};
 for(const pack of PACKS){
  const pulls=rollPack(pack.id,null,int);assert.equal(pulls.length,PACK_SIZE);
  for(const p of pulls)assert.equal(CARDS.find(c=>c.id===p.c).pack,pack.id);
  for(const v of Object.keys(VARIANTS)){const guaranteed=rollPack(pack.id,v,int);for(const p of guaranteed)assert.ok(variantList(p.f).includes(v),pack.id+' '+v);}
 }
 // Only one guarantee at a time, and guarantees heavily multiply the price.
 for(const v of Object.keys(VARIANTS))assert.ok(packPrice('so2',v)>=packPrice('so2',null)*3,v);
 const so2=CARDS.filter(c=>c.pack==='so2'),cheap=so2.find(c=>c.tier==='c'),rare=so2.find(c=>c.tier==='s');
 assert.ok(cardValue(rare.id,0)>cardValue(cheap.id,0)*10);
 assert.ok(cardValue(cheap.id,1|2|4|8)>cardValue(cheap.id,1)&&cardValue(cheap.id,1)>cardValue(cheap.id,0));
 assert.ok(rarityScore(cheap.id,2)<rarityScore(cheap.id,0));
 // Selling for Tokens is a poor trade on purpose.
 assert.ok(tokenValue(cardValue(rare.id,0))*30<=cardValue(rare.id,0));
});

test('gems: start at the cap and refill over five hours',()=>{
 const t=1_000_000;
 assert.equal(gemsNow(GEM_CAP,t,t+5000),GEM_CAP);
 assert.equal(gemsNow(0,t,t+GEM_REFILL_MS/2),GEM_CAP/2);
 assert.equal(gemsNow(0,t,t+GEM_REFILL_MS*3),GEM_CAP);
 // Selling can push you over the cap; it just stops refilling until you spend.
 assert.equal(gemsNow(GEM_CAP+50,t,t+GEM_REFILL_MS),GEM_CAP+50);
});

test('server: open packs with Gems, need an account, sell for Gems or Tokens',async()=>{
 const {DB,profile,cookie,vaultId,give}=await player();
 assert.equal((await profile('cards',null,'')).status,401);
 const first=await profile('cards',null,cookie);assert.equal(first.status,200);
 assert.equal(Math.floor(first.data.wallet.gems),GEM_CAP);assert.deepEqual(first.data.cards,[]);
 assert.equal((await profile('open-pack',{pack:'nope'},cookie)).status,404);
 assert.equal((await profile('open-pack',{pack:'so2',variant:'rainbow'},cookie)).status,400);
 const open=await profile('open-pack',{pack:'so2'},cookie);assert.equal(open.status,200);
 assert.equal(open.data.cards.length,PACK_SIZE);assert.equal(open.data.price,packPrice('so2',null));
 assert.ok(Math.abs(open.data.wallet.gems-(GEM_CAP-packPrice('so2',null)))<1);
 for(const c of open.data.cards)assert.ok(CARDS.find(x=>x.id===c[1]&&x.pack==='so2'));
 const owned=(await profile('cards',null,cookie)).data.cards;assert.equal(owned.length,PACK_SIZE);
 // Gems refill with time.
 DB.sql.prepare('UPDATE arcade_card_wallets SET gems=0,updated_at=? WHERE vault_id=?').run(Date.now()-GEM_REFILL_MS/4,vaultId);
 const later=(await profile('cards',null,cookie)).data.wallet.now;assert.ok(Math.abs(later-GEM_CAP/4)<2,String(later));
 // A gold-guaranteed pack costs far more than you have now.
 const gold=await profile('open-pack',{pack:'so2',variant:'gold'},cookie);assert.equal(gold.status,402);assert.match(gold.data.message,/more Gems/);
 // Sell one for Gems.
 const [uid,id,flags]=owned[0];
 const sold=await profile('sell-cards',{uids:[uid],currency:'gems'},cookie);assert.equal(sold.status,200);
 assert.equal(sold.data.gems,cardValue(id,flags));assert.ok(sold.data.wallet.now>=later+cardValue(id,flags)-1);
 assert.equal((await profile('sell-cards',{uids:[uid],currency:'gems'},cookie)).status,409);
 // Selling for Tokens pays into the profile, at a much worse rate.
 const rest=(await profile('cards',null,cookie)).data.cards;assert.equal(rest.length,PACK_SIZE-1);
 give(0);const before=(await profile('me',null,cookie)).data.profile.tokens;
 const all=rest.map(c=>c[0]),tokens=tokenValue(rest.reduce((a,c)=>a+cardValue(c[1],c[2]),0)),gems=rest.reduce((a,c)=>a+cardValue(c[1],c[2]),0);
 const swap=await profile('sell-cards',{uids:all,currency:'tokens'},cookie);
 if(tokens<1)assert.equal(swap.status,400);
 else{assert.equal(swap.status,200);assert.equal(swap.data.tokens,tokens);assert.equal(swap.data.profile.tokens,before+tokens);assert.ok(tokens*20<gems);}
 assert.equal((await profile('sell-cards',{uids:['zz'],currency:'gems'},cookie)).status,400);
 assert.equal((await profile('sell-cards',{uids:[uid],currency:'gold'},cookie)).status,400);
});

test('server: buy Gem bundles with Tokens, never for free, never at a profit',async()=>{
 const {DB,profile,cookie,vaultId,give}=await player();
 await profile('cards',null,cookie);
 DB.sql.prepare('UPDATE arcade_card_wallets SET gems=100,updated_at=? WHERE vault_id=?').run(Date.now(),vaultId);
 const [small,mid]=GEM_BUNDLES;
 for(const b of GEM_BUNDLES)assert.ok(b.gems/b.tokens<GEMS_PER_TOKEN,'buying back must cost more than selling pays');
 // Not enough Tokens: nothing changes.
 const poor=await profile('buy-gems',{bundle:small.id},cookie);assert.equal(poor.status,402);assert.match(poor.data.message,/more Tokens/);
 assert.equal(Math.floor((await profile('cards',null,cookie)).data.wallet.now),100);
 assert.equal((await profile('buy-gems',{bundle:'free'},cookie)).status,404);
 give(small.tokens+mid.tokens+5);
 const before=(await profile('me',null,cookie)).data.profile;
 const r=await profile('buy-gems',{bundle:small.id},cookie);assert.equal(r.status,200);
 assert.equal(r.data.gems,small.gems);assert.equal(r.data.profile.tokens,before.tokens-small.tokens);
 assert.ok(Math.abs(r.data.wallet.now-(100+small.gems))<1);
 // Spending Tokens on Gems doesn't lower Tokens earned.
 assert.ok(before.earned>0);assert.equal(r.data.profile.earned,before.earned);
 const r2=await profile('buy-gems',{bundle:mid.id},cookie);assert.equal(r2.status,200);assert.equal(r2.data.profile.tokens,5);
 assert.equal((await profile('buy-gems',{bundle:small.id},cookie)).status,402);
 const cardsDone=(await profile('cards',null,cookie)).data.wallet.now;assert.ok(Math.abs(cardsDone-(100+small.gems+mid.gems))<1);
});

test('server: an account with no username can’t open packs',async()=>{
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},{vault,profile}=client(env);
 const a=await vault('claim',{password:'NoNameYet',payload:await encodeSaveCode([]),confirmed:true});
 assert.equal((await profile('cards',null,a.cookie)).status,404);
 assert.equal((await profile('open-pack',{pack:'so2'},a.cookie)).status,404);
});

test('shop reroll: 750 Tokens, a new shelf just for you, gone at midnight',async()=>{
 const day=shopDay(),base=dailyStock(day),r=rerolledStock(day,'abc123');
 assert.equal(r.themes.length,base.themes.length);assert.equal(r.pfps.length,base.pfps.length);
 for(const id of [...r.themes,...r.pfps])assert.ok(!base.themes.includes(id)&&!base.pfps.includes(id));
 assert.deepEqual(stockFor({day:'2000-01-01',seed:'abc123'}),base);assert.equal(REROLL_PRICE,750);

 const {profile,cookie,give}=await player('rerollpass','Rerolla');
 const poor=await profile('reroll',{},cookie);assert.equal(poor.status,402);assert.match(poor.data.message,/more Tokens/);
 give(800);
 const ok=await profile('reroll',{},cookie);assert.equal(ok.status,200);
 const p=ok.data.profile;assert.equal(p.tokens,50);assert.equal(p.reroll.day,day);
 const shelf=stockFor(p.reroll);assert.ok(shelf.rerolled);
 // Rerolling doesn't count as Tokens earned.
 assert.ok(!p.recent?.some?.(x=>x.kind==='reroll'));
 // You can buy from your rerolled shelf, but not from the old one.
 give(5000);
 const fromNew=SHOP.find(i=>shelf.pfps.includes(i.id)),fromOld=SHOP.find(i=>base.pfps.includes(i.id));
 assert.equal((await profile('buy',{item:fromOld.id},cookie)).status,410);
 assert.equal((await profile('buy',{item:fromNew.id},cookie)).status,200);
 // Another player still sees the normal shelf.
 const other=await player('otherpass','Someone');
 other.give(5000);assert.equal((await other.profile('buy',{item:fromOld.id},other.cookie)).status,200);
});
