// Builds the Arcade Studio art library: draws every picture from code, packs them into small themed sheets and writes
// the manifest the runtime, editor and server read. Nothing is copied from another art library.
//   node scripts/studio/build-assets.mjs && node scripts/studio/build-storybook.mjs
// The outputs in public/studio/assets are committed, so this only runs when the art changes.
import fs from 'node:fs';import path from 'node:path';import sharp from 'sharp';
import {art,terrains,floors,frames as neonFrames,icons} from './neon.mjs';
import {pixelBosses} from './bosses.mjs';import {pixelScenes,vectorScenes,PW,PH} from './backgrounds.mjs';
import {render} from './tower-art-kit.mjs';import {pixelise} from './pixelise.mjs';
import {T} from './own-things.mjs';import {C} from './own-cast.mjs';import {V} from './own-machines.mjs';
import {FX,LIQUIDS,PUI,ROWS,UI,floorTile,ground} from './own-tiles.mjs';
// Names, sizes and frame counts of the pixel and cartoon library. Ids are saved in player projects, so they never change.
const library=JSON.parse(fs.readFileSync(new URL('./library.json',import.meta.url)));
const out=path.resolve('public/studio/assets');for(const f of fs.readdirSync(out))if(f!=='CREDITS.txt')fs.unlinkSync(out+'/'+f);
const round=n=>Math.round(n*10)/10;
const load=async src=>{const i=sharp(src).ensureAlpha();const {data,info}=await i.raw().toBuffer({resolveWithObject:true});return {data,w:info.width,h:info.height};};
const toSharp=b=>sharp(b.data,{raw:{width:b.w,height:b.h,channels:4}});
function bounds(list){let x0=1e9,y0=1e9,x1=-1,y1=-1;for(const b of list)for(let y=0;y<b.h;y++)for(let x=0;x<b.w;x++)if(b.data[(y*b.w+x)*4+3]>12){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}return x1<0?{x:0,y:0,w:1,h:1}:{x:x0,y:y0,w:x1-x0+1,h:y1-y0+1};}
async function crop(b,r,w,h,pixel){return load(await toSharp(b).extract({left:r.x,top:r.y,width:r.w,height:r.h}).resize(Math.max(1,w),Math.max(1,h),{kernel:pixel?'nearest':'lanczos3',fit:'fill'}).png().toBuffer());}
const groups=new Map();// sheet name -> [{buf,extrude,cb}]
const put=(group,buf,extrude=0)=>{const g=groups.get(group)||[];groups.set(group,g);const slot={buf,extrude,rect:null};g.push(slot);return slot;};
const manifest=[];
const entry=(o,extra)=>{const a={id:o.id,n:o.name,c:o.cat,s:o.style,t:o.themes,...extra};manifest.push(a);return a;};

