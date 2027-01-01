// The other players: a whole body each, with the hands, guns and name of whoever is in it.
import * as THREE from '../vendor/three.min.js';
import {WEAPONS,MELEE} from './rules.js';
import {lit} from './level.js';
import {Person,unpackPose,unpackLook} from './person.js';
import {buildGun,buildMelee,animGun} from './guns.js';
import {plank,paint,PAINT} from './scrap.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z),LAG=110,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
/** Poses travel as whole numbers: millimetres and thousandths. */
export const shrink=a=>Array.from(a,v=>Math.round(v*1000));
const grow=a=>Array.isArray(a)&&a.length===28?unpackPose(a.map(v=>clamp(Number(v)/1000,-400,400))):null;
const known=id=>typeof id==='string'&&(Object.hasOwn(WEAPONS,id)||Object.hasOwn(MELEE,id))?id:'';
class Tag{constructor(scene){this.c=document.createElement('canvas');this.c.width=384;this.c.height=112;this.t=new THREE.CanvasTexture(this.c);this.t.colorSpace=THREE.SRGBColorSpace;this.s=new THREE.Sprite(new THREE.SpriteMaterial({map:this.t,transparent:true,depthWrite:false,fog:false,toneMapped:false}));this.s.renderOrder=60;this.scene=scene;scene.add(this.s);}
 draw(name,hp,down){const key=name+Math.ceil(hp/10)+down;if(key===this.key)return;this.key=key;const x=this.c.getContext('2d');x.clearRect(0,0,384,112);plank(x,6,4,372,78,{seed:name.length+4,ragged:9,dark:down?.7:1.05});paint(x,down?name+' IS DOWN':name,192,45,40,down?PAINT.rust:PAINT.bone,{max:330});for(let i=0;i<10;i++){x.fillStyle=i<Math.ceil(hp/10)?(hp<35?'#c2562e':'#dccfae'):'#2a211a';x.fillRect(64+i*26,92,20,10);}this.t.needsUpdate=true;this.s.material.depthTest=!down;this.s.material.needsUpdate=true;}
 dispose(){this.scene.remove(this.s);this.t.dispose();this.s.material.dispose();}}
export class Mate{
 constructor(scene,seat,name){this.scene=scene;this.seat=seat;this.name=name;this.head=V(0,1.6,0);this.player={x:0,z:0};this.buf=[];this.hp=100;this.down=false;this.at=0;this.seen=false;this.mat=lit('uni');this.body=new Person(scene,this.mat);this.body.visible=false;this.tag=new Tag(scene);this.tag.s.visible=false;this.held={left:null,right:null};this.stepT=1;}
 /** One message from them: where they are, what they hold and how they are doing. */
 take(m,now){const p=grow(m.p);if(!p)return;const h=Array.isArray(m.h)?m.h:[];this.buf.push({t:now,p,h:[known(h[0]),known(h[1])],ang:clamp(Number(h[2])||0,-60,60)});if(this.buf.length>12)this.buf.shift();this.at=now;this.seen=true;this.hp=clamp(Number(m.hp)||0,0,100);this.down=!!m.d;this.idle=!!m.s;this.player.x=p.eye.x;this.player.z=p.eye.z;this.head.copy(p.eye);if(typeof m.l==='string'&&m.l!==this.l&&m.l.length<20){this.l=m.l;this.body.setLook(unpackLook(m.l),p.gunSide<0);}}
 /** Nothing heard for a while: their headset is off or their tab is hidden. */
 away(now){return !this.seen||this.idle||now-this.at>3000;}
 chest(out){return out.set(this.player.x,this.down?.75:1.1,this.player.z);}
 update(dt,now,cam){const B=this.buf,show=this.seen&&!!this.l&&!this.away(now);this.body.visible=show;this.tag.s.visible=show;for(const s in this.held)if(this.held[s])this.held[s].root.visible=show;if(!show||!B.length)return;
  const t=now-LAG;let i=B.length-1;while(i>0&&B[i-1].t>=t)i--;const b=B[i],a=B[i-1]||b,k=b===a?1:clamp((t-a.t)/(b.t-a.t),0,1),P=a.p,N=b.p,mix=(x,y)=>x&&y?{p:x.p.clone().lerp(y.p,k),q:x.q.clone().slerp(y.q,k)}:y;let dy=(N.yaw-P.yaw)%(Math.PI*2);if(dy>Math.PI)dy-=Math.PI*2;if(dy<-Math.PI)dy+=Math.PI*2;
  const eye=P.eye.clone().lerp(N.eye,k),o={eye,q:P.q.clone().slerp(N.q,k),yaw:P.yaw+dy*k,tall:N.tall,vx:N.vx,vz:N.vz,gunSide:N.gunSide,hands:{left:mix(P.hands.left,N.hands.left),right:mix(P.hands.right,N.hands.right)}};
  this.k=(this.k??0)+((this.down?1:0)-(this.k??0))*Math.min(1,dt*6);if(this.k>.01){eye.y=eye.y*(1-this.k)+Math.min(eye.y,.92)*this.k;if(this.down)o.hands={};}
  this.body.pose(o,dt);this.body.light(eye.x,eye.z);const speed=Math.hypot(N.vx,N.vz);this.stepT-=dt*speed;if(speed>.6&&this.stepT<0){this.stepT=1.7;sfx('step',V(eye.x,0,eye.z),speed>3.8);}
  ['left','right'].forEach((s,n)=>{const id=this.down?'':b.h[n],was=this.held[s],hand=this.body.hands[s];if((was?.id||'')!==id){if(was)this.scene.remove(was.root);this.held[s]=null;if(id){const gun=Object.hasOwn(WEAPONS,id),g=gun?buildGun(id,this.mat):{root:new THREE.Group()};if(!gun)g.root.add(buildMelee(id,this.mat));g.id=id;g.gun=gun;g.w={id,mag:5,magIn:true,needsPump:false};this.scene.add(g.root);this.held[s]=g;}}
   const g=this.held[s],r=o.hands[s];if(g&&r){g.root.position.copy(r.p);g.root.quaternion.copy(r.q);if(g.gun){g.root.rotateX(b.ang*Math.PI/180);g.root.scale.x=s==='right'?1:-1;animGun(g,g.w,dt);}}hand?.curl(g?.55:.4,g?.9:.5,dt*12);});
  const d=cam.distanceTo(eye);this.tag.draw(this.name,this.hp,this.down);this.tag.s.position.set(eye.x,eye.y+.36+d*.012,eye.z);const z=.5+d*.035;this.tag.s.scale.set(z,z*112/384,1);}
 muzzle(){const s=this.held.right?.gun?'right':'left',g=this.held[s];return g?.gun&&g.root.visible?(g.cycle=1,g.root.localToWorld(g.muzzle.clone())):null;}
 dispose(){this.body.dispose();this.tag.dispose();for(const s in this.held)if(this.held[s])this.scene.remove(this.held[s].root);this.gone=true;}
}
