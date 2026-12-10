import {box,text,circle} from './runtime.js';

// Cargo Swing renderer. The world is drawn in canvas units; the camera never touches the simulation.
// Each port (every eight crates) has its own sky, light and weather.
const W=960,H=560,TAU=Math.PI*2;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));

// Classic shipping-container colours: [body, highlight, shadow].
const PAINT=[['#d2463c','#f07a62','#8f2a25'],['#2f6fb5','#5d9be0','#1c467a'],['#3e9a62','#6cc68b','#24633e'],['#e88a2e','#f9b464','#a65a17'],['#e8c33a','#fbe27a','#a8861b'],['#2a9d9a','#5dcfc8','#196966']];
const BRANDS=['RA LINES','BLUEWATER','HARBORCO','NORTHSTAR','CS–08','MERIDIAN'];

const PORTS=[
 {name:'BLUEWATER PIER',sky:['#7fb4e8','#f6c9a0','#fbe3c4'],sea:['#3f8fb1','#13506f'],sun:{x:760,y:150,r:38,c:'#fff1cf',glow:'#ffd69a'},hills:'#6f93a8',city:'#4f7489',lit:.15,gulls:true,accent:'#7ed3f2'},
 {name:'THE BREAKWATER',sky:['#3d9fe0','#8fd3f2','#d9f2fb'],sea:['#1f8fb0','#0b4b6b'],sun:{x:220,y:90,r:34,c:'#fffbe8',glow:'#fff3c0'},hills:'#5b8fa3',city:'#3d6d85',lit:0,gulls:true,spray:true,accent:'#68e0ff'},
 {name:'NIGHT FREIGHT',sky:['#050a1f','#122049','#2b2f63'],sea:['#16284e','#050b1c'],sun:{x:740,y:110,r:22,c:'#eef3ff',glow:'#8fb0ff'},hills:'#141d3d',city:'#0f1834',lit:1,stars:true,beam:true,accent:'#9e8bff'},
 {name:'CROSSWIND QUAY',sky:['#3a2a5c','#e46f5a','#f9b46b'],sea:['#a35a52','#2a2547'],sun:{x:480,y:300,r:52,c:'#ffd08a',glow:'#ff8d5a'},hills:'#59365a',city:'#3f2744',lit:.6,rain:.5,gulls:true,accent:'#ffab70'},
 {name:'LAST BOAT HOME',sky:['#1b2230','#3b4658','#5b6576'],sea:['#2c3f4f','#0b1520'],sun:null,hills:'#222c3a',city:'#1a2230',lit:.8,rain:1,storm:true,beam:true,accent:'#9fd4ff'}
];
const portFor=stage=>PORTS[(stage-1)%PORTS.length];

function line(c,x1,y1,x2,y2,color,width=1){c.strokeStyle=color;c.lineWidth=width;c.beginPath();c.moveTo(x1,y1);c.lineTo(x2,y2);c.stroke();}
function poly(c,points,fill,stroke,width=1){c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
function rounded(c,x,y,w,h,r,fill,stroke,width=1){box(c,x,y,w,h,r);if(fill){c.fillStyle=fill;c.fill();}if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}}
const hash=n=>{const s=Math.sin(n*127.1)*43758.5453;return s-Math.floor(s);};

