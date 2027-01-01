// Numbers and pure rules. No rendering in here, so tests can import it.
export const MAX_ALIVE=24,START_SCRAP=35,BREAK=25,FIRST_BREAK=15;
export const DIFFICULTY={easy:{name:'Easy',hp:.75,hurt:.6,speed:.9,count:.8},normal:{name:'Normal',hp:1,hurt:1,speed:1,count:1},hard:{name:'Nightmare',hp:1.35,hurt:1.45,speed:1.14,count:1.2}};

// ---------- zombies ----------
/** from: first wave they appear. hp: share of the wave's health. hurt: damage per hit. */
export const TYPES={
 walker:{from:1,weight:10,hp:1,speed:[.95,1.55],hurt:14,scrap:3},
 runner:{from:2,weight:5,hp:.7,speed:[2.7,3.4],hurt:11,scrap:4,note:'Runners. They do not wait for the others'},
 crawler:{from:3,weight:4,hp:.5,speed:[1.9,2.6],hurt:10,scrap:3,note:'Crawlers. They leap when they get close'},
 bloater:{from:4,weight:2,hp:1.7,speed:[.85,1.2],hurt:14,scrap:6,note:'Bloaters. Pop them far away from you'},
 spitter:{from:5,weight:2.5,hp:.9,speed:[1,1.4],hurt:12,scrap:6,note:'Spitters. Step aside or knock it away'},
 plated:{from:6,weight:2.5,hp:1.2,speed:[1.1,1.6],hurt:16,scrap:8,note:'Plated ones. Break the armor or aim low'},
 screamer:{from:7,weight:1.2,hp:.8,speed:[1.3,1.7],hurt:10,scrap:9,note:'Screamers. Drop them before they howl'},
 brute:{from:8,weight:1.5,hp:4.5,speed:[1,1.3],hurt:30,scrap:14,note:'Brutes. Keep moving'},
 mascot:{from:10,weight:0,hp:16,speed:[1.35,1.35],hurt:36,scrap:60}
};
export const waveCount=r=>Math.min(110,Math.round(7+r*3.6+Math.max(0,r-5)*1.8));
/** Bodies toughen a little and then stop. Later waves are hard because there are more of them and they come faster. */
export const waveHealth=r=>Math.round(85*Math.min(1.9,1+.05*(r-1)));
/** A clean shot to the head ends anything except the two giants. */
export const headshot=(kind,dmg)=>kind==='brute'||kind==='mascot'?dmg*2.5:Math.max(dmg*2.5,1e4);
export const spawnDelay=r=>Math.max(.28,1.7*Math.pow(.91,r-1));
/** Every fifth wave the old mascot walks in. */
export const isBoss=r=>r>0&&r%5===0;
/** Some waves change the rules. */
export const MODS={fog:{name:'Fog',text:'Stay close to the walls'},stampede:{name:'Stampede',text:'They are all running'},crawl:{name:'Low ground',text:'Watch your feet'}};
export const modFor=r=>r>=4&&r%4===0&&!isBoss(r)?Object.keys(MODS)[(r/4-1)%3]:'';
/** Which zombie comes next. rand runs from 0 to 1. */
export function pickType(r,rand,mod=''){if(mod==='stampede'&&rand<.8)return 'runner';if(mod==='crawl'&&rand<.8)return 'crawler';if(mod)rand=mod==='fog'?rand:(rand-.8)*5;
 const open=Object.entries(TYPES).filter(([,t])=>t.weight&&t.from<=r);let at=rand*open.reduce((a,[,t])=>a+t.weight,0);for(const [k,t] of open){at-=t.weight;if(at<0)return k;}return 'walker';}
export const newcomers=r=>Object.keys(TYPES).filter(k=>TYPES[k].from===r&&TYPES[k].note);

