// The dead, built panel by panel. Body, arms and legs are ONE connected skin that bends at the joints:
// neighbouring parts share corners, and each corner follows up to two bones. Every corner is placed by hand, every panel is flat and one solid color,
// and color changes only ever happen along an edge. Y runs up the bone, Z faces front.
import * as THREE from '../vendor/three.min.js';
const SKIN=0x959684,SHADE=0x74766a,SOCKET=0x6a6753,PIT=0x5a5040,MOUTH=0x6e564a,TOOTH=0xd0c49c,DRY=0x4f3a30,CLOTH=0xffffff,FOLD=0xb9b9b9,SHOE=0x3a3029,SOLE=0x1b1714,TEE=0x8c8570,WRAP=0xb5a888;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/** An eight-sided ring: a box outline with its corners cut. */
const oct=(y,w,d,{x=0,z=0,c=.55,tilt=0}={})=>[[w*c,d],[w,d*c],[w,-d*c],[w*c,-d],[-w*c,-d],[-w,-d*c],[-w,d*c],[-w*c,d]].map(([a,b])=>V(a+x,y+b*tilt,b+z));
/** A mirrored ring from its right half, front to back. */
const half=(y,h,tilt=0)=>[...h,...h.slice().reverse().map(([x,z])=>[-x,z])].map(([x,z])=>V(x,y+z*tilt,z));
class Panels{
 constructor(){this.P=[];this.N=[];this.C=[];this.K=[];this.G=[];this.W=[];}
 face(q,color,cloth=0,gloss=0){const n=V(0,0,0);for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);}n.normalize();const c=new THREE.Color(color);for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){this.P.push(v.x,v.y,v.z);this.N.push(n.x,n.y,n.z);this.C.push(c.r,c.g,c.b);this.K.push(cloth);this.G.push(gloss);this.W.push(...(v.k||[0,0,0]));}return this;}
 /** Adds panels modelled in a bone's own space. */
 rigid(b,fn){const q=new Panels();fn(q);const nm=new THREE.Matrix3().setFromMatrix4(BIND[b]);for(let i=0;i<q.P.length;i+=3){const v=V(q.P[i],q.P[i+1],q.P[i+2]).applyMatrix4(BIND[b]),n=V(q.N[i],q.N[i+1],q.N[i+2]).applyMatrix3(nm).normalize();this.P.push(v.x,v.y,v.z);this.N.push(n.x,n.y,n.z);this.W.push(b,b,0);}this.C.push(...q.C);this.K.push(...q.K);this.G.push(...q.G);return this;}
 /** Joins rings, lowest first. paint(band,panel) gives [color,cloth,gloss]. */
 loft(R,paint,{top=true,bottom=true}={}){const f=typeof paint==='function'?paint:()=>[].concat(paint),n=R[0].length;for(let b=0;b<R.length-1;b++)for(let i=0;i<n;i++){const j=(i+1)%n;this.face([R[b][i],R[b][j],R[b+1][j],R[b+1][i]],...f(b,i));}
  if(bottom)this.face(R[0].slice().reverse(),...f(0,0));if(top)this.face(R.at(-1),...f(R.length-2,0));return this;}
 /** A tapered square bar between two points. */
 bar(a,b,w0,w1,paint,flat=1){const d=b.clone().sub(a).normalize(),s=V(1,0,0).addScaledVector(d,-d.x);if(s.lengthSq()<.01)s.set(0,0,1);s.normalize();const u=s.clone().cross(d),ring=(p,w)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,z])=>p.clone().addScaledVector(s,x*w).addScaledVector(u,z*w*flat));const R=[ring(a,w0),ring(b,w1)];if(R[0][1].clone().sub(R[0][0]).cross(R[1][0].clone().sub(R[0][0])).dot(R[0][0].clone().add(R[0][1]).multiplyScalar(.5).sub(a))<0)R.forEach(r=>r.reverse());return this.loft(R,paint);}
 box(x,y,z,w,h,d,paint,tx=1){return this.loft([[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(x+a*w,y-h,z+b*d)),[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(x+a*w*tx,y+h,z+b*d))],paint);}
 build(s=1,oy=0){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);if(s!==1)for(let i=0;i<this.P.length;i+=3){this.P[i]*=s;this.P[i+1]=(this.P[i+1]-oy)*s+oy;this.P[i+2]*=s;}g.setAttribute('position',F(this.P,3));g.setAttribute('normal',F(this.N,3));g.setAttribute('color',F(this.C,3));g.setAttribute('cloth',F(this.K,1));g.setAttribute('gloss',F(this.G,1));g.setAttribute('skinA',F(this.W,3));return g;}
}
const mk=(fn,...a)=>{const p=new Panels();fn(p);return p.build(...a);};
const HEAD=1.16;
function head(p){
 const back=[[.098,-.062],[.054,-.124]];
 p.loft([half(-.046,[[.03,.1],[.056,.088],[.074,.02],[.078,-.05],[.044,-.1]]),half(-.014,[[.022,.106],[.07,.094],[.097,.036],[.094,-.06],[.05,-.118]]),half(-.008,[[.016,.08],[.064,.07],[.097,.034],...back]),half(.03,[[.016,.08],[.064,.07],[.099,.034],...back]),half(.04,[[.02,.118],[.074,.1],[.102,.036],[.1,-.066],[.055,-.127]]),half(.062,[[.024,.113],[.072,.096],[.099,.034],[.099,-.068],[.055,-.13]]),half(.118,[[.028,.084],[.06,.068],[.082,.022],[.08,-.066],[.044,-.112]]),half(.146,[[.018,.04],[.034,.03],[.044,0],[.042,-.045],[.024,-.07]])],
  (b,i)=>[b===2&&(i===0||i===8)?PIT:(b===1||b===3)&&(i===0||i===8)?SOCKET:b===2&&i===9?SHADE:b===4?0xa1a290:SKIN]);
 p.loft([[V(.019,-.03,.1),V(.012,-.026,.08),V(-.012,-.026,.08),V(-.019,-.03,.1)],[V(.016,-.022,.132),V(.017,-.01,.085),V(-.017,-.01,.085),V(-.016,-.022,.132)],[V(.01,.044,.118),V(.012,.044,.085),V(-.012,.044,.085),V(-.01,.044,.118)]].map(r=>[r[0],r[1],r[2],r[3]]),SHADE);
 p.loft([half(-.1,[[.03,.074],[.05,.056],[.0625,.02],[.064,-.05]]),half(-.04,[[.034,.086],[.056,.074],[.071,.02],[.074,-.05]])],(b,i)=>[i===7?MOUTH:SHADE]);// the open mouth
 const J=(y,h)=>half(y,h,-.12).map(v=>(v.x+=.008,v));p.loft([J(-.124,[[.02,.09],[.036,.078],[.046,.0],[.034,-.03]]),J(-.108,[[.026,.104],[.046,.09],[.062,-.004],[.05,-.04]]),J(-.08,[[.03,.101],[.053,.086],[.07,.0],[.06,-.05]])],(b,i)=>[b===0?SHADE:SKIN]);
 for(const [x,h] of [[-.027,.011],[-.009,.008],[.01,.012],[.028,.007]])p.box(x,-.046-h,.091,.0072,h,.005,TOOTH);for(const [x,h] of [[-.016,.008],[.004,.011],[.033,.009]])p.box(x,-.09+h,.092,.0072,h,.005,TOOTH);
 for(const s of [-1,1]){const q=[V(s*.096,-.014,-.006),V(s*.096,-.02,-.03),V(s*.096,.034,-.034),V(s*.096,.03,-.004)],o=[V(s*.112,-.008,-.014),V(s*.114,-.012,-.032),V(s*.122,s>0?.036:.016,-.04),V(s*.118,s>0?.032:.012,-.014)];for(let i=0;i<4;i++){const j=(i+1)%4,f=[q[i],q[j],o[j],o[i]];p.face(s>0?f:f.reverse(),SKIN);}p.face(s>0?o:o.reverse(),SHADE);}
}
function hair(p){// what is left of it: swept back, high at the front, ragged down the neck
 const K=1.09,r=(y,h,t)=>half(y,h.map(([a,b])=>[a*K,b*K]),t);
 p.loft([r(.066,[[.028,.085],[.07,.062],[.1,.012],[.101,-.066],[.056,-.131]],.62),r(.112,[[.026,.07],[.062,.056],[.092,.01],[.093,-.07],[.05,-.126]],.3),r(.15,[[.022,.05],[.046,.04],[.064,.0],[.064,-.06],[.036,-.096]],0),r(.168,[[.014,.02],[.026,.014],[.036,-.01],[.036,-.045],[.02,-.066]],0)],(b,i)=>[i%2?FOLD:CLOTH,1]);
 // a lock is a flat-sided wedge lying against the head
 const lock=(x,y,z,w,tx,ty,tz)=>{const a=V(x-w,y,z),b=V(x+w,y,z),c=V(x,y+.022,z-.03),t=V(tx,ty,tz),m=a.clone().add(b).add(c).add(t).multiplyScalar(.25);for(const q of [[a,b,t],[b,c,t],[c,a,t],[a,b,c]]){const n=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));p.face(n.dot(q[0].clone().sub(m))<0?q.slice().reverse():q,q[0]===b?FOLD:CLOTH,1);}};
 lock(-.05,.115,.072,.026,-.078,.05,.112);lock(-.012,.122,.084,.024,-.03,.078,.122);lock(.04,.12,.078,.022,.05,.094,.11);lock(-.084,.1,.03,.022,-.1,.03,.064);lock(.078,.11,.046,.024,.09,.05,.084);lock(.014,.126,.082,.018,.008,.096,.12);lock(-.1,.07,-.03,.014,-.108,-.0,-.02);
 for(const [x,t] of [[-.072,-.03],[-.03,-.07],[.016,-.035],[.056,-.085]])lock(x,.0,-.124,.027,x*1.12,t-.02,-.142);
 for(const s of [-1,1])lock(s*.1,.05,-.03,.012,s*.108,s>0?-.005:-.035,-.045);
}
// ---------- the body ----------
/** Bone order. Each bone's own space has its joint at 0 and +Y running back up the bone. */
export const BONES={torso:0,pelvis:1,head:2,uarmL:3,farmL:4,uarmR:5,farmR:6,thighL:7,shinL:8,thighR:9,shinR:10};
const up=V(0,1,0),fw=V(0,0,1),dirU=s=>V(s*.2,-.8,.56).normalize(),dirF=s=>V(s*-.04,-.3,.95).normalize();
const frame=(at,dir,hint,k=1)=>{const y=dir.clone().negate(),x=y.clone().cross(hint).normalize(),z=x.clone().cross(y).normalize();return new THREE.Matrix4().makeBasis(x.multiplyScalar(k),y.multiplyScalar(k),z.multiplyScalar(k)).setPosition(at);};
const SH=s=>V(s*.2,.5,0),EL=s=>SH(s).addScaledVector(dirU(s),.28),down=V(0,-1,0),armHint=fw.clone().add(up);
/** The pose the body is modelled in: arms already half raised, so reaching barely bends the skin. */
const BIND=[frame(V(0,0,0),down,fw),frame(V(0,0,0),down,fw),frame(V(0,.71,0),down,fw,1.12)];
// facing +Z, the left side is +X
for(const s of [1,-1])BIND.push(frame(SH(s),dirU(s),armHint),frame(EL(s),dirF(s),armHint));
for(const s of [1,-1])BIND.push(frame(V(s*.1,0,0),down,fw),frame(V(s*.1,-.45,0),down,fw));
export const UNBIND=BIND.map(m=>m.clone().invert());
const K=(v,a,b=a,w=0)=>(v.k=[a,b,w],v),KR=(R,a,b,w)=>(R.forEach(v=>K(v,a,b,w)),R);
/** A twelve-point body ring: front center, round the right side, back center, round the left. */
const ring=(y,w,d,z=0,tilt=0)=>{const h=[[0,d],[w*.44,d],[w*.88,d*.58],[w,0],[w*.88,-d*.58],[w*.44,-d],[0,-d]];return [...h,...h.slice(1,6).reverse().map(([a,b])=>[-a,b])].map(([a,b])=>V(a,y+b*tilt,b+z));};
/** Grows a limb out of an opening in the skin. Every ring is joined to the one before, starting with the opening's own corners. */
function grow(p,hole,rings,paint){const n=hole.length,u=d=>V(1,0,0).addScaledVector(d,-d.x).normalize(),at=(R,t)=>{const a=u(R.d),b=R.d.clone().cross(a);return R.c.clone().addScaledVector(a,Math.cos(t)*R.r).addScaledVector(b,Math.sin(t)*(R.q||R.r));};
 const A=rings[0],a=u(A.d),b=A.d.clone().cross(a),mid=hole.reduce((s,v)=>s.add(v),V(0,0,0)).divideScalar(n),ang=v=>{const q=v.clone().sub(mid);return Math.atan2(q.dot(b),q.dot(a));};
 let turn=0;for(let i=0;i<n;i++){let e=ang(hole[(i+1)%n])-ang(hole[i]);e-=Math.round(e/6.28319)*6.28319;turn+=e;}if(turn<0)hole=hole.slice().reverse();
 let sx=0,sy=0;for(let i=0;i<n;i++){const t=ang(hole[i])-i*6.28319/n;sx+=Math.cos(t);sy+=Math.sin(t);}const t0=Math.atan2(sy,sx);
 const all=[hole,...rings.map(R=>Array.from({length:n},(_,i)=>K(at(R,t0+i*6.28319/n),...R.k)))];const nr=i=>{const t=t0+(i+.5)*6.28319/n,q=u(rings[0].d).multiplyScalar(Math.cos(t)).add(rings[0].d.clone().cross(u(rings[0].d)).multiplyScalar(Math.sin(t)));return q;};
 for(let b=0;b<all.length-1;b++)for(let i=0;i<n;i++){const j=(i+1)%n;p.face([all[b][i],all[b][j],all[b+1][j],all[b+1][i]],...paint(b,nr(i)));}p.face(all.at(-1),...paint(all.length-2,nr(0)));}
