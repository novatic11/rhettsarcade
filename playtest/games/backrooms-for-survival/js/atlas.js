// The drawn map of every level and how they join, and the saved progress behind it.
import {KEYS,OLD,info,SPOT,LINKS} from './tree.js';
const KEY='backrooms-for-survival-tree-v1',ALL=[...Object.keys(OLD),...KEYS],NS='http://www.w3.org/2000/svg';
export const progress=(()=>{let d={};try{d=JSON.parse(localStorage.getItem(KEY))||{};}catch{}const ok=l=>new Set((Array.isArray(l)?l:[]).filter(k=>ALL.includes(k)));return{at:ALL.includes(d.at)?d.at:null,from:ALL.includes(d.from)?d.from:null,seen:ok(d.seen),won:ok(d.won)};})();
export const keep=()=>{try{localStorage.setItem(KEY,JSON.stringify({at:progress.at,from:progress.from,seen:[...progress.seen],won:[...progress.won]}));}catch{}};
const put=(p,t,a,text)=>{const e=document.createElementNS(NS,t);for(const k in a)e.setAttribute(k,a[k]);if(text)e.textContent=text;p.append(e);return e;};
// Long names go on two lines.
const split=s=>{if(s.length<15)return[s];const w=s.split(' ');let b=null,d=99;for(let i=1;i<w.length;i++){const a=w.slice(0,i).join(' '),c=w.slice(i).join(' '),m=Math.max(a.length,c.length);if(m<d){d=m;b=[a,c];}}return b||[s];};
export function drawAtlas(svg,here,go){svg.replaceChildren();const at=k=>[SPOT[k][0]*10.4+30,SPOT[k][1]*8.6];
 for(const[a,b,one]of LINKS){const p=at(a),q=at(b),d=Math.hypot(q[0]-p[0],q[1]-p[1]),n=[(q[1]-p[1])/d,-(q[0]-p[0])/d],bend=one&&d>200?70:d*.05,m=[(p[0]+q[0])/2+n[0]*bend,(p[1]+q[1])/2+n[1]*bend];put(svg,'path',{d:`M${p}Q${m} ${q}`,class:'link'+(progress.seen.has(a)&&progress.seen.has(b)?' known':'')+(one?' one':'')});}
 for(const k of ALL){const l=info(k),[x,y]=at(k),g=put(svg,'g',{class:'node'+(progress.seen.has(k)?' seen':'')+(progress.won.has(k)?' won':'')+(k===here?' here':''),transform:`translate(${x} ${y})`,tabindex:0,role:'button','aria-label':`Go to Level ${l.n}, ${l.name}`});
  put(g,'circle',{r:19});put(g,'text',{y:6.5,class:'num'},String(l.n));split(l.name).forEach((s,i)=>put(g,'text',{y:36+i*15,class:'name'},s));const f=()=>go(k);g.addEventListener('click',f);g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();f();}});}}
