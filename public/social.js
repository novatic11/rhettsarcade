// Social: the Friends, Chats and Multiplayer pages, plus their sidebar badges.
// The server (lib/social.mjs) decides who can see and message whom. This file asks it for the
// current picture every few seconds, or at once when the live connection says a message has arrived,
// and only redraws the parts that changed.
import {account,avatarNode} from './account.js';
import {startTrade} from './cards.js';
import {alertMessage,clearAlerts,deviceAlerts,setDeviceAlerts} from './message-alerts.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const button=(text,cls,action)=>{const b=el('button',cls,text);b.type='button';b.onclick=action;return b;};
const notice=text=>window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:text}));
const ICON={
 chat:'<path d="M4 5.5h16v11H11l-4.5 4v-4H4z"/>',
 pad:'<path d="M7.5 7.5h9a4.5 4.5 0 0 1 4.4 5.4l-.7 3.4a2.3 2.3 0 0 1-4 1l-1.8-2.1H9.6l-1.8 2.1a2.3 2.3 0 0 1-4-1l-.7-3.4a4.5 4.5 0 0 1 4.4-5.4z"/><path d="M8.5 10v3M7 11.5h3M15.5 11.5h.01"/>',
 group:'<circle cx="9" cy="9" r="3.2"/><path d="M3.2 19c.5-3.4 2.6-5.2 5.8-5.2s5.3 1.8 5.8 5.2M15.5 6a3 3 0 0 1 0 5.6M17.3 14.2c2 .6 3.2 2.200 3.500 4.800"/>',
 back:'<path d="M19 12H5M11 6l-6 6 6 6"/>',send:'<path d="M4.500 12 20 4.500 15 20l-3.500-6z"/><path d="M11.500 14 20 4.500"/>',
 trash:'<path d="M5 7h14M10 7V4.500h4V7M7 7l.8 12.500h8.400L17 7"/>',plus:'<path d="M12 5v14M5 12h14"/>'
};
const svg=name=>{const s=el('span','social-svg');s.setAttribute('aria-hidden','true');s.innerHTML='<svg class="icon" viewBox="0 0 24 24">'+ICON[name]+'</svg>';return s;};
function iconButton(name,label,cls,action){const b=button('',cls,action);b.append(svg(name));b.setAttribute('aria-label',label);b.title=label;return b;}
const catalog=()=>window.arcadeCatalog?.()||[];
const gameFor=id=>catalog().find(g=>g.id===id);
const clock=at=>new Date(at).toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'});
function day(at){const d=new Date(at),t=new Date();if(d.toDateString()===t.toDateString())return 'Today';t.setDate(t.getDate()-1);if(d.toDateString()===t.toDateString())return 'Yesterday';return d.toLocaleDateString(undefined,{month:'short',day:'numeric',...(d.getFullYear()!==new Date().getFullYear()?{year:'numeric'}:{})});}
const shortTime=at=>{const d=day(at);return d==='Today'?clock(at):d;};

// ---------- Talking to the server ----------
// data: the last full picture. logs: messages by chat. pending: messages on their way out.
const blank=()=>({data:null,error:'',open:null,logs:new Map(),pending:[],drafts:new Map(),seen:null,filter:''});
let S=blank(),who=null,page=null,seq=0,timer=null,running=false,again=false,rung=false,lastActive=Date.now();
const signedIn=()=>account.state.status==='ready';

async function api(action,data,query=''){
 const response=await fetch('/api/saves/social/'+action+query,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:data?{'Content-Type':'application/json'}:{},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(20000)});
 const result=await response.json().catch(()=>({message:'Social could not be reached. Try again soon.'}));
 if(!response.ok)throw Object.assign(Error(result.message||'Social could not be reached.'),{status:response.status});
 return result;
}
/** Something the player did. A poll that started before it finished is out of date, so it's ignored. */
async function act(action,data){
 const mine=S,result=await api(action,data);seq++;
 if(mine===S&&result.friends)apply(result);
 return result;
}
function log(chat){if(!S.logs.has(chat))S.logs.set(chat,{list:new Map(),more:false});return S.logs.get(chat);}
function keepMessages(chat,{messages,more}){
 const l=log(chat),newest=Math.max(0,...l.list.keys());
 // After a long gap the newest page may not touch what we have, so start again from it.
 if(!l.list.size||messages.length&&more&&messages[0].id>newest){l.list.clear();l.more=more;}
 for(const m of messages)l.list.set(m.id,m);
}
function apply(data){
 S.data=data;S.error='';
 if(data.open)keepMessages(data.open.id,data.open);
 if(S.open&&!data.chats.some(c=>c.id===S.open))S.open=null;
 announce(data);markRead();badges();page?.update();
}
async function sync(){
 clearTimeout(timer);
 // A hidden tab stops checking, unless it was told there's something new.
 if(!signedIn()||document.hidden&&!rung){timer=null;return;}
 if(running){again=true;return;}
 running=true;const mine=S,started=seq,wasRung=rung;rung=false;
 try{
  const data=await api('sync',null,mine.open&&page?.view==='chats'?'?chat='+encodeURIComponent(mine.open):'');
  if(mine===S&&started===seq)apply(data);else{again=true;rung||=wasRung;}
 }catch(e){
  if(e.status===401)account.refresh();
  if(wasRung)rung=true; // still owed: the next check tries again even if the tab is hidden
  if(mine===S){S.error=e.message;if(!S.data)page?.update();}
 }finally{
  running=false;
  if(again){again=false;timer=setTimeout(sync,50);}else schedule();
 }
}
function schedule(){
 clearTimeout(timer);
 const idle=Date.now()-lastActive>5*60*1000;
 timer=setTimeout(sync,idle?60000:pageShown()?page.view==='chats'?3000:page.view==='friends'?8000:30000:30000);
}

