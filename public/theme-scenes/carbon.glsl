// veil 0.100
float H(vec2 p){vec2 q=p*34.,i=floor(q),f=fract(q)-.5;float o=mod(i.x+floor(i.y/2.)*0.+i.y,4.);bool v=o<2.;float a=v?f.x:f.y;return .010*sqrt(max(0.,1.-a*a*3.6));}
vec4 paint(vec2 p){vec2 q=p*34.,i=floor(q),f=fract(q);float o=mod(i.x+i.y,4.);bool v=o<2.;vec3 n=nrm(p,.0012,1.);float th=v?f.x:f.y;float al=v?i.y+f.y:i.x+f.x;vec3 c=lite(v?C(0x2c3036):C(0x1a1d22),n,18.,.30);c*=.82+.30*S(.2,.8,gn(vec2(th*16.+i.x*3.,al*.7)));c*=.55+.45*S(.0,.12,min(th,1.-th));c*=.55+1.1*exp(-length(p-vec2(A*.3,.95))*1.3);return vec4(vig(c,p,.4),1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);float x=p.x*.7+p.y-mod(T*.10,3.4)+.4;return c*(1.+1.3*S(.35,.0,abs(x)))+C(0xb8d0ff)*.035*S(.12,.0,abs(x+.25));}
