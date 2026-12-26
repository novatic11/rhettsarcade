/* Ducks vs. Dogs 2 — minigames: Bonk Arcade, Bread Catch, Goose Bowling, Pond Dash and Quack Match.
   Each game is { setup, step, move, tap, key }; this file owns the shared stage, HUD, countdown and results. */
(function (D) {
  'use strict';
  const T = window.THREE, G = D.G, A = D.Audio, S = D.Save;
  const $ = id => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.floor(Math.random() * a.length)], clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  D.MINIS = [
    { id: 'bonk', name: 'Bonk Arcade', icon: 'dog:digger', color: '#ffb870', medals: [250, 500, 850], desc: 'Dogs pop out of burrows. Bonk them, build a combo, and never bonk a duckling.', how: 'Click or tap a dog. Helmets take two bonks. 45 seconds.' },
    { id: 'catch', name: 'Bread Catch', icon: 'duck:bread', color: '#ffd98a', medals: [250, 500, 800], desc: 'Bread is raining! Slide under it, and dodge the bones and bombs.', how: 'Move the mouse, drag, or use ← →. Three hearts, 60 seconds.' },
    { id: 'bowl', name: 'Goose Bowling', icon: 'goose', color: '#a8dcff', medals: [800, 1800, 3500], desc: 'Roll a goose down a lane. It bounces from dog to dog, and every bounce scores more.', how: 'Click a lane to roll. Keep the dogs off the three loaves.' },
    { id: 'dash', name: 'Pond Dash', icon: 'duck:shiny', color: '#a5e6b0', medals: [300, 700, 1200], desc: 'Run! Switch lanes to dodge dogs and logs, and grab every crumb you can.', how: '↑ ↓ or click a lane. It keeps getting faster. Three hearts.' },
    { id: 'match', name: 'Quack Match', icon: 'duck:copycat', color: '#e2c4ff', medals: [400, 600, 750], desc: 'Find the ten pairs hiding on the board. Quick eyes and few mistakes score best.', how: 'Turn over two cards at a time. Misses and seconds cost points.' }
  ];
  D.miniInfo = id => D.MINIS.find(m => m.id === id);
  D.miniMedal = (id, score) => D.miniInfo(id).medals.filter(m => score >= m).length;
  const FIRST = [0, 40, 60, 100];
  // saves a run: first-time medals pay well, repeats pay a little
  D.bookMini = function (id, score) {
    const all = S.data.modes.mini, rec = all[id] || (all[id] = { best: 0, medal: 0, plays: 0 }), medal = D.miniMedal(id, score), lines = [];
    rec.plays++;
    const base = Math.min(15, Math.floor(score / D.miniInfo(id).medals[2] * 15));
    if (base > 0) lines.push(['Score bonus', base]);
    for (let k = rec.medal + 1; k <= medal; k++) lines.push(['First ' + ['', 'bronze', 'silver', 'gold'][k] + ' medal', FIRST[k]]);
    const record = score > rec.best && rec.plays > 1;
    rec.best = Math.max(rec.best, score); rec.medal = Math.max(rec.medal, medal);
    const total = lines.reduce((n, l) => n + l[1], 0);
    S.addCoins(total);
    return { lines, total, medal, record, best: rec.best };
  };

  const M = D.Mini = { active: false };
  const GAMES = M.games = {};

  /* ------------------------------------------------------------ shared stage */
  M.start = function (id) {
    D.Battle.cleanup();
    D.UI.show('mini');
    G.clearStage();
    const g = GAMES[id];
    Object.assign(M, { active: true, id, g, score: 0, hearts: g.hearts || 0, time: g.time || 0, t: 0, count: 3.2, over: false, endT: 0, paused: false, ended: false });
    M.root = new T.Group(); G.stageRoot.add(M.root);
    G.applyTheme(D.WORLDS[(g.world || 1) - 1].t);
    M.hud();
    M.st = {}; g.setup(M.st);
    G.stage = { name: 'mini', fit() { if (g.cam) g.cam(); G.camera.updateProjectionMatrix(); }, update: dt => { if (M.active && !M.paused) M.step(dt); } };
    G.stage.fit();
    A.music(g.music || 1);
  };
  M.stop = function () { M.active = false; M.g = null; $('screen-mini').innerHTML = ''; };
  M.step = function (dt) {
    M.t += dt;
    const g = M.g, st = M.st;
    if (M.count > 0) {
      const before = Math.ceil(M.count); M.count -= dt; const now = Math.ceil(M.count);
      if (now !== before) { M.big(now > 0 ? String(now) : 'GO!'); A.play(now > 0 ? 'click' : 'honk'); }
      if (g.idle) g.idle(st, dt);
      return;
    }
    if (M.over) { M.endT += dt; if (g.idle) g.idle(st, dt); if (M.endT > 1.5 && !M.ended) { M.ended = true; const id = M.id, score = Math.round(M.score); M.stop(); D.UI.miniEnd(id, score); } return; }
    g.step(st, dt);
    if (g.time && !M.over) { M.time -= dt; if (M.time <= 0) { M.time = 0; M.finish('TIME!'); } }
    M.draw();
  };
  M.finish = function (word) { if (M.over) return; M.over = true; M.endT = 0; M.draw(); M.big(word || 'DONE!'); A.play('win'); };
  M.hurt = function (x, y, z) {
    M.hearts--; A.play('lose'); G.fx('star', x, y, z, { n: 8 });
    $('screen-mini').classList.remove('shake'); void $('screen-mini').offsetWidth; $('screen-mini').classList.add('shake');
    if (M.hearts <= 0) M.finish('GAME OVER!');
  };
  M.add = function (n, x, y, z, text) { M.score = Math.max(0, M.score + n); if (x != null) M.pop(text || (n > 0 ? '+' + n : String(n)), x, y, z, n > 0 ? '' : 'bad'); };
  M.pop = function (text, x, y, z, cls) {
    const p = G.toScreen(x, y, z), host = $('mini-pops');
    if (!host || host.children.length > 12) return;
    const el = document.createElement('div'); el.className = 'mpop ' + (cls || ''); el.textContent = text; el.style.left = p.x + 'px'; el.style.top = p.y + 'px';
    host.appendChild(el); setTimeout(() => el.remove(), 800);
  };
  M.big = function (text) { const el = $('mini-big'); if (!el) return; el.textContent = text; el.classList.remove('go'); void el.offsetWidth; el.classList.add('go'); };
  M.hud = function () {
    const I = D.miniInfo(M.id), rec = S.data.modes.mini[M.id];
    $('screen-mini').innerHTML = '<div class="mini-hud"><div class="mh score"><small>Score</small><b id="mini-score">0</b></div>' +
      '<div class="mh"><small>' + (rec && rec.best ? 'Best ' + rec.best : 'Medal') + '</small><b id="mini-goal"></b></div>' +
      (M.g.time ? '<div class="mh"><small>Time</small><b id="mini-time"></b></div>' : '') + (M.g.hearts ? '<div class="mh"><small>Hearts</small><b id="mini-hearts"></b></div>' : '') +
      '<div class="mh hidden" id="mini-extra"></div><button class="sys" data-act="minipause" title="Pause (Space)">❚❚</button></div>' +
      '<div class="mini-how">' + I.how + '</div><div id="mini-pops"></div><div id="mini-big"></div><div id="mini-board"></div><div id="mini-pause" class="hidden"></div>';
    M.last = {}; M.draw();
  };
  M.draw = function () {
    const L = M.last, set = (id, v) => { if (L[id] !== v) { L[id] = v; const el = $(id); if (el) el.textContent = v; } };
    const sc = Math.round(M.score), med = D.miniInfo(M.id).medals, k = med.findIndex(m => sc < m);
    set('mini-score', String(sc)); set('mini-goal', k < 0 ? '🥇 Gold!' : ['🥉', '🥈', '🥇'][k] + ' ' + med[k]);
    set('mini-time', String(Math.ceil(M.time))); set('mini-hearts', '❤️'.repeat(Math.max(0, M.hearts)) || '–');
  };
  M.extra = function (html) { const el = $('mini-extra'); if (el && M.last.extra !== html) { M.last.extra = html; el.innerHTML = html; el.classList.toggle('hidden', !html); } };
  M.pause = function (on) {
    if (!M.active || M.over) return;
    M.paused = on;
    const el = $('mini-pause'); el.classList.toggle('hidden', !on);
    if (on) el.innerHTML = '<div class="modal-card"><h2>Paused</h2><div class="row"><button class="btn big primary" data-act="miniresume">Resume</button></div><div class="row"><button class="btn" data-act="mini" data-id="' + M.id + '">↻ Start over</button><button class="btn" data-act="miniquit">⟵ Quit</button></div></div>';
  };
  const live = () => M.active && !M.paused && !M.over && M.count <= 0;
  M.onMove = (x, y) => { if (M.active && !M.paused && M.g.move) M.g.move(M.st, x, y); };
  M.onTap = (x, y) => { if (live() && M.g.tap) M.g.tap(M.st, x, y); };
  M.onKey = function (e, down) {
    if (!M.active) return;
    const k = e.key.toLowerCase();
    if (down && !e.repeat && (k === ' ' || k === 'p' || k === 'escape')) { e.preventDefault(); M.pause(!M.paused); return; }
    if (M.g.key && !M.paused) { if (/^arrow/.test(k)) e.preventDefault(); M.g.key(M.st, k, down, e.repeat, live()); }
  };
  function lookAt(x, y, z, tx, ty, tz, wide) {
    // keep the whole play area in view on narrow screens
    const a = G.camera.aspect, k = Math.max(1, (wide || 1.6) / a);
    G.camera.fov = 36; G.camera.position.set(tx + (x - tx) * k, ty + (y - ty) * k, tz + (z - tz) * k); G.camera.lookAt(tx, ty, tz);
  }
  const P = (...a) => G.P(...a);
  function island(t, w, d) {
    P(M.root, 'box', t.ground, [0, -0.12, 0], [60, 0.2, 40]);
    P(M.root, 'box', t.grassA, [0, -0.02, 0], [w, 0.06, d], null, { outline: 0.01 });
  }
  const theme = () => D.WORLDS[(M.g.world || 1) - 1].t;
  const dogModel = (id, s) => { const m = G.makeDog(id); G.prepDog(m); m.scale.setScalar(s || 1.18); M.root.add(m); return m; };
  const duckModel = (id, s) => { const m = G.makeDuck(id); m.scale.setScalar(s || 1.28); M.root.add(m); return m; };

  /* ------------------------------------------------------------ BONK ARCADE */
  GAMES.bonk = {
    time: 45, world: 1, music: 1,
    cam: () => lookAt(0, 6.6, 7.4, 0, 0.2, 0.1, 1.5),
    setup(st) {
      const t = theme(); island(t, 9.4, 6.4);
      [[-5.6, -3.6, 1.2], [5.7, -3.4, 1.1], [-6, 1.5, 0.9], [6.1, 1.2, 1]].forEach(p => G.tree(M.root, p[0], p[1], t, p[2]));
      st.holes = [];
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) {
        const x = (c - 1.5) * 2.05 + (r % 2 ? 0.35 : -0.35), z = (r - 1) * 1.85;
        P(M.root, 'cyl', t.dirt, [x, 0.05, z], [0.78, 0.16, 0.7], null, { outline: 0.03 });
        P(M.root, 'cyl', '#3a2418', [x, 0.13, z], [0.58, 0.05, 0.5]);
        st.holes.push({ x, z, who: null });
      }
      st.next = 0.2; st.combo = 0; st.els = 0;
    },
    step(st, dt) {
      st.els += dt; st.next -= dt;
      const heat = Math.min(1, st.els / 40);
      if (st.next <= 0) {
        st.next = 0.85 - heat * 0.42;
        const free = st.holes.filter(h => !h.who);
        if (free.length > 3) {
          const h = pick(free), x = Math.random();
          const kind = x < 0.15 ? 'duckling' : x < 0.3 ? 'helmet' : x < 0.42 ? 'chihuahua' : x < 0.52 ? 'runner' : pick(['mutt', 'mutt', 'digger', 'pogo']);
          const m = kind === 'duckling' ? G.makeDuckling() : G.makeDog(kind);
          if (kind !== 'duckling') G.prepDog(m);
          m.scale.setScalar(kind === 'duckling' ? 1.9 : 1.25); m.rotation.y = -Math.PI / 2 + rand(-0.35, 0.35); m.position.set(h.x, -1.3, h.z);
          const parts = m.userData.parts; if (parts.mound) parts.mound.visible = false; if (parts.inner) parts.inner.visible = true;
          M.root.add(m);
          h.who = { kind, m, t: 0, up: (kind === 'chihuahua' ? 0.85 : kind === 'runner' ? 1 : 1.6) - heat * 0.35, hp: kind === 'helmet' ? 2 : 1, out: 0, h };
        }
      }
      st.holes.forEach(h => {
        const w = h.who; if (!w) return;
        w.t += dt;
        const y = w.out ? -1.3 * Math.min(1, w.out / 0.22) : -1.3 + 1.38 * Math.min(1, w.t / 0.16);
        w.m.position.y = y;
        w.kind === 'duckling' ? G.animDuck(w.m, dt, {}) : G.animDog(w.m, dt, { bark: true, flee: w.hit });
        if (w.out) { w.out += dt; if (w.out > 0.24) { M.root.remove(w.m); h.who = null; } }
        else if (w.t > w.up) { w.out = 0.01; if (w.kind !== 'duckling' && st.combo) { st.combo = 0; } }
      });
      M.extra(st.combo > 2 ? '<small>Combo</small><b>×' + (1 + Math.min(3, Math.floor(st.combo / 5))) + ' · ' + st.combo + '</b>' : '');
    },
    tap(st, x, y) {
      let best = null, bd = Math.max(48, window.innerWidth / 20);
      st.holes.forEach(h => { const w = h.who; if (!w || w.out) return; const p = G.toScreen(h.x, 0.55, h.z), d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = w; } });
      if (!best) { st.combo = 0; A.play('whoosh'); return; }
      const h = best.h;
      if (best.kind === 'duckling') { st.combo = 0; best.out = 0.01; M.add(-40, h.x, 1.2, h.z, 'QUACK! −40'); A.play('deny'); return; }
      best.hp--; best.m.userData.hurt = 1; A.play('bonk'); G.fx('star', h.x, 0.9, h.z, { n: 4 });
      if (best.hp > 0) { const a = best.m.userData.parts.armor; if (a) a.visible = false; best.t = 0.2; M.pop('CLONK!', h.x, 1.3, h.z); return; }
      st.combo++;
      best.out = 0.01; best.hit = true;
      M.add(({ helmet: 25, chihuahua: 25, runner: 20 }[best.kind] || 10) * (1 + Math.min(3, Math.floor(st.combo / 5))), h.x, 1.3, h.z);
    }
  };

  /* ------------------------------------------------------------ BREAD CATCH */
  GAMES.catch = {
    time: 60, hearts: 3, world: 3, music: 3,
    cam: () => lookAt(0, 3.6, 12.5, 0, 3, 0, 1.55),
    setup(st) {
      const t = theme(); island(t, 12, 3);
      P(M.root, 'cyl', t.pond, [0, -0.03, 4], [7, 0.05, 1.6], null, { e: G.shade(t.pond, 0.12) });
      [[-7, -3, 1.4], [7, -3, 1.4], [-3, -4, 1.1], [3.4, -4.2, 1.2]].forEach(p => G.tree(M.root, p[0], p[1], t, p[2]));
      st.duck = duckModel('bread', 1.75); st.duck.rotation.y = -Math.PI / 2 + 0.3;
      st.x = st.tx = 0; st.items = []; st.next = 0; st.els = 0; st.keys = {}; st.safe = 0;
    },
    idle(st, dt) { G.animDuck(st.duck, dt, { celebrate: M.over && M.hearts > 0 }); },
    step(st, dt) {
      st.els += dt; st.next -= dt; st.safe = Math.max(0, st.safe - dt);
      const heat = Math.min(1, st.els / 55);
      const dir = (st.keys.arrowright || st.keys.d ? 1 : 0) - (st.keys.arrowleft || st.keys.a ? 1 : 0);
      if (dir) st.tx = clamp(st.x + dir * 1.4, -5, 5);
      const dx = clamp(st.tx - st.x, -11 * dt, 11 * dt); st.x += dx;
      st.duck.position.set(st.x, 0.02, 0); st.duck.rotation.y = -Math.PI / 2 + clamp(dx / dt * 0.08, -0.8, 0.8);
      st.duck.visible = st.safe <= 0 || Math.sin(st.els * 30) > 0;
      G.animDuck(st.duck, dt, {});
      if (st.next <= 0) {
        st.next = 0.62 - heat * 0.34;
        const r = Math.random(), bad = 0.2 + heat * 0.2;
        const kind = r < bad ? (Math.random() < 0.6 ? 'bone' : 'bomb') : r < bad + 0.06 ? 'coin' : r < bad + 0.2 ? 'silver' : r < bad + 0.23 ? 'feather' : 'crumb';
        let m;
        if (kind === 'bone') { m = new T.Group(); P(m, 'cyl', '#fff4dc', [0, 0, 0], [0.09, 0.5, 0.09], [0, 0, 1.2], { outline: 0.1 }); [[-0.24, 0.02], [-0.2, -0.16], [0.24, -0.02], [0.2, 0.16]].forEach(p => P(m, 'sphere', '#fff4dc', [p[0], p[1], 0], 0.13)); }
        else if (kind === 'bomb') { m = new T.Group(); P(m, 'sphere', '#333344', [0, 0, 0], 0.3, null, { outline: 0.06 }); P(m, 'cyl', '#c9a05a', [0, 0.34, 0], [0.04, 0.14, 0.04]); P(m, 'sphere', '#ff6a3a', [0, 0.44, 0], 0.07); }
        else m = G.sprite(kind, kind === 'crumb' ? 0.7 : 0.62);
        const x = rand(-4.8, 4.8);
        m.position.set(x, 8.2, 0); M.root.add(m);
        st.items.push({ kind, m, x, y: 8.2, v: rand(2.6, 3.6) + heat * 2.6, sw: Math.random() < heat * 0.5 ? rand(0.4, 1) : 0, ph: rand(0, 6) });
      }
      for (let i = st.items.length - 1; i >= 0; i--) {
        const it = st.items[i]; it.y -= it.v * dt;
        const x = clamp(it.x + Math.sin(it.y * 1.4 + it.ph) * it.sw, -5.2, 5.2);
        it.m.position.set(x, it.y, 0); if (!it.m.isSprite) it.m.rotation.z += dt * 4;
        let gone = false;
        if (it.y < 1.35 && it.y > 0.15 && Math.abs(x - st.x) < 0.72) {
          if (it.kind === 'bone' || it.kind === 'bomb') { if (st.safe <= 0) { gone = true; st.safe = 1.4; if (it.kind === 'bomb') { A.play('boom'); G.fx('puff', x, 1, 0, { n: 5, spread: 0.8 }); } M.hurt(x, 1, 0); if (M.over) { M.root.remove(it.m); st.items.splice(i, 1); return; } } }
          else { gone = true; M.add({ crumb: 10, silver: 20, coin: 40, feather: 60 }[it.kind], x, 1.7, 0); A.play(it.kind === 'crumb' ? 'crumb' : it.kind === 'feather' ? 'power' : 'coin'); st.duck.userData.puff = 0.8; }
        } else if (it.y < 0) { gone = true; if (it.kind === 'crumb') G.fx('crumbBits', x, 0.1, 0, { n: 3 }); }
        if (gone) { M.root.remove(it.m); st.items.splice(i, 1); }
      }
    },
    move(st, x) { const g = clamp(x / window.innerWidth, 0, 1), l = G.toScreen(-5, 0.5, 0).x, r = G.toScreen(5, 0.5, 0).x; st.tx = clamp(-5 + (g * window.innerWidth - l) / (r - l) * 10, -5, 5); },
    tap(st, x) { this.move(st, x); },
    key(st, k, down) { st.keys[k] = down; if (!down && /arrow|^[ad]$/.test(k)) st.tx = st.x; }
  };

  /* ------------------------------------------------------------ GOOSE BOWLING */
  const BOWL = { mutt: 1, helmet: 2, runner: 1, chihuahua: 1, door: 2, knight: 3 };
  GAMES.bowl = {
    hearts: 3, world: 1, music: 5,
    cam: () => lookAt(3.6, 8.6, 7.6, 3.6, 0, 0, 1.65),
    setup(st) {
      const t = theme(); P(M.root, 'box', t.ground, [4, -0.12, 0], [60, 0.2, 40]);
      for (let r = 0; r < 5; r++) P(M.root, 'box', r % 2 ? '#e2b06a' : '#eec283', [4.2, -0.02, r - 2], [10.6, 0.08, 0.96]);
      [-2.62, 2.62].forEach(z => P(M.root, 'box', '#8a5a2b', [4.2, 0.08, z], [10.8, 0.3, 0.2], null, { outline: 0.01 }));
      st.loaves = [-1.4, 0, 1.4].map(z => { const m = new T.Group(); P(m, 'sphere', '#d99a4e', [0, 0.3, 0], [0.36, 0.28, 0.5], null, { outline: 0.05 }); m.position.set(-1.8, 0, z); M.root.add(m); return m; });
      st.hover = P(M.root, 'box', '#ffffff', [4.2, 0.035, 0], [10.6, 0.02, 0.9], null, { t: 0.28 }); st.hover.visible = false;
      st.stack = 3; st.load = 0; st.n = 0; st.geese = []; st.dogs = []; st.next = 0; st.els = 0; st.hud = '';
    },
    step(st, dt) {
      st.els += dt; st.next -= dt;
      if (st.stack < 3) { st.load += dt; if (st.load >= 1.15) { st.load = 0; st.stack++; A.play('click'); } }
      const heat = st.els / 60;
      if (st.next <= 0) {
        st.next = Math.max(0.12, 1.9 * Math.exp(-st.els / 42)) * rand(0.8, 1.2);
        const x = Math.random(), type = x < 0.12 + heat * 0.1 ? 'helmet' : x < 0.3 ? 'runner' : x < 0.36 + heat * 0.06 && st.els > 30 ? 'knight' : x < 0.5 && st.els > 15 ? 'door' : x < 0.62 ? 'chihuahua' : 'mutt';
        const r = Math.floor(Math.random() * 5), m = dogModel(type);
        m.rotation.y = Math.PI + 0.3;
        st.dogs.push({ type, m, x: 9.8, r, hp: BOWL[type], v: ({ runner: 1.15, chihuahua: 0.95, knight: 0.42 }[type] || 0.62) * (1 + heat * 0.7), flee: 0 });
      }
      for (let i = st.geese.length - 1; i >= 0; i--) {
        const g = st.geese[i];
        g.x += 7.5 * dt; g.z += g.vz * dt;
        if (g.z < -2.1) { g.z = -2.1; g.vz = Math.abs(g.vz); } if (g.z > 2.1) { g.z = 2.1; g.vz = -Math.abs(g.vz); }
        g.m.position.set(g.x, 0.42, g.z); g.m.rotation.z -= dt * 12;
        const hit = st.dogs.find(d => !d.flee && g.hits.indexOf(d) < 0 && Math.abs(d.x - g.x) < 0.52 && Math.abs(d.r - 2 - g.z) < 0.6);
        if (hit) {
          g.hits.push(hit);
          const near = g.boom ? st.dogs.filter(d => !d.flee && Math.hypot(d.x - hit.x, d.r - hit.r) < 1.7) : [hit];
          near.forEach(d => {
            d.hp -= g.boom ? 3 : 1; d.m.userData.hurt = 1;
            if (d.hp <= 0) { g.chain = Math.min(5, g.chain + 1); d.flee = 0.01; M.add(10 * g.chain, d.x, 1.2, d.r - 2, g.chain > 1 ? g.chain + '× +' + 10 * g.chain : '+10'); }
            else { d.x += 0.35; const a = d.m.userData.parts.armor; if (a && d.hp === 1) a.visible = false; M.pop('CLONK!', d.x, 1.2, d.r - 2); }
          });
          if (g.boom) { A.play('boom'); G.fx('puff', g.x, 0.5, g.z, { n: 8, spread: 1.4 }); M.root.remove(g.m); st.geese.splice(i, 1); continue; }
          A.play('bonk'); G.fx('star', g.x, 0.7, g.z, { n: 4 });
          const up = g.z > 2 - 0.1 ? -1 : g.z < -1.9 ? 1 : g.vz ? -Math.sign(g.vz) : (Math.random() < 0.5 ? 1 : -1);
          g.vz = up * 5.2;
        }
        if (g.x > 11) { M.root.remove(g.m); st.geese.splice(i, 1); }
      }
      for (let i = st.dogs.length - 1; i >= 0; i--) {
        const d = st.dogs[i];
        if (d.flee) { d.flee += dt; d.x += 5 * dt; d.m.position.set(d.x, Math.sin(Math.min(1, d.flee / 0.7) * Math.PI) * 1.3, d.r - 2); d.m.rotation.z += dt * 9; if (d.flee > 0.8) { M.root.remove(d.m); st.dogs.splice(i, 1); } continue; }
        d.x -= d.v * dt; d.m.position.set(d.x, 0.02, d.r - 2); G.animDog(d.m, dt, { walking: true, fast: d.type === 'runner' });
        if (d.x < -1.25) { M.root.remove(d.m); st.dogs.splice(i, 1); const l = st.loaves.pop(); if (l) M.root.remove(l); M.pop('GULP!', -1.4, 1, d.r - 2, 'bad'); M.hurt(-1.4, 0.6, d.r - 2); if (M.over) return; }
      }
      const boom = (st.n + 1) % 6 === 0;
      M.extra('<small>' + (boom ? 'Next: BOOM goose' : 'Geese ready') + '</small><b>' + (st.stack ? (boom ? '💣' : '') + '🪿'.repeat(st.stack - (boom ? 1 : 0)) : '…') + '</b>');
    },
    lane(x, y) { const g = G.pickGround(x, y); if (!g) return null; const r = Math.round(g.z + 2); return r >= 0 && r < 5 ? r : null; },
    move(st, x, y) { const r = this.lane(x, y); st.hover.visible = r != null; if (r != null) st.hover.position.z = r - 2; },
    tap(st, x, y) { const r = this.lane(x, y); if (r != null) this.roll(st, r); },
    roll(st, r) {
      if (st.stack <= 0) { A.play('deny'); return; }
      st.stack--; st.n++;
      const boom = st.n % 6 === 0, m = new T.Group(), goose = G.makeGoose(boom);
      goose.position.y = -0.42; goose.scale.setScalar(1.15); m.add(goose);
      if (boom) P(m, 'sphere', '#ff5a4a', [0, 0.1, 0], 0.5, null, { t: 0.45 });
      m.position.set(-0.9, 0.42, r - 2); M.root.add(m);
      st.geese.push({ m, x: -0.9, z: r - 2, vz: 0, boom, hits: [], chain: 0 });
      A.play('honk');
    },
    key(st, k, down, rep, on) { if (down && !rep && on && k >= '1' && k <= '5') this.roll(st, +k - 1); }
  };

  /* ------------------------------------------------------------ POND DASH */
  GAMES.dash = {
    hearts: 3, world: 4, music: 4,
    cam: () => lookAt(1.4, 5.4, 8.4, 3.6, 0.4, 0, 1.6),
    setup(st) {
      const t = theme(); P(M.root, 'box', t.ground, [4, -0.12, 0], [60, 0.2, 40]);
      P(M.root, 'box', t.dirt, [4, -0.02, 0], [40, 0.06, 4.7]);
      st.marks = []; for (let k = 0; k < 14; k++) for (const z of [-0.75, 0.75]) st.marks.push(P(M.root, 'box', '#ffffff', [k * 2 - 6, 0.02, z], [0.8, 0.02, 0.08]));
      st.trees = []; for (let k = 0; k < 9; k++) { const g = G.tree(M.root, k * 3 - 6, k % 2 ? -3.6 : -4.6, t, rand(0.9, 1.4)); st.trees.push(g); }
      st.duck = duckModel('puddle', 1.45); st.duck.position.set(0, 0.03, 0); st.lane = 1; st.z = 0; st.things = []; st.gap = 5; st.els = 0; st.safe = 0; st.last = 1;
    },
    idle(st, dt) { G.animDuck(st.duck, dt, {}); },
    step(st, dt) {
      st.els += dt; st.safe = Math.max(0, st.safe - dt);
      const v = 6 + Math.min(9, st.els * 0.11), go = v * dt;
      M.score += go * 1.1;
      st.marks.forEach(m => { m.position.x -= go; if (m.position.x < -7) m.position.x += 28; });
      st.trees.forEach(m => { m.position.x -= go; if (m.position.x < -8) m.position.x += 27; });
      const z = (st.lane - 1) * 1.5; st.z += clamp(z - st.z, -13 * dt, 13 * dt);
      st.duck.position.set(0, 0.03 + Math.abs(Math.sin(st.els * 11)) * 0.16, st.z); st.duck.rotation.y = clamp((st.z - z) * 0.7, -0.7, 0.7);
      st.duck.visible = st.safe <= 0 || Math.sin(st.els * 30) > 0;
      G.animDuck(st.duck, dt, {}); st.duck.userData.parts.wingL && (st.duck.userData.parts.wingL.rotation.x = Math.sin(st.els * 26) * 0.7);
      st.gap -= go;
      if (st.gap <= 0) {
        // one lane is always open, and never more than one lane away from the last open one
        const open = clamp(st.last + Math.floor(rand(-1, 2)), 0, 2); st.last = open; st.gap = 4.6 + v * 0.34;
        for (let l = 0; l < 3; l++) {
          if (l !== open && Math.random() < 0.72) this.thing(st, Math.random() < 0.6 ? pick(['mutt', 'helmet', 'pogo', 'husky']) : 'log', l, 15);
          else if (l === open && Math.random() < 0.75) for (let k = 0; k < 3; k++) this.thing(st, Math.random() < 0.08 ? 'coin' : 'crumb', l, 15 + k * 0.9);
        }
      }
      for (let i = st.things.length - 1; i >= 0; i--) {
        const o = st.things[i]; o.x -= go * (o.dog ? 1.12 : 1);
        o.m.position.x = o.x; if (o.dog) G.animDog(o.m, dt, { walking: true });
        let gone = o.x < -5;
        if (Math.abs(o.x) < (o.good ? 0.7 : 0.6) && Math.abs(st.z - o.z) < 0.7) {
          if (o.good) { gone = true; M.add(o.kind === 'coin' ? 50 : 8, 0, 1.3, st.z); A.play(o.kind === 'coin' ? 'coin' : 'crumb'); }
          else if (st.safe <= 0) { st.safe = 1.6; gone = true; A.play('smash'); M.hurt(0, 0.8, st.z); if (M.over) { M.root.remove(o.m); st.things.splice(i, 1); return; } }
        }
        if (gone) { M.root.remove(o.m); st.things.splice(i, 1); }
      }
    },
    thing(st, kind, lane, x) {
      const z = (lane - 1) * 1.5, good = kind === 'crumb' || kind === 'coin'; let m;
      if (good) { m = G.sprite(kind, 0.55); m.position.set(x, 0.5, z); M.root.add(m); }
      else if (kind === 'log') { m = new T.Group(); P(m, 'cyl', '#8a5a2b', [0, 0.32, 0], [0.32, 1.2, 0.32], [Math.PI / 2, 0, 0], { outline: 0.05 }); [-0.61, 0.61].forEach(k => P(m, 'cyl', '#e6c08a', [0, 0.32, k], [0.26, 0.02, 0.26], [Math.PI / 2, 0, 0])); m.position.set(x, 0, z); M.root.add(m); }
      else { m = dogModel(kind, 1.3); m.position.set(x, 0.02, z); m.rotation.y = Math.PI + 0.25; }
      st.things.push({ kind, m, x, z, good, dog: !good && kind !== 'log' });
    },
    go(st, d) { const l = clamp(st.lane + d, 0, 2); if (l !== st.lane) { st.lane = l; A.play('whoosh'); } },
    tap(st, x, y) { const g = G.pickGround(x, y); if (!g) return; const l = clamp(Math.round(g.z / 1.5) + 1, 0, 2); if (l !== st.lane) this.go(st, l > st.lane ? 1 : -1); },
    key(st, k, down, rep, on) { if (!down || rep || !on) return; if (k === 'arrowup' || k === 'w') this.go(st, -1); else if (k === 'arrowdown' || k === 's') this.go(st, 1); }
  };

  /* ------------------------------------------------------------ QUACK MATCH */
  GAMES.match = {
    world: 2, music: 2,
    cam: () => lookAt(0, 4, 12, 0, 1.5, 0, 1.6),
    setup(st) {
      island(theme(), 12, 5);
      const seen = D.DUCK_ORDER.filter(id => S.owns(id)).map(id => 'duck:' + id), more = ['duck:bread', 'duck:puddle', 'duck:reed', 'duck:frost', 'duck:lob', 'duck:double', 'goose', 'coach', 'dog:mutt', 'dog:helmet', 'dog:runner', 'dog:pogo'];
      const pool = seen.concat(more).filter((k, i, a) => a.indexOf(k) === i).sort(() => Math.random() - 0.5).slice(0, 10);
      st.cards = pool.concat(pool).map(k => ({ k, r: Math.random() })).sort((a, b) => a.r - b.r).map(c => ({ k: c.k, up: false, done: false }));
      st.open = []; st.wait = 0; st.miss = 0; st.secs = 0;
      $('mini-board').innerHTML = st.cards.map((c, i) => '<button class="mcard" data-act="minicard" data-i="' + i + '" aria-label="Card ' + (i + 1) + '"><span class="mback">🥚</span><img src="' + G.portrait(c.k) + '" alt=""></button>').join('');
      M.score = 1000;
    },
    step(st, dt) {
      st.secs += dt;
      if (st.wait > 0) { st.wait -= dt; if (st.wait <= 0) { st.open.forEach(i => { st.cards[i].up = false; }); st.open = []; this.paint(st); } }
      M.score = Math.max(50, Math.round(1000 - st.miss * 18 - Math.floor(st.secs) * 3));
      M.extra('<small>Pairs</small><b>' + st.cards.filter(c => c.done).length / 2 + ' / 10</b>');
    },
    paint(st) { document.querySelectorAll('#mini-board .mcard').forEach((el, i) => { el.classList.toggle('up', st.cards[i].up); el.classList.toggle('done', st.cards[i].done); }); },
    card(st, i) {
      const c = st.cards[i];
      if (!live() || !c || c.up || c.done) return;
      if (st.wait > 0) { st.wait = 0; st.open.forEach(k => { st.cards[k].up = false; }); st.open = []; }
      c.up = true; st.open.push(i); A.play('click');
      if (st.open.length === 2) {
        const [a, b] = st.open.map(k => st.cards[k]);
        if (a.k === b.k) { a.done = b.done = true; st.open = []; A.play('quack', 1.2); if (st.cards.every(k => k.done)) { this.step(st, 0); this.paint(st); M.finish('ALL PAIRED!'); return; } }
        else { st.miss++; st.wait = 0.75; }
      }
      this.paint(st);
    }
  };
  M.card = i => { if (M.active && M.id === 'match') M.g.card(M.st, i); };
})(window.DVD);
