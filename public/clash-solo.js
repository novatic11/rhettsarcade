// Card Clash Solo: player 0 is you, player 1 is the computer.
// The launcher and the server run the same steps, so the server can check a win from your actions alone.
import {act,newBattle,waitingOn} from './clash-model.js';
import {think} from './clash-ai.js';

export const soloBattle=(seed,deck,foe,level)=>newBattle(seed,[deck,foe.decks[level]]);
/** The computer's next action, or null when it's waiting for you. The computer always goes before you if both have a choice. */
export const computerMove=(s,level)=>waitingOn(s).includes(1)?think(s,1,level):null;
/** Plays a finished battle back from the player's own actions. Throws if any of them breaks the rules. */
export function replay(seed,deck,foe,level,log){
 const s=soloBattle(seed,deck,foe,level);let i=0;
 for(let steps=0;s.phase!=='over';steps++){
  if(steps>3000)throw Error('Too long.');
  const x=computerMove(s,level);if(x)act(s,1,x);else{if(i>=log.length)throw Error('Unfinished.');act(s,0,log[i++]);}
 }
 if(i!==log.length)throw Error('Extra moves.');
 return s;
}
