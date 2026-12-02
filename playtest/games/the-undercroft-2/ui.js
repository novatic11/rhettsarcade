/* The Undercroft 2 — main menu, character select, Reliquary, Codex, Settings, How to Play. */
'use strict';
(() => {
const UC = window.UC, G = UC.G, $ = id => document.getElementById(id), sfx = UC.sfx;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const screens = ['menu', 'screen-chars', 'screen-reliquary', 'screen-codex', 'screen-settings', 'screen-howto'];
let current = 'menu', onBack = null, selectedChar = G.meta.lastChar, daily = false, codexTab = 'weapons';

// ------------------------------------------------------------ Stage sizing
function fit() {
  const st = $('stage'), vw = window.innerWidth, vh = window.innerHeight, w = Math.min(vw, vh * 16 / 9), h = w * 9 / 16;
  Object.assign(st.style, { width: w + 'px', height: h + 'px', left: (vw - w) / 2 + 'px', top: (vh - h) / 2 + 'px' });
  st.style.setProperty('--k', (w / 1280).toFixed(4));
}
window.addEventListener('resize', fit); fit();

function show(id) {
  for (const s of screens) $(s).classList.toggle('show', s === id);
  current = id;
}
function hideMenus() { for (const s of screens) $(s).classList.remove('show'); current = null; }
function bindHover(root) { root.querySelectorAll('button').forEach(b => b.addEventListener('pointerenter', () => sfx('hover'))); }
const fmtTime = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const today = () => new Date().toISOString().slice(0, 10);

// ------------------------------------------------------------ Title
function renderMenu() {
  const m = G.meta, saved = G.loadRun(), d = m.daily[today()];
  const cont = saved && !saved.over ? `<button data-go="continue" class="primary">Continue<small>${esc(UC.CHAR[saved.char]?.name || '')} · ${saved.node.type === 'entry' ? 'The Narthex' : `Act ${UC.roman(saved.node.act)}, floor ${saved.node.floor}`}${saved.loop ? ` · Undermost ${saved.loop}` : ''}</small></button>` : '';
  $('menu').innerHTML = `
    <div class="title-pre">A grapple-only roguelite</div>
    <h1 class="title">The Undercroft<span class="numeral">II</span></h1>
    <div class="title-sub">Lead &amp; Glass. The descent continues.</div>
    <nav class="menu-list">
      ${cont}
      <button data-go="new" class="${cont ? '' : 'primary'}">New Descent<small>Choose a pilgrim and go down</small></button>
      <button data-go="daily">Daily Crypt<small>Same rooms and rewards for everyone today${d ? ` · your best: floor ${d}` : ''}</small></button>
      <button data-go="reliquary">The Reliquary<small>✦ ${m.embers} embers to spend</small></button>
      <button data-go="codex">Codex</button>
      <button data-go="settings">Settings</button>
      <button data-go="howto">How to Play</button>
    </nav>
    <div class="menu-foot"><span>Deepest floor <b>${m.best || '—'}</b></span><span>Victories <b>${m.wins}</b></span><span>Descents <b>${m.runs}</b></span>${m.bestTime ? `<span>Fastest win <b>${fmtTime(m.bestTime)}</b></span>` : ''}<span>${UC.VERSION}</span></div>
    <div class="menu-icons"><button class="icon-btn" id="menu-mute" title="Mute (M)">${G.settings.muted ? '✕' : '♪'}</button></div>`;
  $('menu').querySelectorAll('[data-go]').forEach(b => b.onclick = () => {
    G.audio.unlock(); sfx('click'); const go = b.dataset.go;
    if (go === 'continue') { if (!UC.Run.continueRun()) renderMenu(); }
    else if (go === 'new') { daily = false; showChars(); }
    else if (go === 'daily') { daily = true; showChars(); }
    else showScreen(go);
  });
  $('menu-mute').onclick = () => { G.audio.unlock(); toggleMute(); renderMenu(); };
  bindHover($('menu'));
}
function toggleMute() { G.settings.muted = !G.settings.muted; G.audio.setMuted(G.settings.muted); G.saveSettings(); syncMute(); }
function syncMute() { $('btn-mute').textContent = G.settings.muted ? '✕' : '♪'; const mm = $('menu-mute'); if (mm) mm.textContent = G.settings.muted ? '✕' : '♪'; }
$('btn-mute').onclick = () => { G.audio.unlock(); toggleMute(); };
$('btn-pause').onclick = () => UC.Run.pause(true);

function toMenu() {
  G.mode = 'menu'; G.paused = false; G.room = null; G.player = null; G.particles = [];
  UC.Run.closePanel(); $('hud').classList.remove('show'); $('hud-boss').classList.remove('show');
  const ids = Object.keys(UC.BIOMES); G.menuBiome = ids[Math.floor(Math.random() * ids.length)]; UC.Render.newMenu(G.menuBiome);
  G.audio.play('menu'); G.audio.setIntensity(1); G.audio.setDuck(1);
  renderMenu(); show('menu');
}

// ------------------------------------------------------------ Character select
function portrait(cv, ch, locked) {
  const c = cv.getContext('2d'); c.clearRect(0, 0, cv.width, cv.height); c.save(); c.scale(cv.width / 120, cv.height / 120);
  const g = c.createRadialGradient(60, 60, 4, 60, 60, 60); g.addColorStop(0, locked ? '#2a2024' : UC.Art.alpha(ch.eye, .35)); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 120, 120);
  UC.Art.drawHooded(c, { x: 54, y: 62, r: 28, face: 1, squash: 0, air: false }, G.time, locked ? { cloak: '#3a3034', trim: '#4a3c34', eye: '#555', lamp: '#555' } : ch);
  c.restore();
}
function showChars() {
  const m = G.meta; if (!m.chars[selectedChar]) selectedChar = 'lampwright';
  const el = $('screen-chars');
  el.innerHTML = `<button class="btn ghost back-btn" data-back>← Back</button><h1>${daily ? 'The Daily Crypt' : 'Choose your pilgrim'}</h1><p class="lede">${daily ? `Today’s crypt (${today()}) has the same rooms, doors and rewards for everyone. Embers earned are boosted by 25%.` : 'Each pilgrim starts with different weapons and a different playstyle. Unlock more in the Reliquary.'}</p>
    <div class="chars">${UC.CHARACTERS.map(ch => { const locked = !m.chars[ch.id]; const w = ch.weapons.map(x => UC.WEAPON[x.id].name).join(' + ');
      return `<button class="char ${locked ? 'locked' : ''} ${ch.id === selectedChar ? 'selected' : ''}" data-ch="${ch.id}"><canvas width="168" height="168" data-portrait="${ch.id}"></canvas><strong>${esc(ch.name)}</strong><em>${esc(ch.title)}</em><p>${esc(ch.desc)}</p><div class="char-stats"><span><b>${ch.hp + 10 * (m.up.vit || 0)}</b>Health</span><span><b>${ch.flicks + (m.up.flick || 0)}</b>Flicks</span><span><b>${ch.slots}</b>Slots</span></div><p style="margin:.6em 0 0;font-size:.78em;color:#d9c8a8">${esc(w)}</p>${locked ? `<div class="lock">🔒 ✦ ${ch.cost} embers in the Reliquary</div>` : ''}</button>`; }).join('')}</div>
    <div class="begin-row"><button class="btn" data-begin>Begin the descent</button></div>`;
  el.querySelectorAll('canvas[data-portrait]').forEach(cv => portrait(cv, UC.CHAR[cv.dataset.portrait], !m.chars[cv.dataset.portrait]));
  el.querySelectorAll('[data-ch]').forEach(b => b.onclick = () => { const id = b.dataset.ch; if (!m.chars[id]) { sfx('deny'); return; } selectedChar = id; sfx('click'); showChars(); });
  el.querySelector('[data-begin]').onclick = () => { sfx('descend'); UC.Run.startRun(selectedChar, daily); };
  el.querySelector('[data-back]').onclick = () => { sfx('click'); toMenu(); };
  bindHover(el); show('screen-chars');
}

// ------------------------------------------------------------ Reliquary
function renderReliquary() {
  const m = G.meta, el = $('screen-reliquary');
  const metaCards = UC.META.map(u => { const rank = m.up[u.id] || 0, max = rank >= u.max, cost = u.costs[rank];
    return `<div class="meta"><header><i>${u.glyph}</i><strong>${esc(u.name)}</strong></header><div class="pips">${Array.from({ length: u.max }, (_, i) => `<i class="${i < rank ? 'on' : ''}"></i>`).join('')}</div><p>${esc(u.desc)}</p><button class="btn" data-up="${u.id}" ${max || m.embers < cost ? 'disabled' : ''}>${max ? 'Mastered' : `Kindle · ✦ ${cost}`}</button></div>`; }).join('');
  const charCards = UC.CHARACTERS.filter(c => c.cost > 0).map(c => `<div class="meta"><header><i>☗</i><strong>${esc(c.name)}</strong></header><p>${esc(c.desc)}</p><button class="btn" data-char="${c.id}" ${m.chars[c.id] || m.embers < c.cost ? 'disabled' : ''}>${m.chars[c.id] ? 'Unlocked' : `Unlock · ✦ ${c.cost}`}</button></div>`).join('');
  el.innerHTML = `<button class="btn ghost back-btn" data-back>← Back</button><h1>The Reliquary</h1><p class="lede">Every descent leaves embers behind. Kindle them into permanent strength, or call new pilgrims to the crypt.</p><div class="ember-count">✦ ${m.embers} embers</div><div class="meta-grid">${metaCards}${charCards}</div>`;
  el.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const u = UC.META.find(x => x.id === b.dataset.up), rank = m.up[u.id] || 0, cost = u.costs[rank]; if (rank >= u.max || m.embers < cost) return sfx('deny'); m.embers -= cost; m.up[u.id] = rank + 1; G.saveMeta(); sfx('relic'); renderReliquary(); });
  el.querySelectorAll('[data-char]').forEach(b => b.onclick = () => { const c = UC.CHAR[b.dataset.char]; if (m.chars[c.id] || m.embers < c.cost) return sfx('deny'); m.embers -= c.cost; m.chars[c.id] = true; G.saveMeta(); sfx('legend'); renderReliquary(); });
  el.querySelector('[data-back]').onclick = () => back();
  bindHover(el);
}

