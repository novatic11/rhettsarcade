// Small helpers shared by the engine (wild.js) and the levels' tasks (rules*.js).
export const cl=(v,a,b)=>Math.max(a,Math.min(b,v)),near=(p,d=.9)=>[p.x+Math.sin(p.a)*d,p.z+Math.cos(p.a)*d],hyp=Math.hypot,P=Math.PI;
export const turn=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)),speed=p=>hyp(p.vx,p.vz);
export const pickN=(g,l,n)=>{const a=l.slice(),o=[];while(o.length<n&&a.length)o.push(a.splice(Math.floor(g.rand()*a.length),1)[0]);return o;};
// Where something is, in the words of somebody listening for it.
export const heard=(p,x,z)=>{const a=turn(Math.atan2(-(x-p.x),-(z-p.z)),p.yaw),d=hyp(x-p.x,z-p.z);return(d<7?'Very close':d<18?'Close':d<34?'Far':'A long way off')+', '+(Math.abs(a)<.6?'straight ahead':Math.abs(a)>2.4?'behind me':a>0?'to my left':'to my right');};
// Water jugs: every state you can pour your way to, with the number of pours it takes. Used by the game and by its tests.
export function pours(cap,from){const key=v=>v.join(),seen=new Map([[key(from),{v:from,n:0,by:null}]]),q=[from];while(q.length){const v=q.shift(),n=seen.get(key(v)).n;for(let a=0;a<cap.length;a++)for(let b=0;b<cap.length;b++){if(a===b)continue;const k=Math.min(v[a],cap[b]-v[b]);if(!k)continue;const w=v.slice();w[a]-=k;w[b]+=k;if(!seen.has(key(w))){seen.set(key(w),{v:w,n:n+1,by:[a,b],was:v});q.push(w);}}}return seen;}
// Something with wheels: x, z, a (heading, 0 faces +z), v (speed). gas and steer run from -1 to 1. Returns how hard it hit something.
export function drive(d,gas,steer,dt,free){const max=d.max||8,was=d.v;d.v+=(gas*(gas*d.v<0?14:6.5)-d.v*(d.drag??.55)-(gas?0:Math.sign(d.v)*Math.min(Math.abs(d.v)/dt,1.2)))*dt;d.v=cl(d.v,-3.2,max);
 d.st=(d.st||0)+(steer-(d.st||0))*Math.min(1,dt*7);d.a-=d.st*cl(d.v/3.2,-1,1)*(d.turn||1.55)*(1-.28*Math.abs(d.v)/max)*dt;const x=d.x+Math.sin(d.a)*d.v*dt,z=d.z+Math.cos(d.a)*d.v*dt;let hit=0;
 const ok=(x,z,a)=>(d.body||[-1.3,0,1.3]).every(o=>free(x+Math.sin(a)*o,z+Math.cos(a)*o));
 if(ok(x,z,d.a)){d.x=x;d.z=z;}else{const k=ok(x,d.z,d.a)?1:ok(d.x,z,d.a)?2:0;if(k===1)d.x=x;if(k===2)d.z=z;hit=Math.abs(d.v)*(k?.35:1);d.v*=k?1-1.6*dt:-.25;
  // Never left wedged: nudge out along whichever way is clear.
  if(!ok(d.x,d.z,d.a))for(let r=.1;r<2.4;r+=.1){let done=false;for(let i=0;i<16&&!done;i++){const X=d.x+Math.cos(i*P/8)*r,Z=d.z+Math.sin(i*P/8)*r;if(ok(X,Z,d.a)){d.x=X;d.z=Z;done=true;}}if(done)break;}}
 return hit;}
