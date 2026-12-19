// The Community tab: browse, play, rate and talk about games other players made.
import {h,icon,btn,fill,toast,dialog,confirm,menu,ago,short} from './dom.js';
import {get,post,local} from './api.js';
import {artStore,copyLink,go} from './create.js';
import {loadFonts} from './engine/fonts.js';
import {TEMPLATES,TEMPLATE_IDS,TAGS} from './engine/kit.js';
import {cleanGame} from './engine/validate.js';
import {thumbEl} from './thumb.js';
import {mountGame} from './embed.js';
import {pfpSrc,levelInfo} from '../rewards-model.js';

const SORTS=[['trending','Trending','rocket'],['new','New','star'],['plays','Most played','play'],['top','Top rated','like'],['featured','Featured','trophy']],SHELVES=[['favorites','Favorites','heart'],['recent','Played lately','clock']];
let root=null,status={},playing=null,turn=0;
export function leave(){playing?.stop();playing=null;}
const face=(a,n,s=36)=>{const src=pfpSrc(a)||pfpSrc('default');return src?h('img.cm-face',{src,alt:'',width:s,height:s,loading:'lazy'}):h('i.cm-face',{style:{width:s+'px',height:s+'px'}},(n||'?')[0].toUpperCase());};
const liked=g=>g.likes+g.dislikes?Math.round(g.likes/(g.likes+g.dislikes)*100)+'%':'New';
const to=o=>e=>{if(e&&(e.ctrlKey||e.metaKey||e.shiftKey))return;e?.preventDefault();go({view:'community',...o});};
const href=o=>'?'+new URLSearchParams({view:'community',...o});
const tile=(g,cls='')=>h('a.cm-tile',{class:cls,href:href({game:g.id}),data:{kind:g.genre},onclick:to({game:g.id})},h('span.cm-pic',thumbEl(g.thumb,artStore(),loadFonts)),h('b',g.title),h('small',h('span',h('em',TEMPLATES[g.genre]?.name||'Game'),' by '+g.creator),h('span',icon('play',12),short(g.plays)),h('span',icon('like',12),liked(g))));
const ghost=n=>Array.from({length:n},()=>h('div.cm-tile.ghost',h('span.cm-pic'),h('b'),h('small')));
const signIn=what=>dialog({title:'Sign in first',body:h('p',what+' needs a save password and a username, so it stays yours.'),actions:[['Not now',false,'soft'],['Open my profile',true,'go']]}).then(v=>{if(v){history.pushState({},'','/?view=profile');window.arcadeHub.show('profile');}});
const member=what=>{if(status.signedIn&&status.name)return true;signIn(what);return false;};
const oops=(e,again)=>h('div.sx-empty',icon('warn',42),h('h2','That didn’t load'),h('p',e.message),h('button.st-btn',{onclick:again},'Try again'));

