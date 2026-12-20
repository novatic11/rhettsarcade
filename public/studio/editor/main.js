// Arcade Studio's editor: the frame around the canvas, what is open, what is selected and every shared action.
import {h,icon,btn,pic,fill,add,toast,dialog,confirm,ask,menu,setArt,ago,get,post,local,recoveryKey} from './bits.js';
import {Store} from './store.js';
import {World,paintScene,sceneSize,measure,bounds} from './world.js';
import {pickAsset,pickSound,pickMusic} from './assets.js';
import {AssetStore} from '../engine/draw.js';
import {StudioAudio} from '../engine/audio.js';
import {loadFonts,fontsIn} from '../engine/fonts.js';
import {cleanGame,checkGame,usedAssets} from '../engine/validate.js';
import {TEMPLATES,TYPES,LIMITS,ITEM_KINDS,STATS,TILE,newId} from '../engine/kit.js';
import {createGame} from '../engine/templates.js';
import {getManifest} from '../embed.js';
import {drawers,views,MODES} from './panels.js';
import {inspector} from './inspect.js';
import {Playtest} from './play.js';
import {openPublish} from './publish.js';
import {Tutor,openTutorials} from './tutorials.js';

const STAT_FOR={bosshp:'prbt',bossmax:'prbt',health:'prbt',maxhealth:'prbt',lives:'pb',wave:'bt',waves:'bt',distance:'r',bestdistance:'r',speed:'r',mult:'rb',moves:'z',movesleft:'z',bombs:'b',power:'b',income:'y',prestige:'y',cleared:'z',items:'pz',enemies:'prbt',kills:'prbt',timeleft:'prbtz',level:'prbtz',levels:'prbtz',coins:'prbtyz'};
export class Editor{
 constructor(project,manifest,root){
  this.root=root;this.store=new Store(project);this.project=project;this.assets=new AssetStore(manifest);setArt(this.assets);const bump=this.assets.onload;this.assets.onload=k=>{bump?.(k);this.world?.redraw();this.bench?.stage?.redraw();this.paintLevelsSoon();};
  this.audio=new StudioAudio();this.audio.configure({music:.5,sfx:.8});this.mode=this.startMode;this.tabs={};this.view='stage';this.sceneId=this.def.start;this.clip=[];this.shots=[];this.pics=new Map();this.build();this.listen();
 }
 get def(){return this.store.def;}
 get scene(){return this.def.scenes.find(s=>s.id===this.sceneId)||this.def.scenes.find(s=>s.kind==='level');}
 get levels(){return this.def.scenes.filter(s=>s.kind==='level');}
 get T(){return TEMPLATES[this.def.template];}

 // ---------- Pieces another kind of editor can swap out (see sandbox/editor.js) ----------
 get startMode(){return 'objects';}
 get placeWord(){return 'level';}
 modes(){return MODES;}
 makeWorld(c){return new World(c,this);}
 makeTest(o){return new Playtest(this,o);}
 drawerEl(){return drawers[this.mode](this);}
 viewFor(v){return views[v];}
 inspectorFor(){return inspector(this);}
 keepsTool(mode){return mode==='world';}
 pickNames(types){return types.map(t=>TYPES[t].name.toLowerCase()).join(' or ');}

 // ---------- Names ----------
 nameOf(o){if(!o)return '?';if(o.n)return o.n;const T=TYPES[o.t];if(o.t==='npc')return o.p.who||T.name;if(o.t==='boss')return o.p.title||T.name;if(o.t==='label')return '"'+o.p.s.slice(0,16)+'"';const a=this.assets.get(o.a);return ['decor','enemy','gen','treasure','clicker','piece','slot'].includes(o.t)&&a?a.n:T.name;}
 itemName(i){return i.n||(i.k==='counter'||i.k==='bar'||i.k==='hearts'?this.statName(i.bind)+(i.k==='bar'?' bar':i.k==='hearts'?' hearts':''):i.k==='text'||i.k==='button'?(i.s||({pause:'Pause button'}[i.act])||ITEM_KINDS[i.k].name):ITEM_KINDS[i.k].name).slice(0,30);}
 statName(id){if(id==='coins')return this.moneyName();if(String(id).startsWith('v:'))return this.def.vars.find(v=>'v:'+v.id===id)?.name||'Missing counter';return STATS.find(s=>s[0]===id)?.[1]||'?';}
 moneyName(){return this.def.settings.money?.name||'Coins';}
 statFits(id){const f=STAT_FOR[id];return !f||f.includes(this.T.key);}

