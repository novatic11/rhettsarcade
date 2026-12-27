// Profile and Shop pages.
import {account,avatarNode} from './account.js';
import {boosted} from './gacha-model.js';
import {levelInfo,xpForLevel,SHOP,TIERS,QUEST_REWARD,DAILY_BONUS,WEEKLY_REWARD,pfpSrc,shopItem,stockFor,nextRestock,REROLL_PRICE} from './rewards-model.js';
import {statsOverview} from './stats-dashboard-model.js';
import {questRows} from './quests-model.js';
import {STATS_KEY,readJSON,timeLabel} from './arcade-model.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const button=(text,cls,action)=>{const b=el('button',cls,text);b.type='button';b.onclick=action;return b;};
const n=v=>Math.floor(v).toLocaleString();
const date=v=>new Date(v).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
const hubLink=(view,text,cls='secondary-action')=>{const a=el('a',cls,text);a.href='?view='+view;a.dataset.hubNav=view;return a;};
function tokenPill(amount){const pill=el('span','token-pill');pill.append(el('span','token-coin','◆'),el('strong','',n(amount)),el('span','',' Tokens'));pill.firstChild.setAttribute('aria-hidden','true');return pill;}
function heading(eyebrow,title,description){const box=el('header','hub-heading');box.append(el('p','eyebrow',eyebrow),el('h1','',title),el('p','hub-description',description));return box;}

// ---------- Profile ----------
let draftName='',nameTimer=null,nameSeq=0;
export function renderProfile({root,catalog,favorites,onDetails}){
 const s=account.state;root.replaceChildren();root.classList.add('profile-page');
 if(s.status==='loading'){root.append(heading('YOUR PROFILE','Profile','Loading your profile…'));return;}
 if(s.status==='signed-out'||s.status==='reconnect'||s.status==='offline'&&!window.arcadeSaves?.linked())return renderWelcome(root,s);
 if(s.status==='offline'){root.append(heading('YOUR PROFILE','Profile',s.message||'Profiles could not be reached.'),button('Try again','secondary-action',()=>account.refresh()));return;}
 if(s.status==='nameless')return renderNamePicker(root);
 renderReady(root,s.profile,catalog,favorites,onDetails);
}

function renderWelcome(root,s){
 const hero=el('section','profile-welcome'),copy=el('div','profile-welcome-copy');
 copy.append(el('p','eyebrow','NEW · YOUR PROFILE'),el('h1','',s.status==='reconnect'?'Welcome back.':'Make the arcade yours.'),
  el('p','hub-description',s.status==='reconnect'?'Link your save password again on this browser to get back to your profile.':'Link your save password to get a profile. Choose a username, level up with XP, earn Tokens and spend them in the Shop.'));
 const actions=el('div','profile-welcome-actions');
 actions.append(button('Link my password','primary',()=>window.arcadeSaves?.open('load',{fromProfile:true})),
  button('I don’t have one yet','secondary-action',()=>window.arcadeSaves?.open('claim',{fromProfile:true})));
 copy.append(actions,el('p','profile-fine-print','Your save password is your key. Keep it secret. Your username is what everyone else sees.'));
 const art=el('div','profile-welcome-art');art.setAttribute('aria-hidden','true');
 for(const id of ['captain-duck','researcher','astronaut','boss-square','cabinet']){const img=el('img');img.src=pfpSrc(id);img.alt='';art.append(img);}
 hero.append(copy,art);root.append(hero);
 const perks=el('div','profile-perks');
 for(const [icon,title,text]of [['★','Level up','Quests and achievements earn XP. Every level takes a little more.'],['◆','Earn Tokens','Each achievement and quest pays Tokens too.'],['🛒','Visit the Shop','Spend Tokens on new themes and profile pictures.'],['●','Show up online','Others see your name and what you’re playing.']]){
  const card=el('article','profile-perk'),badge=el('span','profile-perk-icon',icon);badge.setAttribute('aria-hidden','true');card.append(badge,el('h2','',title),el('p','',text));perks.append(card);
 }
 root.append(perks);
}

