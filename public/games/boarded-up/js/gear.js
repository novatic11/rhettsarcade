// Things you spend scrap on: the workbench with its shutter, and the traps you build. Also what the dead leave behind.
import * as THREE from '../vendor/three.min.js';
import * as R from './rules.js';
import {lit,sampleLight,spots,sign,raySolids,group} from './level.js';
import {spray,addBody,tracer} from './fx.js';
import {buildShown,buildRack,buildCan,buildGrenade,buildAmmoBox,buildTrap,buildBell,buildScrap,buildSlats} from './guns.js';
import {zombies} from './zombies.js';
import {sfx} from './audio.js';
import {PAINT} from './scrap.js';
import {net} from './net.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),UP=V(0,1,0);
let G,api,pegs=[],shutter,ammoSign,bell,hang=0;export const pads=[],loot=[];
export const shopOpen=()=>G.phase==='break'&&!G.over;
const spot=(l,y,f)=>{const b=spots.bench,s=Math.sin(b.ry),c=Math.cos(b.ry);return V(b.x+c*l+s*f,y,b.z-s*l+c*f);};
const mats=(x,z,k=.1)=>{const m=lit('uni');sampleLight(x,z,m.userData.bake.value);m.userData.bake.value.multiplyScalar(1.15).addScalar(k);return m;};

