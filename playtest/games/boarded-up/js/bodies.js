// The dead, built panel by panel. Every corner is placed by hand, every panel is flat and one solid color,
// and color changes only ever happen along an edge. Y runs up the bone, Z faces front.
import * as THREE from '../vendor/three.min.js';
const SKIN=0x959684,SHADE=0x74766a,PIT=0x1d1a17,TOOTH=0xd0c49c,DRY=0x4f3a30,CLOTH=0xffffff,FOLD=0xb9b9b9,SHOE=0x3a3029,SOLE=0x1b1714,TEE=0x8c8570,WRAP=0xb5a888;
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
/** An eight-sided ring: a box outline with its corners cut. */
const oct=(y,w,d,{x=0,z=0,c=.55,tilt=0}={})=>[[w*c,d],[w,d*c],[w,-d*c],[w*c,-d],[-w*c,-d],[-w,-d*c],[-w,d*c],[-w*c,d]].map(([a,b])=>V(a+x,y+b*tilt,b+z));
/** A mirrored ring from its right half, front to back. */
const half=(y,h,tilt=0)=>[...h,...h.slice().reverse().map(([x,z])=>[-x,z])].map(([x,z])=>V(x,y+z*tilt,z));
class Panels{
 constructor(){this.P=[];this.N=[];this.C=[];this.K=[];this.G=[];}
 face(q,color,cloth=0,gloss=0){const n=V(0,0,0);for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];n.x+=(a.y-b.y)*(a.z+b.z);n.y+=(a.z-b.z)*(a.x+b.x);n.z+=(a.x-b.x)*(a.y+b.y);}n.normalize();const c=new THREE.Color(color);for(let i=1;i<q.length-1;i++)for(const v of [q[0],q[i],q[i+1]]){this.P.push(v.x,v.y,v.z);this.N.push(n.x,n.y,n.z);this.C.push(c.r,c.g,c.b);this.K.push(cloth);this.G.push(gloss);}return this;}
 /** Joins rings, lowest first. paint(band,panel) gives [color,cloth,gloss]. */
 loft(R,paint,{top=true,bottom=true}={}){const f=typeof paint==='function'?paint:()=>[].concat(paint),n=R[0].length;for(let b=0;b<R.length-1;b++)for(let i=0;i<n;i++){const j=(i+1)%n;this.face([R[b][i],R[b][j],R[b+1][j],R[b+1][i]],...f(b,i));}
  if(bottom)this.face(R[0].slice().reverse(),...f(0,0));if(top)this.face(R.at(-1),...f(R.length-2,0));return this;}
 /** A tapered square bar between two points. */
 bar(a,b,w0,w1,paint,flat=1){const d=b.clone().sub(a).normalize(),s=V(1,0,0).addScaledVector(d,-d.x);if(s.lengthSq()<.01)s.set(0,0,1);s.normalize();const u=s.clone().cross(d),ring=(p,w)=>[[1,1],[1,-1],[-1,-1],[-1,1]].map(([x,z])=>p.clone().addScaledVector(s,x*w).addScaledVector(u,z*w*flat));const R=[ring(a,w0),ring(b,w1)];if(R[0][1].clone().sub(R[0][0]).cross(R[1][0].clone().sub(R[0][0])).dot(R[0][0].clone().add(R[0][1]).multiplyScalar(.5).sub(a))<0)R.forEach(r=>r.reverse());return this.loft(R,paint);}
 box(x,y,z,w,h,d,paint,tx=1){return this.loft([[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(x+a*w,y-h,z+b*d)),[[1,1],[1,-1],[-1,-1],[-1,1]].map(([a,b])=>V(x+a*w*tx,y+h,z+b*d))],paint);}
 build(s=1,oy=0){const g=new THREE.BufferGeometry(),F=(a,n)=>new THREE.Float32BufferAttribute(a,n);if(s!==1)for(let i=0;i<this.P.length;i+=3){this.P[i]*=s;this.P[i+1]=(this.P[i+1]-oy)*s+oy;this.P[i+2]*=s;}g.setAttribute('position',F(this.P,3));g.setAttribute('normal',F(this.N,3));g.setAttribute('color',F(this.C,3));g.setAttribute('cloth',F(this.K,1));g.setAttribute('gloss',F(this.G,1));return g;}
}
const mk=(fn,...a)=>{const p=new Panels();fn(p);return p.build(...a);};
const HEAD=1.16;
function head(p){
 const back=[[.098,-.062],[.054,-.124]];
 p.loft([half(-.046,[[.03,.1],[.056,.088],[.074,.02],[.078,-.05],[.044,-.1]]),half(-.014,[[.022,.106],[.07,.094],[.097,.036],[.094,-.06],[.05,-.118]]),half(-.008,[[.016,.08],[.064,.07],[.097,.034],...back]),half(.03,[[.016,.08],[.064,.07],[.099,.034],...back]),half(.04,[[.02,.118],[.074,.1],[.102,.036],[.1,-.066],[.055,-.127]]),half(.062,[[.024,.113],[.072,.096],[.099,.034],[.099,-.068],[.055,-.13]]),half(.118,[[.028,.084],[.06,.068],[.082,.022],[.08,-.066],[.044,-.112]]),half(.146,[[.018,.04],[.034,.03],[.044,0],[.042,-.045],[.024,-.07]])],
  (b,i)=>[(b===1||b===2||b===3)&&(i===0||i===8)?PIT:b===2&&i===9?SHADE:b===0&&i===7?DRY:b===4?0xa1a290:SKIN]);
 p.loft([[V(.019,-.03,.1),V(.012,-.026,.08),V(-.012,-.026,.08),V(-.019,-.03,.1)],[V(.016,-.022,.132),V(.017,-.01,.085),V(-.017,-.01,.085),V(-.016,-.022,.132)],[V(.01,.044,.118),V(.012,.044,.085),V(-.012,.044,.085),V(-.01,.044,.118)]].map(r=>[r[0],r[1],r[2],r[3]]),SHADE);
 p.loft([half(-.1,[[.03,.074],[.05,.056],[.0625,.02],[.064,-.05]]),half(-.04,[[.034,.086],[.056,.074],[.071,.02],[.074,-.05]])],(b,i)=>[i===2||i===4?SHADE:i===1?DRY:PIT]);// the open mouth
 const J=(y,h)=>half(y,h,-.12).map(v=>(v.x+=.008,v));p.loft([J(-.124,[[.02,.09],[.036,.078],[.046,.0],[.034,-.03]]),J(-.108,[[.026,.104],[.046,.09],[.062,-.004],[.05,-.04]]),J(-.08,[[.03,.101],[.053,.086],[.07,.0],[.06,-.05]])],(b,i)=>[b===0?SHADE:SKIN]);
 for(const [x,h] of [[-.027,.011],[-.009,.008],[.01,.012],[.028,.007]])p.box(x,-.046-h,.091,.0072,h,.005,TOOTH);for(const [x,h] of [[-.016,.008],[.004,.011],[.033,.009]])p.box(x,-.09+h,.092,.0072,h,.005,TOOTH);
 p.loft([oct(-.24,.075,.07,{z:-.035}),oct(-.15,.062,.062,{z:-.032}),oct(-.05,.056,.058,{z:-.032})],(b,i)=>[i%2?SHADE:0x808274]);
 for(const s of [-1,1]){const q=[V(s*.096,-.014,-.006),V(s*.096,-.02,-.03),V(s*.096,.034,-.034),V(s*.096,.03,-.004)],o=[V(s*.112,-.008,-.014),V(s*.114,-.012,-.032),V(s*.122,s>0?.036:.016,-.04),V(s*.118,s>0?.032:.012,-.014)];for(let i=0;i<4;i++){const j=(i+1)%4,f=[q[i],q[j],o[j],o[i]];p.face(s>0?f:f.reverse(),SKIN);}p.face(s>0?o:o.reverse(),SHADE);}
}
function hair(p){// what is left of it: swept back, high at the front, ragged down the neck
 const K=1.05,r=(y,h,t)=>half(y,h.map(([a,b])=>[a*K,b*K]),t);
 p.loft([r(.066,[[.028,.085],[.07,.062],[.1,.012],[.101,-.066],[.056,-.131]],.62),r(.112,[[.026,.07],[.062,.056],[.092,.01],[.093,-.07],[.05,-.126]],.3),r(.15,[[.022,.05],[.046,.04],[.064,.0],[.064,-.06],[.036,-.096]],0),r(.168,[[.014,.02],[.026,.014],[.036,-.01],[.036,-.045],[.02,-.066]],0)],(b,i)=>[i%2?FOLD:CLOTH,1]);
 // a lock is a flat-sided wedge lying against the head
 const lock=(x,y,z,w,tx,ty,tz)=>{const a=V(x-w,y,z),b=V(x+w,y,z),c=V(x,y+.022,z-.03),t=V(tx,ty,tz),m=a.clone().add(b).add(c).add(t).multiplyScalar(.25);for(const q of [[a,b,t],[b,c,t],[c,a,t],[a,b,c]]){const n=q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));p.face(n.dot(q[0].clone().sub(m))<0?q.slice().reverse():q,q[0]===b?FOLD:CLOTH,1);}};
 lock(-.05,.115,.072,.026,-.078,.05,.112);lock(-.012,.122,.084,.024,-.03,.078,.122);lock(.04,.12,.078,.022,.05,.094,.11);
 for(const [x,t] of [[-.072,-.03],[-.03,-.07],[.016,-.035],[.056,-.085]])lock(x,.0,-.124,.027,x*1.12,t-.02,-.142);
 for(const s of [-1,1])lock(s*.1,.05,-.03,.012,s*.108,s>0?-.005:-.035,-.045);
}
const torso=p=>{// an open work jacket over a dirty tee
 const C=.42;p.loft([oct(-.03,.157,.112,{c:C}),oct(.1,.142,.102,{c:C}),oct(.33,.182,.126,{c:C,z:-.008}),oct(.455,.178,.108,{c:C,z:-.022}),oct(.53,.085,.07,{c:C,z:-.032})],(b,i)=>i===7?[b===0?0x6f6a58:TEE]:[i===3||i===1&&b>1?FOLD:CLOTH,1]);
 for(const s of [-1,1]){// lapels and front edges
  const a=[V(s*.03,.535,.046),V(s*.084,.5,.066),V(s*.1,.4,.113),V(s*.058,.325,.132)];p.face(s>0?a.reverse():a,FOLD,1);p.bar(V(s*.064,-.045,.118),V(s*.074,.335,.128),.012,.012,[FOLD,1],.7);
  p.box(s*.105,.075,.108,.03,.032,.008,[FOLD,1]);}
 p.box(.012,.185,.113,.036,.05,.006,DRY);for(let i=0;i<3;i++)p.bar(V(-.022,.152+i*.031,.121),V(.046,.16+i*.031,.121),.0062,.0052,TOOTH);// ribs showing
 for(const [x,l,z] of [[-.13,.05,.05],[-.06,.035,-.112],[.05,.06,-.112],[.13,.035,-.03]])p.bar(V(x,-.02,z),V(x*1.04,-.03-l,z*1.04),.026,.004,[FOLD,1],.3);
 p.loft([oct(.5,.082,.07,{z:-.034,c:.5}),oct(.6,.1,.088,{z:-.04,c:.5,tilt:-.3})],[FOLD,1],{top:false});
};
const pelvis=p=>{p.loft([oct(-.14,.13,.095),oct(-.05,.16,.118),oct(.045,.152,.112)],(b,i)=>[b?CLOTH:FOLD,1]);p.loft([oct(.012,.161,.121),oct(.05,.157,.118)],0x3d2c20);p.box(0,.031,.121,.026,.022,.007,0x9a8450);p.box(0,.031,.128,.015,.011,.002,0x3d2c20);p.box(.11,.02,.112,.03,.045,.016,0x5a4630);};
const uarm=p=>{p.loft([oct(-.3,.033,.034),oct(-.17,.041,.042)],(b,i)=>[i%2?SHADE:SKIN]);p.loft([oct(-.2,.064,.066),oct(-.165,.062,.064),oct(-.02,.07,.074),oct(.035,.058,.06),oct(.062,.03,.032)],(b,i)=>[b===0||i===3||i===4?FOLD:CLOTH,1]);};
function farm(p){
 p.loft([oct(-.25,.026,.024),oct(-.09,.043,.041),oct(-.0,.038,.036),oct(.032,.02,.02)],(b,i)=>[i>1&&i<6?SHADE:SKIN]);p.loft([oct(-.205,.034,.032),oct(-.125,.043,.041)],WRAP);p.bar(V(.03,-.2,.014),V(.05,-.255,.02),.011,.004,WRAP,.4);
 const H=1.18,q=(x,y,z)=>V(x*H,-.245+y*H,z*H);// big square hands
 p.loft([oct(-.245-.085*H,.045*H,.017*H,{c:.8,z:.006}),oct(-.245-.03*H,.042*H,.021*H,{c:.8}),oct(-.24,.026,.023,{c:.7})],(b,i)=>[i>1&&i<5?SHADE:SKIN]);
 [[-.034,.032],[-.011,.038],[.012,.036],[.034,.028]].forEach(([x,l])=>{const a=q(x,-.078,.004),b=q(x*1.15,-.084-l,.02),c=q(x*1.2,-.09-l*1.35,.058);p.bar(a,b,.0125,.0118,SKIN);p.bar(b,c,.0118,.0085,SHADE);p.bar(c,q(x*1.2,-.09-l*1.3,.078),.0075,.0025,0x332c24);});
 const a=q(.036,-.03,.008),b=q(.064,-.055,.03),c=q(.062,-.084,.054);p.bar(a,b,.0155,.0135,SKIN);p.bar(b,c,.0135,.008,SHADE);
}
const thigh=p=>{p.loft([oct(-.47,.058,.06),oct(-.4,.068,.071),oct(-.1,.09,.095),oct(.03,.082,.088),oct(.07,.05,.05)],(b,i)=>[i>1&&i<6?FOLD:CLOTH,1]);p.box(.0,-.4,.07,.034,.03,.006,SHADE,.85);};
const shin=p=>{p.loft([oct(-.42,.032,.034),oct(-.3,.036,.038)],SHADE);p.loft([oct(-.345,.064,.068),oct(-.3,.061,.065),oct(-.1,.066,.072,{z:-.006}),oct(.02,.06,.063),oct(.055,.036,.036)],(b,i)=>[b===0||i>1&&i<6?FOLD:CLOTH,1]);for(const [x,z,l] of [[.045,.045,.04],[-.05,.02,.028],[.0,-.06,.045]])p.bar(V(x,-.335,z),V(x,-.345-l,z),.019,.003,[FOLD,1],.5);
 p.loft([oct(-.458,.052,.125,{z:.045,c:.6}),oct(-.44,.052,.125,{z:.045,c:.6})],SOLE);p.loft([oct(-.44,.048,.118,{z:.045,c:.6}),oct(-.408,.045,.1,{z:.03,c:.6,tilt:-.14}),oct(-.368,.04,.05,{z:-.008}),oct(-.345,.042,.047,{z:-.008})],(b,i)=>[b===2?0x54443a:SHOE]);for(let i=0;i<3;i++)p.box(0,-.392-i*.009,.052+i*.022,.024,.0032,.0045,WRAP);};
/** Parts of the dead. Light enough that one version does for every distance. */
export const parts=()=>({head:mk(head,HEAD,-.2),hair:mk(hair,HEAD,-.2),eyes:mk(p=>{p.box(-.041,.01,.083,.0135,.0105,.005,0xd9cf9a);p.box(.041,.012,.083,.0095,.0085,.005,0xd9cf9a);for(const [x,y] of [[-.038,.008],[.04,.011]])p.box(x,y,.0885,.0036,.0042,.001,0x1a1510);},HEAD,-.2),torso:mk(torso),pelvis:mk(pelvis),uarm:mk(uarm),farm:mk(farm),thigh:mk(thigh),shin:mk(shin)});
