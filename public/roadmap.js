// Roadmap tab: a timeline of what Rhett is making next. Each stop has a big emoji and a name (no dates).
// Stops hang off one line, alternating above and below it. The owner (novatic11's owner key or the
// Admin password) edits a draft kept on this browser and publishes it for everyone. Until the first
// publish, the tab is hidden from everyone but the owner.
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const DRAFT_KEY='rhetts-roadmap-draft-v1';
const LIMITS={items:40,title:60,note:90};
const readDraft=()=>{try{const d=JSON.parse(localStorage.getItem(DRAFT_KEY));return d&&Array.isArray(d.items)?d:null;}catch{return null;}};
const writeDraft=d=>{try{if(d)localStorage.setItem(DRAFT_KEY,JSON.stringify(d));else localStorage.removeItem(DRAFT_KEY);}catch{}};
const newId=()=>'stop-'+Math.random().toString(36).slice(2,10);
const clone=items=>items.map(i=>({...i}));
const same=(a,b)=>JSON.stringify(a||[])===JSON.stringify(b||[]);
const graphemes=typeof Intl!=='undefined'&&Intl.Segmenter?new Intl.Segmenter(undefined,{granularity:'grapheme'}):null;
/** The first character a person sees (so a pasted 👨‍👩‍👧 or 🏳️‍🌈 stays whole). */
function firstEmoji(text){text=String(text||'').trim();if(!text)return '';if(graphemes){for(const {segment} of graphemes.segment(text))return segment.slice(0,16);}return Array.from(text)[0];}

const EMOJI=[
 ['Games',['🎮','🕹️','👾','🎲','🏆','🎯','⚔️','🛡️','🏹','🧩','🃏','♟️','🎰','🏁','🚀','🛸','🤖','👻','🐉','🦆','🐶','🧟','🧙','🥷']],
 ['Updates',['✨','🆕','🛠️','🔧','⚙️','🧪','🔬','📦','🎁','🔥','⚡','💥','📈','🧱','🏗️','🎨','🖌️','🎵','🔊','📱','💾','🗺️','🔓','🐛']],
 ['Worlds',['🌍','🪐','🌙','☀️','⭐','🌌','🌋','🏝️','🏔️','🌲','🌊','❄️','🏰','🏙️','🌃','🏚️','🕳️','🚂','🚗','🏎️','✈️','⛵','🛰️','🌈']],
 ['Symbols',['💎','👑','🔮','🗝️','💡','📣','📰','🎬','🎟️','🎉','🎊','❤️','💜','💙','💚','🧡','⏳','🔜','✅','❓','❗','💯','🔒','🏅']]
];

let published=null,editor=false,editing=false,draft=null,loaded=false,loading=null;

// ---------- Sidebar link ----------
const navLinks=()=>document.querySelectorAll('[data-hub-nav=roadmap]');
function paintNav(){for(const a of navLinks())a.hidden=!(published||editor);}

// ---------- Page ----------
const page=make('section','roadmap-page'),head=make('header','hub-heading');
head.append(make('p','eyebrow','WHAT’S NEXT'),make('h1','','Roadmap'),make('p','hub-description','What Rhett is working on next, in order. Follow the line to see what’s coming.'));
const bar=make('div','roadmap-bar'),barText=make('p','roadmap-bar-text'),barTools=make('div','roadmap-bar-tools');barText.setAttribute('role','status');bar.append(barText,barTools);bar.hidden=true;
const scroller=make('div','roadmap-scroller'),track=make('ol','roadmap-track');track.setAttribute('aria-label','Roadmap, first to last');scroller.append(track);scroller.tabIndex=0;
const status=make('p','roadmap-status');status.setAttribute('role','status');
page.append(head,bar,scroller,status);
const button=(text,cls='secondary-action')=>{const b=make('button',cls,text);b.type='button';return b;};
const editButton=button('Edit roadmap','primary'),addButton=button('+ Add stop'),discardButton=button('Discard changes'),doneButton=button('Stop editing'),publishButton=button('Publish','primary');

function current(){return editing?draft.items:published?.items||[];}
function draftChanged(){return !!draft&&!same(draft.items,published?.items||[]);}
function saveDraft(){if(!draft)return;writeDraft(draftChanged()?draft:null);}

