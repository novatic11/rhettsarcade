// Trading Card art: every card is painted as an SVG from its catalog entry, in its pack's style.
// `artSVG(card,{tall})` returns markup. tall=true fills a whole card (Full Art); otherwise a 4:3 window.
const INK='#1b1a2e';
let seq=0;
function hash(s){let h=2166136261;for(const c of String(s)){h^=c.charCodeAt(0);h=Math.imul(h,16777619);}return h>>>0;}
function rng(seed){let h=hash(seed)||1;return()=>{h^=h<<13;h^=h>>>17;h^=h<<5;return (h>>>0)/4294967296;};}
export function shade(hex,amt){const n=parseInt(hex.slice(1,7),16);const f=v=>Math.max(0,Math.min(255,Math.round(amt<0?v*(1+amt):v+(255-v)*amt)));return '#'+[n>>16,n>>8&255,n&255].map(v=>f(v).toString(16).padStart(2,'0')).join('');}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=(x,y,w,h,fill,extra='')=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" ${extra}/>`;
const C=(x,y,r,fill,extra='')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${extra}/>`;
const P=(d,fill,extra='')=>`<path d="${d}" fill="${fill}" ${extra}/>`;
const E=(x,y,rx,ry,fill,extra='')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${extra}/>`;
const ST=(w=4,c=INK)=>`stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const glow=(id,x,y,r,c,o=.55)=>`<radialGradient id="${id}"><stop offset="0" stop-color="${c}" stop-opacity="${o}"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient>${C(x,y,r,`url(#${id})`)}`;
const eyes=(x1,x2,y,r=5,c=INK)=>C(x1,y,r,c)+C(x2,y,r,c)+C(x1-r*.35,y-r*.35,r*.35,'#fff')+C(x2-r*.35,y-r*.35,r*.35,'#fff');

// ---------- Backgrounds ----------
function background(kind,id,c){
 const r=rng(id+kind);let s='',defs='';
 const stars=(n,col='#fff')=>{let o='';for(let i=0;i<n;i++)o+=C((r()*320-60).toFixed(1),(r()*320-60).toFixed(1),(r()*1.4+.3).toFixed(2),col,`opacity="${(r()*.7+.3).toFixed(2)}"`);return o;};
 switch(kind){
  case 'so2':defs+=`<pattern id="${id}d" width="12" height="12" patternUnits="userSpaceOnUse">${R(0,0,12,12,'#152338')}${C(6,6,1.4,'#23395b')}</pattern>`;s+=R(-60,-60,320,320,`url(#${id}d)`)+glow(id+'g',100,100,110,c,.35);break;
  case 'bfs':defs+=`<pattern id="${id}w" width="16" height="200" patternUnits="userSpaceOnUse">${R(0,0,16,200,'#cbb55a')}${R(0,0,3,200,'#b9a24a')}${R(8,0,1.5,200,'#d9c56c')}</pattern><radialGradient id="${id}v"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".7"/></radialGradient>`;
   s+=R(-60,-60,320,320,`url(#${id}w)`)+R(-60,168,320,100,'#8d7a3a')+R(-60,166,320,4,'#6d5c25')+R(40,-60,120,22,'#fffbe0','opacity=".9"')+glow(id+'l',100,-30,120,'#fff6c0',.5)+R(-60,-60,320,320,`url(#${id}v)`);break;
  case 'space':s+=R(-60,-60,320,320,'#070a18')+glow(id+'n',r()*200,r()*200,140,c,.22)+stars(70);break;
  case 'rust':s+=R(-60,-60,320,320,'#1a0d14')+stars(40)+glow(id+'h',100,190,160,'#ff8a4a',.35)+P('M-60 170 Q20 150 100 162 T260 156 V260 H-60Z','#8a3a22')+P('M-60 184 Q40 170 120 180 T260 176 V260 H-60Z','#6a2a18');break;
  case 'neon':defs+=`<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1a0b3a"/><stop offset="1" stop-color="#3a0b44"/></linearGradient>`;
   s+=R(-60,-60,320,320,`url(#${id}s)`);for(let i=-6;i<=12;i++)s+=`<line x1="${100+(i-3)*12}" y1="140" x2="${100+(i-3)*70}" y2="260" stroke="#ff5bb0" stroke-opacity=".35" stroke-width="1.2"/>`;for(let i=0;i<6;i++)s+=`<line x1="-60" y1="${140+i*i*4}" x2="260" y2="${140+i*i*4}" stroke="#ff5bb0" stroke-opacity=".35" stroke-width="1.2"/>`;s+=glow(id+'g',100,80,110,c,.4);break;
  case 'tiles':s+=R(-60,-60,320,320,'#0e1424');for(let x=-60;x<260;x+=20)for(let y=-60;y<260;y+=20)s+=r()<.13?'':R(x+1,y+1,18,18,'#26344f','rx="3"');s+=glow(id+'g',100,100,120,c,.3);break;
  case 'belt':s+=R(-60,-60,320,320,'#ffe9f4');for(let i=-60;i<260;i+=24)s+=P(`M${i} -60 l24 0 l-80 320 l-24 0z`,'#ffd3ea');s+=R(-60,150,320,60,'#4a4660')+R(-60,150,320,6,'#2e2b40');for(let i=-60;i<260;i+=22)s+=R(i,170,12,4,'#6a6680');break;
  case 'sea':defs+=`<linearGradient id="${id}s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#174955"/><stop offset="1" stop-color="#061423"/></linearGradient>`;
   s+=R(-60,-60,320,320,`url(#${id}s)`);for(let i=0;i<4;i++)s+=P(`M${30+i*45} -60 l20 0 l${40+i*10} 320 l-50 0z`,'#bff','opacity=".05"');for(let i=0;i<12;i++)s+=C((r()*240-20).toFixed(1),(r()*240-20).toFixed(1),(r()*3+1).toFixed(1),'none','stroke="#bff" stroke-opacity=".35"');s+=P('M-60 190 Q0 170 50 186 T150 180 T260 184 V260 H-60Z','#0a2430');break;
  case 'pond':defs+=`<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fd3ff"/><stop offset="1" stop-color="#dff4ff"/></linearGradient>`;
   s+=R(-60,-60,320,320,`url(#${id}k)`)+C(160,30,16,'#fff6b0')+E(40,40,26,9,'#fff','opacity=".9"')+E(60,34,18,8,'#fff','opacity=".9"')+R(-60,130,320,140,'#7cc36a')+P('M-60 130 Q40 118 100 128 T260 124 V140 H-60Z','#92d57e');for(let i=0;i<10;i++){const x=r()*240-20;s+=P(`M${x.toFixed(1)} ${150+r()*60} l3 -9 l3 9z`,'#5fa64e');}s+=E(100,176,80,14,'#4aa3d8','opacity=".55"');break;
  case 'night':s+=R(-60,-60,320,320,'#1a1430')+stars(30,'#e8e0ff')+C(150,40,16,'#f0ecd0')+R(-60,140,320,140,'#2c3a2a')+E(100,176,80,14,'#3a5a7a','opacity=".7"');break;
  case 'crypt':s+=R(-60,-60,320,320,'#17141d');for(let y=-60;y<260;y+=18)for(let x=-60+(y/18%2)*14;x<260;x+=28)s+=R(x+1,y+1,26,16,r()<.5?'#211c29':'#1d1925','rx="2"');s+=glow(id+'t',100,100,120,c,.35)+R(-60,172,320,100,'#120f17');break;
  case 'paper':s+=R(-60,-60,320,320,'#efe4c8');for(let y=-60;y<260;y+=14)s+=`<line x1="-60" y1="${y}" x2="260" y2="${y}" stroke="#c9b48a" stroke-opacity=".35"/>`;s+=glow(id+'g',100,100,110,c,.35)+R(-60,-60,320,320,'none',`stroke="#8a6d4a" stroke-opacity=".25" stroke-width="40"`);break;
  case 'meadow':s+=R(-60,-60,320,320,'#bfe2c4')+C(60,40,30,'#fff','opacity=".5"')+R(-60,140,320,140,'#a8c88b')+P('M-60 160 Q60 150 100 166 T260 156 V260 H-60Z','#efd7ac');break;
  case 'felt':s+=R(-60,-60,320,320,'#174a2c');for(let i=0;i<40;i++)s+=C((r()*320-60).toFixed(1),(r()*320-60).toFixed(1),.8,'#2a6a40');s+=glow(id+'g',100,100,120,c,.3)+R(-60,-60,320,320,'none','stroke="#6a3a1a" stroke-width="60"');break;
  case 'dock':defs+=`<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffb27a"/><stop offset="1" stop-color="#ffe2b8"/></linearGradient>`;s+=R(-60,-60,320,320,`url(#${id}k)`)+C(40,60,24,'#fff3c0','opacity=".8"')+R(-60,160,320,100,'#2a5a8a');for(let i=0;i<8;i++)s+=P(`M${-60+i*44} ${176+(i%3)*10}q10-4 20 0`,'none','stroke="#8ac4ff" stroke-width="2"');break;
  case 'floor':s+=R(-60,-60,320,320,'#1b0f2e');for(let x=-60;x<260;x+=24)for(let y=-60;y<260;y+=24)s+=C(x+12,y+12,3,['#ff5bb0','#4ad0ff','#ffd34a'][(((x+y)/24)%3+3)%3],'opacity=".35"');s+=glow(id+'g',100,100,120,c,.35);break;
  case 'museum':s+=R(-60,-60,320,320,'#12151c')+R(-60,160,320,100,'#2a2420')+glow(id+'g',100,40,120,'#8aa4c8',.3);break;
  case 'warehouse':s+=R(-60,-60,320,320,'#5a5048');for(let x=-60;x<260;x+=40)s+=R(x,-60,4,320,'#4a4038');s+=R(-60,160,320,100,'#8a8478')+P('M-60 176h320','none','stroke="#e8c020" stroke-width="6" stroke-dasharray="20 14"');break;
  case 'none':break;
  default:s+=R(-60,-60,320,320,'#222');
 }
 return {defs,s};
}

// ---------- Square Off 2 ----------
function sq(a,id){
 const h=hash(a.a),sec={vortrox:1,flip:1,original:1,lumen:1,tabby:1,dynamo:1}[a.a];let s='',pre='';
 if(a.a==='vortrox')pre+=P('M-30 150l30-40 26 34 28-42 26 34 28-40 30 34','none',`stroke="${a.o}" stroke-width="10" stroke-linejoin="miter" opacity=".8"`);
 if(a.a==='lumen')pre+=glow(id+'lm',100,100,90,'#ffe98a',.7);
 if(a.a==='dynamo')for(const [x,y]of [[36,60],[160,70],[150,150]])pre+=P(`M${x} ${y}l10-16-4 12 10-2-12 18 4-12z`,'#ffd23f',ST(2));
 const eye=a.a==='original'?0:h%4,mouth=(h>>>3)%3;
 const ears=a.a==='tabby'?P('M64 66l8-26 18 18zM136 66l-8-26-18 18z',a.b,ST(5)):'';
 s+=`<g transform="${a.a==='flip'?'rotate(180 100 104)':'rotate('+((h%9)-4)+' 100 104)'}">`;
 s+=R(66,52,24,64,a.j||'#23395b',ST(5)+' rx="7"')+P('M70 118h16l-8 24z','#ffb347',ST(3));
 s+=ears+R(62,62,84,84,a.d,'rx="16"')+R(56,56,84,84,a.b,ST(5)+' rx="16"');
 if(a.a!=='original')s+=R(66,66,64,32,a.p,ST(4)+' rx="10"');
 const ey=a.a==='original'?88:82;
 s+=[eyes(84,112,ey,5.5),P(`M78 ${ey}h12M106 ${ey}h12`,'none',ST(5)),P(`M80 ${ey-2}l9 5M116 ${ey-2}l-9 5`,'none',ST(5))+eyes(86,110,ey+4,4),P(`M80 ${ey+3}q5-8 10 0M106 ${ey+3}q5-8 10 0`,'none',ST(4))][eye];
 s+=[P('M86 116q12 10 24 0','none',ST(4)),P('M90 116h16','none',ST(4)),P('M88 114l6 5 4-5 4 5 6-5','none',ST(3.5))][mouth];
 s+=R(66,128,64,7,a.o,'rx="3.5"')+'</g>';
 if(sec)s+=P('M100 20l4 9 10 1-8 6 3 10-9-5-9 5 3-10-8-6 10-1z','#fff4a0',ST(2));
 return pre+s;
}
function boss(a,id){
 const c=a.c,d=shade(c,-.35),m=a.m;let s='',under='';
 const kind=/walker|siege|jugg/.test(m)?'legs':/hover|fortress|interceptor|proto|stalker|hunter/.test(m)?'jets':/modular|carousel|hydra|binary/.test(m)?'orbs':/crawler|scuttler|dripper/.test(m)?'crawl':/hopper|quake|skyhopper/.test(m)?'spring':/phaser|blinkstorm|echo/.test(m)?'ghost':/orbiter|comet/.test(m)?'ring':/pendulum|wrecking|chime/.test(m)?'chain':m==='final'?'final':['jets','legs','orbs','ring','spring'][hash(m)%5];
 if(kind==='legs')under+=P('M70 130l-12 40h-12M130 130l12 40h12','none',ST(9,d))+P('M70 130l-12 40h-12M130 130l12 40h12','none',ST(4));
 if(kind==='jets'||kind==='final')under+=P('M72 136l8 30 8-30zM112 136l8 30 8-30z','#ffb347',ST(3))+P('M76 138l4 16 4-16zM116 138l4 16 4-16z','#fff3a0');
 if(kind==='spring')under+=P('M100 132l-16 6 32 6-32 6 32 6-32 6 16 6','none',ST(5,'#c0c6cc'))+R(80,168,40,8,'#5a6070',ST(3));
 if(kind==='chain')under+=P('M100 -40V58','none',`stroke="#8a8f98" stroke-width="5" stroke-dasharray="8 4"`);
 if(kind==='ring')under+=E(100,100,92,26,'none',`stroke="${c}" stroke-width="4" opacity=".6"`);
 if(kind==='crawl')for(let i=0;i<3;i++)under+=P(`M58 ${82+i*18}l-22 ${-8+i*8}M142 ${82+i*18}l22 ${-8+i*8}`,'none',ST(6));
 if(kind==='ghost')under+=R(36,48,92,84,'none',`stroke="${c}" stroke-width="3" stroke-dasharray="6 5" rx="10" opacity=".7"`);
 const big=kind==='final'?1.15:1;
 s+=`<g transform="translate(100 96) scale(${big}) translate(-100 -96)">`;
 s+=R(34,74,22,16,'#5a6070',ST(4)+' rx="3"')+R(144,74,22,16,'#5a6070',ST(4)+' rx="3"')+R(24,78,14,8,'#3a3f4a')+R(162,78,14,8,'#3a3f4a');
 s+=R(52,50,100,84,d,'rx="12"')+R(48,46,100,84,c,ST(5)+' rx="12"')+R(58,56,80,22,shade(c,.25),'rx="6"');
 s+=C(98,98,17,'#2a0b10',ST(4))+C(98,98,11,'#ff3b4e')+C(94,94,4,'#ffd0d6')+glow(id+'e',98,98,34,'#ff3b4e',.45);
 s+=R(58,116,80,6,d,'rx="3"');for(let i=0;i<5;i++)s+=R(62+i*15,116,8,6,'#ffd23f');
 if(kind==='final')s+=P('M54 46l10-22 10 22M90 46l10-28 10 28M126 46l10-22 10 22','#ffd23f',ST(4));
 if(kind==='orbs')for(const [x,y]of [[30,50],[170,52],[100,160]])s+=C(x,y,14,shade(c,.15),ST(4))+C(x,y,5,'#ff3b4e');
 s+='</g>';
 return under+s;
}

