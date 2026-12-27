// veil 0.140
vec4 paint(vec2 p){vec3 c=mix(C(0xd0f4e4),C(0xf0fdf8),p.y);vec3 f=c;foliage(f,p,5.5,C(0x3a9a74),C(0xb8f0d4),1.);float m=S(.42,.56,fb3(p*1.6+2.)+.25*abs(p.x/A-.5)*2.-.05);c=mix(c,f,m*.75);drops(c,p,13.,.45,2.);drops(c,p,27.,.40,7.);return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv+.0012*vec2(sin(T*.7+p.y*5.),0));return mix(c,vec3(1),.16*S(.5,.8,mist(p,1.)));}
