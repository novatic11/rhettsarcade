// veil 0.120
float dn(float x,float s,float b,float a){float y=vn(vec2(x*1.3+s*5.,s));return b+a*(y-.5)*2.+a*.12*sin(x*7.+s);}
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xf8d9a4),C(0xf6c98a),C(0x6fb0cf));sun(c,p,vec2(A*.76,.72),.045,C(0xffedb8));clouds(c,p,.32,.8,vec2(A*.76,.7),C(0xfff4de),C(0xe7b98e),.6);mts(c,p,.42,.05,1.6,3.,C(0xcf9a78),C(0xe9bd92),0.);
 for(int i=0;i<4;i++){float f=float(i),b=.40-.11*f,t=dn(p.x,f+1.,b,.055+.02*f),m=on(p.y-t);if(m<=0.)continue;float e=.02,sl=(dn(p.x+e,f+1.,b,.055+.02*f)-t)/e,d=t-p.y;float cx=p.x-d*(1.6-.2*f)*(.6+.5*vn(vec2(p.x*2.,f)));float s2=(dn(cx+e,f+1.,b,.055+.02*f)-dn(cx,f+1.,b,.055+.02*f))/e;float l=S(-.10,.14,-s2*-1.+0.);float rp=sin((p.y*170./(1.+f*.5)+p.x*26.+fb3(p*7.)*13.));vec3 k=mix(C(0xa8602f),C(0xf4c983),l);k*=.96+.05*rp*(f/3.+.3)*l;k*=.9+.16*fb(p*vec2(14.,40.));k=mix(k,C(0xf0c391),.45*(1.-f/3.));put(c,k,m);}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){float h=S(.52,.40,p.y)*S(.25,.38,p.y);vec3 c=bg(uv+vec2(.0025,.0015)*h*sin(vec2(p.y*160.+T*3.,p.y*120.-T*2.)));c=mix(c,C(0xffe2ac),.30*S(.40,.1,p.y)*S(.45,.8,fb3(p*vec2(3.,16.)-vec2(T*.35,0))));return c;}
