// The redesigned launcher's moving parts: the phone menu, the sliding nav marker, the
// home page's "Today in the arcade" tiles, Jump to (Ctrl K) and the motion layer.
// Nothing here changes saves, scores or rewards. It only reads them to show them.
import {account} from './account.js';
import {liveGems,hasWallet,loadGems,onGems} from './gems.js';
import {packsNow,GACHA_PACK} from './gacha-model.js';
import {nextRestock,dailyStock} from './rewards-model.js';
import {questRows,weeklyRows,nextQuestReset} from './quests-model.js';
import {publicUpdateFeed} from './arcade-model.js';

const q=(s,root=document)=>root.querySelector(s),qa=(s,root=document)=>[...root.querySelectorAll(s)];
const html=document.documentElement,library=q('#library');
const catalog=()=>window.arcadeCatalog?.()||[];
const plainClick=e=>e.button===0&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey&&!e.altKey;
const moving=()=>html.dataset.motion!=='reduced'&&html.dataset.profile!=='chromebook';
const narrow=matchMedia('(max-width:900px)');
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const onHome=()=>!library.hidden&&!['hub-mode','junkyard-mode','secret-mode'].some(c=>library.classList.contains(c));
function countdown(ms){const m=Math.max(0,Math.round(ms/60000)),h=Math.floor(m/60);return h?h+'h '+String(m%60).padStart(2,'0')+'m':m+'m';}
function ago(date){const d=Math.floor((Date.now()-Date.parse(date))/86400000);return d<=0?'today':d===1?'yesterday':d<7?d+' days ago':new Date(date).toLocaleDateString(undefined,{month:'short',day:'numeric'});}

// ---------- Phone drawer ----------
const sidebar=q('#sidebar'),toggles=qa('.nav-toggle,.tabbar-more');let drawerReturn=null;
function setDrawer(open){
 if(open===html.classList.contains('drawer-open'))return;
 html.classList.toggle('drawer-open',open);toggles.forEach(t=>t.setAttribute('aria-expanded',String(open)));
 if(open){drawerReturn=document.activeElement;requestAnimationFrame(()=>q('.sidebar nav .nav-active,.sidebar nav a',sidebar)?.focus({preventScroll:true}));}
 else if(drawerReturn&&narrow.matches){drawerReturn.focus?.({preventScroll:true});drawerReturn=null;}
}
window.arcadeDrawer=setDrawer;
toggles.forEach(t=>t.addEventListener('click',()=>setDrawer(!html.classList.contains('drawer-open'))));
q('.drawer-close')?.addEventListener('click',()=>setDrawer(false));
q('.drawer-scrim')?.addEventListener('click',()=>setDrawer(false));
sidebar.addEventListener('click',e=>{if(e.target.closest('nav a,nav button,.sidebar-bottom,.brand,#secret-entry'))setDrawer(false);});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&html.classList.contains('drawer-open')){setDrawer(false);}});
narrow.addEventListener?.('change',()=>{if(!narrow.matches)setDrawer(false);});

// ---------- Home: scroll to the top instead of jumping to the grid ----------
q('#library-nav').addEventListener('click',e=>{if(!plainClick(e))return;e.preventDefault();scrollTo({top:0,behavior:moving()&&!html.classList.contains('touring')?'smooth':'auto'});});
q('[data-tab-home]')?.addEventListener('click',e=>{if(!plainClick(e))return;e.preventDefault();q('#library-nav').click();});
q('.topbar-brand')?.addEventListener('click',e=>{if(!plainClick(e)||q('#player').hidden===false)return;e.preventDefault();q('#library-nav').click();});

// ---------- The tab bar's Home ----------
function syncTabs(){q('[data-tab-home]')?.classList.toggle('tab-active',q('#library-nav').classList.contains('nav-active')&&onHome());}
new MutationObserver(syncTabs).observe(sidebar,{subtree:true,attributes:true,attributeFilter:['class']});
new MutationObserver(syncTabs).observe(library,{attributes:true,attributeFilter:['class']});
syncTabs();

