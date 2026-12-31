// The Music Player: free soundtracks from the games, played on the arcade's own pages.
// It keeps playing inside games, where it takes over from the game's own music (arcade-settings-bridge.js closes that
// down; sound effects stay on). It waits while a video plays.
// The songs are recorded from the games by scripts/music.
import {readJSON,validSettings,SETTINGS_KEY} from './arcade-model.js';
import {validMusic,playOrder,neighbour,clock} from './music-model.js';
const KEY='rhetts-arcade-music-v1',q=s=>document.querySelector(s);
const el=(tag,cls='',text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const ICONS={
 play:'<path class="fill" d="M8 5.200v13.600l11-6.800z"/>',pause:'<path class="fill" d="M7 5h3.600v14H7zM13.400 5H17v14h-3.600z"/>',
 note:'<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
 next:'<path class="fill" d="M6 5.500v13l9.500-6.500z"/><path d="M18 5.500v13"/>',prev:'<path class="fill" d="M18 5.500v13L8.500 12z"/><path d="M6 5.500v13"/>',
 shuffle:'<path d="M3 6h3c5 0 7 12 12 12h3m-3-3 3 3-3 3M3 18h3c2 0 4-3 6-6s4-6 6-6h3m-3-3 3 3-3 3"/>',
 repeat:'<path d="M4 11V9.500A3.500 3.500 0 0 1 7.500 6H19m-3-3 3 3-3 3M20 13v1.500a3.500 3.500 0 0 1-3.500 3.500H5m3 3-3-3 3-3"/>',
 volume:'<path class="fill" d="M4 9.500h3.500L12 5.500v13l-4.500-4H4z"/><path d="M15.500 9a4.200 4.200 0 0 1 0 6M18 6.500a7.800 7.800 0 0 1 0 11"/>',close:'<path d="M6 6l12 12M18 6 6 18"/>'
};
const icon=name=>'<svg class="icon" viewBox="0 0 24 24" aria-hidden="true">'+ICONS[name]+'</svg>';
function iconButton(cls,name,label,run){const b=el('button',cls);b.type='button';b.innerHTML=icon(name);b.setAttribute('aria-label',label);b.title=label;b.addEventListener('click',run);return b;}
function swap(button,name,label){if(button.dataset.icon===name)return;button.dataset.icon=name;button.innerHTML=icon(name);button.setAttribute('aria-label',label);button.title=label;}

const audio=new Audio();audio.preload='none';
let songs=[],loading=null,state=validMusic(readJSON(localStorage,KEY)),order=[],bar=null,seeking=false,waiting=false,skipped=0;
let loaded=null,fetching=null; // the song that is in the player, and the one on its way
const holds=new Set(); // why the music is waiting: a video is playing, or a game stopped the song
const song=()=>songs.find(s=>s.id===state.song),game=id=>(window.arcadeCatalog?.()||[]).find(g=>g.id===id);
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(state));}catch{}};
const say=text=>window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:text}));
const tabs=typeof BroadcastChannel==='function'?new BroadcastChannel(KEY):null;
function load(){return loading??=fetch('music.json',{cache:'no-cache'}).then(r=>{if(!r.ok)throw Error(r.status);return r.json();}).then(list=>{songs=list;}).catch(error=>{loading=null;throw error;});}
function level(){audio.volume=state.volume*validSettings(readJSON(localStorage,SETTINGS_KEY)).volume*spin;}
const reorder=()=>{order=playOrder(songs,state);};