export async function render(el,s){
 leave();root=el;status=s;turn++;const q=new URL(location.href).searchParams;
 if(q.get('game'))return gamePage(q.get('game'));if(q.get('creator'))return creatorPage(q.get('creator'));return browse(q);
}
// ---------- Browse ----------
async function browse(q){
 const st={sort:SORTS.concat(SHELVES).some(x=>x[0]===q.get('sort'))?q.get('sort'):'trending',genre:TEMPLATE_IDS.includes(q.get('genre'))?q.get('genre'):'',tag:TAGS.includes(q.get('tag'))?q.get('tag'):'',q:(q.get('q')||'').slice(0,40)},mine=turn;let page=0,load=0,timer=0;
 const wall=h('div.cm-wall'),bill=h('section.cm-bill'),bar=h('nav.cm-sorts',{'aria-label':'Sort games'}),genres=h('div.cm-genres',{role:'group','aria-label':'Kind of game'}),foot=h('div.cm-foot'),find=h('input.st-input',{type:'search',value:st.q,maxLength:40,placeholder:'Find a game or a creator','aria-label':'Find a game or a creator',oninput:()=>{clearTimeout(timer);timer=setTimeout(()=>{st.q=find.value.trim();again();},350);}});
 const url=()=>{const u=new URL('/',location.origin);u.searchParams.set('view','community');for(const k of ['sort','genre','tag','q'])if(st[k]&&st[k]!=='trending')u.searchParams.set(k,st[k]);history.replaceState(history.state,'',u);};
 const again=()=>{page=0;url();paintBar();fetchPage(true);};
 const paintBar=()=>{fill(bar,SORTS.concat(status.signedIn?SHELVES:[]).map(([id,n,i])=>h('button',{'aria-current':String(st.sort===id),onclick:()=>{st.sort=id;again();}},icon(i,17),n)));fill(genres,h('button',{'aria-pressed':String(!st.genre),onclick:()=>{st.genre='';again();}},'Everything'),TEMPLATE_IDS.map(t=>h('button',{data:{kind:t},'aria-pressed':String(st.genre===t),onclick:()=>{st.genre=st.genre===t?'':t;again();}},TEMPLATES[t].name)),h('select.st-select',{'aria-label':'Tag',onchange:e=>{st.tag=e.target.value;again();}},h('option',{value:''},'Any tag'),TAGS.map(t=>h('option',{value:t,selected:st.tag===t},t))));};
 async function fetchPage(fresh){
  const n=++load,shelf=SHELVES.some(x=>x[0]===st.sort);if(fresh)fill(wall,ghost(8));fill(foot);genres.hidden=shelf;
  try{const r=shelf?await get(st.sort):await get('games',{sort:st.sort,genre:st.genre,tag:st.tag,q:st.q,page});if(n!==load||mine!==turn)return;
   let games=r.games;if(shelf&&st.q){const f=st.q.toLowerCase();games=games.filter(g=>(g.title+' '+g.creator).toLowerCase().includes(f));}
   if(fresh)wall.replaceChildren();wall.append(...games.map(g=>tile(g)));
   if(!wall.children.length)fill(wall,h('div.sx-empty',icon(shelf?'heart':'game',46),h('h2',shelf?(st.sort==='favorites'?'No favorites yet':'Nothing played yet'):st.q||st.genre||st.tag?'Nothing matches that':st.sort==='featured'?'No featured games right now':'No games yet'),h('p',shelf?'Games you '+(st.sort==='favorites'?'press the heart on':'play')+' are kept here.':st.q||st.genre||st.tag?'Try a different word or filter.':'Be the first to publish one.'),!shelf&&(st.q||st.genre||st.tag?h('button.st-btn.soft',{onclick:()=>{st.q=st.genre=st.tag='';find.value='';again();}},'Clear filters'):h('a.st-btn.go',{href:'?view=create',onclick:e=>{e.preventDefault();go({view:'create'});}},'Make a game'))));
   if(r.more)fill(foot,h('button.st-btn.soft',{onclick:e=>{e.currentTarget.disabled=true;page++;fetchPage();}},'Show more games'));
  }catch(e){if(n===load&&mine===turn){if(fresh)fill(wall,oops(e,()=>fetchPage(true)));else{page--;fill(foot,h('p',e.message),h('button.st-btn.soft',{onclick:()=>{page++;fetchPage();}},'Try again'));}}}
 }
 fill(root,h('header.cm-top',h('h1','Community'),h('label.cm-find',icon('search',19),find),h('a.st-btn.go',{href:'?view=create',onclick:e=>{e.preventDefault();go({view:'create'});}},icon('plus',18),'Make a game')),bill,bar,genres,wall,foot);bill.hidden=true;paintBar();fetchPage(true);
 if(!st.q&&!st.genre&&!st.tag&&st.sort==='trending')get('games',{sort:'featured'}).then(r=>{const g=r.games[0];if(!g||mine!==turn)return;bill.hidden=false;fill(bill,h('a.cm-big',{href:href({game:g.id}),onclick:to({game:g.id})},thumbEl(g.thumb,artStore(),loadFonts),h('span',h('small','Featured'),h('b',g.title),h('p',g.about.slice(0,140)),h('em','by '+g.creator))),r.games.length>1&&h('div.cm-side',r.games.slice(1,4).map(x=>h('a',{href:href({game:x.id}),onclick:to({game:x.id})},thumbEl(x.thumb,artStore(),loadFonts),h('span',h('b',x.title),h('small','by '+x.creator))))));}).catch(()=>{});
}
// ---------- Creator ----------
async function creatorPage(name){
 const mine=turn;fill(root,back(),h('div.cm-wall',ghost(4)));
 try{const r=await get('creator',{name});if(mine!==turn)return;const c=r.creator;fill(root,back(),h('header.cm-creator',face(c.avatar,c.name,104),h('div',h('h1',c.name),h('p','Level '+levelInfo(c.xp).level+', here since '+new Date(c.since).toLocaleDateString(undefined,{month:'long',year:'numeric'}))),h('dl',[['Games',c.games],['Plays',c.plays],['Likes',c.likes]].map(([n,v])=>h('div',h('dd',short(v)),h('dt',n))))),r.games.length?h('div.cm-wall',r.games.map(g=>tile(g))):h('div.sx-empty',icon('game',46),h('h2','No published games yet')));}
 catch(e){if(mine===turn)fill(root,back(),oops(e,()=>creatorPage(name)));}
}
const back=()=>h('a.cm-back',{href:'?view=community',onclick:e=>{e.preventDefault();history.length>1&&history.state?.studio?history.back():go({view:'community'});}},icon('back',18),'All games');

