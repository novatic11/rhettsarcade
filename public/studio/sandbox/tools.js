// Small maths shared by the Sandbox engine.
export const clamp=(v,a,b)=>v<a?a:v>b?b:v,rnd=(a,b)=>a+Math.random()*(b-a),mix=(a,b,k)=>a+(b-a)*k;
export const wrap=a=>{a=(a+Math.PI)%(Math.PI*2);return a<0?a+Math.PI:a-Math.PI;};
/** Turns an angle towards another by at most `by`. */
export const turnTo=(a,b,by)=>{const d=wrap(b-a);return a+clamp(d,-by,by);};
export const ease=(rate,dt)=>1-Math.exp(-rate*dt);
/** '#rrggbb' as three numbers from 0 to 1. */
export const hex=c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)/255);
export const pick=a=>a[Math.floor(Math.random()*a.length)];
