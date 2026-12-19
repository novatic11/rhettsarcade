// The art library, sound picker and music picker.
import {h,icon,pic,fill,dialog,local} from './bits.js';
import {STYLES,THEMES,TEMPLATES} from '../engine/kit.js';
import {SOUNDS,TRACKS} from '../engine/sound-data.js';
import {artFor} from '../engine/themes.js';

export const CATS=[['hero','Heroes'],['enemy','Enemies'],['boss','Bosses'],['item','Items'],['power','Power-ups'],['weapon','Weapons'],['tower','Towers'],['shot','Shots'],['terrain','Ground'],['floor','Floors'],['structure','Structures'],['obstacle','Obstacles'],['trap','Traps'],['liquid','Liquids'],['building','Buildings'],['furniture','Furniture'],['decor','Nature and decor'],['background','Backgrounds'],['particle','Particles'],['fx','Effects'],['icon','Icons'],['button','Buttons'],['panel','Frames']];
const FITS={platformer:['hero','enemy','terrain','structure','item','decor','trap'],runner:['hero','obstacle','enemy','terrain','item','decor'],bullet:['hero','enemy','boss','shot','power','background'],tower:['tower','enemy','weapon','building','floor','decor'],tycoon:['building','furniture','item','floor','decor','icon'],puzzle:['obstacle','item','floor','terrain','hero','structure']};
export async function recentArt(){return await local.get('recent-art')||[];}
async function remember(id){const r=(await recentArt()).filter(x=>x!==id);r.unshift(id);await local.set('recent-art',r.slice(0,40));}
const norm=s=>s.toLowerCase();
const STYLE_OF=Object.fromEntries(STYLES),THEME_OF=Object.fromEntries(THEMES);
/** Ranks art for a game: same style first, then same theme, then things this template uses a lot. */
export function rank(ed,list){const d=ed.def,A=artFor(d.theme,d.style),own=new Set(Object.values(A).flat()),fits=new Set(FITS[d.template]);const s=a=>(own.has(a.id)?9:0)+(!a.s||a.s===d.style?6:0)+(a.t?.includes(d.theme)?4:0)+(fits.has(a.c)?1:0);return list.map((a,i)=>[a,s(a),i]).sort((x,y)=>y[1]-x[1]||x[2]-y[2]).map(x=>x[0]);}
export function search(list,q){const words=norm(q).split(/\s+/).filter(Boolean);return words.length?list.filter(a=>{const t=norm(a.n+' '+a.c+' '+(CATS.find(c=>c[0]===a.c)?.[1]||'')+' '+(a.t||[]).map(x=>THEME_OF[x]).join(' ')+' '+(STYLE_OF[a.s]||''));return words.every(w=>t.includes(w)||w.endsWith('s')&&t.includes(w.slice(0,-1)));}):list;}

