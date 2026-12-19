// Ready-made thumbnail layouts, and the one every new project starts with.
import {artFor,lookFor} from '../engine/themes.js';
import {paintScene,sceneSize} from './world.js';
import {THUMB} from '../engine/validate.js';
import {TILE,styled} from '../engine/kit.js';

const COLORS={nature:['#1f7a4d','#ffd23f'],fantasy:['#3a1a7a','#ff9a3d'],scifi:['#102a6b','#35c9ff'],horror:['#1c0d2e','#ff6a1f'],industrial:['#3a3f4f','#ffb02e'],desert:['#b5541c','#ffd98a'],ice:['#1b5fa8','#bff2ff'],candy:['#c22a86','#ffc2e6'],ocean:['#0b4a8a','#3be0d0'],city:['#2a2350','#ffb347'],arcade:['#2a1a5e','#ff5fa2'],farm:['#4c8a2b','#ffe27a'],military:['#39451f','#e0b84a'],abstract:['#231a66','#5ff0c8']};
/** Text that fits: shorter titles get bigger letters. */
const title=(def,s,x,y,w,o={})=>{
 const k=def.style==='cartoon'?.6:.8,H=o.h||96,max=o.max||68,half=Math.max(...s.split(' ').map(q=>q.length),Math.ceil(s.length/2)+1),one=Math.min(max,w/(s.length*k),H/1.25),two=s.includes(' ')?Math.min(max,w/(half*k),H/2.35):0,size=Math.round(Math.max(16,one,two));
 return {k:'text',s:s.slice(0,60),x,y,w,h:H,r:o.r||0,font:lookFor(def.theme,def.style).font,c:o.c||'#ffffff',edge:'#1b1330',size};};
