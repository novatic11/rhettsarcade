// veil 0.080
float pet(vec2 q,float N,float R,float w){float a=atan(q.y,q.x),r=length(q),s=abs(fract(a/6.2832*N)-.5)*2.;return r-R*(1.-w*s*s);}
float H(vec2 p){vec2 q=p-vec2(A*.68,.50);float r=length(q),h=0.;for(int i=0;i<4;i++){float f=float(i);float d=pet(rot(q,f*.33),8.+2.*step(2.,f),.36-.082*f,.42);h+=.020*S(.0,-.035,d);}h+=.018*sqrt(max(0.,1.-r*r/.0018));float b=abs(r-.42);h+=.020*sqrt(max(0.,1.-b*b/.0004));vec2 g=vec2(p.x*9.+.5*mod(floor(p.y*18.),2.),p.y*18.),u=fract(g)-vec2(.5,.0);float cl=length(u*vec2(1.,.55));if(r>.445)h+=.007*S(.05,.0,abs(cl-.44))+.006*S(.05,.0,abs(cl-.27));return h+.004*fb(p*8.);}
vec4 paint(vec2 p){vec3 n=nrm(p,.0018,1.);float v=fb(p*2.+.7*fb(p*3.));vec3 k=mix(C(0x1a6a4a),C(0xa0dcb4),S(.25,.75,v));k=mix(k,C(0xe4f4dc),S(.6,.8,fb(rot(p,.6)*vec2(1.5,5.)))*.5);vec3 c=lite(k,n,34.,.42)+C(0x2a9a6a)*.10;return vec4(vig(c,p,.5),1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);return c*(.94+.22*S(.45,.8,fb3(p*1.3+vec2(T*.06,0))));}
