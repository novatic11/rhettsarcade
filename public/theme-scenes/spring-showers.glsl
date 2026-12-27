// veil 0.150
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xe8f2ea),C(0xcfe3ea),C(0x9fbccb));clouds(c,p,.72,.9,vec2(A*.3,1.4),C(0xf7fbfd),C(0x9fb4c2),.9*S(.3,.6,p.y));
 hill(c,p,.36,.10,1.4,1.,C(0xa9c9b4));hill(c,p,.27,.09,1.9,2.,C(0x86b58e));hill(c,p,.17,.06,2.1,4.,C(0x5f9c68));
 for(int i=0;i<3;i++){float f=float(i);grass(c,p,-.02,.17-.03*f,.006,f+3.,C(0x2c6a3c),mix(C(0x6db85e),C(0xa8d878),f/2.));}
 for(int i=0;i<16;i++){float f=float(i),x=A*(f+h1(vec2(f,2.)))/16.,y=.06+.11*h1(vec2(f,3.)),z=.014+.008*h1(vec2(f,4.));vec2 q=p-vec2(x,y);put(c,C(0x3f7a3c),on(abs(q.x+.01*q.y)-.0016)*step(q.y,0.));float an=atan(q.y,q.x),d=length(q)/z,pe=.72+.28*cos(an*6.+f);vec3 k=f-5.*floor(f/5.)<2.?C(0xff8fb0):h1(vec2(f,7.))>.5?C(0xffd65a):C(0xb48cf0);put(c,k*(.7+.35*d),S(pe+.08,pe-.04,d));put(c,C(0xf2a51e),S(.32,.24,d));}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv+vec2(.003*sin(T*1.3+p.x*9.)*S(.25,.0,p.y),0));c=mix(c,C(0xf2f8fa),.35*S(.5,.15,p.y)*S(.1,.3,p.y)*mist(p,1.));c=mix(c,C(0x6f9ab2),clamp(rain(p,.12,1.9)*.55,0.,.5));return c;}