const art=(assets,id,x,y,max,o={})=>{const a=assets.get(id);if(!a)return null;const k=max/Math.max(a.w,a.h);return {k:'art',a:id,x,y,w:Math.round(a.w*k),h:Math.round(a.h*k),r:0,fl:false,glow:'',sh:true,...o};};
const heroOf=def=>def.settings.hero?.a||def.roster.find(r=>r.kind==='tower')?.a||def.scenes.flatMap(s=>s.objects).find(o=>['gen','clicker','piece','box'].includes(o.t))?.a||artFor(def.theme,def.style).hero;
const foesOf=def=>{const l=[...new Set([...def.roster.filter(r=>r.kind!=='tower').map(r=>r.a),...def.scenes.flatMap(s=>s.objects).filter(o=>['enemy','guard'].includes(o.t)).map(o=>o.a)])];return l.length?l:def.template==='tycoon'?[...new Set(def.scenes.flatMap(s=>s.objects).filter(o=>o.t==='gen').map(o=>o.a))]:def.template==='puzzle'?[...new Set(def.scenes.flatMap(s=>s.objects).filter(o=>['box','treasure','key','piece'].includes(o.t)).map(o=>o.a))].concat(artFor(def.theme,def.style).foes):artFor(def.theme,def.style).foes;};
const bossOf=def=>def.roster.find(r=>r.kind==='boss'||r.p.boss)?.a||def.scenes.flatMap(s=>s.objects).find(o=>o.t==='boss')?.a||artFor(def.theme,def.style).boss;
const wrap=(def,layers,o={})=>{const [a,b]=COLORS[def.theme]||COLORS.arcade;return {bg:artFor(def.theme,def.style).bg,color:a,color2:b,fx:'none',...o,layers:layers.filter(Boolean)};};
export const PRESETS=[
 ['hero','Big hero',(d,A,n)=>wrap(d,[{k:'shape',kind:'circle',x:360,y:140,w:230,h:230,r:0,c:lookFor(d.theme,d.style).accent,al:.35},art(A,heroOf(d),362,146,200),title(d,n,138,100,232,{r:-4,h:130}),art(A,foesOf(d)[0],70,222,64),art(A,foesOf(d)[1]||foesOf(d)[0],150,232,54)],{fx:'vignette'})],
 ['clash','Face-off',(d,A,n)=>wrap(d,[art(A,heroOf(d),96,166,150),art(A,bossOf(d),378,148,212,{fl:true,glow:'#ff5c6c'}),{k:'shape',kind:'burst',x:226,y:168,w:96,h:96,r:8,c:'#ffd23f',al:1},{...title(d,'VS',226,172,80,{max:42}),size:38},title(d,n,240,42,440,{max:54,h:72})],{bg:'',fx:'rays'})],
 ['crowd','Gang’s all here',(d,A,n)=>{const f=foesOf(d),b=bossOf(d);return wrap(d,[art(A,b,240,132,190),...[0,1,2,3].map(i=>art(A,f[i%f.length],[60,142,338,420][i],214,78,{fl:i>1})),art(A,heroOf(d),240,206,104),{k:'shape',kind:'ribbon',x:240,y:40,w:430,h:56,r:0,c:'#1b1330',al:.82},title(d,n,240,41,390,{max:40,h:50})],{fx:'vignette'});}],
 ['shot','In the action',(d,A,n,s)=>wrap(d,[s,{k:'shape',kind:'ribbon',x:240,y:232,w:450,h:58,r:-2,c:'#1b1330',al:.9},title(d,n,240,233,400,{r:-2,max:42,h:52})],{fx:'none'})],
 ['badge','Collector',(d,A,n)=>{const it=d.scenes.flatMap(s=>s.objects).find(o=>['treasure','coin','clicker','gen','target'].includes(o.t))?.a||styled({pixel:'px-gem',cartoon:'ct-gem-blue',neon:'nx-gem'})[d.style];return wrap(d,[art(A,it,240,164,158,{glow:'#ffffff'}),art(A,it,80,190,66,{r:-18}),art(A,it,400,190,66,{r:18}),title(d,n,240,46,440,{max:56,h:80})],{bg:'',fx:'rays'});}],
 ['words','Just words',(d,A,n)=>wrap(d,[title(d,n,240,126,430,{max:96,h:200}),art(A,heroOf(d),410,212,92)],{bg:'',fx:'dots'})]
];
/** Keep a captured moment small: zoom in on the middle until it has few enough pieces. */
export function cropShot(s,cx=s.vw/2,cy=s.vh/2){
 let w=s.vw,h=s.vh,x=0,y=0,list=s.s;if(w/h>16/9.2)w=h*16/9;else h=w*9/16;for(let i=0;i<14;i++){x=Math.max(0,Math.min(s.vw-w,cx-w/2));y=Math.max(0,Math.min(s.vh-h,cy-h/2));list=s.s.filter(q=>q[3]+q[5]/2>x&&q[3]-q[5]/2<x+w&&q[4]+q[6]/2>y&&q[4]-q[6]/2<y+h);if(list.length<=THUMB.shots)break;w*=.9;h*=.9;}
 return {k:'shot',x:THUMB.w/2,y:THUMB.h/2,w:THUMB.w,h:THUMB.h,r:0,bg:s.bg,c:s.c||'#10162e',vw:Math.round(w),vh:Math.round(h),s:list.slice(0,THUMB.shots).map(q=>[q[0],q[1],q[2],Math.round(q[3]-x),Math.round(q[4]-y),...q.slice(5)])};
}
/** A picture of a level without having to play it. */
export function levelShot(def,scene,assets){
 const [c,r]=sceneSize(def,scene).map(v=>v*TILE),w=Math.min(c,560),h=Math.min(r,w*9/16),f=scene.objects.find(o=>o.t==='player')||scene.objects.find(o=>['base','gen','clicker'].includes(o.t)),x=Math.max(0,Math.min(c-w,(f?.x||c/2)-w*.35)),y=Math.max(0,Math.min(r-h,(f?.y||r/2)-h*.6)),cv=document.createElement('canvas');cv.width=8;cv.height=8;
 assets.record=[];const l=[];assets.record.push=q=>{if(l.length<900)l.push(q);return 0;};try{paintScene(cv.getContext('2d'),def,scene,assets,{hidden:false,view:{x,y,w,h}});}finally{assets.record=null;}
 const L=scene.kind==='segment'?def.scenes.find(s=>s.kind==='level'):scene;return cropShot({bg:L.p.bg,c:'#10162e',vw:w,vh:h,s:l.map(q=>[q[0],q[1],q[2],Math.round(q[3]-x),Math.round(q[4]-y),Math.round(q[5]*10)/10,Math.round(q[6]*10)/10,Math.round((q[7]||0)*100)/100,q[8]?1:0,q[9]||''])},f?f.x-x:w/2,f?f.y-y:h/2);
}
export function autoThumb(def,name,assets,preset){const p=PRESETS.find(q=>q[0]===(preset||{platformer:'hero',runner:'hero',bullet:'clash',tower:'crowd',tycoon:'badge',puzzle:'hero'}[def.template]));return p[2](def,assets,name,preset==='shot'?levelShot(def,def.scenes.find(s=>s.id===def.start),assets):null);}
export {COLORS};
