// Small building blocks for Arcade Studio screens. Text is always added as text, never as HTML.
import {drawObject} from './engine/draw.js';
const SVG='http://www.w3.org/2000/svg';
const I={
 back:'M15 5l-7 7 7 7',next:'M9 5l7 7-7 7',down:'M5 9l7 7 7-7',up:'M5 15l7-7 7 7',close:'M6 6l12 12M18 6L6 18',plus:'M12 5v14M5 12h14',minus:'M5 12h14',check:'M4 13l5 5L20 7',
 play:'M7 4.5v15l12.5-7.5z',stop:'M6 6h12v12H6z',pause:'M8 5v14M16 5v14',undo:'M4 9h10a6 6 0 010 12H9M4 9l5-5M4 9l5 5',redo:'M20 9H10a6 6 0 000 12h5M20 9l-5-5M20 9l-5 5',
 copy:'M8 8h12v12H8zM4 16V4h12',trash:'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5',lock:'M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3',eye:'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9.2a2.8 2.8 0 110 5.6 2.8 2.8 0 010-5.6z',hide:'M4 4l16 16M9.5 5.9A9 9 0 0112 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 01-3 3.7M6 8a16 16 0 00-3.5 4S6 18.5 12 18.5a9 9 0 003.4-.7',
 flip:'M12 3v18M8 7l-5 10h5zM16 7l5 10h-5z',front:'M4 4h10v10H4zM10 10h10v10H10z',back2:'M10 10h10v10H10zM4 14V4h10',world:'M3 18l6-9 4 5 3-4 5 8zM17 7.5a2 2 0 110-4 2 2 0 010 4z',objects:'M4 4h7v7H4zM16.5 3.8l4 7h-8zM4 14h7v7H4zM16.5 13.8a3.6 3.6 0 110 7.2 3.6 3.6 0 010-7.2z',
 game:'M7 8h10a5 5 0 014.8 6.4l-.6 2a2.6 2.6 0 01-4.6.8L15 15H9l-1.6 2.2a2.6 2.6 0 01-4.6-.8l-.6-2A5 5 0 017 8zM7.5 10v3M6 11.5h3M16 11h.01M18 13h.01',design:'M4 20l1-5L16 4l4 4L9 19zM13.5 6.5l4 4',settings:'M4 7h10M18 7h2M4 17h2M10 17h10M16 4.5v5M8 14.5v5',search:'M10.5 4a6.5 6.5 0 110 13 6.5 6.5 0 010-13zM15.5 15.5L21 21',star:'M12 3.5l2.6 5.5 6 .8-4.4 4.1 1.1 5.9L12 17l-5.3 2.8 1.1-5.9L3.4 9.8l6-.8z',heart:'M12 20S3.5 14.6 3.5 8.8A4.6 4.6 0 0112 6.5a4.6 4.6 0 018.5 2.3C20.5 14.6 12 20 12 20z',
 like:'M7 21V10l4.5-7a2.2 2.2 0 012.2 2.7L13 9h6a2 2 0 012 2.4l-1.5 7.6a2.5 2.5 0 01-2.5 2zM3 10h4v11H3z',dislike:'M17 3v11l-4.5 7a2.2 2.2 0 01-2.2-2.7L11 15H5a2 2 0 01-2-2.4L4.5 5A2.5 2.5 0 017 3zM21 14h-4V3h4z',chat:'M4 5h16v11H11l-5 4v-4H4z',share:'M12 15V3M7.5 7L12 3l4.5 4M5 12v8h14v-8',remix:'M4 8h9a5 5 0 015 5M15 4l-4 4 4 4M20 16h-9a5 5 0 01-5-5M9 20l4-4-4-4',flag:'M5 21V4h12l-2.5 4.5L17 13H5',full:'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
 sound:'M4 9.5v5h4l5 4v-13l-5 4zM16.5 9a4.5 4.5 0 010 6M19 6.5a8 8 0 010 11',mute:'M4 9.5v5h4l5 4v-13l-5 4zM17 9.5l5 5M22 9.5l-5 5',music:'M9 18V5l11-2v13M9 18a3 3 0 11-3-3 3 3 0 013 3zM20 16a3 3 0 11-3-3 3 3 0 013 3z',brush:'M19 3l2 2-9 10-3-3zM8 13a3.5 3.5 0 00-3.5 3.5c0 2-1.5 3-1.5 3s6 1 8-2.5',box:'M4 4h16v16H4z',erase:'M8 20h12M5 15l9-10 6 5-8.5 10H8z',cursor:'M5 3l13 8-6 1.5L9 19z',hand:'M8 12V5.5a1.5 1.5 0 013 0V11V4a1.5 1.5 0 013 0v7V5.5a1.5 1.5 0 013 0V14c0 4-2 7-6 7-3 0-4.5-1.5-6-4l-2-4c-.5-1 .8-2.200 2-1.200z',
 grid:'M4 4h16v16H4zM4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16',target:'M12 4a8 8 0 110 16 8 8 0 010-16zM12 9a3 3 0 110 6 3 3 0 010-6zM12 1v4M12 19v4M1 12h4M19 12h4',help:'M12 3a9 9 0 110 18 9 9 0 010-18zM9.5 9.5a2.5 2.5 0 113.5 2.300c-.7.300-1 .8-1 1.700M12 16.800h.01',warn:'M12 4l9 16H3zM12 10v4M12 17h.01',map:'M3 5h6v5H3zM15 5h6v5h-6zM9 14h6v5H9zM9 7.5h6M18 10v6.5h-3M6 10v6.5h3',phone:'M7 3h10v18H7zM11 18h2',screen:'M3 5h18v11H3zM9 20h6M12 16v4',rule:'M4 6h6v5H4zM14 13h6v5h-6zM10 8.5h4a3 3 0 013 3V13',dots:'M5 12h.01M12 12h.01M19 12h.01',drag:'M9 6h.01M9 12h.01M9 18h.01M15 6h.01M15 12h.01M15 18h.01',clock:'M12 4a8.5 8.5 0 110 17 8.5 8.5 0 010-17zM12 8v5l3 2',cart:'M3 4h3l2.5 11h9L20 7H7M9.5 19.5h.01M16.5 19.5h.01',bolt:'M13 2L5 14h6l-1 8 8-12h-6z',skull:'M12 3a8 8 0 00-5 14v3h10v-3a8 8 0 00-5-14zM9 12h.01M15 12h.01M12 15v1',book:'M4 5c3-1.5 6-1 8 1 2-2 5-2.5 8-1v14c-3-1.5-6-1-8 1-2-2-5-2.5-8-1zM12 6v14',coin:'M12 4a8 8 0 110 16 8 8 0 010-16zM12 8v8M9.5 10h4a1.5 1.5 0 010 4H9.5',trophy:'M7 4h10v6a5 5 0 01-10 0zM7 6H4c0 3 1 5 3.5 5M17 6h3c0 3-1 5-3.5 5M12 15v4M8.5 20h7',sword:'M19 4l-9 9M19 4h-4L8 11M19 4v4l-7 7M6 13l5 5M4 20l4-4',camera:'M4 8h4l2-3h4l2 3h4v11H4zM12 10a3.5 3.5 0 110 7 3.5 3.5 0 010-7z',rocket:'M12 3c4 2 6 6 5 11l-2 2H9l-2-2c-1-5 1-9 5-11zM9 16l-2 5 5-2 5 2-2-5M12 8.5a1.5 1.5 0 110 3 1.5 1.5 0 010-3z',wand:'M5 19L15 9M17 3v4M15 5h4M20 10v3M18.5 11.5h3M8 4v3M6.5 5.5h3',film:'M4 5h16v14H4zM8 5v14M16 5v14M4 10h4M4 14h4M16 10h4M16 14h4',keyboard:'M3 7h18v10H3zM7 10.5h.01M11 10.5h.01M15 10.5h.01M8 14h8'
};
export function icon(name,size=20){const s=document.createElementNS(SVG,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('width',size);s.setAttribute('height',size);s.setAttribute('class','ico'+(['play','star2'].includes(name)?' solid':''));s.setAttribute('aria-hidden','true');const p=document.createElementNS(SVG,'path');p.setAttribute('d',I[name]||I.star);s.append(p);return s;}
/** h('button.big', {onclick, title}, 'Text', child) */
export function h(tag,props,...kids){
 const [name,...cls]=tag.split('.'),e=document.createElement(name||'div');if(cls.length)e.className=cls.join(' ');
 if(props&&(typeof props!=='object'||props instanceof Node||Array.isArray(props))){kids.unshift(props);props=null;}
 for(const [k,v] of Object.entries(props||{})){if(v===undefined||v===null||v===false)continue;if(k.startsWith('on'))e.addEventListener(k.slice(2),v);else if(k==='class')e.className+=(e.className?' ':'')+v;else if(k==='style'&&typeof v==='object')for(const s in v)s.startsWith('--')?e.style.setProperty(s,v[s]):e.style[s]=v[s];else if(k==='data')Object.assign(e.dataset,v);else if(k in e&&!k.startsWith('aria')&&k!=='list')e[k]=v;else e.setAttribute(k,v===true?'':v);}
 if(name==='button'&&!props?.type)e.type='button';add(e,kids);return e;
}
export function add(e,kids){for(const k of kids.flat(4))if(k!==null&&k!==undefined&&k!==false)e.append(k instanceof Node?k:document.createTextNode(String(k)));return e;}
export const fill=(e,...kids)=>{e.replaceChildren();return add(e,kids);};
export const btn=(cls,ico,label,onclick,o={})=>h('button.'+cls,{onclick,title:o.title||(label?undefined:o.label),'aria-label':label?undefined:o.label||o.title,...o.attrs},ico&&icon(ico,o.size),label&&h('span',label));

// ---------- Art previews ----------
let store=null;const waiting=new Set();let raf=0;
export const setArt=s=>{store=s;s.onload=()=>{if(!raf)raf=requestAnimationFrame(()=>{raf=0;for(const c of [...waiting]){if(!c.isConnected&&c.seen){waiting.delete(c);continue;}if(c.isConnected)c.seen=true;if(c.paint())waiting.delete(c);}});};};
export const art=()=>store;
/** A little canvas showing one piece of art. Set `live` to play its animation while hovered. */
export function pic(id,w=56,hh=w,{c='',live=false,anim='idle',pad=.9,fl=false}={}){
 const d=Math.min(2,devicePixelRatio||1),e=h('canvas.pic',{width:w*d,height:hh*d,style:{width:w+'px',height:hh+'px'}}),ctx=e.getContext('2d');let t=0,over=0,last=0;
 e.paint=()=>{ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,hh);const a=store?.get(id);if(!a)return true;const img=store.image(a);if(!img)return false;
  if(a.k==='bg'){const s=Math.max(w/a.w,hh/a.h);ctx.imageSmoothingEnabled=!a.px;ctx.drawImage(img,(w-a.w*s)/2,(hh-a.h*s)/2,a.w*s,a.h*s);return true;}
  if(a.k==='nine'){store.nine(ctx,id,w*.06,hh*.12,w*.88,hh*.76,Math.min(1,hh/60));return true;}
  if(a.k==='terrain'||a.k==='floor'){const n=w>70?3:2,s=Math.min(w/n,hh/2);for(let y=0;y<2;y++)for(let x=0;x<n;x++)store.tile(ctx,a,a.k==='floor'?0:(y?1:0)|(x<n-1?2:0)|4|(x?8:0),(w-n*s)/2+x*s,(hh-2*s)/2+y*s,s+.4);return true;}
  const k=Math.min(w*pad/a.w,hh*pad/a.h,a.px?6:4),[q,i]=store.frame(a,anim,t);if(a.k==='row'||a.k==='liquid')drawObject(ctx,store,{a:id,x:w/2,y:hh/2,w:a.w*k,h:a.h*k,c},'idle',0);else store.put(ctx,id,q,i,w/2,hh/2,a.w*k,a.h*k,0,fl,c||(a.white?'#ffffff':''));return true;};
 if(!e.paint())waiting.add(e);
 if(live){const tick=now=>{if(!over||!e.isConnected)return;t+=Math.min(.1,(now-last)/1000);last=now;e.paint();requestAnimationFrame(tick);};const on=()=>{if(over)return;over=1;last=performance.now();requestAnimationFrame(tick);},off=()=>{over=0;t=0;e.paint();};e.start=on;e.stop=off;}
 return e;
}

