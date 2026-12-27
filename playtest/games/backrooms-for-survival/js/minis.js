// Three small arcade games for the cabinets of Level 40. Each is 160 x 120, takes {x, tap} and says when it is won or lost.
// auto() is how the test player plays them.
const W=160,H=120,cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const text=(g,s,x,y,c='#fff',size=8,al='center')=>{g.font=`bold ${size}px "Courier New",monospace`;g.textAlign=al;g.textBaseline='middle';g.fillStyle=c;g.fillText(s,x,y);};
// Catch the lamps, dodge the rocks.
class Lance{constructor(r){this.name='STAR LANCE';this.help='Move left and right. Catch 8 stars. Dodge the rocks.';this.r=r;this.x=80;this.l=[];this.t=0;this.n=0;this.next=.4;this.stars=Array.from({length:40},()=>[r()*W,r()*H,.3+r()]);}
 step(dt,i){this.t+=dt;this.x=cl(this.x+i.x*105*dt,8,W-8);if((this.next-=dt)<0){this.next=.62-Math.min(.12,this.t*.004);const s=this.r()<.55;this.l.push({x:10+this.r()*(W-20),y:-6,s,v:48+this.r()*20+this.t*.6});}
  for(const o of this.l){o.y+=o.v*dt;if(o.y>101&&o.y<113&&Math.abs(o.x-this.x)<(o.s?10:8)){if(!o.s)return'lost';o.y=999;if(++this.n>=8)return'won';}}this.l=this.l.filter(o=>o.y<H+8);return null;}
 auto(){let b=0,bs=-1e9;for(const d of[-1,0,1]){let s=d?0:.2;for(const o of this.l){const T=(107-o.y)/o.v;if(T<-.1||T>1.5)continue;const x=cl(this.x+d*105*Math.min(T,.35),8,W-8),g=Math.abs(o.x-x);if(!o.s&&g<15)s-=(15-g)*(3-T*1.5);if(o.s)s-=g*.05/(T+.3);}if(s>bs){bs=s;b=d;}}return{x:b};}
 draw(g){g.fillStyle='#04060f';g.fillRect(0,0,W,H);for(const[x,y,v]of this.stars){g.fillStyle='#8fa8ff';g.fillRect(x,(y+this.t*v*20)%H,1,1);}for(const o of this.l){if(o.s){g.fillStyle='#ffd23f';for(const[a,b,w,h]of[[-1,-5,2,10],[-5,-1,10,2],[-3,-3,6,6]])g.fillRect(o.x+a,o.y+b,w,h);}else{g.fillStyle='#8a6a58';g.fillRect(o.x-6,o.y-5,12,10);g.fillStyle='#b48f78';g.fillRect(o.x-4,o.y-4,5,3);}}g.fillStyle='#59e0c8';g.beginPath();g.moveTo(this.x,101);g.lineTo(this.x-8,114);g.lineTo(this.x+8,114);g.fill();text(g,'STARS '+this.n+'/8',W-4,8,'#fff',8,'right');}}
// Drop each floor on the one below. What hangs over is cut off.
class Block{constructor(r){this.name='BLOCK PARTY';this.help='Press Use to drop the block. Stack 9 floors.';this.r=r;this.t=0;this.s=[[50,60]];this.new();}
 new(){this.w=this.s[this.s.length-1][1];this.t=0;this.side=this.r()<.5?1:-1;}
 get x(){const span=W-this.w,k=(this.t*(.42+this.s.length*.035))%2;return(this.side>0?(k<1?k:2-k):(k<1?1-k:k-1))*span;}
 step(dt,i){this.t+=dt;if(i.tap){const[a,w]=this.s[this.s.length-1],x=this.x,l=Math.max(a,x),r=Math.min(a+w,x+w);if(r-l<3)return'lost';if(Math.abs(x-a)<2.5)this.s.push([a,w]);else this.s.push([l,r-l]);if(this.s.length>=10)return'won';this.new();}return null;}
 auto(){return{x:0,tap:Math.abs(this.x-this.s[this.s.length-1][0])<3};}
 draw(g){g.fillStyle='#0b1230';g.fillRect(0,0,W,H);const C=['#4be07a','#ffb02e','#ff5f7a','#54b8ff'];this.s.forEach(([x,w],i)=>{g.fillStyle=C[i%4];g.fillRect(x,H-9-i*9,w,8);g.fillStyle='#0b123066';for(let k=x+4;k<x+w-3;k+=7)g.fillRect(k,H-7-i*9,3,4);});g.fillStyle=C[this.s.length%4];g.fillRect(this.x,H-9-this.s.length*9,this.w,8);text(g,'FLOOR '+(this.s.length-1)+'/9',W-4,8,'#fff',8,'right');}}
