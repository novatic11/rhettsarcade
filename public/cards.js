// Trading Cards page: Gems, the Card Shop, pack opening and your collection.
import {account} from './account.js';
import {CARD,PACKS,PACK,TIERS,TIER_KEYS,VARIANTS,VARIANT_KEYS,GEM_CAP,MS_PER_GEM,PACK_SIZE,BINDER_MAX,gemsNow,gemsFullIn,packPrice,cardOdds,rarityScore,variantList,cardValue,tokenValue,cardNumber,packCards,GEMS_PER_TOKEN,GEM_BUNDLES} from './cards-model.js';
import {artSVG,silhouetteSVG} from './cards-art.js';
import {SETTINGS_KEY,readJSON} from './arcade-model.js';
import {createTrading} from './cards-trade.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(text,cls,action)=>{const b=el('button',cls,text);b.type='button';if(action)b.onclick=action;return b;};
const n=v=>Math.floor(v).toLocaleString();
const reduced=()=>document.documentElement.dataset.motion==='reduced';
const wait=ms=>new Promise(r=>setTimeout(r,reduced()?Math.min(ms,60):ms));
const notice=text=>window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:text}));
const SEEN_KEY='rhetts-arcade-cards-seen-v1',PREFS_KEY='rhetts-arcade-cards-view-v1';
const TIER_MARK={c:'●',u:'◆',r:'◆◆',e:'◆◆◆',l:'★',m:'★★',s:'✦'};
const TIER_RANK=t=>TIERS[t].rank;
function timeLeft(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+String(m).padStart(2,'0')+'m':m?m+'m '+String(s%60).padStart(2,'0')+'s':s+'s';}
const oneIn=p=>p>0?'1 in '+n(Math.max(1,Math.round(1/p))):'—';

let state={status:'idle',error:'',wallet:null,skew:0,cards:[],variant:'',root:null,timer:null,opening:false};
let prefs={q:'',pack:'all',tier:'all',variant:'all',sort:'rare',missing:false,dupes:false};
try{prefs={...prefs,...JSON.parse(localStorage.getItem(PREFS_KEY)||'{}'),q:''};}catch{}
const savePrefs=()=>{try{localStorage.setItem(PREFS_KEY,JSON.stringify({...prefs,q:''}));}catch{}};
let seen=new Set();try{seen=new Set(JSON.parse(localStorage.getItem(SEEN_KEY)||'[]'));}catch{}
const saveSeen=()=>{try{localStorage.setItem(SEEN_KEY,JSON.stringify([...seen].slice(-6000)));}catch{}};

// ---------- Sound (quiet, synthesized, follows the arcade master volume) ----------
let audio=null;
function sound(kind,tier='c'){
 try{
  const vol=(readJSON(localStorage,SETTINGS_KEY)?.volume??1)*.22;if(vol<=0.001)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,out=audio.createGain();out.gain.value=vol;out.connect(audio.destination);
  const tone=(f,at,len,type='sine',g=.6)=>{const o=audio.createOscillator(),e=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);e.gain.setValueAtTime(0,t+at);e.gain.linearRampToValueAtTime(g,t+at+.01);e.gain.exponentialRampToValueAtTime(.001,t+at+len);o.connect(e);e.connect(out);o.start(t+at);o.stop(t+at+len+.05);};
  if(kind==='tear'){const len=.35,buf=audio.createBuffer(1,audio.sampleRate*len,audio.sampleRate),d=buf.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**2;const s=audio.createBufferSource(),f=audio.createBiquadFilter();f.type='bandpass';f.frequency.value=2400;s.buffer=buf;s.connect(f);f.connect(out);s.start(t);}
  else if(kind==='flip')tone(880,0,.08,'triangle',.4);
  else if(kind==='whoosh')tone(320,0,.16,'sine',.25);
  else if(kind==='reveal'){const r=TIER_RANK(tier),notes=[523,659,784,1047,1319,1568,2093];for(let i=0;i<=Math.min(r+1,6);i++)tone(notes[i],i*.07,.35+r*.05,r>=4?'triangle':'sine',.45);if(r>=4)tone(130,0,.8,'sawtooth',.12);}
  else if(kind==='sell')tone(1200,0,.1,'square',.18),tone(1600,.06,.12,'square',.14);
 }catch{}
}

// ---------- Wallet ----------
const liveGems=()=>state.wallet?Math.floor(gemsNow(state.wallet.gems,state.wallet.at,Date.now()+state.skew)):0;
function setWallet(wallet,serverNow){if(!wallet)return;state.wallet=wallet;if(serverNow)state.skew=serverNow-Date.now();}
export function gemIcon(cls=''){const s=el('span','tc-gem-icon '+cls);s.setAttribute('aria-hidden','true');s.innerHTML='<svg viewBox="0 0 24 24"><path d="M6 3h12l4 6-10 12L2 9z" fill="#ff5bb0"/><path d="M2 9h20M6 3l3 6 3-6 3 6 3-6M9 9l3 12 3-12" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="1.2"/><path d="M6 3h12l4 6-10 12L2 9z" fill="none" stroke="#7a1450" stroke-width="1.4" stroke-linejoin="round"/></svg>';return s;}
function gemAmount(v,cls=''){const s=el('span','tc-gems '+cls);s.append(gemIcon(),el('b','',n(v)));return s;}

