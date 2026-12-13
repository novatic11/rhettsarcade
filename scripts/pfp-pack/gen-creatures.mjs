// Generated creatures: invented critters built from a body, ears, eyes, a mouth, markings, limbs, a tail
// and an accessory. Every creature is its own species with its own name, and no two share more than a
// few traits (see distinct() in gen-util.mjs).
import {rng,r1,hsl,hueName,poly,rotEllipse,star,scallop,spikes,distinct,nameOk,cap,article,listing} from './gen-util.mjs';

const P=(x,y)=>`${r1(x)} ${r1(y)}`;

// ---------- bodies ----------
// Each body gives its shapes plus topAt(dx): the y of the body's top edge dx from the centre line.
const BODIES={
 round:{make:c=>[['e',c.cx,c.cy,c.rx,c.ry,'m']],topAt:(c,dx)=>c.cy-c.ry*Math.sqrt(Math.max(0,1-(dx/c.rx)**2))},
 egg:{make:c=>[['p',`M${P(c.cx,c.top)}C${P(c.cx+c.rx*.78,c.top)} ${P(c.cx+c.rx*1.12,c.cy+c.ry*.9)} ${P(c.cx,c.cy+c.ry)}C${P(c.cx-c.rx*1.12,c.cy+c.ry*.9)} ${P(c.cx-c.rx*.78,c.top)} ${P(c.cx,c.top)}Z`,'m']],topAt:(c,dx)=>c.top+c.ry*.42*(dx/c.rx)**2*1.6},
 bean:{make:c=>[['r',c.cx-c.rx,c.top,c.rx*2,c.ry*2,r1(c.rx*.62),'m']],topAt:(c,dx)=>{const k=c.rx*.62,ex=Math.abs(dx)-(c.rx-k);return ex<=0?c.top:c.top+k-Math.sqrt(Math.max(0,k*k-ex*ex));}},
 blocky:{make:c=>[['r',c.cx-c.rx,c.top,c.rx*2,c.ry*2,14,'m']],topAt:(c,dx)=>{const ex=Math.abs(dx)-(c.rx-14);return ex<=0?c.top:c.top+14-Math.sqrt(Math.max(0,196-ex*ex));}},
 fluff:{make:c=>[['p',scallop(c.cx,c.cy,c.rx-3,c.ry-3,14,.6,-90),'m']],topAt:(c,dx)=>c.cy-c.ry*Math.sqrt(Math.max(0,1-(dx/c.rx)**2))},
 ghosty:{make:c=>{const b=c.cy+c.ry,w=c.rx*2/5;let d=`M${P(c.cx-c.rx,b)}V${r1(c.cy)}A${r1(c.rx)} ${r1(c.ry)} 0 0 1 ${P(c.cx+c.rx,c.cy)}V${r1(b)}`;for(let i=0;i<5;i++){const x=c.cx+c.rx-w*i;d+=`Q${P(x-w/2,b-(i%2?-8:9))} ${P(x-w,b)}`;}return [['p',d+'Z','m']];},topAt:(c,dx)=>c.cy-c.ry*Math.sqrt(Math.max(0,1-(dx/c.rx)**2))},
 tall:{make:c=>[['r',c.cx-c.rx,c.top,c.rx*2,c.ry*2,r1(c.rx),'m']],topAt:(c,dx)=>c.top+c.rx-Math.sqrt(Math.max(0,c.rx*c.rx-dx*dx))},
 bell:{make:c=>[['p',`M${P(c.cx-c.rx,c.cy+c.ry-6)}Q${P(c.cx-c.rx,c.cy+c.ry)} ${P(c.cx-c.rx+8,c.cy+c.ry)}H${r1(c.cx+c.rx-8)}Q${P(c.cx+c.rx,c.cy+c.ry)} ${P(c.cx+c.rx,c.cy+c.ry-6)}C${P(c.cx+c.rx,c.cy-c.ry*.2)} ${P(c.cx+c.rx*.72,c.top)} ${P(c.cx,c.top)}C${P(c.cx-c.rx*.72,c.top)} ${P(c.cx-c.rx,c.cy-c.ry*.2)} ${P(c.cx-c.rx,c.cy+c.ry-6)}Z`,'m']],topAt:(c,dx)=>c.top+c.ry*.55*(dx/c.rx)**2*1.5},
 spiky:{make:c=>[['p',spikes(c.cx,c.cy,c.rx-6,c.rx+5,15),'m'],['e',c.cx,c.cy,c.rx-4,c.ry-4,'m']],topAt:(c,dx)=>c.cy-(c.ry-4)*Math.sqrt(Math.max(0,1-(dx/(c.rx-4))**2))},
 drop:{make:c=>[['p',`M${P(c.cx,c.top-10)}C${P(c.cx+c.rx*.4,c.cy-c.ry*.62)} ${P(c.cx+c.rx,c.cy-c.ry*.2)} ${P(c.cx+c.rx,c.cy+c.ry*.25)}A${r1(c.rx)} ${r1(c.ry*.75)} 0 0 1 ${P(c.cx-c.rx,c.cy+c.ry*.25)}C${P(c.cx-c.rx,c.cy-c.ry*.2)} ${P(c.cx-c.rx*.4,c.cy-c.ry*.62)} ${P(c.cx,c.top-10)}Z`,'m']],topAt:(c,dx)=>c.top-10+Math.abs(dx)*1.1},
};
const EARLESS=new Set(['drop','spiky']);

