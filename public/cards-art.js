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
const cloud=(x,y,k=1,o=.85)=>`<g opacity="${o}" transform="translate(${x} ${y}) scale(${k})">${E(0,0,30,10,'#fff')}${E(-14,-6,15,10,'#fff')}${E(8,-10,18,13,'#fff')}</g>`;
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
  case 'sky':case 'dusk':case 'strato':{const g={sky:['#2f86cf','#8fd0f2','#dff3fb'],dusk:['#2b2a5e','#c4587a','#ffb56b'],strato:['#02040f','#0d2a63','#69b4ee']}[kind];
   defs+='<linearGradient id="'+id+'k" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+g[0]+'"/><stop offset=".62" stop-color="'+g[1]+'"/><stop offset="1" stop-color="'+g[2]+'"/></linearGradient>';s+=R(-60,-60,320,320,'url(#'+id+'k)');
   if(kind==='strato')s+=stars(46)+P('M-60 214Q100 150 260 214V260H-60Z','#8fd0ff','opacity=".55"');
   else{if(kind==='dusk')s+=glow(id+'s',150,150,110,'#ffe0a0',.7);for(let i=0;i<5;i++)s+=cloud(r()*260-30,20+i*46+r()*16,.6+r()*.7,kind==='sky'?.75:.22);}break;}
  case 'jungle':s+=R(-60,-60,320,320,'#ffe8af')+glow(id+'g',150,30,120,'#fff6d0',.9);for(let i=0;i<9;i++)s+=E(-50+i*38,60+r()*50,30,60+r()*30,i%2?'#1f8a5c':'#167050');s+=R(-60,150,320,110,'#c48e60')+P('M-60 150h320v8h-320z','#e4b686');break;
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