// ---------- Data ----------
let loading=null;
function load(force=false){
 if(loading)return loading;if(state.status==='ready'&&!force)return Promise.resolve();
 state.status='loading';state.error='';const who=state.who;
 return loading=(async()=>{
  try{const r=await account.cards();if(who!==state.who)return;setWallet(r.wallet,r.serverNow);state.cards=r.cards;trading.setMine(r.cards);state.status='ready';}
  catch(e){if(who!==state.who)return;state.status='error';state.error=e.message;}
 })().finally(()=>{loading=null;if(state.root?.isConnected&&!state.opening)render();});
}
/** Starts over when a different profile signs in. */
function sameProfile(){
 const who=account.state.status==='ready'&&account.state.profile?account.state.profile.username:null;
 if(who===state.who)return;state.who=who;state.status='idle';state.cards=[];state.wallet=null;trading.reset();
}
/** Your cards, straight from the server, for trading. */
async function binder(){sameProfile();if(!state.who)throw Error('Sign in and choose a username to trade.');const r=await account.cards();setWallet(r.wallet,r.serverNow);if(!state.opening){state.cards=r.cards;trading.setMine(r.cards);if(state.status!=='loading')state.status='ready';}return r.cards;}
/** Opens the trade window, on any page. */
export function startTrade(friend,options={}){sameProfile();return trading.build({friend,...options});}
// A friend answered an offer, or sent one.
addEventListener('arcade-trades-changed',e=>{
 if(state.root?.isConnected&&state.who)trading.refresh();else trading.reset();
 if(!e.detail?.binder)return;
 if(state.opening)state.stale=true;else if(state.root?.isConnected&&state.who)load(true);else state.status='idle';
});
function stacks(){
 const map=new Map();
 for(const [uid,id,flags,at]of state.cards){const key=id+':'+flags;let s=map.get(key);if(!s){s={key,card:CARD[id],flags,uids:[],at:0};map.set(key,s);}s.uids.push(uid);s.at=Math.max(s.at,at);}
 return [...map.values()].filter(s=>s.card);
}
const owned=()=>new Set(state.cards.map(c=>c[1]));

// ---------- Card element ----------
function hueFor(id){let h=0;for(const c of id)h=(h*31+c.charCodeAt(0))>>>0;return 120+h%160;}
/** One card. opts: {count, isNew, back, interactive, size, missing, onClick} */
export function cardNode(card,flags=0,opts={}){
 const v=variantList(flags),tier=TIERS[card.tier],pack=PACK[card.pack],full=v.includes('full');
 const box=el(opts.onClick?'button':'div','tc-card t-'+card.tier+v.map(k=>' v-'+k).join('')+(opts.missing?' tc-missing':'')+(opts.back?' tc-flippable':''));
 if(opts.onClick){box.type='button';box.onclick=opts.onClick;}
 box.style.setProperty('--tier',tier.color);box.style.setProperty('--p1',pack.color);box.style.setProperty('--p2',pack.color2);box.style.setProperty('--hue',hueFor(card.id)+'deg');
 const label=(opts.missing?'Not collected yet: ':'')+card.name+', '+tier.name+(v.length?', '+v.map(k=>VARIANTS[k].name).join(', '):'')+', '+pack.name+(opts.count>1?', '+opts.count+' copies':'');
 box.setAttribute('aria-label',label);
 const inner=el('div','tc-inner'),face=el('div','tc-face'),art=el('div','tc-art');
 if(opts.missing)art.innerHTML=silhouetteSVG(card);
 else if(opts.lazy){art.dataset.lazy='1';lazy(art,()=>{art.innerHTML=artSVG(card,{tall:full});});}
 else art.innerHTML=artSVG(card,{tall:full});
 const top=el('div','tc-top'),name=el('span','tc-name',opts.missing?'???':card.name),pip=el('span','tc-pip',TIER_MARK[card.tier]);pip.title=tier.name;
 top.append(name,pip);
 const sub=el('div','tc-sub',opts.missing?pack.name:card.sub);
 const text=el('p','tc-text',opts.missing?'Keep opening '+pack.name.replace(/ Pack$/,'')+' packs to find this card.':card.text);
 const foot=el('div','tc-foot');foot.append(el('span','tc-num','#'+String(cardNumber(card)).padStart(3,'0')+'/'+String(packCards(card.pack).length).padStart(3,'0')),el('span','tc-vars',v.map(k=>VARIANTS[k].name).join(' · ')),el('span','tc-tier',tier.name));
 face.append(art,top,sub,text,foot,el('i','tc-foil'),el('i','tc-glare'));
 if(v.includes('shiny')){const sp=el('i','tc-sparkles');for(let i=0;i<7;i++){const s=el('b');s.style.cssText=`--x:${8+((i*37)%84)}%;--y:${10+((i*53)%78)}%;--d:${(i*.37)%2.2}s`;sp.append(s);}face.append(sp);}
 inner.append(face);
 if(opts.back){const back=el('div','tc-back');back.append(el('span','tc-back-logo','RHETT’S ARCADE'),el('span','tc-back-mark','✦'),el('span','tc-back-sub','TRADING CARDS'));inner.append(back);}
 box.append(inner);
 if(opts.count>1)box.append(el('span','tc-count','×'+opts.count));
 if(opts.isNew)box.append(el('span','tc-new','NEW'));
 if(!opts.missing)tilt(box);
 return box;
}
// Cards lean toward the pointer, and holo foil follows it.
function tilt(card){
 let raf=0,ev=null;
 const apply=()=>{raf=0;if(!ev)return;const r=card.getBoundingClientRect(),x=(ev.clientX-r.left)/r.width,y=(ev.clientY-r.top)/r.height;
  card.style.setProperty('--mx',(x*100).toFixed(1)+'%');card.style.setProperty('--my',(y*100).toFixed(1)+'%');
  card.style.setProperty('--rx',((.5-y)*16).toFixed(2)+'deg');card.style.setProperty('--ry',((x-.5)*20).toFixed(2)+'deg');
  card.style.setProperty('--pos',(50+(x-.5)*60).toFixed(1)+'% '+(50+(y-.5)*60).toFixed(1)+'%');card.style.setProperty('--hyp',Math.min(1,Math.hypot(x-.5,y-.5)*1.6).toFixed(3));};
 card.addEventListener('pointermove',e=>{if(reduced()||e.pointerType==='touch'&&!card.closest('.tc-viewer,.tc-stage'))return;ev=e;card.classList.add('tc-hover');if(!raf)raf=requestAnimationFrame(apply);});
 card.addEventListener('pointerleave',()=>{ev=null;card.classList.remove('tc-hover');for(const p of ['--rx','--ry','--mx','--my','--pos','--hyp'])card.style.removeProperty(p);});
}
let io=null;const lazyJobs=new WeakMap();
function lazy(node,job){
 io??=new IntersectionObserver(entries=>{for(const e of entries)if(e.isIntersecting){io.unobserve(e.target);const j=lazyJobs.get(e.target);lazyJobs.delete(e.target);j?.();}},{rootMargin:'300px'});
 lazyJobs.set(node,job);io.observe(node);
}

