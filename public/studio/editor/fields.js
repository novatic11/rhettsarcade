// Turns the property kit into friendly controls. Every panel in the editor is built from these.
import {h,icon,btn,pic,fill,menu} from '../dom.js';
import {propOn,defaults,STATS,TYPES,TILE} from '../engine/kit.js';
import {SOUNDS,TRACKS} from '../engine/sound-data.js';
import {parseFormula} from '../engine/formula.js';
import {STAT_IDS} from '../engine/kit.js';

export const SWATCHES=['#ffffff','#ffd23f','#ff9a3d','#ff5c6c','#ff5fa2','#b06cff','#5c8dff','#35c9ff','#3be0a0','#8bdc4a','#a5673f','#1b1330'];
const tidy=v=>Math.round(v*1000)/1000;
/** Names for things a rule or setting can point at. */
export function options(ed,kind,p={}){
 const own=ed.optionsFor?.(kind,p);if(own)return own;const d=ed.def,none=p.none?[['',p.none]]:[];
 switch(kind){
  case 'scene':return [...none,...(p.none?[]:[['','Choose a level…']]),...d.scenes.filter(s=>s.kind==='level').map(s=>[s.id,s.name])];
  case 'segment':return [['','Choose a piece…'],...d.scenes.filter(s=>s.kind==='segment').map(s=>[s.id,s.name])];
  case 'object':{const out=[...(p.none?none:[['',p.types?.length===1?'Choose one…':'Choose an object…']])];for(const s of [ed.scene,...d.scenes.filter(q=>q!==ed.scene)])for(const o of s?.objects||[])if(!p.types||p.types.includes(o.t))out.push([o.id,ed.nameOf(o)+(s===ed.scene?'':'  ('+s.name+')')]);return out.slice(0,600);}
  case 'var':return [['','Choose a counter…'],...d.vars.map(v=>['v:'+v.id,v.name])];
  case 'stat':return [...STATS.filter(s=>ed.statFits(s[0])),...d.vars.map(v=>['v:'+v.id,v.name])];
  case 'cur':return [...none,['coins',ed.moneyName()],...(p.extra?STATS.filter(s=>['score','prestige','income'].includes(s[0])):[]),...d.vars.filter(v=>v.cur||p.extra&&v.type==='num').map(v=>['v:'+v.id,v.name])];
  case 'enemy':return [['','Choose an enemy…'],...d.roster.filter(r=>r.kind!=='tower').map(r=>[r.id,r.name])];
  case 'shop':return [['',p.none||'No shop'],...d.shops.map(s=>[s.id,s.name])];
  case 'hud':return [['','Choose a part…'],...d.hud.items.map(i=>[i.id,ed.itemName(i)])];
  case 'rule':return [['','Choose a rule…'],...d.rules.filter(r=>r.when.k==='call').map(r=>[r.id,r.name]),...d.rules.filter(r=>r.when.k!=='call').map(r=>[r.id,r.name])];
  case 'screen':return [['','Choose a menu…'],...d.screens.map(s=>[s.id,s.name])];
  case 'any':return [['','Choose…'],...d.screens.map(s=>[s.id,'Menu: '+s.name]),...d.scenes.filter(s=>s.kind==='level').map(s=>[s.id,'Level: '+s.name]),...d.shops.map(s=>[s.id,'Shop: '+s.name])];
 }return [['','None']];
}
export const select=(opts,value,on,label)=>{const s=h('select.st-select',{'aria-label':label},opts.map(([v,n])=>h('option',{value:v,selected:String(v)===String(value)},n)));s.onchange=()=>{const o=opts.find(q=>String(q[0])===s.value);on(o?o[0]:s.value);};if(value&&!opts.some(o=>String(o[0])===String(value))){s.prepend(h('option',{value,selected:true},'Missing'));s.classList.add('missing');}return s;};
export const toggle=(value,on,label)=>{const b=h('button.st-toggle',{role:'switch','aria-checked':String(!!value),'aria-label':label,onclick:()=>{value=!value;b.setAttribute('aria-checked',String(value));on(value);}},h('i'));return b;};
export const chips=(opts,value,on,label)=>{const box=h('div.st-chips',{role:'radiogroup','aria-label':label});const paint=()=>[...box.children].forEach(b=>b.setAttribute('aria-checked',String(b.dataset.v===String(value))));for(const [v,n,ico] of opts)box.append(h('button',{role:'radio',data:{v},onclick:()=>{value=v;paint();on(v);}},ico&&icon(ico,17),n));paint();return box;};
/** A slider with a number beside it, or a plain number for huge ranges. */
export function number(p,value,on){
 const span=p.max-p.min,slide=span<=1200&&!(p.max>=999&&p.step>=1&&span>500),name=p.label,zero=p.zero&&p.min===0;let el;
 const input=h('input.st-num',{type:'text',inputMode:'decimal','aria-label':name,value:zero&&!value?p.zero:String(tidy(value))});
 const set=(v,done)=>{v=Math.min(p.max,Math.max(p.min,Math.round(v/p.step)*p.step));if(!Number.isFinite(v))return;value=tidy(v);if(slide){range.value=value;paint();}input.value=zero&&!value&&document.activeElement!==input?p.zero:String(value);on(value,done);};
 input.onfocus=()=>{input.value=String(tidy(value));input.select();};input.onblur=()=>{const t=input.value.trim().toLowerCase().replace(/,/g,''),m=/^(-?[\d.]+)\s*([kmbt])?$/.exec(t);if(m)set(Number(m[1])*({k:1e3,m:1e6,b:1e9,t:1e12}[m[2]]||1),true);else set(value,true);input.value=zero&&!value?p.zero:String(value);};
 input.onkeydown=e=>{if(e.key==='Enter')input.blur();else if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();set(value+(e.key==='ArrowUp'?1:-1)*p.step*(e.shiftKey?10:1),true);}};
 let range;const paint=()=>range.style.setProperty('--k',((value-p.min)/(span||1)*100).toFixed(1)+'%');
 if(slide){range=h('input.st-range',{type:'range',min:p.min,max:p.max,step:p.step,value,'aria-label':name,oninput:()=>set(Number(range.value)),onchange:()=>set(Number(range.value),true)});paint();el=h('div.st-slide',range,input);}
 else el=h('div.st-step',btn('st-mini','minus','',()=>set(value-bump(value,p),true),{label:'Less',size:16}),input,btn('st-mini','plus','',()=>set(value+bump(value,p),true),{label:'More',size:16}));
 el.set=v=>{value=v;if(range){range.value=v;paint();}if(document.activeElement!==input)input.value=zero&&!v?p.zero:String(tidy(v));};return el;
}
const bump=(v,p)=>Math.max(p.step,v>=1e4?10**(Math.floor(Math.log10(v))-1):v>=1000?100:v>=100?10:1);
export function color(value,on,{none='',label='Colour'}={}){
 const box=h('div.st-swatches',{role:'group','aria-label':label});const paint=()=>{[...box.querySelectorAll('button')].forEach(b=>b.setAttribute('aria-pressed',String((b.dataset.c||'')===(value||''))));pick.value=value||'#ffffff';wrap.style.setProperty('--c',value||'transparent');};
 if(none)box.append(h('button.none',{data:{c:''},title:none,'aria-label':none,onclick:()=>{value='';paint();on('',true);}},icon('close',14)));
 for(const c of SWATCHES)box.append(h('button',{data:{c},title:c,'aria-label':'Colour '+c,style:{background:c},onclick:()=>{value=c;paint();on(c,true);}}));
 const pick=h('input',{type:'color','aria-label':'Any colour',oninput:()=>{value=pick.value;paint();on(value);},onchange:()=>on(pick.value,true)}),wrap=h('label.st-anycolor',{title:'Any colour'},pick);box.append(wrap);paint();return box;
}
export const text=(p,value,on)=>{const long=p.max>60,i=h(long?'textarea.st-input':'input.st-input',{value:value??'',maxLength:p.max,'aria-label':p.label,...(long?{rows:2}:{}),oninput:()=>on(i.value),onchange:()=>on(i.value,true)});return i;};
export function soundButton(ed,value,on,{none=''}={}){const s=SOUNDS.find(q=>q.id===value);return h('div.st-sound',btn('st-mini','play','',()=>{ed.audio.unlock();ed.audio.play(value);},{label:'Play it',size:16}),h('button.st-pickbtn',{onclick:async()=>{const v=await ed.pickSound(value,none);if(v!==undefined)on(v,true);}},h('span',value==='none'?'No sound':s?.name||none||'Choose a sound'),icon('down',16)));}
export function musicButton(ed,value,on,{none=''}={}){const s=TRACKS.find(q=>q.id===value);return h('div.st-sound',btn('st-mini','music','',()=>ed.preview(value),{label:'Play or stop',size:16}),h('button.st-pickbtn',{onclick:async()=>{const v=await ed.pickMusic(value,none);if(v!==undefined)on(v,true);}},h('span',s?.name||none||'No music'),icon('down',16)));}
export function assetButton(ed,p,value,on){const a=ed.assets.get(value);return h('div.st-asset',h('button.st-artbtn',{title:'Change the picture',onclick:async()=>{const v=await ed.pickAsset({cats:p.cats,value,title:p.label});if(v!==undefined)on(v,true);}},a?pic(value,52,52):h('span.auto',icon('wand',22)),h('span',a?a.n:p.auto?'Automatic':'None')),value&&(p.auto||p.def==='')&&btn('st-mini','close','',()=>on('',true),{label:p.auto?'Use the automatic picture':'Remove picture',size:16}));}

