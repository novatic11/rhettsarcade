import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {build,print} from '../scripts/wiki/build.mjs';
import {prepare,search} from '../public/wiki-model.js';

const raw=readFileSync(new URL('../public/wiki.json',import.meta.url),'utf8').replaceAll('\r\n','\n'),data=JSON.parse(raw),wiki=prepare(data);
const read=f=>readFileSync(new URL('../public/'+f,import.meta.url),'utf8');
const first=(text,game)=>{const i=search(wiki,text,game).items[0];return i&&[i.n,data.games[i.g].id];};

test('the Wiki matches the games as they are now',async()=>{
 assert.ok(print(await build())===raw,'A game changed. Run: node scripts/wiki/build.mjs');
});
test('every game in the arcade is in the Wiki, with clean entries',()=>{
 for(const g of [...JSON.parse(read('games.json')),...JSON.parse(read('junkyard-games.json'))])assert.ok(data.items.some(i=>i.k==='Game'&&data.games[i.g].id===g.id),g.id);
 for(const i of data.items){assert.ok(i.n&&i.d&&i.k&&data.games[i.g]);assert.doesNotMatch([i.n,i.d,i.x,...(i.f||[])].join(' '),/undefined|NaN|\[object|\$\{|<\w/,i.n);}
});
test('Playtest games stay out of the Wiki',()=>{
 for(const g of JSON.parse(readFileSync(new URL('../playtest/catalog.json',import.meta.url),'utf8')))if(![...JSON.parse(read('games.json')),...JSON.parse(read('junkyard-games.json'))].some(x=>x.id===g.id))assert.ok(!raw.includes(g.title)&&!raw.includes(g.id),g.id);
});
test('secret characters stay secret',()=>{
 for(const [text,name] of [['Glitch','Glitch'],['Square the Original','Square']])assert.ok(!search(wiki,text).items.some(i=>i.k==='Character'&&i.n===name),name);
});
test('search finds things by name, by what they do and by game',()=>{
 assert.deepEqual(first('breadwinner'),['Breadwinner','ducks-vs-dogs-2']);
 assert.deepEqual(first('SMILER').slice(0,1),['Smiler']);
 assert.deepEqual(first('miner\'s mitten'),['Miner’s Mitten','stellar-forge-2']);
 assert.ok(search(wiki,'homing missiles').items.some(i=>i.n==='Missile Pods'));
 assert.ok(search(wiki,'undercroft relic').items.every(i=>data.games[i.g].id.startsWith('the-undercroft')));
 const g=data.games.findIndex(x=>x.id==='puff-pile');assert.equal(search(wiki,'',g).items.length,10);assert.ok(search(wiki,'pip',g).items.every(i=>i.g===g));
 assert.deepEqual(search(wiki,'').items,[]);
});
test('search forgives plurals and spelling slips',()=>{
 const slip=search(wiki,'bredwiner');assert.ok(slip.close);assert.equal(slip.items[0].n,'Breadwinner');
 assert.ok(search(wiki,'railguns').items.some(i=>i.n==='Railgun'));
 assert.equal(search(wiki,'zzzzqqqqxxxx').items.length,0);
});
test('the suggestions on the empty page all find something',()=>{
 for(const [,name] of read('wiki.js').match(/TRY=\[([^\]]+)\]/)[1].matchAll(/'([^']+)'/g))assert.ok(search(wiki,name).items.some(i=>i.n===name),name);
});
