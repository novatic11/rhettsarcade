// The supply helicopter: flies in before every fifth wave, lands, and waits as long as you like.
import{T,V,PI,clamp,lerp,smooth,damp,instance,Model,paint,glow}from'./kit.js';
import*as X from'./fx.js';
const S=2.8,R=(a=1,b=0)=>b+Math.random()*(a-b);let MODEL;
export function buildHeli(){const m=new Model(.35),A=paint('#4f5a48',.55,.35),B=paint('#3b4338',.6,.35),Y=paint('#d79a25',.5,.2),both=f=>{for(const s of[-1,1])f(s);};
 m.bone('hips',null,0,0,0);
 const roof=(a,z,l,mt)=>m.m(mt).in([0,2,z],[PI/2,0,0],null,()=>m.lathe([[a-.13,0],[a,0],[a,l],[a-.13,l],[a-.13,0]],{n:22,a:PI,arc:PI}));
 // floor, walls and roof of the hold
 m.m('dark').box(3.3,.2,7.2,{p:[0,.42,0],b:.04});m.m('steel').box(2.7,.03,7,{p:[0,.53,0],b:0});for(let i=-8;i<9;i++)m.m('dark').box(2.6,.02,.05,{p:[0,.55,i*.42],b:0});
 both(s=>{m.m(A).box(.14,1.7,7.1,{p:[s*1.63,1.25,0],b:.03});m.m(B).box(.05,.5,7.12,{p:[s*1.7,.72,0],b:.01});m.m(Y).box(.02,.09,7.14,{p:[s*1.722,1.02,0],b:0});
  for(let i=0;i<5;i++){const z=-2.5+i*1.25;m.m('steel').ring(.3,.07,.07,{p:[s*1.71,1.62,z],r:[0,0,PI/2],n:24});m.m('black').cyl(.24,.24,.04,{p:[s*1.71,1.62,z],r:[0,0,PI/2],n:22});m.m(glow('#ffcf8a',.9)).cyl(.2,.2,.02,{p:[s*1.735,1.62,z],r:[0,0,PI/2],n:20});}
  for(let i=0;i<7;i++){m.m('gun').box(.08,1.9,.1,{p:[s*1.53,1.3,-3.2+i*1.06],b:.02});}m.m(glow('#ffe2b0',1.7)).box(.06,.05,6.4,{p:[s*1.36,2.62,0],b:0});
  // fuel sponson and wheels
  m.m(B).in([s*1.95,.72,.1],[PI/2,0,0],null,()=>m.loft([{y:2.7,x:.12,z:.14},{y:2.2,x:.36,z:.38},{y:-2.2,x:.38,z:.4},{y:-2.8,x:.14,z:.16}],{n:20}));m.m(Y).in([s*1.95,.72,1.7],[PI/2,0,0],null,()=>m.cyl(.385,.385,.12,{n:26}));
  for(const z of[2,-1.8]){m.m('steel').cyl(.09,.09,.5,{p:[s*1.95,.32,z],n:12});both(q=>{m.m('rubber').rod('x',.27,.17,{p:[s*1.95+q*.16,.27,z],n:24});m.m('steel').rod('x',.13,.19,{p:[s*1.95+q*.16,.27,z],n:16});});}
  // engines
  m.m(A).in([s*1.35,3.45,-2.2],[PI/2,0,0],null,()=>m.loft([{y:1.1,x:.3,z:.3},{y:.8,x:.42,z:.42},{y:-.9,x:.42,z:.42},{y:-1.3,x:.3,z:.3}],{n:22}));m.m('black').rod('z',.27,.06,{p:[s*1.35,3.45,-1.1],n:20});m.m('chrome').ball(.12,.12,.2,{p:[s*1.35,3.45,-1.08]});m.m('dark').in([s*1.35,3.45,-3.5],[-PI/2,0,0],null,()=>m.ring(.28,.05,.4,{n:20}));m.m(glow('#ff8a3a',1.5)).rod('z',.2,.03,{p:[s*1.35,3.45,-3.5],n:18});
 });
 roof(1.7,-3.55,7.1,A);for(let i=0;i<6;i++)roof(1.735,-3.3+i*1.28,.09,B);
 // nose
 m.m(A).in([0,0,0],[PI/2,0,0],null,()=>m.loft([{y:6,x:.35,z:.3,oz:-1.05,k:2.6},{y:5.7,x:.85,z:.62,oz:-1.15,k:2.8},{y:5.1,x:1.28,z:1,oz:-1.4,k:3},{y:4.4,x:1.55,z:1.42,oz:-1.75,k:3.2},{y:3.5,x:1.7,z:1.68,oz:-2,k:3.2}],{n:34}));
 m.m('glass');m.in([0,2.8,4.8],[-.83,0,0],null,()=>{for(const s of[-1,1])m.box(.82,.86,.12,{p:[s*.45,0,0],r:[0,s*.1,0],b:.03});});both(s=>m.box(.14,.62,.72,{p:[s*1.42,2.05,4.74],r:[0,-s*.37,s*.12],b:.03}));m.m('black').box(.08,.95,.16,{p:[0,2.8,4.8],r:[-.83,0,0],b:.02});
 m.m('gun').ball(.24,.22,.24,{p:[0,.72,5.6]});m.m(glow('#fff0c8',2.3));both(s=>m.rod('z',.1,.05,{p:[s*.72,.88,5.72],n:14}));m.m('steel').rod('z',.05,1,{p:[1.05,.8,5.8],n:10});
 // rotor pylons
 m.m(A).loft([{y:4.45,x:.36,z:.55,oz:4.05,k:2.6},{y:3.4,x:.75,z:1.1,oz:3.8,k:2.8}],{n:24});m.m(A).loft([{y:5.5,x:.4,z:.62,oz:-3.1,k:2.6},{y:4.6,x:.55,z:.95,oz:-2.95,k:2.8},{y:3.3,x:.9,z:1.35,oz:-2.7,k:2.8}],{n:24});m.m(Y).box(1.12,.2,1.7,{p:[0,4.45,-2.93],b:.05});m.vent(.6,.8,5,{p:[0,3.95,-1.72],r:[-.15,0,0]});
 for(const[n,y,z]of[['rotA',4.62,4.05],['rotB',5.68,-3.1]]){m.on('hips');m.m('steel').cyl(.13,.13,.4,{p:[0,y-.15,z],n:14});m.bone(n,'hips',0,y,z);m.m('gun').cyl(.32,.26,.2,{n:20});m.m('steel').ball(.18,.14,.18,{p:[0,.14,0]});for(let i=0;i<3;i++)m.in(null,[0,i*2*PI/3,0],null,()=>{m.m('steel').box(.12,.1,.7,{p:[0,.02,.5],b:.02});m.m('dark').box(.42,.05,4.1,{p:[.04,.02,2.7],r:[0,0,.08],b:.012});m.m(Y).box(.42,.054,.3,{p:[.04,.02,4.6],r:[0,0,.08],b:.01});});}
 m.on('hips');m.m(glow('#ff3a2a',2)).ball(.09,.09,.09,{p:[0,5.55,-3.75],n:8});m.m(glow('#4dff8a',2)).ball(.07,.07,.07,{p:[-2.35,.8,.2],n:8});m.m(glow('#ff3a2a',2)).ball(.07,.07,.07,{p:[2.35,.8,.2],n:8});
 // cargo seen from outside
 for(const[x,z,w,h,c]of[[-1.05,1.8,.8,.7,'#5a4632'],[1.05,2.4,.8,.95,'#3f4a55'],[-1.05,.6,.7,.55,'#6a3e22'],[1.05,.9,.7,.6,'#4c5340']]){m.m(paint(c,.7,.15)).box(w,h,w*1.1,{p:[x,.54+h/2,z],b:.03});m.m('steel').box(w*1.03,.05,w*1.13,{p:[x,.54+h*.7,z],b:0});}
 m.m('gun').box(3,3,.1,{p:[0,2,3.3],b:.02});m.m('hazard').box(1.2,.1,.04,{p:[0,3,3.23],b:0});m.m('dark').box(1,2,.04,{p:[0,1.6,3.23],b:.02});m.m(glow('#6dff9a',2)).box(.5,.06,.03,{p:[0,2.72,3.2],b:0});
 m.bone('ramp','hips',0,.42,-3.55);m.m('dark').box(3.1,.14,2.6,{p:[0,0,-1.3],b:.03});m.m('steel').box(2.7,.02,2.5,{p:[0,.08,-1.3],b:0});for(let i=0;i<6;i++)m.m('dark').box(2.6,.04,.06,{p:[0,.1,-.3-i*.4],b:0});both(s=>{m.m('hazard').box(.16,.03,2.5,{p:[s*1.42,.085,-1.3],b:0});m.m(glow('#6dff9a',2)).box(.05,.03,2.3,{p:[s*1.28,.1,-1.3],b:0});});
 return m.finish({});}

