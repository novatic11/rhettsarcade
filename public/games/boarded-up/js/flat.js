// Screen play: keyboard and mouse, touch, and gamepad, with a light HUD.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {G,drinkSoup,bossAlive,settings,items,heldMat,wstats,use,fire,damage,throwGrenade,weapon,look as myLook,hooks,status} from './game.js';
import {pushOut,sampleLight} from './level.js';
import {zombies,rayZombies} from './zombies.js';
import {wallHit,eject,addBody} from './fx.js';
import {handLook} from './person.js';
import {buildGun,buildMelee,buildHand,buildMag,animGun} from './guns.js';
import {tally,PAINT} from './scrap.js';
import {sfx,listen,heart} from './audio.js';
import {tell} from './lesson.js';
import {net} from './net.js';
import {mates,helpUp} from './coop.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),$=s=>document.querySelector(s),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
let camera,scene,view,hr,hl,gun,club,clubId,yaw=0,pitch=0,bob=0,ads=0,kick=0,kv=0,rise=0,rv=0,swing=-1,swung=false,rel=null,switchT=0,nadeT=0,swayX=0,swayY=0,goalKey='',goalT=0,stepT=0,hold=0,target=null,hudKey='',msgT=0,hurtT=0,hurtDir=0,shake=0,sens=.0022;
let runK=0;const keys={},mouse={fire:false,ads:false},touch={on:false,mx:0,my:0,fire:false,ads:false,use:false},pad={};
export const isTouch=()=>touch.on;export const look=()=>({yaw,pitch});
/** Sleeves and gloves match the body you picked. */
export function dress(){if(!view)return;for(const h of [hr,hl])if(h)view.remove(h.root);const o=handLook(myLook(),true);hr=buildHand(1,heldMat,o);hl=buildHand(-1,heldMat,o);view.add(hr.root,hl.root);hr.curl(.3,.9,1);hl.curl(.7,.7,1);}
const lefty=()=>settings.hand==='left';
const KEYS=[['WASD','Move'],['Mouse','Aim and fire'],['R','Reload'],['V','Swing or shove'],['F','Buy, build, help a teammate'],['G','Grenade'],['Q','Swap gun'],['Tab','Open your pack'],['H','Drink soup'],['Shift','Run']];
/** Puts the gun in the chosen hand. Walking and looking never move. */
export function applyHand(){if(view)view.scale.x=lefty()?-1:1;hudKey='';$('#keys').replaceChildren(...KEYS.map(([k,t])=>{const d=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=t;d.append(a,b);return d;}));}
export function setTouch(v){touch.on=v;document.body.classList.toggle('touch',v);tell();}
export function initFlat(o){({camera,scene}=o);
 view=new THREE.Group();camera.add(view);dress();view.visible=false;applyHand();
 const canvas=$('#game');
 addEventListener('keydown',e=>{if(!playing())return;if(['Space','Tab','ArrowUp','ArrowDown'].includes(e.code))e.preventDefault();if(e.repeat)return;keys[e.code]=true;press(e.code);});
 addEventListener('keyup',e=>{keys[e.code]=false;});addEventListener('blur',clear);
 canvas.addEventListener('mousedown',e=>{if(!looking()||touch.on)return;if(document.pointerLockElement!==canvas){lock();}if(e.button===0)mouse.fire=mouse.tap=true;if(e.button===2)mouse.ads=true;});
 addEventListener('mouseup',e=>{if(e.button===0)mouse.fire=false;if(e.button===2)mouse.ads=false;});canvas.addEventListener('contextmenu',e=>e.preventDefault());
 addEventListener('mousemove',e=>{if(looking()&&document.pointerLockElement===canvas&&Math.abs(e.movementX)<400)turn(e.movementX*sens,e.movementY*sens);});
 addEventListener('wheel',e=>{if(playing()&&Math.abs(e.deltaY)>4)swap();},{passive:true});
 // touch: left half moves, right half looks
 const stick=$('#stick'),nub=$('#stick i');let move=null,eye=null;
 canvas.addEventListener('touchstart',e=>{if(!looking())return;e.preventDefault();setTouch(true);for(const t of e.changedTouches){if(!move&&t.clientX<innerWidth*.45){move={id:t.identifier,x:t.clientX,y:t.clientY};stick.style.left=t.clientX+'px';stick.style.top=t.clientY+'px';stick.classList.add('on');}else if(!eye)eye={id:t.identifier,x:t.clientX,y:t.clientY};}},{passive:false});
 addEventListener('touchmove',e=>{for(const t of e.changedTouches){if(move?.id===t.identifier){let x=(t.clientX-move.x)/46,y=(t.clientY-move.y)/46;const l=Math.hypot(x,y);if(l>1){x/=l;y/=l;}touch.mx=x;touch.my=y;touch.run=l>1.5;nub.style.transform=`translate(${x*34}px,${y*34}px)`;}if(eye?.id===t.identifier||lookBtn?.id===t.identifier){const r=eye?.id===t.identifier?eye:lookBtn;turn((t.clientX-r.x)*.0062,(t.clientY-r.y)*.0052);r.x=t.clientX;r.y=t.clientY;}}},{passive:true});
 let lookBtn=null;const end=e=>{for(const t of e.changedTouches){if(move?.id===t.identifier){move=null;touch.mx=touch.my=0;touch.run=false;nub.style.transform='';stick.classList.remove('on');stick.style.left=stick.style.top='';}if(eye?.id===t.identifier)eye=null;if(lookBtn?.id===t.identifier)lookBtn=null;}};addEventListener('touchend',end);addEventListener('touchcancel',end);
 const btn=(id,down,up)=>{const b=$(id);b.addEventListener('touchstart',e=>{e.preventDefault();b.classList.add('down');const t=e.changedTouches[0];if(id==='#b-fire')lookBtn={id:t.identifier,x:t.clientX,y:t.clientY};down();},{passive:false});for(const n of ['touchend','touchcancel'])b.addEventListener(n,()=>{b.classList.remove('down');up?.();});};
 btn('#b-fire',()=>touch.fire=touch.tap=true,()=>touch.fire=false);btn('#b-ads',()=>{touch.ads=!touch.ads;$('#b-ads').classList.toggle('lit',touch.ads);});btn('#b-reload',()=>reload());btn('#b-melee',()=>melee());btn('#b-nade',()=>nade());btn('#b-swap',()=>swap());btn('#b-pack',()=>dispatchEvent(new Event('gs-pack')));btn('#b-use',()=>{touch.use=true;interact();},()=>touch.use=false);
}
const looking=()=>G.mode==='play'&&!G.paused&&!G.vr&&!G.over,playing=()=>looking()&&!G.down;
export function clear(){for(const k in keys)keys[k]=false;mouse.tap=touch.tap=mouse.fire=mouse.ads=touch.fire=touch.use=touch.ads=false;touch.mx=touch.my=0;$('#b-ads').classList.remove('lit');}
export function lock(){if(touch.on)return;try{const p=$('#game').requestPointerLock();p?.catch?.(()=>{});}catch{}}
function turn(dx,dy){const k=settings.look*(1-ads*.45);swayX=clamp(swayX+dx*k*.35,-.07,.07);swayY=clamp(swayY+dy*k*.35,-.05,.05);yaw-=dx*k;pitch=clamp(pitch-dy*k,-1.45,1.45);}
function press(c){if(c==='KeyR')reload();if(c==='KeyV')melee();if(c==='KeyG')nade();if(c==='KeyQ')swap();if(c==='KeyF'||c==='KeyE')interact();if(c==='KeyH')drinkSoup();if(c==='Tab'||c==='KeyI')dispatchEvent(new Event('gs-pack'));const n=['Digit1','Digit2','Digit3'].indexOf(c);if(n>=0){if(n<2)swap(n);}}
export function start(y=0){$('#round-big').classList.remove('go');$('#message').classList.remove('on');yaw=y;pitch=0;rel=null;swing=-1;ads=0;clear();hudKey='';view.visible=true;syncGun();document.body.classList.add('playing');camera.rotation.set(0,y,0);}
export function stop(){view.visible=false;document.body.classList.remove('playing');clear();}
function syncGun(){const w=weapon();if(gun?.w===w||!gun&&!w)return;gun?.root.parent?.remove(gun.root);gun=null;if(w){gun=buildGun(w.id,heldMat);gun.w=w;view.add(gun.root);}rel=null;switchT=.28;}
export function swap(i){const n=i??1-G.cur;if(n===G.cur||!G.slots[n])return;G.cur=n;syncGun();sfx('grab');hooks.changed();}
export function reload(){const w=weapon();if(!w||rel||swing>=0)return;const s=wstats(w);if(w.mag>=s.mag)return;w.needsPump=false;w.auto=0;rel={t:0,d:s.shells?.45:w.id==='lmg'?2.9:s.wheel?2.1:s.long?2:1.5,out:false,in:false};}
function melee(){if(swing>=0||switchT>0)return;rel=null;swing=0;swung=false;if(clubId!==G.melee){club?.parent?.remove(club);club=G.melee?buildMelee(G.melee,heldMat):null;clubId=G.melee;if(club)view.add(club);}sfx('swing');}
function nade(){if(nadeT>0||G.nades<=0)return;nadeT=.7;G.nades--;const d=fwd(),p=G.head.clone().addScaledVector(d,.3);throwGrenade(p,d.multiplyScalar(11).add(V(0,2.6,0)));hooks.changed();}
const fwd=()=>V(-Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch));
function interact(){if(!target||target.type==='mate')return;const r=use(target);if(r==='weapon')syncGun();if(r==='can')nadeT=.5;}
function readPad(dt){const p=[...(navigator.getGamepads?.()||[])].find(g=>g?.mapping==='standard');pad.on=!!p;if(!p)return;const ax=i=>Math.abs(p.axes[i])>.16?p.axes[i]:0,b=i=>p.buttons[i]?.pressed;const s=lefty();pad.mx=ax(0);pad.my=ax(1);turn(ax(2)*dt*3,ax(3)*dt*2.2);pad.fire=b(s?6:7);pad.ads=b(s?7:6);pad.run=b(10);const e=(i,f)=>{if(b(i)&&!pad['o'+i])f();pad['o'+i]=b(i);};e(2,()=>{if(target&&target.type!=='window'&&target.type!=='mate')interact();else if(!target||target.type==='window')reload();});pad.use=b(2);e(3,()=>swap());e(s?4:5,()=>melee());e(s?5:4,()=>nade());e(11,()=>melee());e(9,()=>dispatchEvent(new Event('gs-pause')));e(8,()=>dispatchEvent(new Event('gs-pack')));e(13,()=>drinkSoup());}

