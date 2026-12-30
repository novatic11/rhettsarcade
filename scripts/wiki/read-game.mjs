// Reads the named things (weapons, enemies, levels...) written as plain data in a game's source,
// without running the game. Each row is the object's simple values plus _c, the path it was found at.
import fs from 'node:fs';
import {createRequire} from 'node:module';
const acorn=createRequire(import.meta.url)('acorn');
const key=p=>p.computed?undefined:p.key?.name??p.key?.value;
/** The value of a literal, or undefined if the game works it out while running. */
export function value(n,depth=0){
 if(!n||depth>5)return undefined;
 if(n.type==='Literal')return n.regex?undefined:n.value;
 if(n.type==='TemplateLiteral')return n.expressions.length?undefined:n.quasis[0].value.cooked;
 if(n.type==='UnaryExpression'){const v=value(n.argument,depth);return n.operator==='-'&&typeof v==='number'?-v:n.operator==='!'&&typeof v==='number'?!v:undefined;}
 if(n.type==='BinaryExpression'){const a=value(n.left,depth),b=value(n.right,depth);if(a===undefined||b===undefined)return undefined;return n.operator==='+'?a+b:n.operator==='*'?a*b:n.operator==='/'?a/b:n.operator==='-'?a-b:undefined;}
 if(n.type==='ArrayExpression')return n.elements.map(e=>value(e,depth+1));
 if(n.type==='ObjectExpression'){const o={};for(const p of n.properties)if(p.type==='Property'){const v=value(p.value,depth+1);if(v!==undefined)o[key(p)]=v;}return o;}
}
export function parse(code){
 let error;for(const sourceType of ['module','script'])try{return acorn.parse(code,{ecmaVersion:'latest',sourceType,allowHashBang:true,allowReturnOutsideFunction:true});}catch(e){error=e;}
 throw error;
}
export function rows(code){
 const out=[];
 (function walk(n,at){
  if(!n||typeof n!=='object')return;
  if(Array.isArray(n)){for(const x of n)walk(x,at);return;}
  if(!n.type)return;
  if(n.type==='VariableDeclarator'&&n.id.name)at=[n.id.name];
  else if(n.type==='AssignmentExpression'){const l=n.left;at=[l.name||(l.object?.name&&l.property?.name?l.object.name+'.'+l.property.name:l.property?.name)||at[0]];}
  else if(n.type==='FunctionDeclaration')at=[(n.id?.name||'')+'()'];
  else if(n.type==='CallExpression'&&at.length<5){const f=n.callee.name||n.callee.property?.name,first=n.arguments[0];if(f&&!['map','freeze','forEach'].includes(f))at=[...at,f+'('+(first?.name||(typeof first?.value==='string'?first.value:''))];}
  if(n.type==='ObjectExpression'){const o=value(n);if(Object.values(o).some(v=>typeof v==='string'))out.push({...o,_c:at.join('.')});}
  if(n.type==='ArrayExpression'){const v=value(n);if(v.filter(x=>typeof x==='string').length>=2&&v.length<14)out.push({t:v,_c:at.join('.')+'[]'});}
  for(const k in n){if(k==='type')continue;const v=n[k];if(v&&typeof v==='object')walk(v,n.type==='Property'&&k==='value'&&at.length<5?[...at,String(key(n))]:at);}
 })(parse(code),['']);
 return out;
}
/** Every script in a file: the file itself, or the inline scripts of a page. */
export const scripts=file=>{const raw=fs.readFileSync(file,'utf8');return file.endsWith('.html')?[...raw.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!/json|shader|importmap/.test(m[1])).map(m=>m[2]):[raw];};
export const readRows=file=>scripts(file).flatMap(rows);
