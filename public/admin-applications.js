// Admin tab: Playtest access applications. People without the Playtest password apply from the
// Playtest page with their name and reason; approve, deny or revoke them here. admin-gate.js adds
// the admin password header to /api/playtest-access/ requests.
const KEY='rhetts-admin-key-v1';
const unlocked=()=>{try{return !!sessionStorage.getItem(KEY);}catch{return false;}};
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const section=document.querySelector('#secret-games');

const box=el('section','pt-apps');box.id='playtest-applications';box.setAttribute('aria-labelledby','pt-apps-title');
const head=el('header','login-log-head'),titleBox=el('div'),title=el('h2','','Playtest applications'),count=el('span','pt-apps-count');
title.id='pt-apps-title';count.hidden=true;title.append(count);titleBox.append(el('p','eyebrow','Who wants in'),title);
const refresh=el('button','secondary-action','Refresh');refresh.type='button';
const tools=el('div','login-log-tools');tools.append(refresh);head.append(titleBox,tools);
const tabs=el('div','pt-apps-tabs');tabs.setAttribute('role','group');tabs.setAttribute('aria-label','Show applications');
const FILTERS=[['pending','Pending'],['approved','Approved'],['denied','Denied'],['revoked','Revoked'],['','All']];
let filter='pending';
const tabButtons=FILTERS.map(([value,label])=>{const b=el('button','',label);b.type='button';b.dataset.value=value;b.onclick=()=>{filter=value;load();};tabs.append(b);return b;});
const status=el('p','login-log-status'),list=el('div','pt-apps-list');status.setAttribute('role','status');
box.append(head,el('p','login-log-note','People without the Playtest password can apply from the Playtest page. Each applicant gets a personal access code. Approving unlocks Playtest wherever they use that code, without sharing the password. Revoking stops new sessions (an open session can last up to 8 hours). This list refreshes every minute while it’s open.'),tabs,status,list);
const log=document.querySelector('#login-log');if(log)log.before(box);else section.append(box);

const when=t=>new Date(t).toLocaleString(undefined,{month:'short',day:'numeric',year:'numeric',hour:'numeric',minute:'2-digit'});
async function api(action,body){
 const r=await fetch('/api/playtest-access/'+action,body===undefined?{cache:'no-store'}:{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||'Playtest applications couldn’t load.');return d;
}
function card(app){
 const item=el('article','pt-app status-'+app.status),top=el('div','pt-app-head');
 top.append(el('strong','',app.name),el('small','',when(app.createdAt)+(app.device?' · '+app.device:'')),el('span','playtest-app-badge',app.status.toUpperCase()));
 item.append(top,el('p','pt-app-reason',app.reason));
 if(app.contact)item.append(el('p','pt-app-contact','Contact: '+app.contact));
 if(app.decidedAt)item.append(el('p','pt-app-contact',(app.status==='approved'?'Approved ':app.status==='denied'?'Denied ':'Revoked ')+when(app.decidedAt)+(app.lastUsedAt?' · last opened Playtest '+when(app.lastUsedAt):'')));
 const note=el('input','pt-app-note');note.maxLength=300;note.placeholder='Optional note they’ll see (e.g. “Welcome! Try Rock Bottom first.”)';note.value=app.note||'';note.setAttribute('aria-label','Note for '+app.name);
 const actions=el('div','pt-app-actions'),msg=el('span','pt-app-contact');msg.setAttribute('role','status');
 const act=(label,cls,next)=>{const b=el('button','secondary-action '+cls,label);b.type='button';b.onclick=async()=>{actions.querySelectorAll('button').forEach(x=>x.disabled=true);msg.textContent='Saving…';try{if(next==='remove'){if(!confirm('Remove '+app.name+'’s application? They can apply again.'))throw Error('');await api('remove',{id:app.id});}else await api('decide',{id:app.id,status:next,note:note.value});load();}catch(e){msg.textContent=e.message;actions.querySelectorAll('button').forEach(x=>x.disabled=false);}};actions.append(b);};
 if(app.status!=='approved')act(app.status==='revoked'?'Restore access':'Approve','approve','approved');
 if(app.status==='pending')act('Deny','deny','denied');
 if(app.status==='approved')act('Revoke access','deny','revoked');
 if(app.status!=='pending'&&app.status!=='approved')act('Move back to pending','','pending');
 act('Remove','','remove');
 item.append(note,actions,msg);
 return item;
}
let loading=false;
async function load(quiet=false){
 if(loading||!unlocked())return;loading=true;refresh.disabled=true;
 for(const b of tabButtons)b.setAttribute('aria-pressed',String(b.dataset.value===filter));
 if(!quiet)status.textContent='Loading…';
 try{
  const d=await api('list'+(filter?'?status='+filter:''));
  count.textContent=d.counts.pending;count.hidden=!d.counts.pending;count.title=d.counts.pending+' waiting';
  for(const b of tabButtons){const n=b.dataset.value?d.counts[b.dataset.value]:Object.values(d.counts).reduce((a,c)=>a+c,0);b.textContent=FILTERS.find(f=>f[0]===b.dataset.value)[1]+' ('+n+')';}
  list.replaceChildren(...d.applications.map(card));
  status.textContent=d.applications.length?'':filter==='pending'?'No one is waiting for Playtest access.':'Nothing here yet.';
 }catch(e){status.textContent=e.message;list.replaceChildren();}
 finally{loading=false;refresh.disabled=false;}
}
refresh.onclick=()=>load();
addEventListener('arcade-admin-unlocked',()=>load());
addEventListener('arcade-admin-locked',()=>{list.replaceChildren();count.hidden=true;status.textContent='';});
new MutationObserver(()=>{if(!section.hidden)load();}).observe(section,{attributes:true,attributeFilter:['hidden']});
if(!section.hidden)load();
// Refresh quietly every minute while the Admin tab is open, so new applications show up on their own.
// Skipped while a note is being typed, so a half-written note isn't wiped.
setInterval(()=>{if(!section.hidden&&!document.hidden&&unlocked()&&!box.contains(document.activeElement))load(true);},60000);
