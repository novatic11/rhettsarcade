// The Create tab: start a game, get back to one, see how published games are doing.
import {h,icon,btn,fill,toast,dialog,confirm,ask,menu,ago,short,setArt,pic} from './dom.js';
import {get,post,local,recoveries,recoveryKey} from './api.js';
import {AssetStore} from './engine/draw.js';
import {getManifest,neededAssets} from './embed.js';
import {loadFonts} from './engine/fonts.js';
import {LAYOUTS,createGame} from './engine/templates.js';
import {TEMPLATES,TEMPLATE_IDS,STYLES,THEMES,TILE,DEFAULT_SHOT} from './engine/kit.js';
import {artFor} from './engine/themes.js';
import {thumbEl} from './thumb.js';
import {paintScene,sceneSize} from './editor/world.js';
import {autoThumb} from './editor/thumb-make.js';
import {TUTORIALS} from './editor/tutorials.js';
import {STARTERS} from './sandbox/list.js';

let store=null;export const artStore=()=>store||(store=getManifest().then(m=>{const s=new AssetStore(m);setArt(s);return s;}).catch(e=>{store=null;throw e;}));
const edit=(id,tutorial='')=>{location.href='/studio/editor.html?project='+id+(tutorial?'&tutorial='+tutorial:'');};
const SHOW={platformer:['cartoon','nature'],runner:['pixel','city'],bullet:['neon','scifi'],tower:['pixel','fantasy'],tycoon:['cartoon','farm'],puzzle:['cartoon','candy'],sandbox:['lowpoly','sandbox']};
/** Sandbox games are 3D with one look of their own, so they skip the Look step and use ready-made pictures. */
const flat=t=>t!=='sandbox',layoutsOf=t=>flat(t)?LAYOUTS[t]:STARTERS,starterPic=id=>h('img.mk-level',{src:'/studio/sandbox/pics/'+id+'.jpg',alt:'',width:480,height:270,loading:'lazy'});
/** Projects that never had a thumbnail made still get a proper picture. */
const coverOf=(p,A)=>p.thumb?.layers?.length?p.thumb:!flat(p.template)?{color:'#2f6f9a',color2:'#8bdc4a',fx:'rays',layers:[{k:'text',s:p.name,x:240,y:135,w:440,h:200,font:'Fredoka',c:'#ffffff',edge:'#1b1330',size:54}]}:autoThumb({template:p.template,style:p.style,theme:p.theme,settings:{},roster:[],scenes:[]},p.name,A);

/** A small painting of a level from a game definition. */
function levelPic(def,A,w,ratio=.5625){
 const c=h('canvas.mk-level',{width:w*1.5,height:Math.round(w*1.5*ratio)}),x=c.getContext('2d'),s=def.scenes.find(q=>q.id===def.start)||def.scenes[0];
 const draw=()=>{const [cw,ch]=sceneSize(def,s).map(v=>v*TILE),full=!['platformer','runner'].includes(def.template),k=full?Math.max(c.width/cw,c.height/ch):c.height/Math.min(ch,15*TILE),vw=c.width/k,vh=c.height/k,p=s.objects.find(o=>o.t==='player'),vx=full?(cw-vw)/2:Math.max(0,Math.min(cw-vw,(p?.x||0)-vw*.25)),vy=full?(ch-vh)/2:ch-vh;x.setTransform(1,0,0,1,0,0);x.clearRect(0,0,c.width,c.height);x.setTransform(k,0,0,k,-vx*k,-vy*k);paintScene(x,def,s,A,{hidden:false,view:{x:vx,y:vy,w:vw,h:vh}});if(def.template==='bullet')swarm(x,def,A,cw/2,vy,vw,vh);};
 A.ensure([...neededAssets(def),DEFAULT_SHOT[def.style]]).then(draw).catch(()=>{});draw();return c;
}
/** Bullet games have empty levels until the waves arrive, so their previews show a moment of battle. */
function swarm(c,def,A,cx,y,w,h){
 const put=(id,x,yy,size)=>{const a=A.get(id);if(a){const k=size/Math.max(a.w,a.h);A.put(c,id,'idle',0,x,yy,a.w*k,a.h*k);}},foes=def.roster.filter(r=>r.kind==='enemy'),boss=def.roster.find(r=>r.kind==='boss'),shot=artShot(def.style);
 if(boss)put(boss.a,cx,y+h*.25,h*.3);foes.slice(0,4).forEach((f,i)=>put(f.a,cx+(i-1.5)*w*.19+(i>1?w*.06:-w*.06),y+h*(.22+Math.abs(i-1.5)*.05),h*.12));
 for(let i=0;i<22;i++){const q=i/22*Math.PI*2,r=h*(i%2?.28:.36);const py=y+h*.25+Math.sin(q)*r;if(py<y+h*.8&&py>y)put(shot,cx+Math.cos(q)*r,py,h*.035);}
 put(def.settings.hero.a||artFor(def.theme,def.style).hero,cx,y+h*.84,h*.13);
}
const artShot=s=>DEFAULT_SHOT[s];
const make=(A,o)=>createGame({...o,size:id=>A.get(id)});
/** The picture on a card: a painted level, or a photo of a 3D world. */
const cardPic=(A,t,w,ratio)=>{if(!flat(t))return starterPic(STARTERS[0][0]);const [style,theme]=SHOW[t];return levelPic(make(A,{template:t,style,theme,layout:LAYOUTS[t][0][0],name:''}),A,w,ratio);};

