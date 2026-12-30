// Social: friends, friend requests, direct messages, group chats and game invites.
// Like profiles, this lives under /api/saves/* because the save session cookie is limited to that
// path. People are only ever identified to the browser by username; vault ids never leave the server.
import {levelInfo,currentPfp,usernameKey} from '../public/rewards-model.js';
import {fail,reply,body,limit,sessionVault} from './save-vault.mjs';
import {ensureProfiles} from './profiles.mjs';
import {ring} from './inbox.mjs';
import {newId,isId,rude} from './studio-store.mjs';
import {handleTrades,tradeStatus,tradeSummary,TRADE_SCHEMA} from './card-trades.mjs';

export const MAX_MESSAGE=1000,MAX_GROUP=32,MAX_FRIENDS=200,PAGE=50;
const MINUTE=60*1000,HOUR=60*MINUTE;

const SCHEMA=[
 // One row per pair, with the smaller vault id always in "a".
 `CREATE TABLE IF NOT EXISTS social_friends(a TEXT NOT NULL,b TEXT NOT NULL,status TEXT NOT NULL,requester TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(a,b))`,
 `CREATE INDEX IF NOT EXISTS social_friends_b ON social_friends(b)`,
 `CREATE TABLE IF NOT EXISTS social_chats(id TEXT PRIMARY KEY NOT NULL,kind TEXT NOT NULL,name TEXT NOT NULL DEFAULT '',dm_key TEXT UNIQUE,owner TEXT,created_at INTEGER NOT NULL)`,
 // since_id: members only see what was said after they joined. read_id: the newest message they have seen.
 `CREATE TABLE IF NOT EXISTS social_members(chat_id TEXT NOT NULL,vault_id TEXT NOT NULL,joined_at INTEGER NOT NULL,since_id INTEGER NOT NULL DEFAULT 0,read_id INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(chat_id,vault_id))`,
 `CREATE INDEX IF NOT EXISTS social_members_vault ON social_members(vault_id)`,
 `CREATE TABLE IF NOT EXISTS social_messages(id INTEGER PRIMARY KEY AUTOINCREMENT,chat_id TEXT NOT NULL,vault_id TEXT NOT NULL,kind TEXT NOT NULL,body TEXT NOT NULL,nonce TEXT NOT NULL,created_at INTEGER NOT NULL,deleted INTEGER NOT NULL DEFAULT 0,UNIQUE(vault_id,nonce))`,
 `CREATE INDEX IF NOT EXISTS social_messages_chat ON social_messages(chat_id,id)`,
 ...TRADE_SCHEMA
];
const ready=new WeakSet();
export async function ensureSocial(db){
 if(ready.has(db))return;
 await ensureProfiles(db);
 await db.batch(SCHEMA.map(sql=>db.prepare(sql)));
 ready.add(db);
}

