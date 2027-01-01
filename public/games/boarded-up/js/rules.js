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
 mascot:{from:10,weight:0,hp:30,speed:[1.4,1.4],hurt:36,scrap:110},
 warden:{from:20,weight:0,hp:26,speed:[1.5,1.5],hurt:30,scrap:130},
 howler:{from:30,weight:0,hp:28,speed:[2,2],hurt:25,scrap:150}
};
export const waveCount=r=>Math.min(110,Math.round(7+r*3.6+Math.max(0,r-5)*1.8));
/** Bodies toughen a little and then stop. Later waves are hard because there are more of them and they come faster. */
export const waveHealth=r=>Math.round(85*Math.min(1.9,1+.05*(r-1)));
/** A clean shot to the head ends anything except brutes and bosses. */
export const headshot=(kind,dmg)=>kind==='brute'||kind in BOSSES?dmg*2.5:Math.max(dmg*2.5,1e4);
export const spawnDelay=r=>Math.max(.28,1.7*Math.pow(.91,r-1));
/** Every tenth wave is a boss level. The three bosses take turns, and from wave 40 two come at once. */
export const isBoss=r=>r>0&&r%10===0;
export const BOSSES={mascot:{name:'The Mascot',text:'Make it charge, then step aside'},warden:{name:'The Warden',text:'Shoot the door to pieces or get behind it'},howler:{name:'The Howler',text:'Shoot its head while it howls'}};
export const bossesFor=r=>{const k=Object.keys(BOSSES),i=r/10-1;return !isBoss(r)?[]:r<40?[k[i%3]]:[k[i%3],k[(i+1)%3]];};
/** How tough a boss is, as a share of the wave's health. Later visits are tougher. */
export const bossHealth=(kind,r)=>TYPES[kind].hp*(1+Math.max(0,r/10-1)*.22);
/** Some waves change the rules. */
export const MODS={fog:{name:'Fog',text:'Stay close to the walls'},stampede:{name:'Stampede',text:'They are all running'},crawl:{name:'Low ground',text:'Watch your feet'}};
export const modFor=r=>r>=4&&r%4===0&&!isBoss(r)?Object.keys(MODS)[(r/4-1)%3]:'';
/** Which zombie comes next. rand runs from 0 to 1. */
export function pickType(r,rand,mod=''){if(mod==='stampede'&&rand<.8)return 'runner';if(mod==='crawl'&&rand<.8)return 'crawler';if(mod)rand=mod==='fog'?rand:(rand-.8)*5;
 const open=Object.entries(TYPES).filter(([,t])=>t.weight&&t.from<=r);let at=rand*open.reduce((a,[,t])=>a+t.weight,0);for(const [k,t] of open){at-=t.weight;if(at<0)return k;}return 'walker';}
export const newcomers=r=>Object.keys(TYPES).filter(k=>TYPES[k].from===r&&TYPES[k].note);

// ---------- co-op ----------
/** How a night grows with each extra player. Four get more than twice the zombies of one, sooner and more at a time. */
export const party=n=>{const k=Math.max(0,Math.min(3,n-1));return {count:1+.9*k,alive:MAX_ALIVE+k*5,pace:1+1.1*k,boss:1+.8*k};};
/** Only so many fit in one place, so past wave 9 a bigger crew meets tougher zombies instead of more of them. */
export const crewHealth=(r,n)=>1+.045*Math.max(0,Math.min(3,n-1))*Math.max(0,Math.min(25,r-9));
/** Everyone is paid for every piece of scrap, whoever picks it up, so each piece is worth less in a crowd. */
export const scrapShare=n=>1/party(n).count;
/** Seconds of holding on to a fallen teammate, and the health they get up with. */
export const HELP={time:2.6,hp:45,dawn:35};

