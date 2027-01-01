// The guided tour: an optional walk through every part of the arcade.
// It is offered once to each browser (after the library loads) and can be replayed from
// Settings, the compass button in the top bar, the footer or Jump to (Ctrl K).
// The tour only navigates and points at things. It never changes saves or settings.
// Whenever a new page or major feature is added, give it a step below (tests/tour.test.mjs checks the pages).
const KEY='rhetts-arcade-tour-v1';
const q=(s,root=document)=>root.querySelector(s);
const html=document.documentElement;
const narrow=matchMedia('(max-width:900px)');
const phone=matchMedia('(max-width:640px)');
const motion=()=>html.dataset.motion!=='reduced'&&html.dataset.profile!=='chromebook';
const family=()=>html.dataset.family==='on';
const frame=()=>new Promise(r=>requestAnimationFrame(()=>r()));
const wait=ms=>new Promise(r=>setTimeout(r,ms));
const ICONS={
 joystick:'<path d="M12 14V6.5"/><circle cx="12" cy="5" r="2.6"/><rect x="4" y="14" width="16" height="6" rx="2"/><circle cx="16.5" cy="17" r=".9"/>',
 menu:'<path d="M4 7h16M4 12h16M4 17h10"/>',
 user:'<circle cx="12" cy="8.5" r="4"/><path d="M4.5 20.5c.8-4 3.8-6.2 7.5-6.2s6.7 2.2 7.5 6.2"/>',
 bolt:'<path d="M13 3 5 13.5h6L10 21l8-10.5h-6z"/>',
 star:'<path d="m12 3.5 2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z"/>',
 sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6l1.4 1.4M17 17l1.4 1.4M5.6 18.4 7 17M17 7l1.4-1.4"/>',
 grid:'<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
 book:'<path d="M12 6.500C10.300 5.200 7.800 4.700 4 4.900v13.400c3.800-.2 6.300.3 8 1.600 1.700-1.300 4.200-1.800 8-1.600V4.900c-3.800-.2-6.300.3-8 1.600z"/><path d="M12 6.500v13.400"/>',
 heart:'<path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20z"/>',
 quests:'<path d="M6 3.5h12v17H6z"/><path d="m9 9 1.5 1.5L13.5 7.5M9 15l1.5 1.5 3-3"/>',
 bag:'<path d="M4 9.5h16l-1.2 10.5H5.2z"/><path d="M8.5 9.5V7a3.5 3.5 0 0 1 7 0v2.5"/>',
 dice:'<rect x="3.5" y="3.5" width="17" height="17" rx="3.5"/><circle cx="8.5" cy="8.5" r="1.2"/><circle cx="15.5" cy="8.5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="8.5" cy="15.5" r="1.2"/><circle cx="15.5" cy="15.5" r="1.2"/>',
 bars:'<path d="M4 20.5h16"/><rect x="5.5" y="11" width="3.2" height="6.5" rx="1"/><rect x="10.4" y="6.5" width="3.2" height="11" rx="1"/><rect x="15.3" y="3.5" width="3.2" height="14" rx="1"/>',
 sparkle:'<path d="M11 3.5l1.9 5.1 5.1 1.9-5.1 1.9L11 17.5l-1.9-5.1L4 10.5l5.1-1.9z"/><path d="M18.5 15l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8z"/>',
 flask:'<path d="M9 3.5h6M10 3.5V9l-5.2 8.8A2.2 2.2 0 0 0 6.7 21h10.6a2.2 2.2 0 0 0 1.9-3.2L14 9V3.5"/><path d="M7.4 15h9.2"/>',
 box:'<rect x="3.5" y="4" width="17" height="5" rx="1.2"/><path d="M5 9v10.5h14V9M10 13h4"/>',
 mail:'<rect x="3.5" y="5.5" width="17" height="13" rx="2"/><path d="m4.5 7.5 7.5 5.5 7.5-5.5"/>',
 save:'<path d="M5 4h11.5L20 7.5V20H5z"/><path d="M8 4v5h7.5V4M8 20v-6h9v6"/>',
 sliders:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.2"/><circle cx="9" cy="17" r="2.2"/>',
 blocks:'<path d="M4 4.5h7v7H4zM13 13h7v7h-7zM4 13h7v7H4z"/><path d="M16.5 4v7M13 7.5h7"/>',
 people:'<circle cx="8.5" cy="8.5" r="3.2"/><path d="M2.8 19.5c.5-3.6 2.6-5.5 5.7-5.5s5.2 1.9 5.7 5.5M15.5 5.6a3.2 3.2 0 0 1 0 5.8M17.2 14.4c2.3.6 3.6 2.3 4 5.1"/>',
 token:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.3 16 12l-4 4.7L8 12z"/>',
 capsule:'<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h6M14.5 12h6"/><circle cx="12" cy="12" r="2.5"/>',
 cards:'<rect x="4" y="6.5" width="10.5" height="14" rx="1.8"/><path d="M8 6.500V5.300A1.800 1.800 0 0 1 9.800 3.500h8.400A1.800 1.800 0 0 1 20 5.300v10.400a1.800 1.800 0 0 1-1.800 1.800h-3.700"/><path d="m9.300 11 1.900 2.500-1.900 2.500-1.900-2.500z"/>',
 chat:'<path d="M4 5.5h16v11H11l-4.500 4v-4H4z"/><path d="M8 9.5h8M8 12.7h5"/>',
 pad:'<path d="M7.5 7.5h9a4.500 4.500 0 0 1 4.400 5.400l-.7 3.400a2.300 2.300 0 0 1-4 1l-1.800-2.100H9.600l-1.800 2.100a2.300 2.300 0 0 1-4-1l-.7-3.400a4.500 4.500 0 0 1 4.400-5.400z"/><path d="M8.500 10v3M7 11.500h3"/>',
 film:'<rect x="3" y="5" width="18" height="14" rx="2.500"/><path d="M10 9.200v5.600l4.800-2.800z"/>',
 palette:'<path d="M12 3.500a8.500 8.500 0 1 0 0 17c1.500 0 2.100-1 1.700-2.200-.5-1.500.4-2.800 2-2.800h2.100a2.700 2.700 0 0 0 2.700-2.700c0-5.100-3.800-9.300-8.500-9.300z"/><circle cx="8" cy="11" r="1.200"/><circle cx="11" cy="7.500" r="1.200"/><circle cx="15.500" cy="8.500" r="1.200"/>',
 music:'<path d="M9 17.500V6l10-2v11.500"/><circle cx="6.500" cy="17.500" r="2.500"/><circle cx="16.500" cy="15.500" r="2.500"/>',
 flag:'<path d="M5 21V4M5 4.5h11l-2 4 2 4H5"/>'
};
// mode: center (no target), spot (dim the page and light up one thing), page (show a whole page).
// when: leave the step out while its page is closed to this visitor.
const studioOpen=()=>!!window.arcadeStudio?.status?.open;
const ALL_STEPS=[
 {view:'home',mode:'center',icon:'joystick',title:'Welcome to the arcade',text:'Games to play, pets to collect, friends to chat with and a home page that shows what’s happening **today**. This tour takes about three minutes. Use the buttons or your arrow keys, and leave whenever you like.'},
 {view:'home',mode:'spot',icon:'menu',target:'.sidebar-scroll',phoneTarget:'.tabbar',title:'Everything, sorted',text:()=>'The menu is grouped into **Play**, **Explore**, '+(studioOpen()?'**Arcade Studio**, ':'')+'**Rewards**, **Social**, **You** and **Community**. A marker slides to wherever you are.',phoneText:'Home, Quests, the Shop and the Gem Arcade sit in the tab bar. **More** opens the full menu with everything else.'},
 {view:'home',mode:'spot',icon:'user',target:'.sidebar-bottom',phoneTarget:'.nav-toggle',title:'Your player card',text:'Your picture, **level**, XP bar and **Tokens** live here. Link a save password and make a profile to start earning.',phoneText:'Open the menu to find your player card with your picture, **level**, XP and **Tokens**.'},
 {view:'home',mode:'spot',icon:'bolt',target:'.palette-open',title:'Jump anywhere',text:'**Jump to** finds any page, plays any game or runs a quick action. On a keyboard press **Ctrl K** (⌘K on a Mac). Press **/** to search your games.',phoneText:'Tap the lightning bolt to jump to any page or game. The search box filters your collection.'},
 {view:'home',mode:'spot',icon:'star',target:'.featured',title:'Rhett’s Choice',text:'A game Rhett picked for you, with a note about why. A new pick arrives **every day at midnight** Central.'},
 {view:'home',mode:'spot',icon:'sun',target:'.today',title:'Today in the arcade',text:'**Jump back in** to your last game, check your daily quests, peek at today’s Shop stock, see what’s on in the Gem Arcade and catch the latest update.'},
 {view:'home',mode:'spot',icon:'grid',target:'#collection .toolbar',title:'Your collection',text:'Filter by genre or **Mobile Friendly**, sort by name or latest update, or switch to compact cards. **Surprise me** picks a game at random.'},
 {view:'home',mode:'spot',icon:'heart',target:'#game-grid .game-card',title:'Every game card',text:'Tap **♡** to favorite a game, **Details** for controls, features and update notes, and **Play** to start. The **trophy** shows that game’s achievements and what they pay. The newest update wears a badge.'},
 {view:'playtest',mode:'page',icon:'flask',title:'Playtest',text:'Play games **before they’re released** and help shape them. Playtest asks for a password from Rhett.'},
 {view:'junkyard',mode:'page',icon:'box',title:'Archives',text:'Games that were set aside are still here and still playable, saves included.'},
 {view:'wiki',mode:'page',icon:'book',title:'Wiki',text:'Type **anything from any game**, like a weapon, an enemy or a level, and see what it is and what it’s for.'},
 {view:'music',mode:'page',icon:'music',title:'Music Player',text:'Free **soundtracks** from the games. Pick a song or shuffle them all, and it keeps playing while you look around, and in your games too, in place of their own music.'},
 {view:'create',mode:'page',icon:'blocks',title:'Make your own game',text:'**Arcade Studio** lets you build platformers, tower defense, 3D sandboxes and more **without writing code**. Pick a starting point, change anything, test it and publish.',when:studioOpen},
 {view:'community',mode:'page',icon:'people',title:'Community games',text:'Play the games other players made. **Like**, favorite and comment on them, or **remix** one into your own.',when:studioOpen},
 {view:'quests',mode:'page',icon:'quests',title:'Quests',text:'Five **daily quests** and a pair of **weekly quests** across your games. Finish them for XP and Tokens. Daily quests reset at midnight Central.'},
 {view:'shop',mode:'page',icon:'bag',title:'The Shop',text:'Spend Tokens on **launcher themes** and **profile pictures**. The stock changes every day, and you can preview a theme before you buy it.'},
 {view:'themes',mode:'page',icon:'palette',title:'Themes',text:'Every look for the launcher in one place. **Search**, filter by kind and tap the heart on the ones you love. Pick a theme to put it on, or **preview** one you don’t own yet.'},
 {view:'token-arcade',mode:'page',icon:'token',title:'Gem Arcade',text:()=>'Home of the Gacha, Trading Cards, Card Clash and the '+(family()?'Prize Arcade':'Casino')+'. **Gems** refill on their own over five hours, and you can buy more with Tokens.'},
 {view:'gacha',mode:'page',icon:'capsule',title:'Gacha',text:'Spend Gems on mystery capsules with **pets** inside. Three packs are on at a time and they change at **noon and midnight** Central. **Equip** a pet to earn extra Tokens, and sell or **fuse** the ones you don’t need.'},
 {view:'cards',mode:'page',icon:'cards',title:'Trading Cards',text:'Open **packs** starring characters from across the arcade, fill your collection and hunt for Holo, Gold and Shiny versions. You can **trade** cards with your friends too, and **star** the ones you want so they know what to offer.'},
 {view:'clash',mode:'page',icon:'cards',title:'Card Clash',text:'Your Trading Cards can **battle**. Build a deck of 20 or borrow one, then beat Solo opponents for **Gems** or play a **friend** live.'},
 {view:'casino',mode:'page',icon:'dice',title:()=>family()?'Prize Arcade':'Casino',text:()=>family()?'Play games for a shot at more **Tokens**, plus rare free themes and profile pictures.':'Slots, roulette, horse races and more, all played with **Tokens**. A lucky win can bring a rare free theme or profile picture.'},
 {view:'profile',mode:'page',icon:'user',title:'Profile',text:'Choose a **username** and **profile picture**, watch your level climb and see every reward you’ve earned.'},
 {view:'friends',mode:'page',icon:'user',title:'Friends',text:'Add people by **username**, see who’s online and what they’re playing, and jump into the same game. You need a save password and a username to use Social.'},
 {view:'chats',mode:'page',icon:'chat',title:'Chats',text:'Message a friend or start a **group chat**. Send a **game invite** and it lands in the chat with a Play button. New messages **pop up right away**, even in the middle of a game.'},
 {view:'multiplayer',mode:'page',icon:'pad',title:'Multiplayer',text:'Every game you can play **together** is here, with its modes. One button takes you straight to that game’s multiplayer menu.'},
 {view:'stats',mode:'page',icon:'bars',title:'Your stats',text:'Playtime, favorite genres, best records and **achievements**, tracked on this browser.'},
 {view:'updates',mode:'page',icon:'sparkle',title:'What’s New',text:'Every game and launcher update, newest first. **News** (just below it in the menu) has announcements and sneak peeks.'},
 {view:'trailers',mode:'page',icon:'film',title:'Trailers & Teasers',text:'Watch videos of the games and what’s **coming next**.'},
 {view:'requests',mode:'page',icon:'mail',title:'Requests',text:'Send Rhett a game idea, a feature wish or a bug report, and read replies right here.'},
 {view:'home',mode:'spot',icon:'save',target:'#saves',title:'One password. All your saves.',text:'A **save password** syncs your progress between devices and unlocks your profile. **Save Wiper** resets a single game when you want a fresh start.'},
 {view:'settings',mode:'page',icon:'sliders',title:'Make it yours',text:'Set the master volume, reduce motion, turn on **Low power** for Chromebooks, or switch on **Family Mode**. You can replay this tour from here too.'},
 {view:'home',mode:'center',icon:'flag',title:'You’re all set',text:'Have fun! Replay the tour anytime from **Settings**, the compass button at the top, or **Jump to**.'}
];
let STEPS=ALL_STEPS;