 // ---------- Layout ----------
 build(){
  const r=this.root;this.el={};const E=this.el;
  E.name=h('button.ed-name',{title:'Rename this project',onclick:()=>this.rename()},h('span',this.store.name),icon('design',14));
  E.status=h('button.ed-status',{onclick:()=>this.statusMenu()});
  E.undo=btn('ed-tool','undo','',()=>this.undo(),{label:'Undo (Ctrl+Z)'});E.redo=btn('ed-tool','redo','',()=>this.redo(),{label:'Redo (Ctrl+Y)'});
  E.checks=h('button.ed-checks',{onclick:()=>this.showChecks()});
  E.top=h('header.ed-top',h('a.ed-home',{href:'/?view=create',title:'Back to Create',onclick:e=>{e.preventDefault();this.leave();}},icon('back',20),h('img',{src:'/studio/mark.svg',alt:'Arcade Studio',width:34,height:34})),h('div.ed-id',E.name,E.status),h('div.ed-hist',E.undo,E.redo),h('div.ed-gap'),E.checks,btn('ed-tool','book','',()=>openTutorials(this),{label:'Tutorials'}),btn('ed-tool','keyboard','',()=>this.shortcuts(),{label:'Shortcuts'}),btn('ed-tool','full','',()=>this.fullscreen(),{label:'Full screen'}),h('button.ed-play',{data:{tut:'play'},title:'Playtest (P)',onclick:()=>this.play()},icon('play',20),h('span','Playtest')),h('button.ed-publish',{data:{tut:'publish'},onclick:()=>openPublish(this)},icon('rocket',19),h('span','Publish')));
  E.rail=h('nav.ed-rail',{'aria-label':'Editor sections'},this.modes().map(([id,name,ico])=>h('button',{data:{mode:id,tut:'mode-'+id},onclick:()=>this.setMode(id,this.mode===id&&this.view==='stage'&&!E.body.classList.contains('drawer-shut'))},h('i',icon(ico,25)),h('span',name))));
  E.drawer=h('aside.ed-drawer',{'aria-label':'Options'});E.inspect=h('aside.ed-inspect',{'aria-label':'Selected thing',hidden:true});
  E.canvas=h('canvas.ed-canvas',{tabIndex:0,'aria-label':'Level canvas'});E.tools=h('div.ed-tools',{role:'toolbar','aria-label':'Canvas tools'});E.zoom=h('div.ed-zoom');E.hint=h('div.ed-hint',{hidden:true});
  E.stage=h('div.ed-stage',E.canvas,E.tools,E.zoom,E.hint);E.bench=h('div.ed-bench',{hidden:true});E.strip=h('section.ed-strip',{'aria-label':'Levels'});
  E.body=h('div.ed-body',E.rail,E.drawer,h('main.ed-mid',E.stage,E.bench,E.strip),E.inspect);r.replaceChildren(E.top,E.body);
  this.world=this.makeWorld(E.canvas);this.world.zoomed=()=>this.paintZoom();this.world.load(true);
  this.paintTools();this.paintZoom();this.setMode(this.startMode,this.narrow());E.canvas.addEventListener('pointerdown',()=>{if(this.narrow())E.body.classList.add('drawer-shut');});this.paintStrip();this.paintStatus();this.paintHistory();this.checkSoon();
  E.canvas.addEventListener('dragover',e=>{if(!this.dragging)return;e.preventDefault();e.dataTransfer.dropEffect='copy';this.world.mouse=this.world.at(e);if(!this.world.stamp)this.world.stamp={...this.dragging};this.world.redraw();});
  E.canvas.addEventListener('dragleave',()=>{if(this.dragging){this.world.stamp=null;this.world.redraw();}});
  E.canvas.addEventListener('drop',e=>{if(!this.dragging)return;e.preventDefault();this.world.stamp=null;this.place(this.dragging,...this.world.at(e));this.dragging=null;E.canvas.focus();});
 }
 listen(){
  const s=this.store;s.addEventListener('change',()=>{this.paintHistory();this.checkSoon();this.paintLevelsSoon();this.tutor?.poll();});
  s.addEventListener('replace',()=>{if(!this.def.scenes.some(x=>x.id===this.sceneId))this.sceneId=this.def.start;this.assets.ensure(usedAssets(this.def));loadFonts(fontsIn(this.def));this.world.load(false);this.refresh();this.paintStrip();});
  s.addEventListener('status',()=>this.paintStatus());s.addEventListener('conflict',e=>this.conflict(e.detail.rev));
  s.addEventListener('signed-out',()=>toast('You have been signed out. Your work is safe in this browser. Sign in again in another tab, then press Save.','bad',9000));
  addEventListener('keydown',e=>this.keys(e));addEventListener('keyup',e=>{if(e.code==='Space'){this.world.space=false;this.world.cursor();}});
  addEventListener('beforeunload',e=>{this.flush();s.keepCopy();if(s.unsaved){e.preventDefault();e.returnValue='';}});
  addEventListener('online',()=>{if(s.unsaved&&s.status!=='conflict'){s.fails=0;s.save();}});document.addEventListener('visibilitychange',()=>{if(document.hidden){this.flush();s.keepCopy();if(s.unsaved&&s.status!=='conflict')s.save();}});
 }
 refresh(){this.paintDrawer();this.paintBench();this.paintInspect();}
 /** On small screens the side panel covers the level, so it gets out of the way by itself. */
 narrow(){return matchMedia('(max-width:820px)').matches;}
 setMode(id,shut=false){this.mode=id;this.el.body.classList.toggle('drawer-shut',shut);for(const b of this.el.rail.children)b.setAttribute('aria-current',String(b.dataset.mode===id));this.el.drawer.dataset.mode=id;if(this.world&&!this.keepsTool(id)&&this.world.brush()&&!this.world.stamp)this.setTool('select');if(this.view!=='stage')this.open('stage');this.paintDrawer();this.tutor?.poll();}
 paintDrawer(){const d=this.el.drawer,top=d.querySelector('.dr-scroll')?.scrollTop||0,was=d.dataset.was;fill(d,this.drawerEl());d.dataset.was=this.mode;const s=d.querySelector('.dr-scroll');if(s&&was===this.mode)s.scrollTop=top;}
 /** Swap the middle between the level canvas and a bigger workspace such as rules or menus. */
 open(view,arg){this.flush();this.bench?.close?.();this.bench=null;this.view=view;const stage=view==='stage';this.el.stage.hidden=!stage;this.el.strip.hidden=!stage&&view!=='waves';this.el.bench.hidden=stage;this.world.paused=!stage;this.el.body.classList.toggle('benched',!stage);if(!stage)this.world.select([]);this.arg=arg;this.paintBench();this.paintInspect();if(stage)this.world.fit();for(const b of this.el.drawer.querySelectorAll('[data-view]'))b.setAttribute('aria-current',String(b.dataset.view===view));this.tutor?.poll();}
 paintBench(){if(this.view==='stage')return;const keep=this.el.bench.querySelector('.bn-scroll')?.scrollTop||0;const old=this.bench;this.bench?.close?.();this.bench=null;const r=this.viewFor(this.view)(this,this.arg,old);this.bench=r.api||null;fill(this.el.bench,r.el||r);const s=this.el.bench.querySelector('.bn-scroll');if(s)s.scrollTop=keep;this.bench?.ready?.();}
 paintInspect(){const i=this.el.inspect,c=this.view==='stage'?this.inspectorFor():null;const top=i.scrollTop,same=i.dataset.for===(c?.key||'');i.hidden=!c;i.dataset.for=c?.key||'';if(c){fill(i,c.el);i.scrollTop=same?top:0;}else i.replaceChildren();}
 picked(){if(this.view==='stage')this.paintInspect();this.tutor?.poll();}
 live(){this.liveInspect?.();}
 paintStatus(){const s=this.store,t={saved:['check','Saved'],dirty:['clock','Unsaved changes'],saving:['clock','Saving…'],failed:['warn','Not saved'],conflict:['warn','Changed elsewhere']}[s.status];fill(this.el.status,icon(t[0],15),h('span',t[1]));this.el.status.dataset.s=s.status;this.el.status.title=s.status==='saved'?'Last saved '+ago(s.savedAt):s.status==='failed'?(s.message||'')+' Your work is kept safe in this browser. Trying again soon.':'';this.tutor?.poll();}
 statusMenu(){const s=this.store;menu(this.el.status,[['check','Save now',()=>this.save()],['clock','Earlier copies',()=>{this.setMode('settings');this.open('history');}]]);void s;}
 paintHistory(){const s=this.store;this.el.undo.disabled=!s.past.length;this.el.redo.disabled=!s.future.length;this.el.undo.title='Undo'+(s.past.length?': '+s.past.at(-1).label:'')+' (Ctrl+Z)';this.el.redo.title='Redo'+(s.future.length?': '+s.future.at(-1).label:'')+' (Ctrl+Y)';}

