// Roadmap tab: one published list of what's coming next (an emoji and a name for each stop, no dates).
// Anyone can read it; only the owner (novatic11's owner key or the Admin password) can publish.
import {isAdmin} from './admin-auth.mjs';

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
const schema='CREATE TABLE IF NOT EXISTS arcade_roadmap(id INTEGER PRIMARY KEY CHECK(id=1),items TEXT NOT NULL,published_at INTEGER NOT NULL)';
export const ROADMAP_LIMITS={items:40,emoji:16,title:60,note:90};
const CONTROL=/[\u0000-\u001f\u007f]/;

/** Checks a roadmap from the editor and returns a clean copy. Throws with a message for the owner. */
export function validateRoadmap(data){
 const list=data?.items;
 if(!Array.isArray(list)||!list.length)throw Error('Add at least one stop before publishing.');
 if(list.length>ROADMAP_LIMITS.items)throw Error('A roadmap can have up to '+ROADMAP_LIMITS.items+' stops.');
 const ids=new Set();
 return list.map((item,i)=>{
  const id=typeof item?.id==='string'&&/^[a-z0-9-]{4,40}$/.test(item.id)&&!ids.has(item.id)?item.id:'stop-'+(i+1)+'-'+Math.random().toString(36).slice(2,8);ids.add(id);
  const emoji=typeof item?.emoji==='string'?item.emoji.trim():'';
  const title=typeof item?.title==='string'?item.title.trim().replace(/\s+/g,' '):'';
  const note=typeof item?.note==='string'?item.note.trim().replace(/\s+/g,' '):'';
  const n=i+1;
  if(!emoji)throw Error('Stop '+n+' needs an emoji.');
  if(emoji.length>ROADMAP_LIMITS.emoji||CONTROL.test(emoji))throw Error('Stop '+n+' has too much in its emoji spot. Use one emoji.');
  if(!title)throw Error('Stop '+n+' needs a name.');
  if(title.length>ROADMAP_LIMITS.title||CONTROL.test(title))throw Error('Keep stop '+n+'’s name to '+ROADMAP_LIMITS.title+' characters.');
  if(note.length>ROADMAP_LIMITS.note||CONTROL.test(note))throw Error('Keep stop '+n+'’s note to '+ROADMAP_LIMITS.note+' characters.');
  return note?{id,emoji,title,note}:{id,emoji,title};
 });
}

export async function handleRoadmap(request,env){
 try{
  const url=new URL(request.url),action=url.pathname.split('/').pop();
  if(request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return reply({message:'Open the Roadmap from the arcade.'},403);
  const editor=await isAdmin(request,env),db=env.DB;
  if(!db)return reply({message:'The Roadmap is temporarily unavailable.'},503);
  await db.exec(schema);
  if(action==='feed'&&request.method==='GET'){
   const row=await db.prepare('SELECT items,published_at FROM arcade_roadmap WHERE id=1').first();
   let items=null;try{items=row?JSON.parse(row.items):null;}catch{}
   return reply({roadmap:items?{items,publishedAt:row.published_at}:null,editor});
  }
  if(action!=='publish'||request.method!=='POST')return reply({message:'Unsupported action.'},405);
  if(!editor)return reply({message:'Only Rhett can publish the Roadmap.'},403);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return reply({message:'Use the Roadmap editor.'},415);
  const text=await request.text();
  if(text.length>40000)return reply({message:'That roadmap is too long.'},413);
  let items;try{items=validateRoadmap(JSON.parse(text));}catch(e){return reply({message:e instanceof SyntaxError?'The roadmap couldn’t be read.':e.message},400);}
  const now=Date.now();
  await db.prepare('INSERT INTO arcade_roadmap(id,items,published_at) VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET items=excluded.items,published_at=excluded.published_at').bind(JSON.stringify(items),now).run();
  return reply({roadmap:{items,publishedAt:now},editor:true});
 }catch{return reply({message:'Could not reach the Roadmap. Your draft is still here. Please try again.'},503);}
}
