// The Casino: games, their exact odds and payouts. Shared by the launcher and the server.
// The server rolls every result with a cryptographic random number generator (int(n) gives a
// uniform whole number from 0 to n-1) and calls play() below, so the odds published on the page
// are the odds that are used. Nothing here looks at a player's balance, streak or history.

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
export const COIN_EDGE=1,COIN_SIDES=1000,COIN_PAY=195; // 1.95×, in hundredths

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

const pick=(list,total,int)=>{let r=int(total);for(let i=0;i<list.length;i++){if(r<list[i].w)return i;r-=list[i].w;}return list.length-1;};

export const GAMES=[
 {id:'slots',name:'Lucky Reels',kind:'bet',blurb:'Three reels, seven symbols. Pairs push, cherries double, three crowns win a free theme.'},
 {id:'wheel',name:'Prize Wheel',kind:'fixed',cost:WHEEL_COST,blurb:'One spin, twenty-one wedges. The thin gold wedge is a mystery bundle of 3 free profile pictures.'},
 {id:'plinko',name:'Plinko',kind:'bet',blurb:'Drop a ball through twelve rows of pegs. The edges pay 33×.'},
 {id:'coin',name:'Coin Flip',kind:'bet',blurb:'Call it in the air. Pays 1.95×. Once in a blue moon it lands on its edge.'},
 {id:'dice',name:'Lucky Dice',kind:'bet',blurb:'Roll from 1 to 100 and win if it comes in under your target. Lower targets pay more.'},
 {id:'scratch',name:'Scratch Card',kind:'fixed',cost:SCRATCH_COST,blurb:'Scratch nine squares. Match three to win. Three golden tickets win a free theme.'},
 {id:'claw',name:'Claw Machine',kind:'fixed',cost:CLAW_COST,blurb:'Drop the claw and hope it holds. The golden capsule holds a free profile picture.'}
];
export const casinoGame=id=>GAMES.find(g=>g.id===id)||null;

/** Error message for a play request, or '' when it's fine. */
export function playProblem(game,input={}){
 const g=casinoGame(game);if(!g)return 'That game isn’t in the Casino.';
 if(g.kind==='bet'){const bet=input.bet;if(!Number.isInteger(bet)||bet<MIN_BET||bet>MAX_BET)return 'Bet between '+MIN_BET+' and '+MAX_BET+' Tokens.';}
 if(game==='coin'&&input.choice!=='heads'&&input.choice!=='tails')return 'Call heads or tails.';
 if(game==='dice'&&(!Number.isInteger(input.target)||input.target<DICE_MIN||input.target>DICE_MAX))return 'Pick a target from '+DICE_MIN+' to '+DICE_MAX+'.';
 return '';
}
export const playCost=(game,input)=>{const g=casinoGame(game);return g.kind==='bet'?input.bet:g.cost;};

/**
 * Plays one round. Returns {cost, payout, prize, detail}: payout is the total handed back
 * (0 on a loss), prize is null or a PRIZES key, and detail is what the page animates.
 */
export function play(game,input,int){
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
  const side=(r-COIN_EDGE)%2?'tails':'heads';
  return {cost,payout:side===input.choice?Math.floor(cost*COIN_PAY/100):0,prize:null,detail:{side}};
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
 throw Error('Unknown game');
}
/** Lays out nine squares: three of the winning symbol (if any), and no other symbol three times. */
export function scratchCells(win,int){
 const cells=win===null?[]:[win,win,win],count=new Map(cells.length?[[win,3]]:[]);
 while(cells.length<9){const s=SCRATCH_SYMBOLS[int(SCRATCH_SYMBOLS.length)];if(s===win||(count.get(s)||0)>=2)continue;count.set(s,(count.get(s)||0)+1);cells.push(s);}
 for(let i=cells.length-1;i>0;i--){const j=int(i+1);[cells[i],cells[j]]=[cells[j],cells[i]];}
 return cells;
}

