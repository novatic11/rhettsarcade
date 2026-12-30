// Trading with friends: the offers on the Trading Cards page, and the window for making one.
// The server (lib/card-trades.mjs) owns every offer and moves the cards; this file only shows and asks.
import {avatarNode} from './account.js';
import {CARD,VARIANTS,VARIANT_KEYS,TIERS,cardValue,rarityScore,variantList} from './cards-model.js';

export const SIDE_MAX=12;
const SHOWN=90;
async function api(action,data,query=''){
 const response=await fetch('/api/saves/social/'+action+query,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:data?{'Content-Type':'application/json'}:{},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(20000)});
 const result=await response.json().catch(()=>({message:'Trading could not be reached. Try again soon.'}));
 if(!response.ok)throw Object.assign(Error(result.message||'Trading could not be reached.'),{status:response.status});
 return result;
}
/** Groups [uid,card,flags] rows into one entry per card and version, rarest first. */
export function groupCards(list){
 const map=new Map();
 for(const [uid,id,flags]of list){if(!CARD[id])continue;const key=id+':'+flags;let g=map.get(key);if(!g)map.set(key,g={key,card:CARD[id],flags,uids:[]});g.uids.push(uid);}
 return [...map.values()].sort((a,b)=>rarityScore(a.card.id,a.flags)-rarityScore(b.card.id,b.flags));
}
const worth=list=>list.reduce((a,c)=>a+cardValue(c[1],c[2]),0);
const plural=(count,word)=>count+' '+word+(count===1?'':'s');
function ago(at,now){const m=Math.max(0,Math.round((now-at)/60000));return m<1?'just now':m<60?m+'m ago':m<1440?Math.floor(m/60)+'h ago':Math.floor(m/1440)+'d ago';}
const OUTCOME={accepted:'Traded',declined:'Declined',cancelled:'Cancelled',countered:'Answered with a new offer',void:'No longer possible: a card moved on, or you’re not friends any more',expired:'Ran out after 7 days'};

