// Generated robots: head, face plate, eyes, mouth, topper, sides, details and a chest, each robot a
// one-off model with its own designation. No two share more than a few parts.
import {rng,r1,hsl,hueName,poly,rotEllipse,star,distinct,nameOk,cap,article,listing} from './gen-util.mjs';

const P=(x,y)=>`${r1(x)} ${r1(y)}`;
const heart=(x,y,s,role)=>['p',`M${P(x,y+s*.6)}C${P(x-s*1.1,y-s*.1)} ${P(x-s*.6,y-s*.9)} ${P(x,y-s*.35)}C${P(x+s*.6,y-s*.9)} ${P(x+s*1.1,y-s*.1)} ${P(x,y+s*.6)}Z`,role];

const HEADS={
 box:h=>[['r',r1(h.cx-h.hx),r1(h.cy-h.hy),r1(h.hx*2),r1(h.hy*2),6,'m']],
 soft:h=>[['r',r1(h.cx-h.hx),r1(h.cy-h.hy),r1(h.hx*2),r1(h.hy*2),18,'m']],
 round:h=>[['c',h.cx,r1(h.cy),r1(h.hy+4),'m']],
 dome:h=>[['p',`M${P(h.cx-h.hx,h.cy+h.hy-6)}V${r1(h.cy)}A${r1(h.hx)} ${r1(h.hy*1.1)} 0 0 1 ${P(h.cx+h.hx,h.cy)}V${r1(h.cy+h.hy-6)}Q${P(h.cx+h.hx,h.cy+h.hy)} ${P(h.cx+h.hx-6,h.cy+h.hy)}H${r1(h.cx-h.hx+6)}Q${P(h.cx-h.hx,h.cy+h.hy)} ${P(h.cx-h.hx,h.cy+h.hy-6)}Z`,'m']],
 trap:h=>[['p',poly([[h.cx-h.hx*.72,h.cy-h.hy],[h.cx+h.hx*.72,h.cy-h.hy],[h.cx+h.hx,h.cy+h.hy],[h.cx-h.hx,h.cy+h.hy]]),'m']],
 hex:h=>[['p',poly([[h.cx-h.hx-4,h.cy],[h.cx-h.hx*.62,h.cy-h.hy],[h.cx+h.hx*.62,h.cy-h.hy],[h.cx+h.hx+4,h.cy],[h.cx+h.hx*.62,h.cy+h.hy],[h.cx-h.hx*.62,h.cy+h.hy]]),'m']],
 capsule:h=>[['r',r1(h.cx-h.hx-6),r1(h.cy-h.hy+4),r1(h.hx*2+12),r1(h.hy*2-8),r1(h.hy-4),'m']],
 can:h=>[['r',r1(h.cx-h.hx),r1(h.cy-h.hy+6),r1(h.hx*2),r1(h.hy*2-6),5,'m'],['e',h.cx,r1(h.cy-h.hy+6),r1(h.hx),8,'m2']],
 tv:h=>[['r',r1(h.cx-h.hx-4),r1(h.cy-h.hy),r1(h.hx*2+8),r1(h.hy*2),10,'m'],['c',r1(h.cx+h.hx-5),r1(h.cy+h.hy-8),3,'a2'],['c',r1(h.cx+h.hx-5),r1(h.cy+h.hy-17),3,'a2']],
};
const topY=(h,head)=>head==='round'?h.cy-h.hy-4:head==='capsule'?h.cy-h.hy+4:head==='dome'?h.cy-h.hy*1.1:h.cy-h.hy;
const FACES={
 none:()=>[],
 screen:h=>[['r',r1(h.cx-h.hx*.74),r1(h.cy-h.hy*.62),r1(h.hx*1.48),r1(h.hy*1.32),9,'m2']],
 visor:h=>[['r',r1(h.cx-h.hx*.86),r1(h.ey-9),r1(h.hx*1.72),18,9,'k']],
 plate:h=>[['r',r1(h.cx-h.hx*.6),r1(h.my-8),r1(h.hx*1.2),16,5,'m2']],
};
const eye1={
 lens:(x,y)=>[['c',r1(x),r1(y),8.5,'w'],['c',r1(x),r1(y),4.8,'k'],['c',r1(x+2),r1(y-2),1.8,'w']],
 glow:(x,y)=>[['c',r1(x),r1(y),10,'ag'],['c',r1(x),r1(y),6,'a'],['c',r1(x+1.6),r1(y-1.6),1.8,'w']],
 square:(x,y)=>[['r',r1(x-5.5),r1(y-5.5),11,11,2,'k'],['r',r1(x+.5),r1(y-4),3,3,0,'w']],
 xeyes:(x,y)=>[['p',`M${P(x-5,y-5)}L${P(x+5,y+5)}M${P(x+5,y-5)}L${P(x-5,y+5)}`,'ks']],
 slit:(x,y)=>[['r',r1(x-7.5),r1(y-2.5),15,5,2.5,'k']],
 led:(x,y)=>[['c',r1(x),r1(y),3.6,'a'],['c',r1(x),r1(y),6.5,'ag']],
 hearts:(x,y)=>[heart(x,y,7.5,'a')],
 happy:(x,y)=>[['p',`M${P(x-7,y+3)}L${P(x,y-4)}L${P(x+7,y+3)}`,'ks']],
 pixel:(x,y)=>[[-1,0],[1,0],[0,-1],[0,1],[0,0]].map(([i,j])=>['r',r1(x+i*4.5-2.2),r1(y+j*4.5-2.2),4.4,4.4,0,'a']),
 ring:(x,y)=>[['c',r1(x),r1(y),7.5,'a'],['c',r1(x),r1(y),4,'k']],
};
const EYES={
 ...Object.fromEntries(Object.entries(eye1).map(([k,f])=>[k,h=>[-1,1].flatMap(s=>f(h.cx+s*h.edx,h.ey))])),
 single:h=>[['c',h.cx,r1(h.ey),12,'w'],['c',h.cx,r1(h.ey),7.5,'a'],['c',h.cx,r1(h.ey),3.2,'k'],['c',h.cx+3,r1(h.ey-3),1.6,'w']],
 bar:h=>[['r',r1(h.cx-h.hx*.62),r1(h.ey-4.5),r1(h.hx*1.24),9,4.5,'a'],['r',r1(h.cx-h.hx*.62),r1(h.ey-9),r1(h.hx*1.24),18,9,'ag']],
};
const MOUTHS={
 none:()=>[],
 grill:h=>[['r',h.cx-13,r1(h.my-5),26,11,3,'m2'],['p',`M${P(h.cx-6.5,h.my-5)}V${r1(h.my+6)}M${P(h.cx,h.my-5)}V${r1(h.my+6)}M${P(h.cx+6.5,h.my-5)}V${r1(h.my+6)}`,'ks']],
 speaker:h=>[-8,0,8].flatMap(dx=>[['c',h.cx+dx,r1(h.my-2.5),2.2,'k'],['c',h.cx+dx,r1(h.my+3.5),2.2,'k']]),
 teeth:h=>[['r',h.cx-12,r1(h.my-4),24,10,3,'w'],['p',`M${P(h.cx-12,h.my+1)}H${r1(h.cx+12)}M${P(h.cx-6,h.my-4)}V${r1(h.my+6)}M${P(h.cx,h.my-4)}V${r1(h.my+6)}M${P(h.cx+6,h.my-4)}V${r1(h.my+6)}`,'ks']],
 line:h=>[['p',`M${P(h.cx-10,h.my)}H${r1(h.cx+10)}`,'ks']],
 smile:h=>[['p',`M${P(h.cx-10,h.my-2)}Q${P(h.cx,h.my+8)} ${P(h.cx+10,h.my-2)}`,'ks']],
 leds:h=>[-9,-3,3,9].map(dx=>['c',h.cx+dx,r1(h.my),2.4,'a']),
 wave:h=>[['p',`M${P(h.cx-13,h.my)}q3.2 -7 6.5 0t6.5 0t6.5 0t6.5 0`,'as']],
 o:h=>[['c',h.cx,r1(h.my),4.5,'k']],
};
const TOPS={
 none:()=>[],
 antenna:(h,t)=>[['p',`M${P(h.cx,t+2)}V${r1(t-16)}`,'ks'],['c',h.cx,r1(t-20),5.5,'a']],
 twin:(h,t)=>[-1,1].flatMap(s=>[['p',`M${P(h.cx+s*h.hx*.4,t+2)}L${P(h.cx+s*h.hx*.62,t-16)}`,'ks'],['c',r1(h.cx+s*h.hx*.62),r1(t-19),4,'a']]),
 propeller:(h,t)=>[['p',`M${P(h.cx,t+2)}V${r1(t-13)}`,'ks'],['p',rotEllipse(h.cx-11,t-14,11,3.6,-8),'a2'],['p',rotEllipse(h.cx+11,t-14,11,3.6,8),'a2'],['c',h.cx,r1(t-14),3,'a']],
 siren:(h,t)=>[['r',h.cx-11,r1(t-5),22,7,2,'m2'],['p',`M${P(h.cx-8,t-5)}A8 9 0 0 1 ${P(h.cx+8,t-5)}Z`,'a'],['p',`M${P(h.cx-15,t-18)}l-5 -4M${P(h.cx+15,t-18)}l5 -4M${P(h.cx,t-20)}v-6`,'as']],
 bolt:(h,t)=>[['p',poly([[h.cx-3,t+2],[h.cx-9,t-10],[h.cx-1,t-10],[h.cx-5,t-26],[h.cx+9,t-6],[h.cx+1,t-6],[h.cx+5,t+2]]),'a']],
 dish:(h,t)=>[['p',`M${P(h.cx+4,t+2)}L${P(h.cx+8,t-10)}`,'ks'],['p',`M${P(h.cx-8,t-24)}A16 16 0 0 0 ${P(h.cx+20,t-4)}Z`,'m2'],['c',r1(h.cx+6),r1(t-14),2.6,'a']],
 spring:(h,t)=>[['p',`M${P(h.cx,t+2)}l-6 -3l12 -4l-12 -4l12 -4l-6 -3`,'ks'],['c',h.cx,r1(t-22),5.5,'a']],
 fin:(h,t)=>[['p',`M${P(h.cx-13,t+3)}Q${P(h.cx-12,t-22)} ${P(h.cx+14,t-20)}Q${P(h.cx+6,t-8)} ${P(h.cx+13,t+3)}Z`,'a2']],
 bulb:(h,t)=>[['r',h.cx-6,r1(t-7),12,9,2,'m2'],['c',h.cx,r1(t-16),9,'a'],['p',`M${P(h.cx-3,t-12)}l3 -4l3 4`,'ks']],
};
const SIDES={
 none:()=>[],
 bolts:h=>[-1,1].flatMap(s=>[['c',r1(h.cx+s*(h.hx+5)),r1(h.cy),6.5,'a2'],['c',r1(h.cx+s*(h.hx+5)),r1(h.cy),2.4,'k']]),
 cones:h=>[-1,1].map(s=>['p',poly([[h.cx+s*(h.hx-2),h.cy-9],[h.cx+s*(h.hx+15),h.cy],[h.cx+s*(h.hx-2),h.cy+9]]),'m2']),
 cups:h=>[-1,1].map(s=>['r',r1(h.cx+s*(h.hx+5)-6),r1(h.cy-12),12,24,5,'m2']),
 rods:h=>[-1,1].flatMap(s=>[['p',`M${P(h.cx+s*h.hx,h.cy-4)}L${P(h.cx+s*(h.hx+16),h.cy-16)}`,'ks'],['c',r1(h.cx+s*(h.hx+17)),r1(h.cy-17),3.6,'a']]),
 dials:h=>[-1,1].flatMap(s=>[['c',r1(h.cx+s*(h.hx+5)),r1(h.cy+2),7.5,'a'],['p',`M${P(h.cx+s*(h.hx+5),h.cy+2)}l${s*3.5} -4.5`,'ks']]),
};
const DETAILS={
 none:()=>[],
 rivets:h=>[[-1,-1],[1,-1],[-1,1],[1,1]].map(([i,j])=>['c',r1(h.cx+i*(h.hx-7)),r1(h.cy+j*(h.hy-7)),2,'k']),
 cheeks:h=>[-1,1].map(s=>['e',r1(h.cx+s*(h.edx+6)),r1(h.ey+12),5.5,3.4,'ag']),
 vents:h=>[-1,1].map(s=>['p',`M${P(h.cx+s*(h.hx-10),h.my-6)}h${s*-6}M${P(h.cx+s*(h.hx-10),h.my-1)}h${s*-6}M${P(h.cx+s*(h.hx-10),h.my+4)}h${s*-6}`,'ks']),
 light:h=>[['c',h.cx,r1(h.ey-15),3.6,'a']],
 seam:h=>[['p',`M${P(h.cx-h.hx+6,h.cy-h.hy+9)}H${r1(h.cx+h.hx-6)}`,'ks']],
};
const BODIES={
 box:h=>[['r',r1(h.cx-h.hx-8),r1(h.by),r1(h.hx*2+16),80,12,'m']],
 round:h=>[['e',h.cx,r1(h.by+44),r1(h.hx+20),48,'m']],
 shoulders:h=>[['p',`M${P(h.cx-h.hx-22,172)}L${P(h.cx-h.hx-12,h.by+6)}Q${P(h.cx-h.hx-10,h.by)} ${P(h.cx-h.hx,h.by)}H${r1(h.cx+h.hx)}Q${P(h.cx+h.hx+10,h.by)} ${P(h.cx+h.hx+12,h.by+6)}L${P(h.cx+h.hx+22,172)}Z`,'m']],
 slim:h=>[['r',r1(h.cx-h.hx*.7),r1(h.by),r1(h.hx*1.4),80,10,'m'],...[-1,1].map(s=>['c',r1(h.cx+s*(h.hx*.7+6)),r1(h.by+10),8,'m2'])],
};
const CHESTS={
 none:()=>[],
 core:h=>[['c',h.cx,r1(h.by+22),8,'ag'],['c',h.cx,r1(h.by+22),5,'a']],
 heart:h=>[heart(h.cx,h.by+22,8,'a')],
 bolt:h=>[['p',poly([[h.cx+2,h.by+10],[h.cx-6,h.by+24],[h.cx,h.by+24],[h.cx-3,h.by+35],[h.cx+7,h.by+19],[h.cx+1,h.by+19]]),'a2']],
 buttons:h=>[['r',h.cx-15,r1(h.by+13),30,14,4,'m2'],['c',h.cx-8,r1(h.by+20),3,'a'],['c',h.cx,r1(h.by+20),3,'a2'],['c',h.cx+8,r1(h.by+20),3,'w']],
 monitor:h=>[['r',h.cx-14,r1(h.by+12),28,18,3,'k'],['p',`M${P(h.cx-11,h.by+21)}h5l2 -5l3 9l3 -6l2 2h7`,'as']],
 star:h=>[['p',star(h.cx,h.by+22,9,4),'a2']],
};

