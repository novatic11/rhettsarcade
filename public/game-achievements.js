// Per-game achievements. Each one reads the game's own save, so nothing new has to be tracked.
// Rows: [slug, title, description, tokens, test]. Harder achievements pay more Tokens (and half as much XP). A test returns true/false, or [current, target].
// Ids are "g:<gameId>:<slug>" and must never change: rewards are paid once per id.
const obj=v=>v&&typeof v==='object'&&!Array.isArray(v)?v:{};
const list=v=>Array.isArray(v)?v:[];
// Only real numbers count, so a malformed save can never invent progress.
const num=v=>typeof v==='number'&&Number.isFinite(v)?Math.max(0,Math.min(1e13,v)):0;
const vals=v=>Array.isArray(v)?v:Object.values(obj(v));
const uniq=v=>new Set(list(v).filter(x=>typeof x==='string'&&x)).size;
const truthy=v=>vals(v).filter(x=>x!==null&&x!==undefined&&x!==false&&x!==0).length;

/** Reads saves for the tests. `storage` is localStorage or a stand-in with getItem. */
export function saveReader(storage){
 const raw=key=>{try{return storage.getItem(key);}catch{return null;}};
 const json=key=>{try{const v=raw(key);return v===null?null:JSON.parse(v);}catch{return null;}};
 return {
  raw,json,obj:key=>obj(json(key)),list:key=>list(json(key)),num:key=>{const v=raw(key);return v!==null&&/^\d{1,12}(\.\d+)?$/.test(v)?num(Number(v)):0;},
  forge(){try{const s=raw('stellar-forge-save')||'';if(!s||s.length>4e6)return {};return obj(JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(s.replace(/^SF1-/,'').replaceAll('-','')),c=>c.charCodeAt(0)))));}catch{return {};}}
 };
}

const SO2='square-off-2-save-v1',DVD='ducks-vs-dogs-save-v1',DVD2='ducks-vs-dogs-2-save-v1',MSP='meridian_space_program_v1';
const SO1='square-off-save-v1',so1=s=>s.obj(SO1),so1Best=(s,id)=>num(obj(so1(s).best)[id]),so1Feat=k=>s=>list(so1(s).feats).includes(k);
const so2=s=>obj(s.obj(SO2).records),mp2=(k,goal)=>s=>[num(obj(so2(s).mp)[k]),goal],feat=k=>s=>list(so2(s).feats).includes(k);
const br=(s,k)=>s.json('l0ns_'+k),brAch=k=>s=>!!obj(br(s,'ach'))[k];
const forgeAch=id=>s=>list(s.forge().ac).includes(id);
const dvd2Clears=(s,test=()=>true)=>Object.entries(obj(s.obj(DVD2).cleared)).filter(([id,r])=>/^[1-6]-[1-8]$/.test(id)&&num(obj(r).clears)>0&&test(id)).length;
const proto=(game,field)=>s=>num(s.obj(game+'-prototype-v1')[field]);
const stars=(game,field)=>s=>vals(s.obj(game+'-prototype-v1')[field]).map(num);
const swy=s=>obj(s.json('switchyard-stats-v1'));
const sqProgress=s=>obj(s.obj('squircle-siege-v1').progress);
const frontier=s=>obj(s.obj('frontier-save-v1').colony);
const rb2c=s=>obj(s.obj('rustbound2-colonies-save-v1').state);
const rb2cStat=k=>s=>num(obj(rb2c(s).stats)[k]);
const rb2cMade=k=>s=>num(obj(obj(rb2c(s).stats).produced)[k]);
const rb2cWorlds=k=>s=>vals(rb2c(s).worlds).filter(w=>obj(w)[k]===true).length;
const sf2=s=>s.obj('stellar-forge-2-save-v1');
const sf2Stat=k=>s=>num(obj(sf2(s).stats)[k]);
// Worlds and levels can reset with a new galaxy, so these read the trophies, which never do.
const sf2Trophy=id=>s=>list(sf2(s).trophies).includes(id);
const sf2Stars=s=>Object.keys(obj(obj(sf2(s).gal).own)).length;
const bfsv=k=>s=>list(s.obj('backrooms-for-survival-tree-v1')[k]).filter(x=>typeof x==='string');
const bfsvSeen=id=>s=>bfsv('seen')(s).includes(id);
// Sublevels are saved as the level's id and a number, like hotel_2.
// Levels 0 to 2 are left out of the level count.
const bfsvWon=sub=>s=>new Set(bfsv('won')(s).filter(k=>/_\d+$/.test(k)===sub&&!['level','store','works'].includes(k))).size;
const bfsvEnds=s=>uniq(s.obj('backrooms-for-survival-tree-v1').ends);
// Boarded Up keeps only the best wave and its kills for each place.
const boarded=s=>['market','station','yard','motel','ward','farm'].map(k=>obj(obj(s.obj('boarded-up-save-v1').maps)[k]));
const boardedWave=s=>Math.max(0,...boarded(s).map(m=>num(m.wave)));
const mech=s=>s.obj('mech-frontlines-save-v1');
const mechWave=s=>Math.max(0,...list(mech(s).best).map(num));
const mechTotal=k=>s=>num(obj(mech(s).tot)[k]);
const dd=s=>s.obj('devolvingDesktop1');
// Rounds finished in the run being played, or in any run on the score list.
const ddRounds=s=>Math.max(0,num(obj(dd(s).run).round)-1,...list(dd(s).scores).map(obj).map(r=>r.win===true?10:num(r.round)-1));
const ddMet=s=>truthy(obj(dd(s).seen));
// Winning on a harder setting counts for the easier ones too.
const ddWon=from=>s=>['easy','normal','hard','insane','nightmare'].slice(from).some(k=>num(obj(dd(s).wins)[k])>0);
const uc2=s=>s.obj('undercroft2-save-v1');
const UC2_CHARS=['lampwright','tinker','penitent','thief'];
const UC2_WARDENS=['choir','bishop','astrolabe','bloom','saint','digger','siren','carillon','mothqueen','abbot','rival'];

// Guanlong Rush banks run records alongside the closet. Older saves still have distance and skin IDs.
const rushRecord=key=>s=>num(obj(s.obj('guanlongCloset').records)[key]);
const rushDistance=s=>Math.max(s.num('guanlongBest'),rushRecord('distance')(s));
const rushSkins=s=>new Set(list(s.obj('guanlongCloset').owned).filter(id=>Number.isInteger(id)&&id>=1&&id<=18)).size;

const kits2=s=>uniq(obj(s.obj(SO2).unlocks).kits),rush2=s=>num(obj(so2(s).rush).clears);
const mspDone=id=>s=>obj(obj(s.obj(MSP).missions).done)[id]===true;
const mspFlags=s=>list(s.obj(MSP).flags).map(f=>obj(f).body).filter(b=>typeof b==='string');
// Slide Between saves a winning time per course and rival, like 12:hard.
const slideWins=diff=>s=>Object.entries(s.obj('sb.best')).filter(([k,v])=>k.endsWith(':'+diff)&&num(v)>0).length;
const slideSweep=s=>{const by={};for(const [k,v]of Object.entries(s.obj('sb.best')))if(num(v)>0)by[k.split(':')[0]]=(by[k.split(':')[0]]||0)+1;return Math.max(0,...Object.values(by));};
const neonSkins=s=>new Set(list(s.obj('neon-slip-collection-v1').owned).filter(x=>typeof x==='string'&&x&&x!=='default')).size;
const forgeNum=k=>s=>num(s.forge()[k]);
const uc2Seen=(k,not=[])=>s=>Object.entries(obj(obj(uc2(s).seen)[k])).filter(([id,v])=>v&&!not.includes(id)).length;
const spleef=k=>s=>num(s.obj('car-spleef-stats-v1')[k]),spleef3=k=>s=>num(s.obj('rhettsArcade.carSpleef3d')[k]);
const spleef3Maps=n=>s=>vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>=n).length;
const sortBest=id=>s=>num(obj(s.obj('crazysort.v1').best)[id]);
const tycoon=s=>s.obj('arcade-tycoon-prototype-v1');
const TYCOON_GAMES=['cabinet','pinball','claw','hockey','racer','skeeball','dance','drums','lightgun','coinpush','vr','bowling','simulator'];
const dvd2Trophy=id=>s=>!!obj(s.obj(DVD2).trophies)[id];
const heist=s=>s.obj('pocket-heist-prototype-v1');
const starSum=(game,field)=>s=>stars(game,field)(s).reduce((a,b)=>a+Math.min(3,b),0),threes=(game,field)=>s=>stars(game,field)(s).filter(v=>v>=3).length;
const rb1=s=>s.obj('rustbound-save-v1'),rb1Count=type=>s=>list(rb1(s).buildings).filter(b=>obj(b).type===type).length;
const rb2=s=>obj(s.obj('rustbound-2-demo-v1').campaign),rb2p=s=>obj(rb2(s).progress);
const siegeMedals=(test=()=>true)=>s=>Object.values(sqProgress(s)).flatMap(m=>Object.entries(obj(m))).filter(([k,r])=>r&&typeof r==='object'&&test(k,r)).length;
const helios=id=>s=>!!s.obj('rb2-ach-v1')[id];
const tide=s=>new Set(list(s.obj('last-tide-v1').done).filter(i=>Number.isInteger(i)&&i>=0&&i<8));
const survived=k=>s=>bfsv('won')(s).includes(k);

