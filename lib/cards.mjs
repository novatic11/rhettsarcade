// Trading Cards on the server: each profile's Gems wallet and card binder.
// Packs are rolled here. Every write is one batch whose later statements only run if the
// first one (an event row) was written, so retries and parallel tabs can't double-spend.
import {PACK,PACK_SIZE,VARIANTS,CARD,GEM_CAP,GEM_REFILL_MS,BINDER_MAX,rollPack,packPrice,cardValue,tokenValue,gemsNow,GEM_BUNDLE,WISH_MAX} from '../public/cards-model.js';
import {fail} from './save-vault.mjs';

/** Cards a profile has starred. Friends see them when they trade. */
const WISH_SCHEMA=`CREATE TABLE IF NOT EXISTS arcade_card_wishes(vault_id TEXT NOT NULL,card_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,card_id))`;
export const CARD_SCHEMA=[
 WISH_SCHEMA,
 `CREATE TABLE IF NOT EXISTS arcade_card_wallets(vault_id TEXT PRIMARY KEY NOT NULL,gems REAL NOT NULL,updated_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS arcade_cards(vault_id TEXT NOT NULL,uid TEXT NOT NULL,card_id TEXT NOT NULL,flags INTEGER NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,uid))`,
 `CREATE TABLE IF NOT EXISTS arcade_card_events(vault_id TEXT NOT NULL,event_id TEXT NOT NULL,kind TEXT NOT NULL,gems INTEGER NOT NULL,tokens INTEGER NOT NULL,detail TEXT,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,event_id))`
];
// Gems right now, worked out inside SQL from the stored amount (?3 = now). Matches gemsNow().
export const CUR=`(CASE WHEN gems>=${GEM_CAP} THEN gems ELSE MIN(${GEM_CAP}.0,gems+MAX(0,?3-updated_at)*${GEM_CAP}.0/${GEM_REFILL_MS}) END)`;
const uid=()=>[...crypto.getRandomValues(new Uint8Array(9))].map(n=>n.toString(16).padStart(2,'0')).join('');

export async function wallet(db,vaultId,now){
 // New collectors start with a full wallet.
 await db.prepare('INSERT OR IGNORE INTO arcade_card_wallets (vault_id,gems,updated_at) VALUES (?,?,?)').bind(vaultId,GEM_CAP,now).run();
 const row=await db.prepare('SELECT gems,updated_at FROM arcade_card_wallets WHERE vault_id=?').bind(vaultId).first();
 return {gems:row.gems,at:row.updated_at,now:Math.floor(gemsNow(row.gems,row.updated_at,now))};
}
async function binder(db,vaultId){
 const rows=await db.prepare('SELECT uid,card_id,flags,created_at FROM arcade_cards WHERE vault_id=? ORDER BY created_at,uid').bind(vaultId).all();
 return (rows.results||[]).filter(r=>CARD[r.card_id]).map(r=>[r.uid,r.card_id,r.flags,r.created_at]);
}

export async function wishes(db,vaultId){
 const rows=await db.prepare('SELECT card_id FROM arcade_card_wishes WHERE vault_id=? ORDER BY created_at DESC,card_id').bind(vaultId).all();
 return (rows.results||[]).map(r=>r.card_id).filter(id=>Object.hasOwn(CARD,id));
}

