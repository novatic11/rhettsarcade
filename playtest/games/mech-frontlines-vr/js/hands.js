// Hands that move: a pilot's gloves, and for "be the mech" the machine's own forearms, tools and gun, cut from its model.
import{T,V,PI,clamp,lerp,damp,paint,glow}from'mf/kit.js';
import{part}from'./ui3d.js';
const TIPX=.022,WR=.082;// fingertip offset, and how far behind your grip the wrist is
// Every machine gets a hand of its own build: how many fingers, how thick, how they are made.
const STYLE=['plate','claw','piston','block'],num=s=>[...s].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
const styleOf=(id,cls)=>{const n=num(id);return{kind:STYLE[n%4],n:cls==='heavy'||cls==='mega'?2+(n>>3)%2:2+(n>>3)%3,w:cls==='heavy'||cls==='mega'?.027:cls==='light'?.0195:.023,guard:(n>>6)%3};};
const GLOVE={kind:'glove',n:3,w:.0155,guard:0};
// A hand with joints. Its index fingertip always ends at the same spot, which is where keys feel it.
export class Fist extends T.Group{
 constructor(side,pal,st=GLOVE,forearm=true){super();this.k=-1;this.fs=[];const w=st.w,A=paint(pal.a,.5,.35),B=paint(pal.b,.6,.4),C=paint(pal.c,.45,.3),glv=st.kind==='glove',core=glv?'rubber':'gun',x0=-side*TIPX,step=side*w*1.13,wide=w*1.13*(st.n+1);
  const seg=(l,tip)=>part(m=>{if(st.kind==='piston'){m.m('steel').box(w*.55,w*.55,l,{p:[0,0,-l/2],b:.002});m.m(A).box(w,w,l*.5,{p:[0,0,-l*.35],b:.003});if(tip)m.m('rubber').box(w*.95,w*.95,l*.3,{p:[0,0,-l*.85],b:.004});}
   else if(st.kind==='claw'&&tip){m.m(B).box(w,w,l*.5,{p:[0,0,-l*.25],b:.003});m.m('chrome').box(w*.75,w*.7,l*.6,{p:[0,0,-l*.7],b:.003}).box(w*.45,w*.4,l*.16,{p:[0,-.001,-l*.92],b:.001});}
   else{m.m(core).box(w*.9,w*.95,l,{p:[0,0,-l/2],b:.004});m.m(st.kind==='block'&&tip?C:A).box(w*1.02,glv?w*.3:w*.55,l*.72,{p:[0,w*(glv?.42:.3),-l*.48],b:.002});}
   m.m('dark').box(w*1.04,w*.5,w*.5,{b:.002});},.1);
  const finger=(x,y,z,a,b)=>{const g=new T.Group(),h=new T.Group();g.position.set(x,y,z);h.position.z=-a;g.add(seg(a),h);h.add(seg(b,1));this.add(g);return{g,h};};
  this.add(part(m=>{const cx=x0+side*(wide-w*1.13)/2;m.m(core).box(wide,w*1.7,.07,{p:[cx,-.017,.072],b:.008});m.m(A).box(wide*.92,w*.55,.058,{p:[cx,-.017+w*.95,.075],b:.004});
   if(st.guard===1)for(let i=0;i<=st.n;i++)m.m(C).box(w*.6,w*.5,.02,{p:[x0+step*i,-.017+w*1.2,.048],b:.002});if(st.guard===2)m.m(glow(pal.g,1.8)).box(wide*.5,.004,.012,{p:[cx,-.017+w*1.28,.08],b:0});
   m.m('gun').box(wide*.8,.042,.03,{p:[cx,-.017,.12],b:.008});if(forearm){m.m(A).box(wide+.006,.05,.03,{p:[cx,-.018,.16],b:.008});m.m('rubber').box(wide*.9,.044,.05,{p:[cx,-.018,.138],b:.01});}},.1));
  this.ix=finger(x0,-.015,.038,.043,.035);for(let i=1;i<=st.n;i++)this.fs.push(finger(x0+step*i,-.016,.038,i===st.n&&st.n>2?.034:.043,.032));
  this.th=finger(x0-side*w*.9,-.026,.082,.034,.028);this.pose(0,0,0);}
 // p: 1 points the index finger. g: 1 closes the hand. Otherwise it hangs loose and half open.
 pose(p,g){const q=p*8+g*100;if(Math.abs(q-this.k)<.01)return;this.k=q;const c=(f,a,b)=>{f.g.rotation.x=-a;f.h.rotation.x=-b;},s=this.th;c(this.ix,lerp(lerp(.42,1.25,g),0,p),lerp(lerp(.5,1.4,g),0,p));this.fs.forEach((f,i)=>c(f,lerp(lerp(.5+i*.07,1.3,g),1.3,p),lerp(lerp(.6,1.45,g),1.45,p)));const sd=Math.sign(this.ix.g.position.x)||1;s.g.rotation.set(-lerp(.15,.55,Math.max(g,p)),-sd*lerp(.55,.05,Math.max(g,p)),0);s.h.rotation.set(-.2,sd*lerp(.1,.5,Math.max(g,p)),0);}
}

