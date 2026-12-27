// veil 0.160
float ve(vec2 p,float s){vec2 w=p+.35*vec2(fb(p*2.+s),fb(p*2.+s+7.));return abs(fbn(w*2.1+s*3.,5)-.5);}
vec4 paint(vec2 p){vec2 q=rot(p,.5);vec3 c=mix(C(0xf6f4f0),C(0xd8d6d4),S(.35,.75,fb(q*1.6)));c=mix(c,C(0x8e9096),.55*S(.045,.0,ve(q,1.))*S(.3,.7,fb(q*2.+4.)));c=mix(c,C(0x6a6c74),.75*S(.012,.0,ve(q,1.)));c=mix(c,C(0x9a9aa0),.5*S(.010,.0,ve(q*1.8,5.)));float g=ve(q*.8,9.);c=mix(c,mix(C(0x9a6c24),C(0xf6dc98),vn(p*60.)),S(.0075,.003,g)*S(.42,.6,fb(q*1.5+11.)));return vec4(c*(.98+.03*vn(p*300.)),1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);float g=S(.18,.45,(c.r-c.b));float s=S(.20,.0,abs(p.x*.8+p.y-mod(T*.12,3.2)+.4));return c+c*s*(.06+.8*g);}
