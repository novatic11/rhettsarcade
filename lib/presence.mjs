import { readGameRelease, releaseableGame } from './playtest-releases.mjs';
import { ensureProfiles } from './profiles.mjs';
import { levelInfo, currentPfp } from '../public/rewards-model.js';

const lifetime = 35_000;
const uuid = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const reply = (data, status = 200) => Response.json(data, {
  status, headers: { 'Cache-Control': 'no-store' }
});

async function readPresence(request) {
  const reader = request.body?.getReader();
  if (!reader) return null;
  const decoder = new TextDecoder();
  let bytes = 0;
  let body = '';
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) return JSON.parse(body + decoder.decode());
      bytes += value.byteLength;
      if (bytes > 640) {
        await reader.cancel();
        return null;
      }
      body += decoder.decode(value, { stream: true });
    }
  } catch {
    return null;
  } finally {
    reader.releaseLock();
  }
}

export async function handlePresence(request, db, publicGames, playtest) {
  const url = new URL(request.url);
  const origin = request.headers.get('Origin');
  if (request.headers.get('Sec-Fetch-Site') === 'cross-site' || (origin && origin !== url.origin)) {
    return reply({ error: 'Open the arcade to view online players.' }, 403);
  }
  const report = await readPresence(request);
  if (report?.version !== 2 || typeof report.session !== 'string' || !uuid.test(report.session) ||
      typeof report.visitor !== 'string' || !uuid.test(report.visitor)) {
    return reply({ error: 'Invalid presence session.' }, 400);
  }
  if (!db) return reply({ error: 'Online count is unavailable.' }, 503);

  const now = Date.now();
  try {
    if (report.leave === true) {
      await db.prepare('DELETE FROM arcade_presence WHERE session_id=? AND visitor_id=?')
        .bind(report.session, report.visitor).run();
      return new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
    }
    let gameId = publicGames.has(report.game) ? report.game : null;
    if (!gameId && typeof report.game === 'string') {
      const entry = playtest.get(report.game);
      if (releaseableGame(entry)) {
        const release = await readGameRelease(db, entry.id);
        if (release && release.release_at <= now) gameId = entry.id;
      }
    }
    await ensureProfiles(db);
    // A profile's presence key is a low-privilege public token: it can only show that player as online.
    const key = typeof report.key === 'string' && /^[a-f0-9]{32}$/.test(report.key) ? report.key : null;
    const [, , , , named, guests] = await db.batch([
      db.prepare('DELETE FROM arcade_presence WHERE expires_at<=?').bind(now),
      db.prepare(`INSERT INTO arcade_presence (session_id, visitor_id, game_id, expires_at)
        VALUES (?,?,?,?) ON CONFLICT(session_id) DO UPDATE SET
        game_id=excluded.game_id, expires_at=excluded.expires_at
        WHERE arcade_presence.visitor_id=excluded.visitor_id`)
        .bind(report.session, report.visitor, gameId, now + lifetime),
      key
        ? db.prepare(`INSERT INTO arcade_presence_profiles (session_id, vault_id)
            SELECT p.session_id, pr.vault_id FROM arcade_presence p JOIN arcade_profiles pr ON pr.presence_key=?
            WHERE p.session_id=? AND p.visitor_id=?
            ON CONFLICT(session_id) DO UPDATE SET vault_id=excluded.vault_id
            WHERE arcade_presence_profiles.vault_id<>excluded.vault_id`).bind(key, report.session, report.visitor)
        : db.prepare('DELETE FROM arcade_presence_profiles WHERE session_id=?').bind(report.session),
      db.prepare('DELETE FROM arcade_presence_profiles WHERE session_id NOT IN (SELECT session_id FROM arcade_presence)'),
      db.prepare(`SELECT pr.vault_id, pr.username, pr.avatar, pr.xp, pr.presence_key=? AS you, p.game_id
        FROM arcade_presence p JOIN arcade_presence_profiles l ON l.session_id=p.session_id
        JOIN arcade_profiles pr ON pr.vault_id=l.vault_id WHERE p.expires_at>?`).bind(key || '', now),
      db.prepare(`SELECT game_id, COUNT(*) AS players FROM (
          SELECT p.visitor_id, MAX(p.game_id) AS game_id FROM arcade_presence p
          LEFT JOIN arcade_presence_profiles l ON l.session_id=p.session_id
          WHERE p.expires_at>? AND l.session_id IS NULL GROUP BY p.visitor_id
        ) GROUP BY game_id`).bind(now),
    ]);
    const title = id => id ? (publicGames.get(id) || playtest.get(id))?.title || null : null;
    // One row per player: an open game beats the library.
    const people = new Map();
    for (const row of named.results || []) {
      const seen = people.get(row.vault_id);
      if (!seen || (!seen.gameId && row.game_id)) people.set(row.vault_id, { gameId: row.game_id, row });
    }
    const players = [...people.values()].map(({ gameId: id, row }) => ({
      username: row.username, avatar: currentPfp(row.avatar), level: levelInfo(row.xp).level,
      game: title(id), ...(row.you ? { you: true } : {}),
    })).sort((a, b) => (b.you ? 1 : 0) - (a.you ? 1 : 0) || Number(!!b.game) - Number(!!a.game) || b.level - a.level || a.username.localeCompare(b.username));
    const guestRows = (guests.results || []).map(row => ({ game: title(row.game_id), players: row.players }));
    const guestList = [];
    for (const row of guestRows) {
      const same = guestList.find(entry => entry.game === row.game);
      if (same) same.players += row.players; else guestList.push({ ...row });
    }
    guestList.sort((a, b) => Number(!!b.game) - Number(!!a.game) || b.players - a.players || (a.game || '').localeCompare(b.game || ''));
    const counts = new Map();
    for (const entry of [...players.map(p => ({ game: p.game, players: 1 })), ...guestList]) {
      if (entry.game) counts.set(entry.game, (counts.get(entry.game) || 0) + entry.players);
    }
    return reply({
      online: players.length + guestList.reduce((sum, row) => sum + row.players, 0),
      players: players.slice(0, 100),
      guests: guestList,
      games: [...counts].map(([title, players]) => ({ title, players }))
        .sort((a, b) => b.players - a.players || a.title.localeCompare(b.title)),
    });
  } catch {
    return reply({ error: 'Online count is unavailable.' }, 503);
  }
}