// ---------- Sky, skyline and sea ----------
function backdrop(c,t,port,g){
 const sky=c.createLinearGradient(0,0,0,360);sky.addColorStop(0,port.sky[0]);sky.addColorStop(.62,port.sky[1]);sky.addColorStop(1,port.sky[2]);c.fillStyle=sky;c.fillRect(0,0,W,H);
 if(port.stars){for(let i=0;i<90;i++){const x=hash(i)*W,y=hash(i+40)*280,tw=.45+.55*Math.sin(t*1.7+i),big=hash(i+3)>.85?2:1.2;c.globalAlpha=.25+.55*tw*hash(i+9);c.fillStyle='#fff';c.fillRect(x,y,big,big);}c.globalAlpha=1;}
 if(port.sun){const s=port.sun,glow=c.createRadialGradient(s.x,s.y,s.r*.4,s.x,s.y,s.r*6);glow.addColorStop(0,s.glow+'aa');glow.addColorStop(1,s.glow+'00');c.fillStyle=glow;c.fillRect(0,0,W,380);circle(c,s.x,s.y,s.r);c.fillStyle=s.c;c.fill();if(port.stars){circle(c,s.x+8,s.y-5,s.r*.9);c.fillStyle=port.sky[0]+'cc';c.fill();}}
 if(port.storm){const strike=(Math.sin(t*.7)+Math.sin(t*1.9))>1.86;if(strike){c.fillStyle='#dfe8ff22';c.fillRect(0,0,W,H);c.strokeStyle='#eef3ffcc';c.lineWidth=2;c.beginPath();let x=200+hash(Math.floor(t*.7))*560,y=0;c.moveTo(x,y);while(y<300){x+=(hash(y+Math.floor(t))-.5)*40;y+=28;c.lineTo(x,y);}c.stroke();}}
 // Drifting clouds
 for(let i=0;i<6;i++){const x=(i*211+t*(6+i%3*3))%1260-150,y=40+(i*53)%150,a=port.stars?.08:port.storm?.45:.32;c.fillStyle=port.storm?`rgba(40,48,62,${a})`:`rgba(255,255,255,${a})`;for(let k=0;k<4;k++){c.beginPath();c.ellipse(x+k*34,y+Math.sin(k*2)*6,42+k%2*14,16+k%2*5,0,0,TAU);c.fill();}}
 // Far hills and a city line
 c.fillStyle=port.hills;c.beginPath();c.moveTo(0,330);for(let x=0;x<=W;x+=40)c.lineTo(x,300-Math.sin(x*.009+1)*22-Math.sin(x*.023)*10);c.lineTo(W,340);c.lineTo(0,340);c.fill();
 for(let i=0;i<24;i++){const x=i*41-8,h=22+hash(i)*70,w=30+hash(i+5)*14;c.fillStyle=port.city;c.fillRect(x,334-h,w,h);
  if(port.lit>0)for(let wy=334-h+6;wy<330;wy+=9)for(let wx=x+4;wx<x+w-4;wx+=7)if(hash(wx*3+wy)<port.lit*.55){c.fillStyle=hash(wx+wy)>.5?'#ffd68a':'#9fe3ff';c.globalAlpha=.55+.45*Math.sin(t*.5+wx);c.fillRect(wx,wy,3,4);c.globalAlpha=1;}}
 // Dockside cranes in silhouette
 for(const [x,flip]of[[150,1],[810,-1]]){c.strokeStyle=port.city;c.lineWidth=6;c.beginPath();c.moveTo(x,338);c.lineTo(x,230);c.lineTo(x+110*flip,206);c.moveTo(x-30*flip,236);c.lineTo(x,230);c.stroke();if(port.lit>.5){circle(c,x+110*flip,206,2.5);c.fillStyle=Math.sin(t*3)>0?'#ff5a5a':'#ff5a5a44';c.fill();}}
 // Lighthouse with a sweeping beam after dark
 const lx=60,ly=262;poly(c,[[lx-9,338],[lx+9,338],[lx+6,ly],[lx-6,ly]],'#e9edf2');c.fillStyle='#d2463c';for(let y=ly+12;y<338;y+=22)c.fillRect(lx-8,y,16,8);rounded(c,lx-8,ly-12,16,12,3,port.beam?'#fff3b0':'#c9d4dc');
 if(port.beam){const a=Math.sin(t*.8)*.9-.1,beam=c.createLinearGradient(lx,ly-6,lx+Math.cos(a)*700,ly-6+Math.sin(a)*120);beam.addColorStop(0,'#fff6c088');beam.addColorStop(1,'#fff6c000');c.fillStyle=beam;c.beginPath();c.moveTo(lx,ly-6);c.lineTo(lx+Math.cos(a-.06)*760,ly-6+Math.sin(a-.06)*760);c.lineTo(lx+Math.cos(a+.06)*760,ly-6+Math.sin(a+.06)*760);c.closePath();c.fill();}
 // Quay edge with safety paint
 c.fillStyle='#2b3440';c.fillRect(0,336,W,14);c.fillStyle='#e8c33a';for(let x=0;x<W;x+=36)c.fillRect(x,336,18,3);
 // Sea: gradient, sun glitter, three wave bands with foam
 const sea=c.createLinearGradient(0,350,0,H);sea.addColorStop(0,port.sea[0]);sea.addColorStop(1,port.sea[1]);c.fillStyle=sea;c.fillRect(0,350,W,210);
 if(port.sun){for(let i=0;i<22;i++){const y=356+i*8,w=8+i*2.4,x=port.sun.x+Math.sin(i*2.3+t*1.3)*(6+i*1.5);c.globalAlpha=Math.max(0,.45-i*.017);line(c,x-w,y,x+w,y,port.sun.c,2);}c.globalAlpha=1;}
 const rough=1+(port.rain||0)+(port.storm?1:0)+Math.min(1,(g.delivered||0)/60);
 for(let band=0;band<3;band++){
  const y0=362+band*48,amp=(2+band*1.6)*rough,speed=.8+band*.35,wave=x=>y0+Math.sin(x*.02+t*speed+band)*amp+Math.sin(x*.05-t*1.4)*amp*.4;
  c.fillStyle=`rgba(255,255,255,${.05+band*.03})`;c.beginPath();c.moveTo(0,H);for(let x=0;x<=W;x+=12)c.lineTo(x,wave(x));c.lineTo(W,H);c.closePath();c.fill();
  c.strokeStyle=`rgba(255,255,255,${.18+band*.08})`;c.lineWidth=1.2+band*.4;c.beginPath();for(let x=0;x<=W;x+=12)x?c.lineTo(x,wave(x)):c.moveTo(x,wave(x));c.stroke();
 }
 if(port.spray){for(let i=0;i<5;i++){const phase=(t*.6+i*.37)%1,x=90+i*190;c.globalAlpha=(1-phase)*.5;circle(c,x,350-phase*40,6+phase*16);c.fillStyle='#ffffff';c.fill();}c.globalAlpha=1;}
}

