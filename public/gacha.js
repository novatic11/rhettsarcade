// Gacha page: the three packs on sale with their flagships, the opening show, and your pets.
import {account} from './account.js';
import {GACHA_PACK,GACHA_PACKS,PET,PETS,PET_TIERS,PET_TIER_KEYS,GUARANTEE,packPets,packsNow,petPrice,FUSE_COUNT,FUSE_INTO,fusePool,pullPrice,nextPackChange} from './gacha-model.js';
import {GEM_CAP} from './cards-model.js';
import {petSVG,keysSVG,capsuleSVG,lockSVG,bigKeySVG} from './pets-art.js';
import {liveGems,setWallet,loadGems,gemIcon,gemCounter,walletArea,onGems,tickGems} from './gems.js';
import {playScene} from './gacha-scenes.js';
import {SETTINGS_KEY,readJSON} from './arcade-model.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const btn=(text,cls,action)=>{const b=el('button',cls,text);b.type='button';if(action)b.onclick=action;return b;};
const svg=(html,cls)=>{const s=el('span',cls);s.innerHTML=html;s.setAttribute('aria-hidden','true');return s;};
const n=v=>Math.floor(v).toLocaleString();
const reduced=()=>document.documentElement.dataset.motion==='reduced';
const wait=ms=>new Promise(r=>setTimeout(r,reduced()?Math.min(ms,80):ms));
const notice=text=>window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:text}));
const rank=id=>PET_TIERS[PET[id].tier].rank;
const pct=v=>(v*100).toFixed(v<.01?2:v<.1?2:1).replace(/\.?0+$/,'')+'%';
const signedIn=()=>account.state.status==='ready'&&!!account.state.profile;

let root=null,timer=0,loading=null,busy=false,tab=null,show='mine';
let data={who:null,status:'idle',pets:[],equipped:null,misses:0,packs:null,error:''},skew=0;
const now=()=>Date.now()+skew;
const here=()=>!!root?.classList.contains('gacha-page');
const packs=()=>packsNow(now());

// ---------- Sound (synthesized, follows the arcade master volume) ----------
let audio=null;
function sound(kind,r=0){
 try{
  const vol=(readJSON(localStorage,SETTINGS_KEY)?.volume??1)*.24;if(vol<=.001)return;
  audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,out=audio.createGain();out.gain.value=vol;out.connect(audio.destination);
  const tone=(f,at,len,type='sine',g=.5,to=0)=>{const o=audio.createOscillator(),e=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);if(to)o.frequency.exponentialRampToValueAtTime(to,t+at+len);e.gain.setValueAtTime(0,t+at);e.gain.linearRampToValueAtTime(g,t+at+.008);e.gain.exponentialRampToValueAtTime(.001,t+at+len);o.connect(e);e.connect(out);o.start(t+at);o.stop(t+at+len+.05);};
  const noise=(at,len,freq,g,type='bandpass',to=0)=>{const b=audio.createBuffer(1,Math.ceil(audio.sampleRate*len),audio.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1)*(1-i/d.length)**1.6;const s=audio.createBufferSource(),f=audio.createBiquadFilter(),e=audio.createGain();f.type=type;f.frequency.setValueAtTime(freq,t+at);if(to)f.frequency.exponentialRampToValueAtTime(to,t+at+len);e.gain.value=g;s.buffer=b;s.connect(f);f.connect(e);e.connect(out);s.start(t+at);};
  if(typeof kind==='function')kind(tone,noise);
  else if(kind==='keys')for(let i=0;i<9;i++)tone(3000+Math.random()*3600,i*.055+Math.random()*.03,.09+Math.random()*.12,'triangle',.13+Math.random()*.1);
  else if(kind==='drop'){tone(700,0,.28,'sine',.16,180);noise(.26,.16,260,.9,'lowpass');tone(110,.26,.22,'sine',.9,55);tone(130,.5,.12,'sine',.4,70);}
  else if(kind==='thud'){noise(0,.1,340,.6,'lowpass');tone(150+Math.random()*50,0,.13,'sine',.6,70);}
  else if(kind==='turn'){for(let i=0;i<4;i++)noise(i*.045,.03,2600+r*300,.8);tone(200+r*70,.02,.2,'square',.12,300+r*110);tone(520*2**(r/6),.1,.3,'triangle',.35);}
  else if(kind==='rise'){noise(0,.95,300,.5,'bandpass',5200);tone(110,0,.95,'sawtooth',.13,880);tone(165,0,.95,'triangle',.2,1320);}
  else if(kind==='pop'){noise(0,.3,1800,.9,'bandpass',500);tone(90,0,.35,'sine',1,40);const c=[523,659,784,1047,1319,1568,2093,2637];for(let i=0;i<=Math.min(r+1,7);i++)tone(c[i],.05+i*.055,.35+r*.09,r>=4?'triangle':'sine',.34);if(r>=3)noise(.05,.7,6200,.22,'highpass');}
  else if(kind==='godly'){noise(0,1.4,900,1,'lowpass',120);tone(55,0,1.6,'sine',1,32);[261.6,329.6,392,523.3,659.3,784].forEach((f,i)=>{tone(f,.05+i*.02,2.6,'sawtooth',.075);tone(f*2,.1+i*.09,2.2,'triangle',.2);});[1047,1319,1568,2093,2637,3136].forEach((f,i)=>tone(f,.5+i*.09,.9,'sine',.24));for(let i=0;i<16;i++)tone(3200+Math.random()*3400,.9+i*.07,.16,'triangle',.1);}
  else if(kind==='tick')tone(1100,0,.06,'triangle',.3);
  else if(kind==='sell'){tone(1200,0,.1,'square',.16);tone(1600,.06,.12,'square',.13);noise(.02,.14,5200,.25,'highpass');}
  else if(kind==='equip'){tone(660,0,.12,'triangle',.4);tone(990,.09,.2,'triangle',.4);}
 }catch{}
}

