// All GLSL for the game. Surfaces read baked light, so a lit pixel costs a handful of texture reads.
export const HEAD=`#version 300 es
precision highp float;precision highp int;precision highp sampler2DArray;precision highp sampler3D;precision highp usampler2D;precision highp sampler2DShadow;
layout(std140) uniform Frame{mat4 uVP;mat4 uSM;vec4 uCam;vec4 uFP;vec4 uFD;vec4 uFl[16];vec4 uMisc;vec4 uDrip;vec4 uWave;vec4 uExit;vec4 uExitN;};
#define TIME uCam.w
float gP=1.;
#define POWER gP
#define LAB (uWave.z>.5&&uWave.z<1.5)
#define DEEP (uWave.z>1.5)
#define WORKS (uWave.z>2.5)
float h11(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*(p+p));}
float h21(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
`;
export const LIGHT=`
uniform sampler2D uLM,uLF,uNoise,uDist;uniform sampler2DShadow uShadow;
const vec3 STEADY=vec3(1.,.97,.9);
vec3 dec(vec3 v){v=v*v*4.;return mix(vec3(dot(v,vec3(.3,.6,.1))),v,.55);}
// Mains power at a point. During the escape the lights die from the far end of the building
// and the ones still burning pulse like a runway towards the way out.
float mains(vec2 p){if(uWave.y<.5)return uFD.w;float d=texture(uDist,p/96.).r*255.;return uFD.w*smoothstep(-1.6,1.6,uWave.x-d)*(.42+.95*pow(.5+.5*sin(d*.5+TIME*7.),3.));}
// Flashlight: a hot centre, a soft spill and one filtered shadow map.
vec3 torch(vec3 p,vec3 n,vec3 v,float rough,vec3 alb,float spec){
 if(uFP.w<=0.)return vec3(0);
 vec3 l=uFP.xyz-p;float d=length(l);l/=d;float c=dot(-l,uFD.xyz);if(c<.80||d>34.)return vec3(0);
 float ring=smoothstep(.80,.90,c)*.22+smoothstep(.90,.965,c)*.45+smoothstep(.965,.995,c)*.75;ring*=1.+.10*sin(c*420.)*smoothstep(.9,.97,c);
 float ndl=max(dot(n,l),0.);if(ndl<=0.)return vec3(0);
 vec4 s=uSM*vec4(p+n*.012,1.);s.xyz=s.xyz/s.w*.5+.5;s.z-=.00035;float sh=1.;
#ifndef VIEW
 float r=uMisc.y;sh=(texture(uShadow,s.xyz+vec3(r,r*.4,0))+texture(uShadow,s.xyz+vec3(-r*.4,r,0))+texture(uShadow,s.xyz+vec3(-r,-r*.4,0))+texture(uShadow,s.xyz+vec3(r*.4,-r,0)))*.25;
#endif
 vec3 h=normalize(l+v);float a=rough*rough,q=max(dot(n,h),0.);float k=q*q*(a*a-1.)+1.;float D=a*a/(3.14*k*k);
 return vec3(1.,.95,.84)*uFP.w*ring*sh/(1.+d*d*.11)*ndl*(alb+spec*min(D,30.)*.25);
}
vec4 shade(vec3 col,float d){
 col=mix(LAB?vec3(.36,.40,.42):DEEP?(WORKS?vec3(.046,.030,.017):vec3(.070,.078,.086))*(POWER*.9+.03):vec3(.125,.103,.05)*(POWER*.9+.012),col,exp(-d*(LAB?.004:DEEP?(WORKS?.026:.028):.017)));col*=uMisc.z;
 float lum=dot(col,vec3(.3,.6,.1));vec3 x=max(col,0.);x=(x*(2.51*x+.03))/(x*(2.43*x+.59)+.14);
 return vec4(pow(clamp(x,0.,1.),vec3(.4545)),clamp((lum-1.15)*.35,0.,1.));
}`;
export const WORLD_VS=HEAD+`
layout(location=0) in vec3 aP;layout(location=1) in vec2 aL;layout(location=2) in uvec4 aM;
out vec3 vP;out vec2 vL;out vec2 vU;flat out uvec3 vM;
void main(){vP=aP;vL=aL;vM=aM.xyz;uint d=aM.x;vU=d<2u?vec2(aP.z,aP.y):d<4u?vec2(aP.x,aP.y):aP.xz;
#ifdef SHADOW
 gl_Position=uSM*vec4(aP,1.);
#else
 gl_Position=uVP*vec4(aP,1.);
#endif
}`;
export const EMPTY_FS=HEAD+`void main(){}`;
export const WORLD_FS=HEAD+LIGHT+`
in vec3 vP;in vec2 vL;in vec2 vU;flat in uvec3 vM;out vec4 o;
uniform sampler2DArray uAlb,uNrm;uniform usampler2D uZone,uMap,uPanels;uniform sampler2D uWet;
const vec3 NR[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,0,1),vec3(0,0,-1),vec3(0,1,0),vec3(0,-1,0));
const float SC[9]=float[9](1./1.4,1./1.5,1./1.2,1.,1./1.6,1./1.2,1.,1./2.4,1./2.8);
vec3 lmFloor(vec2 p,float ceil_,uint z){vec2 u=vec2(p.x*8.+ceil_*768.,p.y*8.)/vec2(textureSize(uLM,0));return dec(texture(uLM,u).rgb)*STEADY*POWER+dec(texture(uLF,u).rrr)*uFl[z].rgb;}
vec3 panel(uint id){return id==1u?(DEEP?(WORKS?vec3(5.8,3.9,2.2):vec3(4.7,5.4,5.7)):vec3(5.6,5.3,4.3))*POWER:uFl[id-1u].rgb*4.4;}
// Puddles trace the real map, so they mirror the right walls and the right lamps.
#ifdef REFLECT
vec3 mirror(vec3 ro,vec3 rd){
 rd.y=max(rd.y,.02);float te=(2.8-ro.y)/rd.y;vec2 p=ro.xz*4.,d=rd.xz*4.,s=sign(d),iv=1./max(abs(d),vec2(1e-5));ivec2 c=ivec2(p);
 vec2 t=(vec2(c)+max(s,0.)-p)*s*iv;float q=0.;bool wall=false;
 for(int i=0;i<72;i++){float nx=min(t.x,t.y);if(nx>te)break;q=nx;if(t.x<t.y){t.x+=iv.x;c.x+=int(s.x);}else{t.y+=iv.y;c.y+=int(s.y);}
  uint k=texelFetch(uMap,c,0).r;float y=ro.y+rd.y*q;if(k==1u||k==5u||(k==2u&&y>2.2)||(k==3u&&y<1.05)){wall=true;break;}}
 vec3 col;vec2 h;
 if(wall){h=ro.xz+rd.xz*(q-.12);col=lmFloor(h,0.,texelFetch(uZone,ivec2(h),0).r)*(LAB?vec3(.52,.55,.52):DEEP?vec3(.36,.35,.33):vec3(.5,.39,.155));if(LAB&&texelFetch(uMap,c,0).r==5u){float y=ro.y+rd.y*q;if(y>.95&&y<2.45)col=vec3(2.6,3.,3.4);}}
 else{h=ro.xz+rd.xz*te;ivec2 g=ivec2(h/.6);uint id=texelFetch(uPanels,clamp(g,ivec2(0),ivec2(159)),0).r;col=lmFloor(h,1.,texelFetch(uZone,clamp(ivec2(h),ivec2(0),ivec2(95)),0).r)*vec3(.62,.56,.4);
  if(id>0u&&id<255u){vec2 f=abs(fract(h/.6)-.5);col=mix(col,panel(id),smoothstep(.5,.44,f.y));}q=te;}
 return mix(LAB?vec3(.36,.40,.42):vec3(.11,.09,.045)*POWER,col,exp(-q*(LAB?.004:.03)));
}
#endif
void main(){
 gP=mains(vP.xz);vec3 V=uCam.xyz-vP;float dist=length(V);V/=dist;uint mat=vM.y;vec3 N=NR[vM.x];
 if(mat==5u){ // ceiling light panels
  vec2 u=vL*65535./60000.,e=min(u,1.-u)*vec2(1.2,.6);float edge=min(e.x,e.y);uint id=vM.z;
  float tube=exp(-pow((abs(u.y-.5)-.22)*9.,2.)),ends=smoothstep(0.,.10,min(u.x,1.-u.x));
  vec2 pr=abs(fract(vP.xz*62.)-.5);float lens=mix(1.,.82+.36*(pr.x+pr.y),exp(-dist*.35));
  vec3 lit=id==255u?vec3(0):panel(id);vec3 amb=lmFloor(vP.xz,1.,texelFetch(uZone,ivec2(vP.xz),0).r);
  vec3 c=lit*(.62+.75*tube*ends)*lens*smoothstep(.02,.05,edge)+amb*(id==255u?vec3(.42,.40,.33)*(1.-.35*tube)*lens:vec3(.5));
  if(edge<.022)c=amb*vec3(.75,.71,.58)*(edge<.004?.35:1.)+lit*.05;
  c+=torch(vP,N,V,.35,vec3(.55),.05);o=shade(c,dist);return;}
 uint lm=mat;if(LAB)lm=mat==0u?4u:mat==1u?5u:mat==3u?6u:2u;else if(DEEP)lm=mat==1u?8u:7u;float ly=float(lm);vec2 uv=vU*SC[lm];float thin=0.;
 if(uExit.w>0.&&uExitN.y>.5&&mat==1u){float r=length(vP.xz-uExit.xz);thin=smoothstep(2.6,.2,r/max(uExit.w,.01)*1.2)*uExit.w;uv+=vec2(sin(r*11.-TIME*6.),cos(r*9.-TIME*5.))*.05*thin;}
 if(uExit.w>0.&&uExitN.y<.5&&mat==0u){vec3 q=vP-uExit.xyz;if(abs(dot(q,uExitN.xyz))<.05){float r=length(q*vec3(1.,.8,1.));thin=smoothstep(1.55,.35,r)*uExit.w;uv+=vec2(sin(r*13.-TIME*5.),cos(r*11.-TIME*4.3+q.y*3.))*.045*thin;}}
 vec4 A=texture(uAlb,vec3(uv,ly)),Q=texture(uNrm,vec3(uv,ly));
 vec4 m1=texture(uNoise,vU*.071),m2=texture(uNoise,vU*.31+.37);vec3 alb=A.rgb;float ao=Q.b,rough=Q.a;
 vec2 nt=(Q.rg*2.-1.)*uMisc.w;vec3 T=vM.x<2u?vec3(0,0,1):vec3(1,0,0),B=vM.x<4u?vec3(0,1,0):vec3(0,0,1);
 vec3 n=normalize(N+T*nt.x+B*nt.y);
 uint z=texelFetch(uZone,clamp(ivec2(vP.xz),ivec2(0),textureSize(uZone,0)-1),0).r;
 vec3 st=dec(texture(uLM,vL).rgb)*STEADY*POWER;vec3 irr=st+dec(texture(uLF,vL).rrr)*uFl[z].rgb;
 float wet=0.;
 if(LAB){ // clean paint, waxed vinyl, white ceiling
  if(mat==0u){float band=smoothstep(1.13,1.12,vP.y),ln=smoothstep(.012,.008,abs(vP.y-1.14));alb*=mix(vec3(1),vec3(.42,.60,.62),band);alb=mix(alb,vec3(.05,.12,.17),ln*.8);alb*=.95+.08*m1.b;vec3 L=normalize(N*.62+vec3(0,.6,0));irr*=clamp(dot(n,L)/.70,.5,1.5);}
  else if(mat==1u){alb*=.92+.14*m1.r;rough=.25+.25*m1.g;}
  else if(mat==2u){vec2 tl=floor(vP.xz/.6);alb=mix(alb,vec3(dot(alb,vec3(.33))),.6)*(1.04+.06*h21(tl));}
 }else if(DEEP&&mat!=1u){ // poured concrete: water runs, soot, and a warmer, dirtier grey in the tunnels
  float run=texture(uNoise,vec2(vU.x*.42,vU.y*.05)).g,top=smoothstep(1.4,2.8,vP.y),low=smoothstep(.7,.0,vP.y);
  alb*=WORKS?vec3(.86,.72,.60):vec3(1.);if(mat==0u){alb*=mix(vec3(1),vec3(.50,.47,.43),smoothstep(.50,.78,run)*(.35+.6*top));alb*=mix(vec3(1),vec3(.52,.50,.47),low*(.4+.6*m2.g));alb*=mix(vec3(1),vec3(.80,.52,.34),smoothstep(.70,.84,m1.g)*(WORKS?.8:.35));}
  alb*=.84+.30*m1.r;
  if(!WORKS&&mat==0u&&vP.x>7.&&vP.x<43.5&&vP.z>65.&&vP.z<89.5&&abs(vP.y-.75)<.42){float s=step(.5,fract((vU.x+vP.y)*2.2)),w=smoothstep(.70,.50,m2.g);alb=mix(alb,mix(vec3(.035),vec3(.52,.36,.04),s)*(.7+.5*m1.r),w*.9);}
 }else if(mat==0u){ // damp, old wallpaper
  float run=texture(uNoise,vec2(vU.x*.55,vU.y*.045)).g,low=smoothstep(.75,.0,vP.y),top=smoothstep(2.1,2.8,vP.y);
  float st1=smoothstep(.56,.80,m1.r+.24*(run-.5)+.16*low+.10*top);
  alb*=mix(vec3(1),vec3(.66,.54,.36),st1*.75);alb*=mix(vec3(1),vec3(.74,.66,.5),low*(.35+.6*m2.g));alb*=.90+.2*m1.b;
  vec3 L=normalize(N*.62+vec3(0,.78,0));irr*=clamp(dot(n,L)/.62,.35,1.7);
 }else if(mat==1u){
  float sp=smoothstep(.58,.76,m1.g+.18*(m2.r-.5));alb*=mix(vec3(1),vec3(.50,.43,.33),sp*.8);alb*=.88+.24*m1.r;
  if(DEEP&&!WORKS){vec2 q=vP.xz;float l=0.; // worn yellow paint: parking bays, aisle edges, dock threshold
   if(q.x<43.8&&q.y>64.){float in_=(step(64.4,q.y)*step(q.y,69.2)+step(84.8,q.y)*step(q.y,89.6)),bx=abs(fract((q.x-7.)/2.8)-.5)*2.8;l=in_*smoothstep(.055,.045,1.4-bx);l=max(l,smoothstep(.055,.045,min(abs(q.y-69.2),abs(q.y-84.8)))*step(9.,q.x));}
   else if(q.x>49.&&q.x<89.&&q.y>63.&&q.y<85.){float d=abs(mod(q.y-65.,6.)-3.);l=smoothstep(.055,.045,abs(d-2.05));}
   else if(q.x>20.2&&q.x<21.6&&q.y>32.&&q.y<59.5){l=step(.5,fract((q.x+q.y)*1.1));}
   alb=mix(alb,vec3(.50,.35,.05),l*smoothstep(.72,.42,m2.r*.6+m1.g*.5)*.85);}
  float w=texture(uWet,vP.xz/96.).r;
  if(w>.01){float q=w*1.15+(m1.b-.5)*1.1+(m2.b-.5)*.22;float damp=smoothstep(.30,.62,q);wet=smoothstep(.64,.72,q);alb*=mix(vec3(1),vec3(.42,.37,.31),damp);}
  irr*=mix(1.,clamp(dot(n,normalize(vec3(.35,1,.2)))/.92,.5,1.4),.8);
 }else if(mat==2u){float s=smoothstep(.62,.80,m1.r),r=smoothstep(.60,.66,m1.r)*(1.-smoothstep(.66,.74,m1.r));alb*=mix(vec3(1),vec3(.74,.60,.38),s*.65+r*.6);vec2 tl=floor(vP.xz/.6);alb*=.93+.1*h21(tl);}
 else alb*=.82+.3*m2.r;
 vec3 c=alb*irr*ao+torch(vP,normalize(mix(N,n,smoothstep(.02,.45,dot(N,normalize(uFP.xyz-vP))))),V,rough,alb,.035)*(DEEP?.5:1.);
 if(LAB&&mat==1u){
#ifdef REFLECT
  if(dist<26.){vec3 wn=normalize(vec3((m2.r-.5)*.004+n.x*.012,1.,(m2.g-.5)*.004+n.z*.012));float fr=.045+.75*pow(1.-max(dot(wn,V),0.),5.);c+=min(mirror(vP+vec3(0,.01,0),reflect(-V,wn)),vec3(3.))*fr*.8*smoothstep(26.,16.,dist)*(1.-rough*.5);}
#else
  c+=irr*.10*pow(1.-max(V.y,0.),4.);
#endif
 }
 if(thin>0.&&uExitN.y>.5){ // the floor gives way: yellow light from somewhere below
  float r=length(vP.xz-uExit.xz),w=pow(.5+.5*sin(r*15.-TIME*8.+3.*texture(uNoise,uv*.4).r),3.);c=mix(c,c*vec3(1.1,.95,.6)+vec3(1.,.70,.20)*(w*.55+smoothstep(.55,1.,thin)*.75),smoothstep(0.,.4,thin));}
 else if(thin>0.){ // rings spread through the paper and cold light leaks in from the other side
  vec3 q=vP-uExit.xyz;float r=length(q*vec3(1.,.8,1.)),w=pow(.5+.5*sin(r*19.-TIME*6.5+2.*texture(uNoise,uv*.4).r),4.);float core=smoothstep(.55,1.,thin),line=smoothstep(.5,.95,abs(fract(vP.y*46.+TIME*1.3)*2.-1.));
  c=mix(c,c*vec3(.75,1.05,1.15)+vec3(.55,.86,1.)*(w*.75+core*(.75+.25*line)),smoothstep(0.,.35,thin));}
 if(wet>0.){vec2 rp=vec2(0);
#ifdef REFLECT
  vec2 k=vP.xz-uDrip.xy;float r=length(k),age=uDrip.z;if(r<2.4&&age>0.){float f=r-age*.75;rp+=k/max(r,.01)*sin(f*46.)*exp(-f*f*26.)*exp(-age*1.5)*.10;}
  rp+=(texture(uNoise,vP.xz*.35+TIME*.006).rg-.5)*.012;vec3 wn=normalize(vec3(rp.x,1,rp.y));
  float fr=.035+.965*pow(1.-max(dot(wn,V),0.),5.);vec3 R=reflect(-V,wn);vec3 water=alb*irr*.55+mirror(vP+vec3(0,.01,0),R)*fr*1.25+torch(vP,wn,V,.09,vec3(0),.05);
#else
  float fr=.035+.6*pow(1.-max(V.y,0.),5.);vec3 water=alb*irr*.55+irr*vec3(.6,.55,.4)*fr;
#endif
  c=mix(c,water,wet);}
 o=shade(c,dist);
}`;
export const DYN_VS=HEAD+`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;layout(location=4) in vec4 aE;
#ifdef INST
layout(location=5) in vec4 aI;
#endif
#ifdef VOID
layout(location=5) in vec4 aI;layout(location=6) in vec4 aQ;
#endif
#ifdef VIEW
uniform mat4 uModel,uInv,uProj;uniform float uSpin;
#endif
out vec3 vP,vN,vL;out vec4 vC;flat out vec3 vS;out vec2 vG;
mat2 rot(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){vec3 p=aP,n=aN;vL=aP;float seed=0.,st=0.;
#ifdef INST
 st=floor(aI.w);seed=aI.w-st;
#ifdef WILD
 float hy=floor(st/128.);st-=hy*128.;
#endif
 float t=TIME+seed*40.;uint a=aM.x;
 if(a==1u||a==2u){if(a==2u){mat2 r=rot(t*27.);p.y-=.98;p.xy=r*p.xy;p.y+=.98;n.xy=r*n.xy;}mat2 r=rot(sin(t*.55)*.75);p.xz=r*p.xz;n.xz=r*n.xz;}
 else if(a==3u){p.y-=2.8;mat2 r=rot(sin(TIME*1.75)*.17+sin(TIME*.63)*.03),q=rot(sin(TIME*1.62+1.)*.07);p.xy=r*p.xy;n.xy=r*n.xy;p.yz=q*p.yz;n.yz=q*n.yz;p.y+=2.8;}
 else if(a==4u){float k=mod(TIME+seed*3.,2.6);p*=k<1.7?smoothstep(.2,1.7,k):1.;float f=max(k-1.7,0.);p.y+=2.785-4.9*f*f;if(p.y<0.)p=vec3(0,-9,0);}
 else if(a==5u){float s=aE.y;p.x+=s*s*.16*sin(t*1.3+s*2.);p.z+=s*s*.12*sin(t*1.07+s*2.6);}
 else if(a==6u){float s=aE.y;p.y+=s*(.012+.012*sin(t*1.7))*smoothstep(.4,1.,sin(t*.43));}
 else if(a==7u){float g=mix(-.95,.95,st*.01),c=cos(g),s=sin(g);p-=vec3(0,1.30,.10);p.yz=vec2(c*p.y-s*p.z,s*p.y+c*p.z);n.yz=vec2(c*n.y-s*n.z,s*n.y+c*n.z);p+=vec3(0,1.30,.10);}
 else if(a==8u)p.z+=.30*st*.01;
 else if(a==9u&&st<1.)p=vec3(0,-9,0);
 else if(a==12u){p.y=min(p.y+st*.0215,2.26);}
 
#ifdef WILD
 else if(a==13u){p.y=st<1.?-9.:p.y-.10+st*.0052+.03*sin((aP.x+aI.x)*2.1+TIME*3.)+.02*sin((aP.z+aI.y)*3.3-TIME*2.);}
 else if(a==14u&&st>98.)p=vec3(0,-9,0);
 else if(a==15u)p.y+=.034-(1.-min(st*.0101,1.))*.9;
 else if(a==16u)p.y-=min(st*.0101,1.)*3.6;
 else if(a==17u){mat2 r=rot(TIME*.9*step(98.,st)+.4);p.y-=6.2;p.xy=r*p.xy;p.y+=6.2;n.xy=r*n.xy;}
 else if(a==18u){mat2 r=rot(TIME*.45);p.xz=r*p.xz;n.xz=r*n.xz;}
 else if(a==19u){mat2 r=rot(st>98.?sin(TIME*2.7)*.22:sin(TIME*.8+seed*6.)*.02);p.y-=2.24;p.yz=r*p.yz;n.yz=r*n.yz;p.y+=2.24;}
 else if(a==20u)p.y+=st*.04;
 else if(a==23u){mat2 r=rot(TIME*(st>50.?15.:st>1.?1.6:0.));p.y-=2.4;p.xy=r*p.xy;n.xy=r*n.xy;p.y+=2.4;}
 else if(a==24u){p*=vec3(sqrt(st*.01),st*.01,sqrt(st*.01));p.x+=.07*p.y*sin(TIME*7.+seed*9.+p.y*4.);p.z+=.06*p.y*sin(TIME*6.1+seed*5.+p.y*3.);}
 else if(a==25u){p.xy+=.03*p.z*vec2(sin(TIME*31.+p.z*9.),cos(TIME*27.+p.z*7.));}
 else if(a==26u){p.xz*=.15+.0085*st;p.y=.58+(p.y-.58)*max(st*.01,.004);}
 else if(a==27u){mat2 r=rot(-st*.0121);p.z-=.13;p.yz=r*p.yz;n.yz=r*n.yz;p.z+=.13;}
 else if(a==28u){ // tape or a board: it drops, and lands flat on the floor. aM.y says which one it is.
  int i=int(aM.y),j=i%3;vec2 F=i==0?vec2(1.04,.05):i==1?vec2(.78,-.07):i==2?vec2(.52,.04):i==3?vec2(.55,.1614):i==4?vec2(1.05,-.1206):vec2(1.55,.0902);float k=min(st*.0101,1.),o=p.y-F.x-F.y*aP.x,r=float(j)-1.;
  vec2 to=vec2(p.z+(i<3?.006+.009*float(j):.026+.050*float(j)),-o+(i<3?.16:.20)*sin(float(i)*2.1+1.)*aP.x+r*.24);p.yz=vec2(mix(p.y,to.x,k*k),mix(p.z,to.y,k));n=normalize(mix(n,vec3(n.x,n.z,-n.y),k));}
 else if(a==30u){mat2 r=rot(st*.0101*1.5);p.x+=.50;p.xz=r*p.xz;n.xz=r*n.xz;p.x-=.50;}
 else if(a==29u){mat2 r=rot(-st*.0101*1.45);p.x+=.87;p.xz=r*p.xz;n.xz=r*n.xz;p.x-=.87;}
 else if(a==21u)p.y=.45+(p.y-.45)*max(st*.0101,.004);
 else if(a==22u)p.z=mod(p.z+2.+TIME*2.4,4.)-2.;
 if(st>120.){float k=(st-120.)*.011;p*=1.+k*vec3(.55,1.,.55)*sin(TIME*2.2);}
#endif
 else if(a==10u){mat2 q=rot(st*.0628*2.);p.y-=1.14;p.xy=q*p.xy;n.xy=q*n.xy;p.y+=1.14;}
 mat2 r=rot(-aI.z);p.xz=r*p.xz;n.xz=r*n.xz;p.xz+=aI.xy;
#ifdef WILD
 p.y+=hy*.8;
#endif
#endif
#ifdef VOID
 seed=fract(aI.w*7.3);p=p*aI.w;p+=2.*cross(aQ.xyz,cross(aQ.xyz,p)+aQ.w*p);n+=2.*cross(aQ.xyz,cross(aQ.xyz,n)+aQ.w*n);p+=aI.xyz;
#endif
#ifdef VIEW
 if(aM.x==11u){mat2 r=rot(uSpin);p.xz=r*p.xz;n.xz=r*n.xz;}
 vec4 q=uModel*vec4(p,1);n=mat3(uInv)*(mat3(uModel)*n);vP=(uInv*q).xyz;gl_Position=uProj*q;gl_Position.z=gl_Position.z*.04-gl_Position.w*.96;
#else
 vP=p;
#ifdef SHADOW
 gl_Position=uSM*vec4(p,1);
#else
 gl_Position=uVP*vec4(p,1);
#endif
#endif
 vN=n;vC=vec4(aC.rgb*aC.rgb,aC.a);vS=vec3(floor(aE.z*255.+.5),seed,st);vG=vec2(aE.x,float(aM.w)/255.);if(vS.x>11.5&&vS.x<13.5||vS.x==20.||vS.x>25.5)vG=aE.xy;if(vS.x==19.)vG=(aC.rb*65280.+aC.ga*255.)/65535.;
}`;
export const ENT_VS=HEAD+`
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec3 aC;layout(location=3) in vec3 aR;layout(location=4) in uvec2 aB;layout(location=5) in float aW;
uniform mat4 uBone[16];uniform vec3 uLo,uSz;out vec3 vP,vN,vL;out vec4 vC;flat out vec3 vS;out vec2 vG;
void main(){vec3 p=uLo+aP*uSz;mat4 m=uBone[aB.x]*aW+uBone[aB.y]*(1.-aW);vP=(m*vec4(p,1)).xyz;vN=normalize(mat3(m)*aN);vL=p;vC=vec4(aC*aC,aR.x);vS=vec3(0);vG=vec2(aR.z,1.);
#ifdef SHADOW
 gl_Position=uSM*vec4(vP,1);
#else
 gl_Position=uVP*vec4(vP,1);
#endif
}`;
export const DYN_FS=HEAD+LIGHT+`
in vec3 vP,vN,vL;in vec4 vC;flat in vec3 vS;in vec2 vG;out vec4 o;
uniform sampler3D uP0,uP1;uniform usampler2D uZone;uniform sampler2D uSign2;uniform vec4 uTint;uniform sampler2D uSign;
#ifdef VIEW
uniform mat4 uModel,uInv;uniform sampler2D uSkin,uSkinN;
#endif
#ifdef VOID
uniform sampler2DArray uAlb;
#else
// The grounds outside the lab windows: sky, a tree line, the road and a lawn, placed in the world so they shift as you walk.
vec3 grounds(vec3 ro,vec3 rd){
 vec3 sun=vec3(.449,.419,.789);float up=rd.y;vec3 sky=mix(vec3(1.75,1.85,1.9),vec3(.55,.95,1.7),smoothstep(-.02,.55,up));
 if(up>0.){vec2 c=rd.xz/(up+.12);float f=texture(uNoise,c*.10+TIME*.0006).r*.6+texture(uNoise,c*.31).g*.4;sky=mix(sky,vec3(2.3,2.25,2.2),smoothstep(.50,.78,f)*smoothstep(0.,.15,up));}
 sky+=vec3(3.,2.6,1.9)*pow(max(dot(rd,sun),0.),60.);vec3 col=sky;float tz=95.,k=(ro.z+tz-ro.z)/max(rd.z,.001);
 // Far hills, then the office block across the road, then trees.
 {float x=ro.x+rd.x*k*2.4,y=ro.y+rd.y*k*2.4;float h=9.+16.*texture(uNoise,vec2(x*.0016,.3)).r;if(y<h)col=mix(vec3(.62,.80,.86),vec3(.45,.62,.55),clamp((h-y)*.05,0.,1.));}
 {float x=ro.x+rd.x*k-18.,y=ro.y+rd.y*k+1.;if(abs(x)<17.&&y<11.){vec2 w=fract(vec2(x/2.4,y/3.2));bool g=w.x>.14&&w.x<.86&&w.y>.30&&w.y<.82;col=g?mix(vec3(.24,.34,.42),sky*.55,.45):vec3(.80,.68,.55);if(y>10.4)col=vec3(.6,.58,.54);}}
 for(int L=0;L<2;L++){float far=L==0?78.:50.,q=far/max(rd.z,.001),x=ro.x+rd.x*q+float(L)*3.,y=ro.y+rd.y*q+1.,gap=L==0?4.2:7.5;
  for(int k=0;k<2;k++){float id=floor(x/gap+float(k)-.5),r=h11(id+3.+float(L)*50.),r2=h11(id*1.7+9.),cx=(id+.5+.5*(r-.5))*gap,h=(L==0?5.2:3.6)+r2*2.6;if(L==1&&r2<.22)continue;vec2 d=vec2(x-cx,y-h);
   d+=(texture(uNoise,vec2(x,y)*.055+id*.37).rg-.5)*3.4+(texture(uNoise,vec2(x,y)*.17+id*.11).gb-.5)*1.7+(texture(uNoise,vec2(x,y)*.23).aa-.5)*.5;d/=vec2(2.1+r*.9,2.3+r2*1.1);float e=dot(d,d);
   float tw=.20-.02*y;if(abs(x-cx-.12*sin(y*.8+id))<tw&&y<h)col=vec3(.17,.13,.10);
   if(e<1.){float l=texture(uNoise,vec2(x,y)*.31+id*.2).a,m=texture(uNoise,vec2(x,y)*.12+id*.6).b;vec3 leaf=r>.72?vec3(.78,.34,.08):r>.45?vec3(.80,.56,.13):r>.25?vec3(.42,.46,.12):vec3(.22,.36,.12);col=leaf*mix(.22,1.25,clamp(.42+d.y*.30+d.x*.18+(l-.5)*.9+(m-.5)*.9,0.,1.));}}
  if(L==0)col=mix(col,vec3(.75,.88,.95),.16);}
 if(rd.y<-.001){float t=(ro.y+1.)/-rd.y;vec2 g=ro.xz+rd.xz*t;float dz=t*rd.z;if(t<400.&&dz<95.){float n=texture(uNoise,g*.05).r,f=texture(uNoise,g*.6).a;vec3 q=mix(vec3(.24,.40,.12),vec3(.42,.52,.18),n)*(.75+.5*f);
   if(dz>30.&&dz<39.){q=vec3(.34,.35,.37)*(.9+.2*f);if(abs(dz-34.5)<.12&&fract(g.x*.16)<.5)q=vec3(1.3,1.2,.7);if(abs(dz-30.4)<.1||abs(dz-38.6)<.1)q=vec3(1.1);}
   if(dz>5.&&dz<7.2)q=vec3(.78,.76,.70)*(.9+.2*f);if(dz>46.&&dz<58.)q*=.62;col=mix(q*1.25,vec3(1.1,1.25,1.3),1.-exp(-t*.004));}}
 return col;}
#endif
void main(){
 gP=mains(vP.xz);vec3 V=uCam.xyz-vP;float dist=length(V);V/=dist;vec3 n=normalize(vN);if(dot(n,V)<-.3)n=-n;vec3 alb=vC.rgb;float rough=vC.a,sf=vS.x,spec=.04;
 uint z=texelFetch(uZone,clamp(ivec2(vP.xz),ivec2(0),textureSize(uZone,0)-1),0).r;
 vec2 k=vL.xy*vec2(1.7,2.3)+vL.zx*vec2(2.1,.7)+vS.y*7.;vec4 q=texture(uNoise,k);
 alb*=.78+.44*q.r;if(uTint.w<0.&&alb.b>alb.r)alb=uTint.rgb*(.25+3.*dot(alb,vec3(.33)));
#ifdef VIEW
 vec3 ng=n;if(sf==19.){ // bare skin: baked colour, creases and pores, plus finer pores up close
  vec4 t=texture(uSkin,vG);alb=t.rgb*t.rgb;rough=t.a;vec3 m=texture(uSkinN,vG).xyz*2.-1.,w=vL*430.;m+=(vec3(texture(uNoise,w.xy*.031).a,texture(uNoise,w.yz*.031+.3).a,texture(uNoise,w.zx*.031+.6).a)-.5)*.10*step(.3,rough);
  n=normalize(mat3(uInv)*(mat3(uModel)*m));spec=.030;}
#endif
 if(sf==1.){float g=texture(uNoise,vec2(vL.y+vL.z*1.1,vL.x*.12)*3.+vS.y).g;float g2=texture(uNoise,vec2((vL.y+vL.z*1.1)*2.3,vL.x*.09)*9.+vS.y).a;alb*=(.62+.62*g)*(.72+.5*g2);rough+=.2*(g-.5);}
 else if(sf==2.){alb*=.97+.04*sin(vL.x*900.);alb*=mix(1.,.62,smoothstep(.55,.75,q.g));}
 else if(sf==3.){float s=texture(uNoise,k*vec2(6.,.7)).b;rough=clamp(rough+.45*(s-.45),.12,.9);spec=.12;alb=mix(alb,vec3(.20,.09,.035),smoothstep(.72,.86,q.b)*.55);}
 else if(sf==4.){float l=step(.62,fract(vL.z*95.))*step(.35,texture(uNoise,vec2(vL.x*2.,floor(vL.z*95.)*.13)).g);if(vG.y>.9&&n.y>.5)alb*=1.-.5*l*step(abs(vL.x),.085)*step(abs(vL.z),.125);}
 else if(sf==5.)alb*=mix(1.,.5,step(.7,texture(uNoise,vL.xz*9.).a));
 else if(sf==7.)spec=.6;
 else if(sf==13.){alb=texture(uSign,vG).rgb;alb*=alb;}
#ifdef WILD
 else if(sf>=26.){alb=texture(uSign2,vec2(vG.x,sf==28.?(1.+vG.y)/2.:vG.y/2.)).rgb;alb*=alb;}
#endif
#ifdef VOID
 else if(sf>13.5&&sf<16.5){vec2 w=sf<14.5?vL.xy/1.4:sf<15.5?vL.xz/1.2:vL.xz/1.5;alb=texture(uAlb,vec3(w,sf<14.5?0.:sf<15.5?2.:1.)).rgb;}
#endif
#ifdef VOID
 // In the fall there is no baked light: warm rooms all round, cold light from below, dark from above.
 bool dv=uWave.w>1.5;float dk=uDrip.x,bot=uDrip.y;if(uWave.w>.5&&!dv){dk=99.;bot=0.;}vec3 BC=dv?vec3(1.,.70,.34):vec3(.62,.86,1.);float lit=smoothstep(dk+4.,dk-6.,vP.y);if(uWave.w>.5&&!dv)lit=uFD.w*.8;float hv=dv?smoothstep(-82.,-60.,vP.y):0.;if(dv){bot*=1.7;if(uDrip.w<0.)lit*=smoothstep(-72.,-52.,vP.y);}float ao=sf==13.?1.:vG.y;vec3 side=mix(vec3(1.,.80,.42),vec3(.86,1.,.98),hv)*lit*(.30+.55*pow(abs(dot(n,normalize(vec3(vP.x,.15,vP.z)))),1.))+BC*bot*(max(-n.y,0.)*2.2+.35);if(dv)side+=vec3(.9,1.,1.05)*uDrip.z*(max(n.y,0.)*1.3+.2)*2.4/(1.+vP.y*vP.y*.05);
 vec3 c=alb*side*ao*1.5+spec*side*pow(1.-max(dot(n,V),0.),3.)*2.;if(sf==17.)c=vec3(3.4,3.1,2.4)*lit;else c+=0.;o=shade(mix(BC*bot*(dv?.25:1.4),c,exp(-dist*.022)),0.);return;
#else
 vec3 pc=vec3(vP.xz/float(textureSize(uP0,0).x),.25+.5*clamp((vP.y-.55)/1.45,0.,1.));vec4 a=texture(uP0,pc),b=texture(uP1,pc);vec3 da=a.yzw*2.-1.,db=b.yzw*2.-1.;
 float la=a.x*a.x*4.,lb=b.x*b.x*4.;vec3 ca=(LAB?vec3(.95,1.,.98):DEEP?(WORKS?vec3(1.,.78,.54):vec3(.90,.98,1.)):vec3(1.,.90,.63))*POWER,cb=uFl[z].rgb;
#ifdef WILD
 {vec3 f=dec(texture(uLM,lmAt(vP.xz)).rgb);float l=dot(f,vec3(.3,.6,.1));ca=mix(tProbe.rgb,f/max(l,.001),.75*smoothstep(.0008,.006,l))*POWER;if(tMisc.z>.5)ca+=vec3(0);}
#endif
#ifdef VIEW
 if(uWave.w>1.5){la=lb=1.;da=vec3(.15,.38,.12);db=vec3(0,-.42,.1);ca=mix(vec3(1.,.80,.45),vec3(.88,1.,1.),smoothstep(-82.,-60.,uCam.y))*.42*smoothstep(uDrip.x+4.,uDrip.x-6.,uCam.y)+vec3(.9,1.,1.05)*uDrip.z*.8/(1.+uCam.y*uCam.y*.04);cb=vec3(1.,.74,.42)*(.03+uDrip.y*1.9);}
#endif
 vec3 irr=ca*la*max(.12,1.+2.*dot(da,n))+cb*lb*max(.12,1.+2.*dot(db,n));
#ifdef WILD
 if(SKY>.5){float k=smoothstep(2.4,3.3,vP.y);irr=mix(irr,mix(tFog.rgb,tSky.rgb,.5+.5*n.y)*(.55+.45*n.y)*1.1,k);}
#endif
 float ao=((sf>11.5&&sf<13.5)||sf==19.||sf==20.||sf>25.5?1.:vG.y)*(.55+.45*smoothstep(0.,.25,vP.y));
 // One highlight from wherever most of the baked light comes from.
 vec3 dm=da*la*POWER+db*lb*dot(cb,vec3(.33));float dl=length(dm);vec3 ld=dl>1e-4?dm/dl:vec3(0,1,0);vec3 h=normalize(ld+V);float r2=max(rough*rough,.02),nh=max(dot(n,h),0.),D=r2*r2/pow(nh*nh*(r2*r2-1.)+1.,2.);
 vec3 li=ca*la+cb*lb;float fr=pow(1.-max(dot(n,V),0.),4.);
 vec3 c=alb*irr*ao+li*(spec*min(D,24.)*.35*max(dot(n,ld)+.2,0.)+fr*(1.-rough)*spec*4.)*ao;
 c+=torch(vP,n,V,rough,alb,spec*.8)
#ifdef WILD
 *tProbe.w;
#else
 *(DEEP?.5:1.);
#endif
#ifdef VIEW
 if(sf==19.){ // light spreads under skin, red furthest, so shadows edge off warm; a soft second highlight for its oil
  vec3 k=vec3(.62,.30,.16),da2=da,na=normalize(mix(n,ng,.75));vec3 f1=max(vec3(.16,.11,.10),1.+2.*mix(vec3(dot(da,n)),vec3(dot(da,na)*.72+.10),k)),f2=max(vec3(.16,.11,.10),1.+2.*mix(vec3(dot(db,n)),vec3(dot(db,na)*.72+.10),k));
  c+=alb*((ca*la*f1+cb*lb*f2)-irr)*ao;float r3=.30*.30,D3=r3*r3/pow(nh*nh*(r3*r3-1.)+1.,2.);c+=li*spec*(min(D3,8.)*.10*max(dot(n,ld)+.2,0.)+fr*1.1);}
 c+=alb*uFP.w*(.035+.05*max(dot(n,uFD.xyz),0.));
#endif
 if(sf==9.){vec2 u=vL.xy*vec2(320.,240.);float ln=floor(u.y),tk=floor(TIME*24.);float roll=smoothstep(.0,.05,abs(fract(vL.y*2.2+TIME*.13)-.5)-.06);
  float s=h21(vec2(floor(u.x*.75),ln)+tk*vec2(17.3,31.7));s=mix(.75,s*s,.35+.65*roll);c=vec3(.62,.80,1.)*s*(.7+.3*sin(vL.y*1500.))*uFl[1].rgb*1.25+c*.05;}
 else if(sf==10.){float id=floor(vG.y*255.+.5),col=floor(id/6.),row=id-col*6.,d=mod(floor(vS.z/pow(7.,col)+.001),7.);c=row<d?vec3(1.,.42,.05)*.95:vec3(.05,.035,.015)+alb*irr*.2;}
 else if(sf==11.)c=vS.z<50.?vec3(1.,.05,.02)*(.75+.35*sin(TIME*9.)):vec3(.06,.85,.14)*.9;
 else if(sf==12.){vec3 t=texture(uSign,vG).rgb;c=t*t*(1.5+.12*sin(gl_FragCoord.y*1.7))+c*.12;}
 else if(sf==18.){vec3 g=grounds(uCam.xyz,-V)*.72;float fr=pow(1.-abs(dot(n,V)),4.);c=g*(1.-.5*fr)+irr*.10*fr+vec3(.03);}
 else if(sf==8.)c+=uFl[2].rgb*5.;
 else if(sf==21.)c=vC.rgb*vG.x*6.+c*.25;
#ifdef WILD
 else if(sf==25.)c=vC.rgb*vG.x*(.55+1.15*max(dot(n,V),0.))*1.5/uMisc.z+c*.10;// keeps its colour whatever the exposure
 else if(sf==22.)c+=vC.rgb*vG.x*6.*step(98.,vS.z);
 else if(sf==23.)c+=vC.rgb*vG.x*6.*step(vS.z,1.);
 else if(sf==24.){float f=texture(uNoise,vec2(vP.x*1.7+vP.z*1.3+vS.y,vP.y*.9-TIME*1.5)).r;float e=pow(clamp(dot(n,V),0.,1.),1.3);c=mix(vec3(2.6,.55,.06),vec3(5.5,3.2,.95),e*f*1.5)*(.35+1.1*f)*e*min(1.,.62/uMisc.z);}
 else if(sf>=27.){vec3 t=alb;c=t*(vS.z>98.?3.2:1.9)+c*.15;}
 else if(sf==20.){vec3 wn=normalize(vec3((texture(uNoise,vP.xz*.5+TIME*.05).rg-.5)*.5,1.).xzy);float fr=.03+.9*pow(1.-max(dot(wn,V),0.),5.);c=(tWater.a>.5?tWater.rgb*2.+.01:vC.rgb*.6)*irr+irr*vec3(.7,.85,.85)*fr;}
#endif
 else if(sf!=13.&&sf<18.5)c+=vG.x*uTint.rgb*uTint.w;
 o=shade(c,dist);
#endif
}`;
export const DUST_VS=HEAD+`uniform sampler3D uP0;uniform float uPx;out float vA;
void main(){
#ifdef VOID
 {float i=float(gl_VertexID);vec3 r=vec3(h11(i+.5),h11(i+77.3),h11(i+191.7))*14.;vec3 p=uCam.xyz+mod(r-uCam.xyz,14.)-7.;float d=distance(p,uCam.xyz);vA=(.10+.5*uDrip.y)*smoothstep(7.,3.,d)*smoothstep(.3,1.,d);if(uWave.w>1.5)vA*=(1.-uDrip.z)*smoothstep(4.,30.,uCam.y+abs(uDrip.w));gl_Position=uVP*vec4(p,1);gl_PointSize=clamp(uPx*.007/d,1.,7.);return;}
#endif
 gP=uFD.w;float i=float(gl_VertexID);vec3 r=vec3(h11(i+.5),h11(i+77.3),h11(i+191.7));
 vec3 p=r*vec3(9.,2.8,9.)+vec3(sin(TIME*.21+i),sin(TIME*.13+i*2.)*.6-TIME*.018,cos(TIME*.17+i*1.7))*.35;p.y=mod(p.y,2.8);p.xz=uCam.xz+mod(p.xz-uCam.xz,9.)-4.5;
 float d=distance(p,uCam.xyz);float l=texture(uP0,vec3(p.xz/float(textureSize(uP0,0).x),.5)).x;l=l*l*POWER*.55;
 if(uFP.w>0.){vec3 k=p-uFP.xyz;float e=length(k);l+=smoothstep(.86,.98,dot(k/e,uFD.xyz))*uFP.w*.45/(1.+e*e*.35);}
 vA=l*smoothstep(4.5,2.5,d)*smoothstep(.25,.7,d)*(.3+.7*h11(i*3.1));gl_Position=uVP*vec4(p,1);gl_PointSize=clamp(uPx*.0032/d,1.,5.);}`;
