// Skeletons and motion. Legs plant their feet with two-bone IK, so nothing skates; torsos, arms and heads ride on springs.
import{T,V,PI,clamp,lerp,smooth,damp,angle}from'./kit.js';

// Joint layout shared by everything on two (or four) legs. All lengths in model metres.
// hip: height of the hips, waist: hips to chest pivot, sh: [x,y,z] of a shoulder from the chest pivot, arm: [upper, fore],
// leg: [thigh, shin, ankle height], legs: [[name, x, z, phase, poleX, poleZ]...], neck: [y,z] from the chest pivot.
export function rig(m,R){
 m.bone('hips',null,0,R.hip,0);m.bone('chest','hips',0,R.waist,0);m.bone('head','chest',0,R.neck[0],R.neck[1]);
 for(const[n,s]of[['R',-1],['L',1]]){m.bone('arm'+n,'chest',s*R.sh[0],R.sh[1],R.sh[2]);m.bone('fore'+n,'arm'+n,0,-R.arm[0],0);m.bone('hand'+n,'fore'+n,0,-R.arm[1],0);}
 R.legs??=[['R',-R.hw,0,0,0,R.knee||1],['L',R.hw,0,.5,0,R.knee||1]];R.drop=R.hip-R.leg[0]-R.leg[1]-R.leg[2];
 for(const[n,x,z]of R.legs){m.bone('leg'+n,'hips',x,-R.drop*.0,z);m.bone('shin'+n,'leg'+n,0,-R.leg[0],0);m.bone('foot'+n,'shin'+n,0,-R.leg[1],0);}
 return R;
}
const a=V(),b=V(),c=V(),X=V(),Y=V(),Z=V(),M=new T.Matrix4(),q1=new T.Quaternion(),q2=new T.Quaternion();
const basis=(down,pole,out)=>{Y.copy(down).negate();X.crossVectors(Y,pole).normalize();Z.crossVectors(X,Y);return out.setFromRotationMatrix(M.makeBasis(X,Y,Z));};
// Point a two-bone limb (rest pose straight down, front +z) at target, both in the parent's space.
export function limb(up,lo,end,target,pole,l1,l2,endQ,back){
 a.copy(target).sub(up.position);const d=clamp(a.length(),Math.abs(l1-l2)+.02,(l1+l2)*.9985);a.normalize();
 const ca=clamp((l1*l1+d*d-l2*l2)/(2*l1*d),-1,1),sa=Math.sqrt(1-ca*ca);b.copy(pole).addScaledVector(a,-pole.dot(a)).normalize();
 const p=b.clone();c.copy(a).multiplyScalar(ca*l1).addScaledVector(b,sa*l1);if(back)p.negate();basis(c.clone().normalize(),p,q1);up.quaternion.copy(q1);
 const s=a.clone().multiplyScalar(d).sub(c).normalize();basis(s,p,q2);q1.invert();lo.quaternion.copy(q1).multiply(q2);
 if(end&&endQ)end.quaternion.copy(q2).invert().multiply(endQ);
}

// Pose channels: cx cy cz chest, hx hy hz head, r* / l* arms (x swing, y twist, z out from body, e elbow, w wrist), cr crouch (share of leg), px py pz pelvis shift, tx tz whole-body tilt.
export const CH=['cx','cy','cz','hx','hy','hz','rx','ry','rz','re','rw','lx','ly','lz','le','lw','cr','px','py','pz','tx','tz'];
// Clip: {t: length, k: [[time 0-1, {channels}]...]}. Channels missing from every key are left to the walk.
export function sample(clip,u,out){
 clip.ch??=[...new Set(clip.k.flatMap(k=>Object.keys(k[1])))];const K=clip.k;
 for(const h of clip.ch){let p=null,n=null;for(const k of K){if(!(h in k[1]))continue;if(k[0]<=u)p=k;else{n=k;break;}}if(!p)p=n;if(!n)n=p;const t=p===n?0:(u-p[0])/(n[0]-p[0]);out[h]=lerp(p[1][h],n[1][h],smooth(t));}
 return clip.ch;
}
const Q=new T.Quaternion(),E=new T.Euler(),F=V(),PO=V();

