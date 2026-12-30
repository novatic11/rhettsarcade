// Message alerts: a card in the corner of the arcade (over games too), and the device's own
// notification when the player is in another tab or window and has turned that on.
const KEY='rhetts-arcade-message-alerts',SHOW_FOR=7000,MAX_CARDS=3;
const el=(tag,cls,text)=>{const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n;};
const stored=()=>{try{return localStorage.getItem(KEY);}catch{return null;}};
const store=value=>{try{localStorage.setItem(KEY,value);}catch{}};
// Android browsers have the Notification object but don't let pages use it directly.
const supported='Notification' in window&&isSecureContext&&!/Android/i.test(navigator.userAgent);
const looking=()=>!document.hidden&&document.hasFocus();

/** 'unsupported', 'blocked' (by the browser), 'on', 'off', or 'ask' if the player has never chosen. */
export function deviceAlerts(){
 if(!supported)return 'unsupported';if(Notification.permission==='denied')return 'blocked';
 const choice=stored();return choice==='on'&&Notification.permission==='granted'?'on':choice==='off'?'off':'ask';
}
const changed=()=>dispatchEvent(new Event('arcade-alerts-changed'));
/** Has to run from a click, because the browser asks the player for permission. */
export async function setDeviceAlerts(on){
 if(on&&supported){const answer=await Notification.requestPermission();if(answer==='granted')store('on');}
 else store('off');
 changed();return deviceAlerts();
}
/** The row in Settings. */
export function alertSetting(){
 const row=el('div','setting-row'),copy=el('div'),text=el('p'),go=el('button','secondary-action');go.type='button';
 copy.append(el('p','setting-title','Message notifications'),text);row.append(copy,go);
 const draw=()=>{
  const state=deviceAlerts();go.hidden=state==='unsupported'||state==='blocked';go.textContent=state==='on'?'Turn off':'Turn on';
  text.textContent='New messages always pop up in the arcade. '+(state==='unsupported'?'This browser can’t also show them outside it.':state==='blocked'?'To also see them in other tabs and apps, allow notifications for this site in your browser’s settings.':state==='on'?'You also see them in other tabs and apps while the arcade is open.':'Turn this on to also see them in other tabs and apps while the arcade is open.');
 };
 go.onclick=async()=>{go.disabled=true;try{await setDeviceAlerts(deviceAlerts()!=='on');}finally{go.disabled=false;}};
 const update=()=>row.isConnected?draw():removeEventListener('arcade-alerts-changed',update);
 addEventListener('arcade-alerts-changed',update);draw();return row;
}

// With several tabs open, only one should alert the device, and none if the player is looking at one of them.
const tabs='BroadcastChannel' in window?new BroadcastChannel('arcade-message-alerts'):null;
let seenElsewhere=false;
tabs?.addEventListener('message',e=>{if(e.data==='looking?'){if(looking())tabs.postMessage('looking');}else if(e.data==='looking')seenElsewhere=true;});
async function device(alert){
 if(deviceAlerts()!=='on'||looking())return;
 if(tabs){seenElsewhere=false;tabs.postMessage('looking?');await new Promise(r=>setTimeout(r,120));if(seenElsewhere||looking())return;}
 try{
  // The same tag from another tab replaces this one instead of showing twice.
  const n=new Notification(alert.title,{body:alert.text,tag:'arcade-message-'+alert.id,icon:document.querySelector('link[rel=icon]')?.href});
  n.onclick=()=>{window.focus();n.close();close(alert.chat);alert.open();};
 }catch{}
}

let stack=null;const cards=new Map();
/** The top layer keeps cards above open windows and fullscreen games. */
function raise(){if(!stack?.showPopover)return;if(stack.matches(':popover-open'))stack.hidePopover();if(cards.size)stack.showPopover();}
document.addEventListener('fullscreenchange',raise);
function close(chat){const c=cards.get(chat);if(!c)return;clearTimeout(c.timer);c.card.remove();cards.delete(chat);if(!cards.size)raise();}
export function clearAlerts(){for(const chat of [...cards.keys()])close(chat);}
function card(alert,face){
 if(!stack){stack=el('div','message-alerts');stack.setAttribute('role','status');stack.setAttribute('popover','manual');document.body.append(stack);}
 close(alert.chat);while(cards.size>=MAX_CARDS)close(cards.keys().next().value);
 const box=el('div','message-alert'),copy=el('div','social-copy'),open=el('button','secondary-action','Open chat'),x=el('button','message-alert-close','×');
 open.type=x.type='button';x.setAttribute('aria-label','Dismiss');open.onclick=()=>{close(alert.chat);alert.open();};x.onclick=()=>close(alert.chat);
 copy.append(el('strong','',alert.title),el('span','message-alert-text',alert.text));box.append(face,copy,x,open);
 const item={card:box,timer:0};cards.set(alert.chat,item);raise();stack.append(box);
 // Don't start the clock until the player can see it, and wait while they're pointing at it.
 const wait=()=>{clearTimeout(item.timer);item.timer=setTimeout(()=>document.hidden||box.matches(':hover,:focus-within')?wait():close(alert.chat),SHOW_FOR);};wait();
}
/** alert: {id, chat, title, text, open()}. face: the picture for the card. */
export function alertMessage(alert,face){card(alert,face);device(alert);}