export class Heli{
 constructor(G){this.G=G;MODEL??=buildHeli();this.i=instance(MODEL,{scale:.6});this.root=this.i.root;this.root.scale.setScalar(S);this.i.mesh.frustumCulled=false;G.scene.add(this.root);this.t=0;this.phase='in';this.spin=1;this.rampA=1;this.lamp=new T.PointLight('#ffd9a0',0,60,1.6);G.scene.add(this.lamp);
  const p=G.me.pos,c=G.city;let best=null,b=1e9;const lim=176;for(let i=0;i<90;i++){const a=R(2*PI),d=R(62,34),x=clamp(p.x+Math.sin(a)*d,-lim,lim),z=clamp(p.z+Math.cos(a)*d,-lim,lim);let n=0;for(const s of c.solids)if(!s.dead&&Math.abs(x-s.x)<s.hx+19&&Math.abs(z-s.z)<s.hz+19)n+=s.hx*s.hz*(s.h>8?9:1);n+=Math.abs(Math.hypot(x-p.x,z-p.z)-44)*.05;const fwd=Math.cos(a-G.look.yaw);n+=(1-fwd)*1.4;if(n<b){b=n;best=V(x,0,z);}}
  this.pos=best;for(const s of c.solids)if(!s.dead&&Math.abs(best.x-s.x)<s.hx+15&&Math.abs(best.z-s.z)<s.hz+15)c.hit(s,1e9,G.fx);
  this.yaw=Math.atan2(best.x-p.x,best.z-p.z);const q=this.yaw+R(.7,-.7);this.from=V(best.x+Math.sin(q)*230,95,best.z+Math.cos(q)*230);this.root.position.copy(this.from);this.y=95;this.inside=1;this.quit=false;}
 // where the open ramp meets the ground
 door(k=6.3){return V(this.pos.x-Math.sin(this.yaw)*k*S,0,this.pos.z-Math.cos(this.yaw)*k*S);}
 leave(){if(this.phase==='out')return;this.phase='out';this.t=0;this.G.snd.play('hatch',this.pos.x,this.pos.z);}
 update(dt){const G=this.G,r=this.root,fx=G.fx,b=this.i.bones;this.t+=dt;const t=this.t;let pitch=0,roll=0,yaw=this.yaw,ramp=1,air=1;
  if(this.phase==='in'){const L=8.2,k=clamp(t/L),h=1-(1-Math.min(1,k/.72))**3;r.position.x=lerp(this.from.x,this.pos.x,h);r.position.z=lerp(this.from.z,this.pos.z,h);const y=lerp(95,24,smooth(clamp(k/.66)));r.position.y=lerp(y,0,smooth(clamp((k-.56)/.44)));
   // comes in backwards-on to its landing heading, then swings its tail round to you
   const sw=smooth(clamp((k-.3)/.4));yaw=this.yaw+PI*(1-sw);pitch=-.02+.16*(1-smooth(clamp((k-.18)/.25)))-.17*Math.sin(clamp((k-.3)/.4)*PI);roll=Math.sin(sw*PI)*.17+Math.sin(t*1.7)*.015;
   if(k>=1){this.phase='down';this.t=0;fx.quake(this.pos.x,0,this.pos.z,.45);G.snd.play('land',this.pos.x,this.pos.z);G.snd.play('hatch',this.pos.x,this.pos.z);G.ui.heli?.('down');}}
  else if(this.phase==='down'){r.position.copy(this.pos);r.position.y=t<.5?-Math.sin(t/.5*PI)*.22:0;ramp=1-smooth(clamp((t-.3)/1.5));air=.35;
   if(ramp<.1){const p=G.me.pos,d=this.door(5.2),l=Math.hypot(p.x-d.x,p.z-d.z)-(G.p.mega?G.me.r+6:0);if(l<4.6){if(!this.inside){this.inside=1;G.ui.shop?.();}}else if(l>7)this.inside=0;}}
  else{const k=clamp(t/7);ramp=smooth(clamp(t/1.1));const u=clamp((k-.14)/.86);r.position.set(this.pos.x+Math.sin(this.yaw)*u**2.6*260,u**1.7*95,this.pos.z+Math.cos(this.yaw)*u**2.6*260);pitch=.2*smooth(clamp((u-.2)/.3));roll=Math.sin(t*1.9)*.02;air=clamp(t);if(k>=1){this.gone=true;}}
  this.spin=damp(this.spin,air<.5?.42:1,1.2,dt);b.rotA.rotation.y+=dt*23*this.spin;b.rotB.rotation.y-=dt*23*this.spin;this.rampA=ramp;b.ramp.rotation.x=lerp(-.2,1.72,ramp)*-1*-1;r.rotation.set(pitch,yaw,roll,'YXZ');
  this.lamp.position.set(r.position.x,r.position.y+6,r.position.z);this.lamp.intensity=85*(1-ramp);
  G.snd.play('rotor',r.position.x,r.position.z,this.spin);
  // downwash
  if(r.position.y<34&&this.spin>.6){const q=1-r.position.y/34;for(let i=0;i<2;i++)if(Math.random()<q){const a=R(7),d=R(17,7);fx.add(r.position.x+Math.sin(a)*d,.6,r.position.z+Math.cos(a)*d,{vx:Math.sin(a)*R(26,13),vz:Math.cos(a)*R(26,13),vy:R(2.4,.2),l:R(1.3,.6),s:R(2.4,1),e:6,c:X.DUST,a:.3*q,f:1.6});}}
  if(this.phase==='in'&&t<9&&Math.random()<dt*14)fx.add(this.pos.x+R(1,-1),.3,this.pos.z+R(1,-1),{vx:R(1,-1),vy:R(9,5),vz:R(1,-1),l:R(2.8,1.6),s:1.2,e:6.5,c:X.TEAL,a:.42,f:.5});
  if(this.phase==='down'&&ramp<.1&&Math.random()<dt*9){const d=this.door(5.2);fx.add(d.x+R(3,-3),.3,d.z+R(3,-3),{vy:R(4,2),l:.9,s:.3,c:X.TEAL,add:1,k:1});}}
 // keeps the player out of the hull but lets them up the ramp
 push(p,rad){if(this.root.position.y>9)return;const x=p.x-this.pos.x,z=p.z-this.pos.z,s=Math.sin(this.yaw),c=Math.cos(this.yaw);let lx=x*c-z*s,lz=x*s+z*c;const hx=2.4*S+rad,f=6.1*S+rad,bk=this.phase==='down'?-3.4*S:-6.2*S-rad;if(Math.abs(lx)<hx&&lz<f&&lz>bk){const a=hx-Math.abs(lx),q=f-lz,w=lz-bk;if(w<a&&w<q)lz=bk;else if(a<q)lx=Math.sign(lx||1)*hx;else lz=f;p.x=this.pos.x+lx*c+lz*s;p.z=this.pos.z-lx*s+lz*c;}}
 dispose(){this.G.scene.remove(this.root,this.lamp);this.i.mesh.material.dispose();this.G.heli=null;}
}