// ---------- Live connection ----------
// The server says "new" when a friend sends something. Without it, the regular checks still find messages.
let live=null,liveTries=0,liveTimer=null,heard=0;
function connect(){
 clearTimeout(liveTimer);if(live||!signedIn()||!navigator.onLine)return;
 const ws=live=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/saves/social/live');
 // Catch up on anything sent before the connection opened.
 ws.onopen=()=>{if(ws!==live)return;liveTries=0;heard=Date.now();ringing();};
 ws.onmessage=e=>{if(ws!==live)return;heard=Date.now();if(e.data==='new')ringing();};
 ws.onclose=e=>{if(ws!==live)return;live=null;if(e.code===4001)return;liveTimer=setTimeout(connect,Math.min(60000,1000*2**liveTries++)*(.7+Math.random()*.6));};
}
function disconnect(){clearTimeout(liveTimer);const ws=live;live=null;ws?.close();}
function ringing(){rung=true;sync();}
// A connection can die without closing (a laptop asleep, Wi-Fi changed), so check that it still answers.
setInterval(()=>{if(live?.readyState!==1)return;if(Date.now()-heard>150000){disconnect();connect();}else live.send('~');},45000);

const pageShown=()=>!!page&&page.root.isConnected&&page.node.isConnected&&!page.root.hidden&&!document.querySelector('#library').hidden;
const watching=chat=>pageShown()&&page.view==='chats'&&S.open===chat&&!document.hidden;

function markRead(){
 const chat=S.data?.chats.find(c=>c.id===S.open);
 if(!chat||!chat.unread||!chat.last||!watching(chat.id))return;
 chat.unread=0;api('read',{chat:chat.id,id:chat.last.id}).catch(()=>{});
}
/** A short pop-up for new messages and requests, except the first time things load. */
function announce(data){
 const seen=S.seen;S.seen={chats:new Map(data.chats.map(c=>[c.id,c.last?.id||0])),requests:new Set(data.incoming.map(p=>p.username)),offers:new Set(data.trades.waiting.map(t=>t.id)),answers:new Set(data.trades.answered.map(t=>t.id))};
 if(!seen)return;
 const offer=data.trades.waiting.find(t=>!seen.offers.has(t.id)),answer=data.trades.answered.find(t=>!seen.answers.has(t.id));
 if(offer||answer||seen.offers.size!==data.trades.waiting.length)dispatchEvent(new CustomEvent('arcade-trades-changed',{detail:{binder:answer?.status==='accepted'}}));
 if(answer)notice(answer.with+(answer.status==='accepted'?' accepted your trade. Your new cards are in your binder.':' declined your trade.'));
 else if(offer)notice(offer.with+' sent you a trade offer. Find it in Trading Cards.');
 const asked=data.incoming.find(p=>!seen.requests.has(p.username));
 const fresh=data.chats.filter(c=>c.unread&&c.last&&!c.last.mine&&['text','invite'].includes(c.last.kind)&&c.last.id>(seen.chats.get(c.id)||0));
 // The Chats page already shows new messages while the player is looking at it.
 if(document.hidden||!document.hasFocus()||!(pageShown()&&page.view==='chats'))for(const c of fresh.slice(0,3).reverse()){
  const m=c.last,invited=m.kind==='invite';
  alertMessage({id:m.id,chat:c.id,title:m.from+(c.kind==='group'?' in '+c.name:''),text:invited?'Invited you to play '+m.game.title:m.text,open:()=>showChat(c.id)},chatFace(c));
 }
 if(!fresh.length&&asked&&!(pageShown()&&page.view==='friends'))notice(asked.username+' sent you a friend request.');
}
function badge(id,count,label){const b=document.querySelector(id);if(!b)return;b.textContent=count>99?'99+':String(count);b.hidden=!count;b.setAttribute('aria-label',count+' '+label);}
function badges(){
 badge('#friend-requests',S.data?.incoming.length||0,'friend requests');
 badge('#trade-offers',S.data?.trades.waiting.length||0,'trade offers');
 badge('#chat-unread',(S.data?.chats||[]).reduce((n,c)=>n+c.unread,0),'unread messages');
}
account.subscribe(state=>{
 const now=state.status==='ready'?state.profile.username:null;
 if(state.status==='loading'||now===who&&page?.status===state.status)return;
 if(now!==who){who=now;S=blank();seq++;rung=false;disconnect();liveTries=0;clearAlerts();badges();document.querySelectorAll('dialog.social-dialog').forEach(d=>d.close());if(now){sync();connect();}}
 if(page?.node.isConnected)page.draw();
});
// Trading Cards just read the offers itself, so the badge doesn't have to wait for the next check.
addEventListener('arcade-trades-read',e=>{seq++;if(S.data)S.data.trades.waiting=e.detail;badge('#trade-offers',e.detail.length,'trade offers');});
document.addEventListener('visibilitychange',()=>{if(!document.hidden){lastActive=Date.now();sync();connect();}});
for(const type of ['pointerdown','keydown'])document.addEventListener(type,()=>{const idle=Date.now()-lastActive>5*60*1000;lastActive=Date.now();if(idle)sync();},{passive:true});
addEventListener('online',()=>{disconnect();liveTries=0;connect();sync();});

