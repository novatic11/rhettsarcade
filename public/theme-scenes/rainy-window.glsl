// veil 0.060
vec4 paint(vec2 p){
 vec3 c=g3(p.y,C(0x1a2433),C(0x41506a),C(0x202b40));c+=C(0xc98a5a)*.22*exp(-abs(p.y-.42)*7.);
 clouds(c,p+vec2(0,.1),.7,1.3,vec2(A*.6,.3),C(0x6d7a92),C(0x232d3f),.6*S(.4,.8,p.y));
 for(int i=0;i<3;i++){float f=float(i);city(c,p,.12+.03*f,.62-.15*f,.17-.025*f,f*3.+2.,mix(C(0x33415a),C(0x121a28),f/2.),C(0xffc878),.30);}
 put(c,C(0x10161f),S(.2,.1,p.y));
 // out-of-focus street lamps, signs and traffic
 for(int i=0;i<46;i++){float f=float(i);vec2 r=h2(vec2(f,3.)),o=vec2(r.x*A,.10+.50*r.y*r.y);float z=.013+.034*h1(vec2(f,8.)),d=length(p-o)/z,k=h1(vec2(f,5.));
  vec3 t=k<.42?C(0xffb45a):k<.60?C(0xff5a4a):k<.74?C(0xfff0d0):k<.86?C(0x5fc6ff):C(0x58e0a0);c+=t*S(1.06,.94,d)*(.30+.34*pow(min(d,1.),5.))*(.7+.7*k);c+=t*.07*exp(-d*.9);
  if(o.y<.3)c+=t*.16*exp(-abs(p.x-o.x)/(z*.55))*S(o.y,.0,p.y)*S(-.02,.06,p.y);}
 return vec4(c,1);}
vec2 drops(vec2 p,float s,float sd){ // sliding drops: x height, y cleared trail
 vec2 a=vec2(6.,1.),q=p*s;q.y+=T*.42;vec2 g=a*2.;float id0=floor(q.x*g.x);q.y+=h1(vec2(id0,sd))*9.;vec2 id=floor(q*g),n=vec2(h1(id+sd),h1(id+sd+4.)),u=fract(q*g)-vec2(.5,0);
 float x=(n.x-.5)*.7,wy=p.y*s*14.;x+=(.38-abs(x))*sin(wy+sin(wy*.7))*pow(abs(sin(wy*.31+n.y*6.)),3.)*.6;
 float t=fract(T*.23+n.y),y=(S(0.,.86,t)*S(1.,.86,t)-.5)*.86+.5;vec2 o=vec2(x,y);float d=length((u-o)*a.yx*vec2(1.,1.)*vec2(1.,1.)/vec2(1.,1.));
 d=length(vec2(u.x-x,(u.y-y)*g.x/g.y/1.35));float m=S(.36,.0,d)*step(.25,n.x);
 float r=sqrt(S(1.,y,u.y)),tr=S(.24*r,.14*r*r,abs(u.x-x))*S(-.02,.02,u.y-y)*r*step(.25,n.x);
 float yy=fract(p.y*s*10.)+(u.y-.5),dd=length(vec2(u.x-x,(fract(q.y*g.y*7.)-.5)*.55));float bead=S(.17*r,.0,dd)*tr;
 return vec2(m+bead*.8,tr);}
float still_(vec2 p){float m=0.;for(int i=0;i<3;i++){float f=float(i),s=24.+f*19.;vec2 q=p*s+f*7.3,g=floor(q),r=h2(g+f*3.);vec2 u=q-g-.3-.4*r;float n=h1(g+f*11.),b=S(0.,.08,fract(n*9.+T*.035))*S(1.,.7,fract(n*9.+T*.035));float z=.10+.17*n;m+=S(z,.0,length(u*vec2(1.,.86)))*b*step(.35,n)*(1.-f*.22);}return m;}
vec2 wet(vec2 p){vec2 a=drops(p,.95,1.),b=drops(p*1.0+.37,1.75,5.);float s=still_(p);return vec2(S(.28,1.,s+a.x+b.x),max(a.y,b.y));}
vec3 live(vec2 p,vec2 uv){
 vec2 w=wet(p),e=vec2(.0016,0),n=vec2(wet(p+e.xy).x-w.x,wet(p+e.yx).x-w.x);
 float fog=mix(3.7,.6,clamp(w.y+S(.05,.3,w.x),0.,1.))+.6*fb3(p*4.);
 vec2 o=n*vec2(.42/A,.42);vec3 c=blur(uv-o,w.x>.04?.8:fog);
 float hz=(1.-clamp(w.y*1.2+S(.05,.3,w.x),0.,1.))*(.55+.5*fb3(p*3.+2.));c=mix(c,C(0x7f91ad),hz*.15);
 float l=dot(normalize(vec3(-n*7.,1.)),normalize(vec3(-.5,.8,.6)));c+=C(0xdceaff)*pow(max(l,0.),34.)*S(.08,.4,w.x)*.75;c*=1.-.30*S(.02,.3,w.x)*S(.1,-.5,l-.55);
 return vig(c,p,.55);}