function renderNamePicker(root){
 root.append(heading('ALMOST THERE','Choose your username','This is the name everyone sees in the online list. You get one, so pick a good one.'));
 const form=el('form','profile-name-form'),label=el('label','','Username'),row=el('div','profile-name-row'),input=el('input'),go=el('button','primary','Claim username'),status=el('p','profile-name-status');
 input.id='profile-username';label.htmlFor=input.id;input.maxLength=16;input.autocomplete='off';input.spellcheck=false;input.autocapitalize='off';input.placeholder='3–16 letters, numbers or _';input.value=draftName;
 go.type='submit';status.setAttribute('role','status');status.setAttribute('aria-live','polite');row.append(input,go);
 const rules=el('ul','profile-name-rules');for(const text of ['3–16 characters: letters, numbers and underscores.','Don’t use your real full name.','Never use your save password as your username.'])rules.append(el('li','',text));
 form.append(label,row,status,rules);root.append(form);
 const say=(text,kind='')=>{status.textContent=text;status.dataset.kind=kind;};
 async function check(){
  const value=input.value.trim(),seq=++nameSeq;if(!value){say('');return;}
  if(value.length<3){say('Keep going: at least 3 characters.');return;}
  try{const free=await account.checkName(value);if(seq!==nameSeq)return;say(free?'✓ '+value+' is available!':'✗ '+value+' is taken. Try another.',free?'good':'bad');}
  catch(e){if(seq===nameSeq)say(e.message,'bad');}
 }
 input.addEventListener('input',()=>{draftName=input.value;clearTimeout(nameTimer);nameTimer=setTimeout(check,350);});
 form.addEventListener('submit',async e=>{
  e.preventDefault();const value=input.value.trim();if(!value)return input.focus();
  go.disabled=input.disabled=true;say('Claiming '+value+'…');
  try{await account.createName(value);draftName='';window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:'Welcome, '+value+'! Your profile is ready.'}));}
  catch(error){say(error.message,'bad');go.disabled=input.disabled=false;input.focus();}
 });
 if(draftName)check();
 setTimeout(()=>input.focus({preventScroll:true}),0);
}

