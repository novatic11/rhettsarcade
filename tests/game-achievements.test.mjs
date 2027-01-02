import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import {GAME_ACHIEVEMENTS,gameAchievementDefs,gameAchievementReward,measure,saveReader} from '../public/game-achievements.js';
import {validStats} from '../public/arcade-model.js';
const read=p=>fs.readFileSync(new URL('../public/'+p,import.meta.url),'utf8'),games=[...JSON.parse(read('games.json')),...JSON.parse(read('junkyard-games.json'))];
const storage=rows=>({getItem:k=>k in rows?(typeof rows[k]==='string'?rows[k]:JSON.stringify(rows[k])):null});
const unlocked=rows=>gameAchievementDefs().filter(d=>measure(d.test,saveReader(storage(rows))).unlocked).map(d=>d.id);
const ids=(n,p='x')=>Array.from({length:n},(_,i)=>p+i),map=(keys,v=1)=>Object.fromEntries(keys.map(k=>[k,v])),big=1e13;
const range=(n,v)=>Object.fromEntries(Array.from({length:n},(_,i)=>[i+1,v]));
const {TROPHIES}=await import('../public/games/stellar-forge-2/js/data.js'),{TYPES}=await import('../public/games/arcade-tycoon/model.js'),{SK}=await import('../public/games/backrooms-for-survival/js/tree.js').then(m=>({SK:[...m.KEYS,...m.SUBKEYS]}));
const forgeIds=[...read('games/stellar-forge/index.html').matchAll(/\{id:'(\w+)',\s*name:.*?check:/g)].map(m=>m[1]);
const bfsIds=[...read('games/backrooms-for-science/index.html').matchAll(/\{ id: '(\w+)', n: /g)].map(m=>m[1]);
const heliosIds=[...read('games/rustbound-2-helios/index.html').matchAll(/key:"(\w+)",grp:"/g)].map(m=>m[1]);
const duckIds=['data.js','data2.js','modes.js'].flatMap(f=>[...read('games/ducks-vs-dogs-2/js/'+f).matchAll(/id: '(t_\w+)', name:/g)].map(m=>m[1]));
const missions=[...read('games/meridian-space-program/js/missions.js').matchAll(/id: '(m_\w+)'/g)].map(m=>m[1]);
const towns=['meadow','harbor','timber','quarry'],proto=o=>({best:big,plays:big,cleared:200,level:200,...o});
// One finished save per game, built from the ids and fields each game really writes.
const FULL={
 guanlongBest:'5000',guanlongCloset:{amber:9999,owned:Array.from({length:19},(_,i)=>i),records:{distance:5000,chain:20,gates:200,smashes:300}},
 ...Object.fromEntries(['beat_easy','beat_normal','beat_hard','beat_gm','beat_ph','beat_brx','story_gm','story_ph'].map(k=>['l0ns_'+k,true])),l0ns_met:ids(40),l0ns_ach:map(bfsIds),
 'square-off-best':'30','square-off-save-v1':{best:{easy:30,hard:30,insane:30},feats:['flawless','clutch','blitz','purist','arsenal'],weapons:ids(26),bosses:500,challenges:['oneanddone','lightsout',...ids(10)]},
 'square-off-2-save-v1':{unlocks:{kits:ids(42)},records:{standardWins:20,fastestWin:300,bossesBeaten:300,modulesBroken:200,challengeWins:2,endlessBest:20,dailyWins:12,rush:{clears:1,best:{n:9}},trials:ids(24),charsUsed:ids(40),feats:['flawless','nodash','speedrun','clutch','sixguns','sponge','knockout','glitch'],mp:{matches:9,coopWins:9,revives:99,versusWins:9,versusShutouts:9,squareWins:9,bossWins:9,bossRounds:99}}},
 'meridian_space_program_v1':{stats:{launches:99,recovered:99,lost:3},crew:[{evas:4}],missions:{done:map(missions,true)},designs:map(ids(4),{a:1}),tech:map(ids(25),true),totalScience:2e4,flags:ids(6).map(body=>({body}))},
 'sb.best':Object.fromEntries(Array.from({length:99},(_,i)=>['easy','normal','hard','intelligent'].map(d=>[i+':'+d,30])).flat()),
 'neon-slip-best':'9000','neon-slip-classic-best':'9000','neon-slip-medals':[true,true,true],'neon-slip-collection-v1':{coins:5000,runs:500,owned:['default',...ids(40)]},
 'stellar-forge-save':'SF1-'+btoa(JSON.stringify({ac:forgeIds,cc:500,gc:50})),'undercroft-save':{best:99,embers:5000},
 'rustbound2-colonies-save-v1':{state:{earned:1e6,stats:{launches:99,trips:99,produced:map(['metal','components','electronics','alloy','antimatter'],9999)},research:map(ids(27),true),buildings:map(ids(120),{}),stations:map(ids(2),{gate:true}),worlds:map(ids(10),{discovered:true,colony:true,recovered:{a:true}}),obj:{index:21}}},
 'stellar-forge-2-save-v1':{stats:map(['taps','overs','golds','comets','crystals'],1e6),trophies:TROPHIES.map(t=>t.id),relics:map(ids(48)),gal:{n:30,own:map(ids(82))}},
 'backrooms-for-survival-tree-v1':{seen:['level','store','works',...SK],won:['level','store','works',...SK],ends:['exit','null','stairs']},
 'boarded-up-save-v1':{maps:map(['market','station','yard','motel','ward','farm'],{wave:40,kills:900})},
 devolvingDesktop1:{seen:map(ids(50),1),wins:map(['easy','normal','hard','insane','nightmare'],3),scores:[{score:90000,diff:'Nightmare',round:10,win:true}],run:null},
 'mech-frontlines-save-v1':{best:[40,40,40],mb:map(['hold','blitz','rush','siege','clash'],40),medals:ids(24),own:{f:ids(38),w:ids(10),p:ids(6),m:ids(12)},tot:{kills:9999,bosses:99,fus:9,megas:9,tw3:1,maps:ids(7)}},
 'undercroft2-save-v1':{runs:99,best:60,wins:20,kills:9999,totalEmbers:9999,chars:map(['lampwright','tinker','penitent','thief'],true),seen:{weapons:map(ids(27)),relics:map(ids(36)),enemies:map(ids(23)),bosses:map(['choir','bishop','astrolabe','bloom','saint','digger','siren','carillon','mothqueen','abbot','rival'])}},
 'car-spleef-stats-v1':{wins:200,races:300},'rhettsArcade.carSpleef3d':{wins:200,played:300,mapWins:map(ids(30),9)},'crazysort.v1':{best:map(['easy','normal','hard','chaos','hyper'],200)},
 'arcade-tycoon-prototype-v1':{totalEarned:1e7,day:400,level:5,served:1e4,plays:1e4,reputation:99,staff:ids(6),items:Object.keys(TYPES).map(type=>({type,level:5})),upgrades:{a:17}},
 'ducks-vs-dogs-save-v1':{wins:99,bestKills:999,bestEndless:50,campaignMedals:map(ids(30),'GOLD')},
 'ducks-vs-dogs-2-save-v1':{owned:ids(34),items:{slot6:true,slot7:true,slot8:true},trophies:map(duckIds,'claimed'),life:{kills:9999},endless:{best:50},cleared:Object.fromEntries([1,2,3,4,5,6].flatMap(w=>[1,2,3,4,5,6,7,8].map(l=>[w+'-'+l,{clears:1}])))},
 'deep-signal-prototype-v1':proto({bestDepth:50}),'cargo-swing-prototype-v1':proto({bestCargo:99,perfects:200,bestPort:5}),
 'pocket-heist-prototype-v1':proto({stolen:1e6,medals:range(100,3),gear:{smoke:3,decoy:3,emp:3,shoes:2,hands:2,suit:2}}),
 'ricochet-club-prototype-v1':proto({stars:range(80,3)}),'parcel-panic-prototype-v1':proto({stars:range(60,3),daily:{best:1}}),'odd-hours-prototype-v1':proto({nights:range(7,true)}),
 'rustbound-save-v1':{credits:1e6,connections:Array(20).fill({}),stations:[{}],playerGates:[{},{}],buildings:Array.from({length:70},(_,i)=>({type:i?'t'+i%9:'observatory',body:'b'+i%5}))},
 'rustbound-2-demo-v1':{campaign:{money:1e6,stations:{items:[{}]},industry:{completed:['a']},progress:{landed:['cinder',...ids(12)],flags:[{}],research:ids(6),systems:ids(6)}}},
 'trb:index':ids(3).map(id=>({id,difficulty:'nightmare',elapsed:20000})),
 'switchyard-stats-v1':{delivered:999,streak:50,runs:50,unlocked:['classic','copper','midnight','gold','glacier'],records:Object.fromEntries(towns.flatMap(t=>[[t+':local',{medal:'GOLD'}],[t+':rush',{medal:'GOLD'}]]))},
 'stardust-foundry-v1':{total:1e10,clicks:5000,counts:[50,50,50,50,50,50],upgrades:[true,true,true,true]},'frontier-save-v1':{colony:{sol:99,pop:40,won:true,tech:['metal','orbit'],tiles:Array(20).fill({building:'port'})}},
 'squircle-siege-v1':{progress:range(15,{'easy:standard':{lives:150},'hard:standard':{lives:9},'hard:ultimate':{lives:1},'hard:fast':{lives:1},'hard:tough':{lives:1},'hard:cap':{lives:1}})},
 ...Object.fromEntries(['afterimage','midnight-kitchen','laserline','bridgewright','cloudkeeper','starball'].map(g=>[g+'-prototype-v1',proto({cleared:6})])),
 'rb2-ach-v1':map(heliosIds),'ghost-shift-v1':'900','riftlash-v1':'5000','last-tide-v1':{done:[0,1,2,3,4,5,6,7],end:true},'puff-pile-v1':{best:9999,topTier:8},'mothwire-v1':{record:99,checkpoint:{wave:7}}
};
test('every game has achievements with sound ids, text and rewards',()=>{
 for(const g of games)assert.ok(GAME_ACHIEVEMENTS[g.id]?.length>=4,g.id+' needs achievements');
 const defs=gameAchievementDefs();assert.equal(new Set(defs.map(d=>d.id)).size,defs.length);
 for(const d of defs){assert.ok(Number.isInteger(d.tokens)&&d.tokens>=15&&d.tokens<=500,d.id);assert.ok(d.title&&/[.!?]$/.test(d.description),d.id);assert.ok(Number.isInteger(gameAchievementReward(d.id).xp),d.id);}
 for(const [id,rows]of Object.entries(GAME_ACHIEVEMENTS))assert.equal(new Set(rows.map(r=>r[1])).size,rows.length,id+' repeats a title');
});
test('a finished save unlocks everything, and empty or broken saves unlock nothing',()=>{
 const got=new Set(unlocked(FULL));assert.deepEqual(gameAchievementDefs().map(d=>d.id).filter(id=>!got.has(id)),[]);
 assert.deepEqual(unlocked({}),[]);
 for(const junk of ['null','[]','{}','"x"','{"best":"9","records":[1],"stats":null,"state":true,"campaign":"x","progress":[null]}'])assert.deepEqual(unlocked(Object.fromEntries(Object.keys(FULL).map(k=>[k,junk]))),[],junk);
});
test('unlocks past the old limit of 512 are remembered',()=>{
 const at=Date.now()-1000,all=gameAchievementDefs().map(d=>d.id);assert.equal(Object.keys(validStats({unlocked:map(all,at)}).unlocked).length,all.length);
});
