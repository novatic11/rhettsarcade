// Headset play. Everything is done with your hands: draw, aim, reload, swing, block, lift, pull, drink and throw.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {G,hooks,settings,items,heldMat,wstats,use,fire,damage,throwGrenade,eat,weapon,save,setHand,diff,report,status,look as myLook,setLook,stow as toPack,unpack,packGun,packMelee,hangSlot} from './game.js';
import {Person,LOOK,stepLook,randomLook,handLook,mirrored} from './person.js';
import {Panels} from './panels.js';
import {pegOf} from './gear.js';
import {tell} from './lesson.js';
import {net} from './net.js';
import {who,nickname,discover,create,join,leave as quitRoom,helpUp,mateDown,mates,hostName} from './coop.js';
import {MAPS} from './maps.js';
import {pushOut,sampleLight,lit,brushSign,place} from './level.js';
import {zombies,touch,shoveCorpse,showZombies} from './zombies.js';
import {addBody,bodies,removeBody,eject,spray,wallHit} from './fx.js';
import {buildGun,buildMelee,buildMag,buildHand,buildCan,buildGrenade,animGun,buildShown,buildBag,buildBuckle,buildRoll} from './guns.js';
import {plank as woodPlank,plate,boards,paint,tally,PAINT} from './scrap.js';
import {Board,Gauge} from './vrui.js';
import {sfx,listen,heart,setVolume} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),Q=()=>new THREE.Quaternion(),UP=V(0,1,0),clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
let scene,rig,camera,renderer,ui,play_,lesson_,quit,active=false,bodyYaw=0,seat=0,seatT=0,snapReady=true,moveK=0,stepT=0,msg='',msgT=0,watchKey='',hurtA=0,bounds=0;
const headQ=Q(),headF=V(),models=[null,null],slots={};let meleeObj,meleeId,vig,watch,hint,hintDue=false,self,tall=1.65,tallDue=false,mirror=null,lobbyDue=false,later=null,menuSeen=false,P_page='main';
export const hands={};let tipLeft=0;
class Hand{constructor(side){this.side=side;this.sd=side==='right'?1:-1;this.g=new THREE.Group();this.g.name=side;this.pos=V();this.aim=Q();this.gq=Q();this.vel=V();this.hist=[];this.b={};this.p={};this.held=null;this.pts=[];this.seen=false;}
 dress(o){if(this.model)this.g.remove(this.model.root);this.model=buildHand(this.sd,heldMat,o);this.g.add(this.model.root);}
 get other(){return hands[this.side==='right'?'left':'right'];}
 pulse(a,ms){const h=this.src?.gamepad;try{(h?.hapticActuators?.[0])?.pulse?.(Math.min(1,a),ms);}catch{}}
}
const main=()=>hands[settings.hand],off=()=>main().other;

export function initVR(o){({scene,rig,camera,renderer,play:play_,lesson:lesson_,quit}=o);
 for(const s of ['left','right']){hands[s]=new Hand(s);hands[s].g.visible=false;scene.add(hands[s].g);}
 // your own body: the arms run from its shoulders to your hands
 self=new Person(scene,heldMat,{own:true,hands:false});slots.nade=[0,1,2,3].map(()=>{const g=buildGrenade(heldMat);self.root.add(g);return g;});slots.bag=buildBag(heldMat);slots.buckle=buildBuckle(heldMat);self.root.add(slots.bag,slots.buckle);dress();self.visible=false;roll.g=new THREE.Group();roll.g.add(buildRoll(heldMat));roll.g.visible=false;scene.add(roll.g);
 vig=new THREE.Mesh(new THREE.PlaneGeometry(3,3),new THREE.ShaderMaterial({transparent:true,depthTest:false,depthWrite:false,uniforms:{red:{value:0},dark:{value:0},fade:{value:1}},vertexShader:'varying vec2 u;void main(){u=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec2 u;uniform float red;uniform float dark;uniform float fade;void main(){float r=length(u);float a=smoothstep(.34,.72,r)*red;float d=smoothstep(.36,.5,r)*dark;gl_FragColor=vec4(vec3(.13,.085,.05)*a*(1.-d),max(max(a*.85,d),fade));if(fade>.0)gl_FragColor.rgb*=1.-fade;}'}));
 vig.renderOrder=99;vig.frustumCulled=false;vig.position.z=-.5;camera.add(vig);vig.visible=false;
 watch=new Gauge();ui=makePanel();
 hint=new Board(scene);shelf.b=new Board(scene);shelf.b.shy=true;
}

function dress(){const l=myLook();self.setLook(l,settings.hand==='left');for(const s in hands)hands[s].dress(handLook(l));mirror?.body.setLook(l,settings.hand==='right');}
// ---------- session ----------
export function enter(session,floor){active=true;G.vr=true;seat=floor?0:1.6;seatT=floor?.8:0;renderer.xr.setReferenceSpaceType(floor?'local-floor':'local');self.visible=vig.visible=true;vig.material.uniforms.fade.value=1;for(const s in hands){hands[s].g.visible=true;hands[s].held=null;}syncModels(true);}
export function begin(){tipLeft=0;HELPING.seat=-1;shelf.b.close(true);closeRoll(true);resetPose();syncModels(true);ui.close(true);hint.close(true);hintDue=true;vig.material.uniforms.fade.value=1;}
/** The main menu, standing inside the place you picked last. */
export function lobby(){shelf.b.close(true);resetPose();syncModels(true);ui.close(true);hint.close(true);hintDue=false;G.paused=true;lobbyDue=true;vig.material.uniforms.fade.value=1;}
/** Goes dark first, so building a place never freezes the picture in your face. */
function blink(fn){vig.material.uniforms.fade.value=1;later={n:3,fn};}
export function leave(){active=false;G.vr=false;for(const s in hands){const h=hands[s];if(h.held)let_go(h,true);h.g.visible=false;}self.visible=vig.visible=false;closeRoll(true);closeMirror();hint.close(true);shelf.b.close(true);watch.g.visible=false;ui.close(true);for(const m of models)if(m)m.root.visible=false;if(meleeObj)meleeObj.visible=false;rig.position.set(0,0,0);rig.rotation.set(0,0,0);}
/** Everything you can buy, take or fix also comes to you: walk up to it and a small board hangs at your own height. */
const shelf={b:null,key:'',set:[],from:V(),pos:V(),hush:0,look:0,pick:''};
const pistolRow={t:'TAKE YOUR PISTOL',big:true,fn(){const h=hint.by;if(h&&!h.held&&models[0])takeGun(h,models[0]);}};
const HELPING={seat:-1,t:0};
const groupOf=it=>it.type==='gun'&&!it.bench?'g'+Math.round(it.pos.x*9)+','+Math.round(it.pos.z*9):it.type==='pad'?it.type+items.indexOf(it):it.type==='mate'?'m'+it.seat:'bench';
const bare=s=>s.split(' · ')[0];
function shelfRow(it){const price=(id,cost)=>()=>G.armory[id]?'Yours':cost+' scrap',go=()=>takeUI(it,shelf.b.by);
 if(it.type==='gun'||it.type==='melee'){const d=it.type==='gun'?R.WEAPONS[it.id]:R.MELEE[it.id];return {t:d.name,v:price(it.id,d.cost),mid:true,fn:go};}
 if(it.type==='nade')return {t:'Grenade',v:()=>R.NADE_COST+' scrap',mid:true,fn:go};if(it.type==='can')return {t:'Soup, heals '+R.SOUP.heal,v:()=>R.SOUP.cost+' scrap',mid:true,fn:go};
 if(it.type==='bell')return {t:bare(it.label()),mid:true,fn:go};
 if(it.type==='pad'){const l=it.label().split(' · ');return {t:l[0],v:()=>l[1],mid:true,fn:go};}return {t:'Help '+mates.get(it.seat).name+' up',mid:true,fn:go};}
/** Says why a button did nothing. */
function refuse(it,h){const m=/ · (\d+) scrap$/.exec(it.label()||''),need=m?+m[1]-G.points:0;h.pulse(.8,120);if(need>0)shelf.b.setNote?.(['You need '+need+' more scrap']);}
function takeUI(it,h){if(!h||G.down||G.over||!it.label())return;const from=G.points;
 if(it.type==='mate'){HELPING.seat=it.seat;HELPING.t=0;return;}
 if(it.type==='gun'){const H=G.waiting?h:main(),s=G.slots.findIndex(s=>!s),slot=s>=0?s:H.held?.kind==='gun'?H.held.m.slot:G.cur;if(!use(it,{slot}))return refuse(it,h);if(H.held)let_go(H,true);syncModels();takeGun(H,models[slot]);}
 else if(it.type==='melee'){if(!use(it))return refuse(it,h);syncModels();const H=[off(),h,h.other].find(q=>q.seen&&!q.held);if(H){H.held={kind:'melee'};attach(H,meleeObj);}}
 else if(!use(it))return refuse(it,h);
 h.pulse(.7,70);}
