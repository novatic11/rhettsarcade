// Writes public/studio/sandbox/model-ids.js: the plain list of Sandbox models, so the server can check names without drawing anything.
import {writeFileSync} from 'node:fs';import {fileURLToPath} from 'node:url';
import {MODELS} from '../../public/studio/sandbox/library.js';
export const text=()=>'// Made by scripts/studio/model-ids.mjs. Every Sandbox model: id, name, library group, kind.\nexport const MODEL_LIST=[\n'+[...MODELS.values()].map(m=>JSON.stringify([m.id,m.name,m.cat,m.k])).join(',\n')+'\n];\n';
if(process.argv[1]&&fileURLToPath(import.meta.url)===process.argv[1]){writeFileSync(new URL('../../public/studio/sandbox/model-ids.js',import.meta.url),text());console.log('Listed '+MODELS.size+' models');}
