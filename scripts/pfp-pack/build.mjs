// Builds the profile picture pack: every subject in subjects.mjs drawn in each of the ten art styles
// below, written to public/pfps/<style>-<subject>.svg, plus the Shop entries in public/rewards-model.js
// (between the PFP-PACK markers). Run with: node scripts/pfp-pack/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SUBJECTS} from './subjects.mjs';
import {MORE_SUBJECTS} from './subjects-more.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');

// ---------- colour helpers ----------
const rgb=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));};
const hex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t));};
function hsl(h){let [r,g,b]=rgb(h).map(v=>v/255);const max=Math.max(r,g,b),min=Math.min(r,g,b),l=(max+min)/2;let s=0,hue=0;if(max!==min){const d=max-min;s=l>.5?d/(2-max-min):d/(max+min);hue=max===r?(g-b)/d+(g<b?6:0):max===g?(b-r)/d+2:(r-g)/d+4;hue/=6;}return [hue,s,l];}
function fromHsl([h,s,l]){const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return hex([f(0),f(8),f(4)].map(v=>v*255));}
const saturate=(c,amt,light=0)=>{const [h,s,l]=hsl(c);return fromHsl([h,Math.min(1,s+amt),Math.max(0,Math.min(1,l+light))]);};
const pick=(list,i)=>list[i%list.length];

// ---------- shapes ----------
function shape(s,attr){
 const [t,...r]=s;
 if(t==='c')return `<circle cx="${r[0]}" cy="${r[1]}" r="${r[2]}"${attr}/>`;
 if(t==='e')return `<ellipse cx="${r[0]}" cy="${r[1]}" rx="${r[2]}" ry="${r[3]}"${attr}/>`;
 if(t==='r')return `<rect x="${r[0]}" y="${r[1]}" width="${r[2]}" height="${r[3]}" rx="${r[4]}"${attr}/>`;
 return `<path d="${r[0]}"${attr}/>`;
}
const role=s=>s[s.length-1];
const attrs=o=>Object.entries(o).filter(([,v])=>v!==undefined&&v!==null).map(([k,v])=>` ${k}="${v}"`).join('');
const line=(color,width,extra={})=>({fill:'none',stroke:color,'stroke-width':width,'stroke-linecap':'round','stroke-linejoin':'round',...extra});
/** Draws a subject, asking `paint(role,colour)` for each shape's attributes (null skips the shape). */
const draw=(subject,paint)=>subject.shapes.map(s=>{const r=role(s),a=paint(r,subject.colors[r]);return a?shape(s,attrs(a)):'';}).join('');
const solidOnly=subject=>({...subject,shapes:subject.shapes.filter(s=>['m','m2','a','a2'].includes(role(s)))});

const article=w=>/^[aeiou]/i.test(w)&&w!=='UFO'?'an':'a';
const lower=s=>s.name==='UFO'?'UFO':s.name.toLowerCase();

