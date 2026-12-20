// The thumbnail maker. Everything comes from the art library, words, shapes and moments captured while playtesting.
import {h,icon,btn,fill,toast,dialog} from './bits.js';
import {number,color,select,toggle,text} from './fields.js';
import {Stage} from './stage.js';
import {drawThumb,thumbAssets,thumbFonts,readyThumb,W,H} from '../thumb.js';
import {PRESETS,autoThumb,levelShot,cropShot} from './thumb-make.js';
import {cleanThumb,THUMB} from '../engine/validate.js';
import {FONTS} from '../engine/kit.js';
import {loadFonts} from '../engine/fonts.js';

/** Sandbox games bring their own layouts and pictures. */
const layouts=ed=>ed.covers?.presets||PRESETS,auto=(ed,id)=>cleanThumb(ed.covers?ed.covers.make(id):autoThumb(ed.def,ed.store.name,ed.assets,id)),moment=l=>l.k==='shot'||l.k==='world',ready=(ed,t)=>Promise.all([ed.assets.ensure(thumbAssets(t)),loadFonts(thumbFonts(t)),readyThumb(t)]);
const FX=[['none','None'],['rays','Sun rays'],['sparkle','Sparkles'],['dots','Dots'],['speed','Speed lines'],['vignette','Dark edges']],SHAPES=[['box','Box'],['circle','Circle'],['burst','Burst'],['ribbon','Ribbon']];
/** The thumbnail lives beside the project, so it has its own small undo list. */
export function currentThumb(ed){
 if(!ed.thumb&&!ed.project.thumb?.auto&&(ed.project.thumb?.layers?.length||ed.project.thumb?.bg)){ed.thumb=cleanThumb(ed.project.thumb);ed.thumbOwn=true;}
 const d=ed.def,key=[d.theme,d.style,ed.store.name,d.settings.hero?.a,ed.covers?.key()].join();
 if(!ed.thumb||!ed.thumbOwn&&ed.thumbKey!==key){ed.thumb=auto(ed);ed.thumbKey=key;}
 return ed.thumb;
}
export const thumbCanvas=(ed,w=W,t=currentThumb(ed))=>{const c=h('canvas.th-pic',{width:w,height:Math.round(w*H/W)}),paint=()=>{const x=c.getContext('2d');x.setTransform(w/W,0,0,w/W,0,0);drawThumb(x,ed.assets,t);};paint();c.repaint=paint;ready(ed,t).then(paint);return c;};
class ThumbStage extends Stage{
 constructor(c,ed,st){super(c,{minZoom:.3,maxZoom:5});this.ed=ed;this.st=st;this.minSize=8;}
 home(){this.frame({x:W/2,y:H/2,w:W,h:H},26,2.6);}
 boxes(){return currentThumb(this.ed).layers.map((l,i)=>({id:i,x:l.x,y:l.y,w:l.w,h:l.h,r:l.r||0,lock:moment(l)&&l.w>=W&&this.sel.size!==1}));}
 free(i){return currentThumb(this.ed).layers[i]?.k==='shape'||currentThumb(this.ed).layers[i]?.k==='text';}
 apply(i,b){const l=currentThumb(this.ed).layers[i];if(!l)return;if(l.k==='text'&&this.drag?.k==='size'&&b.h!==l.h&&this.drag.g.i&&this.drag.g.j){const f=this.drag.from[0];l.size=Math.max(8,Math.min(140,Math.round((this.s0||l.size)*Math.min(b.w/f.w,b.h/f.h))));}Object.assign(l,{x:Math.round(b.x),y:Math.round(b.y),w:Math.round(b.w),h:Math.round(b.h),r:Math.round(b.r||0)});}
 down(e){const p=[...this.sel];this.s0=p.length===1?currentThumb(this.ed).layers[p[0]]?.size:0;super.down(e);}
 snapMove(b){return this.stick(b,[W/2,12,W-12],[H/2,10,H-10]);}
 done(){this.st.commit();}picked(){this.st.side();}
 paint(c){c.fillStyle='rgba(0,0,0,.4)';c.fillRect(5,7,W,H);drawThumb(c,this.ed.assets,currentThumb(this.ed));}
}
export function thumbView(ed){
 const canvas=h('canvas.ui-canvas',{tabIndex:0,'aria-label':'Thumbnail canvas'}),side=h('aside.ui-side'),minis=h('div.tm-minis');let stage,past=ed.thumbPast||(ed.thumbPast=[]),future=[],was=JSON.stringify(currentThumb(ed)),timer=0;
 const paintMini=()=>{fill(minis,h('span','How it looks in Community'),[210,120].map(w=>thumbCanvas(ed,w)));},redraw=()=>{stage.redraw();for(const c of minis.querySelectorAll('canvas'))c.repaint();};
 const st={commit(quiet){const now=JSON.stringify(currentThumb(ed));if(now===was)return;past.push(was);if(past.length>60)past.shift();future=[];was=now;ed.thumbOwn=true;ed.thumbDirty=true;clearTimeout(timer);timer=setTimeout(()=>ed.store.save({thumb:currentThumb(ed)}).then(ok=>{if(ok)ed.thumbDirty=false;}),2500);redraw();if(!quiet)st.side();},side:()=>paintSide()};
 let soft=0;const touch=()=>{redraw();clearTimeout(soft);soft=setTimeout(()=>st.commit(true),250);};
 const L=()=>currentThumb(ed).layers,set=(t,keep)=>{ed.thumb=cleanThumb(t);paintMini();if(!keep)stage.select([]);ready(ed,t).then(()=>!stage.dead&&redraw());};
 const add=l=>{if(L().length>=THUMB.layers)return toast('A thumbnail can hold '+THUMB.layers+' pieces.','bad');if(moment(l))L().unshift(l);else L().push(l);ready(ed,currentThumb(ed)).then(redraw);stage.select(moment(l)?[]:[L().length-1]);st.commit();};
 const addArt=async()=>{const id=await ed.pickAsset({cats:['hero','enemy','boss','item','power','weapon','building','structure','decor','furniture','obstacle','fx','particle','icon','trap','shot'],title:'Add a picture'});if(!id)return;const n=ed.assets.natural(id),k=120/Math.max(n.w,n.h);add({k:'art',a:id,x:W/2,y:H/2,w:Math.round(n.w*k),h:Math.round(n.h*k),r:0,fl:false,glow:'',sh:true});};
 const addShot=async()=>{const list=ed.covers?[...ed.shots,...ed.covers.worlds()]:[...ed.shots,...ed.def.scenes.filter(s=>s.kind==='level').slice(0,12).map(s=>levelShot(ed.def,s,ed.assets))];const s=await dialog({title:'Use a moment from your game',wide:'wide',body:close=>h('div',h('p',ed.shots.length?'Your newest pictures come first.':'Tip: press the camera button'+(ed.covers?' over the world, or':'')+' while playtesting to catch the perfect moment.'),h('div.new-levels',list.map((s,i)=>h('button',{onclick:()=>close(s)},thumbCanvas(ed,220,{color:'#111',color2:'#111',fx:'none',layers:[{...s}]}),h('b',i<ed.shots.length?'Captured':ed.levels[i-ed.shots.length]?.name||'Level')))))});if(!s)return;const t=currentThumb(ed);t.layers=t.layers.filter(l=>!moment(l));add(structuredClone(s));};
 const del=()=>{const s=stage.sel;if(!s.size)return;currentThumb(ed).layers=L().filter((l,i)=>!s.has(i));stage.select([]);st.commit();},dup=()=>{const p=[...stage.sel].map(i=>L()[i]).filter(Boolean);for(const l of p)if(L().length<THUMB.layers)L().push({...structuredClone(l),x:l.x+16,y:l.y+16});stage.select(p.map((x,i)=>L().length-p.length+i));st.commit();},move=d=>{const i=[...stage.sel][0],j=d>0?L().length-1:0;if(i===undefined)return;const l=L();l.splice(j,0,l.splice(i,1)[0]);stage.select([j]);st.commit();};
 const row=(n,c)=>h('div.st-row',h('label.st-label',n),c);
 function paintSide(){if(!stage)return;const t=currentThumb(ed),p=[...stage.sel].map(i=>L()[i]).filter(Boolean),l=p[0];
  if(p.length!==1)return fill(side,h('div.ui-in',p.length>1&&h('div.in-tools',tools()),h('h3','Layouts'),h('div.tm-presets',layouts(ed).map(([id,n])=>{const x=auto(ed,id);return h('button',{title:n,onclick:()=>{set(x);st.commit();}},thumbCanvas(ed,124,x),n);})),h('h3','Add'),h('div.ui-parts',[!ed.covers&&['Picture','objects',addArt],['Words','design',()=>add({k:'text',s:'New words',x:W/2,y:H/2,w:260,h:60,r:0,font:ed.def.hud.look.font,c:'#ffffff',edge:'#1b1330',size:44})],['Shape','box',()=>add({k:'shape',kind:'burst',x:W/2,y:H/2,w:130,h:130,r:0,c:'#ffd23f',al:1})],['Game moment','camera',addShot]].filter(Boolean).map(([n,i,f])=>h('button',{onclick:f},icon(i,19),n))),!ed.covers&&h('h3','Background'),!ed.covers&&h('div.st-asset',h('button.st-artbtn',{onclick:async()=>{const a=await ed.pickAsset({cats:['background'],value:t.bg});if(a){t.bg=a;set(t,true);st.commit();}}},t.bg?ed.assets.get(t.bg)?.n:'Choose a picture'),t.bg&&btn('st-mini','close','',()=>{t.bg='';st.commit();},{label:'Use colours',size:16})),!ed.covers&&!t.bg&&[row('Top colour',color(t.color,v=>{t.color=v;touch();})),row('Bottom colour',color(t.color2,v=>{t.color2=v;touch();}))],row('Extra touch',select(FX,t.fx,v=>{t.fx=v;st.commit();},'Extra touch'))));
  const c=[];if(l.k==='text')c.push(row('Words',text({label:'Words',max:60},l.s,v=>{l.s=v||' ';touch();})),row('Font',select(FONTS,l.font,v=>{l.font=v;loadFonts([v]).then(redraw);st.commit();},'Font')),row('Size',number({label:'Size',min:8,max:140,step:1},l.size,v=>{l.size=v;touch();})),row('Colour',color(l.c,v=>{l.c=v;touch();})),row('Outline',color(l.edge,v=>{l.edge=v;touch();})));
  if(l.k==='art')c.push(h('button.st-btn.soft',{onclick:async()=>{const a=await ed.pickAsset({value:l.a});if(a){const n=ed.assets.natural(a),k=Math.max(l.w,l.h)/Math.max(n.w,n.h);Object.assign(l,{a,w:Math.round(n.w*k),h:Math.round(n.h*k)});set(t,true);st.commit();}}},'Change picture'),row('Tint',color(l.c||'',v=>{if(v)l.c=v;else delete l.c;touch();},{none:'Original colours'})),row('Glow',color(l.glow||'',v=>{l.glow=v;touch();},{none:'No glow'})),h('div.st-row.inline',h('label.st-label','Shadow'),toggle(l.sh,v=>{l.sh=v;st.commit();},'Shadow')),h('div.st-row.inline',h('label.st-label','Flipped'),toggle(l.fl,v=>{l.fl=v;st.commit();},'Flipped')));
  if(l.k==='shape')c.push(row('Shape',select(SHAPES,l.kind,v=>{l.kind=v;st.commit();},'Shape')),row('Colour',color(l.c,v=>{l.c=v;touch();})),row('Visibility %',number({label:'Visibility',min:5,max:100,step:5},Math.round(l.al*100),v=>{l.al=v/100;touch();})));
  c.push(row('Turn',number({label:'Turn',min:-180,max:180,step:1},l.r||0,v=>{l.r=v;touch();})));
  fill(side,h('div.ui-in',h('div.ui-title',h('b',{art:'Picture',text:'Words',shape:'Shape',shot:'Game moment',world:'Game moment'}[l.k]),btn('st-x','close','',()=>stage.select([]),{label:'Close'})),h('div.in-tools',tools()),c));}
 const tools=()=>[btn('in-tool','copy','',dup,{label:'Make a copy'}),btn('in-tool','front','',()=>move(1),{label:'Bring to front'}),btn('in-tool','back2','',()=>move(-1),{label:'Send to back'}),btn('in-tool.bad','trash','',del,{label:'Delete'})];
 const el=h('div.bn.ui',h('header.bn-head',h('div',h('h1','Thumbnail'),h('p','Big letters and one clear hero work best. It is tiny in the list.')),h('div.bn-acts',btn('ed-tool','undo','',()=>api.undo(-1),{label:'Undo'}),btn('ed-tool','redo','',()=>api.undo(1),{label:'Redo'}),h('button.st-btn',{onclick:()=>{const f=ed.afterThumb;ed.afterThumb=null;ed.open('stage');f?.();}},icon('check',18),'Done'))),h('div.ui-work',h('div.ui-stage',canvas,minis),side));
 const api={undo(dir){clearTimeout(soft);st.commit(true);const a=dir<0?past:future,b=dir<0?future:past;if(!a.length)return;b.push(was);was=a.pop();ed.thumb=JSON.parse(was);ed.thumbDirty=true;stage.select([]);paintMini();redraw();paintSide();},ready(){stage=new ThumbStage(canvas,ed,st);api.stage=stage;paintMini();paintSide();set(currentThumb(ed));},close(){clearTimeout(soft);clearTimeout(timer);st.commit(true);clearTimeout(timer);if(ed.thumbDirty){ed.thumbDirty=false;ed.store.save({thumb:currentThumb(ed)});}stage?.destroy();},keys(e,on){const mod=e.ctrlKey||e.metaKey;if(e.key==='Delete'||e.key==='Backspace')on(del);else if(e.key==='Escape')stage.sel.size?stage.select([]):ed.open('stage');else if(mod&&e.key.toLowerCase()==='d')on(dup);else if(e.key.startsWith('Arrow')&&stage.sel.size&&!e.target.matches?.('button,input')){const q=e.shiftKey?10:1;on(()=>stage.nudge({ArrowLeft:-q,ArrowRight:q}[e.key]||0,{ArrowUp:-q,ArrowDown:q}[e.key]||0));}}};
 return {el,api};
}
export {cropShot};
