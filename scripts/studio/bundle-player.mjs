// Builds the single files that run inside the sealed game frame: player.js for 2D games and player3d.js for Sandbox games.
// Run it after changing anything in public/studio/engine or public/studio/sandbox: node scripts/studio/bundle-player.mjs
import {build} from 'esbuild';import {fileURLToPath} from 'node:url';
const root=new URL('../../',import.meta.url),FILES={player:'engine/player-main.js',player3d:'sandbox/player3d-main.js'};
export async function bundle(write=true,name='player'){const r=await build({entryPoints:[fileURLToPath(new URL('public/studio/'+FILES[name],root))],bundle:true,format:'iife',minify:true,target:'es2021',charset:'utf8',legalComments:'none',write,outfile:fileURLToPath(new URL('public/studio/'+name+'.js',root))});return write?null:r.outputFiles[0].text;}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1])for(const n in FILES){await bundle(true,n);console.log('Built public/studio/'+n+'.js');}
