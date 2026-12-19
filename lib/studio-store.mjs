// Arcade Studio storage: tables, limits and small helpers shared by lib/studio.mjs and lib/studio-admin.mjs.
// These tables hold projects, published games and player saves. They never reference profile balances.
import {usernameProblem} from '../public/rewards-model.js';
import {fail,keyed} from './save-vault.mjs';
import {OWNER_USERNAME,isOwner} from './arcade-owner.mjs';

export const QUOTA={projects:40,bytes:24*1024*1024,history:20,versions:20,published:40,save:48*1024,saves:400};
export const PAGE=24;
export const STUDIO_SCHEMA=[
 `CREATE TABLE IF NOT EXISTS studio_settings(key TEXT PRIMARY KEY NOT NULL,value TEXT NOT NULL,updated_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS studio_projects(id TEXT PRIMARY KEY NOT NULL,vault_id TEXT NOT NULL,name TEXT NOT NULL,template TEXT NOT NULL,style TEXT NOT NULL,theme TEXT NOT NULL,def TEXT NOT NULL,thumb TEXT NOT NULL DEFAULT '',bytes INTEGER NOT NULL,rev INTEGER NOT NULL DEFAULT 1,remix_of TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS studio_projects_owner ON studio_projects(vault_id,updated_at)`,
 `CREATE TABLE IF NOT EXISTS studio_history(id TEXT PRIMARY KEY NOT NULL,project_id TEXT NOT NULL,label TEXT NOT NULL DEFAULT '',def TEXT NOT NULL,bytes INTEGER NOT NULL,created_at INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS studio_history_project ON studio_history(project_id,created_at)`,
 `CREATE TABLE IF NOT EXISTS studio_games(id TEXT PRIMARY KEY NOT NULL,project_id TEXT NOT NULL UNIQUE,vault_id TEXT NOT NULL,title TEXT NOT NULL,about TEXT NOT NULL,genre TEXT NOT NULL,tags TEXT NOT NULL DEFAULT '',thumb TEXT NOT NULL,remix INTEGER NOT NULL DEFAULT 0,status TEXT NOT NULL DEFAULT 'live',note TEXT NOT NULL DEFAULT '',version INTEGER NOT NULL,latest INTEGER NOT NULL,featured INTEGER NOT NULL DEFAULT 0,plays INTEGER NOT NULL DEFAULT 0,likes INTEGER NOT NULL DEFAULT 0,dislikes INTEGER NOT NULL DEFAULT 0,favorites INTEGER NOT NULL DEFAULT 0,remix_of TEXT,created_at INTEGER NOT NULL,updated_at INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS studio_games_status ON studio_games(status,created_at)`,
 `CREATE INDEX IF NOT EXISTS studio_games_owner ON studio_games(vault_id,created_at)`,
 `CREATE TABLE IF NOT EXISTS studio_versions(game_id TEXT NOT NULL,num INTEGER NOT NULL,title TEXT NOT NULL,def TEXT NOT NULL,bytes INTEGER NOT NULL,note TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,PRIMARY KEY(game_id,num))`,
 `CREATE TABLE IF NOT EXISTS studio_ratings(game_id TEXT NOT NULL,vault_id TEXT NOT NULL,vote INTEGER NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(game_id,vault_id))`,
 `CREATE TABLE IF NOT EXISTS studio_favorites(vault_id TEXT NOT NULL,game_id TEXT NOT NULL,created_at INTEGER NOT NULL,PRIMARY KEY(vault_id,game_id))`,
 `CREATE INDEX IF NOT EXISTS studio_favorites_game ON studio_favorites(game_id)`,
 `CREATE TABLE IF NOT EXISTS studio_recent(vault_id TEXT NOT NULL,game_id TEXT NOT NULL,played_at INTEGER NOT NULL,PRIMARY KEY(vault_id,game_id))`,
 `CREATE TABLE IF NOT EXISTS studio_plays(game_id TEXT NOT NULL,visitor TEXT NOT NULL,slot INTEGER NOT NULL,PRIMARY KEY(game_id,visitor,slot))`,
 `CREATE INDEX IF NOT EXISTS studio_plays_slot ON studio_plays(slot)`,
 `CREATE TABLE IF NOT EXISTS studio_daily(game_id TEXT NOT NULL,day INTEGER NOT NULL,plays INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(game_id,day))`,
 `CREATE TABLE IF NOT EXISTS studio_comments(id TEXT PRIMARY KEY NOT NULL,game_id TEXT NOT NULL,vault_id TEXT NOT NULL,text TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'live',created_at INTEGER NOT NULL)`,
 `CREATE INDEX IF NOT EXISTS studio_comments_game ON studio_comments(game_id,created_at)`,
 `CREATE INDEX IF NOT EXISTS studio_comments_author ON studio_comments(vault_id,created_at)`,
 `CREATE TABLE IF NOT EXISTS studio_saves(game_id TEXT NOT NULL,vault_id TEXT NOT NULL,data TEXT NOT NULL,version INTEGER NOT NULL,updated_at INTEGER NOT NULL,PRIMARY KEY(game_id,vault_id))`,
 `CREATE INDEX IF NOT EXISTS studio_saves_vault ON studio_saves(vault_id)`,
 `CREATE TABLE IF NOT EXISTS studio_reports(id TEXT PRIMARY KEY NOT NULL,game_id TEXT NOT NULL,comment_id TEXT NOT NULL DEFAULT '',vault_id TEXT NOT NULL,reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'open',created_at INTEGER NOT NULL,UNIQUE(game_id,comment_id,vault_id))`,
 `CREATE TABLE IF NOT EXISTS studio_restrictions(vault_id TEXT PRIMARY KEY NOT NULL,reason TEXT NOT NULL,created_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS studio_admin_log(id TEXT PRIMARY KEY NOT NULL,action TEXT NOT NULL,target TEXT NOT NULL,detail TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL)`
];
const ready=new WeakSet();
/** Adds the studio's own tables when they are missing. It never changes or removes anything that exists. */
export async function ensureStudio(db){if(ready.has(db))return;await db.batch(STUDIO_SCHEMA.map(sql=>db.prepare(sql)));ready.add(db);}

