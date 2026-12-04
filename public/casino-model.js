// The Casino: games and payouts. Shared by the launcher and the server.
// The server rolls every result (int(n) gives a whole number from 0 to n-1) and calls play().
// The house edge is tuned with RIG and COIN_WIN below; the page never shows odds.

export const MIN_BET=5,MAX_BET=500;
/** Tokens paid instead when a rare prize would give items the player already owns. */
export const PRIZE_FALLBACK={theme:400,pfp:150};
export const PRIZES={
 theme:{name:'a free theme',count:1,kind:'theme'},
 pfp:{name:'a free profile picture',count:1,kind:'pfp'},
 pfp3:{name:'3 free profile pictures',count:3,kind:'pfp'}
};

// ---------- Lucky Reels (slots) ----------
// Three independent reels. Each stop is drawn from 20 equally likely positions.
export const REEL=[
 {id:'cherry',label:'Cherry',w:5},{id:'lemon',label:'Lemon',w:4},{id:'bell',label:'Bell',w:4},
 {id:'clover',label:'Clover',w:3},{id:'seven',label:'Seven',w:2},{id:'diamond',label:'Diamond',w:1},{id:'crown',label:'Crown',w:1}
];
export const REEL_SIZE=REEL.reduce((n,s)=>n+s.w,0);
/** Three of a kind pays these multiples of the bet. Three crowns also wins a free theme. */
export const SLOT_TRIPLE={cherry:5,lemon:10,bell:10,clover:20,seven:50,diamond:250,crown:25};
/** Exactly two cherries pays 2×. Any other pair gives the bet back. */
export const SLOT_PAIR={cherry:2,other:1};
function slotPay(reels){
 const [a,b,c]=reels;
 if(a===b&&b===c)return {mult:SLOT_TRIPLE[a],prize:a==='crown'?'theme':null,line:'triple'};
 const pair=a===b||a===c?a:b===c?b:null;
 if(pair)return {mult:pair==='cherry'?SLOT_PAIR.cherry:SLOT_PAIR.other,prize:null,line:'pair'};
 return {mult:0,prize:null,line:'none'};
}
function drawReel(int){let r=int(REEL_SIZE);for(const s of REEL){if(r<s.w)return s.id;r-=s.w;}}

// ---------- Prize Wheel ----------
// Each wedge's size on the wheel matches its chance exactly (weights out of 1000).
export const WHEEL_COST=50;
export const WHEEL=[
 {pay:0,w:74},{pay:100,w:40},{pay:25,w:62},{pay:500,w:10},{pay:50,w:60},{pay:75,w:40},
 {pay:0,w:74},{pay:150,w:20},{pay:25,w:62},{pay:50,w:60},{pay:'pfp3',w:2},{pay:75,w:40},
 {pay:0,w:74},{pay:100,w:40},{pay:25,w:62},{pay:250,w:22},{pay:50,w:60},{pay:75,w:40},
 {pay:0,w:74},{pay:150,w:20},{pay:25,w:64}
];
export const WHEEL_TOTAL=WHEEL.reduce((n,s)=>n+s.w,0);

// ---------- Plinko ----------
// The ball meets 12 rows of pegs and bounces left or right (50/50) at each one.
export const PLINKO_ROWS=12;
/** Payout multiple (in tenths) for each landing slot, left to right. */
export const PLINKO_PAY=[330,110,40,20,11,6,2,6,11,20,40,110,330];

// ---------- Coin Flip ----------
// 1 flip in 1,000 lands on its edge: you get your bet back plus a free profile picture.
// Otherwise the player's call wins COIN_WIN% of the time.
export const COIN_EDGE=1,COIN_SIDES=1000,COIN_PAY=195,COIN_WIN=20; // 1.95×, in hundredths

// ---------- Dice (roll under) ----------
// A fair roll from 1 to 100. Pick a target; win if the roll is under it.
export const DICE_MIN=5,DICE_MAX=96;
/** Payout in hundredths of the bet: 98 ÷ chance, rounded down. */
export const diceMult=target=>Math.floor(9800/(target-1));