export const DUST_FS=HEAD+`in float vA;out vec4 o;void main(){vec2 c=gl_PointCoord-.5;o=vec4(vec3(1.,.95,.8)*vA*smoothstep(.5,.1,length(c)),0.);}`;
export const FULL_VS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const F2=`#version 300 es
precision highp float;in vec2 u;out vec4 o;uniform sampler2D uT;uniform vec2 uPx;`;
export const DOWN_FS=F2+`uniform float uFirst;vec4 g(vec2 d){vec4 c=texture(uT,u+d*uPx);return uFirst>.5?vec4(c.rgb*c.rgb*c.a*3.,1.):c;}
void main(){o=g(vec2(0))*.5+(g(vec2(1,1))+g(vec2(-1,1))+g(vec2(1,-1))+g(vec2(-1,-1)))*.125;}`;
export const UP_FS=F2+`void main(){vec2 d=uPx;o=(texture(uT,u+d*vec2(-1,0))+texture(uT,u+d*vec2(1,0))+texture(uT,u+d*vec2(0,1))+texture(uT,u+d*vec2(0,-1)))/6.+(texture(uT,u+d*vec2(-.5,.5))+texture(uT,u+d*vec2(.5,.5))+texture(uT,u+d*vec2(.5,-.5))+texture(uT,u+d*vec2(-.5,-.5)))/12.;}`;
// The long fall. Every wall of the shaft is an endless stack of cut-open rooms, traced per pixel so they have real depth.
export const SHAFT_FS=HEAD+LIGHT+`
in vec2 u;out vec4 o;uniform mat4 uView;uniform vec3 uLens;uniform sampler2DArray uAlb;
const float S=7.,W=3.5,F=3.4;
void main(){
 vec3 rd=normalize(mat3(uView)*vec3((u*2.-1.)*uLens.xy,-1.)),ro=uCam.xyz;float dark=uDrip.x,bot=uDrip.y;
 float tx=((rd.x>0.?S:-S)-ro.x)/(abs(rd.x)<1e-4?(rd.x>0.?1e-4:-1e-4):rd.x),tz=((rd.z>0.?S:-S)-ro.z)/(abs(rd.z)<1e-4?(rd.z>0.?1e-4:-1e-4):rd.z);bool X=tx<tz;float t=max(min(tx,tz),0.);vec3 h=ro+rd*t;
 bool dv=uWave.w>1.5;vec3 BC=dv?vec3(1.,.70,.34):vec3(.55,.82,1.);vec3 deep=mix(vec3(.012,.010,.006),BC*(.25+2.6*bot),smoothstep(-.35,-1.,rd.y)*(.12+bot)*(dv?.35:1.));
 if(dv){ // the way in: a laboratory floor closing over you, and the ceiling of Level 0 coming up
  float B=abs(uDrip.w),tT=-ro.y/max(rd.y,1e-4),tF=(-B-ro.y)/min(rd.y,-1e-4);
  if(rd.y>0.&&tT<t){vec3 p=ro+rd*tT;float r=length(p.xz)*(1.+.16*(textureLod(uNoise,p.xz*.21+TIME*.02,0.).r-.5)+.05*sin(atan(p.z,p.x)*3.+TIME*1.7)),R0=1.75*uDrip.z,n=textureLod(uNoise,p.xz*.31,0.).r;
   vec3 c=mix(vec3(.17,.17,.16),vec3(.08,.085,.085),n)*(.5+n);vec2 g=abs(fract(p.xz/2.4)-.5);c*=max(g.x,g.y)>.44?.45:1.;c*=.10+.30*smoothstep(dark+3.,dark-3.,0.);
   c+=vec3(.75,1.,1.05)*uDrip.z*(1.6*exp(-max(r-R0,0.)*3.2)+.5*exp(-max(r-R0,0.)*.8))*(.6+.6*pow(.501+.499*sin(r*11.-TIME*7.),3.));
   if(r<R0){float tq=(2.8-ro.y)/rd.y;vec2 q=(ro+rd*tq).xz;vec3 l=textureLod(uAlb,vec3(q/1.2,2.),log2(max(tq,1.)*uLens.z)).rgb*vec3(1.05,1.12,1.12);vec2 k=abs(fract((q+vec2(1.8,.9))/vec2(3.6,3.))-.5)*vec2(3.6,3.);if(k.x<.6&&k.y<.3)l=vec3(4.5,4.9,5.);if(max(abs(q.x),abs(q.y))>5.5)l=vec3(.80,.86,.84);c=mix(vec3(1.3,1.7,1.75),l,smoothstep(0.,.35,R0-r));}
   o=shade(mix(vec3(.01),c,exp(-tT*.016)),0.);return;}
  if(rd.y<0.&&tF<t){vec3 p=ro+rd*tF;float l2=log2(max(tF,1.)*uLens.z),on=step(0.,uDrip.w)*smoothstep(dark+3.,dark-3.,-B);vec3 c=textureLod(uAlb,vec3(p.xz/1.2,2.),l2).rgb*vec3(1.,.84,.5)*(.10+.42*on);vec2 k=abs(fract(p.xz/2.4)-.5)*2.4;if(k.x<.6&&k.y<.3)c=vec3(1.,.86,.55)*(3.6*on*(1.-.7*smoothstep(8.,1.,tF))+.02);
   float r=length(p.xz),nr=smoothstep(26.,1.,tF);c+=vec3(1.,.72,.24)*nr*on*(pow(.501+.499*sin(r*6.-TIME*8.),3.)*exp(-r*.45)*.9+.75*smoothstep(3.2*nr,.2,r));o=shade(mix(deep,c,exp(-tF*.012)),0.);return;}
 }
 if(t>190.){o=shade(deep,0.);return;}
 float a=X?h.z:h.x,along=X?rd.z:rd.x,into=X?abs(rd.x):abs(rd.z),side=X?(rd.x>0.?0.:1.):(rd.z>0.?2.:3.);
 float ci=floor((a+S)/W),fl=floor(h.y/F);vec2 q=vec2(a+S-ci*W,h.y-fl*F);float r1=h21(vec2(ci+side*17.,fl*1.7+3.)),r2=h21(vec2(ci*3.1+side*5.,fl+41.)),r3=h21(vec2(fl*2.3+9.,ci+side*29.));
 float lod=log2(max(t,1.)*uLens.z),lit=smoothstep(dark+3.,dark-3.,h.y);if(r3>.86)lit*=.25+.75*step(.4,h11(floor(TIME*14.)+r3*90.));if(r3<.12)lit=0.;if(dv&&uDrip.w<0.)lit*=smoothstep(-72.,-52.,fl*F);
 float cold=dv?0.:smoothstep(-95.,-165.,h.y);vec3 lamp=mix(vec3(1.,.86,.55),vec3(.70,.90,1.05),cold);bool hv=dv&&h21(vec2(fl*1.3+7.,ci+side*13.))<smoothstep(-86.,-46.,fl*F);if(hv)lamp=vec3(.90,1.,.99);
 vec3 c;float ragged=.34*(texture(uNoise,vec2(a*.35,fl*.37+side*.2)).r-.5)+.16*(texture(uNoise,vec2(a*.9,fl*.7)).a-.5);
 if(q.y>2.8+ragged||q.y<ragged*.6){ // the broken edge of each floor
  float n=texture(uNoise,vec2(a*.5,h.y*.9)).r,b=smoothstep(.5,.62,texture(uNoise,vec2(a*.22,h.y*.05+fl*.31)).g);c=mix(vec3(.17,.145,.11),vec3(.08,.07,.055),n)*(.35+.65*lit)*(1.-.65*b)*(.45+n)*(.45+.55*smoothstep(0.,.22,abs(q.y-3.1)));c+=BC*bot*(dv?.05:.066);}
 else if(r1<.20){c=textureLod(uAlb,vec3(vec2(a,q.y)/(hv?1.6:1.4),hv?4.:0.),lod).rgb*(hv&&q.y<1.2?vec3(.36,.62,.56):vec3(1))*lamp*(.16*lit+.05)*(1.-.6*smoothstep(.5,1.,texture(uNoise,vec2(a,h.y)*.13).r));}
 else{
  float D=mix(2.6,8.5,r2),tB=D/max(into,1e-4),tS=((along>0.?W-.08:.08)-q.x)/(abs(along)<1e-4?(along>0.?1e-4:-1e-4):along),tY=((rd.y>0.?2.8:0.)-q.y)/(abs(rd.y)<1e-4?(rd.y>0.?1e-4:-1e-4):rd.y);
  if(q.x<.08||q.x>W-.08)tS=0.;float m=min(tB,min(tS,tY));vec3 p=vec3(q.x+along*m,q.y+rd.y*m,into*m),n;vec2 uv;float ly;
  if(m==tY){n=vec3(0,rd.y>0.?-1.:1.,0);uv=p.xz;ly=rd.y>0.?2.:1.;uv/=rd.y>0.?1.2:1.5;}else if(m==tB){n=vec3(0,0,-1);uv=p.xy/1.4;ly=0.;}else{n=vec3(along>0.?-1.:1.,0,0);uv=p.zy/1.4;ly=0.;}
  if(hv&&ly<.5){uv*=1.4/1.6;ly=4.;}else if(hv&&ly==1.){uv*=1.5/1.2;ly=5.;}vec3 alb=textureLod(uAlb,vec3(uv,ly),log2(max(t+m,1.)*uLens.z)).rgb;if(ly==4.)alb*=p.y<.12?vec3(.05,.08,.10):p.y<1.2?vec3(.36,.62,.56):vec3(1.);float irr=.05;bool panel=false;
  for(int i=0;i<2;i++){vec3 l=vec3(W*.5,2.78,1.3+float(i)*3.6);if(l.z>D-.4)break;vec3 d=l-p;float e=dot(d,d);irr+=max(dot(n,d)/sqrt(e),0.)*2.0/(1.+e*.55)*max(d.y/sqrt(e),.15);if(ly==2.){vec2 k=abs(p.xz-l.xz);if(k.x<.6&&k.y<.3)panel=true;}}
  // A dark doorway in the back wall of some rooms, with more rooms implied behind it.
  if(m==tB&&r3>.45&&abs(p.x-W*(.3+.4*r1))<.5&&p.y<2.1){alb*=.12;}
  if(p.y<.1&&n.y==0.)alb*=.6;c=alb*lamp*(irr*lit+.02)+alb*BC*bot*(dv?.10:.25);if(panel)c=lamp*(5.*lit+.03);
  t+=m;}
 c=mix(deep,c,exp(-t*.016));o=shade(c,0.);
}`;
export const POST_FS=F2+`uniform sampler2D uB;uniform vec4 uO;uniform float uFear;
float h(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
void main(){vec2 c=u-.5;vec2 k=u;float tape=uO.z,t=uO.w;
 if(tape>.5){k=.5+c*(1.+dot(c,c)*.09);k.x+=(h(vec2(floor(k.y*240.),floor(t*30.)))-.5)*.0011+smoothstep(.985,1.,sin(k.y*3.+t*.7))*.004;}
 k+=vec2(sin(u.y*9.+t*2.3),cos(u.x*8.+t*1.9))*.006*uFear*uFear;
 vec2 q=c*dot(c,c)*((tape>.5?.022:.006)+.05*uFear);
 vec3 m=texture(uT,k).rgb,s=vec3(texture(uT,k+q).r,m.g,texture(uT,k-q).b);
 vec3 a=(texture(uT,k+vec2(uPx.x,0)).rgb+texture(uT,k-vec2(uPx.x,0)).rgb+texture(uT,k+vec2(0,uPx.y)).rgb+texture(uT,k-vec2(0,uPx.y)).rgb)*.25;
 vec3 d=clamp(m-a,-.12,.12);s+=d*uO.y;
 vec3 b=texture(uB,k).rgb*uO.x;s=1.-(1.-s)*(1.-clamp(b,0.,1.));
 s*=1.-dot(c,c)*(tape>.5?1.05:.62);float g=h(gl_FragCoord.xy+fract(t)*vec2(97.,53.))-.5;
 if(tape>.5){float y=dot(s,vec3(.3,.59,.11));s=mix(vec3(y),s,.78)*vec3(1.02,1.,.93);s+=g*.085;s*=.95+.05*sin(gl_FragCoord.y*2.1);s=s*.95+.018;}else s+=g*.022;
 float f=uFear;if(f>0.){float y=dot(s,vec3(.3,.59,.11));s=mix(s,vec3(y)*vec3(.8,.85,.95),f*.7);s*=1.-smoothstep(.75-.62*f,1.05-.5*f,length(c)*1.5)*min(1.,f*1.6);}
 o=vec4(s,1);}`;
