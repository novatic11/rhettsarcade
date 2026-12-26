// Gacha cutscenes for the rarest pulls, drawn frame by frame on one canvas.
//   Legendary  The Star Forge     a star is hammered together, then bursts
//   Mythic     The Eclipse        a blood moon is covered, and the sky itself breaks
//   Godly      The Vault          a flight through the stars to a gate only one key opens
// Rarer is longer, and each pack's rarest flagship adds a whole galaxy to the Vault.
// Every frame is worked out from the time alone, so a scene can be skipped or jumped to safely.
import {petSVG} from './pets-art.js';
import {PET,FLAGSHIP_ODDS} from './gacha-model.js';

const TAU=Math.PI*2,INK='#1b1a2b';
const clamp=v=>v<0?0:v>1?1:v,mix=(a,b,k)=>a+(b-a)*k,span=(t,a,b)=>clamp((t-a)/(b-a));
const outCubic=k=>1-(1-k)**3,inCubic=k=>k**3,smooth=k=>k*k*(3-2*k),outBack=k=>1+2.7*(k-1)**3+1.7*(k-1)**2;
// The same "random" number for the same index every time.
const rnd=(i,s=0)=>{const v=Math.sin(i*127.1+s*311.7)*43758.5453;return v-Math.floor(v);};
const LEGENDARY=3.8,MYTHIC=6.6,VAULT=9.6,GALAXY=2.4;
export const sceneLength=id=>{const p=PET[id];return p.tier==='l'?LEGENDARY:p.tier==='m'?MYTHIC:p.tier==='g'?VAULT+(p.odds<=FLAGSHIP_ODDS[1]?GALAXY:0):0;};

// ---------- Drawing helpers ----------
// Each colour of glow is painted once and then stretched, which is far quicker than a new gradient every time.
const glows=new Map();
function glow(x,cx,cy,r,color,a=1){if(r<=0||a<=0)return;let c=glows.get(color);if(!c){c=document.createElement('canvas');c.width=c.height=256;const y=c.getContext('2d'),g=y.createRadialGradient(128,128,0,128,128,128);g.addColorStop(0,color);g.addColorStop(1,'transparent');y.fillStyle=g;y.fillRect(0,0,256,256);glows.set(color,c);}x.save();x.globalAlpha*=clamp(a);x.globalCompositeOperation='lighter';x.drawImage(c,cx-r,cy-r,r*2,r*2);x.restore();}
function fill(x,w,h,color,a=1){if(a<=0)return;x.save();x.globalAlpha=a;x.fillStyle=color;x.fillRect(-w,-h,w*3,h*3);x.restore();}
function ring(x,cx,cy,r,width,color,a){if(a<=0||r<=0||width<=0)return;x.save();x.globalAlpha*=a;x.lineWidth=width;x.strokeStyle=color;x.beginPath();x.arc(cx,cy,r,0,TAU);x.stroke();x.restore();}
/** Turning beams of light. `color(i)` picks each beam's colour. */
function beams(x,cx,cy,r,count,turn,width,color,a){if(a<=0)return;x.save();x.translate(cx,cy);x.rotate(turn);x.globalCompositeOperation='lighter';for(let i=0;i<count;i++){const g=x.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,color(i));g.addColorStop(1,'transparent');x.globalAlpha=a*(.55+.45*rnd(i,3));x.fillStyle=g;x.beginPath();x.moveTo(0,0);x.arc(0,0,r,-width*(.6+rnd(i)),width*(.6+rnd(i,2)));x.fill();x.rotate(TAU/count);}x.restore();}
function shake(x,S,t,hits,power){let v=0;for(const at of hits)if(t>=at)v+=Math.exp(-(t-at)*9);v*=power*S;x.translate(Math.sin(t*91)*v,Math.cos(t*77)*v);}
function shape(x,points){x.beginPath();points.forEach(([a,b],i)=>i?x.lineTo(a,b):x.moveTo(a,b));x.closePath();}
/** An ornate gold key, pointing down from its bow. `s` is about a fifth of its length. */
function key(x,s,a='#fff0a8',b='#d98f1c',gem='#ff5bb0'){
 const g=x.createLinearGradient(-s,0,s,0);g.addColorStop(0,b);g.addColorStop(.4,a);g.addColorStop(1,b);x.lineJoin='round';x.lineWidth=s*.16;x.strokeStyle=INK;x.fillStyle=g;
 x.beginPath();x.rect(-s*.17,-s*.1,s*.34,s*3.5);x.rect(s*.1,s*2.3,s*.75,s*.34);x.rect(s*.1,s*2.85,s*.55,s*.4);x.stroke();x.fill();
 x.beginPath();x.rect(-s*.4,s*.1,s*.8,s*.26);x.stroke();x.fill();
 for(const [cx,cy]of [[-.62,-.55],[.62,-.55],[0,-1.4]]){x.beginPath();x.arc(cx*s,cy*s,s*.56,0,TAU);x.stroke();x.fill();}
 for(const [cx,cy]of [[-.62,-.55],[.62,-.55],[0,-1.4]]){x.beginPath();x.arc(cx*s,cy*s,s*.24,0,TAU);x.fillStyle=INK;x.fill();}
 x.fillStyle=gem;shape(x,[[0,-s*1.12],[s*.36,-s*.72],[0,-s*.2],[-s*.36,-s*.72]]);x.stroke();x.fill();x.fillStyle='#fff';shape(x,[[-s*.05,-s*.95],[-s*.22,-s*.72],[-s*.05,-s*.6]]);x.fill();
}
/** The pet as pictures the canvas can use: a flat silhouette in any colour. */
function silhouettes(id){
 const box=petSVG(id,{shine:false}).replace('viewBox="-8 0 216 200"','viewBox="-20 -16 240 240"').replace('<svg ','<svg width="720" height="720" '),img=new Image();let ready=false;const made=new Map();
 const loaded=new Promise(r=>{img.onload=()=>{ready=true;r();};img.onerror=r;});img.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(box);
 const tinted=color=>{if(!ready)return null;let c=made.get(color);if(!c){c=document.createElement('canvas');c.width=c.height=720;const x=c.getContext('2d');x.drawImage(img,0,0,720,720);
  // Drop the soft glows, so only the solid shape is left.
  try{const d=x.getImageData(0,0,720,720);for(let i=3;i<d.data.length;i+=4)d.data[i]=Math.max(0,Math.min(255,(d.data[i]-150)*3));x.putImageData(d,0,0);}catch{}
  x.globalCompositeOperation='source-in';x.fillStyle=color;x.fillRect(0,0,720,720);made.set(color,c);}return c;};
 // The shape with its glowing rim, on a bigger sheet so the rim isn't cut off.
 const rimmed=(color,rim)=>{const id=color+rim;let c=made.get(id);if(!c){const flat=tinted(color);if(!flat)return null;c=document.createElement('canvas');c.width=c.height=960;const x=c.getContext('2d');x.shadowColor=rim;x.shadowBlur=50;x.drawImage(flat,120,120);x.drawImage(flat,120,120);made.set(id,c);}return c;};
 return {loaded,draw(x,cx,cy,size,color,rim='',a=1){if(a<=0)return;const c=rim?rimmed(color,rim):tinted(color),s=rim?size*4/3:size;if(!c)return;x.save();x.globalAlpha*=a;x.drawImage(c,cx-s/2,cy-s/2,s,s);x.restore();}};
}

