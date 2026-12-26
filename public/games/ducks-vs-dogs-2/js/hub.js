/* Ducks vs. Dogs 2 — title screen, the Modes / Challenges / Minigames menus, Duck Draft cards and extra-mode results. */
(function (D) {
  'use strict';
  const G = D.G, A = D.Audio, S = D.Save, B = D.Battle, UI = D.UI, M = D.Mini;
  const $ = id => document.getElementById(id);
  const { esc, coinsHtml, portrait, trophyBadge, trophyNote, defeatTip } = UI.help;
  const MEDAL = ['', '🥉', '🥈', '🥇'];
  const medals = n => '<span class="medals">' + [1, 2, 3].map(k => '<i class="' + (n >= k ? 'on' : '') + '">' + MEDAL[k] + '</i>').join('') + '</span>';

  /* ------------------------------------------------------------ TITLE */
  // the next level to play, or null once the campaign is done
  function nextLevel() { const id = D.CAMPAIGN.find(k => !S.isCleared(k)); return id ? D.LEVEL[id] : null; }
  UI.title = function () {
    B.cleanup(); M.stop();
    UI.show('title');
    const next = nextLevel(), started = Object.keys(S.data.cleared).length > 0, w = next ? next.w : 1;
    // your own flock stands on the island
    const flock = (S.data.loadout || []).filter(id => S.owns(id) && id !== 'raft').concat(['puddle', 'bread', 'reed', 'frost', 'double']).filter((id, i, a) => a.indexOf(id) === i).slice(0, 4);
    G.diorama(w, { ducks: flock, dogs: [['mutt', 'pogo', 'helmet'], ['sneaky', 'digger', 'mutt'], ['snorkel', 'skater', 'mutt'], ['husky', 'samoyed', 'helmet'], ['knight', 'catapult', 'chihuahua'], ['phantom', 'werewoof', 'mummy']][w - 1], shift: 0.235, lookY: 0.4 });
    A.music(5);
    S.checkTrophies(); S.save();
    const done = D.CAMPAIGN.filter(id => S.isCleared(id)).length;
    const modesOpen = D.MODES.filter(m => S.modeOpen(m.id)).length, chOpen = D.CHALLENGES.filter(D.challengeOpen).length;
    const tile = (cls, act, icon, name, sub, badge) => '<button class="tile ' + cls + '" ' + act + '>' + portrait(icon, 'tile-pt') + '<span><b>' + name + '</b><small>' + sub + '</small></span>' + (badge ? '<em class="badge new">' + badge + '</em>' : '') + '</button>';
    const dailyOpen = S.modeOpen('daily'), streak = S.dailyStreak(), today = dailyOpen ? D.dailyLevel() : null;
    const daily = !dailyOpen ? tile('t-daily locked', 'disabled', 'duck:lantern', 'Daily Pond', 'Clear level 1-3 to unlock')
      : tile('t-daily', 'data-act="mode" data-id="daily"', 'duck:' + today.forced[1], 'Daily Pond', S.dailyDone() ? 'Won today ✓ · ' + streak + '-day streak' : D.TWISTS[today.twist].icon + ' ' + D.TWISTS[today.twist].name + (streak ? ' · ' + streak + '-day streak' : ' · +' + D.dailyCoins(1) + ' coins'), S.dailyDone() ? '' : 'TODAY');
    $('screen-title').innerHTML =
      '<div class="title-col"><div class="logo"><div class="logo-top">DUCKS</div><div class="logo-vs">vs.</div><div class="logo-bot">DOGS<span class="logo-2">2</span></div></div>' +
      '<div class="title-menu">' +
      '<button class="play" data-act="play">' + portrait(next && next.boss ? 'boss:' + next.boss : 'duck:' + flock[0], 'play-pt') +
      '<span><b>' + (!started ? 'Start Adventure' : next ? 'Continue Adventure' : 'World Map') + '</b><small>' + (next ? next.id + ' · ' + esc(next.name) : 'All six worlds saved!') + '</small><span class="bar"><i style="width:' + Math.round(done / D.CAMPAIGN.length * 100) + '%"></i></span></span><span class="go">▶</span></button>' +
      '<div class="tiles">' + daily +
      tile('t-modes', 'data-act="hub" data-tab="modes"', 'dog:helmet', 'Modes', modesOpen ? modesOpen + ' of ' + D.MODES.length + ' unlocked' : 'First one after 1-3') +
      tile('t-chal', 'data-act="hub" data-tab="challenges"', 'dog:knight', 'Challenges', chOpen ? S.challengeMedals() + ' / ' + D.CHALLENGES.length * 3 + ' medals' : 'First one after 1-6') +
      tile('t-mini', 'data-act="hub" data-tab="minis"', 'goose', 'Minigames', S.miniMedals() + ' / ' + D.MINIS.length * 3 + ' medals', Object.keys(S.data.modes.mini).length ? '' : 'NEW') + '</div>' +
      '<div class="row title-row"><button class="btn small" data-act="guide">📖 Field Guide</button><button class="btn small rel" data-act="trophies">🏆 Trophies' + trophyBadge() + '</button><button class="btn small" data-act="settings">⚙ Settings</button></div>' +
      '</div><div class="title-foot">v' + D.VERSION + (S.storageOk ? ' · Saves by itself' : ' · Storage is blocked, so progress won\'t be kept') + '</div></div>' + coinsHtml();
    UI.whatsNew();
  };
  UI.whatsNew = function () {
    const d = S.data, got = d.updateNote || [], veteran = Object.keys(d.cleared).length > 0, seen = d.seenV13;
    d.seenV13 = true; d.updateNote = null; S.save();
    if (seen || !veteran) return;
    UI.modal('<div class="burst">UPDATE 1.3!</div><h2>Play It Your Way</h2>' +
      (got.length ? '<p><b>You already beat the levels that award these ducks, so they\'re yours:</b></p><div class="row">' + got.map(id => '<div class="mini-duck">' + portrait('duck:' + id) + '<small>' + D.DUCKS[id].name + '</small></div>').join('') + '</div>' : '') +
      '<ul class="news"><li>🎮 <b>New modes:</b> Daily Pond, Duck Draft, Last Stand, Custom Pond, and Bad Dogs, where you play as the dogs</li><li>🥇 <b>12 challenges</b> with bronze, silver and gold medals</li><li>🎳 <b>5 minigames:</b> Bonk Arcade, Bread Catch, Goose Bowling, Pond Dash and Quack Match</li><li>🏆 <b>9 new trophies</b>, and a new main menu to find it all</li></ul>' +
      '<button class="btn primary" data-act="closemodal">Let\'s go!</button>');
  };

  /* ------------------------------------------------------------ MENUS */
  const TABS = { modes: '🎮 Modes', challenges: '🥇 Challenges', minis: '🎳 Minigames' };
  const lock = req => '<small class="lk">🔒 Clear level ' + req + '</small>';
  function modeStat(id) {
    const m = S.data.modes, E = S.data.endless;
    return { daily: () => (S.dailyDone() ? 'Won today ✓' : 'Today\'s twist: ' + D.TWISTS[D.dailyLevel().twist].name) + ' · Best streak ' + m.daily.best,
      draft: () => 'Best ' + m.draft.best + ' / 8 rounds · Wins ' + m.draft.wins, stand: () => 'Best ' + m.stand.best + ' / 5 rounds · Wins ' + m.stand.wins,
      heist: () => S.heistsDone() + ' / ' + D.HEISTS.length + ' heists', custom: () => 'Ponds saved: ' + m.custom.wins, endless: () => 'Best wave ' + E.best, rumble: () => S.isCleared('rumble') ? 'Cleared ✓' : 'Not beaten yet' }[id]();
  }
  function head(title, sub, act, extra) { return '<div class="topbar"><button class="btn small" data-act="' + act + '"' + (extra || '') + '>⟵ Back</button><div class="map-title"><b>' + title + '</b><small>' + sub + '</small></div>' + coinsHtml() + '</div>'; }
  UI.hub = function (tab) {
    B.cleanup(); M.stop();
    tab = UI.hubTab = tab || UI.hubTab || 'modes';
    UI.show('hub');
    G.diorama({ modes: 5, challenges: 6, minis: 1, heist: 2, custom: S.data.modes.custom.w }[tab] || 1, { ducks: ['puddle'], dogs: ['mutt'], lookY: 2.4 });
    A.music(5);
    if (tab === 'heist') return heists();
    if (tab === 'custom') return custom();
    let cards;
    if (tab === 'modes') cards = D.MODES.map(m => { const on = S.modeOpen(m.id); return '<button class="mode ' + (on ? '' : 'locked') + '" style="--c:' + m.color + '" data-act="mode" data-id="' + m.id + '" ' + (on ? '' : 'disabled') + '>' + portrait(m.icon, 'mode-pt') + '<span><b>' + m.name + '</b><p>' + m.desc + '</p>' + (on ? '<small>' + modeStat(m.id) + '</small>' : lock(m.req)) + '</span></button>'; });
    else if (tab === 'challenges') cards = D.CHALLENGES.map(c => { const on = D.challengeOpen(c), got = S.data.modes.challenge[c.id] || 0; return '<button class="mode ' + (on ? '' : 'locked') + '" style="--c:' + (got === 3 ? '#ffe28a' : '#d9ecff') + '" data-act="challenge" data-id="' + c.id + '" ' + (on ? '' : 'disabled') + '><span class="mode-ico">' + c.icon + '</span><span><b>' + c.name + '</b><p>' + c.story + '</p>' + (on ? medals(got) + '<small>+' + c.coins + ' coins per medal</small>' : lock(c.req)) + '</span></button>'; });
    else cards = D.MINIS.map(m => { const r = S.data.modes.mini[m.id]; return '<button class="mode" style="--c:' + m.color + '" data-act="mini" data-id="' + m.id + '">' + portrait(m.icon, 'mode-pt') + '<span><b>' + m.name + '</b><p>' + m.desc + '</p>' + medals(r ? r.medal : 0) + '<small>' + (r && r.best ? 'Best ' + r.best + ' · ' : '') + 'Gold ' + m.medals[2] + '</small></span></button>'; });
    $('screen-hub').innerHTML = head(TABS[tab].slice(3), { modes: 'New ways to defend (or raid) the pond', challenges: 'Twisted rules, your own team, three medals each', minis: 'Quick games for quick wings' }[tab], 'title') +
      '<div class="wtabs">' + Object.keys(TABS).map(t => '<button class="wtab ' + (t === tab ? 'on' : '') + '" data-act="hub" data-tab="' + t + '">' + TABS[t] + '</button>').join('') + '</div><div class="hub-grid">' + cards.join('') + '</div>';
  };
  function heists() {
    $('screen-hub').innerHTML = head('Bad Dogs', 'Get a dog through every lane and steal all five loaves', 'hub', ' data-tab="modes"') +
      '<div class="hub-body"><div class="panel hub-how"><b>How it works</b> Pick a dog, then click an orange tile. Dogs cost treats, and you only get what you start with, plus <b>75 for eating a baker</b> and 15 for any other duck. Run out with bread left and the ducks win.</div><div class="hub-grid in">' +
      D.HEISTS.map((h, i) => { const on = D.heistOpen(i), got = S.data.modes.heist[h.id]; return '<button class="mode ' + (on ? '' : 'locked') + '" style="--c:' + (got ? '#c8f2b0' : '#ffd2b8') + '" data-act="heist" data-i="' + i + '" ' + (on ? '' : 'disabled') + '><span class="mode-ico">' + (got ? '🍞' : on ? h.n : '🔒') + '</span><span><b>' + h.short + '</b><p>' + h.story + '</p><span class="crew">' + h.dogs.map(d => portrait('dog:' + d, 'fc-pt')).join('') + '</span><small>' + (got ? 'Stolen ✓' : on ? h.start + ' treats' : 'Finish heist ' + i + ' first') + '</small></span></button>'; }).join('') + '</div></div>';
  }
  function custom() {
    const c = S.data.modes.custom, seg = (label, list, key) => '<h4>' + label + '</h4><div class="row left">' + list.map((n, i) => '<button class="btn small ' + (c[key] === i ? 'primary' : '') + '" data-act="custom" data-k="' + key + '" data-v="' + i + '">' + n + '</button>').join('') + '</div>';
    $('screen-hub').innerHTML = head('Custom Pond', 'Build your own fight', 'hub', ' data-tab="modes"') +
      '<div class="hub-body"><div class="panel custom"><h4>Place</h4><div class="row left">' + D.PLACES.slice(1).map((p, i) => { const on = S.worldUnlocked(i + 1); return '<button class="btn small ' + (c.w === i + 1 ? 'primary' : '') + '" data-act="custom" data-k="w" data-v="' + (i + 1) + '" ' + (on ? '' : 'disabled') + '>' + (on ? '' : '🔒 ') + p.name + '</button>'; }).join('') + '</div>' +
      seg('Difficulty', D.CUSTOM_LEVELS.map(l => l.name), 'level') + seg('Length', D.CUSTOM_LENGTHS.map(l => l.name + ' · ' + l.waves + ' waves'), 'len') +
      '<h4>Twists <small>' + c.twists.length + ' / 3</small></h4><div class="twists">' + D.TWIST_ORDER.map(id => { const t = D.TWISTS[id], on = c.twists.indexOf(id) >= 0; return '<button class="twist ' + (on ? 'on' : '') + '" data-act="custom" data-k="twist" data-v="' + id + '" ' + (!on && c.twists.length >= 3 ? 'disabled' : '') + '><i>' + t.icon + '</i><span><b>' + t.name + '</b><small>' + t.desc + '</small></span></button>'; }).join('') + '</div>' +
      '<div class="lo-actions"><b class="prize">Prize: <span class="coin-ico"></span> ' + D.customCoins(c) + '</b><button class="btn big primary" data-act="customgo">Pick your team ▶</button></div></div></div>';
  }
  UI.rewardText = function (lv) {
    const m = S.data.modes;
    if (lv.special === 'daily') return S.dailyDone() ? 'Already won today. Replays pay 20 coins.' : 'Win today: <b>' + D.dailyCoins(S.dailyStreak() + 1) + ' coins</b> · day ' + (S.dailyStreak() + 1) + ' of your streak';
    if (lv.special === 'draft') return '8 coins per round · ' + (m.draft.wins ? 40 : '<b>250</b>') + ' more for a win · Best ' + m.draft.best + ' / 8';
    if (lv.special === 'stand') return '12 coins per round · ' + (m.stand.wins ? 40 : '<b>250</b>') + ' more for a win · Best ' + m.stand.best + ' / 5';
    if (lv.special === 'custom') return 'Win: <b>' + lv.pay + ' coins</b>';
    const got = m.challenge[lv.id] || 0;
    return '<span class="medal-list">' + D.challengeRules(lv).map((t, i) => '<span class="' + (got > i ? 'done' : '') + '">' + MEDAL[i + 1] + ' ' + t + (got > i ? ' ✓' : ' <small>+' + lv.coins + '</small>') + '</span>').join('') + '</span>';
  };

  /* ------------------------------------------------------------ DUCK DRAFT */
  UI.draft = function (offers, round, total) {
    UI.modal('<div class="burst">ROUND ' + round + ' OF ' + total + ' CLEARED!</div><h2>Pick a card</h2><div class="draft">' + offers.map((o, i) => {
      const d = o.duck ? D.DUCKS[o.duck] : D.PERKS[o.perk];
      return '<button class="dcard ' + (o.duck ? 'duck' : 'perk') + '" data-act="draftpick" data-i="' + i + '"><em>' + (o.duck ? 'NEW DUCK' : 'BOOST') + '</em>' + (o.duck ? portrait('duck:' + o.duck, 'dcard-pt') : '<span class="dcard-ico">' + d.icon + '</span>') + '<b>' + d.name + '</b>' + (o.duck ? '<small>🍞 ' + Math.round(d.cost * B.costK / 5) * 5 + '</small>' : '') + '<p>' + esc(d.desc) + '</p></button>';
    }).join('') + '</div>', 'wide');
  };
  UI.takeDraft = function (i) { if (B.takeDraft(i)) { UI.closeModal(); A.play('buy'); B.banner('NEXT ROUND!', 1.8); } };

  /* ------------------------------------------------------------ RESULTS */
  const lineList = lines => lines.length ? '<ul class="res-lines">' + lines.map(l => '<li><span>' + esc(l[0]) + '</span><b>+' + l[1] + '</b></li>').join('') + '</ul>' : '';
  UI.specialEnd = function (res) {
    const lv = res.level, life = S.data.life;
    if (lv.special !== 'heist') { life.kills += res.stats.kills; life.qp += res.stats.qp; }
    if (res.win) life.wins++;
    const out = D.bookResult(res);
    S.save();
    const title = lv.special === 'heist' ? (res.win ? 'BREAD STOLEN!' : 'BAD LUCK, BAD DOGS') : res.win ? 'POND SAVED!' : 'THE DOGS GOT THROUGH!';
    let sub = esc(lv.name);
    if (out.rounds != null && !res.win) sub = 'You cleared <b>' + out.rounds + '</b> of ' + lv.waves / (lv.draftEvery || lv.gateEvery) + ' rounds' + (out.record ? ': <b>new record!</b>' : '');
    else if (lv.special === 'heist' && !res.win) sub = res.loaves + (res.loaves === 1 ? ' loaf' : ' loaves') + ' left to steal. ' + esc(res.reason || '');
    else if (!res.win) sub = esc(res.reason || '');
    const i = lv.special === 'heist' ? D.HEISTS.indexOf(lv) : -1, more = res.win && i >= 0 && i < D.HEISTS.length - 1;
    const tip = { heist: 'Send cheap dogs into lanes with bakers first: eating them pays for the rest.', stand: 'Spread your crumbs over all five lanes first, then double up.', draft: 'An early damage duck is worth more than a boost. Boosts pay off once your lanes are full.' }[lv.special] || defeatTip(lv);
    const ownTeam = !lv.forced && lv.special !== 'heist';
    UI.show('result');
    $('screen-result').innerHTML = '<div class="modal-card result"><h1 class="res-title ' + (res.win ? '' : 'bad') + '">' + title + '</h1><p class="res-sub">' + sub + '</p>' +
      (out.medal ? '<div class="res-medal">' + MEDAL[out.medal] + '</div>' : '') + lineList(out.lines) +
      (out.total ? '<div class="res-coins">+' + out.total + ' coins <small>(' + S.data.coins.toLocaleString() + ' total)</small></div>' : '') +
      (res.win ? '' : '<div class="tips"><b>Coach Quackers says:</b><p>' + esc(tip) + '</p></div>') + trophyNote() +
      '<div class="row">' + (more ? '<button class="btn big primary" data-act="heist" data-i="' + (i + 1) + '">Next heist ▶</button>' : '<button class="btn big ' + (res.win ? '' : 'primary') + '" data-act="again">↻ ' + (res.win ? 'Play again' : 'Try again') + '</button>') +
      (ownTeam ? '<button class="btn" data-act="changeteam">Change team</button>' : '') + '<button class="btn ' + (res.win && !more ? 'primary' : '') + '" data-act="leave">Done</button></div></div>';
  };
  UI.miniEnd = function (id, score) {
    const r = D.bookMini(id, score), I = D.miniInfo(id), next = I.medals.find(m => score < m);
    S.save();
    UI.hubTab = 'minis';
    G.diorama(1, { ducks: ['puddle', 'bread', 'frost'], dogs: ['mutt'], lookY: 1.2 });
    UI.show('result');
    if (r.medal) A.play('buy');
    $('screen-result').innerHTML = '<div class="modal-card result"><h1 class="res-title">' + I.name.toUpperCase() + '</h1><div class="res-medal">' + (MEDAL[r.medal] || '🦆') + '</div><div class="res-score">' + score + '</div>' +
      '<p class="res-sub">' + (r.record ? '<b>New best!</b> ' : 'Best ' + r.best + '. ') + (next ? next - score + ' more for ' + ['bronze', 'silver', 'gold'][I.medals.indexOf(next)] + '.' : 'Gold! Nothing left to prove.') + '</p>' + lineList(r.lines) +
      (r.total ? '<div class="res-coins">+' + r.total + ' coins</div>' : '') + trophyNote() +
      '<div class="row"><button class="btn big primary" data-act="mini" data-id="' + id + '">↻ Play again</button><button class="btn" data-act="hub" data-tab="minis">Minigames</button></div></div>';
  };

  /* ------------------------------------------------------------ ACTIONS */
  function startNow(lv, tab) {
    UI.closeModal(); UI.menuTab = tab; UI.lv = lv; UI.lastTeam = (lv.forced || []).slice(); UI.lastSnacks = [];
    UI.show('battle'); B.start(lv, UI.lastTeam);
  }
  UI.hubAct = function (act, ds) {
    const c = S.data.modes.custom;
    switch (act) {
      case 'play': A.play('click'); UI.map((nextLevel() || {}).w); break;
      case 'hub': A.play('click'); UI.hub(ds.tab); break;
      case 'mode':
        if (!S.modeOpen(ds.id)) return;
        A.play('quack');
        if (ds.id === 'heist' || ds.id === 'custom') UI.hub(ds.id);
        else if (ds.id === 'endless' || ds.id === 'rumble') UI.openLevel(ds.id);
        else UI.openSpecial({ daily: () => D.dailyLevel(), draft: D.draftLevel, stand: D.standLevel }[ds.id](), 'modes');
        break;
      case 'challenge': { const lv = D.CHALLENGES.find(k => k.id === ds.id); if (lv && D.challengeOpen(lv)) { A.play('quack'); UI.openSpecial(lv, 'challenges'); } break; }
      case 'heist': if (D.heistOpen(+ds.i)) { A.play('bark', 1.1); startNow(D.HEISTS[+ds.i], 'heist'); } break;
      case 'custom':
        if (ds.k === 'twist') { const at = c.twists.indexOf(ds.v); if (at >= 0) c.twists.splice(at, 1); else if (c.twists.length < 3) c.twists.push(ds.v); }
        else c[ds.k] = +ds.v;
        S.save(); A.play('click'); { const el = document.querySelector('.hub-body'), y = el ? el.scrollTop : 0; if (ds.k === 'w') UI.hub('custom'); else custom(); document.querySelector('.hub-body').scrollTop = y; }
        break;
      case 'customgo': { const lv = D.customLevel(c); lv.pay = D.customCoins(c); A.play('quack'); UI.openSpecial(lv, 'custom'); break; }
      case 'again': {
        // a fresh draft, daily or custom pond is dealt again; everything else simply restarts
        const lv = UI.lv.special === 'draft' ? D.draftLevel() : UI.lv;
        UI.lv = lv; UI.lastSnacks = []; UI.show('battle'); B.start(lv, UI.lastTeam); break;
      }
      case 'draftpick': UI.takeDraft(+ds.i); break;
      case 'mini': A.play('click'); M.start(ds.id); break;
      case 'minipause': M.pause(true); break;
      case 'miniresume': M.pause(false); break;
      case 'miniquit': UI.hub('minis'); break;
      case 'minicard': M.card(+ds.i); break;
    }
  };
})(window.DVD);
