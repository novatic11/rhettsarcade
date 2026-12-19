// Admin tab lock and login log. The Admin tab opens with a password; the server checks it on
// every admin request (X-Arcade-Admin header). It's kept for this browser tab session only.
// Signed in as Rhett's own profile (novatic11), the page fetches an owner key instead, so the Admin tab,
// Playtest and the Roadmap editor open without a password.
import {account} from './account.js';
const KEY='rhetts-admin-key-v1',OWNER='novatic11',ADMIN_API=['/api/requests/','/api/teasers/','/api/login-log','/api/playtest-access/','/api/trailers/','/api/roadmap/','/api/playtest/','/api/saves/studio/'];
const q=s=>document.querySelector(s);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const read=()=>{try{return sessionStorage.getItem(KEY)||'';}catch{return '';}};
const write=v=>{try{if(v)sessionStorage.setItem(KEY,v);else sessionStorage.removeItem(KEY);}catch{}};

// Admin requests carry the password. Only same-origin admin endpoints get the header.
const plainFetch=window.fetch.bind(window);
window.fetch=(input,init={})=>{
 const key=read(),url=typeof input==='string'?input:input?.url||'';
 let path='';try{const u=new URL(url,location.href);if(u.origin===location.origin)path=u.pathname;}catch{}
 if(key&&ADMIN_API.some(p=>path.startsWith(p))){const headers=new Headers(init.headers||(input instanceof Request?input.headers:undefined));headers.set('X-Arcade-Admin',key);init={...init,headers};}
 return plainFetch(input,init);
};

