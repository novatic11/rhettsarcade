// Mech Frontlines VR: headset, hands, where you sit, and the flow between hangar, fight and supply helicopter.
import{T,V,PI,clamp,lerp,damp,smooth,screens,dirt,skinMaterial,paint,glow}from'mf/kit.js';
import*as D from'mf/data.js';
import{FRAMES,MEGAS}from'mf/mechs.js';
import{Game,rage}from'mf/game.js';
import{MAPS}from'mf/city.js';
import{MODES}from'mf/modes.js';
import{FX}from'mf/fx.js';
import{Sound}from'mf/sound.js';
import{buildCabin}from'mf/heli.js';
import{Button,Label,Lever,part,textGeo,lit,AMBER,TEAL,RED,BLUE,GREEN,PALE}from'./ui3d.js';
import{Cockpit,Wrist}from'./cockpit.js';
import{Hall,Shop,Console,gunModel}from'./hall.js';
const $=q=>document.querySelector(q),fmt=n=>Math.floor(n).toLocaleString('en-US'),v1=V(),v2=V(),v3=V(),q1=new T.Quaternion(),q2=new T.Quaternion(),m1=new T.Matrix4(),UP=V(0,1,0);

// ---------- picture: the flat game grades its image in a last pass; a headset can't afford one, so every material grades itself ----------
T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }','vec3 CustomToneMapping( vec3 color ) { vec3 x=color*1.18;x=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);x=max(mix(vec3(dot(x,vec3(.3,.59,.11))),x,1.1),0.);return mix(x,x*x*(3.-2.*x),.22); }');
T.ShaderMaterial.prototype.onBeforeCompile=function(s){if(s.fragmentShader.includes('tonemapping_fragment'))return;const P='gl_FragColor=vec4(c.rgb*mix(q.r,1.,d)*a,a*(1.-d));';
 if(s.fragmentShader.includes(P)){s.fragmentShader=s.fragmentShader.replace(P,'float nz=1./gl_FragCoord.w,af=a*mix(smoothstep(1.,7.,nz),smoothstep(.1,.5,nz),d);gl_FragColor=vec4(c.rgb*mix(q.r,1.,d),1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\ngl_FragColor=vec4(gl_FragColor.rgb*af,af*(1.-d));');return;}
 s.fragmentShader=s.fragmentShader.replace(/}\s*$/,'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}');};
const ren=new T.WebGLRenderer({canvas:$('#c'),antialias:true,powerPreference:'high-performance'});ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFShadowMap;ren.toneMapping=T.CustomToneMapping;ren.xr.enabled=true;ren.xr.setReferenceSpaceType('local-floor');
const cam=new T.PerspectiveCamera(72,1,.05,1200),rig=new T.Group(),sight=new T.PerspectiveCamera(60,1,.1,900),snd=new Sound();rig.add(cam);
const resize=()=>{if(ren.xr.isPresenting)return;ren.setPixelRatio(Math.min(devicePixelRatio||1,1.5));ren.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();};addEventListener('resize',resize);

// ---------- what is remembered ----------
const KEY='mech-frontlines-vr-v1',S={frame:'starter',weapon:'cannon',pod:'missiles',mega:'colossus',mode:'front',map:'downtown',diff:0,snap:false,vig:true,sh:!/OculusBrowser|Quest|Pico/i.test(navigator.userAgent)};try{const s=JSON.parse(localStorage.getItem(KEY))||{};for(const k in S)if(typeof s[k]===typeof S[k])S[k]=s[k];}catch{}for(const[k,o,d]of[['frame',D.FRAMES,'starter'],['weapon',D.WEAPONS,'cannon'],['pod',D.PODS,'missiles'],['mega',D.MEGAS,'colossus'],['mode',MODES,'front'],['map',MAPS,'downtown'],['diff',D.DIFFS,0]])if(!o[S[k]])S[k]=d;
const store=()=>{try{localStorage.setItem(KEY,JSON.stringify(S));}catch{}};

// ---------- state ----------
let mode='hall',paused=false,G=null,scene=null,fx=null,hall,cabin=null,shop=null,board=null,hero=false,last=0,clock=0,yaw=PI,seatY=0,pilot=null,turnHeld=false,eye=V(),desk={yaw:0,pitch:0,mx:0,my:0},headOff=V(),calib=false,calT=0;
const xr=()=>ren.xr.isPresenting,I0={x:0,z:0,turn:0,fire:0,alt:0,jump:0,dash:0},press={};

