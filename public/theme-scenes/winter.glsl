// veil 0.100
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x3a5f7a),C(0x17364a),C(0x081a24));stars(c,p,13.,.9);moon(c,p,vec2(A*.82,.82),.05,C(0xfff2d8));mts(c,p,.42,.10,1.5,2.,C(0x1a3a4f),C(0x5f88a4),.05);
 float a=pines(p,.27,.20,.055,2.);put(c,mix(C(0x0c2a2c),C(0xa8c6d2),S(.45,.75,gn(p*vec2(70.,110.)))*.55),a);
 float b=pines(p,.15,.30,.12,6.);put(c,mix(C(0x07201d),C(0xdcecf2),S(.5,.72,gn(p*vec2(60.,95.)+3.))*.75),b);
 float s=hl(p.x,.15,.035,2.,3.);put(c,mix(C(0x9cc0d6),C(0xeaf5fa),fb(p*vec2(3.,9.)))*(.62+.6*S(.0,.2,p.y)),on(p.y-s));
 vec2 q=p-vec2(A*.60,.145);float w=box(q-vec2(0,.035),vec2(.075,.035),.002);put(c,wood(q*4.,1.,C(0x2a1710),C(0x5c3824)),on(w));float r=max(abs(q.x)*.62+q.y-.128,.062-q.y);put(c,mix(C(0xc4dbe6),vec3(1),fb(q*30.)),on(r));
 for(int i=0;i<3;i++){float x=float(i)*.05-.05;float d=box(q-vec2(x,.036),vec2(.011,.015),.001);put(c,C(0xffc860)*(1.1-.3*length((q-vec2(x,.036))/.02)),on(d));c+=C(0xff9a30)*.30*exp(-length(q-vec2(x,.03))/.03);}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);steam(c,p,vec2(A*.63,.27),.012,.3,C(0xa9bccb),.5);for(int i=0;i<34;i++){float f=float(i),x=(f+.5)/34.*A,y=.965-.035*pow(abs(sin(x*3.2)),1.)*1.;float d=length(p-vec2(x,y)),k=mod(f,3.);vec3 t=k<1.?C(0xff5040):k<2.?C(0xffc84a):C(0x5ad88a);float b=.55+.45*sin(T*1.4+f*2.1);c+=t*b*(1.1*S(.0065,.002,d)+.5*exp(-d/.018));}c+=vec3(.9,.95,1.)*flakes(p,.9,1.5)*.85;return vig(c,p,.4);}