// ---------- Targets and formulas (rules) ----------
export function targetOptions(ed){const d=ed.def,g=new Set(),t=new Set(),out=[['player','The player'],['self','This object'],['other','The other object'],['any','Anything']];for(const s of d.scenes)for(const o of s.objects){if(o.g)g.add(o.g);t.add(o.t);}for(const x of t)if(x!=='player'&&TYPES[x])out.push(['t:'+x,'Any '+TYPES[x].name.toLowerCase()]);for(const x of g)out.push(['g:'+x,'Group: '+x]);for(const s of [ed.scene,...d.scenes.filter(q=>q!==ed.scene)])for(const o of s?.objects||[])if(o.t!=='player'&&(o.n||s===ed.scene||!['coin','decor','block','hazard','hurdle','label'].includes(o.t)))out.push(['id:'+o.id,ed.nameOf(o)+(s===ed.scene?'':'  ('+s.name+')')]);return out.slice(0,900);}
export function target(ed,value,on,label){const s=select([...targetOptions(ed),['!pick','Click one in the level…']],value,async v=>{if(v==='!pick'){s.value=value;const id=await ed.pickObject();if(id)on(id==='player'?'player':'id:'+id,true);}else on(v,true);},label);return s;}
export function value(ed,p,v,on){
 const formula=typeof v==='string'&&v.startsWith('='),known=n=>STAT_IDS.has(n.toLowerCase())?n:ed.def.vars.find(q=>q.name.toLowerCase()===n.toLowerCase())?'v':null;
 const check=s=>{try{parseFormula(s,known);i.classList.remove('bad');i.title='Uses counters in [brackets], like [score] * 2';return true;}catch(e){i.classList.add('bad');i.title=e.message;return false;}};
 const i=h('input.st-num',{class:formula?'formula':'',type:'text',value:formula?v:String(v),maxLength:200,'aria-label':p.label,onchange:()=>{const s=i.value.trim();if(s.startsWith('=')){if(check(s))on(s,true);}else{const n=Number(s.replace(/,/g,''));on(Number.isFinite(n)?n:0,true);}}});if(formula)check(v);
 return h('span.st-value',i,btn('st-fx','','fx',()=>formulaHelp(ed,i,on),{title:'Work it out from counters'}));
}
function formulaHelp(ed,i,on){const names=[...STATS.filter(s=>ed.statFits(s[0])).map(s=>s[0]),...ed.def.vars.filter(v=>v.type!=='text').map(v=>v.name)].slice(0,40),put=t=>{i.value=(i.value.startsWith('=')?i.value:'='+(Number(i.value)?i.value+' ':''))+t;i.focus();i.setSelectionRange(i.value.length,i.value.length);};menu(i,[...names.slice(0,12).map(n=>['coin',n,()=>put('['+n+']')]),['plus','Random number 1 to 6',()=>{i.value='=random(1, 6)';i.dispatchEvent(new Event('change'));}]]);}

