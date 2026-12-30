// The Music Player's rules, kept apart from the page so they can be tested.
export function validMusic(raw){
 return {song:typeof raw?.song==='string'?raw.song:null,from:typeof raw?.from==='string'?raw.from:'all',on:raw?.on===true,time:Number.isFinite(raw?.time)&&raw.time>0?raw.time:0,volume:Number.isFinite(raw?.volume)?Math.max(0,Math.min(1,raw.volume)):.6,shuffle:raw?.shuffle===true,repeat:raw?.repeat===true};
}
/** Song ids in the order they will play. When shuffled, the current song comes first. */
export function playOrder(songs,{from='all',shuffle=false,song=null}={},random=Math.random){
 let ids=songs.filter(s=>from==='all'||s.game===from).map(s=>s.id);if(!ids.length)ids=songs.map(s=>s.id);
 if(!shuffle)return ids;
 for(let i=ids.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}
 return ids.includes(song)?[song,...ids.filter(id=>id!==song)]:ids;
}
export function neighbour(order,id,by){if(!order.length)return null;const i=order.indexOf(id);return i<0?order[0]:order[(i+by+order.length)%order.length];}
export function clock(seconds){const s=Math.max(0,Math.floor(seconds||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}
