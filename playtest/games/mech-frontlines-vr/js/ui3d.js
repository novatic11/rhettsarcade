// Solid interface parts: raised lettering and icons, push buttons, levers, sticks, block gauges. Nothing here is a flat screen.
import{T,V,PI,clamp,lerp,damp,Model,paint,skinMaterial}from'mf/kit.js';
import{icon}from'mf/icons.js';
import{art}from'mf/art.js';
export const AMBER='#ffb02e',TEAL='#4de8cf',RED='#ff4a30',BLUE='#58b8ff',GREEN='#7dff9a',PALE='#e7e2d2',DIM='#6b7078';
const v=V(),w=V(),FONT='Bahnschrift,"Arial Narrow",Impact,sans-serif';

// ---------- raised lettering: draw it small, turn the picture into as few solid blocks as possible ----------
const cv=document.createElement('canvas'),cx=cv.getContext('2d',{willReadFrequently:true});
// Blocks in picture units: x from the left edge, y up from the middle, z 0 (back) to 1 (front).
function cut(W,H,min=110){const d=cx.getImageData(0,0,W,H).data,on=new Uint8Array(W*H);for(let i=0;i<W*H;i++)on[i]=d[i*4+3]>min?1:0;const P=[],N=[],I=[],z=1;
 const face=(a,b,c,e,n)=>{const k=P.length/3;P.push(...a,...b,...c,...e);for(let i=0;i<4;i++)N.push(...n);I.push(k,k+1,k+2,k,k+2,k+3);};
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){if(on[y*W+x]!==1)continue;let r=x;while(r<W&&on[y*W+r]===1)r++;let b=y+1;for(;b<H;b++){let ok=1;for(let i=x;i<r;i++)if(on[b*W+i]!==1){ok=0;break;}if(!ok)break;}for(let j=y;j<b;j++)for(let i=x;i<r;i++)on[j*W+i]=2;
  const X=x,Y=H/2-b,A=r,B=H/2-y;face([X,Y,z],[A,Y,z],[A,B,z],[X,B,z],[0,0,1]);face([A,Y,0],[A,B,0],[A,B,z],[A,Y,z],[1,0,0]);face([X,B,0],[X,Y,0],[X,Y,z],[X,B,z],[-1,0,0]);face([X,B,z],[A,B,z],[A,B,0],[X,B,0],[0,1,0]);face([X,Y,0],[A,Y,0],[A,Y,z],[X,Y,z],[0,-1,0]);}
 return{P,N,I};}
