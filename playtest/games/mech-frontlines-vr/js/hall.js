// The hangar you start in, the supply console, and the small consoles for pausing and the end of a run.
import{T,V,PI,instance,Model,paint,glow}from'mf/kit.js';
import{Animator}from'mf/anim.js';
import*as D from'mf/data.js';
import{FRAMES,MEGAS,buildMega,gun,pod}from'mf/mechs.js';
import{buildFrame}from'mf/parts.js';
import{MODES}from'mf/modes.js';
import{MAPS}from'mf/city.js';
import{Button,Lever,Label,Panel,part,lit,AMBER,TEAL,RED,BLUE,GREEN,PALE,DIM}from'./ui3d.js';
const byCost=o=>Object.keys(o).sort((a,b)=>o[a].cost-o[b].cost),LIST={frame:byCost(D.FRAMES),weapon:byCost(D.WEAPONS),pod:byCost(D.PODS),mega:byCost(D.MEGAS),mode:Object.keys(MODES),map:Object.keys(MAPS)};
const drop=o=>{o.removeFromParent();o.traverse(q=>{q.geometry?.dispose();});};
// A weapon as a solid model. Returns where its muzzle is.
export function gunModel(id,kind='w'){const m=new Model(.8);m.bone('chest',null,0,0,0);m.bone('foreR',null,0,0,0);m.bone('barrel','foreR',0,0,0);m.on('foreR');const at=(kind==='w'?gun:pod)(m,id);const q=part.skin(m.finish().geo);q.muzzle=V(...(at||[0,0,2]));return q;}

