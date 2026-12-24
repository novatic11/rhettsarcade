import {DIFFICULTIES,DIFFICULTY_ORDER,CHALLENGES} from './modes.js';
import {WEAPON_NAMES} from './engine.js';
import {mainBest} from './save.js';
const roundText=n=>n?`ROUND ${String(n).padStart(2,'0')}`:'—';
const head=(eyebrow,title,text)=>`<div class="menu-head"><button class="menu-back" data-action="title"><span aria-hidden="true">←</span> BACK</button><div><span class="eyebrow">${eyebrow}</span><h1>${title}</h1><p>${text}</p></div></div>`;
export function titleScreen(save){
  const best=mainBest(save);
  return `<div class="title-screen"><span class="eyebrow">A BOSS OF YOUR OWN MAKING</span><h1 class="big-title">SQUARE<span>OFF.</span></h1><p>Beat the boss. Upgrade both of you. Repeat.</p>
  <nav class="title-menu" aria-label="Main menu"><button class="primary" data-action="play" data-autofocus>PLAY <span aria-hidden="true">→</span></button><button class="menu-button" data-action="challenges">CHALLENGES <small>${save.challenges.length} / ${CHALLENGES.length}</small></button><button class="menu-button" data-action="records">RECORDS <small>${best?'BEST '+best:'—'}</small></button><button class="menu-button" data-action="tutorial">HOW TO PLAY <small>1 MIN</small></button></nav>
  <div class="micro-copy so2-link">${best>=5?'★ A SECRET CHARACTER IS UNLOCKED IN SQUARE OFF 2':'BEAT ROUND 5 TO UNLOCK A SECRET IN SQUARE OFF 2'}</div></div>`;
}
export function difficultyScreen(save){
  return `<div class="menu-page">${head('NEW RUN','Pick a difficulty.','Same game, same upgrades. Only the boss changes.')}<div class="difficulty-grid">${DIFFICULTY_ORDER.map((id,i)=>{const d=DIFFICULTIES[id];return `<button class="difficulty-card ${id}" data-difficulty="${id}" ${id===save.difficulty?'data-autofocus':''}><span class="difficulty-face" aria-hidden="true"><i></i><i></i></span><span class="menu-tag">${d.tag}</span><strong>${d.name}</strong><span class="menu-text">${d.text}</span><span class="menu-foot"><kbd>${i+1}</kbd><span>BEST ${roundText(save.best[id])}</span></span></button>`;}).join('')}</div><p class="menu-note">Easy keeps its own record. Normal and up count toward your main record and most achievements.</p></div>`;
}
export function challengeScreen(save){
  return `<div class="menu-page">${head('CHALLENGES · '+save.challenges.length+' / '+CHALLENGES.length+' CLEARED','One twist. A few rounds.','Beat every round of a challenge to clear it. Challenges don’t change your records.')}<div class="challenge-grid">${CHALLENGES.map((c,i)=>{const done=save.challenges.includes(c.id);return `<button class="challenge-card ${done?'done':''}" data-challenge="${c.id}" ${i===0?'data-autofocus':''}><span class="challenge-symbol" aria-hidden="true">${c.symbol}</span><span class="challenge-copy"><strong>${c.name}</strong><span class="menu-text">${c.text}</span><span class="menu-tag">${c.rounds} ROUNDS${done?' · ✓ CLEARED':''}</span></span></button>`;}).join('')}</div></div>`;
}
export function recordsScreen(save){
  const ids=Object.keys(WEAPON_NAMES),used=ids.filter(id=>save.weapons.includes(id));
  return `<div class="menu-page">${head('RECORDS','Your story so far.','Achievements for these pay out Tokens on the arcade site.')}<div class="record-grid">${DIFFICULTY_ORDER.map(id=>`<div class="record-card ${id}"><span class="menu-tag">${DIFFICULTIES[id].name.toUpperCase()}</span><strong>${save.best[id]||'—'}</strong><span class="menu-text">Best round</span></div>`).join('')}<div class="record-card"><span class="menu-tag">BOSSES</span><strong>${save.bosses.toLocaleString()}</strong><span class="menu-text">Beaten in total</span></div><div class="record-card"><span class="menu-tag">CHALLENGES</span><strong>${save.challenges.length}<small> / ${CHALLENGES.length}</small></strong><span class="menu-text">Cleared</span></div></div>
  <div class="weapon-log"><span class="eyebrow">WEAPONS YOU HAVE WON A ROUND WITH · ${used.length} / ${ids.length}</span><div class="loadout-chips">${ids.map(id=>`<span class="chip ${used.includes(id)?'':'unused'}">${WEAPON_NAMES[id]}</span>`).join('')}</div></div></div>`;
}
export function pauseScreen(g){
  return `<div class="start-screen pause-screen"><span class="eyebrow">${modeName(g)}</span><h1>Paused.</h1><p>${g.challenge?g.challenge.text:'Your creation can wait.'}</p><div class="end-actions"><button class="primary" data-action="resume" data-autofocus>RESUME</button><button class="menu-button" data-action="start">RESTART</button><button class="menu-button" data-action="title">QUIT TO TITLE</button></div><div class="micro-copy">ESC / P TO RESUME</div></div>`;
}
export const modeName=g=>(g.challenge?g.challenge.name:DIFFICULTIES[g.difficulty].name).toUpperCase();
const result=(value,label)=>`<div><strong>${value}</strong><span>${label}</span></div>`;
export function endScreen(g,save,record){
  const won=g.phase==='won',reason=won?'CHALLENGE CLEARED':g.deathReason==='time'?'OUT OF TIME':g.deathReason==='hits'?'ONE HIT TOO MANY':'YOUR CREATION GOT THE BETTER OF YOU';
  return `<div class="start-screen"><span class="eyebrow">${record?'★ NEW RECORD':reason}</span><h1 class="big-title">${won?'SQUARED<span>AWAY.</span>':'SQUARE<span>ONE.</span>'}</h1><div class="results">${result(g.challenge?g.kills+' / '+g.challenge.rounds:g.kills,'ROUNDS CLEARED')}${result(g.history.filter(h=>h.round).length,'UPGRADES CHOSEN')}${g.challenge?result(save.challenges.length+' / '+CHALLENGES.length,'CHALLENGES'):result(save.best[g.difficulty],'BEST ON '+DIFFICULTIES[g.difficulty].name.toUpperCase())}</div><div class="end-actions">${won?'<button class="primary" data-action="challenges" data-autofocus>MORE CHALLENGES</button>':`<button class="primary" data-action="start" data-autofocus>${g.challenge?'TRY AGAIN':'NEW RUN'}</button>${g.challenge?'<button class="menu-button" data-action="challenges">CHALLENGES</button>':'<button class="menu-button" data-action="play">DIFFICULTY</button>'}`}<button class="menu-button" data-action="title">TITLE</button></div><div class="micro-copy">${modeName(g)}${won?'':' · ENTER TO TRY AGAIN'}</div></div>`;
}
