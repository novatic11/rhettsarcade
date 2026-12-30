import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile} from '../lib/profiles.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {CARDS,GEM_CAP} from '../public/cards-model.js';
import {BATTLE,TYPES,ENERGY,RULES,HOUSE,HAND_MAX,TURN_LIMIT,DECK_SIZE,attackText,abilityText,supportText,deckProblem,newBattle,act,waitingOn,playable,attackProblem,attackDamage,retreatCost,hpLeft,maxHp,canPay,isBasic,team} from '../public/clash-model.js';
import {LOANERS,LOANER,FOES,FOE,LEVELS,DAILY_GEMS,DAILY_WINS} from '../public/clash-decks.js';
import {think} from '../public/clash-ai.js';
import {soloBattle,computerMove,replay} from '../public/clash-solo.js';

const ids=a=>Object.values(a);
function auto(s,level=[2,2]){const log=[];while(s.phase!=='over'){const p=waitingOn(s)[0],x=think(s,p,level[p]);act(s,p,x);log.push([p,x]);assert.ok(log.length<2000);}return log;}
/** A battle in the main phase with exactly these Fighters, for checking one rule at a time. */
function board(mine,theirs,{turn=5}={}){
 const s=newBattle(1,[LOANER.brawl,LOANER.brawl]);act(s,0,think(s,0));act(s,1,think(s,1));let u=9000;
 const f=x=>({u:++u,id:x.id||x,under:[],dmg:0,e:[],tool:null,psn:false,brn:false,mind:null,mindAt:0,born:1,grew:0,used:0,held:0,tired:0,brace:null,...(x.id?x:{})});
 s.cur=0;s.turn=turn;[mine,theirs].forEach((list,p)=>{const me=s.players[p];me.active=f(list[0]);me.bench=list.slice(1).map(f);me.hand=[];me.points=0;me.now=null;});return s;
}
const give=(s,p,id)=>{const c={u:++s.uid+20000,id};s.players[p].hand.push(c);return c;};

