//# rainy-window 0.06
vec4 paint(vec2 p){
 vec3 c=g3(p.y,C(0x1a2433),C(0x41506a),C(0x202b40));c+=C(0xc98a5a)*.22*exp(-abs(p.y-.42)*7.);
 clouds(c,p+vec2(0,.1),.7,1.3,vec2(A*.6,.3),C(0x6d7a92),C(0x232d3f),.6*S(.4,.8,p.y));
 for(int i=0;i<3;i++){float f=float(i);city(c,p,.12+.03*f,.62-.15*f,.17-.025*f,f*3.+2.,mix(C(0x33415a),C(0x121a28),f/2.),C(0xffc878),.30);}
 put(c,C(0x10161f),S(.2,.1,p.y));
 // out-of-focus street lamps, signs and traffic
 for(int i=0;i<46;i++){float f=float(i);vec2 r=h2(vec2(f,3.)),o=vec2(r.x*A,.10+.50*r.y*r.y);float z=.013+.034*h1(vec2(f,8.)),d=length(p-o)/z,k=h1(vec2(f,5.));
  vec3 t=k<.42?C(0xffb45a):k<.60?C(0xff5a4a):k<.74?C(0xfff0d0):k<.86?C(0x5fc6ff):C(0x58e0a0);c+=t*S(1.06,.94,d)*(.30+.34*pow(min(d,1.),5.))*(.7+.7*k);c+=t*.07*exp(-d*.9);
  if(o.y<.3)c+=t*.16*exp(-abs(p.x-o.x)/(z*.55))*S(o.y,.0,p.y)*S(-.02,.06,p.y);}
 return vec4(c,1);}
vec2 drops(vec2 p,float s,float sd){ // sliding drops: x height, y cleared trail
 vec2 a=vec2(6.,1.),q=p*s;q.y+=T*.42;vec2 g=a*2.;float id0=floor(q.x*g.x);q.y+=h1(vec2(id0,sd))*9.;vec2 id=floor(q*g),n=vec2(h1(id+sd),h1(id+sd+4.)),u=fract(q*g)-vec2(.5,0);
 float x=(n.x-.5)*.7,wy=p.y*s*14.;x+=(.38-abs(x))*sin(wy+sin(wy*.7))*pow(abs(sin(wy*.31+n.y*6.)),3.)*.6;
 float t=fract(T*.23+n.y),y=(S(0.,.86,t)*S(1.,.86,t)-.5)*.86+.5;vec2 o=vec2(x,y);float d=length((u-o)*a.yx*vec2(1.,1.)*vec2(1.,1.)/vec2(1.,1.));
 d=length(vec2(u.x-x,(u.y-y)*g.x/g.y/1.35));float m=S(.36,.0,d)*step(.25,n.x);
 float r=sqrt(S(1.,y,u.y)),tr=S(.24*r,.14*r*r,abs(u.x-x))*S(-.02,.02,u.y-y)*r*step(.25,n.x);
 float yy=fract(p.y*s*10.)+(u.y-.5),dd=length(vec2(u.x-x,(fract(q.y*g.y*7.)-.5)*.55));float bead=S(.17*r,.0,dd)*tr;
 return vec2(m+bead*.8,tr);}
