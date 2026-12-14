/* ==================================================================
   mobile.js · Backrooms: For Science 2.0 on phones and tablets
   Touch play is built on gestures, not a wall of buttons:

   THE OFFICE (monitor down)
     drag anywhere ........ look around; the flashlight aims where you look
     press and hold ....... flashlight on while your finger stays down
     double-tap a side .... shut or open that side's door
     swipe up ............. raise the cameras (or take the mask off, if it's on)
     swipe down ........... put the mask on
     tap the fan, water,
     phone or monitor ..... use it
     two-finger tap ....... answer / hang up the phone (SPACE)
   THE CAMERAS (monitor up)
     tap the map .......... switch camera (as before)
     swipe left / right ... previous / next camera
     swipe down ........... drop the monitor
   EXPEDITIONS
     left thumb ........... move (as before), double-tap it to crouch
     right thumb .......... look, double-tap to use / talk (E), tap to move dialogue on
   Rock Bottom's ability chips (FLASH, BARRICADE, NOCLIP, CLIMB) can be tapped, and its phone ads hang up when tapped.
   The only button left on screen at night is pause.
   ================================================================== */
(() => {
  'use strict';
  const TOUCH_DEV = matchMedia('(pointer: coarse)').matches || (navigator.maxTouchPoints > 0 && matchMedia('(hover: none)').matches);
  if (!TOUCH_DEV) return;
  document.body.classList.add('touchdev', 'mob');

  /* ---------------------------------------------------------------- look */
  const css = document.createElement('style'); css.id = 'mobileCss';
  css.textContent = `
body.mob #touch .g{display:none!important}
body.mob #touch .tp{width:44px;height:34px;font-size:15px;opacity:.75}
body.mob #xUse,body.mob #xCrB{display:none!important}
body.mob #xMapB,body.mob #xPauseB{opacity:.75}
body.mob #gl,body.mob #monitor{touch-action:none;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
body.mob #xPrompt{pointer-events:auto;cursor:pointer}
body.mob #xPrompt kbd{font-size:0;width:auto!important;min-width:0!important;height:auto!important;padding:4px 7px!important;line-height:1}body.mob #xPrompt kbd::after{content:'DOUBLE-TAP';font-size:11px;letter-spacing:1px}
body.mob .rbAbil{pointer-events:auto!important;bottom:calc(10% + env(safe-area-inset-bottom,0px))}
body.mob .rbAbil span{pointer-events:auto;padding:8px 12px;border-radius:18px;background:rgba(20,16,8,.72);border:1px solid rgba(232,210,122,.45);cursor:pointer;font-size:13px}
body.mob .rbAbil span.cd{opacity:.55}
body.mob .rbAbil kbd{display:none}
body.mob #rbx-ad,body.mob #rbx-caller{pointer-events:auto!important;cursor:pointer}
.mRip{position:fixed;z-index:9;width:56px;height:56px;margin:-28px 0 0 -28px;border-radius:50%;border:2px solid rgba(232,210,122,.75);pointer-events:none;animation:mRip .45s ease-out forwards}
.mRip.dbl{border-color:#ff5a3a;border-width:3px}
@keyframes mRip{from{transform:scale(.3);opacity:1}to{transform:scale(1.4);opacity:0}}
.mSide{position:fixed;z-index:9;top:42%;padding:8px 14px;font:16px var(--osd,monospace);letter-spacing:2px;color:#f0e2b8;background:rgba(10,8,4,.7);border:1px solid rgba(232,210,122,.5);pointer-events:none;animation:mSide .9s ease-out forwards}
.mSide.L{left:max(14px,env(safe-area-inset-left,0px))}.mSide.R{right:max(14px,env(safe-area-inset-right,0px))}
@keyframes mSide{0%{opacity:0;transform:translateY(6px)}15%{opacity:1;transform:none}75%{opacity:1}100%{opacity:0}}
#mGuide{position:fixed;inset:0;z-index:85;display:grid;place-items:center;background:rgba(5,4,2,.86);padding:12px;box-sizing:border-box;overflow-y:auto}
#mGuide[hidden]{display:none}
#mGuide .gb{width:min(720px,100%);background:#efe6c8;color:#2a2214;padding:16px 18px 14px;box-shadow:0 20px 60px #000;font-family:var(--doc,Courier New,monospace)}
#mGuide .gk{font-size:11px;letter-spacing:.2em;color:#9a2a1a;border-bottom:2px solid #2a2214;padding-bottom:6px}
#mGuide h2{margin:8px 0 10px;font-size:20px}
#mGuide .gg{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
#mGuide .gi{display:flex;gap:9px;align-items:center;font-size:12.5px;line-height:1.3}
#mGuide .gi svg{flex:0 0 40px;width:40px;height:40px;stroke:#2a2214;fill:none;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#mGuide .gi b{display:block;font-size:13px}
#mGuide .gf{display:flex;justify-content:space-between;align-items:center;margin-top:12px;gap:10px}
#mGuide .gf small{font-size:11.5px;color:#5d5442}
#mGuide button{font:20px var(--osd,monospace);padding:8px 22px;background:#2a2214;color:#efe6c8;border:0}
@media (max-width:620px){#mGuide .gg{grid-template-columns:1fr 1fr}}
@media (max-height:480px) and (min-width:621px){#mGuide .gb{width:min(900px,100%);padding:10px 14px 10px}#mGuide h2{display:none}#mGuide .gk{padding-bottom:4px;margin-bottom:8px}
  #mGuide .gg{grid-template-columns:repeat(4,1fr);gap:8px 10px}#mGuide .gi{flex-direction:column;align-items:flex-start;gap:4px;font-size:11px;line-height:1.25}#mGuide .gi svg{width:28px;height:28px;flex-basis:28px}#mGuide .gi b{font-size:11.5px}
  #mGuide .gf{margin-top:8px}#mGuide button{font-size:17px;padding:6px 18px}}
#mTurn{position:fixed;inset:0;z-index:84;display:none;place-items:center;text-align:center;background:#0b0a06;color:#e8d27a;font:16px var(--osd,monospace);letter-spacing:2px;padding:24px}
#mTurn svg{width:84px;height:84px;stroke:#e8d27a;fill:none;stroke-width:2.4;animation:mTurn 2.2s ease-in-out infinite}
@keyframes mTurn{0%,30%{transform:rotate(0)}60%,100%{transform:rotate(-90deg)}}
#mTurn p{margin:16px 0 4px}#mTurn small{display:block;font-size:12px;opacity:.6;letter-spacing:1px}
#mTurn button{margin-top:18px;background:none;border:1px solid #e8d27a55;color:#e8d27a;font:13px var(--osd,monospace);letter-spacing:2px;padding:8px 14px}
@media (orientation:portrait){body.mob.mPlay:not(.mAnyway) #mTurn{display:grid}}
/* short landscape phones: the HUD panels shrink into the corners so the office stays visible */
@media (max-height:480px){
  body.mob #hud .panel.tl{transform:scale(.66);transform-origin:top left}
  body.mob #hud .panel.tr{transform:scale(.6);transform-origin:top right}
  body.mob #hFlags{transform:scale(.8);transform-origin:top left;top:calc(14px + 85px * .66 + 6px)!important}
  body.mob .pkeys{display:none}
  body.mob #toast{font-size:14px}
}
/* the cameras on a short screen: buttons in a slim row under the clock, the map fills the left column, the camera name sits under the HUD */
@media (max-height:480px){
  body.mob #monitor .tools{top:calc(76px + env(safe-area-inset-top,0px));bottom:auto;left:max(12px,env(safe-area-inset-left,0px));align-items:center;gap:6px}
  body.mob #monitor .tools button{font-size:14px;padding:5px 9px}
  body.mob #monitor .tools #ventBtn{font-size:15px;padding:5px 11px;min-height:0;border-width:1px}
  body.mob #monitor .map{left:max(12px,env(safe-area-inset-left,0px));top:calc(112px + env(safe-area-inset-top,0px));bottom:auto;height:calc(100vh - 124px - env(safe-area-inset-top,0px) - env(safe-area-inset-bottom,0px));width:auto;aspect-ratio:495/450}
  body.mob #monitor .maplabel{font-size:10px;top:2px;left:5px}
  body.mob #monitor .camname{left:auto;right:max(24px,env(safe-area-inset-right,0px));top:calc(150px + env(safe-area-inset-top,0px));text-align:right;font-size:24px}
  body.mob #monitor .stamp{font-size:11px}
}`;
  document.head.appendChild(css);

  const $ = (s) => document.querySelector(s);
  const ripple = (x, y, dbl) => { const r = document.createElement('i'); r.className = 'mRip' + (dbl ? ' dbl' : ''); r.style.left = x + 'px'; r.style.top = y + 'px'; document.body.appendChild(r); setTimeout(() => r.remove(), 500); };
  const sideTag = (s, txt) => { document.querySelectorAll('.mSide.' + s).forEach((e) => e.remove()); const e = document.createElement('div'); e.className = 'mSide ' + s; e.textContent = txt; document.body.appendChild(e); setTimeout(() => e.remove(), 950); };
  const key = (k) => dispatchEvent(new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
  const unkey = (k) => dispatchEvent(new KeyboardEvent('keyup', { key: k, bubbles: true, cancelable: true }));
  const night = () => G.state === 'playing';

  /* ---------------------------------------------------------------- the office */
  const TAP_MS = 260, HOLD_MS = 280, MOVE = 11, DBL_MS = 340, DBL_PX = 90, SWIPE_PX = 64, SWIPE_MS = 420;
  let f = null, lastTap = null, multi = 0, multiT = 0;
  const gl = $('#gl');
  const ray = new THREE.Raycaster(), BOX = new THREE.Box3(), HIT = new THREE.Vector3();
  // a fingertip is not a mouse pointer: test the tap point and a ring of points around it, nearest ring first
  const RING = [[0, 0]].concat([0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos(i * Math.PI / 4) * 14, Math.sin(i * Math.PI / 4) * 14]), [0, 1, 2, 3, 4, 5, 6, 7].map((i) => [Math.cos((i + 0.5) * Math.PI / 4) * 28, Math.sin((i + 0.5) * Math.PI / 4) * 28]));
  function objectTap(x, y) {
    // the desk things: the monitor and the fan aren't in the game's click list, so test them here; doors, phone and water go to the game's own click handler
    const D = W.deskItems || {}, mine = [];
    if (D.fan) mine.push([D.fan, 'fan']); if (D.crt) mine.push([D.crt, 'crt']); if (D.phone) mine.push([D.phone, 'phone']);
    for (const [ox, oy] of RING) {
      const px = x + ox, py = y + oy; ray.setFromCamera({ x: (px / innerWidth) * 2 - 1, y: -(py / innerHeight) * 2 + 1 }, W.camera);
      let best = null;
      // their boxes, not their meshes: the fan is a wire cage a ray slips straight through
      mine.forEach(([o, id]) => { const bx = BOX.setFromObject(o), hp = ray.ray.intersectBox(bx, HIT); if (!hp) return; const d = hp.distanceTo(ray.ray.origin); if (d < 4.5 && (!best || d < best.d)) best = { d, id }; });
      // doors belong to the double-tap: a single tap on a door button would fight it (tap, tap = shut, open)
      const c = (W.clickables || []).length ? ray.intersectObjects(W.clickables, false).find((h) => !/^door/.test(h.object.userData.click || '')) : null;
      if (c && c.distance < 4.5 && (!best || c.distance <= best.d + 0.05)) { onClick({ clientX: px, clientY: py }); return true; }
      if (best) { if (best.id === 'fan') act('x'); else if (best.id === 'phone') act(' '); else act('s'); return true; }
    }
    return false;
  }
  gl.addEventListener('touchstart', (ev) => {
    if (!night()) return; ev.preventDefault(); if (AU && AU.init) AU.init();
    if (ev.touches.length >= 2) { multi = ev.touches.length; multiT = performance.now(); if (f) { clearTimeout(f.holdT); if (f.mode === 'hold') flashOff(); } f = null; return; }
    const t = ev.changedTouches[0];
    f = { id: t.identifier, x0: t.clientX, y0: t.clientY, x: t.clientX, y: t.clientY, t0: performance.now(), mode: 'tap', mx0: G.mouse.x, my0: G.mouse.y };
    const me = f; f.holdT = setTimeout(() => { if (f === me && f.mode === 'tap' && !G.mon.up && !G.bossMode) { f.mode = 'hold'; flashOn(); } }, HOLD_MS);
  }, { passive: false });
  gl.addEventListener('touchmove', (ev) => {
    if (!night() || !f) return; ev.preventDefault();
    const t = [...ev.changedTouches].find((x) => x.identifier === f.id); if (!t) return;
    const dx = t.clientX - f.x, dy = t.clientY - f.y; f.x = t.clientX; f.y = t.clientY;
    if (f.mode === 'tap' && Math.hypot(f.x - f.x0, f.y - f.y0) > MOVE) { f.mode = 'drag'; clearTimeout(f.holdT); }
    if (f.mode === 'drag' || f.mode === 'hold') {
      const k = 2.3 * (G.opts.sens || 1); // a thumb-width of drag turns the view a good way
      G.mouse.x = U.clamp(G.mouse.x + (dx / innerWidth) * k, -1, 1); G.mouse.y = U.clamp(G.mouse.y - (dy / innerHeight) * k * 0.8, -0.85, 0.85); G.mouse.moved += Math.abs(dx) + Math.abs(dy);
    }
  }, { passive: false });
  const endTouch = (ev) => {
    if (!night()) { f = null; return; }
    if (multi && ev.touches.length === 0) { const quick = performance.now() - multiT < 300; multi = 0; if (quick) { act(' '); ripple(innerWidth / 2, innerHeight / 2, true); } return; }
    if (!f) return; const t = [...ev.changedTouches].find((x) => x.identifier === f.id); if (!t) return;
    ev.preventDefault(); clearTimeout(f.holdT);
    const dur = performance.now() - f.t0, dx = t.clientX - f.x0, dy = t.clientY - f.y0, g = f; f = null;
    if (g.mode === 'hold') { flashOff(); return; }
    if (dur < SWIPE_MS && Math.abs(dy) > SWIPE_PX && Math.abs(dy) > Math.abs(dx) * 1.4) { // a flick, not a look: undo the bit of turning it caused
      G.mouse.x = g.mx0; G.mouse.y = g.my0;
      if (G.bossMode) return;
      if (dy < 0) { if (G.mask.on) act('w'); else act('s'); } else if (!G.mask.on) act('w');
      return;
    }
    if (g.mode !== 'tap' || dur > TAP_MS) return;
    const x = t.clientX, y = t.clientY;
    if (G.bossMode) { onClick({ clientX: x, clientY: y }); return; }
    const now = performance.now();
    // a double-tap always wins: it's the door, wherever on that side it lands (even on the desk)
    if (lastTap && now - lastTap.t < DBL_MS && Math.hypot(x - lastTap.x, y - lastTap.y) < DBL_PX) {
      clearTimeout(lastTap.timer); lastTap = null; const s = x < innerWidth / 2 ? 'L' : 'R'; ripple(x, y, true);
      const was = G.door[s].closed; act(s === 'L' ? 'a' : 'd'); if (G.door[s].closed !== was) { const st = G.door[s].closed ? 'SHUT' : 'OPEN'; sideTag(s, s === 'L' ? '◄ LEFT DOOR · ' + st : 'RIGHT DOOR · ' + st + ' ►'); }
      return;
    }
    // a single tap uses whatever is under it, once it's clear no second tap is coming
    ripple(x, y);
    lastTap = { t: now, x, y, timer: setTimeout(() => { if (lastTap && lastTap.t === now) lastTap = null; if (night() && !G.mon.up) objectTap(x, y); }, DBL_MS) };
  };
  gl.addEventListener('touchend', endTouch, { passive: false }); gl.addEventListener('touchcancel', endTouch, { passive: false });
  function flashOn() { if (G.mon.up || G.powerOut) return; if (!G.flash.on) act('z'); if (navigator.vibrate) navigator.vibrate(8); }
  function flashOff() { if (G.flash.on) { if (G.opts.flMode === 'hold') unkey('z'); else act('z'); } }

  /* ---------------------------------------------------------------- the cameras */
  const mon = $('#monitor'); let m = null;
  mon.addEventListener('touchstart', (ev) => { if (!night() || ev.touches.length > 1) { m = null; return; } const t = ev.changedTouches[0]; m = { x: t.clientX, y: t.clientY, t: performance.now(), onUi: !!t.target.closest('button,.map,canvas#mapCv,[id^="rbx-"]') }; }, { passive: true });
  mon.addEventListener('touchend', (ev) => {
    if (!m || !night()) return; const t = ev.changedTouches[0], dx = t.clientX - m.x, dy = t.clientY - m.y, dur = performance.now() - m.t, g = m; m = null;
    if (dur > SWIPE_MS) return;
    if (dy > SWIPE_PX && dy > Math.abs(dx) * 1.4) { ev.preventDefault(); if (G.mon.up) act('s'); return; }
    if (!g.onUi && Math.abs(dx) > SWIPE_PX && Math.abs(dx) > Math.abs(dy) * 1.4 && G.mon.up) { ev.preventDefault(); act(dx < 0 ? 'arrowright' : 'arrowleft'); }
  }, { passive: false });

  /* ---------------------------------------------------------------- Rock Bottom: chips and phone ads */
  document.addEventListener('click', (ev) => {
    if (!night()) return;
    const chip = ev.target.closest && ev.target.closest('.rbAbil span'); if (chip) { const kb = chip.querySelector('kbd'); if (kb) { key(kb.textContent.trim().toLowerCase()); ripple(ev.clientX, ev.clientY); } return; }
    if (ev.target.closest && ev.target.closest('#rbx-ad,#rbx-caller') && !ev.target.closest('button')) act(' ');
  }, true);

  /* ---------------------------------------------------------------- words that name keys */
  const SWAP = [[/PRESS X FOR THE FAN/g, 'TAP THE FAN'], [/· C TO CLIMB DOWN/g, '· TAP CLIMB TO GET DOWN'], [/PRESS C\b/g, 'TAP CLIMB'], [/PRESS SPACE TO HANG UP/g, 'TAP TO HANG UP'], [/PRESS SPACE/g, 'TWO-FINGER TAP'], [/\(PRESS E\)/g, '(DOUBLE-TAP)']];
  const swap = (s) => (typeof s === 'string' ? SWAP.reduce((a, [r, w]) => a.replace(r, w), s) : s);
  const t0 = G.toast; G.toast = function (msg, ...a) { return t0.call(this, swap(msg), ...a); };
  new MutationObserver((list) => list.forEach((r) => r.addedNodes.forEach((n) => { if (n.nodeType === 1) n.querySelectorAll('em,small,span').forEach((e) => { if (/PRESS (SPACE|C)\b/.test(e.textContent)) e.textContent = swap(e.textContent); }); }))).observe(document.getElementById('app'), { childList: true, subtree: true });

  /* ---------------------------------------------------------------- expeditions */
  const xt = $('#xtouch'); let xl = null, xs = null, xlTap = null, xsTap = null;
  if (xt) {
    xt.addEventListener('touchstart', (ev) => { for (const t of ev.changedTouches) { if (t.target.closest('button')) continue; const o = { id: t.identifier, x: t.clientX, y: t.clientY, t: performance.now() }; if (t.clientX < innerWidth * 0.45) xs = o; else xl = o; } }, { passive: true });
    xt.addEventListener('touchend', (ev) => {
      for (const t of ev.changedTouches) {
        const now = performance.now();
        const isTap = (o) => o && o.id === t.identifier && now - o.t < TAP_MS && Math.hypot(t.clientX - o.x, t.clientY - o.y) < MOVE + 4;
        if (isTap(xl)) {
          if (typeof DLG !== 'undefined' && DLG.active) { DLG.advance(); xlTap = null; }
          else if (xlTap && now - xlTap < DBL_MS) { xlTap = null; XP.key('e'); ripple(t.clientX, t.clientY, true); }
          else xlTap = now;
        } else if (isTap(xs)) {
          if (xsTap && now - xsTap < DBL_MS) { xsTap = null; XP.tCrouch = !XP.tCrouch; const b = $('#xCrB'); if (b) b.classList.toggle('on', XP.tCrouch); if (G.toast) G.toast(XP.tCrouch ? 'CROUCHING' : 'STANDING', 0.9); ripple(t.clientX, t.clientY, true); }
          else xsTap = now;
        }
        if (xl && xl.id === t.identifier) xl = null; if (xs && xs.id === t.identifier) xs = null;
      }
    }, { passive: true });
  }
  const xp = $('#xPrompt'); if (xp) xp.addEventListener('click', () => { if (G.state === 'explore') XP.key('e'); });

  /* ---------------------------------------------------------------- the gesture guide (first touch night, and from pause) */
  const ICO = {
    drag: '<path d="M8 20l-4-4 4-4M32 20l4-4-4-4M4 16h32"/><circle cx="20" cy="27" r="5"/>',
    hold: '<circle cx="20" cy="22" r="5"/><circle cx="20" cy="22" r="11" stroke-dasharray="3 4"/><path d="M20 4v5"/>',
    dbl: '<circle cx="12" cy="22" r="5"/><circle cx="12" cy="22" r="10" stroke-dasharray="2 3"/><path d="M26 10v24M26 10h8v24h-8"/>',
    up: '<rect x="8" y="6" width="24" height="18" rx="2"/><path d="M20 38V28M15 33l5-5 5 5"/>',
    down: '<path d="M10 12c4-6 16-6 20 0v8c-4 6-16 6-20 0z"/><path d="M20 26v10M15 31l5 5 5-5"/>',
    tap: '<path d="M8 28h24M12 28V18h6v10M24 28v-6h5v6"/><circle cx="15" cy="10" r="3"/>',
    two: '<circle cx="14" cy="20" r="5"/><circle cx="27" cy="20" r="5"/><path d="M8 34h26"/>',
    side: '<path d="M14 10l-8 10 8 10M26 10l8 10-8 10"/>',
    pad: '<circle cx="12" cy="24" r="8"/><circle cx="12" cy="24" r="3"/><path d="M26 14l8 8-8 8"/>',
  };
  const G1 = [['drag', 'DRAG', 'Look around. The flashlight aims where you look.'], ['hold', 'PRESS & HOLD', 'Flashlight on while your finger stays down.'], ['dbl', 'DOUBLE-TAP A SIDE', 'Shut or open that side\'s door.'],
    ['up', 'SWIPE UP', 'Raise the cameras. Swipe down to drop them, sideways to change camera.'], ['down', 'SWIPE DOWN', 'Put the mask on. Swipe up to take it off.'], ['tap', 'TAP THINGS', 'Tap the fan, the water, the phone or the monitor.'],
    ['two', 'TWO-FINGER TAP', 'Answer or hang up the phone.'], ['pad', 'EXPEDITIONS', 'Left thumb walks, right thumb looks. Double-tap right to use, double-tap left to crouch.']];
  const guide = document.createElement('div'); guide.id = 'mGuide'; guide.hidden = true;
  guide.innerHTML = `<div class="gb" role="dialog" aria-modal="true" aria-labelledby="mgT"><div class="gk">M.E.G. MEMO · TOUCH CONTROLS</div><h2 id="mgT">NO KEYBOARD? NO PROBLEM.</h2><div class="gg">${G1.map(([i, b, t]) => `<div class="gi"><svg viewBox="0 0 40 40" aria-hidden="true">${ICO[i]}</svg><div><b>${b}</b>${t}</div></div>`).join('')}</div><div class="gf"><small>Open this again any time from the pause menu.</small><button type="button" id="mgOk">GOT IT</button></div></div>`;
  document.body.appendChild(guide);
  let guidePrev = null;
  const showGuide = (fromPause) => {
    guide.hidden = false;
    if (!fromPause && G.state === 'playing') { guidePrev = 'playing'; G.state = 'guide'; } // the night waits while you read
  };
  const hideGuide = () => { guide.hidden = true; U.store.set('touchGuide', 1); if (guidePrev && G.state === 'guide') { G.state = guidePrev; G.last = performance.now(); } guidePrev = null; };
  guide.addEventListener('click', (ev) => { if (ev.target.id === 'mgOk' || ev.target === guide) hideGuide(); });
  const sn = startNight; startNight = function () { // eslint-disable-line no-global-assign
    const r = sn.apply(this, arguments);
    if (!U.store.get('touchGuide', 0) && G.state === 'playing') setTimeout(() => { if (G.state === 'playing') showGuide(false); }, 400);
    return r;
  };
  // pause menu: "TOUCH CONTROLS" button, and the key list swapped for the gesture list
  const prow = document.querySelector('#pause .row');
  if (prow) { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = 'TOUCH CONTROLS'; b.addEventListener('click', () => showGuide(true)); prow.appendChild(b); }

  /* ---------------------------------------------------------------- the title: zoom in on the terminal so its menu is readable */
  if (typeof TITLE !== 'undefined') {
    const tu = TITLE.update.bind(TITLE);
    TITLE.update = function (dt, t) {
      tu(dt, t);
      if (typeof PC !== 'undefined' && PC.g) { const ar = innerWidth / innerHeight, want = ar > 1.6 ? 33 : ar > 1.1 ? 37 : 44; if (W.camera.fov !== want) { W.camera.fov = want; W.camera.updateProjectionMatrix(); } }
    };
  }

  /* ---------------------------------------------------------------- portrait: ask for landscape during play */
  const turn = document.createElement('div'); turn.id = 'mTurn';
  turn.innerHTML = '<div><svg viewBox="0 0 48 48" aria-hidden="true"><rect x="14" y="5" width="20" height="38" rx="3"/><path d="M21 38h6"/></svg><p>TURN YOUR PHONE SIDEWAYS</p><small>The office needs the room.</small><button type="button">PLAY UPRIGHT ANYWAY</button></div>';
  document.body.appendChild(turn);
  turn.querySelector('button').addEventListener('click', () => document.body.classList.add('mAnyway'));
  const fixFoot = () => { const ft = document.getElementById('tFoot'); if (ft && /SELECT/.test(ft.innerHTML)) ft.innerHTML = ft.innerHTML.replace(/<kbd>↑<\/kbd>\s*<kbd>↓<\/kbd>\s*SELECT(&nbsp;|\s)*<kbd>ENTER<\/kbd>\s*CONFIRM/, 'TAP AN OPTION'); };
  setInterval(() => { document.body.classList.toggle('mPlay', G.state === 'playing' || G.state === 'explore' || G.state === 'guide'); if (G.state === 'title') fixFoot(); }, 300);

  window.MOBILE = { showGuide, hideGuide, objectTap };
})();