function gulls(c,t){
 c.strokeStyle='#1d2a36';c.lineWidth=1.6;
 for(let i=0;i<4;i++){const x=(t*(28+i*7)+i*260)%1100-70,y=110+i*26+Math.sin(t*.9+i)*12,f=Math.sin(t*7+i*2)*5;c.beginPath();c.moveTo(x-9,y-f*.6);c.quadraticCurveTo(x-4,y-5,x,y);c.quadraticCurveTo(x+4,y-5,x+9,y-f*.6);c.stroke();}
}

function weather(c,t,port,wind){
 if(!port.rain)return;const n=Math.round(60*port.rain),slant=6+wind*.4;
 c.strokeStyle=port.storm?'#c9d6e866':'#ffe3d055';c.lineWidth=1;c.beginPath();
 for(let i=0;i<n;i++){const x=((i*97+t*(60+wind*4))%1060+1060)%1060-50,y=(i*173+t*520)%620-30;c.moveTo(x,y);c.lineTo(x-slant,y+16);}c.stroke();
}

// ---------- Cargo containers ----------
function cargo(c,b,t=0,held=false){
 const w=b.w||40,h=b.h||28,index=typeof b.color==='number'?b.color:0,paint=PAINT[((index%PAINT.length)+PAINT.length)%PAINT.length],heavy=(b.mass||1)>1.3,light=(b.mass||1)<.9;
 c.save();c.translate(b.x||0,b.y||0);c.rotate(b.rotation||0);
 rounded(c,-w/2+2,-h/2+4,w,h,2,'#00000040');
 const g=c.createLinearGradient(0,-h/2,0,h/2);g.addColorStop(0,paint[1]);g.addColorStop(.18,paint[0]);g.addColorStop(1,paint[2]);
 rounded(c,-w/2,-h/2,w,h,2.5,g,'#0d1a24',1.2);
 // Corrugated ribs
 for(let x=-w/2+4;x<w/2-2;x+=4){line(c,x,-h/2+3,x,h/2-3,'#00000026',1.4);line(c,x+1.2,-h/2+3,x+1.2,h/2-3,'#ffffff1f',.7);}
 // Rails and corner castings
 line(c,-w/2+1,-h/2+1.5,w/2-1,-h/2+1.5,'#ffffff55',1);line(c,-w/2+1,h/2-1.5,w/2-1,h/2-1.5,'#00000055',1.5);
 c.fillStyle='#1b2630';for(const x of[-w/2,w/2-4])for(const y of[-h/2,h/2-4])c.fillRect(x,y,4,4);
 // Stencil plate
 rounded(c,-w/2+4,-4,w-8,8,1,'#00000026');text(c,heavy?'HEAVY':light?'LIGHT':BRANDS[index%BRANDS.length],0,2.6,5.4,'#ffffffd8','center');
 if(heavy){c.fillStyle='#111';c.fillRect(-w/2+3,h/2-6,w-6,3);c.fillStyle='#fbe27a';for(let x=-w/2+3;x<w/2-4;x+=6){c.beginPath();c.moveTo(x,h/2-3);c.lineTo(x+3,h/2-6);c.lineTo(x+5,h/2-6);c.lineTo(x+2,h/2-3);c.fill();}}
 if(held){line(c,-w/2+3,-h/2,0,-h/2-15,'#cfd8de',1.5);line(c,w/2-3,-h/2,0,-h/2-15,'#cfd8de',1.5);rounded(c,-w/2-2,-h/2-4,w+4,4,1,'#e8c33a','#6b5a14');}
 c.restore();
}

