/* Square Off 2 — the connection to the other player, and keeping both fights in step.
   Everything travels through the arcade's match relay (lib/arcade-room.mjs). */
'use strict';
(function () {
  const STEP = 1 / 60, GONE_AFTER = 25;
  const api = SO.netApi = async function (path, data) {
    let r; try { r = await fetch('/api/saves/' + path, { method: data ? 'POST' : 'GET', credentials: 'same-origin', headers: data ? { 'Content-Type': 'application/json' } : {}, body: data ? JSON.stringify(data) : undefined }); } catch (e) { throw Object.assign(Error("Couldn't reach the arcade. Check your connection."), { status: 0 }); }
    const out = await r.json().catch(() => null); if (!r.ok || !out) throw Object.assign(Error((out && out.message) || 'Multiplayer only works on Rhett’s Arcade.'), { status: out ? r.status : 0 }); return out;
  };

  /* Messages are numbered and kept until the other side has them, so a dropped connection loses nothing.
     on: { linked(name), message(m), away(), back(), gone(why) } */
  SO.NetLink = class {
    constructor(code, on) {
      this.code = code; this.on = on; this.id = Math.random().toString(36).slice(2) + Date.now().toString(36); this.seat = -1; this.peer = null; this.rtt = 80;
      this.fresh(); this.tries = 0; this.awaySince = 0; this.over = false; this.connect(); this.timer = setInterval(() => this.beat(), 1000);
    }
    fresh() { this.n = 0; this.got = 0; this.out = []; }
    connect() {
      const ws = this.ws = new WebSocket(location.origin.replace(/^http/, 'ws') + '/api/saves/match/socket?code=' + this.code);
      ws.onopen = () => { this.tries = 0; };
      ws.onmessage = e => { if (ws === this.ws && !this.over) this.receive(e.data); };
      ws.onclose = e => {
        if (ws !== this.ws || this.over) return;
        if (e.code === 4001) return this.end('This match was opened somewhere else.'); if (e.code === 4003) return this.end('That match already has two players.');
        if (this.peer) this.away(); if (++this.tries > 7) return this.end('The connection was lost.');
        setTimeout(() => { if (!this.over) this.connect(); }, Math.min(4000, 400 * this.tries));
      };
    }
    raw(o) { if (this.ws.readyState === 1) this.ws.send(JSON.stringify(o)); }
    send(m) { this.out.push([++this.n, m]); this.raw({ n: this.n, a: this.got, m }); }
    sync() { this.raw({ sync: this.id, of: this.peer, a: this.got }); }
    receive(data) {
      if (data === '~') return; const note = data[0] === '$'; let m; try { m = JSON.parse(note ? data.slice(1) : data); } catch (e) { return; }
      if (!m || typeof m !== 'object') return;
      if (note) { if (m.k === 'room') { this.seat = m.seat; this.name = m.name; if (m.peer) { this.peerName = m.peer; this.sync(); } if (this.on.open) this.on.open(); } else if (m.k === 'join') { this.peerName = m.name; this.sync(); } else if (m.k === 'left') this.away(); return; }
      if (m.sync) {
        const isNew = this.peer !== m.sync, back = this.awaySince; this.awaySince = 0;
        if (isNew) { this.fresh(); this.peer = m.sync; this.sync(); this.on.linked(this.peerName); return; }
        if (m.of !== this.id) return; // they haven't met this session yet; their next sync will
        this.acked(m.a); for (const [n, x] of this.out) this.raw({ n, a: this.got, m: x }); if (back) this.on.back(); return;
      }
      if (m.p) return this.raw({ q: m.p, a: this.got }); if (m.q) { this.rtt += (Math.max(0, performance.now() - m.q) - this.rtt) * 0.3; return this.acked(m.a); }
      if (m.n !== this.got + 1 || !m.m) return; this.got = m.n; this.acked(m.a); this.on.message(m.m);
    }
    acked(a) { while (this.out.length && this.out[0][0] <= a) this.out.shift(); }
    away() { if (!this.peer || this.awaySince) return; this.awaySince = performance.now(); this.on.away(); }
    awayFor() { return this.awaySince ? (performance.now() - this.awaySince) / 1000 : 0; }
    beat() {
      if (this.awayFor() > GONE_AFTER) { this.awaySince = 0; this.peer = null; this.fresh(); this.on.gone(); return; }
      if (this.peer && !this.awaySince) this.raw({ p: performance.now(), a: this.got }); else if (++this.idle % 20 === 0 && this.ws.readyState === 1) this.ws.send('~');
    }
    end(why) { if (this.over) return; this.close(); this.on.ended(why); }
    close() { this.over = true; clearInterval(this.timer); try { this.ws.close(); } catch (e) { } }
  };
  SO.NetLink.prototype.idle = 0;

  /* A tick only happens once both players' buttons for it are here. Yours are held back a few ticks so
     they normally arrive in time and nobody has to wait. */
  SO.Lockstep = class {
    constructor(link, world, epoch, seat, early) {
      this.link = link; this.world = world; this.epoch = epoch; this.seat = seat; this.delay = Math.max(3, Math.min(12, Math.ceil((link.rtt / 2 + 20) / 16.7) + 1));
      this.mine = Array.from({ length: this.delay }, () => SO.IDLE); this.theirs = []; this.sent = 0; this.acc = 0; this.last = performance.now(); this.read = this.last; this.waiting = 0; this.hashes = {}; this.seen = {}; this.bad = false;
      for (const p of early || []) this.packet(p);
    }
    packet(p) {
      if (p.e !== this.epoch || p.t !== this.theirs.length || !Array.isArray(p.d)) return;
      for (const d of p.d) this.theirs.push(Array.isArray(d) && d.length === 3 && d.every(Number.isFinite) ? [d[0] | 0, d[1] | 0, d[2] | 0] : SO.IDLE);
      if (p.h) { this.seen[p.h[0]] = p.h[1]; this.compare(p.h[0]); }
    }
    compare(t) { if (t in this.hashes && t in this.seen) { if (this.hashes[t] !== this.seen[t]) this.bad = true; delete this.hashes[t]; delete this.seen[t]; } }
    flush() { if (this.sent >= this.mine.length) return; const p = { k: 'i', e: this.epoch, t: this.sent, d: this.mine.slice(this.sent) }; if (this.newHash) { p.h = this.newHash; this.newHash = null; } this.link.send(p); this.sent = this.mine.length; }
    frame() {
      const now = performance.now(), W = this.world; this.acc = Math.min(0.25, this.acc + (now - this.last) / 1000); this.last = now;
      while (this.acc >= STEP && !W.result) {
        const t = W.tick; while (this.mine.length <= t + this.delay) { this.mine.push(SO.readButtons(this.read)); this.read = performance.now(); }
        if (this.theirs.length <= t) { this.flush(); this.acc = Math.min(this.acc, STEP * 2); if (!this.waiting) this.waiting = now; return; }
        this.waiting = 0; const input = []; input[this.seat] = this.mine[t]; input[1 - this.seat] = this.theirs[t]; W.step(input); this.acc -= STEP;
        if (W.tick % 30 === 0) { const h = W.hash(); this.hashes[W.tick] = h; this.newHash = [W.tick, h]; this.compare(W.tick); }
        if (this.mine.length - this.sent >= 2) this.flush();
      }
      if (W.result) this.flush();
    }
    waitedFor() { return this.waiting ? (performance.now() - this.waiting) / 1000 : 0; }
  };
})();
