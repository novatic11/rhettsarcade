/* ==================================================================
   oldsave.js · a save from the previous version was found on this device
   Shown once, on the first launch of 2.0 when the old version's save (l0ns_*) exists and 2.0 has never asked.
     LOAD IT ......... copies the old save into 2.0's own slot (l0ns2_*) and restarts the page. The old save stays as it was.
     START FRESH ..... 2.0 starts from nothing. The old save stays as it was, too.
   The choice is remembered in l0ns2___copied ('old' or 'fresh').
   ================================================================== */
(() => {
  'use strict';
  if (typeof OLDSAVE_FOUND === 'undefined' || !OLDSAVE_FOUND) return;
  const OLD = 'l0ns_';
  const read = (k) => { try { const v = localStorage.getItem(OLD + k); return v == null ? null : JSON.parse(v); } catch (e) { return null; } };

  // what the old save holds, in a few words
  const facts = [];
  const sv = read('save'); if (sv && sv.night) facts.push(['NIGHT', sv.night], ['CASH', '$' + Number(sv.money || 0).toLocaleString('en-US')]);
  const en = read('endings'); const nEnd = en ? Object.keys(en).filter((k) => en[k]).length + (read('beat_brx') ? 1 : 0) : 0; if (nEnd) facts.push(['ENDINGS', nEnd + ' / 4']);
  const ach = read('ach'); const nAch = ach ? Object.keys(ach).length : 0; if (nAch) facts.push(['ACHIEVEMENTS', nAch]);
  const eb = read('endlessBest'); if (eb) facts.push(['ENDLESS BEST', 'ROUND ' + (eb.round || eb)]);

  const css = document.createElement('style');
  css.textContent = `#oldSave{position:fixed;inset:0;z-index:95;display:grid;place-items:center;background:rgba(5,4,2,.9);padding:14px;box-sizing:border-box;overflow-y:auto}
#oldSave .ob{width:min(540px,100%);background:#efe6c8;color:#2a2214;padding:24px 28px 22px;box-shadow:0 30px 80px rgba(0,0,0,.7);font-family:var(--doc,Courier New,monospace);transform:rotate(-.3deg);animation:rise .4s ease-out}
#oldSave .ok{font-size:12px;letter-spacing:.18em;color:#9a2a1a;border-bottom:2px solid #2a2214;padding-bottom:8px}
#oldSave h2{margin:12px 0 8px;font-size:24px}
#oldSave p{margin:6px 0;font-size:14.5px;line-height:1.5}
#oldSave .of{display:flex;flex-wrap:wrap;gap:6px 18px;margin:12px 0 4px;padding:10px 12px;border:1px dashed #a89c7c;background:rgba(255,255,255,.35)}
#oldSave .of span{font-size:11px;letter-spacing:.12em;color:#5d5442}#oldSave .of b{display:block;font-size:17px;letter-spacing:0;color:#2a2214}
#oldSave .ob2{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
#oldSave button{font:21px var(--osd,monospace);padding:9px 20px 8px;background:#2a2214;color:#efe6c8;border:0;cursor:pointer}
#oldSave button.alt{background:transparent;color:#2a2214;border:1px solid #2a2214}
#oldSave button:focus-visible{outline:2px solid #9a2a1a;outline-offset:3px}
#oldSave small{display:block;margin-top:12px;font-size:12px;color:#5d5442}
@media (max-height:480px){#oldSave .ob{padding:14px 18px}#oldSave h2{font-size:19px;margin:8px 0 4px}#oldSave p{font-size:13px}#oldSave .ob2{margin-top:10px}}`;
  document.head.appendChild(css);
  const el = document.createElement('div'); el.id = 'oldSave';
  el.innerHTML = `<div class="ob" role="dialog" aria-modal="true" aria-labelledby="osT"><div class="ok">M.E.G. RECORDS · TRANSFER REQUEST</div><h2 id="osT">WE FOUND YOUR OLD SAVE</h2>
    <p>This device has progress from the previous version of Backrooms: For Science. Bring it into 2.0, or start over?</p>
    ${facts.length ? `<div class="of">${facts.map(([k, v]) => `<span>${k}<b>${v}</b></span>`).join('')}</div>` : ''}
    <div class="ob2"><button type="button" data-o="load">LOAD MY SAVE</button><button type="button" class="alt" data-o="fresh">START FRESH</button></div>
    <small>Either way, your old save isn't changed or deleted. This only asks once.</small></div>`;
  (document.getElementById('app') || document.body).appendChild(el);
  window.OLDSAVE = { open: true };

  // the sound memo waits until this is answered
  let memoWaiting = false;
  if (typeof AUDIOWARN !== 'undefined' && AUDIOWARN.open) { AUDIOWARN.open = false; const aw = document.getElementById('audioWarn'); if (aw) aw.hidden = true; memoWaiting = true; }
  if (typeof AUDIOWARN !== 'undefined') { const s0 = AUDIOWARN.show.bind(AUDIOWARN); AUDIOWARN.show = function () { if (window.OLDSAVE.open) { memoWaiting = true; return; } return s0(); }; }
  const bs = [...el.querySelectorAll('button')];
  setTimeout(() => bs[0].focus(), 60);
  const choose = (o) => {
    if (o === 'load') {
      try {
        Object.keys(localStorage).filter((k) => k.startsWith(OLD)).forEach((k) => localStorage.setItem(SAVE_PREFIX + k.slice(OLD.length), localStorage.getItem(k)));
        localStorage.setItem(SAVE_PREFIX + '__copied', 'old');
      } catch (e) { /* storage full or blocked: fall through and reload anyway */ }
      el.querySelector('h2').textContent = 'LOADING YOUR SAVE…'; bs.forEach((b) => (b.disabled = true));
      setTimeout(() => location.reload(), 250);
      return;
    }
    try { localStorage.setItem(SAVE_PREFIX + '__copied', 'fresh'); } catch (e) { /* storage blocked */ }
    window.OLDSAVE.open = false; el.remove(); removeEventListener('keydown', onKey, true);
    if (memoWaiting && typeof AUDIOWARN !== 'undefined') { AUDIOWARN.shown = false; AUDIOWARN.show(); }
  };
  bs.forEach((b) => b.addEventListener('click', () => choose(b.dataset.o)));
  const onKey = (ev) => {
    if (!window.OLDSAVE.open) return; ev.stopImmediatePropagation();
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Tab'].includes(ev.key)) { ev.preventDefault(); const i = bs.indexOf(document.activeElement); bs[(i + 1 + bs.length) % bs.length].focus(); }
    else if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); choose((bs.includes(document.activeElement) ? document.activeElement : bs[0]).dataset.o); }
  };
  addEventListener('keydown', onKey, true);
})();
