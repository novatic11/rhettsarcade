// The signed-in profile: username, XP, Tokens and Shop items, kept in step with the server.
// Rewards are claimed from what this browser has earned (unlocked achievements and finished
// quests); the server decides what each is worth and pays each one out only once.
import {STATS_KEY,readJSON} from './arcade-model.js';
import {QUESTS_KEY,WEEKLY_KEY,questDay,weekKey} from './quests-model.js';
import {levelInfo,pfpSrc,SHOP_THEMES,rewardId} from './rewards-model.js';

const LINK='arcade-save-link-v1',PRESENCE_KEY='rhetts-arcade-presence-key',CLAIMS_KEY='rhetts-arcade-quest-claims-v1';
// status: loading | signed-out | reconnect | nameless | ready | offline
let state={status:'loading',profile:null,message:''},busy=false,retryAt=0,loadedAt=0,loading=null;
const tried=new Set();
const listeners=new Set();
const linked=()=>{try{return !!JSON.parse(localStorage.getItem(LINK));}catch{return false;}};

async function api(action,data){
 const response=await fetch('/api/saves/profile/'+action,{method:data?'POST':'GET',credentials:'same-origin',cache:'no-store',headers:data?{'Content-Type':'application/json'}:{},...(data?{body:JSON.stringify(data)}:{}),signal:AbortSignal.timeout(20000)});
 const result=await response.json().catch(()=>({message:'Profiles could not be reached. Try again soon.'}));
 if(!response.ok)throw Object.assign(Error(result.message||'Profiles could not be reached.'),{status:response.status});
 return result;
}
function emit(){paintChrome();for(const fn of listeners)fn(state);window.dispatchEvent(new CustomEvent('arcade-account-changed',{detail:state}));}
function setProfile(profile){
 const before=state.profile;
 state={status:profile?'ready':'nameless',profile:profile||null,message:''};loadedAt=Date.now();
 try{if(profile?.presenceKey)localStorage.setItem(PRESENCE_KEY,profile.presenceKey);else localStorage.removeItem(PRESENCE_KEY);}catch{}
 window.arcadeThemes?.setOwned(profile?profile.items.filter(id=>id.startsWith('theme:')).map(id=>id.slice(6)).filter(id=>SHOP_THEMES.includes(id)):[]);
 if(before?.presenceKey!==profile?.presenceKey)window.dispatchEvent(new Event('arcade-presence-identity'));
 emit();
}
function signOut(status,message=''){
 state={status,profile:null,message};
 try{localStorage.removeItem(PRESENCE_KEY);}catch{}
 window.arcadeThemes?.setOwned(null);
 window.dispatchEvent(new Event('arcade-presence-identity'));
 emit();
}

