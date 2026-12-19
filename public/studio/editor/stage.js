// A canvas where things can be selected, moved, resized and rotated. The level editor, the HUD and menu editor
// and the thumbnail editor are all built on it, so they feel the same.
const HANDLES=[[-1,-1],[0,-1],[1,-1],[1,0],[1,1],[0,1],[-1,1],[-1,0]],CUR=['nwse','ns','nesw','ew','nwse','ns','nesw','ew'],DEG=Math.PI/180;
const turn=(x,y,r)=>{const c=Math.cos(r*DEG),s=Math.sin(r*DEG);return [x*c-y*s,x*s+y*c];};
export const inside=(b,x,y,pad=0)=>{const [dx,dy]=turn(x-b.x,y-b.y,-(b.r||0));return Math.abs(dx)<=b.w/2+pad&&Math.abs(dy)<=b.h/2+pad;};
export function bounds(list){let a=Infinity,b=Infinity,c=-Infinity,d=-Infinity;for(const q of list){const r=(q.r||0)*DEG,w=Math.abs(q.w*Math.cos(r))+Math.abs(q.h*Math.sin(r)),h=Math.abs(q.w*Math.sin(r))+Math.abs(q.h*Math.cos(r));a=Math.min(a,q.x-w/2);b=Math.min(b,q.y-h/2);c=Math.max(c,q.x+w/2);d=Math.max(d,q.y+h/2);}return {x:(a+c)/2,y:(b+d)/2,w:c-a,h:d-b,r:0};}

/**
 * host supplies: boxes() -> [{id,x,y,w,h,r,lock}] with the front-most last, apply(id,box), paint(ctx), picked(), done(label).
 * Optional: free(id) lets corners stretch, spin(id) allows turning, snapMove(box), snapSize(box), guides() -> {xs,ys}.
 */