export const GAME_ACHIEVEMENTS={
 'guanlong-rush':[
  ['footprints','First Tracks','Run 100 m in one run.',20,s=>[rushDistance(s),100]],
  ['frost','Cold Feet','Reach Frost Pass at 300 m.',40,s=>[rushDistance(s),300]],
  ['cinder','Out of the Ice','Reach Cinder Rift at 600 m.',75,s=>[rushDistance(s),600]],
  ['lap','Full Circle','Return to Sunken Jungle at 900 m.',110,s=>[rushDistance(s),900]],
  ['endurance','Twice Around','Run 1,800 m in one run.',200,s=>[rushDistance(s),1800]],
  ['perfect','Every Last Drop','Collect every amber pickup in a single trail.',30,s=>[rushRecord('chain')(s),1]],
  ['chain','Keep the Streak','Complete five perfect trails in a row.',100,s=>[rushRecord('chain')(s),5]],
  ['sky','Clear for Takeoff','Fly through a golden sky gate.',35,s=>[rushRecord('gates')(s),1]],
  ['flight','Frequent Flyer','Fly through 25 sky gates across your runs.',120,s=>[rushRecord('gates')(s),25]],
  ['dash','Breakthrough','Smash 10 obstacles while dashing across your runs.',80,s=>[rushRecord('smashes')(s),10]],
  ['skin','New Scales','Unlock your first non-starter skin.',30,s=>[rushSkins(s),1]],
  ['collection','Full Plumage','Unlock all 18 non-starter skins.',220,s=>[rushSkins(s),18]],
  ['marathon','Third Time’s the Charm','Run 2,700 m in one run.',300,s=>[rushDistance(s),2700]],
  ['chain-ten','Not a Drop Wasted','Complete ten perfect trails in a row.',220,s=>[rushRecord('chain')(s),10]],
  ['gates-hundred','Sky High','Fly through 100 sky gates across your runs.',240,s=>[rushRecord('gates')(s),100]],
  ['smash-fifty','Wrecking Ball','Smash 50 obstacles while dashing across your runs.',150,s=>[rushRecord('smashes')(s),50]],
  ['smash-two-hundred','Unstoppable','Smash 200 obstacles while dashing across your runs.',260,s=>[rushRecord('smashes')(s),200]],
  ['skins-five','Dressing Room','Unlock five non-starter skins.',80,s=>[rushSkins(s),5]],
  ['skins-ten','Wardrobe Change','Unlock ten non-starter skins.',140,s=>[rushSkins(s),10]],
  ['savings','Amber Alert','Hold 2,500 amber at once.',90,s=>[num(s.obj('guanlongCloset').amber),2500]]
 ],
 'backrooms-for-science':[
  ['clocked-in','Clocked In','Survive your first night in Security Office 7.',25,brAch('n1')],
  ['rotation','Rotation Complete','Finish the five-night campaign on any difficulty.',120,s=>['easy','normal','hard'].some(d=>br(s,'beat_'+d)===true)],
  ['senior','Senior Researcher','Finish the campaign on Hard.',220,s=>br(s,'beat_hard')===true],
  ['game-master','Game Over, Game Master','Defeat the Game Master.',150,s=>br(s,'beat_gm')===true],
  ['party-pooper','Party Pooper','Defeat the Partyhost.',150,s=>br(s,'beat_ph')===true],
  ['all-endings','Every Way Out','See all three endings.',250,s=>{const e=obj(br(s,'endings'));return [!!e.aft||['easy','normal','hard'].some(d=>br(s,'beat_'+d)===true),!!e.gm||br(s,'story_gm')===true,!!e.ph||br(s,'story_ph')===true].filter(Boolean).length>=3;}],
  ['true-ending','The True Ending','Get the True Ending.',300,s=>br(s,'beat_brx')===true],
  ['cake','Let Them Eat Cake','Escape Level Fun with all five cake slices.',110,brAch('cakes')],
  ['errands','Errand Runner','Finish every one of the Partypooper’s errands.',130,brAch('errands')],
  ['fumes','Running on Fumes','Survive a night with less than 5% power left.',90,brAch('fumes')],
  ['sweatbox','Sweatbox','Survive night 2 or later without ever switching on the fan.',90,brAch('sweat')],
  ['wrapped','Wrapped Up','Hide from the Partygoer patrol in a gift box or wardrobe.',30,brAch('hide')],
  ['cartographer','Cartographer','Survey 90% of an expedition level.',60,brAch('map')],
  ['field-guide','Complete Field Guide','Meet all 40 entities and fill the bestiary.',400,s=>[truthy(br(s,'met')),40]],
  ['normal','Researcher','Finish the campaign on Normal.',160,s=>br(s,'beat_normal')===true],
  ['overachiever','Overachiever','Lure more specimens than your quota on an expedition.',50,brAch('over')],
  ['investment','Investment','Buy an office upgrade.',20,brAch('shop')],
  ['card-shark','Card Shark','Buy the Deck of Cards from the Partypooper.',40,brAch('deck')],
  ['hot-seat','Hot Seat','Survive a night after the office passed 90% heat.',90,brAch('hot')],
  ['heat-stroke','Heat Stroke','Pass out from the heat. Drink some water.',15,brAch('heat')],
  ['overtime','Overtime','Survive a custom night.',40,brAch('custom')],
  ['field-notes','Field Notes','Meet 20 entities.',120,s=>[truthy(br(s,'met')),20]],
  ['punch-card','Punch Card','Survive a Daily Shift.',40,brAch('daily')],
  ['seven-days','Seven-Day Streak','Survive the Daily Shift seven days in a row.',240,brAch('daily7')],
  ['endless-ten','Overtime Forever','Survive ten rounds in Endless.',180,brAch('endless10')],
  ['window-shopper','Window Shopper','Visit all 15 shops in Endless.',160,brAch('shops15')],
  ['dared','Dared and Done','Survive a shop’s challenge in Endless.',90,brAch('shopchal')],
  ['architect','Architect','Defeat a boss you built in the Boss Builder.',80,brAch('bbwin')],
  ['catalogue','The Complete Catalogue','Catalogue every entity in Continue Research and survive the finale.',420,brAch('catalogue')]
 ],
 'square-off':[
  ['first-boss','Square One','Beat your first boss round.',25,s=>[s.num('square-off-best'),1]],
  ['five','Hold the Line','Survive five boss rounds in one run on Normal or harder.',60,s=>[s.num('square-off-best'),5]],
  ['ten','Boss Rush','Survive ten boss rounds in one run on Normal or harder.',130,s=>[s.num('square-off-best'),10]],
  ['fifteen','Your Own Worst Enemy','Survive fifteen boss rounds in one run on Normal or harder.',240,s=>[s.num('square-off-best'),15]],
  ['warm-up','Warm-Up Lap','Beat three bosses in one run on Easy.',15,s=>[so1Best(s,'easy'),3]],
  ['hard-five','Hard Edges','Beat five bosses in one run on Hard.',100,s=>[so1Best(s,'hard'),5]],
  ['hard-ten','Hard Boiled','Beat ten bosses in one run on Hard.',240,s=>[so1Best(s,'hard'),10]],
  ['insane-one','Are You Sure?','Beat the first boss on Insane.',50,s=>[so1Best(s,'insane'),1]],
  ['insane-five','Certified Insane','Beat five bosses in one run on Insane.',260,s=>[so1Best(s,'insane'),5]],
  ['untouched','Not a Scratch','Beat a boss without being hit on Normal or harder.',50,so1Feat('flawless')],
  ['close-call','Close Call','Beat boss 3 or later with 10 HP or less on Normal or harder.',50,so1Feat('clutch')],
  ['quick-work','Quick Work','Beat boss 5 or later within 20 seconds on Normal or harder.',80,so1Feat('blitz')],
  ['old-reliable','Old Reliable','Beat boss 5 with only your peashooter on Normal or harder.',110,so1Feat('purist')],
  ['armory','Walking Armory','Beat a boss with six weapons on you.',80,so1Feat('arsenal')],
  ['every-weapon','Try Everything','Win with all 26 weapons across your runs.',250,s=>[uniq(so1(s).weapons),26]],
  ['fifty-bosses','Square Dealer','Beat 50 bosses in total.',100,s=>[num(so1(s).bosses),50]],
  ['challenge','Square Peg','Clear your first challenge.',40,s=>[uniq(so1(s).challenges),1]],
  ['challenge-six','Round Hole','Clear six different challenges.',130,s=>[uniq(so1(s).challenges),6]],
  ['challenge-all','Every Angle','Clear all twelve challenges.',280,s=>[uniq(so1(s).challenges),12]],
  ['hard-one','Harder Than It Looks','Beat the first boss on Hard.',30,s=>[so1Best(s,'hard'),1]],
  ['easy-ten','Easy Does It','Beat ten bosses in one run on Easy.',60,s=>[so1Best(s,'easy'),10]],
  ['twenty','Twenty Corners','Survive twenty boss rounds in one run on Normal or harder.',330,s=>[s.num('square-off-best'),20]],
  ['insane-ten','Completely Unhinged','Beat ten bosses in one run on Insane.',420,s=>[so1Best(s,'insane'),10]],
  ['ten-weapons','Weapons Tester','Win with ten different weapons across your runs.',90,s=>[uniq(so1(s).weapons),10]],
  ['two-hundred-bosses','Boss Recycling','Beat 200 bosses in total.',240,s=>[num(so1(s).bosses),200]],
  ['one-and-done','One and Done','Clear the One and Done challenge.',150,s=>list(so1(s).challenges).includes('oneanddone')],
  ['lights-out','Lights Out','Clear the Lights Out challenge.',110,s=>list(so1(s).challenges).includes('lightsout')]
 ],
 'square-off-2':[
  ['champion','Champion of the Square','Win a standard run.',150,s=>[num(so2(s).standardWins),1]],
  ['untouchable','Untouchable','Beat a boss without taking a single hit.',120,feat('flawless')],
  ['no-dash','Stand Your Ground','Beat a boss without dashing once.',60,feat('nodash')],
  ['blitz','Blitz','Beat a boss in under 20 seconds.',110,feat('speedrun')],
  ['thread','By a Thread','Win a round with 10 HP or less.',50,feat('clutch')],
  ['six-guns','Six-Gun Salute','Win a round with six weapons on your ship.',90,feat('sixguns')],
  ['sponge','Damage Sponge','Erase 300 enemy bullets in one run.',100,feat('sponge')],
  ['humble','Humble Beginnings','Lose in the very first round. It happens to everyone.',15,feat('knockout')],
  ['glitch','Glitch in the System','Find the hidden character.',300,feat('glitch')],
  ['modules','Spare Parts','Shoot 25 weapon modules off bosses.',70,s=>[num(so2(s).modulesBroken),25]],
  ['challenge','Challenge Accepted','Win a run with a challenge modifier on.',140,s=>[num(so2(s).challengeWins),1]],
  ['trials','Trial by Fire','Complete three trials.',200,s=>[uniq(so2(s).trials),3]],
  ['roster','Full Roster','Play runs as ten different characters.',120,s=>[uniq(so2(s).charsUsed),10]],
  ['endless','Endless Nightmare','Reach round 11 in Endless.',300,s=>[num(so2(s).endlessBest),11]],
  ['mp-first','Player Two','Play a multiplayer match with a friend.',40,mp2('matches',1)],
  ['mp-coop','Dynamic Duo','Beat all ten rounds of Co-Op.',250,mp2('coopWins',1)],
  ['mp-revive','On Your Feet','Revive your partner ten times in Co-Op.',120,mp2('revives',10)],
  ['mp-versus','Squared Up','Win a Versus match.',100,mp2('versusWins',1)],
  ['mp-shutout','Five Nothing','Win a Versus match without giving up a point.',200,mp2('versusShutouts',1)],
  ['mp-square','Boss Slayer','Win Be the Boss as Square.',150,mp2('squareWins',1)],
  ['mp-boss','Final Boss','Win Be the Boss as the boss.',150,mp2('bossWins',1)],
  ['mp-reign','Reign of Terror','Win 25 rounds as the boss in Be the Boss.',220,mp2('bossRounds',25)],
  ['five-wins','Encore','Win five standard runs.',220,s=>[num(so2(s).standardWins),5]],
  ['fifteen-wins','Standing Ovation','Win fifteen standard runs.',350,s=>[num(so2(s).standardWins),15]],
  ['fast-win','Speed Runner','Win a standard run with less than eight minutes of fighting.',200,s=>num(so2(s).fastestWin)>0&&num(so2(s).fastestWin)<480],
  ['fifty-bosses','Boss Collector','Beat 50 bosses.',90,s=>[num(so2(s).bossesBeaten),50]],
  ['many-bosses','Boss Extinction','Beat 250 bosses.',260,s=>[num(so2(s).bossesBeaten),250]],
  ['modules-hundred','Scrapyard','Shoot 100 weapon modules off bosses.',180,s=>[num(so2(s).modulesBroken),100]],
  ['rush-five','Rush Hour','Beat five rivals in one Boss Rush.',90,s=>[num(obj(obj(so2(s).rush).best).n),5]],
  ['rush-clear','Nobody Left to Fight','Clear Boss Rush.',340,s=>[rush2(s),1]],
  ['daily','Beat the Clock In','Beat the target score in a Daily Run.',90,s=>[num(so2(s).dailyWins),1]],
  ['daily-ten','Daily Habit','Beat the target score in ten Daily Runs.',240,s=>[num(so2(s).dailyWins),10]],
  ['trials-ten','Trial Lawyer','Complete ten trials.',280,s=>[uniq(so2(s).trials),10]],
  ['trials-all','Supreme Court','Complete twenty trials.',420,s=>[uniq(so2(s).trials),20]],
  ['kits-fifteen','New Faces','Unlock 15 characters.',110,s=>[kits2(s),15]],
  ['kits-thirty','Cast of Thousands','Unlock 30 characters.',300,s=>[kits2(s),30]],
  ['roster-all','Try Everyone','Play runs as 25 different characters.',220,s=>[uniq(so2(s).charsUsed),25]]
 ],
 'meridian-space-program':[
  ['liftoff','Liftoff','Launch your first rocket.',25,s=>[num(obj(s.obj(MSP).stats).launches),1]],
  ['home','Welcome Home','Bring a vessel home safely.',60,s=>[num(obj(s.obj(MSP).stats).recovered),1]],
  ['spacewalk','One Small Step','Take a spacewalk.',110,s=>[list(s.obj(MSP).crew).reduce((t,c)=>t+num(obj(c).evas),0),1]],
  ['missions','Mission Control','Complete five missions.',140,s=>[truthy(obj(s.obj(MSP).missions).done),5]],
  ['designs','On the Drawing Board','Save three rocket designs.',40,s=>[vals(s.obj(MSP).designs).filter(v=>v&&typeof v==='object'&&Object.keys(v).length).length,3]],
  ['tech','Better Ways to Fly','Research ten technologies.',130,s=>[Object.entries(obj(s.obj(MSP).tech)).filter(([id,v])=>id!=='start'&&v===true).length,10]],
  ['science','Research Department','Bring home 1,000 science.',120,s=>[num(s.obj(MSP).totalScience),1000]],
  ['questions','A Universe of Questions','Bring home 10,000 science.',400,s=>[num(s.obj(MSP).totalScience),10000]],
  ['orbit','Round and Round','Complete the Orbit mission.',80,mspDone('m_orbit')],
  ['moon','The Eagle’s Cousin','Complete the Moon Landing mission.',150,mspDone('m_moonLand')],
  ['footprints','Footprints','Put astronauts on the Moon and complete Footprints.',220,mspDone('m_moonCrew')],
  ['docking','Mind the Gap','Complete the Rendezvous mission.',140,mspDone('m_dock')],
  ['mars','Red Dust','Land on Mars and complete Red Dust.',240,mspDone('m_marsLand')],
  ['saturn','Lord of the Rings','Complete the mission to Saturn.',280,mspDone('m_saturn')],
  ['pluto','Heart Landing','Land on Pluto and complete Heart Landing.',380,mspDone('m_plutoLand')],
  ['flag','Stake Your Claim','Plant a flag on another world.',120,s=>[mspFlags(s).length,1]],
  ['flags','Five Flags','Plant flags on five different worlds.',300,s=>[new Set(mspFlags(s)).size,5]],
  ['launches','Frequent Launcher','Launch 50 rockets.',130,s=>[num(obj(s.obj(MSP).stats).launches),50]],
  ['recovered','Reduce, Reuse, Recover','Bring 25 vessels home safely.',180,s=>[num(obj(s.obj(MSP).stats).recovered),25]],
  ['lost','Rapid Unscheduled Disassembly','Lose a vessel. Every space program has.',15,s=>[num(obj(s.obj(MSP).stats).lost),1]],
  ['missions-twenty','Flight Director','Complete 20 missions.',320,s=>[truthy(obj(s.obj(MSP).missions).done),20]],
  ['tech-twenty','Rocket Scientist','Research 20 technologies.',280,s=>[Object.entries(obj(s.obj(MSP).tech)).filter(([id,v])=>id!=='start'&&v===true).length,20]]
 ],
 'slide-between':[
  ['first','Between the Doors','Set a winning time on any course.',25,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,1]],
  ['ten','Door to Door','Set winning times on ten courses.',90,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,10]],
  ['fifty','Well Travelled','Set winning times on fifty courses.',200,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,50]],
  ['all','Every Door Opened','Set winning times on all 99 courses.',500,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,99]],
  ['hard','Hard Landing','Win a race against the Hard robot.',60,s=>[slideWins('hard')(s),1]],
  ['hard-ten','Shortcut Specialist','Win on ten courses against the Hard robot.',160,s=>[slideWins('hard')(s),10]],
  ['hard-thirty','No Railings','Win on thirty courses against the Hard robot.',320,s=>[slideWins('hard')(s),30]],
  ['smart','Outsmarted','Beat the Intelligent robot.',90,s=>[slideWins('intelligent')(s),1]],
  ['smart-ten','Artificial Intelligence','Win on ten courses against the Intelligent robot.',250,s=>[slideWins('intelligent')(s),10]],
  ['normal-twenty-five','Slide Regular','Win on 25 courses against the Normal robot.',150,s=>[slideWins('normal')(s),25]],
  ['sweep','Clean Sweep','Win the same course on all four difficulties.',180,s=>[slideSweep(s),4]]
 ],
 'neon-slip':[
  ['podium','On the Podium','Earn your first medal.',35,s=>s.list('neon-slip-medals').some(Boolean)],
  [180,'Gold Standard','Earn all three medals.',180,s=>[s.list('neon-slip-medals').filter(Boolean).length,3]],
  ['dressed','Dressed to Slip','Unlock three skins from the shop.',40,s=>[uniq(s.obj('neon-slip-collection-v1').owned),3]],
  ['closet','Neon Wardrobe','Unlock ten skins from the shop.',120,s=>[uniq(s.obj('neon-slip-collection-v1').owned),10]],
  ['classic','Old School','Set a score in Classic mode.',30,s=>s.num('neon-slip-classic-best')>0],
  ['first-250','Slipstream','Score 250 in one run.',25,s=>[s.num('neon-slip-best'),250]],
  ['thousand','Four Figures','Score 1,000 in one run.',90,s=>[s.num('neon-slip-best'),1000]],
  ['three-thousand','Neon Legend','Score 3,000 in one run.',260,s=>[s.num('neon-slip-best'),3000]],
  ['classic-500','Retro Reflexes','Score 500 in Classic mode.',100,s=>[s.num('neon-slip-classic-best'),500]],
  ['runs-25','One More Run','Finish 25 runs.',50,s=>[num(s.obj('neon-slip-collection-v1').runs),25]],
  ['runs-150','Can’t Stop Slipping','Finish 150 runs.',170,s=>[num(s.obj('neon-slip-collection-v1').runs),150]],
  ['skins-25','Showroom','Unlock 25 skins from the shop.',240,s=>[neonSkins(s),25]],
  ['savings','Piggy Bank','Hold 1,000 coins at once.',60,s=>[num(s.obj('neon-slip-collection-v1').coins),1000]]
 ],
 'stellar-forge':[
  ['contact','First Contact','Make first contact in Stellar Forge.',20,forgeAch('a1')],
  ['automated','Fully Automated','Let the forge run itself.',90,forgeAch('a19')],
  ['grand-tour','Grand Tour','Visit every world on the star map.',130,forgeAch('a24')],
  ['twin-suns','Three Worlds, Two Suns','Settle all three worlds of the Vigil system.',220,forgeAch('vigil_all')],
  ['rift','A Rift in the Sky','Open the fourth wormhole.',150,forgeAch('wormhole_4')],
  ['ashes','From the Ashes','Let your star be reborn for the first time.',120,forgeAch('rebirth_1')],
  ['eternal','Eternal Return','Reach your tenth rebirth.',350,forgeAch('rebirth_10')],
  ['trillion','Trillion and Beyond','Earn a trillion credits.',400,forgeAch('a16')],
  ['clicks','Clicking Machine','Click the planet 1,000 times.',40,forgeAch('a8')],
  ['comets','Comet Chaser','Click 10 comets.',30,forgeAch('a7')],
  ['comets-hundred','Tail of a Hundred','Click 100 comets.',150,s=>[forgeNum('cc')(s),100]],
  ['golden','Golden Touch','Click 5 Golden Asteroids.',60,forgeAch('a18')],
  ['power','Max Power','Own at least one of every click upgrade.',90,forgeAch('a20')],
  ['collector','Collector','Own 10 paid cosmetic items.',110,forgeAch('a22')],
  ['hopper','Star Hopper','Travel between worlds five times.',35,forgeAch('a29')],
  ['voidmere','Heart of the Void','Earn 10 billion Stardust on Voidmere.',200,forgeAch('a28')],
  ['outpost','Binary Outpost','Build a space station on a Vigil planet.',180,forgeAch('vigil_station')],
  ['blue-star','Blue Inferno','Reach rebirth 5.',230,forgeAch('rebirth_5')],
  ['door','A Door Forever Open','Unlock the wormhole for good.',320,forgeAch('gate_permanent')],
  ['cycle','Beyond the Cycle','Reach rebirth 25.',450,forgeAch('rebirth_25')]
 ],
 'the-undercroft':[
  ['first-light','First Light','Carry your first ember out of the dark.',20,s=>[num(s.obj('undercroft-save').embers),1]],
  ['ten','Down We Go','Reach room ten.',60,s=>[num(s.obj('undercroft-save').best),10]],
  ['twenty-five','Deeper Still','Reach room twenty-five.',150,s=>[num(s.obj('undercroft-save').best),25]],
  ['fifty','Where the Light Ends','Reach room fifty.',350,s=>[num(s.obj('undercroft-save').best),50]],
  ['hoard','Ember Hoard','Hold 250 embers at once.',120,s=>[num(s.obj('undercroft-save').embers),250]],
  ['five','Mind Your Head','Reach room five.',25,s=>[num(s.obj('undercroft-save').best),5]],
  ['rival','Feeling Blue','Get past the Blue Rival and reach room sixteen.',100,s=>[num(s.obj('undercroft-save').best),16]],
  ['thirty-five','Below the Cellar','Reach room thirty-five.',230,s=>[num(s.obj('undercroft-save').best),35]],
  ['seventy-five','Bottomless','Reach room seventy-five.',450,s=>[num(s.obj('undercroft-save').best),75]],
  ['pocketful','Pocketful of Embers','Hold 50 embers at once.',40,s=>[num(s.obj('undercroft-save').embers),50]],
  ['bonfire','Bonfire','Hold 1,000 embers at once.',260,s=>[num(s.obj('undercroft-save').embers),1000]]
 ],
 'rustbound-2-colonies':[
  ['first-metal','First Metal','Refine 20 metal.',20,s=>[rb2cMade('metal')(s),20]],
  ['industry','Cinder Works','Have 25 buildings standing at once.',70,s=>[vals(rb2c(s).buildings).length,25]],
  ['liftoff','Liftoff','Launch your first rocket.',50,s=>[rb2cStat('launches')(s),1]],
  ['second-home','A Second Home','Found a colony on another world.',80,s=>[rb2cWorlds('colony')(s),2]],
  ['charted','Every Signal Found','Chart all ten worlds.',150,s=>[rb2cWorlds('discovered')(s),10]],
  ['settled','Helios Is Home','Found a colony on all ten worlds.',350,s=>[rb2cWorlds('colony')(s),10]],
  ['frequent-flyer','Rocket Regular','Launch 50 rockets.',160,s=>[rb2cStat('launches')(s),50]],
  ['tycoon','Export Empire','Earn 100,000 credits in one colony save.',200,s=>[num(rb2c(s).earned),100000]],
  ['lightning','Bottled Lightning','Make 10 antimatter.',220,s=>[rb2cMade('antimatter')(s),10]],
  ['wormhole','The Short Way Round','Build two Wormhole Gates.',300,s=>[vals(rb2c(s).stations).filter(q=>obj(q).gate).length,2]],
  ['components','Spare Parts','Make 100 components.',50,s=>[rb2cMade('components')(s),100]],
  ['circuits','Circuitry','Make 50 electronics.',100,s=>[rb2cMade('electronics')(s),50]],
  ['alloy','Forged in Fire','Make 100 alloy.',160,s=>[rb2cMade('alloy')(s),100]],
  ['metal','Heavy Metal','Refine 2,500 metal.',130,s=>[rb2cMade('metal')(s),2500]],
  ['lab','Lab Coat','Finish five research projects.',60,s=>[truthy(rb2c(s).research),5]],
  ['all-research','Nothing Left to Learn','Finish all 27 research projects.',320,s=>[truthy(rb2c(s).research),27]],
  ['trips','Supply Lines','Complete 25 supply trips.',120,s=>[rb2cStat('trips')(s),25]],
  ['station','A Star of Our Own','Put a space station in orbit.',170,s=>[vals(rb2c(s).stations).length,1]],
  ['mega-factory','Every Square Metre','Have 100 buildings standing at once.',220,s=>[vals(rb2c(s).buildings).length,100]],
  ['prospector','Curious Things','Recover five hidden finds.',140,s=>[vals(rb2c(s).worlds).reduce((n,w)=>n+truthy(obj(w).recovered),0),5]],
  ['objectives','Mission Complete','Finish every objective.',300,s=>[num(obj(rb2c(s).obj).index),21]]
 ],
 'stellar-forge-2':[
  ['first-taps','Strike While It’s Hot','Tap planets 100 times.',20,s=>[sf2Stat('taps')(s),100]],
  ['new-horizons','New Horizons','Discover a second world.',40,sf2Trophy('worlds2')],
  ['red-hot','Red Hot','Hit Overdrive 25 times.',80,s=>[sf2Stat('overs')(s),25]],
  ['golden','Golden Touch','Catch 20 golden asteroids.',120,s=>[sf2Stat('golds')(s),20]],
  ['journeyman','Journeyman','Reach forge level 20.',100,sf2Trophy('level20')],
  ['curator','Curator','Find 12 different relics.',150,s=>[Object.keys(obj(sf2(s).relics)).length,12]],
  ['new-galaxy','Let There Be Light','Begin a new galaxy.',120,s=>[num(obj(sf2(s).gal).n),1]],
  ['milky-way','Milky Way','Light 20 stars in your Galaxy.',200,s=>[sf2Stars(s),20]],
  ['every-world','Every World There Is','Discover all 13 worlds.',300,sf2Trophy('worlds13')],
  ['every-star','Every Star in the Sky','Light all 82 stars in your Galaxy.',400,s=>[sf2Stars(s),82]],
  ['crits','Sharpshooter','Land 500 critical taps.',80,sf2Trophy('crits500')],
  ['taps','Hammer Time','Tap planets 10,000 times.',150,s=>[sf2Stat('taps')(s),10000]],
  ['comets','Sky Fisher','Catch 100 comets or asteroids.',110,s=>[sf2Stat('comets')(s),100]],
  ['crystals','Geologist','Crack 100 crystals.',130,s=>[sf2Stat('crystals')(s),100]],
  ['billionaire','Billionaire','Earn a billion Stardust in one run.',70,sf2Trophy('best1000000000')],
  ['quadrillion','Quadrillionaire','Earn a quadrillion Stardust in one run.',240,sf2Trophy('best1000000000000000')],
  ['machines','Megacorp','Own 500 machines at once.',130,sf2Trophy('machines500')],
  ['station','A Home Above Home','Build an orbiting station.',80,sf2Trophy('stations1')],
  ['fleet','Perfect Constellation','Own ten stations at once.',280,sf2Trophy('stations10')],
  ['upgrades','Patent Office','Buy 300 upgrades.',180,sf2Trophy('ups300')],
  ['museum','The Whole Museum','Find all 48 relics.',380,s=>[Object.keys(obj(sf2(s).relics)).length,48]],
  ['master','Forge Master','Reach forge level 50.',260,sf2Trophy('level50')],
  ['designer','Interior Designer','Own 12 planet looks.',90,sf2Trophy('looks12')],
  ['ten-galaxies','Galactic Citizen','Begin ten new galaxies.',300,s=>[num(obj(sf2(s).gal).n),10]]
 ],
 'backrooms-for-survival':[
  ['noclip','Out of Bounds','Reach Level 0.',20,bfsvSeen('level')],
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
  ['all-endings','Case Closed','Find all three endings.',450,s=>[bfsvEnds(s),3]],
  ['hotel','Checked Out','Finish the Red Hotel.',70,survived('hotel')],
  ['pools','Dry Land','Finish the Still Pools.',70,survived('pools')],
  ['mine','End of the Line','Survive the mine cart in the Deep Line.',80,survived('mine')],
  ['lasers','Art Thief','Get through the museum full of lasers.',90,survived('laser')],
  ['ghost','You’re the Ghost','Finish the haunted house in Fright Night.',80,survived('boo')],
  ['moon','One Giant Leap Sideways','Finish the level on the moon.',80,survived('moon')],
  ['core','Meltdown Averted','Finish Critical Mass.',90,survived('core')],
  ['wander','Frequent Noclipper','Set foot in 30 different levels.',130,s=>[new Set(bfsv('seen')(s).filter(k=>!/_\d+$/.test(k))).size,30]],
  ['twenty','Field Season','Finish 20 levels from Level 3 on.',170,s=>[bfsvWon(false)(s),20]],
  ['forty-five','Tenure Track','Finish 45 levels from Level 3 on.',330,s=>[bfsvWon(false)(s),45]],
  ['sublevels-5','Mind the Step','Finish five sublevels.',90,s=>[bfsvWon(true)(s),5]],
  ['sublevels-75','Regular Trapdoor Customer','Finish 75 sublevels.',340,s=>[bfsvWon(true)(s),75]]
 ],
 'boarded-up':[
  ['first-night','Still Standing','Reach wave 3.',20,s=>[boardedWave(s),3]],
  ['five','Scrap Collector','Reach wave 5.',50,s=>[boardedWave(s),5]],
  ['boss','Something Big','Reach wave 10, where the first boss waits.',110,s=>[boardedWave(s),10]],
  ['past-the-mascot','The Show Is Over','Get past the first boss to wave 11.',150,s=>[boardedWave(s),11]],
  ['twenty','Warden on Duty','Reach wave 20.',300,s=>[boardedWave(s),20]],
  ['thirty','Howling','Reach wave 30.',450,s=>[boardedWave(s),30]],
  ['all-places','Nowhere Is Safe','Reach wave 5 in three different places.',130,s=>[boarded(s).filter(m=>num(m.wave)>=5).length,3]],
  ['hundred','Spring Cleaning','Drop 100 zombies in your best run at one place.',90,s=>[Math.max(0,...boarded(s).map(m=>num(m.kills))),100]]
 ],
 'mech-frontlines':[
  ['first-wave','Boots on the Ground','Clear a wave in Frontline.',20,s=>[mechWave(s),1]],
  ['chef','Kitchen Closed','Clear wave 5 in Frontline.',50,s=>[mechWave(s),5]],
  ['ten','Past Its Best Before','Clear wave 10 in Frontline.',110,s=>[mechWave(s),10]],
  ['off-the-air','Off the Air','Clear all 20 waves in Frontline.',230,s=>[mechWave(s),20]],
  ['nightmare','Power Cut','Clear wave 20 on Nightmare.',450,s=>[num(list(mech(s).best)[2]),20]],
  ['thousand','Out of Warranty','Destroy 1,000 enemies.',130,s=>[mechTotal('kills')(s),1000]],
  ['fusion','Some Assembly Required','Destroy a fusion titan.',130,s=>[mechTotal('fus')(s),1]],
  ['mega','Climb In','Own a Mega Mech.',90,s=>[uniq(obj(mech(s).own).m),1]],
  ['garage','Full Garage','Own 10 mechs.',150,s=>[uniq(obj(mech(s).own).f),10]],
  ['modes','Every Front','Clear a wave in all five other modes.',150,s=>[vals(mech(s).mb).filter(v=>num(v)>0).length,5]],
  ['medals','Decorated','Collect all 24 medals.',400,s=>[uniq(mech(s).medals),24]],
  ['hundred','Warranty Void','Destroy 100 enemies.',40,s=>[mechTotal('kills')(s),100]],
  ['five-thousand','Appliance Graveyard','Destroy 5,000 enemies.',270,s=>[mechTotal('kills')(s),5000]],
  ['bosses','Head Chef No More','Destroy four bosses.',90,s=>[mechTotal('bosses')(s),4]],
  ['bosses-twenty','Management Shake-Up','Destroy 20 bosses.',230,s=>[mechTotal('bosses')(s),20]],
  ['call-mega','Backup Has Arrived','Call a Mega Mech five times.',110,s=>[mechTotal('megas')(s),5]],
  ['veteran','Hardened','Clear wave 20 on Veteran.',320,s=>[num(list(mech(s).best)[1]),20]],
  ['endless','Overtime Shift','Clear wave 30 in Frontline.',330,s=>[mechWave(s),30]],
  ['hold','Loud and Clear','Clear wave 10 in Hold the Line.',140,s=>[num(obj(mech(s).mb).hold),10]],
  ['blitz','Against the Clock','Clear wave 10 in Blitz.',140,s=>[num(obj(mech(s).mb).blitz),10]],
  ['rush','Boss of Bosses','Win seven fights in Boss Rush.',240,s=>[num(obj(mech(s).mb).rush),7]],
  ['siege','Dug In','Clear wave 5 in Siege.',160,s=>[num(obj(mech(s).mb).siege),5]],
  ['clash','Clash of Giants','Clear wave 10 in Titan Clash.',200,s=>[num(obj(mech(s).mb).clash),10]],
  ['twists','Asking for Trouble','Clear wave 5 with three twists on.',150,s=>[mechTotal('tw3')(s),1]],
  ['maps','World Tour','Fight on all seven maps.',80,s=>[uniq(obj(mech(s).tot).maps),7]],
  ['arsenal','Loaded','Own all ten weapons.',200,s=>[uniq(obj(mech(s).own).w),10]],
  ['twenty-mechs','Motor Pool','Own 20 mechs.',280,s=>[uniq(obj(mech(s).own).f),20]],
  ['six-megas','Skyline','Own six Mega Mechs.',320,s=>[uniq(obj(mech(s).own).m),6]]
 ],
 'devolving-desktop':[
  ['first-round','It Is Now Safe to Continue','Finish a round.',20,s=>[ddRounds(s),1]],
  ['five-rounds','Service Pack 5','Finish round 5 in one run.',90,s=>[ddRounds(s),5]],
  ['easy','Shut Down Properly','Finish a run on any difficulty.',150,ddWon(0)],
  ['normal','Professional Edition','Finish a run on Normal or harder.',200,ddWon(1)],
  ['hard','No Firewall','Finish a run on Hard or harder.',280,ddWon(2)],
  ['insane','Opened Every Attachment','Finish a run on Insane or harder.',360,ddWon(3)],
  ['nightmare','Blue Screen of Life','Finish a run on Nightmare.',450,ddWon(4)],
  ['met-ten','You Have Ten New Friends','Meet 10 different enemies.',40,s=>[ddMet(s),10]],
  ['met-thirty','Toolbar Collector','Meet 30 different enemies.',130,s=>[ddMet(s),30]],
  ['met-all','Virus Vault','Meet all 50 enemies.',300,s=>[ddMet(s),50]]
 ],
 'the-undercroft-2':[
  ['descent','Into the Crypt','Begin your first descent.',20,s=>[num(uc2(s).runs),1]],
  ['first-warden','Face the Warden','Reach floor 5.',35,s=>[num(uc2(s).best),5]],
  ['act-three','Halfway Down','Reach floor 11.',80,s=>[num(uc2(s).best),11]],
  ['light','Ascend to the Light','Win a run.',200,s=>[num(uc2(s).wins),1]],
  ['five-wins','Pilgrim’s Return','Win five runs.',300,s=>[num(uc2(s).wins),5]],
  ['loop','Down Again','Reach floor 25.',260,s=>[num(uc2(s).best),25]],
  ['pilgrims','Full Procession','Unlock all four pilgrims.',150,s=>[UC2_CHARS.filter(id=>obj(uc2(s).chars)[id]===true).length,4]],
  ['wardens','Every Warden','Meet all eleven wardens.',220,s=>[UC2_WARDENS.filter(id=>obj(obj(uc2(s).seen).bosses)[id]).length,11]],
  ['slayer','Crowded Crypt','Defeat 1,000 foes.',120,s=>[num(uc2(s).kills),1000]],
  ['kindled','Kindled','Collect 500 embers in total.',90,s=>[num(uc2(s).totalEmbers),500]],
  ['deeper','Below the Below','Reach floor 40.',380,s=>[num(uc2(s).best),40]],
  ['ten-wins','Lamplight Saint','Win ten runs.',400,s=>[num(uc2(s).wins),10]],
  ['runs-25','Regular Parishioner','Begin 25 descents.',100,s=>[num(uc2(s).runs),25]],
  ['slayer-5000','Empty Crypt','Defeat 5,000 foes.',260,s=>[num(uc2(s).kills),5000]],
  ['embers-2500','Eternal Flame','Collect 2,500 embers in total.',240,s=>[num(uc2(s).totalEmbers),2500]],
  ['weapons-ten','Handy Collection','Wield ten different weapons.',70,s=>[uc2Seen('weapons')(s),10]],
  ['weapons-all','Holy Arsenal','Wield all 27 weapons.',300,s=>[uc2Seen('weapons')(s),27]],
  ['relics-all','Reliquary','Find all 36 relics.',300,s=>[uc2Seen('relics')(s),36]],
  ['bestiary','Know Thy Enemy','Defeat every kind of foe.',220,s=>[uc2Seen('enemies')(s),23]],
  ['wardens-five','Warden Watcher','Meet five different wardens.',110,s=>[uc2Seen('bosses')(s),5]]
 ],
 'car-spleef':[
  ['standing','Still Standing','Be the last car on the board.',30,s=>[num(s.obj('car-spleef-stats-v1').wins),1]],
  ['regular','Floor Is Optional','Win ten rounds.',90,s=>[num(s.obj('car-spleef-stats-v1').wins),10]],
  ['hundred-races','Demolition Regular','Drive in 100 rounds.',100,s=>[num(s.obj('car-spleef-stats-v1').races),100]],
  ['legend','Last Car Rolling','Win fifty rounds.',220,s=>[num(s.obj('car-spleef-stats-v1').wins),50]],
  ['first-ten','Warm Tires','Drive in ten rounds.',20,s=>[spleef('races')(s),10]],
  ['twenty-five','Tile Tactician','Win 25 rounds.',150,s=>[spleef('wins')(s),25]],
  ['hundred-wins','King of the Crumble','Win 100 rounds.',340,s=>[spleef('wins')(s),100]],
  ['two-fifty','Spare Tires','Drive in 250 rounds.',200,s=>[spleef('races')(s),250]],
  ['winning-record','Winning Record','Win at least half of your rounds after 20 or more.',160,s=>spleef('races')(s)>=20&&spleef('wins')(s)*2>=spleef('races')(s)]
 ],
 'car-spleef-3d':[
  ['dimension','A New Dimension','Win your first race.',30,s=>[num(s.obj('rhettsArcade.carSpleef3d').wins),1]],
  ['five-arenas','Changing Ground','Win on five different arenas.',70,s=>[vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>0).length,5]],
  ['fifteen-arenas','World Tour','Win on fifteen different arenas.',140,s=>[vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>0).length,15]],
  ['all-arenas','Every Floor Falls','Win on all thirty arenas.',400,s=>[vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>0).length,30]],
  ['home-arena','Home Turf','Win five times on the same arena.',80,s=>[Math.max(0,...vals(s.obj('rhettsArcade.carSpleef3d').mapWins).map(num)),5]],
  ['learner','Learner’s Permit','Finish ten races.',25,s=>[spleef3('played')(s),10]],
  ['ten-wins','Falling With Style','Win ten races.',80,s=>[spleef3('wins')(s),10]],
  ['fifty-wins','Gravity’s Rival','Win 50 races.',240,s=>[spleef3('wins')(s),50]],
  ['hundred-wins','Last Car in Orbit','Win 100 races.',360,s=>[spleef3('wins')(s),100]],
  ['hundred-races','Rubber Burner','Finish 100 races.',150,s=>[spleef3('played')(s),100]],
  ['ten-arenas','Sightseeing','Win on ten different arenas.',100,s=>[spleef3Maps(1)(s),10]],
  ['twenty-five-arenas','Nearly Everywhere','Win on 25 different arenas.',280,s=>[spleef3Maps(1)(s),25]],
  ['doubles','Return Visit','Win twice on ten different arenas.',190,s=>[spleef3Maps(2)(s),10]]
 ],
 'crazy-sort':[
  ['cool','Keep Your Cool','Sort 25 bombs in one round.',35,s=>[Math.max(0,...vals(s.obj('crazysort.v1').best).map(num)),25]],
  ['pressure','Sorted Under Pressure','Sort 75 bombs in one round.',110,s=>[Math.max(0,...vals(s.obj('crazysort.v1').best).map(num)),75]],
  ['whisperer','Bomb Whisperer','Sort 150 bombs in one round.',230,s=>[Math.max(0,...vals(s.obj('crazysort.v1').best).map(num)),150]],
  ['every-mode','Mode Hopper','Set a best score in three different modes.',80,s=>[vals(s.obj('crazysort.v1').best).filter(v=>num(v)>0).length,3]],
  ['easy-hundred','Easy Breezy','Sort 100 bombs in one round on Easy.',90,s=>[sortBest('easy')(s),100]],
  ['normal-fifty','Steady Pressure','Sort 50 bombs in one round on Normal.',60,s=>[sortBest('normal')(s),50]],
  ['hard-fifty','Short Fuse','Sort 50 bombs in one round on Hard.',130,s=>[sortBest('hard')(s),50]],
  ['chaos-fifty','Order From Chaos','Sort 50 bombs in one round on Chaos.',230,s=>[sortBest('chaos')(s),50]],
  ['hyper','Hello, Hyperchaos','Sort 10 bombs in one round on Hyperchaos.',150,s=>[sortBest('hyper')(s),10]],
  ['hyper-fifty','Hyperfocused','Sort 50 bombs in one round on Hyperchaos.',400,s=>[sortBest('hyper')(s),50]],
  ['all-modes','Pick Your Panic','Set a best score in all five modes.',200,s=>[vals(s.obj('crazysort.v1').best).filter(v=>num(v)>0).length,5]]
 ],
 'arcade-tycoon':[
  ['opening','Grand Opening','Keep your arcade open for a week.',25,s=>[proto('arcade-tycoon','day')(s),7]],
  ['second','Neighborhood Favorite','Open your second location.',60,s=>[proto('arcade-tycoon','level')(s),1]],
  ['fourth','Across Town','Open your fourth location.',140,s=>[proto('arcade-tycoon','level')(s),3]],
  ['hundred-k','Coin-Op Mogul','Earn 100,000 in lifetime takings.',110,s=>[proto('arcade-tycoon','totalEarned')(s),100000]],
  ['million','Arcade Empire','Earn a million in lifetime takings.',350,s=>[proto('arcade-tycoon','totalEarned')(s),1000000]],
  ['year','Open All Year','Keep your arcade running for 100 days.',200,s=>[proto('arcade-tycoon','day')(s),100]],
  ['visitors','Word Gets Around','Welcome 250 visitors.',40,s=>[num(tycoon(s).served),250]],
  ['visitors-5000','Packed House','Welcome 5,000 visitors.',200,s=>[num(tycoon(s).served),5000]],
  ['plays','Insert Coin','Have your machines played 5,000 times.',160,s=>[num(tycoon(s).plays),5000]],
  ['reputation','Talk of the Town','Reach 90 reputation.',150,s=>[num(tycoon(s).reputation),90]],
  ['team','Dream Team','Run a team of six staff.',90,s=>[list(tycoon(s).staff).length,6]],
  ['max-level','Fully Loaded','Upgrade an attraction to level 5.',80,s=>[Math.max(0,...list(tycoon(s).items).map(i=>num(obj(i).level))),5]],
  ['improvements','Business School','Buy every business improvement.',260,s=>[vals(tycoon(s).upgrades).reduce((a,b)=>a+num(b),0),17]],
  ['every-machine','One of Each','Run every kind of game at once.',300,s=>{const have=new Set(list(tycoon(s).items).map(i=>obj(i).type));return [TYCOON_GAMES.filter(t=>have.has(t)).length,TYCOON_GAMES.length];}],
  ['grand','The Grand Arcade','Open the sixth and final location.',320,s=>[proto('arcade-tycoon','level')(s),5]]
 ],
 'ducks-vs-dogs':[
  ['first-duck','New Recruit','Earn your first campaign duck.',20,s=>[truthy(s.obj(DVD).campaignMedals),1]],
  ['half','Half the Pond','Earn fifteen campaign ducks.',120,s=>[truthy(s.obj(DVD).campaignMedals),15]],
  ['campaign','The Whole Campaign','Earn all thirty campaign ducks.',250,s=>[truthy(s.obj(DVD).campaignMedals),30]],
  ['gold-ten','Golden Feathers','Earn ten gold medals.',130,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD').length,10]],
  ['all-gold','All That Glitters','Earn a gold medal on every campaign level.',450,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD').length,30]],
  ['endless','Hold the Pond','Reach Endless wave 10.',110,s=>[num(s.obj(DVD).bestEndless),10]],
  ['endless-25','The Long Night','Reach Endless wave 25.',240,s=>[num(s.obj(DVD).bestEndless),25]],
  ['gold','Good as Gold','Earn a gold medal on a campaign level.',40,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD').length,1]],
  ['ten','Ducks in a Row','Earn ten campaign ducks.',80,s=>[truthy(s.obj(DVD).campaignMedals),10]],
  ['gold-twenty','Gold Plumage','Earn twenty gold medals.',260,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD').length,20]],
  ['silver-all','No Bronze Here','Earn silver or gold on every campaign level.',330,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD'||v==='SILVER').length,30]],
  ['wins','Seasoned Defender','Win 50 games.',170,s=>[num(s.obj(DVD).wins),50]],
  ['kills','Bad Day for Dogs','Send 150 dogs home in one game.',120,s=>[num(s.obj(DVD).bestKills),150]],
  ['endless-40','Dawn Patrol','Reach Endless wave 40.',380,s=>[num(s.obj(DVD).bestEndless),40]]
 ],
 'ducks-vs-dogs-2':[
  ['paddle','First Paddle','Clear your first level.',20,s=>[dvd2Clears(s),1]],
  ['world-one','Sunny Days','Clear all eight levels in World 1.',70,s=>[dvd2Clears(s,id=>id.startsWith('1-')),8]],
  ['half','Quite the Adventure','Clear 24 levels.',140,s=>[dvd2Clears(s),24]],
  ['finale','The Last Pond','Clear the final level of World 6.',220,s=>dvd2Clears(s,id=>id==='6-8')>0],
  ['all','Six Worlds, One Flock','Clear all 48 levels.',450,s=>[dvd2Clears(s),48]],
  ['twenty','Feathered Friends','Collect 20 ducks.',120,s=>[uniq(s.obj(DVD2).owned),20]],
  ['flock','The Whole Flock','Collect all 34 ducks.',400,s=>[uniq(s.obj(DVD2).owned),34]],
  ['slots','A Bigger Team','Buy all three loadout expansions.',110,s=>[['slot6','slot7','slot8'].filter(k=>obj(s.obj(DVD2).items)[k]===true).length,3]],
  ['small','Small Squad','Win a normal level with three or fewer kinds of duck.',90,dvd2Trophy('t_small')],
  ['no-bread','Crumb-Free Diet','Win a normal level without any producer ducks.',100,dvd2Trophy('t_nobread')],
  ['no-goose','Goose on Holiday','Beat a boss without any Goose Patrol charging.',130,dvd2Trophy('t_nogooseboss')],
  ['perfect','Perfect Pond','Complete both bonus objectives in one level.',40,dvd2Trophy('t_perfect')],
  ['stars','Constellation','Earn 75 stars from bonus objectives.',320,dvd2Trophy('t_star75')],
  ['kills','Pack Leader','Send 2,500 dogs running home.',200,s=>[num(obj(s.obj(DVD2).life).kills),2500]],
  ['endless','Endless Legend','Reach wave 25 in Endless Pond.',240,s=>[num(obj(s.obj(DVD2).endless).best),25]],
  ['daily','Pond Regular','Win a Daily Pond.',40,dvd2Trophy('t_daily')],
  ['daily-five','Five-Day Forecast','Win the Daily Pond five days in a row.',180,dvd2Trophy('t_daily5')],
  ['draft','First Pick','Win a Duck Draft.',90,dvd2Trophy('t_draft')],
  ['stand','Still Standing','Win a Last Stand.',90,dvd2Trophy('t_stand')],
  ['heists','Who’s a Bad Dog?','Pull off all eight Bad Dogs heists.',220,dvd2Trophy('t_heist')],
  ['minigames','High Roller','Earn gold in all five minigames.',260,dvd2Trophy('t_minigold')],
  ['rumble','Rumble Royalty','Clear the Boss Rumble.',300,dvd2Trophy('t_rumble')]
 ],
 'deep-signal':[
  ['deep','Into the Deep','Reach sector 5.',40,s=>[proto('deep-signal','bestDepth')(s),5]],
  ['blue','Below the Blue','Reach sector 10.',110,s=>[proto('deep-signal','bestDepth')(s),10]],
  ['unknown','Into the Unknown','Reach sector 20.',240,s=>[proto('deep-signal','bestDepth')(s),20]],
  ['signal','Loud and Clear','Score 5,000 points on one dive.',120,s=>[proto('deep-signal','best')(s),5000]],
  ['shelf','Getting Your Feet Wet','Reach sector 3.',20,s=>[proto('deep-signal','bestDepth')(s),3]],
  ['fifteen','Crushing Depth','Reach sector 15.',180,s=>[proto('deep-signal','bestDepth')(s),15]],
  ['thirty','The Bottom Is a Rumor','Reach sector 30.',400,s=>[proto('deep-signal','bestDepth')(s),30]],
  ['chatter','First Contact','Score 1,000 points on one dive.',35,s=>[proto('deep-signal','best')(s),1000]],
  ['broadcast','Deep Broadcast','Score 15,000 points on one dive.',260,s=>[proto('deep-signal','best')(s),15000]],
  ['dives','Seasoned Diver','Start 25 dives.',70,s=>[proto('deep-signal','plays')(s),25]]
 ],
 'cargo-swing':[
  ['first-load','First Load','Land your first crate on the deck.',15,s=>[proto('cargo-swing','bestCargo')(s),1]],
  ['steady','Steady Hands','Stack ten crates in one run.',50,s=>[proto('cargo-swing','bestCargo')(s),10]],
  ['feather','Feather Drop','Make a perfect drop: dead centre, barely a bump.',40,s=>[proto('cargo-swing','perfects')(s),1]],
  ['night','Night Freight','Sail on until the lights come on at Night Freight.',90,s=>[proto('cargo-swing','bestPort')(s),3]],
  ['balanced','Perfectly Balanced','Stack twenty-five crates in one run.',130,s=>[proto('cargo-swing','bestCargo')(s),25]],
  ['perfect-25','Smooth Operator','Make 25 perfect drops.',160,s=>[proto('cargo-swing','perfects')(s),25]],
  ['last-boat','Last Boat Home','Make it through the storm to the fifth port.',220,s=>[proto('cargo-swing','bestPort')(s),5]],
  ['skyscraper','Skyscraper','Stack fifty crates in one run.',350,s=>[proto('cargo-swing','bestCargo')(s),50]],
  ['second-port','Bon Voyage','Reach the second port.',40,s=>[proto('cargo-swing','bestPort')(s),2]],
  ['perfect-hundred','Soft Hands','Make 100 perfect drops.',280,s=>[proto('cargo-swing','perfects')(s),100]],
  ['tower','Harbor Master','Stack seventy-five crates in one run.',450,s=>[proto('cargo-swing','bestCargo')(s),75]],
  ['score','Bonus Pay','Score 2,500 points in one run.',100,s=>[proto('cargo-swing','best')(s),2500]],
  ['score-big','Shipping Magnate','Score 7,500 points in one run.',320,s=>[proto('cargo-swing','best')(s),7500]],
  ['voyages','Sea Legs','Set sail 50 times.',90,s=>[proto('cargo-swing','plays')(s),50]]
 ],
 'pocket-heist':[
  ['score','The First Score','Crack your first job.',20,s=>[proto('pocket-heist','cleared')(s),1]],
  ['chapter','Chapter Closed','Clear the first chapter of ten jobs.',60,s=>[proto('pocket-heist','cleared')(s),10]],
  ['fifty','A Clean Getaway','Clear fifty jobs.',150,s=>[proto('pocket-heist','cleared')(s),50]],
  ['master','Master Thief','Finish all 100 jobs.',450,s=>[proto('pocket-heist','cleared')(s),100]],
  ['ghost','Like a Ghost','Earn a perfect three-star rating on a job.',45,s=>stars('pocket-heist','medals')(s).some(v=>v>=3)],
  ['kitted','Kitted Out','Own every piece of gear.',130,s=>[truthy(s.obj('pocket-heist-prototype-v1').gear),6]],
  ['twenty-five','Career Criminal','Clear 25 jobs.',100,s=>[proto('pocket-heist','cleared')(s),25]],
  ['seventy-five','Most Wanted','Clear 75 jobs.',250,s=>[proto('pocket-heist','cleared')(s),75]],
  ['endless','Can’t Quit','Clear ten endless jobs after the campaign.',420,s=>[Math.max(0,proto('pocket-heist','cleared')(s)-100),10]],
  ['ghosts','Never Here','Earn three stars on 25 jobs.',200,s=>[threes('pocket-heist','medals')(s),25]],
  ['stars','Star Quality','Collect 200 stars.',300,s=>[starSum('pocket-heist','medals')(s),200]],
  ['loot','Deep Pockets','Steal $10,000 in total.',80,s=>[proto('pocket-heist','stolen')(s),10000]],
  ['loot-big','Bigger Pockets','Steal $100,000 in total.',290,s=>[proto('pocket-heist','stolen')(s),100000]],
  ['maxed','Top of the Line','Buy every upgrade for every piece of gear.',280,s=>[vals(heist(s).gear).reduce((a,b)=>a+num(b),0),15]]
 ],
 'ricochet-club':[
  ['angle','A Beautiful Angle','Earn three stars on a table.',35,s=>stars('ricochet-club','stars')(s).some(v=>v>=3)],
  ['club','First Club Card','Clear all ten tables in the first club.',60,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),10]],
  ['four-clubs','Members Only','Clear forty tables.',140,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),40]],
  ['legend','Clubhouse Legend','Clear all 80 tables.',400,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),80]],
  ['stars','Bank Shot Artist','Collect 120 stars.',220,s=>[stars('ricochet-club','stars')(s).reduce((a,b)=>a+Math.min(3,b),0),120]],
  ['two-clubs','Second Club Card','Clear twenty tables.',90,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),20]],
  ['six-clubs','Platinum Member','Clear sixty tables.',230,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),60]],
  ['endless','After Hours','Clear ten endless tables past the last club.',430,s=>[Math.max(0,proto('ricochet-club','level')(s)-81),10]],
  ['perfect-ten','Clean Cue','Earn three stars on ten tables.',100,s=>[threes('ricochet-club','stars')(s),10]],
  ['perfect-forty','Geometry Teacher','Earn three stars on forty tables.',280,s=>[threes('ricochet-club','stars')(s),40]],
  ['shots','Table Regular','Play 100 tables, retries included.',80,s=>[proto('ricochet-club','plays')(s),100]]
 ],
 'parcel-panic':[
  ['first','Special Delivery','Finish your first route.',20,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),1]],
  ['perfect','Signed, Sealed, Delivered','Earn three stars on a route.',45,s=>stars('parcel-panic','stars')(s).some(v=>v>=3)],
  ['thirty','Rush Hour Regular','Finish thirty routes.',140,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),30]],
  ['all','Dispatch Master','Finish all sixty routes.',400,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),60]],
  ['daily','Daily Driver','Play a Daily route.',30,s=>!!s.obj('parcel-panic-prototype-v1').daily],
  ['ten','Local Courier','Finish ten routes.',60,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),10]],
  ['forty-five','Overnight Shipping','Finish forty-five routes.',250,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),45]],
  ['perfect-twenty','Handle With Care','Earn three stars on twenty routes.',190,s=>[threes('parcel-panic','stars')(s),20]],
  ['stars','Five-Star Service','Collect 120 stars.',260,s=>[starSum('parcel-panic','stars')(s),120]],
  ['score','No Room Left','Score 2,000 in Classic or a Daily route.',90,s=>[proto('parcel-panic','best')(s),2000]],
  ['score-big','Warehouse Wizard','Score 7,500 in Classic or a Daily route.',260,s=>[proto('parcel-panic','best')(s),7500]],
  ['plays','Return to Sender','Play 50 games.',70,s=>[proto('parcel-panic','plays')(s),50]]
 ],
 'odd-hours':[
  ['first','First Shift','Survive your first night at the museum.',30,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),1]],
  ['midweek','Midweek Blues','Survive four different nights.',110,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),4]],
  ['week','The Whole Week','Survive all seven nights.',300,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),7]],
  ['eyes','Nothing Gets Past You','Score 1,500 in one shift.',120,s=>[proto('odd-hours','best')(s),1500]],
  ['two','Back Again?','Survive two different nights.',50,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),2]],
  ['five','Friday Night','Survive five different nights.',160,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),5]],
  ['last-night','Closing Time','Survive the seventh night.',260,s=>obj(s.obj('odd-hours-prototype-v1').nights)[7]===true],
  ['score-800','Eagle Eye','Score 800 in one shift.',50,s=>[proto('odd-hours','best')(s),800]],
  ['score-2500','Head Curator','Score 2,500 in one shift.',250,s=>[proto('odd-hours','best')(s),2500]],
  ['shifts','On the Payroll','Start 20 shifts.',80,s=>[proto('odd-hours','plays')(s),20]]
 ],
 'rustbound':[
  ['outpost','Outpost','Build five buildings.',30,s=>[list(s.obj('rustbound-save-v1').buildings).length,5]],
  ['colony','A Place Among the Stars','Build twenty buildings.',110,s=>[list(s.obj('rustbound-save-v1').buildings).length,20]],
  ['industry','Industrial Revolution','Build sixty buildings.',240,s=>[list(s.obj('rustbound-save-v1').buildings).length,60]],
  ['wired','Wired Up','Have 15 connections running between buildings.',60,s=>[list(rb1(s).connections).length,15]],
  ['every-type','Something of Everything','Have eight different kinds of building standing.',120,s=>[uniq(list(rb1(s).buildings).map(b=>obj(b).type)),8]],
  ['two-worlds','Two Places at Once','Have buildings on two worlds.',150,s=>[uniq(list(rb1(s).buildings).map(b=>obj(b).body)),2]],
  ['four-worlds','Interplanetary Landlord','Have buildings on four worlds.',300,s=>[uniq(list(rb1(s).buildings).map(b=>obj(b).body)),4]],
  ['station','Room With a View','Build a space station.',200,s=>[list(rb1(s).stations).length,1]],
  ['observatory','Eye on the Sky','Build an Observatory.',90,s=>[rb1Count('observatory')(s),1]],
  ['gates','Shortcut Through Space','Build a pair of wormhole gates.',350,s=>[list(rb1(s).playerGates).length,2]],
  ['rich','Rust to Riches','Hold 25,000 credits at once.',160,s=>[num(rb1(s).credits),25000]]
 ],
 // Archives
 'rustbound-2':[
  ['second-world','A Second World','Land somewhere beyond Cinder.',120,s=>list(obj(obj(s.obj('rustbound-2-demo-v1').campaign).progress).landed).some(id=>typeof id==='string'&&id!=='cinder')],
  ['footprints','Leave Your Footprints','Land on five different worlds.',240,s=>[uniq(obj(obj(s.obj('rustbound-2-demo-v1').campaign).progress).landed),5]],
  ['ten-worlds','Ten Sets of Footprints','Land on ten different worlds.',320,s=>[uniq(rb2p(s).landed),10]],
  ['flag','Flag Bearer','Plant a flag of your own.',40,s=>[list(rb2p(s).flags).length,1]],
  ['research','Curious Mind','Finish your first research.',50,s=>[uniq(rb2p(s).research),1]],
  ['research-five','Think Tank','Finish five research projects.',160,s=>[uniq(rb2p(s).research),5]],
  ['another-system','Beyond Helios','Travel to a second star system.',200,s=>[uniq(rb2p(s).systems),2]],
  ['all-systems','Six Suns','Travel to all six star systems.',420,s=>[uniq(rb2p(s).systems),6]],
  ['station','Orbital Address','Build a space station.',180,s=>[vals(obj(rb2(s).stations).items).length,1]],
  ['contract','Signed and Delivered','Complete an industrial contract.',90,s=>[uniq(obj(rb2(s).industry).completed),1]],
  ['rich','Colony Accountant','Hold 10,000 credits at once.',150,s=>[num(rb2(s).money),10000]]
 ],
 'the-rooms-between':[
  ['wanderer','Wanderer','Start a journey through the rooms.',20,s=>s.list('trb:index').length>0],
  ['lost','Lost for a While','Spend an hour inside one journey.',120,s=>s.list('trb:index').some(w=>num(obj(w).elapsed)>=3600)],
  ['many','Many Doors','Keep three journeys going at once.',80,s=>[s.list('trb:index').length,3]],
  ['ten-minutes','Still Here','Survive ten minutes in one journey.',30,s=>s.list('trb:index').some(w=>num(obj(w).elapsed)>=600)],
  ['three-hours','No Way Out','Spend three hours inside one journey.',260,s=>s.list('trb:index').some(w=>num(obj(w).elapsed)>=10800)],
  ['total','Part of the Wallpaper','Spend five hours in total across your saved journeys.',320,s=>[Math.floor(s.list('trb:index').reduce((n,w)=>n+num(obj(w).elapsed),0)/60),300]],
  ['nightmare','Brave or Foolish','Spend 15 minutes in one journey on the hardest difficulty.',160,s=>s.list('trb:index').some(w=>obj(w).difficulty==='nightmare'&&num(obj(w).elapsed)>=900)]
 ],
 'switchyard':[
  ['all-aboard','All Aboard','Deliver 100 trains.',130,s=>[num(swy(s).delivered),100]],
  ['clean','Clean Shift','Finish a clean ranked shift with ten deliveries.',110,s=>list(swy(s).unlocked).includes('midnight')],
  ['gilded','Gilded','Earn a gold medal on any board.',180,s=>list(swy(s).unlocked).includes('gold')||vals(swy(s).records).some(r=>obj(r).medal==='GOLD')],
  ['every-board','Every Board','Finish a ranked shift on every board.',220,s=>list(swy(s).unlocked).includes('glacier')],
  ['copper','Fresh Coat of Paint','Deliver five trains in ranked shifts.',20,s=>list(swy(s).unlocked).includes('copper')],
  ['five-hundred','Station Master','Deliver 500 trains.',240,s=>[num(swy(s).delivered),500]],
  ['streak','On a Roll','Deliver 15 trains in a row without a mistake.',120,s=>[num(swy(s).streak),15]],
  ['shifts','Punctual','Finish 25 shifts.',110,s=>[num(swy(s).runs),25]],
  ['rush','Rush Hour','Earn a medal on a Rush Hour shift.',100,s=>Object.entries(obj(swy(s).records)).some(([k,r])=>k.endsWith(':rush')&&!!obj(r).medal)],
  ['four-golds','Golden Spike','Earn a gold medal on all four boards.',350,s=>[new Set(Object.entries(obj(swy(s).records)).filter(([,r])=>obj(r).medal==='GOLD').map(([k])=>k.split(':')[0])).size,4]]
 ],
 'stardust-foundry':[
  ['million','Stardust Millionaire','Collect a million stardust in total.',110,s=>[num(s.obj('stardust-foundry-v1').total),1e6]],
  ['fleet','Full Fleet','Own at least one of every ship.',90,s=>[list(s.obj('stardust-foundry-v1').counts).filter(v=>num(v)>0).length,6]],
  ['upgrades','Fully Upgraded','Buy every upgrade.',180,s=>[list(s.obj('stardust-foundry-v1').upgrades).filter(v=>v===true).length,4]],
  ['dust','A Pinch of Stardust','Collect 1,000 stardust in total.',15,s=>[num(s.obj('stardust-foundry-v1').total),1e3]],
  ['clicks','Hands On','Click the core 1,000 times.',60,s=>[num(s.obj('stardust-foundry-v1').clicks),1000]],
  ['hundred','Hundred Strong','Own 100 ships and machines at once.',110,s=>[list(s.obj('stardust-foundry-v1').counts).reduce((a,b)=>a+num(b),0),100]],
  ['wormholes','Hole in One','Own ten Wormhole engines.',200,s=>[num(list(s.obj('stardust-foundry-v1').counts)[5]),10]],
  ['billion','Stardust Billionaire','Collect a billion stardust in total.',300,s=>[num(s.obj('stardust-foundry-v1').total),1e9]]
 ],
 'frontier':[
  ['orbit','Reach for Orbit','Research orbital technology.',120,s=>list(frontier(s).tech).includes('orbit')],
  ['growing','A Growing Town','Grow the colony to 20 people.',100,s=>[num(frontier(s).pop),20]],
  ['established','Colony Established','Complete the colony goal.',250,s=>frontier(s).won===true],
  ['metal','Heavy Industry','Research advanced metallurgy.',50,s=>list(frontier(s).tech).includes('metal')],
  ['sol-ten','Ten Sols Later','Keep the colony alive to sol 10.',20,s=>[num(frontier(s).sol),10]],
  ['sol-fifty','Long Haul','Keep the colony alive to sol 50.',120,s=>[num(frontier(s).sol),50]],
  ['builder','City Planner','Have 15 structures standing.',90,s=>[list(frontier(s).tiles).filter(t=>obj(t).building).length,15]],
  ['port','Gateway to the Stars','Build an Orbital Port.',160,s=>list(frontier(s).tiles).some(t=>obj(t).building==='port')]
 ],
 'squircle-siege':[
  ['first','Squircle Defender','Win on any map.',30,s=>Object.keys(sqProgress(s)).length>0],
  ['five','Map Maker','Win on five different maps.',120,s=>[Object.values(sqProgress(s)).filter(v=>Object.keys(obj(v)).length).length,5]],
  ['ultimate','Ultimate Defense','Win a map in Ultimate mode.',240,s=>Object.values(sqProgress(s)).some(v=>Object.keys(obj(v)).some(k=>k.endsWith(':ultimate')))],
  ['ten-medals','Medal Drawer','Earn ten medals.',110,s=>[siegeMedals()(s),10]],
  ['forty-medals','Trophy Cabinet','Earn forty medals.',300,s=>[siegeMedals()(s),40]],
  ['hard','Tough Shapes','Win on Hard.',100,s=>[siegeMedals(k=>k.startsWith('hard:'))(s),1]],
  ['hard-five','Hard Corners','Win on Hard on five different maps.',220,s=>[Object.values(sqProgress(s)).filter(m=>Object.keys(obj(m)).some(k=>k.startsWith('hard:'))).length,5]],
  ['untouched','Not One Got Through','Win without losing a life, outside Ultimate mode.',90,s=>siegeMedals((k,r)=>!k.endsWith(':ultimate')&&num(r.lives)>=({easy:150,medium:100,hard:50}[k.split(':')[0]]||Infinity))(s)>0],
  ['modes','Mode Master','Win in five different modes.',170,s=>[new Set(Object.values(sqProgress(s)).flatMap(m=>Object.keys(obj(m)).map(k=>k.split(':')[1]))).size,5]],
  ['all-maps','Fifteen Worlds','Win on all fifteen maps.',380,s=>[Object.values(sqProgress(s)).filter(m=>Object.keys(obj(m)).length).length,15]]
 ],
 'afterimage':[
  ['ghost','Ghost of a Chance','Score 500 points.',30,s=>[num(s.obj('afterimage-prototype-v1').best),500]],
  ['echo','Echo Chamber','Score 2,000 points.',110,s=>[num(s.obj('afterimage-prototype-v1').best),2000]],
  ['thousand','Double Vision','Score 1,000 points.',60,s=>[proto('afterimage','best')(s),1000]],
  ['three-thousand','Perfect Timing','Score 3,000 points.',200,s=>[proto('afterimage','best')(s),3000]],
  ['plays','Haven’t I Been Here?','Finish ten games.',60,s=>[proto('afterimage','plays')(s),10]]
 ],
 'midnight-kitchen':[
  ['service','First Service','Score 500 points.',30,s=>[num(s.obj('midnight-kitchen-prototype-v1').best),500]],
  ['chef','Chef’s Kiss','Score 600 points.',110,s=>[num(s.obj('midnight-kitchen-prototype-v1').best),600]],
  ['first-dish','Order Up','Earn 50 points.',15,s=>[proto('midnight-kitchen','best')(s),50]],
  ['quick','Quick Service','Score 300 points.',25,s=>[proto('midnight-kitchen','best')(s),300]],
  ['plays','Night Shift','Work ten shifts.',60,s=>[proto('midnight-kitchen','plays')(s),10]]
 ],
 'laserline':[
  ['first','Spark','Clear your first circuit.',20,s=>[proto('laserline','cleared')(s),1]],
  ['all','Light Work','Clear all six circuits.',130,s=>[proto('laserline','cleared')(s),6]],
  ['three','Halfway Lit','Clear three circuits.',60,s=>[proto('laserline','cleared')(s),3]],
  ['clean','Few Moves','Score 850 on a circuit.',90,s=>[proto('laserline','best')(s),850]],
  ['plays','Trial and Error','Start 15 circuits.',50,s=>[proto('laserline','plays')(s),15]]
 ],
 'bridgewright':[
  ['span','First Span','Clear the first crossing.',20,s=>[Math.max(0,proto('bridgewright','level')(s)-1),1]],
  ['engineer','Civil Engineer','Clear five crossings.',110,s=>[Math.max(0,proto('bridgewright','level')(s)-1),5]],
  ['three','Bridge Builder','Clear three crossings.',60,s=>[Math.max(0,proto('bridgewright','level')(s)-1),3]],
  ['seven','Master of Spans','Clear seven crossings and open the last one.',200,s=>[Math.max(0,proto('bridgewright','level')(s)-1),7]],
  ['budget','Under Budget','Score 1,200 on one crossing.',100,s=>[proto('bridgewright','best')(s),1200]],
  ['tests','Load Bearing','Finish 20 load tests.',70,s=>[proto('bridgewright','plays')(s),20]]
 ],
 'cloudkeeper':[
  ['calm','Calm Skies','Clear the first sky.',20,s=>[Math.max(0,proto('cloudkeeper','level')(s)-1),1]],
  ['keeper','Keeper of Clouds','Clear five skies.',110,s=>[Math.max(0,proto('cloudkeeper','level')(s)-1),5]],
  ['three','Weather Watcher','Clear three skies.',60,s=>[Math.max(0,proto('cloudkeeper','level')(s)-1),3]],
  ['score','Bumper Crop','Score 1,000 points in one season.',90,s=>[proto('cloudkeeper','best')(s),1000]],
  ['seasons','Four Seasons and Then Some','Finish ten seasons.',60,s=>[proto('cloudkeeper','plays')(s),10]]
 ],
 'starball':[
  ['rolling','Keep It Rolling','Score 1,000 points.',30,s=>[proto('starball','best')(s),1000]],
  ['wizard','Starball Wizard','Score 10,000 points.',200,s=>[proto('starball','best')(s),10000]],
  ['five-thousand','Bumper to Bumper','Score 5,000 points.',100,s=>[proto('starball','best')(s),5000]],
  ['twenty-five-thousand','Star Power','Score 25,000 points.',320,s=>[proto('starball','best')(s),25000]],
  ['plays','Extra Balls','Finish ten games.',60,s=>[proto('starball','plays')(s),10]]
 ],
 'rustbound-2-helios':[
  ['orbit','Above the Dust','Reach a stable orbit for the first time.',50,helios('orbit')],
  ['luma','Moonwalker','Land on Luma.',90,helios('luma')],
  ['tour','Grand Tour','Land on five different worlds.',180,helios('tour5')],
  ['every-rock','Every Rock in Helios','Land on every landable world in the Helios system.',420,helios('every')],
  ['founding','Founding Day','Found your first colony.',80,helios('found')],
  ['hub','Starport','Grow a colony all the way to Hub.',260,helios('lv3')],
  ['flags','Three Flags','Have colonies on three different worlds.',180,helios('flags3')],
  ['courier','Supply Line','Complete a courier delivery.',70,helios('courier')],
  ['station','Orbital','Deploy a space station.',140,helios('station')],
  ['shipwright','Shipwright','Fly a lander refitted at the Mill.',120,helios('refit')],
  ['fold','Fold Space','Jump to another star.',260,helios('fold')],
  ['event-horizon','Event Horizon','Land on Brink, in the light of the black hole.',350,helios('brink')]
 ],
 'ghost-shift':[
  ['first','Going Up','Earn 50 tips in one shift.',20,s=>[s.num('ghost-shift-v1'),50]],
  ['bellhop','Haunted Bellhop','Earn 150 tips in one shift.',60,s=>[s.num('ghost-shift-v1'),150]],
  ['triple','Full Car','Earn 300 tips in one shift.',130,s=>[s.num('ghost-shift-v1'),300]],
  ['manager','Night Manager','Earn 450 tips in one shift.',240,s=>[s.num('ghost-shift-v1'),450]]
 ],
 'riftlash':[
  ['swing','Getting the Hang of It','Swing 100 m in one run.',20,s=>[s.num('riftlash-v1'),100]],
  ['rhythm','Into the Rhythm','Swing 400 m in one run.',70,s=>[s.num('riftlash-v1'),400]],
  ['lava','The Floor Is Still Lava','Swing 1,000 m in one run.',160,s=>[s.num('riftlash-v1'),1000]],
  ['rift','Outrun the Rift','Swing 2,000 m in one run.',300,s=>[s.num('riftlash-v1'),2000]]
 ],
 'last-tide':[
  ['first','Man the Boat','Finish your first rescue.',20,s=>[tide(s).size,1]],
  ['four','Half the Isles','Finish four rescues in one campaign.',70,s=>[tide(s).size,4]],
  ['dam','Hold Back the Flood','Save the dam.',60,s=>tide(s).has(6)],
  ['cast-off','Cast Off','Leave the isles and reach the epilogue.',50,s=>s.obj('last-tide-v1').end===true],
  ['all','All Hands Home','Leave with all 24 people aboard.',220,s=>s.obj('last-tide-v1').end===true&&tide(s).size===8]
 ],
 'puff-pile':[
  ['score','Puff Piece','Score 500 points.',25,s=>[num(s.obj('puff-pile-v1').best),500]],
  ['score-2000','Pile Driver','Score 2,000 points.',90,s=>[num(s.obj('puff-pile-v1').best),2000]],
  ['score-6000','Fluff Mountain','Score 6,000 points.',220,s=>[num(s.obj('puff-pile-v1').best),6000]],
  ['frost','Cold Puff','Discover Frost.',50,s=>num(s.obj('puff-pile-v1').topTier)>=5],
  ['king','Long Live the King','Discover King Puff.',260,s=>num(s.obj('puff-pile-v1').topTier)>=8]
 ],
 'mothwire':[
  ['first','Moth to a Flame','Catch 10 moths in one run.',20,s=>[num(s.obj('mothwire-v1').record),10]],
  ['thirty','Net Gain','Catch 30 moths in one run.',70,s=>[num(s.obj('mothwire-v1').record),30]],
  ['sixty','Lantern Keeper','Catch 60 moths in one run.',150,s=>[num(s.obj('mothwire-v1').record),60]],
  ['queen','Audience With the Queen','Reach the eighth night.',200,s=>num(obj(s.obj('mothwire-v1').checkpoint).wave)>=7]
 ]
};

