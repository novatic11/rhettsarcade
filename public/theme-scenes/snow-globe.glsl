// veil 0.120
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
