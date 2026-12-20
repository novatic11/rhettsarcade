// Short hands-on tutorials. Each step points at a real control and moves on when the creator has really done it.
import {h,icon,btn,fill,dialog,local} from './bits.js';
import {TEMPLATES} from '../engine/kit.js';
import {SANDBOX} from '../sandbox/lessons.js';

const count=(ed,t)=>ed.def.scenes.reduce((n,s)=>n+s.objects.filter(o=>!t||o.t===t).length,0),foes=ed=>ed.def.roster.filter(r=>r.kind!=='tower').length;
/** `at` is what to highlight, `when` compares now with how things were when the step began, `on` waits for an event. */
const S=(say,at,o)=>({say,at,...o});
const grew=f=>({mark:f,when:(ed,m)=>f(ed)>m}),changed=f=>({mark:f,when:(ed,m)=>f(ed)!==m});
const moved=f=>({mark:ed=>[ed.scene.id,ed.scene.objects.length,JSON.stringify(ed.scene.objects.map(f))],when:(ed,m)=>ed.scene.id===m[0]&&ed.scene.objects.length===m[1]&&JSON.stringify(ed.scene.objects.map(f))!==m[2]});
const PLAY=(t='Press Playtest and try it out. Press Back to editing when you’re done.')=>S(t,'.pt-stop,[data-tut=play]',{on:'stop'});
const objects=S('Open Objects.','[data-tut=mode-objects]',{when:ed=>ed.mode==='objects'&&ed.view==='stage'}),gameplay=S('Open Gameplay. This is where the rules of your game live.','[data-tut=mode-gameplay]',{when:ed=>ed.mode==='gameplay'}),back=S('Press Done to go back to the level.','[data-tut=bench-done],.bn-acts .st-btn:last-child',{when:ed=>ed.view==='stage'});
const fold=id=>'[data-tut=set-'+id+']';
export const TUTORIALS={
 hello:{name:'A quick look around',mins:1,tiny:1,steps:[S('This is your game, and it already works. The big canvas is your level. Scroll to zoom, and hold Space to move around.','.ed-canvas',{next:1}),S('These five sections hold everything. Start with Objects.','.ed-rail',{next:1}),S('Playtest starts your game right away. Nothing you do in there can break your project.','[data-tut=play]',{next:1}),S('Everything saves by itself. Want to learn by making something? Open Tutorials at the top any time.','[aria-label=Tutorials]',{next:1})]},
 basics:{name:'Make your first game',mins:5,tag:'Start here',steps:[
  S('Nice, your game is made and ready to change. Open Objects to see what you can add.','[data-tut=mode-objects]',{when:ed=>ed.mode==='objects',next:1}),
  S('Drag a coin into the level. Or click the coin, then click where it goes.','[data-tut=ob-coin],[data-tut=ob-gen],[data-tut=ob-plot],.ob-card',grew(ed=>count(ed))),
  S('Now drag it somewhere else. The coloured frame shows what is selected.','.ed-canvas',moved(o=>[o.x,o.y])),
  S('On the right are its options. Make it bigger with the Size slider, or change any setting you like.','.ed-inspect,.ed-canvas',moved(o=>[o.w,o.h,o.a,o.c,o.p,o.fx,o.al,o.r])),
  S('Delete it with the bin button, or press Delete. Undo at the top brings things back.','[data-tut=delete]',{on:'delete',soft:ed=>!ed.world.sel.size}),
  S('Time for a new look. Open Design.','[data-tut=mode-design]',{when:ed=>ed.mode==='design'}),
  S('Pick any theme. Your layout stays the same.','[data-tut=themes]',changed(ed=>ed.def.theme+ed.def.style)),
  S('Now change how it plays. Open Gameplay.','[data-tut=mode-gameplay]',{when:ed=>ed.mode==='gameplay'}),
  S('Open the first card and change something big. How about two jumps in a row, or much more speed?','.dr-fold',changed(ed=>JSON.stringify(ed.def.settings))),
  PLAY('Press Playtest and try your changes. Come back when you’re ready.'),
  S('Your work saves by itself, but you can also save now. Click the status next to the name, then Save now. Ctrl+S works too.','.ed-status',{on:'save',soft:ed=>ed.store.status==='saved'&&ed.tutor?.age()>25}),
  S('Last one. Press Publish to see what’s needed to share a game. You don’t have to publish now.','[data-tut=publish]',{on:'publish-open'}),
  S('That’s everything you need. A title, a description, a tag and one click puts a game in Community. Have fun!','.pb',{next:1,last:1})]},
 platformer:{name:'Build a platformer level',mins:4,steps:[
  S('Let’s start fresh. Add a new level and choose the empty one.','[data-tut=add-level]',grew(ed=>ed.def.scenes.length)),
  S('Open World so you can paint.','[data-tut=mode-world]',{when:ed=>ed.mode==='world'}),
  S('Pick some ground and paint a floor with a gap or two. Hold the mouse and drag.','.gr-grid,[data-tut=tab-ground]',grew(ed=>ed.scene.tiles.runs.reduce((n,r)=>n+r[3],0)+9)),
  objects,S('Add a platform over a gap, then set its Type to Moves on the right.','[data-tut=ob-platform]',{when:ed=>ed.scene.objects.some(o=>o.t==='platform'&&o.p.kind==='move')}),
  S('Place an enemy. Look at its Movement choices while you are there.','[data-tut=ob-enemy]',grew(ed=>count(ed,'enemy'))),
  S('Make sure there is a Goal at the end, so the level can be finished.','[data-tut=ob-goal]',{when:ed=>ed.scene.objects.some(o=>o.t==='goal')}),
  gameplay,S('Open Hero and turn on Dash or Wall jump.',fold('hero'),{when:ed=>ed.def.settings.hero.dash||ed.def.settings.hero.wall}),PLAY()]},
 runner:{name:'Design an endless run',mins:4,steps:[
  S('Runs are stitched together from obstacle pieces. Click one of them down here.','.lv-group:last-child .lv-row',{when:ed=>ed.scene.kind==='segment'}),
  S('Make your own. Press New piece and choose the empty one.','.lv-group:last-child .lv-add',grew(ed=>ed.def.scenes.length)),
  objects,S('Place two or three obstacles. Leave enough room to land between them.','[data-tut=ob-hurdle]',grew(ed=>ed.scene.objects.filter(o=>o.t==='hurdle').length+1)),
  S('Add coins that show the safe way through.','[data-tut=ob-coin]',grew(ed=>count(ed,'coin')+1)),
  S('Playtest now runs only this piece, so you can tune it. Come back when it feels fair.','.pt-stop,[data-tut=play]',{on:'stop'}),
  gameplay,S('Open Running and change the starting speed or how fast it speeds up.',fold('run'),changed(ed=>JSON.stringify(ed.def.settings.run))),
  S('Want drama? Open Boss visits and switch them on.',fold('boss'),{when:ed=>ed.def.settings.boss.on,next:'Maybe later'}),PLAY('Run again. In the list at the top, choose an environment to play the whole thing.')]},
 bullet:{name:'Make a bullet storm',mins:4,steps:[
  gameplay,S('Open Enemies and bosses.','[data-tut=view-roster]',{when:ed=>ed.view==='roster'}),
  S('Make a new enemy. Pick any picture you like.','[data-tut=add-enemy]',grew(foes)),
  S('Choose how it moves, then change its Pattern to something wild, like Spiral or Flower.','[data-tut=ro-edit]',changed(ed=>JSON.stringify(ed.def.roster.map(r=>r.p.atk)))),
  S('Now open Waves, to say when it arrives.','[data-tut=view-waves]',{when:ed=>ed.view==='waves'}),
  S('Add a wave. Or let the wand button make a whole set for you.','.bn-narrow .st-add,.bn-acts',grew(ed=>ed.def.scenes.reduce((n,s)=>n+(s.p.waves||[]).length,0))),
  back,S('Open Weapon and give the player something stronger.',fold('weapon'),changed(ed=>JSON.stringify(ed.def.settings.weapon))),PLAY('Try to survive! Hold Shift to move slowly and squeeze through gaps.')]},
 tower:{name:'Defend a path',mins:4,steps:[
  S('Click the enemy path in the level. Dots appear along it.','.ed-canvas',{when:ed=>ed.world.chosen().some(o=>o.t==='path')}),
  S('Drag a dot to bend the path. Double-click the line to add another dot.','.ed-canvas',changed(ed=>JSON.stringify(ed.scene.objects.filter(o=>o.t==='path').map(o=>o.p.pts)))),
  gameplay,S('Open Towers.','[data-view=roster][data-tone=a]',{when:ed=>ed.view==='roster'}),
  S('Make a new tower and choose its picture.','[data-tut=add-tower]',grew(ed=>ed.def.roster.filter(r=>r.kind==='tower').length)),
  S('Change its Attack. Lightning and frost feel great. Set a price too.','[data-tut=ro-edit]',changed(ed=>JSON.stringify(ed.def.roster.map(r=>r.p)))),
  S('Now open Waves.','[data-tut=view-waves]',{when:ed=>ed.view==='waves'}),
  S('Add a wave and choose who comes.','.bn-narrow .st-add,.bn-acts',grew(ed=>ed.def.scenes.reduce((n,s)=>n+(s.p.waves||[]).length,0))),
  back,PLAY('Build some towers and hold the line.')]},
 tycoon:{name:'Build a money machine',mins:4,steps:[
  objects,S('Place a Money maker.','[data-tut=ob-gen]',grew(ed=>count(ed,'gen'))),
  S('On the right, set its First price and what it Makes each time.','[data-tut=props],.ed-canvas',changed(ed=>JSON.stringify(ed.scene.objects.filter(o=>o.t==='gen').map(o=>o.p)))),
  gameplay,S('Name your money under Money, and set the Starting amount.',fold('money'),changed(ed=>JSON.stringify(ed.def.settings.money))),
  S('Open Shops and upgrades.','[data-tut=view-shops]',{when:ed=>ed.view==='shops'}),
  S('Add something to buy. “All income %” is always popular.','[data-tut=add-item],[data-tut=add-shop]',grew(ed=>ed.def.shops.reduce((n,s)=>n+s.items.length,0))),
  back,S('Open Prestige. Switch it on if players should be able to start over for a bonus.',fold('prestige'),{when:ed=>ed.def.settings.prestige.on,next:'Maybe later'}),PLAY('Earn a little and check the prices feel right.')]},
 puzzle:{name:'Craft a tricky room',mins:4,steps:[
  S('Add a new level and choose the empty one.','[data-tut=add-level]',grew(ed=>ed.def.scenes.length)),
  S('Open World and paint some walls. Leave a path to walk.','[data-tut=mode-world]',{mark:ed=>ed.scene.tiles.runs.reduce((n,r)=>n+r[3],0),when:(ed,m)=>ed.mode==='world'&&ed.scene.tiles.runs.reduce((n,r)=>n+r[3],0)!==m}),
  objects,S('Place a Pushable block.','[data-tut=ob-box]',{when:ed=>ed.scene.objects.some(o=>o.t==='box')}),
  S('Place a Target for it. Make sure the block can actually get there.','[data-tut=ob-target]',{when:ed=>ed.scene.objects.some(o=>o.t==='target')}),
  S('Now a twist. Place a Switch and a Switch gate. They work together when their letters match.','[data-tut=ob-switch]',{when:ed=>ed.scene.objects.some(o=>o.t==='switch')&&ed.scene.objects.some(o=>o.t==='gate'),next:'Skip the twist'}),
  PLAY('Solve your own puzzle. If you can’t, nobody can!'),
  S('Open World, then This level. Add a hint for stuck players.','[data-tut=tab-level],[data-tut=mode-world]',{mark:ed=>ed.scene.p.hints.length,when:(ed,m)=>ed.scene.p.hints.length>m,next:'No hints'})]}
};
TUTORIALS.sandbox=SANDBOX.sandbox;
export const tutorialFor=t=>Object.hasOwn(TUTORIALS,t)?TUTORIALS[t]:null;

