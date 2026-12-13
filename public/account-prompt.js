// A friendly popup for visitors without an account: make a password, or link the one you have.
// Shown once per browser session, never over a game, the tour or another dialog.
import {account} from './account.js';
import {pfpSrc} from './rewards-model.js';

const KEY='rhetts-arcade-account-prompt-v1';
let shown=false,tries=0;

function seen(){try{return sessionStorage.getItem(KEY)==='1';}catch{return true;}}
function remember(){try{sessionStorage.setItem(KEY,'1');}catch{}}
const busy=()=>!document.querySelector('#player')?.hidden||document.querySelector('dialog[open],.tour-invite,html.touring body,.tc-stage')||new URLSearchParams(location.search).has('play');
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!=null)n.textContent=text;return n;};
const btn=(text,cls,fn)=>{const b=el('button',cls,text);b.type='button';b.onclick=fn;return b;};

function show(status){
 shown=true;remember();
 const nameless=status==='nameless',back=status==='reconnect';
 const d=el('dialog','account-prompt');d.setAttribute('aria-labelledby','account-prompt-title');
 const art=el('div','account-prompt-art');art.setAttribute('aria-hidden','true');
 for(const id of ['captain-duck','researcher','astronaut','boss-square','cabinet']){const img=el('img');img.src=pfpSrc(id);img.alt='';art.append(img);}
 const close=btn('×','dialog-close account-prompt-close',()=>d.close());close.setAttribute('aria-label','Close');
 const body=el('div','account-prompt-body');
 const title=el('h2','',nameless?'Pick your username':back?'Welcome back!':'Make the arcade yours');title.id='account-prompt-title';
 const text=el('p','',nameless?'Your password is linked. Choose a username to start earning XP, Tokens and Gems.':back?'Enter your save password to sign back in on this browser.':'An account saves your progress and unlocks quests, the Shop and Trading Cards. All it takes is a password.');
 const perks=el('ul','account-prompt-perks');
 for(const [icon,t] of [['★','Level up with quests'],['◆','Earn Tokens for the Shop'],['✦','Open Trading Card packs']]){const li=el('li');const i=el('span','',icon);i.setAttribute('aria-hidden','true');li.append(i,document.createTextNode(t));perks.append(li);}
 const actions=el('div','account-prompt-actions');
 const go=(mode)=>()=>{d.close();window.arcadeSaves?.open(mode,{fromProfile:true});};
 if(nameless)actions.append(btn('Choose a username','primary',()=>{d.close();document.querySelector('a[data-hub-nav="profile"]')?.click();}));
 else if(back)actions.append(btn('Enter my password','primary',go('load')));
 else actions.append(btn('Create a password','primary',go('claim')),btn('I have a password','secondary-action',go('load')));
 actions.append(btn('Maybe later','details-link',()=>d.close()));
 body.append(title,text);if(!nameless)body.append(perks);body.append(actions);
 d.append(close,art,body);
 d.addEventListener('close',()=>d.remove());
 d.addEventListener('click',e=>{if(e.target===d)d.close();});
 document.body.append(d);d.showModal();
}

function check(){
 if(shown||seen())return;
 const s=account.state.status;
 if(s==='loading')return;
 if(s!=='signed-out'&&s!=='reconnect'&&s!=='nameless'){shown=true;return;}
 if(busy()){if(++tries<30)setTimeout(check,2000);return;}
 show(s);
}
// Give the page a moment to settle, then ask once.
setTimeout(()=>{check();const off=account.subscribe(()=>{if(shown){off();return;}setTimeout(check,400);});},2200);
