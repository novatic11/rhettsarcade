// Playtest access applications. Someone without the Playtest password can apply with their name and
// why they should get in. Applying gives them a personal access code (XXXX-XXXX-XXXX); only its hash
// is stored. The browser that applied remembers the code, and the applicant can type it on any other
// phone or computer to check on it or, once approved, to unlock Playtest there. The owner approves or
// denies applications in the Admin tab. An approved code unlocks Playtest (the same 8-hour session
// the password gives, renewed whenever the code is checked again), without ever sharing the password.
// Revoking an approval stops new sessions.
// Applications from before access codes used a 64-character hex ticket kept in the browser; those still work.
import {isAdmin} from './admin-auth.mjs';
import {configured,playtestSessionCookie,playtestList} from './playtest.mjs';
import {hash,keyed,limit} from './save-vault.mjs';
import {deviceLabel} from './login-log.mjs';

const SCHEMA=[
 `CREATE TABLE IF NOT EXISTS arcade_playtest_applications(id TEXT PRIMARY KEY,ticket_hash TEXT NOT NULL UNIQUE,name TEXT NOT NULL,contact TEXT NOT NULL DEFAULT '',reason TEXT NOT NULL,status TEXT NOT NULL DEFAULT 'pending',note TEXT NOT NULL DEFAULT '',device TEXT NOT NULL DEFAULT '',created_at INTEGER NOT NULL,decided_at INTEGER,last_used_at INTEGER)`,
 `CREATE INDEX IF NOT EXISTS arcade_playtest_applications_time ON arcade_playtest_applications(status,created_at DESC)`
];
const STATUSES=['pending','approved','denied','revoked'];
const HOUR=60*60*1000;
/** Applications per network per hour. Schools and homes share one address, so this is generous. */
export const APPLY_LIMIT=20;
/** Wrong access codes per network per hour, so codes can't be guessed. Right codes are never counted. */
export const MISS_LIMIT=30;
const ready=new WeakSet();
async function ensure(db){if(ready.has(db))return;await db.batch(SCHEMA.map(sql=>db.prepare(sql)));ready.add(db);}
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const reply=(data,status=200,extra={})=>Response.json(data,{status,headers:{...headers,...extra}});
const fail=(status,message)=>{throw Object.assign(Error(message),{status});};
const clean=(value,max)=>typeof value==='string'?value.replace(/\r\n?/g,'\n').trim().slice(0,max+1):'';
const bad=/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/;

/** Checks the application form. Returns {name, contact, reason} or throws a message for the form. */
export function validateApplication(data){
 const name=clean(data?.name,40),contact=clean(data?.contact,100),reason=clean(data?.reason,1000);
 if(!name||name.length>40||bad.test(name)||/\n/.test(name))fail(400,'Add your name or username (up to 40 characters).');
 if(contact.length>100||bad.test(contact)||/\n/.test(contact))fail(400,'Keep the contact line under 100 characters.');
 if(reason.length<20)fail(400,'Tell Rhett a little more about why you want to playtest (at least 20 characters).');
 if(reason.length>1000||bad.test(reason))fail(400,'Keep your reason under 1,000 characters.');
 return {name,contact,reason};
}

// ----- Access codes -----
// 31 letters and digits that can't be mixed up when copied by hand: no 0/O, 1/I/L.
const ALPHABET='ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CODE_LENGTH=12;
/** A new random access code, formatted XXXX-XXXX-XXXX (about 59 random bits). */
export function newAccessCode(){
 let out='';
 while(out.length<CODE_LENGTH){for(const b of crypto.getRandomValues(new Uint8Array(16))){if(b<248&&out.length<CODE_LENGTH)out+=ALPHABET[b%31];}}
 return out.match(/.{4}/g).join('-');
}
/**
 * Reads what the applicant typed or the browser kept: an access code in any case, with or without
 * dashes and spaces, or an older 64-character hex ticket.
 * Returns the form that is hashed, or '' if it can't be a code.
 */
export function normalizeAccessCode(value){
 if(typeof value!=='string'||value.length>100)return '';
 const raw=value.trim();
 if(/^[a-f0-9]{64}$/i.test(raw))return raw.toLowerCase();
 const code=raw.toUpperCase().replace(/[\s\-_.]/g,'');
 return code.length===CODE_LENGTH&&[...code].every(c=>ALPHABET.includes(c))?code:'';
}
const formatCode=code=>code.match(/.{4}/g).join('-');

async function readJson(request,max=4096){
 const reader=request.body?.getReader();if(!reader)return {};
 const decoder=new TextDecoder();let size=0,text='';
 for(;;){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>max){await reader.cancel();fail(413,'That application is too long.');}text+=decoder.decode(value,{stream:true});}
 try{return JSON.parse(text+decoder.decode()||'{}')||{};}catch{fail(400,'Use the application form.');}
}
const publicView=row=>({id:row.id,name:row.name,status:row.status,note:row.note,createdAt:row.created_at,decidedAt:row.decided_at||null});
const networkKey=(request,env)=>keyed('ip:'+(request.headers.get('cf-connecting-ip')||'local'),env.SAVE_VAULT_PEPPER||'playtest-access');

