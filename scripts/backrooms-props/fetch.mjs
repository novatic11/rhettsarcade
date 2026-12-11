// Downloads the Poly Haven props used by Backrooms: For Science 2.0 (all CC0) and packs each one's
// glTF, .bin and 1k textures into a single .glb in public/branches/backrooms-for-science-2/props/.
// Run with: node scripts/backrooms-props/fetch.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import sharp from 'sharp';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const out=path.join(root,'public/branches/backrooms-for-science-2/props');

// Props by level theme: l0 = the yellow office rooms, l1 = the supply warehouse, fun = the party level, l2 = the boiler pipes.
export const PROPS={
 l0:['WetFloorSign_01','metal_office_desk','SchoolChair_01','cardboard_box_01','plastic_monobloc_chair_01','korean_fire_extinguisher_01'],
 l1:['wooden_crate_01','plastic_crate_02','Barrel_01','metal_jerrycan'],
 fun:['boombox','bar_chair_round_01','plastic_monobloc_chair_01','cardboard_box_01'],
 l2:['barrel_03','propane_tank','metal_toolbox','Barrel_01'],
 // Security Office 7's desk and what sits on it (not a level theme: the office build places these itself)
 office:['metal_office_desk','television_02','plastic_thermos','clipboard','desk_lamp_arm_01','vintage_stapler','stationery_supplies']
};

const get=async url=>{const r=await fetch(url);if(!r.ok)throw new Error(url+' '+r.status);return r;};
const pad4=n=>(n+3)&~3;

async function pack(id){
 const files=await (await get('https://api.polyhaven.com/files/'+id)).json();
 const g=files.gltf['1k'].gltf,base=g.url.slice(0,g.url.lastIndexOf('/')+1);
 const J=await (await get(g.url)).json();
 const blobs={};for(const [rel,f] of Object.entries(g.include))blobs[rel]=Buffer.from(await (await get(f.url||base+rel)).arrayBuffer());
 // one binary chunk: the original buffer(s) first, then every image
 const parts=[];let size=0;const add=buf=>{const off=size;parts.push(buf);const p=pad4(buf.length)-buf.length;if(p)parts.push(Buffer.alloc(p));size+=pad4(buf.length);return off;};
 const bufOff=J.buffers.map(b=>add(blobs[b.uri]));
 for(const bv of J.bufferViews){bv.byteOffset=(bv.byteOffset||0)+bufOff[bv.buffer];bv.buffer=0;}
 // textures are shrunk to 512 px: the props are seen in dim light at a few metres, and 1k sets made the pack ~40 MB
 for(const im of J.images||[]){const data=await sharp(blobs[im.uri]).resize(512,512,{fit:'inside'}).jpeg({quality:80,mozjpeg:true}).toBuffer();const off=add(data);J.bufferViews.push({buffer:0,byteOffset:off,byteLength:data.length});im.bufferView=J.bufferViews.length-1;im.mimeType='image/jpeg';delete im.uri;}
 J.buffers=[{byteLength:size}];
 J.asset={...J.asset,copyright:'Poly Haven ('+id+'), CC0'};
 const json=Buffer.from(JSON.stringify(J));const jp=Buffer.alloc(pad4(json.length)-json.length,0x20);const bin=Buffer.concat(parts);
 const header=Buffer.alloc(12);header.writeUInt32LE(0x46546c67,0);header.writeUInt32LE(2,4);header.writeUInt32LE(12+8+json.length+jp.length+8+bin.length,8);
 const ch=(len,type)=>{const b=Buffer.alloc(8);b.writeUInt32LE(len,0);b.writeUInt32LE(type,4);return b;};
 const glb=Buffer.concat([header,ch(json.length+jp.length,0x4e4f534a),json,jp,ch(bin.length,0x004e4942),bin]);
 fs.writeFileSync(path.join(out,id+'.glb'),glb);
 return {size:glb.length,box:bounds(J),mats:Object.fromEntries((J.materials||[]).map((m,i)=>[m.name||String(i),bounds(J,i)]))};
}

// world-space bounding box (metres, glTF y-up) through every node's transform
function bounds(J,onlyMat){
 const mul=(a,b)=>{const o=new Array(16).fill(0);for(let r=0;r<4;r++)for(let c=0;c<4;c++)for(let k=0;k<4;k++)o[c*4+r]+=a[k*4+r]*b[c*4+k];return o;};
 const trs=n=>{if(n.matrix)return n.matrix;const [x,y,z,w]=n.rotation||[0,0,0,1],[sx,sy,sz]=n.scale||[1,1,1],[tx,ty,tz]=n.translation||[0,0,0];
  return [(1-2*(y*y+z*z))*sx,(2*(x*y+z*w))*sx,(2*(x*z-y*w))*sx,0,(2*(x*y-z*w))*sy,(1-2*(x*x+z*z))*sy,(2*(y*z+x*w))*sy,0,(2*(x*z+y*w))*sz,(2*(y*z-x*w))*sz,(1-2*(x*x+y*y))*sz,0,tx,ty,tz,1];};
 const lo=[1e9,1e9,1e9],hi=[-1e9,-1e9,-1e9];
 const walk=(i,m)=>{const n=J.nodes[i],w=mul(m,trs(n));
  if(n.mesh!=null)for(const p of J.meshes[n.mesh].primitives){if(onlyMat!=null&&p.material!==onlyMat)continue;const a=J.accessors[p.attributes.POSITION];
   for(let c=0;c<8;c++){const v=[0,1,2].map(k=>(c>>k)&1?a.max[k]:a.min[k]);const t=[0,1,2].map(r=>w[r]*v[0]+w[4+r]*v[1]+w[8+r]*v[2]+w[12+r]);t.forEach((x,k)=>{lo[k]=Math.min(lo[k],x);hi[k]=Math.max(hi[k],x);});}}
  (n.children||[]).forEach(ch=>walk(ch,w));};
 const I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1];(J.scenes[J.scene||0].nodes).forEach(i=>walk(i,I));
 return [...lo,...hi].map(v=>Math.round(v*1000)/1000);
}

fs.mkdirSync(out,{recursive:true});
const ids=[...new Set(Object.values(PROPS).flat())],sizes={},boxes={},mats={};
for(const id of ids){const r=await pack(id);sizes[id]=r.size;boxes[id]=r.box;if(PROPS.office.includes(id))mats[id]=r.mats;console.log(id,Math.round(r.size/1024)+' KB',r.box.join(' '));}
fs.writeFileSync(path.join(out,'manifest.json'),JSON.stringify({source:'Poly Haven (polyhaven.com), CC0',themes:PROPS,kb:Object.fromEntries(Object.entries(sizes).map(([k,v])=>[k,Math.round(v/1024)]))},null,1)+'\n');
// the game reads the prop list and each model's box from this block, so it can lay out rooms and collision before the models load
const game=path.join(out,'../index.html'),html=fs.readFileSync(game,'utf8'),a=html.indexOf('/* BR-PROPS */'),b=html.indexOf('/* BR-PROPS-END */');
if(a<0||b<a)throw new Error('BR-PROPS markers missing in the 2.0 game');
fs.writeFileSync(game,html.slice(0,a)+'/* BR-PROPS */ const PH_PROPS = '+JSON.stringify({themes:PROPS,box:boxes,mats})+'; '+html.slice(b));
console.log('total',Math.round(Object.values(sizes).reduce((a,b)=>a+b,0)/1024)+' KB');
