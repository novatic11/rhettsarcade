// The WHEN / IF / DO rule editor. Each rule reads as a sentence and opens into three coloured steps.
import {h,icon,btn,pic,fill,dialog,toast,confirm} from './bits.js';
import {control,options,targetOptions,toggle,chips} from './fields.js';
import {bench} from './panels.js';
import {TRIGGERS,CONDITIONS,ACTIONS,TRIGGER_MAP,CONDITION_MAP,ACTION_MAP,LIMITS,allowedIn,defaults,propOn,newId} from '../engine/kit.js';
import {SOUNDS,TRACKS} from '../engine/sound-data.js';
import {checkGame} from '../engine/validate.js';

const MAPS={when:TRIGGER_MAP,if:CONDITION_MAP,do:ACTION_MAP},LISTS={when:TRIGGERS,if:CONDITIONS,do:ACTIONS};
export function word(ed,p,v){
 switch(p.type){
  case 'sel':return p.options.find(o=>o[0]===v)?.[1]||String(v);case 'target':return (targetOptions(ed).find(o=>o[0]===v)?.[1]||'something deleted').replace(/^The |^Any |^This |^Anything/,m=>m.toLowerCase());
  case 'ref':{if(p.kind==='music')return TRACKS.find(t=>t.id===v)?.name||'nothing';if(!v)return p.none||'…';const n=p.kind==='stat'||p.kind==='cur'||p.kind==='var'?ed.statName(v):options(ed,p.kind,p).find(o=>o[0]===v)?.[1];return n||'something deleted';}
  case 'sound':return SOUNDS.find(s=>s.id===v)?.name||'a sound';case 'num':return p.zero&&!v?p.zero:String(v);case 'value':return String(v).replace(/^=/,'');case 'asset':return ed.assets.get(v)?.n||'…';default:return String(v??'');}
}
export function sentence(ed,map,q){const x=map.get(q.k);return x?x.say.split(/(\{\w+\})/).map(s=>{const m=/^\{(\w+)\}$/.exec(s);if(!m)return s;const p=x.props.find(z=>z.k===m[1]);return p?h('b',word(ed,p,q.p[p.k])):'';}):'?';}

/** Ready-made rules, filtered to ones that fit the template and the things already in the game. */
const obj=(ed,...t)=>[ed.scene,...ed.def.scenes].flatMap(s=>s.objects).find(o=>t.includes(o.t));
/** Only offer a ready-made rule when this kind of game has all of its parts. */
const usable=(r,t)=>[[TRIGGER_MAP,[r.when]],[CONDITION_MAP,r.if],[ACTION_MAP,r.do]].every(([m,l])=>l.every(q=>{const T=m.get(q.k);return T&&allowedIn(T,t);}));
const RECIPES=[
 ['Reward for beating enemies','prbt',()=>({when:['defeat'],do:[['var',{v:'score',n:50}],['float',{s:'+50',b:'player'}]]})],
 ['Every 10th coin is special','prz',()=>({when:['collect',{b:'t:coin'}],if:[['cmp',{v:'coins',op:'>=',n:10}],['first']],do:[['say',{s:'Ten coins! Here is a bonus.'}],['money',{n:5}],['fx',{fx:'confetti'}]]})],
 ['Open the way when all enemies are gone','p',ed=>{const g=obj(ed,'door','gate');return g&&{when:['defeat'],if:[['count',{b:'t:enemy',op:'<',n:1}]],do:[['unlock',{b:'id:'+g.id}],['sound',{snd:'unlock'}]]};}],
 ['Boss gets angry at half health','pb',()=>({when:['bosshp',{n:50}],do:[['say',{s:'Now I am angry!'}],['stat',{b:'t:boss',stat:'spd',op:'mul',n:1.5}],['fx',{fx:'shake'}]]})],
 ['Surprise every 20 seconds','prb',()=>({when:['every',{n:20}],do:[['power',{kind:'star',secs:4}],['say',{s:'Star power!'}]]})],
 ['Win at a score','prbty',()=>({when:['reach',{v:'score',n:5000}],do:[['win']]})],
 ['A talking sign','prbz',ed=>{const z=obj(ed,'zone');return z&&{when:['touch',{b:'id:'+z.id}],if:[['first']],do:[['say',{s:'Watch your step ahead!'}]]};}],
 ['Lucky bonus when tapped','y',()=>({when:['click',{b:'any'}],if:[['chance',{n:5}]],do:[['money',{n:100}],['float',{s:'Lucky! +100',b:'self'}],['sound',{snd:'sparkle'}]]})],
 ['Celebrate a milestone','y',()=>({when:['reach',{v:'coins',n:1000}],do:[['say',{s:'Your first thousand!'}],['fx',{fx:'confetti'}]]})],
 ['Bonus for every wave','bt',()=>({when:['waveend'],do:[['money',{n:25}],['float',{s:'Wave bonus!',b:'player'}]]})],
 ['Warn about big waves','t',()=>({when:['wave',{n:5}],do:[['say',{s:'A tough one is coming. Upgrade your towers!'}],['sound',{snd:'alarm'}]]})],
 ['Slow down time when hurt','rb',()=>({when:['hurt'],do:[['power',{kind:'slow',secs:2}]]})],
 ['New music after 500 metres','r',()=>({when:['distance',{n:500}],do:[['music',{music:'shadow-chase'}],['say',{s:'Things are speeding up!'}]]})],
 ['Hint after 30 moves','z',()=>({when:['reach',{v:'moves',n:30}],do:[['say',{s:'Stuck? Try the hint button.'}]]})]
];
const step=(map,[k,p={}])=>({k,p:defaults(map.get(k).props,p)});
const build=(name,r)=>({id:newId('r'),name,on:true,when:step(TRIGGER_MAP,r.when),any:false,if:(r.if||[]).map(c=>step(CONDITION_MAP,c)),do:r.do.map(a=>step(ACTION_MAP,a)),scene:''});

