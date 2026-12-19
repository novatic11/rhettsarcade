// Moves the parts of characters and vehicles: walking, aiming, swinging, sitting, steering wheels and spinning rotors.
import {trs,mul} from './mesh.js';
import {rigOf,shapeOf} from './models.js';
import {clamp,wrap} from './tools.js';
const M=Array.from({length:24},()=>new Array(12)),L=new Array(12);
const {sin,cos,abs,PI}=Math;
/** Works out every part of a character. Calls draw(shape, matrix, role) for each. Returns the hand matrix, or null. */
export function poseChar(c,time,draw,o={}){
 const rig=rigOf(c.m.id),t=c.m.rigType||'biped',S=c.size,pace=c.pace||0,run=clamp(pace/Math.max(2,(c.run||8)),0,1.15),w=(c.walk||0)*(t==='biped'?1.9:t==='quad'?2.4:4)/Math.max(.55,Math.min(1.6,c.m.tall/1.8)),a=sin(w)*Math.min(1,.18+run)*Math.min(1,pace*1.3),air=c.ground===false&&!c.flying||c.gy!==undefined&&c.y>c.gy+.5&&!c.m.fly,ride=o.ride,down=c.state==='down',flung=c.state==='flung',gun=o.gun,aim=o.aim,melee=o.melee,sw=c.swing||0;
 let y=c.y,ry=c.yaw,rx=0,rz=0,bob=0;const tall=c.m.tall*S;
 if(down){const k=Math.min(1,c.t*3.4+(c.dead&&c.wx?1:0));rx=-PI/2*k;y+=c.m.wide*S*.5*k;if(t==='quad'||t==='bird'){rx=0;rz=PI/2*k;}if(c.t>5&&!c.isMe)y-=(c.t-5)*.4*S;}
 else if(flung){rx=(c.wx||3)*c.t*1.6;rz=(c.wz||1)*c.t;y+=tall*.25;}
 else if(c.state==='up')rx=-PI/2*Math.max(0,1-c.t*1.6);
 else if(c.rollT>0){rx=(1-c.rollT/.42)*PI*2;y+=tall*.2;}
 else if(c.flying){rx=clamp(pace/20,0,1)*1.15;}
 else if(c.gliding)rx=1.1;
 else if(o.swim){rx=pace>.8?1.15:.15;y+=sin(time*2.2)*.08*S;}
 if(c.m.metal===undefined&&t==='biped')bob=abs(cos(w))*.05*S*Math.min(1,pace);if(t==='hop')bob=Math.max(0,sin(w))*.5*S*Math.min(1,pace/2);if(t==='fly')bob=sin(time*3+c.r*40)*.08*S;
 // Turning over happens around the middle of the body.
 const mid=flung||c.rollT>0?tall*.45:0;trs(c.x,y+bob+mid,c.z,ry,rx,rz,S,S,S,L);if(mid){const q=mul(L,trs(0,-mid/S,0));for(let i=0;i<12;i++)L[i]=q[i];}
 let hand=null;const by=o.by||(o.by=new Map());by.clear();let n=0;for(const p of rig.parts){const r=p.role;let X=0,Y=0,Z=0,sq=1;
  if(ride&&t==='biped'){if(r==='legL'||r==='legR'){X=-1.35;Z=(r==='legL'?1:-1)*(ride==='bike'?.22:.06);}else if(r==='shinL'||r==='shinR')X=ride==='bike'?1.1:1.25;else if(r==='armL'||r==='armR')X=ride==='bike'?-1:-1.05;else if(r==='foreL'||r==='foreR')X=-.3;else if(r==='body')X=ride==='bike'?.22:0;if(gun&&aim&&(r==='armR'||r==='foreR'))X=r==='armR'?-PI/2-(o.pitch||0):0;}
  else if(t==='biped'){switch(r){
   case 'legL':X=air?-.5:-a*.95;break;case 'legR':X=air?.25:a*.95;break;case 'shinL':X=air?.9:Math.max(0,sin(w+1.2))*run*1.35*Math.min(1,pace);break;case 'shinR':X=air?.6:Math.max(0,-sin(w+1.2))*run*1.35*Math.min(1,pace);break;
   case 'armL':X=air?-1.2:a*.8;Z=.08+(air?.5:0);if(c.m.cat==='monster'&&c.m.side==='enemy'&&!gun&&!melee&&/^zombie/.test(c.m.id))X=-1.35+sin(time*2+1)*.1;break;case 'armR':X=air?-.9:-a*.8;Z=-.08-(air?.4:0);if(/^zombie/.test(c.m.id)&&!gun)X=-1.45+sin(time*2)*.1;break;
   case 'foreL':X=-.15-run*.75;break;case 'foreR':X=-.15-run*.75;break;case 'body':X=run*.14*Math.min(1,pace/3);Y=a*.1;break;case 'head':Y=o.look||0;X=o.nod||0;break;}
   if(c.flying||c.gliding||o.swim&&pace>.8){if(r==='armL')X=c.gliding?-.2:o.swim?-PI/2-sin(w*1.2)*1.4:-2.9,Z=c.gliding?1.3:0;if(r==='armR')X=c.gliding?-.2:o.swim?-PI/2+sin(w*1.2)*1.4:-.2,Z=c.gliding?-1.3:0;if(r[0]==='l'||r.startsWith('shin'))X=o.swim?sin(w*2+(r.endsWith('L')?0:PI))*.4:.1;if(r==='head')X=-.9;}
   if(gun){const up=aim?-(o.pitch||0):0;if(r==='armR')X=aim?-PI/2+up:-.35+a*-.2;if(r==='foreR')X=aim?0:-1.1;if(o.two){if(r==='armL'){X=aim?-1.25+up:-.5;Z=-.5;}if(r==='foreL'){X=aim?-.35:-1;Z=-.35;}}}
   if(melee){if(r==='armR'&&!sw)X=-.35-a*.4;if(r==='foreR'&&!sw)X=-.8;}
   if(sw>0&&!gun){const k=1-sw,arm=o.combo===1?'armL':'armR',fore=o.combo===1?'foreL':'foreR',q=k<.35?k/.35:1-(k-.35)/.65;if(melee){if(r==='armR'){X=-2.7+k*2.6;Z=-.1;}if(r==='foreR')X=-.35;if(r==='body'){Y=(.5-k)*.9;}}else{if(r===arm)X=-1.5*q-.1;if(r===fore)X=-1.4*(1-q);if(r==='body')Y=(arm==='armR'?1:-1)*q*.5;}}
   if(c.m.titan&&sw>0&&r==='armL')X=-2.4+(1-sw)*2.3;if(c.ice>0)X*=.4;if(down||flung){X=r[0]==='l'?.2:r.startsWith('arm')?-.5:X;Z=r==='armL'?1:r==='armR'?-1:0;if(flung&&!c.dead)X=sin(time*13+n)*.8;}
   if(c.climbing&&(r==='armL'||r==='armR'))X=-2.6+sin(time*9+(r==='armL'?0:PI))*.5;}
  else if(t==='quad'){switch(r){case 'legFL':case 'legBR':X=-a;break;case 'legFR':case 'legBL':X=a;break;case 'tail':Y=sin(time*5)*.25;X=sin(w)*.1;break;case 'head':X=sw*-.6+sin(time*.9+c.r*9)*.08;Y=sin(time*.4+c.r*30)*.2;break;}}
  else if(t==='bird'){if(r==='legL')X=-a*.9;if(r==='legR')X=a*.9;if(r==='head')X=Math.max(0,sin(w))*.25*Math.min(1,pace)+(pace<.3?Math.max(0,sin(time*1.3+c.r*50))*.8:0);}
  else if(t==='hop'){if(r==='body')sq=1+sin(w||time*3)*.12;}
  else if(t==='fly'){if(r.startsWith('rotor'))Y=time*40;else if(r==='armL')Z=.3+sin(time*4)*.15;else if(r==='armR')Z=-.3-sin(time*4)*.15;if(r==='body')X=run*.25;}
  const m=M[n++];trs(p.x,p.y,p.z,Y,X,Z,1/Math.sqrt(sq),sq,1/Math.sqrt(sq),M[23]);mul(p.parent?by.get(p.parent):L,M[23],m);by.set(r,m);draw(p.shape,m,r);}
 const h=by.get('foreR')||by.get('armR');if(h){const part=rig.by.get('foreR')||rig.by.get('armR');hand=mul(h,trs(0,part.shape.min[1]+.07,0));}return {hand,root:L.slice(),back:by.get('body')};}
