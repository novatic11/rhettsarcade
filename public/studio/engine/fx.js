// Particles, floating words, screen shake and flashes. Everything comes from fixed pools, so effects can never pile up.
import {drawText} from './draw.js';
export const FX_ASSETS=['fx-spark','fx-star','fx-sparkle','fx-smoke','fx-smoke-ring','fx-dirt','fx-glow','fx-heart','fx-flame','fx-ring','fx-magic','fx-lightning','fx-light','ct-explosion','ct-smoke-burst','px-blast','fx-slash','fx-muzzle'];
const MAX=420;
export class Effects{
 constructor(assets,style='cartoon'){this.assets=assets;this.style=style;this.p=Array.from({length:MAX},()=>({on:false}));this.i=0;this.texts=[];this.shake=0;this.flashA=0;this.flashC='#fff';this.live=0;this.scale=1;this.allowShake=true;}
 clear(){for(const p of this.p)p.on=false;this.texts.length=0;this.shake=0;this.flashA=0;}
 add(a,x,y,vx,vy,life,size,o={}){const p=this.p[this.i=(this.i+1)%MAX];Object.assign(p,{on:true,a,x,y,vx,vy,t:0,life,size,end:o.end??0,g:o.g||0,c:o.c||'',r:o.r??Math.random()*6.3,vr:o.vr||0,add:!!o.add,al:o.al??1,drag:o.drag||0,seq:o.seq||0,sq:o.sq||0});}
 burst(a,x,y,n,speed,life,size,o={}){n=Math.ceil(n*this.scale);for(let i=0;i<n;i++){const q=(o.from??0)+(o.arc??6.283)*(o.even?i/n:Math.random()),s=speed*(.4+Math.random()*.6);this.add(a,x+(Math.random()-.5)*(o.w||4),y+(Math.random()-.5)*(o.h||4),Math.cos(q)*s,Math.sin(q)*s+(o.up||0),life*(.6+Math.random()*.4),size*(.6+Math.random()*.6),{...o,c:Array.isArray(o.c)?o.c[i%o.c.length]:o.c});}}
 text(s,x,y,c='#fff',size=15){if(this.texts.length>40)this.texts.shift();this.texts.push({s:String(s).slice(0,40),x,y,c,size,t:0});}
 kick(n){if(this.allowShake)this.shake=Math.min(16,Math.max(this.shake,n));}
 flash(c='#ffffff',a=.5){this.flashC=c;this.flashA=Math.max(this.flashA,a);}
 play(k,x,y,size=1,c=''){const z=size;switch(k){
  case 'explode':this.add(this.style==='pixel'?'px-blast':'ct-explosion',x,y,0,0,.42,58*z,{end:66*z,seq:5,r:this.style==='pixel'?0:undefined});if(this.style==='neon')this.add('fx-ring',x,y,0,0,.35,14*z,{end:90*z,c:c||'#ff8a2b',add:true});this.burst('fx-spark',x,y,7,190*z,.45,15*z,{c:c||'#ffd27a',add:true});this.burst('fx-smoke',x,y,4,60*z,.7,26*z,{end:44*z,c:'#6b6478',al:.5});this.kick(3*z);break;
  case 'boom':for(let i=0;i<5;i++)this.add('ct-explosion',x+(Math.random()-.5)*70*z,y+(Math.random()-.5)*70*z,0,0,.4+i*.09,70*z,{end:90*z,seq:5});this.add('fx-ring',x,y,0,0,.6,20,{end:260*z,c:c||'#ffcf5c',add:true});this.burst('fx-spark',x,y,18,330,.8,20,{c:['#ffd27a','#ff7a5c','#fff'],add:true});this.kick(11);this.flash('#fff3d0',.4);break;
  case 'sparks':this.burst('fx-spark',x,y,9,180*z,.4,14*z,{c:c||'#ffe08a',add:true,g:240});break;case 'smoke':this.burst('fx-smoke',x,y,6,46*z,.8,26*z,{end:46*z,c:c||'#d9d4e6',al:.55,up:-20});break;
  case 'hit':this.add('fx-star',x,y,0,0,.16,16*z,{end:40*z,c:c||'#ffffff',add:true});this.burst('fx-spark',x,y,4,140*z,.28,11*z,{c:c||'#ffffff',add:true});break;
  case 'collect':this.add('fx-ring',x,y,0,0,.3,8*z,{end:44*z,c:c||'#ffe08a',add:true});this.burst('fx-sparkle',x,y,5,80*z,.45,14*z,{c:c||'#fff0a8',add:true});break;
  case 'heal':this.burst('fx-heart',x,y,7,60*z,.9,13*z,{up:-60,r:0,c:c||'#ff7d9c'});break;case 'magic':this.add('fx-magic',x,y,0,0,.55,20*z,{end:92*z,vr:4,c:c||'#b58cff',add:true});this.burst('fx-sparkle',x,y,9,110*z,.6,16*z,{c:c||'#d9c2ff',add:true});break;
  case 'ring':this.add('fx-ring',x,y,0,0,.45,16*z,{end:150*z,c:c||'#ffffff',add:true});break;
  case 'confetti':for(let i=0;i<34*this.scale;i++)this.add('#',x+(Math.random()-.5)*220*z,y-20-Math.random()*40,(Math.random()-.5)*190,-120-Math.random()*190,1.5+Math.random(),8,{end:7,g:330,vr:(Math.random()-.5)*12,sq:1,c:['#ff5c8a','#ffd23f','#4fd7ff','#7bed7b','#b58cff'][i%5]});break;
  case 'stars':this.burst('fx-star',x,y,9,170*z,.8,20*z,{c:c||['#fff3a8','#ffd23f','#fff'],add:true,vr:3});break;case 'lightning':this.add('fx-lightning',x,y-18,0,0,.22,90*z,{end:90*z,r:0,c:c||'#bfe4ff',add:true});this.flash('#dfefff',.35);this.burst('fx-spark',x,y,8,200,.3,14,{c:'#bfe4ff',add:true});break;
  case 'dust':this.burst('fx-smoke',x,y,4,38*z,.4,11*z,{end:20*z,al:.45,c:c||'#efe6d6',up:-12,w:14});break;case 'splash':this.burst('fx-glow',x,y,10,170*z,.5,8*z,{g:520,up:-110,c:c||'#8fdcff',arc:3.14,from:3.14});break;
  case 'flash':this.flash(c||'#ffffff',.65);break;case 'shake':this.kick(9);break;}}
 /** Continuous effects attached to an object. */
 aura(e,dt,t){const k=e.fx,c=e.fxc||'';e.fxT=(e.fxT||0)+dt;const every={sparkle:.16,trail:.045,smoke:.14,fire:.07,hearts:.3}[k];if(!every||e.fxT<every)return;e.fxT=0;const x=e.x+(Math.random()-.5)*e.w*.8,y=e.y+(Math.random()-.5)*e.h*.8;
  if(k==='sparkle')this.add('fx-sparkle',x,y,0,-10,.6,13,{c:c||'#fff2b0',add:true});else if(k==='trail')this.add('fx-glow',e.x,e.y,0,0,.4,Math.min(e.w,e.h)*.9,{c:c||'#7fd4ff',add:true,al:.5});else if(k==='smoke')this.add('fx-smoke',x,e.y-e.h*.4,0,-28,1,14,{end:30,c:c||'#8d8798',al:.5});else if(k==='fire')this.add('fx-flame',x,e.y+e.h*.2,0,-50,.45,20,{c:c||'#ff9a3c',add:true,r:0});else this.add('fx-heart',x,e.y-e.h*.3,0,-30,.9,12,{c:c||'#ff7d9c',r:0});}
 update(dt){this.live=0;for(const p of this.p){if(!p.on)continue;p.t+=dt;if(p.t>=p.life){p.on=false;continue;}this.live++;p.vy+=p.g*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.r+=p.vr*dt;}for(const q of this.texts)q.t+=dt;if(this.texts.length&&this.texts[0].t>1)this.texts.shift();this.shake=this.shake>.2?this.shake*(1-Math.min(1,dt*7)):0;this.flashA=Math.max(0,this.flashA-dt*2.2);}
 draw(ctx,v){let mode='source-over';for(const p of this.p){if(!p.on||p.x<v.x-80||p.x>v.x+v.w+80||p.y<v.y-80||p.y>v.y+v.h+80)continue;const k=p.t/p.life,m=p.add?'lighter':'source-over';if(m!==mode)ctx.globalCompositeOperation=mode=m;const s=p.size+(p.end-p.size)*k;ctx.globalAlpha=p.al*(p.sq?1:p.seq?1:1-k*k);
   if(p.sq){ctx.save();ctx.translate(p.x,p.y);ctx.rotate(p.r);ctx.fillStyle=p.c;ctx.fillRect(-4,-2.5*Math.cos(p.t*9),8,5*Math.cos(p.t*9));ctx.restore();continue;}
   const a=this.assets.get(p.a);if(!a)continue;const big=Math.max(a.w,a.h);this.assets.put(ctx,p.a,'idle',p.seq?Math.min(a.f.idle.length-1,Math.floor(k*a.f.idle.length)):0,p.x,p.y,a.w/big*s,a.h/big*s,p.r,false,p.c);}
  ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';for(const q of this.texts){const k=q.t;ctx.globalAlpha=k>.65?1-(k-.65)/.35:1;drawText(ctx,q.s,q.x,q.y-k*26,{size:q.size*(k<.12?.7+k*2.5:1),color:q.c,edge:'#1b1330',align:'center'});}ctx.globalAlpha=1;}
}
