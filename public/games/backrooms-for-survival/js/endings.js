// The three endings: when their doors turn up, where they stand, and the scripts of the last scenes (drawn by scenes.js).
// No drawing or input here, so tests can play them.
import {hits} from './props.js';
export const ENDS={
 exit:{name:'The Exit Door',text:'You walked until you found a road, and then a town, and then a phone. Nobody at Halvard has heard of you. The compass still points down.'},
 null:{name:'The Null Area',text:'Nothing is stored here. No walls, no distances, no names. After a while, that includes yours.'},
 stairs:{name:'Level 922',text:'The stairs only go up, and up is where they start. Nothing chases you here. Nothing is waiting. You keep climbing, because it is something to do.'}};
export const KINDS=Object.keys(ENDS);
// ---------- when ----------
export const EXIT=[10,15],EXIT_AGAIN=.2,DEEP=25,HOSTS=['elec','sewer','freight','core','yard'];
export const exitTarget=rand=>EXIT[0]+Math.floor(rand()*(EXIT[1]-EXIT[0]+1));
export const deepChance=n=>n<DEEP?0:Math.min(.5,.05+.01*(n-DEEP));
// Which doors stand in the level that was just entered. r: cleared (levels cleared this run), exitAt (when the first Exit Door comes), exit (it has been seen before).
export function doorsFor(k,r,rand){const o=[];if(k==='lab'||k==='limit')return o;if(r.exit?rand()<EXIT_AGAIN:r.cleared>=r.exitAt)o.push('exit');if(rand()<deepChance(r.cleared))o.push('deep');if(HOSTS.includes(k))o.push('panel');return o;}
// What is said when one of them first comes into view.
export const HINTS={exit:'A door that says EXIT. Fire code compliant and everything. After all this, that’s the thing that scares me.',more:'Another exit. Or the same one. I don’t think it’s keeping to one address.',deep:'There’s no colour on that door. Not grey: none. And it says 922, which is a lot of levels to skip.',panel:'There’s air coming out of that grille. And somebody used a whole roll of hazard tape to say “no”.'};
// ---------- where ----------
export const DOOR={exit:{t:'exitdoor',half:.75,deep:1.6,out:.12,min:7,max:24},deep:{t:'deepdoor',half:1.2,deep:2,out:.30,min:14,max:70},panel:{t:'loosepanel',half:1.0,deep:1.4,out:.03,min:30,max:400}};
const FLAT=/^(paper|lamp|doormat|puddle|drip|tile)$|^to_|^signarm|^up_|^mains|^riser/;
// A place for one of them, that the player at [px, pz] can walk to: against a flat wall, or in the open where there is none. Returns {x, z, a} or null.
export function placeDoor(map,nav,kind,[px,pz],rand){const K=DOOR[kind],M=nav.M,f=nav.field(px,pz),at=(x,z)=>map.at(Math.floor(x*4),Math.floor(z*4)),N=map.N||384,wet=(x,z)=>map.pool?.[Math.floor(z*4)*N+Math.floor(x*4)],cells=[];
 for(let c=0;c<M*M;c++)if(nav.ok[c]&&f[c]>=K.min&&f[c]<=K.max)cells.push(c);if(!cells.length)return null;
 const keep=[...(map.ways||[]).map(w=>[w.x,w.z,3.6]),...(map.gates||[]).map(g=>[g.x,g.z,2.6]),...(map.sites||[]).map(g=>[g.x,g.z,2.6]),...(map.exits||[]).map(g=>[g.x,g.z,3.5]),...(map.levers||[]).map(g=>[g.x,g.z,2.4]),...(map.clues||[]).map(g=>[g.x,g.z,2.4])];if(map.lift)keep.push([map.lift.x,map.lift.z,4]);if(map.hatch)keep.push([map.hatch.x,map.hatch.z,4]);
 const props=map.props.filter(p=>!p.off&&!FLAT.test(p.t)).map(p=>{const h=hits(p);return[p.x,p.z,Math.max(.35,p.wall||0,...h.map(q=>Math.hypot(q[0]-p.x,q[1]-p.z)+q[2]))];});
 const clear=(x,z,r)=>!keep.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+r-.7)&&!props.some(q=>Math.hypot(q[0]-x,q[1]-z)<q[2]+r);
 let best=null,bs=-1e9;
 for(let n=0,got=0;n<2600&&got<(kind==='panel'?60:6);n++){const c=cells[Math.floor(rand()*cells.length)],x=(c%M)*.5+.25,z=Math.floor(c/M)*.5+.25,q=Math.floor(rand()*4),a=[0,Math.PI/2,Math.PI,-Math.PI/2][q],nx=[0,1,0,-1][q],nz=[1,0,-1,0][q];
  let d=0;while(d<4&&at(x-nx*d,z-nz*d)!==1)d+=.125;if(d>=4)continue;const e=(v,s)=>Math.round((v-s*d)*4)/4,X=nx?e(x,nx):x,Z=nz?e(z,nz):z;let ok=true;
  for(let u=-K.half;u<=K.half+.01&&ok;u+=.125){const wx=X+nz*u,wz=Z+nx*u;ok=at(wx-nx*.1,wz-nz*.1)===1&&!map.curve?.[Math.floor((wz+nz*.1)*4)*N+Math.floor((wx+nx*.1)*4)];for(let v=.1;v<=K.deep&&ok;v+=.2)ok=at(wx+nx*v,wz+nz*v)===0&&!wet(wx+nx*v,wz+nz*v);}
  if(!ok||!clear(X+nx*.7,Z+nz*.7,K.half*.8))continue;const s=f[nav.cell(X+nx*.9,Z+nz*.9)];if(s>1e8)continue;got++;
  // The grille hides far from every way in; a door stands where the player is likely to pass.
  const v=kind==='panel'?Math.min(...keep.map(q=>Math.hypot(q[0]-X,q[1]-Z)))+rand():kind==='exit'?-Math.abs(s-13):rand();if(v>bs){bs=v;best={x:X+nx*K.out,z:Z+nz*K.out,a,wall:true};}}
 if(best||kind==='panel')return best;
 for(let r=1.9;r>=1.1&&!best;r-=.4)for(let n=0;n<1500;n++){const c=cells[Math.floor(rand()*cells.length)],x=(c%M)*.5+.25,z=Math.floor(c/M)*.5+.25;let ok=clear(x,z,r*.6);for(let i=0;i<16&&ok;i++)for(let q=.4;q<=r&&ok;q+=.35)ok=at(x+Math.cos(i*.3927)*q,z+Math.sin(i*.3927)*q)===0&&!wet(x+Math.cos(i*.3927)*q,z+Math.sin(i*.3927)*q);if(ok){best={x,z,a:Math.atan2(px-x,pz-z)};break;}}
 return best;}
