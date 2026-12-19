// Loads only the fonts a game uses, from the same font service the arcade already uses.
const FAMILY={'Press Start 2P':'Press+Start+2P','Pixelify Sans':'Pixelify+Sans:wght@700','VT323':'VT323','Fredoka':'Fredoka:wght@400;500;600;700','Luckiest Guy':'Luckiest+Guy','Bangers':'Bangers','Bungee':'Bungee','Orbitron':'Orbitron:wght@700','Audiowide':'Audiowide','Creepster':'Creepster','Cinzel':'Cinzel:wght@700','Rubik':'Rubik:wght@700'};
const asked=new Set();
export const fontsIn=(def,out=new Set(['Fredoka']))=>{const scan=v=>{if(typeof v==='string'){if(FAMILY[v])out.add(v);}else if(Array.isArray(v))v.forEach(scan);else if(v&&typeof v==='object')for(const k in v)scan(v[k]);};scan(def);return [...out];};
export async function loadFonts(list,wait=2500){const add=list.filter(f=>FAMILY[f]&&!asked.has(f));if(add.length){add.forEach(f=>asked.add(f));const l=document.createElement('link');l.rel='stylesheet';l.href='https://fonts.googleapis.com/css2?'+add.map(f=>'family='+FAMILY[f]).join('&')+'&display=swap';const ready=new Promise(r=>{l.onload=l.onerror=r;});document.head.append(l);await Promise.race([ready,new Promise(r=>setTimeout(r,wait))]);}
 await Promise.race([Promise.all(list.map(f=>document.fonts.load('700 20px "'+f+'"').catch(()=>{}))),new Promise(r=>setTimeout(r,wait))]);}
export const ALL_FONTS=Object.keys(FAMILY);
