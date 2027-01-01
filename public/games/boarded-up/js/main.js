// Start-up, menus, the render loop, and asking the headset for permission.
import * as THREE from '../vendor/three.min.js';
import {windows,updateFires,swingSigns,place,mapId,lit} from './level.js';
import * as R from './rules.js';
import {MAPS} from './maps.js';
import {initFx,updateFx,initAsh,updateAsh,spray,wallHit} from './fx.js';
import {initZombies,updateZombies,zombies,spawn,clearZombies} from './zombies.js';
import {G,unpack,packGun,packMelee,hangSlot,hangPacked,hooks,settings,loadSave,save,newGame,update,setHand,openMap,report,bankRun,left,look,setLook} from './game.js';
import {startLesson} from './lesson.js';
import {startAudio,setVolume,suspendAudio,music,ambience,sfx,setPlace} from './audio.js';
import {buildShown,buildCan} from './guns.js';
import {dressPage} from './scrap.js';
import {CAP,frameGate,headsetRates} from './rules.js';
import * as VR from './vr.js';
import {Person,LOOK,randomLook} from './person.js';
import * as Flat from './flat.js';
import {net} from './net.js';
import * as Coop from './coop.js';
const $=s=>document.querySelector(s),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(72,1,.03,130),rig=new THREE.Group(),clock=new THREE.Timer();
let renderer,spot,menuT=0,xr={state:'checking',session:null,offered:false},slow=0,ratio=1;
loadSave();dressPage();Flat.applyHand();
for(const k in hooks)hooks[k]=(...a)=>(G.vr?VR.vrHooks:Flat.flatHooks)[k]?.(...a)??null;
hooks.over=()=>{if(!G.vr)setTimeout(()=>{if(!G.over||G.vr)return;document.exitPointerLock?.();paintOver();show('over');},1700);};
hooks.look=()=>{Flat.dress();VR.vrHooks.look();doll?.setLook(look());};
hooks.lessonDone=()=>{if(G.vr)return VR.vrHooks.lessonDone();document.exitPointerLock?.();toTitle();show('places');};
function cells(el,rows){el.replaceChildren(...rows.map(([k,v])=>{const d=document.createElement('div'),a=document.createElement('dt'),b=document.createElement('dd');a.textContent=k;b.textContent=v;d.append(a,b);return d;}));}
function paintOver(){const r=report();$('#over-lead').textContent=r.lead;cells($('#over-stats'),r.rows);$('#over-best').textContent=net.guest?'Waiting for '+Coop.hostName()+' to start again.':r.best;for(const k of ['restart','places'])$('#over [data-do='+k+']').hidden=net.guest;}
// The menu looks in on the place you picked last, with something already at the windows.
const show0={t:0,api:{player:{x:0,z:0},head:new THREE.Vector3(0,1.5,0),strike(){},tearPlank(w){const m=w.meshes[1+Math.floor(Math.random()*3)];m.userData.rattle=.35;spray(m.position,new THREE.Vector3(w.nx,0,w.nz),4,0xb8763f,1.2,.014);},groan(){},windup(){},leap(){},roar(){},spit(){},scream(){},crash(){},freeze:false}};
function titleScene(dt){const t=show0,[cx,,cz]=place().view;t.api.player.x=t.api.head.x=cx;t.api.player.z=t.api.head.z=cz;t.t-=dt;const w=windows.filter(w=>!w.gate).sort((a,b)=>Math.hypot(a.x-cx,a.z-cz)-Math.hypot(b.x-cx,b.z-cz)).slice(0,4);if(t.t<=0&&zombies.length<7&&w.length){t.t=2;const at=w[Math.floor(Math.random()*w.length)],z=spawn(at,{kind:['walker','walker','runner','plated','brute'][Math.floor(Math.random()*5)],hp:100,speed:.8+Math.random()*.3});if(z&&(t.warm=(t.warm||0)+1)<3){z.win=w[t.warm-1]||at;const q=z.win;z.x=q.x-q.nx*.9;z.z=q.z-q.nz*.9;z.yaw=Math.atan2(q.nx,q.nz);}}for(const q of w)if(q.planks<5)q.planks=5;updateZombies(dt,t.api);for(const q of w)for(const m of q.meshes)if(m.userData.rattle>0){m.userData.rattle-=dt;const k=Math.max(0,m.userData.rattle);m.visible=true;m.position.copy(m.userData.home);m.position.x+=q.nx*Math.sin(k*70)*.05*k*3;m.position.z+=q.nz*Math.sin(k*70)*.05*k*3;}updateFires(menuT);swingSigns(dt);updateFx(dt);}
// Air, sky and echo belong to the place. Fog waves pull the edge of sight in.
let shown='',fogK=0;function air(dt){if(shown!==mapId()){shown=mapId();const m=place();scene.background.set(m.sky);scene.fog.color.set(m.sky);setPlace({...m,open:!!m.open});fogK=0;}const want=G.mode!=='play'?0:G.mod==='fog'?1:G.mod==='boss'?.34:0;fogK+=(want-fogK)*Math.min(1,dt*.6);scene.fog.near=11-9.5*fogK;scene.fog.far=48-37*fogK;}
function resize(){if(renderer.xr.isPresenting)return;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
const P=new THREE.Vector3(),D=new THREE.Vector3(),QT=new THREE.Quaternion();
// Frame rate limits. Screens draw in step with their own refresh, so these only ever hold a faster screen back.
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches,mayDraw=frameGate(mobile?CAP.mobile:CAP.pc);let rates=[],rateT=0,rateN=0;
/** Asks the headset for its fastest mode up to 120, then steps down if this headset cannot hold it. */
function pickRate(s){rates=headsetRates(s.supportedFrameRates);rateT=rateN=0;if(rates.length)s.updateTargetFrameRate?.(rates[0]).catch(()=>{});}
function watchRate(ms){if(rates.length<2||ms>250)return;rateT+=ms;if(++rateN<rates[0]*4)return;const fps=rateN*1000/rateT;rateT=rateN=0;if(fps<rates[0]*.86){rates.shift();xr.session?.updateTargetFrameRate?.(rates[0]).catch(()=>{});}}
let lastT=0,woke=0;
// Frames stop when this tab is hidden or the headset comes off. A host's room has to carry on for everyone else, so a worker keeps time.
let pump=null;function keepTime(){if(pump)return;try{pump=new Worker(URL.createObjectURL(new Blob(['setInterval(()=>postMessage(0),50)'],{type:'text/javascript'})));pump.onmessage=()=>{if(!net.on){pump.terminate();pump=null;return;}const gap=performance.now()-woke,off=document.hidden||xr.session&&xr.session.visibilityState!=='visible';if(gap<(off?300:3000))return;Coop.sleep(true);if(G.mode==='play')update(.05);Coop.tick(.05,camera);};}catch{pump=null;}}
function tick(t,frame){
 if(frame)watchRate(t-lastT);else if(!mayDraw(t))return;lastT=t;
 woke=performance.now();Coop.sleep(false);clock.update(t);const dt=Math.min(.05,Math.max(.001,clock.getDelta()));
 if(G.vr&&frame)VR.updateVR(dt,frame);else if(G.mode==='play')Flat.updateFlat(dt);
 else{menuT+=dt;const v=place().view;camera.fov=innerWidth<innerHeight?88:66;camera.updateProjectionMatrix();camera.position.set(v[0]+Math.sin(menuT*.11)*.35,v[1],v[2]+Math.cos(menuT*.13)*.35);camera.rotation.set(-.04,v[3]+Math.sin(menuT*.16)*.13,0,'YXZ');if(document.body.dataset.screen==='look')showDoll(dt,v);else if(doll)doll.visible=false;titleScene(dt);if(document.body.dataset.screen)music('menu',0,false,settings.music);}
 air(dt);if(!G.vr)padMenu(dt);
 const still=G.mode==='play'&&Coop.halted();
 if(G.mode==='play'){update(dt);if(!still){updateFx(dt);score(dt);}}Coop.tick(dt,camera);
 if(!still)updateAsh(dt,t/1000,G.mode==='play'?G.head:camera.position);
 // the flashlight rides on the gun in VR and by your eyes otherwise
 const h=G.vr&&Object.values(VR.hands).find(h=>h.held?.kind==='gun');if(h){P.copy(h.pos);D.set(0,0,-1).applyQuaternion(h.g.quaternion);}else if(G.vr){P.copy(G.head);D.set(0,0,-1).applyQuaternion(camera.getWorldQuaternion(QT));}else{camera.getWorldPosition(P);camera.getWorldDirection(D);P.y-=.12;}
 const near=wallHit(P,D,2).t;spot.position.copy(P).addScaledVector(D,G.vr&&hooks.packOpen()?.75:Math.max(.12,Math.min(.6,near-1)));spot.intensity=13*Math.max(.12,Math.min(1,near/1.6));spot.target.position.copy(P).addScaledVector(D,6);
 // drop resolution if this device struggles; resizing clears the picture, so it comes before drawing
 if(!G.vr&&G.mode==='play'&&!G.paused){slow=slow*.98+(dt>.027?.02:0);if(slow>.6&&ratio>.7){ratio*=.85;slow=0;resize();}}
 renderer.render(scene,camera);
}

// The person you are dressing stands in front of the menu camera. Drag to turn them round.
let doll=null,dollYaw=.35,dollDrag=null,dollIdle=0;
function showDoll(dt,v){const tall=innerWidth<innerHeight,y=v[3],f=new THREE.Vector3(-Math.sin(y),0,-Math.cos(y)),r=new THREE.Vector3(Math.cos(y),0,-Math.sin(y));camera.fov=tall?60:38;camera.updateProjectionMatrix();if(!doll){doll=new Person(scene);doll.setLook(look());}doll.visible=true;
 const d=tall?4.1:3.3;camera.position.set(v[0],1.25,v[2]);camera.rotation.set(tall?-.36:-.09,y,0,'YXZ');const side=tall?0:Math.min(.75,.42*camera.aspect),p=camera.position.clone().addScaledVector(f,d).addScaledVector(r,side);if(!dollDrag){dollIdle+=dt;if(dollIdle>2.5)dollYaw+=dt*.35;}
 const yaw=y+Math.PI+dollYaw,br=Math.sin(menuT*1.6)*.004,q=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.02,yaw+Math.sin(menuT*.5)*.12,0,'YXZ'));doll.pose({eye:new THREE.Vector3(p.x-Math.sin(yaw)*.1,1.645+br,p.z-Math.cos(yaw)*.1),q,yaw,tall:1.65,gunSide:settings.hand==='left'?-1:1},dt);doll.light(p.x,p.z,.28);}
