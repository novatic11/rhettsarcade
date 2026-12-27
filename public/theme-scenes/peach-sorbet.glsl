// veil 0.140
float H(vec2 p){vec2 q=p+.05*vec2(fb3(p*3.),0);float w=q.y*7.+.9*sin(q.x*2.2)+.8*fb3(p*2.);return .030*pow(.5+.5*sin(w*2.6),.7)+.012*fb(vec2(p.x*3.,w*2.6)*vec2(1.,3.))+.005*fb(p*30.);}
vec4 paint(vec2 p){vec3 n=nrm(p,.003,1.);vec3 k=mix(C(0xffa884),C(0xffe0c8),S(.3,.75,fb(p*2.)));k=mix(k,C(0xf87858),.35*S(.55,.8,fb(p*vec2(2.,6.)+5.)));vec3 c=lite(k,n,12.,.12)*1.02;c+=.16*S(.8,.95,gn(p*190.));return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c=mix(c,vec3(1.,.95,.9),.22*S(.45,.75,mist(p,1.)));return c;}