// Small print keeps only its raised fronts: the sides can't be seen and there is a lot of it.
function front(c){if(c.f)return c.f;const P=[],N=[],I=[];for(let b=0;b<c.P.length/60;b++){for(let i=0;i<12;i++){P.push(c.P[b*60+i]);N.push(c.N[b*60+i]);}const k=b*4;I.push(k,k+1,k+2,k,k+2,k+3);}return c.f={P,N,I};}
// parts: [{c: cut blocks, x}], W: full width in picture units
function build(parts,W,unit,depth,flat){if(flat)parts=parts.map(p=>({...p,c:front(p.c)}));let n=0,m=0;for(const p of parts){n+=p.c.P.length;m+=p.c.I.length;}const P=new Float32Array(n),N=new Float32Array(n),I=new Uint32Array(m);let o=0,q=0;for(const{c,x,y=0}of parts){const k=o/3;for(let i=0;i<c.P.length;i+=3){P[o+i]=(c.P[i]+x-W/2)*unit;P[o+i+1]=(c.P[i+1]+y)*unit;P[o+i+2]=c.P[i+2]*depth;}N.set(c.N,o);for(let i=0;i<c.I.length;i++)I[q+i]=c.I[i]+k;o+=c.P.length;q+=c.I.length;}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(N,3));g.setIndex(new T.BufferAttribute(I,1));return g;}
const GL=new Map();function glyph(c,px){const key=c+px;let g=GL.get(key);if(g)return g;const f=`700 ${px*1.36}px ${FONT}`;cx.font=f;const w=cx.measureText(c).width,W=Math.ceil(w)+6,H=Math.ceil(px*1.7);if(cv.width<W||cv.height<H){cv.width=Math.max(cv.width,W);cv.height=Math.max(cv.height,H,64);}cx.clearRect(0,0,cv.width,cv.height);cx.font=f;cx.fillStyle='#fff';cx.textAlign='left';cx.textBaseline='alphabetic';cx.fillText(c,3,px*1.35);g=cut(W,H);g.w=w;GL.set(key,g);return g;}
// h is the height of a capital letter in metres; px how finely it is cut.
export function textGeo(s,h=.03,o={}){const px=o.px||26,parts=[];let x=2;for(const ch of s){const c=glyph(ch,px);parts.push({c,x:x-3});x+=c.w;}const W=x+2,g=build(parts,W,h/px,o.d||h*.22);g.userData.w=W*h/px;return g;}
// Wrapped text. Its top left corner is the origin.
export function paraGeo(s,h,w,o={}){const px=o.px||24,u=h/px,sp=glyph(' ',px).w,parts=[];let x=0,y=0,n=1;for(const word of s.split(' ')){let W=0;for(const ch of word)W+=glyph(ch,px).w;if(x&&(x+W)*u>w){x=0;y-=px*(o.lead||1.75);n++;}for(const ch of word){const c=glyph(ch,px);parts.push({c,x:x-3,y:y-px*.5});x+=c.w;}x+=sp;}const g=build(parts,0,u,o.d||.003,true);g.userData.h=(n-1)*h*(o.lead||1.75)+h;return g;}
const IC={};export function iconGeo(k,size=.04,d=.006){return IC[k+size+d]??=(()=>{const q=48,p=icon(k).match(/ d="([^"]+)"/)[1];if(cv.width<64||cv.height<64)cv.width=cv.height=64;cx.clearRect(0,0,cv.width,cv.height);cx.save();cx.scale(q/24,q/24);cx.strokeStyle='#fff';cx.lineWidth=2.3;cx.lineJoin=cx.lineCap='round';cx.stroke(new Path2D(p));cx.restore();return build([{c:cut(q,q),x:0}],q,size/q,d);})();}
const MT={};export const lit=(c,e=.9)=>MT[c+e]??=new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:e,roughness:.45,metalness:.1});
export class Label extends T.Mesh{
 constructor(s='',h=.03,c=PALE,o={}){super(new T.BufferGeometry(),lit(c,o.e??.75));this.h=h;this.o=o;this.s='';this.frustumCulled=false;this.text(s);}
 text(s){s=String(s);if(s===this.s)return this;this.s=s;this.geometry.dispose();this.geometry=s?textGeo(s,this.h,this.o):new T.BufferGeometry();const W=this.geometry.userData.w||0,m=this.o.max;this.scale.setScalar(m&&W>m?m/W:1);this.visible=!!s;return this.left();}
 left(){if(this.o.left!==undefined)this.position.x=this.o.left+(this.geometry.userData.w||0)*this.scale.x/2;return this;}
 color(c,e){this.material=lit(c,e??this.o.e??.75);return this;}
 at(x,y,z=0){this.position.set(x,y,z);return this;}
}
export class Para extends T.Mesh{
 constructor(s,h,c,w,o={}){super(s?paraGeo(s,h,w,o):new T.BufferGeometry(),lit(c,o.e??.6));this.h0=h;this.w0=w;this.o=o;this.s=s;this.frustumCulled=false;}
 get tall(){return this.geometry.userData.h||0;}
 text(s){if(s===this.s)return this;this.s=s;this.geometry.dispose();this.geometry=s?paraGeo(s,this.h0,this.w0,this.o):new T.BufferGeometry();return this;}
}