const pair=(x,y)=>x<y?[x,y]:[y,x];
const rows=r=>r?.results||[];
const person=r=>({username:r.username,avatar:currentPfp(r.avatar),level:levelInfo(r.xp).level});
export const friendship=(db,x,y)=>db.prepare('SELECT status,requester FROM social_friends WHERE a=? AND b=?').bind(...pair(x,y)).first();
export async function find(db,username){
 if(typeof username!=='string'||!/^[A-Za-z0-9_]{1,16}$/.test(username.trim()))fail(400,'Enter a username: letters, numbers and underscores.');
 const row=await db.prepare('SELECT vault_id,username,avatar,xp,created_at FROM arcade_profiles WHERE username_key=?').bind(usernameKey(username.trim())).first();
 if(!row)fail(404,'Nobody has that username. Check the spelling.');
 return row;
}
const relation=(row,me)=>!row?'none':row.status==='friends'?'friends':row.requester===me?'sent':'received';
async function membership(db,chat,me){
 const row=isId(chat)?await db.prepare('SELECT c.id,c.kind,c.name,c.owner,m.since_id FROM social_members m JOIN social_chats c ON c.id=m.chat_id WHERE m.chat_id=? AND m.vault_id=?').bind(chat,me).first():null;
 if(!row)fail(404,'You’re not in that chat.');
 return row;
}
/** An invite is stored as the game id, plus the match to join if it has one. */
export const invite=(game,room)=>room?game+'#'+room:game;
/** The one-to-one chat between two friends, made if they have none yet. */
export async function openDm(db,me,other,now){
 const key=pair(me,other).join(':');
 await db.prepare(`INSERT INTO social_chats (id,kind,dm_key,created_at) VALUES (?,'dm',?,?) ON CONFLICT DO NOTHING`).bind(newId(16),key,now).run();
 const {id}=await db.prepare('SELECT id FROM social_chats WHERE dm_key=?').bind(key).first();
 await db.batch([me,other].map(v=>db.prepare('INSERT INTO social_members (chat_id,vault_id,joined_at) VALUES (?,?,?) ON CONFLICT DO NOTHING').bind(id,v,now)));
 return id;
}
/** A message row; it also counts as read by whoever sent it. */
export function post(db,chat,vault,kind,text,now,nonce=newId(16)){
 return [
  db.prepare('INSERT INTO social_messages (chat_id,vault_id,kind,body,nonce,created_at) SELECT chat_id,vault_id,?3,?4,?5,?6 FROM social_members WHERE chat_id=?1 AND vault_id=?2 ON CONFLICT(vault_id,nonce) DO NOTHING RETURNING id').bind(chat,vault,kind,text,nonce,now),
  db.prepare('UPDATE social_members SET read_id=COALESCE((SELECT MAX(id) FROM social_messages WHERE chat_id=?1),0) WHERE chat_id=?1 AND vault_id=?2').bind(chat,vault)
 ];
}
const join=(db,chat,vault,now)=>db.prepare('INSERT INTO social_members (chat_id,vault_id,joined_at,since_id,read_id) SELECT ?1,?2,?3,COALESCE(MAX(id),0),COALESCE(MAX(id),0) FROM social_messages WHERE chat_id=?1 ON CONFLICT DO NOTHING').bind(chat,vault,now);
function groupName(value){
 const name=typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
 if(!name)fail(400,'Give the group a name.');
 if(name.length>40)fail(400,'Keep the group name to 40 characters.');
 if(rude(name))fail(400,'Please choose a friendlier group name.');
 return name;
}
/** Usernames to add to a group: each has to be a friend of the person adding them. */
async function friendsNamed(db,me,names){
 const keys=[...new Set((Array.isArray(names)?names:[]).filter(n=>typeof n==='string').map(usernameKey))];
 if(!keys.length)fail(400,'Pick at least one friend.');
 if(keys.length>=MAX_GROUP)fail(400,'Groups can have up to '+MAX_GROUP+' people.');
 const found=rows(await db.prepare(`SELECT p.vault_id,p.username FROM social_friends f JOIN arcade_profiles p ON p.vault_id=CASE WHEN f.a=?1 THEN f.b ELSE f.a END
  WHERE (f.a=?1 OR f.b=?1) AND f.status='friends' AND p.username_key IN (SELECT value FROM json_each(?2))`).bind(me,JSON.stringify(keys)).all());
 if(found.length!==keys.length)fail(403,'You can only add your friends to a group.');
 return found;
}

function messageRow(r,me,games){
 const gone=!!r.deleted,[game,room]=r.kind==='invite'?r.body.split('#'):[];
 return {id:r.id,from:r.username,mine:r.vault_id===me,kind:gone?'deleted':r.kind,text:gone||r.kind==='invite'?'':r.body,at:r.created_at,...(!gone&&r.kind==='invite'?{game:{id:game,title:games.get(game)?.title||'a game',...(room?{room}:{})}}:{})};
}
async function messages(db,chat,me,games,before){
 const list=rows(await db.prepare(`SELECT m.id,m.vault_id,m.kind,m.body,m.created_at,m.deleted,p.username FROM social_messages m JOIN arcade_profiles p ON p.vault_id=m.vault_id
  WHERE m.chat_id=? AND m.id>? AND m.id<? ORDER BY m.id DESC LIMIT ?`).bind(chat.id,chat.since_id,before||Number.MAX_SAFE_INTEGER,PAGE+1).all());
 return {more:list.length>PAGE,messages:list.slice(0,PAGE).reverse().map(r=>messageRow(r,me,games))};
}

