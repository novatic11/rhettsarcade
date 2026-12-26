// Builds the shop mannequin that stalks Level 33 of Backrooms: For Survival: a jointed display figure in an ochre
// jacket, its face a smooth shell with one long crack. Usage: node scripts/survival/dummy.mjs
import fs from 'node:fs';import zlib from 'node:zlib';import {fileURLToPath} from 'node:url';
const game=new URL('../../playtest/games/backrooms-for-survival/',import.meta.url),{Mesh,mv,rx,ry,rz}=await import(new URL('js/mesh.js',game)),Q=Math.PI/2;
const B=[['root',-1,[0,0,0]],['hips',0,[0,.98,0]],['torso',1,[0,1.04,0]],['head',2,[0,1.50,0]],['armL',2,[.20,1.42,0]],['foreL',4,[.225,1.13,0]],['armR',2,[-.20,1.42,0]],['foreR',6,[-.225,1.13,0]],['legL',1,[.095,.93,0]],['shinL',8,[.10,.50,0]],['legR',1,[-.095,.93,0]],['shinR',10,[-.10,.50,0]]];
const V=[],I=[],SHELL=0xd8cfc0,SEAM=0x17130f,COAT=0x7d5426,TROUSER=0x3b3440;
const on=(bone,fn)=>{const m=new Mesh(),b=B.findIndex(q=>q[0]===bone);fn(m);const o=V.length;for(const v of m.v)V.push([...v,b]);for(const i of m.i)I.push(i+o);};
const shell=(m,c=SHELL)=>m.set({c,r:.28,glow:0}),cloth=(m,c)=>m.set({c,r:.92,glow:0});
const seam=(m,x,y,z,r,sx=1,sz=1)=>m.set({c:SEAM,r:.7}).at(mv(x,y,z)).lathe([[-.006,r],[.006,r]],26,false,sx,sz);
on('hips',m=>{cloth(m,TROUSER).at(mv(0,.96,0)).lathe([[-.13,.05],[-.10,.15],[-.02,.172],[.06,.150],[.075,.12]],34,true,1,.74);m.set({c:0x241a14,r:.4}).at(mv(0,1.02,0)).lathe([[-.018,.158],[.018,.154]],34,false,1,.75);m.set({c:0xc9a24a,r:.2}).at(mv(0,1.02,.118)).box(0,0,0,.05,.036,.012,.004);});
on('torso',m=>{cloth(m,COAT).at(mv(0,1.04,0)).lathe([[-.10,.185],[-.02,.152],[.06,.148],[.20,.172],[.32,.186],[.39,.165],[.43,.10],[.44,.075]],38,false,1,.70);
 for(const s of[-1,1])m.set({c:0x5e3d18,r:.9}).at(mv(s*.052,1.33,.105),rz(s*-.36),rx(-.10)).box(0,0,0,.055,.24,.014,.005);m.set({c:0xe9e2d2,r:.85}).at(mv(0,1.38,.098),rx(-.18)).box(0,0,0,.07,.15,.012,.004);m.set({c:0x4c1f2c,r:.6}).at(mv(0,1.34,.110),rx(-.12)).box(0,0,0,.030,.20,.010,.004);
 for(let k=0;k<3;k++)m.set({c:0x241a14,r:.3}).at(mv(.012,1.21-k*.085,.106-k*.002),rx(Q)).lathe([[0,.011],[.006,.009],[.007,.0001]],14,false);
 for(const s of[-1,1])m.set({c:0x5e3d18,r:.9}).at(mv(s*.10,1.07,.092),ry(s*.35)).box(0,0,0,.085,.022,.014,.004);
 // The price tag, still on its string.
 m.set({c:0x2a2320,r:.8}).at().tube([[.075,1.40,.09],[.095,1.36,.125],[.10,1.315,.128]],.0022,5);m.set({c:0xf0ead8,r:.8}).at(mv(.102,1.275,.130),rz(.18)).box(0,0,0,.052,.082,.003,.001);m.set({c:0xb3261a}).at(mv(.102,1.275,.1325),rz(.18)).box(0,0,0,.036,.012,.002,.0005);
 shell(m).at(mv(0,1.46,0)).lathe([[-.03,.070],[.0,.056],[.05,.050]],24,false);});
