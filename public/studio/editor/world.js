// The level canvas: draws the level exactly as the game will, and handles painting, placing and paths.
import {matchPieces} from '../engine/genres/puzzle.js';
import {Stage,bounds} from './stage.js';
import {TileMap,drawObject,drawText,drawBackground,drawPath,fontOf,TILE} from '../engine/draw.js';
import {TYPES,defaults,newId,defaultArt} from '../engine/kit.js';
import {toast,menu} from './bits.js';

const TOP=new Set(['puzzle','tower','tycoon']);
export const isTopDown=t=>TOP.has(t);
export function sceneSize(def,s){if(s.kind==='segment')return [s.p.w,13];switch(def.template){case 'runner':return [34,13];case 'bullet':return [def.settings.rules.wide,def.settings.rules.tall];default:return [s.p.w,s.p.h];}}
export function measure(ctx,p){ctx.font=fontOf(p.font,p.size);return [Math.max(16,Math.ceil(ctx.measureText(p.s||' ').width+8)),Math.ceil(p.size*1.3)];}
const order=o=>o.t==='path'?0:o.t==='decor'?(o.p.layer==='front'?4:1):['nobuild','water','ice','zone','locked'].includes(o.t)?2:3;
/** Draws one level. Shared by the editor canvas and the little level pictures. */
export function paintScene(c,def,s,assets,{map,t=0,hidden=true,view,skipBg=false}={}){
 const [cols,rows]=sceneSize(def,s),W=cols*TILE,H=rows*TILE,v=view||{x:0,y:0,w:W,h:H};
 if(!map)map=new TileMap(assets).load(s.tiles);
 c.save();c.beginPath();c.rect(0,0,W,H);c.clip();
 if(!skipBg){const bg=s.kind==='segment'?def.scenes.find(q=>q.kind==='level')?.p.bg:s.p.bg,bh=isTopDown(def.template)||def.template==='bullet'?H:Math.max(360,Math.min(H,520));if(H>bh&&assets.get(bg)){c.fillStyle=assets.get(bg).top||'#8fd3ff';c.fillRect(0,0,W,H-bh);}drawBackground(c,assets,bg,0,H-bh,W,bh,0,def.template==='bullet'&&def.settings.rules.view==='up');}
 if(def.template==='runner')runnerGround(c,def,s,assets,cols);
 map.draw(c,v.x,v.y,v.x+v.w,v.y+v.h,'floor');c.restore();
 const list=[...s.objects].sort((a,b)=>order(a)-order(b));let solid=false;
 for(const o of list){if(!solid&&order(o)>=2){solid=true;map.draw(c,v.x,v.y,v.x+v.w,v.y+v.h,'solid');}if(o.hide&&!hidden)continue;if(o.t!=='path'){const r=Math.max(o.w,o.h);if(o.x+r<v.x||o.x-r>v.x+v.w||o.y+r<v.y||o.y-r>v.y+v.h)continue;}paintObject(c,def,o,assets,t);}
 if(!solid)map.draw(c,v.x,v.y,v.x+v.w,v.y+v.h,'solid');
 if(def.template==='puzzle'&&s.p.mode==='match')matchBoard(c,def,s,assets);
}
/** A sample of the board. The real one is dealt fresh every time the level starts. */
function matchBoard(c,def,s,assets){
 const g=matchPieces(def,s),n=s.p.cols,r=s.p.rows,z=Math.min(44,Math.floor(Math.min(s.p.w*TILE/n,(s.p.h*TILE-64)/r))),x0=(s.p.w*TILE-n*z)/2,y0=(s.p.h*TILE-r*z)/2;
 c.fillStyle='rgba(22,13,46,.78)';c.fillRect(x0-9,y0-9,n*z+18,r*z+18);
 for(let y=0;y<r;y++)for(let x=0;x<n;x++){c.fillStyle=(x+y)%2?'rgba(255,255,255,.07)':'rgba(255,255,255,.12)';c.fillRect(x0+x*z,y0+y*z,z,z);const id=g[(x*2+y*3+(x*y)%3)%g.length],a=assets.get(id);if(a){const k=z*.74/Math.max(a.w,a.h);assets.put(c,id,'idle',0,x0+(x+.5)*z,y0+(y+.5)*z,a.w*k,a.h*k);}}
}
function runnerGround(c,def,s,assets,cols){const L=s.kind==='segment'?def.scenes.find(q=>q.kind==='level'):s,a=assets.get(L?.p.ground),lanes=def.settings.run.view==='lanes',n=def.settings.run.lanes;if(!a)return;if(lanes){const y=i=>(7.2+(i-(n-1)/2)*1.75)*TILE;for(let q=Math.floor(y(0)/TILE-.9);q<=Math.ceil(y(n-1)/TILE);q++)for(let x=0;x<cols;x++)assets.tile(c,a,a.k==='floor'?0:15,x*TILE-.15,q*TILE-.15,TILE+.3);c.strokeStyle='rgba(255,255,255,.55)';c.lineWidth=3;c.setLineDash([20,18]);for(let i=1;i<n;i++){const z=(y(i-1)+y(i))/2+8;c.beginPath();c.moveTo(0,z);c.lineTo(cols*TILE,z);c.stroke();}c.setLineDash([]);}
 else if(s.kind==='level')for(let y=10;y<13;y++)for(let x=0;x<cols;x++)assets.tile(c,a,a.k==='floor'?0:(y>10?1:0)|2|4|8,x*TILE-.15,y*TILE-.15,TILE+.3);}