/** Draws a character and whatever it is holding. */
export function drawChar(view,c,time,o={}){
 const w=o.weapon,held=w&&w!=='fists'?shapeOf('w-'+(w==='gravity'||w==='blackhole'?w:w)):null,melee=held&&['bat','sword','hammer'].includes(w),q=poseChar(c,time,(s,m)=>view.add(s,m,c.c[0],c.c[1],c.c[2],c.flash>0?c.flash*.6:0),{...o,gun:held&&!melee,melee,two:held&&!['pistol','revolver','grenade','c4','meteor','tornado'].includes(w)});
 if(held&&q.hand&&c.state!=='down'&&c.state!=='flung'){const h=q.hand,S=c.size;if(melee)view.add(held,mul(h,trs(0,0,.02,0,c.swing>0?.5:.25,0)),1,1,1);else{const p=o.aim?o.pitch||0:-.35;view.add(held,trs(h[3],h[7],h[11],c.yaw,-p,0,S),1,1,1);}}return q;}

/** Draws a vehicle with its wheels, turret and rotors in place. */
export function drawCar(view,c,time,tint=c.c,flash=c.flash*.5){
 const m=c.m,rig=rigOf(m.id),S=c.s,jig=m.drive!=='boat'&&c.driver&&Math.abs(c.speed||0)<1?sin(time*38)*.004:0,root=trs(c.x,c.y+jig,c.z,c.yaw,c.pitch,c.roll,S),by=new Map(),lean=m.drive==='car'&&!c.air?clamp(-(c.gas||0)*.02,-.03,.03):0;
 for(const p of rig.parts){const r=p.role;let X=0,Y=0,Z=0;if(r[0]==='w'&&r.length===3){X=c.wheel;if(r[1]==='F'&&m.drive!=='plane')Y=-c.steer*.5;}else if(r==='rotor')Y=c.wheel;else if(r==='tailrotor')X=c.wheel*1.4;else if(r==='prop')Z=c.wheel*1.3;else if(r==='turret')Y=c.turret;else if(r==='barrel')X=-c.aimUp;else if(m.drive==='mech'){const w=c.wheel*.16,k=Math.min(1,Math.abs(c.speed||0)/3);if(r==='legL')X=sin(w)*.55*k;if(r==='legR')X=-sin(w)*.55*k;if(r==='shinL')X=Math.max(0,cos(w))*.6*k;if(r==='shinR')X=Math.max(0,-cos(w))*.6*k;if(r==='body')X=Math.abs(sin(w))*.04*k;}else if(r==='body'&&m.id==='flying-saucer')Y=time*1.2;else if(r==='body')X=lean;
  const a=mul(p.parent?by.get(p.parent):root,trs(p.x,p.y,p.z,Y,X,Z));by.set(r,a);view.add(p.shape,a,tint[0],tint[1],tint[2],flash);}
 return root;}
export {wrap};
