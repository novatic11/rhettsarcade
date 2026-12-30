// The rules of the restricted passage: three barriers, each one more of a hint, and a door that is not a door.
import {near,hyp} from './kit.js';
export const RULES8={
 limit:{talk:['A crawlspace that somebody taped off, signed off and bolted. And I’m in it. Curiosity: one. Survival instinct: on lunch.','No level number. There’s a number plate, but the number has been scratched off. Thoroughly.'],shut:'',
  goal:(g,s)=>['Turn back, or pull down the tape','Turn back, or open the red door','Turn back, or break the boards','Turn back'][s.n],
  start(g,s){s.n=0;s.said=0;s.beat=0;},retry(){},
  aims:(g,s)=>{const q=g.map.gates[s.n];return q?[['Tape','Red door','Boards'][s.n],[q.x-Math.sin(q.a)*1.1,q.z-Math.cos(q.a)*1.1]]:['No reading',near(g.map.end,1.2)];},
  things(g,s){const q=g.map.gates[s.n];if(q){g.items.push({p:[q.x,1.05,q.z],name:['Pull down the tape','Open the red door','Break the boards'][s.n],hold:{t:[1,1.6,2.2][s.n]},act:()=>{g.shut(q,false);g.check=[...g.pos];g.ev(['throw','clunk','crackle'][s.n],{x:q.x,z:q.z});s.n++;g.say(['“Do not cross.” It’s a suggestion. In capital letters. In triplicate.','It wasn’t even locked. That’s so much worse than locked.','They nailed it shut from THIS side. So nobody was keeping me in. They were keeping something in there.'][s.n-1],4.5);}});}
   else g.item(g.map.end,1.2,.2,'Step through',()=>{g.phase='leave';g.ev('null');});},
  // The nearer the end, the less the place holds together. Loose pieces of colour hang in the air and jump about.
  steady(g,s,dt,p){const e=g.map.end,d=hyp(e.x-p.x,e.z-p.z),far=p.z>58&&p.x<56?Math.max(0,Math.min(1,(50-d)/44)):0;s.near=far;
   for(const[i,l]of[[1,'The lights are giving up. The meter isn’t reading low. It isn’t reading.'],[2,'That’s a colour. Just a colour, by itself, with nothing holding it. That is not how colours work.'],[3,'That door is showing static. Doors don’t have a signal. I should go back. I’m not going back.']])if(s.said<i&&far>[0,.05,.36,.72][i]){s.said=i;g.say(l,4.5);}
   if((s.beat-=dt)<0){s.beat=.35+g.rand()*.7;g.map.bits.forEach((q,i)=>{if(g.rand()<.55)return;const x=52-i*1.55-g.rand()*2;q.off=far<=0||g.rand()<.25;q.x=Math.max(8.5,x);q.z=q.x<21?56+g.rand()*8:59.25+g.rand()*1.5;q.a=g.rand()*6.28;q.hy=Math.floor(g.rand()*3);});if(far>.4&&g.rand()<.4)g.ev('spark',{x:e.x,z:e.z});}}}};