export function paintObject(c,def,o,assets,t=0){
 const a=assets.get(o.a),al=(o.al??1)*(o.hide?.35:1)*(o.fx==='ghost'?.6:1);
 if(o.t==='path'){drawPath(c,o.p.pts,o.p);if(o.p.look==='none'){c.save();c.setLineDash([6,8]);c.strokeStyle='rgba(255,255,255,.6)';c.lineWidth=2;c.beginPath();o.p.pts.forEach((p,i)=>i?c.lineTo(...p):c.moveTo(...p));c.stroke();c.restore();}return;}
 if(o.t==='label'){c.save();c.globalAlpha=al;c.translate(o.x,o.y);c.rotate((o.r||0)*Math.PI/180);drawText(c,o.p.s,0,0,{font:o.p.font,size:o.p.size,color:o.p.c,edge:o.p.edge,align:'center',shadow:o.p.shadow});c.restore();return;}
 if(o.t==='zone'||o.t==='nobuild'||o.t==='locked'){const col={zone:{hurt:'255,92,108',wind:'92,200,255',safe:'99,230,150',zoom:'255,210,63'}[o.p.kind]||'176,108,255',nobuild:'255,92,108',locked:'20,12,44'}[o.t];c.save();c.globalAlpha=al;c.fillStyle='rgba('+col+(o.t==='locked'?',.72)':',.2)');c.strokeStyle='rgba('+(o.t==='locked'?'255,255,255':col)+',.95)';c.lineWidth=2;c.setLineDash([8,6]);c.fillRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);c.strokeRect(o.x-o.w/2,o.y-o.h/2,o.w,o.h);c.restore();const words=o.t==='nobuild'?'No building':o.t==='locked'?o.p.label:o.n||{rule:'Trigger area',hurt:'Hurts',wind:'Wind',safe:'Checkpoint',zoom:'Camera'}[o.p.kind];drawText(c,words,o.x,o.y+(a?14:0),{size:Math.min(14,Math.max(8,o.w/8)),align:'center',edge:'#1b1330',max:o.w});if(a){const k=Math.min(26/a.w,26/a.h);assets.put(c,o.a,'idle',0,o.x,o.y-8,a.w*k,a.h*k);}return;}
 if(!a)return;let anim=o.an||'idle',i=0,k;if(anim.startsWith('an')){const q=def.anims.find(z=>z.id===anim&&z.a===o.a);if(q){const f=animFrame(q,t*(o.as||1));k=a.f[f[0]]?f[0]:'idle';i=f[1];}else anim='idle';}if(!k)[k,i]=assets.frame(a,anim,t,o.as||1);
 if(o.fx==='glow'){c.save();c.globalAlpha=.4*al;c.globalCompositeOperation='lighter';const q=Math.max(o.w,o.h)*2.1;assets.put(c,'fx-light','idle',0,o.x,o.y,q,q,0,false,o.fxc||'#ffe9a0');c.restore();}
 c.globalAlpha=al;drawObject(c,assets,o,k,i);c.globalAlpha=1;
}
export function animFrame(q,t){let total=0;for(const f of q.frames)total+=f[2];t*=q.fps;t=q.loop?t%total:Math.min(t,total-.001);for(const f of q.frames){if(t<f[2])return f;t-=f[2];}return q.frames[0];}

