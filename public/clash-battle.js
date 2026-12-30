// Card Clash: the battle screen. It shows a battle from one player's side, animates what happens and turns taps
// and drags into actions. It never changes a battle itself: act() in clash-model.js does.
import {BATTLE,TYPES,STATUS,POINTS_TO_WIN,BENCH,TURN_LIMIT,act,team,maxHp,hpLeft,findFighter,waitingOn,playable,attackProblem,attackTargets,attackDamage,retreatProblem,retreatCost,abilityUse,ACTIVE_ABILITIES,abilityText,attackText,supportText,isBasic} from './clash-model.js';
import {think} from './clash-ai.js';
import {el,btn,energy,battleCard,artBox,dialog} from './clash-view.js';
import {SETTINGS_KEY,readJSON} from './arcade-model.js';

const reduced=()=>document.documentElement.dataset.motion==='reduced';
const TURN_TIME=90;
let audio=null;
function sound(kind){
 try{
  const vol=(readJSON(localStorage,SETTINGS_KEY)?.volume??1)*.2;if(vol<=.001)return;audio??=new AudioContext();if(audio.state==='suspended')audio.resume();
  const t=audio.currentTime,out=audio.createGain();out.gain.value=vol;out.connect(audio.destination);
  const tone=(f,at,len,type='sine',g=.5,to=f)=>{const o=audio.createOscillator(),e=audio.createGain();o.type=type;o.frequency.setValueAtTime(f,t+at);o.frequency.exponentialRampToValueAtTime(to,t+at+len);e.gain.setValueAtTime(0,t+at);e.gain.linearRampToValueAtTime(g,t+at+.01);e.gain.exponentialRampToValueAtTime(.001,t+at+len);o.connect(e);e.connect(out);o.start(t+at);o.stop(t+at+len+.05);};
  ({card:()=>tone(520,0,.07,'triangle',.4,760),energy:()=>{tone(660,0,.12,'sine',.45,990);tone(1320,.07,.16,'sine',.3);},hit:()=>{tone(170,0,.18,'sawtooth',.5,60);tone(90,0,.22,'square',.3,40);},ko:()=>{tone(300,0,.5,'sawtooth',.4,50);tone(120,.05,.5,'square',.25,35);},
   heal:()=>{tone(620,0,.16,'sine',.35);tone(830,.09,.2,'sine',.35);},coin:()=>{for(let i=0;i<4;i++)tone(1500+i%2*300,i*.09,.06,'triangle',.25);},evolve:()=>[392,523,659,880].forEach((f,i)=>tone(f,i*.08,.3,'triangle',.4)),turn:()=>{tone(523,0,.12,'triangle',.4);tone(784,.1,.2,'triangle',.4);},
   win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.11,.4,'triangle',.45)),lose:()=>[392,349,311,262].forEach((f,i)=>tone(f,i*.18,.4,'triangle',.35)),no:()=>tone(200,0,.12,'square',.2,150)})[kind]?.();
 }catch{}
}

/**
 * Opens the battle screen. Options: state, me (0 or 1), names, flair (Map of card id to variant flags for your cards),
 * computer(s): the opponent's next action or null, send(x): tells the friend about your action, timed: use the turn timer, faces: a card id for each player's side of the opening splash,
 * onOver(state, screen), onClose().
 */