test('every Trading Card has a battle side with working text',()=>{
 assert.equal(ids(BATTLE).length,CARDS.length);for(const c of CARDS)assert.ok(BATTLE[c.id],c.id);
 for(const c of ids(BATTLE)){
  const text=c.kind==='fighter'?c.attacks.map(attackText).join(' ')+abilityText(c):supportText(c);assert.doesNotMatch(text,/undefined|NaN|null/,c.id);
  if(c.kind!=='fighter'){assert.ok(text.length>10,c.id);continue;}
  assert.ok(TYPES[c.type]&&c.stage<=2&&c.attacks.length>=1&&c.attacks.length<=2,c.id);assert.ok(c.hp>=50&&c.hp<=220&&c.hp%10===0,c.id+' '+c.hp);
  for(const a of c.attacks)assert.ok(a.dmg>=10&&a.dmg<=230&&a.dmg%10===0,c.id+' '+a.dmg);
  if(c.from){assert.equal(BATTLE[c.from].type,c.type,c.id);assert.ok(BATTLE[c.from].evolves);}
  assert.equal(c.points,c.tier==='s'?3:'lm'.includes(c.tier)?2:1);
 }
});
test('ready-made decks and house cards are legal',()=>{
 for(const d of [...LOANERS,...FOES.flatMap(f=>f.decks)])assert.equal(deckProblem(d),'',d.id);
 assert.deepEqual(LOANERS.map(d=>d.energy[0]).sort(),[...ENERGY].sort());assert.ok(HOUSE.every(id=>BATTLE[id]));
});
test('deck rules: 20 cards, two per name, a Basic, one to three Energy, and only cards you have',()=>{
 const d={cards:[...LOANER.brawl.cards],energy:['S']},own=new Map(d.cards.map(id=>[id,2]));assert.equal(deckProblem(d,own),'');
 assert.match(deckProblem({...d,cards:d.cards.slice(1)}),/Add 1 more/);assert.match(deckProblem({...d,energy:[]}),/Energy/);assert.match(deckProblem({...d,energy:['N']}),/Energy/);
 assert.match(deckProblem({...d,cards:[...d.cards.slice(3),'so2-ember','arc-ember','rb-ember']}),/named Ember/);
 assert.match(deckProblem(d,new Map()),/You don’t have/);assert.match(deckProblem({...d,cards:[...d.cards.slice(1),'__proto__']}),/can’t battle/);assert.match(deckProblem(null),/deck/);
});
test('the same seed and moves always give the same battle, and every battle ends',()=>{
 for(let i=0;i<300;i++){const a=LOANERS[i%8],b=FOES[(i*3)%8].decks[2],s=newBattle(i,[a,b]),log=auto(s),t=newBattle(i,[a,b]);for(const [p,x]of log)act(t,p,x);assert.deepEqual(t,s);
  assert.ok(s.turn<=TURN_LIMIT+1);
  for(const p of s.players)assert.ok(p.hand.length<=HAND_MAX+3);
  // No card is ever lost or copied.
  const seen=s.players.flatMap(p=>[...p.deck,...p.hand,...p.discard,...team(p).flatMap(f=>[f,...f.under,...(f.tool?[f.tool]:[])])]);if(s.place)seen.push(s.place);assert.equal(new Set(seen.map(c=>c.u)).size,seen.length);assert.equal(seen.length,DECK_SIZE*2);}
});
test('the opening hand always has a Basic, and nobody evolves or gets Energy too early',()=>{
 for(let i=0;i<200;i++){const s=newBattle(i,[LOANER.steel,LOANER.blaze]);assert.ok(s.players.every(p=>p.hand.length===5&&p.hand.some(c=>isBasic(c.id))));
  act(s,0,think(s,0));act(s,1,think(s,1));assert.equal(s.turn,1);assert.equal(s.cur,s.first);assert.equal(s.players[s.first].now,null);assert.ok(s.players[s.first].next);
  const evo=s.players[s.first].hand.find(c=>BATTLE[c.id].stage);if(evo)assert.equal(playable(s,s.first,evo).ok,false);
  act(s,s.cur,{t:'end'});if(s.phase==='over')continue;assert.equal(s.turn,2);assert.ok(s.players[s.cur].now);}
});
test('one Energy, one Supporter and one retreat each turn',()=>{
 const s=board(['dvd-mutt','so2-pip','so2-brick'],['dvd-mutt']),me=s.players[0];me.now='S';act(s,0,{t:'energy',on:me.active.u});assert.throws(()=>act(s,0,{t:'energy',on:me.active.u}),/No Energy left/);
 const a=give(s,0,'bfs-radio-operator'),b=give(s,0,'tf-mail-train');act(s,0,{t:'play',u:a.u});assert.throws(()=>act(s,0,{t:'play',u:b.u}),/one Supporter/);
 const old=me.active.u;act(s,0,{t:'retreat',to:me.bench[0].u});assert.equal(me.bench[0].u,old);assert.equal(me.bench[0].e.length,0);me.active.e=['S','S','S'];assert.throws(()=>act(s,0,{t:'retreat',to:me.bench[0].u}),/already retreated/);
});
test('weakness adds 20, points follow rarity, and three points win',()=>{
 const s=board([{id:'so2-prototype',e:['M','M']}],['so2-lumen','so2-pip']),a=BATTLE['so2-prototype'].attacks[0];assert.equal(attackDamage(s,0,s.players[0].active,a,s.players[1].active),a.dmg);
 const t=board([{id:'bfs-smiler',e:['D','D','D']}],['so2-lumen','so2-pip']);const g=BATTLE['bfs-smiler'].attacks[0];assert.equal(attackDamage(t,0,t.players[0].active,g,t.players[1].active),g.dmg+20);
 s.players[1].active.dmg=maxHp(s,s.players[1].active)-10;act(s,0,{t:'attack',i:0});assert.equal(s.players[0].points,2);assert.deepEqual(waitingOn(s),[1]);act(s,1,{t:'promote',to:s.players[1].bench[0].u});assert.equal(s.cur,1);assert.equal(s.turn,6);
 const w=board([{id:'so2-prototype',e:['M','M']}],[{id:'so2-flip'},'so2-pip']);w.players[1].active.dmg=maxHp(w,w.players[1].active)-10;act(w,0,{t:'attack',i:0});assert.equal(w.phase,'over');assert.equal(w.winner,0);
 // Nobody left to send out loses too.
 const e=board([{id:'so2-prototype',e:['M','M']}],[{id:'so2-pip',dmg:50}]);act(e,0,{t:'attack',i:0});assert.equal(e.winner,0);assert.equal(e.why,'empty');
});
test('evolving keeps damage and Energy, cures conditions and needs a turn in play',()=>{
 const s=board([{id:'dvd-mutt',dmg:20,e:['S'],mind:'slp',psn:true}],['so2-pip']),c=give(s,0,'dvd-helmet-hound'),f=s.players[0].active;assert.throws(()=>act(s,0,{t:'play',u:c.u}),/Choose/);
 act(s,0,{t:'play',u:c.u,on:f.u});assert.deepEqual([f.id,f.dmg,f.e.length,f.mind,f.psn],['dvd-helmet-hound',20,1,null,false]);
 const k=give(s,0,'dvd-knight-mastiff');assert.equal(playable(s,0,k).ok,false);
 const t=board(['dvd-mutt'],['so2-pip']);const candy=give(t,0,'rb-launchpad');assert.equal(playable(t,0,candy).ok,false);give(t,0,'dvd-knight-mastiff');act(t,0,{t:'play',u:candy.u,on:t.players[0].active.u});assert.equal(t.players[0].active.id,'dvd-knight-mastiff');
});
test('conditions stop attacks and hurt between turns',()=>{
 const s=board([{id:'dvd-mutt',e:['S'],mind:'par',mindAt:4,psn:true}],['so2-titan']);assert.match(attackProblem(s,0,0),/Paralyzed/);const f=s.players[0].active;act(s,0,{t:'end'});assert.equal(f.dmg,10);assert.equal(f.mind,null);
 const t=board([{id:'dvd-mutt',e:['S'],mind:'slp'}],['so2-titan']);assert.match(attackProblem(t,0,0),/Asleep/);
 assert.equal(canPay(['S','N'],['S']),false);assert.equal(canPay(['S','N'],['S','F']),true);assert.equal(canPay(['S','N'],['F','F']),false);
});
test('tools, places and abilities change the numbers they say they do',()=>{
 const s=board(['dvd-mutt','so2-pip'],['dvd-knight-mastiff']),me=s.players[0],before=maxHp(s,me.active);act(s,0,{t:'play',u:give(s,0,'ucr-elastic-heart').u,on:me.active.u});assert.equal(maxHp(s,me.active),before+20);
 act(s,0,{t:'play',u:give(s,0,'bfs-cave-system').u});assert.equal(maxHp(s,me.active),before+40);const r=retreatCost(s,0);act(s,0,{t:'play',u:give(s,0,'bfs-school-hallway').u});assert.equal(retreatCost(s,0),Math.max(0,r-1));
 const a=BATTLE['dvd-mutt'].attacks[0];assert.equal(attackDamage(s,0,me.active,a,s.players[1].active),Math.max(0,a.dmg-20));
 act(s,0,{t:'play',u:give(s,0,'bfs-async-intern').u});assert.equal(attackDamage(s,0,me.active,a,s.players[1].active),Math.max(0,a.dmg-10));
});
test('illegal moves are refused and change nothing',()=>{
 const s=board(['dvd-mutt','so2-pip'],['so2-brick','so2-pip']),before=JSON.stringify(s);
 for(const x of [null,{},{t:'attack',i:0},{t:'attack',i:9},{t:'play',u:-1},{t:'energy',on:1},{t:'retreat',to:5},{t:'promote',to:1},{t:'setup',active:1},{t:'ability',u:s.players[0].active.u},{t:'__proto__'}])assert.throws(()=>act(s,0,x));
 assert.throws(()=>act(s,1,{t:'end'}),/turn/);assert.equal(JSON.stringify(s),before);
});
test('harder opponents win more',()=>{
 let easy=0,n=0;for(const a of LOANERS)for(const b of LOANERS)for(let k=0;k<4;k++){const s=newBattle(k*99+n,[a,b]);auto(s,[2,0]);n++;if(s.winner===0)easy++;}assert.ok(easy/n>.7,easy/n+'');
});