function shelfTick(dt){const B=shelf.b,shut=()=>{if(B.open)B.close(true);shelf.key='';};shelf.hush=Math.max(0,shelf.hush-dt);
 if(HELPING.seat>=0){const m=mates.get(HELPING.seat);if(!m?.down||Math.hypot(m.item.pos.x-G.head.x,m.item.pos.z-G.head.z)>1.9||G.down)HELPING.seat=-1;else{HELPING.t+=dt;msg='Helping '+m.name;msgT=.3;if(HELPING.t>R.HELP.time){helpUp(HELPING.seat);HELPING.seat=-1;for(const s in hands)hands[s].pulse(1,200);}}}
 if(G.paused||G.over||G.down||G.waiting||roll.open||ui.open||hint.open&&G.lesson&&hint.t<1)return shut();
 if(zombies.some(z=>!z.dead&&z.state==='in'&&Math.hypot(z.x-G.head.x,z.z-G.head.z)<1.9)){shelf.hush=.8;return shut();}if(shelf.hush>0)return;
 // what you are standing at and facing
 let best=null,bs=9;for(const it of items){const dx=it.pos.x-G.head.x,dz=it.pos.z-G.head.z,d=Math.hypot(dx,dz);if(d>1.75||!it.label())continue;const face=(dx*fwdV.x+dz*fwdV.z)/(d||1);if(d>.45&&face<.3)continue;const s=d+(1-face)*.8-(groupOf(it)===shelf.pick?.35:0);if(s<bs){bs=s;best=it;}}
 if(!best){shelf.look=0;if(!B.open||G.head.distanceTo(shelf.from)>.55||strayed(B,1.3))shut();else if(!shelf.set.some(it=>it.label()))shut();}
 if(best){const g=groupOf(best);if(g!==shelf.pick){shelf.pick=g;shelf.look=0;}shelf.look+=dt;const set=items.filter(it=>groupOf(it)===g&&it.label()).sort((a,b)=>(a.type==='bell')-(b.type==='bell')),key=g+set.map(it=>it.type+(it.id||'')+(it.type==='pad'||it.type==='bell'?it.label():'')).join(),moved=B.open&&(Math.hypot(G.head.x-shelf.from.x,G.head.z-shelf.from.z)>.5||Math.abs(G.head.y-shelf.from.y)>.3||strayed(B,1.2));
  if((key!==shelf.key||moved)&&shelf.look>.22&&!B.fire){const still=B.open&&!moved&&shelf.key.startsWith(g);if(!still){const q=best.pos,dx=q.x-G.head.x,dz=q.z-G.head.z,side=g==='bench'?0:best.type==='pad'?.25:.3,f=V(dx,0,dz);if(f.length()<.2||g==='bench')f.copy(fwdV);f.normalize().applyAxisAngle(UP,-side*main().sd);const eye=G.head.clone().add(V(0,set.length>3?-.13:-.2,0)),d=clamp(wallHit(eye,f,.7).t-.06,g==='bench'?.46:.36,.52);shelf.pos.copy(eye).addScaledVector(f,d);shelf.from.copy(G.head);shelf.size=clamp(d/.56,.62,.95);}
   shelf.key=key;shelf.set=set;B.show({rows:set.map(shelfRow),note:['You have '+G.points+' scrap'],plain:true,at:shelf.pos,face:shelf.from,scale:shelf.size,width:.5,still});shelf.pts=G.points;}}
 if(B.open&&shelf.pts!==G.points){shelf.pts=G.points;B.setNote?.(['You have '+G.points+' scrap']);}
 B.step(dt,[main(),off()]);}
export const isActive=()=>active,look=()=>headF;
let needReset=true;function resetPose(){needReset=tallDue=true;}

// ---------- models that live on your body or in your hands ----------
function syncModels(force){
 for(let i=0;i<2;i++){const w=G.slots[i],m=models[i];if(force||m&&(m.w!==w)||!m&&w){if(m){m.root.parent?.remove(m.root);for(const s in hands){const h=hands[s];if(h.held?.kind==='gun'&&h.held.m===m){h.held=null;if(h.other.held?.gun===h)h.other.held=null;}}}
   if(w){const n=buildGun(w.id,heldMat);n.w=w;n.slot=i;n.kick=0;n.kv=0;n.rise=0;n.rv=0;scene.add(n.root);models[i]=n;}else models[i]=null;}}
 if(force||meleeId!==G.melee){meleeObj?.parent?.remove(meleeObj);meleeObj=G.melee?buildMelee(G.melee,heldMat):null;meleeId=G.melee;if(meleeObj)scene.add(meleeObj);for(const s in hands)if(hands[s].held?.kind==='melee')hands[s].held=null;}
}
const inHand=m=>Object.values(hands).find(h=>h.held?.kind==='gun'&&h.held.m===m);
const meleeHand=()=>Object.values(hands).find(h=>h.held?.kind==='melee');
const rightV=V(),fwdV=V(),tmp=V(),tmp2=V(),tq=Q(),e0=new THREE.Euler();
const at=(r,y,f)=>V(G.head.x+rightV.x*r+fwdV.x*f,y,G.head.z+rightV.z*r+fwdV.z*f);
function slotSpots(){const s=settings.hand==='right'?1:-1;return {hip:self.at(.215*s,.03,.0),back:self.at(.2*s,.6,-.12),club:self.at(-.2*s,.6,-.12),belt:self.at(-.15*s,.02,.14),chest:self.at(-.09*s,.34,.15)};}
function gunSlots(){const a=models[0],b=models[1],L=m=>R.WEAPONS[m.id].long;if(a&&b){if(L(a)&&!L(b))return {hip:b,back:a};return {hip:a,back:b};}const m=a||b;return !m?{}:L(m)?{back:m}:{hip:m};}

// ---------- the pack: a satchel you pull round by its buckle and roll open in front of you ----------
const roll={open:false,g:null,cells:[],yaw:0,k:0,key:'',off:0};
const buckleAt=()=>self.at(.105*(settings.hand==='right'?1:-1),.3,.165);
function openRoll(h){roll.open=true;G.packs++;roll.k=0;roll.yaw=bodyYaw;roll.key='';roll.g.visible=true;sfx('pack',h?.pos);}
function closeRoll(quiet){if(!roll.open)return;roll.open=false;roll.g.visible=false;if(!quiet)sfx('pack',G.head);}
const toggleRoll=h=>roll.open?closeRoll():openRoll(h);
/** Lays the pack's contents out: a long gun fills a row, everything else half of one. */
function fillRoll(){const key=G.pack.map(i=>i.kind+(i.w?.id||i.id||'')).join();if(key===roll.key)return;roll.key=key;for(const c of roll.cells)roll.g.remove(c.obj);roll.cells=[];let n=0;G.pack.forEach((i,k)=>{const big=R.room(i)===2,row=n>>1,col=n%2,obj=new THREE.Group();let m;if(i.kind==='soup'){m=buildCan(0xa85a3a,heldMat);m.scale.setScalar(.85);}else{m=buildShown(i.kind==='gun'?i.w.id:i.id,heldMat);const b=m.geometry.boundingBox,L=b.max.z-b.min.z,k=Math.min((big?.46:.21)/L,.1/(b.max.y-b.min.y),.8);m.rotation.y=Math.PI/2;m.scale.setScalar(k);m.position.set(-(b.min.z+b.max.z)/2*k,-(b.min.y+b.max.y)/2*k,0);}obj.add(m);obj.position.set(big?0:(col-.5)*.265,(1-row)*.122,.035);roll.g.add(obj);roll.cells.push({obj,i,hot:0});n+=big?2:1;});}
function rollTick(dt){if(!roll.open)return;fillRoll();roll.k+=(1-roll.k)*Math.min(1,dt*12);const turn=Math.atan2(Math.sin(bodyYaw-roll.yaw),Math.cos(bodyYaw-roll.yaw));if(Math.abs(turn)>1.5)return closeRoll();const s=Math.sin(roll.yaw),c=Math.cos(roll.yaw);roll.g.position.set(G.head.x-s*.4,G.head.y-.47-(1-roll.k)*.2,G.head.z-c*.4);roll.g.rotation.set(-.85,roll.yaw,0,'YXZ');roll.g.scale.setScalar(.35+.65*roll.k);roll.g.updateMatrixWorld(true);
 for(const q of roll.cells){const near=Object.values(hands).some(h=>h.seen&&!h.held&&reach(h)?.cell===q);q.hot+=((near?1:0)-q.hot)*Math.min(1,dt*16);q.obj.position.z=.035+q.hot*.03;q.obj.rotation.z=Math.sin(G.time*9)*.05*q.hot;if(near&&roll.said!==q){roll.said=q;msg=q.i.kind==='soup'?'Soup':(R.WEAPONS[q.i.w?.id]||R.MELEE[q.i.id]).name;msgT=1.4;}}}
