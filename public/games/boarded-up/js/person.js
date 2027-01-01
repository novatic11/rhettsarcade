// The player's own body: one connected skin with changeable clothes, hair and face.
// A look is a short list of choices and a pose is a handful of numbers, so either can be sent to other players later.
import * as THREE from '../vendor/three.min.js';
import {V,oct,half,Panels} from './panels.js';
import {BIND as DEAD,K,KR,ring,grow,frame,SH,EL,dirU,dirF,hair,longHair,cap} from './bodies.js';
import {buildHand,buildOutfit} from './guns.js';
import {lit,sampleLight} from './level.js';
export const LOOK={
 skin:{name:'Skin',colors:[0xe0b394,0xc99472,0xa87c5e,0x8a5f42,0x6b4630,0x4d3324],list:['Pale','Light','Tan','Brown','Deep brown','Dark']},
 hair:{name:'Hair',list:['Short','Long','Mohawk','Shaved','Cap','Beanie']},
 tint:{name:'Hair color',colors:[0x2b241f,0x4e3524,0x8a5a34,0xb8935a,0x8c3f26,0x9a9890],list:['Black','Brown','Light brown','Blond','Red','Gray']},
 face:{name:'Face',list:['Bare','Beard','Glasses','Bandana','Respirator']},
 top:{name:'Top',list:['Coat','Jacket','Hoodie','Vest']},
 cloth:{name:'Top color',colors:[0x5c5340,0x545740,0x7a4030,0x46596a,0x8a713a,0x5a4a5c,0x3c3c3a,0x8c8570],list:['Brown','Olive','Rust','Blue','Mustard','Purple','Charcoal','Sand']},
 pants:{name:'Pants color',colors:[0x46505c,0x5a4f3c,0x3a3835,0x6a5f4a,0x4c5440,0x5c3f36],list:['Denim','Brown','Charcoal','Khaki','Green','Maroon']},
 glove:{name:'Gloves',colors:[0x6e4a30,0x35322e,0x5c6044,0x8a7a5c],list:['Leather','Black','Green','Sand']},
 build:{name:'Build',list:['Slim','Average','Big']}
};
const KEYS=Object.keys(LOOK),size=k=>(LOOK[k].colors||LOOK[k].list).length;
export const DEFAULT_LOOK={skin:2,hair:0,tint:1,face:0,top:0,cloth:0,pants:0,glove:0,build:1};
/** Anything that arrives from storage or another player is checked here. */
export const cleanLook=o=>Object.fromEntries(KEYS.map(k=>{const v=o?.[k];return [k,Number.isInteger(v)&&v>=0&&v<size(k)?v:DEFAULT_LOOK[k]];}));
/** A look as nine small digits. */
export const packLook=o=>KEYS.map(k=>cleanLook(o)[k].toString(36)).join('');
export const unpackLook=s=>cleanLook(Object.fromEntries(KEYS.map((k,i)=>[k,parseInt(String(s)[i],36)])));
export const randomLook=()=>Object.fromEntries(KEYS.map(k=>[k,Math.floor(Math.random()*size(k))]));
export const stepLook=(o,k,d=1)=>({...o,[k]:(o[k]+d+size(k))%size(k)});

