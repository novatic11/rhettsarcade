// Loads only the art a game uses and draws it. Shared by the player, the editor and thumbnails.
export const TILE=32;
const FALL={run:['walk'],walk:['run'],fall:['jump'],jump:['fall','walk'],slide:['hurt'],hurt:[],die:['hurt'],win:['jump'],climb:['walk'],attack:['active'],open:['active','used'],active:['open','used'],used:['open','active'],off:[]};
const FPS={idle:3,walk:9,run:12,attack:10,win:5,climb:6,die:8};
export function subsetManifest(m,ids){const want=new Set(ids),assets=m.assets.filter(a=>want.has(a.id)),sheets={};for(const a of assets)if(a.g)sheets[a.g]=m.sheets[a.g];return {v:m.v,sheets,assets};}
export class AssetStore{
 constructor(manifest,base='/studio/assets/'){this.base=base;this.images=new Map();this.tints=new Map();this.setManifest(manifest);}
 setManifest(m){this.m=m;this.map=new Map(m.assets.map(a=>[a.id,a]));}
 get(id){return this.map.get(id);}
 file(a){return a.k==='bg'?a.src:this.m.sheets[a.g]?.src;}
 /** Start loading one image. Resolves even if it fails, so one missing file never blocks a game. */
 load(file){let q=this.images.get(file);if(!q){const img=new Image();q={img,ok:false};q.p=new Promise(done=>{img.onload=()=>{q.ok=true;done(true);};img.onerror=()=>{this.images.delete(file);done(false);};});img.decoding='async';img.src=this.base+file;this.images.set(file,q);}return q.p;}
 ensure(ids){const files=new Set();for(const id of ids){const a=this.map.get(id);if(a&&this.file(a))files.add(this.file(a));}return Promise.all([...files].map(f=>this.load(f)));}
 image(a){const f=this.file(a),q=this.images.get(f);if(!q){if(f)this.load(f).then(ok=>ok&&this.onload?.());return null;}return q.ok?q.img:null;}
 pick(a,anim){if(a.f[anim])return anim;for(const k of FALL[anim]||[])if(a.f[k])return k;return 'idle';}
 has(id,anim){const a=this.map.get(id);return !!a?.f?.[anim];}
 frame(a,anim,t,speed=1){const k=this.pick(a,anim),f=a.f[k];if(f.length<2)return [k,0];const i=Math.floor(t*(FPS[k]||8)*speed);return [k,a.once||k==='die'?Math.min(f.length-1,i):i%f.length];}
 tinted(a,k,i,color){const key=a.id+k+i+color;let c=this.tints.get(key);if(c)return c;const img=this.image(a);if(!img)return null;const [x,y,w,h]=a.f[k][i];c=document.createElement('canvas');c.width=w;c.height=h;const g=c.getContext('2d');g.imageSmoothingEnabled=false;g.drawImage(img,x,y,w,h,0,0,w,h);if(color==='#flash'){g.globalCompositeOperation='source-atop';g.fillStyle='#fff';g.fillRect(0,0,w,h);}else{g.globalCompositeOperation='multiply';g.fillStyle=color;g.fillRect(0,0,w,h);g.globalCompositeOperation='destination-in';g.drawImage(img,x,y,w,h,0,0,w,h);}
  if(this.tints.size>700)this.tints.delete(this.tints.keys().next().value);this.tints.set(key,c);return c;}
 /** Draw one frame centred on x,y. */
 put(ctx,id,k,i,x,y,w,h,r=0,flip=false,color='',alpha=1){const a=this.map.get(id);if(!a||!a.f)return;const f=a.f[k]||a.f.idle,q=f[i]||f[0],src=color?this.tinted(a,a.f[k]?k:'idle',f[i]?i:0,color):this.image(a);if(!src)return;
  if(this.record&&w>3&&this.record.length<400)this.record.push([id,k,i,x,y,w,h,r,flip?1:0,color&&color!=='#flash'?color:'']);
  if(alpha!==1)ctx.globalAlpha*=alpha;const smooth=!a.px;if(ctx.imageSmoothingEnabled!==smooth)ctx.imageSmoothingEnabled=smooth;
  if(r||flip){ctx.save();ctx.translate(x,y);if(r)ctx.rotate(r);if(flip)ctx.scale(-1,1);color?ctx.drawImage(src,-w/2,-h/2,w,h):ctx.drawImage(src,q[0],q[1],q[2],q[3],-w/2,-h/2,w,h);ctx.restore();}
  else color?ctx.drawImage(src,x-w/2,y-h/2,w,h):ctx.drawImage(src,q[0],q[1],q[2],q[3],x-w/2,y-h/2,w,h);
  if(alpha!==1)ctx.globalAlpha/=alpha;}
 nine(ctx,id,x,y,w,h,scale=1){const a=this.map.get(id);if(!a)return false;if(a.k!=='nine'){const s=Math.min(w/a.w,h/a.h);this.put(ctx,id,'idle',0,x+w/2,y+h/2,a.w*s,a.h*s);return true;}const img=this.image(a);if(!img)return true;const [sx,sy,sw,sh]=a.f.idle[0],[t,r,b,l]=a.in,d=a.d||1;let k=scale/d*(a.px?.75:1);k=Math.min(k,w/(l+r)*.98,h/(t+b)*.98);ctx.imageSmoothingEnabled=!a.px;
  const X=[0,l,sw-r,sw],Y=[0,t,sh-b,sh],DX=[0,l*k,w-r*k,w],DY=[0,t*k,h-b*k,h];for(let j=0;j<3;j++)for(let i=0;i<3;i++){const W=X[i+1]-X[i],H=Y[j+1]-Y[j],dw=DX[i+1]-DX[i],dh=DY[j+1]-DY[j];if(W>0&&H>0&&dw>0&&dh>0)ctx.drawImage(img,sx+X[i],sy+Y[j],W,H,x+DX[i]-.2,y+DY[j]-.2,dw+.4,dh+.4);}return true;}
 tile(ctx,a,i,x,y,size=TILE){const img=this.image(a);if(!img)return;const q=a.f.idle[i%a.f.idle.length];ctx.drawImage(img,q[0],q[1],q[2],q[3],x,y,size,size);}
 natural(id){const a=this.map.get(id);return a?{w:a.w,h:a.h}:{w:32,h:32};}
}
export const hash2=(x,y)=>{let h=(x*374761393+y*668265263)|0;h=Math.imul(h^h>>>13,1274126177);return (h^h>>>16)>>>0;};

