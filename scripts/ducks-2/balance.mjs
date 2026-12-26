/* Balance report: node scripts/ducks-2/balance.mjs [level ids…]
   "margin" is how much stronger the waves (or the boss) can get before the bot wins only half its games. */
import {Worker,isMainThread,parentPort} from 'node:worker_threads';
import os from 'node:os';
import {fileURLToPath} from 'node:url';
import {loadGame,progress,play} from './sim.mjs';

const SEEDS=+(process.env.SEEDS||10);
function scaled(lv,k){return lv.boss?{...lv,bossHpK:(lv.bossHpK||1)*k}:{...lv,base:lv.base*k,grow:lv.grow*k};}
function trial(id,k,n){
  const rows=[];
  for(let s=1;s<=n;s++){const D=loadGame({seed:s*7919});progress(D,id);rows.push(play(D,scaled(D.LEVEL[id],k)));}
  const avg=f=>rows.reduce((t,r)=>t+f(r),0)/n;
  return{win:avg(r=>r.win),t:avg(r=>r.t),goose:avg(r=>r.goose),lost:avg(r=>r.lost),stuck:avg(r=>r.stuck)};
}
if(isMainThread){
  const D=loadGame(),ids=process.argv.length>2?process.argv.slice(2):D.LEVELS.map(l=>l.id).sort((a,b)=>D.LEVEL[a].w-D.LEVEL[b].w);
  const out={},queue=ids.slice(),n=Math.max(1,Math.min(ids.length,Math.floor(os.cpus().length*.75)));
  await Promise.all(Array.from({length:n},()=>new Promise((done,fail)=>{
    const w=new Worker(fileURLToPath(import.meta.url));w.on('error',fail);
    const next=()=>{const id=queue.shift();if(id)w.postMessage(id);else{w.terminate();done();}};
    w.on('message',r=>{out[r.id]=r;next();});next();
  })));
  console.log('level  win%  geese lost  time  margin');
  for(const id of ids){const r=out[id];console.log(id.padEnd(6),String(Math.round(r.win*100)).padStart(4),r.goose.toFixed(1).padStart(6),r.lost.toFixed(1).padStart(5),String(Math.round(r.t)).padStart(5),r.margin.toFixed(2).padStart(6),r.stuck?'STUCK '+r.stuck:'');}
}else parentPort.on('message',id=>{
  const base=trial(id,1,SEEDS);
  let lo=.4,hi=3.4;for(let i=0;i<5;i++){const mid=(lo+hi)/2;if(trial(id,mid,Math.ceil(SEEDS/2)).win>=.5)lo=mid;else hi=mid;}
  parentPort.postMessage({id,...base,margin:(lo+hi)/2});
});