// ---------- the last scenes ----------
const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),E=(t,a,b)=>{const k=cl((t-a)/(b-a),0,1);return k*k*(3-2*k);},mix=(a,b,k)=>a+(b-a)*k;
// Values along a line of [time, value], eased.
const line=(t,l)=>{let i=0;while(i<l.length-2&&t>l[i+1][0])i++;return mix(l[i][1],l[i+1][1],E(t,l[i][0],l[i+1][0]));};
export const STAIR={per:36,rise:.17,r:4.2,mark:2.5};// steps in a turn, metres up per step, how far out you walk, the step the flashlight is left on
export const TURNS=2;
const WORDS={
 exit:[[2.4,'Ow. Okay. That’s... sky. That’s an actual sky. It has depth and everything.',4],[8.6,'No hum. I keep listening for the hum. There’s only wind, and one extremely smug bird.',4.4],[14.4,'And that’s the door. Standing in a field. Attached to nothing. Obviously.',3.6],[21.2,'It’s gone. No frame, no hinges, not even a dent in the grass. Fine. I wasn’t going back for my pen.',4.6],[27,'I have no idea where this is. It has a horizon. I’ll take it.',4]],
 null:[[1.8,'This isn’t a level. This is where the levels stop being finished.',4.2],[8,'That mountain was on the left. It’s... no. It’s on the left again. It wasn’t, though.',4.4],[14.5,'My compass is pointing at all of it.',3.4],[20,'I think I’m the only thing here with a fixed position. I don’t think it’s going to let me keep it.',4.6]],
 stairs:[[1.6,'A staircase. It goes up. I can see where it begins. I can’t see it doing anything else.',4.4],[10,'No hum, no echo. I can hear my own heart. It’s keeping better time than I am.',4.4]]};
