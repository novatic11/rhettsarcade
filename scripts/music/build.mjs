// Records the games' music for the arcade's Music Player.
//   node scripts/music/build.mjs            every song
//   node scripts/music/build.mjs mech-boss  some songs (by id, or by game id)
//   node scripts/music/build.mjs --part=1/4  a quarter of them (run four at once to finish sooner, then --list)
//   node scripts/music/build.mjs --list     only rewrite public/music.json
// Needs ffmpeg and Microsoft Edge or Chrome (set BROWSER to its path if it isn't found).
import http from 'node:http';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {spawn,spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {TRACKS} from './tracks.js';
const here=path.dirname(fileURLToPath(import.meta.url)),root=path.resolve(here,'../..'),pub=path.join(root,'public'),out=path.join(pub,'music');
const args=process.argv.slice(2),listOnly=args.includes('--list'),want=args.filter(a=>!a.startsWith('--'));
const [part,parts]=(args.find(a=>a.startsWith('--part='))?.slice(7)||'1/1').split('/').map(Number);
const todo=listOnly?[]:TRACKS.filter(t=>!want.length||want.includes(t.id)||want.includes(t.game)).filter((t,i)=>i%parts===part-1),failed=[];
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'arcade-music-'));fs.mkdirSync(out,{recursive:true});
const ff=a=>{const r=spawnSync('ffmpeg',['-hide_banner','-nostats','-y',...a],{encoding:'utf8',maxBuffer:1<<28,windowsHide:true});if(r.status!==0)throw Error(r.error?.message||r.stderr.trim().split('\n').slice(-3).join(' | '));return r.stderr;};
const FADE=4.5;
// Same loudness for every song, no silence at the start and a fade at the end.
function encode(t,input){
 const trim='silenceremove=start_periods=1:start_threshold=-60dB',stats=JSON.parse(ff([...input,'-af',trim+',loudnorm=I=-17:TP=-1.5:LRA=20:print_format=json','-f','null','-']).match(/\{[^{}]*"input_i"[^{}]*\}/)[0]);
 if(!(Number(stats.input_i)>-60))throw Error('The recording is silent');
 const gain=Math.min(-17-stats.input_i,-1.5-stats.input_tp+(t.push||6));
 ff([...input,'-af',trim+`,volume=${gain.toFixed(2)}dB,alimiter=limit=.84:level=disabled,afade=t=in:d=0.02,afade=t=out:st=${t.secs-(t.fade??FADE)-.4}:d=${t.fade??FADE}`,'-t',String(t.secs-.4),'-map_metadata','-1','-ar','44100','-ac','2','-c:a','aac','-b:a','80k','-movflags','+faststart',path.join(out,t.id+'.m4a')]);
 console.log('  '+t.id+'  '+Number(stats.input_i).toFixed(1)+' LUFS, gain '+gain.toFixed(1)+' dB');
}
const attempt=(t,fn)=>{try{fn();}catch(e){failed.push(t.id);console.error('  '+t.id+' FAILED: '+e.message);}};
for(const t of todo.filter(t=>t.file))attempt(t,()=>{
 let file=path.join(root,t.file);
 if(t.embed){const found=new RegExp("const "+t.embed+" = '([^']+)'").exec(fs.readFileSync(file,'utf8'));if(!found)throw Error(t.embed+' is not in '+t.file);file=path.join(tmp,'song.mp3');fs.writeFileSync(file,Buffer.from(found[1],'base64'));}
 encode(t,['-ss',String(t.from),'-i',file]);
});
const live=todo.filter(t=>!t.file);
if(live.length)await new Promise((done,fail)=>{
 const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.json':'application/json'};let browser;
 const server=http.createServer((req,res)=>{
  const url=new URL(req.url,'http://x');
  if(req.method==='POST'){const chunks=[];req.on('data',c=>chunks.push(c)).on('end',()=>{
   const i=live.findIndex(t=>t.id===url.searchParams.get('id')),t=live[i],body=Buffer.concat(chunks);
   if(url.pathname==='/_fail'){failed.push(t.id);console.error('  '+t.id+' FAILED: '+body);}
   else attempt(t,()=>{const raw=path.join(tmp,'song.f32');fs.writeFileSync(raw,body);encode(t,['-f','f32le','-ar','44100','-ac','2','-i',raw]);});
   res.end(live[i+1]?.id||'');if(!live[i+1]){browser.kill();server.close(done);server.closeAllConnections();}});return;}
  const base=url.pathname.startsWith('/games/')?pub:here,file=path.join(base,decodeURIComponent(url.pathname));
  if(!file.startsWith(base)||!fs.existsSync(file)||fs.statSync(file).isDirectory()){res.writeHead(404).end();return;}
  res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});fs.createReadStream(file).pipe(res);
 }).listen(0,'127.0.0.1',()=>{
  const exe=[process.env.BROWSER,'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Google/Chrome/Application/chrome.exe','/usr/bin/google-chrome','/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p=>p&&fs.existsSync(p));
  if(!exe)return fail(Error('No browser found. Set BROWSER to the path of Edge or Chrome.'));
  browser=spawn(exe,['--headless=new','--no-first-run','--disable-extensions','--user-data-dir='+path.join(tmp,'profile'),'http://127.0.0.1:'+server.address().port+'/record.html?id='+live[0].id],{stdio:'ignore',windowsHide:true});
 });
});
// The list the player reads. Lengths come from the files themselves.
const seconds=file=>{const m=/Duration: (\d+):(\d+):([\d.]+)/.exec(spawnSync('ffmpeg',['-hide_banner','-i',file],{encoding:'utf8',windowsHide:true}).stderr);return Math.round(m[1]*3600+m[2]*60+ +m[3]);};
const list=TRACKS.filter(t=>fs.existsSync(path.join(out,t.id+'.m4a'))).map(t=>({id:t.id,game:t.game,title:t.title,seconds:seconds(path.join(out,t.id+'.m4a'))}));
fs.writeFileSync(path.join(pub,'music.json'),'[\n'+list.map(t=>' '+JSON.stringify(t)).join(',\n')+'\n]\n');
try{fs.rmSync(tmp,{recursive:true,force:true,maxRetries:5,retryDelay:300});}catch{}
console.log(list.length+' songs in public/music.json'+(failed.length?'. Failed: '+failed.join(', '):''));
if(failed.length)process.exitCode=1;
