// The 3D canvas in the Sandbox editor: fly around, place things, drag them, paint and sculpt the ground.
import {h,icon,toast} from '../editor/bits.js';
import {View} from './view.js';
import {EditSim} from './look.js';
import {Maker3} from './maker.js';
import {CELL,STEP,packRuns,packPaint,readPaint} from './ground.js';
import {modelOf,shapeOf} from './models.js';
import {trs,Shape,PAINT} from './mesh.js';
import {KINDS,WORLD_PROPS,LIMITS3,kindOf,full} from './kit.js';
import {slim} from './clean.js';
import {newId} from '../engine/kit.js';
import {clamp} from './tools.js';
const R2=v=>Math.round(v*100)/100,shape=f=>{const s=new Shape();f(s);return s;};
const RING=shape(s=>s.c('#ffffff',PAINT).ring(1,.05,32,0,0,0,{},'y')),CUBE=shape(s=>s.c('#ffffff',PAINT).box(1,1,1,0,-.5,0)),FLAG=shape(s=>s.c('#ffffff',PAINT).cyl(.06,.06,1,6));
export const BRUSHES=['paint','sculpt','district','scatter','erase'];
export class World3{
 constructor(canvas,ed){
  this.c=canvas;this.ed=ed;this.sel=new Set();this.tool='select';this.snap=true;this.stamp=null;this.cam={x:0,y:0,z:0,yaw:.6,pitch:-.62,dist:60,z1:1};this.keysDown=new Set();this.paused=false;this.mouse=null;
  this.opts={code:'r',size:1,up:'up',radius:14,power:1,kind:'downtown',roads:true,clear:true,random:true,many:3};this.view=new View(canvas,{});this.view.edit=true;this.pins=new Map();this.fly=0;
  const on=(t,k,f,o)=>t.addEventListener(k,f,o);on(canvas,'pointerdown',e=>this.down(e));on(canvas,'pointermove',e=>this.move(e));on(canvas,'pointerup',e=>this.up(e));on(canvas,'pointercancel',e=>this.up(e));on(canvas,'pointerleave',()=>{if(!this.act){this.mouse=null;this.ghost(null);this.redraw();}});on(canvas,'contextmenu',e=>e.preventDefault());on(canvas,'wheel',e=>{e.preventDefault();this.wheel(e);},{passive:false});
  on(window,'keydown',e=>this.key(e,true));on(window,'keyup',e=>this.key(e,false));on(window,'blur',()=>this.keysDown.clear());new ResizeObserver(()=>this.redraw()).observe(canvas);
  this.handles=h('div.w3-handles',{hidden:true},this.handle('turn','undo','Turn'),this.handle('lift','up','Raise or lower'),this.handle('size','full','Size'));canvas.parentElement?.append(this.handles);this.last=0;requestAnimationFrame(t=>this.loop(t));
 }
 get scene(){return this.ed.scene;}
 /** Builds the world again from the project. */
 load(reset){
  const s=this.scene;this.sim=new EditSim({...this.ed.def,start:s.id});this.sim.load(s.id);this.sim.in.yaw=0;this.paint=Array.from(this.sim.T.paint);for(const id of this.sel)if(!s.objects.some(o=>o.id===id))this.sel.delete(id);this.view.show(this.sim);this.temp=[];this.ghost(null);
  if(reset){const o=s.objects.find(q=>q.t==='start')||{x:0,z:0,r:180},q=this.cam,S=this.sim.solids;Object.assign(q,{x:o.x,z:o.z,yaw:(o.r||0)*Math.PI/180+.35,pitch:-.55,dist:48,up:0});this.sel.clear();
   // Start where nothing stands between the camera and the player.
   for(let i=0;i<24;i++){this.settle();const e=this.eye(),y=q.y+3,l=Math.hypot(e[0]-q.x,e[1]-y,e[2]-q.z);if(!S.ray([q.x,y,q.z],[(e[0]-q.x)/l,(e[1]-y)/l,(e[2]-q.z)/l],l+4,{ground:false}))break;q.yaw+=.8;if(i%8===7)q.pitch-=.25;}}
  this.settle();this.redraw();}
 /** Rebuilds without losing the view or the selection. */
 rebuild(){this.load(false);}
 settle(){const T=this.sim.T,q=this.cam;q.x=clamp(q.x,-T.half,T.half);q.z=clamp(q.z,-T.half,T.half);q.y=T.at(q.x,q.z)+(q.up||0);}
 redraw(){this.dirty=true;}
 eye(){const q=this.cam,c=Math.cos(q.pitch),d=[Math.sin(q.yaw)*c,Math.sin(q.pitch),Math.cos(q.yaw)*c],e=[q.x-d[0]*q.dist,q.y+1-d[1]*q.dist,q.z-d[2]*q.dist],f=this.sim.T.at(e[0],e[2])+1;if(e[1]<f)e[1]=f;return e;}
 loop(t){requestAnimationFrame(q=>this.loop(q));const dt=Math.min(.1,(t-this.last)/1000||0);this.last=t;if(this.paused||document.hidden||!this.sim)return;const K=this.keysDown;
  if(K.size){const s=Math.max(8,this.cam.dist*1.1)*(K.has('ShiftLeft')||K.has('ShiftRight')?2.4:1)*dt,f=(K.has('KeyW')?1:0)-(K.has('KeyS')?1:0),r=(K.has('KeyD')?1:0)-(K.has('KeyA')?1:0),y=this.cam.yaw;if(f||r){this.cam.x+=(Math.sin(y)*f-Math.cos(y)*r)*s;this.cam.z+=(Math.cos(y)*f+Math.sin(y)*r)*s;this.settle();this.dirty=true;}const a=(K.has('KeyQ')?1:0)-(K.has('KeyE')?1:0);if(a){this.cam.yaw+=a*1.7*dt;this.dirty=true;}}
  if(!this.dirty&&t-(this.drawn||0)<(this.stamp||this.sel.size?120:500))return;this.dirty=false;this.draw(Math.min(.1,(t-(this.drawn||t))/1000));this.drawn=t;}
 draw(dt=0){const v=this.view,e=this.eye(),q=this.cam;v.mark=this.sel;v.low=this.scene.objects.length>1100;this.sim.P.fog=Math.max(full(WORLD_PROPS,this.scene.p).fog,q.dist*7+300);const was=this.sim.weather;if(['fog','sand','storm'].includes(was))this.sim.weather='cloudy';if(this.sim.hour>19.5||this.sim.hour<6)this.sim.hour=19.2;
  v.frame({eye:e,target:[q.x,q.y+1,q.z],fov:.95,near:.2,range:clamp(q.dist*.9,40,190)},dt,{focus:[q.x,q.y,q.z],extra:(w,G)=>this.extra(G)});this.sim.weather=was;this.sim.hour=full(WORLD_PROPS,this.scene.p).time;this.placeHandles();}
 /** Rings around what is chosen, the grid, brushes and lines between linked things. */
 extra(G){const T=this.sim.T,put=(x,z,r,c,y)=>G.add(RING,trs(x,(y??T.at(x,z))+.15,z,0,0,0,r,1,r),...c);
  for(const o of this.chosen()){const r=this.radius(o);put(o.x,o.z,r+.3,[1,.62,.02],T.at(o.x,o.z)+(o.y||0));if(o.y>1.2)G.add(FLAG,trs(o.x,T.at(o.x,o.z),o.z,0,0,0,1,o.y,1),1,.62,.02);if(o.p?.move&&o.p.move!=='spin'){const p=full(KINDS.prop.props,o.p),a=(o.r||0)*Math.PI/180,d=p.dist,[dx,dy,dz]=p.move==='up'?[0,d,0]:p.move==='front'?[Math.sin(a)*d,0,Math.cos(a)*d]:p.move==='side'?[Math.cos(a)*d,0,-Math.sin(a)*d]:[0,0,0];for(let i=1;i<=8;i++)G.add(CUBE,trs(o.x+dx*i/8,T.at(o.x,o.z)+(o.y||0)+1+dy*i/8,o.z+dz*i/8,0,0,0,.25),1,.3,.9);}}
  const m=this.mouse,b=this.tool;if(m&&b==='sculpt'){const R=this.opts.radius,n=28;for(let i=0;i<n;i++){const a=i/n*6.283,x=m[0]+Math.sin(a)*R,z=m[1]+Math.cos(a)*R;G.add(CUBE,trs(x,T.at(x,z)+.3,z,a,0,0,.5,.5,1.6),1,.62,.02);}}
  if(m&&b==='scatter'){const R=this.opts.many*3+2;put(m[0],m[1],R,[.1,.9,.5]);}
  if(m&&b==='paint'){const n=this.opts.size,i=Math.floor((m[0]+T.half)/CELL-(n-1)/2),j=Math.floor((m[1]+T.half)/CELL-(n-1)/2);this.frameCells(G,i,j,i+n-1,j+n-1,[1,.62,.02]);}
  if(this.rect)this.frameCells(G,...this.rect,[1,.15,.6]);else if(m&&b==='district'){const i=Math.floor((m[0]+T.half)/CELL),j=Math.floor((m[1]+T.half)/CELL);this.frameCells(G,i,j,i,j,[1,.15,.6]);}
 }
 frameCells(G,i0,j0,i1,j1,c){const T=this.sim.T,at=(x,z)=>T.at(clamp(x,-T.half,T.half-.1),clamp(z,-T.half,T.half-.1))+.5,n=(i1-i0+1)*2,m=(j1-j0+1)*2,x0=i0*CELL-T.half,z0=j0*CELL-T.half;for(let i=0;i<=n;i++)for(const z of [z0,z0+m*STEP])if(i<n)G.add(CUBE,trs(x0+i*STEP+2.5,at(x0+i*STEP+2.5,z),z,0,0,0,5,.5,.5),...c);for(let j=0;j<m;j++)for(const x of [x0,x0+n*STEP])G.add(CUBE,trs(x,at(x,z0+j*STEP+2.5),z0+j*STEP+2.5,0,0,0,.5,.5,5),...c);}
 radius(o){if(o.t==='zone')return o.p?.r||3;if(o.t==='start')return 1.2;if(o.t==='sign')return 1;const s=shapeOf(o.m).size,k=o.s||1;return Math.max(.5,Math.hypot(s[0],s[2])/2*k*(o.t==='char'?.8:1));}