// ---------- Server ----------
const origin='https://arcade.example';
function database(){
 const sql=new DatabaseSync(':memory:');for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:q=>statement(q),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
async function player(){
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},headers=cookie=>({'Content-Type':'application/json',origin,cookie});
 const cookie=(await handleVault(new Request(origin+'/api/saves/claim',{method:'POST',headers:headers(''),body:JSON.stringify({password:'secretwordclash',payload:await encodeSaveCode([]),confirmed:true})}),env)).headers.get('set-cookie').split(';')[0];
 const call=async(action,data)=>{const r=await handleProfile(new Request(origin+'/api/saves/profile/'+action,{method:data?'POST':'GET',headers:headers(cookie),...(data?{body:JSON.stringify(data)}:{})}),env,{achievements:new Set(),quests:new Set(),weekly:new Set()});return {status:r.status,data:await r.json()};};
 const ok=async(...a)=>{const r=await call(...a);assert.ok(r.status<300,a[0]+': '+r.data.message);return r.data;};await ok('create',{username:'Clasher'});await ok('gems');
 const vault=DB.sql.prepare('SELECT vault_id FROM arcade_profiles').get().vault_id;
 return {DB,call,ok,vault,empty:()=>DB.sql.prepare('UPDATE arcade_card_wallets SET gems=0,updated_at=?').run(Date.now()),own:(id,n=1)=>{for(let i=0;i<n;i++)DB.sql.prepare('INSERT INTO arcade_cards VALUES (?,?,?,0,1)').run(vault,(id+i+'x').split('').map(c=>c.charCodeAt(0).toString(16)).join('').slice(0,40),id);}};
}
/** Plays a started battle as the player would, returning the moves. */
function playOut(b){const s=soloBattle(b.seed,b.deck,FOE[b.foe],b.level),log=[];while(s.phase!=='over'){const x=computerMove(s,b.level);if(x)act(s,1,x);else{const y=think(s,0,2);act(s,0,y);log.push(y);}}return {s,log};}
async function winOnce(p,foe,level){for(let i=0;i<40;i++){const b=await p.ok('clash-start',{foe,level,loaner:'steel',rules:RULES}),{s,log}=playOut(b);if(s.winner===0)return {b,log};}throw Error('never won');}