// ---------- Take Flight ----------
/** One aircraft from above, shaped by the game's own numbers: half-span, sweep, root chord and taper. */
function plane(a,id){
 const c=a.c,d=shade(c,-.3),li=shade(c,.3),t=a.t,S=52+(a.sp-4)*6.4,sw=a.sw*8,ch=Math.max(20,a.ch*11),tip=Math.max(5,ch*a.ta),y0=a.sw<0?112:a.sw>3?74:80,L=ST(3),both=f=>f(1)+f(-1),noTail=/^(wing|delta|crank|canard|space|apollo|long)$/.test(t),tailY=158;
 let s='',under='',top='';const wing=(yy,col,k=1)=>P('M100 '+yy+'L'+(100+S*k)+' '+(yy+sw)+'v'+tip+'L100 '+(yy+ch)+'L'+(100-S*k)+' '+(yy+sw+tip)+'v-'+tip+'Z',col,L);
 const jets=a.p?0:a.n,flame=(x,y,k=1)=>P('M'+(x-4*k)+' '+y+'l'+4*k+' '+30*k+'l'+4*k+' -'+30*k+'z','#ff9a3a')+P('M'+(x-2*k)+' '+y+'l'+2*k+' '+17*k+'l'+2*k+' -'+17*k+'z','#fff6b8'),pod=(x,y,h=30)=>R(x-6,y,12,h,d,L+' rx="5"')+R(x-4,y,8,5,INK,'rx="2"'),prop=(x,y,r=22)=>E(x,y,r,3.5,'#fff','opacity=".55"')+C(x,y,4,a.a,ST(2));
 const mid=y=>y+sw*.45;
 // Engines and exhaust, behind the airframe.
 if(jets===1)under+=flame(100,176,1.1);
 if(jets===2)under+=t==='tee'?both(k=>pod(100+k*17,128)):t==='wing'?both(k=>flame(100+k*13,y0+ch-8)):both(k=>flame(100+k*8,176));
 if(jets===3)under+=flame(100,176,1.3)+both(k=>flame(100+k*15,170));
 if(jets===4)under+=both(k=>flame(100+k*S*.34,y0+ch*.72+sw*.34)+flame(100+k*S*.56,y0+ch*.6+sw*.56,.8));
 if(t==='float')under+=both(k=>E(100+k*27,102,7,40,li,L)+P('M'+(100+k*10)+' 96L'+(100+k*27)+' 96','none',ST(4,d)));
 if(t==='boom')under+=both(k=>R(100+k*24-4,92,8,76,d,L+' rx="4"'))+R(74,158,52,11,c,L+' rx="3"');
 // Tail.
 if(!noTail&&t!=='boom')s+=t==='tee'?R(98,140,4,30,d)+P('M100 160l30 8v8H70v-8z',a.a,L):P('M100 '+(tailY-6)+'l'+(a.sw>2?30:26)+' '+(a.sw>2?16:6)+'v9H'+(100-(a.sw>2?30:26))+'v-9z',c,L);
 // Wings.
 if(t==='wing')s+=P('M100 '+(y0-24)+'L'+(100+S)+' '+(y0+sw)+'v'+tip+'L118 '+(y0+ch+4)+'L100 '+(y0+ch-8)+'L82 '+(y0+ch+4)+'L'+(100-S)+' '+(y0+sw+tip)+'v-'+tip+'Z',c,L);
 else{if(t==='bi'||t==='wood'&&a.sp<6)s+=wing(y0+9,d,.94);if(t==='crank'||t==='long'||t==='space')s+=P('M100 48L'+(100+S*.36)+' '+(y0+sw*.42)+'L100 '+(y0+ch)+'L'+(100-S*.36)+' '+(y0+sw*.42)+'Z',d,L);s+=wing(y0,c);}
 // Painted wingtips in the trim colour.
 s+=both(k=>P('M'+(100+k*S)+' '+(y0+sw)+'v'+tip+'L'+(100+k*S*.8)+' '+(y0+sw*.8+tip+(ch-tip-sw)*.2)+'L'+(100+k*S*.8)+' '+(y0+sw*.8)+'Z',a.a,ST(2.5)));
 if(t==='gull')s+=both(k=>P('M'+(100+k*S*.4)+' '+(mid(y0)-4)+'v'+(ch*.9),'none',ST(3,d)));
 if(t==='canard'||t==='forward')s+=P('M100 62l26 12v7l-26-5-26 5v-7z',a.a,L);
 if(t==='classic')s+=both(k=>E(100+k*S,y0+sw+tip/2,5,15,a.a,ST(2.5)));
 if(jets===4)s+=both(k=>pod(100+k*S*.34,y0+sw*.34+ch*.3,34)+pod(100+k*S*.56,y0+sw*.56+ch*.24,28));
 // Fuselage.
 const nose=a.p?46:t==='wing'?64:t==='sail'?40:/^(long|pod|space)$/.test(t)?16:28,w=a.p?9:t==='long'||t==='pod'?9:11,end=t==='wing'?y0+ch-10:172;
 if(t==='apollo')s+=P('M100 20q24 30 22 100l8 46H70l8-46q-2-70 22-100z',c,ST(4))+P('M100 20q14 17 19 46H81q5-29 19-46z',a.a,L)+R(78,122,44,8,a.a);
 else s+=P('M100 '+nose+'Q'+(100+w)+' '+(nose+22)+' '+(100+w)+' 92L'+(100+w*.6)+' '+end+'H'+(100-w*.6)+'L'+(100-w)+' 92Q'+(100-w)+' '+(nose+22)+' 100 '+nose+'Z',c,L)+P('M98 '+(nose+44)+'h4V'+(end-4)+'h-4z',a.a);
 s+=E(100,nose+(a.p?24:34),5,a.p?8:13,'#9fe0ff',ST(2.5))+P('M97.500 '+(nose+(a.p?20:28))+'v8','none',ST(1.500,'#fff'));
 if(!noTail||/crank|space|canard|delta/.test(t))top+=/space|canard|original|forward/.test(t)?both(k=>P('M'+(100+k*13)+' 138l'+k*5+' 32h'+k*-6+'z',a.a,ST(2.5))):P('M98 136h4l1 34h-6z',a.a,ST(2));
 if(a.p)top+=t==='twin'||a.n===2?both(k=>pod(100+k*30,y0-10,28)+prop(100+k*30,y0-12,17)):prop(100,nose,24);
 const fit=Math.min(1,86/S);
 return '<g opacity=".2" transform="translate(16 20) rotate(24 100 104) scale('+fit+') translate(0 4)">'+wing(y0,'#0a2038').replace(/stroke="[^"]*"/g,'')+'</g><g transform="rotate(24 100 104) translate('+(100-100*fit)+' '+(104-104*fit)+') scale('+fit+')">'+under+s+top+'</g>';
}
const mini=(x,y,k,rot,c='#ddd8c4',a='#d6521d')=>'<g transform="translate('+x+' '+y+') rotate('+rot+') scale('+k+')">'+P('M-30 0Q10-9 34 0Q10 9-30 6z',c,ST(3))+P('M8 0L-12 26h-10L-6 0zM4-2l-12-20h-8l6 20z',a,ST(2.5))+P('M-24 0l-10-15h10l10 14z',a,ST(2.5))+E(16,-3,7,3.500,'#9fe0ff',ST(1.5))+'</g>';
function tf(a,id){
 const r=rng(id+a.s);let s='';const sea=(y,c='#2a7fb0')=>R(-60,y,320,260-y,c)+[0,1,2,3,4,5,6].map(i=>P('M'+(-40+i*42)+' '+(y+12+(i%3)*14)+'q8-5 16 0t16 0','none','stroke="#fff" stroke-opacity=".4" stroke-width="2.500"')).join('');
 switch(a.s){
  case 'tower':for(let i=0;i<13;i++){const x=-50+i*24,h=30+r()*50;s+=R(x,190-h,20,h+70,i%2?'#4f7ba4':'#41698f');for(let y=196-h;y<186;y+=9)s+=R(x+4,y,4,4,'#d8efff','opacity=".7"')+R(x+12,y,4,4,'#d8efff','opacity=".7"');}
   s+=P('M84 260V84l16-22 16 22v176z','#e8edf2',ST(4))+P('M100 62v198','none',ST(2.500,'#9fb2c4'))+R(78,80,44,12,'#1c5f9c',ST(3))+P('M100 62V22','none',ST(4))+C(100,22,6,'#ff4a3a',ST(2))+glow(id+'b',100,22,34,'#ff6a4a',.8);for(let y=100;y<250;y+=12)s+=R(89,y,7,6,'#5aa8dc')+R(104,y,7,6,'#5aa8dc');s+=mini(158,58,.7,-14);break;
  case 'wheel':s+=sea(168,'#3a3568')+P('M100 98L70 178M100 98l30 80','none',ST(7,'#2a2440'))+C(100,96,60,'none',ST(7,'#f4ead8'))+C(100,96,50,'none','stroke="#ff6bb5" stroke-width="2.500"');for(let i=0;i<12;i++){const x=100+Math.cos(i*.5236)*60,y=96+Math.sin(i*.5236)*60;s+=P('M100 96L'+x.toFixed(1)+' '+y.toFixed(1),'none','stroke="#f4ead8" stroke-width="2"')+R(x-7,y-2,14,13,['#ffd34a','#ff6b5a','#5ad0ff'][i%3],ST(2.5)+' rx="4"');}s+=C(100,96,9,'#ffd34a',ST(3));break;
  case 'bridge':s+=sea(150,'#3f3a70')+[[-30,110,.55],[80,122,.7]].map(([x,y,k])=>'<g opacity=".5" transform="translate('+x+' '+(y-46)+') scale('+k+')">'+P('M0 60H200M40 60V0M160 60V0M-20 60Q40-10 40 0Q100 90 160 0Q160-10 220 60','none',ST(6,'#1a1838'))+'</g>').join('');
   s+=P('M-60 128H260','none',ST(13,'#b8402e'))+P('M32 186V50M168 186V50','none',ST(13,'#d8553a'))+P('M-60 116Q20 90 32 54Q100 170 168 54Q180 90 260 116','none',ST(5,'#e8765a'));for(let i=0;i<9;i++){const x=48+i*13;s+=P('M'+x+' '+(54+(1-((x-100)/68)**2)*58).toFixed(1)+'V124','none','stroke="#e8765a" stroke-width="2"');}s+=mini(100,160,.8,-3,'#fff','#1c5f9c');break;
  case 'canyon':s+=R(-60,-60,320,320,'#8fd0f2')+C(150,38,16,'#fff4c0')+P('M-60 60L10 48l24 40 10 180H-60z','#b8562e')+P('M260 40l-80 14-16 44-20 170h116z','#c8663a');for(let i=0;i<7;i++)s+=P('M-60 '+(80+i*22)+'l'+(80+i*4)+' '+(-4+i%2*6)+'M260 '+(74+i*22)+'l-'+(84+i*3)+' '+(4-i%2*6),'none','stroke="'+(i%2?'#e89a5a':'#8a3a20')+'" stroke-width="6" opacity=".7"');
   s+=P('M26 200V104Q30 62 100 60T176 104V200H146V122Q140 92 100 92T56 122V200Z','#d8794a',ST(4,'#6a2a14'))+P('M34 100Q50 74 100 74T168 100','none','stroke="#f0b07a" stroke-width="6"')+P('M44 260Q80 210 104 190T96 260Z','#e8c088')+mini(102,134,.75,-8);break;
  case 'volcano':s+=sea(172,'#4a3a6a')+P('M-20 182L70 74q30-10 60 0l92 108z','#3a2a3a',ST(4))+P('M70 74q30-10 60 0l-14 12-10-6-10 12-12-8z','#ff7a3a',ST(3))+P('M98 90q-8 30-20 46M112 82q10 40 26 62','none','stroke="#ff8a3a" stroke-width="5"')+glow(id+'v',100,70,60,'#ff6a2a',.8)+[0,1,2,3].map(i=>C(104+i*13,52-i*22,13+i*5,'#6a5a72','opacity="'+(.75-i*.13)+'"')).join('')+mini(44,84,.55,-24);break;
  case 'light':s+=sea(160,'#3a3a6a')+P('M30 176q14-34 50-34h44q36 4 50 34z','#5a5060',ST(4))+P('M86 146l6-84h16l6 84z','#f4f0e6',ST(4))+P('M89 118l1.500-18h19l1.500 18zM87 142l1-10h24l1 10z','#d0402e')+R(88,46,24,18,'#ffe9a0',ST(3))+P('M84 46h32L100 30z','#d0402e',ST(3))+P('M112 54L260 14V100Z','#fff0b0','opacity=".45"')+P('M88 54L-60 30V84Z','#fff0b0','opacity=".25"')+glow(id+'l',100,55,40,'#fff0a0',.9);break;
  case 'island':s+=sea(96,'#25b0c4')+E(100,150,96,34,'#7fe0dc')+E(100,146,78,24,'#f6e4b4')+E(92,140,56,15,'#5cb860')+'<g transform="rotate(-9 110 148)">'+R(66,144,92,11,'#5a6068',ST(2))+P('M74 149.500h76','none','stroke="#fff" stroke-width="2" stroke-dasharray="8 6"')+'</g>';for(const [x,y]of [[56,134],[76,126],[128,130]])s+=P('M'+x+' '+y+'q4-16 0-30','none',ST(4,'#8a5a30'))+P('M'+x+' '+(y-30)+'q-18-8-22 6q12-6 22-4q14-10 24 4q-10-12-24-6z','#2f9a4a',ST(2));s+=mini(150,66,.7,12,'#eee7d4','#147778');break;
  case 'village':s+=P('M-60 170L20 60l40 50 50-76 60 80 30-30 60 70v80H-60z','#8fb4d0')+P('M110 34l-26 40 14-4 12 10 14-12 14 4zM20 60L2 84l14-2 10 8 12-10z','#fff')+R(-60,164,320,100,'#f4faff')+P('M-60 164q80-14 160 0t160 0v8h-320z','#fff');for(const [x,y,c]of [[34,150,'#8a4a32'],[84,160,'#a85a3a'],[132,148,'#74402c']])s+=R(x,y,34,26,c,ST(3))+P('M'+(x-7)+' '+(y+2)+'l24-24 24 24z','#fff',ST(3))+R(x+12,y+9,10,9,'#ffe08a',ST(2));s+=P('M64 60q18-26 36 0z','#ff6b5a',ST(3))+P('M64 60l16 26M100 60L84 86','none',ST(2))+R(74,84,16,14,'#c8954f',ST(3));break;
  case 'train':s+=P('M-60 140q100-30 320-6v130H-60z','#7cc36a')+R(-60,164,320,10,'#6a5a4a')+P('M-60 168h320','none','stroke="#3a3028" stroke-width="5" stroke-dasharray="4 10"');for(const [x,c]of [[-46,'#c8954f'],[16,'#3a7ad0'],[78,'#c8954f']])s+=R(x,126,56,30,c,ST(4)+' rx="3"')+C(x+14,160,7,'#2a2a30',ST(2))+C(x+42,160,7,'#2a2a30',ST(2));
   s+=R(140,116,26,40,'#b82e2e',ST(4)+' rx="3"')+R(146,122,14,12,'#9fe0ff',ST(2))+R(164,130,42,26,'#d0402e',ST(4)+' rx="5"')+R(188,112,10,20,'#2a2a30',ST(3))+C(156,160,8,'#2a2a30',ST(2))+C(190,160,8,'#2a2a30',ST(2))+[0,1,2].map(i=>C(184-i*20,100-i*12,9+i*3,'#fff','opacity=".7"')).join('');
   s+=P('M88 92q-12 6-10 22h26q2-16-10-22z','#f0dcb0',ST(3))+P('M84 92h14M91 86V62','none',ST(3))+E(91,122,26,5,'none','stroke="#ff4aa5" stroke-width="3"')+mini(66,48,.75,-4);break;
  case 'whale':s+=sea(130,'#1f78ac')+P('M34 172Q30 96 104 84Q150 78 170 98Q160 116 140 120Q112 176 74 186z','#2f4a6a',ST(4))+P('M168 98Q160 118 138 122Q120 160 84 182Q100 130 168 98z','#dfe9ef')+P('M150 104l-34 42M158 104l-34 44','none','stroke="#a8bccb" stroke-width="2"')+C(134,102,3.500,'#fff')+C(134,102,2,INK)+P('M96 132q-26 6-40-8q18-10 44-6z','#26405e',ST(3))+E(74,186,62,13,'#dff4ff','opacity=".9"')+[[20,164],[40,176],[118,176],[136,166],[8,180]].map(([x,y])=>C(x,y,6,'#fff','opacity=".9"')).join('')+mini(46,52,.6,10);break;
  case 'biscuit':s+=R(-60,150,320,110,'#c9a845')+[...Array(40)].map(()=>{const x=r()*320-60,y=152+r()*100;return P('M'+x.toFixed(0)+' '+y.toFixed(0)+'l2-12 2 12z','#e8c860');}).join('')+E(100,168,38,34,'#d89a52',ST(4))+E(100,176,20,22,'#f6e2c0')+P('M78 76q-26 4-22 44q16 0 26-20zM122 76q26 4 22 44q-16 0-26-20z','#a8662e',ST(4))+E(100,96,34,32,'#d89a52',ST(4))+E(100,110,19,15,'#f6e2c0')+E(100,102,7,5,INK)+eyes(87,113,90,4.500)+P('M100 107v6M90 114q10 8 20 0','none',ST(3))+P('M96 118q4 14 9 0z','#ff7a8a',ST(2))+R(74,126,52,9,'#d03a3a',ST(3)+' rx="4"')+R(94,132,13,12,'#3a4048',ST(2.5)+' rx="2"')+P('M107 134l12-10','none',ST(2.5))+[14,22,30].map(q=>P('M'+(120+q*.4)+' '+(122-q*.7)+'q'+q*.6+' '+q*.1+' '+q*.5+' '+q*.7,'none','stroke="#ff4aa5" stroke-width="3" fill="none"')).join('');break;
  case 'suspect':s+=P('M-60 178q60-40 130-20t190-10v120H-60z','#241f48')+mini(106,92,1.9,-8,'#e87a2a','#5a2a14')+P('M88 74l44-6','none',ST(6,'#2a1a14'))+C(30,150,30,'none','stroke="#ff4aa5" stroke-width="3" stroke-dasharray="8 6"')+mini(30,150,.42,-8);s+='<text x="112" y="100" font-size="17" font-weight="900" fill="#2a1408" font-family="sans-serif" transform="rotate(-8 112 100)">?</text>';break;
  case 'home':s+=C(150,120,34,'#ffe6a0')+P('M-60 150L10 96l40 34 44-50 60 62 40-24 66 40v60H-60z','#4a3a6a')+R(-60,152,320,110,'#2e2a4e')+P('M78 260L95 152h10l42 108z','#4a4a5c')+P('M100 156l12 100','none','stroke="#fff" stroke-width="4" stroke-dasharray="9 10"');for(let i=0;i<6;i++){const y=160+i*i*3.4,k=i*4.6;s+=C(92-k*.8,y,2.500+i*.5,'#ffd34a')+C(108+k*1.700,y,2.500+i*.5,'#ffd34a')+glow(id+'a'+i,92-k*.8,y,12,'#ffd34a',.6)+glow(id+'b'+i,108+k*1.700,y,12,'#ffd34a',.6);}s+=mini(84,90,1.25,14,'#f4f0e4','#b01c68');break;
  case 'moon':s+=glow(id+'m',100,92,120,'#dfe8ff',.5)+C(100,92,66,'#d8dce4',ST(4,'#8a90a0'))+[[74,70,15],[124,62,9],[112,112,18],[72,118,8],[142,98,8],[96,46,7],[54,92,6]].map(([x,y,q])=>C(x,y,q,'#b4bac6')+P('M'+(x-q)+' '+y+'a'+q+' '+q+' 0 0 1 '+q*2+' 0','none','stroke="#959cac" stroke-width="2.500"')).join('')+P('M100 26a66 66 0 0 1 0 132a86 86 0 0 0 0-132z','#5a6478','opacity=".45"')+'<g transform="translate(34 166) rotate(38) scale(.42)">'+P('M0-60q24 30 22 90H-22q-2-60 22-90z','#e6eaee',ST(5))+P('M-22 14l-22 32 22-10zM22 14l22 32-22-10z','#38c8f0',ST(5))+C(0,-14,9,'#38c8f0',ST(4))+P('M-12 32L0 92 12 32z','#ffb347')+'</g>';break;
 }
 return s;
}

