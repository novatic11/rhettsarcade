// veil 0.050
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x4a5a6c),C(0x2f3b4d),C(0x10161f));
 clouds(c,p,.95,.75,vec2(A*.35,-.2),C(0x8b9bb0),C(0x141b26),S(.22,.5,p.y));clouds(c,p+4.,.62,1.7,vec2(A*.35,0),C(0x76869c),C(0x1a2230),.8*S(.35,.7,p.y));
 mts(c,p,.25,.07,1.6,2.,C(0x1f2935),C(0x35424f),0.);mts(c,p,.17,.06,2.4,5.,C(0x131a22),C(0x253039),0.);
 put(c,C(0x0b1015),pines(p,.07+.02*fb3(p.xx*3.),.13,.035,3.));return vec4(c,1);}
float bolt(vec2 p,float x,float s){float y=p.y,k=x+(fb(vec2(y*5.,s))-.5)*.35+(vn(vec2(y*34.,s))-.5)*.03;float d=abs(p.x-k),b=.0011/(d+.0008);float k2=k+(y<.6?(.6-y)*.55*(h1(vec2(s,2.))>.5?1.:-1.):9.)+(vn(vec2(y*30.,s+4.))-.5)*.04;return (b+.5*.0008/(abs(p.x-k2)+.0008)*S(.36,.5,y))*S(.2,.24,y);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv+vec2(.004*sin(T*.05),0));
 float k=floor(T/7.),f=fract(T/7.)*7.,x=A*(.25+.6*h1(vec2(k,1.))),a=exp(-f*7.)+.7*exp(-abs(f-.32)*22.);
 c+=c*a*(1.5*exp(-length(p-vec2(x,.75))*1.6))+C(0xa8c0ff)*a*.22*exp(-length(p-vec2(x,.8))*2.);c+=C(0xe4ecff)*bolt(p,x,k)*a*.8;
 c=mix(c,C(0x6a7a8e),.20*S(.4,.05,p.y)*mist(p,1.));c+=C(0xaebfd6)*rain(p,.20,2.6)*.42;return vig(c,p,.5);}
