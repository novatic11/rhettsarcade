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

// Achievements are worth more the harder they are. Anything not listed is bronze.
const GOLD=new Set(['full-library','ten-hours','hundred-launches','boss-fifteen','spleef-twenty-five','spleef3-all','sort-150','science-10000','flock-thirty','flock2-all','flock2-collection','beyond-collection','deep-twenty','tycoon-million','undercroft-25','parcel-2500','night-1500','switch-hundred','colony-established']);
const SILVER=new Set(['twenty-worlds','five-hours','fifty-launches','six-genres','archive-tour','boss-five','spleef-ten','spleef3-ten','spleef3-maps','sort-75','science-1000','meridian-tech','flock-fifteen','flock-endless','flock2-half','flock2-twenty','flock2-slots','heist-fifty','cargo-25','deep-ten','tycoon-four','five-landings','forge-ten','six-circuits','pinball-1000','rustbound-build','arcade-regular','ten-worlds','night-500','parcel-500']);
export const TIERS={
 bronze:{name:'Bronze',xp:50,tokens:20},
 silver:{name:'Silver',xp:100,tokens:40},
 gold:{name:'Gold',xp:200,tokens:80}
};
export function achievementTier(id){return GOLD.has(id)?'gold':SILVER.has(id)?'silver':'bronze';}
export function achievementReward(id){const tier=achievementTier(id);return {tier,...TIERS[tier]};}
export const QUEST_REWARD={xp:60,tokens:20};
/** Bonus for finishing all three of a day's quests. */
export const DAILY_BONUS={xp:60,tokens:30};
export const QUESTS_PER_DAY_REWARDED=3;

/** Reward ids stored on the server. */
export const rewardId={
 achievement:id=>'a:'+id,
 quest:(day,id)=>'q:'+day+':'+id,
 bonus:day=>'bonus:'+day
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
 {id:'pfp:researcher',kind:'pfp',pfp:'researcher',name:'Field Researcher',price:150,note:'Hazmat suit, clipboard, tape 07 running.'},
 {id:'pfp:captain-duck',kind:'pfp',pfp:'captain-duck',name:'Captain Duck',price:120,note:'Helmet on. The pond is safe.'},
 {id:'pfp:boss-square',kind:'pfp',pfp:'boss-square',name:'Boss Square',price:120,note:'Armored, orange and very sure of itself.'},
 {id:'pfp:astronaut',kind:'pfp',pfp:'astronaut',name:'Little Astronaut',price:100,note:'Ready for launch from the Meridian pad.'},
 {id:'pfp:cabinet',kind:'pfp',pfp:'cabinet',name:'Arcade Cabinet',price:80,note:'Insert coin. Big grin.'}
];
export const shopItem=id=>SHOP.find(item=>item.id===id)||null;
/** Theme ids that come free with every arcade. */
export const FREE_THEMES=['dark','blue','purple','xp','aero','retro'];
export const SHOP_THEMES=SHOP.filter(item=>item.kind==='theme').map(item=>item.theme);
export const PFPS=SHOP.filter(item=>item.kind==='pfp').map(item=>item.pfp);
export const pfpSrc=id=>PFPS.includes(id)?'/pfps/'+id+'.svg':null;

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
