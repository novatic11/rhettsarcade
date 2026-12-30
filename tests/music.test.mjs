import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {validMusic,playOrder,neighbour,clock} from '../public/music-model.js';
import {TRACKS} from '../scripts/music/tracks.js';
const at=f=>new URL('../public/'+f,import.meta.url),songs=JSON.parse(readFileSync(at('music.json'),'utf8')),games=JSON.parse(readFileSync(at('games.json'),'utf8'));

test('every song is recorded, listed once and from a game in the main library',()=>{
 assert.deepEqual(songs.map(s=>s.id),TRACKS.map(t=>t.id),'Run: node scripts/music/build.mjs');
 assert.equal(new Set(songs.map(s=>s.id)).size,songs.length);
 for(const s of songs){assert.ok(games.some(g=>g.id===s.game),s.game);assert.ok(s.title&&s.seconds>30,s.id);assert.ok(existsSync(at('music/'+s.id+'.m4a'))&&statSync(at('music/'+s.id+'.m4a')).size>1e5,s.id);}
 assert.equal(readdirSync(at('music')).length,songs.length,'No leftover files in public/music');
});
test('play order, shuffle and skipping',()=>{
 const list=[{id:'a',game:'x'},{id:'b',game:'y'},{id:'c',game:'x'}];
 assert.deepEqual(playOrder(list),['a','b','c']);assert.deepEqual(playOrder(list,{from:'x'}),['a','c']);
 const mixed=playOrder(list,{shuffle:true,song:'c'});assert.equal(mixed[0],'c');assert.deepEqual([...mixed].sort(),['a','b','c']);
 assert.equal(neighbour(['a','b'],'b',1),'a');assert.equal(neighbour(['a','b'],'a',-1),'b');assert.equal(neighbour([],'a',1),null);
});
test('saved music settings survive bad data',()=>{
 assert.deepEqual(validMusic(null),{song:null,from:'all',on:false,time:0,volume:.6,shuffle:false,repeat:false});
 assert.equal(validMusic({volume:9}).volume,1);assert.equal(clock(125.7),'2:05');
});
test('the Wiki and the Music Player share their own sidebar area under Play',()=>{
 const html=readFileSync(at('index.html'),'utf8'),nav=html.match(/<nav aria-label="Explore"[\s\S]*?<\/nav>/)?.[0]||'',play=html.match(/<nav aria-label="Play"[\s\S]*?<\/nav>/)[0];
 for(const view of ['wiki','music']){assert.ok(nav.includes('data-hub-nav="'+view+'"'),view);assert.ok(!play.includes('data-hub-nav="'+view+'"'),view);}
});