float still_(vec2 p){float m=0.;for(int i=0;i<3;i++){float f=float(i),s=24.+f*19.;vec2 q=p*s+f*7.3,g=floor(q),r=h2(g+f*3.);vec2 u=q-g-.3-.4*r;float n=h1(g+f*11.),b=S(0.,.08,fract(n*9.+T*.035))*S(1.,.7,fract(n*9.+T*.035));float z=.10+.17*n;m+=S(z,.0,length(u*vec2(1.,.86)))*b*step(.35,n)*(1.-f*.22);}return m;}
vec2 wet(vec2 p){vec2 a=drops(p,.95,1.),b=drops(p*1.0+.37,1.75,5.);float s=still_(p);return vec2(S(.28,1.,s+a.x+b.x),max(a.y,b.y));}
vec3 live(vec2 p,vec2 uv){
 vec2 w=wet(p),e=vec2(.0016,0),n=vec2(wet(p+e.xy).x-w.x,wet(p+e.yx).x-w.x);
 float fog=mix(3.7,.6,clamp(w.y+S(.05,.3,w.x),0.,1.))+.6*fb3(p*4.);
 vec2 o=n*vec2(.42/A,.42);vec3 c=blur(uv-o,w.x>.04?.8:fog);
 float hz=(1.-clamp(w.y*1.2+S(.05,.3,w.x),0.,1.))*(.55+.5*fb3(p*3.+2.));c=mix(c,C(0x7f91ad),hz*.15);
 float l=dot(normalize(vec3(-n*7.,1.)),normalize(vec3(-.5,.8,.6)));c+=C(0xdceaff)*pow(max(l,0.),34.)*S(.08,.4,w.x)*.75;c*=1.-.30*S(.02,.3,w.x)*S(.1,-.5,l-.55);
 return vig(c,p,.55);}
//# storm 0.05
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x4a5a6c),C(0x2f3b4d),C(0x10161f));
 clouds(c,p,.95,.75,vec2(A*.35,-.2),C(0x8b9bb0),C(0x141b26),S(.22,.5,p.y));clouds(c,p+4.,.62,1.7,vec2(A*.35,0),C(0x76869c),C(0x1a2230),.8*S(.35,.7,p.y));
 mts(c,p,.25,.07,1.6,2.,C(0x1f2935),C(0x35424f),0.);mts(c,p,.17,.06,2.4,5.,C(0x131a22),C(0x253039),0.);
 put(c,C(0x0b1015),pines(p,.07+.02*fb3(p.xx*3.),.13,.035,3.));return vec4(c,1);}
float bolt(vec2 p,float x,float s){float y=p.y,k=x+(fb(vec2(y*5.,s))-.5)*.35+(vn(vec2(y*34.,s))-.5)*.03;float d=abs(p.x-k),b=.0011/(d+.0008);float k2=k+(y<.6?(.6-y)*.55*(h1(vec2(s,2.))>.5?1.:-1.):9.)+(vn(vec2(y*30.,s+4.))-.5)*.04;return (b+.5*.0008/(abs(p.x-k2)+.0008)*S(.36,.5,y))*S(.2,.24,y);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv+vec2(.004*sin(T*.05),0));
 float k=floor(T/7.),f=fract(T/7.)*7.,x=A*(.25+.6*h1(vec2(k,1.))),a=exp(-f*7.)+.7*exp(-abs(f-.32)*22.);
 c+=c*a*(1.5*exp(-length(p-vec2(x,.75))*1.6))+C(0xa8c0ff)*a*.22*exp(-length(p-vec2(x,.8))*2.);c+=C(0xe4ecff)*bolt(p,x,k)*a*.8;
 c=mix(c,C(0x6a7a8e),.20*S(.4,.05,p.y)*mist(p,1.));c+=C(0xaebfd6)*rain(p,.20,2.6)*.42;return vig(c,p,.5);}
//# spring-showers 0.15
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xe8f2ea),C(0xcfe3ea),C(0x9fbccb));clouds(c,p,.72,.9,vec2(A*.3,1.4),C(0xf7fbfd),C(0x9fb4c2),.9*S(.3,.6,p.y));
 hill(c,p,.36,.10,1.4,1.,C(0xa9c9b4));hill(c,p,.27,.09,1.9,2.,C(0x86b58e));hill(c,p,.17,.06,2.1,4.,C(0x5f9c68));
 for(int i=0;i<3;i++){float f=float(i);grass(c,p,-.02,.17-.03*f,.006,f+3.,C(0x2c6a3c),mix(C(0x6db85e),C(0xa8d878),f/2.));}
 for(int i=0;i<16;i++){float f=float(i),x=A*(f+h1(vec2(f,2.)))/16.,y=.06+.11*h1(vec2(f,3.)),z=.014+.008*h1(vec2(f,4.));vec2 q=p-vec2(x,y);put(c,C(0x3f7a3c),on(abs(q.x+.01*q.y)-.0016)*step(q.y,0.));float an=atan(q.y,q.x),d=length(q)/z,pe=.72+.28*cos(an*6.+f);vec3 k=f-5.*floor(f/5.)<2.?C(0xff8fb0):h1(vec2(f,7.))>.5?C(0xffd65a):C(0xb48cf0);put(c,k*(.7+.35*d),S(pe+.08,pe-.04,d));put(c,C(0xf2a51e),S(.32,.24,d));}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv+vec2(.003*sin(T*1.3+p.x*9.)*S(.25,.0,p.y),0));c=mix(c,C(0xf2f8fa),.35*S(.5,.15,p.y)*S(.1,.3,p.y)*mist(p,1.));c=mix(c,C(0x6f9ab2),clamp(rain(p,.12,1.9)*.55,0.,.5));return c;}