export class Hall{
 constructor(ren,S,cb){this.S=S;this.cb=cb;const s=this.scene=new T.Scene();s.background=new T.Color('#0a0b0d');s.fog=new T.Fog('#0a0b0d',40,190);this.buttons=[];this.levers=[];
  const e=new T.Scene();e.add(new T.Mesh(new T.SphereGeometry(40),new T.ShaderMaterial({side:1,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){vec3 d=normalize(p);vec3 c=mix(vec3(.05,.052,.056),vec3(.16,.165,.17),smoothstep(-.2,.8,d.y));c+=vec3(1.9,1.8,1.6)*smoothstep(.55,.6,d.y)*step(.5,fract(d.x*3./max(d.y,.1)))*step(abs(d.z),.75);c+=vec3(1.1,.62,.25)*smoothstep(.93,.98,dot(d,normalize(vec3(-.9,.2,.3))));gl_FragColor=vec4(c,1.);}'})));const pm=new T.PMREMGenerator(ren);s.environment=this.env=pm.fromScene(e,.02).texture;pm.dispose();
  const A=paint('#3f4a52',.6,.4),Y=paint('#c9922a',.5,.25),big=part(m=>{m.m(paint('#4a4c4f',.75,.2)).box(120,.4,150,{p:[0,-.2,-40],b:0});for(let i=-7;i<8;i++)m.m('dark').box(.08,.01,150,{p:[i*8,.004,-40],b:0});for(let i=0;i<18;i++)m.m('dark').box(120,.01,.08,{p:[0,.005,30-i*8],b:0});
   m.m('steel').cyl(4.6,4.8,.3,{p:[0,.15,0],n:48});m.m(Y).ring(5.3,.35,.03,{p:[0,.02,0],n:48});m.m(A).box(120,80,2,{p:[0,40,-92],b:0});for(let i=-7;i<8;i++)m.m('dark').box(1.8,80,2,{p:[i*9,40,-90],b:0});for(let j=1;j<6;j++){m.m(Y).box(120,.8,1.2,{p:[0,j*13,-88.4],b:0});}
   for(const x of[-34,34]){m.m(A).box(2,40,150,{p:[x,20,-30],b:0});for(let i=0;i<11;i++){const z=22-i*11;m.m('dark').box(1.6,40,1.4,{p:[x*.96,20,z],b:0});m.m(glow('#ffe2b0',1.6)).box(.3,3,.5,{p:[x*.93,9,z],b:0});}m.m(Y).box(1,.5,130,{p:[x*.95,13,-30],b:0});}
   for(let i=0;i<5;i++){m.m('dark').box(68,1.4,1.4,{p:[0,34,10-i*20],b:0});for(const x of[-16,0,16])m.m(glow('#fff0d4',2)).box(7,.3,.8,{p:[x,33.1,10-i*20],b:0});}
   // service gantries beside the mech, and crates
   for(const x of[-7.5,7.5]){m.m(Y).box(.5,9,.5,{p:[x,4.5,-2.5]}).box(.5,9,.5,{p:[x*1.35,4.5,-2.5]});for(let j=1;j<4;j++){m.m('steel').box(3.4,.12,2.2,{p:[x*1.17,j*2.4,-1.6],b:0});m.m(Y).box(3.4,.06,.06,{p:[x*1.17,j*2.4+1,-.5],b:0});}}
   let q=9;const r=()=>(q=q*16807%2147483647)/2147483647;for(let i=0;i<26;i++){const x=(r()<.5?-1:1)*(13+r()*14),z=6-r()*50,w=1.6+r()*2,h=1+r()*1.8;m.m(paint(['#5a4632','#3f4a55','#6a3e22','#4c5340'][r()*4|0],.8,.15)).in([x,h/2,z],[0,r()*.5,0],null,()=>{m.box(w,h,w,{b:.06});m.m('steel').box(w*1.02,.1,w*1.02,{p:[0,h*.3,0],b:0});});}
   // where you stand: a raised operator's stage with a rail
   m.m('dark').box(5,1.1,3.4,{p:[0,.55,9.6],b:.05});m.m('steel').box(4.9,.03,3.3,{p:[0,1.11,9.6],b:0});m.m(Y).box(5.04,.14,.06,{p:[0,1.0,7.9],b:.01});for(const x of[-2.4,2.4]){for(let i=0;i<4;i++)m.m(Y).box(.05,1,.05,{p:[x,1.6,8.1+i*1],b:0});m.m(Y).box(.06,.06,3.2,{p:[x,2.1,9.6],b:.01});}},3);big.receiveShadow=true;big.castShadow=false;s.add(big);
  const spot=(c,i,x,y,z,tx,ty,tz,a,sh)=>{const l=new T.SpotLight(c,i,0,a,.6,1.6);l.position.set(x,y,z);l.target.position.set(tx,ty,tz);if(sh){l.castShadow=true;l.shadow.mapSize.set(1024,1024);l.shadow.normalBias=.04;l.shadow.camera.near=3;}s.add(l,l.target);};spot('#ffe7c4',640,-8,18,14,0,2.5,0,.5,1);spot('#7fb4ff',380,13,12,-10,0,3,0,.6);spot('#ffd9a8',13000,-26,30,-12,0,24,-62,.9);spot('#6fb0ff',9000,30,46,-40,0,28,-62,.9);s.add(new T.HemisphereLight('#a8b4c4','#5a4c3c',.7));
  const t=new Label('Mech',1.15,PALE,{d:.4,px:34}),u=new Label('Frontlines',1.15,AMBER,{d:.4,px:34});t.position.set(-5.35,11.6,-6);u.position.set(1.95,11.6,-6);s.add(t,u);
  this.seat=V(0,1.12,9.6);const con=this.con=new T.Group();con.position.copy(this.seat);s.add(con);this.L=new Panel(-.6,1.1,-.42,.82,.62,.56,.42);this.C=new Panel(0,1.06,-.68,0,.62,.7,.42);this.R=new Panel(.6,1.1,-.42,-.82,.62,.56,.42);con.add(this.L,this.C,this.R);
  con.add(part(m=>{m.m('gun');for(const[x,z,r]of[[-.62,-.46,.82],[0,-.74,0],[.62,-.46,-.82]])m.in([x,0,z],[0,r,0],null,()=>{m.m('gun').box(.3,.9,.16,{p:[0,.45,-.02],b:.02});m.m('dark').box(.44,.05,.3,{p:[0,.025,0],b:.01});m.m('hazard').box(.31,.03,.165,{p:[0,.8,-.02],b:0});});}));
  const B=(P,o,x,y)=>{const b=P.put(new Button({sound:on=>cb.sound(on),...o}),x,y);this.buttons.push(b);return b;};
  this.sel={};const pick=(P,key,title,y,data)=>{P.label(title,0,y+.058,.0125,AMBER);const q={n:P.label('',0,y+.02,.024,PALE,{max:.34,px:24}),d:P.label('',0,y-.014,.0125,PALE,{max:.35})};B(P,{text:'<',th:.032,w:.056,h:.064},-.225,y+.006).fire=()=>this.step(key,-1);B(P,{text:'>',th:.032,w:.056,h:.064},.225,y+.006).fire=()=>this.step(key,1);this.sel[key]=q;q.data=data;};
  pick(this.L,'frame','Your mech',.125,k=>[D.FRAMES[k].n,D.FRAMES[k].role]);pick(this.L,'weapon','Weapon',-.005,k=>[D.WEAPONS[k].n,D.WEAPONS[k].tag]);this.L.label('How you play',0,-.072,.0125,AMBER);this.views=[['cockpit','Cockpit',-.125],['body','Be the mech',.125]].map(([v,t,x])=>{const b=B(this.L,{text:t,th:.018,w:.2,h:.05,c:TEAL},x,-.123);b.fire=()=>{S.view=v;this.changed('view');};return[v,b];});this.how=this.L.label('',0,-.18,.0125,PALE,{max:.5});
  pick(this.R,'pod','Shoulder weapon',.125,k=>[D.PODS[k].n,D.PODS[k].tag]);pick(this.R,'mega','Mega Mech',-.005,k=>[D.MEGAS[k].n,`${D.MEGAS[k].role}, ${Math.round(D.MEGAS[k].h)} metres`]);this.turnB=B(this.R,{text:'Turn',th:.015,w:.1,h:.046,c:'#d8d2c0'},-.18,-.14);this.turnL=this.R.label('',-.18,-.187,.011,PALE);this.turnB.fire=()=>{S.snap=!S.snap;this.changed('set');};this.vigB=B(this.R,{text:'Tunnel',th:.015,w:.1,h:.046,c:'#d8d2c0'},-.055,-.14);this.vigL=this.R.label('',-.055,-.187,.011,PALE);this.vigB.fire=()=>{S.vig=!S.vig;this.changed('set');};this.qB=B(this.R,{text:'Shadows',th:.015,w:.1,h:.046,c:'#d8d2c0'},.07,-.14);this.qL=this.R.label('',.07,-.187,.011,PALE);this.qB.fire=()=>{S.sh=!S.sh;this.changed('set');};B(this.R,{icon:'target',w:.05,h:.046,c:'#d8d2c0',name3:'Recentre',fire:()=>cb.recentre()},.19,-.14);
  // maps as picture keys
  const tl=new T.TextureLoader();this.maps=LIST.map.map((k,i)=>{const t=tl.load(`img/${k}.webp`);t.colorSpace=T.SRGBColorSpace;const b=B(this.C,{w:.08,h:.06,d:.022,c:AMBER,pic:t},-.276+i*.092,.16);b.fire=()=>{S.map=k;this.changed('map');};return[k,b];});this.mapL=this.C.label('',0,.235,.026,PALE,{max:.5,d:.012});this.C.label('Mode',-.215,.066,.0125,AMBER);
  const mo=this.sel.mode={n:this.C.label('',-.215,.028,.02,PALE,{max:.16}),d:this.C.label('',-.215,-.187,.0,PALE),data:k=>[MODES[k].n,'']};B(this.C,{text:'<',th:.026,w:.05,h:.05},-.27,-.03).fire=()=>this.step('mode',-1);B(this.C,{text:'>',th:.026,w:.05,h:.05},-.16,-.03).fire=()=>this.step('mode',1);
  this.C.label('Difficulty',.215,.066,.0125,AMBER);this.diffs=D.DIFFS.map((d,i)=>{const b=B(this.C,{text:d.n,th:.015,w:.15,h:.042,c:[GREEN,AMBER,RED][i]},.215,.018-i*.06);b.fire=()=>{S.diff=i;this.changed('diff');};return b;});
  const lv=this.lever=new Lever({fire:()=>cb.deploy()});lv.position.set(0,-.1,.02);lv.rotation.x=PI/2-.62+.25;this.C.add(lv);this.levers.push(lv);const dl=new Label('Deploy',.022,'#1a0d08',{e:0,d:.006});lv.arm.add(dl.at(0,lv.len+.007,.0215));
  this.holo=new T.Group();con.add(this.holo);this.want={};for(const k of['frame','weapon','pod','mega','mode','map','diff','view','set'])this.changed(k,1);}
 step(k,d){const L=LIST[k];this.S[k]=L[(L.indexOf(this.S[k])+d+L.length)%L.length];this.changed(k);}
 changed(k,first){const S=this.S,q=this.sel[k];if(q){const[a,b]=q.data(S[k]);q.n.text(a);if(b)q.d.text(b);}if(k==='view'){for(const[v,b]of this.views)b.lamp=v===S.view?1:0;this.how.text(S.view==='body'?'Your hands are its hands, at its real size':'You sit inside and work the controls');}if(k==='map'){for(const[i,b]of this.maps)b.lamp=i===S.map?1:0;this.mapL.text(MAPS[S.map].name);}if(k==='diff')this.diffs.forEach((b,i)=>b.lamp=i===S.diff?1:0);if(k==='set'){this.turnL.text(S.snap?'In steps':'Smooth');this.vigL.text(S.vig?'On':'Off');this.qL.text(S.sh?'On':'Off');this.turnB.lamp=S.snap?1:0;this.vigB.lamp=S.vig?1:0;this.qB.lamp=S.sh?1:0;}
  if(['frame','weapon','pod'].includes(k))this.want.f=first?0:.25;if(k==='weapon'||k==='pod')this.want[k]=first?0:.05;if(k==='mega')this.want.m=first?0:.3;this.cb.save();}
 build(k){const S=this.S,sw=(n,i,M,A)=>{if(this[n]){this[n].root.removeFromParent();this[n].mesh.geometry.dispose();this[n].mesh.material.dispose();}this[n]=i;i.an=new Animator(i,M.R,A);this.scene.add(i.root);};
  if(k==='f'){const w=S.frame==='wisp',M=buildFrame(S.frame,S.weapon,S.pod,{on:{},own:{}});sw('mech',instance(M,{scale:w?1.4:.33}),M,M.anim);this.mech.root.position.set(0,w?1.14:.3,w?6.3:0);if(w)this.mech.root.position.y=.3;this.mech.root.rotation.y=.35;}
  else if(k==='m'){const M=buildMega(S.mega);sw('mm',instance(M,{scale:.3}),M,MEGAS[S.mega].anim);this.mm.root.scale.setScalar(MEGAS[S.mega].scale);this.mm.root.position.set(0,0,-62);}
  else{const o=this['h'+k];if(o)drop(o);const g=this['h'+k]=gunModel(S[k],k==='weapon'?'w':'p'),s=k==='weapon'?.11:.16;g.scale.setScalar(s);g.geometry.computeBoundingBox();const c=g.geometry.boundingBox.getCenter(V());g.geometry.translate(-c.x,-c.y,-c.z);g.position.set(k==='weapon'?-.86:.86,1.55,-.72);this.holo.add(g);}}
 update(dt){for(const k in this.want)if(this.want[k]!==null&&(this.want[k]-=dt)<=0){this.want[k]=null;this.build(k);}this.mech?.an.update(dt,{});this.mm?.an.update(dt,{});if(this.mech)this.mech.root.rotation.y+=dt*.14;for(const k of['hweapon','hpod'])if(this[k])this[k].rotation.y+=dt*.7;}
}

// A free-standing console: rows of labelled buttons on one slab.
export class Console extends T.Group{
 constructor(cb,W,H,o={}){super();this.cb=cb;this.P=new Panel(0,o.y??-.38,o.z??-.58,0,o.tilt??.62,W,H);this.add(this.P);this.buttons=[];this.levers=[];}
 b(o,x,y){const b=this.P.put(new Button({sound:on=>this.cb.sound(on),...o}),x,y);this.buttons.push(b);return b;}
}
const fmt=n=>Math.floor(n).toLocaleString('en-US');
export const fcost=(G,k)=>Math.round(D.FIELD[k].cost*D.FIELD[k].up**(G.buffs[k]||0)/10)*10;
export class Shop extends Console{
 constructor(cb){super(cb,1.06,.5,{y:-.42,z:-.62});const P=this.P;P.label('Supply helicopter',-.38,.222,.018,AMBER);this.cash=P.label('$0',.42,.222,.022,GREEN);this.it={};Object.entries(D.FIELD).forEach(([k,f],i)=>{const x=-.37+(i%6)*.148,y=.125-(i/6|0)*.19,b=this.b({icon:f.ic,w:.082,h:.07,name3:f.n,nw:.138,c:{fix:GREEN,hit:RED,run:BLUE}[f.g],fire:()=>this.buy(k)},x,y),c=P.label('',x,y-.086,.0165,GREEN);this.it[k]={b,c,d:f.d};});this.tip=P.label('',.03,.222,.0175,PALE,{max:.52});const go=this.b({text:'Next wave',th:.022,w:.2,h:.05,c:AMBER,fire:()=>cb.leave(true)},.13,-.213);go.lamp=.6;this.b({text:'Step outside',th:.016,w:.17,h:.05,c:'#d8d2c0',fire:()=>cb.leave(false)},-.1,-.213);}
 // what you point at explains itself in one readable line
 hint(){let t='Point at an item',m=.2;for(const k in this.it){const q=this.it[k];if(q.b.hover>m){m=q.b.hover;t=q.d;}}this.tip.text(t);}
 open(G){this.G=G;this.draw();}
 buy(k){const G=this.G,F=D.FIELD[k],c=fcost(G,k),p=G.p,b=p.mega||p;G.money-=c;G.buffs[k]=(G.buffs[k]||0)+1;G.snd.play('buy');G.snd.play('cash');if(k==='repair'){G.relay?.heal(.4);b.hp=Math.min(b.max,b.hp+b.max*.5);G.snd.play('heal');}if(k==='plate'){p.hp+=p.base*.18;p.max+=p.base*.18;}if(k==='buddy')G.drone(p.pos.clone().add(V(0,p.h+2,0)),1e9,0,1.2);this.draw();}
 draw(){const G=this.G,b=G.p.mega||G.p;this.cash.text('$'+fmt(G.money));for(const k in this.it){const F=D.FIELD[k],q=this.it[k],mx=F.max&&(G.buffs[k]||0)>=F.max,full=k==='repair'&&b.hp>=b.max&&!(G.relay&&G.relay.hp<G.relay.max),c=fcost(G,k);q.b.on=!mx&&!full&&G.money>=c;q.b.lamp=q.b.on?.35:0;q.c.text(mx?'Maxed':full?'Full':'$'+fmt(c)).color(q.b.on?GREEN:DIM);}}
}
