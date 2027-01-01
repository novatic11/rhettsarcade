import {normalizePanel,readPanels,writePanels} from './personal-games.js';
import {openReleaseScheduler} from './playtest-release-editor.js';

const q=(selector,root=document)=>root.querySelector(selector);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const page=el('section','playtest-page');
const heading=el('header','hub-heading');
heading.append(el('p','eyebrow','EARLY ACCESS'),el('h1','','Playtest'),el('p','hub-description','Try unfinished games before they reach the arcade.'));
// The gate: unlock with the password, or apply for access and wait for Rhett to approve it.
// Applying gives an access code that works on any device; the code form takes it on another one.
const gate=el('div','playtest-gate');
const passForm=el('form','playtest-gate-card playtest-pass');
passForm.innerHTML='<span class="playtest-gate-icon" aria-hidden="true">🔑</span><h2>Have the password?</h2><p>Enter the Playtest password to play and send feedback.</p><label>Playtest password<input type="password" name="password" required maxlength="128" autocomplete="current-password"></label><button class="primary" type="submit">Unlock Playtest</button><p role="status"></p>';
const codeForm=el('form','playtest-gate-card playtest-code');
codeForm.innerHTML='<span class="playtest-gate-icon" aria-hidden="true">🎟️</span><h2>Already applied?</h2><p>Enter the access code you got when you applied. It shows how your application is going and, once Rhett approves it, unlocks Playtest on this device.</p><label>Access code<input name="code" required maxlength="40" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABCD-EFGH-JKMN"></label><button class="primary" type="submit">Use code</button><p role="status"></p>';
const applyForm=el('form','playtest-gate-card playtest-apply');
applyForm.innerHTML='<span class="playtest-gate-icon" aria-hidden="true">✉️</span><h2>Ask for access</h2><p>No password? Tell Rhett who you are and why you should playtest. You’ll get an access code to check on it from any device.</p><label>Name or username<input name="name" required maxlength="40" autocomplete="nickname"></label><label>How Rhett can reach you <small>(optional)</small><input name="contact" maxlength="100" placeholder="Discord, school email, or say “ask me in person”"></label><label>Why should you get access?<textarea name="reason" required minlength="20" maxlength="1000" rows="5" placeholder="Which games you play, what you’d test, bugs you’ve found…"></textarea><small class="playtest-count" aria-live="polite">0 / 1000</small></label><button class="primary" type="submit">Send application</button><p role="status"></p>';
const applyCard=el('section','playtest-gate-card playtest-application');applyCard.hidden=true;applyCard.setAttribute('aria-live','polite');
gate.append(passForm,applyForm,codeForm,applyCard);
const ownerSignIn=el('a','secondary-action','Owner sign-in for release scheduling');
ownerSignIn.href='/signin-with-chatgpt?return_to=%2F%3Fview%3Dplaytest';
ownerSignIn.target='_top';
const library=el('div','playtest-library'),toolbar=el('div','playtest-toolbar'),grid=el('div','game-grid'),add=el('button','secondary-action','Add personal link'),lock=el('button','secondary-action','Lock Playtest'),lockStatus=el('p','playtest-status');
// Test Branches: in-progress versions of games that are already in the arcade, kept apart from new Playtest games.
const branches=el('section','playtest-branches'),branchHead=el('header','playtest-branches-head'),branchGrid=el('div','game-grid');
branchHead.append(el('h2','','Test Branches'),el('p','hub-description','Upcoming versions of arcade games. Try the next update before it replaces the version everyone plays.'));
branches.append(branchHead,branchGrid);branches.hidden=true;branches.setAttribute('aria-label','Test Branches');
lockStatus.setAttribute('role','status');toolbar.append(add,lock,ownerSignIn);library.append(toolbar,lockStatus,grid,branches);library.hidden=true;
page.append(heading,gate,library);
const field=q('input',passForm),submit=q('button',passForm),message=q('[role=status]',passForm),dialog=q('#secret-dialog');
const applyMessage=q('[role=status]',applyForm),applyButton=q('button',applyForm),reasonField=q('textarea',applyForm),counter=q('.playtest-count',applyForm);
const TICKET='rhetts-playtest-ticket-v1';
const ticket={get(){try{return localStorage.getItem(TICKET)||'';}catch{return '';}},set(v){try{if(v)localStorage.setItem(TICKET,v);else localStorage.removeItem(TICKET);}catch{}}};
let games=[],panels=[],editing=null,unlocked=false,owner=false,revision=0;
async function api(action,body){
 const response=await fetch('/api/playtest/'+action,{cache:'no-store',...(body===undefined?{}:{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)})});
 const data=await response.json();if(!response.ok)throw Object.assign(new Error(data.message),{status:response.status});return data;
}
function render(){
 grid.replaceChildren();branchGrid.replaceChildren();
 const fresh=games.filter(g=>!g.branch),branched=games.filter(g=>g.branch);
 branches.hidden=!branched.length;
 if(!fresh.length&&!panels.length)grid.append(el('p','playtest-status','No games are ready to playtest yet. Check back for the next build.'));
 for(const [game,personal] of [...fresh.map(g=>[g,false]),...panels.map(g=>[g,true]),...branched.map(g=>[g,false])]){
  const target=game.branch?branchGrid:grid;
  const card=el('article','game-card secret-card'),art=el('div','card-art secret-placeholder'),body=el('div','card-body'),bottom=el('div','card-bottom');
  if(game.cover){const image=el('img');image.src=game.cover;image.alt=game.coverAlt||'';art.classList.remove('secret-placeholder');art.append(image);}else art.append(el('span','','◇'));
  const meta=el('div','card-meta',personal?'PERSONAL LINK':game.branch?'TEST BRANCH · '+(game.version||'NEXT'):'PLAYTEST');if(game.mobileFriendly)meta.append(el('span','mobile-tag','Mobile Friendly'));
  body.append(meta,el('h3','',game.title),el('p','card-description',game.description||'An unfinished game.'));
  bottom.append(el('span','control-label',game.controls||'In development'));
  if(personal){const edit=el('button','secret-edit','Edit');edit.type='button';edit.setAttribute('aria-label','Edit '+game.title);edit.onclick=()=>openForm(game);bottom.append(edit);}
  if(game.url&&game.status!=='coming-soon'){
   const play=el('a',personal?'play-link':'play-link launch',personal?'Play ↗':'Play');
   if(personal){play.href=game.url;play.target='_blank';play.rel='noopener noreferrer';}
   else play.href='?view=playtest&play='+encodeURIComponent(game.id);
   play.setAttribute('aria-label','Play '+game.title);
   bottom.append(play);
  }
  else{const pending=el('button','play-link','Not playable yet');pending.disabled=true;bottom.append(pending);}
  body.append(bottom);
  if(game.branch&&game.branchNote)body.append(el('p','branch-note',game.branchNote));
  if(!personal){
   const feedback=el('a','secondary-action playtest-feedback','Send playtest feedback');
   feedback.href='?view=requests&playtestGame='+encodeURIComponent(game.id);
   feedback.dataset.hubNav='requests';
   feedback.setAttribute('aria-label','Send playtest feedback for '+game.title);
   body.append(feedback);
   if(owner&&!game.branch&&game.url&&game.status!=='coming-soon'){
    const release=el('button','secondary-action release-admin-button','Manage release');
    release.type='button';
    release.setAttribute('aria-label','Manage release for '+game.title);
    release.onclick=()=>openReleaseScheduler(game,()=>{
     dispatchEvent(new Event('arcade-releases-changed'));
     lockStatus.textContent='Release settings saved.';
    });
    body.append(release);
   }
  }
  if(game.branch)card.classList.add('branch-card');
  card.append(art,body);target.append(card);
 }
}
function show(data){
 unlocked=!!data;owner=!!data?.owner;games=data?.games||[];panels=[];
 ownerSignIn.hidden=owner;lock.hidden=owner;
 gate.hidden=unlocked;library.hidden=!unlocked;lockStatus.textContent='';
 if(unlocked){try{panels=readPanels(localStorage);}catch{}render();}
 else{grid.replaceChildren();if(dialog.open)dialog.close();}
}
async function open(){
 const stamp=++revision;
 try{const data=await api('catalog');if(stamp===revision){show(data);message.textContent='';}}
 catch(error){if(stamp===revision){show(null);message.textContent=error.status===401?'':error.message;if(error.status===401)checkApplication();}}
}
// ---------- Access applications ----------
// The browser that applied keeps the access code; the code form saves one typed on another device.
// While an application is pending, it is checked again every 20 seconds (only while this page is
// open and visible), so Playtest opens by itself when Rhett approves it.
const CODE_MESSAGE='Save this code. Type it in “Already applied?” on any phone or computer to check on your application or, once it’s approved, to unlock Playtest there.';
const POLL_MS=20000;
let appRevision=0,pollTimer=0,lastApp=null;
async function accessApi(action,body){
 let response;
 try{response=await fetch('/api/playtest-access/'+action,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});}
 catch{throw Object.assign(new Error('Couldn’t reach the arcade. Check your connection and try again.'),{status:0,data:{}});}
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(data.message||'Something went wrong. Try again.'),{status:response.status,data});return data;
}
const isCode=value=>/^[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(value||'');
const STATUS={pending:['Waiting for Rhett','Your application is in. Rhett will read it soon. Keep this page open, or come back any time: Playtest opens by itself once he approves it.'],denied:['Not this time','Rhett didn’t approve this application.'],revoked:['Access ended','Rhett turned off your Playtest access.'],approved:['Approved!','Rhett approved your application. Open Playtest below.']};
function stopPolling(){clearTimeout(pollTimer);pollTimer=0;}
function schedulePoll(){
 stopPolling();
 pollTimer=setTimeout(()=>{
  pollTimer=0;
  if(!page.isConnected||!gate.isConnected||gate.hidden||applyCard.hidden||!ticket.get())return;
  if(document.hidden){addEventListener('visibilitychange',()=>{if(!document.hidden)checkApplication();},{once:true});return;}
  checkApplication();
 },POLL_MS);
}
function copyButton(code){
 const copy=el('button','secondary-action playtest-code-copy','Copy');copy.type='button';copy.setAttribute('aria-label','Copy access code '+code);
 copy.onclick=async()=>{try{await navigator.clipboard.writeText(code);copy.textContent='Copied';}catch{copy.textContent='Select and copy it';}setTimeout(()=>{copy.textContent='Copy';},2000);};
 return copy;
}
function paintApplication(app,note=''){
 stopPolling();
 const hasApp=!!app;lastApp=app||null;
 applyForm.hidden=hasApp;codeForm.hidden=hasApp;applyCard.hidden=!hasApp;applyCard.replaceChildren();
 if(!hasApp)return;
 const [title,text]=STATUS[app.status]||STATUS.pending;
 applyCard.className='playtest-gate-card playtest-application status-'+app.status;
 applyCard.append(el('span','playtest-app-badge',app.status.toUpperCase()),el('h2','',title),el('p','',text));
 if(app.note){const quote=el('blockquote','playtest-app-note');quote.append(el('strong','','Note from Rhett: '),document.createTextNode(app.note));applyCard.append(quote);}
 const code=ticket.get();
 if(isCode(code)&&app.status!=='revoked'){
  const box=el('div','playtest-code-box'),label=el('span','playtest-code-label','Your access code'),value=el('code','playtest-code-value',code);
  box.append(label,value,copyButton(code));
  applyCard.append(box,el('p','playtest-app-meta',CODE_MESSAGE));
 }
 if(app.createdAt)applyCard.append(el('p','playtest-app-meta','Sent as '+app.name+' · '+new Date(app.createdAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})));
 const actions=el('div','playtest-app-actions'),status=el('p','playtest-app-status',note);status.setAttribute('role','status');
 const forget=async(withdraw)=>{if(withdraw){try{await accessApi('withdraw',{code:ticket.get()});}catch{}}ticket.set('');paintApplication(null);};
 if(app.status==='pending'){
  const again=el('button','secondary-action','Check now');again.type='button';again.onclick=()=>{again.disabled=true;status.textContent='Checking…';checkApplication();};
  const withdraw=el('button','secondary-action','Withdraw');withdraw.type='button';withdraw.onclick=async()=>{if(!confirm('Withdraw your application? Rhett won’t see it any more.'))return;withdraw.disabled=true;await forget(true);applyMessage.textContent='Your application was withdrawn.';};
  actions.append(again,withdraw);
  schedulePoll();
 }else if(app.status==='approved'){
  // Approved but the page is still locked: unlocking failed for a moment. Offer to try again.
  const again=el('button','primary','Open Playtest');again.type='button';again.onclick=()=>{again.disabled=true;status.textContent='Opening…';checkApplication();};
  actions.append(again);
 }else{
  const fresh=el('button','secondary-action','Apply again');fresh.type='button';fresh.onclick=async()=>{fresh.disabled=true;await forget(app.status==='denied');q('input',applyForm).focus();};
  actions.append(fresh);
 }
 const other=el('button','secondary-action','Use a different code');other.type='button';other.onclick=()=>{ticket.set('');paintApplication(null);q('input',codeForm).focus();};
 actions.append(other);
 applyCard.append(actions,status);
}
/** Checks the saved code. Returns true if Playtest unlocked. */
async function checkApplication(){
 const stamp=++appRevision,saved=ticket.get();
 if(!saved){paintApplication(null);return false;}
 try{
  const data=await accessApi('status',{code:saved});if(stamp!==appRevision||unlocked)return false;
  if(data.code&&data.code!==saved)ticket.set(data.code);
  if(data.application.status==='approved'&&data.games){stopPolling();lastApp=data.application;revision++;show(data);lockStatus.textContent=data.application.note?'Approved! Note from Rhett: '+data.application.note:'Approved! Welcome to Playtest.';return true;}
  paintApplication(data.application);return false;
 }catch(error){
  if(stamp!==appRevision||unlocked)return false;
  if(error.status===404){ticket.set('');paintApplication(null);applyMessage.textContent=error.message;}
  else if(error.data?.application)paintApplication(error.data.application,error.message);
  else if(!applyCard.hidden){const status=applyCard.querySelector('.playtest-app-status');if(status)status.textContent=error.message;applyCard.querySelectorAll('button').forEach(b=>{b.disabled=false;});if(applyCard.classList.contains('status-pending'))schedulePoll();}
  else{applyMessage.textContent=error.message;}
  return false;
 }
}
reasonField.oninput=()=>{counter.textContent=reasonField.value.length+' / 1000';};
applyForm.onsubmit=async event=>{
 event.preventDefault();const form=new FormData(applyForm);applyButton.disabled=true;applyMessage.textContent='Sending…';
 try{const data=await accessApi('apply',{name:form.get('name'),contact:form.get('contact'),reason:form.get('reason')});ticket.set(data.code);applyForm.reset();counter.textContent='0 / 1000';applyMessage.textContent='';paintApplication(data.application);}
 catch(error){applyMessage.textContent=error.message;}
 finally{applyButton.disabled=false;}
};
const codeField=q('input',codeForm),codeButton=q('button',codeForm),codeMessage=q('[role=status]',codeForm);
codeForm.onsubmit=async event=>{
 event.preventDefault();const typed=codeField.value.trim();if(!typed)return;
 codeButton.disabled=true;codeMessage.textContent='Checking code…';
 try{
  const data=await accessApi('status',{code:typed});appRevision++;
  ticket.set(data.code||typed);codeField.value='';codeMessage.textContent='';
  if(data.application.status==='approved'&&data.games){stopPolling();lastApp=data.application;revision++;show(data);lockStatus.textContent='Access code accepted. Welcome to Playtest.';}
  else paintApplication(data.application);
 }catch(error){
  if(error.data?.application){ticket.set(error.data.code||typed);codeField.value='';codeMessage.textContent='';paintApplication(error.data.application,error.message);}
  else codeMessage.textContent=error.message;
 }finally{codeButton.disabled=false;}
};
passForm.onsubmit=async event=>{
 event.preventDefault();const stamp=++revision;submit.disabled=field.disabled=true;message.textContent='Checking password…';
 try{const data=await api('unlock',{password:field.value});if(stamp===revision){field.value='';message.textContent='';show(data);}}
 catch(error){if(stamp===revision)message.textContent=error.message||'Could not unlock Playtest. Try again.';}
 finally{submit.disabled=field.disabled=false;if(!gate.hidden&&page.isConnected){field.select();field.focus();}}
};
lock.onclick=async()=>{
 const stamp=++revision;lock.disabled=true;
 try{await api('lock',{});if(stamp===revision){show(null);if(ticket.get()&&lastApp)paintApplication(lastApp);message.textContent='Playtest is locked.';field.focus();}}
 catch{if(stamp===revision)lockStatus.textContent='Could not lock Playtest. Try again.';}
 finally{lock.disabled=false;}
};
function openForm(game=null){
 if(!unlocked)return;editing=game?.id||null;q('#secret-dialog-title').textContent=game?'Edit personal link':'Add a personal link';q('#secret-name').value=game?.title||'';q('#secret-url').value=game?.url||'';q('#secret-description').value=game?.description||'';q('#secret-status').value=game?.status||'development';q('#secret-delete').hidden=!game;q('#secret-message').textContent='';dialog.showModal();
}
add.onclick=()=>openForm();q('#secret-close').onclick=()=>dialog.close();
q('#secret-form').onsubmit=event=>{
 event.preventDefault();if(!unlocked)return;
 try{const panel=normalizePanel({id:editing||crypto.randomUUID(),title:q('#secret-name').value,url:q('#secret-url').value,description:q('#secret-description').value,status:q('#secret-status').value});const next=editing?panels.map(g=>g.id===editing?panel:g):[...panels,panel];writePanels(localStorage,next);panels=next;render();dialog.close();}
 catch(error){q('#secret-message').textContent=error.message;}
};
q('#secret-delete').onclick=()=>{
 if(!unlocked)return;
 try{const next=panels.filter(g=>g.id!==editing);writePanels(localStorage,next);panels=next;render();dialog.close();}
 catch(error){q('#secret-message').textContent=error.message;}
};
window.arcadePlaytest={page,open};
// The owner's profile unlocks Playtest by itself once its owner key arrives.
addEventListener('arcade-admin-unlocked',()=>{if(page.isConnected&&!owner)open();});
dispatchEvent(new Event('arcade-playtest-ready'));
