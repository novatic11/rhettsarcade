// Start-up, menus, the render loop, and asking the headset for permission.
import * as THREE from '../vendor/three.min.js';
import {buildLevel,spots,setPowerGlow,sampleLight} from './level.js';
import {initFx,updateFx} from './fx.js';
import {initZombies,updateZombies,zombies} from './zombies.js';
import {G,hooks,settings,loadSave,save,setupItems,newGame,update,setHand} from './game.js';
import {startAudio,setVolume,suspendAudio} from './audio.js';
import {dressPage} from './scrap.js';
import {CAP,frameGate,headsetRates} from './rules.js';
import * as VR from './vr.js';
import * as Flat from './flat.js';
const $=s=>document.querySelector(s),scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(72,1,.03,130),rig=new THREE.Group(),clock=new THREE.Timer();
let renderer,spot,menuT=0,xr={state:'checking',session:null,offered:false},slow=0,ratio=1;
loadSave();dressPage();Flat.applyHand();
for(const k in hooks)hooks[k]=(...a)=>(G.vr?VR.vrHooks:Flat.flatHooks)[k]?.(...a)??null;
hooks.over=()=>{if(!G.vr)setTimeout(()=>{if(!G.over||G.vr)return;document.exitPointerLock?.();$('#over-round').textContent=G.round;$('#over-stats').textContent=`${G.kills} zombies · ${G.heads} headshots · best round ${G.best.round}`;show('over');},1700);};
function resize(){if(renderer.xr.isPresenting)return;renderer.setPixelRatio(ratio);renderer.setSize(innerWidth,innerHeight,false);camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();}
const P=new THREE.Vector3(),D=new THREE.Vector3(),QT=new THREE.Quaternion();
// Frame rate limits. Screens draw in step with their own refresh, so these only ever hold a faster screen back.
const mobile=/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||matchMedia('(pointer: coarse)').matches,mayDraw=frameGate(mobile?CAP.mobile:CAP.pc);let rates=[],rateT=0,rateN=0;
/** Asks the headset for its fastest mode up to 120, then steps down if this headset cannot hold it. */
function pickRate(s){rates=headsetRates(s.supportedFrameRates);rateT=rateN=0;if(rates.length)s.updateTargetFrameRate?.(rates[0]).catch(()=>{});}
function watchRate(ms){if(rates.length<2||ms>250)return;rateT+=ms;if(++rateN<rates[0]*4)return;const fps=rateN*1000/rateT;rateT=rateN=0;if(fps<rates[0]*.86){rates.shift();xr.session?.updateTargetFrameRate?.(rates[0]).catch(()=>{});}}
let lastT=0;
function tick(t,frame){
 if(frame)watchRate(t-lastT);else if(!mayDraw(t))return;lastT=t;
 clock.update(t);const dt=Math.min(.05,Math.max(.001,clock.getDelta()));
 if(G.vr&&frame)VR.updateVR(dt,frame);else if(G.mode==='play')Flat.updateFlat(dt);
 else{menuT+=dt;camera.fov=innerWidth<innerHeight?88:66;camera.updateProjectionMatrix();camera.position.set(2.2+Math.sin(menuT*.11)*.9,1.75,3.7);camera.rotation.set(-.04,.42+Math.sin(menuT*.16)*.2,0,'YXZ');}
 if(G.mode==='play'){update(dt);if(!G.paused)updateFx(dt);}
 // the flashlight rides on the gun in VR and by your eyes otherwise
 const h=G.vr&&Object.values(VR.hands).find(h=>h.held?.kind==='gun');if(h){P.copy(h.pos);D.set(0,0,-1).applyQuaternion(h.g.quaternion);}else if(G.vr){P.copy(G.head);D.set(0,0,-1).applyQuaternion(camera.getWorldQuaternion(QT));}else{camera.getWorldPosition(P);camera.getWorldDirection(D);P.y-=.12;}
 spot.position.copy(P).addScaledVector(D,.6);spot.target.position.copy(P).addScaledVector(D,6);
 renderer.render(scene,camera);
 // drop resolution if this device struggles
 if(!G.vr&&G.mode==='play'&&!G.paused){slow=slow*.98+(dt>.027?.02:0);if(slow>.6&&ratio>.7){ratio*=.85;slow=0;resize();}}
}

