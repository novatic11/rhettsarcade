// Buildings. Each one is a stack of room-sized pieces, so any part of it can be knocked out and the rest can fall.
import {model} from './models.js';
import {Shape,PAINT,GLASS,GLOW,METAL} from './mesh.js';

const FACE=[[0,0,1],[1,1,0],[2,0,-1],[3,-1,0]]; // side, x step, z step: front, left, back, right
/** Draws one wall panel w wide and h tall, facing +z, standing on y=0. */
const WALLS={
 office(m,w,h,s){m.c(s.trim).box(w,h*.16,.12,0,h*.84,.06);m.c(s.glass,GLASS).card(w*.9,h*.62,0,h*.5,.05);m.c(s.trim).box(.12,h*.66,.1,0,h*.17,.05);},
 ribbon(m,w,h,s){m.c(s.glass,GLASS).card(w,h*.46,0,h*.56,.05);m.c(s.trim).box(w,.14,.2,0,h*.8,.08);m.box(w,.1,.14,0,h*.3,.06);},
 glass(m,w,h,s){m.c(s.glass,GLASS).card(w,h,0,h/2,.05);m.c(s.trim,METAL).box(.1,h,.14,w/2-.05,0,.07);m.box(w,.12,.12,0,0,.07);},
 fins(m,w,h,s){m.c(s.glass,GLASS).card(w,h*.8,0,h*.5,.04);m.c(s.trim).both(q=>m.box(.28,h,.42,q*w*.32,0,.2));},
 brick(m,w,h,s){const n=w>3.2?2:1;for(let i=0;i<n;i++){const x=n===1?0:(i-.5)*w*.48;m.c(s.trim).box(w*.3/n*1.5,.14,.2,x,h*.28,.08);m.box(w*.3/n*1.5,.18,.14,x,h*.78,.07);m.c(s.glass,GLASS).card(w*.3/n*1.25,h*.48,x,h*.54,.05);m.c(s.frame||'#f4f1e8').box(.07,h*.48,.06,x,h*.3,.05);}m.c(s.trim).box(w,.12,.08,0,0,.04);},
 arch(m,w,h,s){m.c(s.trim).both(q=>m.box(.2,h*.62,.16,q*w*.23,h*.18,.07));m.box(w*.5,.2,.2,0,h*.8,.08);m.c(s.glass,GLASS).card(w*.4,h*.6,0,h*.5,.05);m.c(s.trim).box(w*.5,.12,.26,0,h*.14,.1);},
 home(m,w,h,s){m.c('#fdfaf0').box(w*.42,h*.5,.08,0,h*.28,.04);m.c(s.glass,GLASS).card(w*.34,h*.42,0,h*.53,.1);m.c('#fdfaf0').box(.06,h*.42,.06,0,h*.32,.09);m.box(w*.34,.06,.06,0,h*.52,.09);m.c(s.shutter||'#3f6f8f').both(q=>m.box(w*.13,h*.5,.07,q*w*.3,h*.28,.04));},
 plank(m,w,h,s){m.c(s.trim);for(let i=1;i<5;i++)m.box(w,.05,.05,0,h*i/5,.02);if(!s.blind){m.c('#e9d7b4').box(w*.36,h*.4,.08,0,h*.34,.04);m.c(s.glass,GLASS).card(w*.28,h*.32,0,h*.54,.1);}},
 metal(m,w,h,s){m.c(s.trim,METAL);for(let i=0;i<5;i++)m.box(.12,h,.1,(i-2)*w/5,0,.04);if(!s.blind){m.c(s.glass,GLASS).card(w*.8,h*.2,0,h*.8,.12);}},
 slab(m,w,h,s){m.c(s.trim).box(w,h*.22,.3,0,h*.78,.12);m.c(s.glass,GLASS).card(w*.82,h*.42,0,h*.46,.05);m.c(s.trim).both(q=>m.box(.14,h*.6,.2,q*w*.44,h*.18,.08));},
 balcony(m,w,h,s){m.c(s.glass,GLASS).card(w*.7,h*.7,0,h*.42,.05);m.c(s.trim).box(w*.86,.12,1.1,0,0,.55);m.c(s.rail||'#ffffff').box(w*.86,.07,.07,0,.95,1.05);for(let i=0;i<4;i++)m.box(.06,.9,.06,(i-1.5)*w*.27,.08,1.05);m.both(q=>m.box(.06,.07,1,q*w*.42,.95,.55));},
 stone(m,w,h,s){m.c(s.trim);m.box(w*.3,h*.14,.1,-w*.3,h*.2,.04);m.box(w*.26,h*.14,.1,w*.28,h*.55,.04);m.box(w*.28,h*.14,.1,-w*.1,h*.8,.04);if(!s.blind){m.c('#1c1a22').box(w*.1,h*.36,.06,w*.05,h*.32,.03);}},
 column(m,w,h,s){m.c(s.trim).both(q=>{m.cyl(.3,.26,h*.86,8,q*w*.36,h*.06,.42);m.box(.75,h*.08,.75,q*w*.36,0,.42);m.box(.75,h*.1,.75,q*w*.36,h*.9,.42);});m.c(s.glass,GLASS).card(w*.4,h*.55,0,h*.5,.05);},
 blank(){},
 capsule(m,w,h,s){m.c(s.trim,METAL).box(w*.9,.16,.16,0,h*.82,.08);m.box(w*.9,.16,.16,0,h*.1,.08);m.c(s.glow||'#58f0ff',GLOW).box(w*.5,.1,.1,0,h*.5,.06);},
 hazard(m,w,h,s){m.c(s.trim).box(w,h*.2,.14,0,h*.4,.05);m.c('#f6c945');for(let i=0;i<3;i++)m.box(.3,h*.2,.08,(i-1)*w*.3,h*.4,.12,{rz:.5});}
};
const GROUND={
 door(m,w,h,s){m.c('#3b3f4a').box(w*.46,h*.78,.14,0,0,.06);m.c(s.glass,GLASS).both(q=>m.card(w*.19,h*.66,q*w*.105,h*.37,.15));m.c(s.trim).box(w*.6,.2,1.3,0,h*.82,.6);m.c('#f6c945',METAL).both(q=>m.box(.05,.4,.06,q*.1,h*.32,.18));},
 home(m,w,h,s){m.c(s.door||'#b5402f').box(w*.3,h*.68,.1,0,.1,.05);m.c('#fdfaf0').box(w*.38,.12,.14,0,h*.7,.06);m.both(q=>m.box(.12,h*.7,.14,q*w*.17,.05,.06));m.c('#c9c3b4').box(w*.5,.16,.9,0,0,.5);m.c('#f6c945',METAL).ball(.06,w*.09,h*.36,.13);},
 shop(m,w,h,s){m.c(s.glass,GLASS).card(w*.84,h*.56,0,h*.4,.06);m.c('#4a3b33').box(w*.9,h*.12,.14,0,0,.06);const n=6;for(let i=0;i<n;i++){m.c(i%2?'#ffffff':s.awning||'#e8483f').box(w/n,.1,1.25,(i-(n-1)/2)*w/n,h*.72,.6,{rx:.32});}m.c(s.sign||'#f6c945').box(w*.8,h*.14,.14,0,h*.84,.08);},
 store(m,w,h,s){m.c(s.glass,GLASS).card(w*.94,h*.66,0,h*.4,.06);m.c(s.sign||'#e8483f').box(w,h*.2,.3,0,h*.78,.12);m.c(s.trim,METAL).box(.1,h*.66,.1,0,h*.07,.08);},
 garage(m,w,h){m.c('#d9dde2',METAL);for(let i=0;i<5;i++)m.box(w*.78,h*.14,.1,0,h*.02+i*h*.15,.04+i%2*.02);m.c('#3b3f4a').box(w*.86,.16,.16,0,h*.78,.06);},
 gate(m,w,h,s){m.c('#4a2f22').box(w*.6,h*.82,.16,0,0,.06);m.c('#2c2c33',METAL);for(let i=0;i<3;i++)m.box(w*.62,.12,.08,0,h*(.15+i*.26),.16);m.c(s.trim).both(q=>m.box(w*.12,h*.9,.4,q*w*.36,0,.12));},
 hatch(m,w,h,s){m.c('#50586a',METAL).cyl(w*.28,w*.28,.14,8,0,h*.42-.07,.06,{rx:Math.PI/2});m.c(s.glow||'#58f0ff',GLOW).box(w*.12,.08,.1,0,h*.42,.16);m.c(s.trim).box(w*.7,.1,.6,0,0,.3);}
};
/** Things on the roof. x and z run from -1 to 1. */
export const ROOFS={
 vents(m){m.c('#b9bfc8',METAL).box(1.5,.9,1.1,-.5,.1,.2);m.c('#6b7280').cyl(.36,.36,.14,8,-.5,1,.2);m.c('#d0d5dc').box(.6,.6,.6,.8,.1,-.6);},
 tank(m){m.c('#6b4a34');for(const [x,z] of [[-.7,-.7],[.7,-.7],[.7,.7],[-.7,.7]])m.box(.14,1.4,.14,x,0,z);m.c('#a5744d').cyl(1.1,1.1,1.6,10,0,1.4,0);m.c('#7c4f36').cyl(1.25,0,.8,10,0,3,0);},
 mast(m){m.c('#d9dde2',METAL).cyl(.16,.05,6,5,0,0,0);m.c('#e8483f').box(.3,.5,.3,0,2,0);m.box(.26,.4,.26,0,4,0);m.c('#ff5040',GLOW).ball(.16,0,6.1,0);m.c('#d9dde2').cyl(.1,.7,.4,8,.5,1.2,0,{rz:-1});},
 pad(m){m.c('#50586a').cyl(1.9,1.9,.16,12,0,.05,0);m.c('#f4f1e8').box(.24,.06,1.5,-.45,.2,0);m.box(.24,.06,1.5,.45,.2,0);m.box(.8,.06,.24,0,.2,0);},
 garden(m){m.c('#8a5a3c').box(2.4,.4,1,0,.05,0);m.c('#5dbb63').ball(.6,-.6,.8,0);m.c('#4aa356').ball(.7,.5,.85,.1);m.c('#f07fa8').ball(.18,-.3,1.3,.3);},
 solar(m){for(const x of [-.9,.9]){m.c('#9aa3ad',METAL).box(.1,.7,.1,x,0,-.4);m.c('#2d4c8f',GLASS).box(1.4,.08,1.5,x,.5,0,{rx:.45});}},
 pool(m){m.c('#f4f1e8').box(3,.35,2.4,0,0,0);m.c('#39c0e8',GLASS).box(2.5,.04,1.9,0,.34,0);},
 dish(m){m.c('#9aa3ad',METAL).cyl(.2,.14,.9,6,0,0,0);m.c('#f4f1e8').cyl(.2,1.2,.6,10,0,.9,.3,{rx:.8});m.c('#e8483f').ball(.12,0,1.7,.9);},
 spire(m){m.c('#c8d0da',METAL).cyl(1.2,.5,3,6,0,0,0);m.cyl(.4,.04,7,6,0,3,0);m.c('#ff5040',GLOW).ball(.2,0,10,0);},
 chimney(m){m.c('#a5533f').box(.7,1.9,.7,0,0,0);m.c('#d8c9b0').box(.9,.2,.9,0,1.8,0);},
 stack(m){m.c('#c4a58c').cyl(.8,.55,7,8,0,0,0);m.c('#e8483f').cyl(.62,.6,.8,8,0,5.6,0);m.c('#3a3f4b').cyl(.56,.56,.1,8,0,7,0);},
 cross(m){m.c('#ffffff').box(2.6,2.6,.3,0,.3,0);m.c('#e8483f').box(.6,2,.36,0,.6,0);m.box(2,.6,.36,0,1.3,0);},
 bell(m){m.c('#8d5b3b').box(2,.2,2,0,0,0);m.both(q=>{m.box(.2,1.8,.2,q*.8,.2,.8);m.box(.2,1.8,.2,q*.8,.2,-.8);});m.c('#e0aa2e',METAL).cyl(.6,.3,.8,8,0,.7,0);m.c('#a5443a').cyl(1.5,0,1.5,4,0,2,0);},
 donut(m){m.c('#d99b5b');m.ring(1.2,.7,10,0,2.2,0);m.c('#f07fa8');m.ring(1.2,.74,10,0,2.2,.08);m.c('#ffffff').box(.1,.1,.24,.9,3.1,.4);m.c('#58d0f0').box(.1,.1,.24,-.8,3.2,.4);m.c('#f6c945').box(.1,.1,.24,-1.2,2,.4);m.c('#6b7280').box(.3,1,.3,0,0,0);},
 burger(m){m.c('#e0a04e').cyl(1.3,1.3,.5,10,0,.3,0);m.c('#5dbb63').cyl(1.5,1.5,.18,10,0,.8,0);m.c('#7a4630').cyl(1.35,1.35,.4,10,0,.98,0);m.c('#f6c945').box(2.2,.1,2.2,0,1.38,0,{ry:.4});m.c('#e0a04e').cyl(1.35,.8,.8,10,0,1.48,0);m.c('#fff3d6').box(.14,.1,.14,.3,2.26,.2);m.box(.14,.1,.14,-.3,2.26,-.1);m.c('#6b7280').box(.3,.4,.3,0,0,0);},
 star(m){m.c('#f6c945',GLOW);for(let i=0;i<5;i++)m.box(.5,1.7,.3,Math.sin(i*1.2566)*.7,1.3+Math.cos(i*1.2566)*.7,0,{rz:-i*1.2566,tx:.05});m.c('#3a3f4b').box(.2,1.4,.2,0,0,-.2);}
};
/**
 * o: w,d,f (rooms wide, deep and tall), cw,cd (room size), h (floor height), wall colour, trim, glass, side (wall style),
 * door (ground style), shops (every ground panel), roof:'flat'|'gable'|'hip'|'none', has(i,j,k) for odd shapes, top:[[roof thing,i,k]...], tough.
 */