export class Animator{
 constructor(inst,R,o={}){this.b=inst.bones;this.R=R;this.o={stride:1.5,lift:.28,duty:.58,bob:.05,lean:.05,sway:.05,arms:'swing',swing:.6,elbow:.35,out:.12,roll:.05,heavy:1,...o};this.ph=Math.random();this.t=Math.random()*9;this.p={};this.act=null;this.actT=0;this.w=0;this.vx=this.vz=0;this.sq=0;this.sqv=0;this.tw=0;this.lx=this.lz=0;this.down={};this.len=R.leg[0]+R.leg[1];this.air=0;this.rec=0;this.step=null;this.extra=o.extra||null;this.kick={R:0,L:0};this.stag=0;this.cad=1;this.hipQ=new T.Quaternion();}
 play(clip,speed=1,hold=false){this.act=clip;this.actT=0;this.actS=speed;this.hold=hold;}
 stop(){this.act=null;}
 thump(v){this.sqv-=v;}
 // vx, vz: speed in the hips' own frame. twist: aim relative to hips. pitch: up is positive.
 update(dt,{vx=0,vz=0,ground=true,vy=0,twist=0,pitch=0,turn=0,aim=0}={}){
  const{b,R,o,p}=this,L=this.len;this.t+=dt;const sp=Math.hypot(vx,vz),ax=(vx-this.vx)/Math.max(dt,.001),az=(vz-this.vz)/Math.max(dt,.001);this.vx=vx;this.vz=vz;
  this.lx=damp(this.lx,clamp(ax*.012,-.3,.3)+vx*.004,5,dt);this.lz=damp(this.lz,clamp(az*.012,-.35,.35)+vz*.004,5,dt);
  this.air=damp(this.air,ground?0:1,ground?16:9,dt);const max=o.stride*L,move=clamp(sp/(max*1.1)),len=max*lerp(.42,1,move)*clamp(sp*4/L+.0,0,1),tr=Math.min(Math.abs(turn),3);
  const rate=len>.02?sp*o.duty/len:0,spin=tr>.25&&sp<.4?.55+tr*.18:0;this.ph=(this.ph+(rate+spin)*dt*(1-this.air*.7))%1;
  this.sqv+=(-this.sq*130-this.sqv*15)/o.heavy*dt;this.sq=clamp(this.sq+this.sqv*dt,-.34,.2);
  for(const k of CH)p[k]=0;const S=Math.sin(this.ph*2*PI),C=Math.cos(this.ph*2*PI),gait=clamp(sp/(L*.5)),br=Math.sin(this.t*1.6);
  // walking pose
  p.py=-Math.abs(C)*0+Math.cos(this.ph*4*PI)*o.bob*L*gait+br*.004*L;p.px=-S*o.sway*L*Math.max(gait,spin*.6);p.cr=o.crouch||.06;p.cz=S*o.roll*gait;p.cy=twist+S*.09*gait*(o.arms==='swing'?1:.3);
  p.cx=-pitch*.35+(o.hunch||0)+br*.012+gait*o.lean*Math.sign(vz||1)*(Math.abs(vz)>.1?1:0);p.hx=-pitch*.45-(o.hunch||0)*.8+Math.sin(this.t*.9)*.02;p.hy=Math.sin(this.t*.53)*.05*(1-gait);
  p.rz=p.lz=o.out;if(o.arms==='swing'){p.rx=-C*o.swing*gait+br*.02;p.lx=C*o.swing*gait-br*.02;p.re=-o.elbow-gait*(.25+.2*C);p.le=-o.elbow-gait*(.25-.2*C);}
  else if(o.arms==='reach'){p.rx=-1.15+C*.14;p.lx=-1.05-C*.14;p.re=-.5-br*.06;p.le=-.55+br*.06;p.rz=p.lz=.1;}
  else{for(const[s,k]of[['r',this.kick.R],['l',this.kick.L]]){const u=(o.upper??.25)+br*.012+k*.42;p[s+'x']=u+(s==='r'?-C:C)*.06*gait;p[s+'e']=-PI/2-p[s+'x']-pitch*.65-k*.1;p[s+'z']=o.out;}
   p.ry=p.ly=0;}
  if(this.air>.01){const u=this.air,f=clamp(vy/16,-1,1);p.cx=lerp(p.cx,p.cx+.1-f*.12,u);if(o.arms==='swing'){p.rz=lerp(p.rz,.75,u);p.lz=lerp(p.lz,.75,u);p.rx=lerp(p.rx,.3,u);p.lx=lerp(p.lx,.3,u);}}
  if(this.stag>0){this.stag-=dt;const s=Math.sin(clamp(this.stag/.35)*PI);p.cx-=s*.35;p.hx-=s*.3;p.cy+=s*.2;}
  this.kick.R*=Math.exp(-dt*13);this.kick.L*=Math.exp(-dt*13);
  if(this.act){this.actT+=dt*this.actS;let u=this.actT/this.act.t;if(u>=1&&!this.hold){this.act=null;}else{u=Math.min(u,1);const out=this.out??={},ch=sample(this.act,u,out),w=smooth(u*9)*(this.hold?1:smooth((1-u)*7));for(const h of ch){if(h[0]==='r'||h[0]==='l')p[h]=lerp(p[h],out[h],w);else p[h]+=out[h]*w;}}}
  if(this.extra)this.extra(p,b,dt);
  // apply
  const cr=clamp(p.cr-this.sq,-.02,.72),hy=R.hip-cr*L+p.py;b.hips.position.set(p.px,hy,p.pz);
  E.set(p.tx+this.lz*.35,0,p.tz-this.lx*.5+S*o.roll*.5*gait);b.hips.quaternion.setFromEuler(E);this.hipQ.copy(b.hips.quaternion).invert();
  b.chest.rotation.set(p.cx+this.lz*.6,p.cy,p.cz-this.lx*.4,'YXZ');b.head.rotation.set(p.hx,p.hy,p.hz,'YXZ');
  for(const[n,s,k]of[['R',-1,'r'],['L',1,'l']]){b['arm'+n].rotation.set(p[k+'x'],p[k+'y']*s,p[k+'z']*s);b['fore'+n].rotation.set(p[k+'e'],0,0);b['hand'+n].rotation.set(p[k+'w'],0,0);}
  const dx=sp>.05?vx/sp:0,dz=sp>.05?vz/sp:1;
  for(const[n,x,z,ph,kx,kz]of R.legs){
   const u=(this.ph+ph)%1,st=u<o.duty,t=st?u/o.duty:(u-o.duty)/(1-o.duty),along=(st?.5-t:-.5+smooth(t))*len,amp=Math.max(gait,spin?.5:0),up=st?0:Math.sin(t*PI)*o.lift*L*clamp(amp*1.3);
   let fx=x*(o.wide||1.06)+dx*along,fz=z*(o.wideZ||1.06)+dz*along+(o.footZ||0),fy=R.leg[2]+up,fp=st?0:Math.sin(t*PI*1.2)*-.45*amp+(t>.75?(t-.75)*1.2*amp:0);if(vz<0)fp*=-.6;
   if(this.kneel&&n===this.kneel){fz-=L*.62*this.kn;fp=-.9*this.kn;fy+=.12*L*this.kn;}else if(this.kneel)fz+=L*.32*this.kn;
   if(this.foot&&this.foot[n]){const f=this.foot[n];fx+=f[0];fy+=f[1];fz+=f[2];}
   if(this.air>.01){const h=hy-L*lerp(.93,.72,clamp(vy/14+.4))+(ph>.4?.14:0)*L;fy=lerp(fy,Math.max(fy,h),this.air);fz=lerp(fz,z-(ph>.4?.24:.06)*L+(o.airZ||0)*L,this.air);fp=lerp(fp,-.55,this.air);}
   if(st&&!this.down[n]&&ground&&this.step&&(gait>.12||spin))this.step(n,fx,fz);this.down[n]=st;
   F.set(fx,fy,fz).sub(b.hips.position).applyQuaternion(this.hipQ);PO.set(kx,0,kz).applyQuaternion(this.hipQ);E.set(-fp,o.toe?-Math.sign(x)*-o.toe:0,0);Q.setFromEuler(E).premultiply(this.hipQ);
   limb(b['leg'+n],b['shin'+n],b['foot'+n],F,PO,R.leg[0],R.leg[1],Q,R.knee<0);
  }
 }
}

