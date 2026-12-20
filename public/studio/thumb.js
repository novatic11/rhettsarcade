// Draws game thumbnails from their saved recipe (library art, words and captured sprite positions).
import {drawText,drawBackground,wrapText,fontOf} from './engine/draw.js';
import {THUMB} from './engine/validate.js';
export const W=THUMB.w,H=THUMB.h;
// Views of 3D worlds are drawn once by the Sandbox engine, which is only loaded when a cover needs it.
const worlds=new Map(),keyOf=l=>JSON.stringify([l.cam,l.g]);let line=Promise.resolve();
export function readyThumb(t){const l=(t?.layers||[]).filter(q=>q.k==='world'&&!worlds.has(keyOf(q)));if(!l.length)return Promise.resolve();return line=line.then(async()=>{const {drawShot}=await import('./sandbox/look.js');for(const q of l){const k=keyOf(q);if(worlds.has(k))continue;await new Promise(r=>setTimeout(r,0));try{worlds.set(k,drawShot(q,W*2,H*2));}catch(e){console.warn(e);worlds.set(k,null);}if(worlds.size>80)worlds.delete(worlds.keys().next().value);}}).catch(e=>console.warn(e));}
export function thumbAssets(t){const s=new Set();if(t?.bg)s.add(t.bg);for(const l of t?.layers||[]){if(l.a)s.add(l.a);if(l.bg)s.add(l.bg);for(const q of l.s&&l.k==='shot'?l.s:[])s.add(q[0]);}return s;}
export const thumbFonts=t=>(t?.layers||[]).filter(l=>l.k==='text').map(l=>l.font);
function shape(ctx,l){const w=l.w,h=l.h;ctx.globalAlpha=l.al;ctx.fillStyle=l.c;ctx.beginPath();if(l.kind==='circle')ctx.ellipse(0,0,w/2,h/2,0,0,7);else if(l.kind==='burst'){for(let i=0;i<24;i++){const r=i%2?.72:1,a=i/24*6.2832;ctx.lineTo(Math.cos(a)*w/2*r,Math.sin(a)*h/2*r);}ctx.closePath();}else if(l.kind==='ribbon'){const n=Math.min(h*.5,w*.12);ctx.moveTo(-w/2,-h/2);ctx.lineTo(w/2,-h/2);ctx.lineTo(w/2-n,0);ctx.lineTo(w/2,h/2);ctx.lineTo(-w/2,h/2);ctx.lineTo(-w/2+n,0);ctx.closePath();}else ctx.roundRect(-w/2,-h/2,w,h,Math.min(14,w/2,h/2));ctx.fill();}
export function drawThumb(ctx,assets,t,skip=-1){
 ctx.save();ctx.beginPath();ctx.rect(0,0,W,H);ctx.clip();const g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,t.color||'#2a1a5e');g.addColorStop(1,t.color2||'#ff5fa2');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);if(t.bg&&assets.get(t.bg))drawBackground(ctx,assets,t.bg,0,0,W,H,0);
 if(t.fx==='rays'){ctx.save();ctx.translate(W/2,H/2);ctx.fillStyle='rgba(255,255,255,.16)';for(let i=0;i<14;i++){ctx.rotate(6.2832/14);ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(420,-46);ctx.lineTo(420,46);ctx.fill();}ctx.restore();}
 if(t.fx==='dots'){ctx.fillStyle='rgba(255,255,255,.13)';for(let y=0;y<H+20;y+=20)for(let x=(y/20%2)*10;x<W+20;x+=20){ctx.beginPath();ctx.arc(x,y,4.5*(1-y/H*.7),0,7);ctx.fill();}}
 (t.layers||[]).forEach((l,n)=>{if(n===skip)return;ctx.save();ctx.translate(l.x,l.y);if(l.r)ctx.rotate(l.r*Math.PI/180);
  if(l.k==='shape')shape(ctx,l);
  else if(l.k==='text'){ctx.font=fontOf(l.font,l.size);const lines=wrapText(ctx,l.s,l.w+4),lh=l.size*1.04;lines.slice(0,5).forEach((s,i)=>{const y=(i-(lines.length-1)/2)*lh;drawText(ctx,s,0,y+l.size*.05,{font:l.font,size:l.size,color:'rgba(0,0,0,.4)',edge:'rgba(0,0,0,.4)',align:'center',max:l.w});drawText(ctx,s,0,y,{font:l.font,size:l.size,color:l.c,edge:l.edge,align:'center',max:l.w});});}
  else if(l.k==='world'){const c=worlds.get(keyOf(l));if(c){ctx.beginPath();ctx.roundRect(-l.w/2,-l.h/2,l.w,l.h,l.w>=W?0:10);ctx.clip();ctx.drawImage(c,-l.w/2,-l.h/2,l.w,l.h);}}
  else if(l.k==='shot'){ctx.beginPath();ctx.roundRect(-l.w/2,-l.h/2,l.w,l.h,l.w>=W?0:10);ctx.clip();ctx.translate(-l.w/2,-l.h/2);ctx.scale(l.w/l.vw,l.h/l.vh);if(l.bg)drawBackground(ctx,assets,l.bg,0,0,l.vw,l.vh,0);else{ctx.fillStyle=l.c;ctx.fillRect(0,0,l.vw,l.vh);}for(const q of l.s)assets.put(ctx,q[0],q[1],q[2],q[3],q[4],q[5],q[6],q[7],!!q[8],q[9]||'');}
  else if(l.k==='art'){const a=assets.get(l.a);if(a?.k==='nine')assets.nine(ctx,l.a,-l.w/2,-l.h/2,l.w,l.h,1.2);else{if(l.glow){ctx.shadowColor=l.glow;ctx.shadowBlur=26;}else if(l.sh){ctx.shadowColor='rgba(0,0,0,.45)';ctx.shadowBlur=7;ctx.shadowOffsetY=5;}assets.put(ctx,l.a,'idle',0,0,0,l.w,l.h,0,!!l.fl,l.c||(a?.white?'#ffffff':''));}}
  ctx.restore();});
 if(t.fx==='speed'){ctx.strokeStyle='rgba(255,255,255,.5)';ctx.lineWidth=2;for(let i=0;i<34;i++){const a=i/34*6.2832+(i%3)*.05,r=190+(i*37%50);ctx.beginPath();ctx.moveTo(W/2+Math.cos(a)*r,H/2+Math.sin(a)*r*.6);ctx.lineTo(W/2+Math.cos(a)*400,H/2+Math.sin(a)*240);ctx.stroke();}}
 if(t.fx==='sparkle')for(let i=0;i<16;i++){const x=(i*137+40)%W,y=(i*83+20)%H,s=4+i%4*3;ctx.fillStyle='rgba(255,255,255,.85)';ctx.beginPath();for(let k=0;k<8;k++){const r=k%2?s*.28:s,a=k/8*6.2832;ctx.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r);}ctx.fill();}
 if(t.fx==='vignette'){const v=ctx.createRadialGradient(W/2,H/2,110,W/2,H/2,300);v.addColorStop(0,'rgba(8,4,24,0)');v.addColorStop(1,'rgba(8,4,24,.75)');ctx.fillStyle=v;ctx.fillRect(0,0,W,H);}
 ctx.restore();
}
/** A thumbnail element that loads its art when it scrolls into view. */
export function thumbEl(t,assets,loadFonts,cls='st-thumb'){
 const c=document.createElement('canvas');c.className=cls;c.width=W;c.height=H;c.setAttribute('aria-hidden','true');const ctx=c.getContext('2d'),g=ctx.createLinearGradient(0,0,W,H);g.addColorStop(0,t?.color||'#2a1a5e');g.addColorStop(1,t?.color2||'#ff5fa2');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 const go=async()=>{const s=await assets;await Promise.all([s.ensure(thumbAssets(t)),loadFonts?.(thumbFonts(t)),readyThumb(t)]);drawThumb(ctx,s,t||{});c.classList.add('ready');};
 const io=new IntersectionObserver(e=>{if(e.some(q=>q.isIntersecting)){io.disconnect();go().catch(()=>{});}},{rootMargin:'300px'});io.observe(c);return c;
}
