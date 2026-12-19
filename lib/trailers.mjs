// Trailers & Teasers: videos Rhett publishes from the Admin tab. A video is either an uploaded clip
// (MP4 or WebM, any size, stored in D1 as ~1 MB base64 chunks and streamed back with Range
// support so players can seek) or a YouTube link (played through youtube-nocookie.com).
// Anyone can watch; publishing and removing need the Admin tab password.
// Files arrive one chunk per request (begin, chunk, finish), so no request or the Worker's memory
// ever has to hold a whole video. A row keeps chunks=0 until finish, which hides it from the feed.
import {Buffer} from 'node:buffer';
import {isAdmin} from './admin-auth.mjs';

const SINGLE_REQUEST=20*1024*1024; // only for the older one-request form; chunked uploads have no limit
const ABANDONED=24*60*60*1000;
export const CHUNK=960*1024; // raw bytes per row (≈1.3 MB as base64, under D1's 2 MB row limit)
const MAX_POSTER=400000;
const KINDS=['trailer','teaser'];
const SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_trailers(id TEXT PRIMARY KEY,kind TEXT NOT NULL,title TEXT NOT NULL,game_id TEXT NOT NULL DEFAULT '',description TEXT NOT NULL DEFAULT '',youtube_id TEXT NOT NULL DEFAULT '',mime TEXT NOT NULL DEFAULT '',size INTEGER NOT NULL DEFAULT 0,chunks INTEGER NOT NULL DEFAULT 0,duration REAL NOT NULL DEFAULT 0,poster TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL)`,
 `CREATE TABLE IF NOT EXISTS arcade_trailer_chunks(trailer_id TEXT NOT NULL,idx INTEGER NOT NULL,data TEXT NOT NULL,PRIMARY KEY(trailer_id,idx))`,
 `CREATE INDEX IF NOT EXISTS arcade_trailers_time ON arcade_trailers(created_at DESC)`
];
const ready=new WeakSet();
async function ensure(db){if(ready.has(db))return;await db.batch(SCHEMA.map(sql=>db.prepare(sql)));ready.add(db);}
const base={'X-Content-Type-Options':'nosniff'};
const reply=(data,status=200)=>Response.json(data,{status,headers:{...base,'Cache-Control':'no-store'}});
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const bad=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** The 11-character video id from a YouTube watch, share, embed or Shorts link. */
export function youtubeId(link){
 if(typeof link!=='string'||!link.trim())return '';
 let url;try{url=new URL(link.trim());}catch{fail(400,'Paste a full YouTube link (https://…).');}
 const host=url.hostname.replace(/^(www|m|music)\./,'');let id='';
 if(host==='youtu.be')id=url.pathname.slice(1).split('/')[0];
 else if(host==='youtube.com'||host==='youtube-nocookie.com')id=url.searchParams.get('v')||(/^\/(?:embed|shorts|live)\/([^/]+)/.exec(url.pathname)||[])[1]||'';
 else fail(400,'Only YouTube links are supported. Or upload the video file instead.');
 if(!/^[A-Za-z0-9_-]{11}$/.test(id))fail(400,'That YouTube link doesn’t point to a video.');
 return id;
}
/** Checks the text fields shared by both kinds of video. */
export function validateTrailer(fields){
 const text=k=>typeof fields[k]==='string'?fields[k].replace(/\r\n?/g,'\n').trim():'';
 const kind=text('kind'),title=text('title'),description=text('description'),gameId=text('gameId');
 if(!KINDS.includes(kind))fail(400,'Choose Trailer or Teaser.');
 if(!title||title.length>100||bad.test(title)||title.includes('\n'))fail(400,'Add a title (up to 100 characters).');
 if(description.length>2000||bad.test(description))fail(400,'Keep the description under 2,000 characters.');
 if(gameId&&!/^[a-z0-9-]{1,60}$/.test(gameId))fail(400,'Pick a game from the list.');
 return {kind,title,description,gameId};
}
function sniff(bytes){
 if(bytes.length>12&&String.fromCharCode(...bytes.slice(4,8))==='ftyp')return 'video/mp4';
 if(bytes[0]===0x1a&&bytes[1]===0x45&&bytes[2]===0xdf&&bytes[3]===0xa3)return 'video/webm';
 return '';
}
function posterOf(value){
 if(!value)return '';
 if(typeof value!=='string'||value.length>MAX_POSTER||!/^data:image\/(jpeg|webp|png);base64,[A-Za-z0-9+/]+={0,2}$/.test(value))fail(400,'The cover image is too large or not an image.');
 return value;
}
const view=row=>({id:row.id,kind:row.kind,title:row.title,gameId:row.game_id,description:row.description,createdAt:row.created_at,duration:row.duration||0,
 ...(row.youtube_id?{youtube:row.youtube_id,poster:row.poster?'/api/trailers/poster?id='+row.id:'https://i.ytimg.com/vi/'+row.youtube_id+'/hqdefault.jpg'}
  :{video:'/api/trailers/video?id='+row.id,size:row.size,poster:row.poster?'/api/trailers/poster?id='+row.id:''})});

const AHEAD=3,SLOW=1200;
/** Reads one part. Now and then a database read hangs for many seconds, so a slow one is raced against a fresh try. */
function readPart(db,id,i){return new Promise((ok,no)=>{
 let tries=0,open=0,done=false,timer;
 const end=(f,v)=>{if(done)return;done=true;clearTimeout(timer);f(v);};
 const go=()=>{if(done||tries>=4)return;tries++;open++;clearTimeout(timer);timer=setTimeout(go,SLOW);
  db.prepare('SELECT data FROM arcade_trailer_chunks WHERE trailer_id=? AND idx=?').bind(id,i).first().then(row=>row?end(ok,Buffer.from(row.data,'base64')):end(no,Error('missing chunk')),e=>{open--;if(tries<4)go();else if(!open)end(no,e);});};
 go();
});}
/** One part, from Cloudflare's nearby cache when it is there. A published part never changes. */
async function loadPart(db,id,i,origin,later){
 const cache=globalThis.caches?.default,key=origin+'/api/trailers/part/'+id+'/'+i;
 if(cache)try{const hit=await Promise.race([cache.match(key),new Promise(r=>setTimeout(r,400))]);if(hit)return Buffer.from(await hit.arrayBuffer());}catch{}
 const bytes=await readPart(db,id,i);
 if(cache)later(cache.put(key,new Response(bytes,{headers:{'Cache-Control':'public, max-age=604800','Content-Length':String(bytes.length)}})).catch(()=>{}));
 return bytes;
}

async function serveVideo(request,db,id,later){
 const row=await db.prepare("SELECT mime,size,chunks FROM arcade_trailers WHERE id=? AND youtube_id=''").bind(id).first();
 if(!row||!row.chunks)return new Response('Video unavailable.',{status:404,headers:base});
 const head={...base,'Content-Type':row.mime,'Accept-Ranges':'bytes','Cache-Control':'public, max-age=86400','Cross-Origin-Resource-Policy':'same-origin'};
 let start=0,end=row.size-1,partial=false;
 const range=/^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range')||'');
 if(range&&(range[1]||range[2])){
  partial=true;
  if(range[1]){start=+range[1];if(range[2])end=Math.min(+range[2],row.size-1);}
  else start=Math.max(0,row.size-+range[2]);
  if(start>end||start>=row.size)return new Response(null,{status:416,headers:{...head,'Content-Range':'bytes */'+row.size}});
  end=Math.min(end,start+4*CHUNK-1); // answer at most ~4 MB per request; the player asks for more
 }
 const first=Math.floor(start/CHUNK),last=Math.floor(end/CHUNK);
 if(request.method==='HEAD')return new Response(null,{status:partial?206:200,headers:{...head,'Content-Length':String(end-start+1),...(partial?{'Content-Range':`bytes ${start}-${end}/${row.size}`}:{})}});
 let next=first,asked=first;const parts=new Map(),origin=new URL(request.url).origin;
 const ahead=()=>{while(asked<=last&&asked<next+AHEAD){const p=loadPart(db,id,asked,origin,later);p.catch(()=>{});parts.set(asked++,p);}};
 const stream=new ReadableStream({
  async pull(controller){
   const i=next;if(i>last){controller.close();return;}
   ahead();let bytes;try{bytes=await parts.get(i);}catch(e){controller.error(e);return;}
   parts.delete(i);next++;const from=i===first?start-i*CHUNK:0,to=i===last?end-i*CHUNK+1:bytes.length;
   controller.enqueue(new Uint8Array(bytes.buffer,bytes.byteOffset+from,to-from));
   if(i===last)controller.close();
  }
 });
 return new Response(stream,{status:partial?206:200,headers:{...head,'Content-Length':String(end-start+1),...(partial?{'Content-Range':`bytes ${start}-${end}/${row.size}`}:{})}});
}

export async function handleTrailers(request,env,later=()=>{}){
 try{
  const url=new URL(request.url),action=url.pathname.split('/').at(-1),db=env.DB;
  const writes=request.method==='POST';
  if(writes&&(request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('origin')&&request.headers.get('origin')!==url.origin))return reply({message:'Open Trailers & Teasers from the arcade.'},403);
  if(action==='access'&&request.method==='GET')return reply({admin:await isAdmin(request,env)});
  if(!db)return reply({message:'Trailers are temporarily unavailable.'},503);
  await ensure(db);
  if(action==='feed'&&request.method==='GET'){
   const rows=(await db.prepare("SELECT id,kind,title,game_id,description,youtube_id,size,duration,created_at,poster<>'' AS poster FROM arcade_trailers WHERE youtube_id<>'' OR chunks>0 ORDER BY created_at DESC LIMIT 100").all()).results||[];
   return reply({videos:rows.map(view)});
  }
  if(action==='video'&&(request.method==='GET'||request.method==='HEAD')){
   const id=url.searchParams.get('id')||'';if(!/^[a-f0-9-]{36}$/.test(id))return new Response('Video unavailable.',{status:404,headers:base});
   return serveVideo(request,db,id,later);
  }
  if(action==='poster'&&request.method==='GET'){
   const id=url.searchParams.get('id')||'',row=/^[a-f0-9-]{36}$/.test(id)&&await db.prepare('SELECT poster FROM arcade_trailers WHERE id=?').bind(id).first();
   const m=row&&/^data:(image\/(?:jpeg|webp|png));base64,(.+)$/.exec(row.poster);
   if(!m)return new Response('Not found',{status:404,headers:base});
   return new Response(Buffer.from(m[2],'base64'),{headers:{...base,'Content-Type':m[1],'Cache-Control':'public, max-age=86400'}});
  }
  if(!writes||!['publish','remove','begin','chunk','finish'].includes(action))return reply({message:'Unsupported request.'},405);
  if(!await isAdmin(request,env))return reply({message:'Enter the admin password to publish trailers.'},403);
  if(action==='remove'){
   let data={};try{data=await request.json();}catch{}
   if(typeof data?.id!=='string'||!/^[a-f0-9-]{36}$/.test(data.id))fail(400,'Pick a video.');
   await db.batch([db.prepare('DELETE FROM arcade_trailer_chunks WHERE trailer_id=?').bind(data.id),db.prepare('DELETE FROM arcade_trailers WHERE id=?').bind(data.id)]);
   return reply({ok:true});
  }
  if(action==='begin'){
   let data={};try{data=await request.json();}catch{}
   const fields=data&&typeof data==='object'?data:{},meta=validateTrailer(fields),poster=posterOf(fields.poster),size=fields.size;
   if(!Number.isSafeInteger(size)||size<1)fail(400,'Choose a video file.');
   const id=crypto.randomUUID(),at=Date.now(),old="SELECT id FROM arcade_trailers WHERE youtube_id='' AND chunks=0 AND created_at<?";
   await db.batch([
    db.prepare('DELETE FROM arcade_trailer_chunks WHERE trailer_id IN ('+old+')').bind(at-ABANDONED),
    db.prepare("DELETE FROM arcade_trailers WHERE youtube_id='' AND chunks=0 AND created_at<?").bind(at-ABANDONED),
    db.prepare('INSERT INTO arcade_trailers(id,kind,title,game_id,description,size,chunks,duration,poster,created_at) VALUES(?,?,?,?,?,?,0,?,?,?)').bind(id,meta.kind,meta.title,meta.gameId,meta.description,size,Math.max(0,Math.min(86400,Number(fields.duration)||0)),poster,at)
   ]);
   return reply({ok:true,id,chunkSize:CHUNK,chunks:Math.ceil(size/CHUNK)},201);
  }
  if(action==='chunk'||action==='finish'){
   const id=url.searchParams.get('id')||'',row=/^[a-f0-9-]{36}$/.test(id)&&await db.prepare("SELECT mime,size FROM arcade_trailers WHERE id=? AND youtube_id='' AND chunks=0").bind(id).first();
   if(!row)fail(404,'That upload is no longer open. Please publish it again.');
   const total=Math.ceil(row.size/CHUNK);
   if(action==='finish'){
    const {n}=await db.prepare('SELECT COUNT(*) AS n FROM arcade_trailer_chunks WHERE trailer_id=?').bind(id).first();
    if(n!==total||!row.mime)fail(409,'Part of that video is missing. Please publish it again.');
    await db.prepare('UPDATE arcade_trailers SET chunks=?,created_at=? WHERE id=?').bind(total,Date.now(),id).run();
    return reply({ok:true,id},201);
   }
   const text=url.searchParams.get('index')||'',index=/^\d{1,9}$/.test(text)?+text:-1;
   if(index<0||index>=total)fail(400,'That part of the video is out of range.');
   const expected=index===total-1?row.size-index*CHUNK:CHUNK;
   if(Number(request.headers.get('content-length')||0)>CHUNK)fail(413,'That part of the video is too large.');
   const bytes=new Uint8Array(await request.arrayBuffer());
   if(bytes.length!==expected)fail(400,'That part of the video is incomplete.');
   if(index===0){
    const mime=sniff(bytes);if(!mime)fail(415,'Use an MP4 or WebM video.');
    await db.prepare('UPDATE arcade_trailers SET mime=? WHERE id=?').bind(mime,id).run();
   }
   await db.prepare('INSERT OR REPLACE INTO arcade_trailer_chunks(trailer_id,idx,data) VALUES(?,?,?)').bind(id,index,Buffer.from(bytes.buffer,bytes.byteOffset,bytes.length).toString('base64')).run();
   return reply({ok:true});
  }
  // publish: multipart form with kind, title, description, gameId, poster (data URL), duration, and youtube or video.
  if(Number(request.headers.get('content-length')||0)>SINGLE_REQUEST+MAX_POSTER+64*1024)fail(413,'Refresh the arcade, then publish that video again.');
  let form;try{form=await request.formData();}catch{fail(400,'Use the publish form.');}
  const fields=Object.fromEntries([...form.entries()].filter(([,v])=>typeof v==='string'));
  const meta=validateTrailer(fields),poster=posterOf(fields.poster),duration=Math.max(0,Math.min(86400,Number(fields.duration)||0));
  const id=crypto.randomUUID(),at=Date.now(),file=form.get('video'),yt=youtubeId(fields.youtube||'');
  if(yt){
   await db.prepare('INSERT INTO arcade_trailers(id,kind,title,game_id,description,youtube_id,poster,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,meta.kind,meta.title,meta.gameId,meta.description,yt,poster,at).run();
   return reply({ok:true,id},201);
  }
  if(!file||typeof file==='string'||!file.size)fail(400,'Upload a video file or paste a YouTube link.');
  if(file.size>SINGLE_REQUEST)fail(413,'Refresh the arcade, then publish that video again.');
  const bytes=new Uint8Array(await file.arrayBuffer()),mime=sniff(bytes);
  if(!mime)fail(415,'Use an MP4 or WebM video.');
  const chunks=Math.ceil(bytes.length/CHUNK);
  // The row is written with chunks=0 first so a half-uploaded video never shows in the feed.
  await db.prepare('INSERT INTO arcade_trailers(id,kind,title,game_id,description,mime,size,chunks,duration,poster,created_at) VALUES(?,?,?,?,?,?,?,0,?,?,?)').bind(id,meta.kind,meta.title,meta.gameId,meta.description,mime,bytes.length,duration,poster,at).run();
  try{
   // one ~1.3 MB row per call keeps each D1 request small
   for(let j=0;j<chunks;j++)await db.prepare('INSERT INTO arcade_trailer_chunks(trailer_id,idx,data) VALUES(?,?,?)').bind(id,j,Buffer.from(bytes.buffer,bytes.byteOffset+j*CHUNK,Math.min(CHUNK,bytes.length-j*CHUNK)).toString('base64')).run();
   await db.prepare('UPDATE arcade_trailers SET chunks=? WHERE id=?').bind(chunks,id).run();
  }catch(e){
   await db.batch([db.prepare('DELETE FROM arcade_trailer_chunks WHERE trailer_id=?').bind(id),db.prepare('DELETE FROM arcade_trailers WHERE id=?').bind(id)]).catch(()=>{});
   throw e;
  }
  return reply({ok:true,id},201);
 }catch(e){return reply({message:e.status?e.message:'Trailers are temporarily unavailable. Please try again.'},e.status||503);}
}