/** Everything the Social pages show: friends and what they're playing, requests, and the chat list. */
async function overview(db,me,games,now){
 const [people,online,chats,members,waiting,answered]=await db.batch([
  db.prepare(`SELECT p.vault_id,p.username,p.avatar,p.xp,f.status,f.requester,f.created_at FROM social_friends f JOIN arcade_profiles p ON p.vault_id=CASE WHEN f.a=?1 THEN f.b ELSE f.a END WHERE f.a=?1 OR f.b=?1`).bind(me),
  db.prepare('SELECT l.vault_id,MAX(p.game_id) AS game_id FROM arcade_presence p JOIN arcade_presence_profiles l ON l.session_id=p.session_id WHERE p.expires_at>? GROUP BY l.vault_id').bind(now),
  db.prepare(`SELECT c.id,c.kind,c.name,c.owner,c.created_at AS made_at,
    m.id AS last_id,m.vault_id,m.kind AS last_kind,m.body,m.created_at,m.deleted,p.username,
    (SELECT COUNT(*) FROM (SELECT 1 FROM social_messages u WHERE u.chat_id=c.id AND u.id>me.read_id AND u.id>me.since_id AND u.vault_id<>?1 AND u.kind<>'system' AND u.deleted=0 LIMIT 100)) AS unread
   FROM social_members me JOIN social_chats c ON c.id=me.chat_id
   LEFT JOIN social_messages m ON m.id=(SELECT MAX(x.id) FROM social_messages x WHERE x.chat_id=c.id AND x.id>me.since_id)
   LEFT JOIN arcade_profiles p ON p.vault_id=m.vault_id
   WHERE me.vault_id=?1`).bind(me),
  db.prepare(`SELECT mm.chat_id,mm.vault_id,mm.read_id,p.username,p.avatar,p.xp FROM social_members mm JOIN arcade_profiles p ON p.vault_id=mm.vault_id
   WHERE mm.chat_id IN (SELECT chat_id FROM social_members WHERE vault_id=?) ORDER BY mm.joined_at,mm.rowid`).bind(me),
  ...tradeStatus(db,me,now)
 ]);
 const here=new Map(rows(online).map(r=>[r.vault_id,r.game_id]));
 const status=id=>({online:here.has(id),game:here.get(id)?{id:here.get(id),title:games.get(here.get(id))?.title||'a game'}:null});
 const friends=[],incoming=[],outgoing=[],mates=new Set();
 for(const r of rows(people)){
  // What someone is playing is only shown to friends here.
  if(r.status==='friends'){mates.add(r.vault_id);friends.push({...person(r),...status(r.vault_id),since:r.created_at});}
  else(r.requester===me?outgoing:incoming).push({...person(r),at:r.created_at});
 }
 const byChat=new Map();
 for(const r of rows(members)){if(!byChat.has(r.chat_id))byChat.set(r.chat_id,[]);byChat.get(r.chat_id).push(r);}
 const list=rows(chats).map(c=>{
  const all=byChat.get(c.id)||[],other=c.kind==='dm'?all.find(m=>m.vault_id!==me):null;
  return {
   id:c.id,kind:c.kind,name:other?other.username:c.name,owner:c.owner===me,canSend:c.kind==='group'||!!other&&mates.has(other.vault_id),
   members:all.map(m=>({...person(m),you:m.vault_id===me,owner:m.vault_id===c.owner,friend:mates.has(m.vault_id),readId:m.read_id})),
   unread:c.unread,last:c.last_id?messageRow({...c,id:c.last_id,kind:c.last_kind},me,games):null,at:c.created_at||c.made_at
  };
 }).sort((x,y)=>y.at-x.at||(y.last?.id||0)-(x.last?.id||0));
 friends.sort((x,y)=>Number(!!y.game)-Number(!!x.game)||Number(y.online)-Number(x.online)||x.username.localeCompare(y.username));
 for(const l of [incoming,outgoing])l.sort((x,y)=>y.at-x.at);
 return {friends,incoming,outgoing,chats:list,trades:tradeSummary(waiting,answered)};
}