// The hold, as seen from inside while shopping.
export function buildCabin(env){const s=new T.Scene();s.background=new T.Color('#0a0c0c');s.environment=env;s.environmentIntensity=.55;const m=new Model(.4),A=paint('#56604f',.6,.35),r=(q=>()=>(q=q*16807%2147483647)/2147483647)(5);m.bone('hips',null,0,0,0);
 m.m('dark').box(14,.3,46,{p:[0,-.15,-8],b:0});for(let i=0;i<28;i++)m.m('steel').box(8.6,.03,.12,{p:[0,.015,12-i*1.5],b:0});for(const x of[-4.4,4.4])m.m('hazard').box(.35,.03,44,{p:[x,.02,-8],b:0});
 for(const q of[-1,1]){m.m(A).box(.3,6,46,{p:[q*6.8,3,-8],b:0});for(let i=0;i<13;i++){const z=12-i*3.2;m.m('gun').box(.5,6.2,.45,{p:[q*6.6,3,z],b:.06});m.m('rubber').tube([[q*6.4,5.2,z],[q*6.2,4.8,z-1.6],[q*6.4,5.2,z-3.2]],.07,{k:8,n:6});}m.m(glow('#ffe0ae',1.8));for(let i=0;i<6;i++)m.box(.25,.18,4,{p:[q*5.3,7.6,8-i*6.4],b:.03});m.m('steel').box(.5,.08,44,{p:[q*6.3,1.2,-8],b:0});m.m('steel').box(.5,.08,44,{p:[q*6.3,3.6,-8],b:0});}
 m.m(A).in([0,6,-31],[PI/2,0,0],null,()=>m.lathe([[6.65,0],[6.95,0],[6.95,46],[6.65,46],[6.65,0]],{n:26,a:PI,arc:PI}));for(let i=0;i<13;i++)m.m('gun').in([0,6,12-i*3.2],[PI/2,0,0],null,()=>m.lathe([[6.3,-.2],[6.7,-.2],[6.7,.2],[6.3,.2],[6.3,-.2]],{n:26,a:PI,arc:PI}));
 m.m('gun').box(14,13,.4,{p:[0,6.5,-30.6],b:0});m.m('dark').box(4.4,7.4,.3,{p:[0,3.7,-30.3],b:.1});m.m('hazard').box(4.8,.4,.2,{p:[0,7.7,-30.2],b:0});m.m(glow('#6dff9a',2)).box(1.6,.2,.1,{p:[0,8.3,-30.2],b:0});
 const cs=['#5a4632','#3f4a55','#6a3e22','#4c5340','#7a6a3a'];for(const q of[-1,1])for(let i=0;i<8;i++){const w=1.5+r()*.7,h=1+r()*1.2,z=5-i*4-r();let y=0;for(let j=0;j<(r()<.55?2:1);j++){const k=j?.8:1;m.m(paint(cs[r()*5|0],.75,.15)).in([q*(5.4-r()*.2),y+h*k/2,z],[0,(r()-.5)*.3,0],null,()=>{m.box(w*k,h*k,w*1.2*k,{b:.07});m.m('steel').box(w*k*1.03,.1,w*1.22*k,{p:[0,h*k*.25,0],b:0}).box(.12,h*k*1.02,w*1.22*k,{p:[w*k*.25,0,0],b:0});});y+=h*k;}}
 // chain hoist
 m.m('hazard').box(11,.5,.7,{p:[0,11,-6],b:.05});m.m('dark').box(1.2,.8,1.2,{p:[1.6,10.5,-6],b:.08});m.m('steel').cyl(.05,.05,3,{p:[1.6,8.7,-6],n:8});
 const i=instance(m.finish({}),{scale:.4});i.mesh.frustumCulled=false;i.mesh.castShadow=false;s.add(i.root);
 const sp=(c,v,x,y,z,tx,ty,tz,a,sh)=>{const l=new T.SpotLight(c,v,0,a,.6,1.6);l.position.set(x,y,z);l.target.position.set(tx,ty,tz);if(sh){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.normalBias=.04;}s.add(l,l.target);};sp('#ffe2b4',310,-4,10.5,6,-3,2,-3,.75,1);sp('#7fc4ff',160,5,8,-13,-1,3,-3,.8);sp('#ff7a3a',120,-6,3,-16,0,3,-6,.9);s.add(new T.HemisphereLight('#ffe6c4','#3a4038',.5));return s;}
