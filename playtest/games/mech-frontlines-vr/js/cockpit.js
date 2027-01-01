// What surrounds the pilot: a solid cockpit for the big machines, a wrist rig for the human-sized one.
import{T,V,PI,clamp,paint,glow}from'mf/kit.js';
import*as D from'mf/data.js';
import{SK}from'mf/skills.js';
import{megaCall}from'mf/game.js';
import{Button,Blocks,Label,Panel,Stick,part,lit,AMBER,TEAL,RED,BLUE,GREEN,PALE}from'./ui3d.js';
const fmt=n=>Math.floor(n).toLocaleString('en-US'),ck=t=>`${Math.floor(t/60)}:${String(Math.floor(t%60)).padStart(2,'0')}`,IN=['abil','kQ','kR','kZ','kX'],CD=['abil','Q','R','Z','X'],MC=['e','q','r','z','x'],q1=new T.Quaternion(),m1=new T.Matrix4(),p1=V(),s1=V(),col=new T.Color(),UPY=V(0,1,0);
// A square strut between two points.
const strut=(m,a,b,w,d=w,o={})=>{const A=V(...a),d0=V(...b).sub(A),l=d0.length(),e=new T.Euler().setFromQuaternion(q1.setFromUnitVectors(UPY,d0.normalize()));m.in(a,[e.x,e.y,e.z],null,()=>m.box(w,l,d,{p:[0,l/2,0],b:Math.min(w,d)*.18,...o}));};

// A little model of the battlefield: ruins as blocks, enemies as lights, you in the middle.
export class Radar extends T.Group{
 constructor(r=.15){super();this.r=r;this.add(part(m=>{m.m('dark').cyl(r*1.16,r*1.06,.03,{p:[0,-.018,0],n:36});m.m('black').cyl(r,r,.004,{p:[0,-.001,0],n:36});m.m('steel').ring(r*1.1,r*.06,.014,{n:40});}));
  for(const k of[.34,.67,1]){const g=new T.Mesh(new T.TorusGeometry(r*k*.985,.0011,6,48),lit(TEAL,.5));g.rotation.x=PI/2;g.position.y=.004;this.add(g);}
  this.w=new T.Group();this.w.position.y=.005;this.add(this.w);const mk=(n,c,o)=>{const q=new T.InstancedMesh(new T.BoxGeometry(1,1,1).translate(0,.5,0),new T.MeshBasicMaterial({color:c,...o}),n);q.frustumCulled=false;q.count=0;this.w.add(q);return q;};
  this.b=mk(160,'#1f8f82',{transparent:true,opacity:.42,depthWrite:false});this.e=mk(80,'#ffffff');this.me=new T.Mesh(new T.ConeGeometry(r*.045,r*.13,4),lit(PALE,.9));this.me.rotation.x=-PI/2;this.me.position.y=r*.05;this.add(this.me);}
 update(G,yaw){const o=G.me.pos,k=this.r/125,S=(x,y,z,a,b,c,M,i)=>{M.setMatrixAt(i,m1.compose(p1.set(x*k,y*k,z*k),q1.identity(),s1.set(a*k,b*k,c*k)));};this.w.rotation.y=PI-yaw;let n=0;
  for(const s of G.city.solids){if(s.dead||n>=160)continue;const x=s.x-o.x,z=s.z-o.z;if(Math.hypot(x,z)+Math.min(s.hx,s.hz)>123)continue;S(x,0,z,s.hx*2,Math.min(s.h,50),s.hz*2,this.b,n++);}this.b.count=n;this.b.instanceMatrix.needsUpdate=true;n=0;
  const dot=(p,y,sz,c)=>{const x=p.x-o.x,z=p.z-o.z,l=Math.hypot(x,z),q=l>118?118/l:1;if(n>=80)return;S(x*q,y,z*q,sz,sz*1.3,sz,this.e,n);this.e.setColorAt(n++,col.set(c));};
  for(const e of G.foes)if(!e.dead&&!e.hide)dot(e.pos,e.pos.y,Math.max(4.5,e.s*1.2),e.boss?'#ff2a14':e.fuse?'#c26bff':'#ffa030');if(G.heli)dot(G.heli.root.position,2,11,'#58ff80');if(G.relay)dot(p1.set(0,0,0).clone(),0,9,'#58b8ff');this.e.count=n;this.e.instanceMatrix.needsUpdate=true;if(this.e.instanceColor)this.e.instanceColor.needsUpdate=true;}
}