/** Finds the application for a code, counting wrong codes against the network. */
async function findByCode(db,request,env,data){
 const code=normalizeAccessCode(data?.code??data?.ticket);
 const row=code&&await db.prepare('SELECT * FROM arcade_playtest_applications WHERE ticket_hash=?').bind(await hash(code)).first();
 if(row)return row;
 await limit(db,'playtest-code-miss:'+await networkKey(request,env),MISS_LIMIT,HOUR);
 fail(404,code?'No application matches that access code. Check it and try again, or apply again.':'Access codes look like ABCD-EFGH-JKMN. Check it and try again.');
}

export async function handlePlaytestAccess(request,env,catalog=[]){
 try{
  const url=new URL(request.url),action=url.pathname.split('/').at(-1),db=env.DB;
  if(request.headers.get('sec-fetch-site')==='cross-site'||request.headers.get('origin')&&request.headers.get('origin')!==url.origin)return reply({message:'Open Playtest from the arcade.'},403);
  if(!db)return reply({message:'Playtest applications are temporarily unavailable.'},503);
  await ensure(db);

  // ----- Applicant actions -----
  if(action==='apply'&&request.method==='POST'){
   const form=validateApplication(await readJson(request));
   await limit(db,'playtest-apply:'+await networkKey(request,env),APPLY_LIMIT,HOUR);
   const code=newAccessCode(),id=crypto.randomUUID(),at=Date.now();
   await db.prepare('INSERT INTO arcade_playtest_applications(id,ticket_hash,name,contact,reason,status,device,created_at) VALUES(?,?,?,?,?,?,?,?)').bind(id,await hash(normalizeAccessCode(code)),form.name,form.contact,form.reason,'pending',deviceLabel(request.headers.get('user-agent')||''),at).run();
   return reply({code,application:{id,name:form.name,status:'pending',note:'',createdAt:at,decidedAt:null}},201);
  }
  if(action==='status'&&request.method==='POST'){
   const data=await readJson(request),row=await findByCode(db,request,env,data);
   const code=normalizeAccessCode(data?.code??data?.ticket),shown=code.length===CODE_LENGTH?formatCode(code):undefined;
   if(row.status!=='approved')return reply({code:shown,application:publicView(row)});
   if(!configured(env))return reply({code:shown,application:publicView(row),message:'Playtest is temporarily unavailable. Try again soon.'},503);
   await db.prepare('UPDATE arcade_playtest_applications SET last_used_at=? WHERE id=?').bind(Date.now(),row.id).run();
   return reply({code:shown,application:publicView(row),games:playtestList(catalog)},200,{'Set-Cookie':await playtestSessionCookie(env)});
  }
  if(action==='withdraw'&&request.method==='POST'){
   const row=await findByCode(db,request,env,await readJson(request));
   if(row.status==='approved'||row.status==='revoked')fail(409,'Only pending or denied applications can be withdrawn.');
   await db.prepare('DELETE FROM arcade_playtest_applications WHERE id=?').bind(row.id).run();
   return reply({ok:true});
  }

  // ----- Admin actions (Admin tab password) -----
  if(!['list','decide','remove'].includes(action))return reply({message:'Not found.'},404);
  if(!await isAdmin(request,env))return reply({message:'Enter the admin password again.'},401);
  if(action==='list'&&request.method==='GET'){
   const show=url.searchParams.get('status')||'';
   const rows=(STATUSES.includes(show)
    ?await db.prepare('SELECT * FROM arcade_playtest_applications WHERE status=? ORDER BY created_at DESC LIMIT 200').bind(show).all()
    :await db.prepare('SELECT * FROM arcade_playtest_applications ORDER BY created_at DESC LIMIT 200').all()).results||[];
   const counts=Object.fromEntries(STATUSES.map(s=>[s,0]));
   for(const c of (await db.prepare('SELECT status,COUNT(*) AS n FROM arcade_playtest_applications GROUP BY status').all()).results||[])counts[c.status]=c.n;
   return reply({applications:rows.map(r=>({...publicView(r),contact:r.contact,reason:r.reason,device:r.device,lastUsedAt:r.last_used_at||null})),counts});
  }
  if(action==='decide'&&request.method==='POST'){
   const data=await readJson(request),status=data?.status,note=clean(data?.note,300);
   if(typeof data?.id!=='string'||!/^[a-f0-9-]{36}$/.test(data.id))fail(400,'Pick an application.');
   if(!STATUSES.includes(status))fail(400,'Choose approve, deny, revoke or pending.');
   if(note.length>300||bad.test(note))fail(400,'Keep the note under 300 characters.');
   const done=await db.prepare('UPDATE arcade_playtest_applications SET status=?,note=?,decided_at=? WHERE id=?').bind(status,note,status==='pending'?null:Date.now(),data.id).run();
   if(!done?.meta?.changes&&!done?.changes)fail(404,'That application no longer exists.');
   return reply({ok:true});
  }
  if(action==='remove'&&request.method==='POST'){
   const data=await readJson(request);
   if(typeof data?.id!=='string'||!/^[a-f0-9-]{36}$/.test(data.id))fail(400,'Pick an application.');
   await db.prepare('DELETE FROM arcade_playtest_applications WHERE id=?').bind(data.id).run();
   return reply({ok:true});
  }
  return reply({message:'Unsupported request.'},405);
 }catch(e){return reply({message:e.status?e.message:'Playtest applications are temporarily unavailable.'},e.status||503);}
}
