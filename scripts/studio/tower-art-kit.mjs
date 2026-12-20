// Original art for the premade towers. Every figure is a list of coloured shapes, so one drawing gives three
// styles: shaded cartoon, pixel art and neon. Figures face right and stand on a stand that belongs to their theme.
export const p=d=>`<path d="${d}"/>`,c=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}"/>`,r=(x,y,w,h,k=2)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${k}"/>`,e=(x,y,a,b)=>`<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}"/>`,pg=s=>`<polygon points="${s}"/>`;
export const at=(x,y,s,list,rot=0)=>list.map(([k,d,o])=>[k,`<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})">${d}</g>`,o]);
export const star=(x,y,R,n=5,q=.45,off=0)=>{const a=[];for(let i=0;i<n*2;i++){const t=off+i/n*Math.PI-Math.PI/2,k=i%2?R*q:R;a.push((x+Math.cos(t)*k).toFixed(1)+','+(y+Math.sin(t)*k).toFixed(1));}return pg(a.join(' '));};
export const K='#1d1533',W='#ffffff',flat={f:1},line=w=>({l:w});
export const M={steel:'#9aa7bd',dark:'#56617a',iron:'#6c7488',wood:'#a8703f',oak:'#7c4f2c',stone:'#a7a4b4',gold:'#ffc93c',red:'#e8475a',blue:'#3f86f0',sky:'#6fc8ff',green:'#57b84d',leaf:'#3f9148',lime:'#a5df3f',purple:'#8d5be8',pink:'#ff7fb8',orange:'#ff8f35',cream:'#ffe9c4',skin:'#f6c08e',tan:'#c98a56',brown:'#7d4b30',bone:'#f1ead6',ice:'#bdeeff',teal:'#2fb8a6',white:'#f6f7fc',black:'#3a3350',night:'#4b3d7a'};
export const eyes=(x=43,y=28,g=7,s=2)=>[[K,c(x,y,s)+c(x+g,y,s),flat]],smile=(x=47,y=33,w=5)=>[[K,p(`M${x-w/2} ${y}Q${x+1} ${y+w*.7} ${x+w/2+1} ${y-.5}`),line(1.8)]],bigEyes=(x,y,g,s)=>[[W,c(x,y,s)+c(x+g,y,s),{w:1.6}],[K,c(x+s*.35,y,s*.5)+c(x+g+s*.35,y,s*.5),flat]];
/** A person. o: skin, top, legs, hair, hat and back are shapes, item is drawn in the front hand at (51,51). */
export function guy(o){const s=o.skin||M.skin,t=o.top||M.blue;return [...(o.back||[]),[o.legs||M.dark,r(31,57,8,14,3)+r(41,57,8,14,3)],[t,p('M28 46Q28 38 40 38Q52 38 52 46L53 61Q40 65 27 61Z')],...(o.body||[]),[s,c(40,27,12.5)],...(o.hair||[]),...(o.eyes||eyes()),...(o.mouth||smile()),...(o.hat||[]),...(o.item||[]),[t,p('M32 43Q27 47 33 53L48 54L49 48L38 46Z')],[s,c(51,51,3.6)]];}
export const hair=(k,d='M27 27Q26 13 40 13Q54 13 52 24Q44 18 34 22Q32 27 30 32Z')=>[[k,p(d)]];
/** A round animal sitting up. */
export const pet=(k,belly,ears,more=[],back=[])=>[...back,[k,e(40,57,16,14)],[belly,e(43,59,9.5,10),flat],...ears,[k,c(40,32,15)],...more];
export const gun=(k,a,x=48,y=47,s=1)=>at(x,y,s,[[k,r(-6,-3,24,7,2)],[a,r(-2,3,6,8,2)],[a,r(18,-1.5,6,4,1)]]);
export const barrel=(k,a,w=14,L=34,x=36,y=40,rot=-18)=>at(x,y,1,[[k,r(-8,-w/2,L+8,w,4)],[a,r(L-6,-w/2-2,8,w+4,2)],[K,e(L+1.5,0,1.8,w/2-2),flat]],rot);
/** A robed magic user with a glowing staff. */
export function wizard(k,a,orb,beard,hairCol){return guy({top:k,legs:k,body:[[k,p('M27 58L22 71H58L53 58Z')],[a,r(27,54,26,4,1)]],...(beard?{mouth:[[beard,p('M33 32Q46 37 53 31Q53 46 43 52Q33 46 33 32Z')]]}:{hair:hair(hairCol,'M27 30Q24 14 40 14T53 24Q44 20 35 24Q36 38 26 46Q24 38 27 30Z')}),hat:[[k,p('M30 19Q34 4 24 -2Q44 0 50 18Z')],[k,e(40,19,21,4.5)],[a,r(31,14,19,3.4,1)]],item:[[M.oak,r(57,26,3.6,44,1)],...at(58.8,20,1,orb)]});}