const overRoll=h=>{if(!roll.open)return false;const p=roll.g.worldToLocal(h.pos.clone());return Math.abs(p.x)<.36&&Math.abs(p.y)<.27&&p.z>-.12&&p.z<.24;};
/** Letting go over the open pack puts the thing in it; letting go at its own board hangs it up. */
function putAway(h){const k=h.held;if(!['gun','melee','can','body'].includes(k?.kind))return false;
 if(k.kind==='gun'){const p=pegOf(k.m.id);if(p&&p.pos.distanceTo(h.pos)<.42&&G.armory[k.m.id]){const o=h.other;if(o.held?.gun===h)o.held=null;h.held=null;k.m.root.visible=false;hangSlot(k.m.slot);syncModels();h.pulse(.6,60);return true;}}
 if(!overRoll(h))return false;let ok=false;
 if(k.kind==='gun'){h.held=null;if(h.other.held?.gun===h)h.other.held=null;scene.add(k.m.root);ok=packGun(k.m.slot);}
 else if(k.kind==='melee'){h.held=null;scene.add(meleeObj);ok=packMelee();}
 else if(k.kind==='can'||k.b.soup){ok=toPack({kind:'soup',heal:(k.kind==='can'?k.heal:k.b.heal)||R.SOUP.heal});if(ok){if(k.kind==='can')k.obj.parent?.remove(k.obj);else{k.b.held=false;removeBody(k.b);}h.held=null;}}
 if(ok)syncModels();h.pulse(ok?.7:.3,ok?60:150);return ok;}
function holdCan(h,heal){const mat=lit('uni');mat.userData.bake.value.copy(heldMat.userData.bake.value);const obj=buildCan(0xa85a3a,mat);attach(h,obj);obj.position.set(0,0,-.03);h.held={kind:'can',obj,mat,heal};sfx('clink',h.pos,1);}

// ---------- grabbing ----------
/** What would this hand pick up right now? The nearest thing wins. */
function reach(h){
 const p=h.pos,best={d:1,what:null},tryIt=(pt,r,what)=>{if(!pt)return;const d=p.distanceTo(pt)/r;if(d<best.d){best.d=d;best.what=what;}},o=h.other;
 if(o.held?.kind==='gun'){const m=o.held.m;if(m.fore)tryIt(m.root.localToWorld(V().copy(m.fore)),.17,{k:'fore',m});if(m.w.magIn&&!R.SHELLS.has(m.id)&&(m.w.needsPump||settings.reload==='full'))tryIt(m.root.localToWorld(V().copy(m.rack)),.1,{k:'rack',m});}
 if(roll.open){for(const q of roll.cells)tryIt(q.obj.getWorldPosition(V()),.15,{k:'pack',cell:q});if(best.what)return best.what;}
 tryIt(buckleAt(),.1,{k:'buckle'});
 for(const it of items){if(Math.abs(it.pos.x-p.x)>2||Math.abs(it.pos.z-p.z)>2)continue;if(!it.label())continue;tryIt(it.pos,it.type==='gun'||it.type==='melee'?.34:it.type==='pad'?.36:it.type==='mate'?.62:.22,{k:'item',it});}
 for(const b of bodies)if((b.kind==='prop')&&!b.held)tryIt(b.p,.13+b.r,{k:'body',b});
 const s=slotSpots(),g=gunSlots();if(g.hip&&!inHand(g.hip))tryIt(s.hip,.24,{k:'gun',m:g.hip});if(g.back&&!inHand(g.back))tryIt(s.back,.26,{k:'gun',m:g.back});if(meleeObj&&!meleeHand())tryIt(s.club,.26,{k:'melee'});
 if(G.waiting&&g.hip&&!inHand(g.hip)&&h!==main()){const m=main().sd;tryIt(self.at(-.215*m,.03,0),.24,{k:'gun',m:g.hip});}// the first draw picks the gun hand
 const aw=o.held?.kind==='gun'?o.held.m.w:null;if(aw)tryIt(s.belt,.25,{k:'ammo',m:o.held.m});if(G.nades>0)tryIt(s.chest,.15,{k:'nade'});
 return best.what;
}
const attach=(h,obj)=>{obj.visible=true;h.g.add(obj);obj.position.set(0,0,0);obj.quaternion.identity();};
function takeGun(h,m){if(G.waiting&&h.side!==settings.hand)setHand(h.side);m.root.scale.x=h.sd;// a mirrored gun throws its brass away from your face
 h.held={kind:'gun',m};G.cur=m.slot;attach(h,m.root);h.pulse(.5,40);sfx('grab',h.pos);if(G.waiting){G.waiting=false;if(!net.on)G.rest=R.FIRST_BREAK;if(!G.lesson)hint.close();}hooks.changed();}
function grab(h){
 const w=reach(h);h.pulse(w?.35:.05,w?30:10);if(!w)return;
 if(w.k==='fore'){h.held={kind:'fore',gun:h.other,base:axis(w.m,h.pos)};return;}
 if(w.k==='rack'){h.held={kind:'rack',gun:h.other,base:axis(w.m,h.pos),pull:0};return;}
 if(w.k==='gun')return takeGun(h,w.m);
 if(w.k==='melee'){h.held={kind:'melee'};attach(h,meleeObj);sfx('grab',h.pos);return;}
 if(w.k==='ammo'){const obj=buildMag(w.m.id,heldMat);attach(h,obj);obj.position.set(0,-.01,-.03);h.held={kind:'mag',id:w.m.id,obj,n:8,t:0};sfx('magOut',h.pos);return;}
 if(w.k==='nade'){const obj=buildGrenade(heldMat);attach(h,obj);obj.position.set(0,.01,-.035);h.held={kind:'nade',obj};sfx('pin',h.pos);return;}
 if(w.k==='body'){w.b.held=true;h.held={kind:'body',b:w.b};sfx('grab',h.pos);return;}
 if(w.k==='buckle')return void toggleRoll(h);
 if(w.k==='pack'){const n=G.pack.indexOf(w.cell.i);if(n<0)return;const i=w.cell.i;if(i.kind==='soup'){unpack(n,-1);holdCan(h,i.heal);return;}if(i.kind==='melee'){unpack(n);syncModels();h.held={kind:'melee'};attach(h,meleeObj);return;}const s=freeSlot(h);unpack(n,s);syncModels();takeGun(h,models[s]);return;}
 const it=w.it;
 if(it.type==='mate'){h.held={kind:'help',seat:it.seat,pos:it.pos,t:0};sfx('grab',h.pos);return;}
 if(it.type==='can'){if(use(it,{hold:true})==='can')holdCan(h);else h.pulse(.8,120);return;}
 if(it.type==='bell'||it.type==='pad'||it.type==='nade'){h.pulse(use(it)?.8:.6,90);return;}
 const slot=freeSlot(h);
 const r=use(it,{slot});if(r==='weapon'){syncModels();takeGun(h,models[slot]);}else if(r==='melee'){syncModels();h.held={kind:'melee'};attach(h,meleeObj);}else if(!r)h.pulse(.8,120);
}
/** Which of your two gun places a new gun goes to: an empty one, or the one not in your other hand. */
function freeSlot(h){const was=h.other.held?.kind==='gun'?h.other.held.m.slot:-1,s=G.slots.findIndex(s=>!s);return s>=0?s:was>=0?1-was:G.cur;}
function stow(m){scene.add(m.root);m.kick=m.rise=0;}
function let_go(h,quiet){
 if(!quiet&&putAway(h))return;
 const k=h.held;h.held=null;if(!k)return;const o=h.other;
 if(k.kind==='gun'){if(o.held?.gun===h)o.held=null;stow(k.m);if(!quiet)sfx('grab',h.pos);}
 else if(k.kind==='melee'){if(meleeObj)scene.add(meleeObj);}
 else if(k.kind==='mag')k.obj.parent?.remove(k.obj);
 else if(k.kind==='nade'){k.obj.parent?.remove(k.obj);if(h.vel.length()>1.1&&!quiet){G.nades--;throwGrenade(h.pos.clone(),h.vel.clone().multiplyScalar(1.35).add(V(0,.6,0)));}}
 else if(k.kind==='body'){k.b.held=false;k.b.sleep=false;k.b.p.copy(h.pos);k.b.v.copy(h.vel).multiplyScalar(1.35);k.b.w.set(Math.random()*9,Math.random()*5,Math.random()*9);}
 else if(k.kind==='can'){const p=h.g.localToWorld(k.obj.position.clone());const b=addBody(k.obj,p,h.vel.clone(),{r:.04,life:Infinity,kind:'prop',onHit:(b,v)=>sfx('clink',b.p,v)});b.soup=true;b.heal=k.heal;b.mat=k.mat;}
}
const axis=(m,p)=>m.root.worldToLocal(tmp.copy(p)).z;