 // ---------- Canvas tools ----------
 setTool(t){const w=this.world;w.tool=t;if(t!=='select')w.setStampQuiet?.();if(w.brush()){w.sel.clear();w.picked();if(!w.tile&&t!=='erase')w.tile=this.scene.tiles.pal[0]||this.assets.m.assets.find(a=>a.k==='terrain'&&a.s===this.def.style)?.id;}this.paintTools();w.cursor();w.redraw();if(this.mode==='world')this.paintDrawer();}
 paintTools(){const w=this.world,t=w.tool,tiles=!(this.def.template==='puzzle'&&this.scene.p.mode!=='grid'),T=(id,ico,label)=>h('button',{'aria-pressed':String(t===id),title:label,'aria-label':label,data:{tut:'tool-'+id},onclick:()=>this.setTool(id)},icon(ico,20));
  fill(this.el.tools,T('select','cursor','Select and move (V)'),T('pan','hand','Move around (hold Space)'),tiles&&[h('span.sep'),T('paint','brush','Paint ground (B)'),T('box','box','Fill an area (R)'),T('erase','erase','Erase ground (E)')],h('span.sep'),h('button',{'aria-pressed':String(w.snap),title:'Snap to the grid (G)','aria-label':'Snap to the grid',onclick:()=>this.setSnap(!w.snap)},icon('grid',20)));}
 setSnap(v){this.world.snap=v;this.world.grid=v;this.paintTools();this.world.redraw();toast(v?'Things snap to the grid. Hold Ctrl while dragging to ignore it.':'Snapping is off. Place things anywhere.');}
 paintZoom(){const w=this.world;if(!w)return;if(!this.el.zoom.children.length)fill(this.el.zoom,btn('zm','minus','',()=>w.zoomAt(1/1.25),{label:'Zoom out (-)',size:16}),h('button.zm-n',{title:'See the whole level (0)',onclick:()=>w.fitAll()}),btn('zm','plus','',()=>w.zoomAt(1.25),{label:'Zoom in (+)',size:16}));this.el.zoom.children[1].textContent=Math.round(w.cam.z*100)+'%';}
 hint(text,cancel){const e=this.el.hint;e.hidden=!text;if(text)fill(e,icon('target',18),h('span',text),cancel&&h('button.st-btn.soft',{onclick:cancel},'Cancel'));}
 stampChanged(){const s=this.world.stamp;if(s&&this.narrow())this.el.body.classList.add('drawer-shut');this.hint(s&&!this.dragging?'Click in the level to place it. Hold Shift to place several.':'',()=>this.world.setStamp(null));this.paintDrawerMarks?.();}
 /** Ask the creator to click something in the level. */
 pickObject(types){if(this.view!=='stage'){const v=this.view,a=this.arg;this.open('stage');return this.pickObject(types).then(x=>{this.open(v,a);return x;});}
  return new Promise(ok=>{const end=v=>{this.waitPick=null;this.hint('');ok(v);};this.waitPick=o=>{if(!o)return;if(types&&!types.includes(o.t)){toast('Pick '+this.pickNames(types)+' this time.','bad');return;}end(o.t==='player'&&!types?'player':o.id);};this.hint('Click something in the '+this.placeWord+'.',()=>end(null));this.cancelPick=()=>end(null);});}
 pickAsset(o){return pickAsset(this,o);}pickSound(v,n){return pickSound(this,v,n);}pickMusic(v,n){return pickMusic(this,v,n);}
 preview(id){this.audio.unlock();if(!id||this.playing===id){this.playing=null;this.audio.stopMusic();return;}this.playing=id;this.audio.music(id);}

