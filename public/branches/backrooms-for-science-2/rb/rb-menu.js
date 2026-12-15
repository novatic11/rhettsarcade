/* ==================================================================
   ROCK BOTTOM · its own main menu
   No computer down here. The mode opens on the brass control panel of the Halvard service lift, at the bottom
   of a wet concrete shaft (a bulb on a cord, a dripping pipe, the floor dial stuck at the deepest you've been).
   Its CUSTOM NIGHT is a cork board: pin specimen photos, write each one's AI on its tag, clock in.
   Its LOGBOOK is a paper ledger of everything you've survived.
   ================================================================== */
(() => {
  'use strict';
  const RBE = window.RBE, E = ENDLESS, X = E.X;
  const ov = (id, cls) => { let el = q$('#' + id); if (!el) { el = document.createElement('div'); el.id = id; q$('#app').appendChild(el); } el.className = cls; el.hidden = false; return el; };
  const hideOwn = () => ['rbHome', 'rbCn', 'rbLog'].forEach((id) => { const e = q$('#' + id); if (e) e.hidden = true; });
  const vis = (id) => { const e = q$('#' + id); return !!(e && !e.hidden); };

  /* ---------------------------------------------------------------- the shaft's own sound: a lamp hum, the pipe dripping, the lift's clunks */
  let hum = null, dripT = null;
  const ambOn = () => {
    if (!AU.ctx) return;
    if (!hum) { hum = AU.loop('hum'); hum.set(0.035); }
    if (!dripT) dripT = setInterval(() => { if (!vis('rbHome') && !vis('rbCn')) return; AU.tone({ freq: U.rand(1500, 2300), slide: U.rand(500, 800), dur: 0.08, gain: 0.02, type: 'sine', pan: 0.6 }); if (Math.random() < 0.25) setTimeout(() => AU.tone({ freq: U.rand(900, 1300), slide: 400, dur: 0.06, gain: 0.012, type: 'sine', pan: 0.6 }), 140); }, 2600);
  };
  const ambOff = () => { if (hum) { hum.stop(); hum = null; } clearInterval(dripT); dripT = null; };
  const clunk = (g = 0.7) => { AU.play('rb_metal', { gain: g }) || AU.bang(0, 0.4); AU.tone({ freq: 70, slide: 48, dur: 0.5, gain: 0.06, type: 'sawtooth', filter: { freq: 260 } }); };
  const tick = () => AU.tone({ freq: 1800, dur: 0.025, gain: 0.025, type: 'square' });

  /* ---------------------------------------------------------------- the shaft */
  const shaft = () => `<svg viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>
      <linearGradient id="rhW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#090806"/><stop offset=".5" stop-color="#1d1a13"/><stop offset="1" stop-color="#0c0a07"/></linearGradient>
      <radialGradient id="rhL" cx=".5" cy="0" r="1"><stop offset="0" stop-color="#ffd890" stop-opacity=".42"/><stop offset=".45" stop-color="#ffb860" stop-opacity=".09"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient>
      <radialGradient id="rhB" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#fff6d8"/><stop offset=".35" stop-color="#ffd27a"/><stop offset="1" stop-color="#ff9a30" stop-opacity="0"/></radialGradient>
      <radialGradient id="rhPool" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffcf80" stop-opacity=".22"/><stop offset="1" stop-color="#ffcf80" stop-opacity="0"/></radialGradient>
      <linearGradient id="rhF" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1c180f"/><stop offset="1" stop-color="#060504"/></linearGradient>
      <linearGradient id="rhRail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1e1b16"/><stop offset=".45" stop-color="#57503f"/><stop offset=".6" stop-color="#3a352b"/><stop offset="1" stop-color="#121010"/></linearGradient>
      <linearGradient id="rhPipe" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#24160c"/><stop offset=".4" stop-color="#8a5430"/><stop offset=".55" stop-color="#6a3e20"/><stop offset="1" stop-color="#170d06"/></linearGradient>
      <linearGradient id="rhPipeH" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#24160c"/><stop offset=".4" stop-color="#8a5430"/><stop offset=".55" stop-color="#6a3e20"/><stop offset="1" stop-color="#170d06"/></linearGradient>
      <linearGradient id="rhGate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3428"/><stop offset="1" stop-color="#16130e"/></linearGradient>
      <filter id="rhN" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="7"/><feColorMatrix values="0 0 0 0 .55  0 0 0 0 .5  0 0 0 0 .4  0 0 0 .16 0"/></filter>
      <filter id="rhS" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".006 .05" numOctaves="3" seed="4"/><feColorMatrix values="0 0 0 0 .02  0 0 0 0 .015  0 0 0 0 .01  0 0 0 -1.6 1"/></filter>
    </defs>
    <rect width="1600" height="900" fill="url(#rhW)"/>
    <rect width="1600" height="900" filter="url(#rhS)" opacity=".85"/>
    <rect width="1600" height="900" filter="url(#rhN)"/>
    ${[170, 390, 610].map((y) => `<path d="M0 ${y}H1600" stroke="#000" stroke-width="3" opacity=".35"/><path d="M0 ${y + 3}H1600" stroke="#c8b080" stroke-width="1" opacity=".05"/>`).join('')}
    ${[...Array(14)].map((_, i) => `<circle cx="${60 + i * 118}" cy="${180 + ((i * 7) % 3) * 220}" r="4" fill="#000" opacity=".4"/>`).join('')}
    <text x="250" y="560" font-size="300" fill="#d8c080" opacity=".055" font-family="Impact, 'Arial Black', sans-serif" letter-spacing="14">B10</text>
    <path d="M330 640l60 60 60-60" stroke="#d8c080" stroke-width="22" fill="none" opacity=".05"/>
    <g opacity=".9">${[96, 1472].map((x) => `<rect x="${x}" y="0" width="34" height="900" fill="url(#rhRail)"/><rect x="${x + 12}" y="0" width="10" height="900" fill="#0a0908" opacity=".5"/>${[...Array(10)].map((_, k) => `<circle cx="${x + 6}" cy="${40 + k * 90}" r="3.2" fill="#6a6250"/><circle cx="${x + 28}" cy="${40 + k * 90}" r="3.2" fill="#6a6250"/>`).join('')}`).join('')}</g>
    <g class="rhCables">${[560, 600].map((x, i) => `<path d="M${x} -10C${x + 6} 200 ${x - 6} 420 ${x + 4} 900" stroke="#0c0b09" stroke-width="${6 - i}" fill="none"/>`).join('')}</g>
    <rect x="1300" y="0" width="38" height="660" fill="url(#rhPipe)"/>
    <rect x="1290" y="120" width="58" height="22" rx="3" fill="#4a2c16"/><rect x="1290" y="440" width="58" height="22" rx="3" fill="#4a2c16"/>
    <rect x="1338" y="300" width="134" height="34" fill="url(#rhPipeH)"/><circle cx="1400" cy="317" r="26" fill="none" stroke="#7a2a1a" stroke-width="7"/><path d="M1400 291v52M1374 317h52" stroke="#7a2a1a" stroke-width="5"/>
    <path d="M1300 640h38v26h-38z" fill="#3a2210"/><path d="M1306 666q13 18 26 0" fill="#2a180a"/>
    <path d="M1338 120q20 30 6 90q-4 40 10 100" stroke="#6a4a2a" stroke-width="3" fill="none" opacity=".4"/>
    <rect y="760" width="1600" height="140" fill="url(#rhF)"/>
    <path d="M0 760H1600" stroke="#000" stroke-width="4" opacity=".6"/>
    <ellipse cx="1319" cy="812" rx="120" ry="16" fill="#08090a"/><ellipse cx="1319" cy="808" rx="100" ry="9" fill="#2a2a24" opacity=".35"/>
    <ellipse class="rhRip" cx="1319" cy="810" rx="70" ry="9" fill="none" stroke="#c8c0a0" stroke-width="1.6"/>
    <ellipse class="rhRip r2" cx="1319" cy="810" rx="70" ry="9" fill="none" stroke="#c8c0a0" stroke-width="1.2"/>
    <ellipse class="rhDrip" cx="1319" cy="672" rx="3.2" ry="5" fill="#d8e0e0"/>
    <g class="rhBulb">
      <path d="M380 -10V214" stroke="#0e0d0b" stroke-width="4"/>
      <polygon class="rhCone" points="380,236 120,900 640,900" fill="url(#rhL)"/>
      <ellipse class="rhCone" cx="380" cy="840" rx="300" ry="50" fill="url(#rhPool)"/>
      <rect x="368" y="206" width="24" height="22" rx="3" fill="#3a3326"/><rect x="368" y="210" width="24" height="3" fill="#57503f"/>
      <circle class="rhGlow" cx="380" cy="248" r="70" fill="url(#rhB)" opacity=".55"/>
      <path d="M368 228q-6 18 0 30q12 14 24 0q6-12 0-30z" fill="#fff4cc" opacity=".95"/>
    </g>
    ${[...Array(22)].map((_, i) => `<circle class="rhMote" cx="${200 + ((i * 61) % 380)}" cy="${300 + ((i * 113) % 460)}" r="${0.8 + (i % 3) * 0.6}" fill="#ffe8b0" style="animation-delay:${(i * 0.53) % 9}s"/>`).join('')}
  </svg>`;

  /* ---------------------------------------------------------------- the floor dial (its needle rests on the deepest round you've reached) */
  const dial = (best) => {
    const N = 11, lab = (i) => (i === 0 ? 'G' : i === N ? '∞' : 'B' + i), ang = (i) => Math.PI - (i / N) * Math.PI;
    const at = Math.min(best, N), deg = -90 + (at / N) * 180;
    return `<svg viewBox="0 0 240 132" aria-hidden="true"><defs><radialGradient id="rhDf" cx=".5" cy="1" r="1"><stop offset="0" stop-color="#f6ecc8"/><stop offset="1" stop-color="#cfc29a"/></radialGradient></defs>
      <path d="M12 122A108 108 0 0 1 228 122Z" fill="#3a2a10"/><path d="M20 120A100 100 0 0 1 220 120Z" fill="url(#rhDf)"/>
      ${[...Array(N + 1)].map((_, i) => { const a = ang(i), c = Math.cos(a), s = Math.sin(a); return `<path d="M${120 + c * 90} ${120 - s * 90}L${120 + c * 80} ${120 - s * 80}" stroke="${i <= at && best ? '#8a1a10' : '#3a2a10'}" stroke-width="2.4"/><text x="${(120 + c * 66).toFixed(1)}" y="${(124 - s * 66).toFixed(1)}" font-size="${i === N ? 15 : 11}" text-anchor="middle" fill="${i <= at && best ? '#8a1a10' : '#3a2a10'}" font-family="'Courier Prime', monospace" font-weight="bold">${lab(i)}</text>`; }).join('')}
      <g class="rhNeedle" style="--deg:${deg}deg"><path d="M118 120L120 34L122 120Z" fill="#1a1208"/><path d="M120 34l-3 14h6z" fill="#b01a10"/></g>
      <circle cx="120" cy="120" r="9" fill="#5a4418" stroke="#2a1e08" stroke-width="2"/><circle cx="118" cy="118" r="3" fill="#e8d090" opacity=".7"/></svg>`;
  };
  const screws = () => [[14, 14], ['calc(100% - 30px)', 14], [14, 'calc(100% - 30px)'], ['calc(100% - 30px)', 'calc(100% - 30px)']].map(([x, y], i) => `<i class="rhScrew" style="left:${typeof x === 'number' ? x + 'px' : x};top:${typeof y === 'number' ? y + 'px' : y};--s:${i * 47}deg"></i>`).join('');

  /* ---------------------------------------------------------------- the lift's panel: Rock Bottom's main menu */
  RB.home = () => {
    AU.init(); if (typeof TITLE !== 'undefined') { TITLE.hide(); TITLE.menu = null; } q$('#title').hidden = true;
    RB.hideMenu(); hideOwn(); E.music(false); if (RB.on && !E.on && !RB.cnOn) RB.splice(false);
    const st = RB.stats(), sv = RB.saved(), best = st.best || 0, cnb = U.store.get('rbCnBest', 0) || 0, known = (U.store.get('rbKnown', []) || []).length;
    const items = [];
    if (sv) items.push({ a: 'cont', l: 'CONTINUE', s: 'B' + sv.round + ' · ' + RB.CHBY[sv.char].n + ' · ' + RB.DIFF[sv.diff].n + ' · $' + sv.money, k: 'go' });
    items.push({ a: 'new', l: sv ? 'NEW DESCENT' : 'DESCEND', s: sv ? 'Start over with a new researcher. Replaces the saved run.' : 'Pick a researcher. Ten floors down.', k: 'go' });
    items.push({ a: 'cn', l: 'CUSTOM NIGHT', s: 'Pin specimens to the board and set their AI.' + (cnb ? ' Best ' + cnb + ' pts.' : ''), k: 'b' });
    items.push({ a: 'log', l: 'LOGBOOK', s: 'Deepest ' + (best ? 'B' + best : 'floor: none yet') + ' · ' + st.ends + (st.ends === 1 ? ' doorcase' : ' doorcases') + ' · ' + known + '/' + RB.CH.length + ' researchers', k: 'b' });
    const el = ov('rbHome', 'rbHome');
    el.innerHTML = `<div class="rhScene">${shaft()}</div>
      <div class="rhPanel" role="menu" aria-label="Rock Bottom">${screws()}
        <div class="rhTop"><div class="rhDial">${dial(best)}</div><div class="rhDialL">DEEPEST FLOOR · ${best ? 'B' + Math.min(best, 99) : 'NONE YET'}</div></div>
        <h1 class="rhT">ROCK<span>BOTTOM</span></h1>
        <div class="rhSub">HALVARD LAB 4 · SERVICE LIFT · CAPACITY ONE RESEARCHER</div>
        <div class="rhBtns">${items.map((it) => `<button type="button" class="rhB ${it.k}" data-a="${it.a}" role="menuitem"><span class="cap"><i></i></span><span class="lb"><b>${it.l}</b><small>${esc(it.s)}</small></span></button>`).join('')}</div>
        <div class="rhFoot"><button type="button" class="rhStop" data-a="up" role="menuitem" aria-label="Surface: back to the title"><span></span></button><div class="rhStopL"><b>SURFACE</b><small>BACK TO THE TITLE</small></div>
          <div class="rhPlaque">INSPECTED<br><b>11/95</b><br>DO NOT RIDE<br>BELOW B10</div></div>
      </div>
      <p class="rhKeys">↑ ↓ CHOOSE · ENTER PRESS · ESC SURFACE</p>`;
    el.querySelectorAll('[data-a]').forEach((b) => { b.onclick = () => press(b.dataset.a, b); b.onmouseenter = () => { tick(); b.focus({ preventScroll: true }); }; });
    ambOn(); FADE.to(0, 0.5);
    setTimeout(() => { const f = el.querySelector('.rhB'); if (f && vis('rbHome')) f.focus({ preventScroll: true }); }, 60);
  };
  let busy = false;
  function press(a, b) {
    if (busy) return; AU.init(); clunk(a === 'up' ? 0.4 : 0.7); if (b) { b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 220); }
    const p = q$('#rbHome .rhPanel');
    if (a === 'log') { RB.logbook(); return; }
    busy = true; const done = () => { busy = false; };
    if (a === 'up') { FADE.to(1, 0.4).then(() => { hideOwn(); ambOff(); TITLE.backTo = null; TITLE.show(); done(); }); return; }
    if (p) p.classList.add('shake');
    AU.tone({ freq: 55, slide: 40, dur: 1.4, gain: 0.07, type: 'sawtooth', filter: { freq: 200 } });
    setTimeout(() => FADE.to(1, 0.45).then(() => {
      if (p) p.classList.remove('shake'); done();
      if (a === 'new') { hideOwn(); ambOff(); RB.chars(); }
      else if (a === 'cont') { const s = RB.saved(); hideOwn(); ambOff(); if (s) RB.start(s.char, s.diff, s); else RB.home(); }
      else if (a === 'cn') RB.board();
    }), 420);
  }
  RB.newRun = () => { hideOwn(); ambOff(); RB.chars(); }; // straight to the researcher screen, the lift panel put away
  addEventListener('keydown', (ev) => {
    if (!vis('rbHome') || vis('rbLog') || q$('#rbWarn') || E.on) return;
    const bs = [...q$('#rbHome').querySelectorAll('.rhB, .rhStop')], i = bs.indexOf(document.activeElement), k = ev.key;
    if (k === 'ArrowDown' || k === 'ArrowUp') { const j = i < 0 ? 0 : Math.max(0, Math.min(bs.length - 1, i + (k === 'ArrowDown' ? 1 : -1))); /* no wrapping: Up from the top never lands on SURFACE */ bs[j].focus(); tick(); ev.preventDefault(); }
    else if (k === 'Escape') { press('up'); ev.preventDefault(); }
    else if (k === 'Enter' && i < 0) { bs[0].click(); ev.preventDefault(); }
  }, true);

  /* ---------------------------------------------------------------- the logbook */
  RB.logbook = () => {
    const st = RB.stats(), by = st.endBy || {}, known = (U.store.get('rbKnown', []) || []).length, cnb = U.store.get('rbCnBest', 0) || 0;
    const rows = [['Nights survived', st.nights], ['Deepest floor', st.best ? 'B' + st.best : '—'], ['Doorcases stepped through', st.ends], ['Times it got you', st.deaths], ['Doors opened', st.doors], ['Cash earned', '$' + (st.earned || 0)], ['Most cash held', '$' + (st.maxCash || 0)], ['Almond water drunk', st.waters], ['Sunky kept happy', st.sunky], ['Spokeslady hung up on', st.hang], ['CAM REC stopped', st.rec], ['Researchers on file', known + ' / ' + RB.CH.length], ['Custom night best', cnb ? cnb + ' pts' : '—']];
    const esc2 = Object.entries(by).filter(([id]) => RB.CHBY[id]).map(([id, n]) => `<li><span>${esc(RB.CHBY[id].n)}</span><b>${n}</b></li>`).join('');
    const el = ov('rbLog', 'rbLog');
    el.innerHTML = `<div class="rlBook" role="dialog" aria-modal="true" aria-labelledby="rlT"><div class="rlPage l"><div class="rlHd">PROPERTY OF HALVARD LAB 4 · SERVICE LIFT</div><h2 id="rlT">LOGBOOK</h2>
        <table>${rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</table></div>
      <div class="rlPage r"><h3>MADE IT OUT</h3>${esc2 ? `<ul>${esc2}</ul>` : '<p class="rlNone">Nobody has come back up yet.</p>'}
        <p class="rlScrawl">${st.ends ? 'they say the grass is cold in the morning' : 'the bottom is further than the dial says'}</p>
        <button type="button" class="rlClose" data-a="close">CLOSE THE BOOK</button></div></div>`;
    AU.tone({ freq: 300, slide: 200, dur: 0.18, gain: 0.03, type: 'triangle' }); AU.noise({ dur: 0.25, gain: 0.03, filter: { type: 'bandpass', freq: 1800 } });
    const close = () => { el.hidden = true; AU.noise({ dur: 0.15, gain: 0.03, filter: { type: 'bandpass', freq: 1400 } }); const f = q$('#rbHome .rhB[data-a="log"]'); if (f) f.focus(); };
    el.querySelector('[data-a="close"]').onclick = close; el.onclick = (ev) => { if (ev.target === el) close(); };
    setTimeout(() => el.querySelector('[data-a="close"]').focus(), 30);
  };
  addEventListener('keydown', (ev) => { if (vis('rbLog') && (ev.key === 'Escape' || ev.key === 'Enter')) { ev.stopImmediatePropagation(); ev.preventDefault(); q$('#rbLog [data-a="close"]').click(); } }, true);

  /* ---------------------------------------------------------------- the specimen board: Rock Bottom's custom night */
  const CNK = 'rbCn';
  const load = () => { const c = U.store.get(CNK, null) || {}; const ch = c.char && RB.CHBY[c.char] && RB.unlocked(RB.CHBY[c.char]) ? c.char : 'halvard'; return { ai: c.ai || {}, char: ch, last: c.last || 10 }; };
  const saveCn = () => U.store.set(CNK, cn);
  let cn = load();
  // every specimen: the 43 Rock Bottom entities first, then the original roster
  const OLD = () => ENT.filter((d) => !d.rb).map((d) => d.id);
  const ALL = () => RB.IDS.concat(OLD());
  const def = (id) => RB.DEF[id] || ENT.find((d) => d.id === id);
  const picked = () => ALL().filter((id) => (cn.ai[id] || 0) > 0);
  const pts = () => picked().reduce((a, id) => a + cn.ai[id] * 10, 0);
  RB.board = async () => {
    cn = load(); hideOwn(); RB.hideMenu(); RB.splice(true); ambOn();
    const lb = q$('#rbCn'); if (lb) lb.hidden = true;
    await ensureModels(ALL(), 'DEVELOPING THE PHOTOS'); if (E.on || (G.state === 'playing')) return;
    renderBoard(); FADE.to(0, 0.5);
  };
  function cardHtml(id, i) {
    const d = def(id), a = cn.ai[id] || 0, rot = (((i * 37) % 9) - 4) * 0.7, pin = ['#c8281e', '#2a6ac8', '#e8b820', '#2a9a4a', '#c8c8c8'][i % 5];
    return `<div class="pol${a ? ' on' : ''}" style="--r:${rot}deg;--pin:${pin}" data-id="${id}"><b class="pin"></b>
      <button type="button" class="ph" data-t="${id}" aria-pressed="${a ? 'true' : 'false'}" aria-label="${esc(d.name)}: AI ${a}"><img src="${portraits[id] || ''}" alt=""><i class="x">NOT ON SHIFT</i></button>
      <div class="nm">${esc(d.name)}</div>
      <div class="tag"><button type="button" class="dn" data-d="-1" data-id="${id}" aria-label="Lower ${esc(d.name)}'s AI">−</button><span>${a}</span><button type="button" class="up" data-d="1" data-id="${id}" aria-label="Raise ${esc(d.name)}'s AI">+</button></div></div>`;
  }
  function sideHtml() {
    const c = RB.CHBY[cn.char], n = picked().length, p = pts(), best = U.store.get('rbCnBest', 0) || 0;
    return `<div class="cbClip"></div><div class="cbSheet">
      <div class="cbHd">NIGHT SHIFT ROTA · FORM 7-B</div>
      <div class="cbRow"><span>RESEARCHER ON DUTY</span></div>
      <div class="cbChar"><button type="button" class="cbArr" data-c="-1" aria-label="Previous researcher">◄</button><div class="cbBust">${RB.bust(c, 'cnb')}</div><button type="button" class="cbArr" data-c="1" aria-label="Next researcher">►</button></div>
      <div class="cbName">${esc(c.n)}</div><p class="cbAb">${esc(c.d || '')}${c.down ? ' <em>' + esc(c.down) + '</em>' : ''}</p>
      <div class="cbRow"><span>PRESETS</span></div>
      <div class="cbPre">${[['0', 'CLEAR'], ['5', 'ALL 5'], ['10', 'ALL 10'], ['20', 'ALL 20'], ['r', 'RANDOM 5']].map(([v, l]) => `<button type="button" data-p="${v}">${l}</button>`).join('')}</div>
      <div class="cbInfo" aria-live="polite"><b>Hover a photo</b>to read its file. Click a photo to pin it on or off; the tag sets its AI (shift-click for 5 at a time).</div>
      <div class="cbTot"><span><b>${n}</b>PINNED</span><span><b>${p}</b>POINTS</span><span><b>${best}</b>BEST</span></div>
      <p class="cbNote">4:00 AM to 6:00 AM, like a Rock Bottom night. Custom nights never count toward unlocks.</p>
      <div class="cbGo"><button type="button" class="cbBack" data-a="back">◄ THE LIFT</button><button type="button" class="cbIn" data-a="go" ${n ? '' : 'disabled'}><span>CLOCK IN</span><small>${n ? p + ' PTS' : 'PIN SOMEONE'}</small></button></div></div>`;
  }
  function renderBoard() {
    const el = ov('rbCn', 'rbCn');
    el.innerHTML = `<div class="cnWall"></div><div class="cnFrame"><div class="cnPlank">SPECIMEN BOARD · ROCK BOTTOM CUSTOM NIGHT</div>
      <div class="cnMain"><div class="cnBoard"><div class="cnGrid"><h3 class="cnSec">ROCK BOTTOM · ${RB.IDS.length}</h3>${RB.IDS.map(cardHtml).join('')}<h3 class="cnSec">THE ORIGINAL ROSTER · ${OLD().length}</h3>${OLD().map((id, i) => cardHtml(id, i + RB.IDS.length)).join('')}</div></div><aside class="cnSide">${sideHtml()}</aside></div></div>
      <p class="cnKeys">CLICK A PHOTO TO PIN IT · + / − ON ITS TAG FOR AI · ENTER CLOCK IN · ESC THE LIFT</p>`;
    wire(el);
  }
  const refreshSide = () => { const s = q$('#rbCn .cnSide'); if (!s) return; s.innerHTML = sideHtml(); wireSide(q$('#rbCn')); };
  const refreshCard = (id) => { const c = q$('#rbCn .pol[data-id="' + id + '"]'); if (!c) return; const a = cn.ai[id] || 0; c.classList.toggle('on', a > 0); c.querySelector('.tag span').textContent = a; const ph = c.querySelector('.ph'); ph.setAttribute('aria-pressed', a ? 'true' : 'false'); ph.setAttribute('aria-label', def(id).name + ': AI ' + a); };
  const setAi = (id, v) => { const a = U.clamp(Math.round(v), 0, 20); cn.ai[id] = a; if (a) cn.last = a; saveCn(); refreshCard(id); refreshSide(); };
  const info = (id) => { const d = def(id), box = q$('#rbCn .cbInfo'); if (box && d) box.innerHTML = `<b>${esc(d.name)}</b><span class="wh">${esc(d.where || '')}</span>${esc(d.how || d.desc || '')}`; };
  function wire(el) {
    el.querySelectorAll('.ph').forEach((b) => { b.onclick = () => { const id = b.dataset.t, a = cn.ai[id] || 0; setAi(id, a ? 0 : cn.last || 10); (a ? AU.tone({ freq: 380, slide: 240, dur: 0.08, gain: 0.04, type: 'triangle' }) : (AU.play('rb_knock', { gain: 0.35 }) || tick())); info(id); }; });
    el.querySelectorAll('.tag button').forEach((b) => { b.onclick = (ev) => { const id = b.dataset.id; setAi(id, (cn.ai[id] || 0) + (+b.dataset.d) * (ev.shiftKey ? 5 : 1)); tick(); }; });
    el.querySelectorAll('.pol').forEach((p) => { p.onmouseenter = () => info(p.dataset.id); p.addEventListener('focusin', () => info(p.dataset.id)); });
    wireSide(el);
  }
  function wireSide(el) {
    const ok = RB.CH.filter((c) => RB.unlocked(c)).map((c) => c.id);
    el.querySelectorAll('.cbArr').forEach((b) => { b.onclick = () => { const i = ok.indexOf(cn.char), j = (Math.max(0, i) + (+b.dataset.c) + ok.length) % ok.length; cn.char = ok[j]; saveCn(); refreshSide(); tick(); }; });
    el.querySelectorAll('.cbPre button').forEach((b) => { b.onclick = () => {
      const v = b.dataset.p; if (v === 'r') { ALL().forEach((id) => (cn.ai[id] = 0)); U.shuffle(ALL()).slice(0, 5).forEach((id) => (cn.ai[id] = U.randInt ? U.randInt(6, 16) : 6 + Math.floor(Math.random() * 11))); }
      else ALL().forEach((id) => (cn.ai[id] = +v));
      saveCn(); ALL().forEach(refreshCard); refreshSide(); AU.noise({ dur: 0.2, gain: 0.03, filter: { type: 'bandpass', freq: 1200 } }); }; });
    el.querySelector('[data-a="back"]').onclick = () => { clunk(0.4); FADE.to(1, 0.4).then(() => { hideOwn(); RB.splice(false); RB.home(); }); };
    el.querySelector('[data-a="go"]').onclick = () => { if (picked().length) RB.cnStart(); };
  }
  addEventListener('keydown', (ev) => {
    if (!vis('rbCn') || E.on || G.state === 'playing') return;
    if (ev.key === 'Escape') { ev.preventDefault(); const b = q$('#rbCn [data-a="back"]'); if (b) b.click(); }
    else if (ev.key === 'Enter' && !(document.activeElement && document.activeElement.closest && document.activeElement.closest('#rbCn button:not(.cbIn)'))) { ev.preventDefault(); const b = q$('#rbCn [data-a="go"]'); if (b && !b.disabled) b.click(); }
  }, true);

  /* ---------------------------------------------------------------- clocking in: a Rock Bottom night with the board's specimens */
  RB.cnStart = async () => {
    const cfg = {}; picked().forEach((id) => (cfg[id] = cn.ai[id])); const ids = Object.keys(cfg); if (!ids.length) return;
    saveCn(); AU.init(); AU.sting && AU.sting(0.2); clunk(0.8); await FADE.to(1, 0.6);
    hideOwn(); ambOff(); RB.splice(true); RBE.reset(); RB.cnOn = true;
    await ensureModels(ids, 'CLOCKING IN'); if (E.on) return;
    const p = ids.reduce((a, id) => a + cfg[id] * 10, 0), avg = ids.reduce((a, id) => a + cfg[id], 0) / ids.length;
    const r = U.clamp(Math.round((avg - 6) / 1.7), 1, 10), c = cn.char;
    const R = { rb: true, char: c, diff: 'normal', door: null, rbp: [], up: [], lv: {}, round: r };
    RB.cnR = R; RB.cnCfg = cfg; RB.cnPts = p;
    startNight(cfg, -1, { freeze: true, custom: true, up: new Set(), inv: [], sub: 'ROCK BOTTOM · CUSTOM NIGHT · ' + p + ' PTS', card: { big: 'CUSTOM NIGHT', sub: 'ROCK BOTTOM · ' + RB.CHBY[c].n.toUpperCase(), small: '4:00 AM · ' + ids.length + (ids.length === 1 ? ' SPECIMEN' : ' SPECIMENS') + ' · ' + p + ' PTS' } });
    G.t = 4 * HOUR; const pr = X.pressure(r); G.modPow = pr.pow; G.modHeat = pr.heat; G.hour = -1; G._min = -1;
    RB.rbSetup(R); G.freeze = false; FADE.set(1); FADE.to(0, 1);
  };
  const cnLive = () => RB.cnOn && !E.on;
  function cnExit() {
    RB.cnOn = false; G.state = 'menu'; ['#win', '#death', '#pause', '#hud', '#monitor'].forEach((q) => { const e = q$(q); if (e) e.hidden = true; });
    AU.stopAll(); RBE.reset(); RB.board();
  }
  RB.cnExit = cnExit;
  // the night's end screens say where you are and lead back to the board
  const win0 = win; win = function () { // eslint-disable-line no-global-assign
    if (!cnLive()) return win0.apply(this, arguments);
    clearOverlays(); G.winRoll(); G.state = 'won'; AU.stopAll(); AU.chime(); endEntities();
    q$('#hud').hidden = true; q$('#monitor').hidden = true; q$('#win').hidden = false;
    const p = RB.cnPts || 0, best = U.store.get('rbCnBest', 0) || 0, nb = p > best; if (nb) U.store.set('rbCnBest', p);
    q$('#wSub').textContent = 'ROCK BOTTOM CUSTOM NIGHT SURVIVED · ' + p + ' POINTS · ' + RB.CHBY[RB.cnR.char].n.toUpperCase();
    q$('#wNext').textContent = (nb ? '★ NEW BEST: ' : 'BEST: ') + Math.max(p, best) + ' POINTS';
    q$('#wMenu').textContent = 'BACK TO THE BOARD';
  };
  const die0 = die; die = function () { // eslint-disable-line no-global-assign
    const r = die0.apply(this, arguments);
    if (cnLive()) { q$('#dMenu').textContent = 'BACK TO THE BOARD'; q$('#dRetry').textContent = 'TRY AGAIN'; q$('#dNight').textContent = 'ROCK BOTTOM · CUSTOM NIGHT · ' + (RB.cnPts || 0) + ' PTS · ' + hourStr(); }
    return r;
  };
  const tp0 = togglePause; togglePause = function () { // eslint-disable-line no-global-assign
    const r = tp0.apply(this, arguments);
    if (G.state === 'paused' && cnLive()) { q$('#pSub').textContent = 'ROCK BOTTOM · CUSTOM NIGHT · ' + (RB.cnPts || 0) + ' PTS · ' + RB.CHBY[RB.cnR.char].n.toUpperCase(); q$('#pQuit').textContent = 'BACK TO THE BOARD'; }
    return r;
  };
  window.addEventListener('click', (ev) => {
    if (!cnLive()) return; const b = ev.target.closest && ev.target.closest('button'); if (!b) return; const id = b.id;
    if (!['wMenu', 'dMenu', 'dRetry', 'pQuit'].includes(id)) return;
    ev.stopImmediatePropagation(); ev.stopPropagation(); ev.preventDefault(); AU.init();
    if (id === 'pQuit' && AU.ctx) AU.ctx.resume();
    if (id === 'dRetry') { q$('#death').hidden = true; endEntities(); RB.cnStart(); return; }
    endEntities(); FADE.to(1, 0.4).then(cnExit);
  }, true);

  /* ---------------------------------------------------------------- styles */
  const css = document.createElement('style');
  css.textContent = `
.rbHome,.rbCn,.rbLog{position:absolute;inset:0;z-index:28;overflow:hidden;box-sizing:border-box;color:#e8dfc0}
.rbHome{background:#050403;display:flex;align-items:center;justify-content:center}
.rhScene{position:absolute;inset:0}.rhScene svg{width:100%;height:100%;display:block}
.rhBulb{transform-box:view-box;transform-origin:380px 0px;animation:rhSwing 7s ease-in-out infinite alternate}
@keyframes rhSwing{from{transform:rotate(-2.4deg)}to{transform:rotate(2.4deg)}}
.rhGlow,.rhCone{animation:rhFlick 9s steps(1) infinite}
@keyframes rhFlick{0%,100%{opacity:1}41%{opacity:.35}42%{opacity:1}43%{opacity:.5}44%{opacity:1}77%{opacity:.7}78%{opacity:1}}
.rhDrip{animation:rhDrip 2.6s ease-in infinite}
@keyframes rhDrip{0%{transform:translateY(0) scaleY(.4);opacity:0}12%{transform:translateY(0) scaleY(1);opacity:1}88%{transform:translateY(132px);opacity:1}90%,100%{transform:translateY(136px);opacity:0}}
.rhRip{transform-box:fill-box;transform-origin:center;animation:rhRip 2.6s linear infinite;opacity:0}.rhRip.r2{animation-delay:.25s}
@keyframes rhRip{0%,89%{transform:scale(.1);opacity:0}90%{transform:scale(.15);opacity:.7}100%{transform:scale(1);opacity:0}}
.rhMote{animation:rhMote 9s ease-in-out infinite}@keyframes rhMote{0%,100%{transform:translate(0,0);opacity:.15}50%{transform:translate(14px,-26px);opacity:.7}}
.rhPanel{position:relative;width:min(560px,calc(100vw - 28px));max-height:calc(100vh - 54px);overflow:auto;box-sizing:border-box;padding:22px 34px 20px;border-radius:16px;
  background:radial-gradient(120% 80% at 30% 0%,rgba(255,236,180,.28),transparent 60%),repeating-linear-gradient(92deg,rgba(255,255,255,.035) 0 2px,rgba(0,0,0,.04) 2px 5px),linear-gradient(170deg,#b8923e,#8a6a28 48%,#5e4614);
  box-shadow:inset 0 2px 0 rgba(255,240,190,.6),inset 0 -3px 0 rgba(0,0,0,.45),inset 0 0 0 7px rgba(60,40,10,.35),0 30px 80px rgba(0,0,0,.85),0 0 0 3px #241a08;animation:rhIn .7s ease-out}
@keyframes rhIn{from{transform:translateY(40px);opacity:0}to{transform:none;opacity:1}}
.rhPanel.shake{animation:rhShake .42s linear}@keyframes rhShake{0%,100%{transform:none}20%{transform:translate(-3px,2px)}40%{transform:translate(3px,-1px)}60%{transform:translate(-2px,3px)}80%{transform:translate(2px,1px)}}
.rhScrew{position:absolute;width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 35% 35%,#f0dca0,#8a6a28 60%,#3a2a08);box-shadow:0 1px 1px rgba(0,0,0,.6)}
.rhScrew::after{content:'';position:absolute;left:2px;right:2px;top:7px;height:2px;background:#2a1e06;transform:rotate(var(--s))}
.rhTop{display:flex;flex-direction:column;align-items:center}.rhDial{width:230px;padding:6px 8px 0;border-radius:120px 120px 10px 10px;background:#2a1e08;box-shadow:inset 0 2px 6px #000,0 1px 0 rgba(255,240,190,.4)}
.rhDial svg{display:block;width:100%}.rhNeedle{transform-box:view-box;transform-origin:120px 120px;animation:rhNeedle 1.6s cubic-bezier(.3,1.4,.5,1) .3s both}
@keyframes rhNeedle{from{transform:rotate(-90deg)}to{transform:rotate(var(--deg))}}
.rhDialL{margin-top:6px;font:700 11px/1 var(--doc);letter-spacing:3px;color:#2a1e08}
.rhT{margin:10px 0 0;text-align:center;font:400 64px/0.9 Impact,'Arial Black',sans-serif;letter-spacing:6px;color:#2a1c06;text-shadow:0 1px 0 rgba(255,236,170,.55),0 -1px 0 rgba(0,0,0,.35)}
.rhT span{display:block;font-size:64px;color:#3a0c06}
.rhSub{text-align:center;font:700 11px/1.4 var(--doc);letter-spacing:2.5px;color:#3a2a0c;margin:8px 0 16px}
.rhBtns{display:flex;flex-direction:column;gap:10px}
.rhB{display:flex;align-items:center;gap:16px;width:100%;padding:0;border:0;background:none;cursor:pointer;text-align:left;font:inherit;color:inherit}
.rhB .cap{flex:0 0 58px;height:58px;border-radius:50%;background:radial-gradient(circle at 50% 50%,#2a1e08 54%,#1a1206 56%,#6a5020 60%,#2a1e08 64%);display:grid;place-items:center;box-shadow:0 2px 0 rgba(255,236,170,.4),inset 0 2px 4px #000}
.rhB .cap i{width:38px;height:38px;border-radius:50%;background:radial-gradient(circle at 38% 32%,#fff2c0,#d8b050 38%,#8a6418 72%,#4a3408);box-shadow:0 3px 0 #2a1c06,0 0 0 2px #3a2a08;transition:transform .08s,box-shadow .2s,filter .2s}
.rhB.go .cap i{background:radial-gradient(circle at 38% 32%,#ffe0c0,#e07a3a 38%,#8a2a10 72%,#3a0c04)}
.rhB .lb{flex:1;display:flex;flex-direction:column;gap:3px;padding:9px 14px;border-radius:5px;background:linear-gradient(#1c140a,#120c06);box-shadow:inset 0 1px 3px #000,0 1px 0 rgba(255,236,170,.4);border:1px solid #3a2a10}
.rhB .lb b{font:700 21px/1 var(--doc);letter-spacing:4px;color:#f0e2b8}.rhB .lb small{font:13px/1.25 var(--doc);color:#b0a078;letter-spacing:.3px}
.rhB:hover .cap i,.rhB:focus-visible .cap i{filter:brightness(1.25);box-shadow:0 3px 0 #2a1c06,0 0 0 2px #3a2a08,0 0 18px 6px rgba(255,190,90,.55)}
.rhB:hover .lb,.rhB:focus-visible .lb{border-color:#d8a848}.rhB:hover .lb b,.rhB:focus-visible .lb b{color:#ffd880;text-shadow:0 0 10px rgba(255,190,90,.5)}
.rhB:focus-visible{outline:none}.rhB:focus-visible .lb{background:linear-gradient(#3a2a10,#24180a);box-shadow:inset 0 1px 3px #000,0 0 0 2px #ffd880,0 0 16px rgba(255,190,90,.45)}.rhB:focus-visible .lb b::before{content:'► ';color:#ffd880}.rhStop:focus-visible{outline:3px solid #ffd880;outline-offset:4px}.rhB.down .cap i,.rhB:active .cap i{transform:translateY(3px);box-shadow:0 0 0 #2a1c06,0 0 0 2px #3a2a08,0 0 22px 8px rgba(255,190,90,.6)}
.rhFoot{display:flex;align-items:center;gap:14px;margin-top:18px;padding-top:14px;border-top:2px solid rgba(40,26,6,.45);box-shadow:0 -1px 0 rgba(255,236,170,.3)}
.rhStop{flex:0 0 64px;height:64px;border-radius:50%;border:0;padding:0;cursor:pointer;background:repeating-linear-gradient(45deg,#e8c020 0 8px,#1a1408 8px 16px);display:grid;place-items:center;box-shadow:0 2px 0 rgba(255,236,170,.4),inset 0 0 0 4px #2a1e08}
.rhStop span{width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 38% 30%,#ff9a8a,#c81e10 45%,#5a0804);box-shadow:0 4px 0 #3a0402;transition:transform .08s,filter .2s}
.rhStop:hover span,.rhStop:focus-visible span{filter:brightness(1.2);box-shadow:0 4px 0 #3a0402,0 0 18px 4px rgba(255,60,30,.5)}.rhStop:active span{transform:translateY(3px);box-shadow:0 1px 0 #3a0402}.rhStop:focus-visible{outline:2px solid #ffd880;outline-offset:3px}
.rhStopL{display:flex;flex-direction:column;gap:2px}.rhStopL b{font:700 18px/1 var(--doc);letter-spacing:4px;color:#2a1c06}.rhStopL small{font:700 11px/1 var(--doc);letter-spacing:2px;color:#4a3410}
.rhPlaque{margin-left:auto;padding:6px 10px;border-radius:3px;background:#e8dcb0;color:#3a2a10;font:10px/1.25 var(--doc);letter-spacing:1.5px;text-align:center;box-shadow:inset 0 0 0 1px #8a7a4a,0 1px 2px rgba(0,0,0,.5);transform:rotate(-2deg)}.rhPlaque b{font-size:13px;color:#8a1a10}
.rhKeys{position:absolute;left:0;right:0;bottom:10px;margin:0;text-align:center;font:12px var(--doc);letter-spacing:3px;color:rgba(232,216,170,.45)}
@media (max-height:720px){.rhT,.rhT span{font-size:46px}.rhDial{width:170px}.rhB .lb small{display:none}.rhPanel{padding:16px 24px}}
@supports (height:100dvh){.rhPanel{max-height:calc(100dvh - 54px)}}
/* phones: the whole lift fits on one screen, SURFACE included, and the keyboard hint goes away */
@media (max-width:520px){.rhPanel{padding:14px 16px;max-height:calc(100vh - 20px)}.rhDial{width:150px}.rhDialL{font-size:10px;letter-spacing:2px}
  .rhT{margin-top:6px;letter-spacing:3px}.rhT,.rhT span{font-size:44px}.rhSub{margin:6px 0 12px;font-size:9.5px;letter-spacing:1.5px}
  .rhBtns{gap:8px}.rhB{gap:10px}.rhB .cap{flex-basis:46px;height:46px}.rhB .cap i{width:30px;height:30px}.rhB .lb{padding:8px 11px}.rhB .lb b{font-size:17px;letter-spacing:3px}.rhB .lb small{font-size:11.5px}
  .rhFoot{margin-top:12px;padding-top:10px;gap:10px}.rhStop{flex-basis:54px;height:54px}.rhStop span{width:36px;height:36px}.rhPlaque{font-size:9px;padding:4px 7px}}
@media (max-width:520px) and (max-height:760px){.rhB .lb small{display:none}}
@supports (height:100dvh){@media (max-width:520px){.rhPanel{max-height:calc(100dvh - 20px)}}}
@media (hover:none),(max-width:520px){.rhKeys{display:none}}
/* the logbook */
.rbLog{z-index:29;display:grid;place-items:center;background:rgba(0,0,0,.6);animation:rlIn .3s ease-out}@keyframes rlIn{from{opacity:0}to{opacity:1}}
.rlBook{display:grid;grid-template-columns:1fr 1fr;width:min(860px,calc(100vw - 24px));max-height:calc(100vh - 30px);overflow:auto;border-radius:6px;background:#3a2410;padding:12px;box-shadow:0 30px 80px #000;transform:rotate(-1deg)}
.rlPage{background:linear-gradient(90deg,#efe4c4,#f6eed6);color:#2a2418;padding:22px 26px;font-family:var(--doc);background-image:repeating-linear-gradient(transparent 0 25px,rgba(60,90,160,.18) 25px 26px),linear-gradient(90deg,#efe4c4,#f6eed6)}
.rlPage.l{box-shadow:inset -12px 0 18px -10px rgba(0,0,0,.35)}.rlPage.r{box-shadow:inset 12px 0 18px -10px rgba(0,0,0,.35)}
.rlHd{font-size:10px;letter-spacing:2px;color:#8a1a10}.rlPage h2{font:700 30px/1 var(--doc);letter-spacing:6px;margin:6px 0 10px}.rlPage h3{font:700 18px var(--doc);letter-spacing:4px;margin:0 0 8px}
.rlPage table{width:100%;border-collapse:collapse}.rlPage td{padding:3px 0;font-size:14px;line-height:20px;vertical-align:bottom}.rlPage td:last-child{text-align:right;font:22px/20px var(--hand);color:#1a3a8a}
.rlPage ul{list-style:none;margin:0;padding:0}.rlPage li{display:flex;justify-content:space-between;font-size:14px;line-height:26px}.rlPage li b{font:22px var(--hand);color:#1a3a8a}
.rlNone{font:20px var(--hand);color:#5a4a3a}.rlScrawl{font:19px var(--hand);color:#8a1a10;transform:rotate(-3deg);margin:22px 0}
.rlClose{font:700 14px var(--doc);letter-spacing:3px;padding:10px 16px;background:#2a1c0c;color:#f0e2b8;border:0;border-radius:3px;cursor:pointer}.rlClose:hover,.rlClose:focus-visible{background:#5a3a14;outline:2px solid #d8a848}
@media (max-width:700px){.rlBook{grid-template-columns:1fr}}
/* the specimen board */
.rbCn{background:#0c0a07}.cnWall{position:absolute;inset:0;background:radial-gradient(80% 60% at 50% 0%,rgba(255,210,140,.12),transparent),repeating-linear-gradient(0deg,#16130e 0 46px,#0e0c09 46px 48px)}
.cnFrame{position:absolute;inset:14px 14px 30px;display:flex;flex-direction:column;border-radius:6px;padding:12px;background:linear-gradient(135deg,#6a4a26,#3e2a14 40%,#5a3e1e);box-shadow:inset 0 0 0 2px #2a1a0a,inset 0 2px 0 rgba(255,220,160,.25),0 20px 60px #000}
.cnPlank{align-self:center;margin:-4px 0 10px;padding:5px 22px;font:700 14px var(--doc);letter-spacing:4px;color:#f0e0b8;background:#2a1a0a;border-radius:3px;box-shadow:inset 0 1px 3px #000}
.cnMain{flex:1;min-height:0;display:flex;gap:12px}
.cnBoard{flex:1;min-width:0;overflow:auto;border-radius:3px;padding:14px;background:#a8743e;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.75' numOctaves='3' seed='9'/%3E%3CfeColorMatrix values='0 0 0 0 .32 0 0 0 0 .2 0 0 0 0 .08 0 0 0 .55 0'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");box-shadow:inset 0 0 40px rgba(40,20,0,.55)}
.cnGrid{display:grid;grid-template-columns:repeat(auto-fill,minmax(118px,1fr));gap:16px 12px}.cnSec{grid-column:1/-1;margin:6px 0 -4px;font-weight:700;font-size:13px;line-height:1.2;letter-spacing:.18em;color:#f3e6b8;text-shadow:0 1px 0 #000;border-bottom:1px dashed rgba(243,230,184,.35);padding-bottom:4px}
.pol{position:relative;background:#f4f0e6;padding:7px 7px 6px;border-radius:2px;box-shadow:0 6px 10px rgba(30,14,0,.45);transform:rotate(var(--r));transition:transform .15s,box-shadow .15s;filter:saturate(.25) brightness(.82)}
.pol.on{filter:none;box-shadow:0 8px 16px rgba(30,14,0,.55),0 0 0 2px rgba(200,40,30,.55)}.pol:hover,.pol:focus-within{transform:rotate(0) scale(1.06);z-index:2;filter:none}
.pol .pin{position:absolute;left:50%;top:-7px;width:14px;height:14px;margin-left:-7px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff,var(--pin) 45%,#000 120%);box-shadow:0 3px 3px rgba(0,0,0,.5);opacity:0;transition:opacity .15s;z-index:1}.pol.on .pin{opacity:1}
.pol .ph{position:relative;display:block;width:100%;aspect-ratio:1;padding:0;border:0;background:#1a1612;cursor:pointer;overflow:hidden}.pol .ph img{width:100%;height:100%;object-fit:cover;display:block}
.pol .ph .x{position:absolute;inset:auto 0 6px;font:700 9px var(--doc);letter-spacing:1.5px;color:#f0e8d8;text-align:center;background:rgba(0,0,0,.55);padding:2px 0;font-style:normal}.pol.on .ph .x{display:none}
.pol .ph:focus-visible{outline:3px solid #ffd880;outline-offset:1px}
.pol .nm{font:17px/1.05 var(--hand);color:#2a2418;text-align:center;margin:5px 0 3px;min-height:36px;display:flex;align-items:center;justify-content:center}
.pol .tag{display:flex;align-items:center;justify-content:center;gap:4px}.pol .tag span{min-width:36px;text-align:center;font:24px/1 var(--hand);color:#8a1a10;background:#fff8d8;border:1px solid #d8c890;padding:1px 0}
.pol:not(.on) .tag span{color:#7a7060}
.pol .tag button{width:26px;height:26px;border-radius:50%;border:1px solid #8a7a5a;background:#e8e0cc;color:#3a2a10;font:700 16px/1 var(--doc);cursor:pointer;padding:0}.pol .tag button:hover,.pol .tag button:focus-visible{background:#3a2a10;color:#f4f0e6;outline:none}
.cnSide{flex:0 0 300px;position:relative;overflow:auto;padding-top:16px}
.cbClip{position:absolute;left:50%;top:2px;width:120px;height:30px;margin-left:-60px;border-radius:6px 6px 3px 3px;background:linear-gradient(#d0d4d8,#7a8088);box-shadow:0 3px 4px rgba(0,0,0,.5);z-index:1}
.cbSheet{background:#b08a52;border-radius:8px;padding:22px 12px 12px;box-shadow:0 8px 20px rgba(0,0,0,.5)}
.cbSheet>*{position:relative}.cbSheet{background-image:linear-gradient(#f6f1e2,#efe8d4);background-clip:content-box;border:12px solid #9a7440;padding:20px 14px 14px;color:#2a2418;font-family:var(--doc)}
.cbHd{font:700 11px var(--doc);letter-spacing:2px;color:#8a1a10;text-align:center;border-bottom:1px solid #c8b890;padding-bottom:6px}
.cbRow{margin:10px 0 4px;font:700 10px var(--doc);letter-spacing:2px;color:#6a5a40}
.cbChar{display:flex;align-items:center;justify-content:space-between}.cbBust{width:110px;height:124px}.cbBust svg{width:100%;height:100%}
.cbArr{width:34px;height:34px;border-radius:50%;border:1px solid #8a7a5a;background:#e8e0cc;cursor:pointer;font-size:14px;color:#3a2a10}.cbArr:hover,.cbArr:focus-visible{background:#3a2a10;color:#f4f0e6;outline:none}
.cbName{font:24px/1 var(--hand);text-align:center;color:#1a3a8a}.cbAb{font:12px/1.35 var(--doc);margin:4px 0 0;color:#3a3226}.cbAb em{display:block;color:#8a1a10;font-style:normal;margin-top:2px}
.cbPre{display:flex;flex-wrap:wrap;gap:5px}.cbPre button{flex:1 1 auto;font:700 11px var(--doc);letter-spacing:1px;padding:6px 6px;border:1px solid #8a7a5a;background:#fff8e0;color:#3a2a10;cursor:pointer;border-radius:2px;transform:rotate(-1deg)}.cbPre button:nth-child(even){transform:rotate(1deg)}.cbPre button:hover,.cbPre button:focus-visible{background:#3a2a10;color:#f4f0e6;outline:none}
.cbInfo{margin:12px 0 0;padding:8px 10px;min-height:84px;background:#fff8c8;box-shadow:0 2px 4px rgba(0,0,0,.25);transform:rotate(1deg);font:12px/1.35 var(--doc);color:#3a3226}.cbInfo b{display:block;font:20px/1.1 var(--hand);color:#1a3a8a}.cbInfo .wh{display:block;font:700 10px var(--doc);letter-spacing:1.5px;color:#8a1a10;margin:1px 0 3px}
.cbTot{display:flex;justify-content:space-around;margin:12px 0 4px;text-align:center;font:700 10px var(--doc);letter-spacing:1.5px;color:#6a5a40}.cbTot b{display:block;font:30px/1 var(--hand);color:#8a1a10}
.cbNote{font:11px/1.3 var(--doc);color:#6a5a40;margin:6px 0 10px}
.cbGo{display:flex;gap:8px}.cbBack{font:700 12px var(--doc);letter-spacing:1px;padding:10px;border:1px solid #8a7a5a;background:#e8e0cc;color:#3a2a10;cursor:pointer}.cbBack:hover,.cbBack:focus-visible{background:#3a2a10;color:#f4f0e6;outline:none}
.cbIn{flex:1;display:flex;flex-direction:column;align-items:center;padding:8px;border:2px solid #3a2a10;background:repeating-linear-gradient(90deg,#f6f1e2 0 10px,#ebe2c8 10px 11px);color:#3a2a10;cursor:pointer;box-shadow:0 3px 0 #3a2a10;transition:transform .08s}
.cbIn span{font:700 18px var(--doc);letter-spacing:4px}.cbIn small{font:12px var(--hand);color:#8a1a10;font-size:16px}
.cbIn:not([disabled]):hover,.cbIn:focus-visible{background:#3a2a10;color:#f4f0e6;outline:none}.cbIn:not([disabled]):hover small{color:#ffd880}.cbIn:active{transform:translateY(3px);box-shadow:none}.cbIn[disabled]{opacity:.45;cursor:default}
.cnKeys{position:absolute;left:0;right:0;bottom:8px;margin:0;text-align:center;font:11px var(--doc);letter-spacing:2.5px;color:rgba(232,216,170,.45)}
@media (max-width:820px){.cnMain{flex-direction:column}.cnSide{flex:0 0 auto}.cnGrid{grid-template-columns:repeat(auto-fill,minmax(98px,1fr))}}
@media (prefers-reduced-motion:reduce){.rhBulb,.rhGlow,.rhCone,.rhDrip,.rhRip,.rhMote,.rhPanel,.rhNeedle{animation:none!important}.rhNeedle{transform:rotate(var(--deg))}}`;
  document.head.appendChild(css);
})();
