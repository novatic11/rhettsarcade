// Plays the tree of levels in Backrooms: For Survival with an automated player: every level, from every way in, out by every way out.
import assert from 'node:assert/strict';
import {Worker,isMainThread,parentPort,workerData} from 'node:worker_threads';
import {fileURLToPath,pathToFileURL} from 'node:url';
import {cpus} from 'node:os';
const J=new URL('../playtest/games/backrooms-for-survival/js/',import.meta.url),I=f=>import(new URL(f,J));
const [M,{buildLevel},{LEVELS,KEYS,SUBKEYS,OLD,LINKS,base,route,anywhere},{Wild,clue,TIDE,FLUSH},{hits},{RULES,JUGS,crowPuzzle,prices},{pours},{MINIS,Mini},{twinPaths},{knightPath,shine,points,edge}]=await Promise.all([I('map.js'),I('levels.js'),I('tree.js'),I('wild.js'),I('props.js'),I('rules.js'),I('kit.js'),I('minis.js'),I('levels2.js'),I('rules2.js')]);
const R3=await I('rules3.js'),R4=await I('rules4.js'),R5={...await I('rules5.js'),...await I('levels5.js')},R6=await I('levels6.js'),R7={...await I('levels7.js'),...await I('rules7.js')};
import {bots} from './backrooms-bots.mjs';const BOT=bots({pours,JUGS,twinPaths,knightPath,shine,points,edge,R3,R4,R5,R6,R7});
export function play(k,from,to,seed,o={}){
 const m=o.map||buildLevel(k),nav=o.nav||M.buildNav(m),g=new Wild(m,nav,M.rng(seed)),dt=1/20,ev={},meets=[];if(m.pool&&o.pool0){m.pool.set(o.pool0);}
 const s=g.come(from,!!o.won),p={x:s.x,y:0,z:s.z,yaw:s.yaw,vx:0,vz:0,torch:true,ix:0,iz:0},st={};let hold=0,stuck=0,n=0,charge=0,far=0,wonAt=0;const out=(why,x={})=>({k,from,to,seed,ok:!why,why,mins:+(g.time/60).toFixed(1),won:+(wonAt/60).toFixed(1),meets,hits:ev.hit||0,falls:g.falls,shock:ev.shock||0,at:[p.x.toFixed(1),p.z.toFixed(1)].join(),goal:g.goal,...x});
 if(M.blocked(m,p.x,p.z))return out('starts inside something');
 const black=LEVELS[k].black,G_=LEVELS[k].grav,crack=()=>m.pool?.[Math.floor(p.z*4)*m.N+Math.floor(p.x*4)]===1;
 for(;n<20*60*25;n++){
  p.vx=p.vz=0;const b=g.mob,D=b?Math.hypot(b.x-p.x,b.z-p.z):99;let v=o.pace||2.35,wait=false,t=null;const S=g.S;p.torch=!black;p.ix=p.iz=0;p.tap=p.using=p.crouch=false;p.push=null;
  if(g.finished&&!wonAt)wonAt=g.time;
  if(g.finished||g.opened.has(to)&&to!==from){const w=m.ways.find(w=>w.to===to);t={name:'way',at:[w.x+Math.sin(w.a)*w.d,w.z+Math.cos(w.a)*w.d],way:to};}
  else{t=g.target(p.x,p.z);if(!t){if(k==='doors'){const d=m.doors.find(d=>d.n===S.c.n);t={name:'door '+d.n,at:[d.x+Math.sin(d.a)*.9,d.z+Math.cos(d.a)*.9],item:`Open door ${d.n}`};}else if(k==='doors')t=null;}else if(k==='doors'&&S.c)t.item=`Open door ${S.c.n}`;}
  if(k==='arcade'&&S.on&&!g.finished&&!g.mini){if(S.show)wait=true;else{const q=m.pads[S.q[S.i]];t={name:'pad',at:[q.x+Math.sin(q.a)*.9,q.z+Math.cos(q.a)*.9],item:'Press '};}}
  // Levels with no way to walk between their parts say which door leads there.
  if(t&&g.rule.hop&&(g.finished||t.way)){const h=g.rule.hop(g,t.at);if(h)t={name:'platform',at:h,item:'Ride'};}if(G_)p.y=crack()?1:0;
  // How a player who has learnt each creature's rule would move.
  const look=()=>{p.yaw=Math.atan2(-(b.x-p.x),-(b.z-p.z));wait=true;};
  if(!o.careless&&b&&b.mode!=='flee'&&b.mode!=='grab'){
   if(b.k==='tv'&&b.look>-.7&&D<20)wait=true;if((b.k==='duller'&&g.dark||b.k==='hound'&&b.mode!=='warn'||b.k==='spider'&&b.mode!=='warn')&&D<11)look();if(b.k==='smiler'){p.torch=false;if(D<3)wait=true;}
   if(b.k==='clump')v=D<9?1.2:2.35;if(b.k==='dummy'&&D<9&&b.mode!=='warn'&&(b.gaze=(b.gaze||0)+dt)<8)look();
   if(b.k==='keeper'&&b.mode==='hunt')v=5;}
  let only=null,soft=false,loose=false;const brain=BOT[LEVELS[k].twist?'_'+LEVELS[k].twist:k];if(brain&&!g.finished){const o=brain({g,S,p,m,st,dt,D,seen:(x,z,X,Z)=>{const l=Math.hypot(X-x,Z-z),n=Math.ceil(l/.12);for(let i=1;i<n;i++)if(m.at(Math.floor((x+(X-x)*i/n)*4),Math.floor((z+(Z-z)*i/n)*4))===1)return false;return true;}});if(o){if(o.t)t=o.t;if(o.v)v=o.v;if(o.wait)wait=true;if(o.glide){if(!M.blocked(m,p.x+p.vx*dt,p.z))p.x+=p.vx*dt;if(!M.blocked(m,p.x,p.z+p.vz*dt))p.z+=p.vz*dt;}only=o.only;soft=o.soft;loose=o.ok;if(o.act){g.items=[];g.things();(g.free||{act(){}}).act();}if(g.drive)p.using=false;}}
  if(k==='sewer'&&!g.finished&&g.safeAt()&&S.t%FLUSH>FLUSH-10)wait=true;
  if(k==='ocean'&&!o.careless){const f=(S.t||0)%TIDE,over=g.map.low.some(l=>p.x>l.x0-1.1&&p.x<l.x1+1.1&&p.z>l.z0-1.1&&p.z<l.z1+1.1),inn=g.map.low.some(l=>p.x>l.x0&&p.x<l.x1&&p.z>l.z0&&p.z<l.z1);if(over&&!inn&&(f<3||f>6)&&!g.finished)wait=true;if(inn)v=3.6;}
  if(k==='elec'&&S.n&&!b)v=3.3;if(k==='sewer'&&g.target(p.x,p.z)?.name==='Safe room'){v=4.6;t=g.target(p.x,p.z);}
  
  if(p.move){[p.x,p.z]=p.move;p.move=null;}
  if(t&&!wait){const d=g.dist(t.at,p.x,p.z);if(d>=1e8)return out('no route to '+t.name,{to:t.at});
   if(d>(soft?.7:.45)){const w=g.way(t.at,p.x,p.z),dx=w[0]-p.x,dz=w[1]-p.z,l=Math.hypot(dx,dz)||1,sp=Math.min(v,l/dt);p.vx=dx/l*sp;p.vz=dz/l*sp;p.yaw=Math.atan2(-dx,-dz);const x0=p.x,z0=p.z;
     const Y=G_?1:0;if(!M.blocked(m,p.x+p.vx*dt,p.z,Y))p.x+=p.vx*dt;if(!M.blocked(m,p.x,p.z+p.vz*dt,Y))p.z+=p.vz*dt;const q=Math.hypot(p.x-x0,p.z-z0);far+=q;stuck=q<.004?stuck+1:Math.max(0,stuck-1);if(stuck>14&&!p.side)p.side=1+Math.floor(stuck/14)%2;if(p.side){const a=p.side===1?1:-1;p.sideT=(p.sideT||0)+dt;const sx=-dz/l*a*2*dt,sz=dx/l*a*2*dt;if(!M.blocked(m,p.x+sx,p.z+sz)){p.x+=sx;p.z+=sz;}if(p.sideT>.4)p.side=p.sideT=0;}if(n%60===0){if(st.px!==undefined&&Math.hypot(p.x-st.px,p.z-st.pz)<.35&&!st.leap&&!g.ride)st.back=16+n/60%3*8;st.px=p.x;st.pz=p.z;}if(st.back>0){st.back--;const a=Math.atan2(dx,dz)+(n/60&1?2.2:-2.2),bx=Math.sin(a)*2.4*dt,bz=Math.cos(a)*2.4*dt;if(!M.blocked(m,p.x+bx,p.z,Y))p.x+=bx;if(!M.blocked(m,p.x,p.z+bz,Y))p.z+=bz;}if(stuck>200)return out('stuck on the way to '+t.name,{goto:t.at,w});}
   else if(t.name!=='Safe room'&&t.name!=='Scanner'){g.items=[];g.things();const near=g.items.filter(i=>Math.hypot(i.p[0]-p.x,i.p[2]-p.z)<2.1&&!/^Shut|^Chained|^Needs|already read$/.test(i.name)&&(!only||only(i))&&(!t.item||i.name.startsWith(t.item))&&(t.way?/ to Level \d/.test(i.name):!/ to Level \d/.test(i.name))).sort((a,b)=>Math.hypot(a.p[0]-p.x,a.p[2]-p.z)-Math.hypot(b.p[0]-p.x,b.p[2]-p.z));
     let used=false;for(const i of near){const e=[p.x,1.66,p.z],q=i.p.map((x,j)=>x-e[j]),l=Math.hypot(...q),a=g.aim(e,q.map(x=>x/l));if(!a||a.name!==i.name)continue;if(k==='arcade'&&!a.name.includes(['red','blue','yellow','green'][S.q?.[S.i]]||' '))if(/^Press/.test(a.name))continue;used=true;if(!a.hold||(hold+=dt)>=a.hold.t){hold=0;a.act();}break;}
     if(!used&&!soft&&!loose&&t.item!=='-'&&!(k==='rink'&&S.on)&&!(k==='office'&&!S.ring)&&!(k==='arcade'&&S.show))return out('nothing usable at '+t.name,{near:near.map(i=>i.name)});}}
  const i=Math.floor(p.z*4)*M.N+Math.floor(p.x*4);if(g.jump){[p.x,p.z]=g.jump;g.jump=null;}if(G_)p.y=st.y||(crack()?1:0);if(st.leap!==undefined)p.y=st.leap;p.at=null;st.y=0;g.update(dt,p,g.dark?0:.3);if(p.warp){p.x+=p.warp[0];p.z+=p.warp[1];p.warp=null;if(M.blocked(m,p.x,p.z))return out('warped into a wall');}if(p.turn){p.yaw+=p.turn;p.turn=0;}if(p.push&&!g.drive){const n=8;for(let j=0;j<n;j++){const x=p.x+p.push[0]*dt/n,z=p.z+p.push[1]*dt/n;if(!M.blocked(m,x,p.z))p.x=x;if(!M.blocked(m,p.x,z))p.z=z;}}if(g.drive||g.ride)[p.x,p.z]=p.at||[p.x,p.z];
  for(const e of g.drain()){ev[e.k]=(ev[e.k]||0)+1;if(e.k==='warn')meets.push(`${e.mob}@${Math.round(g.time)}`);if(e.k==='faint'){[p.x,p.z]=g.check;if(M.blocked(m,p.x,p.z))return out('wakes up inside something');}if(e.k==='leave'){return out(e.to===to?null:'left for '+e.to);}}
  if(b?.k&&!Number.isFinite(b.x))return out('creature lost');}
 return out('out of time');}
