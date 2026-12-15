import test from 'node:test';
import {fileURLToPath} from 'node:url';import {assertDailyChoice,dailyChoice} from './choice-helper.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gameBuildFingerprint} from '../scripts/sync-games.mjs';
const read=p=>fs.readFileSync(new URL('../'+p,import.meta.url),'utf8'),json=p=>JSON.parse(read(p));
const ids=['ricochet-club','parcel-panic','odd-hours'];
const quotes={
 'ricochet-club':'A puzzle game about hitting a few stars with a bouncing ball. Fun for a quick little arcade game.',
 'parcel-panic':'A puzzle game much like Block Blast about putting blocks into place. Filling a row or column up destroys it.',
 'odd-hours':'A spooky anomaly game about spotting weird anomalies as a night guard of a museum.'
};
test('the three games are released exactly once with unchanged save ownership and user-supplied quotes',()=>{
 const main=json('public/games.json'),other=[...json('public/secret-games.json'),...json('public/junkyard-games.json')],sources=json('game-sources.json');
 for(const id of ids){const matches=main.filter(g=>g.id===id);assert.equal(matches.length,1);const g=matches[0];assert.equal(g.status,'released');assert.equal(g.choiceQuote,quotes[id]);assert(!other.some(g=>g.id===id));assert(!sources.find(g=>g.id===id).collection);assert.equal(g.url,'games/'+id+'/');assert.equal(g.buildSha256,gameBuildFingerprint(fileURLToPath(new URL('../public/games/'+id+'/',import.meta.url))));assert(!/ADMIN PROTOTYPE|Admin prototype|WORK IN PROGRESS|Playable prototype/.test(read('public/games/'+id+'/index.html')));assert.equal(main.find(g=>g.id===id).cover,'covers/'+id+'.webp');assert(fs.statSync(new URL('../public/covers/'+id+'.webp',import.meta.url)).size>10000);}
});
test('daily rotation includes each of the three once, skips games without a description, and handles no eligible games',()=>{
 const games=json('public/games.json');for(const id of ids)assertDailyChoice(games,id);
 const {ctx,node}=dailyChoice([{...games.find(g=>g.id===ids[0]),description:'A supplied description.'}]);ctx.renderFeatured(0);assert.equal(node('.choice-quote').textContent,'A supplied description.');assert.equal(node('.featured').hidden,false);
 ctx.games=[{description:'  '},{description:null},{}];ctx.renderFeatured(0);assert.equal(node('.featured').hidden,true);assert.equal(node('.choice-header').hidden,true);
});
