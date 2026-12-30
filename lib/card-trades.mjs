// Trading Cards between friends. An offer names exact cards on both sides, nothing leaves a binder
// until the other person accepts, and the swap is one batch: either every card moves or none do.
// Runs inside handleSocial, so people are only ever identified by username.
import {CARD,BINDER_MAX} from '../public/cards-model.js';
import {fail} from './save-vault.mjs';
import {wishes} from './cards.mjs';

export const TRADE_SIDE_MAX=12,TRADE_OPEN_MAX=20,TRADE_PAIR_MAX=5,TRADE_DAYS=7;
const MINUTE=60*1000,HOUR=60*MINUTE,LIFE=TRADE_DAYS*24*HOUR;

export const TRADE_SCHEMA=[
 // give (from the sender) and want (from the receiver) are JSON lists of [uid,card,flags].
 // status: open | accepted | declined | cancelled | countered | void (a card moved on, or no longer friends) | expired
 `CREATE TABLE IF NOT EXISTS arcade_card_trades(id TEXT PRIMARY KEY NOT NULL,sender TEXT NOT NULL,receiver TEXT NOT NULL,status TEXT NOT NULL,give TEXT NOT NULL,want TEXT NOT NULL,created_at INTEGER NOT NULL,closed_at INTEGER,claim TEXT)`,
 `CREATE INDEX IF NOT EXISTS arcade_card_trades_sender ON arcade_card_trades(sender,status)`,
 `CREATE INDEX IF NOT EXISTS arcade_card_trades_receiver ON arcade_card_trades(receiver,status)`
];
const rows=r=>r?.results||[];
// SQL that is true while every card is still where the offer says, and the two are still friends.
const has=(side,owner)=>`(SELECT COUNT(*) FROM json_each(t.${side}) j JOIN arcade_cards c ON c.vault_id=t.${owner} AND c.uid=json_extract(j.value,'$[0]'))=json_array_length(t.${side})`;
const FRIENDS=`EXISTS (SELECT 1 FROM social_friends f WHERE f.a=MIN(t.sender,t.receiver) AND f.b=MAX(t.sender,t.receiver) AND f.status='friends')`;
const HOLDS=`${FRIENDS} AND ${has('give','sender')} AND ${has('want','receiver')}`;
const room=(owner,out,into)=>`(SELECT COUNT(*) FROM arcade_cards WHERE vault_id=t.${owner})-json_array_length(t.${out})+json_array_length(t.${into})<=${BINDER_MAX}`;

/** Closes offers that ran out or can no longer happen. */
const tidy=(db,me,now)=>db.batch([
 db.prepare(`UPDATE arcade_card_trades SET status='expired',closed_at=?2 WHERE status='open' AND (sender=?1 OR receiver=?1) AND created_at<?3`).bind(me,now,now-LIFE),
 db.prepare(`UPDATE arcade_card_trades AS t SET status='void',closed_at=?2 WHERE t.status='open' AND (t.sender=?1 OR t.receiver=?1) AND NOT (${HOLDS})`).bind(me,now)
]);

/** For the sidebar badge and pop-ups: offers waiting for you, and what friends just answered. */
export const tradeStatus=(db,me,now)=>[
 db.prepare(`SELECT t.id,p.username FROM arcade_card_trades t JOIN arcade_profiles p ON p.vault_id=t.sender WHERE t.receiver=?1 AND t.status='open' AND t.created_at>=?2 AND ${HOLDS} ORDER BY t.created_at DESC`).bind(me,now-LIFE),
 db.prepare(`SELECT t.id,t.status,p.username FROM arcade_card_trades t JOIN arcade_profiles p ON p.vault_id=t.receiver WHERE t.sender=?1 AND t.status IN ('accepted','declined') AND t.closed_at>=?2 ORDER BY t.closed_at DESC LIMIT 10`).bind(me,now-LIFE)
];
export const tradeSummary=(waiting,answered)=>({waiting:rows(waiting).map(r=>({id:r.id,with:r.username})),answered:rows(answered).map(r=>({id:r.id,with:r.username,status:r.status}))});

