// Draws the three last scenes: a field at sunrise, the Null Area, and the staircase of Level 922.
// Each is a full-screen background plus one or two meshes. They are built the first time one is needed.
import {Mesh,mv,rx,ry,rz} from './mesh.js';
import {STAIR,TURNS} from './endings.js';
import {torchBody} from './props.js';
const HEAD=`#version 300 es
precision highp float;precision highp int;uniform sampler2D uNoise;uniform mat4 uVP;uniform vec4 uC;uniform vec4 uA; // camera, seconds | scene values
float h11(float p){p=fract(p*.1031);p*=p+33.33;return fract(p*(p+p));}
float h21(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec4 rnd(uint i){uvec4 v=i*uvec4(1664525u,22695477u,1103515245u,69069u)+uvec4(1013904223u,1u,12345u,362437u);v^=v>>16;v*=0x45d9f3bu;v^=v>>15;v*=0x2c1b3c6du;v^=v>>16;return vec4(v>>8)/16777216.;}
vec4 tone(vec3 c){float l=dot(c,vec3(.3,.6,.1));c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);return vec4(pow(clamp(c,0.,1.),vec3(.4545)),clamp((l-1.15)*.35,0.,1.));}
`,BG_VS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,1.,1.);}`;
// ---------- the field ----------
const DAY=`
const vec3 SUN=normalize(vec3(-.28,.115,-1.));
vec3 sky(vec3 r){float s=max(dot(r,SUN),0.),y=max(r.y,0.);vec3 c=mix(vec3(1.05,.50,.24),vec3(.52,.40,.46),smoothstep(0.,.20,y));c=mix(c,vec3(.10,.19,.46),smoothstep(.06,.75,y));c+=vec3(1.3,.52,.14)*pow(s,9.)*.55+vec3(1.4,.8,.4)*pow(s,90.)*.8;return c;}
vec3 haze(vec3 c,vec3 r,float d){return mix(c,sky(normalize(vec3(r.x,max(r.y,.015),r.z)))*.92,1.-exp(-d*.0062));}
vec3 soil(vec2 p){float n=textureLod(uNoise,p*.013,0.).r,m=textureLod(uNoise,p*.11,0.).g;return mix(vec3(.050,.085,.024),vec3(.150,.140,.048),smoothstep(.35,.75,n))*(.72+.5*m);}
float gust(vec2 p){return textureLod(uNoise,p*.018+uC.w*vec2(.020,.011),0.).r;}
`;
const FIELD_BG=HEAD+DAY+`
in vec2 u;out vec4 o;uniform mat4 uV;uniform vec2 uL;
float ridge(float a,float f,float s){return textureLod(uNoise,vec2(a*f,s),0.).r*.65+textureLod(uNoise,vec2(a*f*3.7,s+.3),0.).g*.25+textureLod(uNoise,vec2(a*f*13.,s+.6),0.).a*.10;}
void main(){vec3 r=normalize(mat3(uV)*vec3((u*2.-1.)*uL,-1.));float az=atan(r.x,-r.z);vec3 c=sky(r);
 if(r.y>0.){ // thin cloud, lit from underneath by the low sun
  vec2 q=r.xz/(r.y+.16);float n=textureLod(uNoise,q*.12+uC.w*.0014,0.).r*.62+textureLod(uNoise,q*.33+uC.w*.0018,0.).g*.26+textureLod(uNoise,q*.92,0.).a*.12,d=smoothstep(.43,.60,n)*smoothstep(.02,.20,r.y);float th=smoothstep(.50,.68,n);vec3 cl=mix(vec3(1.45,.78,.50),vec3(.40,.34,.44),th*.75);cl=mix(cl,mix(vec3(1.15,.84,.74),vec3(.46,.44,.56),th),smoothstep(.3,.9,r.y)*.6);c=mix(c,cl,d*.88);
  float g=dot(r,SUN);c+=vec3(9.,6.2,3.4)*smoothstep(.99955,.99985,g);}
 float y=r.y/max(length(r.xz),1e-4),h1=.030+.050*ridge(az,.21,.12),h2=.012+.034*ridge(az,.37,.52),h3=.004+.018*ridge(az,2.6,.81)+.010*ridge(az,9.,.2);
 if(y<h1)c=mix(vec3(.30,.33,.46),sky(normalize(vec3(r.x,.03,r.z))),.55);
 if(y<h2)c=mix(vec3(.14,.18,.17),sky(normalize(vec3(r.x,.03,r.z))),.34)*(.86+.3*smoothstep(h2-.02,h2,y));
 if(y<h3){float w=textureLod(uNoise,vec2(az*21.,y*40.),0.).a;c=mix(vec3(.045,.062,.030)*(.6+.9*w),sky(normalize(vec3(r.x,.03,r.z))),.17);}
 if(r.y<-.0005){float t=uC.y/-r.y;vec2 p=uC.xz+r.xz*t;if(t<900.){float g=gust(p);vec3 k=soil(p)*(1.35+.9*smoothstep(.45,.8,g));float back=pow(max(dot(normalize(vec3(r.x,0.,r.z)),normalize(vec3(SUN.x,0.,SUN.z))),0.),3.);k*=vec3(1.25,1.02,.78)+vec3(1.5,.95,.35)*back;k=mix(soil(p)*vec3(.50,.43,.33),k,smoothstep(6.,17.,t));c=haze(k,r,t);}}
 o=tone(c*1.02);}`;
const GRASS_VS=HEAD+DAY+`
uniform vec4 uG;out vec3 vC,vR;out float vD;flat out int vK;out vec2 vQ; // how many blades, reach, how tall right by the eye, flowers
void main(){int i=gl_InstanceID,k=gl_VertexID;float f=float(i);vec4 H=rnd(uint(i)),J=rnd(uint(i)+900001u);
 // Layers that go along with the eye: one all the way out, the others closer by. Every blade keeps its place in the world, and only grows where its layer begins.
 float half_=H.x<.02?1.1:H.x<.12?3.4:H.x<.40?8.:uG.y;vec2 p=mod(J.yz*half_*2.-uC.xz+half_,half_*2.)-half_,w=p+uC.xz;float d=length(p),s1=H.z,s2=H.w,s3=J.x;
 bool fl=f<uG.w;float t=float(k/2)/3.,sd=k==6?0.:(k&1)==0?-1.:1.;if(k==6||fl&&k>1)t=1.;
 float hh=(.26+.44*s1)*(.75+.6*textureLod(uNoise,w*.06,0.).r)*(fl?1.12:1.),near=smoothstep(.20,.75,d);hh*=mix(uG.z,1.,near)*(1.-.75*smoothstep(uG.y*.72,uG.y,d));if(half_<uG.y)hh*=1.-smoothstep(half_*.72,half_,max(abs(p.x),abs(p.y)));if(d<.16||d>uG.y*1.12)hh=0.;
 float g=gust(w),lean=(.10+.34*s2)+.42*smoothstep(.40,.80,g)+.05*sin(uC.w*2.3+s3*20.+w.x),dir=s3*6.28318;vec2 way=normalize(mix(vec2(cos(dir),sin(dir)),vec2(.85,.52),smoothstep(.35,.7,g)*.75+.1));
 vec3 P=vec3(w.x,0.,w.y);float b=t*t*lean*hh;P.xz+=way*b;P.y=hh*t*(1.-.32*lean*t);vec2 to=normalize(uC.xz-w+1e-4),sx=normalize(mix(vec2(-to.y,to.x),vec2(-sin(dir),cos(dir)),.45));float wd=(.0042+.0050*s2+.0011*d)*(1.-t*.86);
 vQ=vec2(0);vK=0;if(fl){wd=(.0025+.0008*d);if(k>=4){vK=k==6?1+int(s1*2.99):0;float R=.020+.013*s3;vec3 C=vec3(w.x,0.,w.y)+vec3(way.x,0.,way.y)*lean*hh;C.y=hh*(1.-.32*lean);vec2 c=k==4?vec2(-1.,-1.):k==5?vec2(1.,-1.):vec2(0.,1.6);vQ=c*1.35;P=C+vec3(sx.x,0.,sx.y)*c.x*R*1.5+vec3(0,1,0)*c.y*R*1.5;wd=0.;sd=0.;}}
 P.xz+=sx*sd*wd;vec3 R=normalize(P-uC.xyz);vec3 N=normalize(vec3(way.x,.8,way.y));float back=pow(max(dot(R,SUN),0.),3.);
 vec3 c=soil(w)*mix(.42,2.3,t)*(.75+.6*s1);c=mix(c,vec3(.46,.36,.13),step(.80,s3)*t*.8);c*=vec3(1.18,1.,.80)+vec3(2.3,1.45,.45)*back*t+.35*max(dot(N,SUN),0.);vC=c;vR=R;vD=length(P-uC.xyz);gl_Position=hh<=0.?vec4(2.,2.,2.,1.):uVP*vec4(P,1.);}`;
const GRASS_FS=HEAD+DAY+`in vec3 vC,vR;in float vD;flat in int vK;in vec2 vQ;out vec4 o;
void main(){vec3 c=vC;if(vK==0&&dot(vQ,vQ)>.001)discard;if(vK>0){float r=length(vQ),a=atan(vQ.y,vQ.x);if(r>.72+.24*cos(a*(vK==2?5.:8.)))discard;vec3 p=vK==1?vec3(1.15,1.08,.98):vK==2?vec3(1.05,.16,.06):vec3(.42,.36,1.05);c=mix(r<.24?(vK==2?vec3(.03):vec3(1.2,.75,.08)):p*(.65+.5*r),vC,.12);}o=tone(haze(c,vR,vD));}`;
// The door standing in the field, in daylight.
const THING_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;layout(location=4) in vec4 aE;uniform mat4 uW;out vec3 vP,vN,vC;out float vS;void main(){vec4 p=uW*vec4(aP,1.);vP=p.xyz;vN=mat3(uW)*aN;vC=aC.rgb*aC.rgb;vS=floor(aE.z*255.+.5);gl_Position=uVP*p;}`;
const THING_FS=HEAD+DAY+`in vec3 vP,vN,vC;in float vS;out vec4 o;void main(){vec3 n=normalize(vN),r=normalize(vP-uC.xyz);if(dot(n,r)>0.)n=-n;vec3 c;if(uA.y>.5){c=vec3(dot(vC,vec3(.33)))*(.35+1.5*max(n.y,0.)+.5*max(dot(n,normalize(vec3(-vP.x,1.,-vP.z))),0.));o=tone(c);return;}
 c=vC*(vec3(2.6,1.7,.95)*max(dot(n,SUN),0.)+mix(vec3(.30,.27,.16),vec3(.42,.50,.72),.5+.5*n.y))*mix(.45,1.,smoothstep(0.,.5,vP.y));if(vS==21.)c=vec3(.10,1.5,.28)*uA.x+vec3(.03,.16,.07);o=tone(haze(c,r,distance(vP,uC.xyz)));}`;
