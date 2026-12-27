// Gacha art: the first eighteen flagship pets (the rest are in pets-flagships.js), drawn part by part so each one has its own idle animation,
// plus the regular pets (the characters from the cards), the keyring and the capsules.
// Moving parts are <g class="pa pa-…"> groups; gacha.css animates them around the origin set here.
import {CARD} from './cards-model.js';
import {figureSVG,shade,INK,R,C,P,E,ST,glow} from './cards-art.js';
import {PET} from './gacha-model.js';
import {moreFlagships} from './pets-flagships.js';

let seq=0;
const G=(move,x,y,inner,d=0,t=0)=>`<g class="pa pa-${move}" style="transform-origin:${x}px ${y}px${d?`;animation-delay:${-d}s`:''}${t?`;animation-duration:${t}s`:''}">${inner}</g>`;
const at=(x,y,r,inner,k=1)=>`<g transform="translate(${x} ${y}) rotate(${r}) scale(${k})">${inner}</g>`;
const both=f=>f(1)+f(-1),L=ST(4),T=ST(3),each=(n,f)=>Array.from({length:n},(_,i)=>f(i)).join('');
const shadow=(rx=62,y=190)=>E(100,y,rx,8,'#000','opacity=".28" class="pa-shadow"');
const line=(d,c,w=3,x='')=>P(d,'none',`stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${x}`);
const grad=(id,a,b,x2=0,y2=1)=>`<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient>`;

