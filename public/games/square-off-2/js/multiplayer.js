/* Square Off 2 — Multiplayer: inviting a friend, the lobby, and running a match (Co-Op, Versus, Be the Boss) */
'use strict';
(function () {
  const ui = SO.ui, h = ui.h, btn = ui.btn, M = SO.M, own = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
  const D = () => SO.save.data, G = () => SO.game;
  const MODES = {
    coop: { name: 'Co-Op', glyph: '♥', color: 'primary', short: 'Fight the boss together', rounds: 10, rerolls: 2, rules: ['Beat ten bosses as a team. The boss is much tougher with two of you.', 'If your partner goes down, stand next to them to bring them back. You lose if you’re both down.', 'You each choose your own upgrades, and take turns choosing the boss’s.'] },
    versus: { name: 'Versus', glyph: '⚔', color: 'warn', short: 'First to five points', goal: 5, rerolls: 1, rules: ['You’re both Pip, with 300 health, a Blaster and the Eraser Pulse.', 'Win a round to score a point. First to five points wins.', 'Whoever loses a round picks an upgrade for themselves and a small penalty for the winner.'] },
    boss: { name: 'Be the Boss', glyph: '☠', color: 'boss', short: 'One of you is the boss', rounds: 7, rerolls: 2, rules: ['One of you plays Square, with every character unlocked. The other is the boss.', 'You each choose your own upgrades before every round.', 'Seven rounds. Whoever wins the most wins the match.'] }
  };
  const BOSS_HOWTO = 'Your attacks fire by themselves, aimed at your mouse. WASD or arrows to move · Shift to boost · 1–0 to fire a certain attack next.';
  // small handicaps the loser hands to the winner
  const PENALTIES = {
    damage: { name: 'Damp Powder', desc: 'All weapons deal 6% less damage.', apply: s => { s.dmgMul *= 0.94; } },
    rate: { name: 'Sticky Triggers', desc: 'All weapons fire 6% slower.', apply: s => { s.rateMul *= 0.94; } },
    speed: { name: 'Lead Boots', desc: 'Move 5% slower.', apply: s => { s.speedMul *= 0.95; } },
    hull: { name: 'Dented Hull', desc: 'Start each round with 15 less health.', apply: s => { s.maxHp -= 15; } },
    dash: { name: 'Clogged Vents', desc: 'Dash takes 15% longer to recharge.', apply: s => { s.dashCd *= 1.15; } },
    aim: { name: 'Bent Barrel', desc: 'Shots spread 25% wider and fly 6% slower.', apply: s => { s.spreadMul *= 1.25; s.pSpeedMul *= 0.94; } },
    target: { name: 'Bigger Target', desc: 'Your hitbox is 8% larger.', apply: s => { s.hitR *= 1.08; } }
  }, PENALTY_MAX = 3;
  // upgrades that do nothing (or far too much) against a player
  const NOT_PVP = new Set(['d_hp', 'd_heavy', 'd_iframes', 'd_closecall', 'r_salvage', 'c_weak', 'p_paint', 'k_graze', 'k_ram', 'R_mega', 'R_comet', 'R_glass', 'f_overhaul', 'u_decoy']);
  const mp = SO.mp = { world: null, MODES, PENALTIES }; let S = null, X = null; // S: the lobby and connection, X: the match being played

  /* ---------------- records (these feed the arcade's achievements) ---------------- */
  const rec = () => { const r = D().records; return r.mp = Object.assign({ matches: 0, coopBest: 0, coopWins: 0, revives: 0, versusWins: 0, versusShutouts: 0, squareWins: 0, bossWins: 0, bossRounds: 0 }, r.mp); };
  const count = (key, n = 1) => { rec()[key] += n; SO.save.write(); };

  /* ---------------- getting in ---------------- */
  const page = (title, right, ...body) => h('div', { class: 'screen solid' }, h('div', { class: 'page' }, h('div', { class: 'page-head' }, h('h1', null, title), h('div', { class: 'spacer' }), right), ...body));
  function menuState() { X = null; keepTicking(false); mp.world = null; if (G().state !== 'menu') G().toMenu(); }
  function message(title, text, ...buttons) { menuState(); ui.set(h('div', { class: 'screen dim' }, h('div', { class: 'panel modal mp-note' }, h('h2', null, title), h('p', null, text), h('div', { class: 'mp-btns' }, buttons)))); }
  const back = () => btn('Back to menu', () => { mp.leave(); ui.title(); });
  function trouble(e, again) {
    if (e.status === 401) message('SIGN IN TO PLAY TOGETHER', 'Multiplayer uses your friends on Rhett’s Arcade. Sign in on the arcade, open Social to add a friend, then come back.', back());
    else if (e.status === 404 && /username/i.test(e.message)) message('CHOOSE A USERNAME', 'Make your profile on Rhett’s Arcade first, so your friends can find you.', back());
    else message('MULTIPLAYER', e.message, again ? btn('Try again', again, 'primary') : null, back());
  }
  mp.leave = function () { if (S) { clearInterval(S.poll); if (S.link) { if (S.link.peer) S.link.send({ k: 'bye' }); S.link.close(); } } S = X = null; mp.world = null; keepTicking(false); };
  mp.open = async function () {
    mp.leave(); const card = m => h('button', { class: 'btn mp-mode ' + MODES[m].color, onclick: () => { SO.sfx.play('ui'); mp.host(m); } }, h('span', { class: 'mp-glyph' }, MODES[m].glyph), h('b', null, MODES[m].name), h('small', null, MODES[m].short), h('ul', null, MODES[m].rules.map(r => h('li', null, r))));
    ui.set(page('MULTIPLAYER', btn('Back', () => ui.title(), 'small', 'Esc'), h('p', { class: 'mp-lead' }, 'Choose a mode, then invite a friend from Rhett’s Arcade. You can switch modes in the lobby.'), h('div', { class: 'mp-modes' }, Object.keys(MODES).map(card))), e => { if (e.code === 'Escape') ui.title(); });
  };
  mp.host = async function (mode) {
    message('MAKING A LOBBY…', 'One moment.');
    try { const { code } = await SO.netApi('match/create', { game: 'square-off-2' }); enter(code, 0, mode); } catch (e) { trouble(e, () => mp.host(mode)); }
  };
  mp.join = async function (code) {
    mp.leave(); message('JOINING…', 'Finding your friend.');
    try { const r = await SO.netApi('match/join', { code }); enter(code, r.host ? 0 : 1, 'coop'); } catch (e) { trouble(e, e.status === 0 || e.status >= 500 ? () => mp.join(code) : null); }
  };
  const blank = () => ({ kit: null, role: null, ready: false });
  function enter(code, seat, mode) {
    const d = D(); S = { code, seat, mode, known: seat === 0, me: Object.assign(blank(), { kit: d.unlocks.kits.includes(d.lastKit) ? d.lastKit : 'tinkerer' }), them: blank(), names: ['', ''], friends: null, asked: {}, note: '' };
    const mine = S;
    S.link = new SO.NetLink(code, {
      open() { S.names[seat] = S.link.name; if (!X) lobby(); },
      linked(name) { if (X) { stop(esc(name) + ' restarted the game, so the match ended.'); } S.names[1 - seat] = name; S.them = blank(); S.me.ready = false; SO.sfx.play('confirm'); if (seat === 0) S.link.send({ k: 'mode', mode: S.mode }); tell(); lobby(); },
      message(m) { try { receive(m); } catch (e) { console.error(e); } },
      away() { if (!X) lobby(); }, back() { if (!X) lobby(); },
      gone() { gone(); }, ended(why) { if (S === mine) { mp.leave(); message('MATCH OVER', why, btn('Multiplayer', () => mp.open(), 'primary'), back()); } }
    });
    if (seat === 0) { const load = async () => { if (S !== mine) return clearInterval(mine.poll); if (S.link.peer && S.friends) return; try { const r = await SO.netApi('social/sync'); if (S !== mine) return; S.friends = r.friends; } catch (e) { if (!S.friends) S.friends = []; S.note = e.message; } if (!X) lobby(true); }; load(); S.poll = setInterval(load, 10000); }
    lobby();
  }
  function gone() { const name = S.names[1 - S.seat]; const was = !!X; S.names[1 - S.seat] = ''; S.them = blank(); S.me.ready = false; if (was) stop(name + ' left the match.'); else if (S.seat === 1) { mp.leave(); message('LOBBY CLOSED', name + ' left.', btn('Multiplayer', () => mp.open(), 'primary'), back()); } else { ui.toast('<b>' + esc(name) + '</b> left.', 'boss'); lobby(); } }
  function stop(why) { const hosting = S.seat === 0 || S.link.peer; menuState(); if (hosting) { ui.toast(esc(why), 'boss', 6); lobby(); } else { mp.leave(); message('MATCH OVER', why, btn('Multiplayer', () => mp.open(), 'primary'), back()); } }
  const tell = () => S.link.send({ k: 'me', kit: S.me.kit, role: S.me.role, ready: S.me.ready });

  /* ---------------- messages ---------------- */
  function receive(m) {
    if (m.k === 'i') { if (X && X.lock && m.e === X.epoch) X.lock.packet(m); else if (X && m.e > X.epoch) (X.early[m.e] = X.early[m.e] || []).push(m); return; }
    if (m.k === 'bye') { S.link.peer = null; S.link.fresh(); return gone(); }
    if (m.k === 'me') {
      S.them = { kit: own(SO.KITS, m.kit) ? m.kit : 'tinkerer', role: m.role === 'square' || m.role === 'boss' ? m.role : null, ready: m.ready === true };
      if (S.them.role && S.them.role === S.me.role) { if (S.seat === 0) S.them.role = null, S.them.ready = false; else { S.me.role = null; S.me.ready = false; tell(); } } // both claimed it at once: the host keeps it
      if (!X) { lobby(); maybeStart(); } return;
    }
    if (m.k === 'mode' && S.seat === 1 && own(MODES, m.mode)) { S.known = true; S.mode = m.mode; S.me.ready = S.them.ready = false; if (!X) { tell(); lobby(); } return; }
    if (m.k === 'start' && S.seat === 1 && own(MODES, m.mode) && Number.isInteger(m.seed) && Array.isArray(m.kits) && m.kits.every(k => own(SO.KITS, k)) && (m.boss === 0 || m.boss === 1)) return begin(m);
    if (!X) return;
    if (m.k === 'end') { X.ends[m.e] = m; checkEnd(); } else if (m.k === 'bad') replay(m.e);
    else if (m.k === 'pick' && X.draft) { X.draft.late.push(m); settle(); } else if (m.k === 'pick') X.latePicks.push(m);
  }

  /* ---------------- the lobby ---------------- */
  const valid = () => S.mode !== 'boss' || (S.me.role && S.them.role && S.me.role !== S.them.role);
  function maybeStart() {
    if (S.seat !== 0 || !S.link.peer || S.link.awaySince || !S.me.ready || !S.them.ready || !valid()) return;
    const m = { k: 'start', mode: S.mode, seed: (Math.random() * 2147483647) | 0, kits: [S.me.kit, S.them.kit], boss: S.me.role === 'boss' ? 0 : 1 }; S.link.send(m); begin(m);
  }
  function lobby(quiet) {
    if (!S || X || S.view === 'end') return; menuState(); const me = S.me, them = S.them, here = S.link.peer && !S.link.awaySince, host = S.seat === 0, mode = MODES[S.mode], scroll = document.querySelector('.mp-pick .scroll'), top = scroll ? scroll.scrollTop : 0;
    if (S.view !== 'lobby' && quiet) return;
    const change = o => { Object.assign(me, o, 'ready' in o ? {} : { ready: false }); tell(); lobby(); maybeStart(); };
    const setMode = m => { if (S.mode === m) return; S.mode = m; me.ready = them.ready = false; if (S.link.peer) { S.link.send({ k: 'mode', mode: m }); tell(); } lobby(); };
    const face = (p, i) => {
      const name = S.names[i], cv = h('canvas', { width: 112, height: 112 }), boss = S.mode === 'boss' && p.role === 'boss', kit = S.mode === 'versus' ? 'tinkerer' : p.kit;
      if (name && !boss && kit) ui.portrait(cv, kit, false); else { const g = cv.getContext('2d'); g.fillStyle = boss ? SO.PAL.coralDark : SO.PAL.blueDeep; g.fillRect(0, 0, 112, 112); SO.art.text(g, boss ? '☠' : name ? '…' : '?', 56, 58, 54, SO.PAL.cream, 'center', 6); }
      const role = !name ? 'Waiting for a friend' : i === S.seat || here ? (S.mode === 'boss' ? (boss ? 'The Boss' : p.role === 'square' ? SO.KITS[p.kit].name : 'Choosing a side') : SO.KITS[kit || 'tinkerer'].name) : 'Reconnecting…';
      return h('div', { class: 'mp-player panel' + (p.ready ? ' ready' : '') }, cv, h('div', null, h('b', null, name || 'Empty'), h('span', null, role)), h('i', null, p.ready ? 'READY' : ''));
    };
    const roster = kits => h('div', { class: 'scroll mp-roster' }, h('div', { class: 'roster' }, kits.map(k => { const K = SO.KITS[k], cv = h('canvas', { width: 112, height: 112 }); ui.portrait(cv, k, false); return h('div', { class: 'rchar' + (me.kit === k ? ' sel' : ''), style: '--rc:' + SO.ROLE_COLOR[K.role], title: K.desc, onclick: () => { SO.sfx.play('select'); change({ kit: k }); } }, cv, h('div', { class: 'rname' }, K.name)); })));
    const about = () => { const K = SO.KITS[me.kit]; return h('div', { class: 'mp-about' }, h('b', null, K.name + ', ' + K.title), ' ' + K.desc, me.kit === 'tally' ? ' (No contracts in multiplayer. You get two extra rerolls instead.)' : ''); };
    let pick;
    if (!S.link.peer && host) {
      const list = S.friends == null ? h('p', null, 'Loading your friends…') : !S.friends.length ? h('p', null, S.note || 'You have no friends on the arcade yet. Open Social on Rhett’s Arcade to add one.') : S.friends.slice().sort((a, b) => (b.online ? 1 : 0) - (a.online ? 1 : 0)).map(f => {
        const sent = S.asked[f.username], b = btn(sent ? 'Invited' : 'Invite', async () => { b.disabled = true; const mine = S; try { await SO.netApi('match/invite', { code: S.code, username: f.username }); mine.asked[f.username] = true; b.firstChild.textContent = 'Invited'; ui.toast('Invite sent to <b>' + esc(f.username) + '</b>. It’s in your arcade chat.', 'good'); } catch (e) { b.disabled = false; ui.toast(esc(e.message), 'boss'); } }, 'small primary', null, sent ? { disabled: true } : {});
        return h('div', { class: 'mp-friend' }, h('i', { class: f.online ? 'on' : '' }), h('b', null, f.username), h('span', null, f.game ? 'Playing ' + f.game.title : f.online ? 'Online' : 'Offline'), b);
      });
      pick = [h('h2', null, 'INVITE A FRIEND'), h('p', { class: 'mp-sub' }, 'They’ll get a Join match button in your chat on Rhett’s Arcade.'), h('div', { class: 'scroll' }, list)];
    } else if (!S.link.peer) pick = [h('h2', null, 'JOINING…'), h('p', null, 'Connecting you to the lobby.')];
    else if (S.mode === 'versus') pick = [h('h2', null, 'SAME SQUARE, FAIR FIGHT'), h('p', null, 'You’re both Pip, with 300 health and no modifiers. You get stronger by losing.')];
    else if (S.mode === 'coop') { const kits = SO.KIT_ORDER.filter(k => D().unlocks.kits.includes(k)); if (!kits.includes(me.kit)) me.kit = 'tinkerer'; pick = [h('h2', null, 'CHOOSE YOUR CHARACTER'), about(), roster(kits)]; }
    else {
      const side = (r, label, cls) => btn(label + (them.role === r ? ' (' + S.names[1 - S.seat] + ')' : ''), () => change({ role: me.role === r ? null : r }), cls + (me.role === r ? ' chosen' : ''), null, them.role === r ? { disabled: true } : {});
      pick = [h('h2', null, 'CLAIM A SIDE'), h('div', { class: 'mp-sides' }, side('square', 'Square', 'primary'), side('boss', 'Boss', 'boss')), me.role === 'square' ? about() : null, me.role === 'square' ? roster(SO.KIT_ORDER) : me.role === 'boss' ? h('p', null, BOSS_HOWTO) : h('p', null, 'Square gets every character. The boss is the one from the main game, with you at the controls.')];
    }
    const can = here && valid();
    S.view = 'lobby';
    ui.set(page('LOBBY', btn('Leave', () => { mp.leave(); ui.title(); }, 'small'),
      h('div', { class: 'mp-tabs' }, Object.keys(MODES).map(m => btn(MODES[m].glyph + ' ' + MODES[m].name, () => setMode(m), 'small ' + (S.mode === m ? MODES[m].color + ' chosen' : ''), null, host ? {} : { disabled: true })), h('span', null, host ? '' : S.names[0] + ' picks the mode')),
      h('div', { class: 'mp-lobby' },
        h('div', { class: 'mp-left' }, face(host ? me : them, 0), face(host ? them : me, 1), h('div', { class: 'panel mp-rules' }, h('h3', null, mode.name), h('ul', null, mode.rules.map(r => h('li', null, r)))),
          btn(me.ready ? 'Not ready' : 'Ready', () => change({ ready: !me.ready }), 'primary mp-ready', null, can || me.ready ? {} : { disabled: true }), h('small', null, !S.link.peer ? 'Waiting for a friend to join.' : !here ? 'Waiting for your friend to reconnect.' : !valid() ? 'You need one Square and one Boss.' : me.ready ? 'Waiting for ' + S.names[1 - S.seat] + '.' : 'Starts when you’re both ready.')),
        h('div', { class: 'panel mp-pick' }, pick))));
    const s2 = document.querySelector('.mp-pick .scroll'); if (s2) s2.scrollTop = top;
  }

  /* ---------------- a match ---------------- */
  function begin(m) {
    S.view = 'match'; S.me.ready = S.them.ready = false; const boss = m.mode === 'boss';
    X = { mode: m.mode, seed: m.seed, boss: m.boss, square: 1 - m.boss, kits: m.mode === 'versus' ? ['tinkerer', 'tinkerer'] : m.kits, round: 1, epoch: 0, score: [0, 0], bUps: [], ends: {}, early: {}, latePicks: [], bad: 0, revives: 0, time: 0 };
    X.runs = X.kits.map((kit, i) => ({ kit, pUps: [], bUps: [], challenges: [], seed: m.seed + i, round: 1, kitRandom: SO.KITS[kit].random ? together('kit' + i, () => G().rollKit(m.seed + i, SO.WEAPON_ORDER)) : null })); X.pens = [[], []];
    X.rolls = X.kits.map((kit, i) => MODES[m.mode].rerolls + (m.mode === 'versus' || (boss && i === X.boss) ? 0 : (SO.KITS[kit].rerolls || 0) + (kit === 'tally' ? 2 : 0)));
    if (m.mode !== 'versus' && !boss) { D().lastKit = S.me.kit; }
    keepTicking(true); count('matches'); SO.music.play('main'); SO.music.setDuck(1);
    if (boss) { X.round = 0; draft(null); } else startRound(); // Be the Boss opens with a pick each
  }
  // anything both computers work out for themselves goes through here, so they get the same answer
  const together = (key, fn) => { const r = SO.netRandom(SO.hash(X ? X.seed + ':' + key : key)); return SO.simulate(r, fn); };
  function buildOf(i) {
    const run = X.runs[i]; run.round = X.round || 1; const B = G().buildFor(X.mode === 'versus' ? Object.assign({}, run, { pUps: [] }) : run);
    if (X.mode === 'versus') { B.s.maxHp = SO.PVP.hp; B.maxWeapons = 4; for (const x of run.pUps) SO.applyPlayerUp(B, x.id); for (const id of X.pens[i]) PENALTIES[id].apply(B.s); }
    return B;
  }
  const isClassic = () => X.mode === 'boss' && !!(SO.KITS[X.kits[X.square]].flags || {}).original;
  function bossOf() { const bb = isClassic() ? SO.classicBossBuild() : SO.newBossBuild(); const r = X.mode === 'boss' && X.runs[X.square].kitRandom; if (r && r.bossUp) SO.applyBossUp(bb, r.bossUp); for (const x of X.bUps) SO.applyBossUp(bb, x.id); return bb; }
  const hexed = () => (X.mode === 'boss' ? [X.square] : [0, 1]).some(i => (SO.KITS[X.kits[i]].flags || {}).hex);
  const BALANCE = mp.BALANCE = { coopHp: 2.1, coopCd: 0.9, bossHp: r => 1.35 - 0.06 * r, bossCd: 1 };

  const bossHpMul = round => (X.mode === 'boss' ? BALANCE.bossHp(round) : BALANCE.coopHp) * (hexed() ? 1.3 : 1);
  function startRound() {
    X.epoch++; X.draft = null; const versus = X.mode === 'versus', boss = X.mode === 'boss', hex = !versus && hexed(), key = X.round + ':' + X.epoch;
    const ar = versus ? { id: SO.ARENA_ORDER[(X.seed + X.round) % SO.ARENA_ORDER.length], hazards: false } : SO.arenaForRound(X.round, 'standard', X.seed), finale = X.mode === 'coop' && X.round === MODES.coop.rounds;
    const W = mp.world = SO.makeNetWorld({
      kind: X.mode, seed: SO.hash(X.seed + ':fight:' + key), round: X.round, arena: ar.id, hazards: ar.hazards, finale, names: S.names.slice(), slots: boss ? [X.square] : [0, 1], builds: (boss ? [X.square] : [0, 1]).map(i => together('build' + i + key, () => buildOf(i))), bb: versus ? null : bossOf(),
      bossHpMul: versus ? 1 : bossHpMul(X.round), bossCdMul: (boss ? BALANCE.bossCd : BALANCE.coopCd) * (hex ? 0.85 : 1)
    });
    W.view = boss ? 0 : S.seat; W.piloting = boss && S.seat === X.boss; W.score = X.score; if (W.piloting) W.names = S.names.slice();
    if (!versus) Object.assign(W, { modeLabel: 'ROUND ' + X.round + '/' + MODES[X.mode].rounds, modeSub: boss ? ' · ' + S.names[X.square].toUpperCase() + ' ' + X.score[X.square] + '–' + X.score[X.boss] + ' ' + S.names[X.boss].toUpperCase() : ' · CO-OP', winText: 'BOSS DOWN!', winSub: finale ? 'YOU BEAT THE GAME TOGETHER' : 'ON TO ROUND ' + (X.round + 1) });
    X.lock = new SO.Lockstep(S.link, W, X.epoch, S.seat, X.early[X.epoch]); X.early = {}; X.done = false;
    G().state = 'net'; SO.input.clearBuffer(); hud(); if (W.piloting && X.round === 1) ui.toast('<b>You’re the boss!</b> ' + BOSS_HOWTO, 'boss', 9);
  }
  // nothing pauses in multiplayer, so Esc only opens a small panel over the fight
  function hud(asking) {
    const wait = h('div', { class: 'mp-wait' }); X.waitEl = wait;
    ui.set(h('div', { class: 'mp-over' + (asking ? ' asking' : '') }, wait, asking ? h('div', { class: 'panel modal mp-note' }, h('h2', null, 'LEAVE THE MATCH?'), h('p', null, 'The fight keeps going while this is open.'), h('div', { class: 'mp-btns' }, btn('Keep playing', () => hud(), 'primary', 'Esc'), btn('Leave match', () => { mp.leave(); G().toMenu(); ui.title(); }, 'boss'))) : null), e => { if (e.code === 'Escape') hud(!asking); });
  }
  mp.frame = function () { drawn = performance.now(); step(); };
  function step() {
    const W = mp.world, L = X && X.lock; if (!W || !L || X.draft) return; L.frame();
    if (W.winner !== null && !W.endCard) card(W); else if (W.kind === 'coop' && W.state === 'defeat' && !W.endCard) W.endCard = { text: 'BOTH DOWN', sub: 'THE BOSS WINS', good: false };
    if (L.bad && !X.told) { X.told = true; S.link.send({ k: 'bad', e: X.epoch }); replay(X.epoch); return; }
    if (X.waitEl) { const t = L.waitedFor(); X.waitEl.textContent = t > 0.6 ? 'Waiting for ' + S.names[1 - S.seat] + '…' : ''; }
    if (W.result && !X.done) { X.done = true; S.link.send({ k: 'end', e: X.epoch, w: outcome(W), h: W.hash() }); checkEnd(); }
  }
  const outcome = W => (X.mode === 'coop' ? (W.state === 'victory' ? 'team' : 'lost') : W.winner);
  function card(W) {
    if (W.kind === 'coop') return; const w = W.winner, draw = w === 'draw', me = w === S.seat;
    W.endCard = { text: draw ? 'DRAW!' : me ? 'YOU WIN!' : S.names[w].toUpperCase() + ' WINS', sub: W.timeUp ? 'TIME’S UP' : draw ? 'NOBODY SCORES' : 'ROUND ' + W.round, good: me };
  }
  // the two fights came out different (it should be very rare): play the round again rather than guess
  function replay(e) { if (!X || X.draft || e !== X.epoch) return; X.told = false; if (++X.bad > 3) { return stop('The two games couldn’t stay in step, so the match ended.'); } ui.toast('The games got out of step. Replaying the round.', 'boss'); startRound(); }
  function checkEnd() {
    const W = mp.world, m = X.ends[X.epoch]; if (!X.done || !m || X.draft) return; if (m.w !== outcome(W) || m.h !== W.hash()) return replay(X.epoch);
    delete X.ends[X.epoch]; X.lock = null; roundOver(m.w, W);
  }
  function roundOver(w, W) {
    const me = S.seat, mode = MODES[X.mode]; X.time += W.sides[0].stats.time;
    if (X.mode === 'coop') {
      if (W.revives[me]) count('revives', W.revives[me]);
      if (w === 'lost') return finish('lost'); const r = rec(); if (X.round > r.coopBest) { r.coopBest = X.round; SO.save.write(); }
      if (X.round >= mode.rounds) { count('coopWins'); return finish('team'); } return draft(w);
    }
    if (w !== 'draw') X.score[w]++; if (X.mode === 'boss' && w === me && me === X.boss) count('bossRounds');
    if (X.mode === 'versus') { if (w !== 'draw' && X.score[w] >= mode.goal) return finish(w); if (w === 'draw') { X.round++; return startRound(); } return draft(w); }
    if (X.round >= mode.rounds) return finish(X.score[0] > X.score[1] ? 0 : 1); draft(w);
  }

  /* ---------------- upgrades between rounds ---------------- */
  // Everyone's choices are worked out on both computers; only the chosen card is sent.
  function draft(winner) {
    const t = [], add = (slot, kind) => t.push({ slot, kind, roll: 0, pick: null });
    if (X.mode === 'versus') { add(1 - winner, 'player'); add(1 - winner, 'penalty'); } else if (X.mode === 'boss') { add(X.square, 'player'); add(X.boss, 'boss'); } else { add(0, 'player'); add(1, 'player'); add(X.round % 2, 'boss'); }
    mp.world = null; X.lock = null; G().state = 'workshop'; X.draft = { tasks: t, winner, late: X.latePicks, builds: X.runs.map((r, i) => buildOf(i)), bb: X.mode === 'versus' ? null : bossOf() }; X.latePicks = []; settle();
  }
  function offers(t, roll) {
    const d = X.draft; return together(['offer', t.kind, t.slot, X.round, X.epoch, roll].join(':'), () => {
      const rng = SO.RNG((Math.random() * 4294967296) >>> 0), B = d.builds[t.slot], round = Math.max(1, X.round);
      if (t.kind === 'player') return SO.offerPlayer(B, rng, X.mode === 'versus' ? 12 : B.s.cards, { round, unlockedWeapons: SO.WEAPON_ORDER, exclude: [] }).filter(id => X.mode !== 'versus' || !NOT_PVP.has(id)).slice(0, X.mode === 'versus' ? 3 : 4);
      if (t.kind === 'boss') return SO.offerBoss(d.bb, rng, 3, { round, B: d.builds[X.mode === 'boss' ? X.square : t.slot], orig: isClassic() });
      const had = X.pens[d.winner]; return M.shuffle(Object.keys(PENALTIES).filter(id => had.filter(x => x === id).length < PENALTY_MAX), rng).slice(0, 3);
    });
  }
  function settle() {
    const d = X.draft;
    for (const m of d.late.splice(0)) { // their choices, checked against what they were really offered
      const i = m.t, t = own(d.tasks, String(i)) ? d.tasks[i] : null; if (m.r !== X.round || !t || t.slot === S.seat || t.pick || !Number.isInteger(m.roll) || m.roll < 0 || m.roll > X.rolls[t.slot] || !offers(t, m.roll).includes(m.id)) continue;
      t.pick = m.id; X.rolls[t.slot] -= m.roll;
    }
    if (d.tasks.every(t => t.pick)) {
      for (const t of d.tasks) { if (t.kind === 'player') X.runs[t.slot].pUps.push({ id: t.pick, round: X.round }); else if (t.kind === 'boss') X.bUps.push({ id: t.pick, round: X.round }); else X.pens[d.winner].push(t.pick); }
      X.round++; const said = d.tasks.filter(t => t.slot !== S.seat).map(t => '<b>' + esc(S.names[t.slot]) + '</b> chose ' + esc(nameOf(t)) + (t.kind === 'penalty' ? ' for you' : t.kind === 'boss' && X.mode === 'coop' ? ' for the boss' : '')); startRound(); said.forEach(s => ui.toast(s, 'good', 5)); return;
    }
    if (d.shown !== d.tasks.find(t => t.slot === S.seat && !t.pick) || !d.shown) screen();
  }
  const nameOf = t => (t.kind === 'player' ? SO.PLAYER_UP : t.kind === 'boss' ? SO.BOSS_UP : PENALTIES)[t.pick].name;
  function penaltyCard(id, i, had) { const p = PENALTIES[id]; return h('div', { class: 'card panel boss', 'data-i': i }, h('div', { class: 'key' }, i + 1), h('div', { class: 'mp-pen' }, '−'), h('div', { class: 'type' }, 'Penalty'), h('h3', null, p.name), h('p', { class: 'desc' }, p.desc), h('div', { class: 'meta' }, h('div', null, 'Stack ' + (had + 1) + '/' + PENALTY_MAX))); }
  function screen() {
    const d = X.draft, t = d.shown = d.tasks.find(x => x.slot === S.seat && !x.pick), foe = S.names[1 - S.seat], shown = d.bb && Object.assign({}, d.bb, { hpMul: bossHpMul(X.round + 1) }), score = X.mode === 'coop' ? 'ROUND ' + X.round + '/' + MODES.coop.rounds + ' CLEARED' : S.names[0] + ' ' + X.score[0] + ' – ' + X.score[1] + ' ' + S.names[1];
    const quit = btn('Leave match', () => { if (confirm('Leave the match?')) { mp.leave(); G().toMenu(); ui.title(); } }, 'small');
    const B = d.builds[X.mode === 'boss' ? X.square : S.seat], left = ui.playerPanel(B, X.mode === 'boss' && S.seat === X.boss ? 'THEIR BUILD' : 'YOUR BUILD'), right = X.mode === 'versus' ? ui.playerPanel(d.builds[1 - S.seat], 'THEIR BUILD') : ui.bossPanel(shown, X.round + 1);
    let center, keys = null;
    if (!t) center = h('div', { class: 'ws-center mp-waiting' }, h('h2', { class: 'ws-title' }, d.winner === S.seat && X.mode === 'versus' ? 'YOU WON THAT ROUND' : 'YOU’RE SET'), h('div', { class: 'ws-sub' }, foe + ' is choosing' + (X.mode === 'versus' ? ' an upgrade, then a small penalty for you…' : '…')));
    else {
      const ids = offers(t, t.roll); let sel = -1; const cards = h('div', { class: 'cards n' + ids.length }), go = btn('Select a card', () => take(), t.kind === 'player' ? 'primary' : 'boss', 'Enter', { disabled: true });
      const take = () => { if (sel < 0 || t.pick || performance.now() < ui.lockUntil) return; SO.sfx.play('confirm'); t.pick = ids[sel]; X.rolls[t.slot] -= t.roll; S.link.send({ k: 'pick', r: X.round, t: d.tasks.indexOf(t), id: t.pick, roll: t.roll }); settle(); };
      const choose = i => { if (i < 0 || i >= ids.length || performance.now() < ui.lockUntil) return; if (sel === i) return take(); sel = i; SO.sfx.play('select');[...cards.children].forEach((c, j) => c.classList.toggle('sel', j === i)); go.disabled = false; go.firstChild.textContent = 'Confirm: ' + nameOf({ kind: t.kind, pick: ids[i] }); };
      const can = t.kind !== 'penalty' && X.rolls[t.slot] > t.roll, reroll = () => { if (!can) return SO.sfx.play('deny'); t.roll++; screen(); };
      ids.forEach((id, i) => { const c = t.kind === 'player' ? ui.playerCard(id, B, i, ids.length) : t.kind === 'boss' ? ui.bossCard(id, shown, B, i, X.round) : penaltyCard(id, i, X.pens[d.winner].filter(x => x === id).length); if (X.mode === 'boss' && t.kind === 'boss') { c.querySelectorAll('.hint').forEach(x => x.remove()); c.querySelector('.ribbon').textContent = 'FOR YOU'; } c.addEventListener('click', () => choose(i)); cards.append(c); });
      const who = t.kind === 'player' || X.mode === 'boss' ? ['Choose an upgrade for ', 'YOU', X.mode === 'boss' && t.kind === 'boss' ? 'boss' : 'you'] : t.kind === 'boss' ? ['Your turn to choose for ', 'THE BOSS', 'boss'] : ['Choose a small penalty for ', foe, 'boss'];
      center = h('div', { class: 'ws-center' }, h('h2', { class: 'ws-title' }, who[0], h('span', { class: who[2] }, who[1])), h('div', { class: 'ws-sub' }, t.kind === 'penalty' ? 'It lasts for the rest of the match.' : 'You keep every upgrade for the rest of the match.'), cards,
        h('div', { class: 'ws-actions' }, t.kind === 'penalty' ? null : btn('Reroll (' + (X.rolls[t.slot] - t.roll) + ' left)', reroll, 'small', 'R', can ? {} : { disabled: true }), go));
      keys = e => { const n = parseInt(e.key, 10); if (n) choose(n - 1); else if (e.code === 'Enter') take(); else if (e.code === 'KeyR' && t.kind !== 'penalty') reroll(); }; ui.lockUntil = performance.now() + 650;
    }
    ui.set(h('div', { class: 'ws' }, h('div', { class: 'ws-head' }, h('div', { class: 'ws-step on you' }, MODES[X.mode].name.toUpperCase()), h('div', { class: 'ws-heal' }, score), quit), h('div', { class: 'ws-body' }, left, center, right)), keys);
  }

  /* ---------------- the end ---------------- */
  function finish(w) {
    const me = S.seat, mode = X.mode, won = w === 'team' || w === me, score = X.score, foe = S.names[1 - me], round = X.round, mins = Math.floor(X.time / 60) + ':' + String(Math.floor(X.time % 60)).padStart(2, '0');
    if (mode === 'versus' && won) { count('versusWins'); if (!score[1 - me]) count('versusShutouts'); } if (mode === 'boss' && won) count(me === X.boss ? 'bossWins' : 'squareWins');
    SO.sfx.play(won ? 'victory' : 'defeat'); menuState(); S.view = 'end';
    ui.set(h('div', { class: 'screen dim' }, h('div', { class: 'panel modal mp-note mp-end' }, h('h1', null, w === 'team' ? 'YOU DID IT!' : w === 'lost' ? 'THE BOSS WINS' : won ? 'YOU WIN!' : foe + ' WINS'),
      h('p', null, mode === 'coop' ? (w === 'team' ? 'All ten bosses beaten together, in ' + mins + ' of fighting.' : 'You reached round ' + round + ' together.') : S.names[0] + ' ' + score[0] + ' – ' + score[1] + ' ' + S.names[1]), h('div', { class: 'mp-btns' }, btn('Back to lobby', () => { S.view = 'lobby'; lobby(); }, 'primary'), btn('Leave', () => { mp.leave(); ui.title(); })))));
    X = null; tell();
  }

  /* Browsers stop drawing a tab that's covered or in the background, which would leave the other player
     waiting. A worker's timer isn't slowed down, so it steps in whenever drawing has stopped. */
  let ticker = null, drawn = 0;
  function keepTicking(on) {
    if (on && !ticker) { ticker = new Worker('js/tick-worker.js'); ticker.onmessage = () => { if (G().state === 'net' && performance.now() - drawn > 60) step(); }; }
    else if (!on && ticker) { ticker.terminate(); ticker = null; }
  }
  window.addEventListener('pagehide', () => { if (S && S.link && S.link.peer) S.link.send({ k: 'bye' }); });
  mp.debug = () => ({ S, X });
})();