export function setupGear(g,a){G=g;api=a;const scene=group(),items=a.items,n=V(Math.sin(spots.bench.ry),0,Math.cos(spots.bench.ry)),ry=spots.bench.ry;pegs=[];pads.length=0;loot.length=0;
 const mat=mats(...[spot(0,0,1)].flatMap(p=>[p.x,p.z]),.16);
 const tag=(l,y,f,w=.6,h=.15)=>{const s=sign([{t:'-'}],{w,h,px:320});s.position.copy(spot(l,y,f));s.rotation.y=ry;scene.add(s);return s;};
 // the workbench pegs: three things to swing, and the pistol you came with
 const hang=(type,id,pos,tg,m,k=1)=>{const d=type==='gun'?R.WEAPONS[id]:R.MELEE[id],it={type,id,pos,n,r:.3,mat:m,tag:tg,mesh:null,bench:k>1,label(){if(G.over||k>1&&!shopOpen()||G.armory[id]&&!G.armory[id].home)return null;return d.name+' · '+(G.armory[id]?'yours':d.cost+' scrap');}};pegs.push(it);items.push(it);return it;};
 [['melee','bat',-.6,2.06],['melee','sledge',.6,2.06],['melee','axe',-.6,1.52],['gun','pistol',.6,1.52]].forEach(([t,id,l,y])=>{const it=hang(t,id,spot(l,y,.13),tag(l,y-.2,.075),mat,2);it.ry=ry;});
 // the gun boards: eight of them, a long gun over a short one, and they never move
 spots.boards.forEach(([x,z,yaw],i)=>{const s=Math.sin(yaw),c=Math.cos(yaw),m=mats(x+s*.5,z+c*.5,.13),at=(y,f)=>V(x+s*f,y,z+c*f),rack=buildRack(m);rack.position.copy(at(1.5,.04));rack.rotation.y=yaw;scene.add(rack);
  R.BOARDS[i].forEach((id,k)=>{const y=k?1.24:1.79,t=sign([{t:'-'}],{w:.62,h:.12,px:384});t.position.copy(at(y-(k?.17:.245),.075));t.rotation.y=yaw;scene.add(t);const it=hang('gun',id,at(y,.11),t,m);it.ry=yaw;it.n=V(s,0,c);});});
 const put=(type,l,obj,text,label)=>{obj.position.copy(spot(l,1.02,.34));obj.rotation.y=ry;scene.add(obj);const s=tag(l,.82,.605,.44,.14);if(text)s.userData.rewrite([{t:text}]);const it={type,pos:spot(l,1.09,.36),n,r:.24,obj,mat,label};items.push(it);return [it,s];};
 [,ammoSign]=put('ammo',-.85,buildAmmoBox(mat),'AMMO',()=>{const w=api.weapon();if(!shopOpen()||!w||w.res>=api.wstats(w).res)return null;return 'Ammo for '+R.WEAPONS[w.id].name+' · '+R.WEAPONS[w.id].ammo+' scrap';});
 const nb=new THREE.Group();for(let i=0;i<4;i++){const q=buildGrenade(mat);q.position.set((i%2-.5)*.1,.045,((i>>1)-.5)*.1);nb.add(q);}put('nade',-.3,nb,'BOMB '+R.NADE_COST,()=>shopOpen()&&G.nades<R.MAX_NADES?'Grenade · '+R.NADE_COST+' scrap':null);
 const can=buildCan(0xa85a3a,mat);can.position.y=.06;const cg=new THREE.Group();cg.add(can);put('can',.25,cg,'SOUP '+R.SOUP.cost,()=>shopOpen()&&(G.hp<G.maxHp||R.packed(G.pack)<R.POCKETS)?(G.hp<G.maxHp?'Hot soup, heals '+R.SOUP.heal:'Soup for your pack')+' · '+R.SOUP.cost+' scrap':null);
 [bell]=put('bell',.85,buildBell(mat),'READY',()=>shopOpen()&&G.rest>3?(net.on&&api.crew()>1?'Ring when you are ready':'Ring for the next wave'):null);
 shutter=buildSlats(mat);shutter.position.copy(spot(0,2.5,.5));shutter.rotation.y=ry;scene.add(shutter);const top=sign([{t:'WORKBENCH',c:PAINT.old}],{w:1.5,h:.24});top.position.copy(spot(0,2.66,.52));top.rotation.y=ry;scene.add(top);
 // trap sites
 for(const p of spots.pads){const m=mats(p.x,p.z,.08),T=R.TRAPS[p.type],obj=buildTrap(p.type,m),site=sign([{t:p.type==='barrel'?'FUEL':p.type.toUpperCase()},{t:String(T.cost),c:PAINT.old}],{w:.42,h:.3,px:256});obj.root.position.set(p.x,0,p.z);obj.root.visible=false;scene.add(obj.root);
  const stake=new THREE.Group(),post=buildTrap('stake',m).root;stake.add(post);site.position.set(0,.78,.03);stake.add(site);const back=site.clone();back.rotation.y=Math.PI;back.position.z=-.03;stake.add(back);stake.position.set(p.x,0,p.z);scene.add(stake);
  const pad={...p,obj,stake,left:0,built:false,mat:m,t:0,yaw:0,kick:0};pads.push(pad);items.push({type:'pad',pad,pos:V(p.x,.8,p.z),n:UP,r:.4,label(){const max=T.uses?uses(p.type):1;if(pad.built&&(!T.uses||pad.left>max*.5))return null;return (pad.built?'Repair ':'Build ')+T.name+' · '+(pad.built?Math.ceil(T.cost/2):T.cost)+' scrap';}});}
}
const uses=t=>R.TRAPS[t].uses||1;
export function resetGear(){for(const p of pads){p.built=false;p.left=0;p.obj.root.visible=false;p.stake.visible=true;}for(const l of loot)group().remove(l.obj);loot.length=0;restock();}
/** Shows what is really hanging up, and tops up your own guns on their boards. */
export function restock(){for(const id in G.armory){const a=G.armory[id];if(a.w&&a.home)R.topUp(a.w);}drawBoards();}
export function drawBoards(){for(const p of pegs){const a=G.armory[p.id],d=p.type==='gun'?R.WEAPONS[p.id]:R.MELEE[p.id],key=a?a.home?'here':'out':'new';if(!p.mesh){const g=buildShown(p.id,p.mat),o=new THREE.Group(),bb=g.geometry.boundingBox;g.rotation.y=Math.PI/2;g.position.x=(bb.min.z+bb.max.z)/-2;g.position.y=(bb.min.y+bb.max.y)/-2;o.add(g);o.position.copy(p.pos);o.rotation.y=p.ry;p.mesh=o;group().add(o);}
  if(p.key===key)continue;p.key=key;p.mesh.visible=key!=='out';p.tag.userData.rewrite([{t:d.name.toUpperCase()+(a?'  YOURS':'  '+d.cost),c:a?PAINT.bone:PAINT.old}]);}}
