// The Ballast: a tall thing knotted together from the building's own wiring, with a failing
// fluorescent filament where its face should be. Built, posed and stepped entirely in code.
import {Mesh,I,mul,mv,rx,ry,rz} from './mesh.js';
import {rng} from './map.js';
const J=[[0,1.42,0],[0,1.56,0],[0,1.80,0],[0,2.08,0],[0,2.22,.01], [.12,1.40,0],[.12,.74,0],[.12,.09,0], [-.12,1.40,0],[-.12,.74,0],[-.12,.09,0],
 [.23,2.03,0],[.23,1.45,0],[.23,.85,0], [-.23,2.03,0],[-.23,1.45,0],[-.23,.85,0], [.23,.74,0],[-.23,.74,0],[0,2.24,.03]];
export const BONES=J.length;
const lerp=(a,b,t)=>a+(b-a)*t,cl=(v,a,b)=>Math.max(a,Math.min(b,v)),sm=t=>t*t*(3-2*t);
export function buildCreature(){
 const m=new Mesh(),R=rng(41),r=(a,b)=>a+(b-a)*R(),TAU=Math.PI*2;
 const tone=()=>{const q=R();return q<.70?[r(14,24),r(12,20),r(10,17)]:q<.80?[74,26,18]:q<.88?[92,66,26]:q<.94?[40,46,44]:[58,46,32];};
 // Weight along a chain of joints, blended around each joint.
 const chain=(ids,y,span=.09)=>{for(let k=ids.length-1;k>0;k--){const jy=J[ids[k]][1];if(y<jy-span)return{a:ids[k],b:ids[k],w:0};if(y<jy+span)return{a:ids[k-1],b:ids[k],w:sm((jy+span-y)/(2*span))};}return{a:ids[0],b:ids[0],w:0};};
 const strand=(n,f,rad,ids,sides=5,over)=>{const p=[];for(let k=0;k<=n;k++)p.push(f(k/n));m.set({c:tone().map(Math.round),r:r(.22,.5),glow:0,surf:0,ao:r(.65,1),sway:0});m.at().tube(p,t=>rad*(.8+.35*Math.sin(t*9+rad*900)),sides,(t,k)=>({...(ids?chain(ids,p[k][1]):{}),...over?.(t)}));};
 // Limbs: a dense core with cables wound around it, pinched at the joints.
 const limb=(x,y0,y1,ids,count,prof,twist)=>{
  for(let q=0;q<count;q++){const a0=q/count*TAU+r(-.2,.2),tw=twist*r(.5,1.4)*(R()<.3?-1:1),k=r(.72,1.12),ph=r(0,9),thin=r(.0045,.0095);
   strand(26,t=>{const y=lerp(y0,y1,t),R0=prof(t)*k*(1+.16*Math.sin(t*17+ph)),a=a0+tw*t+.3*Math.sin(t*6+ph);return[x+Math.cos(a)*R0,y,Math.sin(a)*R0*.92];},thin,ids);}
  m.set({c:[9,8,7],r:.6,ao:.5});const p=[];for(let k=0;k<=16;k++)p.push([x,lerp(y0,y1,k/16),0]);m.at().tube(p,t=>prof(t)*.72,7,(t,k)=>chain(ids,p[k][1]));};
 const pinch=(t,c,w)=>1-.38*Math.exp(-((t-c)**2)/w);
 for(const s of[0,1]){const x=s?-1:1,L=s?[0,8,9,10]:[0,5,6,7],A=s?[2,14,15,16]:[2,11,12,13],H=s?16:13,F=s?18:17,ft=s?10:7;
  limb(x*.12,1.47,.09,L,15,t=>sm(cl(t*7+.12,0,1))*(.074-.036*t+.014*Math.exp(-((t-.62)**2)/.01))*pinch(t,.54,.002),3.2);
  limb(x*.23,2.075,.83,A,13,t=>sm(cl(t*8+.10,0,1))*(.052-.024*t+.010*Math.exp(-((t-.60)**2)/.012))*pinch(t,.5,.002),3.6);
  // Zip ties and tape hold the joints together.
  for(const[y,j,q]of[[.80,.047,L],[.69,.05,L],[.15,.036,L],[1.50,.038,A],[1.40,.038,A],[.90,.026,A]]){const c=chain(q,y);m.set({c:R()<.5?[205,200,180]:[150,34,24],r:.35,ao:1,...c}).at(mv(x*(q===L?.12:.23),y,0)).lathe([[-.004,j],[-.004,j+.004],[.004,j+.004],[.004,j]],14,false);m.box(j+.004,0,0,.012,.012,.010,.002);}
  // Feet: splayed cable toes. Hands: long hooked fingers ending in bare copper.
  for(let q=0;q<5;q++){const a=(q-2)*.30,l=r(.15,.21);strand(8,t=>[x*.12+Math.sin(a)*l*t+(q-2)*.012,.09-.082*Math.sin(Math.min(1,t*1.5)*1.57)+.022*Math.sin(t*3.14),Math.cos(a)*l*t-.02],.0115-.0008*q,null,6,t=>({a:ft,b:ft,w:0}));}
  strand(6,t=>[x*.12,.09-.082*t,-.02-.07*t],.012,null,6,()=>({a:ft,b:ft,w:0}));
  for(let q=0;q<5;q++){const th=q===4,a=th?1.1:(q-1.5)*.17,l=th?.17:r(.27,.33);const pt=t=>[x*.23+(th?-x*.02:0)+(q-1.5)*.016*(th?0:1),.86-l*t*(th?.8:1)-(th?.02:0),(th?.02+l*.6*t:Math.sin(a)*l*t*.6)+.05*t*t];
   for(let e=0;e<2;e++)strand(12,t=>{const p=pt(t*.93);return[p[0]+Math.cos(t*9+e*3.14)*.006*(1-t),p[1],p[2]+Math.sin(t*9+e*3.14)*.006*(1-t)];},e?.0055:.0078,null,5,t=>({a:H,b:F,w:cl((t-.3)*3,0,1)}));
   const e0=pt(.92),e1=pt(1.08);m.set({c:[196,120,66],r:.25,ao:1,a:F,b:F,w:0}).at().tube([e0,[(e0[0]+e1[0])/2,(e0[1]+e1[1])/2,(e0[2]+e1[2])/2+.004],e1],t=>.0042*(1-t*.85),5);}
  // Shoulders.
  for(let q=0;q<9;q++){const o=r(-.05,.05),u=r(-.05,.06);strand(14,t=>{const a=t*Math.PI;return[x*lerp(.03,.25,t),2.02+u+.06*Math.sin(a)+(t>.8?-(t-.8)*.4:0),o+Math.sin(a)*o];},r(.005,.010),null,5,t=>({a:2,b:s?14:11,w:cl((t-.6)*2.5,0,1)}));}}
 // Pelvis: a knotted bowl that the legs hang from.
 for(let q=0;q<26;q++){const s=q%2?-1:1,a0=r(0,TAU),k=r(.7,1.1),dp=r(.03,.12);strand(16,t=>{const a=a0+t*2.6*s;return[Math.cos(a)*(.075+.075*Math.sin(t*3.14))*k,lerp(1.56,1.37,t)-dp*Math.sin(t*3.14)*Math.abs(Math.cos(a)),Math.sin(a)*(.055+.035*Math.sin(t*3.14))*k];},r(.005,.0095),null,5,t=>({a:0,b:1,w:cl(1-t*3,0,1)}));}
 for(const s of[-1,1])for(let q=0;q<10;q++){const a=q/10*TAU;strand(12,t=>[s*lerp(.03,.125+Math.cos(a)*.062,sm(t)),lerp(1.50+Math.sin(a)*.03,1.26,t),Math.sin(a)*.062*(.5+.5*t)],r(.006,.0095),null,5,t=>({a:0,b:s>0?5:8,w:sm(cl((t-.35)*2,0,1))}));}
 // Torso: ribs of heavy cable around an open chest.
 const S=[0,1,2,3],w=y=>{const t=(y-1.38)/.72;return[.075+.105*Math.sin(cl(t,0,1)**1.25*2.75),.06+.072*Math.sin(cl(t,0,1)**1.2*2.7)];};
 for(let q=0;q<9;q++){const y=1.60+q*.052,g=r(.35,.55);strand(26,t=>{const a=Math.PI/2+g+t*(TAU-2*g),[X,Z]=w(y);return[Math.cos(a)*X*1.04,y-.045*Math.sin(a)+.01*Math.sin(t*20+q),Math.sin(a)*Z*1.08];},r(.009,.0125),S,6);}
 for(let q=0;q<30;q++){const a0=r(0,TAU),tw=r(-1.1,1.1),k=r(.78,1.1),ph=r(0,9);strand(24,t=>{const y=lerp(1.36,2.10,t),[X,Z]=w(y),a=a0+tw*t+.25*Math.sin(t*8+ph);return[Math.cos(a)*X*k,y,Math.sin(a)*Z*k];},r(.0045,.0085),S);}
 for(let q=0;q<7;q++){const a0=q/7*TAU;strand(18,t=>{const a=a0+t*5;return[Math.cos(a)*.024,lerp(1.40,2.24,t),Math.sin(a)*.024-.045];},.0105,S,6);}
 for(let q=0;q<16;q++){const a0=q/16*TAU;strand(10,t=>{const a=a0+t*1.6,R0=.042+.012*Math.sin(t*3.1)+(1-t)*.03;return[Math.cos(a)*R0,lerp(2.03,2.27,t),Math.sin(a)*R0];},r(.004,.007),[2,3,4]);}
 // Head: a hollow cage, torn open at the front.
 const hx=.098,hy=.165,hz=.118,cy=2.40;const HD={a:4,b:4,w:0};
 for(let q=0;q<34;q++){const a=.62+q/33*(TAU-1.24)+Math.PI/2,ph=r(0,9),k=r(.93,1.07);strand(20,t=>{const p=t*2.95+.12,b=a+.18*Math.sin(t*5+ph);return[Math.cos(b)*Math.sin(p)*hx*k,cy-Math.cos(p)*hy*k*-1*-1,Math.sin(b)*Math.sin(p)*hz*k];},r(.0045,.0085),null,5,()=>HD);}
 for(let q=0;q<9;q++){const y=r(-.12,.14),tl=r(-.4,.4),c=Math.sqrt(1-(y/hy)**2),g=r(.62,.95);strand(18,t=>{const a=Math.PI/2+g+t*(TAU-2*g);return[Math.cos(a)*hx*c*1.05,cy+y+tl*Math.sin(a)*.05,Math.sin(a)*hz*c*1.05];},r(.005,.008),null,5,()=>HD);}
 for(let q=0;q<4;q++){strand(30,t=>{const a=t*TAU+q,k=1+q*.10,lo=Math.sin(a)<0;return[Math.cos(a)*.052*k+.004*Math.sin(t*31+q),cy-.012+Math.sin(a)*.105*k,hz*.80-q*.012-.03*Math.cos(a)**2];},.0085-q*.0008,null,6,t=>({a:4,b:19,w:cl(-Math.sin(t*TAU+q)*1.6,0,1)}));}
 for(let q=0;q<22;q++){const a=q/22*TAU+r(-.08,.08),l=r(.02,.046),lo=cl(-Math.sin(a)*1.6,0,1),c=Math.cos(a),s=Math.sin(a);m.set({c:[190,132,82],r:.25,ao:1,a:4,b:19,w:lo}).at().tube([[c*.054,cy-.012+s*.107,hz*.80],[c*(.054-l*.4),cy-.012+s*(.107-l*.5),hz*.84],[c*(.054-l*.75),cy-.012+s*(.107-l),hz*.79]],t=>.0032*(1-t*.9),4);}
 m.set({c:[255,255,255],r:.2,glow:1,ao:1,...HD}).at().tube(Array.from({length:22},(_,k)=>[Math.cos(k*1.25)*.013,cy-.075+k*.0062,.012+Math.sin(k*1.25)*.013]),.0034,5);
 m.set({c:[120,112,96],glow:0,r:.3});for(const y of[-.092,.068])m.at(mv(0,cy+y,.012)).lathe([[-.008,.019],[.008,.019]],10);
 // Loose cables that trail and swing, some still wearing their plugs.
 const loose=(p0,l,bone,rad,plug)=>{const a=r(0,TAU),p=[];for(let k=0;k<=10;k++){const t=k/10;p.push([p0[0]+Math.cos(a)*.05*Math.sin(t*2.4),p0[1]+.03*Math.sin(t*3.1)-l*t*t*.9-l*.1*t,p0[2]+Math.sin(a)*.05*Math.sin(t*2.4)]);}
  m.set({c:tone().map(Math.round),r:.4,ao:1,a:bone,b:bone,w:0,sway:0}).at().tube(p,rad,5,t=>({sway:Math.min(1,t*l*1.5)}));const e=p[10];
  if(plug){m.set({c:[30,28,25],r:.4,sway:Math.min(1,l*1.5)}).at(mv(e[0],e[1]-.018,e[2])).box(0,0,0,.024,.036,.018,.004);m.set({c:[190,180,150],r:.2});for(const s of[-1,1])m.box(s*.006,-.026,0,.0025,.018,.006,.0006);}m.set({sway:0});};
 for(const x of[1,-1]){const A=x>0?12:15;for(let q=0;q<5;q++)loose([x*(.23+r(-.03,.03)),r(1.0,1.42),r(-.03,.03)],r(.18,.42),A,r(.004,.007),q<2);for(let q=0;q<2;q++)loose([x*.12,r(.95,1.3),-.05],r(.2,.4),x>0?5:8,.005,q===0);}
 for(let q=0;q<9;q++)loose([r(-.12,.12),r(1.62,2.02),-.10+r(-.02,.02)],r(.3,.65),2,r(.005,.009),q<3);
 for(let q=0;q<11;q++){const a=r(0,TAU);loose([Math.cos(a)*.06,cy+.10+r(0,.05),Math.sin(a)*.07-.03],r(.12,.34),4,r(.003,.006),false);}
 return m.pack();
}
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k],sub=(a,b)=>add(a,b,-1),len=a=>Math.hypot(a[0],a[1],a[2]),nrm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},crs=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const pt=(m,p)=>[m[0]*p[0]+m[3]*p[1]+m[6]*p[2]+m[9],m[1]*p[0]+m[4]*p[1]+m[7]*p[2]+m[10],m[2]*p[0]+m[5]*p[1]+m[8]*p[2]+m[11]];
const aim=(o,dir,fwd)=>{const y=nrm([-dir[0],-dir[1],-dir[2]]),x=nrm(crs(y,fwd)),z=crs(x,y);return[...x,...y,...z,...o];};
function ik(a,t,l1,l2,pole){let d=sub(t,a),L=cl(len(d),.08,(l1+l2)*.999);d=nrm(d);const c=cl((l1*l1+L*L-l2*l2)/(2*l1*L),-1,1),p=nrm(sub(pole,d.map(v=>v*(pole[0]*d[0]+pole[1]*d[1]+pole[2]*d[2])))),k=add(add(a,d,c*l1),p,Math.sqrt(1-c*c)*l1);return[k,add(a,d,L)];}
//             pelvis lean  curl  head  spread handY fwd   swing jaw  crawl stride duty speed twitch
const POSE={idle:[1.36,.10,.16,.10,.07,.62,.03,.02,0,0,1,.7,0,1],walk:[1.32,.20,.20,-.05,.06,.64,.06,.26,.05,0,1.55,.62,1.45,.5],
 run:[1.18,.55,.28,-.55,.16,.80,.22,.48,.45,0,2.9,.40,4.7,.3],crawl:[.74,1.18,.22,-1.15,.20,.05,.62,0,.25,1,1.35,.60,2.5,.8],
 scream:[1.28,.16,-.22,.02,.50,1.06,.30,.03,1,0,1,.7,0,2.2],reach:[1.27,.34,.14,-.30,.02,1.62,1.28,.06,.6,0,1,.7,0,.8]};