// ---- Materials, drawn once into texture arrays at start-up ----
export const GEN=F2.replace('uniform vec2 uPx;','uniform vec2 uPx;uniform int uL;')+`
float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p,float per){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec2 a=mod(i,per),b=mod(i+1.,per);return mix(mix(h(a),h(vec2(b.x,a.y)),f.x),mix(h(vec2(a.x,b.y)),h(b),f.x),f.y);}
float fb(vec2 p,float per){float s=0.,a=.5;for(int i=0;i<5;i++){s+=a*vn(p,per);p=p*2.+7.;per*=2.;a*=.5;}return s;}
vec2 cell(vec2 p,float per){vec2 i=floor(p),f=fract(p);float b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y),c=mod(i+g,per);vec2 q=g+vec2(h(c),h(c+91.))-f;float d=dot(q,q);if(d<b){b=d;id=h(c+37.);}}return vec2(sqrt(b),id);}
float stripe(vec2 p){float x=fract(p.x*7.);return smoothstep(.02,.06,x)-smoothstep(.52,.56,x);}
float motif(vec2 p){float x=fract(p.x*7.),a=abs(x-.29),y=fract(p.y*16.);float v=smoothstep(.055,.03,abs(y-.30-a*1.9))*step(a,.15);v=max(v,smoothstep(.055,.03,abs(y-.56-a*1.9))*step(a,.10));v=max(v,smoothstep(.05,.03,length(vec2(x-.79,(y-.5)*.5))));return v;}
float pore(vec2 p){vec2 a=cell(p*96.,96.),b=cell(p*38.+3.,38.);return max(smoothstep(.20,.10,a.x)*step(.86,a.y),smoothstep(.13,.07,b.x)*step(.90,b.y));}
float hgt(vec2 p){
 if(uL==0)return stripe(p)*.0005+motif(p)*.0007+fb(p*60.,60.)*.0009+fb(p*6.,6.)*.004-smoothstep(.0016,.0,min(p.x,1.-p.x))*.0015;
 if(uL==1){vec2 c=cell(p*120.,120.);return (1.-c.x)*.006*(.6+.6*c.y)+fb(p*10.,10.)*.010+vn(p*420.,420.)*.0016;}
 if(uL>6){vec2 q=fract(p*vec2(2.,uL==7?3.:1.));float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y));float bug=pore(p),tie=smoothstep(.030,.020,length((q-.5)*vec2(1.,.66)-vec2(.0,.0)));return smoothstep(0.,.012,e)*(uL==7?.0022:.0010)+fb(p*18.,18.)*.0050-bug*.0018-(uL==7?tie*.003:0.)-smoothstep(.012,.0,abs(vn(p*9.+2.,9.)-.5))*(uL==8?.0016:.0006);}
 if(uL==4){vec2 q=vec2(p.x*4.+.5*mod(floor(p.y*8.),2.),p.y*8.),f=fract(q);float e=min(min(f.x,1.-f.x)*.4,min(f.y,1.-f.y)*.2);return smoothstep(.0,.011,e)*.005+fb(p*50.,50.)*.0012+vn(p*200.,200.)*.0004;}
 if(uL==5){vec2 q=fract(p*4.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))*.3;return smoothstep(0.,.0022,e)*.0006+fb(p*12.,12.)*.0010;}
 if(uL==6)return vn(p*90.,90.)*.0002;
 if(uL==2){vec2 q=fract(p*2.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))*.6;float bar=smoothstep(.0125,.0115,e);float w=fb(p*34.,34.),pit=smoothstep(.74,.84,vn(p*190.,190.))*.8+smoothstep(.022,.0,abs(vn(p*46.,46.)-.5))*smoothstep(.60,.68,vn(p*31.+5.,31.));return bar*.007+(1.-bar)*(-.003*clamp(pit,0.,1.)+smoothstep(.0125,.02,e)*.0015);}
 return fb(p*vec2(4.,40.),4.)*.0012+vn(p*120.,120.)*.0002;}
vec3 lin(vec3 c){return pow(c,vec3(2.2));}`;
export const ALB_FS=GEN+`void main(){vec2 p=u;vec3 c;
 if(uL==0){float s=stripe(p),m=motif(p),n=fb(p*60.,60.),g=fb(p*5.,5.);c=mix(vec3(.800,.735,.480),vec3(.745,.672,.405),s);c=mix(c,vec3(.630,.545,.310),m*.62);c*=.90+.14*n+.10*(g-.5);c*=1.-.35*smoothstep(.0012,.0,min(p.x,1.-p.x));}
 else if(uL==4){vec2 q=vec2(p.x*4.+.5*mod(floor(p.y*8.),2.),p.y*8.),f=fract(q);float e=min(min(f.x,1.-f.x)*.4,min(f.y,1.-f.y)*.2);c=vec3(.865,.875,.845)*(.96+.06*fb(p*40.,40.));c*=1.-.12*smoothstep(.010,.0,e);}
 else if(uL==5){vec2 q=p*4.,i=mod(floor(q),4.),f=fract(q);float e=min(min(f.x,1.-f.x),min(f.y,1.-f.y))*.3;float ck=mod(i.x+i.y,2.);c=mix(vec3(.70,.735,.715),vec3(.615,.665,.655),ck);float s=vn(p*90.+3.,90.),t=vn(p*160.,160.);c=mix(c,vec3(.86,.87,.83),smoothstep(.68,.8,s)*.6);c=mix(c,vec3(.36,.43,.44),smoothstep(.74,.84,t)*.6);c*=1.-.4*smoothstep(.0022,.0008,e);}
 else if(uL==6)c=vec3(.20,.25,.27);
 else if(uL>6){vec2 q=fract(p*vec2(2.,uL==7?3.:1.)),id=floor(p*vec2(2.,uL==7?3.:1.));float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y)),g=fb(p*8.,8.),s=fb(p*44.,44.);c=vec3(.66,.655,.635)*(.70+.42*g)*(.90+.20*s)*(.93+.12*h(id));c=mix(c,vec3(.27,.27,.26),pore(p)*.42);c*=.90+.18*fb(p*vec2(22.,5.),2.);c*=1.-.45*smoothstep(.010,.0,e);if(uL==8){c*=.80;c=mix(c,vec3(.22,.21,.20),smoothstep(.60,.80,fb(p*5.+3.,5.))*.6+smoothstep(.010,.0,abs(vn(p*9.+2.,9.)-.5))*.5);}}
 else if(uL==1){vec2 k=cell(p*120.,120.);float g=fb(p*7.,7.);c=mix(vec3(.60,.52,.335),vec3(.735,.655,.455),k.y);c=mix(c,vec3(.50,.425,.27),smoothstep(.45,.95,k.x));c*=.80+.36*g;c*=.88+.24*vn(p*420.,420.);}
 else if(uL==2){vec2 q=fract(p*2.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))*.6;float bar=smoothstep(.0125,.0115,e);float w=fb(p*34.,34.),pit=smoothstep(.74,.84,vn(p*190.,190.))*.8+smoothstep(.022,.0,abs(vn(p*46.,46.)-.5))*smoothstep(.60,.68,vn(p*31.+5.,31.));c=vec3(.875,.855,.765)*(.95+.09*w);c=mix(c,vec3(.52,.48,.37),clamp(pit,0.,1.)*.6);c=mix(c,vec3(.80,.77,.65),bar);c*=1.-.55*smoothstep(.0035,.0,abs(e-.0135));}
 else{float g=fb(p*vec2(4.,40.),4.);c=vec3(.70,.615,.40)*(.82+.3*g);}
 o=vec4(lin(c),1);}`;
export const NRM_FS=GEN+`void main(){vec2 p=u;float e=1./1024.;float sz=uL==0?1.4:uL==1?1.5:uL==2||uL==5?1.2:uL==4?1.6:1.;float a=hgt(p),b=hgt(p+vec2(e,0)),c=hgt(p+vec2(0,e));vec2 g=-vec2(b-a,c-a)/(e*sz);g=g/sqrt(1.+dot(g,g));
 float ao=1.,r=.8;if(uL==0){r=.62-.12*motif(p);}else if(uL==1){vec2 k=cell(p*120.,120.);ao=mix(1.08,.52,smoothstep(.2,.95,k.x));r=.95;}else if(uL==2){r=.9;}else if(uL==4)r=.5;else if(uL==7)r=.88;else if(uL==8)r=.70;else r=.45;
 o=vec4(clamp(g,-1.,1.)*.5+.5,min(ao,1.),r);}`;
export const NOISE_FS=GEN+`void main(){vec2 p=u;float a=fb(p*5.,5.),b=fb(p*5.+3.3,5.),c=fb(p*8.+9.1,8.),d=vn(p*64.,64.);o=vec4(clamp((vec3(a,b,c)-.5)*1.7+.5,0.,1.),d);}`;