/** games: every game that can appear in a status. invitable: ids that can be sent as an invite. */
export async function handleSocial(request,env,{games,invitable}){
 try{
  const url=new URL(request.url),action=url.pathname.split('/').pop(),db=env.DB,now=Date.now();
  if(!db||!env.SAVE_VAULT_PEPPER)fail(503,'Social is temporarily unavailable. Try again soon.');
  if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))fail(403,'Open Social from the arcade itself.');
  await ensureSocial(db);
  const me=(await sessionVault(request,db)).id;
  const self=await db.prepare('SELECT username FROM arcade_profiles WHERE vault_id=?').bind(me).first();
  if(!self)fail(404,'Choose a username first.');
  const everything=async extra=>reply({...await overview(db,me,games,now),...extra});

  const tradeTools={limit,find,friendship,person,newId};
  if(request.method==='GET'){
   if(action==='trades'||action==='trade-binder')return reply(await handleTrades(action,db,me,{username:url.searchParams.get('username')},now,tradeTools));
   if(action==='sync'){
    // A chat that is gone (left, or removed from it) must not stop the rest from loading.
    const id=url.searchParams.get('chat'),chat=id?await membership(db,id,me).catch(e=>{if(e.status===404)return null;throw e;}):null;
    return everything(chat?{open:{id:chat.id,...await messages(db,chat,me,games)}}:{});
   }
   if(action==='history'){
    const before=Number(url.searchParams.get('before'));if(!Number.isSafeInteger(before)||before<1)fail(400,'Invalid request.');
    return reply(await messages(db,await membership(db,url.searchParams.get('chat'),me),me,games,before));
   }
   fail(404,'Unknown social action.');
  }
  if(request.method!=='POST')fail(405,'Unsupported request.');
  const data=await body(request,16384);if(!data||typeof data!=='object')fail(400,'Invalid request.');

  if(action.startsWith('trade-'))return reply(await handleTrades(action,db,me,data,now,tradeTools));

  // ---------- Friends ----------
  if(action==='lookup'){
   await limit(db,'social-lookup:'+me,60,15*MINUTE);
   const who=await find(db,data.username);
   return reply({person:{...person(who),since:who.created_at,relation:who.vault_id===me?'self':relation(await friendship(db,me,who.vault_id),me)}});
  }
  if(action==='request'){
   const who=await find(db,data.username),id=who.vault_id;
   if(id===me)fail(400,'That’s you!');
   const [a,b]=pair(me,id);
   await limit(db,'social-request:'+me,30,HOUR);
   // Nobody can be pestered by the same person over and over.
   await limit(db,'social-pair:'+me+':'+id,3,24*HOUR);
   const count=await db.prepare('SELECT COUNT(*) AS n FROM social_friends WHERE (a=?1 OR b=?1) AND (status=\'friends\' OR requester=?1)').bind(me).first();
   if(count.n>=MAX_FRIENDS)fail(409,'Your friends list is full.');
   // Asking someone who already asked you makes you friends straight away.
   await db.prepare(`INSERT INTO social_friends (a,b,status,requester,created_at) VALUES (?1,?2,'pending',?3,?4)
    ON CONFLICT(a,b) DO UPDATE SET status='friends',created_at=excluded.created_at WHERE social_friends.status='pending' AND social_friends.requester<>excluded.requester`).bind(a,b,me,now).run();
   return everything({relation:relation(await friendship(db,me,id),me)});
  }
  if(action==='accept'){
   const who=await find(db,data.username);
   const done=await db.prepare(`UPDATE social_friends SET status='friends',created_at=? WHERE a=? AND b=? AND status='pending' AND requester=? RETURNING a`).bind(now,...pair(me,who.vault_id),who.vault_id).first();
   if(!done&&(await friendship(db,me,who.vault_id))?.status!=='friends')fail(404,'That request was taken back.');
   return everything();
  }
  // Decline a request, take one back, or remove a friend.
  if(action==='remove'){
   const who=await find(db,data.username);
   await db.prepare('DELETE FROM social_friends WHERE a=? AND b=?').bind(...pair(me,who.vault_id)).run();
   return everything();
  }

  // ---------- Chats ----------
  if(action==='dm'){
   const who=await find(db,data.username);
   if((await friendship(db,me,who.vault_id))?.status!=='friends')fail(403,'You can only message friends.');
   return everything({chat:await openDm(db,me,who.vault_id,now)});
  }
  if(action==='group'){
   const name=groupName(data.name),people=await friendsNamed(db,me,data.members),id=newId(16);
   await limit(db,'social-group:'+me,10,HOUR);
   await db.batch([
    db.prepare(`INSERT INTO social_chats (id,kind,name,owner,created_at) VALUES (?,'group',?,?,?)`).bind(id,name,me,now),
    join(db,id,me,now),...people.map(p=>join(db,id,p.vault_id,now)),
    ...post(db,id,me,'system',self.username+' created the group “'+name+'”',now)
   ]);
   return everything({chat:id});
  }
  const chat=await membership(db,data.chat,me);
  if(action==='send'){
   const invite=data.game!==undefined;let text;
   if(invite){if(typeof data.game!=='string'||!invitable.has(data.game))fail(400,'That game can’t be sent as an invite.');text=data.game;}
   else{
    text=typeof data.text==='string'?data.text.replace(/\r\n?/g,'\n').trim():'';
    if(!text)fail(400,'Write a message first.');
    if(text.length>MAX_MESSAGE)fail(400,'Keep messages to '+MAX_MESSAGE.toLocaleString('en-US')+' characters.');
    if(rude(text))fail(400,'Please keep it friendly.');
   }
   if(typeof data.nonce!=='string'||!/^[a-z0-9-]{8,40}$/i.test(data.nonce))fail(400,'Invalid request.');
   if(chat.kind==='dm'){
    const other=await db.prepare('SELECT vault_id FROM social_members WHERE chat_id=? AND vault_id<>?').bind(chat.id,me).first();
    if(!other||(await friendship(db,me,other.vault_id))?.status!=='friends')fail(403,'You can only message friends.');
   }
   await limit(db,'social-send:'+me,60,MINUTE);
   await db.batch(post(db,chat.id,me,invite?'invite':'text',text,now,data.nonce));
   await ring(env,rows(await db.prepare('SELECT vault_id FROM social_members WHERE chat_id=? AND vault_id<>?').bind(chat.id,me).all()).map(r=>r.vault_id));
   const sent=await db.prepare('SELECT m.id,m.vault_id,m.kind,m.body,m.created_at,m.deleted,p.username FROM social_messages m JOIN arcade_profiles p ON p.vault_id=m.vault_id WHERE m.vault_id=? AND m.nonce=?').bind(me,data.nonce).first();
   return reply({message:messageRow(sent,me,games)});
  }
  if(action==='read'){
   if(!Number.isSafeInteger(data.id)||data.id<1)fail(400,'Invalid request.');
   await db.prepare('UPDATE social_members SET read_id=MAX(read_id,MIN(?3,COALESCE((SELECT MAX(id) FROM social_messages WHERE chat_id=?1),0))) WHERE chat_id=?1 AND vault_id=?2').bind(chat.id,me,data.id).run();
   return reply({ok:true});
  }
  if(action==='delete'){
   const gone=await db.prepare(`UPDATE social_messages SET deleted=1,body='' WHERE id=? AND chat_id=? AND vault_id=? AND kind<>'system' RETURNING id`).bind(Number(data.id)||0,chat.id,me).first();
   if(!gone)fail(404,'That message can’t be deleted.');
   return reply({ok:true});
  }
  if(chat.kind!=='group')fail(400,'That only works in a group.');
  if(action==='leave'){
   const next=await db.prepare('SELECT vault_id FROM social_members WHERE chat_id=? AND vault_id<>? ORDER BY joined_at,rowid LIMIT 1').bind(chat.id,me).first();
   await db.batch(next?[
    ...post(db,chat.id,me,'system',self.username+' left',now),
    db.prepare('UPDATE social_chats SET owner=? WHERE id=? AND owner=?').bind(next.vault_id,chat.id,me),
    db.prepare('DELETE FROM social_members WHERE chat_id=? AND vault_id=?').bind(chat.id,me)
   ]:['social_messages WHERE chat_id','social_members WHERE chat_id','social_chats WHERE id'].map(t=>db.prepare('DELETE FROM '+t+'=?').bind(chat.id)));
   return everything();
  }
  if(action==='add'){
   const people=await friendsNamed(db,me,data.members);
   await limit(db,'social-add:'+me,60,HOUR);
   const current=rows(await db.prepare('SELECT vault_id FROM social_members WHERE chat_id=?').bind(chat.id).all()).map(r=>r.vault_id),fresh=people.filter(p=>!current.includes(p.vault_id));
   if(!fresh.length)fail(409,'They’re already in the group.');
   if(current.length+fresh.length>MAX_GROUP)fail(400,'Groups can have up to '+MAX_GROUP+' people.');
   await db.batch([...fresh.map(p=>join(db,chat.id,p.vault_id,now)),...post(db,chat.id,me,'system',self.username+' added '+fresh.map(p=>p.username).join(', '),now)]);
   return everything();
  }
  if(action==='rename'||action==='kick'){
   if(chat.owner!==me)fail(403,'Only the group’s owner can do that.');
   if(action==='rename'){
    const name=groupName(data.name);if(name===chat.name)return everything();
    await limit(db,'social-rename:'+me,20,HOUR);
    await db.batch([db.prepare('UPDATE social_chats SET name=? WHERE id=?').bind(name,chat.id),...post(db,chat.id,me,'system',self.username+' renamed the group to “'+name+'”',now)]);
    return everything();
   }
   const who=await find(db,data.username);if(who.vault_id===me)fail(400,'Use Leave group instead.');
   const gone=await db.prepare('DELETE FROM social_members WHERE chat_id=? AND vault_id=? RETURNING vault_id').bind(chat.id,who.vault_id).first();
   if(!gone)fail(404,'They’re not in the group.');
   await db.batch(post(db,chat.id,me,'system',self.username+' removed '+who.username,now));
   return everything();
  }
  fail(404,'Unknown social action.');
 }catch(e){if(!e.status)console.error('social',e);return reply({message:e.status?e.message:'Social is temporarily unavailable. Try again soon.'},e.status||503);}
}