export class Stage{
 constructor(canvas,{minZoom=.1,maxZoom=6,rotate=true}={}){
  this.canvas=canvas;this.ctx=canvas.getContext('2d');this.cam={x:0,y:0,z:1};this.sel=new Set();this.minZoom=minZoom;this.maxZoom=maxZoom;this.rotate=rotate;this.drag=null;this.hover=null;this.lines=[];this.space=false;this.dirty=true;this.pointers=new Map();
  const on=(t,f,o)=>canvas.addEventListener(t,f,o);
  const route=(k,cancel)=>e=>{if(e.pointerType==='touch')this.finger(k,e,cancel);else this[k](e,cancel);};on('pointerdown',route('down'));on('pointermove',route('move'));on('pointerup',route('up'));on('pointercancel',route('up',true));on('pointerleave',()=>{this.hover=null;this.ghost=null;this.redraw();});
  on('dblclick',e=>this.double?.(...this.at(e),e));on('contextmenu',e=>{e.preventDefault();if(this.drag)return;const [x,y]=this.at(e),b=this.hit(x,y);if(b&&!this.sel.has(b.id))this.select([b.id]);this.context?.(e,b);});
  on('wheel',e=>{e.preventDefault();const r=canvas.getBoundingClientRect(),px=e.clientX-r.left,py=e.clientY-r.top;if(e.ctrlKey||e.metaKey||!e.shiftKey&&Math.abs(e.deltaY)>=50&&!e.deltaX)this.zoomAt(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)),px,py);else{this.cam.x+=(e.shiftKey?e.deltaY||e.deltaX:e.deltaX)/this.cam.z;this.cam.y+=(e.shiftKey?0:e.deltaY)/this.cam.z;this.keep?.();this.redraw();}},{passive:false});
  this.watch=new ResizeObserver(()=>this.fit());this.watch.observe(canvas);
 }
 destroy(){this.watch.disconnect();cancelAnimationFrame(this.raf);this.dead=true;}
 fit(){const d=Math.min(2,devicePixelRatio||1),w=this.canvas.clientWidth,h=this.canvas.clientHeight;if(!w||!h)return;const first=!this.w;this.w=w;this.h=h;this.d=d;this.canvas.width=Math.round(w*d);this.canvas.height=Math.round(h*d);if(first)this.home?.();this.draw();}
 redraw(){if(!this.raf&&!this.dead)this.raf=requestAnimationFrame(()=>{this.raf=0;this.draw();});}
 at(e){const r=this.canvas.getBoundingClientRect();return [(e.clientX-r.left)/this.cam.z+this.cam.x,(e.clientY-r.top)/this.cam.z+this.cam.y];}
 toScreen(x,y){return [(x-this.cam.x)*this.cam.z,(y-this.cam.y)*this.cam.z];}
 zoomAt(k,px=this.w/2,py=this.h/2){const c=this.cam,z=Math.min(this.maxZoom,Math.max(this.minZoom,c.z*k));c.x+=px/c.z-px/z;c.y+=py/c.z-py/z;c.z=z;this.keep?.();this.redraw();this.zoomed?.(z);}
 frame(b,pad=40,max=2){const z=Math.max(this.minZoom,Math.min(max,(this.w-pad*2)/b.w,(this.h-pad*2)/b.h));this.cam={z,x:b.x-this.w/z/2,y:b.y-this.h/z/2};this.redraw();this.zoomed?.(z);}

 // ---------- Selection ----------
 select(ids,add=false){if(!add)this.sel.clear();for(const i of ids)this.sel.add(i);this.picked?.();this.redraw();}
 picks(){return this.boxes().filter(b=>this.sel.has(b.id));}
 hit(x,y){const pad=3/this.cam.z,l=this.boxes();for(let i=l.length-1;i>=0;i--)if(!l[i].skip&&inside(l[i],x,y,pad))return l[i];return null;}
 target(){const p=this.picks().filter(b=>!b.lock);if(!p.length)return null;return p.length===1?{...p[0],one:true}:bounds(p);}
 handles(b){const z=this.cam.z,pad=6/z,w=b.w/2+pad,h=b.h/2+pad,list=HANDLES.map(([i,j],n)=>{const [x,y]=turn(i*w,j*h,b.r||0);return {n,i,j,x:b.x+x,y:b.y+y};}).filter(q=>b.one?(q.i&&q.j)||(q.i?h*z>15:w*z>15):q.i&&q.j);const spin=this.rotate&&(!b.one||!this.spin||this.spin(b.id));if(spin){const [x,y]=turn(0,-h-24/z,b.r||0);list.push({n:8,x:b.x+x,y:b.y+y,spin:true});}return list;}
 grab(x,y){const b=this.target();if(!b||this.locked?.())return null;const r=(this.coarse?20:9)/this.cam.z;return this.handles(b).find(q=>Math.hypot(q.x-x,q.y-y)<r)||null;}

 // ---------- Pointer ----------
 /** One finger works like the mouse. Two fingers move and zoom, so the first touch waits a moment before it does anything. */
 finger(k,e,cancel){
  const F=this.fingers||=new Map(),span=()=>{const [a,b]=[...F.values()],r=this.canvas.getBoundingClientRect();return {d:Math.max(20,Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)),x:(a.clientX+b.clientX)/2-r.left,y:(a.clientY+b.clientY)/2-r.top};};
  if(k==='down'){this.coarse=true;F.set(e.pointerId,e);try{this.canvas.setPointerCapture(e.pointerId);}catch{}if(F.size===1)this.waiting=e;else if(F.size===2&&!this.drag){this.waiting=null;this.pinch=span();}return;}
  if(k==='move'){if(!F.has(e.pointerId))return;F.set(e.pointerId,e);if(this.pinch){if(F.size<2)return;const s=span(),p=this.pinch;this.cam.x-=(s.x-p.x)/this.cam.z;this.cam.y-=(s.y-p.y)/this.cam.z;this.zoomAt(s.d/p.d,s.x,s.y);this.pinch=s;return;}
   if(this.waiting){const w=this.waiting;if(Math.hypot(e.clientX-w.clientX,e.clientY-w.clientY)<6)return;this.waiting=null;this.down(w);}this.move(e);return;}
  F.delete(e.pointerId);if(this.pinch){if(!F.size)this.pinch=null;return;}if(this.waiting){const w=this.waiting;this.waiting=null;if(cancel)return;this.down(w);}this.up(e,cancel);
 }
 down(e){
  this.canvas.focus({preventScroll:true});const [x,y]=this.at(e);try{this.canvas.setPointerCapture(e.pointerId);}catch{}
  if(e.button===1||e.button===0&&(this.space||this.tool==='pan')){this.drag={k:'pan',sx:e.clientX,sy:e.clientY,cx:this.cam.x,cy:this.cam.y};this.cursor();return;}
  if(e.button!==0||this.drag)return;if(this.press?.(x,y,e))return;
  const g=this.grab(x,y);if(g){const b=this.target();this.drag={k:g.spin?'spin':'size',g,b,from:this.picks().filter(q=>!q.lock).map(q=>({...q})),x,y,a:Math.atan2(y-b.y,x-b.x)};return;}
  let hit=this.hit(x,y);const under=this.sel.size&&this.picks().some(q=>inside(q,x,y));
  if(e.altKey&&hit){const l=this.boxes().filter(q=>!q.skip&&inside(q,x,y,2)).reverse(),i=l.findIndex(q=>this.sel.has(q.id));hit=l[(i+1)%l.length];this.select([hit.id]);return;}
  if(e.shiftKey||e.ctrlKey||e.metaKey){if(hit){if(this.sel.has(hit.id)){this.sel.delete(hit.id);this.picked?.();this.redraw();}else this.select([hit.id],true);return;}}
  else if(hit&&!under)this.select([hit.id]);
  if(hit||under)this.drag={k:'move',x,y,from:this.picks().filter(q=>!q.lock).map(q=>({...q})),lead:hit&&this.sel.has(hit.id)?hit.id:this.picks().find(q=>inside(q,x,y))?.id,under:under&&hit&&!e.shiftKey?hit.id:null};
  else this.drag={k:'box',x,y,x2:x,y2:y,keep:e.shiftKey?[...this.sel]:[]};
 }
 move(e){
  const [x,y]=this.at(e),d=this.drag;this.mouse=[x,y];
  if(!d){this.hovering?.(x,y,e);const g=this.grab(x,y),h=!g&&!this.brush?.()?this.hit(x,y):null;if(this.hover?.id!==h?.id){this.hover=h;this.redraw();}this.cursor(g,h);return;}
  if(d.k==='pan'){this.cam.x=d.cx-(e.clientX-d.sx)/this.cam.z;this.cam.y=d.cy-(e.clientY-d.sy)/this.cam.z;this.keep?.();this.redraw();return;}
  if(d.own){d.own(x,y,e);this.redraw();return;}
  if(d.k==='box'){d.x2=x;d.y2=y;this.redraw();return;}
  if(!d.on&&Math.hypot(x-d.x,y-d.y)*this.cam.z<4)return;if(!d.from.length)return;
  if(d.k==='move'&&!d.on&&e.altKey&&this.clone){const ids=this.clone(d.from.map(q=>q.id));d.from=this.boxes().filter(q=>ids.includes(q.id)).map(q=>({...q}));d.lead=ids[0];this.select(ids);}
  d.on=true;this.lines=[];
  if(d.k==='move'){let dx=x-d.x,dy=y-d.y;if(e.shiftKey)Math.abs(dx)>Math.abs(dy)?dy=0:dx=0;const lead=d.from.find(q=>q.id===d.lead)||d.from[0],want={...lead,x:lead.x+dx,y:lead.y+dy};
   if(!e.ctrlKey&&!e.metaKey){const s=this.snapMove?.(want,d.from.length>1?{...bounds(d.from),dx,dy}:null)||want;dx=s.x-lead.x;dy=s.y-lead.y;}for(const q of d.from)this.apply(q.id,{...q,x:q.x+dx,y:q.y+dy});}
  else if(d.k==='spin'){let a=(Math.atan2(y-d.b.y,x-d.b.x)+Math.PI/2)/DEG-(d.b.one?0:0);if(!d.b.one)a=(Math.atan2(y-d.b.y,x-d.b.x)-d.a)/DEG;const step=e.ctrlKey||e.metaKey?1:e.shiftKey?45:15,now=d.b.one?a:a;let to=Math.round(now/step)*step;for(const q of d.from){if(d.b.one)this.apply(q.id,{...q,r:norm(to)});else{const [ox,oy]=turn(q.x-d.b.x,q.y-d.b.y,to);this.apply(q.id,{...q,x:d.b.x+ox,y:d.b.y+oy,r:norm((q.r||0)+to)});}}}
  else this.resize(d,x,y,e);
  this.changing?.();this.redraw();
 }
 resize(d,x,y,e){
  const b=d.b,{i,j}=d.g,[lx,ly]=turn(x-d.x,y-d.y,-(b.r||0)),min=this.minSize||6;let w=b.w+lx*i,h=b.h+ly*j;const corner=i&&j,free=b.one&&this.free?.(b.id),keep=corner&&(!b.one||(free?e.shiftKey:!e.shiftKey));
  if(keep){const k=Math.max(min/Math.min(b.w,b.h),Math.abs(lx*i/b.w)>Math.abs(ly*j/b.h)?w/b.w:h/b.h);w=b.w*k;h=b.h*k;}w=Math.max(min,w);h=Math.max(min,h);
  if(b.one&&!e.ctrlKey&&!e.metaKey&&this.snapSize&&!keep&&!(b.r%90)){const s=this.snapSize({...b,w,h},i,j,d.from[0]);w=Math.max(min,s.w);h=Math.max(min,s.h);}
  const mid=e.altKey,[ox,oy]=mid?[0,0]:turn((w-b.w)/2*i,(h-b.h)/2*j,b.r||0);
  if(b.one)this.apply(d.from[0].id,{...d.from[0],x:b.x+ox,y:b.y+oy,w,h});
  else{const k=w/b.w,ax=b.x-b.w/2*i,ay=b.y-b.h/2*j;for(const q of d.from)this.apply(q.id,{...q,x:ax+(q.x-ax)*k,y:ay+(q.y-ay)*k,w:q.w*k,h:q.h*k});}
 }
 up(e,cancel){const d=this.drag;if(!d||d.k==='pan'&&e.buttons)return;this.drag=null;this.lines=[];try{this.canvas.releasePointerCapture(e.pointerId);}catch{}
  if(d.end)d.end(cancel);else if(d.k==='box'){const a=Math.min(d.x,d.x2),b=Math.min(d.y,d.y2),c=Math.max(d.x,d.x2),f=Math.max(d.y,d.y2);const hits=(c-a)*this.cam.z>4||(f-b)*this.cam.z>4?this.boxes().filter(q=>!q.lock&&!q.skip).filter(q=>{const t=bounds([q]);return t.x+t.w/2>a&&t.x-t.w/2<c&&t.y+t.h/2>b&&t.y-t.h/2<f;}).map(q=>q.id):[];this.select([...d.keep,...hits]);}
  else if(d.on)this.done({move:'Move',size:'Resize',spin:'Turn'}[d.k]||'Change');else if(d.k==='move'&&d.under)this.select([d.under]);
  this.cursor();this.redraw();}
 cursor(g,h){const c=this.canvas.style;if(this.drag?.k==='pan')c.cursor='grabbing';else if(this.space||this.tool==='pan')c.cursor='grab';else if(g)c.cursor=g.spin?'grab':rotateCursor(g.n,this.target()?.r||0);else if(this.brush?.())c.cursor='crosshair';else c.cursor=h?'move':'default';}
 nudge(dx,dy){const p=this.picks().filter(b=>!b.lock);if(!p.length)return false;for(const b of p)this.apply(b.id,{...b,x:b.x+dx,y:b.y+dy});this.done('Move','nudge');this.redraw();return true;}
 /** Sticks a moving box to nearby edges and middles, and remembers the lines to show. */
 stick(b,xs,ys,tol=6){const t=tol/this.cam.z,q=bounds([b]);let bx=null,by=null;for(const x of xs)for(const o of [0,-q.w/2,q.w/2]){const d=x-(q.x+o);if(Math.abs(d)<t&&(!bx||Math.abs(d)<Math.abs(bx[0])))bx=[d,x];}for(const y of ys)for(const o of [0,-q.h/2,q.h/2]){const d=y-(q.y+o);if(Math.abs(d)<t&&(!by||Math.abs(d)<Math.abs(by[0])))by=[d,y];}if(bx)this.lines.push(['x',bx[1]]);if(by)this.lines.push(['y',by[1]]);return {...b,x:b.x+(bx?bx[0]:0),y:b.y+(by?by[0]:0)};}

 // ---------- Drawing ----------
 draw(){if(!this.w||this.dead)return;const c=this.ctx,{x,y,z}=this.cam,d=this.d;c.setTransform(d,0,0,d,0,0);c.clearRect(0,0,this.w,this.h);c.setTransform(d*z,0,0,d*z,-x*z*d,-y*z*d);this.paint(c);c.setTransform(d*z,0,0,d*z,-x*z*d,-y*z*d);this.overlay(c);c.setTransform(d,0,0,d,0,0);this.top?.(c);}
 outline(c,b,col,w,dash){const z=this.cam.z;c.save();c.translate(b.x,b.y);c.rotate((b.r||0)*DEG);c.strokeStyle=col;c.lineWidth=w/z;if(dash)c.setLineDash([6/z,4/z]);const p=3/z;c.strokeRect(-b.w/2-p,-b.h/2-p,b.w+p*2,b.h+p*2);c.restore();}
 overlay(c){
  const z=this.cam.z,picks=this.picks(),d=this.drag;if(this.hover&&!d&&!this.sel.has(this.hover.id))this.outline(c,this.hover,'rgba(255,255,255,.85)',2);
  for(const b of picks){this.outline(c,b,'#1b1330',5);this.outline(c,b,b.lock?'#9d93c9':'#ffd23f',2.5,b.lock);}
  const t=this.target();if(t&&picks.length>1)this.outline(c,t,'#ffffff',1.5,true);
  if(t&&!this.locked?.()&&(!d||d.k!=='move')){const hs=this.handles(t),s=hs.find(h=>h.spin);if(s){const [x,y]=turn(0,-t.h/2-6/z,t.r||0);c.strokeStyle='#ffd23f';c.lineWidth=2/z;c.beginPath();c.moveTo(t.x+x,t.y+y);c.lineTo(s.x,s.y);c.stroke();}
   for(const h of hs){c.beginPath();h.spin||h.i&&h.j?c.arc(h.x,h.y,(h.spin?7:6)/z,0,7):c.roundRect(h.x-(h.j?7:4)/z,h.y-(h.i?7:4)/z,(h.j?14:8)/z,(h.i?14:8)/z,4/z);c.fillStyle=h.spin?'#ff5fa2':'#ffffff';c.fill();c.strokeStyle='#1b1330';c.lineWidth=2/z;c.stroke();}}
  if(d?.k==='box'){c.fillStyle='rgba(255,210,63,.16)';c.strokeStyle='#ffd23f';c.lineWidth=1.5/z;c.fillRect(d.x,d.y,d.x2-d.x,d.y2-d.y);c.strokeRect(d.x,d.y,d.x2-d.x,d.y2-d.y);}
  c.strokeStyle='#ff5fa2';c.lineWidth=1.5/z;for(const [k,v] of this.lines){c.beginPath();if(k==='x'){c.moveTo(v,this.cam.y);c.lineTo(v,this.cam.y+this.h/z);}else{c.moveTo(this.cam.x,v);c.lineTo(this.cam.x+this.w/z,v);}c.stroke();}
 }
}
const norm=r=>{r=((r%360)+360)%360;return r>180?r-360:r;};
const rotateCursor=(n,r)=>CUR[(n+Math.round(r/45)+16)%8]+'-resize';