// ---------- New game ----------
export async function newGame({template='',tutorial=''}={}){
 const A=await artStore();const o={template:template||'platformer',style:'cartoon',theme:'nature',layout:'',name:''};let step=template?flat(template)?1:2:0,busy=false,last='';if(template)[o.style,o.theme]=SHOW[template];
 const body=h('div.mk'),STEPS=['Kind of game','Look','Starting point','Name'];
 const p=dialog({title:'New game',wide:'maker',cls:'studio',body}),box=p.box;
 const go=async n=>{if(n===1&&!flat(o.template))n=n>step?2:0;step=n;await paint();box.querySelector('.st-dialog-body').scrollTop=0;};
 async function create(){
  if(busy)return;const name=o.name.trim()||'My '+TEMPLATES[o.template].name.toLowerCase()+' game';busy=true;paint();
  try{let def,thumb;if(flat(o.template))def=make(A,{...o,name});else{const [{createSandbox},{cover}]=await Promise.all([import('./sandbox/starters.js'),import('./sandbox/covers.js')]);def=createSandbox(o.layout,name);try{thumb={...cover(def,name),auto:true};}catch(e){console.warn(e);}}
   const r=await post('project-create',{name,def,thumb});p.close();edit(r.id,tutorial);}catch(e){busy=false;toast(e.message,'bad');paint();}}
 const foot=(next,label='Next')=>h('div.mk-foot',step>0?h('button.st-btn.soft',{onclick:()=>go(step-1)},icon('back',18),'Back'):h('span'),next&&h('button.st-btn.go',{disabled:busy,onclick:next},busy?'Making it…':label,icon(step===3?'rocket':'next',18)));
 const preview=()=>{if(!flat(o.template))return starterPic(o.layout||STARTERS[0][0]);const key=[o.template,o.style,o.theme,o.layout].join();const d=make(A,{...o,layout:o.layout||LAYOUTS[o.template][0][0],name:o.name||'My Game'});last=key;return levelPic(d,A,560);};
 async function paint(){
  const rail=h('ol.mk-steps',STEPS.map((s,i)=>(i!==1||flat(o.template))&&h('li',{class:i===step?'now':i<step?'done':''},h('button',{disabled:i>step||busy,onclick:()=>go(i)},h('i',i<step?icon('check',14):flat(o.template)||i<1?i+1:i),s))));
  if(step===0)fill(body,rail,h('h3.mk-q','What do you want to make?'),h('div.mk-kinds',TEMPLATE_IDS.map(t=>{const [style,theme]=SHOW[t];return h('button',{data:{kind:t,tut:'kind-'+t},onclick:()=>{o.template=t;o.style=style;o.theme=theme;o.layout='';go(1);}},cardPic(A,t,300),h('b',TEMPLATES[t].name),h('span',TEMPLATES[t].blurb));})));
  if(step===1){const big=h('div.mk-preview',preview());const re=()=>{fill(big,preview());for(const b of body.querySelectorAll('[data-style]'))b.setAttribute('aria-pressed',String(b.dataset.style===o.style));for(const b of body.querySelectorAll('[data-theme-id]')){b.setAttribute('aria-pressed',String(b.dataset.themeId===o.theme));b.replaceChild(pic(artFor(b.dataset.themeId,o.style).bg,104,58),b.firstChild);}};
   fill(body,rail,h('div.mk-split',big,h('div',h('h3.mk-q','Pick a look'),h('div.mk-styles',STYLES.map(([id,n])=>h('button',{data:{style:id},'aria-pressed':String(o.style===id),onclick:()=>{o.style=id;re();}},pic(artFor(o.theme,id).hero,58,50),n))),h('div.mk-themes',THEMES.map(([id,n])=>h('button',{data:{themeId:id},'aria-pressed':String(o.theme===id),onclick:()=>{o.theme=id;re();}},pic(artFor(id,o.style).bg,104,58),n))),h('p.mk-note','You can change both later, and your levels stay the same.'))),foot(()=>go(2)));}
  if(step===2)fill(body,rail,h('h3.mk-q','Where should it start?'),h('div.mk-layouts',layoutsOf(o.template).map(([id,n,d,best])=>h('button',{'aria-pressed':String(o.layout===id),onclick:()=>{o.layout=id;go(3);}},flat(o.template)?levelPic(make(A,{...o,layout:id,name:''}),A,360):starterPic(id),h('span',h('b',n,best?h('em','Best for learning'):null),h('small',d))))),foot(null));
  if(step===3){const i=h('input.st-input.big',{value:o.name,maxLength:40,placeholder:'My '+TEMPLATES[o.template].name.toLowerCase()+' game','aria-label':'Name',autofocus:true,oninput:e=>{o.name=e.target.value;},onkeydown:e=>{if(e.key==='Enter')create();}});
   fill(body,rail,h('div.mk-split',h('div.mk-preview',preview()),h('div',h('h3.mk-q','What’s it called?'),i,h('p.mk-note','You can rename it any time.'),h('dl.mk-sum',h('div',h('dt','Game'),h('dd',TEMPLATES[o.template].name)),flat(o.template)&&h('div',h('dt','Look'),h('dd',STYLES.find(s=>s[0]===o.style)[1]+', '+THEMES.find(s=>s[0]===o.theme)[1])),h('div',h('dt','Starts with'),h('dd',layoutsOf(o.template).find(l=>l[0]===o.layout)[1])))))
    ,foot(create,'Start building'));i.focus();}
 }
 void last;await paint();
}

