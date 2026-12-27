// veil 0.180
vec4 paint(vec2 p){float hz=.46;vec3 c=g3(clamp((p.y-hz)/.54,0.,1.),C(0xf6eee6),C(0xa9d0ee),C(0x4a90cc));clouds(c,p,.55,.8,vec2(A*.6,1.2),C(0xffffff),C(0xa3bdd4),S(hz,.6,p.y));mts(c,p,hz+.02,.03,2.,3.,C(0x8a9fbe),C(0xbccadd),.0);
 if(p.y<hz){float d=hz-p.y,z=.16/(d+.012);vec2 q=vec2((p.x-A*.5)*z*3.,z*4.2);vec4 v=vor(q+.15*fb3(q*2.),.75);float r=S(.13,.02,v.y),n=fb(q*3.);vec3 k=mix(C(0xdfe9f2),C(0xffffff),n);k=mix(k,C(0xb4c6d8),S(.2,.10,v.y)*.45);k=mix(k,vec3(1),r*.9);k*=.93+.10*S(.0,.3,gV.x+gV.y);k=mix(k,C(0xd2e4f2),exp(-d*16.)*.9);c=k;}return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){float h=S(.52,.46,p.y)*S(.38,.45,p.y);vec3 c=bg(uv+vec2(.002*sin(p.y*200.+T*3.),.003*sin(p.x*18.+T))*h);if(p.y<.46){vec3 r=blur(vec2(uv.x,.92-uv.y),3.);c=mix(c,r,.42*S(.12,.45,p.y));}return c;}