// ---------- weapons; cost is in scrap ----------
export const WEAPONS={
 pistol:{name:'Nickel 9',dmg:42,rpm:420,mag:10,res:60,auto:false,pellets:1,spread:.006,kick:.8,cost:0,ammo:8,long:false},
 double:{name:'Old Faithful',dmg:38,rpm:260,mag:2,res:30,auto:false,pellets:12,spread:.075,kick:3,cost:70,ammo:14,long:true,shells:true,brk:true,falloff:10},
 carbine:{name:'Ranch Rifle',dmg:95,rpm:300,mag:12,res:60,auto:false,pellets:1,spread:.003,kick:1.2,cost:95,ammo:16,long:true,pierce:1,from:2},
 nailer:{name:'Framer',dmg:44,rpm:540,mag:40,res:200,auto:true,pellets:1,spread:.014,kick:.35,cost:110,ammo:16,long:false,nails:true,from:2},
 shotgun:{name:'Rainmaker',dmg:34,rpm:95,mag:6,res:30,auto:false,pellets:9,spread:.055,kick:2.2,cost:135,ammo:18,long:true,shells:true,pump:true,falloff:13,from:3},
 revolver:{name:'Judge .44',dmg:260,rpm:150,mag:6,res:36,auto:false,pellets:1,spread:.003,kick:2.6,cost:165,ammo:22,long:false,pierce:2,from:4},
 smg:{name:'Wasp',dmg:38,rpm:820,mag:32,res:192,auto:true,pellets:1,spread:.018,kick:.55,cost:190,ammo:22,long:true,from:4},
 ar:{name:'Patrolman',dmg:58,rpm:620,mag:30,res:180,auto:true,pellets:1,spread:.01,kick:.75,cost:270,ammo:28,long:true,pierce:1,from:6},
 lmg:{name:'Hog',dmg:72,rpm:560,mag:75,res:225,auto:true,pellets:1,spread:.02,kick:.8,cost:380,ammo:38,long:true,pierce:2,from:8}
};
/** Guns fed with loose shells. */
export const SHELLS=new Set(['shotgun','double']);
export const MELEE={bat:{name:'Bat',dmg:120,len:.72,cost:30},sledge:{name:'Sledge',dmg:270,len:.75,cost:120,knock:1.8},axe:{name:'Fire axe',dmg:420,len:.7,cost:210}};
/** Damage of a full swing. No id means a shove. */
export const meleeDmg=(id,base=SHOVE)=>id?MELEE[id].dmg:base;
/** With no melee weapon you can still shove with your fists or your gun. */
export const SHOVE=26;
export const SOUP={cost:22,heal:40},NADE_COST=14,MAX_NADES=4;
export const TRAPS={spikes:{name:'spikes',cost:25,uses:26},barrel:{name:'fuel barrel',cost:20},turret:{name:'nail turret',cost:75,uses:140}};
/** What the workbench has hanging up: three guns and one melee weapon, and never one you carry. */
export function stock(r,have,melee,rand=Math.random){const pool=Object.keys(WEAPONS).filter(k=>WEAPONS[k].cost&&(WEAPONS[k].from||1)<=r+1&&!have.includes(k)),guns=[];while(guns.length<3&&pool.length)guns.push(pool.splice(Math.floor(rand()*pool.length),1)[0]);
 const clubs=Object.keys(MELEE),next=!melee?'bat':clubs[clubs.indexOf(melee)+1]||null;return {guns,melee:next};}

/** A gun as it comes. Nothing makes one stronger; a better gun is a better gun. */
export const stats=w=>WEAPONS[w.id];
export const newWeapon=id=>({id,mag:WEAPONS[id].mag,res:WEAPONS[id].res,magIn:true,needsPump:false,cool:0});
/** Moves rounds from reserve to the weapon. Returns how many went in. */
export function load(w,max=Infinity){const n=Math.max(0,Math.min(stats(w).mag-w.mag,w.res,max));w.mag+=n;w.res-=n;return n;}
/** Swing damage grows with real hand speed. Slow contact only pushes. */
export const swingDamage=(base,speed)=>speed<1.7?0:base*Math.min(1.6,.35+speed*.16);
export const clock=t=>Math.floor(Math.ceil(t)/60)+':'+String(Math.ceil(t)%60).padStart(2,'0');

/** Frames per second limits. */
export const CAP={vr:120,mobile:120,pc:240};
/** Says which screen refreshes to draw on so the average never passes the cap. */
export function frameGate(cap){const gap=1000/cap;let due=0;return t=>{if(t<due-.6)return false;due=Math.max(due+gap,t);return true;};}
/** A headset's own refresh rates, fastest first, none over the cap. */
export const headsetRates=list=>[...(list||[])].filter(r=>r<=CAP.vr).sort((a,b)=>b-a);
