// Trailers & Teasers tab. Shows only videos Rhett publishes from the Admin tab (uploaded clips or
// YouTube links); nothing here is generated. The Admin tab gets a publisher to add and remove them.
const make=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const ADMIN_KEY='rhetts-admin-key-v1';
const adminKey=()=>{try{return sessionStorage.getItem(ADMIN_KEY)||'';}catch{return '';}};
async function api(action,options={}){
 const r=await fetch('/api/trailers/'+action,{credentials:'same-origin',cache:'no-store',...options});
 const d=await r.json().catch(()=>({}));if(!r.ok)throw Error(d.message||'Could not load trailers. Please try again.');return d;
}
let games=[];
const gamesReady=fetch('games.json').then(r=>r.json()).then(d=>{games=(Array.isArray(d)?d:d.games||[]).map(g=>({id:g.id,title:g.title}));}).catch(()=>{});
const gameTitle=id=>games.find(g=>g.id===id)?.title||'';
const clock=s=>{s=Math.round(s||0);if(!s)return '';const m=Math.floor(s/60);return m+':'+String(s%60).padStart(2,'0');};
const day=t=>new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});

// ---------- The tab ----------
const page=make('section','trailers-page'),head=make('header','hub-heading');
head.append(make('p','eyebrow','WATCH'),make('h1','','Trailers & Teasers'),make('p','hub-description','Trailers for arcade games and teasers for what Rhett is making next.'));
const chips=make('div','trailer-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','Show');
let filter='',videos=[],current=null;
const chipButtons=[['','All'],['trailer','Trailers'],['teaser','Teasers']].map(([value,label])=>{const b=make('button','',label);b.type='button';b.dataset.value=value;b.onclick=()=>{filter=value;paint();};chips.append(b);return b;});
const stage=make('section','trailer-stage'),screen=make('div','trailer-screen'),info=make('div','trailer-info');stage.append(screen,info);stage.hidden=true;
const status=make('p','trailer-status'),grid=make('div','trailer-grid');status.setAttribute('role','status');
page.append(head,chips,stage,status,grid);

function player(video){
 screen.replaceChildren();
 if(video.youtube){
  const frame=make('iframe');frame.src='https://www.youtube-nocookie.com/embed/'+video.youtube+'?rel=0&modestbranding=1';frame.title=video.title;
  frame.allow='accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';frame.allowFullscreen=true;frame.referrerPolicy='strict-origin-when-cross-origin';frame.loading='lazy';
  screen.append(frame);
 }else{
  const v=make('video');v.controls=true;v.playsInline=true;v.preload='metadata';v.src=video.video;if(video.poster)v.poster=video.poster;v.setAttribute('aria-label',video.title);
  screen.append(v);
 }
}
function select(video,{play=false,scroll=false}={}){
 current=video;stage.hidden=!video;if(!video){screen.replaceChildren();return;}
 player(video);
 info.replaceChildren();
 const meta=make('p','trailer-meta');meta.append(make('span','trailer-kind kind-'+video.kind,video.kind==='trailer'?'TRAILER':'TEASER'),document.createTextNode(day(video.createdAt)+(video.duration?' · '+clock(video.duration):'')));
 info.append(meta,make('h2','',video.title));
 if(video.description)info.append(make('p','trailer-description',video.description));
 const title=gameTitle(video.gameId);
 if(title){const a=make('a','secondary-action trailer-play','Play '+title);a.href='?play='+encodeURIComponent(video.gameId);info.append(a);}
 for(const card of grid.children)card.classList?.toggle('is-current',card.dataset.id===video.id);
 const u=new URL(location.href);if(u.searchParams.get('view')==='trailers'&&u.searchParams.get('video')!==video.id){u.searchParams.set('video',video.id);history.replaceState(history.state,'',u);}
 if(scroll)stage.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'start'});
 if(play)screen.querySelector('video')?.play().catch(()=>{});
}
function paint(){
 for(const b of chipButtons)b.setAttribute('aria-pressed',String(b.dataset.value===filter));
 const shown=videos.filter(v=>!filter||v.kind===filter);
 grid.replaceChildren(...shown.map(video=>{
  const card=make('button','trailer-card');card.type='button';card.dataset.id=video.id;card.setAttribute('aria-label','Watch '+video.title);
  const art=make('span','trailer-thumb');
  if(video.poster){const img=make('img');img.src=video.poster;img.alt='';img.loading='lazy';art.append(img);}else art.classList.add('no-poster');
  art.append(make('span','trailer-playicon','▶'));if(video.duration)art.append(make('span','trailer-time',clock(video.duration)));
  const text=make('span','trailer-card-text');
  text.append(make('span','trailer-kind kind-'+video.kind,video.kind==='trailer'?'TRAILER':'TEASER'),make('strong','',video.title),make('small','',[gameTitle(video.gameId),day(video.createdAt)].filter(Boolean).join(' · ')));
  card.append(art,text);card.onclick=()=>select(video,{play:true,scroll:true});
  if(current?.id===video.id)card.classList.add('is-current');
  return card;
 }));
 if(!videos.length)status.textContent='No trailers or teasers yet. Check back soon.';
 else status.textContent=shown.length?'':filter==='trailer'?'No trailers yet.':'No teasers yet.';
 if(current&&!videos.some(v=>v.id===current.id))select(null);
}
let loading=false;
async function load(){
 if(loading)return;loading=true;status.textContent='Loading…';
 try{
  await gamesReady;const d=await api('feed');videos=d.videos;
  const wanted=new URL(location.href).searchParams.get('video');
  const pick=videos.find(v=>v.id===wanted)||(current&&videos.find(v=>v.id===current.id))||videos[0];
  paint();if(pick&&pick.id!==current?.id)select(pick);else if(!pick)select(null);
 }catch(e){status.textContent=e.message;}
 finally{loading=false;}
}
function leave(){screen.querySelector('video')?.pause();if(screen.querySelector('iframe')){screen.replaceChildren();current=null;}}
new MutationObserver(()=>{if(!page.isConnected)leave();}).observe(document.querySelector('#arcade-hub')||document.body,{childList:true});
window.arcadeTrailers={page,open(){load();}};
dispatchEvent(new Event('arcade-trailers-ready'));