// ---------- The Undercroft II ----------
function uc2(a,id){
 const c=a.c,d=shade(c,-.45),dk='#17121c',W='#fff4d8';let s=glow(id+'u',100,100,92,c,.5);
 const eye=(x,y,k=4,col=W)=>E(x,y,k,k*1.200,col),skull=(x,y,k=1,col='#efe4c4')=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+P('M-16 0q0-20 16-20t16 20q0 9-7 11v8H-9v-8q-7-2-7-11z',col,ST(3))+E(-6.500,-2,4.500,5.500,dk)+E(6.500,-2,4.500,5.500,dk)+P('M-3 11v7M3 11v7','none',ST(2))+'</g>',robe=(col,trim)=>P('M58 184q4-84 42-92q38 8 42 92z',col,ST(4))+P('M100 96v88','none',ST(3,shade(col,-.35)))+P('M70 98q-2-56 30-58t30 58q-14 14-30 14t-30-14z',col,ST(4))+P('M80 92q0-34 20-34t20 34q-8 12-20 12t-20-12z',dk)+(trim?P('M62 172h76','none','stroke="'+trim+'" stroke-width="5"'):'');
 switch(a.s){
  case 'choir':for(const [x,y,k]of [[52,72,.9],[148,72,.9],[40,116,.9],[160,116,.9],[64,152,.95],[136,152,.95],[100,168,.9],[100,40,.85]])s+=skull(x,y,k,shade('#efe4c4',-.12));s+=skull(100,100,2.300)+glow(id+'a',85,95,14,c,.9)+glow(id+'b',115,95,14,c,.9)+P('M60 24l10 14M140 24l-10 14','none',ST(4,c));break;
  case 'digger':s+=P('M46 178q0-80 54-86q54 6 54 86z','#5a4c42',ST(4))+P('M60 82q40-20 80 0l10 8H50z','#3a3028',ST(4))+P('M74 80q2-34 26-34t26 34z','#3a3028',ST(4))+E(100,94,20,17,'#d8ccb0',ST(3))+eye(92,93,3.500,dk)+eye(108,93,3.500,dk)+P('M156 40v120','none',ST(8,'#8a6440'))+P('M142 150h28v18q-4 22-14 26q-10-4-14-26z','#a8b0b8',ST(4))+C(148,118,9,'#d8ccb0',ST(3))+P('M20 186l8-36h20l8 36z','#6a4a30',ST(3))+P('M38 156v18M32 162h12','none',ST(3,'#d8ccb0'));break;
  case 'leviathan':s+=P('M36 186q-20-50 14-74t24-46q26-34 60-8q34 24 16 62q-14 30-44 26q-30 0-18 40z',c,ST(4))+P('M60 176q-10-34 16-54','none','stroke="'+shade(c,.45)+'" stroke-width="10" stroke-dasharray="4 6"')+P('M92 50l14-36 16 32z','#f1e2b0',ST(4))+P('M106 20v22M99 32h14','none',ST(3,'#b8862a'))+C(128,82,8,W,ST(3))+C(130,82,4,dk)+P('M146 104q-24 14-42 2l8 10 8-8 8 9 8-10 8 6z',W,ST(3))+P('M66 84q-26-10-30-30q26 0 40 14z',d,ST(3));break;
  case 'siren':for(const [x,y,q]of [[30,60,9],[170,70,11],[42,140,7],[160,142,8],[60,32,6],[144,28,8]])s+=C(x,y,q,'#dffaf4','fill-opacity=".25" '+ST(2.500,'#dffaf4'));s+=P('M76 104q-22 40 4 60q-26 6-34 26q40 4 54-22q14 26 54 22q-8-20-34-26q26-20 4-60z',c,ST(4))+P('M72 96q-2-56 28-58t28 58q-12 26-14 6H86q-2 20-14-6z','#1d4a5a',ST(4))+E(100,82,18,21,'#e8f4ec',ST(3))+P('M88 78q4-4 8 0M104 78q4-4 8 0','none',ST(2.5))+E(100,93,4.500,6,dk)+P('M80 42l8-18 12 12 12-12 8 18z','#9ccfc0',ST(3));break;
  case 'astrolabe':s+=C(100,102,66,'none',ST(13))+C(100,102,66,'none','stroke="'+c+'" stroke-width="7"')+[0,60,120].map((q,i)=>'<g transform="rotate('+(q+20)+' 100 102)">'+E(100,102,60,20,'none',ST(9))+E(100,102,60,20,'none','stroke="'+[c,'#dd902c','#f1e2b0'][i]+'" stroke-width="4.500"')+'</g>').join('')+[...Array(12)].map((_,i)=>R(98,33,4,8,dk,'transform="rotate('+i*30+' 100 102)"')).join('')+C(100,102,21,'#8c5a2b',ST(4))+C(100,102,14,W,ST(3))+C(100,102,7,'#c3203b')+C(158,72,7,'#5ab0ff',ST(3));break;
  case 'carillon':s+=P('M100-60V38','none','stroke="#6a5236" stroke-width="9" stroke-dasharray="12 5"')+P('M54 148q6-20 6-52q4-52 40-56q36 4 40 56q0 32 6 52z',c,ST(5))+P('M68 134q6-20 6-44','none',ST(6,shade(c,.45)))+R(46,146,108,13,'#8c5a2b',ST(4)+' rx="5"')+C(100,172,12,'#f4cc6e',ST(4))+E(84,100,8,10,dk)+E(116,100,8,10,dk)+C(84,101,3,'#ffd58a')+C(116,101,3,'#ffd58a')+P('M84 124q16-10 32 0','none',ST(4))+P('M28 84q-12 22 0 44M172 84q12 22 0 44','none','stroke="'+c+'" stroke-width="4"');break;
  case 'bloom':for(let i=0;i<9;i++)s+=E(100,52,17,34,i%2?c:shade(c,-.25),ST(3)+' transform="rotate('+i*40+' 100 100)"');s+=C(100,100,31,'#3a2a4a',ST(4))+C(90,96,6,'#d8ffb0')+C(110,96,6,'#d8ffb0')+C(90,96,2.500,dk)+C(110,96,2.500,dk)+P('M86 110q14 12 28 0','none',ST(3,'#d8ffb0'))+P('M100 160q-30 10-36 40M104 162q30 8 40 38','none',ST(6,'#3fae6a'))+[[38,40],[164,48],[30,150],[172,142]].map(([x,y])=>C(x,y,4,'#d8ffb0')+glow(id+'p'+x,x,y,14,'#d8ffb0',.6)).join('');break;
  case 'moth':s+=both2(k=>P('M100 104Q'+(100+k*30)+' 22 '+(100+k*84)+' 44Q'+(100+k*92)+' 92 '+(100+k*46)+' 108Q'+(100+k*80)+' 128 '+(100+k*56)+' 172Q'+(100+k*20)+' 160 100 118Z',c,ST(4))+C(100+k*56,72,14,'#6b3a9a',ST(3))+C(100+k*56,72,6,'#ffd58a')+C(100+k*44,140,8,'#6b3a9a',ST(2.5)))+E(100,116,11,40,'#4a2f66',ST(4))+C(100,74,14,'#4a2f66',ST(4))+both2(k=>P('M'+(100+k*5)+' 62q'+k*8+'-22 '+k*24+'-26','none',ST(3))+C(100+k*5,74,4,'#ffd58a'))+P('M86 60l4-14 10 8 10-8 4 14z','#ffd34a',ST(3));break;
  case 'kiln':s+=glow(id+'k',100,100,110,'#ff7a2a',.8)+[...Array(12)].map((_,i)=>P('M94 34l6-26 6 26z',i%2?'#ffb347':'#ff5d2e',ST(2.500,'#6b1131')+' transform="rotate('+i*30+' 100 82)"')).join('')+C(100,82,38,'#ffe08a',ST(4,'#6b1131'))+P('M50 188q4-66 50-70q46 4 50 70z','#4d1a1c',ST(4))+P('M84 124l-8 26 14 8-6 28M116 124l6 22-12 14 8 26','none','stroke="#ff8a3a" stroke-width="4"')+C(100,84,25,'#2a0d10',ST(3))+P('M86 80l12 5M114 80l-12 5','none',ST(4,'#ffb347'))+P('M88 98q12-8 24 0','none',ST(4,'#ffb347'));break;
  case 'forge':s+=P('M42 186q2-80 58-86q56 6 58 86z','#5a2420',ST(4))+P('M78 104h44l6 82H72z','#8a4a2a',ST(3))+E(100,78,24,27,'#c87a52',ST(4))+P('M76 86q24 56 48 0q0 34-24 46q-24-12-24-46z','#f4e4d0',ST(3))+eyes(91,109,74,4)+P('M80 62q20-10 40 0','none',ST(5,'#f4e4d0'))+P('M150 60v92','none',ST(8,'#8a6440'))+R(130,38,42,28,'#7a828c',ST(4)+' rx="4"')+P('M18 164h54l-8 12H52l4 14H30l4-14q-14 0-16-12z','#5a6470',ST(4))+glow(id+'f',46,160,30,'#ff8a3a',.9);break;
  case 'lamp':s+=robe('#6a4a2e',c)+eye(92,82,3.500,c)+eye(108,82,3.500,c)+P('M132 116l22-6','none',ST(8,'#6a4a2e'))+P('M154 60v44','none',ST(4,'#c9a25b'))+R(142,100,24,32,'#fff0b8',ST(4)+' rx="4"')+P('M140 100l14-12 14 12z','#c9a25b',ST(3))+P('M154 128q-9-10 0-22q9 12 0 22z','#ff9a3a')+glow(id+'l',154,116,54,c,.9);break;
  case 'tinker':s+=robe('#4b5a4a',c)+C(91,82,8,'#9fe0ff',ST(3,c))+C(109,82,8,'#9fe0ff',ST(3,c))+P('M136 176l26-62','none',ST(9,'#a8b0b8'))+P('M152 112q-2-20 14-22l-2 12 10 6 8-8q4 18-14 22z','#a8b0b8',ST(3))+[...Array(8)].map((_,i)=>R(41,122,8,10,c,ST(2)+' transform="rotate('+i*45+' 45 144)"')).join('')+C(45,144,15,c,ST(3))+C(45,144,6,dk);break;
  case 'penitent':s+=robe('#7b2f2a','#e2b04a')+eye(92,82,3.500,'#ffd58a')+eye(108,82,3.500,'#ffd58a')+P('M136 104Q168 70 164 118','none','stroke="#c9a25b" stroke-width="4" stroke-dasharray="6 3"')+C(164,138,18,'#d4ad5f',ST(4))+P('M150 134h28M152 142h24','none',ST(3))+glow(id+'i',164,138,34,'#ff9a50',.8)+C(170,104,8,'#fff','opacity=".35"')+C(160,86,11,'#fff','opacity=".22"');break;
  case 'thief':s+=robe('#2f3f66',c)+P('M78 88h44v11q-22 12-44 0z','#1a2440')+eye(92,80,4,W)+eye(108,80,4,W)+C(148,146,21,'#a8763e',ST(4))+P('M138 128h20l-4 8h-12z','#7a5228',ST(3))+['136 118','160 116','172 132'].map(q=>C(...q.split(' '),6,'#ffd34a',ST(2.5))).join('')+P('M34 120l20 34','none',ST(5,'#dfe6ee'))+P('M50 148l10-6','none',ST(5,'#c9a25b'));break;
  case 'wisp':s+=R(82,132,36,50,'#f4ead0',ST(4)+' rx="5"')+P('M82 142q8 14 12 2t12 4 12-6','none',ST(3,'#cbb98c'))+P('M100 34q40 44 26 78q-8 20-26 20t-26-20q-12-30 26-78z','#ff9a3a',ST(4))+P('M100 66q20 26 13 46q-4 12-13 12t-13-12q-6-18 13-46z','#fff0a8')+eyes(93,107,104,3.500)+P('M94 114l3 3 3-3 3 3 3-3','none',ST(2));break;
  case 'eel':s+=P('M22 158q36 14 48-22t46-34 44-34','none',ST(32))+P('M22 158q36 14 48-22t46-34 44-34','none','stroke="'+c+'" stroke-width="25" stroke-linecap="round" fill="none" opacity=".9"')+P('M30 154q30 6 42-26t44-34','none','stroke="#fff" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" opacity=".8"')+C(158,64,20,c,ST(3))+C(162,58,5,dk)+P('M174 70q-10 10-24 6l6-3 4 5 5-7z',W,ST(2))+P('M80 104q-4-24-24-26q4 20 14 32z',d,ST(3));break;
  case 'knight':s+=P('M66 182l6-72h56l6 72z','#5a7a84',ST(4))+P('M74 98q-4-56 26-58t26 58l-10 14H84z',c,ST(4))+P('M80 76h40v9H80z',dk)+eye(92,80,2.500,'#8ff0e0')+eye(108,80,2.500,'#8ff0e0')+P('M100 40v34','none',ST(3))+P('M100 40q26-26 34 6q-16-8-34-6z','#2f8a7a',ST(3))+P('M30 104h48v36q0 28-24 38q-24-10-24-38z','#3a6a78',ST(4))+P('M54 112v56M38 130h32','none',ST(4,'#9ccfc0'))+P('M150 34v118','none',ST(7,'#c8d4d8'))+P('M136 136h28','none',ST(6,'#d4ad5f'))+P('M76 118q-4 20 4 34M122 116q8 14 0 40','none',ST(4,'#3f9a63'));break;
  case 'golem':s+=P('M58 178l-4-44 16-12h60l16 12-4 44h-26l-4-22h-24l-4 22z','#3a2422',ST(4))+P('M50 122l12-52 38-18 38 18 12 52-20 20H70z','#4d2f2a',ST(4))+P('M42 84L14 104l4 46 24 6 10-36zM158 84l28 20-4 46-24 6-10-36z','#3a2422',ST(4))+P('M74 126l12-20-8-18M126 130l-10-24 12-14M100 146v-28M26 118l12 12M172 116l-12 14','none','stroke="'+c+'" stroke-width="5" fill="none"')+P('M80 78l16 6-14 6zM120 78l-16 6 14 6z','#ffe08a')+glow(id+'g',100,84,44,c,.7);break;
  case 'quarry':s+=P('M58 60l-34 6 26 12-30 14 36 2M54 128l-30 10 34 4','none','stroke="#fff0b0" stroke-width="4" opacity=".7"')+C(110,102,36,c,ST(4))+C(110,102,27,'none',ST(3,'#b8862a'))+eyes(104,122,96,5)+P('M102 112q10 8 20 0','none',ST(3))+P('M92 134l-14 26h-12M124 136l8 26h14','none',ST(6,'#b8862a'))+C(152,66,16,'#a8763e',ST(4))+P('M144 54h16','none',ST(5))+[[172,44],[180,74],[160,34]].map(([x,y])=>C(x,y,6,'#ffe98a',ST(2.5))).join('');break;
  case 'feather':s+=glow(id+'h',100,100,90,'#ff7a2a',.7)+P('M70 176Q58 74 142 28Q150 110 78 156z',c,ST(4))+P('M74 170Q88 96 138 36','none',ST(4,'#fff0b8'))+P('M84 138l26 2M90 118l32-2M98 98l32-6M108 78l28-8M80 128l-6-22M88 106l-2-24M100 84l4-20','none',ST(3,'#c3203b'))+P('M142 28q14-8 10-24q14 16 4 34zM66 100q-18-8-14-28q-14 22 2 40z','#ffd34a',ST(2.5));break;
 }
 return s;
}
function both2(f){return f(1)+f(-1);}