const METALS=[['steel',210,.14,.66],['silver',210,.08,.8],['brass',44,.62,.62],['copper',22,.62,.56],['gunmetal',220,.12,.36],['bronze',30,.4,.46],['ivory',45,.4,.88]];
const GLOWS=['#4df0ff','#ff4d6d','#7cff6b','#ffd23f','#ff7bf0','#ff9f1c','#7aa2ff','#b388ff','#00e5a0'];
const STARTS=['Bolt','Cog','Gear','Rivet','Volt','Servo','Sprocket','Piston','Dynamo','Tinker','Flux','Zap','Byte','Ampere','Ohm','Diode','Relay','Circuit','Quartz','Socket','Spanner','Torque','Hertz','Joule','Nano','Kilo','Beep','Boop','Whirr','Chip','Wire','Lugnut','Axle','Gasket','Crank','Valve','Lever','Spring','Magnet','Probe','Sensor','Scanner','Widget','Doohickey','Clamp','Bracket','Fuse','Coil','Pulley','Solder','Cable','Capacitor','Transistor','Resistor','Kernel','Buffer','Cursor','Sprinkle','Blinker','Tick','Tock','Gyro','Turbine','Rotor','Flywheel','Bearing','Washer','Hinge','Sparkplug','Dipswitch','Toggle','Dial','Knob','Meter','Gauge','Anvil','Arc','Baud','Bit','Blip','Bobbin','Buzzer','Caliper','Cam','Chassis','Chime','Clanko','Clicker','Clockwork','Cobalt','Conduit','Crumb','Datum','Decibel','Doodad','Drill','Ducky','Echo','Ferrite','Filament','Flange','Flicker','Forge','Gadget','Gimbal','Girder','Glitch','Grommet','Hatch','Hopper','Hum','Ion','Jumper','Kettle','Lamp','Latch','Lens','Ludo','Mainframe','Manifold','Marble','Modem','Motor','Nibble','Nickel','Nozzle','Nut','Octet','Orbit','Oscillo','Pebble','Pinwheel','Pippop','Plinker','Plug','Polka','Primer','Quibit','Radar','Ramp','Reel','Rocker','Router','Rumble','Rusty','Scoop','Screw','Shim','Shutter','Signal','Siphon','Slider','Snorkel','Sonar','Spindle','Spool','Static','Stylus','Switch','Tangle','Thimble','Thrum','Tinsel','Trinket','Trowel','Tumbler','Vector','Vernier','Vortex','Wobble','Wrench','Yoyo','Zener','Zipper'];
const DESC={
 head:{box:'a boxy head',soft:'a rounded head',round:'a ball head',dome:'a domed head',trap:'a wedge head',hex:'a hex head',capsule:'a capsule head',can:'a tin-can head',tv:'a TV-set head'},
 eyes:{lens:'camera-lens eyes',glow:'glowing eyes',square:'square eyes',xeyes:'X-ed out eyes',slit:'slit eyes',led:'tiny LED eyes',hearts:'heart-shaped eyes',happy:'happy chevron eyes',pixel:'pixel eyes',ring:'ring-light eyes',single:'one big lens',bar:'a scanner visor'},
 top:{antenna:'an antenna',twin:'twin antennae',propeller:'a propeller',siren:'a flashing siren',bolt:'a lightning bolt',dish:'a satellite dish',spring:'a springy antenna',fin:'a fin',bulb:'a light bulb'},
 mouth:{grill:'a vent grill',speaker:'a speaker mouth',teeth:'metal teeth',line:'a flat mouth',smile:'a smile',leds:'an LED mouth',wave:'a sound-wave mouth',o:'a round speaker'},
 sides:{bolts:'neck bolts',cones:'cone ears',cups:'ear cups',rods:'side antennae',dials:'dial ears'},
 chest:{core:'a power core',heart:'a heart light',bolt:'a bolt badge',buttons:'a button panel',monitor:'a heart monitor',star:'a star badge'},
};

