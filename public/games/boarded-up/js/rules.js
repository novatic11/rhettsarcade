// Numbers and pure rules. No rendering in here, so tests can import it.
export const MAX_ALIVE=18,START_SCRAP=50,FIRST_BREAK=30;
/** hp, hurt, speed and count scale the zombies. pace: how fast they arrive. alive: how many at once. lead: how many waves early the dangerous kinds and the rush begin.
 *  crew: zombies each extra player adds. rest: seconds between waves. mend: health you get back after a wave. */
export const DIFFICULTY={
 easy:{name:'Easy',hp:.7,hurt:.45,speed:.84,count:.7,pace:1,alive:0,lead:0,crew:.4,rest:35,mend:35},
 normal:{name:'Normal',hp:1,hurt:.9,speed:1,count:1.15,pace:1.3,alive:4,lead:1,crew:.65,rest:30,mend:20},
 hard:{name:'Nightmare',hp:1.3,hurt:1.6,speed:1.22,count:1.75,pace:2.2,alive:10,lead:6,crew:1,rest:20,mend:0}
};

// ---------- zombies ----------
/** from: first wave they appear. hp: share of the wave's health. hurt: damage per hit. */
export const TYPES={
 walker:{from:1,weight:10,hp:1,speed:[.95,1.55],hurt:14,scrap:3},
 runner:{from:3,weight:3.5,hp:.7,speed:[2.3,2.9],hurt:11,scrap:4,note:'Runners. They do not wait for the others'},
 crawler:{from:4,weight:4,hp:.5,speed:[1.9,2.6],hurt:10,scrap:3,note:'Crawlers. They leap when they get close'},
 bloater:{from:5,weight:2,hp:1.7,speed:[.85,1.2],hurt:14,scrap:6,note:'Bloaters. Pop them far away from you'},
 spitter:{from:7,weight:2.5,hp:.9,speed:[1,1.4],hurt:12,scrap:6,note:'Spitters. Step aside or knock it away'},
 plated:{from:8,weight:2.5,hp:1.2,speed:[1.1,1.6],hurt:16,scrap:8,note:'Plated ones. Break the armor or aim low'},
 screamer:{from:9,weight:1.2,hp:.8,speed:[1.3,1.7],hurt:10,scrap:9,note:'Screamers. Drop them before they howl'},
 brute:{from:11,weight:1.2,hp:4,speed:[.95,1.2],hurt:26,scrap:14,note:'Brutes. Keep moving'},
 mascot:{from:10,weight:0,hp:20,speed:[1.3,1.3],hurt:28,scrap:110},
 warden:{from:20,weight:0,hp:18,speed:[1.35,1.35],hurt:25,scrap:130},
 howler:{from:30,weight:0,hp:20,speed:[1.7,1.7],hurt:22,scrap:150}
};
export const waveCount=r=>Math.min(90,Math.round(4+r*2.4+Math.max(0,r-6)*1.5+Math.max(0,r-10)*2));
/** Bodies toughen a little and then stop. Later waves are hard because there are more of them and they come faster. */
export const waveHealth=r=>Math.round(85*Math.min(1.9,1+.05*(r-1)));
/** A clean shot to the head ends anything except brutes and bosses. */
export const headshot=(kind,dmg)=>kind==='brute'||kind in BOSSES?dmg*2.5:Math.max(dmg*2.5,1e4);
/** Metres a second added as the nights go on: gentle up to wave 10, then quicker. */
export const haste=r=>Math.min(1.5,Math.min(.2,r*.02)+Math.max(0,r-10)*.13);
export const spawnDelay=r=>Math.max(.4,2.2*Math.pow(.925,r-1));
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
export const newcomers=(r,lead=0)=>Object.keys(TYPES).filter(k=>TYPES[k].note&&Math.max(1,TYPES[k].from-lead)===r).reverse();

// ---------- co-op ----------
/** How a night grows with each extra player. Much slower than the crew does: each of you has fewer to deal with than you would alone. */
export const party=(n,D=DIFFICULTY.normal)=>{const k=Math.max(0,Math.min(3,n-1)),c=D.crew;return {count:1+c*k,alive:MAX_ALIVE+D.alive+k*3,pace:D.pace*(1+c*k),boss:1+c*k};};
/** Only so many fit in one place, so past wave 12 a bigger crew meets slightly tougher zombies. */
export const crewHealth=(r,n)=>1+.012*Math.max(0,Math.min(3,n-1))*Math.max(0,Math.min(25,r-12));
/** Everyone is paid for every piece of scrap, whoever picks it up, so each piece is worth a little less in a crowd, though a crew still earns more each. */
export const scrapShare=(n,D=DIFFICULTY.normal)=>(1+.1*Math.max(0,Math.min(3,n-1)))/party(n,D).count;
/** Seconds of holding on to a fallen teammate, and the health they get up with. */
export const HELP={time:2,hp:55,dawn:45};

