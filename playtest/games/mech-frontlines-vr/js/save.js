// The regular game's own save, read and written the same way. Mechs, Scrap, limbs, medals and a fight you left are one and the same in both.
import*as D from'mf/data.js';
import{NAMED,SLOTS,fits,blank}from'mf/parts.js';
import{MODES,TWISTS,MEDALS}from'mf/modes.js';
import{MAPS}from'mf/city.js';
import{snap,valid}from'mf/resume.js';
export const KEY='mech-frontlines-save-v1',ask=new URLSearchParams(location.search),test=ask.has('test'),tools=test||ask.has('tools')||location.pathname.startsWith('/api/playtest/');
// keep in step with public/games/mech-frontlines/js/main.js (tests/mech-vr-save.test.mjs compares them)
const fresh={scrap:0,frame:'starter',weapon:'cannon',pod:'missiles',mega:null,own:{f:['starter'],w:['cannon'],p:['missiles'],m:[]},build:{},best:[0,0,0],runs:0,met:[],set:{vol:.7,mus:.6,sens:1,q:window.arcadeSettings?.profile==='chromebook'?0:1},map:'downtown',diff:0,mode:'front',tw:[],mb:{},tot:{},medals:[],run:null};
export let save,slot=KEY;
export function load(){let s={};try{s=JSON.parse(localStorage.getItem(slot))||{};}catch{}
 save={...structuredClone(fresh),...s,own:{...structuredClone(fresh.own),...s.own},build:{...s.build},set:{...fresh.set,...s.set}};if(!D.FRAMES[save.frame])save.frame='starter';if(!D.WEAPONS[save.weapon])save.weapon='cannon';if(!D.PODS[save.pod])save.pod='missiles';if(save.mega&&!D.MEGAS[save.mega])save.mega=null;if(!MAPS[save.map])save.map='downtown';if(!MODES[save.mode])save.mode='front';save.tw=(save.tw||[]).filter(k=>TWISTS[k]);save.mb={...save.mb};save.tot={...save.tot};save.medals=[...(save.medals||[])];save.run=valid(save.run,MAPS);
 let back=0;for(const k in save.up||{})for(let l=0;l<save.up[k];l++)back+=D.oldUp(k,l);if(back){save.scrap+=back;save.refund=(save.refund||0)+back;}delete save.up;
 for(const k in save.build){const b=save.build[k];if(!D.FRAMES[k]){delete save.build[k];continue;}b.on||={};b.own||={};for(const q in b.on)if(!NAMED(b.on[q],q))delete b.on[q];}if(!open(save.diff))save.diff=0;return save;}
export const store=()=>{try{localStorage.setItem(slot,JSON.stringify(save));}catch{}};
export const real=()=>slot===KEY;
export function useTest(on){store();slot=on?KEY+'-test':KEY;load();store();}
export function wipeTest(){if(real())return;localStorage.removeItem(slot);load();store();}

export const KIND={f:[D.FRAMES,'frame'],w:[D.WEAPONS,'weapon'],p:[D.PODS,'pod'],m:[D.MEGAS,'mega']};
export const has=(k,id)=>save.own[k].includes(id),built=id=>save.build[id]||blank(),mine=id=>save.build[id]??=blank();
export const open=i=>i===0||save.best[i-1]>=10||slot!==KEY;
export const bestOf=k=>k==='front'?Math.max(...save.best):save.mb[k]||0;
export const unit=k=>MODES[k].unit==='fight'?'Fight':'Wave',where=r=>`${unit(r.mode)} ${r.wave+1}, ${MODES[r.mode].n}, ${MAPS[r.map].name}`;
export function buy(k,id){const[L,f]=KIND[k],q=L[id];if(has(k,id)||save.scrap<q.cost)return false;save.scrap-=q.cost;save.own[k].push(id);save[f]=id;store();return true;}
export function buyPart(id,s,p,cost){const m=mine(id);if(save.scrap<cost||(m.own[s]||[]).includes(p))return false;save.scrap-=cost;(m.own[s]??=[]).push(p);store();return true;}
export const unlockAll=()=>{Object.assign(save.own,{f:Object.keys(D.FRAMES),w:Object.keys(D.WEAPONS),p:Object.keys(D.PODS),m:Object.keys(D.MEGAS)});save.mega??='colossus';save.met=[...Object.keys(D.FOES),...Object.values(D.BOSSES).map(b=>b.k)];store();};
export const allLimbs=()=>{for(const f of save.own.f)for(const s of Object.keys(SLOTS))mine(f).own[s]=fits(f,s);store();};

export const medal=m=>{const[c,t]=m.f(save,{maps:Object.keys(MAPS).length});return{c:Math.min(c,t),t,done:c>=t,got:save.medals.includes(m.k)};},ready=()=>MEDALS.filter(m=>{const q=medal(m);return q.done&&!q.got;}).length;
export function collect(k){const m=MEDALS.find(q=>q.k===k);if(!medal(m).done||save.medals.includes(k))return false;save.medals.push(k);save.scrap+=m.r;store();return true;}

// Puts what a fight has earned so far into the save. Testing tools used in a real fight stop it from counting.
let banked=0;export const startBank=n=>{banked=n||0;},bankedNow=()=>banked;
export function bank(G){if(!G||G.tested&&real())return;const g=Math.floor(G.earned.scrap)-banked;if(g>0){save.scrap+=g;banked+=g;}const w=Math.max(0,['rest','shop'].includes(G.state)?G.wave:G.wave-1),t=save.tot,e=G.earned,o=G.bk??={};if(G.mode==='front')save.best[G.diff]=Math.max(save.best[G.diff]||0,w);else save.mb[G.mode]=Math.max(save.mb[G.mode]||0,w);for(const[k,v]of[['kills',e.kills],['bosses',e.bosses],['fus',e.fus||0],['megas',G.megaCalls||0]]){t[k]=(t[k]||0)+v-(o[k]||0);o[k]=v;}if(w>=5&&G.tw.length>=3)t.tw3=1;if(!(t.maps||=[]).includes(G.map))t.maps.push(G.map);save.run=G.over?null:snap(G,banked);store();}
load();
// another window changed it: take the newer one. What a fight adds is always added on top, so nothing is counted twice.
export const onOther=fn=>addEventListener('storage',e=>{if(e.key===slot){load();fn();}});