// ---------- One labelled row ----------
/** Makes the control for one property. on(value, finished) is called as it changes. */
export function control(ed,p,v,on,owner){
 switch(p.type){
  case 'num':return number(p,v??p.def,on);case 'bool':return toggle(v??p.def,x=>on(x,true),p.label);
  case 'sel':if(p.model&&ed.modelButton)return ed.modelButton(p,v??p.def,on);{const o=owner?.options?.[p.k]||p.options;if(p.k==='font')return fontPicker(o,v,x=>on(x,true));return o.length<=4&&o.reduce((n,q)=>n+String(q[1]).length,0)<34?chips(o,v??p.def,x=>on(x,true),p.label):select(o,v??p.def,x=>on(x,true),p.label);}
  case 'text':return text(p,v,on);case 'color':return color(v,on,{label:p.label});case 'asset':return assetButton(ed,p,v,on);case 'sound':return soundButton(ed,v,on,{none:'Normal sound'});
  case 'ref':if(p.kind==='music')return musicButton(ed,v,on,{none:p.none||'No music'});{const s=select(options(ed,p.kind,p),v,x=>on(x,true),p.label);const types=ed.canPick?.(p.kind)||(p.kind==='object'&&{t:p.types});return types?h('div.st-with',s,btn('st-mini','target','',async()=>{const id=await ed.pickObject(Array.isArray(types)?types:types.t);if(id){on(id,true);ed.afterPick?.();}},{label:'Click one in the level',size:17})):s;}
  case 'value':return value(ed,p,v,on);case 'target':return target(ed,v,on,p.label);
 }return h('span');
}
const fontPicker=(opts,v,on)=>{const b=h('button.st-pickbtn',{style:{fontFamily:'"'+v+'"'},onclick:()=>{const m=menu(b,opts.map(([f,n])=>['design',n,()=>on(f)]));[...m.children].forEach((x,i)=>{x.lastChild.style.fontFamily='"'+opts[i][0]+'"';x.lastChild.style.fontSize='17px';x.firstChild.remove();});}},h('span',opts.find(f=>f[0]===v)?.[1]||v),icon('down',16));return b;};
/**
 * A block of rows for `props`, editing `obj` in place. onChange(prop, finished) runs after every change.
 * Rows that don't apply right now are left out, and advanced ones sit behind "More options".
 */