// ---------- Page ----------
export function cardsAccountChanged(){if(state.root?.isConnected)render();}
export function renderCards({root}){state.root=root;render();}
function render(){
 const root=state.root;clearInterval(state.timer);root.replaceChildren();root.classList.add('cards-page');
 sameProfile();
 const s=account.state,ready=s.status==='ready'&&s.profile;
 if(!ready){state.status='idle';state.cards=[];state.wallet=null;}
 else if(state.status==='idle')load();
 const head=el('header','tc-heading'),copy=el('div');
 copy.append(el('p','eyebrow','COLLECT THEM ALL'),el('h1','','Trading Cards'),el('p','hub-description','Spend Gems on packs of six cards from the games in the arcade. Every card has its own pull rate, and any card can turn up Holo, Full Art, Shiny or Gold.'));
 head.append(copy,ready?walletArea():el('span'));root.append(head);
 if(!ready){root.append(gate(s));root.append(shop(false));return;}
 if(state.status==='error'){const box=el('div','tc-gate');box.append(el('strong','',state.error||'Cards could not be loaded.'),btn('Try again','primary',()=>{state.status='idle';render();}));root.append(box);return;}
 root.append(shop(true));
 if(state.status!=='ready'){root.append(el('p','tc-loading','Opening your binder…'));return;}
 root.append(trading.section(),collection());
 tickWallet();state.timer=setInterval(tickWallet,1000);
}
function gate(s){
 const box=el('div','tc-gate'),fan=el('div','tc-fan');fan.setAttribute('aria-hidden','true');
 [['so2-vortrox',1],['bfs-smiler',0],['dvd-count-barkula',2],['rb-helios',8],['ucr-the-iron-warden',0]].forEach(([id,f],i)=>{const c=CARD[id];if(!c)return;const node=cardNode(c,f);node.style.setProperty('--i',i-2);fan.append(node);});
 const copy=el('div','tc-gate-copy');
 const named=s.status==='nameless';
 copy.append(el('strong','',named?'Choose a username to start collecting.':s.status==='loading'?'Checking your account…':'Trading Cards need an account.'),el('p','',named?'Your cards, Gems and packs belong to your profile. Pick a username and you’ll get a full wallet of Gems to start.':'Link your save password and choose a username. You start with a full wallet of '+n(GEM_CAP)+' Gems, and it refills over five hours.'));
 const actions=el('div','tc-gate-actions');
 if(named){const a=el('a','primary','Choose username');a.href='?view=profile';a.dataset.hubNav='profile';actions.append(a);}
 else if(s.status!=='loading')actions.append(btn(s.status==='reconnect'?'Enter my password':'Sign in','primary',()=>window.arcadeSaves?.open('load',{fromProfile:true})),btn('Make an account','secondary-action',()=>window.arcadeSaves?.open('claim',{fromProfile:true})));
 copy.append(actions);box.append(fan,copy);return box;
}
function walletBox(){
 const box=el('div','tc-wallet'),icon=gemIcon('tc-wallet-gem'),body=el('div','tc-wallet-body'),line=el('div','tc-wallet-line'),count=el('strong','tc-wallet-count','—'),cap=el('span','',' / '+n(GEM_CAP)+' Gems'),bar=el('div','tc-wallet-bar'),fill=el('i'),note=el('small','tc-wallet-note');
 count.setAttribute('aria-live','off');bar.append(fill);line.append(count,cap);body.append(line,bar,note);box.append(icon,body);box.title='Gems refill from empty to '+n(GEM_CAP)+' over five hours.';
 return box;
}
// Gem bundles paid for with Tokens. The first tap asks, the second pays.
function walletArea(){const col=el('div','tc-wallet-col');col.append(walletBox(),gemShop());return col;}
let gemConfirm='',buying=false;
function gemShop(){
 const tokens=account.state.profile?.tokens??0,box=el('div','tc-gemshop'),head=el('div','tc-gemshop-head'),bal=el('span','tc-gemshop-bal'),row=el('div','tc-gemshop-row');
 bal.append(el('span','token-coin','◆'),document.createTextNode(' '+n(tokens)+(tokens===1?' Token':' Tokens')));
 head.append(el('span','tc-gemshop-label','Buy Gems with Tokens'),bal);
 for(const b of GEM_BUNDLES){
  const sure=gemConfirm===b.id,x=btn('','tc-gembuy'+(sure?' tc-sure':''),()=>buyGems(b));
  if(sure)x.append(el('b','','Pay '+b.tokens+' Tokens?'),el('small','','Tap again to confirm'));
  else{const cost=el('small');cost.append(el('span','token-coin','◆'),document.createTextNode(' '+n(b.tokens)));x.append(gemAmount(b.gems),cost);}
  x.setAttribute('aria-label',sure?'Confirm: pay '+b.tokens+' Tokens for '+n(b.gems)+' Gems':'Buy '+n(b.gems)+' Gems for '+b.tokens+' Tokens');
  if(tokens<b.tokens&&!buying){x.disabled=true;x.title='You need '+n(b.tokens-tokens)+' more Tokens';}
  if(buying)x.disabled=true;
  row.append(x);
 }
 box.append(head,row);return box;
}
function redrawGemShop(){const old=state.root?.querySelector('.tc-gemshop');if(old)old.replaceWith(gemShop());}
async function buyGems(b){
 if(buying)return;
 if(gemConfirm!==b.id){gemConfirm=b.id;sound('flip');redrawGemShop();state.root?.querySelector('.tc-gembuy.tc-sure')?.focus();return;}
 gemConfirm='';buying=true;redrawGemShop();
 try{const r=await account.buyGems(b.id);setWallet(r.wallet,r.serverNow);sound('sell');notice('Bought '+n(r.gems)+' Gems for '+r.tokens+' Tokens.');}
 catch(e){notice(e.message);}
 finally{buying=false;redrawGemShop();tickWallet();}
}
let lastGems=-1;
function tickWallet(){
 const root=state.root;if(!root?.isConnected){clearInterval(state.timer);return;}
 if(!state.wallet)return;const g=liveGems(),full=gemsFullIn(state.wallet.gems,state.wallet.at,Date.now()+state.skew);
 const count=root.querySelector('.tc-wallet-count');if(!count)return;
 if(g!==lastGems||count.textContent==='—'){if(lastGems>=0&&g>lastGems){const w=root.querySelector('.tc-wallet');w.classList.remove('tc-tick');void w.offsetWidth;w.classList.add('tc-tick');}count.textContent=n(g);lastGems=g;}
 root.querySelector('.tc-wallet-bar i').style.width=Math.min(100,g/GEM_CAP*100)+'%';
 root.querySelector('.tc-wallet').classList.toggle('tc-over',g>GEM_CAP);
 root.querySelector('.tc-wallet-note').textContent=g>=GEM_CAP?(g>GEM_CAP?'Over the cap. Refills resume below '+n(GEM_CAP)+'.':'Full! Open some packs.'):'+1 Gem every '+Math.round(MS_PER_GEM/1000)+'s · full in '+timeLeft(full);
 for(const tile of root.querySelectorAll('.tc-pack-tile'))updatePackTile(tile,g);
}