// ---------- hands ----------
const glove=(s,pal,claw)=>part(m=>{const A=paint(pal,.55,.3),K=s;m.m('rubber').box(.07,.03,.085,{p:[0,-.02,.07],b:.01});m.m(A).box(.062,.014,.07,{p:[0,-.002,.072],b:.005});m.m('gun').box(.06,.045,.05,{p:[0,-.018,.135],b:.012});m.m(A).box(.07,.05,.03,{p:[0,-.018,.17],b:.008});
  m.m('rubber').box(.016,.017,.046,{p:[-K*.022,-.014,.012],b:.005}).box(.0145,.015,.036,{p:[-K*.022,-.015,-.026],b:.005});m.m(A).box(.017,.005,.03,{p:[-K*.022,-.004,.012],b:.002});
  for(let i=0;i<3;i++){const x=K*(-.003+i*.0175);m.m('rubber').box(.0155,.018,.034,{p:[x,-.018,.018],b:.005}).box(.015,.03,.016,{p:[x,-.034,.004],b:.005}).box(.0145,.015,.03,{p:[x,-.046,.02],b:.005});m.m(A).box(.016,.005,.024,{p:[x,-.007,.018],b:.002});}
  m.m('rubber').in([-K*.042,-.025,.05],[0,K*.5,0],null,()=>m.box(.017,.018,.046,{b:.006}).box(.015,.016,.026,{p:[K*.004,0,-.034],b:.005}));
  if(claw){m.m('steel').rod('z',.017,.1,{p:[0,.026,.06],n:14});m.m('dark').ring(.021,.006,.02,{p:[0,.026,.03],r:[PI/2,0,0],n:14});for(let i=0;i<3;i++){const a=i*2.094+PI/2;m.m('chrome').in([Math.cos(a)*.014,.026+Math.sin(a)*.014,-.0],[0,0,a],null,()=>m.box(.008,.006,.045,{b:.002}));}m.m(glow('#5ce6ff',2)).rod('z',.006,.012,{p:[0,.026,.004],n:10});}},.1);
class Hand{
 constructor(s){this.side=s;this.key=s>0?'R':'L';this.o=new T.Group();rig.add(this.o);this.pos=V();this.dir=V(0,0,-1);this.at=V();this.q=new T.Quaternion();this.ax=[0,0];this.b={};this.src=null;this.on=false;this.trig=0;this.squeeze=false;this.grabbed=null;this.beam=new T.Mesh(new T.BoxGeometry(.0025,.0025,1).translate(0,0,-.5),new T.MeshBasicMaterial({color:AMBER,transparent:true,opacity:.75}));this.beam.visible=false;this.o.add(this.beam);this.dot=new T.Mesh(new T.BoxGeometry(.012,.012,.012),lit(AMBER,1));this.dot.visible=false;rig.add(this.dot);this.skin('#3f4a52');}
 skin(c,claw,g){if(this.m){this.m.removeFromParent();this.m.geometry.dispose();}if(this.g){this.g.removeFromParent();this.g.geometry.dispose();this.g=null;}this.m=glove(this.side,c,claw);this.o.add(this.m);if(g){this.g=g;this.o.add(g);}}
 pulse(i=.5,ms=30){const a=this.src?.gamepad?.hapticActuators?.[0];try{a?.pulse?.(Math.min(1,i),ms);}catch{}}
 read(){const gp=this.src?.gamepad,b=i=>!!gp?.buttons[i]?.pressed,t=gp?.buttons[0]?.value||0,sq=(gp?.buttons[1]?.value||0)>.5,p=this.b;this.b={t:t>.35,s:sq,k:b(3),a:b(4),y:b(5)};this.trig=this.b.t;this.trigged=this.b.t&&!p.t;this.squeezed=sq&&!p.s;this.squeeze=sq;this.kd=this.b.k&&!p.k;this.yd=this.b.y&&!p.y;this.ax=[gp?.axes[2]??0,gp?.axes[3]??0].map(x=>Math.abs(x)<.14?0:x);}
 place(){this.o.updateWorldMatrix(true,false);this.pos.set(-this.side*.022,-.015,-.04).applyMatrix4(this.o.matrixWorld);this.o.getWorldPosition(this.at);this.o.getWorldQuaternion(this.q);this.dir.set(0,0,-1).applyQuaternion(this.q);}
}
const HL=new Hand(-1),HR=new Hand(1),hands=[HL,HR];
for(let i=0;i<2;i++){const c=ren.xr.getController(i);rig.add(c);c.addEventListener('connected',e=>{const h=e.data.handedness==='left'?HL:e.data.handedness==='right'?HR:i?HL:HR;c.userData.h=h;h.src=e.data;h.c=c;});c.addEventListener('disconnected',()=>{const h=c.userData.h;if(h&&h.c===c){h.src=null;h.c=null;}});}

