import {STYLES,FORMAT,VERSION,TILE,LIMITS,TEMPLATES,TEMPLATE_IDS,TYPES,SETTINGS,ROSTER,SHOP_ITEM,EFFECTS,ITEM_PROPS,SCREEN_PROPS,SOUND_SLOTS,CONTROLS,TOUCH_STYLES,TRIGGER_MAP,CONDITION_MAP,ACTION_MAP,STAT_IDS,FONTS,AURAS,ANIMS,TAGS,THEMES,allowedIn,propOn,levelProps} from './kit.js';
import {ASSET_IDS,ASSET_INDEX} from './asset-index.js';
import {SOUND_IDS,TRACK_IDS} from './sound-data.js';
import {parseFormula,MAX_FORMULA} from './formula.js';
import {cleanSandbox,checkSandbox,cleanShot3} from '../sandbox/clean.js';
// Turns any input into a safe, complete game definition. Only fields described in kit.js survive, every number is
// bounded and every id is checked, so a hand-edited definition can never carry extra data or code into a game.
const ID=/^[A-Za-z0-9_-]{1,24}$/,COLOR={test:v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v)},KEY=/^[A-Za-z0-9]{1,20}$/,THEME_IDS=new Set(THEMES.map(t=>t[0]));
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),arr=v=>Array.isArray(v)?v:[];
export const cleanText=(v,max=60,lines=false)=>typeof v==='string'||typeof v==='number'?String(v).normalize('NFC').replace(lines?/[\u0000-\u0009\u000b-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g:/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g,'').slice(0,max):'';
const cleanNum=(v,def,min,max,step)=>{v=typeof v==='number'?v:typeof v==='string'&&v.trim()!==''?Number(v):NaN;if(!Number.isFinite(v))return def;v=Math.min(max,Math.max(min,v));return Number.isInteger(step)&&Number.isInteger(min)&&step===1&&max-min<1e9&&Math.abs(v)<1e9?Math.round(v):Math.round(v*1000)/1000;};
const cleanId=v=>typeof v==='string'&&ID.test(v)?v:'';
const cleanAsset=v=>typeof v==='string'&&ASSET_IDS.has(v)?v:'';
const cleanRef=v=>typeof v==='string'&&(/^v:[A-Za-z0-9_-]{1,24}$/.test(v)||ID.test(v)||/^[A-Za-z0-9_-]{1,24}\/[A-Za-z0-9_-]{1,24}$/.test(v))?v:'';
const cleanTarget=(v,def)=>typeof v==='string'&&(['player','self','other','any'].includes(v)||/^(id|t):[A-Za-z0-9_-]{1,24}$/.test(v))?v:typeof v==='string'&&/^g:/.test(v)&&cleanText(v.slice(2),24)?'g:'+cleanText(v.slice(2),24):def;
function cleanValue(v,def){if(typeof v==='string'&&v.startsWith('='))return cleanText(v,MAX_FORMULA+1);return cleanNum(v,typeof def==='number'?def:0,-1e15,1e15);}
export function cleanProps(props,raw,depth=0,options){
 const o={};raw=isObj(raw)?raw:{};
 for(const p of props){const v=raw[p.k];switch(p.type){
  case 'num':o[p.k]=cleanNum(v,p.def,p.min,p.max,p.step);break;case 'bool':o[p.k]=typeof v==='boolean'?v:p.def;break;
  case 'sel':{const opts=options?.[p.k]||p.options;o[p.k]=opts.some(q=>q[0]===v)?v:opts.some(q=>q[0]===p.def)?p.def:opts[0][0];break;}
  case 'text':o[p.k]=v===undefined?p.def:cleanText(v,p.max);break;case 'color':o[p.k]=typeof v==='string'&&COLOR.test(v)?v.toLowerCase():p.def;break;
  case 'asset':o[p.k]=v===undefined?p.def:cleanAsset(v);break;case 'sound':o[p.k]=v==='none'||SOUND_IDS.has(v)?v:p.def;break;
  case 'ref':o[p.k]=p.kind==='music'?(TRACK_IDS.has(v)?v:''):v===undefined?p.def:cleanRef(v);break;
  case 'value':o[p.k]=cleanValue(v,p.def);break;case 'target':o[p.k]=cleanTarget(v,p.def);break;
  case 'list':o[p.k]=depth>4?[]:arr(v).slice(0,p.max).map(q=>cleanProps(p.of,q,depth+1));break;
  case 'obj':o[p.k]=depth>4?{}:cleanProps(p.of,v,depth+1);break;}}
 return o;
}
const cleanTiles=(t,cols,rows)=>{const pal=[...new Set(arr(t?.pal).map(cleanAsset).filter(id=>id&&(ASSET_INDEX.terrain.includes(id)||ASSET_INDEX.floor.includes(id))))].slice(0,24),index=arr(t?.pal).map(id=>pal.indexOf(id)),runs=[];let cells=0;
 for(const r of arr(t?.runs).slice(0,LIMITS.runs)){if(!Array.isArray(r)||r.length!==4||!r.every(Number.isInteger))continue;const p=index[r[0]],[,x,y]=r;let n=r[3];if(p===undefined||p<0||x<-4||y<-4||y>rows+4||n<1)continue;n=Math.min(n,cols+4-x);if(n<1||(cells+=n)>LIMITS.cells)continue;runs.push([p,x,y,n]);}return {pal,runs};};
function cleanObject(o,template,ids){
 const T=isObj(o)&&Object.hasOwn(TYPES,o.t)&&TYPES[o.t];if(!T||!T.t.includes(TEMPLATES[template].key))return null;let id=cleanId(o.id);if(!id||ids.has(id)){id='o'+ids.size.toString(36)+'x';while(ids.has(id))id+='x';}ids.add(id);
 const r={id,t:o.t,x:cleanNum(o.x,0,-4000,64000),y:cleanNum(o.y,0,-4000,64000),w:cleanNum(o.w,32,4,8000),h:cleanNum(o.h,32,4,8000)};
 if(T.d)r.a=cleanAsset(o.a)||T.d[0];const rot=cleanNum(o.r,0,-360,360);if(rot)r.r=rot;
 const n=cleanText(o.n,30);if(n)r.n=n;const g=cleanText(o.g,24);if(g)r.g=g;if(typeof o.c==='string'&&COLOR.test(o.c))r.c=o.c.toLowerCase();
 const al=cleanNum(o.al,1,.05,1);if(al!==1)r.al=al;if(AURAS.some(a=>a[0]&&a[0]===o.fx))r.fx=o.fx;if(r.fx&&typeof o.fxc==='string'&&COLOR.test(o.fxc))r.fxc=o.fxc.toLowerCase();
 if(ANIMS.some(a=>a[0]===o.an)||cleanId(o.an)&&/^an/.test(o.an))r.an=o.an;const as=cleanNum(o.as,1,.1,5);if(as!==1)r.as=as;if(o.fl===true)r.fl=true;if(o.hide===true)r.hide=true;if(o.lock===true)r.lock=true;
 r.p=cleanProps(T.props,o.p);
 if(o.t==='path'){const pts=arr(o.p?.pts).filter(q=>Array.isArray(q)&&q.length===2).slice(0,60).map(q=>[cleanNum(q[0],0,-2000,8000),cleanNum(q[1],0,-2000,8000)]);if(pts.length<2)return null;r.p.pts=pts;}
 return r;
}
function cleanRule(r,template,ids){
 if(!isObj(r))return null;const pick=(q,map)=>{const T=isObj(q)&&map.get(q.k);if(!T||!allowedIn(T,template))return null;return {k:q.k,p:cleanProps(T.props,q.p)};};
 const when=pick(r.when,TRIGGER_MAP);if(!when)return null;let id=cleanId(r.id);if(!id||ids.has(id)){id='r'+ids.size+'x';}ids.add(id);
 const nest=q=>{const c=pick(q,CONDITION_MAP);if(c&&q.not===true)c.not=true;return c;};
 return {id,name:cleanText(r.name,40)||'New rule',on:r.on!==false,when,any:r.any===true,if:arr(r.if).slice(0,LIMITS.conditions).map(nest).filter(Boolean),do:arr(r.do).slice(0,LIMITS.actions).map(q=>pick(q,ACTION_MAP)).filter(Boolean),scene:cleanId(r.scene)};
}
const cleanItem=(i,ids)=>{const o=cleanProps(ITEM_PROPS,i);let id=cleanId(i?.id);if(!id||ids.has(id))id='i'+ids.size+'x'+(ids.size*7%97);ids.add(id);return {id,...o};};
/** Returns a new, fully checked definition, or throws an Error with a plain explanation. */
/** Takes away everything that opens a shop, or sells an upgrade, that no longer exists. */
export function tidyShops(g){
 const shops=new Set(g.shops.map(s=>s.id)),sells=new Set(g.shops.flatMap(s=>s.items.map(i=>s.id+'/'+i.id)));
 const keep=i=>i.k!=='button'||!i.to||(i.act==='shop'?shops.has(i.to):i.act!=='buy'||sells.has(i.to));
 g.hud.items=g.hud.items.filter(keep);for(const s of g.screens)s.items=s.items.filter(keep);
 for(const s of g.scenes)for(const o of s.objects)if(o.p.shop&&!shops.has(o.p.shop))o.p.shop='';
 g.rules=g.rules.filter(r=>{const l=r.do.filter(a=>a.k!=='openshop'||!a.p.shop||shops.has(a.p.shop));if(l.length===r.do.length)return true;r.do=l;return l.length>0;});
}
export function cleanGame(raw){
 if(!isObj(raw)||raw.format!==FORMAT)throw Error('This is not an Arcade Studio game.');if(raw.v!==VERSION)throw Error('This game was made with a newer version of Arcade Studio.');
 const template=raw.template;if(!TEMPLATE_IDS.includes(template))throw Error('This game uses an unknown template.');if(template==='sandbox')return cleanSandbox(raw,{cleanProps,cleanText,cleanNum,cleanId,COLOR,FORMAT,VERSION});
 const g={format:FORMAT,v:VERSION,template,style:STYLES.some(s=>s[0]===raw.style)?raw.style:'cartoon',theme:THEME_IDS.has(raw.theme)?raw.theme:'arcade'};
 g.settings={};for(const s of SETTINGS[template])g.settings[s.id]=cleanProps(s.props,raw.settings?.[s.id]);
 const ids=new Set(),sceneIds=new Set();let total=0;
 g.scenes=arr(raw.scenes).slice(0,LIMITS.scenes).filter(isObj).map(s=>{let id=cleanId(s.id);if(!id||sceneIds.has(id))id='s'+sceneIds.size+'x';sceneIds.add(id);const kind=s.kind==='segment'&&template==='runner'?'segment':'level',p=cleanProps(levelProps(template,{kind}),s.p),rows=kind==='segment'?13:p.h||40,cols=p.w||60;const out={id,name:cleanText(s.name,40)||(kind==='segment'?'Piece':'Level'),kind,p,tiles:cleanTiles(s.tiles,cols,rows),objects:[]};
  for(const o of arr(s.objects).slice(0,LIMITS.objects)){if(++total>LIMITS.totalObjects)break;const c=cleanObject(o,template,ids);if(c)out.objects.push(c);}return out;});
 if(!g.scenes.some(s=>s.kind==='level'))throw Error('A game needs at least one level.');
 g.start=sceneIds.has(raw.start)&&g.scenes.find(s=>s.id===raw.start).kind==='level'?raw.start:g.scenes.find(s=>s.kind==='level').id;
 const iids=new Set(),look=isObj(raw.hud?.look)?raw.hud.look:{};
 g.hud={look:{font:FONTS.some(f=>f[0]===look.font)?look.font:'Fredoka',panel:cleanAsset(look.panel),button:cleanAsset(look.button),color:COLOR.test(look.color)?look.color:'#ffffff',accent:COLOR.test(look.accent)?look.accent:'#ffd23f'},items:arr(raw.hud?.items).slice(0,LIMITS.hud).filter(isObj).map(i=>cleanItem(i,iids))};
 const sids=new Set();g.screens=arr(raw.screens).slice(0,LIMITS.screens).filter(isObj).map(s=>{let id=cleanId(s.id);if(!id||sids.has(id))id='m'+sids.size+'x';sids.add(id);return {id,name:cleanText(s.name,40)||'Menu',p:cleanProps(SCREEN_PROPS,s.p),items:arr(s.items).slice(0,LIMITS.items).filter(isObj).map(i=>cleanItem(i,iids))};});
 const vids=new Set(),names=new Set();g.vars=arr(raw.vars).slice(0,LIMITS.vars).filter(isObj).map(v=>{let id=cleanId(v.id);if(!id||vids.has(id))id='v'+vids.size+'x';vids.add(id);let name=cleanText(v.name,24).replace(/[\[\]]/g,'').trim()||'Counter';while(names.has(name.toLowerCase()))name=name.slice(0,21)+' '+(names.size+1);names.add(name.toLowerCase());const type=['num','bool','text'].includes(v.type)?v.type:'num';return {id,name,type,init:type==='num'?cleanNum(v.init,0,-1e15,1e15):type==='bool'?v.init===true:cleanText(v.init,60),save:v.save===true,scope:v.scope==='level'?'level':'game',...(v.cur===true&&type==='num'?{cur:true}:{}),...(cleanAsset(v.icon)?{icon:v.icon}:{})};});
 const rids=new Set();g.rules=arr(raw.rules).slice(0,LIMITS.rules).map(r=>cleanRule(r,template,rids)).filter(Boolean);
 const shids=new Set();g.shops=arr(raw.shops).slice(0,LIMITS.shops).filter(isObj).map(s=>{let id=cleanId(s.id);if(!id||shids.has(id))id='h'+shids.size+'x';shids.add(id);const sub=new Set();return {id,name:cleanText(s.name,30)||'Shop',items:arr(s.items).slice(0,LIMITS.shopItems).filter(isObj).map(i=>{let q=cleanId(i.id);if(!q||sub.has(q))q='u'+sub.size+'x';sub.add(q);return {id:q,...cleanProps(SHOP_ITEM,i,0,{eff:EFFECTS[template]})};})};});
 g.roster=[];const ros=ROSTER[template];if(ros){const q=new Set();for(const r of arr(raw.roster).slice(0,LIMITS.roster)){if(!isObj(r)||!Object.hasOwn(ros,r.kind))continue;let id=cleanId(r.id);if(!id||q.has(id))id='e'+q.size+'x';q.add(id);g.roster.push({id,kind:r.kind,name:cleanText(r.name,30)||'Enemy',a:cleanAsset(r.a)||'ct-slime',...(typeof r.c==='string'&&COLOR.test(r.c)?{c:r.c}:{}),...(AURAS.some(a=>a[0]&&a[0]===r.fx)?{fx:r.fx}:{}),p:cleanProps(ros[r.kind],r.p)});}}
 const au=isObj(raw.audio)?raw.audio:{};g.audio={music:TRACK_IDS.has(au.music)?au.music:'',musicVol:cleanNum(au.musicVol,.6,0,1),sfxVol:cleanNum(au.sfxVol,.8,0,1),muteMusic:au.muteMusic===true,muteSfx:au.muteSfx===true,sounds:{}};for(const [slot] of SOUND_SLOTS[template]){const s=au.sounds?.[slot];if(s==='none'||SOUND_IDS.has(s))g.audio.sounds[slot]=s;}
 g.controls={touch:TOUCH_STYLES[template].some(t=>t[0]===raw.controls?.touch)?raw.controls.touch:TOUCH_STYLES[template][0][0],keys:{}};for(const [k] of CONTROLS[template]){const v=arr(raw.controls?.keys?.[k]).filter(q=>typeof q==='string'&&KEY.test(q)).slice(0,3);if(v.length)g.controls.keys[k]=v;}
 g.anims=[];const aids=new Set();for(const a of arr(raw.anims).slice(0,LIMITS.anims)){if(!isObj(a)||!cleanAsset(a.a))continue;const id=cleanId(a.id);if(!/^an/.test(id)||aids.has(id))continue;aids.add(id);const frames=arr(a.frames).slice(0,24).filter(f=>Array.isArray(f)&&ANIMS.some(q=>q[0]===f[0])||Array.isArray(f)&&['off','body'].includes(f[0])).map(f=>[f[0],cleanNum(f[1],0,0,15,1),cleanNum(f[2],1,.1,10)]);if(frames.length)g.anims.push({id,name:cleanText(a.name,30)||'Animation',a:a.a,frames,fps:cleanNum(a.fps,8,.5,30),loop:a.loop!==false,next:cleanText(a.next,24)});}
 tidyShops(g);
 return g;
}
export const THUMB={w:480,h:270,layers:24,shots:220};
/** Thumbnails are stored as a list of library art, words and captured sprite positions. Never as an uploaded image. */
export function cleanThumb(raw){
 raw=isObj(raw)?raw:{};const t={bg:cleanAsset(raw.bg),color:COLOR.test(raw.color)?raw.color:'#2a1a5e',color2:COLOR.test(raw.color2)?raw.color2:'#ff5fa2',fx:['none','rays','sparkle','dots','speed','vignette'].includes(raw.fx)?raw.fx:'none',layers:[]};if(raw.auto===true)t.auto=true;
 for(const l of arr(raw.layers).slice(0,THUMB.layers)){if(!isObj(l)||!['art','text','shot','shape','world'].includes(l.k))continue;const o={k:l.k,x:cleanNum(l.x,240,-480,960),y:cleanNum(l.y,135,-270,540),w:cleanNum(l.w,120,4,1400),h:cleanNum(l.h,120,4,900),r:cleanNum(l.r,0,-360,360)};
  if(l.k==='art'){o.a=cleanAsset(l.a);if(!o.a)continue;o.fl=l.fl===true;if(COLOR.test(l.c))o.c=l.c;o.glow=COLOR.test(l.glow)?l.glow:'';o.sh=l.sh!==false;}
  if(l.k==='text'){o.s=cleanText(l.s,60);if(!o.s)continue;o.font=FONTS.some(f=>f[0]===l.font)?l.font:'Luckiest Guy';o.c=COLOR.test(l.c)?l.c:'#ffffff';o.edge=COLOR.test(l.edge)?l.edge:'#1b1330';o.size=cleanNum(l.size,48,8,140);}
  if(l.k==='shape'){o.c=COLOR.test(l.c)?l.c:'#ffd23f';o.al=cleanNum(l.al,1,.05,1);o.kind=['box','circle','burst','ribbon'].includes(l.kind)?l.kind:'box';}
  if(l.k==='world'){const w=cleanShot3(l,{cleanProps,cleanNum,COLOR});if(!w)continue;Object.assign(o,w);}
  if(l.k==='shot'){o.bg=cleanAsset(l.bg);o.c=COLOR.test(l.c)?l.c:'#10162e';o.vw=cleanNum(l.vw,640,100,4000);o.vh=cleanNum(l.vh,360,100,4000);o.s=arr(l.s).slice(0,THUMB.shots).map(q=>{if(!Array.isArray(q))return null;const a=cleanAsset(q[0]);return a?[a,ANIMS.some(z=>z[0]===q[1])||q[1]==='body'?q[1]:'idle',cleanNum(q[2],0,0,40,1),cleanNum(q[3],0,-2000,6000),cleanNum(q[4],0,-2000,6000),cleanNum(q[5],32,1,4000),cleanNum(q[6],32,1,4000),cleanNum(q[7],0,-7,7),q[8]?1:0,COLOR.test(q[9])?q[9]:'']:null;}).filter(Boolean);if(!o.s.length&&!o.bg)continue;}
  t.layers.push(o);}
 return t;
}
export const cleanTags=v=>[...new Set(arr(v).filter(t=>TAGS.includes(t)))].slice(0,5);

/** Every asset id a game needs, so a player only downloads those sheets. */
export function usedAssets(g,out=new Set()){
 const scan=v=>{if(typeof v==='string'){if(v.length<40&&ASSET_IDS.has(v))out.add(v);}else if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')for(const k in v)scan(v[k]);};scan(g);return out;
}

// ---------- Friendly checks shown in the editor and enforced before publishing ----------
export function checkGame(g){
 if(g.template==='sandbox')return checkSandbox(g);
 const out=[],add=(level,text,o={})=>out.push({level,text,...o}),levels=g.scenes.filter(s=>s.kind==='level'),T=g.template;
 const types=s=>{const m={};for(const o of s.objects)m[o.t]=(m[o.t]||0)+1;return m;};const solid=s=>s.tiles.pal.some((id,i)=>ASSET_INDEX.terrain.includes(id)&&s.tiles.runs.some(r=>r[0]===i));
 const objIds=new Set(g.scenes.flatMap(s=>s.objects.map(o=>o.id))),sceneIds=new Set(g.scenes.map(s=>s.id)),varIds=new Set(g.vars.map(v=>'v:'+v.id)),hasWin=g.rules.some(r=>r.on&&r.do.some(d=>['complete','win','goto'].includes(d.k)));
 for(const s of levels){const m=types(s),at={scene:s.id},name='"'+s.name+'"';
  if(['platformer'].includes(T)||T==='puzzle'&&s.p.mode==='grid')if(!m.player)add('error',name+' has no player start. Drag one in from Essentials.',at);
  if(T==='platformer'){if(!solid(s)&&!m.platform&&!m.block)add('error',name+' has nothing to stand on. Paint some ground.',at);if(s.p.win==='goal'&&!m.goal&&!s.objects.some(o=>o.t==='door'&&o.p.does==='scene'||o.t==='boss'&&o.p.exit)&&!hasWin)add('error',name+' has no goal, so it can never be finished. Add a goal or change how the level is finished.',at);if(s.p.win==='boss'&&!m.boss)add('error',name+' is finished by beating a boss, but there is no boss in it.',at);if(s.p.win==='time'&&!s.p.time)add('error',name+' is a survival level but has no time limit set.',at);if(s.p.win==='enemies'&&!m.enemy&&!m.boss)add('error',name+' needs at least one enemy to beat.',at);if(s.p.win==='coins'){const n=s.objects.reduce((q,o)=>q+(o.t==='coin'||o.t==='treasure'?o.p.val:o.t==='block'&&o.p.kind==='bonus'?o.p.n:0),0);if(n<s.p.winN)add('error',name+' asks for '+s.p.winN+' coins but only has '+n+'.',at);}
   const pl=s.objects.find(o=>o.t==='player');if(pl&&(pl.x<0||pl.x>s.p.w*TILE||pl.y<-200||pl.y>s.p.h*TILE))add('error','The player start in '+name+' is outside the level.',{...at,obj:pl.id});}
  if(T==='tower'){if(!m.path)add('error',name+' has no enemy path. Add one from Essentials.',at);if(!m.base)add('warn',name+' has no base. Enemies that reach the end of the path still cost health.',at);if(!s.p.waves.some(w=>w.groups.some(q=>g.roster.some(r=>r.id===q.who))))add('error',name+' has no waves with enemies in them.',at);if(g.settings.rules.build==='plots'&&!m.plot)add('error',name+' has no build spots, so no towers can be placed.',at);}
  if(T==='bullet'){const any=s.p.waves.some(w=>w.groups.some(q=>g.roster.some(r=>r.id===q.who)));if(s.p.win==='waves'&&!any&&!m.enemy&&!m.boss)add('error',name+' has no enemies. Add a wave.',at);if(s.p.win==='time'&&!s.p.time)add('error',name+' is a survival level but has no time limit set.',at);if(s.p.win==='score'&&!any&&!m.spawner)add('error',name+' has nothing that gives points.',at);}
  if(T==='tycoon'&&!m.gen&&!m.clicker)add('error',name+' has no way to earn. Add a money maker.',at);
  if(T==='puzzle'){if(s.p.mode==='grid'){if(s.p.win==='boxes'&&!m.target)add('error',name+' needs at least one target.',at);if((m.target||0)>(m.box||0)&&['boxes','auto'].includes(s.p.win))add('error',name+' has more targets than blocks, so it cannot be solved.',at);if(s.p.win==='exit'&&!m.goal)add('error',name+' needs a goal to reach.',at);if(s.p.win==='auto'&&!m.target&&!m.goal&&!m.coin&&!m.treasure&&!hasWin)add('error',name+' has no objective yet. Add a goal, a target or something to collect.',at);if(s.p.win==='items'&&!m.coin&&!m.treasure)add('error',name+' has nothing to collect.',at);}if(s.p.mode==='match'&&new Set(s.p.gems.map(q=>q.a).filter(Boolean)).size<3)add('error',name+' needs at least three different pieces to match.',at);if(s.p.mode==='drag'&&(!m.slot||!m.piece))add('error',name+' needs drag pieces and matching slots.',at);if(s.p.mode==='drag'){const want={};for(const o of s.objects){if(o.t==='slot')want[o.p.tag]=(want[o.p.tag]||0)+1;if(o.t==='piece')want[o.p.tag]=(want[o.p.tag]||0)-1;}for(const k in want)if(want[k]>0){add('error',name+' has a slot called "'+k+'" without a piece that fits.',at);break;}}}
  if(s.objects.length>500)add('warn',name+' has '+s.objects.length+' objects. Phones may slow down above 500.',at);const en=(m.enemy||0)+(m.spawner||0)*4;if(en>90)add('warn',name+' has a lot of enemies ('+en+'). Try fewer than 90.',at);
  for(const o of s.objects){if(['portal'].includes(o.t)&&!objIds.has(o.p.link))add('warn','A teleporter in '+name+' does not lead anywhere yet.',{...at,obj:o.id});if(o.t==='door'&&o.p.does==='warp'&&!objIds.has(o.p.link))add('warn','A door in '+name+' does not lead anywhere yet.',{...at,obj:o.id});if(o.t==='door'&&o.p.does==='scene'&&!sceneIds.has(o.p.to))add('warn','A door in '+name+' needs a level to lead to.',{...at,obj:o.id});if(o.t==='spawner'&&!objIds.has(o.p.src))add('warn','An enemy maker in '+name+' needs an enemy to copy.',{...at,obj:o.id});if((o.t==='door'&&o.p.lock==='switch'||o.t==='gate')&&!s.objects.some(q=>q.t==='switch'&&q.p.ch===o.p.ch)&&!g.rules.length)add('warn','Something in '+name+' waits for switch '+o.p.ch.toUpperCase()+', but there is no such switch.',{...at,obj:o.id});if(o.t==='door'&&o.p.lock==='key'&&!g.scenes.some(q=>q.objects.some(k=>k.t==='key'&&k.p.color===o.p.color)))add('warn','A door in '+name+' needs a '+o.p.color+' key, but there is none.',{...at,obj:o.id});}
 }
 if(T==='runner'){const segs=g.scenes.filter(s=>s.kind==='segment');if(!segs.length)add('error','Add at least one obstacle piece, so there is something to dodge.');else if(segs.length<4)add('warn','Only '+segs.length+' obstacle piece'+(segs.length===1?'':'s')+'. Add a few more so runs feel different.');if(!segs.some(s=>s.p.first))add('warn','No obstacle piece is allowed at the start, so the run begins with empty ground.');}
 if(T==='tower'){const tw=g.roster.filter(r=>r.kind==='tower');if(!tw.length)add('error','Design at least one tower.');else if(Math.min(...tw.map(t=>t.p.cost))>g.settings.rules.money)add('error','The starting money is not enough to buy any tower.');}
 // Rules
 const names=new Map(g.vars.map(v=>[v.name.toLowerCase(),'v:'+v.id])),known=n=>STAT_IDS.has(n.toLowerCase())?n.toLowerCase():names.get(n.toLowerCase())||null;
 for(const r of g.rules){if(!r.on)continue;const at={rule:r.id},nm='Rule "'+r.name+'"';if(!r.do.length)add('warn',nm+' does nothing yet. Add an action.',at);
  const visit=(q,map)=>{for(const p of map.get(q.k).props){if(!propOn(p,q.p))continue;const v=q.p[p.k];if(p.type==='value'&&typeof v==='string'){try{parseFormula(v,known);}catch(e){add('error',nm+': '+e.message,at);}}if(p.type==='ref'){if(p.kind==='object'&&!objIds.has(v))add('error',nm+' needs an object to be chosen.',at);if(p.kind==='scene'&&v&&!sceneIds.has(v)||p.kind==='scene'&&!v&&!p.none)add('error',nm+' needs a level to be chosen.',at);if((p.kind==='var'||/^v:/.test(v))&&!varIds.has(/^v:/.test(v)?v:'v:'+v))add('error',nm+' uses a counter that no longer exists.',at);if(p.kind==='rule'&&!g.rules.some(z=>z.id===v))add('error',nm+' needs a rule to run.',at);if(p.kind==='screen'&&!g.screens.some(z=>z.id===v))add('error',nm+' needs a menu to open.',at);if(p.kind==='shop'&&!g.shops.some(z=>z.id===v))add('error',nm+' needs a shop to open.',at);}if(p.type==='target'&&/^id:/.test(v)&&!objIds.has(v.slice(3)))add('warn',nm+' points at an object that was deleted.',at);}};
  visit(r.when,TRIGGER_MAP);r.if.forEach(c=>visit(c,CONDITION_MAP));r.do.forEach(c=>visit(c,ACTION_MAP));
  if(r.when.k==='every'&&r.when.p.n<.5&&r.do.length>4)add('warn',nm+' runs very often. Slow it down to keep the game smooth.',at);}
 if(g.rules.filter(r=>r.on).length>90)add('warn','There are a lot of rules switched on. Turn off the ones you do not need.');
 // Cost of effects
 const fx=Math.max(...levels.map(s=>s.objects.filter(o=>o.fx&&!['glow','ghost','shake'].includes(o.fx)).length));if(fx>60)add('warn','One level has '+fx+' objects with moving effects. Phones may struggle above 60.');
 for(const i of g.hud.items)if(i.k==='button'&&i.act==='shop'&&!g.shops.some(s=>s.id===i.to))add('warn','A shop button on the screen has no shop chosen.',{hud:i.id});
 if(!g.screens.some(s=>s.p.kind==='title'))add('tip','Add a title screen for a great first impression.');
 return out;
}