export function updateFlat(dt){
 if(G.mode!=='play'||G.vr)return;const live=playing();if(live)readPad(dt);syncGun();const w=weapon();
 if(live){
  let x=(keys.KeyD||keys.ArrowRight?1:0)-(keys.KeyA||keys.ArrowLeft?1:0)+touch.mx+(pad.on?pad.mx:0),z=(keys.KeyS||keys.ArrowDown?1:0)-(keys.KeyW||keys.ArrowUp?1:0)+touch.my+(pad.on?pad.my:0);const l=Math.hypot(x,z);if(l>1){x/=l;z/=l;}
  const aim=mouse.ads||touch.ads||pad.on&&pad.ads,run=(keys.ShiftLeft||keys.ShiftRight||touch.run||pad.on&&pad.run)&&z<-.3&&!aim&&!rel,sp=run?4.7:aim?2:3.25,c=Math.cos(yaw),s=Math.sin(yaw),p=G.player;
  const mx=(x*c+z*s)*sp,mz=(-x*s+z*c)*sp;p.vx=(p.vx||0)+(mx-(p.vx||0))*Math.min(1,dt*12);p.vz=(p.vz||0)+(mz-(p.vz||0))*Math.min(1,dt*12);p.x+=p.vx*dt;p.z+=p.vz*dt;pushOut(p,.27);
  runK+=((run&&swing<0&&sp>4?1:0)*(Math.hypot(p.vx,p.vz)>3.6?1:0)-runK)*Math.min(1,dt*9);const v=Math.hypot(p.vx,p.vz);bob+=dt*v*2.1;stepT-=dt*v;if(stepT<0&&v>.6){stepT=1.7;sfx('step',V(p.x,0,p.z),run);}
  ads+=((aim&&!rel&&swing<0?1:0)-ads)*Math.min(1,dt*13);switchT=Math.max(0,switchT-dt);nadeT=Math.max(0,nadeT-dt);
  // trigger
  let auto=false;if(touch.on&&settings.autofire&&w&&!rel){const h=rayZombies(G.head,fwd(),22);if(h&&wallHit(G.head,fwd(),22).t>h.t)auto=true;}
  const want=mouse.fire||touch.fire||mouse.tap||touch.tap||pad.on&&pad.fire||auto;
  if(w&&swing<0&&switchT<=0){const st=wstats(w);if(w.needsPump){w.auto=(w.auto||0)+dt*2.1;if(w.auto>.35&&!w.ej){w.ej=true;sfx('rack');eject(gun.root.localToWorld(gun.eject.clone()),V(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(lefty()?-1:1),true);}if(w.auto>=1){w.auto=0;w.ej=false;w.needsPump=false;}}
   if(want&&(st.auto||!w.trig||auto)&&w.cool<=0&&!w.needsPump){if(rel&&st.shells&&w.mag)rel=null;if(!rel){if(w.mag>0){shoot(w,st);if(auto&&!st.auto)w.cool*=1.7;}else if(!w.trig){sfx('dry');reload();}}}
   w.trig=want;mouse.tap=touch.tap=false;if(w.mag===0&&!rel&&!want&&w.cool<=0&&!w.needsPump)reload();}
  // helping a teammate up takes holding the button
  const held=target&&(keys.KeyF||keys.KeyE||touch.use||pad.on&&pad.use);if(held&&target.type==='mate'){hold+=dt;if(hold>R.HELP.time){hold=0;helpUp(target.seat);}}else hold=0;
 }
 // reload
 if(rel&&live&&w){rel.t+=dt/rel.d;const s=wstats(w);if(s.shells){if(rel.t>.55&&!rel.in){rel.in=true;R.load(w,1);sfx('shell');hooks.changed();}if(rel.t>=1){if(w.mag<s.mag)rel={...rel,t:0,in:false};else{rel=null;sfx('rack');}}}
  else{if(rel.t>.18&&!rel.out){rel.out=true;w.magIn=false;sfx('magOut');const m=buildMag(w.id,heldMat);addBody(m,gun.root.localToWorld(gun.well.clone()),V(0,-.6,0),{r:.025,life:7,spin:5,onHit:(b,v)=>sfx('clink',b.p,v)});}if(rel.t>.6&&!rel.in){rel.in=true;w.magIn=true;sfx('magIn');}if(rel.t>.8&&!rel.ld){rel.ld=true;R.load(w,Infinity);sfx('slideHome');hooks.changed();}if(rel.t>=1)rel=null;}}
 else if(!rel&&w&&w.magIn===false)w.magIn=true;
 // melee
 if(swing>=0&&live){swing+=dt/.46;if(swing>.34&&!swung){swung=true;const d=fwd();let n=0;const near=zombies.filter(z=>!z.dead).map(z=>({z,dx:z.x-G.player.x,dz:z.z-G.player.z})).map(o=>({...o,l:Math.hypot(o.dx,o.dz)})).filter(o=>o.l<1.95&&(o.dx*d.x+o.dz*d.z)/o.l>.5).sort((a,b)=>a.l-b.l);for(const o of near){if(n++>1)break;const dir=V(o.dx/o.l*.8+Math.cos(yaw)*-.5,.15,o.dz/o.l*.8+Math.sin(yaw)*.5).normalize(),hd=pitch>-.25;damage(o.z,R.meleeDmg(G.melee),o.z.j[hd?0:1].clone(),dir,(G.melee?5*(R.MELEE[G.melee].knock||1):6.5),hd?'head':'body',{melee:true,stun:G.melee?.5:.9,sever:G.melee==='axe'});if(!G.melee&&!o.z.heavy){o.z.kx+=o.dx/o.l*3.4;o.z.kz+=o.dz/o.l*3.4;}sfx(G.melee?'whack':'thud',o.z.j[1],G.melee?1:3);shake=.5;}}if(swing>=1)swing=-1;}
 // camera
 const bx=Math.sin(bob)*.022*(1-ads*.8),by=Math.abs(Math.cos(bob))*.03*(1-ads*.8);kv+=(-kick*260-kv*22)*dt;kick+=kv*dt;rv+=(-rise*170-rv*17)*dt;rise+=rv*dt;shake=Math.max(0,shake-dt*2.4);
 const reduce=document.documentElement.dataset.arcadeMotion==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches,sh=reduce?0:shake*.02;
 const drop=G.over?Math.min(1.25,(G.fall=(G.fall||0)+dt*2.2)):(G.fall=Math.max(0,Math.min(.82,(G.fall||0)+(G.down?2.2:-3)*dt)));G.head.set(G.player.x,1.62-drop,G.player.z);camera.position.set(G.head.x+(reduce?0:bx*Math.cos(yaw)),G.head.y+(reduce?0:by),G.head.z-(reduce?0:bx*Math.sin(yaw)));camera.rotation.set(pitch+rise*.45+(Math.random()-.5)*sh,yaw+(Math.random()-.5)*sh,drop*.5,'YXZ');
 const asp=innerWidth/innerHeight,base=72-ads*17,fov=asp<1?Math.min(100,2*Math.atan(Math.tan(base*Math.PI/360)*Math.min(1.5,1/asp))*180/Math.PI):base;if(Math.abs(camera.fov-fov)>.05){camera.fov=fov;camera.updateProjectionMatrix();}
 sampleLight(G.player.x,G.player.z,heldMat.userData.bake.value).multiplyScalar(1.1).addScalar(.08);
 // view model
 const sw=Math.min(1,switchT/.28);view.rotation.set(0,0,0);
 swayX*=Math.exp(-dt*9);swayY*=Math.exp(-dt*9);hr.root.visible=!!gun;if(!gun)hl.root.visible=false;if(gun){if(gun.hinge){const o=!!rel||w.mag<=0&&w.cool<=.05;if(o&&!w.open){sfx('slideBack');for(let i=0;i<2&&w.fired;i++)eject(gun.root.localToWorld(gun.eject.clone()),V(Math.sin(yaw)*1.2+(Math.random()-.5)*.5,.4,Math.cos(yaw)*1.2),true);w.fired=false;}w.open=o;}animGun(gun,w,dt);const r=rel?Math.sin(Math.min(1,rel.t)*Math.PI):0,g=gun.root,hx=.15,hy=-.17,hz=w&&R.WEAPONS[w.id].long?-.3:-.4,q=swing>=0?Math.sin(swing*Math.PI):0,m=club?q:0,sv=club?0:q;g.position.set(hx*(1-ads)+bx*.5-r*.03+m*.15,hy*(1-ads)+(-gun.sight)*ads-by*.4-sw*.25-r*.05-m*.25,hz*(1-ads)+(-.3)*ads+kick-sv*.24);g.rotation.set(rise+r*.38-sw*.7-m*.5+sv*.35+swayY*(1-ads*.7)-runK*.35,(1-ads)*.035+r*.3+swayX*(1-ads*.7)+runK*.55,r*-.42+sv*.8+(1-ads)*bx-swayX*.8,'YXZ');g.position.y-=runK*.05;
  hr.root.position.copy(g.position);hr.root.quaternion.copy(g.quaternion);const fo=gun.fore||V(-.005,-.02,.02);let off=fo.clone();if(gun.id==='shotgun')off.z+=gun.slideAt*gun.travel;if(rel){const k=rel.t<.3?rel.t/.3:rel.t<.6?1-(rel.t-.3)/.3:1-Math.min(1,(rel.t-.6)/.2);off.lerp(gun.well.clone().add(V(0,-.22*k-.03,.03)),Math.min(1,Math.min(rel.t,1-rel.t)*6));}
  g.updateMatrix();hl.root.position.copy(off.applyMatrix4(g.matrix));hl.root.quaternion.copy(g.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,gun.fore?1.25:.25)));hl.root.visible=nadeT<=.3;hr.curl(.35+(w?.trig?.3:0),.9,dt*20);hl.curl(.75,.75,1);}
 if(club){club.visible=swing>=0;if(swing>=0){const t=swing;club.position.set(.3-.55*Math.min(1,t*1.7),-.25+.1*Math.sin(t*3),-.38);club.rotation.set(.5-t*.5,-.9+2.3*Math.min(1,t*1.7)*1,-.9,'YXZ');hl.root.visible=true;hl.root.position.copy(club.position);hl.root.quaternion.copy(club.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(1.3,0,0)));}}
 // what can be used
 target=null;if(live){let b=9;const d=fwd();for(const it of items){if(it.type==='mate'&&!it.label())continue;const dx=it.pos.x-G.head.x,dy=it.pos.y-G.head.y,dz=it.pos.z-G.head.z,l=Math.hypot(dx,dz);if(l>2.15)continue;if(l>.6&&(dx*d.x+dz*d.z)/l<.55)continue;const k=l+1.6*(1-(dx*d.x+dy*d.y+dz*d.z)/(Math.hypot(dx,dy,dz)||1));if(k<b&&it.label()){b=k;target=it;}}}
 listen(G.head,fwd(),V(0,1,0));const low=clamp(1-G.hp/G.maxHp);heart(live?clamp((low-.45)*1.9):0,dt);hud(dt,low,live);
}
function shoot(w,st){const p=G.head,d=fwd();d.y+=rise*.2;d.normalize();gun.root.updateWorldMatrix(true,false);const mz=gun.root.localToWorld(gun.muzzle.clone());
 if(touch.on||pad.on){let best=null,bd=.075;for(const z of zombies){if(z.dead)continue;for(const j of [0,1]){const v=z.j[j].clone().sub(p),l=v.length();if(l>24)continue;const a=v.divideScalar(l).distanceTo(d);if(a<bd){bd=a;best=v;}}}if(best)d.lerp(best,.7).normalize();}
 fire(w,p.clone(),d,{aim:ads>.6?.45:1+Math.min(1.4,Math.hypot(G.player.vx,G.player.vz)*.3),muzzleAt:mz,right:V(Math.cos(yaw),0,-Math.sin(yaw)).multiplyScalar(lefty()?-1:1),ejectAt:gun.root.localToWorld(gun.eject.clone())});w.fired=true;w.spin=(w.spin||0)+1;gun.cycle=1;const k=st.kick*(1-ads*.35);kv+=1.1*k;rv+=1.05*k;shake=Math.min(.6,shake+k*.14);hudKey='';}
