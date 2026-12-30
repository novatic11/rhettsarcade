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
const mech=s=>s.obj('mech-frontlines-save-v1');
const mechWave=s=>Math.max(0,...list(mech(s).best).map(num));
const mechTotal=k=>s=>num(obj(mech(s).tot)[k]);
const uc2=s=>s.obj('undercroft2-save-v1');
const UC2_CHARS=['lampwright','tinker','penitent','thief'];
const UC2_WARDENS=['choir','bishop','astrolabe','bloom','saint','digger','siren','carillon','mothqueen','abbot','rival'];

// Guanlong Rush banks run records alongside the closet. Older saves still have distance and skin IDs.
const rushRecord=key=>s=>num(obj(s.obj('guanlongCloset').records)[key]);
const rushDistance=s=>Math.max(s.num('guanlongBest'),rushRecord('distance')(s));
const rushSkins=s=>new Set(list(s.obj('guanlongCloset').owned).filter(id=>Number.isInteger(id)&&id>=1&&id<=18)).size;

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
  ['collection','Full Plumage','Unlock all 18 non-starter skins.',220,s=>[rushSkins(s),18]]
 ],
 'backrooms-for-science':[
  ['clocked-in','Clocked In','Survive your first night in Security Office 7.',25,brAch('n1')],
  ['rotation','Rotation Complete','Finish the five-night campaign on any difficulty.',120,s=>['easy','normal','hard'].some(d=>br(s,'beat_'+d)===true)],
  ['senior','Senior Researcher','Finish the campaign on Hard.',220,s=>br(s,'beat_hard')===true],
  ['game-master','Game Over, Game Master','Defeat the Game Master.',150,s=>br(s,'beat_gm')===true],
  ['party-pooper','Party Pooper','Defeat the Partyhost.',150,s=>br(s,'beat_ph')===true],
  ['all-endings','Every Way Out','See all three endings.',250,s=>{const e=obj(br(s,'endings'));return [!!e.aft||!!br(s,'beat_easy')||!!br(s,'beat_normal')||!!br(s,'beat_hard'),!!e.gm||!!br(s,'story_gm'),!!e.ph||!!br(s,'story_ph')].filter(Boolean).length>=3;}],
  ['true-ending','The True Ending','Get the True Ending.',300,s=>br(s,'beat_brx')===true],
  ['cake','Let Them Eat Cake','Escape Level Fun with all five cake slices.',110,brAch('cakes')],
  ['errands','Errand Runner','Finish every one of the Partypooper’s errands.',130,brAch('errands')],
  ['fumes','Running on Fumes','Survive a night with less than 5% power left.',90,brAch('fumes')],
  ['sweatbox','Sweatbox','Survive night 2 or later without ever switching on the fan.',90,brAch('sweat')],
  ['wrapped','Wrapped Up','Hide from the Partygoer patrol in a gift box or wardrobe.',30,brAch('hide')],
  ['cartographer','Cartographer','Survey 90% of an expedition level.',60,brAch('map')],
  ['field-guide','Complete Field Guide','Meet all 40 entities and fill the bestiary.',400,s=>[truthy(br(s,'met')),40]]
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
  ['challenge-all','Every Angle','Clear all twelve challenges.',280,s=>[uniq(so1(s).challenges),12]]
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
  ['mp-reign','Reign of Terror','Win 25 rounds as the boss in Be the Boss.',220,mp2('bossRounds',25)]
 ],
 'meridian-space-program':[
  ['liftoff','Liftoff','Launch your first rocket.',25,s=>[num(obj(s.obj(MSP).stats).launches),1]],
  ['home','Welcome Home','Bring a vessel home safely.',60,s=>[num(obj(s.obj(MSP).stats).recovered),1]],
  ['spacewalk','One Small Step','Take a spacewalk.',110,s=>[list(s.obj(MSP).crew).reduce((t,c)=>t+num(obj(c).evas),0),1]],
  ['missions','Mission Control','Complete five missions.',140,s=>[truthy(obj(s.obj(MSP).missions).done),5]],
  ['designs','On the Drawing Board','Save three rocket designs.',40,s=>[vals(s.obj(MSP).designs).filter(v=>v&&typeof v==='object'&&Object.keys(v).length).length,3]],
  ['tech','Better Ways to Fly','Research ten technologies.',130,s=>[Object.entries(obj(s.obj(MSP).tech)).filter(([id,v])=>id!=='start'&&v===true).length,10]],
  ['science','Research Department','Bring home 1,000 science.',120,s=>[num(s.obj(MSP).totalScience),1000]],
  ['questions','A Universe of Questions','Bring home 10,000 science.',400,s=>[num(s.obj(MSP).totalScience),10000]]
 ],
 'slide-between':[
  ['first','Between the Doors','Set a winning time on any course.',25,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,1]],
  ['ten','Door to Door','Set winning times on ten courses.',90,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,10]],
  ['fifty','Well Travelled','Set winning times on fifty courses.',200,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,50]],
  ['all','Every Door Opened','Set winning times on all 99 courses.',500,s=>[vals(s.obj('sb.best')).filter(v=>num(v)>0).length,99]]
 ],
 'neon-slip':[
  ['podium','On the Podium','Earn your first medal.',35,s=>s.list('neon-slip-medals').some(Boolean)],
  [180,'Gold Standard','Earn all three medals.','gold',s=>[s.list('neon-slip-medals').filter(Boolean).length,3]],
  ['dressed','Dressed to Slip','Unlock three skins from the shop.',40,s=>[uniq(s.obj('neon-slip-collection-v1').owned),3]],
  ['closet','Neon Wardrobe','Unlock ten skins from the shop.',120,s=>[uniq(s.obj('neon-slip-collection-v1').owned),10]],
  ['classic','Old School','Set a score in Classic mode.',30,s=>s.num('neon-slip-classic-best')>0]
 ],
 'stellar-forge':[
  ['contact','First Contact','Make first contact in Stellar Forge.',20,forgeAch('a1')],
  ['automated','Fully Automated','Let the forge run itself.',90,forgeAch('a19')],
  ['grand-tour','Grand Tour','Visit every world on the star map.',130,forgeAch('a24')],
  ['twin-suns','Three Worlds, Two Suns','Settle all three worlds of the Vigil system.',220,forgeAch('vigil_all')],
  ['rift','A Rift in the Sky','Open the fourth wormhole.',150,forgeAch('wormhole_4')],
  ['ashes','From the Ashes','Let your star be reborn for the first time.',120,forgeAch('rebirth_1')],
  ['eternal','Eternal Return','Reach your tenth rebirth.',350,forgeAch('rebirth_10')],
  ['trillion','Trillion and Beyond','Earn a trillion credits.',400,forgeAch('a16')]
 ],
 'the-undercroft':[
  ['first-light','First Light','Carry your first ember out of the dark.',20,s=>[num(s.obj('undercroft-save').embers),1]],
  ['ten','Down We Go','Reach room ten.',60,s=>[num(s.obj('undercroft-save').best),10]],
  ['twenty-five','Deeper Still','Reach room twenty-five.',150,s=>[num(s.obj('undercroft-save').best),25]],
  ['fifty','Where the Light Ends','Reach room fifty.',350,s=>[num(s.obj('undercroft-save').best),50]],
  ['hoard','Ember Hoard','Hold 250 embers at once.',120,s=>[num(s.obj('undercroft-save').embers),250]]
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
  ['wormhole','The Short Way Round','Build two Wormhole Gates.',300,s=>[vals(rb2c(s).stations).filter(q=>obj(q).gate).length,2]]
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
  ['every-star','Every Star in the Sky','Light all 82 stars in your Galaxy.',400,s=>[sf2Stars(s),82]]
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
  ['all-endings','Case Closed','Find all three endings.',450,s=>[bfsvEnds(s),3]]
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
  ['medals','Decorated','Collect all 24 medals.',400,s=>[uniq(mech(s).medals),24]]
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
  ['kindled','Kindled','Collect 500 embers in total.',90,s=>[num(uc2(s).totalEmbers),500]]
 ],
 'car-spleef':[
  ['standing','Still Standing','Be the last car on the board.',30,s=>[num(s.obj('car-spleef-stats-v1').wins),1]],
  ['regular','Floor Is Optional','Win ten rounds.',90,s=>[num(s.obj('car-spleef-stats-v1').wins),10]],
  ['hundred-races','Demolition Regular','Drive in 100 rounds.',100,s=>[num(s.obj('car-spleef-stats-v1').races),100]],
  ['legend','Last Car Rolling','Win fifty rounds.',220,s=>[num(s.obj('car-spleef-stats-v1').wins),50]]
 ],
 'car-spleef-3d':[
  ['dimension','A New Dimension','Win your first race.',30,s=>[num(s.obj('rhettsArcade.carSpleef3d').wins),1]],
  ['five-arenas','Changing Ground','Win on five different arenas.',70,s=>[vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>0).length,5]],
  ['fifteen-arenas','World Tour','Win on fifteen different arenas.',140,s=>[vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>0).length,15]],
  ['all-arenas','Every Floor Falls','Win on all thirty arenas.',400,s=>[vals(s.obj('rhettsArcade.carSpleef3d').mapWins).filter(v=>num(v)>0).length,30]],
  ['home-arena','Home Turf','Win five times on the same arena.',80,s=>[Math.max(0,...vals(s.obj('rhettsArcade.carSpleef3d').mapWins).map(num)),5]]
 ],
 'crazy-sort':[
  ['cool','Keep Your Cool','Sort 25 bombs in one round.',35,s=>[Math.max(0,...vals(s.obj('crazysort.v1').best).map(num)),25]],
  ['pressure','Sorted Under Pressure','Sort 75 bombs in one round.',110,s=>[Math.max(0,...vals(s.obj('crazysort.v1').best).map(num)),75]],
  ['whisperer','Bomb Whisperer','Sort 150 bombs in one round.',230,s=>[Math.max(0,...vals(s.obj('crazysort.v1').best).map(num)),150]],
  ['every-mode','Mode Hopper','Set a best score in three different modes.',80,s=>[vals(s.obj('crazysort.v1').best).filter(v=>num(v)>0).length,3]]
 ],
 'arcade-tycoon':[
  ['opening','Grand Opening','Keep your arcade open for a week.',25,s=>[proto('arcade-tycoon','day')(s),7]],
  ['second','Neighborhood Favorite','Open your second location.',60,s=>[proto('arcade-tycoon','level')(s),1]],
  ['fourth','Across Town','Open your fourth location.',140,s=>[proto('arcade-tycoon','level')(s),3]],
  ['hundred-k','Coin-Op Mogul','Earn 100,000 in lifetime takings.',110,s=>[proto('arcade-tycoon','totalEarned')(s),100000]],
  ['million','Arcade Empire','Earn a million in lifetime takings.',350,s=>[proto('arcade-tycoon','totalEarned')(s),1000000]],
  ['year','Open All Year','Keep your arcade running for 100 days.',200,s=>[proto('arcade-tycoon','day')(s),100]]
 ],
 'ducks-vs-dogs':[
  ['first-duck','New Recruit','Earn your first campaign duck.',20,s=>[truthy(s.obj(DVD).campaignMedals),1]],
  ['half','Half the Pond','Earn fifteen campaign ducks.',120,s=>[truthy(s.obj(DVD).campaignMedals),15]],
  ['campaign','The Whole Campaign','Earn all thirty campaign ducks.',250,s=>[truthy(s.obj(DVD).campaignMedals),30]],
  ['gold-ten','Golden Feathers','Earn ten gold medals.',130,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD').length,10]],
  ['all-gold','All That Glitters','Earn a gold medal on every campaign level.',450,s=>[vals(s.obj(DVD).campaignMedals).filter(v=>v==='GOLD').length,30]],
  ['endless','Hold the Pond','Reach Endless wave 10.',110,s=>[num(s.obj(DVD).bestEndless),10]],
  ['endless-25','The Long Night','Reach Endless wave 25.',240,s=>[num(s.obj(DVD).bestEndless),25]]
 ],
 'ducks-vs-dogs-2':[
  ['paddle','First Paddle','Clear your first level.',20,s=>[dvd2Clears(s),1]],
  ['world-one','Sunny Days','Clear all eight levels in World 1.',70,s=>[dvd2Clears(s,id=>id.startsWith('1-')),8]],
  ['half','Quite the Adventure','Clear 24 levels.',140,s=>[dvd2Clears(s),24]],
  ['finale','The Last Pond','Clear the final level of World 6.',220,s=>dvd2Clears(s,id=>id==='6-8')>0],
  ['all','Six Worlds, One Flock','Clear all 48 levels.',450,s=>[dvd2Clears(s),48]],
  ['twenty','Feathered Friends','Collect 20 ducks.',120,s=>[uniq(s.obj(DVD2).owned),20]],
  ['flock','The Whole Flock','Collect all 34 ducks.',400,s=>[uniq(s.obj(DVD2).owned),34]],
  ['slots','A Bigger Team','Buy all three loadout expansions.',110,s=>[['slot6','slot7','slot8'].filter(k=>obj(s.obj(DVD2).items)[k]===true).length,3]]
 ],
 'deep-signal':[
  ['deep','Into the Deep','Reach sector 5.',40,s=>[proto('deep-signal','bestDepth')(s),5]],
  ['blue','Below the Blue','Reach sector 10.',110,s=>[proto('deep-signal','bestDepth')(s),10]],
  ['unknown','Into the Unknown','Reach sector 20.',240,s=>[proto('deep-signal','bestDepth')(s),20]],
  ['signal','Loud and Clear','Score 5,000 points on one dive.',120,s=>[proto('deep-signal','best')(s),5000]]
 ],
 'cargo-swing':[
  ['first-load','First Load','Land your first crate on the deck.',15,s=>[proto('cargo-swing','bestCargo')(s),1]],
  ['steady','Steady Hands','Stack ten crates in one run.',50,s=>[proto('cargo-swing','bestCargo')(s),10]],
  ['feather','Feather Drop','Make a perfect drop: dead centre, barely a bump.',40,s=>[proto('cargo-swing','perfects')(s),1]],
  ['night','Night Freight','Sail on until the lights come on at Night Freight.',90,s=>[proto('cargo-swing','bestPort')(s),3]],
  ['balanced','Perfectly Balanced','Stack twenty-five crates in one run.',130,s=>[proto('cargo-swing','bestCargo')(s),25]],
  ['perfect-25','Smooth Operator','Make 25 perfect drops.',160,s=>[proto('cargo-swing','perfects')(s),25]],
  ['last-boat','Last Boat Home','Make it through the storm to the fifth port.',220,s=>[proto('cargo-swing','bestPort')(s),5]],
  ['skyscraper','Skyscraper','Stack fifty crates in one run.',350,s=>[proto('cargo-swing','bestCargo')(s),50]]
 ],
 'pocket-heist':[
  ['score','The First Score','Crack your first job.',20,s=>[proto('pocket-heist','cleared')(s),1]],
  ['chapter','Chapter Closed','Clear the first chapter of ten jobs.',60,s=>[proto('pocket-heist','cleared')(s),10]],
  ['fifty','A Clean Getaway','Clear fifty jobs.',150,s=>[proto('pocket-heist','cleared')(s),50]],
  ['master','Master Thief','Finish all 100 jobs.',450,s=>[proto('pocket-heist','cleared')(s),100]],
  ['ghost','Like a Ghost','Earn a perfect three-star rating on a job.',45,s=>stars('pocket-heist','medals')(s).some(v=>v>=3)],
  ['kitted','Kitted Out','Own every piece of gear.',130,s=>[truthy(s.obj('pocket-heist-prototype-v1').gear),6]]
 ],
 'ricochet-club':[
  ['angle','A Beautiful Angle','Earn three stars on a table.',35,s=>stars('ricochet-club','stars')(s).some(v=>v>=3)],
  ['club','First Club Card','Clear all ten tables in the first club.',60,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),10]],
  ['four-clubs','Members Only','Clear forty tables.',140,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),40]],
  ['legend','Clubhouse Legend','Clear all 80 tables.',400,s=>[Math.max(0,proto('ricochet-club','level')(s)-1),80]],
  ['stars','Bank Shot Artist','Collect 120 stars.',220,s=>[stars('ricochet-club','stars')(s).reduce((a,b)=>a+Math.min(3,b),0),120]]
 ],
 'parcel-panic':[
  ['first','Special Delivery','Finish your first route.',20,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),1]],
  ['perfect','Signed, Sealed, Delivered','Earn three stars on a route.',45,s=>stars('parcel-panic','stars')(s).some(v=>v>=3)],
  ['thirty','Rush Hour Regular','Finish thirty routes.',140,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),30]],
  ['all','Dispatch Master','Finish all sixty routes.',400,s=>[Math.max(0,proto('parcel-panic','level')(s)-1),60]],
  ['daily','Daily Driver','Play a Daily route.',30,s=>!!s.obj('parcel-panic-prototype-v1').daily]
 ],
 'odd-hours':[
  ['first','First Shift','Survive your first night at the museum.',30,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),1]],
  ['midweek','Midweek Blues','Survive four different nights.',110,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),4]],
  ['week','The Whole Week','Survive all seven nights.',300,s=>[truthy(s.obj('odd-hours-prototype-v1').nights),7]],
  ['eyes','Nothing Gets Past You','Score 1,500 in one shift.',120,s=>[proto('odd-hours','best')(s),1500]]
 ],
 'rustbound':[
  ['outpost','Outpost','Build five buildings.',30,s=>[list(s.obj('rustbound-save-v1').buildings).length,5]],
  ['colony','A Place Among the Stars','Build twenty buildings.',110,s=>[list(s.obj('rustbound-save-v1').buildings).length,20]],
  ['industry','Industrial Revolution','Build sixty buildings.',240,s=>[list(s.obj('rustbound-save-v1').buildings).length,60]]
 ],
 // Archives
 'rustbound-2':[
  ['second-world','A Second World','Land somewhere beyond Cinder.',120,s=>list(obj(obj(s.obj('rustbound-2-demo-v1').campaign).progress).landed).some(id=>typeof id==='string'&&id!=='cinder')],
  ['footprints','Leave Your Footprints','Land on five different worlds.',240,s=>[uniq(obj(obj(s.obj('rustbound-2-demo-v1').campaign).progress).landed),5]]
 ],
 'the-rooms-between':[
  ['wanderer','Wanderer','Start a journey through the rooms.',20,s=>s.list('trb:index').length>0],
  ['lost','Lost for a While','Spend an hour inside one journey.',120,s=>s.list('trb:index').some(w=>num(obj(w).elapsed)>=3600)],
  ['many','Many Doors','Keep three journeys going at once.',80,s=>[s.list('trb:index').length,3]]
 ],
 'switchyard':[
  ['all-aboard','All Aboard','Deliver 100 trains.',130,s=>[num(swy(s).delivered),100]],
  ['clean','Clean Shift','Finish a clean ranked shift with ten deliveries.',110,s=>list(swy(s).unlocked).includes('midnight')],
  ['gilded','Gilded','Earn a gold medal on any board.',180,s=>list(swy(s).unlocked).includes('gold')||vals(swy(s).records).some(r=>obj(r).medal==='GOLD')],
  ['every-board','Every Board','Finish a ranked shift on every board.',220,s=>list(swy(s).unlocked).includes('glacier')]
 ],
 'stardust-foundry':[
  ['million','Stardust Millionaire','Collect a million stardust in total.',110,s=>[num(s.obj('stardust-foundry-v1').total),1e6]],
  ['fleet','Full Fleet','Own at least one of every ship.',90,s=>[list(s.obj('stardust-foundry-v1').counts).filter(v=>num(v)>0).length,6]],
  ['upgrades','Fully Upgraded','Buy every upgrade.',180,s=>[list(s.obj('stardust-foundry-v1').upgrades).filter(v=>v===true).length,4]]
 ],
 'frontier':[
  ['orbit','Reach for Orbit','Research orbital technology.',120,s=>list(frontier(s).tech).includes('orbit')],
  ['growing','A Growing Town','Grow the colony to 20 people.',100,s=>[num(frontier(s).pop),20]],
  ['established','Colony Established','Complete the colony goal.',250,s=>frontier(s).won===true]
 ],
 'squircle-siege':[
  ['first','Squircle Defender','Win on any map.',30,s=>Object.keys(sqProgress(s)).length>0],
  ['five','Map Maker','Win on five different maps.',120,s=>[Object.values(sqProgress(s)).filter(v=>Object.keys(obj(v)).length).length,5]],
  ['ultimate','Ultimate Defense','Win a map in Ultimate mode.',240,s=>Object.values(sqProgress(s)).some(v=>Object.keys(obj(v)).some(k=>k.endsWith(':ultimate')))]
 ],
 'afterimage':[
  ['ghost','Ghost of a Chance','Score 500 points.',30,s=>[num(s.obj('afterimage-prototype-v1').best),500]],
  ['echo','Echo Chamber','Score 2,000 points.',110,s=>[num(s.obj('afterimage-prototype-v1').best),2000]]
 ],
 'midnight-kitchen':[
  ['service','First Service','Score 500 points.',30,s=>[num(s.obj('midnight-kitchen-prototype-v1').best),500]],
  ['chef','Chef’s Kiss','Score 2,000 points.',110,s=>[num(s.obj('midnight-kitchen-prototype-v1').best),2000]]
 ],
 'laserline':[
  ['first','Spark','Clear your first circuit.',20,s=>[proto('laserline','cleared')(s),1]],
  ['all','Light Work','Clear all six circuits.',130,s=>[proto('laserline','cleared')(s),6]]
 ],
 'bridgewright':[
  ['span','First Span','Clear the first crossing.',20,s=>[Math.max(0,proto('bridgewright','level')(s)-1),1]],
  ['engineer','Civil Engineer','Clear five crossings.',110,s=>[Math.max(0,proto('bridgewright','level')(s)-1),5]]
 ],
 'cloudkeeper':[
  ['calm','Calm Skies','Clear the first sky.',20,s=>[Math.max(0,proto('cloudkeeper','level')(s)-1),1]],
  ['keeper','Keeper of Clouds','Clear five skies.',110,s=>[Math.max(0,proto('cloudkeeper','level')(s)-1),5]]
 ],
 'starball':[
  ['rolling','Keep It Rolling','Score 1,000 points.',30,s=>[proto('starball','best')(s),1000]],
  ['wizard','Starball Wizard','Score 10,000 points.',200,s=>[proto('starball','best')(s),10000]]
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
