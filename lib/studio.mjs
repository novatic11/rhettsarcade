// Arcade Studio API, served from /api/saves/studio/* so the save session cookie reaches it.
// Every game definition is rebuilt from known fields (cleanGame) before it is stored or served. Nothing here can
// read or change arcade balances, XP, shop items or another game's saves.
import {cleanGame,cleanText,cleanThumb,cleanTags,checkGame} from '../public/studio/engine/validate.js';
import {LIMITS,TEMPLATES} from '../public/studio/engine/kit.js';
import {fail,reply,body,limit,keyed,sessionVault} from './save-vault.mjs';
import {ensureProfiles} from './profiles.mjs';
import {QUOTA,PAGE,ensureStudio,newId,needId,bytesOf,one,rude,hasLink,visitor,needVault,needName,needGoodStanding,networkKey,parse,card,GAME_COLS,GAME_FROM} from './studio-store.mjs';
import {handleStudioAdmin} from './studio-admin.mjs';

const DAY=86400000,HOUR=3600000,PLAY_SLOT=6*HOUR,HISTORY_GAP=4*60*1000;
const GENRES=new Set(Object.keys(TEMPLATES));
const FULL='Your Arcade Studio storage is full. Delete a project you no longer need.',DOWN='An administrator took this game down.';
const nameOf=v=>cleanText(v,40).trim();
function definition(raw){
 const big='This project is too large to save. Remove some objects, levels or rules.';
 if(JSON.stringify(raw??null).length>LIMITS.bytes*1.5)fail(413,big);
 let def;try{def=cleanGame(raw);}catch{fail(400,'This project could not be read.');}
 const text=JSON.stringify(def),bytes=bytesOf(text);if(bytes>LIMITS.bytes)fail(413,big);
 return {def,text,bytes};
}
const stored=text=>cleanGame(parse(text,{}));
const projectRow=r=>({id:r.id,name:r.name,template:r.template,style:r.style,theme:r.theme,thumb:parse(r.thumb,null),rev:r.rev,bytes:r.bytes,remixOf:r.remix_of||null,createdAt:r.created_at,updatedAt:r.updated_at,game:r.game_id&&r.status!=='deleted'?{id:r.game_id,status:r.status,version:r.version,title:r.title,changed:r.updated_at>r.published_at}:null});
const PROJECT_COLS='x.id,x.name,x.template,x.style,x.theme,x.thumb,x.rev,x.bytes,x.remix_of,x.created_at,x.updated_at,g.id AS game_id,g.status,g.version,g.title,(SELECT created_at FROM studio_versions v WHERE v.game_id=g.id AND v.num=g.latest) AS published_at';
const PROJECT_FROM=' FROM studio_projects x LEFT JOIN studio_games g ON g.project_id=x.id';
async function ownProject(db,w,id,cols='*'){return await db.prepare('SELECT '+cols+' FROM studio_projects WHERE id=? AND vault_id=?').bind(needId(id,'project'),needVault(w)).first()||fail(404,'That project could not be found.');}
async function ownGame(db,w,id){return await db.prepare("SELECT * FROM studio_games WHERE id=? AND vault_id=? AND status!='deleted'").bind(needId(id),needVault(w)).first()||fail(404,'That game could not be found.');}
/** A game this visitor may open: live for everyone, hidden ones only for their creator or an administrator. */
async function liveGame(db,w,id){
 const r=await db.prepare('SELECT g.*,p.username AS creator,p.avatar AS avatar FROM '+GAME_FROM+' WHERE g.id=?').bind(needId(id)).first();
 if(!r||r.status!=='live'&&!w.admin&&(r.vault_id!==w.vault||r.status==='deleted'))fail(404,'That game is not available.');
 return r;
}
/** Room left for this creator. Counts projects, recovery copies and published versions together. */
async function room(db,vault,add=0,newProject=false){
 const r=await db.batch([db.prepare('SELECT COUNT(*) AS n,COALESCE(SUM(bytes),0) AS b FROM studio_projects WHERE vault_id=?').bind(vault),
  db.prepare('SELECT COALESCE(SUM(h.bytes),0) AS b FROM studio_history h JOIN studio_projects x ON x.id=h.project_id WHERE x.vault_id=?').bind(vault),
  db.prepare('SELECT COALESCE(SUM(v.bytes),0) AS b FROM studio_versions v JOIN studio_games g ON g.id=v.game_id WHERE g.vault_id=?').bind(vault)]);
 const n=one(r[0]).n,b=one(r[0]).b+one(r[1]).b+one(r[2]).b;
 if(newProject&&n>=QUOTA.projects)fail(409,'You have '+QUOTA.projects+' projects, which is the limit. Delete one you no longer need.');
 return {projects:n,bytes:b,full:b+add>QUOTA.bytes};
}
const historyInsert=(db,project,text,bytes,label,now)=>[
 db.prepare('INSERT INTO studio_history (id,project_id,label,def,bytes,created_at) VALUES (?,?,?,?,?,?)').bind(newId(),project,label,text,bytes,now),
 db.prepare('DELETE FROM studio_history WHERE project_id=? AND id NOT IN (SELECT id FROM studio_history WHERE project_id=? ORDER BY created_at DESC,rowid DESC LIMIT ?)').bind(project,project,QUOTA.history)];
