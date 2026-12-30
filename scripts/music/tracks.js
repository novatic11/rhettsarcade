// Every song in the Music Player. Most games synthesise their music while you play, so `play(h)` starts the
// game's own music code (read from public/games) and the recorder captures what it does.
// `embed` names a song stored as text inside `file`; `fade` shortens the fade-out for songs with their own ending.
// h.text(path): a game file as text. h.cut(src,from,to): part of it. h.run(code,vars): run it. h.frame(fn): call fn(dt,t) as time passes.
const cls=(src,name,end)=>{const i=src.indexOf('class '+name);return src.slice(i,src.indexOf(end,i)+end.length);};
const sfx=(game,name='SONG')=>async h=>{
 const {Sfx}=await import('/games/'+game+'/sfx.js'),src=await h.text(game+'/game.js'),song=h.run('return '+h.cut(src,'const '+name+'=',']};',true).slice(('const '+name+'=').length));
 const s=new Sfx('music-recorder');s.unlock();s.play(song);
};
const mech=id=>async h=>{
 const {Music}=await import('/games/mech-frontlines/js/music.js'),c=new AudioContext(),out=c.createDynamicsCompressor(),n=c.createBuffer(1,c.sampleRate*2,c.sampleRate),d=n.getChannelData(0);
 out.threshold.value=-16;out.ratio.value=5;out.connect(c.destination);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
 const m=new Music(c,out,n);h.frame((dt,t)=>{m.play(id,t<13?1:t<27?2:3);m.tick();}); // the fight heats up
};
const ducks=n=>async h=>{window.DVD={Save:{data:{settings:{music:.45,sfx:0,muted:false}}}};h.run(await h.text('ducks-vs-dogs-2/js/audio.js'));DVD.Audio.init();DVD.Audio.music(n);};
const undercroft=id=>async h=>{h.run(await h.text('the-undercroft-2/data.js'));h.run(await h.text('the-undercroft-2/audio.js'));const a=new UC.Audio();a.pendingSong=id;a.unlock();};
const forge=(sys,over)=>async h=>{const m=await import('/games/stellar-forge-2/js/sound.js');m.wake();h.frame((dt,t)=>m.music(sys,over&&t>30));};
const meridian=mood=>async h=>{const S=h.run(await h.text('meridian-space-program/js/audio.js')+';return Sound;',{clamp:h.clamp});S.setMood(mood);S.setVolumes(0,.45);S.init();};
const sort=d=>async h=>{const src=await h.text('crazy-sort/index.html'),s=h.run(h.cut(src,'const sfx = (() => {','/* ---------- canvas & layout')+';return sfx;',{save:{muted:false,music:true},DIFFS:[0,1,2,3,4]});if(d===null)s.music.menu();else s.music.game(d);s.music.start();if(d!==null)h.frame((dt,t)=>s.music.progress(Math.min(1,t/70)));};
const run=region=>async h=>{const src=await h.text('guanlong-rush/index.html'),score=h.run('let audio=new AudioContext(),music=true,beat=0,due=0,rush=0;'+h.cut(src,'const phrases=[','function power(type)')+';return score;',{region});h.frame(()=>score());};
const arena=phase=>async()=>{const {AudioDirector}=await import('/games/square-off/audio.js'),a=new AudioDirector({storage:null});a.setPhase(phase);await a.unlock();};
const colony=tense=>async h=>{const a=h.run(cls(await h.text('rustbound/index.html'),'ColonyAudio {','\n    }\n')+';return new ColonyAudio();');a.start();if(tense)a.setTension(true);};
const rink=s=>async h=>{const {createAudio}=await import('/games/backrooms-for-survival/js/audio.js'),a=createAudio();a.start();h.frame(dt=>a.ambience(dt,s,true));};
const backrooms=shop=>async h=>{
 const src=await h.text('backrooms-for-science/index.html'),i=src.indexOf('const AU = {'),AU=h.run(src.slice(i,src.indexOf('\n};\n',i)+3)+';return AU;',{U:{clamp:h.clamp,rand:(a,b)=>a+Math.random()*(b-a)},G:{opts:{}}});
 let T;
 if(shop){
  const at=src.indexOf('music: {',src.indexOf("{ id: '"+shop+"', n:"));let e=at+7,depth=0;do{if(src[e]==='{')depth++;if(src[e]==='}')depth--;e++;}while(depth);
  T=h.run(h.cut(src,'const rng = (str) =>','  S.track = ')+';return song(Object.assign({seed:"bfs-shop-'+shop+'"},'+src.slice(at+7,e)+'));',{U:{clamp:h.clamp}});
 }else T={len:30,gain:1,ev:h.run(h.cut(src,'const TRACK = (() => {','  // the music player: the run')+';return TRACK;')};
 AU.SMP=[];AU.init();let start=.2,n=0;
 h.frame(()=>{const now=AU.ctx.currentTime;for(;;){if(n>=T.ev.length){start+=T.len;n=0;}const e=T.ev[n],at=start+e.at;if(at>now+.6)break;n++;const o={dur:e.dur,gain:e.g*T.gain,filter:e.filter,attack:e.attack,delay:at-now};if(e.noise)AU.noise(o);else AU.tone({...o,freq:e.f,slide:e.slide,type:e.type,vib:e.vib,detune:e.detune});}});
};
const so2='public/games/square-off-2/assets/music/';