 // ---------- Changing the game ----------
 /** Record a change. Quick repeats (dragging a slider, typing) are folded into one undo step. */
 touch(label,key=''){this.pending={label,key};clearTimeout(this.touchTimer);this.touchTimer=setTimeout(()=>this.flush(),key?160:0);this.world.redraw();this.bench?.stage?.redraw();}
 flush(){clearTimeout(this.touchTimer);const p=this.pending;this.pending=null;if(p)this.store.commit(p.label,p.key);}
 edit(label,fn,key=''){this.flush();fn(this.def);this.store.commit(label,key);this.world.redraw();}
 undo(){this.flush();if(this.bench?.undo)return this.bench.undo(-1);const l=this.store.undo();if(l)toast('Undid: '+l);}
 redo(){this.flush();if(this.bench?.undo)return this.bench.undo(1);const l=this.store.redo();if(l)toast('Redid: '+l);}
 async save(){this.flush();const ok=await this.store.save({manual:true});if(ok)toast('Saved','good');else if(this.store.status==='failed')toast('Could not save: '+this.store.message+' Your work is safe in this browser.','bad',6000);this.tutor?.did('save');return ok;}
 place(s,x,y){const o=this.world.make(s.t,s.a,0,0,s.p);if(s.w)Object.assign(o,{w:s.w,h:s.h});const r=this.world.addObject(o,x,y);if(r)this.audio.play('place');return r;}
 async addFromLibrary(){const id=await this.pickAsset({browse:true,title:'Art library'});if(!id)return;const a=this.assets.get(id);if(a.c==='background'){this.edit('Change background',()=>{this.scene.p.bg=id;});toast('Background changed.','good');this.refresh();return;}if(a.c==='terrain'||a.c==='floor'){this.world.tile=id;this.setMode('world');this.setTool('paint');toast('Paint with it in the level.');return;}
  const key=this.T.key,ok=t=>TYPES[t].t.includes(key),want={enemy:key==='t'||key==='y'?'decor':key==='z'?'guard':'enemy',boss:'boss',item:'coin',power:'power',trap:'hazard',obstacle:key==='r'?'hurdle':'block'}[a.c];this.world.setStamp({t:want&&ok(want)?want:'decor',a:id});if(this.view!=='stage')this.open('stage');}
 copyObjects(ids,dx=16,dy=16,list=this.scene.objects){const map=new Map(),out=[];for(const o of list.filter(q=>ids.includes(q.id))){if(TYPES[o.t].one&&this.scene.objects.some(q=>q.t===o.t))continue;if(this.scene.objects.length+out.length>=LIMITS.objects){toast('This level is full.','bad');break;}const c=structuredClone(o);c.id=newId('o');map.set(o.id,c.id);c.x+=dx;c.y+=dy;if(c.t==='path')c.p.pts=c.p.pts.map(([x,y])=>[x+dx,y+dy]);out.push(c);}for(const c of out)for(const k of ['link','src'])if(map.has(c.p[k]))c.p[k]=map.get(c.p[k]);this.scene.objects.push(...out);return out.map(o=>o.id);}
 duplicate(){const ids=[...this.world.sel];if(!ids.length)return;const n=this.copyObjects(ids,32,0);if(!n.length){toast('There can only be one of those in a level.');return;}this.store.commit('Copy');this.world.select(n);}
 copy(){const c=this.world.chosen();if(!c.length)return;this.clip=structuredClone(c);toast(c.length===1?'Copied. Press Ctrl+V to paste.':c.length+' things copied. Press Ctrl+V to paste.');}
 paste(at){if(!this.clip.length)return;const b=bounds(this.clip.filter(o=>o.t!=='path').concat(this.clip.every(o=>o.t==='path')?[{x:0,y:0,w:1,h:1}]:[])),[x,y]=at||this.world.mouse||this.world.middle(),g=v=>this.world.snap?Math.round(v/16)*16:Math.round(v);const n=this.copyObjects(this.clip.map(o=>o.id),g(x-b.x),g(y-b.y),this.clip);if(!n.length)return;this.store.commit('Paste');this.world.select(n);}
 remove(){const w=this.world,c=w.chosen().filter(o=>!o.lock);if(!c.length){if(w.sel.size)toast('That is locked. Unlock it first.');return;}const ids=new Set(c.map(o=>o.id));this.edit(c.length===1?'Delete '+this.nameOf(c[0]).toLowerCase():'Delete '+c.length+' things',()=>{this.scene.objects=this.scene.objects.filter(o=>!ids.has(o.id));});w.select([]);this.tutor?.did('delete');}
 arrange(dir){const ids=this.world.sel,l=this.scene.objects,pick=l.filter(o=>ids.has(o.id)),rest=l.filter(o=>!ids.has(o.id));if(!pick.length)return;this.edit(dir>0?'Bring to front':'Send to back',()=>{this.scene.objects=dir>0?[...rest,...pick]:[...pick,...rest];});}
 flag(k){const c=this.world.chosen(),on=!c.every(o=>o[k]);this.edit({fl:'Flip',lock:on?'Lock':'Unlock',hide:on?'Hide':'Show'}[k],()=>{for(const o of c)if(on)o[k]=true;else delete o[k];});this.paintInspect();}
 align(k){const c=this.world.chosen().filter(o=>o.t!=='path'&&!o.lock),b=bounds(c);this.edit('Line up',()=>{if(k==='dx'||k==='dy'){const a=k[1],s=a==='x'?'w':'h',l=[...c].sort((p,q)=>p[a]-q[a]),first=l[0][a],last=l.at(-1)[a];l.forEach((o,i)=>{o[a]=first+(last-first)*i/(l.length-1);});void s;}else for(const o of c){if(k==='l')o.x=b.x-b.w/2+o.w/2;if(k==='c')o.x=b.x;if(k==='r')o.x=b.x+b.w/2-o.w/2;if(k==='t')o.y=b.y-b.h/2+o.h/2;if(k==='m')o.y=b.y;if(k==='b')o.y=b.y+b.h/2-o.h/2;}});this.paintInspect();}