on('head',m=>{seam(m,0,1.512,0,.0525);shell(m).at(mv(0,1.515,0)).lathe([[0,.050],[.05,.048]],24,false);
 shell(m).at(mv(0,1.665,.006)).ball(.095,34,1.30,.92,1.06);shell(m).at(mv(0,1.605,.036)).ball(.060,24,.95,.95,1);
 // Only the hint of a face: brow, nose, and shallow hollows where eyes would go.
 shell(m).at(mv(0,1.655,.101),rx(-.16)).lathe([[-.040,.017],[-.028,.019],[.03,.009],[.05,.004]],14,true,.8,1);shell(m).at(mv(0,1.694,.085)).ball(.05,18,.24,1.1,.55);
 for(const s of[-1,1]){m.set({c:0x8f877a,r:.5}).at(mv(s*.036,1.672,.0905),ry(s*.35)).ball(.020,16,.62,1,.35);shell(m).at(mv(s*.087,1.655,.0)).ball(.022,14,1.4,.5,1);}m.set({c:0x9a8f80,r:.5}).at(mv(0,1.594,.0935)).ball(.020,14,.16,1.2,.4);
 // One long crack, forehead to jaw, with a chip missing.
 const p=[[.030,1.782],[.012,1.752],[.034,1.722],[.018,1.700],[.045,1.664],[.034,1.632],[.052,1.604],[.040,1.578]];const z=(x,y)=>{const a=(y-1.665)/.1235,b=x/.0874,q=1-a*a-b*b;return .006+.1007*Math.sqrt(Math.max(.02,q));};m.set({c:0x0d0a08,r:1}).at().tube(p.map(([x,y])=>[x,y,Math.max(z(x,y),y<1.63?.036+.060*Math.sqrt(Math.max(.02,1-((y-1.605)/.057)**2-(x/.057)**2)):0)+.0005]),t=>.0042-.0022*Math.abs(t-.45),7);m.at(mv(.047,1.664,z(.047,1.664)),ry(.5)).ball(.013,12,1.2,1,.35);
 seam(m,0,1.752,.004,.0705,.94,1.08);});
for(const[n,s]of[['L',1],['R',-1]]){
 on('arm'+n,m=>{cloth(m,COAT).at(mv(s*.195,1.42,0)).ball(.066,22,1.05);m.at().tube([[s*.20,1.43,0],[s*.215,1.29,0],[s*.225,1.13,0]],t=>.058-t*.012,18);});
 on('fore'+n,m=>{cloth(m,COAT).at(mv(s*.225,1.13,0)).ball(.046,18);m.at().tube([[s*.225,1.13,0],[s*.23,1.02,.006],[s*.232,.925,.014]],t=>.045-t*.006,18);m.set({c:0x5e3d18}).at(mv(s*.232,.927,.014)).lathe([[-.014,.041],[.014,.042]],20,true);
  if(s<0){m.set({c:0x6d6256,r:.6}).at(mv(s*.232,.905,.015)).lathe([[-.05,.008],[.01,.008]],10,true);m.set({c:SEAM}).at(mv(s*.232,.912,.015)).lathe([[-.004,.030],[.004,.030]],18,true);return;}// the right hand is gone: just its peg
  seam(m,s*.233,.905,.015,.029);shell(m).at(mv(s*.234,.862,.018)).ball(.036,18,1.30,.55,1);for(let k=0;k<4;k++){const zz=-.012+k*.019,l=[.062,.074,.070,.054][k];m.at().tube([[s*.236,.832,zz],[s*.234,.832-l*.5,zz+.006],[s*.222,.832-l,zz+.010]],t=>.0088-t*.003,9);}m.at().tube([[s*.232,.875,.045],[s*.224,.842,.066],[s*.214,.815,.070]],t=>.0095-t*.003,9);});
 on('leg'+n,m=>{cloth(m,TROUSER).at().tube([[s*.088,.95,0],[s*.095,.72,.004],[s*.10,.50,0]],t=>.090-t*.030,22);});
 on('shin'+n,m=>{cloth(m,TROUSER).at(mv(s*.10,.50,0)).ball(.060,20);m.at().tube([[s*.10,.50,0],[s*.10,.36,-.008],[s*.10,.13,-.004]],t=>.060-t*.006,22);m.set({c:0x2b2530}).at(mv(s*.10,.125,-.004)).lathe([[-.012,.055],[.012,.056]],22,true);shell(m).at(mv(s*.10,.095,-.004)).lathe([[-.05,.034],[.04,.030]],18,false);m.set({c:0x1a1412,r:.22}).at(mv(s*.10,.044,.045)).ball(.050,22,.82,.92,2.1);m.at(mv(s*.10,.010,.04)).box(0,0,0,.086,.020,.225,.008);});}
const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];for(const v of V)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],v[k]);hi[k]=Math.max(hi[k],v[k]);}const sz=lo.map((l,k)=>hi[k]-l);
const head=Buffer.from(JSON.stringify({n:V.length,i:I.length,lo,sz,bones:B.map(([n,p,w])=>({n,p,w}))})),pad=Buffer.concat([head,Buffer.alloc((4-head.length%4)%4,32)]),out=Buffer.alloc(4+pad.length+V.length*18+I.length*2);out.writeUInt32LE(pad.length,0);pad.copy(out,4);
if(V.length>65535)throw new Error('Too many points');let o=4+pad.length;
for(const v of V){const m=v[6];for(let k=0;k<3;k++)out.writeUInt16LE(Math.round((v[k]-lo[k])/sz[k]*65535),o+k*2);for(let k=0;k<3;k++)out.writeInt8(Math.round(v[3+k]*127),o+6+k);for(let k=0;k<3;k++)out[o+9+k]=m.c[k];out[o+12]=Math.round(m.r*255);out[o+13]=255;out[o+14]=0;out[o+15]=v[7];out[o+16]=0;out[o+17]=255;o+=18;}
for(const i of I){out.writeUInt16LE(i,o);o+=2;}const gz=zlib.gzipSync(out,{level:9});fs.writeFileSync(fileURLToPath(new URL('ent-dummy.bin',game)),gz);console.log('dummy',V.length,'points',I.length/3,'triangles',gz.length,'bytes, height',hi[1].toFixed(2));
