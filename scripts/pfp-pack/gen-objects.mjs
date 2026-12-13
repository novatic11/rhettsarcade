// Generated one-off objects: invented planets, starships, house crests, festival masks, potions and gems.
// Each comes out of its own small parts kit, gets its own name and differs from the rest of its family.
import {rng,r1,hsl,hueName,poly,rotEllipse,star,circleBand,scallop,spikes,ringHalf,distinct,nameOk,cap,article,listing} from './gen-util.mjs';

const P=(x,y)=>`${r1(x)} ${r1(y)}`;
const W=(keys,boost={})=>Object.fromEntries(keys.map(k=>[k,boost[k]??1]));
const sparkle=(x,y,s,role='w')=>['p',`M${P(x,y-s)}Q${P(x,y)} ${P(x+s,y)}Q${P(x,y)} ${P(x,y+s)}Q${P(x,y)} ${P(x-s,y)}Q${P(x,y)} ${P(x,y-s)}Z`,role];
const heartPath=(x,y,s)=>`M${P(x,y+s*.62)}C${P(x-s*1.15,y-s*.1)} ${P(x-s*.62,y-s*.95)} ${P(x,y-s*.38)}C${P(x+s*.62,y-s*.95)} ${P(x+s*1.15,y-s*.1)} ${P(x,y+s*.62)}Z`;
function uniqueName(R,make,used,tries=4000){for(let t=0;t<tries;t++){const n=make();if(!used.has(n.toLowerCase())&&nameOk(n.replace(/^(House|The) /,''))){used.add(n.toLowerCase());return n;}}throw new Error('ran out of names');}

// ================= Planets =================
const PLANET_TYPES=['gas','rocky','ocean','ice','lava','candy','storm','moon'];
const PDESC={gas:'gas giant',rocky:'rocky world',ocean:'ocean world',ice:'ice world',lava:'lava world',candy:'polka-dot planet',storm:'storm giant',moon:'cratered moon'};
function makePlanet(n){
 const R=rng('planet:'+n),type=R.pick(PLANET_TYPES),rings=R.weighted({none:3,thin:2,wide:2,double:1}),moons=R.weighted({0:3,1:3,2:2,3:1}),halo=R.chance(.45);
 const h=R.range(0,360),m=type==='lava'?hsl(h*.1,.45,.2):type==='moon'?hsl(h,.08,R.range(.6,.75)):type==='ice'?hsl(R.range(180,230),.45,.82):hsl(h,R.range(.45,.7),R.range(.5,.66));
 const m2=type==='lava'?hsl(h*.1,.4,.13):type==='ocean'?hsl(h+R.pick([100,140,-100]),.5,.55):hsl(h+R.pick([25,-25,40]),.55,R.range(.35,.75));
 const a=type==='lava'?hsl(R.range(10,45),.95,.58):hsl(h+R.pick([150,180,200]),.55,.72),a2=hsl(h+R.pick([60,-60,90]),.6,.66);
 const tilt=R.range(-26,26),big=rings==='none'&&moons<2,r=big?R.range(42,48):rings==='none'?R.range(36,42):R.range(30,35);
 const cx=80+(moons&&rings==='none'?R.range(-8,8):0),cy=84+(moons?R.range(-4,6):0);
 const s=[];
 if(halo)s.push(['c',r1(cx),r1(cy),r1(r+9),'ag']);
 const R1=r*1.72,ry=R1*R.range(.22,.32);
 const ring=(front)=>{const out=[];
  if(rings==='thin')out.push(['p',ringHalf(cx,cy,R1,ry,5,tilt,front),'a']);
  if(rings==='wide')out.push(['p',ringHalf(cx,cy,R1+4,ry+1.5,14,tilt,front),'a']);
  if(rings==='double'){out.push(['p',ringHalf(cx,cy,R1+8,ry+3,6,tilt,front),'a']);out.push(['p',ringHalf(cx,cy,R1-3,ry-1,5,tilt,front),'a2']);}
  return out;};
 s.push(...ring(false));
 s.push(['c',r1(cx),r1(cy),r1(r),'m']);
 const inside=(k)=>{const a2_=R.range(0,Math.PI*2),d=R.range(0,r*k);return [cx+d*Math.cos(a2_),cy+d*Math.sin(a2_)];};
 let detail='';
 if(type==='gas'||type==='storm'){
  const nb=R.int(3)+3;for(let i=0;i<nb;i++){const y=cy-r+(i+.5)*(2*r/nb)+R.range(-4,4),w=R.range(3,9);const d=circleBand(cx,cy,r,y-w/2,y+w/2);if(d)s.push(['p',d,i%2?'m2':'a2']);}
  if(type==='storm'){const [x,y]=inside(.4);s.push(['e',r1(x),r1(y),r1(r*.3),r1(r*.17),'m2'],['e',r1(x),r1(y),r1(r*.15),r1(r*.08),'a2']);}
  detail=type==='storm'?'a great storm eye':'swirling bands';
 }else if(type==='rocky'||type==='moon'){
  const nc=R.int(3)+4;for(let i=0;i<nc;i++){const [x,y]=inside(.62),cr=R.range(4,10);s.push(['c',r1(x),r1(y),r1(cr),'m2'],['p',`M${P(x-cr*.7,y-cr*.4)}A${r1(cr)} ${r1(cr)} 0 0 1 ${P(x+cr*.7,y-cr*.4)}`,'ks']);}
  detail='deep craters';
 }else if(type==='ocean'){
  const nc=R.int(3)+2;for(let i=0;i<nc;i++){const [x,y]=inside(.5);s.push(['p',scallop(x,y,R.range(7,13),R.range(5,10),R.int(3)+6,.7,R.range(0,60)),'m2']);}
  const cap=circleBand(cx,cy,r,cy-r,cy-r*.78);if(cap)s.push(['p',cap,'w']);detail='green continents';
 }else if(type==='ice'){
  for(const [y1,y2] of [[cy-r,cy-r*.55],[cy+r*.62,cy+r]]){const d=circleBand(cx,cy,r,y1,y2);if(d)s.push(['p',d,'w']);}
  s.push(['p',`M${P(cx-r*.6,cy-r*.1)}l${r1(r*.3)} ${r1(r*.15)}l${r1(r*.2)} ${r1(-r*.2)}l${r1(r*.35)} ${r1(r*.18)}M${P(cx-r*.2,cy+r*.3)}l${r1(r*.25)} ${r1(-r*.12)}l${r1(r*.3)} ${r1(r*.1)}`,'ks']);detail='frozen poles';
 }else if(type==='lava'){
  s.push(['p',`M${P(cx-r*.75,cy-r*.3)}q${r1(r*.3)} ${r1(r*.25)} ${r1(r*.55)} ${r1(r*.05)}t${r1(r*.5)} ${r1(r*.2)}t${r1(r*.45)} ${r1(-r*.15)}M${P(cx-r*.55,cy+r*.35)}q${r1(r*.25)} ${r1(-r*.2)} ${r1(r*.5)} 0t${r1(r*.55)} ${r1(r*.1)}M${P(cx,cy-r*.8)}q${r1(-r*.1)} ${r1(r*.3)} ${r1(r*.1)} ${r1(r*.45)}`,'as']);
  for(let i=0;i<3;i++){const [x,y]=inside(.55);s.push(['c',r1(x),r1(y),r1(R.range(3,6)),'ag']);}detail='rivers of lava';
 }else if(type==='candy'){
  for(let i=0;i<7;i++){const [x,y]=inside(.72);s.push(['c',r1(x),r1(y),r1(R.range(3,6.5)),i%2?'m2':'a2']);}detail='candy-coloured spots';
 }
 s.push(['p',`M${P(cx-r*.55,cy-r*.55)}A${r1(r*.8)} ${r1(r*.8)} 0 0 1 ${P(cx+r*.05,cy-r*.82)}`,'as']);
 s.push(...ring(true));
 const spots=[[22,30],[138,36],[30,132],[134,128],[132,78],[26,84]];const moonList=[];
 for(let i=0;i<moons;i++){const [x,y]=spots[(n+i*2)%spots.length],mr=R.range(5,9);moonList.push(1);s.push(['c',x,y,r1(mr),'a2'],['c',r1(x+mr*.3),r1(y-mr*.2),r1(mr*.3),'m2']);}
 s.push(sparkle(...[[30,24],[132,134],[136,24]][n%3],5));
 const traits=[type,rings,moons,halo,Math.floor(h/45),Math.round(r/5),tilt>0];
 return {traits,colors:{m,m2,a,a2},shapes:s,desc:{type,rings,moons,detail,hue:hueName(h,.6,.6)}};
}
export function planets(count,used){
 const R=rng('planet-names'),A=['Ve','Or','Ka','Ze','Lu','Tho','Pra','Qui','Xa','Mi','Sa','Ne','Ry','Bo','Ula','Isa','Eto','Cy','Dra','Fae','Gal','Hy','Ju','Ost','Pel','Tra','Vy','Yo','Zan','Kor','Al','Bel','Cas','Del','Er','Fi'],B=['ssra','bin','lis','rion','thos','mara','dune','vex','lune','kar','phis','nea','tor','rix','oma','sene','vani','dor','quel','tis','mir','lon','vos','nara','pex','thys','ruun','zell'],C=['','',' II',' III',' IV',' V',' VI',' Prime',' Minor',' Major',' b',' c'];
 return distinct(count,3,makePlanet).map(p=>{
  const name=uniqueName(R,()=>R.pick(A)+R.pick(B)+R.pick(C),used),d=p.desc;
  const extra=[d.rings!=='none'&&(d.rings==='double'?'two rings':d.rings==='wide'?'broad rings':'a thin ring'),d.moons?`${['','one moon','two moons','three moons'][d.moons]}`:'',d.detail].filter(Boolean);
  return {id:name.toLowerCase().replace(/ /g,'-'),name,group:'space',family:'planet',colors:p.colors,shapes:p.shapes,note:cap(`${article(d.hue)} ${d.hue} ${PDESC[d.type]} with ${listing(extra.slice(0,3))}.`)};
 });
}

