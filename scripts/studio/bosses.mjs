// Bosses made for Arcade Studio: pixel bosses drawn by hand as character maps (left half, mirrored),
// and cartoon bosses assembled from Kenney's CC0 Monster Builder parts.
// Pixel map: '.' empty, letters look up the boss palette. A dark outline is added automatically.
export const pixelBosses=[
{id:'px-boss-slime-king',name:'Slime King',themes:['fantasy','horror'],pal:{g:'#4ecb71',G:'#2f9e58',l:'#9df0a8',y:'#ffd23f',Y:'#e0932c',r:'#ff5a4e',w:'#ffffff',k:'#1d2b3a',m:'#8a2f46'},rows:[
'...........y','.....y....yy','.....yy..yyr','.....yyyyyyr','.....yYyyYyy','.....YYYYYYY','.......ggggg','.....ggglllg','....ggllgggg','...gglgggggg','..gglggggggg','..glggwwwggg','.gggggwkwggg','.ggggkwkkggg','gggggkkkkggg','gggggggggggg','ggggggkggggg','ggGggggkmmmm','ggGggggmwmwm','gGGGgggmmmmm','gGGGGggggmmm','GGGGGGGggggg','.GGGGGGGGGGG']},
{id:'px-boss-demon',name:'Cinder Demon',themes:['horror','fantasy'],pal:{r:'#d6404e',R:'#9c2740',o:'#ff8a3c',y:'#ffe066',k:'#20141f',h:'#f1e3c6',H:'#c5a97e',w:'#ffffff'},rows:[
'h...........','hh..........','hhh.........','.hhH........','.HhhH..rrrrr','..HHhrrrrrrr','...HHrrrrrrr','....rrrrrrrr','....rkkrrrrr','....ryykkrrr','....rryyykrr','R...rrrrrrrr','RR..rrrrrrrR','RRR.rrrkkkkk','RRRRRrrkwkwk','RrRRRrrkoook','RrrRRrrkkkkk','Rr.RRRrrrrrr','R..RRRRrrooo','R...RRRRrroo','....RRRRRrrr','....RR.RRRRR','...RRR..RRRR','...hhh......']},
{id:'px-boss-golem',name:'Stone Golem',themes:['fantasy','industrial','nature'],pal:{s:'#9aa7b5',S:'#6f7d8f',d:'#4c5768',l:'#c6d2dd',c:'#4fe3ff',C:'#1f9fd0',g:'#5aa35a'},rows:[
'.......sssss','......slllss','......ssssss','......sddSss','......sccdss','......sCCdss','..lll.sSSsss','.lssslsssddd','lsgssslsssss','lggsssSsssss','ssssSSSsslll','sssSS.SslCcc','SssS..SslcCC','SssS..SsslCc','SsS...SSssll','SsSS..SSSsss','sssS...SSSss','lsssS..SSddd','lsssS..sssSd','dsdSd..sssS.','......SsssS.','......SSSSS.','.....dddddd.']},
{id:'px-boss-eye',name:'Eye Tyrant',themes:['horror','scifi'],pal:{p:'#8d5bd1',P:'#633a9e',l:'#b98bf0',w:'#f6f1ff',v:'#ffb3c0',i:'#ffcf3f',I:'#e08a24',k:'#1b1230',t:'#e2d6b8'},rows:[
'.w....w....w','.kw...kw...k','.pp...pp...p','..p...pp...p','..pp..pppppp','...ppppppppp','..pplllppppp','.pplppwwwwww','.plppwwwwwww','pppPwwvwwiii','pppPwwwwiIII','pppPwvwwiIkk','pppPwwwwiIkk','pppPwwwwiIII','pppPPwvwwiii','pPpPPwwwwwww','.PPpPPPwwwww','.PPPkkkPPPPP','..PPktktktkt','...PPkkkkkkk','....PPPPPPPP','......PPPPPP']},
{id:'px-boss-wyrm',name:'Frost Wyrm',themes:['ice','fantasy'],pal:{b:'#4f9be8',B:'#2c64b8',l:'#a5dcff',w:'#ffffff',y:'#ffd84a',k:'#122040',r:'#ff6b81',h:'#e8f4ff'},rows:[
'h.........h.','hh.......hh.','.hh.....hhb.','.hhb...bbbbb','..bbbbbbbbbb','.bblbbbbbbll','.bbbbbbbblll','bbkkkbbbbbll','bbkyykbbbbbb','bbbkkbbbbbbb','BbbbbbbbbbBB','BBbbbbbbbbbb','.BBbbbbbkkbb','..Bwbwbwbwbw','..BkkkkkkkkK'.replace('K','k'),'..Bkrrrrrrrr','..BwkwkwkwkW'.replace('W','w'),'...BBBBBBBBB','l...BBllllll','ll..BBbbbbbb','lll.BBllllll','.llBBBbbbbbb','..BBBB.BBBBB']},
{id:'px-boss-pumpkin',name:'Harvest Horror',themes:['farm','horror'],pal:{o:'#f08a2c',O:'#c05f1b',l:'#ffb65a',g:'#4f8f3a',G:'#2f5f28',y:'#ffef7a',k:'#2a1409',b:'#7a5230'},rows:[
'..........gg','.........ggG','......gg.gG.','....gggggGgg','..oooogoogoo','.oolooooolOo','oolooooolOoo','ooloyyoooOoo','olooyyyyoOoo','olOoykkyyOoo','ooOooyyyyOoo','ooOoooooOoyy','OoOoooooOyyy','Ooyoyoyoyoyo','OoyyyyyyyyyO','.OyyyyyyyyOO','.OOyOyOyOyOO','..OOOOOOOOOO','...bbOOOOOOO','..bb.b..bbbb','.bb..bb.b..b','.b....b.b...']}
];
/** Cartoon bosses: layers of [part, x, y, width, options] on a 320x340 canvas. */
const B='2d/Monster Builder Pack/Double/';
export const toonBosses=[
 {id:'ct-boss-blobzilla',name:'Blobzilla',themes:['fantasy','nature'],c:'green',body:'D',arm:'E',leg:'C',horn:'horn_large',eyes:['eye_yellow','eye_yellow'],mouth:['mouthC','mouthF']},
 {id:'ct-boss-crusher',name:'Red Crusher',themes:['horror','industrial'],c:'red',body:'A',arm:'C',leg:'D',horn:'horn_large',eyes:['eye_angry_red','eye_angry_red'],mouth:['mouth_closed_fangs','mouthJ']},
 {id:'ct-boss-yeti',name:'Grumble Yeti',themes:['ice','nature'],c:'white',body:'F',arm:'D',leg:'C',horn:'horn_small',eyes:['eye_angry_blue','eye_angry_blue'],mouth:['mouth_closed_teeth','mouthB']},
 {id:'ct-boss-cyclops',name:'One-Eyed Wompus',themes:['fantasy','scifi'],c:'blue',body:'B',arm:'A',leg:'A',horn:'antenna_large',eyes:['eye_psycho_light'],mouth:['mouthD','mouthG']},
 {id:'ct-boss-shade',name:'Midnight Shade',themes:['horror'],c:'dark',body:'C',arm:'B',leg:'B',horn:'ear',eyes:['eye_red','eye_red'],mouth:['mouth_closed_teeth','mouthF']},
 {id:'ct-boss-sunny',name:'Sunny Menace',themes:['desert','candy'],c:'yellow',body:'E',arm:'D',leg:'E',horn:'ear_round',eyes:['eye_human_green','eye_human_green'],mouth:['mouthE','mouthH']}
].map(b=>{
 const K=b.c,arm=B+`arm_${K}${b.arm}`,leg=B+`leg_${K}${b.leg}`,det=B+`detail_${K}_${b.horn}`;
 const bw={A:200,B:204,C:170,D:210,E:130,F:180}[b.body],cx=180;
 const build=(mouth,lift)=>{const L=[];
  for(const s of [-1,1]){L.push([leg,cx+s*bw*.24,268,62,{flip:s<0,cy:1}]);L.push([det,cx+s*bw*.36,b.body==='E'?58:72,b.horn.includes('antenna')?34:70,{flip:s<0,cy:1}]);}
  for(const s of [-1,1])L.push([arm,cx+s*(bw*.5+8),172+lift,62,{flip:s<0,cy:1,rot:lift?s*-34:0}]);
  L.push([B+`body_${K}${b.body}`,cx,170,bw,{cy:1}]);
  if(b.eyes.length===1)L.push([B+b.eyes[0],cx,142,92,{cy:1}]);else for(const s of [-1,1])L.push([B+b.eyes[0],cx+s*38,142,56,{flip:s>0,cy:1}]);
  L.push([B+mouth,cx,212,b.body==='E'?70:92,{cy:1}]);return L;};
 return {...b,frames:{idle:[build(b.mouth[0],0)],attack:[build(b.mouth[1],-24)]}};
});
