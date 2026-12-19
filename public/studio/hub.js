// The launcher's door to Arcade Studio. It stays tiny: the Create and Community pages are only fetched when opened.
// Until Arcade Studio is released, the server says "open" to Rhett alone, so nobody else sees these tabs.
import {account} from '../account.js';
const links=()=>document.querySelectorAll('[data-hub-nav=create],[data-hub-nav=community]'),page=document.createElement('div');page.className='studio sx';
let status={open:false},asked='',styles=null,asking=0;
const css=()=>styles||(styles=Promise.all(['/studio/css/kit.css','/studio/css/hub.css','https://fonts.googleapis.com/css2?family=Fredoka:wght@400;500;600;700&display=swap'].map(href=>new Promise(ok=>{const l=document.createElement('link');l.rel='stylesheet';l.href=href;l.onload=l.onerror=ok;document.head.append(l);}))));
async function check(force){
 const s=account.state,key=s.status+':'+(s.profile?.username||'');if(s.status==='loading'||key===asked&&!force)return;asked=key;const turn=++asking;
 let d={open:false};try{const r=await fetch('/api/saves/studio/status',{credentials:'same-origin',cache:'no-store'});if(r.ok)d=await r.json();}catch{}
 if(turn!==asking)return;const changed=JSON.stringify(d)!==JSON.stringify(status);status=d;for(const a of links())a.hidden=!d.open;window.arcadeStudio.status=d;if(changed)dispatchEvent(new Event('arcade-studio-ready'));
}
/** Draws the tab into the launcher. */
let last='',at=0;
async function open(view,root){
 // The launcher redraws a few times while it loads. One drawing of the same address is enough.
 const key=view+location.search;if(page.parentElement===root&&root.children.length===1&&key===last&&performance.now()-at<4000)return;last=key;at=performance.now();
 root.replaceChildren(page);page.dataset.view=view;page.replaceChildren(Object.assign(document.createElement('p'),{className:'sx-wait',textContent:'Opening…'}));
 try{const [m]=await Promise.all([import(view==='create'?'./create.js':'./community.js'),css()]);if(page.dataset.view===view&&page.isConnected)await m.render(page,status);}
 catch(e){console.error(e);const b=Object.assign(document.createElement('button'),{className:'st-btn',type:'button',textContent:'Try again',onclick:()=>{last='';open(view,root);}});page.replaceChildren(Object.assign(document.createElement('p'),{className:'sx-wait',textContent:'This page could not be opened. Check your connection.'}),b);}
}
/** Leaving the page stops any game that is still running in it. */
function leave(){import('./community.js').then(m=>m.leave()).catch(()=>{});}
new MutationObserver(()=>{if(page.dataset.view&&!page.isConnected){const was=page.dataset.view;page.dataset.view='';if(was==='community')leave();}}).observe(document.getElementById('arcade-hub'),{childList:true,attributes:true,attributeFilter:['hidden']});
window.arcadeStudio={status,open,page,refresh:()=>check(true)};
account.subscribe(()=>check());check();
addEventListener('arcade-admin-unlocked',()=>{check(true);import('./admin.js').then(m=>css().then(()=>m.mount())).catch(()=>{});});
addEventListener('arcade-admin-locked',()=>{check(true);document.getElementById('studio-admin')?.remove();});
let key='';try{key=sessionStorage.getItem('rhetts-admin-key-v1')||'';}catch{}if(key)css().then(()=>import('./admin.js')).then(m=>m.mount()).catch(()=>{});