let root=null,spot=null,card=null,index=0,returnFocus=null,lastView=null,busy=false,tracking=0;
const read=value=>typeof value==='function'?value():value;
function rich(node,text){node.replaceChildren();for(const [i,part] of text.split('**').entries())node.append(i%2?Object.assign(document.createElement('b'),{textContent:part}):document.createTextNode(part));}
function currentView(){const v=new URLSearchParams(location.search);if(v.has('play'))return 'play';if(v.has('junkyard'))return 'junkyard';const view=v.get('view');return view==='prize-arcade'?'casino':view||'home';}
function onHome(){const lib=q('#library');return currentView()==='home'&&!lib.classList.contains('hub-mode')&&!lib.classList.contains('junkyard-mode')&&!lib.classList.contains('vr-mode')&&!lib.classList.contains('secret-mode')&&q('#library-nav').classList.contains('nav-active');}
async function go(view){
 if(view==='home'){if(!onHome())q('#library-nav').click();}
 else if(currentView()!==view){
  if(view==='junkyard')q('#junkyard-nav').click();
  else{
   const link=q('.sidebar [data-hub-nav="'+view+'"]');
   if(link)link.click();
   // The games inside the Gem Arcade have no menu links of their own.
   else{const a=document.createElement('a');a.href=view==='casino'&&family()?'?view=prize-arcade':'?view='+view;a.dataset.hubNav=view;a.hidden=true;document.body.append(a);a.click();a.remove();}
  }
 }
 await frame();await frame();
}
function visible(node){if(!node)return false;const r=node.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(node).visibility!=='hidden';}
async function findTarget(step){
 const selector=(narrow.matches&&step.phoneTarget)||step.target;if(!selector)return null;
 for(let i=0;i<30;i++){const node=q(selector);if(visible(node))return node;await wait(50);}
 return null;
}
function navRing(step){
 const view=step.view==='junkyard'?null:['gacha','cards','clash','casino'].includes(step.view)?'token-arcade':step.view;
 const link=narrow.matches?(view&&q('.tabbar [data-hub-nav="'+view+'"]')):(step.view==='junkyard'?q('#junkyard-nav'):q('.sidebar [data-hub-nav="'+view+'"]'));
 return visible(link)?link:null;
}