 // ---------- Levels ----------
 go(id){if(id===this.sceneId&&this.view==='stage')return;this.flush();this.cancelPick&&this.waitPick&&this.cancelPick();this.sceneId=id;this.world.sel.clear();this.world.load(true);this.paintTools();this.paintStrip();if(this.view==='waves')this.paintBench();else if(this.view!=='stage')this.open('stage');this.paintDrawer();this.paintInspect();}
 levelPic(s,w=132,hh=74){const c=h('canvas.lv-pic',{width:w*1.5,height:hh*1.5});const draw=()=>{const ctx=c.getContext('2d'),[a,b]=sceneSize(this.def,s).map(v=>v*TILE),k=Math.max(c.width/a,c.height/b),side=!['tower','tycoon','puzzle','bullet'].includes(this.def.template),z=side?c.height/Math.min(b,15*TILE):Math.min(c.width/a,c.height/b);void k;ctx.setTransform(1,0,0,1,0,0);ctx.fillStyle='#161029';ctx.fillRect(0,0,c.width,c.height);const x=side?0:(c.width-a*z)/2,y=side?c.height-b*z:(c.height-b*z)/2;ctx.setTransform(z,0,0,z,x,y);const pad=side?0:400;paintScene(ctx,this.def,s,this.assets,{view:{x:-pad,y:-pad-(side?0:0),w:c.width/z+pad*2,h:b+pad*2}});};try{draw();}catch(e){console.warn(e);}c.repaint=draw;return c;}
 paintLevelsSoon(){if(this.stripTimer)return;this.stripTimer=setTimeout(()=>{this.stripTimer=0;const c=this.el.strip.querySelector('[aria-current=true] canvas');c?.repaint();if(this.assets.busy!==0)for(const x of this.el.strip.querySelectorAll('canvas'))if(x!==c)x.repaint?.();},600);}
 paintStrip(){const runner=this.def.template==='runner',card=(s,i)=>h('div.lv',{'aria-current':String(s===this.scene),draggable:true,data:{id:s.id},ondragstart:e=>{this.movingLevel=s.id;e.dataTransfer.effectAllowed='move';},ondragover:e=>{if(this.movingLevel&&this.movingLevel!==s.id){e.preventDefault();}},ondrop:e=>{e.preventDefault();this.moveLevel(this.movingLevel,s.id);this.movingLevel=null;},ondragend:()=>{this.movingLevel=null;}},h('button.lv-open',{onclick:()=>this.go(s.id),ondblclick:()=>this.renameLevel(s)},this.levelPic(s),h('span',h('b',s.kind==='level'?i+1:'·'),s.name),s.id===this.def.start&&!runner&&h('em','Start')),btn('lv-more','dots','',e=>this.levelMenu(e.currentTarget,s),{label:'Options for '+s.name,size:18}));
  const group=(kind,title,word)=>{const l=this.def.scenes.filter(s=>s.kind===kind);return h('div.lv-group',h('div.lv-title',h('b',title),h('button',{onclick:()=>{this.setMode('world');this.open('levels');}},icon('map',16),'Overview')),h('div.lv-row',l.map(card),h('button.lv-add',{data:{tut:'add-level'},onclick:()=>this.newLevel(kind)},icon('plus',22),h('span','New '+word))));};
  const keep=[...this.el.strip.querySelectorAll('.lv-row')].map(e=>e.scrollLeft);fill(this.el.strip,group('level',runner?'Environments':'Levels',runner?'environment':'level'),runner&&group('segment','Obstacle pieces','piece'));this.el.strip.querySelectorAll('.lv-row').forEach((e,i)=>{e.scrollLeft=keep[i]||0;});}
 levelMenu(at,s){const l=this.def.scenes.filter(q=>q.kind===s.kind),i=l.indexOf(s);menu(at,[['design','Rename',()=>this.renameLevel(s)],['settings','Level settings',()=>{this.go(s.id);this.tabs.world='level';this.setMode('world');}],['copy','Make a copy',()=>this.copyLevel(s)],s.kind==='level'&&s.id!==this.def.start&&this.def.template!=='runner'&&['flag','Start here',()=>{this.edit('Set starting level',d=>{d.start=s.id;});this.paintStrip();this.paintBench();}],['play','Playtest this one',()=>{this.go(s.id);this.play(s.id);}],i>0&&['back','Move earlier',()=>this.moveLevel(s.id,l[i-1].id)],i<l.length-1&&['next','Move later',()=>this.moveLevel(s.id,l[i+1].id)],['trash','Delete',()=>this.deleteLevel(s),'bad']]);}
 async renameLevel(s){const n=await ask('Rename',{value:s.name});if(n){this.edit('Rename level',()=>{s.name=n;});this.paintStrip();this.paintBench();}}
 moveLevel(id,to){if(!id||id===to)return;const l=this.def.scenes,a=l.findIndex(s=>s.id===id),b=l.findIndex(s=>s.id===to);if(a<0||b<0||l[a].kind!==l[b].kind)return;this.edit('Move level',()=>{l.splice(b,0,l.splice(a,1)[0]);if(this.def.template==='runner')this.def.start=l.find(s=>s.kind==='level').id;});this.paintStrip();this.paintBench();}
 room(){if(this.def.scenes.length>=LIMITS.scenes){toast('A game can hold '+LIMITS.scenes+' levels.','bad');return false;}return true;}
 addScene(s,after=this.scene){const map=new Map();s=structuredClone(s);s.id=newId(s.kind==='segment'?'p':'s');for(const o of s.objects){const n=newId('o');map.set(o.id,n);o.id=n;}for(const o of s.objects)for(const k of ['link','src'])if(map.has(o.p[k]))o.p[k]=map.get(o.p[k]);const foes=this.def.roster.filter(r=>r.kind!=='tower');for(const w of s.p.waves||[])for(const g of w.groups){if(map.has(g.path))g.path=map.get(g.path);if(!foes.some(r=>r.id===g.who))g.who=foes[0]?.id||'';}const base=s.name.replace(/ \d+$/,'').slice(0,34);let n=2;while(this.def.scenes.some(q=>q.name===s.name))s.name=base+' '+n++;const l=this.def.scenes,i=after&&after.kind===s.kind?l.indexOf(after)+1:l.findLastIndex(q=>q.kind===s.kind)+1||l.length;this.edit('Add level',()=>{l.splice(i,0,s);});this.go(s.id);this.assets.ensure(usedAssets(s));return s;}
 copyLevel(s){if(this.room()){this.addScene({...structuredClone(s)},s);toast('Copied. You are now editing the copy.','good');}}
 async deleteLevel(s){const l=this.def.scenes.filter(q=>q.kind===s.kind);if(s.kind==='level'&&l.length<2){toast('A game needs at least one level.','bad');return;}if(!await confirm('Delete "'+s.name+'"?','You can bring it back with Undo.','Delete'))return;const next=l[l.indexOf(s)+1]||l[l.indexOf(s)-1]||this.levels.find(q=>q!==s);this.edit('Delete level',d=>{d.scenes=d.scenes.filter(q=>q!==s);if(d.start===s.id)d.start=d.scenes.find(q=>q.kind==='level').id;});if(this.sceneId===s.id)this.sceneId=next.id;this.world.load(true);this.paintStrip();this.refresh();}
 /** Pick an empty level or one of the ready-made ones from any layout of this template. */
 newLevel(kind='level'){if(!this.room())return;const d=this.def,size=id=>this.assets.get(id),packs=['blank','example','stroll','climb','duel','lanes','course','arena','rush','plots','twin','clicker','shops','match','drag'],seen=new Set(),list=[];
  for(const layout of packs){let g;try{g=createGame({template:d.template,style:d.style,theme:d.theme,layout,size});}catch{continue;}if(d.template==='runner'&&g.settings.run.view!==d.settings.run.view)continue;for(const s of g.scenes)if(s.kind===kind){const k=JSON.stringify([s.tiles,s.objects.map(o=>[o.t,o.x,o.y]),s.p.mode,s.p.waves?.length]);if(!seen.has(k)){seen.add(k);list.push([layout==='blank'?(kind==='segment'?s.name:'Nearly empty'):s.name,s]);}}}
  const empty=structuredClone(list[0][1]);empty.objects=empty.objects.filter(o=>['player','goal','path','base'].includes(o.t)&&kind==='level');if(kind==='segment')empty.tiles={pal:[],runs:[]};for(const [,s] of list)this.assets.ensure(usedAssets(s));
  dialog({title:kind==='segment'?'New obstacle piece':'New level',wide:'wide',body:close=>h('div.new-levels',[[kind==='segment'?'Empty piece':'Empty level',empty],...list].map(([n,s])=>h('button',{onclick:()=>close(s)},this.levelPic(s,200,112),h('b',n))))}).then(s=>{if(s)this.addScene({...s,name:kind==='segment'?'Piece':(d.template==='runner'?'Environment ':'Level ')+(this.levels.length+1)});});}

