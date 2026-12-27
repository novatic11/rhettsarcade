// veil 0.140
float H(vec2 p){float w=p.y*3.+.45*sin(p.x*1.7)+.5*fb3(p*1.6);return .032*fb(vec2(p.x*2.4,w*7.))+.018*sin(w*16.)*.6+.005*fb(p*34.);}
vec4 paint(vec2 p){float w=p.y*1.25+.20*sin(p.x*1.7)+.32*fb3(p*1.7)+.05*fb(p*9.);vec3 k=C(0xff7fa8);k=mix(k,C(0xffa860),S(.30,.42,w));k=mix(k,C(0xffe07a),S(.58,.68,w));k=mix(k,C(0xa8e08a),S(.82,.94,w));k=mix(k,C(0x8ad8e8),S(1.10,1.22,w));k=mix(k,vec3(1),.18+.20*fb(p*5.));vec3 c=lite(k,nrm(p,.003,1.),12.,.10)*1.04;c+=.15*S(.82,.95,gn(p*190.));return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);return mix(c,vec3(1),.20*S(.48,.78,mist(p,1.)));}
