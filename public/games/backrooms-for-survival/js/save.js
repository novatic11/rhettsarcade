// The save: where you are, what you have beaten, and how this run stands with the endings. Older saves are read too.
import {KEYS,SUBKEYS,OLD,info} from './tree.js';
import {KINDS,exitTarget} from './endings.js';
const KEY='backrooms-for-survival-tree-v1',ALL=[...Object.keys(OLD),...KEYS,...SUBKEYS],FIRST=['level','store','works'];
export function read(d){const o=d&&typeof d==='object'?d:{},ok=l=>new Set((Array.isArray(l)?l:[]).filter(k=>ALL.includes(k))),key=k=>ALL.includes(k)?k:null,num=(v,a,b)=>Number.isFinite(v)&&v>=a&&v<=b?Math.floor(v):null;
 const p={at:key(o.at),from:key(o.from),seen:ok(o.seen),won:ok(o.won),been:ok(o.been||o.seen),ends:new Set((Array.isArray(o.ends)?o.ends:[]).filter(k=>KINDS.includes(k))),exit:!!o.exit};
 // Saves from before the endings did not say that the first three levels were beaten: being further down does.
 const deep=[...p.seen].some(k=>!OLD[k]);if(deep||p.seen.has('works')||p.seen.has('store'))p.won.add('level');if(deep||p.seen.has('works'))p.won.add('store');if(deep)p.won.add('works');
 p.cleared=num(o.cleared,0,1e6)??[...p.won].filter(k=>p.been.has(k)||FIRST.includes(k)).length;p.exitAt=num(o.exitAt,10,15)??exitTarget(Math.random);return p;}
export const progress=read((()=>{try{return JSON.parse(localStorage.getItem(KEY));}catch{return null;}})());
export const pack=p=>({at:p.at,from:p.from,seen:[...p.seen],won:[...p.won],been:[...p.been],ends:[...p.ends],cleared:p.cleared,exitAt:p.exitAt,exit:p.exit});
export const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify(pack(progress)));}catch{}};
// A new game: what was beaten and which endings were found stay.
export function newRun(p=progress){p.at=p.from=null;p.been.clear();p.cleared=0;p.exit=false;p.exitAt=exitTarget(Math.random);}
export function beat(k,p=progress){p.won.add(k);p.cleared++;}
export const beaten=(p=progress)=>[...p.won].filter(k=>ALL.includes(k)).sort((a,b)=>parseFloat(info(a).n)-parseFloat(info(b).n)||String(info(a).n).localeCompare(String(info(b).n),'en',{numeric:true}));