 // ---------- Checks ----------
 checkSoon(){clearTimeout(this.checkTimer);this.checkTimer=setTimeout(()=>{let c=[];try{c=checkGame(cleanGame(this.def));}catch(e){c=[{level:'error',text:e.message}];}this.problems=c;const e=c.filter(q=>q.level==='error').length,w=c.filter(q=>q.level==='warn').length,b=this.el.checks;b.dataset.s=e?'bad':w?'warn':'good';fill(b,icon(e||w?'warn':'check',17),h('span',e?e+(e===1?' problem':' problems'):w?w+(w===1?' tip':' tips'):'Ready'));b.title=e?'Fix these before publishing':w?'Things worth a look':'No problems found';},500);}
 showChecks(){const c=this.problems||[];dialog({title:c.length?'Things to check':'All good!',body:close=>c.length?h('div.checks',c.map(q=>h('button',{class:q.level,onclick:()=>{close();this.goTo(q);}},icon(q.level==='error'?'warn':'star',18),h('span',q.text),icon('next',16)))):h('p','Your game has everything it needs. Playtest it, then publish when you are happy.')});}
 goTo(q){if(q.rule){this.setMode('gameplay');this.open('rules',q.rule);}else if(q.hud){this.setMode('design');this.open('ui',{hud:q.hud});}else if(q.scene){this.go(q.scene);if(this.view!=='stage')this.open('stage');const o=q.obj&&this.scene.objects.find(x=>x.id===q.obj);if(o){this.world.select([o.id]);this.world.frame({x:o.x,y:o.y,w:500,h:300},40,1.5);}else if(/wave|enemies\./.test(q.text)&&this.scene.p.waves){this.setMode('gameplay');this.open('waves');}else{this.tabs.world='level';this.setMode('world');}}else if(/tower|money/.test(q.text)){this.setMode('gameplay');if(/Design/.test(q.text))this.open('roster');}else if(/title screen/.test(q.text)){this.setMode('design');this.open('ui');}else if(/obstacle piece/.test(q.text))this.newLevel('segment');}