// ---------- things that hang in the air: messages, sight, damage numbers, health bars ----------
const head=new T.Group();rig.add(head);const msgA=new Label('',.085,PALE,{d:.03,max:1.7,px:30}),msgB=new Label('',.036,AMBER,{d:.012,max:1.6});msgA.position.set(0,.3,-1.7);msgB.position.set(0,.19,-1.7);head.add(msgA,msgB);let msgT=0;const say=(a,b='',t=2.8)=>{msgA.text(a);msgB.text(b);msgT=t;};
const ret=new T.Group(),retM=lit(PALE,1).clone();retM.depthTest=false;retM.transparent=true;for(const[x,y,w,h]of[[.62,0,.42,.1],[-.62,0,.42,.1],[0,.62,.1,.42],[0,-.62,.1,.42],[0,0,.12,.12]]){const m=new T.Mesh(new T.BoxGeometry(w,h,.1),retM);m.position.set(x,y,0);m.renderOrder=20;ret.add(m);}ret.visible=false;
const CH='0123456789$+s',glyph=[...CH].map(c=>{const g=textGeo(c,1,{px:13,d:.22});const m=new T.InstancedMesh(g,new T.MeshBasicMaterial({fog:false}),90);m.frustumCulled=false;m.count=0;m.w=(g.userData.w-.3)*1.02;return m;}),bars=['#15171a','#ffffff'].map(c=>{const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),new T.MeshBasicMaterial({color:c,fog:false}),48);m.frustumCulled=false;m.count=0;return m;}),air=new T.Group();air.add(ret,...glyph,...bars);const tc=new T.Color();
function drawAir(){cam.getWorldPosition(v3);const Q=cam.getWorldQuaternion(q2),n=glyph.map(()=>0),right=V(1,0,0).applyQuaternion(Q),near=V(0,0,1).applyQuaternion(Q);for(const k of G.nums){const s=String(k.txt),d=Math.hypot(k.x-v3.x,k.y-v3.y,k.z-v3.z),z=Math.max(.05,d*.02)*k.s*(1+.5*Math.max(0,k.t/.8-.8)*5);let W=0;for(const c of s)W+=glyph[CH.indexOf(c)]?.w||0;let x=-W/2;for(const c of s){const i=CH.indexOf(c),g=glyph[i];if(!g)continue;if(n[i]<90){v1.set(k.x,k.y,k.z).addScaledVector(right,(x+g.w/2)*z);g.setMatrixAt(n[i],m1.compose(v1,Q,v2.setScalar(z*Math.min(1,k.t*4))));g.setColorAt(n[i]++,tc.set(k.c));}x+=g.w;}}
 glyph.forEach((g,i)=>{g.count=n[i];if(n[i]){g.instanceMatrix.needsUpdate=true;g.instanceColor.needsUpdate=true;}});let b=0;for(const e of G.foes){if(b>=48||e.dead||e.hide||!(e.boss||e.fuse||e.last<2.5&&e.hp<e.max))continue;const d=Math.hypot(e.pos.x-v3.x,e.pos.z-v3.z),w=Math.max(d*.035,e.s*.5)*(e.boss?1.8:1),h=w*.1,f=clamp(e.hp/e.max);v1.set(e.pos.x,e.pos.y+e.h*1.14,e.pos.z);bars[0].setMatrixAt(b,m1.compose(v1,Q,v2.set(w+h*.5,h*1.5,h*.6)));v1.addScaledVector(right,-w*(1-f)/2).addScaledVector(near,h*.25);bars[1].setMatrixAt(b,m1.compose(v1,Q,v2.set(Math.max(.001,w*f),h,h*.7)));bars[1].setColorAt(b++,tc.set(e.boss?RED:e.fuse?'#c26bff':e.armor?'#b9c4c8':'#ff7a4a'));}for(const m of bars){m.count=b;m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}}