// ---------- Backrooms ----------
function ent(a,id){
 const c=a.c||'#3d3a36',dk='#120f08',W='#f6f2e0';let s='';
 const human=(fill,head=true)=>P('M86 70h28l6 50-6 50h-8l-6-44-6 44h-8l-6-50z',fill)+P('M86 74l-16 52M114 74l16 52','none',`stroke="${fill}" stroke-width="8" stroke-linecap="round"`)+(head?C(100,56,15,fill):'');
 switch(a.s){
  case 'party':s+=P('M76 78h48l8 56-8 40h-12l-4-36-4 36h-12l-8-40z',c,ST(3))+P('M76 84l-20 48M124 84l20 48','none',`stroke="${c}" stroke-width="12" stroke-linecap="round"`)+R(78,30,44,46,c,ST(3)+' rx="8"')+C(90,48,4,dk)+C(110,48,4,dk)+P('M84 60q16 14 32 0','none',ST(4,dk));break;
  case 'smile':s+=R(20,30,160,120,'#06050a','rx="10"')+glow(id+'s',100,90,70,'#fff',.15)+E(76,74,9,5,W)+E(124,74,9,5,W)+P('M58 100q42 40 84 0q-42 22-84 0z',W)+P('M70 108v8M82 112v10M94 114v11M106 114v11M118 112v10M130 108v8','none',ST(2,'#06050a'));break;
  case 'tall':s+=`<g opacity=".92">${P('M92 60h16l4 70-4 46h-5l-3-40-3 40h-5l-4-46z',c)}${P('M92 64l-18 70M108 64l18 70','none',`stroke="${c}" stroke-width="6" stroke-linecap="round"`)}${E(100,46,11,15,c)}</g>`+C(96,44,2,'#fff','opacity=".8"')+C(104,44,2,'#fff','opacity=".8"');break;
  case 'crawl':s+=P('M50 140q10-40 50-44q40 2 56 30l8 26-8 2-10-20-10 20h-8l2-22h-40l-8 24h-8l2-26-10 12z',c)+E(150,112,14,10,c)+C(156,110,2.5,'#ff4a3a')+P('M154 120l10 8','none',ST(2,'#e8dcc0'));break;
  case 'moth':s+=P('M100 100Q40 40 30 90Q40 130 100 110Q160 130 170 90Q160 40 100 100z',c,ST(3,'#5a5030'))+P('M100 108Q60 130 66 160Q90 150 100 116Q110 150 134 160Q140 130 100 108z',shade(c,-.15),ST(3,'#5a5030'))+C(58,86,10,'#3a2a10')+C(142,86,10,'#3a2a10')+C(58,86,4,'#ffd34a')+C(142,86,4,'#ffd34a')+E(100,108,5,24,'#3a3020')+glow(id+'f',100,40,50,'#fff8c0',.6);break;
  case 'clump':for(let i=0;i<9;i++){const x=100+Math.cos(i*.7)*28,y=118+Math.sin(i*1.3)*20;s+=P(`M${x} ${y}l${Math.cos(i)*40} ${Math.sin(i*2)*30}`,'none',`stroke="${c}" stroke-width="9" stroke-linecap="round"`);}s+=C(100,120,30,shade(c,-.1));break;
  case 'arm':s+=E(40,100,20,30,'#1a140a')+P('M40 100Q90 80 130 110T170 130','none',`stroke="${c}" stroke-width="12" stroke-linecap="round"`)+P('M166 124l14-6M168 130l16 0M166 136l14 8','none',ST(4,c));break;
  case 'bird':s+=E(100,110,26,34,c,ST(3))+C(100,70,20,c,ST(3))+P('M114 66q16 4 10 16q-6-4-12-6z','#222')+C(106,64,5,'#ffd34a')+C(107,64,2.2,'#111')+P('M88 140l-10 34h10l6-20 6 20h10l-10-34z',shade(c,-.25))+P('M80 96q-14 20-6 40q10-20 14-32z',shade(c,-.2));break;
  case 'faceless':s+=human('#2a2620')+E(100,56,13,16,c)+P('M96 104h8','none',ST(2,'#444'));break;
  case 'blob':s+=P('M60 170q-20-60 40-80q60 20 40 80z',c,ST(3,'#3a5a20'))+C(86,130,6,shade(c,.3))+C(120,118,8,shade(c,.3))+C(104,150,5,shade(c,.3));break;
  case 'window':s+=R(46,40,108,100,'#5a4a2a',ST(4))+R(52,46,96,88,'#9fd4ff')+C(120,70,12,'#fff6a0')+P('M52 120q30-24 50-6t46-4v24H52z','#6ac06a')+P('M100 46v88M52 90h96','none',ST(4,'#5a4a2a'));break;
  case 'suit':s+=human('#1e1e24')+P('M90 80l10 20 10-20z','#f0f0f0')+R(86,28,28,22,'#111',ST(2))+R(80,48,40,5,'#111')+E(100,58,12,13,'#3a2a20')+C(96,56,2,'#ffd34a')+C(104,56,2,'#ffd34a');break;
  case 'rat':s+=E(100,138,38,18,c)+C(136,128,14,c)+P('M60 140q-30 0-40 20','none',ST(3,'#8a5a5a'))+P('M140 116l6-16M132 116l-2-16','none',ST(3,'#ff4a3a'))+C(146,100,3,'#ff4a3a')+C(130,100,3,'#ff4a3a')+C(142,126,2.5,'#ff4a3a');break;
  case 'puppet':s+=R(80,80,40,60,'#7a5a40',ST(3))+C(100,62,22,c,ST(3))+C(92,58,5,'#111')+C(108,58,5,'#111')+P('M90 72q10 6 20 0','none',ST(3))+P('M80 86l-14 40M120 86l14 40M88 140l-4 30M112 140l4 30','none',ST(7,'#7a5a40'))+P('M100 20v20M80 20v60M120 20v60','none','stroke="#ddd" stroke-width="1"');break;
  case 'doll':s+=P('M80 84h40l12 60H68z','#d65a6a',ST(3))+C(100,62,22,'#f6e0d0',ST(3))+P('M78 56q22-30 44 0q-4-24-22-26q-18 2-22 26z','#e85a3a')+C(92,62,4,'#111')+C(108,62,4,'#111')+C(88,70,4,'#ff9ab0','opacity=".7"')+C(112,70,4,'#ff9ab0','opacity=".7"')+P('M94 74h12','none',ST(2,'#a03030'))+P('M86 144v26M114 144v26','none',ST(6,'#f6e0d0'));break;
  case 'box':s+=R(66,90,68,70,c,ST(4)+' rx="6"')+C(88,112,6,'#111')+C(112,112,6,'#111')+P('M134 110q30-10 34 30','none',ST(6,c))+R(84,132,32,8,'#3a3020','rx="3"');break;
  case 'goblin':s+=E(100,132,30,28,c)+C(100,96,22,c)+P('M80 84l-10-18 18 8zM120 84l10-18-18 8z',c)+C(92,96,4,'#b6ff4a')+C(108,96,4,'#b6ff4a')+glow(id+'g',100,96,30,'#b6ff4a',.3);break;
  case 'balloon':for(const [x,y,col]of [[78,70,'#ff5a7a'],[118,58,'#5ab0ff'],[104,96,'#ffd34a']])s+=E(x,y,18,22,col,ST(3))+P(`M${x} ${y+22}q-6 30 4 70`,'none',ST(2,'#ddd'));s+=P('M96 100h16l-2 6h-12z','#fff',ST(1.5));break;
  case 'tv':s+=human('#2a2a30',false)+R(76,26,48,38,'#5a5e66',ST(3)+' rx="4"')+R(82,32,36,26,'#9aa0a8');for(let i=0;i<6;i++)s+=R(82,33+i*4,36,2,i%2?'#cfd4da':'#6a7078');s+=P('M90 26l-8-12M110 26l8-12','none',ST(2));break;
  case 'jelly':s+=glow(id+'j',100,90,60,c,.6)+P('M70 96q30-50 60 0z',c,'opacity=".85"')+P('M76 96q-4 30 4 50M90 96q4 30-4 56M104 96q-4 30 4 60M118 96q4 30-2 48','none',`stroke="${c}" stroke-width="3" opacity=".7"`)+C(92,82,3,'#fff')+C(108,82,3,'#fff');break;
  case 'door':s+=R(60,40,80,130,'#3a2a1a')+R(64,44,72,126,'#050403')+P('M64 44l40 8v122l-40-4z',c,ST(3))+C(96,110,3,'#ffd34a')+E(122,90,6,4,'#fff','opacity=".9"')+C(122,90,2,'#111');break;
  case 'scrap':for(let i=0;i<10;i++){const x=60+(i*37%80),y=70+(i*53%90);s+=P(`M${x} ${y}l${14+i%3*6} -6l6 ${16+i%4*4}l-${18+i%2*6} 4z`,i%2?c:shade(c,-.25),ST(2))}s+=C(100,110,7,'#7ad0ff')+glow(id+'v',100,110,30,'#7ad0ff',.6);break;
  case 'wisp':s+=glow(id+'w',100,100,70,c,.5)+P('M100 40q30 20 22 70q-6 40-22 64q-16-24-22-64q-8-50 22-70z',c,'opacity=".7"')+C(92,80,4,'#111','opacity=".6"')+C(108,80,4,'#111','opacity=".6"');break;
  case 'bunny':s+=human('#2a3a5a')+E(100,60,16,18,c)+E(90,30,5,18,c)+E(110,30,5,18,c)+C(94,58,2.5,'#111')+C(106,58,2.5,'#111')+R(86,90,28,6,'#fff');break;
  case 'lady':s+=P('M84 76h32l18 96H66z',c,ST(3,'#8a8070'))+C(100,58,15,'#f3ece0',ST(2,'#8a8070'))+P('M84 56q16-30 32 0q-2 20-6 28h-20q-4-8-6-28z','#2a2420')+C(95,58,2,'#111')+C(105,58,2,'#111');break;
  case 'cat':s+=E(100,140,30,24,c)+C(100,104,22,c)+P('M82 92l-6-22 16 12zM118 92l6-22-16 12z',c)+E(92,104,5,4,'#fff')+E(108,104,5,4,'#fff')+P('M84 84q-4 12 0 20M116 84q4 12 0 20','none',ST(3,'#5aff9a'))+P('M128 150q30 0 24-30','none',ST(6,c))+glow(id+'c',100,104,30,'#fff',.25);break;
  case 'wheel':s+=C(78,146,26,'none',ST(6,'#2a2a30'))+C(130,156,12,'none',ST(5,'#2a2a30'))+P('M70 70v60h60M70 100h50l10 40','none',ST(7,c))+R(66,60,12,50,c,'rx="4"');break;
  case 'blub':s+=E(100,120,44,38,c,ST(3,shade(c,-.4)))+P('M64 96l4-26 18 16zM136 96l-4-26-18 16z',c,ST(3,shade(c,-.4)))+E(84,118,12,14,'#fff')+E(116,118,12,14,'#fff')+C(86,120,8,'#111')+C(118,120,8,'#111')+C(89,116,3,'#fff')+C(121,116,3,'#fff');break;
  case 'star':s+=glow(id+'m',100,100,70,'#b6ff4a',.5)+P('M100 40l16 40 42 4-32 26 10 42-36-22-36 22 10-42-32-26 42-4z',c,ST(3,'#b6ff4a'))+P('M100 64l8 22 22 2-16 14 6 22-20-12-20 12 6-22-16-14 22-2z','#ff9af0','opacity=".6"');break;
  case 'snake':s+=P('M40 160q40-20 20-50t40-40 50 20','none',`stroke="${c}" stroke-width="18" stroke-linecap="round"`)+P('M40 160q40-20 20-50t40-40 50 20','none',`stroke="${shade(c,.25)}" stroke-width="4" stroke-dasharray="4 10"`)+C(150,90,14,c)+C(154,86,3,'#ffea4a')+P('M162 94l12 4-12 2','none',ST(2,'#d02020'));break;
  case 'weed':s+=P('M100 176V90','none',ST(6,c));for(let i=0;i<6;i++)s+=P(`M100 ${170-i*14}q${i%2?30:-30} -10 ${i%2?40:-40} -30`,'none',ST(4,c))+E(100+(i%2?40:-40),140-i*14,7,5,shade(c,.3));s+=C(100,84,14,'#d04a6a')+C(100,84,6,'#111');break;
  case 'king':s+=human('#3a2a5a')+P('M84 40l6-16 10 12 10-12 6 16z',c,ST(3))+E(100,56,13,14,'#d9c7a8')+C(95,55,2,'#111')+C(105,55,2,'#111')+P('M80 80h40l6 30H74z','#8a1a2a');break;
  case 'tree':s+=R(94,150,12,24,'#5a3a1a')+P('M100 30l40 60h-20l30 60H50l30-60H60z',c,ST(3,'#1a3a1a'))+C(88,90,5,'#fff')+C(112,90,5,'#fff')+C(88,90,2,'#d00')+C(112,90,2,'#d00')+P('M80 118l6 8 6-8 6 8 6-8 6 8 6-8','none',ST(2.5,'#fff'))+C(100,30,6,'#ffd34a');break;
  case 'snail':s+=P('M40 160q10-14 40-14h60q20 0 24 14z','#a8a070')+C(110,120,34,c,ST(3,'#8a7a1a'))+P('M110 120m-22 0a22 22 0 1 1 22 22a14 14 0 1 1-14-14','none',ST(3,'#8a7a1a'))+P('M56 146l-8-24M64 146l2-26','none',ST(3,'#a8a070'))+C(48,120,3,'#111')+C(66,118,3,'#111');break;
  case 'scarecrow':s+=P('M100 70v104','none',ST(6,'#6a4a2a'))+P('M56 90h88','none',ST(6,'#6a4a2a'))+P('M80 84h40l6 44H74z','#7a5a8a')+C(100,62,16,c)+P('M80 50h40l-6-14H86z','#3a2a1a')+P('M92 60l4 4M104 60l4 4M92 70q8 6 16 0','none',ST(2));break;
  case 'boar':s+=E(100,128,46,28,c,ST(3,'#5a7a8a'))+E(146,118,18,16,c,ST(3,'#5a7a8a'))+P('M154 126l12 6M150 128l10 10','none',ST(3,'#fff'))+C(150,112,2.5,'#111')+P('M70 150v20M90 152v20M112 152v20M130 150v20','none',ST(6,shade(c,-.2)));break;
  default:s+=human(c);
 }
 return s;
}