addEventListener('pointerdown',e=>{if(document.body.dataset.screen==='look'&&!e.target.closest('.sheet'))dollDrag={x:e.clientX};});addEventListener('pointermove',e=>{if(dollDrag){dollYaw+=(e.clientX-dollDrag.x)*.011;dollDrag.x=e.clientX;dollIdle=0;}});for(const n of ['pointerup','pointercancel'])addEventListener(n,()=>{dollDrag=null;});
function paintLook(){const now=look();$('#look-list').replaceChildren(...Object.entries(LOOK).map(([k,o])=>{const el=choices(document.createElement('div'),o.name,o.list.map((t,i)=>[i,t]),now[k],v=>{setLook({...look(),[k]:v});paintLook();});if(o.colors){el.classList.add('swatches');el.querySelectorAll('button').forEach((b,i)=>{b.style.setProperty('--c','#'+o.colors[i].toString(16).padStart(6,'0'));b.setAttribute('aria-label',b.textContent);b.title=b.textContent;b.textContent='';});}return el;}));}

let heat=0;function score(dt){if(G.paused&&!net.on)return music('rest',0,false,settings.music);if(G.over)return music('rest',0,false,false);ambience(dt,G.head);const live=zombies.filter(z=>!z.dead),close=live.filter(z=>z.state!=='out'&&Math.hypot(z.x-G.player.x,z.z-G.player.z)<9).length,fight=G.phase==='wave'&&!G.lesson,want=Math.min(1,close/7+(1-G.hp/G.maxHp)*.3+Math.min(.25,left()/60));heat+=(want-heat)*Math.min(1,dt*(want>heat?.9:.3));music(fight?'fight':'rest',heat,live.some(z=>z.boss)||G.bosses.length>0,settings.music);}

