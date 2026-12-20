// Adds the premade towers, their enemies, shots and scenery (in every art style) and the whole Paper craft, Crayon and
// Ink comic sets to the art library: node scripts/studio/build-storybook.mjs
// Run it after build-assets.mjs. It only replaces what it made before; the other sheets and their ids stay as they are.
import sharp from 'sharp';import fs from 'node:fs';import path from 'node:path';
import {SHOTS,THEMES,render,tower} from './tower-art.mjs';
import {FOES,EXTRAS} from './tower-art-2.mjs';
import {ZOMBIES,MONSTERS} from './foe-art.mjs';
import {T} from './own-things.mjs';import {C} from './own-cast.mjs';import {V} from './own-machines.mjs';
import {storybook} from './storybook.mjs';
import {pixelise} from './pixelise.mjs';
import {PREMADE} from '../../public/studio/engine/towers.js';
import {THEMES as STUDIO_THEMES} from '../../public/studio/engine/kit.js';
const out=path.resolve('public/studio/assets'),PRE={pixel:'px-',cartoon:'ct-',neon:'nx-',paper:'pc-',crayon:'cr-',ink:'ik-'};
const old=JSON.parse(fs.readFileSync(out+'/assets.json')),mine=a=>/^sb-/.test(a.g||'')||/^bg-(pc|cr|ik)-/.test(a.src||'');
for(const f of fs.readdirSync(out))if(/^sb-|^bg-(pc|cr|ik)-/.test(f))fs.unlinkSync(out+'/'+f);
const list=old.assets.filter(a=>!mine(a)),sheets=Object.fromEntries(Object.entries(old.sheets).filter(([k])=>!k.startsWith('sb-'))),taken=new Set(list.map(a=>a.id)),groups=new Map();
const TH={medieval:'fantasy',dungeon:'horror',space:'scifi',food:'candy',lava:'desert'},known=new Set(STUDIO_THEMES.map(t=>t[0])),themes=t=>[...new Set(t.map(x=>TH[x]||x))].filter(x=>known.has(x));
const SET_T={tech:['scifi','industrial'],people:['city','military'],castle:['fantasy','military'],magic:['fantasy'],nature:['nature','farm'],animals:['nature','farm'],food:['candy'],space:['scifi','abstract'],spooky:['horror'],ocean:['ocean'],music:['arcade','city'],sports:['city','arcade'],toys:['candy','arcade'],dinos:['desert','nature'],winter:['ice'],ninja:['fantasy','city']};
const put=(g,buf,ext=0)=>{const s={buf,ext};if(!groups.has(g))groups.set(g,[]);groups.get(g).push(s);return s;};
const add=(a,o)=>{if(taken.has(a.id))throw Error('id used twice: '+a.id);taken.add(a.id);list.push({...a,...o});};
const raw=async svg=>{const r=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data:r.data,w:r.info.width,h:r.info.height};};
const box=bs=>{let x0=1e9,y0=1e9,x1=-1,y1=-1;for(const b of bs)for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)if(b.data[(y*b.w+x)*4+3]>14){x0=Math.min(x0,x);y0=Math.min(y0,y);x1=Math.max(x1,x);y1=Math.max(y1,y);}return {x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};};
const cut=(b,q)=>{const d=Buffer.alloc(q.w*q.h*4);for(let y=0;y<q.h;y++)b.data.copy(d,y*q.w*4,((y+q.y)*b.w+q.x)*4,((y+q.y)*b.w+q.x+q.w)*4);return {data:d,w:q.w,h:q.h};};
const shift=(f,n)=>f.map(([k,d,o])=>[k,`<g transform="translate(${n} ${n})">${d}</g>`,o]);
const PAD=8;let seed=1;
/** Draws one picture with its frames, trims the empty edge and files it. */
async function piece(style,id,n,c,t,g,w,h,frames,scale,{detail=1.75,trim=true,...o}={}){
 const px=style==='pixel',memo=new Map(),sets={},pix=Math.min(.5,44/Math.max(w,h));
 const draw=async(f,i)=>{const key=JSON.stringify(f);if(!memo.has(key)){const W=w+PAD*2,H=h+PAD*2,list2=shift(f,PAD);memo.set(key,(async()=>px?pixelise(render(list2,W,H,style,5),Math.round(W*pix),Math.round(H*pix)):raw(render(list2,W,H,style,detail,{seed:seed+i})))());}return memo.get(key);};
 seed=(seed*7+3)%89;for(const [k,l] of Object.entries(frames)){sets[k]=[];for(const [i,f] of l.entries())sets[k].push(await draw(f,i%3));}
 const flat=[...new Set(Object.values(sets).flat())],full=flat[0],q=trim?box(flat):{x:0,y:0,w:full.w,h:full.h},u=(w+PAD*2)/full.w*scale,slots=new Map(flat.map(b=>[b,put(g,cut(b,q))]));
 add({id:PRE[style]+id,n,c,s:style,t:themes(t)},{w:+(q.w*u).toFixed(1),h:+(q.h*u).toFixed(1),g,f:Object.fromEntries(Object.entries(sets).map(([k,l])=>[k,l.map(b=>slots.get(b))])),...(px?{px:1}:{}),...(style==='neon'?{glow:1}:{}),...o});
}
for(const style of Object.keys(PRE)){
 for(const t of PREMADE)for(const look of ['','a','b'])await piece(style,'tw-'+t.id+(look&&'-'+look),t.name+(look==='a'?', gold':look==='b'?', ice':''),'tower',SET_T[t.set],'sb-'+style+'-'+t.set,80,80,{idle:[shift(tower(t.set,t.id,look,THEMES[t.set][0]),-6)]},.5,{detail:1.5,trim:false});
 for(const [id,[n,t,f]] of Object.entries(FOES))await piece(style,'f-'+id,n,/boss|king/i.test(n)?'boss':'enemy',t,'sb-'+style+'-foes',64,64,{idle:[f()]},.56);
 // Zombies and monsters have two walking frames and are drawn a little past their box, so they get extra room.
 for(const [pre,L,g] of [['f-z-',ZOMBIES,'zombies'],['f-',MONSTERS,'monsters']])for(const [id,[n,t,f]] of Object.entries(L)){const a=shift(f(0),6),b=shift(f(1),6),big=/^(king|titan|lich|dragon|giant|hydra|demon|golem)$/.test(id);await piece(style,pre+id,n,big?'boss':'enemy',t,'sb-'+style+'-'+g,76,76,{idle:[a],walk:[a,a,b,b]},big?.8:.56);}
 for(const [id,[n,t,c,f]] of Object.entries(EXTRAS))await piece(style,'e-'+id,n,c,t,'sb-'+style+'-extras',64,64,{idle:[f()]},.58);
 for(const [id,f] of Object.entries(SHOTS))await piece(style,'s-'+id,id[0].toUpperCase()+id.slice(1)+' shot','shot',['arcade'],'sb-'+style+'-shots',32,32,{idle:[f()]},.55,{detail:1.6});
 console.log(style,'towers and friends done');
}
for(const v of ['paper','crayon','ink']){const B=storybook(v),P=PRE[v];
 for(const o of B.pieces)await piece(v,o.id,o.n,o.c,o.t,'sb-'+v+'-'+(o.c==='hero'?'cast':o.c==='boss'?'boss':['building','decor','furniture'].includes(o.c)?'town':'world'),o.w,o.h,o.frames,o.scale,{...(o.face?{face:o.face}:{})});
 for(const t of B.ground){const f=[];for(const s of t.tiles)f.push(put('sb-'+v+'-ground',await raw(s),2));add({id:P+t.id,n:t.n,c:'terrain',s:v,t:themes(t.t)},{w:32,h:32,g:'sb-'+v+'-ground',k:'terrain',f:{idle:f}});}
 for(const t of B.floors)add({id:P+t.id,n:t.n,c:'tileset',s:v,t:themes(t.t)},{w:32,h:32,g:'sb-'+v+'-ground',k:'floor',f:{idle:[put('sb-'+v+'-ground',await raw(t.tiles[0]),2)]}});
 for(const t of B.liquids)add({id:P+t.id,n:t.n,c:t.c,s:v,t:themes(t.t)},{w:32,h:32,g:'sb-'+v+'-ground',k:'liquid',f:{idle:[put('sb-'+v+'-ground',await raw(t.top),2)],body:[put('sb-'+v+'-ground',await raw(t.body),2)]}});
 for(const [id,n,c,w,h,f] of B.frames){const i=c==='button'?22:26;add({id:'ui-'+P+id,n,c,s:v,t:[]},{w:w*2,h:h*2,g:'sb-'+v+'-ui',k:'nine',in:[i*2,i*2,i*2,i*2],d:2,f:{idle:[put('sb-'+v+'-ui',await raw(render(f,w,h,v,2,{card:v==='crayon'?'solid':false})),1)]}});}
 for(const s of B.scenes){const file='bg-'+P+s.id+'.webp',img=sharp(Buffer.from(s.svg));await img.webp({quality:80}).toFile(out+'/'+file);const {data}=await sharp(out+'/'+file).resize(1,2,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true}),hx=o=>'#'+[0,1,2].map(i=>data[o+i].toString(16).padStart(2,'0')).join('');add({id:P+s.id,n:s.n,c:'background',s:v,t:themes(s.t)},{w:1280,h:720,k:'bg',src:file,top:hx(0),low:hx(3)});}
 if(v==='ink'){// The comic set also gets the people, creatures, food and props from the main library.
  const lib=JSON.parse(fs.readFileSync(new URL('./library.json',import.meta.url))),skip=/\d|-(blue|green|yellow|grey|gold|silver|beige|top|dark|sand|orange)$|^(piece|ball|tower|laser|bullet|plasma|shot|engine|crimson-cr|lock|key|switch|explosion|smoke|shield-b|build-pad|rocks|base-d)/;
  for(const a of lib){const bare=a.id.replace(/^(px|ct)-/,''),art=[T,C,V].map(m=>m[a.id]||m[bare]).find(Boolean);if(!art||a.k||a.white||a.face||skip.test(bare)||taken.has(P+bare))continue;const [w,h,src,walks]=art,counts={...a.f};if(walks&&!counts.walk)Object.assign(counts,{walk:4,jump:1});
   const sets={};for(const [k,n] of Object.entries(counts))sets[k]=(typeof src==='function'?Array.from({length:n},(_,i)=>src(k,i,n)):Array.isArray(src)?[src]:src[k]||src.idle).map(l=>shift(l,8));
   await piece(v,bare,a.n,a.c,a.t,'sb-ink-'+({hero:'people',enemy:'creatures',boss:'creatures',item:'props',power:'props',weapon:'props',shot:'props'}[a.c]||'places'),w+16,h+16,sets,Math.max(a.w/w,a.h/h),{detail:Math.min(1.75,170/Math.max(w,h)),...(a.once?{once:1}:{})});}
 }
 console.log(v,'set done');
}
for(const [name,slots] of groups){
 slots.sort((a,b)=>b.buf.h-a.buf.h||b.buf.w-a.buf.w);const area=slots.reduce((s,q)=>s+(q.buf.w+3+q.ext*2)*(q.buf.h+3+q.ext*2),0),W=Math.min(2048,Math.max(128,Math.ceil(Math.sqrt(area)*1.06/32)*32,...slots.map(s=>s.buf.w+8)));let x=0,y=0,row=0;const comp=[];
 for(const s of slots){const e=s.ext,w=s.buf.w+e*2,h=s.buf.h+e*2;if(x+w+2>W){x=0;y+=row+2;row=0;}let im=sharp(s.buf.data,{raw:{width:s.buf.w,height:s.buf.h,channels:4}});if(e)im=im.extend({top:e,bottom:e,left:e,right:e,extendWith:'copy'});comp.push({input:await im.png().toBuffer(),left:x,top:y});s.rect=[x+e,y+e,s.buf.w,s.buf.h];x+=w+2;row=Math.max(row,h);}
 const H=y+row;await sharp({create:{width:W,height:H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(comp).webp(name.startsWith('sb-pixel')?{lossless:true}:{quality:82,alphaQuality:88,effort:6}).toFile(out+'/'+name+'.webp');sheets[name]={src:name+'.webp',w:W,h:H};
}
for(const a of list)for(const k in a.f||{})a.f[k]=a.f[k].map(s=>s.rect||s);
const order=['hero','enemy','boss','item','power','weapon','tower','shot','terrain','tileset','structure','obstacle','trap','building','furniture','decor','background','particle','fx','icon','button','panel'];
list.sort((a,b)=>order.indexOf(a.c)-order.indexOf(b.c));
fs.writeFileSync(out+'/assets.json','{"v":1,"sheets":'+JSON.stringify(sheets)+',\n"assets":[\n'+list.map(a=>JSON.stringify(a)).join(',\n')+'\n]}\n');
fs.writeFileSync(path.resolve('public/studio/engine/asset-index.js'),'// Generated by scripts/studio/build-assets.mjs and build-storybook.mjs. Asset ids by category.\nexport const ASSET_INDEX='+JSON.stringify(list.reduce((m,a)=>{const k=a.k&&a.c!=='background'&&a.k!=='row'&&a.k!=='nine'?a.k:a.c;(m[k]=m[k]||[]).push(a.id);return m;},{}))+';\nexport const ASSET_IDS=new Set(Object.values(ASSET_INDEX).flat());\n');
const size=f=>fs.statSync(out+'/'+f).size,files=fs.readdirSync(out),count={};for(const a of list)count[a.c]=(count[a.c]||0)+1;
console.log(list.length,count,Object.keys(sheets).length+' sheets',(files.reduce((s,f)=>s+size(f),0)/1e6).toFixed(1)+' MB','biggest',files.filter(f=>f.startsWith('sb-')).map(f=>[f,size(f)]).sort((a,b)=>b[1]-a[1]).slice(0,5));