// ---------- Rustbound ----------
function planet(a,id){
 const {c,c2,t}=a;let s='',defs=`<radialGradient id="${id}p" cx=".35" cy=".35" r=".8"><stop offset="0" stop-color="${shade(c,.35)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${c2}"/></radialGradient><clipPath id="${id}c"><circle cx="100" cy="100" r="58"/></clipPath>`;
 if(t==='star')return defs+glow(id+'g',100,100,110,c,.7)+C(100,100,52,`url(#${id}p)`)+[0,1,2,3,4,5,6,7].map(i=>P(`M100 100l${Math.cos(i*.785)*90} ${Math.sin(i*.785)*90}`,'none',`stroke="${c}" stroke-width="3" opacity=".4"`)).join('');
 if(t==='pulsar')return glow(id+'g',100,100,70,c2,.7)+P('M100 100L60 -40h80zM100 100L60 240h80z',c2,'opacity=".35"')+C(100,100,14,'#fff')+E(100,100,40,10,'none',`stroke="${c2}" stroke-width="3" opacity=".7"`);
 if(t==='worm'){for(let i=6;i>0;i--)s+=E(100,100,i*14,i*9,i%2?c:'#2a1d4a',`opacity="${.25+i*.08}"`);return s+C(100,100,12,'#000');}
 if(t==='anti')return defs+glow(id+'g',100,100,100,c,.6)+C(100,100,50,'#05030a')+C(100,100,50,'none',`stroke="${c}" stroke-width="5"`)+C(100,100,62,'none',`stroke="${c}" stroke-width="1.5" stroke-dasharray="3 6"`);
 s+=defs+glow(id+'a',100,100,80,c,.35)+C(100,100,58,`url(#${id}p)`);
 const r=rng(id);
 if(t==='giant'){let b='';for(let i=0;i<7;i++)b+=R(30,44+i*17,140,8+r()*6,i%2?shade(c,.18):shade(c,-.15),'opacity=".7"');s+=`<g clip-path="url(#${id}c)">${b}</g>`+E(100,100,86,16,'none',`stroke="${shade(c,.3)}" stroke-width="3" opacity=".55"`);}
 else{let k='';for(let i=0;i<7;i++){const x=60+r()*80,y=60+r()*80,rr=4+r()*10;k+=C(x,y,rr,shade(c,-.25),'opacity=".55"')+C(x-1,y-1,rr*.7,shade(c,-.1),'opacity=".5"');}s+=`<g clip-path="url(#${id}c)">${k}</g>`;}
 return s+C(100,100,58,'none',`stroke="#000" stroke-opacity=".25" stroke-width="2"`);
}
function rbo(a,id){
 const c=a.c,d=shade(c,-.35);let s='';
 switch(a.s){
  case 'ship':s+=P('M100 36l18 28H82z','#e8e0d0',ST(3))+R(82,64,36,30,c,ST(3))+R(62,72,20,44,shade(c,.15),ST(3)+' rx="5"')+R(118,72,20,44,shade(c,.15),ST(3)+' rx="5"')+R(86,94,28,28,d,ST(3))+P('M88 122h24l-4 12H92z','#5a6070',ST(3))+P('M92 134l8 28 8-28z','#7ad0ff',ST(2))+C(100,76,6,'#7ad0ff',ST(2));break;
  case 'lander':s+=P('M76 120l-18 40M124 120l18 40','none',ST(4,'#8a8f98'))+R(70,80,60,44,c,ST(3)+' rx="6"')+P('M80 80l20-30 20 30z','#d0d4dc',ST(3))+C(100,98,8,'#3a3f4a')+R(54,156,16,4,'#8a8f98')+R(130,156,16,4,'#8a8f98');break;
  case 'rover':s+=R(60,110,80,26,c,ST(3)+' rx="5"')+[66,100,134].map(x=>C(x,144,11,'#2a2a30',ST(2))+C(x,144,4,'#8a8f98')).join('')+P('M80 110V80','none',ST(3))+R(70,70,22,12,'#3a3f4a',ST(2)+' rx="3"')+C(86,76,3,'#7ad0ff')+R(104,100,30,10,'#4a7ad0','rx="2"');break;
  case 'station':s+=R(20,86,56,28,'#4a7ad0',ST(2))+R(124,86,56,28,'#4a7ad0',ST(2))+P('M30 86v28M42 86v28M54 86v28M66 86v28M134 86v28M146 86v28M158 86v28M170 86v28','none','stroke="#2a4a8a" stroke-width="2"')+R(76,96,48,8,'#8a8f98')+C(100,100,26,c,ST(3))+C(100,100,10,'#7ad0ff',ST(2));break;
  case 'wreck':s+=`<g transform="rotate(28 100 120)">${R(70,90,60,40,c,ST(3)+' rx="6"')+P('M80 90l20-26 20 26z','#8a8f98',ST(3))}</g>`+P('M60 170l20-12M130 168l16 4','none',ST(4,'#8a8f98'))+[0,1,2].map(i=>C(110+i*8,70-i*16,8+i*3,'#8a8f98',`opacity="${.5-i*.12}"`)).join('');break;
  case 'drill':s+=P('M80 60h40l-6 100H86z',c,ST(3))+P('M92 160l8 20 8-20z','#c0c6cc',ST(2))+R(74,48,52,14,d,ST(3))+P('M86 80h28M86 100h28M86 120h28','none',ST(2,d));break;
  case 'mill':s+=R(54,96,92,70,c,ST(3))+R(116,50,16,50,d,ST(3))+P('M54 96l22-16v16l22-16v16l22-16v16','none',ST(3))+R(70,126,22,40,'#3a3f4a')+C(124,40,10,'#bbb','opacity=".6"')+C(134,26,13,'#bbb','opacity=".4"');break;
  case 'solar':for(let i=0;i<3;i++)s+=`<g transform="translate(${40+i*42} ${70+i*14}) skewX(-14)">${R(0,0,40,50,c,ST(2))}${P('M13 0v50M27 0v50M0 17h40M0 33h40','none','stroke="#8ac0ff" stroke-width="1.5"')}</g>`;s+=P('M70 150v20M110 150v20M150 150v20','none',ST(4,'#8a8f98'));break;
  case 'well':s+=P('M70 170l30-120 30 120M80 130h40M86 100h28','none',ST(5,c))+R(92,150,16,20,d)+C(100,48,6,'#ffb347');break;
  case 'dome':s+=R(60,120,80,46,'#8a8f98',ST(3))+P('M60 120a40 40 0 0 1 80 0z',c,ST(3))+P('M100 80l30-26','none',ST(8,'#3a3f4a'))+P('M100 80v40','none',ST(3,'#3a3f4a'));break;
  case 'anti':s+=glow(id+'a',100,100,70,c,.8)+C(100,100,22,'#f0e6ff')+E(100,100,48,16,'none',ST(4,c))+E(100,100,16,48,'none',ST(4,c))+R(70,150,60,14,'#3a3f4a',ST(3));break;
  case 'dock':s+=P('M40 170V50h120v120','none',ST(6,c))+P('M40 80h120M40 120h120','none',ST(3,d))+R(84,90,32,60,'#e8e0d0',ST(3))+P('M92 90l8-14 8 14z','#e8e0d0',ST(2));break;
  case 'crate':for(const [x,y]of [[60,120],[100,120],[80,84]])s+=R(x,y,40,36,c,ST(3))+P(`M${x} ${y}l40 36M${x+40} ${y}l-40 36`,'none',ST(2,d));break;
  case 'tunnel':s+=R(30,84,140,32,c,ST(3)+' rx="16"');for(let i=0;i<5;i++)s+=R(42+i*26,84,6,32,d);break;
  default:s+=R(62,62,76,76,c,ST(4)+' rx="10"')+C(100,100,16,'#fff','opacity=".5"')+C(100,100,8,shade(c,-.4));
 }
 return s;
}

// ---------- Arcade ----------
function car(a,id,x=100,y=104,rot=-18,sc=1){
 const c=a.c,d=shade(c,-.35);
 return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${sc})">${R(-34,-24,14,12,'#111','rx="3"')}${R(20,-24,14,12,'#111','rx="3"')}${R(-34,12,14,12,'#111','rx="3"')}${R(20,12,14,12,'#111','rx="3"')}${R(-30,-40,60,80,c,ST(4)+' rx="14"')}${R(-22,-28,44,22,'#cdeeff',ST(3)+' rx="6"')}${R(-22,12,44,18,d,'rx="5"')}${C(-18,-38,4,'#fff6a0')}${C(18,-38,4,'#fff6a0')}</g>`;
}
function arena(a,id){
 const r=rng(id);let s='';
 for(let x=0;x<8;x++)for(let y=0;y<6;y++)if(r()>.22)s+=R(24+x*19,46+y*19,17,17,r()<.12?shade(a.c,-.2):'#3a4a6a','rx="2"');
 return `<g transform="rotate(-8 100 100)">${s}</g>`+car(a,id,70,90,30,.45)+car({c:'#ef8f64'},id,140,130,-120,.45);
}
function blob(a){
 const {c,d,l,f}=a;let s=P('M52 150q-8-70 48-74q56 4 48 74q-48 14-96 0z',c,ST(4,d))+P('M60 146q40 10 80 0q2 6 0 10q-40 10-80 0z',d,'opacity=".5"')+E(80,96,12,7,l,'opacity=".8"');
 const ey=118;
 s+={angry:eyes(84,116,ey,7)+P('M72 104l18 8M128 104l-18 8','none',ST(5))+P('M88 140q12-8 24 0','none',ST(4)),droopy:P('M76 116h16M108 116h16','none',ST(4))+E(84,121,7,4,INK)+E(116,121,7,4,INK)+P('M90 140q10 4 20 0','none',ST(4)),grin:eyes(84,116,ey,7)+P('M80 132q20 20 40 0z','#fff',ST(4)),sleepy:P('M76 120q8 6 16 0M108 120q8 6 16 0','none',ST(4))+P('M94 140h12','none',ST(4))+`<text x="138" y="88" font-size="18" font-weight="800" fill="${d}" font-family="sans-serif">z</text>`,cyclops:C(100,116,16,'#fff',ST(4))+C(102,118,8,INK)+C(99,114,3,'#fff')+P('M88 142q12 6 24 0','none',ST(4)),cute:eyes(84,118,ey,8)+C(72,132,6,'#ff8ab8','opacity=".7"')+C(128,132,6,'#ff8ab8','opacity=".7"')+P('M94 136q6 6 12 0','none',ST(3.5))}[f]||eyes(84,116,ey,7);
 return s;
}
function sea(a,id){
 const c=a.c;let s='';
 switch(a.s){
  case 'diver':s+=P('M100 70L200 20v120z','#fff6c0','opacity=".18"')+R(80,92,40,50,'#3a5a6a',ST(3)+' rx="10"')+C(100,76,22,'#c0a050',ST(3))+C(100,76,13,'#2a4a5a',ST(2))+C(96,72,4,'#bff','opacity=".7"')+R(74,96,10,36,'#8a9aa0',ST(2)+' rx="4"')+C(122,70,6,c)+P('M88 142l-8 28M112 142l8 28','none',ST(9,'#3a5a6a'));break;
  case 'sub':s+=E(100,110,62,30,c,ST(4))+R(84,70,32,26,c,ST(4)+' rx="6"')+[76,100,124].map(x=>C(x,110,9,'#bff',ST(3))).join('')+P('M38 110l-16-14v28z',shade(c,-.3),ST(3))+P('M100 70V54h14','none',ST(3));break;
  case 'hunter':s+=P('M150 110q-30-50-90-30q-20 30 0 60q60 20 90-30z','#2a2030',ST(3,'#000'))+P('M60 100l-10 8 10 8','none',ST(3,'#ddd'))+P('M64 96l6 8 6-8 6 8M64 120l6-8 6 8 6-8','none',ST(2.5,'#eee'))+P('M90 80q-10-30 20-40','none',ST(3,'#4a3a4a'))+glow(id+'l',110,40,26,c,.9)+C(110,40,6,c)+C(96,92,4,'#ffea4a');break;
  case 'eel':s+=P('M20 140q30-40 60-10t60-20 50-30','none',`stroke="${c}" stroke-width="16" stroke-linecap="round"`)+C(186,80,10,c)+C(188,76,2.5,'#111')+P('M30 136q30-34 60-6','none',`stroke="${shade(c,-.3)}" stroke-width="3"`);break;
  case 'jelly':s+=glow(id+'j',100,90,70,c,.55)+P('M60 100q40-70 80 0q-40 10-80 0z',c,'opacity=".85"')+[68,82,96,110,124].map((x,i)=>P(`M${x+6} 102q${i%2?8:-8} 30 0 ${50+i*4}`,'none',`stroke="${c}" stroke-width="3" opacity=".7"`)).join('');break;
  case 'mine':s+=P('M100 140v40','none',ST(3,'#5a6070'))+[0,1,2,3,4,5,6,7].map(i=>P(`M100 100l${Math.cos(i*.785)*44} ${Math.sin(i*.785)*44}`,'none',ST(6,'#5a6070'))).join('')+C(100,100,32,c,ST(4))+C(90,90,8,'#fff','opacity=".4"')+C(100,100,5,'#ff3b3b');break;
  case 'vent':s+=P('M70 180l12-70h36l12 70z','#3a2a2a',ST(3,'#1a1010'))+glow(id+'v',100,100,40,c,.8)+[0,1,2,3,4].map(i=>C(96+i%2*8,90-i*16,4+i*2,'none',`stroke="#bff" stroke-opacity="${.6-i*.1}" stroke-width="2"`)).join('');break;
  case 'current':for(let i=0;i<5;i++)s+=P(`M10 ${50+i*24}q45 -24 90 0t90 0`,'none',`stroke="${c}" stroke-width="${6-i*.6}" stroke-linecap="round" opacity="${.9-i*.12}"`);break;
  case 'relic':s+=glow(id+'r',100,110,60,c,.8)+P('M100 60l26 40-26 50-26-50z',c,ST(3,'#5a3a10'))+P('M100 60v90M74 100h52','none',ST(2,'#fff6d0'));break;
  case 'cargo':s+=`<g transform="rotate(-10 100 130)">${R(60,100,80,60,c,ST(3))+P('M60 120h80M60 140h80','none',ST(2,shade(c,-.3)))}</g>`;break;
  case 'wreck':s+=P('M20 170l30-60h120l10 60z','#4a5058',ST(3,'#1a2028'))+R(80,80,30,30,'#4a5058',ST(3,'#1a2028'))+P('M150 110l10-60','none',ST(4,'#3a4048'))+[60,90,120].map(x=>C(x,140,6,'#0a1a20')).join('');break;
  case 'sonar':for(let i=1;i<6;i++)s+=C(100,100,i*16,'none',`stroke="${c}" stroke-width="3" opacity="${1-i*.16}"`);s+=C(100,100,6,c);break;
  case 'biome':{const r=rng(id);s+=glow(id+'b',100,90,100,c,.5);for(let i=0;i<6;i++){const x=10+i*36+r()*10;s+=P(`M${x} 190q${r()*10-5} -60 ${r()*20-10} -${80+r()*60}`,'none',`stroke="${shade(c,-.3)}" stroke-width="${4+r()*4}" stroke-linecap="round" opacity=".8"`);}s+=P('M-20 200l40-50 30 30 40-60 40 50 30-20 60 50z',shade(c,-.55));break;}
 }
 return s;
}