// ---------- screens ----------
function show(id){for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;document.body.dataset.screen=id||'';if(id)setTimeout(()=>$('#'+id+' .primary:not([hidden])')?.focus({preventScroll:true}),30);paintVR();if(id==='places')paintPlaces();if(id==='look')paintLook();if(id==='pause'){$('#pause h2').textContent=net.on?'Menu':'Paused';$('#pause [data-do=restart]').hidden=net.guest;$('#pause [data-do=title]').textContent=net.on?(net.host?'Close the room':'Leave the room'):'Main menu';$('#pause-line').textContent=G.lesson?'Tutorial':(G.round?'Wave '+G.round+' at '+place().name:place().name)+(net.on&&Coop.crew()>1?'. The others are still playing':'');}}
function choices(el,label,vals,now,set){const s=document.createElement('span'),g=document.createElement('div');el.className='option';s.textContent=label;g.setAttribute('role','group');g.setAttribute('aria-label',label);for(const [v,t] of vals){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',now===v);b.onclick=()=>set(v);g.append(b);}el.replaceChildren(s,g);return el;}
function paintPlaces(){choices($('#diff-row'),'Difficulty',Object.entries(R.DIFFICULTY).map(([k,d])=>[k,d.name]),settings.difficulty,v=>{settings.difficulty=v;save();paintPlaces();});
 $('#place-list').replaceChildren(...Object.entries(MAPS).map(([id,m])=>{const b=document.createElement('button'),i=document.createElement('img'),n=document.createElement('strong'),t=document.createElement('span'),w=document.createElement('small'),top=G.best[id]?.wave;b.type='button';i.src='art/'+id+'.webp';i.alt='';n.textContent=m.name;t.textContent=m.text;w.textContent=top?'Best: wave '+top:'Not played yet';b.append(i,n,t,w);b.onclick=()=>making&&!net.on?makeRoom(id):playFlat(id);return b;}));}
function goFlat(){document.activeElement?.blur?.();startAudio();setVolume(settings.volume);if(matchMedia('(pointer: coarse)').matches)Flat.setTouch(true);}
function playFlat(id){goFlat();if(id)settings.map=id;save();newGame();Flat.start(place().face);show('');Flat.lock();}
function lessonFlat(){goFlat();startLesson(false);Flat.start(place().face);show('');Flat.lock();}
function pause(){if(G.mode!=='play'||G.paused||G.over||G.vr)return;G.paused=true;Flat.clear();document.exitPointerLock?.();show('pause');}
function resume(){if(!G.paused)return;G.paused=false;show('');Flat.lock();}
// ---------- co-op ----------
let making=false,me={name:'',account:false},afterNick=null,busy=false;
const line=(id,t='')=>{$('#'+id+'-line').textContent=t;};
function paintMe(){const n=me.name||settings.nick;$('#coop-me').textContent=n?'Playing as '+n:'No account needed';$('#coop [data-do=nick]').hidden=me.account;$('#coop [data-do=nick]').textContent=settings.nick?'Change nickname':'Choose a nickname';}
/** One slow thing at a time, with its progress and any trouble shown on that screen. */
async function slowly(id,text,fn){if(busy)return;busy=true;line(id,text);const list=[...document.querySelectorAll('#'+id+' button')];for(const b of list)b.disabled=true;try{const r=await fn();if(document.body.dataset.screen===id)line(id);return r??true;}catch(e){line(id,e.message);}finally{busy=false;for(const b of list)b.disabled=false;}}
async function openCoop(){making=false;show('coop');line('coop');paintMe();await slowly('coop','Ringing the arcade…',async()=>{const n=await Coop.who();me={name:n||'',account:!!n};});paintMe();}
function named(fn){if(me.account||settings.nick)return fn();askNick(fn);}
function askNick(then=null){afterNick=then;show('nick');line('nick');const i=$('#nick-name');i.value=settings.nick||'';setTimeout(()=>i.focus(),60);}
async function saveNick(){const v=$('#nick-name').value.trim();if(!v)return line('nick','Type a name first.');if(!await slowly('nick','Checking…',()=>Coop.nickname(v)))return;save();const f=afterNick;afterNick=null;show('coop');line('coop');paintMe();f?.();}
async function findRooms(){show('rooms');const box=$('#room-list');box.replaceChildren();const r=await slowly('rooms','Looking for rooms…',Coop.discover);if(!r||document.body.dataset.screen!=='rooms')return;
 if(!r.rooms.length)line('rooms','Nobody has a room open right now. Create one and others can find it.');
 box.replaceChildren(...r.rooms.map(q=>{const b=document.createElement('button'),i=document.createElement('img'),n=document.createElement('strong'),t=document.createElement('span'),w=document.createElement('small');b.type='button';i.src='art/'+q.place+'.webp';i.alt='';n.textContent=q.title;t.textContent='With '+q.host;w.textContent=(q.wave?'Wave '+q.wave:'Just starting')+' · '+q.players+' of '+r.size+' players · '+q.level;b.append(i,n,t,w);b.onclick=()=>{goFlat();slowly('rooms','Joining '+q.host+'…',()=>Coop.join(q.code));};return b;}));}
function makeRoom(id){settings.map=id;save();goFlat();slowly('places','Opening your room…',Coop.create);}
Coop.ui.enter=(vr,fill)=>{keepTime();if(vr)return VR.enterRoom(fill);making=false;playFlat();fill?.();};
Coop.ui.ended=why=>{if(G.vr)return VR.roomEnded(why);document.exitPointerLock?.();toTitle();openCoop().then(()=>line('coop',why));};
addEventListener('pagehide',()=>Coop.leave(true));
function toTitle(){Coop.leave(true);making=false;G.lesson?.stop();bankRun();Flat.stop();G.mode='menu';G.paused=true;G.over=false;G.mod='';clearZombies();show0.warm=0;show0.t=0;for(const w of windows){w.planks=w.max;w.busy=null;for(const m of w.meshes){m.visible=true;m.position.copy(m.userData.home);}}show('title');}
addEventListener('gs-pause',pause);
/** Back from a menu page, one step. */
function back_(id){if(id==='places'&&net.on)show('over');else if(id==='places'&&making||id==='rooms'||id==='nick'){making=false;show('coop');line('coop');paintMe();}else if(['places','look','coop'].includes(id))toTitle();}
// ---------- the pack on a screen: tap a thing to move it ----------
const thumbs={};function thumb(id){if(thumbs[id])return thumbs[id];const W=id==='soup'?112:R.WEAPONS[id]&&!R.WEAPONS[id].long?190:330,H=112,s=new THREE.Scene(),mat=lit('uni'),c=new THREE.OrthographicCamera(-1,1,1,-1,-9,9),rt=new THREE.WebGLRenderTarget(W,H,{samples:4}),px=new Uint8Array(W*H*4);mat.userData.bake.value.setRGB(.75,.72,.66);s.add(new THREE.HemisphereLight(0xffffff,0x605040,1.3));const g=new THREE.Group(),m=id==='soup'?buildCan(0xa85a3a,mat):buildShown(id,mat);m.rotation.y=id==='soup'?0:Math.PI/2;g.add(m);g.rotation.set(.14,-.16,0);s.add(g);const b=new THREE.Box3().setFromObject(g),o=b.getCenter(new THREE.Vector3()),z=b.getSize(new THREE.Vector3()),k=Math.max(z.x/W,z.y/H)*.54;c.left=-W*k;c.right=W*k;c.top=H*k;c.bottom=-H*k;c.position.copy(o);c.updateProjectionMatrix();const old=renderer.getClearAlpha();renderer.setClearAlpha(0);renderer.setRenderTarget(rt);renderer.clear();renderer.render(s,c);renderer.readRenderTargetPixels(rt,0,0,W,H,px);renderer.setRenderTarget(null);renderer.setClearAlpha(old);rt.dispose();
 const e=document.createElement('canvas');e.width=W;e.height=H;const x=e.getContext('2d'),d=x.createImageData(W,H);for(let r=0;r<H;r++)for(let i=0;i<W;i++){const a=((H-1-r)*W+i)*4,t=(r*W+i)*4;for(let q=0;q<3;q++)d.data[t+q]=255*Math.min(1,Math.pow(px[a+q]/255,.4545)*1.1);d.data[t+3]=px[a+3];}x.putImageData(d,0,0);return thumbs[id]=e.toDataURL();}
function slotEl(id,name,note,tap,hang,big){const d=document.createElement('div');d.className='slot'+(big?' big':'');if(!id){d.classList.add('none');d.textContent=name;return d;}const b=document.createElement('button'),i=document.createElement('img'),n=document.createElement('strong'),t=document.createElement('small');b.type='button';i.src=thumb(id);i.alt='';n.textContent=name;t.textContent=note;b.append(i,n,t);b.onclick=()=>{tap();paintPack();};d.append(b);if(hang){const h=document.createElement('button');h.type='button';h.className='hang';h.textContent='Hang up';h.setAttribute('aria-label','Send '+name+' back to its board');h.onclick=()=>{hang();paintPack();};d.append(h);}return d;}
function paintPack(note){const rounds=w=>w.mag+' / '+w.res,used=R.packed(G.pack);$('#pack-line').textContent=note||'Tap a thing to take it out or put it away.';$('#kit-count').textContent='In the pack: '+used+' of '+R.POCKETS+' pockets';
 $('#kit-ready').replaceChildren(...[0,1].map(s=>{const w=G.slots[s];return w?slotEl(w.id,R.WEAPONS[w.id].name,rounds(w),()=>{if(!packGun(s))full();},()=>hangSlot(s)):slotEl('', 'Room for a gun');}),G.melee?slotEl(G.melee,R.MELEE[G.melee].name,'',()=>{if(!packMelee())full();}):slotEl('','Nothing to swing'));
 const free=Array.from({length:R.POCKETS-used},()=>slotEl('','Empty'));$('#kit-pack').replaceChildren(...G.pack.map((i,n)=>i.kind==='gun'?slotEl(i.w.id,R.WEAPONS[i.w.id].name,rounds(i.w),()=>{const s=G.slots.findIndex(q=>!q);unpack(n,s<0?G.cur:s);},()=>hangPacked(n),R.room(i)===2):i.kind==='melee'?slotEl(i.id,R.MELEE[i.id].name,'',()=>unpack(n),()=>hangPacked(n)):slotEl('soup','Soup','Heals '+i.heal,()=>{if(!unpack(n))say_='You are not hurt';})),...free);if(say_){$('#pack-line').textContent=say_;say_='';}}
let say_='';const full=()=>{say_='No room for that. Hang something up first';};
function openPack(){if(G.mode!=='play'||G.over||G.vr)return;if(!$('#pack').hidden)return resume();if(G.paused)return;G.paused=true;G.packs++;Flat.clear();document.exitPointerLock?.();sfx('pack');show('pack');paintPack();}
addEventListener('gs-pack',openPack);addEventListener('keydown',e=>{if((e.code==='Tab'||e.code==='KeyI')&&!$('#pack').hidden){e.preventDefault();e.stopImmediatePropagation();resume();}},true);
// a gamepad can work every menu: the stick or pad moves, A picks, B goes back
const padWas={};let padT=0;function padMenu(dt){const id=document.body.dataset.screen,p=id&&[...(navigator.getGamepads?.()||[])].find(g=>g?.mapping==='standard');if(!p)return;padT-=dt;const on=i=>p.buttons[i]?.pressed,edge=i=>{const r=on(i)&&!padWas[i];padWas[i]=on(i);return r;},dy=(on(13)||p.axes[1]>.6?1:0)-(on(12)||p.axes[1]<-.6?1:0),dx=(on(15)||p.axes[0]>.6?1:0)-(on(14)||p.axes[0]<-.6?1:0),list=[...document.querySelectorAll('#'+id+' button')].filter(b=>b.offsetParent);if(!dx&&!dy)padT=0;
 if((dx||dy)&&padT<=0&&list.length){padT=.22;const c=document.activeElement?.closest?.('#'+id)?document.activeElement.getBoundingClientRect():null;if(!c)list[0].focus();else{const cx=c.x+c.width/2,cy=c.y+c.height/2;let best=null,bd=1e9;for(const b of list){if(b===document.activeElement)continue;const r=b.getBoundingClientRect(),x=r.x+r.width/2-cx,y=r.y+r.height/2-cy,f=x*dx+y*dy;if(f<6)continue;const d=f+2.2*Math.abs(dx?y:x);if(d<bd){bd=d;best=b;}}best?.focus();best?.scrollIntoView({block:'nearest'});}}
 const a=edge(0),b=edge(1),v=edge(8);if(a)document.activeElement?.click?.();else if(b||v&&id==='pack'){if(id==='settings')closeSettings();else if(id==='pack'||id==='pause')resume();else back_(id);}}
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!Flat.isTouch())pause();});
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(G.mode==='play'&&!G.paused)pause();else if(!$('#pack').hidden)resume();else if(!$('#settings').hidden)closeSettings();else if(e.code==='Escape')back_(document.body.dataset.screen);}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(!G.vr)suspendAudio(true);}else suspendAudio(false);});
if(matchMedia('(pointer: coarse)').matches)Flat.setTouch(true);// set before the first tap, so the page never shifts under a finger
else addEventListener('touchstart',()=>{if(G.mode==='play')Flat.setTouch(true);},{passive:true});
let from='title';function openSettings(){from=document.body.dataset.screen;paintSettings();show('settings');}function closeSettings(){save();setVolume(settings.volume);show(from);}
const actions={unpack:()=>resume(),places(){if(!net.host){if(G.mode==='play')toTitle();making=false;}show('places');line('places');},coop:openCoop,create:()=>named(()=>{making=true;show('places');line('places','Your room is public, so anyone can join.');}),rooms:()=>named(findRooms),nick:()=>askNick(),nickok:saveNick,nickany(){$('#nick-name').value=VR.inventName();},step:()=>back_(document.body.dataset.screen),lesson:lessonFlat,look(){show('look');},random(){setLook(randomLook());paintLook();},resume,restart(){if(G.lesson)lessonFlat();else playFlat();},title:toTitle,settings:openSettings,back:closeSettings,vr:()=>enterVR(),pause,skip:()=>{xr.skip=true;paintVR();}};
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;startAudio();setVolume(settings.volume);if(b.closest('.screen,#ask'))sfx('wood');actions[b.dataset.do]?.();});
$('#b-pause').addEventListener('touchstart',e=>{e.preventDefault();pause();},{passive:false});
const ON=[[true,'On'],[false,'Off']],OPTS=[['hand','Gun hand',[['left','Left-handed'],['right','Right-handed']]],['volume','Volume',[[0,'Off'],[.4,'Low'],[.8,'Medium'],[1,'Full']]],['music','Music',ON],['look','Look speed',[[.6,'Slow'],[1,'Normal'],[1.5,'Fast'],[2.1,'Very fast']]],['autofire','Auto fire on touch',ON],['turn','VR turning',[['snap','Snap'],['smooth','Smooth']]],['reload','VR reloading',[['easy','Easy'],['full','Rack it yourself']]],['vignette','VR comfort edges',ON]];
function paintSettings(){$('#options').replaceChildren(...OPTS.map(([k,label,vals])=>choices(document.createElement('div'),label,vals,settings[k],v=>{if(k==='hand'){setHand(v);Flat.applyHand();}else settings[k]=v;save();setVolume(settings.volume);paintSettings();})));}