// ---------- Scratch Card ----------
// Each card's prize is drawn first (weights out of 10,000), then the nine squares are laid out
// to show it: three matching squares win that prize.
export const SCRATCH_COST=25;
export const SCRATCH=[
 {pay:'theme',w:3},{pay:2500,w:5},{pay:500,w:40},{pay:250,w:150},{pay:100,w:520},{pay:50,w:1400},{pay:25,w:1900}
];
export const SCRATCH_TOTAL=10000;
export const SCRATCH_SYMBOLS=[25,50,100,250,500,2500,'theme'];

// ---------- Claw Machine ----------
// The grip strength is random. Weights out of 1,000.
export const CLAW_COST=30;
export const CLAW=[
 {id:'miss',name:'Nothing',pay:0,w:442},
 {id:'chick',name:'Little Chick',pay:15,w:200},
 {id:'frog',name:'Frog Plush',pay:30,w:180},
 {id:'octo',name:'Octopus Plush',pay:75,w:110},
 {id:'bear',name:'Giant Bear',pay:200,w:60},
 {id:'golden',name:'Golden Capsule',pay:'pfp',w:8}
];
export const CLAW_TOTAL=CLAW.reduce((n,s)=>n+s.w,0);

// ---------- Roulette ----------
// A single-zero wheel. Even-money bets pay 2×; zero pays 36×.
export const ROULETTE_ORDER=[0,32,15,19,4,21,2,25,17,34,6,27,13,36,11,30,8,23,10,5,24,16,33,1,20,14,31,9,22,18,29,7,28,12,35,3,26];
export const ROULETTE_RED=new Set([1,3,5,7,9,12,14,16,18,19,21,23,25,27,30,32,34,36]);
export const ROULETTE_BETS={red:{name:'Red',pay:2},black:{name:'Black',pay:2},even:{name:'Even',pay:2},odd:{name:'Odd',pay:2},zero:{name:'Zero',pay:36}};
export function rouletteWins(bet,num){
 if(bet==='zero')return num===0;if(num===0)return false;
 return bet==='red'?ROULETTE_RED.has(num):bet==='black'?!ROULETTE_RED.has(num):bet==='even'?num%2===0:num%2===1;
}

// ---------- Horse Race ----------
export const HORSES=[{name:'Thunder',color:'#e23b3b'},{name:'Biscuit',color:'#ee8320'},{name:'Comet',color:'#22a565'},{name:'Duchess',color:'#3b6fd6'},{name:'Pickles',color:'#8656ef'}];
export const HORSE_PAY=48; // 4.8×, in tenths

// ---------- Rocket ----------
// Pick a cash-out multiplier before launch. The rocket climbs until it blows up.
export const ROCKET_MIN=110,ROCKET_MAX=5000; // hundredths: 1.10× to 50×

// ---------- Treasure Chests ----------
export const CHEST_COST=40;
export const CHEST=[
 {pay:'theme',w:4},{pay:400,w:60},{pay:160,w:500},{pay:80,w:1800},{pay:40,w:2400},{pay:20,w:2600},{pay:0,w:2636}
];
export const CHEST_TOTAL=CHEST.reduce((n,c)=>n+c.w,0);

// ---------- Skee-Ball ----------
export const SKEE_COST=20;
export const SKEE=[
 {hole:'gutter',pay:0,w:2500},{hole:10,pay:10,w:2600},{hole:20,pay:20,w:2000},{hole:30,pay:30,w:1500},
 {hole:40,pay:40,w:800},{hole:50,pay:50,w:400},{hole:100,pay:100,w:190},{hole:'secret',pay:'pfp',w:10}
];
export const SKEE_TOTAL=SKEE.reduce((n,c)=>n+c.w,0);

const pick=(list,total,int)=>{let r=int(total);for(let i=0;i<list.length;i++){if(r<list[i].w)return i;r-=list[i].w;}return list.length-1;};