// ---------- Shared pieces ----------
/** Redraws a box only when what it shows has changed, keeping keyboard focus where it was. */
function swap(box,key,build){
 key=JSON.stringify(key);if(box.drawn===key)return false;box.drawn=key;
 const focus=box.contains(document.activeElement)?document.activeElement.dataset.focus:null;
 box.replaceChildren(...build());
 if(focus)[...box.querySelectorAll('[data-focus]')].find(n=>n.dataset.focus===focus)?.focus({preventScroll:true});
 return true;
}
function face(person,online){const box=el('span','social-face');box.append(avatarNode(person));if(online!==undefined){const dot=el('i',online?'is-on':'');dot.setAttribute('aria-hidden','true');box.append(dot);}return box;}
function groupFace(){const box=el('span','social-face'),a=el('span','avatar avatar-initial');a.append(svg('group'));box.append(a);return box;}
const chatFace=c=>{if(c.kind==='group')return groupFace();const other=c.members.find(m=>!m.you),f=S.data.friends.find(x=>x.username===other?.username);return face(other||{username:c.name},f?f.online:undefined);};
const statusText=f=>f.game?'Playing '+f.game.title:f.online?'Online':'Offline';
function heading(eyebrow,title,text){const box=el('header','hub-heading');box.append(el('p','eyebrow',eyebrow),el('h1','',title),el('p','hub-description',text));return box;}
const profileLink=text=>{const a=el('a','primary',text);a.href='?view=profile';a.dataset.hubNav='profile';return a;};
function dialog(eyebrow,title){
 const d=el('dialog','social-dialog'),head=el('header','dialog-heading'),copy=el('div'),h=el('h2','',title),body=el('div','dialog-body');
 h.id='social-dialog-title';d.setAttribute('aria-labelledby',h.id);copy.append(el('p','eyebrow',eyebrow),h);
 const x=button('×','dialog-close',()=>d.close());x.setAttribute('aria-label','Close');head.append(copy,x);d.append(head,body);document.body.append(d);
 d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close();});d.showModal();
 return {d,body,heading:h};
}
function statusLine(){const p=el('p','social-status');p.setAttribute('role','status');return p;}
/** Runs a button's action once, showing any problem in the status line (or as a pop-up). */
async function run(b,status,job){
 b.disabled=true;if(status)status.textContent='';
 try{await job();}catch(e){if(status)status.textContent=e.message;else notice(e.message);}finally{b.disabled=false;}
}
function ask(title,text,label,job){
 const {d,body}=dialog('ARE YOU SURE?',title),status=statusLine(),row=el('div','social-actions');
 const yes=button(label,'secondary-action social-danger',()=>run(yes,status,async()=>{await job();d.close();}));
 row.append(yes,button('Cancel','secondary-action',()=>d.close()));body.append(el('p','',text),status,row);
}
/** Mounts a page. draw() starts it over (after signing in or out), update() refreshes what changed. */
function mount(view,root,build){
 page={view,root,node:null,status:null,update(){},draw(){
  this.status=account.state.status;this.node=el('div','social-view');root.replaceChildren(this.node);this.update=()=>{};
  this.update=build(this.node)||(()=>{});this.update();
 }};
 page.draw();if(signedIn())sync();
}
/** What to show instead when there's no profile to use yet. */
function gate(node,title,text){
 const s=account.state.status;if(s==='ready')return false;
 node.append(heading('SOCIAL',title,text));
 if(s==='loading'){node.append(el('p','hub-empty','Loading your profile…'));return true;}
 const box=el('section','social-panel social-gate');
 if(s==='offline')box.append(el('h2','','Your profile could not be reached.'),button('Try again','secondary-action',()=>account.refresh()));
 else box.append(el('h2','',s==='nameless'?'Choose your username first.':'Make a profile first.'),el('p','','Friends find you by your username.'),profileLink('Go to Profile'));
 node.append(box);return true;
}

// ---------- Friends ----------
async function openChatWith(username){const {chat}=await act('dm',{username});openChat(chat);}
function openChat(id){
 S.open=id;
 if(pageShown()&&page.view==='chats'){page.update();focusComposer();sync();return;}
 history.pushState({},'','?view=chats');window.arcadeHub.show('chats');scrollTo(0,0);focusComposer();
}
/** From an alert: opens the chat from anywhere, leaving a game the same way its back button does. */
async function showChat(id){
 if(pageShown()&&page.view==='chats')return openChat(id);
 if(document.fullscreenElement)await document.exitFullscreen().catch(()=>{});
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 S.open=id;history.pushState({},'','?view=chats');dispatchEvent(new PopStateEvent('popstate'));scrollTo(0,0);focusComposer();
}
const focusComposer=()=>{if(matchMedia('(pointer:fine)').matches)document.querySelector('.chat-composer textarea')?.focus({preventScroll:true});};