// ---------- parts ----------
const EARS={
 none:()=>[],
 cat:c=>[-1,1].flatMap(s=>{const o=[c.cx+s*c.rx*.8,c.earY+12],t=[c.cx+s*c.rx*.64,c.top-24],i=[c.cx+s*c.rx*.16,c.top+6],m=[(o[0]+t[0]+i[0])/3,(o[1]+t[1]+i[1])/3],k=p=>[m[0]+(p[0]-m[0])*.55,m[1]+(p[1]-m[1])*.55];return [['p',poly([o,t,i]),'m'],['p',poly([k(o),k(t),k(i)]),'a']];}),
 round:c=>[-1,1].flatMap(s=>{const r=c.rx*.3;return [['c',r1(c.cx+s*c.rx*.64),r1(c.earY-3),r1(r),'m'],['c',r1(c.cx+s*c.rx*.64),r1(c.earY-3),r1(r*.55),'a']];}),
 bunny:c=>[-1,1].flatMap(s=>[['p',rotEllipse(c.cx+s*c.rx*.34,c.top-18,28,10.5,90+s*12),'m'],['p',rotEllipse(c.cx+s*c.rx*.34,c.top-16,20,5,90+s*12),'a']]),
 floppy:c=>[-1,1].map(s=>['p',rotEllipse(c.cx+s*c.rx*.9,c.cy-c.ry*.28,27,11.5,90-s*28),'m2']),
 horns:c=>[-1,1].map(s=>{const b1=[c.cx+s*c.rx*.26,c.topAt(c.rx*.26)+8],b2=[c.cx+s*c.rx*.6,c.topAt(c.rx*.6)+10],tip=[c.cx+s*c.rx*.9,c.top-24];return ['p',`M${P(...b1)}Q${P(c.cx+s*c.rx*.26,c.top-14)} ${P(...tip)}Q${P(c.cx+s*c.rx*.74,c.top-2)} ${P(...b2)}Z`,'a2'];}),
 antennae:c=>[-1,1].flatMap(s=>[['p',`M${P(c.cx+s*12,c.topAt(12)+4)}Q${P(c.cx+s*13,c.top-14)} ${P(c.cx+s*26,c.top-26)}`,'ks'],['c',r1(c.cx+s*26),r1(c.top-26),5.5,'a']]),
 sprout:c=>{const y=c.topAt(0);return [['p',`M${P(c.cx,y+4)}V${r1(y-12)}`,'ks'],...[-1,1].map(s=>['p',`M${P(c.cx,y-12)}Q${P(c.cx+s*8,y-30)} ${P(c.cx+s*25,y-24)}Q${P(c.cx+s*14,y-8)} ${P(c.cx,y-12)}Z`,'a2'])];},
 unihorn:c=>{const y=c.topAt(0);return [['p',poly([[c.cx-8,y+8],[c.cx+8,y+8],[c.cx,y-26]]),'a2'],['p',`M${P(c.cx-5,y-2)}L${P(c.cx+4,y-6)}M${P(c.cx-3,y-12)}L${P(c.cx+3,y-15)}`,'ks']];},
 crest:c=>{const y=c.topAt(0);return [['p',poly([[c.cx-17,y+8],[c.cx-13,y-13],[c.cx-5,y-1],[c.cx,y-22],[c.cx+5,y-1],[c.cx+13,y-13],[c.cx+17,y+8]]),'a']];},
 tufts:c=>[-14,0,14].map((dx,i)=>['p',rotEllipse(c.cx+dx,c.topAt(dx)-7,15,5.5,90+dx*1.6),i===1?'a':'m']),
 fins:c=>[-1,1].flatMap(s=>[0,1,2].map(k=>{const bx=c.cx+s*c.rx*.88,by=c.cy-c.ry*.32+(k-1)*12,a=(-38+k*38)*Math.PI/180,dx=Math.cos(a)*12*s,dy=Math.sin(a)*12;return ['p',rotEllipse(bx+dx,by+dy,14,5,s>0?a*180/Math.PI:180-a*180/Math.PI),'a'];})),
 leaf:c=>[-1,1].flatMap(s=>{const a=[c.cx+s*c.rx*.86,c.cy-c.ry*.36],t=[c.cx+s*(c.rx+24),c.cy-c.ry*.72],b=[c.cx+s*c.rx*.8,c.cy];return [['p',poly([a,t,b]),'m'],['p',poly([[a[0]+s*4,a[1]+5],[t[0]-s*8,t[1]+6],[b[0]+s*4,b[1]-6]]),'a']];}),
};
const TALL_EARS=new Set(['cat','bunny','horns','antennae','sprout','unihorn','crest','tufts']);
const SIDE_EARS=new Set(['floppy','fins','leaf']);

