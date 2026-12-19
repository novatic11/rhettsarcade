// Safe formulas for Arcade Studio rules. Text is parsed into a small tree and walked: nothing is ever executed as code.
const FUNCS={min:[1,6,(...a)=>Math.min(...a)],max:[1,6,(...a)=>Math.max(...a)],round:[1,1,Math.round],floor:[1,1,Math.floor],ceil:[1,1,Math.ceil],abs:[1,1,Math.abs],sqrt:[1,1,v=>Math.sqrt(Math.max(0,v))],clamp:[3,3,(v,a,b)=>Math.min(Math.max(v,a),b)],random:[0,2,null],if:[3,3,(c,a,b)=>c?a:b],sin:[1,1,v=>Math.sin(v*Math.PI/180)],cos:[1,1,v=>Math.cos(v*Math.PI/180)]};
export const FORMULA_FUNCTIONS=Object.keys(FUNCS);
export const MAX_FORMULA=200;
const fix=v=>typeof v==='number'?Number.isFinite(v)?Math.max(-1e15,Math.min(1e15,v)):0:v;
function tokens(text){
 const out=[],re=/\s*(?:(\d+(?:\.\d+)?|\.\d+)|([A-Za-z_][A-Za-z0-9_]*)|\[([^\[\]]{1,40})\]|(<=|>=|!=|==|[-+*/%^(),<>=]))/y;let at=0;
 while(at<text.length){if(/^\s*$/.test(text.slice(at)))break;re.lastIndex=at;const m=re.exec(text);if(!m)throw Error('Something near "'+text.slice(at,at+8).trim()+'" does not belong in a formula.');at=re.lastIndex;
  out.push(m[1]!==undefined?{n:Number(m[1])}:m[2]!==undefined?{w:m[2]}:m[3]!==undefined?{w:m[3].trim(),ref:1}:{o:m[4]==='='?'==':m[4]});if(out.length>120)throw Error('That formula is too long.');}
 return out;
}
/** Parse a formula. Names are checked by `known(name)`, which returns an id or null. */
export function parseFormula(text,known=()=>null){
 text=String(text).replace(/^=/,'');if(!text.trim())throw Error('Type a number or a formula.');if(text.length>MAX_FORMULA)throw Error('That formula is too long.');
 const t=tokens(text);let i=0,depth=0;const peek=o=>t[i]?.o===o,eat=o=>peek(o)?(i++,true):false;
 const guard=f=>{if(++depth>24)throw Error('That formula has too many brackets.');const v=f();depth--;return v;};
 const binary=(next,ops)=>()=>{let a=next();while(t[i]?.o&&ops.includes(t[i].o)){const o=t[i++].o;a=[o,a,next()];}return a;};
 const atom=()=>guard(()=>{const q=t[i++];if(!q)throw Error('The formula ends too early.');
  if(q.n!==undefined)return q.n;if(q.o==='-')return ['neg',atom()];if(q.o==='('){const v=compare();if(!eat(')'))throw Error('A bracket is missing.');return v;}
  if(q.w){if(!q.ref&&peek('(')&&FUNCS[q.w.toLowerCase()]){i++;const name=q.w.toLowerCase(),args=[];if(!peek(')'))do args.push(compare());while(eat(','));if(!eat(')'))throw Error('A bracket is missing after '+name+'.');const f=FUNCS[name];if(args.length<f[0]||args.length>f[1])throw Error(name+' needs '+(f[0]===f[1]?f[0]:f[0]+' to '+f[1])+' value'+(f[1]===1?'':'s')+'.');return ['f',name,...args];}
   const id=known(q.w);if(!id)throw Error('There is no value called "'+q.w+'".');return ['v',id];}
  throw Error('Check the formula near "'+q.o+'".');});
 const power=()=>{const a=atom();return eat('^')?['^',a,power()]:a;};
 const product=binary(power,['*','/','%']),sum=binary(product,['+','-']),compare=()=>guard(binary(sum,['<','>','<=','>=','==','!=']));
 const tree=compare();if(i<t.length)throw Error('Check the formula near the end.');return tree;
}
/** Evaluate a parsed formula. `read(id)` supplies values, `rand()` a number from 0 to 1. */
export function evalFormula(node,read,rand=Math.random){
 let steps=0;const run=n=>{if(++steps>400)return 0;if(typeof n==='number')return n;if(!Array.isArray(n))return 0;
  if(n[0]==='v'){const v=read(n[1]);return typeof v==='boolean'?+v:typeof v==='string'?Number(v)||0:fix(Number(v)||0);}if(n[0]==='neg')return -run(n[1]);
  if(n[0]==='f'){if(n[1]==='random'){const a=n[2]===undefined?0:run(n[2]),b=n[3]===undefined?(n[2]===undefined?1:0):run(n[3]),lo=Math.min(a,b),hi=Math.max(a,b);return n[2]===undefined?rand():Number.isInteger(lo)&&Number.isInteger(hi)?lo+Math.floor(rand()*(hi-lo+1)):lo+rand()*(hi-lo);}const f=FUNCS[n[1]];return f?fix(f[2](...n.slice(2).map(run))):0;}
  const a=run(n[1]),b=run(n[2]);switch(n[0]){case '+':return fix(a+b);case '-':return fix(a-b);case '*':return fix(a*b);case '/':return b===0?0:fix(a/b);case '%':return b===0?0:fix(a%b);case '^':return fix(a**b);case '<':return +(a<b);case '>':return +(a>b);case '<=':return +(a<=b);case '>=':return +(a>=b);case '==':return +(a===b);case '!=':return +(a!==b);}return 0;};
 return fix(run(node));
}