 // ---------- Finding what is under the pointer ----------
 at(e){const r=this.c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height];}
 ray(e){const [x,y]=this.at(e);return this.view.gl.ray(x,y);}
 /** Where the pointer meets the world. skip leaves out things being moved. */
 spot(e,skip,surfaces=true){const {o,d}=this.ray(e),S=this.sim.solids,off=[];if(skip)for(const id of skip){const s=S.all.get(id);if(s){off.push(s);S.lift(s);}}const q=surfaces?S.ray(o,d,1500):null;let p=q&&q.s&&q.ny>.5?q:null;if(!p)p=S.ray(o,d,1500,{ground:true,skip:null});if(p?.s&&p.ny<=.5){const g=this.onGround(o,d);if(g)p=g;}if(!surfaces||!p){p=this.onGround(o,d)||p;}for(const s of off)S.put(s);if(!p)return null;const gy=this.sim.T.at(p.x,p.z);return {x:p.x,z:p.z,y:p.s&&p.y-gy>.25?p.y-gy:0};}
 onGround(o,d){const T=this.sim.T;let a=0,p=o[1]-T.at(o[0],o[2]);for(let t=2;t<1600;t+=Math.max(1.5,t*.015)){const h=o[1]+d[1]*t-T.at(o[0]+d[0]*t,o[2]+d[2]*t);if(h<0&&p>=0){let lo=a,hi=t;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(o[1]+d[1]*m<T.at(o[0]+d[0]*m,o[2]+d[2]*m))hi=m;else lo=m;}return {x:o[0]+d[0]*hi,y:o[1]+d[1]*hi,z:o[2]+d[2]*hi};}a=t;p=h;}return null;}
 pick(e){const {o,d}=this.ray(e);let best=1e9,id=null;const q=this.sim.solids.ray(o,d,1500,{ground:false});if(q&&!String(q.s.id).startsWith('#')){best=q.t;id=q.s.id;}const g=this.onGround(o,d),gt=g?Math.hypot(g.x-o[0],g.y-o[1],g.z-o[2]):1e9;if(gt+1<best&&!q?.s?.build){best=Math.min(best,1e9);}
  const ball=(x,y,z,r,k)=>{const vx=x-o[0],vy=y-o[1],vz=z-o[2],t=vx*d[0]+vy*d[1]+vz*d[2];if(t<0||t>best)return;const m=Math.hypot(vx-d[0]*t,vy-d[1]*t,vz-d[2]*t);if(m<Math.max(r,t*.009)){best=t;id=k;}};
  for(const c of this.sim.cars)for(const f of [-.6,0,.6])ball(c.x+Math.sin(c.yaw)*f*c.hl,c.y+c.h*.4,c.z+Math.cos(c.yaw)*f*c.hl,Math.max(c.hw,c.h*.5),c.id);for(const c of this.sim.chars)for(const f of [.25,.6,.9])ball(c.x,c.y+c.h*f,c.z,Math.max(.35,c.r),c.id);for(const i of this.sim.items)ball(i.x,i.y+.5,i.z,.7*i.s,i.id);for(const s of this.scene.objects)if(s.t==='start'){const y=this.sim.T.at(s.x,s.z)+(s.y||0);ball(s.x,y+1,s.z,1.1,s.id);}for(const s of this.sim.signs)ball(s.x,s.y,s.z,1.2,s.id);
  if(g&&(!id||best>gt)){let z0=null,r0=1e9;for(const z of this.sim.zones){const l=Math.hypot(g.x-z.x,g.z-z.z);if(z.y<g.y+6&&l<z.r&&z.r<r0){r0=z.r;z0=z.id;}}if(z0&&(!id||best>gt+2))id=z0;}for(const z of this.sim.zones)if(z.y>g?.y+6||!g)ball(z.x,z.y+1,z.z,z.r,z.id);
  return this.scene.objects.find(q=>q.id===id)||null;}

 // ---------- Pointer ----------
 down(e){
  this.c.focus({preventScroll:true});this.pins.set(e.pointerId,[e.clientX,e.clientY]);try{this.c.setPointerCapture(e.pointerId);}catch{}if(this.pins.size===2){if(this.act?.k==='drag')this.cancel();this.act={k:'pinch',d:this.spread(),m:this.middleOf()};return;}
  const base={x:e.clientX,y:e.clientY,moved:false};if(e.button===2||e.button===0&&e.altKey&&!this.pick(e)){this.act={k:'orbit',...base};return;}if(e.button===1||this.space||this.tool==='pan'){this.act={k:'pan',...base,g:this.grab(e)};return;}if(e.button)return;
  if(this.ed.waitPick){const o=this.pick(e);if(o)this.ed.waitPick(o);return;}
  if(this.stamp&&this.tool!=='scatter'){this.placeStamp(e);return;}
  if(this.brush()){this.act={k:'brush',...base};this.stroke(e,true);return;}
  const o=this.pick(e);if(!o){this.act={k:e.shiftKey?'box':'pan',...base,g:this.grab(e),empty:true};return;}
  if(e.shiftKey){if(this.sel.has(o.id))this.sel.delete(o.id);else this.sel.add(o.id);this.picked();return;}if(!this.sel.has(o.id))this.select([o.id]);
  if(e.altKey){const n=this.ed.copyObjects([...this.sel],0,0);if(n.length){this.rebuild();this.select(n);}}
  const s=this.spot(e,this.sel)||{x:o.x,z:o.z};this.act={k:'drag',...base,o,from:this.chosen().map(q=>({q,x:q.x,z:q.z,y:q.y||0})),sx:s.x,sz:s.z};}
 grab(e){const {o,d}=this.ray(e);const y=this.cam.y;if(d[1]>-.03)return null;const t=(y-o[1])/d[1];return t>0&&t<900?[o[0]+d[0]*t,o[2]+d[2]*t]:null;}
 spread(){const [a,b]=[...this.pins.values()];return Math.hypot(a[0]-b[0],a[1]-b[1]);}
 middleOf(){const [a,b]=[...this.pins.values()];return [(a[0]+b[0])/2,(a[1]+b[1])/2];}
 move(e){
  if(this.pins.has(e.pointerId))this.pins.set(e.pointerId,[e.clientX,e.clientY]);const a=this.act;
  if(a?.k==='pinch'){if(this.pins.size<2)return;const d=this.spread(),m=this.middleOf();this.cam.dist=clamp(this.cam.dist*a.d/Math.max(20,d),3,420);this.cam.yaw-=(m[0]-a.m[0])*.006;this.cam.pitch=clamp(this.cam.pitch-(m[1]-a.m[1])*.004,-1.5,.1);a.d=d;a.m=m;this.redraw();return;}
  if(!a){this.hover(e);return;}const dx=e.clientX-a.x,dy=e.clientY-a.y;if(!a.moved&&Math.hypot(dx,dy)<(e.pointerType==='touch'?8:4))return;a.moved=true;
  if(a.k==='orbit'){this.cam.yaw-=dx*.006;this.cam.pitch=clamp(this.cam.pitch-dy*.005,-1.5,.25);a.x=e.clientX;a.y=e.clientY;}
  else if(a.k==='pan'){const g=a.g&&this.grab(e);if(g){this.cam.x+=a.g[0]-g[0];this.cam.z+=a.g[1]-g[1];}else{const k=this.cam.dist*.0016,y=this.cam.yaw;this.cam.x+=Math.cos(y)*dx*k+Math.sin(y)*dy*k;this.cam.z+=-Math.sin(y)*dx*k+Math.cos(y)*dy*k;a.x=e.clientX;a.y=e.clientY;}const up=this.cam.y;this.settle();this.cam.y=up+(this.cam.y-up)*.2;if(a.g){this.view.gl.camera(this.eye(),[this.cam.x,this.cam.y+1,this.cam.z],.95,0,.2);}}
  else if(a.k==='drag'){const single=a.from.length===1,s=this.spot(e,this.sel,single&&a.o.t!=='zone');if(!s)return;const free=e.ctrlKey||!this.snap,g=v=>free?R2(v):this.grid(a.o)*Math.round(v/this.grid(a.o));const mx=g(a.from.find(q=>q.q===a.o).x+s.x-a.sx)-a.from.find(q=>q.q===a.o).x,mz=g(a.from.find(q=>q.q===a.o).z+s.z-a.sz)-a.from.find(q=>q.q===a.o).z,H=this.sim.T.half+50;for(const f of a.from){f.q.x=R2(clamp(f.x+mx,-H,H));f.q.z=R2(clamp(f.z+mz,-H,H));if(single&&(f.y<.3||a.on)&&kindOf(f.q.m)!==''){a.on=true;if(s.y>.2)f.q.y=R2(s.y);else delete f.q.y;}this.update(f.q);}this.ed.live();}
  else if(a.k==='brush')this.stroke(e,false);else if(a.k==='box')this.boxTo(e,a);this.redraw();}
 up(e){this.pins.delete(e.pointerId);const a=this.act;if(!a)return;if(a.k==='pinch'){if(!this.pins.size)this.act=null;return;}this.act=null;
  if(a.k==='drag'&&a.moved){this.ed.store.commit(a.from.length>1?'Move '+a.from.length+' things':'Move '+this.ed.nameOf(a.o).toLowerCase());this.rebuild();this.ed.tutor?.did('move');}
  else if(a.k==='brush')this.endStroke(e);else if(a.k==='pan'&&!a.moved&&a.empty)this.select([]);else if(a.k==='box'){this.ed.el.stage.querySelector('.w3-box')?.remove();if(a.moved)this.select(this.inBox(a,e));}else if(a.k==='orbit'&&!a.moved&&this.stamp)this.setStamp(null);this.settle();this.redraw();}
 cancel(){const a=this.act;if(a?.from)for(const f of a.from){f.q.x=f.x;f.q.z=f.z;if(f.y)f.q.y=f.y;else delete f.q.y;this.update(f.q);}this.act=null;}
 boxTo(e,a){const p=this.ed.el.stage,r=p.getBoundingClientRect();let b=p.querySelector('.w3-box');if(!b)p.append(b=h('div.w3-box'));b.style.cssText='left:'+(Math.min(a.x,e.clientX)-r.left)+'px;top:'+(Math.min(a.y,e.clientY)-r.top)+'px;width:'+Math.abs(e.clientX-a.x)+'px;height:'+Math.abs(e.clientY-a.y)+'px';}
 inBox(a,e){const r=this.c.getBoundingClientRect(),x0=(Math.min(a.x,e.clientX)-r.left)/r.width,x1=(Math.max(a.x,e.clientX)-r.left)/r.width,y0=(Math.min(a.y,e.clientY)-r.top)/r.height,y1=(Math.max(a.y,e.clientY)-r.top)/r.height;return this.scene.objects.filter(o=>{const p=this.view.gl.project(o.x,this.sim.T.at(o.x,o.z)+(o.y||0)+1,o.z);return p&&p[0]>x0&&p[0]<x1&&p[1]>y0&&p[1]<y1;}).map(o=>o.id);}
 wheel(e){const before=this.grab(e),k=Math.exp(clamp(e.deltaY,-240,240)*.0014);this.cam.dist=clamp(this.cam.dist*k,3,460);if(before){this.settle();this.view.gl.camera(this.eye(),[this.cam.x,this.cam.y+1,this.cam.z],.95,0,.2);const after=this.grab(e);if(after){this.cam.x+=before[0]-after[0];this.cam.z+=before[1]-after[1];this.settle();}}this.zoomed?.();this.redraw();}
 hover(e){const b=this.tool;if(this.stamp&&b!=='scatter'){const s=this.spot(e,['#0']);if(s)this.ghost(s,e);}else if(this.brush()){const s=this.spot(e,null,false);this.mouse=s?[s.x,s.z]:null;}else{const o=this.pick(e);this.c.style.cursor=this.ed.waitPick?(o?'crosshair':'default'):this.tool==='pan'||this.space?'grab':o?'pointer':'default';this.c.title='';}this.redraw();}
 key(e,on){if(!on){this.keysDown.delete(e.code);return;}if(e.ctrlKey||e.metaKey||e.altKey||this.paused||this.ed.test||this.ed.view!=='stage'||document.querySelector('dialog[open]')||e.target.matches?.('input:not([type=range]),textarea,select'))return;if(['KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ShiftLeft','ShiftRight'].includes(e.code))this.keysDown.add(e.code);}

 // ---------- Choosing and placing ----------
 grid(o){return o.t==='prop'&&modelOf(o.m)?.cat==='play'?1:.5;}
 chosen(){return this.scene.objects.filter(o=>this.sel.has(o.id));}
 select(ids){this.sel=new Set(ids);this.picked();}
 picked(){this.ed.picked();this.redraw();}
 brush(){return BRUSHES.includes(this.tool);}
 cursor(){this.c.style.cursor=this.brush()||this.stamp?'crosshair':this.tool==='pan'||this.space?'grab':'default';}
 middle(){return [this.cam.x,this.cam.z];}
 setStamp(s){this.stamp=s;if(s){if(this.tool!=='scatter')this.tool='select';this.sel.clear();this.ed.picked();this.turn=s.r||0;}else this.ghost(null);this.ed.paintTools();this.ed.stampChanged();this.cursor();this.redraw();}
 setStampQuiet(){this.stamp=null;this.ghost(null);}
 make(s,x,z,y=0){const o={id:newId('o'),t:s.t};if(s.m)o.m=s.m;o.x=R2(x);o.z=R2(z);if(y>.2)o.y=R2(y);for(const k of ['r','s','c','n'])if(s[k])o[k]=s[k];if(s.p){const p=slim(KINDS[s.t].props,{...full(KINDS[s.t].props,{}),...s.p});if(Object.keys(p).length)o.p=p;}return o;}
 ghost(s,e){const S=this.sim;for(const o of this.temp||[])this.drop(o.id);this.temp=[];if(!s||!this.stamp)return;const free=e?.ctrlKey||!this.snap,q=this.stamp,g=v=>free?v:Math.round(v/this.grid(q))*this.grid(q);const o={...this.make({...q,r:this.turn},g(s.x),g(s.z),s.y),id:'#0'};this.temp=[o];S.put(o);if(o.t==='start')this.scene.objects.includes(o)||(this.startGhost=o);this.mouse=[o.x,o.z];}
 placeStamp(e){const s=this.spot(e,['#0']);if(!s)return;this.ghost(s,e);const o=this.temp[0];if(!o)return;const ok=this.addObject({...this.stamp,r:this.turn},o.x,o.z,o.y);if(!ok)return;this.ed.audio.unlock();this.ed.audio.play('place');if(!e.shiftKey&&e.pointerType!=='touch'||this.stamp.t==='start'){const id=ok.id;this.setStamp(null);this.select([id]);}else this.ghost(s,e);}
 addObject(s,x,z,y=0,quiet){const l=this.scene.objects;if(l.length>=LIMITS3.objects){toast('This world is full.','bad');return null;}const o=s.id?s:this.make(s,x,z,y);l.push(o);this.sim.put(o);if(!quiet){this.ed.store.commit('Add '+this.ed.nameOf(o).toLowerCase());this.ed.tutor?.did('place');this.redraw();}return o;}
 drop(id){const S=this.sim,s=S.solids.all.get(id);if(s)S.solids.remove(s);for(const k of ['cars','chars','items','zones','signs','movers']){const l=S[k],i=l.findIndex(q=>(q.id||q.s?.id)===id);if(i>=0)l.splice(i,1);}S.things.delete(id);}
 /** Puts one thing back after it changed. */
 update(o){this.drop(o.id);this.view.merged.delete(o.id);this.sim.put(o);this.redraw();}
 nudge(dx,dz){for(const o of this.chosen()){o.x=R2(o.x+dx);o.z=R2(o.z+dz);this.update(o);}this.ed.touch('Move','nudge');}
 rotate(by){const c=this.chosen();if(this.stamp){this.turn=((this.turn+by)%360+360)%360;const s=this.temp[0];if(s)this.ghost({x:s.x,z:s.z,y:s.y||0});this.redraw();return;}if(!c.length)return;if(c.length>1){const x=c.reduce((n,o)=>n+o.x,0)/c.length,z=c.reduce((n,o)=>n+o.z,0)/c.length,a=by*Math.PI/180;for(const o of c){const X=o.x-x,Z=o.z-z;o.x=R2(x+X*Math.cos(a)+Z*Math.sin(a));o.z=R2(z-X*Math.sin(a)+Z*Math.cos(a));}}for(const o of c){o.r=R2((((o.r||0)+by)%360+360)%360);this.update(o);}this.ed.touch('Turn','turn');this.ed.live();}

 // ---------- The round handles beside what is chosen ----------
 handle(k,ico,label){const b=h('button.w3-h',{title:label+' (drag)','aria-label':label,data:{k}},icon(ico,18));let a=null;b.onpointerdown=e=>{e.preventDefault();e.stopPropagation();b.setPointerCapture(e.pointerId);a={x:e.clientX,y:e.clientY,l:this.chosen().map(o=>({o,r:o.r||0,y:o.y||0,s:o.s||1}))};};
  b.onpointermove=e=>{if(!a)return;const dx=e.clientX-a.x,dy=a.y-e.clientY,free=e.ctrlKey||!this.snap;for(const q of a.l){if(k==='turn'){const r=q.r+dx*.7;q.o.r=R2(((free?r:Math.round(r/15)*15)%360+360)%360);}if(k==='lift'){const y=q.y+dy*this.cam.dist*.0022,v=free?y:Math.round(y*2)/2;if(Math.abs(v)>.05)q.o.y=R2(clamp(v,-30,300));else delete q.o.y;}if(k==='size'&&q.o.t!=='zone'&&q.o.t!=='start'){const s=clamp(q.s*Math.exp(dx*.006),.1,12);q.o.s=Math.round(s*(free?100:10))/(free?100:10);}if(k==='size'&&q.o.t==='zone'){const r=(q.zr??=q.o.p?.r||3)*Math.exp(dx*.006);(q.o.p||(q.o.p={})).r=clamp(Math.round(r*2)/2,1,120);}this.update(q.o);}this.ed.live();};
  b.onpointerup=b.onpointercancel=()=>{if(!a)return;a=null;this.ed.store.commit({turn:'Turn',lift:'Raise or lower',size:'Change size'}[k]);this.ed.paintInspect();this.ed.tutor?.did(k);};return b;}
 placeHandles(){const c=this.chosen(),H=this.handles;if(!c.length||this.act?.k==='drag'||this.ed.view!=='stage'){if(!H.hidden)H.hidden=true;return;}let x=0,y=0,z=0;for(const o of c){x+=o.x;z+=o.z;y+=this.sim.T.at(o.x,o.z)+(o.y||0);}const n=c.length,p=this.view.gl.project(x/n,y/n,z/n);if(!p){H.hidden=true;return;}H.hidden=false;const w=this.c.clientWidth,hh=this.c.clientHeight;H.style.transform='translate('+clamp(p[0]*w,80,w-80).toFixed(0)+'px,'+clamp(p[1]*hh+26,60,hh-60).toFixed(0)+'px) translate(-50%,0)';}

 // ---------- Brushes ----------
 stroke(e,first){
  const s=this.spot(e,null,false);if(!s)return;const T=this.sim.T,O=this.opts;this.mouse=[s.x,s.z];const i=Math.floor((s.x+T.half)/CELL),j=Math.floor((s.z+T.half)/CELL);
  if(this.tool==='paint'){const n=O.size,a=i-Math.floor((n-1)/2),b=j-Math.floor((n-1)/2);let hit=false;for(let y=b;y<b+n;y++)for(let x=a;x<a+n;x++){if(x<0||y<0||x>=T.size||y>=T.size)continue;const k=y*T.size+x;if(T.paint[k]!==O.code){T.paint[k]=O.code;hit=true;}}if(hit){this.view.reground([a*2-1,b*2-1,(a+n)*2,(b+n)*2]);this.view.redeco();}}
  else if(this.tool==='sculpt'){if(first){this.delta=Float32Array.from(T.delta);this.flatTo=T.at(s.x,s.z);this.act.t=0;}const now=performance.now();if(!first&&now-this.act.t<30)return;this.act.t=now;const R=O.radius,n=T.n,i0=Math.max(0,Math.ceil((s.x-R+T.half)/STEP)),i1=Math.min(n-1,Math.floor((s.x+R+T.half)/STEP)),j0=Math.max(0,Math.ceil((s.z-R+T.half)/STEP)),j1=Math.min(n-1,Math.floor((s.z+R+T.half)/STEP)),was=O.up==='smooth'?Float32Array.from(T.height):null;
   for(let y=j0;y<=j1;y++)for(let x=i0;x<=i1;x++){const d=Math.hypot(x*STEP-T.half-s.x,y*STEP-T.half-s.z)/R;if(d>1)continue;const k=y*n+x,w=(1-d*d)**2*O.power;let by=0;if(O.up==='up')by=w*1.1;else if(O.up==='down')by=-w*1.1;else if(O.up==='flat')by=(this.flatTo-T.height[k])*Math.min(1,w*.5);else{let sum=0,c=0;for(const [a,b] of [[-1,0],[1,0],[0,-1],[0,1]]){const u=x+a,v=y+b;if(u>=0&&v>=0&&u<n&&v<n){sum+=was[v*n+u];c++;}}by=(sum/c-T.height[k])*Math.min(1,w*.6);}const next=clamp(this.delta[k]+by*4,-240,400);T.height[k]+=(next-this.delta[k])/4;this.delta[k]=next;}this.view.reground([i0-1,j0-1,i1+1,j1+1]);}
  else if(this.tool==='district'){const c=v=>clamp(v,0,T.size-1);if(first)this.act.c=[c(i),c(j)];const [a,b]=this.act.c;this.rect=[Math.min(a,c(i)),Math.min(b,c(j)),Math.max(a,c(i)),Math.max(b,c(j))];}
  else if(this.tool==='scatter'){const now=performance.now();if(!this.stamp){if(first)toast('Pick something from Things first, then scatter it.');return;}if(!first&&now-this.act.t<110)return;this.act.t=now;const R=O.many*3+2;for(let q=0;q<O.many;q++){const a=Math.random()*6.283,l=Math.sqrt(Math.random())*R,x=s.x+Math.sin(a)*l,z=s.z+Math.cos(a)*l,r=this.radius({...this.stamp,x,z});if(this.scene.objects.some(o=>o.m&&Math.hypot(o.x-x,o.z-z)<(r+this.radius(o))*.62))continue;const o=this.addObject({...this.stamp,r:O.random?Math.round(Math.random()*359):this.turn,s:O.random&&['prop','item'].includes(this.stamp.t)&&!modelOf(this.stamp.m)?.rooms?Math.round((.75+Math.random()*.6)*(this.stamp.s||1)*100)/100:this.stamp.s},x,z,0,true);if(!o)break;this.act.hit=true;}}
  else if(this.tool==='erase'){const o=this.pick(e);if(o&&o.t!=='start'){this.scene.objects.splice(this.scene.objects.indexOf(o),1);this.drop(o.id);this.act.hit=true;}}
  this.redraw();}
 endStroke(){const s=this.scene,T=this.sim.T,t=this.tool;if(t==='paint'){s.paint=T.paint.some(v=>v!=='.')?packPaint(T.paint):'';this.ed.store.commit('Paint the ground');this.rebuild();this.ed.tutor?.did('paint');}
  else if(t==='sculpt'&&this.delta){const H=Array.from(this.delta,Math.round);s.high=H.some(v=>v)?packRuns(H):'';this.delta=null;this.ed.store.commit('Shape the land');this.rebuild();this.ed.tutor?.did('sculpt');}
  else if(t==='district'&&this.rect){const r=this.rect;this.rect=null;this.buildDistrict(r);}
  else if(t==='scatter'||t==='erase'){this.ed.store.commit(t==='erase'?'Delete things':'Scatter things');this.ed.picked();}}
 /** Fills a dragged area with a neighbourhood, with roads if asked. */
 buildDistrict([i0,j0,i1,j1]){const s=this.scene,O=this.opts,w=i1-i0+1,d=j1-j0+1;if(w<3||d<3)return toast('Drag out a bigger area, at least 3 squares each way.');const P=full(WORLD_PROPS,s.p),M=new Maker3(P,Math.floor(Math.random()*9999));M.cells=Array.from(readPaint(s.paint,P.size**2));M.T=this.sim.T;const H=P.size*CELL/2,x0=i0*CELL-H,x1=(i1+1)*CELL-H,z0=j0*CELL-H,z1=(j1+1)*CELL-H;
  if(O.clear)s.objects=s.objects.filter(o=>o.t==='start'||o.t==='zone'||o.x<x0||o.x>x1||o.z<z0||o.z>z1);for(const o of s.objects)if(o.m&&o.x>x0-40&&o.x<x1+40&&o.z>z0-40&&o.z<z1+40){const r=this.radius(o)*1.5;M.take(o.x,o.z,r,r);}else if(o.t==='start')M.take(o.x,o.z,6,6);
  const roads=O.roads&&w>=5&&d>=5,cuts=(a,b)=>{if(!roads)return [[a,b]];const n=Math.max(1,Math.round((b-a)/6)),l=[];for(let q=0;q<n;q++){const u=a+Math.round((b-a)*q/n),v=a+Math.round((b-a)*(q+1)/n);l.push([u+1,v-1]);}return l;},X=cuts(i0,i1),Z=cuts(j0,j1);if(roads)M.paint(i0,j0,i1,j1,'r');for(const [a,b] of X)for(const [c,e] of Z)if(b-a>=0&&e-c>=0)M.block(a,c,b-a+1,O.kind,{m:e-c+1});
  let room=LIMITS3.objects-s.objects.length;const before=s.objects.length;for(const o of M.objects){if(room--<=0){toast('This world is full, so some of it was left out.','bad');break;}s.objects.push({...o,id:newId('o')});}s.paint=packPaint(M.cells);this.ed.store.commit('Build a district');this.rebuild();this.ed.audio.unlock();this.ed.audio.play('place');toast('Built '+(s.objects.length-before)+' things. Undo takes them all away.','good');this.ed.tutor?.did('district');}

 // ---------- The view ----------
 zoomAt(k){this.cam.dist=clamp(this.cam.dist/k,3,460);this.zoomed?.();this.redraw();}
 fitAll(){const T=this.sim.T;Object.assign(this.cam,{x:0,z:0,pitch:-.95,dist:T.half*1.9});this.settle();this.zoomed?.();this.redraw();}
 fit(){this.redraw();}
 frame(o){const r=this.radius(o);Object.assign(this.cam,{x:o.x,z:o.z,dist:clamp(r*4.5+9,10,300)});if(this.cam.pitch>-.2)this.cam.pitch=-.5;this.settle();this.cam.y+=o.y||0;this.redraw();}
 /** The view right now, for covers. */
 camNow(){return [...this.eye(),this.cam.x,this.cam.y+1,this.cam.z,.95];}
}
