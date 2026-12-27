// veil 0.080
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x8a9a80),C(0xc9d6c4),C(0xe6eee2));put(c,C(0xa3b5a0),pines(p,.10,1.0,.10,2.)*.7);
 for(int i=0;i<16;i++){float f=float(i),l=floor(f/4.),x=A*(h1(vec2(f,4.))*1.1-.05),w=.018+.016*l+.02*h1(vec2(f,5.));if(l>2.)x=A*(.04+.31*(f-12.)+.05*h1(vec2(f,1.)));vec3 h=C(0xc2d0c0);float z=(l+1.)/4.;trunk(c,p+vec2(0,(3.-l)*-.04),x,w,mix(h,C(0x1f0f0a),z),mix(h,C(0xb4623c),z),f*2.+1.);if(fract(f/4.)>.7)c=mix(c,h,.16);}
 float g=hl(p.x,.09,.025,3.,2.);vec3 k=mix(C(0x1a1a10),C(0x56642e),fb(p*vec2(9.,22.)));put(c,k,on(p.y-g));for(int i=0;i<12;i++){float f=float(i);vec2 o=vec2(A*(f+h1(vec2(f,9.)))/12.,.045);for(int j=0;j<7;j++){float a=-1.25+.41*float(j),L=.09+.05*h1(vec2(f,float(j)));vec2 q=rot(p-o,1.5708-a);q.y+=q.x*q.x*2.*sign(a);float t=q.x/L;if(t>0.&&t<1.)put(c,mix(C(0x20401c),C(0x86ad58),t),on(abs(q.y)-.021*(1.-t)*(.4+.6*abs(sin(t*40.)))));}}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c=mix(c,C(0xdfe8dc),.55*S(.75,.05,p.y)*S(.35,.75,mist(p,1.1)));vec2 d=p-vec2(A*.45,1.2);c+=C(0xfff4d0)*.22*pow(fb3(vec2(atan(d.x,-d.y)*8.,T*.04)),2.);return vig(c,p,.5);}
