// The Casino: seven games of chance. Every result is rolled on the server
// (lib/profiles.mjs + casino-model.js). This page animates the result, then updates the balance.
import {account} from './account.js';
import {GAMES,MIN_BET,MAX_BET,REEL,WHEEL,WHEEL_TOTAL,PLINKO_ROWS,PLINKO_PAY,DICE_MIN,DICE_MAX,diceMult,ROULETTE_ORDER,ROULETTE_RED,ROULETTE_BETS,HORSES} from './casino-model.js';
import {shopItem,pfpSrc} from './rewards-model.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const button=(text,cls,action)=>{const b=el('button',cls,text);b.type='button';b.onclick=action;return b;};
const NS='http://www.w3.org/2000/svg';
const svg=(tag,attrs={},text)=>{const e=document.createElementNS(NS,tag);for(const k in attrs)e.setAttribute(k,attrs[k]);if(text!==undefined)e.textContent=text;return e;};
const n=v=>Math.floor(v).toLocaleString();
const reduced=()=>{const m=document.documentElement.dataset.motion;return m==='reduced'||(m!=='full'&&matchMedia('(prefers-reduced-motion: reduce)').matches);};
const speed=()=>reduced()?0.25:1;
const sleep=ms=>new Promise(r=>setTimeout(r,ms*speed()));
const anim=(node,frames,opts)=>node.animate(frames,{fill:'forwards',...opts,duration:Math.max(1,opts.duration*speed())}).finished;
const tween=(ms,step,ease=t=>t)=>new Promise(done=>{const d=Math.max(1,ms*speed()),t0=performance.now();const f=now=>{const t=Math.min(1,(now-t0)/d);step(ease(t),t);if(t<1)requestAnimationFrame(f);else done();};requestAnimationFrame(f);});
const easeOut=t=>1-(1-t)**3,easeInOut=t=>t<.5?4*t*t*t:1-(-2*t+2)**3/2;
const cosmetic=n=>Math.floor(Math.random()*n); // Only for decoration. Results always come from the server.

// Family Mode (Settings, and always on for Chromebooks) turns the Casino into the Prize Arcade.
const family=()=>document.documentElement.dataset.family==='on';
const FAMILY_NAMES={slots:'Fruit Reels',coin:'Coin Toss',dice:'Lucky Numbers',scratch:'Scratch & Match',roulette:'Color Wheel',horse:'Pony Race',rocket:'Rocket Launch'};
const gameName=g=>family()&&FAMILY_NAMES[g.id]||g.name;
const FAMILY_BLURBS={slots:'Three reels of fruit and friends. Pairs give your Tokens back, cherries double them, three crowns win a free theme.',coin:'Call heads or tails. Once in a blue moon it lands on its edge.',dice:'Pick a number from 1 to 100 and roll under it. Smaller numbers win more Tokens.',roulette:'Pick red or black, odd or even, then spin the color wheel. The green zero wins big.',horse:'Five ponies, one finish line. Cheer on the one you think will win.',rocket:'Pick how high to fly, then launch. If the rocket climbs past your mark, you win.'};
const gameBlurb=g=>family()&&FAMILY_BLURBS[g.id]||g.blurb;
let page=null,busy=false,shown=null,balanceText,signin,record,live;
const controls=[];

// ---------- Page ----------
export function renderCasino({root}){
 if(!page)page=build();
 root.replaceChildren(page);root.classList.add('casino-page');root.classList.toggle('family-arcade',family());
 sync();
}
/** Account changed (sign in, rewards, purchases). The balance waits while a round is animating. */
export function casinoAccountChanged(){if(page&&!busy)sync();}
// Switching Family Mode rebuilds the page (after any round in progress finishes).
let rebuild=false;
function familyChanged(){if(!page)return;if(busy){rebuild=true;return;}rebuild=false;const root=page.parentNode;page=null;controls.length=0;if(root)renderCasino({root});}
addEventListener('arcade-family-changed',familyChanged);

function build(){
 const wrap=el('div','casino');
 const head=el('header','hub-heading casino-heading'),copy=el('div');
 const marquee=el('p','casino-marquee');for(const word of family()?['P','R','I','Z','E','S']:['C','A','S','I','N','O'])marquee.append(el('span','',word));marquee.setAttribute('aria-hidden','true');
 copy.append(el('p','eyebrow',family()?'READY, SET, PLAY!':'FEELING LUCKY?'),el('h1','',family()?'Prize Arcade':'Casino'),el('p','hub-description',family()?'Use your Tokens on wheels, reels, Plinko, a claw machine and more to win even more Tokens. Some games hide rare prizes too: free themes and profile pictures.':'Spend Tokens on slots, wheels, Plinko and more for a chance to win them back with interest. Some games hide rare prizes too: free themes and profile pictures.'));
 const side=el('div','casino-head-side'),pill=el('span','token-pill casino-balance');pill.append(el('span','token-coin','◆'),balanceText=el('strong','','—'),el('span','',' Tokens'));pill.firstChild.setAttribute('aria-hidden','true');
 record=el('span','casino-record');side.append(pill,record);head.append(marquee,copy,side);wrap.append(head);
 signin=el('div','shop-signin casino-signin');
 const go=el('a','primary','Go to Profile');go.href='?view=profile';go.dataset.hubNav='profile';
 signin.append(el('strong','','Make a profile to play.'),el('span','','The '+(family()?'Prize Arcade':'Casino')+' uses the Tokens you earn from quests and achievements.'),go);wrap.append(signin);
 live=el('p','visually-hidden');live.setAttribute('aria-live','polite');wrap.append(live);
 const floor=el('div','casino-floor');
 for(const make of [slotsGame,wheelGame,plinkoGame,coinGame,diceGame,scratchGame,clawGame,rouletteGame,horseGame,rocketGame,chestGame,skeeGame])floor.append(make());
 wrap.append(floor);if(!family())wrap.append(reviews());
 return wrap;
}
function sync(){
 const p=account.state.profile;
 signin.hidden=!!p;
 setShown(p?p.tokens:null);
 record.textContent=p&&p.casino?.plays?n(p.casino.plays)+' plays · '+(p.casino.net>=0?'+':'−')+n(Math.abs(p.casino.net))+' net':'';
 for(const c of controls)c();
}
let countTimer=0;
function setShown(value,instant){
 cancelAnimationFrame(countTimer);
 if(value===null||shown===null||instant||reduced()){shown=value;balanceText.textContent=value===null?'—':n(value);return;}
 const from=shown,to=value;if(from===to)return;shown=to;
 const t0=performance.now(),pill=balanceText.parentNode;pill.classList.remove('up','down');void pill.offsetWidth;pill.classList.add(to>from?'up':'down');
 const f=now=>{const t=Math.min(1,(now-t0)/700);balanceText.textContent=n(from+(to-from)*easeOut(t));if(t<1)countTimer=requestAnimationFrame(f);};countTimer=requestAnimationFrame(f);
}

