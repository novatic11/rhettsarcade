// Cover pictures for Sandbox games: a view of the world with the name over it.
import {autoShot,shotOf,homeCam,EditSim} from './look.js';
const FULL={x:240,y:135,w:480,h:270,r:0};
const words=(s,o)=>{const long=Math.max(...s.split(' ').map(q=>q.length),Math.ceil(s.length/2)+1),two=s.includes(' ')&&s.length>11,size=Math.round(Math.max(18,Math.min(o.max,o.w/((two?long:s.length)*.62),o.h/(two?2.3:1.25))));return {k:'text',s:s.slice(0,60),x:o.x,y:o.y,w:o.w,h:o.h,r:o.r||0,font:'Fredoka',c:'#ffffff',edge:'#1b1330',size};};
const wrap=(layers,fx='none')=>({bg:'',color:'#1b1330',color2:'#35c9ff',fx,layers});
export const PRESETS3=[
 ['title','Big title',(n,s)=>wrap([s,words(n,{x:240,y:62,w:440,h:104,max:74})],'vignette')],
 ['low','Title below',(n,s)=>wrap([s,{k:'shape',kind:'ribbon',...FULL,y:228,w:452,h:60,r:-2,c:'#1b1330',al:.9},words(n,{x:240,y:229,w:390,h:54,r:-2,max:44})])],
 ['side','To the side',(n,s)=>wrap([s,words(n,{x:150,y:120,w:262,h:170,r:-5,max:70})],'vignette')],
 ['burst','Action',(n,s)=>wrap([s,words(n,{x:240,y:214,w:450,h:92,r:3,max:70})],'speed')],
 ['plain','Just the picture',(n,s)=>wrap([s])]
];
/** A cover for a game. shot is a captured view, or nothing for the view at the player's start. */
export const cover=(def,name,preset='title',shot=null)=>(PRESETS3.find(p=>p[0]===preset)||PRESETS3[0])[2](name,structuredClone(shot||autoShot(def)));
export {autoShot,shotOf,homeCam,EditSim};
