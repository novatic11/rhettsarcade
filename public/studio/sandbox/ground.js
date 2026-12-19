// Painted surfaces, and the small text codes that sculpted ground is saved as.
export const CELL=10,STEP=5; // painted squares are 10 m, the height grid is 5 m
/** code, name, colour, side colour, grip */
export const GROUNDS=[['g','Grass','#79b84f'],['d','Dirt','#a5794f'],['s','Sand','#d8bf84'],['w','Snow','#f1f5f8'],['c','Pavement','#a9a69d'],['r','Road','#4a4e58'],['t','Race track','#3f4148'],['f','Farm field','#8a6440'],['k','Rock','#8d8b87'],['l','Lava','#ff6a1a'],['m','Moon dust','#a9abb3'],['b','Tiles','#b8ab92']];
export const GROUND=new Map(GROUNDS.map(g=>[g[0],g]));
// ---------- Small text codes, so sculpted ground saves well ----------
export function packRuns(a){let o='',i=0;while(i<a.length){let n=1;while(i+n<a.length&&a[i+n]===a[i])n++;o+=(o?',':'')+a[i]+(n>1?'*'+n:'');i+=n;}return o;}
export function readRuns(t,n){const out=new Int16Array(n);if(typeof t!=='string'||!t)return out;let k=0;for(const p of t.split(',')){const m=/^(-?\d{1,4})(?:\*(\d{1,6}))?$/.exec(p);if(!m)break;const v=Math.max(-240,Math.min(400,+m[1]));for(let c=Math.min(+(m[2]||1),n-k);c>0;c--)out[k++]=v;if(k>=n)break;}return out;}
export function packPaint(a){let o='',i=0;while(i<a.length){let n=1;while(i+n<a.length&&a[i+n]===a[i])n++;o+=a[i]+(n>1?n:'');i+=n;}return o;}
export function readPaint(t,n){const out=new Array(n).fill('.');if(typeof t!=='string')return out;let k=0;for(const m of t.matchAll(/([a-z.])(\d{0,5})/g)){for(let c=Math.min(+(m[2]||1),n-k);c>0;c--)out[k++]=m[1]==='.'||GROUND.has(m[1])?m[1]:'.';if(k>=n)break;}return out;}