// ---------- shape ----------
const C={torso:0,pelvis:1,head:2,uarmL:3,farmL:4,uarmR:5,farmR:6,thighL:7,shinL:8,thighR:9,shinR:10,footL:11,footR:12};
const ANKLE=.845,RIG=[...DEAD.slice(0,2),frame(V(0,.71,0),V(0,-1,0),V(0,0,1)),...DEAD.slice(3),...[1,-1].map(s=>frame(V(s*.1,-ANKLE,0),V(0,-1,0),V(0,0,1)))],UNRIG=RIG.map(m=>m.clone().invert());
const W=0xffffff,F=0xb4b4b4,TOP=1,PANTS=2,SKIN=3,HAIR=4,SHIRT=0x8c8570,BOOT=0x3a3029,SOLE=0x1f1a16;
function face(p,look){
 const R=[half(-.128,[[.02,.094],[.038,.08],[.05,.01],[.046,-.04],[.026,-.06]]),half(-.088,[[.028,.104],[.058,.084],[.076,.014],[.077,-.05],[.044,-.096]]),half(-.04,[[.028,.107],[.067,.088],[.089,.03],[.088,-.06],[.05,-.116]]),half(-.004,[[.024,.103],[.07,.088],[.096,.034],[.095,-.064],[.053,-.125]]),half(.027,[[.024,.101],[.072,.088],[.098,.034],[.098,-.066],[.055,-.13]]),half(.04,[[.024,.113],[.073,.097],[.099,.035],[.099,-.067],[.055,-.131]]),half(.092,[[.026,.104],[.066,.085],[.091,.03],[.091,-.066],[.05,-.124]]),half(.14,[[.018,.06],[.04,.046],[.056,.006],[.054,-.055],[.03,-.09]]),half(.158,[[.008,.02],[.016,.014],[.02,-.01],[.02,-.04],[.01,-.055]])];
 p.loft(R,(b,i)=>[b===0||b===3&&(i===0||i===8)||i===4?0xdadada:W,SKIN]);
 p.loft([[V(.0165,-.032,.1),V(.011,-.028,.085),V(-.011,-.028,.085),V(-.0165,-.032,.1)],[V(.0135,-.024,.128),V(.016,-.012,.088),V(-.016,-.012,.088),V(-.0135,-.024,.128)],[V(.008,.036,.112),V(.011,.036,.09),V(-.011,.036,.09),V(-.008,.036,.112)]],(b)=>[b?W:0xc4c4c4,SKIN]);
 // eyes sit on the sloping panels beside the nose
 const at=(x,y,o)=>V(x,y,.103-(Math.abs(x)-.024)*.326-(y+.004)*.06+o);for(const s of [-1,1]){const q=(x0,x1,y0,y1,o,c,k=0)=>{const a=[at(s*x0,y0,o),at(s*x1,y0,o),at(s*x1,y1,o),at(s*x0,y1,o)];p.face(s>0?a:a.reverse(),c,k);};
  q(.026,.056,.002,.018,.0012,0xe2dccb);q(.035,.046,.002,.018,.002,0x4a3c2c);q(.024,.058,.017,.023,.0026,0xb8b8b8,SKIN);
  p.bar(V(s*.02,.036,.1155),V(s*.066,.041,.1025),.0052,.0034,[W,HAIR],.8);
  const e=[V(s*.094,-.014,-.004),V(s*.094,-.02,-.028),V(s*.094,.032,-.03),V(s*.094,.028,-.002)],o=[V(s*.108,-.01,-.012),V(s*.11,-.014,-.03),V(s*.116,.03,-.038),V(s*.112,.026,-.012)];for(let i=0;i<4;i++){const j=(i+1)%4,f=[e[i],e[j],o[j],o[i]];p.face(s>0?f:f.reverse(),W,SKIN);}p.face(s>0?o:o.reverse(),0xd0d0d0,SKIN);}
 const lip=(y0,y1,w,z,c)=>p.face([V(-w,y0,z),V(w,y0,z),V(w*.9,y1,z),V(-w*.9,y1,z)],c,SKIN);if(look.face!==3&&look.face!==4){lip(-.071,-.064,.021,.1078,0x9a8480);lip(-.064,-.058,.023,.1084,0xb09690);}
 const out=(r,k,y=0)=>r.map(v=>V(v.x*k,v.y+y,v.z*k+(v.z>0?.002:0)));
 if(look.face===1){const A=[half(-.15,[[.018,.092],[.036,.074],[.046,.01],[.044,-.035],[.024,-.05]]),out(R[0],1.1,-.006),out(R[1],1.07),out(R[1],1.0,.03)];for(let b=0;b<3;b++)for(let i=0;i<10;i++){if(i>2&&i<6||b===2&&i===9)continue;const j=(i+1)%10;p.face([A[b][i],A[b][j],A[b+1][j],A[b+1][i]],i%2?F:W,HAIR);}p.face(A[0].slice().reverse(),F,HAIR);p.box(0,-.05,.1085,.026,.004,.005,[W,HAIR]);}
 if(look.face===2){for(const s of [-1,1]){const c=s*.0395,z=.116;p.bar(V(c-.02,.025,z-(s<0?.006:0)),V(c+.02,.025,z-(s>0?.006:0)),.0028,.0028,0x2a2622);p.bar(V(c-.019,-.006,z-(s<0?.006:0)),V(c+.019,-.006,z-(s>0?.006:0)),.0024,.0024,0x2a2622);for(const d of [-1,1])p.bar(V(c+d*.02,-.006,z-(d===s?.006:0)),V(c+d*.02,.025,z-(d===s?.006:0)),.0024,.0024,0x2a2622);p.bar(V(s*.06,.02,.108),V(s*.1025,.018,-.02),.0024,.0022,0x2a2622);}p.bar(V(-.02,.014,.117),V(.02,.014,.117),.0024,.0024,0x2a2622);}
 if(look.face===3||look.face===4){const m=look.face===3,c=m?0x8a3f2e:0x3b3a36,n=(r,k,z)=>r.map((v,i)=>V(v.x*k,v.y,v.z*k+(i===0||i===9?z:0))),A=[out(R[0],1.1,-.012),n(R[1],1.06,.012),n(R[2],1.045,.03),n(out(R[3],1.01,-.004),1.0,.018)];for(let b=0;b<3;b++)for(let i=0;i<10;i++){if(!m&&i>1&&i<7)continue;const j=(i+1)%10;p.face([A[b][i],A[b][j],A[b+1][j],A[b+1][i]],i%2===b%2?c:new THREE.Color(c).multiplyScalar(.84).getHex());}p.face(A[0].slice().reverse(),c);
  if(m)for(const [a,b] of [[V(.0,-.02,-.135),V(.03,-.1,-.15)],[V(0,-.02,-.135),V(-.035,-.085,-.155)]])p.bar(a,b,.016,.022,c,.3);
  else{for(const s of [-1,1]){const a=V(s*.05,-.075,.1),d=V(s*.62,-.3,.72).normalize(),u=V(0,1,0).addScaledVector(d,-d.y).normalize(),w=u.clone().cross(d),rg=(h,r)=>Array.from({length:8},(_,i)=>a.clone().addScaledVector(d,h).addScaledVector(u,Math.sin(-i*Math.PI/4)*r).addScaledVector(w,Math.cos(i*Math.PI/4)*r));p.loft([rg(-.005,.026),rg(.02,.027),rg(.022,.031),rg(.038,.031)],b=>[b>1?0x8a7038:0x55534c]);p.bar(V(s*.075,-.03,.08),V(s*.1,.0,-.05),.007,.007,0x2c2a26,.4);p.bar(V(s*.1,.0,-.04),V(s*.03,.015,-.137),.007,.007,0x2c2a26,.4);}}}
}
function topping(p,look){const q=new Panels();
 if(look.hair===0||look.hair===1)(look.hair?longHair:hair)(q);
 if(look.hair===2){for(let i=0;i<7;i++){const a=-.55+i*.42,c=V(0,.035+Math.cos(a)*.115,-.018-Math.sin(a)*.118*(a>0?1:1)),d=V(0,Math.cos(a),-Math.sin(a)),t=c.clone().addScaledVector(d,.1-.008*Math.abs(i-2)).add(V(0,0,-.024));q.bar(c,t,.026,.009,[i%2?F:W,1],2.1);}}
 if(look.hair===4)cap(q);
 if(look.hair===5){const k=1.09,r=(y,h,t=.16)=>half(y,h.map(([a,b])=>[a*k,b*k]),t);q.loft([r(.046,[[.028,.108],[.074,.088],[.1,.03],[.101,-.066],[.056,-.131]]),r(.08,[[.028,.108],[.075,.088],[.102,.03],[.103,-.067],[.057,-.133]])],(b,i)=>[i%2?0x7e7e7e:0x909090,1]);q.loft([r(.08,[[.027,.1],[.07,.082],[.096,.026],[.097,-.064],[.054,-.127]]),r(.14,[[.022,.075],[.054,.06],[.074,.01],[.074,-.058],[.04,-.1]],.05),r(.178,[[.012,.02],[.022,.014],[.03,-.01],[.03,-.045],[.016,-.064]],0)],(b,i)=>[i%2?F:W,1]);}
 for(let i=0;i<q.K.length;i++)if(q.K[i]===1)q.K[i]=look.hair>3?TOP:HAIR;
 p.P.push(...q.P);p.N.push(...q.N);p.C.push(...q.C);p.K.push(...q.K);p.G.push(...q.G);p.W.push(...q.W);}