// ---------- Legendary: the Star Forge ----------
const SLAMS=[.55,.82,1.07,1.3,1.5];
function legendary({w,h,S,cx,cy,sil}){
 const R=S*.29,tip=(i,r)=>[Math.cos(-Math.PI/2+i*TAU/10)*r,Math.sin(-Math.PI/2+i*TAU/10)*r];
 return (x,t)=>{
  const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#160802');bg.addColorStop(.6,'#4a1c04');bg.addColorStop(1,'#b8520c');x.fillStyle=bg;x.fillRect(0,0,w,h);
  shake(x,S,t,SLAMS,.022);const whole=span(t,1.5,1.9),pressed=span(t,2.7,3.25),burst=span(t,3.25,LEGENDARY);
  // Heat from the forge floor, and light turning behind the star.
  glow(x,cx,h*1.05,S*(.75+.05*Math.sin(t*9)),'#ff8a1e',.8);beams(x,cx,cy,Math.hypot(w,h)*.7,14,t*.35,.1,i=>i%2?'#ffb52e':'#ff7a1e',whole*.5+burst*.6);
  // Molten sparks spiral in to be used.
  x.save();x.globalCompositeOperation='lighter';for(let i=0;i<130;i++){const k=(t*.85+rnd(i))%1,on=span(t,.1,.5)*(1-pressed),r=mix(S*(.5+rnd(i,1)*.6),R*.2,inCubic(k)),a=rnd(i,2)*TAU+k*3.4;x.globalAlpha=on*Math.sin(k*Math.PI);x.strokeStyle=['#ffe08a','#ffae2e','#fff6d0'][i%3];x.lineWidth=S*(.002+rnd(i,4)*.004);x.beginPath();x.moveTo(cx+Math.cos(a)*r,cy+Math.sin(a)*r);x.lineTo(cx+Math.cos(a-.09)*(r+S*.035),cy+Math.sin(a-.09)*(r+S*.035));x.stroke();}x.restore();
  // Five points of the star fly in and are hammered into place.
  const size=(1+.07*Math.sin(whole*Math.PI))*(1-.34*smooth(pressed))+burst*3.4;
  x.save();x.translate(cx+(pressed>0&&!burst?Math.sin(t*140)*S*.007*pressed:0),cy);x.scale(size,size);x.rotate(inCubic(span(t,2,3.25))*TAU*.8);x.globalAlpha=1-burst;x.lineJoin='round';
  for(let i=0;i<5;i++){
   const k=span(t,SLAMS[i]-.42,SLAMS[i]);if(!k)continue;const d=inCubic(1-k)*S*.95,[ox,oy]=tip(i*2,1);x.save();x.translate(ox*d,oy*d);x.rotate((1-k)*2.6);
   const p=[[0,0],tip(i*2-1,R*.44),tip(i*2,R),tip(i*2+1,R*.44)],hot=Math.exp(-Math.max(0,t-SLAMS[i])*2.6);
   shape(x,p);x.lineWidth=S*.014;x.strokeStyle='#2c1204';x.stroke();const g=x.createRadialGradient(0,0,0,0,0,R);g.addColorStop(0,'#fff8d8');g.addColorStop(.5,'#ffc93c');g.addColorStop(1,'#f08a14');x.fillStyle=g;x.fill();
   shape(x,[[0,0],tip(i*2,R),tip(i*2+1,R*.44)]);x.fillStyle='#b8560a66';x.fill();shape(x,p);x.fillStyle='#fff';x.globalAlpha*=hot*.95;x.fill();x.restore();
  }
  x.restore();
  for(const at of SLAMS){const k=span(t,at,at+.55);if(k>0&&k<1){ring(x,cx,cy,R*(.3+k*2.2),S*.022*(1-k),'#ffe9a8',1-k);for(let i=0;i<14;i++){const a=rnd(i,at)*TAU,r=R*(.6+outCubic(k)*(1+rnd(i,at+1)*1.5));x.globalAlpha=1-k;x.fillStyle='#fff0b0';x.fillRect(cx+Math.cos(a)*r,cy+Math.sin(a)*r+k*k*S*.18,S*.008,S*.008);x.globalAlpha=1;}}}
  // Someone is in there.
  sil.draw(x,cx,cy,R*1.05*(1-.34*pressed),'#3a1503','',smooth(span(t,1.95,2.5))*(1-burst));
  glow(x,cx,cy,S*(.25+whole*.2+pressed*.35+burst*1.6),'#ffd866',whole*.45+pressed*.5+burst);fill(x,w,h,'#fff8df',inCubic(burst));
 };
}
const legendaryCues=[[.05,(tone,noise)=>noise(0,1.4,180,.5,'lowpass',420)],...SLAMS.map((at,i)=>[at,(tone,noise)=>{noise(0,.09,3400,.7);tone([392,440,523,587,784][i],0,.55,'triangle',.4);tone([392,440,523,587,784][i]*2.76,0,.22,'sine',.18);tone(95,0,.16,'sine',.8,48);}]),[1.95,tone=>{for(let i=0;i<6;i++)tone([523,659,784,1047,1319,1568][i],i*.09,.5,'triangle',.2);}],[2.6,(tone,noise)=>{noise(0,.7,350,.5,'bandpass',5600);tone(130,0,.7,'sawtooth',.12,1046);}],[3.27,(tone,noise)=>{noise(0,.9,2200,1,'bandpass',300);tone(80,0,.7,'sine',1,36);[523,659,784,1047].forEach(f=>tone(f,0,1.3,'triangle',.2));}]];

