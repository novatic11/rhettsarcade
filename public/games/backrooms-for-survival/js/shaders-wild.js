// GLSL for the tree of levels: eighteen more materials, skies, water, and a themed version of the world shader.
// Only compiled when the first of those levels is opened, so Levels 0 to 2 cost what they always did.
import {HEAD,LIGHT,GEN,ALB_FS,NRM_FS,WORLD_VS} from './shaders.js';
// Layer in the material array and repeats per metre share one number: layer + repeats*.9.
export const THEME=`
layout(std140) uniform Theme{vec4 tZ[12];vec4 tFog;vec4 tPanel;vec4 tProbe;vec4 tMisc;vec4 tSky;vec4 tWater;vec4 tAvg[12];};
uniform usampler2D uKind;
#define SKY tPanel.w
#define GLOSS tMisc.x
#define HIGH tMisc.y
#define FAR tSky.w
`;
const FOG=[`mix(LAB?`,'WILDFOG('];
export const LIGHTW=THEME+LIGHT.replace('return mix(vec3(dot(v,vec3(.3,.6,.1))),v,.55);','return mix(vec3(dot(v,vec3(.3,.6,.1))),v,.92);')
 .replace(/col=mix\(LAB\?.*?;col\*=uMisc\.z;/s,'col=mix(tFog.rgb*(SKY>.5?1.:POWER*.9+.1),col,exp(-d*tFog.w));col*=uMisc.z;')+
`
vec2 lmAt(vec2 p){vec2 s=vec2(textureSize(uLM,0));float f=s.x*.5;return clamp(p*f*4./float(textureSize(uKind,0).x),vec2(.5),vec2(f-.5))/s;}
`;
// ---------- skies ----------
export const SKYF=`
vec3 skyAt(vec3 rd){float up=max(rd.y,0.);vec3 hz=tFog.rgb,c=hz;vec2 q=rd.xz/(up+.16);
 if(SKY<1.5){float n=texture(uNoise,q*.05+TIME*.0009).r*.65+texture(uNoise,q*.17-TIME*.0007).g*.35;c=mix(hz*1.25,tSky.rgb,smoothstep(0.,.5,up));c*=.55+1.0*smoothstep(.25,.8,n);c+=vec3(.10,.055,.022)*exp(-up*9.);}
 else if(SKY<2.5){float n=texture(uNoise,q*.06+TIME*.0011).r*.6+texture(uNoise,q*.19+TIME*.0016).g*.4;c=mix(hz,tSky.rgb*(.72+.62*n),smoothstep(0.,.30,up));}
 else if(SKY<3.5){float n=texture(uNoise,q*.04+TIME*.0008).r*.6+texture(uNoise,q*.13-TIME*.001).g*.4;c=mix(hz,tSky.rgb*(.18+1.1*smoothstep(.35,.85,n)),smoothstep(-.02,.45,up));}
 else if(SKY>5.5){vec2 g=vec2(atan(rd.z,rd.x)*46.,rd.y*52.);vec2 i=floor(g),f=fract(g)-.5;float h1=fract(sin(dot(i,vec2(12.98,78.2)))*43758.5),h2=fract(h1*91.7);c=vec3(.75,.85,1.)*smoothstep(.16,.0,length(f-.3*vec2(cos(h2*6.28),sin(h2*6.28))))*step(.80,h1)*(.35+1.2*h2);c+=vec3(.05,.045,.07)*smoothstep(.45,.9,texture(uNoise,vec2(g.x*.004,rd.y*.4+g.x*.002)).r);
  // A pale planet, lit from one side, with weather on it.
  vec3 pd=normalize(vec3(-.55,.40,-.73));float q=dot(rd,pd);if(q>.955){vec3 e=normalize(cross(pd,vec3(0,1,0))),w=cross(e,pd);vec2 s=vec2(dot(rd,e),dot(rd,w))/.2965;float r=dot(s,s);if(r<1.){float z=sqrt(1.-r),n=texture(uNoise,s*.23/(z*.5+.6)+TIME*.0004).r*.6+texture(uNoise,s*.7/(z*.5+.6)).g*.4;c=mix(vec3(.10,.22,.42),vec3(.85,.88,.86),smoothstep(.46,.68,n))*max(.012,dot(vec3(s,z),normalize(vec3(.75,.35,.45))));}}}
 else if(SKY<4.5){float n=texture(uNoise,q*.05+TIME*.0009).r*.6+texture(uNoise,q*.16).g*.4;c=mix(hz,tSky.rgb*(.80+.45*n),smoothstep(.0,.6,up));
  // Towers a long way off, going up into the haze.
  float a=atan(rd.z,rd.x)*9.55;for(int k=0;k<2;k++){float w=k==0?1.:1.7,i=floor(a*w+float(k)*.4),h=.12+.62*h11(i*1.7+float(k)*31.)*h11(i+5.);float e=up/max(length(rd.xz),.01);if(e<h)c=mix(c,hz*(k==0?.90:.80)*(.93+.07*step(.5,fract(e*46.))),smoothstep(h,h*.35,e)*.8);}}
 else{float n=texture(uNoise,q*.05+TIME*.002).r;c=mix(hz,tSky.rgb*(.86+.3*n),smoothstep(0.,.5,up));}
 return c;}
`;
export const SKY_FS=HEAD+LIGHTW+SKYF+`in vec2 u;out vec4 o;uniform mat4 uView;uniform vec3 uLens;
void main(){gP=1.;vec3 rd=normalize(mat3(uView)*vec3((u*2.-1.)*uLens.xy,-1.));o=shade(skyAt(rd),0.);}`;
export const SKY_VS=`#version 300 es
out vec2 u;void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);u=p*.5+.5;gl_Position=vec4(p,1,1);}`;
// ---------- the world ----------
export const WILD_VS=WORLD_VS.replace('out vec3 vP;','uniform vec2 uLift;out vec2 vN2;out vec3 vP;').replace('{vP=aP;','{vP=aP;if(uLift.x>0.)vP.y=uLift.x*float(aM.z)+.02*sin(aP.x*2.3+TIME*5.)*float(aM.z)-.012;float an=(float(aM.w)-1.)/254.*6.28318;vN2=aM.w>0u?vec2(cos(an),sin(an)):vec2(0);').replace(/vec4\(aP,1\.\)/g,'vec4(vP,1.)');
export const WILD_FS=HEAD+LIGHTW+SKYF+`
in vec3 vP;in vec2 vL;in vec2 vU;in vec2 vN2;flat in uvec3 vM;out vec4 o;
uniform sampler2D uSoft,uShore;vec2 gU,gX,gY;
uniform sampler2DArray uAlb,uNrm;uniform usampler2D uZone,uMap,uPanels;uniform sampler2D uWet;uniform vec2 uLift;
const vec3 NR[6]=vec3[6](vec3(1,0,0),vec3(-1,0,0),vec3(0,0,1),vec3(0,0,-1),vec3(0,1,0),vec3(0,-1,0));
vec3 lmFloor(vec2 p,float c,uint z){vec2 u=lmAt(p)+vec2(c*.5,0);return dec(texture(uLM,u).rgb)*POWER+dec(texture(uLF,u).rrr)*uFl[z].rgb;}
vec3 panel(uint id){return id==1u?tPanel.rgb*POWER:uFl[id-1u].rgb*4.4;}
uint kind(vec2 p){return texelFetch(uKind,clamp(ivec2(p*4.),ivec2(0),textureSize(uKind,0)-1),0).r;}
bool dry(vec2 p){return textureLod(uShore,p*4./vec2(textureSize(uShore,0)),0.).r<.5;}
uint fz(vec2 p){return texelFetch(uZone,clamp(ivec2(p),ivec2(0),textureSize(uZone,0)-1),0).r;}
// Reflections trace the real map, open sky included. SOFT: a polished floor, where lamps blur into their neighbours.
float SOFT=0.;
vec3 mirror(vec3 ro,vec3 rd){
 rd.y=max(rd.y,.02);vec2 p=ro.xz*4.,d=rd.xz*4.,s=sign(d),iv=1./max(abs(d),vec2(1e-5));ivec2 c=ivec2(p);vec2 t=(vec2(c)+max(s,0.)-p)*s*iv;float q=0.,te=(2.8+.8*float(texelFetch(uMap,clamp(c,ivec2(0),textureSize(uMap,0)-1),0).r>>4u)-ro.y)/rd.y;bool wall=false;
#ifdef REFLECT
 for(int i=0;i<72;i++){float nx=min(t.x,t.y);if(nx>te)break;q=nx;if(t.x<t.y){t.x+=iv.x;c.x+=int(s.x);}else{t.y+=iv.y;c.y+=int(s.y);}
  uint k=texelFetch(uMap,c,0).r;float y=ro.y+rd.y*q,ht=2.8+.8*float(k>>4u);k&=15u;if(k==1u||y>ht||(k==2u&&y>2.2)||(k==3u&&y<1.05)){wall=true;break;}te=(ht-ro.y)/rd.y;}
#else
 q=te;
#endif
 vec3 col;vec2 h;if(wall){h=ro.xz+rd.xz*(q-.12);col=lmFloor(h,0.,fz(h))*tAvg[int(kind(h)&3u)*3].rgb;}
 else{h=ro.xz+rd.xz*te;uint k=kind(h);if(SKY>.5&&(k&4u)==0u)return skyAt(rd);ivec2 g=clamp(ivec2(h/.6),ivec2(0),textureSize(uPanels,0)-1);uint id=texelFetch(uPanels,g,0).r;col=lmFloor(h,1.,fz(h))*tAvg[int(k&3u)*3+2].rgb;if(SOFT>.5){vec2 f=fract(h/.6);vec3 wx=vec3(.5*(1.-f.x)*(1.-f.x),.75-(f.x-.5)*(f.x-.5),.5*f.x*f.x),wy=vec3(.5*(1.-f.y)*(1.-f.y),.75-(f.y-.5)*(f.y-.5),.5*f.y*f.y);for(int e=0;e<9;e++){ivec2 o=ivec2(e%3,e/3);uint n=texelFetch(uPanels,clamp(g+o-1,ivec2(0),textureSize(uPanels,0)-1),0).r;if(n>0u&&n<255u)col+=panel(n)*wx[o.x]*wy[o.y];}}
  else if(id>0u&&id<255u){vec2 f=abs(fract(h/.6)-.5);col=mix(col,panel(id),smoothstep(.5,.44,f.y));}q=te;}
 return mix(tFog.rgb*(SKY>.5?1.:POWER*.9+.1),col,exp(-q*tFog.w));}
// A material layer at a point. Gradients come from the surface, so the edge between two materials stays clean.
void layer(vec4 z,vec2 u,out vec4 A,out vec4 Q){float l=floor(z.w),s=(z.w-l)/.9;vec2 a=gX*s,b=gY*s;A=textureGrad(uAlb,vec3(u*s,l),a,b);Q=textureGrad(uNrm,vec3(u*s,l),a,b);A.rgb*=z.rgb;}
float swell(vec2 p){float t=TIME;return sin(p.x*.31+t*.7)*.35+sin(p.y*.23-t*.5+p.x*.11)*.35+sin((p.x+p.y)*.9+t*1.3)*.08;}
// Water you look down into: ripples on top, tiles or darkness underneath.
vec3 water(vec3 P,vec3 V,float dist,float lift){uint z0=fz(P.xz);vec3 irr=lmFloor(P.xz,0.,z0);bool sea=SKY>2.5&&SKY<3.5,mud=!sea&&SKY<.5&&tWater.g<.1;vec2 f=mud?vec2(0,TIME*.9):vec2(0);
 float A=sea?.75:mud?.9:.30,fade=smoothstep(60.,6.,dist);vec4 a=texture(uNoise,P.xz*(sea?.055:.16)+vec2(TIME*.013,TIME*.009)+f*.12),b=texture(uNoise,P.xz*(sea?.17:.41)+vec2(-TIME*.017,TIME*.012)+f*.2);vec2 rp=((a.rg-.5)*.55+(b.gb-.5)*.45)*A*(.25+.75*fade);
 if(sea){float e=.5;rp+=vec2(swell(P.xz+vec2(e,0))-swell(P.xz-vec2(e,0)),swell(P.xz+vec2(0,e))-swell(P.xz-vec2(0,e)))*(.16+.5*HIGH);}
 vec3 n=normalize(vec3(-rp.x,1.,-rp.y));float fr=.02+.98*pow(1.-max(dot(n,V),0.),5.);vec3 R=reflect(-V,n);R.y=abs(R.y);vec3 rf=dist<34.||sea?(sea?skyAt(R):mirror(P+vec3(0,.02,0),R)):irr*.5,under;
 if(sea){under=tWater.rgb*(.5+.8*texture(uNoise,P.xz*.02).r)+irr*vec3(.05,.09,.08);
  // Something very large goes round under the pier, a row of pale lights along its side.
  float w=TIME*.045;vec2 c=vec2(textureSize(uZone,0))*.5+vec2(47.*cos(w),46.*sin(w)),dr=vec2(-sin(w),cos(w)),k=P.xz-c-rp*1.2;vec2 e=vec2(dot(k,dr),dot(k,vec2(dr.y,-dr.x)));e.y+=sin(e.x*.22-TIME*.6)*1.1*smoothstep(8.,-14.,e.x);float wd=4.2*smoothstep(-17.,4.,e.x)*smoothstep(15.,6.,e.x)+.25,bd=smoothstep(wd,wd*.55,abs(e.y))*step(abs(e.x),16.);
  under*=1.-.85*bd;vec2 g=vec2(fract(e.x*.8)-.5,abs(e.y)-wd*.45);under+=vec3(.10,.42,.40)*exp(-dot(g,g)*26.)*step(abs(e.x),12.)*(.55+.45*sin(TIME*.8+floor(e.x*.8)));vec2 ey=vec2(e.x-9.5,abs(e.y)-2.1);under+=vec3(.5,.62,.40)*smoothstep(.62,.5,length(ey))*smoothstep(.10,.16,abs(ey.y)+.02)*.5;
 }else if(mud){under=(tWater.rgb*2.2+vec3(.02,.022,.012)*b.r)*irr*1.6;float foam=smoothstep(.60,.78,a.b*.6+b.a*.5);under+=vec3(.38,.40,.30)*irr*foam*(lift>0.?.9:.25);}
 else{vec3 rd=refract(-V,n,.75);float D=textureLod(uShore,P.xz*4./vec2(textureSize(uShore,0)),0.).g>.5?.40:1.35;vec2 p=P.xz;float tb=D/max(-rd.y,.2),t=0.;bool side=false;for(int i=0;i<14;i++){t+=tb/14.;if(dry(P.xz+rd.xz*t)){side=true;break;}}t=min(t,tb);vec3 h=P+rd*t;vec4 zt=tZ[int(kind(P.xz)&3u)*3+1];float s=(zt.w-floor(zt.w))/.9;vec2 uv=side?vec2(abs(rd.x)>abs(rd.z)?h.z:h.x,h.y):h.xz;vec3 al=textureLod(uAlb,vec3(uv*s,floor(zt.w)),log2(max(dist,1.)*1.6)).rgb*zt.rgb;
  float ca=pow(1.-abs(texture(uNoise,h.xz*.23+TIME*.021).r-texture(uNoise,h.xz*.27-TIME*.017+.4).g),9.);under=al*irr*(.72+ca*.75)*exp(-t*vec3(.62,.13,.10))+tWater.rgb*irr*.22*(1.-exp(-t*.6));}
 vec3 col=mix(under,rf,min(fr,.92))+torch(P,n,V,.10,vec3(.02),.05);
 if(sea){float cr=smoothstep(.60,.92,swell(P.xz)+a.r*.7)*(.15+1.2*HIGH)*fade;col+=vec3(.22,.27,.27)*cr*b.b*(irr*2.+tSky.rgb);}return col;}
void main(){
 gP=uFD.w;vec3 V=uCam.xyz-vP;float dist=length(V);V/=dist;uint mat=vM.y;vec3 N=NR[vM.x];gU=vU;gX=dFdx(vU);gY=dFdy(vU);bool round_=mat!=5u&&vM.x<4u&&dot(vN2,vN2)>.1;
 if(round_){N=normalize(vec3(vN2.x,0.,vN2.y));vec3 px=dFdx(vP),py=dFdy(vP);bool X=abs(N.x)>abs(N.z);gU=vec2(X?vP.z:vP.x,vP.y);gX=vec2(X?px.z:px.x,px.y);gY=vec2(X?py.z:py.x,py.y);}
 if(uLift.x>0.){o=shade(water(vP,V,dist,1.),dist);return;}
 if(mat==5u){vec2 u=vL*65535./60000.,e=min(u,1.-u)*vec2(1.2,.6);float edge=min(e.x,e.y);uint id=vM.z;float tube=exp(-pow((abs(u.y-.5)-.22)*9.,2.)),ends=smoothstep(0.,.10,min(u.x,1.-u.x));vec2 pr=abs(fract(vP.xz*62.)-.5);float lens=mix(1.,.82+.36*(pr.x+pr.y),exp(-dist*.35));
  vec3 lit=id==255u?vec3(0):panel(id),amb=lmFloor(vP.xz,1.,fz(vP.xz)),ch=lmFloor(vP.xz,0.,fz(vP.xz));if(id==1u){float l=dot(ch,vec3(.3,.6,.1));if(l>.002)lit*=mix(vec3(1),ch/l,.8);}
  vec3 c=lit*(.62+.75*tube*ends)*lens*smoothstep(.02,.05,edge)+amb*(id==255u?vec3(.42,.41,.38)*(1.-.35*tube)*lens:vec3(.5));if(edge<.022)c=amb*vec3(.72,.71,.66)*(edge<.004?.35:1.)+lit*.05;c+=torch(vP,N,V,.35,vec3(.55),.05);o=shade(c,dist);return;}
 uint kd=kind(vP.xz+N.xz*.1),w=mat==1u?1u:mat==2u?2u:0u;if(mat==1u||mat==2u){vec2 e=vP.xz*4./vec2(textureSize(uSoft,0));vec4 q=textureLod(uSoft,e,0.);uint b=q.r>=q.g?0u:1u;float t=max(q.r,q.g);if(q.b>t){b=2u;t=q.b;}if(q.a>t)b=3u;kd=(kd&~11u)|b|(textureLod(uShore,e,0.).r>=.5?8u:0u);}int zi=int(kd&3u);
 // Nothing there: cloud, a long way down, and the edge of whatever is being stood on.
 if(mat==1u&&(kd&8u)!=0u&&tWater.a>1.5){vec2 k=V.xz/max(V.y,.05);
  // A crack in rock: the far wall of it, going down into the dark.
  if(SKY>5.5){float h0=0.,h=0.;bool hit=false;for(int i=1;i<33;i++){h=float(i*i)*.012;if(dry(vP.xz-k*h)){hit=true;break;}h0=h;}
   if(hit){for(int i=0;i<7;i++){float m=(h0+h)*.5;if(dry(vP.xz-k*m))h=m;else h0=m;}vec2 q=vP.xz-k*h;float s=(q.x+q.y)*.7,a=textureLod(uNoise,vec2(s,h*.55)*.33,0.).r,b=textureLod(uNoise,vec2(s*1.7,h*.9+a*.3)*.9,0.).g,c=smoothstep(.02,.10,abs(textureLod(uNoise,vec2(s*.8,h*.35+.3)*.21,0.).g-.5));
    vec3 l=lmFloor(q,0.,fz(q))*(.30+.5*exp(-h*3.))+torch(vec3(q.x,-h,q.y),normalize(vec3(k.x,.25,k.y)+1e-4),V,.95,vec3(.02),0.);o=shade(vec3(.40,.40,.42)*(.25+.85*a)*(.55+.8*b)*(.55+.45*c)*l*exp(-h*.75),dist);return;}
   o=shade(vec3(.0008,.001,.0016),dist);return;}
for(int i=1;i<7;i++)if(dry(vP.xz-k*float(i)*.09)){o=shade(vec3(.30,.13,.08)*(lmFloor(vP.xz-k*float(i)*.1,0.,fz(vP.xz))+tSky.rgb*.4)*(1.15-.12*float(i)),dist);return;}
  vec2 q=vP.xz-k*46.;float c=texture(uNoise,q*.0052+TIME*.0009).r*.6+texture(uNoise,q*.017-TIME*.0016).g*.4;vec3 d=mix(tWater.rgb,tSky.rgb*.62,smoothstep(.40,.66,c));o=vec4(shade(mix(d,tFog.rgb,smoothstep(70.,420.,length(k)*46.)),0.).rgb,1.);return;}
 if(mat==1u&&(kd&8u)!=0u&&tWater.a>.5){o=shade(water(vP,V,dist,0.),dist);return;}
 if(mat==3u&&vM.x>3u)kd=kind(vP.xz);
 vec4 A,Q;vec2 uv=gU;layer(tZ[int(kd&3u)*3+int(w)],uv,A,Q);vec4 m1=texture(uNoise,gU*.071),m2=texture(uNoise,gU*.31+.37);vec3 alb=A.rgb;float ao=Q.b,rough=Q.a,id=tAvg[int(kd&3u)*3+int(w)].w;
 bool skirt=mat==3u&&vM.x<4u;if(skirt){alb=tAvg[zi*3].rgb*vec3(.42);Q=vec4(.5,.5,1.,.45);ao=1.;rough=.45;}
 vec2 nt=(Q.rg*2.-1.)*uMisc.w;vec3 T=vM.x<2u?vec3(0,0,1):vec3(1,0,0);if(round_){T=abs(N.x)>abs(N.z)?vec3(0,0,1):vec3(1,0,0);T=normalize(T-N*dot(T,N));}vec3 B=vM.x<4u?vec3(0,1,0):vec3(0,0,1),n=normalize(N+T*nt.x+B*nt.y);
 uint z=fz(vP.xz);vec3 irr=dec(texture(uLM,vL).rgb)*POWER+dec(texture(uLF,vL).rrr)*uFl[z].rgb;
 // Age: a little unevenness everywhere, damp low down, soot high up. Living things and new places skip it.
 bool soft=id==15.||id==17.||id==21.||id==14.,clean=id==13.||id==19.||id==11.||id==24.;alb*=.88+.22*m1.r;
 if(mat==0u&&!soft&&!clean){float run=texture(uNoise,vec2(gU.x*.5,gU.y*.05)).g,low=smoothstep(.8,0.,vP.y);alb*=mix(vec3(1),vec3(.62,.56,.48),smoothstep(.56,.82,m1.g+.2*(run-.5)+.14*low)*.6);alb*=mix(vec3(1),vec3(.74,.70,.64),low*(.3+.5*m2.g));}
 if(mat==1u&&!soft&&!clean)alb*=mix(vec3(1),vec3(.58,.53,.47),smoothstep(.58,.78,m1.g+.18*(m2.r-.5))*.6);
 if(id==20.){ // windows of the city: a few lit, all reflecting the haze
  vec2 q=vec2(vU.x/3.2*2.,vU.y/3.2),c=floor(q),f=fract(q);if(abs(f.x-.5)<.33&&abs(f.y-.52)<.30){float r=h21(c+float(vM.x)*17.);vec3 R=reflect(-V,normalize(N+vec3(r-.5,.0,h11(r*9.)-.5)*.05));R.y=abs(R.y)+.05;alb=vec3(.03);rough=.1;irr*=.5;float fr2=.10+.6*pow(1.-max(dot(N,V),0.),4.);vec3 g=skyAt(normalize(R))*fr2;if(r>.90)g+=vec3(1.,.72,.38)*.55*(.7+.3*h21(floor(q*vec2(5.,4.))));o=shade(alb*irr+g+torch(vP,N,V,.2,alb,.05),dist);return;}}
 if(id==16.&&SKY>.5){vec2 r=fract((vP.xz-6.)/28.)*28.;float a=SKY>3.5?min(r.x,28.-r.x):SKY<1.5?min(abs(mod(vP.z-16.5,32.)-16.),abs(mod(vP.x-24.,48.)-24.)):9.,al=SKY>3.5?(min(r.x,28.-r.x)<min(r.y,28.-r.y)?vP.z:vP.x):abs(mod(vP.x-24.,48.)-24.)<a+.01?vP.z:vP.x;a=SKY>3.5?min(a,min(r.y,28.-r.y)):a;float l=smoothstep(.075,.06,a)*step(.5,fract(al*.25))*smoothstep(.74,.45,m2.r*.6+m1.g*.4);alb=mix(alb,vec3(.55,.52,.44),l*.8);}
 float wet=0.;if(mat==1u){float k=texture(uWet,vP.xz/float(textureSize(uZone,0).x)).r;if(k>.01){float q=k*1.15+(m1.b-.5)*1.1+(m2.b-.5)*.22;wet=smoothstep(.64,.72,q);alb*=mix(vec3(1),vec3(.42,.38,.33),smoothstep(.30,.62,q));}irr*=mix(1.,clamp(dot(n,normalize(vec3(.35,1,.2)))/.92,.5,1.4),.8);}
 else if(vM.x<4u){vec3 L=normalize(N*.62+vec3(0,SKY>.5?.7:.6,0));irr*=clamp(dot(n,L)/.68,.35,1.6);}
 vec3 c=alb*irr*ao+torch(vP,normalize(mix(N,n,smoothstep(.02,.45,dot(N,normalize(uFP.xyz-vP))))),V,rough,alb,.035)*tProbe.w;
 if(mat==0u&&SKY>.5&&vP.y>2.85&&(id==15.||id==21.))c*=.9+.3*smoothstep(2.8,3.5,vP.y);
 float gl=mat==1u&&(id==19.||id==9.||id==5.||id==8.||id==13.)?GLOSS*(id==9.?.45:id==8.?.6:1.):0.;
 if(gl>0.&&dist<28.&&wet<1.){vec3 wn=normalize(vec3((m2.r-.5)*.006+n.x*.02,1.,(m2.g-.5)*.006+n.z*.02));float fr=.045+.75*pow(1.-max(dot(wn,V),0.),5.);SOFT=1.;c+=min(mirror(vP+vec3(0,.01,0),reflect(-V,wn)),vec3(3.))*fr*gl*.8*smoothstep(28.,17.,dist)*(1.-rough*.5);SOFT=0.;}
 if(wet>0.){vec2 rp=(texture(uNoise,vP.xz*.35+TIME*.006).rg-.5)*.012,k=vP.xz-uDrip.xy;float r=length(k),age=uDrip.z;if(r<2.4&&age>0.){float f=r-age*.75;rp+=k/max(r,.01)*sin(f*46.)*exp(-f*f*26.)*exp(-age*1.5)*.10;}
  vec3 wn=normalize(vec3(rp.x,1,rp.y));float fr=.035+.965*pow(1.-max(dot(wn,V),0.),5.);c=mix(c,alb*irr*.55+mirror(vP+vec3(0,.01,0),reflect(-V,wn))*fr*1.25+torch(vP,wn,V,.09,vec3(0),.05),wet);}
 // The tide washes over the low planks; the flood leaves the channel shining.
 o=shade(c,dist);}
`;
// ---------- materials ----------
const HGT=`
vec3 bk(vec2 p,float nx,float ny){vec2 q=vec2(p.x*nx+.5*mod(floor(p.y*ny),2.),p.y*ny),f=fract(q),i=mod(floor(q),vec2(nx,ny));return vec3(min(min(f.x,1.-f.x)/nx,min(f.y,1.-f.y)/ny),h(i+3.),h(i+41.));}
vec4 plank(vec2 p,float n){float b=floor(p.x*n),f=fract(p.x*n),e=fract(p.y+h(vec2(b,3.))),s=min(min(f,1.-f)/n,min(e,1.-e));float id=h(vec2(b,p.y+h(vec2(b,3.))>=1.?9.:5.));float g=fb(vec2(p.x*n*9.,p.y*5.)+b*1.7,5.);vec2 k=vec2(f-.3-.4*id,(e-.25-.5*h(vec2(b,8.)))*7.);float kn=length(k);g=mix(g,.5+.5*sin(kn*34.),smoothstep(.34,.10,kn)*step(.45,id)*.55);return vec4(s,id,g,kn+step(id,.45)*9.);}
// Leaf litter: overlapping little ovals, highest wins. Returns height and a random number.
vec2 leaf(vec2 p,float n,float len){vec2 i=floor(p*n),f=fract(p*n);float b=0.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++)for(int k=0;k<2;k++){vec2 g=vec2(x,y),c=mod(i+g,n)+float(k)*97.;vec2 q=g+vec2(h(c),h(c+31.))-f;float a=h(c+77.)*6.28;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;float d=length(q*vec2(1.,len)),z=(1.-smoothstep(.0,.62,d))*(.55+.45*h(c+7.));z-=.10*smoothstep(.05,.0,abs(q.y));if(z>b){b=z;id=h(c+53.);}}return vec2(b,id);}
float vine(vec2 p){vec2 q=abs(fract(p*3.)-.5);float a=length(q-vec2(.0,.0)),m=smoothstep(.03,.0,abs(a-.33-.05*cos(atan(q.y,q.x)*8.)));m=max(m,smoothstep(.19,.16,length(q*vec2(1.6,.9)))*(.6+.4*smoothstep(.02,.05,abs(q.x))));m=max(m,smoothstep(.11,.09,length(q-vec2(.5,.5))));m=max(m,smoothstep(.05,.03,length(q-vec2(.5,.0))));m=max(m,smoothstep(.05,.03,length(q-vec2(.0,.5))));return m;}
float squig(vec2 p,float k){vec2 i=floor(p),f=fract(p)-.5;float r=h(mod(i,8.)+k);if(r<.35)return 0.;float a=r*40.;f=mat2(cos(a),sin(a),-sin(a),cos(a))*f;float d=r<.6?abs(f.y-.07*sin(f.x*24.))+step(.33,abs(f.x)):r<.8?abs(length(f)-.2):abs(max(abs(f.x)*1.73+f.y,-f.y*2.)-.26)*.5;return smoothstep(.045,.02,d);}
float strand(vec2 p,float n){float m=0.;for(int k=0;k<4;k++){float fk=float(k),x=p.x*n+fk*.27+.35*sin(p.y*6.283*(1.+mod(fk,2.))+fk*2.),i=mod(floor(x),n),f=fract(x)-.5;m=max(m,(1.-smoothstep(.05,.45,abs(f)))*(.4+.6*h(vec2(i,fk))));}return m;}
float ears(vec2 p){float m=0.;for(int k=0;k<3;k++){float fk=float(k),x=p.x*14.+fk*.33,i=mod(floor(x),14.),y=fract(p.y+h(vec2(i,fk+20.)))*1.;vec2 q=vec2(fract(x)-.5,(y-.5)*5.5);float d=length(q*vec2(2.2,1.));m=max(m,smoothstep(1.,.5,d)*(.7+.3*abs(sin(y*90.+abs(q.x)*8.))));}return m;}
float hgt1(vec2 p){
 if(uL==9){vec4 k=plank(p,8.);return smoothstep(0.,.0035,k.x)*.0032+k.z*.0012;}
 if(uL==10)return vine(p)*.0009+fb(p*70.,70.)*.0006;
 if(uL==11){vec2 c=cell(p*150.,150.);return (1.-c.x)*.004;}
 if(uL==12){vec3 k=bk(p,5.,16.);return smoothstep(.0012,.006,k.x+.002*(vn(p*90.,90.)-.5))*.007+fb(p*60.,60.)*.0022+k.y*.0012;}
 if(uL==13){vec2 q=fract(p*8.),i=mod(floor(p*8.),8.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))/8.;return smoothstep(.0008,.0032,e)*.0016+(h(i)-.5)*.0009*(q.x-.5)+(h(i+9.)-.5)*.0009*(q.y-.5);}
 if(uL==14){float a=fb(p*4.,4.),r=1.-abs(fb(p*7.+3.,7.)*2.-1.);vec2 c=cell(p*6.,6.);return a*.22+r*.10+c.x*.06+fb(p*40.,40.)*.022;}
 if(uL==15)return leaf(p,17.,1.5).x*.030+fb(p*7.,7.)*.03;
 if(uL==16)return fb(p*110.,110.)*.0055-smoothstep(.014,.0,abs(vn(p*7.+1.,7.)-.5))*.003;
 if(uL==17)return leaf(p,30.,5.).x*.020+fb(p*9.,9.)*.02;
 if(uL==18){float f=fract(p.y*8.);return f*-.012+smoothstep(0.,.03,f)*.004+vn(p*vec2(8.,160.),8.)*.0004;}
 if(uL==19){vec2 q=fract(p*4.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))/4.;return smoothstep(0.,.0015,e)*.0005;}
 if(uL==20){vec2 q=vec2(p.x*2.,p.y),f=abs(fract(q)-vec2(.5,.52));float w=max(f.x-.33,f.y-.30);return smoothstep(-.01,.012,w)*.05+smoothstep(.06,.05,abs(fract(p.y)-.02))*.03+fb(p*60.,60.)*.003;}
 if(uL==21)return max(strand(p,22.)*.030,ears(p)*.050);
 if(uL==22){vec2 c=cell(p*130.,130.);return (1.-c.x)*.005+fb(p*9.,9.)*.004;}
 if(uL==23)return fb(p*46.,46.)*.0016+fb(p*8.,8.)*.003-smoothstep(.006,.0,abs(vn(p*4.+7.,4.)-.5))*.0010*smoothstep(.5,.7,vn(p*3.,3.));
 if(uL==24){vec2 q=fract(p*2.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))/2.;vec2 r=abs(abs(q-.5)-.44);return smoothstep(0.,.004,e)*.003+smoothstep(.022,.012,length(r))*.0025+vn(p*vec2(4.,240.),4.)*.0002;}
 if(uL==25){vec3 k=bk(p,3.,4.);return smoothstep(.001,.006,k.x)*.006+k.y*.002+fb(p*50.,50.)*.0022;}
 float a=fb(p*6.,6.);vec2 c=cell(p*26.,26.);return a*.05+smoothstep(.35,.1,c.x)*step(.7,c.y)*.014+fb(p*60.,60.)*.012;}
`;
const GEN1=GEN.replace('float hgt(vec2 p){','float hgt0(vec2 p){')+HGT+'float hgt(vec2 p){return uL<9?hgt0(p):hgt1(p);}\n';
export const ALB1_FS=GEN1+ALB_FS.slice(GEN.length).replace('void main(){vec2 p=u;vec3 c;','vec3 alb0(vec2 p){vec3 c;').replace(/o=vec4\(lin\(c\),1\);\}\s*$/,'return c;}')+`
vec3 alb1(vec2 p){vec3 c;float g=fb(p*6.,6.),s=fb(p*60.,60.);
 if(uL==9){vec4 k=plank(p,8.);c=mix(vec3(.44,.31,.20),vec3(.64,.49,.34),k.z)*(.76+.42*k.y);c*=1.-.6*smoothstep(.15,.03,k.w);c*=.88+.2*g;c*=mix(.22,1.,smoothstep(.0,.0032,k.x));}
 else if(uL==10){float v=vine(p);c=mix(vec3(.46,.10,.12),vec3(.70,.33,.22),v*.8);c*=.86+.2*s+.10*g;}
 else if(uL==11){vec2 k=cell(p*150.,150.);c=vec3(.10,.08,.20)*(.75+.5*g);float a=squig(p*8.,1.),b=squig(p*8.+.5,19.),d=squig(p*4.,33.);c=mix(c,vec3(.95,.24,.62),a);c=mix(c,vec3(.16,.78,.86),b);c=mix(c,vec3(.98,.78,.20),d*step(.3,h(mod(floor(p*4.),4.))));vec2 q=cell(p*20.+2.,20.);c=mix(c,vec3(.8,.8,.95),smoothstep(.09,.04,q.x)*step(.6,q.y));c*=.72+.4*(1.-k.x);}
 else if(uL==12){vec3 k=bk(p,5.,16.);float m=smoothstep(.0012,.0045,k.x+.002*(vn(p*90.,90.)-.5));c=mix(vec3(.50,.27,.20),vec3(.68,.40,.30),k.y);c=mix(c,vec3(.36,.24,.21),step(.82,k.z)*.7);c*=.80+.36*s;c=mix(vec3(.52,.49,.44)*(.8+.3*s),c,m);}
 else if(uL==13){vec2 q=fract(p*8.),i=mod(floor(p*8.),8.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))/8.;c=mix(vec3(.86,.92,.92),vec3(.93,.95,.94),h(i))*(.97+.05*g);c=mix(vec3(.62,.72,.73),c,smoothstep(.0008,.0024,e));}
 else if(uL==14){float a=fb(p*4.,4.),r=1.-abs(fb(p*7.+3.,7.)*2.-1.);c=mix(vec3(.30,.28,.27),vec3(.60,.56,.51),a)*(.72+.4*s);c=mix(c,vec3(.50,.39,.28),smoothstep(.55,.8,fb(p*3.+5.,3.))*.5);c*=.72+.4*r;c*=1.-.35*smoothstep(.02,.0,abs(vn(p*5.+2.,5.)-.5));}
 else if(uL==15){vec2 l=leaf(p,17.,1.5);c=mix(vec3(.17,.27,.11),vec3(.36,.47,.20),l.y*.75+.25*g)*(.42+.85*l.x);c+=vec3(.05,.06,.02)*step(.93,l.y);}
 else if(uL==16){float k=vn(p*200.,200.);c=vec3(.32,.32,.33)*(.78+.45*s);c=mix(c,vec3(.52),smoothstep(.72,.86,k)*.55);c*=1.-.6*smoothstep(.014,.0,abs(vn(p*7.+1.,7.)-.5));c*=.88+.24*g;}
 else if(uL==17){vec2 l=leaf(p,30.,5.);c=mix(vec3(.19,.28,.11),vec3(.42,.46,.21),l.y)*(.30+1.05*l.x);c=mix(c,vec3(.40,.33,.20)*(.5+.6*s),smoothstep(.56,.8,fb(p*5.+9.,5.))*.5);}
 else if(uL==18){float f=fract(p.y*8.);c=vec3(.70,.715,.71)*(.93+.10*vn(p*vec2(8.,160.),8.))*(.94+.1*g);c*=mix(.42,1.,smoothstep(.0,.07,f));c*=1.-.10*smoothstep(.55,.8,vn(p*vec2(16.,4.)+3.,4.));}
 else if(uL==19){vec2 q=fract(p*4.),k=cell(p*64.,64.),m=cell(p*120.+3.,120.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))/4.;c=vec3(.80,.775,.735)*(.97+.05*g);c=mix(c,k.y<.3?vec3(.60,.42,.34):k.y<.55?vec3(.40,.41,.42):k.y<.75?vec3(.92,.90,.86):vec3(.72,.62,.48),smoothstep(.42,.34,k.x));c=mix(c,vec3(.50,.48,.45),smoothstep(.30,.2,m.x)*step(.6,m.y));c=mix(vec3(.62,.52,.34),c,smoothstep(.0008,.0018,e));}
 else if(uL==20){vec2 q=vec2(p.x*2.,p.y),f=abs(fract(q)-vec2(.5,.52));float w=max(f.x-.33,f.y-.30);c=vec3(.60,.59,.575)*(.82+.25*s)*(.86+.24*g);c*=1.-.25*smoothstep(.62,.8,vn(p*vec2(24.,3.),3.));c=mix(vec3(.13,.15,.17),c,smoothstep(-.004,.004,w));c*=mix(.62,1.,smoothstep(.0,.018,abs(w-.012)));}
 else if(uL==21){float a=strand(p,22.),e=ears(p);c=mix(vec3(.20,.13,.05),vec3(.74,.60,.32),a);c=mix(c,vec3(.86,.70,.36),e)*(.35+.75*max(a,e));c*=.85+.25*g;}
 else if(uL==22){vec2 k=cell(p*130.,130.),q=abs(fract(p*2.)-.5);float d=abs(q.x+q.y-.32),e=abs(q.x+q.y-.14);c=vec3(.52,.13,.12);c=mix(c,vec3(.74,.56,.28),smoothstep(.025,.012,d));c=mix(c,vec3(.20,.09,.14),smoothstep(.10,.08,q.x+q.y));c=mix(c,vec3(.74,.56,.28),smoothstep(.018,.008,e)*.8);c*=.70+.45*(1.-k.x);c*=.86+.24*g;}
 else if(uL==23){c=vec3(.80,.785,.745)*(.93+.10*s)*(.93+.12*g);c*=1.-.25*smoothstep(.006,.0,abs(vn(p*4.+7.,4.)-.5))*smoothstep(.5,.7,vn(p*3.,3.));}
 else if(uL==24){vec2 q=fract(p*2.);float e=min(min(q.x,1.-q.x),min(q.y,1.-q.y))/2.;c=vec3(.62,.645,.655)*(.92+.12*vn(p*vec2(4.,240.),4.))*(.92+.14*g);c*=mix(.35,1.,smoothstep(.001,.004,e));vec2 r=abs(abs(q-.5)-.44);c*=1.-.25*smoothstep(.026,.018,length(r))*smoothstep(.012,.018,length(r));}
 else if(uL==25){vec3 k=bk(p,3.,4.);c=vec3(.64,.625,.60)*(.80+.30*k.y)*(.84+.28*s);c=mix(vec3(.27,.27,.24),c,smoothstep(.001,.005,k.x));c=mix(c,vec3(.33,.36,.22),smoothstep(.02,.0,k.x)*smoothstep(.5,.75,g)*.6);}
 else{vec2 k=cell(p*26.,26.);c=mix(vec3(.38,.28,.19),vec3(.56,.44,.31),g)*(.74+.45*s);c=mix(c,vec3(.58,.54,.47),smoothstep(.32,.2,k.x)*step(.7,k.y)*.7);}
 return c;}
void main(){o=vec4(lin(uL<9?alb0(u):alb1(u)),1);}`;
const SIZES=`float size_(){return uL==9||uL==18||uL==17?1.6:uL==10||uL==12?1.2:uL==11?2.:uL==13?1.:uL==14?3.:uL==15||uL==21?1.4:uL==16||uL==19||uL==25?2.4:uL==20?3.2:uL==22||uL==24?1.5:uL==23?2.6:uL==26?2.2:uL==0?1.4:uL==1?1.5:uL==2||uL==5?1.2:uL==4?1.6:uL==7?2.4:uL==8?2.8:1.;}
float rgh(vec2 p){return uL==9?.55+.2*plank(p,8.).z:uL==10?.75-.25*vine(p):uL==13?.16:uL==19?.22:uL==24?.38:uL==12?.85:uL==14?.9:uL==23?.8:uL==18?.55:uL==16?.88:uL==20?.7:.95;}
float occ(vec2 p){return uL==15?mix(.55,1.1,leaf(p,17.,1.5).x):uL==17?mix(.5,1.08,leaf(p,30.,5.).x):uL==21?mix(.45,1.05,max(strand(p,22.),ears(p))):uL==14?.6+.6*fb(p*7.+3.,7.):uL==12?mix(.7,1.,smoothstep(0.,.006,bk(p,5.,16.).x)):1.;}
`;
export const NRM1_FS=GEN1+SIZES+NRM_FS.slice(GEN.length).replace(/float sz=.*?;/,'float sz=size_();').replace('float ao=1.,r=.8;','float ao=1.,r=.8;if(uL>8){ao=occ(p);r=rgh(p);}else ');