// ---------- Messages and dialogs ----------
let toasts=null;
export function toast(text,kind='',ms=3600){if(!toasts||!toasts.isConnected){toasts=h('div.st-toasts',{role:'status'});document.body.append(toasts);}const t=h('div.st-toast',{class:kind},icon(kind==='bad'?'warn':kind==='good'?'check':'star',18),h('span',text));toasts.append(t);while(toasts.children.length>3)toasts.firstChild.remove();setTimeout(()=>{t.classList.add('out');setTimeout(()=>t.remove(),300);},ms);}
/** Opens a dialog. Resolves with whatever is passed to close(). */
export function dialog({title='',body,actions=[],wide='',cls='',dismiss=true,onclose}={}){
 const box=h('dialog.st-dialog',{class:[wide,cls].filter(Boolean).join(' ')});let result;const done=new Promise(ok=>box.addEventListener('close',()=>{onclose?.();box.remove();ok(result);}));
 const close=v=>{result=v;box.close();};const inner=typeof body==='function'?body(close):body;
 box.append(h('div.st-dialog-in',title&&h('header',h('h2',title),dismiss&&btn('st-x','close','',()=>close(),{label:'Close'})),h('div.st-dialog-body',inner),actions.length>0&&h('footer',actions.map(([label,value,kind,ico])=>h('button.st-btn',{class:kind||'',onclick:async e=>{if(typeof value==='function'){e.currentTarget.disabled=true;try{const r=await value(close);if(r!==undefined&&r!==false)close(r);}finally{if(box.isConnected)e.target.closest('button').disabled=false;}}else close(value);}},ico&&icon(ico),label)))));
 if(!dismiss)box.addEventListener('cancel',e=>e.preventDefault());else box.addEventListener('pointerdown',e=>{if(e.target===box)close();});
 box.addEventListener('keydown',e=>e.stopPropagation());document.body.append(box);box.showModal();const f=box.querySelector('[autofocus]');f?.focus();f?.select?.();return Object.assign(done,{close,box});
}
export const confirm=(title,text,yes='Yes',kind='bad',no='Cancel')=>dialog({title,body:h('p',text),actions:[[no,false,'soft'],[yes,true,kind]]}).then(Boolean);
export function ask(title,{value='',label='',yes='Save',max=40,note='',match}={}){
 return dialog({title,body:close=>{const i=h('input.st-input',{value,maxLength:max,autofocus:true,'aria-label':label||title});const f=h('form',{onsubmit:e=>{e.preventDefault();const v=i.value.trim();if(!v||match!==undefined&&v!==match){i.classList.add('shake');setTimeout(()=>i.classList.remove('shake'),400);return;}close(v);}},note&&h('p',note),i,h('div.st-form-end',h('button.st-btn.soft',{onclick:()=>close()},'Cancel'),h('button.st-btn',{type:'submit',class:match!==undefined?'bad':'go'},yes)));return f;}});
}
/** A small menu next to a button. Items: [icon, label, action, kind]. */
export function menu(at,items){
 document.querySelector('.st-menu')?.remove();const m=h('div.st-menu',{role:'menu'},items.filter(Boolean).map(([ico,label,fn,kind])=>h('button',{role:'menuitem',class:kind||'',onclick:()=>{shut();fn();}},icon(ico,18),h('span',label))));
 const host=at.closest?.('dialog')||document.body;host.append(m);const r=at.getBoundingClientRect?at.getBoundingClientRect():{left:at.x,bottom:at.y,top:at.y,right:at.x},w=m.offsetWidth,q=m.offsetHeight;m.style.left=Math.max(8,Math.min(innerWidth-w-8,r.left))+'px';m.style.top=(r.bottom+q+10>innerHeight?Math.max(8,r.top-q-6):r.bottom+6)+'px';m.querySelector('button')?.focus();
 const shut=()=>{m.remove();removeEventListener('pointerdown',out,true);removeEventListener('keydown',key,true);},out=e=>{if(!m.contains(e.target))shut();},key=e=>{if(e.key==='Escape'){e.stopPropagation();shut();at.focus?.();}else if(['ArrowDown','ArrowUp'].includes(e.key)){e.preventDefault();const b=[...m.querySelectorAll('button')],i=b.indexOf(document.activeElement);b[(i+(e.key==='ArrowDown'?1:-1)+b.length)%b.length].focus();}};
 setTimeout(()=>addEventListener('pointerdown',out,true));addEventListener('keydown',key,true);return m;
}
export const ago=t=>{const s=(Date.now()-t)/1000;if(s<50)return 'just now';if(s<3600)return Math.max(1,Math.round(s/60))+' min ago';if(s<86400)return Math.round(s/3600)+' h ago';const d=Math.round(s/86400);return d<2?'yesterday':d<30?d+' days ago':new Date(t).toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});};
export const short=n=>n<1000?String(n):n<1e6?(n/1000).toFixed(n<1e4?1:0).replace('.0','')+'K':(n/1e6).toFixed(1)+'M';