export class World extends Stage{
 constructor(canvas,ed){super(canvas,{minZoom:.08,maxZoom:5});this.ed=ed;this.assets=ed.assets;this.snap=true;this.grid=true;this.tool='select';this.tile='';this.point=-1;this.stamp=null;this.map=new TileMap(ed.assets);this.t=0;
  let last=performance.now();const tick=now=>{if(this.dead)return;this.timer=setTimeout(()=>requestAnimationFrame(tick),this.scene?.objects.length>260?160:70);if(this.paused||document.hidden||!canvas.offsetParent)return;this.t+=Math.min(.2,(now-last)/1000);last=now;this.redraw();};requestAnimationFrame(tick);}
 destroy(){clearTimeout(this.timer);super.destroy();}
 get scene(){return this.ed.scene;}get def(){return this.ed.def;}
 size(){return sceneSize(this.def,this.scene).map(v=>v*TILE);}
 load(home=true){this.map.load(this.scene.tiles);this.point=-1;this.pen=null;for(const i of [...this.sel])if(!this.scene.objects.some(o=>o.id===i))this.sel.delete(i);if(home&&this.w)this.home();this.redraw();}
 home(){const [W,H]=this.size(),side=!isTopDown(this.def.template)&&this.def.template!=='bullet';if(side&&W/H>this.w/this.h*1.25){const z=Math.min(2,(this.h-70)/Math.min(H,15*TILE)),pl=this.scene.objects.find(o=>o.t==='player');this.cam={z,x:Math.max(-30/z,Math.min(W-this.w/z+30/z,(pl?.x||0)-this.w/z*.3)),y:H-this.h/z+30/z};this.zoomed?.(z);this.redraw();}else this.frame({x:W/2,y:H/2,w:W,h:H},26,2.4);}
 keep(){const [W,H]=this.size(),z=this.cam.z,m=80/z;this.cam.x=Math.max(-this.w/z+m,Math.min(W-m,this.cam.x));this.cam.y=Math.max(-this.h/z+m,Math.min(H-m,this.cam.y));}
 locked(){return this.brush();}
 brush(){return ['paint','box','erase'].includes(this.tool)||!!this.stamp;}

