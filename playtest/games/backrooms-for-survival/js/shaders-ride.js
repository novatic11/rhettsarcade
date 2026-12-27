// The rides between levels: one full-screen tunnel, drawn in 21 different ways. It hides the next level loading.
import {HEAD,LIGHT} from './shaders.js';
export const RIDE_FS=HEAD+LIGHT+`
in vec2 u;out vec4 o;uniform vec4 uRide;uniform vec4 uRide2;uniform vec2 uLens2; // kind, distance, seconds, fade | roll, pitch, calm, seed
float ns(vec2 p){return textureLod(uNoise,p,0.).r;}float nb(vec2 p){return textureLod(uNoise,p,0.).b;}
float ln(float x,float w){return smoothstep(w,w*.4,abs(x));}
vec2 brick(vec2 p,out float e,out float id){float r=floor(p.y);p.x+=mod(r,2.)*.5;vec2 f=fract(p);id=h21(floor(p)+3.);e=smoothstep(0.,.07,min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y)));return f;}
void main(){
 const int K=RIDE;float D=uRide.y,T=uRide.z,sd=uRide2.w;vec2 q=(u*2.-1.)*uLens2;float cr=cos(uRide2.x),sr=sin(uRide2.x);q=mat2(cr,sr,-sr,cr)*q;q.y+=uRide2.y;
 // The tunnel bends: far slices are pushed aside, so you see round the corner.
 bool box=K==0||K==1||K==5||K==9||K==15||K==17||K==18||K==19||K==20||K==7;float cv=(K==0||K==6||K==20)?.12:K==2||K==8?1.0:.45;
 vec3 rd=normalize(vec3(q,1.));float R=1.,t=0.,a=0.;vec3 p=vec3(0);vec2 c=vec2(0);
 float asp=K==9?1.7:K==19?1.35:1.;
 for(int i=0;i<4;i++){float z=D+t;vec2 b=cv*(vec2(sin(z*.21+sd),cos(z*.17+sd*2.))-vec2(sin(D*.21+sd),cos(D*.17+sd*2.))-(t)*vec2(.21*cos(D*.21+sd),-.17*sin(D*.17+sd*2.)));vec2 r=q-b/max(t,.35);r.x/=asp;float l=box?max(abs(r.x),abs(r.y)):length(r);t=min(R/max(l,.012),70.);c=r;}
 vec2 w=c*t;float z=D+t;a=atan(w.y,w.x)/6.2832;vec2 s; // s: along the wall, z: down the tunnel
 float face=0.;if(box){if(abs(w.x)>abs(w.y)){s=vec2(w.y,z);face=w.x>0.?1.:2.;}else{s=vec2(w.x*asp,z);face=w.y>0.?3.:0.;}}else s=vec2(a*6.2832,z);
 float n=ns(box?s*.11:vec2(a,z*.11)),m=nb((box?s*.37:vec2(a*3.,z*.37))+.3),fog=exp(-t*.085);vec3 col=vec3(0),far=vec3(.01);
 if(K==0){ // lift shaft: girders, cables, floor numbers flying by
  float fl=fract(z/3.),d=step(.86,fl);col=mix(vec3(.13,.13,.12),vec3(.30,.29,.26),d)*(.5+n);if(face==1.||face==2.)col*=.8+.4*ln(fract(s.x*2.)-.5,.1);if(face==0.&&abs(s.x)<.45&&fl<.75&&fl>.1)col=vec3(1.5,1.2,.7)*(.35+.4*h11(floor(z/3.)));col*=.6+1.4*pow(.5+.5*cos(z*2.0944),6.);float cb=ln(q.x+.25,.012)+ln(q.x-.28,.012);col=mix(col,vec3(.05),cb*.9);far=vec3(.05,.04,.03);
 }else if(K==1){ // sheet-metal duct
  float j=fract(z/1.3);col=vec3(.34,.37,.38)*(.55+.7*n);col*=1.-.6*ln(j-.5,.03);col+=.35*ln(j-.56,.02);col*=.8+.2*sin(s.x*40.);float lv=step(.8,h11(floor(z/3.9)))*step(.3,fract(z/3.9))*step(fract(z/3.9),.6);if(face==0.||face==3.)col+=lv*vec3(1.4,1.25,.9)*step(.5,fract(z*7.))*step(abs(s.x),.7);far=vec3(.02,.025,.03);
 }else if(K==2){ // tube slide: bright rings, daylight through the plastic
  float b=fract(z/3.);vec3 A=vec3(.95,.62,.08),B=vec3(.05,.42,.72),C=vec3(.80,.12,.08);float id=mod(floor(z/3.),3.);col=id<.5?A:id<1.5?B:C;col*=.65+.55*smoothstep(-.4,1.,w.y)+.15*n;col*=1.-.55*ln(b-.02,.03);col+=.25*pow(max(0.,1.-abs(fract(a+.25)-.5)*14.),2.);far=vec3(.9,.85,.6);fog=exp(-t*.05);
 }else if(K==3){ // television static
  float f=floor(T*24.);vec2 g=floor(vec2(s.x*18.,z*9.));float r=h21(g+f*7.3),r2=h21(vec2(g.y*.3,f));col=mix(vec3(.05,.06,.08),vec3(.85,.95,1.1),r*r)*(.5+.9*step(.82,r2));float ph=fract(z*.25-T*.7);col+=vec3(.3,.7,1.2)*ln(ph-.5,.10);col*=.8+.3*sin(gl_FragCoord.y*1.6);far=vec3(1.1,1.3,1.6);
 }else if(K==4){ // between two mirrors: frames inside frames
  float f=fract(z/1.6);float g=abs(f-.5);col=vec3(.10,.15,.17)*(.6+n);col+=vec3(.75,.52,.20)*smoothstep(.40,.46,g)*(.4+m);col+=vec3(.5,.75,.85)*.35*pow(.5+.5*sin(s.x*3.+z*1.7-T*2.),8.);far=vec3(.55,.75,.82);
 }else if(K==5){ // coats
  float k=floor(s.x*5.+.5*sin(z*.9)),i=h21(vec2(k,floor(z/2.2)+face*9.));vec3 A=i<.2?vec3(.22,.05,.05):i<.4?vec3(.06,.09,.16):i<.6?vec3(.20,.15,.08):i<.8?vec3(.07,.13,.08):vec3(.13,.08,.15);float f=fract(s.x*5.+.5*sin(z*.9));col=A*(.35+1.2*sin(f*3.14)*(.6+.6*m))*(.8+.5*sin(z*9.+k*3.)*.3);col*=.7+.6*n;far=vec3(.6,.7,.8);fog=exp(-t*.16);
 }else if(K==6){ // stone shaft
  float e,i;brick(vec2(a*12.,z*1.6),e,i);col=mix(vec3(.05),vec3(.24,.22,.19)*(.5+i*.7),e)*(.45+1.1*n);col=mix(col,vec3(.05,.13,.05)*(.5+m),smoothstep(.55,.75,nb(vec2(a,z*.09)+.5)));col+=vec3(.10,.25,.30)*pow(max(0.,sin(a*50.+n*8.)),30.)*.5;far=vec3(.04,.12,.16);
 }else if(K==7){ // the inside of a video game
  vec2 g=vec2(s.x*3.,z*1.5);vec2 f=abs(fract(g)-.5);float l=smoothstep(.44,.5,max(f.x,f.y));vec3 A=mix(vec3(1.,.15,.6),vec3(.1,.8,1.),.5+.5*sin(z*.3));col=A*l*1.6+A*.06;float b=step(.90,h21(floor(g)+face*17.));col+=b*vec3(1.,.8,.2)*.8*step(.5,fract(T*3.+h21(floor(g))*4.));far=vec3(.5,.1,.5);
 }else if(K==8){ // under water
  float r=ns(vec2(a*3.,z*.13-T*.1)),k=pow(.5+.5*sin(a*25.+z*2.2-T*3.+r*7.),4.);col=mix(vec3(.01,.12,.15),vec3(.08,.45,.50),r)+vec3(.5,.95,1.)*k*.35;vec2 bp=vec2(a*22.,z*2.-T*3.);float bb=length(fract(bp)-.5);col+=vec3(.6,.9,1.)*smoothstep(.16,.10,bb)*step(.88,h21(floor(bp)))*(.4+.6*smoothstep(.06,.12,bb));far=vec3(.20,.65,.70);
 }else if(K==9){ // road tunnel at night
  if(face==0.){col=vec3(.035)*(.6+n);col+=vec3(1.,.85,.4)*ln(s.x,.05)*step(.5,fract(z*.35));col+=vec3(.7)*.4*ln(abs(s.x)-1.45,.03);}else{float e,i;brick(vec2(s.x*3.,z*1.5),e,i);col=vec3(.24,.23,.20)*(.6+.5*i)*(.4+.6*e);if(face==3.)col=vec3(.05)+vec3(1.9,1.15,.4)*step(fract(z*.2),.18)*step(abs(abs(s.x)-.7),.16);}col*=.35+1.5*pow(.5+.5*cos(z*1.2566-.5),4.);far=vec3(.25,.14,.05);
 }else if(K==10){ // ice
  float v=abs(ns(vec2(a*2.,z*.10))-.5)*2.,k=smoothstep(.10,.0,v);col=mix(vec3(.18,.38,.50),vec3(.65,.85,.95),n)*(.5+.6*m)+vec3(.8,1.,1.1)*k*.6;col+=step(.985,h21(floor(vec2(a*80.,z*12.))))*.8;far=vec3(.75,.95,1.05);
 }else if(K==11){ // wet paint
  float b=ns(vec2(a*2.,z*.06)+.4*ns(vec2(a*4.,z*.15))),h=b*6.+z*.12;col=.5+.5*cos(6.2832*(vec3(0,.33,.67)+h*.16));col=mix(col,vec3(.93,.86,.68),.35);float br=ns(vec2(a*26.,z*.35+b));col*=.55+.75*br;col*=.9;far=vec3(1.,.93,.75);
 }else if(K==12){ // telephone wires
  float k=a*28.,i=floor(k),f=fract(k)-.5;vec3 A=.45+.45*cos(vec3(0,2.1,4.2)+i*1.7);col=A*.35*max(0.,1.-f*f*4.)*(.6+.5*n);float pu=pow(.5+.5*sin(z*.8-T*(9.+4.*h11(i))+i*2.),24.);col+=(A+.3)*pu*1.6;col*=1.-.7*ln(fract(z*.25)-.5,.04);far=vec3(.9,.8,.5);
 }else if(K==13){ // chimney
  float e,i;brick(vec2(a*10.,z*2.),e,i);col=mix(vec3(.03),vec3(.30,.10,.06)*(.4+i*.8),e)*(.35+n);col*=.5+.5*m;vec2 ep=vec2(a*18.,z*1.3+T*4.);col+=vec3(2.2,.8,.15)*smoothstep(.10,.02,length(fract(ep)-.5))*step(.86,h21(floor(ep)));far=vec3(.9,.35,.08);
 }else if(K==14){ // asleep
  vec2 g=vec2(a*30.,z*2.);float h=h21(floor(g));col=mix(vec3(.02,.02,.08),vec3(.10,.05,.18),ns(vec2(a*2.,z*.05)))*1.4;col+=vec3(1.,.95,.8)*smoothstep(.22,.0,length(fract(g)-.5))*step(.86,h)*(.6+.8*sin(T*3.+h*40.)*.5);col+=vec3(.25,.18,.45)*pow(ns(vec2(a*1.,z*.03-T*.02)),3.)*3.;far=vec3(.75,.72,.95);
 }else if(K==15){ // baggage belt, with the scanner looking in
  if(face==0.){col=vec3(.07)*(.7+.6*n)*(.6+.6*step(.08,fract(z*2.)));}else col=vec3(.17,.19,.20)*(.6+.6*n)*(1.-.5*ln(fract(z*.5)-.5,.03));float x=ln(fract(z*.125)-.5,.09);col+=vec3(.15,.9,.45)*x*1.3;float st=step(.72,fract(z*.25));if(st>.5&&face!=0.)col*=.5+.5*step(.12,fract(s.x*4.));far=vec3(.5,.55,.5);
 }else if(K==16){ // roots and earth
  col=mix(vec3(.07,.045,.025),vec3(.22,.14,.08),n)*(.5+m);float r=abs(ns(vec2(a*3.,z*.07))-.5);col=mix(col,vec3(.36,.26,.15)*(.6+n),smoothstep(.035,.012,r));vec2 g=vec2(a*20.,z*1.5);col+=vec3(.3,.9,.6)*smoothstep(.12,.02,length(fract(g)-.5))*step(.95,h21(floor(g)));far=vec3(.35,.42,.25);
 }else if(K==17){ // straight through the walls
  float f=fract(z/2.2),i=floor(z/2.2);vec3 A=mod(i,3.)<.5?vec3(.62,.50,.20):mod(i,3.)<1.5?vec3(.40,.42,.38):vec3(.34,.12,.10);float st=.8+.2*step(.5,fract(s.x*5.));col=A*st*(.4+.8*n)*(1.-.75*smoothstep(.1,.0,f));float j=ns(vec2(s.x*.7+face*.2,floor(T*20.)*.13));col+=vec3(1.,.95,.7)*smoothstep(.62,.75,j)*.6;far=vec3(1.,.95,.75);
 }else if(K==18){ // curtain after curtain
  float f=sin(s.x*16.+sin(z*.7)*1.5);col=vec3(.42,.03,.05)*(.35+.65*f*f)*(.6+.6*n);col+=vec3(.8,.55,.15)*ln(fract(z*.33)-.5,.05);col*=.6+.7*pow(.5+.5*sin(z*.5-T),2.);far=vec3(1.2,.95,.6);
 }else if(K==19){ // subway tunnel from the front of the train
  if(face==0.){col=vec3(.06,.05,.045)*(.5+n);float sl=step(.55,fract(z*1.4))*step(abs(s.x),.95);col=mix(col,vec3(.13,.10,.07)*(.6+n),sl);col+=vec3(.55,.60,.62)*ln(abs(s.x)-.62,.035);}else{col=vec3(.12,.12,.115)*(.5+n)*(1.-.6*ln(fract(z*.5)-.5,.07));float cb=ln(s.x-.15,.04)+ln(s.x-.3,.03);if(face<3.)col=mix(col,vec3(.03),cb);}float L=step(.94,fract(z*.0833));col+=L*step(1.5,face==3.?0.:1.5)*step(.2,s.x)*step(s.x,.5)*vec3(1.4,1.2,.9)*2.;col*=.7+1.6*exp(-t*.22);far=vec3(.02);
 }else{ // jet bridge, with stars where the windows are
  float f=fract(z*.6);col=vec3(.46,.49,.52)*(.6+.4*n)*(1.-.45*ln(f-.5,.05));if(face==0.)col=vec3(.10,.15,.24)*(.7+.5*m);if(face==1.||face==2.){float win=step(abs(s.x-.2),.32)*step(.2,f)*step(f,.8);vec2 g=floor(vec2(s.x*30.,z*14.));col=mix(col,vec3(.005,.007,.02)+step(.975,h21(g))*1.1,win);}if(face==3.)col+=vec3(1.1,1.25,1.4)*step(abs(s.x),.14)*step(.25,f);far=vec3(.8,.9,1.05);}
 vec2 rr=vec2(length(w)/R,0);if(box)col*=.65+.35*smoothstep(1.45,1.,length(vec2(w.x,w.y)));
 col=mix(far,col,fog);col=pow(max(col,0.),vec3(K==2||K==11||K==4?2.1:K==0||K==1||K==19?1.6:1.85))*(K==14||K==16||K==13?1.0:1.15);col+=far*.35*smoothstep(.22,.0,length(c))*fog*0.;
 o=shade(col*uRide.w,0.);}`;
