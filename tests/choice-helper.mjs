// Shared by the release tests: runs the real Rhett's Choice code from public/app.js in a sandbox.
// Rhett's Choice picks one main-library game a day (Central time midnight) from the games with a
// card description, in library order, and shows that description.
import fs from 'node:fs';import vm from 'node:vm';import assert from 'node:assert/strict';
const source=fs.readFileSync(new URL('../public/app.js',import.meta.url),'utf8');

export function dailyChoice(games){
 const nodes=new Map(),node=k=>{if(!nodes.has(k))nodes.set(k,{style:{setProperty(){}},classList:{toggle(){}},replaceChildren(){},setAttribute(){},removeAttribute(){}});return nodes.get(k);};
 const ctx={games,arcadeTints:{},$:node,document:{createTextNode:s=>s},element:()=>'',save(){},Date,Intl};vm.createContext(ctx);
 vm.runInContext(source.slice(source.indexOf('const choiceDateFormat'),source.indexOf('const arcadeTints')),ctx);
 vm.runInContext(source.slice(source.indexOf('function renderFeatured('),source.indexOf('function syncFeatured(')),ctx);
 const choices=games.filter(g=>typeof g.description==='string'&&g.description.trim());
 /** The pick for the i-th day after 1 Oct 2026, checked at both ends of that Central day. */
 const pick=i=>{
  const schedule=ctx.choiceSchedule(Date.UTC(2026,9,1+i,17));ctx.renderFeatured(schedule.start);
  const href=node('.feature-actions .primary').href,quote=node('.choice-quote').textContent,number=node('.feature-number').textContent;
  ctx.renderFeatured(schedule.next-1);assert.equal(node('.feature-actions .primary').href,href,'the pick holds all day');
  return {id:decodeURIComponent(href.replace('?play=','')),quote,number,day:schedule.day};
 };
 return {choices,pick,node,ctx};
}

/** Asserts that a main-library game shows up exactly once per cycle with its own description. */
export function assertDailyChoice(games,id){
 const {choices,pick}=dailyChoice(games),game=games.find(g=>g.id===id);
 assert(game,id+' is in the main library');assert(choices.includes(game),id+' has a card description');
 let seen=0;
 for(let i=0;i<choices.length;i++){const p=pick(i),index=choices.findIndex(g=>g.id===p.id);assert.equal(index,((p.day%choices.length)+choices.length)%choices.length);assert.equal(p.number,String(index+1).padStart(2,'0')+' / '+String(choices.length).padStart(2,'0'));if(p.id===id){seen++;assert.equal(p.quote,game.description);}}
 assert.equal(seen,1,id+' appears once per cycle');
}
