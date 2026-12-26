// Records every line in js/lines.js with ElevenLabs for Backrooms: For Survival. Needs ffmpeg, and ELEVENLABS_API_KEY in .env.local.
//   node scripts/survival/voice.mjs --dry          list what is missing, spends nothing
//   node scripts/survival/voice.mjs                record the missing lines
//   node scripts/survival/voice.mjs --voice <id>   use another voice than Sheldon
//   node scripts/survival/voice.mjs --limit 3      only record a few, to hear them first
import fs from 'node:fs';import path from 'node:path';import os from 'node:os';import {execFileSync} from 'node:child_process';import {fileURLToPath} from 'node:url';
import {LINES,lineId} from '../../playtest/games/backrooms-for-survival/js/lines.js';
const root=fileURLToPath(new URL('../../',import.meta.url)),dir=path.join(root,'playtest/games/backrooms-for-survival/voice'),args=process.argv.slice(2),arg=n=>{const i=args.indexOf(n);return i<0?null:args[i+1];};
const all=[...new Set(Object.values(LINES).flat())],file=l=>path.join(dir,lineId(l)+'.mp3');fs.mkdirSync(dir,{recursive:true});
let todo=all.filter(l=>!fs.existsSync(file(l)));if(arg('--limit'))todo=todo.slice(0,+arg('--limit'));
console.log(`${all.length} lines, ${todo.length} to record, ${todo.join('').length} characters`);
function index(){const ids=new Map(all.map(l=>[lineId(l),l]));for(const f of fs.readdirSync(dir))if(f.endsWith('.mp3')&&!ids.has(f.slice(0,-4)))fs.unlinkSync(path.join(dir,f)); // clips of lines that no longer exist
 const o={};for(const[id]of ids){const f=path.join(dir,id+'.mp3');if(fs.existsSync(f))o[id]=+(+execFileSync('ffprobe',['-v','error','-show_entries','format=duration','-of','csv=p=0',f]).toString()).toFixed(2);}fs.writeFileSync(path.join(dir,'index.json'),JSON.stringify(o)+'\n');console.log(Object.keys(o).length+' clips in the game');}
if(args.includes('--dry'))process.exit();
const env=path.join(root,'.env.local'),key=process.env.ELEVENLABS_API_KEY||(fs.existsSync(env)&&fs.readFileSync(env,'utf8').match(/^ELEVENLABS_API_KEY\s*=\s*["']?([^"'\r\n]+)/m)?.[1]);
if(!key){console.error('No ELEVENLABS_API_KEY in .env.local');process.exit(1);}
const api=async(p,o={})=>{const r=await fetch('https://api.elevenlabs.io'+p,{...o,headers:{'xi-api-key':key,'Content-Type':'application/json'}});if(!r.ok)throw new Error(`ElevenLabs ${r.status}: ${(await r.text()).slice(0,300)}`);return r;};
// Sheldon: the quirky young American one from the voice library, not the older narrator of the same name.
const voice=arg('--voice')||'ujcXHLWtGPYXnqBoMBgg';
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'voice-'));let n=0;
const one=async l=>{const body=JSON.stringify({text:l,model_id:'eleven_multilingual_v2',seed:1991,voice_settings:{stability:.45,similarity_boost:.8,style:.15}});let r;for(let k=0;;k++)try{r=await api(`/v1/text-to-speech/${voice}?output_format=mp3_44100_128`,{method:'POST',body});break;}catch(e){if(k>3||!/ (429|5\d\d):/.test(e.message))throw e;await new Promise(q=>setTimeout(q,2000*2**k));}
 const raw=path.join(tmp,lineId(l)+'.mp3');fs.writeFileSync(raw,Buffer.from(await r.arrayBuffer()));
 // Trim the silence at both ends, even out the loudness, and keep it small.
 const trim='silenceremove=start_periods=1:start_threshold=-48dB:start_silence=0.03';execFileSync('ffmpeg',['-v','error','-y','-i',raw,'-af',`${trim},areverse,${trim},areverse,loudnorm=I=-18:TP=-2`,'-ac','1','-ar','32000','-b:a','48k',file(l)]);console.log(`${++n}/${todo.length}`,l.slice(0,60));};
try{const q=[...todo];await Promise.all([0,1].map(async()=>{while(q.length)await one(q.shift());}));}finally{fs.rmSync(tmp,{recursive:true,force:true});index();}
