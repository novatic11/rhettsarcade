// Search for the Wiki. Kept apart from the page so tests can use it.
export const plain=s=>String(s||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f’'‘"“”.]/g,'').replace(/[^\p{L}\p{N}+%]+/gu,' ').trim();
/** Lowercase copies of what gets searched, made once when the Wiki loads. */
export function prepare(data){
 const games=data.games.map(g=>plain(g.title));
 return {games:data.games,items:data.items.map((i,at)=>({...i,at,name:plain(i.n),kind:plain(i.k),game:games[i.g],body:plain([i.d,i.x,...(i.f||[])].join(' '))}))};
}
// How many typing slips apart two words are, giving up past the limit.
function slips(a,b,limit){
 if(Math.abs(a.length-b.length)>limit)return limit+1;let before=null,last=Array.from({length:b.length+1},(_,i)=>i);
 for(let i=1;i<=a.length;i++){const row=[i];for(let j=1;j<=b.length;j++){row[j]=Math.min(last[j]+1,row[j-1]+1,last[j-1]+(a[i-1]===b[j-1]?0:1));if(i>1&&j>1&&a[i-1]===b[j-2]&&a[i-2]===b[j-1])row[j]=Math.min(row[j],before[j-2]+1);}if(Math.min(...row)>limit)return limit+1;before=last;last=row;}
 return last[b.length];
}
const singular=w=>w.length>3&&w.endsWith('s')&&!w.endsWith('ss')?w.slice(0,-1):w;
function score(item,query,words){
 let total=item.name===query?1000:item.name.startsWith(query+' ')?500:item.name.startsWith(query)?400:(' '+item.name+' ').includes(' '+query+' ')?300:0;
 for(const w of words){
  const name=' '+item.name;
  if(name.includes(' '+w+' ')||name.endsWith(' '+w))total+=60;else if(name.includes(' '+w))total+=45;else if(name.includes(w))total+=25;
  else if((' '+item.kind).includes(' '+w))total+=20;else if((' '+item.game).includes(' '+w))total+=15;
  else if((' '+item.body).includes(' '+w))total+=5;else return 0;
 }
 return total+(item.k==='Game'?20:0);
}
/** Entries for what was typed, best match first. close is true when nothing matched and these are near spellings. */
export function search(wiki,text,game=-1){
 const pool=game<0?wiki.items:wiki.items.filter(i=>i.g===game),query=plain(text);
 if(!query)return {items:game<0?[]:pool,close:false};
 const rank=(q,by)=>pool.map(i=>[by(i,q,q.split(' ')),i]).filter(([s])=>s>0).sort((a,b)=>b[0]-a[0]||a[1].at-b[1].at).map(([,i])=>i);
 let items=rank(query,score);
 if(!items.length){const one=query.split(' ').map(singular).join(' ');if(one!==query)items=rank(one,score);}
 if(items.length||query.length<4)return {items,close:false};
 const limit=query.length<6?1:2;
 return {items:rank(query,i=>{let best=slips(query,i.name,limit);if(!query.includes(' '))for(const w of i.name.split(' '))if(w.length>3)best=Math.min(best,slips(query,w,limit)+.5);return best<=limit+.5?10-best:0;}).slice(0,30),close:true};
}
