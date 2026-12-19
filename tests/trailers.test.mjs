import test from 'node:test';import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';
import {handleTrailers,youtubeId,validateTrailer,CHUNK} from '../lib/trailers.mjs';
import {plan} from '../public/trailer-compress.js';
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
test('large files upload in parts, stay hidden until finished, and stream back',async t=>{
 const DB=database();t.after(()=>DB.sql.close());const env={DB,ADMIN_PASSWORD:'admin'};
 const call=(action,init={},admin=true)=>handleTrailers(new Request(origin+'/api/trailers/'+action,{...init,headers:{origin,...(admin?{'x-arcade-admin':'admin'}:{}),...init.headers}}),env);
 const json=data=>({method:'POST',body:JSON.stringify(data)}),size=CHUNK*30+777,bytes=new Uint8Array(size);for(let i=0;i<size;i++)bytes[i]=i*13%251;bytes.set([0,0,0,32,...[...'ftyp'].map(c=>c.charCodeAt(0))]);
 const meta={kind:'trailer',title:'Big one',gameId:'',description:'',size,duration:'60'},piece=i=>({method:'POST',body:bytes.slice(i*CHUNK,(i+1)*CHUNK)});
 assert.equal((await call('begin',json(meta),false)).status,403);
 for(const wrong of [0,-5,1.5,'9',undefined])assert.equal((await call('begin',json({...meta,size:wrong}))).status,400);
 const {id,chunks,chunkSize}=await (await call('begin',json(meta))).json();assert.equal(chunks,31);assert.equal(chunkSize,CHUNK);
 const part=(i,init=piece(i),admin=true)=>call('chunk?id='+id+'&index='+i,init,admin);
 assert.equal((await part(0,piece(0),false)).status,403);
 assert.equal((await part(31,piece(0))).status,400);assert.equal((await part(1,piece(30))).status,400);
 assert.equal((await part(0,{method:'POST',body:new Uint8Array(CHUNK)})).status,415);
 for(const i of [0,...Array.from({length:29},(_,k)=>30-k)])assert.equal((await part(i)).status,200);
 assert.equal((await part(5)).status,200); // a part may be sent twice
 assert.equal((await call('finish?id='+id,{method:'POST'})).status,409);
 assert.equal((await (await call('feed')).json()).videos.length,0);assert.equal((await call('video?id='+id)).status,404);
 assert.equal((await part(1)).status,200);assert.equal((await call('finish?id='+id,{method:'POST'},false)).status,403);assert.equal((await call('finish?id='+id,{method:'POST'})).status,201);
 assert.equal((await part(1)).status,404); // closed once published
 const {videos}=await (await call('feed')).json();assert.equal(videos[0].size,size);assert.equal(videos[0].duration,60);
 assert.deepEqual(new Uint8Array(await (await call('video?id='+id)).arrayBuffer()),bytes);
});
test('abandoned uploads are cleared',async t=>{
 const DB=database();t.after(()=>DB.sql.close());const env={DB,ADMIN_PASSWORD:'admin'},begin=()=>handleTrailers(new Request(origin+'/api/trailers/begin',{method:'POST',body:JSON.stringify({kind:'teaser',title:'x',size:50}),headers:{origin,'x-arcade-admin':'admin'}}),env);
 const {id}=await (await begin()).json();DB.sql.prepare('INSERT INTO arcade_trailer_chunks VALUES(?,0,?)').run(id,'AA==');DB.sql.prepare('UPDATE arcade_trailers SET created_at=1').run();
 await begin();assert.equal(DB.sql.prepare('SELECT COUNT(*) n FROM arcade_trailers').get().n,1);assert.equal(DB.sql.prepare('SELECT COUNT(*) n FROM arcade_trailer_chunks').get().n,0);
});
test('a database read that hangs or fails is tried again, so the video keeps playing',async t=>{
 const DB=database();t.after(()=>DB.sql.close());const env={DB,ADMIN_PASSWORD:'admin'},size=CHUNK*5+9,bytes=new Uint8Array(size);for(let i=0;i<size;i++)bytes[i]=i*11%251;bytes.set([0,0,0,32,...[...'ftyp'].map(c=>c.charCodeAt(0))]);
 const call=(a,init={})=>handleTrailers(new Request(origin+'/api/trailers/'+a,{...init,headers:{origin,'x-arcade-admin':'admin',...init.headers}}),env);
 const {id}=await (await call('begin',{method:'POST',body:JSON.stringify({kind:'trailer',title:'x',size})})).json();
 for(let i=0;i<6;i++)await call('chunk?id='+id+'&index='+i,{method:'POST',body:bytes.slice(i*CHUNK,(i+1)*CHUNK)});await call('finish?id='+id,{method:'POST'});
 const real=DB.prepare.bind(DB),seen={};DB.prepare=s=>{const q=real(s);if(!s.startsWith('SELECT data'))return q;return {bind(v,i){const r=q.bind(v,i);return {first:()=>{seen[i]=(seen[i]||0)+1;if(seen[i]===1&&i===1)return new Promise(()=>{});if(seen[i]===1&&i===3)return Promise.reject(Error('busy'));return r.first();}};}};};
 const at=Date.now();assert.deepEqual(new Uint8Array(await (await call('video?id='+id)).arrayBuffer()),bytes);assert.ok(Date.now()-at<4000);assert.equal(seen[1],2);assert.equal(seen[3],2);assert.equal(seen[0],1);
});
test('only heavy trailers are compressed',()=>{
 const take=plan({width:1280,height:720,fps:60,size:28329017,duration:60});assert.deepEqual([take.width,take.height,take.fps],[1280,720,30]);assert.ok(take.video+take.audio<2_000_000);
 assert.equal(plan({width:1280,height:720,fps:30,size:13_000_000,duration:60}),null);
 const tall=plan({width:1080,height:1920,fps:30,size:60_000_000,duration:60});assert.deepEqual([tall.width,tall.height],[720,1280]);
 assert.ok(plan({width:640,height:360,fps:60,size:9e6,duration:60}).video<=1_200_000);
});