// ------------------------------------------------------------ Codex
function renderCodex() {
  const m = G.meta, el = $('screen-codex'), seen = m.seen;
  let items = [], total = 0, found = 0;
  if (codexTab === 'weapons') items = UC.WEAPONS.map(w => { const k = !!seen.weapons[w.id]; total++; found += k; return k ? `<div class="entry" style="--c:${UC.TIER_COLORS[w.tier]}"><i><span>${w.glyph}</span></i><div><strong>${esc(w.name)}</strong><small>${UC.TIERS[w.tier].toUpperCase()} · ${w.dmg} DMG · ${w.rate}/S</small><p>${esc(w.desc)}</p></div></div>` : `<div class="entry unknown"><i><span>?</span></i><div><strong>Undiscovered</strong><small>${UC.TIERS[w.tier].toUpperCase()}</small><p>Find it in a chest or a shop.</p></div></div>`; });
  if (codexTab === 'relics') items = UC.RELICS.map(r => { const k = !!seen.relics[r.id]; total++; found += k; return k ? `<div class="entry" style="--c:${UC.RARITY_COLORS[r.rarity]}"><i><span>${r.glyph}</span></i><div><strong>${esc(r.name)}</strong><small>${UC.RARITY[r.rarity].toUpperCase()}</small><p>${esc(r.desc)}</p></div></div>` : `<div class="entry unknown"><i><span>?</span></i><div><strong>Undiscovered</strong><small>${UC.RARITY[r.rarity].toUpperCase()}</small><p>A relic you haven’t found yet.</p></div></div>`; });
  if (codexTab === 'bestiary') items = Object.entries(UC.ENEMIES).map(([id, e]) => { const k = !!seen.enemies[id]; total++; found += k; const where = e.biomes.map(b => UC.BIOMES[b].name.replace('The ', '')).join(', ') || 'Rattlers'; return k ? `<div class="entry" style="--c:${e.pal[0]}"><i><span>◆</span></i><div><strong>${esc(e.name)}</strong><small>${esc(where).toUpperCase()}</small><p>${esc(e.desc)}</p></div></div>` : `<div class="entry unknown"><i><span>?</span></i><div><strong>Unknown creature</strong><small>${esc(where).toUpperCase()}</small><p>Defeat one to learn more.</p></div></div>`; });
  if (codexTab === 'wardens') items = Object.values(UC.BOSSES).map(b => { const k = !!seen.bosses[b.id]; total++; found += k; return k ? `<div class="entry" style="--c:#ff8a6a"><i><span>☠</span></i><div><strong>${esc(b.name)}</strong><small>${esc(b.title).toUpperCase()}</small><p>${b.biome ? esc(UC.BIOMES[b.biome].sub) : 'Sometimes waits behind an unknown door.'}</p></div></div>` : `<div class="entry unknown"><i><span>?</span></i><div><strong>Unmet warden</strong><small>???</small><p>Descend deeper.</p></div></div>`; });
  el.innerHTML = `<button class="btn ghost back-btn" data-back>← Back</button><h1>Codex</h1><div class="tabs">${['weapons', 'relics', 'bestiary', 'wardens'].map(t => `<button data-tab="${t}" class="${t === codexTab ? 'on' : ''}">${t}</button>`).join('')}</div><div class="codex-count">${found} / ${total} discovered</div><div class="codex-grid">${items.join('')}</div>`;
  el.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { codexTab = b.dataset.tab; sfx('click'); renderCodex(); });
  el.querySelector('[data-back]').onclick = () => back();
  bindHover(el);
}

