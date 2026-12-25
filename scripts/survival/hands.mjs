// Sculpts the player's bare hands for Backrooms: For Survival as distance fields, then bakes them to a light mesh with
// skin colour and normal textures.  node scripts/survival/hands.mjs   (needs Blender for the mesh reduction and unwrap)
import {Worker,isMainThread,workerData,parentPort} from 'node:worker_threads';
import {execFileSync} from 'node:child_process';
import fs from 'node:fs';import os from 'node:os';import path from 'node:path';import {fileURLToPath} from 'node:url';
const here=path.dirname(fileURLToPath(import.meta.url)),OUT=path.join(here,'../../playtest/games/backrooms-for-survival/'),TS=1024;
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix=(a,b,t)=>a+(b-a)*t,mix3=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t),mix(a[2],b[2],t)],cl=(x,a=0,b=1)=>x<a?a:x>b?b:x,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x);},gs=(x,w)=>Math.exp(-x*x/(w*w)),orth=(n,u)=>nrm(add(n,u,-dot(n,u)));
const smin=(a,b,k)=>{const h=Math.max(k-Math.abs(a-b),0)/k;return Math.min(a,b)-h*h*k*.25;};
const hash=(x,y,z)=>{let h=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(z,1274126177)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296;};
const noise=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);x-=X;y-=Y;z-=Z;const f=t=>t*t*(3-2*t),a=f(x),b=f(y),c=f(z),h=(i,j,k)=>hash(X+i,Y+j,Z+k);return mix(mix(mix(h(0,0,0),h(1,0,0),a),mix(h(0,1,0),h(1,1,0),a),b),mix(mix(h(0,0,1),h(1,0,1),a),mix(h(0,1,1),h(1,1,1),a),b),c);};
const fbm=(p,s)=>noise(p[0]*s,p[1]*s,p[2]*s)*.55+noise(p[0]*s*2.1+7,p[1]*s*2.1,p[2]*s*2.1)*.3+noise(p[0]*s*4.3,p[1]*s*4.3+3,p[2]*s*4.3)*.15;
// Cell pattern: distance between the nearest two points, which gives the fine diamond relief of skin.
const cells=(x,y,z)=>{const X=Math.floor(x),Y=Math.floor(y),Z=Math.floor(z);let a=9,b=9;for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const q=hash(X+i,Y+j,Z+k),d=(X+i+q-x)**2+(Y+j+hash(Y+j,Z+k,X+i)-y)**2+(Z+k+hash(Z+k,X+i,Y+j)-z)**2;if(d<a){b=a;a=d;}else if(d<b)b=d;}return Math.sqrt(b)-Math.sqrt(a);};
// Rounded cone between two joints.
function cone(p,a,b,r1,r2){const bx=b[0]-a[0],by=b[1]-a[1],bz=b[2]-a[2],l2=bx*bx+by*by+bz*bz,rr=r1-r2,a2=l2-rr*rr,il=1/l2,px=p[0]-a[0],py=p[1]-a[1],pz=p[2]-a[2],y=px*bx+py*by+pz*bz,z=y-l2,qx=px*l2-bx*y,qy=py*l2-by*y,qz=pz*l2-bz*y,x2=qx*qx+qy*qy+qz*qz,y2=y*y*l2,z2=z*z*l2,k=Math.sign(rr)*rr*rr*x2;
 if(Math.sign(z)*a2*z2>k)return Math.sqrt(x2+z2)*il-r2;if(Math.sign(y)*a2*y2<k)return Math.sqrt(x2+y2)*il-r1;return(Math.sqrt(x2*a2*il)+y*rr)*il-r1;}
