// Card Clash: the live connection to a friend, through the arcade's match relay (lib/arcade-room.mjs).
// Messages are numbered and kept until the other side has them, so a dropped connection loses nothing.
const GONE_AFTER=40000;
export async function matchApi(action,data){
 let r;try{r=await fetch('/api/saves/match/'+action,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)});}catch{throw Error('Couldn’t reach the arcade. Check your connection.');}
 const out=await r.json().catch(()=>null);if(!r.ok||!out)throw Error(out?.message||'Friend battles aren’t available right now. Try again soon.');return out;
}
/** on: {linked(name), message(m), away(), back(), gone(), ended(why)} */
export class Link{
 constructor(code,on){this.code=code;this.on=on;this.id=crypto.randomUUID();this.seat=-1;this.peer=null;this.peerName='';this.tries=0;this.awaySince=0;this.over=false;this.idle=0;this.fresh();this.connect();this.timer=setInterval(()=>this.beat(),1000);}
 fresh(){this.n=0;this.got=0;this.out=[];}
 connect(){
  const ws=this.ws=new WebSocket(location.origin.replace(/^http/,'ws')+'/api/saves/match/socket?code='+this.code);
  ws.onopen=()=>{this.tries=0;};ws.onmessage=e=>{if(ws===this.ws&&!this.over)this.receive(e.data);};
  ws.onclose=e=>{
   if(ws!==this.ws||this.over)return;if(e.code===4001)return this.end('This battle was opened somewhere else.');if(e.code===4003)return this.end('That battle already has two players.');
   if(this.peer)this.away();if(++this.tries>9)return this.end('The connection was lost.');setTimeout(()=>{if(!this.over)this.connect();},Math.min(5000,400*this.tries));
  };
 }
 raw(o){if(this.ws.readyState===1)this.ws.send(JSON.stringify(o));}
 send(m){this.out.push([++this.n,m]);this.raw({n:this.n,a:this.got,m});}
 sync(){this.raw({sync:this.id,of:this.peer,a:this.got});}
 receive(data){
  if(data==='~')return;const note=data[0]==='$';let m;try{m=JSON.parse(note?data.slice(1):data);}catch{return;}if(!m||typeof m!=='object')return;
  if(note){if(m.k==='room'){this.seat=m.seat;if(m.peer){this.peerName=m.peer;this.sync();}}else if(m.k==='join'){this.peerName=m.name;this.sync();}else if(m.k==='left')this.away();return;}
  if(m.sync){
   const back=this.awaySince;this.awaySince=0;
   if(this.peer!==m.sync){this.fresh();this.peer=m.sync;this.sync();this.on.linked(this.peerName);return;}
   if(m.of!==this.id)return;this.acked(m.a);for(const [n,x]of this.out)this.raw({n,a:this.got,m:x});if(back)this.on.back();return;
  }
  if(m.p)return this.raw({q:1,a:this.got});if(m.q)return this.acked(m.a);
  if(m.n!==this.got+1||!m.m||typeof m.m!=='object')return;this.got=m.n;this.acked(m.a);this.on.message(m.m);
 }
 acked(a){while(this.out.length&&this.out[0][0]<=a)this.out.shift();}
 away(){if(!this.peer||this.awaySince)return;this.awaySince=Date.now();this.on.away();}
 beat(){
  if(this.awaySince&&Date.now()-this.awaySince>GONE_AFTER){this.awaySince=0;this.peer=null;this.fresh();this.on.gone();return;}
  this.idle++;if(this.peer&&!this.awaySince){if(this.idle%4===0)this.raw({p:1,a:this.got});}else if(this.idle%20===0&&this.ws.readyState===1)this.ws.send('~');
 }
 end(why){if(this.over)return;this.close();this.on.ended(why);}
 close(){this.over=true;clearInterval(this.timer);try{this.ws.close();}catch{}}
}
