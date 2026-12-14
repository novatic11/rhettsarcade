import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {handleTrailers,youtubeId,validateTrailer,CHUNK} from '../lib/trailers.mjs';
function database(){const sql=new DatabaseSync(':memory:');return {sql,async exec(s){sql.exec(s)},prepare(s){const wrap=args=>({bind(...v){return wrap(v)},async first(){return sql.prepare(s).get(...args)||null},async all(){return {results:sql.prepare(s).all(...args)}},async run(){return sql.prepare(s).run(...args)}});return wrap([])},async batch(statements){sql.exec('BEGIN');try{for(const s of statements)await s.run();sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}};}
const origin='https://arcade.example';
test('admin publishes an uploaded clip and a YouTube trailer; anyone can stream with ranges',async t=>{
 const DB=database();t.after(()=>DB.sql.close());const env={DB,ADMIN_PASSWORD:'admin'};
 const call=(action,init={},admin=false)=>handleTrailers(new Request(origin+'/api/trailers/'+action,{...init,headers:{origin,...(admin?{'x-arcade-admin':'admin'}:{}),...init.headers}}),env);
 const size=CHUNK*2+1234,bytes=new Uint8Array(size);for(let i=0;i<size;i++)bytes[i]=i*7%251;bytes.set([0,0,0,32,...[...'ftyp'].map(c=>c.charCodeAt(0))]);
 const form=()=>{const f=new FormData();f.set('kind','trailer');f.set('title','Rock Bottom 2.0');f.set('gameId','rock-bottom');f.set('description','Launch trailer');f.set('video',new Blob([bytes],{type:'video/mp4'}),'t.mp4');return f;};
 assert.equal((await call('publish',{method:'POST',body:form()})).status,403);
 assert.equal((await call('publish',{method:'POST',body:form(),headers:{origin:'https://evil.example'}},true)).status,403);
 const made=await call('publish',{method:'POST',body:form()},true);assert.equal(made.status,201);const {id}=await made.json();
 const yt=new FormData();yt.set('kind','teaser');yt.set('title','Sneak peek');yt.set('youtube','https://youtu.be/dQw4w9WgXcQ?si=x');
 assert.equal((await call('publish',{method:'POST',body:yt},true)).status,201);
 const feed=await (await call('feed')).json();assert.equal(feed.videos.length,2);
 const clip=feed.videos.find(v=>v.id===id);assert.equal(clip.video,'/api/trailers/video?id='+id);assert.equal(clip.size,size);
 assert.equal(feed.videos.find(v=>v.youtube).youtube,'dQw4w9WgXcQ');
 const whole=await call('video?id='+id);assert.equal(whole.status,200);assert.equal(whole.headers.get('content-type'),'video/mp4');assert.deepEqual(new Uint8Array(await whole.arrayBuffer()),bytes);
 const from=CHUNK-10,to=CHUNK*2+5,part=await call('video?id='+id,{headers:{range:`bytes=${from}-${to}`}});
 assert.equal(part.status,206);assert.equal(part.headers.get('content-range'),`bytes ${from}-${to}/${size}`);assert.deepEqual(new Uint8Array(await part.arrayBuffer()),bytes.slice(from,to+1));
 const tail=await call('video?id='+id,{headers:{range:'bytes=-100'}});assert.deepEqual(new Uint8Array(await tail.arrayBuffer()),bytes.slice(size-100));
 assert.equal((await call('video?id='+id,{headers:{range:`bytes=${size}-`}})).status,416);
 assert.equal((await call('remove',{method:'POST',body:JSON.stringify({id})})).status,403);
 assert.equal((await call('remove',{method:'POST',body:JSON.stringify({id}),headers:{'content-type':'application/json'}},true)).status,200);
 assert.equal((await call('video?id='+id)).status,404);assert.equal(DB.sql.prepare('SELECT COUNT(*) n FROM arcade_trailer_chunks').get().n,0);
});
test('rejects non-video files',async t=>{
 const DB=database();t.after(()=>DB.sql.close());const f=new FormData();f.set('kind','teaser');f.set('title','x');f.set('video',new Blob(['<html>']),'x.mp4');
 const r=await handleTrailers(new Request(origin+'/api/trailers/publish',{method:'POST',body:f,headers:{origin,'x-arcade-admin':'a'}}),{DB,ADMIN_PASSWORD:'a'});assert.equal(r.status,415);
});
test('youtube links and fields',()=>{
 for(const l of ['https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://youtu.be/dQw4w9WgXcQ','https://youtube.com/shorts/dQw4w9WgXcQ','https://www.youtube.com/embed/dQw4w9WgXcQ'])assert.equal(youtubeId(l),'dQw4w9WgXcQ');
 for(const l of ['https://vimeo.com/1','not a link','https://youtube.com/watch?v=bad'])assert.throws(()=>youtubeId(l));
 assert.throws(()=>validateTrailer({kind:'movie',title:'x'}));assert.throws(()=>validateTrailer({kind:'trailer',title:''}));assert.equal(validateTrailer({kind:'teaser',title:' Hi '}).title,'Hi');
});