// ---------- Ducks vs. Dogs ----------
const DUCK_KIT={frost:'ice',frostbill:'ice',lantern:'lantern',storm:'cloud',zappy:'zap',drum:'drum',shield:'shield',hammer:'hammer',magnet:'magnet',piggy:'coin',boomer:'boomerang',coach:'whistle',bread:'loaf',sour:'loaf',cocoa:'mug',puddle:'water',double:'water',boom:'fuse',bubble:'bubble',raft:'lily',reed:'reed',tall:'reed',patch:'cross',longbill:'beam',syrup:'drip',sizzle:'flame',decoy:'wood',squeak:'squeak',spade:'spade',copycat:'mask',snap:'trap',thistle:'reed',gusty:'wind',lob:'loaf',twisty:'water',shiny:'sparkle',magnetmallard:'magnet'};
function duck(a,id){
 const c=a.c,d=shade(c,-.3),kit=DUCK_KIT[a.a]||['','bow','cap','glasses',''][hash(a.a)%5];let s='',top='';
 s+=E(100,176,52,8,'#000','opacity=".15"')+E(96,138,46,34,c,ST(4,d))+P('M60 130q-16-6-14-26q16 8 26 20z',c,ST(4,d))+C(122,92,26,c,ST(4,d))+P('M144 94q22 2 22 10q-6 8-24 4z','#ff9a3a',ST(3,'#c06010'))+C(128,86,5.5,INK)+C(126,84,2,'#fff')+P('M84 140q14 12 30 0','none',ST(3,d))+P('M86 172v6h-10M110 172v6h10','none',ST(4,'#ff9a3a'));
 switch(kit){
  case 'ice':top+=P('M40 60l8 8M44 56v16M36 64h16','none',ST(3,'#bfe8ff'))+P('M160 140l8 8M164 136v16M156 144h16','none',ST(3,'#bfe8ff'));break;
  case 'lantern':top+=glow(id+'L',56,96,36,'#ffd34a',.7)+R(46,86,20,24,'#ffd34a',ST(3)+' rx="4"')+P('M56 86v-10','none',ST(3));break;
  case 'cloud':top+=E(120,40,30,14,'#8a97b0',ST(3))+E(104,36,16,12,'#8a97b0')+P('M108 56l-4 10M122 56l-4 10M136 56l-4 10','none',ST(3,'#4aa3d8'));break;
  case 'zap':top+=P('M50 60l14-24-4 18 12-2-16 26 4-16z','#ffe14a',ST(2.5));break;
  case 'drum':top+=E(56,150,22,8,'#ff8a3d',ST(3))+R(34,150,44,18,'#ff8a3d',ST(3))+P('M44 116l14 30M70 112l-8 34','none',ST(3,'#a06030'));break;
  case 'shield':top+=P('M40 110q16-6 26 0q0 30-13 40q-13-10-13-40z','#7ad3ff',ST(3));break;
  case 'hammer':top+=P('M40 160l30-50','none',ST(5,'#8a5a2a'))+R(56,92,30,18,'#ffcf5a',ST(3)+' rx="3"');break;
  case 'magnet':top+=P('M40 90v24a14 14 0 0 0 28 0V90','none',ST(8,'#d23a3a'))+R(36,86,10,8,'#ddd')+R(62,86,10,8,'#ddd');break;
  case 'coin':top+=C(56,96,14,'#ffd34a',ST(3))+P('M56 90v12','none',ST(3,'#c08a10'));break;
  case 'boomerang':top+=P('M40 80l24 16-20 14','none',ST(7,'#2d2d3a'));break;
  case 'whistle':top+=P('M100 72q22-22 44 0z','#d23a3a',ST(3))+R(96,70,52,6,'#d23a3a',ST(2))+P('M112 116l-12 20','none',ST(2,'#888'))+C(98,138,5,'#c0c6cc',ST(2));break;
  case 'loaf':top+=P('M34 120q0-20 22-20t22 20v10H34z','#e3a35a',ST(3,'#8a5a2a'))+P('M44 108q4 4 0 10M56 106q4 4 0 10M68 108q4 4 0 10','none',ST(2,'#8a5a2a'));break;
  case 'mug':top+=R(40,110,24,26,'#6b4a3a',ST(3)+' rx="3"')+P('M64 116q10 6 0 14','none',ST(3))+P('M46 104q2-8 0-12M56 104q2-8 0-12','none',ST(2,'#ddd'));break;
  case 'water':top+=C(40,110,8,'#7ad3ff',ST(2))+C(28,100,5,'#7ad3ff',ST(2));break;
  case 'fuse':top+=P('M122 66q6-16 20-14','none',ST(3,'#5a3a1a'))+C(146,50,6,'#ff7a2a')+glow(id+'F',146,50,18,'#ffd34a',.8);break;
  case 'bubble':top+=C(46,100,20,'#ff9fd8','opacity=".35"')+C(46,100,20,'none',ST(2,'#ff9fd8'))+C(40,94,4,'#fff');break;
  case 'lily':top+=E(100,172,60,10,'#9be07a',ST(3,'#4a8a3a'));break;
  case 'reed':top+=P('M30 176V90M40 176V100M24 176V110','none',ST(4,'#5a9a3a'))+E(30,90,4,10,'#8a5a2a');break;
  case 'cross':top+=R(40,96,24,8,'#ff5a7a')+R(48,88,8,24,'#ff5a7a');break;
  case 'beam':top+=P('M166 100h40','none',`stroke="#e8dcc0" stroke-width="8" opacity=".8"`);break;
  case 'drip':top+=P('M44 96q-8 14 0 20q8-6 0-20z','#c08a50',ST(2));break;
  case 'flame':top+=P('M168 100q20-14 30 0q-14 10-30 0z','#ff7a2a')+P('M172 100q10-6 18 0q-8 5-18 0z','#ffd34a');break;
  case 'wood':top+=P('M70 150h56','none',ST(3,'#8a5a2a'));break;
  case 'squeak':top+=`<text x="34" y="80" font-size="16" font-weight="900" fill="#ff5a7a" font-family="sans-serif">SQUEAK</text>`;break;
  case 'spade':top+=P('M40 170l24-50','none',ST(4,'#8a5a2a'))+P('M58 116q10-14 18 4l-10 10z','#a0a8b0',ST(2));break;
  case 'mask':top+=R(112,80,32,10,'#2a2a33','rx="5"');break;
  case 'trap':top+=P('M40 166l20-20 20 20M44 166h32','none',ST(3,'#5a6a3a'));break;
  case 'wind':top+=P('M30 90q20-10 30 0t20 0M26 110q24-10 36 0','none',ST(3,'#cfe4ff'));break;
  case 'sparkle':top+=P('M50 70l4 10 10 4-10 4-4 10-4-10-10-4 10-4z','#fff',ST(1.5,'#ffd34a'));break;
  case 'bow':top+=P('M118 66l-12-8v16zM118 66l12-8v16z','#ff5a9a',ST(2));break;
  case 'cap':top+=P('M100 74q22-24 44 0z','#4a8ad8',ST(3))+R(132,70,24,6,'#4a8ad8',ST(2)+' rx="3"');break;
  case 'glasses':top+=C(126,86,8,'none',ST(2.5))+P('M118 86h-6','none',ST(2.5));break;
 }
 return s+top;
}
const DOG_KIT={helmet:'helmet',knight:'knight',door:'door',sneaky:'leaf',nurse:'nurse',snorkel:'snorkel',skater:'board',tennis:'ball',samoyed:'snow',husky:'sled',catapult:'bone',bulldozer:'big',chihuahua:'small',phantom:'ghost',mummy:'wrap',werewoof:'moon',balloon:'balloon',pogo:'pogo',banner:'flag',runner:'speed',digger:'dirt',barkley:'barrel',countess:'fog',salty:'pirate',frostfang:'snow',mech:'mech',barkula:'cape'};
function dog(a,id){
 const c=a.c,d=shade(c,-.3),kit=DOG_KIT[a.a]||['','collar','spot',''][hash(a.a)%4],boss=a.boss;let s='',top='',under='';
 if(kit==='ghost')s+='<g opacity=".6">';
 if(kit==='mech'){under+=R(56,110,88,56,'#7d8796',ST(4)+' rx="8"')+P('M64 166l-8 12M136 166l8 12','none',ST(8,'#5a6070'))+C(76,138,8,'#ff3b4e');}
 s+=E(100,176,52,8,'#000','opacity=".15"')+E(100,140,40,30,c,ST(4,d))+P('M70 160v16M90 164v14M110 164v14M130 160v16','none',ST(9,d))+P('M136 130q20-10 22-30','none',ST(6,c));
 s+=C(100,92,32,c,ST(4,d))+E(100,108,16,12,shade(c,.25),ST(3,d))+E(100,100,7,5,INK)+P('M100 110v6M92 116q8 6 16 0','none',ST(3))+eyes(88,112,86,5.5)+P('M70 78q-14 10-8 36q10-6 14-24z',d,ST(3,d))+P('M130 78q14 10 8 36q-10-6-14-24z',d,ST(3,d));
 if(a.a.length%2)s+=P('M100 118q0 12 8 12q6-2 2-12z','#ff7aa0',ST(2));
 switch(kit){
  case 'helmet':top+=P('M68 80q32-40 64 0z','#e04a3a',ST(3))+R(86,52,28,4,'#fff','opacity=".6"');break;
  case 'knight':top+=P('M66 84q34-46 68 0v10H66z','#9aa3ad',ST(3))+R(84,84,32,6,'#3a3f4a')+P('M100 40l6-12','none',ST(4,'#d23a3a'));break;
  case 'door':top+=R(132,90,44,80,'#5b4636','opacity=".9"')+P('M138 96h32v68h-32z','none','stroke="#ccc" stroke-width="1" stroke-dasharray="3 3"');break;
  case 'leaf':top+=P('M70 70q10-20 30-10q-10 16-30 10zM104 62q16-14 30 0q-16 10-30 0z','#6b7d4a',ST(2));break;
  case 'nurse':top+=R(84,56,32,14,'#fff',ST(2))+R(97,58,6,10,'#d23a3a')+R(95,60,10,6,'#d23a3a');break;
  case 'snorkel':top+=R(80,78,40,16,'#7ad0ff',ST(3)+' rx="7"')+P('M124 80v-30','none',ST(5,'#ffd34a'));break;
  case 'board':top+=R(60,172,80,6,'#3a3f4a','rx="3"')+C(70,180,4,'#ddd')+C(130,180,4,'#ddd');break;
  case 'ball':top+=C(152,70,11,'#d8f04a',ST(2))+P('M144 64q8 6 16 0','none',ST(1.5,'#fff'));break;
  case 'snow':top+=C(152,66,12,'#fff',ST(2,'#aac'))+P('M40 40l4 4M150 30l4 4M60 20l4 4','none',ST(2,'#fff'));break;
  case 'sled':top+=P('M50 176h100q10 0 10-10','none',ST(4,'#8a5a2a'));break;
  case 'bone':top+=P('M146 56l20 20','none',ST(6,'#f0e8d8'))+C(144,54,5,'#f0e8d8')+C(168,78,5,'#f0e8d8');break;
  case 'ghost':top+='';break;
  case 'wrap':top+=P('M70 80l60 10M68 96l64 -6M72 110l56 6','none',ST(4,'#e8dcc0'));break;
  case 'moon':top+=C(40,40,16,'#f0ecd0')+P('M100 56l-6-14 6 4 6-4-6 14','none',ST(2,d));break;
  case 'balloon':top+=E(150,40,18,22,'#e04a6a',ST(3))+P('M150 62q-10 20-24 30','none',ST(2,'#ddd'));break;
  case 'pogo':top+=P('M100 176v20','none',ST(4,'#8a8f98'));break;
  case 'flag':top+=P('M146 130V50','none',ST(4,'#8a5a2a'))+P('M146 50h34l-8 12 8 12h-34z','#e3b072',ST(2));break;
  case 'speed':top+=P('M20 120h30M14 140h30M24 160h26','none',ST(3,'#fff'));break;
  case 'dirt':top+=E(100,178,60,10,'#8a5a2e');break;
  case 'barrel':top+=R(84,120,32,26,'#8a5a2a',ST(3)+' rx="4"')+P('M84 128h32M84 138h32','none',ST(2,'#5a3a1a'));break;
  case 'fog':top+=E(50,160,50,14,'#c8cce0','opacity=".5"')+E(150,166,50,14,'#c8cce0','opacity=".5"');break;
  case 'pirate':top+=P('M62 74q38-40 76 0z','#1a1a22',ST(3))+C(100,62,6,'#fff')+R(80,82,16,10,'#111','rx="3"');break;
  case 'cape':top+=P('M60 110l-20 60 60-20 60 20-20-60z','#6a0a1a',ST(3))+P('M92 112l4 8 4-8','#fff');break;
  case 'collar':top+=R(78,116,44,6,'#d23a3a','rx="3"')+C(100,124,4,'#ffd34a');break;
  case 'spot':top+=E(118,134,10,8,d,'opacity=".6"');break;
 }
 if(kit==='ghost')s+='</g>';
 if(boss)top+=P('M76 64l8-26 16 16 16-16 8 26z','#ffd34a',ST(3))+C(100,48,4,'#ff3b4e');
 return under+(kit==='big'?`<g transform="translate(100 120) scale(1.12) translate(-100 -120)">${s}</g>`:kit==='small'?`<g transform="translate(100 150) scale(.78) translate(-100 -150)">${s}</g>`:s)+top;
}