const FLAGSHIPS={
 // Square Off 2's boss with everything bolted on: siege cannon, dish, missile rack, twin guns, thrusters and walker legs.
 'g-the-boss':id=>{const b='#4a6fa8',m='#2f4a78',l='#8ec5ee';return grad(id+'b','#ff7a78','#e23348')+shadow(66)
  +both(k=>G('step',100+k*30,150,R(100+k*30-9,146,18,28,b,L+' rx="4"')+R(100+k*34-19,170,38,16,m,L+' rx="5"')+R(100+k*34-19,170,38,5,'#ff8b7a','rx="2"')+C(100+k*30,150,7,'#ffe9c9',T),k>0?.9:0,1.8))
  +G('bob',100,150,
   both(k=>P(`M${100+k*48} 118l${k*20} 24h${-k*20}z`,l,L)+G('flame',100+k*56,144,P(`M${100+k*50} 144l${k*7} 24 ${k*7}-24z`,'#ffb347',T)+P(`M${100+k*54} 144l${k*3} 13 ${k*3}-13z`,'#fff3a0'),k>0?.1:0))
   +R(70,24,60,24,m,L+' rx="4"')+G('recoil',100,24,R(93,-6,14,32,b,L+' rx="3"')+R(89,-12,22,10,m,T+' rx="3"'))
   +G('sway',58,48,R(53,22,10,28,b,T)+P('M34 22a24 11 0 0 1 48 0z',l,L)+C(58,16,5,'#ff3b4e',T),.4)
   +each(3,i=>R(116+i*12,30-(i%2)*4,8,20,m,T+' rx="2"')+G('puff',120+i*12,22,C(120+i*12,20,6,'#fff4dd','opacity=".8"'),i*.5))
   +both(k=>G('recoil2',100+k*50,104,R(k>0?148:22,94,30,9,b,T+' rx="2"')+R(k>0?148:22,108,30,9,b,T+' rx="2"')+R(k>0?140:46,88,14,34,m,L+' rx="4"')+C(k>0?181:19,99,4,'#ffd34a')+C(k>0?181:19,113,4,'#ffd34a'),k>0?.6:0))
   +R(50,46,100,104,'url(#'+id+'b)','stroke="'+INK+'" stroke-width="5" rx="13"')+R(56,52,88,10,'#fff','opacity=".28" rx="5"')
   +R(57,57,86,44,'#ffd9c4',L+' rx="10"')+P('M61 86q39 12 78 0v5q0 7-8 7H69q-8 0-8-7z','#e9a48f','opacity=".7"')
   +both(k=>E(100+k*20,82,13,14,'#fff',T)+G('look',100,82,C(100+k*19,85,7.5,'#ff3b4e',T)+C(100+k*19,85,4,INK)+C(100+k*19-2.5,82,2,'#fff')))
   +line('M66 64l27 11',INK,8)+line('M134 64l-27 11',INK,8)+line('M128 58l-4 12M118 96l-4 10',INK,5)+line('M128 58l-4 12M118 96l-4 10','#ff9aa6',2.4)
   +R(66,112,68,26,m,L+' rx="6"')+each(4,i=>G('lamp',74+i*17,125,C(74.5+i*17,125,6,'#ffd34a',T),i*.35))
   +each(5,i=>C(62+i*19,144,2.6,'#ffd34a')));},

 // A walking fortress door with a lamp for a heart.
 'g-iron-warden':id=>grad(id+'a','#b9dcf5','#4a7ba6')+grad(id+'s','#e8f4ff','#7fa8c8')+shadow(68)+glow(id+'g',100,104,100,'#82b8df',.4)
  +G('bob',100,186,
   both(k=>R(100+k*24-14,150,28,36,'#35506e',L+' rx="5"')+R(100+k*26-18,176,36,12,'#22364d',L+' rx="4"'))
   +P('M54 78q46-26 92 0l8 60q-10 24-54 26q-44-2-54-26z','url(#'+id+'a)',L)+line('M100 70v92M56 112h88','#2d4a68',4)
   +each(6,i=>C([64,136,62,138,70,130][i],[88,88,130,130,148,148][i],4,'#ffe9a0',ST(2)))
   +C(100,112,23,'#22364d',L)+G('pulse',100,112,C(100,112,14,'#ffe9a0',T)+glow(id+'h',100,112,44,'#ffd76a',.9))
   +both(k=>P(`M${100+k*40} 70q${k*32}-14 ${k*42} 18q${-k*4} 18 ${-k*30} 18z`,'url(#'+id+'s)',L)+P(`M${100+k*58} 66l${k*6}-18 ${k*8} 22z`,'#ffe9a0',T))
   +G('nod',100,72,P('M70 70q-4-48 30-54q34 6 30 54l-12 10H82z','url(#'+id+'s)',L)+P('M76 50h48l-6 12H82z','#101c2b',T)+G('blinkslow',100,56,E(88,56,5,3.5,'#ffe27a')+E(112,56,5,3.5,'#ffe27a'))+line('M100 18v28M90 66v10M100 64v14M110 66v10','#35506e',4)+P('M100 16q-6-20 18-26q-2 14 12 16q-10 14-30 10z','#d4405a',L)))
  +G('sway',34,130,R(29,58,10,128,'#6a4a2e',T+' rx="3"')+P('M34 34l18 24-18 22-18-22z','#dcefff',L)+line('M34 40v34','#7fa8c8',3),.8,4.4)
  +G('bob',160,160,P('M136 96h52v38q-2 32-26 42q-24-10-26-42z','url(#'+id+'a)',L)+P('M146 106h32v28q-2 20-16 28q-14-8-16-28z','#22364d',T)+R(157,116,10,20,'#ffe9a0',ST(2)+' rx="5"')+C(162,120,6,'#ffe9a0',ST(2)),.3),

 // A duck in a raincoat of static, with a proper thunderhead parked on top.
 'g-storm-duck':id=>grad(id+'d','#ffe984','#f2ae2a')+grad(id+'c','#b9c8e8','#55628a')+shadow(56)
  +G('bob',100,186,line('M86 170v14h-10M112 170v14h10','#ff9a3a',6)+E(94,142,50,34,'url(#'+id+'d)',L)
   +G('wing',66,136,P('M52 128q-6 34 34 36q18-2 22-18q-26 2-56-18z','#f7c33a',L),0,1.6)+P('M46 132q-20-6-18-30q20 8 28 24z','#f7c33a',L)
   +line('M74 118l-8 12h12l-8 14','#5af0ff',4)+line('M112 150l-6 9h9l-5 10','#5af0ff',3.5)
   +G('nod',122,118,C(124,96,29,'url(#'+id+'d)',L)+P('M112 68q-6-14 4-18q0 8 8 8q0-10 10-10q-4 10 2 18z','#f7c33a',T)+P('M148 92q28 0 28 11q-8 9-30 5z','#ff9a3a',L)+line('M150 101q12 2 22 1','#c06010',2.5)+G('blink',130,90,E(130,90,6.5,8,INK)+C(128,87,2.5,'#fff'))+line('M120 78l14 5',INK,5)+C(116,104,6,'#ff8a5a','opacity=".5"')))
  +G('hover',104,34,G('flash',110,70,P('M104 54l-20 32h13l-9 26 30-36H104l12-22z','#ffe14a',T)+glow(id+'z',104,78,46,'#fff2a0',.8))+each(6,i=>G('rain',50+i*22,60,line(`M${50+i*22} 56l-4 12`,'#7fd8ff',4),i*.23))
   +P('M36 52q-20-2-18-20t24-16q4-24 32-24t36 16q32-8 38 14q22 2 18 18t-24 14z','url(#'+id+'c)',L)+P('M44 22q8-20 28-18M100 12q18-8 28 6','none',ST(4,'#e8f0ff'))+line('M76 28l14 6M128 28l-14 6',INK,5)+C(86,38,4,INK)+C(118,38,4,INK)+line('M94 46q8-6 16 0',INK,4)),

 // The moonship, engines lit, with the Moon it's aiming for.
 'g-apollo':id=>grad(id+'h','#ffffff','#a9bccb',1,0)+grad(id+'n','#8af0ff','#1fa3d6')+grad(id+'f','#fff6c0','#ff7a2a')+G('hover',158,34,C(158,36,27,'#dfe6ee',T)+C(150,28,6,'#b9c4d0')+C(168,42,8,'#b9c4d0')+C(156,50,4,'#b9c4d0'),1,6)
  +each(5,i=>G('streak',100,100,line(`M${26+i*38} ${20+i%2*30}v26`,'#fff',3,'opacity=".7"'),i*.31))
  +G('rocket',100,110,
   [[-30,146,.8],[30,146,.8],[0,152,1.25]].map(([x,y,k],i)=>G('flame',100+x,y,P(`M${100+x-11*k} ${y}q${11*k} ${70*k} ${22*k} 0z`,'url(#'+id+'f)')+P(`M${100+x-5*k} ${y}q${5*k} ${36*k} ${10*k} 0z`,'#fff'),i*.13)).join('')
   +both(k=>P(`M${100+k*16} 74l${k*54} 58v24l${-k*54}-14z`,'url(#'+id+'n)',L)+line(`M${100+k*24} 98l${k*40} 42`,'#dffaff',4)+R(100+k*30-10,112,20,36,'#dfe8ef',L+' rx="8"')+R(100+k*30-10,118,20,6,'#1fa3d6')+C(100+k*68,146,4,k>0?'#6aff9a':'#ff5a6a',ST(2)))
   +P('M100-4q30 34 26 104l6 50H68l6-50q-4-70 26-104z','url(#'+id+'h)',L)+P('M100-4q18 20 24 50H76q6-30 24-50z','url(#'+id+'n)',L)+line('M92 14q-8 14-9 24','#fff',4,'opacity=".8"')
   +E(100,68,12,15,'#0d2a63',L)+P('M92 66q3-10 9-9','none',ST(3,'#9fe8ff'))+G('blinkslow',100,70,C(96,72,2.6,'#ffe27a')+C(105,72,2.6,'#ffe27a'))
   +R(73,104,54,9,'#1fa3d6',T)+each(3,i=>G('lamp',88+i*12,124,C(88+i*12,124,3.6,'#ffd34a',ST(2)),i*.3))+line('M82 140h36','#8ba0b0',3)+P('M96 116l4-9 4 9z','#fff')),

 // A window of pure dark, two eyes, and far too many teeth.
 'g-smiler':id=>`<radialGradient id="${id}k"><stop offset="0" stop-color="#191527"/><stop offset=".72" stop-color="#08060f"/><stop offset="1" stop-color="#000"/></radialGradient>`+shadow(60)+glow(id+'q',100,96,112,'#b48aff',.45)
  +each(8,i=>G('writhe',100,104,line(`M${100+Math.cos(i*.785+.3)*54} ${104+Math.sin(i*.785+.3)*54}q${Math.cos(i*.785+1.2)*30} ${Math.sin(i*.785+1.2)*30} ${Math.cos(i*.785+.2)*44} ${Math.sin(i*.785+.2)*40}`,'#0b0814',15),i*.4))
  +G('breathe',100,186,P('M100 18q34-6 54 20q24 22 20 58q4 44-22 70q-24 20-52 18q-30 4-52-18q-26-24-22-70q-2-38 20-58q22-26 54-20z','url(#'+id+'k)','stroke="#3b2a5c" stroke-width="4"')
   +G('look',100,80,both(k=>G('blink',100+k*30,78,P(`M${100+k*48} 60q${-k*8} 32 ${-k*34} 26q${k*4}-22 ${k*34}-26z`,'#fffbe8')+glow(id+(k>0?'r':'l'),100+k*30,76,26,'#fff8d0',.55)+C(100+k*28,78,3.4,'#08060f'))))
   +G('grin',100,120,P('M44 104q56 34 112 0q-6 56-56 58q-50-2-56-58z','#fffbe8')+glow(id+'m',100,126,66,'#fff8d0',.35)+line('M48 122q52 30 104 0','#08060f',4)+each(9,i=>line(`M${56+i*11} ${112+Math.sin(i/8*3.14)*9}L${62+i*9.5} ${134+Math.sin(i/8*3.14)*25}`,'#08060f',3.2))))
  +each(3,i=>G('puff',60+i*40,30,C(60+i*40,26,5,'#1a1426'),i*.6)),

 // Cape, medal, fangs, and a bone where the bat should be.
 'g-count-barkula':id=>grad(id+'c','#c01838','#5a0618')+grad(id+'f','#a4aec0','#666f84')+shadow(62)
  +G('flutter',100,96,P('M100 92Q34 74 14 150q-4 20 4 36q18-14 30 0q16-14 30 0h44q14-14 30 0q12-14 30 0q8-16 4-36Q166 74 100 92z','#1a1022',L)+P('M100 98Q48 86 30 150q-2 14 0 22q14-8 24 4q12-10 24 2h44q12-12 24-2q10-12 24-4q2-8 0-22Q152 86 100 98z','url(#'+id+'c)'))
  +G('bob',100,186,both(k=>R(100+k*18-10,154,20,30,'url(#'+id+'f)',L+' rx="8"'))+P('M66 120q34-22 68 0l6 40q-40 18-80 0z','#23182e',L)+P('M88 112h24l-4 44H92z','#fff4e6',T)+P('M100 118l-14-8v16zM100 118l14-8v16z','#e23352',T)+C(100,140,7,'#ffd34a',T)+C(100,140,3,'#e23352')
   +both(k=>G('sway',100+k*34,124,line(`M${100+k*36} 126q${k*18} 6 ${k*12} 26`,INK,17)+line(`M${100+k*36} 126q${k*18} 6 ${k*12} 26`,'#23182e',11)+C(100+k*48,154,8,'url(#'+id+'f)',T),k>0?.5:0))
   +P('M62 104L46 66q28 6 40 26zM138 104l16-38q-28 6-40 26z','url(#'+id+'c)',L)
   +G('nod',100,110,both(k=>G('ear',100+k*24,54,P(`M${100+k*14} 48L${100+k*44} 8q${k*4} 34 ${-k*8} 54z`,'url(#'+id+'f)',L)+P(`M${100+k*24} 46l${k*14}-22q${k*2} 18 ${-k*4} 28z`,'#e58a9c'),k>0?.7:0))
    +P('M62 74q0-38 38-38t38 38q-2 34-38 38q-36-4-38-38z','url(#'+id+'f)',L)+P('M66 60q14-26 34-6q20-20 34 6q-10-34-34-34t-34 34z','#17111f',T)+P('M100 46l-9 18h18z','#17111f')
    +both(k=>G('blink',100+k*16,72,E(100+k*16,72,8,9,'#ffe9e0',T)+C(100+k*15,74,4.4,'#e2183a')+C(100+k*15-1.5,72,1.5,'#fff')))+line('M74 60l18 6M126 60l-18 6',INK,5)
    +E(100,92,19,13,'#d3dae6',T)+E(100,85,7,5,INK)+line('M100 90v5M88 97q12 8 24 0',INK,3)+P('M89 98l4 12 5-9zM111 98l-4 12-5-9z','#fff',ST(2))))
  +both(k=>G('orbit',100+k*72,36,P(`M${100+k*72} 34q-8-14-22-8q6 4 4 12q8-4 12 2l6 5 6-5q4-6 12-2q-2-8 4-12q-14-6-22 8z`,'#2a1838',T)+C(100+k*72-3,37,1.6,'#ff4a5a')+C(100+k*72+3,37,1.6,'#ff4a5a'),k>0?1.1:0)),

 // Mitred sea serpent, mid-sermon.
 'g-leviathan-bishop':id=>grad(id+'b','#5fe6d2','#157a80')+grad(id+'m','#fff7d6','#e2b752')+glow(id+'q',100,110,108,'#2fd0c6',.4)
  +G('tail',44,176,P('M36 176Q-8 160 12 118q4 12 16 10q-4-20 14-26q-4 40 20 56z','url(#'+id+'b)',L)+line('M18 128q4 20 22 32','#0f5a62',3))
  +G('breathe',100,190,P('M30 190q-14-46 26-64q28-12 24-40q-2-40 36-46q46-4 50 34q2 36-34 42q-18 4-14 24q6 28 32 50z','url(#'+id+'b)',L)+P('M56 190q-12-36 22-52q30-14 28-40','none','stroke="#d9fff2" stroke-width="16" stroke-linecap="butt" opacity=".55"')+each(6,i=>line(['M48 176h20','M50 160l18 6','M60 146l14 10','M78 134l8 14','M92 118l14 8','M96 102h16'][i],'#157a80',3))
   +each(4,i=>P(['M34 158l-20-8 16-12z','M44 130l-16-14 20-4z','M66 116l-10-20 20 4z','M80 88l-20-8 18-12z'][i],'#ffb95a',T))
   +P('M112 110l-14 38 22 34 20-30-8-40z','url(#'+id+'m)',L)+line('M118 124v40M106 142h24','#b8482a',5))
  +G('nod',112,96,P('M88 60q18-34 54-24q22 4 40 26q8 10-4 16l-34 8q-40 12-56-26z','url(#'+id+'b)',L)+G('jaw',122,88,P('M116 86q20 10 52-2q-2 20-24 22q-22 0-28-20z','#0f6670',L)+P('M124 92l4 8 6-6 5 8 6-8 5 7 6-9','#fff',ST(2)))+P('M124 86l4 9 6-10 5 10 6-11 5 9 7-10z','#fff',ST(2))+P('M92 74q-24-4-30-24q24-2 36 10z','#ffb95a',T)
    +G('blink',138,58,E(138,58,10,11,'#fff8d8',T)+C(141,60,5,INK)+C(139,57,1.8,'#fff'))+line('M126 44l20 4',INK,5)+C(174,66,2.6,INK)
    +P('M92 42q-6-34 18-56q32 14 34 46q-24-10-52 10z','url(#'+id+'m)',L)+line('M114 0v26M104 11h20','#d4405a',6)+P('M92 42q26-20 52-10l1 9q-26-8-52 10z','#d4405a',T))
  +G('sway',176,150,line('M176 190V96',INK,11)+line('M176 190V96','#e2b752',6)+line('M176 96q-2-24 14-22t6 22q-8 4-10-4',INK,11)+line('M176 96q-2-24 14-22t6 22q-8 4-10-4','#e2b752',6),0,4)
  +each(5,i=>G('bubble',20+i*36,150,C(20+i*36,150,4+i%3*2,'#dffaf4','fill-opacity=".25" stroke="#dffaf4" stroke-width="2"'),i*.7)),

 // Deep Signal's Hunter: an anglerfish with its lure turned all the way up.
 'g-hunter':id=>grad(id+'b','#54405f','#1c1226')+glow(id+'q',150,52,96,'#ff6b6b',.6)
  +G('hover',100,110,G('tail',40,116,P('M44 112L4 78q2 20 12 34q-12 14-12 36l42-24z','#4a3252',L)+line('M38 114l-24-16M38 120l-24 12','#8a5a80',3),0,1.2)
   +P('M36 116q8-54 74-56q58 2 72 48l-26 8 26 14q-16 44-72 44q-64-2-74-58z','url(#'+id+'b)',L)+P('M58 76q18-34 54-26l-4 14q-28-2-44 18z','#6a4a70',L)+line('M72 70l-2-8M86 60l-2-8M100 56l0-8','#a06a90',3)
   +P('M184 104q-42-4-60 16q18 22 58 14l-8 18q-32 14-62-6q-18-14-16-30q8-26 42-32q32-2 46 20z','#0e0714',T)+P('M124 98l5 20 8-23 6 21 8-23 6 20 8-19 5 15 7-13','#fff8e0',ST(2))+G('jaw',118,138,P('M116 142l8-18 6 23 9-20 6 21 9-20 6 18 9-17 6 12','#fff8e0',ST(2)),0,2.6)
   +G('blinkslow',100,92,C(98,92,14,'#ffea4a',L)+E(100,92,4,10,INK)+C(95,87,3,'#fff'))+line('M80 74q18-4 32 8',INK,6)
   +G('wing',80,140,P('M88 130q-32 8-34 34q24 4 42-18z','#6a4a70',L)+line('M80 142l-14 14','#a06a90',3),0,1.4)+each(6,i=>G('lamp',50+i*11,152,C(52+i*12,146+Math.sin(i)*8,3,'#ff8a8a'),i*.28))
   +G('lure',104,58,line('M104 56Q92 4 148 18',INK,9)+line('M104 56Q92 4 148 18','#7a5a80',4.5)+G('pulse',152,28,C(152,30,14,'#ffb0a0',L)+C(148,26,5,'#fff')+glow(id+'l',152,30,44,'#ff7a6a',.95))))
  +each(5,i=>G('bubble',150-i*26,60,C(176-i*30,90,3+i%3*2,'none','stroke="#ffd0d0" stroke-width="2" opacity=".7"'),i*.8)),

 // Rustbound Legacy's explorer, on a small moon of their own.
 'g-astronaut':id=>grad(id+'s','#ffffff','#b4c2d6')+grad(id+'v','#ffcf6a','#c2502a')+grad(id+'p','#d86a3a','#7a2c1a')
  +P('M-4 200q104-52 208 0z','url(#'+id+'p)',L)+E(50,186,12,4,'#6a2414')+E(152,188,16,4,'#6a2414')+E(106,180,9,3,'#6a2414')
  +G('sway',164,176,line('M164 178V74',INK,8)+line('M164 178V74','#dfe6ee',4)+G('flutter2',164,86,P('M164 74q18-8 34 0v26q-16-8-34 0z','#ff7a3a',L)+C(181,87,6,'#ffe27a',ST(2))),.3,5)
  +G('float',100,120,R(64,82,72,62,'#8a98ae',L+' rx="14"')+R(58,92,12,36,'#ff7a3a',L+' rx="5"')+R(130,92,12,36,'#ff7a3a',L+' rx="5"')
   +both(k=>P(`M${100+k*4} 136l${k*2} 34h${k*26}l${-k*2}-36z`,'url(#'+id+'s)',L)+R(k>0?104:62,166,34,14,'#ff7a3a',L+' rx="6"'))
   +R(70,80,60,66,'url(#'+id+'s)',L+' rx="18"')+R(82,102,36,24,'#33415a',T+' rx="5"')+G('lamp',90,110,C(91,110,3.6,'#ff5a6a'))+G('lamp',101,110,C(101,110,3.6,'#ffe27a'),.4)+G('lamp',111,110,C(110,110,3.6,'#6aff9a'),.8)+R(87,117,26,4,'#8ec5ee','rx="2"')
   +P('M72 96q-24 6-26 34','none',ST(21))+P('M72 96q-24 6-26 34','none',ST(14,'#dfe7f1'))+C(45,134,9,'#ff7a3a',L)
   +G('wave',132,96,P('M128 96q26-4 32-36','none',ST(21))+P('M128 96q26-4 32-36','none',ST(14,'#dfe7f1'))+C(161,54,10,'#ff7a3a',L)+line('M161 46v-8M168 48l5-6','#ff7a3a',6))
   +C(100,50,37,'url(#'+id+'s)',L)+P('M70 50q0-24 30-24t30 24q0 24-30 26q-30-2-30-26z','url(#'+id+'v)',L)+P('M80 38q8-8 18-8M76 50v-4','none',ST(5,'#fff'))+G('blink',100,54,E(91,56,4,6,INK)+E(110,56,4,6,INK))+line('M95 66q5 4 11 0',INK,3)+R(126,42,12,18,'#ff7a3a',T+' rx="4"')+line('M132 42V18','#8a98ae',4)+G('pulse',132,16,C(132,15,5,'#ff5a6a',T)))
  +each(5,i=>G('twinkle',20+i*40,20,P(`M${16+i*42} ${i%2*30+4}l3 7 7 3-7 3-3 7-3-7-7-3 7-3z`,'#fff'),i*.5)),

 // An event horizon with good manners and small round eyes.
 'g-black-hole':id=>`<radialGradient id="${id}d"><stop offset=".3" stop-color="#fff6d8"/><stop offset=".5" stop-color="#ffb35a"/><stop offset=".75" stop-color="#e0459a"/><stop offset="1" stop-color="#6a2ae0" stop-opacity="0"/></radialGradient>`+glow(id+'q',100,100,116,'#a05aff',.6)
  +G('hover',100,100,at(100,100,-16,G('disk',0,0,E(0,0,102,34,'url(#'+id+'d)'))+line('M-92 0q92-46 184 0','#fff6d8',4,'opacity=".8"'))
   +C(100,100,55,'none','stroke="#ffcf8a" stroke-width="5" opacity=".9"')+C(100,100,60,'none','stroke="#e0459a" stroke-width="4" opacity=".6"')+C(100,100,51,'#07040f',L)+G('spin',100,100,line('M66 78a40 40 0 0 1 30-18M134 122a40 40 0 0 1-30 18','#5a3aa0',5)+line('M70 126a40 40 0 0 1-8-20','#3a2470',4),0,9)
   +G('look',100,96,both(k=>G('blink',100+k*18,96,E(100+k*18,96,10,13,'#fff')+C(100+k*18+2,98,6,'#5a2ae0')+C(100+k*18+2,98,3,'#07040f')+C(100+k*18-1,93,2.6,'#fff'))))+line('M90 120q10 9 20 0','#fff',4)+both(k=>E(100+k*32,114,6,3.4,'#ff6ab0','opacity=".8"'))
   +at(100,100,-16,`<clipPath id="${id}c"><rect x="-110" y="8" width="220" height="60"/></clipPath><g clip-path="url(#${id}c)">`+G('disk',0,0,E(0,6,102,30,'none','stroke="#ffb35a" stroke-width="13"')+E(0,6,102,30,'none','stroke="#fff6d8" stroke-width="4"')+E(0,6,88,22,'none','stroke="#e0459a" stroke-width="6" opacity=".8"'))+'</g>'))
  +each(4,i=>G('infall',100,100,at(100,100,i*90+20,at(94,0,i*40,P('M0-7l6 5-2 8-8 1-4-7z',['#c9b8ff','#ffd08a','#8af0ff','#ff9ac8'][i],ST(2.5)))),i*1.25)),

 // The Kiln Saint, halo at full burn.
 'g-kiln-saint':id=>grad(id+'r','#8a2a24','#2e0c10')+glow(id+'q',100,84,118,'#ff7a2a',.8)
  +G('spin',100,74,each(12,i=>P('M92 24l8-34 8 34z',i%2?'#ffc04a':'#ff5d2e',ST(3,'#6b1131')+` transform="rotate(${i*30} 100 74)"`)),0,22)+G('spinback',100,74,each(12,i=>C(100,28,3.4,'#fff3b0',`transform="rotate(${i*30+15} 100 74)"`)),0,14)
  +shadow(58)+G('breathe',100,190,P('M42 190q0-68 58-74q58 6 58 74z','url(#'+id+'r)',L)+P('M84 124l-10 24 14 10-8 30M116 124l8 22-14 14 10 28','none',ST(9,'#ff5d2e'))+P('M84 124l-10 24 14 10-8 30M116 124l8 22-14 14 10 28','none',ST(4,'#ffe08a'))
   +both(k=>G('sway',100+k*40,136,P(`M${100+k*34} 134q${k*34} 6 ${k*22}-30`,'none',ST(19))+P(`M${100+k*34} 134q${k*34} 6 ${k*22}-30`,'none',ST(12,'#7a2420'))+G('flame',100+k*56,102,P(`M${100+k*56-12} 102q-2-20 12-34q14 14 12 34q-12 8-24 0z`,'#ff7a2a',T)+P(`M${100+k*56-6} 101q0-10 6-17q6 7 6 17z`,'#ffe9a0'),k>0?.2:0),k>0?.8:0,3.4)))
  +G('nod',100,110,C(100,74,40,'#ffd97a',L)+C(100,74,33,'#fff0b8')+C(100,76,28,'#2a0d10',L)+G('blinkslow',100,72,line('M84 68l14 7M116 68l-14 7','#ffb347',6)+C(91,78,3.6,'#fff3b0')+C(109,78,3.6,'#fff3b0'))+line('M88 92q12-8 24 0','#ffb347',5)+G('flame',100,36,P('M88 38q-2-22 12-36q14 14 12 36q-12 6-24 0z','#ff9a3a',T)+P('M94 38q0-12 6-19q6 7 6 19z','#fff6c8')))
  +each(6,i=>G('ember',30+i*28,150,C(30+i*28,150,3+i%2,'#ffc04a'),i*.45)),

 // Helios itself: corona, flares and a very sunny disposition.
 'g-helios':id=>`<radialGradient id="${id}b" cx=".38" cy=".34"><stop offset="0" stop-color="#fffbe0"/><stop offset=".5" stop-color="#ffd55a"/><stop offset="1" stop-color="#ff8a2a"/></radialGradient>`+glow(id+'q',100,100,122,'#ffb03a',.85)
  +G('spin',100,100,each(8,i=>P('M84 34q16-54 32 0q-16-10-32 0z','#ff9a3a',ST(3,'#a83a10')+` transform="rotate(${i*45} 100 100)"`)),0,26)+G('spinback',100,100,each(8,i=>P('M90 38q10-34 20 0q-10-7-20 0z','#ffe27a',ST(2.5,'#c86a10')+` transform="rotate(${i*45+22.5} 100 100)"`)),0,18)
  +G('breathe',100,100,C(100,100,62,'url(#'+id+'b)',ST(4,'#a83a10'))+G('spin',100,100,line('M58 82q14-20 34-24M140 124q-10 18-30 24M52 108q2 14 10 24','#ffb03a',6)+line('M130 62q12 8 18 22','#fff6c0',5),0,30)
   +both(k=>G('blink',100+k*21,94,E(100+k*21,94,9,12,'#5a1c08')+C(100+k*21-3,89,3.6,'#fff')+C(100+k*21+3,98,1.8,'#fff')))+both(k=>E(100+k*38,112,9,5.5,'#ff6a3a','opacity=".65"'))+P('M84 112q16 20 32 0q-16 5-32 0z','#5a1c08',ST(3,'#5a1c08'))+P('M92 119q8 5 16 0q-8-3-16 0z','#ff7a5a'))
  +G('flare',150,46,P('M142 56q2-44 38-34q-22 6-20 42z','#ff7a2a',ST(3,'#a83a10')),0)+G('flare',50,154,P('M58 146q-2 42-36 34q20-8 18-42z','#ff7a2a',ST(3,'#a83a10')),1.6)
  +G('orbit2',100,100,C(192,100,8,'#6ac8ff',T)+C(189,97,2.4,'#fff'),0),

 // The giant snow dog, breath visible.
 'g-frostfang':id=>grad(id+'f','#ffffff','#a9cdea')+grad(id+'i','#e0fbff','#58b8ea')+shadow(72)+glow(id+'q',100,100,104,'#9fe4ff',.4)
  +G('tail',46,132,P('M50 146q-52-6-44-58q10 16 22 14q-4-16 8-24q4 32 32 42z','url(#'+id+'f)',L)+line('M18 106q8 18 26 26','#8ab8dc',4),0,1.1)
  +G('breathe',100,188,both(k=>R(100+k*28-13,146,26,40,'url(#'+id+'f)',L+' rx="9"')+line(`M${100+k*28-4} 180v5M${100+k*28+4} 180v5`,'#6a9ac0',3))+P('M40 140q-2-48 60-50q62 2 60 50q-8 34-60 34t-60-34z','url(#'+id+'f)',L)+P('M66 112l10 12 10-10 14 14 14-14 10 10 10-12q6 40-34 50q-40-10-34-50z','#fff',T)
   +each(4,i=>P([ 'M48 104l-14-26 24 14z','M66 94L58 62l22 24z','M152 104l14-26-24 14z','M134 94l8-32-22 24z'][i],'url(#'+id+'i)',T)))
  +G('nod',100,120,both(k=>G('ear',100+k*28,46,P(`M${100+k*14} 44L${100+k*42} 4q${k*10} 26 ${-k*4} 54z`,'url(#'+id+'f)',L)+P(`M${100+k*25} 42l${k*13}-20q${k*4} 14 ${-k*2} 28z`,'#f0a6b8'),k>0?1:0))
   +P('M54 78q-2-46 46-46t46 46l12 10-14 4 4 14-16-2q-12 18-32 18t-32-18l-16 2 4-14-14-4z','url(#'+id+'f)',L)+P('M100 34q-12 22-6 36q6-6 12 0q6-14-6-36z','#6aa2d0')
   +both(k=>G('blink',100+k*20,74,E(100+k*20,75,8.5,10,'#dff8ff',T)+C(100+k*19,77,5,'#1f8ad0')+C(100+k*19-2,74,2,'#fff'))+line(`M${100+k*32} 58l${-k*20} 7`,INK,5))
   +E(100,96,22,15,'#fff',T)+E(100,88,9,6.5,INK)+C(97,86,2,'#fff')+line('M100 94v5M86 101q14 9 28 0',INK,3)+P('M88 103l4 13 5-10zM112 103l-4 13-5-10z','url(#'+id+'i)',ST(2))
   +P('M74 38l4-26 14 16 8-24 8 24 14-16 4 26q-26-12-52 0z','url(#'+id+'i)',L)+C(100,28,4,'#fff'))
  +G('puff',126,108,E(132,112,12,7,'#e6fbff','opacity=".8"')+E(144,108,8,5,'#e6fbff','opacity=".7"'))+each(7,i=>G('snow',10+i*30,0,line(`M${6+i*31} 0v10M${1+i*31} 5h10`,'#fff',2.5),i*.55)),

 // The Singularity skin: starlight scales and a crest that bends the light.
 'g-singularity':id=>grad(id+'b','#8a62f0','#33186e')+grad(id+'c','#ff6a9a','#c0124a')+shadow(60)+glow(id+'q',104,96,108,'#fa365a',.4)
  +each(4,i=>G('streak2',0,100,line(`M${-10+i*8} ${84+i*24}h${34+i*6}`,'#ffb0d0',4,'opacity=".7"'),i*.2))
  +G('dash',100,150,G('tail',84,128,P('M90 112Q40 116-4 78Q26 146 92 148z','url(#'+id+'b)',L)+each(4,i=>P(`M${24+i*17} ${96+i*6}l-2-15 14 12z`,'url(#'+id+'c)',T)),0,.9)
   +G('legb',122,138,line('M120 138l26 14-10 28h14',INK,17)+line('M120 138l26 14-10 28h14','#4a2a92',9))+G('lega',96,142,line('M98 140l-24 20 14 22h12',INK,18)+line('M98 140l-24 20 14 22h12','#6a43c4',10))
   +P('M74 122q8-34 46-30q14-6 14-34l30 4q2 52-26 72q-26 20-52 10q-14-6-12-22z','url(#'+id+'b)',L)+line('M92 144q30 8 48-20','#c9b0ff',7)+each(7,i=>G('twinkle',90,120,C([88,104,120,112,98,136,130][i],[122,112,124,138,132,104,84][i],2.2,'#fff'),i*.33))
   +G('wing',138,112,line('M136 114q16 2 22 16M158 130l9-2M158 130l1 9',INK,9)+line('M136 114q16 2 22 16M158 130l9-2M158 130l1 9','#8a62f0',4.5),0,.7)
   +G('nod',146,80,G('crest',142,50,P('M134 56Q118 16 92 8q32-10 52 10q-2-22 10-30q24 18 28 58z','url(#'+id+'c)',L)+line('M136 46q-8-20-22-28M156 40q2-16 0-28','#ffc0d4',4))
    +P('M128 74q-4-28 22-32q32-2 48 18q4 8-4 12l-32 6q-10 14-34-4z','url(#'+id+'b)',L)+G('jaw',160,76,P('M150 80q20 8 42-6q-8 18-26 18q-12 0-16-12z','#4a2a92',T),0,1.4)+P('M166 76l3 6 4-7 3 6 4-7 3 5 3-7','#fff',ST(1.5))+G('blink',156,57,C(156,57,8,'#fff',T)+C(159,58,4,'#fa365a')+C(158,56,1.5,'#fff'))+line('M146 45l18 5',INK,4.5)+C(188,62,2,INK)))
  +each(4,i=>G('twinkle',150,20,P(`M${[84,120,196,186][i]} ${[34,2,22,106][i]}l3 7 7 3-7 3-3 7-3-7-7-3 7-3z`,'#ffd0e4'),i*.5)),

 // Dr. Woofenstein's machine, pilot included.
 'g-mutt-mech':id=>grad(id+'m','#c9d4e2','#66748c')+grad(id+'r','#ff7a6a','#b8202e')+shadow(76)
  +both(k=>G('step',100+k*34,150,line(`M${100+k*30} 142l${k*14} 22`,INK,20)+line(`M${100+k*30} 142l${k*14} 22`,'#66748c',12)+P(`M${100+k*44-24} 188l6-20h36l6 20z`,'url(#'+id+'r)',L)+C(100+k*34,148,8,'#ffd34a',T),k>0?1:0,2))
  +G('bob',100,170,both(k=>G('recoil2',100+k*58,104,R(k>0?142:14,84,44,40,'url(#'+id+'m)',L+' rx="9"')+R(k>0?142:14,92,44,7,'#ffd34a',T)+[0,1].map(j=>R((k>0?150:22)+j*16,118,12,24,'#33415a',T+' rx="3"')).join('')+G('lamp',100+k*64,132,C((k>0?156:28),142,4,'#ff5a4a')+C((k>0?172:44),142,4,'#ff5a4a'),k>0?.4:0),k>0?.8:0)
    +P(`M${100+k*34} 82l${k*10}-34 ${k*28}-4 ${k*4} 40z`,'url(#'+id+'r)',L)+[0,1].map(j=>P(`M${100+k*(50+j*13)-5} 46l5-14 5 14z`,'#fff',T)).join(''))
   +R(50,74,100,84,'url(#'+id+'m)','stroke="'+INK+'" stroke-width="5" rx="16"')+R(60,118,80,30,'#33415a',L+' rx="8"')+line('M70 126v14M82 126v14M94 126v14M106 126v14M118 126v14M130 126v14','#ffb03a',5)+G('pulse',100,134,glow(id+'g',100,134,40,'#ff8a3a',.6))+each(4,i=>C([58,142,58,142][i],[82,82,150,150][i],3,INK))
   +P('M44 90L28 78l18-6zM156 90l16-12-18-6z','#ffd34a',T)
   +P('M58 86q-4-58 42-58t42 58z','#a8ecff','fill-opacity=".45" stroke="'+INK+'" stroke-width="4"')
   +G('nod',100,86,both(k=>G('ear',100+k*18,52,P(`M${100+k*18} 48q${k*20} 0 ${k*14} 28q${-k*12}-2 ${-k*18}-14z`,'#8a6238',T),k>0?.5:0))+C(100,64,23,'#d9a866',T)+P('M80 54q2-22 20-22t20 22q-20-12-40 0z','#f4f0e8',T)+line('M84 36l-7-9M100 32v-11M116 36l7-9','#f4f0e8',6)+both(k=>C(100+k*10,60,8.5,'#bff4ff',T)+C(100+k*10+1,61,3,INK))+E(100,73,9,6.5,'#f3dcb4',ST(2.5))+E(100,70,4,3,INK)+line('M94 78q6 5 12 0',INK,2.5))
   +R(54,84,92,8,'#33415a',T+' rx="4"')+line('M70 48q8-14 20-17','#fff',4,'opacity=".9"')+R(136,18,6,30,'#66748c',T)+G('lamp',139,14,C(139,14,7,'url(#'+id+'r)',T)+glow(id+'a',139,14,24,'#ff5a4a',.8))),

 // Neon Slip's heavy: plated, glowing and in no hurry.
 'g-dreadnought':id=>grad(id+'p','#d6b0ff','#5a2a9a')+grad(id+'h','#3a2560','#150b28')+glow(id+'q',100,104,116,'#b46bff',.6)
  +each(6,i=>G('streak',0,0,line(`M${12+i*35} ${10+i%3*24}v30`,i%2?'#ff5bb0':'#5af0ff',3,'opacity=".75"'),i*.24))
  +G('hover',100,100,[[-50,150,.8],[50,150,.8],[-16,166,1],[16,166,1]].map(([x,y,k],i)=>G('flame',100+x,y,P(`M${100+x-9*k} ${y}q${9*k} ${46*k} ${18*k} 0z`,'#ff5bb0')+P(`M${100+x-4.5*k} ${y}q${4.5*k} ${26*k} ${9*k} 0z`,'#fff'),i*.11)).join('')
   +both(k=>P(`M${100+k*22} 64l${k*52} 44 ${k*14} 46-${0} 0 ${-k*30} 2 ${-k*36}-22z`,'url(#'+id+'p)',L)+P(`M${100+k*34} 86l${k*34} 30 ${k*6} 26 ${-k*22} 0 ${-k*20}-14z`,'url(#'+id+'h)',T)+line(`M${100+k*44} 98l${k*24} 22 ${k*5} 18`,'#5af0ff',4)+R(100+k*66-6,74,12,48,'url(#'+id+'h)',L+' rx="4"')+G('lamp',100+k*66,74,C(100+k*66,74,6,'#5af0ff',T)+glow(id+(k>0?'t':'u'),100+k*66,72,20,'#5af0ff',.8),k>0?.5:0))
   +P('M100-2l26 58 10 74-14 36H78l-14-36 10-74z','url(#'+id+'p)',L)+P('M100 12l16 44H84z','#fff','opacity=".5"')+P('M84 62h32l8 60-10 32H86l-10-32z','url(#'+id+'h)',L)
   +P('M100 64l13 22-4 24H91l-4-24z','#5af0ff',T)+P('M100 70l6 12-14 10z','#fff','opacity=".85"')+G('pulse',100,132,P('M100 116l13 14-13 16-13-16z','#ff5bb0',T)+glow(id+'c',100,131,36,'#ff5bb0',.9))
   +both(k=>line(`M${100+k*30} 72l${k*6} 50`,'#fff',3,'opacity=".6"')+line(`M${100+k*20} 154v14`,'#ff5bb0',5))),

 // Squircle Siege's last enemy. The crown is wearing it, not the other way round.
 'g-dread-crown':id=>grad(id+'b','#b08ac8','#4a2a5e')+grad(id+'g','#fff2a8','#e09a1a')+shadow(66)+glow(id+'q',100,96,108,'#ffd34a',.35)
  +G('breathe',100,190,P('M100 82q44-4 56 14l22 94q-14-10-24 0q-14-10-26 0q-14-10-28 0q-14-10-28 0q-12-10-26 0q-10-10-24 0l22-94q12-18 56-14z','#7a1434',L)+each(5,i=>C(38+i*31,176,3.5,'#ffd34a')))
  +G('bob',100,186,P('M46 112q0-56 54-56t54 56v26q0 48-54 48t-54-48z','url(#'+id+'b)','stroke="'+INK+'" stroke-width="5"')+P('M58 104q4-34 40-36','none',ST(6,'#d9bfe8'))
   +both(k=>G('blink',100+k*21,112,E(100+k*21,112,12,13,'#ffe9f0',T)+C(100+k*19,115,6,'#e2183a')+C(100+k*19,115,2.6,INK)+C(100+k*19-3,111,2,'#fff'))+line(`M${100+k*38} 90l${-k*28} 12`,INK,8))
   +P('M74 144q26 22 52 0q-4 24-26 24t-26-24z','#1f0c28',L)+P('M80 148l6 9 6-6 8 8 8-8 6 6 6-9q-20 10-40 0z','#fff',ST(2))+both(k=>P(`M${100+k*54} 134q${k*22} 2 ${k*18} 26q${-k*18} 4 ${-k*20}-10z`,'url(#'+id+'b)',L)))
  +G('crownfloat',100,50,P('M50 62L40 6l28 24L82-8l18 32 18-32 14 38 28-24-10 56q-50 18-100 0z','url(#'+id+'g)',L)+P('M50 62q50 18 100 0l2-13q-52 18-104 0z','#fff6c8',T)+P('M100 34l11 13-11 14-11-14z','#e2183a',T)+P('M97 40l5 6-5 6z','#ff9ab0')+both(k=>C(100+k*28,46,6,'#5a7aff',T)+C(100+k*28-1.5,44,2,'#fff'))+[[40,6],[82,-8],[118,-8],[160,6]].map(([x,y],i)=>G('lamp',x,y,C(x,y,6.5,'#fff6c8',T),i*.3)).join(''))
  +each(4,i=>G('twinkle',30+i*46,30,P(`M${22+i*52} ${20+i%2*40}l3 8 8 3-8 3-3 8-3-8-8-3 8-3z`,'#fff2a8'),i*.45)),

 // The Moth Queen, wings going, dust falling.
 'g-moth-queen':id=>grad(id+'w','#ffe6ff','#a868e0')+grad(id+'v','#d9a0ff','#5a2a90')+glow(id+'q',100,96,116,'#e6b8ff',.5)
  +G('hover',100,100,both(k=>G('flap',100,104,P(`M100 104Q${100+k*20} 10 ${100+k*84} 14Q${100+k*112} 54 ${100+k*84} 96Q${100+k*52} 118 100 112z`,'url(#'+id+'w)',L)+P(`M100 112Q${100+k*70} 112 ${100+k*76} 146Q${100+k*70} 190 ${100+k*44} 188Q${100+k*20} 168 100 126z`,'url(#'+id+'v)',L)+line(`M${100+k*10} 98Q${100+k*36} 48 ${100+k*80} 26M${100+k*12} 104Q${100+k*50} 82 ${100+k*88} 74M${100+k*14} 122Q${100+k*44} 134 ${100+k*54} 172`,'#8a4ac0',3)
    +C(100+k*62,56,17,'#5a2a90',L)+C(100+k*62,56,10,'#ffd58a',T)+C(100+k*62,56,4.5,'#e2408a')+C(100+k*59,53,2.4,'#fff')+C(100+k*46,148,9,'#ffd58a',T)+C(100+k*46,148,4,'#5a2a90')+each(4,i=>C(100+k*(88-i*7),86-(3-i)*17,3,'#fff')),0,1.5))
   +P('M100 92q17 2 16 34q-2 40-16 58q-14-18-16-58q-1-32 16-34z','#4a2f66',L)+each(4,i=>line(`M${88+i} ${122+i*13}q${12-i} 7 ${24-2*i} 0`,'#c99af0',4))+P('M76 98q24-20 48 0l-6 12q-18-10-36 0z','#fff4ff',L)
   +G('nod',100,92,both(k=>G('sway',100+k*8,52,line(`M${100+k*7} 52q${k*8}-30 ${k*36}-34`,INK,8)+line(`M${100+k*7} 52q${k*8}-30 ${k*36}-34`,'#c99af0',4)+C(100+k*44,18,5,'#ffd58a',T),k>0?.4:0,2.4))+C(100,68,24,'#6a4490',L)+both(k=>G('blink',100+k*10,68,E(100+k*10,68,7.5,10,'#ffe9b0',T)+E(100+k*10,70,3.4,5.5,INK)+C(100+k*10-2,65,2,'#fff')))+line('M95 83q5 4 10 0','#ffe9b0',3)+P('M78 50l2-28 12 14 8-20 8 20 12-14 2 28q-22-10-44 0z','#ffd34a',L)+C(100,36,4.5,'#e2408a',ST(2))+C(80,22,3.4,'#fff')+C(120,22,3.4,'#fff')))
  +each(8,i=>G('dust',20+i*23,130,C(20+i*23,130,2.4+i%2,'#ffe9b0'),i*.37))
};