// Three lanes, too much traffic.
class Road{constructor(r){this.name='SUNSET RUN';this.help='Move left and right. Stay on the road until the sun is down.';this.r=r;this.t=0;this.lane=1;this.x=1;this.l=[];this.next=.6;this.last=1;this.was=0;}
 step(dt,i){this.t+=dt;const s=i.x>.5?1:i.x<-.5?-1:0;if(s&&s!==this.was)this.lane=cl(this.lane+s,0,2);this.was=s;this.x+=(this.lane-this.x)*Math.min(1,dt*13);if((this.next-=dt)<0){this.next=.74-Math.min(.2,this.t*.009);const free=cl(this.last+Math.floor(this.r()*3)-1,0,2);this.last=free;for(let k=0;k<3;k++)if(k!==free&&this.r()<.72)this.l.push({k,z:1});}
  for(const o of this.l){o.z-=dt*.62;if(o.z<.10&&o.z>.0&&Math.abs(o.k-this.x)<.55)return'lost';}this.l=this.l.filter(o=>o.z>-.05);return this.t>=22?'won':null;}
 auto(){if(this.was)return{x:0};const danger=k=>Math.min(9,...this.l.filter(o=>o.k===k&&o.z>.02).map(o=>o.z));let b=this.lane;for(const k of[this.lane,this.lane-1,this.lane+1])if(k>=0&&k<3&&(k===this.lane||danger(k)>.2)&&danger(k)>danger(b)+.05)b=k;return{x:Math.sign(b-this.lane)};}
 draw(g){const h=50;g.fillStyle='#f2954a';g.fillRect(0,0,W,h);g.fillStyle='#ffe08a';g.beginPath();g.arc(80,18+this.t*1.7,14,0,7);g.fill();g.fillStyle='#7a4028';g.fillRect(0,h,W,H-h);g.fillStyle='#38383f';g.beginPath();g.moveTo(72,h);g.lineTo(88,h);g.lineTo(158,H);g.lineTo(2,H);g.fill();const at=(k,z)=>{const d=1/(1+z*6);return[80+(k-1)*50*d,h+(H-h-8)*d,d];};g.fillStyle='#ffe9a8';for(let i=0;i<9;i++){const z=((i/9-this.t*.62)%1+1)%1;for(const k of[.5,1.5]){const[x,y,d]=at(k,z);g.fillRect(x-1.5*d,y,3*d,8*d);}}
  for(const o of this.l.slice().sort((a,b)=>b.z-a.z)){const[x,y,d]=at(o.k,Math.max(0,o.z));g.fillStyle=['#4a78c8','#c84a4a','#e8e2d0'][o.k];g.fillRect(x-15*d,y-14*d,30*d,16*d);g.fillStyle='#1b1c1f';g.fillRect(x-11*d,y-12*d,22*d,5*d);g.fillStyle='#ff4030';g.fillRect(x-14*d,y-5*d,5*d,3*d);g.fillRect(x+9*d,y-5*d,5*d,3*d);}const[x,y]=at(this.x,0);g.fillStyle='#ffd23f';g.fillRect(x-14,y-12,28,16);g.fillStyle='#1b1c1f';g.fillRect(x-10,y-10,20,5);g.fillRect(x-14,y+3,6,4);g.fillRect(x+8,y+3,6,4);text(g,'SUNSET '+Math.max(0,Math.ceil(22-this.t)),W-4,8,'#fff',8,'right');}}
export const MINIS=[Lance,Block,Road];
export class Mini{
 constructor(k,rand){this.k=k;this.rand=rand;this.again();this.wait=2.2;}
 again(){this.g=new MINIS[this.k](this.rand);this.end=null;this.over=0;this.wait=1;}
 // Returns 'won' once, after its little celebration.
 step(dt,i){if(this.wait>0){this.wait-=dt;return null;}if(this.end){this.over+=dt;if(this.over<1.3)return null;if(this.end==='won')return'won';this.again();return'again';}const r=this.g.step(dt,i);if(r){this.end=r;return r==='won'?'win':'lose';}return null;}
 auto(){return this.wait>0||this.end?{x:0}:this.g.auto();}
 draw(g){this.g.draw(g);if(this.wait>0||this.end){g.fillStyle='#000a';g.fillRect(0,40,W,40);text(g,this.end==='won'?'YOU WIN':this.end?'TRY AGAIN':this.g.name,80,53,'#ffd23f',14);if(!this.end){const w=this.g.help.split('. ').map(s=>s.replace(/\.$/,''));w.slice(0,2).forEach((s,i)=>text(g,s,80,66+i*8,'#fff',6));}}g.fillStyle='#0002';for(let y=0;y<H;y+=2)g.fillRect(0,y,W,1);}
}
