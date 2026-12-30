// Ways to play, optional twists, and medals.
import{T,V,PI,Model,paint,glow,instance}from'./kit.js';
import{FOES,BOSSES,DIFFS,LAST,plan,FRAMES,MEGAS}from'./data.js';

export const MODES={
 front:{n:'Frontline',ic:'map',e:'phone',d:'Twenty waves with a boss every fifth. Endless after that.',unit:'wave',sk:1},
 hold:{n:'Hold the Line',ic:'radar',e:'radio',d:'Guard the radio relay. Most enemies go for it, and if it falls the run is over.',unit:'wave',sk:1.2},
 blitz:{n:'Blitz',ic:'clock',e:'clock',d:'You start with 90 seconds. Every kill adds time, and bigger enemies add more.',unit:'wave',sk:1.2},
 rush:{n:'Boss Rush',ic:'skull',e:'broil',d:'Every boss and fusion titan, one after another. The helicopter lands before each one.',unit:'fight',sk:1.3},
 siege:{n:'Siege',ic:'wave',e:'fridge',d:'Skips straight to endless, with $9,000 to spend first. Very hard with a new mech.',unit:'wave',sk:1.25},
 clash:{n:'Titan Clash',ic:'mega',e:'full',d:'Fight in a Mega Mech from start to finish against giants only. You borrow Colossus if you have none.',unit:'wave',sk:.8},
};
export const TWISTS={
 moon:{n:'Low gravity',d:'Everyone jumps higher and falls slowly',ic:'jet',b:.1},
 smog:{n:'Thick smog',d:'You can only see what is close',ic:'storm',b:.15},
 swarm:{n:'Swarm',d:'Twice the enemies with half the health',ic:'drone',b:.15},
 glass:{n:'Glass cannon',d:'Everyone deals double damage, you included',ic:'burst',b:.2},
 fast:{n:'Overclocked',d:'Enemies move and attack much faster',ic:'speed',b:.25},
 plated:{n:'All armoured',d:'Every enemy wears armour plates',ic:'shield',b:.25},
 alone:{n:'No supplies',d:'The helicopter never comes',ic:'heli',b:.4},
};
export const twistK=l=>1+(l||[]).reduce((a,k)=>a+(TWISTS[k]?.b||0),0);
const FU=['full','laundry','night'],BS=Object.values(BOSSES);

// What turns up in wave w of each mode. boss is a boss entry, list is the ordinary queue.
export function waveFor(mode,w,diff,tw=[],rnd=Math.random){
 let p;
 if(mode==='rush'){const i=(w-1)%7,loop=(w-1)/7|0,list=[];if(i>=4)list.push({k:FU[i-4],t:0});for(let q=0;q<loop*2;q++)list.push({k:['oven','washer','fridge','grill','vend'][rnd()*5|0],t:Math.min(1+loop,2)});p={list,boss:i<4?BS[i]:null,loop};}
 else if(mode==='siege')p=plan(LAST+w,diff,true,rnd);
 else if(mode==='clash'){const list=[],big=Object.entries(FOES).filter(([,f])=>f.c===2||f.c===3),mid=Object.entries(FOES).filter(([,f])=>f.c===1&&!f.tier);for(let i=0;i<3+Math.min(7,w*.7|0);i++){const[k,f]=big[rnd()*big.length|0];list.push({k,t:Math.min(f.top,1+(rnd()*Math.min(3,1+w*.22)|0)),armor:rnd()<w*.03});}
  for(let i=0;i<4+Math.min(5,w*.5);i++){const[k,f]=mid[rnd()*mid.length|0];list.push({k,t:f.top});}if(w%3===0)for(let i=0;i<Math.min(3,1+w/9|0);i++)list.push({k:FU[rnd()*3|0],t:0});p={list,boss:w%5===0?BS[Math.min(3,w/5-1|0)]:null};}
 else p=plan(w,diff,w>LAST,rnd);
 if(tw.includes('swarm')){const o=[];for(const q of p.list){o.push(q);if(FOES[q.k].c<4)o.push({...q});}p.list=o.slice(0,90);}
 if(tw.includes('plated'))for(const q of p.list)if(FOES[q.k].c<4)q.armor=true;
 return p;
}
// Seconds a kill is worth in Blitz.
export const bonusTime=e=>e.boss?40:e.fuse?22:Math.min(14,(1.5+[0,1.8,5,8][e.F.c])*(1+e.tier*.45));