// ---------- weapons; cost is in scrap ----------
export const WEAPONS={
 pistol:{name:'Nickel 9',dmg:42,rpm:420,mag:10,auto:false,pellets:1,spread:.006,kick:.8,cost:0,long:false},
 snub:{name:'Pocket .38',dmg:78,rpm:210,mag:5,auto:false,pellets:1,spread:.011,kick:1.5,cost:40,long:false,wheel:5},
 service:{name:'Night Shift',dmg:40,rpm:520,mag:17,auto:false,pellets:1,spread:.007,kick:.7,cost:50,long:false},
 sawn:{name:'Shorty',dmg:36,rpm:280,mag:2,auto:false,pellets:12,spread:.125,kick:3.4,cost:65,long:false,shells:true,brk:true,falloff:6.5},
 double:{name:'Old Faithful',dmg:38,rpm:260,mag:2,auto:false,pellets:12,spread:.075,kick:3,cost:70,long:true,shells:true,brk:true,falloff:10},
 colonel:{name:'Colonel .45',dmg:88,rpm:330,mag:8,auto:false,pellets:1,spread:.005,kick:1.3,cost:85,long:false},
 carbine:{name:'Ranch Rifle',dmg:95,rpm:300,mag:12,auto:false,pellets:1,spread:.003,kick:1.2,cost:95,long:true,pierce:1},
 nailer:{name:'Framer',dmg:44,rpm:540,mag:40,auto:true,pellets:1,spread:.014,kick:.35,cost:110,long:false,nails:true},
 chatter:{name:'Chatterbox',dmg:32,rpm:960,mag:20,auto:true,pellets:1,spread:.03,kick:.62,cost:125,long:false},
 shotgun:{name:'Rainmaker',dmg:34,rpm:95,mag:6,auto:false,pellets:9,spread:.055,kick:2.2,cost:135,long:true,shells:true,pump:true,falloff:13},
 revolver:{name:'Judge .44',dmg:260,rpm:150,mag:6,auto:false,pellets:1,spread:.003,kick:2.6,cost:165,long:false,pierce:2,wheel:6},
 smg:{name:'Wasp',dmg:38,rpm:820,mag:32,auto:true,pellets:1,spread:.018,kick:.55,cost:190,long:true},
 anvil:{name:'Anvil .50',dmg:205,rpm:200,mag:7,auto:false,pellets:1,spread:.004,kick:2.3,cost:230,long:false,pierce:2},
 boxer:{name:'Crate Digger',dmg:30,rpm:210,mag:8,auto:false,pellets:9,spread:.062,kick:1.9,cost:245,long:true,falloff:12},
 ar:{name:'Patrolman',dmg:58,rpm:620,mag:30,auto:true,pellets:1,spread:.01,kick:.75,cost:270,long:true,pierce:1},
 battle:{name:'Old Soldier',dmg:145,rpm:340,mag:20,auto:false,pellets:1,spread:.003,kick:1.5,cost:310,long:true,pierce:3},
 lmg:{name:'Hog',dmg:72,rpm:560,mag:75,auto:true,pellets:1,spread:.02,kick:.8,cost:380,long:true,pierce:2}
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
export const SOUP={cost:15,heal:50},NADE_COST=14,MAX_NADES=4;
export const TRAPS={spikes:{name:'spikes',cost:25,uses:26},barrel:{name:'fuel barrel',cost:20},turret:{name:'nail turret',cost:75,uses:140}};
// ---------- your pack ----------
/** Six pockets. A long gun takes two, anything else takes one. */
export const POCKETS=6;
/** An item is {kind:'gun',w}, {kind:'melee',id} or {kind:'soup',heal}. */
export const room=i=>i?.kind==='gun'&&WEAPONS[i.w.id].long?2:1;
export const packed=pack=>pack.reduce((a,i)=>a+room(i),0);
export const fits=(pack,i)=>packed(pack)+room(i)<=POCKETS;
/** Gets a gun on its board ready for the next person. */
export function topUp(w){w.magIn=true;w.needsPump=w.open=false;load(w);}

/** A gun as it comes. Nothing makes one stronger; a better gun is a better gun. */
export const stats=w=>WEAPONS[w.id];
export const newWeapon=id=>({id,mag:WEAPONS[id].mag,magIn:true,needsPump:false,cool:0});
/** Fills the magazine. Spare ammo never runs out, but you still have to reload. Returns how many rounds went in. */
export function load(w,max=Infinity){const n=Math.max(0,Math.min(stats(w).mag-w.mag,max));w.mag+=n;return n;}
/** Swing damage grows with real hand speed. Slow contact only pushes. */
export const swingDamage=(base,speed)=>speed<1.7?0:base*Math.min(1.6,.35+speed*.16);
export const clock=t=>Math.floor(Math.ceil(t)/60)+':'+String(Math.ceil(t)%60).padStart(2,'0');

/** Frames per second limits. */
export const CAP={vr:120,mobile:120,pc:240};
/** Says which screen refreshes to draw on so the average never passes the cap. */
export function frameGate(cap){const gap=1000/cap;let due=0;return t=>{if(t<due-.6)return false;due=Math.max(due+gap,t);return true;};}
/** A headset's own refresh rates, fastest first, none over the cap. */
export const headsetRates=list=>[...(list||[])].filter(r=>r<=CAP.vr).sort((a,b)=>b-a);
