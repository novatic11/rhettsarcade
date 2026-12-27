// veil 0.100
float H(vec2 p){float a=0.;vec2 q=p+.3*vec2(fb3(p*1.1),fb3(p*1.1+5.));return .16*fb3(q*1.7)+.02*sin(q.x*9.+q.y*7.);}
vec3 env(vec3 r){float y=r.y+.25*vn(r.xz*3.);vec3 c=y>0.?mix(C(0xf4f8ff),C(0x5a7898),S(.0,.8,y)):mix(C(0x14181f),C(0x8a94a4),S(-.02,-.8,y));return c+vec3(1)*S(.05,.0,abs(y-.32))*.6;}
vec4 paint(vec2 p){return vec4(nrm(p,.006,1.)*.5+.5,1);}
vec3 live(vec2 p,vec2 uv){vec2 q=p+vec2(T*.018,sin(T*.15)*.05);vec3 n=nrm(q,.006,3.);vec3 r=reflect(vec3((p.x/A-.5)*.5,(p.y-.5)*.5,-1.),n);r=normalize(r);vec3 c=env(r);c*=mix(vec3(1),C(0xb8c8e8),.35);return c*.88;}
