// veil 0.060
float H(vec2 p){vec4 v=vor(p*2.6+.25*fb3(p*3.),1.);float id=h1(v.zw);vec2 d=h2(v.zw+5.)-.5;return .10*dot(p,d)*2.+.012*sin(length(p-h2(v.zw+9.)*vec2(A,1.))*70.)*.35+.02*S(.0,.05,v.y);}
vec4 paint(vec2 p){vec3 n=nrm(p,.002,3.2);vec4 v=vor(p*2.6+.25*fb3(p*3.),1.);vec3 r=reflect(vec3(0,0,-1),n);vec3 c=C(0x07070b);float s=fb3(r.xy*2.5+3.);c+=C(0x5a5a80)*pow(S(.35,.85,s),2.)*.75;c+=C(0xc8c0ff)*pow(clamp(dot(n,normalize(vec3(-.45,.5,.8))),0.,1.),50.)*.8;c+=C(0x8a7ac0)*.28*S(.045,.0,v.y);c+=C(0x401a60)*.35*S(.4,.8,fb(p*2.));return vec4(c,h1(v.zw));}
vec3 live(vec2 p,vec2 uv){vec4 b=bg4(uv);vec3 c=b.rgb;float a=.5+.5*sin(T*.35+b.a*6.283+p.x*2.);c*=.75+.7*a;c+=C(0x9a70ff)*.05*pow(a,4.);return vig(c,p,.5);}