const ell=(p,c,u,v,w,r)=>{const d=sub(p,c),a=dot(d,u)/r[0],b=dot(d,v)/r[1],e=dot(d,w)/r[2],k0=Math.hypot(a,b,e),k1=Math.hypot(a/r[0],b/r[1],e/r[2]);return k1<1e-9?-Math.min(...r):k0*(k0-1)/k1;};
const mm=a=>a.map(v=>v/1000);
const R=[mm([10.4,9.1,7.9,6.6]),mm([10.6,9.3,8.1,6.9]),mm([10,8.7,7.6,6.4]),mm([8.9,7.6,6.7,5.6])],L=[mm([45,26,16.5]),mm([49,30,17.5]),mm([45,28,17]),mm([36,21,14])];
// ---- the two poses ----
function grip(){ // right hand round the flashlight, which lies along z with radius 18 mm
 const C=.0180,fingers=[];const z0=[.004,.0245,.0440,.0610],a0=[-.60,-.66,-.70,-.66],pitch=[-.10,-.05,.02,.10];
 for(let k=0;k<4;k++){const r=R[k],l=L[k],d=[C+(r[0]+r[1])/2-.0008,C+(r[1]+r[2])/2-.0008,C+(r[2]+r[3])/2-.0010],pts=[],pt=(al,di,t)=>[Math.cos(al)*di+Math.sin(al)*t,Math.sin(al)*di-Math.cos(al)*t];
  let al=a0[k],a=l[1]*.56,s=0;const push=(q,arc)=>pts.push([q[0],q[1],z0[k]+pitch[k]*arc]);push(pt(al,d[0],-(l[0]-a)),0);s=l[0];push(pt(al,d[0],a),s);
  const rho=Math.hypot(d[0],a),a2=Math.sqrt(Math.max(rho*rho-d[1]*d[1],1e-8));al-=Math.atan(a/d[0])+Math.atan(a2/d[1]);const b=l[1]-a2;s+=l[1];push(pt(al,d[1],b),s);const rh=Math.hypot(d[1],b),b2=Math.sqrt(Math.max(rh*rh-d[2]*d[2],1e-8));al-=Math.atan(b/d[1])+Math.atan(b2/d[2]);s+=l[2];push(pt(al,d[2],l[2]-b2),s);
  fingers.push({pts,r,dors:pts.map((p,i)=>i?nrm([p[0],p[1],0]):nrm([.80,.60,.1]))});}
 const W=[.088,-.062,.078];
 return{name:'grip',W,fingers,back:nrm([.80,.58,.12]),elbow:[.150,-.290,.330],
  thumb:{pts:[[.072,-.020,.056],[.0405,.0165,.0270],[.0165,.0288,-.0010],[.0030,.0272,-.0215]],r:mm([13.5,11.2,10.0,8.0]),dors:[[.62,.76,.15],[.55,.82,.1],[.28,.96,.05],[.10,.99,-.08]].map(nrm)},
  obj:p=>{const q=Math.hypot(p[0],p[1]);return p[2]<-.045?Math.max(q-.0285,Math.abs(p[2]+.08)-.035):Math.max(q-C,Math.abs(p[2]-.02)-.075);},lo:[-.05,-.29,-.055],hi:[.185,.07,.35]};}
function hold(){ // left hand behind the compass, whose dial faces +y with the ring towards -z
 const t=.56,e=[Math.cos(t),0,-Math.sin(t)],f=[Math.sin(t),0,Math.cos(t)],q=mm([-29,-9.5,10,28.5]),fingers=[];
 for(let k=0;k<4;k++){const r=R[k],l=L[k],rim=Math.sqrt(.0495**2-q[k]**2),x3=rim+r[2]*.92,P=(s,y,z=0)=>[e[0]*s+f[0]*(q[k]+z),y,e[2]*s+f[2]*(q[k]+z)];
  const pip=[x3+.0002,-.0245-r[1]*.25],dip=[x3+.0030,pip[1]+l[1]*.985],tip=[x3-.0035,dip[1]+l[2]*.95],mcp=[pip[0]-l[0]*.985,pip[1]-l[0]*.15];
  fingers.push({pts:[P(...mcp),P(...pip),P(...dip),P(...tip,k===3?-.003:0)],r,dors:[[0,-1,0],nrm(add([0,-1,0],e,.85)),nrm(add([0,-.05,0],e)),nrm(add([0,.30,0],e))]});}
 return{name:'hold',W:[-.060,-.047,.058],fingers,back:nrm([-.1,-1,.05]),elbow:[-.165,-.140,.330],
  thumb:{pts:[[-.0560,-.036,.031],[-.0650,-.0155,-.004],[-.0560,.0125,-.0245],[-.0385,.0235,-.0325]],r:mm([13.5,11.2,10,8]),dors:[[-.95,.1,-.2],[-.92,.32,-.2],[-.62,.75,-.25],[-.30,.93,-.2]].map(nrm)},
  obj:p=>Math.max(Math.hypot(p[0],p[2])-.0493,Math.abs(p[1]+.001)-.0172),lo:[-.20,-.175,-.075],hi:[.085,.05,.36]};}