// ---------- weapons ----------
function breakOpen(h,m,open){const w=m.w;if(!!w.open===open)return;w.open=open;w.openT=0;if(open){sfx('slideBack',h.pos);h.pulse(.6,40);const at=m.root.localToWorld(m.eject.clone());for(let i=wstats(w).mag-w.mag;i>0&&w.fired;i--)eject(at,V((Math.random()-.5)*.6,.4,.9).applyQuaternion(h.g.quaternion),true);w.fired=false;}else{sfx('slideHome',h.pos);h.pulse(.9,50);h.other.pulse(.3,30);}}
function dropMag(h,m){const w=m.w;if(m.hinge)return breakOpen(h,m,!w.open);if(m.id==='shotgun'||!w.magIn){sfx('dry',h.pos);return;}w.mag=0;w.magIn=false;const obj=buildMag(m.id,heldMat),p=m.root.localToWorld(m.well.clone());m.root.getWorldQuaternion(obj.quaternion);addBody(obj,p,V(0,-.9,0).applyQuaternion(obj.quaternion).add(tmp.copy(h.vel).multiplyScalar(.5)),{r:.025,life:9,spin:4,onHit:(b,v)=>sfx('clink',b.p,v)});sfx('magOut',p);h.pulse(.5,35);hooks.changed();}
function cycled(h,m){m.w.needsPump=false;sfx('slideHome',h.pos);h.pulse(.55,35);h.other.pulse(.4,30);}
function gunTick(h,dt){
 const m=h.held.m,w=m.w,s=wstats(w),o=h.other,sup=o.held?.kind==='fore'&&o.held.gun===h,easy=settings.reload==='easy';let pull=-1;
 // support hand steers the barrel
 if(sup){tmp.copy(m.fore).applyQuaternion(h.aim).normalize();tmp2.copy(o.pos).sub(h.pos);if(tmp2.length()>.06&&tmp2.length()<.85){tmp2.normalize();tq.setFromUnitVectors(tmp,tmp2);h.g.quaternion.copy(tq.multiply(h.aim));}else if(tmp2.length()>=.85)let_go(o,true);}
 const ang=settings.gunAngle*Math.PI/180;m.kv+=(-m.kick*420-m.kv*26)*dt;m.kick+=m.kv*dt;m.rv+=(-m.rise*230-m.rv*19)*dt;m.rise+=m.rv*dt;m.root.position.set(0,0,Math.max(-.01,m.kick));m.root.rotation.set(ang+Math.max(-.05,m.rise),0,0);h.g.updateMatrixWorld(true);
 // pumping or racking by hand
 if(m.id==='shotgun'&&sup){const f=o.held,z=axis(m,o.pos);// a stroke counts from wherever your hand is, so a long or short arm both work
  if(!w.needsPump){f.base=f.far=z;w.back=false;}
  else if(!w.back){f.base=Math.min(f.base,z);pull=clamp((z-f.base)/m.travel);if(pull>.7){w.back=true;f.far=z;sfx('slideBack',h.pos);o.pulse(.6,30);eject(m.root.localToWorld(m.eject.clone()),V(h.sd,0,0).applyQuaternion(h.g.quaternion),true);}}
  else{f.far=Math.max(f.far,z);pull=1-clamp((f.far-z)/m.travel);if(pull<.4){w.back=false;cycled(h,m);}}}
 if(o.held?.kind==='rack'&&o.held.gun===h){const k=clamp((axis(m,o.pos)-o.held.base)/m.travel);pull=k;if(k>.75&&!o.held.back){o.held.back=true;sfx('slideBack',h.pos);o.pulse(.6,30);}if(o.held.back&&k<.4){o.held=null;cycled(h,m);}}
 if(w.needsPump&&pull<=.05){w.wait=(w.wait||0)+dt;const after=m.id==='shotgun'?(sup?.95:.55):.16;if((easy||m.id==='shotgun'&&!sup)&&w.wait>after&&!w.back){w.auto=(w.auto||0)+dt*(m.id==='shotgun'?3.6:12);if(m.id==='shotgun'&&w.auto>.5&&!w.ej){w.ej=true;sfx('rack',h.pos);eject(m.root.localToWorld(m.eject.clone()),V(h.sd,0,0).applyQuaternion(h.g.quaternion),true);}if(w.auto>=1){w.auto=0;w.ej=false;w.needsPump=false;if(m.id!=='shotgun')cycled(h,m);}}}else{w.wait=0;if(!w.needsPump)w.auto=0;}
 // a double barrel breaks open when spent; load two, then flick it shut (or let it close)
 if(s.brk){if(w.mag<=0&&!w.open&&w.cool<=0)breakOpen(h,m,true);else if(w.open){w.openT+=dt;if(w.mag>0&&w.openT>.12&&(w.mag>=s.mag||h.vel.y>1.3||w.openT>(easy?1.1:6)))breakOpen(h,m,false);}}
 animGun(m,w,dt,pull);
 if(h.b.a&&!h.p.a){if(easy&&(w.magIn===false||R.SHELLS.has(m.id)&&w.mag<s.mag))h.feed={m,t:.4};else dropMag(h,m);}
 if(h.feed){const f=h.feed;if(f.m!==m||o.held?.kind==='mag'||w.mag>=s.mag)h.feed=null;else if(m.hinge&&!w.open)breakOpen(h,m,true);else if((f.t-=dt)<=0){if(R.SHELLS.has(m.id)){f.t=.32;w.openT=0;R.load(w,1);sfx('shell',h.pos);h.pulse(.4,25);if(w.mag>=s.mag)h.feed=null;}else{w.magIn=true;R.load(w,Infinity);w.needsPump=!m.cyl;sfx('magIn',h.pos);h.pulse(.7,45);h.feed=null;}hooks.changed();}}
 // trigger
 const aimed=shelf.b.over(h)||hint.open&&hint.over(h);if(aimed||h.ui){h.ui=h.b.trig>.3;h.trOld=true;if(aimed||h.ui)return;}
 const tr=h.b.trig>.55,edge=tr&&!h.trOld;h.trOld=h.b.trig>.35&&(tr||h.trOld);
 if((s.auto?tr:edge)&&w.cool<=0){
  if(w.mag>0&&!w.needsPump&&!w.open&&w.magIn!==false){w.fired=true;const q=h.g.quaternion.clone().multiply(Q().setFromEuler(e0.set(ang,0,0))),d=V(0,0,-1).applyQuaternion(q),mz=m.root.localToWorld(m.muzzle.clone()),og=mz.clone().addScaledVector(d,-Math.abs(m.muzzle.z)*.9);
   const r=V(h.sd,0,0).applyQuaternion(q);fire(w,og,d,{aim:sup?.55:1,muzzleAt:mz,right:r,ejectAt:m.root.localToWorld(m.eject.clone())});w.spin=(w.spin||0)+1;G.cur=m.slot;m.cycle=1;const k=s.kick*(sup?.5:1);m.kv+=1.0*k;m.rv+=2.6*k;h.pulse(.35+k*.3,30+k*18);if(sup)o.pulse(.25+k*.2,28);hooks.changed();
  }else if(edge){sfx('dry',h.pos);h.pulse(.2,15);}}
}
function magTick(h,dt){const k=h.held,g=h.other.held;if(g?.kind!=='gun'||g.m.id!==k.id)return;const m=g.m,w=m.w,well=m.root.localToWorld(m.well.clone()),d=well.distanceTo(h.pos),near=.145;
 if(d<near){
  if(R.SHELLS.has(k.id)){if(m.hinge&&!w.open){if(w.mag<wstats(w).mag)breakOpen(h.other,m,true);return;}k.t-=dt;if(k.t<=0){w.openT=0;const empty=w.mag===0;if(k.n>0&&R.load(w,1)){k.n--;k.t=.17;sfx('shell',well);h.pulse(.45,25);h.other.pulse(.2,20);hooks.changed();}else{k.obj.parent.remove(k.obj);h.held=null;}if(k.n<=0&&h.held){k.obj.parent.remove(k.obj);h.held=null;}}return;}
  if(w.magIn&&w.mag>=wstats(w).mag)return;if(w.magIn)dropMag(h.other,m);w.magIn=true;R.load(w,Infinity);w.needsPump=!m.cyl;k.obj.parent.remove(k.obj);h.held=null;sfx('magIn',well);h.pulse(.8,45);h.other.pulse(.5,40);hooks.changed();}
}