// ---------- Published odds ----------
const C=(n,k)=>{let r=1;for(let i=1;i<=k;i++)r=r*(n-k+i)/i;return r;};
/** Exact odds tables and return-to-player for each game, for the page. */
export function oddsFor(game){
 if(game==='slots'){
  const p={};for(const s of REEL)p[s.id]=s.w/REEL_SIZE;
  const rows=[],q=x=>x**3;
  for(const s of [...REEL].reverse())rows.push({label:'3 × '+s.label,chance:q(p[s.id]),pays:SLOT_TRIPLE[s.id]+'×'+(s.id==='crown'?' + free theme':'')});
  const pair=id=>3*p[id]**2*(1-p[id]);
  rows.push({label:'2 × Cherry',chance:pair('cherry'),pays:SLOT_PAIR.cherry+'×'});
  rows.push({label:'Any other pair',chance:REEL.filter(s=>s.id!=='cherry').reduce((n,s)=>n+pair(s.id),0),pays:'1× (bet back)'});
  const rtp=REEL.reduce((n,s)=>n+q(p[s.id])*SLOT_TRIPLE[s.id]+pair(s.id)*(s.id==='cherry'?SLOT_PAIR.cherry:SLOT_PAIR.other),0);
  return {rows,rtp};
 }
 if(game==='wheel'){
  const by=new Map();for(const s of WHEEL)by.set(s.pay,(by.get(s.pay)||0)+s.w);
  const rows=[...by].sort((a,b)=>(typeof a[0]==='number'?a[0]:1e9)-(typeof b[0]==='number'?b[0]:1e9)).reverse().map(([pay,w])=>({label:typeof pay==='number'?(pay?pay+' Tokens':'Bust'):'Mystery bundle',chance:w/WHEEL_TOTAL,pays:typeof pay==='number'?(pay/WHEEL_COST)+'×':'3 free profile pictures'}));
  return {rows,rtp:WHEEL.reduce((n,s)=>n+(typeof s.pay==='number'?s.pay*s.w:0),0)/WHEEL_TOTAL/WHEEL_COST};
 }
 if(game==='plinko'){
  const total=2**PLINKO_ROWS,rows=[];
  for(let k=0;k<=PLINKO_ROWS/2;k++)rows.push({label:k===PLINKO_ROWS/2?'Middle slot':'Slot '+(k+1)+' from either edge',chance:(k===PLINKO_ROWS/2?1:2)*C(PLINKO_ROWS,k)/total,pays:(PLINKO_PAY[k]/10)+'×'});
  return {rows,rtp:PLINKO_PAY.reduce((n,m,k)=>n+C(PLINKO_ROWS,k)/total*m/10,0)};
 }
 if(game==='coin'){
  const side=(COIN_SIDES-COIN_EDGE)/2/COIN_SIDES,edge=COIN_EDGE/COIN_SIDES;
  return {rows:[{label:'Your call',chance:side,pays:COIN_PAY/100+'×'},{label:'The other side',chance:side,pays:'0'},{label:'Lands on its edge',chance:edge,pays:'Bet back + free profile picture'}],rtp:side*COIN_PAY/100+edge};
 }
 if(game==='dice'){
  const rows=[10,25,50,75,96].map(t=>({label:'Under '+t,chance:(t-1)/100,pays:diceMult(t)/100+'×'}));
  return {rows,rtp:0.98};
 }
 if(game==='scratch'){
  const rows=SCRATCH.map(t=>({label:typeof t.pay==='number'?'Three × '+t.pay:'Three golden tickets',chance:t.w/SCRATCH_TOTAL,pays:typeof t.pay==='number'?t.pay+' Tokens':'Free theme'}));
  rows.push({label:'No match',chance:1-SCRATCH.reduce((n,t)=>n+t.w,0)/SCRATCH_TOTAL,pays:'0'});
  return {rows,rtp:SCRATCH.reduce((n,t)=>n+(typeof t.pay==='number'?t.pay*t.w:0),0)/SCRATCH_TOTAL/SCRATCH_COST};
 }
 if(game==='claw'){
  return {rows:CLAW.map(c=>({label:c.name,chance:c.w/CLAW_TOTAL,pays:typeof c.pay==='number'?c.pay+' Tokens':'Free profile picture'})),rtp:CLAW.reduce((n,c)=>n+(typeof c.pay==='number'?c.pay*c.w:0),0)/CLAW_TOTAL/CLAW_COST};
 }
 return {rows:[],rtp:0};
}
