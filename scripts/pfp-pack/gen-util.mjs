// Shared helpers for the generated profile pictures: a seeded random source, colour maths,
// path builders in the subjects.mjs shape format, and the "every picture differs" check.
export function rng(seed){
 let a=typeof seed==='number'?seed>>>0:[...String(seed)].reduce((h,c)=>Math.imul(h^c.charCodeAt(0),16777619)>>>0,2166136261);
 const next=()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};
 next.int=n=>Math.floor(next()*n);
 next.pick=list=>list[Math.floor(next()*list.length)];
 next.range=(lo,hi)=>lo+next()*(hi-lo);
 next.chance=p=>next()<p;
 /** Picks from {value:weight}. */
 next.weighted=w=>{const e=Object.entries(w).filter(([,v])=>v>0),t=e.reduce((s,[,v])=>s+v,0);let r=next()*t;for(const [k,v] of e){if((r-=v)<0)return k;}return e[e.length-1][0];};
 return next;
}

export const r1=n=>Math.round(n*10)/10;
const P=(x,y)=>`${r1(x)} ${r1(y)}`;

// ---------- colour ----------
const rgb=h=>{h=h.replace('#','');return [0,2,4].map(i=>parseInt(h.slice(i,i+2),16));};
const hex=c=>'#'+c.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,'0')).join('');
export const mix=(a,b,t)=>{const x=rgb(a),y=rgb(b);return hex(x.map((v,i)=>v+(y[i]-v)*t));};
/** HSL (degrees, 0-1, 0-1) to hex. */
export function hsl(h,s,l){h=((h%360)+360)%360/360;const f=n=>{const k=(n+h*12)%12,a=s*Math.min(l,1-l);return l-a*Math.max(-1,Math.min(k-3,9-k,1));};return hex([f(0),f(8),f(4)].map(v=>v*255));}
/** Rough colour name for a hue, used in picture notes. */
export function hueName(h,s=.6,l=.6){
 h=((h%360)+360)%360;
 if(s<.18)return l>.75?'white':l<.3?'charcoal':'grey';
 const names=[[12,'red'],[28,'coral'],[42,'orange'],[56,'amber'],[68,'yellow'],[90,'lime'],[150,'green'],[175,'teal'],[200,'sky-blue'],[235,'blue'],[262,'indigo'],[285,'violet'],[310,'purple'],[335,'pink'],[360,'red']];
 const n=names.find(([max])=>h<max)[1];
 if(l>.8&&s<.6)return n==='red'||n==='coral'?'blush':'pale '+n;
 return n;
}

// ---------- paths ----------
export const poly=pts=>'M'+pts.map(([x,y])=>P(x,y)).join('L')+'Z';
/** A rotated ellipse as a path (the shape format has no transforms). */
export function rotEllipse(cx,cy,rx,ry,deg){
 const t=deg*Math.PI/180,dx=rx*Math.cos(t),dy=rx*Math.sin(t);
 return `M${P(cx+dx,cy+dy)}A${r1(rx)} ${r1(ry)} ${r1(deg)} 1 1 ${P(cx-dx,cy-dy)}A${r1(rx)} ${r1(ry)} ${r1(deg)} 1 1 ${P(cx+dx,cy+dy)}Z`;
}
export function star(cx,cy,r,inner,n=5,rot=-90){
 const pts=[];for(let i=0;i<n*2;i++){const a=(rot+i*180/n)*Math.PI/180,rr=i%2?inner:r;pts.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}
 return poly(pts);
}
/** A horizontal slice of a circle between y1 and y2 (used for liquid levels and planet bands). */
export function circleBand(cx,cy,r,y1,y2){
 y1=Math.max(cy-r+.01,y1);y2=Math.min(cy+r-.01,y2);if(y2<=y1)return null;
 const w=y=>Math.sqrt(Math.max(0,r*r-(y-cy)*(y-cy)));
 const a=w(y1),b=w(y2),big=(y1<cy&&y2>cy)?0:0;
 // Right side runs from y1 down to y2, left side from y2 back up to y1.
 return `M${P(cx-a,y1)}L${P(cx+a,y1)}A${r} ${r} 0 ${big} 1 ${P(cx+b,y2)}L${P(cx-b,y2)}A${r} ${r} 0 ${big} 1 ${P(cx-a,y1)}Z`;
}
/** A scalloped (cloud-edged) ring of n bumps around an ellipse. */
export function scallop(cx,cy,rx,ry,n,bump=.62,rot=0){
 const pts=[];for(let i=0;i<n;i++){const a=(rot+i*360/n)*Math.PI/180;pts.push([cx+rx*Math.cos(a),cy+ry*Math.sin(a)]);}
 let d='M'+P(...pts[0]);
 for(let i=0;i<n;i++){const [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%n],ch=Math.hypot(x2-x1,y2-y1);d+=`A${r1(ch*bump)} ${r1(ch*bump)} 0 0 1 ${P(x2,y2)}`;}
 return d+'Z';
}
/** Points on a spiky ring (alternating radii). */
export function spikes(cx,cy,r,outer,n,rot=-90){
 const pts=[];for(let i=0;i<n*2;i++){const a=(rot+i*180/n)*Math.PI/180,rr=i%2?r:outer;pts.push([cx+rr*Math.cos(a),cy+rr*Math.sin(a)]);}
 return poly(pts);
}
/** The lower (front) or upper (back) half of a tilted ring around (cx,cy). */
export function ringHalf(cx,cy,R,Ry,w,deg,front){
 const t=deg*Math.PI/180,u=[Math.cos(t),Math.sin(t)],v=[-Math.sin(t),Math.cos(t)];
 const pt=(rx,ry,a)=>[cx+rx*Math.cos(a)*u[0]+ry*Math.sin(a)*v[0],cy+rx*Math.cos(a)*u[1]+ry*Math.sin(a)*v[1]];
 const r2=R-w,ry2=Math.max(1,Ry-w*Ry/R),s=front?1:0;
 const a=pt(R,Ry,0),b=pt(R,Ry,Math.PI),c=pt(r2,ry2,Math.PI),d=pt(r2,ry2,0);
 return `M${P(...a)}A${r1(R)} ${r1(Ry)} ${r1(deg)} 0 ${s} ${P(...b)}L${P(...c)}A${r1(r2)} ${r1(ry2)} ${r1(deg)} 0 ${1-s} ${P(...d)}Z`;
}