const LETTERS='abcdefghijkmnpqrstuvwxyz23456789';
export const newId=(n=12)=>{let s='';while(s.length<n)for(const v of crypto.getRandomValues(new Uint8Array(n)))if(s.length<n)s+=LETTERS[v%32];return s;};
export const isId=v=>typeof v==='string'&&/^[a-z0-9]{8,20}$/.test(v);
export const needId=(v,what='game')=>isId(v)?v:fail(400,'That '+what+' could not be found.');
export const bytesOf=s=>new TextEncoder().encode(s).length;
export const one=r=>r?.results?.[0]||null;

const FINE=new Set(['cocktail','cocktails','cockatoo','cockroach','cockroaches','hickory']);
/** The same good-manners word list usernames use, applied to every word of a title, description or comment. */
export function rude(text){
 const bad=w=>/friendlier/.test(usernameProblem(w));
 const words=String(text).normalize('NFKD').replace(/[\u0300-\u036f]/g,'').split(/[^A-Za-z0-9_]+/).filter(w=>w.length>2&&/[A-Za-z]/.test(w)&&!FINE.has(w.toLowerCase()));
 for(const w of words)for(let i=0;i===0||i+3<w.length;i+=10)if(bad(w.slice(i,i+16)))return true;
 return (String(text).toLowerCase().match(/\b(?:[a-z][\s.*_-]+){3,}[a-z]\b/g)||[]).some(s=>bad(s.replace(/[^a-z]/g,'').slice(0,16)));
}
export const hasLink=text=>/(https?:|www\.|\b[a-z0-9-]+\.(com|net|org|gg|io|xyz|ru|co|app|dev|link|me|tv)\b)/i.test(text);

/** Who is asking, and whether the studio is open to them. Until it is released, only the arcade owner gets in. */
export async function visitor(request,env,vault){
 const db=env.DB,q=[db.prepare("SELECT value FROM studio_settings WHERE key='release'")];
 if(vault)q.push(db.prepare('SELECT username,username_key,avatar FROM arcade_profiles WHERE vault_id=?').bind(vault.id),db.prepare('SELECT reason FROM studio_restrictions WHERE vault_id=?').bind(vault.id));
 const r=await db.batch(q),released=one(r[0])?.value==='public',profile=one(r[1]),restricted=one(r[2]),admin=await isOwner(request,env),owner=admin||profile?.username_key===OWNER_USERNAME;
 return {vault:vault?.id||null,name:profile?.username||'',avatar:profile?.avatar||'default',released,owner,admin,open:released||owner,restricted:restricted?restricted.reason||'Your account cannot publish or comment right now.':''};
}
export const needVault=w=>w.vault||fail(401,'Sign in with your save password first.');
export const needName=w=>{needVault(w);if(!w.name)fail(403,'Choose a username on your profile first.');return w.vault;};
export const needGoodStanding=w=>{needName(w);if(w.restricted)fail(403,w.restricted);return w.vault;};
export const networkKey=async(request,env)=>(await keyed('ip:'+(request.headers.get('cf-connecting-ip')||'local'),env.SAVE_VAULT_PEPPER)).slice(0,24);
export const parse=(s,def=null)=>{try{return JSON.parse(s);}catch{return def;}};
/** What anyone may see about a game. No account ids, only the creator's public username. */
export const card=r=>({id:r.id,title:r.title,about:r.about,genre:r.genre,tags:r.tags?r.tags.split('|').filter(Boolean):[],thumb:parse(r.thumb,{}),remix:!!r.remix,version:r.version,featured:!!r.featured,plays:r.plays,likes:r.likes,dislikes:r.dislikes,favorites:r.favorites,creator:r.creator||'Unknown',avatar:r.avatar||'default',createdAt:r.created_at,updatedAt:r.updated_at,...(r.status&&r.status!=='live'?{status:r.status}:{})});
export const GAME_COLS='g.id,g.title,g.about,g.genre,g.tags,g.thumb,g.remix,g.status,g.version,g.featured,g.plays,g.likes,g.dislikes,g.favorites,g.remix_of,g.created_at,g.updated_at,p.username AS creator,p.avatar AS avatar';
export const GAME_FROM='studio_games g LEFT JOIN arcade_profiles p ON p.vault_id=g.vault_id';