// ---------- Shrink the menu to icons (the button beside search, or the [ key) ----------
const RAIL_KEY='rhetts-arcade-rail-v1',railButton=q('.rail-toggle');
function paintRail(){
 const rail='rail' in html.dataset;
 railButton.setAttribute('aria-expanded',String(!rail));railButton.setAttribute('aria-label',rail?'Expand menu':'Shrink menu');railButton.title=(rail?'Expand menu':'Shrink menu')+' ( [ )';
 // With the names hidden, each icon needs a tooltip and an accessible name.
 for(const link of qa('.sidebar nav a,.sidebar nav button')){link.dataset.name??=[...link.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join('').trim();if(rail)link.title=link.dataset.name;else link.removeAttribute('title');}
}
function setRail(on){if(on)html.dataset.rail='';else delete html.dataset.rail;try{localStorage.setItem(RAIL_KEY,on?'1':'0');}catch{}paintRail();}
railButton.addEventListener('click',()=>setRail(!('rail' in html.dataset)));
document.addEventListener('keydown',e=>{if(e.key!=='['||e.ctrlKey||e.metaKey||e.altKey||narrow.matches||library.hidden||e.target.closest('input,textarea,select,[contenteditable=true]')||document.querySelector('dialog[open],.tour'))return;setRail(!('rail' in html.dataset));});
paintRail();

// ---------- One search box: it filters games on Home and Archives, and opens Jump to elsewhere ----------
const searchBox=q('#search'),searchesHere=()=>!library.classList.contains('hub-mode')&&!library.classList.contains('secret-mode');
function syncSearch(){
 const here=searchesHere();searchBox.placeholder=here?(library.classList.contains('junkyard-mode')?'Search Archives':'Search games'):'Search games and pages';
 if(!here&&searchBox.value){searchBox.value='';searchBox.dispatchEvent(new Event('input',{bubbles:true}));}
}
new MutationObserver(syncSearch).observe(library,{attributes:true,attributeFilter:['class']});syncSearch();
q('.search').addEventListener('pointerdown',e=>{if(!searchesHere()){e.preventDefault();openPalette();}});
searchBox.addEventListener('focus',()=>{if(!searchesHere()){searchBox.blur();openPalette();}});

// ---------- Top bar: a line and shadow once the page scrolls ----------
const topbar=q('.topbar');let scrolled=false;
addEventListener('scroll',()=>{const now=scrollY>6;if(now!==scrolled){scrolled=now;topbar.classList.toggle('scrolled',now);}},{passive:true});

// ---------- Player card: Tokens in the top bar and the home greeting ----------
const chip=q('.token-chip'),chipCount=q('[data-token-count]');let shownTokens=null;
function tween(node,from,to){
 if(!moving()||from===null||from===to){node.textContent=to.toLocaleString();return;}
 const start=performance.now(),span=Math.min(1200,300+Math.abs(to-from)*2);
 const step=now=>{const t=Math.min(1,(now-start)/span),e=1-Math.pow(1-t,3);node.textContent=Math.round(from+(to-from)*e).toLocaleString();if(t<1)requestAnimationFrame(step);};
 requestAnimationFrame(step);
}
function paintAccount(state=account.state){
 const p=state.profile;
 chip.hidden=!p;q('.gem-chip').hidden=!p;
 if(p){if(shownTokens!==null&&p.tokens!==shownTokens){chip.classList.remove('bump');void chip.offsetWidth;chip.classList.add('bump');}tween(chipCount,shownTokens,p.tokens);shownTokens=p.tokens;chip.setAttribute('aria-label',p.tokens.toLocaleString()+' Tokens. Open the Shop');}
 const hour=new Date().getHours(),part=hour<5?'Up late':hour<12?'Good morning':hour<18?'Good afternoon':'Good evening';
 q('#home-greeting').textContent=p?part+', '+p.username:part;
 paintToday();
}
account.subscribe(paintAccount);
// The profile can arrive before this file has loaded, so paint what's already known too.
queueMicrotask(()=>paintAccount());
onGems((g,ready)=>{if(ready&&onHome()&&Number.isFinite(g))setText('arcade',g.toLocaleString()+' Gems');});

// ---------- Today in the arcade ----------
let updates=null,todayTimer=0;
fetch('updates.json').then(r=>r.ok?r.json():[]).then(list=>{updates=Array.isArray(list)?list:[];paintToday();}).catch(()=>{updates=[];});
function setText(key,text){const node=q('[data-today="'+key+'"]');if(node&&node.textContent!==text)node.textContent=text;}
function paintToday(){
 const games=catalog();if(!games.length)return;
 const now=Date.now();
 q('#today-date').textContent=new Date().toLocaleDateString(undefined,{weekday:'long',month:'long',day:'numeric'});
 // Quests
 try{
  const rows=questRows(localStorage,games).rows,done=rows.filter(r=>r.done).length,week=weeklyRows(localStorage,games).rows,weekDone=week.filter(r=>r.done).length;
  const ring=q('[data-today-ring]');ring.style.setProperty('--p',rows.length?done/rows.length:0);ring.classList.toggle('done',rows.length>0&&done===rows.length);
  setText('quests',rows.length&&done===rows.length?'All done for today!':rows.length?done+' of '+rows.length+' done':'New goals daily');
  setText('quests-note',(week.length?'Weekly '+weekDone+' of '+week.length+', ':'')+'resets in '+countdown(nextQuestReset(now)-now));
 }catch{}
 // Shop
 try{
  const stock=dailyStock();
  setText('shop',stock.themes.length+' themes, '+stock.pfps.length+' pictures');
  setText('shop-note','New stock in '+countdown(nextRestock(now)-now));
 }catch{}
 // Token Arcade: the Gem count once it's loaded, and the Gacha packs on sale
 const p=account.state.profile;
 if(p&&onHome())loadGems();
 setText('arcade',p&&hasWallet()?liveGems().toLocaleString()+' Gems':'Pets, cards and prizes');
 setText('arcade-note','Gacha: '+packsNow(now).map(id=>GACHA_PACK[id].name).join(', '));
 // Latest update
 if(updates){const latest=publicUpdateFeed(updates,games)[0];if(latest){const game=games.find(g=>g.id===latest.gameId);setText('update',latest.title);setText('update-note',(game?game.title:'Launcher')+', '+ago(latest.date));}}
 // Rhett's Choice: next pick at midnight Central, same clock as the Shop.
 const next=q('#choice-next');if(next)next.textContent='Next pick in '+countdown(nextRestock(now)-now);
}
function tickToday(){clearTimeout(todayTimer);if(!document.hidden&&onHome())paintToday();todayTimer=setTimeout(tickToday,30000);}
addEventListener('arcade-library-ready',()=>{paintToday();tickToday();});
addEventListener('arcade-family-changed',paintToday);
addEventListener('arcade-themes-owned',paintToday);
addEventListener('storage',e=>{if(/quest/.test(e.key||''))paintToday();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden)paintToday();});

