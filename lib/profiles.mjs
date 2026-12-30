// Arcade profiles: a public username on top of a save password (vault), plus XP, Tokens and Shop items.
// The save session cookie (Path=/api/saves) proves which vault a request belongs to, so these
// endpoints live under /api/saves/profile/*. Totals are recomputed from the reward and item
// ledgers inside each write batch, so retries and parallel tabs can never double-count.
import {achievementList} from '../public/achievements.js';
import {questsFor,questDay,weekKey,weeklyIds} from '../public/quests-model.js';
import {achievementReward,QUEST_REWARD,DAILY_BONUS,QUESTS_PER_DAY_REWARDED,WEEKLY_REWARD,WEEKLY_PER_WEEK_REWARDED,rewardId,shopItem,inStockFor,shopDay,REROLL_PRICE,usernameProblem,usernameKey,PFPS,PFP_RENAMED,currentPfp,ownedItems,levelInfo,SHOP} from '../public/rewards-model.js';
import {play,playProblem,playCost,PRIZES,PRIZE_FALLBACK} from '../public/casino-model.js';
import {fail,reply,body,limit,keyed,sessionVault} from './save-vault.mjs';
import {handleCards,CARD_SCHEMA} from './cards.mjs';
import {handleGacha,equippedPet,boosted,GACHA_SCHEMA} from './gacha.mjs';
import {handleClash,CLASH_SCHEMA} from './clash.mjs';
import {ownerKey} from './admin-auth.mjs';
import {OWNER_USERNAME} from './arcade-owner.mjs';

const SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_profiles(vault_id TEXT PRIMARY KEY NOT NULL,username TEXT NOT NULL,username_key TEXT NOT NULL UNIQUE,avatar TEXT NOT NULL DEFAULT 'default',presence_key TEXT NOT NULL UNIQUE,xp INTEGER NOT NULL DEFAULT 0,tokens INTEGER NOT NULL DEFAULT 0,created_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS arcade_profile_rewards(vault_id TEXT NOT NULL,reward_id TEXT NOT NULL,kind TEXT NOT NULL,day TEXT,xp INTEGER NOT NULL,tokens INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,reward_id))`,
 `CREATE INDEX IF NOT EXISTS arcade_profile_rewards_day ON arcade_profile_rewards(vault_id,kind,day)`,
 `CREATE TABLE IF NOT EXISTS arcade_profile_items(vault_id TEXT NOT NULL,item_id TEXT NOT NULL,price INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,item_id))`,
 `CREATE TABLE IF NOT EXISTS arcade_presence_profiles(session_id TEXT PRIMARY KEY NOT NULL,vault_id TEXT NOT NULL)`,
 ...CARD_SCHEMA,
 ...GACHA_SCHEMA,
 ...CLASH_SCHEMA
];
const ready=new WeakSet();
export async function ensureProfiles(db){
 if(ready.has(db))return;
 await db.batch(SCHEMA.map(sql=>db.prepare(sql)));
 ready.add(db);
}

export function profileCatalogs(main,archives,playtest){
 const emptyStorage={length:0,key:()=>null,getItem:()=>null};
 const catalog=[...main.map(g=>({...g,archived:false})),...archives.map(g=>({...g,archived:true})),...playtest.filter(g=>g.status!=='coming-soon').map(g=>({...g,archived:false}))];
 const achievements=new Set(achievementList(emptyStorage,{games:{},unlocked:{}},catalog,[]).map(a=>a.id));
 const quests=new Set([...main,...playtest].flatMap(game=>questsFor(game).map(q=>q.id)));
 const weekly=new Set(weeklyIds([...main,...playtest.filter(g=>g.status!=='coming-soon')]));
 return {achievements,quests,weekly};
}

const TOTALS=`UPDATE arcade_profiles SET
 xp=(SELECT COALESCE(SUM(xp),0) FROM arcade_profile_rewards WHERE vault_id=?1),
 tokens=(SELECT COALESCE(SUM(tokens),0) FROM arcade_profile_rewards WHERE vault_id=?1)-(SELECT COALESCE(SUM(price),0) FROM arcade_profile_items WHERE vault_id=?1)
 WHERE vault_id=?1`;
const randomKey=()=>[...crypto.getRandomValues(new Uint8Array(16))].map(n=>n.toString(16).padStart(2,'0')).join('');
/** A uniform whole number from 0 to n-1, from the platform's cryptographic random source (no modulo bias). */
export function secureInt(n){const limit=Math.floor(4294967296/n)*n,buf=new Uint32Array(1);for(;;){crypto.getRandomValues(buf);if(buf[0]<limit)return buf[0]%n;}}
const isDay=v=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v);

/** Days in a row (ending today or yesterday, Central Time) on which every daily quest was finished. */
export function questStreak(days,now=Date.now()){
 const have=new Set(days.filter(isDay));let day=questDay(now);
 if(!have.has(day))day=questDay(now-86400000);
 let streak=0;while(have.has(day)){streak++;const [y,m,d]=day.split('-').map(Number);day=new Date(Date.UTC(y,m-1,d-1)).toISOString().slice(0,10);}
 return streak;
}
async function snapshot(db,vaultId,now=Date.now()){
 const profile=await db.prepare('SELECT username,avatar,presence_key,xp,tokens,created_at FROM arcade_profiles WHERE vault_id=?').bind(vaultId).first();
 if(!profile)return null;
 const recentDays=[questDay(now),questDay(now-86400000),weekKey(now),weekKey(now-7*86400000)];
 const [rewards,items,totals,recent,bonusDays,reroll]=await db.batch([
  db.prepare(`SELECT reward_id FROM arcade_profile_rewards WHERE vault_id=? AND (kind='achievement' OR day IN (?,?,?,?))`).bind(vaultId,...recentDays),
  db.prepare('SELECT item_id FROM arcade_profile_items WHERE vault_id=? ORDER BY created_at').bind(vaultId),
  db.prepare(`SELECT COALESCE(SUM(CASE WHEN kind NOT IN ('casino','reroll','gems') THEN tokens END),0) AS earned,SUM(kind='casino') AS casino_plays,COALESCE(SUM(CASE WHEN kind='casino' THEN tokens END),0) AS casino_net,SUM(kind='quest') AS quests,SUM(kind='achievement') AS achievements,SUM(kind='bonus') AS bonuses,SUM(kind='weekly') AS weeklies FROM arcade_profile_rewards WHERE vault_id=?`).bind(vaultId),
  db.prepare(`SELECT reward_id,xp,tokens,created_at FROM arcade_profile_rewards WHERE vault_id=? AND kind NOT IN ('casino','reroll','cards','pets','gems') ORDER BY created_at DESC,reward_id LIMIT 8`).bind(vaultId),
  db.prepare(`SELECT day FROM arcade_profile_rewards WHERE vault_id=? AND kind='bonus' ORDER BY day DESC LIMIT 400`).bind(vaultId),
  db.prepare(`SELECT reward_id FROM arcade_profile_rewards WHERE vault_id=? AND kind='reroll' AND day=? ORDER BY created_at DESC,rowid DESC LIMIT 1`).bind(vaultId,shopDay(now))
 ]);
 const pet=await equippedPet(db,vaultId);
 const rerollId=reroll.results?.[0]?.reward_id;
 const t=totals.results?.[0]||{};
 return {
  username:profile.username,avatar:currentPfp(profile.avatar),presenceKey:profile.presence_key,
  xp:profile.xp,tokens:profile.tokens,createdAt:profile.created_at,level:levelInfo(profile.xp).level,
  earned:t.earned||0,quests:t.quests||0,achievements:t.achievements||0,bonuses:t.bonuses||0,weeklies:t.weeklies||0,
  casino:{plays:t.casino_plays||0,net:t.casino_net||0},streak:questStreak((bonusDays.results||[]).map(r=>r.day),now),
  rewards:(rewards.results||[]).map(r=>r.reward_id),items:ownedItems((items.results||[]).map(r=>r.item_id)),
  recent:(recent.results||[]).map(r=>({id:r.reward_id,xp:r.xp,tokens:r.tokens,at:r.created_at})),
  // The equipped Gacha pet: {id,name,boost}. Its boost is added to quest and achievement Tokens.
  pet,
  // Today's personal Shop reroll, if this profile bought one.
  reroll:rerollId?{day:rerollId.split(':')[1],seed:rerollId.split(':')[2]}:null
 };
}

// A username must never reveal the save password, which is the only key to the account.
async function matchesPassword(name,vault,pepper){
 const letters=name.replace(/[^A-Za-z]/g,'');
 const forms=new Set([name,letters,name.toLowerCase(),name.toUpperCase(),letters.toLowerCase(),letters.toUpperCase(),letters.charAt(0).toUpperCase()+letters.slice(1).toLowerCase()]);
 for(const form of forms)if(/^[A-Za-z]{2,64}$/.test(form)&&await keyed('password:'+form,pepper)===vault.password_key)return true;
 return false;
}
async function checkName(db,vault,name,pepper){
 const problem=usernameProblem(name);if(problem)fail(400,problem);
 if(await matchesPassword(name,vault,pepper))fail(400,'That’s your save password! Pick a different username so nobody can load your saves.');
 const taken=await db.prepare('SELECT vault_id FROM arcade_profiles WHERE username_key=?').bind(usernameKey(name)).first();
 return !taken||taken.vault_id===vault.id;
}

export async function handleProfile(request,env,catalogs,{int=secureInt}={}){
 try{
  const url=new URL(request.url),action=url.pathname.split('/').pop(),db=env.DB;
  if(!db||!env.SAVE_VAULT_PEPPER)fail(503,'Profiles are temporarily unavailable. Your progress is safe.');
  if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))fail(403,'Open your profile from the arcade itself.');
  await ensureProfiles(db);
  const vault=await sessionVault(request,db),now=Date.now();
  if(request.method==='GET'&&action==='me')return reply({profile:await snapshot(db,vault.id,now)});
  // Rhett's own profile opens the Admin tab, Playtest and the Roadmap editor without passwords.
  if(request.method==='GET'&&action==='owner'){
   const row=await db.prepare('SELECT username_key FROM arcade_profiles WHERE vault_id=?').bind(vault.id).first();
   if(row?.username_key!==OWNER_USERNAME)fail(403,'Only the arcade owner’s profile has owner access.');
   return reply(await ownerKey(env,now));
  }
  const cardTools={int,limit,totals:()=>db.prepare(TOTALS).bind(vault.id),snapshot:()=>snapshot(db,vault.id,now),randomKey};
  if(request.method==='GET'&&['cards','gems','gacha','clash'].includes(action)){
   if(!await db.prepare('SELECT 1 AS found FROM arcade_profiles WHERE vault_id=?').bind(vault.id).first())fail(404,'Choose a username first.');
   return reply(await (action==='cards'?handleCards:action==='clash'?handleClash:handleGacha)(action,db,vault.id,{},now,cardTools));
  }
  if(request.method!=='POST')fail(405,'Unsupported request.');
  // A finished Card Clash battle sends every move in it.
  const data=await body(request,action==='clash-finish'?65536:16384);
  if(action==='check-name'){
   await limit(db,'name:'+vault.id,120,15*60*1000);
   return reply({available:await checkName(db,vault,data.username,env.SAVE_VAULT_PEPPER)});
  }
  if(action==='create'){
   await limit(db,'name:'+vault.id,120,15*60*1000);
   if(!await checkName(db,vault,data.username,env.SAVE_VAULT_PEPPER))fail(409,'That username is taken. Try another one.');
   const row=await db.prepare('INSERT INTO arcade_profiles (vault_id,username,username_key,presence_key,created_at) VALUES (?,?,?,?,?) ON CONFLICT DO NOTHING RETURNING vault_id').bind(vault.id,data.username,usernameKey(data.username),randomKey(),now).first();
   if(!row){
    if(await db.prepare('SELECT 1 AS found FROM arcade_profiles WHERE vault_id=?').bind(vault.id).first())fail(409,'This password already has a username.');
    fail(409,'That username is taken. Try another one.');
   }
   return reply({profile:await snapshot(db,vault.id,now)},201);
  }
  const profile=await db.prepare('SELECT avatar FROM arcade_profiles WHERE vault_id=?').bind(vault.id).first();
  if(!profile)fail(404,'Choose a username first.');
  if(action==='rewards'){
   await limit(db,'rewards:'+vault.id,60,60*1000);
   const achievements=[...new Set(Array.isArray(data.achievements)?data.achievements.slice(0,200):[])].filter(id=>typeof id==='string'&&catalogs.achievements.has(id));
   const days=new Set([questDay(now),questDay(now-86400000)]);
   const quests=(Array.isArray(data.quests)?data.quests.slice(0,12):[]).filter(q=>q&&isDay(q.day)&&days.has(q.day)&&typeof q.id==='string'&&catalogs.quests.has(q.id));
   const weeks=new Set([weekKey(now),weekKey(now-7*86400000)]);
   const weekly=(Array.isArray(data.weekly)?data.weekly.slice(0,6):[]).filter(q=>q&&isDay(q.week)&&weeks.has(q.week)&&typeof q.id==='string'&&catalogs.weekly.has(q.id));
   // The equipped pet adds its percentage to every Token reward (never to XP, the Casino or card sales).
   const pet=await equippedPet(db,vault.id),pay=tokens=>boosted(tokens,pet?.boost);
   const rows=achievements.map(id=>{const r=achievementReward(id);return [rewardId.achievement(id),r.xp,pay(r.tokens)];});
   const statements=[];
   if(rows.length)statements.push(db.prepare(`INSERT OR IGNORE INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at)
    SELECT ?,json_extract(value,'$[0]'),'achievement',NULL,json_extract(value,'$[1]'),json_extract(value,'$[2]'),? FROM json_each(?) RETURNING reward_id,xp,tokens`).bind(vault.id,now,JSON.stringify(rows)));
   for(const q of quests)statements.push(db.prepare(`INSERT OR IGNORE INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at)
    SELECT ?1,?2,'quest',?3,?4,?5,?6 WHERE (SELECT COUNT(*) FROM arcade_profile_rewards WHERE vault_id=?1 AND kind='quest' AND day=?3)<?7 RETURNING reward_id,xp,tokens`).bind(vault.id,rewardId.quest(q.day,q.id),q.day,QUEST_REWARD.xp,pay(QUEST_REWARD.tokens),now,QUESTS_PER_DAY_REWARDED));
   for(const day of new Set(quests.map(q=>q.day)))statements.push(db.prepare(`INSERT OR IGNORE INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at)
    SELECT ?1,?2,'bonus',?3,?4,?5,?6 WHERE (SELECT COUNT(*) FROM arcade_profile_rewards WHERE vault_id=?1 AND kind='quest' AND day=?3)>=?7 RETURNING reward_id,xp,tokens`).bind(vault.id,rewardId.bonus(day),day,DAILY_BONUS.xp,pay(DAILY_BONUS.tokens),now,QUESTS_PER_DAY_REWARDED));
   for(const q of weekly)statements.push(db.prepare(`INSERT OR IGNORE INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at)
    SELECT ?1,?2,'weekly',?3,?4,?5,?6 WHERE (SELECT COUNT(*) FROM arcade_profile_rewards WHERE vault_id=?1 AND kind='weekly' AND day=?3)<?7 RETURNING reward_id,xp,tokens`).bind(vault.id,rewardId.weekly(q.week,q.id),q.week,WEEKLY_REWARD.xp,pay(WEEKLY_REWARD.tokens),now,WEEKLY_PER_WEEK_REWARDED));
   let granted=[];
   if(statements.length){
    const results=await db.batch([...statements,db.prepare(TOTALS).bind(vault.id)]);
    granted=results.slice(0,-1).flatMap(r=>r.results||[]).map(r=>({id:r.reward_id,xp:r.xp,tokens:r.tokens}));
   }
   return reply({granted,profile:await snapshot(db,vault.id,now)});
  }
  if(action==='open-pack'||action==='sell-cards'||action==='buy-gems'||action==='wish')return reply(await handleCards(action,db,vault.id,data,now,cardTools));
  if(action==='gacha-pull'||action==='gacha-equip'||action==='gacha-sell'||action==='gacha-fuse')return reply(await handleGacha(action,db,vault.id,data,now,cardTools));
  if(['clash-save','clash-delete','clash-start','clash-finish'].includes(action))return reply(await handleClash(action,db,vault.id,data,now,cardTools));
  if(action==='reroll'){
   await limit(db,'buy:'+vault.id,30,60*1000);
   const day=shopDay(now),id='r:'+day+':'+randomKey().slice(0,12);
   const [done]=await db.batch([
    db.prepare(`INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) SELECT vault_id,?2,'reroll',?3,0,-?4,?5 FROM arcade_profiles WHERE vault_id=?1 AND tokens>=?4 RETURNING reward_id`).bind(vault.id,id,day,REROLL_PRICE,now),
    db.prepare(TOTALS).bind(vault.id)
   ]);
   const result=await snapshot(db,vault.id,now);
   if(!done.results?.length)fail(402,'You need '+(REROLL_PRICE-result.tokens).toLocaleString('en-US')+' more Tokens to reroll the Shop.');
   return reply({profile:result});
  }
  if(action==='buy'){
   await limit(db,'buy:'+vault.id,30,60*1000);
   const item=shopItem(data.item);if(!item)fail(404,'That item isn’t in the Shop.');
   const rerolled=await db.prepare(`SELECT reward_id FROM arcade_profile_rewards WHERE vault_id=? AND kind='reroll' AND day=? ORDER BY created_at DESC,rowid DESC LIMIT 1`).bind(vault.id,shopDay(now)).first();
   if(!inStockFor(item.id,rerolled?{day:rerolled.reward_id.split(':')[1],seed:rerolled.reward_id.split(':')[2]}:null,now))fail(410,item.name+' isn’t in stock today. The Shop restocks at midnight Central Time.');
   // A retired copy of this picture already counts as owning it.
   const retired=item.kind==='pfp'?Object.keys(PFP_RENAMED).filter(id=>PFP_RENAMED[id]===item.pfp).map(id=>'pfp:'+id):[];
   if(retired.length&&await db.prepare(`SELECT 1 AS owned FROM arcade_profile_items WHERE vault_id=? AND item_id IN (${retired.map(()=>'?').join(',')})`).bind(vault.id,...retired).first())fail(409,'You already own '+item.name+'.');
   const [bought]=await db.batch([
    db.prepare(`INSERT INTO arcade_profile_items (vault_id,item_id,price,created_at) SELECT vault_id,?2,?3,?4 FROM arcade_profiles WHERE vault_id=?1 AND tokens>=?3 ON CONFLICT DO NOTHING RETURNING item_id`).bind(vault.id,item.id,item.price,now),
    db.prepare(TOTALS).bind(vault.id)
   ]);
   const result=await snapshot(db,vault.id,now);
   if(!bought.results?.length){
    if(result.items.includes(item.id))fail(409,'You already own '+item.name+'.');
    fail(402,'You need '+(item.price-result.tokens).toLocaleString('en-US')+' more Tokens for '+item.name+'.');
   }
   return reply({profile:result,bought:item.id});
  }
  if(action==='casino'){
   await limit(db,'casino:'+vault.id,90,60*1000);
   const game=data.game,input={bet:data.bet,choice:data.choice,target:data.target},problem=playProblem(game,input);
   if(problem)fail(400,problem);
   const cost=playCost(game,input),before=await snapshot(db,vault.id,now);
   if(before.tokens<cost)fail(402,'You need '+(cost-before.tokens).toLocaleString('en-US')+' more Tokens to play.');
   // The result is rolled here, on the server. Prizes come from items the player doesn't own yet.
   const round=play(game,input,int);let items=[],bonus=0;
   if(round.prize){
    const prize=PRIZES[round.prize],pool=SHOP.filter(i=>i.kind===prize.kind&&!before.items.includes(i.id)).map(i=>i.id);
    while(pool.length&&items.length<prize.count)items.push(pool.splice(int(pool.length),1)[0]);
    bonus=(prize.count-items.length)*PRIZE_FALLBACK[prize.kind];
   }
   const payout=round.payout+bonus,net=payout-cost,id='c:'+game+':'+now+':'+randomKey();
   const [played]=await db.batch([
    db.prepare(`INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) SELECT ?1,?2,'casino',NULL,0,?3,?4 FROM arcade_profiles WHERE vault_id=?1 AND tokens>=?5 RETURNING reward_id`).bind(vault.id,id,net,now,cost),
    ...items.map(item=>db.prepare(`INSERT INTO arcade_profile_items (vault_id,item_id,price,created_at) SELECT ?1,?2,0,?3 WHERE EXISTS (SELECT 1 FROM arcade_profile_rewards WHERE vault_id=?1 AND reward_id=?4) ON CONFLICT DO NOTHING`).bind(vault.id,item,now,id)),
    db.prepare(TOTALS).bind(vault.id)
   ]);
   const profile=await snapshot(db,vault.id,now);
   if(!played.results?.length)fail(402,'You need more Tokens to play.');
   return reply({result:{game,cost,payout,net,prize:round.prize?{type:round.prize,items,bonus}:null,detail:round.detail},profile});
  }
  if(action==='avatar'){
   const avatar=data.avatar==='default'?'default':currentPfp(data.avatar);
   if(avatar!=='default'){
    if(!PFPS.includes(avatar))fail(400,'Choose a profile picture.');
    const ids=['pfp:'+avatar,...Object.keys(PFP_RENAMED).filter(id=>PFP_RENAMED[id]===avatar).map(id=>'pfp:'+id)];
    const owned=await db.prepare(`SELECT 1 AS owned FROM arcade_profile_items WHERE vault_id=? AND item_id IN (${ids.map(()=>'?').join(',')})`).bind(vault.id,...ids).first();
    if(!owned)fail(403,'Buy that profile picture in the Shop first.');
   }
   await db.prepare('UPDATE arcade_profiles SET avatar=? WHERE vault_id=?').bind(avatar,vault.id).run();
   return reply({profile:await snapshot(db,vault.id,now)});
  }
  fail(404,'Unknown profile action.');
 }catch(e){return reply({message:e.status?e.message:'Profiles are temporarily unavailable. Your progress is safe.'},e.status||503);}
}