// ================= Starships =================
const HULLS={
 needle:{w:16,top:22,make:(c)=>[['p',`M80 22C95 40 97 72 96 118H64C63 72 65 40 80 22Z`,'m']]},
 bullet:{w:24,top:26,make:()=>[['p',`M80 26C102 28 105 70 104 118H56C55 70 58 28 80 26Z`,'m']]},
 wedge:{w:34,top:24,make:()=>[['p',`M80 22Q84 22 86 28L116 112Q118 120 110 120H50Q42 120 44 112L74 28Q76 22 80 22Z`,'m']]},
 pod:{w:32,top:44,make:()=>[['p',`M80 40C104 40 114 64 114 86C114 108 100 120 80 120C60 120 46 108 46 86C46 64 56 40 80 40Z`,'m'],['p',`M70 44L80 26L90 44Z`,'m']]},
 block:{w:28,top:34,make:()=>[['r',52,46,56,74,8,'m'],['r',62,32,36,20,6,'m']]},
 twin:{w:40,top:34,make:()=>[['r',42,40,26,80,13,'m'],['r',92,40,26,80,13,'m'],['r',62,62,36,24,6,'m']]},
 saucer:{w:56,top:62,make:()=>[['e',80,96,60,19,'m']]},
};
const WINGS={
 none:()=>[],
 delta:h=>[['p',poly([[80-h.w+6,62],[80-h.w-36,118],[80-h.w+2,114]]),'m2'],['p',poly([[80+h.w-6,62],[80+h.w+36,118],[80+h.w-2,114]]),'m2']],
 swept:h=>[-1,1].map(s=>['p',poly([[80+s*(h.w-4),80],[80+s*(h.w+30),102],[80+s*(h.w+34),124],[80+s*(h.w-2),110]]),'m2']),
 stubby:h=>[-1,1].map(s=>['r',r1(80+(s>0?h.w-6:-h.w-16)),78,22,22,5,'m2']),
 ring:h=>[['p',ringHalf(80,92,h.w+26,14,7,0,false),'m2']],
 fins:h=>[-1,1].map(s=>['p',poly([[80+s*(h.w-6),96],[80+s*(h.w+18),128],[80+s*(h.w-4),122]]),'m2']),
 forward:h=>[-1,1].map(s=>['p',poly([[80+s*(h.w-4),98],[80+s*(h.w+30),58],[80+s*(h.w+34),66],[80+s*(h.w+2),116]]),'m2']),
};
const COCKPITS={
 bubble:h=>[['e',80,r1(h.top+24),9,12,'w'],['e',77,r1(h.top+20),3,5,'ag']],
 slit:h=>[['r',68,r1(h.top+22),24,6,3,'k']],
 port:h=>[['c',80,r1(h.top+28),9,'w'],['c',80,r1(h.top+28),9,'ks']],
 triple:h=>[-11,0,11].map(dx=>['c',80+dx,r1(h.top+30+Math.abs(dx)*.2),4.2,'w']),
 canopy:h=>[['p',`M80 ${r1(h.top+10)}C88 ${r1(h.top+16)} 89 ${r1(h.top+34)} 80 ${r1(h.top+40)}C71 ${r1(h.top+34)} 72 ${r1(h.top+16)} 80 ${r1(h.top+10)}Z`,'a2']],
};
const ENGINES={
 single:()=>[['p',`M72 118Q80 156 88 118Z`,'a'],['p',`M76 118Q80 140 84 118Z`,'w']],
 twin:h=>[-1,1].flatMap(s=>[['p',`M${80+s*14-6} 118Q${80+s*14} 150 ${80+s*14+6} 118Z`,'a'],['p',`M${80+s*14-3} 118Q${80+s*14} 136 ${80+s*14+3} 118Z`,'w']]),
 triple:()=>[-18,0,18].flatMap(dx=>[['p',`M${74+dx} 118Q${80+dx} ${dx?144:152} ${86+dx} 118Z`,'a']]),
 ion:()=>[['c',80,126,11,'ag'],['c',80,124,6,'a']],
 beam:()=>[['p',poly([[64,112],[96,112],[112,154],[48,154]]),'ag']],
};
const DECALS={
 none:()=>[],
 stripe:h=>[['r',76,r1(h.top+46),8,40,3,'a2']],
 chevrons:h=>[['p',`M70 ${r1(h.top+56)}L80 ${r1(h.top+50)}L90 ${r1(h.top+56)}M70 ${r1(h.top+66)}L80 ${r1(h.top+60)}L90 ${r1(h.top+66)}`,'as']],
 band:h=>[['r',r1(80-h.w+3),r1(h.top+52),r1(2*h.w-6),8,2,'a2']],
 star:h=>[['p',star(80,h.top+62,8,3.6),'a2']],
 dots:h=>[-1,0,1].map(k=>['c',80+k*9,r1(h.top+60),3,'a2']),
};
const NOSES={none:()=>[],ball:h=>[['p',`M80 ${r1(h.top)}V${r1(h.top-10)}`,'ks'],['c',80,r1(h.top-12),3.6,'a']],spike:h=>[['p',poly([[77,h.top+4],[83,h.top+4],[80,h.top-12]]),'a2']]};
const SHIP_ADJ=['Silver','Crimson','Swift','Lucky','Quiet','Bright','Iron','Paper','Velvet','Copper','Starlit','Midnight','Sunny','Hollow','Brave','Little','Distant','Restless','Merry','Humble','Wandering','Dusky','Gentle','Rapid','Patient','Sleepy','Jolly','Frosty','Amber','Scarlet','Cobalt','Ivory','Thistle','Hazel','Saffron','Orchid','Rusty','Nimble','Daring','Steady'];
const SHIP_NOUN=['Heron','Lark','Kestrel','Wren','Arrow','Lantern','Drifter','Runner','Pioneer','Nomad','Pebble','Seedling','Moth','Finch','Marlin','Dart','Skipper','Ranger','Pilgrim','Swallow','Comet Cat','Teacup','Thimble','Kite','Tern','Plover','Minnow','Acorn','Sparrow','Gull','Dragonfly','Otter','Bobbin','Compass','Lamplighter','Tinderbox','Pathfinder','Wayfarer','Courier','Ferry'];
const SHIP_DESC={needle:'needle-nosed',bullet:'bullet-shaped',wedge:'wedge-shaped',pod:'round-bellied',block:'boxy',twin:'twin-hulled',saucer:'saucer-shaped'};
function makeShip(n){
 const R=rng('ship:'+n),hull=R.pick(Object.keys(HULLS)),H=HULLS[hull],saucer=hull==='saucer';
 const wings=saucer?'none':R.pick(Object.keys(WINGS)),cockpit=saucer?'bubble':R.pick(Object.keys(COCKPITS)),engines=saucer?R.pick(['beam','ion']):R.weighted(W(Object.keys(ENGINES),{beam:0})),decal=saucer?R.pick(['none','dots']):R.pick(Object.keys(DECALS)),nose=saucer||hull==='twin'?'none':R.pick(Object.keys(NOSES));
 const h={...H};const hh=R.range(0,360);
 const m=R.chance(.35)?hsl(hh,.08,.88):hsl(hh,R.range(.4,.6),R.range(.55,.68)),m2=hsl(hh+R.pick([0,30,180,-30]),.5,R.range(.38,.55)),a=R.pick(['#ff9f1c','#4df0ff','#ff4d6d','#b6ff4d','#ff7bf0','#ffd23f']),a2=hsl(hh+R.pick([150,190,210]),.7,.58);
 const s=[...ENGINES[engines](h),...WINGS[wings](h),...H.make(h)];
 if(saucer)s.push(['p',`M54 94A26 24 0 0 1 106 94Z`,'w'],['p',`M60 92A20 18 0 0 1 100 92`,'ks'],...[-36,-18,0,18,36].map(dx=>['c',80+dx,104,3.2,'a2']));
 if(wings==='ring')s.push(['p',ringHalf(80,92,h.w+26,14,7,0,true),'m2']);
 s.push(...COCKPITS[cockpit](h),...DECALS[decal](h),...NOSES[nose](h));
 s.push(sparkle(...[[26,30],[134,28],[24,128],[136,132]][n%4],5),['c',[140,22,138,28][n%4],[64,60,98,92][n%4],1.8,'w']);
 return {traits:[hull,wings,cockpit,engines,decal,nose,Math.floor(hh/60)],colors:{m,m2,a,a2},shapes:s,hull,wings,engines};
}
export function ships(count,used){
 const R=rng('ship-names');
 return distinct(count,3,makeShip).map(p=>{
  const name=uniqueName(R,()=>'The '+R.pick(SHIP_ADJ)+' '+R.pick(SHIP_NOUN),used);
  const bits=[p.wings!=='none'&&{delta:'delta wings',swept:'swept wings',stubby:'stubby wings',ring:'a ring wing',fins:'tail fins',forward:'forward-swept wings'}[p.wings],{single:'one big thruster',twin:'twin thrusters',triple:'three thrusters',ion:'a humming ion drive',beam:'a tractor beam'}[p.engines]].filter(Boolean);
  return {id:name.toLowerCase().replace(/^the /,'').replace(/ /g,'-'),name,group:'space',family:'ship',colors:p.colors,shapes:p.shapes,note:cap(`${article(SHIP_DESC[p.hull])} ${SHIP_DESC[p.hull]} starship with ${listing(bits)}.`)};
 });
}