// ---------- the Null Area ----------
// Everything is flat, too bright, and torn into lines. jump: the clock the place changes on, slower in calm mode.
const NUL=`
const vec3 K0=vec3(1.),K1=vec3(1.,.03,.62),K2=vec3(1.,.82,.0),K3=vec3(.01,.62,.05),K4=vec3(.03,.06,1.),K5=vec3(1.,.03,.02),K6=vec3(.30,.02,.75),K7=vec3(.02,.85,.80);
vec3 pick(float h){h*=8.;return h<1.?K0:h<2.?K1:h<3.?K2:h<4.?K3:h<5.?K4:h<6.?K5:h<7.?K6:K7;}
// Streaks: short level runs of one colour. x along, y the row. Returns the colour, and in a whether there is one.
vec4 streak(vec2 p,float tk,float dens){float y=floor(p.y),l=4.+9.*h21(vec2(y,tk*.7+3.))+90.*pow(h21(vec2(y,tk*.3+8.)),24.),x=p.x/l+h21(vec2(y,tk))*17.,c=floor(x);float a=step(h21(vec2(c*1.7+tk*.31,y*1.13)),dens);float h=h21(vec2(c+y*.37,tk+y));vec3 k=h<.22?vec3(.55*h21(vec2(c,y))):pick(fract(h*7.3));return vec4(k,a);}
`;
const NULL_BG=HEAD+NUL+`
in vec2 u;out vec4 o;uniform mat4 uV;uniform vec2 uL;uniform vec2 uR;
float cut(float d){return step(d,0.);}
void main(){float T=uC.w,sp=uA.x,tk=floor(T*9.*sp),sl=floor(T*1.3*sp);vec2 s=gl_FragCoord.xy/uR.y;vec3 r=normalize(mat3(uV)*vec3((u*2.-1.)*uL,-1.));vec2 px=vec2(s.x*520.,s.y*380.);
 float az=atan(r.x,-r.z);vec2 w=vec2(az*300.,r.y*330.);float big=textureLod(uNoise,vec2(az*.35+sl*.17,r.y*.7+T*.012*sp),0.).r,fine=textureLod(uNoise,vec2(az*1.4,r.y*5.+sl*.31),0.).g;
 // The sky: black, with a storm of torn lines in it.
 vec4 a=streak(w+px*.35,tk,.09+.30*smoothstep(.50,.74,big)),b=streak(w*vec2(.6,1.)+40.,floor(T*3.*sp)+90.,.5*smoothstep(.55,.75,fine));a.rgb=mix(a.rgb,h21(floor(w+px*.35))<.5?vec3(.85):vec3(.85,.05,.10),.65);vec3 c=vec3(.004,.004,.010);c=mix(c,b.rgb*.62,b.a);c=mix(c,a.rgb*.80,a.a);
 if(r.y<-.004){float t=uC.y/-r.y;vec2 p=uC.xz+r.xz*t;vec2 j=(vec2(h11(sl+1.),h11(sl+7.))-.5)*vec2(3.,2.)*step(.6,h11(sl*1.9));float row=floor(p.y*7.);p.x+=(h11(row+tk)-.5)*.5*step(.7,h11(row*3.1+floor(T*4.*sp)));vec2 q=p+j;
  // The floor: magenta running into purple, with pieces of other places laid over it.
  float m=textureLod(uNoise,q*.017,0.).r+.25*(textureLod(uNoise,q*vec2(.05,.6),0.).g-.5);c=mix(vec3(.80,.05,.80),vec3(.40,.02,.62),smoothstep(.44,.62,m));
  float e=(textureLod(uNoise,vec2(q.x*.12,q.y*.5),0.).a-.5)*1.4;if(q.x<-13.+e*2.&&q.y<12.)c=K3*1.1;if(abs(q.x-13.-q.y*.3)<1.2+e)c=K2;
  // A green rise in front of you. It stays in front of you.
  vec2 g0=vec2(uC.x+sin(T*.3)*1.2+(h11(sl*1.7)-.5)*3.*step(.8,h11(sl*2.9)),uC.z+3.2);float R=length((p-g0)*vec2(.62,1.));if(R<9.8+e*.2)c=mix(vec3(.02,.72,.05),vec3(.75,.85,.02),smoothstep(-5.,0.,p.x-uC.x)*smoothstep(3.,0.,p.x-uC.x)*smoothstep(8.6,9.8,R)*.9);if(R<8.1&&p.x<uC.x+e*.1&&p.x>uC.x-6.)c=vec3(.93);
  float n=textureLod(uNoise,q*.05+sl*.11,0.).b;vec4 g=streak(vec2(p.x*26.,p.y*9.),tk,.05+.42*smoothstep(.55,.72,n)+.5*smoothstep(35.,80.,t));c=mix(c,g.rgb*.8,g.a);c=mix(c,vec3(.01),smoothstep(45.,120.,t)*step(h21(floor(px)+tk),.7));}
 o=tone(c*1.15);}`;
