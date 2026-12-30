// Modelling kit. Every mech and appliance in the game is assembled here from chamfered plates, turned parts, hoses and
// lofted cloth, then merged into one skinned mesh (one draw call). Colour, roughness, metal, glow, bare-edge wear and
// baked occlusion are stored per vertex.
import * as T from '../vendor/three.js';

export const rand=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>(t=clamp(t),t*t*(3-2*t));
export const damp=(a,b,k,dt)=>lerp(a,b,1-Math.exp(-k*dt));
export const angle=a=>Math.atan2(Math.sin(a),Math.cos(a));
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),PI=Math.PI;

// ---------- surfaces: [colour, roughness, metal, glow, wear]. Wear below 0 is cloth. ----------
const S=(c,r,m,g=0,w=.0)=>({c:new T.Color(c),r,m,g,w});
export const MAT={
 steel:S('#767c80',.42,.9),dark:S('#2a2e32',.5,.8),black:S('#121416',.55,.5),rubber:S('#17181a',.9,0,0,-.2),chrome:S('#d5d9dc',.16,1),brass:S('#b98c44',.32,.95),
 gun:S('#3b4046',.38,.85),copper:S('#b0663c',.35,.95),white:S('#dcdcd4',.4,.12),enamel:S('#e9e9e4',.2,.05),cream:S('#e4d9bd',.25,.05),hazard:S('#e0a41c',.5,.2),
 glass:S('#0b1216',.06,.4),shirt:S('#e6e6e2',.85,0,0,-1),
};
export const paint=(c,r=.45,m=.35)=>S(c,r,m),cloth=(c,r=.92)=>S(c,r,0,0,-1),glow=(c,g=2.2)=>S(c,.4,0,Math.min(g,2.45)); // above 2.5 the shader reads a stencil