function build(){
 root=document.createElement('div');root.className='tour';
 root.innerHTML='<div class="tour-shield"></div><div class="tour-spot centered"></div>'+
 '<div class="tour-card entering" role="dialog" aria-modal="true" aria-labelledby="tour-title" aria-describedby="tour-text">'+
 '<div class="tour-art" aria-hidden="true"><svg viewBox="0 0 24 24"></svg></div><button type="button" class="tour-close" aria-label="End the tour">×</button>'+
 '<div class="tour-body"><p class="tour-step"></p><h2 id="tour-title"></h2><p class="tour-text" id="tour-text"></p><div class="tour-progress" aria-hidden="true"></div></div>'+
 '<div class="tour-actions"><button type="button" class="tour-skip">Skip tour</button><button type="button" class="secondary-action tour-back">Back</button><button type="button" class="primary tour-next">Next</button></div></div>';
 spot=q('.tour-spot',root);card=q('.tour-card',root);
 const progress=q('.tour-progress',card);for(let i=0;i<STEPS.length;i++)progress.append(document.createElement('i'));
 q('.tour-next',card).addEventListener('click',()=>index===STEPS.length-1?end(true):show(index+1));
 q('.tour-back',card).addEventListener('click',()=>show(index-1));
 q('.tour-skip',card).addEventListener('click',()=>end(false));
 q('.tour-close',card).addEventListener('click',()=>end(false));
 root.addEventListener('keydown',e=>{
  if(e.key==='Escape'){e.preventDefault();end(false);}
  else if(e.key==='ArrowRight'&&!e.altKey){e.preventDefault();if(index<STEPS.length-1)show(index+1);}
  else if(e.key==='ArrowLeft'&&!e.altKey){e.preventDefault();if(index>0)show(index-1);}
  else if(e.key==='Tab'){const f=[...card.querySelectorAll('button:not([hidden])')];const first=f[0],last=f.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}
 });
 document.body.append(root);
}