const NULL_VS=HEAD+NUL+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;out vec3 vP,vC;flat out float vI;out float vN;
// a: which piece it belongs to. b: how it moves (0 trembles, 1 hangs in the air, 2 stretches). Its middle comes from uM.
uniform vec4 uM[40];
void main(){float T=uC.w,sp=uA.x,am=uA.y,id=float(aM.x);vec3 p=aP,m=uM[aM.x].xyz;float k=floor(T*(.7+1.1*h11(id*3.7))*sp+id*.37),q=fract(T*(.7+1.1*h11(id*3.7))*sp+id*.37),big=step(.70,h11(k*1.31+id*5.));
 vec3 h=vec3(h11(k+id*11.),h11(k*1.7+id*7.),h11(k*2.3+id*3.))-.5;
 // Corners slide to somewhere new, and now and then a whole piece is somewhere else for a moment.
 vec3 v=vec3(h21(aP.xy*3.1+k),h21(aP.yz*2.7+k),h21(aP.zx*2.3+k))-.5,v2=vec3(h21(aP.xy*3.1+k+1.),h21(aP.yz*2.7+k+1.),h21(aP.zx*2.3+k+1.))-.5;float S=uM[aM.x].w;vec3 wob=mix(v,v2,smoothstep(.55,1.,q));
 wob.z*=.04;h.z*=.06;p+=wob*S*.13*am;p+=h*S*.55*big*am;if(aM.y==1u){float a=T*.35*(h11(id)-.5)*2.+big*h.x*2.;p-=m;p.xz=mat2(cos(a),sin(a),-sin(a),cos(a))*p.xz;p+=m;p.y+=sin(T*.6+id*2.)*.35*am;}
 if(aM.y==2u)p.y=max(0.,p.y)*(1.+.35*sin(T*.5+id)+.5*big*h.y);
 vP=p;vC=aC.rgb*aC.rgb;vI=id+k*.13;vN=dot(normalize(aN),normalize(vec3(.5,.35,.6)));gl_Position=uVP*vec4(p,1.);}`;
const NULL_FS=HEAD+NUL+`in vec3 vP,vC;flat in float vI;in float vN;out vec4 o;uniform vec2 uR;
void main(){float T=uC.w,sp=uA.x,tk=floor(T*9.*sp);vec2 s=gl_FragCoord.xy/uR.y;float n=textureLod(uNoise,vP.xy*.09+vP.zy*.07+floor(T*2.*sp)*.13+vI*.21,0.).r,row=floor(vP.y*16.);
 vec3 c=vC*(.80+.20*step(0.,vN));c=mix(c,pick(h11(floor(vI*3.)+row*.13)),step(.93,h11(row*.71+floor(T*5.*sp)+vI)));
 float e=smoothstep(.50,.70,n)+uA.z*.6;vec4 k=streak(vec2(s.x*520.,s.y*380.),tk+floor(vI),.10+.45*e);if(k.a>.5){if(e>.75&&h21(floor(s*vec2(120.,380.))+tk)<.4)discard;float h=h21(floor(s*vec2(90.,380.))+tk);c=h<.42?vec3(.04):h<.62?vec3(.95):mix(c,k.rgb,.92);}o=tone(c*1.15);}`;
// ---------- Level 922 ----------
const STAIR_VS=HEAD+`layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in uvec4 aM;layout(location=4) in vec4 aE;uniform vec4 uB;out vec3 vP,vN;out float vK,vA;flat out int vT,vI; // first step, step angle, rise
void main(){int i=gl_InstanceID+int(uB.x);float a=float(i)*uB.y,c=cos(a),s=sin(a);mat2 r=mat2(c,s,-s,c);vec3 p=aP,n=aN;int t=int(aM.x),m=((i%36)+36)%36;bool hide=t==1&&m%6!=0||t==2&&m%12!=9||t==0&&i<0||t==4&&(i<0||i>35);p.y+=float(i)*uB.z;if(t==3)p.y=max(p.y,0.);if(t==4)p.y=0.;
 p.xz=r*p.xz;n.xz=r*n.xz;vP=p;vN=n;vK=aC.r;vA=float(aM.w)/255.;vT=t;vI=i;gl_Position=hide?vec4(2.,2.,2.,1.):uVP*vec4(p,1.);}`;
const STAIR_FS=HEAD+`in vec3 vP,vN;in float vK,vA;flat in int vT,vI;out vec4 o;uniform vec4 uB;
void main(){vec3 n=normalize(vN),V=uC.xyz-vP;float d=length(V);V/=d;if(dot(n,V)<0.)n=-n;float r=length(vP.xz),a=atan(vP.z,vP.x);
 if(vT==2){float e=1.-vA;o=tone(vec3(1.9)*exp(-d*.02));return;}
 vec2 q=abs(n.y)>.6?vP.xz*.55:vec2(a*r*.55,vP.y*.55);float g=texture(uNoise,q).r,f=texture(uNoise,q*5.3).a,st=textureLod(uNoise,vec2(a*2.1,vP.y*.05),0.).g;
 float k=vK*(.72+.40*g+.22*(f-.5));
 // Boards left their lines in the walls when it was poured, and there are the holes of the ties.
 if(abs(n.y)<.5){float b=vP.y*3.2+.02*sin(a*30.);k*=1.-.26*smoothstep(.07,.0,abs(fract(b)-.5)-.0)*step(4.6,r);k*=.90+.16*h21(vec2(floor(b),floor(a*5.)));vec2 t=vec2(fract(a*5.7296)-.5,fract(vP.y*.8)-.5)*vec2(r/5.7296,1.25);if(r>5.3)k*=1.-.7*smoothstep(.030,.022,length(t));k*=mix(1.,.70,smoothstep(.50,.78,st));}
 else k*=1.-.16*smoothstep(.62,.8,g);
 // Light only comes down the middle.
 float turn=a/uB.y-floor(a/uB.y/36.)*36.,y0=mod(vP.y-turn*uB.z,36.*uB.z);vec3 l=normalize(vec3(-vP.x*.55,2.4,-vP.z*.55));float in_=exp(-max(0.,r-3.1)*.42),dl=max(dot(n,l),0.);
 float li=(abs(n.y)<.5&&r>5.?.19:.055)+dl*(.22+1.35*in_);if(abs(n.y)<.5&&r>5.2&&dot(n.xz,vP.xz)<-.5*r)li=.08+.50*smoothstep(0.,1.5,y0)*smoothstep(6.1,2.2,y0);if(n.y<-.4)li=.05+.16*in_;if(abs(n.y)<.5&&r<3.4&&dot(n.xz,vP.xz)<0.)li+=.55;
 float sl=0.;for(int j=-1;j<2;j++){float ca=(9.35+12.*(floor((a/uB.y-9.)/12.+.5)+float(j)))*uB.y;vec3 w=vec3(cos(ca)*5.6,0.,sin(ca)*5.6);vec2 h=vP.xz-w.xz;float dy=y0-2.0;sl+=.34/(1.+dot(h,h)*1.5+dy*dy*.5);}li+=sl*(r>5.2&&abs(n.y)<.5?.8:max(dot(n,vec3(0,1,0)),.35));
 float c=k*li*vA*1.55;float up=vP.y-uC.y;c=mix(c,2.6,smoothstep(7.,34.,up));c=mix(c,.0,smoothstep(3.,22.,-up)*.97);o=tone(vec3(c));}`;
const STAIR_BG=HEAD+`in vec2 u;out vec4 o;uniform mat4 uV;uniform vec2 uL;void main(){vec3 r=normalize(mat3(uV)*vec3((u*2.-1.)*uL,-1.));o=tone(vec3(r.y>0.?mix(.2,3.4,smoothstep(.55,.98,r.y)):0.));}`;

const flatPoly=(m,pts,c,a,b=0)=>{m.set({c,r:1,a,b,glow:0,surf:0,ao:1}).at();const e=[0,1,2].map(k=>pts[1][k]-pts[0][k]),f=[0,1,2].map(k=>pts[2][k]-pts[0][k]),n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]],i=pts.map(p=>m.vert(p,n));for(let k=1;k<i.length-1;k++)m.i.push(i[0],i[k],i[k+1]);};
// The landscape of the Null Area, as flat pieces set out on a 1500 by 844 picture, each at its own distance from where you arrive.
// Every piece has a number, a middle and a size, so the shader can move it about.
export function nullLand(){const m=new Mesh(),at=[],W=0xf2f2f2,Y=0xf6ec10,M=0xf020e8,B=0x1c18f0,G=0x14e020,D=0xf21826,V=0xb414ee,O=0xff8a10,K=0x060206,MINT=0xd4ffe0,PINK=0xffa6b2;let lay=0,id=-1;
 const pos=([x,y],d)=>[(x-750)*d*.001396,Math.max(0,1.62+(580-y)*d*.001396),25-d+lay*.05];
 const piece=(x,y,d,r)=>{id=at.push([...pos([x,y],d),r])-1;};
 const put=(d,c,b,...p)=>{lay++;const w=p.map(q=>pos(q,d)),o=[0,1,2].map(k=>w.reduce((a,q)=>a+q[k],0)/w.length);for(let k=0;k<w.length;k++)flatPoly(m,[o,w[k],w[(k+1)%w.length]],c,id,b);};
 // The mountain.
 piece(750,350,34,4);put(34,W,0,[750,12],[895,225],[1010,390],[1080,480],[1080,640],[690,690],[470,690],[500,440],[520,350],[650,160]);put(34,PINK,0,[520,350],[600,250],[560,420],[500,520],[470,500]);
 put(34,0xf04a5e,0,[800,205],[895,225],[1010,370],[1080,470],[1080,560],[960,500],[850,440],[790,370]);put(34,0xf05a70,0,[750,85],[795,205],[755,300],[710,235]);put(34,M,0,[850,455],[905,540],[850,640],[725,640],[765,500]);
 piece(700,350,34,2.4);put(34,Y,0,[705,243],[745,310],[818,255],[785,395],[632,462],[553,380],[630,285]);put(34,Y,0,[790,370],[905,430],[960,495],[1090,575],[1090,605],[930,540],[860,440]);put(34,0xf4f08a,0,[755,430],[785,395],[715,640],[680,690]);put(34,Y,0,[525,545],[570,595],[572,645],[500,600]);put(34,Y,0,[650,543],[683,570],[680,612],[628,590]);
 piece(980,600,30,1.2);put(30,W,0,[915,565],[1090,595],[1110,660],[850,660]);put(30,G,0,[915,578],[1000,590],[1000,600],[925,590]);
 // Towers on the left, and what is left of the ones on the right.
 piece(60,300,28,2.6);put(28,W,2,[-160,55],[125,90],[163,120],[178,330],[178,640],[-160,640]);put(27.6,PINK,2,[175,232],[290,242],[305,320],[328,335],[328,640],[145,640],[145,330]);put(27.4,V,2,[108,325],[148,335],[148,480],[108,480]);put(27,G,2,[-200,478],[255,470],[285,640],[-200,640]);
 piece(1450,200,26,2.6);put(26,B,2,[1345,75],[1500,30],[1760,40],[1760,345],[1355,345],[1320,215]);put(25.8,M,2,[1390,345],[1760,345],[1760,660],[1390,660]);put(25.6,D,2,[1220,425],[1395,300],[1480,640],[1225,660]);
 piece(1290,360,25,1.6);put(25,0xf6d020,2,[1220,278],[1355,270],[1362,435],[1218,435]);put(25,0xb8f020,2,[1175,295],[1218,288],[1225,650],[1175,650]);put(24.8,PINK,2,[1195,292],[1220,285],[1220,440],[1195,440]);
 // Torn things in the air.
 piece(380,180,24,1.8);put(24,MINT,1,[250,105],[380,80],[430,100],[455,180],[400,190],[335,280]);put(24,0xa83098,1,[385,103],[432,125],[458,185],[432,210],[430,285],[340,262],[312,208]);put(24,K,1,[370,232],[388,224],[408,240],[402,264],[378,266]);
 piece(430,400,23,1.6);put(23,W,1,[358,290],[390,335],[490,335],[495,292],[515,350],[450,470],[390,500]);put(23,0x5a0c10,1,[378,410],[405,402],[418,420],[405,442],[380,438]);
 piece(1150,60,24,1.8);put(24,0xff1870,1,[1095,0],[1180,-30],[1180,20],[1120,75],[1042,132]);put(24,0xff1870,1,[1180,-30],[1268,-20],[1262,35],[1185,125],[1172,72],[1180,20]);piece(1090,215,23,1.6);put(23,D,1,[1030,162],[1048,212],[1080,275],[1000,243]);put(23,D,1,[1048,212],[1098,212],[1165,155],[1150,275],[1080,275]);
 piece(1080,360,25,1.4);put(25,MINT,1,[1095,280],[1175,295],[1175,550],[1130,530],[1060,450],[1010,350]);put(25,MINT,1,[962,75],[985,165],[1060,205],[975,225]);put(25,MINT,1,[1190,145],[1197,200],[1160,178]);put(24.5,K,1,[1100,370],[1125,362],[1130,390],[1108,398]);
 // Slabs lying about in front.
 piece(250,600,13,1);put(13,V,0,[-200,470],[245,548],[250,690],[-200,690]);put(12.8,M,0,[245,548],[465,503],[522,545],[350,700],[235,710]);put(12.7,B,0,[40,545],[245,580],[245,602],[50,562]);put(12.7,B,0,[0,618],[230,650],[230,668],[0,632]);put(12.6,B,0,[245,552],[300,600],[270,640],[225,632]);put(12.6,0x6a10c0,0,[350,660],[515,552],[505,565],[345,690]);
 piece(1210,620,14,.8);put(14,V,0,[1130,545],[1265,590],[1230,670],[1100,670]);piece(1300,650,12,.8);for(const[x,w]of[[1185,46],[1290,78],[1370,90]])put(12,W,0,[x-w,690],[x-w*.3,612],[x+w,690]);
 // A pipe that is two colours at once.
 piece(1280,650,9,.5);{const l=[[1640,610,13],[1500,590,12],[1370,563,11],[1265,605,9.5],[1215,655,8],[1245,745,6.4],[1290,815,5.3],[1360,900,4.6]].map(([x,y,d])=>{const p=pos([x,y],d);return[p[0],Math.max(.12,p[1]),25-d];});m.set({a:id,b:0,r:1,ao:1}).at().tube(l,.17,8,t=>({c:[255,Math.round(110+125*t),16]}));}
 return{mesh:m,at};}
// One step of the staircase with everything that turns with it: tread, riser, underside, parapet, a strip of the outer wall.
export function stairStep(){const m=new Mesh(),A=Math.PI*2/STAIR.per,H=STAIR.rise,r0=3.2,r1=5.7,D=.46,C=(r,a,y)=>[Math.cos(a)*r,y,Math.sin(a)*r],quad=(p,n,c,t=0,ao=[1,1,1,1])=>{m.set({c,r:1,a:t,b:0,glow:0,surf:0}).at();const i=p.map((q,k)=>m.vert(q,n[k]||n[0],{ao:ao[k]}));m.quad(...i);},up=[[0,1,0]],K=0xa8a8a8;
 for(let j=0;j<2;j++){const a=A*j/2,b=A*(j+1)/2,o=q=>[Math.cos(q),0,Math.sin(q)],i=q=>o(q).map(v=>-v),pair=(f,s=1)=>[f(a).map(v=>v*s),f(b).map(v=>v*s),f(b).map(v=>v*s),f(a).map(v=>v*s)];
  quad([C(r0,a,H),C(r0,b,H),C(r1,b,H),C(r1,a,H)],up,0xb4b4b4,0,j?[.95,1,.75,.6]:[.62,.95,.6,.42]);
  quad([C(r0,a,H-D+H*j/2-H),C(r1,a,H-D+H*j/2-H),C(r1,b,H-D+H*(j+1)/2-H),C(r0,b,H-D+H*(j+1)/2-H)],[[0,-1,0]],0x909090);
  // The floor under the first turn: a piece each.
  quad([C(0,a,0),C(0,b,0),C(r1,b,0),C(r1,a,0)],up,0x9c9c9c,4,[.9,.9,.55,.55]);
  // The parapet, thick, with a wide top.
  const y=q=>H*q/A,p0=-.62,p1=1.06,t=.20;quad([C(r0+t,a,H),C(r0+t,b,H),C(r0+t,b,y(b)+p1-.05),C(r0+t,a,y(a)+p1-.05)],pair(o),K,0,[.45,.45,1,1]);quad([C(r0,a,y(a)+p0),C(r0,b,y(b)+p0),C(r0,b,y(b)+p1-.05),C(r0,a,y(a)+p1-.05)],pair(i),K);quad([C(r0-.05,a,y(a)+p1),C(r0-.05,b,y(b)+p1),C(r0+t+.05,b,y(b)+p1),C(r0+t+.05,a,y(a)+p1)],up,0xc6c6c6);quad([C(r0-.05,a,y(a)+p1-.10),C(r0-.05,b,y(b)+p1-.10),C(r0-.05,b,y(b)+p1),C(r0-.05,a,y(a)+p1)],pair(i),0xbcbcbc);quad([C(r0+t+.05,a,y(a)+p1-.10),C(r0+t+.05,b,y(b)+p1-.10),C(r0+t+.05,b,y(b)+p1),C(r0+t+.05,a,y(a)+p1)],pair(o),0xbcbcbc);
  quad([C(r0,a,y(a)+p0),C(r0,b,y(b)+p0),C(r0+t,b,y(b)+p0),C(r0+t,a,y(a)+p0)],[[0,-1,0]],0x909090);
  const top=H*STAIR.per;quad([C(r1,a,-D-H),C(r1,b,-D-H),C(r1,b,top),C(r1,a,top)],pair(i),K,3);}
 quad([C(r0,0,0),C(r1,0,0),C(r1,0,H),C(r0,0,H)],[[Math.sin(0),0,-1]],0x9c9c9c,0,[.6,.5,1,1]);
 // Ribs up the wall, and a slot of light between some of them.
 m.set({c:0x989898,a:1,b:0,r:1,ao:1}).at(ry(-A*.5),mv(5.60,H*STAIR.per/2,0)).box(0,0,0,.30,H*STAIR.per+.02,.34,.012);
 m.set({c:0x808080,a:2}).at(ry(-A*.35),mv(5.695,2.05,0)).box(0,0,0,.03,1.5,.13,.001);
 return m;}

export function createScenes({gl,program,model,door,count}){let S=null;const prog=(vs,fs)=>{const p=program(vs,fs);p.ready();return p;},made={};
 const T=(...ms)=>{const o=ms.reduce((a,b)=>{const r=[];for(let c=0;c<4;c++)for(let i=0;i<3;i++)r[c*3+i]=a[i]*b[c*3]+a[3+i]*b[c*3+1]+a[6+i]*b[c*3+2]+(c===3?a[9+i]:0);return r;});return new Float32Array([o[0],o[1],o[2],0,o[3],o[4],o[5],0,o[6],o[7],o[8],0,o[9],o[10],o[11],1]);};
 const make={exit:()=>({bg:prog(BG_VS,FIELD_BG),grass:prog(GRASS_VS,GRASS_FS),thing:prog(THING_VS,THING_FS),door:model(door)}),
  null:()=>{const l=nullLand(),M=new Float32Array(160);l.at.forEach((q,i)=>M.set(q,i*4));return{bg:prog(BG_VS,NULL_BG),land:prog(NULL_VS,NULL_FS),m:model(l.mesh.pack()),M};},
  stairs:()=>{const t=new Mesh();torchBody(t,0);return{bg:prog(BG_VS,STAIR_BG),st:prog(STAIR_VS,STAIR_FS),thing:prog(THING_VS,THING_FS),m:model(stairStep().pack()),torch:model(t.pack())};}};
 const draw=(p,n=1)=>{gl.bindVertexArray(p.vao);gl.drawElementsInstanced(gl.TRIANGLES,p.count,p.type,0,n);count(1,p.count/3*n);};
 return{prepare(k){made[k]??=make[k]();},
  // f: the Film; vp, view: camera; lens: half the picture at distance 1; size: pixels; blades: how much grass.
  draw(f,{vp,view,lens,size,blades,full}){this.prepare(f.k);const s=made[f.k],pos=f.view.pos,set=(p,A)=>{gl.useProgram(p.p);const u=p.u;if(u.uVP)gl.uniformMatrix4fv(u.uVP,false,vp);if(u.uV)gl.uniformMatrix4fv(u.uV,false,view);if(u.uL)gl.uniform2f(u.uL,...lens);if(u.uC)gl.uniform4f(u.uC,...pos,f.t);if(u.uA)gl.uniform4f(u.uA,...A);if(u.uR)gl.uniform2f(u.uR,...size);return u;};
   const A=f.k==='null'?[f.calm?.3:1,f.calm?.35:1,Math.max(0,f.glitch-.4),0]:[0,0,0,0];set(s.bg,A);gl.disable(gl.DEPTH_TEST);full();count(1,1);gl.enable(gl.DEPTH_TEST);
   if(f.k==='exit'){if(f.door){const u=set(s.thing,[f.t>16.2&&(f.t*7%1<.5||f.t>17.2)?0:1,0,0,0]);gl.uniformMatrix4fv(u.uW,false,T(mv(4.6,-.03,-1.35),ry(-Math.PI/2+.30)));draw(s.door);}const u=set(s.grass,A);gl.uniform4f(u.uG,blades,17,f.t<12.4?.95:.42,blades*.012);gl.bindVertexArray(full.vao);gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,7,blades);count(1,blades*5);}
   else if(f.k==='null'){const u=set(s.land,A);gl.uniform4fv(u.uM,s.M);draw(s.m);}
   else{const u=set(s.st,A),first=Math.max(-STAIR.per,Math.floor(f.n)-90);gl.uniform4f(u.uB,first,Math.PI*2/STAIR.per,STAIR.rise,0);draw(s.m,420);
    const w=set(s.thing,[0,1,0,0]);for(const n of[0,TURNS*STAIR.per]){const a=(STAIR.mark+n)*Math.PI*2/STAIR.per;gl.uniformMatrix4fv(w.uW,false,T(mv(Math.cos(a)*4.55,(Math.floor(STAIR.mark+n)+1)*STAIR.rise+.029,Math.sin(a)*4.55),ry(-a+.5)));draw(s.torch);}}}};}
