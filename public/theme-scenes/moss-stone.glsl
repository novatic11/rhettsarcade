// veil 0.100
float H(vec2 p){vec4 v=vor(p*vec2(4.6,6.)+.35*fb3(p*4.),.85);float h=S(.0,.22,v.y)*(.6+.4*h1(v.zw))+.18*fb(p*14.);float m=S(.44,.62,fb(p*3.4+2.)+.25*S(.25,.0,v.y));return h*.055+m*.018*(1.+.9*fb(p*70.));}
vec4 paint(vec2 p){vec3 n=nrm(p,.0022,1.);vec4 v=vor(p*vec2(4.6,6.)+.35*fb3(p*4.),.85);float m=S(.44,.60,fb(p*3.4+2.)+.25*S(.25,.0,v.y));vec3 k=stone(p*2.2+v.zw,C(0x3c4240),C(0x9aa196))*(.75+.4*h1(v.zw+4.));k=mix(k,mix(C(0x2a4a16),C(0x9cc04a),fb(p*50.)*.7+.3*fb(p*9.)),m);k*=.35+.65*S(.0,.10,v.y+.2*m);return vec4(lite(k,n,18.,.10*(1.-m)),1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c*=.84+.36*S(.35,.75,fb3(p*vec2(1.4,1.8)+vec2(T*.03,T*.01)));return vig(c,p,.5);}
