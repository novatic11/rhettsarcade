/* Square Off 2 — two-player fights. Both computers run the same fight from the same seed and only trade
   button presses, so everything that changes the fight has to come out identical on both sides:
   all of it runs inside SO.simulate (shared randomness, shared settings), and drawing never touches it. */
'use strict';
(function () {
  const P = SO.PAL, M = SO.M, A = SO.ARENA, art = SO.art;
  const STEP = 1 / 60, MS = 1000 / 60;

  /* ---------- a repeatable fight ---------- */
  SO.netRandom = function (seed) {
    const f = () => { f.s = (f.s + 0x6D2B79F5) | 0; let t = Math.imul(f.s ^ f.s >>> 15, 1 | f.s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    f.s = seed | 0; return f;
  };
  // Browsers can disagree in the last digit of these, which would slowly pull two fights apart.
  const NATIVE = { random: Math.random }, ROUNDED = {};
  for (const k of ['sin', 'cos', 'atan2', 'hypot', 'pow', 'exp', 'log10']) { const fn = NATIVE[k] = Math[k]; ROUNDED[k] = (...a) => Math.fround(fn(...a)); }
  SO.simulate = function (rng, fn) {
    const input = SO.input, light = art.light;
    Object.assign(Math, ROUNDED, { random: rng }); art.light = false;
    try { return fn(); } finally { Object.assign(Math, NATIVE); art.light = light; SO.input = input; }
  };
  const SIM_SETTINGS = { shake: 0.7, reducedFlash: false, words: true, dmgNumbers: false, hitstop: false, friendlyAlpha: 0.85, paint: 'classic' };

  /* ---------- one player's buttons, as the fight sees them ---------- */
  const HELD = ['left', 'right', 'up', 'down', 'thrust'], PRESSED = ['dash', 'util', 'down', 'thrust'], ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
  SO.IDLE = [0, 640, 360];
  class Buttons {
    constructor() { this.held = {}; this.keys = {}; this.pressed = {}; this.mouse = { x: 640, y: 360, down: false }; this.pick = 0; this.tick = 0; }
    set([bits, x, y]) {
      this.tick++; HELD.forEach((k, i) => { this.held[k] = !!(bits & 1 << i); }); PRESSED.forEach((k, i) => { if (bits & 32 << i) this.pressed[k] = this.tick; });
      ARROWS.forEach((k, i) => { this.keys[k] = !!(bits & 512 << i); }); this.mouse.down = !!(bits & 8192); this.pick = bits >> 14 & 31; this.mouse.x = x; this.mouse.y = y;
    }
    down(k) { return !!this.held[k]; }
    take(k, ms = 130) { const t = this.pressed[k]; if (t && (this.tick - t) * MS <= ms) { this.pressed[k] = 0; return true; } return false; }
    clearBuffer() { this.pressed = {}; }
  }
  // reads the real keyboard and mouse into [bits, x, y]
  SO.readButtons = function (since) {
    const I = SO.input, fresh = codes => codes.some(c => I.buffer[c] > since); let bits = 0;
    HELD.forEach((k, i) => { if (I.down(k)) bits |= 1 << i; }); PRESSED.forEach((k, i) => { if (fresh(SO.BINDS[k])) bits |= 32 << i; });
    ARROWS.forEach((k, i) => { if (I.keys[k]) bits |= 512 << i; }); if (I.mouse.down) bits |= 8192;
    for (let n = 1; n <= 10; n++) if (fresh(['Digit' + n % 10, 'Numpad' + n % 10])) { bits |= n << 14; break; }
    return [bits, Math.round(M.clamp(I.mouse.x, 0, SO.W)), Math.round(M.clamp(I.mouse.y, 0, SO.H))];
  };

  /* ---------- Versus: the other player, dressed up as something your weapons can hit ---------- */
  const PVP = SO.PVP = { hp: 300, dmg: 0.55, limit: 90 };
  class Rival {
    constructor(W, i) {
      this.W = W; this.i = i; this.modules = []; this.plates = []; this.segments = []; this.phases = []; this.phaseIdx = 0; this.bb = SO.newBossBuild(); this.bb.attacks = {};
      this.st = { burn: { n: 0, t: 0, mult: 1 }, bleed: { n: 0, t: 0 }, chill: { n: 0, dec: 0 }, soaked: 0, soakAmt: 0.12, magnet: 0, cracked: 0 };
      this.dotT = 0; this.intro = 0; this.exposed = 0; this.armor = 0; this.stagger = 0; this.lodestone = 0; this.reelCd = 0; this.angry = 0; this.paint = { x: 9, y: 9 };
      this.chassisDef = { bspeed: 1 }; this.slowT = 0; this.slowCd = 0; this.director = { active: [], cancelAll() { }, cancelAttack() { } };
    }
    get p() { return this.W.players[this.i]; }
    get alive() { return this.p.hp > 0; } get hp() { return this.p.hp; } get maxHp() { return this.p.maxHp; }
    get x() { return this.p.x; } set x(v) { this.p.x = v; } get y() { return this.p.y + this.p.bodyOff; } set y(v) { this.p.y = v - this.p.bodyOff; }
    // knockback was tuned for a heavy boss
    get vx() { return this.p.vx; } set vx(v) { this.p.vx += (v - this.p.vx) * 0.5; } get vy() { return this.p.vy; } set vy(v) { this.p.vy += (v - this.p.vy) * 0.5; }
    get size() { return this.p.size; } get h() { return this.p.size / 2; }
    deflectPhase() { return null; } moduleOffline() { return false; } recover() { } clampToArena() { }
    // anything that would stun or freeze the boss slows a player for a moment instead
    stun(t) { if (this.slowCd > 0) return; this.slowT = Math.min(0.7, t); this.slowCd = 2.5; }
    freeze(t) { this.stun(t); }
    takeDamage(d) { return this.W.hitRival(this.i, d); }
    update(dt) {
      SO.Boss.prototype.statusUpdate.call(this, dt); this.reelCd = Math.max(0, this.reelCd - dt);
      this.slowT = Math.max(0, this.slowT - dt); this.slowCd = Math.max(0, this.slowCd - dt);
      this.p.slowMul = (this.slowT > 0 ? 0.55 : 1) * (1 - Math.min(0.3, this.st.chill.n * 0.045));
    }
  }

  /* ---------- Be the Boss: a person at the controls ---------- */
  class Pilot {
    constructor(W, slot) { this.W = W; this.slot = slot; this.queue = null; this.queueT = 0; this.used = {}; this.ready = {}; this.n = 0; this.boostT = 0; this.boostCd = 0; this.dir = [0, 0]; }
    get buttons() { return this.W.buttons[this.slot]; }
    update(b, dt) {
      const I = this.buttons; this.queueT -= dt; this.boostCd = Math.max(0, this.boostCd - dt); this.boostT = Math.max(0, this.boostT - dt);
      for (const id of b.attackIds) this.ready[id] = (b.director.cds[id] || 0) > 0 || b.moduleOffline(id) ? 0 : (this.ready[id] || 0) + dt;
      if (I.pick && b.attackIds[I.pick - 1]) { this.queue = b.attackIds[I.pick - 1]; this.queueT = 0.6; } else if (this.queueT <= 0) this.queue = null;
      if (I.take('dash') && this.boostCd <= 0 && b.stagger <= 0 && b.frozen <= 0 && b.intro <= 0) {
        const x = (I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0), y = (I.down('down') ? 1 : 0) - (I.down('thrust') || I.down('up') ? 1 : 0), l = Math.hypot(x, y) || 1;
        if (x || y) { this.dir = [x / l, y / l]; this.boostT = 0.2; this.boostCd = 3.5; b.sx = 1.15; b.sy = 0.88; this.W.sfx('dash'); }
      }
    }
    // Attacks fire by themselves, longest-waiting first. A number key puts one at the front of the line.
    want(cands) {
      let id = null;
      if (this.queue) { if (cands.includes(this.queue)) id = this.queue; else return null; }
      else {
        // big attacks need the stage to themselves, so once one has waited a while the others make room for it
        const b = this.W.boss; if (b.director.active.length && b.attackIds.some(x => this.ready[x] > 3 && !cands.includes(x))) return null;
        id = cands.slice().sort((x, y) => (this.used[x] || 0) - (this.used[y] || 0))[0];
      }
      if (id) { this.used[id] = ++this.n; this.queue = null; }
      return id;
    }
    move(b, dt, spd) {
      const I = this.buttons, top = spd * 1.45; let tx = ((I.down('right') ? 1 : 0) - (I.down('left') ? 1 : 0)) * top, ty = ((I.down('down') ? 1 : 0) - (I.down('thrust') || I.down('up') ? 1 : 0)) * top;
      if (this.boostT > 0) { b.vx = this.dir[0] * 820; b.vy = this.dir[1] * 820; }
      else { b.vx = M.approach(b.vx, tx, 1500 * dt); b.vy = M.approach(b.vy, ty, 1500 * dt); }
      b.x += b.vx * dt; b.y += b.vy * dt; b.clampToArena();
      const low = A.T + 330; if (b.y > low) { b.y = Math.max(low, b.y - 500 * dt); b.vy = Math.min(0, b.vy); } // the floor belongs to Square
      b.homeY = b.y;
    }
  }

  /* ---------- the fight ---------- */
  const OWN = ['player', 'build', 'twin', 'arrowAim', 'mouseOverride', 'medkitT', 'inkQuake', 'echoHit', 'stats', 'inSpotlight', 'pShots', 'allies', 'lenses', 'pBeams', 'hurtFlash', 'boss'];
  const START = { coop: [[300, 420]], versus: [[250, 1030]], boss: [[360]] };
  class NetWorld extends SO.World {
    /* o.kind: coop | versus | boss. o.builds: one per fighter. o.slots: which player controls each fighter. */
    constructor(o) {
      const versus = o.kind === 'versus', xs = START[o.kind][0];
      super({ mode: 'net', round: o.round, finale: o.finale, build: o.builds[0], bb: o.bb, arena: o.arena, hazards: o.hazards, noBoss: versus, px: xs[0], bossHpMul: o.bossHpMul, bossCdMul: o.bossCdMul });
      this.kind = o.kind; this.rng = o.rng; this.names = o.names; this.slots = o.slots; this.view = 0; this.tick = 0; this.settings = SIM_SETTINGS; this.classic = false;
      this.buttons = [new Buttons(), new Buttons()]; this.winner = null; this.downs = 0; this.revives = [0, 0]; this.limit = o.kind === 'coop' ? 0 : versus ? PVP.limit : 150; this.aggro = 0; this.aggroT = 4;
      this.players = o.builds.map((B, i) => i ? new SO.Player(this, B, { x: xs[i] }) : this.player);
      if (versus) { this.state = 'intro'; this.introT = 2; this.settings = Object.assign({}, SIM_SETTINGS, { dmgNumbers: true }); this.players[1].facing = -1; }
      this.sides = this.players.map((pl, i) => ({ player: pl, build: pl.B, twin: pl.B.f.twin ? { x: 0, y: 0, ws: null } : null, arrowAim: null, mouseOverride: null, medkitT: null, inkQuake: pl.B.weapons.some(w => w.id === 'ink' && w.evo === 'a'), echoHit: {}, stats: i ? SO.clone(this.stats) : this.stats, inSpotlight: false, pShots: [], allies: [], lenses: [], pBeams: [], hurtFlash: 0, boss: versus ? new Rival(this, 1 - i) : this.boss }));
      this.ci = 0; Object.assign(this, this.sides[0]);
      if (o.kind === 'boss') this.pilot = this.boss.pilot = new Pilot(this, 1 - o.slots[0]);
    }
    // Weapons and upgrades were written for one player, so each fighter takes a turn being "the" player.
    use(i) {
      const now = this.sides[this.ci], next = this.sides[i];
      if (i !== this.ci) { for (const k of OWN) now[k] = this[k]; this.ci = i; for (const k of OWN) this[k] = next[k]; }
      if (this.kind === 'versus') this.eShots = this.sides[1 - i].pShots; // what the other fires is what you can block
      SO.input = this.buttons[this.slots[i]];
    }
    as(i, fn) { const back = this.ci; this.use(i); try { return fn(); } finally { this.use(back); } }
    up(i) { return this.players[i].hp > 0; }
    eachPlayer(fn) { for (let i = 0; i < this.players.length; i++) if (this.up(i)) this.as(i, () => fn(this.player)); }
    later(t, fn) { const i = this.ci; super.later(t, () => this.as(i, fn)); }
    eBullet(...a) { const s = super.eBullet(...a); if (s) s.at = this.ci; return s; }
    shotTarget(s) { if (this.decoy) return this.decoy; const i = s.at != null && this.up(s.at) ? s.at : this.aggro; return this.players[i]; }
    sfx(n, v) { (this.heard = this.heard || []).push([n, v]); }
    fxSmokeAt(x, y) { if (this.simming) super.fxSmokeAt(x, y); }

    step(inputs) {
      this.simming = true;
      SO.simulate(this.rng, () => { this.tick++; this.buttons.forEach((b, i) => b.set(inputs[i])); this.use(0); this.update(STEP); this.use(0); });
      this.simming = false; for (const [n, v] of this.heard || []) SO.sfx.play(n, v); this.heard = [];
    }
    update(dt) {
      const n = this.players.length, versus = this.kind === 'versus', b = versus ? null : this.sides[0].boss;
      let sdt = dt; if (this.state === 'victory') sdt = dt * (this.stateT < 0.9 ? 0.3 : 0.8); else if (this.state === 'defeat') sdt = dt * 0.3;
      this.stateT += dt; this.time += sdt; if (versus && this.state === 'intro') this.introT -= dt;
      if (this.state === 'intro' && (versus ? this.introT <= 0 : b.intro <= 0)) { this.state = 'fight'; this.stateT = 0; }
      if ((this.state === 'victory' || this.state === 'defeat') && this.stateT > 2.6) this.result = 'over';
      this.weaponsOff = this.state !== 'fight'; this.controlLock = this.state === 'victory' || this.state === 'defeat' || (versus && this.state === 'intro');
      this.dilateT = Math.max(0, this.dilateT - sdt);
      const slows = i => (this.players[i].B.f.chrono && this.up(i) && this.players[i].hp < this.players[i].maxHp * 0.35 ? 0.7 : 1);
      let es = this.dilateT > 0 ? 0.45 : 1; if (!versus) for (let i = 0; i < n; i++) es *= slows(i); this.enemyScale = versus ? 1 : es; const edt = sdt * this.enemyScale;
      if (this.decoy) { this.decoy.t -= sdt; if (this.decoy.t <= 0) this.decoy = null; }
      for (const tm of this.timers) { tm.t -= sdt; if (tm.t <= 0 && !tm.done) { tm.done = true; try { tm.fn(); } catch (e) { console.error(e); } } }
      this.timers = this.timers.filter(t => !t.done);
      for (const p of this.platforms) { p.px = p.x; p.py = p.y; }
      if (this.arena.update) this.arena.update(this, sdt);
      for (const p of this.platforms) { p.dx = p.x - p.px; p.dy = p.y - p.py; if (p.life != null) p.life -= sdt; }
      this.platforms = this.platforms.filter(p => p.life == null || p.life > 0);
      if (!versus && ((this.aggroT -= sdt) <= 0 || !this.up(this.aggro))) { this.aggroT = 4; const j = (this.aggro + 1) % n; if (this.up(j)) this.aggro = j; }
      const spot = this.arenaState.spot;
      for (let i = 0; i < n; i++) {
        this.use(i); this.pBeams.length = 0; this.hurtFlash = Math.max(0, this.hurtFlash - sdt); const pl = this.player;
        if (this.state === 'fight') this.stats.time += sdt;
        if (!this.up(i)) { pl.vy = Math.min(600, pl.vy + 1500 * sdt); const floor = this.surfaceBelow(pl.x, pl.y) - pl.size / 2 - pl.bodyOff; pl.y = Math.min(floor, pl.y + pl.vy * sdt); pl.thrusting = pl.dashing = false; continue; }
        if (spot != null) this.inSpotlight = Math.abs(pl.x - spot) < 18 + 92 * ((pl.y - A.T) / (A.B - A.T));
        this.updateArrowAim(); this.buildGrid(); pl.update(sdt);
        if (this.twin && this.state === 'fight') this.updateTwin(sdt);
        if (pl.B.f.medkit && this.state === 'fight') { this.medkitT = (this.medkitT == null ? 8 : this.medkitT) - sdt; if (this.medkitT <= 0) { this.medkitT = 14; this.addAlly(SO.makeMedkit(this, M.clamp(pl.x + M.rand(-220, 220), A.L + 40, A.R - 40))); } }
      }
      if (b) {
        this.use(this.aggro);
        const aim = this.pilot ? { x: M.clamp(this.pilot.buttons.mouse.x, A.L, A.R), y: M.clamp(this.pilot.buttons.mouse.y, A.T, A.B) } : null;
        if (this.pilot && b.alive) this.pilot.update(b, sdt);
        this.aimAt = aim; b.update(sdt); this.aimAt = null; b.platePositions();
        for (const e of this.enemies) if (!e.dead) e.update(edt);
        this.enemies = this.enemies.filter(e => { if (e.dead && e.onRemove) e.onRemove(); return !e.dead; });
        this.updateEShots(edt);
        this.aimAt = aim; for (const l of this.beamsE) if (!l.dead) l.update(edt); this.aimAt = null; this.beamsE = this.beamsE.filter(l => !l.dead);
      } else for (let i = 0; i < n; i++) { this.use(i); if (this.up(1 - i)) this.boss.update(sdt); }
      for (let i = 0; i < n; i++) {
        this.use(i); this.buildGrid(); const mine = versus ? sdt * slows(1 - i) * (this.dilateT > 0 && this.dilateBy !== i ? 0.45 : 1) : sdt;
        this.updatePShots(mine);
        for (const a of this.allies) if (!a.dead) a.update(sdt); this.allies = this.allies.filter(a => !a.dead);
        for (const l of this.lenses) { l.t += sdt; if (l.t > l.life) l.dead = true; } this.lenses = this.lenses.filter(l => !l.dead);
      }
      for (const f of this.flares) { f.t -= sdt; f.x += f.vx * sdt; f.y += f.vy * sdt; f.vy += 200 * sdt; } this.flares = this.flares.filter(f => f.t > 0);
      if (b) {
        this.use(this.aggro);
        if (this.hazardsOn && this.arena.hazard && this.state === 'fight') { this.hazardT -= sdt; if (this.hazardT <= 0) { if (this.canHazard()) { this.hazards.push(this.arena.hazard.make(this)); this.hazardT = this.arena.hazard.interval * M.rand(0.85, 1.2); } else this.hazardT = 0.6; } }
        for (const h of this.hazards) if (!h.dead) h.update(sdt); this.hazards = this.hazards.filter(h => !h.dead);
      }
      for (const g of this.ghosts) g.t += sdt; this.ghosts = this.ghosts.filter(g => g.t < g.dur);
      for (const w of this.whips) w.t += sdt; this.whips = this.whips.filter(w => w.t < 0.18);
      for (const d of this.decals) d.t += sdt; this.decals = this.decals.filter(d => d.t < 9);
      if (this.kind === 'coop' && this.state === 'fight') this.updateRevive(sdt);
      if (this.state === 'fight') this.checkEnd();
      this.use(0); this.updateFx(sdt); this.events.length = 0;
    }

    /* ---------- winning and losing ---------- */
    onPlayerDefeated(src) {
      if (this.state !== 'fight') return; const pl = this.player; this.downs++; pl.reviveT = 0; pl.grapple = null;
      if (this.kind === 'coop') { this.word('DOWN!', pl.x, pl.y - 50, 'hurt'); this.sfx('defeat', 0.6); this.shake(8); } else this.stats.killedBy = src;
    }
    onBossDefeated() { super.onBossDefeated(); this.winner = this.slots[0]; }
    // decided once everything this tick has landed, so neither side gets the first word
    checkEnd() {
      const alive = this.players.filter((p, i) => this.up(i)).length, t = this.sides[0].player === this.player ? this.stats.time : this.sides[0].stats.time;
      if (this.kind === 'coop') { if (!alive) this.finish(null); return; }
      if (this.kind === 'boss') { if (!alive) this.finish(1 - this.slots[0]); else if (t >= this.limit) { const b = this.boss, p = this.players[0]; this.timeUp = true; this.finish(p.hp / p.maxHp >= b.hp / b.maxHp ? this.slots[0] : 1 - this.slots[0]); } return; }
      const [x, y] = this.players;
      if (alive < 2) this.finish(alive ? this.slots[x.hp > 0 ? 0 : 1] : 'draw');
      else if (t >= this.limit) { const fx = x.hp / x.maxHp, fy = y.hp / y.maxHp; this.timeUp = true; this.finish(Math.abs(fx - fy) < 0.001 ? 'draw' : this.slots[fx > fy ? 0 : 1]); }
    }
    finish(winner) {
      this.winner = winner; this.state = 'defeat'; this.stateT = 0; for (const s of this.eShots) if (this.kind !== 'versus') s.dead = true;
      const loser = this.players.find((p, i) => this.slots[i] !== winner) || this.player; this.shake(12); this.sfx('boom'); this.word(this.timeUp ? 'TIME!' : 'K.O.!', loser.x, loser.y - 50, 'hurt');
    }
    updateRevive(dt) {
      for (let i = 0; i < 2; i++) {
        const pl = this.players[i], mate = this.players[1 - i]; if (this.up(i) || !this.up(1 - i)) continue;
        const near = M.dist(pl.x, pl.y, mate.x, mate.y) < 85; pl.reviveT = near ? pl.reviveT + dt : Math.max(0, pl.reviveT - dt * 0.5);
        if (pl.reviveT >= 2.2) { this.revives[1 - i]++; pl.hp = Math.max(1, Math.round(pl.maxHp * 0.4)); pl.invuln = 2; pl.vy = -300; pl.lastHurtT = this.time; pl.reviveT = 0; this.word('BACK IN!', pl.x, pl.y - 50, 'good'); this.sfx('heal'); this.fxRing(pl.x, pl.y, 10, 90, P.teal, 0.4); }
      }
    }
    hitRival(i, raw) {
      const p = this.players[i], s = p.B.s, f = p.B.f; if (this.state !== 'fight' || p.hp <= 0) return false;
      if (p.dashInv > 0 || p.bubbleT > 0 || p.grapple || p.invuln > 0) { if (this.canWord('miss' + i, 0.6)) this.word('DODGED!', p.x, p.y - 44, 'small'); return false; }
      let d = raw * PVP.dmg * (s.dmgTakenMul || 1) * (p.planted ? 0.5 : 1);
      if (p.ablative > 0 && d >= 3) { p.ablative--; this.word('PLATE LOST', p.x, p.y - 44, 'small'); this.sfx('break', 0.4); return false; }
      for (const k of ['tempShield', 'shield']) if (p[k] > 0) { const a = Math.min(p[k], d); p[k] -= a; d -= a; }
      p.hp -= d; p.lastHurtT = this.time; p.hurtFace = 0.25; this.sides[i].hurtFlash = Math.max(this.sides[i].hurtFlash, Math.min(0.3, d * 0.02)); if (this.canWord('hurt' + i, 0.16)) this.sfx('hurt', 0.5);
      this.as(i, () => {
        this.stats.hitsTaken++;
        if (f.reactive && p.reactCd <= 0) { p.reactCd = 6; for (const sh of this.eShots) if (!sh.dead && M.dist(sh.x, sh.y, p.x, p.y) < 160) this.killEShot(sh, 'erase'); this.fxRing(p.x, p.y, 10, 160, P.blueLight, 0.3); }
        if (f.secondWind && !p.secondWindUsed && p.hp > 0 && p.hp < p.maxHp * 0.3) { p.secondWindUsed = true; p.heal(30); this.word('SECOND WIND!', p.x, p.y - 60, 'good'); }
        if (p.hp <= 0) { if (f.lastStand && !p.lastStandUsed) { p.lastStandUsed = true; p.hp = 1; p.invuln = 1.2; this.word('LAST STAND!', p.x, p.y - 60, 'good'); } else { p.hp = 0; this.onPlayerDefeated('rival'); } }
      });
      return p.hp <= 0;
    }
    // a short summary both computers compare while they play
    hash() {
      let h = this.rng.s | 0; const add = v => { h = Math.imul(h ^ (Math.round(v * 16) | 0), 16777619); };
      for (const p of this.players) { add(p.x); add(p.y); add(p.hp); } if (this.kind !== 'versus') { add(this.sides[0].boss.x); add(this.sides[0].boss.hp); }
      return h | 0;
    }

    /* ================= drawing (looks only, never changes the fight) ================= */
    draw(ctx) {
      const back = this.ci, sim = this.settings, set = SO.save.data.settings, me = this.view, versus = this.kind === 'versus', t = this.time, n = this.players.length, input = SO.input;
      this.settings = Object.assign({}, set, { paint: 'classic' });
      const order = [...Array(n).keys()].sort((x, y) => (x === me) - (y === me)); // yourself on top
      const each = fn => { for (const i of order) { this.use(i); tint(versus && i !== me, () => fn(i)); } this.use(me); };
      try {
        this.use(me); const mine = this.player, k = (set.shake != null ? set.shake : 0.7) / 0.7;
        ctx.save(); ctx.translate(this.shakeX * k, this.shakeY * k);
        ctx.drawImage(SO.arenaBg(this.arenaId, this.renderScale), -(mine.x - 640) * 0.012 - 8, -4, SO.W + 16, SO.H + 8); if (this.arena.live) this.arena.live(ctx, this);
        ctx.fillStyle = this.arena.haze || 'rgba(21,35,56,0.25)'; ctx.fillRect(-20, -20, SO.W + 40, A.B + 4);
        for (const p of this.platforms) { if (this.arena.drawPlatform) this.arena.drawPlatform(ctx, p); else art.inkRect(ctx, p.x, p.y, p.w, 16, 3, P.paperDeep, 3); }
        for (const h of this.hazards) h.draw(ctx);
        for (const l of this.beamsE) if (l.phase === 'warn') l.draw(ctx);
        each(() => { for (const l of this.lenses) this.drawLens(ctx, l); });
        for (const f of this.flares) art.burst(ctx, f.x, f.y, 9, 6, P.warn, t * 9, 2);
        if (!versus) this.boss.draw(ctx);
        for (const e of this.enemies) e.draw(ctx);
        each(i => {
          for (const a of this.allies) a.draw(ctx);
          if (this.up(i)) for (const ws of this.player.weapons) if (ws.def.draw) ws.def.draw(ctx, this, this.player, ws, ws.p);
          ctx.save(); ctx.globalAlpha = versus && i !== me ? 1 : set.friendlyAlpha != null ? set.friendlyAlpha : 0.8; if (!versus && i !== me) ctx.globalAlpha *= 0.7;
          for (const s of this.pShots) this.drawPShot(ctx, s);
          for (const b of this.pBeams) { ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(b.x1, b.y1); ctx.lineTo(b.x2, b.y2); for (const [w, c] of [[b.w + 4, P.blueDeep], [b.w, versus && i !== me ? P.friend : b.col], [Math.max(1.5, b.w * 0.35), P.white]]) { ctx.lineWidth = w; ctx.strokeStyle = c; ctx.stroke(); } }
          ctx.restore();
          if (this.twin && this.up(i)) { const pl = this.player; ctx.save(); ctx.globalAlpha = 0.55; art.drawPlayer(ctx, { x: this.twin.x, y: this.twin.y, size: pl.size, bodyOff: -4, facing: -pl.facing, look: this.twin.aim || 0, thrusting: pl.thrusting, dashing: pl.dashing, sx: pl.sx, sy: pl.sy, mood: 'focus', aim: this.twin.aim || 0 }, { paint: 'news', time: t }); ctx.restore(); }
        });
        for (const w of this.whips) { const q = w.t / 0.18; ctx.strokeStyle = P.warn; ctx.lineWidth = 6 * (1 - q) + 1; ctx.beginPath(); ctx.arc(w.x, w.y, w.r * (0.6 + 0.4 * q), w.a - w.half, w.a + w.half); ctx.stroke(); }
        if (this.decoy) { if (this.decoy.mirage) { ctx.save(); ctx.globalAlpha = 0.45; art.drawPlayer(ctx, { x: this.decoy.x, y: this.decoy.y + 4, size: 36, bodyOff: -4, facing: this.decoy.facing || 1, look: 0, sx: 1, sy: 1, mood: 'focus' }, { char: 'mirage', time: t }); ctx.restore(); } else { art.inkRect(ctx, this.decoy.x - 18, this.decoy.y - 22, 36, 36, 4, '#c9a774', 3); art.text(ctx, '?', this.decoy.x, this.decoy.y - 4, 22, P.cream, 'center', 4); } }
        for (const i of order) {
          this.use(i); const pl = this.player, me2 = i === me; this.settings.paint = versus ? (me2 ? 'classic' : 'coral') : 'classic';
          if (this.up(i)) pl.draw(ctx); else this.drawDown(ctx, pl, i);
          if (!(this.piloting && n === 1) && !me2 || this.piloting) this.nameTag(ctx, pl, this.names[this.slots[i]], versus);
        }
        this.use(me);
        if (!versus) for (const s of this.eShots) this.drawEShot(ctx, s);
        for (const l of this.beamsE) if (l.phase !== 'warn') l.draw(ctx);
        if (this.arena.front) this.arena.front(ctx, this);
        this.drawFx(ctx); if (set.words) for (const w of this.words) art.word(ctx, w);
        ctx.restore(); SO.drawStageFrame(ctx, t, this.arena.accent);
        if (this.flashT > 0 && !set.reducedFlash) { ctx.fillStyle = `rgba(255,250,240,${this.flashT * 0.5})`; ctx.fillRect(0, 0, SO.W, SO.H); }
        if (this.hurtFlash > 0 && !this.piloting) { const a = set.reducedFlash ? this.hurtFlash * 0.35 : this.hurtFlash, g = ctx.createRadialGradient(640, 360, 300, 640, 360, 760); g.addColorStop(0, 'rgba(255,47,99,0)'); g.addColorStop(1, `rgba(255,47,99,${a * 0.55})`); ctx.fillStyle = g; ctx.fillRect(0, 0, SO.W, SO.H); }
        SO.input = input;
        if (versus) this.versusHUD(ctx); else { SO.drawHUD(ctx, this); if (this.piloting) this.pilotHUD(ctx); if (this.limit && this.state === 'fight') this.clock(ctx, 640, 82); }
      } finally { this.use(back); this.settings = sim; SO.input = input; }
    }
    left() { return Math.max(0, Math.ceil(this.limit - this.sides[0].stats.time)); }
    clock(ctx, x, y) { const s = this.ci === 0 ? this.stats.time : this.sides[0].stats.time, left = Math.max(0, Math.ceil(this.limit - s)); if (this.kind === 'versus' || left <= 60) art.text(ctx, String(left), x, y, left <= 10 ? 30 : 24, left <= 10 ? P.coral : P.cream, 'center', 6); }
    nameTag(ctx, pl, name, foe) {
      const w = 52, y = pl.y - pl.size / 2 - 22, f = M.clamp(pl.hp / pl.maxHp, 0, 1); if (pl.hp <= 0) return;
      art.text(ctx, name, pl.x, y - 10, 13, foe ? P.coralLight : P.tealLight, 'center', 4); ctx.fillStyle = P.ink; ctx.fillRect(pl.x - w / 2 - 2, y - 2, w + 4, 8); ctx.fillStyle = foe || f < 0.3 ? P.coral : P.teal; ctx.fillRect(pl.x - w / 2, y, w * f, 4);
    }
    drawDown(ctx, pl, i) {
      ctx.save(); ctx.translate(pl.x, pl.y); ctx.rotate(Math.PI / 2 * pl.facing); ctx.globalAlpha = 0.75; art.drawPlayer(ctx, { x: 0, y: 4, size: pl.size, bodyOff: -4, facing: 1, look: 0, sx: 1, sy: 1, mood: 'hurt' }, { char: pl.B.char, time: 0, paint: this.settings.paint }); ctx.restore();
      if (this.kind !== 'coop' || this.state !== 'fight') return; const k = pl.reviveT / 2.2;
      ctx.save(); ctx.lineWidth = 6; ctx.strokeStyle = P.ink; art.circ(ctx, pl.x, pl.y, 40); ctx.stroke(); ctx.lineWidth = 3; ctx.setLineDash([6, 6]); ctx.strokeStyle = P.cream; ctx.stroke(); ctx.setLineDash([]); ctx.strokeStyle = P.teal; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(pl.x, pl.y, 40, -Math.PI / 2, -Math.PI / 2 + k * Math.PI * 2); ctx.stroke(); ctx.restore();
      art.text(ctx, i === this.view ? 'Your partner can revive you' : 'Stand here to revive ' + this.names[this.slots[i]], pl.x, pl.y - 56, 15, P.warn, 'center', 5);
    }
    versusHUD(ctx) {
      const t = this.time, bar = (i, x, right) => {
        const pl = this.players[i], foe = i !== this.view, w = 420, f = M.clamp(pl.hp / pl.maxHp, 0, 1), col = foe ? P.coral : P.teal;
        ctx.fillStyle = P.ink; ctx.fillRect(x - 3, 23, w + 6, 26); ctx.fillStyle = P.blueDeep; ctx.fillRect(x, 26, w, 20); ctx.fillStyle = col; ctx.fillRect(right ? x + w * (1 - f) : x, 26, w * f, 20); ctx.fillStyle = 'rgba(255,255,255,0.28)'; ctx.fillRect(right ? x + w * (1 - f) : x, 26, w * f, 6);
        const sh = Math.min(1, (pl.shield + pl.tempShield) / 100); if (sh > 0) { ctx.fillStyle = P.blueLight; ctx.fillRect(right ? x + w * (1 - sh) : x, 42, w * sh, 4); }
        art.text(ctx, this.names[this.slots[i]] + (foe ? '' : ' (you)'), right ? x + w : x, 12, 15, foe ? P.coralLight : P.tealLight, right ? 'right' : 'left', 4); art.text(ctx, String(Math.ceil(pl.hp)), right ? x + 8 : x + w - 8, 36, 15, P.cream, right ? 'left' : 'right', 4);
        const s = this.score ? this.score[this.slots[i]] : 0; art.text(ctx, String(s), right ? 758 : 522, 30, 40, P.warn, 'center', 7);
      };
      ctx.save(); bar(0, 40, false); bar(1, 820, true); this.clock(ctx, 640, 26); art.text(ctx, 'ROUND ' + this.round + ' · FIRST TO 5', 640, 52, 13, P.warn, 'center', 4);
      const me = this.players[this.view];
      art.text(ctx, 'SHIFT ' + (me.dashCharges > 0 ? 'READY' : me.dashCdT.toFixed(1)) + (me.B.utility ? '   E ' + SO.UTILS[me.B.utility].name.toUpperCase() + (me.utilCharges > 0 ? '' : ' ' + Math.ceil(me.utilCd)) : ''), 640, 700, 15, P.cream, 'center', 4);
      if (this.state === 'intro') { art.burst(ctx, 640, 300, 120, 14, P.warn, t, 4); art.text(ctx, this.banner || 'ROUND ' + this.round, 640, 284, 44, P.cream, 'center', 8); art.text(ctx, String(Math.max(1, Math.ceil(this.introT))), 640, 335, 30, P.ink, 'center', 0); }
      if (this.state === 'fight' && this.stateT < 0.8) { ctx.globalAlpha = 1 - this.stateT / 0.8; art.text(ctx, 'FIGHT!', 640, 300, 70 + this.stateT * 40, P.coral, 'center', 10); ctx.globalAlpha = 1; }
      if (this.endCard && this.stateT > 0.4) { ctx.globalAlpha = Math.min(1, (this.stateT - 0.4) * 3); art.burst(ctx, 640, 300, 150, 16, this.endCard.good ? P.teal : P.enemy, t * 0.5, 4); art.text(ctx, this.endCard.text, 640, 290, 46, P.cream, 'center', 9); art.text(ctx, this.endCard.sub, 640, 340, 18, P.ink, 'center', 0); ctx.globalAlpha = 1; }
      ctx.restore(); SO.drawCrosshair(ctx, this);
    }
    pilotHUD(ctx) {
      const b = this.boss, d = b.director, ids = b.attackIds, w = Math.min(150, 1190 / (ids.length + 1)), x0 = 640 - w * (ids.length + 1) / 2, busy = b.stagger > 0 || b.frozen > 0 || b.recovering > 0;
      const slot = (i, key, name, wait, max, off) => { const x = x0 + i * w, ready = wait <= 0 && !off; art.inkRect(ctx, x + 3, 681, w - 6, 34, 6, ready ? P.coral : P.blueDeep, 2.5); if (wait > 0) { ctx.save(); ctx.globalAlpha = 0.5; ctx.fillStyle = P.blueLight; ctx.fillRect(x + 5, 710, (w - 10) * M.clamp(1 - wait / max, 0, 1), 4); ctx.restore(); } art.text(ctx, key, x + 14, 698, 17, ready ? P.warn : P.inkSoft, 'center', 4); ctx.save(); ctx.beginPath(); ctx.rect(x + 24, 681, w - 30, 34); ctx.clip(); art.text(ctx, off ? 'BROKEN' : name, x + 26, 698, 12, P.cream, 'left', 3); ctx.restore(); };
      ids.forEach((id, i) => slot(i, i < 10 ? String((i + 1) % 10) : '·', SO.BOSS_ATTACKS[id].name, d.cds[id] || 0, SO.BOSS_ATTACKS[id].cd * d.cdMul(), b.moduleOffline(id)));
      slot(ids.length, '⇧', 'Boost', this.pilot.boostCd, 3.5, false);
      if (this.state === 'fight' && busy) art.text(ctx, 'STUNNED', b.x, b.y - b.size - 14, 18, P.warn, 'center', 5);
      const m = SO.input.mouse; ctx.save(); ctx.strokeStyle = P.enemy; ctx.lineWidth = 2.5; ctx.setLineDash([5, 5]); art.circ(ctx, m.x, m.y, 20); ctx.stroke(); ctx.restore();
    }
  }
  // the other side's shots in red, so you always know what to dodge
  const FOE = { friend: P.enemy, friendCore: P.enemyCore, teal: P.enemy, tealLight: '#ff9ab5', tealDark: P.enemyDark, cream: '#ffd7df', blueLight: P.coralLight, violet: '#ff5fa8' };
  function tint(on, fn) { if (!on) return fn(); const keep = {}; for (const k in FOE) { keep[k] = P[k]; P[k] = FOE[k]; } try { return fn(); } finally { Object.assign(P, keep); } }
  SO.makeNetWorld = o => { o.rng = SO.netRandom(o.seed); return SO.simulate(o.rng, () => new NetWorld(o)); };
})();
