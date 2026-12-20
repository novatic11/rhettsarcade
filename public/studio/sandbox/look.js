// Takes pictures: model previews for the library, world pictures for the list of worlds, and covers.
// A cover is saved as a list of models and a camera, never as an uploaded image.
import './library.js';
import {View} from './view.js';
import {Sim} from './sim.js';
import {R3D,skyFor} from './gl.js';
import {trs} from './mesh.js';
import {modelOf,shapeOf,rigOf} from './models.js';
import {createSandbox} from './starters.js';
import {kindOf} from './kit.js';
import {hex} from './tools.js';
export class EditSim extends Sim{
 /** While building, hidden things are shown and nothing moves by itself. */
 propsOf(o){const p=super.propsOf(o);p.hide=false;return p;}
}
let view=null,snaps=null;
const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c;};
function studio(){if(view&&!view.gl.lost)return view;view=new View(canvas(480,270),{keep:true,ratio:1});view.gl.fixed=true;view.edit=true;return view;}
function shots(){if(snaps&&!snaps.lost)return snaps;snaps=new R3D(canvas(160,132),{keep:true});snaps.fixed=true;return snaps;}
/** Draws one model onto a 2D canvas. */
export function modelPic(c,id,colour='',yaw=.62){
 const m=modelOf(id);if(!m)return;const r=shots(),s=shapeOf(id),q=s.min.map((v,k)=>(v+s.max[k])/2),R=Math.max(.1,Math.hypot(...s.size)/2),col=hex(colour||m.paint||'#ffffff'),tall=m.k==='char'?.94:1;
 r.aim([q[0],0,q[2]],Math.max(3,R*1.6));const e=[q[0]+Math.sin(yaw)*R*2.25*tall,q[1]+R*(m.k==='char'?.35:.95),q[2]+Math.cos(yaw)*R*2.25*tall];r.farPlane=R*20;r.camera(e,q,.82,0,R*.05);r.begin(e);
 if(m.k==='car'||m.k==='char')for(const p of rigOf(id).flat)r.add(p.shape,trs(p.x,p.y,p.z),...col);else r.add(s,trs(),...col);
 if(m.spin){const z=m.spin.shape||(m.spin.shape=(()=>{const o=new s.constructor();m.spin.draw(o);return o;})());r.add(z,trs(0,m.spin.y,m.spin.z||0),...col);}
 const env=skyFor(10.5,'clear',900);r.flush(env,0);const x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);const k=Math.max(c.width/r.canvas.width,c.height/r.canvas.height),w=r.canvas.width*k,h=r.canvas.height*k;x.drawImage(r.canvas,(c.width-w)/2,(c.height-h)/2,w,h);}
const DEF=s=>({format:'arcade-studio',v:1,template:'sandbox',settings:{},start:s.id,scenes:[s]});
/** Where to stand for a picture of a world that nobody has framed yet. */
export function homeCam(scene,sim){
 const o=scene.objects.find(q=>q.t==='start')||{x:0,z:0,r:0},a=(o.r||0)*Math.PI/180,y=sim.T.at(o.x,o.z)+(o.y||0),back=15;let ex=o.x-Math.sin(a)*back+Math.cos(a)*5,ez=o.z-Math.cos(a)*back-Math.sin(a)*5,ey=Math.max(y+7.5,sim.T.at(ex,ez)+5);
 for(let i=0;i<6&&sim.solids.blocked(ex,ey-1,ez,1.5,3);i++)ey+=5;return [ex,ey,ez,o.x+Math.sin(a)*12,y+3.2,o.z+Math.cos(a)*12,1.08];}
function paint(sim,cam,w,h,o={}){const v=studio(),c=v.gl.canvas;if(c.width!==w||c.height!==h){c.width=w;c.height=h;}v.show(sim);v.gl.shadows=true;const [a,b,d,e,f,g,fov]=cam;v.frame({eye:[a,b,d],target:[e,f,g],fov,near:.2,range:o.range||60},0,{plain:false});return c;}
/** A quick picture of a world onto a 2D canvas. */
export function worldPic(c,def,scene,cam){const sim=new EditSim({...def,start:scene.id});sim.load(scene.id);const v=studio();v.edit=false;v.hide.clear();const me=sim.me;sim.me=null;const s=paint(sim,cam||homeCam(scene,sim),c.width,c.height);sim.me=me;v.edit=true;c.getContext('2d').drawImage(s,0,0);return c;}

// ---------- Covers ----------
const N1=v=>Math.round(v*10)/10;
/** Turns what a camera sees into a small recipe. */
export function shotOf(scene,cam,sim){
 const [ex,ey,ez,tx,ty,tz]=cam,l=Math.hypot(tx-ex,ty-ey,tz-ez)||1,d=[(tx-ex)/l,(ty-ey)/l,(tz-ez)/l],list=[];void ey;
 for(const o of scene.objects){if(!o.m)continue;const p=o.p||{};if(p.hide)continue;const x=o.x-ex,z=o.z-ez,r=Math.max(...shapeOf(o.m).size)*(o.s||1),f=x*d[0]+z*d[2],side=Math.abs(x*d[2]-z*d[0]);if(f<-r||side>Math.max(8,f*1.35)+r)continue;const far=Math.hypot(x,z);if(far>420+r*4)continue;list.push([far/(r+1.5),o]);}
 list.sort((a,b)=>a[0]-b[0]);const ms=[],at=m=>{let i=ms.indexOf(m);if(i<0)i=ms.push(m)-1;return i;},P=scene.p||{},g={p:Object.fromEntries(['size','land','seed','sea','level','time','weather','fog'].filter(k=>P[k]!==undefined).map(k=>[k,P[k]])),paint:scene.paint||'',high:(scene.high||'').length<5000?scene.high||'':''};if(sim){g.p.time=sim.hour;g.p.weather=sim.weather;}
 g.o=list.slice(0,200).map(([,o])=>{const q=[at(o.m),N1(o.x),N1(o.z),N1(o.y||0),Math.round(o.r||0),Math.round((o.s||1)*(o.t==='char'?(o.p?.size||100)/100:1)*100)/100];if(o.c)q.push(o.c);return q;});g.ms=ms;
 return {k:'world',x:240,y:135,w:480,h:270,r:0,cam:cam.map(v=>Math.round(v*100)/100),g};}
const scenOf=g=>({id:'w',name:'',kind:'level',p:g.p,paint:g.paint,high:g.high,missions:[],events:[],objects:g.o.map((q,i)=>({id:'o'+i,t:kindOf(g.ms[q[0]]),m:g.ms[q[0]],x:q[1],z:q[2],y:q[3],r:q[4],s:q[5],...(q[6]?{c:q[6]}:{})}))});
/** Draws a cover's picture layer. */
export function drawShot(l,w,h){const s=scenOf(l.g),c=canvas(w,h);return worldPic(c,DEF(s),s,l.cam);}
/** The cover every new Sandbox game starts with. */
export function autoShot(def,scene=def.scenes.find(s=>s.id===def.start)||def.scenes[0]){const sim=new EditSim({...def,start:scene.id});sim.load(scene.id);return shotOf(scene,homeCam(scene,sim),null);}
export {createSandbox};
