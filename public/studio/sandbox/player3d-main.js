// The inside of the sealed frame for Sandbox games. Like the 2D one, it has no access to the arcade page, accounts, cookies or storage.
import './library.js';
import {Game3} from './game.js';
import {StudioAudio} from '../engine/audio.js';
import {cleanGame} from '../engine/validate.js';
import {loadFonts} from '../engine/fonts.js';
const send=(k,d={})=>parent.postMessage({arcadeStudio:1,k,...d},'*'),bar=document.getElementById('bar'),note=document.getElementById('note');
let game=null,busy=false;
async function load(m){if(busy)return;busy=true;try{const def=cleanGame(m.def);if(def.template!=='sandbox')throw Error('This is not a Sandbox game.');bar.style.width='35%';await Promise.race([loadFonts(['Fredoka']),new Promise(r=>setTimeout(r,2500))]);bar.style.width='70%';await new Promise(r=>setTimeout(r,30));
  const audio=new StudioAudio(),touch=matchMedia('(pointer:coarse)').matches||!!m.touch;game=new Game3(document.getElementById('game'),def,{audio,save:m.save||null,touch,host:{save:s=>send('save',{save:s}),reset:()=>send('reset'),state:(name,detail)=>send('state',{name,detail:typeof detail==='object'?{score:Number(detail?.score)||0}:String(detail??'')}),problem:p=>send('problem',{text:String(p.text).slice(0,300),fatal:!!p.fatal})}});if(m.muted)game.mute(true);
  document.getElementById('load').hidden=true;await game.boot();game.run();game.canvas.focus();send('ready');}
 catch(e){const l=document.getElementById('load');l.hidden=false;note.textContent=e?.message||'This game could not be loaded.';console.error(e);send('problem',{text:e?.message||'This game could not be loaded.',fatal:true});}}
if(window.origin==='null'&&parent!==window){addEventListener('message',e=>{if(e.source!==parent||!e.data||e.data.arcadeStudio!==1)return;const m=e.data;if(m.k==='load')load(m);else if(m.k==='hold')game?.hold(!!m.on);else if(m.k==='mute')game?.mute(!!m.on);else if(m.k==='flush')game?.save(true);});send('hello');}
else note.textContent='Open this game from the arcade.';