 // ---------- What can be selected ----------
 boxes(){return [...this.scene.objects].sort((a,b)=>order(a)-order(b)).map(o=>o.t==='path'?{id:o.id,...this.pathBox(o),lock:true,skip:!this.nearPath(o)}:{id:o.id,x:o.x,y:o.y,w:o.w,h:o.h,r:o.r||0,lock:!!o.lock});}
 pathBox(o){const xs=o.p.pts.map(p=>p[0]),ys=o.p.pts.map(p=>p[1]),a=Math.min(...xs)-o.p.wide/2,b=Math.min(...ys)-o.p.wide/2;return {x:(a+Math.max(...xs)+o.p.wide/2)/2,y:(b+Math.max(...ys)+o.p.wide/2)/2,w:Math.max(...xs)-Math.min(...xs)+o.p.wide,h:Math.max(...ys)-Math.min(...ys)+o.p.wide,r:0};}
 segment(o,x,y){let best=[1e9,0,0,0];for(let i=0;i<o.p.pts.length-1;i++){const [a,b]=o.p.pts[i],[c,d]=o.p.pts[i+1],L=(c-a)**2+(d-b)**2,t=L?Math.max(0,Math.min(1,((x-a)*(c-a)+(y-b)*(d-b))/L)):0,q=Math.hypot(a+(c-a)*t-x,b+(d-b)*t-y);if(q<best[0])best=[q,i,a+(c-a)*t,b+(d-b)*t];}return best;}
 nearPath(o){if(!this.probe)return false;return this.segment(o,...this.probe)[0]<Math.max(8,o.p.wide/2);}
 hit(x,y){this.probe=[x,y];const r=super.hit(x,y);this.probe=null;return r;}
 object(id){return this.scene.objects.find(o=>o.id===id);}
 chosen(){return this.scene.objects.filter(o=>this.sel.has(o.id));}
 free(id){const o=this.object(id);return !!o&&(TYPES[o.t].area||['platform','ladder','block','gate','hazard'].includes(o.t)&&this.assets.get(o.a)?.k!=='hero'&&['block','platform','ladder','gate'].includes(o.t));}
 spin(id){const o=this.object(id);return !!o&&!TYPES[o.t].area&&o.t!=='path'&&!(this.def.template==='puzzle'&&['player','box','target','pit','crack','switch','door','goal'].includes(o.t));}
 apply(id,b){const o=this.object(id);if(!o)return;const f=v=>Math.round(v*10)/10;if(o.t==='label'&&o.w!==b.w){o.p.size=Math.max(8,Math.min(96,Math.round(o.p.size*b.w/o.w)));[b.w,b.h]=measure(this.ctx,o.p);}o.x=f(b.x);o.y=f(b.y);o.w=f(b.w);o.h=f(b.h);if(b.r)o.r=Math.round(b.r*10)/10;else delete o.r;}
 done(label,key=''){this.ed.store.commit(label,key);}
 changing(){this.ed.live();}
 picked(){this.point=-1;this.ed.picked();}
 clone(ids){return this.ed.copyObjects(ids,0,0);}
 context(e,b){const ed=this.ed;if(this.stamp){this.setStamp(null);return;}menu({x:e.clientX,y:e.clientY},b?[['copy','Make a copy',()=>ed.duplicate()],['front','Bring to front',()=>ed.arrange(1)],['back2','Send to back',()=>ed.arrange(-1)],['lock',this.object(b.id)?.lock?'Unlock':'Lock in place',()=>ed.flag('lock')],['trash','Delete',()=>ed.remove(),'bad']]:[ed.clip?.length&&['copy','Paste here',()=>ed.paste(this.at(e))],['objects','Select everything',()=>this.select(this.scene.objects.filter(o=>!o.lock).map(o=>o.id))],['grid',this.snap?'Turn snapping off':'Turn snapping on',()=>ed.setSnap(!this.snap)],['target','See the whole level',()=>this.fitAll()]]);}
 fitAll(){const [W,H]=this.size();this.frame({x:W/2,y:H/2,w:W,h:H},24,2.4);}

 // ---------- Snapping ----------
 snapPoint(b,o){if(this.def.template==='puzzle'&&this.scene.p.mode==='grid'&&o?.t!=='decor'&&o?.t!=='label'&&!TYPES[o?.t]?.area)return {...b,x:Math.floor(b.x/TILE)*TILE+16,y:Math.floor(b.y/TILE)*TILE+16};
  if(!this.snap||b.r%90)return b;const area=o&&(this.free(o.id)||TYPES[o.t]?.area);if(area){const g=16,x=Math.round((b.x-b.w/2)/g)*g+b.w/2,y=Math.round((b.y-b.h/2)/g)*g+b.h/2;return {...b,x,y};}
  if(this.def.template==='runner'&&this.def.settings.run.view==='lanes'&&!['decor','label','zone'].includes(o?.t)){const n=this.def.settings.run.lanes,i=Math.max(0,Math.min(n-1,Math.round((b.y/TILE-7.2)/1.75+(n-1)/2)));return {...b,x:Math.round(b.x/16)*16,y:(7.2+(i-(n-1)/2)*1.75)*TILE};}
  const x=Math.round(b.x/16)*16;if(isTopDown(this.def.template)||this.def.template==='bullet')return {...b,x,y:Math.round(b.y/16)*16};return {...b,x,y:Math.round((b.y+b.h/2)/16)*16-b.h/2};}
 snapMove(b){return this.snapPoint(b,this.object(b.id));}
 snapSize(b,i,j,o){if(!this.snap||!this.free(b.id))return b;const e=(c,s,k)=>k?Math.abs(Math.round((c+s*k)/16)*16-c):s;return {...b,w:i?e(o.x-o.w/2*i,b.w,i):b.w,h:j?e(o.y-o.h/2*j,b.h,j):b.h};}

