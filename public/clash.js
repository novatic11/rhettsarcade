// Card Clash page: Solo opponents, friend battles, decks and the deck builder.
import {account} from './account.js';
import {CARD,PACKS} from './cards-model.js';
import {BATTLE,TYPES,ENERGY,RULES,HOUSE,DECK_SIZE,MAX_COPIES,KINDS,deckProblem,tally,newBattle} from './clash-model.js';
import {LOANERS,FOES,LEVELS,DAILY_GEMS,DAILY_WINS} from './clash-decks.js';
import {soloBattle,computerMove} from './clash-solo.js';
import {openBattle} from './clash-battle.js';
import {Link,matchApi} from './clash-net.js';
import {el,btn,energy,battleCard,artBox,dialog} from './clash-view.js';
import {setWallet,gemAmount,walletArea,loadGems,tickGems} from './gems.js';
import {accountGate} from './gacha.js';
import {wishButton} from './cards.js';

const PICK_KEY='rhetts-arcade-clash-deck-v1',TAUGHT_KEY='rhetts-arcade-clash-taught-v1';
const read=k=>{try{return localStorage.getItem(k)||'';}catch{return '';}},write=(k,v)=>{try{localStorage.setItem(k,v);}catch{}};
const notice=text=>window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:text}));
let root=null,data={who:undefined,status:'idle',decks:[],wins:[],today:0,owned:new Map(),flair:new Map(),error:''},loading=null,screen=null,lobby=null,builder=null;
const here=()=>!!root?.classList.contains('clash-page');
const signedIn=()=>account.state.status==='ready'&&account.state.profile?account.state.profile.username:null;

// ---------- Data ----------
function take(r){data.decks=r.decks;data.wins=r.wins;data.today=r.today;data.rules=r.rules;if(r.wallet)setWallet(r.wallet,r.serverNow);}
function load(){
 const who=signedIn();if(data.who!==who)data={who,status:'idle',decks:[],wins:[],today:0,owned:new Map(),flair:new Map(),error:''};
 if(!who||data.status==='ready'||loading)return;data.status='loading';const mine=data;
 loading=Promise.all([account.clash(),account.cards()]).then(([r,b])=>{if(mine!==data)return;take(r);setWallet(b.wallet,b.serverNow);binder(b.cards);data.wishes=new Set(b.wishes);data.status='ready';}).catch(e=>{if(mine===data){data.status='error';data.error=e.message;}}).finally(()=>{loading=null;if(here()&&!builder)render();});
}
function binder(cards){data.owned=new Map();data.flair=new Map();for(const [,id,flags]of cards){data.owned.set(id,(data.owned.get(id)||0)+1);if((data.flair.get(id)||0)<flags)data.flair.set(id,flags);}}
export function clashAccountChanged(){if(here()&&data.who!==signedIn()){builder=null;render();}}
export function renderClash(options){
 root=options.root;builder=null;if(data.status==='ready')data.status='idle';render();
 const u=new URL(location.href),room=u.searchParams.get('room');
 if(/^[A-HJ-NP-Z2-9]{6}$/.test(room||'')||u.searchParams.has('multiplayer')){u.searchParams.delete('room');u.searchParams.delete('multiplayer');history.replaceState(history.state,'',u);wantLobby=room||'new';openWanted();}
}
// An invite link can arrive before the profile has loaded.
let wantLobby='';
function openWanted(){if(!wantLobby||screen||lobby)return;if(signedIn()){const w=wantLobby;wantLobby='';w==='new'?hostLobby():joinLobby(w);}}
account.subscribe(()=>openWanted());