// ---------- melee, shoving and blocking ----------
const PTS={bat:[.3,.5,.66],axe:[.5,.62],sledge:[.52,.66]};
function contactPoints(h){const k=h.held,o=[];if(k?.kind==='melee'){const d=V(0,0,-1).applyQuaternion(h.meleeQ);for(const t of PTS[G.melee])o.push(h.pos.clone().addScaledVector(d,t));}else if(k?.kind==='gun'){o.push(k.m.root.localToWorld(k.m.muzzle.clone()),h.pos.clone());}else o.push(h.pos.clone());return o;}
function meleeTick(h,dt){
 const k=h.held;if(k?.kind==='fore'||k?.kind==='rack')return void(h.pts=[]);const pts=contactPoints(h),club=k?.kind==='melee',rad=club?(G.melee==='bat'?.065:.1):k?.kind==='gun'?.05:.07;
 let top=0;pts.forEach((p,i)=>{const old=h.pts[i];if(!old)return;const v=p.clone().sub(old).divideScalar(dt).sub(h.carry),sp=v.length();top=Math.max(top,sp);h.ptv??=[];const sv=(h.ptv[i]??=V()).lerp(v,.6),speed=sv.length();
  for(const z of zombies){if(Math.abs(z.x-p.x)>1.3||Math.abs(z.z-p.z)>1.3)continue;
   if(z.dead){if(speed>1.5&&z.t<7)shoveCorpse(z,p,sv.clone().normalize(),Math.min(5,speed*.6),.3);continue;}
   let t=null;for(const f of [1,.66,.33]){t=touch(tmp.copy(old).lerp(p,f).clone(),rad,z);if(t)break;}if(!t)continue;
   const into=V(z.x-G.head.x,0,z.z-G.head.z).normalize(),dir=sv.clone().normalize(),base=club?R.meleeDmg(G.melee):R.meleeDmg(null,k?.kind==='gun'?46:k?.kind==='body'?60:R.SHOVE),dmg=R.swingDamage(base,speed);
   if(dmg>0&&dir.dot(into)>-.75&&(z.hitAt[h.side]||0)<G.time){z.hitAt[h.side]=G.time+.34;const sharp=club&&G.melee==='axe',f=clamp(speed*(club?.85*(R.MELEE[G.melee].knock||1):.55),1.2,11);damage(z,dmg*(t.zone==='head'?1.7:1),t.at,dir.add(V(0,.1,0)).normalize(),f,t.zone,{melee:true,stun:club?.45:.6,sever:sharp});sfx(club||k?'whack':'hit',t.at,clamp(speed/5,.5,1.2));h.pulse(clamp(.4+speed*.1),55+speed*8);h.swung=.2;}
   else{// slow contact holds them off
    const push=clamp(-t.d/.1+.4,.2,1.4)*(z.heavy?.5:1);z.kx+=into.x*push*dt*16;z.kz+=into.z*push*dt*16;for(const j of [0,1,2])z.ov[j].addScaledVector(into,push*dt*12);if(!h.touchT||h.touchT<G.time){h.touchT=G.time+.12;h.pulse(.18,20);}}
  }});
 if(top>4.5&&!(h.whoosh>G.time)&&club){h.whoosh=G.time+.35;sfx('swing',h.pos);}h.pts=pts;
}
function block(z,from){const seg=V().copy(G.head).setY(G.head.y-.15).sub(from),L=seg.lengthSq();for(const s in hands){const h=hands[s];if(!h.seen)continue;const solid=h.held?.kind==='melee'||h.held?.kind==='gun',pts=contactPoints(h);if(solid&&h.held.kind==='melee')pts.push(h.pos.clone());for(const p of pts){const u=clamp(tmp.copy(p).sub(from).dot(seg)/L);if(tmp2.copy(from).addScaledVector(seg,u).distanceTo(p)<(solid?.24:.13)&&tmp.copy(p).sub(G.head).setY(0).length()>.16){h.pulse(1,110);spray(p,V(0,1,0),4,0xffd68a,1.5,.012);return true;}}}return false;}

// ---------- your body ----------
const mine=(carry)=>({eye:G.head.clone(),q:headQ,yaw:bodyYaw,tall,vx:carry.x,vz:carry.z,gunSide:settings.hand==='right'?1:-1,hands:Object.fromEntries(Object.entries(hands).map(([s,h])=>[s,h.seen?{p:h.g.position,q:h.g.quaternion}:null]))});
let pose=null;function wear(dt,carry){if(tallDue){tallDue=false;tall=clamp(G.head.y,1.1,2);}tall=Math.max(tall,Math.min(2,G.head.y));pose=mine(carry);self.pose(pose,dt);
 // a hand the headset has lost sight of hangs at your side
 for(const s in hands){const h=hands[s];if(!h.seen){h.g.visible=true;h.g.position.copy(self.rest[s].p);h.g.quaternion.copy(self.rest[s].q);h.model.curl(.4,.5,dt*9);}}
 const s=pose.gunSide;slots.nade.forEach((g,i)=>{g.visible=G.nades>i;g.position.copy(self.at((-.06-(i%2)*.07)*s,.37-(i>>1)*.1,.15));g.quaternion.copy(self.gear.root.quaternion);g.rotateZ(.2*s);});
 const gq=self.gear.root.quaternion;slots.bag.position.copy(self.at(-.255*s,-.1,-.05));slots.bag.quaternion.copy(gq);slots.bag.rotateY(Math.PI/2*-s+Math.PI);slots.buckle.position.copy(self.at(.105*s,.3,.15));slots.buckle.quaternion.copy(gq);slots.buckle.rotateY(Math.PI);slots.buckle.rotateZ(.62*s);slots.bag.visible=!roll.open;}
/** An old frame that shows you as others will see you. */
function openMirror(f){const c=G.head.clone().setY(0).addScaledVector(f,clamp((wallHit(G.head,f,4).t-.35)/2,.55,.95)),g=new THREE.Group(),mat=lit('uni');g.position.copy(c);g.rotation.y=Math.atan2(-f.x,-f.z);scene.add(g);const frame=new Panels();for(const [x,y,w,h,r] of [[-.46,1,.07,2.02,.008],[.46,1,.075,2,-.01],[0,1.98,1.06,.085,.012],[0,.05,1.02,.08,-.006]]){const v=h>w,d=v?[r*h/2,h/2]:[w/2,r*w/2];frame.bar(V(x-d[0],y-d[1],0),V(x+d[0],y+d[1],0),v?w/2:h/2,.022,v?0x6b5138:0x7a5f42,.3);}for(const sx of [-.46,.46])for(const sy of [.05,1.98])frame.box(sx,sy,.03,.012,.012,.006,0x9a9284,.5);const wood=new THREE.Mesh(frame.build(),mat);wood.geometry.deleteAttribute('cloth');g.add(wood);
 const body=new Person(scene,mat);mirror={g,c,f:f.clone(),n:f.clone().negate(),body};body.setLook(myLook(),settings.hand==='right');}
function closeMirror(){if(!mirror)return;mirror.body.dispose();scene.remove(mirror.g);mirror=null;}
function mirrorTick(dt){const m=mirror,b=m.body;if(!pose)return;b.pose(mirrored(pose,m.c,m.n),dt);b.light(b.hip.x,b.hip.z,.12);for(const s of ['left','right']){const h=hands[s==='left'?'right':'left'];b.hands[s].curl(clamp(h.b.trig*.9+.05),clamp(h.b.grip??0),dt*18);}}

