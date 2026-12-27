// veil 0.160
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xf4e8e4),C(0xcfe4f4),C(0x86b7de));sun(c,p,vec2(A*.74,.52),.022,C(0xfff0d0));clouds(c,p,.45,1.,vec2(A*.74,.5),C(0xffffff),C(0xa9c6de),.7);mts(c,p,.42,.12,1.3,1.,C(0x7fa6cb),C(0xe6f1fb),.02);mts(c,p,.33,.07,2.,4.,C(0x6f9cc6),C(0xf6fbff),.02);
 float s=.27+.03*fb3(p.xx*2.);vec3 k=mix(C(0xf8fcff),C(0xb8d4ea),fb(p*vec2(3.,16.))*.9);k*=.93+.10*rg(p*vec2(5.,30.));put(c,k,on(p.y-s));
 vec4 v=vor(p*vec2(5.,16.)*(1.+(.2-p.y)),.8);float cr=S(.05,.0,v.y)*S(.2,.1,p.y);put(c,C(0x5fa4cf),cr*.7);return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c=mix(c,vec3(1),.55*S(.36,.2,p.y)*S(.08,.25,p.y)*mist(p*vec2(1.,1.6)+vec2(T*.05,0),1.3));c=mix(c,vec3(1),clamp(flakes(p,1.,3.),0.,.95));return c;}
