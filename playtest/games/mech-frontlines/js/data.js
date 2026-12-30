// Balance and content. Lengths in metres, times in seconds.
export const FRAMES={
 starter:{n:'Starter',role:'All-rounder',cost:0,hp:1000,spd:13,acc:34,jump:15,en:100,h:5.9,r:1.7,cam:14,dmg:1,abil:'overdrive',an:'Overdrive',ad:'Guns fire 80% faster for 6 seconds.',cd:16,d:'A surplus machine that does everything decently. No weak spots, no tricks to learn.'},
 brute:{n:'Brute',role:'Close-range brawler',cost:700,hp:1900,spd:10.5,acc:24,jump:13,en:90,h:6.8,r:2.4,cam:16.5,dmg:1.12,abil:'pound',an:'Ground pound',ad:'Leap, then slam down. Crushes and staggers everything nearby.',cd:9,armor:.18,d:'Twice the hull and thick plating. Wade in and slam. Take less damage from anything close.'},
 agile:{n:'Agile',role:'Hit and run',cost:900,hp:820,spd:19.5,acc:62,jump:19,en:140,h:5.9,r:1.4,cam:13.5,dmg:1.05,abil:'blade',an:'Blade dash',ad:'Cut straight through a line of enemies. A kill resets it.',cd:6,d:'Reverse-jointed sprinter. Dashes cost less energy, and blade kills chain into each other.'},
 warden:{n:'Warden',role:'Engineer and support',cost:1500,hp:1250,spd:11.5,acc:30,jump:14,en:110,h:5.7,r:1.9,cam:15,dmg:.95,abil:'turret',an:'Deploy turret',ad:'Drop a sentry gun. Three can stand at once, and each repairs you nearby.',cd:10,d:'Builds a position and holds it. Turrets do the shooting while their field mends your hull.'},
 bulwark:{n:'Bulwark',role:'Shield tank',cost:2200,hp:2300,spd:9.5,acc:26,jump:10,en:120,h:5.4,r:2.8,cam:16.5,dmg:1.2,abil:'dome',an:'Bastion dome',ad:'A shield dome stops every shot for 7 seconds and burns what touches it.',cd:18,armor:.12,steady:1,d:'Four legs, no recoil. Walk to where the fight is worst and switch on the dome.'},
 ghost:{n:'Ghost',role:'Stealth sniper',cost:3000,hp:900,spd:15.5,acc:46,jump:17,en:120,h:6,r:1.3,cam:13.5,dmg:1.1,abil:'cloak',an:'Cloak',ad:'Vanish for 6 seconds. Your first hit from cloak does 5 times the damage.',cd:14,crit:1.5,d:'Enemies lose track of you. Pick the angle, hit the head, disappear again. Headshots hurt more.'},
 wisp:{n:'Wisp',role:'Human-sized grappler',cost:5200,hp:860,spd:16,acc:80,jump:15,en:170,h:1.95,r:.55,cam:6.2,dmg:1.5,abil:'grapple',an:'Twin grapples',ad:'Hold to hook a building or an enemy and reel in. Hitting an enemy at speed slashes it: faster means deadlier.',cd:.25,d:'Barely taller than a person and far harder to hit. Swing between ruins and carve giants apart in mid-air.'},
 paragon:{n:'Paragon',role:'Flying elite',cost:8500,hp:1700,spd:17,acc:50,jump:18,en:220,h:7.6,r:1.8,cam:17,dmg:1.45,abil:'lance',an:'Sunlance',ad:'A chest beam that burns everything in line for 3 seconds.',cd:15,fly:1,d:'The best machine scrap can buy. Hold jump to fly, and rain fire from above.'},
};
export const WEAPONS={
 cannon:{n:'Autocannon',cost:0,dmg:26,rate:6.5,spd:190,spread:.008,rng:240,d:'Steady and accurate at any range.',tag:'Reliable'},
 scatter:{n:'Scattergun',cost:450,dmg:17,n2:11,rate:1.7,spd:150,spread:.062,rng:60,kick:1,d:'Eleven slugs a shot. Brutal up close, useless far away.',tag:'Close range'},
 plasma:{n:'Plasma repeater',cost:900,dmg:34,rate:4.6,spd:95,spread:.012,rng:200,splash:4.5,d:'Slow bolts that burst. Best against crowds.',tag:'Area'},
 minigun:{n:'Minigun',cost:1400,dmg:17,rate:19,spd:200,spread:.024,rng:180,spin:.7,slow:.75,d:'Needs a moment to spin up and slows you down. Then nothing gets close.',tag:'Suppression'},
 arc:{n:'Arc projector',cost:2100,dmg:15,rate:10,arc:1,rng:42,chain:4,d:'Lightning that jumps between five enemies and briefly stuns small ones. Barely needs aiming.',tag:'Crowd control'},
 rail:{n:'Rail lance',cost:3000,dmg:330,rate:.85,ray:1,rng:400,kick:1,d:'One slug through everything in line. Aim for the head.',tag:'Sniper'},
};
export const PODS={
 missiles:{n:'Micro missiles',cost:0,cd:7,d:'Eight seekers that find their own targets.',tag:'Seeking'},
 mortar:{n:'Mortar',cost:800,cd:6,d:'One heavy shell where you point. Huge blast.',tag:'Big blast'},
 tesla:{n:'Tesla coil',cost:1800,cd:9,d:'Shocks everything around you and knocks it back.',tag:'Panic button'},
};
export const UPS={
 dmg:{n:'Weapon power',per:.1,max:15,base:80,d:'+10% damage from guns and shoulder weapons'},
 hull:{n:'Hull plating',per:.12,max:15,base:70,d:'+12% health'},
 speed:{n:'Leg actuators',per:.04,max:10,base:90,d:'+4% move speed and jump'},
 core:{n:'Reactor',per:.05,max:10,base:110,d:'+10% energy, abilities recharge 5% faster'},
};
export const upCost=(k,l)=>Math.round(UPS[k].base*(1+l)**1.38/10)*10;
export const MEGAS={
 colossus:{n:'Colossus',role:'Brawler',cost:2500,call:2600,hp:15000,time:75,spd:16,h:46,r:9,cam:66,d:'Fists the size of trucks. Walk through buildings and punch whatever is on the other side.',k:['Punch','Chest rockets','Stomp','Meteor drop']},
 hive:{n:'Hivemother',role:'Drone carrier',cost:4500,call:3000,hp:13000,time:85,spd:13,h:45,r:9.5,cam:68,d:'Launches a swarm that hunts on its own and repairs you between kills. Stay back and command.',k:['Claw lasers','Launch drones','Stomp','Swarm storm']},
 siege:{n:'Siegebreaker',role:'Artillery',cost:7000,call:3600,hp:18000,time:80,spd:11,h:43,r:10,cam:70,d:'Fourteen naval guns on legs. Slow, and nothing in sight survives long.',k:['Arm cannons','Turret salvo','Stomp','Rolling barrage']},
 sovereign:{n:'Sovereign',role:'Duelist',cost:14000,call:4500,hp:21000,time:85,spd:22,h:54,r:8.5,cam:76,d:'The largest machine we have, with a sword to match. Fast, elegant and final.',k:['Sword cuts','Blade wave','Stomp','Judgement beam']},
};
// hp, touch damage, speed, drawn scale (a body is about 2.6 tall with its head), pay, scrap, points against the wave budget.
// The ladder follows real life: what fits in a pocket is fodder, what needs two movers is a giant. top is how big a
// repeat of it may get (see TIERS), so pocket things never turn into titans and there is no such thing as a small fridge.
export const FOES={
 phone:{n:'Dialer',c:0,hp:80,dmg:38,spd:9.5,s:1.65,pay:24,scrap:1,pt:1,from:1,top:1,step:'phone'},
 clock:{n:'Wake-Up Call',c:0,hp:55,dmg:26,spd:13,s:1.45,pay:18,scrap:1,pt:.8,from:2,top:0,step:'ring',pack:3},
 dryer:{n:'Blowout',c:0,hp:115,dmg:9,spd:7.5,s:1.8,pay:30,scrap:1,pt:1.4,from:3,top:1,rng:26,step:'click'},
 toaster:{n:'Crumbs',c:0,hp:160,dmg:52,spd:6.5,s:1.95,pay:40,scrap:2,pt:2,from:4,top:1,rng:44,step:'ding'},
 kettle:{n:'Boiler',c:0,hp:130,dmg:180,spd:12.5,s:1.85,pay:38,scrap:2,pt:2,from:5,top:0,rng:5,step:'steam'},
 blender:{n:'Pulse',c:0,hp:260,dmg:75,spd:8.5,s:2.05,pay:48,scrap:2,pt:2.4,from:6,top:1,rng:28,step:'blend'},
 camera:{n:'Snapshot',c:0,hp:170,dmg:22,spd:8,s:1.85,pay:48,scrap:2,pt:2.4,from:6,top:0,rng:44,step:'shutter'},
 iron:{n:'Pressman',c:0,hp:380,dmg:85,spd:8,s:2.15,pay:65,scrap:4,pt:3,from:3,top:1,rng:30,tier:1,step:'hiss',basic:1},
 lamp:{n:'Spotlight',c:0,hp:190,dmg:165,spd:6.5,s:2.2,pay:65,scrap:4,pt:3.5,from:5,top:0,rng:95,tier:1,step:'click',basic:1},
 radio:{n:'Bassline',c:1,hp:700,dmg:60,spd:7,s:2.9,pay:110,scrap:7,pt:6,from:4,top:1,rng:26,tier:2,step:'bass',basic:1},
 fan:{n:'Draught',c:1,hp:320,dmg:48,spd:10,s:2.6,pay:70,scrap:3,pt:4,from:7,top:1,rng:30,fly:11,step:'whirr'},
 micro:{n:'Radar Range',c:1,hp:640,dmg:17,spd:6.5,s:3.1,pay:90,scrap:4,pt:5,from:8,top:1,rng:19,step:'hum'},
 mixer:{n:'Batter Up',c:1,hp:680,dmg:55,spd:7,s:3,pay:95,scrap:4,pt:5,from:9,top:1,rng:46,step:'blend'},
 printer:{n:'Paper Jam',c:1,hp:560,dmg:15,spd:7.5,s:2.9,pay:95,scrap:4,pt:5,from:10,top:1,rng:50,step:'print'},
 vacuum:{n:'Dustdevil',c:1,hp:900,dmg:95,spd:7.5,s:3.4,pay:115,scrap:5,pt:6,from:11,top:1,rng:32,step:'suck'},
 tv:{n:'Rerun',c:1,hp:1100,dmg:24,spd:7,s:3.8,pay:150,scrap:7,pt:8,from:12,top:2,rng:46,step:'static'},
 dish:{n:'Rinse Aid',c:2,hp:2300,dmg:38,spd:6.5,s:5,pay:250,scrap:12,pt:14,from:11,top:2,rng:60,step:'slosh'},
 ac:{n:'Cold Snap',c:2,hp:2500,dmg:20,spd:6,s:5.2,pay:270,scrap:13,pt:16,from:13,top:2,rng:46,step:'whirr'},
 oven:{n:'Roaster',c:2,hp:2900,dmg:20,spd:6.5,s:5.5,pay:300,scrap:15,pt:18,from:14,top:3,rng:32,step:'fire'},
 washer:{n:'Heavy Load',c:2,hp:3400,dmg:105,spd:6,s:6,pay:340,scrap:17,pt:21,from:16,top:3,rng:44,step:'slosh'},
 fridge:{n:'Coldfront',c:3,hp:5200,dmg:95,spd:6.5,s:7.6,pay:480,scrap:24,pt:32,from:17,top:3,rng:55,step:'creak'},
 // fusion titans: several races in one body, the strongest things on the field
 full:{n:'The Full Kitchen',c:4,parts:'Fridge, oven, microwave, toaster, blender, kettle',hp:24000,dmg:70,spd:9,s:15.5,pay:2600,scrap:150,pt:120,top:0,rng:80,step:'creak'},
 laundry:{n:'Laundry Day',c:4,parts:'Washer, air conditioner, vacuum, dryer, dishwasher',hp:26000,dmg:75,spd:10,s:16,pay:2700,scrap:160,pt:130,top:0,rng:80,step:'slosh'},
 night:{n:'Night Shift',c:4,parts:'Television, radio, lamp, camera, printer, clock',hp:21000,dmg:70,spd:11,s:15.5,pay:2600,scrap:155,pt:125,top:0,rng:110,step:'static'},
};
// Bigger, tougher repeats of anything you have met.
export const TIERS=[{k:1,hp:1,dmg:1,pay:1,pt:1,n:''},{k:1.4,hp:2.3,dmg:1.35,pay:1.9,pt:2,n:'Big '},{k:1.85,hp:4.2,dmg:1.7,pay:3,pt:3.6,n:'Giant '},{k:2.35,hp:7.5,dmg:2.1,pay:5,pt:6,n:'Titan '}];
// Only a few of the largest ever earn a name and a health bar.
export const BOSSES={
 5:{k:'broil',n:'Chef Broil',sub:'The kitchen is open',like:'oven',hp:11500,dmg:1.5,s:7.4,spd:8.5,pay:1200,scrap:150},
 10:{k:'spin',n:'Final Spin',sub:'Do not open while running',like:'washer',hp:34000,dmg:1.5,s:11.5,spd:10.5,pay:2400,scrap:320},
 15:{k:'freeze',n:'The Deep Freeze',sub:'Best before: today',like:'fridge',hp:76000,dmg:2,s:15,spd:10.5,pay:4200,scrap:600},
 20:{k:'prime',n:'Prime Time',sub:'You are watching the end',like:'tv',hp:165000,dmg:3.1,s:18.5,spd:12,pay:8000,scrap:1300},
};
export const LAST=20;
export const DIFFS=[
 {n:'Regular',hp:1,dmg:1,scrap:1,tier:0,fuse:99,d:'Twenty waves, four bosses. Fusion titans only turn up in endless.'},
 {n:'Veteran',hp:1.5,dmg:1.35,scrap:1.6,tier:1,fuse:17,d:'Adds Pressmen and Spotlights. Fusion titans from wave 17.',need:'Clear wave 10 on Regular'},
 {n:'Nightmare',hp:2.3,dmg:1.8,scrap:2.5,tier:2,fuse:12,d:'Adds Basslines, who heal and hurry everyone near them. Fusion titans from wave 12.',need:'Clear wave 10 on Veteran'},
];
export const FIELD={
 repair:{n:'Patch hull',d:'Restore 45% health',cost:350,up:1.12},
 power:{n:'Hot loads',d:'+18% damage this run',cost:600,up:1.45,max:10},
 plate:{n:'Bolt-on plate',d:'+18% max health this run',cost:500,up:1.42,max:10},
 cool:{n:'Coolant',d:'Abilities and shoulder weapon 12% faster',cost:550,up:1.5,max:6},
};
// A wave is a crowd of whatever is newest, a few mid-sized machines, then as many giants as the budget stretches to.
export function plan(w,diff,endless,rnd=Math.random){
 const out=[],D=DIFFS[diff],boss=!endless&&BOSSES[w],over=w-LAST,eff=endless?20+Math.min(10,over*.5):w+D.tier*1.5;
 const pool=Object.entries(FOES).filter(([,f])=>f.c<4&&(endless?!f.tier||f.basic:(f.tier||0)<=D.tier)&&(endless||w>=f.from));
 // newer races are likelier, so each one gets its moment and then blends in
 const pick=l=>{const q=l.map(([,f])=>(f.pack?.35:1)*(endless?1:1+3.5/(1+(w-f.from)*.9)));let r=rnd()*q.reduce((a,b)=>a+b,0);for(let i=0;i<l.length;i++)if((r-=q[i])<=0)return l[i];return l[0];};
 const of=c=>pool.filter(([,f])=>f.c===c),add=(k,t=0)=>{const f=FOES[k],arm=f.c<4&&rnd()<Math.min(.45,Math.max(0,(eff-6)*.03));for(let i=0;i<(f.pack||1);i++)out.push({k,t:Math.min(t,f.top),armor:arm});return f.pt*TIERS[Math.min(t,f.top)].pt*(arm?1.5:1)*(f.pack||1);};
 const grown=f=>{let t=0;while(t<f.top&&rnd()<(eff-f.from-2)*.035)t++;return t;};
 if(!endless&&w>1)for(const[k,f]of pool)if(f.from===w){add(k);if(f.c<2)add(k);}
 let small=(boss?3:6)+Math.min(14,eff*.85);while(small>0){const[k,f]=pick(of(0));small-=f.pack?1.6:1;add(k,grown(f));}
 let mid=boss?0:Math.max(0,eff-6)*2.6;while(mid>3&&of(1).length){const[k,f]=pick(of(1));mid-=add(k,grown(f));}
 let big=boss?0:Math.max(0,eff-10)*9+(endless?over*4:0);big=Math.min(big,260);const heavy=[...of(2),...of(3)];while(big>10&&heavy.length&&out.length<48){const[k,f]=pick(heavy);if(f.pt>big+4){big-=6;continue;}big-=add(k,grown(f));}
 // fusions: rare at first, commoner on harder settings and deeper into endless
 const F=['full','laundry','night'];if(endless?over%Math.max(2,4-diff)===0||rnd()<.12+diff*.1:!boss&&w>=D.fuse&&((w-D.fuse)%2===0)){const n=endless?1+Math.min(2,over/(14-diff*3)|0):1;for(let i=0;i<n;i++)out.push({k:F[rnd()*3|0],t:0});}
 const W=x=>FOES[x.k].c*1.3+x.t*.8+rnd()*3.4;out.forEach(x=>x.o=W(x));out.sort((a,b)=>a.o-b.o);return{list:out,boss};
}
// Enemies toughen a little every wave; endless keeps going gently.
export const grow=(w)=>w<=LAST?1+(w-1)*.07:1+(LAST-1)*.07+(w-LAST)*.05;