function place(target,step){
 const vw=innerWidth,vh=innerHeight,cw=card.offsetWidth,ch=card.offsetHeight,gap=16,edge=12;
 const bottomBar=narrow.matches?(q('.tabbar')?.offsetHeight||0):0;
 let x,y,spotRect=null;
 if(step.mode==='spot'&&target){
  const r=target.getBoundingClientRect(),pad=target.matches('.sidebar-scroll,.today,#saves,.featured')?6:8;
  spotRect={left:Math.max(4,r.left-pad),top:Math.max(4,r.top-pad),right:Math.min(vw-4,r.right+pad),bottom:Math.min(vh-4,r.bottom+pad)};
  if(phone.matches){
   x=(vw-cw)/2;const lower=(spotRect.top+spotRect.bottom)/2>vh*.5;y=lower?Math.max(edge,spotRect.top-ch-gap):Math.min(vh-ch-edge-bottomBar,spotRect.bottom+gap);
   if(lower&&spotRect.top-ch-gap<edge)y=edge;if(!lower&&spotRect.bottom+gap+ch>vh-bottomBar)y=vh-ch-edge-bottomBar;
  }else{
   const room={right:vw-spotRect.right,bottom:vh-bottomBar-spotRect.bottom,left:spotRect.left,top:spotRect.top};
   const fits={right:room.right>=cw+gap+edge,left:room.left>=cw+gap+edge,bottom:room.bottom>=ch+gap+edge,top:room.top>=ch+gap+edge};
   const order=(spotRect.right-spotRect.left)>vw*.45?['bottom','top','right','left']:['right','bottom','left','top'];
   const side=order.find(s=>fits[s]);
   const clampX=v=>Math.min(Math.max(edge,v),vw-cw-edge),clampY=v=>Math.min(Math.max(edge,v),vh-ch-edge-bottomBar);
   if(side==='right'){x=spotRect.right+gap;y=clampY((spotRect.top+spotRect.bottom)/2-ch/2);}
   else if(side==='left'){x=spotRect.left-gap-cw;y=clampY((spotRect.top+spotRect.bottom)/2-ch/2);}
   else if(side==='bottom'){y=spotRect.bottom+gap;x=clampX((spotRect.left+spotRect.right)/2-cw/2);}
   else if(side==='top'){y=spotRect.top-gap-ch;x=clampX((spotRect.left+spotRect.right)/2-cw/2);}
   else{x=vw-cw-24;y=vh-ch-24-bottomBar;}
  }
 }else if(step.mode==='page'){
  x=narrow.matches?(vw-cw)/2:vw-cw-28;y=vh-ch-(narrow.matches?bottomBar+edge:28);
  const ring=navRing(step);if(ring){const r=ring.getBoundingClientRect();spotRect={left:r.left-3,top:r.top-3,right:r.right+3,bottom:r.bottom+3};}
 }else{x=(vw-cw)/2;y=(vh-ch)/2;}
 card.style.left=Math.round(x)+'px';card.style.top=Math.round(y)+'px';
 spot.classList.toggle('centered',step.mode==='center'||!spotRect&&step.mode!=='page');
 spot.classList.toggle('ring',step.mode==='page');
 spot.style.opacity=step.mode==='page'&&!spotRect?'0':'1';
 if(spotRect){Object.assign(spot.style,{left:spotRect.left+'px',top:spotRect.top+'px',width:(spotRect.right-spotRect.left)+'px',height:(spotRect.bottom-spotRect.top)+'px',borderRadius:getComputedStyle(target||document.body).borderRadius==='0px'?'12px':'var(--radius)'});}
 else Object.assign(spot.style,{left:vw/2+'px',top:vh/2+'px',width:'0px',height:'0px'});
}