// ---------- Card Shop ----------
function shop(ready){
 const sec=el('section','tc-shop'),head=el('div','tc-shop-head'),title=el('div');
 title.append(el('h2','','Card Shop'),el('p','tc-section-note','Six cards in every pack. The last card is always Rare or better.'));
 const guard=el('div','tc-guarantee');guard.setAttribute('role','group');guard.setAttribute('aria-label','Guarantee a variant');
 guard.append(el('span','tc-guarantee-label','Guarantee'));
 for(const k of VARIANT_KEYS){const v=VARIANTS[k],b=btn('','tc-vtoggle tv-'+k,()=>{state.variant=state.variant===k?'':k;sound('flip');for(const x of guard.querySelectorAll('.tc-vtoggle'))x.setAttribute('aria-pressed',String(x.dataset.v===state.variant));for(const tile of sec.querySelectorAll('.tc-pack-tile'))paintPackTile(tile);if(state.wallet)tickWallet();});
  b.dataset.v=k;b.setAttribute('aria-pressed',String(state.variant===k));b.append(el('span','tc-vtoggle-dot'),el('span','',v.name),el('small','','×'+v.price));b.title='Every card in the pack is '+v.name+'. The pack costs '+v.price+'× as much. One guarantee at a time.';guard.append(b);}
 head.append(title,guard);sec.append(head);
 const grid=el('div','tc-packs'),have=owned();
 for(const pack of PACKS){
  const tile=el('article','tc-pack-tile');tile.dataset.pack=pack.id;tile.style.cssText=`--p1:${pack.color};--p2:${pack.color2};--ink:${pack.ink}`;
  const wrap=btn('','tc-pack',()=>ready&&open(pack.id));wrap.append(packArt(pack));
  const meta=el('div','tc-pack-meta'),total=packCards(pack.id).length,got=packCards(pack.id).filter(c=>have.has(c.id)).length;
  meta.append(el('strong','',pack.name),el('span','',ready?got+' / '+total+' collected':total+' cards to collect'));
  const prog=el('div','tc-pack-progress');const pf=el('i');pf.style.width=(got/total*100)+'%';prog.append(pf);
  const buy=el('div','tc-pack-buy'),price=btn('','primary tc-buy',()=>open(pack.id)),odds=btn('Odds','details-link',()=>oddsDialog(pack));
  buy.append(price,odds);tile.append(wrap,meta,ready?prog:el('span'),buy);
  if(!ready){price.disabled=true;wrap.disabled=true;}
  paintPackTile(tile);grid.append(tile);
 }
 sec.append(grid);
 return sec;
}
function packArt(pack,variant=state.variant){
 const f=el('span','tc-foil-pack'+(variant?' pv-'+variant:''));
 const art=el('span','tc-pack-art');art.innerHTML=artSVG(CARD[pack.hero],{tall:true});
 f.append(el('span','tc-crimp tc-crimp-top'),art,el('span','tc-pack-brand','RHETT’S ARCADE'),el('span','tc-pack-name',pack.name.replace(/ Pack$/,'')),el('span','tc-pack-count',PACK_SIZE+' CARDS'),el('span','tc-pack-variant',variant?'ALL '+VARIANTS[variant].name.toUpperCase():''),el('span','tc-pack-shine'),el('span','tc-crimp tc-crimp-bottom'));
 return f;
}
function paintPackTile(tile){
 const pack=PACK[tile.dataset.pack],foil=tile.querySelector('.tc-foil-pack');
 foil.className='tc-foil-pack'+(state.variant?' pv-'+state.variant:'');foil.querySelector('.tc-pack-variant').textContent=state.variant?'ALL '+VARIANTS[state.variant].name.toUpperCase():'';
 const price=packPrice(pack.id,state.variant),b=tile.querySelector('.tc-buy');b.replaceChildren(gemIcon(),el('span','',n(price)));
 b.setAttribute('aria-label','Open '+pack.name+(state.variant?' with every card '+VARIANTS[state.variant].name:'')+' for '+price+' Gems');
 tile.querySelector('.tc-pack').setAttribute('aria-label',b.getAttribute('aria-label'));
}
function updatePackTile(tile,g){
 const pack=PACK[tile.dataset.pack],price=packPrice(pack.id,state.variant),b=tile.querySelector('.tc-buy'),short=g<price;
 b.disabled=short||state.opening;tile.classList.toggle('tc-short',short);
 b.title=short?'You need '+n(price-g)+' more Gems'+(g<GEM_CAP?' · about '+timeLeft((price-g)*MS_PER_GEM):''):'';
}
function oddsDialog(pack){
 const d=el('dialog','tc-odds');d.setAttribute('aria-label',pack.name+' odds');
 const head=el('header','dialog-heading'),c=el('div');c.append(el('p','eyebrow','WHAT’S INSIDE'),el('h2','',pack.name));const x=btn('×','dialog-close',()=>d.close());x.setAttribute('aria-label','Close');head.append(c,x);
 const body=el('div','tc-odds-body'),list=packCards(pack.id),table=el('table','tc-odds-table');
 table.innerHTML='<thead><tr><th>Rarity</th><th>Cards</th><th>Per card slot</th><th>Rarest card</th></tr></thead>';const tb=el('tbody');
 for(const t of [...TIER_KEYS].reverse()){const cards=list.filter(c=>c.tier===t);if(!cards.length)continue;const tr=el('tr'),p=cards.reduce((a,c)=>a+cardOdds(c),0),rare=cards.reduce((a,c)=>cardOdds(c)<cardOdds(a)?c:a);
  const th=el('td','tc-odds-tier');th.style.setProperty('--tier',TIERS[t].color);th.append(el('span','tc-pip',TIER_MARK[t]),document.createTextNode(' '+TIERS[t].name));
  tr.append(th,el('td','',String(cards.length)),el('td','',(p*100).toFixed(p<.01?2:1)+'%'),el('td','',oneIn(cardOdds(rare))));tb.append(tr);}
 table.append(tb);
 const vars=el('p','tc-odds-note','Any card can also be '+VARIANT_KEYS.map(k=>VARIANTS[k].name+' ('+(VARIANTS[k].chance*100).toFixed(1)+'%)').join(', ')+'. They can stack. Guaranteeing one multiplies the pack price: '+VARIANT_KEYS.map(k=>VARIANTS[k].name+' ×'+VARIANTS[k].price).join(', ')+'.');
 body.append(el('p','tc-odds-note',pack.blurb+' The sixth card is always Rare or better.'),table,vars);d.append(head,body);
 document.body.append(d);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close();});d.showModal();
}