// ---------- Data ----------
function sameProfile(){const who=signedIn()?account.state.profile.username:null;if(who!==data.who)data={who,status:'idle',pets:[],equipped:null,misses:0,packs:null,error:''};}
function take(r){if(r.serverNow)skew=r.serverNow-Date.now();setWallet(r.wallet,r.serverNow);if(r.pets){data.pets=r.pets;data.equipped=r.equipped;data.misses=r.misses;}data.status='ready';}
function load(){
 if(loading)return loading;const who=data.who;data.status='loading';
 return loading=account.gacha().then(r=>{if(who===data.who)take(r);}).catch(e=>{if(who===data.who){data.status='error';data.error=e.message;}}).finally(()=>{loading=null;if(here()&&!busy)render();});
}
export function gachaAccountChanged(){if(here()&&!busy)render();}
export function renderGacha(options){root=options.root;render();}
document.addEventListener('click',e=>{const a=e.target.closest('[data-hub-nav=gacha]');if(a)tab=a.dataset.gachaTab==='pets'?'pets':null;},true);
onGems(()=>{if(here())paintButtons();});

/** Sign-in panel for the Gem Arcade's pages. */
export function accountGate(title,text){
 const s=account.state,named=s.status==='nameless',box=el('div','ga-gate'),copy=el('div'),actions=el('div','tc-gate-actions');
 copy.append(el('strong','',named?'Choose a username to start playing.':s.status==='loading'?'Checking your account…':title),el('p','',text));
 if(named){const a=el('a','primary','Choose username');a.href='?view=profile';a.dataset.hubNav='profile';actions.append(a);}
 else if(s.status!=='loading')actions.append(btn(s.status==='reconnect'?'Enter my password':'Sign in','primary',()=>window.arcadeSaves?.open('load',{fromProfile:true})),btn('Make an account','secondary-action',()=>window.arcadeSaves?.open('claim',{fromProfile:true})));
 box.append(svg(keysSVG('#ff5bb0'),'ga-gate-keys'),copy,actions);return box;
}