// ---------- Page entrances ----------
const main=q('.main-shell>main');let routeKey=null;
function viewKey(){const u=new URL(location.href),v=u.searchParams;if(v.has('play'))return 'play';return [v.get('view')==='prize-arcade'?'casino':v.get('view')||'',v.has('junkyard'),v.has('workshop')].join('|');}
function enterPage(){
 const key=viewKey();if(key===routeKey)return;routeKey=key;
 if(key==='play'||!moving())return;
 main.classList.remove('page-enter');void main.offsetWidth;main.classList.add('page-enter');
 clearTimeout(enterPage.timer);enterPage.timer=setTimeout(()=>main.classList.remove('page-enter'),300);
}
for(const name of ['pushState','replaceState']){const original=history[name];history[name]=function(...args){const result=original.apply(this,args);queueMicrotask(enterPage);return result;};}
addEventListener('popstate',()=>queueMicrotask(enterPage));
addEventListener('arcade-library-ready',()=>queueMicrotask(enterPage),{once:true});

// Rhett's Choice: a fresh entrance whenever the pick changes.
const heroImage=q('.feature-background'),hero=q('.featured');
new MutationObserver(()=>{if(!moving())return;hero.classList.remove('swapping');void hero.offsetWidth;hero.classList.add('swapping');clearTimeout(hero.swapTimer);hero.swapTimer=setTimeout(()=>hero.classList.remove('swapping'),400);}).observe(heroImage,{attributes:true,attributeFilter:['src']});

