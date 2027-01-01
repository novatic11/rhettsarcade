// Wood and scrap metal, painted on canvas. Signs, menus, the HUD and the wrist gauge all share it.
const rng=s=>()=>{s=(s*16807+11)%2147483647;return s/2147483647;};
export const FONT='"Saira Stencil One","Impact","Roboto Condensed","Arial Narrow",sans-serif';
export const PAINT={bone:'#dccfae',rust:'#b4512e',old:'#c99a3f',dim:'#9a8d72',ink:'#1a1510'};
/** One weathered plank. ragged cuts the ends unevenly and leaves them see-through. */
export function plank(x,X,Y,W,H,{seed=1,tone=0,ragged=0,nails=true,dark=1}={}){
 const r=rng(seed*7919+3),base=[[92,68,46],[104,80,56],[80,62,46],[98,86,70]][(seed+tone)%4],c=(k)=>`rgb(${base.map(v=>Math.round(v*k*dark)).join()})`;
 x.save();x.beginPath();const e=()=>ragged*(r()*.9+.1);x.moveTo(X+e(),Y+r()*H*.04);x.lineTo(X+W-e(),Y+r()*H*.05);const n=5;if(ragged)for(let i=1;i<n;i++)x.lineTo(X+W-e(),Y+H*i/n);x.lineTo(X+W-e(),Y+H-r()*H*.05);x.lineTo(X+e(),Y+H-r()*H*.04);if(ragged)for(let i=n-1;i>0;i--)x.lineTo(X+e(),Y+H*i/n);x.closePath();x.clip();
 x.fillStyle=c(1);x.fillRect(X,Y,W,H);
 for(let i=0;i<Math.max(5,H/7);i++){const y=Y+r()*H,h=1+r()*H*.07,a=(r()-.5)*H*.1;x.fillStyle=c(.66+r()*.62);x.globalAlpha=.35+r()*.35;x.beginPath();x.moveTo(X,y);x.bezierCurveTo(X+W*.3,y+a,X+W*.6,y-a,X+W,y+a*.5);x.lineTo(X+W,y+a*.5+h);x.bezierCurveTo(X+W*.6,y-a+h*.5,X+W*.3,y+a+h*.5,X,y+h);x.fill();}
 x.globalAlpha=1;if(r()<.75){const kx=X+W*(.15+r()*.7),ky=Y+H*(.3+r()*.4),s=H*.13;for(const [k,f] of [[1,.55],[.62,.8],[.3,.35]]){x.fillStyle=c(f);x.beginPath();x.ellipse(kx,ky,s*k*1.7,s*k,0,0,7);x.fill();}}
 x.strokeStyle=c(.28);x.lineWidth=Math.max(1,H*.018);for(let i=0;i<2;i++){const sx=r()<.5?X:X+W,d=sx===X?1:-1,y=Y+H*(.2+r()*.6);x.beginPath();x.moveTo(sx,y);x.lineTo(sx+d*W*.05,y+H*.03);x.lineTo(sx+d*W*(.09+r()*.1),y-H*.02);x.stroke();}
 x.fillStyle='rgba(255,236,200,.13)';x.fillRect(X,Y,W,Math.max(1,H*.035));x.fillStyle='rgba(0,0,0,.42)';x.fillRect(X,Y+H*.95,W,H*.05);
 if(nails)for(const [u,v] of [[H*.28,.27],[H*.28,.74],[W-H*.28,.3],[W-H*.28,.71]])nail(x,X+u+ragged*.5*(u<W/2?1:-1),Y+H*v,Math.max(1.6,H*.045),r);x.restore();
}
function nail(x,a,b,s,r){x.fillStyle='rgba(88,40,18,.5)';x.beginPath();x.ellipse(a,b+s*1.5,s*.8,s*2.4,0,0,7);x.fill();x.fillStyle='#231d19';x.beginPath();x.arc(a,b,s*1.25,0,7);x.fill();x.fillStyle='#8a8177';x.beginPath();x.arc(a-s*.2,b-s*.25,s*.75,0,7);x.fill();}
export function boards(x,W,H,{seed=1,count=4,dark=1,ragged=0}={}){for(let i=0;i<count;i++)plank(x,0,H*i/count,W,H/count-1,{seed:seed+i*3,ragged,dark});}
/** A bent sheet of rusted metal with cut corners, rivets and scratches. */
export function plate(x,X,Y,W,H,{seed=1,rivets=true,dark=1}={}){
 const r=rng(seed*104729+5),k=Math.min(W,H)*.14;x.save();x.beginPath();[[k,0],[W-k*.6,H*.02],[W,k],[W-H*.01,H-k*1.1],[W-k,H],[k*.7,H-H*.02],[0,H-k],[H*.015,k*.8]].forEach(([a,b],i)=>x[i?'lineTo':'moveTo'](X+a,Y+b));x.closePath();x.clip();
 const m=(v)=>`rgb(${v.map(q=>Math.round(q*dark)).join()})`;x.fillStyle=m([72,70,66]);x.fillRect(X,Y,W,H);for(let i=0;i<26;i++){x.globalAlpha=.16+r()*.3;x.fillStyle=m([[122,62,32],[96,47,26],[54,52,50],[142,80,40],[88,86,82]][Math.floor(r()*5)]);const a=X+r()*W,b=Y+(r()<.6?(r()<.5?r()*.25:.75+r()*.25):r())*H,s=Math.min(W,H)*(.08+r()*.3);x.beginPath();for(let j=0;j<6;j++)x[j?'lineTo':'moveTo'](a+Math.cos(j*1.05+r())*s*(.6+r()*1.3),b+Math.sin(j*1.05)*s*(.3+r()*.5));x.fill();}
 x.globalAlpha=.4;x.strokeStyle=m([168,160,148]);x.lineWidth=Math.max(1,H*.008);for(let i=0;i<7;i++){const a=X+r()*W,b=Y+r()*H,l=W*(.05+r()*.18);x.beginPath();x.moveTo(a,b);x.lineTo(a+l,b+(r()-.5)*l*.5);x.stroke();}x.globalAlpha=1;
 x.strokeStyle='rgba(0,0,0,.55)';x.lineWidth=Math.max(2,Math.min(W,H)*.035);x.stroke();if(rivets){const q=k*.95;for(const [a,b] of [[q,q],[W-q,q],[q,H-q],[W-q,H-q]])nail(x,X+a,Y+b,Math.max(1.8,Math.min(W,H)*.03),r);}x.restore();
}
/** Brush lettering: uneven opacity and a few chips where paint has come off. */
export function paint(x,t,px,py,size,color,{align='center',max=1e9,seed=1}={}){x.textAlign=align;x.textBaseline='middle';x.font=size+'px '+FONT;const w=x.measureText(t).width;if(w>max){size*=max/w;x.font=size+'px '+FONT;}x.fillStyle='rgba(0,0,0,.55)';x.fillText(t,px+size*.035,py+size*.05);x.fillStyle=color;x.globalAlpha=.94;x.fillText(t,px,py);x.globalAlpha=1;return size;}
/** Tally marks scratched into metal; five to a bundle. */
export function tally(x,n,X,Y,h,color){const r=rng(n*31+7);x.strokeStyle=color;x.lineCap='round';x.lineWidth=h*.1;for(let i=0;i<n;i++){const g=Math.floor(i/5),k=i%5,bx=X+g*h*1.15;x.beginPath();if(k<4){x.moveTo(bx+k*h*.22+(r()-.5)*h*.06,Y+(r()-.5)*h*.1);x.lineTo(bx+k*h*.22+(r()-.5)*h*.1,Y+h+(r()-.5)*h*.1);}else{x.moveTo(bx-h*.14,Y+h*.78);x.lineTo(bx+h*.82,Y+h*.2);}x.stroke();}}
const url=(w,h,fn)=>{const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));return `url(${c.toDataURL()})`;};
/** Hands the same materials to the stylesheet. */
export function dressPage(){const s=document.documentElement.style;for(let i=1;i<=4;i++)s.setProperty('--plank'+i,url(620,88,x=>plank(x,0,2,620,84,{seed:i+2,ragged:15})));s.setProperty('--plank-hot',url(620,88,x=>{plank(x,0,2,620,84,{seed:9,ragged:15,dark:1.15});x.globalCompositeOperation='source-atop';x.fillStyle='rgba(176,70,34,.62)';x.fillRect(0,0,620,88);}));
 s.setProperty('--boards',url(700,760,x=>boards(x,700,760,{seed:4,count:8,ragged:16,dark:.56})));s.setProperty('--plate',url(420,150,x=>plate(x,0,0,420,150,{seed:3})));s.setProperty('--plate2',url(160,160,x=>plate(x,0,0,160,160,{seed:8})));s.setProperty('--plate-hot',url(160,160,x=>{plate(x,0,0,160,160,{seed:12});x.globalCompositeOperation='source-atop';x.fillStyle='rgba(168,58,30,.55)';x.fillRect(0,0,160,160);}));}