/** Ground grid: solid terrain and floor tiles in two layers. */
export class TileMap{
 constructor(assets){this.assets=assets;this.solid=new Map();this.floor=new Map();}
 static key(x,y){return x*4096+y;}
 load(tiles){this.solid.clear();this.floor.clear();for(const [p,x,y,n] of tiles?.runs||[]){const id=tiles.pal[p];for(let i=0;i<n;i++)this.set(x+i,y,id);}return this;}
 layerFor(id){return this.assets.get(id)?.k==='floor'?this.floor:this.solid;}
 set(x,y,id){this.layerFor(id).set(TileMap.key(x,y),id);}
 clear(x,y){const k=TileMap.key(x,y);return this.solid.delete(k)||this.floor.delete(k);}
 at(x,y){return this.solid.get(TileMap.key(x,y));}
 isSolid(x,y){return this.solid.has(TileMap.key(x,y));}
 save(){const pal=[],runs=[];for(const layer of [this.floor,this.solid]){const keys=[...layer.keys()].map(k=>{const x=Math.round(k/4096),y=k-x*4096;return [y,x,layer.get(k)];}).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);let run=null;for(const [y,x,id] of keys){let p=pal.indexOf(id);if(p<0)p=pal.push(id)-1;if(run&&run[0]===p&&run[2]===y&&run[1]+run[3]===x)run[3]++;else runs.push(run=[p,x,y,1]);}}return {pal,runs};}
 mask(x,y){const s=this.solid;return (s.has(x*4096+y-1)?1:0)|(s.has((x+1)*4096+y)?2:0)|(s.has(x*4096+y+1)?4:0)|(s.has((x-1)*4096+y)?8:0);}
 draw(ctx,x0,y0,x1,y1,which){const layer=which==='floor'?this.floor:this.solid;if(!layer.size)return;const ax=Math.floor(x0/TILE),bx=Math.ceil(x1/TILE),ay=Math.floor(y0/TILE),by=Math.ceil(y1/TILE);let last='',a=null;
  for(let y=ay;y<by;y++)for(let x=ax;x<bx;x++){const id=layer.get(x*4096+y);if(!id)continue;if(id!==last){a=this.assets.get(id);last=id;if(a)ctx.imageSmoothingEnabled=!a.px;}if(!a)continue;this.assets.tile(ctx,a,which==='floor'?(hash2(x,y)%7<5?0:hash2(x,y)%a.f.idle.length):this.mask(x,y),x*TILE-.15,y*TILE-.15,TILE+.3);
   if(this.assets.record&&this.assets.record.length<400)this.assets.record.push([id,'idle',which==='floor'?0:this.mask(x,y),x*TILE+16,y*TILE+16,TILE+.4,TILE+.4,0,0,'']);}}
}
const TILED=new Set(['block','platform','ladder','hazard','gate','hurdle','ice','crack','locked']);
/** Draws a placed object. `o` needs a,w,h,x,y and may have r,fl,c and an animation frame. */
export function drawObject(ctx,assets,o,k='idle',i=0,tint='',sx=1,sy=1,rot=0,dx=0,dy=0){
 const a=assets.get(o.a);if(!a)return;const r=(o.r||0)*Math.PI/180+rot,w=o.w*sx,h=o.h*sy,x=o.x+dx,y=o.y+dy,color=tint||o.c||'';
 if(a.k==='row'||a.k==='liquid'||a.k==='floor'||a.k==='terrain'){const put=(id,kk,ii,px,py,pw,ph)=>{const ox=px-x,oy=py-y,c=Math.cos(r),s=Math.sin(r);assets.put(ctx,id,kk,ii,x+ox*c-oy*s,y+ox*s+oy*c,pw,ph,r,false,color);};
  if(a.k==='row'){const n=Math.max(1,Math.round(w/TILE)),f=a.f.idle.length,tw=w/n,th=tw*(a.h/(a.w/f));for(let q=0;q<n;q++){const idx=n===1?Math.min(1,f-1):f===2?(q===0?0:1):q===0?0:q===n-1?f-1:1;put(o.a,'idle',idx,x-w/2+tw*(q+.5),y-h/2+th/2,tw+.4,th);}return;}
  const nx=Math.max(1,Math.round(w/TILE)),ny=Math.max(1,Math.round(h/TILE)),tw=w/nx,th=h/ny;for(let q=0;q<ny;q++)for(let p=0;p<nx;p++)put(o.a,a.k==='liquid'&&q>0?'body':'idle',a.k==='terrain'?(q?1:0)|(p<nx-1?2:0)|(q<ny-1?4:0)|(p?8:0):0,x-w/2+tw*(p+.5),y-h/2+th*(q+.5),tw+.4,th+.4);return;}
 if(TILED.has(o.t)&&(w>a.w*1.6||h>a.h*1.6)&&Math.min(w,h)>6){const nx=Math.max(1,Math.round(w/Math.max(16,a.w*(h<a.h*1.6?h/a.h:1)))),ny=Math.max(1,Math.round(h/Math.max(16,a.h*(w<a.w*1.6?w/a.w:1))));if(nx*ny>1&&nx*ny<900){const tw=w/nx,th=h/ny,c=Math.cos(r),s=Math.sin(r);for(let q=0;q<ny;q++)for(let p=0;p<nx;p++){const ox=-w/2+tw*(p+.5),oy=-h/2+th*(q+.5);assets.put(ctx,o.a,k,i,x+ox*c-oy*s,y+ox*s+oy*c,tw,th,r,!!o.fl,color);}return;}}
 assets.put(ctx,o.a,k,i,x,y,w,h,r,!!o.fl,color);
}
export const fontStack=f=>'"'+f+'", "Fredoka", "Trebuchet MS", system-ui, sans-serif';
const FONT_SCALE={'Press Start 2P':.62,'VT323':1.25,'Pixelify Sans':1.02,'Orbitron':.84,'Audiowide':.84,'Bungee':.84,'Creepster':1.05,'Cinzel':.92,'Bangers':1.06};
export const fontOf=(f,size,weight='')=>(weight||(/Fredoka|Pixelify|Cinzel|Rubik|Orbitron/.test(f)?'700':'400'))+' '+(size*(FONT_SCALE[f]||1)).toFixed(1)+'px '+fontStack(f);
export function drawText(ctx,s,x,y,{font='Fredoka',size=20,color='#fff',edge='',align='left',max=0,shadow=false,base='middle'}={}){
 ctx.font=fontOf(font,size);ctx.textAlign=align;ctx.textBaseline=base;ctx.lineJoin='round';let m=1;if(max){const w=ctx.measureText(s).width;if(w>max)m=max/w;}if(m<1){ctx.save();ctx.translate(x,y);ctx.scale(m,m);x=0;y=0;}
 if(shadow){ctx.fillStyle='rgba(0,0,0,.35)';ctx.fillText(s,x+size*.05,y+size*.11);}if(edge){ctx.strokeStyle=edge;ctx.lineWidth=Math.max(2,size*.2);ctx.strokeText(s,x,y);}ctx.fillStyle=color;ctx.fillText(s,x,y);if(m<1)ctx.restore();}