// darkness for changing places, and a soft tunnel while you are moved about
const veil=new T.Mesh(new T.SphereGeometry(.4,32,20),new T.ShaderMaterial({side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,toneMapped:false,uniforms:{k:{value:1},t:{value:0},h:{value:0}},vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform float k,t,h;void main(){float a=acos(clamp(-normalize(p).z,-1.,1.)),e=smoothstep(mix(1.5,.5,t),mix(1.9,.85,t),a)*step(.01,t),r=smoothstep(.35,1.,a)*h*.6;gl_FragColor=vec4(vec3(.6,.03,.01)*r/max(max(k,e),max(r,.001))*(1.-k),max(max(k,e),r));}'}));veil.renderOrder=999;veil.frustumCulled=false;cam.add(veil);let dark=1,darkTo=0,then=null;
const fade=fn=>{if(then)return;darkTo=1;then=fn;};

// ---------- consoles ----------
const con={};function consoles(){const cb={sound:on=>snd.play(on?'latch':'no')};const P=con.pause=new Console(cb,.62,.3);P.P.label('Paused',0,.115,.026,AMBER);P.b({text:'Keep fighting',th:.02,w:.22,h:.06,c:AMBER,fire:()=>pause(false)},-.15,.04);P.b({text:'Hangar',th:.02,w:.22,h:.06,c:RED,fire:()=>fade(home)},.15,.04);P.b({text:'Recentre',th:.016,w:.16,h:.05,c:'#d8d2c0',fire:recentre},-.2,-.07);P.turn=P.b({text:'Steps',th:.016,w:.16,h:.05,c:'#d8d2c0',fire:b=>{S.snap=!S.snap;store();}},0,-.07);P.P.label('Turn in steps',0,-.112,.011,PALE);P.vig=P.b({text:'Tunnel',th:.016,w:.16,h:.05,c:'#d8d2c0',fire:()=>{S.vig=!S.vig;store();}},.2,-.07);P.P.label('Dark edges when moving',.2,-.112,.011,PALE,{max:.19});
 const E=con.end=new Console(cb,.62,.3);E.t=E.P.label('',0,.112,.03,AMBER);E.s=E.P.label('',0,.055,.018,PALE,{max:.56});E.b({text:'Fight again',th:.022,w:.24,h:.07,c:AMBER,fire:()=>fade(deploy)},-.15,-.04);E.b({text:'Hangar',th:.022,w:.24,h:.07,c:'#d8d2c0',fire:()=>fade(home)},.15,-.04);}
const live=()=>mode==='hall'?[hall.buttons,hall.levers]:mode==='shop'?[shop.buttons,[]]:mode==='end'?[con.end.buttons,[]]:paused?[con.pause.buttons,[]]:[board?.buttons||[],[]];

// ---------- where you are ----------
// Head position is measured once, so the seat fits you standing or sitting. Your own height never changes the machine's.
function recentre(){headOff.copy(cam.position);headOff.y-=0;calib=true;HR.pulse(.3,30);}
function put(p,y,eyeY){rig.rotation.y=y-PI;v1.set(headOff.x,0,headOff.z).applyAxisAngle(UP,rig.rotation.y);rig.position.set(p.x-v1.x,p.y+eyeY-headOff.y,p.z-v1.z);rig.updateMatrixWorld(true);}
// the machine's own arms, cut out of its model, so you see them through the windows
const ARM=/^(arm|fore|hand)[LR]/;function armsOf(inst,M,scale){const B=M.bones,ok=B.map((b,i)=>{for(let j=i;j>=0;j=B[j].parent)if(ARM.test(B[j].name))return true;return false;}),g=M.geo,si=g.attributes.skinIndex.array,n=si.length/4,keep=[];for(let t=0;t<n;t+=3)if(ok[si[t*4]])keep.push(t);const o=new T.BufferGeometry();for(const k in g.attributes){const a=g.attributes[k],z=a.itemSize,x=new a.array.constructor(keep.length*3*z);keep.forEach((t,i)=>x.set(a.array.subarray(t*z,(t+3)*z),i*3*z));o.setAttribute(k,new T.BufferAttribute(x,z,a.normalized));}
 const m=new T.SkinnedMesh(o,skinMaterial(scale));m.bind(inst.mesh.skeleton,new T.Matrix4());m.frustumCulled=false;m.castShadow=false;m.receiveShadow=true;inst.root.add(m);return m;}
function shroud(inst,on){const m=inst.mesh.material;m.colorWrite=!on;m.depthWrite=!on;}
function climbIn(){leaveSeat();const p=G.p,m=p.mega,b=m||p,M=b.M,id=m?m.id:p.id,F=(m?MEGAS:FRAMES)[id],k=m?m.S:1,hb=M.bones.find(q=>q.name==='head').w;hero=id==='wisp';pilot={b,m,inst:b.inst,eye:V(0,hb.y*k*(m?.99:1),hb.z*k+(m?k*.9:.15)),h:b.h};shroud(b.inst,true);const cb={press:k=>press[k]=.12,mega:()=>G.callMega(),pause:()=>pause(true),recentre,sound:on=>snd.play(on?'latch':'no')};
 if(hero){board=new Wrist(G,F.pal,cb);HL.o.add(board);HL.skin(F.pal.a,true);const g=gunModel(S.weapon);g.scale.setScalar(.15);g.rotation.y=PI;g.position.set(0,-.01,.02);HR.skin(F.pal.a,false,g);pilot.eye.set(0,1.72,0);}
 else{pilot.arms=armsOf(b.inst,M,m?.3:.33);board=new Cockpit(G,F.pal,cb);rig.add(board);for(const h of hands)h.skin(F.pal.a);}}
function leaveSeat(){if(pilot){shroud(pilot.inst,false);if(pilot.arms){pilot.arms.removeFromParent();pilot.arms.geometry.dispose();pilot.arms.material.dispose();}pilot=null;}if(board){for(const h of hands)if(h.grabbed)h.grabbed=null;board.removeFromParent();board.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh&&o.geometry.attributes.aMat)o.geometry.dispose();});board=null;}}
// Point a hanging forearm at something.
const bx=V(),by=V(),bz=V();function point(b,d,w){if(!b)return;by.copy(d).negate();bz.copy(UP).addScaledVector(by,-UP.dot(by));if(bz.lengthSq()<1e-4)return;bz.normalize();bx.crossVectors(by,bz);q1.setFromRotationMatrix(m1.makeBasis(bx,by,bz));b.parent.getWorldQuaternion(q2).invert().multiply(q1);b.quaternion.slerp(q2,w);}

// ---------- flow ----------
const UI={msg:say,note:t=>say(t,'',2.2),wave(w,b,e){if(!b)say(e&&G.mode!=='siege'?`Endless ${w}`:G.mode==='rush'?`Fight ${w}`:`Wave ${w}`);},clear(w,b,s){G.next=null;say('Wave cleared',`+$${fmt(b)}   +${fmt(s)} Scrap`,3);},
 heli(k){if(k==='in')say('Supply helicopter inbound','Follow the green light on your radar',4.5);if(k==='down')say('The ramp is open','Walk up to it to shop',3);if(k==='out')say(`Wave ${G.wave+1} is coming`,'',2.4);},shop(){fade(enterShop);},boss(B){say(B.n,B.sub,5.5);},bossUp(){},bossEnd(e){say(e.B.n+' destroyed','',4);},phase(e){say(e.B.n+' is overloading','',2);},
 mega(m){if(m){climbIn();say(m.B.n,'Reactor online',2.6);yaw=G.look.yaw;}else{dark=1;climbIn();say('Ejected','',2);}},hitFrom(){for(const h of hands)h.pulse(.45,40);},killed(){},over(){ending=true;}};let ending=false;
