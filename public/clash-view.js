// Card Clash: how cards look in a battle. Shared by the battle screen and the deck builder.
import {CARD,PACK,VARIANTS,VARIANT_KEYS} from './cards-model.js';
import {artSVG} from './cards-art.js';
import {BATTLE,TYPES,KINDS,attackText,abilityText,supportText} from './clash-model.js';

export const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
export const btn=(text,cls,action)=>{const b=el('button',cls,text);b.type='button';if(action)b.onclick=action;return b;};
const GLYPH={
 F:'<path d="M12 3c1 4 5 5.5 5 10.5A5 5 0 0 1 12 19a5 5 0 0 1-5-5.3c0-2 1-3.2 2-4.2.3 1.3.9 2 1.7 2.3C10.3 8.5 10.8 5.5 12 3z"/>',
 W:'<path d="M12 3.5c3 4 5.2 6.7 5.2 9.8a5.2 5.2 0 0 1-10.4 0c0-3.1 2.2-5.8 5.2-9.8z"/>',
 G:'<path d="M5 18C4 9 10 5 19 5c0 9-4 14-11 13.5L13 11l-7.5 7.8z"/>',
 L:'<path d="M13.5 3 6 13.5h4.7L9.5 21 18 10h-5z"/>',
 P:'<path d="M12 6c4.5 0 7.5 3.7 8.5 6-1 2.3-4 6-8.5 6s-7.5-3.7-8.5-6C4.5 9.7 7.5 6 12 6zm0 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7z"/><circle cx="12" cy="12" r="1.7"/>',
 S:'<path d="m12 3 2.3 4.7 5-1.5-1.5 5L22 13.5l-4.7 1.8.6 5-4.6-2.2L9.7 22l-1.6-4.8-5 .3 2.2-4.5L2 9.3l5-.7.3-5z"/>',
 D:'<path d="M16.5 4.2A8.3 8.3 0 1 0 20 15.5 7 7 0 0 1 16.5 4.2z"/>',
 M:'<path fill-rule="evenodd" d="m12 3 7.8 4.5v9L12 21l-7.8-4.5v-9zm0 5.3a3.7 3.7 0 1 0 0 7.4 3.7 3.7 0 0 0 0-7.4z"/>',
 N:'<path d="m12 4 2.3 5.2 5.7.6-4.2 3.8 1.2 5.6-5-2.9-5 2.9 1.2-5.6L4 9.8l5.7-.6z"/>'
};
/** A round Energy symbol. */
export function energy(t,cls=''){const s=el('span','cl-e '+cls);s.dataset.t=t;s.style.setProperty('--ec',TYPES[t].color);s.style.setProperty('--ei',TYPES[t].ink);s.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+GLYPH[t]+'</svg>';s.title=t==='N'?'Any Energy':TYPES[t].name+' Energy';return s;}
export const stageName=c=>c.kind!=='fighter'?KINDS[c.kind]:c.stage?'Stage '+c.stage:'Basic';
export const pointsName=c=>c.points===3?'Apex Prime':c.points===2?'Apex':'';
/** Variant classes for a card you own a special copy of. */
const flair=flags=>VARIANT_KEYS.filter(k=>flags&VARIANTS[k].bit).map(k=>' cv-'+k).join('');
export function artBox(id,cls='cl-art',tall=false){const a=el('span',cls);a.innerHTML=artSVG(CARD[id],{tall});return a;}
/** A whole battle card. It scales with its width. */
export function battleCard(id,{flags=0,tag='div',onClick,count=0}={}){
 const c=BATTLE[id],card=CARD[id],box=el(onClick?'button':tag,'cl-card k-'+c.kind+(c.points>1?' cl-apex':'')+flair(flags)),t=TYPES[c.type||'N'];
 if(onClick){box.type='button';box.onclick=onClick;}
 box.dataset.id=id;box.style.setProperty('--tc',c.kind==='fighter'?t.color:PACK[card.pack].color);
 const face=el('span','cl-face'),top=el('span','cl-top'),name=el('span','cl-name',c.name);top.append(el('span','cl-stage',stageName(c)),name);
 if(c.kind==='fighter'){const hp=el('span','cl-hp');hp.append(el('small','','HP'),document.createTextNode(c.hp));top.append(hp,energy(c.type));}
 const body=el('span','cl-body');
 if(c.from)body.append(el('span','cl-from','Evolves from '+BATTLE[c.from].name));
 if(c.kind==='fighter'){
  if(c.ability){const a=el('span','cl-ability');a.append(el('b','',c.ability.name),el('span','cl-text',abilityText(c)));body.append(a);}
  for(const a of c.attacks){const row=el('span','cl-attack'),cost=el('span','cl-cost');cost.append(...a.cost.map(e=>energy(e)));const line=el('span','cl-attack-line');line.append(cost,el('b','',a.name),el('strong','',a.dmg+(a.fx.some(e=>e.k==='coins')?'×':a.fx.some(e=>['flip','bully','rage','grow','pack'].includes(e.k))?'+':'')));row.append(line);const text=attackText(a);if(text)row.append(el('span','cl-text',text));body.append(row);}
 }else body.append(el('span','cl-text cl-support',supportText(c)));
 const foot=el('span','cl-foot');
 if(c.kind==='fighter'){const weak=el('span');weak.append('Weak ',energy(c.weak),' +20');const back=el('span');back.append('Retreat ',...(c.retreat?Array.from({length:c.retreat},()=>energy('N')):['0']));foot.append(weak,back);}
 else foot.append(el('span','',{item:'Play as many as you like',supporter:'One each turn',tool:'One on each Fighter',place:'One each turn, stays in play'}[c.kind]));
 face.append(top,artBox(id,'cl-art',!!(flags&VARIANTS.full.bit)),body,foot);
 if(c.points>1)face.append(el('span','cl-points',pointsName(c)+' · worth '+c.points));
 face.append(el('i','cl-foil'));box.append(face);if(count>1)box.append(el('span','cl-count','×'+count));
 box.setAttribute('aria-label',cardLabel(id));return box;
}
export function cardLabel(id){const c=BATTLE[id];return c.name+', '+(c.kind==='fighter'?stageName(c)+' '+TYPES[c.type].name+' Fighter, '+c.hp+' HP':stageName(c)+'. '+supportText(c));}
export function dialog(cls,label){const d=el('dialog','cl-dialog '+cls);d.setAttribute('aria-label',label);d.addEventListener('close',()=>d.remove());d.addEventListener('click',e=>{if(e.target===d)d.close();});return d;}