/** kit: helpers from cards.js. binder() resolves to your cards; changed() reloads them after a trade. */
export function createTrading({el,btn,n,cardNode,gemAmount,notice,sound,binder,owned,wishes,changed}){
 const blank=()=>({status:'idle',data:null,error:'',confirm:null,busy:false});
 let T=blank(),body=null;
 const link=(text,view,cls)=>{const a=el('a',cls,text);a.href='?view='+view;a.dataset.hubNav=view;return a;};
 function take(data){T.data=data;T.status='ready';T.error='';draw();dispatchEvent(new CustomEvent('arcade-trades-read',{detail:data.open.filter(t=>!t.mine).map(t=>({id:t.id,with:t.with.username}))}));}
 async function refresh(){
  const mine=T;if(mine.status==='idle')mine.status='loading';
  try{const data=await api('trades');if(mine===T)take(data);}
  catch(e){if(mine===T&&!mine.data){mine.status='error';mine.error=e.message;draw();}}
 }
 function section(){
  const sec=el('section','tc-trading'),head=el('div','tc-shop-head'),title=el('div');sec.id='card-trades';
  title.append(el('h2','','Trade with friends'),el('p','tc-section-note','Offer your cards for theirs. Nothing moves until your friend accepts.'));
  head.append(title,btn('New trade','primary',()=>build()));body=el('div','tc-trade-body');sec.append(head,body);draw();if(T.status==='idle')refresh();
  return sec;
 }
 function draw(){
  if(!body)return;
  const focus=body.contains(document.activeElement)?document.activeElement.dataset.focus:null;
  body.replaceChildren(...content());
  if(focus)[...body.querySelectorAll('[data-focus]')].find(x=>x.dataset.focus===focus)?.focus({preventScroll:true});
 }
 function content(){
  if(T.status==='error')return [box(T.error,'',btn('Try again','secondary-action',()=>{T=blank();refresh();draw();}))];
  if(!T.data)return [el('p','tc-section-note','Loading your trades…')];
  const {open,closed,friends,now}=T.data,out=[];
  const incoming=open.filter(t=>!t.mine),sent=open.filter(t=>t.mine);
  if(!friends.length&&!open.length)out.push(box('Add a friend to start trading.','You can trade with anyone on your friends list.',link('Find friends','friends','secondary-action')));
  else if(!open.length)out.push(box('No offers right now.','Pick a friend, choose what you want, and send an offer.'));
  if(open.length){const list=el('div','tc-offers');for(const t of [...incoming,...sent])list.append(offer(t,now));out.push(list);}
  if(closed.length){
   const past=el('details','tc-trade-past'),list=el('ul');past.append(el('summary','','Past trades'));past.open=!!T.past;past.ontoggle=()=>{T.past=past.open;};
   for(const t of closed){const li=el('li'),copy=el('div');li.className='is-'+t.status;copy.append(el('strong','',(t.status==='accepted'?'Traded with ':t.mine?'Your offer to ':'Offer from ')+t.with.username),el('span','',(t.status==='accepted'?'You got '+names(t.get)+' for '+names(t.give):OUTCOME[t.status]||'Closed')+' · '+ago(t.closedAt||t.at,now)));li.append(avatarNode(t.with),copy);list.append(li);}
   past.append(list);out.push(past);
  }
  return out;
 }
 const names=list=>{const all=groupCards(list).map(g=>variantList(g.flags).map(k=>VARIANTS[k].name+' ').join('')+g.card.name+(g.uids.length>1?' ×'+g.uids.length:''));return all.length>3?all.slice(0,3).join(', ')+' and '+(all.length-3)+' more':all.join(', ');};
 function box(title,text,action){const b=el('div','tc-trade-empty'),copy=el('div');copy.append(el('strong','',title));if(text)copy.append(el('p','',text));b.append(copy);if(action)b.append(action);return b;}
 function side(label,list){
  const s=el('div','tc-side'),head=el('div','tc-side-head'),row=el('div','tc-side-cards');head.append(el('strong','',label),gemAmount(worth(list)));
  const have=owned();
  for(const g of groupCards(list))row.append(cardNode(g.card,g.flags,{count:g.uids.length,isNew:label==='You get'&&!have.has(g.card.id),lazy:true}));
  s.append(head,row);return s;
 }
 function offer(t,now){
  const a=el('article','tc-offer'+(t.mine?' is-sent':'')),head=el('header'),copy=el('div'),swap=el('div','tc-swap'),acts=el('div','tc-offer-actions'),arrow=el('span','tc-swap-arrow','⇄');
  copy.append(el('strong','',t.mine?'Waiting for '+t.with.username:t.with.username+' wants to trade'),el('span','',(t.mine?'Sent ':'')+ago(t.at,now)));head.append(avatarNode(t.with),copy);
  arrow.setAttribute('aria-hidden','true');swap.append(side('You get',t.get),arrow,side('You give',t.give));
  const button=(text,cls,key,action)=>{const b=btn(text,cls,action);b.dataset.focus=key+t.id;b.disabled=T.busy;return b;};
  const act=(action,done)=>async()=>{if(T.busy)return;const mine=T;T.busy=true;T.confirm=null;draw();try{const data=await api(action,{id:t.id});mine.busy=false;if(mine===T){take(data);done?.();}}catch(e){mine.busy=false;notice(e.message);if(mine===T)await refresh(),draw();}};
  if(t.mine)acts.append(button('Cancel offer','secondary-action','cancel:',act('trade-cancel',()=>notice('Offer cancelled.'))));
  else if(T.confirm===t.id){
   const ask=el('div','tc-confirm'),last=lastCopies(t.give);
   ask.append(el('span','','Give '+names(t.give)+' for '+names(t.get)+'?'+(last.length?' You won’t have '+(last.length>2?last.length+' of these cards':last.join(' or '))+' any more.':'')),
    button('Yes, trade','primary','yes:',act('trade-accept',()=>{sound('reveal','l');notice('Traded! '+names(t.get)+(t.get.length===1?' is':' are')+' in your binder.');changed();})),button('Not yet','details-link','accept:',()=>{T.confirm=null;draw();}));
   acts.append(ask);
  }else acts.append(button('Accept','primary','accept:',async()=>{await binder().catch(()=>{});T.confirm=t.id;sound('flip');draw();[...body.querySelectorAll('[data-focus]')].find(x=>x.dataset.focus==='yes:'+t.id)?.focus({preventScroll:true});}),
   button('Counter','secondary-action','counter:',()=>build({friend:t.with.username,give:t.give.map(c=>c[0]),want:t.get.map(c=>c[0]),counter:t.id})),button('Decline','details-link','decline:',act('trade-decline',()=>notice('Offer declined.'))));
  a.append(head,swap,acts);return a;
 }
 let mineNow=[];
 /** Names of cards in a list that would leave you with no copy at all. */
 function lastCopies(give){const gone=new Set(give.map(c=>c[0]));return [...new Set(give.map(c=>c[1]))].filter(id=>!mineNow.some(c=>c[1]===id&&!gone.has(c[0]))).map(id=>CARD[id].name);}

 // ---------- Making an offer ----------
 async function build({friend=null,give=[],want=[],counter=null}={}){
  const d=el('dialog','tc-odds tc-trade-dialog'),head=el('header','dialog-heading'),copy=el('div'),h=el('h2','',counter?'Counter-offer':'New trade'),x=btn('×','dialog-close',()=>d.close()),main=el('div','tc-trade-main');
  h.id='tc-trade-title';d.setAttribute('aria-labelledby',h.id);x.setAttribute('aria-label','Close');copy.append(el('p','eyebrow','TRADE WITH FRIENDS'),h);head.append(copy,x);d.append(head,main);
  document.body.append(d);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close();});d.showModal();
  const wait=text=>main.replaceChildren(el('p','tc-section-note',text)),problem=(e,again)=>main.replaceChildren(box(e.message,'',btn('Try again','secondary-action',again)));
  async function pick(){
   h.textContent='New trade';wait('Loading your friends…');
   try{const data=await api('trades');take(data);if(!d.isConnected)return;
    if(!data.friends.length){const a=link('Find friends','friends','primary');a.addEventListener('click',()=>d.close());main.replaceChildren(box('Add a friend to start trading.','You can trade with anyone on your friends list.',a));return;}
    const list=el('ul','tc-friend-list'),have=owned();
    for(const f of data.friends){const li=el('li'),b=btn('','tc-friend',()=>choose(f.username)),text=el('span'),wants=(f.wishes||[]).filter(id=>have.has(id)).length;text.append(el('strong','',f.username),el('small','',f.cards?plural(f.cards,'card'):'No cards yet'));if(wants)text.append(el('small','tc-friend-wants','★ Wants '+plural(wants,'card')+' you have'));b.append(avatarNode(f),text,el('span','tc-friend-go',f.cards?'›':''));b.disabled=!f.cards;li.append(b);list.append(li);}
    main.replaceChildren(el('p','tc-section-note','Who do you want to trade with?'),list);list.querySelector('button:not(:disabled)')?.focus();
   }catch(e){problem(e,pick);}
  }
  async function choose(username){
   h.textContent=(counter?'Counter-offer to ':'Trade with ')+username;wait('Opening both binders…');
   try{
    const [mine,theirs]=await Promise.all([binder(),api('trade-binder',null,'?username='+encodeURIComponent(username))]);if(!d.isConnected)return;
    mineNow=mine;
    if(!mine.length||!theirs.cards.length){main.replaceChildren(box(mine.length?theirs.username+' has no cards yet.':'You have no cards yet.',mine.length?'':'Open a pack first, then come back to trade.',counter?null:btn('Back','secondary-action',pick)));return;}
    table(theirs.username,mine,theirs.cards,new Set(theirs.wishes));
   }catch(e){problem(e,()=>choose(username));}
  }
  function table(username,mine,theirs,theirWishes){
   const foot=el('footer','tc-trade-foot'),status=el('p','tc-trade-status'),sums=el('div','tc-trade-sums'),send=btn(counter?'Send counter-offer':'Send offer','primary',submit);status.setAttribute('role','status');
   const have=new Set(mine.map(c=>c[1])),theirHave=new Set(theirs.map(c=>c[1]));
   const W=column('You want','Search '+username+'’s cards',theirs,want,wishes(),[['★ My wishlist',g=>wishes().has(g.card.id)],['Ones I’m missing',g=>!have.has(g.card.id)]]);
   const G=column('You give','Search your cards',mine,give,theirWishes,[['★ '+username+'’s wishlist',g=>theirWishes.has(g.card.id)],['My duplicates',g=>g.uids.length>1],[username+' is missing',g=>!theirHave.has(g.card.id)]]);
   const cols=el('div','tc-trade-cols');cols.append(W.node,G.node);
   const right=el('div','tc-trade-send');if(!friend)right.append(btn('Change friend','details-link',pick));right.append(send);foot.append(sums,status,right);main.replaceChildren(cols,foot);update();
   function update(){
    const a=W.picked(),b=G.picked();sums.replaceChildren(el('span','','You get'),gemAmount(worth(a)),el('span','','You give'),gemAmount(worth(b)));
    send.disabled=!a.length||!b.length;status.textContent=!a.length?'Pick a card you want.':!b.length?'Pick a card to give.':'';
   }
   function column(title,label,cards,start,wished,filters){
    const node=el('section','tc-trade-col'),top=el('div','tc-side-head'),count=el('span','tc-trade-count'),tray=el('div','tc-tray'),bar=el('div','tc-trade-bar'),search=el('input','tc-search'),grid=el('div','tc-trade-grid');
    const byUid=new Map(cards.map(c=>[c[0],c])),chosen=new Set(start.filter(u=>byUid.has(u))),groups=groupCards(cards).sort((a,b)=>wished.has(b.card.id)-wished.has(a.card.id)),on=new Set();let limit=SHOWN;
    top.append(el('h3','',title),count);search.type='search';search.placeholder=label;search.setAttribute('aria-label',label);search.oninput=()=>{limit=SHOWN;paint();};bar.append(search);
    filters.forEach(([text,test],i)=>{if(text[0]==='★'&&!groups.some(test))return;const b=btn(text,'tc-toggle',()=>{on.has(i)?on.delete(i):on.add(i);b.setAttribute('aria-pressed',String(on.has(i)));limit=SHOWN;paint();});b.setAttribute('aria-pressed','false');bar.append(b);});
    const picked=()=>[...chosen].map(u=>byUid.get(u));
    const left=g=>g.uids.filter(u=>!chosen.has(u));
    function add(g){const free=left(g);if(!free.length)return;if(chosen.size>=SIDE_MAX){status.textContent='Up to '+SIDE_MAX+' cards on each side.';return;}chosen.add(free[free.length-1]);sound('flip');refreshTray();mark(g);}
    function drop(g){const last=g.uids.filter(u=>chosen.has(u)).pop();if(!last)return;chosen.delete(last);sound('whoosh');refreshTray();mark(g);}
    const cells=new Map();
    function mark(g){const cell=cells.get(g.key);if(!cell)return;const free=left(g).length;cell.classList.toggle('is-used',!free);cell.disabled=!free;const c=cell.querySelector('.tc-count');if(c)c.textContent='×'+free;}
    function refreshTray(){
     count.textContent=chosen.size+' / '+SIDE_MAX;const list=groups.filter(g=>g.uids.some(u=>chosen.has(u)));
     tray.replaceChildren(...list.map(g=>{const c=cardNode(g.card,g.flags,{count:g.uids.filter(u=>chosen.has(u)).length,onClick:()=>drop(g)});c.setAttribute('aria-label','Take out '+c.getAttribute('aria-label'));c.title='Take out '+g.card.name;return c;}));
     if(!list.length)tray.append(el('p','','Tap cards below to add them.'));update();
    }
    function paint(){
     const q=search.value.trim().toLowerCase(),list=groups.filter(g=>(!q||(g.card.name+' '+g.card.sub+' '+TIERS[g.card.tier].name+' '+VARIANT_KEYS.filter(k=>g.flags&VARIANTS[k].bit).map(k=>VARIANTS[k].name).join(' ')).toLowerCase().includes(q))&&[...on].every(i=>filters[i][1](g)));
     cells.clear();grid.replaceChildren(...list.slice(0,limit).map(g=>{const c=cardNode(g.card,g.flags,{count:g.uids.length,wished:wished.has(g.card.id),lazy:true,onClick:()=>add(g)});c.title=g.card.name+' · '+TIERS[g.card.tier].name;c.setAttribute('aria-label','Add '+c.getAttribute('aria-label'));cells.set(g.key,c);mark(g);return c;}));
     if(list.length>limit)grid.append(btn('Show more ('+(list.length-limit)+')','secondary-action tc-trade-more',()=>{limit+=SHOWN;paint();}));
     if(!list.length)grid.append(el('p','tc-empty','No cards match.'));
    }
    node.append(top,tray,bar,grid);paint();queueMicrotask(refreshTray);
    count.textContent=chosen.size+' / '+SIDE_MAX;
    return {node,picked};
   }
   async function submit(){
    send.disabled=true;status.textContent='Sending…';
    try{const data=await api('trade-offer',{username,give:G.picked().map(c=>c[0]),want:W.picked().map(c=>c[0]),...(counter?{counter}:{})});sound('sell');take(data);d.close();notice('Offer sent to '+username+'.');}
    catch(e){status.textContent=e.message;send.disabled=false;}
   }
  }
  if(friend)choose(friend);else pick();
 }
 return {section,refresh,build,setMine(cards){mineNow=cards;},reset(){T=blank();body=null;}};
}