// Shared by both: health, energy, money, ability buttons, the Mega Mech button.
class Board extends T.Group{
 constructor(cb){super();this.cb=cb;this.buttons=[];this.ab=[];this.t=0;}
 b(o,parent,x,y){const b=new Button({...o,sound:on=>this.cb.sound(on)});b.position.set(x,y,0);parent.add(b);this.buttons.push(b);return b;}
 abilities(G,parent,spots,o={}){for(const q of this.ab){parent.remove(q.b);this.buttons.splice(this.buttons.indexOf(q.b),1);}this.ab=[];const m=G.p.mega,L=m?m.B.k.slice(2).map((n,i)=>({n,ic:m.B.ks[i+2],i})):G.p.F.kit.map((id,i)=>({n:SK[id].n,ic:SK[id].ic,id,i}));
  L.forEach((a,k)=>{if(!spots[k])return;const b=this.b({icon:a.ic,c:m?BLUE:AMBER,name3:o.bare?'':a.n,nw:o.nw,w:o.s||.062,h:o.s||.062,fire:()=>this.cb.press(IN[a.i])},parent,...spots[k]);this.ab.push({b,a,max:1});});}
 common(G,dt){const p=G.p,m=p.mega;for(const q of this.ab){const cd=Math.max(0,m?m.cd[MC[q.a.i]]||0:p.cd[CD[q.a.i]]||0);q.max=cd>0?Math.max(q.max,cd):.1;q.b.ready=cd>.05?1-clamp(cd/q.max):1;q.b.on=cd<=.05;q.b.lamp=cd<=.05?.45:0;}
  if(this.mega){const k=G.save.mega,c=k?G.freeMega?0:megaCall(G,k):1e9,ok=!m&&!G.cine&&G.state!=='shop'&&G.money>=c;this.mega.ready=m?clamp(m.time/(m.time0||1)):clamp(c?G.money/c:1);this.mega.on=ok;this.mega.lamp=ok?.5+.5*Math.sin(performance.now()/160):0;this.megaL?.text(m?`${Math.ceil(m.time)}s left`:k?G.state==='shop'?'After the supply stop':ok?'Push to climb in':`$${fmt(Math.min(G.money,c))} of $${fmt(c)}`:'Buy one in the hangar');}}
}

