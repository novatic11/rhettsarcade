import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

// Big binary files would not all fit inside the Worker (Cloudflare allows 10 MB), so a build leaves them out of it and
// scripts/build-arcade.mjs copies them to dist/client/_playtest. The Worker answers every request for that folder itself
// (run_worker_first in vite.config.ts), so they still need the Playtest password.
export const OUTSIDE='_playtest',outside=(name,size)=>/\.(bin|webp|png|jpe?g|mp3|ogg|wasm)$/i.test(name)&&size>4096;
export function copyOutside(client,root=fileURLToPath(new URL('../playtest/games/',import.meta.url))){
 const to=path.join(client,OUTSIDE);fs.rmSync(to,{recursive:true,force:true});let n=0;
 const walk=dir=>{for(const f of fs.readdirSync(dir,{withFileTypes:true})){if(f.name.startsWith('.'))continue;const full=path.join(dir,f.name);if(f.isDirectory())walk(full);else if(outside(f.name,fs.statSync(full).size)){const out=path.join(to,path.relative(root,full));fs.mkdirSync(path.dirname(out),{recursive:true});fs.copyFileSync(full,out);n++;}}};
 if(fs.existsSync(root))walk(root);return n;
}
export function playtestAssets(){let build=false;
 const id='virtual:arcade-playtest-assets',resolved='\0'+id;
 const root=fileURLToPath(new URL('../playtest/games/',import.meta.url));
 return {name:'arcade-playtest-assets',configResolved(c){build=c.command==='build';},resolveId(value){if(value===id)return resolved;},load(value){
  if(value!==resolved)return;
  const files=Object.create(null);
  const collect=dir=>{for(const file of fs.readdirSync(dir,{withFileTypes:true})){
   if(file.name.startsWith('.'))continue;
   const full=path.join(dir,file.name);
   if(file.isDirectory())collect(full);
   else if(file.isFile()){this.addWatchFile(full);files[path.relative(root,full).split(path.sep).join('/')]=build&&outside(file.name,fs.statSync(full).size)?null:fs.readFileSync(full).toString('base64');}
  }};
  if(fs.existsSync(root))collect(root);
  return 'export default '+JSON.stringify(files)+';';
 }};
}