Object.assign(FLAGSHIPS,moreFlagships({G,at,both,each,shadow,line,grad,glow,shade,INK,R,C,P,E,ST}));

/** A flagship: moving parts, plus a band of light that sweeps across the figure itself. */
function flagshipSVG(pet,{shine=true}={}){
 const id='pf'+(++seq),body=FLAGSHIPS[pet.id](id);
 const sweep=shine?`<mask id="${id}M" style="mask-type:alpha" maskUnits="userSpaceOnUse" x="-20" y="-30" width="240" height="240"><use href="#${id}B"/></mask><linearGradient id="${id}S"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".5" stop-color="#fff" stop-opacity=".75"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient><g mask="url(#${id}M)"><g class="pa pa-shine"><rect x="-90" y="-60" width="58" height="320" fill="url(#${id}S)" transform="skewX(-18)"/></g></g>`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -30 240 240" aria-hidden="true" class="pet-svg pet-flagship"><g id="${id}B">${body}</g>${sweep}</svg>`;
}
export const hasFlagshipArt=id=>Object.hasOwn(FLAGSHIPS,id);
/** SVG for any pet. Regular pets get a whole-body idle from CSS (hop, hover or sway). */
export function petSVG(id,opts){
 const pet=PET[id];if(!pet)return '';
 return pet.flagship?flagshipSVG(pet,opts):figureSVG(CARD[id]).replace('<svg ','<svg class="pet-svg pet-idle-'+idleFor(id)+'" ');
}
export function idleFor(id){const k=CARD[id]?.art.k;return k==='plane'||k==='pl'||k==='sea'||k==='boss'||k==='rbo'?'hover':k==='uc2'||k==='ucr'||k==='ent'?'sway':'hop';}