// ---------- VR permission ----------
// The browser only shows its "allow VR" question when requestSession() runs straight from a tap.
// So nothing is awaited before that call, and no feature that could make it fail is required.
const INIT={optionalFeatures:['local-floor']},framed=window.top!==window.self;
const headset=()=>/OculusBrowser|Quest|Pico|Wolvic|VR|XR/i.test(navigator.userAgent);
const policyBlocked=()=>{const p=document.permissionsPolicy||document.featurePolicy;try{return !!p&&p.features().includes('xr-spatial-tracking')&&!p.allowsFeature('xr-spatial-tracking');}catch{return false;}};
function setXR(state){xr.state=state;paintVR();}
async function checkXR(){
 if(!window.isSecureContext)return setXR('insecure');if(!navigator.xr)return setXR(headset()?'nobrowser':'none');if(policyBlocked())return setXR('blocked');
 try{setXR(await navigator.xr.isSessionSupported('immersive-vr')?'ready':'none');}catch(e){setXR(e?.name==='SecurityError'?'blocked':'none');}
 if(xr.state==='ready')offer();
}
/** Lets the headset browser show its own Enter VR button too. */
function offer(){if(!navigator.xr?.offerSession||xr.session||xr.offered)return;xr.offered=true;navigator.xr.offerSession('immersive-vr',INIT).then(began).catch(()=>{}).finally(()=>{xr.offered=false;});}
function enterVR(){
 if(xr.session||xr.asking)return;if(xr.state==='blocked'){window.open(location.href,'_blank');return;}if(!navigator.xr)return;
 xr.asking=true;const ask=navigator.xr.requestSession('immersive-vr',INIT);startAudio();setVolume(settings.volume);setXR('asking');
 ask.then(began,e=>{console.warn('VR request failed:',e?.name,e?.message);setXR(e?.name==='SecurityError'||e?.name==='NotAllowedError'?(policyBlocked()||framed&&e.name==='SecurityError'?'blocked':'denied'):'failed');}).finally(()=>{xr.asking=false;});
}
async function began(session){
 if(xr.session){session.end();return;}Coop.leave(true);xr.session=session;session.addEventListener('end',ended,{once:true});
 session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible')VR.vrPause();});
 let floor=true;try{await session.requestReferenceSpace('local-floor');}catch{floor=false;}
 try{Flat.stop();document.exitPointerLock?.();show('');VR.enter(session,floor);await renderer.xr.setSession(session);pickRate(session);startAudio();setVolume(settings.volume);VR.lobby();}
 catch(e){console.error(e);session.end().catch(()=>{});setXR('failed');}
}
function ended(){xr.session=null;VR.leave();camera.position.set(0,0,0);toTitle();resize();setXR('ready');offer();}
const TEXT={checking:['Looking for a headset…',''],ready:['Headset ready','Your browser will ask to allow VR. Choose Allow.'],asking:['Look for the permission box','Choose Allow to step inside.'],denied:['VR was not allowed','Press Play in VR to ask again. If no box appears, open this site’s permissions in the browser and allow virtual reality.'],blocked:['VR is blocked inside this frame','Open the game in its own tab, then press Play in VR.'],failed:['VR did not start','Make sure your headset is on and awake, then try again.'],nobrowser:['This browser has no VR support','Open this page in your headset’s built-in browser.'],insecure:['VR needs a secure page','Open the https version of this page.'],none:['No headset found','To play in VR, open this page in your headset’s browser.']};
function paintVR(){const s=xr.state,[a,b]=TEXT[s],can=['ready','asking','denied','failed','blocked'].includes(s);document.body.classList.toggle('has-vr',can);$('#vr-title').textContent=a;$('#vr-note').textContent=b;const btn=$('#vr-go');btn.hidden=!can;btn.disabled=s==='asking';btn.textContent=s==='blocked'?'Open in its own tab':s==='asking'?'Waiting for you to allow VR…':'Play in VR';btn.classList.toggle('primary',can);$('#flat-go').classList.toggle('primary',!can);
 const ask=$('#ask');ask.hidden=!(s==='ready'||s==='asking'||s==='denied'||s==='failed'||s==='blocked')||xr.skip||document.body.dataset.screen!=='title'||!(headset()||s!=='ready');$('#ask-title').textContent=s==='ready'?'Headset found. Step inside?':a;$('#ask-note').textContent=b;$('#ask-go').textContent=btn.textContent;$('#ask-go').disabled=btn.disabled;}
