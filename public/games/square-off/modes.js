// Difficulties and challenges. Normal is the original Square Off, number for number.
export const DIFFICULTIES={
  easy:{id:'easy',name:'Easy',tag:'TAKE IT SLOW',text:'Softer hits, slower bullets and an extra reroll every round.',hp:.7,damage:.6,rate:.82,bullets:.85,rerolls:1},
  normal:{id:'normal',name:'Normal',tag:'THE ORIGINAL',text:'Square Off the way it has always played.',hp:1,damage:1,rate:1,bullets:1,rerolls:0},
  hard:{id:'hard',name:'Hard',tag:'IT HITS BACK',text:'A tougher boss that shoots faster and hits harder.',hp:1.2,damage:1.35,rate:1.15,bullets:1.1,rerolls:0},
  insane:{id:'insane',name:'Insane',tag:'YOU ASKED FOR IT',text:'Everything turned up, and the boss starts with a bonus attack.',hp:1.4,damage:1.8,rate:1.3,bullets:1.2,rerolls:0,bonusAttack:true},
};
export const DIFFICULTY_ORDER=['easy','normal','hard','insane'];

// Short runs with one twist each. All of them use Normal numbers.
const challenge=(id,name,symbol,rounds,text,rules)=>({id,name,symbol,rounds,text,rules});
export const CHALLENGES=[
  challenge('fastforward','Fast Forward','»',3,'The whole fight runs 30% faster.',{fast:1.3}),
  challenge('purist','Peashooter Purist','●',4,'No new weapons. Make your peashooter count.',{noNew:true}),
  challenge('armory','Armory Overload','✦',4,'Start with 3 random extra weapons, but only 20 HP.',{extraWeapons:3,maxHp:20}),
  challenge('ice','Black Ice','❄',4,'You slip and slide. Plan your stops early.',{ice:true}),
  challenge('mirror','Mirror World','⇄',3,'Left is right and right is left.',{mirror:true}),
  challenge('lava','The Floor Is Lava','♨',4,'Touching the floor burns. Stay in the air.',{lava:true}),
  challenge('clock','Against the Clock','◷',4,'Beat every boss within 30 seconds.',{timeLimit:30}),
  challenge('featherlight','Featherlight','≋',3,'The third hit you take ends the run.',{maxHits:3}),
  challenge('upsidedown','Upside Down','⇅',3,'You fall up, and thrust pushes you down.',{invert:true}),
  challenge('double','Twice the Trouble','Ⅱ',4,'The boss takes a second, random upgrade every round.',{double:true}),
  challenge('lightsout','Lights Out','☾',3,'It is pitch black. You only see what is close.',{dark:true}),
  challenge('oneanddone','One and Done','!',3,'You have 1 HP. Any hit ends the run.',{maxHp:1,oneHp:true}),
];
export const challengeById=id=>CHALLENGES.find(c=>c.id===id)||null;