// ------------------------------------------------------------ Settings
function renderSettings() {
  const s = G.settings, el = $('screen-settings');
  const seg = (key, opts) => `<div class="seg">${opts.map(([v, l]) => `<button data-set="${key}" data-v="${v}" class="${String(s[key]) === String(v) ? 'on' : ''}">${l}</button>`).join('')}</div>`;
  el.innerHTML = `<button class="btn ghost back-btn" data-back>← Back</button><h1>Settings</h1><p class="lede">Saved on this device.</p><div class="settings">
    <div class="setting"><label>Music</label><input type="range" min="0" max="1" step=".05" value="${s.music}" data-range="music"></div>
    <div class="setting"><label>Sound effects</label><input type="range" min="0" max="1" step=".05" value="${s.sfx}" data-range="sfx"></div>
    <div class="setting"><label>Mute everything<small>Press M at any time</small></label>${seg('muted', [[false, 'Off'], [true, 'On']])}</div>
    <div class="setting"><label>Screen shake</label>${seg('shake', [[0, 'Off'], [.5, 'Reduced'], [1, 'Full']])}</div>
    <div class="setting"><label>Damage numbers</label>${seg('numbers', [[false, 'Off'], [true, 'On']])}</div>
    <div class="setting"><label>Flick trajectory preview<small>Shows the arc while you drag</small></label>${seg('preview', [[false, 'Off'], [true, 'On']])}</div>
    <div class="setting"><label>Screen flashes<small>Hit and warden flashes</small></label>${seg('flashes', [[false, 'Off'], [true, 'On']])}</div>
  </div><div class="confirm"><button class="btn ghost danger" data-reset>Erase all progress</button></div>`;
  el.querySelectorAll('[data-range]').forEach(r => r.oninput = () => { s[r.dataset.range] = +r.value; G.audio.setVolumes(s.music, s.sfx); G.saveSettings(); });
  el.querySelectorAll('[data-range=sfx]').forEach(r => r.onchange = () => sfx('coin'));
  el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => { const k = b.dataset.set, raw = b.dataset.v, v = raw === 'true' ? true : raw === 'false' ? false : +raw; s[k] = v; if (k === 'muted') G.audio.setMuted(v); G.saveSettings(); sfx('click'); syncMute(); renderSettings(); });
  el.querySelector('[data-reset]').onclick = ev => { const b = ev.currentTarget; if (b.dataset.armed) { try { localStorage.removeItem('undercroft2-save-v1'); localStorage.removeItem('undercroft2-run-v1'); } catch {} location.reload(); } else { b.dataset.armed = '1'; b.textContent = 'Click again to erase everything'; sfx('deny'); } };
  el.querySelector('[data-back]').onclick = () => back();
  bindHover(el);
}