// ---------- cutting a machine's arm out of its model ----------
// In a hanging forearm the hand is down and the front is forward; in yours the hand is forward and the front is up.
function slice(M,at,wrist,k,keep){const g=M.geo.attributes,S=g.skinIndex.array,W=g.skinWeight?.array,n=S.length/4,L=[],Y=g.position.array;for(let t=0;t<n;t+=3)if(keep(S[t*4],t,(Y[t*3+1]+Y[t*3+4]+Y[t*3+7])/3<at.y-wrist*.97))L.push(t);if(!L.length)return null;const o=new T.BufferGeometry(),N=L.length*3,P=new Float32Array(N*3),Q=new Float32Array(N*3),p=g.position.array,q=g.normal.array;let j=0;
 for(const t of L)for(let i=t;i<t+3;i++,j++){const a=i*3,b=j*3;P[b]=-(p[a]-at.x)*k;P[b+1]=(p[a+2]-at.z)*k;P[b+2]=(p[a+1]-at.y+wrist)*k+WR;Q[b]=-q[a];Q[b+1]=q[a+2];Q[b+2]=q[a+1];}
 o.setAttribute('position',new T.BufferAttribute(P,3));o.setAttribute('normal',new T.BufferAttribute(Q,3));for(const c of['color','aMat','aX']){const a=g[c],z=a.itemSize,x=new a.array.constructor(N*z);L.forEach((t,i)=>x.set(a.array.subarray(t*z,(t+3)*z),i*3*z));o.setAttribute(c,new T.BufferAttribute(x,z,a.normalized));}return o;}
