// The Themes tab: every launcher theme in one place, built to stay quick with hundreds of them.
// Favorites and recently used themes are kept on this browser, like the theme choice itself.
import {account} from './account.js';
import {stockFor} from './rewards-model.js';
import {CATEGORIES} from './theme-tags.js';
import {pickThemes,painted} from './theme-gallery-model.js';

const FAVORITES_KEY='rhetts-arcade-theme-favorites-v1',RECENT_KEY='rhetts-arcade-theme-recent-v1',VIEW_KEY='rhetts-arcade-theme-view-v1',RECENT_MAX=12;
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const icon=path=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+path+'</svg>';
const HEART='<path d="M12 20s-7.500-4.600-7.500-10.200A4.300 4.300 0 0 1 12 7.200a4.300 4.300 0 0 1 7.500 2.600C19.500 15.400 12 20 12 20z"/>',LOCK='<rect x="5.500" y="10.500" width="13" height="9.500" rx="2"/><path d="M8.500 10.500V8a3.500 3.500 0 0 1 7 0v2.500"/>',CHECK='<path d="m5 12.500 4.500 4.500L19 7.500"/>',SHUFFLE='<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-3 6-6s4-6 6-6h3m-3-3 3 3-3 3"/>',BACK='<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',SEARCH='<circle cx="10.500" cy="10.500" r="6.500"/><path d="m16 16 5 5"/>';
const api=()=>window.arcadeThemes;
const read=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const write=(key,value)=>{try{localStorage.setItem(key,JSON.stringify(value));}catch{}};
const ids=key=>{const list=read(key,[]);return Array.isArray(list)?list.filter(id=>typeof id==='string'):[];};
export const favoriteThemes=()=>ids(FAVORITES_KEY);
export const recentThemes=()=>ids(RECENT_KEY);
function remember(id){write(RECENT_KEY,[id,...recentThemes().filter(x=>x!==id)].slice(0,RECENT_MAX));}
function toggleFavorite(id){const list=favoriteThemes(),on=!list.includes(id);write(FAVORITES_KEY,on?[id,...list]:list.filter(x=>x!==id));return on;}
/** Turns an owned theme on and remembers it, along with the one it replaced. */
export function applyTheme(id){const before=api().get();if(!api().set(id))return false;if(before!==id&&!recentThemes().includes(before))remember(before);remember(id);return true;}

const SHOWS=[['owned','My themes'],['favorites','Favorites'],['all','All themes']],SORTS=[['recent','Recently used'],['name','A to Z'],['new','Newest first'],['color','By color']];
const saved=read(VIEW_KEY,{})||{};
const state={show:SHOWS.some(([id])=>id===saved.show)?saved.show:'owned',category:'All',tone:'any',moving:false,sort:SORTS.some(([id])=>id===saved.sort)?saved.sort:'recent',small:saved.small===true,query:''};
const keep=()=>write(VIEW_KEY,{show:state.show,sort:state.sort,small:state.small});

// Older flat themes have no painting, so their thumbnail is a tiny launcher drawn with the theme's own styles.
const styles='IntersectionObserver'in window?new IntersectionObserver(list=>{for(const e of list)if(e.isIntersecting){styles.unobserve(e.target);api().ensure(e.target.dataset.theme);}},{rootMargin:'300px'}):null;
export function themeThumb(theme){
 if(painted(theme.id)){const img=el('img','tg-art');img.src='/theme-art/thumbs/'+theme.id+'.webp';img.alt='';img.width=480;img.height=300;img.loading='lazy';img.decoding='async';img.style.backgroundColor=theme.color;return img;}
 const box=el('span','theme-preview tg-art');box.dataset.theme=theme.id;box.setAttribute('aria-hidden','true');
 box.innerHTML='<span class="tp-side"><i></i><i></i><i></i><i></i></span><span class="tp-main"><span class="tp-bar"></span><span class="tp-body"><span class="tp-hero"><b></b><em></em></span><span class="tp-cards"><i></i><i></i><i></i></span></span></span>';
 if(styles)styles.observe(box);else api().ensure(theme.id);
 return box;
}