// ---------- The page ----------
let sort='recent',find='';
export async function render(root,status){
 const q=new URL(location.href).searchParams;
 if(!status.signedIn||!status.name){fill(root,h('section.cr-top',h('div',h('h1','Make your own games'),h('p',status.signedIn?'Pick a username first, so people know who made your games.':'Sign in with your save password, so your projects are kept safe.'),h('a.st-btn.go.huge',{href:'?view=profile',data:{hubNav:'profile'}},status.signedIn?'Choose a username':'Open your profile'))),shelf(await artStore(),true));return;}
 fill(root,h('p.sx-wait','Opening your workshop…'));
 let A,d,mine,lost,done;try{[A,d,mine,lost,done]=await Promise.all([artStore(),get('projects'),get('mine'),recoveries(),local.get('tutorials')]);}catch(e){fill(root,h('div.sx-empty',icon('warn',40),h('h2','Your projects could not be loaded'),h('p',e.message),h('button.st-btn',{onclick:()=>render(root,status)},'Try again')));return;}
 const again=()=>render(root,status),list=d.projects,newest=list[0];
 const lostHere=lost.filter(l=>{const p=list.find(x=>x.id===l.id);return p?l.at>p.updatedAt+1500:true;});
 const act=async(fn,ok)=>{try{await fn();if(ok)toast(ok,'good');await again();}catch(e){toast(e.message,'bad',5000);}};
 const more=p=>e=>menu(e.currentTarget,[['play','Open',()=>edit(p.id)],['design','Rename',async()=>{const n=await ask('Rename project',{value:p.name});if(n)act(()=>post('project-rename',{id:p.id,name:n}));}],['copy','Make a copy',()=>act(()=>post('project-duplicate',{id:p.id}),'Copy made.')],p.game?.status==='live'&&['eye','See it in Community',()=>go({view:'community',game:p.game.id})],['trash','Delete',async()=>{const n=await ask('Delete “'+p.name+'”?',{note:'Type the project’s name to delete it for good.'+(p.game?' Its published game is taken down too.':''),yes:'Delete it',match:p.name});if(n)act(async()=>{await post('project-delete',{id:p.id,confirm:n});await local.del(recoveryKey(p.id));},'Deleted.');},'bad']]);
 const rows=h('div.cr-list');
 const paint=()=>{const f=find.trim().toLowerCase(),l=list.filter(p=>!f||p.name.toLowerCase().includes(f)||TEMPLATES[p.template].name.toLowerCase().includes(f)).sort(sort==='name'?(a,b)=>a.name.localeCompare(b.name):sort==='kind'?(a,b)=>a.template.localeCompare(b.template)||b.updatedAt-a.updatedAt:(a,b)=>b.updatedAt-a.updatedAt);fill(rows,l.length?l.map(p=>h('article.cr-row',{data:{kind:p.template}},h('a.cr-open',{href:'/studio/editor.html?project='+p.id},thumbEl(coverOf(p,A),A,loadFonts),h('span',h('b',p.name),h('small',TEMPLATES[p.template].name+(p.remixOf?', a remix':'')))),h('span.cr-when','Edited '+ago(p.updatedAt)),h('span.cr-state',{data:{s:p.game?.status||''}},!p.game?'Not published':p.game.status==='live'?(p.game.changed?'Live, with newer changes':'Live'):p.game.status==='removed'?'Taken down by an admin':'Not live'),btn('st-x','dots','',more(p),{label:'More for '+p.name}))):h('p.cr-none',list.length?'No project matches that.':'Nothing here yet. Pick a kind of game below to begin.'));};paint();
 const games=mine.games,total=k=>games.reduce((n,g)=>n+g[k],0);
 fill(root,
  h('section.cr-top',h('div',h('h1','What will you make today?'),h('p','Pick a kind of game, make it yours, and play it straight away.'),h('button.st-btn.go.huge',{data:{tut:'new-game'},onclick:()=>newGame()},icon('plus',22),'New game')),newest&&h('a.cr-continue',{href:'/studio/editor.html?project='+newest.id},thumbEl(coverOf(newest,A),A,loadFonts),h('span',h('small','Carry on with'),h('b',newest.name)),h('i',icon('play',24)))),
  lostHere.length>0&&h('section.cr-lost',icon('help',26),h('div',h('b','Unsaved work was found in this browser'),lostHere.map(l=>{const here=list.some(p=>p.id===l.id);return h('p',h('span',(l.name||'A project')+', from '+ago(l.at)),h('button.link',{onclick:async()=>{if(here)return edit(l.id);const c=await local.get(recoveryKey(l.id));act(async()=>{const r=await post('project-create',{name:(l.name||'Recovered game').slice(0,40),def:c.def});await local.del(recoveryKey(l.id));edit(r.id);});}},'Recover'),h('button.link',{onclick:async()=>{if(await confirm('Throw away this copy?','It can’t be brought back.','Throw it away')){await local.del(recoveryKey(l.id));again();}}},'Throw away'));}))),
  shelf(A),
  h('section',h('div.cr-head',h('h2','My projects'),h('span.cr-count',list.length+' of '+d.limit),h('div.cr-tools',list.length>5&&h('input.st-input',{type:'search',placeholder:'Find a project','aria-label':'Find a project',value:find,oninput:e=>{find=e.target.value;paint();}}),list.length>1&&h('select.st-select',{'aria-label':'Sort',onchange:e=>{sort=e.target.value;paint();}},[['recent','Newest edits first'],['name','By name'],['kind','By kind']].map(([v,n])=>h('option',{value:v,selected:v===sort},n))))),rows),
  h('section',h('div.cr-head',h('h2','My published games')),games.length?h('div.cr-pub',h('dl.cr-totals',[['Plays','plays'],['Likes','likes'],['Favorites','favorites'],['Comments','comments']].map(([n,k])=>h('div',h('dt',n),h('dd',short(total(k)))))),h('div.cr-games',games.map(g=>h('article.cr-game',h('a',{href:'?view=community&game='+g.id,onclick:e=>{if(e.ctrlKey||e.metaKey)return;e.preventDefault();go({view:'community',game:g.id});}},thumbEl(g.thumb,A,loadFonts)),h('div',h('b',g.title),h('small',g.status==='live'?'Version '+g.version+', updated '+ago(g.updatedAt):g.status==='removed'?'Taken down by an admin. '+(g.note||''):'Not live. '+(g.note||'')),h('p',h('span',{title:'Plays'},icon('play',14),short(g.plays)),h('span',{title:'Likes'},icon('like',14),short(g.likes)),h('span',{title:'Dislikes'},icon('dislike',14),short(g.dislikes)),h('span',{title:'Favorites'},icon('heart',14),short(g.favorites)),h('span',{title:'Comments'},icon('chat',14),short(g.comments||0)))),graph(g.days||[]),btn('st-x','dots','',e=>menu(e.currentTarget,[g.project&&['design','Edit the project',()=>edit(g.project)],['share','Copy link',()=>copyLink(g.id)],g.status==='live'&&['hide','Take it down',async()=>{if(await confirm('Take the game down?','Nobody can play it until you put it back. Players keep their saves.','Take it down'))act(()=>post('unpublish',{game:g.id}),'It is no longer live.');}],g.status==='unpublished'&&!g.note&&['rocket','Put it back',()=>act(()=>post('republish',{game:g.id}),'It is live again.')]]),{label:'More for '+g.title}))))):h('p.cr-none','Games you publish show up here with their plays, likes and comments.')),
  h('section',h('div.cr-head',h('h2','Tutorials')),h('div.cr-tuts',['basics',...TEMPLATE_IDS].map(id=>h('button',{data:{kind:id},onclick:()=>tutorial(id,list)},h('i',icon(done?.[id]?'check':'book',22)),h('span',h('b',TUTORIALS[id].name),h('small',TUTORIALS[id].mins+' min'+(done?.[id]?', finished':''))))))),
  h('section.cr-room',h('span','Room used: '+(d.used/1048576).toFixed(1)+' of '+Math.round(d.quota/1048576)+' MB'),h('i',{style:{'--k':Math.min(100,d.used/d.quota*100)+'%'}}))
 );
 const t=q.get('tutorial'),n=q.get('new');if(t||n){const u=new URL(location.href);u.searchParams.delete('tutorial');u.searchParams.delete('new');history.replaceState(history.state,'',u);if(t&&Object.hasOwn(TUTORIALS,t))tutorial(t,list);else newGame({template:TEMPLATE_IDS.includes(n)?n:''});}
}
const tutorial=(id)=>newGame({template:id==='basics'?'':id,tutorial:id});
const shelf=(A,locked)=>h('section.cr-shelf',TEMPLATE_IDS.map(t=>h('button',{data:{kind:t},disabled:locked,onclick:()=>newGame({template:t})},cardPic(A,t,250,.62),h('b',TEMPLATES[t].name),h('small',TEMPLATES[t].tag))));
/** Plays over the last two weeks, one bar a day. */
const graph=days=>{const m=Math.max(1,...days);return h('div.cr-graph',{role:'img','aria-label':'Plays over the last 14 days: '+days.join(', ')},days.map((n,i)=>h('i',{title:(i===days.length-1?'Today':(days.length-1-i)+' days ago')+': '+n+(n===1?' play':' plays'),style:{height:Math.max(4,n/m*100)+'%'}})),h('small','Last 14 days'));};
export const go=o=>{const u=new URL('/',location.origin);for(const k in o)if(o[k])u.searchParams.set(k,o[k]);history.pushState({},'',u);window.arcadeHub.show(o.view);scrollTo(0,0);};
export async function copyLink(id){const t=location.origin+'/?view=community&game='+id;try{await navigator.clipboard.writeText(t);toast('Link copied.','good');}catch{dialog({title:'Copy this link',body:h('input.st-input',{value:t,readOnly:true,autofocus:true})});}}
