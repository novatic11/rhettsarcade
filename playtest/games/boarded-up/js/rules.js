// Numbers and pure rules. No rendering in here, so tests can import it.
export const MAX_ALIVE=22;
export const zombieCount=r=>Math.min(90,Math.round(5+r*2.4+Math.max(0,r-6)*1.6));
export const zombieHealth=r=>r<10?70+r*45:Math.round(475*Math.pow(1.09,r-9));
export const spawnDelay=r=>Math.max(.35,2.3*Math.pow(.92,r-1));
/** Speed in metres per second. Later rounds mix in more runners. */
export function zombieSpeed(r,rand){
 const runner=Math.min(.85,Math.max(0,(r-3)*.13));
 return rand<runner?2.15+rand*.9:.75+rand*.45+Math.min(.5,r*.05);
}
export const isHeavy=(r,rand)=>r>=6&&rand<Math.min(.16,(r-5)*.03);
export const POINTS={hit:10,kill:60,head:100,melee:130,plank:10};
export const WEAPONS={
 pistol:{name:'Nickel 9',dmg:42,rpm:420,mag:10,res:80,auto:false,pellets:1,spread:.006,kick:.8,cost:0,long:false},
 shotgun:{name:'Rainmaker',dmg:34,rpm:95,mag:6,res:36,auto:false,pellets:9,spread:.055,kick:2.2,cost:750,long:true,shells:true,pump:true,falloff:13},
 carbine:{name:'Ranch Rifle',dmg:95,rpm:300,mag:12,res:96,auto:false,pellets:1,spread:.003,kick:1.2,cost:600,long:true,pierce:1},
 smg:{name:'Wasp',dmg:38,rpm:820,mag:32,res:192,auto:true,pellets:1,spread:.018,kick:.55,cost:1250,long:true},
 ar:{name:'Patrolman',dmg:58,rpm:620,mag:30,res:210,auto:true,pellets:1,spread:.01,kick:.75,cost:1600,long:true,pierce:1},
 revolver:{name:'Judge .44',dmg:260,rpm:150,mag:6,res:48,auto:false,pellets:1,spread:.003,kick:2.6,cost:0,long:false,pierce:2},
 lmg:{name:'Hog',dmg:72,rpm:560,mag:75,res:300,auto:true,pellets:1,spread:.02,kick:.8,cost:0,long:true,pierce:2},
 blaster:{name:'Prize Blaster',dmg:420,rpm:190,mag:12,res:72,auto:false,pellets:1,spread:0,kick:1,cost:0,long:false,splash:2.2}
};
export const MELEE={bat:{name:'Bat',dmg:120,len:.72,cost:0},axe:{name:'Fire axe',dmg:420,len:.7,cost:1500}};
export const PERKS={
 ox:{name:'Ox Blood',text:'Take twice the hits',cost:2500,color:0xff3b4e},
 fizz:{name:'Quick Fizz',text:'Faster reloads',cost:2000,color:0x3dff9a},
 pop:{name:'Double Pop',text:'Hits harder, fires faster',cost:3000,color:0xffc53d},
 wind:{name:'Second Wind',text:'Get up once',cost:1000,color:0x4fc8ff}
};
export const CLAW_COST=950,OVERCLOCK_COST=5000;
export const CLAW_POOL=['revolver','lmg','blaster','ar','smg','shotgun','carbine','revolver','lmg'];
export const stats=(w,perks={})=>{const d=WEAPONS[w.id];return {...d,dmg:d.dmg*(w.up?2.4:1)*(perks.pop?1.33:1),rpm:d.rpm*(perks.pop?1.2:1),mag:Math.round(d.mag*(w.up?1.5:1)),res:Math.round(d.res*(w.up?1.5:1)),name:w.up?d.name+' DX':d.name};};
export const newWeapon=(id,up=false)=>{const w={id,up,mag:0,res:0,magIn:true,needsPump:false,cool:0};const s=stats(w);w.mag=s.mag;w.res=s.res;return w;};
/** Moves rounds from reserve to the weapon. Returns how many went in. */
export function load(w,max=Infinity,perks){const n=Math.max(0,Math.min(stats(w,perks).mag-w.mag,w.res,max));w.mag+=n;w.res-=n;return n;}
/** Swing damage grows with real hand speed. Slow contact only pushes. */
export const swingDamage=(base,speed)=>speed<1.7?0:base*Math.min(1.6,.35+speed*.16);
export const DROPS=['ammo','insta','double','nuke','carpenter'];

/** Frames per second limits. */
export const CAP={vr:120,mobile:120,pc:240};
/** Says which screen refreshes to draw on so the average never passes the cap. */
export function frameGate(cap){const gap=1000/cap;let due=0;return t=>{if(t<due-.6)return false;due=Math.max(due+gap,t);return true;};}
/** A headset's own refresh rates, fastest first, none over the cap. */
export const headsetRates=list=>[...(list||[])].filter(r=>r<=CAP.vr).sort((a,b)=>b-a);
