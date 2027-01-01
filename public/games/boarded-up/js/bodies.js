// The dead, built panel by panel. Body, arms and legs are ONE connected skin that bends at the joints:
// neighbouring parts share corners, and each corner follows up to two bones. Every corner is placed by hand, every panel is flat and one solid color,
// and color changes only ever happen along an edge. Y runs up the bone, Z faces front.
import * as THREE from '../vendor/three.min.js';
import {V,oct,half,Panels} from './panels.js';
const SKIN=0x959684,SHADE=0x74766a,SOCKET=0x6a6753,PIT=0x5a5040,MOUTH=0x6e564a,TOOTH=0xd0c49c,DRY=0x4f3a30,CLOTH=0xffffff,FOLD=0xb9b9b9,SHOE=0x3a3029,SOLE=0x1b1714,TEE=0x8c8570,WRAP=0xb5a888;
const mk=(fn,...a)=>{const p=new Panels();p.rig=BIND;fn(p);return p.build(...a);};
const HEAD=1.16;
function head(p,{drop=0,jx=.008,nose=true,sac=false}={}){
 const back=[[.098,-.062],[.054,-.124]];
 p.loft([half(-.046,[[.03,.1],[.056,.088],[.074,.02],[.078,-.05],[.044,-.1]]),half(-.014,[[.022,.106],[.07,.094],[.097,.036],[.094,-.06],[.05,-.118]]),half(-.008,[[.016,.08],[.064,.07],[.097,.034],...back]),half(.03,[[.016,.08],[.064,.07],[.099,.034],...back]),half(.04,[[.02,.118],[.074,.1],[.102,.036],[.1,-.066],[.055,-.127]]),half(.062,[[.024,.113],[.072,.096],[.099,.034],[.099,-.068],[.055,-.13]]),half(.118,[[.028,.084],[.06,.068],[.082,.022],[.08,-.066],[.044,-.112]]),half(.146,[[.018,.04],[.034,.03],[.044,0],[.042,-.045],[.024,-.07]])],
  (b,i)=>[b===2&&(i===0||i===8)?PIT:(b===1||b===3)&&(i===0||i===8)?SOCKET:b===2&&i===9?SHADE:b===4?0xa1a290:SKIN]);
 if(nose)p.loft([[V(.019,-.03,.1),V(.012,-.026,.08),V(-.012,-.026,.08),V(-.019,-.03,.1)],[V(.016,-.022,.132),V(.017,-.01,.085),V(-.017,-.01,.085),V(-.016,-.022,.132)],[V(.01,.044,.118),V(.012,.044,.085),V(-.012,.044,.085),V(-.01,.044,.118)]].map(r=>[r[0],r[1],r[2],r[3]]),SHADE);
 p.loft([half(-.1-drop,[[.03,.074],[.05,.056],[.0625,.02],[.064,-.05]]),half(-.04,[[.034,.086],[.056,.074],[.071,.02],[.074,-.05]])],(b,i)=>[i===7?MOUTH:SHADE]);// the open mouth
 const J=(y,h)=>half(y-drop,h,-.12-drop).map(v=>(v.x+=jx,v));p.loft([J(-.124,[[.02,.09],[.036,.078],[.046,.0],[.034,-.03]]),J(-.108,[[.026,.104],[.046,.09],[.062,-.004],[.05,-.04]]),J(-.08,[[.03,.101],[.053,.086],[.07,.0],[.06,-.05]])],(b,i)=>[b===0?SHADE:SKIN]);
 for(const [x,h] of [[-.027,.011],[-.009,.008],[.01,.012],[.028,.007]])p.box(x,-.046-h,.091,.0072,h,.005,TOOTH);for(const [x,h] of [[-.016,.008],[.004,.011],[.033,.009]])p.box(x+jx-.008,-.09-drop+h,.092,.0072,h,.005,TOOTH);
 if(!nose)for(const s of [-1,1])p.face(s>0?[V(.002,-.016,.1065),V(.014,-.016,.1065),V(.004,.022,.104)]:[V(-.014,-.016,.1065),V(-.002,-.016,.1065),V(-.004,.022,.104)],PIT);
 if(sac)p.loft([half(-.235,[[.03,.02],[.05,.01],[.06,-.03]]),half(-.2,[[.045,.085],[.085,.06],[.09,-.02]]),half(-.15,[[.045,.115],[.088,.08],[.09,-.02]]),half(-.105,[[.032,.1],[.058,.07],[.066,-.02]])],(b,i)=>[i%2?0x8d8c50:0x9d9c5e,0,.5]);
 for(const s of [-1,1]){const q=[V(s*.096,-.014,-.006),V(s*.096,-.02,-.03),V(s*.096,.034,-.034),V(s*.096,.03,-.004)],o=[V(s*.112,-.008,-.014),V(s*.114,-.012,-.032),V(s*.122,s>0?.036:.016,-.04),V(s*.118,s>0?.032:.012,-.014)];for(let i=0;i<4;i++){const j=(i+1)%4,f=[q[i],q[j],o[j],o[i]];p.face(s>0?f:f.reverse(),SKIN);}p.face(s>0?o:o.reverse(),SHADE);}
}
export function hair(p){// what is left of it: swept back, high at the front, ragged down the neck
 const K=1.09,r=(y,h,t)=>half(y,h.map(([a,b])=>[a*K,b*K]),t);
 p.loft([r(.066,[[.028,.085],[.07,.062],[.1,.012],[.101,-.066],[.056,-.131]],.62),r(.112,[[.026,.07],[.062,.056],[.092,.01],[.093,-.07],[.05,-.126]],.3),r(.15,[[.022,.05],[.046,.04],[.064,.0],[.064,-.06],[.036,-.096]],0),r(.168,[[.014,.02],[.026,.014],[.036,-.01],[.036,-.045],[.02,-.066]],0)],(b,i)=>[i%2?FOLD:CLOTH,1]);
 // a lock is a flat-sided wedge lying against the head
 const lock=(x,y,z,w,tx,ty,tz)=>{const a=V(x-w,y,z),b=V(x+w,y,z),c=V(x,y+.022,z-.03),t=V(tx,ty,tz),m=a.clone().add(b).add(c).add(t).multiplyScalar(.25);for(const q of [[a,b,t],[b,c,t],[c,a,t],[a,b,c]]){const n=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));p.face(n.dot(q[0].clone().sub(m))<0?q.slice().reverse():q,q[0]===b?FOLD:CLOTH,1);}};
 lock(-.05,.115,.072,.026,-.078,.05,.112);lock(-.012,.122,.084,.024,-.03,.078,.122);lock(.04,.12,.078,.022,.05,.094,.11);lock(-.084,.1,.03,.022,-.1,.03,.064);lock(.078,.11,.046,.024,.09,.05,.084);lock(.014,.126,.082,.018,.008,.096,.12);lock(-.1,.07,-.03,.014,-.108,-.0,-.02);
 for(const [x,t] of [[-.072,-.03],[-.03,-.07],[.016,-.035],[.056,-.085]])lock(x,.0,-.124,.027,x*1.12,t-.02,-.142);
 for(const s of [-1,1])lock(s*.1,.05,-.03,.012,s*.108,s>0?-.005:-.035,-.045);
}
export function longHair(p){hair(p);
 // heavy flat hanks hanging past the jaw and down the back
 for(const [x,z,w,l,t] of [[-.108,-.0,.014,.17,.01],[-.108,-.062,.014,.22,-.01],[.108,-.005,.014,.2,.012],[.108,-.067,.014,.16,-.012],[-.06,-.135,.036,.25,-.02],[.0,-.146,.036,.21,-.02],[.06,-.135,.036,.27,-.02]]){const sd=Math.abs(x)>.1,a=V(x,.085,z*.96),b=V(x*1.04,-.02,z*1.04),c=V(x*.98,.06-l,z+t);p.bar(a,b,w*.62,w*.72,[CLOTH,1],sd?2.5:.34);p.bar(b.clone().lerp(a,.06),c,w*.7,w*.16,[FOLD,1],sd?2.5:.34);}
}
export function cap(p){
 const K=1.1,r=(y,h,t)=>half(y,h.map(([a,b])=>[a*K,b*K]),t);
 p.loft([r(.058,[[.028,.098],[.07,.08],[.1,.02],[.101,-.066],[.056,-.131]],.16),r(.082,[[.028,.097],[.069,.079],[.098,.02],[.099,-.066],[.055,-.128]],.16),r(.14,[[.024,.07],[.054,.056],[.074,.008],[.074,-.06],[.04,-.1]],.05),r(.168,[[.014,.02],[.026,.014],[.036,-.01],[.036,-.045],[.02,-.066]],0)],(b,i)=>[b===0?0x8e887a:b===1&&(i===9||i===0||i===8)?CLOTH:i%2?FOLD:CLOTH,1]);
 const A=[V(-.085,.082,.078),V(.085,.082,.078),V(.07,.06,.19),V(-.05,.052,.196)],U=A.map(v=>V(v.x,v.y-.011,v.z));p.face([A[3],A[2],A[1],A[0]],CLOTH,1);p.face(U,0x8e887a,1);for(let i=0;i<4;i++){const j=(i+1)%4;p.face([U[j],U[i],A[i],A[j]],FOLD,1);}
}
/** The old mascot's head: a bear, felt gone bald, one eye gone. */
function mask(p){
 const F=0x6e4c34,D=0x533826,M=0xa08a66,side=[[.215,-.1],[.11,-.215]];
 p.loft([half(-.2,[[.06,.11],[.11,.08],[.14,0],[.13,-.08],[.07,-.13]]),half(-.13,[[.07,.185],[.155,.14],[.2,.02],[.19,-.11],[.1,-.2]]),half(.03,[[.06,.2],[.15,.165],[.225,.03],...side]),half(.04,[[.045,.165],[.135,.135],[.225,.03],...side]),half(.115,[[.045,.165],[.135,.13],[.222,.025],...side]),half(.13,[[.05,.21],[.15,.165],[.222,.025],...side]),half(.205,[[.06,.15],[.125,.11],[.17,.01],[.16,-.1],[.08,-.17]]),half(.25,[[.03,.06],[.065,.045],[.085,-.01],[.08,-.07],[.04,-.1]])],(b,i)=>[b===3&&(i===0||i===8)?0x3d2c20:(b===2||b===4)&&(i===0||i===8)?D:F]);
 const mz=(y,w,d,z)=>oct(y,w,d,{z,c:.6});p.loft([mz(-.135,.07,.06,.2),mz(-.11,.105,.085,.205),mz(-.03,.1,.08,.205),mz(.02,.055,.05,.19)],M);p.loft([oct(-.01,.034,.022,{z:.28}),oct(.026,.045,.026,{z:.272}),oct(.04,.03,.014,{z:.262})],0x2c241e,{});
 p.box(0,-.088,.288,.078,.016,.006,0x54332a);for(let i=-3;i<4;i++)p.bar(V(i*.021,-.072,.296),V(i*.021,-.1-(i%2?.008:0),.296),.0075,.002,0xc8bb92);
 p.box(-.092,.078,.152,.03,.03,.012,0xb9ac86);p.box(-.092,.078,.166,.011,.012,.003,0x2c241e);p.bar(V(.07,.1,.15),V(.1,.055,.16),.006,.006,0xb9ac86);p.bar(V(.1,.1,.15),V(.072,.055,.16),.006,.006,0xb9ac86);
 const ear=(x,y,r,t)=>{const c=(z,k)=>Array.from({length:8},(_,i)=>{const a=-i*Math.PI/4;return V(x+Math.sin(a)*r*k,y+Math.cos(a)*r*k*t,z);});const q=(R,S,pt)=>{for(let i=0;i<8;i++){const j=(i+1)%8;p.face([R[j],R[i],S[i],S[j]],pt);}},A=c(.025,1),Bk=c(-.045,.9),I=c(.025,.62),G=c(.0,.55);for(let i=0;i<8;i++){const j=(i+1)%8;p.face([Bk[j],Bk[i],A[i],A[j]],i%3?F:D);p.face([A[j],A[i],I[i],I[j]],F);p.face([I[j],I[i],G[i],G[j]],D);}p.face(G.slice().reverse(),M);p.face(Bk,D);};
 ear(-.165,.215,.08,1);ear(.18,.18,.072,.8);
}
/** Road-sign front, corrugated back, hubcap shoulders, and the straps that hold them on. */
function plate(p){
 const q=(r,z,t=0)=>Array.from({length:8},(_,i)=>{const a=(i+.5)*Math.PI/4;return V(Math.sin(a)*r,.275+Math.cos(a)*r,z+(Math.cos(a)*r)*t);}),t=-.06,A=q(.2,.17,t),Bk=q(.2,.155,t),I=q(.178,.1705,t),J=q(.166,.1712,t);
 for(let i=0;i<8;i++){const j=(i+1)%8;p.face([A[i],A[j],Bk[j],Bk[i]],0x5c5a52,0,.4);p.face([I[j],I[i],A[i],A[j]],0x86402f,0,.3);p.face([J[j],J[i],I[i],I[j]],0xb3a88e,0,.3);}p.face(J.slice().reverse(),0x86402f,0,.3);p.face(Bk,0x5c5a52);
 p.box(0,.28,.174,.09,.018,.002,0xb3a88e);p.bar(V(-.1,.2,.176),V(.02,.33,.176),.006,.003,0x5c4636,.4);for(const [x,y] of [[0,.43],[0,.12]])p.box(x,y,.177-(y-.275)*.06,.01,.01,.005,0x8a867a,1);
 for(let i=0;i<6;i++)p.loft([[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(-.15+i*.06+a*(i%2?.018:.03),.06,-.165+b*(i%2?.006:.012))).length?[[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(-.15+i*.06+a*.03,.05,-.165-(i%2)*.014+b*.01)),[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(-.15+i*.06+a*.03,.47,-.15-(i%2)*.014+b*.01))]:[],[i===4?0x6e4634:i%2?0x6a675e:0x5a574f,0,.3]);
 for(const s of [-1,1]){for(const [a,b] of [[V(s*.1,.4,.163),V(s*.115,.53,.07)],[V(s*.115,.525,.08),V(s*.115,.55,-.05)],[V(s*.115,.55,-.04),V(s*.11,.44,-.158)]])p.bar(a,b,.016,.016,0x4a3626,.4);
  const d=V(s*.62,.78,.06).normalize(),u=V(0,0,1).addScaledVector(d,-d.z).normalize(),w=d.clone().cross(u),c=V(s*.205,.5,-.005),rg=(h,r)=>Array.from({length:8},(_,i)=>c.clone().addScaledVector(d,h).addScaledVector(u,Math.cos(i*Math.PI/4)*r).addScaledVector(w,Math.sin(i*Math.PI/4)*r));p.loft([rg(-.01,.105),rg(.014,.108),rg(.04,.075),rg(.052,.045),rg(.062,.028)],(b,i)=>[b===1?(i%2?0x8a867a:0x747167):b===3?0x5c4636:0x807c70,0,.5]);}
}
/** A welding bucket. The slit is a real gap, so the eyes behind it show through. */
function helm(p){
 const h=(y,k,f=0)=>half(y,[[.05,.128+f],[.088,.1+f*.5],[.124,.02],[.12,-.085],[.06,-.15]].map(([a,b])=>[a*k*1.13,b*k*1.11])),R=[h(-.14,.94,.018),h(-.06,1.02,.02),h(-.016,1.03,.012),h(.034,1.03,.01),h(.1,1),h(.155,.82),h(.185,.45)],c=(b,i)=>[i===2||i===6?0x504e48:b===0?0x6a4636:b===5?0x6a675c:0x5d5b53,0,.45];
 for(let b=0;b<6;b++)for(let i=0;i<10;i++){if(b===2&&(i===9||i===0||i===8))continue;const j=(i+1)%10,f=[R[b][i],R[b][j],R[b+1][j],R[b+1][i]];p.face(f,...c(b,i));if(b>0&&b<4)p.face(f.map(v=>V(v.x*.96,v.y,v.z*.96)).reverse(),0x47443e);}p.face(R[6],0x6a675c,0,.45);
 for(const y of [-.022,.04])p.bar(V(-.1,y,.134),V(.1,y,.134),.008,.008,0x7a766a,.8);for(const s of [-1,1])p.bar(V(s*.14,.01,.0),V(s*.156,.01,.0),.02,.014,0x7a766a);p.loft([oct(-.12,.03,.012,{z:.152}),oct(-.075,.034,.014,{z:.16})],0x47443e);
}
/** A cell door torn off its hinges: riveted sheet, a barred slit and a painted number. */
function door(p){const E=0x6b6f6c,F=0x59605f,R=0x7a4a30,W=.43,H=.66;p.box(0,0,0,W,H,.018,(b,i)=>[F,0,.35]);
 for(const s of [-1,1])p.box(s*(W-.03),0,.022,.036,H+.012,.014,E,1);for(const y of [-H+.03,.0,H-.03])p.box(0,y,.023,W-.05,.034,.012,E,1);
 p.box(0,.36,.021,.19,.075,.006,0x211d19);for(let i=-2;i<=2;i++)p.bar(V(i*.07,.275,.032),V(i*.07,.445,.032),.011,.011,0x8a867a);for(const y of [.27,.45])p.box(0,y,.03,.21,.016,.014,E);
 for(const s of [-1,1])for(const y of [-.56,-.3,.16,.56])p.box(s*(W-.03),y,.04,.013,.013,.006,0x9a968a);
 p.loft([[[-.3,-.48],[-.3,-.08],[.1,-.08],[-.06,-.3]].map(([x,y])=>V(x,y,.0195)).reverse(),[[-.3,-.48],[-.3,-.08],[.1,-.08],[-.06,-.3]].map(([x,y])=>V(x,y,.0235)).reverse()],R);
 {const N=0xb9ac86,x=.17;p.box(x+.05,-.33,.022,.014,.12,.004,N);p.box(x,-.224,.022,.064,.014,.004,N);p.box(x-.05,-.275,.022,.014,.065,.004,N);p.box(x-.007,-.326,.022,.043,.014,.004,N);p.box(x-.007,-.436,.022,.043,.014,.004,N);}
 for(const y of [-.42,.42])p.box(-W-.02,y,0,.035,.07,.026,0x4c4a44);p.box(W-.11,.04,.04,.045,.017,.02,0x8a867a);p.box(0,-.02,-.035,.2,.02,.02,0x4a3a28);p.box(0,.16,-.035,.2,.02,.02,0x4a3a28);}
// ---------- the body ----------
/** Bone order. Each bone's own space has its joint at 0 and +Y running back up the bone. */
export const BONES={torso:0,pelvis:1,head:2,uarmL:3,farmL:4,uarmR:5,farmR:6,thighL:7,shinL:8,thighR:9,shinR:10};
export const dirU=s=>V(s*.2,-.8,.56).normalize(),dirF=s=>V(s*-.04,-.3,.95).normalize();
const up=V(0,1,0),fw=V(0,0,1);
export const frame=(at,dir,hint,k=1)=>{const y=dir.clone().negate(),x=y.clone().cross(hint).normalize(),z=x.clone().cross(y).normalize();return new THREE.Matrix4().makeBasis(x.multiplyScalar(k),y.multiplyScalar(k),z.multiplyScalar(k)).setPosition(at);};
export const SH=s=>V(s*.2,.5,0),EL=s=>SH(s).addScaledVector(dirU(s),.28),down=V(0,-1,0),armHint=fw.clone().add(up);
/** The pose the body is modelled in: arms already half raised, so reaching barely bends the skin. */
export const BIND=[frame(V(0,0,0),down,fw),frame(V(0,0,0),down,fw),frame(V(0,.71,0),down,fw,1.12)];
// facing +Z, the left side is +X
for(const s of [1,-1])BIND.push(frame(SH(s),dirU(s),armHint),frame(EL(s),dirF(s),armHint));
for(const s of [1,-1])BIND.push(frame(V(s*.1,0,0),down,fw),frame(V(s*.1,-.45,0),down,fw));
export const UNBIND=BIND.map(m=>m.clone().invert());
export const K=(v,a,b=a,w=0)=>(v.k=[a,b,w],v),KR=(R,a,b,w)=>(R.forEach(v=>K(v,a,b,w)),R);
/** A twelve-point body ring: front center, round the right side, back center, round the left. */
export const ring=(y,w,d,z=0,tilt=0)=>{const h=[[0,d],[w*.44,d],[w*.88,d*.58],[w,0],[w*.88,-d*.58],[w*.44,-d],[0,-d]];return [...h,...h.slice(1,6).reverse().map(([a,b])=>[-a,b])].map(([a,b])=>V(a,y+b*tilt,b+z));};
/** Grows a limb out of an opening in the skin. Every ring is joined to the one before, starting with the opening's own corners. */
export function grow(p,hole,rings,paint){const n=hole.length,u=d=>V(1,0,0).addScaledVector(d,-d.x).normalize(),at=(R,t)=>{const a=u(R.d),b=R.d.clone().cross(a);return R.c.clone().addScaledVector(a,Math.cos(t)*R.r).addScaledVector(b,Math.sin(t)*(R.q||R.r));};
 const A=rings[0],a=u(A.d),b=A.d.clone().cross(a),mid=hole.reduce((s,v)=>s.add(v),V(0,0,0)).divideScalar(n),ang=v=>{const q=v.clone().sub(mid);return Math.atan2(q.dot(b),q.dot(a));};
 let turn=0;for(let i=0;i<n;i++){let e=ang(hole[(i+1)%n])-ang(hole[i]);e-=Math.round(e/6.28319)*6.28319;turn+=e;}if(turn<0)hole=hole.slice().reverse();
 let sx=0,sy=0;for(let i=0;i<n;i++){const t=ang(hole[i])-i*6.28319/n;sx+=Math.cos(t);sy+=Math.sin(t);}const t0=Math.atan2(sy,sx);
 const all=[hole,...rings.map(R=>Array.from({length:n},(_,i)=>K(at(R,t0+i*6.28319/n),...R.k)))];const nr=i=>{const t=t0+(i+.5)*6.28319/n,q=u(rings[0].d).multiplyScalar(Math.cos(t)).add(rings[0].d.clone().cross(u(rings[0].d)).multiplyScalar(Math.sin(t)));return q;};
 for(let b=0;b<all.length-1;b++)for(let i=0;i<n;i++){const j=(i+1)%n;p.face([all[b][i],all[b][j],all[b+1][j],all[b+1][i]],...paint(b,nr(i)));}p.face(all.at(-1),...paint(all.length-2,nr(0)));}
const STYLES={
 jacket:{},
 hoodie:{rings:[[-.1,.152,.108,0],[-.01,.157,.112,0],[.045,.155,.112,0],[.13,.152,.11,0],[.27,.172,.122,-.004],[.335,.18,.126,-.008],[.42,.186,.12,-.014],[.515,.16,.092,-.022],[.565,.082,.072,-.028]],sleeve:'long'},
 belly:{rings:[[-.1,.172,.132,.012],[-.01,.215,.19,.045],[.045,.24,.222,.064],[.13,.252,.236,.07],[.27,.226,.2,.05],[.335,.206,.16,.02],[.42,.196,.13,-.008],[.515,.162,.096,-.022],[.565,.085,.072,-.028]],arm:1.12,leg:1.12},
 bulk:{rings:[[-.1,.165,.125,0],[-.01,.172,.132,0],[.045,.174,.13,0],[.13,.184,.134,0],[.27,.228,.152,-.01],[.335,.248,.162,-.022],[.42,.254,.158,-.038],[.515,.205,.128,-.048],[.565,.105,.09,-.036]],sleeve:'bare',arm:1.55,leg:1.22,hand:1.5,neck:1.35},
 fur:{rings:[[-.1,.185,.15,0],[-.01,.212,.18,.018],[.045,.22,.19,.026],[.13,.222,.19,.022],[.27,.216,.168,.0],[.335,.222,.158,-.01],[.42,.222,.146,-.016],[.53,.212,.125,-.022],[.6,.125,.1,-.028]],sleeve:'fur',arm:1.5,leg:1.4,hand:1.45,neck:1.3}};
function body(p,style='jacket'){const o=STYLES[style],am=o.arm||1,lm=o.leg||1,nm=o.neck||1,jk=style==='jacket',fur=style==='fur',HURT=0x93925f;
 const T=0,P=1,H=2,cf=(b,i)=>[i===4||i===5||i===6||i===7?FOLD:CLOTH,1],tee=i=>i===0||i===11;
 const KS=[[P],[P],[P,T,.35],[T,P,.15],[T],[T],[T],[T],[T]],R=(o.rings||[[-.1,.152,.108,0],[-.01,.157,.112,0],[.045,.15,.106,0],[.13,.142,.1,0],[.27,.168,.118,-.004],[.335,.178,.122,-.008],[.42,.184,.116,-.014],[.515,.158,.088,-.022],[.565,.078,.068,-.028]]).map(([y,w,d,z],i)=>KR(ring(y,w,d,z),...KS[i]));
 const skinOf=(b,i)=>{const fr=i===0||i===11,wide=fr||i===1||i===10,bk=i>=4&&i<=7;
  if(style==='hoodie')return b<2?[bk?FOLD:CLOTH,2]:[b===2?0x9a9a9a:bk||b===4&&(fr)?FOLD:CLOTH,1];
  if(style==='belly')return b<1?[bk?FOLD:CLOTH,2]:b<4?[b===3&&!wide?CLOTH:b===1?0x84834f:HURT,b===3&&!wide?1:0,.25]:[bk?FOLD:CLOTH,1];
  if(style==='bulk')return b<2||b<5&&(wide||b<3)?[bk?FOLD:CLOTH,2]:[bk?SHADE:b===4?0x8a8b7a:SKIN];
  if(fur)return wide&&b>0&&b<6?[b%2?0x9c8660:0x917b57]:[bk?0xcfcfcf:CLOTH,1];
  return b<2?[bk?FOLD:CLOTH,2]:tee(i)?[TEE]:cf(b,i);};
 // side corners of the hip ring belong half to the legs
 for(const [I,b] of [[[2,3,4],7],[[8,9,10],9]])for(const i of I)K(R[0][i],P,b,.35);
 for(const [I,b] of [[[2,3,4],3],[[8,9,10],5]])for(const l of [5,6,7])for(const i of I)K(R[l][i],T,b,.3);
 for(let b=0;b<R.length-1;b++)for(let i=0;i<12;i++){if((b===5||b===6)&&[2,3,8,9].includes(i))continue;const j=(i+1)%12;p.face([R[b][i],R[b][j],R[b+1][j],R[b+1][i]],...skinOf(b,i));}
 // neck: starts inside the collar, ends inside the skull, so it can never come away from either
 const N=[R[8],KR(ring(.575,.066*nm,.06*nm,-.026),T,H,.25),KR(ring(.63,.06*nm,.058*nm,-.016),H,T,.3),KR(ring(.7,.056,.056,-.012),H)];p.loft(N,(b,i)=>[i>3&&i<8?SHADE:0x86877a],{bottom:false});
 // arms
 for(const s of [-1,1]){const I=s>0?[2,3,4]:[10,9,8],U=s>0?3:5,F=U+1,h=[R[5][I[0]],R[5][I[1]],R[5][I[2]],R[6][I[2]],R[7][I[2]],R[7][I[1]],R[7][I[0]],R[6][I[0]]],du=dirU(s),df=dirF(s),de=du.clone().add(df).normalize(),S0=SH(s).addScaledVector(V(0,-1,0),.02),E=EL(s),u=(t,r,k)=>({c:S0.clone().lerp(E,t/.28),d:du,r,k}),f=(t,r,k,q)=>({c:E.clone().addScaledVector(df,t),d:df,r,q,k});
  const X=am,elbow=r=>({c:E,d:de,r:r*X,k:[U,F,.5]}),low=n=>n.y<-.3,hand=[f(.245,.028*Math.sqrt(X),[F],.025*X),f(.28,.046*(o.hand||1),[F],.024*X),f(.345,.05*(o.hand||1),[F],.02*X)];
  if(o.sleeve)S0.y-=.055*(X-1);
  if(!o.sleeve)grow(p,h,[u(.045,.07*X,[U,T,.18]),u(.13,.066*X,[U]),u(.175,.064*X,[U]),u(.212,.067*X,[U]),u(.205,.044*X,[U]),u(.25,.043*X,[U,F,.15]),elbow(.045),f(.04,.043*X,[F,U,.15]),f(.1,.043*X,[F]),f(.125,.044*X,[F]),f(.13,.049*X,[F]),f(.2,.038*X,[F]),f(.205,.031*X,[F]),...hand],(b,n)=>b<3?[low(n)?FOLD:CLOTH,1]:b<5?[FOLD,1]:(b===10||b===11)&&jk?[low(n)?0x958a6e:WRAP]:[low(n)?SHADE:SKIN]);
  else if(o.sleeve==='long')grow(p,h,[u(.045,.071,[U,T,.18]),u(.13,.065,[U]),u(.22,.058,[U,F,.12]),elbow(.06),f(.05,.056,[F,U,.15]),f(.13,.05,[F]),f(.19,.045,[F]),f(.195,.049,[F]),f(.225,.047,[F]),f(.22,.03,[F]),...hand],(b,n)=>b<7?[low(n)?FOLD:CLOTH,1]:b<10?[0x8e8e8e,1]:[low(n)?SHADE:SKIN]);
  else grow(p,h,[u(.045,.066*X,[U,T,.18]),u(.13,.06*X,[U]),u(.22,.048*X,[U,F,.12]),elbow(.048),f(.05,.05*X,[F,U,.15]),f(.12,.047*X,[F]),f(.2,.036*X,[F]),...hand],(b,n)=>fur?[b===4?0x8e8e8e:low(n)?FOLD:CLOTH,1]:[low(n)||b===3?SHADE:SKIN]);
  p.rigid(F,q=>{const Q=1.18*(o.hand||1),SKIN=fur?0x6e4c34:0x959684,SHADE=fur?0x553a28:0x74766a,Y0=-.245-.02*((o.hand||1)-1),g=(x,y,z)=>V(x*Q,Y0+y*1.18*(1+((o.hand||1)-1)*.55)+.0,z*Q);[[-.033,.032],[-.011,.038],[.011,.036],[.033,.028]].forEach(([x,l])=>{const a=g(x,-.07,.002),b=g(x*1.15,-.084-l,.016),c=g(x*1.2,-.09-l*1.35,.05);q.bar(a,b,.0128*Q/1.18,.012*Q/1.18,SKIN);q.bar(b.clone().lerp(a,.12),c,.0122*Q/1.18,.0088*Q/1.18,SHADE);q.bar(c.clone().lerp(b,.15),g(x*1.2,-.09-l*1.3,.07),.0078*Q/1.18,.003*Q/1.18,fur?0xb8ac88:0x5a5142);});const t=-s,a=g(t*.026,-.02,.004),b=g(t*.062,-.055,.026),c=g(t*.06,-.084,.05);q.bar(a,b,.016*Q/1.18,.0138*Q/1.18,SKIN);q.bar(b.clone().lerp(a,.12),c,.0138*Q/1.18,.0085*Q/1.18,SHADE);});}
 // legs
 const crotch=K(V(0,-.15,0),P);for(const s of [-1,1]){const I=s>0?[0,1,2,3,4,5,6]:[0,11,10,9,8,7,6],A=s>0?7:9,C=A+1,h=[...I.map(i=>R[0][i]),crotch],g=(y,r,k,z=0,q)=>({c:V(s*(.1+(lm-1)*.03),y,z),d:down,r:r*(y>-.78?lm:Math.sqrt(lm)),q,k});
  grow(p,h,[g(-.2,.085,[A,P,.12]),g(-.33,.076,[A]),g(-.4,.07,[A,C,.15]),g(-.45,.069,[A,C,.5],.004),g(-.5,.066,[C,A,.15]),g(-.62,.066,[C],-.004),g(-.76,.06,[C],-.004),g(-.8,.066,[C]),g(-.79,.04,[C]),g(-.845,.039,[C],-.004)],(b,n)=>fur?[b===4?0x8e8e8e:n.z<-.3?FOLD:CLOTH,2]:b>7?[b===8?FOLD:SHADE,b===8?2:0]:s>0&&jk&&b===3&&n.z>.8?[SHADE]:[b===7||n.z<-.3?FOLD:CLOTH,2]);
  p.rigid(C,q=>{if(fur){q.loft([oct(-.458,.082,.135,{z:.05,c:.6}),oct(-.42,.088,.14,{z:.05,c:.6}),oct(-.375,.07,.1,{z:.02,c:.6}),oct(-.33,.06,.062,{z:-.004,c:.6})],(b,i)=>[b?0x6e4c34:0x553a28]);return;}q.loft([oct(-.458,.052,.125,{z:.045,c:.6}),oct(-.44,.052,.125,{z:.045,c:.6})],0x2c2620);q.loft([oct(-.44,.048,.118,{z:.045,c:.6}),oct(-.408,.045,.1,{z:.03,c:.6,tilt:-.14}),oct(-.36,.046,.052,{z:-.006}),oct(-.345,.046,.05,{z:-.006})],SHOE);for(let i=0;i<3;i++)q.box(0,-.392-i*.009,.052+i*.022,.024,.0032,.0045,WRAP);});}
 // belt, then the jacket's skirt over it, then the collar: each one covers a join
 if(!fur){const g=style==='belly'?[.185,.15,.02]:style==='bulk'?[.18,.14,0]:[.165,.12,0],y0=style==='belly'?-.07:0;
 p.loft([KR(ring(y0-.005,g[0],g[1],g[2]),P),KR(ring(y0+.038,g[0]*(y0?1.1:.98),g[1]*(y0?1.14:.98),g[2]+(y0?.012:0)),P)],0x4a3626);p.rigid(P,q=>{const z=g[1]+g[2]+(y0?.012:.001);q.box(0,y0+.017,z,.025,.021,.007,0x9a8450);q.box(0,y0+.017,z+.007,.014,.01,.002,0x4a3626);});}
 if(fur){p.rigid(T,q=>{q.box(-.1,.2,.172,.04,.045,.006,0x7d6a4a);for(let i=0;i<4;i++)q.bar(V(-.145,.165+i*.024,.176),V(-.128,.172+i*.024,.18),.004,.004,0x3d2c20);for(const [x,y] of [[.0,.36],[.0,.24],[.0,.12]])q.box(x,y,.168+(y<.3?.03:0)-(y<.2?-.012:0),.014,.014,.007,0x3d2c20);});}
 if(style==='bulk')p.rigid(T,q=>{for(const s of [-1,1]){q.bar(V(s*.1,.29,.145),V(s*.1,.5,.115),.022,.022,[CLOTH,2],.35);q.bar(V(s*.1,.49,.12),V(s*.1,.565,-.03),.022,.022,[CLOTH,2],.35);q.bar(V(s*.1,.565,-.02),V(s*.1,.49,-.18),.022,.022,[FOLD,2],.35);q.bar(V(s*.1,.5,-.176),V(s*.095,.4,-.206),.022,.022,[FOLD,2],.35);q.bar(V(s*.095,.41,-.206),V(s*.085,.2,-.16),.022,.022,[FOLD,2],.35);q.box(s*.1,.3,.15,.016,.016,.006,0x9a8450);}q.box(.0,.2,.15,.055,.04,.006,[0xd8d8d8,2]);});
 const two=(A,B,pt)=>{for(let i=0;i<12;i++){if((i===0||i===11)&&style!=='hoodie')continue;const j=(i+1)%12,f=[A[i],A[j],B[j],B[i]];p.face(f,...pt(i));p.face(f.slice().reverse(),FOLD,1);}};
 if(jk){
 const hem=ring(-.055,.19,.146),over=KR(ring(.045,.178,.133),P,T,.35);hem.forEach((v,i)=>{v.y+=[0,.0,-.02,.008,-.012,.0,-.022,.006,-.016,.004,-.008,0][i];K(v,P,T,.3);});two(hem,over,i=>cf(0,i));two(over,KR(ring(.135,.146,.104),T,P,.15),i=>cf(0,i));
 }
 if(jk||style==='belly'){
 const col=ring(.625,.098,.09,-.034,-.42);KR(col,T);two(KR(ring(.548,.092,.076,-.026),T),col,()=>[FOLD,1]);
 }
 if(jk)p.rigid(T,q=>{for(const s of [-1,1]){const a=[V(s*.03,.555,.05),V(s*.082,.53,.066),V(s*.104,.43,.109),V(s*.07,.34,.121)];q.face(s>0?a.reverse():a,FOLD,1);}
  q.box(.012,.2,.106,.036,.046,.006,DRY);for(let i=0;i<3;i++)q.bar(V(-.02,.17+i*.029,.113),V(.044,.178+i*.029,.114),.0062,.0052,TOOTH);});
 if(style==='hoodie'){// hood bunched behind the neck, pocket, and a ribbed hem over the belt
  const a=ring(.545,.105,.09,-.028),b=ring(.6,.125,.115,-.05,-.3),c=ring(.64,.098,.088,-.045,-.35);for(const r of [a,b,c])KR(r,T);p.loft([a,b,c],(k,i)=>[k?FOLD:CLOTH,1],{top:false,bottom:false});for(let i=0;i<12;i++){const j=(i+1)%12;p.face([c[i],c[j],R[8][j],R[8][i]].map(v=>K(V(v.x,v.y,v.z),T)),0x7e7e7e,1);}
  two(KR(ring(-.035,.172,.127),P,T,.25),KR(ring(.02,.178,.133),P,T,.3),()=>[0x9a9a9a,1]);two(KR(ring(.02,.178,.133),P,T,.3),KR(ring(.13,.153,.111),T,P,.15),i=>cf(0,i));
  p.rigid(T,q=>{q.loft([[[.1,.118],[.1,.126],[-.1,.126],[-.1,.118]],[[.07,.118],[.07,.126],[-.07,.126],[-.07,.118]]].map((r,k)=>r.map(([x,z])=>V(x,.1+k*.1,z+.0)).reverse()),[0xa8a8a8,1]);for(const s of [-1,1])q.bar(V(s*.035,.55,.07),V(s*.042,.4,.118),.005,.005,0xb5a888);});}
 if(style==='belly')p.rigid(T,q=>{for(const [x,y,z,r] of [[.11,.19,.222,.03],[-.1,.17,.24,.036],[.03,.235,.226,.022],[-.16,.25,.16,.026]])q.loft([oct(y-r,r*.5,r*.4,{x,z}),oct(y,r,r*.8,{x,z}),oct(y+r,r*.5,r*.4,{x,z})],(b,i)=>[b?0xa9a765:0x8a884e,0,.5]);});
}
/** A loose piece of a body for when something comes off, back in the space of its first bone. */
export function piece(geo,bones){const w=geo.attributes.skinA,c=geo.attributes,keep=[],U=UNBIND[bones[0]];for(let i=0;i<w.count;i+=3){let ok=true;for(let j=i;j<i+3;j++){const b=w.getZ(j)>.5?w.getY(j):w.getX(j);if(!bones.includes(b))ok=false;}if(ok)keep.push(i,i+1,i+2);}
 const g=new THREE.BufferGeometry();for(const n of ['position','normal','color','cloth','gloss']){const s=c[n].itemSize,a=new Float32Array(keep.length*s);keep.forEach((i,o)=>{for(let q=0;q<s;q++)a[o*s+q]=c[n].array[i*s+q];});g.setAttribute(n,new THREE.BufferAttribute(a,s));}g.applyMatrix4(U);return g;}
/** Parts of the dead. Light enough that one version does for every distance. */
export const parts=()=>({door:mk(door),head:mk(head,HEAD,-.2),hair:mk(hair,HEAD,-.2),eyes:mk(p=>{p.box(-.041,.01,.083,.0135,.0105,.005,0xd9cf9a);p.box(.041,.012,.083,.0115,.0095,.005,0xd9cf9a);for(const [x,y] of [[-.038,.008],[.04,.011]])p.box(x,y,.0885,.0036,.0042,.001,0x2a231b);},HEAD,-.2),torso:mk(body),torso2:mk(p=>body(p,'hoodie')),belly:mk(p=>body(p,'belly')),bulk:mk(p=>body(p,'bulk')),fur:mk(p=>body(p,'fur')),
 head2:mk(p=>head(p,{drop:.016,jx:-.014,nose:false}),HEAD,-.2),head3:mk(p=>head(p,{drop:.075,jx:.004,nose:false}),HEAD,-.2),head4:mk(p=>head(p,{drop:.02,jx:0,sac:true}),HEAD,-.2),hair2:mk(longHair,HEAD,-.2),cap:mk(cap,HEAD,-.2),mask:mk(mask),plate:mk(plate),helm:mk(helm,HEAD,-.2)});