const hex=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)),mix=(h,t,k)=>'#'+hex(h).map((v,i)=>Math.round(v+(t[i]-v)*k).toString(16).padStart(2,'0')).join('');
let uid=0;
const soft=(k,t)=>mix(k,[255,246,226],t),sat=k=>{const v=hex(k),m=(v[0]+v[1]+v[2])/3;return '#'+v.map(x=>Math.max(0,Math.min(255,Math.round(m+(x-m)*1.18))).toString(16).padStart(2,'0')).join('');};
/** Cut paper: every shape is its own sheet with a soft shadow, a pale cut edge and a little grain, glued on a white card. */
export function paper(list,w,h,scale=2,card=true){
 const id='p'+(uid++),body=list.map(([k,d,o={}])=>{const q=k===K?'#2b2440':soft(k,.1);
  if(o.l)return `<g fill="none" stroke="${q}" stroke-width="${o.l+.4}" ${o.l>=2.4&&k!==K?`filter="url(#${id}s)"`:''}>${d}</g>`;
  if(o.o)return `<g fill="none" stroke="${q}" stroke-width="2.8">${d}</g>`;
  return `<g fill="${q}" ${o.f?'':`stroke="${k===K?'#4a4264':soft(k,.48)}" stroke-width=".9" filter="url(#${id}s)"`}${o.al?` opacity="${o.al}"`:''}>${d}</g>`;}).join('');
 const back=card?`<g fill="#fffdf6" stroke="#fffdf6" stroke-width="5.4" filter="url(#${id}d)">${list.filter(q=>!q[2]?.al&&!q[2]?.f).map(([,d,o={}])=>o.l||o.o?`<g fill="none" stroke-width="${(o.l||2.8)+5}">${d}</g>`:d).join('')}</g>`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}"><defs><filter id="${id}s" filterUnits="userSpaceOnUse" x="-6" y="-6" width="${w+12}" height="${h+12}"><feDropShadow dx=".5" dy="1.3" stdDeviation=".8" flood-color="#2a1c3c" flood-opacity=".42"/></filter><filter id="${id}d" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx=".6" dy="1.4" stdDeviation=".9" flood-color="#1c1230" flood-opacity=".45"/></filter><filter id="${id}g" filterUnits="userSpaceOnUse" x="-4" y="-4" width="${w+8}" height="${h+8}"><feTurbulence type="fractalNoise" baseFrequency=".55" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .32  0 0 0 0 .24  0 0 0 0 .3  0 0 0 .8 -.34"/><feComposite in2="SourceAlpha" operator="in" result="n"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="n"/></feMerge></filter></defs><g stroke-linejoin="round" stroke-linecap="round" filter="url(#${id}g)">${back}${body}</g></svg>`;
}
/** Wax crayon on paper: wobbly waxy outlines in the colour itself, with scribbled filling that lets the paper show. */
export function crayon(list,w,h,scale=2,seed=3,card=true){
 const id='c'+(uid++),R=w+h;
 const fill=list.map(([k,d,o={}])=>{const q=k===K?'#332b3f':sat(k);if(o.l)return `<g fill="none" stroke="${q}" stroke-width="${o.l+.8}">${d}</g>`;if(o.o)return `<g fill="none" stroke="${q}" stroke-width="3">${d}</g>`;
  const cover=k===K||o.f?'':`<g fill="#fffaf0" stroke="none">${d}</g>`;
  return `${cover}<g fill="${q}" ${k===K||o.f?'':'class="s"'}${o.al?` opacity="${o.al}"`:''}>${d}</g>${o.f?'':`<g fill="none" stroke="${mix(q,[30,12,40],.42)}" stroke-width="${(o.w||2.4)+.3}">${d}</g>`}`;}).join('');
 const back=card==='solid'?list.map(([k,d])=>`<g fill="${mix(k,[255,255,255],.16)}" stroke="none">${d}</g>`).join(''):card?`<g fill="#fffaf0" stroke="#fffaf0" stroke-width="6">${list.filter(q=>!q[2]?.al&&!q[2]?.f).map(([,d,o={}])=>o.l||o.o?`<g fill="none" stroke-width="${(o.l||3)+4}">${d}</g>`:d).join('')}</g>`:'';
 const wob=`<feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="2" seed="${seed}" result="t"/><feDisplacementMap in="SourceGraphic" in2="t" scale="4.2" xChannelSelector="R" yChannelSelector="G" result="w"/>`;
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}"><defs><filter id="${id}b" filterUnits="userSpaceOnUse" x="${-R}" y="${-R}" width="${R*3}" height="${R*3}">${wob}</filter><filter id="${id}w" filterUnits="userSpaceOnUse" x="${-R}" y="${-R}" width="${R*3}" height="${R*3}">${wob}<feTurbulence type="fractalNoise" baseFrequency=".035 .42" numOctaves="2" seed="${seed+5}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -5.2 3.5" result="m"/><feTurbulence type="fractalNoise" baseFrequency=".8" numOctaves="2" seed="${seed+9}"/><feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -4 3.05" result="g"/><feComposite in="w" in2="m" operator="in"/><feComposite in2="g" operator="in"/></filter></defs><g stroke-linejoin="round" stroke-linecap="round"><g filter="url(#${id}b)">${back}</g><g filter="url(#${id}b)" opacity=".5">${fill}</g><g filter="url(#${id}w)" transform="rotate(-38 ${w/2} ${h/2})"><g transform="rotate(38 ${w/2} ${h/2})">${fill}</g></g></g></svg>`;
}
const pop=k=>{const v=hex(k),m=(v[0]+v[1]+v[2])/3;return '#'+v.map(x=>Math.max(0,Math.min(255,Math.round(m+(x-m)*1.3+6))).toString(16).padStart(2,'0')).join('');};
export const INK='#140f1c';
/** Ink comic: flat bold colour, heavy black lines, a hard shadow down one side and halftone dots. */
export function ink(list,w,h,scale=2,card=true){
 const id='i'+(uid++),R=Math.max(w,h),u=Math.max(.8,Math.min(1.5,R/72)),g=2.6*u;
 const solid=list.filter(q=>!q[2]?.al&&!q[2]?.f);
 const back=card?`<g fill="${INK}" stroke="${INK}" stroke-width="${5.6*u}">${solid.map(([,d,o={}])=>o.l||o.o?`<g fill="none" stroke-width="${(o.l||2.6)+4.4*u}">${d}</g>`:d).join('')}</g>`:'';
 const body=list.map(([k,d,o={}])=>{const q=k===K?INK:k===W?'#ffffff':pop(k);
  if(o.l)return `${o.l>=2.6&&k!==K?`<g fill="none" stroke="${INK}" stroke-width="${o.l+3.4*u}">${d}</g>`:''}<g fill="none" stroke="${q}" stroke-width="${o.l}">${d}</g>`;
  if(o.o)return `<g fill="none" stroke="${q}" stroke-width="2.8">${d}</g>`;
  if(o.f||k===K)return `<g fill="${q}"${o.al?` opacity="${o.al}"`:''}>${d}</g>`;
  return `<g${o.al?` opacity="${o.al}"`:''}><g fill="${q}" filter="url(#${id}s)">${d}</g><g fill="url(#${id}p)" mask="url(#${id}m)">${d}</g><g fill="none" stroke="${INK}" stroke-width="${(o.w?o.w:2.5)*u**.5}">${d}</g></g>`;}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}"><defs><filter id="${id}s" filterUnits="userSpaceOnUse" x="${-R}" y="${-R}" width="${R*3}" height="${R*3}"><feOffset in="SourceAlpha" dx="${-g}" dy="${-g*1.1}" result="a"/><feFlood flood-color="#1c0c4a" flood-opacity=".34"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="a" operator="out" result="s"/><feOffset in="SourceAlpha" dx="${g*.8}" dy="${g*.8}" result="b"/><feFlood flood-color="#ffffff" flood-opacity=".5"/><feComposite in2="SourceAlpha" operator="in"/><feComposite in2="b" operator="out" result="l"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="l"/><feMergeNode in="s"/></feMerge></filter><pattern id="${id}p" width="${3.6*u}" height="${3.6*u}" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><circle cx="${1.8*u}" cy="${1.8*u}" r="${1.05*u}" fill="#1c0c4a" fill-opacity=".42"/></pattern><linearGradient id="${id}g" x1=".2" y1="0" x2=".62" y2="1"><stop offset=".5" stop-color="#000"/><stop offset=".62" stop-color="#fff"/></linearGradient><mask id="${id}m" maskUnits="userSpaceOnUse" x="0" y="0" width="${w}" height="${h}"><rect width="${w}" height="${h}" fill="url(#${id}g)"/></mask></defs><g stroke-linejoin="round" stroke-linecap="round">${back}${body}</g></svg>`;
}
/** Turns a list of shapes into an SVG. style: cartoon, pixel, neon, paper, crayon or ink. */
export function render(list,w,h,style,scale=2,o={}){
 if(style==='paper')return paper(list,w,h,scale,o.card);
 if(style==='ink')return ink(list,w,h,scale,o.card);
 if(style==='crayon')return crayon(list,w,h,scale,o.seed,o.card);
 const id='t'+(uid++),defs=new Map();
 const grad=k=>{const n=id+k.slice(1);if(!defs.has(k))defs.set(k,`<linearGradient id="${n}" x1=".2" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${mix(k,[255,255,255],.28)}"/><stop offset=".5" stop-color="${k}"/><stop offset="1" stop-color="${mix(k,[40,16,84],.3)}"/></linearGradient>`);return `url(#${n})`;};
 const body=list.map(([k,d,o={}])=>{
  if(style==='neon'){
   if(k===K&&!o.l)return d.startsWith('<circle')||d.startsWith('<ellipse')&&o.f?`<g fill="#fff" stroke="none">${d}</g>`:`<g fill="#07061a" stroke="#8f9bd8" stroke-width="1.3">${d}</g>`;
   const top=Math.max(...hex(k)),q=k===K?'#ffffff':'#'+hex(k).map(v=>Math.min(255,Math.round(v*Math.max(1,245/top))).toString(16).padStart(2,'0')).join(''),w2=o.l||2,open=o.l||o.o;
   if(o.f)return `<g fill="${q}" fill-opacity=".75">${d}</g>`;
   return `<g fill="${open?'none':'#0c0a26'}" stroke="none" fill-opacity="${o.al?.2:.92}">${d}</g><g fill="none" stroke="${q}" stroke-width="${w2+3}" opacity=".55" filter="url(#${id}b)">${d}</g><g fill="${open?'none':q}" fill-opacity=".24" stroke="${q}" stroke-width="${w2}">${d}</g>`;}
  if(o.l)return `${o.l>=3&&k!==K?`<g fill="none" stroke="${K}" stroke-width="${o.l+3.4}">${d}</g>`:''}<g fill="none" stroke="${k}" stroke-width="${o.l}">${d}</g>`;
  if(o.o)return `<g fill="none" stroke="${k}" stroke-width="2.6">${d}</g>`;
  return `<g fill="${style==='pixel'?k:grad(k)}" ${o.f?'':`stroke="${K}" stroke-width="${o.w||2.4}"`}${o.al?` opacity="${o.al}"`:''}>${d}</g>`;}).join('');
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w*scale}" height="${h*scale}" viewBox="0 0 ${w} ${h}"><defs>${[...defs.values()].join('')}<filter id="${id}b" filterUnits="userSpaceOnUse" x="-6" y="-6" width="${w+12}" height="${h+12}"><feGaussianBlur stdDeviation="2"/></filter></defs><g stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}
