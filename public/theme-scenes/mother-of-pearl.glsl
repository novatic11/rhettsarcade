// veil 0.160
vec4 paint(vec2 p){vec2 q=p+.25*vec2(fb(p*1.6),fb(p*1.6+4.));float r=length(q-vec2(-.2,-.35))*26.+3.*fb(p*3.);return vec4(fract(r)*.0+S(.0,.5,fract(r))*S(1.,.5,fract(r)),fb(p*2.3),vn(vec2(floor(r)*3.,2.)),1);}
vec3 live(vec2 p,vec2 uv){vec3 b=bg(uv);float a=b.g*2.6+b.b*.35+p.x*.35-p.y*.25+T*.030+.10*fb3(p*3.+T*.05);vec3 c=.86+.13*cos(6.2832*(a+vec3(.02,.36,.60)));c*=.93+.09*b.r;c+=.10*pow(.5+.5*sin(a*9.+b.r*2.),5.);return min(c,1.);}