async function show(next){
 if(busy||next<0||next>=STEPS.length)return;busy=true;
 const step=STEPS[next],changingView=step.view!==lastView||index===next;index=next;
 try{
  await go(step.view);
  let target=await findTarget(step);
  if(target&&step.mode==='spot'){
   const r=target.getBoundingClientRect(),fixed=target.closest('.sidebar,.topbar,.tabbar');
   if(!fixed&&(r.top<80||r.bottom>innerHeight-40)){target.scrollIntoView({block:r.height>innerHeight*.6?'start':'center',behavior:'auto'});await frame();}
  }else if(step.mode!=='spot'&&changingView)scrollTo({top:0,behavior:'auto'});
  // The menu can be taller than the screen: bring the highlighted page into view.
  if(step.mode==='page')navRing(step)?.scrollIntoView({block:'nearest',behavior:'auto'});
  // Content
  q('.tour-art svg',card).innerHTML=ICONS[step.icon]||ICONS.joystick;
  q('.tour-step',card).textContent=next===0?'Tour':'Step '+next+' of '+(STEPS.length-1);
  q('#tour-title',card).textContent=read(step.title);
  rich(q('#tour-text',card),read((narrow.matches&&step.phoneText)||step.text));
  q('.tour-back',card).hidden=next===0;
  q('.tour-skip',card).hidden=next===STEPS.length-1;
  q('.tour-next',card).textContent=next===0?'Start the tour':next===STEPS.length-1?'Finish':'Next';
  [...q('.tour-progress',card).children].forEach((bar,i)=>{bar.className=i<next?'done':i===next?'now':'';});
  // Move without sliding across a page change; slide within a page.
  root.classList.toggle('jump',changingView);
  if(changingView&&motion()){spot.style.transition='none';card.style.transition='none';}
  place(target,step);
  if(changingView&&motion()){void card.offsetWidth;spot.style.transition='';card.style.transition='';}
  card.classList.remove('swap');void card.offsetWidth;card.classList.add('swap');
  lastView=step.view;
  q('.tour-next',card).focus({preventScroll:true});
 }finally{busy=false;}
}