// ---------- The Undercroft ----------
function ucr(a,id){
 const c=a.c,d=shade(c,-.45);let s=glow(id+'u',100,100,70,c,.45);
 const eye=(x,y,r=8)=>C(x,y,r,'#fff')+C(x,y,r*.5,INK);
 switch(a.s){
  case 'spider':for(let i=0;i<4;i++)s+=P(`M100 110l${-30-i*6} ${-24+i*16}l-10 ${16+i*4}M100 110l${30+i*6} ${-24+i*16}l10 ${16+i*4}`,'none',ST(4,d));s+=E(100,110,28,22,c,ST(3,d))+eye(92,106,6)+eye(108,106,6);break;
  case 'wings':s+=P('M100 100Q40 40 26 100Q50 130 100 110Q150 130 174 100Q160 40 100 100z',c,ST(3,d))+E(100,106,10,26,d)+eye(100,94,6);break;
  case 'legs':s+=P('M70 170l20-50M130 170l-20-50','none',ST(7,d))+P('M66 170h12M122 170h12','none',ST(6,d))+C(100,100,28,c,ST(3,d))+eye(100,98,10);break;
  case 'diamond':s+=P('M100 50l40 50-40 50-40-50z',c,ST(3,d))+eye(100,100,10)+P('M100 30v8M100 162v8M40 100h-8M168 100h-8','none',ST(3,c));break;
  case 'triangle':s+=P('M100 50l46 90H54z',c,ST(3,d))+eye(100,108,9)+P('M100 50V20','none',ST(4,c));break;
  case 'cross':s+=P('M86 50h28v36h36v28h-36v46H86v-46H50V86h36z',c,ST(3,d))+eye(100,100,9);break;
  case 'shield':s+=P('M60 60h80v50q0 40-40 56q-40-16-40-56z',c,ST(4,d))+C(100,104,14,'#ffe9a0')+glow(id+'s',100,104,26,'#ffe9a0',.8);break;
  case 'hex':s+=P('M100 52l40 24v48l-40 24-40-24V76z',c,ST(3,d))+eye(100,100,9)+C(46,160,6,'none',ST(2,c))+C(154,160,6,'none',ST(2,c));break;
  case 'bell':s+=P('M66 140q0-70 34-80q34 10 34 80z',c,ST(3,d))+R(60,138,80,10,d,'rx="4"')+C(100,156,8,c,ST(2,d))+eye(100,100,8);for(let i=0;i<8;i++)s+=C(100+Math.cos(i*.785)*70,100+Math.sin(i*.785)*70,4,c,'opacity=".7"');break;
  default:s+=C(100,100,30,c,ST(3,d))+eye(100,100,10);
 }
 if(a.boss)s+=P('M74 52l8-22 18 14 18-14 8 22z','#ffd34a',ST(3));
 return s;
}
function medallion(a,id,ring='#3a3346'){
 return glow(id+'m',100,100,80,a.c,.5)+C(100,100,52,ring,ST(5,shade(a.c,-.3)))+C(100,100,44,'none',`stroke="${a.c}" stroke-width="2" opacity=".6"`)+(a.relic?P('M100 38l8 10h-16z',a.c):'')+`<text x="100" y="${a.relic?118:120}" text-anchor="middle" font-size="58" font-weight="700" fill="${a.c}" font-family="'Segoe UI Symbol','Apple Symbols','Noto Sans Symbols 2','DejaVu Sans',sans-serif">${esc(a.g)}</text>`;
}

// ---------- Squircle Siege ----------
function squircle(c,a,id){return P('M60 80q0-40 40-40t40 40v40q0 40-40 40t-40-40z',c,ST(4,a));}
function sqc(a,id){
 const {c,a:acc,s:sh}=a;let s=E(100,176,46,8,'#000','opacity=".15"'),top='';
 switch(sh){
  case 'ears':top+=P('M66 60l-4-26 22 14zM134 60l4-26-22 14z',c,ST(4,acc));break;
  case 'antenna':top+=P('M100 40V18','none',ST(3,acc))+C(100,16,6,'#ffd34a',ST(2,acc));break;
  case 'leaves':top+=P('M96 42q-20-20-30 0q16 10 30 0zM104 42q20-20 30 0q-16 10-30 0z','#6fbf4a',ST(3,acc));break;
  case 'fuse':top+=P('M100 40q6-16 18-16','none',ST(3,'#5a3a1a'))+C(120,22,6,'#ff7a2a')+glow(id+'f',120,22,16,'#ffd34a',.8);break;
  case 'visor':top+=R(68,76,64,16,acc,'rx="8"')+C(116,84,5,'#ff4a5a');break;
  case 'fins':top+=P('M60 90l-20-10 4 24zM140 90l20-10-4 24z',c,ST(3,acc));break;
  case 'horns':top+=P('M70 52l-10-24 22 14zM130 52l10-24-22 14z','#ffe680',ST(3,acc))+P('M100 30l-6 12h12z','#ffe680');break;
  case 'sun':for(let i=0;i<10;i++)top+=P(`M100 100l${Math.cos(i*.628)*76} ${Math.sin(i*.628)*76}`,'none',`stroke="${c}" stroke-width="4" opacity=".5"`);break;
  case 'cap':top+=P('M58 66q42-50 84 0z','#e88ae0',ST(4,acc))+C(84,52,5,'#fff')+C(112,46,4,'#fff');break;
  case 'rocks':top+=P('M56 166l10-14 12 14zM124 166l10-16 14 16z','#9a8a70',ST(2,acc));break;
  case 'stars':for(const [x,y]of [[46,50],[154,60],[150,140]])top+=P(`M${x} ${y-8}l2 6 6 2-6 2-2 6-2-6-6-2 6-2z`,'#fff',ST(1.5,acc));break;
  case 'wings':top+=P('M62 96q-30-30-34 6q14 16 34 4zM138 96q30-30 34 6q-14 16-34 4z','#c8d4ff',ST(3,acc));break;
  case 'hive':top+=P('M140 120q20-4 20 20q-10 14-20 8','none',ST(3,acc));for(const [x,y]of [[154,60],[166,80],[40,70]])top+=E(x,y,5,3.5,'#ffd34a',ST(1.5));break;
  case 'cat':top+=P('M66 56l-2-24 20 14zM134 56l2-24-20 14z',c,ST(4,acc))+P('M80 112l-20-4M80 118l-20 2M120 112l20-4M120 118l20 2','none',ST(2,acc));break;
  case 'wizard':top+=P('M70 52l30-44 30 44z','#684898',ST(3,acc))+C(100,18,4,'#ffd34a');break;
  case 'phones':top+=P('M62 80q0-44 38-44t38 44','none',ST(5,acc))+R(54,76,14,22,acc,'rx="5"')+R(132,76,14,22,acc,'rx="5"');break;
  case 'crown':top+=P('M74 48l6-22 20 16 20-16 6 22z','#ffd34a',ST(3,acc));break;
  case 'sprout':top+=P('M100 40V22','none',ST(3,'#4a8a3a'))+P('M100 26q-16-14-24 0q12 8 24 0zM100 26q16-14 24 0q-12 8-24 0z','#8ad06a',ST(2,'#4a8a3a'));break;
 }
 return s+(sh==='sun'?top:'')+squircle(c,acc,id)+(sh==='sun'?'':top)+eyes(88,112,96,6)+P('M92 116q8 6 16 0','none',ST(3.5));
}
function sqe(a,id){
 return E(100,176,46,8,'#000','opacity=".15"')+squircle(a.c,shade(a.c,-.4),id)+P('M78 82l16 8M122 82l-16 8','none',ST(4))+eyes(86,114,98,5.5)+P('M88 124q12-8 24 0','none',ST(3.5))+(a.boss?P('M70 46l8-26 22 16 22-16 8 26z','#ffd34a',ST(3))+C(100,40,4,'#d23a3a'):'');
}

// ---------- People (Rock Bottom researchers, Pocket Heist) ----------
function per(a,id){
 const L=a.look,sk=L.skin,hr=L.hair||'#222',t=L.top,t2=L.top2||shade(L.top,-.3),cap=L.capC||shade(t,-.2);let back='',s='',front='';
 // Hair that sits behind the head.
 if(L.hs==='long')back+=P('M72 92q-2-40 28-40t28 40v40q-10-4-10-26h-36q0 22-10 26z',hr,ST(3));
 if(L.hs==='hood')back+=P('M64 134q-6-82 36-84t36 84z',t,ST(4));
 if(L.acc==='gasmask')back+=P('M66 130q-4-84 34-86t34 86z',t,ST(4));
 if(L.acc==='diving')back+=C(100,92,40,'#3a4a50',ST(4,'#c8a040'));
 // Body and collar.
 s+=P('M44 214Q46 140 100 132Q154 140 156 214Z',t,ST(4));
 switch(L.col){
  case 'lab':case 'scrub':s+=P('M84 136l16 30 16-30',L.col==='lab'?'#b9d4e8':shade(t,-.1),ST(3))+P('M100 166v48','none',ST(2.5,t2))+(L.col==='lab'?R(116,170,18,4,t2,'rx="2"'):'');break;
  case 'suit':break;
  case 'suit2':s+=P('M84 136l16 34 16-34z','#f2efe6',ST(2.5))+P('M96 142l4 30 4-30z',L.acc==='cards'?'#c0283a':'#2b3a6a')+P('M84 136l-6 40 22-6M116 136l6 40-22-6','none',ST(3,shade(t,.25)));break;
  case 'vest':s+=P('M84 136l16 34 16-34z','#f2efe6',ST(2.5))+P('M78 140l22 40 22-40v74H78z',t2,ST(3));break;
  case 'jacket':case 'coat':s+=P('M100 140v74','none',ST(3,t2))+P('M84 136l16 14 16-14','none',ST(3,t2))+R(70,170,14,10,t2,'rx="2"')+R(116,170,14,10,t2,'rx="2"');break;
  case 'overall':s+=P('M76 160h48v54H76z',t2,ST(3))+P('M80 160l-6-22M120 160l6-22','none',ST(5,t2))+C(84,166,3,'#e0c060')+C(116,166,3,'#e0c060');break;
  case 'hoodie':s+=P('M84 138q16 20 32 0','none',ST(3,t2))+P('M94 150v18M106 150v18','none',ST(2,'#ddd'))+R(80,186,40,18,t2,'rx="6"');break;
  case 'tee':s+=P('M86 136q14 10 28 0','none',ST(3,t2))+C(100,176,12,'#c83a7a',ST(2.5))+P('M94 174h2M104 174h2M94 180q6 4 12 0','none',ST(2));break;
  case 'shirt':s+=P('M86 136l14 16 14-16','none',ST(3,t2))+P('M100 152v62','none',ST(2,t2))+R(110,158,20,14,t2,ST(2)+' rx="2"')+R(113,161,14,6,'#e8c020');break;
  case 'wetsuit':s+=P('M100 136v78','none',ST(3,'#2fb0c8'))+P('M60 170h80','none',ST(3,'#2fb0c8'));break;
 }
 // Neck and head.
 s+=R(91,108,18,28,shade(sk,-.12),'rx="5"')+E(100,90,25,28,sk,ST(4));
 const ghost=L.acc==='stilllife';
 if(L.acc!=='gasmask'&&L.acc!=='diving')s+=ghost?P('M88 92h7M105 92h7','none',ST(3))+P('M93 106h14','none',ST(2.5)):eyes(91,109,92,3.6)+P('M93 105q7 5 14 0','none',ST(3));
 // Hair on top.
 const shortHair=P('M75 88q-2-34 25-34t25 34q-8-16-25-15t-25 15z',hr,ST(3));
 switch(L.hs){
  case 'short':case 'part':s+=shortHair+(L.hs==='part'?P('M92 58q-6 10-14 24','none',ST(2,shade(hr,-.3))):'');break;
  case 'cap':s+=shortHair+P('M74 80q2-30 26-30t26 30z',cap,ST(3))+P('M100 78h40q4 7-4 9h-36z',cap,ST(3));break;
  case 'slick':s+=P('M75 86q0-32 25-32t25 32q-10-18-36-12z',hr,ST(3));break;
  case 'beanie':s+=P('M74 84q0-38 26-38t26 38z',cap,ST(3))+R(72,76,56,11,shade(cap,-.25),ST(3)+' rx="5"');break;
  case 'bun':s+=C(100,54,11,hr,ST(3))+shortHair;break;
  case 'curly':for(const [x,y]of [[78,72],[86,60],[100,56],[114,60],[122,72],[92,64],[108,64]])s+=C(x,y,9,hr,ST(2.5));break;
  case 'long':s+=P('M74 90q-2-38 26-38t26 38q-4-20-26-20t-26 20z',hr,ST(3));break;
  case 'messy':s+=P('M74 84l2-18 8 8 4-16 8 10 6-14 6 12 8-8 2 14 8-2-4 14q-12-14-48 0z',hr,ST(3));break;
  case 'pony':s+=shortHair+P('M122 76q20 6 12 40','none',ST(7,hr));break;
  case 'hood':s+=P('M72 96q2-46 28-46t28 46','none',ST(6,shade(t,-.25)));break;
 }
 // Accessories.
 switch(L.acc){
  case 'badge':front+=R(116,160,14,18,'#e8c020',ST(2)+' rx="2"')+R(119,164,8,3,'#5a4400');break;
  case 'gasmask':front+=E(100,92,20,22,'#2a2a2a','opacity=".25"')+C(90,88,8,'#9fd0e0',ST(3))+C(110,88,8,'#9fd0e0',ST(3))+E(100,108,13,10,'#3a3a3a',ST(3))+C(86,112,7,'#555',ST(2.5))+C(114,112,7,'#555',ST(2.5));break;
  case 'radio':front+=R(126,150,14,28,'#2e2e2e',ST(2.5)+' rx="2"')+P('M136 150v-16','none',ST(2.5))+C(133,166,3,'#6f6');break;
  case 'monocle':front+=C(109,92,7.5,'none',ST(2.5,'#d4af37'))+P('M116 96q4 12-2 26','none','stroke="#d4af37" stroke-width="1.5" fill="none"');break;
  case 'flashlight':front+=P('M150 172l70-46v74z','#fff6c0','opacity=".35"')+R(130,166,24,10,'#222',ST(2)+' rx="3"');break;
  case 'tools':front+=P('M54 196l26-26','none',ST(7,'#9aa4ac'))+C(82,168,7,'none',ST(4,'#9aa4ac'));break;
  case 'cross':front+=R(95,160,10,26,'#d63a3a',ST(1.5))+R(87,168,26,10,'#d63a3a',ST(1.5));break;
  case 'headset':front+=P('M73 90q0-40 27-40t27 40','none',ST(4))+R(68,84,10,18,INK,'rx="4"')+R(122,84,10,18,INK,'rx="4"')+P('M74 102q2 12 16 12','none',ST(2.5))+C(92,114,3,INK);break;
  case 'map':front+=P('M118 150l14-6 14 6 14-6v34l-14 6-14-6-14 6z','#ead9a8',ST(2.5))+P('M124 164l8 6 10-8 10 4','none','stroke="#c0392b" stroke-width="2" stroke-dasharray="3 3" fill="none"');break;
  case 'partyhat':front+=P('M86 64l14-40 14 40z','#f0c31c',ST(3))+C(100,24,5,'#c83a7a',ST(2))+P('M90 54l20-6M92 42l14-4','none',ST(2,'#c83a7a'));for(const [x,y,c]of [[60,60,'#ff5b9a'],[140,50,'#4ad0ff'],[150,96,'#8aff6a'],[50,110,'#ffd34a']])front+=R(x,y,6,6,c,`transform="rotate(30 ${x} ${y})"`);break;
  case 'cards':for(let i=0;i<3;i++)front+=R(128+i*8,150-i*3,18,26,'#fff',ST(2)+` rx="2" transform="rotate(${-14+i*14} ${136+i*8} 176)"`);front+=P('M138 158l3 4-3 4-3-4z','#c0283a');break;
  case 'camcorder':front+=R(116,80,36,22,'#2b2b30',ST(3)+' rx="4"')+R(150,84,10,14,'#1a1a1a',ST(2))+C(123,86,3,'#ff3030')+R(120,104,8,8,'#2b2b30');break;
  case 'briefcase':front+=R(122,170,42,30,'#6a4a2a',ST(3)+' rx="3"')+P('M134 170v-7h18v7','none',ST(3))+R(141,182,4,5,'#d4af37');break;
  case 'clipboard':front+=R(54,154,32,42,'#c8a66a',ST(2.5)+' rx="2"')+R(58,162,24,30,'#fff')+R(64,150,12,7,'#888',ST(1.5))+P('M62 170h16M62 178h12M62 186h14','none','stroke="#888" stroke-width="2"');break;
  case 'stilllife':break;
  case 'glitch':front+=R(52,120,40,5,'#ff2fb4','opacity=".7"')+R(110,150,52,4,'#2fd9ff','opacity=".7"')+R(70,70,30,3,'#2fd9ff','opacity=".6"');break;
  case 'diving':front+=C(100,92,40,'#9fd4e0',ST(4,'#c8a040')+' fill-opacity=".25"')+C(100,92,34,'none',`stroke="#fff" stroke-opacity=".25" stroke-width="3"`)+eyes(91,109,92,3.6)+C(64,100,7,'#c8a040',ST(2))+C(136,100,7,'#c8a040',ST(2));break;
 }
 let out=back+s+front;
 if(ghost)out=`<g opacity=".35" transform="translate(9 -4)">${back+s}</g><g filter="url(#${id}g)">${out}</g><filter id="${id}g"><feColorMatrix type="saturate" values=".05"/></filter>`;
 if(L.acc==='glitch')out=`<g opacity=".4" transform="translate(-6 0)" style="mix-blend-mode:screen">${back+s}</g>`+out;
 return '<g transform="translate(100 118) scale(1.18) translate(-100 -112)">'+out+'</g>';
}

