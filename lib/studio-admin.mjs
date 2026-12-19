// Moderation for community games. Only reached after the admin password or owner key has been checked.
import {cleanText,cleanTags,cleanGame,checkGame} from '../public/studio/engine/validate.js';
import {fail} from './save-vault.mjs';
import {PAGE,newId,needId,one,parse,card,GAME_COLS,GAME_FROM} from './studio-store.mjs';
import {wordsInside} from './studio.mjs';

const log=(db,action,target,detail,now)=>db.prepare('INSERT INTO studio_admin_log (id,action,target,detail,created_at) VALUES (?,?,?,?,?)').bind(newId(),action,target,detail,now);
async function game(db,id){return await db.prepare('SELECT * FROM studio_games WHERE id=?').bind(needId(id)).first()||fail(404,'That game could not be found.');}
const GET={
 async overview({db}){
  const r=await db.batch(["SELECT COUNT(*) AS n FROM studio_games WHERE status='live'",'SELECT COUNT(*) AS n FROM studio_projects','SELECT COALESCE(SUM(plays),0) AS n FROM studio_games',"SELECT COUNT(*) AS n FROM studio_comments WHERE status='live'","SELECT COUNT(*) AS n FROM studio_reports WHERE status='open'","SELECT value FROM studio_settings WHERE key='release'",
   'SELECT action,target,detail,created_at AS at FROM studio_admin_log ORDER BY created_at DESC LIMIT 30','SELECT p.username AS name,r.reason,r.created_at AS at FROM studio_restrictions r LEFT JOIN arcade_profiles p ON p.vault_id=r.vault_id ORDER BY r.created_at DESC'].map(s=>db.prepare(s)));
  return {games:one(r[0]).n,projects:one(r[1]).n,plays:one(r[2]).n,comments:one(r[3]).n,reports:one(r[4]).n,released:one(r[5])?.value==='public',log:r[6].results,restricted:r[7].results};
 },
 async games({db,url}){
  const q=cleanText(url.searchParams.get('q')||'',40).trim(),st=url.searchParams.get('status')||'',page=Math.max(0,Math.floor(Number(url.searchParams.get('page'))||0)),where=['1=1'],args=[];
  if(['live','unpublished','removed','deleted'].includes(st)){where.push('g.status=?');args.push(st);}
  if(q){const like='%'+q.replace(/[\\%_]/g,'\\$&')+'%';where.push("(g.title LIKE ? ESCAPE '\\' OR p.username LIKE ? ESCAPE '\\')");args.push(like,like);}
  const rows=(await db.prepare('SELECT '+GAME_COLS+",g.note,(SELECT COUNT(*) FROM studio_reports r WHERE r.game_id=g.id AND r.status='open') AS reports FROM "+GAME_FROM+' WHERE '+where.join(' AND ')+' ORDER BY reports DESC,g.updated_at DESC LIMIT ? OFFSET ?').bind(...args,PAGE+1,page*PAGE).all()).results;
  return {games:rows.slice(0,PAGE).map(r=>({...card(r),status:r.status,note:r.note,reports:r.reports})),more:rows.length>PAGE,page};
 },
 async inspect({db,url}){
  const g=await game(db,url.searchParams.get('id')),v=await db.prepare('SELECT def,bytes,created_at FROM studio_versions WHERE game_id=? AND num=?').bind(g.id,g.version).first();if(!v)fail(404,'That version is not stored.');const d=cleanGame(parse(v.def,{}));
  const versions=(await db.prepare('SELECT num,title,bytes,created_at AS at FROM studio_versions WHERE game_id=? ORDER BY num DESC').bind(g.id).all()).results;
  return {bytes:v.bytes,publishedAt:v.created_at,version:g.version,levels:d.scenes.length,objects:d.scenes.reduce((n,s)=>n+s.objects.length,0),rules:d.rules.length,words:wordsInside(d).filter(s=>/[a-z]{3}/i.test(s)).slice(0,200),issues:checkGame(d).map(c=>c.text),versions};
 },
 async reports({db}){return {reports:(await db.prepare("SELECT r.id,r.game_id AS game,r.comment_id AS comment,r.reason,r.created_at AS at,g.title,c.text,c.status AS commentStatus,p.username AS by,q.username AS author FROM studio_reports r LEFT JOIN studio_games g ON g.id=r.game_id LEFT JOIN studio_comments c ON c.id=r.comment_id LEFT JOIN arcade_profiles p ON p.vault_id=r.vault_id LEFT JOIN arcade_profiles q ON q.vault_id=COALESCE(c.vault_id,g.vault_id) WHERE r.status='open' ORDER BY r.created_at DESC LIMIT 100").all()).results};},
 async comments({db,url}){const before=Number(url.searchParams.get('before'))||9e15,rows=(await db.prepare("SELECT c.id,c.text,c.created_at AS at,c.game_id AS game,g.title,p.username AS name FROM studio_comments c LEFT JOIN studio_games g ON g.id=c.game_id LEFT JOIN arcade_profiles p ON p.vault_id=c.vault_id WHERE c.status='live' AND c.created_at<? ORDER BY c.created_at DESC LIMIT 51").bind(before).all()).results;return {comments:rows.slice(0,50),more:rows.length>50};}
};
const POST={
 async status({db,data,now}){
  const g=await game(db,data.game),to=['live','unpublished','removed'].includes(data.status)?data.status:fail(400,'Choose what to do with this game.'),note=to==='live'?'':cleanText(data.note||'',200).trim()||'Ask Rhett if you have questions.';if(g.status==='deleted')fail(409,'The creator deleted this game.');
  await db.batch([db.prepare("UPDATE studio_games SET status=?,note=?,featured=CASE WHEN ?='live' THEN featured ELSE 0 END,updated_at=? WHERE id=?").bind(to,note,to,now,g.id),db.prepare("UPDATE studio_reports SET status='done' WHERE game_id=? AND comment_id=''").bind(g.id),log(db,to==='live'?'put back live':to,g.title,note,now)]);return {status:to};
 },
 async feature({db,data,now}){const g=await game(db,data.game),on=data.on===true;if(g.status!=='live')fail(409,'Only live games can be featured.');await db.batch([db.prepare('UPDATE studio_games SET featured=? WHERE id=?').bind(on?now:0,g.id),log(db,on?'featured':'stopped featuring',g.title,'',now)]);return {featured:on};},
 async edit({db,data,now}){const g=await game(db,data.game),title=cleanText(data.title,40).trim(),about=cleanText(data.about,600,true).trim(),tags=cleanTags(data.tags);if(title.length<3||!about)fail(400,'Keep a title and a description.');await db.batch([db.prepare('UPDATE studio_games SET title=?,about=?,tags=? WHERE id=?').bind(title,about,tags.join('|'),g.id),log(db,'edited',title,g.title===title?'':'was '+g.title,now)]);return {title,about,tags};},
 async 'comment-remove'({db,data,now}){const c=await db.prepare("UPDATE studio_comments SET status='removed' WHERE id=? AND status='live' RETURNING text").bind(needId(data.id,'comment')).first();if(!c)fail(404,'That comment could not be found.');await db.batch([db.prepare("UPDATE studio_reports SET status='done' WHERE comment_id=?").bind(data.id),log(db,'removed comment',c.text.slice(0,80),'',now)]);return {ok:true};},
 async 'report-close'({db,data}){await db.prepare("UPDATE studio_reports SET status='done' WHERE id=?").bind(needId(data.id,'report')).run();return {ok:true};},
 async restrict({db,data,now}){
  const name=cleanText(data.name,16).trim(),on=data.on===true,p=await db.prepare('SELECT vault_id,username FROM arcade_profiles WHERE username_key=?').bind(name.toLowerCase()).first();if(!p)fail(404,'No player has that username.');const reason=cleanText(data.reason||'',200).trim();
  await db.batch([on?db.prepare('INSERT INTO studio_restrictions (vault_id,reason,created_at) VALUES (?,?,?) ON CONFLICT(vault_id) DO UPDATE SET reason=excluded.reason').bind(p.vault_id,reason||'Your account cannot publish or comment right now.',now):db.prepare('DELETE FROM studio_restrictions WHERE vault_id=?').bind(p.vault_id),log(db,on?'restricted':'lifted restriction on',p.username,reason,now)]);return {name:p.username,on};
 },
 async release({db,data,now}){const on=data.on===true;if(on&&data.confirm!=='RELEASE')fail(400,'Type RELEASE to open Arcade Studio to everyone.');await db.batch([db.prepare("INSERT INTO studio_settings (key,value,updated_at) VALUES ('release',?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value,updated_at=excluded.updated_at").bind(on?'public':'owner',now),log(db,on?'released to everyone':'limited to the owner','Arcade Studio','',now)]);return {released:on};}
};
export async function handleStudioAdmin(action,ctx){const t=ctx.request.method==='GET'?GET:POST;if(!Object.hasOwn(t,action||''))fail(404,'Unsupported request.');return t[action](ctx);}