// ---------- Decks ----------
const allDecks=()=>[...data.decks.map(d=>({...d,mine:true})),...LOANERS];
function chosen(){const id=read(PICK_KEY),list=allDecks();return list.find(d=>d.id===id)||list[0];}
const problem=d=>d.mine?deckProblem(d,data.owned):'';
const heroOf=d=>d.hero||[...d.cards].sort((a,b)=>rank(b)-rank(a))[0];
const rank=id=>{const c=BATTLE[id];return c.kind==='fighter'?c.points*100+c.stage*30+c.hp*.2:0;};
function deckTile(d){
 const on=chosen().id===d.id,why=problem(d),t=btn('','cl-deck'+(on?' on':'')+(why?' bad':''),()=>{write(PICK_KEY,d.id);render();q('.cl-deck.on')?.focus({preventScroll:true});});t.style.setProperty('--tc',TYPES[d.energy[0]].color);t.setAttribute('aria-pressed',String(on));
 const art=artBox(heroOf(d),'cl-deck-art'),copy=el('span','cl-deck-copy'),e=el('span','cl-cost');e.append(...d.energy.map(x=>energy(x)));copy.append(el('strong','',d.name),e,el('small','',why||(d.mine?'Your deck':d.text)));t.append(art,copy);return t;
}
const q=s=>root?.querySelector(s);
function decksSection(){
 const sec=el('section','cl-section'),head=el('div','cl-head'),copy=el('div'),acts=el('div','cl-head-acts'),d=chosen();
 copy.append(el('h2','','Your deck'),el('p','cl-sub','Pick the one you want to play. Loaner decks are free for everyone.'));
 acts.append(btn('Look inside','secondary-action',()=>viewDeck(d)));if(d.mine)acts.append(btn('Edit','secondary-action',()=>openBuilder(d)));acts.append(btn('Build a deck','primary',()=>{if(!data.who)return notice('Sign in to build your own decks. Loaner decks work without an account.');openBuilder(null);}));
 head.append(copy,acts);const list=el('div','cl-decks');list.append(...allDecks().map(deckTile));sec.append(head,list);return sec;
}
function cardList(cards,opts=()=>({})){const box=el('div','cl-cards'),n=tally(cards);for(const id of [...n.keys()].sort(order))box.append(battleCard(id,{count:n.get(id),...opts(id)}));return box;}
const KIND_ORDER=['fighter','supporter','item','tool','place'];
const order=(a,b)=>{const x=BATTLE[a],y=BATTLE[b];return KIND_ORDER.indexOf(x.kind)-KIND_ORDER.indexOf(y.kind)||(x.type||'').localeCompare(y.type||'')||root0(a).localeCompare(root0(b))||(x.stage||0)-(y.stage||0)||x.name.localeCompare(y.name);};
const root0=id=>{let x=id;while(BATTLE[x].from)x=BATTLE[x].from;return x;};
function zoom(id,acts){const d=dialog('cl-sheet',BATTLE[id].name),x=btn('×','dialog-close cl-x',()=>d.close());x.setAttribute('aria-label','Close');d.append(battleCard(id,{flags:data.flair.get(id)||0}),acts||el('span'),x);document.body.append(d);d.showModal();return d;}
function viewDeck(d){const w=dialog('cl-wide',d.name),x=btn('×','dialog-close cl-x',()=>w.close());x.setAttribute('aria-label','Close');w.append(el('h2','',d.name),cardList(d.cards,id=>({onClick:()=>zoom(id)})),x);document.body.append(w);w.showModal();}

