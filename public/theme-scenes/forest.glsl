// veil 0.050
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x4e7a55),C(0xa9c98a),C(0xe6edb8));vec2 s=vec2(A*.62,.86);c+=C(0xfff2b8)*.55*exp(-length(p-s)*2.2);
 for(int i=0;i<4;i++){float f=float(i);put(c,mix(C(0x9dbb84),C(0x1f3d2a),(f+1.)/4.),pines(p,.16+.05*(3.-f)-.02,.62-.05*f,.085+.03*f,f+2.)*.92);c=mix(c,C(0xcfe0a6),.20*(1.-f/4.)*S(.6,.1,p.y));}
 for(int i=0;i<5;i++){float f=float(i);trunk(c,p,A*(.06+.225*f+.08*(h1(vec2(f,3.))-.5)),.030+.018*h1(vec2(f,1.)),C(0x120d08),C(0x7a5c3c),f*3.);}
 put(c,mix(C(0x0d1a0e),C(0x2c4a22),fb(p*9.)),on(p.y-hl(p.x,.10,.03,2.5,1.)));
 for(int i=0;i<9;i++){float f=float(i),x=A*(f+.5+(h1(vec2(f,6.))-.5))/9.;vec2 o=vec2(x,.05);for(int k=0;k<7;k++){float g=float(k),a=-1.2+.4*g,L=.13+.05*h1(vec2(g,f));vec2 q=rot(p-o,1.5708-a);q.y+=q.x*q.x*1.5*sign(a);float t=q.x/L;if(t>0.&&t<1.){float w=.028*(1.-t)*(.45+.55*abs(sin(t*44.)));put(c,mix(C(0x16321a),C(0x6fa04a),t*.6+.4*h1(vec2(g,f+3.))),on(abs(q.y)-w));}}}
 vec2 q=vec2(p.x,1.-p.y);float cn=.05+.10*fb(vec2(p.x*3.,1.))+.10*pow(abs(p.x/A-.5)*2.,2.);vec3 k=c;foliage(k,p,17.,C(0x0c1f10),C(0x86b24e),1.);put(c,k,S(cn+.01,cn-.02,q.y+.05*fb3(p*16.)));return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);vec2 s=vec2(A*.62,1.15),d=p-s;float a=atan(d.x,-d.y),r=pow(fb3(vec2(a*9.,T*.05)),2.)*S(1.3,.1,length(d));c+=C(0xf6f0b0)*r*.42*(.5+.7*mist(p,1.));flies(c,p,5.,C(0xf8f4c0)*.35);return vig(c,p,.6);}