const eye1={
 dot:(x,y)=>[['c',r1(x),r1(y),5.2,'k'],['c',r1(x+1.7),r1(y-1.8),1.8,'w']],
 shiny:(x,y)=>[['c',r1(x),r1(y),9.5,'w'],['c',r1(x),r1(y+1),6.4,'k'],['c',r1(x+2.2),r1(y-1.4),2.4,'w']],
 big:(x,y)=>[['e',r1(x),r1(y),8,10.5,'k'],['c',r1(x+2.6),r1(y-3.6),3.1,'w'],['c',r1(x-2.4),r1(y+3.8),1.5,'w']],
 sleepy:(x,y)=>[['p',`M${P(x-7,y)}Q${P(x,y+6)} ${P(x+7,y)}`,'ks']],
 happy:(x,y)=>[['p',`M${P(x-7,y+3)}Q${P(x,y-6)} ${P(x+7,y+3)}`,'ks']],
 wide:(x,y)=>[['e',r1(x),r1(y),9,11.5,'w'],['c',r1(x+2),r1(y-2),4.6,'k']],
 beady:(x,y)=>[['c',r1(x),r1(y),3.6,'k']],
 star:(x,y)=>[['p',star(x,y,7.5,3.3),'k']],
 heart:(x,y)=>[['p',`M${P(x,y+6)}C${P(x-9,y-1)} ${P(x-5,y-8)} ${P(x,y-3)}C${P(x+5,y-8)} ${P(x+9,y-1)} ${P(x,y+6)}Z`,'k']],
 lashes:(x,y,s)=>[['c',r1(x),r1(y),5.2,'k'],['c',r1(x+1.7),r1(y-1.8),1.8,'w'],['p',`M${P(x+s*4,y-4)}L${P(x+s*8,y-8)}M${P(x+s*1,y-5)}L${P(x+s*3,y-10)}`,'ks']],
 angry:(x,y,s)=>[['c',r1(x),r1(y),5.2,'k'],['c',r1(x+1.7),r1(y-1.8),1.8,'w'],['p',`M${P(x+s*8,y-12)}L${P(x-s*6,y-7)}`,'ks']],
};
const EYES={
 ...Object.fromEntries(Object.entries(eye1).map(([k,f])=>[k,c=>[-1,1].flatMap(s=>f(c.cx+s*c.eyeDX,c.eyeY,s))])),
 cyclops:c=>[['c',c.cx,r1(c.eyeY),14,'w'],['c',c.cx,r1(c.eyeY+1),8,'k'],['c',c.cx+3,r1(c.eyeY-3),3,'w']],
 triple:c=>[[c.cx-c.eyeDX,c.eyeY],[c.cx+c.eyeDX,c.eyeY],[c.cx,c.eyeY-14]].flatMap(([x,y])=>[['c',r1(x),r1(y),4.6,'k'],['c',r1(x+1.5),r1(y-1.6),1.6,'w']]),
};
const TWO_EYED=new Set(Object.keys(eye1));

const MOUTHS={
 smile:(x,y)=>[['p',`M${P(x-9,y)}Q${P(x,y+8)} ${P(x+9,y)}`,'ks']],
 grin:(x,y)=>[['p',`M${P(x-11,y)}Q${P(x,y+17)} ${P(x+11,y)}Z`,'k'],['e',x,r1(y+7.5),5,3,'a']],
 fang:(x,y)=>[[-1,1].map(s=>['p',poly([[x+s*7,y+2.6],[x+s*3,y+3.6],[x+s*5,y+9]]),'w']),[-1,1].map(s=>['p',poly([[x+s*7,y+2.6],[x+s*3,y+3.6],[x+s*5,y+9]]),'ks']),[['p',`M${P(x-10,y)}Q${P(x,y+8)} ${P(x+10,y)}`,'ks']]].flat(),
 cat:(x,y)=>[['p',`M${P(x-10,y)}Q${P(x-5,y+6)} ${P(x,y)}M${P(x,y)}Q${P(x+5,y+6)} ${P(x+10,y)}`,'ks']],
 o:(x,y)=>[['e',x,r1(y+3),4,5,'k']],
 tongue:(x,y)=>[['p',`M${P(x-4,y+3)}Q${P(x-4,y+12)} ${P(x,y+12)}Q${P(x+4,y+12)} ${P(x+4,y+3)}Z`,'a'],['p',`M${P(x-9,y)}Q${P(x,y+8)} ${P(x+9,y)}`,'ks']],
 toothy:(x,y)=>[['r',x-12,r1(y-2),24,11,4,'w'],['p',`M${P(x-12,y+3.5)}H${r1(x+12)}M${P(x-4,y-2)}V${r1(y+9)}M${P(x+4,y-2)}V${r1(y+9)}M${P(x-8,y-2)}H${r1(x+8)}Q${P(x+12,y-2)} ${P(x+12,y+2)}V${r1(y+5)}Q${P(x+12,y+9)} ${P(x+8,y+9)}H${r1(x-8)}Q${P(x-12,y+9)} ${P(x-12,y+5)}V${r1(y+2)}Q${P(x-12,y-2)} ${P(x-8,y-2)}`,'ks']],
 beak:(x,y)=>[['p',poly([[x-8,y-3],[x+8,y-3],[x,y+8]]),'a2']],
 flat:(x,y)=>[['p',`M${P(x-7,y+2)}H${r1(x+7)}`,'ks']],
 zigzag:(x,y)=>[['p',`M${P(x-10,y+2)}L${P(x-5,y-2)}L${P(x,y+2)}L${P(x+5,y-2)}L${P(x+10,y+2)}`,'ks']],
 tusks:(x,y)=>[[-1,1].map(s=>['p',poly([[x+s*10,y+3],[x+s*5,y+3],[x+s*8.5,y-7]]),'w']),[-1,1].map(s=>['p',poly([[x+s*10,y+3],[x+s*5,y+3],[x+s*8.5,y-7]]),'ks']),[['p',`M${P(x-11,y+2)}Q${P(x,y+9)} ${P(x+11,y+2)}`,'ks']]].flat(),
 smirk:(x,y)=>[['p',`M${P(x-8,y+2)}Q${P(x+2,y+7)} ${P(x+10,y-3)}`,'ks']],
};
const BIG_MOUTH=new Set(['grin','tongue','toothy']);

