(() => {
  const standaloneGame = document.currentScript?.dataset.game;
  if (standaloneGame && window.top !== window) return;
  const toggle = document.querySelector('#online-toggle');
  const counter = document.querySelector('#online-count');
  const panel = document.querySelector('#online-games');
  const list = document.querySelector('#online-game-list');
  const note = document.querySelector('#online-note');

  let visitor;
  try {
    visitor = localStorage.getItem('rhetts-arcade-visitor');
    if (!/^[0-9a-f-]{36}$/i.test(visitor || '')) {
      visitor = crypto.randomUUID();
      localStorage.setItem('rhetts-arcade-visitor', visitor);
      visitor = localStorage.getItem('rhetts-arcade-visitor') || visitor;
    }
  } catch {
    visitor = crypto.randomUUID();
  }
  const endpoint = '/api/presence';
  const interval = 10000;
  const lifetime = 35000;
  const idleLimit = 5 * 60 * 1000;
  let lastActivity = Date.now();
  let session = null;
  let game = standaloneGame || null;
  let pending = null;
  let refreshAgain = false;
  let lastUpdate = 0;
  let pageActive = true;

  const PFPS = ['researcher', 'captain-duck', 'boss-square', 'astronaut', 'cabinet'];
  const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    if (cls) el.className = cls;
    if (text !== undefined) el.textContent = text;
    return el;
  };
  function avatar(player) {
    const box = node('span', 'online-avatar');
    if (PFPS.includes(player.avatar)) {
      const img = node('img');
      img.src = '/pfps/' + player.avatar + '.svg';
      img.alt = '';
      box.append(img);
    } else {
      box.textContent = (player.username || '?').charAt(0).toUpperCase();
      box.classList.add('online-initial');
    }
    return box;
  }
  function row(face, name, doing, playing, extra) {
    const item = node('li', 'online-row' + (playing ? ' online-playing' : ''));
    const copy = node('span', 'online-copy');
    const who = node('strong', 'online-name');
    who.append(name);
    if (extra) who.append(extra);
    copy.append(who, node('span', 'online-doing', doing));
    item.append(face, copy);
    return item;
  }
  function render(data) {
    if (!counter) return;
    counter.textContent = data.online.toLocaleString() + ' online';
    // Older servers only send per-game counts.
    if (!Array.isArray(data.players)) {
      list.replaceChildren(...data.games.map(entry => row(node('span', 'online-avatar online-guest', '★'), entry.title,
        entry.players.toLocaleString() + (entry.players === 1 ? ' player' : ' players'), true)));
      note.textContent = data.games.length ? '' : 'No games have active players.';
      return;
    }
    const rows = data.players.map(player => {
      const level = node('span', 'online-level', 'Lv ' + player.level);
      const name = document.createDocumentFragment();
      name.append(player.username);
      if (player.you) name.append(node('span', 'online-you', ' (you)'));
      return row(avatar(player), name, player.game ? 'Playing ' + player.game : 'Browsing the arcade', !!player.game, level);
    });
    for (const group of data.guests || []) {
      const label = group.players === 1 ? 'Guest' : group.players.toLocaleString() + ' guests';
      rows.push(row(node('span', 'online-avatar online-guest', '?'), label,
        group.game ? 'Playing ' + group.game : 'Browsing the arcade', !!group.game));
    }
    list.replaceChildren(...rows);
    note.textContent = rows.length ? '' : 'Nobody else is here right now.';
  }
  window.arcadePresenceRender = render;

  function report(sessionId, extra) {
    let key = null;
    try { key = localStorage.getItem('rhetts-arcade-presence-key'); } catch {}
    return JSON.stringify({ version: 2, session: sessionId, visitor, ...(key && /^[a-f0-9]{32}$/.test(key) ? { key } : {}), ...extra });
  }

  function leave(sessionId) {
    navigator.sendBeacon(endpoint, new Blob([report(sessionId, { leave: true })], {
      type: 'application/json',
    }));
  }

  function pause() {
    if (!session) return;
    const previous = session;
    session = null;
    lastUpdate = 0;
    leave(previous);
  }

  function eligible() {
    return pageActive && !document.hidden && !document.prerendering &&
      (game !== null || Date.now() - lastActivity < idleLimit);
  }

  async function refresh() {
    if (!eligible()) {
      pause();
      if (counter) {
        counter.textContent = 'Checking who’s online…';
        note.textContent = 'Checking active games…';
        list.replaceChildren();
      }
      return;
    }
    if (pending) {
      refreshAgain = true;
      return;
    }
    const sentSession = session ||= crypto.randomUUID();
    pending = sentSession;
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: report(sentSession, { game }),
        signal: AbortSignal.timeout(10000),
      });
      if (!response.ok) throw new Error('Presence unavailable');
      const data = await response.json();
      if (session === sentSession && eligible()) {
        lastUpdate = Date.now();
        render(data);
      }
    } catch {
      if (counter && session === sentSession && Date.now() - lastUpdate > lifetime) {
        counter.textContent = 'Online count unavailable';
        note.textContent = 'Could not load active games.';
        list.replaceChildren();
      }
    } finally {
      // A heartbeat already in flight could arrive after the initial leave.
      if (session !== sentSession) leave(sentSession);
      pending = null;
      if (refreshAgain) {
        refreshAgain = false;
        refresh();
      }
    }
  }

  function setOpen(open) {
    toggle.setAttribute('aria-expanded', String(open));
    panel.hidden = !open;
    if (open) refresh();
  }
  if (toggle) {
    toggle.onclick = () => setOpen(panel.hidden);
    document.addEventListener('click', event => {
      if (!panel.hidden && !event.target.closest('.arcade-presence')) setOpen(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && !panel.hidden) {
        setOpen(false);
        toggle.focus();
      }
    });
    window.arcadeSetPresenceGame = id => {
      if (id === game) return;
      game = id;
      refresh();
    };
  }
  window.addEventListener('pagehide', () => {
    pageActive = false;
    pause();
  });
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      pageActive = true;
      recordActivity();
    }
  });
  function recordActivity(event) {
    if (event && !event.isTrusted) return;
    lastActivity = Date.now();
    if (!session) refresh();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
    else {
      lastActivity = Date.now();
      refresh();
    }
  });
  document.addEventListener('prerenderingchange', () => recordActivity(), { once: true });
  for (const event of ['pointerdown', 'keydown', 'wheel']) {
    document.addEventListener(event, recordActivity, { passive: true });
  }
  window.addEventListener('online', refresh);
  // Signing in or out changes the name this browser shows under.
  window.addEventListener('arcade-presence-identity', () => refresh());
  setInterval(refresh, interval);
  refresh();
})();
