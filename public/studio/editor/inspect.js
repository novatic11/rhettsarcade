// The card on the right: everything about whatever is selected, and nothing else.
import {h,icon,btn,pic,fill} from './bits.js';
import {form,number,color,select,chips,text} from './fields.js';
import {measure} from './world.js';
import {TYPES,SETTINGS,AURAS,ANIMS,TILE} from '../engine/kit.js';

const row=(label,...c)=>h('div.st-row',h('label.st-label',label),c);
const section=(title,...c)=>h('section.in-sec',h('h3',title),c);
export function inspector(ed){
 const w=ed.world,list=w.chosen();ed.liveInspect=null;if(!list.length||w.brush())return null;return list.length===1?one(ed,list[0]):many(ed,list);
}
const tools=(ed,o)=>h('div.in-tools',btn('in-tool','copy','',()=>ed.duplicate(),{label:'Make a copy (Ctrl+D)'}),btn('in-tool','flip','',()=>ed.flag('fl'),{label:'Flip (F)'}),btn('in-tool','front','',()=>ed.arrange(1),{label:'Bring to front (])'}),btn('in-tool','back2','',()=>ed.arrange(-1),{label:'Send to back ([)'}),btn('in-tool',o.every(q=>q.lock)?'lock':'lock','',()=>ed.flag('lock'),{label:o.every(q=>q.lock)?'Unlock':'Lock in place',attrs:{'aria-pressed':String(o.every(q=>q.lock))}}),btn('in-tool.bad','trash','',()=>ed.remove(),{label:'Delete',attrs:{data:{tut:'delete'}}}));
/** Change one field on every selected object. */
const setAll=(ed,list,label,fn,key)=>{for(const o of list)fn(o);ed.touch(label,key);};
function look(ed,list){
 const o=list[0],T=TYPES[o.t],a=ed.assets.get(o.a),same=list.every(q=>q.a===o.a),pictured=!!T.d,out=[];
 const set=(label,fn,key)=>setAll(ed,list,label,fn,key);
 if(pictured)out.push(h('button.in-swap',{data:{tut:'change-picture'},onclick:async()=>{const id=await ed.pickAsset({cats:list.every(q=>q.t===o.t)?T.cats:null,value:o.a,title:'Choose a new look'});if(!id)return;await ed.assets.ensure([id]);const n=ed.assets.natural(id);set('Change picture',q=>{q.a=id;delete q.an;if(!T.area&&!w(ed,q)){const k=Math.max(q.w,q.h)/Math.max(n.w,n.h);q.w=Math.round(n.w*k*10)/10;q.h=Math.round(n.h*k*10)/10;}});ed.paintInspect();}},same&&a?pic(o.a,64,56,{c:o.c,live:true,fl:o.fl}):h('span.auto',icon('objects',24)),h('span',h('b',same&&a?a.n:T.area&&!a?'No picture':'Mixed'),h('small','Change picture')),icon('next',17)),T.area&&o.a&&btn('st-btn.soft.small','close','Remove picture',()=>{set('Remove picture',q=>{delete q.a;});ed.paintInspect();}));
 if(!T.area&&o.t!=='path'&&o.t!=='label'){const base=ed.assets.natural(o.a||''),now=()=>Math.round(Math.max(o.w,o.h)/Math.max(base.w,base.h)*100),size=number({label:'Size',min:10,max:800,step:5},now(),v=>{const k=v/now();set('Resize',q=>{q.w=Math.round(q.w*k*10)/10;q.h=Math.round(q.h*k*10)/10;},'size');ed.liveInspect?.(true);});size.refresh=()=>size.set(now());out.push(row('Size %',size));ed.sizeCtl=size;}
 if(w(ed,o)!=='grid'&&!T.area&&o.t!=='path'){const r=number({label:'Turn',min:-180,max:180,step:5},o.r||0,v=>set('Turn',q=>{if(v)q.r=v;else delete q.r;},'turn'));ed.turnCtl=r;out.push(row('Turn',r));}
 if(pictured){out.push(row('Tint',color(o.c||'',v=>set('Change tint',q=>{if(v)q.c=v;else delete q.c;},'tint'),{none:'Original colours',label:'Tint'})));}
 const anims=[...new Set(Object.keys(a?.f||{}).filter(k=>ANIMS.some(q=>q[0]===k)))],mine=ed.def.anims.filter(q=>q.a===o.a);
 if(pictured&&same&&(anims.length>1||mine.length)){out.push(row('Animation',select([['','Automatic'],...anims.map(k=>[k,ANIMS.find(q=>q[0]===k)[1]]),...mine.map(q=>[q.id,q.name+' (yours)'])],o.an||'',v=>{set('Change animation',q=>{if(v)q.an=v;else delete q.an;});ed.paintInspect();},'Animation')));}
 if(pictured&&a&&(anims.length>1||Object.values(a.f||{}).some(f=>f.length>1)))out.push(row('Animation speed',number({label:'Animation speed',min:.1,max:4,step:.1},o.as||1,v=>set('Animation speed',q=>{if(v!==1)q.as=v;else delete q.as;},'as'))));
 if(pictured)out.push(row('Effect',select(AURAS,o.fx||'',v=>{set('Change effect',q=>{if(v)q.fx=v;else delete q.fx;});ed.paintInspect();},'Effect')));
 if(pictured&&['glow','sparkle','trail'].includes(o.fx))out.push(row('Effect colour',color(o.fxc||'',v=>set('Effect colour',q=>{if(v)q.fxc=v;else delete q.fxc;},'fxc'),{none:'Automatic',label:'Effect colour'})));
 if(o.t!=='path')out.push(row('Visibility %',number({label:'Visibility',min:5,max:100,step:5},Math.round((o.al??1)*100),v=>set('Visibility',q=>{if(v<100)q.al=v/100;else delete q.al;},'al'))));
 return out;
}
/** Grid puzzle pieces keep their square, so they cannot be turned. Returns '' for free things. */
const w=(ed,o)=>ed.def.template==='puzzle'&&ed.scene.p.mode==='grid'&&!['decor','label'].includes(o.t)?'grid':'';
function one(ed,o){
 const T=TYPES[o.t],name=h('input.in-name',{value:ed.nameOf(o).replace(/^"|"$/g,''),maxLength:30,'aria-label':'Name',disabled:o.t==='label',title:'Give it a name so you can find it in rules',onchange:e=>{const v=e.target.value.trim();ed.edit('Name',()=>{if(v&&v!==TYPES[o.t].name)o.n=v;else delete o.n;});ed.paintInspect();}});
 const props=T.props,change=()=>{if(o.t==='label'){[o.w,o.h]=measure(ed.world.ctx,o.p);}ed.touch('Change '+T.name.toLowerCase(),o.id);};
 const uses=ed.def.rules.filter(r=>JSON.stringify(r).includes(o.id)||JSON.stringify(r).includes('"t:'+o.t+'"'));
 const pos=h('div.in-pos'),paintPos=()=>fill(pos,[['x','Across'],['y','Down'],['w','Wide'],['h','Tall']].map(([k,n])=>h('label',n,h('input.st-num',{value:Math.round(o[k]/TILE*100)/100,'aria-label':n+' in blocks',onchange:e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&(k==='x'||k==='y'||v>0))ed.edit('Place exactly',()=>{o[k]=Math.round(v*TILE*10)/10;});paintPos();}}))));paintPos();
 ed.liveInspect=mine=>{paintPos();if(!mine)ed.sizeCtl?.refresh();ed.turnCtl?.set(o.r||0);};
 return {key:o.id,el:[h('header.in-head',T.d?pic(o.a,46,46,{c:o.c}):h('span.in-glyph',icon(T.text?'design':T.path?'map':'box',24)),h('div',name,h('small',T.name)),btn('st-x','close','',()=>ed.world.select([]),{label:'Close'})),T.tip&&h('p.in-tip',T.tip),tools(ed,[o]),
  o.hide&&h('p.in-note',icon('hide',16),'Hidden until a rule shows it.',h('button.link',{onclick:()=>ed.flag('hide')},'Show it')),
  T.settings&&hero(ed,T.settings),props.length?h('section.in-sec',{data:{tut:'props'}},h('h3','What it does'),form(ed,props,o.p,change)):null,o.t==='path'&&h('p.in-note','Drag the dots to shape the path. Double-click the line to add a dot, or a dot to remove it.'),
  section('How it looks',look(ed,[o])),
  h('details.st-more.in-sec',{open:!!ed.tabs.more,ontoggle:e=>{ed.tabs.more=e.target.open;}},h('summary',icon('settings',16),'Advanced'),pos,o.t!=='path'&&h('div.st-row.inline',h('label.st-label','Hidden at the start'),toggleHide(ed,o)),row('Group',text({label:'Group',max:20},o.g||'',v=>{const s=v.trim();if(s)o.g=s;else delete o.g;ed.touch('Group',o.id+'g');})),h('button.st-add',{onclick:()=>{ed.setMode('gameplay');ed.open('rules',{about:o});}},icon('rule',17),uses.length?uses.length+(uses.length===1?' rule uses this':' rules use this'):'Make a rule about this'))]};
}
const toggleHide=(ed,o)=>{const b=h('button.st-toggle',{role:'switch','aria-checked':String(!!o.hide),'aria-label':'Hidden at the start',onclick:()=>ed.flag('hide')},h('i'));return b;};
/** The player start shows the same hero settings as the Gameplay section, so nobody has to go looking. */
function hero(ed,id){const s=SETTINGS[ed.def.template].find(q=>q.id===id);if(!s)return null;return h('section.in-sec',{data:{tut:'hero'}},h('h3',s.name==='Hero'?'How they move and fight':s.name),form(ed,s.props.filter(p=>p.k!=='a'),ed.def.settings[id],p=>ed.touch('Change '+(p.label||'hero').toLowerCase(),'hero')));}
function many(ed,list){
 const same=list.every(o=>o.t===list[0].t),T=TYPES[list[0].t],al=[['l','Left edges'],['c','Centres'],['r','Right edges'],['t','Top edges'],['m','Middles'],['b','Bottom edges']];
 let before=same&&structuredClone(list[0].p);const first=list[0];
 return {key:'many'+list.length+list[0].id,el:[h('header.in-head',h('span.in-stack',list.slice(0,3).map(o=>TYPES[o.t].d?pic(o.a,40,40,{c:o.c}):h('span.in-glyph',icon('box',22)))),h('div',h('b',list.length+' things'),h('small',same?'All '+T.name.toLowerCase():'Change them together')),btn('st-x','close','',()=>ed.world.select([]),{label:'Close'})),tools(ed,list),
  section('Line up',h('div.in-align',al.map(([k,n])=>h('button',{title:n,'aria-label':n,class:'al-'+k,onclick:()=>ed.align(k)},h('i'),h('i'),h('i')))),list.length>2&&h('div.in-spread',btn('st-btn.soft.small','','Spread across',()=>ed.align('dx')),btn('st-btn.soft.small','','Spread down',()=>ed.align('dy')))),
  same&&T.props.length&&T.id!=='path'?section('What they do',form(ed,T.props.filter(p=>p.type!=='list'),first.p,p=>{for(const k in first.p)if(JSON.stringify(first.p[k])!==JSON.stringify(before[k]))for(const o of list.slice(1))o.p[k]=structuredClone(first.p[k]);before=structuredClone(first.p);if(first.t==='label')for(const o of list)[o.w,o.h]=measure(ed.world.ctx,o.p);ed.touch('Change '+(p?.label||'').toLowerCase(),'many');})):null,
  section('How they look',look(ed,list)),
  section('Group',h('p.in-tip','Name a group and rules can use all of them at once.'),text({label:'Group',max:20},list.every(o=>o.g===first.g)?first.g||'':'',v=>{for(const o of list)if(v.trim())o.g=v.trim();else delete o.g;ed.touch('Group','groupall');}))]};
}
export {row,section,chips};