const MARKS={
 none:()=>[],
 belly:c=>[['e',c.cx,r1(c.cy+c.ry*.44),r1(c.rx*.56),r1(c.ry*.4),'m2']],
 mask:c=>[['r',r1(c.cx-c.rx*.74),r1(c.eyeY-9),r1(c.rx*1.48),18,9,'m2']],
 spots:c=>[[-150,8],[-28,6],[150,7],[30,5.5],[100,4.5]].map(([a,r])=>{const t=a*Math.PI/180;return ['c',r1(c.cx+c.rx*.72*Math.cos(t)),r1(c.cy+c.ry*.72*Math.sin(t)),r,'m2'];}),
 stripes:c=>[-15,0,15].map(dx=>{const y=c.topAt(dx);return ['p',poly([[c.cx+dx-4,y+1],[c.cx+dx+4,y+1],[c.cx+dx+2,y+(dx?11:15)],[c.cx+dx-2,y+(dx?11:15)]]),'m2'];}),
 gem:c=>[['p',poly([[c.cx,c.eyeY-23],[c.cx+6,c.eyeY-16],[c.cx,c.eyeY-9],[c.cx-6,c.eyeY-16]]),'a2']],
 freckles:c=>[-1,1].flatMap(s=>[[0,0],[4,3],[-4,3]].map(([dx,dy])=>['c',r1(c.cx+s*(c.eyeDX+2)+dx),r1(c.eyeY+11+dy),1.3,'k'])),
 patch:c=>[['c',r1(c.cx+c.eyeDX),r1(c.eyeY),13,'m2']],
 muzzle:c=>[['e',c.cx,r1(c.mouthY+3),17,12,'m2']],
 heart:c=>{const x=c.cx,y=c.cy+c.ry*.5;return [['p',`M${P(x,y+8)}C${P(x-12,y-1)} ${P(x-7,y-11)} ${P(x,y-4)}C${P(x+7,y-11)} ${P(x+12,y-1)} ${P(x,y+8)}Z`,'a']];},
};

const BACK_LIMBS={
 feather:c=>[-1,1].flatMap(s=>[['p',rotEllipse(c.cx+s*(c.rx+6),c.cy-c.ry*.1,25,12,s*-32),'m2'],['p',`M${P(c.cx+s*(c.rx+4),c.cy-c.ry*.06)}l${r1(s*14)} -9M${P(c.cx+s*(c.rx+2),c.cy+c.ry*.08)}l${r1(s*16)} -6`,'ks']]),
 bat:c=>[-1,1].map(s=>['p',poly([[c.cx+s*c.rx*.6,c.cy-c.ry*.32],[c.cx+s*(c.rx+28),c.cy-c.ry*.78],[c.cx+s*(c.rx+22),c.cy-c.ry*.1],[c.cx+s*(c.rx+13),c.cy+c.ry*.02],[c.cx+s*(c.rx+6),c.cy-c.ry*.04],[c.cx+s*c.rx*.8,c.cy+c.ry*.22]]),'m2']),
 bug:c=>[-1,1].flatMap(s=>[['p',rotEllipse(c.cx+s*(c.rx+3),c.cy-c.ry*.48,21,11,s*-38),'m2'],['p',rotEllipse(c.cx+s*(c.rx+1),c.cy+c.ry*.05,15,8,s*-12),'m2']]),
 tentacles:c=>[-.62,-.22,.22,.62].map(k=>['p',rotEllipse(c.cx+k*c.rx,c.cy+c.ry*.84,18,7.5,90+k*40),'m']),
};
const FRONT_LIMBS={
 arms:c=>[-1,1].map(s=>['p',rotEllipse(c.cx+s*c.rx*.95,c.cy+c.ry*.24,13,7.5,90-s*28),'m']),
 wave:c=>[['p',rotEllipse(c.cx-c.rx*.95,c.cy+c.ry*.24,13,7.5,118),'m'],['p',rotEllipse(c.cx+c.rx*1.02,c.cy-c.ry*.12,13,7.5,118),'m']],
 feet:c=>[-1,1].map(s=>['e',r1(c.cx+s*c.rx*.42),r1(c.cy+c.ry-1),12,7,'m']),
};
const LIMBS=['none','arms','wave','feet','feather','bat','bug','tentacles'];

const TAILS={
 none:()=>[],
 fluffy:c=>[['p',rotEllipse(c.cx+c.rx*.95,c.cy+c.ry*.38,21,11,-42),'m2']],
 spike:c=>[['p',poly([[c.cx+c.rx*.8,c.cy+c.ry*.28],[c.cx+c.rx+24,c.cy+c.ry*.02],[c.cx+c.rx*.86,c.cy+c.ry*.64]]),'m']],
 curl:c=>[['p',`M${P(c.cx+c.rx*.86,c.cy+c.ry*.48)}c18 4 26 -16 14 -24c-8 -5 -14 4 -8 9`,'as']],
 bolt:c=>[['p',poly([[c.cx+c.rx*.82,c.cy+c.ry*.3],[c.cx+c.rx+12,c.cy+c.ry*.18],[c.cx+c.rx+8,c.cy+c.ry*.02],[c.cx+c.rx+26,c.cy-c.ry*.1],[c.cx+c.rx+14,c.cy+c.ry*.36],[c.cx+c.rx+18,c.cy+c.ry*.5],[c.cx+c.rx*.86,c.cy+c.ry*.6]]),'a']],
 ball:c=>[['p',`M${P(c.cx+c.rx*.9,c.cy+c.ry*.5)}Q${P(c.cx+c.rx+16,c.cy+c.ry*.55)} ${P(c.cx+c.rx+18,c.cy+c.ry*.1)}`,'ks'],['c',r1(c.cx+c.rx+18),r1(c.cy+c.ry*.06),7,'a2']],
};

