'use strict';
const $ = s => document.querySelector(s), rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a), ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = a => a[Math.random() * a.length | 0], shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; }, some = (a, n) => shuffle(a).slice(0, n);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), esc = s => String(s).replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const el = (html, parent) => { const t = document.createElement('template'); t.innerHTML = html.trim(); const e = t.content.firstElementChild; if (parent) parent.append(e); return e; };
const norm = s => String(s).trim().toLowerCase().replace(/\s+/g, ' ');

// The screen: 640 pixels tall like an old monitor, as wide as the window allows, scaled up to fit.
const stage = $('#stage'), S = {W: 1138, H: 640, scale: 1, mx: 400, my: 300};
function fit() {
  const w = innerWidth, h = innerHeight; S.W = Math.round(clamp(640 * w / h, 854, 1240)); S.scale = Math.min(w / S.W, h / 640);
  stage.style.cssText = `width:${S.W}px;height:640px;left:${(w - S.W * S.scale) / 2}px;top:${(h - 640 * S.scale) / 2}px;transform:scale(${S.scale});` + S.vars;
  for (const w2 of WM.all) WM.keep(w2);
}
S.vars = `--arrow:url(${PIX.arrow});--hand:url(${PIX.hand});--hour:url(${PIX.hourglass});--logo:url(${PIX.icon('logo')});`;
const pos = e => { const r = stage.getBoundingClientRect(); return [(e.clientX - r.left) / S.scale, (e.clientY - r.top) / S.scale]; };
// The point of a mouse event inside an element, in that element's own pixels.
const inside = (e, node) => { const r = node.getBoundingClientRect(); return [(e.clientX - r.left) / S.scale, (e.clientY - r.top) / S.scale]; };

// Time: every timer in a run belongs to a Scope. Pausing stops them all, and ending a scope cleans up everything in it.
const Clock = {paused: false, scopes: new Set(), t: 0};
class Scope {
  constructor() { this.jobs = []; this.bin = []; this.dead = false; this.t = 0; Clock.scopes.add(this); }
  after(s, fn) { const j = {at: this.t + s, fn}; this.jobs.push(j); return j; }
  every(s, fn) { const j = {at: this.t + s, fn, rep: s}; this.jobs.push(j); return j; }
  tick(fn) { const j = {fn, tick: true}; this.jobs.push(j); return j; }
  cancel(j) { if (j) j.gone = true; }
  add(fn) { if (this.dead) fn(); else this.bin.push(fn); return fn; }
  step(dt) {
    this.t += dt;
    for (const j of [...this.jobs]) { if (this.dead) return; if (j.gone) continue; if (j.tick) j.fn(dt, this.t); else if (this.t >= j.at) { if (j.rep) j.at += j.rep; else j.gone = true; j.fn(); } }
    this.jobs = this.jobs.filter(j => !j.gone);
  }
  end() { if (this.dead) return; this.dead = true; Clock.scopes.delete(this); for (const f of this.bin.splice(0)) try { f(); } catch (e) { console.error(e); } this.jobs = []; }
}
let lastT = performance.now();
function loop(now) { const dt = Math.min(.1, (now - lastT) / 1000); lastT = now; if (!Clock.paused) for (const s of [...Clock.scopes]) if (!s.dead) try { s.step(dt); } catch (e) { console.error(e); } requestAnimationFrame(loop); }
requestAnimationFrame(loop);