// Details for today's pick.
q('.feature-details').addEventListener('click',()=>{const id=new URL(q('.feature-actions .primary').href).searchParams.get('play');if(id)window.arcadeHub?.details(id);});

// Favorites: a little burst when a heart fills in.
document.addEventListener('click',e=>{
 const heart=e.target.closest('.favorite[data-favorite-id]');if(!heart||!moving())return;const id=heart.dataset.favoriteId;
 setTimeout(()=>{for(const node of qa('[data-favorite-id="'+CSS.escape(id)+'"][aria-pressed=true]')){node.classList.remove('burst');void node.offsetWidth;node.classList.add('burst');node.addEventListener('animationend',()=>node.classList.remove('burst'),{once:true});}},0);
});

// Game launch: the cover art grows into the player.
document.addEventListener('click',e=>{
 const link=e.target.closest('a.launch');if(!link||!plainClick(e)||!moving()||library.hidden)return;
 const host=link.closest('.game-card,.featured,.continue-game');if(!host)return;
 const image=host.matches('.featured')?q('.feature-background',host):host.matches('.continue-game')?q('img',host):q('.card-art img',host);
 if(!image?.currentSrc&&!image?.src)return;const r=image.getBoundingClientRect();if(!r.width||!r.height)return;
 const ghost=el('img','launch-zoom');ghost.src=image.currentSrc||image.src;ghost.alt='';
 Object.assign(ghost.style,{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px'});
 document.body.append(ghost);
 const grow=ghost.animate([{left:r.left+'px',top:r.top+'px',width:r.width+'px',height:r.height+'px',borderRadius:getComputedStyle(ghost).borderRadius},{left:'0px',top:'0px',width:innerWidth+'px',height:innerHeight+'px',borderRadius:'0px'}],{duration:320,easing:'cubic-bezier(.16,1,.3,1)',fill:'forwards'});
 grow.finished.then(()=>ghost.animate([{opacity:1,filter:'blur(0)'},{opacity:0,filter:'blur(12px)'}],{duration:220,delay:40,easing:'ease-out',fill:'forwards'}).finished).finally(()=>ghost.remove());
},true);

// ---------- Jump to (Ctrl K) ----------
let palette=null,paletteItems=[],paletteIndex=0,paletteReturn=null;
const ICON={
 play:'<path d="M8 5.5v13l10.5-6.5z"/>',
 bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-3 6-6s4-6 6-6h3m-3-3 3 3-3 3"/>',
 compass:'<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-1.9 4.5-4.5 1.9 1.9-4.5z"/>',
 rows:'<path d="M4 6h16M4 12h16M4 18h16"/>',
 save:'<path d="M5 4h11.5L20 7.5V20H5z"/><path d="M8 4v5h7.5V4M8 20v-6h9v6"/>',
 search:'<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/>'
};
const svg=path=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
// The games inside the Token Arcade have no menu links of their own.
function arcadeEntries(icon){
 const family=html.dataset.family==='on';
 return [['gacha','Gacha','Open packs and equip a pet','pets packs pull'],['cards','Trading Cards','Open packs, collect and trade with friends','packs binder trade'],['casino',family?'Prize Arcade':'Casino','Games of chance played with Tokens',family?'games prizes':'slots roulette horse race']].map(([id,title,note,words])=>({group:'Pages',title,note,icon,hint:'Go',words:title+' token arcade '+words,run:()=>{const a=el('a');a.href=id==='casino'&&family?'?view=prize-arcade':'?view='+id;a.dataset.hubNav=id;a.hidden=true;document.body.append(a);a.click();a.remove();}}));
}
function pageEntries(){
 const label=link=>link.textContent.replace(/\s+/g,' ').replace(/\bNEW\b/,'').replace(/\d+$/,'').trim();
 const notes={'Home':'Rhett’s Choice, recent games and the whole library','Favorites':'Games you’ve hearted','Archives':'Older games, still playable','Playtest':'Play games before they release','Quests':'Daily and weekly goals for XP and Tokens','Shop':'Themes and profile pictures, restocked daily','Token Arcade':'Gacha, Trading Cards and the Casino','Profile':'Username, picture, level and rewards','Your stats':'Playtime, records and achievements','Your saves':'Save password, sync and Save Wiper','Settings':'Theme, volume, motion, Low power and Family Mode','What’s New':'Every game and launcher update','News':'Announcements and sneak peeks','Trailers & Teasers':'Videos of games and what’s coming next','Request':'Send Rhett an idea or a bug report'};
 return qa('.sidebar nav a,.sidebar nav button').filter(link=>!link.hidden).map(link=>{const name=label(link);return {group:'Pages',title:name,note:notes[name]||'',icon:link.querySelector('svg')?.outerHTML||svg(ICON.bolt),hint:'Go',run:()=>{link.click();if(link.id==='favorites-nav'||link.classList.contains('sidebar-saves'))return;scrollTo({top:0});},words:name};}).flatMap(e=>e.title==='Token Arcade'?[e,...arcadeEntries(e.icon)]:[e]);
}
function actionEntries(query){
 const list=[
  {group:'Actions',title:'Surprise me',note:'Play a random game',icon:svg(ICON.shuffle),hint:'Run',run:()=>{q('#library-nav').click();setTimeout(()=>q('#random').click(),50);},words:'random surprise play'},
  {group:'Actions',title:'Take the tour',note:'A quick walk through every part of the arcade',icon:svg(ICON.compass),hint:'Start',run:()=>window.arcadeTour?.start(),words:'tour help guide walkthrough'},
  {group:'Actions',title:'Switch card size',note:'Roomy or compact game cards',icon:svg(ICON.rows),hint:'Run',run:()=>q('[data-compact]')?.click(),words:'compact cards view layout'}
 ];
 if(!q('#save-now').hidden)list.push({group:'Actions',title:'Save now',note:'Upload your progress to your save password',icon:svg(ICON.save),hint:'Run',run:()=>q('#save-now').click(),words:'save sync upload'});
 list.push({group:'Actions',title:'rail' in html.dataset?'Expand menu':'Shrink menu',note:'Make more room for games. Press [ any time',icon:svg(ICON.rows),hint:'Run',run:()=>setRail(!('rail' in html.dataset)),words:'sidebar menu collapse hide rail'});
 if(query)list.unshift({group:'Actions',title:'Search the library for “'+query+'”',note:'Filter your collection',icon:svg(ICON.search),hint:'Search',run:()=>{q('#library-nav').click();const input=q('#search');input.value=query;input.dispatchEvent(new Event('input',{bubbles:true}));setTimeout(()=>q('#collection').scrollIntoView({behavior:moving()?'smooth':'auto'}),60);},words:query,always:true});
 return list;
}
function gameEntries(){
 return catalog().map(game=>({group:'Games',title:game.title,note:(game.archived?'Archives · ':'')+game.genre+(game.mobileFriendly?' · Mobile Friendly':''),image:game.cover,hint:'Play',words:game.title+' '+game.genre+' '+(game.archived?'archives':''),run:()=>{
  if(game.external){window.open(game.url,'_blank','noopener');return;}
  const a=el('a','launch');a.href='?play='+encodeURIComponent(game.id);a.hidden=true;document.body.append(a);a.click();a.remove();
 },details:()=>window.arcadeHub?.details(game.id)}));
}
function rank(entry,words){
 if(entry.always)return 0;if(!words.length)return 1;const hay=(entry.title+' '+entry.words+' '+entry.note).toLowerCase(),title=entry.title.toLowerCase();
 let score=0;for(const w of words){const at=hay.indexOf(w);if(at<0)return -1;score+=title.startsWith(w)?3:title.includes(w)?2:1;}return score;
}
function buildPalette(){
 palette=el('dialog');palette.id='palette';palette.setAttribute('aria-label','Jump to');
 palette.innerHTML='<div class="palette-search">'+svg(ICON.search).replace('class="icon"','')+'<input type="text" role="combobox" aria-expanded="true" aria-controls="palette-list" aria-autocomplete="list" placeholder="Jump to a page, game or action…" spellcheck="false" autocomplete="off"><kbd>Esc</kbd></div><ul class="palette-list" id="palette-list" role="listbox" aria-label="Results"></ul><div class="palette-foot"><span><kbd>↑</kbd> <kbd>↓</kbd> to move</span><span><kbd>Enter</kbd> to open</span><span><kbd>Shift</kbd>+<kbd>Enter</kbd> for game details</span></div>';
 document.body.append(palette);
 const input=q('input',palette),list=q('.palette-list',palette);
 input.addEventListener('input',()=>renderPalette(input.value));
 input.addEventListener('keydown',e=>{
  if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();movePalette(e.key==='ArrowDown'?1:-1);}
  else if(e.key==='Home'&&!input.value){e.preventDefault();paletteIndex=0;movePalette(0);}
  else if(e.key==='Enter'){e.preventDefault();runPalette(paletteItems[paletteIndex],e.shiftKey);}
 });
 list.addEventListener('click',e=>{const row=e.target.closest('[data-index]');if(row)runPalette(paletteItems[Number(row.dataset.index)],e.shiftKey);});
 list.addEventListener('pointermove',e=>{const row=e.target.closest('[data-index]');if(row&&Number(row.dataset.index)!==paletteIndex){paletteIndex=Number(row.dataset.index);movePalette(0,false);}});
 palette.addEventListener('click',e=>{if(e.target===palette)palette.close();});
 palette.addEventListener('close',()=>{paletteReturn?.focus?.({preventScroll:true});paletteReturn=null;});
}
function renderPalette(text){
 const query=text.trim(),words=query.toLowerCase().split(/\s+/).filter(Boolean),list=q('.palette-list',palette);
 let entries=[...actionEntries(query),...pageEntries(),...gameEntries()].map(entry=>({entry,score:rank(entry,words)})).filter(x=>x.score>=0);
 if(words.length)entries.sort((a,b)=>b.score-a.score);
 const groups=['Actions','Pages','Games'],limit={Actions:words.length?6:4,Pages:words.length?8:20,Games:words.length?12:8};
 paletteItems=[];list.replaceChildren();
 for(const group of groups){
  const rows=entries.filter(x=>x.entry.group===group).slice(0,limit[group]);if(!rows.length)continue;
  const head=el('li','palette-group',group==='Games'&&!words.length?'Games':group);head.setAttribute('role','presentation');list.append(head);
  for(const {entry} of rows){
   const index=paletteItems.push(entry)-1,row=el('li','palette-item');row.id='palette-option-'+index;row.dataset.index=index;row.setAttribute('role','option');
   if(entry.image){const img=el('img');img.src=entry.image;img.alt='';img.loading='lazy';row.append(img);}else{const glyph=el('span','palette-glyph');glyph.innerHTML=entry.icon;row.append(glyph);}
   const copy=el('span','palette-copy');copy.append(el('strong','',entry.title));if(entry.note)copy.append(el('small','',entry.note));row.append(copy,el('span','palette-hint',entry.hint));list.append(row);
  }
 }
 if(!paletteItems.length)list.append(el('li','palette-empty','Nothing matches “'+query+'”.'));
 paletteIndex=0;movePalette(0);
}
function movePalette(delta,scroll=true){
 if(!paletteItems.length)return;paletteIndex=(paletteIndex+delta+paletteItems.length)%paletteItems.length;
 qa('.palette-item',palette).forEach(row=>row.setAttribute('aria-selected',String(Number(row.dataset.index)===paletteIndex)));
 const current=q('#palette-option-'+paletteIndex,palette);q('input',palette).setAttribute('aria-activedescendant',current?.id||'');
 if(scroll)current?.scrollIntoView({block:'nearest'});
}
function runPalette(entry,details){if(!entry)return;palette.close();paletteReturn=null;if(details&&entry.details)entry.details();else entry.run();}
function openPalette(){
 if(!q('#player').hidden)return;
 if(!palette)buildPalette();if(palette.open)return;
 setDrawer(false);paletteReturn=document.activeElement;const input=q('input',palette);input.value='';renderPalette('');palette.showModal();input.focus();
}
window.arcadePalette={open:openPalette};
q('.palette-open')?.addEventListener('click',openPalette);
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&!e.altKey&&e.key.toLowerCase()==='k'){if(document.querySelector('dialog[open]:not(#palette)')||document.querySelector('.tour'))return;e.preventDefault();if(palette?.open)palette.close();else openPalette();}});
if(/Mac|iPhone|iPad/.test(navigator.platform))qa('.palette-open kbd').forEach(k=>k.textContent='⌘K');