/** The hook a gun or club belongs on. */
export const pegOf=id=>pegs.find(p=>p.id===id);
export function ammoTag(){const w=api.weapon();ammoSign?.userData.rewrite([{t:w?'AMMO '+R.WEAPONS[w.id].ammo:'AMMO'}]);}
export function ringBell(){hang=1;sfx('bell',bell.pos);}

// ---------- traps ----------
export const canBuild=p=>!p.built||!!R.TRAPS[p.type].uses&&p.left<=uses(p.type)*.5;
const news=p=>net.cast('pad',pads.indexOf(p),p.built?1:0,p.left);
/** Sets a trap the way the host says it is. */
export function padTo(p,on,left,quiet){if(on&&!p.built){if(quiet){p.built=true;p.obj.root.visible=true;p.stake.visible=false;}else build(p);}else if(!on&&p.built){if(quiet||p.type==='barrel'){p.built=false;p.obj.root.visible=false;p.stake.visible=true;}else wreck(p);}p.left=left;}
export function build(p,by=net.seat){const fresh=!p.built;p.by=by;p.built=true;p.left=uses(p.type);news(p);p.obj.root.visible=true;p.stake.visible=false;sfx('build',V(p.x,.6,p.z));spray(V(p.x,.5,p.z),UP,14,0xa89a7c,2,.02);return fresh;}
function wreck(p){p.built=false;news(p);p.obj.root.visible=false;p.stake.visible=true;sfx('crack',V(p.x,.5,p.z));spray(V(p.x,.3,p.z),UP,16,0x8a7a60,2.6,.03);}
export function popBarrel(p){if(!p.built)return;if(net.guest){net.ask('pop',pads.indexOf(p));return;}p.built=false;news(p);p.obj.root.visible=false;p.stake.visible=true;net.cast('blast',[p.x,.6,p.z],3.9);api.blast(V(p.x,.6,p.z),3.9,380+R.waveHealth(G.round)*1.5,0xffa040,true,{by:p.by});}
/** Did this shot touch a fuel barrel before distance max? */
export function rayBarrel(o,d,max){const a=d.x*d.x+d.z*d.z;if(a<1e-4)return null;let best=null;for(const p of pads){if(p.type!=='barrel'||!p.built)continue;const t=((p.x-o.x)*d.x+(p.z-o.z)*d.z)/a,y=o.y+d.y*t;if(t<0||t>max||y<0||y>.95)continue;if(Math.hypot(o.x+d.x*t-p.x,o.z+d.z*t-p.z)<.31&&(!best||t<best.t))best={p,t};}return best;}
const aim=V(),dir=V(),used=p=>{if(net.guest)return;p.left--;if(p.left<=0)wreck(p);else if(p.left===Math.floor(uses(p.type)*.5))news(p);};
function runTraps(dt){for(const p of pads){if(!p.built)continue;p.t-=dt;
  if(p.type==='spikes'){for(const z of zombies){if(z.dead||z.state!=='in'||Math.hypot(z.x-p.x,z.z-p.z)>.85)continue;z.stuck=.25;if((z.spiked||0)<G.time){z.spiked=G.time+.55;if(!net.guest)api.damage(z,26+R.waveHealth(G.round)*.16,z.j[11].clone(),UP.clone(),.6,Math.random()<.5?'legL':'legR',{quiet:true,by:p.by});sfx('stab',V(p.x,.1,p.z));used(p);if(!p.built)break;}}}
  if(p.type==='turret'){let best=null,bd=9.5;const o=V(p.x,1.12,p.z);for(const z of zombies){if(z.dead||z.state==='out')continue;const d=Math.hypot(z.x-p.x,z.z-p.z);if(d<bd){aim.copy(z.j[1]).lerp(z.j[3],.4);dir.copy(aim).sub(o);const L=dir.length();dir.divideScalar(L);if(raySolids(o.clone().addScaledVector(dir,.4),dir,L)<L-.5)continue;bd=d;best={z,at:aim.clone(),dir:dir.clone()};}}
   const want=best?Math.atan2(-best.dir.x,-best.dir.z):p.yaw+dt*.5;let q=(want-p.yaw)%(Math.PI*2);if(q>Math.PI)q-=Math.PI*2;if(q<-Math.PI)q+=Math.PI*2;p.yaw+=Math.max(-dt*5,Math.min(dt*5,q));p.kick*=Math.exp(-dt*18);p.obj.head.rotation.set(best?Math.asin(best.dir.y)*.9:0,p.yaw,0,'YXZ');p.obj.head.position.z=0;
   if(best&&Math.abs(q)<.25&&p.t<=0){p.t=.2;const mz=p.obj.head.localToWorld(V(0,.04,-.42));tracer(mz,best.at,0xd8c8a0);sfx('shot',mz,'nailer');if(!net.guest)api.damage(best.z,24+R.waveHealth(G.round)*.07,best.at,best.dir,.9,'body',{quiet:true,by:p.by});used(p);}}
 }}

