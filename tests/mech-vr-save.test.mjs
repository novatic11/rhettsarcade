// Mech Frontlines VR reads and writes the regular game's save. If the regular game changes how it saves, this fails until VR follows.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const read=p=>readFile(new URL('../'+p,import.meta.url),'utf8');
const flat=await read('public/games/mech-frontlines/js/main.js'),vr=await read('playtest/games/mech-frontlines-vr/js/save.js');
const pick=(s,re,what)=>{const m=s.match(re);assert.ok(m,'could not find '+what);return m[1];};
test('both versions use the same save slot and defaults',()=>{
 for(const[re,what]of[[/KEY='([^']+)'/,'the save key'],[/const fresh=(\{.*\});/,'the defaults']])assert.equal(pick(vr,re,what),pick(flat,re,what));
});
test('both versions bank a fight the same way',()=>{
 const re=/function bank\(.*?\)\{.*?return;(.*?)store\(\);\}/;assert.equal(pick(vr,re,'bank'),pick(flat,re,'bank'));
});
test('both versions clean up a loaded save the same way',()=>{
 const re=/(save=\{\.\.\.structuredClone\(fresh\).*?save\.run=valid\(save\.run,MAPS\);)/;assert.equal(pick(vr,re,'load'),pick(flat,re,'load'));
});