async function overview(db,me,now,person){
 await tidy(db,me,now);
 const [open,closed,friends]=await db.batch([
  db.prepare(`SELECT t.*,p.username,p.avatar,p.xp FROM arcade_card_trades t JOIN arcade_profiles p ON p.vault_id=CASE WHEN t.sender=?1 THEN t.receiver ELSE t.sender END WHERE (t.sender=?1 OR t.receiver=?1) AND t.status='open' ORDER BY t.created_at DESC`).bind(me),
  db.prepare(`SELECT t.*,p.username,p.avatar,p.xp FROM arcade_card_trades t JOIN arcade_profiles p ON p.vault_id=CASE WHEN t.sender=?1 THEN t.receiver ELSE t.sender END WHERE (t.sender=?1 OR t.receiver=?1) AND t.status<>'open' ORDER BY t.closed_at DESC,t.created_at DESC LIMIT 12`).bind(me),
  db.prepare(`SELECT p.username,p.avatar,p.xp,(SELECT COUNT(*) FROM arcade_cards c WHERE c.vault_id=p.vault_id) AS cards,(SELECT json_group_array(w.card_id) FROM arcade_card_wishes w WHERE w.vault_id=p.vault_id) AS wishes FROM social_friends f JOIN arcade_profiles p ON p.vault_id=CASE WHEN f.a=?1 THEN f.b ELSE f.a END WHERE (f.a=?1 OR f.b=?1) AND f.status='friends' ORDER BY p.username_key`).bind(me)
 ]);
 // Each trade is described from the reader's side: what they get and what they give.
 const view=r=>{const mine=r.sender===me,give=JSON.parse(r.give),want=JSON.parse(r.want);return {id:r.id,mine,with:person(r),status:r.status,give:mine?give:want,get:mine?want:give,at:r.created_at,closedAt:r.closed_at};};
 return {open:rows(open).map(view),closed:rows(closed).map(view),friends:rows(friends).map(r=>({...person(r),cards:r.cards,wishes:JSON.parse(r.wishes).filter(id=>Object.hasOwn(CARD,id))})),now};
}
function uidList(value,whose){
 const list=[...new Set(Array.isArray(value)?value:[])];
 if(!list.length)fail(400,'Pick at least one of '+whose+' cards.');
 if(list.length>TRADE_SIDE_MAX)fail(400,'A trade can have up to '+TRADE_SIDE_MAX+' cards on each side.');
 if(list.some(u=>typeof u!=='string'||!/^[a-f0-9]{18}$/.test(u)))fail(400,'Invalid request.');
 return list;
}
async function cardsOf(db,vault,uids,message){
 const found=rows(await db.prepare('SELECT uid,card_id,flags FROM arcade_cards WHERE vault_id=? AND uid IN (SELECT value FROM json_each(?))').bind(vault,JSON.stringify(uids)).all()).filter(r=>CARD[r.card_id]);
 if(found.length!==uids.length)fail(409,message);
 return JSON.stringify(found.map(r=>[r.uid,r.card_id,r.flags]));
}

