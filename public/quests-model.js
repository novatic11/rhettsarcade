// Daily quests: five quests in five different games, reset at midnight Central Time.
// Progress is measured from save counters that only go up, snapshotted when the day's quests are dealt.
import {STATS_KEY,readJSON,forgeSave} from './arcade-model.js';

export const QUESTS_KEY='rhetts-arcade-quests-v1',QUEST_ZONE='America/Chicago',QUESTS_PER_DAY=5;
// Bump when the quest lists change so saved quests from an older list are dealt again.
const QUEST_SET=2;
const dayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:QUEST_ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
const num=v=>{const n=Number(v);return Number.isFinite(n)?Math.max(0,Math.min(1e12,n)):0;};
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};

/** The quest day (YYYY-MM-DD) in Central Time. */
export function questDay(now=Date.now()){return dayFormat.format(now);}
/** Timestamp of the next midnight in Central Time (handles daylight saving). */
export function nextQuestReset(now=Date.now()){
 const day=questDay(now);let lo=now,hi=now+27*3600e3;
 while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(questDay(mid)===day)lo=mid;else hi=mid;}
 return hi;
}
function previousDay(day){const [y,m,d]=day.split('-').map(Number);return new Date(Date.UTC(y,m-1,d-1)).toISOString().slice(0,10);}

// --- Metrics: each reads a counter from a game's own save. ---
const at=(key,...path)=>storage=>{let v=readJSON(storage,key);for(const p of path)v=obj(v)[p];return v;};
const field=(key,...path)=>storage=>num(at(key,...path)(storage));
const entries=(key,...path)=>storage=>{const v=at(key,...path)(storage);return Array.isArray(v)?v:Object.values(obj(v));};
/** Sum of every number in an object or list (stars per level, best score per mode). */
const total=(key,...path)=>storage=>entries(key,...path)(storage).reduce((s,v)=>s+num(v),0);
/** How many entries pass a test. Lists count unique values, so a duplicate never counts twice. */
const count=(key,path,test=v=>v!==null&&v!==undefined&&v!==false&&v!==0)=>storage=>{const v=at(key,...path)(storage),rows=(Array.isArray(v)?[...new Set(v)]:Object.values(obj(v)));return rows.filter(test).length;};
const sum=(key,listKey,itemKey)=>storage=>entries(key,listKey)(storage).reduce((s,row)=>s+num(obj(row)[itemKey]),0);
const MERIDIAN='meridian_space_program_v1',SO2='square-off-2-save-v1',CS3D='rhettsArcade.carSpleef3d',DVD='ducks-vs-dogs-save-v1',DVD2='ducks-vs-dogs-2-save-v1';
const meridianTech=storage=>Object.entries(obj(at(MERIDIAN,'tech')(storage))).filter(([id,v])=>id!=='start'&&v===true).length;
const MEDAL_POINTS={BRONZE:1,SILVER:2,GOLD:3};
const duckMedals=storage=>entries(DVD,'campaignMedals')(storage).reduce((s,v)=>s+(MEDAL_POINTS[v]||0),0);
const forgeAchievements=storage=>{const ac=obj(forgeSave(storage)).ac;return Array.isArray(ac)?new Set(ac.filter(x=>typeof x==='string'&&x)).size:0;};
const winningTimes=count('sb.best',[],v=>Number.isFinite(v)&&v>0);