// ---------- each frame ----------
const P0=V(),Q0=Q();
function readPose(space,ref,frame,pos,q){const p=space&&frame.getPose(space,ref);if(!p)return false;const a=p.transform.position,b=p.transform.orientation;pos.set(a.x,a.y,a.z);q.set(b.x,b.y,b.z,b.w);return true;}
/** The three-line button. Headsets that share it put it after the standard buttons; the first real press retires B and Y. */
function menuWatch(h,src,b){const known=/oculus|meta|pico|generic|touch/i.test((src.profiles||[]).join());let on=false;for(let i=known?7:6;i<b.length;i++)if(b[i]?.pressed)on=true;if(on)menuSeen=true;h.menuDown=on;}
export function updateVR(dt,frame){
 if(later&&--later.n<=0){const f=later.fn;later=null;f();}
 const ref=renderer.xr.getReferenceSpace(),vp=ref&&frame?.getViewerPose(ref);if(!vp)return;const hp=vp.transform.position,ho=vp.transform.orientation;P0.set(hp.x,hp.y,hp.z);Q0.set(ho.x,ho.y,ho.z,ho.w);
 if(seatT>0&&(seatT-=dt)<=0&&P0.y<1.28)seat=1.6-P0.y;
 if(needReset){needReset=false;const f=V(0,0,-1).applyQuaternion(Q0),yaw=Math.atan2(-f.x,-f.z);rig.rotation.y=-yaw;rig.position.set(0,seat,0);tmp.copy(P0).applyAxisAngle(UP,rig.rotation.y);rig.position.x=G.player.x-tmp.x;rig.position.z=G.player.z-tmp.z;bodyYaw=0;}
 rig.position.y=seat;const ry=()=>{rig.updateMatrixWorld(true);G.head.copy(P0).applyMatrix4(rig.matrixWorld);headQ.copy(rig.quaternion).multiply(Q0);headF.set(0,0,-1).applyQuaternion(headQ);};ry();
 // inputs
 const ses=renderer.xr.getSession();for(const s in hands)hands[s].seen=false;
 for(const src of ses?.inputSources||[]){const h=hands[src.handedness];if(!h||!src.gamepad)continue;h.src=src;h.p={...h.b};const b=src.gamepad.buttons;menuWatch(h,src,b);const a=src.gamepad.axes,v=i=>b[i]?.value??(b[i]?.pressed?1:0);h.b={trig:v(0),grip:Math.max(v(1),0),stick:!!b[3]?.pressed,a:!!b[4]?.pressed,b:!!b[5]?.pressed,menu:h.menuDown,x:a[2]??a[0]??0,y:a[3]??a[1]??0};h.rayOk=readPose(src.targetRaySpace,ref,frame,h.rp??=V(),h.rq??=Q());h.seen=readPose(src.gripSpace||src.targetRaySpace,ref,frame,h.lp??=V(),h.lq??=Q());}
 const L=hands[settings.move].b,Rr=hands[settings.move].other.b,play=!G.paused&&!G.over&&!G.down;
 if(G.down&&!G.paused&&!G.over)for(const s in hands){const h=hands[s];if(h.seen&&(h.b.menu&&!h.p.menu||!menuSeen&&h.b.b&&!h.p.b)){openMenu();break;}}
 // moving and turning
 const carry=V();let moving=0;
 if(play){const x=Math.abs(L.x||0)>.14?L.x:0,y=Math.abs(L.y||0)>.14?L.y:0,len=Math.min(1,Math.hypot(x,y));if(len){if(L.stick)moveK=1;const yaw=Math.atan2(-headF.x,-headF.z),sp=(moveK?4.1:2.7)*len,c=Math.cos(yaw),s=Math.sin(yaw),n=Math.hypot(x,y);carry.set((x*c+y*s)/n*sp,0,(-x*s+y*c)/n*sp);moving=sp;}else moveK=0;
  const p={x:G.head.x,z:G.head.z};if(moving){p.x+=carry.x*dt;p.z+=carry.z*dt;pushOut(p,.24);}else pushOut(p,.14,1.7,1.25);carry.set((p.x-G.head.x)/dt,0,(p.z-G.head.z)/dt);rig.position.x+=p.x-G.head.x;rig.position.z+=p.z-G.head.z;
  stepT-=dt*moving;if(moving&&stepT<0){stepT=1.55;sfx('step',V(G.head.x,0,G.head.z),moving>3.4);}
  const tx=Rr.x||0;let turn=0;if(settings.turn==='snap'){if(Math.abs(tx)>.7&&snapReady){turn=-Math.sign(tx)*Math.PI/6;snapReady=false;}else if(Math.abs(tx)<.4)snapReady=true;}else if(Math.abs(tx)>.2)turn=-tx*2.3*dt;
  if(turn){tmp.copy(G.head).sub(rig.position).setY(0);tmp2.copy(tmp).applyAxisAngle(UP,turn);rig.position.add(tmp).sub(tmp2);rig.position.y=seat;rig.rotation.y+=turn;for(const s in hands){hands[s].pts=[];}bodyYaw+=turn;}ry();}
 G.player.x=G.head.x;G.player.z=G.head.z;
 // body direction follows the head, and keeps working when you look at your feet
 const up=tmp.set(0,1,0).applyQuaternion(headQ),k=headF.y<0?1:-1,fx_=headF.x+up.x*k*Math.abs(headF.y),fz=headF.z+up.z*k*Math.abs(headF.y),want=Math.atan2(-fx_,-fz);let dy=(want-bodyYaw)%(Math.PI*2);if(dy>Math.PI)dy-=Math.PI*2;if(dy<-Math.PI)dy+=Math.PI*2;bodyYaw+=dy*Math.min(1,dt*(Math.abs(dy)>.7?9:3));
 fwdV.set(-Math.sin(bodyYaw),0,-Math.cos(bodyYaw));rightV.set(Math.cos(bodyYaw),0,-Math.sin(bodyYaw));
 sampleLight(G.head.x,G.head.z,heldMat.userData.bake.value).multiplyScalar(1.1).addScalar(.07);
 syncModels();
 // place the hands
 for(const s in hands){const h=hands[s];h.g.visible=h.seen&&true;if(!h.seen)continue;const lp=h.lp;h.hist.push({p:lp.clone(),t:dt});if(h.hist.length>5)h.hist.shift();const a=h.hist[0],T=h.hist.slice(1).reduce((n,e)=>n+e.t,0);if(T)h.vel.copy(lp).sub(a.p).divideScalar(T).applyQuaternion(rig.quaternion);
  h.carry=carry;h.pos.copy(lp).applyMatrix4(rig.matrixWorld);h.gq.copy(rig.quaternion).multiply(h.lq);h.aim.copy(rig.quaternion).multiply(h.rayOk?h.rq:h.lq);h.g.position.copy(h.pos);h.g.quaternion.copy(h.aim);h.meleeQ=h.gq;if(h.held?.kind==='melee')h.meleeQ=h.gq;h.g.updateMatrixWorld(true);}
 // grip buttons
 if(play)for(const s in hands){const h=hands[s];if(!h.seen)continue;const on=h.b.grip>.5,was=h.gOn;h.gOn=h.b.grip>(was?.3:.5);const press=h.gOn&&!was,rel=!h.gOn&&was;
  if(settings.grip==='toggle'&&['gun','melee'].includes(h.held?.kind)){if(press)let_go(h);}
  else if(press&&!h.held){const p=shelf.b.over(h)||G.waiting&&hint.over(h);if(p&&!reach(h))shelf.b.over(h)?shelf.b.press(p,h):hint.press(p,h);else grab(h);}else if(rel&&h.held&&!(settings.grip==='toggle'&&['gun','melee'].includes(h.held.kind)))let_go(h);
  if(!h.held&&!h.gOn){const r=reach(h),key=r?r.k+(r.it?.type||'')+(r.m?.id||''):'';if(key&&key!==h.near)h.pulse(.14,14);h.near=key;}
  if(h.b.b&&!h.p.b){const g=h.held?.kind==='gun'&&h.held.m;if(g&&g.w.needsPump&&g.id!=='shotgun')cycled(h,g);else if(!menuSeen)openMenu();}
  if(h.b.menu&&!h.p.menu)openMenu();}
 if(play&&Rr.stick&&!hands[settings.move].other.p.stick)toggleRoll(hands[settings.move].other);
 else if(ui.page==='pause')for(const s in hands){const h=hands[s];if(h.seen&&h.b.menu&&!h.p.menu){closeMenu();break;}}
 // what is being held
 if(play){for(const s in hands){const h=hands[s];if(!h.seen||!h.held)continue;const c=h.held;
   if(c.kind==='gun')gunTick(h,dt);
   else if(c.kind==='melee'){tq.copy(h.aim).invert().multiply(h.gq);meleeObj.quaternion.copy(tq);}
   else if(c.kind==='body'){c.b.p.copy(h.pos);c.b.obj.position.copy(h.pos).add(tmp.set(0,0,-.05).applyQuaternion(h.aim));c.b.obj.quaternion.copy(h.aim);c.b.q.copy(h.aim);if(c.b.mat)c.b.mat.userData.bake.value.copy(heldMat.userData.bake.value);if(c.b.soup&&mouth(h)){eat(c.b.heal);removeBody(c.b);h.held=null;h.pulse(.6,200);}}
   else if(c.kind==='help'){if(!mateDown(c.seat)||h.pos.distanceTo(c.pos)>1)h.held=null;else{const was=Math.floor(c.t*5);c.t+=dt;if(Math.floor(c.t*5)!==was)h.pulse(.25+c.t*.2,40);msg='Helping '+mates.get(c.seat).name;msgT=.3;if(c.t>R.HELP.time){h.held=null;helpUp(c.seat);h.pulse(1,200);}}}
   else if(c.kind==='can'){if(mouth(h)){c.obj.parent.remove(c.obj);h.held=null;eat(c.heal);h.pulse(.6,200);}}}
  for(const s in hands)if(hands[s].held?.kind==='mag')magTick(hands[s],dt);
  for(const s in hands)if(hands[s].seen){meleeTick(hands[s],dt);const h=hands[s];const v=h.vel.length();if(v>.5&&brushSign(h.pos,v))h.pulse(.5,40);if(v>.9&&bellNear(h.pos)&&!(h.rang>G.time)){h.rang=G.time+1;if(use(bellNear(h.pos)))h.pulse(1,80);else sfx('bell',h.pos);}}}
 // finger poses, and the support hand snaps to the gun
 for(const s in hands){const h=hands[s];if(!h.seen)continue;const c=h.held;h.model.root.position.set(0,0,0);h.model.root.quaternion.identity();let idx=clamp(h.b.trig*.9+.05),rest=h.b.grip;
  if(c?.kind==='gun'){idx=.28+h.b.trig*.35;rest=.86;}else if(c?.kind==='melee'){idx=rest=.9;}else if(c){idx=rest=.62;}if(ui.open){idx=.02;rest=.92;}// point at the board
 
  if(c?.kind==='fore'||c?.kind==='rack'){const m=c.gun.held?.m;if(m){const pt=c.kind==='fore'?m.fore.clone():m.rack.clone();if(m.id==='shotgun'||c.kind==='rack')pt.z+=m.slideAt*m.travel;m.root.localToWorld(pt);h.g.position.copy(pt);h.g.quaternion.copy(c.gun.g.quaternion).multiply(tq.setFromEuler(e0.set(0,0,-h.sd*(c.kind==='rack'?-1.1:1.25))));}}
  h.model.curl(idx,rest,dt*18);}
 wear(dt,carry,play);
 // where the idle gear sits
 const sp=slotSpots(),gs=gunSlots();for(const [key,m] of Object.entries(gs))if(m&&!inHand(m)){m.root.visible=true;m.root.position.copy(sp[key]);m.root.rotation.set(key==='hip'?-1.5:1.35,bodyYaw,0,'YXZ');if(key==='back')m.root.position.addScaledVector(fwdV,-.12);m.root.scale.setScalar(1);animGun(m,m.w,dt);}
 if(meleeObj&&!meleeHand()){meleeObj.position.copy(sp.club).addScaledVector(fwdV,-.13);meleeObj.rotation.set(-1.3,bodyYaw,.15,'YXZ');}
 if(play)rollTick(dt);else if(roll.open)closeRoll(true);
 updateWatch(dt);ui.update(dt);if(mirror)mirrorTick(dt);if(G.over&&!later&&!ui.open&&vig.material.uniforms.fade.value>.55)ui.show('over');
 // edges of sight
 const u=vig.material.uniforms,low=clamp(1-G.hp/G.maxHp);hurtA=Math.max(0,hurtA-dt*1.6);u.red.value+=(Math.max(low*low*.95,hurtA)-u.red.value)*Math.min(1,dt*9);u.dark.value+=((settings.vignette&&moving>1?.9:0)-u.dark.value)*Math.min(1,dt*7);const ft=G.over?.72:G.down?.38:0;u.fade.value+=(ft-u.fade.value)*Math.min(1,dt*(G.over?1.2:2.5));if(u.fade.value<.004)u.fade.value=0;
 heart(play?clamp((low-.45)*1.9):0,dt);listen(G.head,headF,tmp.set(0,1,0).applyQuaternion(headQ));
 const dark=u.fade.value>.3;if(lobbyDue&&u.fade.value<=.3){lobbyDue=false;ui.show(P_page);P_page='main';}
 if(hintDue&&G.waiting&&play&&!dark){hintDue=false;if(G.lesson)tell();else float(hint,{rows:[pistolRow,{t:'Or reach to your hip and squeeze the grip'},{t:'The hand you use is your gun hand'}],width:.62},.85,0);}
 if(hint.open&&G.lesson&&play&&strayed(hint,2.3))tell();
 hint.root.visible=hint.open&&!ui.open;hint.step(dt,[main(),off()],!G.waiting);if(tipLeft>0&&(tipLeft-=dt)<=0&&!G.lesson&&!G.down)hint.close(true);shelfTick(dt);
}
/** Hangs a board in front of you, turned a little to one side if it should not block the view. */
function float(b,o,d,side){const f=V(headF.x,0,headF.z).normalize().applyAxisAngle(UP,side);const at=G.head.clone().add(V(0,-.1,0)),room=clamp(wallHit(at,f,d+.2).t-.1,.35,d);b.show({...o,at:at.clone().addScaledVector(f,room),face:at,scale:clamp(room/.85,.5,1.1)});}
function strayed(b,far){const dx=b.root.position.x-G.head.x,dz=b.root.position.z-G.head.z,d=Math.hypot(dx,dz);return b.t>1.2&&(d>far||(dx*headF.x+dz*headF.z)/(d||1)<-.25);}
const bellNear=p=>{const b=items.find(i=>i.type==='bell');return b&&b.pos.distanceTo(p)<.15?b:null;};
const wrap=(t,n=34)=>{const o=[''];for(const w of t.split(' ')){if((o.at(-1)+' '+w).length>n)o.push('');o[o.length-1]+=(o.at(-1)?' ':'')+w;}return o;};
const mouth=h=>h.pos.distanceTo(tmp.copy(G.head).addScaledVector(headF,.07).add(V(0,-.09,0)))<.19;