/** trades and trade-binder (GET); trade-offer, trade-accept, trade-decline and trade-cancel (POST). */
export async function handleTrades(action,db,me,data,now,{limit,find,friendship,person,newId}){
 const everything=async extra=>({...await overview(db,me,now,person),...extra});
 const friend=async username=>{const who=await find(db,username);if((await friendship(db,me,who.vault_id))?.status!=='friends')fail(403,'You can only trade with friends.');return who;};
 if(action==='trades')return everything();
 if(action==='trade-binder'){
  await limit(db,'trade-binder:'+me,60,MINUTE);
  const who=await friend(data.username);
  const list=rows(await db.prepare('SELECT uid,card_id,flags,created_at FROM arcade_cards WHERE vault_id=? ORDER BY created_at,uid').bind(who.vault_id).all());
  return {username:who.username,wishes:await wishes(db,who.vault_id),cards:list.filter(r=>CARD[r.card_id]).map(r=>[r.uid,r.card_id,r.flags,r.created_at])};
 }
 if(action==='trade-offer'){
  const who=await friend(data.username),give=uidList(data.give,'your'),want=uidList(data.want,'their');
  await limit(db,'trade-offer:'+me,60,HOUR);
  await tidy(db,me,now);
  const mine=await cardsOf(db,me,give,'Some of your cards in this trade are no longer in your binder. Pick again.');
  const theirs=await cardsOf(db,who.vault_id,want,who.username+' no longer has some of those cards. Pick again.');
  const counter=typeof data.counter==='string'?data.counter:null;
  if(counter&&!await db.prepare(`SELECT 1 AS found FROM arcade_card_trades WHERE id=? AND sender=? AND receiver=? AND status='open'`).bind(counter,who.vault_id,me).first())fail(409,'That offer is no longer open.');
  const count=await db.prepare(`SELECT COUNT(*) AS n,COALESCE(SUM(receiver=?2),0) AS pair FROM arcade_card_trades WHERE sender=?1 AND status='open'`).bind(me,who.vault_id).first();
  if(count.pair>=TRADE_PAIR_MAX)fail(409,'You already have '+TRADE_PAIR_MAX+' offers waiting for '+who.username+'. Cancel one first.');
  if(count.n>=TRADE_OPEN_MAX)fail(409,'You have '+TRADE_OPEN_MAX+' offers waiting. Cancel one first.');
  const id=newId(16),statements=[db.prepare(`INSERT INTO arcade_card_trades (id,sender,receiver,status,give,want,created_at) VALUES (?,?,?,'open',?,?,?)`).bind(id,me,who.vault_id,mine,theirs,now)];
  if(counter)statements.push(db.prepare(`UPDATE arcade_card_trades SET status='countered',closed_at=? WHERE id=? AND receiver=? AND status='open'`).bind(now,counter,me));
  await db.batch(statements);
  return everything({sent:id});
 }
 const id=typeof data.id==='string'?data.id:'';
 if(action==='trade-accept'){
  await limit(db,'trade-accept:'+me,60,MINUTE);
  await tidy(db,me,now);
  const trade=await db.prepare('SELECT * FROM arcade_card_trades WHERE id=? AND receiver=?').bind(id,me).first();
  if(!trade)fail(404,'That offer is gone.');
  // The claim is unique to this request, so the cards only move for the one accept that closed the offer.
  const claim=newId(16),moved=(side,from,to)=>db.prepare(`UPDATE arcade_cards SET vault_id=?1,created_at=?2 WHERE vault_id=?3 AND uid IN (SELECT json_extract(value,'$[0]') FROM json_each(?4)) AND EXISTS (SELECT 1 FROM arcade_card_trades WHERE id=?5 AND claim=?6)`).bind(to,now,from,trade[side],id,claim);
  const [done]=await db.batch([
   db.prepare(`UPDATE arcade_card_trades AS t SET status='accepted',closed_at=?2,claim=?3 WHERE t.id=?1 AND t.receiver=?4 AND t.status='open' AND ${HOLDS} AND ${room('sender','give','want')} AND ${room('receiver','want','give')} RETURNING id`).bind(id,now,claim,me),
   moved('give',trade.sender,me),
   moved('want',me,trade.sender)
  ]);
  if(!rows(done).length){
   const after=await db.prepare('SELECT status FROM arcade_card_trades WHERE id=?').bind(id).first();
   fail(409,after?.status==='open'?'One of your binders is too full for this trade.':after?.status==='accepted'?'You already accepted this trade.':'That offer is no longer available.');
  }
  return everything({accepted:id});
 }
 if(action==='trade-decline'||action==='trade-cancel'){
  const cancel=action==='trade-cancel';
  const done=await db.prepare(`UPDATE arcade_card_trades SET status=?,closed_at=? WHERE id=? AND ${cancel?'sender':'receiver'}=? AND status='open' RETURNING id`).bind(cancel?'cancelled':'declined',now,id,me).first();
  if(!done)fail(409,'That offer is no longer open.');
  return everything();
 }
 fail(404,'Unknown trade action.');
}