/** Opens the library. Resolves with an asset id, or undefined if it was closed. */
export async function pickAsset(ed,{cats,value='',title='Choose a picture',browse=false}={}){
 const all=ed.assets.m.assets.filter(a=>a.k!=='row'||!cats||cats.includes(a.c)),allowed=cats?.length?all.filter(a=>cats.includes(a.c)):all,recent=(await recentArt()).map(id=>ed.assets.get(id)).filter(a=>a&&allowed.includes(a));
 let cat='for-you',style=ed.def.style,theme='',q='',limit=120;
 return dialog({title,wide:'library',body:close=>{
  const grid=h('div.lib-grid',{role:'listbox','aria-label':title}),count=h('span.lib-count',{role:'status'}),side=h('nav.lib-cats',{'aria-label':'Kinds of art'}),about=h('div.lib-about');
  const choose=a=>{remember(a.id);close(a.id);};
  const show=a=>{const p=pic(a.id,150,130,{live:true}),anims=Object.keys(a.f||{}).filter(k=>!['body','off'].includes(k));p.start?.();let now='idle';
   const face=h('div.lib-face',p),tabs=anims.length>1&&h('div.lib-anims',anims.map(k=>h('button',{onclick:()=>{now=k;const n=pic(a.id,150,130,{live:true,anim:k});fill(face,n);n.start?.();[...tabs.children].forEach(b=>b.classList.toggle('on',b.dataset.k===k));},data:{k},class:k===now?'on':''},k[0].toUpperCase()+k.slice(1))));
   fill(about,face,h('h3',a.n),h('p',[STYLE_OF[a.s]||'Any style',CATS.find(c=>c[0]===a.c)?.[1]].join(' · ')),a.t?.length?h('p.lib-tags',a.t.map(t=>h('span',THEME_OF[t]||t))):null,tabs,h('button.st-btn.go',{onclick:()=>choose(a)},browse?'Add to my game':'Use this'));};
  const list=()=>{let l=cat==='recent'?recent:cat==='for-you'?rank(ed,allowed.filter(a=>!browse||FITS[ed.def.template].includes(a.c))):allowed.filter(a=>a.c===cat);if(q)l=search(rank(ed,allowed),q);if(style)l=l.filter(a=>!a.s||a.s===style);if(theme)l=l.filter(a=>a.t?.includes(theme));return cat==='for-you'||q?l:rank(ed,l);};
  const paint=()=>{const l=list();count.textContent=l.length+(l.length===1?' picture':' pictures');fill(grid,l.slice(0,limit).map(a=>{const p=pic(a.id,a.k==='bg'?132:72,72,{live:true});return h('button.lib-item',{role:'option','aria-selected':String(a.id===value),class:a.k==='bg'?'wide':'',title:a.n,onmouseenter:()=>{p.start?.();show(a);},onmouseleave:()=>p.stop?.(),onfocus:()=>{p.start?.();show(a);},onblur:()=>p.stop?.(),onclick:()=>choose(a)},p,h('span',a.n));}),l.length>limit&&h('button.st-btn.soft.lib-more',{onclick:()=>{limit+=160;paint();}},'Show more'),!l.length&&h('div.lib-none',icon('search',34),h('p','Nothing matches that.'),h('button.st-btn.soft',{onclick:()=>{q='';input.value='';style='';theme='';cat=side.querySelector('button')?.dataset.c||'for-you';stylePick();themePick.value='';paintSide();paint();}},'Clear filters')));
   if(l.length&&!about.children.length)show(ed.assets.get(value)&&l.includes(ed.assets.get(value))?ed.assets.get(value):l[0]);};
  const paintSide=()=>{const have=new Set(allowed.map(a=>a.c));fill(side,[['for-you','For this game'],...(recent.length?[['recent','Used lately']]:[]),...CATS.filter(c=>have.has(c[0]))].map(([c,n])=>h('button',{data:{c},'aria-current':String(c===cat&&!q),onclick:()=>{cat=c;q='';input.value='';limit=120;paintSide();paint();grid.scrollTop=0;}},n)));};
  const input=h('input.st-input',{type:'search',placeholder:'Search, like "bat" or "castle"','aria-label':'Search the library',autofocus:true,oninput:()=>{q=input.value;limit=120;paintSide();paint();}});
  const styles=h('div.st-chips',{role:'radiogroup','aria-label':'Art style'}),stylePick=()=>fill(styles,[['','Every style'],...STYLES].map(([v,n])=>h('button',{role:'radio','aria-checked':String(v===style),onclick:()=>{style=v;stylePick();paint();}},n)));
  const themePick=h('select.st-select',{'aria-label':'Theme',onchange:()=>{theme=themePick.value;paint();}},h('option',{value:''},'Every theme'),THEMES.map(([v,n])=>h('option',{value:v},n)));
  stylePick();paintSide();paint();
  return h('div.lib',h('div.lib-top',h('div.lib-search',icon('search',18),input),styles,themePick,count),h('div.lib-main',side,grid,h('aside.lib-about-box',about)));
 }});
}
const groupBy=(l,k)=>{const m=new Map();for(const x of l){const g=x[k]||'Other';if(!m.has(g))m.set(g,[]);m.get(g).push(x);}return m;};
export function pickSound(ed,value,none){
 return dialog({title:'Choose a sound',wide:'sounds',body:close=>{const box=h('div.snd-list'),input=h('input.st-input',{type:'search',placeholder:'Search sounds','aria-label':'Search sounds',autofocus:true,oninput:()=>paint()});
  const paint=()=>{const q=norm(input.value);fill(box,[...groupBy(SOUNDS.filter(s=>!q||norm(s.name+' '+s.group).includes(q)),'group')].map(([g,l])=>h('section',h('h3',g),h('div',l.map(s=>h('div.snd',{class:s.id===value?'on':''},h('button.snd-play',{title:'Play '+s.name,'aria-label':'Play '+s.name,onclick:()=>{ed.audio.unlock();ed.audio.play(s.id);}},icon('play',15),s.name),h('button.snd-use',{onclick:()=>close(s.id)},s.id===value?'Using':'Use')))))));};paint();
  return h('div',h('div.lib-top',h('div.lib-search',icon('search',18),input),h('button.st-btn.soft',{onclick:()=>close('none')},icon('mute',17),'No sound'),none&&h('button.st-btn.soft',{onclick:()=>close('')},none)),box);}});
}
export function pickMusic(ed,value,none){
 const was=ed.playing;return dialog({title:'Choose music',wide:'sounds',onclose:()=>{ed.preview(null);},body:close=>{const list=h('div.mus-list');let mood='';const moods=[...new Set(TRACKS.map(t=>t.mood))];
  const paint=()=>fill(list,none!==undefined&&h('button.mus',{class:!value?'on':'',onclick:()=>close('')},h('span.mus-disc',icon('mute',18)),h('b',none||'No music')),TRACKS.filter(t=>!mood||t.mood===mood).map(t=>h('div.mus',{class:t.id===value?'on':''},h('button.mus-disc',{class:ed.playing===t.id?'spin':'','aria-label':'Play '+t.name,onclick:()=>{ed.preview(t.id);paint();}},icon(ed.playing===t.id?'pause':'play',18)),h('span',h('b',t.name),h('small',[t.mood,t.bpm&&t.bpm+' bpm'].filter(Boolean).join(' · '))),h('button.st-btn',{class:t.id===value?'soft':'go',onclick:()=>close(t.id)},t.id===value?'Using':'Use'))));
  const tabs=h('div.st-chips',{role:'radiogroup','aria-label':'Mood'}),pt=()=>fill(tabs,[['','Everything'],...moods.map(m=>[m,m])].map(([v,n])=>h('button',{role:'radio','aria-checked':String(v===mood),onclick:()=>{mood=v;pt();paint();}},n)));pt();paint();return h('div',tabs,list);}}).then(v=>{if(was&&v===undefined)ed.preview(null);return v;});
}
export {TEMPLATES};