// Daily quests: short goals that ask for something new, not just time spent.
// Rows are [kind, text, metric, goal, unit]. A game with no rows here never gets a daily quest.
const SPECIFIC={
 'square-off-2':[
  ['win','Win a standard run in Square Off 2',field(SO2,'records','standardWins'),1,'wins'],
  ['bosses','Take down 4 bosses in Square Off 2',field(SO2,'records','bossesBeaten'),4,'bosses'],
  ['modules','Shoot 3 weapon modules off bosses in Square Off 2',field(SO2,'records','modulesBroken'),3,'modules'],
  ['chars','Play a run as a character you’ve never used in Square Off 2',count(SO2,['records','charsUsed']),1,'characters'],
  ['feats','Earn a feat you don’t have yet in Square Off 2',count(SO2,['records','feats']),1,'feats'],
  ['challenge','Win a challenge run in Square Off 2',field(SO2,'records','challengeWins'),1,'wins']],
 'car-spleef':[
  ['win','Be the last car standing in Car Spleef',field('car-spleef-stats-v1','wins'),1,'wins'],
  ['wins','Win 3 races in Car Spleef',field('car-spleef-stats-v1','wins'),3,'wins']],
 'car-spleef-3d':[
  ['arena','Win on an arena you’ve never won on in Car Spleef 3D',count(CS3D,['mapWins'],v=>num(v)>0),1,'arenas'],
  ['wins','Win 2 races in Car Spleef 3D',field(CS3D,'wins'),2,'wins']],
 'crazy-sort':[
  ['best','Beat one of your best scores in Crazy Sort',total('crazysort.v1','best'),1,'points']],
 'meridian-space-program':[
  ['science','Bring home 75 science in Meridian Space Program',field(MERIDIAN,'totalScience'),75,'science'],
  ['tech','Research a new technology in Meridian Space Program',meridianTech,1,'technologies'],
  ['launches','Launch 3 rockets in Meridian Space Program',field(MERIDIAN,'stats','launches'),3,'launches'],
  ['recover','Bring a vessel home safely in Meridian Space Program',field(MERIDIAN,'stats','recovered'),1,'vessels'],
  ['mission','Complete a mission in Meridian Space Program',count(MERIDIAN,['missions','done']),1,'missions']],
 'the-undercroft':[
  ['embers','Carry 10 embers out of The Undercroft',field('undercroft-save','embers'),10,'embers']],
 'ducks-vs-dogs':[
  ['wins','Win 2 battles in Ducks vs Dogs',field(DVD,'wins'),2,'wins'],
  ['medal','Earn or upgrade a campaign medal in Ducks vs Dogs',duckMedals,1,'medal points']],
 'ducks-vs-dogs-2':[
  ['clear','Clear 3 levels in Ducks vs. Dogs 2',sum(DVD2,'cleared','clears'),3,'levels'],
  ['newlevel','Beat a level you’ve never cleared in Ducks vs. Dogs 2',count(DVD2,['cleared'],r=>num(obj(r).clears)>0),1,'levels'],
  ['duck','Add a new duck to your flock in Ducks vs. Dogs 2',count(DVD2,['owned'],x=>typeof x==='string'&&x.length>0),1,'ducks']],
 'pocket-heist':[
  ['job','Crack a job you’ve never cleared in Pocket Heist',field('pocket-heist-prototype-v1','cleared'),1,'jobs'],
  ['medals','Earn 2 more medal stars in Pocket Heist',total('pocket-heist-prototype-v1','medals'),2,'stars']],
 'cargo-swing':[
  ['perfect','Make 3 perfect drops in Cargo Swing',field('cargo-swing-prototype-v1','perfects'),3,'drops']],
 'ricochet-club':[
  ['table','Clear a table you’ve never beaten in Ricochet Club',field('ricochet-club-prototype-v1','level'),1,'tables'],
  ['stars','Earn 4 more stars in Ricochet Club',total('ricochet-club-prototype-v1','stars'),4,'stars']],
 'parcel-panic':[
  ['route','Deliver a route you’ve never finished in Parcel Panic',field('parcel-panic-prototype-v1','level'),1,'routes'],
  ['stars','Earn 3 more route stars in Parcel Panic',total('parcel-panic-prototype-v1','stars'),3,'stars']],
 'odd-hours':[
  ['night','Survive a night you haven’t survived yet in Odd Hours',count('odd-hours-prototype-v1',['nights']),1,'nights']],
 'neon-slip':[
  ['skin','Unlock a new skin from the Neon Slip shop',count('neon-slip-collection-v1',['owned']),1,'skins']],
 'arcade-tycoon':[
  ['earn','Earn 25,000 in Arcade Tycoon',field('arcade-tycoon-prototype-v1','totalEarned'),25000,'earned'],
  ['days','Keep your arcade open 3 more days in Arcade Tycoon',field('arcade-tycoon-prototype-v1','day'),3,'days']],
 'rustbound':[
  ['build','Build 3 new buildings in Rustbound',storage=>entries('rustbound-save-v1','buildings')(storage).length,3,'buildings']],
 'stellar-forge':[
  ['achieve','Earn a new achievement in Stellar Forge',forgeAchievements,1,'achievements']],
 'slide-between':[
  ['course','Set a winning time on a new course in Slide Between',winningTimes,1,'courses']],
 'backrooms-for-science':[
  ['achieve','Unlock a new achievement in Backrooms: For Science',count('l0ns_ach',[]),1,'achievements'],
  ['entity','Encounter an entity you’ve never met in Backrooms: For Science',count('l0ns_met',[]),1,'entities']]
};

