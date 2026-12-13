// Login log for the owner: who signed in to their save password, when, and on what kind of device.
// Events: 'new' (made a save password), 'login' (signed in on a device), 'visit' (came back while
// still signed in; at most one every 30 minutes per person). No IP addresses are stored, and
// entries older than 90 days are removed. Only the Admin tab password can read the log.
import {isAdmin} from './admin-auth.mjs';
import {currentPfp} from '../public/rewards-model.js';

const SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_login_log(id INTEGER PRIMARY KEY AUTOINCREMENT,vault_id TEXT NOT NULL,kind TEXT NOT NULL,device TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS arcade_login_log_time ON arcade_login_log(created_at DESC,id DESC)`,
 `CREATE INDEX IF NOT EXISTS arcade_login_log_vault ON arcade_login_log(vault_id,kind,created_at)`
];
export const VISIT_GAP=30*60*1000,KEEP=90*86400000;
const ready=new WeakSet();
async function ensure(db){if(ready.has(db))return;await db.batch(SCHEMA.map(sql=>db.prepare(sql)));ready.add(db);}

/** "Chrome on Windows" from a user agent. */
export function deviceLabel(ua=''){
 const browser=/Edg\//.test(ua)?'Edge':/OPR\/|Opera/.test(ua)?'Opera':/Firefox\//.test(ua)?'Firefox':/CriOS|Chrome\//.test(ua)?'Chrome':/Safari\//.test(ua)?'Safari':'';
 const os=/iPhone|iPod/.test(ua)?'iPhone':/iPad/.test(ua)?'iPad':/Android/.test(ua)?'Android':/CrOS/.test(ua)?'Chromebook':/Windows/.test(ua)?'Windows':/Mac OS X|Macintosh/.test(ua)?'Mac':/Linux/.test(ua)?'Linux':'';
 return browser&&os?browser+' on '+os:browser||os||'Unknown device';
}

/** Records a sign-in event. Never throws: a log problem must not stop anyone from signing in. */
export async function recordLogin(db,vaultId,kind,request,now=Date.now()){
 try{
  await ensure(db);
  const device=deviceLabel(request.headers.get('user-agent')||'');
  const insert=kind==='visit'
   ?db.prepare(`INSERT INTO arcade_login_log (vault_id,kind,device,created_at) SELECT ?1,'visit',?2,?3 WHERE NOT EXISTS (SELECT 1 FROM arcade_login_log WHERE vault_id=?1 AND created_at>?4)`).bind(vaultId,device,now,now-VISIT_GAP)
   :db.prepare('INSERT INTO arcade_login_log (vault_id,kind,device,created_at) VALUES (?,?,?,?)').bind(vaultId,kind,device,now);
  const statements=[insert];
  if(Math.random()<0.02)statements.push(db.prepare('DELETE FROM arcade_login_log WHERE created_at<?').bind(now-KEEP));
  await db.batch(statements);
 }catch{}
}

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
const KINDS=new Set(['new','login','visit']);
export async function handleLoginLog(request,env){
 try{
  const url=new URL(request.url),db=env.DB;
  if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))return reply({message:'Open the login log from the arcade itself.'},403);
  if(request.method!=='GET')return reply({message:'Unsupported request.'},405);
  if(!await isAdmin(request,env))return reply({admin:false,message:'Enter the admin password to see the login log.'},401);
  if(!db)return reply({message:'The login log is temporarily unavailable.'},503);
  await ensure(db);
  const kind=KINDS.has(url.searchParams.get('kind'))?url.searchParams.get('kind'):null;
  const before=Number(url.searchParams.get('before'))||Number.MAX_SAFE_INTEGER,limit=50,now=Date.now();
  // Profiles may not exist yet on a fresh database.
  const hasProfiles=await db.prepare(`SELECT 1 AS found FROM sqlite_master WHERE type='table' AND name='arcade_profiles'`).first();
  const who=hasProfiles?'p.username,p.avatar':'NULL AS username,NULL AS avatar',join=hasProfiles?'LEFT JOIN arcade_profiles p ON p.vault_id=l.vault_id':'';
  const [rows,stats]=await db.batch([
   db.prepare(`SELECT l.id,l.vault_id,l.kind,l.device,l.created_at,${who} FROM arcade_login_log l ${join} WHERE l.id<?${kind?' AND l.kind=?':''} ORDER BY l.id DESC LIMIT ${limit+1}`).bind(...(kind?[before,kind]:[before])),
   db.prepare(`SELECT COUNT(DISTINCT CASE WHEN created_at>?1 THEN vault_id END) AS day,COUNT(DISTINCT CASE WHEN created_at>?2 THEN vault_id END) AS week,SUM(kind='new' AND created_at>?2) AS joined FROM arcade_login_log`).bind(now-86400000,now-7*86400000)
  ]);
  const list=(rows.results||[]),s=stats.results?.[0]||{};
  // A short, stable player tag so entries without a username can still be told apart.
  const tag=id=>'#'+String(id).replace(/-/g,'').slice(0,6).toUpperCase();
  return reply({
   admin:true,
   entries:list.slice(0,limit).map(r=>({id:r.id,kind:r.kind,device:r.device,at:r.created_at,username:r.username||null,avatar:r.avatar?currentPfp(r.avatar):null,player:tag(r.vault_id)})),
   more:list.length>limit?list[limit-1].id:null,
   stats:{day:s.day||0,week:s.week||0,joined:s.joined||0}
  });
 }catch{return reply({message:'The login log is temporarily unavailable.'},503);}
}
