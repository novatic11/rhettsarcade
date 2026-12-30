// Card Clash on the server: saved decks, Solo battles and their Gem prizes.
// A Solo battle's seed comes from here. When it ends, the player's actions are played back through the same
// rules, so a win only counts if it really happened. Friend battles pay nothing and are never sent here.
import {deckProblem,RULES} from '../public/clash-model.js';
import {LOANER,FOE,LEVELS,DAILY_GEMS,DAILY_WINS} from '../public/clash-decks.js';
import {replay} from '../public/clash-solo.js';
import {questDay} from '../public/quests-model.js';
import {wallet,CUR} from './cards.mjs';
import {fail} from './save-vault.mjs';

export const MAX_DECKS=12;
export const CLASH_SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_clash_decks(vault_id TEXT NOT NULL,deck_id TEXT NOT NULL,name TEXT NOT NULL,data TEXT NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(vault_id,deck_id))`,
 `CREATE TABLE IF NOT EXISTS arcade_clash_battles(vault_id TEXT PRIMARY KEY NOT NULL,battle_id TEXT NOT NULL,foe TEXT NOT NULL,level INTEGER NOT NULL,deck TEXT NOT NULL,seed INTEGER NOT NULL,rules TEXT NOT NULL,created_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS arcade_clash_wins(vault_id TEXT NOT NULL,foe TEXT NOT NULL,level INTEGER NOT NULL,wins INTEGER NOT NULL,first_at INTEGER NOT NULL,PRIMARY KEY(vault_id,foe,level))`
];
const cleanDeck=d=>({cards:Array.isArray(d?.cards)?d.cards.slice(0,40):[],energy:Array.isArray(d?.energy)?d.energy.slice(0,8):[]});
const deckName=v=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]/g,'').replace(/\s+/g,' ').trim().slice(0,24):'';

async function ownedCards(db,vaultId){
 const rows=await db.prepare('SELECT card_id,COUNT(*) AS n FROM arcade_cards WHERE vault_id=? GROUP BY card_id').bind(vaultId).all();
 return new Map((rows.results||[]).map(r=>[r.card_id,r.n]));
}
async function paidToday(db,vaultId,now){
 return (await db.prepare(`SELECT COUNT(*) AS n FROM arcade_card_events WHERE vault_id=? AND kind='clash' AND detail LIKE ? AND created_at>?`).bind(vaultId,questDay(now)+':daily:%',now-2*86400000).first()).n;
}
async function overview(db,vaultId,now){
 const [decks,wins]=await db.batch([
  db.prepare('SELECT deck_id,name,data FROM arcade_clash_decks WHERE vault_id=? ORDER BY rowid').bind(vaultId),
  db.prepare('SELECT foe,level,wins FROM arcade_clash_wins WHERE vault_id=?').bind(vaultId)
 ]);
 return {decks:(decks.results||[]).map(r=>({id:r.deck_id,name:r.name,...JSON.parse(r.data)})),wins:(wins.results||[]).map(r=>[r.foe,r.level,r.wins]),today:await paidToday(db,vaultId,now),rules:RULES};
}

/** Handles clash, clash-save, clash-delete, clash-start and clash-finish for a vault that already has a profile. */
export async function handleClash(action,db,vaultId,data,now,{int,limit,randomKey}){
 if(action==='clash')return {...await overview(db,vaultId,now),serverNow:now};
 await limit(db,'clash:'+vaultId,60,60*1000);
 if(action==='clash-save'){
  const deck=cleanDeck(data.deck),name=deckName(data.name)||'My deck',problem=deckProblem(deck,await ownedCards(db,vaultId));if(problem)fail(400,problem);
  const id=typeof data.id==='string'&&/^[a-f0-9]{12}$/.test(data.id)?data.id:null,json=JSON.stringify(deck);
  if(id){
   const saved=await db.prepare('UPDATE arcade_clash_decks SET name=?3,data=?4,updated_at=?5 WHERE vault_id=?1 AND deck_id=?2 RETURNING deck_id').bind(vaultId,id,name,json,now).first();
   if(!saved)fail(404,'That deck was deleted. Save it as a new one.');return {saved:id,...await overview(db,vaultId,now)};
  }
  const fresh=randomKey().slice(0,12);
  const made=await db.prepare('INSERT INTO arcade_clash_decks (vault_id,deck_id,name,data,updated_at) SELECT ?1,?2,?3,?4,?5 WHERE (SELECT COUNT(*) FROM arcade_clash_decks WHERE vault_id=?1)<?6 RETURNING deck_id').bind(vaultId,fresh,name,json,now,MAX_DECKS).first();
  if(!made)fail(409,'You can keep '+MAX_DECKS+' decks. Delete one first.');
  return {saved:fresh,...await overview(db,vaultId,now)};
 }
 if(action==='clash-delete'){
  await db.prepare('DELETE FROM arcade_clash_decks WHERE vault_id=? AND deck_id=?').bind(vaultId,String(data.id)).run();
  return overview(db,vaultId,now);
 }
 if(action==='clash-start'){
  if(data.rules!==RULES)fail(409,'Card Clash was just updated. Refresh the page to play.');
  const foe=typeof data.foe==='string'&&Object.hasOwn(FOE,data.foe)?FOE[data.foe]:null,level=data.level;if(!foe||![0,1,2].includes(level))fail(404,'That opponent isn’t here.');
  let deck;
  if(typeof data.loaner==='string'){if(!Object.hasOwn(LOANER,data.loaner))fail(404,'That deck isn’t here.');deck={cards:LOANER[data.loaner].cards,energy:LOANER[data.loaner].energy};}
  else{
   const row=await db.prepare('SELECT data FROM arcade_clash_decks WHERE vault_id=? AND deck_id=?').bind(vaultId,String(data.deck)).first();if(!row)fail(404,'That deck isn’t here anymore.');
   deck=JSON.parse(row.data);const problem=deckProblem(deck,await ownedCards(db,vaultId));if(problem)fail(409,problem+' Fix the deck first.');
  }
  if(level&&!await db.prepare('SELECT 1 AS ok FROM arcade_clash_wins WHERE vault_id=? AND foe=? AND level=?').bind(vaultId,foe.id,level-1).first())fail(403,'Beat '+foe.name+' on '+LEVELS[level-1].name+' first.');
  const battle=randomKey(),seed=int(4294967296);
  await db.prepare('INSERT OR REPLACE INTO arcade_clash_battles (vault_id,battle_id,foe,level,deck,seed,rules,created_at) VALUES (?,?,?,?,?,?,?,?)').bind(vaultId,battle,foe.id,level,JSON.stringify(deck),seed,RULES,now).run();
  return {battle,seed,deck,foe:foe.id,level};
 }
 if(action==='clash-finish'){
  const row=await db.prepare('SELECT * FROM arcade_clash_battles WHERE vault_id=? AND battle_id=?').bind(vaultId,String(data.battle)).first();
  if(!row)fail(409,'That battle was already finished, or a newer one replaced it.');
  if(row.rules!==RULES)fail(409,'Card Clash was updated during your battle, so this one can’t be counted. Sorry!');
  if(!Array.isArray(data.log)||data.log.length>1500)fail(400,'That battle couldn’t be checked.');
  let result;try{result=replay(row.seed,JSON.parse(row.deck),FOE[row.foe],row.level,data.log);}catch{fail(400,'That battle couldn’t be checked, so it doesn’t count.');}
  if(result.winner!==0){await db.prepare('DELETE FROM arcade_clash_battles WHERE vault_id=? AND battle_id=?').bind(vaultId,row.battle_id).run();return {won:false,gems:0,...await overview(db,vaultId,now),wallet:await wallet(db,vaultId,now),serverNow:now};}
  const first=!await db.prepare('SELECT 1 AS ok FROM arcade_clash_wins WHERE vault_id=? AND foe=? AND level=?').bind(vaultId,row.foe,row.level).first();
  const gems=first?LEVELS[row.level].first:await paidToday(db,vaultId,now)<DAILY_WINS?DAILY_GEMS:0;
  await wallet(db,vaultId,now);
  // Everything hangs on the battle row, which the last statement removes, so a win can only be paid once.
  const open='EXISTS (SELECT 1 FROM arcade_clash_battles WHERE vault_id=?1 AND battle_id=?2)',event='k:'+row.battle_id;
  const [done]=await db.batch([
   db.prepare(`INSERT INTO arcade_card_events (vault_id,event_id,kind,gems,tokens,detail,created_at) SELECT ?1,?3,'clash',?4,0,?5,?6 WHERE ${open} RETURNING event_id`).bind(vaultId,row.battle_id,event,gems,questDay(now)+':'+(first?'first':gems?'daily':'none')+':'+row.foe+':'+row.level,now),
   db.prepare(`UPDATE arcade_card_wallets SET gems=${CUR}+?4,updated_at=?3 WHERE vault_id=?1 AND ${open}`).bind(vaultId,row.battle_id,now,gems),
   db.prepare(`INSERT INTO arcade_clash_wins (vault_id,foe,level,wins,first_at) SELECT ?1,?3,?4,1,?5 WHERE ${open} ON CONFLICT(vault_id,foe,level) DO UPDATE SET wins=wins+1`).bind(vaultId,row.battle_id,row.foe,row.level,now),
   db.prepare('DELETE FROM arcade_clash_battles WHERE vault_id=? AND battle_id=?').bind(vaultId,row.battle_id)
  ]);
  if(!done.results?.length)fail(409,'That battle was already finished.');
  return {won:true,first,gems,...await overview(db,vaultId,now),wallet:await wallet(db,vaultId,now),serverNow:now};
 }
 fail(404,'Unknown Card Clash action.');
}