const ACCS={
 none:()=>[],
 bow:c=>{const x=c.cx+c.rx*.46,y=c.topAt(c.rx*.46)+4;return [['p',poly([[x,y],[x-13,y-9],[x-13,y+9]]),'a'],['p',poly([[x,y],[x+13,y-9],[x+13,y+9]]),'a'],['c',r1(x),r1(y),4.2,'a2']];},
 tophat:c=>{const y=c.topAt(0);return [['r',c.cx-24,r1(y-5),48,8,3,'k'],['r',c.cx-16,r1(y-35),32,32,3,'k'],['r',c.cx-16,r1(y-14),32,7,0,'a']];},
 party:c=>{const y=c.topAt(0);return [['p',poly([[c.cx-15,y+5],[c.cx+15,y+5],[c.cx+5,y-34]]),'a'],['p',poly([[c.cx-9,y-9],[c.cx+11,y-9],[c.cx+9,y-17],[c.cx-5,y-17]]),'a2'],['c',r1(c.cx+5),r1(y-35),5,'w']];},
 crown:c=>{const y=c.topAt(0);return [['p',poly([[c.cx-15,y+6],[c.cx-17,y-14],[c.cx-8,y-4],[c.cx,y-20],[c.cx+8,y-4],[c.cx+17,y-14],[c.cx+15,y+6]]),'a2'],['c',c.cx,r1(y-1),3,'a']];},
 flower:c=>{const x=c.cx-c.rx*.5,y=c.topAt(c.rx*.5)+4;return [...[0,72,144,216,288].map(a=>{const t=(a-90)*Math.PI/180;return ['c',r1(x+7*Math.cos(t)),r1(y+7*Math.sin(t)),6,'a'];}),['c',r1(x),r1(y),4.6,'a2']];},
 scarf:c=>{const y=c.cy+c.ry*.6,x=c.cx+c.rx*.22;return [['p',poly([[x,y+6],[x+13,y+6],[x+19,y+27],[x+6,y+29]]),'a'],['r',r1(c.cx-c.rx*.8),r1(y),r1(c.rx*1.6),12,6,'a'],['p',`M${P(x+8,y+24)}l1.5 5M${P(x+13,y+23)}l1.5 5`,'ks']];},
 glasses:c=>[['c',r1(c.cx-c.eyeDX),r1(c.eyeY),11,'ks'],['c',r1(c.cx+c.eyeDX),r1(c.eyeY),11,'ks'],['p',`M${P(c.cx-c.eyeDX+11,c.eyeY)}H${r1(c.cx+c.eyeDX-11)}`,'ks']],
 headphones:c=>[['p',`M${P(c.cx-c.rx*.94,c.cy-c.ry*.24)}C${P(c.cx-c.rx*.94,c.top-22)} ${P(c.cx+c.rx*.94,c.top-22)} ${P(c.cx+c.rx*.94,c.cy-c.ry*.24)}`,'as'],['r',r1(c.cx-c.rx*.94-8),r1(c.cy-c.ry*.36),15,24,6,'a'],['r',r1(c.cx+c.rx*.94-7),r1(c.cy-c.ry*.36),15,24,6,'a']],
 beanie:c=>{const y=c.topAt(c.rx*.7)+6,w=c.rx*.74;return [['p',`M${P(c.cx-w,y)}C${P(c.cx-w,c.top-20)} ${P(c.cx+w,c.top-20)} ${P(c.cx+w,y)}Z`,'a'],['r',r1(c.cx-w-2),r1(y-6),r1(w*2+4),10,5,'a2'],['c',c.cx,r1(c.top-14),6.5,'w']];},
 halo:c=>[['e',c.cx,r1(c.top-13),22,6,'as']],
 bandana:c=>{const y=c.cy+c.ry*.5;return [['p',poly([[c.cx-c.rx*.66,y],[c.cx+c.rx*.66,y],[c.cx,y+c.ry*.42]]),'a'],['c',r1(c.cx-c.rx*.2),r1(y+5),1.8,'w'],['c',r1(c.cx+c.rx*.18),r1(y+6),1.8,'w'],['c',c.cx,r1(y+13),1.8,'w']];},
 monocle:c=>[['c',r1(c.cx+c.eyeDX),r1(c.eyeY),11,'ks'],['p',`M${P(c.cx+c.eyeDX+8,c.eyeY+8)}Q${P(c.cx+c.eyeDX+16,c.eyeY+22)} ${P(c.cx+c.eyeDX+8,c.eyeY+34)}`,'ks']],
 bowtie:c=>{const y=c.cy+c.ry*.66;return [['p',poly([[c.cx,y],[c.cx-14,y-8],[c.cx-14,y+8]]),'a'],['p',poly([[c.cx,y],[c.cx+14,y-8],[c.cx+14,y+8]]),'a'],['c',c.cx,r1(y),3.8,'a2']];},
 leafhat:c=>{const y=c.topAt(0);return [['p',`M${P(c.cx-20,y+6)}Q${P(c.cx-12,y-20)} ${P(c.cx+18,y-16)}Q${P(c.cx+14,y+4)} ${P(c.cx-20,y+6)}Z`,'a2'],['p',`M${P(c.cx-14,y+2)}Q${P(c.cx,y-8)} ${P(c.cx+14,y-13)}`,'ks']];},
 clip:c=>{const x=c.cx+c.rx*.52,y=c.topAt(c.rx*.52)+8;return [['p',star(x,y,8,3.6),'a2']];},
};
const HATS=new Set(['tophat','party','crown','beanie','leafhat']);
const NECK=new Set(['scarf','bandana','bowtie']);

