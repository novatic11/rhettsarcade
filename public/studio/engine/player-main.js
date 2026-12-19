// The inside of the sealed game frame. It has no access to the arcade page, accounts, cookies or storage.
// The page outside sends one checked game definition in, and this frame can only send back saves and status notes.
import {Game,coreAssets} from './runtime.js';
import {AssetStore} from './draw.js';
import {StudioAudio} from './audio.js';
import {cleanGame} from './validate.js';
import {fontsIn,loadFonts} from './fonts.js';
const send=(k,d={})=>parent.postMessage({arcadeStudio:1,k,...d},'*'),bar=document.getElementById('bar'),note=document.getElementById('note');
let game=null,busy=false;
async function load(m){if(busy)return;busy=true;try{const def=cleanGame(m.def),store=new AssetStore(m.manifest,new URL('assets/',document.baseURI).href),files=new Set();for(const a of store.m.assets)if(store.file(a))files.add(store.file(a));let n=0;const total=files.size+1,step=()=>{bar.style.width=Math.round(++n/total*100)+'%';};await Promise.all([loadFonts(fontsIn(def)).then(step),...[...files].map(f=>store.load(f).then(step))]);
  const audio=new StudioAudio(),touch=matchMedia('(pointer:coarse)').matches||!!m.touch;game=new Game(document.getElementById('game'),def,{assets:store,audio,save:m.save||null,touch,host:{save:s=>send('save',{save:s}),reset:()=>send('reset'),state:(name,detail)=>send('state',{name,detail:typeof detail==='object'?{score:Number(detail?.score)||0}:String(detail??'')}),problem:p=>send('problem',{text:String(p.text).slice(0,300),fatal:!!p.fatal})}});if(m.muted){game.muted=true;audio.setMuted(true);}
  document.getElementById('load').hidden=true;await game.boot();game.run();document.getElementById('game').focus();send('ready');}
 catch(e){note.textContent='This game could not be loaded.';console.error(e);send('problem',{text:e?.message||'This game could not be loaded.',fatal:true});}}
if(window.origin==='null'&&parent!==window){addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.arcadeStudio!==1)return;const m=e.data;if(m.k==='load')load(m);else if(m.k==='hold'&&game){game.holdPause=!!m.on;if(m.on)game.audio.setMuted(true);else game.audio.setMuted(!!game.muted);}else if(m.k==='mute'&&game){game.muted=!!m.on;game.audio.setMuted(!!m.on);}else if(m.k==='flush'&&game&&game.started)game.save(true);});send('hello');}
else note.textContent='Open this game from the arcade.';
