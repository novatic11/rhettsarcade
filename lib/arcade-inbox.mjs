// One player's live connection to Social: every tab they have open waits here. When something new
// arrives the tabs only hear "new", and then ask the normal Social API for it, which checks who they are.
import {DurableObject} from 'cloudflare:workers';

const MAX_TABS=12;
export class ArcadeInbox extends DurableObject{
 constructor(ctx,env){super(ctx,env);ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair('~','~'));} // answers check-ins without waking up
 async fetch(request){
  if(request.headers.get('upgrade')!=='websocket'){
   for(const ws of this.ctx.getWebSockets())try{ws.send('new');}catch{}
   return new Response(null,{status:204});
  }
  const {0:client,1:server}=new WebSocketPair(),open=this.ctx.getWebSockets().filter(ws=>ws.readyState===1);
  // Too many tabs: the one that has been open longest goes back to checking now and then.
  const since=ws=>ws.deserializeAttachment()||0;
  for(const ws of open.sort((a,b)=>since(a)-since(b)).slice(0,Math.max(0,open.length-MAX_TABS+1)))ws.close(4001,'too many tabs');
  this.ctx.acceptWebSocket(server);server.serializeAttachment(Date.now());
  return new Response(null,{status:101,webSocket:client});
 }
 webSocketMessage(ws){ws.close(1008,'listen only');}
 webSocketClose(ws){try{ws.close();}catch{}}
}
