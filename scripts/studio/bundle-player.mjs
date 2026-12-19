// Builds public/studio/player.js, the single file that runs inside the sealed game frame.
// Run it after changing anything in public/studio/engine: node scripts/studio/bundle-player.mjs
import {build} from 'esbuild';import {fileURLToPath} from 'node:url';
const root=new URL('../../',import.meta.url);
export async function bundle(write=true){const r=await build({entryPoints:[fileURLToPath(new URL('public/studio/engine/player-main.js',root))],bundle:true,format:'iife',minify:true,target:'es2021',charset:'utf8',legalComments:'none',write,outfile:fileURLToPath(new URL('public/studio/player.js',root))});return write?null:r.outputFiles[0].text;}
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){await bundle();console.log('Built public/studio/player.js');}