// ------------------------------------------------------------ How to play
function renderHowto() {
  $('screen-howto').innerHTML = `<button class="btn ghost back-btn" data-back>← Back</button><h1>How to Play</h1><p class="lede">You never walk in the Undercroft. You grapple, flick and fall, and your weapons fire by themselves.</p><div class="howto">
    <article><h3>✦ Grapple</h3><p>Click or tap a hanging lantern. A chain pulls you to it, you hang for a moment, then you drop. Chain lanterns together to stay in the air.</p></article>
    <article><h3>➶ Flick</h3><p>Drag anywhere and release to launch in that direction. A longer drag is a stronger flick. Flicking from the ground or a lantern is free. Flicks in midair use a charge, and charges refill when you land or grab a lantern.</p></article>
    <article><h3>⌖ Auto-fire</h3><p>Every weapon you carry aims at the nearest enemy and fires on its own. Your job is positioning: stay close enough to hit and far enough to dodge.</p></article>
    <article><h3>⚠ Read the warnings</h3><p>Red rings, lines, columns and circles show where an attack is about to land. Leave them before they fill in. Letting a shot pass very close is a <b>graze</b>, which gives you scraps.</p></article>
    <article><h3>⚔ Choose your path</h3><p>After each room, doors show where they lead: Battle, Elite, Treasury, Merchant, Shrine, Unknown, or the Brazier before the warden. Each act has 4 rooms and a warden.</p></article>
    <article><h3>⛁ Build your arsenal</h3><p>Chests offer weapons and relics. Picking a weapon you already have upgrades it (up to level V). Relics stack and combine. Shrines give strong blessings that come with a curse.</p></article>
    <article><h3>✦ Embers</h3><p>Every run earns embers, even when you lose. Spend them in the Reliquary on permanent upgrades and new pilgrims.</p></article>
    <article><h3>☀ The Undermost</h3><p>Beat the Kiln Saint at the bottom of Act IV to win. Then you can keep descending into harder and harder loops.</p></article>
    <article><h3>⌨ Keys</h3><p><kbd>Esc</kbd> or <kbd>P</kbd> pauses. <kbd>M</kbd> mutes. During a run, type <kbd>admin</kbd> to open the playtest tools.</p></article>
  </div>`;
  $('screen-howto').querySelector('[data-back]').onclick = () => back();
}

// ------------------------------------------------------------ Navigation
function showScreen(name, backFn) {
  onBack = backFn || null;
  if (name === 'reliquary') renderReliquary(); if (name === 'codex') renderCodex(); if (name === 'settings') renderSettings(); if (name === 'howto') renderHowto();
  show('screen-' + name);
}
function back() {
  if (!current || current === 'menu') return;
  sfx('click');
  if (onBack) { const f = onBack; onBack = null; hideMenus(); f(); return; }
  renderMenu(); show('menu');
}
UC.UI = { toMenu, hideMenus, showScreen, back, syncMute };

// Boot.
document.fonts?.ready?.then(() => { if (current === 'menu') renderMenu(); });
const first = () => { G.audio.unlock(); window.removeEventListener('pointerdown', first); };
window.addEventListener('pointerdown', first);
toMenu();
})();