 // ---------- Project ----------
 async rename(){const n=await ask('Rename project',{value:this.store.name});if(!n||n===this.store.name)return;try{const r=await post('project-rename',{id:this.store.id,name:n});this.store.name=r.name;this.el.name.firstChild.textContent=r.name;document.title=r.name+' · Arcade Studio';}catch(e){toast(e.message,'bad');}}
 async conflict(rev){this.flush();const v=await dialog({title:'This project changed somewhere else',dismiss:false,body:h('p','It was saved from another tab or device while you were working here. Which copy should be kept? The other one stays in Earlier copies.'),actions:[['Use the other copy','theirs','soft'],['Keep mine','mine','go']]});const s=this.store;
  if(v==='mine'){s.rev=rev;s.status='dirty';await s.save({manual:true,label:'Kept from this tab'});}else{try{const p=await get('project',{id:s.id});await local.del(recoveryKey(s.id));s.rev=p.rev;s.def=p.def;s.parts=s.split();s.saved=s.parts;s.past=[];s.future=[];s.setStatus('saved');s.emit('replace',{});s.emit('change',{});}catch(e){toast(e.message,'bad');}}}
 async leave(){this.flush();if(this.store.unsaved){const ok=await this.store.save();if(!ok&&!await confirm('Leave without saving?','The last changes could not be sent. They are kept in this browser, and you can recover them from Create.','Leave'))return;await this.store.keepCopy();this.store.saved=this.store.parts;}location.href='/?view=create';}
 fullscreen(){if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>toast('Full screen is not available here.','bad'));}
 async play(scene){if(this.test)return;if(this.tutor?.t?.tiny)this.tutor.end();this.flush();this.audio.stopMusic();this.playing=null;this.world.paused=true;this.test=this.makeTest({scene:scene||(this.scene.kind==='level'?this.scene.id:'')});try{await this.test.start();}catch(e){console.error(e);toast('The playtest could not start: '+e.message,'bad');this.stopPlay();}this.tutor?.did('play');}
 stopPlay(){const t=this.test;if(!t)return;this.test=null;t.close();this.world.paused=this.view!=='stage';this.world.redraw();this.el.canvas.focus({preventScroll:true});this.tutor?.did('stop');}
 shortcuts(){const K=[['Space + drag','Move around the level'],['Scroll','Zoom'],['0','See the whole level'],['V','Select'],['B / R / E','Paint, fill, erase'],['G','Snapping on or off'],['P','Playtest'],['Ctrl + Z / Y','Undo and redo'],['Ctrl + S','Save'],['Ctrl + C / V','Copy and paste'],['Ctrl + D','Make a copy'],['Ctrl + A','Select everything'],['Delete','Delete'],['Arrow keys','Nudge (Shift for more)'],['[ and ]','Send back, bring forward'],['F','Flip'],['Alt + drag','Drag out a copy'],['Alt + click','Pick the thing underneath'],['Shift + click','Add to the selection'],['Ctrl while dragging','Ignore snapping'],['Escape','Clear the selection']];dialog({title:'Keyboard shortcuts',wide:'mid',body:h('dl.keys',K.map(([k,v])=>h('div',h('dt',k.split(/( \+ | \/ )/).map(x=>/^ [+/] $/.test(x)?x:h('kbd',x))),h('dd',v))))});}
 keys(e){
  if(this.test||document.querySelector('dialog[open]'))return;const t=e.target,typing=t.matches?.('input:not([type=range]):not([type=color]),textarea,select,[contenteditable=true]'),mod=e.ctrlKey||e.metaKey,k=e.key.toLowerCase(),on=f=>{e.preventDefault();f();};
  if(mod&&k==='s')return on(()=>{document.activeElement?.blur?.();this.save();});if(typing)return;if(mod&&k==='z')return on(()=>e.shiftKey?this.redo():this.undo());if(mod&&k==='y')return on(()=>this.redo());
  if(this.view!=='stage'){this.bench?.keys?.(e,on);return;}const w=this.world,sel=w.sel.size;
  if(mod){if(k==='c'&&sel)return on(()=>this.copy());if(k==='x'&&sel)return on(()=>{this.copy();this.remove();});if(k==='v'&&this.clip.length)return on(()=>this.paste());if(k==='d')return on(()=>this.duplicate());if(k==='a')return on(()=>w.select(this.scene.objects.filter(o=>!o.lock&&o.t!=='path').map(o=>o.id)));return;}
  if(e.code==='Space'&&!t.matches?.('button,a,input')){e.preventDefault();w.space=true;w.cursor();return;}
  if(e.key.startsWith('Arrow')&&sel&&!t.matches?.('input,button')){const s=(w.snap?16:1)*(e.shiftKey?4:1);return on(()=>{w.nudge({ArrowLeft:-s,ArrowRight:s}[e.key]||0,{ArrowUp:-s,ArrowDown:s}[e.key]||0);this.live();});}
  switch(e.key){case 'Delete':case 'Backspace':if(sel)on(()=>this.remove());return;case 'Escape':if(this.waitPick)return this.cancelPick();if(w.stamp)return w.setStamp(null);if(w.brush())return this.setTool('select');w.select([]);return;case '+':case '=':return w.zoomAt(1.25);case '-':return w.zoomAt(1/1.25);case '0':return w.fitAll();case '[':return this.arrange(-1);case ']':return this.arrange(1);}
  const f={v:()=>this.setTool('select'),b:()=>{this.setMode('world');this.tabs.world='ground';this.setTool('paint');},r:()=>{this.setMode('world');this.setTool('box');},e:()=>{this.setMode('world');this.setTool('erase');},g:()=>this.setSnap(!w.snap),p:()=>this.play(),f:()=>sel&&this.flag('fl')}[k];if(f&&!e.altKey)f();
 }
}
export {measure};

