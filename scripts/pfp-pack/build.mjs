// Builds the profile picture pack, written to public/pfps/<id>.svg plus the Shop entries in
// public/rewards-model.js (between the PFP-PACK markers) and the retired-picture map (PFP-RENAMED).
// Every picture is its own subject: no subject is sold twice in different styles.
//  - The hand-drawn subjects in subjects.mjs / subjects-more.mjs, each drawn once in one of the styles.
//    Subjects that repeat a hand-made picture in rewards-model.js (a second cat, fox, owl...) are left out.
//  - Generated originals (gen-creatures.mjs, gen-robots.mjs, gen-objects.mjs): invented critters, robots,
//    planets, starships, house crests, masks, potions and gems, each with its own name.
// Pictures the pack used to sell as extra style copies (legacy.mjs) map to the picture their owners keep.
// Run with: node scripts/pfp-pack/build.mjs
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {SUBJECTS} from './subjects.mjs';
import {MORE_SUBJECTS} from './subjects-more.mjs';
import {STYLES} from './styles.mjs';
import {LEGACY} from './legacy.mjs';
import {creatures,CREATURE_KINDS} from './gen-creatures.mjs';
import {robots} from './gen-robots.mjs';
import {planets,ships,crests,masks,potions,gems} from './gen-objects.mjs';
import {rng} from './gen-util.mjs';

const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../..');
const TOTAL=1500;
// Subjects already sold as a hand-made picture, and the hand-made picture their old copies map to.
const DROPPED={kitty:'sticker-cat',fox:'paper-fox',owlet:'stained-owl',bear:'star-bear',frog:'clay-frog',turtle:'mosaic-turtle',mushroom:'stitch-shroom',knight:'pixel-knight',robot:'blueprint-bot',rocket:'chalk-rocket',wolf:'lowpoly-wolf',tiger:'neon-tiger',jellyfish:'watercolor-jelly',trex:'sketch-dino',astronaut:'astronaut',diamond:'crystal-gem',moon:'tarot-moon',wave:'woodblock-wave',palm:'vapor-palm',mountain:'poster-peaks',duckling:'captain-duck'};
// How many of each generated family. Critters are split evenly across their kinds.
const FAMILIES={critter:700,robot:160,planet:90,ship:70,crest:90,mask:70,potion:80,gem:67};
// Which styles suit each family (weights).
const ALL_STYLES=Object.fromEntries(STYLES.map(s=>[s.id,1]));
const STYLE_FIT={
 critter:{...ALL_STYLES,sticker:3,flat:4,popart:2,glass:2,chalky:2,watercolor:2,starlight:2,paper:2,neon:1,blueprint:.6,sunset:.6,golden:.6},
 robot:ALL_STYLES,
 planet:{...ALL_STYLES,starlight:3,neon:2,flat:2,golden:.5,sunset:.6},
 ship:ALL_STYLES,
 crest:{...ALL_STYLES,glass:2,golden:2,flat:2,paper:2,sunset:.5},
 mask:ALL_STYLES,potion:ALL_STYLES,gem:{...ALL_STYLES,glass:2,starlight:2,golden:.6},
};
const BONUS={critter:20,robot:20,planet:20,ship:20,crest:30,mask:10,potion:0,gem:40};