// ---------- The gantry crane ----------
function gantry(c,g,t,port){
 const a=g.anchorY??62,top=a-39,bottom=470;
 for(const x of[41,919]){
  const leg=c.createLinearGradient(x-12,0,x+12,0);leg.addColorStop(0,'#b38a12');leg.addColorStop(.4,'#f2c93a');leg.addColorStop(1,'#8f6c0c');
  c.fillStyle=leg;c.fillRect(x-11,top-20,22,bottom-top+20);
  c.strokeStyle='#6b520a';c.lineWidth=2;c.beginPath();for(let y=Math.floor(top/40)*40;y<bottom;y+=40){c.moveTo(x-10,y);c.lineTo(x+10,y+40);}c.stroke();
  rounded(c,x-26,440,52,14,3,'#2b3440','#5a6672');for(const dx of[-16,16]){circle(c,x+dx,456,5);c.fillStyle='#11171d';c.fill();}
 }
 // Girder with hazard stripes
 rounded(c,30,top,900,26,3,'#f2c93a','#6b520a',1.5);
 c.save();box(c,30,top+18,900,8,0);c.clip();c.fillStyle='#1b2028';for(let x=30;x<930;x+=16){c.beginPath();c.moveTo(x,top+26);c.lineTo(x+8,top+18);c.lineTo(x+16,top+18);c.lineTo(x+8,top+26);c.fill();}c.restore();
 c.strokeStyle='#a88512';c.lineWidth=1.4;c.beginPath();for(let x=42;x<914;x+=36){c.moveTo(x,top+3);c.lineTo(x+18,top+16);c.lineTo(x+36,top+3);}c.stroke();
 // Windsock: shows the wind before your first drop
 line(c,880,top-2,880,top-40,'#cfd8de',1.6);const wind=clamp((g.wind||0)/30,-1,1),end=880+wind*30+Math.sin(t*6)*2;
 poly(c,[[880,top-40],[end,top-35],[end,top-29],[880,top-28]],'#ff6b4a');line(c,880+(end-880)*.5,top-37,880+(end-880)*.5,top-28,'#fff',2);
 // Trolley with an operator cab
 const x=g.x??480;rounded(c,x-28,a-34,56,30,5,'#2b3440','#11171d',1.2);rounded(c,x-20,a-30,22,14,2,port.lit>.5?'#ffd68a':'#9fd4ef');rounded(c,x+5,a-30,15,22,2,'#3b4652');
 for(const dx of[-19,19]){circle(c,x+dx,a-2,5);c.fillStyle='#0d1218';c.fill();circle(c,x+dx,a-2,2);c.fillStyle='#9aa7b2';c.fill();}
 const hook=g.hook||{x,y:a+145},held=!!g.held;
 line(c,x-4,a,hook.x-3,hook.y-(held?28:10),'#1b2028',1.8);line(c,x+4,a,hook.x+3,hook.y-(held?28:10),'#56616c',1.4);
 rounded(c,hook.x-7,hook.y-(held?30:12),14,6,2,'#e8c33a','#6b520a');
 if(!held){c.strokeStyle='#cfd8de';c.lineWidth=3;c.beginPath();c.arc(hook.x+3,hook.y-2,5,-.6,Math.PI*1.3);c.stroke();}
}

