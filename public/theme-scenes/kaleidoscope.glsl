// veil 0.140
vec3 live(vec2 p,vec2 uv);
vec4 paint(vec2 p){return vec4(0);}
vec3 live(vec2 p,vec2 uv){vec2 q=p-vec2(A*.5,.5);float r=length(q),a=atan(q.y,q.x)+T*.03,n=6.2832/12.;a=abs(mod(a,n)-n*.5);vec2 z=vec2(cos(a),sin(a))*r;z=z*3.+vec2(T*.05,sin(T*.07)*.6);vec4 v=vor(z*1.5,1.);float h=h1(v.zw),e=v.y;vec2 g=gV;vec3 k=.55+.45*cos(6.28*(h+vec3(0,.33,.67)+T*.012));k*=.62+.55*fb3(z*4.+h*9.)+.3*dot(normalize(g+.001),vec2(-.5,.6));k+=.40*S(.10,.02,length(g-vec2(-.12,.14)));k=mix(C(0x14101c),k,S(.012,.030,e));k+=C(0xffe8b0)*.35*S(.02,.0,abs(e-.035));return vig(k,p,.45);}
