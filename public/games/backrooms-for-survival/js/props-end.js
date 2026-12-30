// Props for the endings: the Exit Door, the door to Level 922, and the restricted passage that leads to the Null Area.
// Same conventions as props-wild.js: metres, y up, the wall at z=0, facing +z. The two doors also stand in the open.
import {mv,rx,ry,rz} from './mesh.js';
const Q=Math.PI/2,dull=(m,c,r=.7)=>m.set({c,r,surf:0,glow:0,a:0,ao:1}),iron=(m,c=0x8d9396)=>m.set({c,r:.35,surf:3,glow:0,a:0,ao:1}),lit=(m,c,g=.8,s=21)=>m.set({c,r:.4,surf:s,glow:g,a:0,ao:1});
// Block letters: each stroke is [x, y, w, h] on a 4 by 6 grid, or a slanted one [x, y, length, angle] with a fifth value.
const FONT={E:[[0,0,1,6],[1,0,3,1],[1,2.5,2.4,1],[1,5,3,1]],X:[[2,3,6.7,.98,1],[2,3,6.7,-.98,1]],I:[[1.5,0,1,6]],T:[[1.5,0,1,5],[0,5,4,1]],9:[[3,0,1,6],[0,2.4,1,3.6],[1,5,2,1],[1,2.4,2,1],[0,0,3,1]],2:[[0,0,4,1],[0,1,1,2.4],[0,2.5,4,1],[3,3.5,1,2],[0,5,4,1]]};
function letters(m,s,x,y,z,h,d=.012){const u=h/6,w=4.9*u;[...s].forEach((c,i)=>{const X=x+(i-(s.length-1)/2)*w-2*u;for(const[a,b,e,f,sl]of FONT[c])if(sl)m.at(mv(X+a*u,y+(b-3)*u,z),rz(f)).box(0,0,0,e*u,u,d,.001);else m.at(mv(X+(a+e/2)*u,y+(b+f/2-3)*u,z)).box(0,0,0,e*u,f*u,d,.001);});}
// Something flat, cut from the Null Area.
const shard=(c,p)=>m=>{m.set({c,r:1,surf:21,glow:.16,a:0,ao:1}).at();for(const z of[-.012,.012]){const b=p.map(([x,y])=>m.vert([x,y,z],[0,0,Math.sign(z)]));for(let k=1;k<b.length-1;k++)m.i.push(b[0],b[k],b[k+1]);}};
export const endProps=print=>({
 // A grey fire door in its own frame, with a push bar and a lit green sign. Both sides are the same.
 exitdoor(m){iron(m,0x4c5254);for(const s of[-1,1])m.at(mv(s*.56,1.09,0)).box(0,0,0,.10,2.18,.17,.010);m.at(mv(0,2.21,0)).box(0,0,0,1.22,.10,.17,.010);lit(m,0xffffff,.75).at(mv(0,1.08,0)).box(0,0,0,1.01,2.12,.006,.001);const leaf=m.v.length;dull(m,0x9aa39b,.5).at(mv(0,1.08,0)).box(0,0,0,1.01,2.12,.055,.008);iron(m,0x6b7274).at(mv(0,.012,0)).box(0,0,0,1.02,.024,.19,.004);
  for(const s of[-1,1]){const T=ry(s>0?0:Math.PI);iron(m,0xb9c0c0).at(T,mv(0,.21,.031)).box(0,0,0,.90,.30,.006,.002);iron(m,0x3f4547);for(const x of[-.42,.42])m.at(T,mv(x,1.02,.055)).box(0,0,0,.07,.13,.06,.008);iron(m,0xc6cccc).at(T,mv(0,1.02,.088)).box(0,0,0,.86,.055,.030,.010);dull(m,0x16803a,.5).at(T,mv(0,1.45,.030)).box(0,0,0,.30,.10,.004,.001);dull(m,0xe9f2ea,.5);m.at(T);const n=m.v.length;m.at(T,mv(-.03,1.45,.034)).box(0,0,0,.16,.022,.003,.001);for(const q of[-1,1])m.at(T,mv(.055,1.45+q*.018,.034),rz(q*-.8)).box(0,0,0,.062,.018,.003,.001);
   for(const y of[.35,1.08,1.82])iron(m,0x7d8587).at(T,mv(-.505,y,.045)).lathe([[-.05,.012],[.05,.012]],8);}
  for(let i=leaf;i<m.v.length;i++)m.v[i][6]={...m.v[i][6],a:30};dull(m,0x20262a,.5).at(mv(0,2.47,0)).box(0,0,0,.78,.34,.13,.014);iron(m,0x3a4043);for(const x of[-.25,.25])m.at(mv(x,2.28,0)).box(0,0,0,.03,.07,.03,.004);
  for(const s of[-1,1]){m.set({c:0x46ff8c,r:.4,surf:21,glow:.24,a:0,ao:1});const n=m.v.length;letters(m,'EXIT',0,2.47,.070,.20);if(s<0)for(let i=n;i<m.v.length;i++){const v=m.v[i];v[0]*=-1;v[2]*=-1;v[3]*=-1;v[5]*=-1;}}},
 // Raw concrete, no hinges, no handle and no colour.
 deepdoor(m){const c=(k,r=.92)=>m.set({c:k,r,surf:25,glow:0,a:0,ao:1});c(0xe6e6e6);for(const s of[-1,1]){m.at(mv(s*.86,1.32,0)).box(0,0,0,.44,2.64,.50,.012);c(0xc4c4c4).at(mv(s*.60,1.18,0)).box(0,0,0,.10,2.36,.36,.008);c(0xe6e6e6);for(let k=0;k<6;k++)c(0x8c8c8c).at(mv(s*.86,.24+k*.42,0)).box(0,0,0,.446,.012,.506,.002);c(0xe6e6e6);}
  m.at(mv(0,2.72,0)).box(0,0,0,2.30,.60,.56,.014);c(0xc4c4c4).at(mv(0,2.39,0)).box(0,0,0,1.30,.08,.40,.006);m.set({surf:0});for(const s of[-1,1]){const n=m.v.length;dull(m,0x111111,1);letters(m,'922',0,2.72,.284,.34,.010);if(s<0)for(let i=n;i<m.v.length;i++){const v=m.v[i];v[0]*=-1;v[2]*=-1;v[3]*=-1;v[5]*=-1;}}
  dull(m,0x050505,1).at(mv(0,1.18,0)).box(0,0,0,1.12,2.36,.03,.002);for(const s of[-1,1])for(let k=0;k<20;k++){const e=Math.round(6+249*(k/19)**1.6),g=e*0x10101;lit(m,g,.22).at(ry(s>0?0:Math.PI),mv(0,1.18+k*.020,.018+k*.0009)).box(0,0,0,1.08-k*.046,2.28-k*.094,.0004,.0001);}},
 // A maintenance grille that somebody sealed and somebody else opened.
 loosepanel(m){iron(m,0x7f888a).at(mv(0,.64,.02));for(const s of[-1,1]){m.box(s*.56,0,0,.10,1.12,.05,.008);m.box(0,s*.54,0,1.22,.10,.05,.008);}dull(m,0x020304,1).at(mv(0,.64,.012)).box(0,0,0,1.02,.98,.01,.001);iron(m,0x596164);for(let k=0;k<3;k++){m.set({c:[0x30373a,0x1f2527,0x101415][k]}).at(mv(0,.64,.018+k*.001)).box(0,0,0,.94-k*.22,.90-k*.22,.002,.0004);}
  // The grille itself, hanging from one screw.
  const T=[mv(.38,.42,.10),rz(.36),rx(-.12)];iron(m,0xaab2b3).at(...T);for(const s of[-1,1]){m.box(s*.50,0,0,.06,1.02,.025,.005);m.box(0,s*.48,0,1.04,.06,.025,.005);}for(let k=0;k<9;k++){m.set({c:0x8f9899}).at(...T,mv(0,-.40+k*.10,0),rx(.5)).box(0,0,0,.96,.05,.010,.002);}
  for(const[x,y,a,l]of[[-.52,1.10,.5,.62],[-.40,.30,-.7,.5]]){dull(m,0xf2c21d,.6).at(mv(x,y,.055),rz(a)).box(0,0,0,l,.075,.004,.001);dull(m,0x17150e,.6);for(let k=0;k<4;k++)m.at(mv(x,y,.0575),rz(a),mv(-l/2+.08+k*l/4,0,0),rz(-.7)).box(0,0,0,.05,.085,.002,.0005);}
  m.at();print(m,'stop0',-.88,1.45,.010,.25,.50,26);},
 // Barriers of the passage. They have one moving part each, driven by how far the gate is open.
 tapegate(m){iron(m,0x555c5e);for(const s of[-1,1]){m.at(mv(s*.93,.55,0)).lathe([[0,.13],[.03,.14],[.05,.03],[1.12,.026],[1.16,.04],[1.20,.0001]],14);}for(const[y,a]of[[1.04,.05],[.78,-.07],[.52,.04]]){m.set({c:0xf2c21d,r:.6,surf:0,a:28,glow:0});m.at(mv(0,y,0),rz(a)).box(0,0,0,1.86,.075,.006,.001);m.set({c:0x17150e});for(let k=0;k<11;k++)for(const z of[-1,1])m.at(mv(0,y,z*.0038),rz(a),mv(-.82+k*.164,0,0),rz(-.7)).box(0,0,0,.055,.09,.001,.0003);}m.set({a:0});},
 steeldoor(m){iron(m,0x43494b);for(const s of[-1,1])m.at(mv(s*.94,1.09,0)).box(0,0,0,.12,2.18,.30,.010);m.at(mv(0,2.16,0)).box(0,0,0,2.0,.10,.30,.010);const D=m.v.length;m.set({c:0x8c3a2c,r:.45,surf:3,a:29});m.at(mv(0,1.05,0)).box(0,0,0,1.74,2.06,.07,.010);
  for(const s of[-1,1]){m.set({c:0x6e2c21});for(const y of[.36,1.05,1.74])m.at(mv(0,y,s*.045)).box(0,0,0,1.66,.09,.03,.006);m.set({c:0xb9c0c0});m.at(mv(.66,1.08,s*.075)).box(0,0,0,.26,.05,.03,.010);}m.set({a:0});
  m.at();const n=m.v.length;for(const s of[-1,1]){const k=m.v.length;print(m,'stop1',-.30,1.42,.064,.29,.58,26);for(let i=k;i<m.v.length;i++){const v=m.v[i];v[6]={...v[6],a:29};if(s<0){v[0]*=-1;v[2]*=-1;v[5]*=-1;}}}},
 crossgate(m){m.set({a:28,surf:1,r:.8,glow:0});for(const[y,a,c]of[[.55,.16,0x9a7a4c],[1.05,-.12,0x8a6b40],[1.55,.09,0xa58554]]){m.set({c,surf:1}).at(mv(0,y,0),rz(a)).box(0,0,0,1.94,.17,.045,.006);m.set({c:0x33383a,surf:3});for(const s of[-1,1])for(const z of[-1,1])m.at(mv(0,y,z*.024),rz(a),mv(s*.86,0,0)).box(0,0,0,.022,.022,.006,.002);}m.set({a:0});},
 stopsign1(m){iron(m,0x9aa3a2).at(mv(0,1.58,.006)).box(0,0,0,.33,.65,.010,.003);m.at();print(m,'stop1',0,1.58,.0125,.31,.62,26);},
 stopsign2(m){iron(m,0x9aa3a2).at(mv(0,1.58,.006)).box(0,0,0,.33,.65,.010,.003);m.at();print(m,'stop2',0,1.58,.0125,.31,.62,26);},
 stopsign3(m){iron(m,0x9aa3a2).at(mv(0,1.58,.006),rz(.09)).box(0,0,0,.33,.65,.010,.003);m.at(rz(0));print(m,'stop3',0,1.58,.0135,.31,.62,26);},
 // Where the building was never finished being made: the frame of a door with static behind it.
 nulldoor(m){iron(m,0x3b4042);for(const s of[-1,1])m.at(mv(s*.86,1.16,.05)).box(0,0,0,.24,2.32,.26,.012);m.at(mv(0,2.34,.05)).box(0,0,0,1.96,.24,.26,.012);dull(m,0x000000,1).at(mv(0,1.10,.01)).box(0,0,0,1.5,2.2,.01,.001);let s=7;const R=()=>(s=Math.imul(s,48271)%2147483647,(s&0xfffff)/0x100000),C=[0xffffff,0xff18c8,0xffe600,0x18d038,0x2040ff,0xff2010];
  for(let k=0;k<120;k++){const w=.05+R()*R()*.7,x=(R()-.5)*(1.46-w),y=.03+R()*2.16;lit(m,C[Math.floor(R()*6)],.10+.25*R()).at(mv(x,y,.018+k*.0002)).box(0,0,0,w,.012+R()*.02,.001,.0002);}
  for(const e of[-1,1])for(let k=0;k<5;k++)dull(m,k%2?0x17150e:0xf2c21d,.6).at(mv(e*.86,.3+k*.42,.183)).box(0,0,0,.20,.21,.004,.001);},
 shard0:shard(0xff18c8,[[-.3,-.2],[.35,-.05],[.1,.34]]),shard1:shard(0xffe600,[[-.4,0],[0,-.16],[.42,.10],[.05,.2]]),shard2:shard(0x18d038,[[-.2,-.3],[.2,-.14],[.26,.3],[-.1,.12]]),shard3:shard(0xffffff,[[-.34,-.1],[.3,-.24],[.2,.12],[-.06,.26]]),shard4:shard(0x2040ff,[[-.18,-.36],[.22,-.2],[.04,.38]]),
});
export const HITE={exitdoor:[[-.42,0,.17],[0,0,.17],[.42,0,.17]],deepdoor:[[-.85,0,.30],[-.4,0,.24],[0,0,.24],[.4,0,.24],[.85,0,.30]],loosepanel:[],tapegate:[],steeldoor:[],crossgate:[],nulldoor:[]};