// ---------- Page ----------
function render(){
 if(!root)return;root.classList.add('clash-page','cards-wallet-page');load();if(builder){renderBuilder();return;}
 root.replaceChildren();const head=el('header','tc-heading'),copy=el('div');
 copy.append(el('p','eyebrow','YOUR CARDS CAN FIGHT'),el('h1','','Card Clash'),el('p','hub-description','Build a deck of 20 from your Trading Cards. Power up Fighters, evolve them and score three points before your opponent does.'));
 const how=btn('How to play','secondary-action cl-how',()=>teach());copy.append(how);head.append(copy,data.who?walletArea():el('span'));root.append(head);
 if(!data.who&&account.state.status!=='loading')root.append(accountGate('Play as a guest, or sign in for prizes.','Guests can take on every opponent on Easy with a loaner deck. With an account you win Gems, build decks from your cards and battle friends.'));
 if(data.status==='loading'){root.append(el('p','tc-loading','Shuffling…'));return;}
 if(data.status==='error'){const box=el('div','tc-gate');box.append(el('strong','',data.error||'Card Clash could not be loaded.'),btn('Try again','primary',()=>{data.status='idle';render();}));root.append(box);return;}
 root.append(decksSection(),friendSection(),soloSection());tickGems();if(data.who)loadGems();
}
function friendSection(){
 const sec=el('section','cl-friend'),copy=el('div');copy.append(el('h2','','Battle a friend'),el('p','cl-sub','Open a room, invite a friend and play live. Friend battles are just for fun, so they don’t pay Gems.'));
 const b=btn('Open a room','primary',()=>hostLobby());b.disabled=!data.who;if(!data.who)b.title='Sign in to battle friends.';sec.append(copy,b);return sec;
}
const won=(foe,level)=>data.wins.find(w=>w[0]===foe&&w[1]===level)?.[2]||0;
function soloSection(){
 const sec=el('section','cl-section'),head=el('div','cl-head'),copy=el('div'),left=Math.max(0,DAILY_WINS-data.today);
 copy.append(el('h2','','Solo'),el('p','cl-sub',data.who?'The first win at each level pays the prize shown. After that, '+(left?'your next '+(left===1?'win':left+' wins')+' today '+(left===1?'pays ':'pay ')+DAILY_GEMS+' Gems'+(left===1?'.':' each.'):'wins pay again tomorrow.'):'Beat all eight.'));head.append(copy);
 if(data.who){const total=FOES.length*LEVELS.length,got=data.wins.length,box=el('div','cl-progress'),bar=el('span'),fill=el('i');fill.style.width=got/total*100+'%';bar.append(fill);box.append(el('small','',got===total?'Everyone beaten!':got+' of '+total+' levels won'),bar);head.append(box);}
 const grid=el('div','cl-foes');
 for(const f of FOES){
  const card=el('article','cl-foe'),art=artBox(f.card,'cl-foe-art'),body=el('div','cl-foe-body'),levels=el('div','cl-levels');card.style.setProperty('--tc',TYPES[f.decks[0].energy[0]].color);
  if(LEVELS.every(L=>won(f.id,L.id)))card.classList.add('cl-beaten');
  const name=el('h3','',f.name);name.append(energy(f.decks[0].energy[0]));body.append(name,el('p','',f.line));
  for(const L of LEVELS){const done=won(f.id,L.id),open=!L.id||(data.who&&won(f.id,L.id-1)),b=btn('','cl-level'+(done?' done':''),()=>startSolo(f,L.id));b.append(el('b','',L.name));if(data.who)b.append(done?el('small','',done===1?'Won':'Won ×'+done):open?gemAmount(L.first):el('small','','Locked'));b.disabled=!open;b.dataset.level=f.id+':'+L.id;if(b.dataset.level===fresh)b.classList.add('cl-fresh');b.setAttribute('aria-label',f.name+', '+L.name+(done?', won':open?'':', locked. Win '+LEVELS[L.id-1].name+' first'));if(!open)b.title=data.who?'Win '+LEVELS[L.id-1].name+' first.':'Sign in to play this level.';levels.append(b);}
  body.append(levels);card.append(art,body);grid.append(card);
 }
 sec.append(head,grid);return sec;
}

// ---------- Solo ----------
let starting=false,fresh='';
async function startSolo(foe,level){
 if(starting||screen)return;const d=chosen(),why=problem(d);if(why){notice(d.name+': '+why);return;}
 if(!read(TAUGHT_KEY)){write(TAUGHT_KEY,'1');await teach(true);}
 starting=true;let battle=null,seed=crypto.getRandomValues(new Uint32Array(1))[0],deck={cards:d.cards,energy:d.energy};
 try{if(data.who){battle=await account.startClash(foe.id,level,d.mine?{deck:d.id}:{loaner:d.id},RULES);seed=battle.seed;deck=battle.deck;}}
 catch(e){notice(e.message);return;}finally{starting=false;}
 const sent=[];
 screen=openBattle({state:soloBattle(seed,deck,foe,level),me:0,names:[data.who||'You',foe.name],flair:data.flair,computer:s=>computerMove(s,level),send:x=>sent.push(x),
  faces:[heroOf({cards:deck.cards,hero:d.hero}),foe.card],
  onClose:()=>{screen=null;render();q('[data-level="'+foe.id+':'+level+'"]')?.focus();fresh='';},
  onOver:async(s,view)=>{
   const again=['Play again',s.winner===0?'secondary-action':'primary',()=>{view.close();startSolo(foe,level);}],back=['Done',s.winner===0?'primary':'secondary-action',()=>view.close()],show=(text)=>view.result({title:s.winner===0?'You win!':s.winner<0?'It’s a tie':foe.name+' wins',text:[ending(s,foe.name),text],tone:s.winner===0?'win':'lose',buttons:s.winner===0?[back,again]:[again,back]});
   if(s.winner!==0||!battle)return show(s.winner===0?'Sign in to win Gems for this.':'');
   const claim=async()=>{show('Checking your win…');try{const r=await account.finishClash(battle.battle,sent);take(r);if(r.first&&level<LEVELS.length-1)fresh=foe.id+':'+(level+1);const line=el('p','cl-prize');if(r.gems)line.append(r.first?'First win! ':'',gemAmount(r.gems));else line.append('You’ve had today’s '+DAILY_WINS+' paid wins. More tomorrow.');show(line);}
    catch(e){if(e.status&&e.status<500)show(e.message);else view.result({title:'You win!',text:'Your prize couldn’t be collected: '+e.message,tone:'win',buttons:[['Try again','primary',claim],['Skip it','secondary-action',()=>view.close()]]});}};
   claim();
  }});
}
function ending(s,name){return s.why==='points'?s.players.map(p=>Math.min(3,p.points)).join(' to ')+' on points.':s.why==='empty'?(s.winner===0?name+' had no Fighters left.':'You had no Fighters left.'):s.why==='turns'?'Thirty turns are up.':s.why==='concede'?'The battle was given up.':s.why==='left'?name+' left the battle.':s.why==='broken'?'The two sides got out of step, so this battle doesn’t count.':'';}