navigator.xr?.addEventListener?.('devicechange',()=>{if(!xr.session)checkXR();});

// ---------- start ----------
await Promise.race([document.fonts.load('40px "Saira Stencil One"').catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
try{
 const canvas=$('#game'),chromebook=(()=>{try{return JSON.parse(localStorage.getItem('rhetts-arcade-settings-v1')||'{}').profile==='chromebook';}catch{return false;}})();
 renderer=new THREE.WebGLRenderer({canvas,antialias:!chromebook,powerPreference:'high-performance'});
 renderer.xr.enabled=true;renderer.xr.setFoveation(1);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;
 const touch=matchMedia('(pointer: coarse)').matches;ratio=Math.min(devicePixelRatio||1,chromebook?1:touch?1.5:2);
 scene.background=new THREE.Color(0x3b3c38);scene.fog=new THREE.Fog(0x3b3c38,11,48);rig.add(camera);scene.add(rig);
 scene.add(new THREE.HemisphereLight(0xb8b8ac,0x3a3026,.2));spot=new THREE.SpotLight(0xfff1d6,13,19,.5,.65,1.35);scene.add(spot,spot.target);
 initFx(scene);initAsh(scene);initZombies(scene);G.scene=scene;openMap();
 Flat.initFlat({camera,scene});VR.initVR({scene,rig,camera,renderer,play:()=>{newGame({vr:true});VR.begin();},lesson:()=>{startLesson(true);VR.begin();},quit:()=>xr.session?.end()});
 resize();addEventListener('resize',resize);renderer.setAnimationLoop(tick);$('#boot').remove();show('title');$('#nick-name').addEventListener('keydown',e=>{e.stopPropagation();if(e.key==='Enter')saveNick();if(e.key==='Escape')back_('nick');});if(new URLSearchParams(location.search).has('multiplayer'))openCoop();
}catch(e){console.error(e);$('#boot').innerHTML='<strong>This game needs 3D graphics.</strong><span>Turn on hardware acceleration in your browser settings, then reload.</span>';}
checkXR();
if(/[?&]dev=1/.test(location.search))window.gs={openPack,G,VR,Flat,scene,camera,rig,zombies,xr,newGame,settings,R,Coop,net,update,windows,startLesson};
