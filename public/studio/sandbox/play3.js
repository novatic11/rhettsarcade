// Playtesting a Sandbox game: the same frame as every other playtest, with the 3D game inside.
import {h,icon,fill,toast} from '../editor/bits.js';
import {toggle,select} from '../editor/fields.js';
import {Playtest} from '../editor/play.js';
import {Game3} from './game.js';
import {StudioAudio} from '../engine/audio.js';
import {loadFonts} from '../engine/fonts.js';
import {cleanGame} from '../engine/validate.js';
import {WEATHERS} from './kit.js';
import {shotOf} from './look.js';
const VALUES=[['money','Money',s=>s.money,(s,v)=>{s.money=v;}],['score','Score',s=>s.score,(s,v)=>{s.score=v;}],['hp','Health',s=>Math.round(s.me.hp),(s,v)=>{s.me.hp=Math.max(1,v);}],['lives','Lives',s=>s.lives,(s,v)=>{s.lives=v;}],['hour','Time of day',s=>Math.round(s.hour*10)/10,(s,v)=>{s.hour=((v%24)+24)%24;}],['grav','Gravity',s=>s.grav,(s,v)=>{s.grav=v;}]];
export class Play3 extends Playtest{
 constructor(ed,o){super(ed,o);this.piece='';this.here=false;}
 def(){return cleanGame(this.ed.def);}
 async start(){
  const run=this.run=(this.run||0)+1,o=this.o;this.game?.stop();this.audio?.stopMusic();clearInterval(this.timer);this.problems=[];this.paintBar();fill(this.box,h('p.pt-wait','Building the world…'));await Promise.all([loadFonts(['Fredoka']),new Promise(r=>setTimeout(r,30))]);if(run!==this.run||!this.el.isConnected)return;
  const root=h('div.pt-canvas.w3-game');fill(this.box,root);this.size();this.audio=this.audio||new StudioAudio();this.audio.setMuted(!!o.mute);this.audio.unlock();const w=this.ed.world,at=this.here?{x:w.cam.x,z:w.cam.z,yaw:w.cam.yaw}:null;
  this.game=new Game3(root,this.def(),{audio:this.audio,save:o.keep?this.ed.testSave||null:null,touch:o.touch,test:true,world:this.scene,skipTitle:!!this.scene,at,host:{save:s=>{this.ed.testSave=s;},reset:()=>{this.ed.testSave=null;},state:(n,d)=>{if(n==='level'){this.now=d;this.paintBar();}if(n==='win')this.ed.tutor?.did('win');this.ed.tutor?.did('game-'+n);},problem:p=>{if(this.problems.length<20&&!this.problems.includes(p.text)){this.problems.push(p.text);this.tick();if(!o.panel)toast('Something went wrong in the game: '+p.text,'bad');}}}});
  if(o.mute)this.game.mute(true);await this.game.boot();if(run!==this.run)return;this.game.run();this.game.canvas.focus();this.paintPanel();this.timer=setInterval(()=>this.tick(),300);this.f0=0;}
 paintBar(){super.paintBar();const s=this.bar.querySelector('select');if(s)s.after(h('button.pt-opt',{'aria-pressed':String(!!this.here),title:'Start at the place you were looking at',onclick:()=>{this.here=!this.here;if(this.here&&!this.scene)this.scene=this.ed.scene.id;this.start();}},icon('target',18),'Start here'));}
 snap(){const g=this.game;if(!g||g.mode==='title'){toast('Start playing first, then take a picture.','bad');return;}const c=g.cam,l=shotOf(g.sim.scene,[...c.eye,...c.target,Math.min(1.5,c.fov)],g.sim);this.ed.shots.unshift(l);this.ed.shots.length=Math.min(8,this.ed.shots.length);this.box.animate?.([{filter:'brightness(2.4)'},{filter:'none'}],{duration:280});toast('Picture taken. Use it under Settings, Cover, Game moment.','good');g.canvas.focus();}
 paintPanel(){const o=this.o;this.panel.hidden=!o.panel;this.el.classList.toggle('with-panel',o.panel);if(!o.panel)return;this.cells=new Map();const S=()=>this.game?.sim;
  const cell=([k,n,,set])=>{const i=h('input.st-num',{'aria-label':n,onkeydown:e=>{e.stopPropagation();if(e.key==='Enter')e.target.blur();},onchange:e=>{const v=Number(e.target.value);if(Number.isFinite(v)&&S()?.me)set(S(),v);}});this.cells.set(k,i);return h('label',h('span',n),i);};
  this.stats=h('div.pt-stats');this.errEl=h('div.pt-errs');fill(this.panel,h('section',h('h3','Change values live'),h('div.pt-vars',VALUES.map(cell)),h('div.st-row',h('label.st-label','Weather'),select(WEATHERS,S()?.weather,v=>{S().weather=v;},'Weather'))),h('section',h('div.st-row.inline',h('label.st-label','Keep test progress between runs'),toggle(o.keep,v=>{o.keep=v;if(!v)this.ed.testSave=null;},'Keep test progress')),h('p','Test progress never mixes with real players’ saves.')),h('section',h('h3','Right now'),this.stats),h('section',h('h3','Problems'),this.errEl));this.tick();}
 tick(){const g=this.game,s=g?.sim;if(!s?.me)return;const t=performance.now(),n=s.tick,fps=this.f0?Math.round((n-this.n0)/((t-this.f0)/1000)):0;this.f0=t;this.n0=n;if(!this.o.panel||!this.stats)return;for(const [k,,get] of VALUES){const i=this.cells.get(k);if(i&&document.activeElement!==i)i.value=get(s);}
  fill(this.stats,[['Steps each second',fps],['Vehicles',s.cars.length],['Characters',s.chars.length],['Things in the world',s.solids.all.size],['Wrecked so far',s.stats.smashed],['Player is at',Math.round(s.me.x)+', '+Math.round(s.me.z)]].map(([a,b])=>h('div',h('span',a),h('b',String(b)))));fill(this.errEl,this.problems.length?this.problems.map(p=>h('div.bad',icon('warn',15),p)):h('p.ok',icon('check',15),'No problems.'));}
}