// ---------- Backrooms levels and liminal places ----------
// A one-point hallway: the far wall sits in the middle, everything else leans toward it.
function hall(o){
 const {wall,floor,ceil,back,lw=wall,rw=wall}=o,bx=[78,122],by=[82,126];
 let s=P(`M-60 -60H260L${bx[1]} ${by[0]}H${bx[0]}Z`,ceil)+P(`M-60 260H260L${bx[1]} ${by[1]}H${bx[0]}Z`,floor)+P(`M-60 -60L${bx[0]} ${by[0]}V${by[1]}L-60 260Z`,lw)+P(`M260 -60L${bx[1]} ${by[0]}V${by[1]}L260 260Z`,rw)+R(bx[0],by[0],bx[1]-bx[0],by[1]-by[0],back);
 // Depth lines and the shading toward the far end.
 return s;
}
const depth=(t,x,y)=>[x+(100-x)*t,y+(104-y)*t];
function panels(c,n=4,glowc){let s='';for(let i=0;i<n;i++){const t=i/n*.85,[x1,y1]=depth(t,60,-60),[x2]=depth(t,140,-60),[,y2]=depth(t+.06,60,-60),[x3]=depth(t+.06,60,-60),[x4]=depth(t+.06,140,-60);s+=P(`M${x1} ${y1}H${x2}L${x4} ${y2}H${x3}Z`,c,glowc?`opacity="${1-i*.15}"`:'');}return s;}
function lvl(a,id){
 const r=rng(id+a.s);let s='',defs='';
 const vig=()=>`<radialGradient id="${id}v"><stop offset=".4" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".75"/></radialGradient>`;
 const shadeAll=(o=1)=>R(-60,-60,320,320,`url(#${id}v)`,`opacity="${o}"`);
 defs+=vig();
 switch(a.s){
  case 'lobby':case 'firstphoto':{
   defs+=`<pattern id="${id}w" width="10" height="20" patternUnits="userSpaceOnUse">${R(0,0,10,20,'#cdb65a')}${R(0,0,2,20,'#bda54c')}${P('M5 4l2 3-2 3-2-3z','#d9c56c')}</pattern>`;
   s+=hall({wall:`url(#${id}w)`,floor:'#9c8a44',ceil:'#e9e2bf',back:'#b39d46'})+panels('#fffbe0',5,1);
   // Doorways cut into the yellow walls.
   s+=P('M10 40L44 62V150L10 176Z','#7a6a2e')+P('M190 46L160 66V146L190 168Z','#7a6a2e')+R(92,92,16,34,'#5a4c1e');
   s+=glow(id+'l',100,0,130,'#fff8cc',.45);
   if(a.s==='firstphoto'){defs+=`<filter id="${id}n"><feTurbulence type="fractalNoise" baseFrequency="1.4" numOctaves="2"/><feColorMatrix values="0 0 0 0 .6  0 0 0 0 .55  0 0 0 0 .3  0 0 0 .35 0"/></filter>`;s+=R(-60,-60,320,320,'#000',`filter="url(#${id}n)"`)+R(-60,-60,320,320,'#c8a040','opacity=".12"')+shadeAll(1.2)+R(-6,24,212,168,'none','stroke="#f4efe0" stroke-width="10"');return defs+s;}
   break;}
  case 'habitable':s+=hall({wall:'#7f8386',floor:'#55585c',ceil:'#62666a',back:'#3e4144'})+panels('#e8f0f0',4,1);
   for(const x of [-10,40,150,200]){const [x1,y1]=depth(.15,x,-60),[,y2]=depth(.15,x,260);s+=R(x1-10,y1,20,y2-y1,'#9a9ea2',ST(2,'#45484c'));}
   s+=E(130,190,30,6,'#8ab0c0','opacity=".4"')+R(20,150,30,24,'#8a6a3a',ST(2))+R(26,132,22,20,'#9a7a4a',ST(2));break;
  case 'pipes':s+=hall({wall:'#3b3530',floor:'#2a2522',ceil:'#2f2a26',back:'#141210'});
   for(let i=0;i<5;i++){const y=-30+i*22,[x2,y2]=depth(.95,-60,y),[x3,y3]=depth(.95,260,y);s+=P(`M-60 ${y}L${x2} ${y2}`,'none',`stroke="${i%2?'#7a5a40':'#5a6a70'}" stroke-width="${10-i}"`)+P(`M260 ${y+10}L${x3} ${y3}`,'none',`stroke="${i%2?'#5a6a70':'#7a5a40'}" stroke-width="${10-i}"`);}
   s+=glow(id+'h',100,104,60,'#ff8a3a',.5)+E(60,200,30,5,'#ff9a4a','opacity=".25"');break;
  case 'electrical':s+=hall({wall:'#2c2f33',floor:'#1c1e21',ceil:'#24272a',back:'#0c0d0e'});
   for(let i=0;i<4;i++){const y=10+i*26,[x2,y2]=depth(.9,-60,y);s+=P(`M-60 ${y}L${x2} ${y2}`,'none','stroke="#111" stroke-width="3"');}
   for(const [x,y]of [[20,40],[176,52],[70,70]])s+=C(x,y,5,'#ff3030')+glow(id+'r'+x,x,y,28,'#ff3030',.6);
   s+=R(150,120,40,56,'#555a60',ST(2.5))+P('M162 134l8 10-6 4 10 14','none',ST(3,'#ffd34a'))+P('M-20 160L60 140L80 150','none','stroke="#3a3d40" stroke-width="6"');break;
  case 'office':s+=hall({wall:'#c9cdc4',floor:'#4a5c78',ceil:'#e4e6de',back:'#a9aea4'})+panels('#fbfcf2',4,1);
   for(const [x,w]of [[-30,60],[34,30],[136,30],[170,60]]){const [x1,y1]=depth(.35,x,150);s+=R(x1-w/2,y1-24,w,26,'#8a8e94',ST(2,'#5a5e64'));}
   s+=R(146,146,16,30,'#cfe6f2',ST(2))+R(144,176,20,10,'#666');break;
  case 'hotel':defs+=`<pattern id="${id}c" width="20" height="20" patternUnits="userSpaceOnUse">${R(0,0,20,20,'#7a1a20')}${P('M10 2l8 8-8 8-8-8z','#a8323a')}${C(10,10,2,'#d4a03a')}</pattern>`;
   s+=hall({wall:'#6a4a32',floor:`url(#${id}c)`,ceil:'#e8dcc0',back:'#2a1a12'});
   for(const t of [.1,.4,.62]){for(const x of [-60,260]){const [x1,y1]=depth(t,x,-30),[x2,y2]=depth(t+.12,x,-30),[,y3]=depth(t,x,180),[,y4]=depth(t+.12,x,180);s+=P(`M${x1} ${y1}L${x2} ${y2}V${y4}L${x1} ${y3}Z`,'#3e2418',ST(1.5,'#d4a03a'));const [gx,gy]=depth(t+.18,x,20);s+=C(gx,gy,3,'#ffd88a')+glow(id+'s'+t+x,gx,gy,16,'#ffd88a',.7);}}break;
  case 'dark':s+=R(-60,-60,320,320,'#030304')+P('M100 220L20 40Q100 10 180 40Z','#fff4c8','opacity=".07"')+E(100,40,70,16,'#fff4c8','opacity=".08"');
   for(const [x,y]of [[40,92],[160,80],[128,150]])s+=C(x,y,2.2,'#f4f4f4')+C(x+9,y,2.2,'#f4f4f4');break;
  case 'ocean':defs+=`<linearGradient id="${id}o" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b6a7a"/><stop offset=".45" stop-color="#16394a"/><stop offset="1" stop-color="#03101a"/></linearGradient>`;
   s+=R(-60,-60,320,320,`url(#${id}o)`)+R(-60,-60,320,62,'#8fb0b8','opacity=".35"');for(let i=0;i<5;i++)s+=P(`M${20+i*40} -60l16 0l${30+i*6} 320l-40 0z`,'#cff','opacity=".05"');
   s+=R(76,96,48,90,'#2c2014',ST(3,'#5a4630'))+R(84,104,32,82,'#0a0604')+E(100,190,40,6,'#000','opacity=".4"')+P('M20 200q30-30 60 0','none','stroke="#0a2a3a" stroke-width="40" opacity=".6"');break;
  case 'cave':s+=R(-60,-60,320,320,'#1c1712');for(let i=0;i<14;i++){const x=r()*320-60,y=r()*320-60;s+=P(`M${x} ${y}l${20+r()*30} ${-10-r()*20}l${20+r()*20} ${20+r()*20}l-${30} ${20}z`,r()<.5?'#2e2620':'#3a3028','opacity=".9"');}
   s+=E(100,108,44,56,'#000')+P('M40 10l8 40 8-40zM70 10l6 28 6-28zM104 10l7 46 7-46zM136 10l6 30 6-30zM160 10l8 38 8-38z','#3a3028')+glow(id+'t',150,150,40,'#ff9a3a',.5)+C(150,150,4,'#ffcf6a');break;
  case 'suburbs':s+=R(-60,-60,320,320,'#141a2e')+C(160,30,14,'#efe8c8')+R(-60,150,320,110,'#1f2a1f')+R(-60,166,320,20,'#2a2a30');
   for(const [x,h,c]of [[-20,50,'#2a2e44'],[50,60,'#262a40'],[130,54,'#2c304a'],[190,58,'#262a40']])s+=R(x,150-h,56,h,c)+P(`M${x-6} ${150-h}l34-26 34 26z`,shade(c,-.25))+R(x+20,150-h+16,14,14,r()<.4?'#ffd88a':'#0e1020');
   s+=R(100,70,4,96,'#3a3a44')+P('M102 70h20','none',ST(4,'#3a3a44'))+glow(id+'l',122,76,50,'#ffd88a',.55)+P('M122 76l-26 100h52z','#ffd88a','opacity=".12"');break;
  case 'wheat':defs+=`<linearGradient id="${id}k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b7c3c9"/><stop offset="1" stop-color="#e4e2d4"/></linearGradient>`;
   s+=R(-60,-60,320,320,`url(#${id}k)`)+R(-60,120,320,140,'#c9a845');for(let i=0;i<120;i++){const x=r()*320-60,y=118+r()*140;s+=P(`M${x.toFixed(1)} ${y.toFixed(1)}l2 -${(8+r()*8).toFixed(1)}l2 ${(8+r()*8).toFixed(1)}`,r()<.5?'#e0c060':'#a8882e');}
   s+=R(150,96,24,28,'#7a5a3a')+P('M146 96l16-12 16 12z','#5a3a2a');break;
  case 'city':s+=R(-60,-60,320,320,'#c8c4bc');for(let i=0;i<16;i++){const x=-60+i*22,h=50+r()*110;s+=R(x,170-h,20,h,i%2?'#8a8680':'#9a968e');for(let y=176-h;y<160;y+=10)s+=R(x+4,y,4,5,'#6a6660')+R(x+12,y,4,5,'#6a6660');}
   s+=R(-60,170,320,90,'#5a5854')+P('M100 170L40 260M100 170L160 260','none','stroke="#e8e4d8" stroke-width="3" stroke-dasharray="10 10"');break;
  case 'pool':defs+=`<pattern id="${id}t" width="10" height="10" patternUnits="userSpaceOnUse">${R(0,0,10,10,'#eef6f4')}${R(0,0,10,1,'#c8dcd8')}${R(0,0,1,10,'#c8dcd8')}</pattern>`;
   s+=hall({wall:`url(#${id}t)`,floor:'#6fd0d8',ceil:`url(#${id}t)`,back:'#d8ecea'});
   s+=P('M84 82q16-18 32 0','none','stroke="#c8dcd8" stroke-width="4"')+P(`M-60 200L78 126H122L260 200V260H-60Z`,'#4fc4d4','opacity=".85"');for(let i=0;i<8;i++)s+=P(`M${-40+i*36} ${180+r()*50}q10-4 20 0`,'none','stroke="#e8ffff" stroke-width="2" opacity=".7"');s+=glow(id+'p',100,60,120,'#ffffff',.5);break;
  case 'fun':defs+=`<pattern id="${id}f" width="18" height="18" patternUnits="userSpaceOnUse">${R(0,0,18,18,'#f6e27a')}${C(9,9,3,'#f2c840')}</pattern>`;
   s+=hall({wall:`url(#${id}f)`,floor:'#b49a3a',ceil:'#fff3b8',back:'#e0c860'});
   for(const [x,y,c]of [[30,60,'#ff5b7a'],[52,40,'#5bb8ff'],[160,54,'#8aff6a'],[178,80,'#ff5b7a'],[140,30,'#ffd34a']])s+=P(`M${x} ${y+16}q-4 30 4 50`,'none','stroke="#555" stroke-width="1"')+E(x,y,11,14,c,ST(2));
   for(let i=0;i<24;i++)s+=R(r()*240-20,r()*200,4,7,['#ff5b9a','#4ad0ff','#8aff6a','#ffd34a'][i%4],`transform="rotate(${r()*90} 100 100)"`);
   s+=`<text x="100" y="116" text-anchor="middle" font-size="26" font-weight="900" fill="#c83a3a" font-family="sans-serif">=)</text>`;break;
  case 'run':s+=hall({wall:'#4a0a0e',floor:'#2a0507',ceil:'#3a080b',back:'#0a0102'})+panels('#ff2a2a',5,1)+glow(id+'r',100,90,140,'#ff1a1a',.45);
   s+=R(86,70,28,10,'#2a8a3a')+`<text x="100" y="78" text-anchor="middle" font-size="8" font-weight="900" fill="#d8ffd8" font-family="sans-serif">EXIT</text>`+`<text x="100" y="186" text-anchor="middle" font-size="40" font-weight="900" fill="#ff3a3a" font-family="sans-serif" opacity=".9">!</text>`;break;
  case 'courtyard':s+=R(-60,-60,320,320,'#d8d2c2');for(let y=-50;y<150;y+=22)for(let x=-54;x<260;x+=20)s+=R(x,y,12,15,r()<.08?'#ffe9a8':'#3a4a5a',ST(1,'#8a8478'));s+=R(-60,150,320,110,'#6a8a4a')+R(70,140,60,40,'#9a7a5a')+C(100,130,24,'#4a7a3a');break;
  case 'mall':s+=hall({wall:'#d4cfc6',floor:'#e8e4dc',ceil:'#8a9aa4',back:'#2a2c30'})+panels('#e8f4ff',3,1);
   for(const t of [.05,.35,.6])for(const x of [-60,260]){const [x1,y1]=depth(t,x,60),[x2,y2]=depth(t+.2,x,60),[,y3]=depth(t,x,190),[,y4]=depth(t+.2,x,190);s+=P(`M${x1} ${y1}L${x2} ${y2}V${y4}L${x1} ${y3}Z`,'#1a1c22',ST(1.5,'#9aa'));}
   s+=E(100,200,90,10,'#fff','opacity=".25"')+R(96,140,8,30,'#3a6a3a')+C(100,136,14,'#4a8a4a');break;
  case 'playground':s+=R(-60,-60,320,320,'#2a3a6a');for(let i=0;i<60;i++)s+=C(r()*320-60,170+r()*90,5+r()*3,['#ff4a5a','#4ab0ff','#ffd34a','#5ad070'][i%4]);
   s+=P('M-20 60q60-40 120 0t120 0','none','stroke="#ff7a2a" stroke-width="26"')+P('M-20 60q60-40 120 0t120 0','none','stroke="#ffaa5a" stroke-width="10"')+R(150,40,14,140,'#3a5ad0')+R(30,90,12,90,'#d0c03a')+P('M140 120q-40 20-60 60','none','stroke="#5ad070" stroke-width="18"');break;
  case 'school':s+=hall({wall:'#e2dcc8',floor:'#b8b0a0',ceil:'#ece8de',back:'#5a5448'})+panels('#fffcf0',4,1);
   for(const side of [-60,260])for(let i=0;i<7;i++){const t=i*.11,[x1,y1]=depth(t,side,40),[x2,y2]=depth(t+.1,side,40),[,y3]=depth(t,side,175),[,y4]=depth(t+.1,side,175);s+=P(`M${x1} ${y1}L${x2} ${y2}V${y4}L${x1} ${y3}Z`,i%2?'#3a6ab0':'#3264a8',ST(1,'#1a3a6a'));}break;
  case 'parking':s+=hall({wall:'#6a6c68',floor:'#3c3e3c',ceil:'#55574f',back:'#121312'})+panels('#e8f0c8',4,1);
   for(const x of [10,190]){const [x1,y1]=depth(.2,x,-60),[,y2]=depth(.2,x,260);s+=R(x1-9,y1,18,y2-y1,'#8a8c84')+R(x1-9,y2-60,18,14,'#e8c020');}
   s+=P('M60 260L92 126M140 260L108 126','none','stroke="#e8e4c0" stroke-width="3" stroke-dasharray="14 10"');break;
  case 'waterpark':s+=R(-60,-60,320,320,'#1a2340')+R(-60,150,320,110,'#6fa8b8')+P('M-60 150h320','none','stroke="#e8f0f0" stroke-width="6"');
   s+=P('M190 -20q-40 60 0 90t-40 100','none','stroke="#ff6a3a" stroke-width="24" stroke-linecap="round"')+P('M20 0q50 40 10 90t40 70','none','stroke="#3ab0ff" stroke-width="22" stroke-linecap="round"')+R(170,-30,40,20,'#d0d0d0')+glow(id+'m',150,30,40,'#e8e8ff',.5)+C(150,30,10,'#e8e8ff');break;
  default:s+=R(-60,-60,320,320,'#222');
 }
 return defs+s+shadeAll(a.s==='dark'?0:.9);
}