export function wrapText(ctx,s,max){const out=[];for(const para of String(s).split('\n')){let line='';for(const word of para.split(' ')){const next=line?line+' '+word:word;if(line&&ctx.measureText(next).width>max){out.push(line);line=word;}else line=next;}out.push(line);}return out;}
export const roundRect=(ctx,x,y,w,h,r)=>{r=Math.max(0,Math.min(r,w/2,h/2));ctx.beginPath();ctx.roundRect(x,y,w,h,r);};
/** Scrolling background that always covers the view. */
export function drawBackground(ctx,assets,id,x,y,w,h,shift=0,vertical=false){
 const a=assets.get(id);if(!a){const g=ctx.createLinearGradient(0,y,0,y+h);g.addColorStop(0,'#232a56');g.addColorStop(1,'#3a2a63');ctx.fillStyle=g;ctx.fillRect(x,y,w,h);return;}
 const img=assets.image(a);ctx.fillStyle=a.low;ctx.fillRect(x,y,w,h);if(!img)return;ctx.imageSmoothingEnabled=!a.px;
 if(vertical){const s=Math.max(w/a.w,h/a.h*.6),iw=a.w*s,ih=a.h*s,flipEven=true;let oy=((shift%(ih*2))+ih*2)%(ih*2);for(let q=-2;q*ih+oy<h+1;q++){const ty=y+q*ih+oy;if(ty+ih<y)continue;const odd=flipEven&&Math.abs(q)%2;ctx.save();ctx.translate(x+w/2,ty+ih/2);if(odd)ctx.scale(1,-1);ctx.drawImage(img,-iw/2,-ih/2-.5,iw,ih+1);ctx.restore();}return;}
 const s=Math.max(h/a.h,a.px?0:h/a.h),iw=a.w*s,ih=a.h*s;let ox=-(((shift%iw)+iw)%iw);for(let px=ox;px<w;px+=iw)ctx.drawImage(img,x+px,y+h-ih,iw+.6,ih);
}
export function drawPath(ctx,pts,p,s=1){if(p.look==='none'||pts.length<2)return;const line=()=>{ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length-1;i++){const [a,b]=pts[i],[px,py]=pts[i-1],[nx,ny]=pts[i+1],r=Math.min(22,Math.hypot(a-px,b-py)/2,Math.hypot(nx-a,ny-b)/2);ctx.arcTo(a,b,nx,ny,r);}const e=pts[pts.length-1];ctx.lineTo(e[0],e[1]);};
 ctx.save();ctx.lineCap='round';ctx.lineJoin='round';if(p.look==='road'){line();ctx.strokeStyle='rgba(30,18,10,.32)';ctx.lineWidth=p.wide+7;ctx.stroke();line();ctx.strokeStyle=p.c;ctx.lineWidth=p.wide;ctx.stroke();line();ctx.strokeStyle='rgba(255,255,255,.16)';ctx.lineWidth=p.wide*.62;ctx.stroke();}
 else if(p.look==='dots'){line();ctx.setLineDash([2,16]);ctx.strokeStyle=p.c;ctx.lineWidth=7;ctx.stroke();}
 else{for(const [w,al] of [[p.wide,.13],[p.wide*.55,.22],[5,1]]){line();ctx.globalAlpha=al;ctx.strokeStyle=p.c;ctx.lineWidth=w;ctx.stroke();}ctx.globalAlpha=1;}ctx.restore();}
export const formatNumber=(v,style='short')=>{v=Number(v)||0;if(style==='time'){const s=Math.max(0,Math.ceil(v));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');}if(style==='dist')return Math.floor(v).toLocaleString('en-US')+' m';if(style==='full'||Math.abs(v)<1e4)return (Math.abs(v)<100&&v%1?Math.round(v*10)/10:Math.floor(v)).toLocaleString('en-US');const u=['','K','M','B','T','Qa','Qi','Sx'];let i=0,a=Math.abs(v);while(a>=1000&&i<u.length-1){a/=1000;i++;}return (v<0?'-':'')+(a<10?a.toFixed(2):a<100?a.toFixed(1):Math.floor(a))+u[i];};