/** Reloads the profile for the linked save password. */
export function refresh(){
 if(loading)return loading;
 loading=(async()=>{
  if(!linked()){tried.clear();signOut('signed-out');return;}
  try{setProfile((await api('me')).profile);syncRewards();}
  catch(e){
   if(e.status===401)signOut('reconnect','Your save password needs reconnecting on this browser.');
   else{state={...state,status:state.profile?'ready':'offline',message:e.message};emit();}
  }
 })().finally(()=>{loading=null;});
 return loading;
}
export const account={
 get state(){return state;},
 subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn);},
 refresh,
 async checkName(username){return (await api('check-name',{username})).available;},
 async createName(username){const {profile}=await api('create',{username});tried.clear();setProfile(profile);syncRewards();return profile;},
 async buy(item){const {profile}=await api('buy',{item});setProfile(profile);return profile;},
 /** Plays one Casino round. The balance only updates when commit() is called (after the animation). */
 async casino(game,input){const {result,profile}=await api('casino',{game,...input});return {result,profile,commit:()=>setProfile(profile)};},
 async equip(avatar){const {profile}=await api('avatar',{avatar});setProfile(profile);return profile;},
 /** Pays for a personal Shop reroll that lasts until midnight. */
 async reroll(){const {profile}=await api('reroll',{});setProfile(profile);return profile;},
 // Trading Cards: Gems wallet and binder.
 cards:()=>api('cards'),
 openPack:(pack,variant)=>api('open-pack',{pack,variant}),
 /** Puts a card on your wishlist or takes it off. */
 async wish(card,on){const {wishes}=await api('wish',{card,on});dispatchEvent(new CustomEvent('arcade-wishes',{detail:wishes}));return wishes;},
 async sellCards(uids,currency){const result=await api('sell-cards',{uids,currency});if(result.profile)setProfile(result.profile);return result;},
 async buyGems(bundle){const result=await api('buy-gems',{bundle});if(result.profile)setProfile(result.profile);return result;},
 // The shared Gems wallet, and the Gacha's pets.
 gems:()=>api('gems'),
 gacha:()=>api('gacha'),
 pullPets:(pack,count)=>api('gacha-pull',{pack,count}),
 async sellPets(pets,currency){const result=await api('gacha-sell',{pets,currency});if(result.profile)setProfile(result.profile);return result;},
 /** Turns five spare pets of one rarity into one of the next. pets: [[id,count],…]. */
 fusePets:pets=>api('gacha-fuse',{pets}),
 async equipPet(pet){const result=await api('gacha-equip',{pet});if(result.profile)setProfile(result.profile);return result;},
 // Card Clash: decks, Solo battles and their prizes.
 clash:()=>api('clash'),
 saveDeck:(id,name,deck)=>api('clash-save',{id,name,deck}),
 deleteDeck:id=>api('clash-delete',{id}),
 startClash:(foe,level,deck,rules)=>api('clash-start',{foe,level,rules,...deck}),
 finishClash:(battle,log)=>api('clash-finish',{battle,log}),
 syncRewards:()=>syncRewards()
};
window.arcadeAccount=account;

// ---------- Rewards ----------
/** Finished quests wait here (for up to two days) until a profile can collect them. */
function questClaims(){
 let list=[];try{list=JSON.parse(localStorage.getItem(CLAIMS_KEY)||'[]');}catch{}
 if(!Array.isArray(list))list=[];
 const weekly=readJSON(localStorage,WEEKLY_KEY);
 if(weekly&&typeof weekly.week==='string'&&Array.isArray(weekly.quests))
  for(const q of weekly.quests)if(q&&q.done&&typeof q.id==='string'&&!list.some(c=>c.week===weekly.week&&c.id===q.id))list.push({week:weekly.week,id:q.id});
 const quests=readJSON(localStorage,QUESTS_KEY);
 if(quests&&typeof quests.day==='string'&&Array.isArray(quests.quests))
  for(const q of quests.quests)if(q&&q.done&&typeof q.id==='string'&&!list.some(c=>c.day===quests.day&&c.id===q.id))list.push({day:quests.day,id:q.id});
 const keep=new Set([questDay(),questDay(Date.now()-86400000)]),weeks=new Set([weekKey(),weekKey(Date.now()-7*86400000)]);
 list=list.filter(c=>c&&typeof c.id==='string'&&(c.week?weeks.has(c.week):keep.has(c.day))).slice(-16);
 try{localStorage.setItem(CLAIMS_KEY,JSON.stringify(list));}catch{}
 return list;
}
function titleFor(id){
 if(id.startsWith('bonus:'))return 'all of today’s quests';
 if(id.startsWith('q:'))return 'a daily quest';
 if(id.startsWith('w:'))return 'a weekly quest';
 const achievement=window.arcadeAchievementTitle?.(id.slice(2));return achievement?'“'+achievement+'”':'an achievement';
}
function announce(granted,before,after){
 if(!granted.length)return;
 const xp=granted.reduce((n,g)=>n+g.xp,0),tokens=granted.reduce((n,g)=>n+g.tokens,0);
 const from=granted.length===1?' for '+titleFor(granted[0].id):' from '+granted.length+' rewards';
 const up=levelInfo(after).level>levelInfo(before).level?' · Level up! You’re level '+levelInfo(after).level+'.':'';
 window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:'+'+xp.toLocaleString()+' XP · +'+tokens.toLocaleString()+' Tokens'+(state.profile?.pet?' ('+state.profile.pet.name+' +'+state.profile.pet.boost+'%)':'')+from+up}));
}
async function syncRewards(){
 if(busy||state.status!=='ready'||Date.now()<retryAt)return;
 const have=new Set(state.profile.rewards);
 const unlocked=Object.keys(readJSON(localStorage,STATS_KEY)?.unlocked||{});
 const achievements=unlocked.filter(id=>!have.has(rewardId.achievement(id))&&!tried.has('a:'+id)).slice(0,200);
 const claims=questClaims();
 const quests=claims.filter(q=>q.day&&!have.has(rewardId.quest(q.day,q.id))&&!tried.has(q.day+':'+q.id));
 const weekly=claims.filter(q=>q.week&&!have.has(rewardId.weekly(q.week,q.id))&&!tried.has('w:'+q.week+':'+q.id));
 if(!achievements.length&&!quests.length&&!weekly.length)return;
 busy=true;
 try{
  const before=state.profile.xp,{granted,profile}=await api('rewards',{achievements,quests,weekly});
  for(const id of achievements)tried.add('a:'+id);for(const q of quests)tried.add(q.day+':'+q.id);for(const q of weekly)tried.add('w:'+q.week+':'+q.id);
  setProfile(profile);announce(granted,before,profile.xp);
 }catch(e){retryAt=Date.now()+30000;if(e.status===401)signOut('reconnect','Your save password needs reconnecting on this browser.');}
 finally{busy=false;}
}