// ---------- Mythic: the Eclipse ----------
const SLASHES=[2.35,2.8,3.25],CRACKS=[4.05,4.6,5.1],BREAK=5.65;
function mythic({w,h,S,cx,cy,sil,copy}){
 const far=Math.hypot(w,h)*.62,SPOKES=15,spoke=i=>(i+rnd(i%SPOKES,5)*.7)/SPOKES*TAU,at=(i,j)=>{const r=[0,far*.2,far*.52,far*1.2][j]*(j&&j<3?.7+rnd(i%SPOKES,j+8)*.6:1),a=spoke(i)+(j===2?(rnd(i%SPOKES,12)-.5)*.16:0);return [cx+Math.cos(a)*r,cy+Math.sin(a)*r];};
 // The panes of sky the cracks cut out.
 const panes=[];for(let i=0;i<SPOKES;i++)for(let j=0;j<3;j++)panes.push(j?[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)]:[at(i,0),at(i,1),at(i+1,1)]);
 let broken=null;
 const sky=(x,t)=>{
  const bg=x.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#0b0210');bg.addColorStop(.55,'#4a0626');bg.addColorStop(1,'#a81238');x.fillStyle=bg;x.fillRect(0,0,w,h);
  x.save();shake(x,S,t,[...SLASHES,...CRACKS,...CRACKS],.02);
  const rise=outCubic(span(t,0,1.3)),my=mix(h+S*.4,cy,rise),M=S*.27,cover=smooth(span(t,1.05,2.05)),dark=span(t,1.75,2.1);
  for(let i=0;i<60;i++){x.globalAlpha=.25+.6*Math.abs(Math.sin(t*1.4+i));x.fillStyle='#ffd3e0';x.fillRect(rnd(i)*w,rnd(i,1)*h*.8,S*.004,S*.004);}x.globalAlpha=1;
  // The corona only shows once the moon is covered.
  beams(x,cx,my,S*(.75+.1*Math.sin(t*3)),18,t*.12,.07,i=>i%3?'#ff2f68':'#ffb0c8',dark*.9);glow(x,cx,my,S*(.62+dark*.2),'#ff2458',.6+dark*.4);
  const g=x.createRadialGradient(cx-M*.35,my-M*.35,M*.1,cx,my,M);g.addColorStop(0,'#ffe0d8');g.addColorStop(.6,'#ff6a72');g.addColorStop(1,'#b01c40');x.fillStyle=g;x.beginPath();x.arc(cx,my,M,0,TAU);x.fill();
  x.fillStyle='#8c163455';for(const [a,b,r]of [[-.4,-.2,.2],[.3,.35,.26],[.35,-.45,.13],[-.25,.5,.14],[.02,-.05,.1]]){x.beginPath();x.arc(cx+a*M,my+b*M,r*M,0,TAU);x.fill();}
  if(cover>0){x.save();x.beginPath();x.arc(cx,my,M*1.012,0,TAU);x.clip();x.fillStyle='#050108';x.beginPath();x.arc(cx+mix(M*2.2,0,cover),my-mix(M*.8,0,cover),M*1.02,0,TAU);x.fill();x.restore();ring(x,cx,my,M,S*.007,'#fff0f4',dark);glow(x,cx+M*.7,my-M*.7,M*.75*(1+.1*Math.sin(t*20)),'#fff',Math.sin(clamp(span(t,1.85,2.5))*Math.PI));}
  // Black clouds slide past the horizon.
  for(let i=0;i<9;i++){const px=((rnd(i)+t*(.03+rnd(i,2)*.05))%1.3-.15)*w,py=h*(.78+rnd(i,1)*.24);x.fillStyle=i%2?'#12030f':'#1f0516';for(let j=0;j<4;j++){x.beginPath();x.ellipse(px+(j-1.5)*S*.13,py+(j%2)*S*.02,S*.15,S*.055,0,0,TAU);x.fill();}}
  // Three slashes, each a closer look at whoever is coming.
  SLASHES.forEach((from,i)=>{const k=outCubic(span(t,from,from+.22)),out=inCubic(span(t,3.75,3.98));if(!k||out===1)return;const d=i%2?-1:1,H=h*.245,y=h*(.2+i*.3),slant=S*.1;x.save();x.translate(d*(1-k)*w*1.2-d*out*w*1.3,0);shape(x,[[-w*.1,y-H/2+slant],[w*1.1,y-H/2-slant],[w*1.1,y+H/2-slant],[-w*.1,y+H/2+slant]]);x.fillStyle='#fff';x.lineWidth=S*.018;x.strokeStyle='#fff';x.stroke();x.clip();
   const s=x.createLinearGradient(0,0,w,0);s.addColorStop(d>0?0:1,'#ff9ab8');s.addColorStop(d>0?1:0,'#c01048');x.fillStyle=s;x.fillRect(-w*.1,0,w*1.2,h);x.strokeStyle='#fff';x.lineWidth=S*.004;for(let j=0;j<16;j++){const px=((rnd(j,i)+d*t*1.8)%1+1)%1*w*1.3-w*.15,py=y+(rnd(j,i+4)-.5)*H*1.6;x.globalAlpha=.5;x.beginPath();x.moveTo(px,py);x.lineTo(px+S*.2,py-S*.034);x.stroke();}x.globalAlpha=1;
   const big=S*[1.15,1.5,1.9][i];sil.draw(x,w*[.36,.62,.5][i]+d*(t-from)*S*.05,y+big*[-.12,.06,.2][i],big,'#22020f');x.restore();});
  if(t>3.9){const k=span(t,3.95,4.3);sil.draw(x,cx,cy,M*1.7*mix(.7,1,outBack(k)),'#050108','#ff6a92',k);}
  x.restore();
 };
 const cracks=(x,t)=>{
  CRACKS.forEach((from,n)=>{const k=outCubic(span(t,from,from+.16));if(!k)return;x.save();x.lineJoin='round';
   for(const [width,color]of [[S*.013,'#ff2f68'],[S*.0045,'#fff']]){x.strokeStyle=color;x.lineWidth=width;for(let i=0;i<SPOKES;i++){if(i%3>n)continue;x.beginPath();x.moveTo(...at(i,0));for(let j=1;j<=n+1;j++){const [a,b]=at(i,j-1),[c,d]=at(i,j);x.lineTo(mix(a,c,j===n+1?k:1),mix(b,d,j===n+1?k:1));}x.stroke();if(n){x.beginPath();x.moveTo(...at(i,n));x.lineTo(...at(i+1,n));x.stroke();}}}x.restore();
   // One bolt of lightning per hit.
   const b=span(t,from,from+.34);if(b<1){x.save();x.globalAlpha=1-b;x.strokeStyle='#fff';x.shadowColor='#ff5b8e';x.shadowBlur=S*.05;x.lineWidth=S*.012*(1-b*.6);const side=[.16,.86,.36][n];x.beginPath();x.moveTo(w*side,-10);for(let j=1;j<=9;j++)x.lineTo(mix(w*side,cx,j/9)+(j<9?(rnd(j,n)-.5)*S*.17:0),cy*j/9);x.stroke();x.restore();}});
 };
 return (x,t)=>{
  if(t<BREAK){sky(x,t);cracks(x,t);fill(x,w,h,'#ffd6e2',CRACKS.reduce((a,c)=>a+(t>=c?Math.exp(-(t-c)*11)*.32:0),0));return;}
  // The sky falls out of its frame, a pane at a time.
  broken??=copy(y=>{sky(y,BREAK-.01);cracks(y,BREAK-.01);});const k=span(t,BREAK,MYTHIC);
  const dawn=x.createRadialGradient(cx,cy,0,cx,cy,far);dawn.addColorStop(0,'#fff4f6');dawn.addColorStop(1,'#ff7fa4');x.fillStyle=dawn;x.fillRect(0,0,w,h);beams(x,cx,cy,far*1.2,20,t*.8,.08,()=>'#ff8fb2',.6);sil.draw(x,cx,cy,S*mix(.46,.78,outCubic(k)),'#4a0626','#ff2f68',1-k*.4);
  panes.forEach((p,i)=>{const mx=p.reduce((a,q)=>a+q[0],0)/p.length,my=p.reduce((a,q)=>a+q[1],0)/p.length,d=Math.hypot(mx-cx,my-cy)/far,e=span(k,d*.22,1),fly=outCubic(e)*S*(.5+rnd(i)*.7),a=Math.atan2(my-cy,mx-cx);x.save();x.translate(mx+Math.cos(a)*fly,my+Math.sin(a)*fly+e*e*S*.9);x.rotate((rnd(i,3)-.5)*4*e);x.scale(1+e*.5,(1+e*.5)*Math.cos(e*2.4*(.4+rnd(i,6))));x.translate(-mx,-my);x.globalAlpha=1-inCubic(e);shape(x,p);x.save();x.clip();x.drawImage(broken,0,0,w,h);x.restore();x.lineWidth=S*.006;x.strokeStyle='#fff';x.stroke();x.restore();});
  fill(x,w,h,'#fff',inCubic(span(t,6.05,MYTHIC)));
 };
}
const mythicCues=[[0,(tone,noise)=>{tone(55,0,2.2,'sawtooth',.16,65);tone(82,0,2.2,'triangle',.3);noise(0,1.6,160,.5,'lowpass',500);}],[1.05,tone=>{tone(330,0,1,'sine',.2,196);tone(311,.05,1,'sine',.2,185);}],[1.95,tone=>{for(const f of [147,220,311,440])tone(f,0,1.4,'triangle',.22);tone(1760,0,.9,'sine',.16);}],...SLASHES.map((at,i)=>[at,(tone,noise)=>{noise(0,.24,900+i*500,1,'bandpass',5200);tone(110*(1+i*.2),.12,.3,'sawtooth',.22,55);}]),[3.75,(tone,noise)=>noise(0,.25,4200,.6,'bandpass',700)],...CRACKS.map((at,i)=>[at,(tone,noise)=>{noise(0,.16,4600,1,'highpass');noise(.03,.55,240,1,'lowpass',60);for(let j=0;j<5+i*3;j++)tone(2400+rnd(j,i)*3600,j*.022,.08,'triangle',.16);}]),[5.3,tone=>tone(98,0,.35,'sawtooth',.2,392)],[BREAK,(tone,noise)=>{noise(0,1.1,5200,1,'highpass');noise(0,.8,300,1,'lowpass',50);tone(65,0,1,'sine',1,30);for(let j=0;j<20;j++)tone(1800+rnd(j,9)*4200,j*.035,.14,'triangle',.13);[294,440,587,880,1175].forEach((f,i)=>tone(f,.1+i*.05,1.4,'triangle',.2));}]];