 // ---------- Placing new things ----------
 /** Make an object of a type with given art, ready to add. */
 make(type,art='',x=0,y=0,p={}){const T=TYPES[type],a=T.d?art||defaultArt(type,this.def.style):'',q=this.assets.natural(a),o={id:newId('o'),t:type,x,y,w:q.w,h:q.h,...(a?{a}:{}),p:{...defaults(T.props),...structuredClone(p)}};
  if(type==='label')[o.w,o.h]=measure(this.ctx,o.p);else if(type==='path'){const [W,H]=this.size();o.p.pts=[[0,H*.3],[W*.35,H*.3],[W*.35,H*.7],[W,H*.7]].map(q=>q.map(v=>Math.round(v/16)*16));}else if(T.area&&!art)Object.assign(o,{w:type==='ice'?64:128,h:type==='ice'?64:96});
  else if(type==='platform'){const a0=this.assets.get(a);if(a0?.k!=='row')o.w=Math.max(o.w,96);}
  if(type==='boss'&&!(o.p.phases||[]).length)o.p.phases=[defaults(T.props.find(q=>q.k==='phases').of,{name:'Phase 1',atks:[]})];
  if(this.def.template==='puzzle'&&this.scene.p.mode==='grid'&&type!=='decor'&&type!=='label'&&!T.area){const k=Math.min(30/o.w,30/o.h);o.w*=k;o.h*=k;}
  if(type==='decor'||type==='enemy'){const m=type==='enemy'?46:120,k=Math.min(1,m/Math.max(o.w,o.h));o.w*=k;o.h*=k;}o.w=Math.round(o.w*10)/10;o.h=Math.round(o.h*10)/10;return o;}
 setStamp(s){this.stamp=s;if(s&&this.brush()&&this.tool!=='select')this.ed.setTool('select');this.canvas.dataset.stamp=s?'1':'';this.cursor();this.redraw();this.ed.stampChanged?.();}
 addObject(o,x,y){const s=this.snapPoint({...o,x,y,r:0},o);o.x=Math.round(s.x*10)/10;o.y=Math.round(s.y*10)/10;if(o.t==='path')o.x=o.y=0;if(TYPES[o.t].one){const old=this.scene.objects.find(q=>q.t===o.t);if(old){old.x=o.x;old.y=o.y;if(o.a)old.a=o.a;this.done('Move '+TYPES[o.t].name.toLowerCase());this.select([old.id]);return old;}}
  if(this.scene.objects.length>=900){toast('This level is full. 900 objects is the most a level can hold.','bad');return null;}this.scene.objects.push(o);this.done('Add '+TYPES[o.t].name.toLowerCase());this.select([o.id]);return o;}
 middle(){const [W,H]=this.size();return [Math.max(24,Math.min(W-24,this.cam.x+this.w/this.cam.z/2)),Math.max(24,Math.min(H-24,this.cam.y+this.h/this.cam.z/2))];}
 /** Find open ground under a point, so things land on their feet. */
 drop(x,y){if(isTopDown(this.def.template)||this.def.template==='bullet')return [x,y];const cx=Math.floor(x/TILE);for(let r=Math.max(0,Math.floor(y/TILE));r<sceneSize(this.def,this.scene)[1];r++)if(this.map.isSolid(cx,r))return [x,r*TILE];return [x,y];}