// ---------- Playing ----------
// The arcade's server can't send part of a file, so each song is loaded whole. Without that, moving the slider starts it over.
const SILENCE='data:audio/wav;base64,UklGRiYAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQIAAACAgA==';
function unload(){loaded=null;fetching=null;audio.pause();if(audio.src.startsWith('blob:'))URL.revokeObjectURL(audio.src);audio.removeAttribute('src');}
function start(){
 const s=song();if(!s)return;level();waiting=false;if(loaded===s.id)return sound();if(fetching===s.id)return;
 unload();fetching=s.id;paint();
 // Safari only lets a player make sound later if it starts during the click itself.
 audio.src=SILENCE;audio.play().catch(()=>{});
 fetch('music/'+s.id+'.m4a').then(r=>{if(!r.ok)throw Error(r.status);return r.blob();}).then(blob=>{
  if(fetching!==s.id)return;
  fetching=null;loaded=s.id;audio.src=URL.createObjectURL(blob);const at=state.time;
  if(at>0)audio.addEventListener('loadedmetadata',()=>{if(loaded===s.id&&at<audio.duration-6)audio.currentTime=at;},{once:true});
  if(state.on&&!holds.size)sound();else paint();
 }).catch(()=>{if(fetching===s.id){fetching=null;failed();}});
}
function sound(){
 audio.play().then(()=>{tabs?.postMessage('playing');}).catch(error=>{
  if(error.name==='NotAllowedError'){waiting=true;paint();} // the browser wants a click first; see the listener below
 });
}
function failed(){if(++skipped>2){skipped=0;state.on=false;save();paint();say('The music couldn’t load. Check your connection and try again.');}else step(1);}
const live=()=>state.on&&!!loaded&&!audio.paused;
function play(id,from=state.from){
 if(!songs.some(s=>s.id===id))return;const fresh=from!==state.from;
 state={...state,song:id,from,on:true,time:0};if(fresh||!order.includes(id))reorder();
 if(holds.has('video'))holds.delete('video');
 unload();save();build();paint();if(!holds.size)start();
}
function step(by){const id=neighbour(order,state.song,by);if(id)play(id);}
function toggle(){
 if(!song())return playAll();
 if(live()||state.on&&(holds.has('game')||fetching&&!holds.size)){state.on=false;audio.pause();}else{state.on=true;holds.delete('video');if(!holds.size)start();}
 remember();paint();
}
function playAll(from='all',shuffle=state.shuffle){
 state={...state,from,shuffle};const pool=songs.filter(s=>from==='all'||s.game===from);if(!pool.length)return;
 state.song=null;reorder();play(order[0],from);
}
function close(){state={...state,on:false,song:null,time:0};unload();save();bar?.remove();bar=null;delete document.documentElement.dataset.music;paint();}
function hold(why,on){
 if(on===holds.has(why))return;if(on)holds.add(why);else holds.delete(why);
 if(holds.size)audio.pause();else if(state.on&&song())start();
 paint();
}
// When a game stops the song it winds down like a tape, and winds up again when it comes back.
let spin=1,winding=0;audio.preservesPitch=audio.webkitPreservesPitch=audio.mozPreservesPitch=false;
function wind(to,done){
 clearInterval(winding);const from=spin,began=performance.now();
 const turn=()=>{const p=Math.min(1,(performance.now()-began)/380);spin=from+(to-from)*p;audio.playbackRate=.3+.7*spin;level();if(p===1){clearInterval(winding);done?.();}};
 winding=setInterval(turn,30);
}
function cutSong(on){
 if(on===holds.has('game'))return;
 if(on){holds.add('game');if(audio.paused||!loaded){spin=0;level();paint();}else wind(0,()=>{audio.pause();paint();});}
 else{holds.delete('game');if(!holds.size&&state.on&&song())start();wind(1);paint();}
}
function remember(){if(loaded&&audio.readyState&&Number.isFinite(audio.currentTime))state.time=audio.currentTime;save();}

audio.addEventListener('ended',()=>{if(!loaded)return;if(state.repeat){audio.currentTime=0;audio.play().catch(()=>{});}else step(1);});
audio.addEventListener('error',()=>{if(loaded){unload();failed();}});
audio.addEventListener('playing',()=>{if(!loaded)return;skipped=0;paint();});audio.addEventListener('pause',()=>{
 if(!loaded)return;
 // Headphones or the system can pause the music too.
 if(state.on&&!holds.size&&!audio.ended&&audio.readyState>2)state.on=false;
 remember();paint();
});
audio.addEventListener('timeupdate',()=>{if(!loaded)return;if(!seeking)progress();if(Math.abs(audio.currentTime-state.time)>5)remember();});
addEventListener('pagehide',()=>{remember();tell(false);});addEventListener('pageshow',()=>paint());
tabs?.addEventListener('message',()=>{if(live()||fetching){state.on=false;audio.pause();paint();}});
addEventListener('storage',e=>{if(e.key===SETTINGS_KEY)level();});
document.addEventListener('input',e=>{if(e.target.matches?.('[data-arcade-setting=volume]'))queueMicrotask(level);});
// Browsers keep a fresh page quiet until the first click or key press, so music left on starts again then.
for(const type of ['pointerup','keyup'])document.addEventListener(type,e=>{if(waiting&&state.on&&!e.target.closest?.('.music-bar,.music-page'))setTimeout(()=>{if(waiting&&state.on&&!holds.size)start();},60);},true);

// ---------- Quiet while something else is on ----------
const hub=q('#arcade-hub');
const watchHub=()=>hold('frame',!!hub.querySelector('iframe'));
new MutationObserver(watchHub).observe(hub,{childList:true,subtree:true});
document.addEventListener('play',e=>{
 const v=e.target;if(v.tagName!=='VIDEO'||v.muted)return;hold('video',true);
 const done=()=>{v.removeEventListener('pause',done);v.removeEventListener('ended',done);hold('video',false);};v.addEventListener('pause',done);v.addEventListener('ended',done);
},true);