// ---------- clips ----------
export const CLIP={
 swipe:{t:.75,k:[[0,{rx:-.4,rz:.3,re:-.6,cy:0,cx:0,cr:0}],[.4,{rx:-2.5,rz:.7,re:-1.1,cy:-.6,cx:-.18,cr:.03}],[.58,{rx:-.7,rz:-.25,re:-.2,cy:.65,cx:.4,cr:.1}],[1,{rx:-.2,rz:.1,re:-.4,cy:0,cx:0,cr:0}]]},
 slam:{t:1.5,k:[[0,{rx:-.3,lx:-.3,rz:.2,lz:.2,re:-.4,le:-.4,cx:0,cr:0,hx:0}],[.48,{rx:-2.9,lx:-2.9,rz:.25,lz:.25,re:-.7,le:-.7,cx:-.35,cr:-.02,hx:.2}],[.6,{rx:-.85,lx:-.85,rz:-.05,lz:-.05,re:-.12,le:-.12,cx:.75,cr:.26,hx:-.3}],[.76,{rx:-.85,lx:-.85,rz:-.05,lz:-.05,re:-.2,le:-.2,cx:.7,cr:.24,hx:-.3}],[1,{rx:0,lx:0,rz:.15,lz:.15,re:-.3,le:-.3,cx:0,cr:0,hx:0}]]},
 cast:{t:2,k:[[0,{rx:0,lx:0,rz:.2,lz:.2,re:-.4,le:-.4,cx:0,hx:0,cr:0}],[.28,{rx:.55,lx:.55,rz:.65,lz:.65,re:-1,le:-1,cx:-.3,hx:-.1,cr:.08}],[.42,{rx:.7,lx:.7,rz:.75,lz:.75,re:-.5,le:-.5,cx:.32,hx:-.22,cr:.14}],[.85,{rx:.65,lx:.65,rz:.7,lz:.7,re:-.55,le:-.55,cx:.28,hx:-.2,cr:.13}],[1,{rx:0,lx:0,rz:.15,lz:.15,re:-.3,le:-.3,cx:0,hx:0,cr:0}]]},
 lob:{t:1.1,k:[[0,{cx:0,hx:0,cr:0,rz:.2,lz:.2}],[.35,{cx:.3,hx:.15,cr:.16,rz:.5,lz:.5}],[.48,{cx:-.28,hx:-.3,cr:-.02,rz:.9,lz:.9}],[1,{cx:0,hx:0,cr:0,rz:.15,lz:.15}]]},
 rush:{t:2.4,k:[[0,{cx:0,rx:0,lx:0,re:-.3,le:-.3,cr:0}],[.22,{cx:-.2,rx:-1.6,lx:-1.6,re:-1.6,le:-1.6,cr:.14}],[.34,{cx:.55,rx:.8,lx:.8,re:-.3,le:-.3,cr:.1}],[.88,{cx:.55,rx:.8,lx:.8,re:-.3,le:-.3,cr:.1}],[1,{cx:0,rx:0,lx:0,re:-.3,le:-.3,cr:0}]]},
 throw:{t:1.2,k:[[0,{rx:0,re:-.4,rz:.15,cy:0,cx:0}],[.42,{rx:-3,re:-1.4,rz:.4,cy:-.55,cx:-.22}],[.56,{rx:-1,re:-.1,rz:.05,cy:.5,cx:.35}],[1,{rx:0,re:-.3,rz:.12,cy:0,cx:0}]]},
 stomp:{t:1.1,k:[[0,{cr:0,cx:0,px:0}],[.4,{cr:-.02,cx:-.16,px:.12}],[.55,{cr:.16,cx:.22,px:0}],[1,{cr:0,cx:0,px:0}]]},
 roar:{t:2,k:[[0,{cx:0,hx:0,rz:.15,lz:.15,rx:0,lx:0,re:-.3,le:-.3,cr:0}],[.25,{cx:.3,hx:.2,rz:.3,lz:.3,rx:.2,lx:.2,re:-1.2,le:-1.2,cr:.14}],[.42,{cx:-.35,hx:-.35,rz:1.15,lz:1.15,rx:.25,lx:.25,re:-.7,le:-.7,cr:.02}],[.8,{cx:-.33,hx:-.3,rz:1.1,lz:1.1,rx:.25,lx:.25,re:-.7,le:-.7,cr:.02}],[1,{cx:0,hx:0,rz:.15,lz:.15,rx:0,lx:0,re:-.3,le:-.3,cr:0}]]},
 fall:{t:1.25,k:[[0,{cx:0,hx:0,cr:0,rz:.2,lz:.2,tx:0,rx:0,lx:0}],[.35,{cx:-.35,hx:-.5,cr:.3,rz:.8,lz:.9,tx:-.12,rx:-.5,lx:-.3}],[.8,{cx:-.1,hx:.1,cr:.55,rz:1.2,lz:1.1,tx:-1.35,rx:-.9,lx:-.7}],[1,{cx:-.05,hx:0,cr:.6,rz:1.25,lz:1.1,tx:-1.5,rx:-.3,lx:-.25}]]},
 drop:{t:1.4,k:[[0,{cx:0,hx:0,cr:0,rz:.2,lz:.2,tx:0,rx:0,lx:0,re:-.3,le:-.3}],[.38,{cx:.35,hx:.5,cr:.48,rz:.3,lz:.35,tx:.1,rx:.3,lx:.2,re:-.4,le:-.3}],[.85,{cx:.1,hx:.1,cr:.6,rz:.9,lz:.6,tx:1.42,rx:-2,lx:-.4,re:-.5,le:-.9}],[1,{cx:.05,hx:0,cr:.62,rz:.9,lz:.6,tx:1.5,rx:-2,lx:-.4,re:-.5,le:-.9}]]},
 punchR:{t:.8,k:[[0,{rx:.2,re:-1.6,rz:.2,cy:0,cx:0,cr:0}],[.34,{rx:.95,re:-2.1,rz:.35,cy:-.75,cx:-.08,cr:.06}],[.52,{rx:-1.62,re:-.05,rz:-.12,cy:.7,cx:.28,cr:.12}],[.66,{rx:-1.55,re:-.12,rz:-.1,cy:.6,cx:.22,cr:.1}],[1,{rx:.1,re:-1.2,rz:.15,cy:0,cx:0,cr:0}]]},
 punchL:{t:.8,k:[[0,{lx:.2,le:-1.6,lz:.2,cy:0,cx:0,cr:0}],[.34,{lx:.95,le:-2.1,lz:.35,cy:.75,cx:-.08,cr:.06}],[.52,{lx:-1.62,le:-.05,lz:-.12,cy:-.7,cx:.28,cr:.12}],[.66,{lx:-1.55,le:-.12,lz:-.1,cy:-.6,cx:.22,cr:.1}],[1,{lx:.1,le:-1.2,lz:.15,cy:0,cx:0,cr:0}]]},
 cutR:{t:1,k:[[0,{rx:-.6,re:-.6,rz:.3,rw:0,cy:0,cx:0,cr:0}],[.34,{rx:-1.9,re:-1.2,rz:1.2,rw:.3,cy:-1,cx:-.1,cr:.04}],[.56,{rx:-1.35,re:-.12,rz:-.55,rw:-.6,cy:.95,cx:.22,cr:.14}],[.7,{rx:-1.1,re:-.25,rz:-.7,rw:-.6,cy:1,cx:.2,cr:.12}],[1,{rx:-.4,re:-.7,rz:.2,rw:0,cy:0,cx:0,cr:0}]]},
 cutL:{t:1,k:[[0,{rx:-1.1,re:-.3,rz:-.6,rw:0,cy:0,cx:0,cr:0}],[.3,{rx:-1.4,re:-1.1,rz:-.7,rw:.2,cy:1.05,cx:-.05,cr:.05}],[.55,{rx:-1.5,re:-.1,rz:.9,rw:-.4,cy:-.8,cx:.2,cr:.12}],[.7,{rx:-1.4,re:-.2,rz:1.05,rw:-.4,cy:-.9,cx:.15,cr:.1}],[1,{rx:-.4,re:-.7,rz:.2,rw:0,cy:0,cx:0,cr:0}]]},
 cutD:{t:1.25,k:[[0,{rx:-.6,re:-.6,rz:.1,lx:-.5,le:-.8,cx:0,cr:0,cy:0}],[.42,{rx:-3,re:-.9,rz:.05,lx:-2.7,le:-1,cx:-.4,cr:-.02,cy:0}],[.58,{rx:-.75,re:-.1,rz:0,lx:-.9,le:-.5,cx:.6,cr:.24,cy:0}],[.76,{rx:-.7,re:-.1,rz:0,lx:-.9,le:-.5,cx:.58,cr:.22,cy:0}],[1,{rx:-.4,re:-.7,rz:.2,lx:0,le:-.5,cx:0,cr:0,cy:0}]]},
 brace:{t:1.7,k:[[0,{cx:0,cr:0,rz:.2,lz:.2,hx:0}],[.3,{cx:-.16,cr:.18,rz:.7,lz:.7,hx:.05}],[.42,{cx:-.34,cr:.22,rz:.8,lz:.8,hx:0}],[.8,{cx:-.1,cr:.18,rz:.7,lz:.7,hx:0}],[1,{cx:0,cr:0,rz:.2,lz:.2,hx:0}]]},
 beam:{t:3,k:[[0,{cx:0,cr:0,rx:0,lx:0,rz:.2,lz:.2,re:-.4,le:-.4}],[.2,{cx:.28,cr:.12,rx:-.7,lx:-.7,rz:.1,lz:.1,re:-1.9,le:-1.9}],[.3,{cx:-.1,cr:.14,rx:.55,lx:.55,rz:.95,lz:.95,re:-.9,le:-.9}],[.9,{cx:-.02,cr:.14,rx:.5,lx:.5,rz:.9,lz:.9,re:-.9,le:-.9}],[1,{cx:0,cr:0,rx:0,lx:0,rz:.2,lz:.2,re:-.4,le:-.4}]]},
 slash:{t:.42,k:[[0,{rx:-2.4,lx:-2.4,rz:.9,lz:.9,re:-.6,le:-.6,cx:-.4,cy:-.5}],[.35,{rx:-2.6,lx:-2.6,rz:1,lz:1,re:-.7,le:-.7,cx:-.4,cy:-.7}],[.6,{rx:-.2,lx:-.2,rz:-.2,lz:-.2,re:-.1,le:-.1,cx:.6,cy:.7}],[1,{rx:.3,lx:.3,rz:.3,lz:.3,re:-.4,le:-.4,cx:.1,cy:0}]]},
 climb:{t:.62,k:[[0,{rx:-2.7,re:-.5,lx:-1.5,le:-1.7,cz:.08,cx:-.05}],[.5,{rx:-1.5,re:-1.7,lx:-2.7,le:-.5,cz:-.08,cx:-.05}],[1,{rx:-2.7,re:-.5,lx:-1.5,le:-1.7,cz:.08,cx:-.05}]]},
 whirl:{t:2.4,k:[[0,{rx:0,lx:0,rz:.2,lz:.2,re:-.4,le:-.4,cx:0}],[.2,{rx:-.4,lx:-.4,rz:1.4,lz:1.4,re:-.2,le:-.2,cx:.1}],[.9,{rx:-.4,lx:-.4,rz:1.5,lz:1.5,re:-.1,le:-.1,cx:.1}],[1,{rx:0,lx:0,rz:.2,lz:.2,re:-.4,le:-.4,cx:0}]]},
 present:{t:1,k:[[0,{rz:.16,lz:.16}],[1,{rz:.16,lz:.16}]]},
};