// ================= Crests =================
// Shield outlines and the field divisions that fit exactly inside them.
const X0=42,X1=118,CX=80,Y0=28,Y1=98,YB=144;
const SHIELDS={
 heater:{out:(x0=X0,x1=X1,y0=Y0,y1=Y1,yb=YB)=>`M${x0} ${y0}H${x1}V${y1}Q${x1} ${yb-18} ${CX} ${yb}Q${x0} ${yb-18} ${x0} ${y1}Z`,
  right:`M${CX} ${Y0}H${X1}V${Y1}Q${X1} ${YB-18} ${CX} ${YB}Z`,low:y=>`M${X0} ${y}H${X1}V${Y1}Q${X1} ${YB-18} ${CX} ${YB}Q${X0} ${YB-18} ${X0} ${Y1}Z`,lowLeft:y=>`M${X0} ${y}H${CX}V${YB}Q${X0} ${YB-18} ${X0} ${Y1}Z`},
 round:{out:(x0=X0,x1=X1,y0=Y0,y1=Y1-6)=>`M${x0} ${y0}H${x1}V${y1}A${(x1-x0)/2} ${(x1-x0)/2} 0 0 1 ${x0} ${y1}Z`,
  right:`M${CX} ${Y0}H${X1}V${Y1-6}A38 38 0 0 1 ${CX} ${Y1+32}Z`,low:y=>`M${X0} ${y}H${X1}V${Y1-6}A38 38 0 0 1 ${X0} ${Y1-6}Z`,lowLeft:y=>`M${X0} ${y}H${CX}V${Y1+32}A38 38 0 0 1 ${X0} ${Y1-6}Z`},
 banner:{out:(x0=X0,x1=X1,y0=Y0,y1=0,yb=YB)=>`M${x0} ${y0}H${x1}V${yb}L${CX} ${yb-20}L${x0} ${yb}Z`,
  right:`M${CX} ${Y0}H${X1}V${YB}L${CX} ${YB-20}Z`,low:y=>`M${X0} ${y}H${X1}V${YB}L${CX} ${YB-20}L${X0} ${YB}Z`,lowLeft:y=>`M${X0} ${y}H${CX}V${YB-20}L${X0} ${YB}Z`},
};
const DIVISIONS={
 plain:()=>[],
 pale:sh=>[['p',sh.right,'m2']],
 fess:sh=>[['p',sh.low(76),'m2']],
 quartered:sh=>[['r',CX,Y0,X1-CX,48,0,'m2'],['p',sh.lowLeft(76),'m2']],
 chevron:()=>[['p',poly([[X0,88],[CX,52],[X1,88],[X1,98],[CX,64],[X0,98]].map(([x,y],i)=>[x,y-(i>2?0:0)])),'m2']],
 chief:()=>[['r',X0,Y0,X1-X0,24,0,'m2']],
 bend:()=>[['p',poly([[X0,Y0],[X0+24,Y0],[X1,Y0+44],[X1,Y0+66],[X0,Y0+18]]),'m2']],
 pile:()=>[['p',poly([[X0+12,Y0],[X1-12,Y0],[CX,118]]),'m2']],
 fessband:()=>[['r',X0,66,X1-X0,20,0,'m2']],
 paleband:()=>[['r',CX-10,Y0,20,70,0,'m2']],
};
// Charges: small emblems in the shield's metal, centred on (x,y) at scale k.
const CHARGES={
 star:(x,y,k)=>[['p',star(x,y,19*k,8*k),'a']],
 crescent:(x,y,k)=>[['p',`M${P(x+6*k,y-18*k)}A${r1(18*k)} ${r1(18*k)} 0 1 0 ${P(x+6*k,y+18*k)}A${r1(14*k)} ${r1(14*k)} 0 1 1 ${P(x+6*k,y-18*k)}Z`,'a']],
 sun:(x,y,k)=>[['p',spikes(x,y,12*k,21*k,10),'a'],['c',r1(x),r1(y),r1(11*k),'a']],
 tower:(x,y,k)=>[['p',`M${P(x-12*k,y+18*k)}V${r1(y-10*k)}h${r1(-2*k)}v${r1(-9*k)}h${r1(6*k)}v${r1(5*k)}h${r1(4*k)}v${r1(-5*k)}h${r1(8*k)}v${r1(5*k)}h${r1(4*k)}v${r1(-5*k)}h${r1(6*k)}v${r1(9*k)}h${r1(-2*k)}V${r1(y+18*k)}Z`,'a'],['p',`M${P(x-5*k,y+18*k)}V${r1(y+8*k)}A${r1(5*k)} ${r1(5*k)} 0 0 1 ${P(x+5*k,y+8*k)}V${r1(y+18*k)}Z`,'k']],
 key:(x,y,k)=>[['c',r1(x),r1(y-10*k),r1(9*k),'a'],['c',r1(x),r1(y-10*k),r1(3.6*k),'k'],['r',r1(x-2.5*k),r1(y-2*k),r1(5*k),r1(22*k),1,'a'],['r',r1(x+2*k),r1(y+11*k),r1(7*k),r1(4*k),1,'a'],['r',r1(x+2*k),r1(y+16*k),r1(5*k),r1(4*k),1,'a']],
 tree:(x,y,k)=>[['r',r1(x-3*k),r1(y+4*k),r1(6*k),r1(15*k),1,'a'],['c',r1(x),r1(y-8*k),r1(12*k),'a'],['c',r1(x-9*k),r1(y),r1(8*k),'a'],['c',r1(x+9*k),r1(y),r1(8*k),'a']],
 flame:(x,y,k)=>[['p',`M${P(x,y-20*k)}C${P(x+16*k,y-4*k)} ${P(x+14*k,y+18*k)} ${P(x,y+18*k)}C${P(x-14*k,y+18*k)} ${P(x-14*k,y+2*k)} ${P(x-6*k,y-6*k)}C${P(x-4*k,y)} ${P(x-2*k,y-12*k)} ${P(x,y-20*k)}Z`,'a']],
 wave:(x,y,k)=>[-9,0,9].map(dy=>['p',`M${P(x-16*k,y+dy*k)}q${r1(4*k)} ${r1(-6*k)} ${r1(8*k)} 0t${r1(8*k)} 0t${r1(8*k)} 0t${r1(8*k)} 0`,'as']),
 bolt:(x,y,k)=>[['p',poly([[x+4*k,y-20*k],[x-10*k,y+2*k],[x-1*k,y+2*k],[x-5*k,y+20*k],[x+10*k,y-4*k],[x+1*k,y-4*k]]),'a']],
 eye:(x,y,k)=>[['p',`M${P(x-18*k,y)}Q${P(x,y-16*k)} ${P(x+18*k,y)}Q${P(x,y+16*k)} ${P(x-18*k,y)}Z`,'a'],['c',r1(x),r1(y),r1(6*k),'k']],
 paw:(x,y,k)=>[['e',r1(x),r1(y+7*k),r1(10*k),r1(8*k),'a'],...[[-11,-4],[-4,-11],[4,-11],[11,-4]].map(([dx,dy])=>['c',r1(x+dx*k),r1(y+dy*k),r1(4.4*k),'a'])],
 leaf:(x,y,k)=>[['p',`M${P(x,y+18*k)}Q${P(x-16*k,y)} ${P(x,y-18*k)}Q${P(x+16*k,y)} ${P(x,y+18*k)}Z`,'a'],['p',`M${P(x,y+14*k)}V${r1(y-12*k)}`,'ks']],
 feather:(x,y,k)=>[['p',`M${P(x-8*k,y+18*k)}Q${P(x-12*k,y-6*k)} ${P(x+10*k,y-20*k)}Q${P(x+8*k,y+4*k)} ${P(x-8*k,y+18*k)}Z`,'a'],['p',`M${P(x-8*k,y+18*k)}Q${P(x-1*k,y-2*k)} ${P(x+8*k,y-16*k)}`,'ks']],
 anchor:(x,y,k)=>[['p',`M${P(x,y-14*k)}V${r1(y+16*k)}M${P(x-8*k,y-6*k)}H${r1(x+8*k)}M${P(x-15*k,y+4*k)}Q${P(x-12*k,y+16*k)} ${P(x,y+16*k)}Q${P(x+12*k,y+16*k)} ${P(x+15*k,y+4*k)}`,'as'],['c',r1(x),r1(y-17*k),r1(4*k),'a']],
 mountain:(x,y,k)=>[['p',poly([[x-20*k,y+14*k],[x-6*k,y-12*k],[x+2*k,y+2*k],[x+8*k,y-6*k],[x+20*k,y+14*k]]),'a']],
 fish:(x,y,k)=>[['e',r1(x-3*k),r1(y),r1(14*k),r1(8*k),'a'],['p',poly([[x+8*k,y],[x+20*k,y-9*k],[x+20*k,y+9*k]]),'a'],['c',r1(x-10*k),r1(y-2*k),r1(2*k),'k']],
 bird:(x,y,k)=>[['p',`M${P(x-20*k,y-6*k)}Q${P(x-8*k,y-2*k)} ${P(x,y+6*k)}Q${P(x+8*k,y-2*k)} ${P(x+20*k,y-6*k)}Q${P(x+8*k,y+4*k)} ${P(x,y+16*k)}Q${P(x-8*k,y+4*k)} ${P(x-20*k,y-6*k)}Z`,'a']],
 rose:(x,y,k)=>[...[0,72,144,216,288].map(a=>{const t=(a-90)*Math.PI/180;return ['c',r1(x+10*k*Math.cos(t)),r1(y+10*k*Math.sin(t)),r1(8*k),'a'];}),['c',r1(x),r1(y),r1(5*k),'m2']],
 sword:(x,y,k)=>[['p',poly([[x-3*k,y+6*k],[x-3*k,y-16*k],[x,y-22*k],[x+3*k,y-16*k],[x+3*k,y+6*k]]),'a'],['r',r1(x-11*k),r1(y+6*k),r1(22*k),r1(4*k),1,'a'],['r',r1(x-2.5*k),r1(y+10*k),r1(5*k),r1(9*k),1,'a'],['c',r1(x),r1(y+21*k),r1(3*k),'a']],
 gear:(x,y,k)=>[['p',spikes(x,y,13*k,18*k,9,-90),'a'],['c',r1(x),r1(y),r1(14*k),'a'],['c',r1(x),r1(y),r1(5*k),'k']],
 heart:(x,y,k)=>[['p',heartPath(x,y,18*k),'a']],
 acorn:(x,y,k)=>[['e',r1(x),r1(y+5*k),r1(10*k),r1(13*k),'a'],['p',`M${P(x-13*k,y-2*k)}Q${P(x,y-18*k)} ${P(x+13*k,y-2*k)}Z`,'a'],['p',`M${P(x,y-12*k)}V${r1(y-19*k)}`,'as']],
 snowflake:(x,y,k)=>[['p',[0,60,120].map(a=>{const t=a*Math.PI/180,dx=18*k*Math.cos(t),dy=18*k*Math.sin(t);return `M${P(x-dx,y-dy)}L${P(x+dx,y+dy)}`;}).join(''),'as']],
 hourglass:(x,y,k)=>[['p',poly([[x-12*k,y-18*k],[x+12*k,y-18*k],[x,y],[x+12*k,y+18*k],[x-12*k,y+18*k],[x,y]]),'a']],
 compass:(x,y,k)=>[['p',star(x,y,21*k,5*k,4,-90),'a']],
 arrow:(x,y,k)=>[['p',poly([[x,y-20*k],[x+12*k,y-6*k],[x+4*k,y-6*k],[x+4*k,y+18*k],[x-4*k,y+18*k],[x-4*k,y-6*k],[x-12*k,y-6*k]]),'a']],
 bell:(x,y,k)=>[['p',`M${P(x-14*k,y+12*k)}Q${P(x-12*k,y-18*k)} ${P(x,y-18*k)}Q${P(x+12*k,y-18*k)} ${P(x+14*k,y+12*k)}Z`,'a'],['c',r1(x),r1(y+15*k),r1(4*k),'a']],
};
const CHARGE_NAMES={star:'a star',crescent:'a crescent moon',sun:'a blazing sun',tower:'a tower',key:'a key',tree:'an oak tree',flame:'a flame',wave:'three waves',bolt:'a lightning bolt',eye:'an open eye',paw:'a paw print',leaf:'a leaf',feather:'a feather',anchor:'an anchor',mountain:'a mountain',fish:'a fish',bird:'a swallow',rose:'a rose',sword:'a sword',gear:'a cogwheel',heart:'a heart',acorn:'an acorn',snowflake:'a snowflake',hourglass:'an hourglass',compass:'a compass star',arrow:'an arrow',bell:'a bell'};
const TINCTURES=[['red','#c8102e'],['blue','#1f4e9c'],['green','#1d7a3a'],['purple','#5b2a86'],['black','#1d1d22'],['orange','#d86a1e'],['crimson','#8b1e3f'],['teal','#1f7f86'],['rose','#c94f86'],['navy','#18264d'],['forest-green','#25513a'],['plum','#6e2a5e']];
const METALS=[['golden','#e8c24a'],['silver','#e9ecef']];
function makeCrest(n){
 const R=rng('crest:'+n),shield=R.pick(Object.keys(SHIELDS)),div=R.pick(Object.keys(DIVISIONS)),charge=R.pick(Object.keys(CHARGES)),three=R.chance(.28)&&!['wave','snowflake'].includes(charge);
 const extra=R.weighted({none:3,crown:1.2,wings:1,ribbon:1.5,laurel:1,stars:1});
 const [t1,c1]=R.pick(TINCTURES);let [t2,c2]=R.pick(TINCTURES);while(t2===t1)[t2,c2]=R.pick(TINCTURES);
 const [mt,metal]=R.pick(METALS),a2=R.pick(METALS.filter(m=>m[0]!==mt))[1];
 const sh=SHIELDS[shield],s=[];
 if(extra==='wings')for(const k of [-1,1])s.push(['p',rotEllipse(CX+k*48,72,30,13,k*-28),'a2'],['p',rotEllipse(CX+k*52,90,24,10,k*-12),'a2']);
 if(extra==='laurel')for(const k of [-1,1])s.push(['p',`M${CX+k*28} 150Q${CX+k*66} 128 ${CX+k*56} 52`,'as'],...[0,1,2,3].map(i=>['p',rotEllipse(CX+k*(58-i*1.5)+k*4,132-i*22,8,4,k*(60-i*12)),'a2']));
 s.push(['p',sh.out(),'m'],...(div==='plain'?[]:DIVISIONS[div](sh)));
 if(extra==='crown')s.push(['p',poly([[60,30],[56,8],[68,18],[80,2],[92,18],[104,8],[100,30]]),'a2'],['c',80,22,3.4,'a']);
 if(extra==='stars')s.push(...[[52,40],[108,40]].map(([x,y])=>['p',star(x,y,6,2.6),'a']));
 const cy=div==='chief'?84:div==='pile'?66:76;
 if(three)s.push(...CHARGES[charge](64,cy-14,.5),...CHARGES[charge](96,cy-14,.5),...CHARGES[charge](80,cy+18,.5));else s.push(...CHARGES[charge](80,cy,1));
 if(extra==='ribbon')s.push(['p',`M14 128L32 132L28 140L32 148L16 146Z`,'a2'],['p',`M146 128L128 132L132 140L128 148L144 146Z`,'a2'],['p',`M26 128Q80 146 134 128L134 144Q80 160 26 144Z`,'a2'],['p',`M40 139Q80 152 120 139`,'ks']);
 return {traits:[shield,div,charge,three,extra,t1,t2],colors:{m:c1,m2:c2,a:metal,a2},shapes:s,d:{shield,div,charge,three,t1,t2,mt,extra}};
}
const HOUSE_A=['Var','Ash','Bel','Cor','Dun','El','Fal','Gar','Hal','Ir','Kel','Lor','Mar','Nor','Ost','Pel','Quen','Rav','Sel','Tal','Ul','Ver','Wyn','Yar','Zor','Bram','Cal','Drav','Est','Fen','Gild','Hart','Ivor','Jor','Kest','Lyn','Nev','Orr','Pryd','Rhos','Stav','Thorn','Wren','Alder','Bryn','Corve','Dorn','Emb','Gry','Holl'];
const HOUSE_B=['nel','wick','mere','ford','holt','gard','ric','vane','dell','moor','crest','by','ton','well','haven','wyn','dor','ley','brook','field','shaw','combe','stead','thorpe','vale','hurst'];
const FAMOUS_HOUSES=['mormont','tully','arryn','tyrell','greyjoy','martell','frey','bolton','karstark','umber','hightower','redwyne','dayne','stark','lannister','baratheon','targaryen','tarly','florent','royce','manderly','glover','reed','mallister','westerling','swann','caron','selmy','ashford','harlaw'];
export function crests(count,used){
 const R=rng('crest-names');
 return distinct(count,3,makeCrest).map(p=>{
  const name=uniqueName(R,()=>{const nm=R.pick(HOUSE_A)+R.pick(HOUSE_B);return FAMOUS_HOUSES.includes(nm.toLowerCase())?'House Stark':'House '+nm;},used);
  const d=p.d,A2=article(d.t2)+" "+d.t2,field={plain:d.t1,pale:`split ${d.t1} and ${d.t2}`,fess:`${d.t1} over ${d.t2}`,quartered:`quartered ${d.t1} and ${d.t2}`,chevron:`${d.t1} with ${A2} chevron`,chief:`${d.t1} under ${A2} band`,bend:`${d.t1} with ${A2} sash`,pile:`${d.t1} with ${A2} wedge`,fessband:`${d.t1} with ${A2} bar`,paleband:`${d.t1} with ${A2} pale`}[d.div];
  const ch=d.three?'three '+{star:'stars',crescent:'crescents',sun:'suns',tower:'towers',key:'keys',tree:'oaks',flame:'flames',bolt:'bolts',eye:'eyes',paw:'paw prints',leaf:'leaves',feather:'feathers',anchor:'anchors',mountain:'peaks',fish:'fish',bird:'swallows',rose:'roses',sword:'swords',gear:'cogwheels',heart:'hearts',acorn:'acorns',hourglass:'hourglasses',compass:'compass stars',arrow:'arrows',bell:'bells'}[d.charge]:CHARGE_NAMES[d.charge];
  const shape={heater:'A shield',round:'A round-based shield',banner:'A swallowtail banner'}[d.shield];
  return {id:'house-'+name.slice(6).toLowerCase(),name,group:'crest',family:'crest',colors:p.colors,shapes:p.shapes,note:`${shape}, ${field}, bearing ${d.three?ch.replace("three ","three "+d.mt+" "):article(d.mt)+" "+d.mt+" "+ch.replace(/^an? /,"")}.`};
 });
}