// ---------- the regular game's pictures ----------
// The game already knows where each picture sits on its sheet and says so as a style; read it from there.
const SH={},tl=new T.TextureLoader(),sheet=n=>SH[n]??=(()=>{const t=tl.load('img/'+n+'.webp');t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t;})();
export function pic(k,id){if(k==='map')return{map:sheet(id),r:[0,0,1,1],a:560/220};if(k==='relay')return{map:sheet('relay'),r:[0,0,1,1],a:180/200};
 const s=art(k,id),[,a,b]=s.match(/aspect-ratio:([\d.]+)\/([\d.]+)/),n=s.match(/img\/(\w+)\.webp/)[1],[,W,H]=s.match(/size:([\d.]+)% ([\d.]+)%/),[,X,Y]=s.match(/position:([\d.]+)% ([\d.]+)%/),c=W/100,r=H/100,i=Math.round(X*(c-1)/100),j=Math.round(Y*(r-1)/100);return{map:sheet(n),r:[i/c,1-(j+1)/r,(i+1)/c,1-j/r],a:a/b};}
// A picture that fits inside w by h.
export class Pic extends T.Mesh{
 constructor(w,h){super(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,alphaTest:.04,toneMapped:false}));this.W=w;this.H=h;this.visible=false;}
 set(k,id){if(!k){this.visible=false;return this;}const q=pic(k,id),e=.0008,[a,b,c,d]=q.r;this.visible=true;this.material.map=q.map;this.material.needsUpdate=true;this.geometry.attributes.uv.array.set([a+e,d-e,c-e,d-e,a+e,b+e,c-e,b+e]);this.geometry.attributes.uv.needsUpdate=true;const w=Math.min(this.W,this.H*q.a);this.scale.set(w,w/q.a,1);return this;}
 dim(v){this.material.color.setScalar(v);return this;}
 at(x,y,z=.002){this.position.set(x,y,z);return this;}
}

// ---------- kit parts shared by every panel ----------
const GM=()=>GM.m??=skinMaterial(3);
export const part=(fn,unit=.25)=>{const m=new Model(unit);m.bone('r',null,0,0,0);fn(m);const q=new T.Mesh(m.finish().geo,GM());q.castShadow=false;return q;};
part.skin=g=>new T.Mesh(g,GM());
const capGeo={},frameGeo={};

