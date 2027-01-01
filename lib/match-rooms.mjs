// Match rooms: two friends in the same game. A room is made by its host, and only friends the host
// invites can get in. Games with "rooms":"public" in their multiplayer entry work differently: every room
// is listed for everyone, and up to "players" of them can walk in until it is full. Those need no account:
// signed-in players use their username, and anyone else picks a nickname. Invites go out as normal Social game invites that also carry the room code.
// Lives under /api/saves/* because the save session cookie is limited to that path.
// The match itself runs through the ArcadeRoom relay, so players never see each other's address.
import {fail,reply,body,limit,sessionVault,keyed} from './save-vault.mjs';
import library from '../public/games.json' with {type:'json'};
import {ensureSocial,find,friendship,openDm,post,invite} from './social.mjs';
import {ring} from './inbox.mjs';

/** Games with a multiplayer entry in games.json, which also puts them on the arcade's Multiplayer page. */
// Card Clash is part of the launcher, so it isn't in games.json.
const together=library.filter(g=>g.multiplayer);
export const MATCH_GAMES=new Set([...together.map(g=>g.id),'card-clash']);
/** Games whose rooms are all public, and how many players each room holds. */
export const PUBLIC_GAMES=new Map(together.filter(g=>g.multiplayer.rooms==='public').map(g=>[g.id,g.multiplayer.players]));
const FRESH=50*1000;// a public room is listed while its host keeps checking in
const MINUTE=60*1000,HOUR=60*MINUTE,LIFE=6*HOUR,LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_rooms(code TEXT PRIMARY KEY NOT NULL,game TEXT NOT NULL,host TEXT NOT NULL,expires_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS arcade_room_guests(code TEXT NOT NULL,vault_id TEXT NOT NULL,PRIMARY KEY(code,vault_id))`,
 `CREATE TABLE IF NOT EXISTS arcade_open_rooms(code TEXT PRIMARY KEY NOT NULL,game TEXT NOT NULL,host_name TEXT NOT NULL,place TEXT NOT NULL,level TEXT NOT NULL,wave INTEGER NOT NULL,players INTEGER NOT NULL,seen_at INTEGER NOT NULL)`
];
const ready=new WeakSet();
async function ensure(db){
 if(ready.has(db))return;
 await ensureSocial(db);await db.batch(SCHEMA.map(sql=>db.prepare(sql)));ready.add(db);
}
export const isCode=v=>typeof v==='string'&&/^[A-HJ-NP-Z2-9]{6}$/.test(v);
/** What a host says about a public room. The game itself checks that the names mean something. */
const word=v=>typeof v==='string'&&/^[a-z]{1,16}$/.test(v)?v:'',count=(v,max)=>Number.isInteger(v)&&v>=0?Math.min(v,max):0;
const newCode=()=>[...crypto.getRandomValues(new Uint8Array(6))].map(b=>LETTERS[b%32]).join('');

/** Nicknames are shown to strangers, so the worst words are turned away, spaced out or spelled with digits. */
const RUDE=/fuck|shit|cunt|bitch|nigg|fagg?ot|retard|whore|slut|penis|vagina|pussy|dick(?!en|ie)|rapist|hitler|nazi|porn|kys/;
function nickname(v){
 const name=typeof v==='string'?v.trim().replace(/ +/g,' '):'';
 if(!/^[A-Za-z0-9_ ]{2,16}$/.test(name)||!/[A-Za-z0-9]/.test(name))fail(400,'Nicknames use 2–16 letters, numbers and spaces.');
 if(RUDE.test(name.toLowerCase().replace(/[_ ]/g,'').replace(/[013457]/g,d=>({0:'o',1:'i',3:'e',4:'a',5:'s',7:'t'})[d])))fail(400,'Pick a different nickname.');
 return name;
}
/** Someone without an account (or without a username yet). Their browser keeps a random token, so they stay the same player. */
async function visitor(request,env,db,who){
 if(!/^[a-f0-9]{32}$/.test(who.guest))fail(400,'Invalid request.');
 const net=(await keyed('ip:'+(request.headers.get('cf-connecting-ip')||'local'),env.SAVE_VAULT_PEPPER)).slice(0,24);
 await limit(db,'match-guest:'+net,900,15*MINUTE);
 return {guest:true,net,me:'guest:'+(await keyed('guest:'+who.guest,env.SAVE_VAULT_PEPPER)).slice(0,32)};
}
/** A visitor's nickname, which can't be the username of a real account. */
async function guestName(db,v){
 const name=nickname(v);if(await db.prepare('SELECT 1 AS ok FROM arcade_profiles WHERE username=? COLLATE NOCASE').bind(name).first())fail(409,'That name belongs to an arcade account. Pick another one.');
 return name;
}
async function session(request,env,who={}){
 const url=new URL(request.url),db=env.DB;
 if(!db||!env.SAVE_VAULT_PEPPER)fail(503,'Multiplayer is temporarily unavailable. Try again soon.');
 if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))fail(403,'Open the game from the arcade itself.');
 await ensure(db);
 let me=null;try{me=(await sessionVault(request,db)).id;}catch(e){if(e.status!==401||!who.guest)throw e;}
 const self=me&&await db.prepare('SELECT username FROM arcade_profiles WHERE vault_id=?').bind(me).first();
 if(!self&&who.guest)return {url,db,...await visitor(request,env,db,who),name:null};
 if(!self)fail(404,'Choose a username first.');
 return {url,db,me,name:self.username};
}
/** The room, if it is public, or this player hosts it or was invited (and is still the host's friend). */
async function entry(db,code,me){
 const room=isCode(code)?await db.prepare('SELECT code,game,host FROM arcade_rooms WHERE code=? AND expires_at>?').bind(code,Date.now()).first():null;
 if(!room)fail(404,'That match has ended. Ask your friend for a new invite.');
 if(room.host!==me&&!PUBLIC_GAMES.has(room.game)){
  const asked=await db.prepare('SELECT 1 AS ok FROM arcade_room_guests WHERE code=? AND vault_id=?').bind(code,me).first();
  if(!asked||(await friendship(db,me,room.host))?.status!=='friends')fail(403,'You need an invite from the host to join this match.');
 }
 return room;
}

export async function handleMatch(request,env){
 try{
  if(request.method!=='POST')fail(405,'Unsupported request.');
  const data=await body(request,2048);if(!data||typeof data!=='object')fail(400,'Invalid request.');
  const {url,db,me,name:known,guest,net}=await session(request,env,data),action=url.pathname.split('/').pop(),now=Date.now();let name=known;
  if(action==='who')return reply({name,account:!guest});
  if(action==='nickname'){if(!guest)return reply({name});return reply({name:await guestName(db,data.name)});}
  if(guest){
   if(action==='create'&&!PUBLIC_GAMES.has(data.game)||action==='invite')fail(401,'Enter your save password to reconnect.');
   if(action==='create'){name=await guestName(db,data.name);await limit(db,'match-create:'+net,40,HOUR);}
  }
  if(action==='create'){
   if(typeof data.game!=='string'||!MATCH_GAMES.has(data.game))fail(400,'That game has no multiplayer yet.');
   await limit(db,'match-create:'+me,30,HOUR);
   // One open room per host, and nothing kept after it expires.
   const old='SELECT code FROM arcade_rooms WHERE host=?1 OR expires_at<=?2';
   await db.batch([db.prepare(`DELETE FROM arcade_room_guests WHERE code IN (${old})`).bind(me,now),db.prepare(`DELETE FROM arcade_open_rooms WHERE code IN (${old}) OR seen_at<?2-${HOUR}`).bind(me,now),db.prepare('DELETE FROM arcade_rooms WHERE host=?1 OR expires_at<=?2').bind(me,now)]);
   const code=newCode();
   await db.prepare('INSERT INTO arcade_rooms (code,game,host,expires_at) VALUES (?,?,?,?)').bind(code,data.game,me,now+LIFE).run();
   if(PUBLIC_GAMES.has(data.game))await db.prepare('INSERT INTO arcade_open_rooms (code,game,host_name,place,level,wave,players,seen_at) VALUES (?,?,?,?,?,?,?,?)').bind(code,data.game,name,word(data.place),word(data.level),0,1,now).run();
   return reply({code,name});
  }
  if(action==='open'){
   if(!PUBLIC_GAMES.has(data.game))fail(400,'That game has no public rooms.');
   await limit(db,'match-open:'+me,300,15*MINUTE);
   const rows=(await db.prepare('SELECT o.code,o.host_name,o.place,o.level,o.wave,o.players,r.host FROM arcade_open_rooms o JOIN arcade_rooms r ON r.code=o.code WHERE o.game=? AND o.seen_at>? AND r.expires_at>? ORDER BY o.players DESC,o.seen_at DESC LIMIT 30').bind(data.game,now-FRESH,now).all()).results,size=PUBLIC_GAMES.get(data.game);
   return reply({size,rooms:rows.filter(r=>r.host!==me).map(r=>({code:r.code,host:r.host_name,place:r.place,level:r.level,wave:r.wave,players:r.players}))});
  }
  if(action==='status'||action==='close'){
   const room=await entry(db,data.code,me);if(room.host!==me||!PUBLIC_GAMES.has(room.game))fail(403,'Only the host can do that.');
   if(action==='close'){await db.batch([db.prepare('DELETE FROM arcade_open_rooms WHERE code=?').bind(room.code),db.prepare('DELETE FROM arcade_rooms WHERE code=?').bind(room.code)]);return reply({ok:true});}
   await limit(db,'match-status:'+me,240,15*MINUTE);
   await db.prepare('UPDATE arcade_open_rooms SET place=?,level=?,wave=?,players=?,seen_at=? WHERE code=?').bind(word(data.place),word(data.level),count(data.wave,9999),Math.max(1,count(data.players,PUBLIC_GAMES.get(room.game))),now,room.code).run();
   return reply({ok:true});
  }
  if(action==='join'){const room=await entry(db,data.code,me);return reply({ok:true,host:room.host===me,game:room.game});}
  if(action==='invite'){
   const room=await entry(db,data.code,me);if(room.host!==me)fail(403,'Only the host can invite.');if(PUBLIC_GAMES.has(room.game))fail(400,'This room is public. Anyone can join it from the game.');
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
  const params=new URL(request.url).searchParams,{url,db,me,name:known,guest}=await session(request,env,{guest:params.get('guest')||undefined});
  if(!env.ROOMS)fail(503,'Multiplayer is temporarily unavailable. Try again soon.');
  await limit(db,'match-socket:'+me,120,15*MINUTE);
  const room=await entry(db,url.searchParams.get('code'),me),name=guest?await guestName(db,params.get('name')):known;
  const headers=new Headers({upgrade:'websocket','x-room-player':me,'x-room-name':name,'x-room-host':room.host===me?'1':'0'});
  if(PUBLIC_GAMES.has(room.game))headers.set('x-room-size',String(PUBLIC_GAMES.get(room.game)));
  return env.ROOMS.get(env.ROOMS.idFromName(room.code)).fetch(new Request('https://room/socket',{headers}));
 }catch(e){if(!e.status)console.error('match socket',e);return reply({message:e.status?e.message:'Multiplayer is temporarily unavailable. Try again soon.'},e.status||503);}
}