// ---------- Shared game frame ----------
function frame(g,stage,extra=[]){
 const card=el('article','casino-game casino-'+g.id),top=el('header','casino-game-head'),title=el('div');
 title.append(el('h2','',gameName(g)),el('p','',gameBlurb(g)));
 top.append(title);
 const status=el('p','casino-status');status.setAttribute('role','status');
 const bar=el('div','casino-controls');bar.append(...extra);
 card.append(top,stage,bar,status);
 const say=(text,tone='')=>{status.textContent=text;status.className='casino-status'+(tone?' '+tone:'');if(text)live.textContent=gameName(g)+': '+text;};
 return {card,say,bar};
}
function betInput(start=10){
 const wrap=el('div','casino-bet'),label=el('label','',family()?'Play':'Bet'),box=el('div','casino-bet-box'),input=el('input');
 input.type='number';input.min=MIN_BET;input.max=MAX_BET;input.step=1;input.value=start;input.inputMode='numeric';input.setAttribute('aria-label',(family()?'Play':'Bet')+' in Tokens');
 const id='bet-'+Math.random().toString(36).slice(2);input.id=id;label.htmlFor=id;
 const clamp=v=>Math.max(MIN_BET,Math.min(MAX_BET,Math.floor(Number(v)||MIN_BET)));
 const set=v=>{input.value=clamp(v);wrap.dispatchEvent(new Event('change'));};
 input.onchange=()=>set(input.value);
 box.append(el('span','token-coin','◆'),input);box.firstChild.setAttribute('aria-hidden','true');
 const chips=el('div','casino-chips');
 for(const [text,fn,aria] of [['½',v=>v/2,'Halve bet'],['2×',v=>v*2,'Double bet'],['Max',()=>Math.min(MAX_BET,account.state.profile?.tokens||MAX_BET),'Highest bet']]){const b=button(text,'casino-chip',()=>set(fn(clamp(input.value))));b.setAttribute('aria-label',aria);chips.append(b);}
 wrap.append(label,box,chips);
 return {node:wrap,get value(){return clamp(input.value);},inputs:[input,...chips.children]};
}
function playButton(text,cost){const b=button('','primary casino-play',null);b.append(el('span','',text));if(cost){const c=el('span','casino-cost');c.append(el('span','token-coin','◆'),document.createTextNode(' '+cost));c.firstChild.setAttribute('aria-hidden','true');b.append(c);}return b;}
/** Keeps a game's buttons in step with the balance and whether a round is running. */
function watch(btn,cost,others=[]){
 const update=()=>{const p=account.state.profile,c=typeof cost==='function'?cost():cost;btn.disabled=busy||!p||p.tokens<c;btn.title=!p?'Make a profile to play':p.tokens<c?'You need '+n(c-p.tokens)+' more Tokens':'';for(const o of others)o.disabled=busy;};
 controls.push(update);update();return update;
}
/** Runs one round: pay, ask the server for the result, animate it, then settle up. */
async function round(g,input,view){
 const p=account.state.profile;if(busy||!p)return;
 const cost=g.kind==='bet'?input.bet:g.cost;
 if(p.tokens<cost){view.say('You need '+n(cost-p.tokens)+' more Tokens.','lose');return;}
 busy=true;for(const c of controls)c();view.say('');
 setShown(shown-cost);
 view.start?.();
 let res;
 try{res=await account.casino(g.id,input);}
 catch(e){await view.abort?.();busy=false;if(rebuild)return familyChanged();view.say(e.message,'lose');setShown(account.state.profile?.tokens??null);account.refresh();for(const c of controls)c();return;}
 try{await view.land(res.result);}catch(e){console.error(e);}
 busy=false;res.commit();sync();if(rebuild)return familyChanged();
 const r=res.result,gain=r.payout-r.cost;
 let text=r.payout===0?'No luck this time.':gain>0?'You won '+n(r.payout)+' Tokens! (+'+n(gain)+')':gain===0?'Even: you got your '+n(r.cost)+' back.':'You got '+n(r.payout)+' back.';
 if(r.prize)text=prizeLine(r)+(r.payout?' Plus '+n(r.payout)+' Tokens.':'');
 view.say(text,r.prize?'prize':gain>0?'win':gain===0?'even':'lose');
 if(gain>0)floatGain(view.stage,'+'+n(r.payout));
 if(r.prize||r.payout>=r.cost*10)confetti(view.stage,r.prize?160:90);
 if(r.prize)showPrize(r);
}
function prizeLine(r){const items=r.prize.items.length,what=r.prize.type==='theme'?'a free theme':items===1?'a free profile picture':items+' free profile pictures';return items?'RARE PRIZE: '+what+'!':'RARE PRIZE! You already own them all, so it paid '+n(r.prize.bonus)+' Tokens.';}
function floatGain(stage,text){const f=el('span','casino-float',text);f.setAttribute('aria-hidden','true');stage.append(f);anim(f,[{transform:'translate(-50%,0) scale(.6)',opacity:0},{transform:'translate(-50%,-30px) scale(1.15)',opacity:1,offset:.25},{transform:'translate(-50%,-90px) scale(1)',opacity:0}],{duration:1600,easing:'ease-out'}).then(()=>f.remove());}
function confetti(host,count=100){
 if(reduced())return;
 const c=el('canvas','casino-confetti'),r=host.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);c.width=r.width*dpr;c.height=r.height*dpr;host.append(c);
 const ctx=c.getContext('2d'),colors=['#ffd54a','#ff5fa2','#4fd1ff','#7cf29a','#b48cff','#ff8a3d'];
 const bits=Array.from({length:count},()=>({x:r.width/2+(Math.random()-.5)*60,y:r.height*.45,vx:(Math.random()-.5)*9,vy:-Math.random()*9-3,s:Math.random()*6+4,a:Math.random()*6,va:(Math.random()-.5)*.4,c:colors[cosmetic(colors.length)]}));
 const t0=performance.now();
 const f=now=>{const t=now-t0;ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,r.width,r.height);ctx.globalAlpha=Math.max(0,1-t/2200);
  for(const b of bits){b.vy+=.28;b.vx*=.99;b.x+=b.vx;b.y+=b.vy;b.a+=b.va;ctx.save();ctx.translate(b.x,b.y);ctx.rotate(b.a);ctx.fillStyle=b.c;ctx.fillRect(-b.s/2,-b.s/4,b.s,b.s/2);ctx.restore();}
  if(t<2200)requestAnimationFrame(f);else c.remove();};
 requestAnimationFrame(f);
}