function paintBar(note){
 bar.hidden=!editor;if(!editor)return;
 barTools.replaceChildren(...(editing?[addButton,discardButton,doneButton,publishButton]:[editButton]));
 discardButton.hidden=!draftChanged();publishButton.disabled=!draft?.items.length||!draftChanged();
 addButton.disabled=(draft?.items.length||0)>=LIMITS.items;
 if(note!==undefined){barText.textContent=note;return;}
 if(!editing){barText.textContent=published?(readDraft()?'You have unpublished changes saved on this browser.':'Only you can edit this. Everyone sees what you publish.'):'Only you can see this tab until you publish your first roadmap.';return;}
 barText.textContent=!draft.items.length?'Add your first stop to get started.':draftChanged()?'Draft saved on this browser. Publish to show everyone.':'No changes since you last published.';
}

function connector(i,up){
 // A soft S-curve from the card to its dot on the line; the lean alternates so the line feels hand-drawn.
 const svg=document.createElementNS('http://www.w3.org/2000/svg','svg'),lean=[18,-16,12,-20][i%4],mid=95;
 svg.setAttribute('viewBox','0 0 190 56');svg.setAttribute('class','roadmap-link');svg.setAttribute('aria-hidden','true');svg.setAttribute('preserveAspectRatio','none');
 const path=document.createElementNS('http://www.w3.org/2000/svg','path');
 path.setAttribute('d',up?`M${mid+lean} 0 C${mid+lean} 30 ${mid} 24 ${mid} 56`:`M${mid} 0 C${mid} 32 ${mid+lean} 26 ${mid+lean} 56`);
 path.setAttribute('pathLength','1');svg.append(path);return svg;
}
function card(item,i){
 const box=make(editing?'button':'div','roadmap-card');if(editing){box.type='button';box.setAttribute('aria-label','Edit stop '+(i+1)+': '+item.title);box.onclick=()=>openEditor(i);}
 box.append(make('span','roadmap-num',String(i+1).padStart(2,'0')),make('span','roadmap-emoji',item.emoji),make('strong','roadmap-title',item.title));
 if(item.note)box.append(make('small','roadmap-note',item.note));
 if(editing)box.append(make('span','roadmap-edit-hint','Edit'));
 return box;
}
function stop(item,i,{add=false}={}){
 const up=i%2===0,li=make('li','roadmap-stop '+(up?'is-up':'is-down')+(add?' is-add':''));
 li.style.setProperty('--i',i);li.style.gridColumn=String(i+2);
 const node=make('span','roadmap-node');node.setAttribute('aria-hidden','true');
 let body;
 if(add){body=button('','roadmap-card roadmap-add');body.append(make('span','roadmap-emoji','+'),make('strong','roadmap-title','Add a stop'));body.onclick=()=>openEditor(-1);}
 else body=card(item,i);
 if(up)li.append(body,connector(i,true),node);else li.append(node,connector(i,false),body);
 return li;
}
function render(){
 const items=current(),addSlot=editing&&items.length<LIMITS.items;
 const count=items.length+(addSlot?1:0);
 track.style.setProperty('--stops',String(Math.max(count,1)));
 const line=make('li','roadmap-line');line.setAttribute('aria-hidden','true');
 const now=make('li','roadmap-cap is-start','NOW'),later=make('li','roadmap-cap is-end','LATER');now.setAttribute('aria-hidden','true');later.setAttribute('aria-hidden','true');
 later.style.gridColumn=String(count+2);
 track.replaceChildren(line,now,...items.map((item,i)=>stop(item,i)),...(addSlot?[stop(null,items.length,{add:true})]:[]),later);
 scroller.hidden=!count;
 track.classList.toggle('is-editing',editing);
 if(!loaded)status.textContent='Loading…';
 else if(!count)status.textContent=editor?'Nothing on the roadmap yet. Choose “Edit roadmap” to add your first stop.':'Nothing on the roadmap yet. Check back soon.';
 else status.textContent='';
 paintBar();
}