// ---------- what they drop ----------
let lootId=1;
export function dropLoot(kind,p,n=1,from=null){if(!from&&loot.length>46&&kind==='scrap'){const l=loot.find(l=>l.kind==='scrap');if(l){l.n+=n;return;}}
 const m=mats(p.x,p.z,.14);m.userData.glow.value.setRGB(.12,.1,.05);const obj=kind==='scrap'?buildScrap(m,n):kind==='ammo'?buildAmmoBox(m,.6):kind==='food'?buildCan(0xa85a3a,m):buildGrenade(m);obj.position.set(p.x,Math.max(.4,p.y),p.z);group().add(obj);const l={id:from?from.id:lootId++,kind,n,obj,p:obj.position,v:from?from.v:V((Math.random()-.5)*2.2,2+Math.random()*1.4,(Math.random()-.5)*2.2),t:0,spin:Math.random()*6};loot.push(l);if(!from)net.cast('lt',[l.id,kind,n,obj.position.toArray().map(v=>Math.round(v*100)/100),l.v.toArray().map(v=>Math.round(v*100)/100)]);}
/** One piece is picked up. Everyone is paid for scrap; anything else goes to whoever got there. */
export function takeLoot(l,quiet,seat=net.seat){const i=loot.indexOf(l);if(i<0)return;loot.splice(i,1);group().remove(l.obj);if(quiet)return;net.cast('got',l.id,seat);if(seat===net.seat||l.kind==='scrap')api.take(l,seat===net.seat);}
function runLoot(dt){for(let i=loot.length-1;i>=0;i--){const l=loot[i];l.t+=dt;const dx=G.player.x-l.p.x,dz=G.player.z-l.p.z,d=Math.hypot(dx,dz),pull=l.t>.35&&d<1.15&&!G.down;if(l.asked&&(l.asked-=dt)<=0){l.asked=0;l.obj.visible=true;}if(l.asked)continue;
  if(pull){const s=6,y=G.head.y-.5-l.p.y,L=Math.hypot(d,y)||1;l.p.x+=dx/L*s*dt;l.p.z+=dz/L*s*dt;l.p.y+=y/L*s*dt;if(L<.45){if(net.guest){l.asked=2;l.obj.visible=false;net.ask('get',l.id);}else takeLoot(l);continue;}}
  else{l.v.y-=9*dt;l.p.addScaledVector(l.v,dt);if(l.p.y<.1){l.p.y=.1;l.v.set(l.v.x*.5,Math.abs(l.v.y)>.8?-l.v.y*.35:0,l.v.z*.5);}const t=V(l.p.x,l.p.y,l.p.z),s=Math.hypot(l.v.x,l.v.z);if(s>.1&&raySolids(t,V(l.v.x/s,0,l.v.z/s),.2)<.2){l.v.x*=-.4;l.v.z*=-.4;}}
  const air=Math.min(1,Math.abs(l.v.y)*.5);l.obj.rotation.set(l.v.y*.3*air,l.spin,0);if(l.t>150){group().remove(l.obj);loot.splice(i,1);}}}

export function updateGear(dt){if(!shutter)return;const o=shopOpen()?0:1;shutter.userData.k=(shutter.userData.k??1)+(o-(shutter.userData.k??1))*Math.min(1,dt*(o?9:5));const k=shutter.userData.k;shutter.scale.y=.06+.94*k;shutter.visible=true;hang=Math.max(0,hang-dt*.8);bell.obj.rotation.z=Math.sin(G.time*26)*hang*.22;if(!api.halted()&&!G.over){runTraps(dt);runLoot(dt);}}