// ---------- Battling a friend ----------
async function hostLobby(){
 if(lobby||screen||!data.who&&!signedIn())return;try{const r=await matchApi('create',{game:'card-clash'});openLobby(r.code,true);}catch(e){notice(e.message);}
}
async function joinLobby(code){if(lobby||screen)return;try{const r=await matchApi('join',{code});if(r.game!=='card-clash')throw Error('That invite is for a different game.');openLobby(code,r.host);}catch(e){notice(e.message);}}
function openLobby(code,host){
 const me=signedIn(),d=dialog('cl-lobby','Battle a friend'),status=el('p','cl-lobby-status'),friends=el('div','cl-friends'),decks=el('div','cl-decks'),ready=btn('Ready','primary cl-big',()=>go()),x=btn('×','dialog-close cl-x',()=>d.close());x.setAttribute('aria-label','Leave the room');status.setAttribute('role','status');
 let peer='',mine=null,theirs=null,battle=null,why='',playing=false;
 const L=lobby={link:null};
 const paint=()=>{
  status.textContent=why||(peer?theirs&&!mine?peer+' is ready. Pick a deck and press Ready.':mine&&!theirs?'Waiting for '+peer+' to get ready…':peer+' is here. Pick your decks!':host?'Invite a friend. They’ll get a message in their chats.':'Waiting for the host…');
  ready.disabled=!peer||!!mine||!!why||!!problem(chosen());ready.textContent=mine?'Ready!':'Ready';friends.hidden=!host||!!peer||!!why;
  decks.replaceChildren(...allDecks().map(k=>{const t=deckTile(k);t.onclick=()=>{if(mine)return;write(PICK_KEY,k.id);paint();};t.disabled=!!mine;return t;}));
 };
 const quit=()=>{if(lobby!==L)return;lobby=null;L.link?.close();if(d.open)d.close();if(here())render();};
 const go=()=>{const k=chosen();if(problem(k)||!peer)return;mine={k:'ready',rules:RULES,seed:crypto.getRandomValues(new Uint32Array(1))[0],deck:{cards:[...k.cards],energy:[...k.energy]}};L.link.send(mine);paint();begin();};
 const begin=()=>{
  if(!mine||!theirs||playing)return;
  if(theirs.rules!==RULES){why='One of you has an older version of Card Clash. Refresh the page on both sides and try again.';mine=theirs=null;return paint();}
  if(deckProblem(theirs.deck)){why=peer+'’s deck isn’t allowed, so the battle can’t start.';return paint();}
  // Both players add to the seed, so neither one picks the shuffle.
  const seat=host?0:1,seed=(mine.seed^theirs.seed)>>>0,both=seat?[theirs.deck,mine.deck]:[mine.deck,theirs.deck];playing=true;mine=theirs=null;const foe=peer;d.close();
  battle=screen=openBattle({state:newBattle(seed,both),me:seat,names:seat?[foe,me]:[me,foe],flair:data.flair,timed:true,faces:both.map(k=>heroOf(k)),send:m=>L.link.send({k:'act',x:m}),
   onClose:()=>{screen=null;battle=null;playing=false;if(lobby===L&&!L.again)quit();L.again=false;},
   onOver:(s,view)=>view.result({title:s.winner===seat?'You win!':s.winner<0?'It’s a tie':foe+' wins',text:s.why==='empty'&&s.winner!==seat?'You had no Fighters left.':s.why==='empty'?foe+' had no Fighters left.':s.why==='points'?s.players[seat].points+' to '+s.players[1-seat].points+' on points.':ending(s,foe),tone:s.winner===seat?'win':'lose',buttons:[...(L.link.over||!peer?[]:[['Play again','primary',()=>{L.again=true;view.close();reopen();}]]),['Done','secondary-action',()=>view.close()]]})});
 };
 const reopen=()=>{document.body.append(d);d.addEventListener('close',closed,{once:true});paint();d.showModal();};
 const closed=()=>{if(!playing)quit();};
 L.link=new Link(code,{
  linked:name=>{peer=name;mine=theirs=null;why='';if(battle){battle.stop(-1,'broken');}paint();},
  message:m=>{if(m.k==='ready'&&m.deck&&typeof m.deck==='object'&&Number.isInteger(m.seed)){theirs=m;paint();begin();}else if(m.k==='act'&&battle)battle.receive(m.x);},
  away:()=>battle?.notice(peer+' lost connection. Waiting for them…'),back:()=>battle?.notice(''),
  gone:()=>{const seat=host?0:1;if(battle){battle.notice('');battle.stop(seat,'left');}peer='';mine=theirs=null;paint();},
  ended:text=>{why=text;peer='';if(battle){battle.notice('');battle.stop(-1,'');}paint();}
 });
 if(host)fetch('/api/saves/social/sync',{credentials:'same-origin'}).then(r=>r.json()).then(r=>{
  const list=(r.friends||[]);if(!list.length){const a=el('a','secondary-action','Add friends');a.href='?view=friends';a.dataset.hubNav='friends';a.addEventListener('click',()=>d.close());friends.append(el('p','cl-sub','Add a friend first, then come back to invite them.'),a);return;}
  friends.append(...list.sort((a,b)=>!!b.online-!!a.online).map(f=>{const b=btn('','cl-invite',async()=>{b.disabled=true;state.textContent='Inviting…';try{await matchApi('invite',{code,username:f.username});state.textContent='Invited';}catch(e){state.textContent='Invite';b.disabled=false;notice(e.message);}}),state=el('b','','Invite');b.append(el('span','cl-dot'+(f.online?' on':'')),el('span','',f.username),state);return b;}));
 }).catch(()=>friends.append(el('p','cl-sub','Your friends couldn’t be loaded. Close this and try again.')));
 d.append(el('h2','','Battle a friend'),status,friends,el('h3','','Your deck'),decks,ready,x);reopen();
}