// ---------- the ten styles ----------
const STYLES=[
 {id:'sticker',label:'Sticker',style:'Kawaii sticker',price:90,note:s=>`A die-cut ${lower(s)} sticker, extra glossy and very cute.`,
  render(s,i){
   const bg=pick(['#ffe3ec','#e3f2ff','#e8ffe3','#fff4d6','#efe3ff','#ffe9dc'],i),dot=mix(bg,'#ffffff',.6),ink='#3a2e45';
   const pastel=c=>mix(c,'#ffffff',.12);
   const border=draw(solidOnly(s),()=>({fill:'#ffffff',stroke:'#ffffff','stroke-width':14,'stroke-linejoin':'round'}));
   const art=draw(s,(r,c)=>r==='ks'?line(ink,3):r==='as'?line(pastel(s.colors.a),5):r==='k'?{fill:ink}:r==='w'?{fill:'#ffffff'}:r==='ag'?{fill:s.colors.a,opacity:.35}:r==='bg'?{fill:bg,stroke:ink,'stroke-width':3}:{fill:pastel(c),stroke:ink,'stroke-width':3,'stroke-linejoin':'round'});
   return {defs:`<pattern id="d" width="18" height="18" patternUnits="userSpaceOnUse"><rect width="18" height="18" fill="${bg}"/><circle cx="4" cy="4" r="1.8" fill="${dot}"/><circle cx="13" cy="13" r="1.8" fill="${dot}"/></pattern><filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="2" dy="4" stdDeviation="2.5" flood-color="#4a3a60" flood-opacity=".3"/></filter>`,
    body:`<rect width="160" height="160" fill="url(#d)"/><g filter="url(#sh)">${border}</g>${art}<path d="M132 24l3 7 7 3-7 3-3 7-3-7-7-3 7-3z" fill="#ffffff"/>`};
  }},
 {id:'neon',label:'Neon',style:'Neon sign',price:140,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} bent from buzzing neon tubes on a dark brick wall.`,
  render(s,i){
   const set=[['#ff3cac','#2bd2ff','#fffb7d','#7cff6b'],['#2bd2ff','#ff3cac','#7cff6b','#fffb7d'],['#b967ff','#05ffa1','#fffb96','#ff71ce'],['#ff9f43','#00f0ff','#ff3cac','#fffb7d']][i%4];
   const map={m:set[0],m2:set[1],a:set[2],a2:set[3]};
   const art=draw(s,(r)=>r==='ks'?line(set[1],3):r==='as'?line(set[2],3.4):r==='k'?{fill:set[0]}:r==='w'?null:r==='ag'?{fill:set[2],opacity:.14}:r==='bg'?line(set[0],3.4):line(map[r],3.4));
   return {defs:`<pattern id="b" width="40" height="20" patternUnits="userSpaceOnUse"><rect width="40" height="20" fill="#140d22"/><path d="M0 19.5H40M20 0V10M0 10H40M40 10V20M0 10V20" stroke="#ffffff0d" stroke-width="1"/></pattern><filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    body:`<rect width="160" height="160" fill="url(#b)"/><g filter="url(#g)">${art}</g>`};
  }},
 {id:'popart',label:'Pop Art',style:'Pop art comic',price:120,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} in thick ink and halftone dots. POW!`,
  render(s,i){
   const [bg,dot]=pick([['#ffe600','#ff3d7f'],['#38d9ff','#1e3fff'],['#ff5ca8','#ffe600'],['#7cff6b','#00a86b']],i);
   const sat=c=>saturate(c,.35,-.02),ink='#111111';
   const shadow=draw(solidOnly(s),()=>({fill:ink,transform:'translate(5 5)'}));
   const art=draw(s,(r,c)=>r==='ks'?line(ink,4):r==='as'?line(ink,6):r==='k'?{fill:ink}:r==='w'?{fill:'#ffffff'}:r==='ag'?{fill:'#ffffff',opacity:.4}:r==='bg'?{fill:bg,stroke:ink,'stroke-width':4}:{fill:sat(c),stroke:ink,'stroke-width':4,'stroke-linejoin':'round'});
   return {defs:`<pattern id="h" width="9" height="9" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="9" height="9" fill="${bg}"/><circle cx="4.5" cy="4.5" r="2.2" fill="${dot}" opacity=".55"/></pattern>`,
    body:`<rect width="160" height="160" fill="url(#h)"/><path d="M80 80L0 20V0h30zM80 80L160 30V0h-40zM80 80L160 130v30h-30zM80 80L0 140v20h40z" fill="#ffffff" opacity=".28"/>${shadow}${art}`};
  }},
 {id:'blueprint',label:'Blueprint',style:'Blueprint',price:100,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} drafted to scale in crisp white line.`,
  render(s,i){
   const bg=pick(['#1b4f8f','#18457d','#1d5a99'],i),ln='#e8f4ff';
   const art=draw(s,(r)=>r==='ks'?line(ln,1.6):r==='as'?line(ln,2,{'stroke-dasharray':'5 4'}):r==='k'?{fill:ln}:r==='w'?line(ln,1.2):r==='ag'?{fill:ln,opacity:.12}:r==='bg'?{fill:bg,stroke:ln,'stroke-width':2}:{fill:'#ffffff12',stroke:ln,'stroke-width':2,'stroke-linejoin':'round'});
   return {defs:`<pattern id="gr" width="16" height="16" patternUnits="userSpaceOnUse"><rect width="16" height="16" fill="${bg}"/><path d="M16 0V16H0" fill="none" stroke="#ffffff1f" stroke-width="1"/></pattern>`,
    body:`<rect width="160" height="160" fill="url(#gr)"/><rect x="6" y="6" width="148" height="148" fill="none" stroke="#ffffff55" stroke-width="1"/>${art}<path d="M14 150H60M14 146V154M60 146V154" stroke="${ln}" stroke-width="1"/><text x="146" y="153" text-anchor="end" font-family="monospace" font-size="7" fill="${ln}">FIG. ${String(i+1).padStart(2,'0')}</text>`};
  }},
 {id:'sunset',label:'Sunset',style:'Retro sunset',price:130,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} silhouetted against a striped retro sunset.`,
  render(s,i){
   const [top,mid,low]=pick([['#2b1055','#d53a9d','#ffb36b'],['#1a2a6c','#b21f1f','#fdbb2d'],['#3a1c71','#d76d77','#ffaf7b'],['#0f2027','#ff6e7f','#ffd194']],i);
   const sil='#1d0b33',glow='#ffc48a';
   const art=draw(s,(r)=>r==='ks'?line(glow,2.4):r==='as'?line(glow,3):r==='k'||r==='w'?{fill:glow}:r==='ag'?{fill:glow,opacity:.25}:r==='bg'?{fill:mid}:{fill:sil,stroke:'#ff8fb1','stroke-width':1.2});
   return {defs:`<linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${top}"/><stop offset=".6" stop-color="${mid}"/><stop offset="1" stop-color="${low}"/></linearGradient><linearGradient id="su" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset="1" stop-color="#ff7e5f"/></linearGradient><clipPath id="cut"><rect width="160" height="160"/></clipPath>`,
    body:`<rect width="160" height="160" fill="url(#sk)"/><circle cx="80" cy="96" r="54" fill="url(#su)"/><g fill="${mid}"><rect y="104" width="160" height="4"/><rect y="116" width="160" height="6"/><rect y="130" width="160" height="8"/></g><rect y="146" width="160" height="14" fill="${sil}"/><g clip-path="url(#cut)">${art}</g>`};
  }},
 {id:'glass',label:'Stained Glass',style:'Stained glass',price:170,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} pieced together from jewel-toned glass and lead.`,
  render(s,i){
   const lead='#171717',tiles=pick([['#1d3557','#2a4d7a','#243f66'],['#3d1d57','#5a2a7a','#4a2366'],['#1d4a3a','#2a6a52','#235a46'],['#5a1d2a','#7a2a3a','#662332']],i);
   const jewel=c=>saturate(c,.3,-.06);
   const art=draw(s,(r,c)=>r==='ks'?line(lead,4):r==='as'?line(lead,6):r==='k'?{fill:lead}:r==='w'?{fill:'#fff6d8',stroke:lead,'stroke-width':3}:r==='ag'?{fill:'#fff6d8',opacity:.35}:r==='bg'?{fill:tiles[0],stroke:lead,'stroke-width':5}:{fill:jewel(c),stroke:lead,'stroke-width':5,'stroke-linejoin':'round'});
   return {defs:`<pattern id="t" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M0 0H20L12 22L0 18Z" fill="${tiles[0]}"/><path d="M20 0H40V16L12 22Z" fill="${tiles[1]}"/><path d="M0 18L12 22L26 40H0Z" fill="${tiles[2]}"/><path d="M12 22L40 16V40H26Z" fill="${tiles[0]}"/><path d="M0 0H40V40H0ZM20 0L12 22L0 18M12 22L40 16M12 22L26 40" fill="none" stroke="${lead}" stroke-width="2.5"/></pattern><radialGradient id="l" cx=".35" cy=".25" r=".8"><stop offset="0" stop-color="#ffffff" stop-opacity=".35"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`,
    body:`<rect width="160" height="160" fill="url(#t)"/>${art}<rect width="160" height="160" fill="url(#l)"/><rect x="3" y="3" width="154" height="154" fill="none" stroke="${lead}" stroke-width="6"/>`};
  }},
 {id:'chalky',label:'Chalk',style:'Chalkboard',price:90,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} sketched in coloured chalk at recess.`,
  render(s,i){
   const board=pick(['#2c4a3c','#2a3f4a','#3a3a3a'],i),chalk='#f4f4ec',soft=c=>mix(c,'#ffffff',.35);
   const art=draw(s,(r,c)=>r==='ks'?line(chalk,3):r==='as'?line(soft(s.colors.a),3.5):r==='k'?{fill:chalk}:r==='w'?{fill:chalk,opacity:.85}:r==='ag'?{fill:chalk,opacity:.12}:r==='bg'?{fill:board,stroke:chalk,'stroke-width':2.6}:{fill:soft(c),'fill-opacity':.28,stroke:soft(c),'stroke-width':3,'stroke-linejoin':'round'});
   return {defs:`<filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${i+3}"/><feDisplacementMap in="SourceGraphic" scale="2.6"/></filter><radialGradient id="sm" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#ffffff" stop-opacity=".08"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></radialGradient>`,
    body:`<rect width="160" height="160" fill="${board}"/><rect width="160" height="160" fill="url(#sm)"/><g filter="url(#rough)">${art}</g><rect y="150" width="160" height="10" fill="#7a5230"/><rect x="104" y="147" width="18" height="4" rx="2" fill="${chalk}"/>`};
  }},
 {id:'watercolor',label:'Watercolor',style:'Watercolor',price:130,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} painted in soft washes on textured paper.`,
  render(s,i){
   const wash=pick(['#a8d8ea','#f6c6ea','#fce38a','#b8f2c8','#d4c1ff'],i),pen='#3b2f3f';
   const art=draw(s,(r,c)=>r==='ks'?line(pen,1.8):r==='as'?line(s.colors.a,3,{opacity:.8}):r==='k'?{fill:pen}:r==='w'?{fill:'#ffffff',opacity:.85}:r==='ag'?{fill:s.colors.a,opacity:.25}:r==='bg'?{fill:'#fbf7ef'}:{fill:c,'fill-opacity':.82});
   return {defs:`<filter id="wc" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".035" numOctaves="3" seed="${i+1}" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="7"/><feGaussianBlur stdDeviation=".7"/></filter><radialGradient id="bl" cx=".5" cy=".55" r=".5"><stop offset="0" stop-color="${wash}" stop-opacity=".75"/><stop offset="1" stop-color="${wash}" stop-opacity="0"/></radialGradient>`,
    body:`<rect width="160" height="160" fill="#fbf7ef"/><circle cx="80" cy="86" r="76" fill="url(#bl)" filter="url(#wc)"/><g filter="url(#wc)">${art}</g>`};
  }},
 {id:'starlight',label:'Starlight',style:'Constellation glow',price:150,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} glowing softly among the stars.`,
  render(s,i){
   const sky=pick([['#0b1033','#2a1b5c'],['#05162b','#103d5c'],['#140a2a','#3a1450']],i),pale=c=>mix(c,'#ffffff',.55),ink='#1b2140';
   let stars='';for(let n=0;n<26;n++){const x=(n*53+i*17)%156+2,y=(n*37+i*29)%156+2,r=n%7===0?1.6:.8;stars+=`<circle cx="${x}" cy="${y}" r="${r}" fill="#ffffff" opacity="${.4+(n%3)*.2}"/>`;}
   const art=draw(s,(r,c)=>r==='ks'?line(ink,2.4):r==='as'?line('#ffffff',2.4):r==='k'?{fill:ink}:r==='w'?{fill:'#ffffff'}:r==='ag'?{fill:'#ffffff',opacity:.16}:r==='bg'?{fill:sky[0],stroke:'#ffffff','stroke-width':1.5}:{fill:pale(c),stroke:'#ffffff','stroke-width':1.5,'stroke-linejoin':'round'});
   return {defs:`<radialGradient id="sk" cx=".5" cy=".4" r=".8"><stop offset="0" stop-color="${sky[1]}"/><stop offset="1" stop-color="${sky[0]}"/></radialGradient><filter id="gl" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`,
    body:`<rect width="160" height="160" fill="url(#sk)"/>${stars}<g filter="url(#gl)">${art}</g>`};
  }},
 {id:'golden',label:'Golden',style:'Gold coin',price:210,note:s=>`${article(lower(s))==='an'?'An':'A'} ${lower(s)} struck into a shining gold coin.`,
  render(s,i){
   const G={m:'#e6bf52',m2:'#c99a2e',a:'#f5d97f',a2:'#b8862a'},edge='#6b4a0a';
   const art=draw(s,(r)=>r==='ks'?line(edge,3):r==='as'?line(G.a,4):r==='k'?{fill:edge}:r==='w'?{fill:'#fff3c4'}:r==='ag'?{fill:'#fff3c4',opacity:.3}:r==='bg'?{fill:'#d4a93c',stroke:edge,'stroke-width':2.5}:{fill:G[r],stroke:edge,'stroke-width':2.5,'stroke-linejoin':'round'});
   const bg=pick(['#1a1208','#0f1a14','#1a0f1a'],i);
   return {defs:`<radialGradient id="co" cx=".38" cy=".32" r=".8"><stop offset="0" stop-color="#fff1b0"/><stop offset=".45" stop-color="#e8c25a"/><stop offset="1" stop-color="#a0711a"/></radialGradient><filter id="em"><feDropShadow dx="-1" dy="-1" stdDeviation=".6" flood-color="#fff8d6" flood-opacity=".8"/><feDropShadow dx="1.5" dy="2" stdDeviation="1" flood-color="#4a3000" flood-opacity=".6"/></filter>`,
    body:`<rect width="160" height="160" fill="${bg}"/><circle cx="80" cy="80" r="72" fill="url(#co)" stroke="#7a560f" stroke-width="3"/><circle cx="80" cy="80" r="62" fill="none" stroke="#7a560f" stroke-width="1.5" stroke-dasharray="2 3"/><g filter="url(#em)" transform="translate(80 80) scale(.72) translate(-80 -84)">${art}</g><path d="M30 46A60 60 0 0 1 70 18" stroke="#ffffff" stroke-width="3" fill="none" opacity=".55" stroke-linecap="round"/>`};
  }}
];

// ---------- build ----------
const out=path.join(root,'public/pfps');
const model=fs.readFileSync(path.join(root,'public/rewards-model.js'),'utf8');
// Hand-made items only: the pack's own earlier entries sit between the markers.
const handMade=model.replace(/\/\* PFP-PACK \*\/[\s\S]*\/\* PFP-PACK-END \*\//,'');
const existing=new Set([...handMade.matchAll(/kind:'pfp',pfp:'([^']+)'/g)].map(m=>m[1]));
const existingNames=new Set([...handMade.matchAll(/kind:'pfp',pfp:'[^']+',name:"([^"]+)"/g)].map(m=>m[1]));
const fresh=new Set();
// Only the pack's own files are replaced; hand-drawn pictures that share a prefix (sticker-cat.svg) stay.
const entries=[];
// The previous build's pictures are deleted first, so a picture dropped from the pack leaves no file behind.
const block=model.match(/\/\* PFP-PACK \*\/([\s\S]*)\/\* PFP-PACK-END \*\//);
for(const m of (block?block[1]:'').matchAll(/pfp:'([^']+)'/g)){const p=path.join(out,m[1]+'.svg');if(!existing.has(m[1])&&fs.existsSync(p))fs.unlinkSync(p);}
// Each subject is drawn in three of the ten styles (the last two in two), rotating so every style is used about as often.
// A style is skipped when its picture would clash with a hand-made one (Neon Tiger).
const ALL=[...SUBJECTS,...MORE_SUBJECTS],TARGET=460;
if(new Set(ALL.map(s=>s.id)).size!==ALL.length)throw new Error('duplicate subject id');
ALL.forEach((s,si)=>{
 const want=si<TARGET-ALL.length*2?3:2;let made=0;
 for(let k=0;k<STYLES.length&&made<want;k++){
  const ti=(si*3+k)%STYLES.length,st=STYLES[ti],id=`${st.id}-${s.id}`,name=`${st.label} ${s.name}`;
  if(existing.has(id)||existingNames.has(name))continue;
  if(fresh.has(id))throw new Error('duplicate '+id);fresh.add(id);made++;
  const i=si*3+ti,{defs,body}=st.render(s,i),note=st.note(s);
  const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="${name}: ${note.replace(/[<>&"]/g,'')}"><defs>${defs}</defs>${body}</svg>\n`;
  fs.writeFileSync(path.join(out,id+'.svg'),svg);
  const price=st.price+(s.group==='creature'?20:s.group==='animal'?10:0)+(si%3)*10;
  entries.push(` {id:'pfp:${id}',kind:'pfp',pfp:'${id}',name:"${name}",price:${price},note:"${note.replace(/"/g,'\\"')}",style:'${st.style}'},`);
 }
});
const file=path.join(root,'public/rewards-model.js'),eol=model.includes('\r\n')?'\r\n':'\n',start='/* PFP-PACK */',end='/* PFP-PACK-END */';
const a=model.indexOf(start),b=model.indexOf(end);if(a<0||b<a)throw new Error('PFP-PACK markers missing');
fs.writeFileSync(file,model.slice(0,a+start.length)+eol+entries.join(eol)+eol+model.slice(b));
console.log('built',entries.length,'profile pictures');
