// The Sandbox model library: one list of everything that can be put in a world.
// A model is drawn the first time it is needed. Nothing here is loaded from a file.
import {Shape} from './mesh.js';
export const MODELS=new Map();
/** cat groups the library. k says what it is: prop, build, car, char, item or weapon. */
export function model(id,name,cat,o,build){if(MODELS.has(id))throw Error('Two models are called '+id);const m={id,name,cat,k:'prop',hp:60,solid:true,...o,build};MODELS.set(id,m);return m;}
export const modelOf=id=>MODELS.get(id);
const draw=fn=>{const s=new Shape();fn(s);return s;};
/** The single shape of a prop, building, item or weapon. */
export function shapeOf(id){const m=MODELS.get(id);if(!m)return null;return m.shape||(m.shape=m.k==='build'?m.whole():m.k==='car'||m.k==='char'?draw(s=>{for(const p of rigOf(id).flat)s.at(p.x,p.y,p.z,null,()=>copy(s,p.shape));}):draw(m.build));}
/** Adds another finished shape into this one. */
export function copy(s,q){const was=[s.col,s.mat];for(let t=0;t<q.k.length/4;t++){s.col=[q.k[t*4],q.k[t*4+1],q.k[t*4+2]];s.mat=q.k[t*4+3];const p=i=>{const o=t*18+i*6;return [q.v[o],q.v[o+1],q.v[o+2]];};s.part(()=>s.tri(p(0),p(1),p(2)));}s.parts=[];[s.col,s.mat]=was;}
/** Moving parts of a vehicle or a character: [{role,x,y,z,parent,shape}]. flat holds resting positions from the ground. */
export function rigOf(id){const m=MODELS.get(id);if(m.rig)return m.rig;const list=m.build().map(p=>({parent:'',x:0,y:0,z:0,...p,shape:draw(p.draw)})),by=new Map(list.map(p=>[p.role,p]));const rest=p=>{const q=p.parent?rest(by.get(p.parent)):{x:0,y:0,z:0};return {x:q.x+p.x,y:q.y+p.y,z:q.z+p.z};};
 m.rig={parts:list,by,flat:list.map(p=>({...rest(p),shape:p.shape}))};return m.rig;}
/** Solid boxes [x,y,z,half width,half height,half depth] used for bumping into things. */
export function boxesOf(id){const m=MODELS.get(id);if(m.boxes)return m.boxes;if(!m.solid)return m.boxes=[];if(Array.isArray(m.col))return m.boxes=m.col;const s=shapeOf(id),q=m.snug??.94;return m.boxes=[[(s.min[0]+s.max[0])/2,(Math.max(0,s.min[1])+s.max[1])/2,(s.min[2]+s.max[2])/2,(s.max[0]-s.min[0])/2*q,(s.max[1]-Math.max(0,s.min[1]))/2,(s.max[2]-s.min[2])/2*q]];}
export const CATS=[['city','Buildings'],['street','Street'],['nature','Nature'],['car','Vehicles'],['people','People'],['animal','Animals'],['monster','Monsters'],['play','Play blocks'],['place','Places'],['war','Military'],['space','Space'],['item','Items']];
export const inCat=c=>[...MODELS.values()].filter(m=>m.cat===c);
export const PAINTS=['#e8483f','#f08a2c','#f6c945','#5dbb63','#2f9e8f','#3f8fd9','#3c57b8','#7d57c2','#d95f9d','#f4f1e8','#9aa3ad','#3a3f4b','#8a5a3c','#c9b28a'];