// ---------- uniqueness ----------
/** Keeps drawing candidates until `count` are found that each differ from every other in at least `minDiff` traits. */
export function distinct(count,minDiff,make,{tries=count*400}={}){
 const out=[],seen=new Set();
 for(let n=0;n<tries&&out.length<count;n++){
  const c=make(n),key=c.traits.join('|');
  if(seen.has(key))continue;
  if(out.some(o=>o.traits.reduce((d,v,i)=>d+(v!==c.traits[i]),0)<minDiff))continue;
  seen.add(key);out.push(c);
 }
 if(out.length<count)throw new Error(`only found ${out.length} of ${count} distinct (min ${minDiff})`);
 return out;
}

// ---------- names ----------
const BAD=['fuck','shit','bitch','cunt','dick','cock','puss','nigg','fag','slut','whore','rape','porn','penis','vagin','nazi','hitler','retard','kys','sex','tit','boob','ass','dumb','jack','anal','anus','cum','poo','pee','fart','butt','kill','die','dead','hate','gay','homo','spic','kike','chink','gook','wop','coon','twat','wank','prick','turd','crap','piss','damn','hell','bong','weed','meth','dope','nude','hump','scat','slag','bum','tard','lesb','trann','jizz','smut','skank','hoe','thot','simp','incel','cuck'];
// Names of famous characters and products the generators must not land on.
const TAKEN=['pikachu','gloom','snorlax','mimikyu','bulba','squirt','charm','eevee','jigglypuff','togepi','oddish','ditto','kirby','yoshi','mario','luigi','wario','sonic','tails','knuckles','gizmo','furby','pusheen','totoro','ponyo','bender','baymax','wall-e','eve','pixel','grogu','yoda','gonzo','elmo','grover','oscar','zelda','link','navi','boo','shrek','minion','smurf','gremlin','ewok','wookie','groot','stitch','olaf','sven','marshmallow','pou','tamagotchi','moomin','snoopy','garfield','pepe','doge','nyan','bubbles','blossom','buttercup','mojo','pinky','brain','dexter','blinky','inky','clyde','sully','mike','boo','dory','nemo','bruce','marlin','crush','squirt','blobfish','slimer','glurp','zim','gir','meep','beaker','animal','kermit','piggy','fozzie','ralph','tobi','mew','zubat','geodude','golem','onix','muk','grimer','gastly','haunter','gengar','koffing','weezing','chansey','blissey','lapras','vulpix','ninetales','ponyta','rapidash','growlithe','arcanine','abra','kadabra','alakazam','machop','bellsprout','tentacool','magnemite','voltorb','electrode','cubone','lickitung','rhydon','tangela','kangaskhan','horsea','goldeen','staryu','starmie','scyther','jynx','magmar','pinsir','tauros','magikarp','gyarados','porygon','omanyte','kabuto','aerodactyl','articuno','zapdos','moltres','dratini','dragonite','mewtwo','skitty','wooper','marill','sudowoodo','hoppip','sunkern','yanma','murkrow','misdreavus','unown','wobbuffet','girafarig','pineco','dunsparce','gligar','snubbull','qwilfish','shuckle','heracross','sneasel','teddiursa','slugma','swinub','corsola','remoraid','delibird','mantine','skarmory','houndour','phanpy','stantler','smeargle','tyrogue','elekid','magby','miltank','raikou','entei','suicune','larvitar','lugia','celebi'];
export function nameOk(name){const n=name.toLowerCase();return !BAD.some(w=>n.includes(w))&&!TAKEN.some(w=>n===w||n.startsWith(w)&&n.length<=w.length+1);}
export const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
export const article=w=>/^[aeiou]/i.test(w)?'an':'a';
/** "a, b and c" */
export const listing=parts=>{parts=parts.filter(Boolean);return parts.length<2?parts.join(''):parts.slice(0,-1).join(', ')+' and '+parts[parts.length-1];};
export const slug=s=>s.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