// ---------- weapons; cost is in scrap ----------
export const WEAPONS={
 pistol:{name:'Nickel 9',dmg:42,rpm:420,mag:10,res:60,auto:false,pellets:1,spread:.006,kick:.8,cost:0,ammo:8,long:false},
 snub:{name:'Pocket .38',dmg:78,rpm:210,mag:5,res:40,auto:false,pellets:1,spread:.011,kick:1.5,cost:40,ammo:9,long:false,wheel:5},
 service:{name:'Night Shift',dmg:40,rpm:520,mag:17,res:85,auto:false,pellets:1,spread:.007,kick:.7,cost:50,ammo:10,long:false},
 sawn:{name:'Shorty',dmg:36,rpm:280,mag:2,res:24,auto:false,pellets:12,spread:.125,kick:3.4,cost:65,ammo:13,long:false,shells:true,brk:true,falloff:6.5},
 double:{name:'Old Faithful',dmg:38,rpm:260,mag:2,res:30,auto:false,pellets:12,spread:.075,kick:3,cost:70,ammo:14,long:true,shells:true,brk:true,falloff:10},
 colonel:{name:'Colonel .45',dmg:88,rpm:330,mag:8,res:56,auto:false,pellets:1,spread:.005,kick:1.3,cost:85,ammo:13,long:false},
 carbine:{name:'Ranch Rifle',dmg:95,rpm:300,mag:12,res:60,auto:false,pellets:1,spread:.003,kick:1.2,cost:95,ammo:16,long:true,pierce:1},
 nailer:{name:'Framer',dmg:44,rpm:540,mag:40,res:200,auto:true,pellets:1,spread:.014,kick:.35,cost:110,ammo:16,long:false,nails:true},
 chatter:{name:'Chatterbox',dmg:32,rpm:960,mag:20,res:140,auto:true,pellets:1,spread:.03,kick:.62,cost:125,ammo:17,long:false},
 shotgun:{name:'Rainmaker',dmg:34,rpm:95,mag:6,res:30,auto:false,pellets:9,spread:.055,kick:2.2,cost:135,ammo:18,long:true,shells:true,pump:true,falloff:13},
 revolver:{name:'Judge .44',dmg:260,rpm:150,mag:6,res:36,auto:false,pellets:1,spread:.003,kick:2.6,cost:165,ammo:22,long:false,pierce:2,wheel:6},
 smg:{name:'Wasp',dmg:38,rpm:820,mag:32,res:192,auto:true,pellets:1,spread:.018,kick:.55,cost:190,ammo:22,long:true},
 anvil:{name:'Anvil .50',dmg:205,rpm:200,mag:7,res:42,auto:false,pellets:1,spread:.004,kick:2.3,cost:230,ammo:25,long:false,pierce:2},
 boxer:{name:'Crate Digger',dmg:30,rpm:210,mag:8,res:40,auto:false,pellets:9,spread:.062,kick:1.9,cost:245,ammo:26,long:true,falloff:12},
 ar:{name:'Patrolman',dmg:58,rpm:620,mag:30,res:180,auto:true,pellets:1,spread:.01,kick:.75,cost:270,ammo:28,long:true,pierce:1},
 battle:{name:'Old Soldier',dmg:145,rpm:340,mag:20,res:100,auto:false,pellets:1,spread:.003,kick:1.5,cost:310,ammo:32,long:true,pierce:3},
 lmg:{name:'Hog',dmg:72,rpm:560,mag:75,res:225,auto:true,pellets:1,spread:.02,kick:.8,cost:380,ammo:38,long:true,pierce:2}
};
/** What hangs on each gun board: a long gun over a short one. Every place has all eight boards. */
export const BOARDS=[['double','snub'],['carbine','service'],['shotgun','colonel'],['smg','sawn'],['boxer','nailer'],['ar','chatter'],['battle','revolver'],['lmg','anvil']];
/** Guns fed with loose shells. */
export const SHELLS=new Set(['shotgun','double','sawn']);
export const MELEE={bat:{name:'Bat',dmg:120,len:.72,cost:30},sledge:{name:'Sledge',dmg:270,len:.75,cost:120,knock:1.8},axe:{name:'Fire axe',dmg:420,len:.7,cost:210}};
/** Damage of a full swing. No id means a shove. */
export const meleeDmg=(id,base=SHOVE)=>id?MELEE[id].dmg:base;
/** With no melee weapon you can still shove with your fists or your gun. */
export const SHOVE=26;
export const SOUP={cost:22,heal:40},NADE_COST=14,MAX_NADES=4;
export const TRAPS={spikes:{name:'spikes',cost:25,uses:26},barrel:{name:'fuel barrel',cost:20},turret:{name:'nail turret',cost:75,uses:140}};
// ---------- your pack ----------
/** Six pockets. A long gun takes two, anything else takes one. */
export const POCKETS=6;
/** An item is {kind:'gun',w}, {kind:'melee',id} or {kind:'soup',heal}. */
export const room=i=>i?.kind==='gun'&&WEAPONS[i.w.id].long?2:1;
export const packed=pack=>pack.reduce((a,i)=>a+room(i),0);
export const fits=(pack,i)=>packed(pack)+room(i)<=POCKETS;
/** A gun hanging on its board gets one full magazine between waves, and only if it has less than that. */
export function topUp(w){const s=stats(w),n=s.mag-w.mag-w.res;if(n>0)w.res+=n;w.magIn=true;w.needsPump=w.open=false;load(w);}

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