// ---------- Inside games ----------
// Games listen here and close their own music down while a song plays, in this tab or in a tab of their own.
const quiet=typeof BroadcastChannel==='function'?new BroadcastChannel('rhetts-arcade-music-quiet'):null,me=Math.random().toString(36).slice(2);let told=false,later=0;
function tell(on){clearTimeout(later);later=0;if(on===told)return;told=on;quiet?.postMessage({id:me,on});}
function announce(on){if(on)tell(true);else if(told&&!later)later=setTimeout(()=>tell(false),500);} // not for the moment between two songs
quiet?.addEventListener('message',e=>{if(e.data==='who'){if(told)quiet.postMessage({id:me,on:true});}else if(typeof e.data?.cut==='boolean')cutSong(e.data.cut);});
const frame=q('#game-frame'),mini=el('span','player-music');mini.setAttribute('role','group');mini.setAttribute('aria-label','Music Player');
const back=run=>()=>{run();frame.focus();}; // the keyboard goes straight back to the game
const miniVolume=el('input','music-volume');Object.assign(miniVolume,{type:'range',min:0,max:100,step:1});miniVolume.setAttribute('aria-label','Music volume');
miniVolume.addEventListener('input',()=>setVolume(miniVolume));miniVolume.addEventListener('change',()=>frame.focus());
mini.append(iconButton('music-key music-toggle','note','Play music',back(()=>load().then(toggle).catch(()=>say('The music couldn’t load. Try again.')))),iconButton('music-key music-skip','next','Next song',back(()=>step(1))),miniVolume);
q('#player-settings').before(mini);
// A click in the game counts as the click the browser was waiting for.
frame.addEventListener('load',()=>{try{for(const type of ['pointerup','keyup'])frame.contentWindow.addEventListener(type,()=>{if(waiting&&state.on&&!holds.size)start();},true);}catch{}});

// ---------- The bar at the bottom ----------
function build(){
 if(bar)return;
 bar=el('section','music-bar');bar.setAttribute('aria-label','Music Player');
 const now=el('a','music-now');now.href='?view=music';now.dataset.hubNav='music';now.title='Open the Music Player';
 const cover=el('img');cover.alt='';const names=el('span','music-names');names.append(el('b'),el('small'));now.append(cover,names);
 const keys=el('div','music-keys');
 keys.append(iconButton('music-key music-shuffle','shuffle','Shuffle',()=>{state.shuffle=!state.shuffle;reorder();save();paint();}),iconButton('music-key','prev','Previous song',()=>{if(audio.currentTime>4)audio.currentTime=0;else step(-1);}),iconButton('music-key music-toggle','play','Play',toggle),iconButton('music-key','next','Next song',()=>step(1)),iconButton('music-key music-repeat','repeat','Repeat this song',()=>{state.repeat=!state.repeat;save();paint();}));
 const line=el('div','music-line'),seek=el('input','music-seek');Object.assign(seek,{type:'range',min:0,max:100,step:1,value:0});seek.setAttribute('aria-label','Position in the song');
 seek.addEventListener('input',()=>{seeking=true;bar.querySelector('.music-at').textContent=clock(+seek.value);fill(seek);});
 seek.addEventListener('change',()=>{seeking=false;state.time=+seek.value;if(loaded)audio.currentTime=+seek.value;save();progress();});
 line.append(el('span','music-at','0:00'),seek,el('span','music-length','0:00'));
 const side=el('div','music-side'),volume=el('input','music-volume');Object.assign(volume,{type:'range',min:0,max:100,step:1,value:Math.round(state.volume*100)});volume.setAttribute('aria-label','Music volume');
 volume.addEventListener('input',()=>setVolume(volume));fill(volume);
 const speaker=el('span','music-speaker');speaker.innerHTML=icon('volume');side.append(speaker,volume,iconButton('music-key music-close','close','Turn the music off',close));
 bar.append(now,keys,line,side);q('#library').append(bar);document.documentElement.dataset.music='on';
}
function setVolume(from){state.volume=+from.value/100;level();save();for(const range of document.querySelectorAll('.music-volume')){range.value=Math.round(state.volume*100);fill(range);}}
const fill=range=>range.style.setProperty('--fill',(range.max>0?range.value/range.max*100:0)+'%');
function progress(){
 if(!bar)return;const s=song(),seek=bar.querySelector('.music-seek'),at=loaded&&audio.readyState?audio.currentTime:state.time;
 seek.max=s?.seconds||0;seek.value=at;seek.setAttribute('aria-valuetext',clock(at)+' of '+clock(s?.seconds||0));fill(seek);bar.querySelector('.music-at').textContent=clock(at);bar.querySelector('.music-length').textContent=clock(s?.seconds||0);
}
function paint(){
 const s=song(),on=live(),busy=on||state.on&&(holds.has('game')||!!fetching&&!holds.size);
 if(bar&&s){
  const from=game(s.game),img=bar.querySelector('.music-now img');if(from&&img.getAttribute('src')!==from.cover)img.src=from.cover;
  bar.querySelector('.music-names b').textContent=s.title;bar.querySelector('.music-names small').textContent=from?.title||'';
  swap(bar.querySelector('.music-toggle'),busy?'pause':'play',busy?'Pause':'Play');bar.classList.toggle('playing',on);
  bar.querySelector('.music-shuffle').setAttribute('aria-pressed',String(state.shuffle));bar.querySelector('.music-repeat').setAttribute('aria-pressed',String(state.repeat));progress();
 }
 announce(busy);
 const main=mini.querySelector('.music-toggle'),label=busy?'Pause the music':'Play music';swap(main,busy?'pause':'note',label);main.title=holds.has('game')&&state.on?'Something in the game stopped your song':s?label+' ('+s.title+')':label;mini.classList.toggle('on',!!s);miniVolume.value=Math.round(state.volume*100);fill(miniVolume);
 for(const row of document.querySelectorAll('.music-song')){const mine=row.dataset.song===state.song;row.classList.toggle('current',mine);row.classList.toggle('playing',mine&&on);if(mine)row.setAttribute('aria-current','true');else row.removeAttribute('aria-current');}
 const media=navigator.mediaSession;if(!media)return;
 if(s&&typeof MediaMetadata==='function'){const from=game(s.game);if(media.metadata?.title!==s.title||media.metadata?.artist!==from?.title)media.metadata=new MediaMetadata({title:s.title,artist:from?.title||'',album:'Rhett’s Arcade',artwork:from?[{src:new URL(from.cover,location.href).href}]:[]});}
 media.playbackState=s?on?'playing':'paused':'none';
}
for(const [action,run] of [['play',toggle],['pause',toggle],['nexttrack',()=>step(1)],['previoustrack',()=>step(-1)]])try{navigator.mediaSession?.setActionHandler(action,run);}catch{}