// ---------- kinds ----------
// Each kind leans on certain parts and hues, and has its own name endings.
const W=(list,boost={})=>Object.fromEntries(list.map(k=>[k,boost[k]??1]));
const KINDS={
 fluff:{noun:'fluffball',hues:[[0,60],[300,360],[25,50],[190,230]],light:[.66,.8],sat:[.4,.7],
  body:W(Object.keys(BODIES),{fluff:4,round:3,egg:2,bean:2,drop:0,spiky:0,tall:1}),ears:W(Object.keys(EARS),{cat:3,round:3,bunny:3,floppy:3,none:.5,horns:.3,fins:.2,crest:.3,tufts:1}),
  ends:['kin','puff','bun','mop','sy','let','ble','loo','pip','nook','wick','muff','dle','bit']},
 beast:{noun:'beastie',hues:[[0,360]],light:[.48,.62],sat:[.45,.7],
  body:W(Object.keys(BODIES),{blocky:3,round:2,egg:2,spiky:2,bell:2,drop:0,fluff:1}),ears:W(Object.keys(EARS),{horns:4,unihorn:2,crest:2,cat:1,leaf:2,none:1,bunny:.2,sprout:.2}),
  eyes:{angry:3,cyclops:2,triple:2},mouth:{fang:3,toothy:3,tusks:3,grin:2,zigzag:2},
  ends:['gor','rax','mok','thar','grum','gash','rok','zug','dor','mash','bruk','gnar','torr','kraw']},
 sea:{noun:'sea critter',hues:[[160,250],[300,345]],light:[.55,.72],sat:[.45,.75],
  body:W(Object.keys(BODIES),{round:2,drop:3,ghosty:2,egg:2,bean:1,blocky:.3,spiky:1}),ears:W(Object.keys(EARS),{fins:5,crest:2,none:3,antennae:1,cat:0,bunny:0,horns:.3,round:.3,leaf:1}),
  limbs:{tentacles:5,none:3},ends:['fin','gill','bub','splash','kelp','ripple','squid','mer','shell','bloop','tide','surf','reef','drift']},
 bug:{noun:'bug',hues:[[60,140],[0,25],[265,300],[40,60]],light:[.5,.66],sat:[.5,.75],
  body:W(Object.keys(BODIES),{round:3,egg:2,bean:3,drop:0,ghosty:0,fluff:.5}),ears:W(Object.keys(EARS),{antennae:8,none:.5,crest:.5}),
  limbs:{bug:6,arms:1,feet:1},marks:{spots:3,stripes:2},ends:['buzz','chit','zip','flit','mite','hop','skit','dart','zzle','whirr','click','nibble','scuttle','thrum']},
 sprout:{noun:'sprout',hues:[[75,150],[320,350]],light:[.55,.7],sat:[.4,.65],
  body:W(Object.keys(BODIES),{drop:3,round:2,bean:2,tall:2,bell:2,spiky:.5}),ears:W(Object.keys(EARS),{sprout:6,leaf:2,none:2,tufts:1}),acc:{flower:4,leafhat:3},
  ends:['sprout','leaf','bud','root','bloom','moss','seed','fern','petal','stem','twig','sap','clover','thistle']},
 ember:{noun:'ember imp',hues:[[0,45]],light:[.52,.64],sat:[.65,.85],
  body:W(Object.keys(BODIES),{drop:5,spiky:3,round:1,bell:1}),ears:W(Object.keys(EARS),{tufts:5,horns:3,none:3,crest:2}),
  ends:['spark','flare','char','blaze','cinder','scorch','fizz','glow','singe','kindle','flick','smolder','torch','pyre']},
 frost:{noun:'frost sprite',hues:[[185,235],[255,280]],light:[.7,.84],sat:[.3,.6],
  body:W(Object.keys(BODIES),{round:2,fluff:2,spiky:2,drop:2,tall:1}),ears:W(Object.keys(EARS),{crest:3,unihorn:3,round:2,none:2,cat:1,tufts:1}),
  ends:['frost','flake','chill','rime','shiver','sleet','glint','drift','hail','nip','glaze','icicle','snow','crisp']},
 sky:{noun:'sky critter',hues:[[0,360]],light:[.6,.74],sat:[.5,.75],
  body:W(Object.keys(BODIES),{round:3,egg:3,bean:1,drop:1,fluff:2,spiky:0}),ears:W(Object.keys(EARS),{tufts:5,crest:3,none:2,cat:0,bunny:0,horns:0}),
  limbs:{feather:6,feet:2},mouth:{beak:7},ends:['wing','chirp','swoop','flap','tweet','plume','hoot','trill','soar','peep','warble','glide','flutter','whistle']},
 spook:{noun:'spirit',hues:[[250,300],[140,190],[0,360]],light:[.76,.88],sat:[.2,.5],
  body:W(Object.keys(BODIES),{ghosty:6,drop:2,tall:2,bell:1}),ears:W(Object.keys(EARS),{none:5,horns:2,cat:1,antennae:1,tufts:1}),acc:{halo:3},
  eyes:{big:3,wide:2,sleepy:2,cyclops:2},ends:['wisp','shade','haunt','mist','murk','moan','veil','glim','fade','hush','whirl','shroud','dusk','echo']},
 gloop:{noun:'slime',hues:[[80,150],[280,325],[165,200]],light:[.55,.7],sat:[.5,.75],
  body:W(Object.keys(BODIES),{drop:5,ghosty:2,bell:3,round:1}),ears:W(Object.keys(EARS),{none:6,antennae:2,sprout:1,crest:.5}),
  limbs:{none:5,tentacles:2},ends:['gloop','blob','goo','splurt','drip','squish','glop','slurp','plop','gunk','jell','smoosh','wobble','splat']},
};
const STARTS=['Bram','Quib','Fiz','Mol','Snu','Pim','Gor','Wib','Tor','Lum','Zep','Nib','Kip','Dro','Flo','Grum','Hob','Jin','Kel','Mu','Nox','Oob','Plu','Rok','Sil','Tam','Ul','Vex','Wim','Yab','Zim','Bix','Cob','Dib','Fen','Gib','Hux','Ix','Jub','Kaz','Lob','Mim','Nub','Op','Pex','Quill','Rib','Sop','Ub','Wex','Yip','Zoz','Bop','Ceb','Dax','Elm','Fob','Gub','Hap','Ivo','Jax','Kob','Lix','Mox','Nim','Orb','Pob','Rix','Sib','Tov','Vim','Wub','Yol','Zub','Bree','Clo','Dree','Flib','Glim','Pling','Scoo','Skib','Trin','Whim'];