// ---------- Arcade odds and ends ----------
function obj(a,id){
 const c=a.c||'#ff5bb0',d=shade(c,-.35),r=rng(id+a.s);let s=E(100,182,54,8,'#000','opacity=".22"');
 switch(a.s){
  case 'rocket':s+=P('M100 20q24 30 22 90h-44q-2-60 22-90z','#eef0f4',ST(4))+P('M78 110l-20 34 20-8zM122 110l20 34-20-8z',c,ST(3))+R(84,110,32,26,c,ST(3))+C(100,64,10,'#8ad4ff',ST(3))+P('M88 136q12 46 24 0z','#ffb347',ST(2))+P('M94 136q6 24 12 0z','#fff6a0');break;
  case 'capsule':s+=P('M70 140l14-70h32l14 70z','#d8dce2',ST(4))+P('M84 70q16-20 32 0z',c,ST(3))+C(100,108,12,'#8ad4ff',ST(3))+R(64,140,72,14,'#6a6e76',ST(3)+' rx="3"')+P('M60 60q-20 0-24-20M140 60q20 0 24-20','none',ST(2,'#aaa'));break;
  case 'engine':s+=glow(id+'e',100,170,80,c,.8)+P('M76 40h48v40l20 50H56l20-50z','#7a7e86',ST(4))+R(86,50,28,22,'#3a3e46',ST(2))+P('M60 130q40 70 80 0z',c,'opacity=".85"')+P('M78 130q22 40 44 0z','#fff','opacity=".8"');for(let i=0;i<3;i++)s+=E(100,150+i*16,40-i*8,6,'none',`stroke="#fff" stroke-opacity=".5" stroke-width="2"`);break;
  case 'telescope':s+=P('M60 150l30-30M140 150l-30-30M100 120v40','none',ST(4,'#6a6e76'))+R(56,70,96,30,'#e8e8ee',ST(4)+' rx="6" transform="rotate(-25 100 85)"')+C(148,62,14,'#2a3a6a',ST(3));for(let i=0;i<10;i++)s+=C(r()*200,r()*60+20,1.2,'#fff');break;
  case 'robot':s+=R(76,60,48,40,c,ST(4)+' rx="10"')+R(84,70,32,14,'#16182a',' rx="5"')+C(93,77,3.5,'#6ff')+C(107,77,3.5,'#6ff')+P('M100 60V46','none',ST(3))+C(100,44,4,'#ffd34a',ST(2))+R(80,102,40,40,d,ST(4)+' rx="8"')+P('M80 112l-16 18M120 112l16 18','none',ST(6,c))+P('M88 142v22M112 142v22','none',ST(7,d));break;
  case 'slide':s+=P('M-20 60q80 20 120 70t140 50','none','stroke="#f4d03a" stroke-width="22"')+P('M-20 60q80 20 120 70t140 50','none','stroke="#fff2a8" stroke-width="6"');for(const [x,y]of [[20,30],[150,70],[70,140]])s+=R(x,y,22,36,'#8a5a3a',ST(2.5))+C(x+17,y+18,2,'#ffd34a');break;
  case 'doors':for(const [x,y,sz]of [[30,50,1],[120,30,.8],[150,110,1.1],[60,120,.7]])s+=`<g transform="translate(${x} ${y}) scale(${sz})">${R(0,0,30,52,'#7a4a2a',ST(3))+R(4,4,22,44,'#9a6a3a')+C(22,28,2.5,'#ffd34a')}</g>`;s+=P('M-20 170q120-30 240 0','none','stroke="#f4d03a" stroke-width="12"');break;
  case 'ship':s+=glow(id+'g',100,100,70,c,.6)+P('M100 50l34 90-34-18-34 18z',c,ST(4,'#fff'))+P('M100 70l12 40-12-8-12 8z','#fff','opacity=".85"')+P('M84 128l-10 30M116 128l10 30','none',`stroke="${c}" stroke-width="4" opacity=".7"`);break;
  case 'heavyship':s+=glow(id+'g',100,100,80,c,.6)+P('M100 40l50 70-20 40H70l-20-40z',c,ST(4,'#fff'))+R(84,80,32,40,'#1a1030',ST(2,'#fff'))+P('M60 150l-8 24M140 150l8 24M100 150v30','none',`stroke="${c}" stroke-width="5"`);break;
  case 'wings':s+=glow(id+'g',100,100,70,c,.6)+P('M100 50l10 90h-20z',c,ST(3,'#fff'))+E(76,96,26,10,c,`opacity=".7" ${ST(2,'#fff')} transform="rotate(-20 76 96)"`)+E(124,96,26,10,c,`opacity=".7" ${ST(2,'#fff')} transform="rotate(20 124 96)"`);break;
  case 'wrecking':s+=P('M100 20v70','none',ST(3,'#aaa'))+C(100,112,30,'#3a3e46',ST(4))+C(90,102,8,'#fff','opacity=".25"')+P('M40 60q-10 30 10 50M160 60q10 30-10 50','none',`stroke="${c}" stroke-width="3" stroke-dasharray="4 6"`);break;
  case 'laser':s+=P('M20 104h160','none',`stroke="${c}" stroke-width="6"`)+P('M20 104h160','none','stroke="#fff" stroke-width="2"')+glow(id+'l',100,104,90,c,.5)+R(4,90,20,28,'#555',ST(3)+' rx="4"')+C(100,104,16,'none',`stroke="${c}" stroke-width="2"`)+P('M84 104h-10M116 104h10M100 88v-10M100 120v10','none',`stroke="${c}" stroke-width="2"`);break;
  case 'lasers':for(let i=0;i<5;i++)s+=P(`M-20 ${50+i*28}L220 ${30+i*30}`,'none',`stroke="${c}" stroke-width="3" opacity=".9"`)+P(`M-20 ${50+i*28}L220 ${30+i*30}`,'none','stroke="#fff" stroke-width="1"');s+=glow(id+'l',100,100,100,c,.35);break;
  case 'asteroid':s+=glow(id+'a',100,100,70,c,.6)+P('M64 90l18-30 34-4 26 24 4 34-24 26-36 2-22-24z',c,ST(4,d))+C(92,88,8,d,'opacity=".6"')+C(120,118,6,d,'opacity=".6"')+P('M70 70l6 6M130 60l4-8M140 140l8 4','none','stroke="#fff" stroke-width="3"');break;
  case 'storefront':s+=R(40,60,120,110,'#3a2a5a',ST(4))+R(40,50,120,22,c,ST(4))+`<text x="100" y="66" text-anchor="middle" font-size="12" font-weight="900" fill="#fff" font-family="sans-serif">ARCADE</text>`+R(54,86,40,60,'#1a1030',ST(2))+R(104,86,42,40,'#ffd88a',ST(2));for(let i=0;i<3;i++)s+=R(58+i*12,96,9,40,['#ff5b9a','#4ad0ff','#8aff6a'][i]);break;
  case 'claw':s+=R(56,40,88,140,c,ST(4)+' rx="6"')+R(64,52,72,78,'#bfe8ff',ST(3)+' fill-opacity=".45"')+P('M100 52v34','none',ST(2))+P('M92 92l8-6 8 6M92 92l-2 8M108 92l2 8','none',ST(3))+C(80,120,7,'#ff5b9a')+C(96,124,7,'#ffd34a')+C(114,120,7,'#4ad0ff')+R(70,140,60,14,'#222',ST(2));break;
  case 'pinball':s+=P('M60 30h80l14 140H46z','#1a3a6a',ST(4))+C(84,70,10,'#ff5b9a',ST(2))+C(116,80,10,'#ffd34a',ST(2))+C(100,104,10,'#4ad0ff',ST(2))+P('M76 150l18 8M124 150l-18 8','none',ST(5,'#fff'))+C(110,130,5,'#ddd',ST(1.5));break;
  case 'mascot':s+=E(100,140,38,40,c,ST(4))+C(100,82,30,c,ST(4))+C(76,58,12,c,ST(4))+C(124,58,12,c,ST(4))+E(100,92,14,10,shade(c,.4))+eyes(90,110,78,5)+P('M94 94q6 6 12 0','none',ST(3))+P('M64 130l-14-20M136 130l14-20','none',ST(8,c))+R(86,128,28,16,'#fff',ST(2)+' rx="3"');break;
  case 'grand':s+=R(20,70,160,100,'#3a2050',ST(4))+P('M10 74l90-46 90 46z',c,ST(4))+R(80,110,40,60,'#ffd88a',ST(3));for(let i=0;i<5;i++)s+=R(30+i*30,84,14,20,'#ffd88a',ST(2))+C(30+i*30+7,60,3,'#fff');s+=glow(id+'g',100,40,80,'#fff2a0',.45);break;
  case 'counter':s+=R(30,110,140,60,c,ST(4))+R(30,104,140,10,shade(c,.3),ST(3));for(let i=0;i<5;i++)s+=R(40+i*26,60,20,40,'#fff8',ST(1.5))+C(50+i*26,84,6,['#ff5b9a','#ffd34a','#4ad0ff','#8aff6a','#b46bff'][i]);s+=`<text x="100" y="146" text-anchor="middle" font-size="14" font-weight="900" fill="#fff" font-family="sans-serif">PRIZES</text>`;break;
  case 'crane':s+=R(20,30,14,150,'#e8b020',ST(3))+R(20,30,170,12,'#e8b020',ST(3))+P('M150 42v50','none',ST(2))+R(122,92,56,30,c,ST(3))+P('M130 92v30M142 92v30M154 92v30M166 92v30','none',`stroke="${d}" stroke-width="2"`)+P('M-20 170h240l-20 24H0z','#3a4a6a',ST(3));break;
  case 'cargoship':s+=P('M-10 140h220l-24 34H14z','#a83a2a',ST(4))+R(-10,132,220,10,'#3a3e46');for(let i=0;i<7;i++)for(let j=0;j<2;j++)s+=R(4+i*28,104-j*24,26,22,['#3a7ad0','#e8b020','#d04a3a','#3aa06a'][(i+j)%4],ST(2));s+=R(170,70,26,40,'#eee',ST(3));break;
  case 'stack':for(let j=0;j<5;j++)s+=R(56+(j%2?6:-4)+r()*6,162-j*26,88,24,['#3a7ad0','#e8b020','#d04a3a','#3aa06a','#8a4ad0'][j],ST(3));s+=P('M100 20v30','none',ST(2))+P('M86 50h28','none',ST(4));break;
  case 'container':s+=R(40,80,120,64,c,ST(4));for(let i=0;i<8;i++)s+=P(`M${50+i*14} 86v52`,'none',`stroke="${d}" stroke-width="3"`);s+=R(132,90,20,8,'#fff8')+P('M70 80v-30h60v30','none',ST(2));break;
  case 'camera':s+=P('M40 40v30h30','none',ST(6,'#555'))+R(66,58,70,32,'#e8e8ee',ST(4)+' rx="6" transform="rotate(16 100 74)"')+C(138,92,10,'#222',ST(3))+C(80,62,4,'#ff3030')+P('M146 96l60 50-36 30z','#fff3a0','opacity=".25"');break;
  case 'vault':s+=C(100,104,64,'#7a7e86',ST(4))+C(100,104,52,'#9aa0a8',ST(3));for(let i=0;i<8;i++)s+=C(100+Math.cos(i*.785)*58,104+Math.sin(i*.785)*58,4,'#4a4e56');s+=C(100,104,18,'#4a4e56',ST(3))+P('M100 72v64M68 104h64','none',ST(6,'#4a4e56'));break;
  case 'painting':s+=R(46,40,108,128,'#c8962a',ST(4))+R(58,52,84,104,'#203a5a');s+=C(100,92,18,'#f0d8b0')+P('M76 156q24-60 48 0z','#3a2a1a')+P('M88 88h6M106 88h6M94 102q6 3 12 0','none',ST(2))+P('M100 30l-16 10h32z','#c8962a',ST(2))+glow(id+'p',100,104,90,'#fff4c0',.3);break;
  case 'dog':s+=E(100,140,40,24,'#2a2220',ST(4))+P('M70 100q-4-40 30-40t30 40q0 22-30 24t-30-24z','#3a2e28',ST(4))+P('M72 74l-10-30 22 18zM128 74l10-30-22 18z','#3a2e28',ST(3))+E(100,110,14,10,'#c88a5a')+C(100,104,4,'#111')+C(88,90,3.5,'#ffd34a')+C(112,90,3.5,'#ffd34a')+R(78,120,44,6,'#d03a3a',ST(2));break;
  case 'marble':{s+=`<radialGradient id="${id}m" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></radialGradient>`+C(100,104,40,`url(#${id}m)`,ST(3,d))+P('M76 96q24-30 48 10','none',`stroke="#fff" stroke-opacity=".45" stroke-width="5"`)+P('M30 160l10-10M170 60l12-8','none',ST(3,'#ffd34a'))+P('M150 150l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z','#ffd34a',ST(1.5));}break;
  case 'table':s+=R(20,50,160,110,'#c8962a',ST(4)+' rx="10"')+R(32,62,136,86,'#1f6a3a',' rx="6"')+C(60,90,8,'#fff',ST(2))+C(140,120,9,'#ffd34a',ST(2))+P('M60 90L120 80L140 120','none','stroke="#fff" stroke-width="2" stroke-dasharray="4 5"')+C(100,100,12,'#d04a6a',ST(2));break;
  case 'portal':s+=E(60,104,22,40,'none',`stroke="#3ab0ff" stroke-width="8"`)+E(140,104,22,40,'none',`stroke="#ff7a2a" stroke-width="8"`)+glow(id+'a',60,104,40,'#3ab0ff',.6)+glow(id+'b',140,104,40,'#ff7a2a',.6)+C(100,104,8,'#fff',ST(2))+P('M70 104h18M112 104h18','none','stroke="#fff" stroke-dasharray="3 4" stroke-width="2"');break;
  case 'gravity':for(let i=5;i>0;i--)s+=C(100,104,i*14,'none',`stroke="${c}" stroke-width="2" opacity="${.2+i*.1}"`);s+=C(100,104,12,'#120a20',ST(3,c))+C(150,70,8,'#fff',ST(2))+P('M150 70q-30 0-40 24','none','stroke="#fff" stroke-dasharray="3 4" stroke-width="2"');break;
  case 'glass':for(let i=0;i<4;i++)s+=R(30+i*38,50+(i%2)*20,26,90,'#bfe8ff',ST(2,'#fff')+' fill-opacity=".3"')+P(`M${34+i*38} ${60+(i%2)*20}l10 20`,'none','stroke="#fff" stroke-width="2"');s+=C(100,160,9,'#d04a6a',ST(2));break;
  case 'van':s+=P('M20 70h110l30 30h26v50H20z','#f2f2f0',ST(4))+P('M134 76l22 24h-22z','#8ad4ff',ST(3))+R(34,84,80,40,c,' rx="4"')+`<text x="74" y="110" text-anchor="middle" font-size="13" font-weight="900" fill="#fff" font-family="sans-serif">PARCEL</text>`+C(56,152,16,'#222',ST(3))+C(156,152,16,'#222',ST(3))+C(56,152,6,'#aaa')+C(156,152,6,'#aaa');break;
  case 'box':s+=P('M50 80l50-24 50 24v64l-50 24-50-24z','#c8954f',ST(4))+P('M50 80l50 24 50-24M100 104v64','none',ST(3))+P('M75 68l50 24','none','stroke="#e8d8a8" stroke-width="10"')+R(108,124,26,16,'#fff',`transform="rotate(-25 120 132)"`);break;
  case 'forklift':s+=R(60,80,60,60,c,ST(4)+' rx="6"')+R(68,50,40,34,'none',ST(4))+P('M120 50v100M120 140h40','none',ST(6,'#3a3e46'))+R(130,108,40,28,'#c8954f',ST(3))+C(76,150,14,'#222',ST(3))+C(112,150,12,'#222',ST(3));break;
  case 'cutter':s+=P('M40 130l90-50 20 16-90 50z','#e8b020',ST(4))+P('M130 80l30-14 6 10-28 18z','#d8dce2',ST(3))+R(70,112,30,6,'#222',`transform="rotate(-30 85 115)"`);break;
  case 'grid':for(let y=0;y<6;y++)for(let x=0;x<6;x++){const full=y===3||r()<.35;s+=R(46+x*18,50+y*18,16,16,full?['#d04a3a','#3a7ad0','#e8b020','#3aa06a'][(x+y)%4]:'#2a2a3a',ST(1.5)+' rx="2"');}s+=R(42,102,116,22,'none',`stroke="#fff" stroke-width="3"`)+glow(id+'g',100,113,80,'#fff',.35);break;
  case 'monitor':s+=R(36,46,128,96,'#2a2a30',ST(4)+' rx="8"')+R(46,56,108,76,'#0e1a14');for(let i=0;i<8;i++)s+=R(46,56+i*10,108,1.2,'#3f6','opacity=".2"');s+=`<text x="54" y="70" font-size="9" fill="#6f6" font-family="monospace">CAM 04 ● REC</text>`+R(80,90,26,30,'#3f6','opacity=".25"')+R(80,148,40,10,'#3a3a40');break;
  case 'room':{const v=a.v;s+=R(-60,-60,320,320,'#141820')+R(-60,150,320,110,'#2a2420')+glow(id+'r',100,60,110,'#8aa4c8',.25);
   if(v==='gallery')for(const [x,w]of [[-10,40],[56,44],[124,36],[176,40]])s+=R(x,60,w,52,'#c8962a',ST(2))+R(x+4,64,w-8,44,['#4a3a6a','#6a4a3a','#3a5a4a','#5a4a2a'][(x+60)%4]);
   if(v==='planetarium')s+=P('M-20 150q120-170 240 0z','#1a2240')+C(100,90,26,'#c8a06a',ST(2))+E(100,90,44,10,'none','stroke="#c8a06a" stroke-width="2"')+[...Array(20)].map(()=>C(r()*200,r()*100+20,1,'#fff')).join('');
   if(v==='fossil')s+=P('M30 120q40-60 90-40t60 40','none',ST(5,'#e8dcc0'))+[0,1,2,3,4,5].map(i=>P(`M${50+i*20} ${104-i*4}v30`,'none',ST(4,'#e8dcc0'))).join('')+P('M180 120l20-24 6 20z','#e8dcc0',ST(2))+R(20,150,170,10,'#5a4a3a');
   if(v==='sculpture')s+=R(80,126,40,30,'#8a8478',ST(2))+P('M86 126q-4-50 14-62q18 12 14 62z','#d8d2c4',ST(2))+C(100,58,10,'#d8d2c4',ST(2));
   break;}
  case 'eyes':s+=R(-60,-60,320,320,'#050507');for(const [x,y,sz]of [[100,96,1.4],[40,60,.7],[160,130,.8]])s+=glow(id+'e'+x,x,y,24*sz,'#ff3a3a',.5)+E(x-8*sz,y,5*sz,3*sz,'#ff4a4a')+E(x+8*sz,y,5*sz,3*sz,'#ff4a4a');break;
  case 'intruder':s+=R(-60,-60,320,320,'#0b0d12')+R(40,40,120,140,'#1a1e28',ST(2,'#2a2e38'))+P('M86 180V96q0-30 14-30t14 30v84z','#020203')+C(100,72,13,'#020203')+C(95,72,1.6,'#fff')+C(105,72,1.6,'#fff');break;
  case 'crab':s+=R(60,84,80,40,'#8a5a3a',ST(4))+R(64,60,72,26,'#9a6a4a',ST(3))+P('M64 124l-24 40M84 124l-10 44M116 124l10 44M136 124l24 40','none',ST(6,'#5a3a24'))+P('M60 96l-30-20-10 14M140 96l30-20 10 14','none',ST(5,'#5a3a24'));break;
  case 'greenlight':{s+=R(-60,-60,320,320,'#5a5638')+R(-60,150,320,110,'#3a3424');let k='';for(let i=0;i<9;i++){let x=40+r()*120,y=40+r()*110,d=`M${x.toFixed(0)} ${y.toFixed(0)}`;for(let j=0;j<5;j++){x+=r()*36-18;y+=r()*36-18;d+=`L${x.toFixed(0)} ${y.toFixed(0)}`;}k+=d;}s+=P(k,'none','stroke="#6aff7a" stroke-width="7" opacity=".35"')+P(k,'none','stroke="#d8ffd8" stroke-width="2"')+glow(id+'g',100,96,100,'#6aff7a',.45);break;}
  case 'growth':{s+=P('M30 176q-14-70 30-84q-2-46 44-36q34-30 56 12q34 14 22 56q12 34-22 52z','#0e0b0c',ST(4,'#000'));let v='';for(let i=0;i<8;i++){let x=100,y=120,d=`M${x} ${y}`;for(let j=0;j<4;j++){x+=r()*40-20;y+=r()*36-18;d+=`L${x.toFixed(0)} ${y.toFixed(0)}`;}v+=d;}s+=P(v,'none','stroke="#d01a2a" stroke-width="2.5" opacity=".85"')+glow(id+'v',100,120,60,'#d01a2a',.3);break;}
 }
 return s;
}