// ---------- Lucky Reels ----------
const SYM={cherry:'🍒',lemon:'🍋',bell:'🔔',clover:'🍀',seven:'7',diamond:'💎',crown:'👑'};
const reelSym=()=>{let r=cosmetic(20);for(const s of REEL){if(r<s.w)return s.id;r-=s.w;}return 'cherry';};
const symNode=id=>{const s=el('span','slot-sym sym-'+id,SYM[id]);s.dataset.sym=id;return s;};
function slotsGame(){
 const g=GAMES.find(x=>x.id==='slots'),stage=el('div','casino-stage slots-stage');
 const machine=el('div','slots-machine'),sign=el('div','slots-sign',family()?'FRUIT REELS':'LUCKY REELS'),bulbs=el('div','slots-bulbs');for(let i=0;i<14;i++)bulbs.append(el('i'));
 const glass=el('div','slots-glass'),reels=[];
 for(let i=0;i<3;i++){const win=el('div','slot-reel'),strip=el('div','slot-strip');for(let k=0;k<3;k++)strip.append(symNode(reelSym()));win.append(strip);glass.append(win);reels.push({win,strip,loop:null});}
 glass.append(el('div','slots-payline'));
 machine.append(sign,bulbs,glass);stage.append(machine);
 const bet=betInput(10),btn=playButton('Spin');
 const H=()=>reels[0].win.clientHeight/3;
 const view={stage,
  start(){machine.classList.add('spinning');machine.classList.remove('won');for(const r of reels){r.strip.replaceChildren(...Array.from({length:12},()=>symNode(reelSym())));const h=H();r.loop=r.strip.animate([{transform:'translateY(0)'},{transform:'translateY('+(-9*h)+'px)'}],{duration:Math.max(60,420*speed()),iterations:Infinity});r.win.classList.add('blur');}},
  abort(){machine.classList.remove('spinning');for(const r of reels){r.loop?.cancel();r.win.classList.remove('blur');r.strip.style.transform='';}},
  async land(res){
   const h=H();
   await Promise.all(reels.map(async(r,i)=>{
    await sleep(250+i*380);
    const N=14+i*4,syms=[...Array.from({length:N},()=>symNode(reelSym())),symNode(reelSym()),symNode(res.detail.reels[i]),symNode(reelSym())];
    r.loop?.cancel();r.strip.replaceChildren(...syms);r.win.classList.remove('blur');
    await anim(r.strip,[{transform:'translateY(0)'},{transform:'translateY('+(-N*h)+'px)'}],{duration:900+i*120,easing:'cubic-bezier(.25,.9,.35,1.08)'});
    r.strip.getAnimations().forEach(a=>{a.commitStyles?.();a.cancel();});
    r.strip.replaceChildren(...syms.slice(N));r.strip.style.transform='';
    r.win.classList.add('thunk');setTimeout(()=>r.win.classList.remove('thunk'),300);
   }));
   machine.classList.remove('spinning');
   if(res.detail.line!=='none'){
    const [a,b,c]=res.detail.reels,match=res.detail.line==='triple'?a:(a===b||a===c?a:b);
    for(const r of reels){const mid=r.strip.children[1];if(mid.dataset.sym===match)mid.classList.add('win');}
    machine.classList.add('won');await sleep(500);
   }
  }};
 const f=frame(g,stage,[bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value},view);
 const update=watch(btn,()=>bet.value,bet.inputs);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Prize Wheel ----------
const WHEEL_COLORS={0:'#30344d',25:'#3b6fd6',50:'#22a565',75:'#8656ef',100:'#ee8320',150:'#de3f78',250:'#0fb0bf',500:'#e23b3b',pfp3:'url(#wheel-gold)'};
function wheelGame(){
 const g=GAMES.find(x=>x.id==='wheel'),stage=el('div','casino-stage wheel-stage');
 const box=el('div','wheel-box'),s=svg('svg',{viewBox:'-120 -120 240 240',class:'wheel-svg',role:'img','aria-label':'Prize wheel'});
 const defs=svg('defs');defs.innerHTML='<linearGradient id="wheel-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffc928"/><stop offset="1" stop-color="#d98b00"/></linearGradient><radialGradient id="wheel-hub" cx=".4" cy=".35"><stop offset="0" stop-color="#fff6cf"/><stop offset="1" stop-color="#c88a10"/></radialGradient>';s.append(defs);
 s.append(svg('circle',{r:116,fill:'#5a1220'}),svg('circle',{r:110,fill:'#2b0810'}));
 const bulbs=svg('g',{class:'wheel-bulbs'});for(let i=0;i<24;i++){const a=i*15*Math.PI/180;bulbs.append(svg('circle',{cx:113*Math.sin(a),cy:-113*Math.cos(a),r:2.6}));}s.append(bulbs);
 const rotor=svg('g',{class:'wheel-rotor'}),spans=[];let a0=0;
 const pt=(deg,r)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)];
 WHEEL.forEach(w=>{
  const size=w.w/WHEEL_TOTAL*360,a1=a0+size,[x0,y0]=pt(a0,104),[x1,y1]=pt(a1,104);
  rotor.append(svg('path',{d:`M0 0L${x0.toFixed(2)} ${y0.toFixed(2)}A104 104 0 ${size>180?1:0} 1 ${x1.toFixed(2)} ${y1.toFixed(2)}Z`,fill:WHEEL_COLORS[w.pay],stroke:'#1a0509','stroke-width':.8}));
  const mid=a0+size/2;
  if(typeof w.pay==='number'){const t=svg('text',{transform:`rotate(${mid}) translate(0 -70) rotate(-90)`,'font-size':Math.min(13,Math.max(6,size*.9)),class:'wheel-label'},w.pay?String(w.pay):'✕');rotor.append(t);}
  else{const [sx,sy]=pt(mid,96);rotor.append(svg('text',{x:sx,y:sy,class:'wheel-star','font-size':10},'★'));}
  spans.push([a0,a1]);a0=a1;
 });
 s.append(rotor,svg('circle',{r:22,fill:'url(#wheel-hub)',stroke:'#7a4b00','stroke-width':2}),svg('text',{y:4,class:'wheel-hub-text'},'SPIN'));
 const pointer=el('div','wheel-pointer');box.append(s,pointer);stage.append(box);
 const btn=playButton('Spin',g.cost);
 let rot=0,last=-1;
 const setRot=r=>{rot=r;rotor.setAttribute('transform','rotate('+r+')');const at=((-r%360)+360)%360,i=spans.findIndex(([x,y])=>at>=x&&at<y);if(i!==last){last=i;pointer.classList.remove('tick');void pointer.offsetWidth;pointer.classList.add('tick');}};
 const view={stage,
  start(){box.classList.add('spinning');},
  abort(){box.classList.remove('spinning');},
  async land(res){
   const [x,y]=spans[res.detail.index],theta=x+(y-x)*(.15+.7*res.detail.spot),from=rot;
   const to=from+360*6+((((360-theta-from)%360)+360)%360);
   await tween(5200,v=>setRot(from+(to-from)*v),t=>1-(1-t)**4);
   box.classList.remove('spinning');rot=to%360;rotor.setAttribute('transform','rotate('+rot+')');
   box.classList.add('landed');setTimeout(()=>box.classList.remove('landed'),1200);
  }};
 const f=frame(g,stage,[btn]);view.say=f.say;btn.onclick=()=>round(g,{},view);watch(btn,g.cost);
 return f.card;
}