// ---- anatomy shared by both ----
function build(P){
 const {W,back,elbow}=P,all=[...P.fingers,P.thumb],mc=P.fingers.map(f=>f.pts[0]),across=nrm(sub(mc[3],mc[0])),mid=mc.reduce((s,m)=>add(s,m,.25),[0,0,0]),along=nrm(sub(mid,W)),dor=orth(back,along),arm=nrm(sub(elbow,W)),aw=orth(across,arm),ad=orth(back,arm),wc=mc.map((m,k)=>add(add(W,across,mm([-13,-4.5,4.5,12])[k]),dor,.002));
 const segs=all.map((f,k)=>f.pts.slice(1).map((b,i)=>{const a=f.pts[i],u=nrm(sub(b,a));return{a,b,u,l:len(sub(b,a)),r1:f.r[i],r2:f.r[i+1],n:orth(mix3(f.dors[i],f.dors[i+1],.5),u)};}).map(s=>({...s,s:cross(s.u,s.n)})));
 const box=all.map((f,k)=>{const c=f.pts.reduce((s,p)=>add(s,p,.25),[0,0,0]);return[c,Math.max(...f.pts.map((p,i)=>len(sub(p,c))+f.r[i]))+.004];});
 const nails=segs.map((s,k)=>{const d=s[2],w=mm([5.6,5.9,5.4,4.5,7.2])[k],h=d.r2*.98,cu=1.30*w;return{d,w,h,cu,u0:d.l-mm([6.4,6.8,6.4,5.2,8.0])[k],u1:d.l+d.r2*.60};});
 const loc=(p,s)=>{const q=sub(p,s.a);return[dot(q,s.u),dot(q,s.s),dot(q,s.n)];};
 function nail(p,k){const N=nails[k],[u,s,n]=loc(p,N.d),nc=N.h-N.cu-(u-N.u0)*.05-Math.max(0,u-N.d.l)**2*42,q=Math.hypot(s,n-nc)-N.cu,shell=q-.00035,cu=(N.u0+N.u1)/2,hu=(N.u1-N.u0)/2,rr=N.w*.62,a=Math.abs(u-cu)-hu+rr,b=Math.abs(s)-N.w+rr,e=Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(Math.max(a,b),0)-rr;return[Math.max(shell,e,-n),e,u-N.u0,(N.u1-u)];}
 function finger(p,k){const S=segs[k],b=box[k],far=len(sub(p,b[0]))-b[1];if(far>.02)return far;
  let d=cone(p,S[0].a,S[0].b,S[0].r1,S[0].r2);d=smin(d,cone(p,S[1].a,S[1].b,S[1].r1,S[1].r2),.0035);
  const D=S[2],o=k===4?.0024:.0014;for(const q of[-1,1])d=smin(d,cone(p,add(D.a,D.s,q*o*.6),add(D.b,D.s,q*o),D.r1*.97,D.r2*.95),.004);
  // Soft pad under the tip, and the fleshy underside of the other two bones.
  d=smin(d,ell(p,add(add(D.a,D.u,D.l*.62),D.n,-D.r2*.32),D.u,D.s,D.n,[D.r2*1.35,D.r2*.95,D.r2*.82]),.004);
  if(k<4){d=smin(d,ell(p,add(add(S[0].a,S[0].u,S[0].l*.5),S[0].n,-.0032),S[0].u,S[0].s,S[0].n,[S[0].l*.42,S[0].r1*.86,S[0].r1*.80]),.006);d=smin(d,ell(p,add(add(S[1].a,S[1].u,S[1].l*.5),S[1].n,-.0020),S[1].u,S[1].s,S[1].n,[S[1].l*.40,S[1].r1*.86,S[1].r1*.82]),.005);}
  // Knuckle over the middle joint.
  d=smin(d,ell(p,add(S[1].a,nrm(add(S[0].n,S[1].n)),.0016),nrm(add(S[0].u,S[1].u)),S[1].s,nrm(add(S[0].n,S[1].n)),[S[1].r1*.95,S[1].r1*.88,S[1].r1*.90]),.004);
  return d;}
 const palmar=v=>add(v,dor,-1),T=P.thumb.pts;
 function palm(p){let d=1;
  for(let k=0;k<4;k++){d=smin(d,cone(p,wc[k],mc[k],.0105,mm([10.8,11,10.4,9.4])[k]),.009);d=smin(d,cone(p,add(wc[k],dor,-.008),add(mix3(wc[k],mc[k],.93),dor,-.0065),.0095,.0088),.010);}
  // Knuckle heads.
  for(let k=0;k<4;k++){const h=add(mc[k],P.fingers[k].dors[0],mm([2.6,3.2,2.4,1.8])[k]);d=smin(d,len(sub(p,h))-mm([9.2,9.6,8.8,7.8])[k],.006);}
  // Heel of the hand on the little finger side, the ball of the thumb, and the web between thumb and first finger.
  d=smin(d,cone(p,add(add(W,across,.013),dor,-.011),add(mix3(wc[3],mc[3],.62),dor,-.010),.0125,.0100),.012);
  d=smin(d,cone(p,add(add(W,across,-.011),dor,-.010),mix3(T[0],T[1],.72),.0135,.0125),.014);d=smin(d,cone(p,mix3(T[0],T[1],.45),mix3(wc[0],mc[0],.62),.0085,.0090),.018);
  // Wrist and forearm: two bones side by side, and the muscle further up.
  const e=add(W,arm,.30);for(const q of[-1,1]){d=smin(d,cone(p,add(W,aw,q*.0115),add(add(W,arm,.055),aw,q*.0105),.0178,.0172),.014);d=smin(d,cone(p,add(add(W,arm,.055),aw,q*.0105),add(e,aw,q*.017),.0172,.034),.012);}
  d=smin(d,len(sub(p,add(add(add(W,arm,.016),aw,.0175),ad,.0080)))-.0100,.010);
  return d;}
 const tendons=mc.map((m,k)=>[add(m,P.fingers[k].dors[0],mm([11.5,12,11,9.6])[k]),add(wc[k],dor,.0108)]);
 const onBack=(k,t,o=0)=>{const a=mix3(mc[Math.floor(k)],mc[Math.min(3,Math.floor(k)+1)],k%1),b=mix3(wc[Math.floor(k)],wc[Math.min(3,Math.floor(k)+1)],k%1);return add(mix3(a,b,t),dor,.0112+o);};
 const veins=[[onBack(.5,.05),onBack(.62,.3),onBack(1.2,.52),onBack(1.35,.8),add(add(W,arm,.02),ad,.0195),add(add(add(W,arm,.075),aw,-.006),ad,.021),add(add(add(W,arm,.16),aw,.004),ad,.027)],[onBack(1.5,.08),onBack(1.62,.3),onBack(1.2,.52)],[onBack(2.5,.06),onBack(2.42,.34),onBack(2.0,.62),onBack(1.35,.8)],[onBack(2.42,.34),onBack(2.9,.66),add(add(add(W,arm,.03),aw,.012),ad,.017),add(add(add(W,arm,.11),aw,.013),ad,.021)],[onBack(.62,.3),onBack(.1,.55),add(add(add(W,arm,.012),aw,-.016),ad,.014),add(add(add(W,arm,.075),aw,-.006),ad,.021)]];
 const seg=(p,a,b)=>{const u=sub(b,a),t=cl(dot(sub(p,a),u)/dot(u,u));return[len(sub(p,add(a,u,t))),t];};
 const vein=p=>{let m=1;const w=[p[0]+(noise(p[0]*90,p[1]*90,p[2]*90)-.5)*.006,p[1]+(noise(p[1]*90+5,p[2]*90,p[0]*90)-.5)*.006,p[2]+(noise(p[2]*90+9,p[0]*90,p[1]*90)-.5)*.006];for(const v of veins)for(let i=0;i<v.length-1;i++)m=Math.min(m,seg(w,v[i],v[i+1])[0]);return gs(Math.max(0,m-.0008),.0021);};
 // Whole hand without fine detail: used for the mesh.
 function base(p){const D=palm(p);let d=D;const F=[];for(let k=0;k<5;k++)F.push(finger(p,k));for(let k=0;k<5;k++){let f=Math.abs(D-F[k])<.03?smin(D,F[k],k===4?.011:.0085):Math.min(D,F[k]);d=smin(d,f,.0009);}
  if(d<.006){for(let k=0;k<5;k++)if(F[k]<.005)d=Math.min(d,nail(p,k)[0]);d=Math.max(d,-(P.obj(p)));}return d;}
 // Lines across a joint. Dorsal ones are many and shallow, the ones on the inside few and deep.
 function creases(p){let h=0;
  for(let k=0;k<5;k++){const f=all[k];if(len(sub(p,box[k][0]))>box[k][1]+.004)continue;for(const j of k===4?[1,2]:[1,2]){const A=segs[k][j-1],B=segs[k][j],q=sub(p,f.pts[j]),r=f.r[j];if(len(q)>r*2.1)continue;const u=nrm(add(A.u,B.u)),n=orth(add(A.n,B.n),u),s=cross(u,n),x=dot(q,u),y=dot(q,s),z=dot(q,n),a=z/(Math.hypot(y,z)||1),wob=(noise(p[0]*700,p[1]*700,p[2]*700)-.5)*.0011+(noise(p[0]*260,p[1]*260,p[2]*260)-.5)*.0012;
    if(a>0){const X=x*(1+.35*(y/r)**2)+wob,m=ss(.15,.75,a);for(const[o,am,w]of j===1?[[-5.4,.10,.42],[-3.7,.17,.42],[-2.1,.22,.45],[-.5,.24,.5],[1.1,.23,.45],[2.7,.18,.42],[4.4,.11,.4]]:[[-2.4,.13,.38],[-.9,.19,.42],[.6,.18,.40],[2.1,.11,.36]])h-=am*.001*m*gs(X-o*.001,w*.001);h+=.00012*m*gs(x,.006)*(noise(p[0]*900,p[1]*900,p[2]*900)-.5)*2;}
    else{const m=ss(.1,.7,-a);for(const[o,am,w]of j===1?[[-1.2,.42,.55],[1.3,.34,.5]]:[[0,.42,.55]])h-=am*.001*m*gs(x+wob-o*.001,w*.001);}}}
  return h;}
 function relief(p,N){ // small raised and sunken detail, in metres
  let h=creases(p);const back=ss(-.1,.5,dot(N,dor)),fa=seg(p,W,elbow);
  for(let k=0;k<4;k++){const[d,t]=seg(p,...tendons[k]);h+=.00085*gs(d,.0036)*ss(.0,.12,t)*(1-ss(.72,1,t))*back;}
  // Hollows between the knuckles.
  for(let k=0;k<3;k++){const c=add(mix3(mc[k],mc[k+1],.5),dor,.010);h-=.0009*gs(len(sub(p,c)),.0058)*back;}
  h+=.00062*vein(p)*ss(-.05,.4,dot(N,ss(.004,.02,dot(sub(p,W),arm))>.5?ad:dor));
  // Bunched skin at the wrist and round the web of the thumb.
  const w=dot(sub(p,W),arm)+(noise(p[0]*180,p[1]*180,p[2]*180)-.5)*.004;for(const[o,a]of[[-.006,.20],[-.001,.28],[.005,.16]])h-=a*.001*gs(w-o,.0007)*(1-ss(.2,.7,back)*.6);
  h+=(fbm(p,320)-.5)*.00030;h-=.000055*(1-ss(.04,.30,cells(p[0]*820,p[1]*820,p[2]*820)));h-=.00007*(1-ss(.03,.24,cells(p[0]*330+wobble(p),p[1]*330,p[2]*330)));
  return h;}
 const wobble=p=>noise(p[0]*400,p[1]*400,p[2]*400)*.6;
 const which=p=>{let b=[9,0];for(let k=0;k<5;k++){const n=nail(p,k);if(n[0]<b[0])b=[n[0],k,n];}return b;};
 function skin(p,N){ // [colour in sRGB 0..1, roughness]
  const n1=fbm(p,60),n2=fbm(p,210),n3=noise(p[0]*1300,p[1]*1300,p[2]*1300),pal=ss(-.15,.55,-dot(N,dor))*(1-ss(.0,.03,dot(sub(p,W),arm)));
  let c=mix3([.775,.575,.462],[.815,.610,.505],n1);c=mix3(c,[.835,.590,.500],pal*.6);let red=0;
  for(let k=0;k<5;k++){const S=segs[k],f=all[k];red+=.55*gs(len(sub(p,add(f.pts[3],S[2].n,-.001))),.0125);for(const j of[1,2])red+=(j===1?.55:.38)*gs(len(sub(p,add(f.pts[j],nrm(add(S[j-1].n,S[j].n)),f.r[j]))),.0068);if(k<4)red+=.42*gs(len(sub(p,add(mc[k],f.dors[0],.012))),.0085);}
  red=cl(red+(n2-.5)*.75+pal*.12,0,1);c=mix3(c,[.800,.440,.365],red*.52);
  const v=vein(p)*ss(-.05,.4,dot(N,dor));c=mix3(c,[.560,.520,.500],v*.30);
  c=mix3(c,[.610,.400,.300],ss(.80,.87,noise(p[0]*420+3,p[1]*420,p[2]*420))*.16*(1-pal));c=c.map(q=>q*(.965+.07*n3));
  const h=creases(p);c=mix3(c,[.560,.300,.235],cl(-h/.00035)*.42);let r=.47+.10*(n2-.5)-.05*pal;
  const[nd,k,q]=which(p);if(nd<.0011&&q[1]<.0012){const inside=ss(.0002,-.0002,q[1]);
   const N0=nails[k],s=loc(p,N0.d)[1]/N0.w,edge=ss(.0019,.0014,q[3]-.0002+s*s*.0009),lun=ss(.0034,.0024,q[2]+s*s*.0032);let e=mix3([.850,.600,.535],[.875,.655,.590],n2);e=mix3(e,[.905,.765,.710],lun*.65);e=mix3(e,[.900,.860,.780],edge*.9);e=e.map(v=>v*(.985+.03*Math.sin(s*46)*n3));
   c=mix3(mix3(c,[.640,.360,.300],.42*ss(.0012,.0003,q[1])),e,inside);r=mix(r,.24,inside);}
  return[c,r];}
 return{...P,base,relief,skin,which,nail};}
