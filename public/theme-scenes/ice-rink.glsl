// veil 0.180
vec4 paint(vec2 p){vec3 c=mix(C(0xdcecf6),C(0xf4fafd),fb(p*2.));c-=.05*fb(p*vec2(9.,9.));float m=0.;for(int i=0;i<26;i++){float f=float(i);vec2 r=h2(vec2(f,1.));vec2 o=vec2((r.x*1.4-.2)*A,r.y*1.6-.3);float R=.25+.9*h1(vec2(f,4.)),d=abs(length(p-o)-R+.01*fb3(p*3.+f)),an=atan(p.y-o.y,p.x-o.x),z=S(.5,.62,gn(vec2(an*2.,f)));m+=S(px*1.5+.0012,0.,d)*z*(.3+.7*h1(vec2(f,6.)));m+=.18*S(.006,0.,d)*z;}
 c=mix(c,C(0x8fb4cd),clamp(m*.6,0.,.75));c+=.10*S(.004,.0,abs(vn(p*170.)-.5)*.02)*0.;float l=box(vec2(p.x-A*.5,0),vec2(.018,9.),0.);put(c,C(0xc83c48)*(1.05-.25*fb(p*20.)),on(l)*.72);float R=abs(length(p-vec2(A*.5,.5))-.30)-.006;put(c,C(0x3a6fc0),on(R)*.62);
 c+=vec3(1)*.35*exp(-abs(rot(p,.4).x-.5-.3*A)*3.)*fb(p*3.);return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);float g=S(.80,.97,gn(p*170.))*S(.55,.9,gn(p*3.+T*.25));return c+g*.35;}
