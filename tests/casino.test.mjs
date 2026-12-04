import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import fs from 'node:fs';
import {handleVault} from '../lib/save-vault.mjs';
import {handleProfile,profileCatalogs,secureInt} from '../lib/profiles.mjs';
import {encodeSaveCode} from '../public/save-code.js';
import {GAMES,play,playProblem,WHEEL,WHEEL_TOTAL,PRIZE_FALLBACK,SCRATCH_SYMBOLS} from '../public/casino-model.js';
import {SHOP} from '../public/rewards-model.js';

const read=file=>JSON.parse(fs.readFileSync(new URL('../'+file,import.meta.url),'utf8'));
const catalogs=profileCatalogs(read('public/games.json'),read('public/junkyard-games.json'),read('playtest/catalog.json'));
function database(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0000_many_hellcat.sql','0002_arcade_presence.sql'])sql.exec(fs.readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').replaceAll('--> statement-breakpoint',''));
 const statement=(query,args=[])=>({bind:(...next)=>statement(query,next),async first(){return sql.prepare(query).get(...args)||null;},async run(){return sql.prepare(query).run(...args);},async all(){return {results:sql.prepare(query).all(...args)};}});
 return {sql,prepare:query=>statement(query),async batch(list){sql.exec('BEGIN');try{const out=[];for(const s of list)out.push(await s.all());sql.exec('COMMIT');return out;}catch(e){sql.exec('ROLLBACK');throw e;}}};
}
const origin='https://arcade.example';
/** A scripted random source: returns the queued numbers in order, then zeros. */
const scripted=list=>n=>{const v=list.length?list.shift():0;assert.ok(v<n,'scripted '+v+' must be under '+n);return v;};

const INPUTS={coin:{choice:'tails'},dice:{target:50},roulette:{choice:'red'},horse:{choice:0},rocket:{target:200},chests:{choice:0}};
test('the house keeps its edge: coin wins 1 in 5, every other game pays back about 85%',()=>{
 assert.equal(WHEEL_TOTAL,1000);
 const int=n=>Math.floor(Math.random()*n);
 for(const g of GAMES){let cost=0,paid=0;for(let i=0;i<300000;i++){const r=play(g.id,{bet:100,...INPUTS[g.id]},int);cost+=r.cost;paid+=r.payout;}
  const rtp=paid/cost;if(g.id==='coin')assert.ok(Math.abs(rtp-0.39)<0.01,'coin '+rtp);else assert.ok(rtp>0.80&&rtp<0.89,g.id+' '+rtp);}
});
test('secure rolls are uniform whole numbers',()=>{
 const seen=new Array(6).fill(0);for(let i=0;i<60000;i++){const v=secureInt(6);assert.ok(Number.isInteger(v)&&v>=0&&v<6);seen[v]++;}
 for(const c of seen)assert.ok(c>9000&&c<11000,String(seen));
});
test('scratch cards only ever show the prize they won',()=>{
 const int=n=>Math.floor(Math.random()*n);
 for(let i=0;i<5000;i++){const {detail}=play('scratch',{},int),count=new Map();for(const c of detail.cells)count.set(c,(count.get(c)||0)+1);
  const triples=[...count].filter(([,n])=>n>=3).map(([s])=>s);assert.equal(detail.cells.length,9);assert.ok(detail.cells.every(c=>SCRATCH_SYMBOLS.includes(c)));
  assert.deepEqual(triples,detail.win===null?[]:[detail.win]);}
});
test('bad bets are refused',()=>{
 assert.match(playProblem('slots',{bet:4}),/between/);assert.match(playProblem('slots',{bet:501}),/between/);assert.match(playProblem('slots',{bet:5.5}),/between/);
 assert.match(playProblem('coin',{bet:10,choice:'side'}),/heads/);assert.match(playProblem('dice',{bet:10,target:99}),/target/);
 assert.match(playProblem('baccarat',{}),/Casino/);assert.match(playProblem('roulette',{bet:10,choice:'blue'}),/bet/);assert.match(playProblem('horse',{bet:10,choice:5}),/horse/);
 assert.match(playProblem('rocket',{bet:10,target:105}),/Cash out/);assert.match(playProblem('chests',{choice:3}),/chest/);assert.equal(playProblem('skee',{}),'');assert.equal(playProblem('wheel',{}),'');
});