function rewardLabel(id){
 if(id.startsWith('bonus:'))return ['All five daily quests',''];
 if(id.startsWith('w:')){const [,,...rest]=id.split(':');return ['Weekly · '+(window.arcadeQuestText?.(rest.join(':'))||'Weekly quest'),''];}
 if(id.startsWith('q:')){const [,,...rest]=id.split(':');return ['Quest · '+(window.arcadeQuestText?.(rest.join(':'))||'Daily quest'),''];}
 return ['Achievement · '+(window.arcadeAchievementTitle?.(id.slice(2))||id.slice(2)),''];
}
function renderReady(root,p,catalog,favorites,onDetails){
 const info=levelInfo(p.xp),stats=readJSON(localStorage,STATS_KEY),data=statsOverview(localStorage,stats,catalog,favorites);
 let quests={streak:0,total:0};try{quests=questRows(localStorage,catalog);}catch{}
 const hero=el('section','profile-hero'),face=avatarNode(p,'avatar profile-avatar'),who=el('div','profile-who');
 const name=el('h1','',p.username),lvl=el('span','profile-level','Level '+info.level);
 const bar=el('progress','profile-xp');bar.max=1;bar.value=info.progress;bar.setAttribute('aria-label','Level '+info.level+': '+n(info.into)+' of '+n(info.need)+' XP');
 const xpLine=el('p','profile-xp-line');xpLine.append(el('strong','',n(info.into)+' / '+n(info.need)+' XP'),el('span','',' · '+n(info.left)+' XP to level '+(info.level+1)));
 const nameRow=el('div','profile-name');nameRow.append(name,lvl);
 who.append(el('p','eyebrow','YOUR PROFILE'),nameRow,bar,xpLine);
 const side=el('div','profile-hero-side');side.append(tokenPill(p.tokens),hubLink('shop','Visit the Shop','primary'));
 hero.append(face,who,side);root.append(hero);

 const tiles=[
  ['Total XP',n(p.xp),'Level '+info.level+' · next at '+n(p.xp+info.left)],
  ['Tokens',n(p.tokens),n(p.earned)+' earned in total'],
  ['Achievements',data.unlocked.length+' / '+data.achievements.length,p.achievements+' paid out to your profile'],
  ['Quests completed',n(p.quests),p.bonuses+(p.bonuses===1?' day':' days')+' with all five done'],
  ['Weekly quests',n(p.weeklies||0),'+'+WEEKLY_REWARD.xp+' XP and +'+boosted(WEEKLY_REWARD.tokens,p.pet?.boost)+' Tokens each'],
  ['Daily streak',quests.streak+(quests.streak===1?' day':' days'),'Finish all five quests each day'],
  ['Time in games',timeLabel(data.total),'Counted while a game is open'],
  ['Games played',data.played.length+' / '+data.entries.length,data.main.played+' library · '+data.archives.played+' Archives'],
  ['Game launches',n(data.launches),'Across every game'],
  ['Most played',data.ranked[0]?.game.title||'Nothing yet',data.ranked[0]?timeLabel(data.ranked[0].seconds):'Open a game to start'],
  ['Favorite genre',data.genres[0]?.name||'Not yet',data.genres[0]?Math.round(data.genres[0].share*100)+'% of your time':'Play a few games'],
  ['Hearted games',String(favorites.length),'Saved in Favorites'],
  ['Shop items',String(p.items.length),'Themes and profile pictures'],
  ['Member since',date(p.createdAt),'When you chose your username']
 ];
 const grid=el('div','profile-stats');
 for(const [label,value,note]of tiles){const tile=el('article','profile-stat');tile.append(el('span','',label),el('strong','',value),el('small','',note));grid.append(tile);}
 root.append(grid);

 const columns=el('div','profile-columns');
 // Profile picture
 const pics=el('section','profile-panel'),picGrid=el('div','profile-pfp-grid');
 pics.append(el('h2','','Profile picture'),el('p','profile-panel-note','Shows next to your name in the online list.'));
 const owned=['default',...SHOP.filter(i=>i.kind==='pfp'&&p.items.includes(i.id)).map(i=>i.pfp)];
 for(const id of owned){
  const pick=el('button','profile-pfp'+(p.avatar===id?' selected':''));pick.type='button';pick.setAttribute('aria-pressed',String(p.avatar===id));
  pick.append(avatarNode({...p,avatar:id},'avatar'),el('span','',id==='default'?'Your initial':SHOP.find(i=>i.pfp===id).name));
  pick.onclick=async()=>{if(p.avatar===id)return;pick.disabled=true;try{await account.equip(id);}catch(e){window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:e.message}));pick.disabled=false;}};
  picGrid.append(pick);
 }
 pics.append(picGrid);if(owned.length<=SHOP.filter(i=>i.kind==='pfp').length)pics.append(hubLink('shop','Get more in the Shop ↗','details-link'));
 // Recent rewards
 const recent=el('section','profile-panel'),list=el('ul','profile-recent');
 recent.append(el('h2','','Recent rewards'));
 for(const r of p.recent){const item=el('li'),[label]=rewardLabel(r.id),copy=el('span');copy.append(el('strong','',label),el('small','',date(r.at)));item.append(copy,el('span','profile-gain','+'+r.xp+' XP · +'+r.tokens+' ◆'));list.append(item);}
 if(!p.recent.length)list.append(el('li','profile-empty','Finish a quest or unlock an achievement to earn your first reward.'));
 recent.append(list);
 columns.append(pics,recent);root.append(columns);

 // How to earn
 const earn=el('section','profile-panel profile-earn');earn.append(el('h2','','How to earn XP and Tokens'));if(p.pet)earn.append(el('p','hub-description',p.pet.name+' is with you, so Token rewards include +'+p.pet.boost+'%.'));
 const table=el('div','profile-earn-grid');
 for(const [what,xp,tokens,link]of [['Daily quest',QUEST_REWARD.xp,QUEST_REWARD.tokens,'quests'],['All five quests in a day (bonus)',DAILY_BONUS.xp,DAILY_BONUS.tokens,'quests'],['Weekly quest',WEEKLY_REWARD.xp,WEEKLY_REWARD.tokens,'quests'],...Object.values(TIERS).map(t=>[t.name+' achievement',t.xp,t.tokens,'stats'])]){
  const row=el('div','profile-earn-row');row.append(el('span','',what),el('strong','','+'+xp+' XP'),el('strong','profile-earn-tokens','+'+boosted(tokens,p?.pet?.boost)+' ◆'),hubLink(link,link==='quests'?'Quests':'Achievements','details-link'));table.append(row);
 }
 const levels=el('p','profile-panel-note','Level 2 takes '+xpForLevel(1)+' XP. Each level after that takes 25 XP more than the last, so level '+(info.level+1)+' needs '+n(info.need)+' XP.');
 earn.append(table,levels);root.append(earn);
 void onDetails;
}