const DESC={
 ears:{cat:'pointy ears',round:'round ears',bunny:'tall bunny ears',floppy:'floppy ears',horns:'curly horns',antennae:'bobbly antennae',sprout:'a leafy sprout',unihorn:'a single horn',crest:'a spiky crest',tufts:'three wild tufts',fins:'frilly gills',leaf:'long pointed ears'},
 eyes:{dot:'button eyes',shiny:'big shiny eyes',big:'huge dark eyes',sleepy:'sleepy eyes',happy:'happy closed eyes',wide:'wide eyes',beady:'beady eyes',star:'star-shaped eyes',heart:'heart eyes',lashes:'long lashes',angry:'a grumpy frown',cyclops:'one giant eye',triple:'three eyes'},
 mouth:{smile:'a sweet smile',grin:'a big open grin',fang:'two little fangs',cat:'a cat-like mouth',o:'a surprised little mouth',tongue:'its tongue poking out',toothy:'a toothy grin',beak:'a tiny beak',flat:'an unimpressed look',zigzag:'a wobbly mouth',tusks:'two stubby tusks',smirk:'a sly smirk'},
 marks:{belly:'a pale belly',mask:'a bandit mask',spots:'spots',stripes:'a striped head',gem:'a gem on its forehead',freckles:'freckles',patch:'a patch over one eye',muzzle:'a pale muzzle',heart:'a heart on its tummy'},
 limbs:{arms:'little arms',wave:'a friendly wave',feet:'stubby feet',feather:'feathery wings',bat:'bat wings',bug:'buzzy wings',tentacles:'wiggly tentacles'},
 tail:{fluffy:'a fluffy tail',spike:'a spiky tail',curl:'a curly tail',bolt:'a zigzag tail',ball:'a tufted tail'},
 acc:{bow:'a bow',tophat:'a tiny top hat',party:'a party hat',crown:'a crown',flower:'a flower',scarf:'a scarf',glasses:'round glasses',headphones:'headphones',beanie:'a bobble hat',halo:'a halo',bandana:'a bandana',monocle:'a monocle',bowtie:'a bow tie',leafhat:'a leaf hat',clip:'a star clip'},
};

