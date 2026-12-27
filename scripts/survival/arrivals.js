// Run in the browser on the running game: goes into every level from every level that leads to it, the way a player does,
// one frame at a time, and fails if play never starts, the black cover stays, or the picture is dark. Also starts from the menu.
// const m=await import('/arrivals.js'); await m.arrivals()   (o.part, o.of: split the list; o.calm: with the screen motion off)
const {LEVELS,KEYS,SUBKEYS,OLD,base}=await import('/js/tree.js');
const next=()=>new Promise(r=>{const c=new MessageChannel();c.port1.onmessage=r;c.port2.postMessage(0);});
export function trips(){const l=[['elec','works','hatch'],['store','level','way'],['works','store','lift']];for(const k of KEYS)for(const j of LEVELS[k].links)l.push([j,k]);
 for(const k of SUBKEYS){const b=base(k),f=KEYS.find(j=>LEVELS[j].links.includes(b))||KEYS[0];l.push([k,f],[LEVELS[k].links[0],k]);}for(const o of Object.keys(OLD))for(const f of KEYS.slice(0,3))l.push([o,f]);return l;}
export async function arrivals(o={}){const s=__survival,G=s.R.gl,bad=[],B=document.querySelector('#black'),W=document.querySelector('#white'),px=new Uint8Array(4),cv=document.querySelector('#view');let n=0;
 if(o.calm!==undefined)s.opt.bob=!o.calm;
 const lum=()=>{s.draw(0);let t=0;for(let j=1;j<8;j++)for(let i=1;i<8;i++){G.readPixels(cv.width*i/8|0,cv.height*j/8|0,1,1,G.RGBA,G.UNSIGNED_BYTE,px);t+=px[0]+px[1]+px[2];}return t/147;};
 const settle=async(k,from)=>{const t0=performance.now();while(performance.now()-t0<9000&&!(s.mode==='play'&&s.part===k)){s.step(1,.05);if(s.mode==='cut'||s.mode==='ride')document.querySelector('#skipFall').click();await next();}
  for(let i=0;i<60;i++){s.step(1,.05);if(i%8===0)await next();}const L=lum(),why=s.mode!=='play'?'stuck in '+s.mode:s.part!==k?'in '+s.part:+B.style.opacity>.05?'black cover '+B.style.opacity:+W.style.opacity>.5?'white':L<1.2?'dark picture '+L.toFixed(2):'';n++;if(why)bad.push(`${k} from ${from}: ${why}`);};
 const all=trips().filter((_,i)=>i%(o.of||1)===(o.part||0));
 if(!o.part)for(const k of['lab','level','store','works','elec']){s.begin(k);await settle(k,'the menu');}
 if(o.part){s.begin('store');await settle('store','the menu');}
 for(const[k,from,kind]of all){const w={kind:kind==='way'?'vent':kind||'lift',x:s.P.x,z:s.P.z,a:s.P.yaw};
  // The real way out of that level when it is the one we are in.
  const real=s.part===from&&s.map.ways?.find(q=>q.to===base(k));s.enter(k,from,real||w);await settle(k,from);}
 return{trips:n,bad};}
