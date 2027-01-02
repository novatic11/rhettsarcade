// Lets the Music Player take over from a game's own music. The build adds these small hooks to the published copies;
// the games in public/games stay as they are. Sound effects are never touched.
//   bus: the statement that creates a gain node only music goes through. Its sound passes a gate the arcade can close.
//   swap: [from,to] where a game has no such node. `arcadeMusicQuiet` is true while the Music Player plays.
// A game that gets new music needs its line here (tests/game-music.test.mjs checks that every line still fits).
const QUIET='globalThis.arcadeMusicQuiet',bus=(statement,node)=>[statement,statement+'globalThis.arcadeMusicBus?.('+node+');'];
const sfx=[bus('this.bgm=this.ctx.createGain();','this.bgm')];
export const GAME_MUSIC={
 'square-off/audio.js':[bus('this.musicBus=c.createGain();','this.musicBus')],
 'square-off-2/js/music.js':[bus('this.gain = ac.createGain();','this.gain')],
 'mech-frontlines/js/music.js':[bus('this.out=c.createGain();','this.out')],
 // Its songs are plain audio elements, and a round lasts as long as its song, so they go silent instead of stopping.
 'devolving-desktop/js/audio.js':[['const music = {};','const music = {};setInterval(()=>{for(const k in music)music[k].muted=!!'+QUIET+';},150);']],
 'pocket-heist/sfx.js':sfx,'odd-hours/sfx.js':sfx,'ricochet-club/sfx.js':sfx,'parcel-panic/sfx.js':sfx,'arcade-tycoon/sfx.js':sfx,
 'rustbound/js/audio.js':[bus('this.musicBus = this.context.createGain();','this.musicBus')],
 'rustbound-2-colonies/js/audio.js':[bus('this.music = ctx.createGain();','this.music')],
 'deep-signal/audio.js':[bus('this.song=c.createGain();','this.song')],
 'cargo-swing/audio.js':[bus('this.song=c.createGain();','this.song')],
 'meridian-space-program/js/audio.js':[bus('music = ctx.createGain();','music')],
 'stellar-forge/index.html':[bus('musicMasterGain = ctx.createGain();','musicMasterGain')],
 // Its notes also feed the shared echo, so new ones stop too.
 'stellar-forge-2/js/sound.js':[bus('musicBus = ctx.createGain();','musicBus'),["ctx.state !== 'running' || vol.music <= 0","ctx.state !== 'running' || "+QUIET+' || vol.music <= 0']],
 'the-undercroft/index.html':[bus('this.music=c.createGain();','this.music')],
 'the-undercroft-2/audio.js':[bus('this.musicBus = c.createGain();','this.musicBus')],
 'ducks-vs-dogs-2/js/audio.js':[bus('this.mus = this.ctx.createGain();','this.mus')],
 'slide-between/index.html':[bus('this.mus = ctx.createGain();','this.mus')],
 'neon-slip/index.html':[bus('music=context.createGain();','music')],
 'crazy-sort/index.html':[bus('mus.gain = ac.createGain();','mus.gain')],
 'guanlong-rush/index.html':[['if(!audio||!music||audio.state','if(!audio||!music||'+QUIET+'||audio.state']],
 // This game also stops the song itself (song() in main.js, through arcadeCutSong).
 'backrooms-for-survival/js/main.js':[['audio.ambience(dt,A,G.music!==false)','audio.ambience(dt,A,G.music!==false&&!'+QUIET+')']],
 'backrooms-for-science/index.html':[
  bus('this.musG = this.ctx.createGain();','this.musG'), // the night score
  bus('this.out = c.createGain();','this.out'), // the Game Master and the Partyhost
  bus('const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.0001, ws);','g'), // The Backrooms Itself
  ['if (at < now - 0.05) continue;','if (at < now - 0.05 || '+QUIET+') continue;'] // Endless and the shops
 ]
};
export function quietable(name,source){
 for(const [from,to] of GAME_MUSIC[name]||[]){
  if(source.includes(to))continue;
  if(!source.includes(from)){console.warn('The Music Player can’t quiet the music in '+name+' any more: update scripts/game-music.mjs');continue;}
  source=source.replaceAll(from,()=>to);
 }
 return source;
}
