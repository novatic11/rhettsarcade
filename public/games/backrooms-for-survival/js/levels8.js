// The restricted passage: one long way through a part of the building nobody was meant to see. It ends at the Null Area.
// Its rules are in rules8.js, its props in props-end.js.
const Q=Math.PI/2,P=Math.PI;
export const BUILD8=finish=>({
 limit(b){const{R}=b;
  b.room(8,8,16,15,0);b.room(11,15,13,29,0);b.gate(12,21,2,true);b.gates[0].t='tapegate';
  b.hall(7,29,25,41,1,1);b.room(25,34,45,36,0);b.gate(32,35,2,false);b.gates[1].t='steeldoor';
  b.hall(45,25,65,45,2,5);b.room(55,45,57,61,0);b.gate(56,51,2,true);b.gates[2].t='crossgate';
  b.room(21,59,57,61,3);b.hall(7,55,21,65,3,2);
  b.way('elec',12,8,0);const end=b.wall('nulldoor',7,60,Q,1.05);
  // What was left behind: a guard post, a stopped pump hall, and things pushed against the way in.
  b.add('desk',14.5,34,Q);b.add('chair',15.8,34.2,-Q);b.add('pc',14.5,34,Q);b.add('desk',20,38.8,P);b.add('chair',20.2,37.5,.3);b.wall('cabinet',22,29,0,.45);b.wall('cabinet',21,29,0,.45);b.wall('notice',16,29,0,.55);b.wall('lockers',9,41,P,.95);b.add('boxes',8.2,30.4,.3);b.add('boxes',23.8,40,1.1);b.add('bin',17.4,34,0);
  for(const[x,z]of[[50,30],[60,30],[50,40],[60,40]])b.add('tank',x,z,R()*6);b.add('pump',55,30,0);b.add('pump',55,40.4,P);for(const[x,z,a]of[[47,36.6,.3],[47.8,37.5,1.2],[63.4,27,.4],[63,28.2,2]])b.add('boxes',x,z,a);b.wall('danger',50,25,0,.35);b.wall('pipes',65,35,-Q,1.1);b.wall('valve',45,41,Q,.4);b.wall('breaker',60,25,0,.5);
  b.wall('stopsign1',8,12,Q,.25);b.wall('stopsign2',11,26.5,Q,.25);b.wall('stopsign1',29,34,0,.25);b.wall('stopsign3',40,36,P,.25);b.wall('stopsign2',53,45,P,.25);b.wall('stopsign3',57,55,-Q,.25);b.wall('stopsign1',46,59,0,.25);b.wall('stopsign3',33,61,P,.25);
  // Light that gives up a little at a time.
  b.lamp(12,11.5,0,1);b.lamp(12,18,'tube',.9);b.lamp(12,25,0,.7);b.lamp(12,33,0,1);b.lamp(20,33,'tube',1);b.lamp(16,38,0,.7);for(const x of[28,35,42])b.lamp(x,35,x===35?'tube':0,.8);b.lamps(49,29,62,42,6,6,{gain:1.1,dead:.45,flick:.12});b.lamp(56,48,0,.8);b.lamp(56,57,'tube',.7);
  for(const[x,g]of[[51,.7],[45,.55],[38,.4],[31,.25]])b.lamp(x,60,x===45?'tube':0,g);b.lights.push({x:8.4,y:1.6,z:60,n:[1,0,0],u:[0,.9,0],v:[0,0,.6],id:0,gain:.9,off:1,col:[1,.35,.95]});
  b.scatter(['paper','paper','tile'],26,.3,[7,8,57,61]);
  const bits=Array.from({length:26},(_,i)=>b.mover('shard'+i%5,30,60));
  return finish(b,{end,bits,wet:[[56,33,2.5],[38,60,2]]});},
});
