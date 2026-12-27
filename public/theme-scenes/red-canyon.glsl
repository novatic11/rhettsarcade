// veil 0.060
vec3 rock(vec2 p,float s,vec3 a,vec3 b,vec3 d){float y=p.y+.02*fb3(p*vec2(2.,5.)+s),v=vn(vec2(y*34.,s)),w=vn(vec2(y*110.,s+2.));vec3 k=mix(a,b,v);k=mix(k,d,S(.62,.8,w)*.6);float q=rg(vec2(p.x*7.+s,p.y*1.4)),r=rg(vec2(p.x*7.+s+.12,p.y*1.4));return k*(.55+.75*clamp(.5+(q-r)*2.6,0.,1.))*(.85+.3*fb(p*30.));}
float mesa(float x,float s,float b,float h,float f){float n=vn(vec2(x*f+s*7.,s));return b+h*(S(.42,.50,n)*.7+S(.62,.67,n)*.3)+.01*vn(vec2(x*40.,s));}
vec4 paint(vec2 p){vec3 c=g3(p.y,C(0xffd9a4),C(0xf7a86a),C(0x3f6f9c));sun(c,p,vec2(A*.42,.60),.035,C(0xffe0a8));clouds(c,p,.42,.9,vec2(A*.4,.5),C(0xffe4c0),C(0xc77a62),.8);
 for(int i=0;i<4;i++){float f=float(i),t=mesa(p.x,f+2.,.40-.11*f,.24-.02*f,1.6-.12*f);vec3 k=rock(p,f,C(0x7a2f18),C(0xd9723a),C(0xf2b27a));k=mix(k,C(0xf0a878),.62*(1.-f/3.));put(c,k,on(p.y-t));}
 for(int i=0;i<2;i++)grass(c,p,-.02,.07,.02,float(i)+8.,C(0x2a1a0c),C(0x9a8a4a));return vec4(c,1);}
vec3 live(vec2 p,vec2 uv){vec3 c=bg(uv);c=mix(c,C(0xffcf9a),.22*S(.5,.1,p.y)*mist(p,1.));for(int i=0;i<2;i++){float f=float(i);vec2 q=p-vec2(A*(.5+.3*sin(T*.05+f*2.)),.80+.05*cos(T*.07+f));float x=abs(q.x),y=.25*x;put(c,C(0x2a120c),on(abs(q.y-y)-.0022*(1.-x/.02))*step(x,.02));}return vig(c,p,.4);}