//# aurora 0.04
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x12304a),C(0x0a1a34),C(0x040916));stars(c,p,14.,1.);mts(c,p,.30,.13,1.5,3.,C(0x0c1830),C(0x4a6a92),.12);put(c,C(0x040b14),pines(p,.22+.015*fb3(p.xx*4.),.10,.026,2.));return vec4(c,on(.0-p.y+mix(.2,.45,mtl(p.x*1.5,3.))));}
vec3 curt(vec2 p){vec3 s=vec3(0);for(int i=0;i<3;i++){float f=float(i),b=.42+.13*f+.12*(fb3(vec2(p.x*1.1+T*.03+f*5.,T*.05+f))-.5)*2.,x=p.x+.10*sin(p.x*5.+T*.16+f)+.06*fb3(vec2(p.x*4.,T*.10));float r=.35+.65*pow(vn(vec2(x*26.+f*9.,T*.22+f)),1.6),r2=.6+.6*fb3(vec2(x*5.,T*.08+f*3.)),y=p.y-b,v=S(-.012,.025,y)*exp(-max(y,0.)*(5.2-f*.8));vec3 k=mix(C(0x3dffa0),C(0x8a5cff),S(.02,.34,y));k=mix(C(0xd8ffb0),k,S(-.01,.05,y));s+=k*v*r*r2*(.75-.16*f);}return s;}
vec3 live(vec2 p,vec2 uv){float hz=.19;vec3 c;if(p.y>hz){vec4 b=bg4(uv);c=b.rgb;float land=S(.02,.12,p.y-(.30+.13*(mtl(p.x*1.5,3.)-.5)*2.));c+=curt(p)*land;c+=C(0x3dffa0)*.06*S(.7,.2,p.y);}else{float d=hz-p.y;vec2 r=vec2(p.x+(fb3(vec2(p.x*9.,30./(d+.06)*.12+T*.3))-.5)*.10*(d*3.+.3),hz+d*2.1);c=water(p,hz,C(0x04101c),.9,.7)+curt(r)*.55;}return vig(c,p,.4);}
//# arctic 0.16
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xf4e8e4),C(0xcfe4f4),C(0x86b7de));sun(c,p,vec2(A*.74,.52),.022,C(0xfff0d0));clouds(c,p,.45,1.,vec2(A*.74,.5),C(0xffffff),C(0xa9c6de),.7);mts(c,p,.42,.12,1.3,1.,C(0x7fa6cb),C(0xe6f1fb),.02);mts(c,p,.33,.07,2.,4.,C(0x6f9cc6),C(0xf6fbff),.02);
 float s=.27+.03*fb3(p.xx*2.);vec3 k=mix(C(0xf8fcff),C(0xb8d4ea),fb(p*vec2(3.,16.))*.9);k*=.93+.10*rg(p*vec2(5.,30.));put(c,k,on(p.y-s));
 vec4 v=vor(p*vec2(5.,16.)*(1.+(.2-p.y)),.8);float cr=S(.05,.0,v.y)*S(.2,.1,p.y);put(c,C(0x5fa4cf),cr*.7);return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c=mix(c,vec3(1),.55*S(.36,.2,p.y)*S(.08,.25,p.y)*mist(p*vec2(1.,1.6)+vec2(T*.05,0),1.3));c=mix(c,vec3(1),clamp(flakes(p,1.,3.),0.,.95));return c;}