/** own: the version you look out of, without the parts that would sit in your face. */
function shape(look,own,flip){const p=new Panels();p.rig=RIG;const T=0,P=1,H=2,top=look.top,coat=top===0,hood=top===2,vest=top===3,g=[.92,1,1.16][look.build],am=[.93,1,1.1][look.build],open=i=>(i===0||i===11)&&!hood;
 const KY=[[-.1,.152,.108,0],[-.01,.155,.11,0],[.045,.15,.106,0],[.13,.15*g,.106*g,0],[.27,.172,.12*g,-.004],[.335,.18,.124*g,-.008],[.42,.186,.118*g,-.014],[.515,.159,.09,-.022],[.565,.08,.07,-.028]],KS=[[P],[P],[P,T,.35],[T,P,.15],[T],[T],[T],[T],[T]],R=KY.map(([y,w,d,z],i)=>KR(ring(y,w,d,z),...KS[i]));
 for(const [I,b] of [[[2,3,4],7],[[8,9,10],9]])for(const i of I)K(R[0][i],P,b,.35);for(const [I,b] of [[[2,3,4],3],[[8,9,10],5]])for(const l of [5,6,7])for(const i of I)K(R[l][i],T,b,.3);
 const cloth=(b,i)=>b<2?[i>3&&i<8?F:W,PANTS]:open(i)||vest?[i>3&&i<8?0x77715f:SHIRT]:[i>3&&i<8?F:W,TOP];
 for(let b=0;b<8;b++)for(let i=0;i<12;i++){if((b===5||b===6)&&[2,3,8,9].includes(i))continue;const j=(i+1)%12;p.face([R[b][i],R[b][j],R[b+1][j],R[b+1][i]],...cloth(b,i));}
 if(own)p.face(R[8],0x4a4438);else p.loft([R[8],KR(ring(.575,.062,.058,-.026),T,H,.25),KR(ring(.625,.056,.055,-.016),H,T,.3),KR(ring(.69,.052,.054,-.012),H)],(b,i)=>[i>3&&i<8?0xcfcfcf:0xe6e6e6,SKIN],{bottom:false});
 // arms end inside the glove, so the wrist always stays joined to the hand
 for(const s of [-1,1]){const I=s>0?[2,3,4]:[10,9,8],U=s>0?3:5,A=U+1,h=[R[5][I[0]],R[5][I[1]],R[5][I[2]],R[6][I[2]],R[7][I[2]],R[7][I[1]],R[7][I[0]],R[6][I[0]]],du=dirU(s),df=dirF(s),S0=SH(s).addScaledVector(V(0,-1,0),.02),E=EL(s),u=(t,r,k)=>({c:S0.clone().lerp(E,t/.28),d:du,r:r*am,k}),f=(t,r,k)=>({c:E.clone().addScaledVector(df,t),d:df,r:r*am,k}),low=n=>n.y<-.3,sl=n=>vest?[low(n)?0x77715f:SHIRT]:[low(n)?F:W,TOP];
  grow(p,h,[u(.045,.07,[U,T,.18]),u(.13,.064,[U]),u(.22,.057,[U,A,.12]),{c:E,d:du.clone().add(df).normalize(),r:.056*am,k:[U,A,.5]},f(.05,.054,[A,U,.15]),f(.13,.049,[A]),f(.205,.044,[A]),f(.21,.048,[A]),f(.262,.046,[A]),f(.255,.034,[A]),f(.292,.031,[A])],(b,n)=>b===3?[low(n)?0x9a9a9a:0xc8c8c8,vest?TOP:TOP]:b<7?sl(n):b<9?[vest?0x77715f:0x949494,vest?0:TOP]:b<10?[0x5a5040]:[W,SKIN]);}
 const crotch=K(V(0,-.15,0),P);for(const s of [-1,1]){const I=s>0?[0,1,2,3,4,5,6]:[0,11,10,9,8,7,6],A=s>0?7:9,B=A+1,D=s>0?11:12,h=[...I.map(i=>R[0][i]),crotch],q=(y,r,k,z=0)=>({c:V(s*.1,y,z),d:V(0,-1,0),r:r*(y>-.5?am:1),k});
  grow(p,h,[q(-.2,.086,[A,P,.12]),q(-.33,.077,[A]),q(-.4,.071,[A,B,.15]),q(-.45,.069,[A,B,.5],.004),q(-.5,.066,[B,A,.15]),q(-.62,.065,[B],-.004),q(-.72,.06,[B],-.004),q(-.735,.045,[B],-.004),q(-.84,.04,[B,D,.5],-.004)],(b,n)=>[b>6?0x4a4038:b===3&&n.z>.3?0x9c9c9c:b===6||n.z<-.3?F:W,b>6?0:PANTS]);
  // knee patch on one leg, tall laced boots on both
  p.rigid(B,o=>{o.loft([oct(-.4,.05,.054,{z:-.004}),oct(-.33,.058,.06,{z:-.006}),oct(-.275,.063,.064,{z:-.006}),oct(-.262,.063,.064,{z:-.006})],(b,i)=>[b===2?0x54463a:BOOT]);o.bar(V(-.06,-.3,.03),V(.06,-.3,.03),.008,.008,0x6e4a30,.5);});
  p.rigid(D,o=>{o.loft([oct(-.063,.052,.128,{z:.045,c:.6}),oct(-.042,.053,.13,{z:.045,c:.6})],SOLE);o.loft([oct(-.042,.049,.12,{z:.045,c:.6}),oct(-.01,.047,.102,{z:.032,c:.6,tilt:-.16}),oct(.035,.049,.056,{z:-.002}),oct(.07,.05,.055,{z:-.004})],(b,i)=>[i===0||i===7?0x463a31:BOOT]);for(let i=0;i<4;i++)o.box(0,.008+i*.017,.085-i*.012,.022,.003,.0045,0xa89a7c);});}
 const two=(A,B,pt,skip=open)=>{for(let i=0;i<12;i++){if(skip(i))continue;const j=(i+1)%12,f=[A[i],A[j],B[j],B[i]];p.face(f,...pt(i));p.face(f.slice().reverse(),0x6e6e6e,TOP);}},tc=i=>[i>3&&i<8?F:W,TOP];
 // the hem stops above the belt; a coat starts again under it
 if(!vest)two(KR(ring(.04,.166,.121),P,T,.35),KR(ring(.14,.15*g+.004,.11*g),T,P,.15),tc);
 if(coat){const A=KR(ring(-.005,.163,.118),P),M=ring(-.16,.2,.158,-.004),Z=ring(-.34,.235,.196,-.012);Z.forEach((v,i)=>v.y+=[0,.012,-.014,.006,-.016,.01,0,.004,-.012,.01,-.006,.012][i]);for(const r of [M,Z])for(let i=0;i<12;i++)K(r[i],P,i<6?7:9,i===0||i===6?0:(r===M?.3:.45));two(M,A,i=>[i%3===1?F:W,TOP]);two(Z,M,i=>[i%3===1?F:W,TOP]);}
 if(!own&&(coat||top===1)){const col=KR(ring(.628,.1,.092,-.034,-.4),T);two(KR(ring(.545,.094,.078,-.026),T),col,()=>[F,TOP]);}
 if(coat||top===1)p.rigid(T,q=>{for(const s of [-1,1]){const d=g-1,a=[V(s*.03,.552,.052),V(s*.082,.528,.068),V(s*.106,.42,.112+d*.1),V(s*.072,.3,.125+d*.12)];q.face(s>0?a.reverse():a,F,TOP);q.box(s*.1,.25,.1+d*.11,.03,.004,.012,[0x8a8a8a,TOP]);if(top===1)q.box(s*.105,.4,.098+d*.1,.03,.024,.014,[F,TOP]);}});
 if(hood){if(!own){const a=ring(.545,.105,.09,-.028),b=ring(.6,.125,.115,-.05,-.3),c=ring(.64,.098,.088,-.045,-.35);for(const r of [a,b,c])KR(r,T);p.loft([a,b,c],k=>[k?F:W,TOP],{top:false,bottom:false});for(let i=0;i<12;i++){const j=(i+1)%12;p.face([c[i],c[j],R[8][j],R[8][i]].map(v=>K(V(v.x,v.y,v.z),T)),0x7e7e7e,TOP);}}
  p.rigid(T,q=>{const z=.108+(g-1)*.11;q.loft([[[.1,z],[.1,z+.016],[-.1,z+.016],[-.1,z]],[[.07,z],[.07,z+.014],[-.07,z+.014],[-.07,z]]].map((r,k)=>r.map(([x,y])=>V(x,.09+k*.1,y)).reverse()),[0xa0a0a0,TOP]);for(const s of [-1,1])q.bar(V(s*.035,.54,.07),V(s*.042,.39,.118+(g-1)*.1),.0045,.0045,0xb5a888);});}
 if(vest){const L=[[.055,.165,.122,0],[.14,.166*g,.123*g,0],[.27,.187,.136*g,-.004],[.4,.19,.134*g,-.012]].map(([y,w,d,z],i)=>KR(ring(y,w,d,z),T,P,i?0:.35));for(let b=0;b<3;b++)two(L[b],L[b+1],i=>[b===1?W:F,TOP],()=>false);p.rigid(T,q=>{const z=.125*g;for(const s of [-1,1]){for(const k of [1,-1])q.bar(V(s*.1,.385,k*z*.92-.01),V(s*.108,.535,k*.05-.02),.03,.026,[F,TOP],.35);q.bar(V(s*.108,.53,.045),V(s*.108,.53,-.085),.026,.026,[F,TOP],.35);}for(const [x,w] of [[-.085,.034],[0,.034],[.085,.034]]){q.box(x,.15,z+.012-Math.abs(x)*.25,w,.045,.014,[0x8c8c8c,TOP]);q.box(x,.188,z+.016-Math.abs(x)*.25,w+.002,.014,.016,[F,TOP]);}q.box(.06,.32,z+.016,.045,.03,.01,[0x8c8c8c,TOP]);});}
 // the strap is laid on the cloth itself, so it follows the chest and never sinks in
 {const lift=vest||hood?.027:.015,x0=flip?-1:1,sf=(x,y,k)=>{let i=0;while(i<R.length-2&&y>KY[i+1][0])i++;const a=KY[i],b=KY[i+1],t=Math.min(1,(y-a[0])/(b[0]-a[0])),L=q=>a[q]+(b[q]-a[q])*t,w=L(1),d=L(2),u=Math.min(Math.abs(x)/w,.99),Z=u<.44?d:u<.88?d*(1-.42*(u-.44)/.44):d*.58*(1-(u-.88)/.12),n=V(u<.44?0:Math.sign(x)*(u<.88?.42*d/(.44*w):1.6),0,1).normalize();n.z*=k;return [V(x,y,Z*k+L(3)).addScaledVector(n,lift),n];},pts=[];
  for(let i=0;i<=8;i++){const t=i/8;pts.push(sf((.138-.236*t)*x0,.05+.47*t,1));}pts.push([V(-.1*x0,.556+lift*.5,.03),V(-.3*x0,1,.3).normalize()],[V(-.1*x0,.556+lift*.5,-.06),V(-.3*x0,1,-.3).normalize()]);for(let i=8;i>=0;i--){const t=i/8;pts.push(sf((.138-.236*t)*x0,.05+.47*t,-1));}
  const q=pts.map(([c,n],i)=>{const d=pts[Math.min(i+1,pts.length-1)][0].clone().sub(pts[Math.max(0,i-1)][0]).normalize(),e=d.cross(n).normalize(),m=c.y<.14?[P,T,c.y<.08?.4:.7]:[T];return [[1,0],[-1,0],[1,-1],[-1,-1]].map(([a,b])=>K(c.clone().addScaledVector(e,a*.0165).addScaledVector(n,b*.02),...m));});
  for(let i=0;i<q.length-1;i++){const A=q[i],B=q[i+1];for(const [f,c] of [[[A[0],B[0],B[1],A[1]],i%3?0x5a3f2a:0x634630],[[A[2],B[2],B[0],A[0]],0x3c2a1c],[[A[1],B[1],B[3],A[3]],0x3c2a1c]])p.face(f,c);}}
 if(!own)p.rigid(H,q=>{const n=new Panels();face(n,look);topping(n,look);for(let i=0;i<n.P.length;i++)q.P.push(n.P[i]*1.08+(i%3===1?.045:0));q.N.push(...n.N);q.C.push(...n.C);q.K.push(...n.K);q.G.push(...n.G);});
 // paint the plain panels with this look's own colors
 const tint=[null,LOOK.cloth.colors[look.cloth],LOOK.pants.colors[look.pants],LOOK.skin.colors[look.skin],LOOK.tint.colors[look.tint]].map(c=>c==null?null:new THREE.Color(c));for(let i=0;i<p.K.length;i++){const t=tint[p.K[i]];if(t){p.C[i*3]*=t.r;p.C[i*3+1]*=t.g;p.C[i*3+2]*=t.b;}}
 const geo=p.build(),w=geo.attributes.skinA,n=w.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){si[i*4]=w.getX(i);si[i*4+1]=w.getY(i);sw[i*4]=1-w.getZ(i);sw[i*4+1]=w.getZ(i);}geo.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));geo.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));geo.deleteAttribute('skinA');geo.deleteAttribute('cloth');return geo;}