const jobs=[...KEYS,...SUBKEYS].flatMap((k,q)=>{if(LEVELS[k].sub){const L=LEVELS[k].links;return[{k,ins:L,L}];}const L=[...LEVELS[k].links],ins=[...new Set([...L,...KEYS.filter(j=>LEVELS[j].links.includes(k)),...(k==='elec'?['works']:[])])];return[{k,ins,L}];});
if(isMainThread&&process.argv[1]===fileURLToPath(import.meta.url)){
 // The shape of the tree: every link leads back, nothing is a dead end, and every level can be reached from every other.
 assert.equal(KEYS.length,63);for(const k of KEYS){assert.ok(LEVELS[k].links.length>=3,k+' has at least three doors');for(const j of LEVELS[k].links)if(LEVELS[j])assert.ok(LEVELS[j].links.includes(k),`${k} and ${j} link both ways`);}
 const next=k=>LEVELS[k]?LEVELS[k].links:[OLD[k].next];for(const a of[...KEYS,...Object.keys(OLD)]){const seen=new Set([a]),q=[a];while(q.length)for(const b of next(q.pop()))if(!seen.has(b)){seen.add(b);q.push(b);}assert.equal(seen.size,66,a+' reaches every level');}
 // Doors: a new place first, then its sublevels, then out of order. Wandering the whole world never runs out of doors.
 for(const k of SUBKEYS){assert.ok(KEYS.includes(base(k))||OLD[base(k)]);assert.ok(LEVELS[k].talk.length>1&&LEVELS[k].end&&LEVELS[k].shut);}
 for(const k of[...KEYS,...Object.keys(OLD)])assert.ok(SUBKEYS.some(s=>base(s)===k),k+' has a sublevel');
 {const m=buildLevel('freight');for(const c of m.rooms)assert.ok(R3.pushes(c,c.in,c.crates)?.length,'crate room '+(c.n+1)+' can be finished');const s=buildLevel('stacks');for(let i=1;i<=40;i++){const z=R3.stackPuzzle(s,M.rng(i));assert.ok(z&&z.n>=6&&R3.stackSafe(s.segs,z.cr,z.s),'shelf puzzle '+i);}for(const q of R3.QUIZ){assert.equal(new Set(q).size,5);}}
 // Ice rooms: from every square a slide can end on, the lever can still be reached. Mine: every crystal can be reached from every stretch of track.
 {const m=buildLevel('ice'),q=buildLevel('mine');for(const c of m.rooms){const seen=new Set(),todo=[c.in];while(todo.length){const a=todo.pop();if(seen.has(a.join()))continue;seen.add(a.join());assert.ok(R4.icePath(c.rows,a),'ice room '+(c.n+1)+' from '+a);for(let d=0;d<4;d++)todo.push(R4.slide(c.rows,a,d));}assert.ok(R4.icePath(c.rows,c.in).length>=5);}
  const E=Object.values(q.edges);assert.equal(E.filter(e=>e.ore!==undefined).length,7);for(const e of E)for(const o of E)if(o.ore!==undefined&&o!==e)assert.ok(R4.trackTo(q,e,n=>n===o),'track to '+o.k);}
 {const R=M.rng(5),maps={};let steps=0;for(let run=0;run<3;run++){const been=new Set(['level','store','works']);let at='elec',from='works',swaps=0;for(let i=0;i<260;i++){been.add(at);const K=OLD[base(at)]?at:base(at),m=maps[K]??=buildLevel(K),g=Object.assign(Object.create(Wild.prototype),{map:m,rand:R,rule:RULES[at],talk(){},reset(){this.opened=new Set();}});m.name=at;g.come(from,false,been);
   const open=m.ways.filter(w=>w.go);assert.ok(open.length,at+' has a door that works');for(const w of m.ways){assert.equal(w.shut.off,!!w.go);assert.equal(w.sign.t,'to_'+base(w.go||w.to));if(w.swap){swaps++;assert.notEqual(base(w.go),base(at));}else if(w.go===w.to)assert.ok(!been.has(w.go));else if(w.go){assert.equal(base(w.go),w.to);assert.ok(been.has(w.to)&&!been.has(w.go));}else assert.ok(been.has(w.to));}
   assert.ok(m.ways.filter(w=>w.swap).length<=2);m.name=K;from=at;at=open[Math.floor(R()*open.length)].go;steps++;}assert.ok(swaps>0);assert.ok([...KEYS,...SUBKEYS].every(k=>been.has(k)),'a long walk finds every level and sublevel');}console.log('Doors:',steps,'trips between levels, never stuck.');}
 // Shadows can always be put right, seating lists have one answer, and a jump from every trampoline reaches the next.
 for(const M_ of R6.LINKED){const n=M_.length,seen=new Set(['0'.repeat(n)]),q=[Array(n).fill(0)];while(q.length){const a=q.pop();for(const d of M_){const b=a.map((v,i)=>(v+d[i])%8);if(!seen.has(b.join(''))){seen.add(b.join(''));q.push(b);}}}assert.equal(seen.size,8**n);}
 for(const n of[4,5,6])for(let i=1;i<60;i++){const q=R6.seating(n,M.rng(i));assert.equal(q.only,1);assert.ok(q.clues.length<=9&&q.clues.every(c=>R6.holds(c,q.sol,n)));}
 for(const q of R7.COATS){const l=R7.stroke(q);assert.ok(l&&l.length===R7.coatFree(q).length&&new Set(l).size===l.length,'a floor that can be painted');}
 for(const[w,s]of R7.CLUES){assert.ok([...w].every(c=>R7.KEYS7[c])&&w.length<=7,w);assert.ok(s.length<60);}
 for(const l of R7.LANES)for(let i=1;i<40;i++){const p=R7.recall(l,M.rng(i));assert.equal(new Set(p).size,p.length);assert.ok(p[0]<l.n&&p.at(-1)>=l.n*(l.m-1));for(let j=1;j<p.length;j++)assert.ok([1,l.n].includes(Math.abs(p[j]-p[j-1])));}
 for(const d of R7.DIALS)assert.ok(R7.NEEDLES.every((n,i)=>(n[1]<60)!==(R7.NEEDLES[d][1]<60)||R7.shadeWay(i,d)),'shadows reach every dial');
 for(let e=-.4;e<.4;e+=.01)assert.equal(R7.swing(e)>=0,Math.abs(e)<=R7.WINDOW);
 for(const l of R6.PADS)l.forEach((q,i)=>{const n=l[i+1];if(n&&!(q[1]>38&&n[1]<38))assert.ok(Math.hypot(q[0]-n[0],q[1]-n[1])<4.9,'trampoline '+i);});
 // A clue always leaves exactly one door.
 for(let n=1;n<=24;n++)for(let s=1;s<30;s++){const c=clue(n,M.rng(s*31+n));assert.deepEqual(c.left,[n]);assert.ok(c.text.length<=5);}
 const only=process.argv[2]?.split(','),L=jobs.filter(j=>!only||only.includes(j.k)).flatMap(j=>[...j.ins.keys(),'end'].map(part=>({...j,part}))),loud=!!only,all=[];let q=0;
 await Promise.all(Array.from({length:Math.min(Math.max(2,cpus().length-3),L.length)},()=>new Promise((done,no)=>{const w=new Worker(new URL(import.meta.url),{workerData:1});const give=()=>{if(q<L.length)w.postMessage(L[q++]);else w.terminate().then(done);};w.on('message',r=>{all.push(...r);give();});w.on('error',no);give();})));
 const bad=all.filter(r=>!r.ok);for(const k of[...KEYS,...SUBKEYS]){const r=all.filter(r=>r.k===k&&!r.careless);if(!r.length)continue;const done=r.filter(x=>!x.wonBefore);const c=all.filter(x=>x.k===k&&x.careless);console.log(k.padEnd(7),'runs',String(r.length).padStart(2),'mins',Math.min(...done.map(x=>x.mins)),'-',Math.max(...done.map(x=>x.mins)),'| meetings',done.map(x=>x.meets.length).join(),'| caught',r.reduce((a,x)=>a+x.hits,0),'careless',c.map(x=>x.hits+x.shock).join(),'| faints',r.reduce((a,x)=>a+x.falls,0));}
 for(const r of bad.slice(0,30))console.log('FAIL',JSON.stringify(r));assert.equal(bad.length,0,'every run gets out');console.log('Tree of levels:',all.length,'runs, all out.');
}else if(!isMainThread&&workerData===1){const made={};parentPort.on('message',j=>{const[m,nav,keep]=made[j.k]??=(()=>{const m=buildLevel(j.k),nav=M.buildNav(m);return[m,nav,{ok:nav.ok.slice(),g:m.g.slice(),pool:m.pool?.slice()}];})(),out=[];
 const run=(f,t,s,o)=>{nav.ok.set(keep.ok);m.g.set(keep.g);if(m.pool)m.pool.set(keep.pool);for(const q of m.gates)q.cells=null;try{out.push({...play(j.k,f,t,s,{map:m,nav,...o}),careless:!!o?.careless,wonBefore:!!o?.won});}catch(e){out.push({k:j.k,from:f,to:t,seed:s,ok:false,why:e.stack.split('\n').slice(0,3).join(' | '),meets:[],hits:0,falls:0,shock:0,mins:0});}};
 // Every way in paired with a different way out, then again after the level is done, then a careless player who ignores every rule.
 j.ins.forEach((f,i)=>{if(i!==j.part)return;const o=j.L.filter(t=>t!==f);run(f,o[i%o.length],i+1);for(const t of j.L)run(f,t,i+40,{won:true});});if(j.part==='end'){j.L.forEach((t,i)=>run(j.ins[(i+1)%j.ins.length],t,i+20));run(j.ins[0],j.L[1],7,{careless:true});run(j.ins[1],j.L[0],8,{careless:true});}parentPort.postMessage(out);});}
export {M,RULES,JUGS,crowPuzzle,prices,pours,MINIS,Mini,KEYS,buildLevel};