/** Handles cards, open-pack, sell-cards, buy-gems and wish for a vault that already has a profile. */
export async function handleCards(action,db,vaultId,data,now,{int,limit,totals,snapshot,randomKey}){
 if(action==='cards')return {wallet:await wallet(db,vaultId,now),cards:await binder(db,vaultId),wishes:await wishes(db,vaultId),serverNow:now};
 if(action==='wish'){
  await limit(db,'wish:'+vaultId,60,60*1000);
  const id=data.card;if(typeof id!=='string'||!Object.hasOwn(CARD,id))fail(404,'That card doesn’t exist.');
  if(data.on===true){
   await db.prepare('INSERT OR IGNORE INTO arcade_card_wishes (vault_id,card_id,created_at) SELECT ?1,?2,?3 WHERE (SELECT COUNT(*) FROM arcade_card_wishes WHERE vault_id=?1)<?4').bind(vaultId,id,now,WISH_MAX).run();
   const list=await wishes(db,vaultId);if(!list.includes(id))fail(409,'Your wishlist is full ('+WISH_MAX+' cards). Take one off first.');
   return {wishes:list};
  }
  if(data.on!==false)fail(400,'Invalid request.');
  await db.prepare('DELETE FROM arcade_card_wishes WHERE vault_id=? AND card_id=?').bind(vaultId,id).run();
  return {wishes:await wishes(db,vaultId)};
 }
 if(action==='open-pack'){
  await limit(db,'cards:'+vaultId,40,60*1000);
  const pack=PACK[data.pack];if(!pack)fail(404,'That pack isn’t in the Card Shop.');
  const variant=data.variant||'';if(variant&&!VARIANTS[variant])fail(400,'Pick Holo, Full Art, Shiny or Gold, or no guarantee.');
  const price=packPrice(pack.id,variant),before=await wallet(db,vaultId,now);
  const count=await db.prepare('SELECT COUNT(*) AS n FROM arcade_cards WHERE vault_id=?').bind(vaultId).first();
  if(count.n+PACK_SIZE>BINDER_MAX)fail(409,'Your binder is full ('+BINDER_MAX.toLocaleString('en-US')+' cards). Sell a few cards first.');
  if(before.now<price)fail(402,'You need '+(price-before.now).toLocaleString('en-US')+' more Gems for this pack.');
  const cards=rollPack(pack.id,variant,int).map(c=>({u:uid(),...c})),event='o:'+now+':'+randomKey();
  const [opened]=await db.batch([
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?2,'open',-?4,0,?5,?3 FROM arcade_card_wallets WHERE vault_id=?1 AND ${CUR}>=?4 RETURNING event_id`).bind(vaultId,event,now,price,pack.id+(variant?':'+variant:'')),
   db.prepare(`UPDATE arcade_card_wallets SET gems=${CUR}-?4,updated_at=?3 WHERE vault_id=?1 AND EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)`).bind(vaultId,event,now,price),
   db.prepare(`INSERT INTO arcade_cards (vault_id,uid,card_id,flags,created_at) SELECT ?1,json_extract(value,'$.u'),json_extract(value,'$.c'),json_extract(value,'$.f'),?3 FROM json_each(?4) WHERE EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)`).bind(vaultId,event,now,JSON.stringify(cards))
  ]);
  if(!opened.results?.length)fail(402,'You need more Gems for this pack.');
  return {cards:cards.map(c=>[c.u,c.c,c.f,now]),wallet:await wallet(db,vaultId,now),price,serverNow:now};
 }
 if(action==='sell-cards'){
  await limit(db,'cards:'+vaultId,40,60*1000);
  const currency=data.currency==='tokens'?'tokens':data.currency==='gems'?'gems':null;if(!currency)fail(400,'Sell for Gems or Tokens.');
  const uids=[...new Set(Array.isArray(data.uids)?data.uids:[])].filter(u=>typeof u==='string'&&/^[a-f0-9]{18}$/.test(u));
  if(!uids.length)fail(400,'Pick at least one card to sell.');if(uids.length>500)fail(400,'Sell up to 500 cards at a time.');
  const list=JSON.stringify(uids);
  const rows=(await db.prepare('SELECT uid,card_id,flags FROM arcade_cards WHERE vault_id=? AND uid IN (SELECT value FROM json_each(?))').bind(vaultId,list).all()).results||[];
  if(rows.length!==uids.length)fail(409,'Some of those cards are no longer in your binder. Refresh and try again.');
  const gems=rows.reduce((n,r)=>n+cardValue(r.card_id,r.flags),0),tokens=tokenValue(gems);
  if(currency==='tokens'&&tokens<1)fail(400,'These cards are worth less than 1 Token. Sell them for Gems, or add more cards.');
  const event='s:'+now+':'+randomKey(),statements=[
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?2,'sell',?4,?5,?6,?3 WHERE (SELECT COUNT(*) FROM arcade_cards WHERE vault_id=?1 AND uid IN (SELECT value FROM json_each(?7)))=?8 RETURNING event_id`).bind(vaultId,event,now,currency==='gems'?gems:0,currency==='tokens'?tokens:0,String(uids.length),list,uids.length),
   db.prepare(`DELETE FROM arcade_cards WHERE vault_id=?1 AND uid IN (SELECT value FROM json_each(?3)) AND EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)`).bind(vaultId,event,list)
  ];
  if(currency==='gems')statements.push(db.prepare(`UPDATE arcade_card_wallets SET gems=${CUR}+?4,updated_at=?3 WHERE vault_id=?1 AND EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)`).bind(vaultId,event,now,gems));
  else statements.push(
   db.prepare(`INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) SELECT ?1,?2,'cards',NULL,0,?4,?3 WHERE EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)`).bind(vaultId,event,now,tokens),
   totals());
  await wallet(db,vaultId,now);
  const [sold]=await db.batch(statements);
  if(!sold.results?.length)fail(409,'Some of those cards are no longer in your binder. Refresh and try again.');
  return {sold:uids,gems:currency==='gems'?gems:0,tokens:currency==='tokens'?tokens:0,wallet:await wallet(db,vaultId,now),profile:currency==='tokens'?await snapshot():undefined,serverNow:now};
 }
 if(action==='buy-gems'){
  await limit(db,'cards:'+vaultId,40,60*1000);
  const bundle=GEM_BUNDLE[data.bundle];if(!bundle)fail(404,'That Gem bundle isn’t for sale.');
  await wallet(db,vaultId,now);
  // The Token payment goes first; the Gems only land if it was written.
  const event='g:'+now+':'+randomKey();
  const [paid]=await db.batch([
   db.prepare(`INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) SELECT vault_id,?2,'gems',NULL,0,-?4,?3 FROM arcade_profiles WHERE vault_id=?1 AND tokens>=?4 RETURNING reward_id`).bind(vaultId,event,now,bundle.tokens),
   totals(),
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?2,'buy',?4,-?5,?6,?3 WHERE EXISTS (SELECT 1 FROM arcade_profile_rewards WHERE vault_id=?1 AND reward_id=?2)`).bind(vaultId,event,now,bundle.gems,bundle.tokens,bundle.id),
   db.prepare(`UPDATE arcade_card_wallets SET gems=${CUR}+?4,updated_at=?3 WHERE vault_id=?1 AND EXISTS (SELECT 1 FROM arcade_card_events WHERE vault_id=?1 AND event_id=?2)`).bind(vaultId,event,now,bundle.gems)
  ]);
  if(!paid.results?.length){const p=await db.prepare('SELECT tokens FROM arcade_profiles WHERE vault_id=?').bind(vaultId).first();fail(402,'You need '+Math.max(1,bundle.tokens-(p?.tokens||0)).toLocaleString('en-US')+' more Tokens for '+bundle.gems.toLocaleString('en-US')+' Gems.');}
  return {bought:bundle.id,gems:bundle.gems,tokens:bundle.tokens,wallet:await wallet(db,vaultId,now),profile:await snapshot(),serverNow:now};
 }
 fail(404,'Unknown card action.');
}