// A button you push in with a finger. Its face looks along +z. ready sinks the cap while something recharges.
export class Button extends T.Group{
 constructor(o={}){super();Object.assign(this,{w:.07,h:.07,d:.026,c:AMBER,on:true,lamp:0,ready:1,name3:''},o);this.p=0;this.armed=true;this.auto=0;this.hover=0;this.tips=new Map();const{w:W,h:H,d}=this;
  const fk=[W,H].join();this.add(frameGeo[fk]?part.skin(frameGeo[fk]):(()=>{const q=part(m=>{const r=.011,z=.012;m.m('dark').box(W+r*2+.006,r,z,{p:[0,H/2+r/2+.002,z/2],b:.002}).box(W+r*2+.006,r,z,{p:[0,-H/2-r/2-.002,z/2],b:.002}).box(r,H+.004,z,{p:[W/2+r/2+.002,0,z/2],b:.002}).box(r,H+.004,z,{p:[-W/2-r/2-.002,0,z/2],b:.002});m.m('black').box(W+.006,H+.006,.002,{p:[0,0,.001],b:0});});frameGeo[fk]=q.geometry;return q;})());
  this.cap=new T.Group();this.add(this.cap);const k=[W,H,d].join();capGeo[k]??=(()=>{const m=new Model(1);m.bone('r',null,0,0,0);m.m(paint('#ffffff',.5,.05)).box(W,H,d,{p:[0,0,d/2],b:Math.min(.006,d*.3,W*.085,H*.085),tx:.94,tz:1});return m.finish().geo;})();
  this.mat=new T.MeshStandardMaterial({color:this.c,emissive:this.c,emissiveIntensity:.1,roughness:.5,metalness:.1});this.cap.add(new T.Mesh(capGeo[k],this.mat));
  if(o.icon)this.cap.add(this.ic=new T.Mesh(iconGeo(o.icon,Math.min(W,H)*.68,.005),lit(o.ink||'#15171a',o.ink?.8:0)));if(o.icon)this.ic.position.set(0,o.iy||0,d-.0005);
  if(o.text){this.lb=new Label(o.text,o.th||.018,o.ink||'#15171a',{e:o.ink?.8:0,d:.004,max:W*.86});this.cap.add(this.lb.at(0,o.ty||0,d-.0005));}
  // a picture key: dark cap, picture on top, and the light comes up behind it
  if(o.pic){this.cap.add(this.pc=new Pic(W*.9,H*.92).set(...o.pic));this.pc.position.z=d+.0012;}
  if(o.name3){this.nm=new Label(o.name3,o.nh||.011,PALE,{d:.002,px:20,max:o.nw||W*1.5});this.add(this.nm.at(0,-H/2-.026,.002));}}
 get top(){return this.d*lerp(.42,1,this.ready)-this.p*this.d*.6;}
 // tips: [{key, pos (world), pulse}]
 tick(dt,tips){let want=0,hit=null;this.hover=Math.max(0,this.hover-dt*6);if(this.auto>0){this.auto-=dt;want=1;}
  if(tips&&this.visible){for(const t of tips){v.copy(t.pos);this.worldToLocal(v);const inside=Math.abs(v.x)<this.w/2+.008&&Math.abs(v.y)<this.h/2+.008,rest=this.d*lerp(.42,1,this.ready);if(inside&&v.z>-.02&&v.z<.09)this.hover=1;if(!inside||v.z<-.05){this.tips.delete(t.key);continue;}if(v.z>rest){this.tips.set(t.key,1);continue;}if(!this.tips.has(t.key))continue;const q=clamp((rest-v.z)/(this.d*.6));if(q>want){want=q;hit=t;}}}
  this.p=want>this.p&&!this.auto?want:damp(this.p,want,want?30:16,dt);if(this.p>.72&&this.armed){this.armed=false;if(this.on){hit?.pulse?.(.7,35);this.fire?.(this);}else hit?.pulse?.(.2,15);this.sound?.(this.on);}if(this.p<.3)this.armed=true;
  this.cap.position.z=this.d*(lerp(.42,1,this.ready)-1)-this.p*this.d*.6;const e=this.cap0?this.lamp*.34+this.hover*.16:(this.on?.12:.0)+this.lamp*.75+this.hover*.35;this.mat.emissiveIntensity=damp(this.mat.emissiveIntensity,e,14,dt);this.mat.color.set(this.cap0||this.c).multiplyScalar(this.on||this.cap0?1:.28);if(this.pc)this.pc.dim(this.lk?.3+this.hover*.25:this.lamp?1:.82+this.hover*.18);}
 poke(){if(this.auto<=0)this.auto=.16;}
 color(c){if(this.c!==c){this.c=c;this.mat.emissive.set(c);}}
 ray(o,d){if(!this.visible)return 1e9;v.copy(o);this.worldToLocal(v);w.copy(o).add(d);this.worldToLocal(w).sub(v);if(w.z>-1e-5)return 1e9;const t=(this.top-v.z)/w.z;if(t<0)return 1e9;const x=v.x+w.x*t,y=v.y+w.y*t;return Math.abs(x)<this.w/2+.006&&Math.abs(y)<this.h/2+.006?t:1e9;}
}

