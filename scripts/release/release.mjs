// Moves finished Playtest games into the main library: node scripts/release/release.mjs [game id…]
// With no ids it releases every game in scripts/release/games.mjs that is still in Playtest.
// It only changes files. Nothing is public until the result is committed and pushed. --root=<folder> tries it on a copy.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {gameBuildFingerprint} from '../sync-games.mjs';
import {RELEASES} from './games.mjs';

const here=path.dirname(fileURLToPath(import.meta.url)),args=process.argv.slice(2);
const root=path.resolve(args.find(a=>a.startsWith('--root='))?.slice(7)||path.join(here,'../..')),at=(...p)=>path.join(root,...p);
const files=new Map(),read=f=>files.get(f)??fs.readFileSync(at(f),'utf8'),json=f=>JSON.parse(read(f));
const eol=s=>/\r\n/.test(s)?'\r\n':'\n';
const setJson=(f,v,indent=2)=>files.set(f,JSON.stringify(v,null,indent).replaceAll('\n',eol(read(f)))+eol(read(f)));
/** Puts text before an anchor that must appear exactly once. */
const before=(f,anchor,text)=>{const s=read(f),e=s.indexOf(anchor);if(e<0||s.indexOf(anchor,e+1)>=0)throw Error('Expected one "'+anchor+'" in '+f);files.set(f,s.slice(0,e)+text.replaceAll('\n',eol(s))+s.slice(e));};

const waiting=json('playtest/catalog.json').map(g=>g.id),asked=args.filter(a=>!a.startsWith('--')),ids=asked.length?asked:Object.keys(RELEASES).filter(id=>waiting.includes(id));
if(!fs.existsSync(at('node_modules/acorn')))throw Error('Run npm ci in '+root+' first. The Wiki needs it.');
if(!ids.length)throw Error('No game is waiting to be released.');
for(const id of ids){
 if(!RELEASES[id])throw Error('No release details for '+id+' in scripts/release/games.mjs');
 if(!waiting.includes(id)||!fs.existsSync(at('playtest/games',id,'index.html')))throw Error(id+' is not in Playtest.');
 if(RELEASES[id].needs&&!fs.existsSync(at('playtest/games',id,RELEASES[id].needs)))throw Error(id+' is missing '+RELEASES[id].needs+'. Its release text describes a newer version, so merge that first.');
 if(fs.existsSync(at('public/games',id)))throw Error('public/games/'+id+' already exists.');
}

// Work everything out first, so a problem stops the release before any file changes.
let time=Date.now()-ids.length*1000;const moves=[];
for(const id of ids){
 const R=RELEASES[id],card=json('playtest/catalog.json').find(g=>g.id===id),date=new Date(time+=1000).toISOString();
 const games=json('public/games.json'),spot=games.findIndex(g=>g.id===R.after);if(spot<0)throw Error('Unknown position: after '+R.after);
 games.splice(spot+1,0,{id,title:card.title,choiceQuote:'',genre:card.genre,status:'released',description:R.description||card.description,controls:R.controls||card.controls,number:'',color:R.color,accent:R.accent,url:'games/'+id+'/',cover:'covers/'+id+'.webp',coverAlt:card.coverAlt,releasedAt:date,updatedAt:date,buildSha256:''});
 games.forEach((g,i)=>g.number=String(i+1).padStart(2,'0'));setJson('public/games.json',games);
 setJson('playtest/catalog.json',json('playtest/catalog.json').filter(g=>g.id!==id));
 setJson('public/game-info.json',{...json('public/game-info.json'),[id]:R.info});
 setJson('public/game-previews.json',{...json('public/game-previews.json'),[id]:{src:'previews/'+id+'.webp',alt:R.previewAlt}});
 setJson('game-sources.json',[...json('game-sources.json'),{id,title:card.title,mode:'bundled',source:'public/games/'+id,originalSource:'Playtest build playtest/games/'+id}]);
 setJson('public/updates.json',[{id:id+'-release',gameId:id,date,...R.update},...json('public/updates.json')],1);
 before('public/app.js',"'the-undercroft':'#b29df0'","'"+id+"':'"+R.tint+"',");
 before('public/save-code.js'," {id:'stellar-forge-2',",` {id:'${id}',title:'${card.title}',keys:[${R.saves.map(k=>"'"+k+"'").join(',')}]},\n`);
 before('public/arcade-model.js'," if(id==='stellar-forge-2'){",R.record+'\n');
 before('public/game-achievements.js','const uc2=s=>',R.helpers+'\n');
 before('public/game-achievements.js'," 'the-undercroft-2':[",` '${id}':[\n${R.achievements}\n ],\n`);
 moves.push([id,card.cover.split('/').at(-1)]);
}
// Tests, tools and notes that name the old folder follow the game.
const textFiles=['GAME-UPDATES.md',...['tests','scripts/survival'].flatMap(d=>fs.readdirSync(at(d)).filter(f=>/\.(m?js|py)$/.test(f)).map(f=>d+'/'+f))];
for(const f of textFiles){const s=read(f);let t=s;for(const id of ids){t=t.replaceAll('playtest/games/'+id,'public/games/'+id);const title=json('public/games.json').find(g=>g.id===id).title;t=t.replace(title+' is a Playtest prototype in',title+' was released from Playtest and lives in').replace(title+' is a Playtest game in',title+' was released from Playtest and lives in');}if(t!==s)files.set(f,t);}

for(const [id,cover] of moves){
 fs.renameSync(at('playtest/games',id),at('public/games',id));
 fs.renameSync(at('public/games',id,cover),at('public/covers',id+'.webp'));
 fs.copyFileSync(path.join(here,id+'.webp'),at('public/previews',id+'.webp'));
}
const games=json('public/games.json');for(const g of games)if(ids.includes(g.id))g.buildSha256=gameBuildFingerprint(at('public/games',g.id));setJson('public/games.json',games);
for(const [f,s] of files)fs.writeFileSync(at(f),s);
execFileSync(process.execPath,[at('scripts/wiki/build.mjs')],{stdio:'inherit',windowsHide:true});
console.log('Ready to publish: '+ids.join(', ')+'. Run the tests, then commit and push.');