// ---------- The ship ----------
function ship(c,g,t,port){
 const x=g.bargeX??480,roll=g.roll||0,wake=Math.min(1,Math.abs(g.bargeV||0)/80);
 c.fillStyle='#00000030';c.beginPath();c.ellipse(x,506,150,9,0,0,TAU);c.fill();
 c.save();c.translate(x,460);c.rotate(roll);
 // Hull: navy topsides, red bottom, white boot stripe, portholes
 poly(c,[[-142,0],[142,0],[134,24],[112,50],[-116,50],[-136,24]],'#163a5c','#0b1f33',1.4);
 poly(c,[[-130,30],[130,30],[112,50],[-116,50]],'#b8322b');
 line(c,-133,29,131,29,'#f4f1e8',3);
 for(let ix=-118;ix<=118;ix+=16){circle(c,ix,15,2.2);c.fillStyle=port.lit>.5?'#ffd68acc':'#0b1f33';c.fill();}
 text(c,'CS–08  BLUEWATER',0,46,6.5,'#f4f1e8cc','center');
 // Deck rail, bow and stern lights
 rounded(c,-140,-5,280,8,2,'#d9dde2','#8b949c');for(let ix=-136;ix<140;ix+=9)line(c,ix,-5,ix,-11,'#d9dde2',1.2);line(c,-138,-11,138,-11,'#d9dde2',1.2);
 for(const [ix,color]of[[-140,'#ff5a5a'],[140,'#5aff9b']]){line(c,ix,-5,ix,-22,'#d9dde2',2);circle(c,ix,-23,2.6);c.fillStyle=color;c.fill();if(port.lit>.5){circle(c,ix,-23,7);c.fillStyle=color+'33';c.fill();}}
 for(const b of g.stack||[])cargo(c,{...b,rotation:(b.rotation||0)-roll},t);
 c.restore();
 // Hull wash and wake
 c.strokeStyle='#ffffff88';c.lineWidth=2;c.beginPath();c.ellipse(x,506,148+wake*14,6+Math.sin(t*2)*1.5,0,0,TAU);c.stroke();
 if(wake>.05){const dir=(g.bargeV||0)>0?-1:1;for(let i=0;i<10;i++){c.globalAlpha=Math.max(0,wake*(.5-i*.045));circle(c,x+dir*(150+i*12),503+Math.sin(t*4+i)*2,3+i*.8);c.fillStyle='#fff';c.fill();}c.globalAlpha=1;}
}

// ---------- Canvas HUD ----------
function leanGauge(c,g,port){
 const x=890,y=70,angle=clamp(g.roll||0,-.85,.85),danger=Math.abs(angle)/.5;
 rounded(c,x-58,y-34,116,66,12,'#0b1420cc','#ffffff22');
 c.strokeStyle='#ffffff26';c.lineWidth=6;c.beginPath();c.arc(x,y+14,34,Math.PI*1.18,Math.PI*1.82);c.stroke();
 c.strokeStyle='#ff6b4a';c.beginPath();c.arc(x,y+14,34,Math.PI*1.18,Math.PI*1.3);c.stroke();c.beginPath();c.arc(x,y+14,34,Math.PI*1.7,Math.PI*1.82);c.stroke();
 c.save();c.translate(x,y+14);c.rotate(angle);line(c,0,0,0,-30,danger>.8?'#ff6b4a':port.accent,3);c.restore();circle(c,x,y+14,4);c.fillStyle='#fff';c.fill();
 text(c,'LEAN',x,y+28,8,'#ffffffaa','center');
}

function popups(c,g){
 for(const p of g.popups||[]){
  const a=clamp(p.life/1.2,0,1),grow=1+(1-a)*.15;c.globalAlpha=a;c.save();c.translate(p.x,p.y);c.scale(grow,grow);
  c.lineWidth=4;c.strokeStyle='#0b1420';c.font='800 18px "Segoe UI",system-ui,sans-serif';c.textAlign='center';c.strokeText(p.text,0,0);c.fillStyle='#fff';c.fillText(p.text,0,0);
  if(p.label){c.font='800 11px "Segoe UI",system-ui,sans-serif';c.strokeText(p.label,0,-18);c.fillStyle=p.label.startsWith('PERFECT')?'#ffe27a':'#9ff0c4';c.fillText(p.label,0,-18);}
  c.restore();
 }
 c.globalAlpha=1;
}