export class Cockpit extends Board{
 constructor(G,pal,cb){super(cb);const m0=G.p.mega,A=paint(pal.a,.5,.35),B=paint(pal.b,.55,.45),Gw=glow(pal.g,1.5);this.hull=m0||G.p;
  // the shell: open to the front and both sides so the real arms of the machine show outside
  this.add(part(m=>{// the floor is open: a rim, two thin ribs and a lit edge
   for(const s of[-1,1]){m.m('dark').box(.07,.05,2.05,{p:[s*.84,-1.27,-.12],b:.01});m.m(Gw).box(.01,.006,1.9,{p:[s*.8,-1.242,-.12],b:0});}for(const z of[-1.13,-.42,.3])m.m('dark').box(1.7,.03,.035,{p:[0,-1.27,z],b:.006});
   m.m(B).box(1.62,.1,.3,{p:[0,-.69,-1.0],b:.03});for(const s of[-1,1])strut(m,[s*.8,-1.26,-1.1],[s*.8,-.7,-1.0],.05);m.m(A).box(1.66,.06,.34,{p:[0,-.62,-1.0],r:[.16,0,0],b:.02});m.m('hazard').box(1.6,.012,.02,{p:[0,-.584,-.84],b:0});
   for(const s of[-1,1]){m.m(B);strut(m,[s*.84,-1.26,.55],[s*.84,-.66,.5],.05);strut(m,[s*.84,-1.26,-.35],[s*.84,-.66,-.35],.035);m.m(A).box(.13,.07,1.62,{p:[s*.83,-.62,-.1],b:.02});m.m(A);strut(m,[s*.8,-.62,-1.0],[s*.56,.62,-.62],.055,.08);m.m('dark');strut(m,[s*.775,-.6,-.965],[s*.535,.62,-.585],.03,.03);m.m(A);strut(m,[s*.84,-.62,.42],[s*.58,.62,.36],.07,.12);strut(m,[s*.56,.62,-.64],[s*.58,.62,.5],.07,.07);m.m(Gw).box(.012,.012,.8,{p:[s*.535,.585,-.12],b:0});m.m('rubber').tube([[s*.77,-.55,.35],[s*.74,-.1,.4],[s*.6,.5,.4]],.016,{k:16,n:7,rib:1});m.m('gun').box(.2,.1,.5,{p:[s*.66,-.72,-.1],b:.02});
    for(let i=0;i<3;i++)m.m(i?'steel':'brass').cyl(.008,.008,.1,{p:[s*.8,-.53,.0+i*.06],n:8});}
   m.m(A).box(1.2,.07,.09,{p:[0,.63,-.63],b:.02});m.m(B).box(1.2,.05,.34,{p:[0,.66,-.44],b:.02});m.m(B).box(1.18,.06,.7,{p:[0,.67,.18],b:.02});m.m('dark').box(1.7,1.9,.08,{p:[0,-.3,.68],b:.02});
   for(const s of[-1,1]){m.m('gun').box(.3,1.1,.1,{p:[s*.55,-.1,.62],b:.03});m.m('steel').box(.24,.02,.02,{p:[s*.55,.2,.565],b:0}).box(.24,.02,.02,{p:[s*.55,-.1,.565],b:0});}
   // seat behind you
   m.m('rubber').box(.5,.09,.46,{p:[0,-.86,.3],b:.03});m.m('black').box(.46,.8,.1,{p:[0,-.42,.55],r:[-.1,0,0],b:.03});m.m(A).box(.3,.16,.08,{p:[0,.04,.58],b:.03});m.m('dark').box(.3,.32,.36,{p:[0,-1.06,.32],b:.03});},.5));
  const C='#3a4046';this.L=new Panel(-.4,-.47,-.56,.5,.95,.4,.25,{c:C});this.R=new Panel(.4,-.47,-.56,-.5,.95,.4,.25,{c:C});this.F=new Panel(0,-.3,-.9,0,.3,.78,.17,{c:C});this.O=new Panel(0,.5,-.5,0,-.85,.36,.13,{c:C});this.add(this.L,this.R,this.F,this.O);
  this.add(part(m=>{m.m('gun');strut(m,[-.4,-.5,-.6],[-.5,-.72,-.9],.05);strut(m,[.4,-.5,-.6],[.5,-.72,-.9],.05);strut(m,[0,-.58,-.56],[0,-.72,-.85],.07);for(const s of[-1,1])strut(m,[s*.3,-.34,-.94],[s*.34,-.62,-.98],.04);}));
  this.radar=new Radar(.155);this.radar.position.set(0,-.53,-.56);this.radar.rotation.x=.3;this.add(this.radar);
  // health and energy are rows of blocks; the number is solid lettering
  const F=this.F;this.hp=new Blocks(20,.0135,.03,.012,.0035,{row:1});F.add(this.hp);this.hp.position.set(-.13,.045,.006);this.en=new Blocks(20,.0135,.014,.01,.0035,{row:1});F.add(this.en);this.en.position.set(-.13,.008,.005);
  this.hpN=F.label('',0,.045,.034,PALE,{left:-.365,px:24});F.label('Hull',0,.006,.014,AMBER,{left:-.363});this.wv=F.label('',0,-.045,.024,PALE,{left:-.363,px:24});this.lf=F.label('',0,-.045,.018,AMBER,{left:.0});this.sc=F.label('',.28,.045,.016,TEAL,{max:.13});this.ob=F.label('',.28,-.012,.02,BLUE,{max:.18});this.obB=new Blocks(12,.0105,.012,.008,.003,{row:1});F.add(this.obB);this.obB.position.set(.206,-.045,.004);this.obB.visible=!!G.relay;
  // right: money, shoulder weapon, the Mega Mech
  const R=this.R;this.cash=R.label('$0',-.095,.09,.022,GREEN);this.mega=this.b({...(G.save.mega?{pic:['m',G.save.mega]}:{icon:'mega'}),c:RED,w:.115,h:.115,d:.036,ink:'#fff2d8',fire:()=>this.cb.mega()},R,.095,.018);this.megaL=R.label('',.095,-.085,.0115,PALE,{max:.17});this.pod=this.b({icon:m0?m0.B.ks[1]:'pod',c:TEAL,name3:m0?m0.B.k[1]:D.PODS[G.p.pid].n,nw:.13,fire:()=>this.cb.press('alt')},R,-.095,.006);
  this.abilities(G,this.L,[[.12,.055],[.0,.055],[-.12,.055],[.06,-.055],[-.06,-.055]],{nw:.105,s:.054});
  this.b({icon:'clock',text:'',c:'#d8d2c0',w:.05,h:.05,name3:'Pause',fire:()=>this.cb.pause()},this.O,-.07,.012);this.b({icon:'target',c:'#d8d2c0',w:.05,h:.05,name3:'Recentre',fire:()=>this.cb.recentre()},this.O,.07,.012);
  this.SL=new Stick();this.SR=new Stick();this.SL.position.set(-.3,-.66,-.3);this.SR.position.set(.3,-.66,-.3);this.add(this.SL,this.SR);
  this.lamp=new T.PointLight(pal.g,.35,1.6,1.6);this.lamp.position.set(0,.45,-.2);this.add(this.lamp);this.alarm=new T.Mesh(new T.BoxGeometry(1.1,.016,.016),lit(RED,.02).clone());this.alarm.material.color.set('#3a0f0a');this.alarm.position.set(0,.585,-.655);this.add(this.alarm);}
 update(G,dt,yaw,st){const p=G.p,m=p.mega,b=m||p;this.common(G,dt);const f=clamp(b.hp/b.max);this.hp.set(f,f<.3?RED:f<.6?AMBER:GREEN);this.en.set(m?clamp(m.time/(m.time0||1)):clamp(p.energy/p.en),BLUE);if((this.tt=(this.tt||0)-dt)<=0){this.tt=.1;this.hpN.text(fmt(Math.max(0,Math.ceil(b.hp))));
  this.cash.text('$'+fmt(G.money));this.sc.text(fmt(G.earned.scrap)+' Scrap');this.wv.text(G.state==='shop'?'Supply stop':G.wave?(G.mode==='rush'?'Fight ':G.endless&&G.mode!=='siege'?'Endless ':'Wave ')+G.wave:'Get ready');if(G.relay){const r=G.relay,f=clamp(r.hp/r.max);this.ob.text('Relay').color(f<.35?RED:BLUE);this.obB.set(f,f<.35?RED:BLUE);}else if(G.clock!==undefined)this.ob.text(ck(G.clock)).color(G.clock<15?RED:PALE);this.lf.text(G.state==='shop'?'Walk up the ramp':G.state==='rest'?`Next in ${Math.max(0,Math.ceil(G.rest))}`:`${G.queue.length+G.foes.filter(e=>!e.dead).length} left`);}
  const c=Math.max(0,m?m.cd.b||0:p.cd.pod);this.podM=c>0?Math.max(this.podM||0,c):.1;this.pod.ready=1-clamp(c/this.podM);this.pod.on=c<=0;this.pod.lamp=c<=0?.45:0;
  if((this.t-=dt)<=0){this.t=.05;this.radar.update(G,yaw);}this.SL.tick(dt,st.lx,st.ly);this.SR.tick(dt,st.rx,st.ry);const warn=f<.3||G.hurtT>.25;this.alarm.material.emissiveIntensity=warn?.6+Math.sin(performance.now()/70)*.6:.03;
  // the cabin rattles, your view does not
  const k=Math.min(1,G.fx.shake)*.008,t=G.t;this.children[0].position.set(Math.sin(t*61)*k,Math.sin(t*73)*k,0);}
}