export class Tutor{
 constructor(ed,id){this.ed=ed;this.id=id;this.t=ed.lesson?.(id)||tutorialFor(id);this.i=-1;if(!this.t)return;this.card=h('div.tu-card',{role:'dialog','aria-label':'Tutorial'});this.ring=h('div.tu-ring',{'aria-hidden':'true'});document.body.append(this.ring,this.card);ed.tutor?.end?.();ed.tutor=this;this.follow=()=>{if(this.dead)return;this.place();this.raf=requestAnimationFrame(this.follow);};this.timer=setInterval(()=>this.poll(),500);this.go(0);this.follow();}
 age(){return (performance.now()-this.began)/1000;}
 go(i){const s=this.t.steps[i];if(!s)return this.finish();this.i=i;this.step=s;this.began=performance.now();this.got=false;this.base=s.mark?.(this.ed);const n=this.t.steps.length;
  fill(this.card,h('div.tu-top',h('span',this.t.name),btn('st-x','close','',()=>this.end(),{label:'Leave the tutorial'})),h('p',s.say),h('div.tu-foot',h('div.tu-dots',{'aria-label':'Step '+(i+1)+' of '+n},this.t.steps.map((x,k)=>h('i',{class:k<i?'done':k===i?'now':''}))),i>0&&h('button.link',{onclick:()=>this.go(i-1)},'Back'),s.next?h('button.st-btn.go.small',{onclick:()=>this.go(i+1)},s.last||i===n-1?'Finish':typeof s.next==='string'?s.next:'Next'):h('button.link',{onclick:()=>this.go(i+1)},'Skip step')));this.card.classList.remove('pop');void this.card.offsetWidth;this.card.classList.add('pop');}
 did(e){if(this.dead||!this.step)return;if(this.step.on===e&&!this.got)this.win();}
 poll(){const s=this.step;if(this.dead||!s||this.got||this.age()<.35)return;let ok=false;try{ok=s.when?.(this.ed,this.base)||s.soft?.(this.ed);}catch{}if(ok&&!(s.next===1&&!s.when))this.win();}
 win(){if(this.got)return;this.got=true;const i=this.i;this.card.classList.add('yes');setTimeout(()=>{this.card.classList.remove('yes');if(!this.dead&&this.i===i)this.go(i+1);},this.step.mark?900:450);}
 place(){const s=this.step;if(!s)return;const dlg=[...document.querySelectorAll('dialog[open]')].at(-1),host=dlg||document.querySelector('.pt')||document.body;if(this.card.parentElement!==host)host.append(this.ring,this.card);let e=null;for(const q of (s.at||'').split(',')){e=[...document.querySelectorAll(q)].find(x=>x.offsetParent&&(!dlg||dlg.contains(x)));if(e)break;}
  const card=this.card,cw=card.offsetWidth,ch=card.offsetHeight;if(!e){this.ring.style.opacity=0;card.style.left=innerWidth/2-cw/2+'px';card.style.top=dlg?innerHeight-ch-12+'px':innerHeight-ch-150+'px';return;}
  const r=e.getBoundingClientRect(),big=r.width>innerWidth*.45&&r.height>innerHeight*.35;Object.assign(this.ring.style,{opacity:1,left:r.left-5+'px',top:r.top-5+'px',width:r.width+10+'px',height:r.height+10+'px'});let x,y;if(big){x=r.left+r.width/2-cw/2;y=Math.min(r.bottom,innerHeight)-ch-18;}else if(r.right+cw+22<innerWidth&&r.height<innerHeight*.9&&r.left<innerWidth*.5){x=r.right+16;y=r.top+r.height/2-ch/2;}else if(r.left-cw-22>0&&r.width<420){x=r.left-cw-16;y=r.top+r.height/2-ch/2;}else{x=r.left+r.width/2-cw/2;y=r.top>ch+20?r.top-ch-14:r.bottom+14;}
  if(r.top<70&&!big&&r.height<70){x=Math.min(r.left+r.width/2-cw/2,innerWidth-cw-12);y=r.bottom+14;}card.style.left=Math.max(10,Math.min(innerWidth-cw-10,x))+'px';card.style.top=Math.max(10,Math.min(innerHeight-ch-10,y))+'px';}
 async finish(){const id=this.id;this.end();if(!this.t.tiny){const d=await local.get('tutorials')||{};d[id]=1;await local.set('tutorials',d);this.ed.audio.unlock();this.ed.audio.play('level-clear');const more=id==='basics'?this.ed.def.template:'';const v=await dialog({title:'Tutorial done!',cls:'party',body:h('p',more?'Next up, if you like: '+TUTORIALS[more].name+'.':'Keep going with your own ideas. Tutorials are always under the book button.'),actions:more?[['Keep building',false,'soft'],['Start it',more,'go']]:[['Keep building',false,'go']]});if(v)new Tutor(this.ed,v);}}
 end(){this.dead=true;clearInterval(this.timer);cancelAnimationFrame(this.raf);this.card?.remove();this.ring?.remove();if(this.ed.tutor===this)this.ed.tutor=null;}
}
export async function openTutorials(ed){
 const done=await local.get('tutorials')||{},t=ed.def.template,list=['basics',t,...Object.keys(TEMPLATES).filter(x=>x!==t)];
 const pick=await dialog({title:'Tutorials',wide:'mid',body:close=>h('div.tu-list',h('button.tu-item',{onclick:()=>close('hello')},h('i',icon('eye',24)),h('span',h('b',TUTORIALS.hello.name),h('small','1 minute'))),list.map(id=>{const x=TUTORIALS[id],here=id==='basics'&&t!=='sandbox'||id===t;return h('button.tu-item',{data:{here:here?'1':''},onclick:()=>close(id)},h('i',icon(done[id]?'check':'book',24)),h('span',h('b',x.name),h('small',x.mins+' minutes'+(here?'':', opens a new '+(TEMPLATES[id]?.name||'game')+' project')+(done[id]?', finished':''))));}))});
 if(!pick)return;if(pick==='hello'||pick==='basics'&&t!=='sandbox'||pick===t){if(ed.view!=='stage')ed.open('stage');new Tutor(ed,pick);}else{ed.flush();await ed.store.save();ed.store.saved=ed.store.parts;location.href='/?view=create&tutorial='+pick;}
}