export const GAMES=[
 {id:'slots',name:'Lucky Reels',kind:'bet',blurb:'Three reels, seven symbols. Pairs push, cherries double, three crowns win a free theme.'},
 {id:'wheel',name:'Prize Wheel',kind:'fixed',cost:WHEEL_COST,blurb:'Give it a spin. The thin gold wedge is a mystery bundle of 3 free profile pictures.'},
 {id:'plinko',name:'Plinko',kind:'bet',blurb:'Drop a ball through twelve rows of pegs. The edges pay 33×.'},
 {id:'coin',name:'Coin Flip',kind:'bet',blurb:'Call it in the air. Pays 1.95×. Once in a blue moon it lands on its edge.'},
 {id:'dice',name:'Lucky Dice',kind:'bet',blurb:'Roll from 1 to 100 and win if it comes in under your target. Lower targets pay more.'},
 {id:'scratch',name:'Scratch Card',kind:'fixed',cost:SCRATCH_COST,blurb:'Scratch nine squares. Match three to win. Three golden tickets win a free theme.'},
 {id:'claw',name:'Claw Machine',kind:'fixed',cost:CLAW_COST,blurb:'Drop the claw and hope it holds. The golden capsule holds a free profile picture.'},
 {id:'roulette',name:'Roulette',kind:'bet',blurb:'Red or black, odd or even pays 2×. Land on the green zero for 36×.'},
 {id:'horse',name:'Horse Race',kind:'bet',blurb:'Five horses, one finish line. Back the winner for 4.8×.'},
 {id:'rocket',name:'Rocket',kind:'bet',blurb:'Set your cash-out, then launch. If the rocket climbs past it before it blows, you win.'},
 {id:'chests',name:'Treasure Chests',kind:'fixed',cost:CHEST_COST,blurb:'Pick one of three chests. Somewhere at the bottom of the sea is a crown jewel worth a free theme.'},
 {id:'skee',name:'Skee-Ball',kind:'fixed',cost:SKEE_COST,blurb:'Roll for the 100 hole. Legend says there’s a secret hole with a free profile picture inside.'}
];
export const casinoGame=id=>GAMES.find(g=>g.id===id)||null;

/** Error message for a play request, or '' when it's fine. */
export function playProblem(game,input={}){
 const g=casinoGame(game);if(!g)return 'That game isn’t in the Casino.';
 if(g.kind==='bet'){const bet=input.bet;if(!Number.isInteger(bet)||bet<MIN_BET||bet>MAX_BET)return 'Bet between '+MIN_BET+' and '+MAX_BET+' Tokens.';}
 if(game==='coin'&&input.choice!=='heads'&&input.choice!=='tails')return 'Call heads or tails.';
 if(game==='roulette'&&!ROULETTE_BETS[input.choice])return 'Pick a bet.';
 if(game==='horse'&&!(Number.isInteger(input.choice)&&input.choice>=0&&input.choice<HORSES.length))return 'Pick a horse.';
 if(game==='rocket'&&(!Number.isInteger(input.target)||input.target<ROCKET_MIN||input.target>ROCKET_MAX))return 'Cash out between 1.10× and 50×.';
 if(game==='chests'&&!(Number.isInteger(input.choice)&&input.choice>=0&&input.choice<3))return 'Pick a chest.';
 if(game==='dice'&&(!Number.isInteger(input.target)||input.target<DICE_MIN||input.target>DICE_MAX))return 'Pick a target from '+DICE_MIN+' to '+DICE_MAX+'.';
 return '';
}
export const playCost=(game,input)=>{const g=casinoGame(game);return g.kind==='bet'?input.bet:g.cost;};

/**
 * Plays one round. Returns {cost, payout, prize, detail}: payout is the total handed back
 * (0 on a loss), prize is null or a PRIZES key, and detail is what the page animates.
 */