function building(id,name,o,cat='city'){
 o={w:3,d:3,f:4,cw:4,cd:4,h:3.4,wall:'#d8cdb8',trim:'#a89a82',glass:'#8fd0ea',side:'office',door:'door',roof:'flat',tough:90,paint:null,top:[],...o};
 const inside=(i,j,k)=>i>=0&&i<o.w&&j>=0&&j<o.f&&k>=0&&k<o.d&&(!o.has||o.has(i,j,k)),cells=[],at=new Map();
 for(let j=0;j<o.f;j++)for(let k=0;k<o.d;k++)for(let i=0;i<o.w;i++)if(inside(i,j,k)){const c={i,j,k,n:cells.length,x:(i-(o.w-1)/2)*o.cw,y:j*o.h,z:((o.d-1)/2-k)*o.cd,open:FACE.filter(([,dx,dz])=>!inside(i+dx,j,k-dz)).map(f=>f[0]),roof:!inside(i,j+1,k)};at.set(i+','+j+','+k,c.n);cells.push(c);}
 for(const c of cells){c.up=at.get(c.i+','+(c.j+1)+','+c.k)??-1;c.down=at.get(c.i+','+(c.j-1)+','+c.k)??-1;c.next=[[1,0],[-1,0],[0,1],[0,-1]].map(([a,b])=>at.get((c.i+a)+','+c.j+','+(c.k+b))).filter(v=>v!==undefined);}
 const W=o.w*o.cw,D=o.d*o.cd,mid=Math.floor(o.w/2),wallMat=o.paint?PAINT:o.wallMat||0,style=(c,f)=>o.sideOf?.(c,f)||o.side;
 /** One room. full adds the floor, inner walls and everything you only see once it is broken open. */
 const room=(m,c,full)=>{const {cw,cd,h}=o,s=o;
  for(const f of c.open){const wide=f%2?cd:cw,out=f%2?cw/2:cd/2;m.at(c.x,c.y,c.z,{ry:f*Math.PI/2},()=>m.at(0,0,out,null,()=>{const gw=c.j===0&&o.base||o.wall;if(o.bare){m.c(o.wall).box(wide,.3,.3,0,0,-.15);m.both(q=>m.box(.4,h,.4,q*(wide/2-.2),0,-.2));if(!full)m.part(()=>{m.c('#7d776c').quad([-wide/2,.05,-.4],[wide/2,.05,-.4],[wide/2,.05,-(f%2?cw:cd)],[-wide/2,.05,-(f%2?cw:cd)]);});return;}m.part(()=>{m.c(wallMat===PAINT&&!(c.j===0&&o.base)?'#ffffff':gw,c.j===0&&o.base?0:wallMat);if(full)m.box(wide,h,.22,0,0,-.11);else m.quad([-wide/2,c.j?0:-3,0],[wide/2,c.j?0:-3,0],[wide/2,h,0],[-wide/2,h,0]);});
   const own=c.j===0&&(o.shops&&(f===0||o.shops==='all')?o.shops===true||o.shops==='all'?'shop':o.shops:f===0&&c.i===mid?o.door:o.garage&&f===0&&c.i===o.garage-1?'garage':'');const p=s.tint?{...s,...s.tint(c,f)}:s;if(own&&own!=='none')GROUND[own](m,wide,h,p);else WALLS[c.j===0&&o.lower||style(c,f)](m,wide,h,p);}));}
  if(full){m.c(o.floor||'#b7a78e').box(cw,.2,cd,c.x,c.y,c.z);m.c('#8f8a80').box(cw*.9,.1,cd*.9,c.x,c.y+h-.12,c.z);if((c.i+c.k+c.j)%2===0){m.c('#8a5a3c').box(1.1,.7,.6,c.x-.6,c.y+.2,c.z+.3);m.c('#3a3f4b').box(.5,.4,.1,c.x-.6,c.y+.9,c.z+.3);}}
  if(c.roof)lid(m,c);};
 const lid=(m,c)=>{const {cw,cd,h}=o,y=c.y+h;if(o.roof==='none')return;
  if(o.roof==='flat'||o.roofOf&&o.roofOf(c)==='flat'){m.c(o.top0||'#8b8f98').box(cw,.16,cd,c.x,y-.08,c.z);m.c(o.trim);for(const f of c.open)m.at(c.x,y,c.z,{ry:f*Math.PI/2},()=>m.box((f%2?cd:cw)+.24,.7,.3,0,-.1,(f%2?cw:cd)/2-.03));}
  else{// a slice of one big pitched roof
   const half=W/2+.45,rise=o.rise||W*.34,top=x=>rise*(1-Math.abs(x)/half),a=c.i===0?-half:c.x-cw/2,b=c.i===o.w-1?half:c.x+cw/2,e0=c.k===o.d-1?c.z-cd/2-.4:c.z-cd/2,e1=c.k===0?c.z+cd/2+.4:c.z+cd/2,cut=a<0&&b>0?[a,0,b]:[a,b];
   m.part(()=>{m.c(o.tile||'#b5493a',o.tilePaint?PAINT:0);for(let q=0;q<cut.length-1;q++){const x0=cut[q],x1=cut[q+1],y0=y+top(x0),y1=y+top(x1);m.quad([x0,y0+.02,e1],[x1,y1+.02,e1],[x1,y1+.02,e0],[x0,y0+.02,e0]);m.quad([x0,y0-.2,e0],[x1,y1-.2,e0],[x1,y1-.2,e1],[x0,y0-.2,e1]);m.quad([x0,y0-.2,e1],[x1,y1-.2,e1],[x1,y1,e1],[x0,y0,e1]);m.quad([x1,y1-.2,e0],[x0,y0-.2,e0],[x0,y0,e0],[x1,y1,e0]);}});
   m.part(()=>{m.c(wallMat===PAINT?'#ffffff':o.wall,wallMat);for(const [z,s] of [[c.z+cd/2,1],[c.z-cd/2,-1]])if(s>0?c.k===0:c.k===o.d-1){const xs=c.x-cw/2<0&&c.x+cw/2>0?[c.x-cw/2,0,c.x+cw/2]:[c.x-cw/2,c.x+cw/2];for(let q=0;q<xs.length-1;q++){const x0=xs[q],x1=xs[q+1];if(s>0)m.quad([x0,y,z],[x1,y,z],[x1,y+top(x1)-.2,z],[x0,y+top(x0)-.2,z]);else m.quad([x1,y,z],[x0,y,z],[x0,y+top(x0)-.2,z],[x1,y+top(x1)-.2,z]);}}});}
  for(const [what,i,k] of o.top)if(i===c.i&&k===c.k)m.at(c.x,y+(o.roof==='flat'?.08:Math.max(0,(o.rise||W*.34)*(1-Math.abs(c.x)/(W/2+.45))-.5)),c.z,null,()=>ROOFS[what](m));};
 const pieces=new Map(),rooms={n:[o.w,o.f,o.d],size:[o.cw,o.h,o.cd],cells,
  /** The shape of one broken-open room, centred on itself. */
  piece(n){let s=pieces.get(n);if(!s){const c=cells[n];s=new Shape();s.at(-c.x,-c.y-o.h/2,-c.z,null,()=>room(s,c,true));pieces.set(n,s);}return s;}};
 return model(id,name,cat,{k:'build',hp:o.tough,rooms,paint:o.paint,worth:o.worth||25,whole(){const s=new Shape();for(const c of cells)room(s,c,false);o.extra?.(s,W,D,o.f*o.h);return s;}},null);
}

