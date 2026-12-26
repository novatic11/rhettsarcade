import {questRows,weeklyRows} from './quests-model.js';
import {timeLabel} from './arcade-model.js';
import {QUEST_REWARD,DAILY_BONUS,WEEKLY_REWARD} from './rewards-model.js';
import {account} from './account.js';
import {boosted} from './gacha-model.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
let timer=null;
// Token amounts include the equipped Gacha pet's boost.
const pay=tokens=>boosted(tokens,account.state.profile?.pet?.boost);

function untilLabel(ms){const s=Math.max(0,Math.ceil(ms/1000)),h=Math.floor(s/3600),m=Math.floor(s%3600/60);return h?h+'h '+String(m).padStart(2,'0')+'m':m?m+'m':s+'s';}
function longUntil(ms){const s=Math.max(0,Math.ceil(ms/1000)),d=Math.floor(s/86400);return d?d+'d '+Math.floor(s%86400/3600)+'h':untilLabel(ms);}
function amount(q){return q.unit==='seconds'?timeLabel(q.current)+' / '+timeLabel(q.goal):Math.floor(q.current)+' / '+q.goal;}

export function renderQuests({root,catalog,storage,onDetails}){
 clearInterval(timer);
 const data=questRows(storage,catalog),done=data.rows.filter(q=>q.done).length;
 root.replaceChildren();
 const heading=el('header','hub-heading quest-heading'),copy=el('div');
 copy.append(el('p','eyebrow','DAILY QUESTS'),el('h1','','Today’s quests'),el('p','hub-description','Five things to do in five different games. New quests arrive every day at midnight Central Time.'));
 const clock=el('div','quest-clock'),label=el('span','','New quests in'),count=el('strong','quest-countdown');clock.append(label,count);heading.append(copy,clock);root.append(heading);

 const summary=el('div','quest-summary');
 const profile=window.arcadeAccount?.state?.status==='ready'?window.arcadeAccount.state.profile:null,streak=profile?Math.max(profile.streak||0,data.streak):data.streak,finished=profile?Math.max(profile.quests||0,data.total):data.total;
 for(const [name,value]of [['Done today',done+' / '+data.rows.length],['Daily streak',streak+(streak===1?' day':' days')],['Quests completed',String(finished)]]){const tile=el('div','quest-stat');tile.append(el('span','',name),el('strong','',value));summary.append(tile);}
 root.append(summary);
 root.append(el('p','quest-sync'+(profile?' quest-synced':''),profile?'✓ Synced with '+profile.username+'. Quest progress follows your save password to every device.':'Quest progress is saved on this browser. Link a save password and make a profile to keep it on every device.'));

 const list=el('ol','quest-list');list.setAttribute('aria-label','Today’s quests');
 data.rows.forEach((q,i)=>{
  const card=el('li','quest-card'+(q.done?' quest-done':'')),art=el('img','quest-cover');art.src=q.game.cover;art.alt='';art.loading='lazy';
  const body=el('div','quest-body'),top=el('div','quest-top');top.append(el('span','quest-number','Quest '+(i+1)),el('span','quest-game',q.game.title),el('span','quest-status',q.done?'✓ Complete':'In progress'));
  const bar=el('progress','quest-progress');bar.max=1;bar.value=q.progress;bar.setAttribute('aria-label',q.text+': '+(q.done?'complete':amount(q)));
  const foot=el('div','quest-foot');foot.append(el('span','quest-amount',q.done?'Completed':amount(q)),el('span','reward-chip','+'+QUEST_REWARD.xp+' XP · +'+pay(QUEST_REWARD.tokens)+' ◆'));
  const details=el('button','details-link','Details');details.type='button';details.onclick=()=>onDetails?.(q.game.id);
  const play=el('a','play-link launch',q.done?'Play again ↗':'Play ↗');play.href='?play='+encodeURIComponent(q.game.id);foot.append(details,play);
  body.append(top,el('h2','quest-text',q.text),bar,foot);card.append(art,body);list.append(card);
 });
 if(!data.rows.length)list.append(el('li','hub-empty','No quests today. Check back after the library loads.'));
 root.append(list);
 const bonus=el('p','quest-bonus');bonus.append(el('strong','','Daily bonus: '),document.createTextNode('finish all five for an extra +'+DAILY_BONUS.xp+' XP and +'+pay(DAILY_BONUS.tokens)+' Tokens. '+(account.state.profile?.pet?account.state.profile.pet.name+' adds '+account.state.profile.pet.boost+'% to every Token reward. ':'')),Object.assign(el('a','','Rewards go to your profile.'),{href:'?view=profile'}));bonus.querySelector('a').dataset.hubNav='profile';root.append(bonus);
 root.append(el('p','quest-note',done===data.rows.length&&data.rows.length?'All done for today. Nice work — come back tomorrow for five more.':'Progress updates as you play. Quests count what you do after they’re dealt, so earlier records don’t count.'));

 // Weekly quests: two harder quests with bigger rewards, new every Monday.
 let week={rows:[],resetAt:Infinity};try{week=weeklyRows(storage,catalog);}catch{}
 const weekly=el('section','quest-weekly'),whead=el('header','quest-weekly-head'),wcopy=el('div'),wclock=el('div','quest-clock'),wcount=el('strong','quest-countdown');
 wcopy.append(el('p','eyebrow','WEEKLY QUESTS'),el('h2','','This week’s challenges'),el('p','hub-description','Two bigger goals that last all week. Each one pays +'+WEEKLY_REWARD.xp+' XP and +'+pay(WEEKLY_REWARD.tokens)+' Tokens. New ones every Monday at midnight Central Time.'));
 wclock.append(el('span','','New weekly quests in'),wcount);whead.append(wcopy,wclock);weekly.append(whead);
 const wlist=el('ol','quest-list');wlist.setAttribute('aria-label','This week’s quests');
 week.rows.forEach((q,i)=>{
  const card=el('li','quest-card quest-card-weekly'+(q.done?' quest-done':''));
  if(q.game){const art=el('img','quest-cover');art.src=q.game.cover;art.alt='';art.loading='lazy';card.append(art);}
  else{const art=el('div','quest-cover quest-cover-arcade');art.setAttribute('aria-hidden','true');art.append(el('span','','★'));card.append(art);}
  const body=el('div','quest-body'),top=el('div','quest-top');top.append(el('span','quest-number','Weekly '+(i+1)),el('span','quest-game',q.game?q.game.title:'Across the arcade'),el('span','quest-status',q.done?'✓ Complete':'In progress'));
  const bar=el('progress','quest-progress');bar.max=1;bar.value=q.progress;bar.setAttribute('aria-label',q.text+': '+(q.done?'complete':amount(q)));
  const foot=el('div','quest-foot');foot.append(el('span','quest-amount',q.done?'Completed':amount(q)),el('span','reward-chip reward-gold','+'+WEEKLY_REWARD.xp+' XP · +'+pay(WEEKLY_REWARD.tokens)+' ◆'));
  if(q.game){const details=el('button','details-link','Details');details.type='button';details.onclick=()=>onDetails?.(q.game.id);const play=el('a','play-link launch',q.done?'Play again ↗':'Play ↗');play.href='?play='+encodeURIComponent(q.game.id);foot.append(details,play);}
  body.append(top,el('h2','quest-text',q.text),bar,foot);card.append(body);wlist.append(card);
 });
 if(!week.rows.length)wlist.append(el('li','hub-empty','No weekly quests yet. Check back after the library loads.'));
 weekly.append(wlist);root.append(weekly);

 const tick=()=>{if(!count.isConnected){clearInterval(timer);return;}const left=data.resetAt-Date.now(),wleft=week.resetAt-Date.now();if(left<=0||wleft<=0){clearInterval(timer);renderQuests({root,catalog,storage,onDetails});return;}count.textContent=untilLabel(left);wcount.textContent=longUntil(wleft);};
 tick();timer=setInterval(tick,1000);
}

/** Number of unfinished quests today, for the sidebar badge. */
export function questsLeft(storage,catalog){const {rows}=questRows(storage,catalog);return rows.filter(q=>!q.done).length;}
