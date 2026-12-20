// Checks a Sandbox game the same way the other game types are checked: only known fields survive, every number is bounded.
import {propOn} from '../engine/kit.js';
import {SETTINGS3,WORLD_PROPS,KINDS,MISSION,EVENT,LIMITS3,MODEL,kindOf,full} from './kit.js';
import {packRuns,readRuns,packPaint,readPaint,CELL} from './ground.js';
const isObj=v=>!!v&&typeof v==='object'&&!Array.isArray(v),arr=v=>Array.isArray(v)?v:[],r2=v=>Math.round(v*100)/100;
/** Leaves out settings that are at their normal value or don't apply, so saved games stay small. */
export function slim(props,o){const out={};for(const p of props){const v=o[p.k];if(!propOn(p,o))continue;if(p.type==='list'){if(v.length)out[p.k]=v.map(q=>{const s=slim(p.of,q);for(const f of p.of)if(f.k==='k'||p.of.length===1)s[f.k]=q[f.k];return s;});}else if(v!==p.def)out[p.k]=v;}return out;}
export const fill=(props,raw)=>{const o=full(props,raw);for(const p of props)if(p.type==='list')o[p.k]=o[p.k].map(q=>fill(p.of,q));return o;};
/** kit: the shared cleaning helpers from engine/validate.js. */
export function cleanSandbox(raw,{cleanProps,cleanText,cleanNum,cleanId,COLOR,FORMAT,VERSION}){
 const g={format:FORMAT,v:VERSION,template:'sandbox',style:'lowpoly',theme:'sandbox',settings:{}};
 for(const s of SETTINGS3)g.settings[s.id]=slim(s.props,cleanProps(s.props,raw.settings?.[s.id]));
 const ids=new Set(),worlds=new Set(),fresh=(v,set,letter)=>{let id=cleanId(v);if(!id||set.has(id)){id=letter+set.size.toString(36)+'x';while(set.has(id))id+='x';}set.add(id);return id;};let total=0;
 const props=(list,v)=>slim(list,cleanProps(list,v));
 g.scenes=arr(raw.scenes).slice(0,LIMITS3.worlds).filter(isObj).map(s=>{const id=fresh(s.id,worlds,'w'),p=cleanProps(WORLD_PROPS,s.p),n=p.size,H=readRuns(s.high,(n*2+1)**2),A=readPaint(s.paint,n*n),half=n*CELL/2+60;
  const w={id,name:cleanText(s.name,40)||'World',kind:'level',p:slim(WORLD_PROPS,p),high:H.some(v=>v)?packRuns(H):'',paint:A.some(v=>v!=='.')?packPaint(A):'',objects:[],missions:[],events:[]};
  for(const o of arr(s.objects).slice(0,LIMITS3.objects)){if(total>=LIMITS3.total)break;if(!isObj(o)||!Object.hasOwn(KINDS,o.t))continue;const has=['prop','car','char','item'].includes(o.t);if(has&&(!MODEL.has(o.m)||kindOf(o.m)!==o.t))continue;total++;
   const q={id:fresh(o.id,ids,'o'),t:o.t};if(has)q.m=o.m;q.x=r2(cleanNum(o.x,0,-half,half));q.z=r2(cleanNum(o.z,0,-half,half));const y=r2(cleanNum(o.y,0,-30,300));if(y)q.y=y;const r=r2(cleanNum(o.r,0,-3600,3600)%360);if(r)q.r=r;const sc=r2(cleanNum(o.s,1,.1,12));if(sc!==1)q.s=sc;if(COLOR.test(o.c))q.c=o.c.toLowerCase();const nm=cleanText(o.n,30);if(nm)q.n=nm;const pr=props(KINDS[o.t].props,o.p);if(Object.keys(pr).length)q.p=pr;w.objects.push(q);}
  const mi=new Set();w.missions=arr(s.missions).slice(0,LIMITS3.missions).filter(isObj).map(m=>({id:fresh(m.id,mi,'m'),...props(MISSION,m)}));
  const ev=new Set();w.events=arr(s.events).slice(0,LIMITS3.events).filter(isObj).map(m=>({id:fresh(m.id,ev,'e'),...props(EVENT,m)}));return w;});
 if(!g.scenes.length)throw Error('A game needs at least one world.');g.start=worlds.has(raw.start)?raw.start:g.scenes[0].id;
 // These parts belong to the other game types. They stay empty so shared tools can read any game.
 g.hud={look:{font:'Fredoka',panel:'',button:'',color:'#ffffff',accent:'#ffd23f'},items:[]};g.screens=[];g.shops=[];g.roster=[];g.rules=[];g.vars=[];g.anims=[];
 const au=isObj(raw.audio)?raw.audio:{};g.audio={music:'',musicVol:cleanNum(au.musicVol,.6,0,1),sfxVol:cleanNum(au.sfxVol,.8,0,1),muteMusic:au.muteMusic===true,muteSfx:au.muteSfx===true,sounds:{}};g.controls={touch:'stick',keys:{}};return g;
}
/** A cover picture: a camera and a short list of models. Never an image. */
export function cleanShot3(l,{cleanProps,cleanNum,COLOR}){
 if(!Array.isArray(l.cam)||!isObj(l.g))return null;const g=l.g,cam=[0,1,2,3,4,5].map(i=>r2(cleanNum(l.cam[i],i===1?20:0,-700,900)));cam.push(r2(cleanNum(l.cam[6],1,.15,1.8)));if(Math.hypot(cam[0]-cam[3],cam[1]-cam[4],cam[2]-cam[5])<.05)cam[5]+=1;
 const p=cleanProps(WORLD_PROPS,g.p),n=p.size,H=readRuns(g.high,(n*2+1)**2),A=readPaint(g.paint,n*n),ms=arr(g.ms).slice(0,220).map(m=>MODEL.has(m)&&kindOf(m)?m:''),o=[];
 for(const q of arr(g.o).slice(0,220)){if(!Array.isArray(q)||!ms[q[0]])continue;const v=[Math.round(cleanNum(q[0],0,0,219)),r2(cleanNum(q[1],0,-700,700)),r2(cleanNum(q[2],0,-700,700)),r2(cleanNum(q[3],0,-30,300)),Math.round(cleanNum(q[4],0,-360,360)),r2(cleanNum(q[5],1,.03,12))];if(COLOR.test(q[6]))v.push(q[6].toLowerCase());o.push(v);}
 return {cam,g:{p:slim(WORLD_PROPS,p),paint:A.some(v=>v!=='.')?packPaint(A):'',high:H.some(v=>v)?packRuns(H):'',o,ms}};}
