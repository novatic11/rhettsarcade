// Creatures: unpacks the skinned models exported from Backrooms: For Science and poses their bones.
import {mul,mv,rx,ry,rz} from './mesh.js';
export const KINDS=['duller','hound','smiler','clump','moth'];
// File: header length, header JSON, 18-byte vertices, 16-bit indices.
export function unpack(b){const d=new DataView(b.buffer,b.byteOffset),j=d.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+j))),v=4+j;
 return{...h,vertices:b.slice(v,v+h.n*18),index:new Uint16Array(b.slice(v+h.n*18,v+h.n*18+h.i*2).buffer)};}
const S=Math.sin,C=Math.cos,up=v=>Math.max(0,v),rot=(x,y=0,z=0)=>[ry(y),rx(x),rz(z)].reduce(mul);
// t: seconds, w: 0 standing to 1 moving, ph: distance walked in strides. Returns a rotation per named bone.
const POSE={
 duller(t,w,ph,r=0){const a=S(ph*6.28),b=C(ph*6.28),q=S(t*.55);return{hips:rot(0,0,q*.04+a*.05*w),torso:rot(.14+.10*w,a*.10*w,q*.07),head:rot(.32+S(t*.4)*.08-.2*r,S(t*.25)*.2*(1-r),-q*.14+.22*r+S(t*23)*.05*r),armL:rot(-a*.22*w-.55*w-1.05*r,.10*r,.05-.16*r+S(t*7)*.05*r),armR:rot(a*.22*w-.55*w-1.25*r,-.10*r,-.05+.16*r),foreL:rot(-.10-.35*w-.25*r),foreR:rot(-.10-.35*w-.1*r),legL:rot(a*.42*w),legR:rot(-a*.42*w),shinL:rot(.08+up(-b)*.6*w),shinR:rot(.08+up(b)*.6*w)};},
 hound(t,w,ph,r=0){const a=S(ph*6.28),b=C(ph*6.28);return{body:rot(S(t*1.6)*.025+S(ph*12.56)*.05*w-.75*r,0,a*.04*w),head:rot(.15+.1*S(ph*12.56)*w+.5*r+S(t*38)*.05*r,S(t*.55)*.25*(1-w)),armL:rot(a*.6*w-.9*r),legR:rot(a*.5*w),armR:rot(-a*.6*w-1.1*r),legL:rot(-a*.5*w),foreL:rot(-up(-b)*.6*w),foreR:rot(-up(b)*.6*w),shinL:rot(up(b)*.6*w),shinR:rot(up(-b)*.6*w)};},
 smiler(t,w){return{head:rot(S(t*.33)*.06,S(t*.21)*.15,.10+S(t*.4)*.12+S(t*9)*.03*w)};},
 clump(t,w,ph){return{core:rot(w*S(ph*6.28)*.5+S(t*.8)*.12,S(t*.6)*.35*(1-w),w*C(ph*6.28)*.25+S(t*1.7)*.05)};},
 moth(t){const f=S(t*31)*.7+.15;return{body:rot(S(t*3)*.12),wingL:rot(0,0,f),wingR:rot(0,0,-f)};}};
// Bone matrices for a model, as 4x4s ready for the shader.
export function pose(m,k,t,w,ph,at,yaw,scale=1,x=0){const r=POSE[k](t,w,ph,x),out=new Float32Array(m.bones.length*16),M=[],root=[mv(...at),ry(yaw),[scale,0,0,0,scale,0,0,0,scale,0,0,0]].reduce(mul);
 m.bones.forEach((b,i)=>{const p=b.p<0?root:M[b.p],q=b.p<0?[0,0,0]:m.bones[b.p].w;M[i]=mul(mul(p,mv(b.w[0]-q[0],b.w[1]-q[1],b.w[2]-q[2])),r[b.n]||mv(0,0,0));const f=mul(M[i],mv(-b.w[0],-b.w[1],-b.w[2]));out.set([f[0],f[1],f[2],0,f[3],f[4],f[5],0,f[6],f[7],f[8],0,f[9],f[10],f[11],1],i*16);});return out;}