async function sprite(o,frameSets,{pixel=false,natural}={}){
 // All frames share one trimmed box, so animation never jitters.
 const sizes=new Set(Object.values(frameSets).flat().map(b=>b.w+'x'+b.h));const flat=Object.values(frameSets).flat();
 if(sizes.size>1){const W=Math.max(...flat.map(b=>b.w)),H=Math.max(...flat.map(b=>b.h));for(const k in frameSets)frameSets[k]=await Promise.all(frameSets[k].map(async b=>b.w===W&&b.h===H?b:load(await sharp({create:{width:W,height:H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite([{input:await toSharp(b).png().toBuffer(),left:(W-b.w)>>1,top:H-b.h}]).png().toBuffer())));}
 const all=Object.values(frameSets).flat(),box=bounds(all);
 const {w,h,k}=natural(box);// world size, stored pixels per source pixel
 const f={},seen=new Map();
 for(const [anim,list] of Object.entries(frameSets)){f[anim]=[];for(const b of list){const key=b.key||b;let slot=seen.get(key);if(!slot){slot=put(o.group,await crop(b,box,Math.round(box.w*k),Math.round(box.h*k),pixel));seen.set(key,slot);}f[anim].push(slot);}}
 return entry(o,{w:round(w),h:round(h),g:o.group,f,...(pixel?{px:1}:{}),...(o.faces?{face:o.faces}:{}),...(o.angle?{ang:o.angle}:{}),...(o.once?{once:1}:{})});
}
const cache=new Map();
const paint=async t=>typeof t==='string'?load(Buffer.from(t)):t;// a tile is an SVG or a small pixel grid
const move=(list,g)=>list.map(([k,d,o])=>[k,`<g transform="${g}">${d}</g>`,o]);
/** Draws one library picture at its exact size in the game, sharing one box between all its frames. */
async function drawn(a,[w,h,src,walks]){
 const px=a.s==='pixel',P=34,counts={...a.f};if(walks&&!counts.walk)Object.assign(counts,{walk:4,jump:1});
 const at=(k,i,n)=>typeof src==='function'?src(k,i,n):Array.isArray(src)?src:(l=>l[i%l.length])(src[k]||src.idle);
 const sets={};for(const [k,n] of Object.entries(counts)){const m=typeof src==='function'||Array.isArray(src)?n:(src[k]||src.idle).length;sets[k]=Array.from({length:m},(_,i)=>at(k,i,m));}
 const keys=new Map();for(const l of Object.values(sets).flat())keys.set(JSON.stringify(l),l);
 const b=bounds(await Promise.all([...keys.values()].map(l=>load(Buffer.from(render(move(l,`translate(${P} ${P})`),w+P*2,h+P*2,'cartoon',2))))));
 const bw=b.w/2,bh=b.h/2,A=a.w/a.h,grow=1.16,sx=Math.min(grow,Math.max(1,bh*A/bw)),sy=Math.min(grow,Math.max(1,bw/A/bh)),W=Math.max(bw*sx,bh*sy*A),H=W/A;
 const mid=a.face||/item|power|weapon|shot|obstacle/.test(a.c),g=`translate(${(W-bw*sx)/2} ${mid?(H-bh*sy)/2:H-bh*sy}) scale(${sx} ${sy}) translate(${-b.x/2+P} ${-b.y/2+P})`.replace(/${P}/g,P);
 const dense=px?.94:Math.min(2.5,300/Math.max(a.w,a.h)),ow=Math.max(3,Math.round(a.w*dense)),oh=Math.max(3,Math.round(a.h*dense)),slots=new Map();
 for(const [key,l] of keys){const list=move(l,g),buf=px?await pixelise(render(list,W,H,'pixel',Math.max(ow*9/W,2)),ow,oh):await load(await sharp(Buffer.from(render(list,W,H,'cartoon',Math.max(2,ow*2/W)))).resize(ow,oh,{fit:'fill',kernel:'lanczos3'}).png().toBuffer());slots.set(key,put(a.g,buf));}
 return {f:Object.fromEntries(Object.entries(sets).map(([k,l])=>[k,l.map(q=>slots.get(JSON.stringify(q)))])),...(px?{px:1}:{})};
}
for(const a of library){
 const px=a.s==='pixel',bare=a.id.replace(/^(px|ct)-/,''),{f:counts,...keep}=a,own=extra=>manifest.push({...keep,...extra});
 if(a.k==='terrain'||a.k==='floor'){const slots=[];for(let i=0;i<counts.idle;i++)slots.push(put(a.g,await paint((a.k==='terrain'?ground:floorTile)(a.id,i)),2));own({f:{idle:slots},...(px?{px:1}:{})});}
 else if(a.k==='row'){const R=ROWS[a.id],n=counts.idle,slots=[];
  if(typeof R==='function')for(let i=0;i<n;i++)slots.push(put(a.g,await paint(R(i)),1));
  else{const all=await pixelise(render(R[2],R[0],R[1],'pixel',5),n*24,24);for(let i=0;i<n;i++)slots.push(put(a.g,await load(await toSharp(all).extract({left:i*24,top:0,width:24,height:24}).png().toBuffer()),1));}
  own({w:32*n,h:32,f:{idle:slots},...(px?{px:1}:{})});}
 else if(a.k==='liquid'){const l=LIQUIDS[a.id];own({f:{idle:[put(a.g,await paint(l.top),2)],body:[put(a.g,await paint(l.body),2)]}});}
 else if(a.k==='nine'){const b=px?await crop(PUI[a.id],{x:0,y:0,w:PUI[a.id].w,h:PUI[a.id].h},a.w,a.h,true):await paint(UI[a.id]);own({f:{idle:[put(a.g,b,1)]},...(px?{px:1}:{})});}
 else if(a.white){const k=2.2;own({f:{idle:[put(a.g,await load(await sharp(Buffer.from(FX[a.id])).resize(Math.round(a.w*k),Math.round(a.h*k),{fit:'fill'}).png().toBuffer()))]}});}
 else{const art=[T,C,V].map(m=>m[a.id]||m[bare]).find(Boolean);if(!art)throw Error('no drawing for '+a.id);own(await drawn(a,art));}
}
const rasterise=async(s,scale=1)=>{const b=await load(await sharp(Buffer.from(s)).png().toBuffer());if(scale===1)return b;return crop(b,{x:0,y:0,w:b.w,h:b.h},Math.round(b.w*scale),Math.round(b.h*scale),false);};
for(const o of art){
 const sets={};for(const [k,l] of Object.entries(o.frames)){sets[k]=[];for(const s of l)sets[k].push(await grabSvg(s));}
 const full=Object.values(sets)[0][0];
 const a=await sprite(o,sets,{natural:box=>({w:box.w*o.w/full.w,h:box.h*o.h/full.h,k:Math.min(1,o.cat==='boss'?.9:.8)})});
 a.glow=1;if(o.liquidSelf){a.k='liquid';a.w=32;a.h=32;const b=Object.values(sets)[0][0];a.f.idle=[put(o.group,await crop(b,{x:0,y:0,w:b.w,h:b.h},64,64),2)];a.f.body=[put(o.group,await rasterise('<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="#2a0b22"/><rect width="64" height="64" fill="#ff4058" opacity=".2"/><path d="M6 18Q14 12 22 18M36 42Q44 36 52 42" stroke="#ffd23f" stroke-width="2" fill="none" opacity=".7"/></svg>'),2)];}
}
async function grabSvg(s){if(!cache.has(s)){const b=await rasterise(s);b.key=s;cache.set(s,b);}return cache.get(s);}
for(const o of [...terrains,...floors]){const slots=[];for(const s of o.tiles)slots.push(put(o.group,await rasterise(s),2));entry(o,{w:32,h:32,g:o.group,k:o.kind,f:{idle:slots},glow:1});}
// Bosses
for(const b of pixelBosses){
 const rows=b.rows,w=24+2,h=rows.length+2;
 const paint=shift=>{const data=Buffer.alloc(w*h*4),at=(x,y)=>{if(y<0||y>=rows.length||x<0||x>=24)return '.';const row=rows[y].padEnd(12,'.');return row[x<12?x:23-x]||'.';};
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const sy=y-1,sx=x-1,ch=at(sx,sy);let col=null;if(ch!=='.')col=b.pal[ch];else if([[1,0],[-1,0],[0,1],[0,-1]].some(([i,j])=>at(sx+i,sy+j)!=='.'))col='#17131f';if(!col)continue;const i=(y*w+x)*4;data[i]=parseInt(col.slice(1,3),16);data[i+1]=parseInt(col.slice(3,5),16);data[i+2]=parseInt(col.slice(5,7),16);data[i+3]=255;}
  return {data,w,h};};
 await sprite({...b,cat:'boss',style:'pixel',group:'pixel-boss'},{idle:[paint(0)]},{pixel:true,natural:box=>({w:box.w*3.6,h:box.h*3.6,k:1})});
}
// Interface frames and icons
for(const n of neonFrames){const b=await rasterise(n.svg);entry({...n,themes:['arcade','scifi']},{w:b.w,h:b.h,g:'ui-neon',k:'nine',in:[n.inset*2,n.inset*2,n.inset*2,n.inset*2],d:2,f:{idle:[put('ui-neon',b,1)]}});}
for(const n of icons){const b=await rasterise(n.svg);entry({...n,cat:'icon',style:'any',themes:['arcade']},{w:32,h:32,g:'ui-icons',white:1,f:{idle:[put('ui-icons',b,1)]}});}
// Sheets
const sheets={};
for(const [name,slots] of groups){
 slots.sort((a,b)=>b.buf.h-a.buf.h||b.buf.w-a.buf.w);const area=slots.reduce((s,q)=>s+(q.buf.w+4+q.extrude*2)*(q.buf.h+4+q.extrude*2),0);
 const W=Math.min(2048,Math.max(256,2**Math.ceil(Math.log2(Math.sqrt(area)*1.05)),...slots.map(s=>s.buf.w+8)));let x=0,y=0,row=0;
 const comp=[];for(const s of slots){const e=s.extrude,w=s.buf.w+e*2,h=s.buf.h+e*2;if(x+w+2>W){x=0;y+=row+2;row=0;}const png=e?await toSharp(s.buf).extend({top:e,bottom:e,left:e,right:e,extendWith:'copy'}).png().toBuffer():await toSharp(s.buf).png().toBuffer();comp.push({input:png,left:x,top:y});s.rect=[x+e,y+e,s.buf.w,s.buf.h];x+=w+2;row=Math.max(row,h);}
 const H=y+row,pixel=name.startsWith('pixel')||name==='ui-pixel',file=name+'.webp';
 await sharp({create:{width:W,height:H,channels:4,background:{r:0,g:0,b:0,alpha:0}}}).composite(comp).webp(pixel?{lossless:true}:{quality:88,alphaQuality:92,effort:6}).toFile(out+'/'+file);
 sheets[name]={src:file,w:W,h:H};
}
for(const a of manifest)for(const k in a.f||{})a.f[k]=a.f[k].map(s=>s.rect);
// Backgrounds: one file each, loaded only when a level uses them.
for(const b of [...pixelScenes,...vectorScenes]){
 const file='bg-'+b.id+'.webp';let img,w,h;
 if(b.raw){w=PW;h=PH;img=sharp(b.raw,{raw:{width:w,height:h,channels:4}}).webp({lossless:true});}
 else{w=1280;h=720;img=sharp(Buffer.from(b.svg)).webp({quality:86});}
 await img.toFile(out+'/'+file);
 const {data}=await sharp(out+'/'+file).resize(1,2,{fit:'fill'}).removeAlpha().raw().toBuffer({resolveWithObject:true});const hx=o=>'#'+[0,1,2].map(i=>data[o+i].toString(16).padStart(2,'0')).join('');
 entry({...b,cat:'background'},{w,h,k:'bg',src:file,top:hx(0),low:hx(3),...(b.style==='pixel'?{px:1}:{})});
}
const order=['hero','enemy','boss','item','power','weapon','shot','terrain','tileset','structure','obstacle','trap','building','furniture','decor','background','particle','fx','icon','button','panel'];
manifest.sort((a,b)=>order.indexOf(a.c)-order.indexOf(b.c));
for(const a of manifest)if(a.f&&!a.f.idle)a.f={idle:[Object.values(a.f)[0][0]],...a.f};
fs.writeFileSync(out+'/assets.json','{"v":1,"sheets":'+JSON.stringify(sheets)+',\n"assets":[\n'+manifest.map(a=>JSON.stringify(a)).join(',\n')+'\n]}\n');
// A compact list of ids for validation in the Worker, the editor and the tests.
fs.writeFileSync(path.resolve('public/studio/engine/asset-index.js'),'// Generated by scripts/studio/build-assets.mjs. Asset ids by category.\nexport const ASSET_INDEX='+JSON.stringify(manifest.reduce((m,a)=>{const k=a.k&&a.c!=='background'&&a.k!=='row'&&a.k!=='nine'?a.k:a.c;(m[k]=m[k]||[]).push(a.id);return m;},{}))+';\nexport const ASSET_IDS=new Set(Object.values(ASSET_INDEX).flat());\n');
const count={};for(const a of manifest)count[a.c]=(count[a.c]||0)+1;console.log(manifest.length,count);let bytes=0;for(const f of fs.readdirSync(out)){bytes+=fs.statSync(out+'/'+f).size;}console.log(Object.keys(sheets).length,'sheets',(bytes/1e6).toFixed(2)+' MB');