/** Friendly problems, shown in the editor and enforced before publishing. */
export function checkSandbox(g){
 const out=[],add=(level,text,o={})=>out.push({level,text,...o}),worlds=new Set(g.scenes.map(s=>s.id)),set=Object.fromEntries(SETTINGS3.map(q=>[q.id,full(q.props,g.settings[q.id])]));let canWin=false;
 for(const s of g.scenes){const at={scene:s.id},nm='"'+s.name+'"',P=full(WORLD_PROPS,s.p),by=new Map(s.objects.map(o=>[o.id,o])),Z=o=>full(KINDS.zone.props,o.p),zones=s.objects.filter(o=>o.t==='zone'),checks=zones.filter(o=>Z(o).k==='check').length,roads=/[rt]/.test(s.paint),mids=new Set(s.missions.map(m=>m.id));
  if(!s.objects.some(o=>o.t==='start'))add('error',nm+' has no player start. Add one from Places.',at);
  if(P.cars&&!roads)add('warn',nm+' has traffic but no roads to drive on. Paint some road.',at);
  for(const m0 of s.missions){const m=full(MISSION,m0),q={...at,mission:m0.id},t='Mission "'+m.name+'" in '+nm;const need=(k,what)=>{if(!by.has(m[k]))add('error',t+' needs '+what+'.',q);};
   if(m.k==='go'||m.k==='deliver')need('to','a place to go');if(m.k==='boss')need('thing','a boss to be chosen');if(m.k==='talk')need('thing','someone to talk to');if(['drive','deliver'].includes(m.k)&&m.thing&&!by.has(m.thing))add('error',t+' uses something that was deleted.',q);if((m.k==='race'||m.k==='time')&&checks<2)add('error',t+' needs at least two checkpoints. Add them from Places.',q);if(m.k==='collect'){const n=s.objects.filter(o=>o.t==='item'&&(!m.item||o.m===m.item)).length;if(n<m.n&&!s.objects.some(o=>o.t==='item'&&o.p?.back))add('error',t+' asks for '+m.n+' but there '+(n===1?'is only 1':'are only '+n)+' in the world.',q);}if(m.k==='beat'&&!zones.some(o=>Z(o).k==='spawn')&&!P.peds){const n=s.objects.filter(o=>o.t==='char'&&(!m.m||o.m===m.m)).length;if(n<m.n)add('error',t+' asks for '+m.n+' but there '+(n===1?'is only 1':'are only '+n)+' to beat.',q);}if((m.k==='escape'||m.k==='wanted')&&!set.police.on)add('error',t+' needs the police switched on in Rules.',q);if(m.k==='smash'&&!set.world.break)add('error',t+' needs things to be breakable. Turn that on in Rules.',q);if(m.k==='smash'&&m.what==='percent'&&m.n>100)add('error',t+' asks for more than 100 percent.',q);}
  for(const e0 of s.events){const e=full(EVENT,e0),q={...at,event:e0.id},t='Event "'+e.name+'" in '+nm;if(!e.on)continue;if(!e.do.length)add('warn',t+' does nothing yet. Add an action.',q);if(['enter','leave'].includes(e.when)&&!by.has(e.at))add('error',t+' needs a place to be chosen.',q);if(e.mission&&!mids.has(e.mission))add('error',t+' uses a mission that was deleted.',q);for(const a of e.do){if(a.k==='world'&&!worlds.has(a.world))add('error',t+' needs a world to go to.',q);if(['show','hide','break'].includes(a.k)&&!by.has(a.thing))add('error',t+' needs something to be chosen.',q);if(a.k==='win')canWin=true;}}
  for(const o of zones){const z=Z(o);if(z.k==='win')canWin=true;if(z.k==='portal'&&!z.world&&!by.has(z.to))add('warn','A portal in '+nm+' does not lead anywhere yet.',{...at,obj:o.id});}
  if(s.missions.length&&P.end==='win')canWin=true;if(s.objects.length>900)add('warn',nm+' has '+s.objects.length+' things in it. Phones may slow down above 900.',at);
  const ch=s.objects.filter(o=>o.t==='char').length;if(ch>80)add('warn',nm+' has '+ch+' characters. Try fewer than 80.',at);}
 if(!canWin)add('tip','There is no way to win yet, which is fine for a free-play game. Add a mission if you want an ending.');
 return out;
}