// Strapped to the left forearm when you are the machine.
export class Wrist extends Board{
 constructor(G,pal,cb){super(cb);this.rotation.order='YXZ';this.scale.setScalar(1.22);const P=this.P=new Panel(0,.055,.165,0,PI/2-.12,.16,.25,{c:'#343a40'});this.add(P);this.add(part(m=>{m.m('gun').box(.085,.07,.2,{p:[0,.005,.15],b:.02});m.m(paint(pal.a,.5,.35)).box(.1,.03,.16,{p:[0,.017,.15],b:.01});for(const z of[.08,.22])m.m('rubber').box(.1,.085,.02,{p:[0,0,z],b:.008});}));
  this.hp=new Blocks(12,.0085,.016,.008,.0025,{row:1});P.add(this.hp);this.hp.position.set(-.061,.105,.004);this.en=new Blocks(12,.0085,.008,.006,.0025,{row:1});P.add(this.en);this.en.position.set(-.061,.089,.004);this.cash=P.label('$0',0,-.112,.0105,GREEN,{max:.13});
  const r=this.radar=new Radar(.046);r.position.set(0,.031,.004);r.rotation.x=PI/2;P.add(r);this.mega=this.b({icon:'mega',c:RED,w:.038,h:.034,d:.016,ink:'#fff2d8',fire:()=>cb.mega()},P,0,-.084);this.abilities(G,P,[[-.052,-.084],[.052,-.084],[-.052,-.045],[.052,-.045],[0,-.045]],{s:.03,bare:1});
  this.b({icon:'clock',c:'#d8d2c0',w:.027,h:.027,d:.012,fire:()=>cb.pause()},P,.0625,.066);}
 update(G,dt,yaw){const p=G.p,m=p.mega,b=m||p,f=clamp(b.hp/b.max);this.common(G,dt);this.hp.set(f,f<.3?RED:f<.6?AMBER:GREEN);this.en.set(m?clamp(m.time/(m.time0||1)):p.energy/p.en,BLUE);if((this.tt=(this.tt||0)-dt)<=0){this.tt=.1;this.cash.text('$'+fmt(G.money)+'  '+(G.state==='fight'?`${G.queue.length+G.foes.filter(e=>!e.dead).length} left`:G.state==='shop'?'Supply stop':'Wave '+(G.wave+1))+(G.relay?`  Relay ${Math.round(clamp(G.relay.hp/G.relay.max)*100)}%`:G.clock!==undefined?'  '+ck(G.clock):''));}if((this.t-=dt)<=0){this.t=.05;this.radar.update(G,yaw);}}
}