// ---------- wrist gauge ----------
function updateWatch(dt){const h=off();if(watch.g.parent!==h.g)h.g.add(watch.g);watch.g.visible=h.seen&&h.held?.kind!=='fore';const s=h.sd;watch.g.position.set(s*.084,-.012,.125);// back of the wrist; text runs from elbow to fingers
 watch.g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,0,s),V(0,-1,0),V(s,0,0)));watch.step(dt);
 msgT=Math.max(0,msgT-dt);const held=Object.values(hands).map(q=>q.held?.kind==='gun'&&q.held.m.w).find(Boolean)||weapon(),hp=clamp(G.hp/G.maxHp),text=msgT>0?msg:'',line=G.lesson?'':G.phase==='break'&&!G.waiting&&G.rest>0?'NEXT '+R.clock(G.rest):status().toUpperCase(),key=[G.points,G.round,held?.mag,held?.id,Math.round(hp*24),text,line,G.phase].join();if(key===watchKey)return;watchKey=key;
 const S={points:G.points,mag:held?.mag,msg:text,round:G.round},ammo=held?held.mag+' / '+wstats(held).mag:'–',timer=line;
 watch.set(S,hp,x=>{plate(x,-20,-20,296,296,{seed:text?14:21,rivets:false,dark:.66});
  if(text){const ls=[''];x.font='38px "Saira Stencil One"';for(const w of text.split(' ')){if(x.measureText(ls.at(-1)+' '+w).width>206)ls.push('');ls[ls.length-1]+=(ls.at(-1)?' ':'')+w;}ls.slice(0,5).forEach((l,i)=>paint(x,l,128,128+(i-(Math.min(5,ls.length)-1)/2)*42,38,PAINT.old,{max:214}));return;}
  paint(x,String(S.points),128,62,60,PAINT.old,{max:176});paint(x,ammo,128,130,66,PAINT.bone,{max:232});if(timer)paint(x,timer,128,194,34,PAINT.rust,{max:180});else if(S.round>10)paint(x,'WAVE '+S.round,128,194,34,PAINT.dim,{max:170});else tally(x,S.round,128-(Math.ceil(S.round/5)*41-10)/2+(S.round<5?(5-S.round)*3.5:0),177,36,PAINT.bone);});}

