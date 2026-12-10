// Profiles, XP, levels, Tokens and the Shop. Shared by the launcher and the server,
// so both agree on what every achievement and quest is worth and what each item costs.

/** XP needed to go from `level` to the next one. Starts at 100 and grows by 25 each level. */
export function xpForLevel(level){return 100+25*(Math.max(1,Math.floor(level))-1);}
/** Level details for a total XP amount. */
export function levelInfo(xp){
 let level=1,floor=0,total=Math.max(0,Math.floor(Number(xp)||0));
 while(level<999&&total>=floor+xpForLevel(level)){floor+=xpForLevel(level);level++;}
 const need=xpForLevel(level),into=total-floor;
 return {level,xp:total,into,need,left:need-into,progress:into/need};
}

import {gameAchievementReward} from './game-achievements.js';
// Achievements are worth more the harder they are. Anything not listed is bronze.
const GOLD=new Set(['full-library','ten-hours','hundred-launches','boss-fifteen','spleef-twenty-five','spleef3-all','sort-150','science-10000','flock-thirty','flock2-all','flock2-collection','beyond-collection','deep-twenty','tycoon-million','undercroft-25','parcel-2500','night-1500','switch-hundred','colony-established']);
const SILVER=new Set(['twenty-worlds','five-hours','fifty-launches','six-genres','archive-tour','boss-five','spleef-ten','spleef3-ten','spleef3-maps','sort-75','science-1000','meridian-tech','flock-fifteen','flock-endless','flock2-half','flock2-twenty','flock2-slots','heist-fifty','cargo-25','deep-ten','tycoon-four','five-landings','forge-ten','six-circuits','pinball-1000','rustbound-build','arcade-regular','ten-worlds','night-500','parcel-500']);
export const TIERS={
 bronze:{name:'Bronze',xp:50,tokens:20},
 silver:{name:'Silver',xp:100,tokens:40},
 gold:{name:'Gold',xp:200,tokens:80}
};
export function achievementTier(id){const game=gameAchievementReward(id);if(game)return game.tier;return GOLD.has(id)?'gold':SILVER.has(id)?'silver':'bronze';}
export function achievementReward(id){const game=gameAchievementReward(id);if(game)return {...game,name:TIERS[game.tier].name};const tier=achievementTier(id);return {tier,...TIERS[tier]};}
export const QUEST_REWARD={xp:60,tokens:20};
/** Bonus for finishing all five of a day's quests. */
export const DAILY_BONUS={xp:60,tokens:30};
export const QUESTS_PER_DAY_REWARDED=5;
/** Weekly quests are harder, so each one pays much more. */
export const WEEKLY_REWARD={xp:300,tokens:150};
export const WEEKLY_PER_WEEK_REWARDED=2;

/** Reward ids stored on the server. */
export const rewardId={
 achievement:id=>'a:'+id,
 quest:(day,id)=>'q:'+day+':'+id,
 bonus:day=>'bonus:'+day,
 weekly:(week,id)=>'w:'+week+':'+id
};

