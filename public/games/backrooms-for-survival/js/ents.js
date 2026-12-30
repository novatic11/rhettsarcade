// Creatures: unpacks the skinned models exported from Backrooms: For Science and poses their bones.
import {mul,mv,rx,ry,rz} from './mesh.js';
export const KINDS=['duller','hound','smiler','clump','moth'],MORE=['tv','keeper','wraith','spider','rat','dummy','faceling'];
// File: header length, header JSON, 18-byte vertices, 16-bit indices.
export function unpack(b){const d=new DataView(b.buffer,b.byteOffset),j=d.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+j))),v=4+j;
 return{...h,vertices:b.slice(v,v+h.n*18),index:new Uint16Array(b.slice(v+h.n*18,v+h.n*18+h.i*2).buffer)};}
const S=Math.sin,C=Math.cos,up=v=>Math.max(0,v),rot=(x,y=0,z=0)=>[ry(y),rx(x),rz(z)].reduce(mul);
// A plain walk for anything with two legs: s is how far the legs swing.
const legs=(ph,w,s=.5)=>{const a=S(ph*6.28),b=C(ph*6.28);return{legL:rot(a*s*w),legR:rot(-a*s*w),shinL:rot(.05+up(-b)*s*1.3*w),shinR:rot(.05+up(b)*s*1.3*w)};};
// t: seconds, w: 0 standing to 1 moving, ph: distance walked in strides. Returns a rotation per named bone.
const POSE={
 duller(t,w,ph,r=0){const a=S(ph*6.28),b=C(ph*6.28),q=S(t*.55);return{hips:rot(0,0,q*.04+a*.05*w),torso:rot(.14+.10*w,a*.10*w,q*.07),head:rot(.32+S(t*.4)*.08-.2*r,S(t*.25)*.2*(1-r),-q*.14+.22*r+S(t*23)*.05*r),armL:rot(-a*.22*w-.55*w-1.05*r,.10*r,.05-.16*r+S(t*7)*.05*r),armR:rot(a*.22*w-.55*w-1.25*r,-.10*r,-.05+.16*r),foreL:rot(-.10-.35*w-.25*r),foreR:rot(-.10-.35*w-.1*r),legL:rot(a*.42*w),legR:rot(-a*.42*w),shinL:rot(.08+up(-b)*.6*w),shinR:rot(.08+up(b)*.6*w)};},
 hound(t,w,ph,r=0){const a=S(ph*6.28),b=C(ph*6.28);return{body:rot(S(t*1.6)*.025+S(ph*12.56)*.05*w-.75*r,0,a*.04*w),head:rot(.15+.1*S(ph*12.56)*w+.5*r+S(t*38)*.05*r,S(t*.55)*.25*(1-w)),armL:rot(a*.6*w-.9*r),legR:rot(a*.5*w),armR:rot(-a*.6*w-1.1*r),legL:rot(-a*.5*w),foreL:rot(-up(-b)*.6*w),foreR:rot(-up(b)*.6*w),shinL:rot(up(b)*.6*w),shinR:rot(up(-b)*.6*w)};},
 smiler(t,w){return{head:rot(S(t*.33)*.06,S(t*.21)*.15,.10+S(t*.4)*.12+S(t*9)*.03*w)};},
 clump(t,w,ph){return{core:rot(w*S(ph*6.28)*.5+S(t*.8)*.12,S(t*.6)*.35*(1-w),w*C(ph*6.28)*.25+S(t*1.7)*.05)};},
 // Stands with its hands hanging, head tipped, and jerks a little when it moves.
 tv(t,w,ph,r=0){const a=S(ph*6.28),j=S(t*17)*S(t*2.3)>.8?.12:0;return{...legs(ph,w,.42),hips:rot(0,a*.05*w,a*.03*w),torso:rot(.04+.10*w,-a*.08*w,S(t*.5)*.03),head:rot(.02+.10*w-.05*r,S(t*.4)*.12*(1-w)*(1-r),.16*S(t*.31)+j),armL:rot(-a*.18*w-1.45*r,.12*r,.07-.2*r),armR:rot(a*.18*w-1.45*r,-.12*r,-.07+.2*r),foreL:rot(-.12-.3*r),foreR:rot(-.12-.3*r)};},
 // A stiff, even walk, sweeping. r: chasing or holding, broom up.
 keeper(t,w,ph,r=0){const a=S(ph*6.28),q=S(t*1.9)*(1-r);return{...legs(ph,w,.40+.3*r),hips:rot(0,a*.06*w,0),torso:rot(.10+.12*r,q*.14-a*.06*w,0),head:rot(.12-.2*r,S(t*.6)*.35*(1-r),S(t*.35)*.10+.12*r),armL:rot(-.55-1.0*r,.35*(1-r),-.10),foreL:rot(-.75+.4*r),armR:rot(-.5+q*.12-1.3*r,-.2*(1-r),.05),foreR:rot(-.55+.2*r),broom:rot(.15-.5*r)};},
 // Floats, arms trailing, then reaching.
 wraith(t,w,ph,r=0){return{hips:rot(.10+.16*w+S(t*.9)*.03,0,S(t*.7)*.05),torso:rot(.10+S(t*1.1)*.04,S(t*.5)*.08,0),head:rot(.10-.2*r,S(t*.45)*.2*(1-r),S(t*.8)*.12+S(t*29)*.05*r),armL:rot(-.35-.35*w-1.0*r+S(t*1.3)*.08,0,.14),armR:rot(-.30-.55*w-1.0*r+S(t*1.1+1)*.08,0,-.14),foreL:rot(-.35-.2*S(t*.9)),foreR:rot(-.45+.2*S(t*.8))};},
 // Legs move in two sets of four.
 spider(t,w,ph,r=0){const o={body:rot(S(t*1.7)*.03-.55*r,0,S(ph*12.56)*.03*w)};for(let i=0;i<8;i++){const L=i<4?-1:1,k=i%4,p=ph*6.28*2+((k+(i<4?0:1))%2)*Math.PI;o['leg'+i]=rot(r*(k<2?-.9:0)+S(t*2.1+i)*.02,S(p)*.26*w,L*(up(C(p))*.24*w+S(t*1.4+i*1.3)*.02));}return o;},
 rat(t,w,ph){return{root:rot(S(ph*25)*.06*w,S(ph*12.56)*.12*w,0),head:rot(S(t*7)*.08*(1-w),S(t*2.3)*.35*(1-w))};},
 // Stiff steps from the hips, no sway; a doorknob turn of the head. r: arms out.
 dummy(t,w,ph,r=0){const a=S(ph*6.28);return{...legs(ph,w,.36),torso:rot(.03+.10*r,0,0),head:rot(.05-.12*r,.30*(1-r),.20+.12*r),armL:rot(-.12-a*.12*w-1.35*r,0,.05),armR:rot(-.30+a*.12*w-1.15*r,0,-.12),foreL:rot(-.18),foreR:rot(-.55+.3*r)};},
 // r: which way the head is turned.
 faceling(t,w,ph,r=0){const a=S(ph*6.28);return{...legs(ph,w,.48),hips:rot(0,a*.05*w,0),torso:rot(.03,-a*.10*w,S(t*.6)*.02),head:rot(.03,r,S(t*.4)*.04),armL:rot(-a*.36*w,0,.05),armR:rot(a*.36*w,0,-.05),foreL:rot(-.12-.12*w),foreR:rot(-.12-.12*w)};},
 skater(t,w,ph,r=0){const a=S(ph*3.14);return{hips:rot(.10*w,a*.10*w,a*.10*w),torso:rot(.16*w,-a*.22*w,-a*.08*w),head:rot(-.08*w,r,0),armL:rot(-a*.55*w,0,.16),armR:rot(a*.55*w,0,-.16),foreL:rot(-.25),foreR:rot(-.25),legL:rot(-.12*w+a*.34*w,0,up(-a)*.24*w),legR:rot(-.12*w-a*.34*w,0,-up(a)*.24*w),shinL:rot(.24*w+up(a)*.3*w),shinR:rot(.24*w+up(-a)*.3*w)};},
 moth(t){const f=S(t*31)*.7+.15;return{body:rot(S(t*3)*.12),wingL:rot(0,0,f),wingR:rot(0,0,-f)};}};
// Bone matrices for a model, as 4x4s ready for the shader.
export function pose(m,k,t,w,ph,at,yaw,scale=1,x=0){const r=POSE[k](t,w,ph,x),out=new Float32Array(m.bones.length*16),M=[],root=[mv(...at),ry(yaw),[scale,0,0,0,scale,0,0,0,scale,0,0,0]].reduce(mul);
 m.bones.forEach((b,i)=>{const p=b.p<0?root:M[b.p],q=b.p<0?[0,0,0]:m.bones[b.p].w;M[i]=mul(mul(p,mv(b.w[0]-q[0],b.w[1]-q[1],b.w[2]-q[2])),r[b.n]||mv(0,0,0));const f=mul(M[i],mv(-b.w[0],-b.w[1],-b.w[2]));out.set([f[0],f[1],f[2],0,f[3],f[4],f[5],0,f[6],f[7],f[8],0,f[9],f[10],f[11],1],i*16);});return out;}
