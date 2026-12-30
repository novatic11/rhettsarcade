// Pictures for the menus: one sheet per kind, addressed by name.
import*as D from'./data.js';
import{LIST}from'./parts.js';
const F=Object.keys(D.FOES),gear=[...Object.keys(D.WEAPONS),...Object.keys(D.PODS)];
const SHEETS={f:['frames',8,Object.keys(D.FRAMES),240,280],m:['megas',4,Object.keys(D.MEGAS),400,440],g:['gear',4,gear.map((k,i)=>(i<Object.keys(D.WEAPONS).length?'w:':'p:')+k),320,180],e:['foes',8,[...F.filter(k=>D.FOES[k].c<4),...Object.values(D.BOSSES).map(b=>b.k),...F.filter(k=>D.FOES[k].c===4)],200,220],
 b:['parts',16,LIST,132,120],
 i:['props',6,['dmg','hull','speed','core','armor','crit','regen','leech','cool','pod','dash','salvage','funds','mega','repair','revive','boom','buddy','heli'],180,150]};
const ALIAS={plate:'armor',power:'dmg',boots:'speed',scrap:'salvage'};
const css=(k,id)=>{const[n,c,l]=SHEETS[k],i=Math.max(0,l.indexOf(ALIAS[id]||id)),r=Math.ceil(l.length/c);return`background-image:url(img/${n}.webp);background-size:${c*100}% ${r*100}%;background-position:${c>1?i%c/(c-1)*100:0}% ${r>1?(i/c|0)/(r-1)*100:0}%`;};
// kinds: f mech, m Mega Mech, w weapon, p shoulder weapon, e enemy, i item, b limb (slot:id)
export const art=(k,id,cls='')=>{const g=k==='w'||k==='p',s=g?'g':k,[,,,w,h]=SHEETS[s];return`<i class="art ${cls}" style="aspect-ratio:${w}/${h};${css(s,g?k+':'+id:id)}"></i>`;};
for(const s of Object.values(SHEETS)){const i=new Image();i.src=`img/${s[0]}.webp`;}
