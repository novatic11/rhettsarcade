// The trophy button beside each game's favorite heart, and the panel it opens:
// every achievement for that game with what it pays in XP and Tokens.
import {achievementList,STATS_KEY,validStats,readJSON} from './arcade-model.js';
import {achievementReward} from './rewards-model.js';

const TROPHY='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0zM8 6H5v1.5A3.5 3.5 0 0 0 8.5 11M16 6h3v1.5a3.5 3.5 0 0 1-3.5 3.5M12 13v4M8.5 20h7M10 17h4v3h-4z"/></svg>';
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const catalog=()=>window.arcadeCatalog?.()||[];
let cache=null,cacheAt=0;
function rows(){
 if(cache&&performance.now()-cacheAt<1500)return cache;
 const stats=validStats(readJSON(localStorage,STATS_KEY));
 cache=achievementList(localStorage,stats,catalog(),window.arcadeFavorites?.()||[]);cacheAt=performance.now();return cache;
}
const forGame=id=>rows().filter(a=>a.gameId===id);

/** Paints the count on every trophy button that hasn't been painted since the last change. */
function paint(force=false){
 const buttons=document.querySelectorAll('.trophy-button'+(force?'':':not([data-painted])'));if(!buttons.length)return;
 if(force)cache=null;
 for(const b of buttons){
  const list=forGame(b.dataset.trophyId),got=list.filter(a=>a.unlocked).length;
  if(!list.length){b.hidden=true;continue;}
  b.hidden=false;b.dataset.painted='';b.classList.toggle('trophy-complete',got===list.length);
  b.querySelector('.trophy-count').textContent=got+'/'+list.length;
  b.setAttribute('aria-label','Achievements for '+(catalog().find(g=>g.id===b.dataset.trophyId)?.title||'this game')+': '+got+' of '+list.length+' unlocked');
 }
}
// Buttons are made by app.js and junkyard.js (class trophy-button, data-trophy-id); clicks land here.
document.addEventListener('click',e=>{const b=e.target.closest?.('.trophy-button[data-trophy-id]');if(!b)return;e.preventDefault();e.stopPropagation();open(b.dataset.trophyId);});

let dialog=null;
function build(){
 dialog=el('dialog','trophy-dialog');dialog.setAttribute('aria-labelledby','trophy-title');
 dialog.innerHTML='<div class="trophy-head"><img class="trophy-cover" alt=""><div><p class="eyebrow">Achievements</p><h2 id="trophy-title"></h2><p class="trophy-summary"></p><div class="trophy-meter" aria-hidden="true"><i></i></div></div><button type="button" class="close-button trophy-close" aria-label="Close">×</button></div><ol class="trophy-list"></ol><p class="trophy-foot"></p>';
 dialog.querySelector('.trophy-close').onclick=()=>dialog.close();
 dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close();});
 document.body.append(dialog);
}
export function open(gameId){
 const game=catalog().find(g=>g.id===gameId);if(!game)return;
 if(!dialog)build();cache=null;
 const list=forGame(gameId).sort((a,b)=>Number(b.unlocked)-Number(a.unlocked)||achievementReward(a.id).tokens-achievementReward(b.id).tokens);
 const got=list.filter(a=>a.unlocked),earned=got.reduce((n,a)=>n+achievementReward(a.id).tokens,0),total=list.reduce((n,a)=>n+achievementReward(a.id).tokens,0);
 dialog.querySelector('.trophy-cover').src=game.cover;
 dialog.querySelector('#trophy-title').textContent=game.title;
 dialog.querySelector('.trophy-summary').textContent=got.length+' of '+list.length+' unlocked · '+earned.toLocaleString()+' of '+total.toLocaleString()+' Tokens earned';
 dialog.querySelector('.trophy-meter i').style.width=(list.length?got.length/list.length*100:0)+'%';
 const ol=dialog.querySelector('.trophy-list');ol.replaceChildren();
 for(const a of list){
  const r=achievementReward(a.id),li=el('li','trophy-row trophy-'+r.tier+(a.unlocked?' trophy-got':''));
  const medal=el('span','trophy-medal');medal.innerHTML=TROPHY;
  const copy=el('div','trophy-copy');copy.append(el('strong','',a.title),el('span','',a.description));
  if(!a.unlocked&&a.target>1){const bar=el('span','trophy-progress');bar.style.setProperty('--p',Math.round(a.progress*100)+'%');bar.append(el('i'));copy.append(bar,el('small','',Math.floor(a.current).toLocaleString()+' / '+a.target.toLocaleString()));}
  const pay=el('span','trophy-pay');pay.append(el('b','','+'+r.tokens+' Tokens'),el('span','','+'+r.xp+' XP'));
  li.append(medal,copy,pay);
  li.setAttribute('aria-label',a.title+'. '+a.description+' '+(a.unlocked?'Unlocked.':'Locked.')+' Pays '+r.tokens+' Tokens and '+r.xp+' XP.');
  ol.append(li);
 }
 const status=window.arcadeAccount?.state?.status;
 dialog.querySelector('.trophy-foot').textContent=status==='ready'?'Rewards go straight to your profile when you unlock them.':'Make a profile to collect XP and Tokens. Anything you’ve already unlocked pays out when you do.';
 if(!dialog.open)dialog.showModal();
}
window.arcadeTrophies={open,refresh:()=>paint(true)};

new MutationObserver(()=>paint()).observe(document.body,{childList:true,subtree:true});
for(const ev of ['arcade-library-ready','arcade-saves-restored','arcade-favorites-changed','focus','popstate'])addEventListener(ev,()=>paint(true));
document.addEventListener('visibilitychange',()=>{if(!document.hidden)paint(true);});
paint();