// The skyline is the heaviest thing in the city: only draw the towers on the side you are looking at.
let sky=[];function findSky(){sky=[];scene.traverse(o=>{if(!o.isInstancedMesh||o.castShadow||o.count>400)return;const g=o.geometry,n=(g.index||g.attributes.position).count/3;if(n<1000||n*o.count<3e4||Object.values(g.attributes).some(a=>a.isInstancedBufferAttribute))return;g.boundingSphere||g.computeBoundingSphere();sky.push({o,n:o.count,r:g.boundingSphere.radius,c:g.boundingSphere.center.clone(),M:o.instanceMatrix.array.slice(),C:o.instanceColor?.array.slice()});});}
function cullSky(){cam.getWorldPosition(v3);cam.getWorldDirection(v2);for(const s of sky){let k=0;for(let i=0;i<s.n;i++){m1.fromArray(s.M,i*16);v1.copy(s.c).applyMatrix4(m1).applyMatrix4(s.o.matrixWorld).sub(v3);const d=v1.length(),r=s.r*m1.getMaxScaleOnAxis();if(d>r&&Math.acos(clamp(v1.dot(v2)/d,-1,1))-Math.asin(r/d)>1.12)continue;s.o.instanceMatrix.array.set(s.M.subarray(i*16,i*16+16),k*16);if(s.C)s.o.instanceColor.array.set(s.C.subarray(i*3,i*3+3),k*3);k++;}s.o.count=k;s.o.instanceMatrix.needsUpdate=true;if(s.C)s.o.instanceColor.needsUpdate=true;}}
// the hook's two steel cables
const ropes=[0,1].map(()=>{const m=new T.Mesh(new T.BoxGeometry(.011,.011,1).translate(0,0,.5),new T.MeshStandardMaterial({color:'#3a3f44',roughness:.45,metalness:.5}));m.frustumCulled=false;m.visible=false;m.t=-9;air.add(m);return m;});
const clearAir=()=>{for(const m of[...glyph,...bars])m.count=0;ret.visible=false;};
function home(){leaveSeat();for(const c of Object.values(con))c.removeFromParent();shop?.removeFromParent();if(G){G.dispose();G=null;}scene=null;air.removeFromParent();clearAir();paused=false;mode='hall';hall.scene.add(rig);yaw=PI;for(const h of hands)h.skin('#c7832a');msgT=.01;document.exitPointerLock?.();}
function deploy(){leaveSeat();if(G){G.dispose();G=null;}for(const c of Object.values(con))c.removeFromParent();ending=false;paused=false;scene=new T.Scene();fx=new FX(scene);const beam=fx.beam.bind(fx);fx.beam=(k,a,...r)=>{if(hero&&typeof k==='string'&&k.startsWith('cable')){const q=ropes[+k.endsWith('0')],e=r[0];a.set(k.endsWith('0')?-.014:.014,.026,0).applyMatrix4(HL.o.matrixWorld);q.position.copy(a);q.lookAt(e);q.scale.z=a.distanceTo(e);q.t=clock;return;}return beam(k,a,...r);};
 G=new Game({scene,fx,snd,cam:sight,ren,save:{frame:S.frame,weapon:S.weapon,pod:S.pod,mega:S.mega,build:{}},diff:S.diff,map:S.map,mode:S.mode,tw:[],ui:UI});G.money=Math.max(G.money,S.mode==='clash'?0:D.MEGAS[S.mega].call);
 const muz=G.muzzle.bind(G);G.muzzle=o=>{if(!hero||G.p.mega||!HR.g)return muz(o);return o.copy(HR.g.muzzle).applyMatrix4(HR.g.matrixWorld);};
 // the hook flies from your left hand, whichever way your gun is pointing
 const gr=G.grapple;G.grapple=function(dt,i){const a=sight.position.clone(),b=sight.quaternion.clone(),c=sight.near;if(xr()){sight.position.copy(HL.at);sight.quaternion.copy(HL.q);sight.updateMatrixWorld();}gr.call(G,dt,i);sight.position.copy(a);sight.quaternion.copy(b);sight.updateMatrixWorld();};
 findSky();scene.add(rig,air);G.city.sun.castShadow=S.sh;if(S.sh)G.city.sun.shadow.mapSize.set(1024,1024);mode='play';yaw=G.look.yaw;climbIn();seatY=G.p.pos.y;say(MODES[S.mode].n,MAPS[S.map].name+(S.mode==='clash'?'. Your Mega Mech is on its way':'. Push the red key to call your Mega Mech'),5);if(!xr())lock();}