// ---------- the relay you guard in Hold the Line ----------
let RM=null;
function relayModel(){if(RM)return RM;const m=new Model(1);m.bone('r',null,0,0,0);m.bone('dish','r',0,14.2,0);m.on('r');const G=paint('#5c6450',.7,.35),C=paint('#8c867a',.95,0);
 m.m(C).cyl(4.4,4.8,.7,{p:[0,.35,0],n:8});m.m('hazard');for(let i=0;i<8;i++){const a=i*PI/4+PI/8;m.box(1.5,.16,.3,{p:[Math.cos(a)*3.95,.76,Math.sin(a)*3.95],r:[0,-a+PI/2,0],b:0});}
 m.m(G).box(3,2.2,2.6,{p:[0,1.8,0],b:.16,tx:.9,tz:.9});m.m('dark');for(let i=0;i<5;i++)m.box(1.7,.1,.08,{p:[0,1.3+i*.24,1.27],r:[.3,0,0],b:0});m.m(glow('#6dff9a',2)).box(.5,.16,.05,{p:[-.8,2.62,1.2],b:0});
 m.m('steel');const top=[.55,13.4],bot=[1.25,2.8],P=(k,y)=>{const u=(y-bot[1])/(top[1]-bot[1]),q=bot[0]+(top[0]-bot[0])*u;return[(k===0||k===3?-1:1)*q,y,(k<2?-1:1)*q];};
 for(let k=0;k<4;k++)m.tube([P(k,2.6),P(k,13.4)],.11,{k:2,n:8});for(let y=2.9;y<13;y+=1.75)for(let k=0;k<4;k++){const j=(k+1)%4;m.tube([P(k,y),P(j,y)],.055,{k:2,n:6});m.tube([P(k,y),P(j,y+1.7)],.045,{k:2,n:6});}
 m.m(G).box(1.6,.5,1.6,{p:[0,13.7,0],b:.08});m.m('rubber');for(const[x,z]of[[3.2,1.4],[-3.1,-1.2],[1.6,-3.2]])m.tube([[x*.4,1,z*.4],[x*.8,.85,z*.8],[x,.75,z]],.12,{k:6,n:8});
 for(const[x,z,r]of[[3.1,1.2,.5],[-3.1,-1.1,-.4]]){m.in([x,1.35,z],[0,r,0],null,()=>{m.m(G).box(1.3,1.2,1.8,{b:.1});m.m('steel').cyl(.13,.13,.6,{p:[.3,.8,.4],n:10});m.m('dark').box(1.34,.5,1.2,{p:[0,0,0],b:.02});});}
 m.on('dish');m.m('dark').cyl(.35,.45,.8,{p:[0,.2,0],n:14});m.in([0,1.5,.3],[-.35,0,0],null,()=>{m.m('white').lathe([[0,0],[1,.12],[1.9,.52],[2.6,1.15],[2.68,1.15],[1.95,.42],[1,.02],[0,-.1]],{n:32,r:[PI/2,0,0]});m.m('steel').tube([[1.6,1.2,.7],[0,0,2.3]],.05,{k:2,n:6}).tube([[-1.6,1.2,.7],[0,0,2.3]],.05,{k:2,n:6}).tube([[0,-1.9,.7],[0,0,2.3]],.05,{k:2,n:6});m.m('dark').ball(.24,.24,.3,{p:[0,0,2.3]});m.m(glow('#ff5a3c',2.3)).ball(.1,.1,.1,{p:[0,0,2.62]});});
 return RM=m.finish({});}
export class Relay{
 constructor(G){this.G=G;this.i=instance(relayModel(),{scale:.4});this.i.mesh.frustumCulled=false;G.scene.add(this.i.root);this.pos=V();this.vel=V();this.r=4.2;this.h=13;this.relay=true;this.max=this.hp=5200*(1+G.diff*.35);this.flash=0;this.t=0;this.warn=1;}
 tick(dt){this.t+=dt;this.i.bones.dish.rotation.y+=dt*.6;this.i.u.uFlash.value=(this.flash-=dt)>0?.35:0;const f=this.hp/this.max;this.i.u.uGlow.value=f<.35?.5+Math.random()*.7:1;if(f<.7&&Math.random()<dt*(1-f)*7){this.G.fx.smoke(Math.random()*4-2,3,Math.random()*4-2,1.6,1,this.G.X.DARK);if(f<.35)this.G.fx.sparks(0,6+Math.random()*6,0,5,8);}}
 hurt(d){const G=this.G;if(this.hp<=0||G.over||G.cine||G.god)return;this.hp-=d*.55;this.flash=.08;const f=this.hp/this.max;if(f<.5&&this.warn>.5||f<.25&&this.warn>.25){this.warn=f<.25?.25:.5;G.ui.note?.(f<.25?'The relay is nearly gone':'The relay is under heavy attack');G.snd.play('low');}
  if(this.hp<=0){this.hp=0;for(let i=0;i<5;i++)G.fx.boom(Math.random()*6-3,2+i*2.8,Math.random()*6-3,4);G.snd.play('bigboom');G.fx.shake=1;this.i.root.visible=false;G.lost='The relay was destroyed';G.finish();}}
 heal(k){this.hp=Math.min(this.max,this.hp+this.max*k);const f=this.hp/this.max;if(f>.5)this.warn=1;else if(f>.25)this.warn=.5;}
 dispose(){this.G.scene.remove(this.i.root);this.i.mesh.material.dispose();}
}