// ---------- picture atlas: screens (4x4 cells) and stencils ----------
export const CELL={lock:0,low:1,stat:2,call:3,clock:4,heat:5,test:6,wave:7,frost:8,spin:9,tv:10,bars:11,n07:12,haz:13,mf:14,skull:15};
let atlas,grunge;
export function screens(){
 if(atlas)return atlas;const c=document.createElement('canvas');c.width=c.height=1024;const g=c.getContext('2d');g.fillStyle='#000';g.fillRect(0,0,1024,1024);
 const cell=(n,fn)=>{g.save();g.translate(n%4*256,(n>>2)*256);g.beginPath();g.rect(0,0,256,256);g.clip();fn();g.restore();};
 const bg=(a,b)=>{const q=g.createLinearGradient(0,0,0,256);q.addColorStop(0,a);q.addColorStop(1,b);g.fillStyle=q;g.fillRect(0,0,256,256);};
 cell(0,()=>{bg('#2f6fb8','#6a2f8f');g.fillStyle='#fff';g.textAlign='center';g.font='300 62px sans-serif';g.fillText('9:41',128,78);g.font='500 15px sans-serif';g.fillText('Tuesday 30 December',128,102);g.fillStyle='#ffffff40';for(let i=0;i<3;i++)g.fillRect(24,124+i*34,208,27);g.fillStyle='#fff';g.fillRect(88,240,80,5);['#49d66b','#ffc63a','#ff5a5a'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(30,129+i*34,17,17);});});
 cell(1,()=>{bg('#1a0606','#050102');g.strokeStyle='#ff4a3a';g.lineWidth=9;g.strokeRect(62,92,120,62);g.fillStyle='#ff4a3a';g.fillRect(186,110,10,26);g.fillRect(72,102,16,42);g.font='600 26px sans-serif';g.textAlign='center';g.fillText('LOW BATTERY',128,200);});
 cell(2,()=>{const r=rand(4);for(let y=0;y<64;y++)for(let x=0;x<64;x++){const v=r()*200|0;g.fillStyle=`rgb(${v},${v},${v+20})`;g.fillRect(x*4,y*4,4,4);}});
 cell(3,()=>{bg('#0d2f1c','#04120a');g.fillStyle='#37e07a';g.beginPath();g.arc(128,150,44,0,7);g.fill();g.fillStyle='#fff';g.font='600 26px sans-serif';g.textAlign='center';g.fillText('UNKNOWN',128,60);});
 cell(4,()=>{g.fillStyle='#031a12';g.fillRect(0,0,256,256);g.fillStyle='#4dffb0';g.font='700 104px Consolas,monospace';g.textAlign='center';g.fillText('0:00',128,162);});
 cell(5,()=>{const q=g.createRadialGradient(128,190,10,128,130,170);q.addColorStop(0,'#fff0b0');q.addColorStop(.3,'#ff9a2a');q.addColorStop(.7,'#a92505');q.addColorStop(1,'#220400');g.fillStyle=q;g.fillRect(0,0,256,256);g.strokeStyle='#1c0500';g.lineWidth=6;for(let i=1;i<6;i++){g.beginPath();g.moveTo(0,i*44);g.lineTo(256,i*44);g.stroke();}});
 cell(6,()=>{g.fillStyle='#4a4d52';g.fillRect(0,0,256,256);g.strokeStyle='#c8ccd0';g.lineWidth=3;for(let i=0;i<=8;i++){g.beginPath();g.moveTo(i*32,0);g.lineTo(i*32,256);g.moveTo(0,i*32);g.lineTo(256,i*32);g.stroke();}g.save();g.beginPath();g.arc(128,128,112,0,7);g.clip();['#d8d8d8','#d8c82c','#38c8d0','#38b848','#c83cc0','#c83a30','#3440c0'].forEach((c,i)=>{g.fillStyle=c;g.fillRect(16+i*32,64,32,84);});for(let i=0;i<7;i++){const v=i*40;g.fillStyle=`rgb(${v},${v},${v})`;g.fillRect(16+i*32,148,32,40);}g.fillStyle='#111';g.fillRect(16,16,224,48);g.fillRect(16,188,224,60);g.fillStyle='#fff';g.font='700 30px sans-serif';g.textAlign='center';g.fillText('PRIME TIME',128,52);g.restore();});
 cell(7,()=>{g.fillStyle='#04070a';g.fillRect(0,0,256,256);for(let i=0;i<16;i++){const n=2+Math.abs(Math.sin(i*1.9)*9+Math.cos(i*.7)*3)|0;for(let j=0;j<n;j++){g.fillStyle=j>8?'#ff4a5a':j>5?'#ffc84a':'#3affb0';g.fillRect(8+i*15.2,232-j*18,11,13);}}});
 cell(8,()=>{bg('#c8f4ff','#3b8fc0');g.fillStyle='#ffffffc0';const r=rand(9);for(let i=0;i<60;i++)g.fillRect(r()*256,r()*256,5,5);});
 cell(9,()=>{bg('#1c4a6a','#08202f');g.strokeStyle='#a9e8ff';g.lineWidth=12;for(let i=0;i<4;i++){g.beginPath();g.arc(128,128,30+i*24,i*1.4,i*1.4+3.4);g.stroke();}});
 cell(10,()=>{bg('#33104a','#0d0416');g.strokeStyle='#f06bff';g.lineWidth=9;for(let i=1;i<7;i++){g.beginPath();g.ellipse(128,128,i*22,i*18,i*.4,0,7);g.stroke();}g.fillStyle='#fff';g.beginPath();g.arc(128,128,15,0,7);g.fill();});
 cell(11,()=>{['#e8e8e8','#e4dc32','#38d6d6','#3cc83c','#d23ccd','#d23030','#3038d0'].forEach((k,i)=>{g.fillStyle=k;g.fillRect(i*37,0,37,256);});g.fillStyle='#0009';g.fillRect(0,180,256,76);});
 const stencil=(n,fn)=>cell(n,()=>{g.fillStyle='#fff';g.strokeStyle='#fff';g.textAlign='center';fn();});
 stencil(12,()=>{g.font='800 190px Bahnschrift,Impact,sans-serif';g.fillText('07',128,196);});
 stencil(13,()=>{for(let i=-3;i<6;i++){g.beginPath();g.moveTo(i*64,256);g.lineTo(i*64+32,256);g.lineTo(i*64+160,0);g.lineTo(i*64+128,0);g.fill();}});
 stencil(14,()=>{g.font='800 130px Bahnschrift,Impact,sans-serif';g.fillText('MF',128,150);g.fillRect(28,172,200,14);g.font='700 34px Bahnschrift,sans-serif';g.fillText('FRONTLINE',128,222);});
 stencil(15,()=>{g.beginPath();g.moveTo(128,20);g.lineTo(236,220);g.lineTo(20,220);g.closePath();g.lineWidth=22;g.stroke();g.fillRect(116,90,24,70);g.fillRect(116,174,24,22);});
 atlas=new T.CanvasTexture(c);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=4;return atlas;
}
// Tiling dirt: red is blotches, green scratches, blue grain.
export function dirt(){
 if(grunge)return grunge;const n=256,d=new Uint8Array(n*n*4),r=rand(7);
 const lat=k=>{const g=Array.from({length:k*k},()=>r());return(x,y)=>{x*=k/n;y*=k/n;const i=x|0,j=y|0,u=smooth(x-i),v=smooth(y-j),q=(a,b)=>g[(b%k)*k+a%k];return lerp(lerp(q(i,j),q(i+1,j),u),lerp(q(i,j+1),q(i+1,j+1),u),v);};};
 const o=[4,9,18,37,74].map(lat),f=[12,28,60].map(lat),sc=new Float32Array(n*n);
 for(let i=0;i<150;i++){let x=r()*n,y=r()*n,a=r()*7,l=8+r()*60,s=.3+r()*.7;for(;l>0;l--){x+=Math.cos(a);y+=Math.sin(a);sc[((y|0)&255)*n+((x|0)&255)]+=s;}}
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x;let v=0,a=.5;for(const q of o){v+=q(x,y)*a;a*=.55;}let w=0;a=.55;for(const q of f){w+=q(x,y)*a;a*=.6;}
  d[i*4]=clamp((v/1.05-.5)*1.7+.5)*255;d[i*4+1]=clamp(sc[i])*255;d[i*4+2]=clamp(w/1.08*.7+r()*.3)*255;d[i*4+3]=255;}
 grunge=new T.DataTexture(d,n,n);grunge.wrapS=grunge.wrapT=T.RepeatWrapping;grunge.magFilter=T.LinearFilter;grunge.minFilter=T.LinearMipmapLinearFilter;grunge.generateMipmaps=true;grunge.anisotropy=4;grunge.needsUpdate=true;return grunge;
}