// ---------- movement ----------
const UPPER=.28,LOWER=.265,THIGH=.45,SHIN=ANKLE-.45,EYE={up:.062,fwd:.1},TALL=ANKLE+.063+.71+EYE.up,UPV=V(0,1,0);
/** Bends a two-bone limb so its end lands on the target. Gives the middle joint. */
function bend(a,t,l1,l2,pole){const d=t.clone().sub(a),L=Math.min(Math.max(d.length(),.02),(l1+l2)*.999),n=d.normalize(),x=(l1*l1-l2*l2+L*L)/(2*L),h=Math.sqrt(Math.max(0,l1*l1-x*x)),q=pole.clone().addScaledVector(n,-pole.dot(n));if(q.lengthSq()<1e-6)q.set(0,0,1).addScaledVector(n,-n.z);return a.clone().addScaledVector(n,x).addScaledVector(q.normalize(),h);}
/** Where the glove's cuff is, in the hand's own space. */
export const CUFF=s=>V(.034*s,-.011,.088);
export class Person{
 constructor(scene,mat=lit('uni'),{own=false,hands=true}={}){this.hip=V(0,.88,0);this.up=V(0,1,0);this.right=V(1,0,0);this.fwd=V(0,0,-1);this.rest={};this.flip=false;this.scene=scene;this.mat=mat;this.own=own;this.bones=RIG.map(()=>{const b=new THREE.Bone();b.matrixAutoUpdate=b.matrixWorldAutoUpdate=false;return b;});this.skeleton=new THREE.Skeleton(this.bones,UNRIG.map(m=>m.clone()));this.root=new THREE.Group();scene.add(this.root);this.gear=buildOutfit(mat);this.root.add(this.gear.root);this.withHands=hands;this.hands={};this.walk=0;this.k=1;this.sway=0;this.drop=0;}
 setLook(look,flip=false){look=cleanLook(look);const id=packLook(look)+(flip?'f':'');this.flip=flip;if(id===this.id)return;this.id=id;this.look=look;if(this.mesh){this.root.remove(this.mesh);this.mesh.geometry.dispose();}this.mesh=new THREE.SkinnedMesh(shape(look,this.own,flip),this.mat);this.mesh.frustumCulled=false;this.mesh.bind(this.skeleton,new THREE.Matrix4());this.root.add(this.mesh);
  if(this.withHands)for(const [side,s] of [['left',-1],['right',1]]){const o=this.hands[side];if(o)this.root.remove(o.root);const h=this.hands[side]=buildHand(s,this.mat,handLook(look));this.root.add(h.root);h.curl(.4,.5,1);}}
 set visible(v){this.root.visible=v;}get visible(){return this.root.visible;}
 /** A point on the body: metres to the right, up the spine from the belt, and out of the chest. */
 at(r,u,f){return this.hip.clone().addScaledVector(this.right,r*this.k).addScaledVector(this.up,u*this.k).addScaledVector(this.fwd,f*this.k);}
 /** eye, q: where the head is. hands: {left:{p,q},right:{p,q}}, either may be missing. yaw: which way the body faces. tall: standing eye height. */
 pose({eye,q,yaw,hands={},tall=1.65,vx=0,vz=0,gunSide=1},dt=.016){
  const k=this.k=Math.max(.72,Math.min(1.2,tall/TALL)),f=V(-Math.sin(yaw),0,-Math.cos(yaw)),r=V(Math.cos(yaw),0,-Math.sin(yaw)),B=this.bones,put=(i,at,dir,hint,w=k)=>B[i].matrixWorld.copy(frame(at,dir,hint,w));
  // the neck hangs under the eyes; the hips hang under the neck and slide back as you duck
  const neck=eye.clone().add(V(0,-EYE.up*k,EYE.fwd*k).applyQuaternion(q)),low=Math.max(0,tall-eye.y),lean=.04+Math.min(.95,low*1.05),up=V(0,Math.cos(lean),0).addScaledVector(f,Math.sin(lean)),hip=neck.clone().addScaledVector(up,-.71*k);hip.y=Math.max(.22,hip.y);
  const wide=.5*lean,pu=V(0,Math.cos(wide),0).addScaledVector(f,Math.sin(wide));put(0,hip,up.clone().negate(),f);put(1,hip,pu.clone().negate(),f);
  {const hu=UPV.clone().applyQuaternion(q),hf=V(0,0,-1).applyQuaternion(q);put(2,neck,hu.clone().negate(),hf);}
  this.neck=neck;this.hip=hip;this.up=up;this.right=r;this.fwd=f;if(this.mesh&&(gunSide<0)!==this.flip)this.setLook(this.look,gunSide<0);
  // arms, from the shoulder to the cuff of the glove
  const speed=Math.hypot(vx,vz);this.walk+=dt*Math.min(9,2.2+speed*2.1)*(speed>.25?1:0);this.sway+=(Math.min(1,speed/2)-this.sway)*Math.min(1,dt*7);const step=Math.sin(this.walk)*this.sway;
  for(const s of [1,-1]){const side=s>0?'right':'left',t=hands[side],base=hip.clone().addScaledVector(up,.5*k).addScaledVector(r,s*.2*k);let hp,hq;
   if(t){hp=t.p;hq=t.q;}else{const sw=-s*step*.3+.1;hp=base.clone().addScaledVector(r,s*.06*k).add(V(0,-.6*k,0)).addScaledVector(f,.04*k+sw*.5);const fd=V(0,-1,0).addScaledVector(f,.25+sw*.6).normalize(),ux=r.clone().multiplyScalar(1),uy=fd.clone().negate().cross(ux).normalize();hq=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ux,uy,fd.clone().negate()));}this.rest[side]={p:hp,q:hq};
   const cuff=CUFF(s).applyQuaternion(hq).add(hp),reach=(UPPER+LOWER)*k,d=cuff.distanceTo(base);if(d>reach*.96)base.addScaledVector(cuff.clone().sub(base).normalize(),Math.min(.09*k,d-reach*.96));
   const gap=cuff.distanceTo(base),L=Math.max(1,gap/(reach*.995)),pole=V(0,-1,0).addScaledVector(r,s*.55).addScaledVector(f,-.45),el=bend(base,cuff,UPPER*k*L,LOWER*k*L,pole),U=s<0?3:5,hint=base.clone().lerp(cuff,.5).sub(el);if(hint.lengthSq()<1e-5)hint.copy(pole).negate();
   const long=(i,a,b)=>{const m=B[i].matrixWorld.copy(frame(a,b.clone().sub(a).normalize(),hint,k));if(L>1){const e=m.elements;for(let j=4;j<7;j++)e[j]*=L;}};long(U,base,el);long(U+1,el,cuff);
   if(this.hands[side]){this.hands[side].root.position.copy(hp);this.hands[side].root.quaternion.copy(hq);}}
  // legs
  const vf=speed>.05?V(vx/speed,0,vz/speed):f;for(const s of [1,-1]){const a=hip.clone().addScaledVector(r,s*.1*k),ph=this.walk+(s>0?0:Math.PI),st=Math.sin(ph)*.24*this.sway,foot=V(hip.x,0,hip.z).addScaledVector(r,s*.115*k).addScaledVector(vf,st).addScaledVector(f,.03+Math.min(.16,low*.3));foot.y=.063*k+Math.max(0,Math.cos(ph))*.09*this.sway;const T=s<0?7:9,kn=bend(a,foot,THIGH*k,SHIN*k,f.clone().addScaledVector(r,s*.16)),hint=f;put(T,a,kn.clone().sub(a).normalize(),hint);put(T+1,kn,foot.clone().sub(kn).normalize(),hint);put(s<0?11:12,foot,V(0,-1,0).addScaledVector(f,-.18*Math.min(0,Math.cos(ph))*this.sway),f.clone().addScaledVector(r,s*.12));}
  const G=this.gear.root;G.position.copy(hip).addScaledVector(pu,.017*k);G.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(r,pu,r.clone().cross(pu)));G.scale.setScalar(k);this.gear.side(gunSide);}
 light(x,z,lift=.07){sampleLight(x,z,this.mat.userData.bake.value).multiplyScalar(1.1).addScalar(lift);}
 dispose(){this.scene.remove(this.root);this.mesh?.geometry.dispose();}
}
export const handLook=(look,sleeve=false)=>({sleeve,skin:LOOK.skin.colors[look.skin],glove:LOOK.glove.colors[look.glove],cloth:look.top===3?SHIRT:LOOK.cloth.colors[look.cloth]});
/** The same pose seen in a mirror that stands at c and faces n. Left and right trade places. */
export function mirrored(o,c,n){const M=new THREE.Matrix4().set(1-2*n.x*n.x,0,-2*n.x*n.z,0,0,1,0,0,-2*n.x*n.z,0,1-2*n.z*n.z,0,0,0,0,1),X=new THREE.Matrix4().makeScale(-1,1,1),P=p=>p.clone().sub(c).applyMatrix4(M).add(c),Q=q=>new THREE.Quaternion().setFromRotationMatrix(M.clone().multiply(new THREE.Matrix4().makeRotationFromQuaternion(q)).multiply(X)),f=V(-Math.sin(o.yaw),0,-Math.cos(o.yaw)).applyMatrix4(M),h=t=>t&&{p:P(t.p),q:Q(t.q)},v=V(o.vx||0,0,o.vz||0).applyMatrix4(M);return {...o,eye:P(o.eye),q:Q(o.q),yaw:Math.atan2(-f.x,-f.z),hands:{left:h(o.hands?.right),right:h(o.hands?.left)},vx:v.x,vz:v.z,gunSide:-(o.gunSide||1)};}
/** A pose as 28 numbers, for sending to other players. */
export function packPose(o){const t=(h)=>h?[1,h.p.x,h.p.y,h.p.z,h.q.x,h.q.y,h.q.z,h.q.w]:[0,0,0,0,0,0,0,1];return Float32Array.from([o.eye.x,o.eye.y,o.eye.z,o.q.x,o.q.y,o.q.z,o.q.w,o.yaw,o.tall||1.65,o.vx||0,o.vz||0,o.gunSide||1,...t(o.hands?.left),...t(o.hands?.right)]);}
export function unpackPose(a){if(!a||a.length!==28||![...a].every(Number.isFinite))return null;const q=i=>new THREE.Quaternion(a[i],a[i+1],a[i+2],a[i+3]).normalize(),h=i=>a[i]?{p:V(a[i+1],a[i+2],a[i+3]),q:q(i+4)}:null;return {eye:V(a[0],a[1],a[2]),q:q(3),yaw:a[7],tall:a[8],vx:a[9],vz:a[10],gunSide:a[11]<0?-1:1,hands:{left:h(12),right:h(20)}};}