// A big throw lever. Grab the handle and pull it towards you; the ray or a click throws it for you.
export class Lever extends T.Group{
 constructor(o={}){super();Object.assign(this,{len:.2,c:RED,on:true},o);this.w=.16;this.h=.3;this.a=0;this.held=null;this.auto=0;this.done=false;this.hover=0;this.visible=true;
  this.add(part(m=>{m.m('dark').box(.15,.045,.2,{p:[0,.0,0],b:.01});m.m('hazard').box(.152,.01,.16,{p:[0,.022,0],b:0});m.m('black').box(.03,.004,.15,{p:[0,.029,0],b:0});for(const s of[-1,1])m.m('steel').cyl(.035,.035,.02,{p:[s*.035,.035,0],r:[0,0,PI/2],n:18});}));
  this.arm=new T.Group();this.arm.position.y=.035;this.add(this.arm);this.arm.add(part(m=>{m.m('steel').box(.018,this.len,.026,{p:[0,this.len/2,0],b:.004});}));this.mat=new T.MeshStandardMaterial({color:this.c,emissive:this.c,emissiveIntensity:.3,roughness:.5});const g=new Model(1);g.bone('r',null,0,0,0);g.m(paint('#fff')).rod('x',.022,.15,{p:[0,this.len,0],n:18});this.arm.add(new T.Mesh(g.finish().geo,this.mat));this.grip=new T.Object3D();this.grip.position.y=this.len;this.arm.add(this.grip);}
 hands(hs){for(const h of hs){if(!this.held&&h.squeezed&&h.grabbed!==this&&this.grip.getWorldPosition(v).distanceTo(h.pos)<.13&&!h.grabbed){this.held=h;h.grabbed=this;h.pulse(.4,25);}}if(this.held&&!this.held.squeeze){this.held.grabbed=null;this.held=null;}}
 tick(dt){this.hover=Math.max(0,this.hover-dt*6);if(this.held){v.copy(this.held.pos);this.worldToLocal(v);this.a=clamp((Math.atan2(v.z,Math.max(.01,v.y-.035))+.65)/1.35);}else if(this.auto>0){this.auto-=dt;this.a=Math.min(1,this.a+dt*4);}else this.a=damp(this.a,0,7,dt);this.arm.rotation.x=lerp(-.65,.7,this.a);this.mat.emissiveIntensity=.3+this.hover*.6+(.5+.5*Math.sin(performance.now()/260))*.35;if(this.a>.9&&!this.done){this.done=true;this.held?.pulse(1,80);if(this.on)this.fire?.();}if(this.a<.3)this.done=false;}
 poke(){if(this.auto<=0)this.auto=.45;}
 ray(o,d){if(!this.visible)return 1e9;this.grip.getWorldPosition(v);const t=w.subVectors(v,o).dot(d);return t>0&&w.addScaledVector(d,-t).length()<.11?t:1e9;}
}

// A control stick. Grab it with the grip button and lean it, or let it mirror the thumbstick.
export class Stick extends T.Group{
 constructor(){super();this.x=this.y=0;this.held=null;this.o=V();this.add(part(m=>{m.m('dark').cyl(.06,.05,.03,{p:[0,.0,0],n:22});m.m('rubber');for(let i=0;i<4;i++)m.cyl(.042-i*.007,.04-i*.007,.014,{p:[0,.02+i*.012,0],n:18});}));this.arm=new T.Group();this.arm.position.y=.03;this.add(this.arm);this.arm.add(part(m=>{m.m('steel').cyl(.009,.009,.11,{p:[0,.055,0],n:12});m.m('black').box(.036,.1,.044,{p:[0,.15,0],b:.01,tx:.9});for(let i=0;i<4;i++)m.m('rubber').box(.038,.008,.046,{p:[0,.118+i*.019,0],b:.003});m.m('gun').box(.044,.03,.05,{p:[0,.212,.0],b:.008});m.m(paint('#d2452e',.4,.1)).cyl(.009,.009,.01,{p:[0,.231,0],n:14});m.m(paint('#d2452e',.4,.1)).box(.014,.028,.012,{p:[0,.19,-.027],b:.003});}));this.grip=new T.Object3D();this.grip.position.y=.16;this.arm.add(this.grip);}
 hands(hs){for(const h of hs)if(!this.held&&h.squeezed&&!h.grabbed&&this.grip.getWorldPosition(v).distanceTo(h.pos)<.14){this.held=h;h.grabbed=this;this.o.copy(this.worldToLocal(w.copy(h.pos)));h.pulse(.35,20);}if(this.held&&!this.held.squeeze){this.held.grabbed=null;this.held=null;}}
 tick(dt,tx,ty){if(this.held){this.worldToLocal(v.copy(this.held.pos)).sub(this.o);const dz=q=>Math.abs(q)<.12?0:q;this.x=clamp(v.x/.1,-1,1);this.y=clamp(-v.z/.1,-1,1);this.out=[dz(this.x),dz(this.y)];}else{this.x=damp(this.x,tx,18,dt);this.y=damp(this.y,ty,18,dt);this.out=null;}this.arm.rotation.set(-this.y*.42,0,-this.x*.42);}
}