function banner(c,g,port){
 const b=g.banner;if(!b)return;c.globalAlpha=clamp(Math.min(b.life,3-b.life)*2,0,1);
 rounded(c,W/2-190,150,380,64,14,'#0b1420d9',port.accent,1.5);
 text(c,'NOW ENTERING',W/2,172,9,port.accent,'center');text(c,b.text.toUpperCase(),W/2,200,24,'#ffffff','center');c.globalAlpha=1;
}

export function draw(c,g,t){
 const time=g.time??t,stage=Math.max(1,g.level||1),port=portFor(stage),scale=clamp(g.viewScale||1,.1,1),camera=g.cameraY||0;
 if(document.body.dataset.port!==String(stage)){document.body.dataset.port=String(stage);document.body.style.setProperty('--accent',port.accent);}
 const calm=document.documentElement.dataset.motion==='reduced'||matchMedia('(prefers-reduced-motion: reduce)').matches,shake=calm?0:(g.shake||0)*6,sx=shake?(Math.random()-.5)*shake:0,sy=shake?(Math.random()-.5)*shake:0;
 c.save();c.beginPath();c.rect(0,0,W,H);c.clip();c.translate(sx,sy);
 backdrop(c,time,port,g);if(port.gulls)gulls(c,time);
 c.save();c.translate(480,0);c.scale(scale,scale);c.translate(-480,-camera);
 gantry(c,g,time,port);ship(c,g,time,port);
 const f=g.forecast;
 if(g.held&&f){
  const hook=g.hook,safe=f.safe!==false,glow=safe?'#7dffb0':'#ff8a6a';
  c.strokeStyle=glow+'88';c.lineWidth=1.6;c.setLineDash([2,7]);c.beginPath();c.moveTo(hook.x,hook.y+18);c.quadraticCurveTo((hook.x+f.x)/2+(g.wind||0)*.1,(hook.y+f.y)/2,f.x,f.y);c.stroke();c.setLineDash([]);
  const pulse=1+Math.sin(time*6)*.12;c.strokeStyle=glow;c.lineWidth=2;c.beginPath();c.ellipse(f.x,f.y,20*pulse,4.5*pulse,0,0,TAU);c.fillStyle=glow+'22';c.fill();c.stroke();
 }
 if(g.held){const supplied=g.cargo||{},hook=g.hook;cargo(c,{...supplied,x:hook.x,y:hook.y,rotation:g.angle||0},time,true);}
 if(g.crate)cargo(c,g.crate,time);
 for(const b of g.debris||[]){c.globalAlpha=clamp((560-b.y)/100,.08,1);cargo(c,b,time);if(b.y>490){c.globalAlpha=clamp(b.life/3,0,1)*.6;for(let i=0;i<6;i++){circle(c,b.x+(i-2.5)*8,500-Math.abs(Math.sin(time*8+i))*14,3);c.fillStyle='#fff';c.fill();}}}c.globalAlpha=1;
 for(const p of g.particles||[]){c.globalAlpha=clamp((p.life??1)*1.5,0,1);circle(c,p.x,p.y,p.r??2.4);c.fillStyle=p.color||'#fff';c.fill();}c.globalAlpha=1;
 popups(c,g);
 c.restore();
 weather(c,time,port,g.wind||0);
 leanGauge(c,g,port);banner(c,g,port);
 text(c,port.name+'  ·  PORT '+String(stage).padStart(2,'0'),24,H-18,10,'#ffffffcc');
 const vignette=c.createRadialGradient(W/2,H/2,H*.35,W/2,H/2,H*.9);vignette.addColorStop(0,'#00000000');vignette.addColorStop(1,'#00000055');c.fillStyle=vignette;c.fillRect(0,0,W,H);
 if((g.shake||0)>.6){c.fillStyle='#ff3b3018';c.fillRect(0,0,W,H);}
 c.restore();
}