// ---------- screens ----------
function show(id){for(const s of document.querySelectorAll('.screen'))s.hidden=s.id!==id;document.body.dataset.screen=id||'';if(id)setTimeout(()=>$('#'+id+' .primary:not([hidden])')?.focus({preventScroll:true}),30);paintVR();if(id==='title')$('#best').textContent=G.best.round?'Best: round '+G.best.round+' · '+G.best.kills+' zombies':'';}
function playFlat(){startAudio();setVolume(settings.volume);if(matchMedia('(pointer: coarse)').matches)Flat.setTouch(true);newGame();Flat.start();show('');Flat.lock();}
function pause(){if(G.mode!=='play'||G.paused||G.over||G.vr)return;G.paused=true;Flat.clear();document.exitPointerLock?.();show('pause');}
function resume(){G.paused=false;show('');Flat.lock();}
function toTitle(){Flat.stop();G.mode='menu';G.paused=true;G.over=false;zombies.length=0;updateZombies(0,{player:G.player,head:G.head});show('title');}
addEventListener('gs-pause',pause);
document.addEventListener('pointerlockchange',()=>{if(!document.pointerLockElement&&!Flat.isTouch())pause();});
addEventListener('keydown',e=>{if(e.code==='Escape'||e.code==='KeyP'){if(G.mode==='play'&&!G.paused)pause();else if(!$('#settings').hidden)closeSettings();}});
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();if(!G.vr)suspendAudio(true);}else suspendAudio(false);});
if(matchMedia('(pointer: coarse)').matches)Flat.setTouch(true);// set before the first tap, so the page never shifts under a finger
else addEventListener('touchstart',()=>{if(G.mode==='play')Flat.setTouch(true);},{passive:true});
let from='title';function openSettings(){from=document.body.dataset.screen;paintSettings();show('settings');}function closeSettings(){save();setVolume(settings.volume);show(from);}
const actions={play:playFlat,resume,again:playFlat,title:toTitle,settings:openSettings,back:closeSettings,vr:()=>enterVR(),pause,tab:()=>window.open(location.href,'_blank'),skip:()=>{xr.skip=true;paintVR();}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-do]');if(b)actions[b.dataset.do]?.();});
$('#b-pause').addEventListener('touchstart',e=>{e.preventDefault();pause();},{passive:false});
const OPTS=[['hand','Handed',[['right','Right-handed'],['left','Left-handed']]],['volume','Volume',[[0,'Off'],[.4,'Low'],[.8,'Medium'],[1,'Full']]],['look','Look speed',[[.6,'Slow'],[1,'Normal'],[1.5,'Fast'],[2.1,'Very fast']]],['autofire','Auto fire on touch',[[true,'On'],[false,'Off']]],['blood','Blood',[[true,'On'],[false,'Off']]],['turn','VR turning',[['snap','Snap'],['smooth','Smooth']]],['move','VR walking stick',[['left','Left'],['right','Right']]],['reload','VR reloading',[['easy','Easy'],['full','Rack it yourself']]],['vignette','VR comfort edges',[[true,'On'],[false,'Off']]]];
function paintSettings(){$('#options').replaceChildren(...OPTS.map(([k,label,vals])=>{const d=document.createElement('div'),s=document.createElement('span'),g=document.createElement('div');d.className='option';s.textContent=label;g.setAttribute('role','group');g.setAttribute('aria-label',label);for(const [v,t] of vals){const b=document.createElement('button');b.type='button';b.textContent=t;b.setAttribute('aria-pressed',settings[k]===v);b.onclick=()=>{if(k==='hand'){setHand(v);Flat.applyHand();}else settings[k]=v;save();setVolume(settings.volume);paintSettings();};g.append(b);}d.append(s,g);return d;}));}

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
 if(xr.session){session.end();return;}xr.session=session;session.addEventListener('end',ended,{once:true});
 session.addEventListener('visibilitychange',()=>{if(session.visibilityState!=='visible')VR.vrPause();});
 let floor=true;try{await session.requestReferenceSpace('local-floor');}catch{floor=false;}
 try{Flat.stop();document.exitPointerLock?.();show('');VR.enter(session,floor);await renderer.xr.setSession(session);pickRate(session);startAudio();setVolume(settings.volume);newGame({vr:true});VR.begin();}
 catch(e){console.error(e);session.end().catch(()=>{});setXR('failed');}
}
function ended(){xr.session=null;VR.leave();camera.position.set(0,0,0);toTitle();resize();setXR('ready');offer();}
const TEXT={checking:['Looking for a headset…',''],ready:['Headset ready','Your browser will ask to allow VR. Choose Allow.'],asking:['Look for the permission box','Choose Allow to step inside.'],denied:['VR was not allowed','Press Play in VR to ask again. If no box appears, open this site’s permissions in the browser and allow virtual reality.'],blocked:['VR is blocked inside this frame','Open the game in its own tab, then press Play in VR.'],failed:['VR did not start','Make sure your headset is on and awake, then try again.'],nobrowser:['This browser has no VR support','Open this page in your headset’s built-in browser.'],insecure:['VR needs a secure page','Open the https version of this page.'],none:['No headset found','To play in VR, open this page in your headset’s browser.']};
function paintVR(){const s=xr.state,[a,b]=TEXT[s],can=['ready','asking','denied','failed','blocked'].includes(s);document.body.classList.toggle('has-vr',can);$('#vr-title').textContent=a;$('#vr-note').textContent=b;const btn=$('#vr-go');btn.hidden=!can;btn.disabled=s==='asking';btn.textContent=s==='blocked'?'Open in its own tab':s==='asking'?'Waiting for you to allow VR…':'Play in VR';btn.classList.toggle('primary',can);$('#flat-go').classList.toggle('primary',!can);
 $('#vr-pause').hidden=!can;const ask=$('#ask');ask.hidden=!(s==='ready'||s==='asking'||s==='denied'||s==='failed'||s==='blocked')||xr.skip||document.body.dataset.screen!=='title'||!(headset()||s!=='ready');$('#ask-title').textContent=s==='ready'?'Headset found. Step inside?':a;$('#ask-note').textContent=b;$('#ask-go').textContent=btn.textContent;$('#ask-go').disabled=btn.disabled;}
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
 buildLevel(scene);initFx(scene);initZombies(scene);setupItems(scene);setPowerGlow(0);
 Flat.initFlat({camera,scene});VR.initVR({scene,rig,camera,renderer,startOver:()=>{newGame({vr:true});VR.begin();},quit:()=>xr.session?.end()});
 resize();addEventListener('resize',resize);renderer.setAnimationLoop(tick);$('#boot').remove();show('title');
}catch(e){console.error(e);$('#boot').innerHTML='<strong>This game needs 3D graphics.</strong><span>Turn on hardware acceleration in your browser settings, then reload.</span>';}
checkXR();
if(/[?&]dev=1/.test(location.search))window.gs={G,VR,Flat,scene,camera,rig,zombies,xr,newGame,settings};