// ---------- The page ----------
export function renderMusic({root}){
 const page=el('div','music-page'),heading=el('header','hub-heading');heading.append(el('p','eyebrow','SOUNDTRACKS'),el('h1','','Music Player'),el('p','hub-description','Play the music from your games while you’re around the arcade. Every song is free. Start a game and the song keeps playing in place of the game’s own music.'));
 const status=el('p','music-status','Loading the songs…');page.append(heading,status);root.replaceChildren(page);
 load().then(()=>{
  if(!page.isConnected)return;status.remove();reorder();
  const tools=el('div','music-tools'),all=el('button','primary','Play all'),mix=el('button','secondary-action','Shuffle all');all.type=mix.type='button';
  all.addEventListener('click',()=>playAll('all',false));mix.addEventListener('click',()=>playAll('all',true));tools.append(all,mix,el('span','music-count',songs.length+' songs'));
  const albums=el('div','music-albums');
  for(const g of window.arcadeCatalog?.()||[]){
   const mine=songs.filter(s=>s.game===g.id);if(!mine.length)continue;
   const album=el('section','music-album'),head=el('header'),cover=el('img'),names=el('div');cover.src=g.cover;cover.alt='';cover.loading='lazy';cover.decoding='async';
   names.append(el('h2','',g.title),el('p','',mine.length+(mine.length===1?' song':' songs')));
   head.append(cover,names,iconButton('music-key music-album-play','play','Play the '+g.title+' soundtrack',()=>playAll(g.id)));
   const list=el('ol');
   for(const s of mine){const row=el('li'),b=el('button','music-song');b.type='button';b.dataset.song=s.id;const eq=el('span','music-eq');eq.setAttribute('aria-hidden','true');eq.append(el('i'),el('i'),el('i'));
    b.append(eq,el('span','music-title',s.title),el('span','music-time',clock(s.seconds)));b.addEventListener('click',()=>s.id===state.song?toggle():play(s.id,'all'));row.append(b);list.append(row);}
   album.append(head,list);albums.append(album);
  }
  page.append(tools,albums);paint();
 }).catch(()=>{if(!page.isConnected)return;status.textContent='The songs couldn’t load. ';const retry=el('button','secondary-action','Try again');retry.type='button';retry.addEventListener('click',()=>renderMusic({root}));status.append(retry);});
}

// Bring back the song from last time.
function wake(){if(!state.song)return;load().then(()=>{if(!song()){state={...state,song:null,on:false};save();return;}reorder();build();paint();if(state.on&&!holds.size)start();}).catch(()=>{});}
if(window.arcadeCatalog?.().length)wake();else addEventListener('arcade-library-ready',wake,{once:true});
paint();
window.arcadeMusic={toggle,playAll:shuffle=>load().then(()=>playAll('all',shuffle)).catch(()=>say('The music couldn’t load. Try again.')),get playing(){return live();}};
