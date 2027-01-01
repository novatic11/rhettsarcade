// A short, optional practice run. Each step waits until you have actually done the thing.
import * as THREE from '../vendor/three.min.js';
import {G,hooks,items,newGame,weapon,wstats,plank,stow} from './game.js';
import {windows,clearWalk,lit,flow} from './level.js';
import {zombies,spawn} from './zombies.js';
import {spray} from './fx.js';
import {panels} from './panels.js';
import {sfx} from './audio.js';
const V=(x=0,y=0,z=0)=>new THREE.Vector3(x,y,z);
/** Is the pack open right now? The view layer answers. */
const packOpen=()=>!!hooks.packOpen();
let L=null,marker=null;
/** Puts one slow walker where you can see it. */
function dummy(){
 const yaw=Math.atan2(-hooks.facing().x,-hooks.facing().z);let at=null;
 for(const d of [6.5,5.5,4.5,3.5,2.6])for(const a of [0,.3,-.3,.6,-.6,1,-1,1.6,-1.6,2.4,-2.4,3.1]){const x=G.player.x-Math.sin(yaw+a)*d,z=G.player.z-Math.cos(yaw+a)*d;if(!at&&clearWalk(G.player.x,G.player.z,x,z))at=[x,z];}
 if(!at)at=[G.player.x-Math.sin(yaw)*2,G.player.z-Math.cos(yaw)*2];
 const z=spawn(windows[0],{kind:'walker',hp:80,speed:.8});if(!z)return;z.x=at[0];z.z=at[1];z.state='in';z.yaw=Math.atan2(G.player.x-z.x,G.player.z-z.z);spray(V(z.x,.4,z.z),V(0,1,0),22,0x8a8068,2.2,.04);sfx('groan',V(z.x,1.5,z.z));
}
const near=list=>list.filter(Boolean).sort((a,b)=>Math.hypot(a.x-G.player.x,a.z-G.player.z)-Math.hypot(b.x-G.player.x,b.z-G.player.z))[0];
const alive=()=>zombies.some(z=>!z.dead);
const STEPS=[
 {vr:['Draw your pistol','Reach to your hip and squeeze the grip'],only:'vr',ok:()=>!G.waiting},
 {t:'Walk around',keys:'Mouse to look, WASD to walk, Shift to run',touch:'Left thumb walks, right thumb looks',pad:'Left stick walks, right stick looks',vr:['Walk around','Left stick walks, right stick turns'],start(){L.far=0;L.from=[G.player.x,G.player.z];},ok(){L.far+=Math.hypot(G.player.x-L.from[0],G.player.z-L.from[1]);L.from=[G.player.x,G.player.z];return L.far>2.5;}},
 {t:'Drop the zombie',keys:'Left mouse fires, right mouse aims. Go for the head',touch:'Tap FIRE. Go for the head',pad:'Right trigger fires, left trigger aims',vr:['Drop the zombie','Look down the sights. Go for the head'],start(){L.k=G.kills;dummy();},tick(){const w=weapon();if(w&&!w.res)w.res=30;if(!alive()&&G.kills<=L.k)dummy();},ok:()=>G.kills>L.k},
 {t:'Reload',keys:'Press R',touch:'Tap LOAD',pad:'Press X',vr:['Reload','Press A or X to drop the mag. Take a new one from your belt and push it in'],start(){const w=weapon();L.w=w;if(w&&w.mag>=wstats(w).mag)w.mag-=3;L.mag=w?.mag;},ok(){const w=weapon();if(!w)return false;if(w.mag<L.mag)L.mag=w.mag;return w.magIn!==false&&w.mag>L.mag;}},
 {t:'Board up the window',keys:'Stand by it and hold F',touch:'Stand by it and hold USE',pad:'Stand by it and hold X',vr:['Board up the window','Take a plank from the pile and press it on the window'],start(){const w=near(windows.filter(w=>!w.gate));L.win=w;for(const m of w.meshes.slice(3))m.visible=false;w.planks=3;L.n=G.run.planks;L.mark=()=>V(w.x+w.nx*.4,2.5,w.z+w.nz*.4);},ok:()=>L.win.planks>=5},
 {t:'Buy the bat',keys:'Zombies drop scrap. Spend it at the workbench with F',touch:'Zombies drop scrap. Spend it at the workbench with USE',pad:'Zombies drop scrap. Spend it at the workbench with X',vr:['Buy the bat','Zombies drop scrap. Grab the bat off the workbench to pay'],start(){G.points=Math.max(G.points,30);hooks.changed();const it=items.find(i=>i.type==='melee');L.mark=()=>V(it.pos.x+it.n.x*.3,2.45,it.pos.z+it.n.z*.3);},ok:()=>!!G.melee},
 {t:'Open your pack',keys:'Press Tab, then press it again to close',touch:'Tap PACK, then close it again',pad:'Press the View button, then close it again',vr:['Open your pack','Grab the buckle on your chest. Let go of things over the pack to put them in'],start(){L.n=G.packs;if(!G.pack.length)stow({kind:'soup',heal:40});},ok:()=>G.packs>L.n&&!packOpen()},
 {t:'Swing it',keys:'Press V',touch:'Tap HIT',pad:'Press the right bumper',vr:['Swing it','A hard swing hits hard. Hold it up to block'],start(){L.k=G.kills;dummy();},tick(){if(!alive()&&G.kills<=L.k)dummy();},ok:()=>G.kills>L.k}
];
export function startLesson(vr){newGame({vr});G.rest=99;G.safe=1e9;L={i:-1,t:0,steps:STEPS.filter(s=>vr||s.only!=='vr')};G.lesson={tick,stop};marker=buildMarker();marker.visible=false;G.scene.add(marker);next();}
function stop(){if(!G.lesson)return;G.lesson=null;L=null;G.scene.remove(marker);hooks.lesson(null);G.safe=0;}
export const lessonOn=()=>!!G.lesson;
/** Says the current step again, for when the controls change hands. */
export function tell(){if(!L)return;const s=L.steps[L.i];if(s)hooks.lesson(s,L.i,L.steps.length);}
function next(){L.i++;L.mark=null;const s=L.steps[L.i];if(!s){hooks.lesson({t:'You are ready',keys:'Waves come one after another. Last as long as you can',touch:'Waves come one after another. Last as long as you can',pad:'Waves come one after another. Last as long as you can',vr:['You are ready','Waves come one after another. Last as long as you can']},L.i,L.i);L.end=3.5;return;}s.start?.();tell();}
function tick(dt){const s=L.steps[L.i];G.safe=1e9;G.rest=99;L.t+=dt;if(!s){if((L.end-=dt)<=0){stop();hooks.lessonDone();}return;}
 const m=L.mark?.();marker.visible=!!m;if(m){marker.position.copy(m);marker.position.y+=Math.sin(L.t*4)*.07;marker.rotation.y=L.t*1.6;}
 flow(G.player.x,G.player.z);s.tick?.();if(s.ok()){sfx('done');next();}}
function buildMarker(){const mat=lit('uni');mat.userData.bake.value.setRGB(1.1,1.1,1.1);mat.userData.glow.value.setRGB(.35,.3,.2);const ring=(y,r)=>Array.from({length:4},(_,i)=>V(Math.cos(i*Math.PI/2)*r,y,Math.sin(i*Math.PI/2)*r));
 return new THREE.Mesh(panels(p=>{p.loft([ring(-.17,.004),ring(0,.12)],(b,i)=>[i%2?0xc99a3f:0xb4512e]);p.loft([ring(0,.05),ring(.16,.05)],(b,i)=>[i%2?0x7a5a3a:0x8a6844]);const a=ring(0,.12);p.face([a[3],a[2],a[1],a[0]],0x7a5a3a);}),mat);}