// ---------- Shop ----------
// Themes are launcher themes (themes.js/themes-shop.css). Profile pictures live in /pfps/.
export const SHOP=[
 {id:'theme:liminal',kind:'theme',theme:'liminal',name:'Liminal',price:500,note:'Damp carpet, mono-yellow wallpaper and a fluorescent hum. Recorded on tape 07.',ref:'The Backrooms'},
 {id:'theme:win95',kind:'theme',theme:'win95',name:'Windows 95',price:300,note:'A teal desktop, chunky grey bevels and navy title bars. Click Start.',ref:'Windows 95'},
 {id:'theme:gameboy',kind:'theme',theme:'gameboy',name:'Game Boy',price:350,note:'Four shades of green on a dot-matrix screen, in a grey plastic shell.',ref:'Game Boy'},
 {id:'theme:wii',kind:'theme',theme:'wii',name:'Wii Menu',price:400,note:'Rounded channels, soft grey stripes and that bright cyan glow.',ref:'Wii Menu'},
 {id:'theme:geocities',kind:'theme',theme:'geocities',name:'GeoCities',price:300,note:'Starfield wallpaper, Comic Sans and rainbow dividers. Under construction!',ref:'GeoCities'},
 {id:'theme:skeuo',kind:'theme',theme:'skeuo',name:'Skeuomorphism',price:450,note:'A wooden shelf, a felt banner, stitched leather and glossy buttons.',ref:'iOS 6'},
 {id:'theme:terminal',kind:'theme',theme:'terminal',name:'Terminal',price:350,note:'Green phosphor on black, scanlines and a blinking cursor. C:\\> _',ref:'green-screen terminals'},
 {id:'theme:aqua',kind:'theme',theme:'aqua',name:'Aqua',price:450,note:'Pinstripes, brushed metal and buttons that look like blue candy.',ref:'Mac OS X'},
 {id:'theme:vaporwave',kind:'theme',theme:'vaporwave',name:'Vaporwave',price:400,note:'A pink sunset, a neon grid and a marble bust somewhere nearby.',ref:'Vaporwave'},
 {id:'theme:notebook',kind:'theme',theme:'notebook',name:'Notebook',price:300,note:'Ruled paper, a red margin, blue pen and a sticky note or two.',ref:'a school notebook'},
 {id:'theme:blueprint',kind:'theme',theme:'blueprint',name:'Blueprint',price:350,note:'White linework on a blue grid. Every card drawn to scale.',ref:'engineering blueprints'},
 {id:'theme:newspaper',kind:'theme',theme:'newspaper',name:'Newspaper',price:400,note:'Bold headlines, thin column rules and ink on newsprint. Extra! Extra!',ref:'the morning paper'},
 {id:'pfp:researcher',kind:'pfp',pfp:'researcher',name:"Field Researcher",price:150,note:"Hazmat suit, clipboard, tape 07 running."},
 {id:'pfp:captain-duck',kind:'pfp',pfp:'captain-duck',name:"Captain Duck",price:120,note:"Helmet on. The pond is safe."},
 {id:'pfp:boss-square',kind:'pfp',pfp:'boss-square',name:"Boss Square",price:120,note:"Armored, orange and very sure of itself."},
 {id:'pfp:astronaut',kind:'pfp',pfp:'astronaut',name:"Little Astronaut",price:100,note:"Ready for launch from the Meridian pad."},
 {id:'pfp:cabinet',kind:'pfp',pfp:'cabinet',name:"Arcade Cabinet",price:80,note:"Insert coin. Big grin."},
 {id:'pfp:pixel-knight',kind:'pfp',pfp:'pixel-knight',name:"Pixel Knight",price:90,note:"Sixteen pixels of pure bravery.",style:'8-bit pixel art'},
 {id:'pfp:neon-tiger',kind:'pfp',pfp:'neon-tiger',name:"Neon Tiger",price:160,note:"Buzzing in pink, orange and cyan on a back-alley wall.",style:'Neon sign'},
 {id:'pfp:paper-fox',kind:'pfp',pfp:'paper-fox',name:"Paper Fox",price:140,note:"Cut, layered and glued in an autumn forest.",style:'Paper cutout'},
 {id:'pfp:stained-owl',kind:'pfp',pfp:'stained-owl',name:"Stained Glass Owl",price:180,note:"Jewel-toned glass held together with lead.",style:'Stained glass'},
 {id:'pfp:lowpoly-wolf',kind:'pfp',pfp:'lowpoly-wolf',name:"Low-Poly Wolf",price:150,note:"All angles, all attitude.",style:'Low-poly'},
 {id:'pfp:woodblock-wave',kind:'pfp',pfp:'woodblock-wave',name:"Woodblock Wave",price:170,note:"A curling wave carved and printed by hand.",style:'Woodblock print'},
 {id:'pfp:origami-crane',kind:'pfp',pfp:'origami-crane',name:"Origami Crane",price:110,note:"One square of paper, many careful folds.",style:'Origami'},
 {id:'pfp:blueprint-bot',kind:'pfp',pfp:'blueprint-bot',name:"Blueprint Bot",price:120,note:"Drawn to scale. Sheet 1 of 1.",style:'Blueprint'},
 {id:'pfp:pop-hero',kind:'pfp',pfp:'pop-hero',name:"Pop Art Hero",price:150,note:"KAPOW! Halftone dots and a domino mask.",style:'Pop art comic'},
 {id:'pfp:watercolor-jelly',kind:'pfp',pfp:'watercolor-jelly',name:"Watercolor Jelly",price:140,note:"Soft washes of pink drifting through blue.",style:'Watercolor'},
 {id:'pfp:chalk-rocket',kind:'pfp',pfp:'chalk-rocket',name:"Chalkboard Rocket",price:100,note:"Drawn at recess. 3… 2… 1…",style:'Chalkboard'},
 {id:'pfp:vapor-palm',kind:'pfp',pfp:'vapor-palm',name:"Vaporwave Palm",price:130,note:"A striped sunset over an endless neon grid.",style:'Vaporwave'},
 {id:'pfp:iso-island',kind:'pfp',pfp:'iso-island',name:"Isometric Isle",price:120,note:"A cozy island with one cottage and one tree.",style:'Isometric'},
 {id:'pfp:mosaic-turtle',kind:'pfp',pfp:'mosaic-turtle',name:"Mosaic Turtle",price:160,note:"Hundreds of tiny tiles, one happy turtle.",style:'Mosaic'},
 {id:'pfp:stitch-shroom',kind:'pfp',pfp:'stitch-shroom',name:"Cross-Stitch Shroom",price:110,note:"Stitched one X at a time in a wooden hoop.",style:'Cross-stitch'},
 {id:'pfp:clay-frog',kind:'pfp',pfp:'clay-frog',name:"Clay Frog",price:130,note:"Squishy, lumpy and covered in thumbprints.",style:'Claymation'},
 {id:'pfp:bauhaus-face',kind:'pfp',pfp:'bauhaus-face',name:"Bauhaus Face",price:100,note:"Circles, squares and triangles. Very modern.",style:'Bauhaus'},
 {id:'pfp:noir-detective',kind:'pfp',pfp:'noir-detective',name:"Noir Detective",price:170,note:"Rain on the window. Light through the blinds.",style:'Film noir'},
 {id:'pfp:sticker-cat',kind:'pfp',pfp:'sticker-cat',name:"Sticker Cat",price:90,note:"Die-cut, extra shiny and very cute.",style:'Kawaii sticker'},
 {id:'pfp:crystal-gem',kind:'pfp',pfp:'crystal-gem',name:"Crystal Gem",price:200,note:"Faceted, polished and catching every light.",style:'Glossy 3D'},
 {id:'pfp:sketch-dino',kind:'pfp',pfp:'sketch-dino',name:"Sketchbook Dino",price:80,note:"Doodled in the margin of math homework.",style:'Pencil sketch'},
 {id:'pfp:poster-peaks',kind:'pfp',pfp:'poster-peaks',name:"Poster Peaks",price:140,note:"Layered mountains from an old travel poster.",style:'Travel poster'},
 {id:'pfp:star-bear',kind:'pfp',pfp:'star-bear',name:"Constellation Bear",price:150,note:"Join the stars and a bear appears.",style:'Constellation'},
 {id:'pfp:graffiti-grin',kind:'pfp',pfp:'graffiti-grin',name:"Graffiti Grin",price:120,note:"Sprayed on brick, still dripping.",style:'Graffiti'},
 {id:'pfp:tarot-moon',kind:'pfp',pfp:'tarot-moon',name:"Tarot Moon",price:190,note:"Card XVIII, trimmed in gold.",style:'Tarot card'},
 {id:'pfp:so2-pip',kind:'pfp',pfp:'so2-pip',name:"Pip the Tinkerer",price:200,note:"The original square. No gimmicks, just good drafting.",game:'Square Off 2'},
 {id:'pfp:so2-vortrox',kind:'pfp',pfp:'so2-vortrox',name:"Vortrox the Wave",price:260,note:"Doesn’t fly. Zigzags.",game:'Square Off 2'},
 {id:'pfp:so2-tabby',kind:'pfp',pfp:'so2-tabby',name:"Tabby the Nine Lives",price:240,note:"Nine lives, and every hit costs exactly one.",game:'Square Off 2'},
 {id:'pfp:so2-boss',kind:'pfp',pfp:'so2-boss',name:"The Boss",price:300,note:"Shoulder cannons, a bad mood and a lot to prove.",game:'Square Off 2'},
 {id:'pfp:rb-lander',kind:'pfp',pfp:'rb-lander',name:"Cinder Lander",price:220,note:"Gold foil, four legs and a soft touchdown on Cinder.",game:'Rustbound'},
 {id:'pfp:rb-rover',kind:'pfp',pfp:'rb-rover',name:"Rover RB-1",price:200,note:"Six wheels, one camera and a lot of red dust.",game:'Rustbound'},
 {id:'pfp:rb-station',kind:'pfp',pfp:'rb-station',name:"Orbital Station",price:260,note:"Solar wings spread wide above a rust world.",game:'Rustbound'},
 {id:'pfp:bfs-smiler',kind:'pfp',pfp:'bfs-smiler',name:"The Smiler",price:280,note:"Entity 3. Don’t look at the smile too long.",game:'Backrooms: For Science'},
 {id:'pfp:bfs-partygoer',kind:'pfp',pfp:'bfs-partygoer',name:"Partygoer",price:260,note:"Entity 67. It would love for you to stay. =)",game:'Backrooms: For Science'},
 {id:'pfp:bfs-deathmoth',kind:'pfp',pfp:'bfs-deathmoth',name:"Deathmoth",price:240,note:"Entity 4. It really likes your flashlight.",game:'Backrooms: For Science'}
];
export const shopItem=id=>SHOP.find(item=>item.id===id)||null;
/** Theme ids that come free with every arcade. */
export const FREE_THEMES=['dark','blue','purple','xp','aero','retro'];
export const SHOP_THEMES=SHOP.filter(item=>item.kind==='theme').map(item=>item.theme);
export const PFPS=SHOP.filter(item=>item.kind==='pfp').map(item=>item.pfp);
export const pfpSrc=id=>PFPS.includes(id)?'/pfps/'+id+'.svg':null;

