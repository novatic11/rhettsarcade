import {gameAchievementDefs,measure,saveReader} from './game-achievements.js';
import {achievementTier} from './rewards-model.js';
// Milestones read existing saves only. Recognized achievements remain unlocked after a fresh start.
const amount=v=>Number.isFinite(v)?Math.max(0,Math.min(1e10,v)):0;
const object=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const list=v=>Array.isArray(v)?v:[];
export function achievementList(storage,stats,catalog,favoriteIds=[]){
 const available=catalog.filter(g=>g.status!=='coming-soon'),byId=new Map(available.map(g=>[g.id,g])),rows=[];
 const tracked=available.map(g=>({game:g,...object(stats?.games?.[g.id])}));
 const played=tracked.filter(g=>amount(g.launches)>0),seconds=tracked.reduce((s,g)=>s+amount(g.seconds),0),launches=tracked.reduce((s,g)=>s+amount(g.launches),0);
 function add(id,title,description,current,target,gameId=null,unit='',tier=null){
  if(gameId&&!byId.has(gameId))return;
  current=amount(current);target=Math.max(1,amount(target));const recognized=stats?.unlocked?.[id],at=Number.isFinite(recognized)&&recognized>0&&recognized<=Date.now()?recognized:null,unlocked=!!at||current>=target;
  rows.push({id,title,description,gameId,tier:tier||achievementTier(id),category:gameId?byId.get(gameId).genre:'Arcade',gameTitle:gameId?byId.get(gameId).title:'Across the arcade',current:Math.min(current,target),target,unit,progress:unlocked?1:Math.min(1,current/target),unlocked,at});
 }
 add('first-launch','Welcome to the arcade','Launch any game.',played.length,1,null,'games');
 add('five-worlds','Five different worlds','Launch five different games.',played.length,5,null,'games');
 add('ten-worlds','Branching out','Launch ten different games.',played.length,10,null,'games');
 add('twenty-worlds','A world of possibilities','Launch twenty different games.',played.length,20,null,'games');
 const main=available.filter(g=>!g.archived&&!g.vr);
 if(main.length)add('full-library','The grand tour','Launch every game in the main collection.',played.filter(g=>!g.game.archived&&!g.game.vr).length,main.length,null,'games');
 add('ten-minutes','Settle in','Spend ten minutes in visible games.',seconds,600,null,'seconds');
 add('arcade-regular','Make yourself at home','Spend an hour in visible games.',seconds,3600,null,'seconds');
 add('five-hours','A familiar place','Spend five hours in visible games.',seconds,18000,null,'seconds');
 add('ten-hours','Part of the furniture','Spend ten hours in visible games.',seconds,36000,null,'seconds');
 for(const [id,title,target]of [['ten-launches','Back for more',10],['fifty-launches','Just one more game',50],['hundred-launches','A hundred beginnings',100]])add(id,title,'Launch games '+target+' times in total.',launches,target,null,'launches');
 const genres=new Set(played.map(g=>g.game.genre).filter(Boolean));
 add('three-genres','Mix it up','Try games from three genres.',genres.size,3,null,'genres');
 add('six-genres','A little of everything','Try games from six genres.',genres.size,6,null,'genres');
 const archives=played.filter(g=>g.game.archived).length;
 add('archive-explorer','Hidden gem','Launch a game from Archives.',archives,1,null,'games');
 add('archive-tour','Off the beaten path','Launch five different Archives games.',archives,5,null,'games');
 add('heart-collector','A few favorites','Favorite three games across the arcade.',new Set(list(favoriteIds).filter(id=>byId.has(id))).size,3,null,'favorites');
 // Per-game achievements (game-achievements.js) read each game's own save.
 const reader=saveReader(storage);
 for(const def of gameAchievementDefs()){
  if(!byId.has(def.gameId))continue;
  const m=measure(def.test,reader);add(def.id,def.title,def.description,m.current,m.target,def.gameId,'');
 }
 return rows;
}