function body(p){
 const T=0,P=1,H=2,cf=(b,i)=>[i===4||i===5||i===6||i===7?FOLD:CLOTH,1],tee=i=>i===0||i===11;
 const R=[KR(ring(-.1,.152,.108),P),KR(ring(-.01,.157,.112),P),KR(ring(.045,.15,.106),P,T,.35),KR(ring(.13,.142,.1),T,P,.15),KR(ring(.27,.168,.118,-.004),T),KR(ring(.335,.178,.122,-.008),T),KR(ring(.42,.184,.116,-.014),T),KR(ring(.515,.158,.088,-.022),T),KR(ring(.565,.078,.068,-.028),T)];
 // side corners of the hip ring belong half to the legs
 for(const [I,b] of [[[2,3,4],7],[[8,9,10],9]])for(const i of I)K(R[0][i],P,b,.35);
 for(const [I,b] of [[[2,3,4],3],[[8,9,10],5]])for(const l of [5,6,7])for(const i of I)K(R[l][i],T,b,.3);
 for(let b=0;b<R.length-1;b++)for(let i=0;i<12;i++){if((b===5||b===6)&&[2,3,8,9].includes(i))continue;const j=(i+1)%12;p.face([R[b][i],R[b][j],R[b+1][j],R[b+1][i]],...(b<2?[i>=4&&i<=7?FOLD:CLOTH,2]:tee(i)?[TEE]:cf(b,i)));}
 // neck: starts inside the collar, ends inside the skull, so it can never come away from either
 const N=[R[8],KR(ring(.575,.066,.06,-.026),T,H,.25),KR(ring(.63,.06,.058,-.016),H,T,.3),KR(ring(.7,.056,.056,-.012),H)];p.loft(N,(b,i)=>[i>3&&i<8?SHADE:0x86877a],{bottom:false});
 // arms
 for(const s of [-1,1]){const I=s>0?[2,3,4]:[10,9,8],U=s>0?3:5,F=U+1,h=[R[5][I[0]],R[5][I[1]],R[5][I[2]],R[6][I[2]],R[7][I[2]],R[7][I[1]],R[7][I[0]],R[6][I[0]]],du=dirU(s),df=dirF(s),de=du.clone().add(df).normalize(),S0=SH(s).addScaledVector(V(0,-1,0),.02),E=EL(s),u=(t,r,k)=>({c:S0.clone().lerp(E,t/.28),d:du,r,k}),f=(t,r,k,q)=>({c:E.clone().addScaledVector(df,t),d:df,r,q,k});
  grow(p,h,[u(.045,.07,[U,T,.18]),u(.13,.066,[U]),u(.175,.064,[U]),u(.212,.067,[U]),u(.205,.044,[U]),u(.25,.043,[U,F,.15]),{c:E,d:de,r:.045,k:[U,F,.5]},f(.04,.043,[F,U,.15]),f(.1,.043,[F]),f(.125,.044,[F]),f(.13,.049,[F]),f(.2,.038,[F]),f(.205,.031,[F]),f(.245,.028,[F],.025),f(.28,.046,[F],.024),f(.345,.05,[F],.02)],(b,n)=>{const low=n.y<-.3;return b<3?[low?FOLD:CLOTH,1]:b===3?[FOLD,1]:b===4?[FOLD,1]:b===10||b===11?[low?0x958a6e:WRAP]:[low?SHADE:SKIN];});
  p.rigid(F,q=>{const Q=1.18,g=(x,y,z)=>V(x*Q,-.245+y*Q,z*Q);[[-.033,.032],[-.011,.038],[.011,.036],[.033,.028]].forEach(([x,l])=>{const a=g(x,-.07,.002),b=g(x*1.15,-.084-l,.016),c=g(x*1.2,-.09-l*1.35,.05);q.bar(a,b,.0128,.012,SKIN);q.bar(b.clone().lerp(a,.12),c,.0122,.0088,SHADE);q.bar(c.clone().lerp(b,.15),g(x*1.2,-.09-l*1.3,.07),.0078,.003,0x5a5142);});const t=-s,a=g(t*.026,-.02,.004),b=g(t*.062,-.055,.026),c=g(t*.06,-.084,.05);q.bar(a,b,.016,.0138,SKIN);q.bar(b.clone().lerp(a,.12),c,.0138,.0085,SHADE);});}
 // legs
 const crotch=K(V(0,-.15,0),P);for(const s of [-1,1]){const I=s>0?[0,1,2,3,4,5,6]:[0,11,10,9,8,7,6],A=s>0?7:9,C=A+1,h=[...I.map(i=>R[0][i]),crotch],g=(y,r,k,z=0,q)=>({c:V(s*(.1),y,z),d:down,r,q,k});
  grow(p,h,[g(-.2,.085,[A,P,.12]),g(-.33,.076,[A]),g(-.4,.07,[A,C,.15]),g(-.45,.069,[A,C,.5],.004),g(-.5,.066,[C,A,.15]),g(-.62,.066,[C],-.004),g(-.76,.06,[C],-.004),g(-.8,.066,[C]),g(-.79,.04,[C]),g(-.845,.039,[C],-.004)],(b,n)=>b>7?[b===8?FOLD:SHADE,b===8?2:0]:s>0&&b===3&&n.z>.8?[SHADE]:[b===7||n.z<-.3?FOLD:CLOTH,2]);
  p.rigid(C,q=>{q.loft([oct(-.458,.052,.125,{z:.045,c:.6}),oct(-.44,.052,.125,{z:.045,c:.6})],0x2c2620);q.loft([oct(-.44,.048,.118,{z:.045,c:.6}),oct(-.408,.045,.1,{z:.03,c:.6,tilt:-.14}),oct(-.36,.046,.052,{z:-.006}),oct(-.345,.046,.05,{z:-.006})],SHOE);for(let i=0;i<3;i++)q.box(0,-.392-i*.009,.052+i*.022,.024,.0032,.0045,WRAP);});}
 // belt, then the jacket's skirt over it, then the collar: each one covers a join
 p.loft([KR(ring(-.005,.165,.12),P),KR(ring(.038,.161,.117),P)],0x4a3626);p.rigid(P,q=>{q.box(0,.017,.121,.025,.021,.007,0x9a8450);q.box(0,.017,.128,.014,.01,.002,0x4a3626);});
 const two=(A,B,pt)=>{for(let i=0;i<12;i++){if(i===0||i===11)continue;const j=(i+1)%12,f=[A[i],A[j],B[j],B[i]];p.face(f,...pt(i));p.face(f.slice().reverse(),FOLD,1);}};
 const hem=ring(-.055,.19,.146),over=KR(ring(.045,.178,.133),P,T,.35);hem.forEach((v,i)=>{v.y+=[0,.0,-.02,.008,-.012,.0,-.022,.006,-.016,.004,-.008,0][i];K(v,P,T,.3);});two(hem,over,i=>cf(0,i));two(over,KR(ring(.135,.146,.104),T,P,.15),i=>cf(0,i));
 const col=ring(.625,.098,.09,-.034,-.42);KR(col,T);two(KR(ring(.548,.092,.076,-.026),T),col,()=>[FOLD,1]);
 p.rigid(T,q=>{for(const s of [-1,1]){const a=[V(s*.03,.555,.05),V(s*.082,.53,.066),V(s*.104,.43,.109),V(s*.07,.34,.121)];q.face(s>0?a.reverse():a,FOLD,1);}
  q.box(.012,.2,.106,.036,.046,.006,DRY);for(let i=0;i<3;i++)q.bar(V(-.02,.17+i*.029,.113),V(.044,.178+i*.029,.114),.0062,.0052,TOOTH);});
}
/** A loose piece of a body for when something comes off, back in the space of its first bone. */
export function piece(geo,bones){const w=geo.attributes.skinA,c=geo.attributes,keep=[],U=UNBIND[bones[0]];for(let i=0;i<w.count;i+=3){let ok=true;for(let j=i;j<i+3;j++){const b=w.getZ(j)>.5?w.getY(j):w.getX(j);if(!bones.includes(b))ok=false;}if(ok)keep.push(i,i+1,i+2);}
 const g=new THREE.BufferGeometry();for(const n of ['position','normal','color','cloth','gloss']){const s=c[n].itemSize,a=new Float32Array(keep.length*s);keep.forEach((i,o)=>{for(let q=0;q<s;q++)a[o*s+q]=c[n].array[i*s+q];});g.setAttribute(n,new THREE.BufferAttribute(a,s));}g.applyMatrix4(U);return g;}
/** Parts of the dead. Light enough that one version does for every distance. */
export const parts=()=>({head:mk(head,HEAD,-.2),hair:mk(hair,HEAD,-.2),eyes:mk(p=>{p.box(-.041,.01,.083,.0135,.0105,.005,0xd9cf9a);p.box(.041,.012,.083,.0115,.0095,.005,0xd9cf9a);for(const [x,y] of [[-.038,.008],[.04,.011]])p.box(x,y,.0885,.0036,.0042,.001,0x2a231b);},HEAD,-.2),torso:mk(body)});
