// Gem Arcade: the page that holds the Gacha, Trading Cards, Card Clash and the Casino.
import {account} from './account.js';
import {CARD} from './cards-model.js';
import {cardNode} from './cards.js';
import {PET,PET_TIERS,GACHA_PACK,packPets,packsNow} from './gacha-model.js';
import {petSVG,keysSVG} from './pets-art.js';
import {walletArea,loadGems,tickGems,gemCounter} from './gems.js';
import {accountGate} from './gacha.js';
import {battleCard} from './clash-view.js';

const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const art=html=>{const s=el('span','ta-pet');s.innerHTML=html;return s;};
const family=()=>document.documentElement.dataset.family==='on';
let root=null;
const here=()=>!!root?.classList.contains('token-arcade-page');
export function tokenArcadeAccountChanged(){if(here())render();}
export function renderTokenArcade(options){root=options.root;render();}
/** One big game button. */
function game(id,title,text,currency,scene,href='?view='+id){
 const a=el('a','ta-game ta-'+id);a.href=href;a.dataset.hubNav=id;
 const stage=el('span','ta-scene');stage.setAttribute('aria-hidden','true');stage.append(...scene);
 const copy=el('span','ta-copy'),foot=el('span','ta-foot');foot.append(el('span','ta-currency ta-'+currency,currency==='gems'?'Plays with Gems':currency==='cards'?'Plays with your cards':'Plays with Tokens'),el('b','ta-go','Play'));
 copy.append(el('strong','',title),el('span','ta-text',text),foot);a.append(stage,copy);return a;
}
const DICE={1:[[50,50]],3:[[28,28],[50,50],[72,72]],5:[[28,28],[72,28],[50,50],[28,72],[72,72]],6:[[28,24],[72,24],[28,50],[72,50],[28,76],[72,76]]};
const die=(v,c)=>`<svg viewBox="0 0 100 100"><rect x="6" y="6" width="88" height="88" rx="20" fill="${c}" stroke="#1b1a2b" stroke-width="5"/><path d="M20 22q4-6 12-6h30" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".7"/>${DICE[v].map(([x,y])=>`<circle cx="${x}" cy="${y}" r="8.5" fill="#1b1a2b"/>`).join('')}</svg>`;
function render(){
 root.replaceChildren();root.classList.add('token-arcade-page','cards-wallet-page');
 const s=account.state,p=s.status==='ready'?s.profile:null;
 const head=el('header','tc-heading'),copy=el('div');
 copy.append(el('p','eyebrow','GEMS IN, GOOD STUFF OUT'),el('h1','','Gem Arcade'),el('p','hub-description','Gems refill on their own. Spend them on pets and cards. Your equipped pet adds extra Tokens to every quest and achievement.'));
 head.append(copy,p?walletArea():el('span'));root.append(head);
 if(!p)root.append(accountGate('The Gem Arcade needs an account.','You start with a full wallet of Gems, and it refills over five hours.'));
 const today=packsNow(),lead=GACHA_PACK[today[0]],[a,b]=packPets(lead.id).filter(x=>x.flagship);
 const fan=['ucr-the-iron-warden','rb-helios','dvd-count-barkula'].filter(id=>CARD[id]).map((id,i)=>{const node=cardNode(CARD[id],[0,8,1][i]);node.style.setProperty('--i',i-1);return node;});
 const grid=el('div','ta-grid');
 const gacha=game('gacha','Gacha','Three themed packs, new at noon and midnight. Pull pets from every game, chase the two flagships, and equip your favorite.','gems',[art(petSVG(a.id,{shine:false})),art(keysSVG(lead.colors[0])),art(petSVG(b.id))]);
 gacha.style.setProperty('--a',lead.colors[0]);gacha.style.setProperty('--b',lead.colors[1]);gacha.style.setProperty('--c',lead.colors[2]);
 gacha.querySelector('.ta-text').after(el('span','ta-today','Now: '+today.map(id=>GACHA_PACK[id].name).join(' · ')));
 const cards=game('cards','Trading Cards','Open packs, fill your binder, and trade with friends.','gems',fan);
 const badge=document.querySelector('#trade-offers');if(badge&&!badge.hidden&&badge.textContent.trim())cards.append(el('span','ta-badge',badge.textContent.trim()+(badge.textContent.trim()==='1'?' trade offer':' trade offers')));
 const casino=game('casino',family()?'Prize Arcade':'Casino',family()?'Spin, scoop and race for more Tokens.':'Slots, roulette, a horse race and more.','tokens',[art(die(5,'#ff5d6e')),art(die(6,'#ffd34a')),art(die(3,'#5ab8ff'))],family()?'?view=prize-arcade':'?view=casino');
 const clash=game('clash','Card Clash','Your cards can battle now. Build a deck, beat eight opponents for Gems, or take on a friend.','cards',[battleCard('dvd-count-barkula'),battleCard('rb-helios')]);
 grid.append(gacha,cards,casino,clash);root.append(grid);
 if(p){
  const pet=p.pet&&PET[p.pet.id],bar=el('a','ta-equipped');bar.href='?view=gacha';bar.dataset.hubNav='gacha';bar.dataset.gachaTab='pets';
  if(pet){bar.style.setProperty('--tier',PET_TIERS[pet.tier].color);bar.append(art(petSVG(pet.id)));const t=el('span');t.append(el('small','','Equipped pet'),el('strong','',pet.name),el('span','','+'+pet.boost+'% Tokens from quests, achievements and bonuses'));bar.append(t,el('b','ta-go','Change'));}
  else{const t=el('span');t.append(el('small','','No pet equipped'),el('strong','','Bring one along'),el('span','','Pets add 10% to 150% to the Tokens you earn.'));bar.append(art(keysSVG()),t,el('b','ta-go','Open the Gacha'));bar.dataset.gachaTab='';}
  root.append(bar);loadGems().then(tickGems);
 }
}
