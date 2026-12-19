// Builds worlds out of pieces: roads, city blocks, forests and villages. Starter worlds and the editor's district tools both use it.
import './library.js';
import {modelOf,shapeOf} from './models.js';
import {CELL,packPaint} from './ground.js';
import {kindOf} from './kit.js';
import {Terrain} from './terrain.js';
import {slim} from './clean.js';
import {KINDS,MISSION,EVENT,WORLD_PROPS,full} from './kit.js';
/** What each kind of neighbourhood is made of. gap is the space between buildings; ground is the paint under them. */
export const DISTRICTS={
 downtown:{name:'Downtown',list:['office-block','glass-tower','stepped-tower','round-corner','hotel','glass-tower','bank','concrete-flats','office-block'],ground:'c',gap:2,street:['street-lamp','oak','hydrant','street-lamp','bench','trash-can','planter','newsstand'],inner:['planter','bench','vending-machine']},
 town:{name:'Town centre',list:['shop-row','corner-shop','brick-flats','diner','balcony-flats','burger-bar','town-house','cinema','brick-flats','shop-row'],ground:'c',gap:1.5,street:['street-lamp','birch','mailbox','street-lamp','parking-meter','umbrella-table','bus-stop','phone-box'],inner:['dumpster','trash-bags','crate']},
 suburb:{name:'Suburb',list:['family-house','cottage','villa','town-house','family-house'],ground:'g',gap:5,street:['old-lamp','oak','mailbox','birch','hydrant'],inner:['oak','bush','swing-set','picnic-table','basketball-hoop','autumn-tree','flowers'],fence:true},
 industrial:{name:'Factories',list:['warehouse','factory','warehouse','construction','gas-station'],ground:'c',gap:4,street:['street-lamp','power-pole','barrier'],inner:['container','container','barrel','tnt-barrel','tyre-stack','pallet','crate','dumpster','silo']},
 civic:{name:'Public buildings',list:['town-hall','museum','police-station','hospital','fire-station','school'],ground:'b',gap:4,street:['street-lamp','flag-pole','planter','street-lamp','bench'],inner:['statue','fountain','oak','planter']},
 park:{name:'Park',list:[],ground:'g',gap:3,street:['old-lamp','bench','oak'],inner:['oak','birch','cherry-tree','flowers','bush','picnic-table','swing-set','slide','oak','autumn-tree','fountain','rock','hedge'],many:15},
 forest:{name:'Forest',list:[],ground:'g',gap:3,street:[],inner:['pine','pine','oak','birch','pine','bush','mushroom','log','rock','stump','redwood'],many:34},
 farm:{name:'Farm',list:['barn','cottage'],ground:'g',gap:8,street:['picket-fence'],inner:['hay-bale','hay-bale','silo','windmill','scarecrow','well','oak'],field:true},
 neon:{name:'Future city',list:['cyber-tower','glass-tower','cyber-tower','round-corner','power-plant'],ground:'b',gap:2,street:['cyber-sign','street-lamp','vending-machine','server-rack'],inner:['energy-core','cyber-sign','satellite']},
 oldtown:{name:'Old village',list:['cottage','log-cabin','church','cottage','barn','haunted-house'],ground:'d',gap:4,street:['old-lamp','well','picket-fence','oak'],inner:['hay-bale','crate','barrel','oak','well']}
};
export class Maker3{
 constructor(p={},seed=7){this.p={...full(WORLD_PROPS,{}),...p};this.n=this.p.size;this.half=this.n*CELL/2;this.cells=new Array(this.n*this.n).fill('.');this.objects=[];this.missions=[];this.events=[];this.boxes=[];this.q=seed*7919+13;this.id=0;this.T=null;}
 rnd(a=0,b=1){this.q=(Math.imul(this.q,1664525)+1013904223)>>>0;return a+(b-a)*(this.q/4294967296);}
 pick(a){return a[Math.floor(this.rnd()*a.length)];}
 mid(i){return (i+.5)*CELL-this.half;}
 land(x,z){this.T||=new Terrain({p:this.p,high:'',paint:''});return this.T.at(x,z);}
 paint(i0,j0,i1,j1,c){for(let j=Math.max(0,j0);j<=Math.min(this.n-1,j1);j++)for(let i=Math.max(0,i0);i<=Math.min(this.n-1,i1);i++)this.cells[j*this.n+i]=c;return this;}
 at(i,j){return this.cells[j*this.n+i];}
 /** Adds one thing. Returns its id, so missions and events can point at it. */
 add(m,x,z,o={}){const t=o.t||kindOf(m);if(!t)throw Error('No model called '+m);const q={id:o.id||t[0]+(++this.id),t};if(m)q.m=m;q.x=Math.round(x*10)/10;q.z=Math.round(z*10)/10;for(const k of ['y','r','s','c','n'])if(o[k])q[k]=o[k];if(o.p){const s=slim(KINDS[t].props,{...full(KINDS[t].props,{}),...o.p});if(Object.keys(s).length)q.p=s;}this.objects.push(q);return q.id;}
 zone(k,x,z,p={},o={}){return this.add('',x,z,{...o,t:'zone',p:{k,...p}});}
 start(x,z,r=0,o={}){return this.add('',x,z,{...o,t:'start',r});}
 sign(s,x,z,p={},o={}){return this.add('',x,z,{...o,t:'sign',p:{s,...p}});}
 mission(name,k,p={}){const id='m'+(this.missions.length+1);this.missions.push({id,...slim(MISSION,{...full(MISSION,{}),name,k,...p})});return id;}
 event(name,when,p,...acts){const id='e'+(this.events.length+1);this.events.push({id,...slim(EVENT,{...full(EVENT,{}),name,when,...p,do:acts.map(a=>({...a}))})});return id;}
 /** Keeps track of where big things stand, so they don't overlap. */
 free(x,z,w,d,gap=0){return !this.boxes.some(b=>Math.abs(b[0]-x)<(b[2]+w)/2+gap&&Math.abs(b[1]-z)<(b[3]+d)/2+gap);}
 take(x,z,w,d){this.boxes.push([x,z,w,d]);}
 foot(m,r=0){const s=shapeOf(m).size,R=modelOf(m).rooms,w=R?R.n[0]*R.size[0]:s[0],d=R?R.n[2]*R.size[2]:s[2];return Math.abs(Math.round(r/90))%2?[d,w]:[w,d];}
 /** Places something only where there is room. */
 fit(m,x,z,o={},gap=.6){const [w,d]=this.foot(m,o.r||0);if(!this.free(x,z,w,d,gap))return null;this.take(x,z,w,d);return this.add(m,x,z,o);}
 /** Straight roads every `step` squares, with room for blocks between. */
 grid(step=6,{from=1,to=this.n-2,code='r'}={}){const l=[];for(let i=from;i<=to;i+=step)l.push(i);const a=l[0],b=l[l.length-1];for(const i of l){this.paint(i,a,i,b,code);this.paint(a,i,b,i,code);}this.lines=l;const out=[];for(let j=0;j<l.length-1;j++)for(let i=0;i<l.length-1;i++)out.push({i:l[i]+1,j:l[j]+1,n:step-1,a:i,b:j,of:l.length-1});return out;}
 /** Fills a square of cells with a neighbourhood. */
 block(i,j,n,kind,{m=n,skip=[]}={}){
  const D=DISTRICTS[kind];this.paint(i,j,i+n-1,j+m-1,D.ground);const x0=i*CELL-this.half,z0=j*CELL-this.half,x1=x0+n*CELL,z1=z0+m*CELL,edge=2.6,made=[];
  if(D.field)this.paint(i+1,j+1,i+n-2,j+m-2,'f');
  // Buildings stand around the edge and face the street.
  if(D.list.length)for(const side of this.rnd()<.5?[0,1,2,3]:[2,3,0,1]){const along=side<2?x1-x0:z1-z0;let at=edge;for(let g=0;g<14&&at<along-edge-6;g++){const id=this.pick(D.list),r=[180,0,90,270][side],[w,d]=this.foot(id,0);if(at+w>along-edge){at+=3;continue;}const c=at+w/2,x=side===0?x1-c:side===1?x0+c:side===2?x1-edge-d/2:x0+edge+d/2,z=side===0?z0+edge+d/2:side===1?z1-edge-d/2:side===2?z1-c:z0+c,[W,H]=this.foot(id,r);if(Math.max(W,H)>(Math.min(x1-x0,z1-z0)-edge*2)||!this.free(x,z,W,H,D.gap*.5)||x-W/2<x0+1||x+W/2>x1-1||z-H/2<z0+1||z+H/2>z1-1){at+=4;continue;}this.take(x,z,W,H);const c0=modelOf(id).paint?this.pick(D.paints||['#d8cfc0','#c96f4a','#e8ddc4','#9fb4c4','#d9a066','#b8c4a8','#cfd6dd','#e2b8a0']):undefined;made.push(this.add(id,x,z,{r,c:c0}));at+=w+D.gap+this.rnd(0,D.gap);}}
  // Things along the pavement.
  if(D.street.length)for(const side of [0,1,2,3]){const len=side<2?x1-x0:z1-z0;for(let t=4+this.rnd(0,3),q=0;t<len-3;t+=this.rnd(7,11),q++){const id=q%2?this.pick(D.street):D.street[0],o=1.1,x=side===0||side===1?x0+t:side===2?x1-o:x0+o,z=side===0?z0+o:side===1?z1-o:z0+t,r=[180,0,90,270][side],[w,d]=this.foot(id,r);if(this.free(x,z,w,d,.2)&&!skip.includes(id)){this.take(x,z,w,d);this.add(id,x,z,{r,s:modelOf(id).cat==='nature'?Math.round(this.rnd(.7,1)*10)/10:undefined});}}}
  const many=D.many||5;for(let q=0,g=0;q<many&&g<many*4;g++){const id=this.pick(D.inner),x=this.rnd(x0+4,x1-4),z=this.rnd(z0+4,z1-4),r=this.pick([0,90,180,270]);if(this.fit(id,x,z,{r:modelOf(id).cat==='nature'?Math.round(this.rnd(0,359)):r,s:modelOf(id).cat==='nature'?Math.round(this.rnd(.8,1.35)*10)/10:undefined},.8))q++;}
  return made;}
 /** Scatters things over wild ground. ok decides where. */
 scatter(list,n,{x0=-this.half+6,z0=-this.half+6,x1=this.half-6,z1=this.half-6,gap=1.5,ok=null,s=[.8,1.4]}={}){for(let q=0,g=0;q<n&&g<n*6;g++){const x=this.rnd(x0,x1),z=this.rnd(z0,z1),i=Math.floor((x+this.half)/CELL),j=Math.floor((z+this.half)/CELL),c=this.at(i,j);if('rtcb'.includes(c)&&c!=='.'||ok&&!ok(x,z,this.land(x,z)))continue;if(this.fit(this.pick(list),x,z,{r:Math.round(this.rnd(0,359)),s:Math.round(this.rnd(...s)*10)/10},gap))q++;}return this;}
 /** A clear place near a spot, for putting a car or a person down. */
 near(x,z,w=3,d=5){for(let r=0;r<40;r+=2)for(let a=0;a<8;a++){const X=x+Math.sin(a*.785)*r,Z=z+Math.cos(a*.785)*r;if(this.free(X,Z,w,d,.4))return [X,Z];}return [x,z];}
 put(m,x,z,o={}){const [w,d]=m?this.foot(m):[1,1],[X,Z]=this.near(x,z,Math.max(w,1),Math.max(d,1));this.take(X,Z,w,d);return this.add(m,X,Z,o);}
 scene(id,name){return {id,name,kind:'level',p:slim(WORLD_PROPS,this.p),high:'',paint:this.cells.some(c=>c!=='.')?packPaint(this.cells):'',objects:this.objects,missions:this.missions,events:this.events};}
}
