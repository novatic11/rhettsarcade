// What each finished Playtest game needs in the main library. scripts/release/release.mjs puts it all in place.
// "after" is the game it follows in the library. Playtest games stay out of public files until then.
export const RELEASES={
 'backrooms-for-survival':{
  after:'backrooms-for-science',needs:'js/endings.js',color:'#e0c45c',accent:'#ffb35c',tint:'#e0c45c',
  description:'October 1991. You work at the Halvard Institute, with a few small jobs to do and a strange compass from Dr. Voss. Then you end up in Level 0. Shut down three breakers, find the wall that forgot it is solid, and keep going down. Past Level 2 the way splits into a tree of 63 more levels, from a red hotel and flooded pools to a runaway mine cart, a museum full of lasers, a haunted house where you are the ghost and the moon. Go back somewhere you have been and you may fall into one of 137 sublevels. Every creature has one rule you need to learn. There are three endings to find, and finding one unlocks Level Replay.',
  info:{session:'20+ min',
   features:['Get through Levels 0, 1 and 2, then find your own way through a tree of 63 more levels, each with a different task.','Find three endings. Any of them unlocks Level Replay.','Go back somewhere you have been to fall into one of 137 sublevels.','Learn the one rule of every creature. If one grabs you, you wake up at your last safe spot.'],
   controls:['WASD to move, mouse to look. Hold Shift to run, C to crouch and Space to jump.','E or click to use things. Some you hold.','F is the flashlight, Q points the compass at another way out and Esc pauses.']},
  previewAlt:'Backrooms: For Survival gameplay: wading through endless flooded, blue-tiled pools with a flashlight in hand and a compass in the corner.',
  saves:['backrooms-for-survival-tree-v1','backrooms-for-survival-settings-v1','backrooms-for-survival-prologue-v1'],
  record:` if(id==='backrooms-for-survival'){
  const won=readJSON(storage,'backrooms-for-survival-tree-v1')?.won;
  if(!Array.isArray(won)||!won.length)return null;
  const done=[...new Set(won)].filter(k=>typeof k==='string'),subs=done.filter(k=>/_\\d+$/.test(k)).length;
  return {label:'Levels finished',value:Math.min(66,done.length-subs)+' / 66',extra:Math.min(137,subs)+' of 137 sublevels finished'};
 }`,
  helpers:`const bfsv=k=>s=>list(s.obj('backrooms-for-survival-tree-v1')[k]).filter(x=>typeof x==='string');
const bfsvSeen=id=>s=>bfsv('seen')(s).includes(id);
// Sublevels are saved as the level's id and a number, like hotel_2.
// Levels 0 to 2 are left out of the level count.
const bfsvWon=sub=>s=>new Set(bfsv('won')(s).filter(k=>/_\\d+$/.test(k)===sub&&!['level','store','works'].includes(k))).size;
const bfsvEnds=s=>uniq(s.obj('backrooms-for-survival-tree-v1').ends);`,
  achievements:`  ['noclip','Out of Bounds','Reach Level 0.',20,bfsvSeen('level')],
  ['storehouse','Stock Take','Reach Level 1.',40,bfsvSeen('store')],
  ['works','Going Down','Reach Level 2.',60,bfsvSeen('works')],
  ['field-work','Field Work','Finish the task in any level from Level 3 on.',40,s=>[bfsvWon(false)(s),1]],
  ['ten','Well Travelled','Finish 10 levels from Level 3 on.',110,s=>[bfsvWon(false)(s),10]],
  ['thirty','Peer Reviewed','Finish 30 levels from Level 3 on.',230,s=>[bfsvWon(false)(s),30]],
  ['all-levels','The Whole Tree','Finish all 63 levels from Level 3 on.',450,s=>[bfsvWon(false)(s),63]],
  ['sublevel','Wrong Door','Finish a sublevel.',50,s=>[bfsvWon(true)(s),1]],
  ['sublevels-25','Déjà Vu','Finish 25 sublevels.',200,s=>[bfsvWon(true)(s),25]],
  ['all-sublevels','Nowhere Left to Fall','Finish all 137 sublevels.',450,s=>[bfsvWon(true)(s),137]],
  ['ending','This Way Out','Find an ending.',230,s=>[bfsvEnds(s),1]],
  ['two-endings','Second Opinion','Find two different endings.',300,s=>[bfsvEnds(s),2]],
  ['all-endings','Case Closed','Find all three endings.',450,s=>[bfsvEnds(s),3]]`,
  update:{title:'Backrooms: For Survival is here',summary:'Backrooms: For Survival has left Playtest and joined the main library, right after Backrooms: For Science.',
   changes:['Start work at the Halvard Institute in 1991, fall into Level 0 and keep going down.','Explore a tree of 63 levels past Level 2, each with its own task, and 137 sublevels.','Find three endings. Any of them unlocks Level Replay.','Every creature has one rule. Learn it before it learns you.','Thirteen new achievements earn Tokens.','Your Playtest progress carries over.']}
 },
 'mech-frontlines':{
  after:'backrooms-for-survival',color:'#ffb02e',accent:'#6fb8ff',tint:'#ffb067',
  controls:'WASD to move · Mouse to aim · Left click fire · Right click shoulder weapon · E, Q, R, Z, X abilities · Shift dash · Space jump · T call Mega Mech · Enter send the helicopter off · Esc pause',
  info:{session:'10–30 min',
   features:['Pilot one of 38 mechs against people with appliances for heads, up to walking fridges as tall as buildings.','Hold the front for 20 waves and four boss titans, or try five more modes on seven maps.','Spend Scrap on 12 Mega Mechs you climb inside, and swap limbs on the blueprint until the mech is your own.'],
   controls:['WASD to move, mouse to aim, left click to fire and right click for your shoulder weapon.','E, Q, R, Z and X use abilities. Shift dashes, and Space jumps. Hold Space for jets.','T calls your Mega Mech. Enter sends the supply helicopter off.']},
  previewAlt:'Mech Frontlines gameplay: a yellow mech faces the oven-headed boss Chef Broil and a line of appliance-headed enemies on a ruined street.',
  saves:['mech-frontlines-save-v1'],
  record:` if(id==='mech-frontlines'){
  const save=readJSON(storage,'mech-frontlines-save-v1');
  if(!save||!save.runs)return null;
  return {label:'Best Frontline wave',value:String(Math.max(0,...(Array.isArray(save.best)?save.best:[]).map(n))),extra:n(save.tot?.kills).toLocaleString()+' enemies destroyed'};
 }`,
  helpers:`const mech=s=>s.obj('mech-frontlines-save-v1');
const mechWave=s=>Math.max(0,...list(mech(s).best).map(num));
const mechTotal=k=>s=>num(obj(mech(s).tot)[k]);`,
  achievements:`  ['first-wave','Boots on the Ground','Clear a wave in Frontline.',20,s=>[mechWave(s),1]],
  ['chef','Kitchen Closed','Clear wave 5 in Frontline.',50,s=>[mechWave(s),5]],
  ['ten','Past Its Best Before','Clear wave 10 in Frontline.',110,s=>[mechWave(s),10]],
  ['off-the-air','Off the Air','Clear all 20 waves in Frontline.',230,s=>[mechWave(s),20]],
  ['nightmare','Power Cut','Clear wave 20 on Nightmare.',450,s=>[num(list(mech(s).best)[2]),20]],
  ['thousand','Out of Warranty','Destroy 1,000 enemies.',130,s=>[mechTotal('kills')(s),1000]],
  ['fusion','Some Assembly Required','Destroy a fusion titan.',130,s=>[mechTotal('fus')(s),1]],
  ['mega','Climb In','Own a Mega Mech.',90,s=>[uniq(obj(mech(s).own).m),1]],
  ['garage','Full Garage','Own 10 mechs.',150,s=>[uniq(obj(mech(s).own).f),10]],
  ['modes','Every Front','Clear a wave in all five other modes.',150,s=>[vals(mech(s).mb).filter(v=>num(v)>0).length,5]],
  ['medals','Decorated','Collect all 24 medals.',400,s=>[uniq(mech(s).medals),24]]`,
  update:{title:'Mech Frontlines is here',summary:'Mech Frontlines has left Playtest and joined the main library. The appliances have come alive, and they are getting bigger.',
   changes:['Pilot 38 mechs through seven ruined maps, with 20 waves, four boss titans and five more modes.','Call down one of 12 Mega Mechs and climb inside.','Swap heads, arms, legs and more on the blueprint to build a mech nobody else has.','Eleven new achievements earn Tokens.','Your Playtest progress carries over.']}
 }
};