// ================= Masks =================
const MASK_BASES={
 face:{eyeY:70,mouthY:110,make:()=>[['p',`M80 24C112 24 124 50 122 80C120 116 102 142 80 142C58 142 40 116 38 80C36 50 48 24 80 24Z`,'m']]},
 domino:{eyeY:80,mouthY:0,make:()=>[['p',`M14 62Q40 54 80 70Q120 54 146 62Q150 88 128 102Q104 112 80 92Q56 112 32 102Q10 88 14 62Z`,'m']]},
 sun:{eyeY:74,mouthY:104,make:()=>[['p',spikes(80,84,44,66,14),'a2'],['c',80,84,46,'m']]},
 horned:{eyeY:76,mouthY:112,make:()=>[['p',`M50 46Q30 22 34 6Q46 30 62 36Z`,'a2'],['p',`M110 46Q130 22 126 6Q114 30 98 36Z`,'a2'],['p',`M80 30C110 30 120 54 118 82C116 116 100 140 80 140C60 140 44 116 42 82C40 54 50 30 80 30Z`,'m']]},
 long:{eyeY:64,mouthY:116,make:()=>[['r',46,18,68,130,30,'m']]},
 heart:{eyeY:72,mouthY:104,make:()=>[['p',heartPath(80,82,78),'m']]},
 diamond:{eyeY:78,mouthY:106,make:()=>[['p',`M80 14Q86 14 90 20L130 76Q134 82 130 88L90 144Q86 150 80 150Q74 150 70 144L30 88Q26 82 30 76L70 20Q74 14 80 14Z`,'m']]},
};
const MASK_EYES={
 almond:(y)=>[-1,1].map(s=>['p',`M${80+s*30} ${y}Q${80+s*18} ${y-11} ${80+s*8} ${y}Q${80+s*18} ${y+9} ${80+s*30} ${y}Z`,'k']),
 round:(y)=>[-1,1].map(s=>['c',80+s*18,y,8,'k']),
 slant:(y)=>[-1,1].map(s=>['p',poly([[80+s*8,y+4],[80+s*32,y-8],[80+s*26,y+6]]),'k']),
 smile:(y)=>[-1,1].map(s=>['p',`M${80+s*28} ${y+3}Q${80+s*18} ${y-12} ${80+s*8} ${y+3}Q${80+s*18} ${y-4} ${80+s*28} ${y+3}Z`,'k']),
 diamond:(y)=>[-1,1].map(s=>['p',poly([[80+s*18,y-10],[80+s*27,y],[80+s*18,y+10],[80+s*9,y]]),'k']),
 star:(y)=>[-1,1].map(s=>['p',star(80+s*18,y,11,5),'k']),
};
const SURROUNDS={
 none:()=>[],
 rings:(y)=>[-1,1].map(s=>['c',80+s*18,y,15,'a']),
 tears:(y)=>[-1,1].map(s=>['p',`M${80+s*18} ${y+12}Q${80+s*24} ${y+24} ${80+s*18} ${y+28}Q${80+s*12} ${y+24} ${80+s*18} ${y+12}Z`,'a']),
 burst:(y)=>[-1,1].map(s=>['p',spikes(80+s*18,y,12,20,8),'a']),
 lashes:(y)=>[-1,1].map(s=>['p',`M${80+s*10} ${y-10}l${-s*-2} -8M${80+s*18} ${y-12}v-9M${80+s*26} ${y-10}l${s*3} -8`,'ks']),
 brows:(y)=>[-1,1].map(s=>['p',`M${80+s*6} ${y-14}Q${80+s*18} ${y-24} ${80+s*32} ${y-14}`,'as']),
};
const PATTERNS={
 none:()=>[],
 stripes:(b)=>[0,1,2].map(i=>['r',62+i*13,b==='long'?26:36,8,b==='long'?22:16,4,'m2']),
 dots:(b)=>[[-34,96],[34,96],[-28,112],[28,112],[0,46],[-16,42],[16,42]].map(([x,y])=>['c',80+x,y,3.6,'a2']),
 zigzag:(b)=>[['p',`M44 ${b==='domino'?96:52}l9 -7l9 7l9 -7l9 7l9 -7l9 7l9 -7l9 7`,'as']],
 split:(b)=>[['p',{face:'M80 24C58 24 38 46 38 80C40 116 58 142 80 142Z',domino:'M80 70Q40 54 14 62Q10 88 32 102Q56 112 80 92Z',sun:'M80 38A46 46 0 0 0 80 130Z',horned:'M80 30C50 30 42 54 42 82C44 116 60 140 80 140Z',long:'M80 18H76Q46 18 46 48V118Q46 148 76 148H80Z',heart:'M80 130C40 100 20 70 40 46C54 30 72 36 80 52Z',diamond:'M80 14Q74 14 70 20L30 76Q26 82 30 88L70 144Q74 150 80 150Z'}[b],'m2']],
 cheeks:(b)=>[-1,1].map(s=>['p',`M${80+s*30} ${b==='domino'?92:98}m-6 0a6 6 0 1 0 6 -6a3 3 0 1 0 3 3`,'as']),
 forehead:(b)=>[['p',`M80 ${b==='long'?30:40}l8 10l-8 10l-8 -10Z`,'a2']],
};
const MASK_MOUTHS={
 none:()=>[],
 slit:(y)=>[['p',`M66 ${y}Q80 ${y+10} 94 ${y}`,'ks']],
 o:(y)=>[['e',80,y+2,7,9,'k']],
 grin:(y)=>[['p',`M60 ${y-3}Q80 ${y+18} 100 ${y-3}Q80 ${y+6} 60 ${y-3}Z`,'k']],
 stitched:(y)=>[['p',`M62 ${y}H98M66 ${y-4}v8M74 ${y-4}v8M82 ${y-4}v8M90 ${y-4}v8`,'ks']],
 frown:(y)=>[['p',`M64 ${y+6}Q80 ${y-8} 96 ${y+6}`,'ks']],
};
const TOPPERS={
 none:()=>[],
 plumes:(b)=>[-22,0,22].map((dx,i)=>['p',rotEllipse(80+dx,b==='domino'?40:22,26,8,90+dx*1.6),i===1?'a':'a2']),
 gem:(b)=>[['p',poly([[80,b==='domino'?52:b==='diamond'?30:34],[88,b==='domino'?62:b==='diamond'?40:44],[80,b==='domino'?72:b==='diamond'?50:54],[72,b==='domino'?62:b==='diamond'?40:44]]),'a']],
 flames:(b)=>[-18,0,18].map(dx=>['p',`M${80+dx} ${b==='domino'?30:10}Q${80+dx+12} ${b==='domino'?48:28} ${80+dx+6} ${b==='domino'?62:42}L${80+dx-6} ${b==='domino'?62:42}Q${80+dx-12} ${b==='domino'?48:28} ${80+dx} ${b==='domino'?30:10}Z`,'a']),
 stick:(b)=>b==='domino'?[['p','M128 100L146 152','as']]:[],
};
const MASK_ADJ=['Smiling','Weeping','Moonlit','Gilded','Sleepy','Stormy','Laughing','Hollow','Painted','Starry','Festival','Midnight','Sunlit','Thorned','Velvet','Ember','Frost','Jade','Coral','Thunder','Whispering','Dancing','Grinning','Silent','Wandering','Lantern','Harvest','Carnival','Twilight','Copper'];
const MASK_NOUN=['Jester','Oracle','Dancer','Trickster','Sentinel','Dreamer','Wanderer','Sage','Mimic','Herald','Duelist','Poet','Keeper','Watcher','Masquer','Fool','Riddler','Bard','Pilgrim','Stranger','Player','Mystic','Guardian','Chorus','Puppeteer'];
function makeMask(n){
 const R=rng('mask:'+n),base=R.pick(Object.keys(MASK_BASES)),B=MASK_BASES[base];
 const eyes=R.pick(Object.keys(MASK_EYES)),sur=R.pick(Object.keys(SURROUNDS)),pat=R.pick(Object.keys(PATTERNS)),mouth=base==='domino'?'none':R.pick(Object.keys(MASK_MOUTHS)),top=base==='domino'?R.pick(['plumes','gem','stick','none','flames']):R.weighted({none:2,plumes:1,gem:1,flames:1});
 const hh=R.range(0,360),m=hsl(hh,R.range(.45,.75),R.range(.5,.7)),m2=hsl(hh+R.pick([0,30,-30,180]),.55,R.pick([.82,.35])),a=hsl(hh+R.pick([120,160,200,240]),.75,.6),a2=R.chance(.4)?'#e8c24a':hsl(hh+R.pick([60,-60]),.7,.62);
 const s=[...TOPPERS[top](base),...B.make(),...PATTERNS[pat](base),...SURROUNDS[sur](B.eyeY),...MASK_EYES[eyes](B.eyeY),...MASK_MOUTHS[mouth](B.mouthY)];
 return {traits:[base,eyes,sur,pat,mouth,top,Math.floor(hh/40)],colors:{m,m2,a,a2},shapes:s,d:{base,eyes,sur,pat,top,hue:hueName(hh,.6,.6)}};
}
export function masks(count,used){
 const R=rng('mask-names');
 return distinct(count,3,makeMask).map(p=>{
  const name=uniqueName(R,()=>'The '+R.pick(MASK_ADJ)+' '+R.pick(MASK_NOUN),used),d=p.d;
  const shape={face:'festival mask',domino:'masquerade mask',sun:'sunburst mask',horned:'horned mask',long:'long theatre mask',heart:'heart-shaped mask',diamond:'diamond mask'}[d.base];
  const bits=[{almond:'almond eyes',round:'round eye holes',slant:'slanted eyes',smile:'smiling eyes',diamond:'diamond eyes',star:'star-shaped eyes'}[d.eyes],d.top!=='none'&&{plumes:'tall plumes',gem:'a jewel',flames:'painted flames',stick:'a handle'}[d.top],d.pat!=='none'&&{stripes:'painted stripes',dots:'dots',zigzag:'a zigzag trim',split:'a two-tone face',cheeks:'swirled cheeks',forehead:'a forehead jewel'}[d.pat]].filter(Boolean);
  return {id:name.toLowerCase().replace(/^the /,'').replace(/ /g,'-')+'-mask',name:name+' Mask',group:'mask',family:'mask',colors:p.colors,shapes:p.shapes,note:cap(`${article(d.hue)} ${d.hue} ${shape} with ${listing(bits.slice(0,3))}.`)};
 });
}

