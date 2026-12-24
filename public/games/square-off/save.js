import {DIFFICULTY_ORDER,CHALLENGES} from './modes.js';
// "square-off-best" is the original record and stays the Normal-or-harder record. Everything new lives in one extra save.
const KEY='square-off-save-v1',BEST='square-off-best';
const count=v=>Number.isFinite(v)?Math.max(0,Math.min(1e9,Math.floor(v))):0;
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const ids=v=>[...new Set((Array.isArray(v)?v:[]).filter(x=>typeof x==='string'&&x.length<40))].slice(0,100);
function read(key){try{return localStorage.getItem(key);}catch{return null;}}
function write(key,value){try{localStorage.setItem(key,value);}catch{}}
export function loadSave(){
  let raw={};try{raw=obj(JSON.parse(read(KEY)));}catch{}
  const best=count(Number(read(BEST))),by=obj(raw.best),save={v:1,difficulty:DIFFICULTY_ORDER.includes(raw.difficulty)?raw.difficulty:'normal',best:{},challenges:ids(raw.challenges).filter(id=>CHALLENGES.some(c=>c.id===id)),feats:ids(raw.feats),weapons:ids(raw.weapons),bosses:count(raw.bosses),runs:count(raw.runs)};
  for(const id of DIFFICULTY_ORDER)save.best[id]=count(by[id]);
  // Records from before difficulties existed were all set on what is now Normal.
  if(best>Math.max(save.best.normal,save.best.hard,save.best.insane))save.best.normal=best;
  return save;
}
export function storeSave(save){write(KEY,JSON.stringify(save));}
export const mainBest=save=>Math.max(save.best.normal,save.best.hard,save.best.insane);
/** Banks a won round. Returns true when it set a new record for its difficulty. */
export function recordWin(save,g,win){
  const add=(list,id)=>{if(!list.includes(id))list.push(id);};
  save.bosses++;for(const id of win.weapons)add(save.weapons,id);
  let record=false;
  if(g.challenge){if(g.phase==='won')add(save.challenges,g.challenge.id);}
  else{
    if(win.round>save.best[g.difficulty]){save.best[g.difficulty]=win.round;record=true;}
    if(win.weapons.length>=6)add(save.feats,'arsenal');
    if(g.difficulty!=='easy'){
      if(win.hits===0)add(save.feats,'flawless');
      if(win.round>=3&&win.hp<=10)add(save.feats,'clutch');
      if(win.round>=5&&win.time<=20)add(save.feats,'blitz');
      if(win.round>=5&&win.weapons.length===1)add(save.feats,'purist');
      if(record&&mainBest(save)>count(Number(read(BEST))))write(BEST,String(mainBest(save)));
    }
  }
  storeSave(save);return record;
}
