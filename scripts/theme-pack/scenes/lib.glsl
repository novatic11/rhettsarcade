#define S smoothstep
#define PI 3.14159265
#define T uT
float A,px;
vec3 C(int h){return vec3(float((h>>16)&255),float((h>>8)&255),float(h&255))/255.;}
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 h2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec2 rot(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x+s*p.y,c*p.y-s*p.x);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
float gn(vec2 p){return clamp(.5+(vn(p)+vn(rot(p,.9)+17.3)-1.)*.72,0.,1.);}
float fbn(vec2 p,int o){float a=.5,s=0.,w=0.;for(int i=0;i<o;i++){s+=a*vn(p);w+=a;p=mat2(1.6,1.2,-1.2,1.6)*p+7.3;a*=.5;}return s/w;}
float fb(vec2 p){return fbn(p,6);}
float fb3(vec2 p){return fbn(p,3);}
float rg(vec2 p){float a=.5,s=0.,w=0.;for(int i=0;i<6;i++){s+=a*(1.-abs(vn(p)*2.-1.));w+=a;p=mat2(1.6,1.2,-1.2,1.6)*p+3.1;a*=.48;}return s/w;}
// Voronoi: x nearest distance, y distance to the cell border, zw cell id. gV = offset from the cell centre.
vec2 gV;
vec4 vor(vec2 p,float j){vec2 g=floor(p),u=p-g,b=vec2(0),r;float d=9.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=vec2(x,y),o=k+.5+(h2(g+k)-.5)*j-u;float e=dot(o,o);if(e<d){d=e;r=o;b=k;}}float m=9.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 k=b+vec2(x,y),o=k+.5+(h2(g+k)-.5)*j-u;if(dot(o-r,o-r)>1e-5)m=min(m,dot(.5*(o+r),normalize(o-r)));}gV=-r;return vec4(sqrt(d),m,g+b);}
float seg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.,1.));}
float box(vec2 p,vec2 b,float r){vec2 q=abs(p)-b+r;return length(max(q,0.))+min(max(q.x,q.y),0.)-r;}
float on(float d){return S(px,-px,d);}
void put(inout vec3 c,vec3 k,float m){c=mix(c,k,clamp(m,0.,1.));}
vec3 g3(float y,vec3 a,vec3 b,vec3 c){return y<.5?mix(a,b,S(0.,.5,y)):mix(b,c,S(.5,1.,y));}
float glow(vec2 p,vec2 o,float r){return exp(-length(p-o)/r);}
vec3 vig(vec3 c,vec2 p,float k){vec2 q=vec2(p.x/A,p.y)-.5;return c*(1.-k*dot(q,q)*1.6);}
// ---- sky ----
float cden(vec2 p){return fb(p*2.+.8*vec2(fb3(p*1.7+3.),fb3(p*1.7+9.)));}
void clouds(inout vec3 c,vec2 p,float cover,float sc,vec2 sun,vec3 lit,vec3 dark,float m){vec2 q=p*vec2(1.,2.1)*sc;float d=cden(q),a=S(1.-cover,1.2-cover,d);vec2 l=normalize(sun-p+1e-4)*.09;float e=cden(q+l),g=clamp(.5+(d-e)*4.5+(.62-d)*.7,0.,1.);c=mix(c,mix(dark,lit,g),a*m);}
void stars(inout vec3 c,vec2 p,float s,float m){for(int i=0;i<4;i++){float k=s*(1.+float(i)*.8);vec2 q=rot(p,.4+float(i)*.5)*k+float(i)*17.3+31.,g=floor(q),o=h2(g)*.6+.2;float b=h1(g+5.1),d=length(q-g-o)/k,z=max(px*.7,.0007)*(1.+1.5*pow(b,14.));vec3 t=mix(vec3(1,.82,.62),vec3(.68,.82,1),h1(g+9.));c+=t*m*(exp(-d*d/(z*z))+.12*pow(b,20.)*exp(-d/(z*3.)))*pow(b,5.);}}
void moon(inout vec3 c,vec2 p,vec2 o,float r,vec3 t){vec2 q=(p-o)/r;float d=length(q);c+=t*(.30*exp(-max(d-1.,0.)*1.5)+.10*exp(-max(d-1.,0.)*.35));if(d<1.05){float z=sqrt(max(0.,1.-d*d));vec2 w=q/(.55+.45*z);float v=1.-.25*S(.44,.62,fb(w*1.5+4.))-.14*fb(w*7.);for(int i=0;i<3;i++){vec4 k=vor(w*(2.5+float(i)*3.),.9);float e=k.x-(.12+.14*h1(k.zw));v+=.10*S(.06,0.,abs(e))-.07*S(0.,-.1,e);}v*=.5+.5*z;put(c,t*v*1.06,S(1.+px/r,1.-px/r,d));}}
void sun(inout vec3 c,vec2 p,vec2 o,float r,vec3 t){float d=length(p-o);c+=t*(.55*exp(-d/(r*2.2))+.25*exp(-d/(r*8.)));put(c,mix(t,vec3(1.04),.88),S(r+px*1.5,r-px*1.5,d));}
// ---- land ----
float mtl(float x,float s){return rg(vec2(x+s*7.,s*3.1));}
void mts(inout vec3 c,vec2 p,float base,float amp,float fq,float s,vec3 dk,vec3 lt,float snow){float t=base+amp*(mtl(p.x*fq,s)-.5)*2.,m=on(p.y-t);if(m<=0.)return;vec2 q=vec2(p.x*fq*1.7+s*7.,p.y*fq*1.3)+.3*fb3(p*fq*2.5);float a=rg(q),b=rg(q+vec2(.05,.035)),l=clamp(.45+(a-b)*5.,0.,1.),d=(t-p.y)/amp;vec3 k=mix(dk,lt,l*(1.-.4*clamp(d,0.,1.)))*(.9+.2*fb(p*fq*16.));if(snow>0.)put(k,mix(C(0x7d93b8),vec3(1),l),S(.12,-.12,d-snow-.8*(a-.62)));c=mix(c,k,m);}
void hill(inout vec3 c,vec2 p,float base,float amp,float fq,float s,vec3 k){float t=base+amp*(fb3(vec2(p.x*fq+s*9.,s))-.5)*2.;c=mix(c,k,on(p.y-t));}
float hl(float x,float base,float amp,float fq,float s){return base+amp*(fb3(vec2(x*fq+s*9.,s))-.5)*2.;}
float pine(vec2 q){if(q.y<0.||q.y>1.||abs(q.x)>.4)return 0.;float w=(1.-q.y)*.23,z=fract(q.y*9.+.6*vn(vec2(q.x*9.,q.y*5.))+abs(q.x)*1.7),e=w*(.42+.8*(1.-z))+.05*(vn(q*70.)-.5)*(1.-q.y)+.004;return S(.012,-.012,abs(q.x)-e);}
float pines(vec2 p,float base,float ht,float sp,float s){float m=0.,i0=floor(p.x/sp);for(int k=-3;k<=3;k++){float i=i0+float(k),r=h1(vec2(i,s)),t=ht*(.5+.65*h1(vec2(i,s+3.)));vec2 q=vec2(p.x-(i+.5+(r-.5)*.9)*sp,p.y-base+.02*ht)/t;m=max(m,pine(q));}return max(m,on(p.y-base));}
// Leaf litter / foliage: x mask, y shade across the leaf, z random, w vein.
vec4 leafy(vec2 p,float s,float len,float fat,float sd){vec4 o=vec4(0);float best=-1.;vec2 g=floor(p*s),u=p*s-g;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 k=vec2(x,y),i=g+k+sd,d=u-k-h2(i);float r=h1(i+2.7);d=rot(d,h1(i+8.1)*6.283);float t=d.x/len,w=fat*len*(1.-t*t)*(1.-.35*t),m=abs(t)<1.?S(.035,-.035,abs(d.y)-w):0.;if(m>.4&&r>best){best=r;float v=S(.05,.0,abs(d.y))+.5*S(.12,0.,abs(fract((abs(d.y)*1.3-d.x)*5./len)-.5)-.38);o=vec4(m,.62+.38*sign(d.y)*S(0.,.05,abs(d.y))*.6+.25*r,r,v);}}return o;}
void foliage(inout vec3 c,vec2 p,float s,vec3 dk,vec3 lt,float m){for(int i=0;i<4;i++){float f=float(i);vec4 l=leafy(p+f*3.17,s*(1.35-f*.12),.62,.36,f*13.);vec3 k=mix(dk,lt,clamp((f+.4)/4.*l.y*1.35+(l.z-.5)*.25,0.,1.));k*=1.+.18*l.w;put(c,k,l.x*m);}}
void grass(inout vec3 c,vec2 p,float base,float ht,float sp,float s,vec3 dk,vec3 lt){float i0=floor(p.x/sp);for(int k=-4;k<=4;k++){float i=i0+float(k),r=h1(vec2(i,s)),t=ht*(.45+.75*h1(vec2(i,s+2.))),y=(p.y-base)/t;if(y<-.2||y>1.)continue;float yy=max(y,0.),x=(i+r)*sp+(h1(vec2(i,s+4.))-.5)*ht*.8*yy*yy,w=sp*.42*(1.-yy*.95);put(c,mix(dk,lt,yy*(.5+.6*r)),S(w+px,w-px,abs(p.x-x)));}}
void trunk(inout vec3 c,vec2 p,float x,float w,vec3 dk,vec3 lt,float s){float e=x+.02*(fb3(vec2(p.y*2.,s))-.5),ww=w*(1.+.6*exp(-p.y*7.))*(1.+.10*(vn(vec2(p.y*18.,s))-.5)),d=(p.x-e)/ww;if(abs(d)>1.05)return;float b=rg(vec2((d*.9+.25*fb3(p*6.+s))*5.,p.y*5.+s)),k=sqrt(max(0.,1.-d*d));vec3 q=mix(dk,lt,clamp(b*b*1.25*(.25+.85*clamp(.55-d*.6,0.,1.))*k+.05,0.,1.));put(c,q,S(1.,1.-2.*px/ww,abs(d)));}
void city(inout vec3 c,vec2 p,float base,float ht,float sp,float s,vec3 body,vec3 win,float lit){float i=floor(p.x/sp),r=h1(vec2(i,s)),t=base+ht*(.35+.75*r*r+.2*h1(vec2(i,s+1.))),x=fract(p.x/sp);float st=x>.3&&x<.7&&r>.55?ht*.09:0.;t+=st;float m=on(p.y-t);vec3 k=body*(.82+.36*h1(vec2(i,s+6.)))*(1.-.25*x);float ws=sp/(5.+floor(r*4.));vec2 w=vec2(x*sp,p.y)/vec2(ws,ws*1.25),g=floor(w),u=fract(w);float a=S(.12,.2,u.x)*S(.88,.8,u.x)*S(.2,.28,u.y)*S(.8,.72,u.y),n=h1(g+vec2(i*7.,s));float edge=step(ws*.5,x*sp)*step(x*sp,sp-ws*.5)*step(p.y,t-ws);k+=win*mix(vec3(1),vec3(1.05,.8,.55),h1(g+i+3.))*a*edge*step(1.-lit,n)*(.35+.65*h1(g+i+9.));k+=body*.35*a*edge*step(n,1.-lit);put(c,k,m);if(r>.72)put(c,body*.7,S(px*1.2,0.,abs(x-.5)*sp)*on(p.y-t-ht*.14));}
// ---- materials ----
vec3 wood(vec2 p,float s,vec3 dk,vec3 lt){vec2 q=p*vec2(1.2,11.)*s;float w=fb3(p*s*vec2(.8,2.2)+3.),r=fract((q.y+w*7.)*.55),ring=S(0.,.75,r)*S(1.,.86,r),fi=fb(p*s*vec2(5.,150.)),v=.25+.5*ring+.4*(fi-.5);return mix(dk,lt,clamp(v,0.,1.))*(.88+.24*fb3(p*s*2.7+8.));}
vec3 planks(vec2 p,float w,float s,vec3 dk,vec3 lt){float i=floor(p.y/w),y=fract(p.y/w),r=h1(vec2(i,s)),L=.9+.5*r,x=p.x+r*5.,j=floor(x/L),fx=fract(x/L)*L;vec3 c=wood(vec2(x,p.y*.8)+vec2(j*3.7,i*5.3+r*9.),1.,dk,lt)*(.78+.42*h1(vec2(i,j+s)));float e=min(min(y,1.-y)*w,min(fx,L-fx));c*=.25+.75*S(0.,.0045,e);c+=.10*S(.008,.004,abs(y*w-w+.006));return c;}
vec3 stone(vec2 p,vec3 dk,vec3 lt){float a=fb(p*3.),b=fb(p*14.+a*3.);return mix(dk,lt,clamp(a*.7+b*.6-.15,0.,1.))*(.9+.2*vn(p*260.));}
vec3 paper(vec2 p,vec3 k){return k*(.955+.05*fb(p*7.)+.035*vn(p*vec2(420.,300.))+.02*vn(rot(p,.6)*vec2(40.,600.)));}
// ---- live effects ----
vec3 bg(vec2 uv){return texture(uBG,uv).rgb;}
vec4 bg4(vec2 uv){return texture(uBG,uv);}
vec3 blur(vec2 uv,float l){return textureLod(uBG,uv,max(l+log2(float(textureSize(uBG,0).y)/800.),0.)).rgb;}
// One soft particle per cell, kept away from the cell edge so nothing is ever cut off. xy local, zw random.
vec4 part(vec2 p,float s,vec2 v,float sd){vec2 q=p*s-v*T*s+sd*3.7;float c=floor(q.x);q.y+=h1(vec2(c,sd))*17.;vec2 g=floor(q),r=h2(g+sd*1.9);return vec4((q-g-.32-.36*r)/s,r);}
float flakes(vec2 p,float sp,float sway){float m=0.;for(int i=0;i<6;i++){float f=float(i),s=17.-f*2.4,z=.0011+f*.00065;vec4 a=part(p+vec2(sway*sin(T*.5+f*2.+p.y*2.)*.01,0),s,vec2(.015*sin(f*3.)+sway*.01,-sp*(.03+f*.013)),f+1.);float d=length(a.xy);m+=S(z*(1.4+f*.25),z*.2,d)*(.35+.5*a.z)*(1.-f*.07);}return m;}
float rain(vec2 p,float sl,float sp){float m=0.;for(int i=0;i<4;i++){float f=float(i),k=1.+f*.55;vec2 q=vec2(p.x+p.y*sl,p.y)*vec2(26.*k,1.5*k);q.x+=f*9.7;float c=floor(q.x),r=h1(vec2(c,f));q.y+=T*sp*(1.2+.5*r)+r*13.;float g=floor(q.y),a=h1(vec2(c,g+f*7.)),x=fract(q.x)-.25-.5*a,y=fract(q.y);m+=S(.055,.0,abs(x))*S(0.,.35,y)*S(.62,.35,y)*step(.45,a)*(.42/k);}return m;}
float twk(vec2 p){return .62+.55*vn(p*38.+vec2(T*.9,-T*.6));}
// Flowing petal or leaf, turning as it falls. xyz lighting colour weight, w coverage.
void petals(inout vec3 c,vec2 p,float n,float size,vec2 v,vec3 a,vec3 b,float fat){for(int i=0;i<4;i++){float f=float(i),s=n*(1.3-f*.22);vec4 q=part(p+vec2(.02*sin(T*.7+p.y*5.+f),0),s,v*(.7+f*.22),f+2.);if(q.z<.35)continue;float an=q.w*6.3+T*(.5+q.z)*(q.w>.5?1.:-1.),tl=.35+.65*abs(cos(T*(.6+q.w)+q.z*9.));vec2 d=rot(q.xy,an);d.y/=tl;float L=size*(.65+f*.2),t=d.x/L,w=fat*L*(1.-t*t)*(1.+.45*t);if(abs(t)<1.){float m=S(px*1.6,-px*1.6,(abs(d.y)-w)*tl);vec3 k=mix(a,b,clamp(.5+.5*t+.3*(q.w-.5),0.,1.))*(.72+.4*tl)*(1.-.25*S(.12*w,0.,abs(d.y)));put(c,k,m*.95);}}}
void embers(inout vec3 c,vec2 p,float n,vec3 k,float up){for(int i=0;i<4;i++){float f=float(i);vec4 q=part(p+.012*vec2(sin(T*.8+p.y*9.+f*2.),0),n*(1.3-f*.2),vec2(.01,up*(.6+f*.25)),f+4.);float d=length(q.xy),z=.0009+.0009*q.z;c+=k*(exp(-d*d/(z*z))*1.3+.22*exp(-d/(z*4.)))*step(.3,q.w)*(.45+.55*sin(T*(2.+3.*q.z)+q.w*20.));}}
void flies(inout vec3 c,vec2 p,float n,vec3 k){for(int i=0;i<3;i++){float f=float(i);vec4 q=part(p+.03*vec2(sin(T*.37+f*2.),cos(T*.29+f)),n*(1.+f*.4),vec2(.006,.004),f+7.);float d=length(q.xy),b=pow(.5+.5*sin(T*(.7+q.z)+q.w*30.),3.);c+=k*b*(exp(-d*d/3e-6)+.35*exp(-d/.006)+.10*exp(-d/.022));}}
float mist(vec2 p,float s){return fb3(p*vec2(1.6,4.)*s+vec2(T*.03,0)+.6*fb3(p*3.*s-vec2(T*.02,T*.008)));}
float caust(vec2 p){float c=0.;for(int i=0;i<2;i++){vec2 q=p+.25*vec2(sin(T*.35+p.y*3.+float(i)),cos(T*.3+p.x*3.));vec2 w=vec2(vn(q*2.+T*.15),vn(q*2.+5.-T*.13));float a=1.-abs(vn(q*(3.+float(i)*2.)+w*1.6+T*.12)*2.-1.);c+=pow(a,9.);p=rot(p,1.1)*1.35;}return c;}
// Mirrors everything above the waterline, with ripples that widen toward the viewer.
vec3 water(vec2 p,float hz,vec3 tint,float am,float rough){float d=max(hz-p.y,0.),k=1./(d+.045);vec2 q=vec2(p.x*(1.5+k*.55),k*2.3);float a=fb3(q*vec2(3.2,5.)+vec2(T*.12,T*.55)),b=vn(q*vec2(9.,15.)+vec2(-T*.3,T*1.1));float w=(a-.5)*1.4+(b-.5)*.6;vec2 r=vec2(p.x+w*rough*.030*(1.+d*5.),hz+d*.95+w*rough*(.02+d*.30));vec3 c=blur(vec2(clamp(r.x/A,.002,.998),clamp(r.y,hz+.003,.997)),1.+rough+d*3.);float f=clamp(1.-d*1.5,.25,1.);c=mix(tint,c,am*f);c+=blur(vec2(clamp(r.x/A,.0,1.),min(hz+.06+d*.5,.99)),5.)*pow(max(w,0.),2.)*.9*am;return c;}
void bubbles(inout vec3 c,vec2 p,float n,float up,vec3 k){for(int i=0;i<4;i++){float f=float(i);vec4 q=part(p+vec2(.006*sin(T*1.6+p.y*14.+f*3.),0),n*(1.4-f*.25),vec2(0,up*(.7+f*.3)),f+11.);if(q.z<.45)continue;float r=(.0022+.0045*q.w*q.w)*(1.+f*.25),d=length(q.xy)/r;c+=k*(S(1.05,.95,d)*(.05+.45*pow(min(d,1.),5.))+.8*S(.28,.1,length(q.xy/r-vec2(-.35,.42))));}}
void steam(inout vec3 c,vec2 p,vec2 o,float w,float ht,vec3 k,float m){vec2 q=p-o;if(q.y<0.)return;float y=q.y/ht;q.x+=(fb3(vec2(q.y*7.,T*.18+o.x))-.5)*.5*q.y;float d=q.x/(w*(.5+2.2*y)),n=fb3(vec2(q.x*13.,q.y*9.-T*.35)+o.x*5.);c=mix(c,k,m*exp(-d*d*2.)*S(1.,.15,y)*S(0.,.12,y)*S(.3,.75,n));}
// A small fire: o is its base, s its height. Also throws light around it.
void fire(inout vec3 c,vec2 p,vec2 o,float s,float w,float lt){float fl=.82+.32*vn(vec2(T*4.5,o.x*30.));c+=C(0xff8a30)*lt*fl*exp(-length(p-o-vec2(0,s*.4))/(s*2.6))*(.30+1.4*c);vec2 q=(p-o)/s;if(q.y<-.1||q.y>1.1||abs(q.x)>1.)return;q.x+=.22*(fb3(vec2(q.y*2.2-T*2.,o.x*40.))-.5)*max(q.y,0.)*1.6;float y=clamp(q.y+.08,0.,1.),ww=w*pow(y,.35)*pow(1.-y,.8),m=S(.07,-.07,abs(q.x)-ww*(.85+.4*vn(vec2(q.x*4.,q.y*4.-T*3.)+o.x*9.)));vec3 k=mix(C(0xfff4c0),C(0xffa028),S(.05,.55,y+.8*abs(q.x)));k=mix(k,C(0xff4a10),S(.45,1.,y+.6*abs(q.x)));c=mix(c,k,m*(1.-.5*y));}
// A lit ball: q runs -1..1 across it. gl is how glossy it is.
vec3 ball(vec3 k,vec2 q,float gl){float r=dot(q,q);vec3 n=vec3(q,sqrt(max(0.,1.-r)));float d=clamp(dot(n,normalize(vec3(-.5,.65,.75))),0.,1.);return k*(.34+.85*d)+k*.22*pow(1.-n.z,2.)+gl*S(.24,.10,length((q-vec2(-.36,.42))*vec2(1.,1.35)));}
void shade(inout vec3 c,float d,float w,float k){c*=1.-k*S(w,.0,d);}
// Water drops on a cold surface.
void drops(inout vec3 c,vec2 p,float s,float n,float sd){vec2 g=floor(p*s),f=fract(p*s)-.5;float r=h1(g+sd);if(r>n)return;vec2 o=(h2(g+sd)-.5)*.5;float R=.10+.20*h1(g+sd+3.);vec2 q=(f-o)/R;float d=length(q);if(d>1.4)return;c*=1.-.25*S(1.4,.9,length(q-vec2(.12,-.18)));if(d<1.){c=c*(.80+.45*S(.8,-.8,q.y))+.10;c+=.75*S(.26,.10,length(q-vec2(-.35,.42)));}}
