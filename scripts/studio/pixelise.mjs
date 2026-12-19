import sharp from 'sharp';
/** Renders an SVG as real pixel art: a small grid, hard edges and a short palette. */
export async function pixelise(svg,w,h){
 const big=await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer({resolveWithObject:true}),B=big.data,bw=big.info.width,bh=big.info.height,out=Buffer.alloc(w*h*4),kx=bw/w,ky=bh/h;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){const m=new Map();let n=0,full=0;for(let j=Math.floor(y*ky);j<(y+1)*ky;j++)for(let i=Math.floor(x*kx);i<(x+1)*kx;i++){const q=(j*bw+i)*4;n++;if(B[q+3]<110)continue;full++;const dark=B[q]+B[q+1]+B[q+2]<170,c=[B[q]>>4,B[q+1]>>4,B[q+2]>>4].join(),e=m.get(c)||[0,0,0,0];const g=dark?1.25:1;e[0]+=B[q]*g;e[1]+=B[q+1]*g;e[2]+=B[q+2]*g;e[3]+=g;m.set(c,e);}
  if(full<n*.45)continue;const b=[...m.values()].sort((a,b)=>b[3]-a[3])[0],q=(y*w+x)*4;for(let i=0;i<3;i++)out[q+i]=Math.min(255,Math.round(b[i]/b[3]/8)*8);out[q+3]=255;}
 return {data:out,w,h};
}
export const pixelPng=async(svg,w,h,k=1)=>{const o=await pixelise(svg,w,h);return sharp(o.data,{raw:{width:w,height:h,channels:4}}).resize(w*k,h*k,{kernel:'nearest'}).png().toBuffer();};
