// Playtesting. The game runs on a copy, with its own throwaway progress, so nothing here can change the project.
import {h,icon,btn,fill,toast} from './bits.js';
import {toggle} from './fields.js';
import {cropShot} from './thumb-make.js';
import {Game} from '../engine/runtime.js';
import {StudioAudio} from '../engine/audio.js';
import {cleanGame} from '../engine/validate.js';
import {loadFonts,fontsIn} from '../engine/fonts.js';
import {neededAssets} from '../embed.js';
import {TYPES,WRITABLE,STATS} from '../engine/kit.js';

const SIZES=[['full','Fill the screen','full',0,0],['wide','Computer','screen',960,540],['tablet','Tablet','box',820,615],['phone','Phone','phone',390,760],['side','Phone on its side','phone',740,342]];
export class Playtest{
 constructor(ed,{scene=''}={}){
  this.ed=ed;const o=ed.tabs.play||(ed.tabs.play={size:'full',panel:false,touch:false,values:{},check:0,keep:false});this.o=o;this.scene=scene;this.piece=ed.scene.kind==='segment'?ed.scene.id:'';this.problems=[];this.log=[];
  this.box=h('div.pt-frame');this.panel=h('aside.pt-panel',{'aria-label':'Playtest details'});this.bar=h('header.pt-bar');this.body=h('div.pt-body',h('div.pt-stage',this.box),this.panel);this.el=h('div.pt',{role:'dialog','aria-label':'Playtest'},this.bar,this.body);document.body.append(this.el);document.body.classList.add('testing');
  this.esc=e=>{if(e.code==='F2'||e.code==='Escape'&&e.shiftKey){e.preventDefault();e.stopPropagation();ed.stopPlay();}if(e.code==='F5'&&!e.ctrlKey){e.preventDefault();this.start();}};addEventListener('keydown',this.esc,true);
 }
 def(){const d=cleanGame(this.ed.def);if(this.piece){const l=d.scenes.find(s=>s.kind==='level');l.p.all=false;l.p.use=[{s:this.piece}];d.scenes.find(s=>s.id===this.piece).p.first=true;}return d;}
 async start(){
  const run=this.run=(this.run||0)+1,o=this.o;this.game?.stop();this.audio?.stopMusic();clearInterval(this.timer);this.problems=[];this.paintBar();const def=this.def(),a=this.ed.assets;fill(this.box,h('p.pt-wait','Getting ready…'));
  await Promise.all([a.ensure(neededAssets(def)),loadFonts(fontsIn(def))]);if(run!==this.run||!this.el.isConnected)return;
  const c=h('canvas.pt-canvas',{tabIndex:0,'aria-label':'Your game'});fill(this.box,c);this.size();this.audio=this.audio||new StudioAudio();this.audio.setMuted(!!o.mute);this.audio.unlock();
  const cheat={values:o.panel?o.values:{},checkpoint:o.panel?o.check:0};
  this.game=new Game(c,def,{assets:a,audio:this.audio,save:o.keep?this.ed.testSave||null:null,touch:o.touch,test:true,scene:this.scene,cheat,host:{save:s=>{this.ed.testSave=s;},reset:()=>{this.ed.testSave=null;},state:(n,d)=>{if(n==='level'){this.now=d;this.paintBar();}if(n==='win')this.ed.tutor?.did('win');this.ed.tutor?.did('game-'+n);},problem:p=>{if(this.problems.length<20&&!this.problems.some(q=>q===p.text)){this.problems.push(p.text);this.tick();if(!o.panel)toast('Something went wrong in the game: '+p.text,'bad');}}}});
  if(o.mute)this.game.muted=true;await this.game.boot();if(run!==this.run)return;this.game.run();c.focus();this.paintPanel();this.timer=setInterval(()=>this.tick(),300);
 }
 size(){const s=SIZES.find(q=>q[0]===this.o.size),b=this.box,host=b.parentElement;b.className='pt-frame'+(s[3]?' framed '+s[0]:'');if(!s[3]){b.style.cssText='width:100%;height:100%';return;}const k=Math.min(1,(host.clientWidth-40)/(s[3]+24),(host.clientHeight-40)/(s[4]+24));b.style.cssText='width:'+s[3]+'px;height:'+s[4]+'px;transform:scale('+k.toFixed(3)+');margin:'+(-(s[4]*(1-k))/2)+'px '+(-(s[3]*(1-k))/2)+'px';requestAnimationFrame(()=>this.game?.resize?.(true));}
 paintBar(){
  const ed=this.ed,o=this.o,d=ed.def,lv=d.scenes.filter(s=>s.kind==='level'),runner=d.template==='runner';
  fill(this.bar,h('button.pt-stop',{data:{tut:'stop'},title:'Back to editing (F2)',onclick:()=>ed.stopPlay()},icon('stop',18),h('span','Back to editing')),btn('ed-tool','undo','',()=>this.start(),{label:'Restart (F5)'}),
   h('select.st-select',{'aria-label':'Start from',onchange:e=>{const v=e.target.value;if(v.startsWith('p:')){this.piece=v.slice(2);this.scene='';}else{this.piece='';this.scene=v;}this.start();}},h('option',{value:'',selected:!this.scene&&!this.piece},'From the title screen'),lv.map(s=>h('option',{value:s.id,selected:!this.piece&&(this.now&&this.scene?this.now:this.scene)===s.id},s.name)),runner&&d.scenes.filter(s=>s.kind==='segment').map(s=>h('option',{value:'p:'+s.id,selected:this.piece===s.id},'Only: '+s.name))),
   h('div.ed-gap'),h('div.pt-sizes',SIZES.map(([id,n,ico])=>h('button',{class:id==='side'?'turn':'',title:n,'aria-label':n,'aria-pressed':String(o.size===id),onclick:()=>{o.size=id;const t=id==='phone'||id==='side'||id==='tablet';if(t!==o.touch&&id!=='full'&&id!=='wide'||o.touch&&!t){o.touch=t;this.start();}else{this.size();this.paintBar();}}},icon(ico,19)))),
   h('button.pt-opt',{'aria-pressed':String(o.touch),title:'Show the touch buttons',onclick:()=>{o.touch=!o.touch;this.start();}},icon('hand',18),'Touch'),btn('ed-tool',o.mute?'mute':'sound','',()=>{o.mute=!o.mute;this.audio?.setMuted(o.mute);if(this.game)this.game.muted=o.mute;this.paintBar();this.game?.canvas.focus();},{label:o.mute?'Turn sound on':'Mute'}),h('button.pt-opt',{title:'Take a picture for your thumbnail',onclick:()=>this.snap()},icon('camera',18),'Picture'),h('button.pt-opt',{'aria-pressed':String(o.panel),onclick:()=>{o.panel=!o.panel;this.paintBar();this.paintPanel();this.size();this.game?.canvas.focus();}},icon('settings',18),'Advanced'));
 }
 snap(){const g=this.game;if(!g?.scene||g.screen){toast('Start playing first, then take a picture.','bad');return;}const s=g.capture(),v=g.view,p=g.player,c=cropShot(s,p?p.x-v.x:s.vw/2,p?p.y-v.y:s.vh/2);this.ed.shots.unshift(c);this.ed.shots.length=Math.min(8,this.ed.shots.length);this.box.animate?.([{filter:'brightness(2.4)'},{filter:'none'}],{duration:280});toast('Picture taken. Use it under Design, Screens, Thumbnail.','good');this.game.canvas.focus();}
 paintPanel(){
  const o=this.o,ed=this.ed,d=ed.def;this.panel.hidden=!o.panel;this.el.classList.toggle('with-panel',o.panel);if(!o.panel)return;
  const scene=d.scenes.find(s=>s.id===(this.now||this.scene))||ed.levels[0],checks=scene.objects.filter(q=>q.t==='checkpoint'),nums=STATS.filter(([k])=>WRITABLE.has(k)&&ed.statFits(k)&&!['kills','moves'].includes(k)).map(([k,n])=>[k,k==='coins'?ed.moneyName():n]).concat(d.vars.map(v=>['v:'+v.id,v.name,v.type]));this.cells=new Map();
  const cell=([k,n,type])=>{const i=h('input.st-num',{'aria-label':n,onkeydown:e=>{e.stopPropagation();if(e.key==='Enter')e.target.blur();},onchange:e=>{const v=type==='text'?e.target.value:type==='bool'?/^(y|t|1)/i.test(e.target.value):Number(e.target.value);if(typeof v==='number'&&!Number.isFinite(v))return;this.game?.write(k,v);if(k==='lives'||k==='health')this.game?.write(k,v);}}),pin=btn('st-mini','lock','',()=>{if(k in o.values)delete o.values[k];else o.values[k]=this.game.read(k);pin.setAttribute('aria-pressed',String(k in o.values));},{label:'Start every test with this value',size:14,attrs:{'aria-pressed':String(k in o.values)}});this.cells.set(k,i);return h('label',h('span',n),i,pin);};
  this.stats=h('div.pt-stats');this.logEl=h('div.pt-log');this.errEl=h('div.pt-errs');
  fill(this.panel,h('section',h('h3','Change values live'),h('p','Lock one to start every test with it.'),h('div.pt-vars',nums.map(cell))),checks.length>0&&h('section',h('h3','Start from a checkpoint'),h('select.st-select',{onchange:e=>{o.check=Number(e.target.value);this.start();}},h('option',{value:0},'The beginning'),checks.map((c,i)=>h('option',{value:i+1,selected:o.check===i+1},'Checkpoint '+(i+1))))),h('section',h('div.st-row.inline',h('label.st-label','Keep test progress between runs'),toggle(o.keep,v=>{o.keep=v;if(!v)ed.testSave=null;},'Keep test progress')),h('p','Test progress never mixes with real players’ saves.')),h('section',h('h3','Right now'),this.stats),h('section',h('h3','Rules that ran'),this.logEl),h('section',h('h3','Problems'),this.errEl));this.tick();
 }
 tick(){
  if(!this.o.panel||!this.game||!this.stats)return;const g=this.game,x=g.debug(),C=TYPES;for(const [k,i] of this.cells)if(document.activeElement!==i){const v=g.read(k);i.value=typeof v==='number'?Math.round(v*100)/100:typeof v==='boolean'?(v?'yes':'no'):v??'';}
  fill(this.stats,[['Frames each second',x.fps],['Work per frame',Math.round(x.work*10)/10+' ms'],['Objects',x.ents],['Shots',x.shots],['Sparkles and smoke',x.parts],['Waiting actions',x.waits],['Player is at',(x.x/32).toFixed(1)+', '+(x.y/32).toFixed(1)]].map(([n,v])=>h('div',h('span',n),h('b',String(v)))),h('div.pt-types',Object.entries(x.types).map(([k,n])=>h('span',(C[k]?.name||k)+' × '+n))),x.timers.length?h('div.pt-types',x.timers.map(([n,t])=>h('span',n+': '+(+t).toFixed(1)+'s'))):null);
  fill(this.logEl,x.rules.length?[...x.rules].reverse().map(r=>h('div',h('small',(Math.max(0,r.t??0)).toFixed(1)+'s'),h('span',r.name||String(r)),r.note&&h('em',r.note))):h('p',this.ed.def.rules.length?'None yet.':'This game has no rules.'));fill(this.errEl,this.problems.length?this.problems.map(p=>h('div.bad',icon('warn',15),p)):h('p.ok',icon('check',15),'No problems.'));
 }
 close(){this.run=-1;clearInterval(this.timer);this.game?.stop();this.audio?.stopMusic();try{this.audio?.ctx?.close();}catch{}removeEventListener('keydown',this.esc,true);this.el.remove();document.body.classList.remove('testing');}
}
