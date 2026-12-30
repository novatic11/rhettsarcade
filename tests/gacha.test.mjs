import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile} from '../lib/profiles.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {GEM_CAP} from '../public/cards-model.js';
import {achievementReward} from '../public/rewards-model.js';
import {GACHA_PACKS,PETS,PET,PET_TIERS,FLAGSHIP_ODDS,GUARANTEE,PULL_PRICE,packPets,packsNow,nextPackChange,rollPets,boosted,pullPrice,petPrice,PET_PRICES,fusePool} from '../public/gacha-model.js';
import {petSVG,keysSVG,capsuleSVG} from '../public/pets-art.js';

const origin='https://arcade.example',HOUR=3600000,DAY=24*HOUR;
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
async function player(){
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},headers=cookie=>({'Content-Type':'application/json',origin,cookie});
 const claimed=await handleVault(new Request(origin+'/api/saves/claim',{method:'POST',headers:headers(''),body:JSON.stringify({password:'secretwordgacha',payload:await encodeSaveCode([]),confirmed:true})}),env),cookie=claimed.headers.get('set-cookie').split(';')[0];
 const call=async(action,data)=>{const r=await handleProfile(new Request(origin+'/api/saves/profile/'+action,{method:data?'POST':'GET',headers:headers(cookie),...(data?{body:JSON.stringify(data)}:{})}),env,{achievements:new Set(['first-launch']),quests:new Set(),weekly:new Set()});return {status:r.status,data:await r.json()};};
 const ok=async(...a)=>{const r=await call(...a);assert.ok(r.status<300,a[0]+': '+r.data.message);return r.data;};
 await ok('create',{username:'Puller'});await ok('gems');const vault=DB.sql.prepare('SELECT vault_id FROM arcade_profiles').get().vault_id;
 return {DB,call,ok,vault,gems:v=>DB.sql.prepare('UPDATE arcade_card_wallets SET gems=?,updated_at=?').run(v,Date.now()),
  own:id=>DB.sql.prepare('INSERT INTO arcade_pets VALUES (?,?,1,1)').run(vault,id)};
}