function enterShop(){if(!G)return;cabin??=buildCabin(hall.env);if(!shop){shop=new Shop({sound:on=>snd.play(on?'latch':'no'),leave:go=>fade(()=>leaveShop(go))});}mode='shop';msgT=.01;if(board)board.visible=false;cabin.add(rig);rig.add(shop);shop.open(G);document.exitPointerLock?.();}
function leaveShop(go){mode='play';shop.removeFromParent();scene.add(rig);if(board)board.visible=true;const h=G.heli;if(h){const d=h.door(G.p.mega?20:13),b=G.me;b.pos.x=d.x;b.pos.z=d.z;if(b!==G.p)G.p.pos.copy(b.pos);yaw=G.look.yaw=h.yaw+PI*.62;}if(go)G.endShop();if(!xr())lock();}
function pause(on){if(mode!=='play'||G.over)return;paused=on;if(on){rig.add(con.pause);document.exitPointerLock?.();}else{con.pause.removeFromParent();if(!xr())lock();}}
function ended(){mode='end';con.end.t.text(G.lost||'Mech lost');con.end.s.text(`Wave ${G.wave}.  ${fmt(G.earned.kills)} destroyed.  ${G.earned.bosses} bosses beaten`);rig.add(con.end);document.exitPointerLock?.();}

// ---------- keyboard and mouse, for trying it without a headset ----------
const keys=new Set(),K=c=>keys.has(c)?1:0;let mdown=0,rdown=0,click=false,drag=false;const lock=()=>{try{$('#c').requestPointerLock()?.catch?.(()=>{});}catch{}};
addEventListener('keydown',e=>{if(e.code==='Space')e.preventDefault();if(e.repeat)return;keys.add(e.code);if(mode==='play'){if(e.code==='KeyP'||e.code==='Escape')pause(!paused);if(e.code==='KeyT'&&!paused)board?.mega?.poke();}});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>{keys.clear();mdown=rdown=0;});
$('#c').addEventListener('mousedown',e=>{snd.start();if(e.button===0){mdown=1;click=true;}if(e.button===2)rdown=1;if(mode==='play'&&!paused&&!document.pointerLockElement)lock();});addEventListener('mouseup',e=>{if(e.button===0)mdown=0;if(e.button===2)rdown=0;});addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{desk.mx=e.clientX/innerWidth*2-1;desk.my=1-e.clientY/innerHeight*2;if(mode==='play'&&!paused&&(document.pointerLockElement||mdown&&window.VRTEST)){yaw-=clamp(e.movementX,-180,180)*.0021;desk.pitch=clamp(desk.pitch-clamp(e.movementY,-180,180)*.0021,-1.1,1.15);}});
function flat(dt){const menu=mode!=='play'||paused;desk.yaw=damp(desk.yaw,menu?-desk.mx*.75:0,menu?4:12,dt);if(menu)desk.p2=damp(desk.p2||0,desk.my*.45-(mode==='hall'?.12:.42),4,dt);else desk.p2=desk.pitch;cam.position.set(0,1.65,0);cam.rotation.set(desk.p2,desk.yaw,0,'YXZ');if(!calib)recentre();
 const d=menu?V(desk.mx,desk.my,.5).unproject(cam).applyMatrix4(rig.matrixWorld.clone().invert()).sub(cam.position).normalize():V(0,0,-1).applyQuaternion(cam.quaternion),base=q1.setFromEuler(new T.Euler(desk.p2,desk.yaw,0,'YXZ'));for(const h of hands){const s=h.side;h.o.position.set(s*(hero&&!menu?.2:.24),-.25,-.42).applyQuaternion(base).add(cam.position);h.o.up.set(0,1,0);v1.copy(d).multiplyScalar(menu?1:30).add(cam.position);rig.localToWorld(v1);rig.updateMatrixWorld();h.o.lookAt(v1);h.o.rotateY(PI);h.o.visible=!menu;h.src=null;h.read();}}

// ---------- one frame ----------
function input(dt){for(const h of hands){if(xr()){const c=h.c;h.on=!!(c&&c.visible);h.o.visible=h.on;if(c){h.o.position.copy(c.position);h.o.quaternion.copy(c.quaternion);}h.read();}h.place();}
 const i=I0;if(xr()){const[lx,ly]=HL.ax,[rx,ry]=HR.ax;i.x=lx;i.z=-ly;i.turn=rx;i.fire=HR.trig?1:0;i.alt=HL.trig?1:0;i.jump=HR.b.y?1:0;i.dash=HR.b.a?1:0;if(HL.kd)recentre();if(HL.yd&&mode==='play')pause(!paused);}
 else{i.x=K('KeyD')-K('KeyA');i.z=K('KeyW')-K('KeyS');i.turn=0;i.fire=mdown;i.alt=rdown;i.jump=K('Space');i.dash=K('ShiftLeft')||K('ShiftRight');}return i;}