//# winter 0.10
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x3a5f7a),C(0x17364a),C(0x081a24));stars(c,p,13.,.9);moon(c,p,vec2(A*.82,.82),.05,C(0xfff2d8));mts(c,p,.42,.10,1.5,2.,C(0x1a3a4f),C(0x5f88a4),.05);
 float a=pines(p,.27,.20,.055,2.);put(c,mix(C(0x0c2a2c),C(0xa8c6d2),S(.45,.75,gn(p*vec2(70.,110.)))*.55),a);
 float b=pines(p,.15,.30,.12,6.);put(c,mix(C(0x07201d),C(0xdcecf2),S(.5,.72,gn(p*vec2(60.,95.)+3.))*.75),b);
 float s=hl(p.x,.15,.035,2.,3.);put(c,mix(C(0x9cc0d6),C(0xeaf5fa),fb(p*vec2(3.,9.)))*(.62+.6*S(.0,.2,p.y)),on(p.y-s));
 vec2 q=p-vec2(A*.60,.145);float w=box(q-vec2(0,.035),vec2(.075,.035),.002);put(c,wood(q*4.,1.,C(0x2a1710),C(0x5c3824)),on(w));float r=max(abs(q.x)*.62+q.y-.128,.062-q.y);put(c,mix(C(0xc4dbe6),vec3(1),fb(q*30.)),on(r));
 for(int i=0;i<3;i++){float x=float(i)*.05-.05;float d=box(q-vec2(x,.036),vec2(.011,.015),.001);put(c,C(0xffc860)*(1.1-.3*length((q-vec2(x,.036))/.02)),on(d));c+=C(0xff9a30)*.30*exp(-length(q-vec2(x,.03))/.03);}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);steam(c,p,vec2(A*.63,.27),.012,.3,C(0xa9bccb),.5);for(int i=0;i<34;i++){float f=float(i),x=(f+.5)/34.*A,y=.965-.035*pow(abs(sin(x*3.2)),1.)*1.;float d=length(p-vec2(x,y)),k=mod(f,3.);vec3 t=k<1.?C(0xff5040):k<2.?C(0xffc84a):C(0x5ad88a);float b=.55+.45*sin(T*1.4+f*2.1);c+=t*b*(1.1*S(.0065,.002,d)+.5*exp(-d/.018));}c+=vec3(.9,.95,1.)*flakes(p,.9,1.5)*.85;return vig(c,p,.4);}
//# winter-solstice 0.06
vec4 paint(vec2 p){vec3 c=g3(p.y*1.1,C(0x6b4a5c),C(0x23305f),C(0x070d24));c+=C(0xff9a4a)*.5*exp(-length((p-vec2(A*.5,.24))*vec2(.6,1.6))*5.);stars(c,p,15.,1.);mts(c,p,.30,.06,1.8,7.,C(0x18234a),C(0x4a5688),.0);
 put(c,mix(C(0x33467c),C(0x8ea6d6),fb(p*vec2(3.,14.))*S(.0,.3,p.y)+.1),on(p.y-hl(p.x,.24,.03,1.5,2.)));
 for(int i=0;i<7;i++){float f=float(i),x=A*.5+(f-3.)*.085,h=.12+.03*h1(vec2(f,1.));vec2 q=p-vec2(x,.235+h*.5);float d=box(q,vec2(.018+.004*h1(vec2(f,2.)),h*.5),.006);vec3 k=stone(p*2.+f,C(0x0c1022),C(0x3a4058));k+=C(0xff9a4a)*.35*S(.012,.02,abs(q.x));put(c,k,on(d));if(f<6.&&h1(vec2(f,9.))>.3)put(c,stone(p*2.,C(0x0c1022),C(0x3a4058)),on(box(p-vec2(x+.042,.235+.145),vec2(.058,.011),.004)));}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);if(p.y>.4)c*=.75+.35*twk(p);c+=C(0xffa050)*.12*(.8+.2*sin(T*.6))*glow(p,vec2(A*.5,.26),.16);c+=vec3(.75,.85,1.)*flakes(p,.5,.8)*.7;return vig(c,p,.4);}
