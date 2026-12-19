import sharp from 'sharp';import fs from 'node:fs';import path from 'node:path';
// multiple dirs into one sheet: out cell cols dir[:filter]...
const [,,out,cell,cols,...dirs]=process.argv;const C=+cell,N=+cols,L=11;const files=[];
dirs.forEach((d,di)=>{const [p,f='.']=d.split('::');for(const x of fs.readdirSync(p).filter(x=>x.endsWith('.png')&&new RegExp(f).test(x)).sort())files.push([p+'/'+x,di]);});
const comp=[];let i=0;for(const [f,di] of files){const m=await sharp(f).metadata();const s=Math.min((C-4)/m.width,(C-4)/m.height,4);const w=Math.max(1,Math.round(m.width*s)),h=Math.max(1,Math.round(m.height*s));
const x=(i%N)*C,y=Math.floor(i/N)*(C+L);comp.push({input:await sharp(f).resize(w,h,{kernel:m.width<40?'nearest':'lanczos3'}).png().toBuffer(),left:x+((C-w)>>1),top:y+L+((C-h)>>1)});
comp.push({input:Buffer.from(`<svg width="${C}" height="${L}"><text x="1" y="9" font-size="9" font-family="Arial" fill="${['#fff','#fc6','#6ff','#f9f','#9f9'][di%5]}">${path.basename(f,'.png').slice(-Math.floor(C/5.2)).replace(/&/g,'')}</text></svg>`),left:x,top:y});i++;}
await sharp({create:{width:N*C,height:Math.ceil(i/N)*(C+L),channels:4,background:'#556'}}).composite(comp).png().toFile(out);console.log(i,out);
