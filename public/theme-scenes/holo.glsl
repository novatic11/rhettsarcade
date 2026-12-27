// veil 0.140
vec4 paint(vec2 p){vec4 v=vor(p*9.,1.);return vec4(h1(v.zw),v.x,fb(p*3.),1);}
vec3 live(vec2 p,vec2 uv){vec3 b=bg(uv);float f=fb3(p*1.2+vec2(T*.05,-T*.03)),a=p.x*.9+p.y*.7+f*1.6+b.r*.22+T*.05;vec3 c=.72+.28*cos(6.2832*(a+vec3(0,.33,.67)));c=mix(c,vec3(.96),.25);float s=pow(.5+.5*sin((a*2.+b.b)*6.28),6.);c+=.22*s;c*=.93+.10*b.r;float g=step(.93,h1(floor(p*190.)));c+=g*pow(.5+.5*sin(T*1.4+h1(floor(p*190.)+3.)*40.+a*20.),8.)*.8;return min(c,1.);}
