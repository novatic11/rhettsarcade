// veil 0.100
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xf4eecb),C(0xc7e0d8),C(0x7fb6d2));clouds(c,p,.6,.9,vec2(A*.3,1.),C(0xffffff),C(0xa8c4cc),.9);mts(c,p,.62,.08,1.2,5.,C(0x6f9aa0),C(0xa9c8bd),0.);
 for(int i=0;i<4;i++){float f=float(i),b=.56-.15*f,h=.12+.02*f,t=hl(p.x,b,h,1.1+.1*f,f+3.);float m=on(p.y-t);if(m<=0.)continue;float d=t-p.y;float n=d*(26.-3.*f)*(1.+.25*fb3(p*2.))+.8*fb3(p*3.+f);float u=fract(n),id=floor(n);vec3 k=mix(C(0x5f9a30),C(0xb8d860),h1(vec2(id,f))*.7+.3*S(1.,.3,u));k*=.85+.3*vn(p*vec2(180.,60.));k=mix(k,C(0x2c4a1c),S(.74,.90,u));k=mix(k,C(0xd8f0c8),S(.10,.0,u)*.7);k=mix(k,C(0xcfe0b8),.5*(1.-f/3.)*(1.-f/3.));put(c,k,m);}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c*=1.-.14*S(.5,.75,fb3(p*vec2(1.,2.)-vec2(T*.03,0)))*step(p.y,.6);c=mix(c,vec3(1),.5*S(.6,.25,p.y)*S(.55,.85,mist(p,1.3)));return c;}