// ---------- Godly: the Vault ----------
const HUES=['#ff5b8e','#ffb03a','#ffe27a','#6affb0','#5ac8ff','#b88aff'];
const LAMPS=Array.from({length:12},(_,i)=>3.7+i*.13),KEY_IN=5.95,TURN=6.45;
function godly({w,h,S,cx,cy,sil,pack,extra}){
 const G=S*.33,OPEN=7+extra,OUT=8.75+extra,END=VAULT+extra,far=Math.hypot(w,h);
 const door=(x,t,spin)=>{
  // One half of the gate is drawn twice, clipped left and right, so the two sides always match.
  const g=x.createRadialGradient(-G*.3,-G*.4,G*.1,0,0,G*1.1);g.addColorStop(0,'#fff2b8');g.addColorStop(.35,'#f0b83a');g.addColorStop(.8,'#a8640f');g.addColorStop(1,'#5c3006');
  x.lineWidth=S*.012;x.strokeStyle=INK;x.fillStyle=g;x.beginPath();x.arc(0,0,G,0,TAU);x.fill();x.stroke();
  x.fillStyle=pack.colors[2];x.beginPath();x.arc(0,0,G*.8,0,TAU);x.fill();x.stroke();
  x.save();x.rotate(spin);for(let i=0;i<12;i++){x.save();x.rotate(i*TAU/12);shape(x,[[0,-G*.76],[G*.1,-G*.44],[0,-G*.34],[-G*.1,-G*.44]]);x.fillStyle=i%2?pack.colors[0]:pack.colors[1];x.fill();x.lineWidth=S*.005;x.stroke();x.fillStyle='#ffffff55';shape(x,[[0,-G*.76],[0,-G*.34],[-G*.1,-G*.44]]);x.fill();x.restore();}x.restore();
  for(let i=0;i<12;i++){const a=i*TAU/12-Math.PI/2,on=span(t,LAMPS[i],LAMPS[i]+.08),px=Math.cos(a)*G*.9,py=Math.sin(a)*G*.9;x.fillStyle=on?HUES[i%6]:'#3c2208';x.lineWidth=S*.006;x.beginPath();x.arc(px,py,G*.058,0,TAU);x.fill();x.stroke();if(on){x.fillStyle='#fff';x.beginPath();x.arc(px-G*.015,py-G*.015,G*.02,0,TAU);x.fill();glow(x,px,py,G*.26,HUES[i%6],.75);}}
  x.fillStyle=g;x.lineWidth=S*.01;x.beginPath();x.arc(0,0,G*.31,0,TAU);x.fill();x.stroke();
  x.save();x.rotate(smooth(span(t,TURN,TURN+.35))*Math.PI/2);x.fillStyle='#0b0612';x.beginPath();x.arc(0,-G*.05,G*.1,0,TAU);x.fill();shape(x,[[-G*.045,0],[G*.045,0],[G*.085,G*.18],[-G*.085,G*.18]]);x.fill();x.restore();
 };
 return (x,t)=>{
  x.fillStyle='#030208';x.fillRect(0,0,w,h);const arrive=span(t,2.7,3.5),open=smooth(span(t,OPEN,OUT)),out=span(t,OUT,END),gal=extra?smooth(span(t,7,8.3))*(1-out):0;
  x.save();shake(x,S,t,[KEY_IN,TURN+.33,OPEN,OPEN+.05],.02);if(open&&!out)x.translate(Math.sin(t*80)*S*.003*open,Math.cos(t*70)*S*.003*open);
  // A single key drops through the dark.
  if(t<1.5){const k=span(t,.15,1.35),y=mix(-S*.3,cy,outCubic(k)),z=1+inCubic(span(t,1.05,1.5))*16;glow(x,cx,y,S*.42*z,'#ffe27a',.55*span(t,.1,.5));x.save();x.translate(cx,y);x.scale(z*Math.cos(t*5.2),z);x.translate(0,-S*.03);x.globalAlpha=1-span(t,1.35,1.5);key(x,S*.05);x.restore();for(let i=0;i<22;i++){const a=(t*1.3+rnd(i))%1;x.globalAlpha=(1-a)*span(t,.2,.5);x.fillStyle='#fff2b0';x.fillRect(cx+(rnd(i,1)-.5)*S*.2,y-a*S*.4,S*.006,S*.006);}x.globalAlpha=1;}
  // Straight through the stars, getting faster.
  const warp=span(t,1.3,1.7)*(1-span(t,3,3.6));
  if(warp>0){x.save();x.translate(cx,cy);x.rotate(t*.25);x.globalCompositeOperation='lighter';x.lineCap='round';const travel=(t-1.3)*.55+(t-1.3)**2*.45;for(let i=0;i<260;i++){const k=(rnd(i)+travel)%1,a=rnd(i,1)*TAU,r=k**2.2*far*.75,len=r*(.12+.2*span(t,1.5,2.7));x.globalAlpha=warp*clamp(k*3);x.strokeStyle=i%4?HUES[i%6]:'#fff';x.lineWidth=S*(.0015+k*.008);x.beginPath();x.moveTo(Math.cos(a)*r,Math.sin(a)*r);x.lineTo(Math.cos(a)*(r+len),Math.sin(a)*(r+len));x.stroke();}
   for(let i=0;i<7;i++){const k=(i/7+travel*.7)%1;ring(x,0,0,k**2*far*.7,S*.02*k,HUES[i%6],warp*.45*(1-k));}x.restore();glow(x,cx,cy,S*.3*(1+span(t,2.2,3)),'#fff',warp*.8);}
  // Still water: a coloured nebula and the gate.
  if(arrive>0){
   x.globalAlpha=arrive;for(let i=0;i<110;i++){x.fillStyle=i%5?'#fff':HUES[i%6];const b=.3+.7*Math.abs(Math.sin(t*1.7+i*2));x.globalAlpha=arrive*b;const s=S*(.002+rnd(i,2)*.004);x.fillRect(rnd(i)*w,rnd(i,1)*h,s,s);}x.globalAlpha=1;
   for(let i=0;i<5;i++)glow(x,cx+Math.cos(i*1.26+t*.16)*S*.55,cy+Math.sin(i*1.26+t*.16)*S*.34,S*.55,[pack.colors[0],pack.colors[1],...HUES][i*2%8],arrive*.24);
   // Each pack's rarest flagship: a whole galaxy wakes up behind the gate.
   if(gal>0){x.save();x.translate(cx,cy);x.scale(1,.62);x.rotate(t*.9);x.globalCompositeOperation='lighter';for(let i=0;i<1100;i++){const k=rnd(i),r=(.1+k*1.2)*S*gal,a=(i%4)*TAU/4+k*5.2+(rnd(i,1)-.5)*.55;x.globalAlpha=gal*(1-k*.4)*(.6+.4*Math.abs(Math.sin(t*3+i)));x.fillStyle=k<.25?'#fff4c8':HUES[(i+Math.floor(k*6))%6];const s=S*(.005+rnd(i,3)**2*.016);x.beginPath();x.ellipse(Math.cos(a)*r,Math.sin(a)*r,s*.5,s*.8,0,0,TAU);x.fill();}x.restore();for(let i=0;i<6;i++){const a=t*.9+i*TAU/6;glow(x,cx+Math.cos(a)*S*.5*gal,cy+Math.sin(a)*S*.3*gal,S*.36,HUES[i],gal*.4);}glow(x,cx,cy,S*.8*gal,'#ffe9b0',gal*.8);}
   const near=mix(.06,1,outCubic(arrive))*(1+inCubic(out)*1.4),apart=open*G*1.25;
   // What's behind the doors: every colour at once, and a shape.
   if(open>0){beams(x,cx,cy,far,24,t*.22,.085,i=>HUES[i%6],open*.85+out*.15);glow(x,cx,cy,S*(.3+open*.55+out),'#fff6d0',open);for(let i=0;i<4;i++){const k=((t-OPEN)*.75+i/4)%1;ring(x,cx,cy,G*(.6+k*2.6),S*.014*(1-k),HUES[(i+Math.floor(t*2))%6],open*(1-k));}sil.draw(x,cx,cy,G*mix(.9,1.75,open)*(1+out*.7),'#1a1030','#fff',span(t,OPEN+.25,OPEN+.9));}
   for(const side of [-1,1]){x.save();x.translate(cx+side*apart*near,cy);x.scale(near,near);x.globalAlpha=1-out;x.beginPath();x.rect(side<0?-G*1.3:0,-G*1.3,G*1.3,G*2.6);x.clip();door(x,t,t*.25+gal*4);x.restore();}
   if(open<.02&&t>TURN+.3){const k=span(t,TURN+.33,TURN+.6);x.save();x.globalAlpha=k;x.fillStyle='#fff';x.shadowColor='#ffe27a';x.shadowBlur=S*.05;x.fillRect(cx-S*.003,cy-G,S*.006,G*2);x.restore();}
   // Twelve keys circle in, and each one lights a lamp.
   for(let i=0;i<12;i++){const k=span(t,3+i*.05,LAMPS[i]);if(k<=0||k>=1)continue;const e=smooth(k),a=i*TAU/12-Math.PI/2+(1-e)*3.6,r=mix(S*.95,G*.9,e);x.save();x.translate(cx+Math.cos(a)*r,cy+Math.sin(a)*r);x.rotate(a+Math.PI/2+(1-e)*5);x.globalAlpha=clamp(k*5);key(x,S*.017,'#fff','#ffd34a',HUES[i%6]);x.restore();}
   // The key from the start comes back, huge, and turns.
   const come=span(t,5.35,KEY_IN);if(come>0&&open<.6){const e=inCubic(come),turn=smooth(span(t,TURN,TURN+.35))*Math.PI/2,s=S*mix(.16,.047,e);x.save();x.translate(mix(cx+S*.3,cx,e),mix(h+S*.6,cy,e));x.rotate((1-e)*-2.4+turn);x.scale(near,near);x.globalAlpha=1-open/.6;if(come===1)x.translate(0,-s*.6);key(x,s);x.restore();glow(x,cx,cy,G*.9,'#fff2b0',Math.exp(-Math.max(0,t-KEY_IN)*4)*(come===1?1:0));}
   for(const at of [KEY_IN,TURN+.33,OPEN]){const k=span(t,at,at+.8);if(k>0&&k<1)ring(x,cx,cy,G*(.3+outCubic(k)*3),S*.03*(1-k),'#fff2b0',1-k);}
  }
  x.restore();fill(x,w,h,'#000',1-span(t,0,.3));fill(x,w,h,'#fff',Math.exp(-Math.abs(t-3)*7)*.45*(t<3?span(t,2.8,3):1)+inCubic(out));
 };
}
const godlyCues=extra=>{
 const open=7+extra,out=8.75+extra;
 const cues=[[.15,tone=>{for(let i=0;i<8;i++)tone(3000+rnd(i)*3200,i*.09,.2,'triangle',.14);tone(1568,0,1.2,'sine',.16);}],[1.2,(tone,noise)=>{noise(0,1.8,200,.8,'bandpass',4800);tone(70,0,1.8,'sawtooth',.16,560);tone(105,0,1.8,'triangle',.24,840);}],[3,(tone,noise)=>{noise(0,1,700,.8,'lowpass',90);for(const f of [131,196,262,392])tone(f,0,2.6,'triangle',.18);}],...LAMPS.map((at,i)=>[at,tone=>{const f=[392,440,494,523,587,659,698,784,880,988,1047,1175][i];tone(f,0,.4,'triangle',.32);tone(f*2,.01,.25,'sine',.16);}]),[5.35,(tone,noise)=>noise(0,.6,500,.8,'bandpass',3200)],[KEY_IN,(tone,noise)=>{noise(0,.12,1500,1);tone(70,0,.4,'sine',1,40);tone(1175,0,.6,'triangle',.25);}],[TURN,(tone,noise)=>{for(let i=0;i<7;i++)noise(i*.045,.03,2400+i*250,.9);noise(.33,.3,300,1,'lowpass',80);tone(98,.33,.6,'sine',1,45);}],
  [open,(tone,noise)=>{noise(0,1.7,140,1,'lowpass',900);[131,196,262,330,392,523,659].forEach((f,i)=>{tone(f,i*.05,2.3,'sawtooth',.05);tone(f*2,i*.09,2.1,'triangle',.13);});}],[out-.15,(tone,noise)=>{noise(0,.95,500,.8,'bandpass',7000);tone(196,0,.95,'sawtooth',.12,1568);}]];
 if(extra)cues.push([7,(tone,noise)=>{noise(0,2.2,300,.5,'bandpass',2600);for(let i=0;i<22;i++)tone([523,587,659,784,880,1047,1175,1319,1568,1760,2093][i%11]*(i>10?2:1),i*.095,.5,'sine',.13);tone(65,0,2.4,'triangle',.5,98);}]);
 return cues;
};