const O=V(),DV=V();function pointers(dt){const[bs,ls]=live(),menu=mode!=='play'||paused,tips=xr()?hands.filter(h=>h.on).map(h=>({key:h.key,pos:h.pos,pulse:(a,b)=>h.pulse(a,b)})):null;let used=false;
 if(hero&&tips&&!menu)for(const b of bs)b.tick(dt,tips.filter(t=>t.key==='R'));else for(const b of bs)b.tick(dt,tips);for(const l of ls){l.hands(xr()?hands:[]);l.tick(dt);}
 const near=(o,d,max)=>{let t=max,b=null;for(const q of[...bs,...ls]){const x=q.ray(o,d);if(x<t){t=x;b=q;}}return{t,b};};
 if(xr()){for(const h of hands){h.beam.visible=h.dot.visible=false;if(!menu||!h.on)continue;const{t,b}=near(h.at,h.dir,3);if(t<.05)continue;h.beam.visible=true;h.beam.scale.z=b?t:.25;if(b){b.hover=1;h.dot.visible=true;h.dot.position.copy(h.at).addScaledVector(h.dir,t);rig.worldToLocal(h.dot.position);if(h.trigged){snd.start();b.poke();h.pulse(.5,25);}}}}
 else{for(const h of hands)h.beam.visible=h.dot.visible=false;cam.updateWorldMatrix(true,false);cam.getWorldPosition(O);if(menu)DV.set(desk.mx,desk.my,.5).unproject(cam).sub(O).normalize();else cam.getWorldDirection(DV);const{b}=near(O,DV,menu?4:1.5);document.body.style.cursor=b&&menu?'pointer':'';if(b){b.hover=1;if(!menu)used=true;if(click)b.poke();}}click=false;return used;}
function play(dt,i,used){const p=G.p,I=G.input,cine=G.cine,lx=board?.SL?.out,rx=board?.SR?.out;I.x=lx?lx[0]:i.x;I.z=lx?lx[1]:i.z;const tr=rx?rx[0]:i.turn;if(!cine&&!G.over){if(S.snap&&!rx){if(Math.abs(tr)>.6&&!turnHeld){yaw-=Math.sign(tr)*PI/6;turnHeld=true;}if(Math.abs(tr)<.3)turnHeld=false;}else yaw-=tr*Math.abs(tr)**.4*dt*(p.mega?1.1:1.9);}
 const gl=HL.squeeze&&!HL.grabbed,gr=HR.squeeze&&!HR.grabbed,kb=!xr();I.fire=i.fire&&!used?1:0;I.alt=i.alt||press.alt>0?1:0;I.jump=i.jump;I.dash=i.dash;const a=hero&&!p.mega;
 I.abil=(a?gl:gr)||kb&&K('KeyE')||press.abil>0?1:0;I.kQ=(a?gr:gl)||HL.b.a||kb&&K('KeyQ')||press.kQ>0?1:0;I.kR=kb&&K('KeyR')||press.kR>0?1:0;I.kZ=kb&&K('KeyZ')||press.kZ>0?1:0;I.kX=kb&&K('KeyX')||press.kX>0?1:0;for(const k in press)press[k]-=dt;
 // the sight sits on your right hand, and on your view when there is no headset
 if(xr()){sight.position.copy(HR.at);sight.quaternion.copy(HR.q);}else{cam.getWorldPosition(sight.position);cam.getWorldQuaternion(sight.quaternion);}sight.updateMatrixWorld();const sp=sight.position.clone(),sq=sight.quaternion.clone();
 sight.getWorldDirection(v1);G.look.pitch=clamp(Math.asin(clamp(v1.y,-1,1)),-1.1,1.15);let hy=yaw;if(a){cam.getWorldDirection(v2);if(Math.hypot(v2.x,v2.z)>.2)hy=Math.atan2(v2.x,v2.z);}G.look.yaw=hy;
 const kick=p.anim.kick.R,mk=p.mega?.anim.kick.R||0,n=dt>.034?2:1;for(let k=0;k<n&&G;k++){G.update(dt/n);rage(G);}if(p.anim.kick.R>kick+.05||(p.mega?.anim.kick.R||0)>mk+.05)HR.pulse(p.mega?.8:.45,30);
 // cutscenes move the flat game's camera; here they only ever move the sight, so put it back
 sight.position.copy(sp);sight.quaternion.copy(sq);sight.updateMatrixWorld();if(G.cine?.kind==='board'&&G.cine.t>2.3&&G.cine.t<7&&!then){const c=G.cine;fade(()=>{if(G?.cine===c)c.skip();});}
 if(G.look.yaw!==hy)yaw=G.look.yaw;if(ending){ending=false;ended();}}
function seat(dt){const b=pilot.b,r=b.pos;seatY=Math.abs(seatY-r.y)>8?r.y:damp(seatY,r.y,26,dt);const s=Math.sin(yaw),c=Math.cos(yaw),e=pilot.eye;eye.set(r.x+s*e.z,seatY,r.z+c*e.z);put(eye,yaw,e.y);if(board&&!hero)board.position.set(headOff.x,headOff.y,headOff.z);shroud(pilot.inst,true);
 if(pilot.arms&&!G.cine&&!G.over){const q=pilot.inst.bones,busy=b.anim.act?0:.9,A=pilot.aim;pilot.inst.root.updateMatrixWorld(true);if(A&&busy){q.foreR.getWorldPosition(v1);point(q.foreR,v2.subVectors(A.p,v1).normalize().clone(),busy);if(xr()&&HL.on&&!HL.grabbed)point(q.foreL,HL.dir,busy);}}}