 // ---------- Painting ----------
 press(x,y,e){
  if(this.ed.waitPick){const h=this.hit(x,y);this.ed.waitPick(h?this.object(h.id):null);return true;}
  if(this.stamp){const s=this.stamp,o=this.make(s.t,s.a,0,0,s.p);if(s.w)Object.assign(o,{w:s.w,h:s.h});this.addObject(o,x,y);if(!e.shiftKey&&!s.keep){this.setStamp(null);this.picked();}return true;}
  if(['paint','erase'].includes(this.tool)){this.lastCell=null;const go=(x,y)=>{const cx=Math.floor(x/TILE),cy=Math.floor(y/TILE),[a,b]=this.lastCell||[cx,cy],n=Math.max(Math.abs(cx-a),Math.abs(cy-b),1);for(let i=0;i<=n;i++)this.dab(Math.round(a+(cx-a)*i/n),Math.round(b+(cy-b)*i/n));this.lastCell=[cx,cy];};go(x,y);this.drag={own:go,end:()=>this.bake(this.tool==='erase'?'Erase ground':'Paint ground')};this.redraw();return true;}
  if(this.tool==='box'){const a=[Math.floor(x/TILE),Math.floor(y/TILE)];this.rect=[...a,...a];this.rub=e.altKey;this.drag={own:(x,y)=>{this.rect=[...a,Math.floor(x/TILE),Math.floor(y/TILE)];},end:c=>{const [p,q,r,s]=this.rect;this.rect=null;if(c)return;for(let i=Math.min(p,r);i<=Math.max(p,r);i++)for(let j=Math.min(q,s);j<=Math.max(q,s);j++)this.dab(i,j,this.rub);this.bake('Paint ground');}};return true;}
  const path=this.chosen().find(o=>o.t==='path');if(path){const i=path.p.pts.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<11/this.cam.z);if(i>=0){this.point=i;let moved=false;this.drag={own:(x,y,e)=>{moved=true;const g=this.snap&&!e.ctrlKey?16:1;path.p.pts[i]=[Math.round(x/g)*g,Math.round(y/g)*g];},end:()=>moved&&this.done('Shape path')};this.redraw();return true;}
   const s=this.segment(path,x,y);if(s[0]<10/this.cam.z&&e.detail<2&&this.sel.size===1&&!this.hitAbovePath(x,y)){return false;}}
  this.point=-1;return false;
 }
 hitAbovePath(x,y){return this.scene.objects.some(o=>o.t!=='path'&&Math.abs(o.x-x)<o.w/2&&Math.abs(o.y-y)<o.h/2);}
 double(x,y){const o=this.chosen().find(q=>q.t==='path');if(o){const i=o.p.pts.findIndex(p=>Math.hypot(p[0]-x,p[1]-y)<12/this.cam.z);if(i>=0){if(o.p.pts.length>2){o.p.pts.splice(i,1);this.point=-1;this.done('Remove path point');}}else{const s=this.segment(o,x,y);if(s[0]<o.p.wide&&o.p.pts.length<60){o.p.pts.splice(s[1]+1,0,[Math.round(x/16)*16,Math.round(y/16)*16]);this.point=s[1]+1;this.done('Add path point');}}this.redraw();return;}const h=this.hit(x,y);if(h)this.ed.openDetails?.(this.object(h.id));}
 dab(x,y,rub=this.tool==='erase'){const [c,r]=sceneSize(this.def,this.scene);if(x<0||y<0||x>=c||y>=r)return;if(rub)this.map.clear(x,y);else if(this.tile)this.map.set(x,y,this.tile);}
 bake(label){this.scene.tiles=this.map.save();this.done(label);}
 hovering(x,y){if(this.brush())this.redraw();}

 // ---------- Drawing ----------
 paint(c){
  const s=this.scene,[W,H]=this.size(),z=this.cam.z,v={x:this.cam.x,y:this.cam.y,w:this.w/z,h:this.h/z};c.fillStyle='rgba(0,0,0,.35)';c.fillRect(8/z,10/z,W,H);
  paintScene(c,this.def,s,this.assets,{map:this.map,t:this.t,view:v});
  if(this.grid&&z>.35){const g=TILE,x0=Math.max(0,Math.floor(v.x/g)*g),x1=Math.min(W,v.x+v.w),y0=Math.max(0,Math.floor(v.y/g)*g),y1=Math.min(H,v.y+v.h);c.beginPath();for(let x=x0;x<=x1;x+=g){c.moveTo(x,y0);c.lineTo(x,y1);}for(let y=y0;y<=y1;y+=g){c.moveTo(x0,y);c.lineTo(x1,y);}c.strokeStyle='rgba(255,255,255,'+(this.brush()?.28:.11)+')';c.lineWidth=1/z;c.stroke();}
  c.strokeStyle='#ffd23f';c.lineWidth=3/z;c.strokeRect(0,0,W,H);this.notes(c);
  const m=this.mouse;if(m&&this.canvas.matches(':hover')){if(this.stamp){const q=this.stamp.ghost||(this.stamp.ghost=this.make(this.stamp.t,this.stamp.a,0,0,this.stamp.p)),p=this.snapPoint({...q,x:m[0],y:m[1],r:0},q);c.save();c.globalAlpha=.7;if(q.t!=='path')paintObject(c,this.def,{...q,x:p.x,y:p.y,al:.65},this.assets,this.t);c.restore();}
   else if(this.tool==='paint'||this.tool==='erase'||this.tool==='box'){const [a,b,d,e]=this.rect||[Math.floor(m[0]/TILE),Math.floor(m[1]/TILE),Math.floor(m[0]/TILE),Math.floor(m[1]/TILE)];c.strokeStyle=this.tool==='erase'||this.rect&&this.rub?'#ff5c6c':'#ffffff';c.fillStyle=this.tool==='erase'?'rgba(255,92,108,.3)':'rgba(255,255,255,.25)';c.lineWidth=2/z;const r=[Math.min(a,d)*TILE,Math.min(b,e)*TILE,(Math.abs(d-a)+1)*TILE,(Math.abs(e-b)+1)*TILE];c.fillRect(...r);c.strokeRect(...r);}}
 }
 /** Helpful marks for the selected thing: where it moves, what it links to, how far it reaches. */
 notes(c){
  const z=this.cam.z,line=(a,b,d,e,col='#8dffb0')=>{c.save();c.strokeStyle=col;c.lineWidth=2.5/z;c.setLineDash([8/z,6/z]);c.beginPath();c.moveTo(a,b);c.lineTo(d,e);c.stroke();c.setLineDash([]);const r=Math.atan2(e-b,d-a);c.fillStyle=col;c.beginPath();c.moveTo(d,e);c.lineTo(d-Math.cos(r-.45)*12/z,e-Math.sin(r-.45)*12/z);c.lineTo(d-Math.cos(r+.45)*12/z,e-Math.sin(r+.45)*12/z);c.fill();c.restore();},ring=(o,r,col)=>{c.save();c.strokeStyle=col;c.lineWidth=2/z;c.setLineDash([6/z,6/z]);c.beginPath();c.arc(o.x,o.y,r,0,7);c.stroke();c.restore();};
  for(const o of this.chosen()){const p=o.p;
   if((o.t==='platform'||o.t==='hazard')&&p.kind==='move'&&(p.dx||p.dy)){const x=o.x+p.dx*TILE,y=o.y+p.dy*TILE;line(o.x,o.y,x,y);paintObject(c,this.def,{...o,x,y,al:.35},this.assets,this.t);}
   if(o.t==='hazard'&&p.kind==='spin')ring(o,p.rad*TILE,'#ff9a3d');if(o.t==='enemy'&&['walk','fly','jump'].includes(p.move)&&p.range){line(o.x,o.y+o.h/2+4,o.x-p.range*TILE/2,o.y+o.h/2+4,'#ff9ae0');line(o.x,o.y+o.h/2+4,o.x+p.range*TILE/2,o.y+o.h/2+4,'#ff9ae0');}
   if(['chase','charge','drop'].includes(p.move)&&p.sight)ring(o,p.sight*TILE,'rgba(255,92,108,.7)');if(['boss','spawner'].includes(o.t)&&p.sight)ring(o,p.sight*TILE,'rgba(255,210,63,.7)');
   if(o.t==='spring'){const r=(o.r||0)*Math.PI/180;line(o.x,o.y,o.x+Math.sin(r)*p.pow*TILE,o.y-Math.cos(r)*p.pow*TILE,'#ffd23f');}
   for(const k of [p.link,p.src]){const q=k&&this.object(k);if(q)line(o.x,o.y,q.x,q.y,'#7dd3ff');}const ch=p.ch&&(o.t==='switch'||o.t==='gate'||o.t==='hazard'||p.lock==='switch'||p.need==='switch')?p.ch:'';if(ch)for(const q of this.scene.objects)if(q!==o&&q.p.ch===ch&&((q.t==='switch')!==(o.t==='switch'))&&(q.t==='switch'||q.t==='gate'||q.t==='hazard'||q.p.lock==='switch'||q.p.need==='switch'))line(o.t==='switch'?o.x:q.x,o.t==='switch'?o.y:q.y,o.t==='switch'?q.x:o.x,o.t==='switch'?q.y:o.y,'#ffd23f');
   if(o.t==='path'){o.p.pts.forEach(([x,y],i)=>{c.beginPath();c.arc(x,y,(i===this.point?9:7)/z,0,7);c.fillStyle=i===0?'#3be0a0':i===o.p.pts.length-1?'#ff5c6c':'#ffffff';c.fill();c.strokeStyle='#1b1330';c.lineWidth=2.5/z;c.stroke();});}}
 }
 overlay(c){if(this.chosen().some(o=>o.t==='path')&&this.sel.size===1)return;super.overlay(c);}
}
export {bounds};