// ================= Potions =================
// Each bottle gives its glass outline, a liquid shape for a fill level, and where its neck ends.
const BOTTLES={
 round:{neck:[70,40,20,30],glass:()=>[['c',80,104,36,'m2']],liquid:lv=>circleBand(80,104,32,lv,140),levels:[84,96,108],body:[80,104,36]},
 cone:{neck:[71,34,18,34],glass:()=>[['p','M71 64L44 124Q40 138 56 138H104Q120 138 116 124L89 64Z','m2']],liquid:lv=>{const k=(lv-64)/60,xl=71-27*k+3,xr=89+27*k-3;return `M${r1(xl)} ${lv}H${r1(xr)}L111 126Q114 134 104 134H56Q46 134 49 126Z`;},levels:[90,102,112],body:[80,112,30]},
 vial:{neck:[66,26,28,10],glass:()=>[['p','M62 34V118A18 18 0 0 0 98 118V34Z','m2']],liquid:lv=>`M66 ${lv}V118A14 14 0 0 0 94 118V${lv}Z`,levels:[60,78,94],body:[80,92,18]},
 square:{neck:[70,32,20,16],glass:()=>[['p','M70 46H90L110 62V128Q110 138 100 138H60Q50 138 50 128V62Z','m2']],liquid:lv=>`M54 ${lv}H106V128Q106 134 100 134H60Q54 134 54 128Z`,levels:[80,94,106],body:[80,100,30]},
 drop:{neck:[71,34,18,18],glass:()=>[['p','M80 48C112 74 118 138 80 138C42 138 48 74 80 48Z','m2']],liquid:()=>'M80 60C106 82 110 132 80 132C50 132 54 82 80 60Z',levels:[0],body:[80,104,30]},
 double:{neck:[72,22,16,14],glass:()=>[['c',80,52,18,'m2'],['c',80,108,30,'m2'],['r',74,64,12,20,0,'m2']],liquid:lv=>circleBand(80,108,26,lv,136),levels:[92,100,110],body:[80,108,30]},
 star:{neck:[71,26,18,16],glass:()=>[['p',star(80,98,52,28,5),'m2']],liquid:()=>star(80,98,43,22,5),levels:[0],body:[80,100,26]},
 slim:{neck:[73,20,14,36],glass:()=>[['p','M73 54Q58 62 58 78V132Q58 140 66 140H94Q102 140 102 132V78Q102 62 87 54Z','m2']],liquid:lv=>`M62 ${lv}H98V132Q98 136 94 136H66Q62 136 62 132Z`,levels:[80,96,108],body:[80,100,22]},
};
const STOPPERS={
 cork:(b)=>{const [x,y,w]=b.neck;return [['r',x-2,y-12,w+4,16,3,'a2'],['p',`M${x+3} ${y-7}h${w-6}M${x+3} ${y-1}h${w-6}`,'ks']];},
 wax:(b)=>{const [x,y,w]=b.neck;return [['p',`M${x-4} ${y-8}H${x+w+4}V${y+6}Q${x+w+2} ${y+12} ${x+w-3} ${y+6}Q${x+w/2} ${y+16} ${x+6} ${y+6}Q${x+1} ${y+12} ${x-4} ${y+6}Z`,'a']];},
 gem:(b)=>{const [x,y,w]=b.neck,c=x+w/2;return [['r',x-1,y-4,w+2,8,2,'a2'],['p',poly([[c,y-26],[c+10,y-14],[c,y-2],[c-10,y-14]]),'a']];},
 knob:(b)=>{const [x,y,w]=b.neck,c=x+w/2;return [['r',x-1,y-4,w+2,8,2,'a2'],['c',c,y-12,9,'a2']];},
 cloth:(b)=>{const [x,y,w]=b.neck,c=x+w/2;return [['p',`M${x-8} ${y+8}Q${c} ${y-22} ${x+w+8} ${y+8}Q${c} ${y+2} ${x-8} ${y+8}Z`,'a'],['p',`M${x-2} ${y+8}H${x+w+2}`,'as']];},
 crown:(b)=>{const [x,y,w]=b.neck;return [['p',poly([[x-4,y+2],[x-6,y-14],[x+3,y-6],[x+w/2,y-18],[x+w-3,y-6],[x+w+6,y-14],[x+w+4,y+2]]),'a2']];},
};
const LABELS={
 none:()=>[],
 tag:(b)=>{const [x,y,w,h]=b.neck;return [['p',`M${x+w} ${y+h-4}Q${x+w+16} ${y+h} ${x+w+22} ${y+h+14}`,'ks'],['p',poly([[x+w+14,y+h+12],[x+w+30,y+h+8],[x+w+36,y+h+24],[x+w+20,y+h+30]]),'w']];},
 band:(b)=>{const [cx,cy,r]=b.body;return [['r',cx-r*.75,cy-8,r*1.5,18,3,'w'],['p',`M${cx-r*.5} ${cy-2}h${r}M${cx-r*.4} ${cy+4}h${r*.8}`,'ks']];},
 heart:(b)=>{const [cx,cy]=b.body;return [['p',heartPath(cx,cy+4,11),'a']];},
 star:(b)=>{const [cx,cy]=b.body;return [['p',star(cx,cy+4,11,5),'a']];},
 skullish:(b)=>{const [cx,cy]=b.body;return [['c',cx,cy,9,'w'],['c',cx-3.5,cy,2.2,'k'],['c',cx+3.5,cy,2.2,'k'],['r',cx-4,cy+6,8,5,1,'w']];},
};
const FX={
 none:()=>[],
 bubbles:(b)=>{const [cx,cy,r]=b.body;return [[-.4,.3,3],[.2,.5,2.2],[.35,.05,2.6],[-.1,-.1,1.8]].map(([dx,dy,s])=>['c',r1(cx+dx*r),r1(cy+dy*r),s,'w']);},
 sparkles:(b)=>{const [cx,cy,r]=b.body;return [sparkle(cx-r-8,cy-r*.6,6),sparkle(cx+r+8,cy-r*.2,5),sparkle(cx+r*.4,cy-r-10,4)];},
 swirl:(b)=>{const [cx,cy,r]=b.body;return [['p',`M${cx} ${cy+r*.45}a${r1(r*.2)} ${r1(r*.2)} 0 1 1 ${r1(r*.2)} ${r1(-r*.2)}a${r1(r*.36)} ${r1(r*.36)} 0 1 1 ${r1(-r*.5)} ${r1(-r*.12)}`,'as']];},
 glow:(b)=>{const [cx,cy,r]=b.body;return [['c',cx,cy,r+16,'ag']];},
 vapour:(b)=>{const [x,y,w]=b.neck;return [['p',`M${x+w/2} ${y-16}q-8 -8 0 -14t0 -14`,'as']];},
};
const P_ADJ=['Fizzing','Glowing','Bubbling','Swirling','Sleepy','Sparkling','Smoky','Frosty','Fiery','Murky','Shimmering','Giggling','Whispering','Dizzy','Sunny','Starry','Velvet','Rumbling','Hushed','Brave','Cosy','Peppery','Twinkling','Misty','Lucky'];
const P_ING=['Moonberry','Starthistle','Frogmint','Emberroot','Cloudmilk','Nightcap','Thunderleaf','Glowcap','Dreamweed','Saltpetal','Honeyvine','Snowpea','Duskfruit','Sunpetal','Bramblejam','Fogroot','Mossberry','Wishbone','Owlfeather','Comet Dust','Mermaid Salt','Rainwater','Pixie Pepper','Lanternfly','Thornapple'];
const P_TYPE=['Tonic','Elixir','Draught','Brew','Philter','Remedy','Potion','Cordial','Serum','Tincture','Syrup','Infusion'];
function makePotion(n){
 const R=rng('potion:'+n),bottle=R.pick(Object.keys(BOTTLES)),B=BOTTLES[bottle],stopper=R.pick(Object.keys(STOPPERS)),label=R.weighted({...W(Object.keys(LABELS)),none:1.5}),fx=R.pick(Object.keys(FX)),level=R.pick(B.levels),layered=R.chance(.3)&&level>0;
 const hh=R.range(0,360),m=hsl(hh,R.range(.6,.85),R.range(.48,.62)),m2=hsl(hh+R.pick([0,40,-40,180]),.35,.9),a=hsl(hh+R.pick([150,180,210]),.75,.6),a2=R.chance(.5)?hsl(30,.5,.55):hsl(hh+R.pick([60,-60]),.6,.55);
 const [nx,ny,nw,nh]=B.neck,s=[];
 if(fx==='glow')s.push(...FX.glow(B));
 s.push(['r',nx,ny,nw,nh+6,3,'m2'],...B.glass());
 const liq=B.liquid(level);if(liq)s.push(['p',liq,'m']);
 if(layered){const top=B.liquid(level);const band=bottle==='round'||bottle==='double'?circleBand(...(bottle==='round'?[80,104,32]:[80,108,26]),level,level+7):bottle==='vial'?`M66 ${level}V${level+7}H94V${level}Z`:bottle==='square'?`M54 ${level}H106V${level+7}H54Z`:bottle==='slim'?`M62 ${level}H98V${level+7}H62Z`:null;if(band)s.push(['p',band,'a2']);}
 if(level>0)s.push(['p',`M${B.body[0]-B.body[2]*.6} ${level+3}h${r1(B.body[2]*.5)}`,'ks']);
 s.push(['p',`M${r1(B.body[0]-B.body[2]*.62)} ${r1(B.body[1]-B.body[2]*.2)}q-2 ${r1(B.body[2]*.4)} 4 ${r1(B.body[2]*.6)}`,'as']);
 if(fx!=='glow')s.push(...FX[fx](B));
 s.push(...LABELS[label](B),...STOPPERS[stopper](B));
 return {traits:[bottle,stopper,label,fx,level,layered,Math.floor(hh/30)],colors:{m,m2,a,a2},shapes:s,d:{bottle,stopper,fx,hue:hueName(hh,.7,.55)}};
}
export function potions(count,used){
 const R=rng('potion-names');
 return distinct(count,3,makePotion).map(p=>{
  const name=uniqueName(R,()=>R.pick(P_ADJ)+' '+R.pick(P_ING)+' '+R.pick(P_TYPE),used),d=p.d;
  const bot={round:'a round flask',cone:'a cone flask',vial:'a tall vial',square:'a square bottle',drop:'a teardrop bottle',double:'a double-bulb bottle',star:'a star-shaped bottle',slim:'a slender bottle'}[d.bottle];
  const st={cork:'stoppered with cork',wax:'sealed with wax',gem:'topped with a gem',knob:'capped with a glass knob',cloth:'tied up in cloth',crown:'crowned with a little crown'}[d.stopper];
  const fxs={none:'',bubbles:', bubbling away',sparkles:', sparkling',swirl:', swirling slowly',glow:', glowing softly',vapour:', with a wisp of vapour'}[d.fx];
  return {id:name.toLowerCase().replace(/ /g,'-'),name,group:'potion',family:'potion',colors:p.colors,shapes:p.shapes,note:cap(`${article(d.hue)} ${d.hue} potion in ${bot}, ${st}${fxs}.`)};
 });
}

