import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const {CATEGORIES,TAGS}=await import('../public/theme-tags.js'),{pickThemes}=await import('../public/theme-gallery-model.js');
const read=f=>fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8'),has=f=>fs.existsSync(new URL('../public/'+f,import.meta.url));
const js=read('themes.js'),THEMES=[...js.matchAll(/^ *\{id:'([\w-]+)',name:'((?:[^'\\]|\\.)*)'.*?color:'(#[0-9a-f]+)'/gm)].map(([,id,name,color],i)=>({id,name,note:'',color,unlocked:i<10}));
const view={show:'all',category:'All',tone:'any',moving:false,sort:'name',query:''};
test('every theme has a kind, and painted themes ship their scene, still and thumbnail',()=>{
 assert.equal(THEMES.length,400);
 for(const t of THEMES){const tag=TAGS[t.id];assert.ok(tag&&CATEGORIES[tag[0]],t.id);if(tag[2])for(const f of ['theme-scenes/'+t.id+'.glsl','theme-art/scenes/'+t.id+'.webp','theme-art/thumbs/'+t.id+'.webp'])assert.ok(has(f),f);}
});
test('the Themes tab filters, searches and sorts',()=>{
 assert.equal(pickThemes(THEMES,view).length,400);
 assert.equal(pickThemes(THEMES,{...view,show:'owned'}).length,10);
 assert.deepEqual(pickThemes(THEMES,{...view,show:'favorites'},{favorites:['rainy-window']}).map(t=>t.id),['rainy-window']);
 assert.equal(pickThemes(THEMES,{...view,query:'rainy window'})[0].id,'rainy-window');
 const dark=pickThemes(THEMES,{...view,tone:'dark'}).length,light=pickThemes(THEMES,{...view,tone:'light'}).length;assert.equal(dark+light,400);assert.ok(dark&&light);
 assert.equal(CATEGORIES.reduce((n,category)=>n+pickThemes(THEMES,{...view,category}).length,0),400);
 assert.deepEqual(pickThemes(THEMES,{...view,sort:'recent'},{current:'ocean',recent:['storm','ocean']}).slice(0,2).map(t=>t.id),['ocean','storm']);
 assert.equal(pickThemes(THEMES,{...view,sort:'new'})[0].id,'starry-swirl');
 assert.equal(pickThemes(THEMES,{...view,query:'zzzz'}).length,0);
});