// ---------- Deck builder ----------
function openBuilder(d){builder={id:d?.id||null,name:d?.name||'',cards:[...(d?.cards||[])],energy:[...(d?.energy||['F'])],kind:'fighter',type:'all',text:'',owned:true,saving:false,sure:false};render();scrollTo(0,0);}
const still=()=>document.documentElement.dataset.motion==='reduced';
const canUse=id=>(data.owned.get(id)||0)+(HOUSE.includes(id)?MAX_COPIES:0);
const inDeck=id=>builder.cards.filter(x=>x===id).length;
const sameName=id=>builder.cards.filter(x=>BATTLE[x].name===BATTLE[id].name).length;
function addCard(id){
 const why=builder.cards.length>=DECK_SIZE?'Your deck is full. Take a card out first.':sameName(id)>=MAX_COPIES?'Two cards named '+BATTLE[id].name+' is the limit.':inDeck(id)>=canUse(id)?'You don’t have another '+BATTLE[id].name+'.':'';
 if(why){const c=[...root.querySelectorAll('.cl-pick')].find(w=>w.dataset.id===id);if(!still())c?.animate([{translate:'0'},{translate:'-5px'},{translate:'5px'},{translate:'0'}],{duration:200});return notice(why);}
 builder.cards.push(id);paintDeck();if(still())return;
 [...root.querySelectorAll('.cl-pick')].find(w=>w.dataset.id===id)?.firstChild.animate([{scale:1},{scale:.94},{scale:1}],{duration:180});
 const at=[...root.querySelectorAll('.cl-tray-cards .cl-card')].find(c=>c.dataset.id===id);at?.scrollIntoView({block:'nearest',inline:'nearest'});at?.animate([{scale:.7,opacity:.3},{scale:1.08,opacity:1},{scale:1}],{duration:260});
}
function dropCard(id){const i=builder.cards.lastIndexOf(id);if(i>=0)builder.cards.splice(i,1);paintDeck();}
/** Fills the deck from your binder: whole evolution lines of the chosen Energy first, then useful extras. */
function autoFill(){
 const b=builder,have=id=>Math.min(MAX_COPIES,canUse(id))-inDeck(id),fits=id=>BATTLE[id].type==='N'||b.energy.includes(BATTLE[id].type),room=()=>DECK_SIZE-b.cards.length;
 const put=(id,n=MAX_COPIES)=>{while(n-->0&&room()&&have(id)>0&&sameName(id)<MAX_COPIES)b.cards.push(id);};
 const line=id=>{const l=[];for(let x=id;x;x=BATTLE[x].from)l.unshift(x);return l;},fighters=()=>b.cards.filter(id=>BATTLE[id].kind==='fighter').length;
 // Anything already in the deck gets the cards it evolves from.
 for(const id of [...new Set(b.cards)])if(BATTLE[id].stage)for(const x of line(id))put(x);
 const tops=[...data.owned.keys(),...HOUSE].filter((id,i,a)=>a.indexOf(id)===i&&BATTLE[id].kind==='fighter'&&fits(id)).filter(id=>line(id).every(x=>canUse(x)>0)).sort((x,y)=>score(y)-score(x)||x.localeCompare(y));
 for(const id of tops){if(fighters()>=11)break;for(const x of line(id))put(x);}
 for(const id of ['bfs-radio-operator','bfs-empty-mall','bfs-almond-water'])put(id);if(b.cards.some(id=>BATTLE[id].stage))put('bfs-the-office',1);
 const extra=[...data.owned.keys()].filter(id=>{const c=BATTLE[id];if(c.kind==='fighter')return false;const t=c.args.find(a=>TYPES[a]);return !t||t==='N'||b.energy.includes(t);}).sort((x,y)=>worth(y)-worth(x)||x.localeCompare(y));for(const id of extra)put(id,1);
 for(const id of HOUSE)put(id);for(const id of tops)for(const x of line(id))put(x);
 paintDeck();if(room())notice('That’s everything that fits. Open more packs or pick another Energy to fill the rest.');
}
const score=id=>{const c=BATTLE[id];return c.points*40+c.hp*.5+c.attacks.at(-1).dmg*.5+(c.ability?12:0)-c.attacks.at(-1).cost.length*8-c.stage*6-(c.type==='N'?20:0);};
const worth=id=>{const c=BATTLE[id];return {supporter:3,tool:2,item:2,place:1}[c.kind]+(['draw','power','lure','flood','candy','hp','edge'].includes(c.fx)?2:0);};
function renderBuilder(){
 const b=builder;root.replaceChildren();const head=el('header','cl-build-head'),name=el('input','cl-deck-name');name.value=b.name;name.maxLength=24;name.placeholder='Name your deck';name.setAttribute('aria-label','Deck name');name.oninput=()=>{b.name=name.value;};
 head.append(btn('← Decks','secondary-action',()=>{builder=null;render();}),name);
 const energyRow=el('div','cl-energy-pick');energyRow.setAttribute('role','group');energyRow.setAttribute('aria-label','Energy in this deck');energyRow.append(el('span','','Energy'));
 for(const t of ENERGY){const x=btn('','cl-energy-btn',()=>{if(b.energy.includes(t)){if(b.energy.length>1)b.energy=b.energy.filter(y=>y!==t);else return notice('A deck needs at least one kind of Energy.');}else if(b.energy.length>=3)return notice('Three kinds of Energy is the most a deck can have.');else b.energy.push(t);for(const y of energyRow.querySelectorAll('button'))y.setAttribute('aria-pressed',String(b.energy.includes(y.dataset.t)));paintDeck();});x.dataset.t=t;x.setAttribute('aria-pressed',String(b.energy.includes(t)));x.append(energy(t),el('span','',TYPES[t].name));energyRow.append(x);}
 const tray=el('section','cl-tray'),pool=el('section','cl-pool'),filters=el('div','cl-filters'),kind=el('select'),type=el('select'),find=el('input'),own=el('label','cl-own'),box=el('input'),grid=el('div','cl-cards cl-pool-grid');
 for(const [v,t]of [['all','Every kind'],...Object.entries(KINDS).map(([k,n])=>[k,n+'s'])])kind.append(new Option(t,v));for(const [v,t]of [['all','Every type'],...Object.entries(TYPES).map(([k,x])=>[k,x.name])])type.append(new Option(t,v));
 kind.value=b.kind;type.value=b.type;kind.setAttribute('aria-label','Kind of card');type.setAttribute('aria-label','Type');find.type='search';find.placeholder='Search cards';find.setAttribute('aria-label','Search cards');find.value=b.text;box.type='checkbox';box.checked=b.owned;own.append(box,' Only cards I have');
 const again=()=>{b.kind=kind.value;b.type=type.value;b.text=find.value;b.owned=box.checked;b.show=60;paintPool();};kind.onchange=type.onchange=box.onchange=again;find.oninput=again;filters.append(find,kind,type,own);pool.append(filters,grid);b.show=60;
 root.append(head,energyRow,tray,pool);paintDeck();
}
function paintDeck(){
 const b=builder,tray=q('.cl-tray');if(!tray)return;const why=deckProblem({cards:b.cards,energy:b.energy},data.owned),head=el('div','cl-tray-head'),save=btn(b.saving?'Saving…':'Save deck','primary',saveDeck),auto=btn('Fill it for me','secondary-action',autoFill);save.disabled=!!why||b.saving;auto.disabled=b.cards.length>=DECK_SIZE;
 const acts=el('div','cl-head-acts');if(b.cards.length)acts.append(btn('Clear','secondary-action',()=>{b.cards=[];paintDeck();}));if(b.id)acts.append(btn(b.sure?'Tap again to delete':'Delete','secondary-action',removeDeck));acts.append(auto,save);
 const count=el('div');count.append(el('strong','',b.cards.length+' / '+DECK_SIZE),el('small','',why||'Ready to battle!'));
 const mix=Object.entries(KINDS).map(([k,name])=>[name,b.cards.filter(id=>BATTLE[id].kind===k).length]).filter(x=>x[1]),tip=advice(b);if(mix.length)count.append(el('span','cl-mix',mix.map(([name,n])=>n+' '+name+(n===1?'':'s')).join(' · ')));if(tip)count.append(el('span','cl-tip',tip));head.append(count,acts);
 const list=b.cards.length?cardList(b.cards,id=>({onClick:()=>dropCard(id)})):el('p','cl-sub','Tap cards below to add them. Tap one up here to take it out.');list.classList.add('cl-tray-cards');for(const n of list.querySelectorAll?.('button')||[])n.setAttribute('aria-label','Take out '+n.getAttribute('aria-label'));
 tray.replaceChildren(head,list);paintPool();
}
/** One friendly pointer about the deck, or nothing. It never stops you from saving. */
function advice(b){
 const has=id=>b.cards.includes(id),fighters=b.cards.map(id=>BATTLE[id]).filter(c=>c.kind==='fighter');
 const stuck=fighters.find(c=>c.from&&!has(c.from));if(stuck)return stuck.name+' evolves from '+BATTLE[stuck.from].name+', which isn’t in this deck.';
 const off=fighters.find(c=>c.type!=='N'&&!b.energy.includes(c.type));if(off)return off.name+' needs '+TYPES[off.type].name+' Energy.';
 const idle=b.energy.find(t=>b.cards.length>=DECK_SIZE&&!fighters.some(c=>c.type===t));return idle?'No Fighter here uses '+TYPES[idle].name+' Energy.':'';
}
let poolKey='';
function paintPool(){
 const b=builder,grid=q('.cl-pool-grid');if(!grid)return;const text=b.text.trim().toLowerCase();
 const ids=Object.keys(BATTLE).filter(id=>{const c=BATTLE[id];return (b.kind==='all'||c.kind===b.kind)&&(b.type==='all'||c.type===b.type)&&(!b.owned||canUse(id)>0)&&(!text||(c.name+' '+(c.ability?.name||'')).toLowerCase().includes(text));}).sort(order);
 const key=JSON.stringify([ids.slice(0,b.show),b.id]);
 if(key!==poolKey||!grid.firstChild){poolKey=key;grid.replaceChildren(...ids.slice(0,b.show).map(id=>{const w=el('div','cl-pick'),card=battleCard(id,{flags:data.flair.get(id)||0,onClick:()=>addCard(id)}),look=btn('Look','cl-look',()=>zoom(id,evolution(id)));w.dataset.id=id;look.setAttribute('aria-label','Look at '+BATTLE[id].name);w.append(card,look,el('span','cl-have'));return w;}));
  if(ids.length>b.show)grid.append(btn('Show more','secondary-action cl-more',()=>{b.show+=60;paintPool();}));if(!ids.length)grid.append(el('p','cl-sub',b.owned?'Nothing here yet. Open some packs in Trading Cards, or untick “Only cards I have”.':'No cards match.'));}
 for(const w of grid.querySelectorAll('.cl-pick')){const id=w.dataset.id,have=canUse(id),n=inDeck(id);w.classList.toggle('none',!have);w.classList.toggle('used',n>0);w.querySelector('.cl-have').textContent=n?n+' in deck':have?'×'+Math.min(99,have):'Not owned';}
}
/** Where a card sits in its evolution line. */
function evolution(id){const c=BATTLE[id],box=el('div','cl-actions');if(data.wishes)box.append(wishButton(id,data.wishes.has(id),list=>{data.wishes=new Set(list);}));if(c.kind!=='fighter')return box;const next=Object.values(BATTLE).filter(x=>x.from===id).map(x=>x.name);if(c.from)box.append(el('p','cl-note','Evolves from '+BATTLE[c.from].name+' (you have '+canUse(c.from)+').'));if(next.length)box.append(el('p','cl-note','Evolves into '+next.join(' or ')+'.'));box.append(el('p','cl-note','From the '+PACKS.find(p=>p.id===CARD[id].pack).name+'.'));return box;}
async function saveDeck(){
 const b=builder;if(b.saving)return;b.saving=true;paintDeck();
 try{const r=await account.saveDeck(b.id,b.name,{cards:b.cards,energy:b.energy});take(r);write(PICK_KEY,r.saved);builder=null;render();scrollTo(0,0);notice('Deck saved. It’s ready to play.');}
 catch(e){notice(e.message);b.saving=false;if(builder===b)paintDeck();}
}
async function removeDeck(){const b=builder;if(!b.sure){b.sure=true;paintDeck();setTimeout(()=>{b.sure=false;if(builder===b)paintDeck();},3000);return;}try{take(await account.deleteDeck(b.id));builder=null;render();notice('Deck deleted.');}catch(e){notice(e.message);}}