// ---------- menu board, only when paused or finished ----------
function makePanel(){
 const B=new Board(scene),flip=(k,a,b)=>()=>{settings[k]=settings[k]===a?b:a;save();};
 // what you were holding waits out of sight while your hands work the board
 const stash=v=>{for(const m of models)if(m&&inHand(m))m.root.visible=v;if(meleeHand())meleeObj.visible=v;showZombies(v||net.on);};
 const P={get open(){return B.open;},board:B,
  show(k){const f=V(headF.x,0,headF.z).normalize();if(k!=='look')closeMirror();else if(!mirror)openMirror(f);if(k==='look')f.copy(mirror.f).applyAxisAngle(UP,-.62);
   // nose to a wall: step back first, so the board has room to hang
   const near=.72-wallHit(G.head,f,2).t;if(near>0){const q={x:G.head.x-f.x*near,z:G.head.z-f.z*near};pushOut(q,.24);const mx=q.x-G.head.x,mz=q.z-G.head.z;rig.position.x+=mx;rig.position.z+=mz;G.head.x+=mx;G.head.z+=mz;rig.updateMatrixWorld(true);for(const s in hands){hands[s].pos.x+=mx;hands[s].pos.z+=mz;}}
   const eye=G.head.clone().add(V(0,-.06,0)),d=clamp(wallHit(eye,f,2).t-.07,.3,.6);
   P.page=k;const on=q=>()=>settings[q]?'On':'Off',rep=k==='over'?report():null,home={t:net.on?(net.host?'Close the room':'Leave the room'):'Main menu',fn(){G.lesson?.stop();quitRoom(true);P.close();blink(()=>{play_();lobby();});}},mine=!net.guest,back={t:'Back',fn(){P.show(P.from);}},again={t:k==='over'?'Play again':'Start over',big:k==='over',fn(){G.lesson?blink(lesson_):blink(play_);P.close();}};
   const set={t:'Settings',big:k==='main',fn(){P.from=k;P.show('settings');}},rows={
    main:()=>[{t:'Play',big:true,fn(){C.making=false;P.show('places');}},{t:'Co-op',big:true,fn:openCoop},{t:'Tutorial',big:true,sub:Object.values(G.best).some(b=>b.wave>0)?'':'New here? Start with this.',fn(){blink(lesson_);P.close();}},{t:'Your look',big:true,fn(){P.show('look');}},set,
    {t:'Leave VR',fn(){quit();}}],
    places:()=>[...Object.entries(MAPS).map(([id,m])=>({t:m.name,sub:m.text+(G.best[id]?.wave?'  ·  Best: wave '+G.best[id].wave:''),fn(){settings.map=id;save();if(C.making)return during('Opening your room',create);blink(play_);P.close();}})),{t:'Difficulty',v:()=>diff().name,fn(){const a=Object.keys(R.DIFFICULTY);settings.difficulty=a[(a.indexOf(settings.difficulty)+1)%3];save();}},{t:'Back',fn(){P.show(G.over?'over':C.making?'coop':'main');}}],
    coop:()=>[{t:'Create room',big:true,fn(){named(()=>{C.making=true;P.show('places');});}},{t:'Discover rooms',big:true,fn(){named(find);}},...(C.account?[]:[{t:'Nickname',v:()=>settings.nick||'None yet',fn(){C.next=null;P.show('nick');}}]),{t:'Back',fn(){P.show('main');}}],
    rooms:()=>[...C.rooms.slice(0,5).map(q=>({t:q.title+' with '+q.host,sub:(q.wave?'Wave '+q.wave:'Just starting')+'  ·  '+q.players+' of '+C.size+' players  ·  '+q.level,fn(){during('Joining '+q.host,()=>join(q.code));}})),{t:'Look again',big:!C.rooms.length,fn:find},{t:'Create room',fn(){C.making=true;P.show('places');}},{t:'Back',fn(){P.show('coop');}}],
    oops:()=>[{t:'Back',big:true,fn(){P.show(C.back||'main');}}],wait:()=>[],
    nick:()=>[...['1234567890','QWERTYUIOP','ASDFGHJKL','ZXCVBNM'].map(l=>({keys:[...l].map(c=>({t:c,fn(){type(c);}}))})),{keys:[{t:'Space',fn(){type(' ');}},{t:'Erase',fn(){type('');}},{t:'Pick one for me',w:1.7,fn(){C.text=inventName();type(null);}}]},{t:'Done',big:true,fn:named_},{t:'Back',fn(){P.show('coop');}}],
    look:()=>[...Object.entries(LOOK).map(([k,o])=>({t:o.name,v:()=>o.list[myLook()[k]],fn(){setLook(stepLook(myLook(),k));}})),{t:'Surprise me',fn(){setLook(randomLook());for(const q of B.rows)if(q.row.v){q.row.val=q.row.v();q.flip=1;q.turned=false;}}},{t:'Back',fn(){P.show('main');}}],
    over:()=>mine?[again,{t:'Pick another place',fn(){C.making=false;P.show('places');}},home]:[home],
    pause:()=>[{t:'Keep playing',big:true,fn(){closeMenu();}},set,...(mine?[again]:[]),home,{t:'Leave VR',fn(){quit();}}],
    settings:()=>[{t:'Music',v:on('music'),fn:flip('music',true,false)},{t:'Volume',v:()=>Math.round(settings.volume*100)+'%',fn(){settings.volume=settings.volume>=1?.2:Math.round(settings.volume*5+1)/5;setVolume(settings.volume);save();}},{t:'Turning',v:()=>settings.turn==='snap'?'Snap':'Smooth',fn:flip('turn','snap','smooth')},{t:'Gun hand',v:()=>settings.hand==='right'?'Right':'Left',fn(){for(const s in hands)let_go(hands[s],true);setHand(settings.hand==='right'?'left':'right');}},{t:'Walking stick',v:()=>settings.move==='left'?'Left':'Right',fn:flip('move','left','right')},
    {t:'Reloading',v:()=>settings.reload==='easy'?'Easy':'By hand',fn:flip('reload','easy','full')},{t:'Grip button',v:()=>settings.grip==='hold'?'Hold':'Press once',fn:flip('grip','hold','toggle')},{t:'Gun angle',v:()=>(settings.gunAngle>0?'+':'')+settings.gunAngle+'°',fn(){settings.gunAngle=settings.gunAngle>=30?-30:settings.gunAngle+10;save();}},{t:'Comfort edges',v:on('vignette'),fn:flip('vignette',true,false)},back]}[k]();
   stash(false);B.show({title:{over:'OVERRUN',settings:'SETTINGS',main:'BOARDED UP',places:'PICK A PLACE',look:'YOUR LOOK',pause:net.on?'MENU':'PAUSED',coop:'CO-OP',rooms:'OPEN ROOMS',oops:'HOLD ON',wait:'ONE MOMENT',nick:'YOUR NICKNAME'}[k],color:k==='over'||k==='main'?PAINT.rust:PAINT.old,note:k==='over'?[rep.lead,rep.line,mine?rep.best:'Waiting for '+hostName()+' to start again']:k==='coop'?['Hold out with up to three others',C.account?'You are '+C.name:'No account needed']:k==='rooms'&&!C.rooms.length?['Nobody has a room open right now','Create one and others can find it']:k==='oops'||k==='wait'?wrap(C.note):k==='nick'?[shownName()]:k==='places'&&C.making?['Your room is public. Anyone can join']:k==='pause'?[G.lesson?'Tutorial':G.round?'Wave '+G.round+' at '+place().name:place().name]:null,rows,at:eye.clone().addScaledVector(f,d),face:eye,scale:d/.6});},
  close(quiet){if(!B.open)return;closeMirror();stash(true);B.close(quiet);},
  update(dt){B.step(dt,[main(),off()]);}};
 return P;}
// ---------- co-op from inside the headset ----------
const C={name:null,account:false,rooms:[],size:4,note:'',back:'main',text:'',next:null,making:false};
function fail(e,back='coop'){if(!active)return;C.note=e?.message||'Something went wrong.';C.back=back;ui.show('oops');}
/** Runs something slow behind a board that says what it is. */
function during(note,fn,then){C.note=note;ui.show('wait');fn().then(r=>{if(active)then?.(r);},e=>fail(e));}
function openCoop(){during('Ringing the arcade',who,name=>{C.name=name;C.account=!!name;ui.show('coop');});}
function named(fn){if(C.account||settings.nick)return fn();C.next=fn;C.text='';ui.show('nick');}
function find(){during('Looking for rooms',discover,r=>{C.rooms=r.rooms;C.size=r.size;ui.show('rooms');});}
const shownName=()=>(C.text||'')+(C.text.length<16?'_':'');
function type(c){if(c==='')C.text=C.text.slice(0,-1);else if(c&&C.text.length<16)C.text+=!C.text||C.text.endsWith(' ')?c:c.toLowerCase();ui.board.setNote([shownName()]);}
function named_(){const t=C.text.trim();if(!t){ui.board.setNote(['Type a name first']);return;}during('Checking your nickname',()=>nickname(t),()=>{save();const f=C.next;C.next=null;f?f():ui.show('coop');});}
const one=a=>a[Math.floor(Math.random()*a.length)];
export const inventName=()=>one(['Rusty','Quiet','Lucky','Dusty','Grim','Brave','Sleepy','Iron','Wild','Stray'])+' '+one(['Crow','Nail','Hammer','Fox','Boot','Otter','Lantern','Badger','Plank','Moth']);
/** Steps into a room, in the dark, and lays out its night. */
export function enterRoom(fill){ui.close(true);blink(()=>{play_();fill?.();});}
export function roomEnded(why){ui.close(true);C.note=why;C.back='main';blink(()=>{play_();lobby();P_page='oops';});}
function openMenu(){if(G.over)return;G.paused=true;ui.show('pause');}
function closeMenu(){ui.close();G.paused=false;for(const s in hands)hands[s].trOld=true;}
export const vrPause=()=>{if(active&&!G.paused&&!G.over&&G.mode==='play')openMenu();};
export const vrHooks={pose(){if(!pose)return null;const id=s=>{const k=hands[s].held;return k?.kind==='gun'?k.m.id:k?.kind==='melee'?G.melee:'';};return {o:pose,h:[id('left'),id('right'),settings.gunAngle]};},down(v){for(const s in hands){const h=hands[s];if(v&&h.held&&!['gun','melee'].includes(h.held.kind))let_go(h,true);h.pulse(v?1:.6,300);}if(v)float(hint,{title:'YOU ARE DOWN',note:['A teammate can help you up,','or hold on until the wave ends'],plain:true,rows:[],width:.62},1,.25);else hint.close();},packOpen:()=>roll.open,block,look:dress,facing:()=>headF,message(t){msg=t;msgT=2.6;},tip(t,s){if(G.lesson||G.down||ui.open)return;const l=wrap(s,30);float(hint,{title:t.toUpperCase(),note:l,plain:true,rows:[],width:.56},1,main().sd*.42);tipLeft=5+l.length*1.6;},
 lesson(s,i,n){if(!s)return void hint.close();float(hint,{title:s.vr[0].toUpperCase(),note:wrap(s.vr[1]),plain:true,rows:G.waiting?[pistolRow]:[],width:.62},i?1.05:.9,i?.42:0);},lessonDone(){blink(()=>{newLobby();});},hurt(n){hurtA=.95;for(const s in hands)hands[s].pulse(.9,140);},roundStart(){if(!(tipLeft>0))hint.close();for(const s in hands)hands[s].pulse(.4,300);},blast(p,r){const d=p.distanceTo(G.head);for(const s in hands)hands[s].pulse(clamp(1.2-d/12),240);}};
function newLobby(){play_();lobby();P_page='places';}
/** For tests: the menu board and the floating instruction board. */
export const uiParts=()=>({roll,buckleAt,shelf:shelf.b,menu:ui.board,hint,watch,self,get mirror(){return mirror;},get menuSeen(){return menuSeen;}});