// ---------- Topbar and sidebar ----------
export function avatarNode(profile,cls='avatar'){
 const box=document.createElement('span');box.className=cls;
 const src=profile&&pfpSrc(profile.avatar);
 if(src){const img=document.createElement('img');img.src=src;img.alt='';box.append(img);}
 else{box.classList.add('avatar-initial');box.textContent=profile?profile.username.charAt(0).toUpperCase():'?';}
 return box;
}
function paintChrome(){
 const mark=document.querySelector('.profile-mark'),bottom=document.querySelector('.sidebar-bottom');
 const p=state.profile;
 if(mark){
  mark.replaceChildren(p?avatarNode(p,'avatar profile-mark-avatar'):document.createTextNode('R'));
  mark.setAttribute('aria-label',p?'Your profile, '+p.username:'Your profile');
 }
 // The sidebar player card: picture, name, level, Tokens and progress to the next level.
 if(bottom){
  const pic=document.createElement('span'),dot=document.createElement('span'),copy=document.createElement('span'),name=document.createElement('strong'),small=document.createElement('small');
  pic.className='pc-avatar';dot.className='status-dot';dot.setAttribute('aria-hidden','true');copy.className='pc-copy';
  pic.append(avatarNode(p),dot);copy.append(name,small);
  if(p){
   const info=levelInfo(p.xp),bar=document.createElement('span'),fill=document.createElement('i'),was=bottom.querySelector('.pc-xp')?.style.getPropertyValue('--xp')||'0%',now=Math.round(info.progress*100)+'%';
   name.textContent=p.username;small.textContent='Level '+info.level+' · '+p.tokens.toLocaleString()+' Tokens';
   bar.className='pc-xp';bar.title=info.left.toLocaleString()+' XP to level '+(info.level+1);bar.style.setProperty('--xp',was);bar.append(fill);copy.append(bar);
   requestAnimationFrame(()=>requestAnimationFrame(()=>bar.style.setProperty('--xp',now)));
   bottom.setAttribute('aria-label','Your profile: '+p.username+', level '+info.level+', '+p.tokens.toLocaleString()+' Tokens');
  }else{
   name.textContent=state.status==='loading'?'Your arcade':'Guest player';
   small.textContent=state.status==='nameless'?'Choose a username in Profile.':'Make a profile to earn XP.';
   bottom.setAttribute('aria-label','Your profile');
  }
  bottom.replaceChildren(pic,copy);
 }
}

addEventListener('arcade-link-changed',()=>{tried.clear();retryAt=0;refresh();});
addEventListener('arcade-saves-restored',()=>{tried.clear();syncRewards();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&Date.now()-loadedAt>5*60*1000)refresh();});
addEventListener('online',()=>{retryAt=0;refresh();});
setInterval(()=>{if(!document.hidden)syncRewards();},6000);
refresh();