export function message(t,s=''){const m=$('#message');m.replaceChildren();const a=document.createElement('strong');a.textContent=t;m.append(a);if(s){const b=document.createElement('span');b.textContent=s;m.append(b);}m.classList.add('on');msgT=2.6;}
/** Your teammates and how they are doing. */
let teamKey='';function team(){const l=net.on?[...mates.values()]:[],k=l.map(m=>m.name+Math.ceil(m.hp/12.5)+m.down).join('|');if(k===teamKey)return;teamKey=k;$('#team').replaceChildren(...l.map(m=>{const d=document.createElement('div'),b=document.createElement('strong'),h=document.createElement('span');b.textContent=m.name;d.classList.toggle('down',m.down);if(m.down)h.textContent='Down';else h.append(...Array.from({length:8},(_,i)=>{const e=document.createElement('i');e.classList.toggle('out',i>=Math.ceil(m.hp/12.5));return e;}));d.append(b,h);return d;}));}
/** Where your head and hands are, for the others to see. */
function stance(){const S=lefty()?-1:1,w=weapon(),q=new THREE.Quaternion().setFromEuler(new THREE.Euler(pitch,yaw,0,'YXZ')),eye=G.head.clone(),sw=swing>=0?Math.min(1,swing*1.6):-1,club_=sw>=0&&G.melee,long=w&&R.WEAPONS[w.id].long,at=(x,y,z)=>eye.clone().add(V(x*S,y,z).applyQuaternion(q)),x=.16*(1-ads*.8),y=-.24+ads*.12,z=long?-.3:-.42;
 const gp=sw>=0?at(.34-.6*sw,-.2+.1*Math.sin(sw*3),-.42):at(x,y,z),gq=q.clone();if(club_)gq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(.5-sw*.5,(-.9+2.3*sw)*S,-.9*S,'YXZ')));else if(runK>.1)gq.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(-.4*runK,.5*runK*S,0,'YXZ')));
 const f=gun?.fore||V(-.03,-.03,.03),hq=gq.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0,0,(gun?.fore?1.1:.3)*S))),op=rel?gp.clone().add(V(-.04*S,-.18+.12*Math.cos(rel.t*9),.02).applyQuaternion(q)):gp.clone().add(V(f.x*S,f.y,f.z).applyQuaternion(gq)),a={p:gp,q:gq},b={p:op,q:hq},id=club_?G.melee:w?.id||'';
 return {o:{eye,q,yaw,tall:1.65,vx:G.player.vx||0,vz:G.player.vz||0,gunSide:S,hands:!w&&!club_?{}:S>0?{right:a,left:b}:{left:a,right:b}},h:S>0?['',id,0]:[id,'',0]};}
