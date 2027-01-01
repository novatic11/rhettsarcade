// The relay for one match. Seat 0 is the host, seat 1 is the friend. Whatever one sends goes to the
// other unread; the relay's own notes start with "$", which players aren't allowed to send.
// A public room holds more: seat 0 is still the host, others take the lowest free seat, and everything one
// sends goes to all the rest with the sender's seat number in front.
import {DurableObject} from 'cloudflare:workers';

const MAX_SIZE=16384,MAX_PER_SECOND=150;
export class ArcadeRoom extends DurableObject{
 rate=new Map();
 constructor(ctx,env){super(ctx,env);ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('~','~'));} // keeps a quiet lobby connected
 seats(){return this.ctx.getWebSockets().filter(ws=>ws.readyState===1).map(ws=>({ws,...ws.deserializeAttachment()}));}
 async fetch(request){
  const size=Number(request.headers.get('x-room-size'))||0;if(size)return this.party(request,size);
  const player=request.headers.get('x-room-player'),name=request.headers.get('x-room-name'),seat=request.headers.get('x-room-host')==='1'?0:1;
  const pair=new WebSocketPair(),[client,server]=Object.values(pair),here=this.seats(),taken=here.filter(s=>s.seat===seat);
  this.ctx.acceptWebSocket(server);
  if(taken.some(s=>s.player!==player)){server.serializeAttachment({seat:-1});server.close(4003,'full');return new Response(null,{status:101,webSocket:client});}
  // The same player coming back (or opening a second tab) replaces their old connection.
  for(const s of taken){s.ws.serializeAttachment({seat:-1});s.ws.close(4001,'replaced');}
  server.serializeAttachment({seat,player,name});
  const other=here.find(s=>s.seat===1-seat);
  server.send('$'+JSON.stringify({k:'room',seat,name,peer:other?.name||null}));
  other?.ws.send('$'+JSON.stringify({k:'join',name}));
  return new Response(null,{status:101,webSocket:client});
 }
 /** A seat in a public room. */
 party(request,size){
  const player=request.headers.get('x-room-player'),name=request.headers.get('x-room-name'),host=request.headers.get('x-room-host')==='1',pair=new WebSocketPair(),[client,server]=Object.values(pair),here=this.seats().filter(s=>s.seat>=0),mine=here.find(s=>s.player===player),free=Array.from({length:size-1},(_,i)=>i+1).find(n=>!here.some(s=>s.seat===n)),seat=host?0:mine?mine.seat:free;
  this.ctx.acceptWebSocket(server);
  if(seat===undefined){server.serializeAttachment({seat:-1});server.close(4003,'full');return new Response(null,{status:101,webSocket:client});}
  if(mine){mine.ws.serializeAttachment({seat:-1});mine.ws.close(4001,'replaced');}
  server.serializeAttachment({seat,player,name,party:true});const others=here.filter(s=>s!==mine);
  server.send('$'+JSON.stringify({k:'room',seat,name,size,players:others.map(s=>({seat:s.seat,name:s.name}))}));
  for(const s of others)s.ws.send('$'+JSON.stringify({k:'join',seat,name}));
  return new Response(null,{status:101,webSocket:client});
 }
 webSocketMessage(ws,data){
  const {seat,party}=ws.deserializeAttachment()||{};if(!party&&seat!==0&&seat!==1||!(seat>=0))return;
  if(typeof data!=='string'||data.length>MAX_SIZE||data[0]==='$'){ws.close(1008,'bad message');return;}
  const second=Math.floor(Date.now()/1000),r=this.rate.get(seat);
  if(!r||r.second!==second)this.rate.set(seat,{second,n:1});else if(++r.n>MAX_PER_SECOND){ws.close(1008,'too fast');return;}
  if(party){for(const s of this.seats())if(s.seat>=0&&s.seat!==seat)s.ws.send(seat+data);return;}
  this.seats().find(s=>s.seat===1-seat)?.ws.send(data);
 }
 webSocketClose(ws){this.left(ws);}
 webSocketError(ws){this.left(ws);}
 left(ws){
  const {seat,party}=ws.deserializeAttachment()||{};if(!party&&seat!==0&&seat!==1||!(seat>=0))return;
  ws.serializeAttachment({seat:-1});try{ws.close();}catch{}
  const seats=this.seats();if(seats.some(s=>s.seat===seat))return;
  if(party){for(const s of seats)if(s.seat>=0)s.ws.send('$'+JSON.stringify({k:'left',seat}));return;}
  seats.find(s=>s.seat===1-seat)?.ws.send('$'+JSON.stringify({k:'left'}));
 }
}