test('every pack has a theme, twelve pets, two flagships and odds that add up',()=>{
 assert.equal(GACHA_PACKS.length,27);assert.deepEqual(FLAGSHIP_ODDS,[.0002,.0001]);
 assert.ok(PET_TIERS.l.odds+PET_TIERS.m.odds+PET_TIERS.g.odds<.005,'Legendary and up should be very hard to get');
 assert.deepEqual(Object.values(PET_TIERS).map(t=>t.boost),[10,20,35,50,75,100,150]);
 for(const p of GACHA_PACKS){
  const pets=packPets(p.id),flags=pets.filter(x=>x.flagship);assert.equal(pets.length,14);assert.deepEqual(flags.map(f=>f.odds),FLAGSHIP_ODDS);assert.ok(pets.every(x=>x.packs.includes(p.id)));
  assert.ok(Math.abs(pets.reduce((a,x)=>a+x.odds,0)-1)<1e-9,p.id);
  assert.ok(new Set(pets.map(x=>x.game)).size>=2,p.name+' should mix games');
  assert.equal(new Set(pets.map(x=>x.name)).size,14,p.name+' has two pets with one name');
 }
 assert.equal(new Set(GACHA_PACKS.map(p=>p.id)).size,27);assert.equal(new Set(PETS.map(p=>p.id)).size,329);assert.equal(PETS.filter(p=>p.flagship).length,36);assert.equal(new Set(PETS.map(p=>p.name+p.game)).size,329);
});
test('three packs at a time, all 27 every nine turns, never two turns running',()=>{
 // Whatever was on sale when the 27 packs arrived stays until the next change.
 assert.deepEqual(packsNow(Date.UTC(2026,11,28,5,59)),['deep-end','blast-off','royal-court']);
 let at=Date.UTC(2026,11,28,6),last=packsNow(at-1);
 for(let i=0;i<1530;i+=9){const seen=[];for(let j=0;j<9;j++){const t=packsNow(at);assert.equal(t.length,3);assert.ok(!t.some(x=>last.includes(x)));last=t;seen.push(...t);assert.equal(new Set(t.flatMap(id=>packPets(id).filter(p=>p.flagship).map(p=>p.id))).size,6);at=nextPackChange(at);}assert.equal(new Set(seen).size,27);}
});
test('packs change at noon and midnight Central Time, daylight saving included',()=>{
 const clock=new Intl.DateTimeFormat('en-GB',{timeZone:'America/Chicago',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 // Two years of changes, which covers four clock changes. Each one lands exactly on 00:00:00 or 12:00:00.
 let at=Date.UTC(2026,11,27,20),want='00:00:00';
 for(let i=0;i<1460;i++){const next=nextPackChange(at);assert.equal(clock.format(next),want);assert.deepEqual(packsNow(next-1),packsNow(at));assert.notDeepEqual(packsNow(next),packsNow(at));assert.ok(next-at<=13*HOUR);at=next;want=want==='00:00:00'?'12:00:00':'00:00:00';}
 // Noon in Oklahoma is 18:00 UTC in winter and 17:00 UTC in summer.
 assert.equal(nextPackChange(Date.UTC(2027,0,10,17)),Date.UTC(2027,0,10,18));assert.equal(nextPackChange(Date.UTC(2027,6,10,16)),Date.UTC(2027,6,10,17));
});
test('pull rates match the listed odds, and the guarantee always lands',()=>{
 let seed=7;const int=n=>{seed=(seed*48271)%2147483647;return Math.floor(seed/2147483647*n);},N=200000,got={};
 for(const id of rollPets('blast-off',N,0,int).pets)got[id]=(got[id]||0)+1;
 for(const p of packPets('blast-off').filter(p=>!p.flagship))assert.ok(Math.abs(got[p.id]/N-p.odds)<.006,p.id);
 // The rarest ones over many more pulls, without the guarantee: each within a quarter of its listed odds.
 const M=2000000,rare={};for(let i=0;i<M/1000;i++)for(const id of rollPets('blast-off',1000,0,int).pets)rare[id]=(rare[id]||0)+1;
 for(const p of packPets('blast-off').filter(p=>['l','m','g'].includes(p.tier)))assert.ok(Math.abs(rare[p.id]/M/p.odds-1)<.25,p.id+' '+rare[p.id]/M);
 // Never rolling a flagship by luck: the guaranteed pull is one, and the count starts again.
 const unlucky=rollPets('blast-off',GUARANTEE+1,0,()=>0);assert.equal(unlucky.pets.findIndex(id=>PET[id].flagship),GUARANTEE-1);assert.equal(unlucky.misses,1);
});
test('pulls cost Gems, land in the inventory and stack duplicates',async()=>{
 const p=await player(),pack=packsNow()[0],start=pullPrice(6)+50;p.gems(start);
 const one=await p.ok('gacha-pull',{pack,count:1});assert.equal(one.pulled.length,1);assert.equal(one.pulled[0][1],true);assert.equal(one.wallet.now,start-PULL_PRICE);assert.equal(one.pets.length,1);
 const five=await p.ok('gacha-pull',{pack,count:5});assert.equal(five.pulled.length,5);assert.equal(five.wallet.now,50);
 assert.equal(five.pets.reduce((a,x)=>a+x[1],0),6);assert.equal(five.pulls,6);assert.ok(five.pulled.every(([id])=>PET[id].packs.includes(pack)));
 // NEW is only shown the first time a pet turns up.
 const firsts=[...one.pulled,...five.pulled].filter(x=>x[1]).map(x=>x[0]);assert.equal(firsts.length,new Set(firsts).size);assert.equal(firsts.length,five.pets.length);
 assert.equal((await p.call('gacha-pull',{pack,count:5})).status,402);assert.deepEqual((await p.ok('gacha')).pets,five.pets);
});
test('only packs on sale, and only 1 or 5 at a time',async()=>{
 const p=await player(),today=packsNow(),gone=GACHA_PACKS.find(x=>!today.includes(x.id)).id;
 assert.equal((await p.call('gacha-pull',{pack:gone,count:1})).status,410);
 for(const count of [0,-1,2,10,100,'1',null])assert.equal((await p.call('gacha-pull',{pack:today[0],count})).status,400);
 for(const pack of ['nope','__proto__','constructor',null])assert.equal((await p.call('gacha-pull',{pack,count:1})).status,404);
 assert.equal((await p.ok('gems')).wallet.now,GEM_CAP);
});
test('two pulls at once can’t spend the same Gems',async()=>{
 const p=await player(),pack=packsNow()[0];p.gems(PULL_PRICE*1.5);
 const both=await Promise.all([p.call('gacha-pull',{pack,count:1}),p.call('gacha-pull',{pack,count:1})]);
 const won=both.filter(r=>r.status===200).length;assert.equal(won,1);const after=await p.ok('gacha');assert.equal(after.pets.reduce((a,x)=>a+x[1],0),1);assert.ok(after.wallet.now>=PULL_PRICE/2&&after.wallet.now<=PULL_PRICE/2+1);
});
test('the flagship guarantee is kept by the server',async()=>{
 const p=await player(),pack=packsNow()[0];await p.ok('gacha-pull',{pack,count:1});
 p.DB.sql.prepare('UPDATE arcade_pet_state SET misses=?').run(GUARANTEE-1);const r=await p.ok('gacha-pull',{pack,count:1});
 assert.ok(PET[r.pulled[0][0]].flagship);assert.equal(r.misses,0);
});
test('one equipped pet, and only one you own, boosts earned Tokens but not XP',async()=>{
 const p=await player(),id='first-launch',base=achievementReward(id);
 assert.equal((await p.call('gacha-equip',{pet:'g-apollo'})).status,403);assert.equal((await p.call('gacha-equip',{pet:'__proto__'})).status,404);
 p.own('g-apollo');p.own('tf-pipit');
 await p.ok('gacha-equip',{pet:'tf-pipit'});const on=await p.ok('gacha-equip',{pet:'g-apollo'});assert.deepEqual(on.profile.pet,{id:'g-apollo',name:'Apollo',boost:150});
 const before=(await p.ok('me')).profile,after=(await p.ok('rewards',{achievements:[id],quests:[],weekly:[]})).profile;
 assert.equal(after.tokens-before.tokens,boosted(base.tokens,150));assert.equal(after.xp-before.xp,base.xp);
 // Selling cards for Tokens is not boosted.
 const {CARDS,cardValue,tokenValue}=await import('../public/cards-model.js'),card=CARDS.find(c=>tokenValue(cardValue(c.id,0))>=1),uid='0'.repeat(17)+'1';p.DB.sql.prepare('INSERT INTO arcade_cards VALUES (?,?,?,?,1)').run(p.vault,uid,card.id,0);
 const sold=await p.ok('sell-cards',{uids:[uid],currency:'tokens'});assert.equal(sold.tokens,tokenValue(cardValue(card.id,0)));
 assert.equal((await p.ok('gacha-equip',{pet:null})).profile.pet,null);
});
test('boost maths rounds up and never drifts',()=>{assert.equal(boosted(10,10),11);assert.equal(boosted(20,35),27);assert.equal(boosted(20,150),50);assert.equal(boosted(7,0),7);assert.equal(boosted(7),7);assert.equal(boosted(100,20),120);});
test('every pet, key and capsule draws cleanly, and each flagship has moving parts',()=>{
 for(const p of PETS){const s=petSVG(p.id);assert.ok(s.startsWith('<svg')&&s.endsWith('</svg>'),p.id);assert.ok(!/NaN|undefined/.test(s),p.id);if(p.flagship)assert.ok((s.match(/class="pa /g)||[]).length>=6,p.id+' needs an idle animation');}
 for(const s of [keysSVG(),capsuleSVG('top',['#ff0000','#00ff00']),capsuleSVG('bottom',['#ff0000','#00ff00'])])assert.ok(!/NaN|undefined/.test(s));
 // Every animation the art asks for exists in the stylesheet.
 const css=fs.readFileSync(new URL('../public/gacha.css',import.meta.url),'utf8');for(const p of PETS.filter(p=>p.flagship))for(const [,m]of petSVG(p.id).matchAll(/class="pa pa-(\w+)/g))assert.ok(css.includes('.pa-'+m+'{'),p.id+' uses pa-'+m);
});

test('only Legendary and rarer pets get a cutscene, and rarer means longer',async()=>{
 const {sceneLength}=await import('../public/gacha-scenes.js');const {PET}=await import('../public/gacha-model.js');
 const of=want=>new Set(Object.values(PET).filter(want).map(p=>sceneLength(p.id)));
 assert.deepEqual([...of(p=>['c','u','r','e'].includes(p.tier))],[0]);
 const order=[of(p=>p.tier==='l'),of(p=>p.tier==='m'),of(p=>p.tier==='g'&&p.odds>FLAGSHIP_ODDS[1]),of(p=>p.tier==='g'&&p.odds<=FLAGSHIP_ODDS[1])].map(s=>{assert.equal(s.size,1);return [...s][0];});
 assert.ok(order.every((v,i)=>v>(order[i-1]??0)),order.join(' '));
});

test('pets sell for Gems or Tokens, and the equipped bonus leaves with the last copy',async()=>{
 const p=await player();p.own('g-apollo');p.own('tf-pipit');p.DB.sql.prepare("UPDATE arcade_pets SET copies=4 WHERE pet_id='tf-pipit'").run();p.gems(2000);await p.ok('gacha-equip',{pet:'g-apollo'});
 const before=(await p.ok('me')).profile.tokens,g=await p.ok('gacha-sell',{pets:[['tf-pipit',3]],currency:'gems'});
 assert.equal(g.gems,3*petPrice('tf-pipit','gems'));assert.equal(g.wallet.now,2000+g.gems);assert.equal(g.pets.find(x=>x[0]==='tf-pipit')[1],1);assert.equal(g.equipped,'g-apollo');
 // The 150% boost never applies to a sale.
 const t=await p.ok('gacha-sell',{pets:[['g-apollo',1],['tf-pipit',1]],currency:'tokens'});
 assert.equal(t.tokens,petPrice('g-apollo','tokens')+petPrice('tf-pipit','tokens'));assert.equal(t.profile.tokens-before,t.tokens);assert.equal(t.profile.pet,null);assert.equal(t.equipped,null);assert.deepEqual(t.pets,[]);
 p.own('g-apollo');assert.equal((await p.ok('gacha')).equipped,null);
});
test('nothing is sold twice, and bad sales change nothing',async()=>{
 const p=await player();p.own('tf-pipit');p.own('g-apollo');p.gems(1500);
 for(const pets of [[],null,'tf-pipit',[['nope',1]],[['__proto__',1]],[['tf-pipit',0]],[['tf-pipit',-1]],[['tf-pipit',1.5]],[['tf-pipit','1']],[['tf-pipit',1],['tf-pipit',1]]])assert.equal((await p.call('gacha-sell',{pets,currency:'gems'})).status,400,JSON.stringify(pets));
 assert.equal((await p.call('gacha-sell',{pets:[['tf-pipit',1]],currency:'xp'})).status,400);
 assert.equal((await p.call('gacha-sell',{pets:[['g-apollo',1],['tf-pipit',2]],currency:'gems'})).status,409);
 let now=await p.ok('gacha');assert.equal(now.pets.length,2);assert.equal(now.wallet.now,1500);
 const both=await Promise.all([1,2].map(()=>p.call('gacha-sell',{pets:[['tf-pipit',1]],currency:'gems'})));assert.deepEqual(both.map(r=>r.status).sort(),[200,409]);
 now=await p.ok('gacha');assert.equal(now.wallet.now,1500+petPrice('tf-pipit','gems'));assert.equal(now.pets.length,1);
});
test('pulling and reselling always loses, even with the guarantee',()=>{
 // The most often a flagship can turn up on average, guarantee included.
 const miss=1-PET_TIERS.g.odds,rate=PET_TIERS.g.odds/(1-miss**GUARANTEE);let gems=0,tokens=0;
 for(const [t,[g,k]]of Object.entries(PET_PRICES)){const o=t==='g'?rate:PET_TIERS[t].odds;gems+=o*g;tokens+=o*k;}
 // Ten Gems cost one Token.
 assert.ok(gems<PULL_PRICE*.7,'Gems '+gems);assert.ok(tokens*10<PULL_PRICE*.5,'Tokens '+tokens);
});

test('a full wallet of free Gems pays for exactly one Draw 5',async()=>{
 const p=await player();assert.equal(GEM_CAP,pullPrice(5));
 const r=await p.ok('gacha-pull',{pack:packsNow()[0],count:5});assert.equal(r.pulled.length,5);assert.equal(r.wallet.now,0);
});

test('five spare pets fuse into one of the next rarity, and one of each always stays',async()=>{
 const p=await player(),copies=(id,n)=>p.DB.sql.prepare('INSERT INTO arcade_pets VALUES (?,?,?,1) ON CONFLICT DO UPDATE SET copies=excluded.copies').run(p.vault,id,n),of=t=>PETS.filter(x=>x.tier===t).map(x=>x.id);
 for(const [from,to]of [['c','u'],['u','r'],['r','e']]){
  const [a,b]=of(from);p.DB.sql.prepare('DELETE FROM arcade_pets').run();copies(a,4);copies(b,3);
  const r=await p.ok('gacha-fuse',{pets:[[a,3],[b,2]]});assert.equal(PET[r.fused[0]].tier,to);assert.equal(r.fused[1],true);
  assert.deepEqual(Object.fromEntries(r.pets.map(x=>x.slice(0,2))),{[a]:1,[b]:1,[r.fused[0]]:1});assert.deepEqual(fusePool(from).map(x=>x.tier).filter(t=>t!==to),[]);
 }
 // Selling five always pays more than selling what they make, so fusing can't be farmed.
 for(const [f,t]of [['c','u'],['u','r'],['r','e']])for(const i of [0,1])assert.ok(PET_PRICES[f][i]*5>PET_PRICES[t][i]);
});
test('bad fusions change nothing',async()=>{
 const p=await player(),c=PETS.filter(x=>x.tier==='c').map(x=>x.id),u=PETS.find(x=>x.tier==='u').id,e=PETS.find(x=>x.tier==='e').id;
 for(const id of [c[0],c[1],u,e])p.DB.sql.prepare('INSERT INTO arcade_pets VALUES (?,?,6,1)').run(p.vault,id);p.DB.sql.prepare('UPDATE arcade_pets SET copies=5 WHERE pet_id=?').run(c[1]);
 for(const pets of [null,[],[[c[0],4]],[[c[0],6]],[[c[0],4],[u,1]],[[e,5]],[[c[0],2],[c[0],3]],[['__proto__',5]],[[c[0],5.5]],[[c[0],-1],[c[1],6]]])assert.equal((await p.call('gacha-fuse',{pets})).status,400,JSON.stringify(pets));
 assert.equal((await p.call('gacha-fuse',{pets:[[c[1],5]]})).status,409);
 const both=await Promise.all([1,2].map(()=>p.call('gacha-fuse',{pets:[[c[0],5]]})));assert.deepEqual(both.map(r=>r.status).sort(),[200,409]);
 assert.equal((await p.ok('gacha')).pets.reduce((a,x)=>a+x[1],0),23-5+1);
});
