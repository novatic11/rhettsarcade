// veil 0.040
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0x2a3f7a),C(0x131f4a),C(0x050818));stars(c,p,14.,1.);vec2 m=vec2(A*.62,.70);moon(c,p,m,.115,C(0xfdf6e0));clouds(c,p,.46,.9,m,C(0xa8b8e0),C(0x141d42),.75*S(.4,.55,p.y));mts(c,p,.42,.035,2.2,7.,C(0x070b1c),C(0x202c58),0.);return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){float hz=.40;vec3 c;if(p.y>hz)c=bg(uv);else{c=water(p,hz,C(0x050a1e),.85,.9);float d=hz-p.y,k=1./(d+.05);float n=fb3(vec2(p.x*(4.+k*1.2),k*7.+T*.8)),w=.03+d*.40;c+=C(0xfff2cc)*exp(-pow((p.x-A*.62)/w,2.))*S(.50,.72,n)*.95;}return vig(c,p,.45);}