function reposition(){
 if(!root)return;const step=STEPS[index];
 root.classList.add('tracking');clearTimeout(tracking);tracking=setTimeout(()=>root?.classList.remove('tracking'),160);
 const selector=step.mode==='spot'?((narrow.matches&&step.phoneTarget)||step.target):null;
 place(selector?q(selector):null,step);
}
let rafPending=false;
const onMove=()=>{if(rafPending)return;rafPending=true;requestAnimationFrame(()=>{rafPending=false;reposition();});};

// Pages that focus a field when they open must not pull focus out of the tour.
function keepFocus(e){if(root&&!root.contains(e.target))q('.tour-next',card)?.focus({preventScroll:true});}
async function start(){
 if(root)return;
 hideInvite();
 document.querySelectorAll('dialog[open]').forEach(d=>d.close());
 window.arcadeDrawer?.(false);
 if(!q('#player').hidden){history.pushState({},'','./');dispatchEvent(new PopStateEvent('popstate'));await frame();}
 returnFocus=document.activeElement;lastView=null;index=0;
 STEPS=ALL_STEPS.filter(step=>!step.when||step.when());
 html.classList.add('touring');build();
 addEventListener('resize',onMove,{passive:true});addEventListener('scroll',onMove,{passive:true});
 document.addEventListener('focusin',keepFocus);
 await show(0);
 requestAnimationFrame(()=>card.classList.remove('entering'));
}
async function end(finished){
 if(!root)return;
 try{localStorage.setItem(KEY,'done');}catch{}
 removeEventListener('resize',onMove);removeEventListener('scroll',onMove);document.removeEventListener('focusin',keepFocus);
 const old=root;root=null;
 if(motion()){old.classList.add('leaving');await wait(280);}
 old.remove();html.classList.remove('touring');
 if(finished)await go('home');
 if(returnFocus?.isConnected&&!returnFocus.closest('[hidden]'))returnFocus.focus?.({preventScroll:true});
 if(finished)window.dispatchEvent(new CustomEvent('arcade-save-notice',{detail:'Tour complete. Enjoy the arcade!'}));
}
window.arcadeTour={start,end:()=>end(false)};
document.addEventListener('click',e=>{const button=e.target.closest('[data-start-tour]');if(button){e.preventDefault();start();}});