function makeCreature(kindId,n){
 const K=KINDS[kindId],R=rng('creature:'+kindId+':'+n);
 const body=R.weighted(K.body);
 let ears=EARLESS.has(body)?R.weighted({none:3,antennae:body==='spiky'?1:0,sprout:body==='drop'?1:0}):R.weighted(K.ears);
 const eyes=R.weighted({...W(Object.keys(EYES),{cyclops:.5,triple:.4,heart:.6}),...K.eyes});
 let mouth=R.weighted({...W(Object.keys(MOUTHS),{beak:.25}),...K.mouth});
 let limbs=R.weighted({...W(LIMBS,{none:1.5,bug:.3,tentacles:.4}),...K.limbs});
 let marks=R.weighted({...W(Object.keys(MARKS),{none:1.5}),...K.marks});
 let tail=R.weighted(W(Object.keys(TAILS),{none:3}));
 let acc=R.weighted({...W(Object.keys(ACCS),{none:2}),...K.acc});
 const spacing=R.pick(['close','normal','wide']);
 // Clashing parts give way.
 if(['feather','bat','bug'].includes(limbs)&&tail!=='none')tail='none';
 if(SIDE_EARS.has(ears)&&['feather','bat','bug','arms','wave'].includes(limbs))limbs=R.pick(['none','feet']);
 if(SIDE_EARS.has(ears)&&acc==='headphones')acc='none';
 if(HATS.has(acc)&&TALL_EARS.has(ears))acc=R.pick(['bow','clip','none','scarf']);
 if(acc==='halo'&&ears!=='none'&&ears!=='floppy'&&ears!=='fins'&&ears!=='leaf')acc='none';
 if((acc==='glasses'||acc==='monocle')&&!TWO_EYED.has(eyes))acc='none';
 if(NECK.has(acc)&&BIG_MOUTH.has(mouth))mouth='smile';
 if(NECK.has(acc)&&(marks==='heart'||marks==='belly'&&acc!=='scarf'))marks='none';
 if(marks==='gem'&&eyes==='triple')marks='none';
 if(marks==='patch'&&(!TWO_EYED.has(eyes)||acc==='monocle'))marks='none';
 if(marks==='mask'&&acc==='glasses')marks='none';
 if((acc==='bow'||acc==='clip')&&(ears==='bunny'||ears==='antennae'))acc='flower';
 if(acc==='flower'&&(ears==='bunny'||ears==='antennae'||ears==='horns'))acc='none';
 if(mouth==='beak'&&marks==='muzzle')marks='none';
 if(limbs==='tentacles'&&acc==='bandana')acc='none';
 // Colours.
 const [lo,hi]=R.pick(K.hues),h=R.range(lo,hi),s=R.range(...K.sat),l=R.range(...K.light);
 const m=hsl(h,s,l);
 const tone=R.pick(['light','cream','dark']);
 const m2=tone==='light'?hsl(h,s*.55,Math.min(.93,l+.2)):tone==='cream'?hsl(h+25,.55,.9):hsl(h,Math.min(1,s+.1),l-.17);
 const a=hsl(h+R.pick([150,180,210,120,240]),.72,.62),a2=hsl(h+R.pick([40,-40,60,-60]),.78,.6);
 // Geometry.
 const tall=body==='tall',rx=tall?R.range(31,36):R.range(40,47),ry=tall?R.range(45,49):R.range(37,43);
 const lift=['tentacles','feet'].includes(limbs)?10:0,bottom=(acc==='scarf'?140:141)-lift,cy=bottom-ry;
 const c={cx:80,cy,rx,ry,top:cy-ry};
 c.topAt=dx=>BODIES[body].topAt(c,dx);
 c.earY=c.topAt(c.rx*.6);
 c.eyeY=body==='drop'?cy-ry*.02:tall?cy-ry*.22:cy-ry*.12;
 c.eyeDX=rx*{close:.27,normal:.36,wide:.46}[spacing];
 c.mouthY=c.eyeY+15+ry*.08;
 const shapes=[
  ...TAILS[tail](c),...(BACK_LIMBS[limbs]?.(c)||[]),...EARS[ears](c),
  ...BODIES[body].make(c),...MARKS[marks](c),...(FRONT_LIMBS[limbs]?.(c)||[]),
  ...(eyes==='lashes'||eyes==='angry'?[]:[]),...EYES[eyes](c),...MOUTHS[mouth](c.cx,c.mouthY),
  ...(R.chance(.55)&&!['freckles','mask','patch'].includes(marks)?[-1,1].map(sd=>['e',r1(c.cx+sd*(c.eyeDX+7)),r1(c.eyeY+12),6,3.6,'ag']):[]),
  ...ACCS[acc](c)
 ];
 const traits=[kindId,body,ears,eyes,mouth,marks,limbs,tail,acc,Math.floor(h/30),spacing];
 const parts={ears,eyes,mouth,marks,limbs,tail,acc};
 return {traits,parts,kindId,colors:{m,m2,a,a2},shapes,hue:hueName(h,s,l)};
}

function describe(cr){
 const p=cr.parts,bits=[];
 if(p.ears!=='none')bits.push(DESC.ears[p.ears]);
 bits.push(DESC.eyes[p.eyes]);
 const extra=[p.acc!=='none'&&DESC.acc[p.acc],p.limbs!=='none'&&DESC.limbs[p.limbs],p.tail!=='none'&&DESC.tail[p.tail],p.marks!=='none'&&DESC.marks[p.marks],DESC.mouth[p.mouth]].filter(Boolean);
 bits.push(...extra.slice(0,bits.length<2?2:1));
 const noun=KINDS[cr.kindId].noun;
 return cap(`${article(cr.hue)} ${cr.hue} ${noun} with ${listing(bits)}.`);
}

/** `counts` is {kind: how many}. Returns subjects ready for the style renderers. */
export function creatures(counts,usedNames){
 const out=[];
 for(const [kindId,count] of Object.entries(counts)){
  const K=KINDS[kindId];
  const list=distinct(count,4,n=>makeCreature(kindId,n));
  const R=rng('names:'+kindId);
  for(const cr of list){
   let name='';
   for(let t=0;t<500&&!name;t++){const nm=cap((R.pick(STARTS)+R.pick(K.ends)).toLowerCase());if(!usedNames.has(nm.toLowerCase())&&nameOk(nm))name=nm;}
   if(!name)throw new Error('ran out of names for '+kindId);
   usedNames.add(name.toLowerCase());
   out.push({id:name.toLowerCase(),name,group:'critter',family:'critter',kind:kindId,colors:cr.colors,shapes:cr.shapes,note:describe(cr)});
  }
 }
 return out;
}
export const CREATURE_KINDS=Object.keys(KINDS);
