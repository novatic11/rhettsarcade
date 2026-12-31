import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import {GAME_MUSIC,quietable} from '../scripts/game-music.mjs';
import {decorateGameFile} from '../scripts/arcade-pages.mjs';
import {TRACKS} from '../scripts/music/tracks.js';
const read=f=>fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8');

test('the Music Player can quiet the music of every game that has some',()=>{
 for(const [file,hooks] of Object.entries(GAME_MUSIC)){
  const name='games/'+file,source=read(name),out=decorateGameFile(name,source);
  for(const [from,to] of hooks){assert.ok(source.includes(from),file+' changed: update scripts/game-music.mjs ('+from+')');assert.ok(out.includes(to),file);}
  assert.equal(quietable(file,out),out,'Adding the hooks twice changes nothing');
 }
 for(const game of new Set(TRACKS.map(t=>t.game)))assert.ok(Object.keys(GAME_MUSIC).some(f=>f.startsWith(game+'/')),game+' has songs but no line in scripts/game-music.mjs');
});
test('closing the gate silences music only and leaves the game’s own volume alone',()=>{
 class Node{constructor(context){this.context=context;this.to=[];}connect(n){this.to.push(n);return n;}disconnect(){this.to=[];}}
 class Context{constructor(){this.currentTime=0;this.state='running';this.destination=new Node(this);}createGain(){const n=new Node(this);n.gain={value:1,setTargetAtTime(v){this.value=v;}};return n;}addEventListener(){}}
 const closing={},channel={postMessage(m){this.sent=m;}},window={AudioNode:Node,BroadcastChannel:function(){return channel;},matchMedia:()=>({matches:false,addEventListener(){}})};
 vm.runInContext(read('arcade-settings-bridge.js'),vm.createContext({window,localStorage:{getItem:()=>null},document:{head:{append(){}},documentElement:{dataset:{}},createElement:()=>({})},addEventListener(name,run){closing[name]=run;}}));
 assert.equal(channel.sent,'who');
 const c=new Context(),master=c.createGain(),music=c.createGain(),effects=c.createGain();window.arcadeMusicBus(music);music.gain.value=.4;
 assert.equal(music.connect(master),master);effects.connect(master);
 const gate=music.to[0];assert.notEqual(gate,master);assert.equal(gate.to[0],master);assert.equal(effects.to[0],master);
 channel.onmessage({data:{id:'a',on:true}});assert.equal(gate.gain.value,0);assert.equal(music.gain.value,.4);assert.equal(window.arcadeMusicQuiet,true);
 channel.onmessage({data:{id:'b',on:true}});channel.onmessage({data:{id:'a',on:false}});assert.equal(gate.gain.value,0,'another tab still plays');
 channel.onmessage({data:{id:'b',on:false}});assert.equal(gate.gain.value,1);
 window.arcadeCutSong(true);assert.deepEqual({...channel.sent},{cut:true});channel.sent=null;window.arcadeCutSong(true);assert.equal(channel.sent,null,'said once');
 closing.pagehide();assert.deepEqual({...channel.sent},{cut:false},'closing the game gives the song back');
 music.disconnect();assert.equal(gate.to.length,0);
});
