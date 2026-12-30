// Gacha on the server: pulls, each profile's pets and the one they have equipped.
// Pulls are rolled here and paid for with Gems from the Trading Cards wallet.
import {GACHA_PACK,PET,PULL_COUNTS,petPrice,pullPrice,packsNow,rollPets,boosted,FUSE_COUNT,FUSE_INTO,fusePool} from '../public/gacha-model.js';
import {wallet,CUR} from './cards.mjs';
import {fail} from './save-vault.mjs';

export const GACHA_SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_pets(vault_id TEXT NOT NULL,pet_id TEXT NOT NULL,copies INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,pet_id))`,
 `CREATE TABLE IF NOT EXISTS arcade_pet_state(vault_id TEXT PRIMARY KEY NOT NULL,equipped TEXT,misses INTEGER NOT NULL DEFAULT 0,pulls INTEGER NOT NULL DEFAULT 0)`
];
/** The pet a profile has equipped, or null. */
export async function equippedPet(db,vaultId){
 const row=await db.prepare('SELECT s.equipped FROM arcade_pet_state s JOIN arcade_pets p ON p.vault_id=s.vault_id AND p.pet_id=s.equipped WHERE s.vault_id=?').bind(vaultId).first();
 const pet=row&&PET[row.equipped];return pet?{id:pet.id,name:pet.name,boost:pet.boost}:null;
}
export {boosted};

async function inventory(db,vaultId,now){
 const [pets,state]=await db.batch([
  db.prepare('SELECT pet_id,copies,created_at FROM arcade_pets WHERE vault_id=? ORDER BY created_at,pet_id').bind(vaultId),
  db.prepare('SELECT equipped,misses,pulls FROM arcade_pet_state WHERE vault_id=?').bind(vaultId)
 ]),s=state.results?.[0]||{};
 const list=(pets.results||[]).filter(r=>PET[r.pet_id]).map(r=>[r.pet_id,r.copies,r.created_at]);
 return {pets:list,equipped:list.some(p=>p[0]===s.equipped)?s.equipped:null,misses:s.misses||0,pulls:s.pulls||0,packs:packsNow(now)};
}

/** Handles gems, gacha, gacha-pull, gacha-equip, gacha-sell and gacha-fuse for a vault that already has a profile. */
export async function handleGacha(action,db,vaultId,data,now,{int,limit,totals,snapshot,randomKey}){
 if(action==='gems')return {wallet:await wallet(db,vaultId,now),serverNow:now};
 if(action==='gacha')return {...await inventory(db,vaultId,now),wallet:await wallet(db,vaultId,now),serverNow:now};
 if(action==='gacha-pull'){
  await limit(db,'gacha:'+vaultId,40,60*1000);
  const pack=Object.hasOwn(GACHA_PACK,data.pack)?GACHA_PACK[data.pack]:null,count=data.count;
  if(!pack)fail(404,'That pack isn’t in the Gacha.');
  if(!PULL_COUNTS.includes(count))fail(400,'Pull 1 or 5 at a time. Refresh the page if you see a different number.');
  if(!packsNow(now).includes(pack.id))fail(410,pack.name+' isn’t on sale right now. Packs change at noon and midnight Central Time.');
  const price=pullPrice(count),before=await wallet(db,vaultId,now);
  if(before.now<price)fail(402,'You need '+(price-before.now).toLocaleString('en-US')+' more Gems.');
  await db.prepare('INSERT OR IGNORE INTO arcade_pet_state (vault_id) VALUES (?)').bind(vaultId).run();
  const state=await db.prepare('SELECT misses,pulls FROM arcade_pet_state WHERE vault_id=?').bind(vaultId).first();
  const owned=new Set(((await db.prepare('SELECT pet_id FROM arcade_pets WHERE vault_id=?').bind(vaultId).all()).results||[]).map(r=>r.pet_id));
  const rolled=rollPets(pack.id,count,state.misses,int),copies={};for(const id of rolled.pets)copies[id]=(copies[id]||0)+1;
  // The event row pays. It is only written if the Gems are there and no other pull has finished since
  // the guarantee was read; everything after it depends on that row.
  const event='p:'+now+':'+randomKey(),paid='EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)';
  const [done]=await db.batch([
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?2,'pull',-?4,0,?5,?3 FROM arcade_card_wallets WHERE vault_id=?1 AND ${CUR}>=?4 AND (SELECT pulls FROM arcade_pet_state WHERE vault_id=?1)=?6 RETURNING event_id`).bind(vaultId,event,now,price,pack.id+':'+rolled.pets.join(','),state.pulls),
   db.prepare(`UPDATE arcade_card_wallets SET gems=${CUR}-?4,updated_at=?3 WHERE vault_id=?1 AND ${paid}`).bind(vaultId,event,now,price),
   db.prepare(`INSERT INTO arcade_pets (vault_id,pet_id,copies,created_at) SELECT ?1,key,value,?3 FROM json_each(?4) WHERE ${paid} ON CONFLICT(vault_id,pet_id) DO UPDATE SET copies=copies+excluded.copies`).bind(vaultId,event,now,JSON.stringify(copies)),
   db.prepare(`UPDATE arcade_pet_state SET misses=?3,pulls=pulls+?4 WHERE vault_id=?1 AND ${paid}`).bind(vaultId,event,rolled.misses,count)
  ]);
  if(!done.results?.length)fail(409,'Another pull got there first. No Gems were spent. Try again.');
  const pulled=rolled.pets.map(id=>{const fresh=!owned.has(id);owned.add(id);return [id,fresh];});
  return {pulled,price,...await inventory(db,vaultId,now),wallet:await wallet(db,vaultId,now),serverNow:now};
 }
 if(action==='gacha-equip'){
  await limit(db,'gacha:'+vaultId,40,60*1000);
  const id=data.pet===null?null:data.pet;
  if(id!==null){
   if(typeof id!=='string'||!Object.hasOwn(PET,id))fail(404,'That pet doesn’t exist.');
   if(!await db.prepare('SELECT 1 AS owned FROM arcade_pets WHERE vault_id=? AND pet_id=?').bind(vaultId,id).first())fail(403,'You don’t have '+PET[id].name+' yet.');
  }
  await db.prepare('INSERT INTO arcade_pet_state (vault_id,equipped) VALUES (?,?) ON CONFLICT(vault_id) DO UPDATE SET equipped=excluded.equipped').bind(vaultId,id).run();
  return {equipped:id,profile:await snapshot(),serverNow:now};
 }
 if(action==='gacha-sell'){
  await limit(db,'gacha:'+vaultId,40,60*1000);
  const currency=data.currency==='tokens'?'tokens':data.currency==='gems'?'gems':null;if(!currency)fail(400,'Sell for Gems or Tokens.');
  const want=Array.isArray(data.pets)?data.pets:[],sell={};if(!want.length)fail(400,'Pick at least one pet to sell.');if(want.length>Object.keys(PET).length)fail(400,'That’s too many pets at once.');
  for(const row of want){
   const [id,count]=Array.isArray(row)?row:[];if(typeof id!=='string'||!Object.hasOwn(PET,id)||Object.hasOwn(sell,id))fail(400,'Those pets can’t be sold.');
   if(!Number.isInteger(count)||count<1||count>1e6)fail(400,'Pick how many to sell.');sell[id]=count;
  }
  const amount=Object.entries(sell).reduce((n,[id,count])=>n+petPrice(id,currency)*count,0),gems=currency==='gems'?amount:0,tokens=currency==='tokens'?amount:0;
  // The event row is only written if every copy is still there; everything after it depends on that row.
  const event='q:'+now+':'+randomKey(),list=JSON.stringify(sell),sold='EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)',statements=[
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?2,'sellpet',?4,?5,?6,?3 WHERE (SELECT COUNT(*) FROM arcade_pets p JOIN json_each(?6) j ON j.key=p.pet_id WHERE p.vault_id=?1 AND p.copies>=j.value)=?7 RETURNING event_id`).bind(vaultId,event,now,gems,tokens,list,want.length),
   db.prepare(`UPDATE arcade_pets SET copies=copies-(SELECT value FROM json_each(?3) WHERE key=pet_id) WHERE vault_id=?1 AND pet_id IN (SELECT key FROM json_each(?3)) AND ${sold}`).bind(vaultId,event,list),
   db.prepare('DELETE FROM arcade_pets WHERE vault_id=? AND copies<=0').bind(vaultId),
   // Selling the last copy of the equipped pet takes its bonus with it.
   db.prepare('UPDATE arcade_pet_state SET equipped=NULL WHERE vault_id=?1 AND equipped IS NOT NULL AND NOT EXISTS (SELECT 1 FROM arcade_pets WHERE vault_id=?1 AND pet_id=equipped)').bind(vaultId)
  ];
  if(gems)statements.push(db.prepare(`UPDATE arcade_card_wallets SET gems=${CUR}+?4,updated_at=?3 WHERE vault_id=?1 AND ${sold}`).bind(vaultId,event,now,gems));
  else statements.push(db.prepare(`INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) SELECT ?1,?2,'pets',NULL,0,?4,?3 WHERE ${sold}`).bind(vaultId,event,now,tokens),totals());
  await wallet(db,vaultId,now);
  const [done]=await db.batch(statements);
  if(!done.results?.length)fail(409,'You don’t have that many anymore. Nothing was sold.');
  return {gems,tokens,...await inventory(db,vaultId,now),wallet:await wallet(db,vaultId,now),profile:await snapshot(),serverNow:now};
 }
 if(action==='gacha-fuse'){
  await limit(db,'gacha:'+vaultId,40,60*1000);
  const want=Array.isArray(data.pets)?data.pets:[],use={};let count=0,tier=null;
  if(want.length>FUSE_COUNT)fail(400,'A fusion takes exactly '+FUSE_COUNT+' pets.');
  for(const row of want){
   const [id,copies]=Array.isArray(row)?row:[];if(typeof id!=='string'||!Object.hasOwn(PET,id)||Object.hasOwn(use,id)||!Number.isInteger(copies)||copies<1)fail(400,'Those pets can’t be fused.');
   if(!Object.hasOwn(FUSE_INTO,PET[id].tier))fail(400,'Only Common, Uncommon and Rare pets can be fused.');
   if(tier&&PET[id].tier!==tier)fail(400,'All '+FUSE_COUNT+' pets need to be the same rarity.');
   tier=PET[id].tier;use[id]=copies;count+=copies;
  }
  if(count!==FUSE_COUNT)fail(400,'A fusion takes exactly '+FUSE_COUNT+' pets.');
  const pool=fusePool(tier),made=pool[int(pool.length)].id,fresh=!await db.prepare('SELECT 1 AS owned FROM arcade_pets WHERE vault_id=? AND pet_id=?').bind(vaultId,made).first();
  // The event row is only written if every pet is a spare, so one of each always stays. The rest depends on that row.
  const event='f:'+now+':'+randomKey(),list=JSON.stringify(use),fused='EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)';
  const [done]=await db.batch([
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?2,'fuse',0,0,?5,?3 WHERE (SELECT COUNT(*) FROM arcade_pets p JOIN json_each(?4) j ON j.key=p.pet_id WHERE p.vault_id=?1 AND p.copies>j.value)=?6 RETURNING event_id`).bind(vaultId,event,now,list,made+':'+list,want.length),
   db.prepare(`UPDATE arcade_pets SET copies=copies-(SELECT value FROM json_each(?3) WHERE key=pet_id) WHERE vault_id=?1 AND pet_id IN (SELECT key FROM json_each(?3)) AND ${fused}`).bind(vaultId,event,list),
   db.prepare(`INSERT INTO arcade_pets (vault_id,pet_id,copies,created_at) SELECT ?1,?4,1,?3 WHERE ${fused} ON CONFLICT(vault_id,pet_id) DO UPDATE SET copies=copies+1`).bind(vaultId,event,now,made)
  ]);
  if(!done.results?.length)fail(409,'You don’t have that many spares anymore. Nothing was fused.');
  return {fused:[made,fresh],...await inventory(db,vaultId,now),wallet:await wallet(db,vaultId,now),serverNow:now};
 }
 fail(404,'Unknown Gacha action.');
}