const POSES=[grip,hold],grad=(f,p,e)=>nrm([f([p[0]+e,p[1],p[2]])-f([p[0]-e,p[1],p[2]]),f([p[0],p[1]+e,p[2]])-f([p[0],p[1]-e,p[2]]),f([p[0],p[1],p[2]+e])-f([p[0],p[1],p[2]-e])]);
// ---- surface nets on a 1.2 mm grid, skipping empty blocks ----
function sculpt(H,h=.0012){const n=[0,1,2].map(k=>Math.ceil((H.hi[k]-H.lo[k])/h)+1),g=new Float32Array(n[0]*n[1]*n[2]).fill(1),B=8,at=(x,y,z)=>(z*n[1]+y)*n[0]+x,P=(x,y,z)=>[H.lo[0]+x*h,H.lo[1]+y*h,H.lo[2]+z*h];
 for(let z=0;z<n[2];z+=B)for(let y=0;y<n[1];y+=B)for(let x=0;x<n[0];x+=B){const c=H.base(P(x+B/2,y+B/2,z+B/2));if(Math.abs(c)>B*h*1.3+.004){if(c<0)for(let k=z;k<Math.min(z+B,n[2]);k++)for(let j=y;j<Math.min(y+B,n[1]);j++)for(let i=x;i<Math.min(x+B,n[0]);i++)g[at(i,j,k)]=-1;continue;}for(let k=z;k<Math.min(z+B,n[2]);k++)for(let j=y;j<Math.min(y+B,n[1]);j++)for(let i=x;i<Math.min(x+B,n[0]);i++)g[at(i,j,k)]=H.base(P(i,j,k));}
 const id=new Int32Array(g.length).fill(-1),v=[],q=[];const C=[0,1,2,3,4,5,6,7].map(i=>[i&1,i>>1&1,i>>2]),E=[];for(let a=0;a<8;a++)for(const b of[1,2,4])if(!(a&b))E.push([a,a|b]);
 for(let z=0;z<n[2]-1;z++)for(let y=0;y<n[1]-1;y++)for(let x=0;x<n[0]-1;x++){const d=C.map(c=>g[at(x+c[0],y+c[1],z+c[2])]);let m=0;for(let i=0;i<8;i++)if(d[i]<0)m|=1<<i;if(!m||m===255)continue;let s=[0,0,0],k=0;for(const[a,b]of E)if((d[a]<0)!==(d[b]<0)){const t=d[a]/(d[a]-d[b]);for(let c=0;c<3;c++)s[c]+=mix(C[a][c],C[b][c],t);k++;}id[at(x,y,z)]=v.length;v.push(P(x+s[0]/k,y+s[1]/k,z+s[2]/k));}
 const S=[1,n[0],n[0]*n[1]];for(let z=1;z<n[2]-1;z++)for(let y=1;y<n[1]-1;y++)for(let x=1;x<n[0]-1;x++){const i=at(x,y,z);for(let a=0;a<3;a++){const b=(a+1)%3,c=(a+2)%3;if((g[i]<0)===(g[i+S[a]]<0))continue;const f=[id[i],id[i-S[b]],id[i-S[b]-S[c]],id[i-S[c]]];if(f.some(k=>k<0))continue;q.push(g[i]<0?f:f.reverse());}}
 return{v,q};}
