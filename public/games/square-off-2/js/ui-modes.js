/* Square Off 2 — screens for Boss Rush rivals, the Daily Run, and character mastery */
'use strict';
(function () {
  const ui = SO.ui, h = ui.h, btn = ui.btn, art = SO.art, P = SO.PAL, MO = SO.modes;
  const num = n => Math.round(n).toLocaleString('en-US');

  /* ---------- rivals ---------- */
  const faces = {};
  // a rival's picture, drawn once with the same code as the fight
  function rivalFace(r) {
    if (faces[r.id]) return faces[r.id];
    const cv = document.createElement('canvas'); cv.width = cv.height = 120; const g = cv.getContext('2d');
    const W = new SO.World({ mode: 'demo', demo: true, quiet: true, build: SO.newBuild(), bb: Object.assign(MO.rivalBuild(r), { attacks: {}, passives: {} }), arena: 'print', intro: 0, unfolded: true, noPhases: true, bossHp: 1, mechanics: false });
    const b = W.boss; b.x = 0; b.y = 0; b.face.look = 2.7;
    g.fillStyle = P.blueDeep; g.fillRect(0, 0, 120, 120); g.translate(54, 68); g.scale(0.78, 0.78); b.draw(g);
    return faces[r.id] = cv;
  }
  ui.rivalRows = beaten => h('div', { class: 'rivals' }, SO.RIVALS.map((r, i) => {
    const cv = h('canvas', { width: 120, height: 120 }); cv.getContext('2d').drawImage(rivalFace(r), 0, 0);
    return h('div', { class: 'rival' + (beaten != null && i < beaten ? ' down' : ''), title: r.tip }, cv, h('div', null, h('b', null, (i + 1) + '. ' + r.name), h('small', null, beaten != null && i < beaten ? '✓ Beaten' : r.title)));
  }));
  ui.rivalPanel = () => h('div', { class: 'ws-build panel boss' }, h('h2', null, 'YOUR RIVALS'), h('div', { class: 'ident' }, 'In this order, back to back'), h('div', { class: 'list scroll' }, ui.rivalRows()));

  /* ---------- mastery (inside the character details) ---------- */
  ui.masteryPanel = function (kit, refresh) {
    const m = MO.mastery(kit), W = SO.WEAPONS, K = SO.KITS[kit], alt = MO.MASTERY[kit].weapon;
    const rows = m.goals.map((g, i) => {
      const done = m.done[i], many = g.n > 1;
      return h('div', { class: 'mgoal' + (done ? ' done' : '') }, h('div', { class: 'box' }, done ? '✓' : ''),
        h('div', null, h('b', null, MO.goalText(g)), h('small', null, (done ? 'Unlocked: ' : 'Reward: ') + MO.reward(kit, i) + (many && !done ? ' · ' + num(Math.floor(m.p[i])) + '/' + num(g.n) : '')),
          many && !done ? h('div', { class: 'mbar' }, h('i', { style: 'width:' + Math.min(100, m.p[i] / g.n * 100) + '%' })) : null));
    });
    const pick = fn => () => { SO.sfx.play('select'); fn(); refresh(); };
    const swatch = c => {
      const open = c === 0 || m.done[c === 1 ? 0 : 2], L = SO.charLook(kit, c);
      return h('button', { class: 'mopt' + (m.color === c ? ' on' : ''), disabled: !open, title: open ? '' : 'Finish its mastery goal first', onclick: pick(() => MO.setColor(kit, c)) }, h('i', { style: 'background:linear-gradient(90deg,' + L.body + ' 60%,' + L.plate + ' 60%)' }), open ? MO.COLORS[c] : '🔒 ' + MO.COLORS[c]);
    };
    const start = K.random ? 'Random' : K.weapons.length ? W[K.weapons[0]].name : 'Unarmed';
    return h('div', { class: 'mastery' }, h('div', { class: 'sec2' }, 'MASTERY ' + m.count + '/3'), rows,
      h('div', { class: 'mopts' }, h('span', null, 'Colors'), [0, 1, 2].map(swatch)),
      h('div', { class: 'mopts' }, h('span', null, 'Start with'),
        h('button', { class: 'mopt' + (m.alt ? '' : ' on'), onclick: pick(() => MO.setAlt(kit, false)) }, start),
        h('button', { class: 'mopt' + (m.alt ? ' on' : ''), disabled: !m.done[1], title: m.done[1] ? '' : 'Finish its mastery goal first', onclick: pick(() => MO.setAlt(kit, true)) }, (m.done[1] ? '' : '🔒 ') + W[alt].name)),
      SO.save.data.settings.paint !== 'classic' ? h('small', { class: 'muted' }, 'Your paint job is covering these colors. Switch it to Character colours in Unlocks.') : null);
  };

  /* ---------- Daily Run ---------- */
  ui.copyResult = text => {
    const ok = () => ui.toast('Result copied.', 'good', 3), no = () => ui.toast('Couldn’t copy. Your result: ' + text, 'boss', 8);
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(ok, no); else no();
  };
  ui.daily = function () {
    const g = SO.game, d = SO.save.data; g.toMenu();
    const DL = MO.daily(), rec = MO.dailyRecord(), K = SO.KITS[DL.kit], A = SO.ARENAS[DL.arena], beat = Math.max(DL.target, rec.best);
    const start = () => { if (d.run && !confirm('Starting the Daily Run will replace your unfinished run. Continue?')) return; g.newRun('daily', null, []); };
    const cv = h('canvas', { width: 220, height: 220 }); ui.portrait(cv, DL.kit, false);
    const ups = (list, by, cls) => list.map(x => h('div', { class: 'dup' }, h('b', { class: cls }, by[x.id].name), h('small', null, by[x.id].desc)));
    const date = new Date(DL.day + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' });
    ui.set(h('div', { class: 'screen solid' }, h('div', { class: 'page' },
      h('div', { class: 'page-head' }, h('h1', null, 'DAILY RUN'), h('div', { class: 'muted', style: 'font-weight:700;max-width:560px' }, date + ' · Everyone gets this same character, arena and set of upgrades. Next one in ' + MO.dailyLeft() + '.'), h('div', { class: 'spacer' }), btn('Back', ui.title, 'small', 'Esc')),
      h('div', { class: 'dailypage' },
        h('div', { class: 'panel scroll' }, h('div', { class: 'dhead' }, cv, h('div', null, h('h2', null, K.name), h('div', { class: 'ctitle' }, K.title), h('span', { class: 'role', style: 'background:' + SO.ROLE_COLOR[K.role] }, K.role))),
          h('p', { class: 'cdesc' }, K.desc), h('ul', { class: 'traits' }, K.traits.map(t => h('li', null, t))),
          d.unlocks.kits.includes(DL.kit) ? null : h('div', { class: 'unlock-pop' }, 'You haven’t unlocked ' + K.name + ' yet, but you can play them here today.')),
        h('div', { class: 'panel scroll' }, h('div', { class: 'sec2' }, 'YOU START WITH'), ups(DL.pUps, SO.PLAYER_UP, 'you'), h('div', { class: 'sec2' }, 'THE BOSS STARTS WITH'), ups(DL.bUps, SO.BOSS_UP, 'boss'),
          h('div', { class: 'sec2' }, 'ARENA'), h('b', null, A.name), A.mechanicDesc ? h('p', { class: 'dnote' }, A.mechanicDesc) : null, A.hazardName ? h('p', { class: 'dnote' }, 'From Round 3: ' + A.hazardName + '.') : null),
        h('div', { class: 'panel dscore' }, h('div', { class: 'sec2' }, rec.best > DL.target ? 'YOUR SCORE TO BEAT' : 'SCORE TO BEAT'), h('div', { class: 'dbig' }, num(beat)),
          h('p', { class: 'dnote' }, rec.tries ? 'Your best today: ' + num(rec.best) + ' (' + rec.rounds + '/' + MO.DAILY_ROUNDS + ' rounds, ' + rec.tries + (rec.tries === 1 ? ' try)' : ' tries)') : 'You haven’t played today’s run yet.'),
          h('p', { class: 'dnote' }, MO.DAILY_ROUNDS + ' rounds. Every win is worth 1,000 points, plus bonuses for speed, health left and taking no hits. Try as often as you like.'),
          h('div', { class: 'dbtns' }, btn('Start Daily Run', start, 'primary', 'Enter'))))))
      , e => { if (e.code === 'Escape') ui.title(); else if (e.code === 'Enter') start(); });
  };
})();