export function renderFriends({root}){mount('friends',root,node=>{
 if(gate(node,'Friends','Add people by username, see what they’re playing and invite them to a game.'))return;
 node.append(heading('SOCIAL','Friends','See who’s around, what they’re playing, and invite them to a game.'));
 // Add a friend: find the username, check it's the right person, then send.
 const add=el('section','social-panel'),form=el('form','social-find'),label=el('label','','Add a friend'),row=el('div','social-find-row'),input=el('input'),find=el('button','primary','Find'),status=statusLine(),result=el('div');
 input.id='friend-username';label.htmlFor=input.id;input.maxLength=16;input.autocomplete='off';input.spellcheck=false;input.autocapitalize='off';input.placeholder='Enter their username';find.type='submit';
 row.append(input,find);form.append(label,row);add.append(form,status,result);
 input.addEventListener('input',()=>{result.replaceChildren();status.textContent='';});
 form.addEventListener('submit',e=>{e.preventDefault();const name=input.value.trim();if(!name){input.focus();return;}
  result.replaceChildren();run(find,status,async()=>{const {person}=await api('lookup',{username:name});if(input.value.trim()===name)showPerson(person);});});
 function showPerson(p){
  const card=el('div','social-found'),copy=el('div','social-copy'),actions=el('div','social-actions'),name=el('strong','',p.username);
  copy.append(name,el('span','','Level '+p.level+' · Member since '+new Date(p.since).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'})));
  const done=text=>{input.value='';result.replaceChildren();status.textContent=text;};
  if(p.relation==='self')actions.append(el('span','social-note','That’s you!'));
  else if(p.relation==='friends')actions.append(el('span','social-note','✓ Already friends'));
  else if(p.relation==='sent')actions.append(el('span','social-note','Request already sent'));
  else{
   const received=p.relation==='received';
   if(!received)copy.prepend(el('small','','Is this who you’re looking for?'));else copy.prepend(el('small','','They already sent you a request!'));
   const go=button(received?'Accept request':'Send request','primary',()=>run(go,status,async()=>{const r=await act('request',{username:p.username});done(r.relation==='friends'?'You and '+p.username+' are now friends!':'Request sent to '+p.username+'.');}));
   actions.append(go,button('Cancel','secondary-action',()=>{done('');input.focus();}));setTimeout(()=>go.focus(),0);
  }
  const pic=avatarNode(p,'avatar social-found-face');card.append(pic,copy,actions);result.replaceChildren(card);
 }
 const requests=el('section','social-panel'),friends=el('section','social-panel');node.append(add,requests,friends);
 const personRow=(p,note,online)=>{const li=el('li','social-row'),copy=el('div','social-copy'),name=el('strong','',p.username);name.append(el('small','social-level','Lv '+p.level));copy.append(name,note);li.append(face(p,online),copy);return li;};
 return ()=>{
  const d=S.data;
  swap(requests,[d?.incoming,d?.outgoing],()=>{
   const title=el('h2','','Requests');if(!d)return [title,el('p','social-empty',S.error||'Loading…')];
   if(d.incoming.length)title.append(el('span','nav-count',String(d.incoming.length)));
   const out=[title],list=el('ul','social-list');
   for(const p of d.incoming){
    const li=personRow(p,el('span','','Wants to be friends')),acts=el('div','social-actions');
    const yes=button('Accept','primary',()=>run(yes,null,async()=>{await act('accept',{username:p.username});notice('You and '+p.username+' are now friends!');})),no=button('Decline','secondary-action',()=>run(no,null,()=>act('remove',{username:p.username})));
    yes.dataset.focus='yes:'+p.username;no.dataset.focus='no:'+p.username;acts.append(yes,no);li.append(acts);list.append(li);
   }
   for(const p of d.outgoing){const li=personRow(p,el('span','','Request sent')),acts=el('div','social-actions'),undo=button('Cancel request','secondary-action',()=>run(undo,null,()=>act('remove',{username:p.username})));undo.dataset.focus='undo:'+p.username;acts.append(undo);li.append(acts);list.append(li);}
   out.push(list.children.length?list:el('p','social-empty','No requests right now.'));return out;
  });
  swap(friends,[d?.friends,!d&&S.error],()=>{
   const title=el('h2','','Your friends');if(!d)return [title,el('p','social-empty',S.error||'Loading…')];
   if(!d.friends.length)return [title,el('p','social-empty','No friends yet. Enter a username above to send your first request.')];
   title.append(el('span','nav-count',String(d.friends.length)));
   const list=el('ul','social-list');
   for(const f of d.friends){
    const line=el('span',f.game?'social-playing':'');line.textContent=statusText(f);
    const li=personRow(f,line,f.online),acts=el('div','social-actions'),game=f.game&&gameFor(f.game.id);
    if(game){const play=el('a','secondary-action launch','Play it too');play.href='?play='+encodeURIComponent(game.id);play.dataset.focus='play:'+f.username;acts.append(play);}
    const chat=button('Message','secondary-action',()=>run(chat,null,()=>openChatWith(f.username))),invite=button('Invite','primary',()=>pickGame(f.username,async id=>{const {chat:to}=await act('dm',{username:f.username});await send(to,{game:id},true);notice('Invite sent to '+f.username+'.');}));
    const trade=button('Trade','secondary-action',()=>startTrade(f.username));trade.dataset.focus='trade:'+f.username;
    const drop=iconButton('trash','Remove '+f.username,'social-icon',()=>ask('Remove '+f.username+'?','You won’t be able to message each other until you’re friends again. Your old messages stay.','Remove friend',()=>act('remove',{username:f.username})));
    chat.dataset.focus='chat:'+f.username;invite.dataset.focus='invite:'+f.username;drop.dataset.focus='drop:'+f.username;
    acts.append(chat,trade,invite,drop);li.append(acts);list.append(li);
   }
   return [title,list];
  });
 };
});}

/** Choose a game to invite someone to. */
function pickGame(to,job){
 const {d,body}=dialog('GAME INVITE','Invite '+to),search=el('input','social-search'),grid=el('div','social-games'),status=statusLine();
 search.type='search';search.placeholder='Search games';search.setAttribute('aria-label','Search games');
 const draw=()=>{
  const words=search.value.trim().toLowerCase(),games=catalog().filter(g=>!g.external&&g.title.toLowerCase().includes(words));
  grid.replaceChildren(...games.map(g=>{const b=button('','social-game',async()=>{for(const x of grid.children)x.disabled=true;status.textContent='Sending…';try{await job(g.id);d.close();}catch(e){status.textContent=e.message;for(const x of grid.children)x.disabled=false;}}),img=el('img');img.src=g.cover;img.alt='';img.loading='lazy';b.append(img,el('span','',g.title));return b;}));
  if(!games.length)grid.append(el('p','social-empty','No games match.'));
 };
 search.addEventListener('input',draw);draw();
 body.append(el('p','','Pick a game. They’ll get an invite in your chat that opens it. To play in the same match, start from the Multiplayer page instead.'),search,status,grid);search.focus();
}

// ---------- Chats ----------
const nonce=()=>crypto.randomUUID();
/** Shows a message straight away, then sends it. strict: report a failure instead of offering a retry. */
async function send(chat,content,strict){
 const mine=S,item={chat,nonce:nonce(),at:Date.now(),...content};
 if(strict){const {message}=await act('send',{chat,nonce:item.nonce,...content});if(mine===S){if(S.logs.has(chat))log(chat).list.set(message.id,message);sync();}return;}
 S.pending.push(item);await deliver(item);
}
async function deliver(item){
 const mine=S;item.failed='';page?.update();
 try{
  const {message}=await act('send',{chat:item.chat,nonce:item.nonce,...(item.game?{game:item.game}:{text:item.text})});
  if(mine!==S)return;
  S.pending=S.pending.filter(p=>p!==item);log(item.chat).list.set(message.id,message);
  const chat=S.data?.chats.find(c=>c.id===item.chat);if(chat&&(chat.last?.id||0)<message.id){chat.last=message;chat.at=message.at;S.data.chats.sort((a,b)=>b.at-a.at);}
 }catch(e){item.failed=e.message;}
 if(mine===S){page?.update();sync();}
}
function preview(c){
 const m=c.last;if(!m)return c.kind==='group'?'New group':'Say hi!';
 if(m.kind==='system')return m.text;
 const lead=m.mine?'You: ':c.kind==='group'?m.from+': ':'';
 return lead+(m.kind==='deleted'?'Message deleted':m.kind==='invite'?'🎮 Invite to '+m.game.title:m.text);
}
const hue=name=>[...name].reduce((h,c)=>(h*31+c.charCodeAt(0))%360,7);

export function renderChats({root}){mount('chats',root,node=>{
 if(gate(node,'Chats','Message your friends and make group chats.'))return;
 node.classList.add('chat-app');
 const side=el('section','chat-side'),head=el('header','chat-side-head'),search=el('input','social-search'),list=el('div','chat-list'),main=el('section','chat-main');
 const title=el('h1','','Chats');head.append(title,button('New chat','secondary-action',newChat),button('New group','primary',newGroup));
 search.type='search';search.placeholder='Search chats';search.setAttribute('aria-label','Search chats');search.value=S.filter;
 search.addEventListener('input',()=>{S.filter=search.value;page.update();});
 list.setAttribute('role','list');
 // Offered once; Settings has it after that.
 const offer=el('div','chat-alerts'),choices=el('div','social-actions'),yes=button('Turn on','primary',()=>run(yes,null,()=>setDeviceAlerts(true))),no=button('No thanks','secondary-action',()=>setDeviceAlerts(false));
 choices.append(yes,no);offer.append(el('p','','See new messages while you’re in another tab or app?'),choices);
 const offering=()=>{if(!node.isConnected&&page?.node!==node)return removeEventListener('arcade-alerts-changed',offering);offer.hidden=deviceAlerts()!=='ask';};
 addEventListener('arcade-alerts-changed',offering);offering();
 side.append(head,offer,search,list);node.append(side,main);
 let shown,convo=null;
 return ()=>{
  const d=S.data,words=S.filter.trim().toLowerCase();
  // An empty one-to-one chat stays out of the list until something is said, like any messenger.
  const chats=(d?.chats||[]).filter(c=>(c.last||c.kind==='group'||c.id===S.open)&&c.name.toLowerCase().includes(words));
  node.classList.toggle('chat-open',!!S.open);
  swap(list,[!d&&S.error,S.open,words,chats.map(c=>[c.id,c.name,c.last,c.unread,shortTime(c.at),c.kind==='dm'&&[c.members,d.friends.find(f=>f.username===c.name)?.online]])],()=>{
   if(!d)return [el('p','social-empty',S.error||'Loading your chats…')];
   if(!chats.length)return [el('p','social-empty',words?'No chats match.':d.friends.length?'No chats yet. Start one with New chat.':'Add a friend first, then you can message them here.')];
   return chats.map(c=>{
    const wrap=el('div');wrap.setAttribute('role','listitem');const b=button('','chat-item'+(c.id===S.open?' selected':'')+(c.unread?' unread':''),()=>openChat(c.id));b.dataset.focus=c.id;if(c.id===S.open)b.setAttribute('aria-current','true');
    const copy=el('span','social-copy'),top=el('span','chat-item-top'),low=el('span','chat-item-low');
    top.append(el('strong','',c.name),el('time','',shortTime(c.at)));low.append(el('span','',preview(c)));
    if(c.unread){const n=el('b','chat-badge',c.unread>99?'99+':String(c.unread));n.setAttribute('aria-label',c.unread+' unread');low.append(n);}
    copy.append(top,low);b.append(chatFace(c),copy);wrap.append(b);return wrap;
   });
  });
  const chat=d?.chats.find(c=>c.id===S.open);
  if(shown!==(chat?.id||null)){shown=chat?.id||null;convo=null;
   if(chat)convo=conversation(main,chat.id);
   else{const empty=el('div','chat-blank');empty.append(svg('chat'),el('h2','','Your messages'),el('p','','Pick a chat, or start a new one with a friend.'));main.replaceChildren(empty);}
  }
  convo?.(chat);
 };
});}

/** One open chat. Built once, then refreshed in place so typing and scrolling are never interrupted. */
function conversation(main,id){
 const head=el('header','chat-head'),scroll=el('div','chat-scroll'),foot=el('footer','chat-foot'),form=el('form','chat-composer'),box=el('textarea'),go=iconButton('send','Send','primary chat-send'),closed=el('p','social-empty','You can only message friends. Add them again to keep chatting.');
 go.type='submit';go.onclick=null;box.rows=1;box.maxLength=1000;box.placeholder='Message';box.setAttribute('aria-label','Message');box.value=S.drafts.get(id)||'';
 scroll.tabIndex=0;scroll.setAttribute('role','log');scroll.setAttribute('aria-label','Messages');
 const grow=()=>{box.style.height='auto';box.style.height=Math.min(140,box.scrollHeight+2)+'px';};
 box.addEventListener('input',()=>{S.drafts.set(id,box.value);grow();});
 box.addEventListener('keydown',e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing&&matchMedia('(pointer:fine)').matches){e.preventDefault();form.requestSubmit();}});
 let stick=true;const toEnd=()=>{scroll.scrollTop=scroll.scrollHeight;};
 scroll.addEventListener('scroll',()=>{stick=scroll.scrollHeight-scroll.scrollTop-scroll.clientHeight<60;},{passive:true});
 form.addEventListener('submit',e=>{e.preventDefault();const text=box.value.trim();if(!text)return;box.value='';S.drafts.delete(id);grow();stick=true;send(id,{text});box.focus({preventScroll:true});});
 const invite=iconButton('pad','Invite to a game','social-icon',()=>pickGame(S.data.chats.find(c=>c.id===id)?.name||'',async game=>{stick=true;await send(id,{game},true);}));
 form.append(invite,box,go);foot.append(form,closed);main.replaceChildren(head,scroll,foot);requestAnimationFrame(grow);

 async function older(b){
  const l=log(id),first=Math.min(...l.list.keys());
  await run(b,null,async()=>{const got=await api('history',null,'?chat='+encodeURIComponent(id)+'&before='+first),from=scroll.scrollHeight-scroll.scrollTop;l.more=got.more;for(const m of got.messages)l.list.set(m.id,m);stick=false;page.update();scroll.scrollTop=scroll.scrollHeight-from;});
 }
 function bubble(m,c,first){
  if(m.kind==='system')return el('p','chat-system',m.text);
  const b=el('div','chat-bubble'+(m.mine?' mine':'')+(first?' first':'')+(m.kind==='deleted'?' gone':''));
  if(c.kind==='group'&&!m.mine&&first){const n=el('strong','chat-from',m.from);n.style.setProperty('--hue',hue(m.from));b.append(n);}
  if(m.kind==='invite'){
   const game=gameFor(m.game.id),card=el('div','chat-invite');
   if(game){const img=el('img');img.src=game.cover;img.alt='';card.append(img);}
   card.append(el('small','',m.mine?'You sent an invite':'Game invite'),el('strong','',m.game.title));
   if(game){const play=el('a','primary launch','Play');play.textContent=m.game.room?'Join match':'Play';play.href='?play='+encodeURIComponent(m.game.id)+(m.game.room?'&room='+encodeURIComponent(m.game.room):'');card.append(play);}
   // Card Clash is a page of the launcher, not a game with a player of its own.
   else if(m.game.id==='card-clash'&&m.game.room){const join=el('a','primary','Join battle');join.href='?view=clash&room='+encodeURIComponent(m.game.room);join.dataset.hubNav='clash';card.append(join);}
   b.append(card);
  }else b.append(el('span','chat-text',m.kind==='deleted'?'This message was deleted':m.text));
  const meta=el('span','chat-meta',clock(m.at));
  if(m.mine&&m.kind!=='deleted'){
   if(m.id){
    const read=c.members.filter(x=>!x.you).every(x=>x.readId>=m.id)&&c.members.length>1,tick=el('span',read?'chat-read':'',read?'✓✓':'✓');tick.setAttribute('role','img');tick.setAttribute('aria-label',read?'Read':'Sent');meta.append(tick);
    const del=iconButton('trash','Delete message','chat-delete',()=>ask('Delete this message?','It will be deleted for everyone in the chat.','Delete',async()=>{await act('delete',{chat:id,id:m.id});log(id).list.set(m.id,{...m,kind:'deleted',text:'',game:undefined});page.update();sync();}));b.append(del);
   }else meta.append(el('span','',m.failed?'!':'…'));
  }
  b.append(meta);
  if(m.failed){const no=el('div','chat-failed');no.append(el('span','',m.failed),button('Try again','details-link',()=>deliver(m.item)),button('Remove','details-link',()=>{S.pending=S.pending.filter(p=>p!==m.item);page.update();}));b.append(no);}
  return b;
 }
 return c=>{
  const other=c.kind==='dm'?S.data.friends.find(f=>f.username===c.name):null;
  swap(head,[c.name,c.kind,c.members.map(m=>[m.username,m.avatar]),other],()=>{
   const back=iconButton('back','Back to chats','social-icon chat-back',()=>{S.open=null;page.update();}),copy=el('div','social-copy');back.dataset.focus='back';
   copy.append(el('strong','',c.name),el('span',other?.game?'social-playing':'',c.kind==='group'?c.members.map(m=>m.you?'You':m.username).join(', '):other?statusText(other):'Not friends'));
   const out=[back,chatFace(c),copy];
   if(c.kind==='group'){const info=button('Group info','secondary-action',()=>groupInfo(id));info.dataset.focus='info';out.push(info);}
   return out;
  });
  form.hidden=!c.canSend;closed.hidden=c.canSend;
  const l=log(id),list=[...l.list.values()].sort((a,b)=>a.id-b.id),waiting=S.pending.filter(p=>p.chat===id);
  const drew=swap(scroll,[l.more,list,waiting.map(p=>[p.nonce,p.failed]),c.kind,c.members.map(m=>m.readId),new Date().toDateString(),catalog().length],()=>{
   const out=[];if(l.more){const b=button('Load earlier messages','secondary-action chat-older',()=>older(b));out.push(b);}
   let date='',from='';
   for(const m of [...list,...waiting.map(p=>({item:p,from:who,mine:true,kind:p.game?'invite':'text',text:p.text,at:p.at,failed:p.failed}))]){
    const d=day(m.at);if(d!==date){out.push(el('p','chat-day',d));date=d;from='';}
    out.push(bubble(m,c,m.from!==from));from=m.kind==='system'?'':m.from;
   }
   if(!list.length&&!waiting.length)out.push(el('p','chat-system',c.last?'Loading messages…':'No messages yet. Say hi!'));
   return out;
  });
  if(drew&&stick){toEnd();requestAnimationFrame(()=>{if(stick)toEnd();});}
 };
}