export function openBattle({state:s,me,names,flair=new Map(),computer=null,send=null,timed=false,faces=null,onOver,onClose}){
 const foe=1-me,root=el('div','cl-match'),board=el('div','cl-board'),nodes=new Map(),inbox=[];
 let wake=null,shown=structuredClone(s),busy=true,aim=null,closed=false,setup=null,sureEnd=false,turnAt=Date.now(),log=[],drag=null,suppress=0;
 root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');root.setAttribute('aria-label','Card Clash battle against '+names[foe]);root.tabIndex=-1;
 const stats={damage:0,best:0,ko:0};let striker=null;
 const buzz=ms=>{if(!reduced())try{navigator.vibrate?.(ms);}catch{}};
 const wait=ms=>new Promise(r=>setTimeout(r,closed?0:reduced()?Math.min(ms,ms>500?ms*.6:40):ms));
 const q=c=>board.querySelector(c);

 // ---------- Layout ----------
 const side=who=>{const bar=el('div','cl-bar cl-bar-'+who),name=el('strong','',names[who==='foe'?foe:me]),points=el('span','cl-pips'),hand=el('span','cl-mini-stat'),deck=el('span','cl-mini-stat');for(let i=0;i<POINTS_TO_WIN;i++)points.append(el('i'));bar.append(name,points,hand,deck);return {bar,points,hand,deck};};
 const foeBar=side('foe'),myBar=side('me'),area=(cls,label)=>{const a=el('div',cls);if(label)a.setAttribute('aria-label',label);return a;};
 const foeBench=area('cl-bench cl-foe-bench','Opponent’s Bench'),foeActive=area('cl-active cl-foe-active','Opponent’s Active Fighter'),myActive=area('cl-active cl-my-active','Your Active Fighter'),myBench=area('cl-bench cl-my-bench','Your Bench'),hand=area('cl-hand','Your hand');
 const middle=el('div','cl-middle'),place=btn('','cl-place',()=>shown.place&&inspect(shown.place.id)),turnText=el('span','cl-turn'),clock=el('span','cl-clock');middle.append(place,turnText,clock);
 const zone=el('div','cl-zone'),next=el('span','cl-next'),orb=btn('','cl-orb'),end=btn('End turn','cl-end',()=>endTurn());end.title='End turn (E)';zone.append(next,orb,end);
 const foeZone=el('div','cl-foe-zone'),tools=el('div','cl-tools'),quit=btn('Leave','cl-tool',()=>leave()),history=btn('Log','cl-tool',()=>showLog());tools.append(quit,history);
 const hint=el('div','cl-hint');hint.setAttribute('role','status');const cancel=btn('Cancel','cl-cancel',()=>stopAim());cancel.hidden=true;const hintText=el('span');hint.append(hintText,cancel);
 const fx=el('div','cl-fx');fx.setAttribute('aria-hidden','true');const live=el('div','cl-live');live.setAttribute('role','log');live.setAttribute('aria-live','polite');
 board.append(foeBar.bar,foeBench,foeActive,middle,myActive,myBench,myBar.bar,hand,zone,foeZone,tools,hint,fx);root.append(board,live);
 document.body.append(root);document.documentElement.classList.add('cl-playing');root.focus({preventScroll:true});
 orb.onclick=()=>{if(performance.now()<suppress)return;if(!mine()||!s.players[me].now)return;startAim(team(s.players[me]).map(f=>f.u),'Attach '+TYPES[s.players[me].now].name+' Energy to…',on=>choose({t:'energy',on}));};

 const mine=()=>!busy&&!closed&&s.phase!=='over'&&waitingOn(s).includes(me);
 const myTurn=()=>mine()&&s.phase==='main'&&!s.pending.length&&s.cur===me;
 function say(text){log.push(text);const p=el('p','',text);live.append(p);while(live.children.length>8)live.firstChild.remove();}
 function toast(text){sound('no');const t=el('div','cl-toast',text);board.append(t);setTimeout(()=>t.remove(),2200);}
 const nameOf=(st,u)=>{const f=findFighter(st,u);return f?BATTLE[f.f.id].name:'A Fighter';};

 // ---------- Drawing ----------
 /** Rolls an HP number to its new value instead of jumping. */
 function roll(node,to){
  const from=node._v;node._v=to;cancelAnimationFrame(node._r);if(from===undefined||from===to||reduced()||document.hidden){node.textContent=to;return;}
  const t0=performance.now(),step=t=>{const k=Math.max(0,Math.min(1,(t-t0)/340));node.textContent=k<1?Math.round((from+(to-from)*k)/10)*10:to;if(k<1)node._r=requestAnimationFrame(step);};node._r=requestAnimationFrame(step);
 }
 /** Little squares of color flying out of a Fighter. */
 function sparks(u,color,count=9){
  const n=nodes.get(u);if(!n?.isConnected||reduced())return;const r=n.getBoundingClientRect(),b=board.getBoundingClientRect(),box=el('div','cl-sparks');box.style.cssText=`left:${r.left-b.left+r.width/2}px;top:${r.top-b.top+r.height*.36}px;--c:${color}`;
  for(let i=0;i<count;i++){const s=el('i'),a=(i+Math.random()*.7)/count*6.283,d=r.width*(.5+Math.random()*.55);s.style.cssText=`--x:${Math.cos(a)*d}px;--y:${Math.sin(a)*d}px;--s:${4+Math.random()*6}px;--r:${Math.random()*240}deg`;box.append(s);}
  fx.append(box);setTimeout(()=>box.remove(),700);
 }
 /** Sends an Energy from one spot on the board to a Fighter. */
 async function fly(from,u,type){
  const n=nodes.get(u);if(!n?.isConnected||!from?.isConnected||reduced())return;const a=from.getBoundingClientRect(),z=n.getBoundingClientRect(),b=board.getBoundingClientRect(),g=el('div','cl-fly');g.append(energy(type));
  g.style.left=a.left-b.left+a.width/2+'px';g.style.top=a.top-b.top+a.height/2+'px';fx.append(g);const dx=z.left+z.width/2-a.left-a.width/2,dy=z.top+z.height*.8-a.top-a.height/2;
  g.animate([{transform:'translate(-50%,-50%)'},{transform:`translate(calc(-50% + ${dx*.5}px),calc(-50% + ${dy*.5-34}px)) scale(1.2)`,offset:.5},{transform:`translate(calc(-50% + ${dx}px),calc(-50% + ${dy}px)) scale(.55)`}],{duration:270,easing:'ease-in',fill:'forwards'});await wait(250);g.remove();
 }
 function token(f){
  let n=nodes.get(f.u);
  if(!n){n=btn('','cl-token');n.dataset.u=f.u;n.append(el('span','cl-token-art'),el('span','cl-token-name'),el('span','cl-token-hp'),el('span','cl-token-bar'),el('span','cl-token-e'),el('span','cl-token-status'),el('span','cl-token-tool'));n.querySelector('.cl-token-bar').append(el('i'));n.onclick=()=>tapToken(Number(n.dataset.u));nodes.set(f.u,n);}
  const c=BATTLE[f.id];if(n.dataset.id!==f.id){n.dataset.id=f.id;n.querySelector('.cl-token-art').replaceChildren(artBox(f.id));n.querySelector('.cl-token-name').textContent=c.name;n.style.setProperty('--tc',TYPES[c.type].color);n.classList.toggle('cl-apex',c.points>1);}
  return n;
 }
 function paintToken(f,st){
  const n=token(f),max=maxHp(st,f),left=hpLeft(st,f),c=BATTLE[f.id];const badge=n.querySelector('.cl-token-hp');roll(badge,left);badge.classList.toggle('low',left<=max*.25);const bar=n.querySelector('.cl-token-bar i');bar.style.width=left/max*100+'%';bar.className=left<=max*.25?'low':left<=max*.5?'mid':'';
  const e=n.querySelector('.cl-token-e');if(e.dataset.k!==f.e.join('')){e.dataset.k=f.e.join('');e.replaceChildren(...f.e.map(t=>energy(t)));}
  const st2=n.querySelector('.cl-token-status'),list=[f.psn&&'psn',f.brn&&'brn',f.mind].filter(Boolean);st2.replaceChildren(...list.map(k=>{const x=el('b','st-'+k,STATUS[k]);return x;}));n.classList.toggle('cl-asleep',f.mind==='slp');
  const tool=n.querySelector('.cl-token-tool');tool.hidden=!f.tool;if(f.tool&&tool.dataset.id!==f.tool.id){tool.dataset.id=f.tool.id;tool.replaceChildren(artBox(f.tool.id));}
  n.setAttribute('aria-label',c.name+', '+left+' of '+max+' HP, '+(f.e.length?f.e.map(t=>TYPES[t].name).join(', ')+' Energy':'no Energy')+(list.length?', '+list.map(k=>STATUS[k]).join(', '):'')+(f.tool?', holding '+BATTLE[f.tool.id].name:''));
  return n;
 }
 const slot=()=>el('span','cl-slot');
 function fill(box,list,size){const want=[...list];while(want.length<size)want.push(slot());box.replaceChildren(...want);}
 function handCard(c){let n=nodes.get(c.u);if(!n||!n.classList.contains('cl-card')){n=battleCard(c.id,{flags:flair.get(c.id)||0,onClick:()=>{if(performance.now()>suppress)tapHand(c.u);}});n.dataset.u=c.u;n.addEventListener('pointerdown',e=>grab(e,c.u,n));nodes.set(c.u,n);}return n;}
 /** Draws a moment of the battle. Cards that changed place glide to their new spot. */
 function draw(st){
  shown=st;const before=new Map();if(!reduced())for(const [u,n]of nodes)if(n.isConnected)before.set(u,n.getBoundingClientRect());
  const a=st.players[me],b=st.players[foe],showFoe=st.phase!=='setup';
  // A card that evolves keeps the spot of the card under it.
  for(const f of [...team(a),...team(b)])if(!nodes.has(f.u)||nodes.get(f.u).classList.contains('cl-card'))for(const x of f.under)if(nodes.get(x.u)?.classList.contains('cl-token')){const n=nodes.get(x.u);nodes.delete(x.u);nodes.set(f.u,n);n.dataset.u=f.u;if(before.has(x.u))before.set(f.u,before.get(x.u));}
  for(const f of [...team(a),...team(b)])if(nodes.get(f.u)?.classList.contains('cl-card'))nodes.delete(f.u);
  if(setup&&st.phase==='setup'&&!a.ready){const pick=u=>{const c=a.hand.find(x=>x.u===u);return paintToken({u:-u,id:c.id,under:[],dmg:0,e:[],tool:null},st);};fill(myActive,setup.active?[pick(setup.active)]:[],1);fill(myBench,setup.bench.map(pick),BENCH);}
  else{fill(myActive,a.active?[paintToken(a.active,st)]:[],1);fill(myBench,a.bench.map(f=>paintToken(f,st)),BENCH);}
  const hidden=()=>{const h=el('span','cl-back');return h;};
  if(showFoe){fill(foeActive,b.active?[paintToken(b.active,st)]:[],1);fill(foeBench,b.bench.map(f=>paintToken(f,st)),BENCH);}else{fill(foeActive,b.ready?[hidden()]:[],1);fill(foeBench,b.ready?b.bench.map(hidden):[],BENCH);}
  const placed=setup&&st.phase==='setup'?[setup.active,...setup.bench]:[],cards=a.hand.filter(c=>!placed.includes(c.u));hand.style.setProperty('--n',cards.length);hand.replaceChildren(...cards.map((c,i)=>{const n=handCard(c);n.style.setProperty('--i',i-(cards.length-1)/2);return n;}));
  for(const [bar,p]of [[myBar,a],[foeBar,b]]){[...bar.points.children].forEach((x,i)=>x.classList.toggle('on',i<p.points));bar.points.setAttribute('aria-label',p.points+' of '+POINTS_TO_WIN+' points');bar.points.setAttribute('role','img');bar.hand.textContent=p.hand.length+(p.hand.length===1?' card':' cards');bar.deck.textContent='Deck '+p.deck.length;}
  if(place.dataset.id!==(st.place?.id||'')){place.dataset.id=st.place?.id||'';place.replaceChildren(...(st.place?[artBox(st.place.id),el('span','',BATTLE[st.place.id].name)]:[]));place.hidden=!st.place;place.setAttribute('aria-label',st.place?'Place in play: '+BATTLE[st.place.id].name+'. '+supportText(BATTLE[st.place.id]):'');}
  turnText.textContent=st.phase==='setup'?'Set up':st.phase==='over'?'':(st.cur===me?'Your turn':names[foe]+'’s turn')+' · '+Math.min(st.turn,TURN_LIMIT)+'/'+TURN_LIMIT;
  turnText.classList.toggle('cl-last',st.phase==='main'&&st.turn>TURN_LIMIT-6);
  if(a.active)board.style.setProperty('--mine',TYPES[BATTLE[a.active.id].type].color);if(b.active&&showFoe)board.style.setProperty('--theirs',TYPES[BATTLE[b.active.id].type].color);
  board.classList.toggle('cl-mine',st.phase==='main'&&st.cur===me);board.dataset.phase=st.phase;
  const now=a.now;orb.style.visibility=now?'':'hidden';orb.disabled=!now;if(now&&orb.dataset.t!==now){orb.dataset.t=now;orb.replaceChildren(energy(now));}if(!now)orb.dataset.t='';orb.setAttribute('aria-label',now?'Attach '+TYPES[now].name+' Energy':'No Energy');
  next.replaceChildren(el('small','','Next'),energy(a.next));foeZone.replaceChildren(...(b.now&&showFoe?[energy(b.now)]:[]),el('small','','Next'),energy(b.next));
  for(const [u,n]of nodes){if(!n.isConnected){if(!findFighter(st,u)&&!a.hand.some(c=>c.u===u))nodes.delete(u);continue;}
   const was=before.get(u);if(reduced())continue;const is=n.getBoundingClientRect();
   if(was){const dx=was.left-is.left,dy=was.top-is.top;if(Math.abs(dx)+Math.abs(dy)>3)n.animate([{translate:dx+'px '+dy+'px'},{translate:'0 0'}],{duration:260,easing:'cubic-bezier(.2,.8,.3,1)'});}
   else if(n.classList.contains('cl-card')){const from=myBar.deck.getBoundingClientRect();n.animate([{translate:from.left-is.left+'px '+(from.top-is.top)+'px',scale:.25,opacity:0},{opacity:1,offset:.3},{translate:'0 0',scale:1,opacity:1}],{duration:340,easing:'cubic-bezier(.2,.8,.3,1)'});}
   else n.animate([{scale:.6,opacity:0},{scale:1,opacity:1}],{duration:240,easing:'ease-out'});}
  paintControls();
 }
 /** What can be done right now: glowing cards, the End turn button and the hint line. */
 function paintControls(){
  const turn=myTurn();for(const c of s.players[me].hand){const n=nodes.get(c.u);if(n?.classList.contains('cl-card'))n.classList.toggle('cl-can',turn&&!aim&&playable(s,me,c).ok||mine()&&s.phase==='setup'&&isBasic(c.id));}
  const ready=turn&&BATTLE[s.players[me].active.id].attacks.some((a,i)=>!attackProblem(s,me,i));myActive.firstChild?.classList.toggle('cl-ready',!!ready&&!aim);
  for(const f of turn?team(s.players[me]):[])nodes.get(f.u)?.classList.toggle('cl-has-ability',abilityUse(s,me,f).ok);if(!turn)for(const n of board.querySelectorAll('.cl-has-ability'))n.classList.remove('cl-has-ability');
  orb.classList.toggle('cl-can',turn&&!aim);
  if(s.phase==='setup'&&!s.players[me].ready){end.textContent='Ready';end.disabled=busy||!setup?.active;end.className='cl-end cl-go';}
  else{end.textContent=sureEnd?'Skip attack?':'End turn';end.disabled=!turn;end.className='cl-end'+(turn&&!ready?' cl-go':'')+(sureEnd?' cl-sure':'');}
  for(const n of board.querySelectorAll('.cl-token')){n.classList.toggle('cl-target',!!aim?.on.includes(Number(n.dataset.u)));n.classList.toggle('cl-dim',!!aim&&!aim.on.includes(Number(n.dataset.u)));}
  cancel.hidden=!aim||aim.forced;hintText.textContent=aim?aim.text:!mine()?(s.phase==='over'?'':busy?'':'Waiting for '+names[foe]+'…'):s.phase==='setup'?(setup.active?'Add up to 3 more Basics to your Bench, then press Ready.':'Tap a Basic Fighter to put it in the Active spot.'):ready?'Tap your Active Fighter to attack.':s.players[me].now?'Drag your Energy onto a Fighter, or tap it.':'';
  hint.hidden=!hintText.textContent;
 }

 // ---------- Choosing ----------
 function startAim(on,text,then,forced=false){aim={on,text,then,forced};paintControls();if(document.activeElement===document.body||document.activeElement===root)nodes.get(on[0])?.focus({preventScroll:true});}
 function stopAim(){if(!aim||aim.forced)return;aim=null;paintControls();}
 function choose(x){aim=null;sureEnd=false;if(!mine())return;busy=true;paintControls();inbox.push({p:me,x});wake?.();}
 function tapToken(u){
  if(performance.now()<suppress)return;
  if(aim){if(aim.on.includes(u)){const then=aim.then;aim=null;then(u);}else toast('Pick one of the glowing Fighters.');return;}
  if(u<0){if(mine()&&setup){if(setup.active===-u)setup.active=setup.bench.shift()||null;else setup.bench=setup.bench.filter(x=>x!==-u);sound('card');draw(s);}return;}
  const f=findFighter(shown,u);if(f)inspectFighter(u);
 }
 function tapHand(u){
  if(aim)return stopAim();const c=s.players[me].hand.find(x=>x.u===u);if(!c)return;
  if(s.phase==='setup'&&setup&&mine()){if(!isBasic(c.id))return inspect(c.id,'Only Basic Fighters can be set up.');addSetup(u);return;}
  const can=playable(s,me,c);inspect(c.id,busy?'Hold on a moment…':can.why,can.ok&&!busy?{label:BATTLE[c.id].kind==='fighter'?BATTLE[c.id].stage?'Evolve':'Put on Bench':'Play',go:()=>playCard(u)}:null);
 }
 function addSetup(u){if(!setup.active)setup.active=u;else if(setup.bench.length<BENCH)setup.bench.push(u);else return toast('Your Bench is full.');sound('card');draw(s);}
 function playCard(u,on=null){
  const c=s.players[me].hand.find(x=>x.u===u),can=c&&playable(s,me,c);if(!can?.ok)return toast(can?.why||'You can’t play that now.');
  if(!can.on)return choose({t:'play',u});if(on!=null&&can.on.includes(on))return choose({t:'play',u,on});if(on==null&&can.on.length===1&&BATTLE[c.id].kind==='fighter')return choose({t:'play',u,on:can.on[0]});
  startAim(can.on,'Use '+BATTLE[c.id].name+' on…',to=>choose({t:'play',u,on:to}));
 }
 function useAttack(i){
  const on=attackTargets(s,me,i),a=BATTLE[s.players[me].active.id].attacks[i];if(!on)return choose({t:'attack',i});
  const k=x=>a.fx.some(e=>e.k===x);
  if(k('any'))return startAim(on,a.name+': pick who to hit',u=>choose({t:'attack',i,on:u}));if(k('snipe'))return startAim(on,a.name+': pick a Benched Fighter to hit too',u=>choose({t:'attack',i,on:u}));
  // Switching afterwards is up to you: tapping your own Active Fighter stays put.
  startAim([s.players[me].active.u,...on],a.name+': pick who comes in after, or tap your Active Fighter to stay',u=>choose(u===s.players[me].active.u?{t:'attack',i}:{t:'attack',i,on:u}));
 }
 function endTurn(){
  if(!mine())return;if(s.phase==='setup'){if(!setup?.active)return;const x={t:'setup',active:setup.active,bench:setup.bench};return choose(x);}
  if(!myTurn())return;const ready=BATTLE[s.players[me].active.id].attacks.some((a,i)=>!attackProblem(s,me,i));if(ready&&!sureEnd){aim=null;sureEnd=true;paintControls();setTimeout(()=>{if(sureEnd){sureEnd=false;paintControls();}},3000);return;}choose({t:'end'});
 }

 // ---------- Looking closer ----------
 let sheet=null;
 function openSheet(id,flags,extra){sheet?.close();const d=sheet=dialog('cl-sheet',BATTLE[id].name);d.append(battleCard(id,{flags}),extra);const x=btn('×','dialog-close cl-x',()=>d.close());x.setAttribute('aria-label','Close');d.append(x);d.addEventListener('close',()=>{if(sheet===d)sheet=null;});root.append(d);d.showModal();return d;}
 function inspect(id,note='',action=null){const box=el('div','cl-actions');if(note)box.append(el('p','cl-note',note));if(action)box.append(btn(action.label,'primary cl-big',()=>{sheet?.close();action.go();}));openSheet(id,flair.get(id)||0,box);}
 function inspectFighter(u){
  const {p,f}=findFighter(shown,u),c=BATTLE[f.id],box=el('div','cl-actions'),own=p===me,turn=own&&myTurn(),front=s.players[p].active===findFighter(s,u)?.f,st=el('div','cl-state');
  st.append(el('strong','',hpLeft(shown,f)+' / '+maxHp(shown,f)+' HP'));const e=el('span','cl-cost');e.append(...(f.e.length?f.e.map(t=>energy(t)):[el('small','','No Energy yet')]));st.append(e);for(const k of [f.psn&&'psn',f.brn&&'brn',f.mind].filter(Boolean))st.append(el('b','cl-chip st-'+k,STATUS[k]));box.append(st);
  if(f.tool)box.append(el('p','cl-note',BATTLE[f.tool.id].name+': '+supportText(BATTLE[f.tool.id])));
  const live=findFighter(s,u)?.f;
  if(own&&live&&front){
   c.attacks.forEach((a,i)=>{const why=turn?attackProblem(s,me,i):'',b=btn('','cl-act cl-act-attack',()=>{sheet?.close();useAttack(i);}),cost=el('span','cl-cost');cost.append(...a.cost.map(t=>energy(t)));
    const target=s.players[foe].active,d=target?attackDamage(s,me,live,a,target):a.dmg,copy=el('span','cl-act-copy');copy.append(el('b','',a.name),el('small','',why||(target&&BATTLE[target.id].weak===c.type?'Hits a weakness! ':'')+attackText(a)));
    b.append(cost,copy,el('strong','',d+(a.fx.some(x=>x.k==='coins')?'×':'')));b.disabled=!turn||!!why;box.append(b);});
  }
  if(own&&live&&c.ability&&ACTIVE_ABILITIES.has(c.ability.fx)){const use=turn?abilityUse(s,me,live):{ok:false,why:''},b=btn('','cl-act cl-act-ability',()=>{sheet?.close();if(use.on)startAim(use.on,c.ability.name+': pick a Fighter',on=>choose({t:'ability',u,on}));else choose({t:'ability',u});}),copy=el('span','cl-act-copy');copy.append(el('b','',c.ability.name),el('small','',use.why||abilityText(c)));b.append(copy);b.disabled=!use.ok;box.append(b);}
  if(own&&live&&front){const why=turn?retreatProblem(s,me):'',cost=retreatCost(s,me),b=btn('','cl-act',()=>{sheet?.close();startAim(s.players[me].bench.map(x=>x.u),'Who comes in?',to=>choose({t:'retreat',to}));}),copy=el('span','cl-act-copy');copy.append(el('b','','Retreat'),el('small','',why||(cost?'Discards '+cost+' Energy':'Free')));b.append(copy);b.disabled=!turn||!!why;box.append(b);}
  openSheet(f.id,own?flair.get(f.id)||0:0,box);
 }
 function showLog(){const d=dialog('cl-log','Battle log'),list=el('ol');for(const t of [...log].reverse())list.append(el('li','',t));const x=btn('×','dialog-close cl-x',()=>d.close());x.setAttribute('aria-label','Close');d.append(el('h2','','Battle log'),log.length?list:el('p','','Nothing has happened yet.'),x);root.append(d);d.showModal();}
 function leave(){
  if(s.phase==='over')return close();const d=dialog('cl-ask','Leave the battle');d.append(el('h2','','Give up this battle?'),el('p','','It counts as a loss.'));const row=el('div','cl-ask-row');row.append(btn('Keep playing','secondary-action',()=>d.close()),btn('Give up','primary',()=>{d.close();inbox.push({p:me,x:{t:'concede'}});wake?.();}));d.append(row);root.append(d);d.showModal();
 }
 const keys=e=>{if(e.key==='Escape'&&!root.querySelector('dialog[open]')){e.preventDefault();if(aim&&!aim.forced)stopAim();else leave();}
  if(e.key.toLowerCase()==='e'&&!e.repeat&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!root.querySelector('dialog[open]')&&!end.disabled&&s.phase==='main'){e.preventDefault();endTurn();}
  if(e.key==='Tab'&&!root.querySelector('dialog[open]')){const all=[...board.querySelectorAll('button')].filter(b=>!b.disabled&&b.offsetParent),first=all[0],last=all.at(-1);if(!all.length)return;if(e.shiftKey&&(document.activeElement===first||document.activeElement===root)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};
 // On the page, not the battle: focus falls back to the page when the card you used leaves the board.
 document.addEventListener('keydown',keys);

 // ---------- Dragging ----------
 function grab(e,u,node){if(e.button!==0||aim)return;drag={u,node,x:e.clientX,y:e.clientY,ghost:null,id:e.pointerId,kind:'card'};}
 orb.addEventListener('pointerdown',e=>{if(e.button===0&&!aim)drag={node:orb,x:e.clientX,y:e.clientY,ghost:null,id:e.pointerId,kind:'energy'};});
 const move=e=>{
  if(!drag||e.pointerId!==drag.id)return;
  if(!drag.ghost){
   if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<9)return;if(!mine()){drag=null;return;}
   if(drag.kind==='card'){const c=s.players[me].hand.find(x=>x.u===drag.u);if(!c){drag=null;return;}if(s.phase==='setup'){if(!isBasic(c.id)){drag=null;return;}drag.on=null;}else{const can=playable(s,me,c);if(!can.ok){drag=null;toast(can.why);suppress=performance.now()+300;return;}drag.on=can.on;}}
   else{if(!myTurn()||!s.players[me].now){drag=null;return;}drag.on=team(s.players[me]).map(f=>f.u);}
   const r=drag.node.getBoundingClientRect();drag.ghost=drag.node.cloneNode(true);drag.ghost.className+=' cl-ghost';drag.ghost.style.width=r.width+'px';drag.ghost.style.height=r.height+'px';drag.w=r.width;drag.h=r.height;root.append(drag.ghost);drag.node.classList.add('cl-lifted');
   if(drag.on)for(const n of board.querySelectorAll('.cl-token')){const ok=drag.on.includes(Number(n.dataset.u));n.classList.toggle('cl-target',ok);n.classList.toggle('cl-dim',!ok);}
   try{root.setPointerCapture(e.pointerId);}catch{}
  }
  e.preventDefault();drag.ghost.style.transform=`translate(${e.clientX-drag.w/2}px,${e.clientY-drag.h*.6}px)`;
  const over=under(e);if(over!==drag.over){drag.over?.classList.remove('cl-over');over?.classList.add('cl-over');drag.over=over;}
 };
 const under=e=>{for(const n of document.elementsFromPoint(e.clientX,e.clientY)){const t=n.closest?.('.cl-token');if(t&&drag.on?.includes(Number(t.dataset.u)))return t;}return null;};
 const drop=e=>{
  if(!drag||e.pointerId!==drag.id)return;const d=drag;if(!d.ghost){drag=null;return;}const over=e.type==='pointerup'?under(e):null;drag=null;suppress=performance.now()+250;d.ghost.remove();d.node.classList.remove('cl-lifted');for(const n of board.querySelectorAll('.cl-over'))n.classList.remove('cl-over');
  const outside=e.clientY<hand.getBoundingClientRect().top;
  if(e.type==='pointerup'&&mine()){
   if(d.kind==='energy'){if(over)return choose({t:'energy',on:Number(over.dataset.u)});}
   else if(s.phase==='setup'){if(outside)return addSetup(d.u);}
   else if(d.on){if(over)return choose({t:'play',u:d.u,on:Number(over.dataset.u)});if(outside&&d.on.length===1)return choose({t:'play',u:d.u,on:d.on[0]});}
   else if(outside)return choose({t:'play',u:d.u});
  }
  paintControls();
 };
 root.addEventListener('pointermove',move);root.addEventListener('pointerup',drop);root.addEventListener('pointercancel',drop);

 // ---------- Showing what happened ----------
 function float(u,text,cls){const n=nodes.get(u);if(!n?.isConnected)return;const r=n.getBoundingClientRect(),b=board.getBoundingClientRect(),x=el('b','cl-float '+cls,text);x.style.left=r.left-b.left+r.width/2+'px';x.style.top=r.top-b.top+r.height*.35+'px';fx.append(x);setTimeout(()=>x.remove(),1100);}
 async function banner(text,cls='',ms=850){const b=el('div','cl-banner '+cls,text);fx.append(b);await wait(ms);b.remove();}
 async function coins(list,p){sound('coin');const box=el('div','cl-coins');box.append(el('small','',(p===me?'You flip':names[p]+' flips')+(list.length>1?' '+list.length+' coins':' a coin')));const row=el('div');for(const h of list){const c=el('span','cl-coin'+(h?' heads':' tails'));c.append(el('i','',h?'★':'✕'));row.append(c);}box.append(row);fx.append(box);await wait(720);if(list.some(Boolean))sound('heal');box.append(el('strong','',list.length>1?list.filter(Boolean).length+' heads':list[0]?'Heads':'Tails'));await wait(620);box.remove();}
 async function showCard(id,text){const box=el('div','cl-show');box.append(battleCard(id),el('small','',text));fx.append(box);await wait(1050);box.remove();}
 /** Animates one event. `st` is the battle right after it. */
 async function show(e,st){
  const who=e.p===me?'You':names[e.p];
  if(e.k==='coin'){say((e.p===me?'You flip ':who+' flips ')+(e.heads?'heads.':'tails.'));await coins([e.heads],e.p);}
  else if(e.k==='coins'){say((e.p===me?'You get ':who+' gets ')+e.list.filter(Boolean).length+' heads from '+e.list.length+' coins.');await coins(e.list,e.p);}
  else if(e.k==='begin'){await banner(e.first===me?'You go first':names[foe]+' goes first','',1100);}
  else if(e.k==='turn'){turnAt=Date.now();say(e.p===me?'Your turn.':names[foe]+'’s turn.');draw(st);if(e.p===me)sound('turn');const left=TURN_LIMIT-st.turn+1;striker=null;await banner(e.p===me?'Your turn':names[foe]+'’s turn',e.p===me?'cl-b-me':'cl-b-foe',750);if(left===6)await banner('Six turns left','cl-b-last',900);}
  else if(e.k==='play'){const c=BATTLE[e.id];say((e.p===me?'You play ':who+' plays ')+c.name+'.');sound('card');if(c.kind!=='fighter'&&e.p!==me)await showCard(e.id,names[foe]+' plays '+c.name);}
  else if(e.k==='energy'){const who=findFighter(st,e.u)?.p;if(who!==undefined&&shown.players[who].now&&!st.players[who].now)await fly(who===me?orb:foeZone.firstChild,e.u,e.t);draw(st);sound('energy');sparks(e.u,TYPES[e.t].color,6);nodes.get(e.u)?.animate([{filter:'brightness(1.8)'},{filter:'brightness(1)'}],{duration:350});await wait(230);}
  else if(e.k==='attack'){say(nameOf(shown,e.u)+' uses '+e.name+'.');const n=nodes.get(e.u),by=findFighter(shown,e.u);striker=by?{p:e.p,type:BATTLE[by.f.id].type}:null;const b=el('div','cl-move',e.name);b.classList.add(e.p===me?'from-me':'from-foe');fx.append(b);await wait(520);n?.animate([{translate:'0 0'},{translate:'0 '+(e.p===me?'':'-')+'8%',offset:.3},{translate:'0 '+(e.p===me?'-':'')+'45%',offset:.6},{translate:'0 0'}],{duration:reduced()?1:380,easing:'ease-in'});await wait(230);setTimeout(()=>b.remove(),500);}
  else if(e.k==='hit'){sound('hit');say(nameOf(st,e.u)+' takes '+e.n+' damage.');float(e.u,'-'+e.n,'cl-f-hit'+(e.n>=100?' big':''));
   const was=findFighter(shown,e.u),hitter=striker;striker=null;if(was&&was.p!==me&&shown.cur===me){stats.damage+=e.n;stats.best=Math.max(stats.best,e.n);}
   sparks(e.u,TYPES[hitter?.type||'N'].color,e.n>=100?16:9);if(was&&hitter&&hitter.p!==was.p&&shown.players[was.p].active===was.f&&BATTLE[was.f.id].weak===hitter.type)setTimeout(()=>{if(!closed)float(e.u,'Weakness!','cl-f-weak');},120);
   if(e.n>=100){buzz(30);if(!reduced())board.animate([{translate:'0 0'},{translate:'5px -4px'},{translate:'-5px 3px'},{translate:'3px 2px'},{translate:'0 0'}],{duration:260});}draw(st);if(!reduced())nodes.get(e.u)?.animate([{translate:'0 0'},{translate:'-7px 3px'},{translate:'6px -3px'},{translate:'-4px 0'},{translate:'0 0'}],{duration:300});await wait(420);}
  else if(e.k==='heal'){sound('heal');say(nameOf(st,e.u)+' heals '+e.n+'.');float(e.u,'+'+e.n,'cl-f-heal');draw(st);await wait(330);}
  else if(e.k==='status'){striker=null;say(nameOf(st,e.u)+' is now '+STATUS[e.s]+'.');float(e.u,STATUS[e.s],'cl-f-st');draw(st);await wait(480);}
  else if(e.k==='cured'){say(nameOf(st,e.u)+' is no longer '+STATUS[e.s]+'.');float(e.u,'Better!','cl-f-heal');draw(st);await wait(350);}
  else if(e.k==='fizzle'){say('The attack fails.');float(e.u,e.why+'!','cl-f-st');await wait(600);}
  else if(e.k==='lose'){say(nameOf(st,e.u)+' loses '+TYPES[e.t].name+' Energy.');float(e.u,'-1 '+TYPES[e.t].name,'cl-f-st');draw(st);await wait(330);}
  else if(e.k==='ability'){say(nameOf(shown,e.u)+' uses '+e.name+'.');float(e.u,e.name,'cl-f-ab');await wait(520);}
  else if(e.k==='evolve'){draw(st);sound('evolve');sparks(e.u,TYPES[BATTLE[e.id].type].color,16);say('It evolves into '+BATTLE[e.id].name+'!');nodes.get(e.u)?.animate([{filter:'brightness(3) saturate(0)',scale:1.18},{filter:'brightness(1)',scale:1}],{duration:reduced()?1:520,easing:'ease-out'});await wait(480);}
  else if(e.k==='ko'){sound('ko');buzz(60);if(e.p!==me)stats.ko++;sparks(e.u,'#fff',14);say(BATTLE[e.id].name+' is Knocked Out. '+(e.p===me?names[foe]+' gets ':'You get ')+(e.points===1?'a point.':e.points+' points.'));const n=nodes.get(e.u);float(e.u,'KO','cl-f-ko');if(n&&!reduced()){n.animate([{opacity:1,scale:1,filter:'brightness(1)'},{opacity:1,scale:1.1,filter:'brightness(3)',offset:.35},{opacity:0,scale:.4,filter:'brightness(1)'}],{duration:520,fill:'forwards'});await wait(500);}draw(st);await wait(380);}
  else if(e.k==='switch'){draw(st);say(nameOf(st,e.u)+' steps in.');await wait(360);}
  else if(e.k==='draw'){draw(st);if(e.p===me)sound('card');await wait(e.p===me?200:80);}
  else if(e.k==='fetch'){draw(st);if(e.p===me){say('You get '+BATTLE[e.id].name+'.');await showCard(e.id,'Into your hand');}else say(names[foe]+' puts a Fighter into their hand.');}
  else if(e.k==='losecard'){say((e.p===me?'You lose':names[foe]+' loses')+' a card from hand.');draw(st);await wait(300);}
  else if(e.k==='peek'&&e.p===me){const box=el('div','cl-peek');box.append(el('small','',names[foe]+'’s hand'));const row=el('div');row.append(...e.cards.map(id=>battleCard(id)));box.append(e.cards.length?row:el('strong','','Empty!'));fx.append(box);await wait(2600);box.remove();}
 }
 async function apply(p,x){
  const queue=[];shown=structuredClone(s);act(s,p,x,e=>queue.push([e,structuredClone(s)]));busy=true;aim=null;sureEnd=false;
  // Everything recorded so far is an earlier moment than `s`, so nothing on screen gives away what comes next.
  for(const [e,st]of queue){if(closed)return;await show(e,st);}
  if(!closed)draw(s);
 }
 /** Both sides slide in, then part. */
 async function intro(){
  const box=el('div','cl-vs');for(const who of [foe,me]){const half=el('div',who===me?'cl-vs-me':'cl-vs-foe');half.style.setProperty('--tc',TYPES[BATTLE[faces[who]].type||'N'].color);half.append(artBox(faces[who]),el('strong','',names[who]));box.append(half);}
  box.append(el('b','','VS'));root.append(box);sound('turn');await wait(1150);box.classList.add('out');setTimeout(()=>box.remove(),320);
 }
 function confetti(){
  if(reduced())return;const box=el('div','cl-confetti'),colors=['#ffd34a','#ff6a8a','#6bd8ff','#7cf7a0','#c79bff'];box.setAttribute('aria-hidden','true');for(let i=0;i<54;i++){const p=el('i');p.style.cssText=`left:${Math.random()*100}%;--c:${colors[i%5]};--d:${Math.random()*.9}s;--t:${2+Math.random()*1.6}s;--w:${(Math.random()-.5)*160}px;--r:${360+Math.random()*900}deg`;box.append(p);}root.append(box);setTimeout(()=>box.remove(),5000);
 }
 async function run(){
  if(s.phase==='setup')setup={active:null,bench:[]};if(faces&&!reduced())await intro();draw(s);await wait(350);
  while(!closed&&s.phase!=='over'){
   const auto=computer?.(s);
   if(auto){if(s.phase!=='setup')await wait(auto.t==='end'?250:520);if(closed)return;await apply(foe,auto);continue;}
   busy=false;draw(s);
   if(s.pending.some(y=>y.p===me)&&!inbox.length&&!aim){const push=s.pending.find(y=>y.p===me).why==='push';startAim(s.players[me].bench.map(f=>f.u),push?'Your Active Fighter is being switched out. Who comes in?':'Choose your next Active Fighter',to=>choose({t:'promote',to}),true);}
   if(!inbox.length)await new Promise(r=>{wake=r;});wake=null;if(closed)return;const got=inbox.shift();if(!got)continue;busy=true;
   if(got.end){s.phase='over';s.winner=got.end.winner;s.why=got.end.why;s.pending=[];break;}
   try{const own=got.p===me;if(own)send?.(got.x);if(own&&got.x.t==='setup')setup=null;await apply(got.p,got.x);}
   catch(e){if(got.p===me)toast(e.message);else{s.phase='over';s.winner=-1;s.why='broken';}}
  }
  if(closed)return;busy=true;aim=null;sheet?.close();draw(s);clearInterval(ticker);sound(s.winner===me?'win':'lose');if(s.winner===me){confetti();buzz([40,60,40]);}say(s.winner===me?'You win!':s.winner<0?'It’s a tie.':names[foe]+' wins.');await wait(500);if(!closed)onOver(s,screen);
 }
 // The turn timer only runs against friends. When it's up, the game makes a simple choice for you.
 const ticker=setInterval(()=>{
  if(!timed||s.phase==='over'){clock.textContent='';return;}const left=Math.max(0,TURN_TIME-Math.floor((Date.now()-turnAt)/1000)),on=mine();clock.textContent=s.phase==='setup'||s.cur===me||on?left+'s':'';clock.classList.toggle('cl-late',left<=15);
  if(left>0||!on)return;sheet?.close();turnAt=Date.now()-(TURN_TIME-15)*1000;toast('Time’s up!');choose(s.phase==='setup'||s.pending.length?think(s,me,0):{t:'end'});
 },500);
 const screen={
  root,board,el,
  /** The friend's action, or the end of a match cut short: {end:{winner,why}}. */
  receive(x){inbox.push({p:foe,x});wake?.();},
  stop(winner,why){inbox.push({end:{winner,why}});wake?.();},
  notice(text){let n=q('.cl-away');if(!text){n?.remove();return;}if(!n){n=el('div','cl-away');board.append(n);}n.textContent=text;},
  /** The result panel. buttons: [[label, class, action], …] */
  result({title,text,tone,buttons}){root.querySelector('.cl-result')?.remove();const r=el('div','cl-result cl-'+tone),box=el('div','cl-result-box'),row=el('div','cl-ask-row');box.append(el('h2','',title));for(const t of [].concat(text))if(t)box.append(t instanceof Node?t:el('p','',t));const facts=el('dl','cl-facts');for(const [k,v]of [['Turns',s.turn],['Damage',stats.damage],['Best hit',stats.best],['Knockouts',stats.ko]]){const f=el('div');f.append(el('dt','',k),el('dd','',String(v)));facts.append(f);}box.append(facts);row.append(...buttons.map(([label,cls,go])=>btn(label,cls,go)));box.append(row);r.append(box);root.append(r);row.querySelector('.primary')?.focus();return box;},
  close
 };
 function close(){if(closed)return;closed=true;document.removeEventListener('keydown',keys);clearInterval(ticker);wake?.();root.remove();document.documentElement.classList.remove('cl-playing');onClose?.();}
 run();return screen;
}