export const ANIMS=Object.keys(POSE);
export class Creature{
 constructor(x,z){this.x=x;this.z=z;this.yaw=0;this.p=POSE.idle.slice();this.state='idle';this.t=0;this.ph=0;this.speed=0;this.vel=[0,0];this.look=[x,1.6,z+3];this.lk=[0,0];this.tw=[0,0,0];this.twT=1;this.duck=0;this.glow=1;
  this.lim=[0,1,2,3].map(i=>({s:i%2?-1:1,hand:i>1,pos:[x,0,z],from:[x,0,z],to:[x,0,z],sw:0,lift:0,on:false,off:[0,.5,.5,0][i]}));this.bones=new Float32Array(BONES*12);this.occ=new Float32Array(24);this.steps=[];this.update(0);for(const l of this.lim)l.pos=this.rest(l);}
 rest(l,ahead=0){const f=[Math.sin(this.yaw),Math.cos(this.yaw)],c=this.p[9],w=l.hand?.27:.13+.12*c,z=l.hand?.92:-.10*c;return[this.x+f[1]*l.s*w+f[0]*z+this.vel[0]*ahead,0,this.z-f[0]*l.s*w+f[1]*z+this.vel[1]*ahead];}
 // Walk along this.path, face the target, and keep feet planted while the body moves over them.
 update(dt,map){
  const G=POSE[this.state],k=1-Math.exp(-dt*(this.state==='scream'?9:5));for(let i=0;i<G.length;i++)this.p[i]=lerp(this.p[i],G[i],k);this.t+=dt;
  let want=G[12],tx=this.look[0]-this.x,tz=this.look[2]-this.z;
  if(want&&this.path?.length){let[a,b]=this.path[0];tx=a-this.x;tz=b-this.z;if(Math.hypot(tx,tz)<.35+want*.08){this.path.shift();}}else want=0;
  if(Math.hypot(tx,tz)>.05){let d=Math.atan2(tx,tz)-this.yaw;d=Math.atan2(Math.sin(d),Math.cos(d));this.yaw+=cl(d,-1,1)*Math.min(1,dt*(want?5:2.4));if(want)want*=cl(1.25-Math.abs(d)*.9,.12,1);}
  this.speed=lerp(this.speed,want,1-Math.exp(-dt*4));const f=[Math.sin(this.yaw),Math.cos(this.yaw)];this.vel=[f[0]*this.speed,f[1]*this.speed];this.x+=this.vel[0]*dt;this.z+=this.vel[1]*dt;
  if(map){let low=0;for(const q of[-.35,0,.3,.6])if(map.at(Math.floor((this.x+f[0]*q)*4),Math.floor((this.z+f[1]*q)*4))===2)low=1;this.duck=lerp(this.duck,low,1-Math.exp(-dt*7));}
  const[,,,,,,,swing,,crawl,stride,duty,,tw]=this.p,moving=this.speed>.12;if(moving)this.ph+=this.speed/stride*dt;
  this.steps.length=0;
  for(const l of this.lim){if(l.hand&&crawl<.35){l.on=false;l.pos=this.rest(l);continue;}
   if(moving){const p=(this.ph+l.off)%1,T=stride/Math.max(this.speed,.3);
    if(p>duty){if(!l.on){l.on=true;l.from=l.pos.slice();}const s=(p-duty)/(1-duty);l.to=this.rest(l,(1-s)*(1-duty)*T+duty*T*.5);const e=sm(s);l.pos=[lerp(l.from[0],l.to[0],e),0,lerp(l.from[2],l.to[2],e)];l.lift=Math.sin(s*Math.PI)*(.09+.05*this.speed);l.sw=s;}
    else{if(l.on&&dt)this.steps.push(l);l.on=false;l.lift=0;l.sw=0;}}
   else{const r=this.rest(l);if(!l.on&&Math.hypot(r[0]-l.pos[0],r[2]-l.pos[2])>.16&&!this.lim.some(o=>o!==l&&o.hand===l.hand&&o.on)){l.on=true;l.from=l.pos.slice();l.sw=0;}
    if(l.on){l.sw=Math.min(1,l.sw+dt*3.2);const e=sm(l.sw);l.pos=[lerp(l.from[0],r[0],e),0,lerp(l.from[2],r[2],e)];l.lift=Math.sin(l.sw*Math.PI)*.07;if(l.sw>=1){l.on=false;l.lift=0;if(dt)this.steps.push(l);}}}}
  // Sudden twitches that settle quickly.
  this.twT-=dt*tw;if(this.twT<0){this.twT=.25+Math.random()*2.2;this.tw=[Math.random()-.5,Math.random()-.5,Math.random()-.5].map(v=>v*1.1);}for(let i=0;i<3;i++)this.tw[i]*=Math.exp(-dt*6);
  this.pose();this.glow=.35+.65*(Math.sin(this.t*47)*Math.sin(this.t*13.1)>-.25?1:.1)*(this.state==='scream'?3.2:this.state==='idle'?.8:1.3);
 }
 pose(){
  const[h,lean,curl,head,spread,handY,fwd,swing,jaw,crawl]=this.p,t=this.t,a=this.ph*Math.PI*2,W=[],cy=Math.cos(this.yaw),sy=Math.sin(this.yaw),amp=cl(this.speed/1.4,0,1),br=Math.sin(t*1.7)*.012,D=this.duck*(1-crawl);
  const run=cl((this.speed-1.5)/3,0,1),bob=amp*(.022+.045*run)*Math.cos(a*2+.6),shake=jaw>.8?Math.sin(t*61)*.012:0,hip=h-D*.16+bob+br-Math.max(0,this.lim[0].lift+this.lim[1].lift)*.05;
  const J0=(p,b,o,...r)=>{W[b]=mul(W[p],[mv(J[b][0]-J[p][0],J[b][1]-J[p][1],J[b][2]-J[p][2]),...r].reduce(mul));};
  const roll=Math.sin(a)*.07*amp,tws=Math.sin(a)*.20*amp*(1-crawl*.6);
  W[0]=[mv(this.x+cy*Math.sin(a)*.03*amp+shake,hip,this.z-sy*Math.sin(a)*.03*amp),ry(this.yaw+tws*.5),rx(lean*.45+D*.2),rz(roll)].reduce(mul);
  J0(0,1,0,rx(lean*.30+curl*.3+D*.22),rz(-roll*.8+this.tw[0]*.10));J0(1,2,0,rx(lean*.25+curl*.7+br*1.5+D*.3),ry(-tws*1.1+shake*2),rz(-roll*.5));J0(2,3,0,rx(curl*.5+head*.35),rz(this.tw[1]*.2));
  const hp=[this.x,2.2,this.z],dx=this.look[0]-hp[0],dz=this.look[2]-hp[2];let ya=Math.atan2(dx,dz)-this.yaw;ya=cl(Math.atan2(Math.sin(ya),Math.cos(ya)),-1.15,1.15);this.lk[0]+=(ya-this.lk[0])*.08;
  J0(3,4,0,ry(this.lk[0]*(1-crawl*.4)+this.tw[2]*.7),rx(head*.65+curl*.2-D*.25+.08*Math.sin(t*.8)+shake*4),rz(.10*Math.sin(t*.53)+this.tw[1]*.9));J0(4,19,0,rx(jaw*.5+.05*Math.max(0,Math.sin(t*2.1))));
  const F=[sy,0,cy],Rt=[cy,0,-sy];
  for(let i=0;i<2;i++){const l=this.lim[i],b=i?8:5,o=pt(W[0],sub(J[b],J[0])),toe=l.on?Math.sin(l.sw*Math.PI)*.7:0,an=[l.pos[0]-F[0]*toe*.05,.09+l.lift+toe*.05,l.pos[2]-F[2]*toe*.05],pole=add(add([0,0,0],F),Rt,l.s*(.12+crawl*1.1));
   const[k,e]=ik(o,an,.66,.65,pole);W[b]=aim(o,sub(k,o),F);W[b+1]=aim(k,sub(e,k),F);const pit=toe*.8;W[b+2]=aim(e,add([0,-Math.cos(pit),0],F,-Math.sin(pit)),add(F,[0,-1,0],Math.sin(pit)));}
  for(let i=0;i<2;i++){const l=this.lim[i+2],b=i?14:11,o=pt(W[2],sub(J[b],J[2])),ph=Math.sin(a+(i?0:Math.PI)),z=fwd+swing*ph*amp+(this.state==='reach'?.07*Math.sin(t*5+i*2):0),y=handY-D*.05+swing*.35*Math.max(0,ph)*amp+br+(jaw>.8?.05*Math.sin(t*37+i):0);
   const fr=[this.x+Rt[0]*l.s*(.25+spread)+F[0]*z,y,this.z+Rt[2]*l.s*(.25+spread)+F[2]*z],pl=[l.pos[0],.13+l.lift,l.pos[2]],hd=[0,1,2].map(q=>lerp(fr[q],pl[q],crawl)),pole=add(add([0,crawl*.5,0],F,-1+crawl*.5),Rt,l.s*(.35+crawl*.9+spread));
   const[k,e]=ik(o,hd,.58,.60,pole),dn=sub(e,k);W[b]=aim(o,sub(k,o),F);W[b+1]=aim(k,dn,F);const up=cl((y-1.1)*1.6,0,1)*(1-crawl),hdir=nrm(add(add(nrm(dn),F,crawl*2.4),[0,1,0],-.2*(1-up)+crawl*.35));W[b+2]=aim(e,hdir,add(F,[0,1,0],crawl*2+up));
   const fb=i?18:17,cu=.35+.25*Math.sin(t*1.9+i*2)+(jaw>.8?-.9:0)-crawl*.35-up*.6;W[fb]=mul(W[b+2],mul(mv(0,-.11,0),rx(-cu)));}
  for(let b=0;b<BONES;b++){const m=W[b],j=J[b],o=b*12;for(let r=0;r<3;r++){this.bones[o+r*4]=m[r];this.bones[o+r*4+1]=m[3+r];this.bones[o+r*4+2]=m[6+r];this.bones[o+r*4+3]=m[9+r]-m[r]*j[0]-m[3+r]*j[1]-m[6+r]*j[2];}}
  [[W[0],.24],[W[2],.26],[W[4],.16],[W[7],.12],[W[10],.12],[crawl>.5?W[13]:W[1],.17]].forEach(([m,r],i)=>this.occ.set([m[9],Math.max(m[10],.06),m[11],r],i*4));this.headPos=[W[4][9],W[4][10]+.15,W[4][11]];
 }
}