const STYLE=Object.fromEntries(STYLES.map(s=>[s.id,s]));
const out=path.join(root,'public/pfps');
const file=path.join(root,'public/rewards-model.js');
const model=fs.readFileSync(file,'utf8');
const between=(src,a,b)=>{const i=src.indexOf(a),j=src.indexOf(b);if(i<0||j<i)throw new Error('markers missing: '+a);return [i+a.length,j];};
const [ps,pe]=between(model,'/* PFP-PACK */','/* PFP-PACK-END */');
const handMade=model.slice(0,ps)+model.slice(pe);
const handIds=new Set([...handMade.matchAll(/kind:'pfp',pfp:'([^']+)'/g)].map(m=>m[1]));
const handNames=[...handMade.matchAll(/kind:'pfp',pfp:'[^']+',name:"([^"]+)"/g)].map(m=>m[1]);
for(const id of Object.values(DROPPED))if(!handIds.has(id))throw new Error('missing hand-made picture '+id);

const entries=[],ids=new Set(),names=new Set(handNames.map(n=>n.toLowerCase()));
const esc=s=>s.replace(/\\/g,'\\\\').replace(/"/g,'\\"');
function add(subject,style,id,name,price,i){
 if(ids.has(id)||handIds.has(id))throw new Error('duplicate id '+id);ids.add(id);
 const st=STYLE[style],{defs,body}=st.render(subject,i),note=subject.note||st.note(subject);
 const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" role="img" aria-label="${name}: ${note.replace(/[<>&"]/g,'')}"><defs>${defs}</defs>${body}</svg>\n`;
 fs.writeFileSync(path.join(out,id+'.svg'),svg);
 entries.push(` {id:'pfp:${id}',kind:'pfp',pfp:'${id}',name:"${esc(name)}",price:${price},note:"${esc(note)}",style:'${st.style}'},`);
}

// ---------- the hand-drawn subjects, one drawing each ----------
const SUBJ=[...SUBJECTS,...MORE_SUBJECTS];
if(new Set(SUBJ.map(s=>s.id)).size!==SUBJ.length)throw new Error('duplicate subject id');
const legacyBySubject=new Map();
for(const id of LEGACY){const sid=id.slice(id.indexOf('-')+1);if(!legacyBySubject.has(sid))legacyBySubject.set(sid,[]);legacyBySubject.get(sid).push(id);}
const renamed={};
SUBJ.forEach((s,si)=>{
 const old=legacyBySubject.get(s.id)||[];
 if(DROPPED[s.id]){for(const id of old)renamed[id]=DROPPED[s.id];return;}
 if(!old.length)throw new Error('no legacy picture for '+s.id);
 // Keep the first drawing the pack sold, so its owners keep it unchanged.
 const keep=old[0],style=keep.slice(0,keep.indexOf('-')),st=STYLE[style],ti=STYLES.indexOf(st);
 const name=`${st.label} ${s.name}`;names.add(name.toLowerCase());
 add(s,style,keep,name,st.price+(s.group==='creature'?20:s.group==='animal'?10:0)+(si%3)*10,si*3+ti);
 for(const id of old.slice(1))renamed[id]=keep;
});
const kept=entries.length;

// ---------- generated originals ----------
const gen=TOTAL-handIds.size-kept,planned=Object.values(FAMILIES).reduce((a,b)=>a+b,0);
if(gen!==planned)throw new Error(`families make ${planned} pictures but ${gen} are needed for ${TOTAL}`);
const per=Math.floor(FAMILIES.critter/CREATURE_KINDS.length),counts=Object.fromEntries(CREATURE_KINDS.map((k,i)=>[k,per+(i<FAMILIES.critter-per*CREATURE_KINDS.length?1:0)]));
const made={critter:creatures(counts,names),robot:robots(FAMILIES.robot,names),planet:planets(FAMILIES.planet,names),ship:ships(FAMILIES.ship,names),crest:crests(FAMILIES.crest,names),mask:masks(FAMILIES.mask,names),potion:potions(FAMILIES.potion,names),gem:gems(FAMILIES.gem,names)};
const legacy=new Set(LEGACY);
// Interleave families so the Shop's file order isn't one long run of critters.
const order=[];for(const [fam,list] of Object.entries(made))list.forEach((s,k)=>order.push({fam,s,k,at:(k+.5)/list.length}));
order.sort((x,y)=>x.at-y.at||x.fam.localeCompare(y.fam));
for(const [n,{fam,s,k}] of order.entries()){
 const R=rng('style:'+fam+':'+s.id),style=R.weighted(STYLE_FIT[fam]),id=s.id;
 if(legacy.has(id))throw new Error('generated id clashes with a retired one: '+id);
 add(s,style,id,s.name,STYLE[style].price+BONUS[fam]+R.int(3)*10,n+k);
}

// ---------- write ----------
const keepFiles=new Set([...ids,...handIds]);
for(const f of fs.readdirSync(out))if(f.endsWith('.svg')&&!keepFiles.has(f.slice(0,-4)))fs.unlinkSync(path.join(out,f));
const eol=model.includes('\r\n')?'\r\n':'\n';
let next=model.slice(0,ps)+eol+entries.join(eol)+eol+model.slice(pe);
const [rs,re]=between(next,'/* PFP-RENAMED */','/* PFP-RENAMED-END */');
const pairs=Object.entries(renamed).map(([a,b])=>`'${a}':'${b}'`),lines=[];
for(let i=0;i<pairs.length;i+=6)lines.push(' '+pairs.slice(i,i+6).join(',')+',');
next=next.slice(0,rs)+eol+lines.join(eol)+eol+next.slice(re);
fs.writeFileSync(file,next);
console.log(`built ${entries.length} pack pictures (${kept} hand-drawn subjects, ${entries.length-kept} generated); ${handIds.size} hand-made; ${Object.keys(renamed).length} retired copies mapped`);