async function createProject(db,w,{name,raw,thumb='',remixOf=null},now){
 const vault=needName(w);await limit(db,'studio-new:'+vault,40,HOUR);
 const d=definition(raw);if((await room(db,vault,d.bytes,true)).full)fail(409,FULL);
 const id=newId(),title=nameOf(name)||'Untitled game';
 await db.prepare('INSERT INTO studio_projects (id,vault_id,name,template,style,theme,def,thumb,bytes,rev,remix_of,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,1,?,?,?)').bind(id,vault,title,d.def.template,d.def.style,d.def.theme,d.text,thumb,d.bytes,remixOf,now,now).run();
 return {id,name:title,rev:1,updatedAt:now};
}

const SORT={new:'g.created_at DESC',plays:'g.plays DESC,g.created_at DESC',featured:'g.featured DESC,g.created_at DESC',
 // Every game starts from the same small average, so one like can't outrank an established favourite.
 top:'((g.likes+2.5)/(g.likes+g.dislikes+5.0)) DESC,(g.likes+g.dislikes) DESC,g.created_at DESC'};
// Recent plays count more than old ones, and recent likes add to them.
const trend=day=>`((SELECT COALESCE(SUM(d.plays*(8-(${day}-d.day))),0) FROM studio_daily d WHERE d.game_id=g.id AND d.day>${day-7})+(SELECT COUNT(*)*6 FROM studio_ratings r WHERE r.game_id=g.id AND r.vote=1 AND r.updated_at>${(day-7)*DAY})) DESC,g.created_at DESC`;
async function listGames(db,url,now){
 const p=url.searchParams,sort=p.get('sort')||'trending',genre=p.get('genre')||'',q=cleanText(p.get('q')||'',40).trim(),creator=cleanText(p.get('creator')||'',16),tag=cleanTags([p.get('tag')])[0],page=Math.min(200,Math.max(0,Math.floor(Number(p.get('page'))||0)));
 const where=["g.status='live'"],args=[];
 if(GENRES.has(genre)){where.push('g.genre=?');args.push(genre);}
 if(creator){where.push('p.username_key=?');args.push(creator.toLowerCase());}
 if(tag){where.push("('|'||g.tags||'|') LIKE ?");args.push('%|'+tag+'|%');}
 if(q){const like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';where.push("(g.title LIKE ? ESCAPE '\\' OR p.username LIKE ? ESCAPE '\\')");args.push(like,like);}
 if(sort==='featured')where.push('g.featured>0');
 const order=Object.hasOwn(SORT,sort)?SORT[sort]:trend(Math.floor(now/DAY));
 const rows=(await db.prepare('SELECT '+GAME_COLS+' FROM '+GAME_FROM+' WHERE '+where.join(' AND ')+' ORDER BY '+order+',g.id LIMIT ? OFFSET ?').bind(...args,PAGE+1,page*PAGE).all()).results;
 return {games:rows.slice(0,PAGE).map(card),more:rows.length>PAGE,page};
}
/** Saves are plain data with a small size limit. Deep or oversized input is refused. */
export function cleanSave(v){
 const walk=(x,d)=>{
  if(d>6)fail(400,'That save could not be read.');
  if(x===null||typeof x==='boolean')return x;if(typeof x==='number')return Number.isFinite(x)?x:0;if(typeof x==='string')return x.slice(0,200);
  if(Array.isArray(x))return x.slice(0,2000).map(y=>walk(y,d+1));
  const o={};let n=0;for(const k of Object.keys(x)){if(n++>=2000)break;if(k==='__proto__'||k.length>80)continue;o[k]=walk(x[k],d+1);}return o;};
 if(!v||typeof v!=='object'||Array.isArray(v))fail(400,'That save could not be read.');
 const text=JSON.stringify(walk(v,0));if(bytesOf(text)>QUOTA.save)fail(413,'This game’s save is too large.');return text;
}
const ticketFor=(env,game,who,t)=>keyed('studio-play:'+game+':'+who+':'+t,env.SAVE_VAULT_PEPPER);
const counts=(db,id)=>db.prepare('UPDATE studio_games SET likes=(SELECT COUNT(*) FROM studio_ratings WHERE game_id=? AND vote=1),dislikes=(SELECT COUNT(*) FROM studio_ratings WHERE game_id=? AND vote=-1),favorites=(SELECT COUNT(*) FROM studio_favorites WHERE game_id=?) WHERE id=? RETURNING likes,dislikes,favorites').bind(id,id,id,id);
const shelf=(table,order,max)=>async({db,w})=>({games:(await db.prepare('SELECT '+GAME_COLS+' FROM '+table+' f JOIN studio_games g ON g.id=f.game_id LEFT JOIN arcade_profiles p ON p.vault_id=g.vault_id'+" WHERE f.vault_id=? AND g.status='live' ORDER BY f."+order+' DESC LIMIT '+max).bind(needVault(w)).all()).results.map(card)});

const GET={
 async projects({db,w}){
  const vault=needVault(w),rows=(await db.prepare('SELECT '+PROJECT_COLS+PROJECT_FROM+' WHERE x.vault_id=? ORDER BY x.updated_at DESC').bind(vault).all()).results,q=await room(db,vault);
  return {projects:rows.map(projectRow),used:q.bytes,quota:QUOTA.bytes,limit:QUOTA.projects};
 },
 async project({db,w,url}){
  const r=await db.prepare('SELECT x.def,'+PROJECT_COLS+PROJECT_FROM+' WHERE x.id=? AND x.vault_id=?').bind(needId(url.searchParams.get('id'),'project'),needVault(w)).first();if(!r)fail(404,'That project could not be found.');
  const out={...projectRow(r),def:stored(r.def)};
  if(r.remix_of){const o=await db.prepare('SELECT g.title,p.username AS creator FROM '+GAME_FROM+' WHERE g.id=?').bind(r.remix_of).first();out.credit=o?{id:r.remix_of,title:o.title,creator:o.creator||'Unknown'}:null;}
  if(out.game){const g=await ownGame(db,w,r.game_id);out.publish={title:g.title,about:g.about,tags:g.tags.split('|').filter(Boolean),thumb:parse(g.thumb),remix:!!g.remix,status:g.status,note:g.note,version:g.version,latest:g.latest};}
  return out;
 },
 async history({db,w,url}){const x=await ownProject(db,w,url.searchParams.get('project'),'id');return {history:(await db.prepare('SELECT id,label,bytes,created_at AS at FROM studio_history WHERE project_id=? ORDER BY created_at DESC,rowid DESC').bind(x.id).all()).results};},
 async versions({db,w,url}){const g=await ownGame(db,w,url.searchParams.get('game'));return {live:g.version,latest:g.latest,versions:(await db.prepare('SELECT num,title,note,bytes,created_at AS at FROM studio_versions WHERE game_id=? ORDER BY num DESC').bind(g.id).all()).results};},
 async mine({db,w,now}){const rows=(await db.prepare('SELECT '+GAME_COLS+',g.project_id,g.note,g.latest,(SELECT COUNT(*) FROM studio_comments c WHERE c.game_id=g.id AND c.status=\'live\') AS comments FROM '+GAME_FROM+" WHERE g.vault_id=? AND g.status!='deleted' ORDER BY g.updated_at DESC").bind(needVault(w)).all()).results,today=Math.floor(now/DAY);
  const days=(await db.prepare('SELECT d.game_id,d.day,d.plays FROM studio_daily d JOIN studio_games g ON g.id=d.game_id WHERE g.vault_id=? AND d.day>?').bind(w.vault,today-14).all()).results,at=new Map(days.map(d=>[d.game_id+':'+d.day,d.plays]));
  return {games:rows.map(r=>({...card(r),comments:r.comments,days:Array.from({length:14},(_,i)=>at.get(r.id+':'+(today-13+i))||0),status:r.status,note:r.note,project:r.project_id,latest:r.latest}))};},
 games:({db,url,now})=>listGames(db,url,now),
 favorites:shelf('studio_favorites','created_at',60),
 recent:shelf('studio_recent','played_at',24),
 async game({db,w,url}){
  const g=await liveGame(db,w,url.searchParams.get('id')),mine=!!w.vault&&g.vault_id===w.vault;
  const q=[db.prepare("SELECT COUNT(*) AS n FROM studio_comments WHERE game_id=? AND status='live'").bind(g.id),db.prepare("SELECT COUNT(*) AS n FROM studio_games WHERE remix_of=? AND status='live'").bind(g.id),db.prepare('SELECT g.id,g.title,g.status,p.username AS creator FROM '+GAME_FROM+' WHERE g.id=?').bind(g.remix_of||'')];
  if(w.vault)q.push(db.prepare('SELECT vote FROM studio_ratings WHERE game_id=? AND vault_id=?').bind(g.id,w.vault),db.prepare('SELECT 1 AS f FROM studio_favorites WHERE game_id=? AND vault_id=?').bind(g.id,w.vault),db.prepare('SELECT updated_at AS at FROM studio_saves WHERE game_id=? AND vault_id=?').bind(g.id,w.vault));
  const r=await db.batch(q),o=one(r[2]);
  return {game:{...card(g),comments:one(r[0]).n,remixes:one(r[1]).n,mine,...(mine?{project:g.project_id,note:g.note}:{}),remixOf:o?{id:o.status==='live'?o.id:'',title:o.status==='removed'?'a removed game':o.title,creator:o.creator||'Unknown'}:null,vote:one(r[3])?.vote||0,favorite:!!one(r[4]),save:one(r[5])?.at||0}};
 },
 async comments({db,w,url}){
  const g=await liveGame(db,w,url.searchParams.get('game')),before=Number(url.searchParams.get('before'))||9e15;
  const rows=(await db.prepare("SELECT c.id,c.text,c.created_at,c.vault_id,p.username,p.avatar FROM studio_comments c LEFT JOIN arcade_profiles p ON p.vault_id=c.vault_id WHERE c.game_id=? AND c.status='live' AND c.created_at<? ORDER BY c.created_at DESC LIMIT 21").bind(g.id,before).all()).results;
  return {comments:rows.slice(0,20).map(c=>({id:c.id,text:c.text,at:c.created_at,name:c.username||'Unknown',avatar:c.avatar||'default',mine:!!w.vault&&c.vault_id===w.vault,creator:c.vault_id===g.vault_id})),more:rows.length>20};
 },
 async creator({db,url}){
  const p=await db.prepare('SELECT vault_id,username,avatar,xp,created_at FROM arcade_profiles WHERE username_key=?').bind(cleanText(url.searchParams.get('name')||'',16).toLowerCase()).first();if(!p)fail(404,'That creator could not be found.');
  const rows=(await db.prepare('SELECT '+GAME_COLS+' FROM '+GAME_FROM+" WHERE g.vault_id=? AND g.status='live' ORDER BY g.plays DESC,g.created_at DESC LIMIT 60").bind(p.vault_id).all()).results;
  return {creator:{name:p.username,avatar:p.avatar,xp:p.xp,since:p.created_at,games:rows.length,plays:rows.reduce((a,g)=>a+g.plays,0),likes:rows.reduce((a,g)=>a+g.likes,0)},games:rows.map(card)};
 }
};

const POST={
 'project-create':({db,w,data,now})=>createProject(db,w,{name:data.name,raw:data.def,thumb:data.thumb?JSON.stringify(cleanThumb(data.thumb)):''},now),
 async 'project-save'({db,w,data,now}){
  const vault=needVault(w);await limit(db,'studio-save:'+vault,400,HOUR);
  const x=await ownProject(db,w,data.id,'id,rev,name,bytes,template'),d=definition(data.def);if(d.def.template!==x.template)fail(400,'This project could not be read.');
  if(d.bytes>x.bytes+20000&&(await room(db,vault,d.bytes-x.bytes)).full)fail(409,FULL);
  const thumb=data.thumb?JSON.stringify(cleanThumb(data.thumb)):'';
  // The save only lands on the copy it was based on, so two open tabs can't silently overwrite each other.
  const row=await db.prepare("UPDATE studio_projects SET def=?,bytes=?,style=?,theme=?,thumb=CASE WHEN ?='' THEN thumb ELSE ? END,rev=rev+1,updated_at=? WHERE id=? AND vault_id=? AND rev=? RETURNING rev").bind(d.text,d.bytes,d.def.style,d.def.theme,thumb,thumb,now,x.id,vault,Number(data.rev)||0).first();
  if(!row)return {conflict:true,rev:x.rev,message:'This project was changed in another tab or on another device.'};
  const last=await db.prepare('SELECT MAX(created_at) AS at FROM studio_history WHERE project_id=?').bind(x.id).first();
  if((data.keep===true||now-(last?.at||0)>HISTORY_GAP)&&!(await room(db,vault,d.bytes)).full)await db.batch(historyInsert(db,x.id,d.text,d.bytes,cleanText(data.label||'',40),now));
  return {rev:row.rev,updatedAt:now};
 },
 async 'project-rename'({db,w,data}){const x=await ownProject(db,w,data.id,'id'),name=nameOf(data.name);if(!name)fail(400,'Type a name for your project.');await db.prepare('UPDATE studio_projects SET name=? WHERE id=?').bind(name,x.id).run();return {name};},
 async 'project-duplicate'({db,w,data,now}){const x=await ownProject(db,w,data.id),r=await createProject(db,w,{name:x.name.slice(0,35)+' copy',raw:parse(x.def),thumb:x.thumb,remixOf:x.remix_of},now);return {id:r.id,name:r.name};},
 async 'project-delete'({db,w,data,now}){
  const x=await ownProject(db,w,data.id,'id,name');if(data.confirm!==x.name)fail(400,'Type the project’s name to delete it.');
  await db.batch([db.prepare("UPDATE studio_games SET status=CASE WHEN status='removed' THEN 'removed' ELSE 'deleted' END,featured=0,updated_at=? WHERE project_id=?").bind(now,x.id),db.prepare('DELETE FROM studio_history WHERE project_id=?').bind(x.id),db.prepare('DELETE FROM studio_projects WHERE id=?').bind(x.id)]);return {ok:true};
 },
 async 'history-get'({db,w,data}){const x=await ownProject(db,w,data.project,'id'),h=await db.prepare('SELECT def,created_at FROM studio_history WHERE id=? AND project_id=?').bind(needId(data.id,'copy'),x.id).first();if(!h)fail(404,'That copy could not be found.');return {def:stored(h.def),at:h.created_at};},
 async 'version-get'({db,w,data}){const g=await ownGame(db,w,data.game),v=await db.prepare('SELECT def,created_at FROM studio_versions WHERE game_id=? AND num=?').bind(g.id,Number(data.num)||0).first();if(!v)fail(404,'That version is no longer stored.');return {def:stored(v.def),at:v.created_at};},
 async publish({db,w,data,now}){
  const vault=needGoodStanding(w);await limit(db,'studio-publish:'+vault,20,HOUR);
  const x=await ownProject(db,w,data.project);if(Number(data.rev)!==x.rev)fail(409,'Your latest changes have not finished saving. Try again in a moment.');
  const title=nameOf(data.title),about=cleanText(data.about,600,true).trim(),tags=cleanTags(data.tags),thumb=cleanThumb(data.thumb),note=cleanText(data.note||'',120).trim(),problems=[];
  if(title.length<3)problems.push('Give your game a title with at least 3 letters.');
  if(about.length<10)problems.push('Write a short description, at least 10 letters long.');
  if(!tags.length)problems.push('Pick at least one tag.');
  if(typeof data.remix!=='boolean')problems.push('Choose whether other people can remix your game.');
  if(!thumb.layers.length&&!thumb.bg)problems.push('Make a thumbnail for your game.');
  if(rude([title,about,note,...thumb.layers.map(l=>l.s||'')].join(' ')))problems.push('Use friendlier words in the title, description and thumbnail.');
  if(hasLink(title)||hasLink(about))problems.push('Leave web links out of the title and description.');
  const d=definition(parse(x.def));for(const c of checkGame(d.def))if(c.level==='error')problems.push(c.text);
  if(rudeInside(d.def))problems.push('Some words inside the game are not friendly. Check its signs, menus and names.');
  if(problems.length)return {problems:problems.slice(0,12)};
  const old=await db.prepare('SELECT * FROM studio_games WHERE project_id=?').bind(x.id).first();if(old?.status==='removed')fail(403,DOWN+(old.note?' '+old.note:''));
  if(old?.status!=='live'&&(await db.prepare("SELECT COUNT(*) AS n FROM studio_games WHERE vault_id=? AND status='live'").bind(vault).first()).n>=QUOTA.published)fail(409,'You have '+QUOTA.published+' published games, which is the limit. Unpublish one first.');
  if((await room(db,vault,d.bytes)).full)fail(409,FULL);
  const id=old?.id||newId(),num=(old?.latest||0)+1,T=JSON.stringify(thumb),tagText=tags.join('|'),remix=data.remix?1:0;
  // One transaction: the new version is stored and goes live together, or the old version stays live untouched.
  await db.batch([db.prepare('INSERT INTO studio_versions (game_id,num,title,def,bytes,note,created_at) VALUES (?,?,?,?,?,?,?)').bind(id,num,title,d.text,d.bytes,note,now),
   old?db.prepare("UPDATE studio_games SET title=?,about=?,genre=?,tags=?,thumb=?,remix=?,status='live',note='',version=?,latest=?,updated_at=? WHERE id=?").bind(title,about,d.def.template,tagText,T,remix,num,num,now,id)
   :db.prepare("INSERT INTO studio_games (id,project_id,vault_id,title,about,genre,tags,thumb,remix,status,version,latest,remix_of,created_at,updated_at) VALUES (?,?,?,?,?,?,?,?,?,'live',1,1,?,?,?)").bind(id,x.id,vault,title,about,d.def.template,tagText,T,remix,x.remix_of,now,now),
   db.prepare('UPDATE studio_projects SET thumb=? WHERE id=?').bind(T,x.id),
   db.prepare('DELETE FROM studio_versions WHERE game_id=? AND num<=? AND num!=(SELECT version FROM studio_games WHERE id=?)').bind(id,num-QUOTA.versions,id)]);
  return {id,version:num};
 },
 async rollback({db,w,data,now}){
  needGoodStanding(w);const g=await ownGame(db,w,data.game);if(g.status==='removed')fail(403,DOWN);
  const v=await db.prepare('SELECT num,def FROM studio_versions WHERE game_id=? AND num=?').bind(g.id,Number(data.num)||0).first();if(!v)fail(404,'That version is no longer stored.');
  if(checkGame(stored(v.def)).some(c=>c.level==='error'))fail(409,'That version no longer passes the checks, so the current one stays live.');
  await db.prepare('UPDATE studio_games SET version=?,updated_at=? WHERE id=?').bind(v.num,now,g.id).run();return {version:v.num};
 },
 async unpublish({db,w,data,now}){const g=await ownGame(db,w,data.game);if(g.status!=='live')fail(409,'This game is not live.');await db.prepare("UPDATE studio_games SET status='unpublished',note='',updated_at=? WHERE id=?").bind(now,g.id).run();return {status:'unpublished'};},
 async republish({db,w,data,now}){needGoodStanding(w);const g=await ownGame(db,w,data.game);if(g.status!=='unpublished'||g.note)fail(403,g.note?'An administrator unpublished this game. '+g.note:'This game can’t be put back live.');await db.prepare("UPDATE studio_games SET status='live',updated_at=? WHERE id=?").bind(now,g.id).run();return {status:'live'};},
 async details({db,w,data,now}){needGoodStanding(w);const g=await ownGame(db,w,data.game);if(g.status==='removed')fail(403,DOWN);if(typeof data.remix!=='boolean')fail(400,'Choose whether other people can remix your game.');await db.prepare('UPDATE studio_games SET remix=?,updated_at=? WHERE id=?').bind(data.remix?1:0,now,g.id).run();return {remix:data.remix};},
 async play({db,w,data,env,request,now}){
  const who=w.vault||await networkKey(request,env);await limit(db,'studio-open:'+who,300,HOUR);
  const g=await liveGame(db,w,data.game),q=[db.prepare('SELECT def FROM studio_versions WHERE game_id=? AND num=?').bind(g.id,g.version)];
  if(w.vault)q.push(db.prepare('SELECT data FROM studio_saves WHERE game_id=? AND vault_id=?').bind(g.id,w.vault),db.prepare('INSERT INTO studio_recent (vault_id,game_id,played_at) VALUES (?,?,?) ON CONFLICT(vault_id,game_id) DO UPDATE SET played_at=excluded.played_at').bind(w.vault,g.id,now));
  const r=await db.batch(q),v=one(r[0]),s=one(r[1]);if(!v)fail(404,'That game is not available.');
  return {id:g.id,version:g.version,title:g.title,def:stored(v.def),save:s?parse(s.data):null,ticket:now+'.'+await ticketFor(env,g.id,who,now)};
 },
 // A play counts once per player every six hours, only after a few seconds of real play, and never for the creator.
 async played({db,w,data,env,request,now}){
  const id=needId(data.game),[t,sig]=String(data.ticket||'').split('.'),at=Number(t),net=await networkKey(request,env),who=w.vault||net;
  if(!at||sig!==await ticketFor(env,id,who,at))fail(400,'That play could not be counted.');if(now-at<8000||now-at>12*HOUR)return {counted:false};
  const g=await liveGame(db,w,id);if(g.vault_id===w.vault||g.status!=='live')return {counted:false};
  await limit(db,'studio-plays:'+net,60,DAY);const slot=Math.floor(now/PLAY_SLOT),day=Math.floor(now/DAY);
  if(!await db.prepare('INSERT INTO studio_plays (game_id,visitor,slot) VALUES (?,?,?) ON CONFLICT DO NOTHING RETURNING slot').bind(id,(await keyed('visitor:'+who,env.SAVE_VAULT_PEPPER)).slice(0,24),slot).first())return {counted:false};
  await db.batch([db.prepare('UPDATE studio_games SET plays=plays+1 WHERE id=?').bind(id),db.prepare('INSERT INTO studio_daily (game_id,day,plays) VALUES (?,?,1) ON CONFLICT(game_id,day) DO UPDATE SET plays=plays+1').bind(id,day),db.prepare('DELETE FROM studio_plays WHERE slot<?').bind(slot-4),db.prepare('DELETE FROM studio_daily WHERE day<?').bind(day-60)]);
  return {counted:true};
 },
 async rate({db,w,data,now}){
  const vault=needName(w),vote=[-1,0,1].includes(data.vote)?data.vote:fail(400,'Choose like or dislike.');await limit(db,'studio-rate:'+vault,120,HOUR);
  const g=await liveGame(db,w,data.game);if(g.vault_id===vault)fail(403,'You can’t rate your own game.');
  const r=await db.batch([vote?db.prepare('INSERT INTO studio_ratings (game_id,vault_id,vote,updated_at) VALUES (?,?,?,?) ON CONFLICT(game_id,vault_id) DO UPDATE SET vote=excluded.vote,updated_at=excluded.updated_at').bind(g.id,vault,vote,now):db.prepare('DELETE FROM studio_ratings WHERE game_id=? AND vault_id=?').bind(g.id,vault),counts(db,g.id)]);
  return {vote,...one(r[1])};
 },
 async favorite({db,w,data,now}){
  const vault=needVault(w);await limit(db,'studio-fav:'+vault,200,HOUR);const g=await liveGame(db,w,data.game),on=data.on===true;
  const r=await db.batch([on?db.prepare('INSERT INTO studio_favorites (vault_id,game_id,created_at) VALUES (?,?,?) ON CONFLICT DO NOTHING').bind(vault,g.id,now):db.prepare('DELETE FROM studio_favorites WHERE vault_id=? AND game_id=?').bind(vault,g.id),counts(db,g.id)]);
  return {favorite:on,...one(r[1])};
 },
 async comment({db,w,data,now}){
  const vault=needGoodStanding(w),g=await liveGame(db,w,data.game),text=cleanText(data.text,400,true).replace(/\n{3,}/g,'\n\n').trim();
  if(text.length<2)fail(400,'Write a little more.');if(rude(text))fail(400,'Please use friendlier words.');if(hasLink(text))fail(400,'Links can’t be posted in comments.');
  await limit(db,'studio-comment:'+vault,8,5*60*1000);
  if(await db.prepare('SELECT 1 AS f FROM studio_comments WHERE vault_id=? AND text=? AND created_at>?').bind(vault,text,now-HOUR).first())fail(409,'You already posted that.');
  const id=newId();await db.prepare('INSERT INTO studio_comments (id,game_id,vault_id,text,created_at) VALUES (?,?,?,?,?)').bind(id,g.id,vault,text,now).run();
  return {comment:{id,text,at:now,name:w.name,avatar:w.avatar,mine:true,creator:g.vault_id===vault}};
 },
 async 'comment-delete'({db,w,data}){if(!await db.prepare("UPDATE studio_comments SET status='deleted',text='' WHERE id=? AND vault_id=? AND status='live' RETURNING id").bind(needId(data.id,'comment'),needVault(w)).first())fail(404,'That comment could not be found.');return {ok:true};},
 async report({db,w,data,now}){
  const vault=needName(w),reason=cleanText(data.reason,200).trim();if(reason.length<3)fail(400,'Say what is wrong.');await limit(db,'studio-report:'+vault,10,HOUR);
  const g=await liveGame(db,w,data.game);let comment='';if(data.comment){const c=await db.prepare('SELECT id FROM studio_comments WHERE id=? AND game_id=?').bind(needId(data.comment,'comment'),g.id).first();if(!c)fail(404,'That comment could not be found.');comment=c.id;}
  await db.prepare('INSERT INTO studio_reports (id,game_id,comment_id,vault_id,reason,created_at) VALUES (?,?,?,?,?,?) ON CONFLICT DO NOTHING').bind(newId(),g.id,comment,vault,reason,now).run();return {ok:true};
 },
 async remix({db,w,data,now}){
  const vault=needName(w),g=await liveGame(db,w,data.game);if(g.status!=='live'||!g.remix&&g.vault_id!==vault)fail(403,'The creator has not allowed remixes of this game.');
  const v=await db.prepare('SELECT def FROM studio_versions WHERE game_id=? AND num=?').bind(g.id,g.version).first();if(!v)fail(404,'That game is not available.');
  const r=await createProject(db,w,{name:('Remix of '+g.title).slice(0,40),raw:parse(v.def),thumb:g.thumb,remixOf:g.id},now);return {id:r.id,name:r.name};
 },
 async save({db,w,data,now}){
  const vault=needVault(w);await limit(db,'studio-progress:'+vault,900,HOUR);const g=await liveGame(db,w,data.game),text=cleanSave(data.save);
  if((await db.prepare('SELECT COUNT(*) AS n FROM studio_saves WHERE vault_id=? AND game_id!=?').bind(vault,g.id).first()).n>=QUOTA.saves)fail(409,'You have saves for too many games.');
  await db.prepare('INSERT INTO studio_saves (game_id,vault_id,data,version,updated_at) VALUES (?,?,?,?,?) ON CONFLICT(game_id,vault_id) DO UPDATE SET data=excluded.data,version=excluded.version,updated_at=excluded.updated_at').bind(g.id,vault,text,g.version,now).run();return {savedAt:now};
 },
 async 'save-reset'({db,w,data}){await db.prepare('DELETE FROM studio_saves WHERE game_id=? AND vault_id=?').bind(needId(data.game),needVault(w)).run();return {ok:true};}
};
/** Words a player will read inside the game. */
export function wordsInside(def){
 const t=new Set(),scan=v=>{if(Array.isArray(v))v.forEach(x=>typeof x==='string'?x.length>2&&t.add(x):scan(x));else if(v&&typeof v==='object')for(const k in v)if(typeof v[k]==='object')scan(v[k]);else if(['s','text','name','who','label','title','n','say','sub','win','lose','intro','brief','done','sign'].includes(k)&&typeof v[k]==='string'&&v[k].length>2)t.add(v[k]);};
 scan([def.template==='sandbox'&&[def.settings,def.scenes.map(s=>[s.missions,s.events,s.objects.map(o=>({n:o.n}))])],def.scenes.map(s=>({name:s.name,p:s.p,objects:s.objects.map(o=>o.p)})),def.hud.items,def.screens,def.shops,def.roster,def.rules.map(r=>r.do.map(d=>d.p))]);return [...t];
}
const rudeInside=def=>rude(wordsInside(def).join(' '));

export async function handleStudio(request,env){
 try{
  const url=new URL(request.url),parts=(url.pathname.split('/studio/')[1]||'').split('/').filter(Boolean),action=parts[0]||'',db=env.DB,now=Date.now();
  if(!db||!env.SAVE_VAULT_PEPPER)fail(503,'Arcade Studio is temporarily unavailable.');
  if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))fail(403,'Open Arcade Studio from the arcade itself.');
  if(!['GET','POST'].includes(request.method))fail(405,'Unsupported request.');
  await ensureProfiles(db);await ensureStudio(db);
  let vault=null;try{vault=await sessionVault(request,db);}catch(e){if(e.status!==401)throw e;}
  const w=await visitor(request,env,vault);
  if(action==='status'&&request.method==='GET')return reply({open:w.open,released:w.released,owner:w.owner,admin:w.admin,signedIn:!!w.vault,name:w.name,restricted:w.restricted});
  if(!w.open)fail(404,'This page is not available.');
  const ctx={db,w,url,env,request,now,data:null},post=request.method==='POST';
  if(post){ctx.data=await body(request,Math.ceil(LIMITS.bytes*1.6)+60000);if(!ctx.data||typeof ctx.data!=='object'||Array.isArray(ctx.data))fail(400,'Invalid request.');}
  if(action==='admin'){if(!w.admin)fail(401,'Enter the admin password first.');return reply(await handleStudioAdmin(parts[1],ctx));}
  const table=post?POST:GET;if(parts.length!==1||!Object.hasOwn(table,action))fail(404,'Unsupported request.');
  return reply(await table[action](ctx));
 }catch(e){
  if(!e.status)console.error('Arcade Studio error:',e?.message);
  return reply({message:e.status?e.message:'Arcade Studio is temporarily unavailable. Your work is safe in this browser.'},e.status||503);
 }
}