// ---------- Admin tab publisher ----------
const adminBox=make('section','trailer-admin');adminBox.id='trailer-publishing';adminBox.setAttribute('aria-labelledby','trailer-admin-title');
const adminTitle=make('h2','','Trailers & Teasers');adminTitle.id='trailer-admin-title';
adminBox.append(make('p','eyebrow','Lights, camera'),adminTitle,make('p','login-log-note','Add videos to the Trailers & Teasers tab. Upload an MP4 or WebM of any size, or paste a YouTube link. Big videos are compressed automatically before they upload.'));
const form=make('form','teaser-composer trailer-form');
form.innerHTML=`<fieldset class="trailer-kind-pick"><legend>Type</legend><label><input type="radio" name="kind" value="trailer" checked> Trailer</label><label><input type="radio" name="kind" value="teaser"> Teaser</label></fieldset>
<label>Title<input name="title" required maxlength="100" placeholder="Rock Bottom 2.0 launch trailer"></label>
<label>Game <small>(optional)</small><select name="gameId"><option value="">Not tied to a game</option></select></label>
<label>Description <small>(optional)</small><textarea name="description" maxlength="2000" rows="3" placeholder="What’s in this video?"></textarea></label>
<fieldset class="trailer-kind-pick"><legend>Video</legend><label><input type="radio" name="source" value="file" checked> Upload a file</label><label><input type="radio" name="source" value="youtube"> YouTube link</label></fieldset>
<label class="trailer-file">Video file<input name="video" type="file" accept="video/mp4,video/webm"></label>
<label class="trailer-yt" hidden>YouTube link<input name="youtube" type="url" placeholder="https://youtu.be/…"></label>
<label>Cover image <small>(optional — uploads use a frame from the video)</small><input name="cover" type="file" accept="image/png,image/jpeg,image/webp"></label>
<div class="trailer-preview"></div>
<progress class="trailer-progress" max="1" value="0" hidden></progress>
<button type="submit" class="primary">Publish video</button><p class="teaser-status" role="status"></p>`;
const list=make('div','trailer-admin-list'),listStatus=make('p','login-log-status');listStatus.setAttribute('role','status');
adminBox.append(form,make('h3','trailer-admin-sub','Published'),listStatus,list);
const anchor=document.querySelector('#teaser-publishing')||document.querySelector('#request-inbox');
if(anchor)anchor.after(adminBox);else document.querySelector('#secret-games')?.append(adminBox);
const els=form.elements,msg=form.querySelector('[role=status]'),preview=form.querySelector('.trailer-preview'),progress=form.querySelector('progress'),submit=form.querySelector('[type=submit]');
gamesReady.then(()=>{for(const g of [...games].sort((a,b)=>a.title.localeCompare(b.title))){const o=make('option','',g.title);o.value=g.id;els.gameId.append(o);}});
let poster='',duration=0,customCover=false;
const sourceIs=()=>form.querySelector('[name=source]:checked').value;
for(const r of form.querySelectorAll('[name=source]'))r.onchange=()=>{const yt=sourceIs()==='youtube';form.querySelector('.trailer-file').hidden=yt;form.querySelector('.trailer-yt').hidden=!yt;};
function showPreview(src){preview.replaceChildren();if(src){const img=make('img');img.src=src;img.alt='Cover preview';preview.append(img);}}
function shrink(source,w,h){const c=document.createElement('canvas'),s=Math.min(1,1280/Math.max(w,h));c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));c.getContext('2d').drawImage(source,0,0,c.width,c.height);for(const q of [.82,.65,.5,.35]){const d=c.toDataURL('image/jpeg',q);if(d.length<390000)return d;}throw Error('That cover image is too detailed. Try another.');}
els.video.onchange=async()=>{
 const file=els.video.files[0];duration=0;if(!customCover){poster='';showPreview('');}
 if(!file)return;
 msg.textContent='Reading video…';
 const url=URL.createObjectURL(file),v=make('video');v.muted=true;v.playsInline=true;v.preload='auto';v.src=url;
 try{
  await new Promise((ok,no)=>{v.onloadedmetadata=ok;v.onerror=()=>no(Error('This browser can’t read that video. Use an MP4 (H.264) or WebM.'));});
  duration=v.duration||0;
  if(!customCover){v.currentTime=Math.min(1,duration/3||0);await new Promise(ok=>{v.onseeked=ok;setTimeout(ok,3000);});poster=shrink(v,v.videoWidth,v.videoHeight);showPreview(poster);}
  msg.textContent='Ready: '+file.name+' ('+(file.size/1048576).toFixed(1)+' MB'+(duration?', '+clock(duration):'')+').';
 }catch(e){msg.textContent=e.message;}finally{URL.revokeObjectURL(url);}
};
els.cover.onchange=async()=>{
 const file=els.cover.files[0];if(!file){customCover=false;return;}
 try{const b=await createImageBitmap(file);poster=shrink(b,b.width,b.height);b.close();customCover=true;showPreview(poster);}catch(e){msg.textContent=e.message||'Choose a JPG, PNG or WebP image.';els.cover.value='';}
};
form.onsubmit=e=>{
 e.preventDefault();
 const yt=sourceIs()==='youtube';
 if(yt&&!els.youtube.value.trim()){msg.textContent='Paste a YouTube link.';return;}
 if(!yt&&!els.video.files[0]){msg.textContent='Choose a video file.';return;}
 const fields={kind:form.querySelector('[name=kind]:checked').value};
 for(const k of ['title','gameId','description'])fields[k]=els[k].value;
 if(poster)fields.poster=poster;
 const file=yt?null:els.video.files[0];if(file)fields.duration=String(duration);
 submit.disabled=true;progress.hidden=yt;progress.value=0;msg.textContent=yt?'Publishing…':'Getting the video ready…';let note='';
 (yt?publishLink(fields,els.youtube.value.trim()):lighten(file).then(r=>{note=r.note;progress.value=0;return uploadFile(fields,r.file);})).then(()=>{
  form.reset();poster='';duration=0;customCover=false;showPreview('');form.querySelector('.trailer-file').hidden=false;form.querySelector('.trailer-yt').hidden=true;msg.textContent='Published! It’s now in the Trailers & Teasers tab.'+note;loadAdmin();if(page.isConnected)load();
 }).catch(err=>{msg.textContent=err.message||'Could not publish. Please try again.';}).finally(()=>{submit.disabled=false;progress.hidden=true;});
};
const asJson=data=>({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});
function publishLink(fields,link){const data=new FormData();for(const k in fields)data.set(k,fields[k]);data.set('youtube',link);return api('publish',{method:'POST',body:data});}
// Makes a heavy video smaller first. If this browser can't, the original is uploaded instead.
const mb=n=>(n/1048576).toFixed(1)+' MB';
async function lighten(file){
 try{
  const {compressVideo}=await import('./trailer-compress.js'),r=await compressVideo(file,p=>{progress.value=p;msg.textContent='Compressing… '+Math.min(99,Math.floor(p*100))+'%. Keep this tab open.';});
  return {file:r.file,note:r.why==='done'?' Compressed from '+mb(file.size)+' to '+mb(r.file.size)+'.':r.why==='unsupported'?' This browser couldn’t compress it, so the original was uploaded.':''};
 }catch(e){console.warn('Trailer compression failed',e);return {file,note:' It couldn’t be compressed, so the original was uploaded.'};}
}
// Sends one part. XMLHttpRequest gives upload progress; it doesn't go through the admin fetch wrapper, so add the header here.
function sendPart(id,index,blob,onprogress){return new Promise((ok,no)=>{
 const xhr=new XMLHttpRequest();xhr.open('POST','/api/trailers/chunk?id='+id+'&index='+index);xhr.setRequestHeader('X-Arcade-Admin',adminKey());xhr.setRequestHeader('Content-Type','application/octet-stream');xhr.responseType='json';
 xhr.upload.onprogress=ev=>onprogress(ev.loaded);
 xhr.onload=()=>{if(xhr.status>=200&&xhr.status<300){onprogress(blob.size);ok();}else no(Object.assign(Error(xhr.response?.message||'Could not publish. Please try again.'),{final:xhr.status<500&&xhr.status!==429}));};
 xhr.onerror=()=>no(Error('The upload was interrupted. Check your connection and try again.'));xhr.send(blob);
});}
// Videos go up a few small parts at a time, so there is no size limit and a dropped part is simply sent again.
async function uploadFile(fields,file){
 const {id,chunkSize,chunks}=await api('begin',asJson({...fields,size:file.size})),sent=new Map();
 const show=()=>{let n=0;for(const v of sent.values())n+=v;progress.value=n/file.size;msg.textContent='Uploading… '+Math.min(99,Math.floor(n/file.size*100))+'%';};
 const part=async index=>{const blob=file.slice(index*chunkSize,(index+1)*chunkSize);
  for(let tries=0;;tries++)try{return await sendPart(id,index,blob,n=>{sent.set(index,Math.min(n,blob.size));show();});}catch(err){if(err.final||tries>=4||stop)throw err;await new Promise(r=>setTimeout(r,700*2**tries));}};
 let next=1,stop=false;const worker=async()=>{while(next<chunks&&!stop)await part(next++);};
 try{
  await part(0); // checks that it is a video before the rest is sent
  await Promise.all([worker(),worker(),worker()]);
  msg.textContent='Saving…';await api('finish?id='+id,{method:'POST'});
 }catch(err){stop=true;api('remove',asJson({id})).catch(()=>{});throw err;}
}
async function loadAdmin(){
 if(!adminKey())return;listStatus.textContent='Loading…';
 try{
  await gamesReady;const d=await api('feed');
  list.replaceChildren(...d.videos.map(video=>{
   const row=make('article','trailer-admin-row'),thumb=make('span','trailer-thumb small');
   if(video.poster){const img=make('img');img.src=video.poster;img.alt='';img.loading='lazy';thumb.append(img);}
   const text=make('div');text.append(make('span','trailer-kind kind-'+video.kind,video.kind.toUpperCase()),make('strong','',video.title),make('small','',[gameTitle(video.gameId),video.youtube?'YouTube':((video.size/1048576).toFixed(1)+' MB'),day(video.createdAt)].filter(Boolean).join(' · ')));
   const remove=make('button','secondary-action','Remove');remove.type='button';
   remove.onclick=async()=>{if(!confirm('Remove “'+video.title+'” from Trailers & Teasers? This can’t be undone.'))return;remove.disabled=true;try{await api('remove',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({id:video.id})});loadAdmin();}catch(e){listStatus.textContent=e.message;remove.disabled=false;}};
   row.append(thumb,text,remove);return row;
  }));
  listStatus.textContent=d.videos.length?'':'Nothing published yet.';
 }catch(e){listStatus.textContent=e.message;}
}
addEventListener('arcade-admin-unlocked',loadAdmin);
addEventListener('arcade-admin-locked',()=>list.replaceChildren());
const secret=document.querySelector('#secret-games');
if(secret)new MutationObserver(()=>{if(!secret.hidden)loadAdmin();}).observe(secret,{attributes:true,attributeFilter:['hidden']});
if(secret&&!secret.hidden)loadAdmin();