export function skinMaterial(scale=.3,rim='#000'){
 const m=new T.MeshStandardMaterial({vertexColors:true,envMapIntensity:1});
 m.u={uFlash:{value:0},uGlow:{value:1},uScale:{value:scale},uRim:{value:new T.Color(rim)},uFrost:{value:0},uShift:{value:0},uG:{value:dirt()},uA:{value:screens()}};
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,m.u);
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 aMat;attribute vec3 aX;varying vec4 vMat;varying vec3 vX;varying vec3 vBP;varying vec3 vBN;')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvMat=aMat;vX=aX;vBP=position;vBN=normal;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vMat;varying vec3 vX;varying vec3 vBP;varying vec3 vBN;uniform float uFlash,uGlow,uScale,uFrost,uShift;uniform vec3 uRim;uniform sampler2D uG,uA;float gWear;vec3 gDirt;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    {vec3 w=abs(vBN);w*=w;w/=w.x+w.y+w.z+1e-5;vec3 q=vBP*uScale;
    gDirt=texture2D(uG,q.zy).rgb*w.x+texture2D(uG,q.xz).rgb*w.y+texture2D(uG,q.xy).rgb*w.z;
    float hard=step(-.1,vMat.w);gWear=hard*smoothstep(.62,.86,vMat.w*.5+gDirt.g*.42+gDirt.r*.42)*(1.-vMat.y*.4);
    diffuseColor.rgb*=mix(.94+.12*gDirt.b,mix(.62,1.12,gDirt.r)*(1.-.12*gDirt.b),hard);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.42,.4,.37),gWear*.85);
    diffuseColor.rgb*=mix(.22,1.,vX.x);diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.75,.9,1.),uFrost*(.35+.4*gDirt.r));
    if(vMat.z>2.5){if(texture2D(uA,vX.yz).r<.5)discard;}}`)
   .replace('#include <roughnessmap_fragment>','float roughnessFactor=clamp(vMat.x+(gDirt.r-.5)*.3*step(-.1,vMat.w),.05,1.);roughnessFactor=mix(roughnessFactor,.34,gWear);')
   .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(vMat.y,.85,gWear);')
   .replace('#include <emissivemap_fragment>',`if(vMat.z>=2.5){}else if(vMat.z<-.5){vec2 uv=vX.yz;vec2 c=floor(uv*4.)/4.;uv=c+fract((uv-c)*4.+vec2(uShift*step(.97,fract(vBP.y*7.+uShift*3.)),0.))*.25;
     totalEmissiveRadiance+=texture2D(uA,uv).rgb*uGlow*1.5*(.86+.14*sin(vX.z*900.));diffuseColor.rgb*=.1;}else totalEmissiveRadiance+=vColor.rgb*vMat.z*uGlow;
    {float f=pow(1.-saturate(dot(normalize(vViewPosition),normal)),3.);totalEmissiveRadiance+=uRim*f*vX.x;}totalEmissiveRadiance+=vec3(1.,.82,.6)*uFlash;`);
 };
 m.customProgramCacheKey=()=>'mf-skin';return m;
}

const tmp=V(),tn=V(),ZERO=V();
export class Model{
 constructor(unit=1){this.unit=unit;this.bones=[];this.ix={};this.P=[];this.N=[];this.C=[];this.M=[];this.U=[];this.SI=[];this.SW=[];this.stack=[new T.Matrix4()];this.nm=new T.Matrix3();this.flip=false;this.cur=0;this.mt=MAT.steel;this.wf=null;this._n();}
 _n(){this.nm.getNormalMatrix(this.top);this.flip=this.top.determinant()<0;}
 get top(){return this.stack[this.stack.length-1];}
 bone(name,parent,x,y,z){const p=parent==null?null:this.bones[this.ix[parent]];this.ix[name]=this.bones.length;this.bones.push({name,parent:p?this.ix[parent]:-1,l:V(x,y,z),w:p?V(x,y,z).add(p.w):V(x,y,z)});return this.on(name);}
 on(name){this.cur=this.ix[name];if(this.cur===undefined)throw Error('No bone '+name);return this;}
 m(mt){this.mt=typeof mt==='string'?MAT[mt]:mt;return this;}
 in(p,r,s,fn){const q=new T.Quaternion().setFromEuler(new T.Euler(...(r||[0,0,0]))),k=typeof s==='number'?V(s,s,s):s?V(...s):V(1,1,1);this.stack.push(this.top.clone().multiply(new T.Matrix4().compose(V(...(p||[0,0,0])),q,k)));this._n();fn(this);this.stack.pop();this._n();return this;}
 both(fn){fn(1);this.in(null,null,[-1,1,1],()=>fn(-1));return this;}
 vert(p,n,e,u,v){const b=this.bones[this.cur].w,q=tmp.copy(p).applyMatrix4(this.top),w=this.wf&&this.wf(p);this.P.push(q.x+b.x,q.y+b.y,q.z+b.z);tn.copy(n).applyMatrix3(this.nm).normalize();this.N.push(tn.x,tn.y,tn.z);
  const m=this.mt;this.C.push(m.c.r,m.c.g,m.c.b);this.M.push(m.r,m.m,m.g,m.w<0?m.w:Math.max(m.w,e||0));this.U.push(1,u||0,v||0);
  if(w){this.SI.push(this.ix[w[0]],this.ix[w[1]],0,0);this.SW.push(1-w[2],w[2],0,0);}else{this.SI.push(this.cur,0,0,0);this.SW.push(1,0,0,0);}}
 tri(a,b,c,na,nb,nc,e,ua,ub,uc){if(this.flip){[b,c]=[c,b];[nb,nc]=[nc,nb];[ub,uc]=[uc,ub];}this.vert(a,na,e,ua&&ua[0],ua&&ua[1]);this.vert(b,nb,e,ub&&ub[0],ub&&ub[1]);this.vert(c,nc,e,uc&&uc[0],uc&&uc[1]);}
 // Flat quad a b c d (counter-clockwise from outside), split into a grid so occlusion has somewhere to live.
 quad(a,b,c,d,e=0,nu=1,nv=1,uv){const n=V().subVectors(b,a).cross(V().subVectors(d,a));if(n.lengthSq()<1e-14)n.subVectors(c,b).cross(V().subVectors(d,b));n.normalize();
  const at=(u,v)=>V().copy(a).multiplyScalar((1-u)*(1-v)).addScaledVector(b,u*(1-v)).addScaledVector(c,u*v).addScaledVector(d,(1-u)*v),t=(u,v)=>uv&&[lerp(uv[0],uv[2],u),lerp(uv[1],uv[3],v)];
  for(let i=0;i<nu;i++)for(let j=0;j<nv;j++){const u=i/nu,v=j/nv,U=(i+1)/nu,W=(j+1)/nv,A=at(u,v),B=at(U,v),C=at(U,W),D=at(u,W);this.tri(A,B,C,n,n,n,e,t(u,v),t(U,v),t(U,W));this.tri(A,C,D,n,n,n,e,t(u,v),t(U,W),t(u,W));}}
 // Chamfered box. o: p, r place it; tx,tz scale the top; bx,bz scale the bottom; sx,sz slide the top.
 box(w,h,d,o={}){const b=Math.min(o.b??Math.min(w,h,d)*.12,w*.49,h*.49,d*.49),X=w/2,Y=h/2,Z=d/2,{tx=1,tz=1,bx=1,bz=1,sx=0,sz=0}=o;
  const f=(x,y,z)=>{const t=(y+Y)/h;return V(x*lerp(bx,tx,t)+sx*t,y,z*lerp(bz,tz,t)+sz*t);};
  const g=(i,j,k,a)=>a===0?f(i*X,j*(Y-b),k*(Z-b)):a===1?f(i*(X-b),j*Y,k*(Z-b)):f(i*(X-b),j*(Y-b),k*Z),s=l=>clamp(Math.ceil(l/this.unit),1,4);
  const go=()=>{for(const i of[-1,1]){const q=(a,b,c,d,...r)=>i>0?this.quad(a,b,c,d,...r):this.quad(d,c,b,a,...r);
   q(g(i,-1,1,0),g(i,-1,-1,0),g(i,1,-1,0),g(i,1,1,0),0,i>0?s(d):s(d),s(h));q(g(-1,i,1,1),g(1,i,1,1),g(1,i,-1,1),g(-1,i,-1,1),0,s(w),s(d));q(g(-1,-1,i,2),g(1,-1,i,2),g(1,1,i,2),g(-1,1,i,2),0,s(w),s(h));}
   if(b>0)for(const i of[-1,1])for(const j of[-1,1]){const q=(a,b,c,d)=>i*j>0?this.quad(a,b,c,d,1):this.quad(d,c,b,a,1);
    q(g(i,j,1,0),g(i,j,-1,0),g(i,j,-1,1),g(i,j,1,1));q(g(i,-1,j,2),g(i,-1,j,0),g(i,1,j,0),g(i,1,j,2));q(g(1,i,j,1),g(-1,i,j,1),g(-1,i,j,2),g(1,i,j,2));
    for(const k of[-1,1]){const A=g(i,j,k,0),B=g(i,j,k,1),C=g(i,j,k,2),n=V(i,j,k).normalize();i*j*k>0?this.tri(A,B,C,n,n,n,1):this.tri(A,C,B,n,n,n,1);}}};
  return this.in(o.p,o.r,o.s,go);}
 // Turned part around Y from a [radius, height] outline running bottom to top. Short segments count as worn edges.
 lathe(pf,o={}){const n=o.n||16,e=o.e??.06*this.unit,arc=o.arc||PI*2,a0=o.a||0;
  return this.in(o.p,o.r,o.s,()=>{for(let j=0;j<pf.length-1;j++){const[r0,y0]=pf[j],[r1,y1]=pf[j+1],l=Math.hypot(r1-r0,y1-y0);if(l<1e-6)continue;const ny=(r0-r1)/l,nr=(y1-y0)/l,w=l<e?1:0;
   for(let i=0;i<n;i++){const a=a0+arc*i/n,b=a0+arc*(i+1)/n,ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),A=V(ca*r0,y0,sa*r0),B=V(cb*r0,y0,sb*r0),C=V(cb*r1,y1,sb*r1),D=V(ca*r1,y1,sa*r1),na=V(ca*nr,ny,sa*nr),nb=V(cb*nr,ny,sb*nr);
    if(r0>1e-6)this.tri(A,C,B,na,nb,nb,w);if(r1>1e-6)this.tri(A,D,C,na,na,nb,w);}}});}
 cyl(r0,r1,h,o={}){const b=Math.min(o.b??Math.min(r0,h)*.14,h*.45),H=h/2,q=[[0,-H],[Math.max(0,r0-b),-H],[r0,-H+b],[r1,H-b],[Math.max(0,r1-b),H],[0,H]];return this.lathe(q,{...o,e:Math.max(b*1.6,.001)});}
 // Cylinder lying along x or z.
 rod(ax,r,l,o={}){return this.cyl(r,o.r1??r,l,{...o,r:ax==='x'?[0,0,-PI/2]:[PI/2,0,0]});}
 ring(r,t,h,o={}){const H=h/2,b=Math.min(t,h)*.2;return this.lathe([[r-t,-H],[r-b,-H],[r,-H+b],[r,H-b],[r-b,H],[r-t,H],[r-t,-H]],{...o,e:b*1.6});}
 ball(x,y,z,o={}){const n=o.n||14,k=o.k||9,pf=[];for(let i=0;i<=k;i++)pf.push([Math.sin(i/k*PI),-Math.cos(i/k*PI)]);return this.in(o.p,o.r,[x,y,z],()=>{const norm=(r,h)=>V(r,h);for(let j=0;j<k;j++)for(let i=0;i<n;i++){const a=i/n*2*PI,b=(i+1)/n*2*PI,pt=(q,t)=>V(Math.cos(t)*pf[q][0],pf[q][1],Math.sin(t)*pf[q][0]),A=pt(j,a),B=pt(j,b),C=pt(j+1,b),D=pt(j+1,a);if(j)this.tri(A,C,B,A,C,B,0);if(j<k-1)this.tri(A,D,C,A,D,C,0);}});}
 // Plate cut from an outline in the XY plane (counter-clockwise), th thick along Z, with a chamfered front.
 plate(pts,th,o={}){const n=pts.length,b=o.b??Math.min(th*.4,.05*this.unit),q=pts.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.area(q)<0)q.reverse();
  const inn=q.map((p,i)=>{const a=q[(i+n-1)%n],c=q[(i+1)%n],d1=p.clone().sub(a).normalize(),d2=c.clone().sub(p).normalize(),n1=new T.Vector2(-d1.y,d1.x),n2=new T.Vector2(-d2.y,d2.x),m=n1.add(n2).normalize(),k=b/Math.max(.35,m.dot(n2));return p.clone().addScaledVector(m,k);});
  const Z=th/2,bend=o.bend||0,v=(p,z)=>V(p.x,p.y,z-bend*p.x*p.x);
  return this.in(o.p,o.r,o.s,()=>{const F=V(0,0,1),B=V(0,0,-1);for(const[i,j,k]of T.ShapeUtils.triangulateShape(q,[])){const c=T.ShapeUtils.area([q[i],q[j],q[k]])>0?[i,j,k]:[i,k,j];this.tri(v(inn[c[0]],Z),v(inn[c[1]],Z),v(inn[c[2]],Z),F,F,F,0);this.tri(v(q[c[0]],-Z),v(q[c[2]],-Z),v(q[c[1]],-Z),B,B,B,0);}
   for(let i=0;i<n;i++){const j=(i+1)%n;this.quad(v(q[i],-Z),v(q[j],-Z),v(q[j],Z-b),v(q[i],Z-b));this.quad(v(q[i],Z-b),v(q[j],Z-b),v(inn[j],Z),v(inn[i],Z),1);}});}
 // Plate mirrored across x=0 from its right half.
 sym(half,th,o){return this.plate([...half,...half.filter(p=>Math.abs(p[0])>1e-6).map(p=>[-p[0],p[1]]).reverse()],th,o);}
 // Panel laid over a curved surface: f(x,y) gives its depth. Used for lapels, shirts, ties and aprons.
 drape(pts,f,off,o={}){let q=pts.map(p=>new T.Vector2(p[0],p[1]));if(T.ShapeUtils.area(q)<0)q.reverse();const at=(p,d)=>V(p.x,p.y,f(p.x,p.y)+d),e=.004,nr=p=>V(f(p.x-e,p.y)-f(p.x+e,p.y),f(p.x,p.y-e)-f(p.x,p.y+e),2*e).normalize();this.wf=o.wf||null;
  this.in(o.p,o.r,o.s,()=>{const go=(a,b,c,d)=>{if(d){const x=a.clone().lerp(b,.5),y=b.clone().lerp(c,.5),z=c.clone().lerp(a,.5);go(a,x,z,d-1);go(x,b,y,d-1);go(z,y,c,d-1);go(x,y,z,d-1);}else this.tri(at(a,off),at(b,off),at(c,off),nr(a),nr(b),nr(c),0);};for(const[i,j,l]of T.ShapeUtils.triangulateShape(q,[])){const c=T.ShapeUtils.area([q[i],q[j],q[l]])>0?[i,j,l]:[i,l,j];go(q[c[0]],q[c[1]],q[c[2]],o.d??2);}
   for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];for(let j=0;j<8;j++){const x=a.clone().lerp(b,j/8),y=a.clone().lerp(b,(j+1)/8);this.quad(at(x,-.006),at(y,-.006),at(y,off),at(x,off));}}});this.wf=null;return this;}
 // Hose or cable. rib adds corrugation.
 tube(pts,r,o={}){const c=new T.CatmullRomCurve3(pts.map(p=>V(...p))),k=o.k||Math.max(6,pts.length*5),n=o.n||7,fr=c.computeFrenetFrames(k,false),R=[];
  for(let i=0;i<=k;i++){const p=c.getPointAt(i/k),q=o.rib&&i%2?r*.76:r,row=[];for(let j=0;j<n;j++){const a=j/n*2*PI,d=V().addScaledVector(fr.normals[i],Math.cos(a)).addScaledVector(fr.binormals[i],Math.sin(a));row.push([p.clone().addScaledVector(d,q),d]);}R.push(row);}
  for(let i=0;i<k;i++)for(let j=0;j<n;j++){const l=(j+1)%n,A=R[i][j],B=R[i][l],C=R[i+1][l],D=R[i+1][j];this.tri(A[0],B[0],C[0],A[1],B[1],C[1],0);this.tri(A[0],C[0],D[0],A[1],C[1],D[1],0);}return this;}
 // Lofted cloth or shell from rings {y,x,z (radii),ox,oz (offset),k (squareness 2=round)}, listed top to bottom. wf(p) gives [boneA, boneB, blend].
 loft(rs,o={}){const n=o.n||18,fold=o.fold||0,G=rs.map((q,ri)=>Array.from({length:n},(_,i)=>{const a=i/n*2*PI,c=Math.cos(a),s=Math.sin(a),k=2/(q.k||2),f=1+fold*Math.sin(a*3+ri*2.1)*Math.sin(ri*1.7+a);return V((q.ox||0)+Math.sign(c)*Math.abs(c)**k*q.x*f,q.y,(q.oz||0)+Math.sign(s)*Math.abs(s)**k*q.z*f);}));
  const Nn=G.map((row,j)=>row.map((p,i)=>{const du=V().subVectors(row[(i+1)%n],row[(i+n-1)%n]),dv=V().subVectors(G[Math.min(j+1,G.length-1)][i],G[Math.max(j-1,0)][i]);return du.cross(dv).normalize();}));
  this.wf=o.wf||null;const go=()=>{for(let j=0;j<G.length-1;j++)for(let i=0;i<n;i++){const l=(i+1)%n;this.tri(G[j][i],G[j][l],G[j+1][l],Nn[j][i],Nn[j][l],Nn[j+1][l],0);this.tri(G[j][i],G[j+1][l],G[j+1][i],Nn[j][i],Nn[j+1][l],Nn[j+1][i],0);}
   for(const[j,s]of[[0,1],[G.length-1,-1]]){const c=V(rs[j].ox||0,rs[j].y,rs[j].oz||0),nn=V(0,s,0);for(let i=0;i<n;i++){const l=(i+1)%n;s>0?this.tri(c,G[j][l],G[j][i],nn,nn,nn,0):this.tri(c,G[j][i],G[j][l],nn,nn,nn,0);}}};
  this.in(o.p,o.r,o.s,go);this.wf=null;return this;}
 // Lit picture facing +z. Glow -1 marks a screen, 3 a stencil.
 pic(id,w,h,o={}){const n=CELL[id],u=n%4/4+.004,v=1-((n>>2)+1)/4+.004,s=.242,old=this.mt;this.mt=o.paint?{...S(o.paint,.6,.1),g:3}:{...MAT.glass,g:-1};this.in(o.p,o.r,o.s,()=>this.quad(V(-w/2,-h/2),V(w/2,-h/2),V(w/2,h/2),V(-w/2,h/2),0,1,1,this.flip?[u+s,v,u,v+s]:[u,v,u+s,v+s]));this.mt=old;return this;}
 // ---- parts bin ----
 bolts(list,r,o={}){const m=this.mt;this.m('steel');for(const p of list)this.cyl(r,r*.9,r*.9,{n:6,b:r*.2,p,r:o.r||[PI/2,0,0]});this.mt=m;return this;}
 piston(a,b,r){const A=V(...a),B=V(...b),d=B.clone().sub(A),l=d.length(),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),d.normalize()),e=new T.Euler().setFromQuaternion(q),m=this.mt;return this.in(a,[e.x,e.y,e.z],null,()=>{this.m('dark').cyl(r,r,l*.55,{n:10,p:[0,l*.275,0]});this.m('chrome').cyl(r*.55,r*.55,l*.5,{n:8,p:[0,l*.72,0]});this.m('steel').ball(r*1.25,r*1.25,r*1.25,{n:8,k:5}).ball(r,r,r,{n:8,k:5,p:[0,l,0]});this.cyl(r*1.2,r*1.2,r*.5,{n:10,p:[0,l*.53,0]});this.mt=m;});}
 vent(w,h,n,o={}){const m=this.mt;return this.in(o.p,o.r,o.s,()=>{this.m('black').box(w,h,.06*this.unit,{b:0});this.mt=m;for(let i=0;i<n;i++)this.box(w*.94,h/n*.42,.1*this.unit,{p:[0,h*((i+.5)/n-.5),.05*this.unit],r:[.6,0,0],b:.012*this.unit});});}
 thruster(r,l,o={}){const m=this.mt;return this.in(o.p,o.r,o.s,()=>{this.m('dark').lathe([[r*.55,0],[r*.7,-l*.2],[r*.62,-l*.35],[r,-l],[r*.9,-l],[r*.5,-l*.4],[0,-l*.4]],{n:14});this.m('steel').ring(r*.76,r*.16,l*.14,{p:[0,-l*.2,0]});this.m(glow(o.c||'#ff9a3c',o.g??1.6)).cyl(r*.46,r*.46,l*.05,{p:[0,-l*.42,0],n:12});this.mt=m;});}
 // ---- finish ----
 finish(o={}){const n=this.P.length/3,g=new T.BufferGeometry(),P=new Float32Array(this.P);this.occlude();
  g.setAttribute('position',new T.BufferAttribute(P,3));g.setAttribute('normal',new T.BufferAttribute(new Float32Array(this.N),3));g.setAttribute('color',new T.BufferAttribute(new Float32Array(this.C),3));g.setAttribute('aMat',new T.BufferAttribute(new Float32Array(this.M),4));g.setAttribute('aX',new T.BufferAttribute(new Float32Array(this.U),3));
  g.setAttribute('skinIndex',new T.BufferAttribute(new Uint8Array(this.SI),4));g.setAttribute('skinWeight',new T.BufferAttribute(new Float32Array(this.SW),4));g.computeBoundingBox();g.computeBoundingSphere();
  this.P=this.N=this.C=this.M=this.U=this.SI=this.SW=null;return{geo:g,bones:this.bones,tris:n/3,...o};}
 // Coarse voxel occlusion: darkens joints, recesses and the insides of armour.
 occlude(){const P=this.P,N=this.N,n=P.length/3,lo=V(1e9,1e9,1e9),hi=V(-1e9,-1e9,-1e9);for(let i=0;i<n;i++){tmp.set(P[i*3],P[i*3+1],P[i*3+2]);lo.min(tmp);hi.max(tmp);}
  const sz=hi.clone().sub(lo),c=Math.max(sz.x,sz.y,sz.z)/64,X=Math.ceil(sz.x/c)+3,Y=Math.ceil(sz.y/c)+3,Z=Math.ceil(sz.z/c)+3,g=new Uint8Array(X*Y*Z),at=(x,y,z)=>{const i=(x-lo.x)/c+1|0,j=(y-lo.y)/c+1|0,k=(z-lo.z)/c+1|0;return i<0||j<0||k<0||i>=X||j>=Y||k>=Z?-1:(k*Y+j)*X+i;};
  for(let t=0;t<n;t+=3){const a=t*3,e=Math.max(Math.abs(P[a]-P[a+3])+Math.abs(P[a+1]-P[a+4])+Math.abs(P[a+2]-P[a+5]),Math.abs(P[a]-P[a+6])+Math.abs(P[a+1]-P[a+7])+Math.abs(P[a+2]-P[a+8])),k=clamp(Math.ceil(e/c),1,40);
   for(let i=0;i<=k;i++)for(let j=0;j<=k-i;j++){const u=i/k,v=j/k,w=1-u-v,q=at(P[a]*w+P[a+3]*u+P[a+6]*v,P[a+1]*w+P[a+4]*u+P[a+7]*v,P[a+2]*w+P[a+5]*u+P[a+8]*v);if(q>=0)g[q]=1;}}
  const D=[];for(let i=0;i<26;i++){const y=1-(i+.5)/13,r=Math.sqrt(1-y*y),a=i*2.39996;D.push([Math.cos(a)*r,y,Math.sin(a)*r]);}
  const seen=new Map();for(let i=0;i<n;i++){const x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=N[i*3],b=N[i*3+1],d=N[i*3+2],key=(x/c*4|0)+','+(y/c*4|0)+','+(z/c*4|0)+','+(a*2|0)+(b*2|0)+(d*2|0);let v=seen.get(key);
   if(v===undefined){let s=0,w=0;for(const[u,q,r]of D){const f=u*a+q*b+r*d;if(f<.15)continue;w+=f;for(let k=0;k<6;k++){const l=c*(1.1+k*1.15),h=at(x+a*c*1.3+u*l,y+b*c*1.3+q*l,z+d*c*1.3+r*l);if(h>=0&&g[h]){s+=f*(1-k/7);break;}}}v=clamp(1-s/w*1.05,.08,1);seen.set(key,v);}
   this.U[i*3]=v;}}
}
// A posable copy of a finished model.
export function instance(M,{scale=.3,rim}={}){
 const bones=M.bones.map(b=>{const o=new T.Bone();o.name=b.name;o.position.copy(b.l);return o;}),by={};M.bones.forEach((b,i)=>{by[b.name]=bones[i];if(b.parent>=0)bones[b.parent].add(bones[i]);});
 const inv=M.bones.map(b=>new T.Matrix4().makeTranslation(-b.w.x,-b.w.y,-b.w.z)),mesh=new T.SkinnedMesh(M.geo,skinMaterial(scale,rim)),root=new T.Group();
 mesh.add(bones[0]);mesh.bind(new T.Skeleton(bones,inv),new T.Matrix4());mesh.castShadow=mesh.receiveShadow=true;
 const s=M.geo.boundingSphere;mesh.boundingSphere=new T.Sphere(s.center.clone(),s.radius*1.7);root.add(mesh);return{root,mesh,bones:by,u:mesh.material.u,M};
}
export{T,V,PI};