// ---------- Rustbound 2 ----------
function rb2(a,id){
 const c=a.c,d=shade(c,-.4);let s='';const base=R(44,160,112,14,'#4a4a54',ST(4)+' rx="4"');
 switch(a.s){
  case 'microbes':s+=P('M100 32l56 34v68l-56 34-56-34V66z','#bfeaff','fill-opacity=".35" '+ST(4,'#e8faff'))+P('M56 76l30 18M144 76l-34 12M100 40v22','none','stroke="#fff" stroke-width="3" opacity=".6"');for(const [x,y,q]of [[84,88,13],[116,82,10],[104,114,16],[76,122,9],[132,116,9]])s+=glow(id+'m'+x,x,y,q*2.300,'#6affc8',.7)+C(x,y,q,'#3fd6a6',ST(3))+C(x-q*.25,y-q*.2,q*.35,'#dffff2')+[0,1,2,3,4].map(i=>P('M'+(x+Math.cos(i*1.256)*q).toFixed(1)+' '+(y+Math.sin(i*1.256)*q).toFixed(1)+'l'+(Math.cos(i*1.256)*7).toFixed(1)+' '+(Math.sin(i*1.256)*7).toFixed(1),'none',ST(2.500,'#3fd6a6'))).join('');break;
  case 'geode':s+=P('M34 118q0-62 66-66t68 62q-4 58-68 58t-66-54z','#6a6068',ST(5))+E(102,114,48,42,'#3a1410',ST(4))+glow(id+'g',102,114,56,c,.9);for(let i=0;i<12;i++){const q=i*30;s+=P('M94 74l8 '+(20+i%3*7)+' 8-'+(20+i%3*7)+'z',i%2?c:'#ffc45a',ST(2,'#6a2008')+' transform="rotate('+q+' 102 114)"');}break;
  case 'pad':s+=base+R(146,42,10,122,'#8a8f98',ST(3))+P('M146 60l10 14M156 60l-10 14M146 90l10 14M156 90l-10 14M146 120l10 14M156 120l-10 14','none',ST(2))+P('M146 78h-26M146 116h-26','none',ST(5,'#8a8f98'))+P('M98 26q20 22 20 58v56H78V84q0-36 20-58z','#f4f0e8',ST(4))+P('M98 26q12 13 17 34H81q5-21 17-34z',c,ST(3))+C(98,82,8,'#9fe0ff',ST(3))+P('M78 112l-18 36 18-8zM118 112l18 36-18-8z',c,ST(3))+R(78,120,40,9,c)+[...Array(7)].map((_,i)=>C(30+i*23,176-(i%2)*7,14,'#e8d8c8','opacity=".85"')).join('');break;
  case 'magma':s+=E(100,172,64,14,'#ff5a1a')+glow(id+'g',100,168,80,c,.9)+P('M46 166L78 62h44l32 104','none',ST(9,'#5a5a66'))+P('M60 124h80','none',ST(6,'#5a5a66'))+R(74,48,52,28,'#d8a040',ST(4)+' rx="5"')+R(92,74,16,56,'#9aa0aa',ST(3))+P('M84 128h32l-16 42z',c,ST(4))+P('M90 138h20M94 150h12','none',ST(3))+[[56,140],[146,136],[70,108],[136,100]].map(([x,y])=>C(x,y,4,'#ffc45a')).join('');break;
  case 'fusion':s+=base+R(54,132,92,30,'#5a6270',ST(4)+' rx="5"')+glow(id+'g',100,92,84,'#9fdcff',.9)+E(100,92,62,30,'#5a6270',ST(5))+E(100,88,54,22,'#8f98a8',ST(3))+E(100,88,38,13,'#e8faff')+E(100,88,38,13,'none','stroke="'+c+'" stroke-width="5"')+[-54,-28,28,54].map(x=>R(95+x,68+Math.abs(x)*.14,11,42,'#c98a4a',ST(3)+' rx="4"')).join('')+C(100,87,8,'#fff')+glow(id+'h',100,87,26,'#fff',.9);break;
  case 'net':s+=P('M34 60L166 50 178 150 40 162z','#84b5ac','fill-opacity=".14" '+ST(5,'#dfe8e6'));for(let i=1;i<6;i++)s+=P('M'+(34+i*22)+' '+(60-i*1.700)+'q'+(8)+' 54 '+(i*1)+' '+(102-i*.4),'none','stroke="#dfe8e6" stroke-width="2"')+P('M'+(34+i)+' '+(60+i*17)+'q66 14 '+(134+i*2)+' -'+(10),'none','stroke="#dfe8e6" stroke-width="2"');s+=[[34,60],[166,50],[178,150],[40,162]].map(([x,y])=>R(x-9,y-9,18,18,c,ST(3)+' rx="4"')+C(x,y,3,'#ffd34a')).join('')+P('M80 84l24-12 24 12 8 26-20 22-30-2-14-20z','#8a7468',ST(4))+C(98,96,6,'#6a564c')+C(116,112,8,'#6a564c')+C(104,120,4,'#6a564c');break;
  case 'annihilate':s+=glow(id+'g',100,100,94,c,.9)+R(6,82,56,36,'#5a6270',ST(4)+' rx="6"')+R(138,82,56,36,'#5a6270',ST(4)+' rx="6"')+R(48,74,16,52,'#6fd8ff',ST(4)+' rx="4"')+R(136,74,16,52,c,ST(4)+' rx="4"')+P('M64 100h26','none','stroke="#6fd8ff" stroke-width="9"')+P('M136 100h-26','none','stroke="'+c+'" stroke-width="9"')+[...Array(12)].map((_,i)=>P('M96 74L100 '+(i%2?38:52)+'l4 '+(i%2?36:22)+'z',i%2?'#fff':'#ffd0ee','transform="rotate('+i*30+' 100 100)"')).join('')+C(100,100,19,'#fff')+glow(id+'h',100,100,46,'#fff',.9);break;
  case 'gate':s+=glow(id+'g',100,100,100,c,.7)+C(100,100,60,'#1a0a2a',ST(20))+C(100,100,60,'none','stroke="#cfd4dc" stroke-width="13"')+[44,34,24,14].map((q,i)=>E(100,100,q,q*.92,'none','stroke="'+['#7a4ad0',c,'#ffc0e8','#fff'][i]+'" stroke-width="6" stroke-dasharray="'+q*1.800+' '+q*.700+'" transform="rotate('+i*48+' 100 100)"')).join('')+C(100,100,7,'#fff')+[...Array(8)].map((_,i)=>R(94,32,12,16,i%2?c:'#5a6270',ST(3)+' rx="3" transform="rotate('+i*45+' 100 100)"')).join('')+'<g transform="translate(132 150) rotate(-40) scale(.34)">'+P('M0-60q24 30 22 90H-22q-2-60 22-90z','#f4f0e8',ST(7))+P('M-22 14l-22 32 22-10zM22 14l22 32-22-10z','#d04a3a',ST(7))+P('M-12 32L0 80 12 32z','#ffb347')+'</g>';break;
 }
 return s;
}

