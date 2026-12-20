// Swaps a whole game to another theme or art style while keeping its layout.
import {TYPES,DEFAULT_SHOT,inStyle,STYLE_PREFIX,STORY_STYLES} from '../engine/kit.js';
import {THEME_ART,artFor,lookFor} from '../engine/themes.js';
import {usedAssets} from '../engine/validate.js';

const words=s=>new Set(s.toLowerCase().replace(/^(px|ct|nx|pc|cr|ik|ui|bg)-/,'').split(/[^a-z]+/).filter(w=>w.length>2));
export function restyle(source,style,theme,assets){
 const def=structuredClone(source),old=artFor(def.theme,def.style),now=artFor(theme,style),map=new Map(),put=(a,b)=>{if(a&&b&&!map.has(a))map.set(a,b);};
 for(const k of ['bg','bg2','g','g2','hero','boss'])put(old[k],now[k]);old.foes.forEach((a,i)=>put(a,now.foes[i]));old.decor.forEach((a,i)=>put(a,now.decor[i]));
 const L0=lookFor(def.theme,def.style),L1=lookFor(theme,style);put(L0.panel,L1.panel);put(L0.button,L1.button);
 if(style!==def.style){for(const T of Object.values(TYPES))if(T.d)put(inStyle(def.style,T.d),inStyle(style,T.d));put(DEFAULT_SHOT[def.style],DEFAULT_SHOT[style]);
  const list=assets.m.assets.filter(a=>a.s===style),taken=new Map(),was=STYLE_PREFIX[def.style],now2=STYLE_PREFIX[style],pair=STORY_STYLES.includes(def.style)&&STORY_STYLES.includes(style);
  // Premade towers, their shots and enemies exist in every style under the same name.
  for(const id of usedAssets(def)){const base=id.replace(/^ui-/,''),next=id.replace(was,now2);if(base.startsWith(was)&&(pair||/^(tw|f|e|s)-/.test(base.slice(was.length)))&&assets.get(next))map.set(id,next);}
  for(const id of usedAssets(def)){const a=assets.get(id);if(!a||map.has(id)||!a.s||a.s===style||id.startsWith('ic-'))continue;const w=words(a.n+' '+id);let best=null,top=-1;for(const b of list){if(b.c!==a.c&&!(a.k===b.k&&a.k))continue;if((a.k||'')!==(b.k||'')&&['bg','terrain','floor','nine'].includes(a.k||b.k))continue;let s=b.c===a.c?3:0;for(const q of words(b.n+' '+b.id))if(w.has(q))s+=5;if(b.t?.includes(theme))s+=2;if(a.t?.some(t=>b.t?.includes(t)))s+=1;s-=(taken.get(b.id)||0)*1.5;s-=Math.abs(Math.log((a.w/a.h)/(b.w/b.h)));if(s>top){top=s;best=b;}}if(best){map.set(id,best.id);taken.set(best.id,(taken.get(best.id)||0)+1);}}}
 const swap=v=>{for(const k in v){const x=v[k];if(typeof x==='string'){if(map.has(x))v[k]=map.get(x);}else if(x&&typeof x==='object')swap(x);}};
 for(const s of def.scenes)for(const o of s.objects)if(map.has(o.a)){const a=assets.get(o.a),b=assets.get(map.get(o.a));if(b&&a&&!TYPES[o.t].area&&a.k!=='row'&&b.k!=='row'){const kw=o.w/a.w,kh=o.h/a.h,big=Math.max(o.w,o.h)/Math.max(b.w,b.h),feet=o.y+o.h/2;if(Math.abs(kw-kh)<.02){o.w=Math.round(b.w*big*10)/10;o.h=Math.round(b.h*big*10)/10;if(!['tower','tycoon','puzzle','bullet'].includes(def.template))o.y=Math.round((feet-o.h/2)*10)/10;}}delete o.an;}
 swap(def);def.anims=def.anims.filter(a=>!map.has(a.a)&&assets.get(a.a)&&(!assets.get(a.a).s||assets.get(a.a).s===style));
 const recolour=v=>{for(const k in v){const x=v[k];if(x===L0.accent)v[k]=L1.accent;else if(k==='font'&&x===L0.font)v[k]=L1.font;else if(x&&typeof x==='object')recolour(x);}};recolour(def.hud);recolour(def.screens);
 const M0=THEME_ART[def.theme]||THEME_ART.arcade,M1=THEME_ART[theme]||THEME_ART.arcade;if(def.audio.music===M0.music)def.audio.music=M1.music;
 def.style=style;def.theme=theme;return {def,used:usedAssets(def),map};
}
