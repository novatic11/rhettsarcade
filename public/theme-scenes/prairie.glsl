// veil 0.160
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xfbe6bc),C(0xa9d0e6),C(0x4f93c6));clouds(c,p,.62,.8,vec2(A*.25,1.),C(0xfffaf0),C(0x9ab0c4),.95);hill(c,p,.33,.02,1.4,1.,C(0xb8b27a));put(c,mix(C(0xc09a4a),C(0xe8cd86),fb(p*vec2(3.,30.))),on(p.y-hl(p.x,.29,.02,1.2,5.)));
 vec2 q=p-vec2(A*.80,.29);put(c,C(0x6a5a48),on(max(abs(q.x)-.012+.03*q.y,abs(q.y-.07)-.07)));for(int i=0;i<4;i++){vec2 w=rot(q-vec2(0,.15),float(i)*1.571+.4);put(c,C(0x7f6a52),on(box(w-vec2(.045,.008),vec2(.04,.009),.001)));}
 for(int i=0;i<4;i++){float f=float(i);grass(c,p,.10-.06*f,.20+.02*f,.007+.001*f,f+2.,mix(C(0xa87c30),C(0x6a4716),f/3.),mix(C(0xf0d890),C(0xe0a94a),f/3.));}return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){float w=sin(p.x*5.-T*1.3+2.*fb3(p*2.-T*.2));vec3 c=bg(uv+vec2(.006*w*S(.34,.05,p.y),0));c*=1.+.10*w*S(.33,.2,p.y);return c;}