/** A list of friends to tick. */
function friendPicker(friends){
 const list=el('div','social-picker'),picked=new Set();
 for(const f of friends){const row=el('label','social-row'),check=el('input');check.type='checkbox';check.addEventListener('change',()=>check.checked?picked.add(f.username):picked.delete(f.username));const copy=el('span','social-copy');copy.append(el('strong','',f.username),el('span','',statusText(f)));row.append(check,face(f,f.online),copy);list.append(row);}
 return {list,picked};
}
const noFriends=body=>body.append(el('p','','Add a friend first. Send them a request from the Friends page.'));
function newChat(){
 const {d,body}=dialog('CHATS','New chat'),friends=S.data?.friends||[];if(!friends.length)return noFriends(body);
 const list=el('div','social-picker'),status=statusLine();
 for(const f of friends){const b=button('','social-row',()=>run(b,status,async()=>{await openChatWith(f.username);d.close();focusComposer();})),copy=el('span','social-copy');copy.append(el('strong','',f.username),el('span','',statusText(f)));b.append(face(f,f.online),copy);list.append(b);}
 body.append(status,list);
}
function newGroup(){
 const {d,body}=dialog('CHATS','New group'),friends=S.data?.friends||[];if(!friends.length)return noFriends(body);
 const form=el('form','social-form'),label=el('label','','Group name'),name=el('input'),{list,picked}=friendPicker(friends),status=statusLine(),go=el('button','primary','Create group');
 name.maxLength=40;name.required=true;name.autocomplete='off';label.append(name);go.type='submit';
 form.append(label,el('p','social-label','Who’s in it?'),list,status,go);body.append(form);name.focus();
 form.addEventListener('submit',e=>{e.preventDefault();if(!picked.size){status.textContent='Pick at least one friend.';return;}run(go,status,async()=>{const {chat}=await act('group',{name:name.value,members:[...picked]});d.close();openChat(chat);});});
}
function groupInfo(id){
 const chat=()=>S.data?.chats.find(c=>c.id===id),{d,body,heading:title}=dialog('GROUP',chat().name),status=statusLine();
 function draw(){
  const c=chat();if(!c){d.close();return;}
  title.textContent=c.name;body.replaceChildren();
  if(c.owner){
   const form=el('form','social-find'),label=el('label','','Group name'),row=el('div','social-find-row'),name=el('input'),save=el('button','secondary-action','Rename');name.id='group-name';label.htmlFor=name.id;name.maxLength=40;name.value=c.name;save.type='submit';row.append(name,save);form.append(label,row);body.append(form);
   form.addEventListener('submit',e=>{e.preventDefault();run(save,status,async()=>{await act('rename',{chat:id,name:name.value});draw();status.textContent='Saved.';});});
  }
  body.append(status,el('p','social-label',c.members.length+(c.members.length===1?' person':' people')));
  const list=el('ul','social-list');
  for(const m of c.members){
   const li=el('li','social-row'),copy=el('div','social-copy');copy.append(el('strong','',m.username+(m.you?' (you)':'')),el('span','','Level '+m.level+(m.owner?' · Group owner':'')));li.append(face(m),copy);
   if(c.owner&&!m.you){const acts=el('div','social-actions'),out=button('Remove','secondary-action',()=>run(out,status,async()=>{await act('kick',{chat:id,username:m.username});draw();}));acts.append(out);li.append(acts);}
   list.append(li);
  }
  body.append(list);
  const free=S.data.friends.filter(f=>!c.members.some(m=>m.username===f.username));
  if(free.length){const {list:choices,picked}=friendPicker(free),add=button('Add to group','primary',()=>{if(!picked.size){status.textContent='Tick a friend to add first.';return;}run(add,status,async()=>{await act('add',{chat:id,members:[...picked]});draw();});});body.append(el('p','social-label','Add friends'),choices,add);}
  const leave=button('Leave group','secondary-action social-danger social-leave',()=>ask('Leave '+c.name+'?','You’ll stop getting its messages. A friend in the group can add you again.','Leave group',async()=>{await act('leave',{chat:id});d.close();}));body.append(leave);
 }
 draw();
}