// ---------- Daily stock ----------
// The Shop sells three themes and ten profile pictures each day, the same for everyone.
// It restocks at midnight Central Time, like daily quests. Nothing on sale today was on sale
// yesterday: each day is dealt from the items the day before left out, starting at SHOP_EPOCH.
export const SHOP_THEMES_PER_DAY=3,SHOP_PFPS_PER_DAY=10,SHOP_ZONE='America/Chicago',SHOP_EPOCH='2026-12-01';
const shopDayFormat=new Intl.DateTimeFormat('en-CA',{timeZone:SHOP_ZONE,year:'numeric',month:'2-digit',day:'2-digit'});
/** The shop day (YYYY-MM-DD) in Central Time. */
export function shopDay(now=Date.now()){return shopDayFormat.format(now);}
/** Timestamp of the next restock (midnight Central Time, handles daylight saving). */
export function nextRestock(now=Date.now()){const day=shopDay(now);let lo=now,hi=now+27*3600e3;while(hi-lo>1){const mid=Math.floor((lo+hi)/2);if(shopDay(mid)===day)lo=mid;else hi=mid;}return hi;}
const nextDay=day=>{const [y,m,d]=day.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+1)).toISOString().slice(0,10);};
function seeded(seed){let h=1779033703^seed.length;for(let i=0;i<seed.length;i++){h=Math.imul(h^seed.charCodeAt(i),3432918353);h=h<<13|h>>>19;}return ()=>{h=Math.imul(h^h>>>16,2246822507);h=Math.imul(h^h>>>13,3266489909);h^=h>>>16;return (h>>>0)/4294967296;};}
function pick(list,n,random){const pool=[...list],out=[];while(pool.length&&out.length<n)out.push(pool.splice(Math.floor(random()*pool.length),1)[0]);return out;}
const THEME_IDS=SHOP.filter(i=>i.kind==='theme').map(i=>i.id),PFP_IDS=SHOP.filter(i=>i.kind==='pfp').map(i=>i.id);
let stockCache=null;
/** Item ids on sale on a given day: {day, themes, pfps}. */
export function dailyStock(day=shopDay()){
 if(typeof day!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(day))day=shopDay();
 if(day<SHOP_EPOCH){const random=seeded('shop:'+day);return {day,themes:pick(THEME_IDS,SHOP_THEMES_PER_DAY,random),pfps:pick(PFP_IDS,SHOP_PFPS_PER_DAY,random)};}
 let cur=stockCache&&stockCache.day<=day?stockCache:null;
 for(let d=cur?cur.day:SHOP_EPOCH;!cur||cur.day<day;d=nextDay(d)){
  if(cur&&d===cur.day)continue;
  const random=seeded('shop:'+d),prev=cur||{themes:[],pfps:[]};
  cur={day:d,themes:pick(THEME_IDS.filter(id=>!prev.themes.includes(id)),SHOP_THEMES_PER_DAY,random),pfps:pick(PFP_IDS.filter(id=>!prev.pfps.includes(id)),SHOP_PFPS_PER_DAY,random)};
 }
 stockCache=cur;
 return {day:cur.day,themes:[...cur.themes],pfps:[...cur.pfps]};
}
/** Whether an item is on sale right now. */
export function inStock(id,now=Date.now()){const s=dailyStock(shopDay(now));return s.themes.includes(id)||s.pfps.includes(id);}

