// Reads scenes/*.glsl. Each scene starts with "//# <theme id> [veil]": veil (0-1) fades the art toward the theme's
// background colour so text on top stays readable. Every theme gets its own picture.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const dir=path.join(path.dirname(fileURLToPath(import.meta.url)),'scenes');
export const SCENES=new Map();
for(const file of fs.readdirSync(dir).filter(f=>f.endsWith('.glsl')&&f!=='lib.glsl').sort()){
 for(const part of fs.readFileSync(path.join(dir,file),'utf8').replace(/\r\n/g,'\n').split(/^\/\/# /m).slice(1)){
  const [head,...body]=part.split('\n'),[id,veil='0.12']=head.trim().split(/\s+/);
  if(SCENES.has(id))throw new Error('duplicate scene '+id);
  SCENES.set(id,'// veil '+Number(veil).toFixed(3)+'\n'+body.join('\n').trim()+'\n');
 }
}
export const engine=()=>fs.readFileSync(path.join(dir,'engine.js'),'utf8').replace(/\r\n/g,'\n').replace('/*LIB*/',()=>fs.readFileSync(path.join(dir,'lib.glsl'),'utf8').replace(/\r\n/g,'\n').replace(/^\s*\/\/.*\n/gm,'').trim());