// ---------- Opening ----------
async function open(packId,variant=state.variant){
 if(state.opening)return;const pack=PACK[packId],price=packPrice(packId,variant);
 if(liveGems()<price){notice('You need '+n(price-liveGems())+' more Gems for '+pack.name+'.');return;}
 state.opening=true;const before=owned();
 const tile=state.root?.querySelector(`.tc-pack-tile[data-pack="${packId}"]`);tile?.classList.add('tc-buying');
 let result;
 try{result=await account.openPack(packId,variant);}
 catch(e){state.opening=false;tile?.classList.remove('tc-buying');notice(e.message);if(e.status===402||e.status===409)load(true);return;}
 tile?.classList.remove('tc-buying');
 setWallet(result.wallet,result.serverNow);state.cards.push(...result.cards);
 const pulls=result.cards.map(([uid,id,f])=>({uid,card:CARD[id],flags:f,isNew:!before.has(id)}));
 for(const p of pulls)before.add(p.card.id);
 await stage(pack,variant,pulls);
 state.opening=false;
 if(state.stale){state.stale=false;load(true);}
 if(state.root?.isConnected)render();
}
function burst(host,color,count=26,spread=1){
 if(reduced())return;const box=el('div','tc-burst');box.style.setProperty('--c',color);
 for(let i=0;i<count;i++){const p=el('i'),a=Math.random()*Math.PI*2,d=(90+Math.random()*190)*spread;p.style.cssText=`--dx:${Math.cos(a)*d}px;--dy:${Math.sin(a)*d}px;--s:${.4+Math.random()*.9};--t:${.6+Math.random()*.6}s`;box.append(p);}
 host.append(box);setTimeout(()=>box.remove(),1400);
}
function stage(pack,variant,pulls){
 return new Promise(done=>{
  // Commonest first, rarest last.
  pulls.sort((a,b)=>rarityScore(b.card.id,b.flags)-rarityScore(a.card.id,a.flags));
  const s=el('div','tc-stage');s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');s.setAttribute('aria-label','Opening '+pack.name);s.tabIndex=-1;
  s.style.cssText=`--p1:${pack.color};--p2:${pack.color2};--ink:${pack.ink}`;
  const bg=el('div','tc-stage-bg'),rays=el('div','tc-rays'),flash=el('div','tc-flash'),hint=el('p','tc-stage-hint','Click the pack to tear it open'),live=el('p','visually-hidden');live.setAttribute('aria-live','polite');
  const packBox=el('div','tc-stage-pack'),packBtn=btn('','tc-stage-pack-btn');packBtn.setAttribute('aria-label','Tear open '+pack.name);
  const foilTop=packArt(pack,variant),foilBottom=packArt(pack,variant);foilTop.classList.add('tc-half-top');foilBottom.classList.add('tc-half-bottom');
  packBtn.append(foilBottom,foilTop);packBox.append(packBtn);
  const stack=el('div','tc-stack'),show=el('div','tc-show'),row=el('div','tc-row'),banner=el('div','tc-banner');
  const actions=el('div','tc-stage-actions'),revealAll=btn('Reveal all','secondary-action'),closeB=btn('Skip','details-link');
  actions.append(revealAll,closeB);
  s.append(bg,rays,packBox,stack,show,banner,row,hint,actions,flash,live);
  document.body.append(s);document.documentElement.classList.add('tc-stage-open');
  requestAnimationFrame(()=>s.classList.add('tc-in'));
  const prevFocus=document.activeElement;setTimeout(()=>packBtn.focus({preventScroll:true}),50);
  let phase='pack',index=0,current=null,busy=false,fast=false;
  const nodes=pulls.map(p=>{const c=cardNode(p.card,p.flags,{back:true,isNew:p.isNew});c.classList.add('tc-facedown');return c;});
  async function tear(){
   if(phase!=='pack'||busy)return;busy=true;sound('tear');hint.textContent='';
   packBtn.classList.add('tc-shake');await wait(380);
   packBtn.classList.remove('tc-shake');packBtn.classList.add('tc-torn');burst(s,pack.color,30,.8);flash.classList.add('tc-flash-on');setTimeout(()=>flash.classList.remove('tc-flash-on'),300);
   await wait(450);
   // The first pull sits on top of the stack (the last child).
   [...nodes].reverse().forEach((c,i)=>{c.style.setProperty('--i',i);stack.append(c);});stack.classList.add('tc-stack-in');
   await wait(650);packBox.remove();
   phase='cards';busy=false;hint.textContent='Click to reveal · Space or Enter';stack.focus?.();s.focus({preventScroll:true});
  }
  async function next(){
   if(busy)return;
   if(phase==='pack')return tear();
   if(phase!=='cards')return;
   busy=true;
   if(current){const c=current;current=null;c.classList.remove('tc-showing');c.classList.add('tc-to-row');sound('whoosh');row.append(c);banner.replaceChildren();banner.className='tc-banner';s.dataset.tier='';await wait(fast?70:260);c.classList.remove('tc-to-row');}
   if(index>=nodes.length){busy=false;return summary();}
   const c=nodes[index],p=pulls[index];index++;
   show.append(c);c.classList.add('tc-showing');sound('flip');
   await wait(reduced()?0:90);c.classList.remove('tc-facedown');
   const r=TIER_RANK(p.card.tier),v=variantList(p.flags);
   await wait(fast&&r<3?160:420);
   s.dataset.tier=p.card.tier;sound('reveal',p.card.tier);
   if(r>=2||v.length)burst(s,TIERS[p.card.tier].color,10+r*10,.6+r*.15);
   if(r>=4){flash.classList.add('tc-flash-on');s.classList.add('tc-quake');setTimeout(()=>{flash.classList.remove('tc-flash-on');s.classList.remove('tc-quake');},500);}
   const chips=[];if(r>=3)chips.push([TIERS[p.card.tier].name.toUpperCase()+'!','tier']);for(const k of v)chips.push([VARIANTS[k].name.toUpperCase(),k]);if(p.isNew)chips.push(['NEW','new']);
   banner.replaceChildren(...chips.map(([t,k],i)=>{const b=el('span','tc-chip tc-chip-'+k,t);b.style.setProperty('--d',i*.08+'s');if(k==='tier')b.style.setProperty('--tier',TIERS[p.card.tier].color);return b;}));banner.className='tc-banner tc-banner-on';
   live.textContent=p.card.name+', '+TIERS[p.card.tier].name+(v.length?', '+v.map(k=>VARIANTS[k].name).join(' '):'')+(p.isNew?', new':'');
   current=c;busy=false;
   hint.textContent=index<nodes.length?(nodes.length-index)+' to go · click to continue':'Click to see your pull';
  }
  async function all(){
   if(phase==='summary')return;
   fast=true;while(busy)await wait(30);if(phase==='pack'){await tear();}while(busy)await wait(30);
   while(phase==='cards'&&!busy&&(index<nodes.length||current)){await next();await wait(fast?40:120);}
   if(phase==='cards'&&!busy)await next();
  }
  function summary(){
   phase='summary';hint.textContent='';stack.remove();banner.replaceChildren();s.dataset.tier='';s.classList.add('tc-summary');
   for(const c of row.children){c.classList.remove('tc-facedown');}
   const value=pulls.reduce((a,p)=>a+cardValue(p.card.id,p.flags),0),fresh=pulls.filter(p=>p.isNew).length;
   const info=el('div','tc-summary-info');info.append(el('h2','',pack.name),el('p','',(fresh?fresh+(fresh===1?' new card':' new cards')+' · ':'')+'Worth '+n(value)+' Gems'));
   const again=btn('','primary',()=>{finish(()=>open(pack.id,variant));}),price=packPrice(pack.id,variant);again.append(document.createTextNode('Open another · '),gemIcon(),el('span','',n(price)));
   if(liveGems()<price){again.disabled=true;again.title='You need '+n(price-liveGems())+' more Gems';}
   actions.replaceChildren(again,btn('View collection','secondary-action',()=>finish(()=>state.root?.querySelector('.tc-collection')?.scrollIntoView({behavior:reduced()?'auto':'smooth'}))),btn('Done','details-link',()=>finish()));
   s.insertBefore(info,row);setTimeout(()=>again.disabled?actions.children[1].focus():again.focus(),30);
  }
  function finish(after){
   if(phase!=='summary'){all().then(()=>{});return;}
   s.classList.remove('tc-in');s.classList.add('tc-out');document.removeEventListener('keydown',keys,true);
   setTimeout(()=>{s.remove();document.documentElement.classList.remove('tc-stage-open');prevFocus?.focus?.({preventScroll:true});done();after?.();},reduced()?0:260);
  }
  const keys=e=>{
   if(e.key==='Escape'){e.preventDefault();e.stopPropagation();phase==='summary'?finish():all();return;}
   if((e.key===' '||e.key==='Enter')&&phase!=='summary'&&!e.target.closest?.('.tc-stage-actions')){e.preventDefault();next();}
  };
  document.addEventListener('keydown',keys,true);
  packBtn.onclick=e=>{e.stopPropagation();tear();};
  s.addEventListener('click',e=>{if(e.target.closest('.tc-stage-actions,.tc-summary .tc-card'))return;if(phase==='pack'||phase==='cards')next();});
  revealAll.onclick=e=>{e.stopPropagation();all();};
  closeB.onclick=e=>{e.stopPropagation();all();};
 });
}