test('the server rolls results, pays out, refuses broke players and hands out rare prizes',async()=>{
 const DB=database(),env={DB,SAVE_VAULT_PEPPER:'unit-test-only-secret'},queue=[];
 const int=scripted(queue);
 const call=async(action,data,cookie)=>{const r=await handleProfile(new Request(origin+'/api/saves/profile/'+action,{method:data?'POST':'GET',headers:{'Content-Type':'application/json',origin,cookie},...(data?{body:JSON.stringify(data)}:{})}),env,catalogs,{int});return {status:r.status,data:await r.json()};};
 const claim=await handleVault(new Request(origin+'/api/saves/claim',{method:'POST',headers:{'Content-Type':'application/json',origin},body:JSON.stringify({password:'casinofan',payload:await encodeSaveCode([]),confirmed:true})}),env);
 const cookie=claim.headers.get('set-cookie').split(';')[0];
 assert.equal((await call('create',{username:'HighRoller'},cookie)).status,201);
 assert.equal((await call('casino',{game:'wheel'},cookie)).status,402);
 // Give the player 1,000 Tokens.
 DB.sql.prepare(`INSERT INTO arcade_profile_rewards (vault_id,reward_id,kind,day,xp,tokens,created_at) SELECT vault_id,'a:test','achievement',NULL,0,1000,0 FROM arcade_profiles`).run();
 DB.sql.prepare(`UPDATE arcade_profiles SET tokens=1000`).run();
 // Slots: three diamonds (position 19 of 20 on each reel) pays 250×.
 queue.push(18,18,18,99);
 let r=await call('casino',{game:'slots',bet:2},cookie);assert.equal(r.status,400);
 r=await call('casino',{game:'slots',bet:2*2+1},cookie);assert.equal(r.status,200);
 assert.deepEqual(r.data.result.detail.reels,['diamond','diamond','diamond']);assert.equal(r.data.result.payout,5*250);assert.equal(r.data.profile.tokens,1000-5+1250);
 // Losing coin flip.
 queue.push(1,50);r=await call('casino',{game:'coin',bet:100,choice:'tails'},cookie);
 assert.equal(r.data.result.detail.side,'heads');assert.equal(r.data.result.payout,0);assert.equal(r.data.profile.tokens,2145);
 // The mystery wedge gives 3 profile pictures the player doesn't own.
 const before=WHEEL.slice(0,WHEEL.findIndex(w=>w.pay==='pfp3')).reduce((n,w)=>n+w.w,0);
 queue.push(before,0,0,0,0);r=await call('casino',{game:'wheel'},cookie);
 assert.equal(r.data.result.prize.type,'pfp3');assert.equal(r.data.result.prize.items.length,3);assert.equal(r.data.result.prize.bonus,0);
 for(const id of r.data.result.prize.items)assert.ok(r.data.profile.items.includes(id)&&id.startsWith('pfp:'));
 assert.equal(r.data.profile.tokens,2145-50);
 // Owning every theme turns a free theme into Tokens instead.
 for(const t of SHOP.filter(i=>i.kind==='theme'))DB.sql.prepare(`INSERT INTO arcade_profile_items SELECT vault_id,?,0,0 FROM arcade_profiles`).run(t.id);
 queue.push(19,19,19);r=await call('casino',{game:'slots',bet:10},cookie);
 assert.deepEqual(r.data.result.detail.reels,['crown','crown','crown']);assert.equal(r.data.result.prize.type,'theme');assert.deepEqual(r.data.result.prize.items,[]);
 assert.equal(r.data.result.payout,250+PRIZE_FALLBACK.theme);assert.equal(r.data.profile.tokens,2095-10+250+400);
 // Casino plays don't count as Tokens earned and stay out of recent rewards.
 assert.equal(r.data.profile.earned,1000);assert.equal(r.data.profile.casino.plays,4);assert.equal(r.data.profile.casino.net,1735);
 assert.ok(r.data.profile.recent.every(x=>!x.id.startsWith('c:')));
});
