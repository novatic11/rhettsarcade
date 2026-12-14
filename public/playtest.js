import {normalizePanel,readPanels,writePanels} from './personal-games.js';
import {openReleaseScheduler} from './playtest-release-editor.js';

const q=(selector,root=document)=>root.querySelector(selector);
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text)n.textContent=text;return n;};
const page=el('section','playtest-page');
const heading=el('header','hub-heading');
heading.append(el('p','eyebrow','EARLY ACCESS'),el('h1','','Playtest'),el('p','hub-description','Try unfinished games before they reach the arcade.'));
// The gate: unlock with the password, or apply for access and wait for Rhett to approve it.
const gate=el('div','playtest-gate');
const passForm=el('form','playtest-gate-card playtest-pass');
passForm.innerHTML='<span class="playtest-gate-icon" aria-hidden="true">🔑</span><h2>Have the password?</h2><p>Enter the Playtest password to play and send feedback.</p><label>Playtest password<input type="password" name="password" required maxlength="128" autocomplete="current-password"></label><button class="primary" type="submit">Unlock Playtest</button><p role="status"></p>';
const applyForm=el('form','playtest-gate-card playtest-apply');
applyForm.innerHTML='<span class="playtest-gate-icon" aria-hidden="true">✉️</span><h2>Ask for access</h2><p>No password? Tell Rhett who you are and why you should playtest. If he approves, Playtest unlocks in this browser.</p><label>Name or username<input name="name" required maxlength="40" autocomplete="nickname"></label><label>How Rhett can reach you <small>(optional)</small><input name="contact" maxlength="100" placeholder="Discord, school email, or say “ask me in person”"></label><label>Why should you get access?<textarea name="reason" required minlength="20" maxlength="1000" rows="5" placeholder="Which games you play, what you’d test, bugs you’ve found…"></textarea><small class="playtest-count" aria-live="polite">0 / 1000</small></label><button class="primary" type="submit">Send application</button><p role="status"></p>';
const applyCard=el('section','playtest-gate-card playtest-application');applyCard.hidden=true;applyCard.setAttribute('aria-live','polite');
gate.append(passForm,applyForm,applyCard);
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
  body.append(el('div','card-meta',personal?'PERSONAL LINK':game.branch?'TEST BRANCH · '+(game.version||'NEXT'):'PLAYTEST'),el('h3','',game.title),el('p','card-description',game.description||'An unfinished game.'));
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
 catch(error){if(stamp===revision){show(null);message.textContent=error.status===401?'':error.message;if(error.status===401)checkApplication(stamp);}}
}
// ---------- Access applications ----------
async function accessApi(action,body){
 const response=await fetch('/api/playtest-access/'+action,{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 const data=await response.json().catch(()=>({}));if(!response.ok)throw Object.assign(new Error(data.message||'Something went wrong. Try again.'),{status:response.status,data});return data;
}
const STATUS={pending:['Waiting for Rhett','Your application is in. Rhett will read it soon. Come back to this page any time: Playtest unlocks here by itself once he approves it.'],denied:['Not this time','Rhett didn’t approve this application.'],revoked:['Access ended','Rhett turned off your Playtest access.'],approved:['Approved!','You’re in. Opening Playtest…']};
function paintApplication(app){
 applyForm.hidden=!!app;applyCard.hidden=!app;applyCard.replaceChildren();if(!app)return;
 const [title,text]=STATUS[app.status]||STATUS.pending;
 applyCard.className='playtest-gate-card playtest-application status-'+app.status;
 applyCard.append(el('span','playtest-app-badge',app.status.toUpperCase()),el('h2','',title),el('p','',text));
 if(app.note){const note=el('blockquote','playtest-app-note');note.append(el('strong','','Note from Rhett: '),document.createTextNode(app.note));applyCard.append(note);}
 if(app.createdAt)applyCard.append(el('p','playtest-app-meta','Sent as '+app.name+' · '+new Date(app.createdAt).toLocaleString(undefined,{month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})));
 const actions=el('div','playtest-app-actions'),status=el('p','playtest-app-status');status.setAttribute('role','status');
 if(app.status==='pending'){
  const again=el('button','secondary-action','Check again');again.type='button';again.onclick=async()=>{again.disabled=true;status.textContent='Checking…';await checkApplication(++revision);};
  const withdraw=el('button','secondary-action','Withdraw');withdraw.type='button';withdraw.onclick=async()=>{withdraw.disabled=true;try{await accessApi('withdraw',{ticket:ticket.get()});}catch{}ticket.set('');paintApplication(null);};
  actions.append(again,withdraw);
 }else if(app.status!=='approved'){
  const fresh=el('button','secondary-action','Apply again');fresh.type='button';fresh.onclick=async()=>{try{await accessApi('withdraw',{ticket:ticket.get()});}catch{}ticket.set('');paintApplication(null);q('input',applyForm).focus();};
  actions.append(fresh);
 }
 applyCard.append(actions,status);
}
async function checkApplication(stamp){
 const saved=ticket.get();if(!saved){paintApplication(null);return;}
 try{
  const data=await accessApi('status',{ticket:saved});if(stamp!==revision)return;
  paintApplication(data.application);
  if(data.application.status==='approved'&&data.games)show(data);
 }catch(error){
  if(stamp!==revision)return;
  if(error.status===404){ticket.set('');paintApplication(null);applyMessage.textContent=error.message;}
  else if(error.data?.application){paintApplication(error.data.application);applyCard.querySelector('.playtest-app-status').textContent=error.message;}
  else{paintApplication({status:'pending',name:'',note:''});applyCard.querySelector('.playtest-app-status').textContent=error.message;}
 }
}
reasonField.oninput=()=>{counter.textContent=reasonField.value.length+' / 1000';};
applyForm.onsubmit=async event=>{
 event.preventDefault();const form=new FormData(applyForm);applyButton.disabled=true;applyMessage.textContent='Sending…';
 try{const data=await accessApi('apply',{name:form.get('name'),contact:form.get('contact'),reason:form.get('reason')});ticket.set(data.ticket);applyForm.reset();counter.textContent='0 / 1000';applyMessage.textContent='';paintApplication(data.application);}
 catch(error){applyMessage.textContent=error.message;}
 finally{applyButton.disabled=false;}
};
passForm.onsubmit=async event=>{
 event.preventDefault();const stamp=++revision;submit.disabled=field.disabled=true;message.textContent='Checking password…';
 try{const data=await api('unlock',{password:field.value});if(stamp===revision){field.value='';message.textContent='';show(data);}}
 catch(error){if(stamp===revision)message.textContent=error.message||'Could not unlock Playtest. Try again.';}
 finally{submit.disabled=field.disabled=false;if(!gate.hidden&&page.isConnected){field.select();field.focus();}}
};
lock.onclick=async()=>{
 const stamp=++revision;lock.disabled=true;
 try{await api('lock',{});if(stamp===revision){show(null);message.textContent='Playtest is locked.';field.focus();}}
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
dispatchEvent(new Event('arcade-playtest-ready'));
