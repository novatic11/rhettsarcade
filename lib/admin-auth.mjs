// The Admin tab is unlocked with a password (the ADMIN_PASSWORD Worker secret). The page sends it
// in the X-Arcade-Admin header on admin requests; the server compares it here. Wrong guesses are
// rate limited per network.
import {keyed,limit} from './save-vault.mjs';

const enc=new TextEncoder();
async function digest(value){return new Uint8Array(await crypto.subtle.digest('SHA-256',enc.encode(String(value))));}
/** Compares in constant time so the password can't be guessed letter by letter. */
async function same(a,b){const [x,y]=await Promise.all([digest(a),digest(b)]);let diff=0;for(let i=0;i<x.length;i++)diff|=x[i]^y[i];return diff===0;}

/** Whether this request carries the admin password. */
export async function isAdmin(request,env){
 const given=request.headers.get('x-arcade-admin');
 if(!given||!env.ADMIN_PASSWORD)return false;
 return same(given,env.ADMIN_PASSWORD);
}

const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'}});
/** POST /api/admin/unlock {password}: checks the password before the page remembers it. */
export async function handleAdminUnlock(request,env){
 try{
  const url=new URL(request.url);
  if(request.headers.get('sec-fetch-site')==='cross-site'||(request.headers.get('origin')&&request.headers.get('origin')!==url.origin))return reply({message:'Open the Admin tab from the arcade itself.'},403);
  if(request.method!=='POST')return reply({message:'Unsupported request.'},405);
  if(!env.ADMIN_PASSWORD)return reply({message:'The Admin tab is temporarily unavailable.'},503);
  if(env.DB&&env.SAVE_VAULT_PEPPER){const ip=await keyed('ip:'+(request.headers.get('cf-connecting-ip')||'local'),env.SAVE_VAULT_PEPPER);await limit(env.DB,'admin:'+ip,20,15*60*1000);}
  let data={};try{data=await request.json();}catch{}
  const password=typeof data?.password==='string'?data.password.slice(0,200):'';
  if(!password||!await same(password,env.ADMIN_PASSWORD))return reply({message:'That’s not the admin password.'},403);
  return reply({ok:true});
 }catch(e){return reply({message:e.status?e.message:'The Admin tab is temporarily unavailable.'},e.status||503);}
}