async function pickStep(ed,kind){
 const list=LISTS[kind].filter(x=>allowedIn(x,ed.def.template)),groups=new Map();for(const x of list){const g=kind==='do'?x.g:kind==='when'?({start:'Game',level:'Game',complete:'Game',wave:'Game',waveend:'Game',button:'Controls',key:'Controls',click:'Controls',timer:'Time',every:'Time',change:'Counters',reach:'Counters',buy:'Counters',call:'Advanced',distance:'Player',hurt:'Player',life:'Player',check:'Player',move:'Player',interact:'Player'}[x.id]||'Objects'):'';if(!groups.has(g))groups.set(g,[]);groups.get(g).push(x);}
 return dialog({title:{when:'When should it happen?',if:'Only if…',do:'What should happen?'}[kind],wide:'mid',body:close=>{const box=h('div.rl-pick'),q=h('input.st-input',{type:'search',placeholder:'Search','aria-label':'Search',autofocus:true,oninput:()=>paint()});const paint=()=>fill(box,[...groups].map(([g,l])=>{const s=l.filter(x=>(x.label+' '+x.say).toLowerCase().includes(q.value.toLowerCase()));return s.length&&h('section',g&&h('h3',g),h('div',s.map(x=>h('button',{data:{kind},onclick:()=>close(x.id)},x.label))));}));paint();return h('div',q,box);}});
}
export function rulesView(ed,arg){
 const d=ed.def,about=arg?.about;if(typeof arg==='string'){ed.tabs.rule=arg;ed.arg=null;}
 const errs=new Set(checkGame(d).filter(c=>c.rule&&c.level==='error').map(c=>c.rule)),mark=()=>ed.touch('Change rule','rule');
 const addRule=r=>{if(d.rules.length>=LIMITS.rules)return toast('That is the most rules one game can hold.','bad');ed.edit('Add rule',()=>d.rules.push(r));ed.tabs.rule=r.id;ed.arg=null;ed.refresh();ed.el.bench.querySelector('.rl.open')?.scrollIntoView({block:'nearest'});ed.tutor?.did('rule');};
 const fresh=()=>build('Rule '+(d.rules.length+1),about?{when:about.t==='player'?['hurt']:['touch',{a:'player',b:'id:'+about.id}],do:[]}:{when:['touch'],do:[]});
 const block=(r,kind,q,i)=>{const map=MAPS[kind],x=map.get(q.k),line=h('div.rl-step',{data:{kind}});
  const paint=()=>fill(line,h('div.rl-main',h('button.rl-name',{onclick:async()=>{const k=await pickStep(ed,kind);if(!k||k===q.k)return;q.k=k;q.p=defaults(map.get(k).props,q.p);ed.edit('Change rule',()=>{});ed.paintBench();}},x.label,icon('down',14)),kind==='if'&&q.k!=='first'&&h('button.rl-not',{'aria-pressed':String(!!q.not),title:'Turn this around, so it must not be true',onclick:()=>{if(q.not)delete q.not;else q.not=true;mark();ed.paintBench();}},'not'),x.props.filter(p=>propOn(p,q.p)).map(p=>h('label.rl-field',{data:{type:p.type}},h('span',p.label),control(ed,p,q.p[p.k],(v,done)=>{q.p[p.k]=v;mark();if(done&&['sel','ref','asset','sound'].includes(p.type))paint();})))),kind!=='when'&&h('span.st-list-tools',i>0&&btn('st-mini','up','',()=>{r[kind].splice(i-1,0,r[kind].splice(i,1)[0]);mark();ed.paintBench();},{label:'Move up',size:15}),btn('st-mini','trash','',()=>{r[kind].splice(i,1);mark();ed.paintBench();},{label:'Remove',size:15})));paint();return line;};
 const addStep=async(r,kind,max)=>{if(r[kind].length>=max)return;const k=await pickStep(ed,kind);if(!k)return;r[kind].push(step(MAPS[kind],[k]));ed.edit('Change rule',()=>{});ed.paintBench();};
 const scenes=[['','Every level'],...d.scenes.filter(s=>s.kind==='level').map(s=>[s.id,s.name])];
 const card=(r,i)=>{const open=ed.tabs.rule===r.id;
  return h('article.rl',{class:(open?'open ':'')+(r.on?'':'off ')+(errs.has(r.id)?'bad':''),data:{id:r.id}},h('header',h('button.rl-open',{'aria-expanded':String(open),onclick:()=>{ed.flush();ed.tabs.rule=open?'':r.id;ed.paintBench();}},icon(open?'down':'next',17),h('span',h('b',r.name),!open&&h('p',h('em','When '),sentence(ed,TRIGGER_MAP,r.when),r.if.length?[h('em',', if '),r.if.map((c,n)=>[n?h('em',r.any?' or ':' and '):'',c.not?'not: ':'',sentence(ed,CONDITION_MAP,c)])]:'',h('em',', '),r.do.length?r.do.map((a,n)=>[n?', then ':'',sentence(ed,ACTION_MAP,a)]):'nothing yet')),errs.has(r.id)&&icon('warn',18)),toggle(r.on,v=>{r.on=v;ed.edit('Turn rule '+(v?'on':'off'),()=>{});ed.paintBench();},'Rule is on'),btn('st-mini','copy','',()=>{const c=structuredClone(r);c.id=newId('r');c.name=(r.name+' copy').slice(0,40);ed.edit('Copy rule',()=>d.rules.splice(i+1,0,c));ed.tabs.rule=c.id;ed.refresh();},{label:'Copy',size:16}),btn('st-mini','trash','',async()=>{if(r.do.length>2&&!await confirm('Delete "'+r.name+'"?','You can bring it back with Undo.','Delete'))return;ed.edit('Delete rule',()=>{d.rules=d.rules.filter(q=>q!==r);});ed.refresh();},{label:'Delete',size:16})),
   open&&h('div.rl-body',h('div.rl-meta',h('label','Name',h('input.st-input',{value:r.name,maxLength:40,onchange:e=>{r.name=e.target.value.trim()||r.name;mark();}})),h('label','Works in',h('select.st-select',{onchange:e=>{r.scene=e.target.value;mark();}},scenes.map(([v,n])=>h('option',{value:v,selected:(r.scene||'')===v},n))))),
    h('section.rl-part',{data:{kind:'when'}},h('h3','When'),h('div',block(r,'when',r.when,0))),
    h('section.rl-part',{data:{kind:'if'}},h('h3','If'),h('div',r.if.length>1&&chips([['all','All of these are true'],['any','Any of these is true']],r.any?'any':'all',v=>{r.any=v==='any';mark();},'How to combine'),r.if.map((c,n)=>block(r,'if',c,n)),r.if.length<LIMITS.conditions&&h('button.st-add',{onclick:()=>addStep(r,'if',LIMITS.conditions)},icon('plus',16),r.if.length?'Another condition':'Add a condition (optional)'))),
    h('section.rl-part',{data:{kind:'do'}},h('h3','Do'),h('div',r.do.map((a,n)=>block(r,'do',a,n)),r.do.length<LIMITS.actions&&h('button.st-add',{data:{tut:'add-action'},onclick:()=>addStep(r,'do',LIMITS.actions)},icon('plus',16),r.do.length?'And then…':'Add an action')))));};
 const shown=about?d.rules.filter(r=>{const s=JSON.stringify(r);return s.includes(about.id)||s.includes('"t:'+about.t+'"')||about.g&&s.includes('"g:'+about.g+'"');}):d.rules;
 const recipes=async()=>{const l=RECIPES.filter(r=>r[1].includes(ed.T.key)).map(([n,,f])=>[n,f(ed)]).filter(r=>r[1]&&usable(build(...r),ed.def.template));const r=await dialog({title:'Ready-made rules',wide:'mid',body:close=>h('div.rl-recipes',l.map(([n,x])=>{const b=build(n,x);return h('button',{onclick:()=>close(b)},h('b',n),h('p',h('em','When '),sentence(ed,TRIGGER_MAP,b.when),h('em',', '),b.do.map((a,i)=>[i?', then ':'',sentence(ed,ACTION_MAP,a)])));}))});if(r)addRule(r);};
 return bench(ed,about?'Rules about '+ed.nameOf(about):'Rules',about?'':'Every rule reads the same way: when something happens, if this is true, do that.',[about&&h('p.bn-note','Showing only the rules that use it.',h('button.st-btn.soft.small',{onclick:()=>{ed.arg=null;ed.paintBench();}},'Show every rule')),shown.length?h('div.rl-list',shown.map(r=>card(r,d.rules.indexOf(r)))):h('div.dr-empty',icon('rule',44),h('p',about?'No rules use this yet.':'No rules yet. Most games never need one, but they can do almost anything.')),h('div.vr-add',h('button.st-btn.go',{data:{tut:'add-rule'},onclick:()=>addRule(fresh())},icon('plus',18),'New rule'),h('button.st-btn',{data:{tut:'recipes'},onclick:recipes},icon('wand',18),'Start from a ready-made one'))]);
}
export {pic};