// ---------- Downtown ----------
building('office-block','Office block',{w:4,d:3,f:7,wall:'#d9d3c6',trim:'#b3aa98',side:'office',paint:'#e4dccb',top:[['vents',1,1],['mast',3,2]]});
building('glass-tower','Glass tower',{w:4,d:4,f:14,wall:'#34506b',trim:'#c8d6e2',glass:'#6fb7dd',side:'glass',door:'door',tough:110,top0:'#4a5a6c',top:[['pad',1,1],['vents',2,3]]});
building('stepped-tower','Stepped skyscraper',{w:5,d:5,f:16,h:3.3,wall:'#d8c7a5',trim:'#b59c72',side:'fins',glass:'#6b8da6',tough:120,has:(i,j,k)=>{const n=j<6?0:j<11?1:2;return i>=n&&i<5-n&&k>=n&&k<5-n;},top:[['spire',2,2]]});
building('round-corner','Ribbon tower',{w:4,d:3,f:11,wall:'#f3f0e8',trim:'#ffffff',glass:'#4f86a8',side:'ribbon',top:[['solar',1,1],['vents',2,1]],paint:'#f3f0e8'});
building('concrete-flats','Concrete flats',{w:5,d:2,f:9,h:3,wall:'#b9b4aa',trim:'#97928a',side:'slab',tough:130,top:[['tank',2,1],['dish',4,0]]});
building('balcony-flats','Balcony apartments',{w:4,d:3,f:6,h:3.1,wall:'#f0b48a',trim:'#fff5e6',side:'balcony',paint:'#f0b48a',sideOf:(c,f)=>f%2?'brick':0,top:[['garden',1,1],['pool',2,1]]});
building('brick-flats','Brick apartments',{w:4,d:3,f:5,h:3.2,wall:'#b05a45',trim:'#d9b79a',side:'brick',paint:'#b5604a',top:[['tank',3,2],['vents',1,1]],extra(m,W,D,H){m.c('#2f3540',METAL);for(let i=1;i<5;i++){m.box(3,.1,1.1,-W/2+2,i*3.2,D/2+.6);m.box(3,.06,.06,-W/2+2,i*3.2+.9,D/2+1.1);m.box(.5,.08,3.4,-W/2+2+(i%2?.8:-.8),i*3.2-1.6,D/2+.75,{rx:i%2?1.1:-1.1,ry:Math.PI/2});}void H;}});
building('hotel','Grand hotel',{w:5,d:3,f:8,wall:'#e9d9c0',trim:'#c29a5b',side:'arch',glass:'#7fb4d0',door:'door',lower:'column',top:[['star',2,0],['pool',3,1]]});
building('corner-shop','Corner shop',{w:3,d:2,f:2,h:3.6,wall:'#e8c27a',trim:'#fff5e6',side:'brick',shops:true,paint:'#e8c27a',tint:c=>({awning:['#e8483f','#2f9e8f','#3f8fd9'][c.i%3],sign:['#f6c945','#f4f1e8','#f07fa8'][c.i%3]}),top:[['vents',1,0]]});
building('shop-row','Row of shops',{w:6,d:2,f:3,h:3.4,cw:3.8,wall:'#d1664f',trim:'#f4e4c9',side:'arch',shops:true,tint:c=>({awning:['#e8483f','#3f8fd9','#5dbb63','#f08a2c','#7d57c2','#2f9e8f'][c.i]}),top:[['tank',1,1],['garden',4,0]]});
building('diner','Donut diner',{w:4,d:3,f:1,h:4,wall:'#f7ede0',trim:'#e8483f',side:'ribbon',glass:'#9fe0ea',door:'door',top0:'#e8483f',top:[['donut',1,0]],tough:60});
building('burger-bar','Burger bar',{w:3,d:3,f:1,h:4,wall:'#f6c945',trim:'#e8483f',side:'ribbon',shops:'store',tint:()=>({sign:'#e8483f'}),top:[['burger',1,0]],tough:60});
building('mall','Shopping mall',{w:7,d:5,f:2,h:5,cw:5,cd:5,wall:'#f1ebe0',trim:'#3f8fd9',side:'slab',shops:'store',tint:c=>({sign:['#e8483f','#3f8fd9','#5dbb63','#f08a2c'][c.i%4]}),top:[['vents',1,1],['vents',5,3],['solar',3,2]],tough:100});
building('bank','Bank',{w:4,d:3,f:3,h:4,wall:'#e6dfd0',trim:'#cfc4ac',side:'column',lower:'column',tough:170,worth:80,top:[['star',2,0]]});
building('police-station','Police station',{w:4,d:3,f:3,wall:'#c8d2de',trim:'#2c4a86',glass:'#8fc4e8',side:'slab',garage:1,tough:120,top:[['mast',3,1],['dish',0,1]],extra(m,W,D){m.c('#2c4a86').box(5,1,.3,0,3.2,D/2+.2);m.c('#58a0ff',GLOW).both(q=>m.ball(.3,q*3.2,3.8,D/2+.3));}});
building('hospital','Hospital',{w:5,d:3,f:5,wall:'#f7f7f4',trim:'#bfe0e2',glass:'#8fd8e0',side:'ribbon',tough:110,top:[['cross',2,0],['pad',3,2]]});
building('fire-station','Fire station',{w:4,d:3,f:2,h:4.2,wall:'#b8453a',trim:'#f4e4c9',side:'brick',garage:1,door:'garage',top:[['bell',3,2]],tough:100});
building('school','School',{w:6,d:3,f:2,h:3.8,wall:'#d98d5f',trim:'#fff2dc',side:'arch',roof:'flat',top:[['bell',3,0]],tough:80});
building('town-hall','Town hall',{w:5,d:3,f:3,h:3.8,wall:'#ece4d2',trim:'#c9bb9a',side:'arch',lower:'column',has:(i,j)=>j<2||i===2,top:[['bell',2,0]],tough:130});
building('museum','Museum',{w:5,d:4,f:2,h:5,wall:'#efe6d2',trim:'#ffffff',side:'column',lower:'column',roof:'gable',rise:4,tile:'#8fb3a8',tough:150,worth:60});
building('cinema','Cinema',{w:4,d:4,f:2,h:5,wall:'#6d3b8f',trim:'#f6c945',side:'blank',door:'door',tough:80,extra(m,W,D){m.c('#f4f1e8',GLOW).box(W*.7,1.6,1.8,0,4.2,D/2+.9);m.c('#e8483f').box(W*.74,.3,2,0,5.8,D/2+.9);m.c('#f6c945',GLOW);for(let i=0;i<9;i++)m.ball(.14,(i-4)*W*.08,4.1,D/2+1.8);m.c('#e8483f').box(1,6,.6,-W*.38,5,D/2+.4);}});
building('parking','Parking garage',{w:5,d:4,f:4,h:3,cw:5,cd:5,wall:'#bdbab2',trim:'#8d8a84',side:'blank',door:'garage',tough:150,sideOf:()=>'hazard'});
building('arena','Stadium',{w:9,d:9,f:3,h:5,cw:5.5,cd:5.5,wall:'#e8e3d6',trim:'#e8483f',side:'fins',glass:'#3f5d86',tough:130,has:(i,j,k)=>{const r=Math.hypot(i-4,k-4);return r<4.6&&r>3.1-(2-j)*.7;},top0:'#3f8fd9'});
// ---------- Homes ----------
building('cottage','Cottage',{w:2,d:2,f:1,h:3,wall:'#f4ead6',trim:'#c9b28a',side:'home',door:'home',roof:'gable',tile:'#a5533f',rise:3.2,paint:'#f4ead6',tough:45,top:[['chimney',0,1]]});
building('family-house','Family house',{w:3,d:2,f:2,h:3,wall:'#9fc3d6',trim:'#ffffff',side:'home',door:'home',roof:'gable',tile:'#4f5b6b',rise:3.4,paint:'#9fc3d6',garage:1,tough:50,top:[['chimney',2,1]],shutter:'#f4f1e8'});
building('town-house','Town house',{w:2,d:3,f:3,h:3.1,wall:'#d97f5f',trim:'#fff2dc',side:'brick',door:'home',roof:'gable',tile:'#39434f',rise:2.6,paint:'#d97f5f',tough:60,top:[['chimney',0,1]]});
building('villa','Beach villa',{w:4,d:3,f:2,h:3.2,wall:'#ffffff',trim:'#e9e4d8',glass:'#7fd0e8',side:'glass',door:'door',has:(i,j,k)=>j===0||i>1&&k>0,top:[['pool',0,0],['solar',3,2]],tough:60});
building('log-cabin','Log cabin',{w:2,d:2,f:1,h:3,wall:'#8a5a3c',trim:'#6d4329',side:'plank',door:'home',roof:'gable',tile:'#4c6b46',rise:3.4,tough:55,top:[['chimney',1,0]]});
building('barn','Barn',{w:3,d:4,f:2,h:3.4,wall:'#b8382f',trim:'#f4f1e8',side:'plank',blind:true,door:'gate',roof:'gable',tile:'#6b6f78',rise:4,tough:55});
// ---------- Work ----------
building('warehouse','Warehouse',{w:5,d:4,f:2,h:3.6,wall:'#9fb0bd',trim:'#7f909e',side:'metal',door:'garage',paint:'#9fb0bd',roof:'gable',rise:2.4,tile:'#6f7d89',tough:80});
building('factory','Factory',{w:6,d:4,f:3,h:3.8,wall:'#b9684f',trim:'#8d4b39',side:'brick',door:'garage',tough:110,has:(i,j,k)=>j<2||i<3,top:[['stack',4,1],['stack',5,1],['vents',1,2]]});
building('power-plant','Power station',{w:4,d:4,f:3,h:4,wall:'#c3c9cf',trim:'#8a949e',side:'hazard',door:'garage',tough:120,worth:60,top:[['stack',0,0],['stack',3,0],['mast',2,3]]});
building('gas-station','Gas station shop',{w:3,d:2,f:1,h:3.6,wall:'#f4f1e8',trim:'#e8483f',side:'ribbon',shops:'store',tough:50,top0:'#e8483f'});
building('construction','Half-built tower',{w:3,d:3,f:7,wall:'#c9c2b4',trim:'#f08a2c',side:'blank',door:'none',roof:'none',bare:true,tough:70,has:(i,j,k)=>j<4||j<6&&(i+k)%3!==2||j===6&&i===0&&k<2,extra(m,W,D,H){m.c('#f08a2c');for(const x of [-1,0,1])m.box(.2,H*.6,.2,x*W*.4,0,D/2+1);for(let i=1;i<5;i++){m.c('#c9a56b').box(W*.9,.12,1,0,i*3.4,D/2+.6);m.c('#f08a2c').box(W*.9,.08,.08,0,i*3.4+1,D/2+1.05);}}});
// ---------- Old times ----------
building('castle-keep','Castle keep',{w:4,d:4,f:4,h:3.6,wall:'#a9a69c',trim:'#8d8a80',side:'stone',door:'gate',tough:190,has:(i,j,k)=>j<3||(i===0||i===3)&&(k===0||k===3),worth:60,extra(m,W,D,H){for(const a of [-1,1])for(const b of [-1,1])m.c('#a5443a').cyl(3,0,4,4,a*(W/2-2),H,b*(D/2-2),{ry:0});}});
building('castle-wall','Castle wall',{w:3,d:1,f:2,h:3.4,wall:'#a9a69c',trim:'#8d8a80',side:'stone',door:'none',blind:true,tough:180,extra(m,W,D,H){m.c('#9a978d');for(let i=0;i<6;i++)m.box(1.2,1,.7,(i-2.5)*2,H,D/2-.35);}});
building('temple','Jungle temple',{w:7,d:7,f:4,h:3,cw:3.6,cd:3.6,wall:'#b8ae8a',trim:'#8f9a62',side:'stone',door:'gate',tough:200,blind:true,top0:'#7f9a58',has:(i,j,k)=>i>=j&&i<7-j&&k>=j&&k<7-j,worth:70});
building('pyramid','Pyramid',{w:9,d:9,f:5,h:3.2,cw:4.2,cd:4.2,wall:'#e2c27c',trim:'#cba75f',side:'stone',door:'gate',tough:220,blind:true,top0:'#ecd294',has:(i,j,k)=>i>=j&&i<9-j&&k>=j&&k<9-j,worth:90});
building('pagoda','Pagoda',{w:3,d:3,f:4,h:3.2,wall:'#f4e4c9',trim:'#b8382f',side:'arch',door:'gate',tough:80,top:[['bell',1,1]],extra(m,W,D){m.c('#2f6f62');for(let i=1;i<=4;i++)m.cyl((W/2+1.6)*1.42,(W/2-.2)*1.42,.9,4,0,i*3.2-.2,0);void D;}});
building('church','Church',{w:3,d:5,f:2,h:4,wall:'#efe6d2',trim:'#c9bb9a',side:'arch',glass:'#c77fd9',door:'gate',roof:'gable',rise:5,tile:'#5c6676',tough:90,extra(m,W,D){m.c('#e6dcc6').box(3.6,15,3.6,0,0,D/2+1.2);m.c('#5c6676').cyl(3,0,6,4,0,15,D/2+1.2);m.c('#f6c945',METAL).box(.2,1.6,.2,0,21,D/2+1.2);m.box(.9,.2,.2,0,21.9,D/2+1.2);m.c('#4a2f22').box(1.6,2.8,.2,0,0,D/2+3.05);m.c('#c77fd9',GLASS).cyl(.8,.8,.16,8,0,9,D/2+3,{rx:Math.PI/2});}});
building('haunted-house','Haunted house',{w:3,d:3,f:3,h:3.3,wall:'#6a5f7a',trim:'#463d55',glass:'#d9c24a',side:'home',door:'home',roof:'gable',tile:'#2c2836',rise:5,tough:50,shutter:'#2c2836',top:[['chimney',0,2]]});
building('saloon','Saloon',{w:3,d:3,f:2,h:3.6,wall:'#b98552',trim:'#8a5a3c',side:'plank',door:'gate',tough:45,extra(m,W,D,H){m.c('#c9945f').box(W+.6,2.4,.3,0,H-.4,D/2+.1);m.c('#8a5a3c').box(W+1,.16,2.4,0,3.3,D/2+1.2);m.both(q=>m.box(.2,3.3,.2,q*W*.45,0,D/2+2.2));m.box(.2,3.3,.2,q(0),0,D/2+2.2);function q(v){return v+W*.18;}m.c('#f4e4c9').box(W*.6,1,.1,0,H+.2,D/2+.3);}});
// ---------- Far away ----------
building('moon-base','Moon base',{w:4,d:3,f:2,h:3.6,wall:'#eef1f4',trim:'#f08a2c',side:'capsule',door:'hatch',tough:120,has:(i,j,k)=>j===0||i>0&&i<3&&k<2,top:[['dish',3,0],['solar',0,2]]},'space');
building('cyber-tower','Neon tower',{w:3,d:3,f:12,wall:'#272b45',trim:'#4a5078',glass:'#4be0ff',glow:'#ff4fd8',side:'capsule',door:'hatch',tough:110,tint:c=>({glow:['#ff4fd8','#4be0ff','#f6f04a'][c.j%3]}),top:[['mast',1,1]]},'space');
building('bunker','Bunker',{w:3,d:3,f:1,h:3,wall:'#7f8a6d',trim:'#5f6a50',side:'hazard',door:'gate',tough:320,worth:60},'war');
building('barracks','Barracks',{w:5,d:2,f:1,h:3.4,wall:'#8d9a74',trim:'#6d7a56',side:'metal',door:'door',roof:'gable',rise:2,tile:'#5f6a50',tough:90},'war');
building('control-tower','Control tower',{w:3,d:3,f:6,h:3.2,cw:3,cd:3,wall:'#dfe3e6',trim:'#e8483f',glass:'#5fb3d6',side:'blank',door:'door',tough:90,sideOf:c=>c.j===5?'glass':'blank',has:(i,j,k)=>j===5||i===1&&k===1,top:[['dish',0,0],['mast',2,2]]},'war');
