// The Wiki: type anything from any game and see what it is and what it's for.
// The entries come from the games themselves (scripts/wiki) and load the first time the page opens.
import {prepare,search} from './wiki-model.js';
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const PAGE=30,TRY=['Breadwinner','Smiler','Rocket Coffee','Railgun','Vault Moth','Thin Air','King Puff'];
let loading=null,shown=0;
function load(){return loading??=fetch('wiki.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw new Error(r.status);return r.json();}).then(prepare).catch(error=>{loading=null;throw error;});}
function card(item,wiki,pick,chosen){
 const game=wiki.games[item.g],box=el('article','wiki-entry'),head=el('div','wiki-entry-head'),body=el('div','wiki-entry-body');
 const cover=el('img');cover.src=game.cover;cover.alt='';cover.loading='lazy';cover.decoding='async';
 const by=el('p','wiki-entry-by');by.append(el('span','wiki-kind',item.k));
 if(item.k!=='Game'){const from=el('button','details-link',game.title);from.type='button';from.setAttribute('aria-label','Show everything from '+game.title);from.addEventListener('click',()=>pick(item.g));by.append(from);}
 head.append(el('h2','',item.n),by);body.append(head,el('p','wiki-text',item.d));
 if(item.x)body.append(el('p','wiki-more',item.x));
 if(item.f?.length){const facts=el('ul','wiki-facts');facts.append(...item.f.map(f=>el('li','',f)));body.append(facts);}
 if(item.k==='Game'){const go=el('div','wiki-actions'),all=el('button','secondary-action','See everything in it');all.type='button';all.addEventListener('click',()=>pick(item.g));
  const play=el('a','details-link launch','Play ↗');play.href='?play='+encodeURIComponent(game.id);
  if(chosen!==item.g&&wiki.items.some(i=>i.g===item.g&&i.k!=='Game'))go.append(all);go.append(play);body.append(go);}
 box.append(cover,body);return box;
}
export function renderWiki({root}){
 const ticket=++shown,params=new URL(location.href).searchParams;
 const heading=el('header','hub-heading');heading.append(el('p','eyebrow','LOOK IT UP'),el('h1','','Wiki'),el('p','hub-description','Type anything from any game to see what it is and what it’s for.'));
 const tools=el('form','wiki-tools');tools.setAttribute('role','search');
 const input=el('input');Object.assign(input,{type:'search',placeholder:'Search items, enemies, levels and more',autocomplete:'off',spellcheck:false,maxLength:80,value:params.get('q')||''});input.setAttribute('aria-label','Search the Wiki');
 const filter=el('select');filter.setAttribute('aria-label','Game');filter.append(new Option('All games',''));filter.disabled=true;
 tools.append(input,filter);
 const status=el('p','wiki-status');status.setAttribute('role','status');const results=el('div','wiki-results');
 root.replaceChildren(heading,tools,status,results);root.classList.add('wiki-page');
 let wiki=null,limit=PAGE;const here=()=>ticket===shown&&input.isConnected;
 function address(){const url=new URL(location.href);if(url.searchParams.get('view')!=='wiki')return;for(const [k,v] of [['q',input.value.trim()],['game',filter.value]])if(v)url.searchParams.set(k,v);else url.searchParams.delete(k);if(url.href!==location.href)history.replaceState(history.state,'',url);}
 function pick(index){filter.value=wiki.games[index].id;input.value='';limit=PAGE;draw();scrollTo({top:0});input.focus({preventScroll:true});}
 function draw(){
  if(!wiki)return;address();const chosen=wiki.games.findIndex(g=>g.id===filter.value),text=input.value.trim(),{items,close}=search(wiki,text,chosen);
  if(!text&&chosen<0){status.textContent=wiki.items.length.toLocaleString()+' things from '+wiki.games.length+' games.';const tries=el('div','wiki-tries');tries.append(el('span','','Try'),...TRY.map(t=>{const b=el('button','wiki-try',t);b.type='button';b.addEventListener('click',()=>{input.value=t;limit=PAGE;draw();});return b;}));results.replaceChildren(tries);return;}
  const place=chosen<0?'':' in '+wiki.games[chosen].title;
  status.textContent=!items.length?'Nothing found for “'+text+'”'+place+'.':close?'Nothing is called “'+text+'”'+place+'. Did you mean one of these?':items.length.toLocaleString()+(items.length===1?' result':' results')+place+'.';
  results.replaceChildren(...items.slice(0,limit).map(i=>card(i,wiki,pick,chosen)));
  if(!items.length&&chosen>=0){const all=el('button','secondary-action','Search every game');all.type='button';all.addEventListener('click',()=>{filter.value='';draw();input.focus();});results.append(all);}
  if(items.length>limit){const more=el('button','secondary-action wiki-show-more','Show more');more.type='button';more.addEventListener('click',()=>{const next=limit;limit+=PAGE;draw();const heading=results.children[next]?.querySelector('h2');if(heading){heading.tabIndex=-1;heading.focus({preventScroll:true});}});results.append(more);}
 }
 function begin(){
  status.textContent='Opening the Wiki…';results.replaceChildren();
  load().then(data=>{if(!here())return;wiki=data;filter.append(...data.games.map(g=>new Option(g.title,g.id)).sort((a,b)=>a.text.localeCompare(b.text)));filter.value=params.get('game')||'';if(filter.selectedIndex<0)filter.value='';filter.disabled=false;draw();}).catch(()=>{if(!here())return;status.textContent='The Wiki didn’t load. Check your connection.';const again=el('button','secondary-action','Try again');again.type='button';again.addEventListener('click',begin);results.replaceChildren(again);});
 }
 let timer=0;input.addEventListener('input',()=>{clearTimeout(timer);timer=setTimeout(()=>{limit=PAGE;if(here())draw();},90);});
 filter.addEventListener('change',()=>{limit=PAGE;draw();});tools.addEventListener('submit',e=>{e.preventDefault();clearTimeout(timer);limit=PAGE;draw();});
 begin();if(matchMedia('(hover:hover) and (pointer:fine)').matches&&!document.querySelector('dialog[open],.tour-card'))input.focus({preventScroll:true});
}
