import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';

const [html,hub,tour]=await Promise.all(['index.html','hub.js','tour.js'].map(f=>readFile(new URL('../public/'+f,import.meta.url),'utf8')));
const toured=new Set([...tour.matchAll(/^ \{view:'([\w-]+)'/gm)].map(m=>m[1]));
// Pages the tour leaves out on purpose. News is covered by the What’s New step; the Roadmap is Rhett’s own.
const SKIPPED=new Set(['teasers','roadmap']);

test('the site tour visits every page in the arcade',()=>{
 const list=hub.match(/view=\[([^\]]+)\]\.includes\(next\)/);assert.ok(list,'page list in hub.js');
 const pages=new Set([...list[1].matchAll(/'([\w-]+)'/g)].map(m=>m[1]));
 for(const m of html.matchAll(/data-hub-nav="([\w-]+)"/g))pages.add(m[1]);
 const missing=[...pages].filter(p=>!toured.has(p)&&!SKIPPED.has(p));
 assert.deepEqual(missing,[],'Add a tour step in public/tour.js for: '+missing.join(', '));
 for(const view of toured)if(view!=='home'&&view!=='junkyard')assert.ok(pages.has(view),view+' is not a page');
});

test('every tour step has an icon and Studio steps wait for Studio to be open',()=>{
 for(const [,icon] of tour.matchAll(/^ \{view:.*?icon:'(\w+)'/gm))assert.match(tour,new RegExp('^ '+icon+":'<",'m'),icon);
 for(const view of ['create','community'])assert.match(tour,new RegExp("view:'"+view+"'.*when:studioOpen"));
});
