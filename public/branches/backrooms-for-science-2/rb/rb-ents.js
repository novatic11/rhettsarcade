/* ==================================================================
   ROCK BOTTOM · rb-ents.js
   The 42 Rock Bottom entities and Sunky. They are kept out of ENT until a Rock Bottom run starts (rb-core.js splices
   them in and takes them out again), so no other mode ever meets them.
   Fairness rules, same as the base game: timed lethal threats wait while you are stunned (paralyzed, or the monitor is
   locked), nothing forces a door open while something stands in it, window threats take turns (G.busy.window), and
   phone threats never overlap one another.
   ================================================================== */
(function rbEnts() {
  'use strict';
  const V = (x, y, z) => new THREE.Vector3(x, y, z);
  const RBE = (window.RBE = { defs: [], js: {}, pay: {}, on: false, climbOn: false, cy: 0, kal: 0, webs: {}, log: null, perks: [], char: null });
  const P = (id) => !!(RBE.has && RBE.has(id)); // a Rock Bottom perk you bought
  const statUp = (k) => { if (RBE.stat) RBE.stat(k); };
  const D = (d, js, pay) => { d.rb = true; RBE.defs.push(d); RBE.js[d.id] = js; RBE.pay[d.id] = pay; return d; };
  const snd = (k, o = {}) => AU.play('rb_' + k, o);
  const tk = (dt) => (H.stun() ? 0 : dt); // timed lethal threats wait while you cannot act
  RBE.clock = 0; RBE.tq = [];
  RBE.after = (secs, fn) => RBE.tq.push({ at: RBE.clock + secs, fn });
  // the monitor is out of reach: shorted by the Reality Bugs, or no power
  RBE.monBlocked = () => G.powerOut || G.ents.some((x) => x.id === 'realitybugs' && x.st.sh > 0);
  const tkm = (dt) => (H.stun() || RBE.monBlocked() ? 0 : dt); // threats you answer on the monitor
  const tkv = (dt) => (H.stun() || G.pull > 0.15 ? 0 : dt); // threats you have to look at wait while your view is being dragged
  // the climb is forced (the Reviooks are breaking through, a Frost Boar is loose in the office)
  RBE.climbNeed = () => G.ents.some((x) => !x.sleep && ((x.id === 'reviooks' && x.st.on) || (x.id === 'frostboars' && x.st.on >= 2)));
  const tkd = (dt) => (H.stun() || (RBE.climbOn && RBE.climbNeed()) ? 0 : dt); // doorway timers wait while you are forced up on the desk
  // something you can only answer with a door, at a set moment (so no door-timing threats while you are forced onto the desk)
  RBE.doorTimed = (except) => G.ents.some((x) => x !== except && !x.sleep && x.def.needDoor && (x.def.needDoor(x, 'L') || x.def.needDoor(x, 'R')));
  RBE.maskNeed = () => G.ents.some((x) => !x.sleep && ((x.id === 'hazmat' && x.st.gas >= 0) || (x.id === 'elevator' && x.st.on)));
  RBE.canForceMon = () => !G.powerOut && !(G.mon.locked > 0) && !RBE.maskNeed() && !RBE.monBlocked();
  const doorOk = (s) => !(G.door[s].jam > 0) && !RBE.webs['door' + s] && !G.door[s].mimic && !G.ents.some((x) => x.id === 'snatcher' && !x.sleep && x.st.on && x.st.side === s && x.st.g >= 0.85);
  const monUp = () => G.mon.up && G.mon.amt > 0.9 && !G.powerOut;
  const sideP = (s) => (s === 'L' ? -0.9 : 0.9);
  const inSpot = (s) => (s === 'L' ? 'inL' : 'inR');
  const rside = () => (U.chance(0.5) ? 'L' : 'R');
  const SIDE = { L: 'LEFT', R: 'RIGHT' };
  const stand = (m, p) => { m.position.copy(p); m.rotation.set(0, Math.atan2(W.eye.x - p.x, W.eye.z - p.z), 0); m.visible = true; };
  const doorP = (s) => W.nodes[H.doorNode(s)].slots[0].p;
  const others = (e) => G.ents.filter((x) => x !== e && !x.sleep);
  const busyPhone = (e) => G.ents.some((x) => x !== e && !x.sleep && x.st.ring); // one phone threat at a time
  const note = (why, e) => { if (RBE.log) RBE.log.push({ t: G.t, why, id: e && e.id }); };
  RBE.note = note;
  // temporary AI boosts that undo themselves exactly. While an entity is Awakened its real AI waits in x._awk,
  // so a boost that lands (or wears off) during the window changes the real AI, not the borrowed 20.
  const aiOf = (x) => x._awk || x;
  const boost = (n, secs, except) => { const list = []; G.ents.forEach((x) => { if (x === except) return; const o = aiOf(x), d = Math.max(0, Math.min(n, 20 - o.ai)); o.ai += d; list.push([x, d]); }); if (secs > 0) RBE.after(secs, () => list.forEach(([x, d]) => { if (G.ents.includes(x)) { const o = aiOf(x); o.ai = Math.max(1, o.ai - d); } })); return list; };
  RBE.boost = boost;
  // Awakened (tgochi starving): everything but `except` runs at AI 20 for `secs`. Awakening again while it lasts restarts the clock.
  const awaken = (secs, except) => {
    const tok = (RBE.awk = (RBE.awk || 0) + 1);
    G.ents.forEach((x) => { if (x === except) return; if (!x._awk) x._awk = { ai: x.ai }; x.ai = 20; });
    RBE.after(secs, () => { if (RBE.awk !== tok) return; G.ents.forEach((x) => { if (x._awk) { x.ai = x._awk.ai; delete x._awk; } }); });
  };
  RBE.awaken = awaken;

  /* ---------------------------------------------------------------- an overlay layer for screen-space threats */
  const UI = (RBE.UI = {
    root() {
      let r = document.getElementById('rbL');
      if (!r) { r = document.createElement('div'); r.id = 'rbL'; (document.getElementById('app') || document.body).appendChild(r); ['pointerdown', 'mousedown', 'click', 'touchstart'].forEach((ev) => r.addEventListener(ev, (x) => x.stopPropagation())); }
      return r;
    },
    el(key, cls, html) { let el = document.getElementById('rbx-' + key); if (!el) { el = document.createElement('div'); el.id = 'rbx-' + key; this.root().appendChild(el); if (html != null) el.innerHTML = html; } if (cls != null) el.className = 'rbx ' + cls; return el; },
    rm(key) { const el = document.getElementById('rbx-' + key); if (el) el.remove(); },
    vis(el, v) { if (el && el._v !== v) { el._v = v; el.style.display = v ? '' : 'none'; } },
    clear() { const r = document.getElementById('rbL'); if (r) r.innerHTML = ''; },
  });
  // where a point in the office lands on screen (null if behind you)
  const toScreen = (p) => { const v = p.clone().project(W.camera); if (v.z > 1) return null; return { x: (v.x * 0.5 + 0.5) * innerWidth, y: (-v.y * 0.5 + 0.5) * innerHeight, on: Math.abs(v.x) < 1 && Math.abs(v.y) < 1 }; };

  /* ---------------------------------------------------------------- shared brains */
  // walk one of the two hall chains to a door; o.can gates each step; returns true while standing in the doorway
  const walk = (o) => ({
    init(e, side) { e.st.side = side || o.side || rside(); e.st.i = 0; H.move(e, H.chain(e.st.side)[0]); },
    step(e, dt) {
      if (e.st.i >= 4) return true;
      const iv = typeof o.int === 'function' ? o.int(e) : o.int;
      if ((!o.can || o.can(e)) && H.opp(e, dt, 'mv', iv)) {
        const ni = e.st.i + 1; if (ni === 4 && !H.doorFree(e.st.side, e)) return false;
        e.st.i = ni; const n = H.chain(e.st.side)[ni]; H.move(e, n);
        if (o.onStep) o.onStep(e, n); else if (!o.silent) H.stepSound(e, n, o.heavy || 1);
      }
      return e.st.i >= 4;
    },
    back(e, n = 2) { e.st.i = Math.max(0, e.st.i - n); H.move(e, H.chain(e.st.side)[e.st.i]); },
    reset(e, side) { e.st.side = side || o.side || rside(); e.st.i = 0; H.move(e, H.chain(e.st.side)[0]); },
  });
  // a doorway visitor that kills if the door is open too long and leaves after the door has been shut for a while
  const doorway = (e, dt, o) => {
    if (H.closed(e.st.side)) { e.st.open = 0; e.st.shut = (e.st.shut || 0) + dt; if (e.st.shut > (o.shut || 2.5)) { e.st.shut = 0; o.left ? o.left(e) : H.walkBack(e); } }
    else { e.st.shut = 0; e.st.open = (e.st.open || 0) + tkd(dt); if (e.st.open > o.open && !(G.door[e.st.side].jam > 0)) { e.st.open = 0; H.enterKill(e, o.enter || 1.0); } }
  };
  const quack = (pan, d = 0) => [0, 0.16].forEach((k) => AU.tone({ freq: 560, slide: 360, dur: 0.11, gain: 0.07, type: 'sawtooth', filter: { type: 'bandpass', freq: 1300, Q: 2.5 }, pan, delay: d + k }));
  const jingle = () => [523, 659, 784, 1047, 880, 1047].forEach((f, i) => AU.tone({ freq: f, dur: 0.22, gain: 0.06, type: 'square', filter: { freq: 2400 }, delay: i * 0.13 }));
  const bell = (pan = 0) => { if (!snd('bell', { pan, gain: 0.7 })) AU.tone({ freq: 1568, dur: 1.4, gain: 0.08, type: 'sine', pan }); };
  const rumble = (dur = 1.6, g = 0.4) => { snd('rock', { gain: g * 1.6 }); AU.tone({ freq: 34, dur, gain: g, type: 'sawtooth', filter: { freq: 140 } }); AU.noise({ dur, gain: g * 0.6, brown: true, filter: { type: 'lowpass', freq: 220 } }); };
  const ring = () => { for (let i = 0; i < 8; i++) AU.tone({ freq: i % 2 ? 480 : 440, dur: 0.05, gain: 0.07, type: 'square', filter: { freq: 1800 }, delay: i * 0.055 }); };

  /* ================================================================ KANE PIXELS' THE BACKROOMS */

  /* PIRATE CLARK · knocks four times, then breaks the door; the Cap'n Clark jingle makes it dance away */
  (() => {
    const w = walk({ side: 'L', int: (e) => H.lv(e, 6.8, 3.2), heavy: 1.3 });
    D({
      id: 'pirateclark', name: 'Pirate Clark', ref: "Still Life · Kane Pixels' The Backrooms", where: 'Left door',
      desc: "A seven-foot Still Life of the Cap'n Clark mascot, its face doubled. It walks the West Hall to your left door and knocks. Four knocks and the door gives.",
      how: "When it knocks, or stands in your open doorway, press SPACE: the phone plays the Cap'n Clark jingle and it dances away. Leave the door open and it walks in.",
      init(e) { w.init(e); e.st.kn = 0; e.st.kt = 1; e.st.wait = 0; },
      update(e, dt, t) {
        if (H.insideTick(e, dt, 'inL')) return;
        const at = w.step(e, dt);
        if (at) {
          if (H.closed('L')) {
            e.st.wait = 0; e.st.kt -= tk(dt);
            if (e.st.kt <= 0) {
              e.st.kt = H.lv(e, 2.6, 1.4); e.st.kn++; if (!snd('knock', { pan: -0.9, gain: 1 })) AU.bang(-0.9, 0.5); G.flickerPulse(0.15);
              if (e.st.kn >= (P('frames') ? 5 : 4)) {
                e.st.kn = 0; if (!H.doorNeeded('L', e)) { G.door.L.jam = 7; G.door.L.closed = false; snd('break', { pan: -0.9 }); G.toast('PIRATE CLARK BROKE THE LEFT DOOR', 2.2); note('door broken', e); }
                H.walkBack(e);
              }
            }
          } else if (!(G.door.L.jam > 0) && !busyPhone(e)) { e.st.wait += tkd(dt); if (e.st.wait > H.lv(e, 4.2, 2.2)) { e.st.wait = 0; AU.laugh(-0.9, 0.4); H.enterKill(e, 1.1); } }
        } else { e.st.kn = 0; e.st.wait = 0; }
        H.place(e); MD.idle(e.model, t, 0.7, 4);
      },
      onEvent(e, type) {
        if (type !== 'phone' || e.st.i < 4 || e.st.inside != null) return;
        [392, 523, 659, 587, 523, 659, 784].forEach((f, i) => AU.tone({ freq: f, dur: 0.16, gain: 0.07, type: 'square', filter: { freq: 2200 }, delay: i * 0.12 }));
        e.st.kn = 0; e.st.wait = 0; G.toast("♪ CAP'N CLARK DANCES AWAY", 1.8); H.walkBack(e);
      },
    }, { style: 'lunge', side: -1, pitch: 0.7, fx: 'laugh' }, 140);
  })();

  /* MARY KLINE STILL LIFE · silent; blacks out the camera she stands in; only the flashlight shows her at the door */
  (() => {
    const w = walk({ side: 'R', int: (e) => H.lv(e, 6.4, 3), silent: true });
    D({
      id: 'marykline', name: 'Mary Kline Still Life', ref: "Still Life · Kane Pixels' The Backrooms", where: 'Right door',
      desc: 'A quiet copy of a woman who went missing. She makes no sound at all, and the camera in whatever room she stands in goes dark.',
      how: 'Follow the dead camera down the east side. At your right door she only shows in the flashlight: close the door on her and she drifts away.',
      init(e) { w.init(e); },
      update(e, dt, t) {
        if (H.insideTick(e, dt, 'inR')) return;
        const n = W.nodes[e.node]; if (n && n.cam >= 0) G.camBlank[n.cam] = Math.max(G.camBlank[n.cam] || 0, 0.5);
        const at = w.step(e, dt);
        if (at) doorway(e, dt, { open: H.lv(e, 6, 3), shut: 2.5, enter: 0.6 }); else { e.st.open = 0; e.st.shut = 0; }
        H.place(e); MD.idle(e.model, t, 0.25, 7);
        if (at && e.st.inside == null) e.model.visible = H.beam(e.model.position.clone().setY(1.4), 0.5, 'R');
      },
    }, { style: 'lunge', side: 1, pitch: 1.25, fx: 'whisper' }, 130);
  })();

  /* ARCHIBALD LELAND SUTTER · a CAM REC feed on your monitor; his wheelchair creeps closer until you stop the tape */
  D({
    id: 'cameraman', name: 'Archibald Leland Sutter', ref: 'Still Life · Backrooms (A24, 2026)', where: 'Window (CAM REC)',
    desc: 'A Still Life fused to a wheelchair and a fringed red lamp. A CAM REC panel shows up on your monitor, and every second the tape runs, the wheelchair has rolled a little closer.',
    how: 'Open the monitor and hit STOP on the CAM REC panel: the tape rewinds and it backs off. If the footage reaches 100%, it is at your window.',
    init(e) {
      e.st.p = 0; e.st.cd = 0;
      const el = UI.el('rec', 'rbRec', '<div class="rh"><i></i>CAM REC</div><div class="rbar"><b></b></div><div class="rp">0%</div><button type="button">■ STOP</button>');
      el.querySelector('button').onclick = () => { if (e.st.cd > 0 || G.state !== 'playing') return; e.st.p = Math.max(0, e.st.p - (P('rewinder') ? 60 : 40)); e.st.cd = 7; statUp('rec'); AU.tone({ freq: 900, slide: 220, dur: 0.6, gain: 0.06, type: 'sawtooth', filter: { freq: 1800 } }); AU.noise({ dur: 0.6, gain: 0.05, filter: { type: 'bandpass', freq: 2400, Q: 2 } }); };
      e.ui = el; UI.vis(el, false);
    },
    update(e, dt, t) {
      e.st.p = Math.min(100, e.st.p + tkm(dt) * H.lv(e, 0.8, 2.3)); e.st.cd = Math.max(0, e.st.cd - dt);
      const el = e.ui; UI.vis(el, monUp());
      if (el._v) { el.querySelector('.rbar b').style.width = e.st.p.toFixed(1) + '%'; el.querySelector('.rp').textContent = Math.floor(e.st.p) + '% · ' + (e.st.p < 45 ? 'ENTRY HALL' : e.st.p < 80 ? 'WINDOW ROOM' : 'AT YOUR WINDOW'); const b = el.querySelector('button'); b.disabled = e.st.cd > 0; b.textContent = e.st.cd > 0 ? 'REWINDING ' + Math.ceil(e.st.cd) : '■ STOP'; el.classList.toggle('hot', e.st.p >= 80); }
      const node = e.st.p < 45 ? 'entry' : e.st.p < 80 ? 'winroom' : 'window'; if (e.node !== node) H.move(e, node);
      H.place(e); MD.idle(e.model, t, 0.4, 5);
      if (e.st.p >= 80 && !e.st.warned) { e.st.warned = 1; G.monWarn('CAM REC · IT IS AT YOUR WINDOW', 2); AU.whine(0.05); } else if (e.st.p < 70) e.st.warned = 0;
      if (e.st.p >= 100) G.kill(e);
    },
    cleanup() { UI.rm('rec'); },
  }, { style: 'lunge', pitch: 1.05, fx: 'static' }, 150);

  /* STRETCHED ASYNC HAZMAT · clogs your vents from the halls, then gasses the office from a doorway */
  (() => {
    const w = walk({ int: (e) => H.lv(e, 7.5, 3.6), heavy: 1.2 });
    D({
      id: 'hazmat', name: 'Stretched Async Hazmat', ref: "Async Still Life · Kane Pixels' The Backrooms", where: 'Vents + either door',
      desc: 'A hazmat suit stretched far past human height. While it walks the halls near your office the vents clog twice as fast. At your door it pumps gas into the room.',
      how: 'Keep the vents clear. When the gas hisses in, put the mask on (W) and keep it on for 4 seconds.',
      init(e) { w.init(e); e.st.gas = -1; e.gasEl = UI.el('gas', 'rbGas', ''); UI.vis(e.gasEl, false); },
      update(e, dt, t) {
        if (e.st.gas >= 0) {
          e.st.gas += tk(dt); if (G.mask.on && G.mask.amt > 0.9) e.st.held += dt;
          e.gasEl.style.opacity = Math.min(0.75, 0.25 + e.st.gas / 8) * (G.mask.on ? 0.45 : 1); UI.vis(e.gasEl, true);
          if (e.st.held >= (RBE.char === 'hazmat' ? 2 : 4)) { e.st.gas = -1; UI.vis(e.gasEl, false); G.toast('THE GAS CLEARS', 1.6); H.walkBack(e); }
          else if (e.st.gas > H.lv(e, 9, 6.5)) { UI.vis(e.gasEl, false); G.kill(e); return; }
          H.place(e); MD.idle(e.model, t, 0.4, 2); return;
        }
        const at = w.step(e, dt);
        if (e.st.i >= 2 && G.vent && !G.freeze) G.vent.t -= tk(dt); // twice the clog
        if (at && (e.st.atT = (e.st.atT || 0) + dt) > 1.5) { e.st.atT = 0; e.st.gas = 0; e.st.held = 0; AU.noise({ dur: 2.2, gain: 0.16, filter: { type: 'highpass', freq: 2600 }, pan: sideP(e.st.side) }); G.toast('GAS · MASK ON (W)', 2.2); }
        H.place(e); MD.idle(e.model, t, 0.4, 2);
      },
      cleanup() { UI.rm('gas'); },
    }, { style: 'lunge', pitch: 0.65, fx: 'hiss' }, 140);
  })();

  /* BEARDED STILL LIFE · sits at his dinner table in a corner of your office with every one of his six eyes shut.
     Look away and they open, a pair at a time; when all six are open he gets up. The flashlight shuts them again,
     pair by pair, and holding it on him once they are all shut sends him away. Staring at him in the dark is the
     mistake, and the more eyes are open the faster it goes. */
  D({
    id: 'hazmatheadless', name: 'Bearded Still Life', ref: 'Still Life · Backrooms (A24, 2026)', where: 'Office corner',
    desc: 'The copy of a heavy, grey-bearded man with six eyes in three stacked pairs, still sitting at his dinner table. Table and all, he appears in a front corner of your office while the lights stutter, every eye shut.',
    how: 'While you look away, his eyes open one pair at a time. When all six are open, he gets up. Hold the flashlight on his face to shut them pair by pair, then keep it there until he goes. Never stare at him in the dark: the more eyes are open, the sooner he gets you.',
    SPOTS: [V(-2.5, 0, -0.35), V(2.5, 0, -0.35), V(-1.85, 0, -0.62), V(1.85, 0, -0.62)],
    init(e) { e.st.cd = H.lv(e, 42, 15) * U.rand(0.6, 1.2) + 8; e.st.on = 0; e.st.lid = [0, 0, 0]; },
    lids(e) { const L = e.model.userData.lids; if (L) L(e.st.lid[0], e.st.lid[1], e.st.lid[2]); },
    leave(e) { const st = e.st; st.on = 0; e.model.visible = false; st.cd = H.lv(e, 40, 14) * U.rand(0.7, 1.3); },
    update(e, dt) {
      const m = e.model, st = e.st;
      if (!st.on) {
        m.visible = false; if ((st.cd -= dt) > 0) return;
        if (G.powerOut || H.handsTied()) { st.cd = 2; return; } // he needs your light: never while it is out or your hands are tied
        Object.assign(st, { on: 1, open: 0, peek: 0, stare: 0, shut: 0, beat: 0, lid: [0, 0, 0], p: U.pick(this.SPOTS) });
        G.flickerPulse(0.7); if (!snd('breath', { gain: 0.8, pan: st.p.x / 3 })) AU.noise({ dur: 1.2, gain: 0.1, brown: true, filter: { freq: 500 } });
        stand(m, st.p); this.lids(e); return;
      }
      if (G.powerOut) { this.leave(e); return; } // no light to answer him with: he does not wait for it
      stand(m, st.p); // a still life: no idle, no breathing
      const head = st.p.clone().setY(1.28), slow = P('shades') ? 1.5 : 1, pan = st.p.x / 3;
      const lit = H.beam(head, 0.32), seen = !G.mon.up && H.look(head, 24);
      if (lit) {
        // the light shuts his eyes, a pair at a time; with all of them shut, he goes
        st.stare = Math.max(0, st.stare - dt * 2); st.peek = Math.max(0, st.peek - dt); st.shut += dt;
        if (st.open > 0 && st.shut >= H.lv(e, 0.55, 1.05)) { st.open--; st.shut = 0; AU.tone({ freq: 430, slide: 250, dur: 0.12, gain: 0.035, type: 'sine', pan }); }
        else if (st.open === 0 && st.shut >= H.lv(e, 0.9, 1.6)) { this.leave(e); G.flickerPulse(0.4); AU.noise({ dur: 0.8, gain: 0.05, brown: true, filter: { freq: 400 } }); return; }
      } else {
        st.shut = Math.max(0, st.shut - dt * 1.5);
        if (seen) {
          // staring at him in the dark: every open pair makes it worse
          st.stare += tk(dt) * (1 + 0.45 * st.open);
          const lim = H.lv(e, 3.0, 1.8) * slow, f = st.stare / lim;
          if ((st.beat -= dt) <= 0 && f > 0.15) { st.beat = 0.6 - 0.35 * f; AU.tone({ freq: 55, slide: 40, dur: 0.14, gain: 0.04 + 0.07 * f, type: 'sine', pan }); }
          if (st.stare >= lim) { st.lid = [1, 1, 1]; this.lids(e); G.kill(e); return; }
        } else {
          // out of sight: his eyes open, one pair at a time (low, then the real pair, then the high pair)
          st.stare = Math.max(0, st.stare - dt * 0.8); st.peek += tk(dt);
          if (st.peek >= H.lv(e, 6.5, 2.8) * slow) {
            st.peek = 0;
            if (st.open < 3) { st.open++; if (!snd('slime', { gain: 0.35, pan })) AU.tone({ freq: 900, slide: 500, dur: 0.08, gain: 0.03, type: 'triangle', pan }); if (st.open === 3 && !snd('wood', { gain: 0.5, pan })) AU.noise({ dur: 0.5, gain: 0.06, filter: { freq: 900 } }); }
            else { st.lid = [1, 1, 1]; this.lids(e); G.kill(e); return; }
          }
        }
      }
      for (let i = 0; i < 3; i++) { const goal = i < st.open ? 1 : 0; st.lid[i] += (goal - st.lid[i]) * Math.min(1, dt * (goal > st.lid[i] ? 3 : 8)); }
      this.lids(e);
    },
  }, { style: 'lunge', pitch: 0.8, fx: 'static' }, 120);

  /* FURNITURE CRAB · a side table that was never a side table; it walks to your desk to steal */
  D({
    id: 'furniturecrab', name: 'Furniture Crab', ref: "Kane Pixels' The Backrooms", where: 'Office floor',
    desc: 'It looks like a plain wooden table until its legs bend and it walks toward your desk to steal supplies.',
    how: 'Hold the flashlight on it until it scuttles off. If it reaches the desk it takes an almond water or an item. With nothing left to take, it comes for you.',
    init(e) { e.st.cd = H.lv(e, 40, 14) * U.rand(0.7, 1.2) + 10; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; e.st.k = 0; e.st.hit = 0; const s = U.chance(0.5) ? -1 : 1; e.st.a = V(s * 2.45, 0, -0.45); e.st.b = V(s * 0.85, 0, 1.2); e.st.T = H.lv(e, 15, 7.5); AU.skitter(s * 0.7, 0.18); } return; }
      e.st.k = Math.min(1, e.st.k + tkv(dt) / e.st.T);
      const p = e.st.a.clone().lerp(e.st.b, e.st.k); stand(m, p); m.scale.setScalar(0.9); if (m.userData.anim) m.userData.anim(t, 1);
      if (H.beam(p.clone().setY(0.6), 0.5)) { e.st.hit += dt; if (e.st.hit > H.lv(e, 1.0, 1.7)) { e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 38, 13) * U.rand(0.7, 1.3); AU.skitter(p.x / 3, 0.3); return; } } else e.st.hit = Math.max(0, e.st.hit - dt);
      if (e.st.k >= 1) {
        e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 36, 12) * U.rand(0.7, 1.3); snd('eat', { gain: 0.8 });
        if (G.water > 0) { G.water--; G.toast('THE FURNITURE CRAB TOOK AN ALMOND WATER', 2.2); }
        else if (G.inv.length) { const i = U.randi(0, G.inv.length - 1), id = G.inv[i]; G.inv.splice(i, 1); renderInv(); G.toast('THE FURNITURE CRAB TOOK YOUR ' + ((CONS[id] && CONS[id].n) || 'ITEM').toUpperCase(), 2.2); }
        else { m.visible = true; G.kill(e); }
      }
    },
  }, { style: 'rise', pitch: 1.4, fx: 'chomp' }, 100);

  /* THE GREEN LIGHT · glowing cracks spread over a side wall until the door on that side shorts open */
  D({
    id: 'greenlight', name: 'The Green Light', ref: "Kane Pixels' The Backrooms (Found Footage)", where: 'Office walls',
    desc: 'Glowing green cracks open in one of your side walls and spread. When they cover the wall, the door on that side is forced open and shorts out for 10 seconds.',
    how: 'Burn the cracks back with your flashlight. The longer the beam stays on them, the further they shrink.',
    init(e) { e.st.cd = H.lv(e, 30, 10) + 6; e.st.g = 0; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; e.st.g = 0.06; e.st.side = rside(); e.st.hum = 0; AU.tone({ freq: 70, dur: 2, gain: 0.08, type: 'sawtooth', filter: { freq: 300 }, pan: sideP(e.st.side) }); } return; }
      const s = e.st.side === 'L' ? -1 : 1, sc = 0.3 + e.st.g * 0.7, p = V(s * 2.88, 0.1, 1.75);
      m.position.copy(p); m.rotation.set(0, -s * Math.PI / 2, 0); m.scale.set(sc, sc, 1); m.visible = true;
      if (m.userData.emK) m.userData.emK.value = 1 + Math.sin(t * 5) * 0.25 + e.st.g;
      if (H.beam(p.clone().add(V(0, 1.15 * sc, 0)), 0.55 * sc + 0.25)) { e.st.g -= dt * 0.24; if ((e.st.hum -= dt) <= 0) { e.st.hum = 0.3; AU.noise({ dur: 0.25, gain: 0.05, filter: { type: 'highpass', freq: 3000 }, pan: s * 0.8 }); } if (e.st.g <= 0) { e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 34, 12) * U.rand(0.8, 1.2); } }
      else e.st.g += tkv(dt) / H.lv(e, 42, 18);
      if (e.st.g >= 1) {
        if (H.doorNeeded(e.st.side, e)) { e.st.g = 0.98; return; } // never while something is standing in that doorway
        const d = G.door[e.st.side]; d.jam = 10; d.closed = false; AU.zap(s, 0.6); G.flickerPulse(1); G.toast('THE GREEN LIGHT SHORTED THE ' + SIDE[e.st.side] + ' DOOR', 2.2);
        e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 36, 14) * U.rand(0.8, 1.2);
      }
    },
  }, { style: 'reveal', pitch: 1.3, fx: 'zap' }, 110);

  /* THE GROWTH · black mould that takes your cameras one by one and drinks your power */
  D({
    id: 'growth', name: 'The Growth', ref: "Kane Pixels' The Backrooms", where: 'Cameras',
    desc: 'Black mould with red veins, spreading from room to room. Every camera it covers goes dark and drains power. Once it reaches a corridor next to your doors, the drain doubles.',
    how: 'Find the dead cameras and press BURN on the monitor (2% power) to clear that room.',
    init(e) {
      e.st.inf = []; e.st.cd = H.lv(e, 26, 10);
      const el = UI.el('burn', 'rbBurn', '<b>MOULD ON THIS CAMERA</b><button type="button">🔥 BURN · 2% POWER</button>');
      el.querySelector('button').onclick = () => { const n = e.st.inf.find((x) => W.nodes[x].cam === G.mon.cam); if (!n || G.state !== 'playing') return; G.power = Math.max(0.5, G.power - (P('torch') ? 1 : 2)); e.st.inf = e.st.inf.filter((x) => x !== n); G.camBlank[G.mon.cam] = 0; AU.noise({ dur: 0.9, gain: 0.12, filter: { type: 'bandpass', freq: 900, Q: 0.8 } }); AU.tone({ freq: 110, slide: 60, dur: 0.5, gain: 0.08, type: 'sawtooth' }); e.st.cd = Math.max(e.st.cd, 6); };
      e.ui = el; UI.vis(el, false);
    },
    update(e, dt, t) {
      if ((e.st.cd -= tk(dt)) <= 0) {
        e.st.cd = H.lv(e, 32, 14) * U.rand(0.8, 1.2);
        const inf = e.st.inf, cand = inf.length ? [...new Set(inf.flatMap((n) => W.adj[n]))].filter((n) => n !== 'window' && W.nodes[n].cam >= 0 && !inf.includes(n)) : ['pillar', 'dark', 'flooded', 'manila'];
        if (cand.length) { const n = U.pick(cand); inf.push(n); AU.noise({ dur: 1.4, gain: 0.05, brown: true, filter: { freq: 260 } }); if (n === 'wcorner' || n === 'ecorner') G.toast('THE GROWTH IS AT YOUR DOOR CORRIDOR', 2); }
      }
      const near = e.st.inf.some((n) => n === 'wcorner' || n === 'ecorner');
      G.drain += e.st.inf.length * 0.008 * (near ? 2 : 1);
      e.st.inf.forEach((n) => (G.camBlank[W.nodes[n].cam] = Math.max(G.camBlank[W.nodes[n].cam] || 0, 0.8)));
      const here = monUp() && e.st.inf.some((n) => W.nodes[n].cam === G.mon.cam); UI.vis(e.ui, here);
      const last = e.st.inf[e.st.inf.length - 1]; if (last && e.node !== last) H.move(e, last); if (!last && e.node) H.move(e, null);
      H.place(e);
    },
    cleanup() { UI.rm('burn'); },
  }, { style: 'rise', pitch: 0.6, fx: 'rumble' }, 120);

  /* REDHEADED STILL LIFE · presses on your window until the glass breaks; flashes freeze her */
  (() => {
    let tex = null;
    const crackTex = () => {
      if (tex) return tex; const c = TX.canvas(512, 256), x = c.getContext('2d'), R = Math.random;
      x.clearRect(0, 0, 512, 256); x.strokeStyle = 'rgba(235,245,255,0.92)'; x.lineCap = 'round';
      [[150, 110], [360, 150], [260, 70]].forEach(([cx, cy]) => { for (let k = 0; k < 11; k++) { let px = cx, py = cy, a = (k / 11) * Math.PI * 2 + R() * 0.4; x.lineWidth = 1.6 + R(); x.beginPath(); x.moveTo(px, py); for (let j = 0; j < 9; j++) { a += (R() - 0.5) * 0.6; px += Math.cos(a) * (14 + R() * 18); py += Math.sin(a) * (10 + R() * 14); x.lineTo(px, py); } x.stroke(); } for (let r = 18; r < 70; r += 22) { x.lineWidth = 1; x.beginPath(); for (let a = 0; a <= 6.3; a += 0.5) x.lineTo(cx + Math.cos(a) * r * (0.8 + R() * 0.4), cy + Math.sin(a) * r * 0.7 * (0.8 + R() * 0.4)); x.stroke(); } });
      tex = new THREE.CanvasTexture(c); return tex;
    };
    D({
      id: 'redhead', name: 'Redheaded Still Life', ref: "Still Life · Kane Pixels' The Backrooms", where: 'Window',
      desc: 'A redheaded woman stands at your window, eyes far too wide open, and presses on the glass. Cracks spread across it.',
      how: 'Flick your flashlight across the glass: every fresh flash freezes her for a few seconds. After three she gives up. If the glass breaks, so do you.',
      init(e) {
        e.st.cd = H.lv(e, 36, 12) + 10; e.st.on = 0;
        e.pl = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.15), new THREE.MeshBasicMaterial({ map: crackTex(), transparent: true, opacity: 0, depthWrite: false }));
        e.pl.position.set(0, 1.575, -1.0); e.pl.visible = false; W.scene.add(e.pl);
      },
      update(e, dt, t) {
        const m = e.model;
        if (!e.st.on) { m.visible = false; e.pl.visible = false; if (G.busy.window || G.powerOut) return; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; G.busy.window = e; e.st.c = 0; e.st.fr = 0; e.st.n = 0; e.st.was = false; e.st.m = 0; if (!snd('glasshit', { gain: 0.6 })) AU.tone({ freq: 2400, dur: 0.05, gain: 0.05 }); } return; }
        m.position.set(0, 0, -1.5); m.rotation.set(0, 0, 0); m.visible = true; MD.idle(m, t, 0.25, 6);
        const lit = H.beamGlass();
        if (lit && !e.st.was && e.st.fr <= 0) { e.st.n++; e.st.fr = 3.2; AU.tone({ freq: 1200, slide: 600, dur: 0.3, gain: 0.05, type: 'triangle' }); if (e.st.n >= 3) { e.st.on = 0; G.busy.window = null; e.st.cd = H.lv(e, 38, 13) * U.rand(0.7, 1.3); m.visible = false; e.pl.visible = false; G.toast('SHE STEPS BACK FROM THE GLASS', 1.8); return; } }
        e.st.was = lit;
        if (e.st.fr > 0) e.st.fr -= dt; else e.st.c += tkv(dt) / H.lv(e, 24, 11);
        const ms = Math.floor(e.st.c * 4); if (ms > e.st.m) { e.st.m = ms; if (!snd('glass', { gain: 0.5 + ms * 0.15 })) AU.noise({ dur: 0.3, gain: 0.2, filter: { type: 'highpass', freq: 2500 } }); }
        e.pl.visible = true; e.pl.material.opacity = Math.min(1, e.st.c * 1.1);
        if (e.st.c >= 1) { e.pl.visible = false; snd('glass', { gain: 1 }); G.kill(e); }
      },
      cleanup(e) { if (e.pl) W.scene.remove(e.pl); if (G.busy.window === e) G.busy.window = null; },
    }, { style: 'grab', pitch: 1.3, fx: 'whisper' }, 130);
  })();

  /* ================================================================ BACKROOMS WIKI (WIKIDOT) */

  /* TRANSPORTERS (Entity 13) · it only moves when it is watched */
  (() => {
    const fwd = (e) => { const ni = e.st.i + 1; if (ni > 4 || (ni === 4 && !H.doorFree(e.st.side, e))) return; e.st.i = ni; H.move(e, H.chain(e.st.side)[ni]); AU.tone({ freq: 196, slide: 185, dur: 0.6, gain: 0.04, type: 'sine', pan: sideP(e.st.side) * 0.5 }); };
    D({
      id: 'transporter', name: 'Transporter', ref: 'Entity 13 · Backrooms Wiki', where: 'Either door',
      desc: 'A floating coat and hat with one eye under the brim. It only moves while it is watched: every time you look at it on camera, it gets a room closer.',
      how: 'Check its camera as little as you can. At your door, close it and the Transporter is sent back to the Entry Hall.',
      init(e) { e.st.side = rside(); e.st.i = 0; H.move(e, H.chain(e.st.side)[0]); e.st.w = 0; },
      update(e, dt, t) {
        if (H.insideTick(e, dt, inSpot(e.st.side))) return;
        if (e.st.i < 4) { if (H.watched(e.node)) { e.st.w += dt; if (e.st.w >= H.lv(e, 3.2, 1.4)) { e.st.w = 0; fwd(e); } } if (H.opp(e, dt, 'dr', H.lv(e, 34, 16))) fwd(e); }
        else doorway(e, dt, { open: H.lv(e, 4.5, 2.2), shut: 1.8, enter: 0.8, left: (x) => { x.st.i = 0; H.move(x, H.chain(x.st.side)[0]); H.camBlip('entry'); } });
        H.place(e); e.model.position.y += 0.12 + Math.sin(t * 1.7) * 0.05;
      },
      onEvent(e, type, d) { if (type === 'camSwitch' && e.st.i < 4 && e.node && W.nodes[e.node].cam === d.cam && Math.random() < 0.3 + e.ai * 0.025) fwd(e); },
    }, { style: 'reveal', pitch: 0.85, fx: 'voice' }, 130);
  })();

  /* ANNA (Entity 21) · creeps closer once the fan has been off too long */
  (() => {
    const box = (pan) => [1318, 1175, 1047, 988].forEach((f, i) => AU.tone({ freq: f, dur: 0.5, gain: 0.025, type: 'sine', pan, delay: i * 0.22 }));
    const w = walk({ int: (e) => H.lv(e, 5.5, 2.6), can: (e) => e.st.off > H.lv(e, 26, 15), onStep: (e, n) => box(H.pan(W.nodes[n].slots[0].p)) });
    D({
      id: 'anna', name: 'Anna', ref: 'Entity 21 · Backrooms Wiki', where: 'Either door',
      desc: 'A porcelain woman in a Victorian dress. A music box plays every time she moves. She hates the hum of your desk fan.',
      how: 'Run the fan (X) now and then: once it has been off for about 20 seconds she starts walking, and while it runs she backs away. Close the door if she reaches it.',
      init(e) { w.init(e); e.st.off = 0; },
      update(e, dt, t) {
        if (H.insideTick(e, dt, inSpot(e.st.side))) return;
        if (G.fan && !G.powerOut) { e.st.off = 0; if (e.st.i > 0 && e.st.i < 4 && H.opp(e, dt, 'bk', 5)) w.back(e, 1); } else e.st.off += dt;
        if (w.step(e, dt)) doorway(e, dt, { open: H.lv(e, 4, 2), shut: 2.5 });
        H.place(e); MD.idle(e.model, t, 0.2, 3);
      },
    }, { style: 'lunge', pitch: 1.6, fx: 'giggle' }, 110);
  })();

  /* ATHENIAN DUCKS (Entity 27) · they waddle in through open doors and stay */
  D({
    id: 'ducks', name: 'Athenian Ducks', ref: 'Entity 27 · Backrooms Wiki', where: 'Either door',
    desc: 'Small white ducks in bronze helmets. One waddles up to a doorway and quacks. Leave that door open and it walks in, costs you 5% power, and pecks at your wiring (a little extra drain) until it gets bored and leaves, or you shoo it.',
    how: 'Close the door or shine your light on a quacking duck to send it off. A duck in the office walks back out by itself after about half a minute, or straight away if you hold your flashlight on it.',
    init(e) { e.pool = [e.model]; for (let i = 1; i < 3; i++) { const m = MD.build('ducks'); m.visible = false; W.scene.add(m); e.pool.push(m); } e.st.cd = H.lv(e, 28, 11) + 6; e.inn = []; e.st.at = null; },
    update(e, dt, t) {
      const free = () => e.pool.filter((m) => !e.inn.some((d) => d.m === m));
      /* only spots in front of the desk: every duck in the office can be reached with the flashlight */
      const spots = W.floorSpots.filter((p) => p.z < 0.6);
      if (e.st.at) {
        const a = e.st.at, m = free()[0], sp = W.nodes[H.doorNode(a.s)].slots[0]; a.t -= dt;
        if (m) { m.position.copy(sp.p); m.rotation.set(0, sp.rot, Math.sin(t * 9) * 0.1); m.visible = true; }
        if ((a.q -= dt) <= 0) { a.q = 1.1; quack(sideP(a.s)); }
        const lit = m && H.beam(sp.p.clone().setY(0.35), 0.6, a.s);
        if (lit) a.lit = (a.lit || 0) + dt;
        if (H.closed(a.s) || (a.lit || 0) > 0.5) { quack(sideP(a.s) * 0.6, 0.3); e.st.at = null; e.st.cd = H.lv(e, 30, 12) * U.rand(0.7, 1.3); }
        else if (a.t <= 0) {
          if (m && !P('whistle')) { e.inn.push({ m, from: sp.p.clone(), p: U.pick(spots).clone(), w: 0, ph: Math.random() * 6, hit: 0, life: U.rand(24, 38) }); G.power = Math.max(0.5, G.power - 5); G.toast('A DUCK WADDLED IN · −5% POWER', 2); }
          e.st.at = null; e.st.cd = H.lv(e, 30, 12) * U.rand(0.7, 1.3);
        }
      } else if ((e.st.cd -= dt) <= 0 && e.inn.length < 2) { e.st.at = { s: rside(), t: H.lv(e, 5, 3), q: 0 }; }
      e.inn = e.inn.filter((d) => {
        d.w = Math.min(1, d.w + dt / 2.2); /* it waddles from the doorway to its spot, where you can see it */
        const home = d.from.clone().lerp(d.p, d.w), p = home.add(V(Math.sin(t * 0.7 + d.ph) * 0.15 * d.w, 0, Math.cos(t * 0.5 + d.ph) * 0.1 * d.w));
        stand(d.m, p); d.m.rotation.z = Math.sin(t * 9 + d.ph) * 0.12; d.m.visible = true; G.drain += 0.018;
        if ((d.q = (d.q || 0) - dt) <= 0) { d.q = U.rand(4, 9); quack(p.x / 3); }
        if (H.beam(p.clone().setY(0.3), 0.6)) d.hit += dt; else d.hit = Math.max(0, d.hit - dt * 0.5);
        if (d.hit > 0.6 || (d.life -= dt) <= 0) { d.m.visible = false; quack(p.x / 3, 0.3); G.toast(d.hit > 0.6 ? 'SHOO! THE DUCK LEFT' : 'THE DUCK GOT BORED AND LEFT', 1.4); return false; }
        return true;
      });
      const door = e.st.at ? free()[0] : null;
      free().forEach((m) => { if (m !== door) m.visible = false; });
    },
    cleanup(e) { (e.pool || []).slice(1).forEach((m) => W.scene.remove(m)); },
  }, { style: 'swarm', pitch: 1.8, fx: 'squeak' }, 60);

  /* SPOKESLADY (Entity 28) · a commercial that rings in; hang up or it takes over your monitor */
  D({
    id: 'spokeslady', name: 'Spokeslady', ref: 'Entity 28 · Backrooms Wiki', where: 'Phone',
    desc: 'The Hotel commercial hostess with the frozen grin. Her jingle rings through your phone, and her ad opens on screen while it plays.',
    how: 'Press SPACE to hang up before the jingle ends. If you do not, the ad takes over your monitor for 7 seconds and everything out there gets angrier for 30.',
    init(e) { e.st.cd = H.lv(e, 42, 17) + 8; e.st.ring = 0; },
    update(e, dt, t) {
      if (!e.st.ring) { if ((e.st.cd -= dt) <= 0 && !busyPhone(e)) { e.st.ring = 1; e.st.t = H.lv(e, 9, 4.8) * (RBE.phoneK ? RBE.phoneK() : 1); e.st.j = 0; const el = UI.el('ad', 'rbAd', `<img src="${portraits.spokeslady || ''}" alt=""><div><b>THE HOTEL</b><span>Stay forever! Rooms available now.</span><em>PRESS SPACE TO HANG UP</em></div>`); el.querySelector('img').src = portraits.spokeslady || ''; } return; }
      if ((e.st.j -= dt) <= 0) { e.st.j = 1.3; jingle(); }
      if ((e.st.t -= tk(dt)) <= 0) {
        e.st.ring = 0; UI.rm('ad'); e.st.cd = H.lv(e, 42, 17) * U.rand(0.7, 1.3);
        if (RBE.canForceMon()) { G.mon.up = true; G.mon.locked = 7; AU.monitor(true); }
        boost(2, 30, null); G.toast('THE AD TOOK OVER · EVERYTHING IS ANGRIER', 2.4);
      }
    },
    onEvent(e, type) { if (type === 'phone' && e.st.ring) { e.st.ring = 0; UI.rm('ad'); e.st.cd = H.lv(e, 42, 17) * U.rand(0.7, 1.3); AU.click(0); AU.tone({ freq: 300, dur: 0.08, gain: 0.05, type: 'square' }); } },
    cleanup() { UI.rm('ad'); },
  }, { style: 'lunge', pitch: 1.5, fx: 'giggle' }, 90);

  /* CHUPAVIDAS (Entity 45) · pale ghosts at your window that pull the heat out of the room */
  D({
    id: 'chupavidas', name: 'Chupavidas', ref: 'Entity 45 · Backrooms Wiki', where: 'Window (cold)',
    desc: 'Pale hooded figures gather at your window and the room goes cold. At freezing, you have 8 seconds.',
    how: 'Keep warm while they are here: turn the fan off, shut doors, run the monitor. The more is running, the slower the cold. They leave after 20 seconds.',
    init(e) { e.st.cd = H.lv(e, 48, 20) + 12; e.st.on = 0; e.st.fz = 0; e.fr = UI.el('frost', 'rbFrost', ''); UI.vis(e.fr, false); },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; UI.vis(e.fr, false); if (e.st.fz) G.coldF = 0; e.st.fz = 0; if ((e.st.cd -= dt) <= 0 && !G.powerOut) { e.st.on = 1; e.st.t = 20; AU.whine(0.04); G.toast('IT IS GETTING COLD', 2); } return; }
      m.position.set(0.5, 0, -1.9); m.rotation.set(0, -0.2, 0); m.visible = true; MD.idle(m, t, 0.5, 8);
      const warm = (G.door.L.closed ? 0.75 : 0) + (G.door.R.closed ? 0.75 : 0) + (G.mon.up ? 0.6 : 0) + (G.flash.lit ? 0.4 : 0) + (G.fan ? -0.8 : 0);
      if (G.chill <= 0) G.temp = Math.max(0, G.temp - Math.max(0, H.lv(e, 2.0, 3.2) * (P('heater') ? 0.6 : 1) - warm) * dt);
      if (G.temp <= 0.5 && !(G.chill > 0)) e.st.fz += tk(dt); else e.st.fz = Math.max(0, e.st.fz - dt * 2); G.coldF = e.st.fz / 8;
      UI.vis(e.fr, true); e.fr.style.opacity = Math.min(1, 0.15 + (1 - G.temp / 40) * 0.4 + e.st.fz / 8);
      if (e.st.fz >= 8) { UI.vis(e.fr, false); G.kill(e); return; }
      if ((e.st.t -= dt) <= 0) { e.st.on = 0; e.st.cd = H.lv(e, 46, 20) * U.rand(0.7, 1.3); }
    },
    cleanup() { UI.rm('frost'); G.coldF = 0; },
  }, { style: 'reveal', pitch: 1.4, fx: 'whisper' }, 120);

  /* LEECH ADDERS (Entity 57) · a heat-haze snake at your door; the bite fills your eyes with color */
  (() => {
    const w = walk({ int: (e) => H.lv(e, 6, 3), silent: true });
    D({
      id: 'leechadders', name: 'Leech Adders', ref: 'Entity 57 · Backrooms Wiki', where: 'Either door',
      desc: 'A snake of heat haze that is almost invisible. Its bite turns your vision into a kaleidoscope for 12 seconds. A second bite while you are seeing colors kills.',
      how: 'Check your doorways with the flashlight: a shimmer in the beam means it is there. Light it up or shut the door. Almond water (E) cures a bite.',
      init(e) { w.init(e); e.st.bit = 0; },
      wantsWater: (e) => e.st.bit > 0,
      onWater(e) { e.st.bit = 0; RBE.kal = 0; G.toast('THE COLORS FADE', 1.6); },
      update(e, dt, t) {
        e.st.bit = Math.max(0, e.st.bit - dt); RBE.kal = Math.max(RBE.kal, e.st.bit > 0 ? 1 : 0); if (e.st.bit <= 0 && RBE.kalBy === e) RBE.kal = 0;
        const at = w.step(e, dt);
        if (at) {
          const p = doorP(e.st.side).clone().setY(0.4);
          if (H.beam(p, 0.5, e.st.side)) { e.st.lit = (e.st.lit || 0) + dt; if (e.st.lit > 0.7) { e.st.lit = 0; AU.noise({ dur: 0.4, gain: 0.08, filter: { type: 'highpass', freq: 3500 }, pan: sideP(e.st.side) }); H.walkBack(e); } }
          else if (H.closed(e.st.side)) { e.st.sh = (e.st.sh || 0) + dt; if (e.st.sh > 3) { e.st.sh = 0; H.walkBack(e); } }
          else { e.st.sh = 0; e.st.wt = (e.st.wt || 0) + tkd(dt); if (e.st.wt > H.lv(e, 9, 4.5)) { e.st.wt = 0; if (e.st.bit > 0) { G.kill(e); return; } e.st.bit = 12; RBE.kal = 1; RBE.kalBy = e; AU.tone({ freq: 2000, slide: 300, dur: 0.4, gain: 0.08, type: 'sawtooth', pan: sideP(e.st.side) }); G.toast('BITTEN · DRINK ALMOND WATER (E)', 2.4); H.walkBack(e); } }
        }
        H.place(e); e.model.visible = at && H.beam(doorP(e.st.side).clone().setY(0.4), 0.6, e.st.side);
      },
      cleanup() { RBE.kal = 0; },
    }, { style: 'rise', pitch: 1.6, fx: 'hiss' }, 110);
  })();

  /* SCRAMBY (Entity 60) · crawls closer along your walls whenever you are not looking at it */
  D({
    id: 'scramby', name: 'Scramby', ref: 'Entity 60 · Backrooms Wiki', where: 'Office walls',
    desc: 'A black stick figure built like a spider. It clings to your walls and ceiling and only moves when you are not looking, a little closer every time.',
    how: 'Keep track of it. Hold the flashlight on it to knock it back to the far wall; twice and it leaves. If it reaches the spot right above you, it drops.',
    SP: [{ p: V(-2.1, 1.75, -0.86), n: V(0, 0, 1) }, { p: V(2.15, 1.45, -0.86), n: V(0, 0, 1) }, { p: V(0.7, 2.45, -0.86), n: V(0, 0, 1) }, { p: V(-2.86, 2.2, 0.2), n: V(1, 0, 0) }, { p: V(2.86, 2.2, 0.2), n: V(-1, 0, 0) }, { p: V(-1.3, 2.66, 0.3), n: V(0, -1, 0) }, { p: V(-0.9, 2.66, 0.9), n: V(0, -1, 0) }],
    init(e) { e.st.cd = H.lv(e, 34, 12) + 8; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model, SP = this.SP;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; e.st.k = U.randi(0, 2); e.st.out = 0; e.st.hit = 0; e.st.kb = 0; AU.skitter(0, 0.2); } return; }
      const s = SP[e.st.k], p = s.p.clone().addScaledVector(s.n, 0.05);
      m.position.copy(p); H.orient(m, p, s.n.y < -0.5 ? V(0, -1, 0) : s.n, s.n.y < -0.5 ? V(0, 0, 1) : V(0, 1, 0)); m.scale.setScalar(0.8); m.visible = true; if (m.userData.anim) m.userData.anim(t, 0.3);
      const seen = !G.mon.up && H.inView(p);
      if (seen && H.beam(p, 0.45)) { e.st.hit += dt; if (e.st.hit > 0.6) { e.st.hit = 0; e.st.kb++; e.st.k = U.randi(0, 2); AU.skitter(p.x / 3, 0.3); if (e.st.kb >= 2) { e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 36, 13) * U.rand(0.7, 1.3); } } return; }
      if (seen) { e.st.out = 0; return; }
      e.st.out += tkv(dt);
      if (e.st.out > H.lv(e, 3.6, 1.8)) { e.st.out = 0; if (e.st.k >= SP.length - 1) { G.kill(e); return; } e.st.k++; AU.skitter(SP[e.st.k].p.x / 3, 0.25); }
    },
  }, { style: 'drop', pitch: 1.7, fx: 'skitter' }, 120);

  /* ELEVATORS (Entity 81) · an elevator where your window was, counting down; at the ding, wear the mask */
  D({
    id: 'elevator', name: 'The Elevators', ref: 'Entity 81 · Backrooms Wiki', where: 'Window',
    desc: 'Elevator doors replace your window, the floor dial counting down. Whatever rides it arrives at the ding, and it must not see your face.',
    how: 'Watch the floor counter. Have the mask on (W) when it reaches 0 and the doors open.',
    init(e) { e.st.cd = H.lv(e, 50, 22) + 14; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; UI.rm('floor'); if (G.busy.window || G.powerOut) return; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; G.busy.window = e; e.st.f = Math.round(H.lv(e, 7, 4)) + 0.99; e.st.open = -1; AU.tone({ freq: 60, dur: 1.5, gain: 0.08, type: 'sawtooth', filter: { freq: 200 } }); } return; }
      m.position.set(0, -0.05, -1.25); m.rotation.set(0, 0, 0); m.visible = true;
      if (e.st.open < 0) {
        const f0 = Math.floor(e.st.f); e.st.f -= tk(dt) * 0.85; const f = Math.max(0, Math.floor(e.st.f));
        if (f !== f0) AU.tone({ freq: 880, dur: 0.08, gain: 0.04, type: 'sine' });
        UI.el('floor', 'rbFloor', '').innerHTML = `<small>FLOOR</small><b>${f}</b>`;
        if (e.st.f <= 0) { e.st.open = 0.7; bell(); }
      } else {
        e.st.open -= tk(dt);
        if (e.st.open <= 0) { UI.rm('floor'); if (!(G.mask.on && G.mask.amt > 0.85)) { G.kill(e); return; } AU.tone({ freq: 70, dur: 1.2, gain: 0.08, type: 'sawtooth', filter: { freq: 220 } }); G.toast('THE DOORS SLIDE SHUT', 1.6); e.st.on = 0; G.busy.window = null; e.st.cd = H.lv(e, 48, 20) * U.rand(0.7, 1.3); }
      }
    },
    cleanup(e) { UI.rm('floor'); if (G.busy.window === e) G.busy.window = null; },
  }, { style: 'reveal', pitch: 0.9, fx: 'rumble' }, 130);

  /* HEADLESS HUNTER (Entity 102) · follows audio lures; a shut door only buys you five seconds */
  D({
    id: 'headlesshunter', name: 'Headless Hunter', ref: 'Entity 102 · Backrooms Wiki', where: 'Either door',
    desc: 'A man in a suit with no head and a bloody crowbar. It hunts by sound, so it follows your audio lures. A door shut in its face holds for 5 seconds before it pries it open.',
    how: 'Close the door when it arrives, then play an audio lure on any camera (on the monitor) to draw it away before the crowbar gets the door open.',
    init(e) { e.st.side = rside(); H.move(e, 'entry'); e.st.pry = 0; e.st.wait = 0; },
    update(e, dt, t) {
      if (H.insideTick(e, dt, inSpot(e.st.side))) return;
      const door = H.doorNode(e.st.side);
      if (G.lure && G.lure.node && e.node !== G.lure.node) { if (H.opp(e, dt, 'lu', 1.6)) { const n = H.stepToward(e.node, G.lure.node); if (n !== e.node && n !== 'ldoor' && n !== 'rdoor' && n !== 'window') { H.move(e, n); H.stepSound(e, n, 1.2); e.st.pry = 0; e.st.wait = 0; } } }
      else if (e.node !== door) { if (H.opp(e, dt, 'mv', H.lv(e, 6.5, 3))) { let n = H.stepToward(e.node, door); if (n === door && !H.doorFree(e.st.side, e)) n = e.node; if (n === e.node && n !== door) { e.st.side = rside(); n = H.stepToward(e.node, H.doorNode(e.st.side)); } if (n !== e.node && n !== 'window') { H.move(e, n); H.stepSound(e, n, 1.2); } } }
      else if (H.closed(e.st.side)) {
        e.st.wait = 0; const p0 = e.st.pry; e.st.pry += RBE.canForceMon() && !(RBE.climbOn && RBE.climbNeed()) ? tk(dt) : 0; // the crowbar waits while you can't reach the monitor to lure it
        if (Math.floor(e.st.pry * 2) !== Math.floor(p0 * 2)) { if (!snd('metal', { pan: sideP(e.st.side), gain: 0.5 })) AU.bang(sideP(e.st.side), 0.3); }
        if (e.st.pry >= 5 && !(G.door[e.st.side].jam > 0)) { e.st.pry = 0; G.door[e.st.side].jam = 3; G.door[e.st.side].closed = false; snd('break', { pan: sideP(e.st.side) }); G.toast('THE CROWBAR PRIED THE ' + SIDE[e.st.side] + ' DOOR OPEN', 2); H.enterKill(e, 2.2); }
      } else { e.st.pry = 0; e.st.wait += tkd(dt); if (e.st.wait > H.lv(e, 3.5, 1.8)) { e.st.wait = 0; H.enterKill(e, 1.0); } }
      H.place(e); MD.idle(e.model, t, 0.4, 6);
    },
  }, { style: 'lunge', pitch: 0.75, fx: 'growl' }, 160);

  /* DENTISTS (Entity 116) · chattering teeth at one door; three seconds to shut it */
  D({
    id: 'dentists', name: 'Dentists', ref: 'Entity 116 · Backrooms Wiki', where: 'Either door',
    desc: 'People grown over with gums and teeth. They wait out of sight until one lunges for a doorway, teeth chattering the whole way.',
    how: 'Listen for the chattering and shut that door within 3 seconds. It gives up once it hits the door.',
    init(e) { e.st.cd = H.lv(e, 32, 13) + 8; e.st.on = 0; },
    needDoor: (e, s) => !!e.st.on && e.st.side === s,
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { const ok = ['L', 'R'].filter(doorOk); if (!ok.length || RBE.climbNeed()) { e.st.cd = 3; return; } e.st.on = 1; e.st.side = U.pick(ok); e.st.t = H.lv(e, 3.6, 2.6) + (P('horn') ? 1 : 0) + (P('stopwatch') ? 1 : 0); e.st.c = 0; } return; }
      if ((e.st.c -= dt) <= 0) { e.st.c = 0.18; const pan = sideP(e.st.side); for (let i = 0; i < 4; i++) AU.tone({ freq: U.rand(1800, 2600), dur: 0.018, gain: 0.07, type: 'square', pan, delay: i * 0.04 }); }
      const sp = W.nodes[H.doorNode(e.st.side)].slots[0]; m.position.copy(sp.p); m.rotation.set(0, sp.rot, 0); m.visible = true; MD.walk && MD.walk(m, t, 1.6);
      if ((e.st.t -= tkd(dt)) <= 0) {
        if (H.closed(e.st.side)) { AU.bang(sideP(e.st.side), 0.6); e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 32, 12) * U.rand(0.7, 1.3); }
        else G.kill(e);
      }
    },
  }, { style: 'lunge', pitch: 1.2, fx: 'chomp' }, 120);

  /* THE ONE WITH NO MOUTH · ball.exe (Entity 136) · cheerful popups; let three stack and it takes the monitor */
  D({
    id: 'ballexe', name: 'ball.exe', ref: 'Entity 136 · Backrooms Wiki', where: 'Monitor',
    desc: 'A cheerful round assistant with no mouth that lives in screen corners. It keeps opening popups on your monitor, chiming each time, even while the monitor is down.',
    how: 'Close its popups (the ✕) before three stack up. Let three pile up and it takes over your monitor for 8 seconds.',
    MSG: ['Hi! :) I noticed you are alone.', 'Did you know? You can stay here forever!', 'Tip: The doors use power. Why not leave them open?', 'You have 1 new friend request.', 'Would you like me to turn off the lights?', 'Error: user not found. Retry?', 'I can see your office from here!'],
    init(e) { e.st.cd = H.lv(e, 16, 7) + 6; e.pops = []; e.st.n = 0; },
    update(e, dt, t) {
      if ((e.st.cd -= tkm(dt)) <= 0 && (e.pops.length < 2 || RBE.canForceMon())) {
        e.st.cd = H.lv(e, 15, 6) * U.rand(0.7, 1.3) * (P('antivirus') ? 1.4 : 1); const id = 'pop' + e.st.n++, x = U.rand(8, 62), y = U.rand(14, 58);
        const el = UI.el(id, 'rbPop', `<div class="pt"><img src="${portraits.ballexe || ''}" alt="">ball.exe<button type="button">✕</button></div><p>${esc(U.pick(this.MSG))}</p>`);
        el.style.left = 'min(' + x + '%, calc(100% - 520px))'; el.style.top = y + '%'; el.querySelector('button').onclick = () => { el.remove(); e.pops = e.pops.filter((p) => p !== el); AU.click(0); };
        e.pops.push(el); [1046, 1318].forEach((f, i) => AU.tone({ freq: f, dur: 0.12, gain: 0.04, type: 'sine', delay: i * 0.08 }));
        if (e.pops.length >= 3) { e.pops.forEach((p) => p.remove()); e.pops = []; G.mon.up = true; G.mon.locked = 8; AU.monitor(true); G.mon.stat = 1; G.toast('BALL.EXE TOOK OVER YOUR MONITOR', 2.4); }
      }
      const v = monUp(); e.pops.forEach((p) => UI.vis(p, v));
      e.model.visible = false;
    },
    cleanup(e) { (e.pops || []).forEach((p) => p.remove()); },
  }, { style: 'reveal', pitch: 2.0, fx: 'static' }, 70);

  /* SNATCHER WEEDS (Entity 143) · weeds grow over a door button; touch that door once they are grown and they take you */
  D({
    id: 'snatcher', name: 'Snatcher Weeds', ref: 'Entity 143 · Backrooms Wiki', where: 'Door buttons',
    desc: 'A crimson plant with a toothed bulb grows up beside one of your door buttons. Once it is fully grown, pressing that door feeds your hand to it.',
    how: 'Click the weeds to prune them (three cuts) before they finish growing, and do not touch that door while the bulb is open.',
    init(e) { e.st.cd = H.lv(e, 30, 12) + 8; e.st.on = 0; },
    preDoor(e, s) { if (e.st.on && e.st.side === s && e.st.g >= 1) { G.kill(e); return false; } },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; UI.rm('vine'); if ((e.st.cd -= dt) <= 0) { e.st.on = 1; e.st.side = rside(); e.st.g = 0; e.st.cut = 0; const el = UI.el('vine', 'rbVine ' + e.st.side, '<i></i><b>PRUNE</b>'); el.onclick = () => { e.st.cut++; AU.noise({ dur: 0.12, gain: 0.12, filter: { type: 'highpass', freq: 2000 } }); e.st.g = Math.max(0, e.st.g - 0.3); if (e.st.cut >= (P('shears') ? 2 : 3)) { e.st.on = 0; UI.rm('vine'); m.visible = false; e.st.cd = H.lv(e, 32, 12) * U.rand(0.7, 1.3); G.toast('PRUNED', 1.2); } }; } return; }
      const g0 = e.st.g; e.st.g = Math.min(H.doorNeeded(e.st.side, e) ? Math.max(g0, 0.95) : 1, e.st.g + tk(dt) / H.lv(e, 34, 15)); // never finishes over a door you need right now
      if (g0 < 1 && e.st.g >= 1) { G.toast('THE WEEDS HAVE GROWN OVER THE ' + SIDE[e.st.side] + ' DOOR', 2.4); AU.tone({ freq: 140, slide: 90, dur: 0.6, gain: 0.08, type: 'sawtooth', pan: sideP(e.st.side) }); }
      const s = e.st.side === 'L' ? -1 : 1, p = V(s * 2.55, 0, 0.75); m.position.copy(p); m.rotation.set(0, -s * 0.9, 0); m.scale.setScalar(0.35 + e.st.g * 0.55); m.visible = true;
      const el = document.getElementById('rbx-vine'); if (el) { el.style.setProperty('--g', e.st.g.toFixed(3)); el.classList.toggle('full', e.st.g >= 1); UI.vis(el, !G.mon.up); }
    },
    cleanup() { UI.rm('vine'); },
  }, { style: 'grab', pitch: 1.1, fx: 'chomp' }, 120);

  /* MEN IN BLACK (Entity 190) · a pair, one at each door; both doors shut for four seconds */
  D({
    id: 'mib', name: 'Men in Black', ref: 'Entity 190 · Backrooms Wiki', where: 'Both doors',
    desc: 'Shapeshifters in identical black suits and sunglasses. They come as a pair and stand in both of your doorways at once, very politely.',
    how: 'When the two "hello"s come from both sides, shut BOTH doors and hold them shut for 4 seconds.',
    needDoor: (e) => !!e.st.on,
    init(e) { e.st.cd = H.lv(e, 46, 20) + 12; e.st.on = 0; e.m2 = MD.build('mib'); e.m2.visible = false; W.scene.add(e.m2); },
    update(e, dt, t) {
      const m = e.model, m2 = e.m2;
      if (!e.st.on) { m.visible = m2.visible = false; if ((e.st.cd -= dt) <= 0) { if (!doorOk('L') || !doorOk('R') || H.doorNeeded('L', e) || H.doorNeeded('R', e) || RBE.climbNeed()) { e.st.cd = 3; return; } e.st.on = 1; e.st.t = H.lv(e, 8, 4.5) + 4; e.st.held = 0; AU.hello(-0.9, 0.3); setTimeout(() => AU.hello(0.9, 0.3), 350); } return; }
      [['L', m], ['R', m2]].forEach(([s, mm]) => { const sp = W.nodes[H.doorNode(s)].slots[0]; mm.position.copy(sp.p); mm.rotation.set(0, sp.rot, 0); mm.visible = true; MD.idle(mm, t, 0.15, s === 'L' ? 1 : 2); });
      if (G.door.L.jam > 0 || G.door.R.jam > 0) { e.st.on = 0; e.st.cd = 12; return; } // a shorted door cancels the visit
      if (H.closed('L') && H.closed('R')) { e.st.held += dt; if (e.st.held >= 4) { e.st.on = 0; m.visible = m2.visible = false; AU.steps(-0.8, 0.2, 3); AU.steps(0.8, 0.2, 3); e.st.cd = H.lv(e, 44, 18) * U.rand(0.7, 1.3); return; } }
      else e.st.held = 0;
      if ((e.st.t -= tkd(dt)) <= 0) { e.st.side = !H.closed('L') ? 'L' : 'R'; G.kill(e); }
    },
    cleanup(e) { if (e.m2) W.scene.remove(e.m2); },
  }, { style: 'lunge', pitch: 0.9, fx: 'hello' }, 150);

  /* REVIOOKS (Entity 14) · a burrower under the floor; get up on the desk before it breaks through */
  D({
    id: 'reviooks', name: 'Reviooks', ref: 'Entity 14 · Backrooms Wiki', where: 'Under the floor',
    desc: 'A blind burrower with huge digging arms. The floor rumbles for a few seconds, then it breaks through right in front of your desk.',
    how: 'When the floor shakes, press C to climb onto your desk before it breaks through. Press C again to climb down (no doors while you are up there).',
    init(e) { e.st.cd = H.lv(e, 44, 18) + 12; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { if (RBE.doorTimed(e)) { e.st.cd = 2; return; } e.st.on = 1; e.st.t = H.lv(e, 5, 3.4); rumble(e.st.t, 0.35); G.toast('THE FLOOR IS SHAKING · CLIMB THE DESK (C)', 2.4); } return; }
      if (e.st.on === 1) { G.shake = Math.max(G.shake, 0.3); if ((e.st.t -= tk(dt)) <= 0) { e.st.on = 2; e.st.t = 2.6; snd('break', { gain: 1 }); if (!RBE.climbOn) { m.position.set(0, 0, 0.6); m.visible = true; G.kill(e); return; } } return; }
      e.st.t -= dt; const k = Math.min(1, (2.6 - e.st.t) * 2); m.position.set(0, -1.2 + k * 1.1 - Math.max(0, 1 - e.st.t) * 1.2, 0.5); m.rotation.set(0, Math.PI, 0); m.visible = true;
      if (e.st.t <= 0) { e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 42, 17) * U.rand(0.7, 1.3); G.toast('IT BURROWED AWAY', 1.6); }
    },
  }, { style: 'rise', pitch: 0.55, fx: 'rumble' }, 130);

  /* MOTHER (Entity 30) · never seen, only felt: something keeps turning your head toward the window */
  D({
    id: 'mother', name: 'Mother', ref: 'Entity 30 · Backrooms Wiki', where: 'Window (your view)',
    desc: 'A soft shape of light at the window, humming the way your mother did. While she hums, your view keeps drifting toward the glass.',
    how: 'Fight the pull: keep your view off the window (or sit in the monitor) until the humming stops. Rest your eyes on her for 3 seconds and you go to her.',
    init(e) { e.st.cd = H.lv(e, 50, 22) + 14; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if (G.busy.window || G.powerOut) return; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; G.busy.window = e; e.st.t = H.lv(e, 12, 18); e.st.look = 0; e.st.h = 0; } return; }
      m.position.set(0, 0, -1.7); m.rotation.set(0, 0, 0); m.visible = true; if (m.userData.emK) m.userData.emK.value = 1.2 + Math.sin(t * 2) * 0.3;
      G.pull = H.lv(e, 0.42, 0.6);
      if ((e.st.h -= dt) <= 0) { e.st.h = 2.2; [262, 330, 294].forEach((f, i) => AU.tone({ freq: f, dur: 0.8, gain: 0.03, type: 'sine', delay: i * 0.7 })); }
      if (!G.mon.up && H.look(V(0, 1.55, -1.03), 13)) { e.st.look += tk(dt); G.fade = Math.max(G.fade || 0, e.st.look / 4); } else e.st.look = Math.max(0, e.st.look - dt * 0.5);
      if (e.st.look >= (P('shades') ? 4.5 : 3)) { G.pull = 0; G.kill(e); return; }
      if ((e.st.t -= dt) <= 0) { e.st.on = 0; G.busy.window = null; G.pull = 0; m.visible = false; e.st.cd = H.lv(e, 48, 20) * U.rand(0.7, 1.3); }
    },
    cleanup(e) { G.pull = 0; if (G.busy.window === e) G.busy.window = null; },
  }, { style: 'reveal', pitch: 0.7, fx: 'hum' }, 130);

  /* THE KING (Entity 33) · invitations to dinner, delivered to your monitor */
  D({
    id: 'king', name: 'The King', ref: 'Entity 33 · Backrooms Wiki', where: 'Monitor',
    desc: 'A crowned stone statue that sends gold-edged dinner invitations to your monitor. Accepting pays well. His other guests get hungry.',
    how: 'Answer each invitation on the monitor. ACCEPT pays cash now but everything is 2 AI angrier tonight. DECLINE costs nothing. Ignore it for 10 seconds and he takes 10% of your power.',
    init(e) { e.st.cd = H.lv(e, 55, 30) + 10; e.st.on = 0; },
    update(e, dt, t) {
      e.model.visible = false;
      if (!e.st.on) { if ((e.st.cd -= dt) <= 0) { e.st.on = 1; e.st.t = 10; const R = ENDLESS.run, pay = (40 + 10 * ((R && R.round) || 1)) * (P('kinglink') ? 2 : 1); e.st.pay = pay;
        const el = UI.el('king', 'rbKing', `<div class="crest">♛</div><b>YOU ARE INVITED</b><p>The King requests your company at dinner tonight.</p><div class="kb"><button type="button" data-k="y">ACCEPT · +$${pay}</button><button type="button" data-k="n">DECLINE</button></div><div class="kt"><i></i></div>`);
        const done = () => { e.st.on = 0; UI.rm('king'); e.st.cd = H.lv(e, 55, 28) * U.rand(0.7, 1.3); };
        el.querySelector('[data-k="y"]').onclick = () => { if (G.state !== 'playing') return; if (ENDLESS.on && ENDLESS.run) ENDLESS.run.money += pay; boost(2, 0, e); G.toast('+$' + pay + ' · THE GUESTS ARE HUNGRY (+2 AI)', 2.4); AU.chime(); done(); };
        el.querySelector('[data-k="n"]').onclick = () => { if (G.state !== 'playing') return; AU.tone({ freq: 200, dur: 0.2, gain: 0.05, type: 'triangle' }); done(); };
        bell(0); } return; }
      const el = document.getElementById('rbx-king'); UI.vis(el, monUp()); if (el) el.querySelector('.kt i').style.width = (e.st.t * 10) + '%';
      if (!monUp() && Math.floor(e.st.t) !== Math.floor(e.st.t - dt) && e.st.t < 6) AU.tone({ freq: 1568, dur: 0.1, gain: 0.02, type: 'sine' });
      if ((e.st.t -= kingCovered(el) ? 0 : tkm(dt)) <= 0) { e.st.on = 0; UI.rm('king'); G.power = Math.max(0.5, G.power - 10); G.toast('THE KING IS INSULTED · −10% POWER', 2.2); e.st.cd = H.lv(e, 55, 28) * U.rand(0.7, 1.3); }
    },
    cleanup() { UI.rm('king'); },
  }, { style: 'reveal', pitch: 0.5, fx: 'rumble' }, 90);

  // the King's clock waits while another panel (the puzzle, the hotel ad) sits on top of both of his buttons
  function kingCovered(el) {
    if (!el || !monUp() || el.hidden || el.style.display === 'none') return false;
    return [...el.querySelectorAll('[data-k]')].every((b) => { const r = b.getBoundingClientRect(); if (!r.width) return false; const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!hit && !el.contains(hit); });
  }

  /* THE MEMORY WYRM (Entity 42) · when it surfaces, every sound you make counts */
  D({
    id: 'memorywyrm', name: 'The Memory Wyrm', ref: 'Entity 42 · Backrooms Wiki', where: 'Noise',
    desc: 'A colossal blind worm that swims under the levels and hunts by sound. When it surfaces nearby, a noise meter shows up. Doors, the phone, switching things and the fan all make noise.',
    how: 'While the meter is up, keep quiet: as few toggles and camera switches as you can, fan off. Fill the meter and it surfaces under you.',
    init(e) { e.st.cd = H.lv(e, 52, 24) + 14; e.st.on = 0; e.st.n = 0; },
    onEvent(e, type) { if (!e.st.on) return; const k = P('earplugs') ? 0.6 : 1; if (type === 'noise') e.st.n += 18 * k; else if (type === 'phone') e.st.n += 14 * k; else if (type === 'camSwitch') e.st.n += 7 * k; },
    update(e, dt, t) {
      e.model.visible = false;
      if (!e.st.on) { UI.rm('wyrm'); if ((e.st.cd -= dt) <= 0) { if (RBE.maskNeed() || RBE.climbNeed() || RBE.doorTimed(e) || H.stun() || G.ents.some((x) => !x.sleep && ((x.id === 'headlesshunter' && x.st.pry > 0) || (x.id === 'puzzlemaker' && x.st.on)))) { e.st.cd = 3; return; } e.st.on = 1; e.st.t = 15; e.st.n = 0; rumble(2.4, 0.3); G.toast('SOMETHING HUGE IS LISTENING · STAY QUIET', 2.6); } return; }
      e.st.n = Math.max(0, e.st.n + ((G.fan && !G.powerOut ? 6 : 0) - 14) * dt);
      const el = UI.el('wyrm', 'rbMeter', '<small>NOISE</small><div class="mb"><b></b></div>'); el.querySelector('b').style.width = Math.min(100, e.st.n) + '%'; el.classList.toggle('hot', e.st.n > 65);
      if (e.st.n >= 100) { UI.rm('wyrm'); e.model.visible = true; G.kill(e); return; }
      if ((e.st.t -= dt) <= 0) { e.st.on = 0; UI.rm('wyrm'); e.st.cd = H.lv(e, 50, 22) * U.rand(0.7, 1.3); G.toast('IT SINKS BACK DOWN', 1.6); }
    },
    cleanup() { UI.rm('wyrm'); },
  }, { style: 'rise', pitch: 0.45, fx: 'rumble' }, 160);

  /* LIVINGSHEDS (Entity 48) · webs over your cameras and door buttons */
  D({
    id: 'livingsheds', name: 'Livingsheds', ref: 'Entity 48 · Backrooms Wiki', where: 'Cameras + door buttons',
    desc: 'The hollow shed skins of orb-weavers, still spinning. They web over a camera or a door button. A webbed door is stuck the way it is.',
    how: 'Press a webbed door three times to tear through (the third press works the door). On the monitor, click a webbed camera\'s web three times to clear it.',
    init(e) { e.st.cd = H.lv(e, 30, 12) + 8; RBE.webs = {}; },
    preDoor(e, s) { const k = 'door' + s, w = RBE.webs[k]; if (!w) return; w.n++; AU.noise({ dur: 0.15, gain: 0.08, filter: { type: 'bandpass', freq: 2500 } }); const need = P('shears') ? 2 : 3; if (w.n >= need) { delete RBE.webs[k]; G.toast('WEB TORN', 1); return; } G.toast('WEBBED · ' + (need - w.n) + ' MORE', 1); return false; },
    update(e, dt, t) {
      e.model.visible = false;
      if ((e.st.cd -= tk(dt)) <= 0) {
        e.st.cd = H.lv(e, 32, 13) * U.rand(0.7, 1.3);
        const cams = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((c) => 'cam' + c).filter((k) => !RBE.webs[k]), doors = ['L', 'R'].filter((s) => !RBE.webs['door' + s] && !H.doorNeeded(s, e)).map((s) => 'door' + s);
        if (Object.keys(RBE.webs).length < 3) { const k = U.chance(0.35) && doors.length ? U.pick(doors) : U.pick(cams); RBE.webs[k] = { n: 0 }; AU.skitter(0, 0.12); if (k.startsWith('door')) G.toast('A WEB OVER THE ' + SIDE[k[4]] + ' DOOR BUTTON', 1.8); }
      }
      Object.keys(RBE.webs).forEach((k) => { if (k.startsWith('cam')) G.camBlank[+k.slice(3)] = Math.max(G.camBlank[+k.slice(3)] || 0, 0.35); });
      const k = 'cam' + G.mon.cam, w = RBE.webs[k];
      if (monUp() && w) { const el = UI.el('web', 'rbWeb', '<b>WEBBED · CLICK TO TEAR</b>'); el.onclick = () => { const ww = RBE.webs['cam' + G.mon.cam]; if (!ww) return; ww.n++; AU.noise({ dur: 0.12, gain: 0.07, filter: { type: 'bandpass', freq: 2600 } }); if (ww.n >= (P('shears') ? 2 : 3)) { delete RBE.webs['cam' + G.mon.cam]; UI.rm('web'); } }; el.style.setProperty('--n', w.n); }
      else UI.rm('web');
      ['L', 'R'].forEach((s) => { const el = UI.el('webd' + s, 'rbWebD ' + s, '<i></i>'); UI.vis(el, !!RBE.webs['door' + s] && !G.mon.up); });
    },
    cleanup() { RBE.webs = {}; UI.rm('web'); UI.rm('webdL'); UI.rm('webdR'); },
  }, { style: 'swarm', pitch: 1.5, fx: 'skitter' }, 100);

  /* THE NUMBED MAN (Entity 50) · he feels the vibration of every door you work */
  D({
    id: 'numbed', name: 'The Numbed Man', ref: 'Entity 50 · Backrooms Wiki', where: 'Either door',
    desc: 'He tore out his eyes and burned off his skin so that he feels only vibration. Every door you open or close draws him one room closer.',
    how: 'Use your doors sparingly. When he reaches one, the only safe door move is shutting his. Anything that leaves his door open lets him in. Stay still for 10 seconds and he wanders off.',
    init(e) { e.st.side = rside(); e.st.i = 0; H.move(e, H.chain(e.st.side)[0]); e.st.still = 0; },
    onEvent(e, type, d) {
      if (type !== 'door' || e.st.inside != null) return; e.st.still = 0;
      if (e.st.i >= 4) { if (!d || d.side !== e.st.side) return; if (d.closed) { e.st.i = 2; H.move(e, H.chain(e.st.side)[2]); AU.footstep(sideP(e.st.side), 0.4, 1.4); } else H.enterKill(e, 1.2); return; }
      const ni = e.st.i + 1; if (ni === 4 && !H.doorFree(e.st.side, e)) return; e.st.i = ni; const n = H.chain(e.st.side)[ni]; H.move(e, n); H.stepSound(e, n, 1.4);
      if (ni === 4) AU.noise({ dur: 1.4, gain: 0.08, brown: true, filter: { freq: 400 }, pan: sideP(e.st.side) });
    },
    update(e, dt, t) {
      if (H.insideTick(e, dt, inSpot(e.st.side))) return;
      e.st.still += dt; if (e.st.still > 10 && e.st.i > 0) { e.st.still = 0; e.st.i = 0; e.st.side = rside(); H.move(e, H.chain(e.st.side)[0]); }
      H.place(e); MD.idle(e.model, t, 0.5, 9);
    },
  }, { style: 'lunge', pitch: 0.8, fx: 'moan' }, 140);

  /* KILLER CHRISTMAS TREES (Entity 56) · a tree appears in your office, lights on; pull the plug */
  D({
    id: 'xmastree', name: 'Killer Christmas Tree', ref: 'Entity 56 · Backrooms Wiki', where: 'Office corner',
    desc: 'A Christmas tree appears in a corner of your office, lights twinkling, a little jingle playing. Its lights run off your power. It is not a tree.',
    how: 'Find it, then click its plug on the floor beside it before the jingle ends.',
    SP: [V(-2.35, 0, -0.4), V(2.35, 0, -0.4), V(-2.4, 0, 0.9), V(2.4, 0, 0.9)],
    init(e) { e.st.cd = H.lv(e, 48, 20) + 12; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; UI.rm('plug'); if ((e.st.cd -= dt) <= 0 && !G.powerOut) { e.st.on = 1; e.st.t = H.lv(e, 26, 15); e.st.p = U.pick(this.SP); e.st.j = 0; const el = UI.el('plug', 'rbPlug', '<i></i><b>UNPLUG</b>'); el.onclick = () => { if (G.state !== 'playing') return; e.st.on = 0; UI.rm('plug'); m.visible = false; AU.zap(e.st.p.x / 3, 0.3); G.toast('UNPLUGGED', 1.2); e.st.cd = H.lv(e, 46, 18) * U.rand(0.7, 1.3); }; } return; }
      stand(m, e.st.p); m.scale.setScalar(0.85); if (m.userData.emK) m.userData.emK.value = 0.8 + ((t * 3) % 1 < 0.5 ? 0.6 : 0);
      G.drain += 0.04;
      if ((e.st.j -= dt) <= 0) { e.st.j = 1.8; [659, 659, 659, 0, 659, 659, 659, 0, 659, 784, 523, 587, 659].forEach((f, i) => f && AU.tone({ freq: f, dur: 0.12, gain: 0.025, type: 'triangle', pan: e.st.p.x / 3, delay: i * 0.13 })); }
      const sp = toScreen(e.st.p.clone().add(V(e.st.p.x > 0 ? -0.45 : 0.45, 0.05, 0.25))), el = document.getElementById('rbx-plug');
      if (el) { const ok = sp && sp.on && !G.mon.up; UI.vis(el, ok); if (ok) { el.style.left = sp.x + 'px'; el.style.top = sp.y + 'px'; } }
      if ((e.st.t -= tkv(dt)) <= 0) { UI.rm('plug'); G.kill(e); }
    },
    cleanup() { UI.rm('plug'); },
  }, { style: 'lunge', pitch: 1.3, fx: 'giggle' }, 110);

  /* THE MANGLED (Entity 63) · a call from a voice you know; do not answer */
  D({
    id: 'mangled', name: 'The Mangled', ref: 'Entity 63 · Backrooms Wiki', where: 'Phone',
    desc: 'It speaks in the voices of people you love. Your phone rings with an old bell and a caller ID you recognize.',
    how: 'Do NOT press SPACE while the old bell rings (caller ID in red). Let it ring out for about 8 seconds. The Spokeslady\'s bright jingle is the one you hang up.',
    CALLER: ['MOM', 'HOME', 'DAD', 'GRANDMA', 'YOUR SISTER', 'YOU'],
    init(e) { e.st.cd = H.lv(e, 46, 20) + 10; e.st.ring = 0; },
    update(e, dt, t) {
      e.model.visible = false;
      if (!e.st.ring) { if ((e.st.cd -= dt) <= 0) { if (busyPhone(e) || H.on('pirateclark', (x) => x.st.i >= 4)) { e.st.cd = 4; return; } e.st.ring = 1; e.st.t = 8; e.st.r = 0; UI.el('caller', 'rbCaller', `<small>INCOMING CALL</small><b>${U.pick(this.CALLER)}</b><em>DON'T ANSWER</em>`); } return; }
      if ((e.st.r -= dt) <= 0) { e.st.r = 2; ring(); RBE.after(0.42, () => G.state === 'playing' && e.st.ring && ring()); }
      if ((e.st.t -= dt) <= 0) { e.st.ring = 0; UI.rm('caller'); e.st.cd = H.lv(e, 46, 20) * U.rand(0.7, 1.3); AU.voice(0, 110, 2, 0.08, [500, 1200], 0.3); }
    },
    onEvent(e, type) { if (type === 'phone' && e.st.ring) { UI.rm('caller'); e.st.ring = 0; e.model.visible = true; G.kill(e); } },
    cleanup() { UI.rm('caller'); },
  }, { style: 'reveal', pitch: 0.6, fx: 'voice' }, 120);

  /* THE PUZZLE MAKER (Entity 64) · takes over your monitor with a memory puzzle */
  (() => {
    const COL = ['#e0323a', '#2f74e0', '#f0c020', '#2aa84a'], F = [330, 440, 554, 660];
    D({
      id: 'puzzlemaker', name: 'The Puzzle Maker', ref: 'Entity 64 · Backrooms Wiki', where: 'Monitor',
      desc: 'A jester made of old puzzle pieces with a twisting cube for a head. Now and then it locks your monitor and makes you play.',
      how: 'Watch the colors light up, then click them back in the same order. Fail and everything gets 1 AI angrier for the rest of the night. Solve it and it tops up 5% power.',
      init(e) { e.st.cd = H.lv(e, 60, 28) + 16; e.st.on = 0; },
      preMon(e) { if (e.st.on) { G.toast('THE PUZZLE IS NOT FINISHED', 1.2); return false; } },
      update(e, dt, t) {
        e.model.visible = false;
        if (!e.st.on) { if ((e.st.cd -= dt) <= 0 && RBE.canForceMon()) { e.st.on = 1; e.st.w = 2.5; G.toast('THE PUZZLE MAKER WANTS TO PLAY', 2.4); snd('spring', { gain: 0.6 }); } return; }
        if (e.st.on === 1) { if ((e.st.w -= dt) <= 0) {
          if (!RBE.canForceMon()) { e.st.w = 1; return; }
          e.st.on = 2; if (G.mask.on) G.mask.on = false; G.mon.up = true; AU.monitor(true); G.mon.locked = 99;
          const n = Math.max(2, Math.round(H.lv(e, 3, 5)) - (P('cheat') ? 1 : 0)); e.seq = Array.from({ length: n }, () => U.randi(0, 3)); e.st.k = 0; e.st.show = 0; e.st.sh = -0.6; e.st.inT = P('cheat') ? 16 : 12;
          const el = UI.el('simon', 'rbSimon', `<b>REPEAT THE PATTERN</b><div class="sg">${COL.map((c, i) => `<button type="button" data-i="${i}" style="--c:${c}"></button>`).join('')}</div><p></p>`);
          el.querySelectorAll('button').forEach((b) => (b.onclick = () => { if (e.st.on !== 3) return; const i = +b.dataset.i; AU.tone({ freq: F[i], dur: 0.2, gain: 0.07, type: 'square' }); b.classList.add('lit'); setTimeout(() => b.classList.remove('lit'), 180); if (i !== e.seq[e.st.k]) { end(e, false); return; } if (++e.st.k >= e.seq.length) end(e, true); }));
        } return; }
        const el = document.getElementById('rbx-simon'); if (!el) return; G.mon.locked = 99; UI.vis(el, G.mon.up);
        if (e.st.on === 2) { e.st.sh += dt; const i = Math.floor(e.st.sh / 0.6); el.querySelector('p').textContent = 'WATCH'; el.querySelectorAll('button').forEach((b, j) => b.classList.toggle('lit', i >= 0 && i < e.seq.length && e.seq[i] === j && e.st.sh % 0.6 < 0.42)); if (i >= 0 && i !== e.st.show && i < e.seq.length) { e.st.show = i; AU.tone({ freq: F[e.seq[i]], dur: 0.3, gain: 0.07, type: 'square' }); } if (i >= e.seq.length) { e.st.on = 3; el.querySelectorAll('button').forEach((b) => b.classList.remove('lit')); } return; }
        el.querySelector('p').textContent = 'YOUR TURN · ' + Math.ceil(e.st.inT) + 's'; if ((e.st.inT -= dt) <= 0) end(e, false);
      },
      cleanup() { UI.rm('simon'); if (G.mon) G.mon.locked = 0; },
    }, { style: 'lunge', pitch: 1.5, fx: 'giggle' }, 80);
    function end(e, ok) { e.st.on = 0; UI.rm('simon'); G.mon.locked = 0; e.st.cd = H.lv(e, 60, 26) * U.rand(0.7, 1.3); if (ok) { G.power = Math.min(G.powerMax || 100, G.power + 5); G.toast('SOLVED · +5% POWER', 1.8); AU.chime(); } else { boost(1, 0, null); G.toast('WRONG · EVERYTHING IS 1 AI ANGRIER', 2.2); AU.sting(0.2); } }
  })();

  /* CHRONO-WISPS (Entity 78) · if one reaches you, it takes time back */
  (() => {
    const w = walk({ int: (e) => H.lv(e, 6, 3), onStep: (e, n) => AU.tone({ freq: 1760, slide: 1660, dur: 0.5, gain: 0.02, type: 'sine', pan: H.pan(W.nodes[n].slots[0].p) }) });
    D({
      id: 'chronowisp', name: 'Chrono-Wisp', ref: 'Entity 78 · Backrooms Wiki', where: 'Either door',
      desc: 'A drifting glow wound with the ghost of a clock face. If one slips into your office, the clock winds back 10 minutes.',
      how: 'When one reaches a doorway, hold the flashlight on it until it scatters. A shut door makes it drift away too.',
      init(e) { w.init(e); },
      update(e, dt, t) {
        if (w.step(e, dt)) {
          const p = doorP(e.st.side).clone().setY(1.35);
          if (H.beam(p, 0.5, e.st.side)) { e.st.hit = (e.st.hit || 0) + dt; if (e.st.hit > 0.6) { e.st.hit = 0; AU.tone({ freq: 2400, slide: 600, dur: 0.4, gain: 0.04, type: 'sine' }); w.reset(e); } }
          else if (H.closed(e.st.side)) { e.st.sh = (e.st.sh || 0) + dt; if (e.st.sh > 2.5) { e.st.sh = 0; H.walkBack(e); } }
          else { e.st.sh = 0; e.st.op = (e.st.op || 0) + tkd(dt); if (e.st.op > H.lv(e, 6, 3.2)) { e.st.op = 0; const t0 = RBE.t0 != null ? RBE.t0 : 4 * HOUR; G.t = Math.max(t0, G.t - HOUR / (P('hourglass') ? 12 : 6)); G.toast('THE CLOCK WINDS BACK ' + (P('hourglass') ? 5 : 10) + ' MINUTES', 2.2); snd('tele', { gain: 0.7 }); G.flickerPulse(0.8); w.reset(e); } }
        }
        H.place(e); e.model.position.y += 0.1 + Math.sin(t * 2.3) * 0.08;
      },
    }, { style: 'reveal', pitch: 1.8, fx: 'whine' }, 90);
  })();

  /* THE SNAIL IN YELLOW (Entity 86) · a yellow snail on your screen, crawling for your cursor */
  D({
    id: 'snail', name: 'The Snail in Yellow', ref: 'Entity 86 · Backrooms Wiki', where: 'Your screen',
    desc: 'A large yellow snail that is not there, crawling across your screen toward your cursor. Everyone who sees it agrees that it is.',
    how: 'Keep your cursor away from it. If it touches the cursor you seize up for a few seconds. Almond water (E) sends it back to its corner.',
    init(e) { e.st.cd = H.lv(e, 30, 12); e.st.on = 0; },
    wantsWater: (e) => e.st.on === 1,
    onWater(e) { e.st.on = 0; UI.rm('snail'); e.st.cd = H.lv(e, 40, 18); G.toast('THE SNAIL IS GONE (FOR NOW)', 1.6); },
    update(e, dt, t) {
      e.model.visible = false;
      if (!e.st.on) { UI.rm('snail'); if ((e.st.cd -= dt) <= 0) { e.st.on = 1; const c = U.randi(0, 3); e.st.x = c % 2 ? innerWidth - 60 : 60; e.st.y = c < 2 ? 80 : innerHeight - 80; } return; }
      const el = UI.el('snail', 'rbSnail', '<svg viewBox="0 0 120 80"><ellipse cx="60" cy="72" rx="52" ry="6" fill="rgba(0,0,0,.35)"/><path d="M14 66 Q30 58 88 60 L104 66 Q60 74 14 66Z" fill="#e8c818"/><path d="M96 62 q6 -18 4 -30 M104 64 q10 -16 12 -28" stroke="#e8c818" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="100" cy="31" r="4.5" fill="#111"/><circle cx="116" cy="35" r="4.5" fill="#111"/><circle cx="52" cy="40" r="26" fill="#d8a810" stroke="#8a6a08" stroke-width="3"/><path d="M52 40 m-18 0 a18 18 0 1 1 18 18 a12 12 0 1 1 -12 -12 a6 6 0 1 1 6 6" fill="none" stroke="#8a6a08" stroke-width="3"/></svg>');
      const sp = H.lv(e, 24, 58) * (innerWidth / 1280) * (P('salt') ? 0.6 : 1), dx = G.mouse.cx - e.st.x, dy = G.mouse.cy - e.st.y, d = Math.hypot(dx, dy) || 1;
      e.st.x += (dx / d) * sp * tk(dt); e.st.y += (dy / d) * sp * tk(dt);
      el.style.left = e.st.x + 'px'; el.style.top = e.st.y + 'px'; el.style.transform = `translate(-50%,-50%) scaleX(${dx < 0 ? -1 : 1})`;
      if (d < 34 && G.paralyze <= 0) { G.paralyze = 3.5; G.toast('SEIZURE', 1.6); AU.tone({ freq: 140, dur: 1.4, gain: 0.08, type: 'sawtooth', vib: [8, 30] }); const c = U.randi(0, 3); e.st.x = c % 2 ? innerWidth - 60 : 60; e.st.y = c < 2 ? 80 : innerHeight - 80; }
    },
    cleanup() { UI.rm('snail'); },
  }, { style: 'lunge', pitch: 1.9, fx: 'squeak' }, 60);

  /* REALITY BUGS (Entity 95) · every camera switch feeds the static */
  D({
    id: 'realitybugs', name: 'Reality Bugs', ref: 'Entity 95 · Backrooms Wiki', where: 'Cameras',
    desc: 'A writhing cloud of tiny creatures that looks exactly like VHS static. Every camera switch draws more of them into the feed. At 100% the monitor shorts out.',
    how: 'Switch cameras with purpose: the static meter drains back down on its own. If it fills, the monitor dies for 8 seconds and the glare blinds you.',
    init(e) { e.st.s = 0; e.st.sh = 0; },
    preMon(e) { if (e.st.sh > 0 && !G.mon.up) { G.toast('MONITOR SHORTED · ' + Math.ceil(e.st.sh) + 's', 1.2); return false; } },
    onEvent(e, type) { if (type === 'camSwitch' && e.st.sh <= 0) e.st.s += H.lv(e, 6, 13) * (P('bugspray') ? 0.6 : 1); },
    update(e, dt, t) {
      e.model.visible = false; e.st.sh = Math.max(0, e.st.sh - dt); e.st.s = Math.max(0, e.st.s - dt * 1.7);
      if (G.mon.up) G.mon.stat = Math.max(G.mon.stat, (e.st.s / 100) * 0.7);
      const el = UI.el('bugs', 'rbBugs', '<small>STATIC</small><b>0%</b>'); UI.vis(el, monUp() || e.st.sh > 0); el.querySelector('b').textContent = e.st.sh > 0 ? 'SHORTED ' + Math.ceil(e.st.sh) + 's' : Math.floor(e.st.s) + '%'; el.classList.toggle('hot', e.st.s > 70 || e.st.sh > 0);
      if (e.st.s >= 100 && !(G.mon.locked > 0)) { e.st.s = 0; e.st.sh = 8; if (G.mon.up) { G.mon.up = false; AU.monitor(false); } G.blind = Math.max(G.blind, 2.5); AU.zap(0, 0.7); G.toast('THE MONITOR SHORTED OUT', 2); }
    },
    cleanup() { UI.rm('bugs'); },
  }, { style: 'swarm', pitch: 1.6, fx: 'static' }, 90);

  /* tgochi.exe (Entity 106) · a virtual pet on your monitor that must be fed */
  D({
    id: 'tgochi', name: 'tgochi.exe', ref: 'Entity 106 · Backrooms Wiki', where: 'Monitor',
    desc: 'A pocket virtual pet that lives on your monitor and insults you. It never dies. It just gets everything else angry when it is hungry.',
    how: 'Feed it on the monitor before its hunger bar empties (about every 35 seconds). If it starves, everything else is Awakened: AI 20 for 25 seconds.',
    SAY: ['feed me, idiot', 'u smell like carpet', 'im STARVING', 'nobody is coming for u', 'lol ur power is low', 'FOOD. NOW.'],
    init(e) {
      e.st.h = 100; e.st.say = 0;
      const el = UI.el('pet', 'rbPet', '<div class="lcd"><i class="pp"></i><span></span></div><div class="hb"><b></b></div><button type="button">FEED</button>');
      el.querySelector('button').onclick = () => { if (G.state !== 'playing') return; e.st.h = 100; [880, 1175].forEach((f, i) => AU.tone({ freq: f, dur: 0.07, gain: 0.04, type: 'square', delay: i * 0.08 })); el.querySelector('span').textContent = 'nom.'; };
      e.ui = el;
    },
    update(e, dt, t) {
      e.model.visible = false;
      e.st.h -= tkm(dt) * (100 / H.lv(e, 46, 26)) * (P('antivirus') ? 0.6 : 1);
      const el = e.ui; UI.vis(el, monUp()); el.querySelector('.hb b').style.width = Math.max(0, e.st.h) + '%'; el.classList.toggle('hot', e.st.h < 30);
      if ((e.st.say -= dt) <= 0) { e.st.say = 5; el.querySelector('span').textContent = e.st.h < 40 ? U.pick(this.SAY.slice(0, 3)) : U.pick(this.SAY); }
      if (e.st.h < 25 && Math.floor(t * 2) !== Math.floor((t - dt) * 2) && !monUp()) AU.tone({ freq: 2093, dur: 0.05, gain: 0.025, type: 'square' });
      if (e.st.h <= 0) { e.st.h = 60; awaken(25, e); G.toast('TGOCHI STARVED · EVERYTHING IS AWAKENED (AI 20)', 2.6); el.querySelector('span').textContent = 'they r AWAKE now'; e.st.say = 5; [1046, 784, 523].forEach((f, i) => AU.tone({ freq: f, dur: 0.15, gain: 0.05, type: 'square', delay: i * 0.12 })); }
    },
    cleanup() { UI.rm('pet'); },
  }, { style: 'lunge', pitch: 2.0, fx: 'squeak' }, 70);

  /* THE BONE THIEVES (Entity 121) · eyes inside its mouth at your window; keep your gaze low */
  D({
    id: 'bonethief', name: 'The Bone Thief', ref: 'Entity 121 · Backrooms Wiki', where: 'Window',
    desc: 'A huge, bumpy body with its eyes inside its mouth fills your window, blue mist curling from its vents. It takes the bones of anyone who meets its gaze.',
    how: 'Look down: keep your cursor in the bottom third of the screen (monitor down) for 4 seconds in total before it loses patience.',
    init(e) { e.st.cd = H.lv(e, 46, 20) + 14; e.st.on = 0; },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; UI.rm('low'); if (G.busy.window || G.powerOut) return; if ((e.st.cd -= dt) <= 0) { e.st.on = 1; G.busy.window = e; e.st.t = H.lv(e, 10, 6.5) + 4; e.st.low = 0; AU.noise({ dur: 2, gain: 0.08, filter: { type: 'bandpass', freq: 500 } }); G.toast('DON\'T LOOK UP', 2); } return; }
      m.position.set(0, -0.2, -2.1); m.rotation.set(0, 0, 0); m.visible = true;
      if (!G.mon.up && G.mouse.y < -0.33) e.st.low += dt;
      const el = UI.el('low', 'rbLow', '<small>EYES DOWN</small><div class="mb"><b></b></div>'); el.querySelector('b').style.width = Math.min(100, (e.st.low / 4) * 100) + '%';
      if (e.st.low >= 4) { e.st.on = 0; G.busy.window = null; UI.rm('low'); m.visible = false; e.st.cd = H.lv(e, 44, 18) * U.rand(0.7, 1.3); G.toast('IT LUMBERS AWAY', 1.6); return; }
      if ((e.st.t -= tk(dt)) <= 0) { UI.rm('low'); G.kill(e); }
    },
    cleanup(e) { UI.rm('low'); if (G.busy.window === e) G.busy.window = null; },
  }, { style: 'grab', pitch: 0.6, fx: 'moan' }, 150);

  /* THE SCARECROWS (Entity 126) · they only move while your monitor is down */
  (() => {
    const w = walk({ int: (e) => H.lv(e, 5, 2.7), can: () => !G.mon.up, onStep: (e, n) => AU.noise({ dur: 0.4, gain: 0.04, filter: { type: 'bandpass', freq: 1800 }, pan: H.pan(W.nodes[n].slots[0].p) }) });
    D({
      id: 'scarecrows', name: 'The Scarecrows', ref: 'Entity 126 · Backrooms Wiki', where: 'Either door',
      desc: 'Thin scarecrows with blank white masks. They only move while nobody is watching anything: the moment your monitor goes down, they walk.',
      how: 'Keeping the monitor up freezes them. When one reaches a door, shut it until it rustles away.',
      init(e) { w.init(e); },
      update(e, dt, t) {
        if (H.insideTick(e, dt, inSpot(e.st.side))) return;
        if (w.step(e, dt)) { if (G.mon.up) e.st.open = 0; else doorway(e, dt, { open: H.lv(e, 3.5, 1.8), shut: 2.5 }); }
        H.place(e);
      },
    }, { style: 'lunge', pitch: 1.0, fx: 'whisper' }, 120);
  })();

  /* PHOBIC CENTIPEDES (Entity 134) · they hate the heat */
  (() => {
    const w = walk({ int: (e) => H.lv(e, 5.2, 2.6), can: () => G.temp < 55, onStep: (e, n) => AU.skitter(H.pan(W.nodes[n].slots[0].p), 0.12) });
    D({
      id: 'centipede', name: 'Phobic Centipede', ref: 'Entity 134 · Backrooms Wiki', where: 'Either door',
      desc: 'Matte black and hazy, with a smiling woman\'s face for a lure. It cannot stand the heat: it only comes for you while your office is cool.',
      how: 'Let the office warm up (fan off, doors shut): above roughly 98°F it backs away. If it reaches a door, shut it.',
      init(e) { w.init(e); },
      update(e, dt, t) {
        if (H.insideTick(e, dt, inSpot(e.st.side))) return;
        if (G.temp >= 55 && e.st.i > 0 && H.opp(e, dt, 'bk', H.lv(e, 6, 9))) w.back(e, 1);
        if (w.step(e, dt)) doorway(e, dt, { open: H.lv(e, 4, 2), shut: 2.5 });
        H.place(e); if (e.model.userData.anim) e.model.userData.anim(t, 0.5);
      },
    }, { style: 'rise', pitch: 1.2, fx: 'skitter' }, 120);
  })();

  /* THE BELLHOPPER (Entity 135) · rings for a tip */
  D({
    id: 'bellhopper', name: 'The Bellhopper', ref: 'Entity 135 · Backrooms Wiki', where: 'Either door',
    desc: 'A hotel bellhop whose face never quite settles. A bell dings, and he waits in your doorway with his hand out.',
    how: 'Press T (or click TIP) to tip him from your run cash before he loses patience. Stiff him and he helps himself to an item, an almond water, or your power.',
    init(e) { e.st.cd = H.lv(e, 50, 24) + 12; e.st.on = 0; },
    tip(e) { const R = ENDLESS.on && ENDLESS.run; if (!e.st.on) return; if (R) { if (R.money < e.st.amt) { G.toast('NOT ENOUGH CASH', 1.2); return; } R.money -= e.st.amt; } /* a custom night has no wallet: the tip is on the house */ AU.chime(); G.toast('TIPPED $' + e.st.amt, 1.4); leave(e); },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; UI.rm('tip'); if ((e.st.cd -= dt) <= 0) { e.st.on = 1; e.st.side = rside(); e.st.t = 8; const R = ENDLESS.run; e.st.amt = Math.round((15 + 5 * ((R && R.round) || 1)) * (P('tipjar') ? 0.5 : 1)); bell(sideP(e.st.side)); const el = UI.el('tip', 'rbTip', `<small>THE BELLHOPPER · ${SIDE[e.st.side]} DOOR</small><button type="button">TIP $${e.st.amt} (T)</button><div class="kt"><i></i></div>`); el.querySelector('button').onclick = () => this.tip(e); } return; }
      const sp = W.nodes[H.doorNode(e.st.side)].slots[0]; m.position.copy(sp.p); m.rotation.set(0, sp.rot, 0); m.visible = true; MD.idle(m, t, 0.3, 4);
      const el = document.getElementById('rbx-tip'); if (el) el.querySelector('.kt i').style.width = (e.st.t / 8) * 100 + '%';
      if ((e.st.t -= tk(dt)) <= 0) {
        if (G.inv.length) { const i = U.randi(0, G.inv.length - 1), id = G.inv[i]; G.inv.splice(i, 1); renderInv(); G.toast('THE BELLHOPPER TOOK YOUR ' + ((CONS[id] && CONS[id].n) || 'ITEM').toUpperCase(), 2.2); }
        else if (G.water > 0) { G.water--; G.toast('THE BELLHOPPER TOOK AN ALMOND WATER', 2.2); }
        else { G.power = Math.max(0.5, G.power - 8); G.toast('THE BELLHOPPER TOOK 8% POWER', 2.2); }
        leave(e);
      }
    },
    cleanup() { UI.rm('tip'); },
  }, { style: 'lunge', pitch: 1.1, fx: 'hello' }, 70);
  function leave(e) { e.st.on = 0; UI.rm('tip'); e.model.visible = false; e.st.cd = H.lv(e, 48, 22) * U.rand(0.7, 1.3); }

  /* CUDDLEMARES (Entity 326) · a tar egg in your doorway hatches into a rushing plush horror */
  D({
    id: 'cuddlemare', name: 'Cuddlemare', ref: 'Entity 326 · Backrooms Wiki', where: 'Either door',
    desc: 'A tar egg appears in a doorway and cracks open, slowly. What hatches is a mass of stolen plush toys with crimson veins, and it rushes straight in.',
    how: 'Drink almond water (E) while the egg is there to soothe it to sleep, or shut that door before it hatches and rushes.',
    init(e) { e.st.cd = H.lv(e, 40, 18) + 10; e.st.on = 0; },
    wantsWater: (e) => e.st.on === 1,
    needDoor: (e, s) => e.st.on === 2 && e.st.side === s,
    onWater(e) { e.st.on = 0; e.model.visible = false; e.st.cd = H.lv(e, 50, 24); G.toast('IT FELL ASLEEP IN ITS SHELL', 1.8); },
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { const ok = ['L', 'R'].filter(doorOk); if (!ok.length || RBE.climbNeed()) { e.st.cd = 3; return; } e.st.on = 1; e.st.side = U.pick(ok); e.st.t = H.lv(e, 20, 10) * (P('musicbox') ? 1.4 : 1); e.st.c = 0; } return; }
      const sp = W.nodes[H.doorNode(e.st.side)].slots[0];
      if (e.st.on === 1) {
        m.position.copy(sp.p); m.rotation.set(0, sp.rot, 0); m.scale.set(0.6, 0.45 + 0.05 * Math.sin(t * 3), 0.6); m.visible = true;
        if ((e.st.c -= dt) <= 0) { e.st.c = Math.max(0.6, e.st.t / 4); if (!snd('crack', { pan: sideP(e.st.side), gain: 0.5 })) AU.noise({ dur: 0.1, gain: 0.08, filter: { type: 'highpass', freq: 2000 }, pan: sideP(e.st.side) }); }
        if (!doorOk(e.st.side) && e.st.t < 2.5) e.st.t = 2.5; // never hatches into a door you can't shut
        if ((e.st.t -= tk(dt)) <= 0) { e.st.on = 2; e.st.r = 2.2 + (P('stopwatch') ? 1 : 0); m.scale.setScalar(1); snd('slime', { pan: sideP(e.st.side) }); AU.run(sideP(e.st.side), 0.8, 10); G.toast('IT HATCHED', 1.4); }
        return;
      }
      m.position.copy(sp.p); m.rotation.set(0, sp.rot, 0); m.visible = true;
      if ((e.st.r -= tkd(dt)) <= 0) { if (H.closed(e.st.side)) { AU.bang(sideP(e.st.side), 0.8); e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 40, 18) * U.rand(0.7, 1.3); } else G.kill(e); }
    },
  }, { style: 'lunge', pitch: 1.3, fx: 'splash' }, 130);

  /* FROST BOARS (Entity 456) · they charge your doors; heat keeps them away; up on the desk if they break in */
  D({
    id: 'frostboars', name: 'Frost Boar', ref: 'Entity 456 · Backrooms Wiki', where: 'Either door',
    desc: 'Shaggy white boars with red eyes and tusks like a small elephant\'s. They charge your doors and dent them. Three dents and the door gives way.',
    how: 'Shut the door it is charging (you will hear the hooves). Above about 100°F they will not come. If one breaks in, climb the desk (C) right away.',
    init(e) { e.st.cd = H.lv(e, 38, 16) + 10; e.st.on = 0; const hp = P('frames') ? 4 : 3; e.hp = { L: hp, R: hp }; },
    needDoor: (e, s) => e.st.on === 1 && e.st.side === s,
    update(e, dt, t) {
      const m = e.model;
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { const ok = ['L', 'R'].filter(doorOk); if (!ok.length || RBE.climbNeed() || G.ents.some((x) => x.id === 'reviooks' && x.st.on)) { e.st.cd = 3; return; } if (G.temp >= 60) { e.st.cd = 10; AU.tone({ freq: 140, slide: 90, dur: 0.4, gain: 0.05, type: 'sawtooth' }); return; } e.st.on = 1; e.st.side = U.pick(ok); e.st.t = H.lv(e, 3.2, 2.2) + (P('stopwatch') ? 1 : 0); AU.run(sideP(e.st.side), 0.9, 14); if (!snd('roar', { pan: sideP(e.st.side), gain: 0.7 })) AU.growl(sideP(e.st.side), 0.3); } return; }
      const s = e.st.side;
      if (e.st.on === 1) {
        if ((e.st.t -= tkd(dt)) > 0) return;
        if (H.closed(s)) { e.hp[s]--; AU.bang(sideP(s), 1); snd('metal', { pan: sideP(s), gain: 1 }); G.shake = 0.5;
          if (e.hp[s] > 0 || H.doorNeeded(s, e)) { e.hp[s] = Math.max(1, e.hp[s]); G.toast(SIDE[s] + ' DOOR DENTED · ' + e.hp[s] + ' LEFT', 1.8); e.st.on = 0; e.st.cd = H.lv(e, 36, 15) * U.rand(0.7, 1.3); return; }
          G.door[s].jam = 6; G.door[s].closed = false; e.hp[s] = P('frames') ? 4 : 3; G.toast('THE ' + SIDE[s] + ' DOOR GAVE WAY', 1.6);
        }
        e.st.on = 2; e.st.t = 2.2; G.toast('IT\'S INSIDE · CLIMB THE DESK (C)', 2); return;
      }
      if (e.st.on === 2) { const p = W.spots[inSpot(s)]; m.position.copy(p.p); m.rotation.set(0, p.rot, 0); m.visible = true; if ((e.st.t -= tk(dt)) <= 0) { if (!RBE.climbOn) { G.kill(e); return; } e.st.on = 3; e.st.t = 3; } return; }
      const k = 3 - e.st.t; m.position.set(Math.sin(k * 2.2) * 1.6, 0, 0.3 + Math.cos(k * 2.2) * 0.4); m.rotation.y = k * 2.2 + Math.PI / 2; if (RBE.climbOn) G.shake = 0.25;
      if (!RBE.climbOn && e.st.t < 2.6) { G.kill(e); return; }
      if ((e.st.t -= dt) <= 0) { e.st.on = 0; m.visible = false; e.st.cd = H.lv(e, 36, 15) * U.rand(0.7, 1.3); G.toast('IT TROTTED BACK OUT', 1.4); }
    },
  }, { style: 'lunge', pitch: 0.8, fx: 'growl' }, 140);

  /* JUNKHUNKS (Entity 776) · three revs, then the charge */
  D({
    id: 'junkhunk', name: 'Junkhunk', ref: 'Entity 776 · Backrooms Wiki', where: 'Either door',
    desc: 'A rusted-out sedan on flat tires with one live headlight and a saw bolted to the hood. It revs three times at the end of a hall, then charges a door.',
    how: 'Count the revs. Shut the door after the third, while it charges. Shut it too early and it just revs again.',
    init(e) { e.st.cd = H.lv(e, 40, 17) + 10; e.st.on = 0; },
    needDoor: (e, s) => e.st.on === 2 && e.st.side === s,
    update(e, dt, t) {
      const m = e.model, s = e.st.side, L = s && W.lights[s === 'L' ? 'hallL' : 'hallR'];
      if (!e.st.on) { m.visible = false; if ((e.st.cd -= dt) <= 0) { const ok = ['L', 'R'].filter(doorOk); if (!ok.length || RBE.climbNeed()) { e.st.cd = 3; return; } e.st.on = 1; e.st.side = U.pick(ok); e.st.rev = 0; e.st.rt = 0.6; e.st.re = 0; } return; }
      if (e.st.on === 1) {
        if (H.closed(s) && e.st.rev > 0) { e.st.rev = 0; e.st.re++; if (e.st.re >= 3) { e.st.on = 0; e.st.cd = H.lv(e, 40, 17) * U.rand(0.7, 1.3); if (L) L.intensity = 0; return; } }
        if (!doorOk(s)) e.st.rt = Math.max(e.st.rt, 1.2); // idles while its door is shorted, webbed or mimicked, so it never charges a door you can't shut
        if ((e.st.rt -= tk(dt)) <= 0) { e.st.rev++; e.st.rt = 1.5; const pan = sideP(s); AU.tone({ freq: 60, slide: 140, dur: 0.9, gain: 0.12, type: 'sawtooth', filter: { freq: 500 }, pan }); snd('machine', { pan, gain: 0.6 }); if (L) { L.color.setHex(0xfff0c0); L.intensity = 0.9; }
          if (e.st.rev >= (P('horn') ? 5 : 4)) { e.st.on = 2; e.st.t = H.lv(e, 1.6, 1.2) + (P('stopwatch') ? 1 : 0); AU.run(pan, 1, 8); } }
        else if (L) L.intensity = Math.max(0, L.intensity - dt * 0.8);
        return;
      }
      if (L) L.intensity = 1.2; const sp = W.nodes[H.doorNode(s)].slots[0];
      if ((e.st.t -= tkd(dt)) <= 0) {
        if (L) L.intensity = 0;
        if (H.closed(s)) { snd('metal', { pan: sideP(s), gain: 1 }); AU.bang(sideP(s), 1); G.shake = 0.6; if (!H.doorNeeded(s, e)) G.door[s].jam = 3; e.st.on = 0; e.st.cd = H.lv(e, 40, 17) * U.rand(0.7, 1.3); }
        else { m.position.copy(sp.p); m.rotation.set(0, sp.rot, 0); m.visible = true; G.kill(e); }
      }
    },
    cleanup() { ['hallL', 'hallR'].forEach((k) => W.lights[k] && (W.lights[k].intensity = 0)); },
  }, { style: 'lunge', pitch: 0.6, fx: 'run' }, 150);

  /* SUNKY · sits in the corner of your screen with his cereal; hold on him or he spills his milk on your power.
     Art: the "Sunky eating cereal" image of the Sunky.MPEG fan character (via Imgflip), mirrored so he faces into the screen. */
  D({
    id: 'sunky', name: 'Sunky', ref: 'Sunky.MPEG · fan character', where: 'Your screen',
    desc: 'He just shows up in the corner of your screen with a bowl of cereal, above everything else. He would like some attention.',
    how: 'Press and hold on him until his meter fills (5 seconds of holding) before his timer runs out. Ignore him and he spills his milk on your power: it drains 3× as fast for the rest of the night.',
    init(e) { e.st.cd = H.lv(e, 55, 24) * U.rand(0.8, 1.2) + 8; e.st.on = 0; e.st.spilt = false; },
    update(e, dt, t) {
      e.model.visible = false;
      if (!e.st.on) { if ((e.st.cd -= dt) <= 0) sunkyIn(e); return; }
      const S = e.sk; if (!S) return;
      if (S.hold) { e.st.h += dt * (P('cereal') ? 2 : 1); if ((e.st.cr -= dt) <= 0) { e.st.cr = 0.45; snd('eat', { gain: 0.35, rate: 1.2 }); } }
      e.st.t -= tk(dt);
      S.el.querySelector('.bar b').style.width = Math.min(100, (e.st.h / 5) * 100) + '%';
      S.el.querySelector('.tl i').style.width = Math.max(0, (e.st.t / e.st.T) * 100) + '%';
      S.el.classList.toggle('held', !!S.hold); S.el.classList.toggle('late', e.st.t < e.st.T * 0.3);
      if (e.st.h >= 5) sunkyOut(e, true); else if (e.st.t <= 0) sunkyOut(e, false);
    },
    cleanup(e) { const el = document.getElementById('rbSunky'); if (el) el.remove(); const mk = document.getElementById('rbMilk'); if (mk) mk.remove(); clearInterval(e._skw); },
  }, { style: 'reveal', pitch: 1.4, fx: 'none' }, 80);
  function sunkyIn(e) {
    e.st.on = 1; e.st.h = 0; e.st.T = e.st.t = H.lv(e, 15, 8) * 1.3; /* 19.5 s at AI 1 down to 10.4 s at AI 20 */ e.st.cr = 0;
    let el = document.getElementById('rbSunky'); if (el) el.remove();
    el = document.createElement('div'); el.id = 'rbSunky';
    el.innerHTML = '<div class="sm"><div class="lbl">HOLD ON SUNKY</div><div class="bar"><b></b></div><div class="tl"><i></i></div></div><img src="rb/sunky.png" alt="Sunky eating cereal" draggable="false">';
    document.body.appendChild(el);
    const S = (e.sk = { el, hold: false }), img = el.querySelector('img');
    const down = (ev) => { if (G.state !== 'playing') return; ev.preventDefault(); ev.stopPropagation(); S.hold = true; try { img.setPointerCapture(ev.pointerId); } catch (x) { /* older browsers */ } };
    const up = () => { S.hold = false; };
    img.addEventListener('pointerdown', down); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach((k) => img.addEventListener(k, up)); img.addEventListener('contextmenu', (ev) => ev.preventDefault());
    el.addEventListener('click', (ev) => ev.stopPropagation());
    clearInterval(e._skw); e._skw = setInterval(() => { const live = G.state === 'playing' || G.state === 'paused'; el.style.visibility = live ? '' : 'hidden'; if (!document.body.contains(el)) clearInterval(e._skw); }, 200);
    AU.tone({ freq: 523, slide: 784, dur: 0.18, gain: 0.05, type: 'triangle' }); snd('eat', { gain: 0.5 });
  }
  function sunkyOut(e, ok) {
    const S = e.sk; e.st.on = 0; e.sk = null; e.st.cd = H.lv(e, 60, 26) * U.rand(0.7, 1.3); if (!S) return;
    S.el.classList.add(ok ? 'bye' : 'spill'); setTimeout(() => S.el.remove(), 900); clearInterval(e._skw);
    if (ok) { statUp('sunky'); if (typeof ACH !== 'undefined' && typeof RB !== 'undefined' && RB.stats().sunky >= 10) ACH.give('rbsunky'); G.toast('SUNKY IS HAPPY', 1.4); [784, 1046].forEach((f, i) => AU.tone({ freq: f, dur: 0.12, gain: 0.04, type: 'triangle', delay: i * 0.1 })); return; }
    snd('splash', { gain: 0.9 }); if (!e.st.spilt) { e.st.spilt = true; G.modPow = (G.modPow || 1) * 3; } G.toast('SUNKY SPILLED MILK ON YOUR POWER · 3× DRAIN', 2.6);
    const pw = document.getElementById('hPow'); if (pw && !document.getElementById('rbMilk')) { const r = pw.getBoundingClientRect(), mk = document.createElement('div'); mk.id = 'rbMilk'; mk.style.left = (r.left - 10) + 'px'; mk.style.top = (r.top - 8) + 'px'; mk.style.width = (r.width + 40) + 'px'; mk.style.height = (r.height + 26) + 'px'; document.body.appendChild(mk); }
  }

  /* ================================================================ hooks into the office */
  RBE.live = () => RBE.on && G.state === 'playing';
  RBE.toggleClimb = () => { if (G.state !== 'playing' || G.paralyze > 0) return; RBE.climbOn = !RBE.climbOn; AU.footstep(0, 0.5, 1.4); if (!snd('wood', { gain: 0.5 })) AU.tone({ freq: 160, dur: 0.1, gain: 0.05 }); G.toast(RBE.climbOn ? 'ON THE DESK · C TO CLIMB DOWN' : 'BACK IN YOUR CHAIR', 1.4); };
  const td0 = toggleDoor; toggleDoor = function (s) { // eslint-disable-line no-global-assign
    if (RBE.live()) {
      if (RBE.climbOn) { G.toast("YOU'RE ON THE DESK · PRESS C", 1.2); return; }
      for (const e of G.ents) if (!e.sleep && e.def.preDoor && e.def.preDoor(e, s) === false) return;
      if (G.state !== 'playing') return;
    }
    return td0.apply(this, arguments);
  };
  const tm0 = toggleMonitor; toggleMonitor = function () { // eslint-disable-line no-global-assign
    if (RBE.live()) for (const e of G.ents) if (!e.sleep && e.def.preMon && e.def.preMon(e) === false) return;
    return tm0.apply(this, arguments);
  };
  const act0 = act; act = function (k) { // eslint-disable-line no-global-assign
    if (RBE.live()) {
      if (k === 'c') { RBE.toggleClimb(); return; }
      if (k === 't') { const b = G.ents.find((x) => x.id === 'bellhopper' && x.st.on); if (b) b.def.tip(b); return; }
    }
    return act0.apply(this, arguments);
  };
  const step0 = step; step = function (dt, t) { // eslint-disable-line no-global-assign
    const r = step0.apply(this, arguments);
    if (RBE.on && G.state === 'playing') { RBE.clock += dt || 0; if (RBE.tq.length) { const due = RBE.tq.filter((q) => q.at <= RBE.clock); RBE.tq = RBE.tq.filter((q) => q.at > RBE.clock); due.forEach((q) => { try { q.fn(); } catch (err) { console.error(err); } }); } }
    if (RBE.on) {
      if (G.state !== 'playing' && G.state !== 'paused') RBE.climbOn = false;
      RBE.cy = U.damp(RBE.cy, RBE.climbOn ? 0.42 : 0, 8, dt || 0.016);
      if (RBE.cy > 0.002 && W.camera) { W.camera.position.y += RBE.cy; W.camera.position.z -= RBE.cy * 0.35; W.camera.updateMatrixWorld(); }
      const gl = document.getElementById('gl'); if (gl) { const k = RBE.kal > 0 && G.state === 'playing'; if (k) gl.style.filter = `hue-rotate(${(t * 140) % 360}deg) saturate(2.6) contrast(1.15)`; else if (gl.style.filter) gl.style.filter = ''; }
    }
    return r;
  };
  const uw0 = useWater; useWater = function () { // eslint-disable-line no-global-assign
    const want = RBE.live() ? G.ents.filter((x) => !x.sleep && x.def.rb && x.def.wantsWater && x.def.wantsWater(x)) : [];
    const r = uw0.apply(this, arguments);
    if (want.length > 1 && !want[0].def.wantsWater(want[0])) want.slice(1).forEach((x) => { if (x.def.wantsWater(x)) x.def.onWater(x); });
    return r;
  };
  const dn0 = H.doorNeeded; H.doorNeeded = (side, e) => dn0(side, e) || (RBE.on && G.ents.some((x) => x !== e && !x.sleep && x.def.needDoor && x.def.needDoor(x, side)));
  Object.assign(H.NEEDLIGHT, { hazmatheadless: (x) => !!x.st.on, furniturecrab: (x) => !!x.st.on, greenlight: (x) => !!x.st.on, redhead: (x) => !!x.st.on, scramby: (x) => !!x.st.on });
  Object.assign(H.NEEDHANDS, H.NEEDLIGHT, { hazmat: (x) => x.st.gas >= 0, hazmatheadless: (x) => !!x.st.on, spokeslady: (x) => !!x.st.ring, elevator: (x) => !!x.st.on, mother: (x) => !!x.st.on, xmastree: (x) => !!x.st.on, puzzlemaker: (x) => !!x.st.on, bonethief: (x) => !!x.st.on, reviooks: (x) => !!x.st.on, frostboars: (x) => x.st.on >= 2, sunky: (x) => !!x.st.on, snatcher: (x) => !!x.st.on && x.st.g > 0.7 });
  RBE.reset = () => { RBE.tq = []; RBE.climbOn = false; RBE.cy = 0; RBE.kal = 0; RBE.webs = {}; UI.clear(); const gl = document.getElementById('gl'); if (gl) gl.style.filter = ''; ['rbSunky', 'rbMilk'].forEach((id) => { const x = document.getElementById(id); if (x) x.remove(); }); };

  /* ================================================================ styles */
  const css = document.createElement('style');
  css.textContent = `
#rbL{position:absolute;inset:0;pointer-events:none;z-index:7;font-family:var(--osd,monospace)}
#rbL .rbx{position:absolute;pointer-events:auto;color:#f2ead0}
#rbL button{font-family:inherit;cursor:pointer}
.rbRec{right:3%;top:max(13%,160px);width:230px;background:rgba(10,6,6,.88);border:2px solid #5a1a1a;padding:8px 10px;box-shadow:0 0 18px rgba(255,40,40,.25)}
.rbRec .rh{font-size:18px;letter-spacing:3px;color:#ff5a5a;display:flex;align-items:center;gap:8px}.rbRec .rh i{width:11px;height:11px;border-radius:50%;background:#ff2a2a;animation:rbBlink 1s steps(2) infinite}
.rbRec .rbar{height:8px;background:#2a1010;margin:7px 0 4px}.rbRec .rbar b{display:block;height:100%;background:linear-gradient(90deg,#ff9a3a,#ff2a2a)}.rbRec .rp{font-size:13px;letter-spacing:1px;opacity:.85}
.rbRec button{margin-top:7px;width:100%;font-size:18px;padding:5px;background:#3a0c0c;color:#fff;border:1px solid #ff5a5a}.rbRec button:disabled{opacity:.5;cursor:default}.rbRec.hot{animation:rbPulse .6s infinite alternate}
.rbGas{inset:0;pointer-events:none!important;background:radial-gradient(ellipse at 50% 60%,rgba(120,200,60,.15),rgba(90,160,40,.75));mix-blend-mode:multiply}
.rbBurn{left:50%;bottom:16%;transform:translateX(-50%);text-align:center;background:rgba(20,6,4,.9);border:2px solid #b0301a;padding:8px 14px}.rbBurn b{display:block;font-size:15px;letter-spacing:2px;color:#ff8a6a;margin-bottom:6px}.rbBurn button{font-size:20px;padding:6px 16px;background:#7a1a0a;color:#fff;border:1px solid #ffb08a}
.rbAd{left:50%;top:12%;transform:translateX(-50%);display:flex;gap:12px;align-items:center;background:linear-gradient(#fff6e0,#f0d8a0);color:#5a1010!important;border:4px solid #c81a2a;padding:8px 14px 8px 8px;box-shadow:0 10px 40px rgba(0,0,0,.6);animation:rbWob .5s ease-in-out infinite alternate}
.rbAd img{width:84px;height:84px;border-radius:6px;object-fit:cover}.rbAd b{display:block;font-size:30px;letter-spacing:3px;color:#c81a2a}.rbAd span{display:block;font-family:var(--doc,serif);font-size:14px}.rbAd em{display:block;font-style:normal;font-size:16px;margin-top:4px;color:#1a1a1a;animation:rbBlink .8s steps(2) infinite}
.rbFrost{inset:0;pointer-events:none!important;background:radial-gradient(ellipse at 50% 50%,rgba(200,235,255,0) 35%,rgba(200,235,255,.85));box-shadow:inset 0 0 120px rgba(180,220,255,.9)}
.rbFloor{left:50%;top:6%;transform:translateX(-50%);text-align:center;background:#1a140a;border:3px solid #b08a3a;border-radius:60px 60px 8px 8px;padding:6px 26px 4px;color:#ffb040!important;box-shadow:0 0 30px rgba(255,160,40,.35)}.rbFloor small{display:block;font-size:13px;letter-spacing:4px}.rbFloor b{font-size:54px;line-height:1;text-shadow:0 0 12px #ff9a20}
.rbPop{width:250px;background:#eef2f8;color:#14243a!important;border:2px solid #4a7ab8;box-shadow:6px 8px 0 rgba(0,0,0,.45);font-family:Tahoma,Verdana,sans-serif}.rbPop .pt{display:flex;align-items:center;gap:6px;background:linear-gradient(#5a92e0,#2a62b0);color:#fff;font-size:13px;padding:3px 4px}.rbPop .pt img{width:18px;height:18px;border-radius:50%}.rbPop .pt button{margin-left:auto;width:22px;height:20px;background:#d8402a;color:#fff;border:1px solid #fff;font-size:12px;line-height:1;padding:0}.rbPop p{margin:0;padding:10px 10px 12px;font-size:13px}
.rbVine{bottom:32px;width:150px;height:calc(60px + var(--g,0)*190px);background:linear-gradient(0deg,rgba(90,6,20,.95),rgba(150,16,34,.85) 70%,rgba(150,16,34,0));clip-path:polygon(10% 100%,0 60%,15% 40%,8% 15%,25% 0,40% 22%,55% 5%,62% 30%,80% 12%,90% 40%,100% 55%,92% 100%);display:grid;place-items:end center;padding-bottom:10px;cursor:pointer}
.rbVine.L{left:2%}.rbVine.R{right:2%}.rbVine b{font-size:16px;letter-spacing:2px;color:#ffd0d0;background:rgba(0,0,0,.45);padding:2px 8px}.rbVine.full{animation:rbPulse .5s infinite alternate}
.rbKing{left:50%;top:18%;transform:translateX(-50%);width:300px;text-align:center;background:linear-gradient(#2a1a08,#140c04);border:3px double #e0b440;padding:12px 14px;box-shadow:0 0 40px rgba(224,180,64,.35)}.rbKing .crest{font-size:40px;color:#e0b440;line-height:1}.rbKing b{display:block;font-size:24px;letter-spacing:3px;color:#ffd870}.rbKing p{font-family:var(--doc,serif);font-size:13px;margin:6px 0 10px}
.rbKing .kb{display:flex;gap:8px}.rbKing button{flex:1;font-size:16px;padding:6px;background:#3a2a10;color:#ffe8a0;border:1px solid #e0b440}.rbKing .kt,.rbTip .kt{height:4px;background:#3a2a10;margin-top:8px}.rbKing .kt i,.rbTip .kt i{display:block;height:100%;background:#e0b440}
.rbMeter,.rbLow,.rbBugs{left:50%;top:9%;transform:translateX(-50%);width:280px;text-align:center;background:rgba(8,8,10,.85);border:1px solid #6a6a70;padding:6px 10px}.rbMeter small,.rbLow small,.rbBugs small{font-size:13px;letter-spacing:4px;opacity:.8}.rbMeter .mb,.rbLow .mb{height:10px;background:#222;margin-top:5px}.rbMeter .mb b{display:block;height:100%;background:linear-gradient(90deg,#8ad0ff,#ff4a3a)}.rbMeter.hot,.rbBugs.hot{border-color:#ff4a3a;animation:rbPulse .4s infinite alternate}
.rbLow{top:auto;bottom:8%}.rbLow .mb b{display:block;height:100%;background:#7ab8ff}.rbBugs{left:auto;right:3%;top:auto;bottom:16%;width:auto}.rbBugs b{font-size:22px;margin-left:8px}
.rbWeb{inset:9% 6% 14%;cursor:pointer;background:repeating-conic-gradient(from 0deg at 50% 45%,rgba(240,240,240,.0) 0 7deg,rgba(240,240,240,.38) 7deg 8deg),repeating-radial-gradient(circle at 50% 45%,rgba(240,240,240,0) 0 26px,rgba(240,240,240,.35) 27px 28px);opacity:calc(1 - var(--n,0)*.28);display:grid;place-items:center}.rbWeb b{background:rgba(0,0,0,.6);padding:4px 10px;font-size:18px;letter-spacing:2px}
.rbWebD{bottom:4%;width:160px;height:160px;pointer-events:none!important;background:repeating-conic-gradient(from 0deg at 50% 100%,rgba(240,240,240,0) 0 9deg,rgba(240,240,240,.45) 9deg 10deg),repeating-radial-gradient(circle at 50% 100%,rgba(240,240,240,0) 0 22px,rgba(240,240,240,.4) 23px 24px)}.rbWebD.L{left:1%}.rbWebD.R{right:1%}
.rbPlug{transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:2px;cursor:pointer}.rbPlug i{width:34px;height:26px;background:linear-gradient(#f4f0e8,#c8c0b0);border-radius:5px;border:2px solid #2a2a2a;position:relative;box-shadow:0 0 14px rgba(255,220,120,.7)}.rbPlug i::before,.rbPlug i::after{content:'';position:absolute;top:-10px;width:5px;height:11px;background:#c8a040;left:8px}.rbPlug i::after{left:19px}.rbPlug b{font-size:13px;letter-spacing:2px;background:rgba(0,0,0,.65);padding:1px 6px;animation:rbBlink 1s steps(2) infinite}
.rbCaller{left:50%;bottom:20%;transform:translateX(-50%);text-align:center;background:rgba(30,4,4,.9);border:2px solid #ff3a2a;padding:8px 24px;animation:rbShake .12s infinite}.rbCaller small{font-size:13px;letter-spacing:3px}.rbCaller b{display:block;font-size:36px;color:#ff5a4a;letter-spacing:4px}.rbCaller em{font-style:normal;font-size:14px;letter-spacing:2px;opacity:.8}
.rbSimon{left:50%;top:50%;transform:translate(-50%,-50%);text-align:center;background:rgba(14,6,24,.94);border:3px solid #8a5ad0;padding:14px 18px}.rbSimon b{font-size:22px;letter-spacing:3px;color:#d8b8ff}.rbSimon .sg{display:grid;grid-template-columns:repeat(2,90px);gap:10px;margin:12px auto}.rbSimon .sg button{height:90px;border:3px solid #0008;background:var(--c);opacity:.4;border-radius:10px}.rbSimon .sg button.lit{opacity:1;box-shadow:0 0 26px var(--c)}.rbSimon p{margin:0;font-size:16px;letter-spacing:2px}
.rbSnail{width:120px;height:80px;pointer-events:none!important;filter:drop-shadow(0 0 8px rgba(255,230,60,.5))}.rbSnail svg{width:100%;height:100%}
.rbPet{right:max(34px,env(safe-area-inset-right,0px));bottom:calc(34px + env(safe-area-inset-bottom,0px));width:200px;background:#f07ab0;border-radius:50% 50% 46% 46%/58% 58% 42% 42%;padding:26px 22px 16px;border:3px solid #a03a70;text-align:center}.rbPet .lcd{background:#9ab888;border:3px solid #5a6a50;border-radius:6px;height:72px;display:flex;flex-direction:column;align-items:center;justify-content:center;color:#1a2418!important}.rbPet .lcd span{font-size:12px;font-family:monospace;color:#1a2418}
.rbPet .pp{width:26px;height:20px;background:#1a2418;border-radius:50% 50% 40% 40%;position:relative;animation:rbHop .6s steps(2) infinite}.rbPet .pp::after{content:'';position:absolute;left:9px;top:5px;width:8px;height:8px;background:#9ab888;border-radius:50%}.rbPet .hb{height:7px;background:#5a1a3a;margin:8px 0 6px}.rbPet .hb b{display:block;height:100%;background:#ffe0f0}.rbPet button{font-size:18px;padding:3px 18px;background:#fff;color:#a03a70;border:2px solid #a03a70;border-radius:14px}#rbL:has(.rbPet:not([style*="none"])) .rbBugs{bottom:calc(250px + env(safe-area-inset-bottom,0px))}@media (max-width:720px){.rbPet{width:150px;padding:18px 14px 10px}.rbPet .lcd{height:54px}}
.rbPet.hot{animation:rbShake .15s infinite}
.rbTip{left:50%;bottom:22%;transform:translateX(-50%);text-align:center;background:rgba(40,6,10,.9);border:2px solid #d8b040;padding:8px 14px}.rbTip small{display:block;font-size:13px;letter-spacing:2px;margin-bottom:5px}.rbTip button{font-size:20px;padding:5px 18px;background:#a81a22;color:#ffe8a0;border:1px solid #ffd870}
#rbSunky{position:fixed;left:max(8px,env(safe-area-inset-left,0px));bottom:max(6px,env(safe-area-inset-bottom,0px));z-index:2147483000;width:min(25vh,230px);user-select:none;-webkit-user-select:none;touch-action:none;animation:rbSkIn .7s cubic-bezier(.2,1.5,.4,1) both;font-family:var(--osd,monospace)}
#rbSunky img{display:block;width:100%;transform:scaleX(-1);transform-origin:50% 100%;cursor:pointer;-webkit-user-drag:none;filter:drop-shadow(0 6px 10px rgba(0,0,0,.6));animation:rbChew 1.1s ease-in-out infinite}
#rbSunky.held img{animation:rbChew .35s ease-in-out infinite;filter:drop-shadow(0 0 14px rgba(120,190,255,.9))}
#rbSunky .sm{position:absolute;left:6%;right:6%;bottom:100%;margin-bottom:6px;background:rgba(6,10,26,.88);border:2px solid #4a8ae8;border-radius:8px;padding:5px 7px;text-align:center}#rbSunky .lbl{font-size:13px;letter-spacing:2px;color:#cfe2ff}#rbSunky .bar{height:10px;background:#16224a;border-radius:5px;margin-top:4px;overflow:hidden}#rbSunky .bar b{display:block;height:100%;width:0;background:linear-gradient(90deg,#5ab0ff,#c8f0ff)}
#rbSunky .tl{height:4px;background:#331a1a;margin-top:4px}#rbSunky .tl i{display:block;height:100%;background:#ffb04a}#rbSunky.late .tl i{background:#ff3a2a}#rbSunky.late .sm{animation:rbShake .15s infinite}
#rbSunky.bye{animation:rbSkBye .8s ease-in forwards}#rbSunky.spill{animation:rbSkOut .8s ease-in forwards}
#rbMilk{position:fixed;z-index:2147482000;pointer-events:none;background:radial-gradient(ellipse at 30% 40%,rgba(255,255,250,.95) 0 30%,rgba(245,245,238,.85) 48%,rgba(240,240,230,0) 72%),radial-gradient(circle at 78% 70%,rgba(255,255,250,.9) 0 16%,rgba(255,255,250,0) 30%);border-radius:40% 60% 50% 45%;animation:rbMilk .5s ease-out both}
@keyframes rbSkIn{0%{transform:translateY(110%) rotate(-8deg)}70%{transform:translateY(-6%) rotate(2deg)}100%{transform:none}}
@keyframes rbSkBye{0%{transform:none}30%{transform:translateY(-8%)}100%{transform:translateY(120%)}}
@keyframes rbSkOut{0%{transform:none}25%{transform:rotate(-14deg) translateX(6%)}100%{transform:translateX(-130%) rotate(-30deg)}}
@keyframes rbChew{0%,100%{transform:scaleX(-1) scaleY(1)}50%{transform:scaleX(-1) scaleY(.97) translateY(1%)}}
@keyframes rbMilk{0%{transform:scale(.2);opacity:0}100%{transform:none;opacity:1}}
@keyframes rbBlink{50%{opacity:.15}} @keyframes rbPulse{to{box-shadow:0 0 26px rgba(255,60,40,.8)}} @keyframes rbShake{0%{translate:-1px 0}50%{translate:1px 1px}100%{translate:0 -1px}} @keyframes rbWob{to{rotate:1.2deg}} @keyframes rbHop{50%{translate:0 -4px}}
`;
  document.head.appendChild(css);
  RBE.ids = RBE.defs.map((d) => d.id);
})();