// ---------- Editing ----------
function startEditing(){
 const saved=readDraft();
 draft={items:saved?clone(saved.items):clone(published?.items||[])};
 editing=true;render();
 if(!draft.items.length)openEditor(-1);
}
editButton.onclick=startEditing;
doneButton.onclick=()=>{saveDraft();editing=false;render();};
addButton.onclick=()=>openEditor(-1);
discardButton.onclick=()=>{if(!confirm('Throw away your unpublished changes and go back to the published roadmap?'))return;draft={items:clone(published?.items||[])};writeDraft(null);render();};
publishButton.onclick=async()=>{
 if(!draft?.items.length)return;
 if(!published&&!confirm('Publish the Roadmap? The Roadmap tab will appear for everyone.'))return;
 publishButton.disabled=true;paintBar('Publishing…');
 try{
  const r=await fetch('/api/roadmap/publish',{method:'POST',credentials:'same-origin',cache:'no-store',headers:{'Content-Type':'application/json'},body:JSON.stringify({items:draft.items})});
  const d=await r.json().catch(()=>({}));
  if(!r.ok)throw Error(d.message||'Could not publish. Your draft is still here.');
  published=d.roadmap;writeDraft(null);draft=null;editing=false;render();paintNav();
  paintBar('Published! Everyone can see the Roadmap now.');
 }catch(e){paintBar(e.message);publishButton.disabled=false;}
};

// Stop editor dialog
const dialog=make('dialog','roadmap-dialog');dialog.setAttribute('aria-labelledby','roadmap-dialog-title');
const dHead=make('header','dialog-heading'),dCopy=make('div'),dTitle=make('h2','','Edit stop');dTitle.id='roadmap-dialog-title';
const close=make('button','dialog-close','×');close.type='button';close.setAttribute('aria-label','Close');close.onclick=()=>dialog.close();
dCopy.append(make('p','eyebrow','ROADMAP'),dTitle);dHead.append(dCopy,close);
const form=make('form','roadmap-form');
form.innerHTML=`<div class="roadmap-form-preview"><div class="roadmap-card is-preview"><span class="roadmap-emoji"></span><strong class="roadmap-title"></strong><small class="roadmap-note"></small></div><p>Preview</p></div>
<div class="roadmap-form-fields">
<label>Name<input name="title" required maxlength="${LIMITS.title}" placeholder="Square Off 3" autocomplete="off"></label>
<label><span>Short note <small>(optional)</small></span><input name="note" maxlength="${LIMITS.note}" placeholder="Co-op mode and a new boss" autocomplete="off"></label>
<div class="roadmap-emoji-field"><label for="roadmap-emoji-input">Emoji</label><div class="roadmap-emoji-row"><input id="roadmap-emoji-input" name="emoji" required maxlength="16" autocomplete="off" aria-describedby="roadmap-emoji-help"><small id="roadmap-emoji-help">Pick one below, or type or paste any emoji (Win + . opens the emoji keyboard).</small></div>
<div class="roadmap-emoji-tabs" role="tablist" aria-label="Emoji groups"></div><div class="roadmap-emoji-grid" role="tabpanel"></div></div>
</div>
<footer class="roadmap-form-actions"><div class="roadmap-form-move"><button type="button" class="secondary-action" data-move="-1">← Earlier</button><button type="button" class="secondary-action" data-move="1">Later →</button><button type="button" class="secondary-action roadmap-remove">Remove</button></div><div><button type="button" class="secondary-action" data-cancel>Cancel</button><button type="submit" class="primary">Save stop</button></div></footer>`;
dialog.append(dHead,form);
const f=form.elements,preview=form.querySelector('.roadmap-form-preview .roadmap-card'),tabs=form.querySelector('.roadmap-emoji-tabs'),grid=form.querySelector('.roadmap-emoji-grid');
let editIndex=-1,group=0;
function paintPreview(){
 preview.querySelector('.roadmap-emoji').textContent=firstEmoji(f.emoji.value)||'❔';
 preview.querySelector('.roadmap-title').textContent=f.title.value.trim()||'Name';
 const note=preview.querySelector('.roadmap-note');note.textContent=f.note.value.trim();note.hidden=!f.note.value.trim();
 for(const b of grid.children)b.setAttribute('aria-pressed',String(b.textContent===firstEmoji(f.emoji.value)));
}
function paintGrid(){
 tabs.replaceChildren(...EMOJI.map(([name],i)=>{const t=button(name,'');t.setAttribute('role','tab');t.setAttribute('aria-selected',String(i===group));t.onclick=()=>{group=i;paintGrid();};return t;}));
 grid.replaceChildren(...EMOJI[group][1].map(e=>{const b=button(e,'');b.setAttribute('aria-label','Use '+e);b.onclick=()=>{f.emoji.value=e;paintPreview();};return b;}));
 paintPreview();
}
f.title.oninput=f.note.oninput=paintPreview;
f.emoji.oninput=()=>{const e=firstEmoji(f.emoji.value);if(e&&e!==f.emoji.value)f.emoji.value=e;paintPreview();};
function openEditor(i){
 editIndex=i;const item=i>=0?draft.items[i]:{emoji:'🎮',title:'',note:''};
 dTitle.textContent=i>=0?'Stop '+(i+1):'New stop';
 f.title.value=item.title;f.note.value=item.note||'';f.emoji.value=item.emoji;
 form.querySelector('.roadmap-form-move').hidden=i<0;
 form.querySelector('[data-move="-1"]').disabled=i<=0;form.querySelector('[data-move="1"]').disabled=i>=draft.items.length-1;
 paintGrid();dialog.showModal();setTimeout(()=>f.title.focus(),0);
}
form.querySelector('[data-cancel]').onclick=()=>dialog.close();
form.onsubmit=e=>{
 e.preventDefault();
 const emoji=firstEmoji(f.emoji.value),title=f.title.value.trim().replace(/\s+/g,' '),note=f.note.value.trim().replace(/\s+/g,' ');
 if(!emoji){f.emoji.focus();return;}if(!title){f.title.focus();return;}
 const item={id:editIndex>=0?draft.items[editIndex].id:newId(),emoji,title,...(note?{note}:{})};
 if(editIndex>=0)draft.items[editIndex]=item;else draft.items.push(item);
 saveDraft();dialog.close();render();
 track.children[(editIndex>=0?editIndex:draft.items.length-1)+2]?.scrollIntoView({block:'nearest',inline:'center',behavior:document.documentElement.dataset.motion==='reduced'?'auto':'smooth'});
};
for(const b of form.querySelectorAll('[data-move]'))b.onclick=()=>{
 const to=editIndex+Number(b.dataset.move);if(to<0||to>=draft.items.length)return;
 const [item]=draft.items.splice(editIndex,1);draft.items.splice(to,0,item);saveDraft();dialog.close();render();
};
form.querySelector('.roadmap-remove').onclick=()=>{
 if(!confirm('Remove “'+draft.items[editIndex].title+'” from your draft?'))return;
 draft.items.splice(editIndex,1);saveDraft();dialog.close();render();
};
dialog.addEventListener('click',e=>{if(e.target!==dialog)return;const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();});
document.body.append(dialog);