// Windows
const WM = {
  all: [], z: 100, fz: 5000,
  open(o) {
    const w = {o, scope: o.scope, foe: o.foe, closed: false, min: false};
    const e = w.el = el(`<div class="win ${o.cls || ''} ${o.foe ? 'foe' : ''}"><div class="tt">${o.icon ? PIX.img(o.foe ? PIX.enemy(o.icon) : PIX.icon(o.icon), 16) : ''}<span></span></div>${o.menu ? `<div class="mb">${o.menu.map(m => `<span>${m}</span>`).join('')}</div>` : ''}<div class="bd ${o.flush ? 'flush' : ''}"></div>${o.status ? `<div class="sb">${o.status}</div>` : ''}</div>`, $('#wins'));
    w.title = o.title; e.querySelector('.tt span').textContent = o.title; w.body = e.querySelector('.bd'); if (o.html) w.body.innerHTML = o.html; w.w = Math.min(o.w || 320, S.W - 10); e.style.width = w.w + 'px'; if (o.h) e.style.height = Math.min(o.h, 600) + 'px'; else e.style.maxHeight = '600px';
    const tt = e.querySelector('.tt'), bt = (t, c, fn) => { const b = el(`<button class="${c}" aria-label="${c === 'x' ? 'Close' : c}">${t}</button>`, tt); b.onclick = ev => { ev.stopPropagation(); fn(); }; };
    if (o.min !== false && !o.foe && !o.modal) bt('_', 'min', () => WM.minimise(w));
    if (o.close !== false) bt('×', 'x', () => { if (o.onx && o.onx(w) === false) return; w.close(); });
    w.at = (x, y) => { w.x = x; w.y = y; e.style.left = x + 'px'; e.style.top = y + 'px'; };
    w.close = quiet => { if (w.closed) return; w.closed = true; e.remove(); WM.all.splice(WM.all.indexOf(w), 1); if (!quiet) SND.nav(); if (o.onclose) o.onclose(w); WM.bar(); };
    w.focus = () => { e.style.zIndex = o.foe || o.modal ? ++WM.fz : ++WM.z; if (!o.foe) { WM.top = w; for (const v of WM.all) if (!v.foe) v.el.classList.toggle('back', v !== w); } WM.bar(); };
    w.shake = () => { e.classList.remove('shake'); void e.offsetWidth; e.classList.add('shake'); };
    w.q = s => w.body.querySelector(s); w.qa = s => [...w.body.querySelectorAll(s)];
    WM.all.push(w); const H = e.offsetHeight, room = S.W - (G.inRun && !o.foe ? 226 : 0);
    w.at(Math.round(clamp(o.x ?? (room - w.w) / 2 + rnd(-24, 24), 2, Math.max(2, S.W - w.w - 2))), Math.round(clamp(o.y ?? (600 - H) / 2 + rnd(-18, 18), 2, Math.max(2, 608 - H))));
    e.addEventListener('pointerdown', () => { if (!w.closed) w.focus(); }, true);
    tt.addEventListener('pointerdown', ev => { if (ev.target.closest('button') || w.stuck) return; const [px, py] = pos(ev), ox = px - w.x, oy = py - w.y; drag(ev, (x, y) => w.at(clamp(x - ox, 40 - w.w, S.W - 40), clamp(y - oy, 0, 590))); });
    if (o.scope) o.scope.add(() => w.close(true)); w.focus(); if (!o.quiet) SND.nav(); return w;
  },
  keep(w) { w.at(clamp(w.x, 40 - w.w, S.W - 40), clamp(w.y, 0, 590)); },
  minimise(w) { w.min = true; w.el.style.display = 'none'; SND.nav(); WM.bar(); },
  bar() { const t = $('#tasks'); t.textContent = ''; const foes = WM.all.filter(w => w.foe); for (const w of [...WM.all.filter(w => !w.foe && !w.o.nobar), ...foes.slice(0, 5)]) { const b = el(`<button class="tb ${w.foe ? 'bad' : ''} ${!w.min && WM.top === w ? 'on' : ''}">${w.o.icon ? PIX.img(w.foe ? PIX.enemy(w.o.icon) : PIX.icon(w.o.icon), 16) : ''}</button>`, t); b.append(w.title); b.onclick = () => { if (w.min) { w.min = false; w.el.style.display = ''; w.focus(); } else if (WM.top === w && !w.foe) WM.minimise(w); else w.focus(); }; } },
  clear() { for (const w of [...WM.all]) w.close(true); },
};
// Drag from a pointerdown: calls move with stage coordinates until the button is let go.
function drag(ev, move, end) { const mv = e => { const [x, y] = pos(e); move(x, y, e); }, up = e => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); const [x, y] = pos(e); if (end) end(x, y, e); }; addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up); ev.preventDefault(); }
// A classic message box. Returns the window; buttons is [[label, fn], ...].
function box(title, text, buttons = [['OK']], o = {}) {
  const w = WM.open({title, w: 320, modal: !o.foe, min: false, ...o, html: `<div class="msg">${o.foe ? PIX.eimg(o.icon, 48) : PIX.iimg(o.pic || 'info', 32)}<div>${text}</div></div><div class="bar end" style="justify-content:center"></div>`});
  const b = w.q('.bar.end'); for (const [l, fn] of buttons) { const k = el(`<button class="btn">${l}</button>`, b); k.onclick = () => { if (fn && fn(w) === false) return; w.close(); }; } if (!o.quiet && SND[o.snd || 'ding']) SND[o.snd || 'ding'](); return w;
}
addEventListener('pointermove', e => { [S.mx, S.my] = pos(e); });
// Mouse and keyboard sounds: real recordings on every press and release.
addEventListener('pointerdown', e => { SND.start(); [S.mx, S.my] = pos(e); SND.down(); if (!e.target.closest('#startmenu,#startbtn')) $('#startmenu').hidden = true; }, true);
addEventListener('pointerup', () => SND.up(), true);
addEventListener('keydown', e => { SND.start(); if (e.repeat) return; if (e.key === ' ' || e.key === 'Enter' || e.key === 'Backspace') SND.space(); else SND.key(); }, true);
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('dragstart', e => e.preventDefault());
// Saved settings and progress.
const DB = {key: 'devolvingDesktop1', d: {set: {music: .55, sfx: .8, voice: true, flash: true, crt: false}, seen: {}, scores: [], run: null, wins: {}, tut: false}, load() { try { const o = JSON.parse(localStorage.getItem(this.key)); if (o && typeof o === 'object') this.d = {...this.d, ...o, set: {...this.d.set, ...o.set}}; } catch {} }, save() { try { localStorage.setItem(this.key, JSON.stringify(this.d)); } catch {} }};
DB.load();
