// Runs the real Arcade Studio engine in Node with a drawing surface that does nothing.
import fs from 'node:fs';
const ctx=()=>{const grad={addColorStop(){}};return new Proxy({measureText:s=>({width:String(s).length*8}),createLinearGradient:()=>grad,createRadialGradient:()=>grad,getImageData:()=>({data:[]}),globalAlpha:1},{get:(t,k)=>k in t?t[k]:()=>{},set:(t,k,v)=>{t[k]=v;return true;}});};
const target=()=>{const on={};return {addEventListener(k,f){(on[k]=on[k]||new Set()).add(f);},removeEventListener(k,f){on[k]?.delete(f);},fire(k,e){for(const f of on[k]||[])f({preventDefault(){},type:k,...e});}};};
export const makeCanvas=(w=960,h=540)=>({...target(),clientWidth:w,clientHeight:h,width:w,height:h,getContext:ctx,getBoundingClientRect:()=>({left:0,top:0,width:w,height:h}),focus(){},setPointerCapture(){}});
if(!globalThis.document){globalThis.document={...target(),createElement:()=>makeCanvas(64,64),hidden:false};globalThis.Image=class{set src(v){queueMicrotask(()=>this.onload?.());}};globalThis.requestAnimationFrame=()=>1;globalThis.cancelAnimationFrame=()=>{};const win=target();globalThis.addEventListener=win.addEventListener;globalThis.removeEventListener=win.removeEventListener;globalThis.fireWindow=win.fire;}
export const manifest=JSON.parse(fs.readFileSync(new URL('../public/studio/assets/assets.json',import.meta.url),'utf8'));
const E='../public/studio/engine/';
export const {Game}=await import(E+'runtime.js');export const {AssetStore}=await import(E+'draw.js');export const kit=await import(E+'kit.js');export const valid=await import(E+'validate.js');export const templates=await import(E+'templates.js');
const sizes=new Map(manifest.assets.map(a=>[a.id,a]));
export const size=id=>{const a=sizes.get(id);if(!a)throw Error('Unknown art '+id);return {w:a.w,h:a.h};};
export const make=(template,layout='example',style='cartoon',theme='nature',name='Test')=>templates.createGame({template,layout,style,theme,name,size});
const quiet={unlock(){},configure(){},setMuted(){},play(){},music(){},stopMusic(){}};
export function start(def,o={}){const log={saves:[],problems:[],states:[]},g=new Game(makeCanvas(o.w,o.h),def,{assets:new AssetStore(manifest),audio:quiet,host:{save:s=>log.saves.push(s),problem:p=>log.problems.push(p),state:(n,d)=>log.states.push([n,d])},seed:7,...o});g.resize();g.log=log;g.startGame(o.level);return g;}
/** Step the game. `each` runs before every step. Returns true when `until` is met. */
export function play(g,secs,each,until){for(let i=0;i<secs*60;i++){each?.(g,i);g.step(1/60);g.age+=1/60;if(i%20===0)g.render(1/60);if(until?.(g))return true;}return false;}
export const hold=(g,...keys)=>{const now=new Set(keys);for(const k of now)if(!g.input.held[k])g.input.pressed[k]=true;g.input.held=Object.fromEntries(keys.map(k=>[k,true]));};