const section=q('#secret-games'),heading=section.querySelector('.secret-heading');
const lock=el('form','admin-lock');lock.id='admin-lock';
const pw=el('input');pw.type='password';pw.id='admin-password';pw.autocomplete='off';pw.spellcheck=false;pw.maxLength=200;pw.required=true;
const label=el('label','','Admin password');label.htmlFor='admin-password';
const go=el('button','primary','Unlock');go.type='submit';const msg=el('p','admin-lock-status');msg.setAttribute('role','status');
const row=el('div','admin-lock-row');row.append(pw,go);
lock.append(el('span','admin-lock-icon','🔒'),el('h2','','This tab is locked'),label,row,msg);lock.firstChild.setAttribute('aria-hidden','true');
const relock=el('button','secondary-action admin-relock','Lock');relock.type='button';
heading.append(relock);heading.after(lock);
const ownerKeyIn=k=>k.startsWith('owner.');
function paint(){const open=!!read();section.classList.toggle('admin-locked',!open);lock.hidden=open;relock.hidden=!open||ownerKeyIn(read());if(!open&&!section.hidden&&!ownerProfile())setTimeout(()=>pw.focus(),0);}
lock.onsubmit=async e=>{
 e.preventDefault();go.disabled=true;msg.textContent='Checking…';
 try{const r=await plainFetch('/api/admin/unlock',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({password:pw.value})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(d.message||'That didn’t work. Try again.');
  write(pw.value);pw.value='';msg.textContent='';paint();dispatchEvent(new Event('arcade-admin-unlocked'));loadLog();
 }catch(err){msg.textContent=err.message;pw.select();}finally{go.disabled=false;}
};
relock.onclick=()=>{write('');paint();logList.replaceChildren();dispatchEvent(new Event('arcade-admin-locked'));};

// ---------- Owner profile ----------
const ownerProfile=()=>account.state.status==='ready'&&String(account.state.profile?.username||'').toLowerCase()===OWNER;
let ownerLoading=null,ownerRetryAt=0;
function syncOwner(){
 const key=read();
 if(!ownerProfile()){
  // Signed out of (or switched away from) the owner profile: its key goes too. A typed password stays.
  if(ownerKeyIn(key)&&account.state.status!=='loading'&&account.state.status!=='offline'){write('');paint();logList.replaceChildren();dispatchEvent(new Event('arcade-admin-locked'));}
  return;
 }
 if(key&&(!ownerKeyIn(key)||Number(key.split('.')[1])>Date.now()+5*60*1000))return;
 if(ownerLoading||Date.now()<ownerRetryAt)return;
 ownerLoading=plainFetch('/api/saves/profile/owner',{credentials:'same-origin',cache:'no-store'}).then(r=>r.ok?r.json():Promise.reject(r)).then(d=>{
  if(!ownerProfile()||typeof d.key!=='string')return;
  write(d.key);msg.textContent='';paint();dispatchEvent(new Event('arcade-admin-unlocked'));if(!section.hidden)loadLog();
 }).catch(()=>{ownerRetryAt=Date.now()+30000;}).finally(()=>{ownerLoading=null;});
}
account.subscribe(syncOwner);addEventListener('arcade-admin-locked',()=>setTimeout(syncOwner,0));
setInterval(syncOwner,60*1000);
new MutationObserver(()=>{paint();if(!section.hidden&&read())loadLog();}).observe(section,{attributes:true,attributeFilter:['hidden']});

// ---------- Login log ----------
const log=el('section','login-log');log.id='login-log';log.setAttribute('aria-labelledby','login-log-title');
const head=el('header','login-log-head'),title=el('h2','','Login log');title.id='login-log-title';
const tools=el('div','login-log-tools'),filter=el('select');filter.setAttribute('aria-label','Show');
for(const [v,t] of [['','Everything'],['login','Logins'],['new','New accounts'],['visit','Visits']]){const o=el('option','',t);o.value=v;filter.append(o);}
const refresh=el('button','secondary-action','Refresh');refresh.type='button';tools.append(filter,refresh);
const titleBox=el('div');titleBox.append(el('p','eyebrow','Who’s been here'),title);head.append(titleBox,tools);
const stats=el('div','login-log-stats'),logStatus=el('p','login-log-status'),logList=el('div','login-log-list'),more=el('button','secondary-action login-log-more','Older entries');
logStatus.setAttribute('role','status');more.type='button';more.hidden=true;
log.append(head,el('p','login-log-note','Logins, new save passwords and return visits from the last 90 days. Visits count once every 30 minutes per player.'),stats,logStatus,logList,more);
section.append(log);
const KIND={login:['Logged in','login'],new:['Made a save password','new'],visit:['Came back','visit']};
const pfp=id=>/^[a-z0-9-]+$/.test(id||'')&&id!=='default'?'/pfps/'+id+'.svg':null;
const fmtDate=t=>new Date(t).toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric',year:'numeric'});
const fmtTime=t=>new Date(t).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
function ago(t){const s=(Date.now()-t)/1000;if(s<60)return 'just now';if(s<3600)return Math.floor(s/60)+' min ago';if(s<86400)return Math.floor(s/3600)+' h ago';const d=Math.floor(s/86400);return d===1?'yesterday':d+' days ago';}
let next=null,loading=false,lastDay='';
async function loadLog(append=false){
 if(loading||!read())return;loading=true;refresh.disabled=more.disabled=true;logStatus.textContent='Loading…';
 try{
  const params=new URLSearchParams();if(filter.value)params.set('kind',filter.value);if(append&&next)params.set('before',next);
  const r=await fetch('/api/login-log'+(params.size?'?'+params:''),{credentials:'same-origin',cache:'no-store'}),d=await r.json().catch(()=>({}));
  if(r.status===401){write('');paint();syncOwner();throw Error(ownerProfile()?'Reconnecting your owner access…':'Enter the admin password again.');}
  if(!r.ok)throw Error(d.message||'The login log couldn’t load.');
  if(!append){logList.replaceChildren();lastDay='';}
  stats.replaceChildren();for(const [v,t] of [[d.stats.day,'players in the last 24 hours'],[d.stats.week,'players in the last 7 days'],[d.stats.joined,'new save passwords this week']]){const c=el('div','login-log-stat');c.append(el('strong','',v.toLocaleString()),el('span','',t));stats.append(c);}
  for(const e of d.entries){
   const day=fmtDate(e.at);if(day!==lastDay){lastDay=day;logList.append(el('h3','login-log-day',day));}
   const item=el('article','login-log-entry kind-'+e.kind),face=el('span','login-log-face'),src=pfp(e.avatar);
   if(src){const img=el('img');img.src=src;img.alt='';img.width=40;img.height=40;img.loading='lazy';face.append(img);}else face.textContent=(e.username||'?').charAt(0).toUpperCase();
   const who=el('div','login-log-who');who.append(el('strong','',e.username||'No username yet'),el('small','',e.player+' · '+e.device));
   const what=el('span','login-log-kind',KIND[e.kind]?.[0]||e.kind),when=el('time','login-log-time');when.dateTime=new Date(e.at).toISOString();when.append(el('strong','',fmtTime(e.at)),el('small','',ago(e.at)));when.title=new Date(e.at).toLocaleString();
   item.append(face,who,what,when);logList.append(item);
  }
  next=d.more;more.hidden=!next;
  logStatus.textContent=logList.querySelector('.login-log-entry')?'':'No one has signed in yet.';
 }catch(err){logStatus.textContent=err.message;}
 finally{loading=false;refresh.disabled=more.disabled=false;}
}
filter.onchange=()=>loadLog();refresh.onclick=()=>loadLog();more.onclick=()=>loadLog(true);
paint();if(!section.hidden&&read())loadLog();
syncOwner();