// ---------- How to play ----------
function teach(first=false){
 const d=dialog('cl-teach','How to play'),list=el('ol'),row=el('div','cl-ask-row');
 for(const [a,b]of [['Goal','Score 3 points. Knocking out a Fighter scores 1, an Apex Fighter scores 2 and an Apex Prime scores 3. You also win if your opponent has no Fighters left.'],
  ['Set up','Put one Basic Fighter in the Active spot and up to three on your Bench. Only the Active Fighter battles.'],
  ['Energy','Each turn you get one Energy to attach to a Fighter. Whoever goes first doesn’t get one on their first turn.'],
  ['Your cards','Play as many Basics, Items and Tools as you like, but only one Supporter and one Place each turn. Fighters evolve from the turn after they’re played.'],
  ['Attack','Tap your Active Fighter and pick an attack it has the Energy for. Attacking ends your turn. Hitting a weakness does 20 more.'],
  ['Retreat','Once a turn, discard Energy to swap your Active Fighter with one on your Bench.'],
  ['Conditions','Poison does 10 and Burn does 20 between turns. Asleep and Paralyzed Fighters can’t attack or retreat. Confused ones need heads to attack.']]){const li=el('li');li.append(el('b','',a),el('span','',b));list.append(li);}
 const go=btn(first?'Let’s play':'Got it','primary',()=>d.close());row.append(go);d.append(el('h2','','How to play'),list,row);document.body.append(d);d.showModal();return new Promise(r=>d.addEventListener('close',r,{once:true}));
}