// ---------- Collection ----------
function collection(){
 const sec=el('section','tc-collection'),head=el('div','tc-col-head'),all=stacks(),have=owned();
 const total=state.cards.length,unique=have.size,catalogSize=Object.keys(CARD).length,value=state.cards.reduce((a,c)=>a+cardValue(c[1],c[2]),0);
 const stats=el('div','tc-col-stats');
 for(const [k,v]of [['Cards',n(total)+' / '+n(BINDER_MAX)],['Collected',unique+' / '+catalogSize],['Binder value',null]]){const s=el('div','tc-stat');s.append(el('span','',k),v===null?gemAmount(value):el('strong','',v));stats.append(s);}
 const title=el('div');title.append(el('h2','','Your collection'),el('p','tc-section-note','Rarest first. Click a card to see its pull rate, trade it or sell it.'));
 head.append(title,stats);sec.append(head);
 // Per-pack completion chips double as a pack filter.
 const chips=el('div','tc-pack-chips');
 for(const pack of PACKS){const list=packCards(pack.id),got=list.filter(c=>have.has(c.id)).length,b=btn('','tc-pack-chip'+(prefs.pack===pack.id?' on':''),()=>{prefs.pack=prefs.pack===pack.id?'all':pack.id;savePrefs();sel.pack.value=prefs.pack;for(const x of chips.children)x.classList.toggle('on',x.dataset.pack===prefs.pack);paint();});
  b.dataset.pack=pack.id;b.style.cssText=`--p1:${pack.color};--pct:${got/list.length*100}%`;b.append(el('span','',pack.name.replace(/ Pack$/,'')),el('small','',got+'/'+list.length));if(got===list.length)b.classList.add('done');chips.append(b);}
 sec.append(chips);
 const bar=el('div','tc-filters'),sel={};
 const search=el('input','tc-search');search.type='search';search.placeholder='Search cards';search.setAttribute('aria-label','Search your cards');search.value=prefs.q;
 search.addEventListener('input',()=>{prefs.q=search.value;paint();});
 const select=(key,label,options)=>{const l=el('label','tc-select'),s=el('select');s.setAttribute('aria-label',label);for(const [v,t]of options){const o=el('option','',t);o.value=v;s.append(o);}s.value=prefs[key];s.onchange=()=>{prefs[key]=s.value;savePrefs();if(key==='pack')for(const x of chips.children)x.classList.toggle('on',x.dataset.pack===prefs.pack);paint();};sel[key]=s;l.append(el('span','',label),s);return l;};
 bar.append(search,
  select('pack','Pack',[['all','All packs'],...PACKS.map(p=>[p.id,p.name.replace(/ Pack$/,'')])]),
  select('tier','Rarity',[['all','All rarities'],...[...TIER_KEYS].reverse().map(t=>[t,TIERS[t].name])]),
  select('variant','Variant',[['all','Any version'],['special','Any special'],...VARIANT_KEYS.map(k=>[k,VARIANTS[k].name]),['plain','Plain only']]),
  select('sort','Sort',[['rare','Rarest first'],['new','Newest'],['copies','Most copies'],['value','Highest value'],['name','Name'],['number','Pack order']]));
 const toggle=(key,label)=>{const b=btn(label,'tc-toggle',()=>{prefs[key]=!prefs[key];savePrefs();b.setAttribute('aria-pressed',String(prefs[key]));paint();});b.setAttribute('aria-pressed',String(prefs[key]));return b;};
 const dupes=all.filter(s=>s.uids.length>1),sellD=btn('Sell duplicates','secondary-action tc-sell-dupes',()=>sellDuplicates());sellD.disabled=!dupes.length;
 bar.append(toggle('dupes','Duplicates'),toggle('missing','Show missing'),sellD);
 sec.append(bar);
 const count=el('p','tc-result-count');count.setAttribute('role','status');const grid=el('div','tc-grid');sec.append(count,grid);
 let list=[];
 function paint(){
  const q=prefs.q.trim().toLowerCase(),match=c=>(!q||(c.name+' '+c.sub).toLowerCase().includes(q))&&(prefs.pack==='all'||c.pack===prefs.pack)&&(prefs.tier==='all'||c.tier===prefs.tier);
  const vmatch=f=>prefs.variant==='all'||(prefs.variant==='special'?f>0:prefs.variant==='plain'?f===0:!!(f&VARIANTS[prefs.variant].bit));
  list=all.filter(s=>match(s.card)&&vmatch(s.flags)&&(!prefs.dupes||s.uids.length>1));
  const sorters={rare:(a,b)=>rarityScore(a.card.id,a.flags)-rarityScore(b.card.id,b.flags),new:(a,b)=>b.at-a.at,copies:(a,b)=>b.uids.length-a.uids.length||rarityScore(a.card.id,a.flags)-rarityScore(b.card.id,b.flags),value:(a,b)=>cardValue(b.card.id,b.flags)-cardValue(a.card.id,a.flags),name:(a,b)=>a.card.name.localeCompare(b.card.name),number:(a,b)=>PACKS.indexOf(PACK[a.card.pack])-PACKS.indexOf(PACK[b.card.pack])||cardNumber(a.card)-cardNumber(b.card)};
  list.sort(sorters[prefs.sort]||sorters.rare);
  let missing=[];
  if(prefs.missing&&!prefs.dupes&&(prefs.variant==='all'||prefs.variant==='plain'))missing=Object.values(CARD).filter(c=>!have.has(c.id)&&match(c)).sort((a,b)=>cardOdds(a)-cardOdds(b));
  grid.replaceChildren();
  const frag=document.createDocumentFragment();
  list.forEach((s,i)=>{const key=s.key,isNew=!seen.has(key);frag.append(cardNode(s.card,s.flags,{count:s.uids.length,isNew,lazy:true,onClick:()=>viewer(list,i)}));});
  for(const c of missing)frag.append(cardNode(c,0,{missing:true}));
  grid.append(frag);
  count.textContent=!state.cards.length?'':list.length+(list.length===1?' card':' cards')+' shown'+(missing.length?' · '+missing.length+' still to find':'');
  if(!state.cards.length&&!missing.length){const empty=el('div','tc-empty');empty.append(el('strong','','Your binder is empty.'),el('p','','Open a pack above to start your collection.'));grid.append(empty);}
  else if(!list.length&&!missing.length)grid.append(el('p','tc-empty','No cards match those filters.'));
  // Everything shown once counts as seen next time.
  setTimeout(()=>{for(const s of all)seen.add(s.key);saveSeen();},0);
 }
 paint();
 return sec;
}