export function form(ed,props,obj,onChange,{advanced=true,options:opts,open=false}={}){
 const box=h('div.st-form');let showAdv=open;
 const draw=()=>{const main=[],more=[];for(const p of props){if(!propOn(p,obj))continue;(p.adv?more:main).push(row(p));}fill(box,main,advanced&&more.length?h('details.st-more',{open:showAdv,ontoggle:e=>{showAdv=e.target.open;}},h('summary',icon('settings',16),'More options'),more):null);};
 const row=p=>{const on=(v,done=false)=>{obj[p.k]=v;onChange(p,done);if(done&&(p.type==='sel'||p.type==='bool'||p.type==='asset'||p.type==='ref'||p.type==='target'||p.type==='sound'))redraw();};
  if(p.type==='list')return list(ed,p,obj[p.k]||(obj[p.k]=[]),onChange);
  if(p.type==='obj'){obj[p.k]=obj[p.k]&&typeof obj[p.k]==='object'?obj[p.k]:defaults(p.of);return h('fieldset.st-box',h('legend',p.label),form(ed,p.of,obj[p.k],onChange));}
  const inline=p.type==='bool';return h('div.st-row',{class:inline?'inline':'',data:{k:p.k}},h('label.st-label',p.label,p.tip&&h('span.st-tip',{title:p.tip,tabIndex:0,'aria-label':p.tip},'?')),control(ed,p,obj[p.k],on,{options:opts}));};
 const redraw=()=>{const a=document.activeElement,k=a?.closest?.('.st-row')?.dataset.k,n=box.contains(a)?a.tagName:'';draw();if(k&&n)box.querySelector('[data-k="'+k+'"] '+n)?.focus({preventScroll:true});};
 draw();box.redraw=draw;return box;
}
const title=(ed,p,item,i)=>{const t=[item.n,item.name,item.s].find(x=>typeof x==='string'&&x);if(t)return t.slice(0,34);if(item.who){const r=ed.def.roster.find(q=>q.id===item.who);if(r)return (item.n||1)+' × '+r.name;}const k=p.of.find(q=>q.k==='k');if(k)return k.options.find(o=>o[0]===item.k)?.[1];return p.item+' '+(i+1);};
/** An editable list: waves, boss phases, attacks, upgrades, spoken lines. */
export function list(ed,p,items,onChange){
 const box=h('div.st-list');let open=-1;
 const changed=()=>{onChange(p,true);draw();};
 const draw=()=>fill(box,h('div.st-list-head',h('span',p.label),h('small',items.length?items.length+(items.length===1?' ':' ')+p.item.toLowerCase()+(items.length===1?'':'s'):'')),items.map((it,i)=>{const one=p.of.length===1,f=one?p.of[0]:null;
   const tools=h('span.st-list-tools',i>0&&btn('st-mini','up','',()=>{items.splice(i-1,0,items.splice(i,1)[0]);open=-1;changed();},{label:'Move up',size:15}),!one&&btn('st-mini','copy','',()=>{if(items.length<p.max){items.splice(i+1,0,structuredClone(it));open=i+1;changed();}},{label:'Make a copy',size:15}),btn('st-mini','trash','',()=>{items.splice(i,1);open=-1;changed();},{label:'Remove',size:15}));
   if(one)return h('div.st-list-one',control(ed,f,it[f.k],(v,done)=>{it[f.k]=v;onChange(p,done);if(done&&f.type!=='text')draw();}),tools);
   const lead=p.of.some(q=>q.k==='who')?ed.def.roster.find(r=>r.id===it.who)?.a:p.of.find(q=>q.type==='asset')&&it.a;
   return h('div.st-list-item',{class:open===i?'open':''},h('div.st-list-bar',h('button',{'aria-expanded':String(open===i),onclick:()=>{open=open===i?-1:i;draw();}},icon(open===i?'down':'next',15),lead&&pic(lead,26,26),h('b',title(ed,p,it,i))),tools),open===i&&form(ed,p.of,it,(q,done)=>{onChange(p,done);if(done)box.querySelectorAll('.st-list-item')[i]?.querySelector('b')?.replaceChildren(title(ed,p,it,i));}));}),
  items.length<p.max&&h('button.st-add',{onclick:()=>{const last=items[items.length-1],fresh=p.k==='groups'&&last?structuredClone(last):defaults(p.of);for(const q of p.of)if(q.type==='obj')fresh[q.k]=defaults(q.of,fresh[q.k]);if('who' in fresh&&!fresh.who)fresh.who=ed.def.roster.find(r=>r.kind==='enemy')?.id||'';if(p.k==='waves'&&last)Object.assign(fresh,structuredClone(last),{n:''});items.push(fresh);open=items.length-1;changed();}},icon('plus',17),'Add '+(/^[aeiou]/i.test(p.item)?'an ':'a ')+p.item.toLowerCase()));
 draw();return box;
}
export const blocks=v=>Math.round(v/TILE*10)/10;
