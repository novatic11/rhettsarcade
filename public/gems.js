// Gems: the Token Arcade's main currency. One wallet, shared by the hub, Trading Cards and the Gacha,
// so the count is the same everywhere the moment it changes.
import {account} from './account.js';
import {GEM_CAP,MS_PER_GEM,GEM_BUNDLES,gemsNow,gemsFullIn} from './cards-model.js';
import {SETTINGS_KEY,readJSON} from './arcade-model.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const n=v=>Math.floor(v).toLocaleString();
const notice=text=>window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:text}));
const who=()=>account.state.status==='ready'&&account.state.profile?account.state.profile.username:null;
let wallet=null,skew=0,owner=null,loading=null,lastGems=-1;
const listeners=new Set();

export const liveGems=()=>wallet?Math.floor(gemsNow(wallet.gems,wallet.at,Date.now()+skew)):0;
export const hasWallet=()=>!!wallet;
/** Calls back every time the count changes, and once a second while it refills. */
export function onGems(fn){listeners.add(fn);return ()=>listeners.delete(fn);}
export function setWallet(next,serverNow){if(!next)return;owner=who();wallet=next;if(serverNow)skew=serverNow-Date.now();tickGems();}
/** Fetches the wallet if this page doesn't have it yet. */
export function loadGems(){
 const name=who();if(!name||wallet&&owner===name)return Promise.resolve();
 return loading??=account.gems().then(r=>{if(who()===name)setWallet(r.wallet,r.serverNow);}).catch(()=>{}).finally(()=>{loading=null;});
}
account.subscribe(()=>{if(who()!==owner){owner=who();wallet=null;lastGems=-1;tickGems();}});