/** Every daily quest a game can offer. Ids are stable: gameId:kind. */
export function questsFor(game){
 return (SPECIFIC[game.id]||[]).map(([kind,text,metric,goal,unit])=>({id:game.id+':'+kind,gameId:game.id,text,metric,goal,unit}));
}
export function questGames(catalog){return catalog.filter(g=>g&&!g.archived&&!g.upcoming&&g.url&&g.status!=='coming-soon').sort((a,b)=>a.id<b.id?-1:a.id>b.id?1:0);}

function rng(seed){let h=1779033703^seed.length;for(let i=0;i<seed.length;i++){h=Math.imul(h^seed.charCodeAt(i),3432918353);h=h<<13|h>>>19;}return ()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
/** The same five quests for everyone on a given day, each in a different game. */
export function dealQuests(day,catalog){
 const random=rng('quests2:'+day),pool=questGames(catalog).filter(g=>questsFor(g).length),picks=[];
 while(pool.length&&picks.length<QUESTS_PER_DAY){
  const options=questsFor(pool.splice(Math.floor(random()*pool.length),1)[0]);
  picks.push(options[Math.floor(random()*options.length)]);
 }
 return picks;
}

function validState(raw){
 const s=obj(raw);
 return {v:1,set:num(s.set),day:typeof s.day==='string'?s.day:'',quests:(Array.isArray(s.quests)?s.quests:[]).slice(0,QUESTS_PER_DAY).filter(q=>q&&typeof q.id==='string').map(q=>({id:q.id,base:num(q.base),done:num(q.done)||null})),total:Math.floor(num(s.total)),streak:Math.floor(num(s.streak)),lastFull:typeof s.lastFull==='string'?s.lastFull:'',dev:typeof s.dev==='string'?s.dev:''};
}
// Quest state travels with the save password (save-code.js). Each copy remembers which browser dealt it,
// so a copy restored from another device keeps its baselines instead of being reset.
const DEVICE_KEY='rhetts-arcade-device-id';
export function deviceId(storage){try{let id=storage.getItem(DEVICE_KEY);if(!id){id=Math.random().toString(36).slice(2,12);storage.setItem(DEVICE_KEY,id);}return id;}catch{return 'local';}}
function save(storage,state){state.dev||=deviceId(storage);try{storage.setItem(QUESTS_KEY,JSON.stringify(state));}catch{}return state;}
function lookup(catalog){const map=new Map();for(const g of questGames(catalog))for(const q of questsFor(g))map.set(q.id,{...q,game:g});return map;}

/** Loads today's quests, dealing a fresh set (with baselines) when the Central Time day changes. */
export function ensureQuests(storage,catalog,now=Date.now()){
 const day=questDay(now),state=validState(readJSON(storage,QUESTS_KEY));
 if(state.day===day&&state.set===QUEST_SET&&state.quests.length)return state;
 const dealt=dealQuests(day,catalog);if(!dealt.length)return state;
 state.set=QUEST_SET;state.day=day;state.dev=deviceId(storage);state.quests=dealt.map(q=>({id:q.id,base:q.metric(storage),done:null}));
 return save(storage,state);
}

/** Current progress for today's quests. Lowers a baseline if that game's save was wiped. */
export function questRows(storage,catalog,now=Date.now()){
 const state=ensureQuests(storage,catalog,now),defs=lookup(catalog);let changed=false;
 const rows=state.quests.map(entry=>{
  const def=defs.get(entry.id);if(!def)return null;
  const value=def.metric(storage);if(value<entry.base){entry.base=value;changed=true;}
  const done=!!entry.done,current=done?def.goal:Math.min(def.goal,value-entry.base);
  return {...def,current,done,doneAt:entry.done,progress:done?1:current/def.goal};
 }).filter(Boolean);
 if(changed)save(storage,state);
 const streak=state.lastFull===state.day||state.lastFull===previousDay(state.day)?state.streak:0;
 return {day:state.day,rows,total:state.total,streak,resetAt:nextQuestReset(now)};
}

/** Marks finished quests complete. Returns the quests completed by this call. */
export function checkQuests(storage,catalog,now=Date.now()){
 const state=ensureQuests(storage,catalog,now),defs=lookup(catalog),fresh=[];
 for(const entry of state.quests){
  const def=defs.get(entry.id);if(!def||entry.done)continue;
  const value=def.metric(storage);if(value<entry.base)entry.base=value;
  if(value-entry.base>=def.goal){entry.done=now;state.total++;fresh.push(def);}
 }
 if(fresh.length){
  if(state.quests.length&&state.quests.every(q=>q.done)&&state.lastFull!==state.day){state.streak=state.lastFull===previousDay(state.day)?state.streak+1:1;state.lastFull=state.day;}
  save(storage,state);
 }
 return fresh;
}

/** After saves are restored from another device, unfinished quests restart from the restored counters. */
export function rebaselineQuests(storage,catalog,now=Date.now()){
 const state=ensureQuests(storage,catalog,now),defs=lookup(catalog);
 if(state.dev&&state.dev!==deviceId(storage)){state.dev=deviceId(storage);save(storage,state);return;}
 for(const entry of state.quests){const def=defs.get(entry.id);if(def&&!entry.done)entry.base=def.metric(storage);}
 save(storage,state);
}

// ---------- Weekly quests ----------
// Two harder quests each week (Monday to Sunday, Central Time) with bigger rewards.
export const WEEKLY_KEY='rhetts-arcade-weekly-v1',WEEKLY_PER_WEEK=2;
/** The quest week, named by its Monday (YYYY-MM-DD) in Central Time. */
export function weekKey(now=Date.now()){
 const [y,m,d]=questDay(now).split('-').map(Number),date=new Date(Date.UTC(y,m-1,d)),back=(date.getUTCDay()+6)%7;
 return new Date(Date.UTC(y,m-1,d-back)).toISOString().slice(0,10);
}
/** Timestamp of the next Monday midnight in Central Time. */
export function nextWeeklyReset(now=Date.now()){
 const week=weekKey(now);let t=now;
 for(let i=0;i<8;i++){t=nextQuestReset(t);if(weekKey(t)!==week)return t;}
 return t;
}
const gamesTried=storage=>Object.values(obj(obj(readJSON(storage,STATS_KEY)).games)).filter(g=>num(obj(g).launches)>0).length;
const achievementsUnlocked=storage=>Object.keys(obj(obj(readJSON(storage,STATS_KEY)).unlocked)).length;
// Weekly quests: bigger goals and personal records. A game with no rows here only appears in daily quests.
const WEEKLY_SPECIFIC={
 'square-off':[
  ['record','Survive more boss rounds than ever before in Square Off',field('square-off-best'),1,'rounds']],
 'square-off-2':[
  ['win','Win 3 standard runs in Square Off 2',field(SO2,'records','standardWins'),3,'wins'],
  ['bosses','Take down 20 bosses in Square Off 2',field(SO2,'records','bossesBeaten'),20,'bosses'],
  ['modules','Shoot 15 weapon modules off bosses in Square Off 2',field(SO2,'records','modulesBroken'),15,'modules'],
  ['chars','Play runs as 3 characters you’ve never used in Square Off 2',count(SO2,['records','charsUsed']),3,'characters'],
  ['endless','Beat your Endless record in Square Off 2',field(SO2,'records','endlessBest'),1,'rounds']],
 'car-spleef':[['wins','Win 10 races in Car Spleef',field('car-spleef-stats-v1','wins'),10,'wins']],
 'car-spleef-3d':[
  ['arena','Win on 4 arenas you’ve never won on in Car Spleef 3D',count(CS3D,['mapWins'],v=>num(v)>0),4,'arenas'],
  ['wins','Win 10 races in Car Spleef 3D',field(CS3D,'wins'),10,'wins']],
 'crazy-sort':[['best','Raise your Crazy Sort best scores by 40 bombs in total',total('crazysort.v1','best'),40,'bombs']],
 'meridian-space-program':[
  ['science','Bring home 600 science in Meridian Space Program',field(MERIDIAN,'totalScience'),600,'science'],
  ['tech','Research 4 new technologies in Meridian Space Program',meridianTech,4,'technologies'],
  ['mission','Complete 4 missions in Meridian Space Program',count(MERIDIAN,['missions','done']),4,'missions'],
  ['eva','Take 3 spacewalks in Meridian Space Program',sum(MERIDIAN,'crew','evas'),3,'spacewalks']],
 'the-undercroft':[
  ['embers','Carry 60 embers out of The Undercroft',field('undercroft-save','embers'),60,'embers'],
  ['record','Reach a deeper room than ever in The Undercroft',field('undercroft-save','best'),1,'rooms']],
 'ducks-vs-dogs':[
  ['medal','Earn 6 medal points in the Ducks vs Dogs campaign',duckMedals,6,'medal points'],
  ['endless','Beat your Endless record in Ducks vs Dogs',field(DVD,'bestEndless'),1,'waves']],
 'ducks-vs-dogs-2':[
  ['clear','Clear 12 levels in Ducks vs. Dogs 2',sum(DVD2,'cleared','clears'),12,'levels'],
  ['newlevel','Beat 4 levels you’ve never cleared in Ducks vs. Dogs 2',count(DVD2,['cleared'],r=>num(obj(r).clears)>0),4,'levels'],
  ['duck','Add 3 new ducks to your flock in Ducks vs. Dogs 2',count(DVD2,['owned'],x=>typeof x==='string'&&x.length>0),3,'ducks']],
 'pocket-heist':[
  ['job','Crack 5 new jobs in Pocket Heist',field('pocket-heist-prototype-v1','cleared'),5,'jobs'],
  ['record','Set a new best score in Pocket Heist',field('pocket-heist-prototype-v1','best'),1,'points']],
 'cargo-swing':[
  ['perfect','Make 20 perfect drops in Cargo Swing',field('cargo-swing-prototype-v1','perfects'),20,'drops'],
  ['record','Stack more cargo than ever before in Cargo Swing',field('cargo-swing-prototype-v1','bestCargo'),1,'cargo']],
 'deep-signal':[
  ['depth','Dive deeper than ever before in Deep Signal',field('deep-signal-prototype-v1','bestDepth'),1,'sectors'],
  ['record','Set a new high score in Deep Signal',field('deep-signal-prototype-v1','best'),1,'points']],
 'ricochet-club':[
  ['table','Clear 5 new tables in Ricochet Club',field('ricochet-club-prototype-v1','level'),5,'tables'],
  ['stars','Earn 15 more stars in Ricochet Club',total('ricochet-club-prototype-v1','stars'),15,'stars']],
 'parcel-panic':[
  ['route','Deliver 4 new routes in Parcel Panic',field('parcel-panic-prototype-v1','level'),4,'routes'],
  ['record','Set a new best score in Parcel Panic',field('parcel-panic-prototype-v1','best'),1,'points']],
 'odd-hours':[
  ['night','Survive 3 new nights in Odd Hours',count('odd-hours-prototype-v1',['nights']),3,'nights'],
  ['record','Set a new best score in Odd Hours',field('odd-hours-prototype-v1','best'),1,'points']],
 'neon-slip':[
  ['skin','Unlock 4 new skins from the Neon Slip shop',count('neon-slip-collection-v1',['owned']),4,'skins'],
  ['record','Set a new best score in Neon Slip',field('neon-slip-best'),1,'points']],
 'arcade-tycoon':[
  ['earn','Earn 250,000 in Arcade Tycoon',field('arcade-tycoon-prototype-v1','totalEarned'),250000,'earned'],
  ['location','Open a new location in Arcade Tycoon',field('arcade-tycoon-prototype-v1','level'),1,'locations']],
 'rustbound':[['build','Build 12 new buildings in Rustbound',storage=>entries('rustbound-save-v1','buildings')(storage).length,12,'buildings']],
 'stellar-forge':[['achieve','Earn 4 new achievements in Stellar Forge',forgeAchievements,4,'achievements']],
 'slide-between':[['course','Set winning times on 3 new courses in Slide Between',winningTimes,3,'courses']],
 'backrooms-for-science':[
  ['achieve','Unlock 4 new achievements in Backrooms: For Science',count('l0ns_ach',[]),4,'achievements'],
  ['endless','Go further than ever in Backrooms Endless mode',total('l0ns_endlessBest'),1,'floors']]
};
/** Arcade-wide weekly quests that work across every game. */
export const ARCADE_WEEKLY=[
 {id:'weekly:arcade:dailies',gameId:null,text:'Finish 20 daily quests this week',metric:field(QUESTS_KEY,'total'),goal:20,unit:'quests'},
 {id:'weekly:arcade:achievements',gameId:null,text:'Unlock 3 arcade achievements this week',metric:achievementsUnlocked,goal:3,unit:'achievements'},
 {id:'weekly:arcade:explore',gameId:null,text:'Try 2 games you’ve never played before',metric:gamesTried,goal:2,unit:'games'}
];
/** Every weekly quest a game can offer. Ids are stable: weekly:gameId:kind. */
export function weeklyFor(game){
 return (WEEKLY_SPECIFIC[game.id]||[]).map(([kind,text,metric,goal,unit])=>({id:'weekly:'+game.id+':'+kind,gameId:game.id,text,metric,goal,unit}));
}
/** All weekly quest ids for a catalog (the server uses this to check claims). */
export function weeklyIds(games){return [...ARCADE_WEEKLY.map(q=>q.id),...games.flatMap(g=>weeklyFor(g).map(q=>q.id))];}
/** The same two weekly quests for everyone: one in a game, one more across the arcade or in another game. */
export function dealWeekly(week,catalog){
 const random=rng('weekly2:'+week),pool=questGames(catalog).filter(g=>weeklyFor(g).length),picks=[];
 const take=list=>list[Math.floor(random()*list.length)];
 if(pool.length)picks.push(take(weeklyFor(pool.splice(Math.floor(random()*pool.length),1)[0])));
 if(random()<.4||!pool.length)picks.push(take(ARCADE_WEEKLY));
 else picks.push(take(weeklyFor(pool[Math.floor(random()*pool.length)])));
 return picks.slice(0,WEEKLY_PER_WEEK);
}
function weeklyLookup(catalog){const map=new Map(ARCADE_WEEKLY.map(q=>[q.id,{...q,game:null}]));for(const g of questGames(catalog))for(const q of weeklyFor(g))map.set(q.id,{...q,game:g});return map;}
function validWeekly(raw){const s=obj(raw);return {v:1,set:num(s.set),dev:typeof s.dev==='string'?s.dev:'',week:typeof s.week==='string'?s.week:'',quests:(Array.isArray(s.quests)?s.quests:[]).slice(0,WEEKLY_PER_WEEK).filter(q=>q&&typeof q.id==='string').map(q=>({id:q.id,base:num(q.base),done:num(q.done)||null})),total:Math.floor(num(s.total))};}
function saveWeekly(storage,state){state.dev||=deviceId(storage);try{storage.setItem(WEEKLY_KEY,JSON.stringify(state));}catch{}return state;}
/** Loads this week's quests, dealing a fresh pair (with baselines) when the week changes. */
export function ensureWeekly(storage,catalog,now=Date.now()){
 const week=weekKey(now),state=validWeekly(readJSON(storage,WEEKLY_KEY));
 if(state.week===week&&state.set===QUEST_SET&&state.quests.length)return state;
 const dealt=dealWeekly(week,catalog);if(!dealt.length)return state;
 state.set=QUEST_SET;state.week=week;state.dev=deviceId(storage);state.quests=dealt.map(q=>({id:q.id,base:q.metric(storage),done:null}));
 return saveWeekly(storage,state);
}
export function weeklyRows(storage,catalog,now=Date.now()){
 const state=ensureWeekly(storage,catalog,now),defs=weeklyLookup(catalog);let changed=false;
 const rows=state.quests.map(entry=>{
  const def=defs.get(entry.id);if(!def)return null;
  const value=def.metric(storage);if(value<entry.base){entry.base=value;changed=true;}
  const done=!!entry.done,current=done?def.goal:Math.min(def.goal,value-entry.base);
  return {...def,current,done,doneAt:entry.done,progress:done?1:current/def.goal};
 }).filter(Boolean);
 if(changed)saveWeekly(storage,state);
 return {week:state.week,rows,total:state.total,resetAt:nextWeeklyReset(now)};
}
/** Marks finished weekly quests complete. Returns the ones completed by this call. */
export function checkWeekly(storage,catalog,now=Date.now()){
 const state=ensureWeekly(storage,catalog,now),defs=weeklyLookup(catalog),fresh=[];
 for(const entry of state.quests){
  const def=defs.get(entry.id);if(!def||entry.done)continue;
  const value=def.metric(storage);if(value<entry.base)entry.base=value;
  if(value-entry.base>=def.goal){entry.done=now;state.total++;fresh.push(def);}
 }
 if(fresh.length)saveWeekly(storage,state);
 return fresh;
}
export function rebaselineWeekly(storage,catalog,now=Date.now()){
 const state=ensureWeekly(storage,catalog,now),defs=weeklyLookup(catalog);
 if(state.dev&&state.dev!==deviceId(storage)){state.dev=deviceId(storage);saveWeekly(storage,state);return;}
 for(const entry of state.quests){const def=defs.get(entry.id);if(def&&!entry.done)entry.base=def.metric(storage);}
 saveWeekly(storage,state);
}

// ---------- Account ----------
/** Marks today's and this week's quests done when the signed-in profile already collected them
 * (on any device). Returns true when anything changed. Reward ids match rewards-model.js. */
export function applyAccountQuests(storage,catalog,rewardIds,now=Date.now()){
 const have=new Set(Array.isArray(rewardIds)?rewardIds:[]);let changed=false;
 const daily=ensureQuests(storage,catalog,now);
 for(const q of daily.quests)if(!q.done&&have.has('q:'+daily.day+':'+q.id)){q.done=now;daily.total++;changed=true;}
 if(daily.quests.length&&daily.quests.every(q=>q.done)&&daily.lastFull!==daily.day&&changed){daily.streak=daily.lastFull===previousDay(daily.day)?daily.streak+1:1;daily.lastFull=daily.day;}
 if(changed)save(storage,daily);
 const weekly=ensureWeekly(storage,catalog,now);let wchanged=false;
 for(const q of weekly.quests)if(!q.done&&have.has('w:'+weekly.week+':'+q.id)){q.done=now;weekly.total++;wchanged=true;}
 if(wchanged)saveWeekly(storage,weekly);
 return changed||wchanged;
}