// Drag the timeline sideways with a mouse, like a map.
let drag=null;
scroller.addEventListener('pointerdown',e=>{if(e.pointerType!=='mouse'||e.button!==0||e.target.closest('button'))return;drag={x:e.clientX,left:scroller.scrollLeft,moved:false};});
addEventListener('pointermove',e=>{if(!drag)return;const dx=e.clientX-drag.x;if(Math.abs(dx)>4){drag.moved=true;scroller.classList.add('is-dragging');}scroller.scrollLeft=drag.left-dx;});
addEventListener('pointerup',()=>{drag=null;scroller.classList.remove('is-dragging');});

// ---------- Loading ----------
async function load(){
 if(loading)return loading;
 loading=(async()=>{
  try{
   const r=await fetch('/api/roadmap/feed',{credentials:'same-origin',cache:'no-store'}),d=await r.json().catch(()=>({}));
   if(!r.ok)throw Error(d.message||'The Roadmap couldn’t load. Please try again.');
   published=d.roadmap||null;editor=!!d.editor;loaded=true;
   if(!editor&&editing){editing=false;if(dialog.open)dialog.close();}
   paintNav();if(page.isConnected)render();
  }catch(e){loaded=true;if(page.isConnected){render();status.textContent=e.message;}}
 })().finally(()=>{loading=null;});
 return loading;
}
window.arcadeRoadmap={page,open(){render();load();}};
addEventListener('arcade-admin-unlocked',()=>load());
addEventListener('arcade-admin-locked',()=>{editor=false;load();});
load();
dispatchEvent(new Event('arcade-roadmap-ready'));