/**
 * Plays the cutscene for a Legendary, Mythic or Godly pet inside `host`.
 * `sound(fn)` is called with a scheduler for each cue. Returns {done, skip, seek}; `done` resolves on the last (white) frame.
 */
export function playScene(host,id,pack,sound=()=>{},{paused=false}={}){
 const pet=PET[id],end=sceneLength(id),extra=end-VAULT>0&&pet.tier==='g'?GALAXY:0,canvas=document.createElement('canvas'),x=canvas.getContext('2d'),sil=silhouettes(id);
 canvas.className='ga-scene';host.append(canvas);let paint,sharp=1.5,slow=0,k=1,w=0,h=0,raf=0,t=0,last=0,finish;const cues=[...(pet.tier==='l'?legendaryCues:pet.tier==='m'?mythicCues:godlyCues(extra))].sort((a,b)=>a[0]-b[0]);
 const copy=draw=>{const c=document.createElement('canvas');c.width=canvas.width;c.height=canvas.height;const y=c.getContext('2d');y.setTransform(k,0,0,k,0,0);draw(y);return c;};
 const size=()=>{w=host.clientWidth||innerWidth;h=host.clientHeight||innerHeight;k=Math.min(sharp,devicePixelRatio||1);canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);paint=(pet.tier==='l'?legendary:pet.tier==='m'?mythic:godly)({w,h,S:Math.min(w*1.25,h),cx:w/2,cy:h*.47,sil,pack,extra,copy});};
 const frame=at=>{x.setTransform(k,0,0,k,0,0);x.globalAlpha=1;x.save();paint(x,Math.min(at,end));x.restore();};
 const done=new Promise(r=>finish=()=>{cancelAnimationFrame(raf);removeEventListener('resize',size);r();});
 // A slow frame or a hidden tab holds the scene still instead of jumping past part of it.
 const step=now=>{const gap=now-last;t+=Math.min(.1,gap/1000);last=now;
  // A device that can't keep up gets a softer picture instead of a slower one.
  slow=gap>26&&gap<400?slow+1:Math.max(0,slow-.5);if(slow>10&&sharp>.6){sharp=Math.max(.6,k*.75);slow=0;size();}while(cues.length&&cues[0][0]<=t)sound(cues.shift()[1]);try{frame(t);}catch(e){console.error(e);t=end;}if(t>=end)finish();else raf=requestAnimationFrame(step);};
 size();addEventListener('resize',size);if(!paused)Promise.race([sil.loaded,new Promise(r=>setTimeout(r,400))]).then(()=>{last=performance.now();raf=requestAnimationFrame(step);});
 return {done,skip:finish,loaded:sil.loaded,seek:frame,remove:()=>canvas.remove()};
}