// ================= Gems =================
const ring16=(cx,cy,r,n,rot=0)=>Array.from({length:n},(_,i)=>{const a=(rot+i*360/n)*Math.PI/180;return [cx+r*Math.cos(a),cy+r*Math.sin(a)];});
const CUTS={
 brilliant:()=>{const o=ring16(80,84,48,8,22.5),t=ring16(80,84,24,8,22.5),s=[['p',poly(o),'m']];for(let i=0;i<8;i++)s.push(['p',poly([o[i],o[(i+1)%8],t[(i+1)%8],t[i]]),i%2?'m2':'m']);s.push(['p',poly(t),'a2'],['p',poly([t[5],t[6],[80,84]]),'w']);return s;},
 emerald:()=>{const box=(i,role)=>{const x0=34+i*9,x1=126-i*9,y0=44+i*8,y1=124-i*8,c=12-i*2;return ['p',poly([[x0+c,y0],[x1-c,y0],[x1,y0+c],[x1,y1-c],[x1-c,y1],[x0+c,y1],[x0,y1-c],[x0,y0+c]]),role];};return [box(0,'m'),box(1,'m2'),box(2,'m'),box(3,'a2'),['p','M34 56L61 68M126 56L99 68M34 112L61 100M126 112L99 100','ks'],['p','M64 72L78 72L64 84Z','w']];},
 heart:()=>[['p',heartPath(80,86,64),'m'],['p',heartPath(80,82,36),'m2'],['p','M80 50L80 110M44 66L80 82L116 66','ks'],['p',heartPath(64,64,8),'w']],
 pear:()=>[['p','M80 20C106 54 122 82 122 104C122 128 102 144 80 144C58 144 38 128 38 104C38 82 54 54 80 20Z','m'],['p','M80 60C94 80 100 94 100 106C100 118 90 126 80 126C70 126 60 118 60 106C60 94 66 80 80 60Z','m2'],['p','M80 20V60M38 104H60M122 104H100M80 144V126','ks'],['p','M70 84L78 74L76 92Z','w']],
 marquise:()=>[['p','M16 84Q80 22 144 84Q80 146 16 84Z','m'],['p','M50 84Q80 58 110 84Q80 110 50 84Z','m2'],['p','M16 84H50M110 84H144M80 52V58M80 110V116','ks'],['p','M62 76L74 70L70 80Z','w']],
 trillion:()=>[['p',poly([[80,20],[142,128],[18,128]]),'m'],['p',poly([[80,62],[112,112],[48,112]]),'m2'],['p','M80 20V62M142 128L112 112M18 128L48 112','ks'],['p',poly([[72,78],[80,70],[78,90]]),'w']],
 cushion:()=>[['r',28,32,104,104,30,'m'],['r',52,56,56,56,14,'m2'],['p','M36 40L56 60M124 40L104 60M36 128L56 108M124 128L104 108','ks'],['p',star(80,84,20,8,4,-45),'a2'],['p','M60 64L72 62L62 74Z','w']],
 cluster:()=>{const prism=(x,y,w,h,role)=>['p',poly([[x-w,y],[x-w,y-h],[x,y-h-w*1.2],[x+w,y-h],[x+w,y]]),role],face=(x,y,w,h)=>['p',poly([[x,y],[x,y-h-w*1.2],[x+w,y-h],[x+w,y]]),'m2'];return [prism(56,128,13,44,'m'),face(56,128,13,44),prism(104,128,13,40,'m'),face(104,128,13,40),prism(80,132,17,70,'m'),face(80,132,17,70),['p','M28 132Q80 112 132 132Q126 148 80 148Q34 148 28 132Z','a2'],['p','M68 64L74 58L72 92','as']];},
 cabochon:()=>[['e',80,86,52,40,'m'],['e',80,92,38,26,'m2'],['p','M46 72Q60 54 84 52','as'],['e',64,66,10,5,'w']],
 geode:()=>[['c',80,84,58,'a2'],['c',80,84,46,'m'],['p',spikes(80,84,24,42,12),'m2'],['c',80,84,22,'k'],...[[70,74],[92,90],[80,96]].map(([x,y])=>sparkle(x,y,6))],
 prism:()=>[['p',poly([[58,140],[58,54],[80,20],[102,54],[102,140]]),'m'],['p',poly([[80,140],[80,20],[102,54],[102,140]]),'m2'],['p','M58 54H102','ks'],['p','M64 66L70 60V124','as']],
};
const SETTINGS={
 loose:()=>[],
 pendant:()=>[['p','M30 4Q80 40 130 4','ks'],['r',72,6,16,14,5,'a']],
 ring:()=>[['p','M40 146A40 16 0 0 0 120 146','as'],['e',80,150,40,10,'a']],
 halo:()=>[['c',80,84,70,'ag']],
};
const GEM_A=['Vel','Ques','Orb','Lum','Cyr','Mor','Thal','Zir','Ael','Bry','Cael','Dorm','Elv','Fyr','Gal','Hel','Ilv','Jas','Kyr','Lys','Myr','Nyx','Opal','Pyr','Quar','Rhod','Sel','Tour','Umb','Vio','Wyr','Xan','Yon','Zeph','Amb','Cor','Fluo','Glim','Hal','Iol'];
const GEM_B=['arite','essite','inite','ynite','olite','ane','orite','ethyst','ellite','ion','azine','yx','spar','quartz','opal','berite','dite','marine'];
const CUT_NAME={brilliant:'Brilliant',emerald:'Step-Cut',heart:'Heart',pear:'Teardrop',marquise:'Marquise',trillion:'Trillion',cushion:'Cushion',cluster:'Cluster',cabochon:'Cabochon',geode:'Geode',prism:'Spire'};
function makeGem(n){
 const R=rng('gem:'+n),cut=R.pick(Object.keys(CUTS)),setting=['cluster','geode'].includes(cut)?R.pick(['loose','halo']):R.weighted({loose:2,pendant:1,ring:1,halo:1}),sparkles=R.chance(.5);
 const hh=R.range(0,360),shift=R.pick([-12,12]),m=hsl(hh,R.range(.55,.85),R.range(.48,.62)),m2=hsl(hh+shift,R.range(.5,.8),R.range(.66,.8)),a=R.pick(['#e8c24a','#e9ecef','#d99a6c']),a2=cut==='cluster'||cut==='geode'?hsl(hh+R.pick([0,180]),.15,.42):hsl(hh+R.pick([20,-20]),.6,.75);
 const s=[...(setting==='halo'?SETTINGS.halo():[]),...(setting==='pendant'?SETTINGS.pendant():[]),...CUTS[cut](),...(setting==='ring'?SETTINGS.ring():[])];
 if(sparkles)s.push(sparkle(132,30,8),sparkle(26,124,6),sparkle(140,118,4));
 return {traits:[cut,setting,sparkles,Math.floor(hh/24),a,shift],colors:{m,m2,a,a2},shapes:s,d:{cut,setting,hue:hueName(hh,.7,.55)}};
}
export function gems(count,used){
 const R=rng('gem-names');
 return distinct(count,2,makeGem).map(p=>{
  const d=p.d,mineral=uniqueName(R,()=>R.pick(GEM_A)+R.pick(GEM_B),used),name=mineral+' '+CUT_NAME[d.cut];
  used.add(name.toLowerCase());
  const set={loose:'',pendant:', hung on a fine chain',ring:', set in a ring',halo:', glowing faintly'}[d.setting];
  return {id:name.toLowerCase().replace(/ /g,'-'),name,group:'gem',family:'gem',colors:p.colors,shapes:p.shapes,note:cap(`${article(d.hue)} ${d.hue} ${CUT_NAME[d.cut].toLowerCase()} of ${mineral.toLowerCase()}${set}.`)};
 });
}