//# snow-globe 0.12
vec4 paint(vec2 p){vec3 c=mix(C(0x8a5a3a),C(0xe8c9a0),0.)*0.+g3(p.y,C(0xb89470),C(0xe7d7c4),C(0xcfdfe9));for(int i=0;i<22;i++){float f=float(i);vec2 r=h2(vec2(f,2.));float d=length(p-vec2(r.x*A,.25+.75*r.y))/(.03+.05*h1(vec2(f,4.)));c+=mix(C(0xffd9a0),C(0xff9a8a),r.y)*.13*S(1.05,.92,d);}
 float tb=.14;if(p.y<tb){c=wood(p*vec2(1.,2.),1.,C(0x5a321c),C(0xa8683c))*(.55+2.5*p.y);}
 vec2 o=vec2(A*.62,.50),q=(p-o)/.33;float d=length(q);
 float bs=box(p-vec2(o.x,.135),vec2(.235-.25*(p.y-.135)*.6,.055),.012);c*=1.-.45*exp(-max(length((p-vec2(o.x+.03,.085))*vec2(.55,2.2))-.10,0.)*18.);
 if(d<1.){vec2 z=q*(.82+.18*d*d);vec3 k=g3(z.y*.5+.5,C(0xd8e8f4),C(0x8fb6d8),C(0x4f7fb0));vec2 w=vec2(z.x*.5+3.,z.y*.5+.5);float t=pines(w,.30,.34,.10,3.);put(k,mix(C(0x1d4a3c),C(0xf4faff),S(.42,.7,gn(w*vec2(50.,80.)))),t);float g=.27+.03*sin(z.x*4.);put(k,mix(C(0xb8d2e6),vec3(1),S(-.6,.3,z.x*-.6+fb(z*4.)*.6)),on(w.y-g));
  vec2 b=w-vec2(3.02,.27);put(k,C(0xa83a2c)*(.75+.4*S(.08,-.08,b.x)),on(box(b-vec2(0,.05),vec2(.075,.055),.003)));put(k,vec3(.97),on(max(abs(b.x)*.8+b.y-.185,.095-b.y)));put(k,C(0xffd36a),on(box(b-vec2(.03,.055),vec2(.014,.018),.002)));put(k,C(0x4a2418),on(box(b-vec2(-.03,.035),vec2(.014,.035),.002)));
  k*=.78+.3*(1.-d*d);k+=vec3(1)*(.55*pow(d,14.)*S(.9,-.6,q.x+q.y*-.8)+.75*S(.10,.02,abs(length(q-vec2(.06,-.06))-.88))*S(-.35,-.75,q.x)*S(-.1,.35,q.y));k+=.35*S(.10,.0,length((q-vec2(.42,.55))*vec2(1.,1.6)));put(c,k,S(1.,.992,d));}
 vec3 w=wood((p-o)*vec2(2.,3.),1.,C(0x3a1810),C(0x8a4426));w*=.45+1.1*S(.24,-.05,abs(p.x-o.x+.05));w+=C(0xffd8a0)*.25*S(.004,.0,abs(p.y-.178));put(c,w,on(bs));put(c,C(0xd9b25a)*(.8+.3*S(.05,.0,abs(p.x-o.x+.03))),on(box(p-vec2(o.x,.135),vec2(.075,.02),.006)));
 return vec4(c,d<.97?1.:0.);}