// ---------- Keyring ----------
const KEY=(c,d,head)=>`<g>${R(-3,20,6,34,c,ST(2.5)+' rx="2"')}${R(3,38,9,5,c,ST(2.5))}${R(3,47,7,5,c,ST(2.5))}${head===0?C(0,12,11,c,ST(2.5))+C(0,10,4,d,ST(2)):head===1?P('M0 0l12 8v10l-12 7-12-7V8z',c,ST(2.5))+C(0,11,4,d,ST(2)):P('M0 25Q-19 13-10 3q6-6 10 2q4-8 10-2q9 10-10 22z',c,ST(2.5))+C(0,10,3.4,d,ST(2))}${line('M-6 6q2-4 5-4','#fff',2.5,'opacity=".9"')}</g>`;
/** Three keys on a ring, each swinging in its own time. */
export function keysSVG(color='#ff5bb0'){
 return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-36 -8 72 92" aria-hidden="true" class="pet-keys"><g class="pa pa-jring" style="transform-origin:0px 0px">${C(0,10,13,'none',ST(8))}${C(0,10,13,'none','stroke="#e8edf4" stroke-width="4"')}`
  +`<g class="pa pa-jkey" style="transform-origin:0px 20px;--a:26deg"><g transform="translate(0 20)">${KEY('#c9d4e2','#66748c',1)}</g></g><g class="pa pa-jkey" style="transform-origin:0px 20px;--a:-26deg;animation-delay:-.21s"><g transform="translate(0 20)">${KEY(color,'#fff',2)}</g></g><g class="pa pa-jkey" style="transform-origin:0px 20px;--a:0deg;animation-delay:-.37s"><g transform="translate(0 20)">${KEY('#ffd34a','#b8781a',0)}</g></g></g></svg>`;
}