function makeRobot(n){
 const R=rng('robot:'+n);
 const head=R.pick(Object.keys(HEADS)),face=R.weighted({none:2,screen:2,visor:1.2,plate:1}),
  eyes=R.pick(Object.keys(EYES)),mouth=R.weighted({...Object.fromEntries(Object.keys(MOUTHS).map(k=>[k,1])),none:.5}),
  top=R.weighted({...Object.fromEntries(Object.keys(TOPS).map(k=>[k,1])),none:.8}),sides=R.weighted({...Object.fromEntries(Object.keys(SIDES).map(k=>[k,1])),none:1.5}),
  detail=R.weighted({...Object.fromEntries(Object.keys(DETAILS).map(k=>[k,1])),none:1.5}),body=R.pick(Object.keys(BODIES)),chest=R.pick(Object.keys(CHESTS));
 let m,shade,metal;
 if(R.chance(.4)){const [nm,hh,ss,ll]=R.pick(METALS);metal=nm;m=hsl(hh+R.range(-6,6),ss,ll);shade=hh;}
 else{const hh=R.range(0,360),ss=R.range(.45,.7),ll=R.range(.5,.66);m=hsl(hh,ss,ll);metal=hueName(hh,ss,ll);shade=hh;}
 const m2=face==='screen'?hsl(R.pick([200,160,250,0]),.35,.2):hsl(shade+R.pick([0,20,-20]),.3,R.pick([.82,.3])),a=R.pick(GLOWS),a2=hsl(shade+R.pick([140,180,220]),.6,.6);
 const hx=R.range(31,38),hy=R.range(27,33),cy=head==='round'?70:72;
 const h={cx:80,cy,hx:head==='round'?hy+4:hx,hy,by:cy+hy+(head==='can'?0:4)};
 h.ey=cy-hy*.12;h.edx=h.hx*.44;h.my=cy+hy*.5;
 if(face==='visor'&&['lens','square','xeyes','slit','hearts','happy','ring'].includes(eyes)){/* visor eyes glow through */}
 const t=topY(h,head);
 // A screen face gets light-coloured ink so the features read on the dark glass.
 const shapes=[...BODIES[body](h),['r',h.cx-9,r1(h.by-8),18,14,3,'m2'],...CHESTS[chest](h),...SIDES[sides](h),...TOPS[top](h,t),...HEADS[head](h),...FACES[face](h),...DETAILS[detail](h),...EYES[eyes](h),...MOUTHS[mouth](h)];
 if(face==='screen'||face==='visor')for(const s of shapes.slice(-EYES[eyes](h).length-MOUTHS[mouth](h).length)){if(s[s.length-1]==='k')s[s.length-1]='a';else if(s[s.length-1]==='ks')s[s.length-1]='as';}
 const traits=[head,face,eyes,mouth,top,sides,detail,body,chest,Math.floor(shade/40)];
 return {traits,parts:{head,eyes,top,mouth,sides,chest},metal,colors:{m,m2,a,a2},shapes};
}

export function robots(count,usedNames){
 const list=distinct(count,4,makeRobot),R=rng('robot-names'),out=[],starts=[...STARTS];
 for(const rb of list){
  let name='';
  while(!name&&starts.length){const st=starts.splice(R.int(starts.length),1)[0],nm=st+'-'+(R.int(98)+2);if(!usedNames.has(nm.toLowerCase())&&nameOk(nm))name=nm;}
  if(!name)throw new Error('ran out of robot names');
  usedNames.add(name.toLowerCase());
  const p=rb.parts,bits=[DESC.head[p.head],DESC.eyes[p.eyes],p.top!=='none'?DESC.top[p.top]:p.sides!=='none'?DESC.sides[p.sides]:p.chest!=='none'?DESC.chest[p.chest]:DESC.mouth[p.mouth]||'a quiet hum'];
  out.push({id:name.toLowerCase(),name,group:'robot',family:'robot',colors:rb.colors,shapes:rb.shapes,note:cap(`${article(rb.metal)} ${rb.metal} robot with ${listing(bits)}.`)});
 }
 return out;
}
