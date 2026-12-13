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
 if(k==='gl'&&card.art.bg)return BG[card.art.bg]||card.art.bg;
 return BG[card.pack]||'paper';
}
function figure(card,id){
 const a=card.art;
 switch(a.k){
  case 'sq':return sq(a,id);case 'boss':return boss(a,id);case 'ent':return ent(a,id);case 'pl':return planet(a,id);case 'rbo':return rbo(a,id);
  case 'car':return car(a,id);case 'arena':return arena(a,id);case 'blob':return blob(a,id);case 'sea':return sea(a,id);
  case 'duck':return duck(a,id);case 'dog':return dog(a,id);case 'ucr':return ucr(a,id);case 'wpn':return medallion(a,id);
  case 'sqc':return sqc(a,id);case 'sqe':return sqe(a,id);case 'gl':return medallion(a,id,'#00000055');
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