// ---------- Plinko ----------
function plinkoGame(){
 const g=GAMES.find(x=>x.id==='plinko'),stage=el('div','casino-stage plinko-stage');
 const S=22,G=21,W=S*14,top=18,Hh=top+PLINKO_ROWS*G+44;
 const s=svg('svg',{viewBox:`${-W/2} 0 ${W} ${Hh}`,class:'plinko-svg',role:'img','aria-label':'Plinko board'}),pegs=[];
 for(let r=0;r<PLINKO_ROWS;r++){const row=[];for(let j=0;j<r+3;j++){const c=svg('circle',{cx:(j-1-r/2)*S,cy:top+r*G,r:3,class:'plinko-peg'});s.append(c);row.push(c);}pegs.push(row);}
 const slotY=top+PLINKO_ROWS*G+4,slots=[];
 PLINKO_PAY.forEach((m,k)=>{const x=(k-PLINKO_ROWS/2)*S,gr=svg('g',{class:'plinko-slot'}),heat=Math.abs(k-PLINKO_ROWS/2)/(PLINKO_ROWS/2);
  gr.append(svg('rect',{x:x-S/2+1.5,y:slotY,width:S-3,height:22,rx:4,fill:`hsl(${50-heat*50} 95% ${58-heat*8}%)`}),svg('text',{x,y:slotY+14.5,class:'plinko-mult'},(m/10)+'×'));
  s.append(gr);slots.push(gr);});
 const ball=svg('circle',{r:5.5,cx:0,cy:-10,class:'plinko-ball'});s.append(ball);
 stage.append(s);
 const bet=betInput(10),btn=playButton('Drop ball');
 const view={stage,
  start(){ball.setAttribute('cx',0);ball.setAttribute('cy',-10);ball.classList.add('ready');},
  abort(){ball.classList.remove('ready');},
  async land(res){
   let x=0,y=top-8.5;
   await tween(250,v=>ball.setAttribute('cy',-10+(y+10)*v*v));
   for(let r=0;r<PLINKO_ROWS;r++){
    const peg=pegs[r].find(c=>Math.abs(Number(c.getAttribute('cx'))-x)<1);peg?.classList.remove('hit');void peg?.getBBox();peg?.classList.add('hit');
    const nx=x+(res.detail.path[r]?S/2:-S/2),ny=r===PLINKO_ROWS-1?slotY+8:top+(r+1)*G-8.5,x0=x,y0=y;
    await tween(r===PLINKO_ROWS-1?260:150,t=>{ball.setAttribute('cx',x0+(nx-x0)*t);ball.setAttribute('cy',y0+(ny-y0)*t*t-10*t*(1-t)*2);});
    x=nx;y=ny;
   }
   const slot=slots[res.detail.slot];slot.classList.remove('landed');void slot.getBBox();slot.classList.add('landed');
   await sleep(350);ball.classList.remove('ready');ball.setAttribute('cy',-10);
  }};
 const f=frame(g,stage,[bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value},view);
 const update=watch(btn,()=>bet.value,bet.inputs);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Coin Flip ----------
function coinGame(){
 const g=GAMES.find(x=>x.id==='coin'),stage=el('div','casino-stage coin-stage');
 const scene=el('div','coin-scene'),coin=el('div','coin'),heads=el('div','coin-face coin-heads'),tails=el('div','coin-face coin-tails'),shadow=el('div','coin-shadow'),edge=el('div','coin-edge-up');
 heads.append(el('span','','★'),el('small','','HEADS'));tails.append(el('span','','◆'),el('small','','TAILS'));
 coin.append(heads,tails);scene.append(shadow,coin,edge);stage.append(scene);
 let call='heads';const pick=el('div','casino-toggle');pick.setAttribute('role','radiogroup');pick.setAttribute('aria-label','Your call');
 const opts=['heads','tails'].map(side=>{const b=button(side==='heads'?'Heads':'Tails','casino-chip',()=>{call=side;for(const o of opts)o.setAttribute('aria-checked',String(o===b));});b.setAttribute('role','radio');b.setAttribute('aria-checked',String(side==='heads'));return b;});
 pick.append(...opts);
 const bet=betInput(10),btn=playButton('Flip');
 let face=0;
 const view={stage,
  start(){edge.classList.remove('show');coin.classList.remove('on-edge');},
  async land(res){
   const side=res.detail.side,end=1440+(side==='tails'?180:side==='edge'?90:0);
   const from=face%360;
   await Promise.all([
    anim(coin,[{transform:`translateY(0) rotateX(${from}deg)`},{transform:`translateY(-150px) rotateX(${from+end*.55}deg)`,offset:.45,easing:'ease-in'},{transform:`translateY(0) rotateX(${from+end}deg)`}],{duration:1500,easing:'cubic-bezier(.3,.6,.4,1)'}),
    anim(shadow,[{transform:'scale(1)',opacity:.55},{transform:'scale(.45)',opacity:.2,offset:.45},{transform:'scale(1)',opacity:.55}],{duration:1500})
   ]);
   face=from+end;
   if(side==='edge'){coin.classList.add('on-edge');edge.classList.add('show');await anim(edge,[{transform:'rotate(-14deg)'},{transform:'rotate(10deg)'},{transform:'rotate(-6deg)'},{transform:'rotate(3deg)'},{transform:'rotate(0)'}],{duration:1300,easing:'ease-out'});}
   else await anim(coin,[{transform:`translateY(0) rotateX(${face}deg)`},{transform:`translateY(-14px) rotateX(${face}deg)`},{transform:`translateY(0) rotateX(${face}deg)`}],{duration:320,easing:'ease-out'});
  }};
 const f=frame(g,stage,[pick,bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value,choice:call},view);
 const update=watch(btn,()=>bet.value,[...bet.inputs,...opts]);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Lucky Dice ----------
function diceGame(){
 const g=GAMES.find(x=>x.id==='dice'),stage=el('div','casino-stage dice-stage');
 const display=el('div','dice-display','50'),track=el('div','dice-track'),zone=el('div','dice-zone'),marker=el('div','dice-marker'),ticks=el('div','dice-ticks');
 for(const t of [1,25,50,75,100])ticks.append(el('span','',String(t)));
 track.append(zone,marker);stage.append(display,track,ticks);
 const tWrap=el('div','dice-target'),tLabel=el('label','','Roll under '),tVal=el('strong','','50'),slider=el('input'),info=el('span','dice-info');
 slider.type='range';slider.min=DICE_MIN;slider.max=DICE_MAX;slider.value=50;slider.id='dice-target';tLabel.htmlFor='dice-target';tLabel.append(tVal);
 tWrap.append(tLabel,slider,info);
 const bet=betInput(10),btn=playButton('Roll');
 const paint=()=>{const t=Number(slider.value);tVal.textContent=t;zone.style.width=(t-1)+'%';info.textContent='Pays '+(diceMult(t)/100)+'× · '+n(Math.floor(bet.value*diceMult(t)/100))+' Tokens';};
 slider.oninput=paint;bet.node.addEventListener('change',paint);paint();
 const view={stage,
  start(){stage.classList.remove('won','lost');display.classList.add('rolling');},
  abort(){display.classList.remove('rolling');},
  async land(res){
   const {roll,target}=res.detail;
   await tween(1100,(v,t)=>{if(t<1&&Math.random()<.5)display.textContent=String(1+cosmetic(100));marker.style.left=(v*(roll-.5))+'%';},easeOut);
   display.textContent=String(roll);display.classList.remove('rolling');marker.style.left=(roll-.5)+'%';
   stage.classList.add(roll<target?'won':'lost');
   await anim(display,[{transform:'scale(1)'},{transform:'scale(1.25)'},{transform:'scale(1)'}],{duration:380,easing:'ease-out'});
  }};
 const f=frame(g,stage,[tWrap,bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value,target:Number(slider.value)},view);
 const update=watch(btn,()=>bet.value,[...bet.inputs,slider]);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Scratch Card ----------
const scratchLabel=s=>s==='theme'?'★ GOLD':String(s);
function scratchGame(){
 const g=GAMES.find(x=>x.id==='scratch'),stage=el('div','casino-stage scratch-stage');
 const ticket=el('div','scratch-ticket'),title=el('div','scratch-title');title.append(el('strong','','MATCH 3'),el('span','','Scratch all nine squares'));
 const grid=el('div','scratch-grid'),cells=[];
 for(let i=0;i<9;i++){const c=el('div','scratch-cell'),sym=el('span','scratch-sym'),cover=el('canvas','scratch-cover');c.append(sym,cover);grid.append(c);cells.push({c,sym,cover,done:true});}
 ticket.append(title,grid);stage.append(ticket);
 const btn=playButton('Buy a card',g.cost),reveal=button('Reveal all','secondary-action casino-reveal',null);reveal.hidden=true;
 let finish=null,result=null;
 const coverPaint=cell=>{const cv=cell.cover,w=cv.clientWidth||80,h=cv.clientHeight||80;cv.width=w;cv.height=h;const ctx=cv.getContext('2d');
  const gr=ctx.createLinearGradient(0,0,w,h);gr.addColorStop(0,'#d9dde6');gr.addColorStop(.5,'#9aa1b2');gr.addColorStop(1,'#cfd4de');ctx.fillStyle=gr;ctx.fillRect(0,0,w,h);
  ctx.fillStyle='rgba(255,255,255,.35)';for(let i=0;i<40;i++)ctx.fillRect(Math.random()*w,Math.random()*h,2,2);
  ctx.fillStyle='rgba(60,64,80,.55)';ctx.font='700 '+Math.round(h*.32)+'px system-ui';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('?',w/2,h/2);
  ctx.globalCompositeOperation='destination-out';cell.done=false;cell.c.classList.remove('open','match');cv.style.opacity='';};
 const open=cell=>{if(cell.done)return;cell.done=true;cell.c.classList.add('open');anim(cell.cover,[{opacity:getComputedStyle(cell.cover).opacity},{opacity:0}],{duration:300});check();};
 const check=()=>{if(!finish||cells.some(c=>!c.done))return;reveal.hidden=true;stage.classList.remove('live');
  if(result.win!==null)cells.forEach(c=>{if(c.value===result.win)c.c.classList.add('match');});
  const f=finish;finish=null;setTimeout(f,450*speed());};
 for(const cell of cells){
  let drawing=false,moves=0;
  const scratch=e=>{if(!drawing||cell.done)return;const r=cell.cover.getBoundingClientRect(),ctx=cell.cover.getContext('2d');ctx.beginPath();ctx.arc(e.clientX-r.left,e.clientY-r.top,Math.max(9,r.width*.14),0,Math.PI*2);ctx.fill();
   if(++moves%6===0){const d=ctx.getImageData(0,0,cell.cover.width,cell.cover.height).data;let clear=0,total=0;for(let i=3;i<d.length;i+=64){total++;if(d[i]===0)clear++;}if(clear/total>.5)open(cell);}};
  cell.cover.addEventListener('pointerdown',e=>{if(!finish)return;drawing=true;cell.cover.setPointerCapture?.(e.pointerId);scratch(e);});
  cell.cover.addEventListener('pointermove',scratch);
  for(const ev of ['pointerup','pointercancel','pointerleave'])cell.cover.addEventListener(ev,()=>{drawing=false;});
  cell.c.tabIndex=-1;cell.c.addEventListener('keydown',e=>{if((e.key==='Enter'||e.key===' ')&&finish){e.preventDefault();open(cell);}});
 }
 reveal.onclick=async()=>{for(const c of cells){if(!c.done){open(c);await sleep(90);}}};
 const view={stage,
  start(){ticket.classList.add('printing');},
  abort(){ticket.classList.remove('printing');},
  land(res){
   ticket.classList.remove('printing');result=res.detail;
   cells.forEach((c,i)=>{c.value=res.detail.cells[i];c.sym.textContent=scratchLabel(c.value);c.sym.className='scratch-sym'+(c.value==='theme'?' golden':Number(c.value)>=500?' big':'');coverPaint(c);c.c.tabIndex=0;c.c.setAttribute('aria-label','Hidden square. Press Enter to scratch.');});
   anim(ticket,[{transform:'translateY(18px) rotate(-2deg)',opacity:0},{transform:'none',opacity:1}],{duration:420,easing:'cubic-bezier(.2,.9,.3,1.2)'});
   reveal.hidden=false;stage.classList.add('live');view.say('Scratch the squares, or press Reveal all.');
   return new Promise(done=>{finish=()=>{cells.forEach(c=>{c.c.tabIndex=-1;c.c.setAttribute('aria-label',c.value==='theme'?'Golden ticket':c.value+' Tokens');});done();};});
  }};
 for(const c of cells)c.c.setAttribute('aria-label','Buy a card to play');
 const f=frame(g,stage,[btn,reveal]);view.say=f.say;btn.onclick=()=>round(g,{},view);watch(btn,g.cost);
 requestAnimationFrame(()=>cells.forEach(c=>{coverPaint(c);c.done=true;}));
 return f.card;
}

// ---------- Claw Machine ----------
const PLUSH={chick:'🐥',frog:'🐸',octo:'🐙',bear:'🧸',golden:''};
function clawGame(){
 const g=GAMES.find(x=>x.id==='claw'),stage=el('div','casino-stage claw-stage');
 const cab=el('div','claw-cabinet'),rail=el('div','claw-rail'),carriage=el('div','claw-carriage'),cable=el('div','claw-cable'),head=el('div','claw-head');
 head.innerHTML='<svg viewBox="0 0 60 46" aria-hidden="true"><rect x="22" y="0" width="16" height="12" rx="3" fill="#c9ced8" stroke="#5b6170" stroke-width="2"/><g class="claw-l"><path d="M24 10 L10 24 L14 42" fill="none" stroke="#c9ced8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g><g class="claw-r"><path d="M36 10 L50 24 L46 42" fill="none" stroke="#c9ced8" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></g><circle cx="30" cy="8" r="4" fill="#ff5c7a"/></svg>';
 carriage.append(cable,head);const chute=el('div','claw-chute');chute.append(el('span','','PRIZE'));
 const pile=el('div','claw-pile');let slots=[];
 const plush=id=>{const p=el('span','claw-plush plush-'+id,PLUSH[id]);p.dataset.id=id;if(id==='golden')p.innerHTML='<i></i>';return p;};
 const layout=()=>{const ids=['chick','frog','octo','bear','golden'];for(let i=ids.length-1;i>0;i--){const j=cosmetic(i+1);[ids[i],ids[j]]=[ids[j],ids[i]];}pile.replaceChildren();slots=ids.map((id,i)=>{const s=el('div','claw-slot');s.style.left=(22+i*15)+'%';s.append(plush(id));pile.append(s);return s;});};
 layout();
 const glass=el('div','claw-glass');cab.append(rail,carriage,pile,chute,glass);stage.append(cab);
 const btn=playButton('Drop the claw',g.cost);
 const pos={x:0,drop:0};
 const place=()=>{carriage.style.transform=`translateX(${pos.x}px)`;cable.style.height=(14+pos.drop)+'px';};
 const homeX=()=>chute.offsetLeft+chute.offsetWidth/2-carriage.offsetWidth/2;
 const move=(key,to,ms,ease=easeInOut,after)=>{const from=pos[key];return tween(ms,v=>{pos[key]=from+(to-from)*v;place();after?.();},ease);};
 requestAnimationFrame(()=>{pos.x=homeX();place();});
 const view={stage,
  start(){cab.classList.add('running');},
  abort(){cab.classList.remove('running');},
  async land(res){
   const grab=res.detail.grab,miss=grab==='miss',slot=miss?slots[res.detail.from]:slots.find(s=>s.firstChild?.dataset.id===grab);
   const item=slot.firstChild,targetX=slot.offsetLeft-carriage.offsetWidth/2;
   pos.x=homeX();pos.drop=0;place();
   const sr=slot.getBoundingClientRect(),cr=carriage.getBoundingClientRect(),depth=Math.max(20,sr.top+sr.height*.6-cr.top-14-head.offsetHeight);
   await move('x',targetX,900);await sleep(150);
   await move('drop',depth,800,t=>t*t*(3-2*t));
   head.classList.add('closed');await sleep(300);
   const r0=item.getBoundingClientRect();
   item.classList.add('held');
   const ride=()=>{const hr=head.getBoundingClientRect();item.style.transform=`translate(${hr.left+hr.width/2-r0.left-r0.width/2}px,${hr.bottom-r0.top-r0.height*.55}px)`;};
   if(miss){
    await move('drop',depth*.55,500,t=>t,ride);
    item.classList.remove('held');const drop=item.style.transform;item.style.transform='';
    await anim(item,[{transform:drop},{transform:'translate(0,4px) rotate(8deg)',offset:.75},{transform:'translate(0,-6px) rotate(-4deg)',offset:.88},{transform:'none'}],{duration:620,easing:'ease-in'});
    item.getAnimations().forEach(a=>a.cancel());
    head.classList.remove('closed');await move('drop',0,500);await move('x',homeX(),800);
   }else{
    await move('drop',0,800,t=>t,ride);
    await move('x',homeX(),900,easeInOut,ride);
    head.classList.remove('closed');await sleep(120);
    const hr=item.getBoundingClientRect(),cr=chute.getBoundingClientRect(),start=item.style.transform;
    await anim(item,[{transform:start,opacity:1},{transform:start+` translateY(${cr.top-hr.top+cr.height*.2}px) scale(.8)`,opacity:.2}],{duration:450,easing:'ease-in'});
    chute.classList.remove('flash');void chute.offsetWidth;chute.classList.add('flash');
    item.remove();const fresh=plush(grab);slot.append(fresh);anim(fresh,[{transform:'translateY(-160px)',opacity:0},{transform:'translateY(0)',opacity:1}],{duration:600,easing:'cubic-bezier(.3,1.4,.5,1)',delay:300});
   }
   cab.classList.remove('running');
  }};
 const f=frame(g,stage,[btn]);view.say=f.say;btn.onclick=()=>round(g,{},view);watch(btn,g.cost);
 return f.card;
}

// ---------- Shared: a row of choice chips ----------
function choiceChips(label,options,start){
 let value=start;const wrap=el('div','casino-toggle casino-choices');wrap.setAttribute('role','radiogroup');wrap.setAttribute('aria-label',label);
 const buttons=options.map(o=>{const b=button('','casino-chip',()=>{value=o.value;for(const x of buttons)x.setAttribute('aria-checked',String(x===b));});
  if(o.color){const dot=el('i','casino-chip-dot');dot.style.background=o.color;b.append(dot);}b.append(document.createTextNode(o.label));
  b.setAttribute('role','radio');b.setAttribute('aria-checked',String(o.value===start));return b;});
 wrap.append(...buttons);
 return {node:wrap,buttons,get value(){return value;}};
}

// ---------- Roulette ----------
function rouletteGame(){
 const g=GAMES.find(x=>x.id==='roulette'),stage=el('div','casino-stage roulette-stage');
 const s=svg('svg',{viewBox:'-120 -120 240 240',class:'roulette-svg',role:'img','aria-label':'Roulette wheel'});
 const defs=svg('defs');defs.innerHTML='<radialGradient id="rl-wood" cx=".5" cy=".5" r=".5"><stop offset=".8" stop-color="#6b3a18"/><stop offset="1" stop-color="#3a1d08"/></radialGradient><radialGradient id="rl-cone" cx=".45" cy=".4"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".6" stop-color="#c9921c"/><stop offset="1" stop-color="#7a5200"/></radialGradient>';s.append(defs);
 s.append(svg('circle',{r:118,fill:'url(#rl-wood)'}),svg('circle',{r:106,fill:'#2a1608',stroke:'#c9921c','stroke-width':1.5}));
 const rotor=svg('g'),step=360/ROULETTE_ORDER.length;
 const pt=(deg,r)=>[r*Math.sin(deg*Math.PI/180),-r*Math.cos(deg*Math.PI/180)];
 ROULETTE_ORDER.forEach((num,i)=>{
  const a0=i*step-step/2,a1=a0+step,[x0,y0]=pt(a0,96),[x1,y1]=pt(a1,96),[x2,y2]=pt(a1,62),[x3,y3]=pt(a0,62);
  rotor.append(svg('path',{d:`M${x0} ${y0}A96 96 0 0 1 ${x1} ${y1}L${x2} ${y2}A62 62 0 0 0 ${x3} ${y3}Z`,fill:num===0?'#11923f':ROULETTE_RED.has(num)?'#c81e2c':'#15151c',stroke:'#c9921c','stroke-width':.6}));
  rotor.append(svg('text',{transform:`rotate(${i*step}) translate(0 -86)`,class:'roulette-num'},String(num)));
 });
 rotor.append(svg('circle',{r:62,fill:'none',stroke:'#c9921c','stroke-width':1.2}),svg('circle',{r:58,fill:'#3a1d08'}),svg('circle',{r:34,fill:'url(#rl-cone)'}));
 for(let i=0;i<4;i++){const a=i*90;rotor.append(svg('line',{x1:0,y1:0,x2:pt(a,30)[0],y2:pt(a,30)[1],stroke:'#fff3c0','stroke-width':3,'stroke-linecap':'round'}));}
 rotor.append(svg('circle',{r:7,fill:'#fff3c0'}));
 const ball=svg('circle',{r:4.6,class:'roulette-ball',cx:0,cy:-104});
 s.append(rotor,ball);
 const result=el('div','roulette-result');result.setAttribute('aria-hidden','true');
 stage.append(s,result);
 const pickBet=choiceChips('Your bet',Object.entries(ROULETTE_BETS).map(([value,b])=>({value,label:b.name+' '+b.pay+'×',color:value==='red'?'#c81e2c':value==='black'?'#15151c':value==='zero'?'#11923f':null})),'red');
 const bet=betInput(10),btn=playButton('Spin');
 let wheelAt=0,ballAt=0;
 const place=(deg,r)=>{const [x,y]=pt(deg,r);ball.setAttribute('cx',x);ball.setAttribute('cy',y);};
 let idle=0;
 const view={stage,
  start(){result.className='roulette-result';const t0=performance.now(),w0=wheelAt,b0=ballAt;cancelAnimationFrame(idle);const f=now=>{const t=(now-t0)/1000;wheelAt=w0+t*60;ballAt=b0-t*400;rotor.setAttribute('transform','rotate('+wheelAt+')');place(ballAt,104);idle=requestAnimationFrame(f);};idle=requestAnimationFrame(f);},
  abort(){cancelAnimationFrame(idle);},
  async land(res){
   cancelAnimationFrame(idle);
   const k=ROULETTE_ORDER.indexOf(res.detail.num),w0=wheelAt,wEnd=w0+360+cosmetic(360),b0=ballAt;
   const target=wEnd+k*step;let bEnd=target-360*Math.ceil((target-b0+1440)/360);
   await tween(5600,(v,t)=>{const w=w0+(wEnd-w0)*v,b=b0+(bEnd-b0)*(1-(1-t)**2.2);rotor.setAttribute('transform','rotate('+w+')');
    const r=t<.62?104:t<.8?104-(t-.62)/.18*24+Math.sin((t-.62)*60)*3*(1-t):80;place(b,r);},easeOut);
   wheelAt=wEnd%360;ballAt=(target%360);rotor.setAttribute('transform','rotate('+wheelAt+')');place(ballAt,80);
   const num=res.detail.num;result.textContent=String(num);result.className='roulette-result show '+(num===0?'green':ROULETTE_RED.has(num)?'red':'black');
   await anim(result,[{transform:'scale(.4)',opacity:0},{transform:'scale(1.15)',opacity:1,offset:.6},{transform:'scale(1)',opacity:1}],{duration:450,easing:'ease-out'});
  }};
 const f=frame(g,stage,[pickBet.node,bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value,choice:pickBet.value},view);
 const update=watch(btn,()=>bet.value,[...bet.inputs,...pickBet.buttons]);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Horse Race ----------
function horseGame(){
 const g=GAMES.find(x=>x.id==='horse'),stage=el('div','casino-stage horse-stage');
 const track=el('div','horse-track'),lanes=[];
 HORSES.forEach((h,i)=>{const lane=el('div','horse-lane'),runner=el('div','horse-runner'),tag=el('span','horse-tag',String(i+1)),rider=el('span','horse-emoji','🏇'),place=el('span','horse-place');
  tag.style.background=h.color;runner.append(rider,tag);lane.append(el('span','horse-name',h.name),runner,place);lane.style.setProperty('--silk',h.color);track.append(lane);lanes.push({lane,runner,place});});
 track.append(el('div','horse-finish'));
 const gate=el('div','horse-gate');track.append(gate);
 stage.append(track);
 const pickHorse=choiceChips('Your horse',HORSES.map((h,i)=>({value:i,label:h.name,color:h.color})),0);
 const bet=betInput(10),btn=playButton('Start race');
 const view={stage,
  start(){for(const l of lanes){l.runner.style.left='';l.place.textContent='';l.lane.classList.remove('first','yours');}lanes[pickHorse.value].lane.classList.add('yours');stage.classList.add('ready');},
  abort(){stage.classList.remove('ready');},
  async land(res){
   const order=res.detail.order,rank=new Map(order.map((h,i)=>[h,i]));
   gate.classList.add('open');
   const plans=lanes.map((l,i)=>{const r=rank.get(i);return {T:4200+r*320+cosmetic(120),w1:(Math.random()-.5)*.08,w2:(Math.random()-.5)*.05,f1:1+Math.random()*2,f2:2+Math.random()*3};});
   const total=Math.max(...plans.map(p=>p.T))+200,placed=new Set();
   await tween(total,(v,t)=>{const ms=t*total;lanes.forEach((l,i)=>{const p=plans[i],u=Math.min(1,ms/p.T),wob=u*(1-u)*(p.w1*Math.sin(u*Math.PI*p.f1)+p.w2*Math.sin(u*Math.PI*p.f2))*4;
     l.runner.style.left=`calc(66px + ${Math.max(0,Math.min(1,u*u*(3-2*u)*.25+u*.75+wob)).toFixed(4)} * (93% - 66px - 46px))`;
     if(u>=1&&!placed.has(i)){placed.add(i);const r=rank.get(i);l.place.textContent=['1st','2nd','3rd','4th','5th'][r];if(r===0)l.lane.classList.add('first');}});});
   gate.classList.remove('open');stage.classList.remove('ready');await sleep(300);
  }};
 const f=frame(g,stage,[pickHorse.node,bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value,choice:pickHorse.value},view);
 const update=watch(btn,()=>bet.value,[...bet.inputs,...pickHorse.buttons]);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Rocket ----------
function rocketGame(){
 const g=GAMES.find(x=>x.id==='rocket'),stage=el('div','casino-stage rocket-stage');
 const sky=el('div','rocket-sky');for(let i=0;i<40;i++){const st=el('i');st.style.left=Math.random()*100+'%';st.style.top=Math.random()*100+'%';st.style.animationDelay=(Math.random()*2)+'s';sky.append(st);}
 const s=svg('svg',{viewBox:'0 0 300 180',class:'rocket-graph',preserveAspectRatio:'none'}),trail=svg('path',{class:'rocket-trail',d:'M0 180'}),aim=svg('line',{class:'rocket-aim',x1:0,x2:300,y1:0,y2:0});s.append(aim,trail);
 const ship=el('div','rocket-ship','🚀'),boom=el('div','rocket-boom','💥'),mult=el('div','rocket-mult','1.00×'),note=el('div','rocket-note');
 const field=el('div','rocket-field');field.append(s,ship,boom);stage.append(sky,field,mult,note);
 const tWrap=el('div','casino-bet rocket-target'),tLabel=el('label','','Cash out at'),box=el('div','casino-bet-box'),input=el('input');
 input.type='number';input.min=1.1;input.max=50;input.step=.1;input.value=2;input.id='rocket-target';tLabel.htmlFor='rocket-target';
 const clampT=v=>Math.round(Math.max(1.1,Math.min(50,Number(v)||2))*100);
 input.onchange=()=>{input.value=(clampT(input.value)/100).toFixed(2);paintAim();};
 box.append(input,el('span','rocket-x','×'));const quick=el('div','casino-chips');
 for(const q of [1.5,2,5,10]){quick.append(button(q+'×','casino-chip',()=>{input.value=q.toFixed(2);paintAim();}));}
 tWrap.append(tLabel,box,quick);
 const bet=betInput(10),btn=playButton('Launch');
 // The graph shows up to `top`×: y = log(m)/log(top).
 let top=4;const yOf=m=>180-Math.log(m)/Math.log(top)*160;
 function paintAim(){const t=clampT(input.value)/100;top=Math.max(4,t*1.6);aim.setAttribute('y1',yOf(t));aim.setAttribute('y2',yOf(t));}
 paintAim();
 const view={stage,
  start(){stage.classList.remove('crashed','cashed');boom.classList.remove('show');note.textContent='';mult.textContent='1.00×';trail.setAttribute('d','M0 180');ship.style.left='0%';ship.style.top='100%';ship.style.opacity='1';stage.classList.add('fuel');},
  abort(){stage.classList.remove('fuel');},
  async land(res){
   stage.classList.remove('fuel');
   const crash=res.detail.crash/100,target=res.detail.target/100,end=Math.min(crash,top),rate=.55,T=Math.log(end)/rate*1000+1;
   let path='M0 180',cashed=false;
   await tween(Math.min(T,7000),(v,t)=>{const m=Math.exp(Math.log(end)*t),x=Math.min(300,20+t*260),y=yOf(m);
    path+=` L${x.toFixed(1)} ${y.toFixed(1)}`;trail.setAttribute('d',path);ship.style.left=(x/300*100)+'%';ship.style.top=(y/180*100)+'%';mult.textContent=m.toFixed(2)+'×';
    if(!cashed&&m>=target){cashed=true;stage.classList.add('cashed');note.textContent='Cashed out at '+target.toFixed(2)+'×!';}});
   if(crash<=top){mult.textContent=crash.toFixed(2)+'×';stage.classList.add('crashed');boom.style.left=ship.style.left;boom.style.top=ship.style.top;ship.style.opacity='0';boom.classList.add('show');
    if(!cashed)note.textContent='Blew up at '+crash.toFixed(2)+'×';
    await anim(boom,[{transform:'translate(-50%,-50%) scale(.3)',opacity:1},{transform:'translate(-50%,-50%) scale(1.8)',opacity:1,offset:.4},{transform:'translate(-50%,-50%) scale(2.2)',opacity:0}],{duration:900,easing:'ease-out'});}
   else{note.textContent='Cashed out at '+target.toFixed(2)+'×! It kept going…';await anim(ship,[{transform:'translate(-50%,-50%) rotate(45deg)'},{transform:'translate(200px,-260px) rotate(45deg)'}],{duration:900,easing:'ease-in'});ship.getAnimations().forEach(a=>a.cancel());ship.style.opacity='0';}
  }};
 const f=frame(g,stage,[tWrap,bet.node,btn]);view.say=f.say;
 btn.onclick=()=>round(g,{bet:bet.value,target:clampT(input.value)},view);
 const update=watch(btn,()=>bet.value,[...bet.inputs,input,...quick.children]);bet.node.addEventListener('change',update);
 return f.card;
}

// ---------- Treasure Chests ----------
const chestLabel=v=>v==='theme'?'👑':v===0?'🦀':String(v);
function chestGame(){
 const g=GAMES.find(x=>x.id==='chests'),stage=el('div','casino-stage chest-stage');
 const sea=el('div','chest-sea');for(let i=0;i<12;i++){const b=el('i','chest-bubble');b.style.left=Math.random()*100+'%';b.style.animationDelay=(Math.random()*6)+'s';b.style.animationDuration=(4+Math.random()*4)+'s';sea.append(b);}
 const row=el('div','chest-row'),chests=[];let chosen=1;
 for(let i=0;i<3;i++){const c=button('','chest',()=>{if(busy)return;chosen=i;paint();});c.setAttribute('aria-label','Chest '+(i+1));
  const lid=el('span','chest-lid'),body=el('span','chest-body'),lock=el('span','chest-lock'),loot=el('span','chest-loot');body.append(lock);c.append(loot,body,lid);row.append(c);chests.push({c,loot});}
 const paint=()=>chests.forEach((x,i)=>{x.c.classList.toggle('chosen',i===chosen);x.c.setAttribute('aria-pressed',String(i===chosen));});paint();
 stage.append(sea,row);
 const btn=playButton('Open chest',g.cost);
 const view={stage,
  start(){for(const x of chests){x.c.classList.remove('open','dim','rare');x.loot.textContent='';}chests[chosen].c.classList.add('shaking');},
  abort(){chests[chosen].c.classList.remove('shaking');},
  async land(res){
   const mine=chests[res.detail.pick];await sleep(700);mine.c.classList.remove('shaking');
   const show=(x,v)=>{x.loot.textContent=chestLabel(v);x.loot.className='chest-loot'+(v==='theme'?' rare':typeof v==='number'&&v>=160?' big':v===0?' empty':'');x.c.classList.add('open');};
   show(mine,res.detail.contents[res.detail.pick]);if(res.detail.contents[res.detail.pick]==='theme')mine.c.classList.add('rare');
   await anim(mine.loot,[{transform:'translate(-50%,10px) scale(.3)',opacity:0},{transform:'translate(-50%,-34px) scale(1.2)',opacity:1,offset:.6},{transform:'translate(-50%,-26px) scale(1)',opacity:1}],{duration:650,easing:'ease-out'});
   await sleep(500);
   chests.forEach((x,i)=>{if(i!==res.detail.pick){show(x,res.detail.contents[i]);x.c.classList.add('dim');anim(x.loot,[{opacity:0,transform:'translate(-50%,0)'},{opacity:.85,transform:'translate(-50%,-22px)'}],{duration:400});}});
   await sleep(400);
  }};
 const f=frame(g,stage,[btn]);view.say=f.say;btn.onclick=()=>round(g,{choice:chosen},view);watch(btn,g.cost,chests.map(x=>x.c));
 return f.card;
}

// ---------- Skee-Ball ----------
const SKEE_HOLES={secret:[50,9,'secret'],100:[17,15,'h100'],h100b:[83,15,'h100'],50:[50,24,'h50'],40:[50,38,'h40'],30:[50,52,'h30'],20:[50,66,'h20'],10:[50,80,'h10']};
function skeeGame(){
 const g=GAMES.find(x=>x.id==='skee'),stage=el('div','casino-stage skee-stage');
 const lane=el('div','skee-lane'),board=el('div','skee-board');
 for(const [key,[x,y,cls]] of Object.entries(SKEE_HOLES)){const h=el('span','skee-hole '+cls);h.style.left=x+'%';h.style.top=y+'%';if(key!=='secret')h.append(el('b','',cls.slice(1)));h.dataset.key=key;board.append(h);}
 const ball=el('span','skee-ball'),score=el('div','skee-score','0');
 lane.append(board,el('div','skee-ramp'),ball);stage.append(lane,score);
 const btn=playButton('Roll',g.cost);
 const holeAt=key=>{const [x,y]=SKEE_HOLES[key];return [12+x*.76,y*.6];}; // the board spans 12%–88% across and the top 60% of the lane
 const view={stage,
  start(){ball.style.opacity='1';ball.style.left='50%';ball.style.top='96%';ball.style.transform='translate(-50%,-50%) scale(1)';stage.querySelectorAll('.skee-hole.lit').forEach(h=>h.classList.remove('lit'));},
  async land(res){
   const hole=res.detail.hole,key=hole===100&&cosmetic(2)?'h100b':String(hole),startX=44+cosmetic(13);
   if(hole==='gutter'){
    const side=cosmetic(2)?92:8;
    await tween(900,v=>{ball.style.left=(startX+(side-startX)*v)+'%';ball.style.top=(96-70*v)+'%';ball.style.transform=`translate(-50%,-50%) scale(${1-.45*v})`;},easeOut);
    await tween(700,v=>{ball.style.top=(26+70*v)+'%';ball.style.transform=`translate(-50%,-50%) scale(${.55+.45*v})`;},t=>t*t);
    ball.style.opacity='0';return;
   }
   const [hx,hy]=holeAt(key),peak=Math.max(4,hy-12);
   await tween(950,v=>{ball.style.left=(startX+(hx-startX)*v)+'%';ball.style.top=(96-(96-62)*v)+'%';ball.style.transform=`translate(-50%,-50%) scale(${1-.4*v})`;},easeOut);
   await tween(520,v=>{const y=62+(hy-62)*v-Math.sin(v*Math.PI)*(62-peak)*.6;ball.style.top=y+'%';ball.style.transform=`translate(-50%,-50%) scale(${.6-.15*v})`;});
   await anim(ball,[{transform:'translate(-50%,-50%) scale(.45)',opacity:1},{transform:'translate(-50%,-50%) scale(.1)',opacity:0}],{duration:260,easing:'ease-in'});
   ball.getAnimations().forEach(a=>a.cancel());ball.style.opacity='0';
   const h=board.querySelector(`[data-key="${key}"]`);h?.classList.add('lit');
   const pts=typeof hole==='number'?hole:0;score.textContent=hole==='secret'?'★':String(pts);
   await anim(score,[{transform:'scale(1)'},{transform:'scale(1.35)'},{transform:'scale(1)'}],{duration:400,easing:'ease-out'});
  }};
 const f=frame(g,stage,[btn]);view.say=f.say;btn.onclick=()=>round(g,{},view);watch(btn,g.cost);
 return f.card;
}

// ---------- Rare prize ----------
function showPrize(r){
 const d=el('dialog','casino-prize'),box=el('div','casino-prize-box');
 const close=()=>{d.close();d.remove();};
 box.append(el('p','casino-prize-eyebrow','★ RARE PRIZE ★'));
 const items=r.prize.items.map(shopItem).filter(Boolean);
 if(!items.length){box.append(el('h2','','Jackpot bonus!'),el('p','','You already own every '+(r.prize.type==='theme'?'theme':'profile picture')+', so this prize paid '+n(r.prize.bonus)+' Tokens instead.'));}
 else if(items[0].kind==='theme'){
  const t=items[0],preview=el('span','theme-preview casino-prize-theme');preview.dataset.theme=t.theme;window.arcadeThemes?.ensure?.(t.theme);preview.setAttribute('aria-hidden','true');
  preview.innerHTML='<span class="tp-side"><i></i><i></i><i></i><i></i></span><span class="tp-main"><span class="tp-bar"></span><span class="tp-body"><span class="tp-hero"><b></b><em></em></span><span class="tp-cards"><i></i><i></i><i></i></span></span></span>';
  box.append(el('h2','','Free theme: '+t.name),preview,el('p','',t.note+' It’s yours to keep, in Settings any time.'));
  const actions=el('div','casino-prize-actions');actions.append(button('Use it now','primary',()=>{window.arcadeThemes?.set(t.theme);close();}),button('Later','secondary-action',close));box.append(actions);
 }else{
  box.append(el('h2','',items.length===1?'Free profile picture!':items.length+' free profile pictures!'));
  const row=el('div','casino-prize-pfps');
  items.forEach((it,i)=>{const fig=el('figure'),img=el('img');img.src=pfpSrc(it.pfp);img.alt='';img.width=96;img.height=96;fig.style.animationDelay=(i*.18)+'s';fig.append(img,el('figcaption','',it.name));row.append(fig);});
  box.append(row,el('p','','Equip '+(items.length===1?'it':'them')+' on your Profile.'));
  if(r.prize.bonus)box.append(el('p','','You already owned the rest, so you also got '+n(r.prize.bonus)+' Tokens.'));
  const actions=el('div','casino-prize-actions'),go=el('a','primary','Go to Profile');go.href='?view=profile';go.dataset.hubNav='profile';go.addEventListener('click',close);
  actions.append(go,button('Keep playing','secondary-action',close));box.append(actions);
 }
 d.append(box);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)close();});
 document.body.append(d);d.showModal();confetti(box,180);
}

// ---------- Reviews ----------
const ROBOT=`<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="#1d3557"/><circle cx="60" cy="60" r="56" fill="#264b7a"/><line x1="60" y1="14" x2="60" y2="30" stroke="#9aa8bd" stroke-width="4"/><circle cx="60" cy="12" r="6" fill="#ff4d6d"><animate attributeName="opacity" values="1;.3;1" dur="1.2s" repeatCount="indefinite"/></circle><rect x="24" y="30" width="72" height="62" rx="12" fill="#c5cfdc" stroke="#6f7d92" stroke-width="3"/><rect x="16" y="50" width="10" height="22" rx="4" fill="#9aa8bd"/><rect x="94" y="50" width="10" height="22" rx="4" fill="#9aa8bd"/><rect x="34" y="42" width="52" height="24" rx="6" fill="#0d1b2a"/><circle cx="48" cy="54" r="6" fill="#4cff9f"/><circle cx="72" cy="54" r="6" fill="#4cff9f"/><rect x="38" y="74" width="44" height="10" rx="3" fill="#0d1b2a"/><path d="M42 79h4M50 79h4M58 79h4M66 79h4M74 79h4" stroke="#4cff9f" stroke-width="2"/><rect x="36" y="94" width="48" height="26" rx="6" fill="#9aa8bd"/><circle cx="60" cy="106" r="5" fill="#ffd54a"/></svg>`;
const HOSTAGE=`<svg viewBox="0 0 120 120" aria-hidden="true"><rect width="120" height="120" fill="#5c4a3a"/><path d="M0 0h120v120H0z" fill="url(#hb)"/><defs><radialGradient id="hb" cx=".5" cy=".45" r=".7"><stop offset="0" stop-color="#7a6450"/><stop offset="1" stop-color="#2c2219"/></radialGradient></defs><path d="M22 120c4-22 18-30 38-30s34 8 38 30z" fill="#c94f3d"/><path d="M50 92l10 12 10-12" fill="#f3e4c8"/><ellipse cx="60" cy="58" rx="30" ry="36" fill="#f1c29a"/><path d="M30 50c-2-20 12-32 30-32 20 0 32 12 30 30-6-8-10-14-14-10-4-6-12-8-16-4-6-6-16-2-18 4-4-2-8 4-12 12z" fill="#4a3020"/><path d="M38 40l14 4M82 40l-14 4" stroke="#4a3020" stroke-width="3.5" stroke-linecap="round"/><circle cx="47" cy="54" r="8" fill="#fff"/><circle cx="73" cy="54" r="8" fill="#fff"/><circle cx="47" cy="55" r="3" fill="#222"/><circle cx="73" cy="55" r="3" fill="#222"/><rect x="34" y="70" width="52" height="15" rx="2" fill="#a9adb3" transform="rotate(-6 60 77)"/><path d="M36 74l48-5M37 80l48-5" stroke="#8a8e95" stroke-width="1.2" transform="rotate(-6 60 77)"/><path d="M84 30c3 6 5 9 3 13-2 3-6 2-6-1 0-4 2-7 3-12z" fill="#9fe0ff"/><path d="M28 56c2 5 4 8 2 11-2 2-5 1-5-1 0-3 2-6 3-10z" fill="#9fe0ff"/><path d="M92 60c2 5 3 8 1 10-2 2-4 1-4-1 0-3 2-6 3-9z" fill="#9fe0ff"/></svg>`;
function reviews(){
 const sec=el('section','casino-reviews');sec.setAttribute('aria-labelledby','casino-reviews-title');
 const h=el('h2','','Reviews');h.id='casino-reviews-title';
 const grid=el('div','casino-review-grid');
 for(const [name,text,art] of [
  ['totally not bot guy','BEEP BOOP I LOVE THIS CASINO I MAKE A TRILLION DOLLAR A DAY YIPPEE.',ROBOT],
  ['Kidnapped Man','Okay, okay! I love this casino. It is not rigged. It is very fun. You can make lots of money.',HOSTAGE],
  ['Rodney Redbird','I heard you can double those earnings if you take ’em to the casino.','<img src="casino/rodney-redbird.png" alt="" width="159" height="184">']
 ]){
  const card=el('article','casino-review'),face=el('div','casino-review-face');face.innerHTML=art;
  const stars=el('p','casino-stars','★★★★★');stars.setAttribute('aria-label','5 out of 5 stars');
  const q=el('blockquote','',text);
  card.append(face,el('h3','',name),stars,q);grid.append(card);
 }
 sec.append(h,grid);return sec;
}
