// veil 0.080
float H(vec2 p){vec2 q=p*vec2(1.1,2.4);q+=.55*vec2(fb3(q*1.6),fb3(q*1.6+5.));return .006*sin(fb(q*1.5)*62.);}
vec4 paint(vec2 p){vec3 n=nrm(p,.0015,1.);vec2 q=p*vec2(1.1,2.4);q+=.55*vec2(fb3(q*1.6),fb3(q*1.6+5.));float s=.5+.5*sin(fb(q*1.5)*62.);vec3 k=mix(C(0x24282e),C(0xc0c8d0),S(.25,.85,s));vec3 c=lite(k,n,40.,.35);c*=.90+.14*fb(p*vec2(3.,170.));c*=.75+.5*S(-.2,1.,sin(p.x*1.6+p.y*1.3+.4));return vec4(vig(c,p,.4),s);}
vec3 live(vec2 p,vec2 uv){vec4 b=bg4(uv);float s=fract(T*.06)*3.4-.9;float l=S(.32,.0,abs(p.x*.8+p.y*.5-s));return b.rgb*(1.+.75*l*(.3+b.a))+C(0x9ac0ff)*.05*l;}