function frame(now){const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;tick(dt);}
function tick(dt){clock+=dt;dark=damp(dark,darkTo,darkTo?14:5,dt);if(then&&dark>.97){const f=then;then=null;darkTo=0;dark=1;f();}
 if(!xr())flat(dt);else if(!calib){calT+=dt;if(calT>.4&&cam.position.lengthSq()>.01)recentre();}rig.updateMatrixWorld(true);const i=input(dt);const used=pointers(dt);
 if(msgT>0&&(msgT-=dt)<=0){msgA.text('');msgB.text('');}head.position.set(headOff.x,headOff.y,headOff.z);head.rotation.y=hero&&mode==='play'&&!paused?Math.atan2(cam.matrix.elements[8],cam.matrix.elements[10]):0;
 veil.material.uniforms.k.value=dark;veil.visible=dark>.01;
 if(mode==='hall'){hall.update(dt);put(hall.seat,PI,1.62);snd.song('menu',2);ren.render(hall.scene,cam);return;}
 if(mode==='shop'){put(v1.set(1.2,0,6.5).clone(),PI,1.62);shop.position.copy(headOff);shop.hint();snd.song('shop',2);ren.render(cabin,cam);return;}
 if(mode==='play'&&!paused)play(dt,i,used);if(!G)return;if(mode==='shop'||mode==='hall')return;
 for(const k of['pause','end'])if(con[k].parent){con[k].position.copy(headOff);con[k].position.y-=hero||k==='end'?0:-.06;}
 if(pilot){const A=mode==='play'&&!paused&&!G.cine&&!G.over?G.aim():null;pilot.aim=A;ret.visible=!!A;if(A){const d=A.p.distanceTo(cam.getWorldPosition(v1));ret.position.copy(A.p).addScaledVector(v2.subVectors(v1,A.p).normalize(),Math.min(d*.05,2));ret.quaternion.copy(cam.getWorldQuaternion(q1));ret.scale.setScalar(Math.max(.02,d*.024));retM.color.set(A.foe?RED:PALE);retM.emissive.set(A.foe?RED:PALE);}seat(dt);if(board){const[lx,ly]=xr()?HL.ax:[i.x,-i.z];if(board.SL){board.SL.hands(xr()?hands:[]);board.SR.hands(xr()?hands:[]);}board.visible=!paused||!hero;board.update(G,paused?0:dt,yaw,{lx,ly:-ly,rx:i.turn,ry:0});}}
 if(pilot?.m&&G.p.mega&&G.cine===null)G.p.inst.root.visible=false;const sp=G.p.vel.length(),mv=hero&&!paused&&mode==='play'&&S.vig?clamp((sp-7)/16):0,U=veil.material.uniforms;U.t.value=damp(U.t.value,mv,6,dt);U.h.value=G.hurtT;veil.visible=dark>.01||U.t.value>.01||U.h.value>.02;
 cam.getWorldPosition(v1);snd.ear={x:v1.x,z:v1.z,yaw};G.city.dome.position.copy(v1);if(S.sh)G.city.shadow(G.me.pos,G.p.mega?115:58);for(const m of ropes)m.visible=clock-m.t<.05;drawAir();cullSky();ren.render(scene,cam);}

// ---------- start ----------
const tip=t=>$('#tip').textContent=t,KEYT='WASD move, mouse aims and fires, right click shoulder weapon, E Q R Z X abilities, Shift dash, Space jump, T Mega Mech, P pause. You can also click the cockpit keys.';
async function gate(){const b=$('#vr');const ok=navigator.xr&&await navigator.xr.isSessionSupported('immersive-vr').catch(()=>false);if(!ok){b.textContent='No VR headset found';tip((window.isSecureContext?'Open this page in your headset’s browser. ':'VR needs an https address. ')+'You can still try it here: click the keys and the lever. '+KEYT);return;}b.disabled=false;b.textContent='Enter VR';tip('Left stick moves, right stick turns, triggers fire, and everything else is a key you push with your finger.');
 b.onclick=async()=>{snd.start();try{const s=await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor','bounded-floor']});calib=false;calT=0;s.addEventListener('end',()=>{$('#gate').classList.remove('off');calib=false;for(const h of hands)h.src=h.c=null;resize();if(mode==='play')pause(true);});ren.xr.setFramebufferScaleFactor(1);await ren.xr.setSession(s);ren.xr.setFoveation(.8);$('#gate').classList.add('off');if(paused)pause(false);}catch(e){tip('The headset refused to start: '+e.message);}};}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!xr()&&mode==='play'&&!paused&&!G?.over&&!then)pause(true);});
screens();dirt();consoles();hall=new Hall(ren,S,{save:store,sound:on=>snd.play(on?'latch':'no'),recentre,deploy:()=>{snd.start();snd.play('horn');say('Dropping in');fade(deploy);}});home();resize();gate();
ren.setAnimationLoop(t=>{$('#load')?.remove();if(!window.VRTEST?.hold)frame(t);});
if(new URLSearchParams(location.search).has('test'))window.VRTEST={hold:false,tick,T,V,S,D,ren,cam,rig,hands,HL,HR,press,get:()=>({G,mode,board,hall,pilot,paused,scene,yaw,hero,shop,con,calib,headOff,dark}),deploy,home,enterShop,leaveShop,pause,desk,setYaw:y=>yaw=y,step(n=1,dt=1/60){for(let i=0;i<n;i++)tick(dt);}};