const spread=(a,i,f=.03)=>{const l=[];for(let j=i;j<a.length;j+=3)l.push(a[j]);l.sort((x,y)=>x-y);return[l[l.length*f|0],l[l.length*(1-f)|0]];};
export class MechArm extends T.Group{
 constructor(side,M,pal,id,cls,big){super();const s=side>0?'R':'L',B=M.bones,fi=B.findIndex(b=>b.name==='fore'+s),hi=B.findIndex(b=>b.name==='hand'+s),under=r=>B.map((b,i)=>{for(let j=i;j>=0;j=B[j].parent)if(j===r)return true;return false;}),slot=M.geo.attributes.aSlot?.array;this.side=side;this.fold=0;this.top=.03;
  this.touch=new Fist(side,pal,styleOf(id,cls),fi<0);this.add(this.touch);this.own=null;this.gun=null;
  if(fi<0){this.bare=true;return;}
  const at=B[fi].w,len=Math.max(.05,hi>=0?-B[hi].l.y:1),inF=under(fi),inH=hi>=0?under(hi):[],hand=(b,t,past)=>inF[b]&&slot?.[t]!==7&&(inH[b]||past),fore=(b,t,past)=>inF[b]&&slot?.[t]!==7&&!inH[b]&&!past,raw=slice(M,at,len,1,fore);let k=.27/len;if(raw){const a=raw.attributes.position.array,[x0,x1]=spread(a,0),[y0,y1]=spread(a,1);k=clamp(Math.min(k,.15/Math.max(x1-x0,y1-y0,.01)),.17/len,.27/len);raw.dispose();}
  const mesh=g=>{if(!g)return null;const m=part.skin(g);this.add(m);return m;};this.arm=mesh(slice(M,at,len,k,fore));this.own=mesh(slice(M,at,len,k,hand));
  // a hand that is only a stump gets a real one
  if(!this.own||this.own.geometry.attributes.position.count<90){this.bare=true;}
  if(this.arm){const a=this.arm.geometry.attributes.position.array;let l=[];for(let i=0;i<a.length;i+=3)if(Math.abs(a[i])<.07&&a[i+2]>.06&&a[i+2]<.28)l.push(a[i+1]);l.sort((x,y)=>x-y);this.top=l.length?l[l.length*.97|0]:.03;
   if(side<0)for(const m of[this.arm,this.own])if(m){const a=m.geometry.attributes.position.array;for(let i=0;i<a.length;i+=3)if(Math.abs(a[i])<.13&&a[i+2]>.02&&a[i+2]<.4&&a[i+1]>this.top)a[i+1]=this.top;}}// nothing pokes up through the control rig
  if(side>0&&slot){const g=slice(M,at,len,1,(b,t)=>slot[t]===7);if(g){g.computeBoundingBox();const b=g.boundingBox,z=Math.min(k,.5/(b.max.z-b.min.z)),h=B.find(q=>q.name==='barrel').w,px=-(h.x-at.x),py=h.z-at.z,pz=h.y-at.y+len+WR;g.translate(-px,-py,-pz);this.gun=part.skin(g);this.gun.scale.setScalar(this.gk=z);this.home=V(px*k,py*k,(pz-WR)*k+WR);this.gun.position.copy(this.home);this.add(this.gun);const m=M.sock.muzzle[1];this.gun.muzzle=V(-m.x-px,m.z-py,m.y+len+WR-pz);}}
  this.set(0);}
 // f: 1 has the gun or tool folded away and a bare hand out, ready to push keys
 set(f){const own=this.own,t=this.touch,e=f*f*(3-2*f);this.fold=f;if(own){own.visible=!this.bare&&e<.97;own.scale.setScalar(Math.max(.001,1-e));own.position.z=WR*e+e*.03;}t.visible=this.gun?e>.03:this.bare||e>.03;const q=this.gun||!this.bare?Math.max(.001,e):1;t.scale.setScalar(q);if(this.arm){this.arm.scale.set(1-.72*e,1-.72*e,1-.3*e);this.arm.position.z=e*.06;}// plating slides back and closes up, so your arm doesn't hide the keys
  if(this.gun){this.gun.scale.setScalar(this.gk*(1-.8*e));this.gun.rotation.x=-PI*e;this.gun.position.copy(this.home).multiplyScalar(1-.6*e);this.gun.position.y-=e*.035;this.gun.position.z=this.home.z*(1-e)+e*.15;}}
 tick(dt,near,grip){const f=this.fold+clamp((near?1:0)-this.fold,-dt*6,dt*6);if(f!==this.fold)this.set(f);this.touch.pose(f,grip*(1-f));}
}
// the hook launcher on the smallest machine's wrist
export const launcher=()=>part(m=>{m.m('steel').rod('z',.017,.1,{p:[0,.026,.06],n:14});m.m('dark').ring(.021,.006,.02,{p:[0,.026,.03],r:[PI/2,0,0],n:14});for(let i=0;i<3;i++){const a=i*2.094+PI/2;m.m('chrome').in([Math.cos(a)*.014,.026+Math.sin(a)*.014,0],[0,0,a],null,()=>m.box(.008,.006,.045,{b:.002}));}m.m(glow('#5ce6ff',2)).rod('z',.006,.012,{p:[0,.026,.004],n:10});},.1);
export const scrapHand=o=>{o.removeFromParent();o.traverse(q=>q.geometry?.dispose());};