// ---------- One game ----------
async function gamePage(id){
 const mine=turn;fill(root,back(),h('div.gm-stage.ghost'));let g;
 try{g=(await get('game',{id})).game;}catch(e){if(mine===turn)fill(root,back(),oops(e,()=>gamePage(id)));return;}
 if(mine!==turn)return;
 const stage=h('div.gm-stage'),bar=h('div.gm-bar'),votes=h('div.gm-votes'),localKey='save:'+id;let muted=false,state='';
 const person=n=>h('a.gm-by',{href:href({creator:n}),onclick:to({creator:n})},n);
 const idle=()=>{state='';stage.classList.remove('on');fill(stage,thumbEl(g.thumb,artStore(),loadFonts,'gm-cover'),h('button.gm-play',{autofocus:true,onclick:()=>{if(matchMedia('(pointer:coarse) and (max-width:900px),(pointer:coarse) and (max-height:500px)').matches)full();start();}},icon('play',34),g.save?'Continue':'Play'));paintBar();};
 async function start(){
  leave();fill(stage,h('p.gm-wait','Loading the game…'));
  try{const r=await post('play',{game:id});if(mine!==turn)return;let save=r.save,m=null,pending=null,timer=0,sending=null,dead=false;const online=status.signedIn;if(!online||!save)save=await local.get(localKey)||save;
   // Progress goes to the cloud for members and stays in this browser for everyone else.
   const send=async()=>{clearTimeout(timer);timer=0;if(!pending||sending)return;const s=pending;pending=null;sending=post('save',{game:id,save:s}).then(()=>{playing?.say('Progress saved');g.save=Date.now();},e=>{if(!pending)pending=s;playing?.say(e.status===409||e.status===413?e.message:'Saved in this browser. Trying again soon');if(!dead)timer=setTimeout(send,20000);}).finally(()=>{sending=null;if(pending&&!timer&&!dead)timer=setTimeout(send,4000);});return sending;};
   const onSave=s=>{local.set(localKey,s);if(online){pending=s;if(!timer)timer=setTimeout(send,3000);}};
   const note=h('span.gm-note');const self={id,note,say:t=>{note.textContent=t;},hold:v=>m?.hold(v),mute:v=>m?.mute(v),flush:()=>m?.flush(),stop(){if(dead)return;m?.flush();dead=true;setTimeout(()=>{m?.destroy();clearTimeout(timer);dead=false;send().finally(()=>{dead=true;});},90);clearTimeout(count);removeEventListener('visibilitychange',hidden);}};
   const hidden=()=>{if(document.hidden){m?.flush();m?.hold(true);if(pending){clearTimeout(timer);timer=0;setTimeout(send,60);}}else m?.hold(false);};
   m=await mountGame(stage,cleanGame(r.def),{save,muted,on:{save:onSave,reset:()=>{pending=null;local.del(localKey);if(online)post('save-reset',{game:id}).catch(()=>{});g.save=0;},problem:()=>{self.say('This game ran into a problem.');}}});
   if(mine!==turn){m.destroy();return;}
   const count=setTimeout(()=>{post('played',{game:id,ticket:r.ticket}).then(c=>{if(c.counted){g.plays++;paintBar();}}).catch(()=>{});},9000);document.addEventListener('visibilitychange',hidden);playing=self;state='on';stage.classList.add('on');paintBar();m.frame.focus();
  }catch(e){if(mine===turn){fill(stage,h('div.sx-empty',icon('warn',42),h('h2','The game didn’t start'),h('p',e.message),h('button.st-btn',{onclick:start},'Try again')));}}
 }
 // Phones play sideways and full screen. Where the browser can't do that, the game fills the page instead.
 const full=()=>{const el=stage.parentElement;if(document.fullscreenElement)document.exitFullscreen();else if(el.classList.contains('wide')||!el.requestFullscreen)el.classList.toggle('wide');else el.requestFullscreen().then(()=>{stage.querySelector('iframe')?.focus();screen.orientation?.lock?.('landscape').catch(()=>{});},()=>el.classList.toggle('wide'));};
 const paintBar=()=>fill(bar,state&&[btn('ed-tool','undo','',()=>start(),{label:'Restart the game'}),btn('ed-tool',muted?'mute':'sound','',()=>{muted=!muted;playing?.mute(muted);paintBar();},{label:muted?'Turn sound on':'Mute'}),btn('ed-tool','full','',full,{label:'Fullscreen'}),playing?.note],h('span.gm-plays',icon('play',15),short(g.plays)+(g.plays===1?' play':' plays')));
 const paintVotes=()=>{const n=g.likes+g.dislikes;fill(votes,h('button',{'aria-pressed':String(g.vote===1),disabled:g.mine,title:g.mine?'You can’t rate your own game':'Like',onclick:()=>vote(1)},icon('like',20),short(g.likes)),h('i',{title:n?liked(g)+' liked it':'No ratings yet',style:{'--k':n?g.likes/n*100+'%':'50%'}}),h('button',{'aria-pressed':String(g.vote===-1),disabled:g.mine,title:g.mine?'You can’t rate your own game':'Dislike',onclick:()=>vote(-1)},icon('dislike',20),short(g.dislikes)),h('button.gm-heart',{'aria-pressed':String(g.favorite),onclick:favorite},icon('heart',20),g.favorite?'Favorite':'Add to favorites'));};
 const vote=async v=>{if(!member('Rating'))return;try{Object.assign(g,await post('rate',{game:id,vote:g.vote===v?0:v}));paintVotes();}catch(e){toast(e.message,'bad');}};
 const favorite=async()=>{if(!member('Keeping favorites'))return;try{Object.assign(g,await post('favorite',{game:id,on:!g.favorite}));paintVotes();}catch(e){toast(e.message,'bad');}};
 const remix=async()=>{if(!member('Remixing'))return;if(!await confirm(g.mine?'Copy this game?':'Remix this game?',g.mine?'You get a new project that starts from the published version.':'You get your own copy to change. '+g.creator+' is credited, and the original stays the same.','Make my copy','go'))return;try{const r=await post('remix',{game:id});location.href='/studio/editor.html?project='+r.id;}catch(e){toast(e.message,'bad');}};
 const report=async comment=>{if(!member('Reporting'))return;const opts=['Mean or hateful','Not okay for kids','Spam','Broken or misleading','Something else'];let why=opts[0];const extra=h('textarea.st-input',{rows:2,maxLength:150,placeholder:'Anything else we should know? (optional)','aria-label':'Details'});const ok=await dialog({title:comment?'Report this comment':'Report this game',body:h('div.st-form',h('div.st-chips',opts.map(o=>h('button',{'aria-checked':String(o===why),role:'radio',onclick:e=>{why=o;for(const b of e.currentTarget.parentElement.children)b.setAttribute('aria-checked',String(b===e.currentTarget));}},o))),extra),actions:[['Cancel',false,'soft'],['Send report',true,'bad']]});if(!ok)return;try{await post('report',{game:id,comment,reason:why+(extra.value.trim()?': '+extra.value.trim():'')});toast('Thanks. Rhett will take a look.','good');}catch(e){toast(e.message,'bad');}};
 const wipe=async()=>{if(!await confirm('Start over?','Your saved progress in this game is deleted.','Delete my progress'))return;try{leave();await local.del(localKey);if(status.signedIn)await post('save-reset',{game:id});g.save=0;idle();toast('Progress deleted.','good');}catch(e){toast(e.message,'bad');}};
 fill(root,back(),h('div.gm-cabinet',stage,bar),h('div.gm-main',h('article',h('h1',g.title),h('p.gm-who','by ',person(g.creator),' · '+(TEMPLATES[g.genre]?.name||'')+' · updated '+ago(g.updatedAt)),g.status&&h('p.gm-hidden',icon('hide',17),g.status==='removed'?'An administrator took this game down. ':'This game is not live. ',g.note||''),g.remixOf&&h('p.gm-remix',icon('remix',17),h('span','A remix of ',g.remixOf.id?h('a',{href:href({game:g.remixOf.id}),onclick:to({game:g.remixOf.id})},g.remixOf.title):g.remixOf.title,' by '+g.remixOf.creator)),h('p.gm-about',g.about),h('div.gm-tags',g.tags.map(t=>h('a',{href:href({tag:t}),onclick:to({tag:t})},t))),talk(id,g,report,()=>mine===turn)),h('aside',votes,h('div.gm-acts',h('button',{onclick:()=>share(g)},icon('share',19),'Share'),(g.remix||g.mine)&&h('button',{onclick:remix},icon('remix',19),g.mine?'Make a copy':'Remix it',g.remixes>0&&h('small',g.remixes+(g.remixes===1?' remix':' remixes'))),g.mine&&g.project&&h('a',{href:'/studio/editor.html?project='+g.project},icon('design',19),'Edit my game'),h('button',{onclick:wipe},icon('undo',19),'Delete my progress'),!g.mine&&h('button',{onclick:()=>report()},icon('flag',19),'Report')),h('p.gm-fine',status.signedIn?'Your progress is saved to your account.':'Your progress stays in this browser. Sign in to take it with you.'),h('p.gm-fine','Money in community games is only for that game. It is never arcade Tokens.'))));
 paintVotes();idle();document.title=g.title+' · Rhett’s Arcade';
}
async function share(g){const link=location.origin+'/?view=community&game='+g.id;if(navigator.share&&matchMedia('(pointer:coarse)').matches){try{await navigator.share({title:g.title,url:link});return;}catch(e){if(e.name==='AbortError')return;}}copyLink(g.id);}

