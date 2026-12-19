// Puts a community game on the page inside a sealed frame and passes messages both ways.
import {subsetManifest} from './engine/draw.js';
import {usedAssets} from './engine/validate.js';
import {coreAssets} from './engine/runtime.js';
let manifest=null;
export const getManifest=()=>manifest||(manifest=fetch('/studio/assets/assets.json').then(r=>{if(!r.ok)throw Error('The art library could not be loaded.');return r.json();}).catch(e=>{manifest=null;throw e;}));
export const neededAssets=def=>usedAssets(def,new Set(coreAssets(def)));
/** Returns {frame, hold, mute, flush, destroy}. `on` may have save, reset, state, problem and ready. */
export async function mountGame(box,def,{save=null,on={},muted=false}={}){
 const m=await getManifest(),frame=document.createElement('iframe');frame.className='studio-frame';frame.title='Game';frame.setAttribute('sandbox','allow-scripts');frame.setAttribute('allow','autoplay; gamepad');frame.referrerPolicy='no-referrer';frame.src='/studio/player.html';let dead=false;
 const post=(k,d={})=>frame.contentWindow?.postMessage({arcadeStudio:1,k,...d},'*');
 const hear=e=>{if(e.source!==frame.contentWindow||!e.data||e.data.arcadeStudio!==1)return;const d=e.data;switch(d.k){case 'hello':post('load',{def,save,muted,manifest:subsetManifest(m,neededAssets(def))});break;case 'ready':frame.focus();on.ready?.();break;case 'save':on.save?.(d.save);break;case 'reset':on.reset?.();break;case 'state':on.state?.(String(d.name),d.detail);break;case 'problem':on.problem?.({text:String(d.text||'').slice(0,300),fatal:!!d.fatal});break;}};
 addEventListener('message',hear);box.replaceChildren(frame);
 return {frame,hold:v=>post('hold',{on:v}),mute:v=>post('mute',{on:v}),flush:()=>post('flush'),destroy(){if(dead)return;dead=true;removeEventListener('message',hear);frame.remove();}};
}
