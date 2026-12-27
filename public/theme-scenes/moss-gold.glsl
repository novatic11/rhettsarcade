// veil 0.100
float H(vec2 p){float m=S(.45,.6,fb(p*2.2+3.));return .012*fb(p*11.)+m*(.030*fb(p*26.)+.02);}
vec4 paint(vec2 p){float v=fb(p*2.2+3.),m=S(.47,.56,v);vec3 k=stone(p*1.6,C(0x1c2220),C(0x5a625e));vec3 g=mix(C(0x14300f),C(0x7aa83a),fb(p*42.));k=mix(k,g,m);vec3 c=lite(k,nrm(p,.0018,1.),10.,.04);vec4 q=vor(p*2.7+.25*fb3(p*4.),1.);float e=q.y+.004*fb(p*40.);float cr=S(.017,.010,e);c*=1.-.45*S(.035,.012,e)*(1.-cr);c=mix(c,mix(C(0x7a4a0c),C(0xffe08a),S(.3,.7,fb(p*vec2(20.,24.))))*(.75+.6*S(.012,.0,e)),cr);return vec4(vig(c,p,.4),cr);}
vec3 live(vec2 p,vec2 uv){vec4 b=bg4(uv);return b.rgb*(1.+b.a*1.3*S(.28,.0,abs(p.x*.7+p.y-mod(T*.11,2.9)+.4)));}