// ---------- Page ----------
function clock(){const s=Math.max(0,Math.ceil((nextPackChange(now())-now())/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+' hr '+m+' min':m?m+' min '+s%60+' s':s+' s';}
let shownDay='';
function render(){
 clearInterval(timer);root.replaceChildren();root.classList.add('gacha-page');sameProfile();
 if(data.who&&data.status==='idle')load();
 const today=packs();shownDay=today.join();if(tab!=='pets'&&!today.includes(tab))tab=today[0];
 const machine=el('section','ga-machine');machine.setAttribute('aria-label','Gacha');
 const rail=el('div','ga-rail');rail.setAttribute('role','tablist');rail.setAttribute('aria-label','Packs on sale and your pets');
 const go=id=>{if(tab===id)return;tab=id;sound('tick');render();root.querySelector('.ga-tab[aria-selected=true]')?.focus({preventScroll:true});};
 for(const id of [...today,'pets']){
  const p=GACHA_PACK[id],b=btn('','ga-tab'+(p?'':' ga-tab-pets'),()=>go(id));b.setAttribute('role','tab');b.setAttribute('aria-selected',String(tab===id));b.tabIndex=tab===id?0:-1;
  if(p){b.style.setProperty('--a',p.colors[0]);b.style.setProperty('--b',p.colors[1]);b.append(svg(petSVG(p.flagships[1].id,{shine:false}),'ga-tab-art pet-still'),el('span','',p.name));}
  else b.append(svg('<svg viewBox="0 0 48 48"><path d="M8 17h32v22a4 4 0 0 1-4 4H12a4 4 0 0 1-4-4z" fill="#ff9ad0" stroke="#1b1a2b" stroke-width="3"/><path d="M6 10h36v9H6z" fill="#ffd34a" stroke="#1b1a2b" stroke-width="3" stroke-linejoin="round"/><circle cx="24" cy="31" r="5" fill="#fff" stroke="#1b1a2b" stroke-width="3"/><circle cx="16.500" cy="26" r="2.500" fill="#fff"/><circle cx="24" cy="23.500" r="2.500" fill="#fff"/><circle cx="31.500" cy="26" r="2.500" fill="#fff"/></svg>'.replaceAll('.500','.5'),'ga-tab-art'),el('span','','My pets'));
  rail.append(b);
 }
 rail.onkeydown=e=>{const step={ArrowDown:1,ArrowRight:1,ArrowUp:-1,ArrowLeft:-1}[e.key];if(!step)return;e.preventDefault();const all=[...today,'pets'];go(all[(all.indexOf(tab)+step+all.length)%all.length]);};
 const view=el('div','ga-view');view.setAttribute('role','tabpanel');
 const top=el('div','ga-top'),time=el('span','ga-clock');time.append(svg('<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.4"/><path d="M12 7v5.400l3.400 2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'.replace('5.400','5.4').replace('3.400','3.4')),el('b','',clock()));time.title='New packs at noon and midnight Central Time';
 top.append(time);
 if(data.who){const purse=btn('','ga-purse',gemDialog);purse.append(gemCounter(),el('i','','+'));purse.setAttribute('aria-label','Your Gems. Get more');top.append(purse);}
 view.append(top);tab==='pets'?petsView(view):packView(view,GACHA_PACK[tab]);
 machine.append(rail,view);
 const p=GACHA_PACK[tab]||{colors:['#ff7ab8','#ffd34a','#2a1236']};machine.style.setProperty('--a',p.colors[0]);machine.style.setProperty('--b',p.colors[1]);machine.style.setProperty('--c',p.colors[2]);
 const h=el('h1','ga-sr','Gacha');root.append(h,machine);
 if(!data.who)root.append(accountGate('The Gacha needs an account.','You start with '+n(GEM_CAP)+' Gems. That’s enough for '+Math.floor(GEM_CAP/pullPrice(1))+' capsules.'));
 else if(data.status==='error'){const e=el('div','ga-gate'),c=el('div');c.append(el('strong','',data.error||'Your pets could not be loaded.'));e.append(c,btn('Try again','primary',()=>{data.status='idle';render();}));root.append(e);}
 paintButtons();tickGems();
 timer=setInterval(()=>{if(!here()){clearInterval(timer);return;}time.lastChild.textContent=clock();if(!busy&&packs().join()!==shownDay){notice('New Gacha packs are in!');tab=tab==='pets'?tab:null;render();}},1000);
}
function flagship(pet,main){
 const box=el('div','ga-flag '+(main?'ga-main':'ga-second')),stand=btn('','ga-flag-pet',()=>{sound('keys');box.classList.remove('ga-jingle');void box.offsetWidth;box.classList.add('ga-jingle');});
 stand.setAttribute('aria-label',pet.name+', Godly, '+pct(pet.odds)+' chance. Jingle the keys');
 stand.append(el('i','ga-rays'),svg(petSVG(pet.id),'ga-flag-art'),svg(keysSVG(main?'#ff5bb0':'#5ac8ff'),'ga-charm'));
 for(let i=0;i<6;i++){const s=el('i','ga-glint');s.style.cssText=`--x:${8+i*37%86}%;--y:${6+i*53%80}%;--d:${(i*.47)%2.6}s`;stand.append(s);}
 const tag=el('div','ga-ribbon');tag.append(el('span','ga-godly','Godly'),el('strong','',pet.name),el('small','',pet.game+' · '+pct(pet.odds)));
 box.append(stand,tag);return box;
}
function packView(view,pack){
 const [second,main]=pack.flagships.map(f=>PET[f.id]);
 const title=el('div','ga-title');title.append(el('h2','',pack.name),el('p','',pack.tag),el('span','ga-chance','2 flagships · +'+PET_TIERS.g.boost+'% Tokens each'));
 const sparks=el('div','ga-sparks');sparks.setAttribute('aria-hidden','true');for(let i=0;i<16;i++){const s=el('i');s.style.cssText=`--x:${i*61%100}%;--d:${(i*.73)%7}s;--s:${3+i%4*2}px`;sparks.append(s);}
 view.prepend(sparks);
 const line=el('div','ga-line');line.setAttribute('aria-label','Also in this pack');
 for(const p of packPets(pack.id).filter(p=>!p.flagship)){const own=data.pets.some(x=>x[0]===p.id),b=btn('','ga-mini pet-still'+(own?' ga-own':''),()=>petDialog(p.id));b.style.setProperty('--tier',PET_TIERS[p.tier].color);b.innerHTML=petSVG(p.id);b.title=p.name+' · '+PET_TIERS[p.tier].name;b.setAttribute('aria-label',p.name+', '+PET_TIERS[p.tier].name+(own?', in your pets':''));line.append(b);}
 const side=btn('Probabilities','ga-odds-btn',()=>oddsDialog(pack));
 const bar=el('div','ga-bottom'),pity=el('div','ga-pity'),left=GUARANTEE-data.misses;
 pity.append(el('span','',data.who?(left<=1?'Your next pull is a flagship!':'Flagship guaranteed within '+n(left)+' pulls'):'A flagship is guaranteed within '+n(GUARANTEE)+' pulls'));
 const meter=el('div','ga-meter'),fill=el('i');fill.style.width=data.misses/GUARANTEE*100+'%';meter.append(fill,el('b','',n(data.misses)+' / '+n(GUARANTEE)));pity.append(meter);
 const draw=count=>{const b=btn('','ga-draw ga-draw-'+count,()=>pull(pack.id,count));b.dataset.price=pullPrice(count);b.append(el('strong','','Draw '+count));const c=el('span');c.append(gemIcon(),document.createTextNode(n(pullPrice(count))));b.append(c);return b;};
 const draws=el('div','ga-draws');draws.append(draw(1),draw(5));bar.append(pity,draws);
 view.append(title,side,flagship(second,false),flagship(main,true),line,bar);
}
function paintButtons(){
 for(const b of root.querySelectorAll('.ga-draw')){const price=+b.dataset.price,short=data.who&&data.status==='ready'&&liveGems()<price;b.disabled=!data.who||data.status!=='ready'||busy;b.classList.toggle('ga-short',!!short);b.title=!data.who?'Sign in to draw':short?'You need '+n(price-liveGems())+' more Gems':'';}
}
function gemDialog(){const d=dialog('YOUR GEMS','Get more Gems','ga-gems');d.body.append(walletArea(),el('p','ga-note','Gems refill on their own, up to '+n(GEM_CAP)+' over five hours. You can also sell spare trading cards for Gems.'));d.open();tickGems();}
function dialog(kicker,title,cls=''){
 const d=el('dialog','ga-dialog '+cls),head=el('header','dialog-heading'),c=el('div'),x=btn('×','dialog-close',()=>d.close()),body=el('div','ga-dialog-body');x.setAttribute('aria-label','Close');
 c.append(el('p','eyebrow',kicker),el('h2','',title));head.append(c,x);d.append(head,body);d.setAttribute('aria-label',title);d.addEventListener('click',e=>{if(e.target===d)d.close();});d.addEventListener('close',()=>d.remove());
 return {node:d,body,open(){document.body.append(d);d.showModal();},close(){d.close();}};
}
function oddsDialog(pack){
 const d=dialog('PROBABILITIES',pack.name,'ga-odds');
 for(const t of [...PET_TIER_KEYS].reverse()){
  const tier=PET_TIERS[t],list=packPets(pack.id).filter(p=>p.tier===t).sort((a,b)=>a.odds-b.odds),box=el('section');box.style.setProperty('--tier',tier.color);
  const h=el('h3');h.append(el('span','',tier.name),el('small','','+'+tier.boost+'% Tokens'),el('b','',pct(tier.odds)));box.append(h);
  for(const p of list){const row=el('div','ga-odds-row');row.append(svg(petSVG(p.id,{shine:false}),'pet-still'),el('span','',p.name),el('b','',pct(p.odds)));box.append(row);}
  d.body.append(box);
 }
 d.body.append(el('p','ga-note','These are the odds for every single pull, in a Draw 1 or a Draw 5. If you reach '+n(GUARANTEE)+' pulls without a flagship, that pull is one for sure. The count carries over between packs and starts again when you get one.'));d.open();
}

// ---------- My pets ----------
function petsView(view){
 const mine=new Map(data.pets.map(([id,copies])=>[id,copies])),wrap=el('div','ga-pets'),eq=data.equipped&&PET[data.equipped],hero=el('div','ga-hero');
 if(eq){hero.style.setProperty('--tier',PET_TIERS[eq.tier].color);const c=el('div');c.append(el('small','','Equipped'),el('strong','',eq.name),el('span','','+'+eq.boost+'% Tokens from quests, achievements and bonuses'));hero.append(svg(petSVG(eq.id),'ga-hero-art'),c,btn('Unequip','ga-plain',()=>equip(null)));}
 else{const c=el('div');c.append(el('small','','No pet equipped'),el('strong','',mine.size?'Pick a pet to bring along':'Your first pet is one pull away'),el('span','','The equipped pet adds its bonus to the Tokens you earn.'));hero.append(svg(keysSVG(),'ga-hero-keys'),c);}
 const bar=el('div','ga-pets-bar');bar.append(el('strong','',mine.size+' of '+PETS.length+' pets'));
 const pick=el('div','ga-toggle');for(const [k,label]of [['mine','Mine'],['all','All pets']]){const b=btn(label,'',()=>{show=k;render();});b.setAttribute('aria-pressed',String(show===k));pick.append(b);}
 const side=el('div','ga-pets-side');if(mine.size){const f=btn('Fuse pets','ga-plain ga-fuse-open',()=>fuseDialog());if(canFuse()){f.classList.add('can');f.title='You have enough spares to fuse';}side.append(f);}if(data.pets.some(p=>p[1]>1))side.append(btn('Sell duplicates','ga-plain',sellDuplicates));side.append(pick);bar.append(side);wrap.append(hero,bar);
 const cell=pet=>{const copies=mine.get(pet.id)||0,b=btn('','ga-cell pet-still'+(copies?'':' ga-missing')+(data.equipped===pet.id?' ga-on':'')+(pet.flagship?' ga-cell-g':''),()=>petDialog(pet.id));b.style.setProperty('--tier',PET_TIERS[pet.tier].color);
  b.append(svg(petSVG(pet.id,{shine:false}),'ga-cell-art'),el('strong','',copies?pet.name:'???'),el('small','',PET_TIERS[pet.tier].name+' · +'+pet.boost+'%'));if(copies>1)b.append(el('i','ga-count','×'+copies));if(data.equipped===pet.id)b.append(el('i','ga-eq','Equipped'));b.setAttribute('aria-label',(copies?pet.name:'Not found yet')+', '+PET_TIERS[pet.tier].name+', +'+pet.boost+'% Tokens'+(copies>1?', '+copies+' copies':'')+(data.equipped===pet.id?', equipped':''));return b;};
 const order=(a,b)=>PET_TIERS[b.tier].rank-PET_TIERS[a.tier].rank||a.name.localeCompare(b.name);
 if(data.who&&data.status!=='ready')wrap.append(el('p','ga-note',data.status==='error'?data.error:'Waking everyone up…'));
 else if(show==='mine'){
  if(!mine.size)wrap.append(el('p','ga-note','Nobody here yet. Choose a pack on the left and draw.'));
  else{const grid=el('div','ga-grid');grid.append(...[...mine.keys()].map(id=>PET[id]).sort(order).map(cell));wrap.append(grid);}
 }else for(const p of GACHA_PACKS){const list=packPets(p.id).sort(order),grid=el('div','ga-grid'),h=el('h3','ga-pack-name');h.append(el('span','',p.name),el('small','',list.filter(x=>mine.has(x.id)).length+' / '+list.length+(packs().includes(p.id)?' · here now':'')));grid.append(...list.map(cell));wrap.append(h,grid);}
 view.append(wrap);
}
const tokenText=v=>n(v)+(v===1?' Token':' Tokens');
function petDialog(id){
 const pet=PET[id],tier=PET_TIERS[pet.tier],own=data.pets.find(p=>p[0]===id),d=dialog(tier.name.toUpperCase(),pet.name,'ga-pet-dialog');d.node.style.setProperty('--tier',tier.color);
 d.body.append(svg(petSVG(id),'ga-pet-big'),el('p','ga-pet-line',pet.line));
 const facts=el('div','ga-facts');for(const [k,v]of [['From',pet.game],[pet.packs.length>1?'Packs':'Pack',pet.packs.map(p=>GACHA_PACK[p].name).join(', ')],['Chance',pct(pet.odds)],['Sells for',n(petPrice(id,'gems'))+' Gems or '+tokenText(petPrice(id,'tokens'))],['Bonus','+'+pet.boost+'% Tokens'],['You have',own?'×'+own[1]:'None yet']]){const f=el('div');f.append(el('span','',k),el('b','',v));facts.append(f);}d.body.append(facts);
 if(own){const on=data.equipped===id;d.body.append(btn(on?'Unequip':'Equip','primary',async e=>{e.currentTarget.disabled=true;await equip(on?null:id);d.close();}),sellBox(id,own[1],()=>d.close()));}
 d.open();
}
/** Sell buttons for one pet. Each one asks before anything is sold. */
function sellBox(id,copies,done){
 const box=el('div','ga-sell'),offer=(count,currency,label)=>{const total=petPrice(id,currency)*count,b=btn('','ga-plain',()=>ask(count,currency,total));b.append(document.createTextNode(label+' for '));if(currency==='gems')b.append(gemIcon(),document.createTextNode(n(total)));else b.append(document.createTextNode(tokenText(total)));b.setAttribute('aria-label',label+' for '+(currency==='gems'?n(total)+' Gems':tokenText(total)));return b;};
 const menu=()=>{box.replaceChildren(offer(1,'gems','Sell 1'),offer(1,'tokens','Sell 1'));if(copies>2)box.append(offer(copies-1,'gems','Sell '+(copies-1)+' extra'),offer(copies-1,'tokens','Sell '+(copies-1)+' extra'));};
 const ask=(count,currency,total)=>{
  const last=count===copies,text='Sell '+(count===1?PET[id].name+(last?', your only copy,':''):count+' extra copies')+' for '+(currency==='gems'?n(total)+' Gems':tokenText(total))+'?'+(last&&data.equipped===id?' It’s equipped, so you’ll lose its bonus.':'');
  const yes=btn('Yes, sell','primary',async()=>{yes.disabled=no.disabled=true;if(await sellPets([[id,count]],currency))done();else menu();}),no=btn('Cancel','ga-plain',()=>{menu();box.firstChild.focus();});
  box.replaceChildren(el('p','',text),yes,no);no.focus();
 };
 menu();return box;
}
/** Keeps one of every pet and sells the rest. */
function sellDuplicates(){
 const extra=data.pets.filter(p=>p[1]>1).map(([id,copies])=>[id,copies-1]);if(!extra.length)return;
 const total=c=>extra.reduce((a,[id,count])=>a+petPrice(id,c)*count,0),count=extra.reduce((a,p)=>a+p[1],0),d=dialog('MY PETS','Sell duplicates','ga-dupes'),row=el('div','ga-sell');
 const go=async currency=>{for(const b of row.children)b.disabled=true;if(await sellPets(extra,currency))d.close();else for(const b of row.children)b.disabled=false;};
 const g=btn('','primary',()=>go('gems'));g.append(document.createTextNode('Sell for '),gemIcon(),document.createTextNode(n(total('gems'))));g.setAttribute('aria-label','Sell for '+n(total('gems'))+' Gems');row.append(g,btn('Sell for '+tokenText(total('tokens')),'primary',()=>go('tokens')));
 const list=el('div','ga-dupe-list');for(const [id,c]of extra){const r=el('div','ga-odds-row');r.append(svg(petSVG(id,{shine:false}),'pet-still'),el('span','',PET[id].name),el('b','','×'+c));list.append(r);}
 d.body.append(el('p','ga-note','You keep one of every pet and sell the other '+(count===1?'one.':n(count)+'.')),list,row);d.open();
}
// ---------- Fusion ----------
const FUSION={id:'fusion',name:'Pet Fusion',colors:['#b26bff','#5af0ff','#1a0b33'],fusion:true};
/** Spare pets of one rarity: [[id,spares],…]. The first copy of each pet is never a spare. */
const spares=tier=>data.pets.filter(([id,copies])=>copies>1&&PET[id].tier===tier).map(([id,copies])=>[id,copies-1]).sort((a,b)=>b[1]-a[1]||PET[a[0]].name.localeCompare(PET[b[0]].name));
const spareCount=tier=>spares(tier).reduce((a,p)=>a+p[1],0);
const canFuse=()=>Object.keys(FUSE_INTO).find(t=>spareCount(t)>=FUSE_COUNT);
function fuseDialog(){
 const d=dialog('MY PETS','Pet fusion','ga-fuse'),tiers=Object.keys(FUSE_INTO);let tier=canFuse()||tiers.find(t=>spareCount(t))||tiers[0],used=[],shown=0,ghost=0;
 const pick=el('div','ga-fuse-tiers'),slots=el('div','ga-fuse-slots'),status=el('p','ga-note'),grid=el('div','ga-fuse-grid'),row=el('div','ga-sell');status.setAttribute('role','status');pick.setAttribute('role','group');pick.setAttribute('aria-label','Rarity to fuse');
 const left=(id,have)=>have-used.filter(x=>x===id).length;
 const auto=btn('Pick for me','secondary-action',()=>{for(const [id,have]of spares(tier))while(used.length<FUSE_COUNT&&left(id,have)>0)used.push(id);sound('tick');paint();fuse.focus();});
 const fuse=btn('Fuse','primary',async()=>{
  if(busy||used.length!==FUSE_COUNT)return;const from=[...used],count={};for(const id of from)count[id]=(count[id]||0)+1;
  busy=true;fuse.disabled=auto.disabled=true;
  try{const r=await account.fusePets(Object.entries(count));take(r);d.close();opening(FUSION,[r.fused],from);}
  catch(e){notice(e.message);busy=false;if(e.status===409){data.status='idle';d.close();if(here())render();}else paint();}
 });
 for(const t of tiers){const b=btn('','',()=>{tier=t;used=[];sound('tick');paint();});b.dataset.t=t;b.style.setProperty('--tier',PET_TIERS[t].color);b.append(el('b','',PET_TIERS[t].name),el('small','',(c=>c===1?'1 spare':c+' spares')(spareCount(t))));pick.append(b);}
 function paint(){
  const next=PET_TIERS[FUSE_INTO[tier]],list=spares(tier),total=spareCount(tier);
  for(const b of pick.children)b.setAttribute('aria-pressed',String(b.dataset.t===tier));
  slots.replaceChildren(...Array.from({length:FUSE_COUNT},(_,i)=>{const id=used[i];if(!id)return el('span','ga-fuse-slot');const b=btn('','ga-fuse-slot pet-still',()=>{used.splice(i,1);sound('tick');paint();});b.style.setProperty('--tier',PET_TIERS[tier].color);b.innerHTML=petSVG(id,{shine:false});b.setAttribute('aria-label','Take out '+PET[id].name);b.title='Take out '+PET[id].name;return b;}));
  if(used.length>shown)[...slots.children].slice(shown,used.length).forEach((x,i)=>{x.classList.add('in');x.style.animationDelay=i*45+'ms';});shown=used.length;
  const arrow=el('span','ga-fuse-arrow','→'),result=el('span','ga-fuse-slot ga-fuse-result','?');arrow.setAttribute('aria-hidden','true');result.style.setProperty('--tier',next.color);result.title='A random '+next.name+' pet';slots.append(arrow,result);clearInterval(ghost);
  // Once it's ready, the last slot flicks through the outlines of what could come out.
  if(used.length===FUSE_COUNT){result.classList.add('ready');if(!reduced()){const pool=fusePool(tier);let last='';const flick=()=>{const p=pool.filter(x=>x.id!==last)[Math.floor(Math.random()*(pool.length-1))];if(!p)return;last=p.id;result.innerHTML=petSVG(p.id,{shine:false});};flick();ghost=setInterval(()=>{if(!result.isConnected)return clearInterval(ghost);if(!document.hidden)flick();},420);}}
  grid.replaceChildren(...list.map(([id,have])=>{const l=left(id,have),b=btn('','ga-fuse-pet pet-still',()=>{if(used.length>=FUSE_COUNT)return;used.push(id);sound('tick');paint();[...grid.children].find(x=>x.dataset.id===id&&!x.disabled)?.focus();});b.dataset.id=id;b.disabled=!l||used.length>=FUSE_COUNT;b.style.setProperty('--tier',PET_TIERS[tier].color);b.append(svg(petSVG(id,{shine:false})),el('span','',PET[id].name),el('i','ga-count','×'+l));b.title='Add '+PET[id].name;b.setAttribute('aria-label','Add '+PET[id].name+', '+l+(l===1?' spare':' spares')+' left');return b;}));
  status.textContent=total<FUSE_COUNT?'You need '+FUSE_COUNT+' spare '+PET_TIERS[tier].name+' pets. You have '+total+'.':used.length<FUSE_COUNT?'Pick '+(FUSE_COUNT-used.length)+' more.':'Ready! These five become one random '+next.name+' pet.';
  fuse.classList.toggle('ready',used.length===FUSE_COUNT);fuse.disabled=used.length!==FUSE_COUNT;auto.disabled=total<FUSE_COUNT||used.length===FUSE_COUNT;
 }
 row.append(auto,fuse);d.body.append(el('p','ga-note','Five spare pets of one rarity become one random pet of the next rarity. You always keep one of each. Fusion goes up to Epic.'),pick,slots,status,grid,row);paint();d.open();
}
async function sellPets(pets,currency){
 if(busy)return false;busy=true;
 try{const r=await account.sellPets(pets,currency);take(r);sound('sell');const c=pets.reduce((a,p)=>a+p[1],0);notice('Sold '+(c===1?PET[pets[0][0]].name:n(c)+' pets')+' for '+(r.gems?n(r.gems)+' Gems.':tokenText(r.tokens)+'.'));return true;}
 catch(e){notice(e.message);if(e.status===409)data.status='idle';return false;}
 finally{busy=false;if(here())render();}
}
async function equip(id){
 if(busy)return false;busy=true;
 try{const r=await account.equipPet(id);data.equipped=r.equipped;sound('equip');notice(id?PET[id].name+' equipped: +'+PET[id].boost+'% Tokens.':'Pet unequipped.');return true;}
 catch(e){notice(e.message);return false;}
 finally{busy=false;if(here())render();}
}

// ---------- Drawing ----------
async function pull(packId,count){
 if(busy)return;const price=pullPrice(count);
 if(liveGems()<price){notice('You need '+n(price-liveGems())+' more Gems.');gemDialog();return;}
 busy=true;paintButtons();sound('keys');let r;
 try{r=await account.pullPets(packId,count);}
 catch(e){notice(e.message);busy=false;if(e.status===409||e.status===410||e.status===402)data.status='idle';if(here())render();return;}
 take(r);opening(GACHA_PACK[packId],r.pulled);
}
/** Confetti and sparks on one canvas above the stage. */
function particles(host){
 const c=el('canvas','ga-fx'),x=c.getContext('2d'),list=[];let raf=0,last=0;host.append(c);
 const size=()=>{const k=Math.min(2,devicePixelRatio||1);c.width=innerWidth*k;c.height=innerHeight*k;x.setTransform(k,0,0,k,0,0);};size();addEventListener('resize',size);
 const step=t=>{const dt=Math.min(.04,(t-last)/1000||.016);last=t;x.clearRect(0,0,innerWidth,innerHeight);
  for(let i=list.length-1;i>=0;i--){const p=list[i];p.life-=dt;if(p.life<=0){list.splice(i,1);continue;}p.vy+=p.g*dt;p.vx*=1-1.3*dt;p.vy*=1-.5*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;x.save();x.globalAlpha=Math.min(1,p.life*2);x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;
   if(p.k==='star'){x.beginPath();for(let j=0;j<8;j++){const a=j*Math.PI/4,q=j%2?p.s*.35:p.s;x.lineTo(Math.cos(a)*q,Math.sin(a)*q);}x.fill();}
   else if(p.k==='key'){x.lineWidth=p.s*.3;x.strokeStyle=p.c;x.beginPath();x.arc(0,-p.s*.8,p.s*.5,0,7);x.stroke();x.fillRect(-p.s*.14,-p.s*.3,p.s*.28,p.s*1.7);x.fillRect(0,p.s*.8,p.s*.55,p.s*.22);x.fillRect(0,p.s*1.15,p.s*.42,p.s*.22);}
   else x.fillRect(-p.s/2,-p.s/4,p.s,p.s/2);x.restore();}
  raf=list.length?requestAnimationFrame(step):0;};
 const add=p=>{list.push(p);if(!raf){last=performance.now();raf=requestAnimationFrame(step);}};
 return {burst(px,py,colors,count,power=1){if(reduced())return;for(let i=0;i<count;i++){const a=Math.random()*6.283,v=(140+Math.random()*560)*power;add({x:px,y:py,vx:Math.cos(a)*v,vy:Math.sin(a)*v-160*power,g:620,r:a,vr:(Math.random()-.5)*14,s:5+Math.random()*9,life:.7+Math.random()*1.1,c:colors[i%colors.length],k:i%3?'bit':'star'});}},
  keys(count=46){if(reduced())return;for(let i=0;i<count;i++)add({x:Math.random()*innerWidth,y:-40-Math.random()*innerHeight*.9,vx:(Math.random()-.5)*60,vy:240+Math.random()*200,g:260,r:Math.random()*6,vr:(Math.random()-.5)*9,s:9+Math.random()*9,life:4.5,c:['#ffd34a','#fff2b0','#ff5bb0','#d8e2ee'][i%4],k:'key'});},
  stop(){cancelAnimationFrame(raf);removeEventListener('resize',size);c.remove();}};
}
// Every closed capsule looks the same: nothing about it may hint at the pet inside.
function capsule(pack,small){
 const c=el('div','ga-cap'+(small?' ga-cap-small':''));
 c.append(el('i','ga-cap-light'),svg(capsuleSVG('bottom',pack.colors),'ga-cap-bottom'),svg(capsuleSVG('top',pack.colors),'ga-cap-top'),svg(lockSVG(),'ga-cap-lockbox'),el('i','ga-cap-crack'));return c;
}
/** The opening show. `pulled` is [[petId,isNew],…]. A fusion also has `from`, the pets that went in. */
function opening(pack,pulled,from=[]){
 const d=el('dialog','ga-open'),stage=el('div','ga-stage'),say=el('p','ga-say'),skip=btn('Skip','ga-skip');d.setAttribute('aria-label',pack.fusion?pack.name:'Opening '+pack.name);say.setAttribute('role','status');
 d.style.setProperty('--a',pack.colors[0]);d.style.setProperty('--b',pack.colors[1]);d.style.setProperty('--c',pack.colors[2]);d.append(el('i','ga-open-bg'),stage,say,skip);document.body.append(d);
 const fx=particles(d);let tap=null,skipped=false,closed=false,again=0,refuse=false,scene=null;
 // A click anywhere, Space or Enter all count as a tap.
 const nextTap=(auto=0)=>new Promise(r=>{if(skipped||closed)return r();const t=auto?setTimeout(()=>done(),auto):0,done=()=>{clearTimeout(t);tap=null;r();};tap=done;});
 const press=()=>{const f=tap;if(f)f();};
 d.addEventListener('click',e=>{if(!e.target.closest('button'))press();});
 d.addEventListener('keydown',e=>{if((e.key===' '||e.key==='Enter')&&!e.target.closest('button')){e.preventDefault();press();}});
 d.addEventListener('cancel',e=>{e.preventDefault();if(d.classList.contains('ga-done'))d.close();else skip.click();});
 d.addEventListener('close',()=>{closed=true;scene?.skip();fx.stop();d.remove();busy=false;if(here())render();if(again)pull(pack.id,again);if(refuse)fuseDialog();});
 // During a cutscene, Skip only ends that cutscene.
 skip.onclick=()=>{if(scene){scene.skip();return;}skipped=true;press();};d.tabIndex=-1;d.showModal();d.focus();
 const middle=node=>{const r=node.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2];};
 const colorOf=id=>PET_TIERS[PET[id].tier].color;

 /** Full-screen reveal of one pet. */
 async function reveal(id,fresh){
  const pet=PET[id],tier=PET_TIERS[pet.tier],r=tier.rank,box=el('div','ga-reveal ga-r'+r);box.style.setProperty('--tier',tier.color);
  // Legendary and up get a cutscene first. The rarer the pet, the longer it runs.
  if(r>=4){
   say.textContent='';d.classList.add('ga-in-scene');
   if(!reduced()){scene=playScene(d,id,pack,sound);skip.textContent='Skip scene';await scene.done;const old=scene;scene=null;skip.textContent='Skip';setTimeout(()=>old.remove(),60);if(closed)return;}
   d.classList.remove('ga-in-scene');sound(r===6?'godly':'pop',r);if(r>=5){d.classList.add('ga-quake');setTimeout(()=>d.classList.remove('ga-quake'),700);}if(r===6)fx.keys(70);
  }else sound('pop',r);
  const name=el('div','ga-reveal-copy');const big=el('strong','',r>=5?'':pet.name);if(r>=5){big.setAttribute('aria-label',pet.name);let i=0;for(const word of pet.name.split(' ')){const g=el('span','ga-word');for(const c of word){const l=el('i','',c);l.style.setProperty('--i',i++);l.setAttribute('aria-hidden','true');g.append(l);}big.append(g,' ');}}
  name.append(el('span','ga-tier',tier.name),big,el('small','',pet.game));
  const chips=el('div','ga-chips');if(fresh)chips.append(el('b','ga-new','New!'));chips.append(el('b','','+'+pet.boost+'% Tokens'));if(pet.flagship)chips.append(el('b','ga-rate',pct(pet.odds)+' pull'));name.append(chips);
  box.append(el('i','ga-rays'),el('i','ga-ring'),svg(petSVG(id),'ga-reveal-pet'),name);stage.replaceChildren(box);d.classList.remove('ga-flash');void d.offsetWidth;d.classList.add('ga-flash');
  const [x,y]=middle(stage);fx.burst(x,y-60,[tier.color,'#fff',pack.colors[0],pack.colors[1]],26+r*26,1+r*.12);if(r===4)setTimeout(()=>{if(!closed)fx.burst(x,y-60,['#ffe27a','#ffa53a','#fff'],60,1.3);},420);if(r===5)for(let i=0;i<3;i++)setTimeout(()=>{if(!closed)fx.burst(x+(i-1)*220,y-40,['#ff4d7d','#ffd3e0','#fff'],50,1.1);},300+i*260);if(r===6){setTimeout(()=>fx.burst(x-240,y,['#ffe27a','#ff5bb0','#fff'],70,1),380);setTimeout(()=>fx.burst(x+240,y,['#ffe27a','#5af0ff','#fff'],70,1),640);}
  await wait([520,520,520,520,900,1300,2000][r]);
 }
 /** The five pets circle, then rush into the middle. */
 async function melt(){
  const ring=el('div','ga-melt');from.forEach((id,i)=>{const a=svg(petSVG(id,{shine:false}),'pet-still');a.style.setProperty('--at',i*72+'deg');ring.append(a);});stage.append(ring);say.textContent='Fusing…';sound('rise');await wait(1500);
  if(!closed){const [x,y]=middle(stage);fx.burst(x,y,[...pack.colors.slice(0,2),'#fff'],50,.9);sound('thud');}ring.remove();say.textContent='';
 }
 async function single(){
  if(from.length&&!reduced()){await melt();if(closed)return;}
  const [id,fresh]=pulled[0],cap=capsule(pack),key=svg(bigKeySVG(),'ga-key');cap.append(key);stage.append(cap);cap.classList.add('ga-drop');sound('drop');await wait(850);cap.classList.remove('ga-drop');cap.classList.add('ga-ready');
  const steps=3;say.textContent='Tap to turn the key';
  for(let i=0;i<steps&&!skipped;i++){
   await nextTap();if(skipped||closed)break;
   cap.style.setProperty('--turn',(i+1)*90+'deg');cap.style.setProperty('--crack',(i+1)/steps);cap.classList.remove('ga-turn');void cap.offsetWidth;cap.classList.add('ga-turn');sound('turn',i*2);const [x,y]=middle(cap);fx.burst(x,y,['#ffe9a8','#fff'],8+i*7,.55);
   say.textContent=['Again!','Almost…','One more!'][i]||'';if(i===steps-2)say.textContent='One more!';if(i===steps-1)say.textContent='';await wait(230);
  }
  if(!skipped&&!closed){cap.classList.add('ga-charge');sound('rise');await wait(800);cap.style.setProperty('--glow',colorOf(id));cap.classList.add('ga-burst');await wait(150);}
  if(closed)return;if(skipped)say.textContent='';await reveal(id,fresh);finish();
 }
 async function five(){
  const grid=el('div','ga-five');stage.append(grid);const left=new Set(pulled.keys()),cells=pulled.map((_,i)=>{const cell=el('button','ga-slot'),cap=capsule(pack,true);cell.type='button';cell.setAttribute('aria-label','Capsule '+(i+1));cap.style.animationDelay=i*70+'ms';cap.classList.add('ga-drop');cell.append(cap);grid.append(cell);setTimeout(()=>{if(!closed)sound('thud');},reduced()?0:i*70+330);return cell;});
  await wait(1350);if(closed)return;cells.forEach(c=>{const k=c.firstChild;k.classList.remove('ga-drop');k.style.animationDelay='';k.classList.add('ga-ready');});say.textContent='Tap a capsule, or open them all';
  const all=btn('Open all','ga-openall');d.append(all);let working=false;const queue=[];
  await new Promise(done=>{
   const open=async i=>{
    const [id,fresh]=pulled[i],r=rank(id),cell=cells[i],cap=cell.firstChild;if(!left.delete(i))return;cell.disabled=true;
    if(!skipped){cap.classList.add('ga-charge');if(r>=4){sound('rise');await wait(700);}else{sound('turn',r);await wait(190);}}
    if(closed)return;cap.style.setProperty('--glow',colorOf(id));cap.classList.add('ga-burst');const [x,y]=middle(cell);
    if(r>=4&&!(skipped&&r<6)){grid.hidden=true;all.hidden=true;await reveal(id,fresh);say.textContent='Tap to continue';await nextTap(skipped?1400:6000);if(closed)return;stage.replaceChildren(grid);grid.hidden=false;all.hidden=!left.size;say.textContent='';}
    else{if(!skipped){sound('pop',r);fx.burst(x,y,[colorOf(id),'#fff'],10+r*8,.6);}}
    const won=result(id,fresh);won.classList.add('ga-pop');cell.replaceChildren(won);cell.classList.add('ga-opened');cell.setAttribute('aria-label',PET[id].name+', '+PET_TIERS[PET[id].tier].name);
   };
   const run=async()=>{if(working)return;working=true;while(queue.length&&!closed)await open(queue.shift());working=false;if(!left.size||closed)done();};
   cells.forEach((c,i)=>c.onclick=()=>{if(left.has(i)&&!queue.includes(i)){queue.push(i);run();}});
   // "Open all" goes commons first, so the best pull is last.
   const rest=()=>{all.hidden=true;say.textContent='';queue.push(...[...left].filter(i=>!queue.includes(i)).sort((a,b)=>rank(pulled[a][0])-rank(pulled[b][0])));run();};all.onclick=rest;skip.onclick=()=>{if(scene){scene.skip();return;}skipped=true;press();rest();};if(skipped)rest();
  });
  all.remove();if(!closed){await wait(500);finish();}
 }
 function result(id,fresh){const p=PET[id],t=PET_TIERS[p.tier],b=el('span','ga-result pet-still'+(p.flagship?' ga-cell-g':''));b.style.setProperty('--tier',t.color);b.append(svg(petSVG(id,{shine:p.flagship}),'ga-cell-art'),el('strong','',p.name),el('small','',t.name+' · +'+p.boost+'%'));if(fresh)b.append(el('i','ga-count ga-new','New!'));return b;}
 function finish(){
  if(closed)return;d.classList.add('ga-done');skip.remove();say.textContent='';
  const row=el('div','ga-after');
  if(pack.fusion){if(canFuse())row.append(btn('Fuse more','ga-plain',()=>{refuse=true;d.close();}));equipOffer(row);row.append(btn('Done','ga-plain',()=>d.close()));d.append(row);row.lastChild.focus({preventScroll:true});return;}
  const count=pulled.length,price=pullPrice(count),more=btn('','ga-draw ga-draw-'+count,()=>{again=count;d.close();}),c=el('span');c.append(gemIcon(),document.createTextNode(n(price)));more.append(el('strong','','Draw '+count+' again'),c);if(liveGems()<price||!packs().includes(pack.id)){more.disabled=true;more.title='You need '+n(price-liveGems())+' more Gems';}
  equipOffer(row);
  row.append(more,btn('Done','ga-plain',()=>d.close()));d.append(row);row.lastChild.focus({preventScroll:true});
 }
 /** Offers to equip the best pull when it beats the current pet. */
 function equipOffer(row){
  const best=pulled.map(p=>p[0]).sort((a,b)=>rank(b)-rank(a))[0],cur=data.equipped?PET[data.equipped].boost:0;
  if(PET[best].boost>cur){const e=btn('Equip '+PET[best].name+' (+'+PET[best].boost+'%)','ga-plain ga-equip',async()=>{e.disabled=true;try{const r=await account.equipPet(best);data.equipped=r.equipped;sound('equip');e.textContent=PET[best].name+' equipped';}catch(err){notice(err.message);e.disabled=false;}});row.append(e);}
 }
 (pulled.length===1?single():five()).catch(e=>{console.error(e);if(!closed)d.close();});
}