if(!isMainThread){const{pose,job}=workerData,H=build(POSES[pose]());
 if(job==='sculpt'){const m=sculpt(H);m.w=H.W;m.arm=nrm(sub(H.elbow,H.W));parentPort.postMessage(m);}
 else{const{pos,row0,row1,shared}=workerData,W=TS,out=new Uint8Array(shared),P=new Float32Array(pos);
  for(let y=row0;y<row1;y++)for(let x=0;x<W;x++){const i=y*W+x;if(!P[i*4+3])continue;let p=[P[i*4],P[i*4+1],P[i*4+2]];for(let k=0;k<3;k++){const d=H.base(p);if(Math.abs(d)<2e-6||Math.abs(d)>.004)break;p=add(p,grad(H.base,p,.0002),-d);}
   const N=grad(H.base,p,.00045),onNail=(()=>{const w=H.which(p);return w[0]<.0006&&w[2][1]<0;})();let n=N;
   // Bend the smooth normal by the slope of the fine relief.
   const t=nrm(Math.abs(N[1])<.9?cross([0,1,0],N):cross([1,0,0],N)),b=cross(N,t),e=.00016;if(!onNail){const g1=(H.relief(add(p,t,e),N)-H.relief(add(p,t,-e),N))/(2*e),g2=(H.relief(add(p,b,e),N)-H.relief(add(p,b,-e),N))/(2*e);n=nrm(add(add(N,t,-g1*1.15),b,-g2*1.15));}
   let ao=0,w=0;for(const[d,k]of[[.0025,1],[.006,.9],[.012,.7],[.024,.5]]){const q=add(p,N,d);ao+=k*cl(Math.min(H.base(q),H.obj(q))/d);w+=k;}ao=Math.pow(ao/w,1.15);
   const[c,r]=H.skin(p,N),o=i*8,tint=[1,.93+.07*ao,.90+.10*ao];for(let k=0;k<3;k++){out[o+k]=cl(c[k]*Math.pow(.20+.80*ao,.5)*tint[k])*255;out[o+4+k]=cl(n[k]*.5+.5)*255;}out[o+3]=cl(r)*255;out[o+7]=255;}
  parentPort.postMessage(0);}
}else{
 const run=d=>new Promise((ok,no)=>{const w=new Worker(fileURLToPath(import.meta.url),{workerData:d});w.once('message',ok);w.once('error',no);}),sharp=(await import('sharp')).default,tmp=fs.mkdtempSync(path.join(os.tmpdir(),'hands-')),t0=performance.now();
 const base='C:/Program Files/Blender Foundation/',exe=process.env.BLENDER||base+fs.readdirSync(base).sort().pop()+'/blender.exe';
 const raw=await Promise.all(POSES.map((_,pose)=>run({pose,job:'sculpt'})));raw.forEach((m,i)=>{fs.writeFileSync(path.join(tmp,i+'.json'),JSON.stringify(m));console.log('sculpted',m.v.length,'points');});
 console.log(execFileSync(exe,['-b','--factory-startup','-P',path.join(here,'hands_uv.py'),'--',tmp,String(process.argv[2]||8500)],{encoding:'utf8'}).split('\n').filter(l=>/hand|Error|line/.test(l)).join('\n'));
 const parts=[],cores=Math.max(2,Math.min(16,os.cpus().length-2));
 for(let h=0;h<2;h++){const H=build(POSES[h]()),m=JSON.parse(fs.readFileSync(path.join(tmp,h+'.out.json'))),key=new Map(),V=[],I=[];m.t.forEach((t,f)=>t.forEach((vi,k)=>{const uv=m.uv[f][k],s=vi+':'+uv.map(q=>Math.round(q*65535));let i=key.get(s);if(i===undefined){i=V.length;key.set(s,i);V.push([m.v[vi],uv]);}I.push(i);}));
  // Snap the reduced mesh back to the sculpt, then find the place on the hand behind every texel.
  const pt=new Map();for(const v of V){const k=v[0].join();let q=pt.get(k);if(!q){let p=v[0];for(let j=0;j<3;j++){const d=H.base(p);if(Math.abs(d)<.003)p=add(p,grad(H.base,p,.0004),-d);}q=[p,grad(H.base,p,.0010)];pt.set(k,q);}v[2]=q[0];v[3]=q[1];}
  const P=new Float32Array(new SharedArrayBuffer(TS*TS*16)),PAD=0;for(let f=0;f<I.length;f+=3){const[a,b,c]=[0,1,2].map(k=>V[I[f+k]]),A=a[1].map(q=>q*TS),B=b[1].map(q=>q*TS),C=c[1].map(q=>q*TS),ar=(B[0]-A[0])*(C[1]-A[1])-(B[1]-A[1])*(C[0]-A[0]);if(Math.abs(ar)<1e-9)continue;for(let y=Math.max(0,Math.floor(Math.min(A[1],B[1],C[1])-1));y<=Math.min(TS-1,Math.max(A[1],B[1],C[1])+1);y++)for(let x=Math.max(0,Math.floor(Math.min(A[0],B[0],C[0])-1));x<=Math.min(TS-1,Math.max(A[0],B[0],C[0])+1);x++){const X=x+.5,Y=y+.5,w1=((X-A[0])*(C[1]-A[1])-(Y-A[1])*(C[0]-A[0]))/ar,w2=((B[0]-A[0])*(Y-A[1])-(B[1]-A[1])*(X-A[0]))/ar,w0=1-w1-w2,sl=1.2/Math.sqrt(Math.abs(ar));if(w0<-sl||w1<-sl||w2<-sl)continue;const i=(y*TS+x)*4,inside=w0>=0&&w1>=0&&w2>=0;if(P[i+3]===2||(P[i+3]&&!inside))continue;for(let k=0;k<3;k++)P[i+k]=w0*a[2][k]+w1*b[2][k]+w2*c[2][k];P[i+3]=inside?2:1;}}
  const shared=new SharedArrayBuffer(TS*TS*8),rows=8;let next=0;await Promise.all(Array.from({length:cores},(_,i)=>run({pose:h,job:'bake',pos:P.buffer,row0:Math.floor(TS*i/cores),row1:Math.floor(TS*(i+1)/cores),shared})));
  // Spread the edge texels outwards so filtering never picks up empty space.
  const O=Buffer.from(new Uint8Array(shared)),done=new Uint8Array(TS*TS);for(let i=0;i<TS*TS;i++)done[i]=P[i*4+3]?1:0;for(let r=0;r<12;r++){const nx=[];for(let y=0;y<TS;y++)for(let x=0;x<TS;x++){const i=y*TS+x;if(done[i])continue;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=TS||Y>=TS||!done[Y*TS+X])continue;O.copy(O,i*8,(Y*TS+X)*8,(Y*TS+X)*8+8);nx.push(i);break;}}for(const i of nx)done[i]=1;}
  const C=Buffer.alloc(TS*TS*4),Nn=Buffer.alloc(TS*TS*3);let used=0;for(let i=0;i<TS*TS;i++){if(P[i*4+3])used++;if(!done[i]){C.set([200,150,125,120],i*4);Nn.set([128,128,255],i*3);continue;}O.copy(C,i*4,i*8,i*8+4);O.copy(Nn,i*3,i*8+4,i*8+7);}
  const nm=H.name;const a=await sharp(C,{raw:{width:TS,height:TS,channels:4}}).webp({quality:86,alphaQuality:60,effort:5}).toFile(OUT+`hand-${nm}.webp`),b=await sharp(Nn,{raw:{width:TS,height:TS,channels:3}}).webp({quality:80,effort:5,smartSubsample:true}).toFile(OUT+`hand-${nm}-n.webp`);
  // Mesh: 16-bit position in the pose's box, normal, 16-bit texture position.
  const buf=Buffer.alloc(8+V.length*14+I.length*2);buf.writeUInt32LE(V.length,0);buf.writeUInt32LE(I.length,4);const lo=[-.25,-.35,-.15],sz=.6;V.forEach((v,i)=>{const o=8+i*14;for(let k=0;k<3;k++){buf.writeUInt16LE(Math.round((v[2][k]-lo[k])/sz*65535),o+k*2);buf.writeInt8(Math.round(v[3][k]*127),o+6+k);}for(let k=0;k<2;k++)buf.writeUInt16LE(cl(Math.round(v[1][k]*65535),0,65535),o+10+k*2);});I.forEach((q,i)=>buf.writeUInt16LE(q,8+V.length*14+i*2));fs.writeFileSync(OUT+`hand-${nm}.bin`,buf);
  console.log(nm,V.length,'vertices',I.length/3,'triangles, texture',Math.round(used/TS/TS*100)+'% used,',a.size,b.size,buf.length,'bytes',((performance.now()-t0)/1000).toFixed(1)+'s');}
 fs.rmSync(tmp,{recursive:true});}
