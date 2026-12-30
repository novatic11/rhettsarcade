// Instant message alerts: opens a player's live connection, and rings it when a friend says something.
// Lives under /api/saves/* because the save session cookie is limited to that path.
import {fail,reply,limit,sessionVault} from './save-vault.mjs';

/** Tells these players' open tabs to look for new messages. The message is already saved, so a failure here is not an error. */
export async function ring(env,vaults){
 if(!env.INBOX)return;
 await Promise.all(vaults.map(async id=>{try{await env.INBOX.get(env.INBOX.idFromName(id)).fetch(new Request('https://inbox/new',{method:'POST'}));}catch(e){console.error('inbox',e);}}));
}
export async function handleInboxSocket(request,env){
 try{
  if(request.headers.get('upgrade')?.toLowerCase()!=='websocket')fail(426,'Expected a live connection.');
  // Browsers always send an origin for sockets, and the cookie would go along from any site.
  if(request.headers.get('origin')!==new URL(request.url).origin)fail(403,'Open Social from the arcade itself.');
  if(!env.DB||!env.INBOX)fail(503,'Social is temporarily unavailable. Try again soon.');
  const me=(await sessionVault(request,env.DB)).id;
  await limit(env.DB,'inbox-socket:'+me,240,15*60*1000);
  return await env.INBOX.get(env.INBOX.idFromName(me)).fetch(new Request('https://inbox/socket',{headers:{upgrade:'websocket'}}));
 }catch(e){if(!e.status)console.error('inbox socket',e);return reply({message:e.status?e.message:'Social is temporarily unavailable. Try again soon.'},e.status||503);}
}