// ---------- medals ----------
const T0=s=>s.tot||{},best=(s,m)=>m==='front'?Math.max(...s.best):s.mb?.[m]||0,limbs=s=>Object.values(s.build).reduce((a,b)=>a+Object.values(b.own||{}).reduce((q,l)=>q+l.length,0),0),full=s=>Math.max(0,...Object.values(s.build).map(b=>Object.keys(b.on||{}).length));
export const MEDALS=[
 ['w5','Lunch break','Clear wave 5 in Frontline',s=>[best(s,'front'),5],100,'map'],
 ['w10','Spin cycle over','Clear wave 10 in Frontline',s=>[best(s,'front'),10],300,'map'],
 ['w20','Off the air','Clear wave 20 in Frontline',s=>[best(s,'front'),20],1500,'trophy'],
 ['vet','Hardened','Clear wave 20 on Veteran',s=>[s.best[1]||0,20],2500,'trophy'],
 ['nite','Nothing left to fear','Clear wave 20 on Nightmare',s=>[s.best[2]||0,20],5000,'trophy'],
 ['k100','Out of warranty','Destroy 100 enemies',s=>[T0(s).kills||0,100],120,'target'],
 ['k1000','Recycling plant','Destroy 1,000 enemies',s=>[T0(s).kills||0,1000],600,'target'],
 ['k5000','Total recall','Destroy 5,000 enemies',s=>[T0(s).kills||0,5000],2500,'target'],
 ['b4','Head of the kitchen','Destroy 4 bosses',s=>[T0(s).bosses||0,4],400,'skull'],
 ['b20','Management shake-up','Destroy 20 bosses',s=>[T0(s).bosses||0,20],1800,'skull'],
 ['fu','Unplugged','Destroy a fusion titan',s=>[T0(s).fus||0,1],700,'core'],
 ['mg','Climb in','Call a Mega Mech 5 times',s=>[T0(s).megas||0,5],400,'mega'],
 ['h10','Loud and clear','Clear wave 10 in Hold the Line',s=>[best(s,'hold'),10],600,'radar'],
 ['bz','Against the clock','Clear wave 10 in Blitz',s=>[best(s,'blitz'),10],600,'clock'],
 ['br','Boss of bosses','Win 7 fights in Boss Rush',s=>[best(s,'rush'),7],2000,'skull'],
 ['sg','Dug in','Clear wave 5 in Siege',s=>[best(s,'siege'),5],1500,'wave'],
 ['tc','Clash of giants','Clear wave 10 in Titan Clash',s=>[best(s,'clash'),10],1000,'mega'],
 ['maps','World tour','Fight on every map',(s,x)=>[(T0(s).maps||[]).length,x.maps],500,'map'],
 ['tw','Asking for trouble','Clear wave 5 with 3 twists on',s=>[T0(s).tw3||0,1],800,'storm'],
 ['lb','New legs','Buy your first limb',s=>[limbs(s),1],60,'legs'],
 ['lb20','Spare parts','Own 20 limbs',s=>[limbs(s),20],1000,'legs'],
 ['six','One of a kind','Change all six parts of one mech',s=>[full(s),6],700,'gun'],
 ['f10','Full garage','Own 10 mechs',s=>[s.own.f.length,10],1000,'gun'],
 ['met','Know your enemy','Destroy one of every enemy',s=>[s.met.length,Object.keys(FOES).length+4],2500,'eye'],
].map(([k,n,d,f,r,ic])=>({k,n,d,f,r,ic}));