// ---------- Guanlong Rush ----------
function dino(a,id){
 const c=a.c,d=shade(c,-.35),l=shade(c,.35),k=a.c2;
 return glow(id+'d',110,96,90,k,.35)+P('M94 118Q44 116 2 82Q40 140 92 146z',c,ST(4))+P('M96 146l-20 22 14 16M124 142l22 14-6 24','none',ST(15))+P('M96 146l-20 22 14 16M124 142l22 14-6 24','none','stroke="'+d+'" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" fill="none"')+P('M82 184h20M132 182h20','none',ST(6,d))
  +P('M78 122q8-30 46-26q12-6 14-30l26 6q0 44-24 62q-24 20-50 10q-14-6-12-22z',c,ST(4))+P('M94 144q28 10 46-14','none','stroke="'+l+'" stroke-width="8" stroke-linecap="round"')+P('M132 76q-4-24 18-28q26-2 42 16q4 8-4 11l-28 4q-8 14-28-3z',c,ST(4))+P('M136 56q-16-30-34-32q22-6 40 8q-4-14 4-22q18 12 26 38z',k,ST(4))+C(156,60,6,'#fff',ST(2.5))+C(158,60,3,INK)+P('M162 76l26-4','none',ST(3))+P('M168 76l2 5 3-6 3 5 2-6','#fff',ST(1.500))
  +P('M134 116q14 2 20 14M154 130l8-2M154 130l2 8','none',ST(5,d))+P('M88 108l-4-14M66 122l-6-13M44 114l-7-11','none',ST(6,k))+P('M-30 96h40M-20 130h50M-40 160h60','none','stroke="#fff" stroke-width="4" opacity=".5"');
}
function runScene(a,id){
 const r=rng(id+a.s);let s='';const path=(c,e)=>P('M-10 260L84 112h32l94 148z',c)+P('M-10 260L84 112M210 260L116 112','none','stroke="'+e+'" stroke-width="7"'),amber=(x,y,k)=>P('M'+x+' '+(y-9*k)+'l'+7*k+' '+9*k+'-'+7*k+' '+9*k+'-'+7*k+'-'+9*k+'z','#ffbf39',ST(2,'#a85a10'));
 switch(a.s){
  case 'hoop':s+=glow(id+'h',100,84,80,'#ffd34a',.8)+C(100,84,52,'none',ST(19))+C(100,84,52,'none','stroke="#ffc62e" stroke-width="12"')+P('M62 58a46 46 0 0 1 34-22','none','stroke="#fff6c0" stroke-width="5" stroke-linecap="round"')+R(72,168,56,12,'#1fae9c',ST(4)+' rx="4"')+P('M88 160l12-12 12 12M88 146l12-12 12 12','none',ST(5,'#7dffe8'))+amber(100,84,1.300)+amber(72,120,.8)+amber(128,120,.8);break;
  case 'idol':s+=P('M48 184V78q0-34 52-34t52 34v106z','#8a8474',ST(5))+R(36,166,128,20,'#6e695c',ST(4)+' rx="3"')+P('M48 74q-18 2-18 24t18 24M152 74q18 2 18 24t-18 24','#8a8474',ST(5))+P('M64 84l30 8-4 14-26-4zM136 84l-30 8 4 14 26-4z','#2a2620',ST(3))+C(80,96,4,'#ffbf39')+C(120,96,4,'#ffbf39')+P('M100 98l-9 28h18z','#a49e8c',ST(3))+R(70,136,60,18,'#2a2620',ST(3)+' rx="3"')+P('M80 137v16M90 137v16M100 137v16M110 137v16M120 137v16','none',ST(4,'#c8c2ae'))+P('M112 44l-8 18 12 10-8 14M52 132l14 8-4 14','none',ST(3))+P('M50 62q16-24 44-18l-6 10q-20-2-30 14z','#4a9a4a');break;
  case 'jungle':s+=R(-60,-60,320,320,'#ffe8af')+C(100,60,30,'#fff8dc')+[...Array(10)].map((_,i)=>E(-50+i*34,92-Math.abs(i-4.500)*-8,28,50,i%2?'#1f8a5c':'#167050')).join('')+R(-60,112,320,150,'#249c95')+path('#c48e60','#e4b686')+R(24,54,18,92,'#a8987a',ST(3))+R(18,46,30,11,'#c4b492',ST(3))+R(160,74,18,72,'#a8987a',ST(3))+P('M-60-60h90q-10 70-26 100q-8-40-64-40zM260-60h-80q6 60 28 90q8-34 52-34z','#0f5a40')+[0,1,2,3].map(i=>amber(100,126+i*i*8+i*6,.6+i*.3)).join('');break;
  case 'frost':s+=R(-60,-60,320,320,'#c5eeff')+P('M-60 112L0 30l34 44 40-60 46 62 34-34 106 90z','#8fc4e4')+P('M74 14l-20 30 14-4 8 10 14-6zM0 30l-18 26 14-4 10 8 8-10z','#fff')+R(-60,112,320,150,'#e8f7ff')+path('#8cb4d1','#fff')+R(38,58,124,18,'#5485a4',ST(4)+' rx="4"')+R(40,70,12,76,'#5485a4',ST(3))+R(148,70,12,76,'#5485a4',ST(3))+[0,1,2,3,4,5].map(i=>P('M'+(58+i*15)+' 76l6 '+(20+i%2*12)+' 6-'+(20+i%2*12)+'z','#affaff',ST(2.500,'#4182b9'))).join('')+[...Array(24)].map(()=>C((r()*300-50).toFixed(0),(r()*260-40).toFixed(0),2.200,'#fff')).join('');break;
  case 'cinder':s+=R(-60,-60,320,320,'#ff9364')+glow(id+'l',100,110,130,'#fff0a0',.7)+P('M-60 112L10 34l30 30 20-10 40 58zM100 112l40-70 24 20 30-34 66 84z','#4a2a2e')+R(-60,112,320,150,'#ff4812')+[...Array(9)].map((_,i)=>P('M'+(-50+i*36)+' '+(130+i%3*34)+'q12-7 24 0','none','stroke="#ffc45a" stroke-width="5"')).join('')+path('#6e4841','#3a2224')+P('M40 176q60-16 118 0l10 18H28z','#ff5a1a',ST(4,'#3a1410'))+P('M48 184q14-22 24 0t24 0 24 0 24 0','none','stroke="#ffd34a" stroke-width="5"')+[...Array(16)].map(()=>C((r()*300-50).toFixed(0),(r()*170-40).toFixed(0),2.500,'#ffe08a')).join('');break;
 }
 return s;
}

// ---------- Assembly ----------
const BG={so2:'so2',bfs:'bfs',rb:'space',arc:'neon',dvd:'pond',ucr:'crypt',arch:'paper',tf:'sky'};
function bgFor(card){
 const k=card.art.k;
 if(card.pack==='rb'&&!card.art.bg)return k==='rbo'&&!['ship','station','anti','tunnel','part','dock'].includes(card.art.s)?'rust':'space';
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
  case 'plane':return plane(a,id);case 'tf':return tf(a,id);case 'uc2':return uc2(a,id);case 'rb2':return rb2(a,id);case 'dino':return dino(a,id);case 'run':return runScene(a,id);
 }
 return '';
}
/** Just the character from a card, with no background and its own padding. */
export function figureSVG(card){const id='tcf'+(++seq);return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-8 0 216 200" aria-hidden="true">${figure(card,id)}</svg>`;}
export {INK,R,C,P,E,ST,glow,eyes};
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