// ---------- Shop ----------
let confirming=null,shopMessage='',restockTimer=null;
function restockLabel(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+String(m).padStart(2,'0')+'m':m?m+'m':s+'s';}
export function renderShop({root}){
 clearInterval(restockTimer);
 const s=account.state,p=s.profile,themes=window.arcadeThemes,stock=stockFor(p?.reroll),restockAt=nextRestock();root.replaceChildren();root.classList.add('shop-page');
 const head=el('header','hub-heading shop-heading'),copy=el('div');
 copy.append(el('p','eyebrow','SPEND YOUR TOKENS'),el('h1','','Shop'),el('p','hub-description','Today’s stock: six themes and twenty profile pictures. Everything changes at midnight Central Time, and nothing stays on the shelf two days in a row.'));
 const clock=el('div','quest-clock shop-clock'),count=el('strong','quest-countdown');clock.append(el('span','','Restocks in'),count);
 const side=el('div','shop-head-side');if(p)side.append(tokenPill(p.tokens));side.append(clock);head.append(copy,side);root.append(head);
 const tick=()=>{if(!count.isConnected){clearInterval(restockTimer);return;}const left=restockAt-Date.now();if(left<=0){clearInterval(restockTimer);confirming=null;rerender();return;}count.textContent=restockLabel(left);};
 if(!p){const note=el('div','shop-signin');note.append(el('strong','',s.status==='nameless'?'Choose your username to start shopping.':'Make a profile to earn Tokens.'),el('span','','You can still look around and preview themes.'),hubLink('profile','Go to Profile','primary'));root.append(note);}
 const status=el('p','shop-status',shopMessage);status.setAttribute('role','status');status.setAttribute('aria-live','polite');root.append(status);shopMessage='';
 const previewing=themes?.previewing();
 if(previewing){const bar=el('div','shop-preview-bar');bar.append(el('span','','Previewing '+themes.list().find(t=>t.id===previewing).name+'. It goes back when you leave the Shop.'),button('Stop preview','secondary-action',()=>{themes.endPreview();rerender();}));root.append(bar);}

 const rerender=()=>renderShop({root});
 if(p){
  const bar=el('div','shop-reroll'+(stock.rerolled?' shop-rerolled':'')),txt=el('div');
  txt.append(el('strong','',stock.rerolled?'You rerolled today’s shelf.':'Not feeling today’s shelf?'),el('span','',stock.rerolled?'This shelf is just for you until midnight. Reroll again for a different one.':'Reroll it for a brand new shelf. It’s just for your account, and everything still restocks at midnight.'));
  bar.append(txt);
  if(confirming==='reroll'){const ask=el('div','shop-confirm');ask.append(el('span','','Reroll for '+n(REROLL_PRICE)+' Tokens?'),button('Yes, reroll','primary',async e=>{e.currentTarget.disabled=true;try{await account.reroll();shopMessage='Fresh shelf! Here’s your new stock.';}catch(err){shopMessage=err.message;}confirming=null;rerender();}),button('Cancel','details-link',()=>{confirming=null;rerender();}));bar.append(ask);}
  else{const b=button('','secondary-action shop-reroll-btn',()=>{confirming='reroll';rerender();});b.append(document.createTextNode((stock.rerolled?'Reroll again':'Reroll shop')+' · '),el('span','token-coin','◆'),document.createTextNode(' '+n(REROLL_PRICE)));if(p.tokens<REROLL_PRICE){b.disabled=true;b.title='You need '+n(REROLL_PRICE-p.tokens)+' more Tokens';}bar.append(b);}
  root.append(bar);
 }
 async function buy(item){
  try{await account.buy(item.id);shopMessage='You bought '+item.name+'!'+(item.kind==='theme'?' Turn it on below or in Themes.':' Equip it below.');confirming=null;}
  catch(e){shopMessage=e.message;confirming=null;}
  rerender();
 }
 function actions(item){
  const box=el('div','shop-actions'),own=p?.items.includes(item.id);
  if(item.kind==='theme'){
   const using=themes?.get()===item.theme&&!previewing,isPreview=previewing===item.theme;
   if(!own)box.append(button(isPreview?'Stop preview':'Preview','secondary-action',()=>{if(isPreview)themes.endPreview();else themes.preview(item.theme);rerender();scrollTo({top:0,behavior:'smooth'});}));
   if(own)box.append(using?el('span','shop-owned','✓ In use'):button('Use theme','primary',()=>{themes.set(item.theme);shopMessage=item.name+' is on.';rerender();}));
  }else if(own){
   const on=p.avatar===item.pfp;
   box.append(on?el('span','shop-owned','✓ Equipped'):button('Equip','primary',async()=>{try{await account.equip(item.pfp);shopMessage=item.name+' equipped.';}catch(e){shopMessage=e.message;}rerender();}));
  }
  if(!own){
   if(confirming===item.id){
    const ask=el('div','shop-confirm');ask.append(el('span','','Buy for '+n(item.price)+' Tokens?'),button('Yes, buy','primary',()=>buy(item)),button('Cancel','details-link',()=>{confirming=null;rerender();}));box.append(ask);
   }else{
    const price=button('','primary shop-buy',()=>{confirming=item.id;rerender();});
    price.append(el('span','token-coin','◆'),document.createTextNode(' '+n(item.price)));price.setAttribute('aria-label','Buy '+item.name+' for '+item.price+' Tokens');
    if(!p||p.tokens<item.price){price.disabled=true;price.title=p?'You need '+n(item.price-p.tokens)+' more Tokens':'Make a profile to buy';}
    box.append(price);
   }
  }
  return box;
 }
 const themeSection=el('section','shop-section'),themeGrid=el('div','shop-grid shop-themes');
 themeSection.append(el('h2','','Today’s themes'),el('p','shop-section-note','Each one is a whole new look for the launcher, inspired by something you might remember. Themes you own are always in the Themes tab.'));
 for(const item of stock.themes.map(shopItem).filter(Boolean)){
  const card=el('article','shop-card'+(p?.items.includes(item.id)?' shop-owned-card':'')),preview=el('span','theme-preview');
  preview.dataset.theme=item.theme;window.arcadeThemes?.ensure?.(item.theme);preview.setAttribute('aria-hidden','true');
  preview.innerHTML='<span class="tp-side"><i></i><i></i><i></i><i></i></span><span class="tp-main"><span class="tp-bar"></span><span class="tp-body"><span class="tp-hero"><b></b><em></em></span><span class="tp-cards"><i></i><i></i><i></i></span></span></span>';
  card.append(preview,el('span','shop-ref','Inspired by '+item.ref),el('h3','',item.name),el('p','shop-note',item.note),actions(item));themeGrid.append(card);
 }
 themeSection.append(themeGrid);root.append(themeSection);
 // Today's profile pictures.
 const pfpSection=el('section','shop-section shop-pfp-section');
 pfpSection.append(el('h2','','Today’s profile pictures'),el('p','shop-section-note','Twenty pictures to show off in the online list. Pictures you own are always on your Profile.'));
 const grid=el('div','shop-grid shop-pfps');
 for(const item of stock.pfps.map(shopItem).filter(Boolean)){
  const box=el('article','shop-card'+(p?.items.includes(item.id)?' shop-owned-card':'')),img=el('img','shop-pfp');img.src=pfpSrc(item.pfp);img.alt=item.name+' profile picture';img.width=160;img.height=160;img.loading='lazy';
  box.append(img);if(item.style||item.game)box.append(el('span','shop-ref',item.style||'From '+item.game));
  box.append(el('h3','',item.name),el('p','shop-note',item.note),actions(item));grid.append(box);
 }
 pfpSection.append(grid);
 root.append(pfpSection);
 tick();restockTimer=setInterval(tick,1000);
}
