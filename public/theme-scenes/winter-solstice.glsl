// veil 0.060
vec4 paint(vec2 p){vec3 c=g3(p.y*1.1,C(0x6b4a5c),C(0x23305f),C(0x070d24));c+=C(0xff9a4a)*.5*exp(-length((p-vec2(A*.5,.24))*vec2(.6,1.6))*5.);stars(c,p,15.,1.);mts(c,p,.30,.06,1.8,7.,C(0x18234a),C(0x4a5688),.0);
 put(c,mix(C(0x33467c),C(0x8ea6d6),fb(p*vec2(3.,14.))*S(.0,.3,p.y)+.1),on(p.y-hl(p.x,.24,.03,1.5,2.)));
 for(int i=0;i<7;i++){float f=float(i),x=A*.5+(f-3.)*.085,h=.12+.03*h1(vec2(f,1.));vec2 q=p-vec2(x,.235+h*.5);float d=box(q,vec2(.018+.004*h1(vec2(f,2.)),h*.5),.006);vec3 k=stone(p*2.+f,C(0x0c1022),C(0x3a4058));k+=C(0xff9a4a)*.35*S(.012,.02,abs(q.x));put(c,k,on(d));if(f<6.&&h1(vec2(f,9.))>.3)put(c,stone(p*2.,C(0x0c1022),C(0x3a4058)),on(box(p-vec2(x+.042,.235+.145),vec2(.058,.011),.004)));}
 return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);if(p.y>.4)c*=.75+.35*twk(p);c+=C(0xffa050)*.12*(.8+.2*sin(T*.6))*glow(p,vec2(A*.5,.26),.16);c+=vec3(.75,.85,1.)*flakes(p,.5,.8)*.7;return vig(c,p,.4);}