// ---------- Usernames ----------
const RESERVED=new Set(['guest','admin','administrator','moderator','mod','system','staff','support','official','arcade','rhettsarcade','null','undefined','anonymous','you','owner']);
// Keep names friendly. Compared after removing digits/underscores and common letter swaps.
const BLOCKED=['fuck','shit','bitch','cunt','dick','cock','pussy','nigg','fag','slut','whore','rape','porn','penis','vagina','nazi','hitler','retard','kys','sex','tits','boob','asshole','dumbass','jackass'];
const ALLOWED_INSIDE=['class','pass','glass','grass','mass','bass','assist','asset','cassi','sussex','essex','scum','cucumber','document','circum','assassin','compass','embass','harass','lass','sassy','brass','crass','tassel','vassal','dickens','cockpit','peacock','hancock','shuttlecock','scunthorpe','grape','drape','trapeze','therapist','sextant','sexton','sussex','essex','titan','title','tithe','analy','bassoon','massive','passage','classic','ambassador'];
export function usernameKey(name){return String(name).toLowerCase();}
/** Returns an error message, or '' when the name is fine. */
export function usernameProblem(name){
 if(typeof name!=='string'||!name.length)return 'Choose a username.';
 if(name.length<3||name.length>16)return 'Use 3–16 characters.';
 if(!/^[A-Za-z0-9_]+$/.test(name))return 'Use letters, numbers and underscores only.';
 if(!/[A-Za-z]/.test(name))return 'Include at least one letter.';
 const key=usernameKey(name);
 if(RESERVED.has(key.replace(/_/g,'')))return 'That username is reserved. Try another one.';
 let plain=key.replace(/[_]/g,'').replace(/0/g,'o').replace(/1/g,'i').replace(/3/g,'e').replace(/4/g,'a').replace(/5/g,'s').replace(/7/g,'t').replace(/8/g,'b').replace(/[0-9]/g,'');
 for(const ok of ALLOWED_INSIDE)plain=plain.split(ok).join('-');
 if(BLOCKED.some(word=>plain.includes(word)))return 'Please choose a friendlier username.';
 return '';
}
