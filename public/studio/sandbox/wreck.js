// Destruction: hitting, breaking, collapsing, exploding, burning and everything that flies off.
import {Solid,makeBuilding,rebox,loose} from './solids.js';
import {modelOf,shapeOf,rigOf,PAINTS} from './models.js';
import {CELL} from './ground.js';
import {clamp,hex,rnd} from './tools.js';
const BITS=440,PUFFS=520;
const DUST=[178,168,150];

export const Wreck={
 // ---------- Little things that fly: bits (pieces of models) and puffs (smoke, fire, dust, sparks) ----------
 bit(shape,x,y,z,vx,vy,vz,s=1,c=null,o={}){if(this.bits.length>=BITS)this.bits.shift();const b={shape,x,y,z,vx,vy,vz,rx:rnd(-3,3),ry:rnd(-3,3),rz:rnd(-3,3),wx:rnd(-7,7),wy:rnd(-7,7),wz:rnd(-7,7),s,c:c||[1,1,1],life:rnd(5,10),size:.3,...o};this.bits.push(b);return b;},
 puff(k,x,y,z,vx=0,vy=0,vz=0,s=.5,life=1,c=DUST){if(this.puffs.length>=PUFFS)this.puffs.splice(0,12);this.puffs.push({k,x,y,z,vx,vy,vz,s,t:0,life,c,a:rnd(0,6)});},
 dust(x,y,z,r,n=8,c=DUST){for(let i=0;i<n;i++){const a=rnd(0,6.28),q=rnd(0,r);this.puff('dust',x+Math.sin(a)*q,y+rnd(0,r*.5),z+Math.cos(a)*q,Math.sin(a)*rnd(1,4),rnd(.5,2.5),Math.cos(a)*rnd(1,4),rnd(.5,1.2)*Math.min(2.6,.6+r*.22),rnd(.8,2),c);}},
 sparks(x,y,z,n=6,c=[255,206,96]){for(let i=0;i<n;i++)this.puff('spark',x,y,z,rnd(-7,7),rnd(1,8),rnd(-7,7),rnd(.06,.13),rnd(.2,.5),c);},
 stepBits(dt){const g=19*this.grav;for(let i=this.bits.length-1;i>=0;i--){const b=this.bits[i];b.life-=dt;if(b.life<=0){this.bits.splice(i,1);continue;}if(b.still)continue;b.vy-=g*dt;b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.rx+=b.wx*dt;b.ry+=b.wy*dt;b.rz+=b.wz*dt;
   const f=this.T.at(b.x,b.z)+b.size*.4;if(b.y<f){b.y=f;if(b.vy<-3){b.vy*=-.32;b.vx*=.6;b.vz*=.6;b.wx*=.5;b.wz*=.5;b.wy*=.5;}else{b.still=true;}}
   if(b.y<this.T.water-1&&this.T.water>-900)b.life=Math.min(b.life,.4);}
  for(let i=this.puffs.length-1;i>=0;i--){const p=this.puffs[i];p.t+=dt;if(p.t>=p.life){this.puffs.splice(i,1);continue;}p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;const d=Math.exp(-dt*(p.k==='spark'?1.2:2.2));p.vx*=d;p.vz*=d;p.vy=p.k==='spark'?p.vy-16*dt:p.k==='smoke'?p.vy*d+1.6*dt:p.vy*d;}
 },

 // ---------- Damage ----------
 canBreak(s){return this.set.world.break&&!s.safe&&!s.p?.safe;},
 /** Hits one solid thing. x,y,z is where. */
 hitSolid(s,x,y,z,pow,by=null,r=.2){
  if(!s.on)return;if(this.grabbed===s)return;if(s.build){this.hitRooms(s,x,y,z,Math.max(r,.4),pow,by);return;}this.noise(x,z,s.m.hp>30?26:12);if(!this.canBreak(s))return;s.hp-=pow;s.shake=.25;if(s.hp<=0)this.breakSolid(s,by,x,z);else if(s.max>200&&Math.random()<.5)this.bit(null,x,y,z,rnd(-3,3),rnd(1,5),rnd(-3,3),rnd(.1,.3),this.tintOf(s));},
 tintOf(s){const q=s.shape,i=Math.floor(Math.random()*q.k.length/4)*4,t=q.k[i+3]===1?s.c:[1,1,1];return [q.k[i]/255*t[0],q.k[i+1]/255*t[1],q.k[i+2]/255*t[2]];},
 breakSolid(s,by,fx=s.x,fz=s.z,quiet){
  if(!s.on)return;this.solids.remove(s);this.things.delete(s.id);const w=s.shape.size,mid=s.y+s.mid,ax=s.x-fx,az=s.z-fz,l=Math.hypot(ax,az)||1,S=s.s;
  if(!quiet){for(const q of s.shape.shards(s.r>3?16:9)){const [x,z]=s.world(q.x*S,q.z*S),y=s.y+q.y*S,p=3+Math.random()*4;this.bit(q.shape,x,y,z,ax/l*p+rnd(-2.5,2.5),rnd(2,7),az/l*p+rnd(-2.5,2.5),S,s.c,{ry:s.yaw,rx:0,rz:0,size:q.size*S,life:rnd(6,12)});}
   this.dust(s.x,s.y,s.z,Math.max(.8,s.r*.7),Math.min(14,4+s.r*2));this.out('break',{x:s.x,y:mid,z:s.z,big:s.r,m:s.m});if(s.m.spray)this.jets.push({x:s.x,y:s.y+.2,z:s.z,t:14});}
  this.wrecked.n+=s.weight||0;const o=s.o;if(o){this.broken.add(o.id);this.happened('broken',o.id,s);}
  if(by==='player'){const v=s.p?.worth||Math.round((s.m.worth??Math.max(1,Math.sqrt(s.m.hp)))*this.set.world.pay/100);this.earn(v,s.x,mid,s.z,'wreck');this.stats.smashed++;this.goal('smash',{what:'any',m:s.m,s});this.crime(s.r>2?.5:.16,s.x,s.z);}
  if(s.m.loot&&by==='player')this.earn(s.m.loot,s.x,mid+.4,s.z,'loot');if(s.p?.drop)this.dropItem(s.p.drop,s.x,s.y+.6,s.z);
  const boom=s.p?.boom||s.m.boom;if(boom)this.later(.06+Math.random()*.12,()=>this.explode(s.x,mid,s.z,boom,by));
  if(o&&this.set.world.fix)this.later(this.set.world.fix,()=>this.comeBack(o));},
 /** Damages every room near a point, then lets go of anything left hanging. */
 hitRooms(s,x,y,z,r,pow,by){
  this.noise(x,z,30);if(!this.canBreak(s))return 0;const B=s.build,R=B.R,S=s.s,[lx,lz]=s.local(x,z),px=lx/S,py=(y-s.y)/S,pz=lz/S,q=r/S,[cw,h,cd]=R.size,gone=[];
  for(const c of R.cells){if(!B.up[c.n])continue;const dx=Math.max(0,Math.abs(px-c.x)-cw/2),dy=Math.max(0,Math.abs(py-c.y-h/2)-h/2),dz=Math.max(0,Math.abs(pz-c.z)-cd/2),d=Math.hypot(dx,dy,dz);if(d>q)continue;const k=d<.05?1:1-d/q*.85;B.hp[c.n]-=pow*k;if(B.hp[c.n]<=0)gone.push(c);}
  if(!gone.length){if(pow>8)s.shake=.12;return 0;}for(const c of gone)this.popRoom(s,c,x,y,z,by);this.settle(s,by);return gone.length;},
 /** One room bursts into pieces. */
 popRoom(s,c,x,y,z,by,soft){
  const B=s.build,R=B.R,S=s.s;if(!B.up[c.n])return;B.up[c.n]=0;B.left--;B.floor[c.j]--;s.dirty=true;const [wx,wz]=s.world(c.x*S,c.z*S),wy=s.y+(c.y+R.size[1]/2)*S,ax=wx-x,az=wz-z,l=Math.hypot(ax,az)||1,load=this.bits.length;
  if(load<BITS-40){const q=R.piece(c.n).shards(6);for(const w of q.slice(0,soft?3:load>240?3:6)){const [bx,bz]=s.world(w.x*S,w.z*S);this.bit(w.shape,bx,s.y+w.y*S,bz,-ax/l*rnd(1,5)+rnd(-3,3),rnd(0,6),-az/l*rnd(1,5)+rnd(-3,3),S,s.c,{ry:s.yaw,rx:0,rz:0,size:w.size*S,life:rnd(5,9)});}}
  const t=this.wallOf(s);for(let i=0;i<(soft?3:6);i++)this.bit(null,wx+rnd(-1.5,1.5)*S,wy+rnd(-1,1)*S,wz+rnd(-1.5,1.5)*S,rnd(-5,5),rnd(0,6),rnd(-5,5),rnd(.2,.7)*Math.min(2,S),t);
  this.dust(wx,wy-1,wz,2.6*S,soft?3:6);this.wrecked.n++;if(by==='player'){this.earn(Math.round(this.set.world.pay/100*12),wx,wy,wz,'wreck');this.crime(.14,wx,wz);}this.out('room',{x:wx,y:wy,z:wz});},
 wallOf(s){if(s.wall)return s.wall;const q=s.shape,b=new Map();for(let i=0;i<Math.min(q.k.length,4000);i+=4){const k=q.k[i]+','+q.k[i+1]+','+q.k[i+2]+','+q.k[i+3];b.set(k,(b.get(k)||0)+1);}const [k]=[...b].filter(e=>!/,2$/.test(e[0])).sort((a,c)=>c[1]-a[1])[0]||['200,200,200,0'],v=k.split(',').map(Number);return s.wall=v.slice(0,3).map((n,i)=>n/255*(v[3]===1?s.c[i]:1));},
 settle(s,by){
  const B=s.build,o=s.o;if(this.set.world.fall){const l=loose(s);if(l.length){for(const c of l){B.up[c.n]=0;B.left--;B.floor[c.j]--;}const groups=this.groups(s,l);for(const g of groups){const a=rnd(0,6.28);this.slabs.push({s,cells:g,off:0,v:0,tilt:0,lean:rnd(.02,.09)*(g.length>6?1:2),ax:Math.sin(a),az:Math.cos(a),by,id:++this.seq,ver:0,c:s.c,t:0});}this.out('collapse',{x:s.x,y:s.y+6,z:s.z,n:l.length});}}
  rebox(s);this.solids.put(s);s.dirty=true;
  if(!s.down&&B.left<s.m.rooms.cells.length*.35){s.down=true;if(o){this.happened('broken',o.id,s);}if(by==='player'){this.stats.buildings++;this.goal('smash',{what:'city',m:s.m,s});this.earn(Math.round((s.m.worth||200)*this.set.world.pay/100),s.x,s.y+6,s.z,'wreck');this.crime(1.2,s.x,s.z);}if(o&&this.set.world.fix)this.later(this.set.world.fix,()=>this.comeBack(o));}
  if(!B.left){this.solids.remove(s);this.things.delete(s.id);if(o)this.broken.add(o.id);}},
 /** Splits loose rooms into touching groups, so each falls on its own. */
 groups(s,l){const left=new Map(l.map(c=>[c.n,c])),out=[];while(left.size){const first=left.values().next().value,g=[],line=[first];left.delete(first.n);while(line.length){const c=line.pop();g.push(c);for(const n of [...c.next,c.up,c.down])if(left.has(n)){line.push(left.get(n));left.delete(n);}}g.sort((a,b)=>a.j-b.j);out.push(g);}return out;},
 stepSlabs(dt){for(let i=this.slabs.length-1;i>=0;i--){const f=this.slabs[i],s=f.s,S=s.s,h=s.m.rooms.size[1]*S,B=s.build;f.t+=dt;f.v+=15*this.grav*dt;f.off-=f.v*dt;f.tilt=Math.min(.42,f.tilt+f.lean*dt*(1+f.t*2));let crush=[];const low=f.cells[0].j;
   for(const c of f.cells){if(c.j>low+1)break;const bottom=s.y+c.y*S+f.off,[x,z]=s.world(c.x*S,c.z*S);let g=this.T.at(x,z),under=null;for(let q=c.down;q>=0;q=B.R.cells[q].down)if(B.up[q]){under=B.R.cells[q];g=Math.max(g,s.y+(under.y+B.R.size[1])*S);break;}if(bottom<=g+.05)crush.push([c,x,g,z,under]);}
   if(!crush.length)continue;const power=f.v;f.v*=.74;f.off+=.06;let hit=false;
   for(const [c,x,g,z,under] of crush){f.cells.splice(f.cells.indexOf(c),1);f.ver++;this.crushRoom(s,c,x,g,z,f.by);if(under){B.hp[under.n]-=30+power*16;if(B.hp[under.n]<=0){this.popRoom(s,under,x,g,z,f.by,true);hit=true;}}if(power>5)this.hurtNear(x,g+1,z,4*S,power*5,f.by,s);}
   if(hit)this.settle(s,f.by);if(power>4)this.out('thud',{x:s.x,y:s.y,z:s.z,pow:Math.min(2,power/9)*Math.min(1.6,.5+crush.length*.15)});if(!f.cells.length){f.dead=true;this.slabs.splice(i,1);}}
 },
 crushRoom(s,c,x,y,z,by){const S=s.s,load=this.bits.length;if(load<BITS-60)for(const w of s.m.rooms.piece(c.n).shards(6).slice(0,load>200?2:4))this.bit(w.shape,x+rnd(-1,1)*S,y+rnd(.3,2),z+rnd(-1,1)*S,rnd(-6,6),rnd(1,6),rnd(-6,6),S,s.c,{ry:s.yaw,size:w.size*S,life:rnd(5,10)});const t=this.wallOf(s);for(let i=0;i<3;i++)this.bit(null,x+rnd(-2,2),y+rnd(.2,2),z+rnd(-2,2),rnd(-7,7),rnd(1,7),rnd(-7,7),rnd(.25,.8)*Math.min(2,S),t);this.dust(x,y+.2,z,3*S,4);this.wrecked.n++;if(by==='player')this.earn(Math.round(this.set.world.pay/100*12),x,y+2,z,'wreck');},

 /** A blast. Breaks what is close, throws what isn't, and digs a hole. */
 explode(x,y,z,r,by=null,o={}){
  r*=this.set.world.boom/100;const pow=o.smash??r*95,dmg=(o.dmg??110)*(by==='player'?this.set.gear.dmg/100:1);this.noise(x,z,90);this.out('boom',{x,y,z,r,quiet:o.quiet});
  for(let i=0;i<Math.min(34,10+r*2.4);i++){const a=rnd(0,6.28),b=rnd(-.3,1.3),q=rnd(.3,1)*r*1.6;this.puff(i%3?'fire':'smoke',x,y,z,Math.sin(a)*Math.cos(b)*q,Math.sin(b)*q+1,Math.cos(a)*Math.cos(b)*q,rnd(.3,.62)*Math.sqrt(r)*1.1,rnd(.45,1.1),i%3?[255,rnd(120,210),60]:[70,66,70]);}this.sparks(x,y,z,10);this.flash.push({x,y,z,r:r*3.4,t:.32,max:.32,c:[3.2,1.9,.8]});
  if(this.set.world.break){const hit=[];this.solids.near(x,z,r,s=>{hit.push(s);});for(const s of hit){if(s.build)this.hitRooms(s,x,y,z,r,pow,by);else if(s.on){const d=Math.max(0,Math.hypot(s.x-x,(s.y+Math.min(s.top,Math.max(0,y-s.y)))-y,s.z-z)-s.big);if(d<r)this.hitSolid(s,x,y,z,pow*(1-d/r*.8),by);}}}
  this.hurtNear(x,y,z,r*1.15,dmg,by);
  if(this.set.world.dig&&y-this.T.at(x,z)<r*.5&&!o.nodig){const k=this.T.paint[this.T.cell(x,z)];this.dig(x,z,r*(k==='r'||k==='c'||k==='t'||k==='b'?.62:.8),-r*.2);if(k!=='.'||Math.random()<.6)for(let i=0;i<7;i++)this.bit(null,x+rnd(-1,1),y+.4,z+rnd(-1,1),rnd(-7,7),rnd(5,12),rnd(-7,7),rnd(.15,.5),hex(k==='r'||k==='c'?'#6b6a68':'#7a5a3c'));}
  if(this.set.world.fire&&r>4&&Math.random()<.6&&!o.nofire)this.ignite(x,y,z);},
 dig(x,z,r,by){if(r<2)return;const b=this.T.push(x,z,r+2.5,by);this.dug.push(b);},
 /** Hurts and throws people and vehicles around a point. */
 hurtNear(x,y,z,r,dmg,by,skip){for(const c of [...this.chars]){const d=Math.hypot(c.x-x,c.y+c.h/2-y,c.z-z)-c.r;if(d>r||c.ride)continue;const k=1-Math.max(0,d)/r,l=Math.hypot(c.x-x,c.z-z)||1,f=k*Math.min(16,dmg*.11)/Math.max(1,c.mass);this.hurt(c,dmg*k,by,[(c.x-x)/l*f,f*.75+1,(c.z-z)/l*f]);}
  for(const c of [...this.cars]){const d=Math.hypot(c.x-x,c.y+c.h/2-y,c.z-z)-c.hl*.8;if(d>r)continue;const k=1-Math.max(0,d)/r,l=Math.hypot(c.x-x,c.z-z)||1,f=k*dmg*.09/Math.max(.5,c.m.mass);c.vx+=(c.x-x)/l*f;c.vz+=(c.z-z)/l*f;c.vy+=f*.7;c.tx=(c.tx||0)+rnd(-1,1)*f*.3;c.air=true;this.hurtCar(c,dmg*k*1.3,by);}void skip;},

 // ---------- Fire and water ----------
 ignite(x,y,z,s=null){if(!this.set.world.fire||this.fires.length>=32)return;if(this.fires.some(f=>Math.hypot(f.x-x,f.y-y,f.z-z)<2))return;this.fires.push({x,y,z,s,t:rnd(7,13),q:0});},
 stepFires(dt){for(let i=this.fires.length-1;i>=0;i--){const f=this.fires[i];f.t-=dt*(this.weather==='rain'||this.weather==='storm'?2:1);f.q-=dt;if(f.t<=0){this.fires.splice(i,1);continue;}if(Math.random()<dt*16)this.puff('fire',f.x+rnd(-.7,.7),f.y+rnd(0,.5),f.z+rnd(-.7,.7),rnd(-.4,.4),rnd(1.5,3.4),rnd(-.4,.4),rnd(.35,.8),rnd(.4,.8),[255,rnd(110,200),50]);if(Math.random()<dt*3)this.puff('smoke',f.x,f.y+1.4,f.z,rnd(-.5,.5),rnd(2,3.5),rnd(-.5,.5),rnd(.7,1.3),rnd(1.5,2.8),[66,64,68]);
   if(f.q<=0){f.q=.8;this.hurtNear(f.x,f.y+.6,f.z,1.7,9,null);const near=[];this.solids.near(f.x,f.z,2.2,s=>{if(near.length<3)near.push(s);});for(const s of near){this.hitSolid(s,f.x,f.y+.5,f.z,s.build?12:7,null,1.6);if(Math.random()<.1){const a=rnd(0,6.28);this.ignite(f.x+Math.sin(a)*3,f.y+(s.build&&Math.random()<.6?3.2*s.s:0),f.z+Math.cos(a)*3,s);}}}}
  for(let i=this.jets.length-1;i>=0;i--){const j=this.jets[i];j.t-=dt;if(j.t<=0){this.jets.splice(i,1);continue;}if(Math.random()<dt*50)this.puff('spark',j.x,j.y,j.z,rnd(-1.5,1.5),rnd(9,13),rnd(-1.5,1.5),rnd(.1,.22),rnd(.8,1.3),[170,222,248]);}
  for(let i=this.flash.length-1;i>=0;i--)if((this.flash[i].t-=dt)<=0)this.flash.splice(i,1);},

 // ---------- Loose things: thrown, carried or knocked over ----------
 /** Takes a prop off the ground so it can be carried and thrown. */
 pickUp(s){this.solids.lift(s);s.ghost=true;const b={s,x:s.x,y:s.y,z:s.z,vx:0,vy:0,vz:0,rx:0,ry:s.yaw,rz:0,wx:0,wy:0,wz:0,held:true,r:Math.max(.3,Math.min(s.big,s.mid)),t:0};this.loose.push(b);return b;},
 stepLoose(dt){for(let i=this.loose.length-1;i>=0;i--){const b=this.loose[i],s=b.s;if(!s.on){this.loose.splice(i,1);continue;}if(!b.held){b.t+=dt;b.vy-=19*this.grav*dt;const sp=Math.hypot(b.vx,b.vy,b.vz),n=Math.max(1,Math.ceil(sp*dt/.8));let hit=null;for(let q=0;q<n&&!hit;q++){b.x+=b.vx*dt/n;b.y+=b.vy*dt/n;b.z+=b.vz*dt/n;this.solids.near(b.x,b.z,b.r+.2,w=>{if(w===s||w.ghost)return;const p=this.solids.push(b.x,b.y,b.z,b.r*.8,b.r*1.6,.05,s);if(p[2]){hit=p[2];b.x=p[0];b.z=p[1];}return false;});}
    b.rx+=b.wx*dt;b.rz+=b.wz*dt;b.ry+=b.wy*dt;const f=this.solids.floor(b.x,b.z,b.y+b.r,.1),force=sp*Math.min(6,Math.cbrt(s.max)/3);
    if(sp>7){this.chars.forEach(c=>{if(c!==this.me&&!c.ride&&c.state!=='down'&&Math.hypot(c.x-b.x,c.z-b.z)<c.r+b.r&&Math.abs(c.y+c.h/2-b.y-b.r)<c.h/2+b.r)this.hurt(c,force*3,'player',[b.vx*.5,4,b.vz*.5]);});this.cars.forEach(c=>{if(c!==this.me?.ride&&Math.hypot(c.x-b.x,c.z-b.z)<c.hl+b.r*.5&&Math.abs(c.y+1-b.y)<2+b.r){this.hurtCar(c,force*5,'player');c.vx+=b.vx*.2;c.vz+=b.vz*.2;hit=hit||c;}});}
    if(hit){if(hit.m&&hit.boxes)this.hitSolid(hit,b.x,b.y+b.r,b.z,force*7,'player',b.r);b.vx*=-.25;b.vz*=-.25;this.hitSolid(s,b.x,b.y,b.z,force*4,'player');if(!s.on)continue;}
    if(b.y<=f){b.y=f;if(b.vy<-9){this.hitSolid(s,b.x,b.y,b.z,-b.vy*3,'player');if(!s.on)continue;this.out('thud',{x:b.x,y:b.y,z:b.z,pow:.3});}b.vy=b.vy<-3?-b.vy*.28:0;const k=Math.exp(-dt*5);b.vx*=k;b.vz*=k;b.wx*=k;b.wz*=k;b.wy*=k;const L=Math.exp(-dt*8);b.rx*=L;b.rz*=L;if(sp<.7&&b.t>.4){s.place(b.x,f,b.z,b.ry);s.ghost=false;this.solids.put(s);this.loose.splice(i,1);continue;}}}
   s.place(b.x,b.y,b.z,b.ry);s.rx=b.rx;s.rz=b.rz;}},
 stepMovers(dt){for(const s of this.movers){if(!s.on||s.ghost)continue;s.mt+=dt;const q=s.mt/s.p.secs,w=(1-Math.cos(q*Math.PI))/2,d=s.p.dist,h=s.home,ox=s.x,oy=s.y,oz=s.z;let x=h.x,y=h.y,z=h.z,yaw=h.yaw;switch(s.p.move){case 'side':x+=Math.cos(yaw)*d*w;z-=Math.sin(yaw)*d*w;break;case 'front':x+=Math.sin(yaw)*d*w;z+=Math.cos(yaw)*d*w;break;case 'up':y+=d*w;break;case 'spin':yaw+=q*Math.PI;break;case 'around':x+=Math.sin(q*Math.PI)*d;z+=Math.cos(q*Math.PI)*d;break;}
   s.place(x,y,z,yaw);this.solids.put(s);s.dx=x-ox;s.dy=y-oy;s.dz=z-oz;}},

 // ---------- Putting things back ----------
 comeBack(o){const was=this.things.get(o.id);if(was?.o===o&&was.build&&was.build.left===was.m.rooms.cells.length)return;const r=this.solids.all.get(o.id);if(r)this.solids.remove(r);this.broken.delete(o.id);const s=this.addSolid(o);if(s){this.wrecked.n=Math.max(0,this.wrecked.n-(s.weight||0));this.dust(s.x,s.y,s.z,s.r*.7,10,[220,230,255]);}},
 addSolid(o,p=this.propsOf(o)){const m=modelOf(o.m);if(!m)return null;const S=o.s||1,x=o.x,z=o.z,y=this.T.at(x,z)+(o.y||0),s=new Solid(o.id,o,m,x,y,z,(o.r||0)*Math.PI/180,S);s.p=p;s.c=hex(o.c||m.paint||'#ffffff');const k=p.tough/100;
  s.touch=p.touch==='none'?'':p.touch||m.touch||'';s.pow=p.touch?p.pow:m.hurt||14;s.ghost=!p.solid||!m.solid;s.hittable=!s.boxes.length;if(s.ghost&&s.boxes.length&&!p.solid)s.walk=true;
  if(m.k==='build'){makeBuilding(s,m.hp*k*this.set.world.tough/100);s.weight=0;if(this.count)this.wrecked.all+=m.rooms.cells.length;}else{s.hp=s.max=m.hp*k*S;s.weight=m.cat==='city'?1:0;if(this.count)this.wrecked.all+=s.weight;}
  if(p.move){s.home={x,y,z,yaw:s.yaw};s.mt=0;s.dx=s.dy=s.dz=0;this.movers.push(s);}if(m.spin?.sweep)this.spinners.push(s);this.solids.add(s);this.things.set(o.id,s);return s;},
 /** Player-built blocks. */
 buildBlock(x,y,z){if(this.built.length>=500)this.built.shift();const g=2,q=v=>Math.round(v/g)*g,o={id:'b'+(++this.seq),t:'prop',m:'block',x:q(x),z:q(z),y:0,c:PAINTS[this.built.length%9]};o.y=Math.max(0,Math.round((y-this.T.at(o.x,o.z))/g)*g);if(this.solids.blocked(o.x,this.T.at(o.x,o.z)+o.y+.2,o.z,.8,1.5))return false;const was=this.count;this.count=false;this.addSolid(o);this.count=was;this.built.push(o);this.dust(o.x,y,o.z,1,3,[255,255,255]);return true;},
 wreckPercent(){return this.wrecked.all?Math.min(100,this.wrecked.n/this.wrecked.all*100):0;}
};
export {shapeOf,rigOf,clamp,CELL};