vec3 live(vec2 p,vec2 uv){vec4 b=bg4(uv);vec3 c=b.rgb;vec2 q=p-vec2(A*.62,.5);if(length(q)<.32){vec2 z=rot(q,.25*sin(T*.21))*.9;z.x+=.02*sin(T*.7+z.y*9.);c=mix(c,vec3(1),clamp(flakes(z*1.1+3.,.8,2.),0.,.95)*S(.32,.29,length(q)));}return c;}
//# ice-rink 0.18
vec4 paint(vec2 p){vec3 c=mix(C(0xdcecf6),C(0xf4fafd),fb(p*2.));c-=.05*fb(p*vec2(9.,9.));float m=0.;for(int i=0;i<26;i++){float f=float(i);vec2 r=h2(vec2(f,1.));vec2 o=vec2((r.x*1.4-.2)*A,r.y*1.6-.3);float R=.25+.9*h1(vec2(f,4.)),d=abs(length(p-o)-R+.01*fb3(p*3.+f)),an=atan(p.y-o.y,p.x-o.x),z=S(.5,.62,gn(vec2(an*2.,f)));m+=S(px*1.5+.0012,0.,d)*z*(.3+.7*h1(vec2(f,6.)));m+=.18*S(.006,0.,d)*z;}
 c=mix(c,C(0x8fb4cd),clamp(m*.6,0.,.75));c+=.10*S(.004,.0,abs(vn(p*170.)-.5)*.02)*0.;float l=box(vec2(p.x-A*.5,0),vec2(.018,9.),0.);put(c,C(0xc83c48)*(1.05-.25*fb(p*20.)),on(l)*.72);float R=abs(length(p-vec2(A*.5,.5))-.30)-.006;put(c,C(0x3a6fc0),on(R)*.62);
 c+=vec3(1)*.35*exp(-abs(rot(p,.4).x-.5-.3*A)*3.)*fb(p*3.);return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);float g=S(.80,.97,gn(p*170.))*S(.55,.9,gn(p*3.+T*.25));return c+g*.35;}
//# ski-lodge 0.10
vec4 paint(vec2 p){float w=.115,i=floor(p.y/w),y=fract(p.y/w),z=sqrt(max(0.,1.-pow(y*2.-1.,2.)));vec3 c=wood(vec2(p.x+i*3.7,(p.y-i*w)*.7+i),1.3,C(0x4a2511),C(0xa8683a));float cr=rg(vec2(p.x*2.+i*5.,y*3.));c*=1.-.5*S(.86,.95,cr)*S(.2,.5,z);c*=.22+.95*z*(.65+.5*y);put(c,mix(C(0xb09a80),C(0x6a5846),vn(p*90.)),S(.10,.05,min(y,1.-y))*.75);
 vec2 o=vec2(A*.80,.60),q=p-o;float f=box(q,vec2(.20,.24),.006);c*=1.-.45*exp(-max(f,0.)*22.);
 if(f<0.){float g=box(q,vec2(.17,.21),.004);vec3 k=wood(q.yx*3.,2.,C(0x3a1c0e),C(0x85502c))*(.7+.5*S(-.03,.0,g));if(g<0.){vec2 u=vec2(q.x+3.,q.y+.5);k=g3(q.y*2.2+.5,C(0x8fb0d0),C(0x4a6ea0),C(0x1c3560));stars(k,q+4.,18.,.8);mts(k,u,.52,.12,3.,2.,C(0x3f5c8a),C(0xc0d6ee),.0);put(k,mix(C(0x12302c),C(0xe4f0f6),S(.5,.75,gn(u*110.))*.7),pines(u,.38,.14,.04,2.));put(k,C(0xc6daea),on(u.y-.37-.01*sin(u.x*20.)));float b=min(abs(q.x),abs(q.y))-.007;put(k,wood(q.yx*3.,2.,C(0x3a1c0e),C(0x7a4826)),on(b));put(k,vec3(.95),S(.02,.0,q.y+.205-.018*fb3(q.xx*20.)));}c=k;}
 c+=C(0xff9040)*.35*exp(-length(p-vec2(A*.35,-.1))*1.7);return vec4(c,f<-.034?1.:0.);}
vec3 live(vec2 p,vec2 uv){vec4 b=bg4(uv);vec3 c=b.rgb;if(b.a>.9)c+=flakes(p*1.8,.6,1.)*.8;float f=.75+.25*fb3(vec2(T*2.2,1.));c+=C(0xff8a38)*.24*f*exp(-length(p-vec2(A*.35,-.1))*1.9);return vig(c,p,.6);}
