// The line to a co-op room. Seat 0 hosts: its game runs the dead, the waves, the traps and the loot, and the
// others follow along. Everyone runs their own body, aim, blocks and guns, so nobody's hands wait on the network.
const GAME='boarded-up',TOKEN='boarded-up-visitor';
export const net={on:false,host:false,guest:false,seat:-1,code:'',name:'',size:4,out:[],
 /** Tells everyone. */send(...e){if(this.on)this.out.push(e);},
 /** The host's word on what happened. */cast(...e){if(this.host)this.out.push(e);},
 /** A guest asking the host to do something. */ask(...e){if(this.guest)this.out.push(e);}};
// A random token stands in for an account, so a signed-out player who drops is the same player when they return.
let token='';function visitor(){if(token)return token;try{token=localStorage.getItem(TOKEN)||'';}catch{}if(!/^[a-f0-9]{32}$/.test(token)){token=[...crypto.getRandomValues(new Uint8Array(16))].map(b=>b.toString(16).padStart(2,'0')).join('');try{localStorage.setItem(TOKEN,token);}catch{}}return token;}
/** Asks the arcade. Errors carry a message fit to show. */
export async function room(action,data={}){let r;try{r=await fetch('/api/saves/match/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({game:GAME,guest:visitor(),...data})});}catch{throw Error('Could not reach the arcade. Check your connection.');}
 const o=await r.json().catch(()=>null);if(!r.ok||!o)throw Error(o?.message||'Co-op only works on Rhett’s Arcade.');return o;}
let ws=null,tries=0,done=true,timer=0;
/** on: {open(note), note(n), data(seat,msg), lost(), ended(why)} */
export function connect(code,name,on){done=false;tries=0;net.code=code;const q=new URLSearchParams({code,guest:visitor(),name:name||''});
 const end=why=>{if(done)return;hangUp();on.ended(why);};
 const go=()=>{if(done)return;const s=ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/saves/match/socket?'+q);
  s.onmessage=e=>{if(s!==ws||done||typeof e.data!=='string'||e.data==='~')return;const note=e.data[0]==='$';let m;try{m=JSON.parse(e.data.slice(1));}catch{return;}if(!m||typeof m!=='object')return;
   if(note){if(m.k==='room'){tries=0;net.seat=m.seat;net.name=m.name;net.size=m.size||4;net.host=m.seat===0;net.guest=!net.host;net.on=true;net.out.length=0;on.open(m);}else on.note(m);return;}
   const seat=+e.data[0];if(seat>=0&&seat<net.size&&seat!==net.seat)on.data(seat,m);};
  s.onclose=e=>{if(s!==ws||done)return;if(e.code===4001)return end('You joined from somewhere else.');if(e.code===4003)return end('That room is full.');on.lost();if(++tries>6)return end(net.on?'The connection was lost.':'That room has closed.');setTimeout(go,Math.min(3000,350*tries));};};
 go();clearInterval(timer);timer=setInterval(()=>{if(ws?.readyState===1)ws.send('~');},20000);}
export const ready=()=>ws?.readyState===1&&ws.bufferedAmount<90000;
export function push(o){if(ws?.readyState===1)ws.send(JSON.stringify(o));}
export function hangUp(){done=true;clearInterval(timer);const s=ws;ws=null;try{s?.close();}catch{}Object.assign(net,{on:false,host:false,guest:false,seat:-1,code:''});net.out.length=0;}