// ---------- Opening a project ----------
async function boot(){
 const root=document.getElementById('editor'),q=new URLSearchParams(location.search),id=q.get('project')||'',note=(title,text,...more)=>fill(root,h('div.ed-stop',h('img',{src:'/studio/mark.svg',alt:'',width:72,height:72}),h('h1',title),h('p',text),h('div',more,h('a.st-btn',{href:'/?view=create'},'Back to Create'))));
 try{
  const st=await get('status');if(!st.open)return note('Arcade Studio isn’t open yet','It’s still being finished. Check back soon!');if(!st.signedIn)return note('Sign in to keep building','Your projects are tied to your save password. Sign in at the arcade, then come back.');if(!id)return note('No project chosen','Open one of your projects from Create.');
  const [m,p,copy]=await Promise.all([getManifest(),get('project',{id}),local.get(recoveryKey(id))]);const bar=document.querySelector('#ed-bar');if(bar)bar.style.width='45%';
  p.def=cleanGame(p.def);const store=new AssetStore(m);await Promise.race([Promise.all([store.ensure(usedAssets(p.def)),loadFonts([...fontsIn(p.def),'Fredoka'])]),new Promise(r=>setTimeout(r,9000))]);
  const Kind=p.def.template==='sandbox'?(await import('../sandbox/editor.js')).Editor3:Editor,ed=new Kind(p,m,root);window.studio=ed;document.title=p.name+' · Arcade Studio';ed.status=st;
  if(copy?.def&&copy.at>p.updatedAt+1500&&JSON.stringify(cleanGame(copy.def))!==JSON.stringify(p.def)){const v=await dialog({title:'Recover unsaved work?',dismiss:false,body:h('p','This browser has changes from '+ago(copy.at)+' that never reached the arcade.'),actions:[['Throw them away',false,'soft'],['Recover them',true,'go']]});if(v){ed.store.replace(copy.def,'Recover unsaved work');toast('Recovered. Your earlier version is one Undo away.','good',5000);}else await local.del(recoveryKey(id));}else if(copy)await local.del(recoveryKey(id));
  const tut=p.def.template==='sandbox'&&q.get('tutorial')==='basics'?'sandbox':q.get('tutorial');if(tut)ed.tutor=new Tutor(ed,tut);
  else if(!await local.get('seen-welcome')){await local.set('seen-welcome',1);ed.tutor=new Tutor(ed,'hello');}
 }catch(e){console.error(e);note(e.status===404?'That project could not be found':'The editor could not open',e.message||'Try again in a moment.',h('button.st-btn.go',{onclick:()=>location.reload()},'Try again'));}
}
export {add,pic};
if(document.getElementById('editor'))boot();