// ---------- Multiplayer ----------
/** Card Clash is part of the launcher, so it has its own entry here. */
function clashCard(){
 const card=el('article','multi-game'),img=el('img'),copy=el('div','multi-copy'),modes=el('ul','multi-modes'),play=el('a','primary','Play multiplayer');
 img.src='covers/card-clash.svg';img.alt='';modes.append(el('li','','1v1 Battle'));play.href='?view=clash&multiplayer=1';play.dataset.hubNav='clash';play.setAttribute('aria-label','Play Card Clash multiplayer');
 copy.append(el('h2','','Card Clash'),el('p','','Bring a deck of your Trading Cards, or borrow one, and battle a friend live.'),modes,play);card.append(img,copy);return card;
}
// Lists every game with a "multiplayer" entry in games.json. Its button opens the game with ?multiplayer=1,
// which the game answers by going straight to its own multiplayer menu.
export function renderMultiplayer({root}){mount('multiplayer',root,node=>{
 node.append(heading('SOCIAL','Multiplayer','Pick a game, then invite a friend from inside it.'));
 const list=el('div','multi-games');node.append(list);
 return ()=>{
  const games=catalog().filter(g=>g.multiplayer);
  swap(list,games.map(g=>g.id),()=>games.map(g=>{
   const card=el('article','multi-game'),img=el('img'),copy=el('div','multi-copy'),modes=el('ul','multi-modes'),play=el('a','primary launch','Play multiplayer');
   img.src=g.cover;img.alt='';modes.append(...(g.multiplayer.modes||[]).map(m=>el('li','',m)));
   play.href='?play='+encodeURIComponent(g.id)+'&multiplayer=1';play.setAttribute('aria-label','Play '+g.title+' multiplayer');
   copy.append(el('h2','',g.title),el('p','',g.multiplayer.text||g.description),modes,play);card.append(img,copy);return card;
  }).concat(clashCard()));
 };
});}
