// Filtering, searching and sorting for the Themes tab.
import {CATEGORIES,TAGS} from './theme-tags.js';
const tag=id=>TAGS[id]||[0,0,0];
export const category=id=>CATEGORIES[tag(id)[0]],dark=id=>tag(id)[1]===1;
export const painted=id=>tag(id)[2]===1;
function hue(hex){
 const [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255),max=Math.max(r,g,b),d=max-Math.min(r,g,b);
 if(d<.09)return 400+max*10; // greys go last, dark to light
 return ((max===r?(g-b)/d:max===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360;
}
/** The themes to show for a set of filters, in order. */
export function pickThemes(themes,view,{favorites=[],recent=[],current=''}={}){
 const words=view.query.toLowerCase().split(/\s+/).filter(Boolean);
 const list=themes.map((theme,at)=>({theme,at})).filter(({theme:t})=>{
  if(view.show==='owned'&&!t.unlocked||view.show==='favorites'&&!favorites.includes(t.id))return false;
  if(view.category!=='All'&&category(t.id)!==view.category)return false;
  if(view.tone!=='any'&&dark(t.id)!==(view.tone==='dark'))return false;
  if(view.moving&&!painted(t.id))return false;
  if(!words.length)return true;
  const hay=(t.name+' '+t.id.replaceAll('-',' ')+' '+t.note+' '+category(t.id)+' '+(dark(t.id)?'dark':'light')).toLowerCase();return words.every(w=>hay.includes(w));
 });
 const name=(a,b)=>a.theme.name.localeCompare(b.theme.name);
 const order=id=>{if(id===current)return -1;const i=recent.indexOf(id);return i<0?999:i;};
 const hit=t=>{const n=t.name.toLowerCase();return words.length&&words.every(w=>n.includes(w))?0:1;};
 const by={recent:(a,b)=>order(a.theme.id)-order(b.theme.id)||name(a,b),name,new:(a,b)=>b.at-a.at,color:(a,b)=>hue(a.theme.color)-hue(b.theme.color)||name(a,b)}[view.sort];
 return list.sort((a,b)=>hit(a.theme)-hit(b.theme)||by(a,b)).map(x=>x.theme);
}