// ---------- Assembly ----------
const BG={so2:'so2',bfs:'bfs',rb:'space',arc:'neon',dvd:'pond',ucr:'crypt',arch:'paper'};
function bgFor(card){
 const k=card.art.k;
 if(card.pack==='rb')return k==='rbo'&&!['ship','station','anti','tunnel','part','dock'].includes(card.art.s)?'rust':'space';
 if(k==='car'||k==='arena')return 'tiles';
 if(k==='blob')return 'belt';
 if(k==='sea')return 'sea';
 if(k==='dog'&&/barkula|countess|phantom|werewoof|mummy/.test(card.art.a))return 'night';
 if(k==='sqc'||k==='sqe')return 'meadow';
 if(k==='lvl')return 'none';
 if(card.art.bg)return BG[card.art.bg]||card.art.bg;
 return BG[card.pack]||'paper';
}
function figure(card,id){
 const a=card.art;
 switch(a.k){
  case 'sq':return sq(a,id);case 'boss':return boss(a,id);case 'ent':return ent(a,id);case 'pl':return planet(a,id);case 'rbo':return rbo(a,id);
  case 'car':return car(a,id);case 'arena':return arena(a,id);case 'blob':return blob(a,id);case 'sea':return sea(a,id);
  case 'duck':return duck(a,id);case 'dog':return dog(a,id);case 'ucr':return ucr(a,id);case 'wpn':return medallion(a,id);
  case 'sqc':return sqc(a,id);case 'sqe':return sqe(a,id);case 'per':return per(a,id);case 'lvl':return lvl(a,id);case 'obj':return obj(a,id);case 'gl':return medallion(a,id,'#00000055');
 }
 return '';
}
/** SVG markup for a card's picture. */
export function artSVG(card,{tall=false,label=''}={}){
 const id='tca'+(++seq),bg=background(bgFor(card),id,card.art.c||card.art.b||'#fff');
 const box=tall?'-10 -42 220 300':'-20 18 240 180';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="${esc(label||card.name)}"><defs>${bg.defs}</defs>${bg.s}<g class="tc-figure">${figure(card,id)}</g></svg>`;
}
/** A shadowy silhouette for cards you don't own yet. */
export function silhouetteSVG(card){
 const id='tcs'+(++seq);
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 18 240 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><rect x="-60" y="-60" width="320" height="320" fill="#141420"/><g filter="url(#${id})" opacity=".9"><filter id="${id}"><feColorMatrix type="matrix" values="0 0 0 0 .16  0 0 0 0 .16  0 0 0 0 .22  0 0 0 1 0"/></filter>${figure(card,id+'f')}</g><text x="100" y="112" text-anchor="middle" font-size="44" font-weight="800" fill="#ffffff" fill-opacity=".18" font-family="sans-serif">?</text></svg>`;
}