/** House edge: the % chance a winning round (one that pays more than it cost, without a rare prize) is rolled again. */
export const RIG={slots:22,wheel:31,plinko:36,dice:26,scratch:20,claw:20,roulette:24,horse:14,rocket:24,chests:36,skee:20};
export function play(game,input,int){
 const first=roll(game,input,int);
 if(!first.prize&&first.payout>first.cost&&int(100)<(RIG[game]||0))return roll(game,input,int);
 return first;
}
function roll(game,input,int){
 const cost=playCost(game,input);
 if(game==='slots'){
  const reels=[drawReel(int),drawReel(int),drawReel(int)],r=slotPay(reels);
  return {cost,payout:cost*r.mult,prize:r.prize,detail:{reels,line:r.line,mult:r.mult}};
 }
 if(game==='wheel'){
  const index=pick(WHEEL,WHEEL_TOTAL,int),pay=WHEEL[index].pay;
  return {cost,payout:typeof pay==='number'?pay:0,prize:typeof pay==='number'?null:pay,detail:{index,spot:int(1000)/1000}};
 }
 if(game==='plinko'){
  const path=Array.from({length:PLINKO_ROWS},()=>int(2)),slot=path.reduce((n,s)=>n+s,0);
  return {cost,payout:Math.floor(cost*PLINKO_PAY[slot]/10),prize:null,detail:{path,slot}};
 }
 if(game==='coin'){
  const r=int(COIN_SIDES);
  if(r<COIN_EDGE)return {cost,payout:cost,prize:'pfp',detail:{side:'edge'}};
  const win=int(100)<COIN_WIN,side=win?input.choice:input.choice==='heads'?'tails':'heads';
  return {cost,payout:win?Math.floor(cost*COIN_PAY/100):0,prize:null,detail:{side}};
 }
 if(game==='dice'){
  const roll=int(100)+1,win=roll<input.target;
  return {cost,payout:win?Math.floor(cost*diceMult(input.target)/100):0,prize:null,detail:{roll,target:input.target}};
 }
 if(game==='scratch'){
  let r=int(SCRATCH_TOTAL),win=null;
  for(const tier of SCRATCH){if(r<tier.w){win=tier.pay;break;}r-=tier.w;}
  return {cost,payout:typeof win==='number'?win:0,prize:win==='theme'?'theme':null,detail:{win,cells:scratchCells(win,int)}};
 }
 if(game==='claw'){
  const index=pick(CLAW,CLAW_TOTAL,int),c=CLAW[index];
  return {cost,payout:typeof c.pay==='number'?c.pay:0,prize:typeof c.pay==='number'?null:c.pay,detail:{grab:c.id,from:int(5)}};
 }
 if(game==='roulette'){
  const num=int(37),win=rouletteWins(input.choice,num);
  return {cost,payout:win?cost*ROULETTE_BETS[input.choice].pay:0,prize:null,detail:{num}};
 }
 if(game==='horse'){
  const order=[...HORSES.keys()];for(let i=order.length-1;i>0;i--){const j=int(i+1);[order[i],order[j]]=[order[j],order[i]];}
  return {cost,payout:order[0]===input.choice?Math.floor(cost*HORSE_PAY/10):0,prize:null,detail:{order}};
 }
 if(game==='rocket'){
  // P(crash >= x) = 0.97 / x, in hundredths, never below 1.00×.
  const u=int(1000000),crash=Math.max(100,Math.floor(97000000/(1000000-u)));
  return {cost,payout:crash>=input.target?Math.floor(cost*input.target/100):0,prize:null,detail:{crash:Math.min(crash,100000),target:input.target}};
 }
 if(game==='chests'){
  const i=pick(CHEST,CHEST_TOTAL,int),got=CHEST[i].pay,plain=CHEST.filter(c=>c.pay!=='theme'),plainTotal=plain.reduce((n,c)=>n+c.w,0);
  const contents=[0,1,2].map(k=>k===input.choice?got:plain[pick(plain,plainTotal,int)].pay);
  return {cost,payout:typeof got==='number'?got:0,prize:got==='theme'?'theme':null,detail:{pick:input.choice,contents}};
 }
 if(game==='skee'){
  const c=SKEE[pick(SKEE,SKEE_TOTAL,int)];
  return {cost,payout:typeof c.pay==='number'?c.pay:0,prize:typeof c.pay==='number'?null:c.pay,detail:{hole:c.hole}};
 }
 throw Error('Unknown game');
}
/** Lays out nine squares: three of the winning symbol (if any), and no other symbol three times. */
export function scratchCells(win,int){
 const cells=win===null?[]:[win,win,win],count=new Map(cells.length?[[win,3]]:[]);
 while(cells.length<9){const s=SCRATCH_SYMBOLS[int(SCRATCH_SYMBOLS.length)];if(s===win||(count.get(s)||0)>=2)continue;count.set(s,(count.get(s)||0)+1);cells.push(s);}
 for(let i=cells.length-1;i>0;i--){const j=int(i+1);[cells[i],cells[j]]=[cells[j],cells[i]];}
 return cells;
}