/** All per-game definitions as flat rows with full ids. */
export function gameAchievementDefs(){
 const rows=[];
 for(const [gameId,defs]of Object.entries(GAME_ACHIEVEMENTS))for(const [slug,title,description,tokens,test]of defs)rows.push({id:'g:'+gameId+':'+slug,gameId,title,description,tokens,test});
 return rows;
}
/** The listed number is Tokens; XP is half that, rounded to fives. The tier is just a label. */
export function rewardForTokens(tokens){return {tier:tokens>=180?'gold':tokens>=75?'silver':'bronze',tokens,xp:Math.max(5,Math.round(tokens/2/5)*5)};}
const REWARD_BY_ID=new Map(gameAchievementDefs().map(d=>[d.id,rewardForTokens(d.tokens)]));
/** Reward for a per-game achievement id, or null. */
export function gameAchievementReward(id){return REWARD_BY_ID.get(id)||null;}
/** Runs one test safely and returns {current,target,unlocked}. */
export function measure(test,reader){
 let r;try{r=test(reader);}catch{r=false;}
 if(Array.isArray(r)){const target=Math.max(1,num(r[1])),current=Math.min(num(r[0]),target);return {current,target,unlocked:current>=target};}
 return {current:r?1:0,target:1,unlocked:!!r};
}
