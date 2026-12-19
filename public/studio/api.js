// Talks to the Arcade Studio API and keeps a local safety copy of unsaved work.
const BASE='/api/saves/studio/';
export class ApiError extends Error{constructor(message,status){super(message);this.status=status;}}
async function call(path,init={}){
 let r;try{r=await fetch(BASE+path,{credentials:'same-origin',cache:'no-store',...init,signal:AbortSignal.timeout(30000)});}catch{throw new ApiError('You seem to be offline.',0);}
 const d=await r.json().catch(()=>({message:'Arcade Studio could not be reached. Try again soon.'}));
 if(!r.ok)throw new ApiError(d.message||'Something went wrong. Try again.',r.status);return d;
}
export const get=(action,params={})=>{const q=new URLSearchParams(Object.entries(params).filter(([,v])=>v!==''&&v!==undefined&&v!==null));return call(action+(q.size?'?'+q:''));};
export const post=(action,data={})=>call(action,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});

// ---------- Local safety copies ----------
// Kept in IndexedDB, well away from the arcade's own game saves in localStorage.
let opening=null;
const open=()=>opening||(opening=new Promise((ok,no)=>{const r=indexedDB.open('arcade-studio',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error);}).catch(e=>{opening=null;throw e;}));
async function kv(mode,fn){const db=await open();return new Promise((ok,no)=>{const t=db.transaction('kv',mode),q=fn(t.objectStore('kv'));t.oncomplete=()=>ok(q?.result);t.onerror=()=>no(t.error);t.onabort=()=>no(t.error);});}
export const local={
 async get(k){try{return await kv('readonly',s=>s.get(k));}catch{return undefined;}},
 async set(k,v){try{await kv('readwrite',s=>s.put(v,k));return true;}catch{return false;}},
 async del(k){try{await kv('readwrite',s=>s.delete(k));}catch{}},
 async keys(){try{return await kv('readonly',s=>s.getAllKeys())||[];}catch{return [];}}
};
export const recoveryKey=id=>'draft:'+id;
export async function recoveries(){const out=[];for(const k of await local.keys())if(String(k).startsWith('draft:')){const d=await local.get(k);if(d?.def)out.push({id:String(k).slice(6),name:d.name,at:d.at,rev:d.rev,template:d.def.template});}return out.sort((a,b)=>b.at-a.at);}