test('a Solo win is checked by the server and pays once',async()=>{
 const p=await player();p.empty();const {b,log}=await winOnce(p,'mutt',0),gems=async()=>(await p.ok('gems')).wallet.now;
 assert.equal((await p.call('clash-finish',{battle:b.battle,log:log.slice(0,-1)})).status,400);assert.equal((await p.call('clash-finish',{battle:b.battle,log:[...log,{t:'end'}]})).status,400);assert.equal((await p.call('clash-finish',{battle:'x',log})).status,409);
 const both=await Promise.all([p.call('clash-finish',{battle:b.battle,log}),p.call('clash-finish',{battle:b.battle,log})]);assert.equal(both.filter(r=>r.status===200).length,1);
 assert.ok(Math.abs(await gems()-LEVELS[0].first)<=1);const o=await p.ok('clash');assert.deepEqual(o.wins,[['mutt',0,1]]);assert.equal(o.today,0);
});
test('after the first win, only a few wins a day pay',async()=>{
 const p=await player();p.empty();let total=0;for(let i=0;i<DAILY_WINS+2;i++){const {b,log}=await winOnce(p,'mutt',0),r=await p.ok('clash-finish',{battle:b.battle,log});total+=r.gems;p.DB.sql.exec('DELETE FROM save_limits');}
 assert.equal(total,LEVELS[0].first+DAILY_WINS*DAILY_GEMS);
});
test('losing pays nothing, and harder levels open one at a time',async()=>{
 const p=await player();p.empty();assert.equal((await p.call('clash-start',{foe:'mutt',level:1,loaner:'steel',rules:RULES})).status,403);assert.equal((await p.call('clash-start',{foe:'__proto__',level:0,loaner:'steel',rules:RULES})).status,404);assert.equal((await p.call('clash-start',{foe:'mutt',level:0,loaner:'steel',rules:'old'})).status,409);
 const b=await p.ok('clash-start',{foe:'mutt',level:0,loaner:'steel',rules:RULES}),s=soloBattle(b.seed,b.deck,FOE.mutt,0);let x;while((x=computerMove(s,0)))act(s,1,x);
 const r=await p.ok('clash-finish',{battle:b.battle,log:[{t:'concede'}]});assert.equal(r.won,false);assert.equal(r.gems,0);assert.ok((await p.ok('gems')).wallet.now<=1);assert.ok(GEM_CAP>0);
});
test('decks are saved, checked against your binder and can be deleted',async()=>{
 const p=await player(),deck={cards:LOANER.brawl.cards,energy:['S']};assert.equal((await p.call('clash-save',{name:'Dogs',deck})).status,400);
 for(const [id,n]of new Map(deck.cards.map(id=>[id,deck.cards.filter(x=>x===id).length])))p.own(id,n);
 const saved=await p.ok('clash-save',{name:'  Dogs\u0000  ',deck});assert.equal(saved.decks[0].name,'Dogs');assert.deepEqual(saved.decks[0].cards,deck.cards);
 assert.ok((await p.ok('clash-start',{foe:'mutt',level:0,deck:saved.saved,rules:RULES})).seed>=0);
 // Selling a card the deck needs stops the deck from being used.
 p.DB.sql.prepare("DELETE FROM arcade_cards WHERE card_id='dvd-knight-mastiff'").run();assert.equal((await p.call('clash-start',{foe:'mutt',level:0,deck:saved.saved,rules:RULES})).status,409);
 assert.equal((await p.ok('clash-delete',{id:saved.saved})).decks.length,0);
});
test('checking a battle is quick enough for the server',()=>{
 let worst=0;for(let i=0;i<60;i++){const b={seed:i*7919,deck:LOANERS[i%8],foe:FOES[i%8].id,level:2},{log}=playOut(b),t=performance.now();replay(b.seed,b.deck,FOE[b.foe],2,log);if(i>10)worst=Math.max(worst,performance.now()-t);}assert.ok(worst<40,worst+'ms');
});