// ---------- Viewer ----------
function viewer(list,index){
 const d=el('dialog','tc-viewer');document.body.append(d);
 let i=index,confirm=null;
 const draw=()=>{
  const s=list[i];if(!s){d.close();return;}
  const card=s.card,v=variantList(s.flags),tier=TIERS[card.tier],pack=PACK[card.pack],value=cardValue(card.id,s.flags),tokens=tokenValue(value);
  seen.add(s.key);saveSeen();
  d.replaceChildren();d.setAttribute('aria-label',card.name);
  const close=btn('×','dialog-close tc-viewer-close',()=>d.close());close.setAttribute('aria-label','Close');
  const stageBox=el('div','tc-viewer-card'),big=cardNode(card,s.flags,{count:0});big.classList.add('tc-big');stageBox.append(big);
  const info=el('div','tc-viewer-info');
  const tag=el('p','tc-viewer-tier');tag.style.setProperty('--tier',tier.color);tag.append(el('span','tc-pip',TIER_MARK[card.tier]),document.createTextNode(' '+tier.name+(v.length?' · '+v.map(k=>VARIANTS[k].name).join(' · '):'')));
  info.append(tag,el('h2','',card.name),el('p','tc-viewer-sub',card.sub+' · '+pack.name),el('p','tc-viewer-text',card.text));
  const facts=el('dl','tc-facts');
  const fact=(k,v)=>{const w=el('div');w.append(el('dt','',k),typeof v==='string'?el('dd','',v):(()=>{const dd=el('dd');dd.append(v);return dd;})());facts.append(w);};
  fact('Pull rate',oneIn(cardOdds(card))+' cards');
  if(v.length)fact('This exact version',oneIn(rarityScore(card.id,s.flags))+' cards');
  fact('Card number','#'+String(cardNumber(card)).padStart(3,'0')+' of '+packCards(card.pack).length);
  fact('You own',s.uids.length+(s.uids.length===1?' copy':' copies'));
  fact('Sells for',(()=>{const f=document.createDocumentFragment();f.append(gemAmount(value),document.createTextNode(' or '+tokens+(tokens===1?' Token':' Tokens')));return f;})());
  info.append(facts);
  const sell=el('div','tc-sell');
  if(confirm){
   const {count,currency}=confirm,total=value*count,t=tokenValue(total),ask=el('div','tc-confirm');
   ask.append(el('span','','Sell '+(count===1?'1 copy':count+' copies')+' for '+(currency==='gems'?n(total)+' Gems':t+(t===1?' Token':' Tokens'))+'?'),btn('Yes, sell','primary',async e=>{e.currentTarget.disabled=true;await doSell(s.uids.slice(-count),currency);confirm=null;const left=s.uids.length-count;if(left<=0){list.splice(i,1);if(i>=list.length)i=list.length-1;if(i<0){d.close();return;}}else s.uids.length=left;draw();}),btn('Cancel','details-link',()=>{confirm=null;draw();}));
   sell.append(ask);
  }else{
   const one=btn('','secondary-action',()=>{confirm={count:1,currency:'gems'};draw();});one.append(document.createTextNode('Sell 1 for '),gemIcon(),el('span','',n(value)));
   const tok=btn('Sell 1 for '+tokens+(tokens===1?' Token':' Tokens'),'secondary-action',()=>{confirm={count:1,currency:'tokens'};draw();});
   if(tokens<1){tok.disabled=true;tok.title='Worth less than 1 Token. Tokens pay 1 per '+GEMS_PER_TOKEN+' Gems of value.';}
   sell.append(one,tok);
   if(s.uids.length>1){const extra=s.uids.length-1,x=btn('','secondary-action',()=>{confirm={count:extra,currency:'gems'};draw();});x.append(document.createTextNode('Sell '+extra+' extra for '),gemIcon(),el('span','',n(value*extra)));sell.append(x);}
  }
  if(!confirm)sell.append(btn('Trade with a friend','secondary-action',()=>{d.close();startTrade(null,{give:[s.uids[s.uids.length-1]]});}));
  info.append(sell,el('p','tc-sell-note','Gems are the good deal. Tokens pay just 1 per '+GEMS_PER_TOKEN+' Gems of value.'));
  const nav=el('div','tc-viewer-nav'),prev=btn('‹','tc-nav',()=>{i=(i-1+list.length)%list.length;confirm=null;draw();}),nxt=btn('›','tc-nav',()=>{i=(i+1)%list.length;confirm=null;draw();});
  prev.setAttribute('aria-label','Previous card');nxt.setAttribute('aria-label','Next card');prev.disabled=nxt.disabled=list.length<2;
  nav.append(prev,el('span','',(i+1)+' / '+list.length),nxt);info.append(nav);
  d.append(close,stageBox,info);
 };
 d.addEventListener('keydown',e=>{if(e.target.closest('input,select'))return;if(e.key==='ArrowLeft'){e.preventDefault();d.querySelector('.tc-nav')?.click();}if(e.key==='ArrowRight'){e.preventDefault();d.querySelectorAll('.tc-nav')[1]?.click();}});
 d.addEventListener('click',e=>{if(e.target===d)d.close();});
 d.addEventListener('close',()=>{d.remove();if(state.root?.isConnected&&state.dirty){state.dirty=false;render();}});
 draw();d.showModal();
}
async function doSell(uids,currency){
 try{
  const r=await account.sellCards(uids,currency);setWallet(r.wallet,r.serverNow);
  const gone=new Set(r.sold);state.cards=state.cards.filter(c=>!gone.has(c[0]));state.dirty=true;sound('sell');
  notice('Sold '+r.sold.length+(r.sold.length===1?' card':' cards')+' for '+(currency==='gems'?n(r.gems)+' Gems':r.tokens+(r.tokens===1?' Token':' Tokens'))+'.');
  return true;
 }catch(e){notice(e.message);load(true);return false;}
}
function sellDuplicates(){
 const extras=stacks().filter(s=>s.uids.length>1).flatMap(s=>s.uids.slice(1).map(u=>[u,s.card.id,s.flags]));if(!extras.length)return;
 const gems=extras.reduce((a,[,id,f])=>a+cardValue(id,f),0),tokens=tokenValue(gems);
 const d=el('dialog','tc-odds tc-sell-dialog');const head=el('header','dialog-heading'),c=el('div');c.append(el('p','eyebrow','TIDY YOUR BINDER'),el('h2','','Sell duplicates'));const x=btn('×','dialog-close',()=>d.close());x.setAttribute('aria-label','Close');head.append(c,x);
 const body=el('div','tc-odds-body');body.append(el('p','tc-odds-note','Keeps one of every card and version, and sells the other '+extras.length+(extras.length===1?' card.':' cards.')+' Holo, Full Art, Shiny and Gold copies count as their own versions, so they’re kept too.'));
 const row=el('div','tc-sell');
 const go=async currency=>{for(const b of row.querySelectorAll('button'))b.disabled=true;const chunks=[];const ids=extras.map(e=>e[0]);for(let i=0;i<ids.length;i+=500)chunks.push(ids.slice(i,i+500));for(const ch of chunks)if(!await doSell(ch,currency))break;d.close();if(state.root?.isConnected)render();};
 const g=btn('','primary',()=>go('gems'));g.append(document.createTextNode('Sell for '),gemIcon(),el('span','',n(gems)));
 const t=btn('Sell for '+tokens+(tokens===1?' Token':' Tokens'),'secondary-action',()=>go('tokens'));if(tokens<1)t.disabled=true;
 row.append(g,t);body.append(row,el('p','tc-sell-note','Tokens pay just 1 per '+GEMS_PER_TOKEN+' Gems of value.'));d.append(head,body);
 document.body.append(d);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close();});d.showModal();
}
const trading=createTrading({el,btn,n,cardNode,gemAmount,notice,sound,binder,owned,changed:()=>load(true)});
