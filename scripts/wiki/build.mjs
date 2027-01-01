// Makes public/wiki.json, the data behind the Wiki page, from the games themselves.
// Run "node scripts/wiki/build.mjs" after a game gains or changes things. tests/wiki.test.mjs fails if it is out of date.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {readRows,scripts} from './read-game.mjs';
import {GAMES,DESCRIBE,SPECIAL,title} from './games.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const at=(...p)=>path.join(root,...p),json=p=>JSON.parse(fs.readFileSync(at(p),'utf8'));
const tidy=s=>String(s??'').replace(/<[^>]*>/g,'').replace(/\s+/g,' ').trim();
const fits=(where,c)=>where instanceof RegExp?where.test(c):where.endsWith('.*')?c.startsWith(where.slice(0,-1))&&/^\w+$/.test(c.slice(where.length-1)):c===where;

export async function build(){
 const info=json('public/game-info.json');
 // Only released and archived games. Playtest is private, so its games join when they come out.
 const games=[...json('public/games.json'),...json('public/junkyard-games.json'),...json('public/vr-games.json')].filter((g,i,l)=>l.findIndex(x=>x.id===g.id)===i);
 const items=[],problems=[];
 for(const [g,game] of games.entries()){
  const seen=new Map(),tips=info[game.id];
  items.push({g,k:'Game',n:game.title,d:tidy(game.description),x:tidy([...(tips?.controls||[game.controls])].join(' ')),f:[game.genre,...(tips?.session?[tips.session]:[])]});
  for(const [file,where,kind,describe,facts] of GAMES[game.id]||[]){
   const full=at('public/games',game.id,file),special=SPECIAL[game.id+' '+(typeof describe==='string'&&SPECIAL[game.id+' '+describe]?describe:where)];
   let found;
   if(special)found=await special({code:scripts(full).join('\n'),load:()=>import(pathToFileURL(full))});
   else{
    const all=readRows(full),rows=all.filter(r=>fits(where,r._c)),names=new Map(rows.filter(r=>r.t).map(r=>[r.t[0],r.t[1]]));
    found=rows.flatMap(r=>{if(r.t&&names.has(r.t[3]))r.parentName=names.get(r.t[3]);const own=(typeof describe==='string'?DESCRIBE[describe]:describe||(r=>({text:r.desc||r.description||r.text||r.blurb})))(r,all);return [own].flat().filter(Boolean).map(o=>({name:r.name,...o,facts:[...(o.facts||[]),...(facts?.(r)||[])]}));});
   }
   let kept=0;
   for(const e of found){
    const name=title(tidy(e?.name)),text=tidy(e?.text);if(!name||!text)continue;kept++;
    const id=(e.kind||kind)+'|'+name.toLowerCase(),old=seen.get(id);if(old&&old.d===text)continue;
    const item={g,k:e.kind||kind,n:name,d:text};if(e.extra&&tidy(e.extra))item.x=tidy(e.extra);
    const f=[...new Set((e.facts||[]).map(tidy).filter(Boolean))];if(f.length)item.f=f;
    seen.set(id,item);items.push(item);
   }
   if(!kept)problems.push(game.id+' '+file+' '+where);
  }
 }
 if(problems.length)throw new Error('The Wiki found nothing in: '+problems.join('; '));
 return {games:games.map(g=>({id:g.id,title:g.title,cover:g.cover,...(g.archived?{archived:true}:{})})),items};
}
export const print=data=>'{"games":'+JSON.stringify(data.games)+',\n"items":[\n'+data.items.map(i=>JSON.stringify(i)).join(',\n')+'\n]}\n';
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){const data=await build();fs.writeFileSync(at('public/wiki.json'),print(data));console.log(data.items.length+' entries from '+data.games.length+' games');}
