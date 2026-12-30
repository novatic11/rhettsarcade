// The drawing board: a mech as a white-on-blue line drawing, with the chosen limb filled in at full colour.
import{T,V,PI,clamp,damp,instance}from'./kit.js';
import{Animator}from'./anim.js';
import{buildFrame}from'./parts.js';
import{FRAMES as INFO}from'./data.js';
const VS='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
const ANCHOR={head:['head',0,.35,.1],torso:['chest',.35,.8,.45],armR:['foreR',0,-.35,0],armL:['foreL',0,-.35,0],legs:['legs',0,0,0],back:['chest',0,1.1,-.7]};
export class Blueprint{
 constructor(ren,env){this.r=ren;this.s=new T.Scene();this.s.environment=env;this.s.environmentIntensity=1.5;const l=new T.DirectionalLight('#fff1dc',3.4);l.position.set(-6,12,11);const k=new T.DirectionalLight('#9cc8ff',2);k.position.set(9,5,-8);this.s.add(l,k,new T.HemisphereLight('#c8d8ee','#6a6258',1.1));
  this.cam=new T.PerspectiveCamera(16,1,1,300);this.yaw=.5;this.want=.5;this.show=0;this.goal=0;this.t=0;this.sel=0;this.hov=-1;this.cl=new T.Color();
  this.ov=new T.ShaderMaterial({vertexShader:'#include <common>\n#include <skinning_pars_vertex>\nattribute float aSlot;varying vec3 vN;varying float vS;void main(){vS=aSlot;#include <beginnormal_vertex>\n#include <skinbase_vertex>\n#include <skinnormal_vertex>\nvN=normalize(normalMatrix*objectNormal);\n#include <begin_vertex>\n#include <skinning_vertex>\n#include <project_vertex>\n}'.replace('vS=aSlot;#','vS=aSlot;\n#'),fragmentShader:'varying vec3 vN;varying float vS;void main(){gl_FragColor=vec4(normalize(vN)*.5+.5,(vS+1.)/16.);}'});
  const q=new T.Mesh(new T.PlaneGeometry(2,2),this.out=new T.ShaderMaterial({depthTest:false,depthWrite:false,vertexShader:VS,uniforms:{c:{value:null},n:{value:null},p:{value:new T.Vector2()},res:{value:new T.Vector2()},sel:{value:0},hov:{value:-1},show:{value:0},t:{value:0}},fragmentShader:`varying vec2 u;uniform sampler2D c,n;uniform vec2 p,res;uniform float sel,hov,show,t;
   float S(vec4 q){float s=floor(q.a*16.+.5)-1.;return s>6.5?2.:s;}
   vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
   float gr(vec2 q,float k){vec2 g=abs(fract(q/k-.5)-.5)*k;return 1.-smoothstep(.45,1.1,min(g.x,g.y));}
   void main(){vec2 q=(u-.5)*res;vec3 bg=mix(vec3(.055,.2,.44),vec3(.025,.105,.27),smoothstep(.1,.95,length((u-.5)*vec2(1.2,1.4))));bg+=vec3(.10,.17,.24)*(gr(q,22.)*.28+gr(q,110.)*.5);
    vec4 m=texture2D(n,u);float s=S(m);vec3 o=bg;float e=0.,w=0.;for(int i=0;i<4;i++){vec2 d=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.);vec4 k=texture2D(n,u+d*p);float ks=S(k);e=max(e,ks>-.5&&s>-.5?length(k.xyz-m.xyz):0.);w=max(w,abs(ks-s)>.5?1.:0.);}
    float line=max(smoothstep(.12,.42,e)*.75,w);bool me=abs(s-sel)<.5,hv=abs(s-hov)<.5;
    if(s>-.5){vec3 z=m.xyz*2.-1.;o=bg*mix(.62,1.25,clamp(z.y*.35+z.z*.5+.2,0.,1.));float ht=step(.72,fract((q.x+q.y)/7.));o+=vec3(.03,.06,.1)*ht*step(z.y*.4+z.x*-.5+z.z*.3,.05);if(hv)o+=vec3(.08,.17,.26);
     vec3 k=pow(aces(texture2D(c,u).rgb*1.25),vec3(1./2.2));float full=step(u.y,show*1.12-.06);if(me||full>.5){o=k;line*=full>.5&&!me?0.:.0;}}
    o=mix(o,vec3(.82,.92,1.),line*(me?0.:.85));if(w>.5&&me&&u.y>show*1.12-.06)o=vec3(1.,.72,.2);
    if(show>.001&&show<.999)o+=vec3(.5,.8,1.)*smoothstep(.012,0.,abs(u.y-(show*1.12-.06)));
    gl_FragColor=vec4(o,1.);}`}));q.frustumCulled=false;this.q=q;this.qc=new T.OrthographicCamera(-1,1,1,-1,0,1);}
 set(id,w,p,b){const key=JSON.stringify([id,w,p,b.on,b.col]);if(key===this.key)return;const fresh=id!==this.id;this.key=key;this.id=id;const old=this.i,M=buildFrame(id,w,p,b);this.i=instance(M,{scale:id==='wisp'?1.4:.33});const k=this.k=id==='wisp'?3.6:1;this.i.root.scale.setScalar(k);this.an=new Animator(this.i,M.R,M.anim);this.an.ph=.2;this.an.t=0;if(old){this.s.remove(old.root);old.mesh.geometry.dispose();old.mesh.material.dispose();}this.s.add(this.i.root);
  const B=M.geo.boundingBox,h=B.max.y*k,w2=Math.max(B.max.x,-B.min.x,B.max.z*.8,-B.min.z*.8)*k;if(fresh||!this.h){this.h=h;this.w=w2;}this.hh=h;this.ww=w2;}
 size(W,H){if(this.W===W&&this.H===H)return;this.W=W;this.H=H;this.a?.dispose();this.b?.dispose();const z=Math.min(2,Math.max(1,2200/W));this.a=new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,samples:4});this.b=new T.WebGLRenderTarget(Math.round(W*z),Math.round(H*z));this.out.uniforms.p.value.set(1/W*.62,1/H*.62);this.out.uniforms.res.value.set(W,H);}
 render(dt,sx=0){const r=this.r,sz=r.getSize(new T.Vector2()),o=this.out.uniforms;if(!this.i)return;this.size(sz.x,sz.y);this.t+=dt;this.yaw=damp(this.yaw,this.want,7,dt);this.h=damp(this.h,this.hh,6,dt);this.w=damp(this.w,this.ww,6,dt);this.show=this.goal>this.show?Math.min(this.goal,this.show+dt*1.6):Math.max(this.goal,this.show-dt*1.6);
  this.i.root.rotation.y=this.yaw;this.an.update(dt,{});const c=this.cam,as=sz.x/sz.y,tn=Math.tan(8*PI/180),d=Math.max((this.h*.5+1.2)/tn*1.16,(this.w+.6)/(tn*as*.3));c.aspect=as;c.position.set(0,this.h*.5+d*.12,d);c.near=d*.3;c.far=d*2.5;c.setViewOffset(1,1,-sx,0,1,1);c.lookAt(0,this.h*.5-this.h*.03,0);c.updateProjectionMatrix();c.updateMatrixWorld();
  const oc=r.getClearAlpha();r.getClearColor(this.cl);r.setClearColor(0,0);r.setRenderTarget(this.a);r.render(this.s,c);this.s.overrideMaterial=this.ov;r.setRenderTarget(this.b);r.render(this.s,c);this.s.overrideMaterial=null;r.setRenderTarget(null);r.setClearColor(this.cl,oc);
  o.c.value=this.a.texture;o.n.value=this.b.texture;o.sel.value=this.sel;o.hov.value=this.hov;o.show.value=this.show;r.render(this.q,this.qc);}
 // Screen position (0-1) of a limb, for its label line.
 at(s){let[b,x,y,z]=ANCHOR[s],B=this.i.bones[b];if(s==='legs'){B=this.i.bones.shinR||this.i.bones.hips;y=this.i.bones.shinR?-.5:0;}if(!B)return[.5,.5];const k=this.id==='wisp'?.27:1,v=V(x*k,y*k,z*k).applyMatrix4(B.matrixWorld).project(this.cam);return[v.x*.5+.5,.5-v.y*.5];}
 pick(x,y){if(!this.b)return-1;const p=new Uint8Array(4);this.r.readRenderTargetPixels(this.b,Math.round(x*this.b.width),Math.round((1-y)*this.b.height),1,1,p);const s=Math.round(p[3]/255*16)-1;return s===7?2:s;}
 // A small picture of a customised mech for the menus and the fight display.
 portrait(id,w,p,b){const Wd=240,H=280,M=buildFrame(id,w,p,b),i=instance(M,{scale:id==='wisp'?1.4:.33}),an=new Animator(i,M.R,M.anim);an.ph=.2;an.update(.02,{});i.root.rotation.y=.5;const c=new T.PerspectiveCamera(20,Wd/H,.1,400),h=M.geo.boundingBox.max.y,ww=Math.max(M.geo.boundingBox.max.x,-M.geo.boundingBox.min.x),t=Math.tan(10*PI/180),d=Math.max(h*.54/t,ww*1.05/(t*Wd/H))+ww;c.position.set(0,h*.5+d*.1,d);c.lookAt(0,h*.5,0);
  const old=this.i?.root;if(old)this.s.remove(old);this.s.add(i.root);const rt=new T.WebGLRenderTarget(Wd,H,{samples:4}),r=this.r,oc=r.getClearAlpha();r.getClearColor(this.cl);r.setClearColor(0,0);r.setRenderTarget(rt);r.render(this.s,c);const px=new Uint8Array(Wd*H*4);r.readRenderTargetPixels(rt,0,0,Wd,H,px);r.setRenderTarget(null);r.setClearColor(this.cl,oc);rt.dispose();this.s.remove(i.root);i.mesh.geometry.dispose();i.mesh.material.dispose();if(old)this.s.add(old);
  const cv=document.createElement('canvas');cv.width=Wd;cv.height=H;const g=cv.getContext('2d'),im=g.createImageData(Wd,H);for(let y=0;y<H;y++)for(let x=0;x<Wd;x++){const a=(y*Wd+x)*4,o=((H-1-y)*Wd+x)*4;for(let q=0;q<3;q++)im.data[o+q]=255*Math.pow(px[a+q]/255,1/2.2);im.data[o+3]=px[a+3];}g.putImageData(im,0,0);return cv.toDataURL('image/webp',.9);}
}