const CLIMB=[[1,'The light isn’t any closer. I have climbed a whole turn and it has not noticed.'],[TURNS,'That’s my flashlight. I left it on the bottom step. This IS the bottom step.']];
export const LONG={exit:32,null:26.5,stairs:200};
export class Film{
 // calm: less motion, and no jumps in the picture.
 constructor(k,calm=false){this.k=k;this.calm=calm;this.t=0;this.said=0;this.ev=[];this.end=0;this.done=false;this.dx=this.dy=0;this.walk=0;this.idle=0;this.turns=0;this.step(1e-4);}
 // gas: how hard the player walks forward, 0 to 1. dx, dy: how far they turned their head.
 step(dt,gas=0,dx=0,dy=0){const was=this.t,t=this.t+=dt,k=this.k,calm=this.calm,at=s=>was<s&&t>=s;this.dx=cl(this.dx+dx,-1.5,1.5);this.dy=cl(this.dy+dy,-.9,.9);
  if(!this.done)for(const w of WORDS[k])if(at(w[0]))this.ev.push({k:'say',text:w[1],hold:w[2]});
  this.white=this.black=this.glitch=0;let foot=0;
  if(k==='exit'){
   // Flat on your back in long grass; then up on your elbows, a look round at the door, away, and back at where it was.
   const up=E(t,9,12.2),st=E(t,24.4,27);this.h=mix(mix(.20,.92,up),1.66,st);this.yaw=line(t,[[0,0],[12,0],[14.6,-1.35],[17,-1.35],[18.4,.35],[20.2,-1.35],[23.4,-1.35],[26,0]]);this.pitch=line(t,[[0,1.32],[5,1.2],[9,1.28],[12.4,-.04],[17,-.03],[24,-.05],[26.6,.05]]);this.roll=mix(.14,0,E(t,3,11))*(calm?.3:1);
   const go=Math.max(0,t-27.4);this.walk=go*1.15*Math.min(1,go/1.5);this.x=0;this.z=-this.walk-.45*up;foot=go>0?1.15:0;this.door=t<18.2?1:0;this.sun=E(t,0,30);
   const blink=[1.1,1.75,2.5].reduce((m,b)=>Math.max(m,1-Math.abs(t-b)*6),0);this.black=Math.max(1-E(t,.35,1.0),cl(blink,0,1));if(at(6.6)||at(23.5)||at(29.5))this.ev.push({k:'bird'});if(at(9.2)||at(24.6))this.ev.push({k:'rustle'});if(at(18.2))this.ev.push({k:'gone'});}
  else if(k==='null'){const g=Math.min(1,t/3);this.walk+=dt*g*(.75+.75*cl(gas,0,1))*(1-E(t,21,24));foot=.8*g;this.x=Math.sin(t*.13)*1.2;this.z=25-this.walk;this.h=1.62;this.yaw=Math.sin(t*.17)*.10;this.pitch=.21+.05*Math.sin(t*.21);this.roll=calm?0:.03*Math.sin(t*.4)+.12*E(t,20,26);
   const n=Math.floor(t*1.6),j=(Math.sin(n*127.1)*43758.5453)%1;this.glitch=(calm?.25:1)*(.22+.35*Math.max(0,Math.abs(j)-.55)*2+.75*E(t,19,26));this.white=1-E(t,.1,1.4);if((this.beat=(this.beat??1)-dt)<0){this.beat=.6+Math.abs(j)*1.8;this.ev.push({k:'tear'});}}
  else{ // up the stairs: forward climbs, and after a while of standing about the feet go by themselves
   this.idle=gas>.1?0:this.idle+dt;const want=this.turns>=TURNS?0:gas>.1?2*gas:t>4.5&&this.idle>1.6?1.5:0;this.v=mix(this.v||0,want,1-Math.exp(-4*dt));this.walk+=this.v*dt;foot=this.v;
   const a=this.walk/STAIR.r,turn=this.turns;this.a=a;this.x=Math.cos(a)*STAIR.r;this.z=Math.sin(a)*STAIR.r;const n=a/(Math.PI*2)*STAIR.per;this.n=n;const i=Math.floor(n),f=n-i;this.h=(i+E(f,.35,1))*STAIR.rise+STAIR.rise+1.62;
   this.yaw=Math.atan2(Math.sin(a),-Math.cos(a))-.42;{const g=E(t,1.4,3)*(1-E(t,4.4,6));this.yaw-=.55*g;this.pitch=.20+.80*g;}this.roll=0;this.turns=Math.min(TURNS,Math.floor((a+.10)/(Math.PI*2)));
   if(this.turns>turn){const c=CLIMB[this.turns-1];this.ev.push({k:'say',text:c[1],hold:5});if(this.turns===TURNS)this.last=t;}
   if(this.last){const u=t-this.last;this.look=E(u,.2,1.6)*(1-E(u,4.4,6.4));this.up=E(u,4.6,8);this.pitch=mix(mix(this.pitch,-.62,this.look),1.15,this.up);this.yaw-=.7*this.up;this.white=E(u,8,11);}else this.white=1-E(t,.1,1.6);}
  this.glide=foot;if(foot&&k!=='exit'||foot){const s=k==='stairs'?this.n:this.walk*1.35;if(Math.floor(s)!==this.foot_){this.foot_=Math.floor(s);if(t>.5)this.ev.push({k:'step'});}}
  const over=k==='stairs'?this.last&&t-this.last>9.4:t>=LONG[k]-(k==='exit'?2.6:1.4);if(over&&!this.done){this.done=true;this.ev.push({k:'end'});}if(this.done)this.end+=dt;return this;}
 skip(){if(this.done)return;if(this.k==='stairs'){this.walk=Math.max(this.walk,TURNS*Math.PI*2*STAIR.r);this.turns=TURNS;this.last=this.t-9.4;}else this.t=LONG[this.k]-(this.k==='exit'?2.6:1.4);}
 get view(){return{pos:[this.x,this.h,this.z],yaw:this.yaw+this.dx,pitch:cl(this.pitch+this.dy,-1.5,1.5),roll:this.roll};}
 drain(){const e=this.ev;this.ev=[];return e;}}
// Walking up to a door and through it. from: the player's view. white: what it opens on.
export class Enter{
 constructor(d,view,low){this.t=0;this.a=view;this.done=false;const s=Math.sin(d.a),c=Math.cos(d.a),f=(view.x-d.x)*s+(view.z-d.z)*c>=0?1:-1;this.flip=f<0;const y=f>0?d.a:d.a+Math.PI;this.b={x:d.x+s*f*.95,z:d.z+c*f*.95,yaw:y};this.c={x:d.x+s*f*.18,z:d.z+c*f*.18};this.low=low;}
 step(dt){this.t+=dt;const a=this.a,b=this.b,c=this.c,u=E(this.t,0,1.1),v=E(this.t,1.0,1.9);this.view={x:mix(mix(a.x,b.x,u),c.x,v),z:mix(mix(a.z,b.z,u),c.z,v),h:mix(a.h,this.low?.62:1.62,u),yaw:a.yaw+Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))*u,pitch:mix(a.pitch,0,u)};this.shake=0;this.open=E(this.t,.55,1.35)*99;const o=E(this.t,1.15,1.85);this.veil=this.low?o:0;this.white=this.low?0:o;if(this.t>=2)this.done=true;return this;}
 skip(){this.t=2;}drain(){return[];}}
