import {WIDTH,HEIGHT,updateGame,chooseUpgrade,nextRound,startRun,createGame,clamp} from './engine.js';
// A small autopilot. It plays the demo fight behind the title screen (and helps check balance).
export function botInput(g,skill=1,home=.5){
  const p=g.player,b=g.boss,input={left:false,right:false,thrust:false,dash:false,aimX:b.x+b.vx*.25,aimY:b.y+b.vy*.25};
  const threats=g.projectiles.filter(q=>q.owner==='boss'&&!(q.delay>.4)&&Math.hypot(q.x-p.x,q.y-p.y)<420);
  let best=Infinity;
  for(const side of[-1,0,1])for(const thrust of[false,true]){
    let cost=0;
    for(let i=1;i<=6;i++){
      const t=i*.09,x=clamp(p.x+side*p.speed*t,32,WIDTH-32),y=clamp(p.y+p.vy*t+(thrust?-840:920)*t*t/2,32,HEIGHT-34);
      for(const q of threats){const d=Math.hypot(q.x+q.vx*t-x,q.y+q.vy*t-y)-q.radius-10;if(d<26)cost+=(26-d)*(1.4-t)*skill;}
      for(const beam of g.beams){const a=beam.angle+beam.sweep*t,c=Math.abs((x-b.x)*Math.sin(a)-(y-b.y)*Math.cos(a));if((x-b.x)*Math.cos(a)+(y-b.y)*Math.sin(a)>0&&c<55)cost+=(55-c)*skill;}
      for(const m of g.mines){const d=Math.hypot(m.x-x,m.y-y);if(d<60)cost+=(60-d)*skill;}
      if(i===6)cost+=Math.abs(y-HEIGHT*.6)*.03+Math.max(0,Math.abs(x-WIDTH*home)-(home===.5?380:150))*.05+Math.max(0,210-Math.hypot(b.x-x,b.y-y))*.03;
    }
    if(cost<best){best=cost;input.left=side<0;input.right=side>0;input.thrust=thrust;}
  }
  input.dash=best>60;return input;
}
export function createDemo(){
  const g=createGame(),enter=()=>{g.player.x=940;g.boss.x=1100;},restart=()=>{startRun(g);enter();g.player.maxHp=g.player.hp=400;g.player.dashUnlocked=true;g.countdown=.1;};restart();
  return{game:g,step(dt){
    if(g.phase==='dead'||g.round>6)restart();
    while(g.phase==='upgrade_player'||g.phase==='upgrade_boss')chooseUpgrade(g,Math.floor(Math.random()*g.choices.length));
    if(g.phase==='ready'){nextRound(g);enter();g.countdown=.6;}
    updateGame(g,dt,botInput(g,1,.72));
  }};
}