// A stack of blocks that light up one by one.
export class Blocks extends T.InstancedMesh{
 constructor(n,bw,bh,bd,gap,o={}){super(new T.BoxGeometry(bw,bh,bd),new T.MeshStandardMaterial({roughness:.4,emissive:'#fff',emissiveIntensity:.0}),n);this.n=n;this.k=-1;const m=new T.Matrix4();for(let i=0;i<n;i++)this.setMatrixAt(i,o.row?m.makeTranslation(i*(bw+gap),0,0):m.makeTranslation(0,i*(bh+gap),0));this.material.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <emissivemap_fragment>','totalEmissiveRadiance=vColor.rgb*vColor.rgb*.9;');};this.material.customProgramCacheKey=()=>'mfvr-blocks';this.frustumCulled=false;this.set(0,AMBER);}
 set(f,c){const q=Math.round(clamp(f)*this.n*4)/4;if(q===this.k&&c===this.c)return;this.k=q;this.c=c;for(let i=0;i<this.n;i++){C.set(c).multiplyScalar(lerp(.07,1,clamp(q-i)));this.setColorAt(i,C);}this.instanceColor.needsUpdate=true;}
}
const C=new T.Color();

// A tilted slab that buttons and lettering sit on. Its own +z is the face.
export class Panel extends T.Group{
 constructor(x,y,z,ry,tilt,W,H,o={}){super();this.rotation.order='YXZ';this.position.set(x,y,z);this.rotation.set(-tilt,ry,0);this.W=W;this.H=H;this.buttons=[];if(!o.bare)this.add(this.slab=part(m=>{m.m(paint(o.c||'#343a40',.6,.4)).box(W,H,.03,{p:[0,0,-.016],b:.008});m.m('dark').box(W+.02,H+.02,.02,{p:[0,0,-.03],b:.006});m.m('steel');for(const a of[-1,1])for(const b of[-1,1])m.cyl(.006,.006,.004,{p:[a*(W/2-.016),b*(H/2-.016),.001],r:[PI/2,0,0],n:10});m.m('hazard').box(W*.94,.005,.003,{p:[0,H/2-.006,.0005],b:0});},.3));}
 put(b,x,y){b.position.set(x,y,0);this.add(b);this.buttons.push(b);return b;}
 label(s,x,y,h,c,o){const l=new Label(s,h,c,{d:.003,px:22,...o});this.add(l.at(x,y,.0005));l.left();return l;}
}
// Rubs everything off a panel so it can be laid out again. Shapes that every key shares are kept.
Panel.prototype.clear=function(){for(const o of[...this.children])if(o!==this.slab){this.remove(o);o.traverse(q=>{if(q instanceof Label||q instanceof Para||q instanceof Pic||q instanceof Blocks)q.geometry.dispose();if(q instanceof Pic||q===o.mat)q.material?.dispose();});o.mat?.dispose();}this.buttons.length=0;};
Panel.prototype.para=function(s,x,y,h,w,c=PALE,o){const p=new Para(s,h,c,w,o);p.position.set(x,y,.0005);this.add(p);return p;};
Panel.prototype.pic=function(k,id,x,y,w,h){const p=new Pic(w,h).set(k,id).at(x,y,.004);this.add(p);return p;};
Panel.prototype.icon=function(k,x,y,s=.03,c=AMBER){const m=new T.Mesh(iconGeo(k,s,.004),lit(c,.75));m.position.set(x,y,.0005);this.add(m);return m;};
Panel.prototype.bar=function(x,y,n,f,c=AMBER,o={}){const b=new Blocks(n,o.w||.011,o.h||.014,.006,.003,{row:1});b.position.set(x,y,.004);b.set(f,c);this.add(b);return b;};