export function renderThemes({root}){
 root.replaceChildren();root.classList.add('themes-page');if(!api())return;
 const all=()=>api().list(),find=id=>all().find(t=>t.id===id);
 let onSale=new Set();
 const head=el('header','hub-heading');head.append(el('p','eyebrow','YOUR ARCADE, YOUR LOOK'),el('h1','','Themes'),el('p','hub-description','Pick one to put it on straight away. Themes you don’t own yet can be previewed here, and six different ones go on sale in the Shop every day.'));

 const now=el('section','tg-now');now.setAttribute('aria-label','Current theme');
 const bar=el('div','tg-bar'),search=el('label','tg-search'),input=el('input');
 search.innerHTML=icon(SEARCH);input.type='search';input.placeholder='Search themes';input.setAttribute('aria-label','Search themes');input.autocomplete='off';input.spellcheck=false;input.value=state.query;search.append(input);
 const shows=el('div','filters tg-shows');shows.setAttribute('role','group');shows.setAttribute('aria-label','Which themes to show');
 const chips=el('div','filters tg-chips');chips.setAttribute('role','group');chips.setAttribute('aria-label','Kind of theme');
 const options=el('div','browse-options tg-options');
 const tools=el('div','toolbar tg-tools'),count=el('p','tg-count');count.setAttribute('role','status');
 const grid=el('div','tg-grid');grid.setAttribute('role','group');grid.setAttribute('aria-label','Themes');
 const sentinel=el('div','tg-more');let list=[],drawn=0;
 const cards=new Map();

 function pill(text,on,run){const b=el('button',on?'selected':'',text);b.type='button';b.setAttribute('aria-pressed',String(on));b.addEventListener('click',run);return b;}
 function picker(label,choices,value,change){const box=el('label','',label+' '),select=el('select');for(const [id,text]of choices){const o=el('option','',text);o.value=id;o.selected=id===value;select.append(o);}select.addEventListener('change',()=>change(select.value));box.append(select);return box;}
 function wide(text,svg,run,cls='secondary-action'){const b=el('button',cls);b.type='button';b.innerHTML=svg?icon(svg):'';b.append(el('span','',text));b.addEventListener('click',run);return b;}

 function drawShows(){
  const themes=all(),fav=favoriteThemes(),n={owned:themes.filter(t=>t.unlocked).length,favorites:themes.filter(t=>fav.includes(t.id)).length,all:themes.length};
  const focused=[...shows.children].indexOf(document.activeElement);
  shows.replaceChildren(...SHOWS.map(([id,text])=>{const b=pill(text,state.show===id,()=>{state.show=id;keep();drawShows();draw();});b.append(el('span','tg-n',String(n[id])));return b;}));
  if(focused>=0)shows.children[focused].focus();
 }
 function drawChips(){
  const focused=[...chips.children].indexOf(document.activeElement);
  chips.replaceChildren(...['All',...CATEGORIES].map(name=>pill(name==='All'?'Everything':name,state.category===name,()=>{state.category=name;drawChips();draw();})));
  if(focused>=0)chips.children[focused].focus();
 }
 function drawOptions(){
  const size=pill(state.small?'Bigger':'Smaller',false,()=>{state.small=!state.small;keep();size.textContent=state.small?'Bigger':'Smaller';grid.classList.toggle('tg-small',state.small);});size.className='tg-size';size.removeAttribute('aria-pressed');size.title='Switch between bigger and smaller theme cards';
  const moving=el('label','tg-check'),box=el('input');box.type='checkbox';box.checked=state.moving;box.addEventListener('change',()=>{state.moving=box.checked;draw();});moving.append(box,document.createTextNode(' Moving scenes'));
  options.replaceChildren(moving,picker('Shade',[['any','Any'],['dark','Dark'],['light','Light']],state.tone,v=>{state.tone=v;draw();}),picker('Sort',SORTS,state.sort,v=>{state.sort=v;keep();draw();}),size);
 }
 function drawNow(){
  const preview=api().previewing(),theme=find(preview||api().get()),before=recentThemes().map(find).find(t=>t?.unlocked&&t.id!==api().get());
  const copy=el('div','tg-now-copy');copy.append(el('p','eyebrow',preview?'PREVIEWING':'ON NOW'),el('h2','',theme.name),el('p','',preview?(onSale.has(preview)?'It’s in the Shop today. ':'You don’t own this one yet. It’ll turn up in the Shop. ')+'The preview ends when you leave this page.':theme.note));
  const actions=el('div','tg-now-actions');
  if(preview){
   actions.append(wide('Stop preview','',()=>{api().endPreview();refresh();},onSale.has(preview)?'secondary-action':'primary'));
   if(onSale.has(preview)){const shop=el('a','primary','Buy it in the Shop');shop.href='?view=shop';shop.dataset.hubNav='shop';actions.prepend(shop);}
  }else{
   actions.append(wide('Surprise me',SHUFFLE,surprise));
   if(before){const b=wide('Back to '+before.name,BACK,()=>use(before));actions.append(b);}
  }
  const hadFocus=now.contains(document.activeElement);now.classList.toggle('tg-previewing',!!preview);now.replaceChildren(themeThumb(theme),copy,actions);if(hadFocus)actions.querySelector('button')?.focus({preventScroll:true});
 }
 function surprise(){
  // Picks from what's on screen when that's yours, otherwise from everything you own.
  const mine=list.filter(t=>t.unlocked&&t.id!==api().get()),pool=mine.length?mine:all().filter(t=>t.unlocked&&t.id!==api().get());
  if(pool.length)use(pool[Math.floor(Math.random()*pool.length)]);
 }
 function use(theme){
  if(theme.unlocked){if(!applyTheme(theme.id))say('This browser couldn’t save your theme.');}
  else if(api().previewing()===theme.id)api().endPreview();else api().preview(theme.id);
  refresh();
 }
 function say(text){const t=document.querySelector('#toast');if(t){t.textContent=text;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),3500);}}
 function mark(card,theme){
  const preview=api().previewing(),on=!preview&&api().get()===theme.id,trying=preview===theme.id,state=card.querySelector('.tg-state'),main=card.querySelector('.tg-use');
  card.classList.toggle('tg-on',on);card.classList.toggle('tg-trying',trying);main.setAttribute('aria-pressed',String(on||trying));
  state.innerHTML=on?icon(CHECK):theme.unlocked?'':icon(LOCK);state.append(on?'On':trying?'Previewing':theme.unlocked?'':onSale.has(theme.id)?'In the Shop today':'Preview');state.hidden=theme.unlocked&&!on;state.classList.toggle('tg-sale',!theme.unlocked&&onSale.has(theme.id));
 }
 function makeCard(theme){
  const card=el('article','tg-card'),main=el('button','tg-use'),copy=el('span','tg-copy'),heart=el('button','tg-heart'),paintHeart=on=>{heart.setAttribute('aria-pressed',String(on));heart.setAttribute('aria-label',(on?'Remove ':'Add ')+theme.name+(on?' from':' to')+' favorites');};
  main.type=heart.type='button';main.title=theme.note;copy.append(el('strong','',theme.name),el('small','',theme.note));main.append(themeThumb(theme),el('span','tg-state'),copy);
  main.addEventListener('click',()=>use(theme));
  heart.innerHTML=icon(HEART);paintHeart(favoriteThemes().includes(theme.id));heart.addEventListener('click',()=>{paintHeart(toggleFavorite(theme.id));drawShows();});
  card.append(main,heart);mark(card,theme);return card;
 }
 // Cards are added a screenful at a time as you scroll.
 function more(){
  const next=list.slice(drawn,drawn+48);if(!next.length)return;drawn+=next.length;
  for(const theme of next){const card=makeCard(theme);cards.set(theme.id,[card,theme]);grid.append(card);}
  sentinel.hidden=drawn>=list.length;
 }
 const watcher='IntersectionObserver'in window?new IntersectionObserver(e=>{if(!sentinel.isConnected){watcher.disconnect();return;}if(e.some(x=>x.isIntersecting)){more();watcher.unobserve(sentinel);if(!sentinel.hidden)watcher.observe(sentinel);}},{rootMargin:'900px'}):null;
 function draw(){
  list=pickThemes(all(),state,{favorites:favoriteThemes(),recent:recentThemes(),current:api().get()});drawn=0;cards.clear();grid.replaceChildren();grid.classList.toggle('tg-small',state.small);
  const narrowed=state.query||state.category!=='All'||state.tone!=='any'||state.moving;
  count.textContent=list.length+(list.length===1?' theme':' themes');
  if(!list.length){
   const empty=el('div','tg-empty');
   empty.append(el('p','',narrowed?'No themes match that.':'Tap the heart on a theme to keep it here.'));
   if(narrowed)empty.append(wide('Clear filters','',()=>{Object.assign(state,{query:'',category:'All',tone:'any',moving:false});input.value='';drawChips();drawOptions();draw();}));
   if(state.show!=='all')empty.append(wide('Look through all themes','',()=>{state.show='all';keep();drawShows();draw();}));
   grid.append(empty);sentinel.hidden=true;return;
  }
  sentinel.hidden=false;watcher?.unobserve(sentinel);if(watcher){more();if(!sentinel.hidden)watcher.observe(sentinel);}else while(drawn<list.length)more();
 }
 // Changing theme only restyles the cards, so your place in the list never moves.
 function refresh(){drawNow();for(const [card,theme]of cards.values())mark(card,theme);}
 function owned(){const profile=account.state.profile;onSale=new Set(stockFor(profile?.reroll).themes.map(id=>id.slice(6)));}

 let typing=0;input.addEventListener('input',()=>{clearTimeout(typing);typing=setTimeout(()=>{state.query=input.value.trim();draw();},90);});
 // Arrow keys move between cards the way they look on screen.
 grid.addEventListener('keydown',e=>{
  const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:'up',ArrowDown:'down',Home:'first',End:'last'}[e.key],at=e.target.closest('.tg-card');if(!step||!at||!e.target.classList.contains('tg-use'))return;
  const row=[...grid.children],i=row.indexOf(at),columns=row.filter(c=>c.offsetTop===row[0].offsetTop).length||1;
  const to=step==='first'?0:step==='last'?row.length-1:step==='up'?i-columns:step==='down'?i+columns:i+step;
  if(!row[to])return;e.preventDefault();row[to].querySelector('.tg-use').focus();
 });
 owned();drawNow();drawShows();drawChips();drawOptions();
 bar.append(search,shows);tools.append(chips,options);root.append(head,now,bar,tools,count,grid,sentinel);draw();
 api().ensure(api().get());
}
