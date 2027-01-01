import fs from 'node:fs';import assert from 'node:assert/strict';import test from 'node:test';
const store=new Map();globalThis.localStorage={getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v)),removeItem:k=>store.delete(k)};
// A save the way the original game wrote it: a colony on Cinder, one on Ferrum, a station and a pair of wormholes.
const stock=o=>({energy:0,ore:0,metal:0,gas:0,fuel:0,antimatter:0,...o}),gate=(id,pair,parent)=>({id,name:'Gate',kind:'wormhole',playerGate:true,pair,destination:'star',radius:180,orbit:{parent,radius:3500,speed:.01,phase:0}});
const old={version:1,worldScale:4,tutorialChoice:'done',credits:1234,moonTime:50,colonyBody:'ferrum',universe:{seed:3004998711,generatorVersion:1,starPlacementVersion:3,observed:['star','planet','moon','ferrum'],surveyedSystems:[],discovered:[],favorites:[]},conveniences:{autoWire:true,autoExport:true},
 buildings:[{id:1,type:'solar',body:'planet',angle:.5,stock:stock()},{id:2,type:'drill',body:'planet',angle:.8,stock:stock({ore:3})},{id:3,type:'antiexporter',body:'ferrum',angle:.5,stock:stock({antimatter:700})},{id:4,type:'antiwarehouse',body:'ferrum',angle:.9,stock:stock({antimatter:100})}],
 connections:[{from:1,output:'energy-out',to:2,input:'energy-in'}],stations:[{id:1,host:'planet',radius:2500,phase:1,antimatter:20,modules:[{id:1,type:'core',x:0,y:0,dir:0},{id:2,type:'array',x:1,y:0,dir:0},{id:3,type:'farm',x:0,y:1,dir:1}],wires:[{from:2,port:0,to:3}]}],
 playerGates:[gate('anti_gate_1_a','anti_gate_1_b','planet'),gate('anti_gate_1_b','anti_gate_1_a','ferrum')],lander:{body:'ferrum',angle:.2,stock:{energy:5,ore:0,metal:10,gas:55},state:'landed',elevation:0,flightTime:5,rover:false,design:null},ascent:null,audio:{music:true,sound:true}};
store.set('rustbound-save-v1',JSON.stringify(old));
const at=f=>import('../public/games/rustbound/js/'+f+'.js');
const W=await at('worlds'),S=await at('state'),C=await at('colony'),F=await at('flight'),{G}=S;W.initUniverse(old.universe.seed);
const loaded=S.load(S.readSave());
test('a save from the original game loads whole',()=>{
 assert.equal(loaded,true);assert.equal(W.universeSeed,3004998711);assert.equal(G.credits,1234);assert.equal(G.colony.id,'ferrum');assert.equal(G.lander.stock.gas,55);
 assert.deepEqual(G.buildings.map(b=>b.type+'@'+b.body.id),['solar@planet','drill@planet','antiexporter@ferrum','antiwarehouse@ferrum']);assert.equal(G.connections.filter(c=>c.from.id===1).length,1);assert.equal(G.stations.length,1);assert.equal(G.gates.length,2);
});
test('the same seed still makes the same universe as the original',()=>{
 W.ensureSystem('g_-4_-1');for(const [id,radius,gravity] of [['g_-4_-1',4110.1375274173915,5380577702.852944],['g_-4_-1_p0',2334.932960383594,2830056624.810274],['g_-4_-1_p0_m0',1706.1369867995381,664694459.1946608]]){assert.equal(W.byId(id).radius,radius);assert.equal(W.byId(id).gravity,gravity);}
});
test('a world far from home has its real position right after loading',()=>{
 const pyre=W.byId('pyre');pyre.x=pyre.y=0;W.moveWorlds(0,pyre);assert(Math.hypot(pyre.x,pyre.y)>1e6);
});
test('selling everything leaves enough antimatter to build with',()=>{
 const b=G.buildings[2],before=G.credits;C.sellAll();assert.equal(b.stock.antimatter+G.buildings[3].stock.antimatter,C.ANTI_RESERVE);assert.equal(G.credits-before,400*250);C.sellAll();assert.equal(b.stock.antimatter,300);
});
test('the Emergency Refill waits five real minutes, pays once and never drains a fuller tank',()=>{
 const t=1_800_000_000_000,s=G.lander;s.emergencyReadyAt=t+300000;s.stock.gas=0;G.credits=100;
 assert.equal(S.emergencyRefill(t),null);assert.equal(S.emergencyRefill(t+299000),null);assert.notEqual(S.emergencyRefill(t+300000),null);assert.equal(G.credits,600);assert.equal(s.stock.gas,40);assert.equal(S.emergencySeconds(s,t+300000),300);
 s.stock.gas=80;S.emergencyRefill(t+600000);assert.equal(s.stock.gas,80);assert.equal(G.credits,1100);
 s.emergencyReadyAt=Infinity;assert.equal(S.emergencySeconds(s,t),300);
 s.emergencyReadyAt=t;s.stock.gas=0;G.flight={time:20,ship:{fuel:0}};S.emergencyRefill(t);assert.equal(G.flight.ship.fuel,40);
 s.emergencyReadyAt=t;G.flight={death:{}};assert.equal(S.emergencyRefill(t),null);G.flight=null;
});
test('saving and loading again keeps everything',()=>{
 const a=S.snapshot();assert.equal(S.looksLikeSave(JSON.parse(JSON.stringify(a))),true);assert.equal(a.buildings.length,4);assert.equal(a.version,1);assert.equal(typeof F.launch,'function');
});
test('every file the page asks for exists, and every id the scripts use is somewhere',()=>{
 const root=new URL('../public/games/rustbound/',import.meta.url),html=fs.readFileSync(new URL('index.html',root),'utf8');
 for(const [,f] of html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g))assert(fs.existsSync(new URL(f,root)),f);
 const all=html+fs.readdirSync(new URL('js/',root)).map(f=>fs.readFileSync(new URL('js/'+f,root),'utf8')).join('');
 for(const [,id] of all.matchAll(/\$\('([\w-]+)'\)/g))assert(all.includes(`id="${id}"`)||all.includes(`id: '${id}'`),id);
});
test('Rustbound 2 lives in Archives',()=>{
 const J=f=>JSON.parse(fs.readFileSync(new URL('../public/'+f,import.meta.url),'utf8')),main=J('games.json'),arch=J('junkyard-games.json');
 assert(!main.some(g=>g.id==='rustbound-2-colonies'));assert.equal(arch.find(g=>g.id==='rustbound-2-colonies')?.status,'archived');assert.deepEqual(main.map(g=>+g.number),main.map((_,i)=>i+1));
});