// ---------- Capsules ----------
/** The two halves of a capsule, in the pack's colours. The band and lock take the rarity's colour from --tier. */
export function capsuleSVG(half,[a,b]){
 const id='pc'+(++seq);
 return half==='top'
  ?`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="${id}" cx=".34" cy=".2" r=".95"><stop offset="0" stop-color="#fff"/><stop offset=".3" stop-color="${shade(a,.35)}"/><stop offset="1" stop-color="${shade(a,-.25)}"/></radialGradient></defs>${P('M10 98a90 90 0 0 1 180 0z','url(#'+id+')',ST(5))}${line('M34 78q12-42 50-54','#fff',9,'opacity=".85"')}${P('M100 30l7 16 17 2-13 11 4 17-15-9-15 9 4-17-13-11 17-2z','#fff','opacity=".55"')}</svg>`
  :`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" aria-hidden="true"><defs><radialGradient id="${id}" cx=".36" cy=".05" r="1"><stop offset="0" stop-color="#fff"/><stop offset=".35" stop-color="${shade(b,.3)}"/><stop offset="1" stop-color="${shade(b,-.35)}"/></radialGradient></defs>${P('M10 102a90 90 0 0 0 180 0z','url(#'+id+')',ST(5))}${line('M150 164q18-14 24-34','#fff',6,'opacity=".5"')}<rect x="6" y="90" width="188" height="20" rx="9" class="cap-band" ${ST(5)}/></svg>`;
}
export const lockSVG=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 60 60" aria-hidden="true"><path d="M30 3l23 13.5v27L30 57 7 43.5v-27z" class="cap-lock" ${ST(5)} stroke-linejoin="round"/><path d="M30 18a7 7 0 0 1 4 12.700L37 43H23l3-12.300A7 7 0 0 1 30 18z" fill="${INK}"/></svg>`;
export const bigKeySVG=()=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -4 40 64" aria-hidden="true">${KEY('#ffd34a','#b8781a',0)}</svg>`;