export function gemIcon(cls=''){const s=el('span','tc-gem-icon '+cls);s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#ff5bb0"/><path d="M2 9h20M6 3l3 6 3-6 3 6 3-6M9 9l3 12 3-12" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="#7a1450" stroke-width="1.4" stroke-linejoin="round"/></svg>';return s;}
export function gemAmount(v,cls=''){const s=el('span','tc-gems '+cls);s.append(gemIcon(),el('b','',n(v)));return s;}
/** A Gem count that keeps itself up to date. */
export function gemCounter(cls=''){const s=el('span','tc-gems '+cls),b=el('b','',wallet?n(liveGems()):'—');b.dataset.gemCount='';s.append(gemIcon(),b);return s;}

function timeLeft(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+String(m).padStart(2,'0')+'m':m?m+'m '+String(s%60).padStart(2,'0')+'s':s+'s';}
let audio=null;
function chime(sold){try{const vol=(readJSON(localStorage,SETTINGS_KEY)?.volume??1)*.22;if(vol<=.001)return;audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
 for(const [f,at,len]of sold?[[1200,0,.1],[1600,.06,.12]]:[[880,0,.08]]){const t=audio.currentTime+at,o=audio.createOscillator(),e=audio.createGain();o.type=sold?'square':'triangle';o.frequency.value=f;e.gain.setValueAtTime(0,t);e.gain.linearRampToValueAtTime((sold?.16:.4)*vol,t+.01);e.gain.exponentialRampToValueAtTime(.0001,t+len);o.connect(e);e.connect(audio.destination);o.start(t);o.stop(t+len+.05);}}catch{}}

/** The wallet: count, refill bar, and Gem bundles paid for with Tokens. */
export function walletArea(){const col=el('div','tc-wallet-col');col.append(walletBox(),gemShop());queueMicrotask(tickGems);return col;}
function walletBox(){
 const box=el('div','tc-wallet'),icon=gemIcon('tc-wallet-gem'),body=el('div','tc-wallet-body'),line=el('div','tc-wallet-line'),count=el('strong','tc-wallet-count','—'),cap=el('span','',' / '+n(GEM_CAP)+' Gems'),bar=el('div','tc-wallet-bar'),fill=el('i'),note=el('small','tc-wallet-note');
 count.setAttribute('aria-live','off');bar.append(fill);line.append(count,cap);body.append(line,bar,note);box.append(icon,body);box.title='Gems refill from empty to '+n(GEM_CAP)+' over five hours.';
 return box;
}
// The first tap on a bundle asks, the second pays.
let gemConfirm='',buying=false;
function gemShop(){
 const tokens=account.state.profile?.tokens??0,box=el('div','tc-gemshop'),head=el('div','tc-gemshop-head'),bal=el('span','tc-gemshop-bal'),row=el('div','tc-gemshop-row');
 bal.append(el('span','token-coin','◆'),document.createTextNode(' '+n(tokens)+(tokens===1?' Token':' Tokens')));
 head.append(el('span','tc-gemshop-label','Buy Gems with Tokens'),bal);
 for(const b of GEM_BUNDLES){
  const sure=gemConfirm===b.id,x=el('button','tc-gembuy'+(sure?' tc-sure':''));x.type='button';x.onclick=e=>buyGems(b,e.currentTarget.closest('.tc-gemshop'));
  if(sure)x.append(el('b','','Pay '+b.tokens+' Tokens?'),el('small','','Tap again to confirm'));
  else{const cost=el('small');cost.append(el('span','token-coin','◆'),document.createTextNode(' '+n(b.tokens)));x.append(gemAmount(b.gems),cost);}
  x.setAttribute('aria-label',sure?'Confirm: pay '+b.tokens+' Tokens for '+n(b.gems)+' Gems':'Buy '+n(b.gems)+' Gems for '+b.tokens+' Tokens');
  if(tokens<b.tokens&&!buying){x.disabled=true;x.title='You need '+n(b.tokens-tokens)+' more Tokens';}
  if(buying)x.disabled=true;
  row.append(x);
 }
 box.append(head,row);return box;
}
function redraw(){for(const old of document.querySelectorAll('.tc-gemshop'))old.replaceWith(gemShop());}
async function buyGems(b,shop){
 if(buying)return;const place=shop?.parentElement;
 if(gemConfirm!==b.id){gemConfirm=b.id;chime();redraw();place?.querySelector('.tc-sure')?.focus();return;}
 gemConfirm='';buying=true;redraw();
 try{const r=await account.buyGems(b.id);setWallet(r.wallet,r.serverNow);chime(true);notice('Bought '+n(r.gems)+' Gems for '+r.tokens+' Tokens.');}
 catch(e){notice(e.message);}
 finally{buying=false;redraw();tickGems();}
}
/** Repaints every Gem count on the page. */
export function tickGems(){
 const g=liveGems(),up=lastGems>=0&&g>lastGems,changed=g!==lastGems;
 for(const node of document.querySelectorAll('[data-gem-count]')){const t=wallet?n(g):'—';if(node.textContent!==t)node.textContent=t;}
 for(const box of document.querySelectorAll('.tc-wallet')){
  const count=box.querySelector('.tc-wallet-count');if(!wallet){count.textContent='—';continue;}
  if(changed&&up){box.classList.remove('tc-tick');void box.offsetWidth;box.classList.add('tc-tick');}
  count.textContent=n(g);box.querySelector('.tc-wallet-bar i').style.width=Math.min(100,g/GEM_CAP*100)+'%';box.classList.toggle('tc-over',g>GEM_CAP);
  box.querySelector('.tc-wallet-note').textContent=g>=GEM_CAP?(g>GEM_CAP?'Refills resume below '+n(GEM_CAP)+'.':'Full! Time to spend some.'):'+1 Gem every '+Math.round(MS_PER_GEM/1000)+'s · full in '+timeLeft(gemsFullIn(wallet.gems,wallet.at,Date.now()+skew));
 }
 lastGems=wallet?g:-1;for(const fn of listeners)fn(g,!!wallet);
}
setInterval(()=>{if(wallet&&!document.hidden)tickGems();},1000);