const keyed=s=>s==='{keys}'?(touch.on?'Drag on the left to walk and on the right to look. Tap FIRE to shoot':pad.on?'Left stick walks, right stick looks. Right trigger fires':(lefty()?'IJKL walks':'WASD walks')+', the mouse looks. Left click fires, R reloads'):s.replace(/\{(\w+)\}/g,(_,k)=>({use:['F','USE','X'],load:['R','LOAD','X'],pack:['Tab','PACK','View'],hit:['V','HIT','the right bumper']})[k]?.[touch.on?1:pad.on?2:0]||k);
/** What standing here would do, and whether you can pay for it. */
const offer=s=>{const m=/^(.*) · (\d+) scrap$/.exec(s);if(!m)return s;const need=+m[2]-G.points,name=/^(Build|Repair)/.test(m[1])?m[1]:'Buy '+(m[1]==='Grenade'?'a grenade':m[1].startsWith('Hot soup')?'h'+m[1].slice(1):m[1].startsWith('Soup')?'s'+m[1].slice(1):m[1]);return need>0?m[1]+': '+m[2]+' scrap, you need '+need+' more':name+' · '+m[2]+' scrap';};
export const flatHooks={message,tip(t,s){message(t,keyed(s));msgT=6.5;},pose:stance,down(v){clear();if(v){rel=null;swing=-1;message('You are down','A teammate can help you up, or hold on until the wave ends');}},facing:()=>fwd(),hurt(n,z){hurtT=.9;shake=.9;if(z)hurtDir=Math.atan2(z.x-G.player.x,-(z.z-G.player.z))+yaw;},roundStart(r){const e=$('#round-big');e.textContent='WAVE '+r;e.classList.remove('go');void e.offsetWidth;e.classList.add('go');},blast(p){shake=Math.min(1.4,8/(1+p.distanceTo(G.head)));},
 lesson(s,i,n){const e=$('#lesson');e.hidden=!s;if(!s)return;$('#lesson strong').textContent=s.t;$('#lesson span').textContent=touch.on?s.touch:pad.on?s.pad:s.keys;$('#lesson em').replaceChildren(...Array.from({length:n},(_,k)=>{const d=document.createElement('i');d.classList.toggle('done',k<i);return d;}));e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop');}};
/** Waves up to ten are scratched in as tallies. */
let tagged=-1;function roundTag(){if(tagged===G.round)return;tagged=G.round;const e=$('#round');if(!G.round||G.round>10){e.textContent=G.round||'–';return;}const c=document.createElement('canvas'),b=Math.ceil(G.round/5);c.width=b*100-8;c.height=92;const x=c.getContext('2d');x.translate(14,10);tally(x,G.round,0,0,72,PAINT.rust);e.replaceChildren(c);}
function hud(dt,low,live){const boss=bossAlive(),bp=boss&&!G.over?Math.ceil(boss.hp/boss.max*24)+'/'+Math.ceil(Math.max(0,boss.door||0)/(boss.doorMax||1)*24)+'/'+boss.kind:'';const gt=G.over||bp?'':status(),ge=$('#goal');if(ge.textContent!==gt)ge.textContent=gt;ge.classList.toggle('on',!!gt&&!G.lesson);ge.classList.toggle('hot',G.phase==='break'&&G.rest<4);msgT-=dt;if(msgT<=0)$('#message').classList.remove('on');hurtT=Math.max(0,hurtT-dt*1.3);const H=$('#hurt');H.style.opacity=Math.max(clamp(low*1.6-.7)*.9,hurtT);const di=$('#hurt-dir');di.style.opacity=hurtT;di.style.transform=`rotate(${hurtDir}rad)`;
 $('#cross').style.opacity=ads>.5||!live?0:1;const p=hold>0&&target?.type==='mate'?'Helping '+mates.get(target.seat)?.name+' up · '+Math.ceil(R.HELP.time-hold):offer(target?.label()||'');team();$('#b-use').classList.toggle('show',!!p);const w=weapon(),key=[p,G.points,G.round,w?.mag,w?.id,G.nades,G.pack.length,bp,Math.ceil(G.hp),G.maxHp,touch.on,pad.on,hold>0].join();if(key===hudKey)return;
 hudKey=key;$('#boss').hidden=!bp;if(bp){const n=+bp.split('/')[0],d=+bp.split('/')[1],e=$('#boss div');$('#boss strong').textContent=R.BOSSES[boss.kind].name;if(e.childElementCount!==24)e.replaceChildren(...Array.from({length:24},()=>document.createElement('i')));[...e.children].forEach((q,i)=>{q.classList.toggle('out',i>=n);q.classList.toggle('iron',i<d);});}$('#prompt').textContent=p;$('#prompt').classList.toggle('short',/you need \d+ more/.test(p));$('#prompt').hidden=!p;$('#prompt').dataset.key=touch.on||/you need \d+ more/.test(p)?'':pad.on?'X':'F';$('#points span').textContent=G.points;roundTag();$('#ammo').hidden=!w;if(w){$('#ammo b').textContent=w.mag;$('#ammo span').textContent='/ ∞';$('#ammo small').textContent=wstats(w).name;$('#ammo').classList.toggle('low',w.mag<=wstats(w).mag*.25);}$('#nades').textContent='●'.repeat(G.nades);$('#b-pack').dataset.n=R.packed(G.pack)||'';
 const hp=$('#hp'),n=Math.round(G.maxHp/12.5);if(hp.childElementCount!==n)hp.replaceChildren(...Array.from({length:n},()=>document.createElement('i')));const up=Math.ceil(G.hp/12.5-.01);[...hp.children].forEach((e,i)=>e.classList.toggle('out',i>=up));hp.classList.toggle('low',G.hp<G.maxHp*.35);}
export function face(y,p=0){yaw=y;pitch=p;}