// ---------- Comments ----------
function talk(id,g,report,alive){
 const list=h('div.tk-list'),foot=h('div.cm-foot'),title=h('h2'),head=()=>{title.textContent=g.comments?g.comments+(g.comments===1?' comment':' comments'):'Comments';};head();let last=0;
 const row=c=>{const e=h('article.tk',face(c.avatar,c.name,40),h('div',h('p.tk-who',h('a',{href:href({creator:c.name}),onclick:to({creator:c.name})},c.name),c.creator&&h('em','Creator'),h('small',ago(c.at))),h('p.tk-text',c.text)),btn('st-x','dots','',q=>menu(q.currentTarget,[c.mine?['trash','Delete',async()=>{if(!await confirm('Delete this comment?','','Delete'))return;try{await post('comment-delete',{id:c.id});e.remove();g.comments--;head();}catch(x){toast(x.message,'bad');}},'bad']:['flag','Report',()=>report(c.id)]]),{label:'More'}));return e;};
 const load=async()=>{fill(foot,h('small','Loading…'));try{const r=await get('comments',{game:id,before:last||undefined});if(!alive())return;for(const c of r.comments){list.append(row(c));last=c.at;}fill(foot,r.more?h('button.st-btn.soft.small',{onclick:load},'Older comments'):!list.children.length&&h('p','Nobody has said anything yet.'));}catch(e){fill(foot,h('p',e.message),h('button.link',{onclick:load},'Try again'));}};
 const t=h('textarea.st-input',{rows:2,maxLength:400,placeholder:status.name?'Say something nice or useful':'Sign in to comment','aria-label':'Write a comment',onkeydown:e=>e.stopPropagation()}),send=h('button.st-btn.small',{type:'submit'},'Post');
 const form=h('form.tk-form',{onsubmit:async e=>{e.preventDefault();if(!member('Commenting'))return;const v=t.value.trim();if(!v)return;send.disabled=true;try{const r=await post('comment',{game:id,text:v});t.value='';list.prepend(row(r.comment));g.comments++;head();if(list.children.length===1)foot.replaceChildren();}catch(x){toast(x.message,'bad',5000);}send.disabled=false;}},t,send);
 load();return h('section.tk-box',title,form,list,foot);
}
