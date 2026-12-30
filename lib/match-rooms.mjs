// Match rooms: two friends in the same game. A room is made by its host, and only friends the host
// invites can get in. Invites go out as normal Social game invites that also carry the room code.
// Lives under /api/saves/* because the save session cookie is limited to that path.
// The match itself runs through the ArcadeRoom relay, so players never see each other's address.
import {fail,reply,body,limit,sessionVault} from './save-vault.mjs';
import library from '../public/games.json' with {type:'json'};
import {ensureSocial,find,friendship,openDm,post,invite} from './social.mjs';
import {ring} from './inbox.mjs';

/** Games with a multiplayer entry in games.json, which also puts them on the arcade's Multiplayer page. */
// Card Clash is part of the launcher, so it isn't in games.json.
export const MATCH_GAMES=new Set([...library.filter(g=>g.multiplayer).map(g=>g.id),'card-clash']);
const MINUTE=60*1000,HOUR=60*MINUTE,LIFE=6*HOUR,LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_rooms(code TEXT PRIMARY KEY NOT NULL,game TEXT NOT NULL,host TEXT NOT NULL,expires_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS arcade_room_guests(code TEXT NOT NULL,vault_id TEXT NOT NULL,PRIMARY KEY(code,vault_id))`
];
const ready=new WeakSet();
async function ensure(db){
 if(ready.has(db))return;
 await ensureSocial(db);await db.batch(SCHEMA.map(sql=>db.prepare(sql)));ready.add(db);
}
export const isCode=v=>typeof v==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(v);
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(b=>LETTERS[b%32]).join('');

async function session(request,env){
 const url=new URL(request.url),db=env.DB;
 if(!db||!env.SAVE_VAULT_PEPPER)fail(503,'Multiplayer is temporarily unavailable. Try again soon.');
 if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))fail(403,'Open the game from the arcade itself.');
 await ensure(db);
 const me=(await sessionVault(request,db)).id,self=await db.prepare('SELECT username FROM arcade_profiles WHERE vault_id=?').bind(me).first();
 if(!self)fail(404,'Choose a username first.');
 return {url,db,me,name:self.username};
}
/** The room, if this player hosts it or was invited (and is still the host's friend). */
async function entry(db,code,me){
 const room=isCode(code)?await db.prepare('SELECT code,game,host FROM arcade_rooms WHERE code=? AND expires_at>?').bind(code,Date.now()).first():null;
 if(!room)fail(404,'That match has ended. Ask your friend for a new invite.');
 if(room.host!==me){
  const asked=await db.prepare('SELECT 1 AS ok FROM arcade_room_guests WHERE code=? AND vault_id=?').bind(code,me).first();
  if(!asked||(await friendship(db,me,room.host))?.status!=='friends')fail(403,'You need an invite from the host to join this match.');
 }
 return room;
}

export async function handleMatch(request,env){
 try{
  const {url,db,me,name}=await session(request,env),action=url.pathname.split('/').pop(),now=Date.now();
  if(request.method!=='POST')fail(405,'Unsupported request.');
  const data=await body(request,2048);if(!data||typeof data!=='object')fail(400,'Invalid request.');
  if(action==='create'){
   if(typeof data.game!=='string'||!MATCH_GAMES.has(data.game))fail(400,'That game has no multiplayer yet.');
   await limit(db,'match-create:'+me,30,HOUR);
   // One open room per host, and nothing kept after it expires.
   const old='SELECT code FROM arcade_rooms WHERE host=?1 OR expires_at<=?2';
   await db.batch([db.prepare(`DELETE FROM arcade_room_guests WHERE code IN (${old})`).bind(me,now),db.prepare('DELETE FROM arcade_rooms WHERE host=?1 OR expires_at<=?2').bind(me,now)]);
   const code=newCode();
   await db.prepare('INSERT INTO arcade_rooms (code,game,host,expires_at) VALUES (?,?,?,?)').bind(code,data.game,me,now+LIFE).run();
   return reply({code,name});
  }
  if(action==='join'){const room=await entry(db,data.code,me);return reply({ok:true,host:room.host===me,game:room.game});}
  if(action==='invite'){
   const room=await entry(db,data.code,me);if(room.host!==me)fail(403,'Only the host can invite.');
   const who=await find(db,data.username);
   if((await friendship(db,me,who.vault_id))?.status!=='friends')fail(403,'You can only invite friends.');
   await limit(db,'match-invite:'+me,30,15*MINUTE);
   await limit(db,'match-invite:'+me+':'+who.vault_id,6,15*MINUTE);
   const chat=await openDm(db,me,who.vault_id,now);
   await db.batch([db.prepare('INSERT INTO arcade_room_guests (code,vault_id) VALUES (?,?) ON CONFLICT DO NOTHING').bind(room.code,who.vault_id),...post(db,chat,me,'invite',invite(room.game,room.code),now)]);
   await ring(env,[who.vault_id]);
   return reply({ok:true});
  }
  fail(404,'Unknown match action.');
 }catch(e){if(!e.status)console.error('match',e);return reply({message:e.status?e.message:'Multiplayer is temporarily unavailable. Try again soon.'},e.status||503);}
}

/** Opens the live connection: checks the player here, then hands the socket to the room's relay. */
export async function handleMatchSocket(request,env){
 try{
  if(request.headers.get('upgrade')?.toLowerCase()!=='websocket')fail(426,'Expected a live connection.');
  // Browsers always send an origin for sockets, and the cookie would go along from any site.
  if(request.headers.get('origin')!==new URL(request.url).origin)fail(403,'Open the game from the arcade itself.');
  const {url,db,me,name}=await session(request,env);
  if(!env.ROOMS)fail(503,'Multiplayer is temporarily unavailable. Try again soon.');
  await limit(db,'match-socket:'+me,120,15*MINUTE);
  const room=await entry(db,url.searchParams.get('code'),me);
  const headers=new Headers({upgrade:'websocket','x-room-player':me,'x-room-name':name,'x-room-host':room.host===me?'1':'0'});
  return env.ROOMS.get(env.ROOMS.idFromName(room.code)).fetch(new Request('https://room/socket',{headers}));
 }catch(e){if(!e.status)console.error('match socket',e);return reply({message:e.status?e.message:'Multiplayer is temporarily unavailable. Try again soon.'},e.status||503);}
}