// ---------- The one-time invitation ----------
let invite=null;
function hideInvite(remember){
 if(remember){try{localStorage.setItem(KEY,'dismissed');}catch{}}
 if(!invite)return;const node=invite;invite=null;
 if(motion()){node.classList.add('leaving');node.addEventListener('animationend',()=>node.remove(),{once:true});setTimeout(()=>node.remove(),500);}else node.remove();
}
function offer(){
 let seen=null;try{seen=localStorage.getItem(KEY);}catch{return;}
 if(seen||invite||root||!q('#player').hidden||document.querySelector('dialog[open]'))return;
 invite=document.createElement('aside');invite.className='tour-invite';invite.setAttribute('aria-labelledby','tour-invite-title');
 invite.innerHTML='<span class="invite-icon" aria-hidden="true"><svg viewBox="0 0 24 24">'+ICONS.compass2+'</svg></span><h2 id="tour-invite-title">See what’s in the arcade</h2><p>Want a quick tour of everything that’s here, from quests and the Shop to pets, trading cards and friends?</p><div class="invite-actions"><button type="button" class="primary invite-start">Take the tour</button><button type="button" class="secondary-action invite-later">Not now</button></div><button type="button" class="invite-close" aria-label="Close">×</button>';
 q('.invite-start',invite).addEventListener('click',()=>{hideInvite(true);start();});
 q('.invite-later',invite).addEventListener('click',()=>hideInvite(true));
 q('.invite-close',invite).addEventListener('click',()=>hideInvite(true));
 document.body.append(invite);
}
ICONS.compass2='<circle cx="12" cy="12" r="8.5"/><path d="m15.2 8.8-1.9 4.5-4.5 1.9 1.9-4.5z"/>';
addEventListener('arcade-library-ready',()=>setTimeout(offer,1600),{once:true});
// A game opening hides the invitation; it comes back on the next visit.
addEventListener('popstate',()=>{if(new URLSearchParams(location.search).has('play'))hideInvite(false);});
document.addEventListener('click',e=>{if(invite&&e.target.closest('a.launch'))hideInvite(false);},true);