export const TRACKS=[
 {id:'square-off-menu',game:'square-off',title:'Main Menu',secs:58,play:arena('menu')},
 {id:'square-off-arena',game:'square-off',title:'In the Arena',secs:81,play:arena('combat')},
 {id:'square-off-2-menu',game:'square-off-2',title:'Main Menu',secs:68,async play(h){window.SO={sfx:{ctx:new AudioContext(),ok:true}};h.run(await h.text('square-off-2/js/music.js'));const c=SO.sfx.ctx,{buffer}=await SO.music.renderMenu(),s=c.createBufferSource();s.buffer=buffer;s.loop=true;s.connect(c.destination);s.start();}},
 {id:'square-off-2-main',game:'square-off-2',title:'Main Theme',file:so2+'main-theme.mp3',from:4.08,secs:121},
 {id:'square-off-2-endless',game:'square-off-2',title:'Endless Theme',file:so2+'endless-theme.mp3',from:0,secs:156},
 {id:'square-off-2-training',game:'square-off-2',title:'Training Theme',file:so2+'training-theme.mp3',from:1.39,secs:119},
 {id:'bfs-endless',game:'backrooms-for-science',title:'Endless Nights',secs:60,push:22,play:backrooms()},
 {id:'bfs-moley',game:'backrooms-for-science',title:'Moley’s Comedy Club',secs:60,play:backrooms('moley')},
 {id:'bfs-blanche',game:'backrooms-for-science',title:'Blanche’s Tea Room',secs:60,play:backrooms('blanche')},
 {id:'bfs-meg',game:'backrooms-for-science',title:'M.E.G. Quartermaster',secs:60,play:backrooms('meg')},
 {id:'bfs-blubcats',game:'backrooms-for-science',title:'Blub Cat Shelter',secs:60,play:backrooms('blubcats')},
 {id:'bfs-itself',game:'backrooms-for-science',title:'The Backrooms Itself',file:'public/games/backrooms-for-science/index.html',embed:'BRX_MP3',from:0,secs:267,fade:.6},
 {id:'survival-rink',game:'backrooms-for-survival',title:'Rink Organ',secs:62,fine:true,play:rink({music:1})},
 {id:'survival-mall',game:'backrooms-for-survival',title:'Empty Mall',secs:68,fine:true,play:rink({muzak:1})},
 {id:'mech-menu',game:'mech-frontlines',title:'The Hangar',secs:84,play:mech('menu')},
 {id:'mech-shop',game:'mech-frontlines',title:'Scrap Shop',secs:58,play:mech('shop')},
 {id:'mech-downtown',game:'mech-frontlines',title:'Ashfall Downtown',secs:69,play:mech('downtown')},
 {id:'mech-refinery',game:'mech-frontlines',title:'Blackwater Refinery',secs:64,play:mech('refinery')},
 {id:'mech-estates',game:'mech-frontlines',title:'Harrow Estates',secs:73,play:mech('estates')},
 {id:'mech-railyard',game:'mech-frontlines',title:'Kessler Rail Yard',secs:67,play:mech('railyard')},
 {id:'mech-docks',game:'mech-frontlines',title:'Saltmarsh Docks',secs:76,play:mech('docks')},
 {id:'mech-airfield',game:'mech-frontlines',title:'Falcon Airfield',secs:62,play:mech('airfield')},
 {id:'mech-works',game:'mech-frontlines',title:'Homefront Works',secs:70,play:mech('works')},
 {id:'mech-boss',game:'mech-frontlines',title:'Boss Wave',secs:59,play:mech('boss')},
 {id:'mech-mega',game:'mech-frontlines',title:'Mega Mech',secs:64,play:mech('mega')},
 {id:'rustbound-colony',game:'rustbound',title:'Quiet Colony',secs:80,play:colony(false)},
 {id:'rustbound-tension',game:'rustbound',title:'Under Threat',secs:71,play:colony(true)},
 {id:'rustbound-2-frontier',game:'rustbound-2-colonies',title:'Colony Ambience',secs:100,async play(){const {Audio}=await import('/games/rustbound-2-colonies/js/audio.js');new Audio().start();}},
 {id:'meridian-center',game:'meridian-space-program',title:'Space Center',secs:84,play:meridian('center')},
 {id:'meridian-flight',game:'meridian-space-program',title:'In Flight',secs:86,play:meridian('flight')},
 {id:'meridian-space',game:'meridian-space-program',title:'Deep Space',secs:92,play:meridian('space')},
 {id:'slide-between',game:'slide-between',title:'Skyline Run',secs:84,async play(h){const s=h.run(h.cut(await h.text('slide-between/index.html'),'const sfx = {\n  ctx: null','// =====')+';return sfx;',{store:{get:(k,d)=>d,set(){}},clamp:h.clamp});s.init();h.frame(dt=>s.update(dt,{v:0,scrape:0,hum:0,robotV:0,pan:0,racing:true}));}},
 {id:'neon-slip',game:'neon-slip',title:'Neon Drive',secs:78,async play(h){const s=h.run(h.cut(await h.text('neon-slip/index.html'),'function createSoundSystem(){','const soundSystem=').replace('(boost?.02:.007)','0')+';return createSoundSystem();',{sound:true});s.unlock();h.frame(dt=>s.tick(dt,true,1,false));}},
 {id:'stellar-forge',game:'stellar-forge',title:'Distant Orbits',secs:112,async play(h){h.run('let audioCtx=null,musicStarted=false;const getCtx=()=>audioCtx??=new AudioContext();'+h.cut(await h.text('stellar-forge/index.html'),'let musicMasterGain = null;','try{\n  const musicSlider')+';startProceduralMusic();',{musicVolume:.35});}},
 {id:'stellar-forge-2-galaxy',game:'stellar-forge-2',title:'Galaxy Map',secs:84,play:forge('galaxy')},
 {id:'stellar-forge-2-ignis',game:'stellar-forge-2',title:'Ignis',secs:80,play:forge('ignis',true)},
 {id:'stellar-forge-2-vigil',game:'stellar-forge-2',title:'Vigil',secs:80,play:forge('vigil',true)},
 {id:'stellar-forge-2-gargantuo',game:'stellar-forge-2',title:'Gargantuo',secs:80,play:forge('ton',true)},
 {id:'undercroft',game:'the-undercroft',title:'Downward Steps',secs:63,async play(h){const a=h.run(cls(await h.text('the-undercroft/index.html'),'DungeonAudio {','\n}\n')+';return new DungeonAudio();');a.unlock();}},
 {id:'undercroft-2-menu',game:'the-undercroft-2',title:'Main Menu',secs:60,play:undercroft('menu')},
 {id:'undercroft-2-narthex',game:'the-undercroft-2',title:'The Narthex',secs:66,play:undercroft('calm')},
 {id:'undercroft-2-ossuary',game:'the-undercroft-2',title:'The Ossuary',secs:62,play:undercroft('ossuary')},
 {id:'undercroft-2-drowned',game:'the-undercroft-2',title:'The Drowned Chapel',secs:72,play:undercroft('drowned')},
 {id:'undercroft-2-clockwork',game:'the-undercroft-2',title:'The Brass Reliquary',secs:66,play:undercroft('clockwork')},
 {id:'undercroft-2-mycelium',game:'the-undercroft-2',title:'The Mycelium Nave',secs:67,play:undercroft('mycelium')},
 {id:'undercroft-2-ember',game:'the-undercroft-2',title:'The Ember Heart',secs:62,play:undercroft('ember')},
 {id:'undercroft-2-boss',game:'the-undercroft-2',title:'Warden Battle',secs:64,play:undercroft('boss')},
 {id:'crazy-sort-menu',game:'crazy-sort',title:'Main Menu',secs:56,play:sort(null)},
 {id:'crazy-sort-game',game:'crazy-sort',title:'Sorting Time',secs:72,play:sort(1)},
 {id:'crazy-sort-chaos',game:'crazy-sort',title:'Chaos',secs:66,play:sort(3)},
 {id:'arcade-tycoon',game:'arcade-tycoon',title:'Open for Business',secs:60,play:sfx('arcade-tycoon')},
 {id:'ducks-park',game:'ducks-vs-dogs-2',title:'Sunny Park',secs:60,play:ducks(0)},
 {id:'ducks-marsh',game:'ducks-vs-dogs-2',title:'Moonlit Marsh',secs:63,play:ducks(1)},
 {id:'ducks-canals',game:'ducks-vs-dogs-2',title:'Boardwalk Canals',secs:56,play:ducks(2)},
 {id:'ducks-snow',game:'ducks-vs-dogs-2',title:'Snowy Gardens',secs:58,play:ducks(3)},
 {id:'ducks-fortress',game:'ducks-vs-dogs-2',title:'Junkyard Fortress',secs:60,play:ducks(4)},
 {id:'ducks-menu',game:'ducks-vs-dogs-2',title:'Main Menu',secs:56,play:ducks(5)},
 {id:'ducks-boss',game:'ducks-vs-dogs-2',title:'Boss Battle',secs:55,push:11,play:ducks(6)},
 {id:'ducks-kennel',game:'ducks-vs-dogs-2',title:'Haunted Kennel',secs:60,play:ducks(7)},
 {id:'deep-signal',game:'deep-signal',title:'Below the Surface',secs:104,async play(h){const {OceanAudio}=await import('/games/deep-signal/audio.js'),a=new OceanAudio();a.setOptions(false,true);a.unlock();a.setActive(true);h.frame((dt,t)=>a.update({vx:0,vy:0,level:t>52?4:1}));}},
 {id:'cargo-swing',game:'cargo-swing',title:'Harbor Swing',secs:72,async play(h){const {GameAudio}=await import('/games/cargo-swing/audio.js'),a=new GameAudio();a.setOptions(false,true);a.unlock();a.setActive(true);h.frame((dt,t)=>a.update({status:'playing',delivered:t/3},dt));}},
 {id:'heist-sneak',game:'pocket-heist',title:'Sneaking In',secs:58,play:sfx('pocket-heist','SNEAK')},
 {id:'heist-chase',game:'pocket-heist',title:'The Alarm',secs:52,push:18,play:sfx('pocket-heist','CHASE')},
 {id:'ricochet-club',game:'ricochet-club',title:'Club Night',secs:76,play:sfx('ricochet-club')},
 {id:'parcel-panic',game:'parcel-panic',title:'Sorting Shift',secs:58,push:12,play:sfx('parcel-panic')},
 {id:'odd-hours',game:'odd-hours',title:'Night Shift',secs:72,play:sfx('odd-hours','DRONE')},
 {id:'guanlong-1',game:'guanlong-rush',title:'Sunken Jungle',secs:62,play:run(0)},
 {id:'guanlong-2',game:'guanlong-rush',title:'Frost Pass',secs:67,play:run(1)},
 {id:'guanlong-3',game:'guanlong-rush',title:'Cinder Rift',secs:55,play:run(2)}
];
